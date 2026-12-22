"""Kata 01, worked example: how many wines of each type?"""
import json, sys
from collections import Counter

with open(sys.argv[1], encoding="utf-8") as f:
    club = json.load(f)

counts = Counter(w["type"] or "unknown" for w in club["wines"])
rows = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
print(json.dumps(rows, ensure_ascii=False))
