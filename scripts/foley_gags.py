"""Sounds that only a film gone wrong has a use for: the farm, the office, the shop, and the ones
nobody in the mansion will own up to. Those last are made here, one pulse at a time.

  ~/.cache/game-forge/bl/bin/python scripts/foley_gags.py [name ...]    # reads output/gags/foley, writes public/audio
"""
import sys
from pathlib import Path

import numpy as np
from mix import OUT, SR, band, fade, onsets, read, speed, write

SRC = Path("output/gags/foley")
# name: file, start, seconds, peak, low cut, tail, speed
CUTS = {
    "moo": ("moo", 0.95, 2.35, 0.75, 60, 0.35, 1),
    "goat": ("goat", 1.68, 1.4, 0.8, 140, 0.2, 1),
    "rooster": ("rooster2", 0.0, 2.4, 0.75, 200, 0.3, 1),
    "puni": ("puni", 0.33, 0.5, 0.7, 200, 0.12, 1),
    "register": ("register", 0.0, 1.7, 0.7, 150, 0.6, 1),
    "flush": ("flush", 0.1, 4.6, 0.7, 60, 1.6, 1),
    "board": ("board", 0.0, 1.0, 0.85, 80, 0.4, 1),
    "splat": ("splat", 0.22, 0.9, 0.85, 50, 0.3, 1),
    "box": ("box", 0.27, 0.9, 0.8, 40, 0.35, 1),
    "steam": ("steam", 0.3, 2.2, 0.35, 300, 0.9, 1),
    "cheer": ("cheer", 0.2, 3.4, 0.55, 120, 1.4, 1),
}


def ring(x, formants):
    """Two-pole resonances, side by side: what a pipe makes of a pulse."""
    from scipy.signal import lfilter

    out = np.zeros_like(x)
    for f, bw, g in formants:
        r = np.exp(-np.pi * bw / SR)
        a = [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r]
        out += g * (1 - r) * lfilter([1], a, x)
    return out


def toot(seconds, pitch, loud, formants, seed, rough=0.09, wet=0.5, sputter=0.0):
    """Lips of a sort, slapping shut `pitch` times a second, never twice quite alike."""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    x, gate = np.zeros(n), np.zeros(n)
    at, drift = 0.004, 0.0
    while at < seconds:
        k = at / seconds
        drift = 0.86 * drift + rough * r.standard_normal()
        period = 1 / (pitch(k) * np.exp(np.clip(drift, -0.35, 0.35)))
        a = loud(k) * (1 + 0.32 * r.standard_normal())
        if sputter and r.random() < sputter * (0.3 + k):
            a *= 0.12
        i = int(at * SR)
        m = min(n - i, int(period * SR * 0.92))
        if m > 8:
            t = np.arange(m) / m
            # It bursts open, blows, and slaps shut.
            x[i : i + m] += a * (np.exp(-t * 7) * np.sin(np.pi * np.minimum(1, t * 5)) - 0.55 * np.exp(-((t - 0.62) / 0.09) ** 2))
            gate[i : i + m] = np.maximum(gate[i : i + m], a * np.exp(-t * 4.5))
        at += period
    hiss = band(r.standard_normal(n)[:, None], 700, 5200)[:, 0]
    y = ring(x, formants) * 1.0
    y = y / (np.abs(y).max() + 1e-9)
    h = ring(hiss * gate, [(f * 1.7, b * 2, g) for f, b, g in formants])
    y = y + wet * h / (np.abs(h).max() + 1e-9) * 0.7
    y = np.tanh(1.8 * y)
    return band(y[:, None], 45, 7500)


SMALL = [(260, 130, 1.0), (640, 190, 0.8), (1350, 300, 0.55), (2700, 600, 0.3)]
ROUND = [(170, 90, 1.0), (430, 150, 0.85), (980, 260, 0.45), (2100, 500, 0.22)]
THIN = [(520, 150, 0.9), (1050, 220, 1.0), (2150, 400, 0.6), (3600, 800, 0.3)]
VAST = [(68, 40, 1.0), (150, 70, 0.9), (330, 130, 0.65), (820, 260, 0.4), (1900, 600, 0.2)]
swell = lambda a, b, p=1.0: lambda k: (min(1, k / a) * min(1, (1 - k) / b)) ** p


def hall(x, k, seconds=2.2):
    r = np.random.default_rng(4)
    n = int(SR * seconds)
    ir = band((r.standard_normal(n) * np.exp(-np.arange(n) / SR * 3.1))[:, None], 60, 1800)[:, 0]
    ir /= np.sqrt((ir**2).sum())
    m = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x[:, 0], m) * np.fft.rfft(ir, m), m)[:, None]
    return np.concatenate([x, np.zeros((n, 1))]) + k * wet


def bells(notes, seconds, k=1.0, wood=0.0):
    """Small struck bars. notes: (hertz, when, how loud)."""
    t = np.arange(int(seconds * SR)) / SR
    x = np.zeros_like(t)
    for f, at, a in notes:
        u = np.maximum(0, t - at)
        on = t >= at
        for h, g, d in ((1, 1, 1.0), (2.756, 0.42, 0.45), (5.404, 0.2, 0.2), (0.5, 0.18, 1.2)):
            x += on * a * g * np.sin(2 * np.pi * f * h * u) * np.exp(-u * 3.2 / (d * k)) * np.minimum(1, u / 0.0015)
        x += on * wood * a * np.sin(2 * np.pi * 190 * u) * np.exp(-u * 60)
    return x[:, None]


def pulse(f, seconds, duty=0.25, down=6):
    """What a game console would have said."""
    t = np.arange(int(seconds * SR)) / SR
    ph = np.cumsum(np.broadcast_to(np.asarray(f(t) if callable(f) else f, float), t.shape)) / SR
    x = np.where(ph % 1 < duty, 1.0, -1.0) * np.exp(-t * down)
    return band(np.floor(x * 7)[:, None] / 7, 120, 9000)


MADE = {
    # Three to choose from under the floorboards, one nobody may hear, and one nobody can miss.
    "toot1": lambda: fade(toot(0.3, lambda k: 128 + 95 * k, swell(0.06, 0.35), SMALL, 5), 0.001, 0.04),
    "toot2": lambda: fade(toot(0.46, lambda k: 104 - 34 * k, swell(0.05, 0.4), ROUND, 11, 0.12, 0.85, 0.16), 0.001, 0.05),
    "toot3": lambda: fade(toot(0.62, lambda k: 150 + 190 * k**1.6, swell(0.1, 0.18), SMALL, 23, 0.06, 0.35), 0.001, 0.03),
    "tootlong": lambda: fade(toot(3.3, lambda k: 340 + 90 * k + 46 * np.sin(k * 21) + 60 * np.sin(k * 55) * k, lambda k: 0.5 * min(1, k / 0.05) * (0.55 + 0.45 * np.sin(k * 34) ** 2) * (0.0 if 0.60 < k < 0.655 or 0.835 < k < 0.905 else 1) + (1.0 if k > 0.955 else 0), THIN, 31, 0.045, 0.3), 0.002, 0.03),
    "tootbig": lambda: fade(hall(toot(3.0, lambda k: 44 + 30 * np.sin(np.pi * min(1, k * 1.25)) - 6 * k, lambda k: min(1, k / 0.03) * (1 if k < 0.72 else max(0, 1 - (k - 0.72) / 0.3) ** 0.7), VAST, 3, 0.1, 0.9, 0.05), 0.5), 0.001, 1.4),
    # The office: time to go home. Four notes, then the same four the other way about.
    "chime": lambda: fade(bells([(f, i * 0.62 + (0.35 if i > 3 else 0), 1) for i, f in enumerate((659.3, 523.3, 587.3, 392.0, 392.0, 587.3, 659.3, 523.3))], 7.2, 2.4), 0.001, 1.6),
    # Before an announcement.
    "attention": lambda: fade(bells([(523.3, 0, 0.9), (659.3, 0.2, 0.9), (784, 0.4, 0.9), (1046.5, 0.62, 1)], 2.2, 1.2), 0.001, 0.8),
    # A monk has reached the end of a thought.
    "bell": lambda: fade(bells([(1318.5, 0, 1), (1322.4, 0, 0.6)], 4.2, 4.5), 0.001, 1.8),
    "sparkle": lambda: fade(bells([(f, i * 0.055, 0.8 - 0.05 * i) for i, f in enumerate((1568, 1975.5, 2349.3, 3136, 3951))], 1.3, 0.8), 0.001, 0.5),
    "blip": lambda: fade(pulse(lambda t: np.where(t < 0.03, 880, 1318.5), 0.11, 0.25, 16), 0.001, 0.03),
    "accept": lambda: fade(pulse(lambda t: np.select([t < 0.07, t < 0.14], [784, 1046.5], 1568), 0.42, 0.25, 7), 0.001, 0.12),
    "refuse": lambda: fade(pulse(lambda t: np.where(t < 0.11, 185, 139), 0.34, 0.5, 5), 0.001, 0.08),
}
PEAK = {"tootbig": 0.95, "tootlong": 0.5, "chime": 0.5, "attention": 0.5, "bell": 0.45, "sparkle": 0.4, "blip": 0.35, "accept": 0.4, "refuse": 0.45}

if __name__ == "__main__":
    only = sys.argv[1:]
    done = []
    for name, (src, start, length, peak, low, tail, rate) in CUTS.items():
        if only and name not in only:
            continue
        x = band(read(SRC / f"{src}.wav"), low)
        x = x[int(start * SR) : int((start + length) * SR)]
        write(name, fade(speed(x, rate) if rate != 1 else x, 0.006, tail), peak, "72k")
        done.append(name)
    # Beasts that answer more than once.
    for name, count, length, low, gap, peak in (("quack", 3, 0.29, 250, 0.3, 0.7), ("flap", 3, 0.3, 70, 0.35, 0.7), ("peep", 3, 0.2, 900, 0.18, 0.5)):
        if only and name not in only:
            continue
        x = band(read(SRC / f"{name}.wav"), low)
        ks = [k for k in onsets(x, gap) if k + length * SR < len(x)][:count]
        for i, k in enumerate(sorted(ks)):
            write(f"{name}{i + 1}", fade(x[max(0, k - 500) : k + int(length * SR)], b=length * 0.35), peak, "64k")
            done.append(f"{name}{i + 1}")
        print(name, [round(k / SR, 2) for k in sorted(ks)])
    for name, f in MADE.items():
        if only and name not in only:
            continue
        write(name, f(), PEAK.get(name, 0.75), "72k")
        done.append(name)
    print(len(done), "sounds", sum((OUT / f"{n}.mp3").stat().st_size for n in done) // 1024, "KB")
