# usage: python scripts/frames.py words.json "phrase" "phrase#2" ...   -> name:frame list (+5 frames into each phrase)
import json, re, sys
W = json.load(open(sys.argv[1]))
n = lambda s: re.sub(r"[^a-z0-9']", "", s.lower().replace("’", "'"))
toks = [n(w["w"]) for w in W]
def at(p):
    p, _, nth = p.partition("#"); want = [n(x) for x in p.split()]; seen = 0
    for i in range(len(toks) - len(want) + 1):
        if toks[i:i + len(want)] == want:
            seen += 1
            if seen == (int(nth) if nth else 1): return int(W[i]["start"] * 30)
    raise SystemExit("missing " + p)
print(",".join(f"{re.sub('[^a-z0-9]', '', p.lower())[:10]}:{at(p) + 5}" for p in sys.argv[2:]))
