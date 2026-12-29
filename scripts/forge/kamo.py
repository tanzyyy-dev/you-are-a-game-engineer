"""The master of the house, as Wild Computing has him: a mallard as tall as a door, behind the same
demon's mask, on the same bones. His voice and his sword have not changed either.

  ~/.cache/game-forge/bl/bin/python scripts/forge/kamo.py [size] [outdir]
"""

import sys

import numpy as np

import brush
import kit
import oni
import sdf
from fowl import BILL, FOOT, WHITE, carve, drake_coat, drake_head, horn, quill, round_body, scales
from kit import bezier, figure, mixc, rgb, sculpt, sweep
from ninja import mirrored
from oni import BONES
from sdf import F, V, ball, box, fbm, half, limb, noise, norm, slab, step, tube

S, E, W = (V(*BONES[b][1]) for b in ("armL", "foreL", "handL"))
ARM = norm(W - S)
LAY = round_body(0, 0, 0.105, 22)


def trunk():
    """A pear, and proud of it."""
    s = ball(0.5, 0.43, 0.49).at(0, 0.94, -0.05, r=(-8, 0, 0)).on("hips")
    s = s.join(ball(0.45, 0.36, 0.43).at(0, 1.27, 0.03).on("chest"), 0.2)
    s = s.join(limb((0, 1.45, 0.02), (0, 1.74, 0.04), 0.27, 0.235).on("neck"), 0.12)
    tail = limb((0, 0.98, -0.36), (0, 1.27, -0.84), 0.22, 0.05).on("hips")
    return s.join(tail, 0.16)


def head_shape():
    s = ball(0.405, 0.4, 0.37).at(0, 1.99, -0.1)
    return s.join(ball(0.285, 0.17, 0.26).at(0, 1.765, 0.0), 0.16)


def body_parts():
    B = trunk()
    fine = B.push(carve(LAY, 0.014), 0.03)
    ring_y = lambda P: P[:, 1] - 0.12 * P[:, 2]
    collar = lambda P: step(1.485, 1.505, ring_y(P)) * step(1.72, 1.7, ring_y(P))
    edge = lambda P: 0.045 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 11)
    breast = lambda P: step(1.05, 1.16, P[:, 1] + 0.42 * P[:, 2] - 0.06 * np.abs(P[:, 0]) + edge(P) * 0.6) * step(-0.24, -0.06, P[:, 2] + 0.15 * (P[:, 1] - 1.2))
    rump = lambda P: step(-0.4, -0.47, P[:, 2] + 0.02 * np.sin(P[:, 0] * 40)) * step(-0.72, -0.64, P[:, 2])
    coat = drake_coat(LAY, fine, collar, breast, rump)

    def dressed(P, N):
        c, r, m = coat(P, N)
        return mixc(c, rgb(WHITE), step(-0.64, -0.7, P[:, 2])), r, m

    out = [sculpt("trunk", B, 0.021, 5200, dressed, soft=0.12, fine=fine, hide=[head_shape().grow(-0.05)])]
    # The curls that only the gentleman wears.
    for x, k in ((0.05, 1.0), (-0.05, 1.0), (0.0, 1.25)):
        c = [(x, 1.17, -0.6), (x * 1.3, 1.33, -0.7), (x * 1.5, 1.42 + 0.04 * k, -0.62), (x * 1.4, 1.36 + 0.03 * k, -0.52), (x * 1.3, 1.29, -0.55)]
        out.append(sweep("curl", c, lambda t: (0.042 * (1 - t) ** 0.6 + 0.004, 0.016 * (1 - t) + 0.004), brush.lacquer(0x15131B, None, 0.34), "hips", n=16, ring=8, up=(1, 0, 0)))
    # A champion's rope round the middle, with folded paper.
    a = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    P = np.stack([np.sin(a) * 0.9, 1.03 + 0.035 * np.cos(a), np.cos(a) * 0.9], 1).astype(F)
    for _ in range(60):
        g = B.grad(P)
        g[:, 1] = 0
        P -= norm(g) * (B.f(P) - 0.028)[:, None] * 0.8
    turn = lambda Q: np.arctan2(Q[:, 0], Q[:, 2]) * 34 + (Q[:, 1] - 1.03) * 40
    rope = tube(P, 0.056, True).push(lambda Q: 0.012 * np.sin(turn(Q)), 0.02)
    strand = lambda Q, N, col, r, m: (col * (0.86 + 0.2 * np.sin(turn(Q) * 5))[:, None], r, m)
    out.append(sculpt("rope", rope, 0.0145, 2600, brush.cloth(0xE4D3A4, rope, dark=0x7A5A2C, light=0xFFF4D4, r=0.95, extra=strand), bone="hips", hide=[B.grow(-0.012)]))
    white = lambda Q, N: (np.broadcast_to(rgb(0xF7F3E8), Q.shape) * (0.92 + 0.08 * noise(Q, 20))[:, None], np.full(len(Q), 0.85, F), np.zeros(len(Q), F))
    for t in (-0.66, 0.0, 0.66):
        i = int(round((t % (2 * np.pi)) / (2 * np.pi) * 56)) % 56
        o = norm(P[i] * V(1, 0, 1))
        side = norm(np.cross(V(0, 1, 0), o))
        p = P[i] + o * 0.062 + V(0, -0.03, 0)
        for k in range(4):
            q = p + V(0, -0.066, 0) + side * (0.046 if k % 2 == 0 else -0.046) + o * 0.004 * k
            out.append(sweep("shide", [p, q], lambda t: (0.046, 0.0045), white, "hips", n=3, ring=6, up=tuple(o), power=5))
            p = q
    # Thighs in the same grey.
    th = ball(0.2, 0.21, 0.2).at(0.2, 0.66, 0.01).on("legL")
    tf = th.push(carve(LAY, 0.012), 0.02)
    plain = drake_coat(LAY, tf, lambda P: 0 * P[:, 0], lambda P: 0 * P[:, 0], lambda P: 0 * P[:, 0])
    out += (t := [sculpt("thigh", th, 0.018, 700, plain, bone="legL", fine=tf, hide=[B.grow(-0.02)])]) + mirrored(t)
    return out


def legs():
    K, A = V(*BONES["shinL"][1]), V(*BONES["footL"][1])
    skin = horn(FOOT, 3)
    leg = limb(K + V(0, 0.08, 0), K + V(0, -0.02, 0), 0.075, 0.066).on("legL").join(limb(K + V(0, -0.02, 0), A, 0.064, 0.058).on("shinL"), 0.02)
    leg = leg.join(ball(0.075, 0.065, 0.075).at(*(A + V(0, -0.03, 0.01))).on("footL"), 0.05)
    wr = leg.push(lambda P: 0.0045 * np.sin(P[:, 1] * 150 + 1.5 * np.sin(np.arctan2(P[:, 0] - A[0], P[:, 2]) * 2)), 0.01)
    # Three toes and what is stretched between them.
    toes = [(-0.13, 0.36), (0.0, 0.47), (0.17, 0.36)]
    c = V(A[0], 0.035, -0.03)
    edge = [(-0.05, -0.09), (0.05, -0.09), (0.09, 0.0)] + [(0.17, 0.36), (0.085, 0.36), (0.0, 0.47), (-0.075, 0.36), (-0.13, 0.36), (-0.08, 0.0)]
    pad = slab(edge, 0.03, 0.013).at(c[0] + 0.012, c[1], c[2], r=(90, 0, 0))
    pad = sdf.Shape(lambda P, f=pad.f: f(P * V(1, 1, 1)), pad.lo, pad.hi)
    foot = pad
    for x, z in toes:
        foot = foot.join(limb(c + V(0.012, 0.022, 0.02), c + V(x + 0.012, 0.006, z - 0.02), 0.036, 0.026), 0.03)
    foot = foot.cut(half((0, 1, 0), 0.012), 0.008)
    bend = lambda P: {"footL": 1 - step(0.1, 0.24, P[:, 2]), "toeL": step(0.1, 0.24, P[:, 2])}
    p = [sculpt("shank", leg, 0.0125, 620, skin, soft=0.04, fine=wr), sculpt("web", foot, 0.0105, 1300, skin, weigh=bend)]
    return p + mirrored(p)


def wings():
    """Arms, as far as the bones are concerned."""
    out = []
    lay = lambda P: (np.arctan2(P[:, 2], (P - S) @ norm(V(-ARM[1], ARM[0], 0))) / (2 * np.pi) * 9, 9 - (P - S) @ ARM / 0.085)
    arm = limb(S + V(-0.03, 0.0, 0), E, 0.17, 0.125).on("armL").join(limb(E, W, 0.125, 0.092).on("foreL"), 0.05).join(ball(0.098, 0.1, 0.085).at(*(W + ARM * 0.02)).on("handL"), 0.05)
    fine = arm.push(carve(lay, 0.01), 0.02)

    def paint(P, N):
        u, v = lay(P)
        t = scales(u, v)
        c = np.broadcast_to(rgb(0x9B8F80), P.shape) * (0.85 + 0.3 * fbm(P, 9, 4))[:, None]
        c = c * (1 - 0.2 * step(0.5, 1.4, t))[:, None]
        c = mixc(c, rgb(0xD9CFBE), step(0.17, 0.05, t) * 0.55)
        return np.clip(c, 0, 1), np.full(len(P), 0.8, F), np.zeros(len(P), F)

    out.append(sculpt("wing", arm, 0.0145, 2000, paint, soft=0.05, fine=fine, hide=[trunk().grow(-0.03)]))
    # Feathers for fingers. They close round a hilt as well as anything.
    tips = {}
    for a, b in (("fa", "fb"), ("ga", "gb")):
        p, q = V(*BONES[a + "L"][1]), V(*BONES[b + "L"][1])
        tips[a] = (p, q, q + norm(q - p) * 0.2)
    digit = None
    for (a, (p, q, r)), dz in zip(tips.items(), (0.0, 0.0)):
        d = limb(W + (p - W) * 0.35, p, 0.06, 0.056).on("handL").join(limb(p, q, 0.055, 0.052).on(a + "L"), 0.02).join(limb(q, r, 0.052, 0.022).on(a[0] + "bL"), 0.02)
        digit = d if digit is None else digit.join(d, 0.012)
    p = V(*BONES["thL"][1])
    digit = digit.join(limb(p, p + norm(V(0.45, -0.55, 0.5)) * 0.15, 0.05, 0.026).on("thL"), 0.03)
    tip = lambda P, N: (mixc(np.broadcast_to(rgb(0x82776A), P.shape), rgb(0x4A413A), step(0.12, 0.3, (P - W) @ ARM)) * (0.9 + 0.12 * np.sin((P @ norm(V(0.1, 0.2, 1))) * 260))[:, None], np.full(len(P), 0.8, F), np.zeros(len(P), F))
    out.append(sculpt("digits", digit, 0.0095, 1500, tip, soft=0.02, hide=[arm.grow(-0.02)]))
    # And the ones that make it a wing.
    back = norm(np.cross(V(0, 0, 1), ARM))

    def plume(root, dir_, long, wide, bone, kind, lift=0.0):
        d = norm(dir_)
        c = [root, root + d * long * 0.5 + back * (0.03 + lift), root + d * long + back * lift * 0.5]
        path, col = bezier(c, 60), quill(kind)
        n = back

        def paint(P, N):
            t = np.clip(((P - root) @ d) / long, 0, 1)
            mid = path[np.clip((t * 59).astype(int), 0, 59)]
            side = norm(np.cross(n, d))
            x = ((P - mid) @ side) / wide
            k = 1 - 0.5 * step(0.07, 0.02, np.abs(x))
            barbs = 0.93 + 0.07 * np.sin((np.abs(x) * 0.8 + t * 3.2) * 60)
            return np.clip(col(t, x) * (k * barbs)[:, None], 0, 1), np.full(len(P), 0.62, F), np.zeros(len(P), F)

        return sweep("plume", c, lambda t: (wide * (0.55 + 0.45 * np.sin(np.pi * min(1, 0.15 + t * 0.62))) * np.sqrt(max(1 - max(0, (t - 0.78) / 0.22) ** 2, 0.004)), 0.012 * (1 - 0.6 * t) + 0.002), paint, bone, n=10, ring=8, up=tuple(n), power=2.4)

    rear = V(0, 0, -1)
    for i in range(6):
        k = i / 5
        out.append(plume(E + (W - E) * (0.05 + 0.9 * k) + rear * 0.05, rear + ARM * (0.25 + 0.35 * k), 0.4 + 0.05 * k, 0.062, "foreL", "mirror", 0.01 * (i % 2)))
    for i in range(4):
        k = i / 3
        out.append(plume(W + ARM * (0.02 + 0.045 * i) + rear * 0.03, rear + ARM * (0.75 + 0.75 * k), 0.46 + 0.05 * k, 0.05, "handL", "long", 0.012 * (i % 2)))
    for i in range(4):
        k = i / 3
        out.append(plume(S + (E - S) * (0.3 + 0.66 * k) + rear * 0.08, rear * 0.8 + ARM * 0.35, 0.3 + 0.03 * k, 0.07, "armL", "plain", 0.012 * (i % 2) + 0.01))
    return out + mirrored(out)


def masked():
    """The mask as it always was, tied on; a bill comes out where the shouting used to."""
    H = head_shape()
    fine = H.push(lambda P: 0.004 * (fbm(P * V(1, 0.3, 1), 24, 2) - 0.5), 0.01)
    out = [sculpt("head", H, 0.0165, 2600, drake_head(), bone="head", fine=fine)]
    # Sat well forward, so that everybody can see it is a mask.
    for p in oni.grown(oni.mask_parts(), np.eye(3, dtype=F), V(0, 0.005, 0.035)):
        if p.name.startswith(("teeth", "tusk")):
            continue
        gone = H.near(p.P) < -0.05
        if p.twin is None and p.name == "mask":
            p.T = p.T[~gone[p.T].all(1)]
            used = np.zeros(len(p.P), bool)
            used[p.T.ravel()] = True
            new = np.cumsum(used) - 1
            p.P, p.N, p.T, p.W = p.P[used], p.N[used], new[p.T].astype(np.int32), {b: a[used] for b, a in p.W.items()}
        out.append(p)
    up = ball(0.155, 0.055, 0.3).at(0, 1.772, 0.56, r=(5, 0, 0)).join(ball(0.205, 0.042, 0.2).at(0, 1.748, 0.79, r=(-5, 0, 0)), 0.09)
    up = up.join(limb((0, 1.815, 0.42), (0, 1.778, 0.7), 0.05, 0.03), 0.07).cut(ball(0.017, 0.03, 0.04).at(0.055, 1.828, 0.6).mirror(), 0.012)
    nail = lambda P: step(0.925, 0.95, P[:, 2]) * step(0.05, 0.035, np.abs(P[:, 0]))
    gold = horn(BILL, 3)

    def beak(P, N):
        c, r, m = gold(P, N)
        return mixc(c, rgb(0x6B4A12), nail(P) * 0.75), r, m

    lo = ball(0.138, 0.034, 0.28).at(0, 1.702, 0.54).join(ball(0.178, 0.028, 0.17).at(0, 1.692, 0.75), 0.07)
    red = lambda P, N: (np.clip(mixc(gold(P, N)[0], rgb(0xC24A3A), step(0.2, 0.7, N[:, 1]) * 0.8), 0, 1), np.full(len(P), 0.36, F), np.zeros(len(P), F))
    out += [sculpt("bill", up, 0.0105, 1200, beak, bone="head", dens=1.3), sculpt("chin", lo, 0.0105, 800, red, bone="jaw", dens=1.2)]
    # Red cord, from the ears of the mask to a bow behind.
    for y0, y1 in ((2.02, 2.06), (1.86, 1.9)):
        a = np.linspace(0.62, np.pi, 14)
        P = np.stack([np.sin(a) * 0.6, y0 + (y1 - y0) * (a - 0.62) / 2.5, np.cos(a) * 0.6], 1).astype(F)
        for _ in range(40):
            P -= norm(H.grad(P) * V(1, 0, 1)) * (H.f(P) - 0.012)[:, None]
        c = [sweep("cord", P, lambda t: (0.017, 0.017), brush.cord(0xC22A2E, 60, 0.7), "head", n=26, ring=8)]
        out += c + mirrored(c)
    z = -0.485
    bow = [sweep("bow", [(0.0, 1.98, z), (0.12, 2.08, z - 0.03), (0.2, 2.0, z - 0.02), (0.11, 1.95, z - 0.02), (0.0, 1.98, z)], lambda t: (0.02, 0.013), brush.cord(0xC22A2E, 60, 0.7), "head", n=22, ring=8, up=(0, 0, 1)),
           sweep("end", [(0.01, 1.97, z - 0.01), (0.06, 1.84, z - 0.035), (0.075, 1.69, z - 0.015)], lambda t: (0.02, 0.012), brush.cord(0xC22A2E, 60, 0.7), "head", n=12, ring=8, up=(0, 0, 1))]
    return out + bow + mirrored(bow)


def build():
    shields = [p for p in oni.shields()]
    return masked() + body_parts() + legs() + wings() + shields


if __name__ == "__main__":
    size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
    figure("kamo", build(), BONES, size, out=sys.argv[2] if len(sys.argv) > 2 else "public/stage", reach=0.5)
