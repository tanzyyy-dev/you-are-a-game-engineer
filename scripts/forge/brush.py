"""Shared paint recipes: cloth, skin, metal, cord. Colours are sRGB."""

import numpy as np

import sdf
from kit import mixc, rgb
from sdf import F, V, fbm, noise, step


def worn(shape, P, N, e=0.012):
    """(raised edge, sunken crease) in 0..1, read straight from the field."""
    out = np.clip((e - shape.f((P + N * e).astype(F))) / e, 0, 1)
    inn = np.clip((shape.f((P - N * e).astype(F)) + e) / e, 0, 1)
    return inn, out


def cloth(c, shape, dark=None, light=None, r=0.86, lo=0.3, hi=1.5, mottled=0.05, crease=0.75, extra=None):
    c = rgb(c)
    dark = c * V(0.5, 0.48, 0.62) if dark is None else rgb(dark)
    light = np.clip(c * 1.22 + 0.05, 0, 1) if light is None else rgb(light)

    def paint(P, N):
        edge, cav = worn(shape, P, N)
        t = fbm(P, 9, 3) - 0.5
        col = np.broadcast_to(c, P.shape) * (1 + mottled * 2 * t[:, None])
        col = mixc(col, light, np.clip(edge * 0.55 + step(0.1, 0.95, N[:, 1]) * 0.16, 0, 0.8))
        col = mixc(col, dark, np.clip(cav * crease + step(0.2, -0.8, N[:, 1]) * 0.25, 0, 0.9))
        rough = np.full(len(P), r, F) - edge * 0.08
        metal = np.zeros(len(P), F)
        if extra:
            col, rough, metal = extra(P, N, col, rough, metal)
        return np.clip(col, 0, 1), rough, metal

    return paint


def steel(c, shape=None, r=0.38, worn_c=0xD9DCE6, extra=None, e=0.006):
    c = rgb(c)

    def paint(P, N):
        t = fbm(P, 24, 5)
        col = np.broadcast_to(c, P.shape) * (0.86 + 0.28 * t[:, None])
        rough = r + 0.22 * (t - 0.5)
        if shape is not None:
            edge, cav = worn(shape, P, N, e)
            col = mixc(col, rgb(worn_c), edge * 0.75)
            col = col * (1 - 0.6 * cav[:, None])
            rough = rough - edge * 0.12 + cav * 0.3
        metal = np.full(len(P), 1.0, F)
        if extra:
            col, rough, metal = extra(P, N, col, rough, metal)
        return np.clip(col, 0, 1), np.clip(rough, 0.12, 1), metal

    return paint


def gold(shape=None, r=0.3):
    return steel(0xE2A63A, shape, r, 0xFFE9A8)


def lacquer(c, shape=None, r=0.24):
    c = rgb(c)

    def paint(P, N):
        col = np.broadcast_to(c, P.shape).copy()
        rough = np.full(len(P), r, F) + 0.1 * (fbm(P, 16, 2) - 0.5)
        if shape is not None:
            edge, cav = worn(shape, P, N, 0.006)
            col = mixc(col, np.clip(c * 1.8 + 0.08, 0, 1), edge * 0.5)
            col = col * (1 - 0.5 * cav[:, None])
        return np.clip(col, 0, 1), rough, np.zeros(len(P), F)

    return paint


def skin(c, blush, spots=(), shape=None, r=0.52):
    """Warm skin: pink where blood shows, softly shaded under the jaw."""
    c, blush = rgb(c), rgb(blush)

    def paint(P, N):
        col = np.broadcast_to(c, P.shape) * (1 + 0.03 * (fbm(P, 14, 1) - 0.5)[:, None])
        for (x, y, z), rad, a in spots:
            q = P - V(x, y, z)
            q = np.minimum((q * q).sum(1), ((P * V(-1, 1, 1) - V(x, y, z)) ** 2).sum(1))
            col = mixc(col, blush, a * np.exp(-q / (rad * rad)))
        col = mixc(col, blush * V(0.85, 0.7, 0.72), 0.3 * step(0.1, -0.9, N[:, 1]))
        if shape is not None:
            _, cav = worn(shape, P, N, 0.01)
            col = mixc(col, blush * V(0.8, 0.6, 0.62), cav * 0.55)
        return np.clip(col, 0, 1), np.full(len(P), r, F), np.zeros(len(P), F)

    return paint


def cord(c, twist=90, r=0.8):
    c = rgb(c)

    def paint(P, N):
        t = 0.5 + 0.5 * np.sin((P[:, 0] + P[:, 1] * 1.3 + P[:, 2] * 0.8) * twist * 6.28 / 6)
        return np.clip(np.broadcast_to(c, P.shape) * (0.72 + 0.36 * t[:, None]), 0, 1), np.full(len(P), r, F), np.zeros(len(P), F)

    return paint
