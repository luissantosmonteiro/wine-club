#!/usr/bin/env python3
"""Run a kata and compare its answer with the expected rows.

  python3 practice/check.py python 01
  python3 practice/check.py sql 03
  python3 practice/check.py all            every kata you have written
  python3 practice/check.py --db           only (re)build practice/build/club.db

A kata gets the path of club.json as its first argument and prints a JSON list
of rows. SQL is different: the file holds one SELECT, and its rows are the answer.
"""
import json, shutil, sqlite3, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA, BUILD = HERE / "data/club.json", HERE / "build"
LANGS = {
    "python": (".py", ["python3"]),
    "typescript": (".ts", ["node"]),            # Node 22.18+ runs TypeScript directly
    "sql": (".sql", None),
    "swift": (".swift", ["swift"]),
    "csharp": (".cs", ["dotnet", "run"]),       # needs .NET 10 or later
    "go": (".go", ["go", "run"]),
    "solutions": (".py", ["python3"]),
}


def build_db() -> Path:
    BUILD.mkdir(exist_ok=True)
    path = BUILD / "club.db"
    path.unlink(missing_ok=True)
    club = json.loads(DATA.read_text(encoding="utf-8"))
    with sqlite3.connect(path) as db:
        db.executescript("""
        CREATE TABLE event(id TEXT PRIMARY KEY, date TEXT, host TEXT, theme TEXT, home TEXT, location TEXT);
        CREATE TABLE wine(id TEXT PRIMARY KEY, name TEXT, producer TEXT, year INT, type TEXT,
                          region TEXT, country TEXT, style TEXT, vivino REAL, votes INT);
        CREATE TABLE grape(wine_id TEXT REFERENCES wine, variety TEXT);
        CREATE TABLE attendance(event_id TEXT REFERENCES event, member TEXT);
        CREATE TABLE tasting(event_id TEXT REFERENCES event, wine_id TEXT REFERENCES wine, position INT);
        """)
        for e in club["events"]:
            db.execute("INSERT INTO event VALUES(?,?,?,?,?,?)",
                       [e[k] for k in ("id", "date", "host", "theme", "home", "location")])
            db.executemany("INSERT INTO attendance VALUES(?,?)", [(e["id"], a) for a in e["attendees"]])
            db.executemany("INSERT INTO tasting VALUES(?,?,?)",
                           [(e["id"], w, i) for i, w in enumerate(e["wines"], 1)])
        for w in club["wines"]:
            db.execute("INSERT INTO wine VALUES(?,?,?,?,?,?,?,?,?,?)",
                       [w[k] for k in ("id", "name", "producer", "year", "type", "regionBase", "country", "style")]
                       + [w["vivino"]["rating"], w["vivino"]["count"]])
            db.executemany("INSERT INTO grape VALUES(?,?)", [(w["id"], v) for v in w["varieties"]])
    return path


def run(lang: str, kata: str) -> bool | None:
    ext, cmd = LANGS[lang]
    found = sorted((HERE / lang).glob(f"{kata}*{ext}"))
    expected = next((HERE / "expected").glob(f"{kata}*.json"), None)
    if not found or not expected:
        print(f"-  {lang} {kata}: not written yet")
        return None
    if lang == "sql":
        with sqlite3.connect(build_db()) as db:
            try:
                got = [list(r) for r in db.execute(found[0].read_text(encoding="utf-8"))]
            except sqlite3.Error as err:
                print(f"✗  sql {kata}: {err}")
                return False
    else:
        if not shutil.which(cmd[0]):
            print(f"-  {lang} {kata}: `{cmd[0]}` is not installed")
            return None
        p = subprocess.run([*cmd, str(found[0]), str(DATA)], capture_output=True, text=True)
        try:
            got = json.loads(p.stdout)
        except json.JSONDecodeError:
            print(f"✗  {lang} {kata}: did not print JSON\n{(p.stderr or p.stdout)[-1500:]}")
            return False
    want = json.loads(expected.read_text(encoding="utf-8"))
    if got == want:
        print(f"✓  {lang} {kata}")
        return True
    print(f"✗  {lang} {kata}: {len(got)} rows, expected {len(want)}")
    for i in range(max(len(got), len(want))):
        g, w = (x[i] if i < len(x) else None for x in (got, want))
        if g != w:
            print(f"   first difference, row {i + 1}: got {g}, expected {w}")
            break
    return False


def main() -> None:
    a = sys.argv[1:]
    if a == ["--db"]:
        print(build_db())
    elif a == ["all"]:
        katas = sorted(p.stem[:2] for p in (HERE / "expected").glob("*.json"))
        done = [run(l, k) for l in LANGS for k in katas if list((HERE / l).glob(f"{k}*{LANGS[l][0]}"))]
        sys.exit(1 if False in done else 0)
    elif len(a) == 2 and a[0] in LANGS:
        sys.exit(0 if run(*a) else 1)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
