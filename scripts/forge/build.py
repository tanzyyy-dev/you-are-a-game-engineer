"""Architecture kit: bevelled timber, sculpted ornaments, and light baked by Cycles.

A set is a list of pieces. Each piece knows its surface texture mapping and a second,
unique mapping for the lightmap. Lights are baked in groups so the game can dim, tint or
flicker them on their own."""

import json
import os
import sys

import numpy as np

import kit
import sdf
from kit import Pack, blender, charts, fill, geometry, gpu, log, rgb, save_webp, split
from sdf import F, V, norm

# texture, tile size in metres (along grain, across)
MATS = {
    "wood": ("wood", 2.0, 1.0),
    "floor": ("wood", 2.0, 1.0),
    "plaster": ("plaster", 2.0, 2.0),
    "tatami": ("tatami", 0.9, 0.9),
    "stone": ("stone", 2.0, 2.0),
    "ishi": ("ishi", 4.0, 4.0),
    "rock": ("rock", 5.0, 5.0),
    "turf": ("turf", 3.0, 3.0),
    "clay": ("clay", 1.0, 1.0),
    "iron": ("iron", 0.6, 0.6),
    "leaf": ("leaf", 1.0, 1.0),
    "cloth": ("cloth", 0.16, 0.16),
    "straw": ("straw", 0.5, 0.5),
    "paper": ("plaster", 0.7, 0.7),
    "lamp": ("plaster", 0.5, 0.5),
    "gold": ("iron", 0.6, 0.6),
    "lacquer": ("iron", 0.6, 0.6),
    "art": ("art", 1.0, 1.0),
}


def lin(c):
    c = np.asarray(c, F)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


class Piece:
    def __init__(s, P, N, T, uv, lm, mat, tint, node, dens, emit, extra=None):
        s.P, s.N, s.T = np.asarray(P, F), np.asarray(N, F), np.asarray(T, np.int64)
        s.uv, s.lm = np.asarray(uv, F), lm  # lm: list of (vertex ids, metres)
        s.mat, s.tint, s.node, s.dens, s.emit = mat, np.asarray(tint, F), node, dens, emit
        s.extra = extra


class Set:
    def __init__(s, name, seed=1):
        s.name, s.p, s.r = name, [], np.random.default_rng(seed)
        s.nodes, s.lights = {}, []
        s.away = {}  # light group -> nodes taken out of the room while it is baked
        s.node = ""

    # --- pieces ---------------------------------------------------------------
    def tone(s, c, vary=0.08):
        c = rgb(c) if isinstance(c, int) else V(*c)
        k = 1 + (s.r.random() - 0.5) * 2 * vary
        return np.clip(c * k * V(1 + (s.r.random() - 0.5) * vary * 0.5, 1, 1 + (s.r.random() - 0.5) * vary * 0.5), 0, 1)

    def box(s, lo, hi, mat="wood", tint=0xFFFFFF, grain=None, bevel=0.007, faces="xXyYzZ", R=None, at=None, vary=0.08, dens=1.0, emit=None, node=None, extra=None):
        """Axis box from lo to hi. faces: which sides exist (x = -X side, X = +X side ...).
        With R/at the box is first built around its own origin, then placed."""
        lo, hi = V(*lo), V(*hi)
        lo, hi = np.minimum(lo, hi), np.maximum(lo, hi)
        size = hi - lo
        g = int(np.argmax(size)) if grain is None else "xyz".index(grain)
        b = min(bevel, float(size.min()) * 0.45)
        tex, tu, tv = MATS[mat]
        ou, ov = s.r.random(), s.r.random()
        want = {(i, sgn) for i, c in enumerate("xyz") for sgn, ch in ((0, c), (1, c.upper())) if ch in faces}
        P, N, UV, T, LM = [], [], [], [], []

        def corner(a, sa, bb, sb, c, sc, ib, ic):
            """Point on face (a, sa) near edge/corner, inset by ib/ic."""
            q = np.zeros(3, F)
            q[a] = hi[a] if sa else lo[a]
            q[bb] = hi[bb] - ib if sb else lo[bb] + ib
            q[c] = hi[c] - ic if sc else lo[c] + ic
            return q

        def map0(q, a):
            axes = [i for i in range(3) if i != a]
            if g != a:
                u, v = g, [i for i in axes if i != g][0]
            else:
                u, v = axes
            return (q[u] / tu + ou, q[v] / tv + ov + 0.37 * a)

        for a in range(3):
            bb, c = (a + 1) % 3, (a + 2) % 3
            for sa in (0, 1):
                if (a, sa) not in want:
                    continue
                n = np.zeros(3, F)
                n[a] = 1 if sa else -1
                ids, met = [], []

                def put(q, nn, m2):
                    P.append(q)
                    N.append(nn)
                    UV.append(map0(q, a))
                    ids.append(len(P) - 1)
                    met.append(m2)
                    return len(P) - 1

                m = lambda q: (q[bb] - lo[bb], q[c] - lo[c])
                f = [corner(a, sa, bb, i, c, j, b, b) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))]
                k = [put(q, n, m(q)) for q in f]
                T.append((k[0], k[1], k[2]) if sa else (k[0], k[2], k[1]))
                T.append((k[0], k[2], k[3]) if sa else (k[0], k[3], k[2]))
                if b > 0:
                    # Bevel strips towards neighbours; each edge is drawn by one face only.
                    for e, (i0, i1, ax, sx) in enumerate(((0, 1, c, 0), (1, 2, bb, 1), (2, 3, c, 1), (3, 0, bb, 0))):
                        if (ax, sx) in want and (size[bb] * size[c], a) < (np.prod(size) / size[ax], ax):
                            continue
                        n2 = np.zeros(3, F)
                        n2[ax] = 1 if sx else -1
                        q0, q1 = f[i0].copy(), f[i1].copy()
                        for q in (q0, q1):
                            q[ax] = hi[ax] if sx else lo[ax]
                            q[a] = hi[a] - b if sa else lo[a] + b
                        a0, a1 = put(f[i0], n, m(f[i0])), put(f[i1], n, m(f[i1]))
                        b0, b1 = put(q0, n2, m(q0)), put(q1, n2, m(q1))
                        if sa:
                            T.extend([(a0, b0, b1), (a0, b1, a1)])
                        else:
                            T.extend([(a0, b1, b0), (a0, a1, b1)])
                LM.append((np.array(ids), np.array(met, F)))
        if not P:
            return None
        P, N = np.array(P, F), np.array(N, F)
        if R is not None or at is not None:
            R = np.eye(3, dtype=F) if R is None else (sdf.euler(*R) if len(np.shape(R)) == 1 else np.asarray(R, F))
            P = P @ R.T + (V(*at) if at is not None else 0)
            N = N @ R.T
        t = np.broadcast_to(s.tone(tint, vary), P.shape).copy()
        pc = Piece(P, N, T, UV, LM, mat, t, s.node if node is None else node, dens, emit, extra)
        s.p.append(pc)
        return pc

    def beam(s, a, b, w, h, mat="wood", tint=0xFFFFFF, up=(0, 1, 0), **k):
        """Timber from a to b, w wide and h tall."""
        a, b = V(*a), V(*b)
        d = b - a
        L = float(np.linalg.norm(d))
        y = d / L
        u = V(*up) if abs(float(V(*up) @ y)) < 0.95 else V(1, 0, 0)
        x = norm(np.cross(u, y))
        z = np.cross(x, y)  # points roughly to -up
        R = np.stack([x, y, z], 1)
        return s.box((-w / 2, 0, -h / 2), (w / 2, L, h / 2), mat, tint, grain="y", R=R, at=a, **k)

    def solid(s, part, mat="wood", tint=0xFFFFFF, vary=0.05, dens=1.0, emit=None, node=None, paint=None):
        """A sculpted, swept or turned part from kit.py."""
        vm, idx, uv = charts(part)
        P, N, T = part.P[vm], part.N[vm], idx
        a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
        area = np.linalg.norm(np.cross(b - a, c - a), axis=1).sum()
        ua, ub, uc = uv[T[:, 0]], uv[T[:, 1]], uv[T[:, 2]]
        q0, q1 = ub - ua, uc - ua
        au = np.abs(q0[:, 0] * q1[:, 1] - q0[:, 1] * q1[:, 0]).sum()
        met = uv * np.sqrt(area / max(au, 1e-9))
        # Islands of connected faces become separate charts.
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components

        e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]])
        k, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(P), len(P))), directed=False)
        order = np.argsort(lab, kind="stable")
        cuts = np.searchsorted(lab[order], np.arange(1, k))
        LM = []
        for ids in np.split(order, cuts):
            m = met[ids]
            LM.append((ids, m - m.min(0)))
        tex, tu, tv = MATS[mat]
        t = paint(P, N) if paint else np.broadcast_to(s.tone(tint, vary), P.shape).copy()
        pc = Piece(P, N, T, met / V(tu, tv) + s.r.random(2), LM, mat, t, s.node if node is None else node, dens, emit)
        s.p.append(pc)
        return pc

    def sheet(s, a, u, v, mat, tint=0xFFFFFF, nu=1, nv=1, uv=None, vary=0.0, dens=1.0, emit=None, node=None, both=False):
        """Flat panel: corner a, edge vectors u and v; faces along u x v."""
        a, u, v = V(*a), V(*u), V(*v)
        i, j = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
        i, j = i.ravel().astype(F), j.ravel().astype(F)
        P = a + i[:, None] * u + j[:, None] * v
        n = norm(np.cross(u, v))
        N = np.broadcast_to(n, P.shape)
        w = nu + 1
        T = []
        for y in range(nv):
            for x in range(nu):
                k = y * w + x
                T += [(k, k + 1, k + w + 1), (k, k + w + 1, k + w)]
        lu, lv = float(np.linalg.norm(u)), float(np.linalg.norm(v))
        tex, tu, tv = MATS[mat]
        q = np.stack([i, j], 1) * (V(lu / tu, lv / tv) if uv is None else V(uv[2] - uv[0], uv[3] - uv[1])) + (s.r.random(2) if uv is None else V(uv[0], uv[1]))
        t = np.broadcast_to(s.tone(tint, vary), P.shape).copy()
        pc = Piece(P, N, T, q, [(np.arange(len(P)), np.stack([i * lu, j * lv], 1))], mat, t, s.node if node is None else node, dens, emit)
        s.p.append(pc)
        if both:
            s.sheet(a + u, -u, v, mat, tint, nu, nv, uv, vary, dens, emit, node)
        return pc

    def pivot(s, name, at):
        s.nodes[name] = [float(x) for x in at]
        return name

    # --- light ------------------------------------------------------------------
    def light(s, group, kind, at, power, size=0.1, aim=None, colour=(1, 1, 1), angle=1.0, spot=None):
        s.lights.append((group, kind, at, power, size, aim, colour, angle, spot))

    def pack(s, size, pad=2, tpm=None):
        """Shelf-less skyline packing of every chart into one square."""
        R = []
        for i, p in enumerate(s.p):
            for j, (ids, m) in enumerate(p.lm):
                w, h = (m.max(0) - m.min(0)) * np.sqrt(p.dens)
                R.append((max(w, h), min(w, h), i, j, h > w))
        L = np.array([[r[0], r[1]] for r in R], F)
        tpm = tpm or np.sqrt(size * size * 0.9 / (L[:, 0] * L[:, 1]).sum())
        from scipy.ndimage import maximum_filter1d

        while True:
            W = np.maximum(np.ceil(L * tpm), 1).astype(int) + 2 * pad
            W = np.minimum(W, size)
            order = np.lexsort((-W[:, 0], -W[:, 1]))
            sky = np.zeros(size, int)
            pos = np.zeros((len(R), 2), int)
            ok = True
            for k in order:
                w, h = W[k]
                top = maximum_filter1d(sky, w, origin=-(w // 2) if w % 2 else -(w // 2) + 0, mode="nearest")
                # top[x] should be the max over x .. x+w-1
                top = np.lib.stride_tricks.sliding_window_view(sky, w).max(1) if w < 24 else top[: size - w + 1]
                x = int(np.argmin(top))
                y = int(sky[x : x + w].max())
                if y + h > size:
                    ok = False
                    break
                pos[k] = x, y
                sky[x : x + w] = y + h
            if ok:
                break
            tpm *= 0.965
        for k, (_, _, i, j, turn) in enumerate(R):
            p = s.p[i]
            if not hasattr(p, "uv1") or p.uv1 is None:
                p.uv1 = np.zeros((len(p.P), 2), F)
            ids, m = p.lm[j]
            m = (m - m.min(0)) * np.sqrt(p.dens) * tpm
            if turn:
                m = m[:, ::-1]
            m = np.minimum(m, W[k] - 2 * pad)
            p.uv1[ids] = (m + pos[k] + pad) / size
        log(f"lightmap {size}: {len(R)} charts at {tpm:.0f} texels/m, filled to {sky.max() / size:.2f}")
        return tpm

    def bake(s, size=1024, samples=128, groups=("moon", "lamp"), world=None, ao=0.7, out="public/stage/sets", bounces=5, quality=90, denoise=True, gain=None):
        for p in s.p:
            p.uv1 = None
        s.pack(size)
        P = np.concatenate([p.P for p in s.p])
        N = np.concatenate([p.N for p in s.p])
        U = np.concatenate([p.uv1 for p in s.p])
        off = np.cumsum([0] + [len(p.P) for p in s.p])
        T = np.concatenate([p.T + o for p, o in zip(s.p, off)])
        A = np.concatenate([lin(p.tint) * (0.6 if p.mat == "art" else 1) for p in s.p])
        log(f"{len(T)} tris, {len(P)} verts")
        maps = render_maps(s, P, N, U, T, A, off, size, samples, groups, world, ao, bounces, denoise)
        scale = {}
        for g, a in maps.items():
            hi = float(np.percentile(a, 99.7)) if g != "ao" else 1.0
            hi = max(hi, 1e-3) * (1.25 if g != "ao" else 1)
            scale[g] = round(hi, 4)
            save_webp(f"{out}/{s.name}_{g}.webp", np.sqrt(np.clip(a / hi, 0, 1)) if g != "ao" else a, quality)
        s.save(out, scale)

    def save(s, out, scale=None):
        """scale: brightness of each baked layer; None writes loose props without light maps."""
        pk = Pack()
        pk.head["scale"] = scale
        pk.head["nodes"] = s.nodes
        pk.head["spots"] = getattr(s, "spots", [])
        pk.head["lamps"] = [[*(round(float(x), 3) for x in at), round(float(pw), 1)] for g, kind, at, pw, *_ in s.lights if g == "lamp"]
        keys = {}
        for p in s.p:
            keys.setdefault((p.node, p.mat), []).append(p)
        for (node, mat), ps in keys.items():
            base = np.cumsum([0] + [len(p.P) for p in ps])
            P = np.concatenate([p.P for p in ps]) - (V(*s.nodes[node]) if node in s.nodes else 0)
            N = np.concatenate([p.N for p in ps])
            T = np.concatenate([p.T + b for p, b in zip(ps, base)])
            uv = np.concatenate([p.uv - np.floor(p.uv.min(0)) for p in ps])
            U1 = np.concatenate([p.uv1 for p in ps]) if scale else None
            tint = np.concatenate([p.tint for p in ps])
            col = np.full((len(P), 4), 255, np.uint8)
            col[:, :3] = np.round(np.clip(tint, 0, 1) * 255)
            ex = {"uv": (uv.astype(F), 2, False), "color": (col, 4, True)}
            if scale:
                ex["uv1"] = (np.round(np.clip(U1, 0, 1) * 65535).astype(np.uint16), 2, True)
            if any(p.extra is not None for p in ps):
                e = np.concatenate([np.broadcast_to(np.asarray(p.extra if p.extra is not None else (0, 0, 0, 0), F), (len(p.P), 4)) for p in ps])
                ex["extra"] = (np.ascontiguousarray(e), 4, False)
            m = geometry(pk, P, N, None, T, extra=ex)
            m["name"], m["mat"], m["node"] = f"{node or 'fixed'}:{mat}", mat, node
            pk.head["meshes"].append(m)
        pk.write(f"{out}/{s.name}.bin")


def render_maps(s, P, N, U, T, A, off, size, samples, groups, world, ao, bounces, denoise):
    """Lamp shades are left out: their light comes from a point inside, which bakes clean."""
    T = np.concatenate([p.T + o for p, o in zip(s.p, off) if p.mat != "lamp"])
    bpy = blender()
    sc = bpy.context.scene
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new("set")
    me.vertices.add(len(P))
    me.vertices.foreach_set("co", P.ravel())
    me.loops.add(len(T) * 3)
    me.loops.foreach_set("vertex_index", T.ravel().astype(np.int32))
    me.polygons.add(len(T))
    me.polygons.foreach_set("loop_start", np.arange(0, len(T) * 3, 3, dtype=np.int32))
    me.update()
    me.validate(clean_customdata=False)
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    l = me.uv_layers.new(name="lm")
    l.data.foreach_set("uv", U[T.ravel()].ravel())
    me.normals_split_custom_set_from_vertices(N.tolist())
    alb = me.attributes.new("alb", "FLOAT_COLOR", "POINT")
    alb.data.foreach_set("color", np.concatenate([A, np.ones((len(A), 1), F)], 1).ravel())
    emi = me.attributes.new("emi", "FLOAT_COLOR", "POINT")
    ob = bpy.data.objects.new("set", me)
    sc.collection.objects.link(ob)
    ma = bpy.data.materials.new("m")
    ma.use_nodes = True
    nt = ma.node_tree
    nt.nodes.clear()
    ta, te, tx = nt.nodes.new("ShaderNodeAttribute"), nt.nodes.new("ShaderNodeAttribute"), nt.nodes.new("ShaderNodeTexImage")
    ta.attribute_name, te.attribute_name = "alb", "emi"
    df, em, ad, ot = nt.nodes.new("ShaderNodeBsdfDiffuse"), nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeAddShader"), nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(ta.outputs[0], df.inputs[0])
    nt.links.new(te.outputs[0], em.inputs[0])
    nt.links.new(df.outputs[0], ad.inputs[0])
    nt.links.new(em.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], ot.inputs[0])
    me.materials.append(ma)
    im = bpy.data.images.new("lm", size, size, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    tx.image = im
    nt.nodes.active = tx
    gpu(sc)
    sc.cycles.samples = samples
    sc.cycles.max_bounces = bounces
    sc.cycles.diffuse_bounces = bounces
    sc.cycles.sample_clamp_indirect = 6
    sc.render.bake.margin = 3
    sc.render.bake.margin_type = "EXTEND"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    out = {}

    def grab():
        a = np.empty(size * size * 4, F)
        im.pixels.foreach_get(a)
        return a.reshape(size, size, 4)

    for g in groups:
        e = np.zeros((len(P), 4), F)
        for p, o in zip(s.p, off):
            if p.emit is not None and p.emit[0] == g:
                e[o : o + len(p.P), :3] = p.emit[1]
        e[:, 3] = 1
        emi.data.foreach_set("color", e.ravel())
        me.update()
        lamps = []
        for grp, kind, at, power, sz, aim, colour, angle, spot in s.lights:
            if grp != g:
                continue
            ld = bpy.data.lights.new("l", kind)
            ld.energy, ld.color = power, colour
            if kind == "SUN":
                ld.angle = np.radians(angle)
            elif kind == "AREA":
                ld.shape = "RECTANGLE"
                ld.size, ld.size_y = (sz, sz) if np.isscalar(sz) else sz
            else:
                ld.shadow_soft_size = sz
            if kind == "SPOT" and spot:
                ld.spot_size, ld.spot_blend = np.radians(spot[0]), spot[1]
            lo = bpy.data.objects.new("l", ld)
            lo.location = at
            if aim is not None:
                from mathutils import Vector

                lo.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
            sc.collection.objects.link(lo)
            lamps.append(lo)
        c = (world or {}).get(g, (0, 0, 0))
        bg.inputs[0].default_value = (*c, 1)
        bg.inputs[1].default_value = 1
        Q = P.copy()
        for p, o in zip(s.p, off):
            if p.node in s.away.get(g, ()):
                Q[o : o + len(p.P), 1] -= 400
        me.vertices.foreach_set("co", Q.ravel())
        me.update()
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
        a = grab()[..., :3].mean(-1)
        for lo in lamps:
            bpy.data.objects.remove(lo)
        log(f"baked {g}: mean {a.mean():.3f} max {a.max():.2f}")
        out[g] = a
    me.vertices.foreach_set("co", P.ravel())
    me.update()
    if ao:
        w.light_settings.distance = ao
        sc.cycles.samples = max(32, samples // 2)
        bpy.ops.object.bake(type="AO")
        out["ao"] = grab()[..., 0]
        log("baked ao")
    # Guides stop the denoiser from mixing neighbouring charts.
    own = np.full((size, size), -1, np.int32)
    ids = np.zeros((size, size, 3), F)
    k = 0
    for p in s.p:
        for v, _ in p.lm:
            lo, hi = np.floor(p.uv1[v].min(0) * size - 1.5).astype(int), np.ceil(p.uv1[v].max(0) * size + 1.5).astype(int)
            lo, hi = lo.clip(0, size), hi.clip(0, size)
            own[lo[1] : hi[1], lo[0] : hi[0]] = k
            ids[lo[1] : hi[1], lo[0] : hi[0]] = ((k * 0.618) % 1, (k * 0.414) % 1, (k * 0.732) % 1)
            k += 1
    if denoise:
        for g in list(out):
            out[g] = oidn(sc, out[g], ids, size)
        log("denoised")
    return {g: fill(a, own) for g, a in out.items()}


def oidn(sc, a, ids, size):
    """Open Image Denoise through the compositor."""
    bpy = blender()

    def image(x, name):
        i = bpy.data.images.new(name, size, size, float_buffer=True, alpha=False)
        i.colorspace_settings.name = "Non-Color"
        b = np.ones((size, size, 4), F)
        b[..., :3] = x if x.ndim == 3 else x[..., None]
        i.pixels.foreach_set(b.ravel())
        i.update()
        return i

    m = float(a.max()) or 1.0
    src, gid = image(a / m, "src"), image(ids, "gid")
    s2 = bpy.data.scenes.new("dn")
    s2.render.resolution_x = s2.render.resolution_y = size
    s2.render.resolution_percentage = 100
    s2.use_nodes = True
    nt = s2.node_tree
    nt.nodes.clear()
    i1, i2, dn, vw = (nt.nodes.new(k) for k in ("CompositorNodeImage", "CompositorNodeImage", "CompositorNodeDenoise", "CompositorNodeOutputFile"))
    i1.image, i2.image = src, gid
    dn.prefilter = "NONE"
    dn.use_hdr = True
    nt.links.new(i1.outputs[0], dn.inputs["Image"])
    nt.links.new(i2.outputs[0], dn.inputs["Albedo"])
    import tempfile

    d = tempfile.mkdtemp()
    vw.base_path = d
    vw.format.file_format = "OPEN_EXR"
    vw.format.color_depth = "32"
    vw.file_slots[0].path = "o"
    nt.links.new(dn.outputs[0], vw.inputs[0])
    cp = nt.nodes.new("CompositorNodeComposite")
    nt.links.new(dn.outputs[0], cp.inputs[0])
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    s2.collection.objects.link(cam)
    s2.camera = cam
    s2.render.engine = "BLENDER_WORKBENCH"
    s2.render.use_compositing = True
    try:
        bpy.ops.render.render(scene="dn", write_still=False)
        f = [x for x in os.listdir(d) if x.endswith(".exr")]
        im = bpy.data.images.load(os.path.join(d, f[0]))
        b = np.empty(size * size * 4, F)
        im.pixels.foreach_get(b)
        r = b.reshape(size, size, 4)[..., 0] * m
        bpy.data.images.remove(im)
    except Exception as ex:  # keep the raw bake rather than lose it
        log("denoise skipped:", ex)
        r = a
    for f in os.listdir(d):
        os.remove(os.path.join(d, f))
    os.rmdir(d)
    bpy.data.scenes.remove(s2)
    bpy.data.images.remove(src)
    bpy.data.images.remove(gid)
    return np.clip(r, 0, None)
