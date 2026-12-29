"""Sculpting with signed distance fields: smooth shapes in, clean quads out.

Everything is authored in the game's own axes (Y up, Z towards the viewer, X to
the figure's left) so nothing has to be converted later.
"""

import numpy as np

F = np.float32


def V(*a):
    return np.array(a, F)


def norm(v):
    return v / np.maximum(np.sqrt((v * v).sum(-1, keepdims=True)), 1e-9)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def euler(rx=0, ry=0, rz=0):
    """Degrees, applied X then Y then Z."""
    x, y, z = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


def aim(d, up=(0, 1, 0)):
    """Rotation whose +Y column points along d."""
    y = norm(V(*d))
    u = V(*up)
    if abs(float(y @ u)) > 0.95:
        u = V(0, 0, 1)
    x = norm(np.cross(y, u))
    z = np.cross(x, y)
    return np.stack([x, y, z], 1).astype(F)


# --- Noise -----------------------------------------------------------------
_rng = np.random.default_rng(7)
_lat = _rng.random((32, 32, 32)).astype(F)


def noise(P, f=1.0, seed=0):
    """Smooth value noise in 0..1."""
    q = P * f + seed * 7.31
    i = np.floor(q).astype(np.int32)
    t = (q - i).astype(F)
    t = t * t * (3 - 2 * t)
    a, b = i & 31, (i + 1) & 31
    x0, y0, z0 = a.T
    x1, y1, z1 = b.T
    u, v, w = t.T
    L = _lat
    c00 = L[x0, y0, z0] * (1 - u) + L[x1, y0, z0] * u
    c10 = L[x0, y1, z0] * (1 - u) + L[x1, y1, z0] * u
    c01 = L[x0, y0, z1] * (1 - u) + L[x1, y0, z1] * u
    c11 = L[x0, y1, z1] * (1 - u) + L[x1, y1, z1] * u
    return (c00 * (1 - v) + c10 * v) * (1 - w) + (c01 * (1 - v) + c11 * v) * w


def fbm(P, f=1.0, seed=0, n=3):
    s, a, t = 0, 0.5, 0
    for k in range(n):
        s = s + a * noise(P, f * 2**k, seed + k)
        t += a
        a *= 0.5
    return s / t


# --- Shapes ------------------------------------------------------------------
class Shape:
    def __init__(s, f, lo, hi, tags=()):
        s.f, s.lo, s.hi, s.tags = f, np.array(lo, F), np.array(hi, F), list(tags)

    def __call__(s, P):
        return s.f(P)

    def near(s, P, pad=0.05):
        """Exact within `pad` of the shape's box, a safe lower bound further away."""
        q = np.maximum(np.maximum(s.lo - P, P - s.hi), 0)
        far = np.sqrt((q * q).sum(1))
        m = far < pad
        n = int(m.sum())
        if n == len(P):
            return s.f(P)
        d = far.astype(F)
        if n:
            d[m] = s.f(P[m])
        return d

    def on(s, bone):
        s.tags = [(bone, s.f)]
        return s

    def _box(s, o):
        return np.minimum(s.lo, o.lo), np.maximum(s.hi, o.hi)

    def join(s, o, k=0.0):
        f, g, pad = s.near, o.near, k + 0.04

        def h(P):
            a, b = f(P, pad), g(P, pad)
            if k <= 0:
                return np.minimum(a, b)
            e = np.maximum(k - np.abs(a - b), 0) / k
            return np.minimum(a, b) - e * e * k * 0.25

        lo, hi = s._box(o)
        return Shape(h, lo - k * 0.25, hi + k * 0.25, s.tags + o.tags)  # a soft seam swells past both

    __or__ = join

    def cut(s, o, k=0.0):
        f, g, pad = s.f, o.near, k + 0.04

        def h(P):
            a, b = f(P), -g(P, pad)
            if k <= 0:
                return np.maximum(a, b)
            e = np.maximum(k - np.abs(a - b), 0) / k
            return np.maximum(a, b) + e * e * k * 0.25

        return Shape(h, s.lo, s.hi, s.tags)

    def keep(s, o, k=0.0):
        f, g = s.f, o.f

        def h(P):
            a, b = f(P), g(P)
            if k <= 0:
                return np.maximum(a, b)
            e = np.maximum(k - np.abs(a - b), 0) / k
            return np.maximum(a, b) + e * e * k * 0.25

        return Shape(h, np.maximum(s.lo, o.lo), np.minimum(s.hi, o.hi), s.tags)

    def at(s, x=0, y=0, z=0, r=None, k=1.0):
        """Rotate (degrees or matrix), scale, then move."""
        R = np.eye(3, dtype=F) if r is None else (euler(*r) if len(np.shape(r)) == 1 else np.asarray(r, F))
        t = V(x, y, z)

        def wrap(f):
            return lambda P: f(((P - t) @ R) / F(k)) * F(k)

        c = np.array([[a, b, c] for a in (s.lo[0], s.hi[0]) for b in (s.lo[1], s.hi[1]) for c in (s.lo[2], s.hi[2])])
        c = c * k @ R.T + t
        return Shape(wrap(s.f), c.min(0), c.max(0), [(b, wrap(f)) for b, f in s.tags])

    def squash(s, x=1, y=1, z=1):
        k = V(x, y, z)
        m = float(k.min())
        return Shape(lambda P: s.f(P / k) * F(m), s.lo * k, s.hi * k, [(b, lambda P, f=f: f(P / k) * F(m)) for b, f in s.tags])

    def mirror(s, soft=0.0):
        """Copy to the other side; bones ending in L get their R twin."""
        M = V(-1, 1, 1)

        def h(P):
            Q = P.copy()
            Q[:, 0] = np.sqrt(Q[:, 0] ** 2 + F(soft * soft)) - F(soft * 0.3)
            return s.f(Q)

        lo, hi = s.lo.copy(), s.hi.copy()
        hi[0] = max(abs(lo[0]), abs(hi[0]))
        lo[0] = -hi[0]
        tags = []
        for b, f in s.tags:
            tags.append((b, f))
            if b.endswith("L"):
                tags.append((b[:-1] + "R", lambda P, f=f: f(P * M)))
        return Shape(h, lo, hi, tags)

    def grow(s, r):
        return Shape(lambda P: s.f(P) - F(r), s.lo - r, s.hi + r, s.tags)

    def shell(s, t):
        return Shape(lambda P: np.abs(s.f(P)) - F(t), s.lo - t, s.hi + t, s.tags)

    def push(s, fn, room=0.02):
        """Displace outwards by fn(P) metres."""
        return Shape(lambda P: s.f(P) - fn(P), s.lo - room, s.hi + room, s.tags)

    def grad(s, P, e=0.002):
        g = np.zeros_like(P)
        for i in range(3):
            d = np.zeros(3, F)
            d[i] = e
            g[:, i] = s.f(P + d) - s.f(P - d)
        return norm(g)


def ball(r=1.0, ry=None, rz=None):
    R = V(r, ry or r, rz or r)

    def f(P):
        a = np.sqrt(((P / R) ** 2).sum(1))
        b = np.sqrt(((P / (R * R)) ** 2).sum(1))
        return a * (a - 1) / np.maximum(b, 1e-6)

    return Shape(f, -R, R)


def box(x, y, z, r=0.0):
    b = V(x, y, z) / 2 - r

    def f(P):
        q = np.abs(P) - b
        return np.sqrt((np.maximum(q, 0) ** 2).sum(1)) + np.minimum(q.max(1), 0) - F(r)

    return Shape(f, -b - r, b + r)


def drum(r, h, e=0.0, r2=None):
    """Cylinder (or cone frustum) along Y with softened rims."""
    r2 = r if r2 is None else r2

    def f(P):
        t = np.clip(P[:, 1] / h + 0.5, 0, 1)
        rad = np.hypot(P[:, 0], P[:, 2]) - (r + (r2 - r) * t) + e
        q = np.stack([rad, np.abs(P[:, 1]) - h / 2 + e], 1)
        return np.sqrt((np.maximum(q, 0) ** 2).sum(1)) + np.minimum(q.max(1), 0) - F(e)

    m = max(r, r2)
    return Shape(f, (-m, -h / 2, -m), (m, h / 2, m))


def limb(a, b, r1, r2=None):
    """Capsule whose radius runs from r1 to r2."""
    r2 = r1 if r2 is None else r2
    a, b = V(*a), V(*b)
    ba = b - a
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il = 1 / l2

    def f(P):
        pa = P - a
        y = pa @ ba
        z = y - l2
        x = pa * l2 - y[:, None] * ba
        x2 = (x * x).sum(1)
        y2, z2 = y * y * l2, z * z * l2
        k = np.sign(rr) * rr * rr * x2
        d = (np.sqrt(np.maximum(x2 * a2 * il, 0)) + y * rr) * il - r1
        m = np.sign(z) * a2 * z2 > k
        d = np.where(m, np.sqrt(x2 + z2) * il - r2, d)
        n = ~m & (np.sign(y) * a2 * y2 < k)
        return np.where(n, np.sqrt(x2 + y2) * il - r1, d).astype(F)

    m = max(r1, r2)
    return Shape(f, np.minimum(a, b) - m, np.maximum(a, b) + m)


def ring(R, r, Rz=None, ry=None):
    """Torus around Y; Rz stretches the loop, ry flattens the tube."""
    sz = (Rz or R) / R
    h = (ry or r) / r

    def f(P):
        q = np.stack([np.hypot(P[:, 0], P[:, 2] / sz) - R, P[:, 1] / h], 1)
        return (np.sqrt((q * q).sum(1)) - r) * min(1, h, sz)

    return Shape(f, (-R - r, -r * h, (-R - r) * sz), (R + r, r * h, (R + r) * sz))


def tube(pts, radii, closed=False):
    """Round rod along a polyline."""
    pts = np.asarray(pts, F)
    n = len(pts)
    radii = np.broadcast_to(np.asarray(radii, F), (n,))
    seg = [(i, (i + 1) % n) for i in range(n if closed else n - 1)]

    def f(P):
        best = np.full(len(P), 9, F)
        for i, j in seg:
            a, ba = pts[i], pts[j] - pts[i]
            pa = P - a
            t = np.clip(pa @ ba / max(float(ba @ ba), 1e-9), 0, 1)
            q = pa - t[:, None] * ba
            best = np.minimum(best, np.sqrt((q * q).sum(1)) - (radii[i] + (radii[j] - radii[i]) * t))
        return best

    m = radii.max()
    return Shape(f, pts.min(0) - m, pts.max(0) + m)


def slab(poly, h, e=0.0):
    """Polygon in XY, extruded along Z."""
    p = np.asarray(poly, F)
    n = len(p)

    def f(P):
        q = P[:, :2]
        d = ((q - p[0]) ** 2).sum(1)
        s = np.ones(len(P), F)
        for i in range(n):
            j = i - 1
            ed = p[j] - p[i]
            w = q - p[i]
            t = np.clip(w @ ed / (ed @ ed), 0, 1)
            b = w - t[:, None] * ed
            d = np.minimum(d, (b * b).sum(1))
            c1, c2 = q[:, 1] >= p[i][1], q[:, 1] < p[j][1]
            c3 = ed[0] * w[:, 1] > ed[1] * w[:, 0]
            s = np.where((c1 & c2 & c3) | ~(c1 | c2 | c3), -s, s)
        d2 = s * np.sqrt(d) + e
        q2 = np.stack([d2, np.abs(P[:, 2]) - h / 2 + e], 1)
        return np.sqrt((np.maximum(q2, 0) ** 2).sum(1)) + np.minimum(q2.max(1), 0) - F(e)

    return Shape(f, (*p.min(0), -h / 2), (*p.max(0), h / 2))


def half(n, d=0.0):
    """Half space on the far side of a plane."""
    n = norm(V(*n))
    return Shape(lambda P: P @ n - F(d), (-9, -9, -9), (9, 9, 9))


# --- Meshing -------------------------------------------------------------------
def mesh(shape, h):
    """Naive surface nets with vertices pulled back onto the true surface."""
    lo = shape.lo - 2.5 * h
    B = 8
    n = (np.ceil((shape.hi - shape.lo + 5 * h) / h / B).astype(int) + 1) * B
    c = np.stack(np.meshgrid(*[np.arange(m // B) for m in n], indexing="ij"), -1).reshape(-1, 3)
    mid = lo + (c * B + (B - 1) / 2).astype(F) * h
    d = shape.f(mid.astype(F))
    D = np.where(d < 0, -1, 1).reshape(n // B).astype(F)
    D = np.repeat(np.repeat(np.repeat(D, B, 0), B, 1), B, 2)
    live = c[np.abs(d) < h * B * 0.87 * 1.5 + 0.004]
    o = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing="ij"), -1).reshape(-1, 3)
    for k in range(0, len(live), 512):
        i = (live[k : k + 512, None] * B + o[None]).reshape(-1, 3)
        D[i[:, 0], i[:, 1], i[:, 2]] = shape.f((lo + i.astype(F) * h).astype(F))
    s = D < 0
    a = s[:-1, :-1, :-1]
    same = np.ones_like(a)
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                same &= s[x : n[0] - 1 + x, y : n[1] - 1 + y, z : n[2] - 1 + z] == a
    cells = np.argwhere(~same)
    ident = np.full(same.shape, -1, np.int32)
    ident[tuple(cells.T)] = np.arange(len(cells))
    # Average the crossings along each cell's twelve edges.
    acc = np.zeros((len(cells), 3), F)
    cnt = np.zeros(len(cells), F)
    ax = np.eye(3, dtype=int)
    for e in range(3):
        u, v = (e + 1) % 3, (e + 2) % 3
        for p in (0, 1):
            for q in (0, 1):
                g0 = cells + p * ax[u] + q * ax[v]
                g1 = g0 + ax[e]
                d0, d1 = D[tuple(g0.T)], D[tuple(g1.T)]
                m = (d0 < 0) != (d1 < 0)
                t = d0[m] / (d0[m] - d1[m])
                pt = (g0[m] - cells[m]).astype(F)
                pt[:, e] += t
                acc[m] += pt
                cnt[m] += 1
    P = lo + (cells + acc / cnt[:, None]).astype(F) * h
    quads = []
    for e in range(3):
        u, v = (e + 1) % 3, (e + 2) % 3
        sl0 = [slice(None)] * 3
        sl1 = [slice(None)] * 3
        sl0[e], sl1[e] = slice(0, -1), slice(1, None)
        x0, x1 = s[tuple(sl0)], s[tuple(sl1)]
        g = np.argwhere(x0 != x1)
        g = g[(g[:, u] > 0) & (g[:, v] > 0) & (g[:, u] < n[u] - 1) & (g[:, v] < n[v] - 1)]
        inside = x0[tuple(g.T)]
        q = [ident[tuple((g - a * ax[u] - b * ax[v]).T)] for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
        q = np.stack(q, 1)
        q[~inside] = q[~inside][:, ::-1]
        quads.append(q)
    Q = np.concatenate(quads)
    Q = Q[(Q >= 0).all(1)]
    P = P.astype(F)
    return snap(shape, P, h), Q


def snap(shape, P, h, times=3):
    for _ in range(times):
        d = shape.f(P)
        g = shape.grad(P, h * 0.25)
        P = P - g * np.clip(d, -h, h)[:, None]
    return P.astype(F)


def weights(tags, P, soft=0.035):
    """Which bone moves each point: whichever tagged shape it lies closest to."""
    names = []
    for b, _ in tags:
        if b not in names:
            names.append(b)
    if not names:
        return {}
    D = np.full((len(names), len(P)), 9, F)
    for b, f in tags:
        k = names.index(b)
        D[k] = np.minimum(D[k], f(P))
    w = np.exp(-(D - D.min(0)) / soft)
    w[w < 0.02] = 0
    w /= w.sum(0)
    return {b: w[k] for k, b in enumerate(names)}
