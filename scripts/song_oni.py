"""The master of the house, asked for his name, sings it. No model would do this: the voice he
speaks with is taken apart, laid on a melody mora by mora, and put together again (WORLD vocoder).

  ~/.cache/game-forge/bl/bin/python scripts/song_oni.py     # reads output/gags/say/song_*.wav, writes public/audio/song_oni.mp3 + src/stage/gags/song.json
"""
import json
import subprocess as sp
import sys
from pathlib import Path

import numpy as np
import pyworld as pw
from mix_best import OUT, SR, env, lips, read, room, shape, squeeze

SRC = Path("output/gags/say")
FS, HOP = 24000, 0.005
BPM = 100
BEAT = 60 / BPM
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# Each phrase: the take; where it starts, in beats; and what is sung: the kana, how it is to be
# written on the screen, where it is in the take (seconds), its note, and how long it is held (beats).
A2, C3, D3, E3, G3, A3, B3, C4, D4, E4 = 45, 48, 50, 52, 55, 57, 59, 60, 62, 64
PHRASES = [
    ("song_a-3", 2, [("この", 0.0, 0.40, [(A2, 0.5), (C3, 0.5)]), ("面を", 0.40, 1.50, [(D3, 1.0), (D3, 0.5), (E3, 0.5)]), ("見て〜", 1.50, 2.42, [(G3, 0.75), (E3, 0.25), (A3, 2.0)])]),
    ("song_b-3", 8.5, [("生きて", 0.0, 0.82, [(A3, 0.5), (A3, 0.5), (G3, 0.5)]), ("帰った", 0.82, 2.10, [(E3, 0.5), (G3, 0.5), (A3, 0.5), (C4, 0.5)]), ("者は〜", 2.10, 3.32, [(D4, 0.5), (D4, 0.5), (E4, 2.0), (D4, 0.5)])]),
    ("song_c-3", 16, [("お", 0.0, 0.30, [(D4, 1.0)]), ("ら", 0.30, 0.66, [(C4, 1.0)]), ("ぬ〜", 0.66, 1.62, [(B3, 0.35), (A3, 3.9)])]),
]
HERS = ("song_d-3", 16, [("お", 0.0, 0.32, [(D4 + 15, 1.0)]), ("ら", 0.32, 0.66, [(C4 + 16, 1.0)]), ("ぬ〜", 0.66, 1.34, [(B3 + 15, 0.35), (A3 + 16, 3.9)])])
BEATS = 25

def take(name):
    raw = sp.run(["ffmpeg", "-v", "error", "-i", SRC / f"{name}.wav", "-f", "f32le", "-ac", "1", "-ar", str(FS), "-"], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    f0, t = pw.harvest(x, FS, f0_floor=55, f0_ceil=600, frame_period=HOP * 1000)
    f0 = pw.stonemask(x, f0, t, FS)
    return x, f0, pw.cheaptrick(x, f0, t, FS), pw.d4c(x, f0, t, FS)


def timbre(sp_, k):
    """A longer throat: the whole envelope slides down by k."""
    n = sp_.shape[1]
    at = np.arange(n) / k
    i = np.clip(at.astype(int), 0, n - 2)
    f = np.clip(at - i, 0, 1)
    out = np.exp(np.log(sp_[:, i]) * (1 - f) + np.log(sp_[:, i + 1]) * f)
    return np.ascontiguousarray(np.maximum(out, 1e-16))


def sing(phrase, throat, reach=1.0, lag=0.0, seed=0):
    """One phrase on its melody. Consonants keep their pace; the vowels are what is held."""
    name, start, words = phrase
    x, f0, S, A = take(name)
    loud = np.sqrt(np.maximum(S.sum(1), 1e-12))
    loud /= np.percentile(loud, 95)
    src, notes = [], []  # frames of the take to play, and the pitch over each
    marks, clock = [], 0.0
    for text, a, b, held in words:
        beats = sum(n[1] for n in held)
        n = int(round(beats * BEAT / HOP))
        i0, i1 = int(a / HOP), min(int(b / HOP), len(f0) - 1)
        if text == words[-1][0]:
            # He holds the vowel, not the breath that follows it: the longest stretch with a pitch and no jump in it.
            v = (f0[i0:i1] > 0) & (loud[i0:i1] > 0.12)
            v[1:] &= np.abs(np.diff(np.log(np.maximum(f0[i0:i1], 1)))) < 0.08
            ends = np.nonzero(np.diff(np.concatenate([[0], v.astype(int), [0]])))[0].reshape(-1, 2)
            i1 = i0 + ends[np.argmax(ends[:, 1] - ends[:, 0])][1] - 4
        m = i1 - i0
        # Time runs as spoken where the voice moves, and nearly stops where it is loud and steady.
        seg = loud[i0:i1]
        flux = np.abs(np.diff(np.log(S[i0 : i1 + 1] + 1e-12), axis=0)).mean(1)
        still = np.clip(seg, 0, 1) ** 2 / (0.15 + flux / (np.median(flux) + 1e-9)) * (f0[i0:i1] > 0)
        still = np.convolve(still, np.ones(5) / 5, "same") + 1e-3
        # The end of the last syllable is where a singer stays.
        still *= np.linspace(0.5, 1.6, m) ** 1.5
        extra = max(0, n - m)
        dwell = 1 + extra * still / still.sum() if n >= m else np.full(m, n / m)
        path = np.interp(np.arange(n) + 0.5, np.concatenate([[0], np.cumsum(dwell)]) * n / dwell.sum(), np.arange(m + 1))
        src.append(i0 + np.clip(path, 0, m - 1))
        for note, k in held:
            notes += [note] * int(round(k * BEAT / HOP))
        del notes[len(np.concatenate(src)) :]
        notes += [held[-1][0]] * (len(np.concatenate(src)) - len(notes))
        marks.append([text, round(start * BEAT + clock, 3), round(beats * BEAT, 3)])
        clock += n * HOP
    src = np.concatenate(src)
    note = np.array(notes, float)
    # The voice leans into each note from below, and shakes once it is there.
    w = np.hanning(int(0.11 / HOP) | 1)
    glide = np.convolve(np.pad(note, len(w), "edge"), w / w.sum(), "same")[len(w) : -len(w)]
    since = np.zeros(len(note))
    for i in range(1, len(note)):
        since[i] = 0 if note[i] != note[i - 1] else since[i - 1] + HOP
    t = np.arange(len(note)) * HOP
    r = np.random.default_rng(seed)
    wander = np.convolve(r.standard_normal(len(note)), np.hanning(81) / 40, "same") * 0.05
    shake = 0.62 * np.clip((since - 0.22) / 0.4, 0, 1) * np.sin(2 * np.pi * 5.1 * t + seed)
    scoop = -0.9 * np.exp(-since / 0.05) * (since > 0)
    pitch = hz(glide + shake + wander + scoop)
    i = np.clip(src.astype(int), 0, len(f0) - 2)
    f = (src - i)[:, None]
    spec = np.exp(np.log(S[i] + 1e-14) * (1 - f) + np.log(S[i + 1] + 1e-14) * f)
    air = A[i] * (1 - f) + A[i + 1] * f
    voiced = np.convolve((f0[i] > 0).astype(float), np.ones(5) / 5, "same") > 0.35
    # He has breath for all of it.
    level = np.sqrt(spec.sum(1))
    held = np.clip(level / np.percentile(level, 90), 0.02, None)
    spec = spec * (np.maximum(held, np.where(voiced, 0.72, 0)) / held)[:, None] ** 2
    y = pw.synthesize(np.where(voiced, pitch, 0.0), timbre(spec, throat), np.clip(air, 0, 1) * 0.9 + 0.0, FS, HOP * 1000)
    n = int(0.35 * FS)
    y[-n:] *= np.linspace(1, 0, n) ** 1.2
    up = np.interp(np.arange(int(len(y) * SR / FS)) * FS / SR, np.arange(len(y)), y)
    return up / (np.sqrt((up**2).mean()) + 1e-9), start * BEAT + lag, marks


def band_():
    """What a hall like this keeps for the purpose: drums, brass, low strings, a dan tranh."""
    argv, sys.argv = sys.argv, sys.argv[:1]
    import score

    sys.argv = argv
    b = lambda k: k * BEAT
    m = score.Mix(b(BEATS))
    chords = [(2, 4, (45, 52, 57, 60)), (6, 2, (41, 48, 57, 60)), (8, 4, (45, 52, 57, 60)), (12, 2, (41, 53, 57, 60)), (14, 2, (43, 55, 59, 62)), (16, 2, (43, 50, 59, 62)), (18, 6, (45, 52, 57, 61))]
    for at, long, notes in chords:
        m.note("bass", notes[0] - 12 if notes[0] > 44 else notes[0], b(at), b(long), 0.7, 0)
        for k, n in enumerate(notes):
            m.note("cello" if k < 2 else "viola", n, b(at), b(long) * 0.98, 0.5, (-0.4, -0.15, 0.2, 0.45)[k], swell=0.2)
        for k, n in enumerate(notes[1:]):
            m.note("horn", n, b(at), b(long) * 0.9, 0.34 if at < 12 else 0.52, 0.1 * k)
    # He clears the room first.
    m.hit("gong", 0, 0.75)
    for k, n in enumerate((69, 72, 74, 76, 79, 76, 74)):
        m.note("tranh", n, b(0.2 + k * 0.25), 1.2, 0.62, 0.25)
    for k in range(4):
        m.hit("taiko", b(1 + k * 0.25), 0.5 + 0.12 * k)
    for bar in range(2, 18, 4):
        for k, v in ((0, 0.95), (1.5, 0.5), (2, 0.8), (3, 0.6), (3.5, 0.45)):
            m.hit("taiko", b(bar + k), v)
        for k in range(8):
            m.hit("wood", b(bar + k / 2), 0.32 if k % 2 else 0.42)
    # Answers between the lines.
    for at, notes in ((6.6, (81, 79, 76, 74, 72, 74)), (14.7, (84, 83, 81, 79)), (21.2, (81, 84, 88, 93))):
        for k, n in enumerate(notes):
            m.note("tranh", n, b(at + k * 0.3), 0.9, 0.55, 0.3)
    m.hit("cymbal", b(16), 0.6)
    m.hit("gong", b(18), 0.9)
    for k in range(8):
        m.hit("taiko", b(20.5 + k * 0.25), 0.3 + 0.06 * k)
    m.hit("taiko", b(22.6), 1.0)
    m.hit("cymbal", b(22.6), 0.7)
    return m.render()


if __name__ == "__main__":
    total = int(SR * BEAT * BEATS)
    vox, hers, marks = np.zeros(total), np.zeros(total), []
    for i, ph in enumerate(PHRASES):
        y, at, mk = sing(ph, 0.8, seed=i)
        k = int(at * SR)
        vox[k : k + len(y)] += y[: total - k]
        marks.append(mk)
    y, at, mk = sing(HERS, 1.0, lag=0.03, seed=7)
    k = int(at * SR)
    hers[k : k + len(y)] += y[: total - k]
    # The hollow of the mask, as in everything he says.
    v = shape(vox, [(40, -10), (90, 4), (220, 3), (900, -1), (2600, 3), (7000, -8), (16000, -20)])
    d = int(0.0042 * SR)
    w = v.copy()
    w[d:] += 0.34 * v[:-d]
    w = np.tanh(w / (np.abs(w).max() + 1e-9) * 2.4)
    w = squeeze(w)
    h = squeeze(shape(hers, [(80, -24), (180, 0), (450, -1.5), (3800, 1.5), (9000, 2), (16000, -3)]))
    level = lambda q: np.sqrt((q[env(q, 40) > env(q, 40).max() * 0.2] ** 2).mean())
    voice = room(w / level(w) * 0.17 + h / level(h) * 0.085, 0.28, 1.4)[:total]
    back = band_()
    back = np.asarray(back, float)
    if back.ndim == 1:
        back = np.stack([back, back], 1)
    back = back[:total]
    back = np.pad(back, ((0, total - len(back)), (0, 0)))
    back /= np.sqrt((back**2).mean())
    duck = 1 - 0.3 * np.clip(env(voice, 160) / 0.12, 0, 1)
    mix = back * 0.085 * duck[:, None] + voice[:, None]
    mix *= 0.78
    mix = np.where(np.abs(mix) > 0.55, np.sign(mix) * (0.55 + np.tanh((np.abs(mix) - 0.55) / 0.2) * 0.2), mix)
    n = int(1.2 * SR)
    mix[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.4
    sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-b:a", "112k", str(OUT / "song_oni.mp3")], input=mix.astype(np.float32).tobytes(), check=True)
    for n, q in (("song-voice", voice), ("song-hers", h / level(h) * 0.1)):
        sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(Path("output/gags/song") / f"{n}.wav")], input=q.astype(np.float32).tobytes(), check=True)
    a, vw = lips(w)
    a2, vw2 = lips(h)
    Path("src/stage/gags/song.json").write_text(json.dumps(dict(sec=round(total / SR, 2), lines=marks, him=dict(loud=a, vowel=vw), her=dict(loud=a2, vowel=vw2)), ensure_ascii=False) + "\n")
    print("sings for", round(total / SR, 2), "s;", (OUT / "song_oni.mp3").stat().st_size // 1024, "KB;", marks)
