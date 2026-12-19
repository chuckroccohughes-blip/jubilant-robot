#!/usr/bin/env python3
"""Word timings for a short.

Everything in the picture and the sound is timed to words.json:
  [{"w": "airport", "start": 0.31, "end": 0.62}, ...]   (seconds)

Two modes:
  python tools/words.py fake  script.txt words.json [--wpm 230]
      Placeholder timings at the Ricks pace (~230 wpm, tiny pauses at punctuation),
      so you can block cameras and sound before the voice exists.

  python tools/words.py align script.txt voice.wav words.json
      Real timings from a recorded/generated voice. Uses faster-whisper (pip install faster-whisper)
      or openai-whisper, then maps the recognised words onto the SCRIPT's words so the spelling,
      punctuation and count always match the script (the picture looks words up by script text).

Hand-fix words.json afterwards if a word is late: every visual reaction should land 0-3 frames
before its word.
"""
import json, re, sys, difflib


def script_words(path):
    txt = open(path, encoding="utf-8").read()
    txt = re.sub(r"\[\d\]", " ", txt)
    return [w for w in txt.split() if w.strip()]


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def fake(script, out, wpm=230.0):
    words = script_words(script)
    per = 60.0 / wpm
    t = 0.05  # voice starts on frame 1-2: no intro
    res = []
    for w in words:
        letters = max(1, len(norm(w)))
        dur = per * (0.55 + 0.09 * letters)  # long words take longer
        dur = min(max(dur, 0.13), 0.55)
        res.append({"w": w, "start": round(t, 3), "end": round(t + dur * 0.92, 3)})
        t += dur
        if w.endswith((".", "?", "!", "…")):
            t += 0.16  # almost no pauses: Ricks total gap < 1 s per video
        elif w.endswith((",", ":", ";")):
            t += 0.06
    # rescale so the average pace is exactly wpm
    target = len(words) * per + 0.3
    k = target / (res[-1]["end"] + 0.25)
    for r in res:
        r["start"] = round(r["start"] * k, 3)
        r["end"] = round(r["end"] * k, 3)
    json.dump(res, open(out, "w"), indent=0)
    print(f"{len(res)} words, {res[-1]['end']:.2f} s, {len(res) / res[-1]['end'] * 60:.0f} wpm -> {out}")


def recognise(wav):
    try:
        from faster_whisper import WhisperModel
        m = WhisperModel("small.en", compute_type="int8")
        segs, _ = m.transcribe(wav, word_timestamps=True)
        return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    except ImportError:
        import whisper
        m = whisper.load_model("small.en")
        r = m.transcribe(wav, word_timestamps=True)
        return [(w["word"].strip(), w["start"], w["end"]) for s in r["segments"] for w in s["words"]]


def align(script, wav, out):
    sw = script_words(script)
    rw = recognise(wav)
    a = [norm(w) for w in sw]
    b = [norm(w) for w, _, _ in rw]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(sw)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = rw[j1 + k][1:]
        elif tag == "replace" and j2 > j1:
            # spread the recognised span over the script span
            t0, t1 = rw[j1][1], rw[j2 - 1][2]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
    # fill gaps by interpolation
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.25)
            times[i] = (prev, max(prev + 0.05, nxt))
    res = [{"w": w, "start": round(s, 3), "end": round(e, 3)} for w, (s, e) in zip(sw, times)]
    json.dump(res, open(out, "w"), indent=0)
    miss = sum(1 for t in sm.get_opcodes() if t[0] != "equal")
    print(f"aligned {len(res)} words ({miss} non-exact spans), {res[-1]['end']:.2f} s -> {out}")


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "fake":
        wpm = float(sys.argv[sys.argv.index("--wpm") + 1]) if "--wpm" in sys.argv else 230.0
        fake(sys.argv[2], sys.argv[3], wpm)
    elif mode == "align":
        align(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        sys.exit(__doc__)
