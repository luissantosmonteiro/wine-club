import json, sys
from datetime import date, timedelta
from pathlib import Path
from _common import show

DAYS = [1, 3, 7, 14, 30]
state = {}
for r in json.loads((Path(sys.argv[1]).parent / "reviews.json").read_text()):
    box = min(state.get(r["card"], (0,))[0] + 1, 5) if r["right"] else 1
    state[r["card"]] = (box, (date.fromisoformat(r["day"]) + timedelta(DAYS[box - 1])).isoformat())
show([[card, *state[card]] for card in sorted(state)])
