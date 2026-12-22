from _common import load, show

SYNONYMS = {"Tinta Roriz": "Tempranillo", "Aragonez": "Tempranillo",
            "Tinta Amarela": "Trincadeira", "Maria Gomes": "Fernão Pires"}


def traits(w):
    t = {("grape", SYNONYMS.get(v, v)) for v in w["varieties"]}
    return t | {(k, w[k]) for k in ("type", "style", "regionBase") if w[k]}


wines = load()["wines"]
target = traits(next(w for w in wines if w["id"] == "mouchao-2017"))
scored = []
for w in wines:
    t = traits(w)
    if w["id"] != "mouchao-2017":
        scored.append([w["id"], round(len(t & target) / len(t | target), 3)])
show(sorted(scored, key=lambda r: (-r[1], r[0]))[:5])
