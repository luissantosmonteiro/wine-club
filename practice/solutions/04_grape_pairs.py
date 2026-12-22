from collections import Counter
from itertools import combinations
from _common import load, ranked, show

pairs = Counter(p for w in load()["wines"] for p in combinations(sorted(set(w["varieties"])), 2))
show([[a, b, n] for (a, b), n in ranked(pairs)[:5]])
