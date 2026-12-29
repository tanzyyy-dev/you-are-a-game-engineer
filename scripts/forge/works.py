"""Behind the walls: a well of oak cogwheels, and the great hall of the demon mask.
Run: works.py shaft|hall [size samples out]"""

import sys

import numpy as np

import art
import kit
from build import Set
from corridor import DARK, FLOORC, PALE, POST, log_beam, planks
from kit import lathe, sculpt, sweep
from rooms import EARTH, candle, circle, hoop
from sdf import F, V, ball, box, drum, fbm, limb, noise, norm, ring, tube

AXIS = {
    "x": np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], F),  # local Z -> +X
    "z": np.eye(3, dtype=F),
    "y": np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], F),
}
rz = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]], F)


def gear(s, name, c, r, teeth, axis="x", t=0.3, tint=0x9A6A44, spokes=6, dens=0.8, tooth=0.3, solid=False):
    """Timber cogwheel turning about `axis`, built from felloes, pegs and spokes."""
    n, A, c = s.pivot(name, c), AXIS[axis], V(*c)
    put = lambda lo, hi, a, mat="wood", col=tint, **k: s.box(lo, hi, mat, col, R=A @ rz(a), at=c, node=n, **k)
    rim = 0.3 + 0.05 * r
    m = max(10, int(round(2 * np.pi * r / 0.85)))
    for i in range(m):
        a = i / m * 2 * np.pi
        h = np.pi * r / m
        put((r - rim, -h * 1.02, -t / 2), (r, h * 1.02, t / 2), a, grain="y", bevel=0.014, vary=0.14, dens=dens)
    w = np.pi * r / teeth * 0.5
    for i in range(teeth):
        a = (i + 0.5) / teeth * 2 * np.pi
        put((r - 0.03, -w, -t * 0.4), (r + tooth, w, t * 0.4), a, col=0xB07C50, grain="x", bevel=0.03, vary=0.12, dens=dens)
    if solid:
        for i in range(8):
            x = -r + rim + (2 * r - 2 * rim) * i / 8
            d = (2 * r - 2 * rim) / 8
            h = np.sqrt(max((r - rim) ** 2 - min(abs(x), abs(x + d)) ** 2, 0.01)) + 0.05
            put((x + 0.002, -h, -t * 0.22), (x + d - 0.002, h, t * 0.22), 0, grain="y", bevel=0.01, vary=0.14, dens=dens)
    for i in range(spokes):
        a = i / spokes * 2 * np.pi
        put((0.12, -0.075, -t * 0.34), (r - rim + 0.03, 0.075, t * 0.34), a, col=0x7E5236, grain="x", bevel=0.014, dens=dens)
    hub = lathe("hub", [(0, t * 0.72), (0.17, t * 0.72), (0.2, t * 0.6), (0.2, -t * 0.6), (0.17, -t * 0.72), (0, -t * 0.72)], None, "a", 20, tuple(c), A @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], F))
    s.solid(hub, "wood", 0x6B4530, node=n)
    for q in (-1, 1):
        for rr, ww in ((0.205, 0.016), (r - rim * 0.5, 0.012)):
            pts = [tuple(c + A @ V(np.cos(b) * rr, np.sin(b) * rr, q * t * (0.45 if rr < 0.3 else 0.5))) for b in np.linspace(0, 2 * np.pi, 33)]
            s.solid(sweep("band", pts, lambda t, ww=ww: (ww, ww), None, "a", n=40, ring=5, cap=False), "iron", node=n)
    return n


def axle(s, a, b, r=0.11):
    s.solid(sweep("axle", [a, b], lambda t: (r, r), None, "a", n=4, ring=12), "wood", 0x6B4530)


def rope(s, a, b, r=0.022, sag=0.0, tint=0xC9A76A, node=None):
    a, b = V(*a), V(*b)
    pts = [a + (b - a) * t - V(0, sag * 4 * t * (1 - t), 0) for t in np.linspace(0, 1, 9)]
    s.solid(sweep("rope", pts, lambda t: (r * (1 + 0.12 * np.sin(t * 190)),) * 2, None, "a", n=40, ring=6), "straw", tint, node=node, dens=0.5)


def lamp_hang(s, p, power=60, k=1.0, node=None, top=None):
    """Big iron-capped lantern on a chain."""
    x, y, z = p
    rope(s, (x, y + 0.36 * k, z), (x, top or y + 2.2, z), 0.012, node=node)
    s.solid(lathe("shade", [(0.13 * k, -0.2 * k), (0.18 * k, 0.0), (0.13 * k, 0.2 * k)], None, "a", 20, p), "lamp", 0xFFFFFF, node=node)
    for yy, rr in ((-0.2, 0.135), (0.2, 0.135), (0, 0.185)):
        hoop(s, (x, y + yy * k, z), rr * k, 0.009 * k, "wood", 0x3A241C)
    s.solid(lathe("cap", [(0, 0.36 * k), (0.03 * k, 0.34 * k), (0.2 * k, 0.2 * k), (0, 0.2 * k)], None, "a", 20, p), "iron", node=node)
    s.solid(lathe("base", [(0, -0.2 * k), (0.15 * k, -0.2 * k), (0.12 * k, -0.25 * k), (0, -0.25 * k)], None, "a", 20, p), "iron", node=node)
    s.light("lamp", "POINT", p, power, 0.12 * k)


# --- The well of wheels -------------------------------------------------------------
def shaft():
    s = Set("shaft", 51)
    X, Z0, Z1, LO, HI = 5.2, -0.4, 17.4, -13.0, 8.5
    # Timber-framed walls dropping out of sight.
    for x, sg in ((X, -1), (-X, 1)):
        a = (x, LO, Z1) if sg > 0 else (x, LO, Z0)
        s.sheet(a, (0, 0, (Z0 - Z1) * sg if sg > 0 else Z1 - Z0), (0, HI - LO, 0), "plaster", 0xA98E70, nu=8, nv=10, dens=0.1)
        for z in np.arange(Z0 + 0.2, Z1 + 0.1, 2.85):
            s.box((x - 0.14, LO, z - 0.13), (x + 0.14, HI, z + 0.13), "wood", POST, "y", bevel=0.02, dens=0.22)
        for y in np.arange(LO + 1.4, HI, 2.9):
            s.box((x - 0.12, y - 0.12, Z0), (x + 0.12, y + 0.12, Z1), "wood", DARK, "z", bevel=0.02, dens=0.22)
    for z, sg in ((Z0, 1), (Z1, -1)):
        a = (-X, LO, z) if sg > 0 else (X, LO, z)
        s.sheet(a, (2 * X * sg, 0, 0), (0, HI - LO, 0), "plaster", 0xA98E70, nu=5, nv=10, dens=0.12)
        for x in (-3.6, -1.35, 1.35, 3.6):
            s.box((x - 0.13, LO, z - 0.12), (x + 0.13, HI, z + 0.12), "wood", POST, "y", bevel=0.02, dens=0.3)
        for y in np.arange(LO + 1.4, HI, 2.9):
            s.box((-X, y - 0.11, z - 0.11), (X, y + 0.11, z + 0.11), "wood", DARK, "x", bevel=0.02, dens=0.25)
    # The turning panel seen from behind.
    t = s.pivot("turn", (0, 0, Z0 + 0.1))
    for x in np.linspace(-0.78, 0.78, 8)[:-1]:
        s.box((x + 0.002, 0.012, Z0 + 0.06), (x + 0.221, 2.2, Z0 + 0.14), "wood", 0x8A5C3C, "y", bevel=0.008, node=t, vary=0.12)
    for y in (0.3, 1.1, 1.9):
        s.box((-0.78, y - 0.06, Z0 + 0.13), (0.78, y + 0.06, Z0 + 0.2), "wood", 0x5E3A28, "x", bevel=0.012, node=t)
    # Landing and the narrow bridge.
    for i in range(12):
        x = -1.8 + 0.3 * i
        s.box((x + 0.002, -0.06, Z0), (x + 0.298, 0.0, 1.75 + 0.06 * ((i * 7) % 3)), "floor", 0x8A5C3C, "z", bevel=0.01, vary=0.14, dens=1.3)
    for z in (0.3, 1.45):
        s.box((-2.0, -0.3, z - 0.1), (2.0, -0.06, z + 0.1), "wood", POST, "x", bevel=0.016)
    for x in (-1.5, 1.5):
        s.beam((x, -0.2, 1.4), (x * 1.3, -2.6, Z0), 0.16, 0.16, "wood", POST, bevel=0.014)
        for z in (0.35, 1.6):
            s.box((x * 1.15 - 0.045, 0, z - 0.045), (x * 1.15 + 0.045, 0.92, z + 0.045), "wood", POST, "y", bevel=0.01)
        s.box((x * 1.15 - 0.04, 0.88, 0.0), (x * 1.15 + 0.04, 0.95, 1.7), "wood", DARK, "z", bevel=0.01)
    s.box((-0.2, -0.16, 1.7), (0.2, 0.0, 4.55), "floor", 0x9A6A44, "z", bevel=0.02, dens=1.8)
    b = s.pivot("beam", (0, -0.08, 4.55))
    s.box((-0.2, -0.16, 4.56), (0.2, 0.0, 7.6), "floor", 0x93633F, "z", bevel=0.02, dens=1.6, node=b)
    s.box((-0.2, -0.16, 12.6), (0.2, 0.0, 14.2), "floor", 0x9A6A44, "z", bevel=0.02, dens=1.4)
    # The far landing, and the ladder of light beyond it.
    for i in range(14):
        x = -2.1 + 0.3 * i
        s.box((x + 0.002, -0.06, 14.0 + 0.05 * ((i * 5) % 3)), (x + 0.298, 0.0, Z1), "floor", 0x8A5C3C, "z", bevel=0.01, vary=0.14, dens=1.2)
    for z in (14.4, 16.4):
        s.box((-2.3, -0.3, z - 0.1), (2.3, -0.06, z + 0.1), "wood", POST, "x", bevel=0.016)
    for x in (-1.9, 1.9):
        s.beam((x, -0.2, 14.5), (x, -2.8, Z1), 0.16, 0.16, "wood", POST, bevel=0.014)
    for i, (a, b2) in enumerate(((-0.9, 0.0), (0.0, 0.9))):
        s.box((a + 0.004, 0.02, Z1 - 0.07), (b2 - 0.004, 2.1, Z1 + 0.0), "wood", 0x7A2E22, "y", bevel=0.012, node=s.pivot(f"exit{i}", (a if i == 0 else b2, 0, Z1)))
        for y in (0.35, 1.05, 1.75):
            s.box((a + 0.03, y - 0.045, Z1 - 0.085), (b2 - 0.03, y + 0.045, Z1 - 0.06), "gold", 0xD9A347, bevel=0.004, node=f"exit{i}")
    s.box((-1.1, 2.1, Z1 - 0.12), (1.1, 2.3, Z1 + 0.02), "wood", POST, "x", bevel=0.014)
    # Wheels: two giants flanking the gap, their trains running up and down the walls.
    gear(s, "g0", (3.75, 0.6, 8.6), 2.75, 26, "x", 0.42, dens=0.6)
    gear(s, "g1", (-3.75, -1.6, 9.6), 3.1, 30, "x", 0.42, 0x8C5F3E, dens=0.55)
    gear(s, "g2", (3.75, 4.85, 6.85), 1.55, 15, "x", 0.38, 0xA8754A)
    gear(s, "g3", (-3.75, 3.05, 8.2), 1.6, 15, "x", 0.38, 0xA8754A)
    gear(s, "g4", (3.75, -3.95, 6.9), 1.75, 17, "x", 0.4, 0x8C5F3E)
    gear(s, "g5", (0.6, -7.2, 8.6), 3.4, 32, "y", 0.4, 0x7C5236, dens=0.35, solid=True)
    gear(s, "g6", (-3.75, 5.6, 12.1), 2.0, 20, "x", 0.36, 0x9A6A44, dens=0.6)
    gear(s, "g7", (3.75, 3.9, 12.6), 1.9, 19, "x", 0.38, 0x8C5F3E, dens=0.6)
    gear(s, "g8", (-1.9, 5.7, 3.4), 1.25, 12, "z", 0.32, 0xA8754A)
    gear(s, "g9", (-3.0, 0.9, 16.7), 1.1, 11, "z", 0.3, 0xA8754A)
    for a, b2 in (((2.6, 0.6, 8.6), (5.2, 0.6, 8.6)), ((-5.2, -1.6, 9.6), (-2.6, -1.6, 9.6)), ((3.0, 4.85, 6.85), (5.2, 4.85, 6.85)), ((-5.2, 3.05, 8.2), (-3.1, 3.05, 8.2)), ((3.0, -3.95, 6.9), (5.2, -3.95, 6.9)), ((-5.2, 5.6, 12.1), (-3.0, 5.6, 12.1)), ((3.0, 3.9, 12.6), (5.2, 3.9, 12.6)), ((0.6, -12.8, 8.6), (0.6, -5.8, 8.6)), ((-1.9, 5.7, -0.4), (-1.9, 5.7, 3.9)), ((-3.0, 0.9, 16.3), (-3.0, 0.9, 17.4))):
        axle(s, a, b2)
    # Great cross-trees; the middle one carries the ring the hook will catch.
    for z, y in ((3.6, 6.9), (8.0, 6.55), (12.4, 6.9)):
        s.box((-X, y - 0.2, z - 0.2), (X, y + 0.2, z + 0.2), "wood", POST, "x", bevel=0.03, dens=0.5)
        for sg in (-1, 1):
            s.beam((sg * X, y - 2.2, z), (sg * (X - 2.1), y - 0.15, z), 0.2, 0.2, "wood", POST, bevel=0.02, dens=0.4)
    for z in (5.0, 11.0):
        s.box((-X, -5.2, z - 0.18), (X, -4.85, z + 0.18), "wood", POST, "x", bevel=0.03, dens=0.3)
    c = V(0, 6.12, 8.0)
    s.solid(sweep("ringbolt", [tuple(c + V(0, np.cos(a) * 0.16, np.sin(a) * 0.16)) for a in np.linspace(0, 2 * np.pi, 25)], lambda t: (0.026, 0.026), None, "a", n=32, ring=8, cap=False), "iron")
    s.box((-0.06, 6.24, 7.94), (0.06, 6.36, 8.06), "iron", bevel=0.01)
    # Counterweights, ropes and pulleys.
    for x, y, z in ((1.9, 2.6, 5.6), (-1.9, -1.4, 6.1), (2.0, -2.2, 11.6), (-1.7, 3.4, 11.0)):
        n = s.pivot(f"w{int(x * 10)}_{int(z * 10)}", (x, y, z))
        s.solid(sculpt("sack", ball(0.3, 0.38, 0.3).at(x, y, z).join(ball(0.12, 0.12, 0.12).at(x, y + 0.36, z), 0.12).push(lambda P: 0.014 * np.sin(np.arctan2(P[:, 0] - x, P[:, 2] - z) * 9) * (P[:, 1] > y), 0.02), 0.03, 700, None, bone="a"), "straw", 0xD0B070, node=n)
        hoop(s, (x, y + 0.32, z), 0.13, 0.016, "straw", 0x8A5A30)
        rope(s, (x, y + 0.4, z), (x, HI + 1.6, z), 0.022, node=n)
    rope(s, (-3.4, 5.0, 2.0), (3.2, 5.6, 4.6), 0.02, 0.8)
    rope(s, (3.4, 2.2, 14.6), (-3.2, 4.2, 13.2), 0.02, 0.9)
    lamp_hang(s, (1.55, 2.35, 1.1), 70, top=HI)
    lamp_hang(s, (-1.75, 2.2, 14.9), 90, top=HI)
    lamp_hang(s, (-1.6, 1.0, 5.0), 110, 1.15, top=HI)
    lamp_hang(s, (1.75, -1.6, 9.2), 150, 1.3, top=HI)
    lamp_hang(s, (-1.6, -5.4, 7.0), 240, 1.5, top=HI)
    lamp_hang(s, (1.4, 4.6, 10.6), 120, 1.15, top=HI)
    # The underside of the roof; moonlight finds its way past it.
    r = s.pivot("roof", (0, HI, 0))
    s.sheet((-X, HI, Z0), (2 * X, 0, 0), (0, 0, Z1 - Z0), "wood", 0x3E2A20, nu=2, nv=3, dens=0.05, node=r)
    for z in np.arange(Z0 + 0.6, Z1, 1.2):
        s.box((-X, HI - 0.2, z - 0.07), (X, HI, z + 0.07), "wood", 0x4E3426, "x", bevel=0.01, dens=0.1, node=r)
    for x in (-2.6, 0.0, 2.6):
        s.box((x - 0.14, HI - 0.42, Z0), (x + 0.14, HI - 0.18, Z1), "wood", POST, "z", bevel=0.02, dens=0.14, node=r)
    s.away["moon"] = ["roof"]
    s.light("lamp", "AREA", (0, -12.4, 8.5), 1500, (7, 12), aim=(0, 0, 8.5))
    # Slits high in the walls let the moon in.
    for z in (4.6, 9.8, 14.4):
        s.light("moon", "SPOT", (9.5, 13.5, z + 1.5), 5200, 0.3, aim=(-1.5, -2.0, z), spot=(26, 0.4))
    s.light("moon", "AREA", (0, 8.2, 8.5), 420, (7, 14), aim=(0, 0, 8.5))
    return s


# --- The great hall --------------------------------------------------------------------
def hall():
    s = Set("hall", 77)
    X, Z0, Z1, H = 7.0, -1.0, 27.0, 6.2
    BLACK = 0x2A1C1E
    planks(s, -X, X, Z0, Z1 + 0.4, w=0.5, tint=0x6E4630, dens=0.75, lo=2.5, hi=5.0, vary=0.1)
    # A red carpet of lacquer light: the strip the enemy guards.
    for z in np.arange(1.0, 25.0, 2.0):
        s.box((-1.5, -0.02, z + 0.01), (1.5, 0.006, z + 1.99), "cloth", 0x6B1420, "z", bevel=0.003, faces="YxXzZ", vary=0.05, dens=0.8)
    for sx in (-1, 1):
        s.box((sx * 1.5 - 0.05, -0.02, 1.0), (sx * 1.5 + 0.05, 0.01, 25.0), "gold", 0xC99A3E, "z", bevel=0.003, faces="YxX", dens=0.5)
    # Colonnades.
    PX = 3.9
    zs = np.arange(2.0, 25.0, 4.0)
    for i, z in enumerate(zs):
        for sx in (-1, 1):
            cut = sx > 0 and abs(z - 14.0) < 0.1  # this one will not survive the evening
            def post(y0, y1, node):
                s.solid(lathe("pillar", [(0.235, y0), (0.24, (y0 + y1) / 2), (0.235, y1)], None, "a", 22, (sx * PX, 0, z)), "lacquer", 0x7A1A1E, node=node, vary=0.03)
            if cut:
                n = s.pivot("felled", (sx * PX, 1.55, z))
                post(0.35, 1.55, "")
                s.solid(lathe("top", [(0, 1.55), (0.236, 1.55), (0.24, 3.0), (0.235, 4.78), (0, 4.78)], None, "a", 22, (sx * PX, 0, z)), "lacquer", 0x7A1A1E, node=n, vary=0.03)
                s.solid(lathe("face", [(0, 1.5501), (0.236, 1.5501)], None, "a", 22, (sx * PX, 0, z)), "wood", 0xE8C08A)
                s.solid(lathe("face", [(0.236, 1.5495), (0, 1.5495)], None, "a", 22, (sx * PX, 0, z)), "wood", 0xE8C08A, node=n)
            else:
                post(0.35, 4.78, "")
            for y0, y1, r in ((0.0, 0.16, 0.36), (0.16, 0.36, 0.275)):
                s.solid(lathe("foot", [(0, y1), (r - 0.02, y1), (r, y1 - 0.02), (r, y0), (0, y0)], None, "a", 22, (sx * PX, 0, z)), "stone" if y0 == 0 else "gold", 0xD0D0CC if y0 == 0 else 0xC99A3E)
            s.solid(lathe("neck", [(0.25, 4.5), (0.262, 4.52), (0.262, 4.76), (0.25, 4.78)], None, "a", 22, (sx * PX, 0, z)), "gold", 0xC99A3E, node="felled" if cut else "")
            # Bracket arms under the great beam.
            s.box((sx * PX - 0.7, 4.78, z - 0.13), (sx * PX + 0.7, 4.98, z + 0.13), "wood", 0x7A1A1E, "x", bevel=0.03)
            s.box((sx * PX - 0.13, 4.78, z - 0.7), (sx * PX + 0.13, 4.98, z + 0.7), "wood", 0x7A1A1E, "z", bevel=0.03)
            for dx, dz in ((0.58, 0), (-0.58, 0), (0, 0.58), (0, -0.58), (0, 0)):
                s.box((sx * PX + dx - 0.12, 4.98, z + dz - 0.12), (sx * PX + dx + 0.12, 5.12, z + dz + 0.12), "gold", 0xC99A3E, bevel=0.03)
        s.box((-X, 5.12, z - 0.18), (X, 5.52, z + 0.18), "wood", BLACK, "x", bevel=0.03, dens=0.35)
    for sx in (-1, 1):
        s.box((sx * PX - 0.17, 5.14, Z0), (sx * PX + 0.17, 5.5, Z1), "wood", BLACK, "z", bevel=0.03, dens=0.35)
    # Coffered ceiling, black and gold.
    for i in range(7):
        for j in range(14):
            a, b = -X + 2.0 * i, Z0 + 2.0 * j
            s.sheet((a, H, b), (2.0, 0, 0), (0, 0, 2.0), "leaf" if (i + j) % 2 else "wood", 0x8A6A3A if (i + j) % 2 else 0x4A2E24, dens=0.12)
    for x in np.arange(-X, X + 0.1, 2.0):
        s.box((x - 0.07, H - 0.14, Z0), (x + 0.07, H, Z1), "lacquer", 0x1C1418, "z", bevel=0.01, dens=0.2)
    for z in np.arange(Z0, Z1 + 0.1, 2.0):
        s.box((-X, H - 0.12, z - 0.07), (X, H + 0.0, z + 0.07), "lacquer", 0x1C1418, "x", bevel=0.01, dens=0.2)
    # Side walls: gold leaf doors painted with pines and cranes, dark transoms above.
    for sx in (-1, 1):
        x = sx * X
        for k in range(7):
            z0 = Z0 + 4.0 * k
            z1 = z0 + 4.0
            s.box((x - 0.12, 0, z0 - 0.12), (x + 0.12, H, z0 + 0.12), "lacquer", 0x1C1418, "y", bevel=0.015, dens=0.4)
            u0, v0, u1, v1 = art.uvbox("pine" if (k + (sx > 0)) % 2 else "cranes")
            for i in range(4):
                a, b = z0 + 0.12 + 0.94 * i, z0 + 0.12 + 0.94 * (i + 1)
                off = 0.03 + 0.03 * (i % 2)
                q = i if sx > 0 else 3 - i
                lo, hi = u0 + (u1 - u0) * i / 4, u0 + (u1 - u0) * (i + 1) / 4
                if sx > 0:
                    s.sheet((x + off, 0.12, a + 0.03), (0, 0, b - a - 0.06), (0, 2.96, 0), "art", uv=(lo, v0, hi, v1), nu=2, nv=3, dens=0.5)
                else:
                    s.sheet((x - off, 0.12, b - 0.03), (0, 0, a - b + 0.06), (0, 2.96, 0), "art", uv=(1 * (u0 + u1) - hi, v0, 1 * (u0 + u1) - lo, v1), nu=2, nv=3, dens=0.5)
                for e in (a, b - 0.035):
                    s.box((x + sx * (off + 0.01), 0.05, e), (x + sx * (off - 0.014), 3.12, e + 0.035), "lacquer", 0x1C1418, "y", bevel=0.004, dens=0.5)
                for y0, y1 in ((0.05, 0.12), (3.08, 3.15)):
                    s.box((x + sx * (off + 0.01), y0, a), (x + sx * (off - 0.014), y1, b), "lacquer", 0x1C1418, "z", bevel=0.004, dens=0.5)
            s.box((x - 0.09, 3.15, z0), (x + 0.09, 3.42, z1), "lacquer", 0x1C1418, "z", bevel=0.014, dens=0.4)
            if sx > 0:
                s.sheet((x, 3.42, z0), (0, 0, 4.0), (0, H - 3.42, 0), "plaster", 0x9C7F62, dens=0.25)
            else:
                s.sheet((x, 3.42, z1), (0, 0, -4.0), (0, H - 3.42, 0), "plaster", 0x9C7F62, dens=0.25)
    # Near end: where they come in.
    E = 1.24
    for x0, x1, y0, y1 in ((-X, -E, 0, H), (E, X, 0, H), (-E, E, 2.55, H)):
        s.sheet((x0, y0, Z0), (x1 - x0, 0, 0), (0, y1 - y0, 0), "plaster", 0x9C7F62, nu=3, nv=2, dens=0.3)
    for sx in (-1, 1):
        s.box((sx * E, 0, Z0 - 0.1), (sx * (E + 0.16), 2.72, Z0 + 0.09), "lacquer", 0x1C1418, "y", bevel=0.015)
    s.box((-E - 0.3, 2.53, Z0 - 0.1), (E + 0.3, 2.74, Z0 + 0.1), "lacquer", 0x1C1418, "x", bevel=0.015)
    # A few steps of passage behind the doors, bright with the night they came from.
    P = Z0 - 3.6
    planks(s, -E - 0.1, E + 0.1, P, Z0, w=0.3, tint=0x6E4630, dens=0.5)
    s.sheet((-E - 0.06, 0, Z0), (0, 0, P - Z0), (0, 2.7, 0), "plaster", 0x8A8478, dens=0.3)
    s.sheet((E + 0.06, 0, P), (0, 0, Z0 - P), (0, 2.7, 0), "plaster", 0x8A8478, dens=0.3)
    s.sheet((-E - 0.1, 0, P), (2 * E + 0.2, 0, 0), (0, 2.7, 0), "plaster", 0xB8B4AA, dens=0.3)
    s.sheet((-E - 0.1, 2.7, P), (2 * E + 0.2, 0, 0), (0, 0, Z0 - P), "wood", DARK, dens=0.3)
    for i, (a, b) in enumerate(((-1.2, 0.0), (0.0, 1.2))):
        s.box((a + 0.005, 0.02, Z0 - 0.02), (b - 0.005, 2.5, Z0 + 0.05), "wood", 0x7A2E22, "y", bevel=0.012, node=s.pivot(f"in{i}", (a if i == 0 else b, 0, Z0)))
        for y in (0.4, 1.25, 2.1):
            s.box((a + 0.03, y - 0.05, Z0 + 0.045), (b - 0.03, y + 0.05, Z0 + 0.065), "gold", 0xC99A3E, bevel=0.004, node=f"in{i}")
    # Far end: gold wall, the mark of the house, and the gate beneath it.
    G, GH = 1.7, 2.9
    for x0, x1, y0, y1 in ((-X, -G - 0.3, 0, H), (G + 0.3, X, 0, H), (-G - 0.3, G + 0.3, GH + 0.35, H)):
        s.sheet((x1, y0, Z1), (x0 - x1, 0, 0), (0, y1 - y0, 0), "leaf", 0xB08A45, nu=4, nv=4, dens=0.5)
    for sx in (-1, 1):
        s.box((sx * (G + 0.02), 0, Z1 - 0.16), (sx * (G + 0.36), GH + 0.35, Z1 + 0.4), "lacquer", 0x7A1A1E, "y", bevel=0.02)
        s.box((sx * (G + 0.0), 0, Z1 + 0.1), (sx * (G + 0.02), GH, Z1 + 0.3), "wood", 0x2A1A18, "y", bevel=0.004)
        for y in (0.3, 2.95):
            s.box((sx * (G + 0.0), y - 0.09, Z1 - 0.18), (sx * (G + 0.38), y + 0.09, Z1 - 0.13), "gold", 0xD9A347, bevel=0.008)
    s.box((-G - 0.5, GH, Z1 - 0.2), (G + 0.5, GH + 0.4, Z1 + 0.4), "lacquer", 0x7A1A1E, "x", bevel=0.025)
    for x in (-1.4, 0, 1.4):
        s.box((x - 0.14, GH - 0.02, Z1 - 0.23), (x + 0.14, GH + 0.42, Z1 - 0.17), "gold", 0xD9A347, bevel=0.008)
    g = s.pivot("gate", (0, 0, Z1 + 0.2))
    n = 9
    for i in range(n):
        a, b = -G + 2 * G * i / n, -G + 2 * G * (i + 1) / n
        s.box((a + 0.003, 0.0, Z1 + 0.13), (b - 0.003, GH + 0.05, Z1 + 0.25), "wood", 0x6B3A26, "y", bevel=0.012, node=g, vary=0.1)
    for y in (0.35, 1.45, 2.5):
        s.box((-G + 0.01, y - 0.075, Z1 + 0.095), (G - 0.01, y + 0.075, Z1 + 0.14), "iron", bevel=0.008, node=g)
        for i in range(10):
            s.solid(sculpt("stud", ball(0.045, 0.045, 0.028).at(-G + 0.2 + i * (2 * G - 0.4) / 9, y, Z1 + 0.095), 0.012, 90, None, bone="a"), "gold", 0xC99A3E, node=g)
    s.solid(lathe("boss", [(0, 0.05), (0.8, 0.05), (0.86, 0.0), (0, 0)], None, "a", 40, (0, 4.75, Z1 - 0.02), (-90, 0, 0)), "lacquer", 0x1C1418)
    u0, v0, u1, v1 = art.uvbox("crest")
    s.sheet((0.6, 4.15, Z1 - 0.075), (-1.2, 0, 0), (0, 1.2, 0), "art", uv=(u0, v0, u1, v1), dens=0.8)
    # The lever, set high on the right-hand jamb, and the chain it governs.
    lx, ly = -G - 0.95, 2.35
    s.box((lx - 0.2, ly - 0.42, Z1 - 0.1), (lx + 0.2, ly + 0.42, Z1 + 0.02), "iron", bevel=0.015)
    s.box((lx - 0.035, ly - 0.3, Z1 - 0.115), (lx + 0.035, ly + 0.3, Z1 - 0.09), "lacquer", 0x0C0808, bevel=0.004)
    s.pivot("lever", (lx, ly, Z1 - 0.16))
    for sx in (-1, 1):
        s.solid(lathe("wheel", [(0, 0.07), (0.2, 0.07), (0.23, 0.05), (0.19, 0.0), (0.23, -0.05), (0.2, -0.07), (0, -0.07)], None, "a", 24, (sx * (G + 0.95), 5.45, Z1 - 0.16), (90, 0, 0)), "wood", 0x6B4530)
        cx = sx * (G + 0.95) - 0.2
        if sx < 0:
            s.pivot("cord", (cx, 5.45, Z1 - 0.16))
        rope(s, (cx, 5.45, Z1 - 0.16), (cx, 2.6, Z1 - 0.16), 0.026, node="cord" if sx < 0 else None)
        rope(s, (sx * (G + 0.95), 5.66, Z1 - 0.16), (sx * 1.2, 3.35, Z1 - 0.02), 0.026)
    # The far side of that wall, and a step of the terrace: they leave under a falling gate.
    O = Z1 + 0.42
    for x0, x1, y0, y1 in ((-X, -G - 0.3, 0, H), (G + 0.3, X, 0, H), (-G - 0.3, G + 0.3, GH + 0.35, H)):
        s.sheet((x0, y0, O), (x1 - x0, 0, 0), (0, y1 - y0, 0), "plaster", 0x5E5A54, nu=3, nv=3, dens=0.35)
    for x in np.arange(-X, X, 1.0):
        for k in range(7):
            s.box((x + 0.01, -0.12, O + k * 1.0 + 0.01), (x + 0.99, 0.0, O + k + 0.99), "ishi", 0x3E4149, bevel=0.012, vary=0.12, faces="YxXzZ", dens=0.55)
    # The seat of the master of the house: a low dais, a folding screen, a tiger skin of straw.
    s.box((-1.3, 0, 20.2), (1.3, 0.2, 22.2), "lacquer", 0x1C1418, "x", bevel=0.02)
    s.box((-1.32, 0.17, 20.18), (1.32, 0.215, 22.22), "gold", 0xC99A3E, "x", bevel=0.008, faces="xXzZ")
    s.box((-1.1, 0.2, 20.35), (1.1, 0.27, 22.05), "tatami", 0xE8E6C8, "x", bevel=0.01)
    s.solid(sculpt("zabuton", box(1.0, 0.14, 1.0, 0.06).at(0, 0.33, 21.2), 0.03, 700, None, bone="a"), "cloth", 0x7A1620)
    # Standing candles between the pillars.
    for z in np.arange(4.0, 24.1, 4.0):
        for sx in (-1, 1):
            candle(s, sx * 2.75, z, 1.5, 34, big=1.35)
    for sx in (-1, 1):
        candle(s, sx * 1.75, 21.9, 1.75, 40, big=1.45)
    # Moonlight comes in by the open gate; the game holds it back until then.
    s.away["moon"] = ["gate"]
    s.light("moon", "AREA", (0, H - 0.35, 13), 90, (9, 24), aim=(0, 0, 13))
    s.light("moon", "SUN", (1.2, 4.4, 10.0), 9, aim=(0, 0, 0), angle=1.5)
    s.light("moon", "AREA", (0, 1.5, Z1 + 1.2), 260, (3.2, 2.7), aim=(0, 0.6, 20))
    s.light("moon", "AREA", (0, 2.55, P + 0.8), 150, (2.0, 1.2), aim=(0, 0.0, P + 0.7))
    return s


ROOMS = {"shaft": (shaft, {"moon": (0.03, 0.03, 0.03)}), "hall": (hall, {"moon": (0.02, 0.02, 0.02)})}

if __name__ == "__main__":
    name = sys.argv[1]
    size, spp = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (2048, 256)
    make, world = ROOMS[name]
    make().bake(size, spp, world=world, out=sys.argv[4] if len(sys.argv) > 4 else "public/stage/sets")
