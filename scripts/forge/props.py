"""Loose objects for the escape: one small file, one node per object, no light maps."""

import sys

import numpy as np

import brush
import kit
from build import Set
from kit import lathe, sculpt, sweep
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, ring, tube


def begin(s, name):
    s.node = s.pivot(name, (0, 0, 0))


def spear(s, name="spear"):
    """Green bamboo cut to a point; the foot of the pole is at y = 0."""
    begin(s, name)
    r = 0.026
    prof = [(0, 0)]
    for k in range(6):
        y = k * 0.29
        prof += [(r * 0.98, y), (r * 0.94, y + 0.13), (r * 0.98, y + 0.262), (r * 1.13, y + 0.272), (r * 1.13, y + 0.284)]
    top = 6 * 0.29
    prof += [(r * 0.98, top), (r * 0.95, top + 0.06)]
    s.solid(lathe("pole", prof, None, "a", 10), "lacquer", 0x5F8A3C, vary=0.0)
    # The slanting cut: a hollow quill.
    n, m = 12, 7
    a = np.linspace(0, 2 * np.pi, n + 1)
    P = []
    for k in range(m):
        t = k / (m - 1)
        ang = np.pi * (1 - t) + 0.03
        for i in range(n):
            q = (i / (n - 1) * 2 - 1) * ang
            y = top + 0.06 + t * 0.24
            P.append((np.sin(q) * r * 0.95, y, np.cos(q) * r * 0.95))
    P = np.array(P, F)
    T = kit.tris(np.array([[k * n + i, k * n + i + 1, (k + 1) * n + i + 1, (k + 1) * n + i] for k in range(m - 1) for i in range(n - 1)]))
    N = kit.smooth_normals(P, T)
    if (N * (P * V(1, 0, 1))).sum() < 0:
        T, N = T[:, ::-1], -N
    s.solid(kit.Part("quill", P, T, N, {"a": np.ones(len(P), F)}, None), "lacquer", 0x86A84C, vary=0)
    s.solid(kit.Part("inner", P * V(0.86, 1, 0.86), T[:, ::-1], -N, {"a": np.ones(len(P), F)}, None), "lacquer", 0xF0E4B4, vary=0)


def hole(s, seed=3):
    """Boards burst upwards around a dark hole."""
    begin(s, "hole")
    r = np.random.default_rng(seed)
    s.solid(lathe("dark", [(0, 0.0022), (0.062, 0.0022)], None, "a", 12), "paper", 0x070405, vary=0)
    for i in range(9):
        a = i / 9 * 2 * np.pi + r.uniform(-0.25, 0.25)
        d = V(np.cos(a), 0, np.sin(a))
        L, w = r.uniform(0.05, 0.12), r.uniform(0.008, 0.018)
        lift = r.uniform(0.35, 1.1)
        p0 = d * 0.088
        p1 = p0 - d * L * np.cos(lift) + V(0, np.sin(lift) * L, 0)
        s.solid(sweep("shard", [p0 + V(0, -0.004, 0), (p0 + p1) / 2 + V(0, 0.012, 0), p1], lambda t, w=w: (w * (1 - t) ** 0.7 + 0.0008, 0.005 * (1 - t * 0.7)), None, "a", n=5, ring=4, up=(0, 1, 0)), "wood", 0xCB9A66, vary=0.2)


def pebble(s):
    begin(s, "stone")
    shp = ball(0.03, 0.021, 0.026).push(lambda P: 0.004 * (fbm(P, 45, 2) - 0.5) * 2, 0.01)
    s.solid(sculpt("stone", shp, 0.0045, 260, None, bone="a"), "stone", 0xD8D8D4)


def bomb(s):
    begin(s, "bomb")
    s.solid(sculpt("ball", ball(0.042), 0.006, 420, None, bone="a"), "cloth", 0x3A3044)
    for q in ((90, 0, 0), (90, 90, 0), (0, 0, 0)):
        s.solid(sweep("band", [V(np.cos(a), 0, np.sin(a)) * 0.0425 @ kit.sdf.euler(*q) for a in np.linspace(0, 2 * np.pi, 13)], lambda t: (0.0035, 0.0035), None, "a", n=26, ring=5, cap=False), "cloth", 0xB8382A)
    s.solid(sweep("fuse", [(0, 0.04, 0), (0.004, 0.062, 0), (0.018, 0.078, 0.004)], lambda t: (0.0028, 0.0028), None, "a", n=8, ring=5), "straw", 0xD8B06A)


def kunai(s):
    """Points along +Z, balanced at the origin."""
    begin(s, "kunai")
    P = V((0, 0, 0.13), (0.024, 0, 0.035), (0, 0.0085, 0.035), (-0.024, 0, 0.035), (0, -0.0085, 0.035), (0, 0, -0.005))
    T = np.array([(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)])
    Q = P[T.ravel()]
    n = np.cross(Q[1::3] - Q[0::3], Q[2::3] - Q[0::3])
    c = (Q[0::3] + Q[1::3] + Q[2::3]) / 3 - V(0, 0, 0.05)
    flip = (n * c).sum(1) < 0
    T2 = np.arange(len(Q)).reshape(-1, 3)
    T2[flip] = T2[flip][:, ::-1]
    n[flip] *= -1
    N = np.repeat(kit.norm(n), 3, 0)
    s.solid(kit.Part("blade", Q, T2, N, {"a": np.ones(len(Q), F)}, None, tag="b"), "gold", 0xAEB8CC, vary=0)
    s.solid(sweep("grip", [(0, 0, 0), (0, 0, -0.062)], lambda t: (0.0072, 0.0072), None, "a", n=4, ring=8), "cloth", 0xA83226)
    s.solid(sweep("ring", [(np.cos(a) * 0.014, 0, -0.076 + np.sin(a) * 0.014) for a in np.linspace(0, 2 * np.pi, 13)], lambda t: (0.0036, 0.0036), None, "a", n=20, ring=6, cap=False), "gold", 0x8C95AA)


def lantern(s):
    """Hand lantern hanging from y = 0 by its handle."""
    begin(s, "lantern")
    prof = [(0.05, -0.2)]
    for k in range(9):
        t = k / 8
        y = -0.2 - t * 0.2
        prof.append((0.052 + 0.05 * np.sin(np.pi * (0.08 + t * 0.84)) ** 0.7, y))
        if k < 8:
            prof.append((0.047 + 0.05 * np.sin(np.pi * (0.08 + (t + 0.06) * 0.84)) ** 0.7, y - 0.0125))
    prof.append((0.05, -0.4))
    s.solid(lathe("paper", prof, None, "a", 20), "lamp", 0xFFE9C6, vary=0)
    for y0 in (-0.2, -0.418):
        s.solid(lathe("cap", [(0, y0), (0.054, y0), (0.054, y0 + 0.018), (0, y0 + 0.018)], None, "a", 20), "lacquer", 0x1A1416, vary=0)
    s.solid(sweep("bail", [(0.052, -0.19, 0), (0.05, -0.1, 0), (0, -0.075, 0), (-0.05, -0.1, 0), (-0.052, -0.19, 0)], lambda t: (0.0035, 0.0035), None, "a", n=16, ring=5), "iron")
    s.solid(sweep("stick", [(0, -0.08, 0), (0, 0.02, 0)], lambda t: (0.008, 0.008), None, "a", n=3, ring=8), "wood", 0x3A241C)


def keys(s):
    """A ring of iron keys, hanging from the origin."""
    begin(s, "keys")
    R = 0.034
    s.solid(sweep("ring", [(np.cos(a) * R, -R + np.sin(a) * R, 0) for a in np.linspace(0, 2 * np.pi, 17)], lambda t: (0.0042, 0.0042), None, "a", n=26, ring=6, cap=False), "gold", 0xC79A4E)
    for ang, L in ((-0.32, 0.105), (0.05, 0.12), (0.4, 0.095)):
        d = V(np.sin(ang), -np.cos(ang), 0)
        o = V(0, -2 * R, 0) + d * 0.002 + V(0, 0, ang * 0.02)
        x = V(-d[1], d[0], 0)
        s.solid(sweep("bow", [o + d * 0.014 + x * np.cos(a) * 0.013 + d * np.sin(a) * 0.013 for a in np.linspace(0, 2 * np.pi, 13)], lambda t: (0.0032, 0.0032), None, "a", n=18, ring=5, cap=False), "gold", 0x9A8A78)
        s.solid(sweep("stem", [o + d * 0.027, o + d * L], lambda t: (0.0036, 0.0036), None, "a", n=3, ring=6), "gold", 0x9A8A78)
        for k in (0.0, 0.017):
            s.solid(sweep("bit", [o + d * (L - 0.004 - k), o + d * (L - 0.004 - k) + x * 0.02], lambda t: (0.0045, 0.0028), None, "a", n=2, ring=4), "gold", 0x9A8A78)


def grapple(s):
    """Three-pronged hook; the rope leaves upwards from the origin."""
    begin(s, "grapple")
    s.solid(sweep("shank", [(0, 0.0, 0), (0, -0.1, 0)], lambda t: (0.008 + 0.003 * t, 0.008 + 0.003 * t), None, "a", n=4, ring=8), "gold", 0x8C95AA)
    s.solid(sweep("eye", [(np.cos(a) * 0.014, 0.012 + np.sin(a) * 0.014, 0) for a in np.linspace(0, 2 * np.pi, 13)], lambda t: (0.004, 0.004), None, "a", n=18, ring=6, cap=False), "gold", 0x8C95AA)
    for k in range(3):
        a = k * 2 * np.pi / 3
        d = V(np.cos(a), 0, np.sin(a))
        s.solid(sweep("prong", [V(0, -0.095, 0), V(0, -0.125, 0) + d * 0.02, V(0, -0.115, 0) + d * 0.062, V(0, -0.055, 0) + d * 0.075], lambda t: (0.0075 * (1 - t) ** 0.55 + 0.0006, 0.0075 * (1 - t) ** 0.55 + 0.0006), None, "a", n=12, ring=7), "gold", 0x8C95AA)


def padlock(s):
    begin(s, "padlock")
    s.solid(sculpt("body", box(0.15, 0.075, 0.05, 0.014).join(limb((-0.06, 0, 0), (0.06, 0, 0), 0.041), 0.006), 0.008, 700, None, bone="a"), "iron", 0xFFFFFF)
    for x in (-0.055, 0.0, 0.055):
        s.box((x - 0.006, -0.042, -0.031), (x + 0.006, 0.042, 0.031), "gold", 0xC79A4E, bevel=0.003)
    s.solid(sweep("bar", [(-0.055, 0.03, 0), (-0.055, 0.085, 0), (0.055, 0.085, 0), (0.055, 0.03, 0)], lambda t: (0.009, 0.009), None, "a", n=16, ring=8), "gold", 0x8C95AA)


def scroll(s):
    """Rolled scroll lying along X."""
    begin(s, "scroll")
    s.solid(lathe("roll", [(0, -0.07), (0.022, -0.07), (0.022, 0.07), (0, 0.07)], None, "a", 16, r=(0, 0, 90)), "cloth", 0x2F6B57)
    s.solid(lathe("rod", [(0, -0.088), (0.011, -0.088), (0.011, 0.088), (0, 0.088)], None, "a", 10, r=(0, 0, 90)), "lacquer", 0x7A1F22)
    s.solid(lathe("band", [(0.0232, -0.012), (0.0232, 0.012)], None, "a", 16, r=(0, 0, 90)), "gold", 0xD9A347)


def lever(s):
    """Pivot at the origin; the arm rests upwards and falls towards +X."""
    begin(s, "lever")
    s.solid(sweep("arm", [(0, -0.12, 0), (0, 0.62, 0)], lambda t: (0.032 - 0.008 * t, 0.026 - 0.006 * t), None, "a", n=5, ring=10, power=3), "wood", 0x7A4B30)
    s.solid(sculpt("knob", ball(0.068).at(0, 0.66, 0), 0.011, 420, None, bone="a"), "gold", 0xD9A347)
    s.solid(lathe("hub", [(0, -0.05), (0.075, -0.05), (0.085, -0.035), (0.085, 0.035), (0.075, 0.05), (0, 0.05)], None, "a", 20, r=(90, 0, 0)), "iron")


def tile(s):
    begin(s, "tile")
    s.solid(sweep("tile", [(0, 0, -0.11), (0, 0, 0.11)], lambda t: (0.07, 0.012), None, "a", n=3, ring=8, power=3), "clay", 0xB9C2D6)


def plank(s):
    """A board two metres long, broken at one end."""
    begin(s, "plank")
    s.box((-0.15, -0.045, -1.0), (0.15, 0.0, 1.0), "wood", 0x8A5C3C, "z", bevel=0.008)


def odachi(s):
    """The giant's sword: guard at the origin, point up +Y, edge towards +Z."""
    begin(s, "odachi")
    L = 1.78
    at = lambda y: (0, y, -0.13 * (y / L) ** 2)
    s.solid(sweep("blade", [at(y) for y in np.linspace(0, L, 7)], lambda t: (0.0095 * (1 - 0.3 * t) * min(1, (1 - t) / 0.05 + 0.05), 0.038 * (1 - 0.18 * t) * min(1, ((1 - t) / 0.055 + 0.02)) ** 0.6), None, "a", n=30, ring=8, up=(0, 0, 1), power=1.25), "gold", 0xD3DCEC, vary=0)
    s.solid(sweep("temper", [(0, y, at(y)[2] + 0.0265 * (1 - 0.18 * y / L)) for y in np.linspace(0.03, L * 0.95, 9)], lambda t: (0.0046, 0.0085 + 0.0022 * np.sin(t * 60)), None, "a", n=40, ring=6, up=(0, 0, 1)), "gold", 0xFFFFFF, vary=0)
    s.solid(lathe("collar", [(0.0, 0.075), (0.03, 0.075), (0.034, 0.0), (0, 0)], None, "a", 12), "gold", 0xE2A63A, vary=0)
    s.solid(lathe("tsuba", [(0, 0.004), (0.082, 0.004), (0.09, -0.004), (0.09, -0.016), (0.082, -0.024), (0, -0.024)], None, "a", 8), "gold", 0x5A5148, vary=0)
    s.solid(sweep("grip", [(0, -0.02, 0), (0, -0.35, 0.006), (0, -0.66, 0.03)], lambda t: (0.031, 0.025), None, "a", n=8, ring=10, up=(0, 0, 1), power=2.6), "cloth", 0x7A1620, vary=0)
    for k in range(17):
        y = -0.05 - k * 0.036
        for sg in (1, -1):
            z = 0.03 * (y / 0.66) ** 2
            s.solid(sweep("wrap", [(0.027, y - 0.016 * sg, z), (0.0, y, z + 0.0325 * 1), (-0.027, y + 0.016 * sg, z)], lambda t: (0.007, 0.003), None, "a", n=5, ring=4, up=(0, 0, 1)), "cloth", 0x1C1820, vary=0)
    s.solid(lathe("pommel", [(0, -0.72), (0.026, -0.715), (0.036, -0.69), (0.036, -0.645), (0, -0.645)], None, "a", 12, (0, 0, 0.028)), "gold", 0xE2A63A, vary=0)


def staff(s):
    """A watchman's pole, held at the origin."""
    begin(s, "staff")
    s.solid(sweep("pole", [(0, -0.95, 0), (0, 0.95, 0)], lambda t: (0.021, 0.021), None, "a", n=4, ring=10), "wood", 0xA9774E, vary=0)
    for y in (-0.93, 0.88):
        s.solid(lathe("cap", [(0.024, y), (0.026, y + 0.05)], None, "a", 12), "iron")


def dango(s):
    """Three on a stick, the classic colours."""
    begin(s, "dango")
    s.solid(sweep("stick", [(0, -0.1, 0), (0, 0.16, 0)], lambda t: (0.0042, 0.0042), None, "a", n=3, ring=6), "wood", 0xD9B585, vary=0)
    for k, c in enumerate((0x8FC04A, 0xFFFDF4, 0xFF8DA6)):
        s.solid(sculpt("ball", ball(0.034, 0.0315, 0.034).at(0, -0.012 + k * 0.057, 0), 0.0052, 420, None, bone="a"), "paper", c, vary=0)


def pine(s, seed=4):
    """A red pine seven metres tall, leaning as if it had heard something."""
    begin(s, "pine")
    r = np.random.default_rng(seed)
    way = [V(0, -0.5, 0), V(0.22, 1.4, 0.1), V(-0.2, 3.0, -0.12), V(0.3, 4.7, 0.1), V(0.05, 6.3, 0)]
    at = lambda y: V(np.interp(y, [w[1] for w in way], [w[0] for w in way]), y, np.interp(y, [w[1] for w in way], [w[2] for w in way]))
    s.solid(sweep("trunk", way, lambda t: (0.27 * (1 - 0.72 * t),) * 2, None, "a", n=11, ring=8), "wood", 0x8A5440, vary=0.06)
    pads = [(2.5, 2.15, 0.4), (3.3, 2.35, 2.7), (4.0, 1.95, 4.9), (4.7, 1.8, 1.4), (5.4, 1.55, 3.6), (6.0, 1.3, 0.2), (6.6, 1.15, 2.0)]
    top, under = kit.rgb(0x5C8A54), kit.rgb(0x22382A)

    def paint(Q, N):
        return kit.mixc(np.broadcast_to(under, Q.shape), top, np.clip(N[:, 1] * 0.75 + 0.45, 0, 1))

    for i, (y, w, a) in enumerate(pads):
        out = V(np.cos(a), 0, np.sin(a)) * w * (0.42 if i < 6 else 0.05)
        c = at(min(y, 6.3)) + out + V(0, 0.1, 0) + V(0, y - min(y, 6.3), 0)
        pad = ball(w * 0.72, w * 0.27, w * 0.68).at(*c).push(lambda P, i=i, w=w: 0.16 * np.abs(np.sin(P[:, 0] * 4.2 / w + i) * np.sin(P[:, 2] * 4.6 / w)) + 0.2 * (fbm(P, 1.3, i) - 0.5), 0.3).cut(half((0, -1, 0), -(c[1] - w * 0.12)), 0.08)
        s.solid(sculpt("pad", pad, 0.17, 190, None, bone="a"), "straw", 0xFFFFFF, vary=0.05, paint=paint)
        if i < 6:
            s.solid(sweep("limb", [at(y - 0.45), (at(y - 0.2) + c) / 2, c], lambda t: (0.075 * (1 - 0.5 * t),) * 2, None, "a", n=4, ring=5), "wood", 0x7A4A38, vary=0)


def blade(name, pts, wide, side):
    """A flat ribbon along pts; wide(t) is its half width along `side`."""
    P, n = np.asarray(pts, F), len(pts)
    side = kit.norm(np.asarray(side, F))
    w = np.array([wide(i / (n - 1)) for i in range(n)], F)[:, None]
    Q = np.empty((2 * n, 3), F)
    Q[0::2], Q[1::2] = P - side * w, P + side * w
    T = np.array([t for i in range(n - 1) for t in ((2 * i, 2 * i + 1, 2 * i + 2), (2 * i + 1, 2 * i + 3, 2 * i + 2))])
    d = np.gradient(P, axis=0)
    # Lit as if it were part of a mound, so a whole field shines together.
    N = kit.norm(np.repeat(np.cross(np.broadcast_to(side, d.shape), d), 2, 0) * 0.35 + V(0, 0.9, 0))
    return kit.Part(name, Q, T, N, {"a": np.ones(2 * n, F)}, None)


def susuki(s, seed=11):
    """Pampas grass: arching blades and a few silver plumes. Its roots are at y = 0."""
    begin(s, "susuki")
    r = np.random.default_rng(seed)
    for i in range(13):
        a = i / 13 * 6.283 + r.uniform(-0.3, 0.3)
        d, L, k = V(np.cos(a), 0, np.sin(a)), r.uniform(0.75, 1.25), r.uniform(0.35, 0.75)
        t = np.linspace(0, 1, 5)[:, None]
        pts = d * 0.05 + V(0, 1, 0) * L * (t - 0.42 * k * t**2.4) + d * L * k * t**1.8
        s.solid(blade("leaf", pts, lambda t: 0.017 * (1 - t) ** 0.7 + 0.001, (-d[2], 0, d[0])), "straw", 0x8A9252 if i % 3 else 0xB0A468, vary=0.1)
    for i in range(5):
        a = r.uniform(0, 6.283)
        d, L = V(np.cos(a), 0, np.sin(a)), r.uniform(1.25, 1.6)
        t = np.linspace(0, 1, 4)[:, None]
        stem = d * 0.03 + V(0, 1, 0) * L * t + d * L * 0.2 * t**2
        e = V(-d[2], 0, d[0])
        s.solid(blade("stem", stem, lambda t: 0.007, e), "straw", 0xB8A86C, vary=0.05)
        for j in range(7):
            q = (j - 3) / 3
            u = np.linspace(0, 1, 4)[:, None]
            l = r.uniform(0.26, 0.38) * (1 - 0.18 * abs(q))
            hair = stem[-1] + V(0, 1, 0) * l * (u - 0.75 * u**2) + (d * (0.75 - 0.3 * abs(q)) + e * q * 0.5) * l * u**1.25
            s.solid(blade("plume", hair, lambda t: 0.016 * np.sin(np.pi * min(1, 0.18 + 0.82 * t)) ** 0.8 + 0.002, e if j % 2 else kit.norm(e + V(0, 0.8, 0))), "straw", 0xF6ECD6, vary=0.04)


if __name__ == "__main__":
    s = Set("props", 9)
    for f in (spear, hole, pebble, bomb, kunai, lantern, keys, grapple, padlock, scroll, lever, tile, plank, odachi, staff, dango, pine, susuki):
        f(s)
        print(f.__name__, sum(len(p.T) for p in s.p if p.node == s.node), "tris")
    s.save(sys.argv[1] if len(sys.argv) > 1 else "public/stage")
