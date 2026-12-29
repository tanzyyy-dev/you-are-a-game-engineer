"""The hero: a round-hooded shinobi, two heads tall."""

import numpy as np

import brush
import kit
import sdf
from kit import Part, bezier, figure, lathe, mixc, rgb, sculpt, sweep
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, norm, ring, slab, step, tube

INDIGO, DEEP, TRIM = 0x2A3566, 0x1C2344, 0x4C5B92
RED, GOLD, WRAP, SKIN = 0xC9252F, 0xDFA03A, 0xC9C0AC, 0xFFCFA9

S, E, W = V(0.142, 0.7, -0.005), V(0.252, 0.594, -0.008), V(0.352, 0.49, 0.012)
HIP, KNEE, ANK = V(0.088, 0.39, 0), V(0.098, 0.226, 0.012), V(0.1, 0.08, -0.008)
HS = 1.24  # hands are drawn large, as on any good puppet

arm = norm(W - E)
back = norm(np.cross(V(0, 0, 1), arm))  # away from the body: the back of the hand
HAND = np.stack([np.cross(arm, back), arm, back], 1)  # local X thumb, Y fingers, Z back


def h(x, y, z):
    return tuple(W + HAND @ (V(x, y, z) * HS))


BONES = {
    "root": (None, (0, 0, 0)),
    "hips": ("root", (0, 0.42, 0)),
    "spine": ("hips", (0, 0.5, 0)),
    "chest": ("spine", (0, 0.61, 0)),
    "neck": ("chest", (0, 0.79, -0.01)),
    "head": ("neck", (0, 0.86, -0.01)),
    "sword": ("chest", (-0.02, 0.62, -0.19)),
    "tailL": ("head", (0.035, 1.2, -0.43)),
    "tailL2": ("tailL", (0.11, 1.1, -0.5)),
    "tailR": ("head", (-0.035, 1.2, -0.43)),
    "tailR2": ("tailR", (-0.11, 1.1, -0.5)),
    "beltL": ("hips", (0.105, 0.46, 0.17)),
    "beltR": ("hips", (0.08, 0.46, 0.175)),
}
for side, m in (("L", 1), ("R", -1)):
    M = V(m, 1, 1)
    for b, par, p in (
        ("arm", "chest", S),
        ("fore", "arm" + side, E),
        ("hand", "fore" + side, W),
        ("fa", "hand" + side, h(0.012, 0.056, 0)),
        ("fb", "fa" + side, h(0.012, 0.084, -0.002)),
        ("ga", "hand" + side, h(-0.028, 0.054, 0)),
        ("gb", "ga" + side, h(-0.03, 0.078, -0.002)),
        ("th", "hand" + side, h(0.034, 0.014, -0.006)),
        ("leg", "hips", HIP),
        ("shin", "leg" + side, KNEE),
        ("foot", "shin" + side, ANK),
        ("toe", "foot" + side, (0.104, 0.03, 0.07)),
    ):
        BONES[b + side] = (par, tuple(V(*p) * M))


# --- Head ---------------------------------------------------------------------
def skull():
    s = ball(0.33, 0.316, 0.316).at(0, 1.15, 0)
    s = s.join(ball(0.2, 0.15, 0.17).at(0.088, 1.032, 0.115).mirror(0.05), 0.16)
    s = s.join(ball(0.09, 0.05, 0.07).at(0, 0.893, 0.19), 0.12)
    s = s.cut(ball(0.098, 0.12, 0.05).at(0.14, 1.122, 0.349, r=(0, 22, 0)).mirror(0.07), 0.08)
    s = s.join(ball(0.24, 0.03, 0.05).at(0, 1.268, 0.255), 0.07)
    return s.join(ball(0.0155, 0.0125, 0.017).at(0, 1.05, 0.329), 0.03)


CX, CY, AX, AY, POW = 0, 1.092, 0.288, 0.232, 2.35


def opening(P):
    a = np.abs(P[:, 0] - CX) / AX
    b = np.abs(P[:, 1] - CY) / np.where(P[:, 1] > CY, AY * 0.95, AY)
    return ((a**POW + b**POW + 1e-9) ** (1 / POW) - 1) * 0.23


OUT = ball(0.408, 0.39, 0.392).at(0, 1.17, -0.026)
OUT = OUT.join(ball(0.19, 0.1, 0.2).at(0, 1.485, -0.07), 0.2)
OUT = OUT.join(ball(0.2, 0.2, 0.13).at(0, 1.12, -0.31), 0.16)


def rim():
    a = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    x = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / POW) * AX
    s = np.sin(a)
    y = CY + np.sign(s) * np.abs(s) ** (2 / POW) * np.where(s > 0, AY * 0.95, AY)
    P = np.stack([x, y, np.full(56, 0.6)], 1).astype(F)
    for _ in range(60):  # slide along Z until it rests on the hood
        P[:, 2] -= OUT.f(P) * 0.9
    return P - OUT.grad(P) * 0.008


def folds(P):
    """Cloth pulled towards the knot at the back and gathered under the chin."""
    k = P - V(0, 1.2, -0.43)
    rho = np.sqrt((k * k).sum(1))
    phi = np.arctan2(k[:, 1], k[:, 0])
    w = noise(P, 5, 2) * 2.2
    a = np.sin(phi * 9 + w * 2.4) * np.exp(-((rho / 0.3) ** 2)) * step(0.02, 0.09, rho)
    c = P - V(0, 0.9, 0.18)
    r2 = np.sqrt((c * c).sum(1))
    th = np.arctan2(c[:, 0], -c[:, 2] + 0.2)
    b = np.sin(th * 13 + w * 2) * np.exp(-((r2 / 0.24) ** 2)) * step(0.05, 0.16, r2)
    l = np.sin((P[:, 1] * 1.0 + P[:, 2] * 0.55 + np.abs(P[:, 0]) * 0.25) * 34 + w * 5) * step(1.32, 1.05, P[:, 1]) * step(0.22, 0.36, np.abs(P[:, 0]))
    return 0.0085 * a + 0.007 * b + 0.0042 * l + 0.004 * (fbm(P, 6, 4) - 0.5)


def head_parts():
    face = skull().keep(OUT.grow(-0.012), 0.03)
    cut = sdf.Shape(lambda P: np.maximum(opening(P), 0.06 - P[:, 2]), (-0.29, 0.85, 0.06), (0.29, 1.32, 0.6))
    neck = drum(0.19, 0.2, 0.05, 0.13).at(0, 0.85, -0.02)
    wrapped = lambda s: s.cut(cut, 0.02).join(tube(rim(), 0.021, True), 0.012).join(neck, 0.1)
    plain, hood = wrapped(OUT.push(lambda P: folds(P) * 0.75)), wrapped(OUT.push(folds))
    # Shaded as a bare head: where it dips under the hood there is a crease nobody should see.
    bare, tint = skull(), brush.skin(SKIN, 0xEE6F5C, [((0.2, 1.02, 0.25), 0.08, 0.34), ((0, 1.05, 0.34), 0.022, 0.4)], r=0.55)
    skin = lambda P, N: tint(P, bare.grad(P))

    def stitch(P, N, col, r, m):
        # A pale running stitch just outside the hem of the opening.
        d = opening(P)
        a = np.arctan2(P[:, 1] - CY, P[:, 0])
        on = step(0.0042, 0.0022, np.abs(d - 0.05)) * step(0.2, 0.45, np.sin(a * 62)) * (P[:, 2] > 0.05)
        inner = step(0.012, -0.012, d) * (P[:, 2] > 0.05)
        col = mixc(col, rgb(TRIM), inner * 0.55)
        return mixc(col, rgb(0x8E9CCB), on * 0.8), r, m

    mask = sculpt("face", face, 0.0095, 2400, skin, bone="head", hide=[OUT.cut(cut.grow(0.035)).grow(-0.016)], tag="face", dens=1.3)
    mask.uv = mask.P[:, :2] * V(1, 1) + V(0.5, 0)  # seen from the front only: one clean sheet
    # Lit as a bare head as well.
    mask.N, mask.shape, mask.calm = bare.grad(mask.P), sdf.Shape(face.f, face.lo, face.hi), 16
    mask.shape.grad = bare.grad
    out = [
        mask,
        sculpt("hood", plain, 0.0085, 3200, brush.cloth(INDIGO, hood, extra=stitch), bone="head", fine=hood, hide=[face.grow(-0.02)]),
    ]
    # Forehead guard: cloth band, steel plate, gold diamond.
    lean = 0.16
    lift = lambda P: P[:, 1] - 1.354 - lean * (P[:, 2] - 0.36) - 0.02 * np.cos(P[:, 0] * 4) + 0.02
    strip = sdf.Shape(lambda P: np.abs(lift(P)) - 0.044, (-1, 1.15, -1), (1, 1.5, 1))
    ply = lambda P: 0.0032 * np.sin(lift(P) * 150 + noise(P, 6) * 4)
    band = OUT.push(lambda P: 0.013 + ply(P), 0.03).keep(strip, 0.012)
    out.append(sculpt("band", OUT.grow(0.013).keep(strip, 0.012), 0.0075, 1000, brush.cloth(TRIM, band), bone="head", hide=[OUT.grow(-0.006)], fine=band))
    plate = OUT.grow(0.024).keep(
        sdf.Shape(lambda P: np.maximum(np.abs(lift(P)) - 0.05, np.abs(P[:, 0]) - 0.185 + 0.5 * np.maximum(np.abs(lift(P)) - 0.025, 0)), (-0.2, 1.25, 0.05), (0.2, 1.45, 0.6)), 0.008
    )
    dia = lambda P: np.abs(P[:, 0]) / 0.044 + np.abs(lift(P)) / 0.044 - 1
    frame = lambda P: np.maximum(np.abs(lift(P)) - 0.039, np.abs(P[:, 0]) - 0.17)
    plate = plate.push(lambda P: 0.006 * step(-0.003, 0.004, frame(P)) + 0.012 * step(0.12, -0.12, dia(P)) * (P[:, 2] > 0), 0.02)
    for sx in (-0.147, 0.147):
        q = V(sx, 1.35 + 0.02 * np.cos(sx * 4) - 0.02, 0.34)
        for _ in range(8):
            q = V(q[0], 1.352 + lean * (q[2] - 0.36) + 0.02 * np.cos(q[0] * 4) - 0.02, q[2] - float(OUT.f(q[None])[0]) * 0.9)
        plate = plate.join(ball(0.011).at(*(q + V(0, 0, 0.022))), 0.004)

    def crest(P, N, col, r, m):
        g = np.maximum(step(0.1, -0.02, dia(P)), step(-0.004, 0.002, frame(P)))
        return mixc(col, rgb(0xF0B53F) * (0.9 + 0.2 * noise(P, 30)[:, None]), g), r - 0.08 * g, m

    out.append(sculpt("plate", plate, 0.0055, 1500, brush.steel(0x79839F, plate, 0.42, extra=crest), bone="head", hide=[OUT.grow(-0.004)], dens=1.6))
    knot = ball(0.05, 0.042, 0.036).at(0, 1.205, -0.445).push(lambda P: 0.006 * np.sin((P[:, 0] * 1.2 + P[:, 1]) * 120), 0.01)
    out.append(sculpt("knot", knot, 0.007, 360, brush.cloth(TRIM, knot), bone="head"))
    for s, L in ((1, "L"), (-1, "R")):
        ctrl = [(0.02 * s, 1.2, -0.45), (0.075 * s, 1.165, -0.49), (0.125 * s, 1.075, -0.51), (0.15 * s, 0.98, -0.5)]
        prof = lambda t: (0.02 + 0.03 * t + 0.008 * np.sin(t * 6), 0.008 - 0.003 * t)

        def bend(P, L=L):
            t = step(1.15, 1.04, P[:, 1])
            return {"tail" + L: 1 - t, f"tail{L}2": t}

        out.append(sweep("tail" + L, ctrl, prof, brush.cord(TRIM, 8, 0.85), bend, n=12, ring=8, up=(0, 0.3, -1), roll=25 * s))
    return out


# --- Body ----------------------------------------------------------------------
def scarf():
    def wrap(P):
        th = np.arctan2(P[:, 0], P[:, 2])
        ph = np.arctan2(P[:, 1] - 0.845, np.hypot(P[:, 0], P[:, 2]) - 0.2)
        w = noise(P, 7, 9) * 3
        return 0.010 * np.sin(ph * 3 + th * 2 + w) + 0.0055 * np.sin(ph * 5 - th * 5 + w * 1.6)

    a = ring(0.196, 0.078, 0.192, 0.066).at(0, 0.83, 0.01, r=(8, 0, 3))
    b = ring(0.208, 0.062, 0.206, 0.054).at(0, 0.772, 0.03, r=(15, 0, -5))
    c = ball(0.12, 0.06, 0.055).at(0.03, 0.735, 0.235)
    return a.join(b, 0.02).join(c, 0.05).push(wrap, 0.02)


def torso():
    s = ball(0.174, 0.17, 0.148).at(0, 0.485, 0).on("spine")
    s = s.join(ball(0.15, 0.14, 0.125).at(0, 0.65, -0.004).on("chest"), 0.09)
    s = s.join(ball(0.168, 0.1, 0.145).at(0, 0.42, 0).on("hips"), 0.06)
    s = s.join(limb((0.05, 0.725, 0), (0.135, 0.702, 0), 0.07, 0.07).mirror().on("chest"), 0.05)
    return s


def body_parts():
    out = []
    T = torso()
    sc = scarf()

    def gi(P):
        w = noise(P, 6, 3) * 3
        a = np.sin((P[:, 1] * 1.0 + np.abs(P[:, 0]) * 0.7) * 60 + w * 1.5) * step(0.64, 0.52, P[:, 1])
        b = np.sin((np.abs(P[:, 0]) * 1.2 - P[:, 1] * 0.9) * 48 + w) * step(0.05, 0.13, np.abs(P[:, 0])) * step(0.56, 0.7, P[:, 1])
        return 0.0032 * a + 0.004 * b

    # Crossed front: the left panel lies on top of the right one.
    seam = lambda P: P[:, 0] * 0.86 - (P[:, 1] - 0.56) * 0.52  # > 0 on the wearer's left
    front = T.push(gi).push(lambda P: 0.007 * step(-0.006, 0.006, seam(P)) * step(0.0, 0.05, P[:, 2]))
    vee = lambda P: np.maximum(np.abs(P[:, 0]) * 1.0 - (P[:, 1] - 0.625) * 0.62, 0.02 - P[:, 2])

    def mail(P, N, col, r, m):
        v = step(0.004, -0.004, vee(P))
        u, w = (P[:, 0] + P[:, 1]) * 95, (P[:, 0] - P[:, 1]) * 95
        g = np.maximum(step(0.55, 0.9, np.abs(np.sin(u * 1.57))), step(0.55, 0.9, np.abs(np.sin(w * 1.57))))
        c = mixc(np.broadcast_to(rgb(0x15161F), P.shape), rgb(0x6D7386), g)
        return mixc(col, c, v), r * (1 - v) + (0.7 - 0.3 * g) * v, m * (1 - v) + g * v

    out.append(sculpt("torso", T, 0.0085, 1500, brush.cloth(INDIGO, front, extra=mail), soft=0.05, hide=[sc.grow(-0.012)], fine=front))
    # Collar bands laid on the chest.
    def lay(pts, off):
        P = bezier(pts, 22)
        for _ in range(8):
            d = T.f(P) - off
            P = P - T.grad(P) * d[:, None]
        return P

    for k, (pts, off) in enumerate((
        ([(-0.115, 0.79, -0.03), (-0.1, 0.72, 0.1), (-0.03, 0.61, 0.13), (0.075, 0.49, 0.13)], 0.004),
        ([(0.115, 0.79, -0.03), (0.1, 0.72, 0.1), (0.03, 0.61, 0.13), (-0.085, 0.48, 0.12)], 0.011),
    )):
        path = lay(pts, off)
        nrm = T.grad(path)
        p = sweep(f"collar{k}", path, lambda t: (0.021, 0.0075), brush.cord(TRIM, 3, 0.85), lambda P: sdf.weights(T.tags, P, 0.05), n=22, ring=8, up=tuple(nrm[11]), power=3)
        out.append(p)

    # Short skirt of the jacket.
    def pleat(P):
        a = np.arctan2(P[:, 0], P[:, 2])
        k = step(0.45, 0.34, P[:, 1])
        return k * (0.009 * np.sin(a * 11 + noise(P, 4) * 2) + 0.004 * np.sin(a * 23))

    sk = drum(0.258, 0.17, 0.008, 0.172).squash(1, 1, 0.92).at(0, 0.392, 0).push(pleat, 0.02)
    core = drum(0.262, 0.2, 0.0, 0.128).squash(1, 1, 0.92).at(0, 0.352, 0).push(pleat, 0.02)
    slit = box(0.6, 0.24, 0.022, 0.005).at(0, 0.32, 0.0)
    skirt = sk.cut(core, 0.004).cut(slit, 0.01)

    def follow(P):
        t = step(0.45, 0.32, P[:, 1]) * 0.55
        l = step(-0.06, 0.06, P[:, 0])
        return {"hips": 1 - t, "legL": t * l, "legR": t * (1 - l)}

    def hem(P, N, col, r, m):
        return mixc(col, rgb(TRIM), step(0.336, 0.331, P[:, 1]) * 0.8), r, m

    out.append(sculpt("skirt", skirt, 0.0062, 1900, brush.cloth(INDIGO, skirt, extra=hem), weigh=follow))
    # Gold sash with a knot and two loose ends.
    def bind(P):
        a = np.arctan2(P[:, 0], P[:, 2])
        return 0.0042 * np.sin((P[:, 1] + 0.012 * np.sin(a * 2)) * 260 + noise(P, 8) * 3) + 0.002 * np.sin(a * 17 + P[:, 1] * 60)

    smooth = drum(0.196, 0.086, 0.026, 0.192).squash(1, 1, 0.88).at(0, 0.468, 0)
    sash = smooth.push(bind, 0.01)
    out.append(sculpt("sash", smooth, 0.0072, 900, fine=sash, paint=brush.cloth(GOLD, sash, dark=0x8A4B18, light=0xFFD27A, r=0.7), bone="hips", hide=[T.grow(-0.02)]))
    kn = ball(0.04, 0.034, 0.03).at(0.09, 0.468, 0.17, r=(0, 28, 20)).push(lambda P: 0.005 * np.sin((P[:, 0] - P[:, 1]) * 150), 0.01)
    out.append(sculpt("sashknot", kn, 0.006, 300, brush.cloth(GOLD, kn, dark=0x8A4B18, light=0xFFD27A, r=0.7), bone="hips"))
    for L, x0, x1, ln in (("L", 0.108, 0.15, 0.19), ("R", 0.08, 0.078, 0.165)):
        ctrl = [(x0, 0.46, 0.18), (x0 * 0.5 + x1 * 0.5, 0.4, 0.222), (x1, 0.46 - ln, 0.24)]
        out.append(sweep("belt" + L, ctrl, lambda t: (0.017 + 0.014 * t, 0.0065), brush.cord(GOLD, 6, 0.7), "belt" + L, n=9, ring=8, up=(0, 0.2, 1), power=3))

    out.append(sculpt("scarf", sc, 0.0085, 2400, brush.cloth(RED, sc, dark=0x6A0F22, light=0xF0504A, r=0.9, crease=0.85), weigh=lambda P: {"chest": 0.62 + 0 * P[:, 0], "neck": 0.38 + 0 * P[:, 0]}, hide=[OUT.grow(-0.02), T.grow(-0.02)]))
    return out


def arm_parts():
    out = []
    end = E + (W - E) * 0.34
    sleeve = limb(S, E, 0.086, 0.092).on("armL").join(limb(E, end, 0.088, 0.096).on("foreL"), 0.02)

    def crease(P):
        d = (P - E) @ arm
        w = noise(P, 8, 6) * 3
        return 0.0065 * np.sin(d * 120 + w * 1.6) * np.exp(-((d / 0.075) ** 2)) + 0.003 * np.sin(P[:, 2] * 70 + w)

    sleeve = sleeve.push(crease).cut(half(-arm, -float(arm @ end)), 0.008)
    sleeve = sleeve.cut(limb(E + arm * 0.02, end + arm * 0.05, 0.074, 0.084), 0.008)

    def cuff(P, N, col, r, m):
        return mixc(col, rgb(TRIM), step(0.02, 0.016, (end - P) @ arm) * 0.8), r, m

    lo = [sculpt("sleeve", sleeve, 0.0072, 1200, brush.cloth(INDIGO, sleeve, extra=cuff), soft=0.04, hide=[torso().grow(-0.02)])]
    # Bandaged forearm.
    fore = limb(E + (W - E) * 0.05, W + arm * 0.004, 0.064, 0.056).on("foreL").join(limb(W, W + arm * 0.014, 0.045).on("handL"), 0.02)

    def bands(P):
        d = (P - E) @ arm
        q = np.cross(P - E, np.broadcast_to(arm, P.shape))
        a = np.arctan2(q @ back, q[:, 2])
        t = (d * 34 + a * 0.16) % 1
        return 0.0055 * t - 0.003

    bare, fore = fore, fore.push(bands)
    lo.append(sculpt("wrap", bare, 0.007, 560, fine=fore, paint=brush.cloth(WRAP, fore, dark=0x8A7A6C, light=0xEFE8D6, r=0.92, crease=0.6), soft=0.02))

    # Tekkou: layered steel over forearm and hand, laced with red cord.
    def loc(P):
        return (P - W) @ HAND

    lames = ((-0.104, -0.064, 0.0835), (-0.07, -0.032, 0.0805), (-0.038, -0.002, 0.0775))
    g = []
    for y0, y1, r in lames:
        def f(P, y0=y0, y1=y1, r=r):
            q = loc(P)
            rad = np.hypot(q[:, 0], q[:, 2])
            t = (q[:, 1] - y0) / (y1 - y0)
            s = np.abs(rad - (r - 0.005 * t)) - 0.0058
            ang = np.abs(np.arctan2(q[:, 0], q[:, 2])) - 1.12
            return np.maximum(np.maximum(s, np.abs(q[:, 1] - (y0 + y1) / 2) - (y1 - y0) / 2), ang * 0.07)
        g.append(sdf.Shape(f, W - 0.2, W + 0.12).on("foreL"))

    def hp(P):
        q = loc(P)
        c = q[:, 2] - 0.051 + 4.2 * q[:, 0] ** 2 + 2.2 * np.maximum(q[:, 1] - 0.03, 0) ** 2
        rim_ = np.maximum(np.abs(q[:, 0]) - (0.064 - 0.24 * np.maximum(q[:, 1] - 0.04, 0)), np.abs(q[:, 1] - 0.041) - 0.044)
        return np.maximum(np.abs(c) - 0.0058, rim_)

    g.append(sdf.Shape(hp, W - 0.14, W + 0.16).on("handL"))
    kote = g[0]
    for o in g[1:]:
        kote = kote.join(o)
    kote = kote.push(lambda P: 0.005 * step(0.013, 0.0, np.abs(loc(P)[:, 0])))
    at = lambda x, y, z: tuple(W + HAND @ V(x, y, z))
    for (y0, y1, r) in lames:
        for sx in (-0.052, 0.052):
            kote = kote.join(ball(0.0095).at(*at(sx, (y0 + y1) / 2, np.sqrt(r * r - sx * sx))).on("foreL"), 0.003)
    kote = kote.join(ball(0.018, 0.018, 0.011).at(*at(0, 0.04, 0.0565), r=HAND).on("handL"), 0.003)

    def trim(P, N, col, r, m):
        q = loc(P)
        gd = np.zeros(len(P), F)
        for y0, y1 in [(a, b) for a, b, _ in lames] + [(-0.002, 0.085)]:
            gd = np.maximum(gd, step(0.0075, 0.004, np.abs(q[:, 1] - y1 + 0.003)) * (q[:, 1] > y0))
        gd = np.maximum(gd, step(0.023, 0.016, np.hypot(q[:, 0], q[:, 1] - 0.04)) * (q[:, 2] > 0.044))
        return mixc(col, rgb(0xE9AE42), gd * 0.9), r - 0.05 * gd, m

    lo.append(sculpt("kote", kote, 0.0042, 1700, brush.steel(0x5F6884, kote, 0.36, extra=trim, e=0.004), soft=0.004, dens=1.6))
    # Hand.
    R = lambda r: r * HS
    fa = limb(h(0.024, 0.05, 0.002), h(0.025, 0.082, 0), R(0.0165), R(0.0155)).join(limb(h(0.001, 0.05, 0.004), h(0.001, 0.086, 0.002), R(0.0168), R(0.0158)), 0.004).on("faL")
    fa = fa.join(limb(h(0.025, 0.084, 0), h(0.024, 0.106, -0.006), R(0.0155), R(0.0138)).join(limb(h(0.001, 0.088, 0.002), h(0.001, 0.112, -0.005), R(0.0158), R(0.014)), 0.004).on("fbL"), 0.006)
    ga = limb(h(-0.022, 0.05, 0.003), h(-0.023, 0.08, 0), R(0.0162), R(0.0152)).join(limb(h(-0.043, 0.043, 0), h(-0.046, 0.068, -0.003), R(0.0148), R(0.0138)), 0.004).on("gaL")
    ga = ga.join(limb(h(-0.023, 0.082, 0), h(-0.023, 0.104, -0.006), R(0.0152), R(0.0134)).join(limb(h(-0.046, 0.07, -0.003), h(-0.047, 0.087, -0.008), R(0.0138), R(0.012)), 0.004).on("gbL"), 0.006)
    th = limb(h(0.03, 0.012, -0.008), h(0.06, 0.045, -0.018), R(0.0195), R(0.0152)).on("thL")
    palm = box(0.092 * HS, 0.075 * HS, 0.056 * HS, 0.024 * HS).at(*h(-0.006, 0.026, -0.002), r=HAND).on("handL")
    hand = palm.join(fa, 0.006).join(ga, 0.006).join(th, 0.016)

    def glove(P, N, col, r, m):
        y = loc(P) / HS
        g = step(0.052, 0.047, y[:, 1] + 0.4 * np.maximum(y[:, 0] - 0.03, 0))
        return mixc(col, rgb(DEEP), g), r + 0.3 * g, m

    base = brush.skin(SKIN, 0xE8705C, [], hand, 0.55)
    lo.append(sculpt("hand", hand, 0.0052, 1500, lambda P, N: glove(P, N, *base(P, N)), soft=0.006, dens=1.4, hide=[fore.grow(-0.012)]))
    return lo


def leg_parts():
    pel = ball(0.14, 0.1, 0.125).at(0.03, 0.4, 0).on("hips")
    pant = limb(HIP + V(0.004, -0.01, 0), KNEE + V(0.004, 0.016, 0), 0.108, 0.104).on("legL")
    pant = pant.join(limb(KNEE + V(0.002, 0.006, 0), KNEE + V(0.002, -0.03, 0), 0.097, 0.078).on("shinL"), 0.03).join(pel, 0.04)

    def fold(P):
        w = noise(P, 7, 5) * 3
        a = np.arctan2(P[:, 0] - KNEE[0], P[:, 2])
        k = step(0.32, 0.2, P[:, 1])
        return 0.0065 * np.sin(a * 7 + w + P[:, 1] * 12) * k + 0.0045 * np.sin((P[:, 1] + 0.3 * P[:, 2]) * 85 + w * 1.4) * step(0.3, 0.24, P[:, 1])

    pant = pant.push(fold).cut(half((0, 1, 0), 0.176), 0.02)
    lo = [sculpt("pant", pant, 0.0085, 1500, brush.cloth(DEEP, pant, light=0x3A477F), soft=0.045)]
    tie = ring(0.078, 0.0145, ry=0.0125).at(0.1, 0.174, 0.01, r=(0, 0, 3)).join(ball(0.021, 0.017, 0.016).at(0.184, 0.177, 0.03), 0.006)
    lo.append(sculpt("tie", tie, 0.006, 420, brush.cloth(RED, tie, dark=0x6A0F22, light=0xF0504A), bone="shinL"))
    shin = limb(KNEE + V(0.002, -0.03, 0), ANK + V(0, 0.0, 0.004), 0.068, 0.056).on("shinL").join(limb(ANK, ANK + V(0, -0.02, 0.01), 0.053).on("footL"), 0.02)

    def bands(P):
        a = np.arctan2(P[:, 0] - 0.1, P[:, 2])
        return 0.006 * ((-P[:, 1] * 30 + a * 0.16) % 1) - 0.003

    def lace(P, N, col, r, m):
        a = np.arctan2(P[:, 0] - 0.1, P[:, 2])
        d = np.minimum(np.abs(((P[:, 1] * 22 + a * 0.55) % 1) - 0.5), np.abs(((P[:, 1] * 22 - a * 0.55) % 1) - 0.5))
        return mixc(col, rgb(0x3A2A2E), step(0.09, 0.05, d) * (P[:, 1] > 0.095) * 0.85), r, m

    bare, shin = shin, shin.push(bands)
    lo.append(sculpt("shin", bare, 0.0075, 640, fine=shin, paint=brush.cloth(WRAP, shin, dark=0x8A7A6C, light=0xEFE8D6, r=0.92, crease=0.6, extra=lace), soft=0.02, hide=[pant.grow(-0.012)]))
    foot = ball(0.06, 0.05, 0.066).at(0.101, 0.054, -0.012).join(ball(0.066, 0.042, 0.074).at(0.105, 0.048, 0.056), 0.05).on("footL")
    foot = foot.join(ball(0.058, 0.038, 0.046).at(0.105, 0.045, 0.1).on("toeL"), 0.03).cut(half((0, 1, 0), 0.018), 0.01)
    foot = foot.cut(limb((0.082, 0.07, 0.1), (0.083, 0.045, 0.16), 0.005), 0.009)
    lo.append(sculpt("tabi", foot, 0.0065, 800, brush.cloth(DEEP, foot, light=0x46538C), soft=0.03, hide=[shin.grow(-0.012)]))

    def sole_f(P):
        q = P - V(0.104, 0.012, 0.034)
        a = ((np.abs(q[:, 0]) / 0.069) ** 2.4 + (np.abs(q[:, 2]) / 0.124) ** 2.4 + 1e-9) ** (1 / 2.4) - 1
        d = np.stack([a * 0.06 + 0.004, np.abs(q[:, 1]) - 0.012 + 0.004], 1)
        return np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - 0.004 - 0.002 * np.sin(q[:, 2] * 420)

    sole = sdf.Shape(sole_f, (0.03, -0.004, -0.095), (0.18, 0.03, 0.165))
    sole = sdf.Shape(sole.f, sole.lo, sole.hi, [("footL", sdf.box(0.2, 0.05, 0.15).at(0.098, 0.012, -0.02).f), ("toeL", sdf.box(0.2, 0.05, 0.09).at(0.098, 0.012, 0.11).f)])
    lo.append(sculpt("waraji", sole, 0.0062, 520, brush.cloth(0xC39A5B, sole, dark=0x6B4522, light=0xE8C98C, r=0.95), soft=0.02))
    for k, (a, b, c) in enumerate((((0.045, 0.02, 0.06), (0.1, 0.098, 0.066), (0.168, 0.02, 0.055)), ((0.046, 0.03, -0.03), (0.1, 0.112, 0.024), (0.16, 0.03, -0.03)))):
        lo.append(sweep(f"strap{k}", [a, (V(*a) + V(*b)) / 2 + V(-0.008, 0.014, 0), b, (V(*c) + V(*b)) / 2 + V(0.008, 0.014, 0), c], lambda t: (0.0085, 0.0055), brush.cord(0xB8894A, 40, 0.9), "footL", n=13, ring=6, up=(0, 0, 1)))
    return lo


def shift(parts, d):
    """Move finished parts; their paint still thinks in the old place."""
    d = V(*d)
    for p in parts:
        p.P = p.P + d
        pf, rf, sf = p.paint, p.relief, p.shape
        p.paint = lambda P, N, pf=pf: pf((P - d).astype(F), N)
        if rf is not None:
            p.relief = lambda P, N, rf=rf: rf((P - d).astype(F), N)
        if sf is not None:
            p.shape = sdf.Shape(lambda P, f=sf.f: f((P - d).astype(F)), sf.lo + d, sf.hi + d)
    return parts


def mirrored(parts):
    out = []
    for p in parts:
        M = V(-1, 1, 1)
        W = {(b[:-1] + "R" if b.endswith("L") else b): w for b, w in p.W.items()}
        shape = None
        if p.shape is not None:
            f = p.shape.f
            shape = sdf.Shape(lambda P, f=f: f(P * M), p.shape.lo, p.shape.hi)
        pf = p.paint
        q = Part(p.name + "R", p.P * M, p.T[:, ::-1], p.N * M, W, lambda P, N, pf=pf: pf(P * M, N * M), shape, p.relief, p.tag, p.dens)
        q.twin = p
        out.append(q)
    return out


def gear():
    """Sword on the back, stone pouch, kunai at the thigh."""
    out = []
    top, end = V(-0.235, 0.9, -0.185), V(0.17, 0.4, -0.205)
    d = norm(end - top)
    R = sdf.aim(d, (0, 0, -1))
    L = float(np.linalg.norm(end - top))
    sheath = lambda t: (0.0225 - 0.003 * t, 0.0145)
    curve = [top, (top + end) / 2 + V(0.012, 0.012, 0), end]
    out.append(sweep("sheath", curve, sheath, brush.lacquer(0x14121C, None, 0.2), "sword", n=14, ring=10, up=(0, 0, 1), power=2.6))
    out.append(lathe("tip", [(0, 0.012), (0.017, 0.01), (0.0235, -0.002), (0.0235, -0.035), (0, -0.035)], brush.gold(), "sword", 12, tuple(end + d * 0.004), R))
    out.append(lathe("mouth", [(0, 0.03), (0.0255, 0.03), (0.0255, 0), (0, 0)], brush.gold(), "sword", 12, tuple(top), R))
    guard = slab([(-0.04, -0.034), (0.04, -0.034), (0.046, 0), (0.04, 0.034), (-0.04, 0.034), (-0.046, 0)], 0.012, 0.003)
    G = np.stack([R[:, 0], R[:, 2], -R[:, 1]], 1)
    guard = guard.at(*(top - d * 0.012), r=G)
    out.append(sculpt("tsuba", guard, 0.0045, 420, brush.gold(guard), bone="sword"))
    hs, he = top - d * 0.02, top - d * 0.185

    def tie(P, N):
        y = (P - hs) @ -d
        x = (P - hs) @ R[:, 0]
        z = (P - hs) @ R[:, 2]
        a = np.arctan2(x, z)
        k = np.abs(((y * 26 + a / np.pi) % 1) - 0.5) + 0 * x
        j = np.abs(((y * 26 - a / np.pi) % 1) - 0.5)
        w = np.maximum(step(0.12, 0.2, k), step(0.12, 0.2, j)) if False else np.maximum(step(0.27, 0.33, k), step(0.27, 0.33, j))
        c = mixc(np.broadcast_to(rgb(0xEDE3CC), P.shape), rgb(0xA31C28), w)
        return c, np.full(len(P), 0.75, F), np.zeros(len(P), F)

    out.append(sweep("grip", [hs, he], lambda t: (0.0195, 0.0145), tie, "sword", n=12, ring=10, up=(0, 0, 1), dens=1.5))
    out.append(lathe("cap", [(0, 0.012), (0.018, 0.009), (0.0215, 0), (0.0215, -0.022), (0, -0.022)], brush.gold(), "sword", 12, tuple(he - d * 0.004), R @ sdf.euler(180, 0, 0)))
    strap = []
    T = torso()
    P = bezier([(-0.13, 0.79, -0.08), (-0.1, 0.76, 0.06), (0.0, 0.65, 0.13), (0.12, 0.53, 0.1), (0.15, 0.5, -0.06), (0.05, 0.6, -0.14), (-0.1, 0.75, -0.13)], 40)
    for _ in range(10):
        P = P - T.grad(P) * (T.f(P) - 0.014)[:, None]
    nr = T.grad(P)
    p = sweep("strap", P, lambda t: (0.0125, 0.005), brush.cord(0x7C1B26, 60, 0.7), "chest", n=40, ring=6, power=3)
    out.append(p)
    pouch = box(0.1, 0.075, 0.055, 0.018).at(0.075, 0.42, -0.2, r=(0, 0, 4))
    flap = box(0.108, 0.036, 0.062, 0.014).at(0.075, 0.452, -0.2, r=(0, 0, 4))
    pouch = pouch.join(flap, 0.002).join(ball(0.011).at(0.075, 0.437, -0.236), 0.002)

    def leather(P, N, col, r, m):
        b = step(0.016, 0.012, np.sqrt(((P - V(0.075, 0.437, -0.236)) ** 2).sum(1)))
        return mixc(col, rgb(0xE2A63A), b), r - 0.3 * b, b

    out.append(sculpt("pouch", pouch, 0.0055, 620, brush.cloth(0x6B4128, pouch, dark=0x2E1710, light=0x9A6A42, r=0.6, extra=leather), bone="hips"))
    # Kunai holster on the right thigh.
    c = V(-0.205, 0.3, 0.02)
    hol = box(0.03, 0.09, 0.07, 0.012).at(*c, r=(0, 0, 4))
    out.append(sculpt("holster", hol, 0.0055, 320, brush.cloth(0x5A3522, hol, dark=0x2E1710, light=0x9A6A42, r=0.6), bone="legR"))
    for z in (-0.016, 0.016):
        b = c + V(-0.003, 0.045, z)
        out.append(lathe("kgrip", [(0, 0.045), (0.006, 0.045), (0.0075, 0.02), (0.0075, -0.01), (0, -0.01)], brush.cord(0x2A2430, 60), "legR", 8, tuple(b)))
        ringp = [tuple(b + V(0, 0.058 + 0.013 * np.sin(a), 0.013 * np.cos(a))) for a in np.linspace(-np.pi / 2, 1.5 * np.pi - 0.01, 13)]
        out.append(sweep("kring", ringp, lambda t: (0.0042, 0.0042), brush.steel(0x8D94A8), "legR", n=16, ring=6, up=(1, 0, 0), cap=False))
    return out


def build():
    a, l = arm_parts(), leg_parts()
    parts = head_parts() + body_parts() + a + mirrored(a) + l + mirrored(l) + gear()
    return parts


if __name__ == "__main__":
    import sys

    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    out = sys.argv[2] if len(sys.argv) > 2 else "public/stage"
    figure("ninja", build(), BONES, size, out=out)
