"""Dialogue for whatever goes wrong: the same four voices through the same desk as mix_best.py, a
few newcomers through desks of their own, and the princess again, four at a time.

  ~/.cache/game-forge/bl/bin/python scripts/mix_gags.py [id ...]    # reads output/gags/say, writes public/audio + src/stage/gags/lines.json
"""
import json
import subprocess as sp
import sys
from pathlib import Path

import numpy as np
import pyworld as pw
from mix_best import FAR, OUT, SECOND, SR, env, lips, read, room, shape, slower, squeeze
from voices_best import LINES as SCRIPT
from voices_gags import LINES

SRC, BEST = Path("output/gags/say"), Path("output/best/say")
# Which take. The third is what we use unless the other was better.
OTHER = {"a_wait", "w_mama", "d_yo1", "a_ad", "a_small", "d_yo", "f_yet", "g_care", "g_guest", "m_skewer", "m_steam", "z_why", "r_pechi", "r_kin", "r_dinner", "r_gii", "t_hang", "t_growl", "t_hiss", "t_spit", "t_long", "w_o1", "m_pinch"}
TAKE = {"m_notdone": "m_notdonea-19", "t_yowl": "t_yowl-41"}
# Shouted from down the hall, like the lines they stand in for.
AWAY = {"g_hurt": 0.45, "g_guest": 0.35, "w_g3": 0.35, "d_yo": 0.45, "d_yo1": 0.3, "d_matte": 0.35, "d_ichi": 0.35, "d_encore": 0.4, "k_forgot": 0.25}
# Broken off in the middle of a word.
CUT = {"p_wait", "p_trust"}
# What the princess says once there are four of her.
CHORUS = ["wow", "slip", "again", "ogre", "gate", "hii", "cliff", "always", "toad", "close", "next", "giggle", "ride", "v_what"]
DESK = {
    "ninja": [(40, -20), (90, 0), (260, -1.5), (3200, 2.5), (9000, 1.5), (16000, -3)],
    "princess": [(80, -24), (180, 0), (450, -1.5), (3800, 1.5), (9000, 2), (16000, -3)],
    "guard": [(40, -20), (80, 1), (300, 0), (2500, 2), (9000, 0), (16000, -6)],
    # A cheap microphone on a desk in a small room.
    "rush": [(60, -30), (150, -6), (380, 4), (1200, 1), (3000, 3), (6500, -4), (9000, -30)],
    # From the bottom of the stairs, through a door.
    "mom": [(80, -20), (250, 0), (900, 2), (1800, -4), (3500, -16), (8000, -40)],
    # Every commercial is louder than the film it interrupts.
    "ad": [(60, -12), (160, 2), (400, -2), (3000, 4), (6000, 5), (12000, 4), (17000, -2)],
    # The third row of a room full of people.
    "press": [(60, -24), (180, -3), (400, 0), (2800, 2.5), (6500, 0), (11000, -8), (17000, -16)],
    # Lips almost touching the microphone.
    "nature": [(50, -8), (120, 4), (300, 1), (2500, 1), (6000, 4), (11000, 3), (17000, -2)],
}


def trim(x, tail=0.09):
    e = env(x, 15)
    on = np.nonzero(e > e.max() * 0.035)[0]
    return x[max(0, on[0] - int(0.03 * SR)) : on[-1] + int(tail * SR)]


def desk(x, who, name=""):
    if who == "oni":
        x = shape(slower(x, 0.8), [(40, -8), (90, 5), (220, 3), (900, -1), (2600, 2), (7000, -8), (16000, -20)])
        d = int(0.0042 * SR)
        y = x.copy()
        y[d:] += 0.34 * x[:-d]
        x = np.tanh(y / (np.abs(y).max() + 1e-9) * 2.2)
    else:
        x = shape(x, DESK[who])
    x = squeeze(x, -30, 5) if who == "ad" else squeeze(x)
    if who == "mom":
        x = room(x, 0.7, 0.9)
    if who == "press" or name.startswith("j_"):
        x = room(x, 0.35, 1.1)  # everybody at the long table has a microphone, and the hall answers
    if who == "rush":
        # Four walls, very near.
        for ms, k in ((3.1, 0.3), (5.3, 0.24), (8.9, 0.16)):
            d = int(ms / 1000 * SR)
            y = x.copy()
            y[d:] += k * x[:-d]
            x = y
    return x


def many(x, seed):
    """Three more of the same person, not quite together and not quite in the same place."""
    f0, t = pw.harvest(x, SR, f0_floor=80, f0_ceil=900)
    f0 = pw.stonemask(x, f0, t, SR)
    S, A = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)
    r = np.random.default_rng(seed)
    out = np.zeros((len(x) + int(0.12 * SR), 2))
    place = lambda y, late, pan: [out.__setitem__((slice(late, late + len(y)), c), out[late : late + len(y), c] + y[: len(out) - late] * g) for c, g in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)))]
    place(x, int(0.012 * SR), -0.15)
    for cents, throat, late, pan in ((38, 0.975, 0.0, -0.75), (-46, 1.03, 0.03, 0.3), (64, 1.012, 0.046, 0.8)):
        n = len(f0)
        # Each drifts a little: ahead here, behind there.
        w = np.interp(np.arange(n), np.linspace(0, n, 6), r.uniform(-1, 1, 6) * 3.2)
        at = np.clip(np.arange(n) + w, 0, n - 1.001)
        i = at.astype(int)
        f = (at - i)[:, None]
        spec = np.exp(np.log(S[i] + 1e-16) * (1 - f) + np.log(S[np.minimum(i + 1, n - 1)] + 1e-16) * f)
        m = spec.shape[1]
        k = np.arange(m) / throat
        j = np.clip(k.astype(int), 0, m - 2)
        g = np.clip(k - j, 0, 1)
        spec = np.ascontiguousarray(np.exp(np.log(spec[:, j]) * (1 - g) + np.log(spec[:, j + 1]) * g))
        y = pw.synthesize(f0[i] * 2 ** ((cents + 9 * np.interp(np.arange(n), np.linspace(0, n, 9), r.standard_normal(9))) / 1200), spec, np.ascontiguousarray(A[i]), SR)
        y = y[: len(x)]
        place(np.pad(y, (0, len(x) - len(y))), int(late * SR), pan)
    return out


def write(name, x, loud=0.15, cut=False, rate="72k"):
    """Set the level, tidy the ends, and note how the lips go."""
    x = x if x.ndim == 2 else x[:, None]
    mono = x.mean(1)
    a, v = lips(mono)
    e = env(mono, 40)
    x = x / np.sqrt((mono[e > e.max() * 0.2] ** 2).mean()) * loud
    x = np.where(np.abs(x) > 0.72, np.sign(x) * (0.72 + np.tanh((np.abs(x) - 0.72) / 0.18) * 0.18), x)
    n = int(0.006 * SR)
    x[:n] *= np.linspace(0, 1, n)[:, None]
    k = n // 3 if cut else 4 * n
    x[-k:] *= np.linspace(1, 0, k)[:, None]
    f = OUT / f"{name}.mp3"
    sp.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(x.shape[1]), "-i", "-", "-map_metadata", "-1", "-b:a", rate, str(f)], input=x.astype(np.float32).tobytes(), check=True)
    return dict(sec=round(len(x) / SR, 2), loud=a, vowel=v), f.stat().st_size


if __name__ == "__main__":
    BOOK, only = Path("src/stage/gags/lines.json"), sys.argv[1:]
    book, total = json.loads(BOOK.read_text()) if only else {}, 0
    take = lambda name: read(SRC / f"{TAKE.get(name, f'{name}-{19 if name in OTHER else 3}')}.wav")
    for name, who, text, _ in LINES:
        if only and name not in only:
            continue
        x = desk(trim(take(name), 0.0 if name in CUT else 0.09), who, name)
        if name in AWAY:
            k = AWAY[name]
            x = room(shape(x, [(60, -12), (250, 0), (1500, 0), (3500, -14 * k), (9000, -40 * k)]), k)
        noise = name.startswith("r_") and name not in ("r_dinner", "r_taking")
        if name == "r_ta":
            # One "ta" at a time: a pair of feet needs three.
            e = env(x, 18)
            on = np.nonzero((e[1:] > e.max() * 0.3) & (e[:-1] <= e.max() * 0.3))[0]
            on = [k for i, k in enumerate(on) if i == 0 or k - on[i - 1] > 0.09 * SR]
            for i, k in enumerate(on[:3]):
                b = min(on[i + 1] if i + 1 < len(on) else len(x), k + int(0.2 * SR))
                total += write(f"r_ta{i + 1}", x[max(0, k - 400) : b - 200], 0.2, rate="64k")[1]
            print("ta", [round(k / SR, 2) for k in on])
            continue
        lips_, size = write(("" if noise else "say_") + name, x, 0.21 if who == "ad" else 0.2 if noise else 0.15, name in CUT)
        total += size
        if not noise:
            book[name] = dict(who="far" if name == "g_hurt" else who, text=text, **lips_)
    script = {n: t for n, _, t, _ in SCRIPT} | {n: t for n, _, t, _ in LINES}
    for i, name in enumerate(CHORUS):
        if only:
            break
        x = take(name) if name.startswith("v_") else read(BEST / f"{name}-{19 if name in SECOND else 3}.wav")
        lips_, size = write("say_c_" + name.removeprefix("v_"), many(desk(trim(x), "princess"), i), rate="96k")
        total += size
        book["c_" + name.removeprefix("v_")] = dict(who="princess", text=script[name], **lips_)
    # Nobody answers this one alone.
    if book.pop("v_what", None):
        (OUT / "say_v_what.mp3").unlink()
    BOOK.write_text(json.dumps(book, ensure_ascii=False, indent=0) + "\n")
    print(len(book), "lines", total // 1024, "KB")
