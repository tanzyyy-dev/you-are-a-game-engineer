"""Act two: the boarded corridor. Moonlight through paper on one side, lamps on the other,
and a floor that looks exactly like a floor."""

import sys

import numpy as np

import art
import brush
import kit
import sdf
from build import Set
from kit import lathe, rgb, sculpt, sweep
from sdf import F, V, ball, box, drum, fbm, limb, noise, ring, tube

W, H, Z0, Z1 = 1.5, 3.04, -1.0, 29.0
DARK, FLOORC, POST, PALE = 0x7A4B30, 0x8E5B3A, 0x5E3A28, 0xB98A5E
OPEN = {2, 10}  # bays whose screens stand open to the garden


def lamp_wall(s, z, group="lamp", x=-W, side=1):
    """Iron bracket with a paper cylinder."""
    y = 1.66
    s.box((x, y - 0.17, z - 0.035), (x + side * 0.02, y + 0.12, z + 0.035), "iron", 0xFFFFFF, bevel=0.004)
    s.solid(sweep("arm", [(x + side * 0.015, y - 0.1, z), (x + side * 0.1, y - 0.16, z), (x + side * 0.17, y - 0.12, z), (x + side * 0.17, y - 0.06, z)], lambda t: (0.011, 0.011), None, "a", n=12, ring=6), "iron")
    c = (x + side * 0.17, y - 0.05, z)
    s.solid(lathe("dish", [(0, 0), (0.075, 0.0), (0.085, 0.018), (0.075, 0.018), (0, 0.008)], None, "a", 16, c), "iron")
    s.solid(lathe("shade", [(0.062, 0.02), (0.074, 0.12), (0.066, 0.235)], None, "a", 18, c), "lamp", 0xFFFFFF)
    s.light(group, "POINT", (c[0], c[1] + 0.12, c[2]), 26, 0.06)
    for yy, rr in ((0.02, 0.066), (0.235, 0.07)):
        s.solid(sweep("hoop", [(c[0] + np.cos(a) * rr, c[1] + yy, c[2] + np.sin(a) * rr) for a in np.linspace(0, 2 * np.pi, 17)], lambda t: (0.006, 0.006), None, "a", n=22, ring=5, cap=False), "wood", 0x3A241C)
    for a in np.linspace(0, 2 * np.pi, 7)[:-1]:
        s.solid(sweep("rib", [(c[0] + np.cos(a) * 0.066, c[1] + 0.02, c[2] + np.sin(a) * 0.066), (c[0] + np.cos(a) * 0.077, c[1] + 0.12, c[2] + np.sin(a) * 0.077), (c[0] + np.cos(a) * 0.07, c[1] + 0.235, c[2] + np.sin(a) * 0.07)], lambda t: (0.0035, 0.0035), None, "a", n=6, ring=4), "wood", 0x3A241C)


def andon(s, x, z, group="lamp", power=24, k=1.0):
    """Standing paper lantern."""
    w, h, y0 = 0.15 * k, 0.5 * k, 0.12 * k
    for sx in (-1, 1):
        for sz in (-1, 1):
            s.box((x + sx * w - 0.012, 0, z + sz * w - 0.012), (x + sx * w + 0.012, y0 + h + 0.03, z + sz * w + 0.012), "lacquer", 0xB8433A, bevel=0.003)
    s.box((x - w - 0.02, y0 - 0.03, z - w - 0.02), (x + w + 0.02, y0, z + w + 0.02), "lacquer", 0xB8433A, bevel=0.004)
    for y in (y0 + h,):
        for sx in (-1, 1):
            s.box((x + sx * w - 0.01, y - 0.02, z - w), (x + sx * w + 0.01, y + 0.005, z + w), "lacquer", 0xB8433A, bevel=0.002)
            s.box((x - w, y - 0.02, z + sx * w - 0.01), (x + w, y + 0.005, z + sx * w + 0.01), "lacquer", 0xB8433A, bevel=0.002)
    for sx in (-1, 1):
        a = (x + sx * w * 0.97, y0, z - w) if sx > 0 else (x + sx * w * 0.97, y0, z + w)
        s.sheet(a, (0, 0, 2 * w * (1 if sx > 0 else -1)) if False else (0, h - 0.02, 0), (0, 0, 2 * w if sx > 0 else -2 * w), "lamp", nu=2, nv=2)
        b = (x - w, y0, z + w * 0.97) if sx > 0 else (x + w, y0, z - w * 0.97)
        s.sheet(b, (2 * w if sx > 0 else -2 * w, 0, 0), (0, h - 0.02, 0), "lamp", nu=2, nv=2)


    s.light(group, "POINT", (x, y0 + h * 0.45, z), power, 0.07)


def shoji(s, x, z0, z1, face=-1, y1=2.125, group="moon", glow=1.0, node=None, bars=(3, 6), foot=0.42):
    """One sliding paper screen in the plane x, spanning z0..z1. face: side the lattice is on."""
    d, st = 0.015, 0.045
    k = dict(node=node, bevel=0.004)
    wd = 0x9C6B46
    s.box((x - d, 0.05, z0), (x + d, y1, z0 + st), "wood", wd, "y", **k)
    s.box((x - d, 0.05, z1 - st), (x + d, y1, z1), "wood", wd, "y", **k)
    s.box((x - d, y1 - st, z0 + st), (x + d, y1, z1 - st), "wood", wd, "z", **k)
    s.box((x - d, 0.05, z0 + st), (x + d, 0.05 + st * 1.2, z1 - st), "wood", wd, "z", **k)
    s.box((x - d, foot, z0 + st), (x + d, foot + st * 0.8, z1 - st), "wood", wd, "z", **k)
    s.box((x - d * 0.4, 0.05 + st, z0 + st), (x + d * 0.4, foot, z1 - st), "wood", 0xA9774E, "z", node=node, bevel=0)
    a, b = z0 + st, z1 - st
    lo, hi = foot + st * 0.8, y1 - st
    for i in range(1, bars[0] + 1):
        z = a + (b - a) * i / (bars[0] + 1)
        s.box((x + face * 0.001, lo, z - 0.007), (x + face * 0.012, hi, z + 0.007), "wood", wd, "y", bevel=0, node=node, dens=0.5)
    for j in range(1, bars[1] + 1):
        y = lo + (hi - lo) * j / (bars[1] + 1)
        s.box((x + face * 0.002, y - 0.007, a), (x + face * 0.011, y + 0.007, b), "wood", wd, "z", bevel=0, node=node, dens=0.5)
    g = (glow,) * 3
    if face < 0:
        s.sheet((x, lo, a), (0, 0, b - a), (0, hi - lo, 0), "paper", emit=(group, g), nu=2, nv=4, node=node)
    else:
        s.sheet((x, lo, b), (0, 0, a - b), (0, hi - lo, 0), "paper", emit=(group, g), nu=2, nv=4, node=node)


def log_beam(s, x0, x1, y, z, r=0.13, seed=0):
    """A crooked trunk, hewn on two faces."""
    pts = [(x0, y, z), (x0 * 0.4 + x1 * 0.6, y + 0.07, z + 0.03), (x1, y - 0.01, z)]
    P = kit.bezier(pts, 18)
    body = tube(P, r * (1 + 0.12 * np.sin(np.linspace(0, 5, 18) + seed)))
    shp = body.push(lambda Q: 0.012 * (fbm(Q * V(0.6, 3, 3), 4, seed) - 0.5) * 2 + 0.006 * np.sin(np.arctan2(Q[:, 1] - y, Q[:, 2] - z) * 9 + Q[:, 0] * 2), 0.03)
    s.solid(sculpt("log", shp, 0.022, 900, None, bone="a"), "wood", 0x6B4530, dens=0.7)


def planks(s, x0, x1, z0, z1, y=0.0, w=0.3, tint=FLOORC, mat="floor", dens=1.5, lo=1.7, hi=3.4, vary=0.13, t=0.04):
    n = int(round((x1 - x0) / w))
    w = (x1 - x0) / n
    for i in range(n):
        z = z0 - s.r.random() * 1.5
        while z < z1:
            L = lo + (hi - lo) * s.r.random()
            a, b = max(z, z0), min(z + L, z1)
            if b - a > 0.05:
                s.box((x0 + i * w + 0.0015, y - t, a + 0.0015), (x0 + (i + 1) * w - 0.0015, y, b - 0.0015), mat, tint, "z", bevel=0.006, faces="Y", vary=vary, dens=dens)
            z += L


def corridor():
    s = Set("corridor", 4)
    planks(s, -W, W, Z0, Z1)
    # Dark void just beneath, seen through the gaps.
    s.sheet((-W, -0.045, Z1), (0, 0, Z0 - Z1), (2 * W, 0, 0), "wood", 0x201510, dens=0.05) if False else None
    posts = np.arange(Z0, Z1 + 0.1, 2.0)
    for z in posts:
        for x in (-W - 0.03, W + 0.03):
            s.box((x - 0.075, 0, z - 0.075), (x + 0.075, H, z + 0.075), "wood", POST, "y", bevel=0.012, vary=0.05)
    for x, sg in ((W, 1), (-W, -1)):
        a, b = sorted((x - sg * 0.03, x + sg * 0.12))
        s.box((a, 2.12, Z0), (b, 2.25, Z1), "wood", DARK, "z", bevel=0.01)
        a, b = sorted((x - sg * 0.055, x + sg * 0.02))
        s.box((a, 2.25, Z0), (b, 2.37, Z1), "wood", PALE, "z", bevel=0.008)
        a, b = sorted((x - sg * 0.06, x + sg * 0.12))
        s.box((a, 2.8, Z0), (b, H, Z1), "wood", POST, "z", bevel=0.014)
        a, b = sorted((x - sg * 0.02, x + sg * 0.12))
        s.box((a, -0.02, Z0), (b, 0.05, Z1), "wood", DARK, "z", bevel=0.008)
    bays = len(posts) - 1
    for k in range(bays):
        z0, z1 = posts[k] + 0.075, posts[k + 1] - 0.075
        m = (z0 + z1) / 2
        # Left: paper screens facing the garden, carved transom above.
        if k in OPEN:
            shoji(s, W + 0.05, z0, m + 0.02)
            shoji(s, W + 0.09, z0 + 0.06, m + 0.08)
        else:
            shoji(s, W + 0.05, z0, m + 0.02)
            shoji(s, W + 0.09, m - 0.02, z1)
        s.sheet((W + 0.09, 2.37, z0), (0, 0, z1 - z0), (0, 0.43, 0), "paper", emit=("moon", (0.8,) * 3), nu=3)
        for i in range(23):
            z = z0 + (z1 - z0) * (i + 0.5) / 23
            y = 2.585 + 0.09 * np.sin((i + 0.5) / 23 * np.pi * 2 + k)
            s.box((W + 0.045, 2.37, z - 0.009), (W + 0.065, 2.8, z + 0.009), "wood", 0x7C5338, "y", bevel=0, dens=0.5)
            s.box((W + 0.035, y - 0.03, z - 0.04), (W + 0.07, y + 0.03, z + 0.04), "wood", 0x93643F, "z", bevel=0.004, dens=0.5)
        # Right: plaster over boards; now and then a painted door, a scroll, a rack.
        kind = {1: "scroll", 3: "pine", 4: "rack", 9: "tora", 11: "cranes", 12: "chest"}.get(k, "wall")
        if kind in ("pine", "cranes"):
            u0, v0, u1, v1 = art.uvbox(kind)
            um = (u0 + u1) / 2
            for a, b, ua, ub, off in ((z1, m, u0, um, 0.03), (m, z0, um, u1, 0.055)):
                # Painted on paper, framed in black lacquer.
                a2, b2 = a - 0.03, b + 0.03
                s.sheet((-W - off, 0.1, a2), (0, 0, b2 - a2), (0, 1.98, 0), "art", uv=(ua, v0, ub, v1), nu=2, nv=2, dens=1.2)
                for q0, q1 in ((a, a - 0.03), (b + 0.03, b)):
                    s.box((-W - off - 0.01, 0.05, q1), (-W - off + 0.012, 2.12, q0), "lacquer", 0x1C1418, "y", bevel=0.004)
                for y0, y1 in ((0.05, 0.1), (2.07, 2.12)):
                    s.box((-W - off - 0.01, y0, b), (-W - off + 0.012, y1, a), "lacquer", 0x1C1418, "z", bevel=0.004)
                hz = b + 0.13 if a == z1 else a - 0.13
                s.solid(lathe("pull", [(0, 0.006), (0.03, 0.006), (0.038, 0.014), (0.044, 0.006), (0.044, 0), (0, 0)], None, "a", 16, (-W - off + 0.002, 0.98, hz), (0, 0, -90)), "gold", 0xE0A84A)
            s.sheet((-W, 2.37, z1), (0, 0, z0 - z1), (0, 0.43, 0), "plaster", 0xE9DCC4, nu=2)
        else:
            s.sheet((-W, 0.92, z1), (0, 0, z0 - z1), (0, 1.2, 0), "plaster", 0xE9DCC4, nu=3, nv=2)
            s.sheet((-W, 2.37, z1), (0, 0, z0 - z1), (0, 0.43, 0), "plaster", 0xE9DCC4, nu=2)
            n = 9
            for i in range(n):
                a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
                s.box((-W - 0.02, 0.05, a + 0.002), (-W + 0.012, 0.86, b - 0.002), "wood", 0x9A6640, "y", bevel=0.006, faces="XzZ", vary=0.12)
            s.box((-W - 0.02, 0.86, z0), (-W + 0.04, 0.92, z1), "wood", DARK, "z", bevel=0.01)
        if kind in ("scroll", "tora"):
            n = "shinobi" if kind == "scroll" else "tora"
            s.sheet((-W + 0.016, 1.02, m + 0.18), (0, 0, -0.36), (0, 1.03, 0), "art", uv=art.uvbox(n), nv=3, dens=2)
            for y, r in ((2.05, 0.012), (1.02, 0.02)):
                s.solid(sweep("rod", [(-W + 0.02, y, m - 0.21), (-W + 0.02, y, m + 0.21)], lambda t, r=r: (r, r), None, "a", n=3, ring=10), "wood", 0x2A1A18)
            # A low table with a tea bowl of moss and a stone.
            s.box((-W + 0.04, 0.24, m - 0.42), (-W + 0.36, 0.285, m + 0.42), "lacquer", 0x241618, "z", bevel=0.008)
            for dz in (-0.36, 0.36):
                s.box((-W + 0.07, 0, m + dz - 0.02), (-W + 0.33, 0.24, m + dz + 0.02), "lacquer", 0x241618, "y", bevel=0.006)
            s.solid(lathe("vase", [(0, 0), (0.05, 0), (0.085, 0.07), (0.09, 0.13), (0.05, 0.21), (0.028, 0.25), (0.04, 0.29), (0.03, 0.285), (0, 0.24)], None, "a", 20, (-W + 0.2, 0.285, m - 0.2)), "lacquer", 0x3E6F86)
            for i in range(5):
                a = i * 1.3
                s.solid(sweep("stem", [(-W + 0.2, 0.55, m - 0.2), (-W + 0.2 + 0.04 * np.cos(a), 0.78, m - 0.2 + 0.05 * np.sin(a)), (-W + 0.22 + 0.1 * np.cos(a), 0.98 + 0.05 * np.sin(i * 2.1), m - 0.2 + 0.16 * np.sin(a))], lambda t: (0.004 + 0.018 * max(t - 0.62, 0), 0.004 + 0.018 * max(t - 0.62, 0)), None, "a", n=9, ring=5), "straw", 0xE8D8B0)
        if kind == "rack":
            for y in (1.22, 1.5, 1.78):
                s.solid(sweep("shaft", [(-W + 0.07, y, z0 + 0.12), (-W + 0.07, y, z1 - 0.34)], lambda t: (0.014, 0.014), None, "a", n=3, ring=8), "lacquer", 0x7A1F22)
                s.solid(sweep("blade", [(-W + 0.07, y, z1 - 0.34), (-W + 0.07, y, z1 - 0.1)], lambda t: (0.02 * (1 - t) ** 0.6 + 0.001, 0.006), None, "a", n=8, ring=6, up=(1, 0, 0)), "gold", 0xC8D0DC)
            for z in (z0 + 0.35, z1 - 0.6):
                s.box((-W, 1.1, z - 0.03), (-W + 0.035, 1.9, z + 0.03), "wood", 0x4A2C20, "y", bevel=0.006)
                for y in (1.22, 1.5, 1.78):
                    s.box((-W + 0.03, y - 0.045, z - 0.02), (-W + 0.1, y - 0.015, z + 0.02), "wood", 0x4A2C20, "x", bevel=0.005)
        if kind == "chest":
            for j in range(3):
                y = 0.03 + j * 0.25
                s.box((-W + 0.02, y, m - 0.5), (-W + 0.4, y + 0.24, m + 0.5), "wood", 0x7A3E26, "z", bevel=0.008)
                for dz in (-0.25, 0.25) if j else (0,):
                    s.box((-W + 0.4, y + 0.02, m + dz - (0.225 if j else 0.47)), (-W + 0.412, y + 0.22, m + dz + (0.225 if j else 0.47)), "wood", 0x94502F, "z", bevel=0.006)
                    s.box((-W + 0.41, y + 0.09, m + dz - 0.05), (-W + 0.425, y + 0.13, m + dz + 0.05), "iron", bevel=0.004)
                for dz in (-0.48, 0.48):
                    s.box((-W + 0.395, y, m + dz - 0.03), (-W + 0.415, y + 0.24, m + dz + 0.03), "iron", bevel=0.004)
            s.solid(lathe("jar", [(0, 0), (0.07, 0), (0.12, 0.08), (0.125, 0.16), (0.08, 0.22), (0.085, 0.25), (0.06, 0.245), (0, 0.2)], None, "a", 22, (-W + 0.2, 0.78, m + 0.22)), "lacquer", 0xC9BFA8)
    # Ceiling: long boards over thin battens, trunks across.
    n = 6
    for i in range(n):
        a, b = -W - 0.1 + (2 * W + 0.2) * i / n, -W - 0.1 + (2 * W + 0.2) * (i + 1) / n
        for z in np.arange(Z0, Z1, 6.0):
            s.box((a + 0.002, H + 0.02, z), (b - 0.002, H + 0.05, min(z + 6, Z1)), "wood", 0xA3714A, "z", bevel=0.004, faces="y", vary=0.1, dens=0.45)
    for z in np.arange(Z0 + 0.5, Z1, 0.5):
        s.box((-W, H - 0.012, z - 0.014), (W, H + 0.02, z + 0.014), "wood", 0x8A5C3C, "x", bevel=0.003, faces="yzZ", dens=0.5)
    for i, z in enumerate(np.arange(Z0 + 2, Z1 - 1, 4.0)):
        log_beam(s, -W - 0.05, W + 0.05, 2.84, z + 0.0, 0.115, i)
    for z in (1, 5, 9, 17, 21, 25):
        lamp_wall(s, z)
    andon(s, -1.12, 2.35)
    andon(s, -1.14, 19.0)
    andon(s, 1.15, 26.6)
    # The two ends.
    for z, sg in ((Z0, 1), (Z1, -1)):
        s.box((-W, 2.12, z - 0.08), (W, H, z + 0.02 * sg), "plaster", 0xE9DCC4, bevel=0, faces="zZ")
        for i in range(2):
            a, b = (-W, 0) if i == 0 else (0, W)
            s.box((a + 0.05, 0.04, z - 0.05), (b - 0.005 if i == 0 else b - 0.05, 2.12, z + 0.0), "wood", 0x6E3B26, "y", bevel=0.01, node=s.pivot(f"end{'A' if sg > 0 else 'B'}{i}", (a if i == 0 else b, 0, z)))
            c = (a + b) / 2
            for y in (0.35, 1.05, 1.78):
                s.box((a + 0.05, y - 0.045, z - 0.06 * 0 - (0.012 if sg < 0 else -0.0) - 0.05 * (sg < 0)), (b - 0.05, y + 0.045, z + (0.012 if sg > 0 else -0.05)), "iron", bevel=0.004, node=f"end{'A' if sg > 0 else 'B'}{i}")
    u = art.uvbox("crest")
    s.solid(lathe("boss", [(0, 0.03), (0.24, 0.03), (0.27, 0.0), (0, 0.0)], None, "a", 28, (0, 1.42, Z1 - 0.06), (-90, 0, 0)), "gold", 0xD9A347, node="endB0")
    # Garden: one strip along the whole house, planted where the screens stand open.
    s.node = ""
    g0, g1 = Z0 - 6, Z1 + 6
    for i in range(4):
        for z in np.arange(g0, g1, 6.0):
            s.box((W + 0.14 + i * 0.2, -0.1, z), (W + 0.335 + i * 0.2, -0.06, min(z + 5.997, g1)), "wood", 0x9C7350, "z", bevel=0.006, faces="YX", dens=0.35)
    s.sheet((W + 0.9, -0.5, g0), (0, 0, g1 - g0), (6, 0, 0), "stone", 0xCFCFC8, nu=20, nv=4, dens=0.06)
    s.sheet((W + 6.0, -0.5, g0), (0, 0, g1 - g0), (0, 1.5, 0), "plaster", 0xD9D2C2, nu=20, dens=0.05)
    s.box((W + 5.8, 1.0, g0), (W + 6.3, 1.12, g1), "clay", 0x8C93A5, "z", dens=0.05)
    # The roof itself: only its shadow is ever seen.
    s.sheet((-W - 1, H + 0.42, g0), (2 * W + 2.1, 0, 0), (0, 0, g1 - g0), "clay", 0x20242C, dens=0.004)
    for k in OPEN:
        z0, z1 = posts[k] - 1.2, posts[k + 1] + 1.6
        rr = np.random.default_rng(k)
        for i in range(16):
            x, z = W + 1.9 + rr.random() * 3.2, z0 - 1 + rr.random() * (z1 - z0 + 2)
            lean = (rr.random() - 0.5) * 0.5
            ctrl = [(x, -0.5, z), (x + lean * 0.3, 1.4, z + lean * 0.1), (x + lean, 4.2, z + lean * 0.4)]
            rd = 0.028 + 0.02 * rr.random()
            s.solid(sweep("bamboo", ctrl, lambda t, rd=rd: (rd * (1 + 0.12 * (np.abs(((t * 11) % 1) - 0.5) > 0.44)), rd * (1 + 0.12 * (np.abs(((t * 11) % 1) - 0.5) > 0.44))), None, "a", n=34, ring=7), "lacquer", 0x7FA05A, dens=0.15)
            for j in range(9):
                y = 1.2 + rr.random() * 2.8
                a = rr.random() * 6.28
                p = V(x + lean * (y / 4.2) ** 1.5, y, z)
                q = p + V(np.cos(a) * 0.5, -0.12 - 0.2 * rr.random(), np.sin(a) * 0.5)
                s.solid(sweep("blade", [p, (p + q) / 2 + V(0, 0.06, 0), q], lambda t: (0.03 * np.sin(np.pi * min(t * 0.9 + 0.08, 1)) + 0.001, 0.002), None, "a", n=6, ring=4, cap=False), "lacquer", 0x5F8A44, dens=0.1)
        # Stone lantern.
        lx, lz = W + 2.0, (posts[k] + posts[k + 1]) / 2 + 0.75
        for prof in ([(0, 0), (0.2, 0), (0.2, 0.08), (0.1, 0.14), (0.085, 0.6), (0.18, 0.68), (0.18, 0.74), (0, 0.74)], [(0, 0.98), (0.13, 0.98), (0.3, 1.0), (0.3, 1.03), (0.1, 1.16), (0.04, 1.2), (0.055, 1.27), (0, 1.32)]):
            s.solid(lathe("toro", prof, None, "a", 8, (lx, -0.5, lz)), "stone", 0xE0E0DC, dens=0.4)
        for sx in (-1, 1):
            for sz in (-1, 1):
                s.box((lx + sx * 0.1 - 0.025, 0.22, lz + sz * 0.1 - 0.025), (lx + sx * 0.1 + 0.025, 0.5, lz + sz * 0.1 + 0.025), "stone", 0xE0E0DC, dens=0.4)
    s.light("moon", "SUN", (6.0, 5.4, -2.2), 5.5, aim=(0, 0, 0), angle=1.2)
    return s


if __name__ == "__main__":
    size, spp = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (2048, 256)
    s = corridor()
    s.bake(size, spp, world={"moon": (0.06, 0.06, 0.06)}, out=sys.argv[3] if len(sys.argv) > 3 else "public/stage/sets")
