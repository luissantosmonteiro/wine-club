from _common import load, ranked, show

best, current = {}, {}
for e in sorted(load()["events"], key=lambda e: e["date"]):
    current = {m: current.get(m, 0) + 1 for m in e["attendees"]}   # absent: streak is gone
    for m, n in current.items():
        best[m] = max(best.get(m, 0), n)
show(sorted(best.items(), key=lambda kv: (-kv[1], kv[0])))
