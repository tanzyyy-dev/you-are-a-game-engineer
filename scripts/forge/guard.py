"""The night guard: all belly and no attention."""

import numpy as np

import brush
import kit
import ninja
import sdf
from kit import bezier, figure, lathe, mixc, rgb, sculpt, sweep
from ninja import ANK, HIP, KNEE, arm, mirrored, shift
from sdf import F, V, ball, box, drum, fbm, half, limb, noise, norm, ring, step, tube

COAT, TRIM, BELT, PANT, SKIN, HAIR = 0xB0602C, 0x2A2030, 0xEFE2C4, 0x5B6474, 0xF6B88C, 0x231B24
AD, LD = V(0.062, 0.004, 0), V(0.03, 0, 0)
S, E, W = ninja.S + AD, ninja.E + AD, ninja.W + AD
MOVED = {"arm", "fore", "hand", "fa", "fb", "ga", "gb", "th"}

BONES = {
    "root": (None, (0, 0, 0)),
    "hips": ("root", (0, 0.42, 0)),
    "spine": ("hips", (0, 0.5, 0)),
    "belly": ("spine", (0, 0.5, 0.02)),
    "chest": ("spine", (0, 0.61, 0)),
    "neck": ("chest", (0, 0.79, -0.01)),
    "head": ("neck", (0, 0.85, -0.01)),
    "mage": ("head", (0, 1.46, -0.21)),
}
for b, (par, p) in ninja.BONES.items():
    k = b[:-1]
    if b[-1] in "LR" and k in MOVED | {"leg", "shin", "foot", "toe"}:
        m = V(1 if b[-1] == "L" else -1, 1, 1)
        BONES[b] = (par, tuple(V(*p) + (AD if k in MOVED else LD) * m))


def glyph(ch, size=160):
    from PIL import Image, ImageDraw, ImageFont

    im = Image.new("L", (size, size), 0)
    f = ImageFont.truetype("/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc", int(size * 0.8))
    ImageDraw.Draw(im).text((size / 2, size / 2), ch, 255, f, anchor="mm")
    return np.asarray(im, F) / 255


BAN = glyph("番")


def look_up(img, u, v):
    """img sampled at u, v in 0..1, v up; nothing outside."""
    n = len(img) - 1
    on = (u > 0) & (u < 1) & (v > 0) & (v < 1)
    return img[np.clip((1 - v) * n, 0, n).astype(int), np.clip(u * n, 0, n).astype(int)] * on


# --- Head ----------------------------------------------------------------------
def skull():
    s = ball(0.338, 0.3, 0.315).at(0, 1.13, 0)
    s = s.join(ball(0.21, 0.145, 0.18).at(0.112, 1.0, 0.105).mirror(0.05), 0.15)
    s = s.join(ball(0.13, 0.06, 0.09).at(0, 0.872, 0.17), 0.1)
    s = s.cut(ball(0.085, 0.09, 0.05).at(0.12, 1.115, 0.355, r=(0, 18, 0)).mirror(0.07), 0.09)
    s = s.join(ball(0.24, 0.04, 0.05).at(0, 1.21, 0.27), 0.06)
    return s.join(ball(0.05, 0.041, 0.046).at(0, 1.046, 0.352), 0.018)


def head_parts():
    K = skull()
    base = brush.skin(SKIN, 0xE85F4C, [((0.21, 1.0, 0.27), 0.08, 0.35), ((0, 1.046, 0.4), 0.052, 0.75)], r=0.5)

    def paint(P, N):
        c, r, m = base(P, N)
        # Blue shadow of a beard he shaved on some other day, and a shaven crown.
        d = np.sqrt((P[:, 0] / 0.24) ** 2 + ((P[:, 1] - 0.925) / 0.1) ** 2)
        dots = 0.75 + 0.5 * (noise(P, 60, 3) - 0.3)
        c = mixc(c, rgb(0x7F8A93), 0.5 * step(1.0, 0.55, d) * dots * step(-0.05, 0.1, P[:, 2]))
        crown = step(1.29, 1.35, P[:, 1] + 0.12 * np.maximum(-P[:, 2], 0))
        return mixc(c, rgb(0x9FB0B5), 0.62 * crown), r, m

    front = sdf.Shape(lambda P: -0.06 - P[:, 2], (-0.6, 0.7, -0.06), (0.6, 1.7, 0.7))
    behind = sdf.Shape(lambda P: P[:, 2] - 0.0, (-0.6, 0.7, -0.7), (0.6, 1.7, 0.0))
    mask = sculpt("face", K.keep(front), 0.0095, 2600, paint, bone="head", hide=[half((0, 0, 1), -0.055)], tag="face", dens=1.3)
    mask.uv = mask.P[:, :2] * V(1, 1) + V(0.5, 0)
    out = [mask]
    edge = lambda y: -0.11 + 0.2 * step(1.0, 1.1, y) - 0.05 * step(1.2, 1.32, y)
    face = sdf.Shape(lambda P: edge(P[:, 1]) - P[:, 2], (-0.6, 0.6, -0.3), (0.6, 1.8, 0.8))
    bald = sdf.Shape(lambda P: np.maximum(np.maximum(np.abs(P[:, 0]) - 0.165, -0.175 - P[:, 2]), 1.2 - P[:, 1]), (-0.2, 1.2, -0.2), (0.2, 1.7, 0.6))

    def strands(P):
        a = np.arctan2(P[:, 0], -P[:, 2])
        return 0.005 * np.sin(a * 34 + noise(P, 4) * 3) + 0.003 * np.sin(a * 71)

    plain = K.grow(0.02).cut(face, 0.02).cut(bald, 0.03).cut(half((0, 1, 0), 0.925), 0.02)
    hair = plain.push(strands)
    out.append(sculpt("pate", K.grow(-0.0022).keep(behind), 0.012, 700, paint, bone="head", hide=[plain.grow(-0.012)]))

    def comb(P, N, col, r, m):
        a = np.arctan2(P[:, 0], -P[:, 2])
        return col * (0.75 + 0.5 * (0.5 + 0.5 * np.sin(a * 34 + noise(P, 4) * 3)))[:, None], r, m

    out.append(sculpt("hair", plain, 0.0095, 1300, brush.cloth(HAIR, hair, dark=0x0C0810, light=0x5A4A58, r=0.5, extra=comb), bone="head", fine=hair, hide=[K.grow(-0.012)]))
    # The topknot, folded forward over the crown and tied with paper cord.
    ctrl = [(0, 1.34, -0.265), (0, 1.455, -0.235), (0, 1.515, -0.14), (0, 1.505, -0.02), (0, 1.487, 0.075)]
    prof = lambda t: (0.036 + 0.016 * np.sin(np.pi * min(1, t * 1.05)) - 0.012 * step(0.9, 1.0, t), 0.028 + 0.006 * t - 0.012 * step(0.92, 1.0, t))
    tress = lambda P, N: (np.clip(np.broadcast_to(rgb(HAIR), P.shape) * (0.8 + 0.7 * (0.5 + 0.5 * np.sin(P[:, 0] * 420)))[:, None], 0, 1), np.full(len(P), 0.48, F), np.zeros(len(P), F))
    out.append(sweep("mage", ctrl, prof, tress, lambda P: {"head": 1 - step(1.44, 1.5, P[:, 1]), "mage": step(1.44, 1.5, P[:, 1])}, n=16, ring=12, up=(0, 1, 0.2), power=2.4))
    cord = ring(0.044, 0.012).at(0, 1.462, -0.226, r=(62, 0, 0))
    out.append(sculpt("motoyui", cord, 0.0062, 420, brush.cloth(0xF4EEDF, cord, r=0.6), bone="mage"))
    # Twisted headband with its knot over one eye.
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    P = np.stack([0.5 * np.sin(a), 1.235 + 0.05 * np.cos(a), 0.5 * np.cos(a)], 1).astype(F)
    for _ in range(40):
        g = K.grad(P)
        g[:, 1] = 0
        P -= norm(g) * (K.f(P) - 0.012)[:, None] * 0.8
    band = tube(P, 0.0225, True).push(lambda Q: 0.005 * np.sin(np.arctan2(Q[:, 0], Q[:, 2]) * 24 + (Q[:, 1] - 1.235) * 90), 0.01)

    def twist(Q, N, col, r, m):
        w = np.sin(np.arctan2(Q[:, 0], Q[:, 2]) * 12 + (Q[:, 1] - 1.235) * 45)
        return mixc(col, rgb(0x2F4C86), step(0.55, 0.7, w) * 0.95), r, m

    out.append(sculpt("hachimaki", band, 0.0085, 1500, brush.cloth(0xF3EDE0, band, dark=0x9A8F92, r=0.9, extra=twist), bone="head", hide=[K.grow(-0.006)]))
    C = V(0.2, 1.3, 0.29)
    knot = ball(0.04, 0.034, 0.03).at(*C, r=(0, 35, 0)).push(lambda Q: 0.005 * np.sin((Q[:, 0] + Q[:, 1]) * 130), 0.01)
    out.append(sculpt("hknot", knot, 0.007, 320, brush.cloth(0xF3EDE0, knot, dark=0x9A8F92), bone="head"))
    for d in ((0.06, 0.075, 0.03), (0.1, 0.0, -0.02)):
        d = V(*d)
        out.append(sweep("hend", [C, C + d * 0.6 + V(0, 0, 0.02), C + d * 1.25], lambda t: (0.014 + 0.014 * t, 0.007), brush.cord(0xF3EDE0, 7, 0.9), "head", n=8, ring=8, up=(0, 0, 1), power=3))
    ear = ball(0.036, 0.068, 0.05).at(0.336, 1.095, -0.03, r=(0, -18, -8)).cut(ball(0.02, 0.042, 0.03).at(0.366, 1.1, -0.012), 0.014)
    e = sculpt("ear", ear, 0.0075, 420, brush.skin(SKIN, 0xE85F4C, [((0.35, 1.06, -0.02), 0.04, 0.4)], ear), bone="head")
    return out + [e] + mirrored([e])


# --- Body ------------------------------------------------------------------------
def torso():
    s = ball(0.262, 0.205, 0.245).at(0, 0.488, 0.03).on("belly")
    s = s.join(ball(0.198, 0.15, 0.155).at(0, 0.655, -0.008).on("chest"), 0.1)
    s = s.join(ball(0.225, 0.11, 0.19).at(0, 0.41, -0.005).on("hips"), 0.08)
    return s.join(limb((0.06, 0.735, -0.004), (0.196, 0.704, -0.004), 0.074, 0.08).mirror().on("chest"), 0.05)


def body_parts():
    out = []
    T = torso()
    # Bare chest over a woollen belly band.
    band = lambda P: np.maximum(P[:, 1] - 0.575 + 0.03 * np.cos(P[:, 0] * 8), 0.4 - P[:, 1])
    fine = T.push(lambda P: 0.006 * step(0.004, -0.006, band(P)) + 0.0028 * np.sin(P[:, 1] * 330) * step(0.0, -0.01, band(P)), 0.02)
    flesh = brush.skin(SKIN, 0xE8705C, [((0.075, 0.655, 0.16), 0.022, 0.6)], None, 0.55)

    def paint(P, N):
        c, r, m = flesh(P, N)
        k = step(0.003, -0.003, band(P))
        rib = 0.86 + 0.14 * np.sin(P[:, 1] * 330)
        w = np.broadcast_to(rgb(BELT), P.shape) * rib[:, None]
        w = mixc(w, rgb(0x9C3B2C), step(0.007, 0.004, np.abs(P[:, 1] - 0.55)) + step(0.007, 0.004, np.abs(P[:, 1] - 0.425)))
        navel = np.hypot(P[:, 0], P[:, 1] - 0.6)
        c = mixc(c, rgb(0x9A4A34), step(0.013, 0.006, navel) * (P[:, 2] > 0) * 0.8)
        return mixc(c, w, k), r * (1 - k) + 0.95 * k, m

    wedge = lambda P: np.maximum(np.abs(P[:, 0]) - (0.078 + 0.045 * step(0.74, 0.5, P[:, 1])), 0.02 - P[:, 2])
    open_ = sdf.Shape(wedge, (-0.16, 0.2, 0.0), (0.16, 0.9, 0.6))
    out.append(sculpt("torso", T, 0.009, 1500, paint, soft=0.07, fine=fine, hide=[T.cut(open_.grow(0.03)).grow(-0.004)]))
    neck = limb((0, 0.73, -0.01), (0, 0.92, -0.01), 0.112, 0.11)
    out.append(sculpt("neck", neck, 0.01, 360, brush.skin(SKIN, 0xE8705C, [], neck), bone="neck", hide=[T.grow(-0.03), skull().grow(-0.03)]))
    # Short coat, hanging open; the watch's mark on the back.
    hem = drum(0.285, 0.16, 0.01, 0.255).squash(1, 1, 0.92).at(0, 0.41, 0.012)

    def crease(P):
        a = np.arctan2(P[:, 0], P[:, 2])
        k = step(0.5, 0.36, P[:, 1])
        return k * (0.008 * np.sin(a * 9 + noise(P, 4) * 3)) + 0.0035 * np.sin((P[:, 1] + np.abs(P[:, 0]) * 0.8) * 60 + noise(P, 6) * 4) * (1 - k)

    body = T.grow(0.017).join(hem, 0.06).join(limb((0.1, 0.728, -0.004), (0.222, 0.697, -0.004), 0.098, 0.104).mirror(), 0.04)
    inner = T.grow(0.004).join(drum(0.268, 0.24, 0.0, 0.232).squash(1, 1, 0.92).at(0, 0.36, 0.012), 0.05)
    plain = body.cut(inner, 0.003).cut(open_, 0.01).cut(half((0, 1, 0), 0.338), 0.006).cut(limb((0, 0.75, -0.0), (0, 0.95, 0), 0.128), 0.01)
    coat = plain.push(crease)

    def mark(P, N, col, r, m):
        u, v = -P[:, 0] / 0.27 + 0.5, (P[:, 1] - 0.56) / 0.27 + 0.5
        disc = np.hypot(u - 0.5, v - 0.5)
        k = step(0.5, 0.485, disc) * (N[:, 2] < -0.2) * (P[:, 2] < 0)
        col = mixc(col, rgb(0xF2E7CF), k)
        col = mixc(col, rgb(TRIM), k * look_up(BAN, u, v))
        return mixc(col, rgb(TRIM), step(0.37, 0.366, P[:, 1])), r, m

    def follow(P):
        t = step(0.46, 0.34, P[:, 1]) * 0.45
        l = step(-0.08, 0.08, P[:, 0])
        up = step(0.52, 0.64, P[:, 1])
        fr = step(-0.05, 0.12, P[:, 2]) * step(0.36, 0.44, P[:, 1]) * (1 - up) * 0.8
        rest = 1 - up - fr
        return {"chest": up, "belly": fr, "hips": rest * (1 - t), "legL": rest * t * l, "legR": rest * t * (1 - l)}

    out.append(sculpt("coat", plain, 0.0078, 2600, brush.cloth(COAT, coat, dark=0x5A2410, light=0xE08A48, r=0.88, extra=mark), fine=coat, weigh=follow))

    def lay(pts, off):
        P = bezier(pts, 26)
        for _ in range(8):
            P = P - body.grad(P) * (body.f(P) - off)[:, None]
        return P

    lapel = lay([(0.12, 0.8, -0.07), (0.115, 0.765, 0.06), (0.09, 0.66, 0.18), (0.128, 0.5, 0.26), (0.126, 0.33, 0.24)], 0.003)
    lap = sweep("lapel", lapel, lambda t: (0.022, 0.008), brush.cord(TRIM, 3, 0.8), follow, n=26, ring=8, up=tuple(body.grad(lapel)[13]), power=3)
    out += [lap] + mirrored([lap])
    nape = ring(0.128, 0.02, 0.1).squash(1, 1.5, 1).at(0, 0.79, -0.03, r=(-20, 0, 0)).cut(half((0, 0, -1), 0.03), 0.01)
    out.append(sculpt("nape", nape, 0.0075, 420, brush.cloth(TRIM, nape), bone="chest"))
    return out


def limbs():
    # Same sleeves, sandals and hands as everyone else, in the watch's colours.
    ninja.INDIGO, ninja.TRIM, ninja.DEEP, ninja.WRAP, ninja.SKIN = COAT, TRIM, PANT, 0x2D3346, SKIN
    a = [p for p in ninja.arm_parts() if p.name in ("sleeve", "hand")]
    hand = a[1]
    hand.paint = brush.skin(SKIN, 0xE8705C, [], hand.shape, 0.55)
    fore = limb(ninja.E + arm * 0.02, ninja.W + arm * 0.012, 0.066, 0.052).on("foreL")

    def hairy(P, N, base=brush.skin(SKIN, 0xE8705C, [], None, 0.55)):
        c, r, m = base(P, N)
        return mixc(c, rgb(0x6A4030), 0.35 * step(0.62, 0.75, noise(P * V(1, 0.35, 1), 120, 5))), r, m

    a.append(sculpt("fore", fore, 0.0085, 420, hairy, bone="foreL"))
    shift(a, AD)
    l = [p for p in ninja.leg_parts() if p.name != "tie"]
    for p in l:
        if p.name == "tabi":
            p.paint = brush.skin(SKIN, 0xE8705C, [], p.shape, 0.6)
    shift(l, LD)
    return a + mirrored(a) + l + mirrored(l)


if __name__ == "__main__":
    import sys

    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    figure("guard", head_parts() + body_parts() + limbs(), BONES, size, out=sys.argv[2] if len(sys.argv) > 2 else "public/stage", sizes=(size, size, size // 2))
