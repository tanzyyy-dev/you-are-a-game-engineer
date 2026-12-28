"""Compose and render the Phase 4 score from CC0 acoustic recordings.

One motif runs through everything. In the mansion it is A-D-Eb-D; after the
gate the flat second is raised and it becomes A-D-E-F#. Every cue sits on a
72 BPM grid (action cues subdivide it) so the game can change cue on a beat.

  python3 scripts/samples.py      # once
  python3 scripts/score.py        # -> output/score/*.wav, public/audio/*.mp3
"""
import re
import subprocess as sp
import sys
from pathlib import Path

import numpy as np

SR = 44100
BEAT = 60 / 72
BAR = 4 * BEAT
LEAD = 0.25  # pre-roll wrapped around loops, hides codec padding
SRC, OUT, PUB = Path("output/samples"), Path("output/score"), Path("public/audio")
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1610)
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def decode(path):
    raw = sp.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                 check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def tuning_of(x, midi):
    """Measured frequency near the labelled note; the label wins if unclear."""
    ideal = 440 * 2 ** ((midi - 69) / 12)
    m = x.mean(1)
    peak = np.argmax(np.convolve(m[: SR * 3] ** 2, np.ones(2000), "same"))
    seg = m[peak + 2000 : peak + 2000 + 16384]
    if len(seg) < 8192:
        seg = m[-16384:]
    seg = (seg - seg.mean()) * np.hanning(len(seg))
    ac = np.fft.irfft(np.abs(np.fft.rfft(seg, 65536)) ** 2)
    ac /= ac[0]
    # Several periods away the same relative error spans more samples.
    cycles = max(1, min(12, int(1600 / (SR / ideal))))
    lag = SR / ideal * cycles
    lo, hi = int(lag * 0.975), int(np.ceil(lag * 1.025)) + 1
    if cycles > 1:
        lo, hi = max(lo, int(lag - SR / ideal * 0.45)), min(hi, int(lag + SR / ideal * 0.45) + 1)
    k = lo + int(np.argmax(ac[lo:hi]))
    if ac[k] < 0.25 or k in (lo, hi - 1):
        return ideal
    y0, y1, y2 = ac[k - 1], ac[k], ac[k + 1]
    return SR * cycles / (k + 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2 - 1e-12))


# Most of these libraries name middle C "C3"; the solo violin and harp do not.
SAME_OCTAVE = {"solo", "harp"}


BANK = {}


def bank(name, pattern=None):
    key = name + (pattern or "")
    if key in BANK:
        return BANK[key]
    items = []
    for f in sorted((SRC / name).glob("*.wav")):
        if pattern and not re.search(pattern, f.name):
            continue
        x = decode(f)
        level = np.abs(x).max(1)
        first = int(np.argmax(level > level.max() * 0.02))
        x = x[max(0, first - 60) :]
        win = min(len(x), int(SR * 0.4))
        power = np.convolve((x.mean(1)) ** 2, np.ones(win) / win, "valid")
        x /= np.sqrt(power.max()) + 1e-9
        note = re.search(r"(?:^|_)([A-Ga-g])([s#]?)(\d)(?=_|\.)", f.name)
        if note:
            octave = int(note[3]) + (1 if name in SAME_OCTAVE else 2)
            midi = 12 * octave + NAMES[note[1].upper()] + bool(note[2])
            hz = tuning_of(x, midi)
            items.append((midi, hz, x, f.name))
        else:
            items.append((None, None, x, f.name))
    if not items:
        raise SystemExit(f"no samples for {key}; run scripts/samples.py")
    BANK[key] = items
    return items


class Mix:
    def __init__(self, seconds, tail=5.0):
        self.n = int(seconds * SR)
        size = self.n + int(tail * SR)
        self.dry = np.zeros((size, 2), np.float32)
        self.wet = np.zeros((size, 2), np.float32)

    def add(self, x, at, gain, pan=0.0, send=0.3):
        i = int(max(0, at) * SR)
        x = x[: len(self.dry) - i]
        if len(x) <= 0:
            return
        side = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
        y = x * side * gain
        self.dry[i : i + len(x)] += y
        self.wet[i : i + len(x)] += y * send

    def note(self, inst, midi, at, dur, vel=0.5, pan=0.0, send=0.35, pattern=None,
             attack=0.0, release=0.25, swell=0.0, scoop=0.0, human=0.008):
        items = bank(inst, pattern)
        near = min(abs(s[0] - midi) for s in items)
        choice = [s for s in items if abs(s[0] - midi) == near]
        _, hz, x, _ = choice[rng.integers(len(choice))]
        ratio = 440 * 2 ** ((midi - 69) / 12) / hz
        n = min(int((dur + release) * SR), int(len(x) / ratio) - 4)
        t = np.arange(n) / SR
        rate = np.full(n, ratio)
        if scoop:
            rate *= 2 ** (-scoop / 12 * np.exp(-t / 0.07))
        pos = np.minimum(np.cumsum(rate) - rate[0], len(x) - 2)
        k = pos.astype(int)
        f = (pos - k)[:, None]
        y = x[k] * (1 - f) + x[k + 1] * f
        env = np.ones(n)
        if attack:
            env *= np.clip(t / attack, 0, 1) ** 0.7
        if swell:
            env *= 1 - swell + swell * np.sin(np.pi * np.clip(t / (dur + release), 0, 1)) ** 0.8
        env *= np.clip((t[-1] - t) / release, 0, 1) ** 1.4
        jitter = rng.normal(0, human) if human else 0
        self.add(y * env[:, None], at + jitter, vel * 0.16 * (1 + rng.normal(0, 0.05)), pan, send)

    def hit(self, inst, at, vel=0.5, pattern=None, pan=0.0, send=0.35, rate=1.0, dur=None, fade=0.3, lead=0.0):
        items = bank(inst, pattern)
        x = items[rng.integers(len(items))][2]
        if rate != 1:
            pos = np.arange(0, len(x) - 2, rate)
            k = pos.astype(int)
            x = x[k] + (x[k + 1] - x[k]) * (pos - k)[:, None]
        if dur:
            x = x[: int(dur * SR)].copy()
            m = min(len(x), int(fade * SR))
            x[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5
        self.add(x, at - lead, vel * 0.16, pan, send)

    def render(self, loop=False, gain=1.0, fade=None):
        x = (self.dry + reverb(self.wet)) * gain
        if loop:
            body, tail = x[: self.n].copy(), x[self.n :]
            for i in range(0, len(tail), self.n):
                part = tail[i : i + self.n]
                body[: len(part)] += part
            m = int(LEAD * SR)
            return np.concatenate([body[-m:], body, body[:m]])
        m = int((fade or 0.8) * SR)
        x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2
        return x


def lowpass(x, hz):
    spec = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)[:, None]
    return np.fft.irfft(spec / np.sqrt(1 + (f / hz) ** 4), len(x), axis=0)


def make_room(seconds=2.6):
    """Timber hall: dense early reflections and a tail that darkens."""
    r = np.random.default_rng(7)
    n = int(seconds * SR)
    t = np.arange(n)[:, None] / SR
    noise = r.normal(size=(n, 2))
    ir = lowpass(noise, 5200) * np.exp(-t * 7.5) * 0.7 + lowpass(noise, 1700) * np.exp(-t * 2.7)
    ir *= np.clip(t / 0.018, 0, 1)
    for d, g in [(0.013, 0.5), (0.021, 0.42), (0.034, 0.36), (0.047, 0.3), (0.063, 0.2)]:
        for c in (0, 1):
            ir[int((d + 0.003 * c) * SR), c] += g * 14
    f = np.fft.rfftfreq(n, 1 / SR)[:, None]
    ir = np.fft.irfft(np.fft.rfft(ir, axis=0) * (f > 110), n, axis=0)
    return ir / np.sqrt((ir**2).sum(0))


ROOM = make_room()


def reverb(x):
    size = 1 << int(np.ceil(np.log2(len(x) + len(ROOM))))
    return np.fft.irfft(np.fft.rfft(x, size, axis=0) * np.fft.rfft(ROOM, size, axis=0), size, axis=0)[: len(x)]


def loudness(x):
    """Gated RMS after a crude K weighting (high-passed at 100 Hz)."""
    spec = np.fft.rfft(x.mean(1))
    f = np.fft.rfftfreq(len(x), 1 / SR)
    y = np.fft.irfft(spec * (f / 100) ** 2 / (1 + (f / 100) ** 2) * (1 + 0.6 * (f > 1500)), len(x))
    w = SR // 5
    b = np.sqrt((y[: len(y) // w * w].reshape(-1, w) ** 2).mean(1))
    return 20 * np.log10(np.sqrt((b[b > b.max() * 0.1] ** 2).mean()) + 1e-9)


def master(name, x, target, bitrate="144k"):
    x = x - x.mean(0)
    x *= 10 ** ((target - loudness(x)) / 20)
    # Soft knee instead of a brick wall; the acoustic peaks keep their shape.
    knee = 0.62
    mag = np.abs(x)
    over = mag > knee
    x[over] = np.sign(x[over]) * (knee + (0.9 - knee) * np.tanh((mag[over] - knee) / (0.9 - knee)))
    wav = OUT / (name + ".wav")
    sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", str(wav)],
           input=x.astype(np.float32).tobytes(), check=True)
    sp.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-map_metadata", "-1", "-b:a", bitrate, str(PUB / (name + ".mp3"))], check=True)
    print(f"{name:9s} {len(x)/SR:6.2f}s  {loudness(x):6.1f} dB  peak {np.abs(x).max():.2f}", flush=True)


# --- Pitch names and shared material -------------------------------------
def p(n):
    m = re.match(r"([A-G])([#b]?)(\d)", n)
    return 12 * (int(m[3]) + 1) + NAMES[m[1]] + (m[2] == "#") - (m[2] == "b")


DARK = [("A4", 1.5), ("D5", 0.5), ("Eb5", 1), ("D5", 1), ("Bb4", 2), ("A4", 1), ("G4", 1),
        ("A4", 1.5), ("G4", 0.5), ("Eb4", 1), ("G4", 1), ("D4", 4)]
BRIGHT = [("A4", 1.5), ("D5", 0.5), ("E5", 1), ("D5", 1), ("B4", 2), ("A4", 1), ("F#4", 1),
          ("G4", 1.5), ("A4", 0.5), ("B4", 1), ("D5", 1), ("E5", 4),
          ("A4", 1.5), ("D5", 0.5), ("E5", 1), ("F#5", 1), ("A5", 2), ("F#5", 1), ("E5", 1),
          ("D5", 1.5), ("B4", 0.5), ("E5", 1), ("C#5", 1), ("D5", 5.5)]


def line(mix, notes, at, inst, vel, beat=BEAT, shift=0, **kw):
    for name, beats in notes:
        long = beats >= 1
        mix.note(inst, p(name) + shift, at, beats * beat * (1.04 if long else 0.98),
                 vel * (1 if long else 0.86), **kw)
        at += beats * beat
    return at


def chord(mix, notes, at, dur, vel, low="cello", high="viola", swell=0.35, attack=0.35, release=0.9, send=0.45):
    for i, name in enumerate(notes):
        m = p(name)
        inst = "bass" if m < 43 else low if m < 57 else high if m < 69 else "violin"
        pan = {"bass": 0.35, "cello": 0.3, "viola": 0.12, "violin": -0.35}[inst]
        mix.note(inst, m, at, dur, vel, pan=pan, send=send, attack=attack, release=release, swell=swell)


STRINGS = dict(attack=0.12, release=0.35, swell=0.25, send=0.45, pan=-0.3)
BREATH = dict(attack=0.05, release=0.4, swell=0.3, send=0.6, scoop=0.7, pan=0.15)
KOTO = dict(release=1.2, send=0.3, pan=-0.18)


def koto(mix, name, at, vel=0.5, grace=None, dur=2.2, soft=True, **kw):
    if grace:
        mix.note("tranh", p(grace), at - 0.085, 0.12, vel * 0.55, pattern="_mf_", **{**KOTO, "release": 0.1})
    inst, pat = ("tranh_vib", "_mf_") if dur > 1.6 and vel < 0.75 else ("tranh", "_mf_" if soft else "_ff_")
    mix.note(inst, p(name), at, dur, vel, pattern=pat, **{**KOTO, **kw})


def taiko(mix, at, vel, low=True, pan=0.0):
    pat = "Mallet_hit_(f|ff|mf)" if low else "Sticks_hit_(mf|mp|f)_"
    mix.hit("taiko", at, vel, pat, pan=pan, send=0.4, rate=0.72 if low else 0.95)


# --- Cues -------------------------------------------------------------------
def prologue():
    m = Mix(5 * BAR + 1, 4)
    m.hit("gong", 0.05, 0.42, "hit_pp", send=0.5, dur=9, fade=5)
    m.note("bass", p("D2"), 0.2, 5 * BAR - 1, 0.42, attack=2.5, release=2, pan=0.3)
    m.note("bass", p("D2"), 7.0, 9, 0.42, attack=2, release=2, pan=0.3)
    m.note("cello", p("D3"), 1.2, 7, 0.26, attack=2.5, release=2, pattern="_v1_", pan=0.25)
    m.note("cello", p("A2"), 6.8, 8, 0.28, attack=2, release=2, pattern="_v1_", pan=0.25)
    m.hit("tranh_gliss", 0.9, 0.34, "Dwn_Slw_mf", pan=-0.35, send=0.5, dur=4, fade=1.5)
    at = 1.5 * BEAT + 1.2
    for name, beats, vel in [("A4", 1.5, 0.5), ("D5", 0.5, 0.42), ("Eb5", 1.5, 0.56), ("D5", 2.6, 0.5)]:
        m.note("flute", p(name), at, beats * BEAT, vel, pattern="susvib", **BREATH)
        at += beats * BEAT
    at = 2 * BAR + 0.4
    for i, (name, gap) in enumerate([("D3", 1), ("A3", 0.5), ("Bb3", 0.5), ("A3", 1), ("Eb4", 0.5), ("D4", 1.5), ("G3", 1), ("A3", 1), ("D3", 2)]):
        koto(m, name, at, 0.5 - 0.02 * i, grace="Eb4" if name == "D4" else None)
        at += gap * BEAT
    m.note("flute", p("Bb4"), 3.4 * BAR, 1.6, 0.36, pattern="susvib", **BREATH)
    m.note("flute", p("A4"), 3.4 * BAR + 1.6, 2.6, 0.38, pattern="susvib", **BREATH)
    taiko(m, 2 * BAR, 0.28)
    taiko(m, 4 * BAR, 0.24)
    master("prologue", m.render(fade=3), -22)


def explore():
    m = Mix(8 * BAR)
    roots = ["D2", "D2", "Bb1", "A1", "D2", "G1", "Bb1", "A1"]
    fifth = ["A2", "A2", "F2", "E2", "A2", "D2", "F2", "E2"]
    pattern = [("D3", 0), ("A3", 0.75), ("Bb3", 1.5), ("A3", 2.25), ("G3", 2.75), ("Eb3", 3.5)]
    turn = [("D3", 0), ("G3", 0.75), ("A3", 1.5), ("D4", 2), ("Eb4", 2.5), ("D4", 3)]
    for b in range(8):
        t = b * BAR
        m.note("bass", p(roots[b]) + (12 if p(roots[b]) < 33 else 0), t, BAR, 0.36, attack=0.25, release=0.9, swell=0.4, pan=0.3)
        m.note("cello", p(fifth[b]) + 12, t, BAR, 0.17, attack=0.7, release=1.1, swell=0.6, pan=0.25, pattern="_v1_")
        for name, at in (turn if b % 4 == 3 else pattern):
            root = 0 if b in (0, 1, 4) else 0
            koto(m, name, t + at * BEAT, 0.33 + 0.13 * (at == 0), dur=1.5 + (at == 0))
        m.hit("slit", t + 1 * BEAT, 0.12, "drum0_mp", pan=0.45, send=0.6)
        m.hit("slit", t + 2.5 * BEAT, 0.09, "drum2_ppp", pan=-0.5, send=0.6)
        m.hit("slit", t + 2.75 * BEAT, 0.12, "drum1_mp", pan=-0.4, send=0.6)
        m.note("cello_spic", p(roots[b]) + 12, t, 0.4, 0.2, pattern="_v1_", pan=0.25, release=0.3)
        m.note("cello_spic", p(roots[b]) + 12, t + 2.25 * BEAT, 0.4, 0.14, pattern="_v1_", pan=0.25, release=0.3)
    line(m, DARK[:4] + [("Bb4", 2), ("A4", 2)], 2 * BAR, "flute", 0.3, pattern="susvib", **BREATH)
    line(m, [("G4", 1.5), ("A4", 0.5), ("Bb4", 1), ("A4", 1), ("Eb4", 2), ("D4", 2)], 5 * BAR, "flute", 0.27, pattern="susvib", **BREATH)
    master("explore", m.render(loop=True), -23)


def danger():
    """Layer that shares explore's grid: heartbeat, shimmer, breath."""
    m = Mix(8 * BAR)
    for b in range(8):
        t = b * BAR
        for name, g, pan in [("D4", 0.24, -0.4), ("Eb4" if b % 2 else "A4", 0.2, -0.2)]:
            m.note("violin_trem", p(name), t, BAR, g, attack=0.9, release=0.9, swell=0.55, pan=pan, send=0.5)
        m.note("cello_trem", p("D3" if b % 4 < 2 else "Eb3"), t, BAR, 0.27, attack=0.4, release=0.7, swell=0.5, pan=0.3)
        for beat in (0, 2):
            taiko(m, t + beat * BEAT, 0.3)
            taiko(m, t + (beat + 0.36) * BEAT, 0.18)
        if b % 2:
            m.hit("cymbal", t + 2 * BEAT, 0.13, "roll2_cresc", send=0.6, dur=3.6, fade=0.9)
        koto(m, "Eb4", t + 3 * BEAT, 0.3, grace="D4", soft=False, dur=1)
    master("danger", m.render(loop=True), -23)


def duel():
    beat = BEAT / 2  # 144 BPM
    m = Mix(8 * 4 * beat)
    low = ["D2", "D2", "Bb1", "A1", "D2", "Eb2", "Bb1", "A1"]
    for b in range(8):
        t = b * 4 * beat
        for i in range(8):
            at, acc = t + i * beat / 2, i in (0, 3, 6)
            n = p(low[b]) + (12 if not acc else 0)
            m.note("cello_spic", n + 12, at, 0.18, 0.5 if acc else 0.28, pan=0.3, release=0.16, pattern="_v2_" if acc else "_v1_", human=0.004)
            hi = ["D4", "D4", "A4", "Eb5", "D4", "D4", "D5", "A4"][i]
            m.note("violin_spic", p(hi), at, 0.16, 0.36 if acc else 0.2, pan=-0.35, release=0.15, human=0.004)
            m.note("viola_spic", p(low[b]) + 24, at, 0.16, 0.34 if acc else 0.2, pan=0.1, release=0.15, human=0.004)
        for at, v, deep in [(0, 0.78, 1), (0.75, 0.38, 0), (1.5, 0.62, 1), (2, 0.36, 0), (2.5, 0.36, 0), (3, 0.66, 1), (3.5, 0.42, 0), (3.75, 0.36, 0)]:
            taiko(m, t + at * beat, v, bool(deep), 0.15 if deep else -0.25)
        m.hit("slit", t + beat, 0.2, "drum3_mp", pan=-0.5)
        m.note("bass", p(low[b]) + (12 if p(low[b]) < 33 else 0), t, 3.4 * beat, 0.44, attack=0.02, release=0.2, pan=0.3)
        if b % 4 == 3:
            m.hit("tranh_gliss", t + 2 * beat, 0.4, "Up_Med_ff", pan=-0.3, dur=1.3, fade=0.5)
    horn = dict(attack=0.03, release=0.25, send=0.45, pan=0.2)
    line(m, DARK[:4], 0, "horn", 0.52, beat=beat * 2, shift=-12, **horn)
    line(m, [("Bb4", 2), ("A4", 1), ("G4", 1)], 8 * beat, "horn", 0.52, beat=beat * 2, shift=-12, **horn)
    line(m, DARK[:4], 16 * beat, "violin", 0.5, beat=beat * 2, **{**STRINGS, "attack": 0.04})
    line(m, [("G5", 1), ("Eb5", 1), ("D5", 2)], 24 * beat, "violin", 0.52, beat=beat * 2, **{**STRINGS, "attack": 0.04})
    master("duel", m.render(loop=True), -18.5)


def hope():
    """The raised second is heard for the first time: E natural."""
    m = Mix(4 * BAR, 4)
    chord(m, ["D3", "A3", "D4"], 0, 1.95 * BAR, 0.2, attack=0.9)
    chord(m, ["G2", "B3", "D4"], 2 * BAR, 1 * BAR, 0.2, attack=0.6)
    chord(m, ["D3", "A3", "F#4"], 3 * BAR, 1 * BAR, 0.2, attack=0.6, release=2)
    for b, notes in enumerate([["D3", "A3", "D4", "F#4", "A4", "F#4"], ["D3", "A3", "E4", "F#4", "A4", "E4"], ["G2", "D3", "B3", "D4", "G4", "D4"], ["D3", "A3", "D4", "F#4", "A4", "D5"]]):
        for i, name in enumerate(notes):
            m.note("harp", p(name), b * BAR + i * BEAT * 0.62, 1.8, 0.25, release=1.4, pan=-0.3 + 0.1 * i, send=0.45)
    solo = dict(attack=0.12, release=0.45, swell=0.35, send=0.55, pan=-0.1)
    line(m, [("A4", 1.5), ("D5", 0.5), ("E5", 1), ("D5", 1.6)], 0.5 * BAR, "solo", 0.34, **solo)
    line(m, [("B4", 1.5), ("A4", 0.5), ("F#4", 3)], 2 * BAR, "solo", 0.3, **solo)
    koto(m, "A4", 3.2 * BAR, 0.28)
    master("hope", m.render(fade=3), -22)


def blade():
    """Clockwork: the pendulum room ticks while the harmony refuses to move."""
    m = Mix(4 * BAR)
    half = BEAT / 2
    for b in range(4):
        t = b * BAR
        for i in range(16):
            at = t + i * half / 2
            m.hit("wood", at, [0.2, 0.06, 0.1, 0.06][i % 4], "pp_rr" if i % 4 else "mp", pan=0.5 if i % 8 < 4 else -0.5, send=0.35, dur=0.4, fade=0.2)
        for i in range(8):
            n = ["D2", "D2", "D2", "Eb2", "D2", "D2", "A2", "Eb2"][i]
            m.note("cello_spic", p(n) + 12, t + i * half, 0.22, 0.42 if i % 4 == 0 else 0.24, pan=0.3, release=0.18, human=0.004)
        m.note("bass", p("D2"), t, BAR, 0.4, attack=0.2, release=0.5, pan=0.3)
        m.note("violin_trem", p(["A4", "Bb4", "A4", "Eb5"][b]), t, BAR, 0.22, attack=1, release=0.6, swell=0.6, pan=-0.35, send=0.5)
        m.note("cello_trem", p("D3"), t, BAR, 0.24, attack=0.5, release=0.6, swell=0.4, pan=0.3)
        taiko(m, t, 0.5)
        taiko(m, t + 2.5 * BEAT, 0.32)
        koto(m, "D4", t + 1.5 * BEAT, 0.34, grace="Eb4", soft=False, dur=1)
    m.hit("cymbal", 3 * BAR, 0.16, "roll2_cresc", send=0.5, dur=3.3, fade=0.5)
    master("blade", m.render(loop=True), -21)


def escape():
    beat = BEAT / 2
    m = Mix(6 * BAR)
    prog = [("D3", "A3", "D4", "F#4"), ("B2", "F#3", "D4", "F#4"), ("G2", "D3", "B3", "G4"), ("A2", "E3", "C#4", "E4"),
            ("B2", "F#3", "D4", "F#4"), ("A2", "E3", "A3", "E4")]
    for b, notes in enumerate(prog):
        t = b * BAR
        m.note("bass", p(notes[0]) - (12 if p(notes[0]) > 40 else 0), t, BAR, 0.42, attack=0.05, release=0.4, pan=0.3)
        chord(m, notes, t, BAR, 0.18 + 0.012 * b, attack=0.2, release=0.5, swell=0.2)
        arp = [notes[i] for i in (0, 1, 2, 3, 2, 1, 2, 3)]
        for i in range(8):
            m.note("viola_spic", p(arp[i]) + (12 if p(arp[i]) < 50 else 0), t + i * beat, 0.2, 0.34 if i % 4 == 0 else 0.22, pan=0.1, release=0.18, human=0.004)
            m.note("tranh", p(arp[(i * 3) % 8]) + 12, t + i * beat, 0.7, 0.2, pattern="_mf_", release=0.5, pan=-0.35)
        for at, v, deep in [(0, 0.62, 1), (1.5, 0.3, 0), (2, 0.46, 1), (3, 0.32, 0), (3.5, 0.34, 0)]:
            taiko(m, t + at * BEAT, v, bool(deep), 0.15 if deep else -0.25)
    line(m, [("A4", 1.5), ("D5", 0.5), ("E5", 1), ("F#5", 1), ("D5", 2), ("B4", 1), ("D5", 1), ("G5", 2), ("F#5", 1), ("D5", 1), ("E5", 4),
             ("A4", 1.5), ("D5", 0.5), ("E5", 1), ("F#5", 1), ("E5", 2), ("C#5", 1), ("E5", 1)], 0, "violin", 0.4, **STRINGS)
    line(m, [("D4", 2), ("E4", 2), ("F#4", 4), ("G4", 4), ("E4", 4), ("F#4", 4), ("E4", 4)], 0, "horn", 0.24, attack=0.1, release=0.4, pan=0.2, send=0.5)
    m.hit("cymbal", 5 * BAR + 0.3, 0.2, "roll2_cresc", send=0.5, dur=3.1, fade=0.3)
    master("escape", m.render(loop=True), -20)


def ending():
    m = Mix(10 * BAR, 5)
    prog = [("D3", "A3", "D4", "F#4"), ("G2", "D3", "B3", "D4"), ("E3", "G3", "B3", "E4"), ("A2", "E3", "A3", "C#4"),
            ("B2", "F#3", "D4", "F#4"), ("D3", "F#3", "A3", "F#4"), ("G2", "D3", "B3", "E4"), None]
    for b, notes in enumerate(prog):
        t = b * BAR
        full = b >= 4
        if notes is None:
            continue
        halves = [(notes, 0, BAR)] if b != 6 else [(notes, 0, BAR / 2), (("A2", "E3", "A3", "C#4"), BAR / 2, BAR / 2)]
        for ns, at, dur in halves:
            chord(m, ns, t + at, dur, 0.34 if full else 0.14 + 0.03 * b, attack=0.25 if full else 0.7, release=0.7, swell=0.2)
            if b >= 2:
                m.note("bass", p(ns[0]) - (12 if p(ns[0]) > 40 else 0), t + at, dur, 0.5 if full else 0.3, attack=0.15, release=0.6, pan=0.3)
        for i in range(8):
            n = [0, 1, 2, 3, 2, 3, 2, 1][i]
            m.note("harp", p(notes[n]) + (12 if full else 0), t + i * BEAT / 2, 1.5, 0.3 if full else 0.24, release=1.2, pan=-0.35 + 0.09 * i, send=0.45)
    solo = dict(attack=0.12, release=0.4, swell=0.3, send=0.55, pan=-0.05)
    line(m, BRIGHT[:12], 0, "solo", 0.4, **solo)
    koto(m, "D4", 0, 0.36)
    for at, name in [(1 * BAR + 2 * BEAT, "D5"), (1 * BAR + 2.5 * BEAT, "B4"), (2 * BAR + 3 * BEAT, "G4"), (3 * BAR, "A4"), (3 * BAR + BEAT, "E4")]:
        koto(m, name, at, 0.34)
    m.note("flute", p("A4"), 3 * BAR, 1.8, 0.3, pattern="susvib", **BREATH)
    m.note("flute", p("C#5"), 3 * BAR + 2 * BEAT, 1.6, 0.34, pattern="susvib", **BREATH)
    m.hit("timpani_roll", 3 * BAR + BEAT, 0.3, "Timpani3", dur=2.7, fade=0.3, send=0.4)
    m.hit("cymbal", 3 * BAR + 0.25, 0.26, "roll2_cresc", send=0.5, dur=3.2, fade=0.3)
    m.hit("tranh_gliss", 4 * BAR - 1.1, 0.42, "Up_Med_mf", pan=-0.4, send=0.5, dur=2.2, fade=1)
    # Full statement: the title belongs here.
    peak = 4 * BAR
    line(m, BRIGHT[12:], peak, "violin", 0.62, **{**STRINGS, "pan": -0.4})
    line(m, BRIGHT[12:], peak, "violin", 0.34, shift=-12, **{**STRINGS, "pan": -0.1})
    line(m, BRIGHT[12:], peak, "flute", 0.26, pattern="susvib", **{**BREATH, "scoop": 0.2})
    line(m, [("D4", 2), ("F#4", 2), ("F#4", 2), ("A4", 2), ("B3", 2), ("C#4", 2), ("D4", 5)], peak, "horn", 0.36, attack=0.08, release=0.5, pan=0.25, send=0.5)
    for b in range(4):
        t = peak + b * BAR
        for at, v, deep in [(0, 0.66, 1), (2, 0.42, 1), (3, 0.24, 0), (3.5, 0.28, 0)]:
            if b == 3 and at > 0:
                continue
            taiko(m, t + at * BEAT, v, bool(deep), 0.1)
        if b < 3:
            for i in range(4):
                koto(m, ["D5", "A4", "F#4", "A4"][i] if b != 2 else ["D5", "B4", "E5", "C#5"][i], t + i * BEAT, 0.36, dur=1.2)
    # Resolution, then the first two notes again, alone.
    last = 7 * BAR
    chord(m, ["D2", "A2", "D3", "A3", "F#4", "D5"], last, 1.4 * BAR, 0.32, attack=0.12, release=2.6, swell=0.0)
    m.hit("gong", last, 0.3, "hit_mp", send=0.5, dur=9, fade=6)
    m.hit("bells", last + 0.05, 0.12, "fx1", send=0.8, pan=0.4)
    for i, name in enumerate(["D3", "A3", "D4", "F#4", "A4", "D5", "F#5", "A5"]):
        m.note("harp", p(name), last + 0.09 * i, 3, 0.3, release=2, pan=-0.5 + 0.13 * i, send=0.5)
    koto(m, "A4", last + 1.55 * BAR, 0.3, dur=2.4)
    koto(m, "D5", last + 1.55 * BAR + 1.6 * BEAT, 0.33, dur=4)
    m.hit("bells", last + 1.55 * BAR + 1.6 * BEAT, 0.07, "fx2", send=0.8, pan=-0.4)
    master("ending", m.render(fade=4), -18.5, "160k")


def loss():
    m = Mix(7, 3)
    m.hit("gong", 0, 0.5, "hit_f", dur=8, fade=5, send=0.4)
    for name in ["D2", "Eb3", "A3"]:
        m.note("cello_trem", p(name) + (12 if name == "D2" else 0), 0.1, 5, 0.3, attack=0.1, release=2, pan=0.2)
    m.note("flute", p("Eb5"), 1.4, 1.0, 0.36, pattern="susvib", **BREATH)
    m.note("flute", p("D5"), 2.4, 2.6, 0.34, pattern="susvib", **BREATH)
    taiko(m, 0, 0.7)
    master("loss", m.render(fade=3), -20)


CUES = [prologue, explore, danger, duel, hope, blade, escape, ending, loss]
if __name__ == "__main__":
    for cue in CUES:
        if len(sys.argv) == 1 or cue.__name__ in sys.argv[1:]:
            rng = np.random.default_rng(1610)
            cue()
