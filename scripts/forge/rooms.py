"""The rooms of the trick house besides the long corridor. Run: rooms.py name [size samples out]"""

import sys

import numpy as np

import art
import kit
from build import Set
from corridor import DARK, FLOORC, PALE, POST, andon, lamp_wall, log_beam, planks, shoji
from kit import lathe, sculpt, sweep
from sdf import F, V, ball, box, drum, fbm, limb, noise, ring, tube

EARTH, OLD = 0xC4A783, 0x8A5C40
circle = lambda c, r, n=17, y=0.0: [(c[0] + np.cos(a) * r, c[1] + y, c[2] + np.sin(a) * r) for a in np.linspace(0, 2 * np.pi, n)]


def hoop(s, c, r, w=0.006, mat="iron", tint=0xFFFFFF, n=26):
    s.solid(sweep("hoop", circle(c, r), lambda t: (w, w), None, "a", n=n, ring=5, cap=False), mat, tint)


def candle(s, x, z, h=1.05, power=16, group="lamp", big=1.0):
    """Iron stand and a fat Japanese candle; the flame itself belongs to the game."""
    k = big
    for i in range(3):
        a = i * 2 * np.pi / 3 + 0.5
        s.solid(sweep("foot", [(x, 0.16 * k, z), (x + np.cos(a) * 0.09 * k, 0.12 * k, z + np.sin(a) * 0.09 * k), (x + np.cos(a) * 0.17 * k, 0.0, z + np.sin(a) * 0.17 * k)], lambda t: (0.011 * k, 0.011 * k), None, "a", n=7, ring=6), "iron")
    s.solid(sweep("rod", [(x, 0.12 * k, z), (x, h, z)], lambda t: (0.011 * k * (1 + 0.6 * (abs((t * 5) % 1 - 0.5) > 0.46)),) * 2, None, "a", n=40, ring=8), "iron")
    s.solid(lathe("tray", [(0, 0), (0.09 * k, 0), (0.105 * k, 0.022), (0.095 * k, 0.022), (0, 0.008)], None, "a", 18, (x, h, z)), "iron")
    s.solid(lathe("wax", [(0, 0.17), (0.034, 0.165), (0.04, 0.15), (0.029, 0.04), (0.03, 0.0), (0, 0.0)], None, "a", 14, (x, h + 0.01, z)), "lamp", 0xF6D9A8)
    s.light(group, "POINT", (x, h + 0.25, z), power, 0.05)


def tatami(s, x0, x1, z0, z1, y=0.0, dens=1.0):
    """Mats laid brick-wise with dark cloth borders."""
    n = max(1, round((z1 - z0) / 0.9))
    d = (z1 - z0) / n
    for i in range(n):
        x = x0 - (0.88 if i % 2 else 0)
        while x < x1 - 0.02:
            a, b = max(x, x0), min(x + 1.76, x1)
            if b - a > 0.05:
                z = z0 + i * d
                s.box((a + 0.003, y - 0.05, z + 0.033), (b - 0.003, y, z + d - 0.033), "tatami", 0xE8E6C8, "x", bevel=0.004, faces="Y", vary=0.07, dens=dens)
                for q in (z + 0.002, z + d - 0.034):
                    s.box((a + 0.003, y - 0.05, q), (b - 0.003, y + 0.0025, q + 0.032), "cloth", 0x24362F, "x", bevel=0.002, faces="Y", dens=dens * 0.6)
            x += 1.76


def wall(s, a, b, h=3.0, tint=EARTH, dado=0.0, inward=(0, 0, 1), dens=0.9, timber=1.75, skip=()):
    """Plaster between posts from a to b (x, z), facing `inward`."""
    a, b = V(a[0], 0, a[1]), V(b[0], 0, b[1])
    L = float(np.linalg.norm(b - a))
    u, n = (b - a) / L, V(*inward)
    if float(np.cross(u, V(0, 1, 0)) @ n) < 0:
        a, b, u = b, a, -u
    k = max(1, round(L / timber))
    s.sheet(a + V(0, dado, 0), u * L, (0, h - dado, 0), "plaster", tint, nu=k * 2, nv=3, dens=dens)
    for i in range(k + 1):
        p = a + u * (L * i / k)
        s.beam(p + V(0, 0, 0), p + V(0, h, 0), 0.13, 0.13, "wood", POST, up=tuple(n), bevel=0.012, dens=0.7)
    for y, w in ((h - 0.09, 0.14),) + (((dado + 0.03, 0.06),) if dado else ()):
        s.beam(a + V(0, y, 0) + n * 0.02, b + V(0, y, 0) + n * 0.02, w, 0.09, "wood", DARK, up=tuple(n), bevel=0.01, dens=0.6)
    if dado:
        m = int(L / 0.2)
        for i in range(m):
            q, r = a + u * (L * i / m), a + u * (L * (i + 1) / m)
            c = (q + r) / 2
            s.beam(c + n * 0.006, c + V(0, dado, 0) + n * 0.006, L / m - 0.004, 0.02, "wood", 0x9A6640, up=tuple(n), bevel=0.006, vary=0.12, dens=0.8)


def ceiling(s, x0, x1, z0, z1, h, w=0.42, hole=None, tint=0x94674A):
    n = int(round((x1 - x0) / w))
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w
        spans = [(z0, z1)]
        if hole and b > hole[0] + 0.01 and a < hole[1] - 0.01:
            spans = [(z0, hole[2]), (hole[3], z1)]
        for p, q in spans:
            s.box((a + 0.002, h, p), (b - 0.002, h + 0.03, q), "wood", tint, "z", bevel=0.004, faces="y", vary=0.1, dens=0.45)
    for z in np.arange(z0 + 0.3, z1, 0.6):
        if hole and hole[2] - 0.05 < z < hole[3] + 0.05:
            continue
        s.box((x0, h - 0.03, z - 0.016), (x1, h, z + 0.016), "wood", 0x7C5236, "x", bevel=0.003, faces="yzZ", dens=0.45)


# --- The cell ---------------------------------------------------------------------
def cell():
    s = Set("cell", 21)
    X, Z1, H, BAR = 2.6, 8.2, 3.0, 4.6
    planks(s, -X, X, -0.4, BAR, w=0.28, tint=0x83593E, dens=1.4)
    tatami(s, -X, X, BAR + 0.06, Z1, dens=1.2)
    wall(s, (-X, -0.4), (-X, Z1), H, inward=(1, 0, 0), dado=0.85, timber=1.72)
    wall(s, (X, -0.4), (X, Z1), H, inward=(-1, 0, 0), dado=0.85, timber=1.72)
    # Back wall with a high barred window.
    wx, y0, y1 = 0.92, 1.42, 2.52
    for lo, hi in (((-X, 0), (X, y0)), ((-X, y1), (X, H)), ((-X, y0), (-wx, y1)), ((wx, y0), (X, y1))):
        s.sheet((hi[0], lo[1], Z1), (lo[0] - hi[0], 0, 0), (0, hi[1] - lo[1], 0), "plaster", EARTH, nu=2, nv=2, dens=0.9)
    for x in (-X, -1.3, 1.3, X):
        s.box((x - 0.07, 0, Z1 - 0.07), (x + 0.07, H, Z1 + 0.05), "wood", POST, "y", bevel=0.012, dens=0.7)
    for a, b, c, d in ((-wx - 0.08, y0 - 0.08, wx + 0.08, y0), (-wx - 0.08, y1, wx + 0.08, y1 + 0.08)):
        s.box((a, b, Z1 - 0.09), (c, d, Z1 + 0.1), "wood", DARK, "x", bevel=0.01)
    for sx in (-1, 1):
        s.box((sx * wx, y0, Z1 - 0.09), (sx * (wx + 0.08), y1, Z1 + 0.1), "wood", DARK, "y", bevel=0.01)
    for x in np.linspace(-wx, wx, 9)[1:-1]:
        s.box((x - 0.028, y0, Z1 - 0.03), (x + 0.028, y1, Z1 + 0.03), "wood", 0x5E3A28, "y", bevel=0.008)
    s.box((-X, H - 0.16, Z1 - 0.09), (X, H, Z1 + 0.02), "wood", DARK, "x", bevel=0.012, dens=0.6)
    # Way out, behind the camera.
    s.sheet((-X, 0, -0.4), (2 * X, 0, 0), (0, H, 0), "plaster", EARTH, nu=4, nv=2, dens=0.5)
    for i, (a, b) in enumerate(((-0.95, 0.0), (0.0, 0.95))):
        s.box((a + 0.004, 0.02, -0.4), (b - 0.004, 2.05, -0.34), "wood", 0x6E3B26, "y", bevel=0.01)
        for y in (0.3, 1.05, 1.8):
            s.box((a + 0.02, y - 0.04, -0.345), (b - 0.02, y + 0.04, -0.325), "iron", bevel=0.004)
    # Prison bars from wall to wall.
    def bars(x0, x1, y0, y1, node="", step=0.185):
        n = int(round((x1 - x0) / step))
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            s.box((x - 0.031, y0, BAR - 0.031), (x + 0.031, y1, BAR + 0.031), "wood", 0x8D6042, "y", bevel=0.007, node=node, vary=0.1)
        for y in np.arange(y0 + 0.3, y1 - 0.05, 0.42):
            s.box((x0, y - 0.024, BAR - 0.046), (x1, y + 0.024, BAR - 0.02), "wood", 0x7A5038, "x", bevel=0.006, node=node)
    G = 0.56
    for x in (-X + 0.08, -G - 0.06, G + 0.06, X - 0.08):
        s.box((x - 0.07, 0, BAR - 0.075), (x + 0.07, H, BAR + 0.075), "wood", POST, "y", bevel=0.012)
    s.box((-X, 2.02, BAR - 0.075), (X, 2.15, BAR + 0.075), "wood", POST, "x", bevel=0.012)
    for sx in (-1, 1):
        a, b = sorted((sx * (G + 0.12), sx * (X - 0.14)))
        s.box((a, 0, BAR - 0.08), (b, 0.13, BAR + 0.08), "wood", POST, "x", bevel=0.012)
        bars(a, b, 0.13, 2.02)
    bars(-X + 0.14, X - 0.14, 2.15, H)
    s.box((-G, -0.01, BAR - 0.08), (G, 0.012, BAR + 0.08), "wood", POST, "x", bevel=0.004)
    g = s.pivot("gate", (G, 0, BAR))
    for x in (-G + 0.04, G - 0.04):
        s.box((x - 0.04, 0.03, BAR - 0.045), (x + 0.04, 2.0, BAR + 0.045), "wood", 0x7A4A30, "y", bevel=0.009, node=g)
    for y in (0.07, 1.96):
        s.box((-G + 0.08, y - 0.04, BAR - 0.045), (G - 0.08, y + 0.04, BAR + 0.045), "wood", 0x7A4A30, "x", bevel=0.009, node=g)
    bars(-G + 0.17, G - 0.17, 0.1, 1.94, g)
    for y in (0.4, 1.6):
        s.box((G - 0.34, y - 0.035, BAR - 0.055), (G - 0.01, y + 0.035, BAR - 0.043), "iron", bevel=0.003, node=g)
    s.box((-G - 0.02, 0.96, BAR - 0.075), (-G + 0.16, 1.05, BAR - 0.05), "iron", bevel=0.004, node=g)
    # Warnings pasted on the posts.
    for x, y, t in ((-G - 0.06, 1.62, 0.05), (G + 0.06, 1.55, -0.06), (-1.72, 1.4, 0.03)):
        s.sheet((x + 0.055, y - 0.13, BAR - 0.08), (-0.11, 0.11 * t, 0), (0.24 * t, 0.24, 0), "art", uv=art.uvbox("ofuda"), dens=2)
    # Ceiling with one loose board, trunks across.
    hole = (0.62, 1.46, 2.2, 3.0)
    ceiling(s, -X, X, -0.4, Z1, H, hole=hole)
    h = s.pivot("hatch", ((hole[0] + hole[1]) / 2, H, (hole[2] + hole[3]) / 2))
    for i in range(2):
        a = hole[0] + 0.42 * i
        s.box((a + 0.002, H + 0.001, hole[2] - 0.03), (a + 0.418, H + 0.03, hole[3] + 0.03), "wood", 0x94674A, "z", bevel=0.004, node=h)
    for z in (0.75, 3.55, 6.3):
        log_beam(s, -X - 0.05, X + 0.05, 2.86, z, 0.115, int(z * 3))
    # Attic darkness and its rafters.
    s.sheet((-X, 5.2, Z1), (2 * X, 0, 0), (0, 0, -9), "wood", 0x2A1D16, dens=0.02)
    for z in (1.6, 3.35):
        s.box((-X, 3.9, z - 0.09), (X, 4.1, z + 0.09), "wood", 0x5E3A28, "x", bevel=0.02, dens=0.2)
    # The guard's corner: barrel seat, brazier, tray, spears, a lantern.
    bx, bz = 1.16, 2.9
    s.solid(lathe("barrel", [(0, 0.33), (0.215, 0.33), (0.225, 0.32), (0.245, 0.17), (0.225, 0.0), (0, 0.0)], None, "a", 22, (bx, 0, bz)), "wood", 0x8A5A38)
    for y, r in ((0.06, 0.238), (0.25, 0.24)):
        hoop(s, (bx, y, bz), r, 0.009, "straw", 0xC9A76A)
    s.solid(sculpt("pad", box(0.4, 0.05, 0.38, 0.022).at(bx, 0.35, bz), 0.014, 500, None, bone="a"), "cloth", 0x5E3A5A)
    fx, fz = 1.86, 1.3
    s.solid(lathe("hibachi", [(0, 0.05), (0.2, 0.05), (0.27, 0.12), (0.285, 0.27), (0.25, 0.33), (0.215, 0.32), (0.205, 0.25), (0, 0.25)], None, "a", 26, (fx, 0, fz)), "lacquer", 0x2F5A63)
    s.solid(lathe("ash", [(0, 0.275), (0.12, 0.27), (0.21, 0.255)], None, "a", 20, (fx, 0, fz)), "stone", 0xE6E2DA)
    for i in range(6):
        a = i * 1.1
        s.solid(sculpt("coal", box(0.05, 0.03, 0.035, 0.008).at(fx + 0.055 * np.cos(a), 0.285, fz + 0.055 * np.sin(a), r=(0, i * 40, 12)), 0.01, 120, None, bone="a"), "lamp", 0xFF6A2A)
    s.light("lamp", "POINT", (fx, 0.42, fz), 7, 0.12)
    andon(s, 2.12, 2.3, power=34, k=1.1)
    tx, tz = 0.42, 2.35
    s.box((tx - 0.2, 0.09, tz - 0.14), (tx + 0.2, 0.105, tz + 0.14), "lacquer", 0x1C1418, "x", bevel=0.004)
    for dx in (-0.15, 0.15):
        s.box((tx + dx - 0.015, 0, tz - 0.12), (tx + dx + 0.015, 0.09, tz + 0.12), "lacquer", 0x1C1418, "z", bevel=0.004)
    s.solid(lathe("plate", [(0, 0.004), (0.06, 0.004), (0.085, 0.016), (0.08, 0.018), (0, 0.01)], None, "a", 20, (tx + 0.07, 0.105, tz)), "lacquer", 0x3E6F86)
    s.solid(lathe("cup", [(0, 0), (0.018, 0), (0.026, 0.035), (0.022, 0.035), (0, 0.008)], None, "a", 14, (tx - 0.11, 0.105, tz + 0.05)), "lacquer", 0xD8CFB8)
    gourd = lathe("gourd", [(0, 0), (0.055, 0.004), (0.09, 0.06), (0.078, 0.12), (0.04, 0.155), (0.058, 0.2), (0.045, 0.245), (0.016, 0.262), (0.014, 0.3), (0, 0.3)], None, "a", 20, (0.72, 0, 2.05))
    s.solid(gourd, "lacquer", 0xB5702E)
    s.solid(sweep("cord", circle((0.72, 0.155, 2.05), 0.043), lambda t: (0.007, 0.007), None, "a", n=20, ring=5, cap=False), "cloth", 0xB02A2A)
    for x, l in ((-2.35, 0.0), (-2.18, 0.04), (-2.0, -0.03)):
        s.solid(sweep("spear", [(x, 0.0, 4.18), (x + l, 1.3, 4.34), (x + l * 1.6, 2.25, 4.44)], lambda t: (0.016, 0.016), None, "a", n=5, ring=8), "lacquer", 0x7A1F22)
        s.solid(sweep("head", [(x + l * 1.6, 2.24, 4.44), (x + l * 1.9, 2.5, 4.47)], lambda t: (0.022 * (1 - t) ** 0.6 + 0.001, 0.007), None, "a", n=8, ring=6), "gold", 0xC8D0DC)
    lamp_wall(s, 1.1, x=-X)
    # Inside: folded bedding, a low desk with a book, a painted screen, a thread ball.
    for i, c in enumerate((0xE9DFC8, 0xA8506A, 0xE9DFC8)):
        s.solid(sculpt("futon", box(1.0 - i * 0.03, 0.13, 0.66 - i * 0.02, 0.055).at(-1.85, 0.075 + i * 0.12, 7.55), 0.028, 700, None, bone="a"), "cloth", c)
    s.solid(sweep("pillow", [(-2.2, 0.45, 7.55), (-1.5, 0.45, 7.55)], lambda t: (0.075, 0.06), None, "a", n=6, ring=12), "cloth", 0xC25A6E)
    dx, dz = 1.62, 7.55
    s.box((dx - 0.45, 0.25, dz - 0.2), (dx + 0.45, 0.28, dz + 0.2), "lacquer", 0x5A1E1C, "x", bevel=0.006)
    for q in (-0.4, 0.4):
        s.box((dx + q - 0.02, 0, dz - 0.17), (dx + q + 0.02, 0.25, dz + 0.17), "lacquer", 0x5A1E1C, "y", bevel=0.006)
    s.box((dx - 0.12, 0.28, dz - 0.1), (dx + 0.14, 0.3, dz + 0.08), "paper", 0xF4EAD2, "x", bevel=0.004, R=None)
    s.solid(lathe("brushpot", [(0, 0), (0.035, 0), (0.04, 0.08), (0.034, 0.08), (0, 0.02)], None, "a", 14, (dx + 0.3, 0.28, dz + 0.06)), "lacquer", 0x3E6F86)
    u0, v0, u1, v1 = art.uvbox("ink")
    w = 0.62
    p = V(-2.42, 0, 5.15)
    for i in range(4):
        d = V(0.5, 0, 0.36) if i % 2 == 0 else V(-0.16, 0, 0.6)
        d = d / np.linalg.norm(d) * w * 0.86
        q = p + d
        a, b = u0 + (u1 - u0) * i / 4, u0 + (u1 - u0) * (i + 1) / 4
        s.sheet(q + V(0, 0.05, 0), p - q, (0, 1.05, 0), "art", uv=(b, v0, a, v1), nv=2, dens=1.1)
        s.sheet(p + V(0, 0.05, 0), q - p, (0, 1.05, 0), "paper", 0xCDB98E, dens=0.4) if False else None
        for e in (p, q):
            s.box((e[0] - 0.014, 0.02, e[2] - 0.014), (e[0] + 0.014, 1.13, e[2] + 0.014), "lacquer", 0x1C1418, "y", bevel=0.004)
        for y in (0.04, 1.11):
            s.beam(p + V(0, y, 0), q + V(0, y, 0), 0.03, 0.024, "lacquer", 0x1C1418, bevel=0.004)
        p = q
    # Moonlight falls through the bars onto the mats.
    s.light("moon", "SUN", (1.6, 10.6, 10.4), 10, aim=(0, 0, 0), angle=0.9)
    s.light("moon", "AREA", (0, 1.97, Z1 + 0.25), 95, (1.8, 1.1), aim=(0, 0.6, BAR), angle=1)
    s.light("moon", "AREA", (0, H - 0.25, 6.5), 26, (3.0, 2.0), aim=(0, 0, 6.5), angle=1)
    return s


# --- The dead end ---------------------------------------------------------------------
def deadend():
    s = Set("deadend", 33)
    W, H, Z0, Z = 1.35, 2.85, -1.0, 9.0
    planks(s, -W, W, Z0, Z + 0.3, w=0.3)
    P = 0.78  # half width of the turning panel

    def panelled(x0, x1, node, z, face, T=2.2, scroll=False):
        """Boards below, plaster above: every wall in the house looks like this."""
        sg = 1 if face < 0 else -1
        k = dict(node=node)
        n = max(1, int(round((x1 - x0) / 0.195)))
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            s.box((a + 0.002, 0.012, z - 0.012 * sg if sg > 0 else z), (b - 0.002, 0.88, z if sg > 0 else z + 0.012), "wood", 0x9A6640, "y", bevel=0.006, faces="xX" + ("z" if sg > 0 else "Z"), vary=0.12, **k)
        a, b = sorted((z, z - 0.032 * sg))
        s.box((x0 + 0.001, 0.88, a), (x1 - 0.001, 0.945, b), "wood", DARK, "x", bevel=0.009, **k)
        y0 = 0.945
        if face < 0:
            s.sheet((x1, y0, z), (x0 - x1, 0, 0), (0, T - y0, 0), "plaster", 0xE9DCC4, nu=2, nv=2, node=node)
        else:
            s.sheet((x0, y0, z), (x1 - x0, 0, 0), (0, T - y0, 0), "plaster", 0xE9DCC4, nu=2, nv=2, node=node)

    # Side walls.
    for x, sg in ((W, -1), (-W, 1)):
        for k in range(5):
            z0, z1 = Z0 + 2 * k, Z0 + 2 * k + 2
            s.box((x - 0.07 - 0.03 * (sg < 0) * 0, 0, z0 - 0.07), (x + 0.07, H, z0 + 0.07), "wood", POST, "y", bevel=0.012)
            a, b = (z0 + 0.07, z1 - 0.07)
            if (k, sg) in ((1, 1), (3, -1), (2, 1)):
                m = (a + b) / 2
                u0, v0, u1, v1 = art.uvbox("ink" if sg > 0 else "cranes")
                um = (u0 + u1) / 2
                for i, (p, q) in enumerate(((a, m), (m, b))):
                    off = 0.03 + 0.024 * i
                    lo, hi = (u0, um) if (i == 0) == (sg < 0) else (um, u1)
                    if sg > 0:
                        s.sheet((x - off, 0.1, q - 0.03), (0, 0, p - q + 0.06), (0, 1.98, 0), "art", uv=(lo, v0, hi, v1), nu=2, nv=2, dens=1.1)
                    else:
                        s.sheet((x + off, 0.1, p + 0.03), (0, 0, q - p - 0.06), (0, 1.98, 0), "art", uv=(lo, v0, hi, v1), nu=2, nv=2, dens=1.1)
                    for y0, y1 in ((0.05, 0.1), (2.08, 2.13)):
                        s.box((x - sg * (off + 0.01), y0, p), (x - sg * (off - 0.012), y1, q), "lacquer", 0x1C1418, "z", bevel=0.004)
                    for e in (p, q - 0.03):
                        s.box((x - sg * (off + 0.01), 0.1, e), (x - sg * (off - 0.012), 2.08, e + 0.03), "lacquer", 0x1C1418, "y", bevel=0.004)
                s.box((x - 0.05, 2.13, a), (x + 0.05, 2.25, b), "wood", DARK, "z", bevel=0.01)
                if sg > 0:
                    s.sheet((x, 2.25, b), (0, 0, a - b), (0, H - 2.25, 0), "plaster", 0xE9DCC4)
                else:
                    s.sheet((x, 2.25, a), (0, 0, b - a), (0, H - 2.25, 0), "plaster", 0xE9DCC4)
                continue
            n = 9
            for i in range(n):
                p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
                s.box((x - 0.012, 0.03, p + 0.002), (x + 0.012, 0.88, q - 0.002), "wood", 0x9A6640, "y", bevel=0.006, faces="xXzZ", vary=0.12)
            s.box((x - 0.035, 0.88, a), (x + 0.035, 0.945, b), "wood", DARK, "z", bevel=0.009)
            if sg > 0:
                s.sheet((x, 0.945, b), (0, 0, a - b), (0, H - 0.945, 0), "plaster", 0xE9DCC4, nu=2, nv=2)
            else:
                s.sheet((x, 0.945, a), (0, 0, b - a), (0, H - 0.945, 0), "plaster", 0xE9DCC4, nu=2, nv=2)
        s.box((x - 0.06, H - 0.2, Z0), (x + 0.06, H, Z), "wood", POST, "z", bevel=0.014)
    # The end wall. Three boards' width of it is not a wall.
    panelled(-W, -P - 0.003, "", Z, -1, 2.2)
    panelled(P + 0.003, W, "", Z, -1, 2.2)
    s.box((-W, 2.2, Z - 0.03), (W, 2.31, Z + 0.1), "wood", DARK, "x", bevel=0.01)
    s.sheet((W, 2.31, Z), (-2 * W, 0, 0), (0, H - 2.31, 0), "plaster", 0xE9DCC4, nu=2)
    for x in (-W, W):
        s.box((x - 0.07, 0, Z - 0.07), (x + 0.07, H, Z + 0.07), "wood", POST, "y", bevel=0.012)
    t = s.pivot("turn", (0, 0, Z + 0.05))
    panelled(-P, P, t, Z, -1, 2.195)
    panelled(-P, P, t, Z + 0.1, 1, 2.195)
    for x in (-P, P):
        a, b = sorted((x, x - 0.004 * np.sign(x)))
        s.box((a, 0.01, Z), (b, 2.195, Z + 0.1), "wood", 0x6E4630, "y", bevel=0.0, node=t)
    for z, y0, sg in ((Z - 0.006, 1.08, 1), (Z + 0.106, 1.08, -1)):
        s.sheet((0.17 * sg, y0, z), (-0.34 * sg, 0, 0), (0, 0.975, 0), "art", uv=art.uvbox("shinobi"), nv=3, dens=2, node=t)
        for y, r in ((y0 + 0.975, 0.011), (y0, 0.018)):
            s.solid(sweep("rod", [(-0.2, y, z), (0.2, y, z)], lambda t, r=r: (r, r), None, "a", n=3, ring=10), "wood", 0x2A1A18, node=t)
    # Behind it, nothing but dark.
    s.sheet((-W, 0, Z + 1.4), (2 * W, 0, 0), (0, H, 0), "plaster", 0x0A0807, dens=0.03)
    for sx in (-1, 1):
        s.sheet((sx * (P + 0.02), 0, Z + (0.02 if sx > 0 else 1.4)), (0, 0, 1.38 * sx), (0, H, 0), "plaster", 0x1A130F, dens=0.05)
    n = 6
    ceiling(s, -W - 0.05, W + 0.05, Z0, Z, H, 0.45, tint=0xA3714A)
    for i, z in enumerate((0.0, 3.0, 6.0)):
        log_beam(s, -W - 0.05, W + 0.05, H - 0.2, z, 0.105, i + 11)
    candle(s, 1.02, 8.3, 1.02, 15)
    candle(s, -1.02, 8.3, 1.02, 15)
    lamp_wall(s, 2.0, x=-W)
    lamp_wall(s, 5.0, x=W, side=-1)
    # A chest that could not possibly help.
    cx, cz = -W + 0.24, 6.35
    s.box((cx - 0.2, 0.0, cz - 0.42), (cx + 0.2, 0.44, cz + 0.42), "wood", 0x7A3E26, "z", bevel=0.01)
    s.box((cx - 0.215, 0.44, cz - 0.44), (cx + 0.215, 0.5, cz + 0.44), "wood", 0x8A4A2C, "z", bevel=0.01)
    for z in (-0.38, 0.38, 0):
        s.box((cx - 0.206, 0.0, cz + z - 0.03), (cx + 0.222, 0.506, cz + z + 0.03), "iron", bevel=0.004)
    s.solid(lathe("jar", [(0, 0), (0.07, 0), (0.115, 0.08), (0.12, 0.17), (0.07, 0.24), (0.078, 0.27), (0.055, 0.265), (0, 0.2)], None, "a", 22, (cx, 0.506, cz + 0.12)), "lacquer", 0x3E6F86)
    for i in range(6):
        a = i * 1.05
        s.solid(sweep("susuki", [(cx, 0.74, cz + 0.12), (cx + 0.05 * np.cos(a), 1.0, cz + 0.12 + 0.05 * np.sin(a)), (cx + 0.16 * np.cos(a), 1.22 + 0.05 * np.sin(i * 2.1), cz + 0.12 + 0.17 * np.sin(a))], lambda t: (0.004 + 0.02 * max(t - 0.6, 0),) * 2, None, "a", n=9, ring=5), "straw", 0xE8D8B0)
    s.light("moon", "AREA", (0, H - 0.3, Z0 + 0.4), 14, (1.6, 0.4), aim=(0, 0.6, 4))
    return s


ROOMS = {"cell": (cell, {"moon": (0.03, 0.03, 0.03)}), "deadend": (deadend, {"moon": (0.035, 0.035, 0.035)})}

if __name__ == "__main__":
    name = sys.argv[1]
    size, spp = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (2048, 256)
    make, world = ROOMS[name]
    make().bake(size, spp, world=world, out=sys.argv[4] if len(sys.argv) > 4 else "public/stage/sets")
