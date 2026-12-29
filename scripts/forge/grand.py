"""What answers the call instead of a toad. All of it sits on the toad's own bones and carries the
same saddle, so that the scenes need not know who has turned up.

  ~/.cache/game-forge/bl/bin/python scripts/forge/grand.py coil|duck|box [size] [outdir]
"""

import sys

import numpy as np

import brush
import kit
import toad
from fowl import BILL, BLACK, FOOT, WHITE, carve, drake_coat, drake_head, horn, quill, scales
from gags import rod
from kit import Part, bezier, figure, mixc, rgb, sculpt, sweep
from ninja import mirrored
from sdf import F, V, ball, box, fbm, half, limb, noise, norm, slab, step

SEAT = V(0, 3.145, -0.55)


# --- Brown Intelligence: gold, for the occasion --------------------------------------------------
def coil():
    """Three rings and a flourish. The flourish is something to hold on to."""
    n = 360
    turns = 2.95
    t = np.linspace(0, turns, n)  # it ends in front
    a = np.pi / 2 - (turns - t) * 2 * np.pi
    late = np.clip((t - 0.72) / (turns - 0.72), 0, 1)
    tube = np.interp(t, [0, 0.35, 0.9, 1.9, turns], [0.5, 0.82, 0.84, 0.64, 0.4])
    R = np.interp(t, [0, 0.4, 0.95, 1.95, turns], [0.72, 1.5, 1.56, 1.02, 0.36])
    y = np.maximum(tube * 0.93, 0.78 + 2.02 * late**1.04)
    for q in (tube, R, y):  # no corners
        q[:] = np.convolve(np.pad(q, 20, "edge"), np.hanning(43)[1:-1] / np.hanning(43)[1:-1].sum(), "valid")
    C = np.stack([np.cos(a) * R, y, np.sin(a) * R * 1.02 - 0.42], 1)
    # Up from the last ring, over, and down to a point.
    end, going = C[-1], norm(C[-1] - C[-6])
    tip = bezier([end, end + going * 0.3 + V(0, 0.12, 0.06), V(-0.27, 3.2, 0.36), V(-0.02, 3.5, 0.4), V(0.12, 3.72, 0.56), V(0.06, 3.72, 0.78)], 70)[1:]
    C = np.concatenate([C, tip])
    v = np.linspace(0, 1, 70)[1:]
    tube = np.concatenate([tube, tube[-1] * (1 - v) ** 0.95 * (1 + 0.12 * np.sin(np.pi * v)) + 0.008])
    m = len(C)
    s = np.clip(np.arange(m) / 16, 0, 1)
    tube = tube * np.sqrt(1 - (1 - s) ** 2 * 0.998) * (1 + 0.022 * np.sin(np.arange(m) * 0.52) + 0.012 * np.sin(np.arange(m) * 0.19 + 1))
    body = rod("coil", C, tube, 40, (0, 1, 0), 0.93)
    body.P[:, 1] = np.maximum(body.P[:, 1] - 0.09, 0.005)  # it has settled

    def lean(P):
        """The foot stays where it is; the rest is in no hurry to follow."""
        r = step(1.25, 0.1, P[:, 1]) * 0.75
        h = step(2.7, 1.2, P[:, 1]) * (1 - r)
        t = step(3.1, 3.7, P[:, 1]) * step(0.0, 0.3, P[:, 2])
        c = np.maximum(1 - r - h - t, 0)
        return {"root": r, "hips": h, "chest": c, "head": t}

    body.W = lean(body.P)
    body.relief = lambda P, N: 0.012 * fbm(P, 2.4, 2) + 0.0035 * noise(P, 9, 5)
    deep, mid, bright = rgb(0x8E5710), rgb(0xE9B03E), rgb(0xFFE9A6)

    def gilt(P, N):
        c = mixc(np.broadcast_to(deep, P.shape), mid, step(-0.95, 0.1, N[:, 1]))
        c = mixc(c, bright, step(0.35, 1.0, N[:, 1]) * 0.5)
        t = fbm(P, 3, 4)
        return np.clip(c * (0.93 + 0.14 * t)[:, None], 0, 1), np.clip(0.22 + 0.16 * t, 0, 1), np.full(len(P), 0.86, F)

    body.paint = gilt
    return [body] + toad.seat(SEAT), dict(toad.BONES), 1.4


# --- Wild Computing: the lead ----------------------------------------------------------------------
def duck():
    B = dict(toad.BONES)
    EYE = V(0.7, 3.36, 3.36)
    for s, m in (("L", 1), ("R", -1)):
        M = V(m, 1, 1)
        for b, p in (("eye", EYE), ("lid", EYE), ("up", V(1.36, 2.12, 0.95)), ("lo", V(1.66, 2.1, -0.65)), ("paw", V(1.5, 2.12, -2.05)), ("thigh", V(0.72, 0.95, -0.7)), ("shank", V(1.0, 0.72, -0.2)), ("heel", V(0.9, 0.3, -0.66)), ("sole", V(0.96, 0.1, 0.05))):
            B[b + s] = (B[b + s][0], tuple(p * M))
    B["jaw"] = ("head", (0, 3.02, 3.42))

    def lay(P):
        """Rows of feathers round an axis that leaves the breast low down, where nobody looks."""
        q = P - V(0, 1.55, 0)
        z, y = q[:, 2] * 0.82 - q[:, 1] * 0.57, q[:, 1] * 0.82 + q[:, 2] * 0.57
        return np.arctan2(q[:, 0], y) / (2 * np.pi) * 26, 20 + z / 0.42

    s = ball(1.62, 1.33, 1.95).at(0, 1.62, -1.0, r=(-3, 0, 0)).on("hips")
    s = s.join(ball(1.58, 1.42, 1.7).at(0, 1.62, 0.5).on("chest"), 0.9)
    s = s.join(limb((0, 1.95, -2.3), (0, 2.72, -3.75), 0.85, 0.16).squash(1, 1, 1).on("hips"), 0.6)
    # Low and forward, so as not to stand between the riders and the view.
    s = s.join(limb((0, 2.15, 1.55), (0, 2.8, 2.75), 0.86, 0.66).on("head"), 0.5)
    skull = ball(0.84, 0.78, 0.9).at(0, 3.12, 3.12).join(ball(0.5, 0.42, 0.5).at(0, 3.02, 3.62), 0.4).on("head")
    whole = s.join(skull, 0.3)
    fine = whole.push(lambda P: carve(lay, 0.05)(P) * step(2.55, 2.2, P[:, 2]) + 0.012 * (fbm(P * V(1, 1, 0.35), 7, 2) - 0.5), 0.08)
    # Along the neck: how far towards the head.
    along = lambda P: (P - V(0, 2.15, 1.55)) @ norm(V(0, 0.65, 1.2))
    collar = lambda P: step(0.98, 1.03, along(P)) * step(1.27, 1.22, along(P))
    ragged = lambda P: 0.12 * np.sin(np.arctan2(P[:, 0], P[:, 1] - 1.5) * 17)
    breast = lambda P: step(0.35, 0.85, P[:, 2] - 0.35 * (P[:, 1] - 1.6) + ragged(P) * 0.7)
    rump = lambda P: step(-2.25, -2.5, P[:, 2] + ragged(P) * 0.5) * step(-3.3, -3.1, P[:, 2])
    coat, green = drake_coat(lay, fine, collar, breast, rump, 0.3), drake_head(0.22)

    def paint(P, N):
        c, r, m = coat(P, N)
        c = mixc(c, rgb(WHITE), step(-3.1, -3.3, P[:, 2]))
        g, r2, m2 = green(P, N)
        k = step(1.21, 1.25, along(P))
        return mixc(c, g, k), r * (1 - k) + r2 * k, m2 * k

    out = [sculpt("body", whole, 0.066, 7600, paint, soft=0.5, fine=fine, dens=1.0)]
    for x, k in ((0.16, 1.0), (-0.16, 1.0), (0.0, 1.3)):
        c = [(x, 2.5, -2.9), (x * 1.4, 3.05, -3.25), (x * 1.6, 3.36 + 0.14 * k, -3.0), (x * 1.5, 3.2 + 0.1 * k, -2.66), (x * 1.4, 2.98, -2.75)]
        out.append(sweep("curl", c, lambda t: (0.15 * (1 - t) ** 0.6 + 0.012, 0.055 * (1 - t) + 0.012), brush.lacquer(BLACK, None, 0.34), "hips", n=18, ring=9, up=(1, 0, 0)))
    up = ball(0.4, 0.13, 0.66).at(0, 2.96, 3.96, r=(6, 0, 0)).join(ball(0.5, 0.1, 0.44).at(0, 2.88, 4.42, r=(-4, 0, 0)), 0.22).join(limb((0, 3.16, 3.7), (0, 3.02, 4.2), 0.2, 0.08), 0.2)
    up = up.cut(ball(0.045, 0.06, 0.1).at(0.13, 3.1, 4.1).mirror(), 0.03)
    lo = ball(0.35, 0.09, 0.6).at(0, 2.79, 3.92, r=(4, 0, 0)).join(ball(0.43, 0.07, 0.38).at(0, 2.745, 4.32), 0.18)
    gold = horn(BILL, 0.8)
    nail = lambda P: step(4.7, 4.76, P[:, 2]) * step(0.13, 0.09, np.abs(P[:, 0]))
    beak = lambda P, N: (lambda c, r, m: (mixc(c, rgb(0x6B4A12), nail(P) * 0.75), r, m))(*gold(P, N))
    red = lambda P, N: (np.clip(mixc(gold(P, N)[0], rgb(0xC24A3A), step(0.2, 0.7, N[:, 1]) * 0.85), 0, 1), np.full(len(P), 0.36, F), np.zeros(len(P), F))
    out += [sculpt("bill", up, 0.032, 1300, beak, bone="head", dens=1.2), sculpt("chin", lo, 0.032, 900, red, bone="jaw")]

    def iris(P, N):
        d = norm(P - EYE)
        c = np.broadcast_to(rgb(0x120B08), P.shape).copy()
        rim = np.arccos(np.clip(d @ norm(V(0.86, 0.02, 0.5)), -1, 1))
        c = mixc(c, rgb(0x6A3A12), step(0.62, 0.72, rim) * step(1.0, 0.9, rim) * 0.9)
        for q, r in ((V(0.72, 0.42, 0.62), 0.2), (V(0.95, -0.3, 0.42), 0.09)):
            c = mixc(c, rgb(0xFFFFFF), step(r, r * 0.8, np.arccos(np.clip(d @ norm(q), -1, 1))))
        return c, np.full(len(P), 0.1, F), np.zeros(len(P), F)

    e = [sculpt("eye", ball(0.2).at(*EYE), 0.022, 700, iris, bone="eyeL", tag="glow", dens=3)]
    k = norm(V(0, -1, 0.42))
    lid = ball(0.245).at(*EYE).cut(ball(0.206).at(*EYE), 0.005).cut(half(-k, 0.03 - float(k @ EYE)), 0.02)
    e.append(sculpt("lid", lid, 0.013, 700, drake_head(0.5), bone="lidL"))
    out += e + mirrored(e)
    # A wing at rest: folded along the side. The bones run from the shoulder to the tip.
    w = ball(0.24, 0.72, 1.35).at(1.44, 2.02, 0.0, r=(-6, 7, -9)).on("upL")
    w = w.join(ball(0.2, 0.6, 1.2).at(1.58, 2.0, -1.2, r=(-8, 0, -9)).on("loL"), 0.4)
    w = w.join(limb((1.5, 2.08, -1.9), (1.05, 2.36, -3.35), 0.34, 0.1).squash(1, 1, 1).on("pawL"), 0.35)
    lay2 = lambda P: (P[:, 1] / 0.4 + 0.12 * P[:, 2], 20 + P[:, 2] / 0.36)
    wf = w.push(carve(lay2, 0.045), 0.06)

    def feathers(P, N):
        u, v = lay2(P)
        t = scales(u, v)
        c = np.broadcast_to(rgb(0x978B7C), P.shape) * (0.86 + 0.28 * fbm(P, 2, 4))[:, None]
        c = c * (1 - 0.2 * step(0.5, 1.4, t))[:, None]
        c = mixc(c, rgb(0xD6CBBA), step(0.16, 0.05, t) * 0.5)
        z = P[:, 2] - 0.18 * np.sin((P[:, 1] - 1.6) * 3)
        low = step(2.2, 2.1, P[:, 1])
        bar = lambda a, b: step(a - 0.03, a + 0.03, z) * step(b + 0.03, b - 0.03, z) * low
        c = mixc(c, rgb(WHITE), bar(-1.98, -0.92))
        c = mixc(c, rgb(BLACK), bar(-1.86, -1.04))
        c = mixc(c, rgb(0x2554CF) * (0.9 + 0.25 * np.sin(P[:, 1] * 16))[:, None], bar(-1.74, -1.16))
        c = mixc(c, rgb(0x473E37), step(-2.0, -2.5, z))
        return np.clip(c, 0, 1), np.full(len(P), 0.72, F), np.zeros(len(P), F)

    wing = [sculpt("wing", w, 0.05, 3000, feathers, soft=0.5, fine=wf)]
    # The long feathers show once it opens.
    for i in range(7):
        q = i / 6
        a, b = V(1.5 - 0.1 * q, 1.86 + 0.24 * q, -1.7 - 0.3 * q), V(0.98 + 0.05 * q, 1.62 + 0.72 * q, -3.25 - 0.55 * np.sin(q * 2.4))
        col = quill("long")
        side = norm(np.cross(b - a, V(1, 0.1, 0.3)))

        def plume(P, N, a=a, b=b, side=side, col=col):
            t = np.clip(((P - a) @ (b - a)) / float((b - a) @ (b - a)), 0, 1)
            x = ((P - a - (b - a) * t[:, None]) @ side) / 0.17
            return np.clip(col(t, x) * (1 - 0.45 * step(0.07, 0.02, np.abs(x)))[:, None], 0, 1), np.full(len(P), 0.62, F), np.zeros(len(P), F)

        wing.append(sweep("plume", [a, (a + b) / 2 + V(0.05, 0, 0), b], lambda t: (0.17 * (0.6 + 0.4 * np.sin(np.pi * t)) * np.sqrt(max(1 - max(0, (t - 0.75) / 0.25) ** 2, 0.004)), 0.03 * (1 - 0.6 * t) + 0.004), plume, "pawL", n=9, ring=8, up=(1, 0.1, 0.3), power=2.4))
    out += wing + mirrored(wing)
    # Feet, for steering.
    P = {b: V(*B[b + "L"][1]) for b in ("thigh", "shank", "heel", "sole")}
    skin = horn(FOOT, 0.8)
    leg = limb(P["thigh"], P["shank"], 0.42, 0.24).on("thighL").join(limb(P["shank"], P["heel"], 0.2, 0.13).on("shankL"), 0.08).join(limb(P["heel"], P["sole"], 0.13, 0.11).on("heelL"), 0.06)
    toes = [(-0.42, 0.85), (0.0, 1.15), (0.46, 0.85)]
    c = P["sole"] + V(0, 0.0, 0.0)
    pad = slab([(-0.14, -0.2), (0.14, -0.2), (0.24, 0.05), (0.46, 0.85), (0.22, 0.86), (0, 1.15), (-0.2, 0.86), (-0.42, 0.85), (-0.22, 0.05)], 0.07, 0.03).at(*c, r=(90, 0, 0))
    for x, z in toes:
        pad = pad.join(limb(c + V(0, 0.05, 0), c + V(x, 0.02, z - 0.04), 0.095, 0.07), 0.07)
    foot = leg.join(pad.on("soleL"), 0.08).cut(half((0, 1, 0), 0.03), 0.02)
    f = [sculpt("foot", foot, 0.036, 2200, skin, soft=0.12)]
    out += f + mirrored(f)
    return out + toad.seat(SEAT), B, 1.4


# --- Deadline Dynamics: there was going to be a toad -------------------------------------------------
def crate():
    """Grey, all of it. What it is going to be is written on it by the film itself (gags/finale.ts)."""
    X, Y, Z = 1.62, 3.04, 1.95  # half width, height, half length
    at = V(0, 0.02, -0.35)
    shape = box(2 * X, Y, 2 * Z, 0.05).at(at[0], at[1] + Y / 2, at[2])

    def paint(P, N):
        """The chequered grey of things that have not been painted yet."""
        q, a = P - at, np.abs(N)
        cell = np.floor((q + V(X, 0, Z)) / 0.27 + 1e-3)
        flat = np.argmax(a, 1)
        i, j = np.where(flat == 0, cell[:, 2], cell[:, 0]), np.where(flat == 1, cell[:, 2], cell[:, 1])
        c = mixc(np.broadcast_to(rgb(0x989BA3), P.shape), rgb(0x888B94), ((i + j) % 2).astype(F))
        gap = np.sort(np.stack([X - np.abs(q[:, 0]), np.minimum(q[:, 1], Y - q[:, 1]), Z - np.abs(q[:, 2])], 1), 1)[:, 1]
        c = mixc(c, rgb(0x555963), step(0.07, 0.055, gap))
        return np.clip(c, 0, 1), np.full(len(P), 0.7, F), np.zeros(len(P), F)

    stiff = lambda P: {"hips": np.ones(len(P), F)}
    s = toad.seat(SEAT)
    # A straight box carries its cushion as a box would: without give.
    for q in s:
        q.W = stiff(q.P)
    return [sculpt("crate", shape, 0.09, 1400, paint, weigh=stiff, dens=1)] + s, dict(toad.BONES), 1.0


MAKE = {"coil": coil, "duck": duck, "box": crate}
if __name__ == "__main__":
    name = sys.argv[1]
    parts, bones, reach = MAKE[name]()
    figure(name, parts, bones, int(sys.argv[2]) if len(sys.argv) > 2 else 2048, out=sys.argv[3] if len(sys.argv) > 3 else "public/stage", reach=reach)
