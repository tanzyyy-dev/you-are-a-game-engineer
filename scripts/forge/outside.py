"""Out of doors: the castle by moonlight. Run: outside.py roof|cliff|valley [size samples out]"""

import sys

import numpy as np

import art
import kit
from build import Piece, Set
from corridor import DARK, POST, planks
from kit import Part, lathe, rgb, sculpt, sweep
from rooms import circle, hoop
from sdf import F, Shape, V, ball, box, drum, fbm, half, limb, noise, norm, ring, slab, tube

TILE, WHITE, ROCK = 0x6F7D96, 0xE9E3D6, 0xB9BCC0
ONE = lambda P: {"a": np.ones(len(P), F)}


def grid(s, P, mat, tint, flip=False, **k):
    """A sheet through a grid of points (rows, columns, 3)."""
    m, n = P.shape[:2]
    q = np.array([[j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i] for j in range(m - 1) for i in range(n - 1)])
    T = kit.tris(q)
    if flip:
        T = T[:, ::-1]
    Q = P.reshape(-1, 3).astype(F)
    return s.solid(Part("grid", Q, T, kit.smooth_normals(Q, T), ONE(Q), None), mat, tint, **k)


def slope(s, eave, top, rows, r=0.07, sag=0.3, steps=8, tint=TILE, dens=0.4, lift=0.0, caps=True, detail=6, under=True):
    """One tiled face of a roof. eave, top: ((x,y,z) left, (x,y,z) right), seen from outside."""
    e0, e1, t0, t1 = V(*eave[0]), V(*eave[1]), V(*top[0]), V(*top[1])
    N = norm(np.cross(e1 - e0, t0 - e0 + 1e-6))
    if N[1] < 0:
        N = -N

    def at(u, v):
        p = (e0 + (e1 - e0) * u) * (1 - v) + (t0 + (t1 - t0) * u) * v
        return p - V(0, sag, 0) * (4 * v * (1 - v)) * 0.5 + V(0, lift, 0) * abs(2 * u - 1) ** 5 * (1 - v) ** 2

    # Pan tiles: each course overlaps the one below.
    m = 10
    for k in range(steps):
        a, b = k / steps, (k + 1) / steps
        g = np.array([[at(i / m, a) + N * 0.035, at(i / m, b)] for i in range(m + 1)], F).transpose(1, 0, 2)
        grid(s, g, "clay", tint, vary=0.1, dens=dens)
        if detail > 4:
            g = np.array([[at(i / m, a) - N * 0.0, at(i / m, a) + N * 0.035] for i in range(m + 1)], F).transpose(1, 0, 2)
            grid(s, g, "clay", 0x3C4456, dens=dens * 0.5)
    L = float(np.linalg.norm(e1 - e0))
    n = rows or int(L / 0.32)
    for i in range(n + 1):
        u = i / n
        pts = [at(u, v) + N * 0.02 for v in np.linspace(0, 1, detail)]
        s.solid(sweep("row", pts, lambda t: (r, r * 0.9), None, "a", n=detail + 1, ring=max(5, detail), up=tuple(N)), "clay", tint, vary=0.12, dens=dens)
        if caps:
            d = norm(pts[0] - pts[1])
            s.solid(lathe("cap", [(0, 0.02), (r * 0.6, 0.02), (r * 0.7, 0.03), (r * 1.12, 0.028), (r * 1.15, 0.0), (0, 0.0)], None, "a", 12, tuple(pts[0]), kit.sdf.aim(d)), "clay", 0x93A2BE, dens=dens)
    if under:
        g = np.array([[at(i / m, 0) - V(0, 0.1, 0), at(i / m, 0.35) - V(0, 0.14, 0)] for i in range(m + 1)], F).transpose(1, 0, 2)
        grid(s, g, "wood", 0x6B4A38, flip=True, dens=0.12)
    return at


def ridge(s, a, b, w=0.24, h=0.34, tint=0x5E6B84, dens=0.5):
    """Stacked ridge tiles with a round cap."""
    a, b = V(*a), V(*b)
    d = b - a
    L = float(np.linalg.norm(d))
    for k in range(4):
        hw = w * (1 - 0.1 * k)
        y = h * k / 4
        s.beam(a + V(0, y + h / 8, 0), b + V(0, y + h / 8, 0), hw * 2, h / 4 - 0.012, "clay", tint, bevel=0.012, vary=0.05, dens=dens)
    s.solid(sweep("cap", [a + V(0, h, 0), (a + b) / 2 + V(0, h, 0), b + V(0, h, 0)], lambda t: (w * 0.52, w * 0.42), None, "a", n=max(6, int(L)), ring=10), "clay", tint, dens=dens)
    n = int(L / 0.34)
    for i in range(1, n):
        p = a + d * i / n + V(0, h, 0)
        s.solid(sweep("joint", [p - d / L * 0.022, p + d / L * 0.022], lambda t: (w * 0.56, w * 0.46), None, "a", n=2, ring=10), "clay", 0x8795B0, dens=dens * 0.6)


def shachi(s, c, k=1.0, yaw=0.0, node=""):
    """The gilded dolphin-tiger that keeps fire away."""
    c = V(*c)
    spine = V((0, 0.12, 0.42), (0, 0.16, 0.1), (0, 0.3, -0.14), (0, 0.62, -0.24), (0, 0.98, -0.12), (0, 1.22, 0.1))
    b = tube(kit.bezier(spine, 22), np.interp(np.linspace(0, 1, 22), [0, 0.15, 0.4, 0.75, 1], [0.13, 0.19, 0.18, 0.1, 0.045]))
    b = b.join(ball(0.17, 0.14, 0.2).at(0, 0.17, 0.42), 0.08)
    b = b.join(ball(0.12, 0.045, 0.12).at(0, 0.27, 0.53, r=(-20, 0, 0)), 0.05).cut(box(0.4, 0.05, 0.22, 0.02).at(0, 0.13, 0.6, r=(-8, 0, 0)), 0.02)
    b = b.join(ball(0.035).at(0.09, 0.27, 0.5).mirror(), 0.01)
    scale = lambda P: 0.016 * np.abs(np.sin(P[:, 1] * 26 + np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2] + 0.2) * 5)) * 2.4)) * (P[:, 2] < 0.36)
    b = b.push(scale, 0.02)
    tail = slab([(-0.02, -0.12), (0.12, 0.02), (0.36, 0.34), (0.18, 0.3), (0.1, 0.52), (0.0, 0.3), (-0.1, 0.52), (-0.18, 0.3), (-0.36, 0.34), (-0.12, 0.02)], 0.05, 0.015).at(0, 1.18, 0.1, r=(28, 0, 0))
    fin = slab([(0.0, 0.0), (0.34, 0.12), (0.24, 0.0), (0.3, -0.1), (0.05, -0.12)], 0.045, 0.014).at(0.14, 0.2, 0.2, r=(0, 35, 18)).mirror()
    back = slab([(0, -0.3), (0.12, -0.2), (0.07, -0.08), (0.16, 0.06), (0.08, 0.14), (0.12, 0.32), (0, 0.3)], 0.04, 0.012).at(0, 0.62, -0.32, r=(0, 90, 0))
    b = b.join(tail, 0.05).join(fin, 0.03).join(back, 0.03).at(*c, r=(0, yaw, 0), k=k)
    s.solid(sculpt("shachi", b, 0.024 * k, 3200, None, bone="a"), "gold", 0xF0B848, dens=1.0, node=node)


def tower(s, c, scale=1.0, tiers=4, lit=True, dens=0.05):
    """A white keep of several storeys, for the middle distance."""
    x, y, z = c
    k = scale
    w, d = 9.0 * k, 7.6 * k
    # Battered stone base.
    b0 = [V(x + sx * (w + 2.2 * k), y - 7 * k, z + sz * (d + 2.2 * k)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    b1 = [V(x + sx * (w + 0.1), y, z + sz * (d + 0.1)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        j = (i + 1) % 4
        g = np.array([[b0[j] * (1 - v) + b1[j] * v if u == 1 else b0[i] * (1 - v) + b1[i] * v for u in (0, 1)] for v in np.linspace(0, 1, 4) ** 0.8], F)
        grid(s, g, "ishi", ROCK, flip=True, dens=dens)
    h = 3.4 * k
    for t in range(tiers):
        top = t == tiers - 1
        s.box((x - w, y, z - d), (x + w, y + h, z + d), "plaster", WHITE, "x", bevel=0, faces="xXzZ", dens=dens, vary=0.02)
        for q, a, b in ((z - d, x - w, x + w), (z + d, x - w, x + w)):
            s.box((a - 0.06, y, q - 0.08), (b + 0.06, y + h * 0.34, q + 0.08), "wood", 0x3A2A28, "x", bevel=0, dens=dens)
        for q, a, b in ((x - w, z - d, z + d), (x + w, z - d, z + d)):
            s.box((q - 0.08, y, a - 0.06), (q + 0.08, y + h * 0.34, b + 0.06), "wood", 0x3A2A28, "z", bevel=0, dens=dens)
        # Barred windows, a few of them awake.
        n = max(2, int(w / (1.9 * k)))
        for i in range(n):
            wx = x - w + 2 * w * (i + 0.5) / n
            for q, sg in ((z - d - 0.09, -1), (z + d + 0.09, 1)):
                on = lit and s.r.random() < 0.42
                a = (wx - 0.42 * k, y + h * 0.42, q) if sg > 0 else (wx + 0.42 * k, y + h * 0.42, q)
                s.sheet(a, (0.84 * k * sg, 0, 0), (0, h * 0.3, 0), "lamp" if on else "wood", 0xFFD9A0 if on else 0x14100F, dens=dens, emit=("lamp", (2.0, 2.0, 2.0)) if on else None)
                for j in range(4):
                    bx = wx + (j - 1.5) * 0.21 * k
                    s.box((bx - 0.035 * k, y + h * 0.42, q), (bx + 0.035 * k, y + h * 0.72, q + 0.06 * sg), "wood", 0x2A1D1A, "y", bevel=0, dens=dens * 0.4)
        n = max(2, int(d / (1.9 * k)))
        for i in range(n):
            wz = z - d + 2 * d * (i + 0.5) / n
            for q, sg in ((x - w - 0.09, -1), (x + w + 0.09, 1)):
                on = lit and s.r.random() < 0.42
                a = (q, y + h * 0.42, wz + 0.42 * k) if sg > 0 else (q, y + h * 0.42, wz - 0.42 * k)
                s.sheet(a, (0, 0, -0.84 * k * sg), (0, h * 0.3, 0), "lamp" if on else "wood", 0xFFD9A0 if on else 0x14100F, dens=dens, emit=("lamp", (2.0, 2.0, 2.0)) if on else None)
        y += h
        nw, nd = w * 0.74, d * 0.72
        ex, rise = 1.75 * k, (2.0 if not top else 3.1) * k
        W2, D2, ye = w + ex, d + ex, y - 0.55 * k
        iw, idp = (nw, nd) if not top else (w * 0.62, 0.02)
        cor = lambda a, b, yy: [(x + sx * a, yy, z + sz * b) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        E, I = cor(W2, D2, ye), cor(iw, idp, ye + rise)
        for i in range(4):
            j = (i + 1) % 4
            slope(s, (E[i], E[j]), (I[i], I[j]), int((2 * W2 if i % 2 == 0 else 2 * D2) / (0.62 * k)), 0.12 * k, 0.5 * k, 3, dens=dens, lift=0.7 * k, caps=False, detail=4)
            s.solid(sweep("hip", [V(*E[i]) + V(0, 0.75 * k, 0), (V(*E[i]) * 0.55 + V(*I[i]) * 0.45) + V(0, 0.02 * k, 0), V(*I[i]) + V(0, 0.12 * k, 0)], lambda t: (0.2 * k, 0.2 * k), None, "a", n=7, ring=6), "clay", 0x5E6B84, dens=dens)
        if not top:
            # A gable on the two long faces.
            for sg in (-1, 1):
                gz, gw, gy = z + sg * (D2 - 0.75 * k), 2.6 * k * (1 - 0.12 * t), ye + 0.25 * k
                g = [V(x - gw, gy, gz), V(x + gw, gy, gz), V(x, gy + 2.0 * k, gz)]
                Q = np.array(g, F)
                T = np.array([[0, 1, 2]]) if sg > 0 else np.array([[1, 0, 2]])
                s.solid(Part("gable", Q, T, np.broadcast_to(V(0, 0, sg), (3, 3)).astype(F).copy(), ONE(Q), None), "plaster", WHITE, dens=dens)
                for sx in (-1, 1):
                    lo, hi = V(x + sx * gw * 1.2, gy - 0.3 * k, gz + sg * 0.35 * k), V(x, gy + 2.15 * k, gz + sg * 0.35 * k)
                    bk = V(0, 0, -sg * 2.6 * k)
                    a, b, c2, e = lo, lo + bk, hi + bk, hi
                    ord_ = ((a, b), (e, c2)) if sx * sg > 0 else ((b, a), (c2, e))
                    slope(s, ord_[0], ord_[1], 5, 0.11 * k, 0.12, 2, dens=dens, caps=False, detail=3, under=False)
                    s.beam(lo + V(0, 0.03, 0), hi + V(0, 0.03, 0), 0.16 * k, 0.24 * k, "wood", 0xE6DDCB, bevel=0.01, dens=dens)
        else:
            ry = ye + rise
            ridge(s, (x - w * 0.66, ry - 0.1, z), (x + w * 0.66, ry - 0.1, z), 0.3 * k, 0.5 * k, dens=dens * 2)
            for sg in (-1, 1):
                shachi(s, (x + sg * w * 0.62, ry + 0.35 * k, z), 1.5 * k, -90 * sg)
        w, d, h = nw, nd, h * 0.86
        y = ye + rise - 0.25 * k
    return y


def pine_far(s, x, y, z, h, seed, dens=0.05):
    r = np.random.default_rng(seed)
    lean = V(r.uniform(-0.3, 0.3), 0, r.uniform(-0.3, 0.3)) * h * 0.3
    p0, top = V(x, y, z), V(x, y + h, z) + lean
    s.solid(sweep("trunk", [p0, p0 + V(0, h * 0.4, 0) - lean * 0.4, top], lambda t: (h * 0.032 * (1 - 0.7 * t),) * 2, None, "a", n=6, ring=6), "wood", 0x4A3428, dens=dens)
    for i in range(6):
        t = 0.42 + 0.58 * i / 5
        a = r.random() * 6.28
        q = p0 + V(0, h * t, 0) + lean * max(0, t * 1.6 - 0.6) + V(np.cos(a), 0, np.sin(a)) * h * 0.2 * (1.15 - t)
        b = ball(h * 0.21 * (1.35 - t * 0.7), h * 0.062, h * 0.19 * (1.35 - t * 0.7)).at(*q).push(lambda P: h * 0.02 * (fbm(P, 9 / h, i) - 0.5) * 2, h * 0.03)
        s.solid(sculpt("pad", b, h * 0.035, 150, None, bone="a"), "straw", 0x3E5B3C, dens=dens)


def rocks(s, f, x, z, tint=ROCK, dens=0.06, **k):
    """Height field turned to stone: f(x, z) -> y."""
    X, Z = np.meshgrid(x, z)
    P = np.stack([X, f(X.ravel(), Z.ravel()).reshape(X.shape), Z], 2).astype(F)
    return grid(s, P, "stone", tint, flip=True, dens=dens, **k)


class Facets:
    """Broken rock: a crowd of chipped blocks standing side by side, the proudest wins."""

    def __init__(s, lo, hi, cell, seed, tilt=0.35, slope=2.2, vary=1.0):
        from scipy.spatial import cKDTree

        r = np.random.default_rng(seed)
        lo, hi, cell = np.asarray(lo, float), np.asarray(hi, float), np.asarray(cell, float)
        n = np.ceil((hi - lo) / cell).astype(int) + 4
        g = np.stack(np.meshgrid(np.arange(n[0]), np.arange(n[1])), 2).reshape(-1, 2)
        k = len(g)
        s.at = (g - 2 + 0.5 + 0.8 * (r.random(g.shape) - 0.5)) * cell + lo
        s.cell, s.slope = cell, slope
        s.h = r.random(k) * vary
        s.t = (r.random((k, 2)) - 0.5) * 2 * tilt
        a = r.random((k, 1)) * 6.28 + np.arange(5) * 1.2566 + (r.random((k, 5)) - 0.5) * 0.7
        s.u, s.rho = np.stack([np.cos(a), np.sin(a)], 2), 0.22 + 0.42 * r.random((k, 5))
        s.tree = cKDTree(s.at / cell)

    def __call__(s, x, y):
        q = np.stack([x, y], 1) / s.cell
        _, i = s.tree.query(q, k=6)
        d = q[:, None] - s.at[i] / s.cell
        top = (d * s.t[i]).sum(2)
        side = (s.slope * (s.rho[i] - np.einsum("nkc,nkmc->nkm", d, s.u[i]))).min(2)
        return (s.h[i] + np.minimum(top, side)).max(1).astype(F)


def crease(p, deg=32):
    """Sharp edges where faces meet at an angle, smooth where they hardly do."""
    P, T = p.P, p.T.astype(np.int64)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    fu = norm(fn)
    order = np.argsort(T.ravel(), kind="stable")
    who, face = T.ravel()[order], np.repeat(np.arange(len(T)), 3)[order]
    start = np.searchsorted(who, np.arange(len(P) + 1))
    N = np.zeros((len(T) * 3, 3), F)
    c = np.cos(np.radians(deg))
    for v in range(len(P)):
        f = face[start[v] : start[v + 1]]
        w = fu[f] @ fu[f].T > c
        N[order[start[v] : start[v + 1]]] = w.astype(F) @ fn[f]
    N = norm(N)
    key = np.concatenate([T.ravel()[:, None], np.round(N * 40).astype(np.int64)], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    q = Part(p.name, P[T.ravel()[first]], inv.reshape(-1, 3), N[first], None, None)
    q.uv = p.uv[T.ravel()[first]] if p.uv is not None else None
    return q


def rubble(s, at, w, h, cell=(0.72, 0.46), seed=1, tint=0x8F959E, dens=0.7, bulge=0.13):
    """A dry-stone wall, one stone at a time. at(x, y) -> (point, outward normal) on the wall."""
    from scipy.spatial import Voronoi

    r = np.random.default_rng(seed)
    n = int(w * h / (cell[0] * cell[1]))
    k = V(cell[1] / cell[0], 1)  # squash so that stones lie down
    Q = r.random((n, 2)) * V(w, h)
    for it in range(5):
        M = np.concatenate([Q, Q * V(-1, 1), Q * V(1, -1), V(2 * w, 0) + Q * V(-1, 1), V(0, 2 * h) + Q * V(1, -1)])
        vo = Voronoi(M * k)
        cells = [vo.vertices[vo.regions[vo.point_region[i]]] / k for i in range(n)]
        if it < 4:
            Q = np.array([c.mean(0) for c in cells]) * 0.8 + Q * 0.2
    for c in cells:
        m = c.mean(0)
        a = np.arctan2(c[:, 1] - m[1], c[:, 0] - m[0])
        c = c[np.argsort(a)]
        # Corners knocked off, as stones have them.
        c = np.concatenate([[p * 0.8 + q * 0.2, p * 0.2 + q * 0.8] for p, q in zip(c, np.roll(c, -1, 0))])
        size = float(np.sqrt(np.abs(np.cross(c - m, np.roll(c, -1, 0) - m)).sum() / 2))
        b = bulge * (0.6 + 0.7 * r.random()) * min(1.2, size / 0.5)
        tx, ty = (r.random(2) - 0.5) * 0.22
        rings = []
        for inset, up in ((0.012, -0.03), (0.03, b * 0.62), (0.11, b)):
            f = np.maximum(0.15, 1 - inset / np.maximum(np.linalg.norm(c - m, axis=1), 0.05))[:, None]
            q = m + (c - m) * f
            rings.append(np.column_stack([q, np.full(len(q), up) + (up > 0) * ((q - m) @ V(tx, ty)) + (up > 0) * (r.random(len(q)) - 0.5) * 0.02]))
        rings.append(np.array([[*m, b * 1.06]]))
        L = np.concatenate(rings).astype(F)
        o, e = at(L[:, 0], L[:, 1])
        P = (o + e * L[:, 2:3]).astype(F)
        j = len(c)
        i = np.arange(j)
        T = []
        for u in range(2):
            p, q = u * j + i, u * j + (i + 1) % j
            T += [np.stack([p, q, q + j], 1), np.stack([p, q + j, p + j], 1)]
        T.append(np.stack([2 * j + i, 2 * j + (i + 1) % j, np.full(j, 3 * j)], 1))
        T = np.concatenate(T)
        if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ e[0] < 0) and (np.cross(P[T[-1, 1]] - P[T[-1, 0]], P[T[-1, 2]] - P[T[-1, 0]]) @ e[0] < 0):
            T = T[:, ::-1]
        N = kit.smooth_normals(P, T)
        turn = r.random() * 6.28
        uv = (L[:, :2] - m) @ np.array([[np.cos(turn), -np.sin(turn)], [np.sin(turn), np.cos(turn)]], F) / 1.6 + r.random(2)
        warm = r.random()
        t = s.tone(tuple(kit.mixc(rgb(tint)[None], rgb(0x9A9284), np.array([warm * 0.55]))[0]), 0.2)
        s.p.append(Piece(P, N, T, uv, [(np.arange(len(P)), L[:, :2] - L[:, :2].min(0))], "stone", np.broadcast_to(t, P.shape).copy(), s.node, dens, None))


# --- Over the roofs --------------------------------------------------------------------
def roof():
    s = Set("roof", 61)
    L0, L1 = -4.0, 30.0
    top = 0.0
    ridge(s, (0, -0.42, L0), (0, -0.42, L1), 0.27, 0.42, dens=1.0)
    for sx in (-1, 1):
        e = ((sx * 5.6, -3.7, L0), (sx * 5.6, -3.7, L1))
        t = ((sx * 0.2, -0.3, L0), (sx * 0.2, -0.3, L1))
        if sx < 0:
            slope(s, e, t, 104, 0.078, 0.55, 17, dens=0.32, detail=8)
        else:
            slope(s, (e[1], e[0]), (t[1], t[0]), 104, 0.078, 0.55, 17, dens=0.32, detail=8)
    # Its gable end, the demon tile and the golden fish that looks out over the drop.
    for sx in (-1, 1):
        s.beam((sx * 5.7, -3.75, L1 - 0.05), (0, -0.36, L1 - 0.05), 0.16, 0.42, "wood", 0xE6DDCB, bevel=0.02, dens=0.6)
    Q = V((5.3, -3.9, L1 - 0.3), (-5.3, -3.9, L1 - 0.3), (0, -0.6, L1 - 0.3))
    s.solid(Part("gable", Q, np.array([[1, 0, 2]]), np.broadcast_to(V(0, 0, 1), (3, 3)).astype(F).copy(), ONE(Q), None), "plaster", WHITE, dens=0.3)
    oni = box(0.7, 0.62, 0.16, 0.05).at(0, -0.14, L1 + 0.04).join(ball(0.2, 0.2, 0.12).at(0, -0.12, L1 + 0.12), 0.04).join(limb((0.12, 0.1, L1 + 0.06), (0.28, 0.4, L1 + 0.02), 0.05, 0.012).mirror(), 0.03).join(ball(0.05).at(0.08, -0.04, L1 + 0.21).mirror(), 0.01)
    s.solid(sculpt("onigawara", oni, 0.018, 1500, None, bone="a"), "clay", 0x8795B0, dens=1.2)
    shachi(s, (0, 0.02, L1 - 0.55), 1.12, 0)
    # Neighbouring roofs sink into the mist below.
    for i, (x, y, z0, z1, w) in enumerate(((-14.5, -7.5, -6, 20, 5.5), (15.5, -8.6, 2, 34, 6.0), (-15, -10.5, 26, 52, 6.5), (13, -11.5, 40, 62, 6))):
        ridge(s, (x, y, z0), (x, y, z1), 0.3, 0.45, dens=0.12)
        for sx in (-1, 1):
            e, t = ((x + sx * w, y - w * 0.62, z0), (x + sx * w, y - w * 0.62, z1)), ((x + sx * 0.2, y + 0.1, z0), (x + sx * 0.2, y + 0.1, z1))
            if sx > 0:
                e, t = (e[1], e[0]), (t[1], t[0])
            slope(s, e, t, int((z1 - z0) / 0.62), 0.12, 0.6, 5, dens=0.05, caps=False, detail=4)
        for z in (z0, z1):
            Q = V((x + w * 0.94, y - w * 0.64, z), (x - w * 0.94, y - w * 0.64, z), (x, y, z))
            sg = -1 if z == z0 else 1
            s.solid(Part("gable", Q, np.array([[1, 0, 2]]) if sg > 0 else np.array([[0, 1, 2]]), np.broadcast_to(V(0, 0, sg), (3, 3)).astype(F).copy(), ONE(Q), None), "plaster", WHITE, dens=0.05)
        s.box((x - w * 0.8, y - w * 0.62 - 5, z0 + 0.6), (x + w * 0.8, y - w * 0.6, z1 - 0.6), "plaster", WHITE, faces="xXzZ", bevel=0, dens=0.03)
    tower(s, (-9.0, -7.0, 66.0), 1.0, 4)
    for i, (x, z, h) in enumerate(((22, 58, 11), (26, 66, 13), (18, 72, 12), (-28, 60, 12), (-33, 70, 14), (30, 46, 10))):
        pine_far(s, x, -17, z, h, i)
    s.light("moon", "SUN", (-3.2, 5.6, 5.4), 5.2, aim=(0, 0, 0), angle=1.0)
    return s


# --- The cliff ----------------------------------------------------------------------------
def cliff():
    s = Set("cliff", 62)
    G, GH = 1.7, 2.9
    # Terrace of worn slabs that stops where the bridge used to begin.
    r = s.r
    for i in range(8):
        x0 = -5.2 + 1.3 * i
        z = 0.0
        while z < 8.4:
            d = 0.9 + 0.7 * r.random()
            b = min(z + d, 8.4 + 0.25 * r.random())
            s.box((x0 + 0.008, -0.14, z + 0.008), (x0 + 1.292, 0.012 * r.random(), b - 0.008), "stone", 0xD8D8D4, "x", bevel=0.022, faces="YxXzZ", vary=0.12, dens=0.9)
            z += d
    # Cliff face, broken along its bedding, falling to the water.
    big, mid = Facets((-36, -32), (36, 2), (2.7, 3.6), 5, 0.4, 1.7), Facets((-36, -32), (36, 2), (1.0, 0.72), 6, 0.5, 2.4)

    def brow(x, y):
        """How far the rock stands out at height y."""
        v = np.clip(-0.1 - y, 0, 40) / 29
        k = np.minimum(v * 9, 1)
        return 8.55 + 2.2 * v - 0.012 * x * x * (1 - 0.3 * v) + k * (1.7 * (big(x, y) - 0.7) + 0.42 * (mid(x + 0.35 * y, y) - 0.7))

    c0, c1, c2 = rgb(0x868C96), rgb(0x6B7078), rgb(0x5E6B4C)

    def paint(Q, N):
        t = fbm(Q, 0.35, 4)
        c = kit.mixc(np.broadcast_to(c0, Q.shape), c1, np.clip((t - 0.4) * 4, 0, 1))
        moss = np.clip((N[:, 1] - 0.25) * 2.4, 0, 1) * np.clip((fbm(Q, 0.5, 9) - 0.42) * 6, 0, 1) * np.clip(1 + (Q[:, 1] + 3) / 9, 0, 1)
        return kit.mixc(c, c2, moss)

    rock = Shape(lambda P: np.maximum((P[:, 2] - brow(P[:, 0], P[:, 1])) * 0.5, P[:, 1] + 0.13), V(-15, -20.5, 6.5), V(15, -0.13, 14.0), {})
    crag = sculpt("crag", rock, 0.15, 17000, None, bone="a")
    up = crag.P[crag.T].mean(1)
    crag.T = crag.T[~((up[:, 1] > -0.2) & (up[:, 2] < 8.0))]  # what the terrace hides
    # Laid out along the rock's own length, so that ledges are not smeared.
    from scipy.interpolate import RegularGridInterpolator
    from scipy.ndimage import gaussian_filter

    gx, gy = np.arange(-15.5, 15.6, 0.1), np.arange(-21, 0.31, 0.1)
    X, Y = np.meshgrid(gx, gy, indexing="ij")
    Z = brow(X.ravel(), Y.ravel()).reshape(X.shape)
    run = gaussian_filter(np.sqrt(1 + np.gradient(Z, 0.1, axis=1) ** 2), (8, 1))
    crag.uv = np.stack([crag.P[:, 0], RegularGridInterpolator((gx, gy), np.cumsum(run, 1) * 0.1, bounds_error=False, fill_value=None)(crag.P[:, :2])], 1).astype(F)
    s.solid(crease(crag), "rock", 0xFFFFFF, paint=paint, dens=0.36)
    for sx in (-1, 1):
        X, Y = np.meshgrid(np.linspace(14.7, 34, 16) * sx, np.linspace(-0.1, -29, 24))
        P = np.stack([X, Y, brow(X.ravel(), Y.ravel()).reshape(X.shape) - 0.05], 2).astype(F)
        grid(s, P, "rock", 0x868C96, flip=sx > 0, dens=0.06)

    def face(u, v):
        return np.stack([u, -0.1 - 29 * v, brow(u, -0.1 - 29 * v)], 1)

    # Ground either side of the terrace.
    for sx in (-1, 1):
        xs = np.linspace(5.15, 34, 14) * sx
        zs = np.linspace(-2, 1, 8)
        X, K = np.meshgrid(xs, np.linspace(0, 1, 8))
        e = face(X.ravel(), 0 * X.ravel())[:, 2].reshape(X.shape)
        Z = -1.5 + (e + 1.5) * K
        Y = -0.12 + 0.35 * (fbm(np.stack([X.ravel(), 0 * X.ravel(), Z.ravel()], 1).astype(F), 0.5, 5).reshape(X.shape) - 0.5) * np.minimum((np.abs(X) - 5.1) * 1.5, 1)
        grid(s, np.stack([X, Y, Z], 2).astype(F), "turf", 0x74805E, flip=sx > 0, dens=0.25)
        # Low parapet with a broken end.
        for k in range(6):
            z = 0.7 + 1.18 * k
            hh = 0.62 if k < 5 else 0.34
            s.solid(sculpt("block", box(0.5, hh, 1.12, 0.07).at(sx * 5.0, hh / 2, z + 0.56, r=(0, (r.random() - 0.5) * 6, 0)).push(lambda P: 0.03 * (fbm(P, 5, k) - 0.5), 0.04), 0.05, 420, None, bone="a"), "stone", 0xCFCFCB, vary=0.1, dens=0.8)
        # Stone lantern.
        lx, lz = sx * 3.9, 6.9
        for prof in ([(0, 0), (0.26, 0), (0.26, 0.1), (0.13, 0.18), (0.11, 0.82), (0.24, 0.94), (0.24, 1.02), (0, 1.02)], [(0, 1.34), (0.17, 1.34), (0.4, 1.36), (0.4, 1.41), (0.14, 1.6), (0.05, 1.64), (0.075, 1.74), (0, 1.82)]):
            s.solid(lathe("toro", prof, None, "a", 8, (lx, 0, lz)), "stone", 0xE0E0DC, dens=0.8)
        for a in (-1, 1):
            for b in (-1, 1):
                s.box((lx + a * 0.13 - 0.03, 1.02, lz + b * 0.13 - 0.03), (lx + a * 0.13 + 0.03, 1.34, lz + b * 0.13 + 0.03), "stone", 0xE0E0DC, dens=0.6)
        s.solid(lathe("fire", [(0.07, 1.06), (0.09, 1.18), (0.07, 1.3)], None, "a", 12, (lx, 0, lz)), "lamp", 0xFFFFFF)
        s.light("lamp", "POINT", (lx, 1.18, lz), 60, 0.1)
    # What is left of the bridge. Its stump sags when stood on, and breaks when struck.
    n = s.pivot("bridge", (0, 0, 8.2))
    for sx in (-1, 1):
        s.box((sx * 1.25 - 0.13, -1.0, 8.0), (sx * 1.25 + 0.13, 1.35, 8.26), "wood", 0x7A2E22, "y", bevel=0.02)
        s.solid(lathe("giboshi", [(0, 0.34), (0.03, 0.3), (0.11, 0.2), (0.12, 0.12), (0.07, 0.06), (0.13, 0.04), (0.13, 0), (0, 0)], None, "a", 16, (sx * 1.25, 1.35, 8.13)), "gold", 0xC99A3E)
        s.beam((sx * 0.86, -0.14, 7.9), (sx * 0.86, -0.17, 9.9 + 0.24 * sx), 0.18, 0.2, "wood", 0x5E3A28, bevel=0.02, node=n)
        a = [V(sx * 1.25, 1.0, 8.27), V(sx * 1.34, 0.3, 8.62), V(sx * 1.3, -1.1, 8.8), V(sx * 1.36, -2.6, 8.76)]
        s.solid(sweep("rope", a, lambda t: (0.03 * (1 + 0.15 * np.sin(t * 160)),) * 2, None, "a", n=30, ring=6), "straw", 0xC9A76A)
    for i in range(8):
        z = 8.4 + 0.2 * i
        x0, x1 = -1.12 + (0.34 * r.random() if i > 5 else 0), 1.12 - (0.5 * r.random() if i > 5 else 0)
        s.box((x0, -0.05, 0), (x1, 0.0, 0.18), "wood", 0x8A5C3C, "x", bevel=0.01, R=(0, (r.random() - 0.5) * 4, (r.random() - 0.5) * 2), at=(0, -0.012 - 0.004 * i, z), vary=0.14, node=n)
    # The curtain wall and its gatehouse.
    for sx in (-1, 1):
        near = 13.0
        g = np.array([[V(sx * (near + (32 - near) * u), -0.1 + 3.0 * v, 0.55 * (1 - v) + 0.0) for u in np.linspace(0, 1, 7)] for v in np.linspace(0, 1, 4)], F)
        grid(s, g, "ishi", 0x7E848E, flip=sx < 0, dens=0.15)
        g = np.array([[V(sx * (G + 0.3 + (near - G) * u), -0.1 + 3.0 * v, 0.55 * (1 - v) - 0.07) for u in (0, 1)] for v in (0, 1)], F)
        grid(s, g, "stone", 0x23262C, flip=sx < 0, dens=0.08)
        e = norm(V(0, 0.55, 3.0))
        rubble(s, lambda x, y, sx=sx: (np.stack([sx * (G + 0.36 + x), -0.1 + y, 0.55 * (1 - y / 3.0) - 0.04 + 0 * x], 1), np.broadcast_to(e, (len(x), 3))), near - G - 0.3, 3.0, seed=40 + sx)
        s.sheet((sx * (G + 0.35) if sx > 0 else -32, 2.9, -0.02), (32 - G - 0.35, 0, 0), (0, 2.6, 0), "plaster", WHITE, nu=8, nv=2, dens=0.2)
        for k in range(6):
            x = sx * (4.2 + 4.2 * k)
            s.sheet((x - 0.22, 3.75, 0.0), (0.44, 0, 0), (0, 0.8, 0), "wood", 0x14100F, dens=0.2)
            for e in ((x - 0.28, 3.69, x - 0.22, 4.61), (x + 0.22, 3.69, x + 0.28, 4.61)):
                s.box((e[0], e[1], -0.02), (e[2], e[3], 0.05), "wood", 0x4A3428, "y", bevel=0.006, dens=0.3)
        for y in (2.95, 5.3):
            s.box((sx * (G + 0.3), y - 0.09, -0.02), (sx * 32, y + 0.09, 0.08), "wood", 0x4A3428, "x", bevel=0.01, dens=0.2)
        e, t = ((sx * (G + 1.9), 5.35, 1.15), (sx * 32, 5.35, 1.15)), ((sx * (G + 1.9), 6.5, -0.7), (sx * 32, 6.5, -0.7))
        if sx < 0:
            e, t = (e[1], e[0]), (t[1], t[0])
        slope(s, e, t, 80, 0.085, 0.12, 5, dens=0.22, detail=6)
        s.box((sx * (G + 0.02), -0.1, -0.35), (sx * (G + 0.4), GH + 0.5, 0.32), "wood", 0x5E3A28, "y", bevel=0.03)
        for y in (0.35, 2.6):
            s.box((sx * (G + 0.0), y - 0.1, -0.37), (sx * (G + 0.42), y + 0.1, 0.36), "iron", bevel=0.01)
    s.box((-G - 0.9, GH, -0.4), (G + 0.9, GH + 0.5, 0.38), "wood", 0x5E3A28, "x", bevel=0.03)
    s.box((-G - 0.42, GH + 0.5, -0.1), (G + 0.42, 5.6, 0.0), "plaster", WHITE, bevel=0, faces="Z", dens=0.4)
    e, t = ((-G - 2.0, 4.55, 1.9), (G + 2.0, 4.55, 1.9)), ((-G - 1.5, 6.1, -0.1), (G + 1.5, 6.1, -0.1))
    slope(s, e, t, 22, 0.09, 0.22, 7, dens=0.4, lift=0.32, detail=7)
    ridge(s, (-G - 1.6, 6.05, -0.15), (G + 1.6, 6.05, -0.15), 0.24, 0.42, dens=0.5)
    for sg in (-1, 1):
        shachi(s, (sg * (G + 1.35), 6.42, -0.15), 0.85, -90 * sg)
    for x in np.linspace(-G - 1.6, G + 1.6, 15):
        s.box((x - 0.045, 4.3, 0.0), (x + 0.045, 4.42, 1.72), "wood", 0x7A2E22, "z", bevel=0.01, dens=0.4)
    u0, v0, u1, v1 = art.uvbox("crest")
    s.sheet((-0.42, 3.62, 0.03), (0.84, 0, 0), (0, 0.84, 0), "art", uv=(u0, v0, u1, v1), dens=0.8)
    # Closed leaf of the gate; the game breaks it.
    n = s.pivot("gate", (0, 0, 0))
    for i in range(9):
        a, b = -G + 2 * G * i / 9, -G + 2 * G * (i + 1) / 9
        s.box((a + 0.003, 0.0, -0.06), (b - 0.003, GH, 0.06), "wood", 0x6B3A26, "y", bevel=0.012, node=n, vary=0.1)
    for y in (0.4, 1.5, 2.5):
        s.box((-G + 0.01, y - 0.08, 0.05), (G - 0.01, y + 0.08, 0.1), "iron", bevel=0.008, node=n)
    # Inside: a bare guardroom, seen only when somebody has been thrown into it.
    W, D, H = 3.5, 5.4, 3.7
    s.box((-W, -0.1, -D), (W, 0.0, -0.05), "floor", 0x5A3C2A, "z", bevel=0, faces="Y", dens=0.5)
    s.sheet((-W, 0, -D), (2 * W, 0, 0), (0, H, 0), "plaster", 0x4A3A30, nu=3, nv=2, dens=0.3)
    s.sheet((-W, H, -D), (2 * W, 0, 0), (0, 0, D - 0.3), "wood", 0x3A2418, nu=3, nv=3, dens=0.3)
    for sx in (-1, 1):
        s.sheet((sx * W, 0, -D if sx > 0 else -0.3), (0, 0, sx * (D - 0.3)), (0, H, 0), "plaster", 0x9A8A78, nu=3, nv=2, dens=0.5)
        s.sheet((W if sx > 0 else -G - 0.36, 0, -0.33), (-(W - G - 0.36), 0, 0), (0, H, 0), "plaster", 0xA8988A, nu=2, nv=2, dens=0.8)
        s.box((sx * W - 0.16, 0, -0.5), (sx * W + 0.16, H, -0.2), "wood", 0x5E3A28, "y", bevel=0.02, dens=0.6)
        for y in (0.42, 1.95):
            s.box((sx * (G + 0.36), y - 0.07, -0.42), (sx * W, y + 0.07, -0.3), "wood", 0x6A4430, "x", bevel=0.012, dens=0.7)
        for z in (-1.9, -3.6, -D + 0.1):
            s.box((sx * W - 0.12, 0, z - 0.12), (sx * W + 0.12, H, z + 0.12), "wood", 0x5E3A28, "y", bevel=0.02, dens=0.5)
        # A rack of spears nobody had the time to use.
        for k in range(4):
            z = -1.0 - 0.21 * k
            s.beam((sx * (W - 0.34), 0.02, z), (sx * (W - 0.12), 2.75, z), 0.045, 0.045, "wood", 0x7A2E22, bevel=0.012, dens=0.5)
    s.sheet((G + 0.36, GH + 0.5, -0.33), (-2 * G - 0.72, 0, 0), (0, H - GH - 0.5, 0), "plaster", 0xA8988A, dens=0.6)
    for z in (-1.6, -3.4):
        s.box((-W, H - 0.24, z - 0.1), (W, H, z + 0.1), "wood", 0x5E3A28, "x", bevel=0.02, dens=0.4)
    s.light("lamp", "POINT", (-2.5, 2.3, -4.4), 26, 0.12)
    # An old pine leaning out over nothing.
    bx, bz = 7.4, 6.4
    trunk = [(bx, -0.4, bz), (bx + 0.5, 1.5, bz + 0.5), (bx - 0.3, 2.9, bz + 1.5), (bx - 0.6, 4.0, bz + 3.0)]
    s.solid(sweep("trunk", trunk, lambda t: (0.34 * (1 - 0.62 * t) * (1 + 0.07 * np.sin(t * 44)),) * 2, None, "a", n=26, ring=10), "wood", 0x5A4032, dens=0.6)
    for i, (p, q, rr) in enumerate((((bx + 0.35, 1.9, bz + 0.7), (bx + 2.2, 2.7, bz + 0.6), 1.15), ((bx - 0.2, 2.8, bz + 1.4), (bx - 2.0, 3.3, bz + 1.4), 1.05), ((bx - 0.5, 3.7, bz + 2.6), (bx - 1.8, 4.1, bz + 4.0), 1.0), ((bx - 0.6, 4.0, bz + 3.0), (bx + 0.3, 4.9, bz + 4.2), 1.25), ((bx + 0.2, 2.4, bz + 1.0), (bx + 1.1, 4.0, bz + 1.6), 1.1))):
        s.solid(sweep("limb", [p, (V(*p) + V(*q)) / 2 + V(0, 0.22, 0), q], lambda t: (0.12 * (1 - 0.6 * t),) * 2, None, "a", n=8, ring=7), "wood", 0x5A4032, dens=0.4)
        for j in range(3):
            c = V(*q) + V(np.cos(j * 2.1 + i), 0.12 * j, np.sin(j * 2.1 + i)) * rr * 0.45
            pad = ball(rr * 0.72, rr * 0.2, rr * 0.66).at(*c).push(lambda P: 0.09 * np.abs(np.sin(P[:, 0] * 17 + noise(P, 3) * 5) * np.sin(P[:, 2] * 17 + 1)) + 0.05 * (fbm(P, 5, j) - 0.5), 0.12)
            s.solid(sculpt("pad", pad, 0.075, 900, None, bone="a"), "straw", 0x4A6B42, vary=0.12, dens=0.35)
    # The keep rises behind it all.
    tower(s, (6.0, 9.5, -30.0), 1.25, 4)
    for i, (x, z, h) in enumerate(((-24, -5, 10), (-29, 1, 8), (22, -6, 11), (28, -2, 9), (-19, -9, 12), (16, -8, 9))):
        pine_far(s, x, -0.5, z, h, i + 20)
    s.light("moon", "SUN", (3.2, 5.4, 7.0), 5.6, aim=(0, 0, 0), angle=1.0)
    return s


# --- Hills under the moon --------------------------------------------------------------------
R0 = 46.0  # the toad's road is a circle of this radius


def height(x, z):
    r = np.hypot(x, z)
    P = np.stack([x, 0 * x, z], 1).astype(F)
    base = 15 * (fbm(P, 0.03, 2) - 0.46) + 3.2 * (fbm(P, 0.09, 8) - 0.5)
    road = np.exp(-(((r - R0) / 9.0) ** 2))
    hills = base + 9 * np.clip((r - R0 - 14) / 40, 0, 1) ** 1.4 + 4.0 * np.exp(-((r / 18) ** 2))
    return hills * (1 - road) + 0.6 * np.sin(np.arctan2(x, z) * 5) * road


def valley():
    s = Set("valley", 63)
    g = np.linspace(-1, 1, 121)
    g = np.sign(g) * np.abs(g) ** 1.12 * 92
    X, Z = np.meshgrid(g, g)
    Y = height(X.ravel(), Z.ravel()).reshape(X.shape)
    P = np.stack([X, Y, Z], 2).astype(F)
    c0, c1, c2 = rgb(0x66785A), rgb(0x8C8E62), rgb(0x8E9296)

    def paint(Q, N):
        t = fbm(Q, 0.12, 3)
        c = kit.mixc(np.broadcast_to(c0, Q.shape), c1, np.clip((t - 0.42) * 5, 0, 1))
        c = kit.mixc(c, c2, np.clip((0.82 - N[:, 1]) * 6, 0, 1))
        # The road itself, worn pale by feet somewhat smaller than these.
        off = np.hypot(Q[:, 0], Q[:, 2]) - R0 + 1.6 * (fbm(Q, 0.25, 6) - 0.5)
        return kit.mixc(c, rgb(0xB9A98A), 0.8 * np.exp(-((off / 2.1) ** 4)))

    grid(s, P, "turf", 0xFFFFFF, flip=True, paint=paint, dens=0.02)
    rr = np.random.default_rng(8)
    spots = []
    while len(spots) < 190:
        a, q = rr.random() * 2 * np.pi, 90 * np.sqrt(rr.random())
        if abs(q - R0) < 7.5:
            continue
        x, z = np.sin(a) * q, np.cos(a) * q
        if any((x - u) ** 2 + (z - v) ** 2 < 14 for u, v, *_ in spots):
            continue
        k = 0.8 + 0.7 * rr.random()
        spots.append((x, z, float(height(np.array([x]), np.array([z]))[0]), k, rr.random() * 6.28))
    for x, z, y, k, a in spots:
        # Stand-ins that only cast shadow; the trees themselves are instanced by the game.
        s.solid(lathe("shade", [(2.0 * k * np.cos(q), 2.4 * k * np.sin(q)) for q in np.linspace(-np.pi / 2, np.pi / 2, 6)], None, "a", 7, (x, y + 4.4 * k, z)), "straw", 0x3E5B3C, dens=0.002, node="shade")
    s.nodes["shade"] = [0, 0, 0]
    s.spots = [[round(float(q), 3) for q in (x, y, z, k, a)] for x, z, y, k, a in spots]
    # Boulders and a wayside shrine gate by the road.
    for i in range(26):
        a, q = rr.random() * 6.28, R0 + rr.choice([-1, 1]) * (6.0 + 5 * rr.random())
        x, z = np.sin(a) * q, np.cos(a) * q
        y = float(height(np.array([x]), np.array([z]))[0])
        k = 0.6 + 1.3 * rr.random()
        s.solid(sculpt("boulder", ball(k, k * 0.7, k * 0.85).at(x, y + 0.1, z, r=(0, i * 50, 8)).push(lambda P: 0.32 * k * (fbm(P, 1.4 / k, i) - 0.5), 0.3), 0.18 * k, 260, None, bone="a"), "stone", 0xC6C8C8, vary=0.1, dens=0.08)
    # One where the road runs straight at the moon, one where it passes beside it.
    for a in (0.55, -1.02):
        torii(s, a)
    s.light("moon", "SUN", (4.2, 5.0, 6.0), 5.0, aim=(0, 0, 0), angle=1.2)
    return s


def torii(s, a):
    c, u = V(np.sin(a), 0, np.cos(a)) * (R0 + 0.0), V(np.sin(a), 0, np.cos(a))
    y = float(height(np.array([c[0]]), np.array([c[2]]))[0])
    c = c + V(0, y, 0)
    for sg in (-1, 1):
        s.solid(sweep("pillar", [c + u * 6.2 * sg - V(0, 0.4, 0), c + u * 5.8 * sg + V(0, 9.2, 0)], lambda t: (0.42 - 0.06 * t,) * 2, None, "a", n=5, ring=14), "lacquer", 0xB03A2A, dens=0.12)
    s.solid(sweep("kasagi", [c + u * 8.6 + V(0, 10.1, 0), c + V(0, 9.5, 0), c - u * 8.6 + V(0, 10.1, 0)], lambda t: (0.46, 0.4), None, "a", n=13, ring=8, power=4), "lacquer", 0x2A2226, dens=0.12)
    s.solid(sweep("shimaki", [c + u * 8.0 + V(0, 9.45, 0), c + V(0, 8.95, 0), c - u * 8.0 + V(0, 9.45, 0)], lambda t: (0.36, 0.3), None, "a", n=13, ring=8, power=4), "lacquer", 0xB03A2A, dens=0.12)
    s.solid(sweep("nuki", [c + u * 7.2 + V(0, 7.4, 0), c - u * 7.2 + V(0, 7.4, 0)], lambda t: (0.22, 0.34), None, "a", n=4, ring=8, power=4), "lacquer", 0xB03A2A, dens=0.12)


ROOMS = {"roof": (roof, (0.045, 0.045, 0.045)), "cliff": (cliff, (0.05, 0.05, 0.05)), "valley": (valley, (0.06, 0.06, 0.06))}

if __name__ == "__main__":
    name = sys.argv[1]
    size, spp = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (2048, 256)
    make, sky = ROOMS[name]
    make().bake(size, spp, world={"moon": sky}, out=sys.argv[4] if len(sys.argv) > 4 else "public/stage/sets", ao=1.6)
