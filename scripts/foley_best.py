"""Cut the raw foley for the full escape into the one-shots it plays, and make the two sounds
no microphone could catch: the ninja's sixth sense, and a sleeper's bubble going off.

  ~/.cache/game-forge/bl/bin/python scripts/foley_best.py     # reads output/best/foley, writes public/audio
"""
from pathlib import Path

import numpy as np
from mix import OUT, SR, band, fade, onsets, read, speed, write

SRC = Path("output/best/foley")
# name: start, seconds, peak, low cut, tail, speed
CUTS = {
    "creak": (0.18, 1.0, 0.55, 90, 0.25, 1),
    "pebble": (0.42, 0.27, 0.6, 140, 0.12, 1),
    "burst": (0.10, 1.95, 0.85, 35, 0.6, 1),
    "poof": (0.11, 2.6, 0.85, 28, 1.3, 1),
    "thud": (0.0, 1.5, 0.85, 28, 0.9, 1),
    "heavy": (0.36, 1.35, 0.8, 32, 0.8, 1),
    "crash": (0.07, 2.5, 0.9, 32, 1.0, 1),
    "revolve": (0.06, 1.85, 0.7, 40, 0.5, 1.35),  # unlatched, a groan, home again after 0.8 s
    "ignite": (0.42, 0.9, 0.7, 40, 0.5, 1),
    "keys": (1.06, 1.15, 0.5, 300, 0.4, 1),
    "lock": (0.36, 0.6, 0.6, 120, 0.2, 1),
    "cage": (0.45, 2.3, 0.6, 50, 0.5, 1),
    "rope": (0.38, 1.2, 0.6, 90, 0.3, 1),
    "lever": (1.42, 1.65, 0.8, 60, 0.6, 1),
    "stick": (0.09, 0.95, 0.7, 90, 0.35, 1),
    "splash": (0.05, 4.5, 0.9, 28, 2.0, 1),
    "croak": (0.0, 1.44, 0.8, 30, 0.12, 1),
    "gust": (0.75, 2.6, 0.7, 40, 1.5, 1),
    "land": (0.09, 2.7, 0.9, 25, 1.2, 1),
    "slurp": (0.42, 0.27, 0.7, 80, 0.1, 1),
    "draught": (0.1, 2.95, 0.5, 160, 0.7, 1),
    "snore": (0.3, 2.6, 0.6, 50, 0.3, 1),
    "drum": (0.0, 3.3, 0.9, 25, 1.8, 1),
    "clap": (0.705, 1.0, 0.7, 150, 0.6, 1),
    "snap": (1.17, 0.8, 0.8, 60, 0.3, 1),
}
SOFT = {"gust": 0.12, "draught": 0.3, "cage": 0.08, "snore": 0.05, "ignite": 0.03, "heavy": 0.02}


def sense():
    """A temple bell struck behind the eyes, over one heavy heartbeat."""
    t = np.arange(int(1.5 * SR)) / SR
    x = np.zeros_like(t)
    for f, a, d in [(1244, 1, 1.05), (1247.5, 0.7, 1.0), (3390, 0.55, 0.42), (3401, 0.35, 0.4), (6480, 0.3, 0.16), (622, 0.25, 0.7)]:
        x += a * np.sin(2 * np.pi * f * t) * np.exp(-t / d * 2.6)
    r = np.random.default_rng(3)
    x += r.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.7
    for at, k in [(0.0, 1.0), (0.24, 0.62)]:
        u = np.maximum(0, t - at)
        x += k * 1.5 * np.sin(2 * np.pi * (46 * u + 5.5 * (1 - np.exp(-u * 26)))) * np.exp(-u * 13) * (t >= at)
    return x[:, None]


def pop():
    """Skin of a bubble: it stretches, squeaks and is gone."""
    t = np.arange(int(0.2 * SR)) / SR
    k = np.clip(t / 0.05, 0, 1)
    f = 340 + 1500 * k**2.2
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-np.maximum(0, t - 0.045) * 130) * np.minimum(1, t / 0.004)
    r = np.random.default_rng(5)
    n = band(r.standard_normal(len(t))[:, None], 900, 7000)[:, 0]
    x += 0.8 * n / np.abs(n).max() * np.exp(-np.maximum(0, t - 0.047) * 95) * (t > 0.047)
    return x[:, None]


if __name__ == "__main__":
    for name, (start, length, peak, low, tail, rate) in CUTS.items():
        x = band(read(SRC / f"{name}.wav"), low)
        x = x[int(start * SR) : int((start + length) * SR)]
        write(name, fade(speed(x, rate) if rate != 1 else x, SOFT.get(name, 0.004), tail), peak, "72k")
    # Roof tiles answer differently under every step.
    x = band(read(SRC / "tile.wav"), 160)
    for i, k in enumerate(sorted(onsets(x, 0.3)[:4])):
        write(f"tile{i + 1}", fade(x[max(0, k - 500) : k + int(0.3 * SR)], b=0.14), 0.55, "64k")
    write("sense", fade(sense(), 0.001, 0.4), 0.6, "72k")
    write("pop", fade(pop(), 0.001, 0.03), 0.6, "64k")
    names = [*CUTS, "sense", "pop", *(f"tile{i}" for i in range(1, 5))]
    print(len(names), "sounds", sum((OUT / f"{n}.mp3").stat().st_size for n in names) // 1024, "KB")
