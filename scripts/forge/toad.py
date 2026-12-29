"""The great toad who guards the mountain. One unit is one metre: about nine from nose to tail."""

import numpy as np

import brush
import kit
import sdf
from kit import bezier, figure, lathe, mixc, rgb, sculpt, sweep
from ninja import mirrored
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, norm, ring, step, tube

MOSS, DEEP, BELLY, AMBER, STRAW = 0x64803A, 0x2B3A1F, 0xEAD8A0, 0xD98A2B, 0xE4D3A4

EYE = V(1.06, 3.36, 2.12)
BONES = {
    "root": (None, (0, 0, 0)),
    "hips": ("root", (0, 1.5, -1.5)),
    "chest": ("hips", (0, 1.9, 0.1)),
    "head": ("chest", (0, 2.35, 1.3)),
    "jaw": ("head", (0, 2.2, 1.0)),
    "sac": ("jaw", (0, 1.7, 2.2)),
    "eyeL": ("head", tuple(EYE)),
    "lidL": ("head", tuple(EYE)),
    "eyeR": ("head", tuple(EYE * V(-1, 1, 1))),
    "lidR": ("head", tuple(EYE * V(-1, 1, 1))),
}
SH, EL, WR = V(1.35, 1.65, 0.95), V(2.15, 1.15, 0.65), V(1.95, 0.3, 1.35)  # foreleg
TH, KN, AN, TO = V(1.25, 1.25, -1.6), V(2.45, 1.75, 0.0), V(1.85, 0.42, -2.0), V(2.35, 0.18, -0.55)  # hind leg
for side, m in (("L", 1), ("R", -1)):
    M = V(m, 1, 1)
    for b, par, p in (("up", "chest", SH), ("lo", "up" + side, EL), ("paw", "lo" + side, WR), ("thigh", "hips", TH), ("shank", "thigh" + side, KN), ("heel", "shank" + side, AN), ("sole", "heel" + side, TO)):
        BONES[b + side] = (par, tuple(p * M))


def body():
    s = ball(1.75, 1.35, 2.1).at(0, 1.62, -0.75, r=(-14, 0, 0)).on("hips")
    s = s.join(ball(1.72, 1.32, 1.55).at(0, 1.75, 0.55, r=(-12, 0, 0)).on("chest"), 0.8)
    s = s.join(ball(0.75, 0.6, 0.9).at(0, 1.05, -2.55).on("hips"), 0.7)
    # Broad flat head with a shelf over each eye.
    s = s.join(ball(1.6, 0.86, 1.35).at(0, 2.5, 1.65, r=(-6, 0, 0)).on("head"), 0.5)
    s = s.join(ball(1.28, 0.5, 0.8).at(0, 2.32, 2.45).on("head"), 0.4)
    return s.join(ball(0.56, 0.56, 0.62).at(1.0, 3.16, 1.72).mirror().on("head"), 0.3)


def lower():
    s = ball(1.5, 0.62, 1.42).at(0, 1.92, 1.55, r=(5, 0, 0)).on("jaw")
    s = s.join(ball(1.05, 0.36, 0.6).at(0, 1.95, 2.55).on("jaw"), 0.3)
    return s.join(ball(0.95, 0.62, 0.8).at(0, 1.62, 1.75).on("sac"), 0.3)


# The mouth line sweeps up at the corners: he always looks amused.
LINE = lambda P: P[:, 1] - (2.1 + 0.2 * (np.abs(P[:, 0]) / 1.2) ** 2.6 - 0.05 * np.cos(P[:, 0] * 2.4))


_field = None


def warts(P):
    """Bumps of two sizes. Worked out once on a grid, then read back by interpolation."""
    global _field
    lo, hi, h = V(-3.4, -0.2, -4.0), V(3.4, 4.4, 4.0), 0.045
    if _field is None:
        n = np.ceil((hi - lo) / h).astype(int) + 1
        G = [lo[i] + h * np.arange(n[i], dtype=F) for i in range(3)]
        out = np.zeros(n, F)
        r = np.random.default_rng(7)
        for cell, amp, chance in ((0.62, 0.085, 0.62), (0.34, 0.045, 0.6)):
            m = np.ceil((hi - lo) / cell).astype(int) + 1
            best = np.full(n, 9.0, F)
            for i in range(m[0]):
                for j in range(m[1]):
                    for k in range(m[2]):
                        if r.random() > chance:
                            continue
                        c = lo + (V(i, j, k) + r.random(3).astype(F)) * cell
                        rad = cell * (0.2 + 0.22 * r.random())
                        a = np.maximum(((c - rad - lo) / h).astype(int), 0)
                        z = np.minimum(((c + rad - lo) / h).astype(int) + 2, n)
                        if (a >= z).any():
                            continue
                        X, Y, Z = np.ix_(G[0][a[0]:z[0]] - c[0], G[1][a[1]:z[1]] - c[1], G[2][a[2]:z[2]] - c[2])
                        sl = tuple(slice(a[q], z[q]) for q in range(3))
                        best[sl] = np.minimum(best[sl], np.sqrt(X * X + Y * Y + Z * Z) / rad)
            out += amp * np.clip(1 - best * best, 0, 1) ** 1.4
        from scipy.ndimage import gaussian_filter, spline_filter

        _field = spline_filter(gaussian_filter(out, 0.7), order=3).astype(F)
    from scipy.ndimage import map_coordinates

    # Cubic, because a normal map would show every facet of anything less.
    return np.maximum(map_coordinates(_field, ((P - lo) / h).T, order=3, mode="nearest", prefilter=False), 0).astype(F)


def hide_paint(shape, back=None):
    """Moss green over the back, cream below, amber-ringed spots."""
    c0, c1, c2 = rgb(MOSS), rgb(DEEP), rgb(BELLY)

    def paint(P, N):
        t = fbm(P, 0.9, 4)
        # Which way the hide faces, not which way each wart does.
        N = norm(back.grad(P)) if back is not None else N
        up = step(-0.25, 0.5, N[:, 1] + 0.35 * (t - 0.5) + 0.25 * step(1.4, 2.4, P[:, 1]))
        col = mixc(np.broadcast_to(c2, P.shape) * (0.92 + 0.16 * noise(P, 3, 5))[:, None], np.broadcast_to(c0, P.shape), up)
        # Blotches with a pale rim.
        b = fbm(P, 1.35, 11)
        spot, rim = step(0.565, 0.6, b) * up, step(0.525, 0.56, b) * step(0.61, 0.57, b) * up
        col = mixc(col, c1, spot * 0.85)
        col = mixc(col, rgb(0xC9B45A), rim * 0.6)
        w = np.clip(warts(P) / 0.075, 0, 1)
        col = mixc(col, rgb(0xB7A24C), w * up * 0.55 * (1 - 0.4 * spot))
        col = mixc(col, rgb(0xC07C4A), step(0.5, 0.0, up) * step(0.55, 0.72, noise(P, 2.2, 8)) * 0.22)
        _, cav = brush.worn(shape, P, N, 0.05)
        col = col * (1 - 0.5 * cav)[:, None]
        r = 0.52 + 0.2 * (noise(P, 8, 2) - 0.5) - 0.1 * w
        return np.clip(col, 0, 1), np.clip(r, 0.2, 1), np.zeros(len(P), F)

    return paint


def folds(P):
    s = np.abs(P[:, 0])
    flank = step(1.1, 1.55, s) * step(-2.2, -0.6, P[:, 2]) * step(1.2, 0.2, P[:, 2])
    chin = step(2.0, 1.7, P[:, 1]) * step(0.6, 1.1, P[:, 2])
    return 0.035 * np.sin(P[:, 2] * 7 + noise(P, 1.2) * 6) * flank + 0.02 * np.sin(P[:, 1] * 16 + noise(P, 1.5) * 4) * chin


def eyes():
    out = []
    C = EYE

    def iris(P, N):
        q = P - C
        d = norm(q)
        f = norm(V(0.34, 0.0, 1))
        a = np.arccos(np.clip(d @ f, -1, 1))
        x = norm(np.cross(V(0, 1, 0), f))
        u, v = d @ x, d[:, 1] - d @ f * 0.0
        streak = fbm(np.stack([np.arctan2(v, u) * 2.2, a * 1.2, 0 * a], 1).astype(F), 3, 3)
        c = mixc(rgb(0xFFC83A) * (0.7 + 0.6 * streak)[:, None], rgb(0xB4460C), step(0.55, 1.05, a))
        # A flat bar of a pupil with a gold rim.
        bar = (np.abs(u / 0.52) ** 2.2 + np.abs(v / 0.24) ** 2.2) ** (1 / 2.2)
        c = mixc(c, rgb(0xFFE9A0), step(1.28, 1.12, bar) * 0.8)
        c = mixc(c, rgb(0x080507), step(1.06, 0.98, bar))
        return np.clip(c, 0, 1), np.full(len(P), 0.08, F), np.zeros(len(P), F)

    e = [sculpt("eye", ball(0.47).at(*C), 0.055, 800, iris, bone="eyeL", tag="glow", dens=2.4)]
    # Upper lid: half a shell, hinged on the eye's own centre, stored open.
    k = norm(V(0, -1, 0.42))
    lid = ball(0.57).at(*C).cut(ball(0.482).at(*C), 0.012).cut(half(-k, 0.06 - float(k @ C)), 0.05)
    e.append(sculpt("lid", lid, 0.03, 900, hide_paint(lid), bone="lidL"))
    return e + mirrored(e)


def fingers(at, dirs, r, bone):
    s = None
    at = V(*at)
    for yaw, L in dirs:
        d = V(np.sin(np.radians(yaw)), 0, np.cos(np.radians(yaw)))
        a, k, b = at + d * 0.14, at + d * L * 0.55 + V(0, 0.1, 0), at + d * L
        a[1], b[1] = at[1] - 0.02, 0.13
        f = limb(a, k, r * 1.15, r).join(limb(k, b, r, r * 0.86), 0.05).join(ball(r * 1.5, r * 0.95, r * 1.5).at(*b), 0.06)
        s = f if s is None else s.join(f, 0.09)
    return s.on(bone)


def legs():
    out = []
    fore = limb(SH, EL, 0.6, 0.44).on("upL").join(limb(EL, WR, 0.42, 0.27).on("loL"), 0.18)
    paw = ball(0.38, 0.22, 0.36).at(*(WR + V(0, -0.1, 0.06))).on("pawL").join(fingers(WR + V(0, -0.12, 0.05), ((-38, 0.95), (-6, 1.1), (28, 1.05), (66, 0.85)), 0.105, "pawL"), 0.12)
    f = fore.join(paw, 0.16).cut(half((0, 1, 0), 0.03), 0.03)
    fine = f.push(lambda P: warts(P) * step(0.4, 1.0, P[:, 1]) * 0.8, 0.09)
    out.append(sculpt("foreleg", f, 0.052, 2600, hide_paint(fine, f), soft=0.3, fine=fine))
    # The hind leg folds like a jack-knife.
    h = limb(TH, KN, 0.78, 0.52).on("thighL").join(limb(KN, AN, 0.5, 0.27).on("shankL"), 0.12)
    foot = limb(AN, TO, 0.26, 0.2).on("heelL").join(fingers(TO + V(-0.02, 0.0, -0.15), ((-26, 1.15), (0, 1.5), (24, 1.55), (48, 1.25), (78, 0.85)), 0.1, "soleL"), 0.14)
    web = sdf.Shape(lambda P: np.maximum(np.abs(P[:, 1] - 0.1 - 0.05 * np.cos(np.arctan2(P[:, 0] - TO[0], P[:, 2] - TO[2] + 0.15) * 15)) - 0.035, np.hypot(P[:, 0] - TO[0], P[:, 2] - TO[2] + 0.15) - 1.05 + 0.12 * np.cos(np.arctan2(P[:, 0] - TO[0], P[:, 2] - TO[2] + 0.15) * 15)), (TO[0] - 1.3, 0, TO[2] - 1.4), (TO[0] + 1.3, 0.3, TO[2] + 1.4)).keep(sdf.Shape(lambda P: np.maximum(-0.55 - np.arctan2(P[:, 0] - TO[0], P[:, 2] - TO[2] + 0.15), np.arctan2(P[:, 0] - TO[0], P[:, 2] - TO[2] + 0.15) - 1.4) * 0.5, (-9, -9, -9), (9, 9, 9))).on("soleL")
    h2 = h.join(foot, 0.14).join(web, 0.05).cut(half((0, 1, 0), 0.03), 0.03)
    fine = h2.push(lambda P: warts(P) * step(0.4, 1.0, P[:, 1]), 0.1)
    out.append(sculpt("hindleg", h2, 0.055, 3400, hide_paint(fine, h2), soft=0.3, fine=fine))
    return out + mirrored(out)


def dress():
    """Straw rope with paper streamers round the neck, and a seat upon the back."""
    out = []
    B = body()
    a = np.linspace(0, 2 * np.pi, 60, endpoint=False)
    P = np.stack([np.sin(a) * 2.4, 1.9 + np.cos(a) * 2.2, 0.98 - 0.95 * np.cos(a)], 1).astype(F)
    c = V(0, 1.75, 0.35)
    for _ in range(60):
        g = B.grad(P)
        g[:, 2] *= 0.15
        P -= norm(g) * (B.f(P) - 0.14)[:, None] * 0.7
    keep = P
    an = lambda Q: np.arctan2(Q[:, 0], Q[:, 1] - 1.8)
    rope = tube(P, 0.19, True).push(lambda Q: 0.05 * np.sin(an(Q) * 34 + (Q[:, 2] - 0.4) * 11), 0.08)
    strand = lambda Q, N, col, r, m: (col * (0.86 + 0.2 * np.sin((an(Q) * 34 + (Q[:, 2] - 0.4) * 11) * 5 + Q[:, 0] * 30))[:, None], r, m)
    rp = brush.cloth(STRAW, rope, dark=0x7A5A2C, light=0xFFF6DA, r=0.95, extra=strand)
    neck = lambda Q: {"chest": 1.0 + 0 * Q[:, 0]}
    out.append(sculpt("shimenawa", rope, 0.055, 3400, rp, weigh=neck, hide=[B.grow(-0.02)]))
    # Paper streamers: folded white zigzags.
    white = lambda Q, N: (np.broadcast_to(rgb(0xF7F3E8), Q.shape) * (0.92 + 0.08 * noise(Q, 6))[:, None], np.full(len(Q), 0.85, F), np.zeros(len(Q), F))
    for t in (np.pi - 0.95, np.pi - 0.5, np.pi, np.pi + 0.5, np.pi + 0.95):
        i = int(((t % (2 * np.pi)) / (2 * np.pi)) * 60) % 60
        p0 = keep[i] + V(0, -0.12, 0)
        o = norm(p0 - c) * V(1, 0, 1)
        o = norm(o + V(0, 0, 0.6))
        side = norm(np.cross(V(0, 1, 0), o))
        p = p0 + o * 0.2
        for k in range(4):
            q = p + V(0, -0.21, 0) + side * (0.13 if k % 2 == 0 else -0.13) + o * 0.02
            out.append(sweep("shide", [p, q], lambda t: (0.13, 0.012), white, "chest", n=3, ring=6, up=tuple(o), power=5))
            p = q
    # Seat: lacquered boards, a red cushion, gold tassels.
    top = V(0, 3.12, -0.55)
    for _ in range(40):
        top = top - V(0, 1, 0) * float(B.f(top[None])[0]) * 0.8
    return out + seat(top + V(0, 0.05, 0))


def seat(T):
    out = []
    pad = box(1.5, 0.3, 1.35, 0.14).at(*(T + V(0, 0.12, 0)), r=(-6, 0, 0)).push(lambda Q: -0.05 * np.exp(-((Q[:, 0] - T[0]) ** 2 + (Q[:, 2] - T[2]) ** 2) / 0.02) + 0.012 * np.sin(np.arctan2(Q[:, 0] - T[0], Q[:, 2] - T[2]) * 16), 0.06)

    def quilt(Q, N, col, r, m):
        x, z = np.abs(Q[:, 0] - T[0]), np.abs(Q[:, 2] - T[2])
        e = step(0.03, 0.015, np.abs(np.maximum(x / 0.75, z / 0.675) - 0.86))
        d = np.hypot(x, z)
        k = np.maximum(e, step(0.022, 0.012, np.abs(d - 0.3)))
        return mixc(col, rgb(0xE2A63A), k), r - 0.3 * k, m + 0.7 * k

    out.append(sculpt("cushion", pad, 0.042, 1300, brush.cloth(0xA81F2E, pad, dark=0x4E0C1C, light=0xE2504A, r=0.7, extra=quilt), bone="chest"))
    base = box(1.75, 0.14, 1.6, 0.05).at(*(T + V(0, -0.05, 0)), r=(-6, 0, 0))
    out.append(sculpt("board", base, 0.05, 700, brush.lacquer(0x1C1418, base), bone="chest"))
    for sx in (-1, 1):
        for sz in (-1, 1):
            q = T + V(sx * 0.74, 0.13 + (-0.07 if sz < 0 else 0.07), sz * 0.66)
            out.append(sculpt("tuft", ball(0.09).at(*q).join(limb(q + V(sx * 0.04, -0.08, sz * 0.03), q + V(sx * 0.07, -0.36, sz * 0.06), 0.05, 0.085), 0.03).push(lambda Q: 0.01 * np.sin(np.arctan2(Q[:, 0] - q[0], Q[:, 2] - q[2]) * 11), 0.02), 0.035, 320, brush.gold(), bone="chest"))
    print("seat at", [round(float(x), 3) for x in T + V(0, 0.27, 0)])
    return out


def build():
    B, L = body(), lower()
    over = sdf.Shape(lambda P: LINE(P) * 0.9, (-9, -9, 0.9), (9, 9, 9))
    # Slit between the lips; the jaw is a separate shell that slides behind the upper one.
    skin = B.cut(sdf.Shape(lambda P: np.maximum(LINE(P) * 0.9, 0.95 - P[:, 2]), (-3, 0, 0.9), (3, 3, 4)), 0.05)
    fine = skin.push(lambda P: warts(P) * step(1.2, 2.0, P[:, 1]) * step(-0.4, 0.3, LINE(P) + 0.0) * step(0.55, 0.8, np.sqrt((np.abs(P[:, 0]) - EYE[0]) ** 2 + (P[:, 1] - EYE[1]) ** 2 + (P[:, 2] - EYE[2]) ** 2)) + folds(P), 0.13)

    def lips(base):
        def paint(P, N):
            c, r, m = base(P, N)
            k = step(0.09, 0.03, np.abs(LINE(P))) * step(0.9, 1.3, P[:, 2]) * step(0.6, 0.2, np.abs(N[:, 1]))
            inn = step(-0.55, -0.9, N[:, 1]) * step(0.05, 0.02, np.abs(LINE(P) - 0.0)) * step(0.95, 1.1, P[:, 2])
            c = mixc(c, rgb(0x4A2A26), k * 0.55)
            c = mixc(c, rgb(0x140A0A), step(1.0, 0.7, np.hypot((np.abs(P[:, 0]) - 0.26) / 0.075, (P[:, 1] - 2.63) / 0.045)) * (P[:, 2] > 2.0))
            return mixc(c, rgb(0x8E3A3E), inn), r - 0.15 * k, m
        return paint

    out = [sculpt("body", skin, 0.062, 7600, lips(hide_paint(fine, skin)), soft=0.5, fine=fine, dens=1.15)]
    jaw = L.cut(sdf.Shape(lambda P: -(LINE(P) + 0.03) * 0.9, (-3, 0, -3), (3, 4, 5)), 0.05).cut(ball(1.12, 0.4, 1.35).at(0, 2.3, 1.55), 0.08)
    jf = jaw.push(folds, 0.05)

    def mouth(P, N):
        c, r, m = hide_paint(jf, jaw)(P, N)
        inn = step(0.0, 0.35, N[:, 1]) * step(-0.5, -0.02, LINE(P) + 0.3) * step(1.12, 1.0, np.sqrt((P[:, 0] / 1.12) ** 2 + ((P[:, 2] - 1.55) / 1.35) ** 2))
        lip = step(0.12, 0.05, np.abs(LINE(P) + 0.04)) * (1 - inn)
        c = mixc(c, rgb(0x4A2A26), lip * 0.45)
        c = mixc(c, rgb(0xB5484E) * (0.7 + 0.4 * noise(P, 3)[:, None]), inn)
        return np.clip(c, 0, 1), r - 0.25 * inn, m

    out.append(sculpt("jaw", jaw, 0.055, 2600, mouth, soft=0.35, fine=jf))
    return out + eyes() + legs() + dress()


if __name__ == "__main__":
    import sys

    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    figure("toad", build(), BONES, size, out=sys.argv[2] if len(sys.argv) > 2 else "public/stage", reach=1.6)
