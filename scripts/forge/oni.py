"""The master of the house: a giant behind a demon's mask."""

import numpy as np

import brush
import kit
import ninja
import sdf
from kit import bezier, figure, lathe, mixc, rgb, sculpt, sweep
from ninja import mirrored
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, norm, ring, step, tube

BLACK, CORD, GOLDC, MASK, MANE = 0x1B1A24, 0x9E1F28, 0xE2A63A, 0xA3201F, 0xEDE6DC

# Arms and legs are the hero's, grown to a giant's measure.
AX = ninja.arm
MA = np.eye(3, dtype=F) * 2.75 + (2.42 - 2.75) * np.outer(AX, AX).astype(F)
DA = V(0.375, 1.42, -0.01) - MA @ ninja.S
ML = np.diag(V(1.95, 2.05, 2.05)).astype(F)
DL = V(0.012, 0, 0)

BONES = {
    "root": (None, (0, 0, 0)),
    "hips": ("root", (0, 0.86, 0)),
    "spine": ("hips", (0, 1.0, 0)),
    "chest": ("spine", (0, 1.2, 0)),
    "neck": ("chest", (0, 1.52, 0.03)),
    "head": ("neck", (0, 1.62, 0.05)),
    "jaw": ("head", (0, 1.8, 0.1)),
    "maneC": ("head", (0, 2.05, -0.22)),
    "maneC2": ("maneC", (0, 1.72, -0.42)),
    "maneL": ("head", (0.24, 2.05, -0.12)),
    "maneR": ("head", (-0.24, 2.05, -0.12)),
}
for b, (par, p) in ninja.BONES.items():
    k = b[:-1]
    if b[-1] in "LR" and k in {"arm", "fore", "hand", "fa", "fb", "ga", "gb", "th", "leg", "shin", "foot", "toe"}:
        m = V(1 if b[-1] == "L" else -1, 1, 1)
        q = V(*p) * m
        q = MA @ q + DA if k not in {"leg", "shin", "foot", "toe"} else ML @ q + DL
        BONES[b] = (par, tuple(q * m))
for side, m in (("L", 1), ("R", -1)):
    BONES["sode" + side] = ("arm" + side, (0.44 * m, 1.62, -0.01))


def grown(parts, M, d):
    """Apply P -> M P + d to finished parts; paint keeps working in the old measure."""
    I = np.linalg.inv(M).astype(F)
    k = float(np.linalg.svd(M)[1].min())
    for p in parts:
        p.P, p.N = (p.P @ M.T + d).astype(F), norm(p.N @ I).astype(F)
        back = lambda P: ((P - d) @ I.T).astype(F)
        pf, rf, sf = p.paint, p.relief, p.shape
        p.paint = lambda P, N, pf=pf: pf(back(P), norm(N @ M).astype(F))
        if rf is not None:
            p.relief = lambda P, N, rf=rf: rf(back(P), norm(N @ M).astype(F))
        if sf is not None:
            c = np.array([[a, b, e] for a in (sf.lo[0], sf.hi[0]) for b in (sf.lo[1], sf.hi[1]) for e in (sf.lo[2], sf.hi[2])], F) @ M.T + d
            p.shape = sdf.Shape(lambda P, f=sf.f: f(back(P)) * F(k), c.min(0), c.max(0))
    return parts


# --- Mask -----------------------------------------------------------------------
YC = lambda x: 1.742 + 1.35 * x * x
HM = lambda x: 0.072 * np.sqrt(np.clip(1 - (np.abs(x) / 0.215) ** 2.4, 0, 1))


def mask_base():
    s = ball(0.325, 0.37, 0.3).at(0, 1.94, 0.08)
    s = s.join(ball(0.15, 0.095, 0.12).at(0, 1.625, 0.225), 0.1)
    s = s.join(ball(0.1, 0.082, 0.09).at(0.21, 1.865, 0.27).mirror(), 0.06)
    s = s.join(limb((0.034, 1.996, 0.405), (0.235, 2.108, 0.3), 0.044, 0.058).mirror(), 0.035)
    s = s.join(ball(0.08).at(0.155, 2.215, 0.2).mirror(), 0.06)
    s = s.cut(ball(0.088, 0.056, 0.1).at(0.128, 1.965, 0.4, r=(0, 15, 16)).mirror(), 0.028)
    nose = limb((0, 1.995, 0.365), (0, 1.888, 0.455), 0.034, 0.047).join(ball(0.038, 0.031, 0.04).at(0.05, 1.874, 0.42).mirror(), 0.02)
    s = s.join(nose, 0.03)
    return s.cut(ball(0.014, 0.012, 0.02).at(0.034, 1.852, 0.456).mirror(), 0.008)


def mask_parts():
    B = mask_base()

    def rage(P):
        """Folds that run from the nose round the mouth, and across the brow."""
        x, y = np.abs(P[:, 0]), P[:, 1]
        r = np.hypot(x * 0.92, (y - 1.76) * 1.05)
        front = step(0.1, 0.22, P[:, 2])
        cheek = np.sin(r * 118 - 1.2) * step(0.2, 0.235, r) * step(0.36, 0.3, r) * step(1.98, 1.92, y) * step(0.05, 0.1, x)
        brow = np.sin((y + 0.55 * x * x) * 150) * step(2.12, 2.15, y - 0.35 * x) * step(2.3, 2.24, y)
        glab = np.sin(x * 190 + 0.5) * step(0.05, 0.02, x) * step(1.98, 2.0, y) * step(2.12, 2.06, y)
        return front * (0.0085 * cheek + 0.0065 * brow + 0.006 * glab)

    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    lx = 0.212 * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.85
    ly = YC(lx) + np.sign(np.sin(a)) * HM(lx) * np.abs(np.sin(a)) ** 0.2
    L = np.stack([lx, ly, np.full(48, 0.7)], 1).astype(F)
    for _ in range(60):
        L[:, 2] -= B.f(L) * 0.9
    lips = tube(L - V(0, 0, 0.006), 0.0225, True)
    mouth = sdf.Shape(lambda P: np.maximum(np.abs(P[:, 1] - YC(P[:, 0])) - HM(P[:, 0]), np.maximum(0.17 - P[:, 2], np.abs(P[:, 0]) - 0.212)) * 0.8, (-0.22, 1.6, 0.16), (0.22, 1.9, 0.7))
    whole = lambda b: b.join(lips, 0.014).cut(mouth, 0.012)
    plain, fine = whole(B), whole(B.push(rage))
    lac = brush.lacquer(MASK, fine, 0.26)

    def paint(P, N):
        c, r, m = lac(P, N)
        x, y = np.abs(P[:, 0]), P[:, 1]
        t = fbm(P, 11, 6)
        _, cav = brush.worn(fine, P, N, 0.012)
        c = mixc(c, rgb(0x2A070C), np.clip(cav * 0.9, 0, 0.85))
        lip = step(0.012, 0.0, lips.f(P)) * step(-0.03, -0.004, np.abs(y - YC(P[:, 0])) - HM(P[:, 0]))
        c = mixc(c, rgb(0x3D0A12), lip * 0.55)
        socket = np.hypot((x - 0.13) / 1.15, (y - 1.968) / 0.82) + 0.04 * (fbm(P, 20, 8) - 0.5)
        c = mixc(c, rgb(0x14060A), step(0.112, 0.078, socket) * (P[:, 2] > 0.2) * 0.92)
        hollow = step(-0.008, -0.02, B.f(P)) * step(0.02, 0.0, mouth.f(P))
        c = mixc(c, rgb(0x0D0306), hollow)
        # Gold brows, brushed upwards.
        q = (y - 1.996) - (x - 0.034) * 0.56 - 0.05
        hair = step(0.022, 0.008, np.abs(q)) * step(0.02, 0.05, x) * step(0.27, 0.235, x) * step(0.35, 0.6, np.sin((x * 1.6 - y) * 210) * 0.5 + 0.5) * (P[:, 2] > 0.2)
        c = mixc(c, rgb(0xE8B04A), hair * 0.95)
        chip = step(0.71, 0.78, t) * step(0.5, 0.9, N[:, 2] * 0 + 1) * 0.6
        c = mixc(c, rgb(0x6B1A1A), chip * 0.6)
        return c, np.clip(r + 0.3 * cav + 0.12 * chip - 0.05 * hair, 0.15, 1), m + 0.8 * hair

    def weigh(P):
        j = step(1.775, 1.705, P[:, 1] - 0.9 * P[:, 0] ** 2) * step(0.02, 0.2, P[:, 2])
        return {"head": 1 - j, "jaw": j}

    out = [sculpt("mask", plain, 0.0095, 5200, paint, fine=fine, weigh=weigh, dens=1.7)]
    iv = lambda P, N: (mixc(np.broadcast_to(rgb(0xF0B848), P.shape), rgb(0x6B3A12), step(0.45, 0.2, N[:, 2]) * 0.5), np.full(len(P), 0.28, F), np.full(len(P), 0.9, F))

    def on(x, y):
        q = V(x, y, 0.8)
        for _ in range(60):
            q[2] -= float(B.f(q[None])[0]) * 0.9
        return float(q[2])

    # Gold teeth, top and bottom, and four tusks.
    for row, bone in ((1, "head"), (-1, "jaw")):
        n = 7 if row > 0 else 6
        tt = None
        for x in np.linspace(-0.112, 0.112, n):
            y = float(YC(x) + row * (HM(np.array([x]))[0] - 0.008))
            t = box(0.034, 0.046, 0.03, 0.0085).at(x, y, on(x, y) - 0.036, r=(0, np.degrees(np.arctan(x * 2.2)), 0))
            tt = t if tt is None else tt.join(t, 0.002)
        out.append(sculpt(f"teeth{row}", tt, 0.0072, 700, iv, bone=bone))
    for x, y0, y1, bone, lean in ((0.15, 1.835, 1.69, "head", 0.012), (0.122, 1.69, 1.845, "jaw", 0.014)):
        z0, z1 = on(x, y0) - 0.02, on(x + lean, y1) + 0.02
        f = [sweep("tusk", [(x, y0, z0), (x + lean * 0.3, (y0 + y1) / 2, max(z0, z1) + 0.012), (x + lean, y1, z1)], lambda t: (0.0225 * (1 - t) ** 0.7 + 0.0015, 0.019 * (1 - t) ** 0.7 + 0.0015), iv, bone, n=9, ring=9, up=(0, 0, 1))]
        f += [q for q in mirrored(f)]
        for q in f:
            q.twin = None
        out += f

    def eye(P, N):
        c = V(0.13, 1.968, 0.322)
        q = P * V(1, 1, 1)
        q[:, 0] = np.abs(q[:, 0])
        d = norm(q - c)
        a = np.arccos(np.clip(d @ norm(V(-0.1, 0.0, 1)), -1, 1))
        col = mixc(np.broadcast_to(rgb(0xFFD24A), P.shape), rgb(0xC2560E), step(0.35, 0.85, a))
        col = mixc(col, rgb(0x0A0304), step(0.31, 0.27, a))
        return col, np.full(len(P), 0.2, F), np.zeros(len(P), F)

    out.append(sculpt("eyes", ball(0.062).at(0.13, 1.968, 0.322).mirror(), 0.0085, 620, eye, bone="head", tag="glow", dens=3.2))
    # Horns, ringed like a goat's.
    P0 = bezier([(0.14, 2.2, 0.2), (0.235, 2.37, 0.24), (0.285, 2.52, 0.18), (0.262, 2.69, 0.075)], 26)
    prof = lambda t: (0.052 * (1 - t) ** 0.75 + 0.002 + 0.0035 * np.sin(t * 95) * (1 - t),) * 2

    def horn(P, N):
        t = step(2.2, 2.69, P[:, 1])
        c = mixc(np.broadcast_to(rgb(0xE9D6A8), P.shape), rgb(0x3A2018), np.clip(t * 1.25 - 0.25, 0, 1) ** 1.4)
        c = c * (0.8 + 0.3 * noise(P, 26, 2))[:, None]
        return np.clip(c, 0, 1), np.full(len(P), 0.42, F), np.zeros(len(P), F)

    hs = [sweep("horn", P0, prof, horn, "head", n=26, ring=12)]
    out += hs + mirrored(hs)
    es = [sweep("ear", [(0.3, 1.92, 0.12), (0.4, 1.95, 0.08), (0.49, 2.03, 0.0)], lambda t: (0.05 * np.sin(np.pi * min(0.2 + t * 0.8, 1)) + 0.002, 0.018 * (1 - t) + 0.003), brush.lacquer(MASK, None, 0.3), "head", n=9, ring=10, up=(0, 0.2, 1))]
    return out + es + mirrored(es)


# --- White mane --------------------------------------------------------------------
def mane():
    r = np.random.default_rng(5)
    hair = lambda f: lambda P, N: (np.clip(np.broadcast_to(rgb(MANE), P.shape) * (0.8 + 0.2 * (0.5 + 0.5 * np.sin(f(P))))[:, None] * V(0.98, 0.98, 1.03), 0, 1), np.full(len(P), 0.62, F), np.zeros(len(P), F))
    cap = ball(0.37, 0.355, 0.33).at(0, 1.98, -0.03).cut(half((0, 0, -1), -0.2), 0.02).push(lambda P: 0.008 * np.sin(np.arctan2(P[:, 0], P[:, 1] - 1.95) * 26), 0.01)
    out = [sculpt("cap", cap, 0.014, 900, hair(lambda P: np.arctan2(P[:, 0], P[:, 1] - 1.95) * 52), bone="head", hide=[mask_base().grow(-0.03)])]
    C = V(0, 1.98, -0.02)

    def lock(a, y0, out_, drop, w, back=0.0, n=12):
        d = V(np.sin(a), 0, -np.cos(a))
        k = np.sqrt(max(1 - ((y0 - 1.98) / 0.37) ** 2, 0.05))
        p0 = V(0, y0, -0.02) + d * V(0.36, 0, 0.33) * k * 0.92
        o = d * out_
        p1 = p0 + o * 0.62 + V(0, 0.035, 0)
        p2 = p0 + o * 1.05 + V(0, -drop * 0.42, -back * 0.5)
        p3 = p0 + o * (0.75 + 0.6 * r.random()) + V(0, -drop, -back) + V(*(r.random(3) - 0.5)) * 0.12
        roll = (r.random() - 0.5) * 26
        ph = r.random() * 9

        def bend(P):
            t = step(0.04, 0.55, np.sqrt(((P - p0) ** 2).sum(1))) * 0.9
            if a > 0.75:
                return {"head": 1 - t, "maneL": t}
            if a < -0.75:
                return {"head": 1 - t, "maneR": t}
            t2 = step(1.85, 1.55, P[:, 1])
            return {"head": 1 - t, "maneC": t * (1 - t2), "maneC2": t * t2}

        sd = norm(np.cross(d, V(0, 1, 0)))
        return sweep("lock", [p0, p1, p2, p3], lambda t: (w * (0.72 + 0.42 * np.sin(np.pi * min(t * 1.25, 1))) * (1 - t) ** 0.55 + 0.002, w * 0.36 * (1 - t) ** 0.6 + 0.002), hair(lambda P: (P @ sd) * 330 + 2.2 * np.sin((P @ sd) * 90) + ph), bend, n=n, ring=8, up=tuple(d + V(0, 0.4, 0)), roll=roll, power=2.2)

    for y0, n, spread, o, dr, w in ((2.29, 8, 1.75, 0.2, 0.46, 0.135), (2.2, 9, 1.85, 0.19, 0.62, 0.135), (2.04, 9, 1.8, 0.16, 0.78, 0.14), (1.86, 8, 1.5, 0.12, 0.66, 0.135)):
        for i in range(n):
            a = (i / (n - 1) * 2 - 1) * spread + (r.random() - 0.5) * 0.14
            out.append(lock(a, y0, o * (0.85 + 0.35 * r.random()), dr * (0.8 + 0.4 * r.random()), w * (0.85 + 0.3 * r.random()), 0.05))
    # A crest of spikes standing between the horns, and a ragged fringe.
    for i, x in enumerate(np.linspace(-0.12, 0.12, 5)):
        p0 = V(x, 2.28 - abs(x) * 0.3, 0.12)
        out.append(sweep("spike", [p0, p0 + V(x * 0.5, 0.13, 0.05), p0 + V(x * 1.3, 0.2 + 0.05 * r.random(), -0.02), p0 + V(x * 2.2, 0.24 + 0.06 * r.random(), -0.16)], lambda t: (0.055 * (1 - t) ** 0.7 + 0.002, 0.03 * (1 - t) ** 0.7 + 0.002), hair(lambda P: P[:, 0] * 260), "head", n=9, ring=8, up=(0, 0, 1)))
    for i, x in enumerate(np.linspace(-0.26, 0.26, 7)):
        if abs(x) < 0.03:
            continue
        p0 = V(x * 0.7, 2.29 - 0.5 * x * x, 0.16)
        out.append(sweep("fringe", [p0, p0 + V(x * 0.35, 0.03, 0.11), p0 + V(x * 0.8, -0.1, 0.13)], lambda t: (0.036 * (1 - t) ** 0.6 + 0.002, 0.017 * (1 - t) ** 0.6 + 0.002), hair(lambda P: P[:, 0] * 260), "head", n=7, ring=8, up=(0, 0.3, 1)))
    return out


# --- Armour -------------------------------------------------------------------------
def torso():
    s = ball(0.325, 0.27, 0.27).at(0, 1.02, 0.02).on("spine")
    s = s.join(ball(0.37, 0.27, 0.29).at(0, 1.29, -0.02).on("chest"), 0.12)
    s = s.join(ball(0.3, 0.18, 0.26).at(0, 0.84, 0).on("hips"), 0.08)
    return s.join(limb((0.12, 1.43, -0.02), (0.35, 1.415, -0.01), 0.13, 0.135).mirror().on("chest"), 0.08)


def laced(top, pitch, along, cord=0.026, first=0.0):
    """Rows of lacquered plates tied with silk: (relief, paint)."""
    row = lambda P: ((top - P[:, 1]) / pitch) % 1

    def cords(P):
        return np.abs(((along(P) / cord) % 1) - 0.5) * 2  # 0 on a cord's axis

    def lift(P):
        t = row(P)
        return 0.016 * t + 0.0042 * (1 - cords(P) ** 2) * step(0.2, 0.3, t)

    def paint(P, N, col, r, m):
        t, k = row(P), cords(P)
        silk = step(0.2, 0.27, t)
        c = mixc(rgb(CORD) * (0.75 + 0.45 * (1 - k))[:, None], rgb(0x2B0810), step(0.8, 1.0, k))
        c = c * (0.9 + 0.2 * np.sin(P[:, 1] * 700 + along(P) * 260))[:, None]
        n = np.floor((top - P[:, 1]) / pitch)
        c = mixc(c, rgb(0xE9DDC2) * (0.8 + 0.3 * (1 - k))[:, None], (np.abs(n - 1) < 0.5) * 0.95)
        col = mixc(col, c, silk)
        gold = step(0.06, 0.03, np.abs(t - 0.11))
        col = mixc(col, rgb(GOLDC), gold * (1 - silk))
        return np.clip(col, 0, 1), r * (1 - silk) + 0.72 * silk, np.maximum(m * (1 - silk), gold * (1 - silk))

    return lift, paint


def crest3d(at, k, R=None):
    """The house mark in metal: a cogwheel cradling a crescent."""
    s = ring(0.085, 0.0125).at(r=(90, 0, 0))
    for i in range(10):
        a = i / 10 * 2 * np.pi
        s = s.join(box(0.026, 0.026, 0.022, 0.005).at(0.104 * np.cos(a), 0.104 * np.sin(a), 0, r=(0, 0, np.degrees(a))), 0.004)
    moon = ball(0.06, 0.06, 0.03).cut(ball(0.054, 0.054, 0.06).at(0.02, 0.018, 0.0), 0.004)
    s = s.join(moon, 0.001).at(*at, r=R, k=k)
    return sculpt("crest", s, 0.0068, 1300, brush.gold(s, 0.28), bone="chest", dens=1.3)


def body_parts():
    out = []
    T = torso()
    under = brush.cloth(0x2A2030, T, dark=0x0E0A12, light=0x54415A)
    out.append(sculpt("torso", T, 0.016, 900, under, soft=0.1))
    neck = limb((0, 1.45, 0.02), (0, 1.75, 0.05), 0.15, 0.14)
    out.append(sculpt("neck", neck, 0.014, 300, brush.cloth(0x2A2030, neck), bone="neck"))
    along = lambda P: np.arctan2(P[:, 0], P[:, 2]) * 0.36
    lift, paint = laced(1.4, 0.092, along)
    hug = T.grow(0.026)
    zone = sdf.Shape(lambda P: np.maximum(np.maximum(P[:, 1] - 1.4 - 0.1 * step(0.12, 0.26, np.abs(P[:, 0])) * step(0.3, 0.26, np.abs(P[:, 0])), 0.85 - P[:, 1]), 0.31 - np.hypot(P[:, 1] - 1.47, P[:, 2] * 1.25) * step(0.2, 0.3, np.abs(P[:, 0])) - 0.31 * (1 - step(0.2, 0.3, np.abs(P[:, 0])))), (-0.6, 0.84, -0.5), (0.6, 1.52, 0.5))
    flat = hug.cut(half((0, 1, 0), 0.85), 0.006).keep(sdf.Shape(lambda P: P[:, 1] - 1.42, (-1, 0, -1), (1, 1.42, 1)), 0.008)
    # Room for the shoulders.
    flat = flat.cut(limb((0.33, 1.45, -0.01), (0.7, 1.4, -0.01), 0.165, 0.2).mirror(), 0.02)
    dou = flat.push(lift, 0.03)
    out.append(sculpt("dou", flat, 0.0125, 2600, brush.lacquer_with(BLACK, dou, paint), soft=0.1, fine=dou, hide=[T.grow(0.004)], dens=1.2))
    out.append(crest3d((0, 1.275, 0.31), 1.12, (-8, 0, 0)))
    # Shoulder straps, gorget.
    st = [sweep("strap", [(0.2, 1.4, 0.24), (0.225, 1.545, 0.12), (0.225, 1.56, -0.04), (0.2, 1.45, -0.24)], lambda t: (0.05, 0.014), brush.lacquer(BLACK, None, 0.3), "chest", n=14, ring=10, up=(0, 1, 0.3), power=4)]
    out += st + mirrored(st)
    gor = ring(0.215, 0.05, 0.2).squash(1, 1.1, 1).at(0, 1.515, 0.03, r=(10, 0, 0))
    out.append(sculpt("gorget", gor, 0.012, 700, brush.cloth(0x7C1720, gor, dark=0x2B0810, light=0xC23A3A, r=0.8), bone="chest"))
    # Skirt of seven laced tails.
    ang = lambda P: np.arctan2(P[:, 0], P[:, 2] * 1.08)
    L2, P2 = laced(0.85, 0.094, lambda P: ang(P) * 0.4)
    gap = lambda P: 0.014 - np.abs(((ang(P) / (2 * np.pi) * 7) % 1) - 0.5) * 2 * np.pi / 7 * 0.42 * 1.0

    def tails(lifted):
        def f(P):
            r = np.hypot(P[:, 0], P[:, 2] * 1.08)
            r0 = 0.372 + np.maximum(0.86 - P[:, 1], 0) * 0.4 + (L2(P) if lifted else 0)
            s = np.maximum(np.abs(r - r0) - 0.01, np.maximum(P[:, 1] - 0.86, 0.475 - P[:, 1]))
            return np.maximum(s, gap(P)) * 0.9
        return sdf.Shape(f, (-0.68, 0.45, -0.64), (0.68, 0.88, 0.64))

    def follow(P):
        t = step(0.84, 0.52, P[:, 1]) * 0.7
        l = step(-0.1, 0.1, P[:, 0])
        return {"hips": 1 - t, "legL": t * l, "legR": t * (1 - l)}

    out.append(sculpt("tassets", tails(False), 0.0105, 4200, brush.lacquer_with(BLACK, tails(True), P2), weigh=follow, fine=tails(True), dens=1.2))
    # A straw rope as thick as an arm.
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    rope = tube(np.stack([np.sin(a) * 0.372, 0.885 + 0.015 * np.cos(a), np.cos(a) * 0.335], 1), 0.05, True).push(lambda P: 0.011 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 26 + (P[:, 1] - 0.885) * 42), 0.02)
    rp = brush.cloth(0xE4D3A4, rope, dark=0x7A5A2C, light=0xFFF4D4, r=0.95)
    out.append(sculpt("rope", rope, 0.0125, 2000, rp, bone="hips", hide=[T.grow(0.0)]))
    for x, dy in ((0.05, 0.3), (0.13, 0.24)):
        out.append(sweep("ropeend", [(0.09, 0.87, 0.35), (x + 0.02, 0.8, 0.43), (x, 0.87 - dy, 0.47)], lambda t: (0.026 + 0.004 * np.sin(t * 40), 0.026 + 0.016 * step(0.82, 1.0, t)), rp, "hips", n=22, ring=10))
    kn = ball(0.07, 0.055, 0.05).at(0.09, 0.875, 0.355).push(lambda P: 0.009 * np.sin((P[:, 0] + P[:, 1]) * 110), 0.02)
    out.append(sculpt("ropeknot", kn, 0.0115, 420, rp, bone="hips"))
    return out + shields()


def shields():
    """Great shoulder shields, riding on the outside of the upper arm."""
    S1, H = MA @ ninja.S + DA, ninja.HAND
    top = 1.56

    def local(P):
        q = (P - S1) @ H
        ang = np.arctan2(q[:, 0], q[:, 2] + 0.03)
        return np.hypot(q[:, 0], q[:, 2] + 0.03), ang, q[:, 1] + 0.15

    flatp = lambda P: (lambda r, a, y: np.stack([a, top - y, r], 1).astype(F))(*local(P))
    L3, P3 = laced(top, 0.086, lambda Q: Q[:, 0] * 0.3)

    def shield(lifted):
        def f(P):
            r, a, y = local(P)
            r0 = 0.262 + y * 0.12 + (L3(flatp(P)) if lifted else 0)
            s = np.maximum(np.abs(r - r0) - 0.012, (np.abs(a) - 0.98) * 0.29)
            return np.maximum(s, np.maximum(-y, y - 0.52)) * 0.95
        return sdf.Shape(f, S1 - 0.5, S1 + V(0.75, 0.5, 0.5))

    pl = lambda P, N, *k: P3(flatp(P), N, *k)
    sd = [sculpt("sode", shield(False), 0.0108, 2200, brush.lacquer_with(BLACK, shield(True), pl), bone="sodeL", fine=shield(True), dens=1.2)]
    arc = [tuple(S1 + H @ V(0.264 * np.sin(t), -0.152, 0.264 * np.cos(t) - 0.03)) for t in np.linspace(-0.98, 0.98, 9)]
    caps = [sweep("cap", arc, lambda t: (0.02, 0.026), brush.gold(), "sodeL", n=14, ring=8, power=3)]
    return sd + caps + mirrored(sd + caps)


def lacquer_with(c, shape, extra):
    base = brush.lacquer(c, shape, 0.24)

    def paint(P, N):
        return extra(P, N, *base(P, N))

    return paint


brush.lacquer_with = lacquer_with


def limbs():
    ninja.INDIGO, ninja.TRIM, ninja.DEEP, ninja.WRAP, ninja.SKIN = 0x5C1420, 0xB98A3A, 0x231B2A, 0x2A2430, 0x7E6A66
    a = [p for p in ninja.arm_parts()]
    l = [p for p in ninja.leg_parts() if p.name != "tie"]
    grown(a, MA, DA)
    grown(l, ML, DL)
    # Lacquered greaves with a gold rim.
    K, A = ML @ ninja.KNEE + DL, ML @ ninja.ANK + DL
    s = limb(K + V(0, 0.02, 0.01), A + V(0, 0.05, 0.01), 0.158, 0.132)
    front = lambda P: 0.02 - (P[:, 2] - A[2]) - 0.02
    g = s.keep(sdf.Shape(lambda P: np.maximum(front(P), np.maximum(P[:, 1] - 0.47, 0.17 - P[:, 1])), (-0.1, 0.15, -0.1), (0.6, 0.5, 0.4)), 0.01).cut(s.grow(-0.022), 0.004)
    g = g.push(lambda P: 0.007 * step(0.016, 0.008, np.abs(np.abs(P[:, 0] - K[0]) - 0.05)), 0.01)

    def rim(P, N, col, r, m):
        e = np.maximum(step(0.45, 0.456, P[:, 1]), step(0.19, 0.184, P[:, 1]))
        return mixc(col, rgb(GOLDC), e), r, np.maximum(m, e)

    greave = sculpt("greave", g, 0.0115, 800, lacquer_with(BLACK, g, rim), bone="shinL")
    return a + mirrored(a) + l + [greave] + mirrored(l + [greave])


if __name__ == "__main__":
    import sys

    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    figure("oni", mask_parts() + mane() + body_parts() + limbs(), BONES, size, out=sys.argv[2] if len(sys.argv) > 2 else "public/stage", reach=0.5)
