"""Four parts, unaccompanied, for a man lowering a hook: 「かーぎー」 and, for the bass, 「おーきーるーなー」.
The four of the house sing it, each in the voice he or she speaks with (WORLD vocoder, as in song_oni.py).

  ~/.cache/game-forge/bl/bin/python scripts/choir.py     # reads output/gags/say/chant_*.wav, writes public/audio/choir{1,2,3}.mp3
"""
import subprocess as sp

import numpy as np
import pyworld as pw
from mix_best import OUT, SR, env, room, shape
from song_oni import FS, HOP, hz, take, timbre

# What each has in the take, as (from, to, which part of it is the vowel to stay on), in seconds, is found by ear
# and by the pitch: the syllables of a chant are long, and the breath between them is short.
WHO = {"princess": (1.0, 0.42, 0.24), "ninja": (0.98, 0.14, 0.27), "guard": (0.92, -0.2, 0.27), "oni": (0.82, -0.46, 0.33)}


def syllables(name, count):
    """Cut a slow chant into its syllables, at the places where the sound of it changes most."""
    x, f0, S, A = take(name)
    loud = np.sqrt(np.maximum(S.sum(1), 1e-12))
    loud /= np.percentile(loud, 95)
    on = np.nonzero(loud > 0.09)[0]
    a, z = on[0], on[-1]
    logs = np.log(S[:, : S.shape[1] // 2] + 1e-10)
    k = 6
    change = np.zeros(len(logs))
    for i in range(a + k, z - k):
        change[i] = np.abs(logs[i : i + k].mean(0) - logs[i - k : i].mean(0)).mean()
    cuts, least = [], int(0.55 * (z - a) / count)
    for i in np.argsort(-change):
        if i - a > least * 0.7 and z - i > least * 0.7 and all(abs(i - c) > least for c in cuts):
            cuts.append(i)
        if len(cuts) == count - 1:
            break
    edge = [a, *sorted(cuts), z]
    return (x, f0, S, A, loud), list(zip(edge[:-1], edge[1:]))


def part(who, word, notes, seed=0, breath=0.0, late=0.0, last=1.0):
    """notes: (midi, seconds) for each syllable, or a list of them where a syllable moves."""
    throat = WHO[who][0]
    (x, f0, S, A, loud), cuts = syllables(f"chant_{word}_{who}-3", len(notes))
    src, pitch = [], []
    for (a, z), held in zip(cuts, notes):
        held = held if isinstance(held, list) else [held]
        n = int(sum(h[1] for h in held) / HOP)
        m = z - a
        # The consonant as it was said; the vowel, for as long as it is wanted.
        lo, hi = a + int(m * 0.42), a + int(m * 0.72)
        steady = np.arange(lo, hi)
        steady = steady[f0[lo:hi] > 0] if (f0[lo:hi] > 0).any() else steady
        lo, hi = steady[0], steady[-1]
        lead = np.arange(a, lo, 1.0)[: max(1, n // 2)]
        rest = n - len(lead)
        swing = lo + (hi - lo) * (0.5 - 0.5 * np.cos(np.linspace(0, np.pi * max(1, round(rest * HOP / 0.7)), max(rest, 1))))
        src.append(np.concatenate([lead, swing])[:n])
        for note, k in held:
            pitch += [note] * int(round(k / HOP))
        pitch = (pitch + [held[-1][0]] * n)[: sum(map(len, src))]
    src, note = np.concatenate(src), np.array(pitch, float)
    w = np.hanning(int(0.09 / HOP) | 1)
    glide = np.convolve(np.pad(note, len(w), "edge"), w / w.sum(), "same")[len(w) : -len(w)]
    t = np.arange(len(note)) * HOP
    since = np.zeros(len(note))
    for i in range(1, len(note)):
        since[i] = 0 if note[i] != note[i - 1] else since[i - 1] + HOP
    r = np.random.default_rng(seed)
    wander = np.convolve(r.standard_normal(len(note)), np.hanning(81) / 40, "same") * 0.06
    shake = 0.34 * np.clip((since - 0.3) / 0.5, 0, 1) * np.sin(2 * np.pi * (5.0 + 0.35 * r.random()) * t + seed * 2)
    f = hz(glide + wander + shake)
    i = np.clip(src.astype(int), 0, len(f0) - 2)
    q = (src - i)[:, None]
    spec = np.exp(np.log(S[i] + 1e-14) * (1 - q) + np.log(S[i + 1] + 1e-14) * q)
    air = A[i] * (1 - q) + A[i + 1] * q
    voiced = np.convolve((f0[i] > 0).astype(float), np.ones(7) / 7, "same") > 0.3
    level = np.sqrt(spec.sum(1))
    held = np.clip(level / np.percentile(level, 90), 0.02, None)
    want = np.where(voiced, 0.85, held * 0.8)
    # Everybody breathes in at the same place, and nobody quite stops at the same one.
    arch = np.maximum(np.minimum(1, t / 0.09) * np.minimum(1, (t[-1] - t) / (0.22 * last)), 1e-3)
    spec = spec * ((np.maximum(held, want) / held) * arch)[:, None] ** 2
    f = np.where(voiced, f, 0.0)
    if breath:
        f = f * 0
        air = air * 0 + 1
    y = pw.synthesize(f, timbre(spec, throat), np.clip(air, 0, 1) * (1 if breath else 0.85), FS, HOP * 1000)
    up = np.interp(np.arange(int(len(y) * SR / FS)) * FS / SR, np.arange(len(y)), y)
    up /= np.sqrt((up**2).mean()) + 1e-9
    return np.concatenate([np.zeros(int(late * SR)), up])


def choir(parts, seconds, wet, long):
    total = int(seconds * SR)
    out = np.zeros((total, 2))
    for y, who, gain in parts:
        _, pan, level = WHO[who]
        y = shape(y, [(60, -20), (140, -2), (300, 0), (900, 0), (2800, 2), (6500, -2), (12000, -9)])[:total]
        y = np.pad(y, (0, total - len(y)))
        for c, side in enumerate((-1, 1)):
            out[:, c] += y * gain * level * (1 + side * pan) / 2
    # A stone nave, which this house has not got.
    return np.stack([np.asarray(room(out[:, c], wet, long))[:total] for c in (0, 1)], 1)


def write(name, y, peak):
    y = y / np.abs(y).max() * peak
    n = int(0.12 * SR)
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-b:a", "96k", str(OUT / f"{name}.mp3")], input=y.astype(np.float32).tobytes(), check=True)
    print(name, round(len(y) / SR, 2), "s", (OUT / f"{name}.mp3").stat().st_size // 1024, "KB")


# D minor, slowly, and with great feeling: Dm, Gm6, A7 (which is where he looks up), and then where he does not dare to breathe.
D3, G2, A2, C3, E3, F3, G3, A3, B3, C4, CS4, D4, E4, F4, G4, A4, B4, D5, E5, F5, G5, A5 = 50, 43, 45, 48, 52, 53, 55, 57, 59, 60, 61, 62, 64, 65, 67, 69, 71, 74, 76, 77, 79, 81
AS3, FS4, CS5 = 58, 66, 73

if __name__ == "__main__":
    q = 0.62
    loud = [
        (part("princess", "kagi", [[(D5, 2 * q), (E5, q)], [(F5, 2 * q), (E5, 2.6 * q)]], 1), "princess", 1.0),
        (part("ninja", "kagi", [[(A3, 2 * q), (AS3, q)], [(A3, 2 * q), (G3, 2.6 * q)]], 2), "ninja", 1.0),
        (part("guard", "kagi", [[(F3, 2 * q), (G3, q)], [(D3, 2 * q), (E3, 3.1 * q)]], 3, last=0.3), "guard", 1.0),
        (part("oni", "okiru", [(D3 - 12, 1.5 * q), (G2, 1.5 * q), (A2, 2 * q), (A2, 2.5 * q)], 4), "oni", 1.15),
    ]
    write("choir1", choir(loud, 5.6, 0.42, 2.0), 0.62)
    # The same again, for nobody to hear.
    q = 0.78
    hush = [
        (part("princess", "kagi", [[(D5, 2 * q), (CS5, q)], [(D5, 5 * q)]], 5), "princess", 0.8),
        (part("ninja", "kagi", [[(A3, 2 * q), (A3, q)], [(AS3, 2 * q), (A3, 3 * q)]], 6), "ninja", 0.8),
        (part("guard", "kagi", [[(F3, 2 * q), (E3, q)], [(D3, 5 * q)]], 7), "guard", 0.8),
        (part("oni", "okiru", [(D3 - 12, 1.5 * q), (A2, 1.5 * q), (G2, 2 * q), (D3 - 12, 3 * q)], 8), "oni", 0.8),
        (part("princess", "kagi", [[(D5, 3 * q)], [(D5, 5 * q)]], 9, breath=1), "princess", 0.5),
        (part("ninja", "kagi", [[(A3, 3 * q)], [(A3, 5 * q)]], 10, breath=1), "ninja", 0.5),
    ]
    write("choir2", choir(hush, 6.9, 0.5, 2.2), 0.3)
    q = 0.3
    out = [
        (part("princess", "kagi", [(A5, 1.6 * q), (A5, 4.4 * q)], 11), "princess", 1.1),
        (part("ninja", "kagi", [(D4, 1.6 * q), (FS4, 4.4 * q)], 12), "ninja", 1.1),
        (part("guard", "kagi", [(A3, 1.6 * q), (D4, 4.4 * q)], 13), "guard", 1.1),
        (part("oni", "kagi", [(D3, 1.6 * q), (D3, 4.6 * q)], 14, last=0.4), "oni", 1.3),
    ]
    write("choir3", choir(out, 2.7, 0.5, 2.4), 0.85)
