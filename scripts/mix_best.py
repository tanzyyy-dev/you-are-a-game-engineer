"""Dialogue for the full escape: pick the takes, clean and place each voice, and write the
mouth movements next to the words so lips move even with the sound off.

  ~/.cache/game-forge/bl/bin/python scripts/mix_best.py     # reads output/best/say, writes public/audio + src/stage/lines.json
"""
import json
import subprocess as sp
from pathlib import Path

import numpy as np
from voices_best import LINES

SR, SRC, OUT = 44100, Path("output/best/say"), Path("public/audio")
SECOND = {"arrived", "breath", "cat", "draft", "eek", "gomen", "gone", "gotcha", "here", "noise", "none", "now", "nyan", "ogre", "ouch", "pardon", "parry", "ride", "roar", "run", "step", "there", "thief", "vow", "what", "where", "whoisit", "wow"}
FAR = {"noise": 0.75, "thief": 0.35}  # shouted from down the hall


def read(path):
    raw = sp.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def shape(x, pts):
    """Gain curve in dB through (Hz, dB) points."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.interp(np.log(np.maximum(f, 20)), np.log([p[0] for p in pts]), [p[1] for p in pts])
    return np.fft.irfft(np.fft.rfft(x) * 10 ** (g / 20), len(x))


def env(x, ms=12):
    n = max(1, int(SR * ms / 1000))
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, "same") + 1e-12)


def squeeze(x, floor=-24, ratio=2.6):
    e = 20 * np.log10(env(x, 25) / (np.abs(x).max() + 1e-9))
    over = np.maximum(0, e - floor)
    return x * 10 ** (-over * (1 - 1 / ratio) / 20)


def slower(x, k):
    at = np.arange(0, len(x) - 1, k)
    i = at.astype(int)
    return x[i] + (x[np.minimum(i + 1, len(x) - 1)] - x[i]) * (at - i)


def room(x, k, seconds=1.1):
    r = np.random.default_rng(1)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 5.2)
    ir = shape(ir, [(20, -20), (300, 0), (1800, -3), (6000, -24), (20000, -60)])
    ir /= np.sqrt((ir**2).sum())
    m = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)
    return np.concatenate([x, np.zeros(n)]) * (1 - k * 0.55) + wet * k * 0.9


def lips(x):
    hop = SR / 30
    loud, vowel = [], []
    for i in range(int(len(x) / hop) + 1):
        w = x[int(i * hop) : int(i * hop + hop * 1.6)]
        if len(w) < 200:
            loud.append(0)
            vowel.append(0)
            continue
        s = np.abs(np.fft.rfft(w * np.hanning(len(w)), 2048)) ** 2
        f = np.fft.rfftfreq(2048, 1 / SR)
        loud.append(np.sqrt((w * w).mean()))
        vowel.append(np.log((s[(f > 1500) & (f < 3200)].sum() + 1e-9) / (s[(f > 250) & (f < 1000)].sum() + 1e-9)))
    a, v = np.array(loud), np.array(vowel)
    a = np.clip(a / (np.percentile(a, 92) + 1e-9), 0, 1) ** 0.75
    on = a > 0.25
    lo, hi = np.percentile(v[on], [12, 88])
    o = np.clip((hi - v) / (hi - lo + 1e-6), 0, 1)
    return "".join(str(int(round(k * 9))) for k in a), "".join(str(int(round(k * 9))) for k in o)


if __name__ == "__main__":
    book, total = {}, 0
    for name, who, text, _ in LINES:
        x = read(SRC / f"{name}-{19 if name in SECOND else 3}.wav")
        e = env(x, 15)
        on = np.nonzero(e > e.max() * 0.035)[0]
        x = x[max(0, on[0] - int(0.03 * SR)) : on[-1] + int(0.09 * SR)]
        if who == "oni":
            low = slower(x, 0.8)
            x = shape(low, [(40, -8), (90, 5), (220, 3), (900, -1), (2600, 2), (7000, -8), (16000, -20)])
            d = int(0.0042 * SR)  # the hollow of the mask
            y = x.copy()
            y[d:] += 0.34 * x[:-d]
            x = np.tanh(y / (np.abs(y).max() + 1e-9) * 2.2)
        else:
            tone = {"ninja": [(40, -20), (90, 0), (260, -1.5), (3200, 2.5), (9000, 1.5), (16000, -3)],
                    "princess": [(80, -24), (180, 0), (450, -1.5), (3800, 1.5), (9000, 2), (16000, -3)],
                    "guard": [(40, -20), (80, 1), (300, 0), (2500, 2), (9000, 0), (16000, -6)]}[who]
            x = shape(x, tone)
        x = squeeze(x)
        if name in FAR:
            k = FAR[name]
            x = room(shape(x, [(60, -12), (250, 0), (1500, 0), (3500, -14 * k), (9000, -40 * k)]), k)
        a, v = lips(x)
        e = env(x, 40)
        level = np.sqrt((x[e > e.max() * 0.2] ** 2).mean())
        x = x / level * 0.15
        x = np.where(np.abs(x) > 0.72, np.sign(x) * (0.72 + np.tanh((np.abs(x) - 0.72) / 0.18) * 0.18), x)
        n = int(0.006 * SR)
        x[:n] *= np.linspace(0, 1, n)
        x[-4 * n :] *= np.linspace(1, 0, 4 * n)
        f = OUT / f"say_{name}.mp3"
        sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", "72k", str(f)], input=x.astype(np.float32).tobytes(), check=True)
        total += f.stat().st_size
        role = "far" if name in ("noise",) else who
        book[name] = dict(who=role, text=text, sec=round(len(x) / SR, 2), loud=a, vowel=v)
    Path("src/stage/lines.json").write_text(json.dumps(book, ensure_ascii=False, indent=0) + "\n")
    print(len(book), "lines", total // 1024, "KB")
