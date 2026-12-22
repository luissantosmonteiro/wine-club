import json, sys


def load():
    with open(sys.argv[1], encoding="utf-8") as f:
        return json.load(f)


def show(rows):
    print(json.dumps(rows, ensure_ascii=False))


def ranked(counter):
    return sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))
