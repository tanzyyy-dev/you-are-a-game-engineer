"""Things nobody ordered: what the house, the enemy and the camera crew bring along when the film
goes wrong. One small file, fetched only by the teams that have a use for it.

  ~/.cache/game-forge/bl/bin/python scripts/forge/gags.py [outdir [name ...]]
"""
import sys

import numpy as np

import kit
import sdf
from build import Set
from kit import lathe, mixc, rgb, sculpt, sweep
from props import begin, blade, spear
from sdf import F, V, ball, box, fbm, half, limb, noise, norm, slab, step

TIP = 2.04  # how tall a spear stands
one = lambda P: {"a": np.ones(len(P), F)}


def rod(name, C, R, n=8, up=(0, 0, 1), flat=1.0):
    """A round rod through the points C with the radii R. There is a ring at each of them, so that
    a colour can end exactly there."""
    C = np.asarray(C, F)
    R = np.broadcast_to(np.asarray(R, F), (len(C),))
    _, side, ups = kit.frames(C, up)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    P = (C[:, None] + (np.cos(a)[None, :, None] * side[:, None] + np.sin(a)[None, :, None] * ups[:, None] * flat) * R[:, None, None]).reshape(-1, 3)
    m = len(C)
    T = kit.tris(np.array([[k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j] for k in range(m - 1) for j in range(n)]))
    P = np.concatenate([P, C[:1], C[-1:]])
    e = (m - 1) * n
    T = np.concatenate([T, [[m * n, (j + 1) % n, j] for j in range(n)], [[m * n + 1, e + j, e + (j + 1) % n] for j in range(n)]])
    N = kit.smooth_normals(P, T)
    if ((N[: m * n] * (P[: m * n] - np.repeat(C, n, 0))).sum(1)).mean() < 0:
        T, N = T[:, ::-1], -N
    return kit.Part(name, P, T, N, one(P), None)


def bead(at, r, n=8, m=5, squash=(1, 1, 1)):
    """A small ball."""
    a = np.linspace(0, np.pi, m + 1)
    b = np.linspace(0, 2 * np.pi, n, endpoint=False)
    N = np.array([(np.sin(p) * np.cos(q), np.cos(p), np.sin(p) * np.sin(q)) for p in a[1:-1] for q in b] + [(0, 1, 0), (0, -1, 0)], F)
    k = (m - 1) * n
    T = [t for i in range(m - 2) for j in range(n) for t in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))]
    T += [(k, (j + 1) % n, j) for j in range(n)] + [(k + 1, (m - 2) * n + j, (m - 2) * n + (j + 1) % n) for j in range(n)]
    T = np.array(T)
    P = N * r * V(*squash)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    if (fn * N[T].mean(1)).sum() < 0:
        T = T[:, ::-1]
    return kit.Part("bead", P + V(*at), T, norm(N / V(*squash)), one(P), None)


def eye(s, at, r, out, look=(0, 0.02, 1), mat="lacquer", n=10, m=6):
    """White, black, and a spark: enough to be looked at by. out: which way the white bulges."""
    at, d = V(*at), norm(V(*look) + V(*out) * 0.25)
    s.solid(bead(at, r, n, m), mat, 0xFFFFFF, vary=0)
    s.solid(bead(at + d * r * 0.5, r * 0.62, n, m), mat, 0x0D0A0C, vary=0)
    s.solid(bead(at + d * r * 0.98 + V(0, 1, 0) * r * 0.3 + V(*out) * r * 0.1, r * 0.17, 5, 3), "lamp", 0xFFFFFF, vary=0)


# --- Brown Intelligence ------------------------------------------------------------------------
def swirl(turns=3.1, R=0.105, H=0.2, r=0.052, seg=44, ring=8, at=(0, 0, 0), k=1.0):
    """Something that has been put down in rings, thick below and curled to a point."""
    u = np.linspace(0, 1, seg)
    w, q = u * turns * 2 * np.pi, R * (1 - u) ** 0.82
    C = np.stack([np.cos(w) * q, r * 0.92 + H * u**1.08, np.sin(w) * q], 1)
    tip = np.clip((u - 0.9) / 0.1, 0, 1)
    C[:, 0] += 0.2 * R * tip**2  # the curl at the very top
    e = np.clip(u * seg / (seg / 22), 0, 1)
    thick = r * np.sqrt(1 - (1 - e) ** 2) * (1 - 0.62 * u) * np.where(u > 0.9, np.maximum(0.03, (1 - tip) ** 0.7), 1) * (1 + 0.035 * np.sin(u * 61))
    return rod("swirl", C * k + V(*at), np.maximum(thick, r * 0.02) * k, ring, (0, 1, 0), 0.94)


def fired(dark, mid, light):
    """Three days in the kiln: deep in the folds, bright along the backs."""
    d, m, l = rgb(dark), rgb(mid), rgb(light)

    def paint(P, N):
        c = mixc(np.broadcast_to(d, P.shape), m, step(-0.95, 0.35, N[:, 1]))
        return np.clip(mixc(c, l, step(0.45, 1.0, N[:, 1]) * 0.45) * (0.94 + 0.12 * noise(P, 21, 3))[:, None], 0, 1)

    return paint


BROWN, BRIGHT = fired(0x2E1608, 0x7B4A1D, 0xB27A3A), fired(0x8A5410, 0xE8AC3C, 0xFFE59A)


def spearcoil(s):
    spear(s, "spearcoil")
    s.solid(swirl(at=(0, TIP - 0.07, 0), k=0.92), "lacquer", paint=BROWN)


def spearcoil1(s):
    """The one that will be looked at from close by."""
    spear(s, "spearcoil1")
    s.solid(swirl(at=(0, TIP - 0.075, 0), k=1.02, seg=170, ring=16), "lacquer", paint=BROWN)


def goldcoil(s):
    begin(s, "goldcoil")
    s.solid(swirl(3.2, 0.62, 0.98, 0.3, 190, 20), "gold", paint=BRIGHT)


# --- Handrail Institute ------------------------------------------------------------------------
def spearball(s):
    """Like the balls on the feet of school chairs."""
    spear(s, "spearball")
    c, r = V(0, TIP - 0.02, 0), 0.088
    s.solid(bead(c, r, 18, 12), "cloth", 0xD6EB3C, vary=0)
    a = np.linspace(0, 2 * np.pi, 41)
    seam = norm(np.stack([np.cos(a) + 0.42 * np.cos(3 * a), np.sin(a) - 0.42 * np.sin(3 * a), 1.25 * np.sin(2 * a)], 1).astype(F)) * (r + 0.0005) + c
    s.solid(sweep("seam", seam, lambda t: (0.0052, 0.0026), None, "a", n=44, ring=5, cap=False), "cloth", 0xFFFFFF, vary=0)


# --- Wild Computing ----------------------------------------------------------------------------
def both_sides(p):
    return kit.Part(p.name, np.concatenate([p.P, p.P - p.N * 0.0008]), np.concatenate([p.T, p.T[:, ::-1] + len(p.P)]), np.concatenate([p.N, -p.N]), one(np.zeros(2 * len(p.P))), None)


def spot(at, u, a, ru, ra, m=6, rings=1):
    """A stain on something long: at(lengths, angles) tells where its skin is, and which way is out."""
    q = np.array([(0, 0)] + [(np.cos(t) * ra * k / rings, np.sin(t) * ru * k / rings) for k in range(1, rings + 1) for t in np.linspace(0, 2 * np.pi, m, endpoint=False)], F)
    P, n = at(u + q[:, 1], a + q[:, 0])
    P = P + n * 0.0014
    T = [(0, 1 + j, 1 + (j + 1) % m) for j in range(m)]
    for k in range(rings - 1):
        i = 1 + k * m
        T += [t for j in range(m) for t in ((i + j, i + m + j, i + m + (j + 1) % m), (i + j, i + m + (j + 1) % m, i + (j + 1) % m))]
    T = np.array(T)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    return P, (T if (fn * n[0]).sum() > 0 else T[:, ::-1]), n


def freckle(shape, c, r, m=8):
    """The same on something sculpted: whatever lies nearest to c."""
    c = sdf.snap(shape, c[None], 0.01, 12)
    n = shape.grad(c, 0.001)[0]
    x = norm(np.cross(n, V(0.2, 0.3, 1)))
    a = np.linspace(0, 2 * np.pi, m, endpoint=False)[:, None]
    P = sdf.snap(shape, np.concatenate([c, c + r * (np.cos(a) * x + np.sin(a) * np.cross(n, x))]).astype(F), 0.004)
    T = np.array([(0, 1 + j, 1 + (j + 1) % m) for j in range(m)])
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    N = shape.grad(P, 0.001)
    return P + N * 0.0011, (T if (fn * n).sum() > 0 else T[:, ::-1]), N


def together(name, bits):
    base = np.cumsum([0] + [len(b[0]) for b in bits])
    P, T, N = np.concatenate([b[0] for b in bits]), np.concatenate([b[1] + k for b, k in zip(bits, base)]), np.concatenate([b[2] for b in bits])
    return kit.Part(name, P.astype(F), T, N.astype(F), one(P), None)


def spine(y):
    """How a garden eel stands: a lazy line, then a sudden interest in something."""
    y = np.asarray(y, F)
    k = np.clip((y - 1.8) / 0.24, 0, 1)
    return np.stack([0.014 * np.sin(y * 3.4), y - 0.045 * k**2, -0.012 * np.sin(y * 2.6) + 0.115 * k**1.7], 1)


def eel(s, name="eel", striped=False):
    begin(s, name)
    r = np.random.default_rng(5)
    if striped:
        edge = [v for y in np.arange(0.548, 1.98, 0.088) for v in (y, y + 0.002, y + 0.044, y + 0.046)]
        y = np.array([0, *edge, 2.02])
        dyed = np.array([False] + [False, True, True, False] * (len(edge) // 4) + [False])

        def skin(P, N):
            """Every ring of points lies in a plane of its own; ask that, not the height."""
            along = kit.frames(C, (0, 0, 1))[0]
            d = P[:, None] - C[None]
            k = np.argmin(np.where((d * d).sum(2) < 0.006, np.abs((d * along[None]).sum(2)), 9), 1)
            return np.where(dyed[k][:, None], rgb(0xF27A1A), rgb(0xFFF3DC))

    else:
        y = np.concatenate([[0, 0.45], np.linspace(0.6, 1.78, 9), np.linspace(1.83, 2.03, 6)])
        skin = lambda P, N: np.broadcast_to(rgb(0xF5EEDC), P.shape).copy()
    C = spine(y)
    s.solid(rod("body", C, 0.036 + 0.008 * np.clip(y / 0.8, 0, 1), 9), "lacquer", vary=0, paint=skin)
    top = spine([2.035])[0] + V(0, 0.002, 0.02)
    s.solid(bead(top, 0.05, 11, 8, (1, 0.95, 1.28)), "lacquer", 0xF5EEDC if not striped else 0xFFF3DC, vary=0)
    for x in (-1, 1):
        eye(s, top + V(0.031 * x, 0.02, 0.028), 0.0225, (x, 0, 0), (0.12 * x, 0.02, 1), n=8)
    # Not cross. That is how the mouth goes.
    a = np.linspace(0.25, np.pi - 0.25, 7)
    s.solid(sweep("mouth", np.stack([np.cos(a) * 0.012, -0.026 + np.sin(a) * 0.008, 0.0595 - 0.002 * np.abs(np.cos(a))], 1) + top, lambda t: (0.0026, 0.0026), None, "a", n=8, ring=4), "lacquer", 0x6A3B2B, vary=0)
    if striped:
        return
    # Freckles, and three large ones.
    def skin_at(y, A):
        n = np.stack([np.sin(A), 0 * A, np.cos(A)], 1).astype(F)
        return spine(y) + n * 0.0445, n

    marks = [spot(skin_at, y, a, 0.05, 1.0, 10, 3) for y, a in ((1.06, 0.2), (1.42, -0.5), (1.72, 0.3))]
    for _ in range(74):
        z = r.uniform(0.02, 1)
        marks.append(spot(skin_at, 0.62 + 1.2 * z, r.uniform(0, 6.283), r.uniform(0.006, 0.013), r.uniform(0.09, 0.2), 5))
    s.solid(together("spots", marks), "lacquer", 0x2B201C, vary=0)


def eel1(s):
    """The one that comes up under his nose: a face that works from the side as well as from the front."""
    begin(s, "eel1")
    r = np.random.default_rng(11)
    Y0, R, END = 1.79, 0.2, np.radians(84)  # straight up to Y0, then over, into a level gaze
    thick = lambda u: 0.049 + 0.007 * step(0, 0.9, u) - 0.005 * step(1.5, 1.95, u)

    def line(u):
        """Where the body runs at the length u, and which way its belly looks there."""
        u = np.atleast_1d(np.asarray(u, F))
        a, h, lazy = np.clip((u - Y0) / R, 0, END), np.minimum(u, Y0), 1 - step(1.1, 1.75, u)
        return np.stack([0.016 * np.sin(h * 3.4) * lazy, h + R * np.sin(a), R * (1 - np.cos(a)) - 0.014 * np.sin(h * 2.6) * lazy], 1), np.stack([0 * a, -np.sin(a), np.cos(a)], 1).astype(F)

    def length(P):
        """The other way about: which length a point of the skin belongs to."""
        return np.where(P[:, 1] > Y0, Y0 + R * np.arctan2(P[:, 1] - Y0, np.maximum(R - P[:, 2], 1e-3)), P[:, 1])

    def skin_at(u, A):
        C, belly = line(u)
        n = (V(1, 0, 0) * np.sin(A)[:, None] + belly * np.cos(A)[:, None]).astype(F)
        return C + n * thick(u)[:, None], n

    def skin(P, N):
        """Paler in front, as if it had only ever been lit from the side it looks to."""
        back = -(N * line(length(P))[1]).sum(1)
        return mixc(np.broadcast_to(rgb(0xF0E7D4), P.shape), rgb(0xCDBB92), 0.75 * step(0.1, 1.0, back))

    u = np.concatenate([[0, 0.3, 0.5], np.linspace(0.6, Y0, 24), np.linspace(Y0, Y0 + R * END, 13)[1:]])
    s.solid(rod("body", line(u)[0], thick(u), 22), "lacquer", vary=0, paint=skin)

    E = line([Y0 + R * END])[0][0]
    at = lambda x, y, z: E + V(x, y, z)
    head = ball(0.07, 0.066, 0.086).at(*at(0, 0.004, 0.022)).join(ball(0.05, 0.036, 0.052).at(*at(0, -0.01, 0.082)), 0.05).join(ball(0.044, 0.024, 0.052).at(*at(0, -0.043, 0.076)), 0.016)
    top = lambda P, N: mixc(np.broadcast_to(rgb(0xF0E7D4), P.shape), rgb(0xCDBB92), 0.75 * step(0.35, 1.0, N[:, 1]))
    s.solid(sculpt("head", head, 0.0045, 3200, None, bone="a"), "lacquer", vary=0, paint=top)
    for x in (-1, 1):
        c, look = at(0.05 * x, 0.036, 0.05), V(0.6 * x, 0.02, 0.8)
        s.solid(bead(c - look * 0.017, 0.0415, 36, 24), "lacquer", 0x2A1C18, vary=0)  # a rim, or white would sit on white
        eye(s, c, 0.038, (x, 0, 0), look, n=36, m=24)
        s.solid(bead(at(0.014 * x, 0.004, 0.131), 0.0034, 6, 4), "lacquer", 0x2A1C18, vary=0)
        # A fin about the size of a thumbnail. It does what it can.
        fin = ball(0.0045, 0.021, 0.034).at(*(line([Y0 + 0.13])[0][0] + V(0.062 * x, -0.008, -0.012)), r=(-28, -26 * x, 0))
        s.solid(sculpt("fin", fin, 0.003, 220, None, bone="a"), "lacquer", 0xEBCB7A, vary=0)
    # Not cross. That is how the mouth goes.
    b = np.linspace(-1, 1, 25)
    lips = np.stack([0.056 * np.sin(b * 2.0), -0.027 - 0.017 * np.abs(b) ** 2.2, 0.072 + 0.062 * np.cos(b * 2.0)], 1).astype(F) + E
    s.solid(sweep("mouth", sdf.snap(head, lips, 0.004), lambda t: (0.0036, 0.0036), None, "a", n=48, ring=6), "lacquer", 0x2E1512, vary=0)
    # The fin along its back is what says fish.
    m = 150
    u = np.linspace(0.72, Y0 + R * END * 0.86, m)
    C, belly = line(u)
    tall = 0.05 * step(0, 0.09, u[-1] - u) * step(0, 0.35, u - u[0]) * (0.86 + 0.14 * np.abs(np.sin(u * 60)))
    rows = [C - belly * (thick(u) * 0.9)[:, None], C - belly * (thick(u) + tall * 0.55)[:, None] + V(1, 0, 0) * (0.004 * np.sin(u * 23))[:, None], C - belly * (thick(u) + tall)[:, None] + V(1, 0, 0) * (0.011 * np.sin(u * 23))[:, None]]
    P = np.concatenate(rows).astype(F)
    T = kit.tris(np.array([[k * m + j, k * m + j + 1, (k + 1) * m + j + 1, (k + 1) * m + j] for k in range(2) for j in range(m - 1)]))
    rays = lambda P, N: mixc(np.broadcast_to(rgb(0xF6DF9A), P.shape), rgb(0xD98F2E), step(0.25, 0.8, np.sin(length(P) * 190) * 0.5 + 0.5))
    s.solid(both_sides(kit.Part("back", P, T, kit.smooth_normals(P, T), one(P), None)), "lacquer", vary=0, paint=rays)
    marks = [spot(skin_at, y, a, ry, ra, 16, 4) for y, a, ry, ra in ((Y0 + 0.015, 1.5, 0.036, 0.62), (Y0 + 0.015, -1.5, 0.036, 0.62), (1.4, 0.7, 0.05, 0.9), (1.1, -0.6, 0.05, 0.9))]
    for _ in range(170):
        marks.append(spot(skin_at, r.uniform(0.62, Y0 + R * END - 0.05), np.pi + r.normal(0, 1.15), r.uniform(0.005, 0.011), r.uniform(0.1, 0.2), 7))
    for _ in range(26):
        marks.append(freckle(head, at(r.uniform(-0.05, 0.05), 0.07, r.uniform(-0.03, 0.1)), r.uniform(0.0025, 0.0055)))
    s.solid(together("spots", marks), "lacquer", 0x2B201C, vary=0)


# --- Sixth Finger Studio: things to fight with. The guard would be at the origin, the point is up. --
def daikon(s):
    begin(s, "daikon")
    pts = np.array([(0.0, -0.11), (0.05, -0.1), (0.092, -0.04), (0.108, 0.08), (0.114, 0.3), (0.108, 0.6), (0.092, 0.95), (0.062, 1.3), (0.03, 1.6), (0.012, 1.8), (0.002, 1.86)])
    y = np.concatenate([np.linspace(-0.108, 0.1, 9), np.linspace(0.16, 1.5, 24), np.linspace(1.55, 1.86, 9)])
    prof = np.interp(y, pts[:, 1], pts[:, 0])
    prof = np.convolve(np.pad(prof, 1, "edge"), [0.25, 0.5, 0.25], "valid")
    bend = lambda y: np.stack([0.03 * np.sin(y * 1.9) * np.clip(y, 0, 2), y, -0.05 * np.clip(y - 0.7, 0, 2) ** 2], 1)
    prof *= 1 + 0.012 * np.sin(y * 47) + 0.01 * np.sin(y * 83)

    def paint(P, N):
        c = mixc(np.broadcast_to(rgb(0xF8F5EC), P.shape), rgb(0xA9CC5E), step(0.2, -0.05, P[:, 1]))
        ringed = step(0.72, 0.9, np.sin(P[:, 1] * 41 + 3 * noise(P, 6, 1)))
        return np.clip(mixc(c, rgb(0xD9D2BE), ringed * 0.4 * step(0.1, 0.4, P[:, 1])), 0, 1)

    s.solid(rod("root", bend(y), prof, 26), "lacquer", vary=0, paint=paint)
    r = np.random.default_rng(3)
    for i in range(13):
        a = i * 2.4
        out = V(np.cos(a), 0, np.sin(a))
        open_ = 0.1 + 0.03 * i
        L = r.uniform(0.62, 0.9)
        t = np.linspace(0, 1, 7)[:, None]
        stem = V(0, -0.09, 0) + out * 0.03 + V(0, -1, 0) * L * (t - 0.18 * open_ * t**2) + out * L * open_ * t**1.6
        e = V(-out[2], 0, out[0])
        s.solid(both_sides(blade("stem", stem, lambda t: 0.012 * (1 - 0.6 * t), e)), "cloth", 0xC4DE8C, vary=0.03)
        for j in range(8):
            q = 0.22 + 0.78 * j / 7
            c = kit.bezier(stem, 60)[int(q * 59)]
            for sg in (-1, 1):
                d = norm(e * sg + V(0, -0.75, 0) + out * 0.25)
                l = 0.13 * (0.65 + 0.7 * q) * r.uniform(0.85, 1.15)
                u = np.linspace(0, 1, 4)[:, None]
                s.solid(both_sides(blade("leaf", c + d * l * u + out * 0.03 * np.sin(u * 3), lambda t: 0.05 * np.sin(np.pi * min(1, 0.16 + 0.8 * t)) ** 0.8 + 0.001, norm(np.cross(d, out)))), "cloth", 0x4E9A3E if (i + j) % 3 else 0x6DB04A, vary=0.08)


def bream(s):
    """A sea bream, the lucky kind. Held by the tail."""
    begin(s, "bream")
    b = ball(0.1, 0.6, 0.27).at(0, 0.98, 0).join(ball(0.098, 0.3, 0.25).at(0, 1.28, -0.02), 0.12)
    b = b.join(limb((0, 0.5, 0), (0, -0.05, 0), 0.075, 0.034), 0.16).squash(1, 1, 1)
    fine = b.cut(ball(0.3, 0.05, 0.1).at(0, 1.6, 0.07, r=(28, 0, 0)), 0.02)

    def hide(P, N):
        back = step(0.1, -0.13, P[:, 2] + 0.05 * np.sin(P[:, 1] * 4))
        c = mixc(np.broadcast_to(rgb(0xFFE3D6), P.shape), rgb(0xE2432F), 0.18 + 0.82 * back)
        # Scales in rows, and a gill.
        row = np.floor(P[:, 1] * 24)
        k = np.abs(np.mod(P[:, 1] * 24, 1) - 0.5) + np.abs(np.mod(P[:, 2] * 24 + 0.5 * (row % 2), 1) - 0.5)
        c = mixc(c, rgb(0xFF9A84), step(0.75, 0.95, k) * 0.35 * step(1.25, 1.18, P[:, 1]))
        d = np.hypot(P[:, 1] - 1.42, P[:, 2] + 0.02)
        c = mixc(c, rgb(0xA31F18), step(0.028, 0.012, np.abs(d - 0.24)) * step(1.36, 1.3, P[:, 1]) * 0.8)
        dots = step(0.86, 0.93, noise(P, 17, 4)) * back * step(1.2, 1.1, P[:, 1])
        return np.clip(mixc(c, rgb(0x8FD8F2), dots * 0.9), 0, 1)

    s.solid(sculpt("fish", fine, 0.018, 4200, None, bone="a"), "lacquer", vary=0, paint=hide)
    turn = (0, -90, 0)  # drawn in the plane of the fish: x is towards its belly
    fin = lambda P, N: np.clip(mixc(np.broadcast_to(rgb(0xD93A28), P.shape), rgb(0xFF9A7A), 0.5 + 0.5 * np.sin(np.arctan2(P[:, 2], P[:, 1] + 0.35) * 46)), 0, 1)
    tail = [(-0.05, 0.02), (0.05, 0.02), (0.13, -0.22), (0.34, -0.56), (0.12, -0.45), (0, -0.38), (-0.12, -0.45), (-0.34, -0.56), (-0.13, -0.22)]
    s.solid(sculpt("tail", slab(tail, 0.03, 0.01).at(0, 0, 0, r=turn), 0.014, 520, None, bone="a"), "lacquer", vary=0, paint=fin)
    spines = [(-0.18, 1.42)] + [p for k in range(8) for p in ((-0.42 + 0.018 * k - 0.02 * (k == 0), 1.36 - k * 0.09), (-0.33 + 0.012 * k, 1.315 - k * 0.09))] + [(-0.12, 0.55)]
    s.solid(sculpt("dorsal", slab(spines[::-1], 0.022, 0.006).at(0, 0, 0, r=turn), 0.013, 620, None, bone="a"), "lacquer", vary=0, paint=fin)
    s.solid(sculpt("anal", slab([(0.13, 0.86), (0.36, 0.72), (0.27, 0.6), (0.3, 0.52), (0.08, 0.46)], 0.022, 0.006).at(0, 0, 0, r=turn), 0.013, 200, None, bone="a"), "lacquer", vary=0, paint=fin)
    for x in (-1, 1):
        p = sculpt("side", slab([(0, 0), (0.1, -0.03), (0.14, -0.26), (0.02, -0.16)], 0.018, 0.006).at(0.1 * x, 1.2, 0.02, r=(0, -90 + 28 * x, 14 * x)), 0.012, 200, None, bone="a")
        s.solid(p, "lacquer", vary=0, paint=fin)
        eye(s, (0.075 * x, 1.42, -0.07), 0.05, (x, 0, 0), (x, 0.0, 0.06), n=12)
    s.solid(sweep("lip", [(0.055, 1.545, 0.1), (0, 1.6, 0.075), (-0.055, 1.545, 0.1)], lambda t: (0.02, 0.016), None, "a", n=10, ring=7), "lacquer", 0xF3B7A2, vary=0)


def umbrella(s):
    """An oiled paper umbrella, open: a white ring on red."""
    begin(s, "umbrella")
    n, R, top, rim = 48, 0.66, 1.36, 1.05
    rad = np.sort(np.concatenate([[0.0, 0.05], np.linspace(0.12, R, 11), [v * R + e for v in (0.5, 0.72) for e in (-0.001, 0.001)]]))
    y = rim + (top - rim) * (1 - (rad / R) ** 1.25)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    sag = 1 - 0.022 * (1 - np.abs(np.cos(a * 12))) # paper dips between the ribs
    P = np.concatenate([np.stack([np.cos(a) * r * (1 - (1 - sag) * r / R), np.full(n, h) - 0.6 * (1 - sag) * r, np.sin(a) * r * (1 - (1 - sag) * r / R)], 1) for r, h in zip(rad, y)]).astype(F)
    T = kit.tris(np.array([[k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j] for k in range(len(rad) - 1) for j in range(n)]))
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    T = T[np.linalg.norm(fn, axis=1) > 1e-10]
    N = kit.smooth_normals(P, T)
    if N[:, 1].mean() < 0:
        T, N = T[:, ::-1], -N

    def janome(P, N):
        d, dip = np.hypot(P[:, 0], P[:, 2]) / R, 0.022 * (1 - np.abs(np.cos(np.arctan2(P[:, 2], P[:, 0]) * 12)))
        r = d
        for _ in range(4):
            r = d / (1 - dip * r)
        c = np.where(((r > 0.5) & (r < 0.72))[:, None], rgb(0xFBF3DE), rgb(0xC22B22))
        return np.where((r < 0.12)[:, None], rgb(0x2A1A18), c)

    s.solid(kit.Part("canopy", P, T, N, one(P), None), "lacquer", vary=0, paint=janome)
    s.solid(kit.Part("lining", P - N * 0.004, T[:, ::-1], -N, one(P), None), "paper", vary=0, paint=lambda P, N: janome(P, N) * 0.8 + 0.12)
    for k in range(12):
        d = V(np.cos(k * np.pi / 6), 0, np.sin(k * np.pi / 6))
        s.solid(sweep("rib", [d * 0.03 + V(0, top - 0.02, 0), d * 0.34 + V(0, rim + 0.165, 0), d * (R + 0.012) + V(0, rim - 0.008, 0)], lambda t: (0.006, 0.006), None, "a", n=6, ring=4), "wood", 0xD8B070, vary=0)
        s.solid(sweep("stay", [d * 0.035 + V(0, 0.82, 0), d * 0.33 + V(0, rim + 0.15, 0)], lambda t: (0.005, 0.005), None, "a", n=2, ring=4), "wood", 0xC99B58, vary=0)
    s.solid(sweep("pole", [(0, -0.72, 0), (0, top + 0.05, 0)], lambda t: (0.021, 0.021), None, "a", n=3, ring=10), "wood", 0x8A5A32, vary=0)
    s.solid(lathe("runner", [(0, 0.78), (0.04, 0.78), (0.04, 0.86), (0, 0.86)], None, "a", 12), "wood", 0x5A3620, vary=0)
    s.solid(sweep("grip", [(0, -0.7, 0), (0, -0.05, 0)], lambda t: (0.028, 0.028), None, "a", n=3, ring=10), "straw", 0xC49A5A, vary=0)


# --- Second Thoughts, Handrail: what they wear and what they take home ------------------------------
def kasa(s):
    """A monk's sedge hat; its brim is at y = 0."""
    begin(s, "kasa")
    R, H = 0.66, 0.36
    prof = [(0, H + 0.012), (0.05, H), (0.2, H * 0.79), (0.38, H * 0.5), (0.55, H * 0.2), (R, 0.0)]
    weave = lambda P, N: np.clip(np.broadcast_to(rgb(0xE8CC8A), P.shape) * (0.82 + 0.16 * np.sin(np.hypot(P[:, 0], P[:, 2]) * 150) + 0.08 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 60))[:, None], 0, 1)
    y = np.linspace(0, 1, 34)
    fine = [(float(np.interp(t, np.linspace(0, 1, 6), [p[0] for p in prof])), float(np.interp(t, np.linspace(0, 1, 6), [p[1] for p in prof]))) for t in y]
    s.solid(lathe("top", fine, None, "a", 40), "straw", vary=0, paint=weave)
    s.solid(lathe("under", [(r, h - 0.014) for r, h in fine[::-1]], None, "a", 40), "straw", vary=0, paint=lambda P, N: weave(P, N) * 0.62)
    s.solid(sweep("hem", [(np.cos(a) * R, -0.006, np.sin(a) * R) for a in np.linspace(0, 2 * np.pi, 33)], lambda t: (0.013, 0.013), None, "a", n=64, ring=6, cap=False), "straw", 0xB98D48, vary=0)


def bundle(s):
    """Lunch box, wrapped; its bottom is at y = 0 and it is carried by the knot."""
    begin(s, "bundle")
    b = box(0.44, 0.27, 0.32, 0.07).at(0, 0.135, 0).push(lambda P: 0.012 * np.sin(P[:, 0] * 23 + P[:, 2] * 9) * step(0.12, 0.27, P[:, 1]), 0.02)
    b = b.join(limb((0, 0.25, 0), (0, 0.32, 0), 0.07, 0.045), 0.08)
    ears = limb((0.02, 0.33, 0), (0.16, 0.43, 0.02), 0.035, 0.05).squash(1, 1, 0.55).join(ball(0.075, 0.05, 0.025).at(0.17, 0.44, 0.012, r=(0, 0, 38)), 0.04)
    b = b.join(ears, 0.03).join(ears.at(0, 0, 0, r=(0, 180, 0)), 0.03).join(ball(0.05, 0.042, 0.045).at(0, 0.34, 0), 0.02)
    green = lambda P, N: np.clip(np.broadcast_to(rgb(0x1F7A4C), P.shape) * (0.72 + 0.4 * step(-0.5, 0.9, N[:, 1]) + 0.1 * (fbm(P, 9, 2) - 0.5))[:, None], 0, 1)
    s.solid(sculpt("cloth", b, 0.014, 2400, None, bone="a"), "cloth", vary=0, paint=green)
    # The old thief's pattern: vines that curl.
    r = np.random.default_rng(2)
    for f in range(14):
        a = r.uniform(0, 6.283)
        c = V(np.sin(a) * 0.4, r.uniform(0.08, 0.2), np.cos(a) * 0.4)
        t = np.linspace(0, 1, 22)
        q, w = 0.052 * (1 - t) ** 0.8, t * 2.1 * 2 * np.pi + f
        e = V(np.cos(a), 0, -np.sin(a))
        P = c + e * (np.cos(w) * q)[:, None] + V(0, 1, 0) * (np.sin(w) * q)[:, None]
        for _ in range(12):
            P = P - b.grad(P.astype(F)) * b.f(P.astype(F))[:, None]
        s.solid(sweep("vine", P.astype(F), lambda t: (0.0045, 0.0045), None, "a", n=26, ring=4), "cloth", 0xF4F0DE, vary=0)


# --- Wild Computing: the one the camera would rather follow ----------------------------------------
def drake(s):
    """A mallard, a foot and a half long, standing on nothing: his feet come separately."""
    begin(s, "drake")
    body = ball(0.108, 0.098, 0.175).at(0, 0.162, -0.015, r=(-9, 0, 0)).join(ball(0.088, 0.088, 0.09).at(0, 0.17, 0.085), 0.07)
    body = body.join(limb((0, 0.185, -0.12), (0, 0.245, -0.25), 0.055, 0.012).squash(1.25, 1, 1), 0.06)
    neck = limb((0, 0.2, 0.09), (0, 0.285, 0.118), 0.058, 0.043)
    torso = body.join(neck, 0.05)

    def coat(P, N):
        t = fbm(P, 30, 3)
        grey = np.broadcast_to(rgb(0xCFC9BD), P.shape) * (0.86 + 0.28 * t)[:, None]
        # Fine wavy lines, as on the real one.
        grey = grey * (0.95 + 0.07 * np.sin(P[:, 1] * 420 + 14 * noise(P, 24, 1)))[:, None]
        c = mixc(grey, rgb(0x6E3A20) * (0.85 + 0.3 * t)[:, None], step(0.062, 0.088, P[:, 2] + 0.25 * (P[:, 1] - 0.17)))
        c = mixc(c, rgb(0x171419), step(-0.135, -0.158, P[:, 2]) * step(0.0, 0.02, np.abs(P[:, 0]) * 0 + P[:, 1] - 0.13))
        c = mixc(c, rgb(0xF4F1EA), step(-0.195, -0.21, P[:, 2]))
        return np.clip(mixc(c, rgb(0xF2EEE4), step(-0.45, -0.95, N[:, 1]) * 0.6), 0, 1)

    s.solid(sculpt("coat", torso, 0.0105, 5200, None, bone="a"), "paper", vary=0, paint=coat)
    s.solid(sweep("collar", [(np.cos(a) * 0.0475, 0.268 + 0.0135 * np.sin(a) * -1, 0.1125 + np.sin(a) * 0.0475) for a in np.linspace(0, 2 * np.pi, 25)], lambda t: (0.0105, 0.0105), None, "a", n=40, ring=8, cap=False), "paper", 0xFFFFFF, vary=0)
    head = limb((0, 0.285, 0.118), (0, 0.33, 0.135), 0.046, 0.05).join(ball(0.06, 0.055, 0.07).at(0, 0.343, 0.146), 0.03).join(ball(0.03, 0.026, 0.03).at(0.032, 0.328, 0.172).mirror(), 0.03)
    sheen = lambda P, N: np.clip(mixc(np.broadcast_to(rgb(0x0E5A3A), P.shape), rgb(0x2FA36B), step(0.1, 0.95, N[:, 1])) * (0.9 + 0.2 * fbm(P, 40, 2))[:, None], 0, 1)
    s.solid(sculpt("head", head, 0.0075, 2000, None, bone="a"), "lacquer", vary=0, paint=sheen)
    bill = ball(0.031, 0.0135, 0.052).at(0, 0.326, 0.224, r=(7, 0, 0)).join(ball(0.034, 0.0095, 0.026).at(0, 0.3195, 0.258), 0.02).join(ball(0.02, 0.02, 0.03).at(0, 0.335, 0.2), 0.02)
    s.solid(sculpt("bill", bill, 0.0055, 800, None, bone="a"), "lacquer", 0xF0B62C, vary=0)
    s.solid(sweep("smile", [(0.03, 0.33, 0.196), (0.033, 0.321, 0.232), (0.0, 0.314, 0.284), (-0.033, 0.321, 0.232), (-0.03, 0.33, 0.196)], lambda t: (0.0016, 0.0016), None, "a", n=26, ring=4), "lacquer", 0x7A5310, vary=0)
    wing = ball(0.026, 0.062, 0.135).at(0.1, 0.182, -0.035, r=(-13, 5, -10)).join(limb((0.098, 0.19, -0.1), (0.062, 0.215, -0.205), 0.03, 0.008).squash(1, 1, 1), 0.03)

    def feathers(P, N):
        c = np.broadcast_to(rgb(0x9A8F80), P.shape) * (0.84 + 0.16 * np.sin(P[:, 2] * 130 + 26 * P[:, 1]))[:, None]
        bar = step(-0.112, -0.104, P[:, 2]) * step(-0.052, -0.06, P[:, 2]) * step(0.2, 0.19, P[:, 1])
        rim = step(-0.126, -0.12, P[:, 2]) * step(-0.038, -0.044, P[:, 2]) * step(0.206, 0.196, P[:, 1])
        c = mixc(mixc(c, rgb(0xF6F3EC), rim), rgb(0x2A57C8), bar)
        return np.clip(mixc(c, rgb(0x4A4038), step(-0.13, -0.17, P[:, 2])), 0, 1)

    for p in (wing, wing.mirror().keep(half((1, 0, 0), 0.0))):
        s.solid(sculpt("wing", p, 0.0085, 1100, None, bone="a"), "paper", vary=0, paint=feathers)
    for x in (-0.012, 0.012):
        s.solid(sweep("curl", [(x, 0.235, -0.2), (x * 1.4, 0.268, -0.212), (x * 1.6, 0.282, -0.188), (x * 1.3, 0.266, -0.172)], lambda t: (0.007 * (1 - 0.6 * t), 0.004), None, "a", n=12, ring=5), "lacquer", 0x17141A, vary=0)
    for x in (-1, 1):
        eye(s, (0.047 * x, 0.356, 0.166), 0.0135, (x, 0, 0), (0.9 * x, 0.02, 0.55), n=10)


def web(s):
    """One orange foot, hanging from the hip at the origin; the sole is 0.075 below."""
    begin(s, "web")
    s.solid(sweep("leg", [(0, 0.02, 0), (0, -0.03, -0.006), (0, -0.068, 0)], lambda t: (0.0085, 0.0085), None, "a", n=6, ring=7), "lacquer", 0xF08A1E, vary=0)
    foot = slab([(-0.008, -0.022), (0.008, -0.022), (0.02, 0.02), (0.043, 0.066), (0.022, 0.06), (0, 0.082), (-0.022, 0.06), (-0.043, 0.066), (-0.02, 0.02)], 0.009, 0.004).at(0, -0.0705, 0, r=(90, 0, 0))
    s.solid(sculpt("foot", foot, 0.0045, 420, None, bone="a"), "lacquer", 0xF08A1E, vary=0)


def duckling(s):
    begin(s, "duckling")
    b = ball(0.05, 0.047, 0.068).at(0, 0.082, -0.01, r=(-10, 0, 0)).join(limb((0, 0.09, -0.05), (0, 0.112, -0.088), 0.022, 0.006), 0.03)
    b = b.join(ball(0.043, 0.041, 0.045).at(0, 0.142, 0.036), 0.022).join(ball(0.011, 0.024, 0.036).at(0.046, 0.086, -0.012, r=(-16, 0, 0)).mirror(), 0.008)
    fluff = b.push(lambda P: 0.0022 * (noise(P, 95, 2) - 0.5), 0.004)

    def down(P, N):
        c = np.broadcast_to(rgb(0xFFD84A), P.shape) * (0.9 + 0.2 * noise(P, 60, 2))[:, None]
        cap = step(0.158, 0.168, P[:, 1] - 0.35 * np.clip(P[:, 2] - 0.05, -1, 1)) + step(0.0055, 0.003, np.abs(P[:, 1] - 0.147)) * step(0.02, 0.03, np.abs(P[:, 0])) * step(0.0, 0.01, P[:, 2])
        back = step(0.35, 0.75, N[:, 1]) * step(0.03, 0.0, P[:, 2]) * step(0.128, 0.118, P[:, 1])
        return np.clip(mixc(c, rgb(0x7A5320), np.clip(cap * 0.85 + back * 0.7, 0, 1)), 0, 1)

    s.solid(sculpt("down", fluff, 0.0062, 2600, None, bone="a"), "paper", vary=0, paint=down)
    s.solid(sculpt("bill", ball(0.0165, 0.0075, 0.021).at(0, 0.134, 0.086, r=(6, 0, 0)).join(ball(0.012, 0.009, 0.012).at(0, 0.138, 0.074), 0.008), 0.0035, 300, None, bone="a"), "lacquer", 0xE88A34, vary=0)
    for x in (-1, 1):
        eye(s, (0.031 * x, 0.15, 0.057), 0.0092, (x, 0, 0), (0.75 * x, 0.04, 0.7), n=8)


# --- the second delivery ---------------------------------------------------------------------------
def coil(s):
    """The common sort, for the middle of a plank."""
    begin(s, "coil")
    s.solid(swirl(3.2, 0.62, 0.98, 0.3, 150, 18), "lacquer", vary=0, paint=BROWN)


def mallard(s):
    """The drake again for a crowd of them: a tenth of the faces, and nobody will count."""
    begin(s, "mallard")
    body = ball(0.108, 0.098, 0.175).at(0, 0.162, -0.015, r=(-9, 0, 0)).join(ball(0.088, 0.088, 0.09).at(0, 0.17, 0.085), 0.07)
    body = body.join(limb((0, 0.185, -0.12), (0, 0.25, -0.26), 0.055, 0.014).squash(1.25, 1, 1), 0.06)
    b = body.join(limb((0, 0.2, 0.09), (0, 0.32, 0.13), 0.056, 0.045), 0.05).join(ball(0.06, 0.056, 0.07).at(0, 0.343, 0.146), 0.025)

    def coat(P, N):
        c = mixc(np.broadcast_to(rgb(0xB9B2A4), P.shape), rgb(0x7A2F18), step(0.062, 0.088, P[:, 2] + 0.25 * (P[:, 1] - 0.17)))
        c = mixc(c, rgb(0x171419), step(-0.16, -0.18, P[:, 2]))
        c = mixc(c, rgb(0xF2EEE4), step(-0.45, -0.95, N[:, 1]) * 0.6)
        up = P[:, 1] - 0.55 * (0.13 - P[:, 2])
        c = mixc(c, rgb(0xFFFFFF), step(0.226, 0.238, up))
        return np.clip(mixc(c, mixc(np.broadcast_to(rgb(0x0E5A3A), P.shape), rgb(0x2FA36B), step(0.1, 0.95, N[:, 1])), step(0.262, 0.268, up)), 0, 1)

    s.solid(sculpt("coat", b, 0.013, 620, None, bone="a"), "paper", vary=0, paint=coat)
    s.solid(sculpt("bill", ball(0.034, 0.013, 0.055).at(0, 0.325, 0.228, r=(7, 0, 0)), 0.008, 60, None, bone="a"), "lacquer", 0xF0B62C, vary=0)
    for x in (-1, 1):
        s.solid(sculpt("wing", ball(0.026, 0.06, 0.15).at(0.1 * x, 0.182, -0.045, r=(-13, 5 * x, -10 * x)), 0.012, 90, None, bone="a"), "paper", vary=0, paint=lambda P, N: mixc(np.broadcast_to(rgb(0x8C8172), P.shape), rgb(0x2A57C8), step(-0.13, -0.12, P[:, 2]) * step(-0.05, -0.06, P[:, 2])))
        s.solid(bead((0.05 * x, 0.357, 0.166), 0.0125, 6, 4), "lacquer", 0x0D0A0C, vary=0)
        s.solid(bead((0.0585 * x, 0.362, 0.171), 0.0042, 4, 3), "lamp", 0xFFFFFF, vary=0)
        s.solid(sculpt("foot", slab([(-0.01, -0.02), (0.01, -0.02), (0.042, 0.066), (0, 0.08), (-0.042, 0.066)], 0.012, 0.004).at(0.045 * x, 0.012, 0.0, r=(90, 0, 0)), 0.009, 40, None, bone="a"), "lacquer", 0xF08A1E, vary=0)
        s.solid(rod("leg", [(0.045 * x, 0.01, -0.005), (0.045 * x, 0.09, 0)], 0.009, 5), "lacquer", 0xF08A1E, vary=0)


def donabe(s):
    """An earthen pot for a large family. Rim at y = 0.62, one across from the middle to the edge."""
    begin(s, "donabe")
    glaze, clay = rgb(0xEFE6D2), rgb(0x5A4032)

    def side(P, N):
        t = fbm(P, 7, 3)
        y = P[:, 1]
        a = np.arctan2(P[:, 0], P[:, 2])
        c = np.broadcast_to(glaze, P.shape) * (0.92 + 0.14 * t)[:, None]
        # A row of flowers between two lines, stamped before firing.
        u, v = (a * 14 / (2 * np.pi)) % 1 - 0.5, (y - 0.42) / 0.12
        d, w = np.hypot(u * 1.0, v * 0.5), np.arctan2(v * 0.5, u)
        flower = (d < 0.2 + 0.09 * np.cos(5 * w)) & (d > 0.07)
        line = (np.abs(y - 0.315) < 0.012) | (np.abs(y - 0.525) < 0.012)
        c = np.where((flower | line)[:, None], rgb(0x3D5A78), c)
        c = mixc(c, clay * (0.75 + 0.5 * t)[:, None], step(0.27, 0.245, y + 0.02 * np.sin(a * 9) + 0.012 * np.sin(a * 23)))
        # Soot, from the last time.
        return np.clip(mixc(c, rgb(0x1A1210), step(0.12, 0.0, y) * 0.7), 0, 1)

    out = [(0, 0), (0.34, 0), (0.42, 0.02)] + [(0.42 + 0.56 * np.sin(a), 0.02 + 0.45 * (1 - np.cos(a))) for a in np.linspace(0.12, 1.5, 22)] + [(0.995, 0.5), (1.0, 0.56), (1.02, 0.6), (1.0, 0.62), (0.94, 0.615)]
    s.solid(lathe("outside", out, None, "a", 96), "lacquer", vary=0, paint=side)
    inn = [(0.94, 0.615), (0.91, 0.57), (0.9, 0.5)] + [(0.9 - 0.42 * (1 - np.cos(a)) * 1.0, 0.5 - 0.42 * np.sin(a)) for a in np.linspace(0.15, 1.45, 10)] + [(0, 0.07)]
    s.solid(lathe("inside", inn, None, "a", 48), "lacquer", vary=0, paint=lambda P, N: np.clip(np.broadcast_to(rgb(0xD9CDB2), P.shape) * (0.75 + 0.3 * fbm(P, 9, 2))[:, None], 0, 1))
    for x in (-1, 1):
        ear = slab([(0, -0.24), (0.16, -0.2), (0.23, -0.09), (0.23, 0.09), (0.16, 0.2), (0, 0.24)], 0.12, 0.035).at(0, 0, 0, r=(90, 0, 0)).cut(limb((0.1, -0.2, -0.07), (0.1, -0.2, 0.07), 0.06, 0.06), 0.02)
        ear = ear.at(0.94, 0.43, 0) if x > 0 else ear.at(0, 0, 0, r=(0, 180, 0)).at(-0.94, 0.43, 0)
        s.solid(sculpt("ear", ear, 0.016, 700, None, bone="a"), "lacquer", vary=0, paint=lambda P, N: np.clip(np.broadcast_to(clay, P.shape) * (0.8 + 0.5 * fbm(P, 9, 2))[:, None], 0, 1))


def futa(s):
    """Its lid. The rim is at y = 0."""
    begin(s, "futa")
    prof = [(0, 0.3), (0.12, 0.297), (0.3, 0.28), (0.5, 0.24), (0.7, 0.17), (0.85, 0.09), (0.93, 0.02), (0.94, 0.0), (0.9, -0.01)]
    fine = [(float(np.interp(k, np.linspace(0, 1, 9), [q[0] for q in prof])), float(np.interp(k, np.linspace(0, 1, 9), [q[1] for q in prof]))) for k in np.linspace(0, 1, 40)]

    def top(P, N):
        r, a = np.hypot(P[:, 0], P[:, 2]), np.arctan2(P[:, 0], P[:, 2])
        c = np.broadcast_to(rgb(0xEFE6D2), P.shape) * (0.92 + 0.14 * fbm(P, 7, 3))[:, None]
        u, v = (a * 11 / (2 * np.pi)) % 1 - 0.5, (r - 0.6) / 0.19
        d, w = np.hypot(u, v * 0.5), np.arctan2(v * 0.5, u)
        ink = ((d < 0.24 + 0.1 * np.cos(5 * w)) & (d > 0.08)) | (np.abs(r - 0.44) < 0.01) | (np.abs(r - 0.76) < 0.01) | ((np.abs(r - 0.32) < 0.03) & (np.sin(a * 30) > 0))
        c = np.where(ink[:, None], rgb(0x3D5A78), c)
        return np.clip(mixc(c, rgb(0x6A4B38), step(0.88, 0.93, r)), 0, 1)

    s.solid(lathe("top", fine, None, "a", 96), "lacquer", vary=0, paint=top)
    s.solid(lathe("under", [(0.9, -0.01), (0.86, 0.05), (0.6, 0.17), (0.3, 0.25), (0, 0.27)], None, "a", 40), "lacquer", 0xCFC2A6, vary=0)
    s.solid(lathe("knob", [(0.09, 0.28), (0.085, 0.33), (0.15, 0.37), (0.16, 0.4), (0.13, 0.43), (0.06, 0.4), (0, 0.39)], None, "a", 28), "lacquer", 0x6A4B38, vary=0)
    s.solid(bead((0.36, 0.268, 0.36), 0.028, 10, 6, (1, 0.3, 1)), "lacquer", 0x120C0A, vary=0)


def tawashi(s):
    """A scrubbing brush: palm fibre, bent round into a ring. It is what one usually gets."""
    begin(s, "tawashi")
    r = np.random.default_rng(8)
    ring = lambda a: np.stack([0.115 * np.sin(a), 0.062 + 0 * a, 0.17 * np.cos(a)], 1)
    a = np.linspace(0, 2 * np.pi, 29)
    s.solid(rod("core", ring(a), 0.045, 9, (0, 1, 0)), "straw", vary=0, paint=lambda P, N: np.clip(np.broadcast_to(rgb(0x5B3315), P.shape) * (0.7 + 0.6 * noise(P, 60, 2))[:, None], 0, 1))
    P, T, N = [], [], []
    for k in range(620):
        u, v = r.uniform(0, 6.283), r.uniform(0, 6.283)
        c = ring(np.array([u]))[0]
        out = norm(V(np.sin(u) * 1.4, 0, np.cos(u)))
        n = norm(out * np.cos(v) + V(0, 1, 0) * np.sin(v) + r.normal(0, 0.22, 3))
        side = norm(np.cross(n, r.normal(0, 1, 3))) * 0.0032
        b, tip = c + n * 0.036, c + n * r.uniform(0.056, 0.074)
        i = len(P)
        P += [b - side, b + side, tip]
        T += [(i, i + 1, i + 2)]
        N += [n, n, n]
    s.solid(both_sides(kit.Part("bristles", np.array(P, F), np.array(T), np.array(N, F), one(np.zeros(len(P))), None)), "straw", vary=0, paint=lambda P, N: np.clip(np.broadcast_to(rgb(0x9A5E2C), P.shape) * (0.55 + 0.9 * noise(P, 70, 2))[:, None], 0, 1))
    for z in (-0.03, 0.0, 0.03):
        s.solid(sweep("wire", [(0.155 * np.cos(q) * 0.42 + 0.115, 0.062 + 0.056 * np.sin(q), z) for q in np.linspace(0, 6.283, 17)], lambda t: (0.003, 0.003), None, "a", n=20, ring=4, cap=False), "iron", 0xD8D8DC, vary=0)
    s.solid(sweep("loop", [(0.0, 0.07, 0.2), (0.03, 0.08, 0.27), (0.0, 0.085, 0.32), (-0.03, 0.08, 0.27), (0.0, 0.07, 0.2)], lambda t: (0.006, 0.006), None, "a", n=26, ring=6), "cloth", 0xF1ECDC, vary=0)


def helmet(s):
    """Safety first. The rim of it is at y = 0, the peak looks along z."""
    begin(s, "helmet")
    shell = ball(0.5, 0.46, 0.54).cut(box(1.4, 0.8, 1.4, 0.01).at(0, -0.4, 0), 0.012)
    peak = ball(0.44, 0.03, 0.3).at(0, 0.035, 0.42, r=(9, 0, 0))
    ribs = limb((0, 0.44, -0.3), (0, 0.45, 0.24), 0.035, 0.035)
    for x in (-0.1, 0.1):
        ribs = ribs.join(limb((x, 0.42, -0.3), (x, 0.43, 0.22), 0.026, 0.026), 0.01)
    whole = shell.join(peak, 0.03).join(ribs, 0.035).cut(ball(0.455, 0.42, 0.495).at(0, -0.01, 0), 0.012)
    s.solid(sculpt("shell", whole, 0.017, 2600, None, bone="a"), "lacquer", 0xFFC61A, vary=0)
    # A green cross in front, on a white field.
    for z, w, h, tint, d in ((0.0, 0.2, 0.2, 0xFFFFFF, 0.02), (0.006, 0.15, 0.052, 0x12914A, 0.02), (0.006, 0.052, 0.15, 0x12914A, 0.02)):
        s.solid(sculpt("badge", box(w, h, d, 0.008).at(0, 0.245, 0.462 + z, r=(-29, 0, 0)), 0.008, 90, None, bone="a"), "lacquer", tint, vary=0)
    s.solid(sweep("strap", [(0.47, 0.03, 0.05), (0.46, -0.28, 0.12), (0.26, -0.55, 0.22), (0, -0.62, 0.26), (-0.26, -0.55, 0.22), (-0.46, -0.28, 0.12), (-0.47, 0.03, 0.05)], lambda t: (0.02, 0.008), None, "a", n=40, ring=6), "cloth", 0x2C3A55, vary=0)


def mat(s):
    """What one jumps onto in gymnasiums, only more so. Six across, four deep, one high."""
    begin(s, "mat")
    b = box(6, 1.0, 4, 0.16).at(0, 0.5, 0).push(lambda P: 0.03 * np.sin(P[:, 0] * 3.1) * np.sin(P[:, 2] * 3.3) * step(0.5, 1.0, P[:, 1]) - 0.05 * step(0.07, 0.0, np.abs(P[:, 1] - 0.5)), 0.05)
    paint = lambda P, N: np.where((P[:, 1] > 0.86)[:, None], rgb(0x2F6FD0), np.where((np.abs(P[:, 1] - 0.5) < 0.05)[:, None], rgb(0xF6F3EA), rgb(0xE8552A)))
    s.solid(sculpt("mat", b, 0.075, 2600, None, bone="a"), "cloth", vary=0, paint=paint)


def rose(s):
    """Facing the camera: it opens along z, one across."""
    begin(s, "rose")
    P0, T0, N0 = [], [], []
    r = np.random.default_rng(6)
    n = 0
    for ring, (count, rad, deep, wide, lean) in enumerate(((3, 0.1, 0.3, 0.2, 0.1), (4, 0.18, 0.28, 0.27, 0.35), (5, 0.28, 0.22, 0.33, 0.7), (6, 0.38, 0.14, 0.38, 1.05))):
        for j in range(count):
            a0 = ring * 0.7 + j / count * 2 * np.pi + r.normal(0, 0.06)
            u, v = np.meshgrid(np.linspace(-1, 1, 6), np.linspace(0, 1, 6))
            w = wide / max(rad, 0.12) * 0.62
            a = a0 + u * w * (0.35 + 0.65 * np.sin(np.pi * np.clip(v * 0.62 + 0.12, 0, 1)))
            q = rad * (0.35 + 0.65 * v) + np.sin(lean) * 0.16 * v**2.5 + 0.03 * np.abs(u) ** 3 * v
            z = deep * (0.15 + 0.85 * v ** 0.8) * np.cos(lean * 0.55) - 0.09 * v**6 * (1 + lean) - 0.05 * u**2 * v
            pts = np.stack([np.cos(a) * q, np.sin(a) * q, z], 2).reshape(-1, 3)
            t = kit.tris(np.array([[i * 6 + k, i * 6 + k + 1, (i + 1) * 6 + k + 1, (i + 1) * 6 + k] for i in range(5) for k in range(5)]))
            nn = kit.smooth_normals(pts.astype(F), t)
            P0.append(pts)
            T0.append(t + n)
            N0.append(nn)
            n += len(pts)
    part = both_sides(kit.Part("petals", np.concatenate(P0).astype(F), np.concatenate(T0), np.concatenate(N0).astype(F), one(np.zeros(n)), None))
    s.solid(part, "cloth", vary=0, paint=lambda P, N: mixc(np.broadcast_to(rgb(0x6E0016), P.shape), rgb(0xF0304E), np.clip(np.hypot(P[:, 0], P[:, 1]) * 1.7 + 0.25 * P[:, 2], 0, 1)))
    for a in (0.5, 2.7, 4.6):
        d = V(np.cos(a), np.sin(a), 0)
        pts = V(0, 0, -0.02) + d * np.linspace(0.3, 0.78, 6)[:, None] + V(0, 0, 1) * (0.05 * np.sin(np.linspace(0, 3.1, 6)))[:, None]
        s.solid(both_sides(blade("leaf", pts, lambda t: 0.15 * np.sin(np.pi * (0.08 + 0.9 * t)) ** 0.9 + 0.001, V(-d[1], d[0], 0))), "cloth", 0x2E7A3A, vary=0.05)


def mic(s):
    """A table microphone on a bent neck; the foot is at the origin and it looks along -z."""
    begin(s, "mic")
    s.solid(lathe("foot", [(0, 0.028), (0.045, 0.028), (0.062, 0.016), (0.064, 0.0), (0, 0)], None, "a", 20), "iron", 0x24262C, vary=0)
    s.solid(sweep("neck", [(0, 0.02, 0), (0, 0.13, 0.012), (0, 0.22, -0.02), (0, 0.27, -0.075)], lambda t: (0.006, 0.006), None, "a", n=18, ring=6), "iron", 0x5B5F68, vary=0)
    s.solid(bead((0, 0.281, -0.095), 0.03, 14, 10, (1, 1, 1.25)), "iron", 0x15161A, vary=0)
    s.solid(sweep("band", [(np.cos(a) * 0.03, 0.281 + np.sin(a) * 0.03, -0.085) for a in np.linspace(0, 6.283, 17)], lambda t: (0.004, 0.004), None, "a", n=20, ring=5, cap=False), "gold", vary=0)


ALL = (spearcoil, spearcoil1, goldcoil, spearball, eel, eel1, daikon, bream, umbrella, kasa, bundle, drake, web, duckling, coil, mallard, donabe, futa, tawashi, helmet, mat, rose, mic)
if __name__ == "__main__":
    s = Set("gags", 9)
    for f in ALL:
        if sys.argv[2:] and f.__name__ not in sys.argv[2:]:
            continue
        f(s)
        if f is eel:
            eel(s, "eel2", True)
        print(f.__name__, sum(len(p.T) for p in s.p if p.node == s.node), "tris", flush=True)
    s.save(sys.argv[1] if len(sys.argv) > 1 else "public/stage")
