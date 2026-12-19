"""Synthesised sound effects + small DSP kit. No samples, no licences: everything is generated.

All functions return float32 mono numpy arrays at SR (48 kHz), peak around 0.5-0.9.
Designed for the Ricks-style edit: whooshes on camera moves, pops on cartoon effects,
paper, dings, ticks, a room-tone bed per location.
"""
import numpy as np
from scipy import signal

SR = 48000
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def env_adsr(n, a=0.005, d=0.05, s=0.6, r=0.1):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    sus = max(0, n - a - d - r)
    e = np.concatenate([np.linspace(0, 1, a, False), np.linspace(1, s, d, False), np.full(sus, s), np.linspace(s, 0, r)])
    return np.pad(e, (0, max(0, n - len(e))))[:n]


def bandpass(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "lowpass", fs=SR, output="sos"), x)


def highpass(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "highpass", fs=SR, output="sos"), x)


def norm(x, peak=0.8):
    m = np.max(np.abs(x)) + 1e-9
    return (x / m * peak).astype(np.float32)


def sweep_filter(noise, f0, f1, q=2.0, block=256):
    """time-varying band-pass via block processing (cheap and good enough for whooshes)."""
    out = np.zeros_like(noise)
    n = len(noise)
    zi = None
    for s in range(0, n, block):
        k = s / max(1, n - 1)
        fc = f0 * (f1 / f0) ** k
        bw = fc / q
        b, a = signal.butter(2, [max(30, fc - bw / 2), min(SR / 2 - 100, fc + bw / 2)], "bandpass", fs=SR)
        if zi is None:
            zi = signal.lfilter_zi(b, a) * 0
        out[s:s + block], zi = signal.lfilter(b, a, noise[s:s + block], zi=zi)
    return out


# ------------------------------------------------------------------ effects
def whoosh(dur=0.45, up=True, bright=1.0):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    f0, f1 = (300, 3500 * bright) if up else (3500 * bright, 300)
    y = sweep_filter(x, f0, f1, q=1.6)
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.6
    return norm(y * e, 0.7)


def whip(dur=0.22):
    """fast camera whip: short, bright, a little stereo-less swish"""
    n = int(dur * SR)
    y = sweep_filter(rng.standard_normal(n), 900, 7000, q=1.2)
    e = np.exp(-np.linspace(0, 6, n)) * np.minimum(1, np.linspace(0, 12, n))
    return norm(y * e, 0.75)


def pop(pitch=900):
    t = t_(0.09)
    f = pitch * np.exp(-t * 18) + 180
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40)
    return norm(y, 0.8)


def sparkle():
    out = np.zeros(int(0.6 * SR))
    for i, f in enumerate([2093, 2637, 3136, 3951, 4699]):
        t = t_(0.35)
        tone = np.sin(2 * np.pi * f * t) * np.exp(-t * 14)
        s = int(i * 0.045 * SR)
        out[s:s + len(tone)] += tone
    return norm(out, 0.5)


def ding(f=1318.5):
    t = t_(1.2)
    y = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for a, m, d in [(1, 1, 3), (0.5, 2.76, 5), (0.25, 5.4, 8), (0.15, 8.9, 12)])
    return norm(y, 0.6)


def tick():
    t = t_(0.03)
    return norm(bandpass(rng.standard_normal(len(t)), 2000, 6000) * np.exp(-t * 250), 0.6)


def clock_ticks(dur, rate=1.0):
    out = np.zeros(int(dur * SR))
    k = tick()
    step = int(SR / rate)
    for s in range(0, len(out) - len(k), step):
        out[s:s + len(k)] += k * (1 if (s // step) % 2 == 0 else 0.7)
    return out.astype(np.float32)


def paper(dur=0.35, density=40):
    n = int(dur * SR)
    out = np.zeros(n)
    for _ in range(int(density * dur)):
        s = rng.integers(0, max(1, n - 2000))
        L = rng.integers(400, 2000)
        out[s:s + L] += bandpass(rng.standard_normal(L), 1500, 7000) * np.hanning(L)
    return norm(out, 0.6)


def paper_pour(dur=2.0):
    return norm(paper(dur, 90) * np.minimum(1, np.linspace(0.3, 1.4, int(dur * SR))), 0.6)


def bulb():
    t = t_(0.7)
    y = np.sin(2 * np.pi * 880 * t) * 0.6 + np.sin(2 * np.pi * 1320 * t) * 0.4
    return norm(y * np.exp(-t * 5) * np.minimum(1, t * 200), 0.6)


def boing():
    t = t_(0.5)
    f = 220 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 6)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6), 0.6)


def stamp():
    t = t_(0.25)
    thump = np.sin(2 * np.pi * (90 * np.exp(-t * 20) + 50) * t) * np.exp(-t * 18)
    click = highpass(rng.standard_normal(len(t)), 2000) * np.exp(-t * 120) * 0.4
    return norm(thump + click, 0.8)


def tug_engine(dur):
    t = t_(dur)
    hum = sum(np.sin(2 * np.pi * f * t + rng.random() * 6) / (i + 1) for i, f in enumerate([48, 96, 144, 192]))
    rumble = lowpass(rng.standard_normal(len(t)), 300) * 0.6
    e = np.minimum(1, np.minimum(t / 0.4, (dur - t) / 0.6))
    return norm((hum + rumble) * e, 0.5)


def jet_far(dur):
    n = int(dur * SR)
    y = bandpass(rng.standard_normal(n), 200, 2500) + 0.5 * lowpass(rng.standard_normal(n), 150)
    e = np.minimum(1, np.minimum(t_(dur) / 1.0, (dur - t_(dur)) / 1.0))
    return norm(y * e, 0.4)


def room_tone(dur, kind="hall"):
    """location bed: hall = airy murmur + PA hum, office = quiet HVAC, apron = wind + distant jets"""
    n = int(dur * SR)
    if kind == "apron":
        y = lowpass(rng.standard_normal(n), 900) * 0.8 + bandpass(rng.standard_normal(n), 300, 2000) * 0.25
    elif kind == "office":
        y = lowpass(rng.standard_normal(n), 400) * 0.5 + np.sin(2 * np.pi * 60 * t_(dur)) * 0.03
    else:
        murmur = np.zeros(n)
        for _ in range(int(dur * 6)):  # unintelligible voices: band-limited noise grains with formant-ish bands
            s = rng.integers(0, max(1, n - 12000)); L = rng.integers(3000, 12000)
            f = rng.uniform(350, 900)
            murmur[s:s + L] += bandpass(rng.standard_normal(L), f, f * 2.2) * np.hanning(L) * rng.uniform(0.3, 1)
        y = murmur + lowpass(rng.standard_normal(n), 500) * 0.4
    return norm(y, 0.35)


def flash_shimmer():
    t = t_(0.8)
    y = sweep_filter(rng.standard_normal(len(t)), 6000, 1200, q=2) * np.exp(-t * 4)
    sp = sparkle()
    y[: min(len(y), len(sp))] += sp[: len(y)] * 0.5
    return norm(y, 0.6)


SFX = {
    "whoosh": lambda: whoosh(0.45, True), "whoosh_down": lambda: whoosh(0.5, False), "whip": whip,
    "pop": pop, "pop_low": lambda: pop(500), "sparkle": sparkle, "ding": ding, "paper": paper,
    "paper_pour": paper_pour, "bulb": bulb, "boing": boing, "stamp": stamp, "flash": flash_shimmer, "tick": tick,
}
