#!/usr/bin/env python3
"""Export the Obsidian vault to public/data/club.json and public/img.

Standard library only. The vault is read, never written.

Left out on purpose: note bodies (addresses, magazine notes), future events,
member contacts, and photos with people unless --with-people is given.
Members appear only as initials, in the data and in file names.

Photos are opt-in: list them in tools/photos.local.json, which git ignores
because vault file names contain member names. See tools/photos.example.json.
"""
import argparse, datetime as dt, json, os, re, subprocess, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VAULT = Path(os.environ.get("WINE_VAULT") or
             Path.home() / "Library/Mobile Documents/iCloud~md~obsidian/Documents/wine-club")
LINK = re.compile(r"\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]")
TYPES = {"red", "white", "rosé", "sparkling", "fruit", "fortified"}
STYLES = {"Espumante": "sparkling", "Branco leve": "light-white", "Branco encorpado": "rich-white",
          "Branco aromático": "aromatic-white", "Rosé": "rosé", "Tinto leve": "light-red",
          "Tinto médio": "medium-red", "Tinto encorpado": "full-red", "Sobremesa": "dessert"}


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def slug(s: str) -> str:
    s = s.lower().replace("ı", "i").replace("ə", "e")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def parse(path: Path) -> tuple[dict, str]:
    """Split a note into flat frontmatter and body. Values stay strings."""
    text = nfc(path.read_text(encoding="utf-8"))
    m = re.match(r"---\n(.*?)\n---\n?(.*)", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m[1].splitlines():
        key, sep, value = line.partition(":")
        if sep and not line.startswith((" ", "-")):
            meta[key.strip()] = value.strip().strip('"').strip()
    return meta, m[2]


def links(s: str) -> list[str]:
    return [clean(x) for x in LINK.findall(s)]


def plain(s: str) -> str:
    return clean(LINK.sub(lambda m: m[1], s))


def section(body: str, title: str) -> str:
    m = re.search(rf"^## {re.escape(title)}\s*\n(.*?)(?=^## |\Z)", body, re.S | re.M)
    return m[1].strip() if m else ""


def notes(folder: str):
    for p in sorted((VAULT / folder).glob("*.md")):
        if p.name.startswith("."):
            continue
        meta, body = parse(p)
        yield nfc(p.stem), meta, body


def base_region(region: str) -> str:
    r = re.sub(r"\s*\(.*?\)", "", region)
    return clean(r.split(",")[-1])


def number(s: str):
    try:
        return float(s)
    except ValueError:
        return None


def read_varieties() -> list[dict]:
    out = []
    for name, m, body in notes("Varieties"):
        v = {"id": slug(name), "name": name}
        if m.get("color") in {"white", "red", "rosé"}:   # otherwise an unfilled template
            for src, dst in (("color", "color"), ("also_known_as", "aka"), ("origin", "origin"),
                             ("main_regions", "regions"), ("skin", "skin"), ("flavours", "flavours")):
                if m.get(src):
                    v[dst] = plain(m[src])
            about = plain(section(body, "About"))
            if about:
                v["about"] = about
            rows = re.findall(r"^\|\s*(\w+)\s*\|\s*([^|\n]+?)\s*\|$", section(body, "Taste profile"), re.M)
            profile = {k.lower(): x for k, x in rows if k != "Attribute"}
            if profile:
                v["profile"] = profile
            url = re.search(r"https?://\S+", section(body, "Source"))
            if url:
                v["source"] = url[0].rstrip(").,")
        out.append(v)
    return out


def read_wines(names: dict[str, str]) -> list[dict]:
    out = []
    for name, m, _ in notes("Wines"):
        if not m:
            print(f"  skipped empty wine note: {name}", file=sys.stderr)
            continue
        kind = m.get("type", "").lower().split("(")[0].strip()
        region = plain(m.get("region", ""))
        rating = number(m.get("vivino_rating", ""))
        url = m.get("vivino", "")
        w = {
            "id": slug(name), "name": clean(name), "producer": plain(m.get("winemaker", "")),
            "year": int(m["year"]) if m.get("year", "").isdigit() else None,
            "type": kind if kind in TYPES else None,
            "region": region, "regionBase": base_region(region),
            "country": plain(m.get("country", "")), "style": STYLES.get(plain(m.get("style", ""))),
            "varieties": [names.get(v.lower(), v) for v in links(m.get("varieties", ""))],
            "clubRating": number(m.get("rating", "")),
            "vivino": {
                "url": url if url.startswith("https://") else None, "rating": rating,
                "count": int(number(m.get("vivino_ratings_count", "")) or 0) or None,
                "scope": m.get("vivino_scope") or None,
            },
        }
        out.append(w)
    return out


def strip_metadata(path: Path) -> None:
    """Drop EXIF/XMP/IPTC/comment segments, which can hold GPS coordinates."""
    d = path.read_bytes()
    if d[:2] != b"\xff\xd8":
        raise ValueError(f"not a JPEG: {path}")
    out, i = bytearray(d[:2]), 2
    while d[i + 1] != 0xDA:
        end = i + 2 + int.from_bytes(d[i + 2:i + 4], "big")
        if d[i + 1] not in (0xE1, 0xED, 0xFE):
            out += d[i:end]
        i = end
    path.write_bytes(out + d[i:])


def initials(names: set[str]) -> dict[str, str]:
    """Initials per member. People who share them get more letters: JSh, JSi."""
    short = {n: "".join(p[0] for p in n.split()).upper() for n in names}
    out = {}
    for n, code in short.items():
        rivals = [x.split()[-1] for x in names if x != n and short[x] == code]
        last, k = n.split()[-1], 1
        while k < len(last) and any(r[:k].lower() == last[:k].lower() for r in rivals):
            k += 1
        out[n] = code[:-1] + last[0].upper() + last[1:k].lower() if rivals else code
    if len(set(out.values())) != len(out):
        sys.exit("Two members have the same initials")
    return out


def photo(name: str, new_name: str) -> str:
    dst = ROOT / "public/img" / new_name
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "70", "-Z", "1200",
                    str(VAULT / "Assets" / name), "--out", str(dst)], check=True, capture_output=True)
    strip_metadata(dst)
    return f"img/{new_name}"


def place(location: str, host: str | None, code: dict[str, str]) -> dict:
    """A home becomes the initials of whoever lives there. Anything else is a public place."""
    if not location.lower().startswith("casa d"):
        return {"home": None, "location": location}
    owner = next((n for n in code if n in location), host)   # nicknames: assume the host's home
    return {"home": code[owner] if owner else None, "location": ""}


def read_events(wine_ids: set[str], allowed: set[str], today: str) -> list[dict]:
    kept = []
    for name, m, body in notes("Events"):
        if not m.get("date") or m["date"] > today:
            print(f"  skipped future or undated event: {name}", file=sys.stderr)
            continue
        kept.append((name, m, body))
    everyone = {n for n, _, _ in notes("Members")}
    for _, m, _ in kept:
        everyone |= set(links(m.get("host", "")) + links(m.get("attendees", "")))
    code = initials(everyone)

    for old in (ROOT / "public/img").glob("*.jpg"):   # generated files, made again below
        old.unlink()
    out = []
    for name, m, body in kept:
        host = (links(m.get("host", "")) or [None])[0]
        attendees = list(dict.fromkeys(([host] if host else []) + links(m.get("attendees", ""))))
        wines = []
        for w in links(section(body, "Bottles tasted")):
            if slug(w) in wine_ids:
                wines.append(slug(w))
            else:
                print(f"  {name}: no wine note for {w}", file=sys.stderr)
        embeds = [clean(x) for x in re.findall(r"!\[\[([^\]|]+)", body)]
        out.append({
            "id": m["date"], "date": m["date"], "host": code[host] if host else None,
            "theme": plain(m.get("theme", "")), **place(plain(m.get("location", "")), host, code),
            "attendees": [code[a] for a in attendees], "wines": list(dict.fromkeys(wines)),
            "photos": [photo(f, f"{m['date']}-{i}.jpg")
                       for i, f in enumerate((f for f in embeds if f in allowed), 1)],
        })
    if len({e["id"] for e in out}) != len(out):
        sys.exit("Two events on the same day: event ids must be unique")
    leaked = [n for n in everyone if n in json.dumps(out, ensure_ascii=False)]
    if leaked:
        sys.exit(f"{len(leaked)} full member name(s) would leak into the data, stopped")
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--with-people", action="store_true", help="also export photos that show people")
    ap.add_argument("--today", default=dt.date.today().isoformat())
    a = ap.parse_args()
    if not VAULT.is_dir():
        sys.exit(f"Vault not found: {VAULT} (set WINE_VAULT)")
    cfg_path = ROOT / "tools/photos.local.json"
    cfg = json.loads(nfc(cfg_path.read_text(encoding="utf-8"))) if cfg_path.exists() else {}
    allowed = set(cfg.get("bottles", [])) | set(cfg.get("people", []) if a.with_people else [])
    (ROOT / "public/img").mkdir(parents=True, exist_ok=True)

    varieties = read_varieties()
    wines = read_wines({v["name"].lower(): v["name"] for v in varieties})
    events = read_events({w["id"] for w in wines}, allowed, a.today)
    tasted = {w for e in events for w in e["wines"]}
    for w in wines:
        if w["id"] not in tasted:
            print(f"  wine not in any event: {w['name']}", file=sys.stderr)
    club = {"updated": a.today, "events": sorted(events, key=lambda e: e["date"]),
            "wines": wines, "varieties": varieties}
    out = ROOT / "public/data/club.json"
    out.write_text(json.dumps(club, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(events)} events, {len(wines)} wines, {len(varieties)} varieties -> {out}")


if __name__ == "__main__":
    main()
