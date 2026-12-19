"""Original background score, synthesised: a light, bouncy pluck groove that sits under the voice.

Ricks-style beds are unobtrusive and keep moving; the score follows the story's sections:
  setup (bouncy) -> secret act (sparser, muted) -> reveal (drop to pads, then back) -> payoff (full).
Sections are given in seconds by mix.py from words.json, so the music re-times with the voice.
"""
import numpy as np
from synth import SR, lowpass, highpass, norm, rng

BPM = 104
BEAT = 60 / BPM
# I - vi - IV - V in F major (Hz of chord tones)
F4 = 349.23
def hz(semi):
    return F4 * 2 ** (semi / 12)
CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]   # F, Dm, Bb, C (relative to F4)
BASS = [-12, -15, -19, -17]


def pluck_fast(f, dur):
    """cheap pluck: decaying sine + 2nd/3rd harmonics (Karplus-Strong in pure Python is slow)"""
    t = np.arange(int(dur * SR)) / SR
    y = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 7)
    return y * np.minimum(1, t * 400)


def bass_note(f, dur):
    t = np.arange(int(dur * SR)) / SR
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return y * np.exp(-t * 2.5) * np.minimum(1, t * 200)


def kick():
    t = np.arange(int(0.25 * SR)) / SR
    return np.sin(2 * np.pi * (45 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 14)


def hat(open_=False):
    t = np.arange(int((0.12 if open_ else 0.04) * SR)) / SR
    return highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * (25 if open_ else 90)) * 0.5


def pad(freqs, dur):
    t = np.arange(int(dur * SR)) / SR
    y = sum(np.sin(2 * np.pi * f * t + i) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) for i, f in enumerate(freqs))
    e = np.minimum(1, np.minimum(t / 0.5, (dur - t) / 0.5))
    return lowpass(y * e, 1800)


def place(out, x, start, gain=1.0):
    s = int(start * SR)
    if s >= len(out):
        return
    e = min(len(out), s + len(x))
    out[s:e] += x[: e - s] * gain


def score(total, sections):
    """sections: list of (start_s, mode) with mode in {"full","sparse","reveal","payoff"}"""
    out = np.zeros(int(total * SR) + SR)
    bar = BEAT * 4
    nbars = int(total / bar) + 2
    def mode_at(t):
        m = sections[0][1]
        for s, mm in sections:
            if t >= s:
                m = mm
        return m
    for b in range(nbars):
        t0 = b * bar
        ch = CHORDS[b % 4]
        m = mode_at(t0)
        if m == "reveal":
            place(out, pad([hz(c) / 2 for c in ch], bar + 0.4), t0, 0.12)
            place(out, pluck_fast(hz(ch[2]) * 2, 1.2), t0, 0.08)
            continue
        place(out, bass_note(hz(BASS[b % 4]), BEAT * 1.8), t0, 0.5)
        place(out, bass_note(hz(BASS[b % 4]), BEAT * 1.8), t0 + BEAT * 2, 0.4)
        # pluck arpeggio, 8ths with a bounce
        pattern = [0, 1, 2, 1, 0, 2, 1, 2] if m != "sparse" else [0, None, 2, None, 1, None, 2, None]
        for i, idx in enumerate(pattern):
            if idx is None:
                continue
            f = hz(ch[idx]) * (2 if i % 4 == 2 else 1)
            place(out, pluck_fast(f, 0.5), t0 + i * BEAT / 2 + (0.012 if i % 2 else 0), 0.22 if m != "sparse" else 0.16)
        if m in ("full", "payoff"):
            for k in range(4):
                place(out, kick(), t0 + k * BEAT, 0.55 if k % 2 == 0 else 0.35)
                place(out, hat(), t0 + k * BEAT + BEAT / 2, 0.25)
            if m == "payoff":
                place(out, pad([hz(c) for c in ch], bar + 0.3), t0, 0.07)
                place(out, hat(True), t0 + BEAT * 3.5, 0.2)
        elif m == "sparse":
            place(out, hat(), t0 + BEAT, 0.15)
            place(out, hat(), t0 + BEAT * 3, 0.15)
    return norm(out[: int(total * SR)], 0.8)
