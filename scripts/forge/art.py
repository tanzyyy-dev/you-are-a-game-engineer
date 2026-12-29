"""Painted things: sliding-door murals, hanging scrolls, crests. One 2048 atlas."""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from kit import log, save_webp
from textures import hiss, normals

S = 2048
r = np.random.default_rng(5)
MIN = "/System/Library/Fonts/ヒラギノ明朝 ProN.ttc"
FONTS = "/System/Library/Fonts/"


def leafbase(w, h, a=(222, 170, 72), b=(178, 122, 44)):
    n = hiss(512, 0.25, 0.25, 2.2, 3)
    im = Image.fromarray(np.uint8(np.clip(np.stack([a[i] + (b[i] - a[i]) * np.clip(0.45 + 0.22 * n, 0, 1) for i in range(3)], -1), 0, 255)))
    im = im.resize((w, h), Image.BICUBIC)
    d = ImageDraw.Draw(im, "RGBA")
    k = h // 7
    for x in range(0, w, k):
        for y in range(0, h, k):
            t = int(r.integers(-16, 16))
            d.rectangle([x, y, x + k, y + k], fill=(255, 220, 140, max(t, 0)) if t > 0 else (90, 50, 10, -t))
            d.line([x, y, x + k, y], fill=(255, 230, 160, 60), width=2)
            d.line([x, y, x, y + k], fill=(255, 230, 160, 60), width=2)
    return im


def cloudband(d, pts, rad, fill, edge=None):
    """Rimpa cloud: a row of round lobes."""
    for grow, c in ((6, edge), (0, fill)):
        if c is None:
            continue
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(2, int(np.hypot(x1 - x0, y1 - y0) / (rad * 0.5)))
            for i in range(n + 1):
                t = i / n
                q = rad * (0.8 + 0.35 * np.sin(i * 1.7 + x0)) + grow
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                d.ellipse([x - q * 1.5, y - q * 0.72, x + q * 1.5, y + q * 0.72], fill=c)


def brush(d, pts, w0, w1, fill, jitter=0.0):
    pts = np.asarray(pts, float)
    u = np.linspace(0, len(pts) - 1.001, len(pts) * 26)
    i = u.astype(int)
    t = (u - i)[:, None]
    e = np.concatenate([[2 * pts[0] - pts[1]], pts, [2 * pts[-1] - pts[-2]]])
    a, b, c, f = e[i], e[i + 1], e[i + 2], e[np.minimum(i + 3, len(e) - 1)]
    q = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - f) * t**2 + (3 * b - a - 3 * c + f) * t**3)
    for k, (x, y) in enumerate(q):
        s = w0 + (w1 - w0) * k / len(q)
        s *= 1 + jitter * np.sin(k * 0.9)
        d.ellipse([x - s, y - s, x + s, y + s], fill=fill)


def pine(w, h, flip=False):
    im = leafbase(w, h)
    d = ImageDraw.Draw(im, "RGBA")
    X = lambda x: (1 - x if flip else x) * w
    # Water and rocks at the foot.
    for k in range(7):
        y = h * (0.86 + 0.022 * k)
        p = [(X(t), y + np.sin(t * 9 + k) * h * 0.008) for t in np.linspace(0, 1, 40)]
        d.line(p, fill=(34, 74, 112, 210), width=max(3, h // 150))
    d.rectangle([0, h * 0.995, w, h], fill=(26, 56, 92, 255))
    for x, s in ((0.12, 0.11), (0.24, 0.07), (0.86, 0.09)):
        q = [(X(x + s * np.cos(a) * (1 + 0.2 * np.sin(3 * a))), h * 0.93 - h * s * 1.4 * max(np.sin(a), -0.15)) for a in np.linspace(-0.2, np.pi + 0.2, 16)]
        d.polygon(q, fill=(52, 58, 66, 255), outline=(20, 20, 26, 255))
        d.line(q[4:9], fill=(120, 128, 130, 200), width=5)
    trunk = [(X(0.1), h * 0.98), (X(0.17), h * 0.78), (X(0.12), h * 0.6), (X(0.26), h * 0.46), (X(0.42), h * 0.42), (X(0.6), h * 0.3), (X(0.82), h * 0.27)]
    brush(d, trunk, h * 0.05, h * 0.014, (36, 24, 22, 255), 0.05)
    brush(d, [(a - h * 0.012, b - h * 0.006) for a, b in trunk], h * 0.026, h * 0.005, (112, 74, 52, 255), 0.12)
    for br in ([(0.25, 0.47), (0.36, 0.6), (0.52, 0.63)], [(0.2, 0.5), (0.1, 0.34), (0.2, 0.22)], [(0.5, 0.36), (0.6, 0.5), (0.78, 0.52)]):
        brush(d, [(X(a), h * b) for a, b in br], h * 0.02, h * 0.007, (36, 24, 22, 255), 0.05)
    pads = [(0.2, 0.2, 1.1), (0.08, 0.31, 0.85), (0.34, 0.33, 0.8), (0.5, 0.6, 1.0), (0.66, 0.24, 1.0), (0.84, 0.22, 1.05), (0.78, 0.5, 0.95), (0.4, 0.18, 0.7), (0.95, 0.36, 0.7), (0.3, 0.66, 0.6)]
    for x, y, s in pads:
        cx, cy = X(x), h * y
        rx, ry = h * 0.125 * s, h * 0.05 * s
        for gx, gy, gs, c in ((0, 0.16, 1.05, (14, 34, 26, 255)), (0, 0, 1, (34, 78, 48, 255)), (0, -0.2, 0.72, (72, 122, 62, 255))):
            for k in range(7):
                a = k / 6 * 2 - 1
                ex, ey, er = cx + a * rx * 0.8 * gs, cy + gy * ry + abs(a) ** 2 * ry * 0.5, ry * gs * (1.05 - 0.4 * abs(a))
                d.ellipse([ex - er * 1.4, ey - er * 0.82, ex + er * 1.4, ey + er * 0.82], fill=c)
        for k in range(26):
            a = r.random() * np.pi
            ex, ey = cx + (r.random() - 0.5) * rx * 1.7, cy + (r.random() - 0.65) * ry * 1.1
            d.line([ex, ey, ex + np.cos(a) * h * 0.012, ey - np.sin(a) * h * 0.012], fill=(150, 186, 96, 150), width=2)
    for pts, q in (([(-0.05, 0.12), (0.2, 0.1), (0.4, 0.06)], 0.045), ([(0.55, 0.1), (0.8, 0.08), (1.05, 0.12)], 0.05), ([(0.45, 0.76), (0.7, 0.74), (1.05, 0.78)], 0.045)):
        cloudband(d, [(X(a), h * b) for a, b in pts], h * q, (232, 184, 88, 255), (166, 108, 36, 255))
    return im


def crane(d, x, y, s, flip=1):
    p = lambda a, b: (x + a * s * flip, y + b * s)
    d.polygon([p(-0.1, 0), p(-0.9, -0.5), p(-1.5, -0.42), p(-0.95, -0.1), p(-0.3, 0.18)], fill=(250, 248, 240, 255), outline=(40, 40, 52, 255))
    d.polygon([p(-0.95, -0.52), p(-1.55, -0.45), p(-1.1, -0.16)], fill=(26, 26, 36, 255))
    d.polygon([p(0.1, 0), p(0.55, -0.75), p(1.05, -1.0), p(0.85, -0.4), p(0.35, 0.18)], fill=(250, 248, 240, 255), outline=(40, 40, 52, 255))
    d.polygon([p(0.62, -0.78), p(1.1, -1.05), p(0.9, -0.45)], fill=(26, 26, 36, 255))
    d.ellipse([*p(-0.42 if flip > 0 else 0.42, -0.02), *p(0.42 if flip > 0 else -0.42, 0.3)], fill=(252, 250, 244, 255), outline=(40, 40, 52, 255))
    brush(d, [p(0.35, 0.1), p(0.7, 0.0), p(0.95, 0.08), p(1.2, 0.02)], s * 0.06, s * 0.035, (250, 248, 240, 255))
    d.ellipse([*p(1.12 if flip > 0 else 1.28, -0.05), *p(1.28 if flip > 0 else 1.12, 0.05)], fill=(206, 40, 44, 255))
    d.line([p(1.24, 0.02), p(1.5, 0.06)], fill=(60, 56, 52, 255), width=max(2, int(s * 0.035)))


def cranes(w, h):
    im = leafbase(w, h, (214, 176, 96), (170, 124, 54))
    d = ImageDraw.Draw(im, "RGBA")
    d.ellipse([w * 0.6, h * 0.08, w * 0.6 + h * 0.4, h * 0.48], fill=(196, 58, 44, 255))
    for row in range(7):
        y0 = h * (0.7 + 0.05 * row)
        q = h * 0.085
        for i in range(-1, int(w / q / 1.0) + 2):
            cx = i * q * 1.0 + (row % 2) * q * 0.5
            for k, c in enumerate(((30, 66, 108), (214, 224, 224), (44, 92, 138), (214, 224, 224), (30, 66, 108))):
                e = q * 0.56 * (1 - k * 0.19)
                d.ellipse([cx - e, y0 - e, cx + e, y0 + e], fill=(*c, 255))
    for x, y, s, f in ((0.3, 0.32, 0.13, 1), (0.52, 0.5, 0.1, 1), (0.14, 0.56, 0.08, 1)):
        crane(d, w * x, h * y, h * s, f)
    for pts, q in (([(-0.05, 0.1), (0.2, 0.08), (0.42, 0.12)], 0.05), ([(0.75, 0.62), (0.9, 0.6), (1.05, 0.64)], 0.045)):
        cloudband(d, [(w * a, h * b) for a, b in pts], h * q, (236, 196, 110, 255), (150, 104, 40, 255))
    return im


def paper(w, h, tone=(236, 226, 204)):
    n = hiss(512, 0.2, 0.2, 2.0, 9)
    a = np.stack([tone[i] * (1 - 0.06 * np.clip(0.5 + 0.4 * n, 0, 1.6)) for i in range(3)], -1)
    return Image.fromarray(np.uint8(np.clip(a, 0, 255))).resize((w, h), Image.BICUBIC)


def glyph(ch, size, font="ヒラギノ角ゴシック W8.ttc"):
    for f in ("/System/Library/Fonts/Supplemental/", FONTS):
        try:
            return ImageFont.truetype(f + font, size)
        except OSError:
            pass
    return ImageFont.truetype(MIN, size)


def inked(ch, w, h, size, colour=(22, 18, 20)):
    """A single brushed character with dry edges."""
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    f = ImageFont.truetype(MIN, size, index=2)
    b = d.textbbox((0, 0), ch, font=f)
    d.text(((w - b[2] - b[0]) / 2, (h - b[3] - b[1]) / 2), ch, font=f, fill=255, stroke_width=size // 60, stroke_fill=255)
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(size / 90)), float) / 255
    n1 = np.asarray(Image.fromarray(hiss(512, 0.3, 0.006, seed=14)).resize((w, h)), float)
    n2 = np.asarray(Image.fromarray(hiss(512, 0.02, 0.02, seed=15)).resize((w, h)), float)
    k = np.clip((a + 0.07 * n1 + 0.05 * n2 - 0.42) * 7, 0, 1) * (0.86 + 0.1 * n1)
    return np.clip(k, 0, 1), colour


def scroll(ch, w, h, silk=(74, 40, 56)):
    im = Image.fromarray(np.uint8(np.full((h, w, 3), silk, float) * (1 + 0.08 * np.asarray(Image.fromarray(hiss(512, 0.01, 0.01, seed=8)).resize((w, h)))[..., None]).clip(0, 1.4)))
    d = ImageDraw.Draw(im, "RGBA")
    for x in range(0, w, 26):
        for y in range(0, h, 26):
            d.ellipse([x + 8, y + 8, x + 16, y + 16], outline=(196, 150, 80, 110))
    m = int(w * 0.11)
    t, b = int(h * 0.15), int(h * 0.9)
    d.rectangle([m - 8, t - 8, w - m + 8, b + 8], fill=(206, 164, 84, 255))
    p = paper(w - 2 * m, b - t)
    k, c = inked(ch, w - 2 * m, b - t, int((w - 2 * m) * (0.86 if len(ch) == 1 else 0.86 / len(ch) * 2)))
    a = np.asarray(p, float) * (1 - k[..., None]) + np.array(c) * k[..., None]
    q = Image.fromarray(np.uint8(a))
    e = ImageDraw.Draw(q, "RGBA")
    s = (w - 2 * m) // 7
    e.rectangle([w - 2 * m - s * 1.6, b - t - s * 1.7, w - 2 * m - s * 0.6, b - t - s * 0.7], fill=(186, 40, 36, 235))
    e.ellipse([w - 2 * m - s * 1.4, b - t - s * 1.5, w - 2 * m - s * 0.8, b - t - s * 0.9], outline=(240, 220, 196, 255), width=max(2, s // 12))
    im.paste(q, (m, t))
    return im


def inkmount(w, h):
    """Ink-wash mountains with a pale moon, for the quieter doors."""
    base = np.asarray(paper(w, h, (214, 206, 186)), float)
    x = np.linspace(0, 1, w)
    y = np.linspace(0, 1, h)[:, None]
    for k, (lvl, amp, dark, f) in enumerate(((0.42, 0.16, 0.22, 3), (0.56, 0.2, 0.4, 4), (0.74, 0.15, 0.68, 6))):
        rid = lvl - amp * np.abs(np.sin(x * np.pi * f + k * 1.3)) ** 0.8 * (0.6 + 0.4 * np.sin(x * 23 + k)) - 0.02 * np.sin(x * 90 + k)
        a = np.clip((y - rid) * 90, 0, 1) * np.exp(-np.clip(y - rid, 0, 1) * 5.5) * dark
        base = base * (1 - a[..., None]) + np.array([30, 34, 46]) * a[..., None]
    im = Image.fromarray(np.uint8(np.clip(base, 0, 255)))
    d = ImageDraw.Draw(im, "RGBA")
    q = h * 0.09
    d.ellipse([w * 0.72 - q, h * 0.17 - q, w * 0.72 + q, h * 0.17 + q], fill=(246, 240, 222, 255), outline=(150, 146, 138, 160), width=3)
    for i in range(5):
        a, b = w * (0.2 + 0.045 * i), h * (0.2 + 0.02 * abs(i - 2))
        d.arc([a, b, a + 26, b + 18], 200, 340, fill=(40, 40, 50, 220), width=4)
        d.arc([a + 24, b, a + 50, b + 18], 200, 340, fill=(40, 40, 50, 220), width=4)
    return im


def crest(n, fg=(224, 172, 74), bg=(36, 24, 30)):
    """House crest: a cogwheel cradling a crescent moon."""
    im = Image.new("RGB", (n, n), bg)
    d = ImageDraw.Draw(im)
    c = n / 2
    q = []
    for k in range(12):
        for t, rr in ((-0.42, 0.385), (-0.27, 0.46), (0.27, 0.46), (0.42, 0.385)):
            a = (k + t) / 12 * 2 * np.pi
            q.append((c + np.cos(a) * n * rr, c + np.sin(a) * n * rr))
    d.polygon(q, fill=fg)
    e = lambda x, y, rad, f: d.ellipse([c + x * n - rad * n, c + y * n - rad * n, c + x * n + rad * n, c + y * n + rad * n], fill=f)
    e(0, 0, 0.32, bg)
    e(0, 0.02, 0.235, fg)
    e(0, -0.075, 0.205, bg)
    e(0, -0.09, 0.062, fg)
    return im


def ofuda(w, h):
    im = paper(w, h, (232, 214, 170))
    d = ImageDraw.Draw(im, "RGBA")
    d.rectangle([w * 0.08, h * 0.04, w * 0.92, h * 0.96], outline=(170, 40, 34, 255), width=max(2, w // 40))
    f = ImageFont.truetype(MIN, int(w * 0.46), index=2)
    for i, ch in enumerate("立入禁止"):
        d.text((w * 0.27, h * (0.09 + 0.215 * i)), ch, font=f, fill=(150, 26, 26, 245), stroke_width=2, stroke_fill=(150, 26, 26, 245))
    return im


# name -> (x, y, w, h) in atlas pixels
SLOTS = {
    "pine": (0, 0, 1024, 1024),
    "cranes": (1024, 0, 1024, 1024),
    "ink": (0, 1024, 1024, 640),
    "shinobi": (1024, 1024, 300, 860),
    "tora": (1324, 1024, 300, 860),
    "crest": (1624, 1024, 400, 400),
    "ofuda": (1624, 1424, 150, 330),
    "crest2": (0, 1664, 384, 384),
}


def uvbox(name, pad=3):
    x, y, w, h = SLOTS[name]
    return ((x + pad) / S, (y + h - pad) / S, (x + w - pad) / S, (y + pad) / S)


if __name__ == "__main__":
    A = Image.new("RGB", (S, S), (120, 90, 60))
    make = {
        "pine": lambda w, h: pine(w, h),
        "cranes": cranes,
        "ink": inkmount,
        "shinobi": lambda w, h: scroll("忍", w, h),
        "tora": lambda w, h: scroll("静", w, h, (44, 58, 72)),
        "crest": lambda w, h: crest(w),
        "ofuda": ofuda,
        "crest2": lambda w, h: crest(w, (200, 40, 44), (238, 228, 208)),
    }
    for n, (x, y, w, h) in SLOTS.items():
        A.paste(make[n](w, h), (x, y))
    a = np.asarray(A, np.float32) / 255
    save_webp("public/stage/tex/art_c.webp", a, 90)
