"""The orchestrator's monologue: low, close to the microphone, in no room at all.

  ~/.cache/game-forge/bl/bin/python scripts/mix_opening.py    # reads output/opening/say, writes public/audio + src/opening.json
"""
import json
from pathlib import Path

import numpy as np
from mix_best import SR, read, shape, squeeze
from mix_gags import trim, write
from voices_opening import LINES

TAKE = {}  # the seed, where the first take was not the best

if __name__ == "__main__":
    book, total = {}, 0
    for name, _, _ in LINES:
        x = trim(read(Path(f"output/opening/say/{name}-{TAKE.get(name, 3)}.wav")))
        x = squeeze(shape(x, [(40, -20), (75, 1), (180, 2), (420, -2), (3000, 2.5), (8000, 2), (15000, -3)]))
        # Twice, a hair apart: not quite one person, and not quite two.
        y = np.zeros((len(x) + int(0.02 * SR), 2))
        for c, ms in ((0, 0.0), (1, 11.0)):
            d = int(ms / 1000 * SR)
            y[d : d + len(x), c] += x
            y[: len(x), c] += 0.55 * x
        lips, size = write("say_" + name, y, 0.15, rate="96k")
        book[name] = lips["sec"]
        total += size
    Path("src/opening.json").write_text(json.dumps(book, indent=0) + "\n")
    print(book, total // 1024, "KB")
