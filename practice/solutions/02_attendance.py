from collections import Counter
from _common import load, ranked, show

show(ranked(Counter(a for e in load()["events"] for a in e["attendees"])))
