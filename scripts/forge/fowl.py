"""Feathers, for whoever needs a duck the size of a house: one paints and carves them, the figures
that wear them are kamo.py (the enemy, by Wild Computing) and grand.py (what comes out of the moat)."""

import numpy as np

from kit import mixc, rgb
from sdf import F, V, fbm, noise, step

GREEN, SHEEN, CHEST, FLANK, WHITE, BLACK, BILL, FOOT = 0x0C5236, 0x37B27A, 0x6B3620, 0xCFC8BA, 0xF6F3EA, 0x17141A, 0xF0B32A, 0xF0851A


def scales(u, v):
    """Rows of round-ended feathers lying over each other like tiles. u runs across, v along, both in
    feathers; the ends point to smaller v. Returns how far from the end of its feather each point is."""
    row = np.floor(v)
    f = v - row
    end = lambda n: 0.62 * (1 - np.sqrt(np.clip(1 - (2 * np.abs((u + 0.5 * (n % 2)) % 1 - 0.5)) ** 2, 0, 1)))
    here = end(row)
    return np.where(f > here, f - here, f + 1 - end(row - 1))


def round_body(cx, cz, pitch, around):
    """Feathers over something that stands: points of the figure to (u, v)."""
    return lambda P: (np.arctan2(P[:, 0] - cx, P[:, 2] - cz) / (2 * np.pi) * around, P[:, 1] / pitch)


def carve(lay, deep):
    """Each feather lifts a little at its end."""
    return lambda P: deep * np.clip(1 - scales(*lay(P)) / 1.3, 0, 1) ** 1.5


def vanes(P, u, v, c, amount=0.1):
    """Shade a colour as feathers: pale at the very end, dark just under the next one."""
    t = scales(u, v)
    c = c * (1 - amount * 1.5 * step(0.5, 1.4, t))[:, None]
    return mixc(c, np.clip(c * 1.25 + 0.06, 0, 1), step(0.16, 0.04, t) * amount * 4)


def drake_coat(lay, fine, collar, breast, rump, k=1.0):
    """The mallard's plumage. collar: height of the white ring; breast(P), rump(P): 0..1 where they are."""

    def paint(P, N):
        u, v = lay(P)
        grey = np.broadcast_to(rgb(FLANK), P.shape) * (0.9 + 0.2 * fbm(P, 5 * k, 2))[:, None]
        wave = 0.5 + 0.5 * np.sin(v * 2 * np.pi * 7 + 5 * noise(P, 7 * k, 3))
        grey = mixc(grey, grey * 0.8, wave * 0.6)
        c = vanes(P, u, v, grey, 0.1)
        b = breast(P)
        c = mixc(c, vanes(P, u, v, np.broadcast_to(rgb(CHEST), P.shape) * (0.85 + 0.35 * fbm(P, 6 * k, 5))[:, None], 0.14), b)
        c = mixc(c, vanes(P, u, v, np.broadcast_to(rgb(BLACK), P.shape) * 1.0, 0.1), rump(P))
        c = mixc(c, rgb(WHITE), collar(P))
        under = step(-0.35, -0.9, N[:, 1])
        c = mixc(c, rgb(0xE9E3D4), under * 0.5 * (1 - b))
        return np.clip(c, 0, 1), np.full(len(P), 0.78, F), np.zeros(len(P), F)

    return paint


def drake_head(k=1.0):
    """Bottle green that turns to gold wherever the light comes from."""

    def paint(P, N):
        c = mixc(np.broadcast_to(rgb(GREEN), P.shape), rgb(SHEEN), step(-0.1, 0.95, N[:, 1]) * 0.75)
        c = c * (0.84 + 0.32 * fbm(P * V(1, 0.35, 1), 26 * k, 3))[:, None]
        return np.clip(c, 0, 1), np.full(len(P), 0.36, F), np.full(len(P), 0.45, F)

    return paint


def horn(c, k=1.0):
    """Bill and feet: smooth, a little scuffed."""
    c = rgb(c)

    def paint(P, N):
        t = fbm(P, 9 * k, 4)
        q = np.broadcast_to(c, P.shape) * (0.88 + 0.24 * t)[:, None]
        return np.clip(mixc(q, c * V(0.72, 0.5, 0.3), step(0.1, -0.8, N[:, 1]) * 0.4), 0, 1), 0.36 + 0.14 * t, np.zeros(len(P), F)

    return paint


def quill(kind):
    """One long feather of the wing, seen from its root (t = 0) to its end, across from -1 to 1."""

    def colour(t, x):
        n = len(t)
        base = np.broadcast_to(rgb(0x8D8274), (n, 3)) * (1 - 0.12 * np.abs(x))[:, None]
        if kind == "mirror":  # the blue one everybody remembers
            c = mixc(base, rgb(WHITE), step(0.36, 0.38, t))
            c = mixc(c, rgb(BLACK), step(0.46, 0.48, t))
            c = mixc(c, rgb(0x2554CF), step(0.53, 0.55, t))
            c = mixc(c, rgb(BLACK), step(0.8, 0.82, t))
            return mixc(c, rgb(WHITE), step(0.87, 0.89, t))
        c = mixc(base, rgb(0x4B423B), step(0.2, 0.9, t))
        return mixc(c, rgb(0xC9BFAF), step(0.72, 0.95, np.abs(x)) * 0.7)

    return colour
