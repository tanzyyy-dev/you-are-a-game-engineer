"""Cut the generated foley and dialogue into the one-shots and beds the game plays.

  python3 scripts/mix.py        # reads output/{audio,foley,voice}, writes public/audio
"""
import subprocess as sp
from pathlib import Path

import numpy as np

SR, OUT = 44100, Path("public/audio")
LEAD = 0.25  # same wrapped pre-roll as the score's loops
OUT.mkdir(parents=True, exist_ok=True)


def read(path, channels=1):
    raw = sp.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", str(channels), "-ar", str(SR), "-"],
                 check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(np.float64)


def band(x, low=0, high=20000):
    f = np.fft.rfftfreq(len(x), 1 / SR)[:, None]
    gain = 1 / np.sqrt(1 + (f / high) ** 8)
    if low:
        gain = gain * (f / low) ** 2 / np.sqrt(1 + (f / low) ** 4)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * gain, len(x), axis=0)


def speed(x, rate):
    at = np.arange(0, len(x) - 1, rate)
    k = at.astype(int)
    return x[k] + (x[np.minimum(k + 1, len(x) - 1)] - x[k]) * (at - k)[:, None]


def write(name, x, peak=0.7, rate="80k"):
    x = x / (np.abs(x).max() + 1e-9) * peak
    sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(x.shape[1]), "-i", "-", "-map_metadata", "-1", "-b:a", rate, str(OUT / (name + ".mp3"))],
           input=x.astype(np.float32).tobytes(), check=True)


def fade(x, a=0.004, b=0.06):
    x = x.copy()
    n, m = int(a * SR), min(len(x), int(b * SR))
    x[:n] *= np.linspace(0, 1, n)[:, None]
    x[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5
    return x


def cut(name, source, start, length, peak=0.7, low=40, rate=1.0, tail=0.12):
    x = band(read(source), low)
    x = x[int(start * SR) : int((start + length) * SR)]
    write(name, fade(speed(x, rate) if rate != 1 else x, b=tail), peak)


def onsets(x, gap):
    w = SR // 100
    e = np.sqrt((x[: len(x) // w * w, 0].reshape(-1, w) ** 2).mean(1))
    rise = np.maximum(0, e[2:] - e[:-2])
    found = []
    while len(found) < 12:
        k = int(np.argmax(rise))
        if rise[k] < 0.12 * np.sort(e)[-3]:
            break
        found.append(k * w)
        rise[max(0, k - int(gap * 100)) : k + int(gap * 100)] = 0
    return found


def steps(name, source, count, length, low, high=20000, rate=1.0, peak=0.6, gap=0.4):
    x = band(read(source), low, high)
    picks = [k for k in onsets(x, gap) if k + length * SR < len(x)][:count]
    print(name, "onsets", [round(k / SR, 2) for k in picks])
    for i, k in enumerate(picks):
        y = x[max(0, k - int(0.012 * SR)) : k + int(length * SR)]
        write(f"{name}{i + 1}", fade(speed(y, rate) if rate != 1 else y, b=length * 0.5), peak, "64k")


def bed(name, source, seconds, peak, low=60, cross=1.5):
    """Crossfade the tail into the head, then wrap a short pre-roll."""
    x = band(read(source, 2), low)
    rms = np.sqrt((x**2).mean())
    x = np.tanh(x / (rms * 6)) * rms * 6  # tame isolated bumps
    n, c = int(seconds * SR), int(cross * SR)
    x = x[: n + c]
    n = len(x) - c
    ramp = np.linspace(0, 1, c)[:, None]
    y = x[:n].copy()
    y[:c] = x[:c] * np.sqrt(ramp) + x[n : n + c] * np.sqrt(1 - ramp)
    m = int(LEAD * SR)
    write(name, np.concatenate([y[-m:], y, y[:m]]), peak, "80k")
    print(name, "loop", round(n / SR, 3))


if __name__ == "__main__":
    F, A, V = "output/foley/", "output/audio/", "output/voice/"
    steps("wood", F + "planks.wav", 5, 0.34, 70, gap=0.5)
    steps("mat", F + "tatami.wav", 5, 0.32, 90, 5200, gap=0.4, peak=0.5)
    steps("gravel", F + "gravel.wav", 5, 0.36, 160, gap=0.4, peak=0.55)
    steps("bridge", F + "planks.wav", 4, 0.36, 45, rate=0.8, gap=0.5)
    steps("armor", F + "armor.wav", 4, 0.42, 200, gap=0.5, peak=0.5)
    cut("clash1", F + "clash.wav", 0, 1.6, 0.8, 120, tail=0.9)
    cut("clash2", F + "clash.wav", 0, 1.8, 0.8, 120, rate=1.22, tail=0.9)
    cut("draw", F + "draw.wav", 0.02, 1.0, 0.6, 200, tail=0.5)
    cut("whoosh", F + "whoosh.wav", 0.02, 0.6, 0.6, 90, tail=0.3)
    cut("sweep", F + "whoosh.wav", 0.02, 0.6, 0.7, 40, rate=0.62, tail=0.4)
    cut("pendulum", A + "steel.wav", 0, 1.75, 0.6, 60, tail=0.8)
    cut("fall", F + "fall.wav", 0, 2.4, 0.8, 35, tail=0.7)
    cut("spears", F + "spears.wav", 0.05, 1.6, 0.85, 40, tail=0.7)
    cut("grille", F + "grille.wav", 0.1, 3.4, 0.7, 50, tail=0.6)
    cut("panel", F + "panel.wav", 0, 3.2, 0.5, 70, tail=0.6)
    cut("gate", F + "gate.wav", 0.05, 4.4, 0.8, 30, tail=1.2)
    cut("gears", A + "gears.wav", 0, 2.3, 0.6, 80, tail=0.4)
    cut("silk", F + "silk.wav", 0.35, 1.2, 0.35, 200, tail=0.4)
    bed("hall", F + "hall.wav", 12.5, 0.5)
    bed("flame", F + "flame.wav", 10.5, 0.4, 120)
    bed("river", F + "river.wav", 14.5, 0.4)
    bed("night", A + "night.wav", 14.5, 0.4, 120)
    for name, take in [("who", "who-31"), ("behind", "behind-12"), ("unhurt", "unhurt-61"), ("fine", "fine-9"), ("moon", "moon-3"), ("thanks", "thanks2-91"), ("home", "home-66")]:
        x = band(read(V + take + ".wav"), 80)
        write("say_" + name, fade(x, b=0.05), 0.8, "96k")
    write("say_come", fade(band(read(A + "v0.wav"), 80)), 0.8, "96k")
