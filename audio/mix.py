#!/usr/bin/env python3
"""Build the full soundtrack for a short from words.json + a cue table.

  python audio/mix.py --words remotion/src/shorts/airport/words.json \
                      --cues audio/cues_airport.json \
                      [--voice voice.wav] \
                      --out remotion/public/airport

Writes mix.wav (48 kHz stereo, exact video length, -14 LUFS), stems/{voice,music,sfx,beds}.wav
and cues.md (a readable list of every sound and its frame).

Mix targets from the Ricks breakdown: voice on top and never fighting the music; music ~15-20 dB
under the voice while he speaks (ducked from the voice's own envelope, or from words.json when no
voice is given); SFX ~6 dB under the voice; heavy compression, -14 LUFS integrated.
Without --voice you get a guide mix (music + sfx + beds) to edit against.
"""
import argparse, json, os, re, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(__file__))
import synth  # noqa: E402
from synth import SR  # noqa: E402
import music  # noqa: E402


def norm_tok(s):
    return re.sub(r"[^a-z0-9']", "", s.lower().replace("’", "'"))


class Words:
    def __init__(self, words, fps):
        self.w, self.fps = words, fps
        self.t = [norm_tok(x["w"]) for x in words]

    def sec(self, phrase):
        p, _, nth = phrase.partition("#")
        want = [norm_tok(x) for x in p.split()]
        seen = 0
        for i in range(len(self.t) - len(want) + 1):
            if self.t[i:i + len(want)] == want:
                seen += 1
                if seen == (int(nth) if nth else 1):
                    return self.w[i]["start"]
        raise SystemExit(f'cue phrase not in words.json: "{phrase}"')

    def frame(self, phrase):
        return int(self.sec(phrase) * self.fps)

    @property
    def end(self):
        return self.w[-1]["end"]


def place(buf, x, start_s, gain=1.0):
    s = int(round(start_s * SR))
    if s < 0:
        x, s = x[-s:], 0
    e = min(len(buf), s + len(x))
    if e > s:
        buf[s:e] += x[: e - s] * gain


def envelope(x, attack=0.01, release=0.25):
    a, r = np.exp(-1 / (attack * SR)), np.exp(-1 / (release * SR))
    rect = np.abs(x)
    # fast one-pole follower in blocks (vectorised approximation)
    sm = signal.lfilter([1 - r], [1, -r], rect)
    sm = np.maximum(sm, signal.lfilter([1 - a], [1, -a], rect) * 0.5)
    return sm


def speech_activity(words, n):
    act = np.zeros(n)
    for w in words.w:
        s, e = int(w["start"] * SR), int((w["end"] + 0.12) * SR)
        act[s:e] = 1.0
    # smooth so the duck breathes instead of chattering
    k = int(0.15 * SR)
    return np.convolve(act, np.ones(k) / k, mode="same")


def compress(x, thresh_db=-18, ratio=4.0, attack=0.005, release=0.12, makeup_db=6):
    env = envelope(x, attack, release) + 1e-9
    lvl = 20 * np.log10(env)
    over = np.maximum(0, lvl - thresh_db)
    gain_db = -over * (1 - 1 / ratio) + makeup_db
    return x * 10 ** (gain_db / 20)


def lufs(x):
    """ITU-R BS.1770 integrated loudness (mono or stereo), with gating."""
    if x.ndim == 1:
        x = x[:, None]
    # K-weighting
    b1, a1 = signal.iirfilter(2, 1681.97, btype="highpass", ftype="butter", fs=SR)  # approx stage
    shelf_b, shelf_a = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    hp_b, hp_a = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    y = signal.lfilter(hp_b, hp_a, signal.lfilter(shelf_b, shelf_a, x, axis=0), axis=0)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([np.mean(y[i:i + blk] ** 2, axis=0).sum() for i in range(0, len(y) - blk, hop)])
    if len(ms) == 0:
        return -70.0
    l = -0.691 + 10 * np.log10(ms + 1e-12)
    g = ms[l > -70]
    rel = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g2 = ms[(l > -70) & (l > rel)]
    return float(-0.691 + 10 * np.log10(np.mean(g2) + 1e-12))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", required=True)
    ap.add_argument("--cues", required=True)
    ap.add_argument("--voice")
    ap.add_argument("--out", required=True)
    ap.add_argument("--frames", type=int, help="exact video length in frames (default: last word + 2 frames)")
    ap.add_argument("--music_db", type=float, default=-17.0, help="music level under the voice")
    ap.add_argument("--sfx_db", type=float, default=-6.0)
    ap.add_argument("--target", type=float, default=-14.0)
    a = ap.parse_args()

    cues = json.load(open(a.cues))
    fps = cues.get("fps", 30)
    W = Words(json.load(open(a.words)), fps)
    frames = a.frames or int(np.ceil(W.end * fps)) + 2
    total = frames / fps
    n = int(round(total * SR))
    os.makedirs(os.path.join(a.out, "stems"), exist_ok=True)
    lines = [f"# Sound cues ({frames} frames @ {fps} fps, {total:.2f} s)\n", "| frame | time | sound | phrase |", "|---|---|---|---|"]

    # ---- voice
    voice = np.zeros(n, np.float32)
    if a.voice:
        sr, v = wavfile.read(a.voice)
        v = v.astype(np.float32)
        if v.ndim > 1:
            v = v.mean(axis=1)
        v /= np.max(np.abs(v)) + 1e-9
        if sr != SR:
            v = signal.resample_poly(v, SR, sr)
        v = synth.highpass(v, 80)
        v = compress(v, -20, 3.5, makeup_db=8)
        voice[: min(n, len(v))] = v[:n]
        duck_src = np.minimum(1, envelope(voice, 0.01, 0.35) * 6)
    else:
        duck_src = speech_activity(W, n)

    # ---- music with sections and ducking
    sections = [(W.sec(p), m) for p, m in cues["music"]]
    mus = music.score(total, sections)[:n]
    mus = np.pad(mus, (0, n - len(mus)))
    duck_db = a.music_db * duck_src + (a.music_db + 8) * (1 - duck_src)  # louder in the gaps
    mus = mus * 10 ** (duck_db / 20)
    # tail: let the last bar ring a little louder on the payoff image
    lines.append(f"| 0 | 0.00 | music sections: {', '.join(m for _, m in sections)} | |")

    # ---- beds (room tone per location, crossfaded at cuts)
    beds = np.zeros(n, np.float32)
    marks = [(W.sec(p), kind) for p, kind in cues["beds"]] + [(total, None)]
    for (s, kind), (e, _) in zip(marks, marks[1:]):
        dur = e - s + 0.15
        bed = synth.room_tone(dur, kind)
        fade = int(0.08 * SR)
        bed[:fade] *= np.linspace(0, 1, fade)
        bed[-fade:] *= np.linspace(1, 0, fade)
        place(beds, bed, s, 10 ** (-24 / 20))
        lines.append(f"| {int(s * fps)} | {s:.2f} | bed: {kind} | |")

    # ---- one-shot SFX
    sfx = np.zeros(n, np.float32)
    cache = {}
    for c in cues["sfx"]:
        s = W.sec(c["at"]) + c.get("off", 0) / fps
        if c["fx"] not in cache:
            cache[c["fx"]] = synth.SFX[c["fx"]]()
        place(sfx, cache[c["fx"]], s, c.get("gain", 1.0))
        lines.append(f"| {int(round(s * fps))} | {s:.2f} | {c['fx']} | {c['at']} |")
    for c in cues.get("loops", []):
        s, e = W.sec(c["from"]), W.sec(c["to"])
        if c["fx"] == "tug_engine":
            x = synth.tug_engine(e - s)
        elif c["fx"] == "clock_ticks":
            x = synth.clock_ticks(e - s, c.get("rate", 1.0))
        else:
            x = synth.jet_far(e - s)
        place(sfx, x, s, c.get("gain", 1.0))
        lines.append(f"| {int(s * fps)}–{int(e * fps)} | {s:.2f} | {c['fx']} (loop) | {c['from']} → {c['to']} |")
    sfx *= 10 ** (a.sfx_db / 20)

    # ---- sum, glue compression, loudness
    mono_bus = voice + mus + sfx + beds
    bus = compress(mono_bus, -16, 2.5, 0.01, 0.2, makeup_db=3)
    # simple stereo: voice centre, music/beds slightly widened with a short Haas offset
    d = int(0.012 * SR)
    side = np.pad((mus + beds) * 0.25, (d, 0))[:n]
    L, R = bus + side, bus - side
    st = np.stack([L, R], axis=1)
    g = 10 ** ((a.target - lufs(st)) / 20)
    st *= g
    peak = np.max(np.abs(st))
    if peak > 0.97:  # brick-wall-ish limiter: soft clip above -0.3 dBFS
        st = np.tanh(st / 0.97) * 0.97
    final_lufs = lufs(st)

    out = os.path.join(a.out, "mix.wav")
    wavfile.write(out, SR, (np.clip(st, -1, 1) * 32767).astype(np.int16))
    for name, x in [("voice", voice), ("music", mus), ("sfx", sfx), ("beds", beds)]:
        wavfile.write(os.path.join(a.out, "stems", f"{name}.wav"), SR, (np.clip(x * g, -1, 1) * 32767).astype(np.int16))
    lines.insert(1, f"Integrated loudness {final_lufs:.1f} LUFS (target {a.target}). Voice: {'yes' if a.voice else 'NO (guide mix)'}\n")
    open(os.path.join(a.out, "cues.md"), "w").write("\n".join(lines) + "\n")
    print(f"{out}: {total:.2f} s, {final_lufs:.1f} LUFS, peak {np.max(np.abs(st)):.2f}, voice={'yes' if a.voice else 'guide only'}")


if __name__ == "__main__":
    main()
