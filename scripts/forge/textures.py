"""Seamless surface textures, made from filtered noise. Each writes colour, normal and
roughness/occlusion maps to public/stage/tex."""

import sys

import numpy as np

from kit import log, mixc, rgb, save_webp
from sdf import F, step

rng = np.random.default_rng(11)


def grid(n):
    v, u = np.meshgrid((np.arange(n) + 0.5) / n, (np.arange(n) + 0.5) / n, indexing="ij")
    return u.astype(F), v.astype(F)


def hiss(n, su, sv, beta=0.0, seed=0):
    """Periodic noise. su/sv: feature size as a fraction of the tile along u and v."""
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.rfftfreq(n)[None] * n
    k = (fx * su) ** 2 + (fy * sv) ** 2
    w = np.exp(-k * 2.2) if beta == 0 else 1 / (1 + k * 6) ** (beta / 2)
    a = np.fft.irfft2(f * w, (n, n))
    a -= a.mean()
    return (a / (a.std() + 1e-9)).astype(F)


def bend(a, du, dv):
    """Resample a periodic image with offsets in tile units."""
    from scipy import ndimage

    n = a.shape[0]
    y, x = np.meshgrid(np.arange(n), np.arange(n), indexing="ij")
    return ndimage.map_coordinates(a, [y + dv * n, x + du * n], order=1, mode="wrap").astype(F)


def normals(h, depth, tile=(1.0, 1.0)):
    """Height in metres over a tile of the given size in metres."""
    n = h.shape[0]
    du = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * depth * n / (2 * tile[0])
    dv = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * depth * n / (2 * tile[1])
    m = np.stack([-du, -dv, np.ones_like(h)], -1)
    return m / np.linalg.norm(m, axis=-1, keepdims=True)


def cavity(h, r=6):
    from scipy import ndimage

    return np.clip(0.5 + (h - ndimage.gaussian_filter(h, r, mode="wrap")) * 1.5, 0, 1)


def out(name, col, nrm, rough, ao=None, q=88):
    d = "public/stage/tex"
    save_webp(f"{d}/{name}_c.webp", col, q)
    save_webp(f"{d}/{name}_n.webp", nrm * 0.5 + 0.5, q)
    a = np.ones_like(rough) if ao is None else ao
    n = rough.shape[0] // 2
    h = lambda x: x.reshape(n, 2, n, 2).mean((1, 3))
    save_webp(f"{d}/{name}_m.webp", np.stack([h(a), h(rough), np.zeros((n, n), F)], -1), q - 6)


def wood(n=1024):
    """Straight-grained cedar: 2 m along the grain, 1 m across."""
    u, v = grid(n)
    w = v + 0.012 * hiss(n, 0.6, 0.18, seed=1) + 0.004 * hiss(n, 0.2, 0.05, seed=2)
    r = np.random.default_rng(3)
    for _ in range(7):  # knots push the rings aside
        cu, cv, s, a = r.random(), r.random(), 0.018 + 0.02 * r.random(), 0.03 + 0.03 * r.random()
        du, dv = (u - cu + 0.5) % 1 - 0.5, (v - cv + 0.5) % 1 - 0.5
        w += a * np.sign(dv) * np.exp(-((du / (s * 3.4)) ** 2)) * np.exp(-np.abs(dv) / (s * 1.8)) * (1 - np.exp(-((dv / (s * 0.5)) ** 2)))
    ph = (w * 17) % 1
    ring = ph**2.4 * step(1.0, 0.93, ph)
    ph2 = (w * 41 + 0.3 * hiss(n, 0.4, 0.1, seed=4)) % 1
    fine = ph2**2 * step(1.0, 0.85, ph2)
    fib = hiss(n, 0.16, 0.0028, seed=5)
    fib2 = hiss(n, 0.05, 0.0016, seed=6)
    pores = np.clip(hiss(n, 0.03, 0.0016, seed=7) - 1.75, 0, 1.2)
    broad = hiss(n, 0.5, 0.09, seed=8)
    t = 0.52 * ring + 0.2 * fine + 0.05 * fib + 0.03 * fib2 + 0.07 * broad
    col = mixc(rgb(0xE6C79C), rgb(0x9A6238), np.clip(t * 1.15 + 0.12, 0, 1))
    col = col * (1 - 0.45 * pores[..., None])
    col = mixc(col, rgb(0xC98C54), 0.3 * step(-0.2, 1.4, broad))
    h = -0.6 * ring - 0.22 * fine + 0.12 * fib + 0.05 * fib2 - 0.8 * pores
    out("wood", np.clip(col, 0, 1), normals(h, 0.0011, (2, 1)), np.clip(0.5 + 0.12 * ring + 0.05 * fib + 0.2 * pores, 0.1, 1), cavity(h))


def plaster(n=1024):
    """Hand-trowelled shikkui, 2 m square."""
    from scipy import ndimage

    a = hiss(n, 0.2, 0.2, 2.6, 21)
    sweepn = bend(hiss(n, 0.09, 0.012, seed=22), 0.08 * hiss(n, 0.3, 0.3, seed=23), 0.08 * hiss(n, 0.3, 0.3, seed=24))
    grit = hiss(n, 0.0016, 0.0016, seed=25)
    c = np.abs(bend(hiss(n, 0.16, 0.16, 1.9, 26), 0.02 * a, 0.02 * sweepn))
    crack = step(0.02, 0.0, c) * step(0.9, 1.5, hiss(n, 0.25, 0.25, seed=27))
    stain = step(0.4, 2.2, hiss(n, 0.22, 0.4, 2.2, 28))
    col = mixc(rgb(0xE9E0CF), rgb(0xCDBFA8), np.clip(0.35 + 0.18 * a + 0.05 * sweepn, 0, 1))
    col = mixc(col, rgb(0xA9947A), 0.45 * stain)
    col = col * (1 - 0.5 * crack[..., None]) * (1 + 0.025 * grit[..., None])
    h = 0.5 * a + 0.35 * sweepn + 0.12 * grit - 3.0 * ndimage.gaussian_filter(crack, 1, mode="wrap")
    out("plaster", np.clip(col, 0, 1), normals(h, 0.0012, (2, 2)), np.clip(0.86 + 0.03 * grit, 0, 1), cavity(h, 10))


def tatami(n=1024):
    """Woven rush, 0.9 m square."""
    u, v = grid(n)
    rows, reeds = 90, 60
    off = (np.floor(v * rows) % 2) * 0.5
    a = np.abs(np.sin(np.pi * (u * reeds + off)))
    b = np.sin(np.pi * ((v * rows) % 1))
    tone = hiss(n, 0.4, 0.004, seed=31)
    t2 = hiss(n, 0.5, 0.5, seed=32)
    h = (0.35 + 0.65 * a**0.5) * b**0.6
    col = mixc(rgb(0xC9B87A), rgb(0xA8A05E), np.clip(0.5 + 0.22 * tone + 0.12 * t2, 0, 1))
    col = col * (0.62 + 0.42 * h[..., None])
    out("tatami", np.clip(col, 0, 1), normals(h, 0.0016, (0.9, 0.9)), np.clip(0.72 - 0.12 * h, 0, 1), 0.5 + 0.5 * h)


def stone(n=1024):
    """Dressed granite, 2 m square."""
    a = hiss(n, 0.25, 0.25, 2.4, 41)
    b = hiss(n, 0.03, 0.03, 1.6, 42)
    p = np.clip(hiss(n, 0.006, 0.006, seed=43) - 1.4, 0, 2)
    speck = hiss(n, 0.0025, 0.0025, seed=44)
    moss = step(0.8, 2.0, hiss(n, 0.12, 0.12, 2.0, 45) + 0.4 * b)
    col = mixc(rgb(0x9A9A98), rgb(0x6E6D70), np.clip(0.5 + 0.25 * a + 0.12 * b, 0, 1))
    col = col * (1 + 0.07 * speck[..., None]) * (1 - 0.3 * np.clip(p, 0, 1)[..., None])
    col = mixc(col, rgb(0x5E6B3E), moss * 0.55)
    h = 0.9 * a + 0.45 * b - 1.0 * p + 0.08 * speck
    out("stone", np.clip(col, 0, 1), normals(h, 0.0042, (2, 2)), np.clip(0.82 - 0.05 * b, 0.3, 1), cavity(h, 8))


def clay(n=512):
    """Smoked roof tile."""
    a = hiss(n, 0.3, 0.3, 2.2, 51)
    g = hiss(n, 0.004, 0.004, seed=52)
    s = hiss(n, 0.5, 0.012, seed=53)
    col = mixc(rgb(0x8C929C), rgb(0x565B66), np.clip(0.5 + 0.25 * a + 0.07 * s, 0, 1)) * (1 + 0.03 * g[..., None])
    h = 0.4 * a + 0.15 * g + 0.2 * s
    out("clay", np.clip(col, 0, 1), normals(h, 0.0011, (1, 1)), np.clip(0.46 + 0.09 * a, 0.2, 1), cavity(h))


def iron(n=512):
    """Hammered black iron."""
    a = hiss(n, 0.035, 0.035, seed=61)
    b = hiss(n, 0.3, 0.3, 2.4, 62)
    rust = step(0.9, 2.2, hiss(n, 0.08, 0.08, 1.8, 63))
    col = mixc(rgb(0x4B4A50), rgb(0x2B2A30), np.clip(0.5 + 0.2 * b, 0, 1))
    col = mixc(col, rgb(0x6A3A22), rust * 0.6)
    out("iron", np.clip(col, 0, 1), normals(a, 0.0016, (0.6, 0.6)), np.clip(0.5 + 0.08 * b + 0.3 * rust, 0.2, 1), cavity(a, 12))


def leaf(n=1024):
    """Gold leaf laid in squares over paper."""
    u, v = grid(n)
    k = 6
    gu, gv = np.floor(u * k), np.floor(v * k)
    r = np.mod(np.sin(gu * 12.9898 + gv * 78.233) * 43758.5, 1).astype(F)
    fu, fv = (u * k) % 1, (v * k) % 1
    wob = 0.02 * hiss(n, 0.02, 0.02, seed=71)
    seam = np.maximum(step(0.045, 0.02, np.minimum(fu, 1 - fu) + wob), step(0.045, 0.02, np.minimum(fv, 1 - fv) + wob))
    a = hiss(n, 0.3, 0.3, 2.2, 72)
    crin = hiss(n, 0.012, 0.012, 1.6, 73)
    wear = step(1.3, 2.3, hiss(n, 0.05, 0.05, 1.8, 74))
    col = mixc(rgb(0xD9A441), rgb(0xB47E28), np.clip(0.4 + 0.2 * a + 0.35 * (r - 0.5), 0, 1))
    col = mixc(col, rgb(0xF2CC73), seam * 0.45)
    col = mixc(col, rgb(0x6E4422), wear * 0.55)
    h = 0.5 * crin + 0.5 * seam
    out("leaf", np.clip(col, 0, 1), normals(h, 0.0008, (1, 1)), np.clip(0.4 + 0.05 * crin + 0.3 * wear, 0.15, 1), None)


def cloth(n=512):
    """Plain weave, 0.16 m square."""
    u, v = grid(n)
    k = 32
    a, b = np.sin(np.pi * u * k * 2), np.sin(np.pi * v * k * 2)
    over = (np.floor(u * k * 2) + np.floor(v * k * 2)) % 2
    h = np.where(over > 0, np.abs(a) * (0.6 + 0.4 * np.abs(b)), np.abs(b) * (0.6 + 0.4 * np.abs(a)))
    t = hiss(n, 0.4, 0.01, seed=81) + hiss(n, 0.01, 0.4, seed=82)
    g = np.clip(0.72 + 0.26 * h + 0.03 * t, 0, 1)
    out("cloth", np.repeat(g[..., None], 3, -1), normals(h, 0.0012, (0.16, 0.16)), np.full((n, n), 0.9, F), 0.6 + 0.4 * h)


def bark(n=512):
    """Thatch, straw and rope: loose parallel fibres."""
    a = hiss(n, 0.35, 0.006, seed=91)
    b = hiss(n, 0.12, 0.02, seed=92)
    h = 0.6 * a + 0.4 * b
    col = mixc(rgb(0xD9BE86), rgb(0x8A6A3C), np.clip(0.5 - 0.25 * h, 0, 1))
    out("straw", np.clip(col, 0, 1), normals(h, 0.0022, (0.5, 0.5)), np.full((n, n), 0.92, F), cavity(h, 5))


def cells(n, cols, rows, seed, jitter=0.8):
    """Periodic Voronoi: distance to the nearest and second centre (in cells), and whose cell it is."""
    r = np.random.default_rng(seed)
    P = np.stack([r.random((rows, cols)), r.random((rows, cols))], -1).astype(F) * jitter + (1 - jitter) / 2
    u, v = grid(n)
    du, dv = 0.035 * hiss(n, 0.06, 0.06, seed=seed + 1), 0.03 * hiss(n, 0.06, 0.06, seed=seed + 2)
    x, y = u * cols + du * 3, v * rows + dv * 3
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    f1, f2 = np.full((n, n), 9.0, F), np.full((n, n), 9.0, F)
    who = np.zeros((n, n), int)
    for j in range(-2, 3):
        for i in range(-2, 3):
            cx, cy = (ix + i) % cols, (iy + j) % rows
            q = P[cy, cx]
            d = np.maximum(np.abs(ix + i + q[..., 0] - x), np.abs(iy + j + q[..., 1] - y)) * 0.55 + 0.45 * np.hypot(ix + i + q[..., 0] - x, iy + j + q[..., 1] - y)
            near = d < f1
            f2 = np.where(near, f1, np.minimum(f2, d))
            who = np.where(near, cy * cols + cx, who)
            f1 = np.minimum(f1, d)
    return f1, f2, who


def ishi(n=1024):
    """Dry-stone castle wall, 4 m square: big faces wedged with small ones."""
    from scipy import ndimage

    f1, f2, who = cells(n, 8, 11, 101)
    g = f2 - f1
    r = np.random.default_rng(5)
    tone, warm, tip = r.random(88).astype(F)[who], r.random(88).astype(F)[who], r.random(88).astype(F)[who]
    face = step(0.02, 0.2, g)
    joint = step(0.11, 0.03, g)
    a, b = hiss(n, 0.05, 0.05, 2.0, 102), hiss(n, 0.012, 0.012, 1.4, 103)
    p = np.clip(hiss(n, 0.004, 0.004, seed=104) - 1.3, 0, 2)
    u, v = grid(n)
    h = 6.0 * face**0.6 + 1.1 * a + 0.5 * b - 0.6 * p + 1.6 * tone
    col = mixc(rgb(0xA2A3A2), rgb(0x6C6E74), np.clip(0.25 + 0.75 * tone + 0.1 * a, 0, 1))
    col = mixc(col, rgb(0x9A8468), 0.45 * step(0.55, 1.0, warm))
    col = col * (1 + 0.05 * b[..., None]) * (1 - 0.25 * np.clip(p, 0, 1)[..., None])
    moss = step(0.7, 2.0, hiss(n, 0.1, 0.1, 2.0, 105) + 1.3 * joint)
    col = mixc(col, rgb(0x56643C), moss * 0.5)
    col = col * (1 - 0.86 * joint[..., None]) * (0.8 + 0.2 * face[..., None])
    out("ishi", np.clip(col, 0, 1), normals(ndimage.gaussian_filter(h, 0.8, mode="wrap"), 0.011, (4, 4)), np.clip(0.86 - 0.04 * b, 0.3, 1), 1 - 0.7 * joint)


def rock(n=1024):
    """Weathered cliff, 5 m square: strata, cracks and moss."""
    a = hiss(n, 0.22, 0.12, 2.2, 111)
    b = hiss(n, 0.05, 0.03, 1.8, 112)
    c = np.abs(bend(hiss(n, 0.12, 0.2, 1.9, 113), 0.03 * a, 0.02 * b))
    d = np.abs(bend(hiss(n, 0.05, 0.09, 1.8, 114), 0.02 * b, 0.02 * a))
    crack = np.maximum(step(0.09, 0.0, c), 0.6 * step(0.07, 0.0, d))
    lay = np.abs(((grid(n)[1] * 6 + 0.35 * a) % 1) - 0.5) * 2
    h = 1.6 * a + 0.8 * b + 1.4 * lay - 2.6 * crack
    col = mixc(rgb(0x9A9C9E), rgb(0x5C5F68), np.clip(0.5 + 0.2 * a - 0.35 * (lay - 0.5) + 0.1 * b, 0, 1))
    moss = step(0.5, 1.9, hiss(n, 0.12, 0.08, 2.0, 115) + 0.5 * (1 - lay))
    col = mixc(col, rgb(0x55633E), moss * 0.6) * (1 - 0.7 * crack[..., None])
    out("rock", np.clip(col, 0, 1), normals(h, 0.02, (5, 5)), np.clip(0.88 - 0.05 * b, 0.4, 1), 1 - 0.6 * crack)


def turf(n=1024):
    """Rough meadow, 3 m square."""
    a, b = hiss(n, 0.3, 0.3, seed=121), hiss(n, 0.3, 0.3, seed=122)
    h = np.maximum(bend(hiss(n, 0.0035, 0.032, seed=123), 0.03 * a, 0.03 * b), bend(hiss(n, 0.03, 0.0035, seed=124), 0.03 * b, 0.03 * a) - 0.15)
    h2 = bend(hiss(n, 0.006, 0.05, seed=125), 0.05 * b, 0.02 * a)
    big = hiss(n, 0.16, 0.16, 2.0, 126)
    t = np.clip(0.42 + 0.2 * h + 0.1 * h2, 0, 1)
    col = mixc(rgb(0x2E3B22), rgb(0x9AA45E), t)
    col = mixc(col, rgb(0xB49A5C), 0.5 * step(0.5, 2.0, big))
    out("turf", np.clip(col, 0, 1), normals(h + 0.6 * h2 + 0.8 * big, 0.006, (3, 3)), np.full((n, n), 0.95, F), np.clip(0.35 + 0.65 * t, 0, 1), q=82)


def mean(name):
    from PIL import Image

    a = np.asarray(Image.open(f"public/stage/tex/{name}_c.webp").convert("RGB"), F) / 255
    print(name, [round(float(x), 4) for x in np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).mean((0, 1))])


if __name__ == "__main__":
    pick = sys.argv[1:] or ["wood", "plaster", "tatami", "stone", "clay", "iron", "leaf", "cloth", "bark", "ishi", "rock", "turf"]
    for p in pick:
        globals()[p]()
        mean({"bark": "straw"}.get(p, p))
