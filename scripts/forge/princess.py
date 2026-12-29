"""The princess: hime-cut hair, a red furisode and a gold sash."""

import numpy as np

import brush
import kit
import sdf
from kit import bezier, figure, lathe, mixc, rgb, sculpt, sweep
from ninja import ANK, HIP, KNEE, arm, back, mirrored, shift
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, norm, ring, step, tube

RED, CRIMSON, CREAM, GOLD, SKIN, HAIR = 0xC62A3A, 0x7E1230, 0xF6E9D2, 0xE0A73C, 0xFFE0CC, 0x241A2B
S, E, W = V(0.118, 0.7, -0.004), V(0.226, 0.592, 0.0), V(0.326, 0.486, 0.02)
HAND = np.stack([np.cross(arm, back), arm, back], 1)
HS = 1.08
DROP = -0.05  # the head sits low, straight on the collar


def h(x, y, z):
    return tuple(W + HAND @ (V(x, y, z) * HS))


BONES = {
    "root": (None, (0, 0, 0)),
    "hips": ("root", (0, 0.42, 0)),
    "spine": ("hips", (0, 0.5, 0)),
    "chest": ("spine", (0, 0.61, 0)),
    "neck": ("chest", (0, 0.77, -0.01)),
    "head": ("neck", (0, 0.82, -0.01)),
    "hair1": ("head", (0, 1.0, -0.33)),
    "hair2": ("hair1", (0, 0.76, -0.35)),
    "hair3": ("hair2", (0, 0.58, -0.345)),
    "hair4": ("hair3", (0, 0.41, -0.34)),
    "pin": ("head", (0.3, 1.3, 0.12)),
    "bow": ("spine", (0, 0.52, -0.17)),
}
for b in ("hair1", "pin"):
    par, (x, y, z) = BONES[b]
    BONES[b] = (par, (x, y + DROP, z))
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
        ("slv", "fore" + side, (0.275, 0.49, 0.0)),
        ("slw", "slv" + side, (0.275, 0.36, 0.0)),
        ("lock", "head", (0.3, 1.2 + DROP, 0.18)),
        ("locl", "lock" + side, (0.3, 1.02 + DROP, 0.19)),
        ("tail", "bow", (0.05, 0.47, -0.2)),
        ("leg", "hips", HIP),
        ("shin", "leg" + side, KNEE),
        ("foot", "shin" + side, ANK),
        ("toe", "foot" + side, (0.1, 0.03, 0.062)),
    ):
        BONES[b + side] = (par, tuple(V(*p) * M))


# --- Paint -------------------------------------------------------------------
def blossom(u, v, r):
    """Five notched petals: (petal, heart) coverage."""
    d, a = np.hypot(u, v) / r, np.arctan2(u, v)
    k = np.abs(((a / (2 * np.pi) * 5) % 1) - 0.5) * 2  # 0 between petals, 1 on the petal axis? flipped below
    k = 1 - k
    edge = 0.62 + 0.42 * np.sin(np.clip(1 - k, 0, 1) * np.pi / 2) ** 0.7 - 0.2 * step(0.86, 1.0, 1 - k)
    return step(edge, edge - 0.09, d), step(0.26, 0.17, d), step(0.03, 0.0, np.abs(d - edge + 0.05))


def scatter(u, v, cell, seed, size=(0.3, 0.46), chance=0.8):
    """Blossoms strewn over a flat coordinate, one per jittered cell."""
    gu, gv = np.floor(u / cell), np.floor(v / cell)
    P = [np.zeros(len(u), F) for _ in range(3)]
    for du in (-1, 0, 1):
        for dv in (-1, 0, 1):
            a, b = gu + du, gv + dv
            q = lambda k: np.mod(np.sin(a * 127.1 + b * 311.7 + k * 74.7 + seed) * 43758.5453, 1).astype(F)
            on = q(4) < chance
            cu, cv = (a + 0.2 + 0.6 * q(1)) * cell, (b + 0.2 + 0.6 * q(2)) * cell
            r = (size[0] + (size[1] - size[0]) * q(3)) * cell
            t = q(5) * 6.28
            x, y = u - cu, v - cv
            x, y = x * np.cos(t) - y * np.sin(t), x * np.sin(t) + y * np.cos(t)
            for i, m in enumerate(blossom(x, y, r)):
                P[i] = np.maximum(P[i], m * on)
    return P


def silk(shape, uv, seed=1, hem=None, fade=None, inner=False):
    """Red silk that deepens towards the hem and blooms."""

    def extra(P, N, col, r, m):
        u, v = uv(P)
        if fade is not None:
            col = mixc(col, rgb(0x5E0F33), fade(P) * 0.7)
        d = fade(P) if fade is not None else np.full(len(P), 0.6, F)
        pet, heart, line = scatter(u, v, 0.115, seed)
        pet2, heart2, _ = scatter(u + 0.04, v + 0.07, 0.062, seed + 9, chance=0.35)
        a = np.clip(0.25 + d * 1.1, 0, 1)
        on = step(0.28, 0.4, a + 0.16 * (noise(P, 6, 3) - 0.5))
        col = mixc(col, rgb(0xF6A9B4), pet2 * on * 0.9)
        col = mixc(col, rgb(0xFFF1EC), pet * on)
        col = mixc(col, rgb(0xF08CA0), step(0.4, 0.0, 1 - heart) * on * 0)
        col = mixc(col, rgb(0xE7A93E), np.maximum(line * 0.9 * pet, heart * pet) * on)
        col = mixc(col, rgb(0xE7A93E), heart2 * pet2 * on)
        m = np.maximum(line * 0.6 * pet, heart * pet * 0.7) * on
        if hem is not None:
            e = hem(P)
            col = mixc(col, rgb(0xE7B34E), e)
            m = np.maximum(m, e * 0.5)
        return col, r - 0.25 * m, m

    return brush.cloth(RED, shape, dark=CRIMSON, light=0xEE5A5C, r=0.56, extra=extra, crease=0.6)


def haircolour(flow, shape=None):
    """Near-black with a plum sheen and a soft ring of light around the crown."""
    c = rgb(HAIR)

    def paint(P, N):
        s = flow(P)
        k = 0.5 + 0.5 * np.sin(s * 1.0)
        k2 = noise(np.stack([s * 0.9, P[:, 1] * 3, P[:, 0] * 0], 1).astype(F), 1.0, 4)
        col = np.broadcast_to(c, P.shape) * (0.72 + 0.4 * k[:, None] + 0.35 * k2[:, None])
        ringp = np.exp(-(((P[:, 1] - 1.37 - 0.02 * np.sin(s * 0.7)) / 0.035) ** 2)) * step(0.7, 1.0, np.hypot(P[:, 0], P[:, 2]) / 0.36)
        col = mixc(col, rgb(0x8E6A8C), ringp * (0.35 + 0.4 * k2))
        col = mixc(col, rgb(0x5B2C45), step(0.75, 0.42, P[:, 1]) * 0.35)
        return np.clip(col, 0, 1), np.full(len(P), 0.42, F) + 0.12 * k2 - 0.12 * ringp, np.zeros(len(P), F)

    return paint


# --- Head ----------------------------------------------------------------------
def skull():
    s = ball(0.312, 0.308, 0.308).at(0, 1.155, 0)
    s = s.join(ball(0.168, 0.14, 0.165).at(0.078, 1.03, 0.112).mirror(0.05), 0.17)
    s = s.join(ball(0.07, 0.05, 0.07).at(0, 0.9, 0.185), 0.13)
    s = s.cut(ball(0.098, 0.12, 0.05).at(0.137, 1.112, 0.341, r=(0, 22, 0)).mirror(0.07), 0.08)
    s = s.join(ball(0.0105, 0.009, 0.0125).at(0, 1.04, 0.3225), 0.028)
    ear = ball(0.022, 0.05, 0.036).at(0.31, 1.09, 0.0, r=(0, -20, 0))
    return s.join(ear.mirror(), 0.02)


def head_parts():
    face = skull()
    whorl = V(0, 1.46, -0.12)

    def flow(P):
        q = P - whorl
        return np.arctan2(q[:, 0], q[:, 2]) * 26 + P[:, 1] * 3

    grooves = lambda P: 0.0034 * np.sin(flow(P) * 0.7 + 2 * noise(P, 4)) + 0.0011 * np.sin(flow(P) * 2.1 + 1) + 0.003 * (noise(P, 9) - 0.5)
    scalp = ball(0.366, 0.35, 0.362).at(0, 1.182, -0.034)
    scalp = scalp.join(ball(0.24, 0.24, 0.13).at(0, 1.06, -0.26), 0.14)

    def openf(P):
        a, b = np.abs(P[:, 0]) / 0.285, np.abs(P[:, 1] - 1.06) / 0.29
        return np.maximum(((a**2.6 + b**2.6 + 1e-9) ** (1 / 2.6) - 1) * 0.27, 0.05 - P[:, 2])

    cut = sdf.Shape(openf, (-0.31, 0.76, 0.05), (0.31, 1.36, 0.6))
    # The mass behind funnels down into one long tail.
    fall = tube([(0, 1.12, -0.27), (0, 0.95, -0.315), (0, 0.8, -0.335), (0, 0.66, -0.335)], [0.21, 0.165, 0.105, 0.072]).squash(1.15, 1, 1).at(0, 0, 0)
    nape = limb((0, 0.6, 0.05), (0, 1.0, -0.02), 0.17, 0.19)  # room for the neck: skin shows here when she looks up
    plain = scalp.cut(cut, 0.03).join(fall, 0.1).cut(nape, 0.05)
    hair = plain.push(grooves)

    def bend(P):
        y = P[:, 1]
        a, b = step(1.06, 0.92, y) * step(-0.1, -0.24, P[:, 2]), step(0.86, 0.74, y)
        return {"head": 1 - a, "hair1": a * (1 - b), "hair2": a * b}

    skin = brush.skin(SKIN, 0xF0706A, [((0.21, 1.02, 0.25), 0.075, 0.38), ((0, 1.043, 0.34), 0.02, 0.4)], r=0.5)
    front = sdf.Shape(lambda P: openf(P) - 0.05, (-0.36, 0.7, 0.0), (0.36, 1.42, 0.6))
    mask = sculpt("face", face, 0.0095, 2600, skin, bone="head", hide=[scalp.cut(cut.grow(0.035)).cut(nape, 0.05).grow(-0.012)], tag="face", dens=1.3)
    z = mask.N[:, 2] > -0.1
    out = [mask, sculpt("hair", plain, 0.0088, 2800, haircolour(flow, hair), fine=hair, weigh=bend, hide=[face.grow(-0.02)])]
    # Blunt fringe: nine flat locks combed over the brow.
    xs = np.linspace(-0.235, 0.235, 9)
    for i, x in enumerate(xs):
        z = np.sqrt(max(0.373**2 - (x * 1.02) ** 2, 0.01))
        tip = 1.262 + 0.012 * np.sin(i * 2.4) - 0.028 * (abs(x) / 0.235) ** 2
        ctrl = [(x * 0.32, 1.522, 0.02 + 0.02 * np.cos(i)), (x * 0.72, 1.478, z * 0.62), (x * 0.98, 1.385, z * 0.95 - 0.018), (x * 1.04, tip, z - 0.028)]
        wd = 0.036 + 0.005 * np.sin(i * 1.7)
        prof = lambda t, wd=wd: (wd * (0.45 + 0.75 * np.sin(min(t * 1.25, 1) * np.pi / 2)) * (1 - 0.5 * step(0.86, 1.0, t)), 0.018 * (1 - 0.45 * t))
        out.append(sweep(f"fringe{i}", ctrl, prof, haircolour(lambda P, x=x: (P[:, 0] - x * (0.35 + 0.7 * step(1.52, 1.3, P[:, 1]))) * 260 + 40), "head", n=11, ring=10, up=(0, 0.45, 1), power=2.3))
    # Side locks, cut level with the jaw.
    side = []
    for j, (dx, dz, w, end) in enumerate(((0.0, 0.0, 0.05, 0.885), (0.012, -0.062, 0.044, 0.905))):
        ctrl = [(0.2 + dx * 0.5, 1.46, 0.1 + dz), (0.292 + dx, 1.34, 0.185 + dz), (0.318 + dx, 1.17, 0.196 + dz), (0.302 + dx, 1.02, 0.2 + dz), (0.276 + dx, end, 0.2 + dz)]

        def sway(P):
            a, b = step(1.24, 1.1, P[:, 1]), step(1.08, 0.96, P[:, 1])
            return {"head": 1 - a, "lockL": a * (1 - b), "loclL": a * b}

        prof = lambda t, w=w: (w * (0.5 + 0.62 * np.sin(min(t * 1.5, 1) * np.pi / 2)) * (1 - 0.35 * step(0.93, 1.0, t)), 0.024 * (1 - 0.25 * t))
        side.append(sweep(f"lock{j}", ctrl, prof, haircolour(lambda P: P[:, 2] * 240), sway, n=15, ring=10, up=(1, 0.2, 0.1), power=2.4))
    out += side + mirrored(side)
    # Long tail tied with a red cord.
    def swing(P):
        y = P[:, 1]
        a, b, c = step(0.86, 0.74, y), step(0.68, 0.56, y), step(0.5, 0.4, y)
        return {"hair1": 1 - a, "hair2": a * (1 - b), "hair3": a * b * (1 - c), "hair4": a * b * c}

    for j, (x, w) in enumerate(((0, 0.062), (-0.045, 0.036), (0.045, 0.036))):
        ctrl = [(x * 0.6, 0.76, -0.335 - 0.01 * (j == 0)), (x * 0.8, 0.64, -0.345 - 0.014 * (j == 0)), (x * 1.5, 0.52, -0.345), (x * 1.6, 0.38, -0.335), (x * 0.9, 0.255 + 0.03 * (j > 0), -0.31)]
        prof = lambda t, w=w: (w * (0.85 + 0.35 * np.sin(t * np.pi)) * (1 - 0.8 * step(0.72, 1.0, t)), w * 0.62 * (1 - 0.7 * step(0.7, 1.0, t)))
        out.append(sweep(f"tail{j}", ctrl, prof, haircolour(lambda P: P[:, 0] * 330), swing, n=16, ring=10, up=(0, 0.1, -1), power=2.2))
    out.append(sculpt("cord", ring(0.07, 0.013).squash(1.06, 1.5, 0.82).at(0, 0.655, -0.343), 0.006, 420, brush.cloth(0xE8D9B8, ball(1), r=0.6), bone="hair2"))
    for s in (1, -1):
        ctrl = [(0, 0.655, -0.4), (0.05 * s, 0.69, -0.425), (0.1 * s, 0.675, -0.41), (0.06 * s, 0.64, -0.41), (0, 0.65, -0.405)]
        out.append(sweep("cbow", ctrl, lambda t: (0.017, 0.006), brush.cord(0xD02D34, 8, 0.6), "hair2", n=14, ring=8, up=(0, 0, 1), power=3))
        out.append(sweep("cend", [(0.005 * s, 0.65, -0.408), (0.035 * s, 0.59, -0.425), (0.05 * s, 0.5, -0.415)], lambda t: (0.011 + 0.006 * t, 0.005), brush.cord(0xD02D34, 8, 0.6), "hair3", n=8, ring=8, up=(0, 0, 1), power=3))
    # Topknot: two loops and a gold comb.
    for s in (1, -1):
        a = np.linspace(-0.6, np.pi * 1.35, 9)
        ctrl = [(s * (0.055 + 0.055 * np.cos(t)), 1.555 + 0.07 * np.sin(t), -0.12 - 0.01 * np.cos(t)) for t in a]
        out.append(sweep("loop", ctrl, lambda t: (0.044, 0.03), haircolour(lambda P: P[:, 2] * 300), "head", n=18, ring=10, up=(0, 0, 1), power=2.2))
    bun = ball(0.07, 0.05, 0.065).at(0, 1.525, -0.12).push(lambda P: 0.003 * np.sin(P[:, 0] * 200), 0.01)
    out.append(sculpt("bun", bun, 0.0075, 420, haircolour(lambda P: P[:, 0] * 260), bone="head"))
    comb = ring(0.082, 0.011).squash(1, 1.4, 0.92).at(0, 1.512, -0.12, r=(8, 0, 0))
    out.append(sculpt("combr", comb, 0.0055, 520, brush.gold(comb), bone="head"))
    pin = [(-0.19, 1.6, -0.08), (0.2, 1.545, -0.075)]
    out.append(sweep("kanzashi", pin, lambda t: (0.0085, 0.0085), brush.gold(), "head", n=6, ring=8))
    for x in (-0.197, 0.207):
        y = 1.601 if x < 0 else 1.544
        out.append(sculpt("bead", ball(0.02).at(x, y, -0.08), 0.0062, 160, brush.lacquer(0xD02D34, None, 0.15), bone="head"))
    # Flower at the temple with falling petals of silk.
    C, D = V(0.292, 1.36, 0.17), norm(V(0.78, 0.38, 0.5))
    R = sdf.aim(D, (0, 1, 0))
    for layer, (n, r, sz, c, lift) in enumerate(((7, 0.06, 0.036, 0xF58AA2, 0.0), (6, 0.034, 0.027, 0xFFC2CB, 0.014))):
        pet = None
        for i in range(n):
            a = i / n * 2 * np.pi + layer * 0.4
            p = ball(sz, sz * 0.4, sz * 0.86).at(0, 0, r, r=(-24 - layer * 14, 0, 0)).at(0, lift, 0, r=(0, np.degrees(a), 0))
            pet = p if pet is None else pet.join(p, 0.002)
        pet = pet.at(*C, r=R)
        out.append(sculpt(f"petal{layer}", pet, 0.0052, 1100 - 400 * layer, brush.cloth(c, pet, dark=0xC43A62, light=0xFFE3E6, r=0.6, crease=0.8), bone="head", dens=1.3))
    out.append(sculpt("stamen", ball(0.017).at(*(C + D * 0.022)).push(lambda P: 0.002 * np.sin(P[:, 0] * 900) * np.sin(P[:, 1] * 900), 0.005), 0.0045, 220, brush.gold(), bone="head"))
    for i, (dx, dz) in enumerate(((0.0, 0.03), (0.012, 0.0), (0.006, -0.028))):
        top = C + V(0.024 + dx, -0.035, dz)
        n = 4 - (i == 2)
        out.append(sweep("string", [top, top + V(0.004, -0.03 * n - 0.01, 0)], lambda t: (0.0028, 0.0028), brush.gold(), "pin", n=4, ring=5))
        for k in range(n):
            b = ball(0.0125, 0.0135, 0.0125).at(*(top + V(0.003, -0.018 - 0.03 * k, 0)))
            out.append(sculpt("drop", b, 0.0055, 90, brush.cloth((0xFFC2CB, 0xF58AA2, 0xFFF0EC)[k % 3], b, r=0.45), bone="pin"))
    return out


# --- Body ------------------------------------------------------------------------
def torso():
    s = ball(0.142, 0.15, 0.125).at(0, 0.5, 0).on("spine")
    s = s.join(ball(0.128, 0.13, 0.112).at(0, 0.65, -0.004).on("chest"), 0.08)
    s = s.join(ball(0.15, 0.11, 0.135).at(0, 0.42, 0).on("hips"), 0.06)
    return s.join(limb((0.04, 0.725, 0), (0.112, 0.702, 0), 0.06, 0.066).mirror().on("chest"), 0.05)


def body_parts():
    out = []
    T = torso()
    seam = lambda P: P[:, 0] * 0.86 - (P[:, 1] - 0.56) * 0.52
    front = T.push(lambda P: 0.006 * step(-0.006, 0.006, seam(P)) * step(0.0, 0.05, P[:, 2]))
    out.append(sculpt("torso", T, 0.0085, 1200, silk(front, lambda P: (P[:, 0] + P[:, 2] * 0.5, P[:, 1]), 3, fade=lambda P: 0 * P[:, 0] + 0.1), soft=0.05, fine=front, hide=[ball(0.3).at(0, 1.14, 0)]))
    neck = limb((0, 0.72, 0.0), (0, 0.9, 0.0), 0.068, 0.062)
    out.append(sculpt("neck", neck, 0.009, 300, brush.skin(SKIN, 0xE8705C, []), bone="neck", hide=[T.grow(-0.03), skull().grow(-0.03)]))

    def lay(pts, off):
        P = bezier(pts, 24)
        for _ in range(8):
            P = P - T.grad(P) * (T.f(P) - off)[:, None]
        return P

    for k, (pts, off, c, w) in enumerate((
        ([(-0.098, 0.8, -0.05), (-0.09, 0.745, 0.075), (-0.035, 0.65, 0.12), (0.035, 0.555, 0.125)], 0.003, 0xF6E9D2, 0.019),
        ([(0.098, 0.8, -0.05), (0.09, 0.745, 0.075), (0.035, 0.65, 0.12), (-0.035, 0.555, 0.125)], 0.009, 0xF6E9D2, 0.019),
        ([(-0.115, 0.785, -0.05), (-0.108, 0.72, 0.07), (-0.055, 0.62, 0.12), (0.01, 0.54, 0.125)], 0.007, 0xB51F33, 0.022),
        ([(0.115, 0.785, -0.05), (0.108, 0.72, 0.07), (0.055, 0.62, 0.12), (-0.01, 0.54, 0.125)], 0.014, 0xB51F33, 0.022),
    )):
        path = lay(pts, off)
        out.append(sweep(f"collar{k}", path, lambda t, w=w: (w, 0.0075), brush.cord(c, 2, 0.6), lambda P: sdf.weights(T.tags, P, 0.05), n=24, ring=8, up=tuple(T.grad(path)[11]), power=3))
    nape = ring(0.105, 0.016, 0.075).squash(1, 1.6, 1).at(0, 0.782, -0.03, r=(-22, 0, 0)).cut(half((0, 0, -1), 0.03), 0.01)
    out.append(sculpt("nape", nape, 0.007, 420, brush.cloth(0xF6E9D2, nape), bone="chest"))

    # Skirt of the furisode: an open bell that the legs can push about.
    ang = lambda P: np.arctan2(P[:, 0], P[:, 2])

    def pleat(P):
        k = step(0.42, 0.12, P[:, 1])
        a = ang(P)
        return k * (0.011 * np.sin(a * 7 + 0.6 + noise(P, 3) * 2) + 0.006 * np.sin(a * 15 + 1))

    bell = tube([(0, 0.5, 0), (0, 0.4, 0), (0, 0.27, 0), (0, 0.14, 0), (0, 0.0, 0)], [0.142, 0.168, 0.205, 0.232, 0.25]).squash(1, 1, 0.93)
    room = tube([(0, 0.32, 0), (0, 0.2, 0), (0, 0.1, 0), (0, -0.05, 0)], [0.12, 0.175, 0.205, 0.235]).squash(1, 1, 0.93)
    lap = lambda P: ang(P) - 0.16 - (P[:, 1] - 0.1) * 0.4  # edge of the overlapping panel
    over = lambda P: 0.008 * step(-0.02, 0.02, lap(P)) * step(1.6, 1.0, ang(P)) * step(0.0, 0.05, P[:, 2])
    plain = bell.push(pleat, 0.02).push(over, 0.01).cut(half((0, 1, 0), 0.075), 0.006).cut(room, 0.006)

    def follow(P):
        y = P[:, 1]
        t = step(0.45, 0.16, y) * 0.92
        l = step(-0.13, 0.13, P[:, 0])
        s = step(0.27, 0.1, y) * 0.55
        return {"hips": 1 - t, "legL": t * l * (1 - s), "legR": t * (1 - l) * (1 - s), "shinL": t * l * s, "shinR": t * (1 - l) * s}

    fade = lambda P: step(0.42, 0.1, P[:, 1])
    hem = lambda P: step(0.098, 0.092, P[:, 1])
    out.append(sculpt("bell", plain, 0.0078, 3000, silk(plain, lambda P: (ang(P) * 0.2, P[:, 1]), 5, hem=hem, fade=fade), weigh=follow, dens=1.15))
    under = room.grow(-0.001).push(pleat, 0.02).cut(half((0, 1, 0), 0.05), 0.006).cut(room.grow(-0.016).push(pleat, 0.02), 0.004)
    out.append(sculpt("under", under, 0.0082, 1100, brush.cloth(0xF8E3DC, under, dark=0xC98A8E), weigh=follow, dens=0.6, hide=[]))

    # Obi: woven gold with a lattice of little diamonds.
    band = drum(0.176, 0.15, 0.018, 0.166).squash(1, 1, 0.92).at(0, 0.487, 0.0)

    def brocade(P, N, col, r, m):
        u, v = ang(P) * 0.17, P[:, 1]
        a, b = (u + v) * 27, (u - v) * 27
        k = np.minimum(np.abs(a % 1 - 0.5), np.abs(b % 1 - 0.5))
        core = np.maximum(np.abs(a % 1 - 0.5), np.abs(b % 1 - 0.5))
        col = mixc(col, rgb(0x9A5B1C), step(0.05, 0.02, k) * 0.7)
        cell = (np.floor(a) + np.floor(b)) % 3
        col = mixc(col, rgb(0xC2374A), step(0.24, 0.19, core) * (cell == 0))
        col = mixc(col, rgb(0x2E6F73), step(0.24, 0.19, core) * (cell == 1))
        edge = np.maximum(step(0.546, 0.551, v), step(0.428, 0.423, v))
        col = mixc(col, rgb(0xFFF0C8), edge * 0.7)
        return col, r, m + 0.35

    out.append(sculpt("obi", band, 0.0075, 800, brush.cloth(GOLD, band, dark=0x8A4B18, light=0xFFD98A, r=0.5, extra=brocade), bone="spine", dens=1.3, hide=[T.grow(-0.012)]))
    cordr = ring(0.177, 0.0085).squash(1, 1, 0.92).at(0, 0.488, 0)
    cordr = cordr.join(ball(0.02, 0.017, 0.014).at(0, 0.488, 0.168), 0.003)
    out.append(sculpt("obijime", cordr, 0.0062, 640, brush.cloth(0x2E8A86, cordr, light=0x7FD6CB, r=0.6), bone="spine"))
    # Butterfly bow.
    paint = brush.cloth(GOLD, band, dark=0x8A4B18, light=0xFFD98A, r=0.5, extra=lambda P, N, c, r, m: (mixc(c, rgb(0xC2374A), step(0.012, 0.006, np.abs((P[:, 1] * 9 + P[:, 0] * np.sign(P[:, 0]) * 3) % 1 - 0.5) * 0.1)), r, m + 0.35))
    for s in (1, -1):
        wing = ball(0.115, 0.07, 0.036).at(0.105 * s, 0.545, -0.21, r=(0, 18 * s, 24 * s)).cut(limb((0.05 * s, 0.53, -0.265), (0.2 * s, 0.6, -0.25), 0.022, 0.045), 0.02)
        wing = wing.push(lambda P: 0.004 * np.sin(np.abs(P[:, 0]) * 20 + P[:, 1] * 90), 0.01)
        out.append(sculpt("wing", wing, 0.0078, 700, paint, bone="bow"))
        ctrl = [(0.02 * s, 0.5, -0.2), (0.06 * s, 0.42, -0.23), (0.085 * s, 0.31, -0.25)]
        out.append(sweep("btail", ctrl, lambda t: (0.032 + 0.016 * t, 0.007), paint, "tailL" if s > 0 else "tailR", n=9, ring=8, up=(0, 0, -1), power=3.2))
    kn = box(0.062, 0.075, 0.05, 0.02).at(0, 0.52, -0.2)
    out.append(sculpt("bknot", kn, 0.0075, 300, paint, bone="bow"))
    return out


def arm_parts():
    end = E + (W - E) * 0.8
    sleeve = limb(S, E, 0.072, 0.07).on("armL").join(limb(E, end, 0.068, 0.07).on("foreL"), 0.03)

    def bag(P):
        # Hanging pouch between elbow and wrist.
        q = P - V(0.262, 0.0, 0.004)
        y = P[:, 1]
        top = 0.56 - (P[:, 0] - 0.25) * 1.05
        w = 0.072 + 0.012 * step(0.5, 0.25, y)
        t = 0.034 + 0.012 * step(0.3, 0.55, y)
        d = np.stack([np.abs(q[:, 0] + (0.5 - y) * 0.05) - w + 0.026, np.maximum(0.262 - y, y - top) + 0.026], 1)
        a = np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - 0.026
        e = np.stack([a + 0.014, np.abs(q[:, 2]) - t + 0.014], 1)
        return np.sqrt((np.maximum(e, 0) ** 2).sum(1)) + np.minimum(e.max(1), 0) - 0.014

    pouch = sdf.Shape(bag, (0.15, 0.25, -0.06), (0.38, 0.6, 0.07))

    def crease(P):
        w = noise(P, 7, 6) * 3
        return 0.005 * np.sin(P[:, 2] * 60 + P[:, 1] * 22 + w) * step(0.55, 0.35, P[:, 1]) + 0.004 * np.sin((P - E) @ arm * 95 + w) * step(0.5, 0.6, P[:, 1])

    whole = sleeve.join(pouch, 0.035)
    plain = whole.cut(half(-arm, -float(arm @ end)), 0.006).cut(limb(E + arm * 0.05, end + arm * 0.06, 0.05, 0.062), 0.006)
    fine = plain.push(crease)

    def sway(P):
        w = sdf.weights(sleeve.tags, P, 0.035)
        t = step(0.5, 0.41, P[:, 1] + (P[:, 0] - 0.27) * 0.6)
        b = step(0.42, 0.31, P[:, 1])
        out = {k: v * (1 - t) for k, v in w.items()}
        out["slvL"] = t * (1 - b)
        out["slwL"] = t * b
        return out

    fade = lambda P: step(0.56, 0.3, P[:, 1])
    lining = lambda P: step(0.012, 0.007, (end - P) @ arm)
    lo = [sculpt("sleeve", plain, 0.0074, 2000, silk(fine, lambda P: (P[:, 0], P[:, 1]), 11, hem=lambda P: np.maximum(step(0.273, 0.268, P[:, 1]), lining(P)), fade=fade), weigh=sway, fine=fine, hide=[torso().grow(-0.02)], dens=1.1)]
    fore = limb(E + (W - E) * 0.35, W + arm * 0.02, 0.043, 0.037).on("foreL")
    R = lambda r: r * HS
    fa = limb(h(0.022, 0.05, 0.002), h(0.023, 0.082, 0), R(0.0148), R(0.0138)).join(limb(h(0.001, 0.05, 0.004), h(0.001, 0.086, 0.002), R(0.015), R(0.014)), 0.004).on("faL")
    fa = fa.join(limb(h(0.023, 0.084, 0), h(0.022, 0.108, -0.006), R(0.0138), R(0.0118)).join(limb(h(0.001, 0.088, 0.002), h(0.001, 0.115, -0.005), R(0.014), R(0.012)), 0.004).on("fbL"), 0.006)
    ga = limb(h(-0.02, 0.05, 0.003), h(-0.021, 0.08, 0), R(0.0145), R(0.0135)).join(limb(h(-0.039, 0.043, 0), h(-0.042, 0.068, -0.003), R(0.0132), R(0.0122)), 0.004).on("gaL")
    ga = ga.join(limb(h(-0.021, 0.082, 0), h(-0.021, 0.106, -0.006), R(0.0135), R(0.0115)).join(limb(h(-0.042, 0.07, -0.003), h(-0.043, 0.088, -0.008), R(0.0122), R(0.0102)), 0.004).on("gbL"), 0.006)
    th = limb(h(0.028, 0.012, -0.008), h(0.055, 0.045, -0.018), R(0.017), R(0.013)).on("thL")
    palm = box(0.084 * HS, 0.075 * HS, 0.046 * HS, 0.021 * HS).at(*h(-0.006, 0.026, -0.002), r=HAND).on("handL")
    # Wrist and forearm belong to the same piece: two pieces would show a dark line where they meet.
    hand = palm.join(fa, 0.006).join(ga, 0.006).join(th, 0.016).join(ball(0.032).at(*W).on("handL"), 0.03).join(fore, 0.03)
    tips = [V(*h(*p)) for p in ((0.022, 0.112, 0.004), (0.001, 0.119, 0.005), (-0.021, 0.11, 0.004), (-0.043, 0.09, 0.002))]
    lo.append(sculpt("hand", hand, 0.005, 1500, brush.skin(SKIN, 0xF0706A, [(tuple(t), 0.012, 0.35) for t in tips], hand, 0.5), soft=0.006, dens=1.2))
    return lo


def leg_parts():
    leg = limb(HIP + V(-0.01, -0.02, 0), KNEE + V(-0.006, 0, 0), 0.07, 0.056).on("legL").join(limb(KNEE + V(-0.006, 0, 0), ANK + V(-0.006, 0.01, 0), 0.055, 0.04).on("shinL"), 0.03)
    lo = [sculpt("leg", leg, 0.009, 420, brush.cloth(0xF8E3DC, leg, dark=0xC98A8E), soft=0.04, dens=0.4)]
    foot = ball(0.047, 0.044, 0.055).at(0.094, 0.062, -0.008).join(ball(0.05, 0.034, 0.062).at(0.098, 0.054, 0.05), 0.05).on("footL")
    foot = foot.join(limb(ANK + V(-0.006, 0.03, 0), ANK + V(-0.006, -0.01, 0), 0.043).on("footL"), 0.02)
    foot = foot.join(ball(0.044, 0.031, 0.037).at(0.098, 0.051, 0.084).on("toeL"), 0.03).cut(half((0, 1, 0), 0.026), 0.01)
    foot = foot.cut(limb((0.08, 0.075, 0.088), (0.081, 0.05, 0.14), 0.0045), 0.008)
    lo.append(sculpt("tabi", foot, 0.0065, 760, brush.cloth(0xFBF6EE, foot, dark=0xB8A9A8, light=0xFFFFFF), soft=0.03))

    def sole_f(P):
        q = P - V(0.097, 0.014, 0.03)
        a = ((np.abs(q[:, 0]) / 0.056) ** 2.5 + (np.abs(q[:, 2]) / 0.106) ** 2.5 + 1e-9) ** (1 / 2.5) - 1
        d = np.stack([a * 0.056 + 0.004, np.abs(q[:, 1]) - 0.014 + 0.004], 1)
        return np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - 0.004

    sole = sdf.Shape(sole_f, (0.035, -0.002, -0.08), (0.16, 0.032, 0.14))
    sole = sdf.Shape(sole.f, sole.lo, sole.hi, [("footL", box(0.2, 0.05, 0.15).at(0.098, 0.012, -0.02).f), ("toeL", box(0.2, 0.05, 0.09).at(0.098, 0.012, 0.105).f)])
    zori = brush.lacquer(0xB51F33, sole, 0.3)

    def two(P, N):
        c, r, m = zori(P, N)
        t = step(0.0225, 0.0235, P[:, 1])
        return mixc(c, rgb(0xE9C57A), t), r + 0.4 * t, m

    lo.append(sculpt("zori", sole, 0.0062, 480, two, soft=0.02))
    for s in (-1, 1):
        lo.append(sweep("thong", [(0.081, 0.072, 0.098), (0.094 + 0.03 * s, 0.088, 0.055), (0.097 + 0.05 * s, 0.03, 0.005)], lambda t: (0.0085, 0.0055), brush.cord(0xD02D34, 10, 0.6), "footL", n=9, ring=6, up=(0, 1, 0)))
    return lo


def build():
    a, l = arm_parts(), leg_parts()
    return shift(head_parts(), (0, DROP, 0)) + body_parts() + a + mirrored(a) + l + mirrored(l)


if __name__ == "__main__":
    import sys

    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    out = sys.argv[2] if len(sys.argv) > 2 else "public/stage"
    # Under the chin, where the head meets the neck: it opens when she throws her head back.
    throat = lambda P: 0.7 * step(0.13, 0.08, np.hypot(P[:, 0], P[:, 2])) * step(0.7, 0.74, P[:, 1]) * step(0.9, 0.86, P[:, 1])
    figure("princess", build(), BONES, size, out=out, opens=throat)
