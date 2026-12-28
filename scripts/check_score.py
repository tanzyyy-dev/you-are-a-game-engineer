"""Objective checks for the score: sample tuning, loop seams, clipping, motif."""
import sys

import numpy as np

sys.argv = sys.argv[:1]
sys.path.insert(0, "scripts")
import score as s

for name, pattern in [("tranh", "_mf_"), ("tranh_vib", "_mf_"), ("cello", "_v1_"), ("viola", None), ("violin", None), ("bass", None),
                      ("solo", None), ("flute", "susvib"), ("horn", None), ("harp", None), ("cello_spic", "_v1_"), ("violin_spic", None),
                      ("viola_spic", None), ("violin_trem", None), ("cello_trem", None)]:
    cents = [1200 * np.log2(hz / (440 * 2 ** ((midi - 69) / 12))) for midi, hz, _, _ in s.bank(name, pattern)]
    lows = [m for m, *_ in s.bank(name, pattern)]
    print(f"{name:12s} {len(cents):3d} notes, MIDI {min(lows)}..{max(lows)}, detune {min(cents):+.0f}..{max(cents):+.0f} cents")

# The melody must be audible in the finished mix: compare its pitch classes.
for cue, notes, at in [("ending", s.BRIGHT[12:], 4 * s.BAR), ("ending", s.BRIGHT[:12], 0)]:
    x, hits = s.decode(s.OUT / (cue + ".wav")).mean(1), 0
    for name, beats in notes:
        seg = x[int((at + 0.12) * s.SR) : int((at + beats * s.BEAT) * s.SR)]
        spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 17))
        def power(m):
            k = 440 * 2 ** ((m - 69) / 12) / s.SR * (1 << 17)
            return spec[int(k * 0.985) : int(k * 1.015) + 1].max()
        m = s.p(name)
        hits += power(m) > 1.5 * max(power(m - 1), power(m + 1))
        at += beats * s.BEAT
    print(cue, f"melody notes clear of their neighbours: {hits}/{len(notes)}")

for cue in ["explore", "danger", "duel", "blade", "escape"]:
    x = s.decode(s.PUB / (cue + ".mp3")).mean(1)
    m, n = int(s.LEAD * s.SR), len(x)
    period = {"explore": 8, "danger": 8, "duel": 4, "blade": 4, "escape": 6}[cue] * s.BAR * s.SR
    a, b = m, int(m + period)
    w = 2000
    # After loopEnd playback continues from loopStart: these must match.
    err = np.sqrt(((x[a - w : a + w] - x[b - w : b + w]) ** 2).mean()) / (np.sqrt((x[a - w : a + w] ** 2).mean()) + 1e-9)
    print(f"{cue:9s} seam mismatch {err:.3f}  length {n/s.SR:.2f}  peak {np.abs(x).max():.2f}")
