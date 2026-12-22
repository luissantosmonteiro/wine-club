from collections import Counter
from _common import load, ranked, show

club = load()
grapes = {w["id"]: w["varieties"] for w in club["wines"]}
rows = []
for year in ("2025", "2026"):
    tasted = {w for e in club["events"] if e["date"].startswith(year) for w in e["wines"]}
    top = ranked(Counter(v for w in tasted for v in grapes[w]))[:3]
    rows += [[year, v, n] for v, n in top]
show(rows)
