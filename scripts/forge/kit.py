"""Turn sculpted parts into one skinned, textured figure and write it to disk."""

import gzip
import json
import os
import sys
import time

import numpy as np

import sdf
from sdf import F, V, norm, step

T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:5.1f}s]", *a, flush=True)


def rgb(h):
    return V((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)


def mixc(a, b, t):
    t = np.asarray(t, F)
    return a * (1 - t[..., None]) + b * t[..., None]


def flat(c, r=0.75, m=0.0):
    """Paint function for one plain material."""
    c = rgb(c) if isinstance(c, int) else c
    return lambda P, N: (np.broadcast_to(c, P.shape).copy(), np.full(len(P), r, F), np.full(len(P), m, F))


# --- Mesh helpers -------------------------------------------------------------
def tris(Q):
    Q = np.asarray(Q)
    return Q if Q.shape[1] == 3 else np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])


def compact(P, T, *more):
    used = np.zeros(len(P), bool)
    used[T.ravel()] = True
    new = np.cumsum(used) - 1
    return (P[used], new[T], *[m[used] for m in more])


_clean = False


def blender():
    """The Blender module with its default cube, lamp and camera gone."""
    global _clean
    import bpy

    if not _clean:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        _clean = True
    return bpy


def decimate(P, T, target):
    if len(T) <= target:
        return P, T
    bpy = blender()

    me = bpy.data.meshes.new("d")
    me.from_pydata(P.tolist(), [], T.tolist())
    ob = bpy.data.objects.new("d", me)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("d", "DECIMATE")
    mod.ratio = target / len(T)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles()
    p = np.empty(len(ev.vertices) * 3, F)
    ev.vertices.foreach_get("co", p)
    t = np.empty(len(ev.loop_triangles) * 3, np.int32)
    ev.loop_triangles.foreach_get("vertices", t)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return p.reshape(-1, 3), t.reshape(-1, 3)


def smooth_normals(P, T, crease=None):
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    fn = np.cross(b - a, c - a)
    N = np.zeros_like(P)
    for i in range(3):
        np.add.at(N, T[:, i], fn)
    return norm(N)


class Part:
    """A piece of the figure: geometry, how it bends, how it is painted."""

    def __init__(s, name, P, T, N, W, paint, shape=None, relief=None, tag="body", dens=1.0):
        s.name, s.P, s.T, s.N, s.W = name, P.astype(F), T.astype(np.int32), N.astype(F), W
        s.paint, s.shape, s.relief, s.tag, s.dens = paint, shape, relief, tag, dens
        s.uv = None
        s.twin = None  # mirrored copy that shares another part's paint
        s.calm = 0  # how far, in texels, its baked shade is smoothed


def sculpt(name, shape, h, count, paint, hide=(), soft=0.035, fine=None, relief=None, bone=None, tag="body", dens=1.0, margin=0.006, weigh=None):
    """Mesh a distance field. `fine` adds detail that only the normal map sees."""
    P, Q = sdf.mesh(shape, h)
    T = tris(Q)
    if len(hide):
        gone = np.zeros(len(P), bool)
        for o in hide:
            gone |= o.near(P) < -margin
        T = T[~gone[T].all(1)]
        P, T = compact(P, T)
    P, T = decimate(P, T, count)
    P = sdf.snap(shape, P, h)
    N = shape.grad(P, h * 0.4)
    W = weigh(P) if weigh else {bone: np.ones(len(P), F)} if bone else sdf.weights(shape.tags, P, soft)
    log(f"{name}: {len(T)} tris")
    return Part(name, P, T, N, W, paint, fine or shape, relief, tag, dens)


# --- Lofted pieces -------------------------------------------------------------
def frames(pts, up=None):
    """Tangent / side / up along a polyline without twisting."""
    t = norm(np.gradient(pts, axis=0))
    u = V(*(up if up is not None else (0, 1, 0)))
    side, ups = [], []
    for k in range(len(pts)):
        s = np.cross(u, t[k])
        if np.linalg.norm(s) < 1e-4:
            s = side[-1] if side else V(1, 0, 0)
        s = norm(s)
        w = np.cross(t[k], s)
        side.append(s)
        ups.append(w)
        if up is None:
            u = w
    return t, np.array(side, F), np.array(ups, F)


def bezier(ctrl, n):
    """Smooth curve through control points (Catmull-Rom)."""
    c = np.asarray(ctrl, F)
    if len(c) == 2:
        return c[0] + (c[1] - c[0]) * np.linspace(0, 1, n, dtype=F)[:, None]
    e = np.concatenate([[2 * c[0] - c[1]], c, [2 * c[-1] - c[-2]]])
    u = np.linspace(0, len(c) - 1 - 1e-5, n)
    i = u.astype(int)
    t = (u - i)[:, None]
    a, b, d, f = e[i], e[i + 1], e[i + 2], e[i + 3]
    return (0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - f) * t**2 + (3 * b - a - 3 * d + f) * t**3)).astype(F)


def sweep(name, ctrl, prof, paint, bone, n=14, ring=10, up=None, power=2.0, cap=True, relief=None, tag="body", roll=0, dens=1.0):
    """Sweep a super-ellipse along a curve. prof(t) -> (half width, half height)."""
    pts = bezier(ctrl, n)
    t, side, ups = frames(pts, up)
    a = np.linspace(0, 2 * np.pi, ring, endpoint=False)
    P = []
    for k in range(n):
        w, h = prof(k / (n - 1))
        r = np.radians(roll * k / (n - 1))
        s, u = side[k] * np.cos(r) + ups[k] * np.sin(r), ups[k] * np.cos(r) - side[k] * np.sin(r)
        c, z = np.cos(a), np.sin(a)
        c = np.sign(c) * np.abs(c) ** (2 / power) * w
        z = np.sign(z) * np.abs(z) ** (2 / power) * h
        P.append(pts[k] + c[:, None] * s + z[:, None] * u)
    P = np.concatenate(P)
    Q = [[k * ring + j, k * ring + (j + 1) % ring, (k + 1) * ring + (j + 1) % ring, (k + 1) * ring + j] for k in range(n - 1) for j in range(ring)]
    T = tris(np.array(Q))
    if cap:
        i0 = len(P)
        P = np.concatenate([P, pts[:1], pts[-1:]])
        e = (n - 1) * ring
        T = np.concatenate([T, [[i0, (j + 1) % ring, j] for j in range(ring)], [[i0 + 1, e + j, e + (j + 1) % ring] for j in range(ring)]])
    N = smooth_normals(P, T)
    # Outward?
    k = len(P) // 2
    if ((N * (P - pts[np.minimum(np.arange(len(P)) // ring, n - 1)])).sum(1)).mean() < 0:
        T = T[:, ::-1]
        N = -N
    W = bone(P) if callable(bone) else {bone: np.ones(len(P), F)}
    return Part(name, P, T, N, W, paint, None, relief, tag, dens)


def lathe(name, prof, paint, bone, n=24, at=(0, 0, 0), r=None, relief=None, sharp=True, dens=1.0, tag="body"):
    """Revolve an (r, y) outline around Y. Corners stay crisp."""
    prof = np.asarray(prof, F)
    a = np.linspace(0, 2 * np.pi, n + 1)
    P, N, Q = [], [], []
    base = 0
    for k in range(len(prof) - 1):
        (r0, y0), (r1, y1) = prof[k], prof[k + 1]
        nr, ny = y1 - y0, r0 - r1
        l = np.hypot(nr, ny) or 1
        nr, ny = nr / l, ny / l
        for rr, y in ((r0, y0), (r1, y1)):
            P.append(np.stack([np.sin(a) * rr, np.full(n + 1, y), np.cos(a) * rr], 1))
            N.append(np.stack([np.sin(a) * nr, np.full(n + 1, ny), np.cos(a) * nr], 1))
        for j in range(n):
            Q.append([base + j, base + j + 1, base + n + 1 + j + 1, base + n + 1 + j])
        base += 2 * (n + 1)
    P, N, T = np.concatenate(P).astype(F), np.concatenate(N).astype(F), tris(np.array(Q))
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    ok = np.linalg.norm(fn, axis=1) > 1e-10
    T, fn = T[ok], fn[ok]
    flip = (fn * N[T[:, 0]]).sum(1) < 0
    T[flip] = T[flip][:, ::-1]
    R = np.eye(3, dtype=F) if r is None else (sdf.euler(*r) if len(np.shape(r)) == 1 else np.asarray(r, F))
    P, N = P @ R.T + V(*at), N @ R.T
    P, T, N = compact(P, T, N)
    return Part(name, P, T, N, {bone: np.ones(len(P), F)}, paint, None, relief, tag, dens)


# --- Assembly ------------------------------------------------------------------
def charts(p, cost=14.0):
    """Cut one part into flat pieces. Parts may bring their own projection."""
    import xatlas

    if p.uv is not None:
        return np.arange(len(p.P)), p.T.astype(np.int64), p.uv.astype(F)
    a = xatlas.Atlas()
    a.add_mesh(p.P, p.T.astype(np.uint32), p.N)
    co = xatlas.ChartOptions()
    co.max_iterations = 6
    co.normal_deviation_weight = 0.7
    co.roundness_weight = 0.02
    co.straightness_weight = 1.0
    co.max_cost = cost
    a.generate(co, xatlas.PackOptions())
    vm, idx, uv = a[0]
    p.charts = a.chart_count
    return vm.astype(np.int64), idx.astype(np.int64), uv.astype(F)


def unwrap(parts, size, pad=5):
    """One atlas for the whole figure."""
    import xatlas

    everyone, parts = parts, [p for p in parts if p.twin is None]
    cut = [charts(p) for p in parts]
    at = xatlas.Atlas()
    for p, (vm, idx, uv) in zip(parts, cut):
        k = float(np.sqrt(p.dens))
        at.add_mesh(p.P[vm] * k, idx.astype(np.uint32), p.N[vm], uv)
    co, po = xatlas.ChartOptions(), xatlas.PackOptions()
    co.use_input_mesh_uvs = True
    # Search for the density that just fills the requested square.
    area = sum(p.dens * np.linalg.norm(np.cross(p.P[p.T[:, 1]] - p.P[p.T[:, 0]], p.P[p.T[:, 2]] - p.P[p.T[:, 0]]), axis=1).sum() / 2 for p in parts)
    po.padding, po.bilinear, po.create_image = pad, True, False
    tpu = size * np.sqrt(0.62 / area)
    for _ in range(7):
        po.resolution, po.texels_per_unit = 0, float(tpu)
        at.generate(co, po)
        w = max(at.width, at.height)
        if size * 0.955 < w <= size:
            break
        tpu *= (size * 0.98 / w) ** 0.9
    done = {}
    scale = V(at.width, at.height) / size
    for i, p in enumerate(parts):
        vmap, idx, uv = at[i]
        done[id(p)] = (cut[i][0][vmap.astype(np.int64)], idx.astype(np.int64), uv.astype(F) * scale)
    out = []
    for p in everyone:
        if p.twin is None:
            out.append(done[id(p)])
        else:
            vm, idx, uv = done[id(p.twin)]
            out.append((vm, idx[:, ::-1], uv))
    log(f"atlas {at.width}x{at.height} of {size}, {at.chart_count} charts, {tpu:.0f} texels/m, use {at.utilization:.2f}")
    return out, (at.width, at.height)


def raster(uv, tri, size, *attrs):
    """Interpolate per-vertex attributes into texels. Returns owner map + values."""
    own = np.full((size, size), -1, np.int32)
    vals = [np.zeros((size, size, a.shape[1]), F) for a in attrs]
    p = uv * size - 0.5
    A, B, C = p[tri[:, 0]], p[tri[:, 1]], p[tri[:, 2]]
    lo = np.floor(np.minimum(np.minimum(A, B), C) - 0.6).astype(int).clip(0, size - 1)
    hi = np.ceil(np.maximum(np.maximum(A, B), C) + 0.6).astype(int).clip(0, size - 1)
    det = (B[:, 0] - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (B[:, 1] - A[:, 1])
    grow = 0.75  # texels of overlap beyond each triangle's rim
    for t in range(len(tri)):
        if abs(det[t]) < 1e-9:
            continue
        x = np.arange(lo[t, 0], hi[t, 0] + 1)
        y = np.arange(lo[t, 1], hi[t, 1] + 1)
        X, Y = np.meshgrid(x, y)
        a, b, c = A[t], B[t], C[t]
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / det[t]
        w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / det[t]
        w0 = 1 - w1 - w2
        # Barycentric slack equal to `grow` texels for each edge.
        s = abs(det[t])
        e0 = grow * np.hypot(*(b - c)) / s
        e1 = grow * np.hypot(*(c - a)) / s
        e2 = grow * np.hypot(*(a - b)) / s
        m = (w0 >= -e0) & (w1 >= -e1) & (w2 >= -e2)
        core = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        cur = own[Y, X]
        m &= core | (cur < 0)
        if not m.any():
            continue
        yy, xx = Y[m], X[m]
        own[yy, xx] = t
        W = np.stack([w0[m], w1[m], w2[m]], 1).astype(F)
        for v, a_ in zip(vals, attrs):
            v[yy, xx] = W @ a_[tri[t]]
    return own, vals


def fill(img, own):
    """Bleed colours outwards so mip levels never pick up the background."""
    from scipy import ndimage

    i = ndimage.distance_transform_edt(own < 0, return_distances=False, return_indices=True)
    return img[i[0], i[1]]


def ao_bake(P, T, N, uv, size, samples=64, reach=0.35, floor=None):
    bpy = blender()
    sc = bpy.context.scene
    for o in list(sc.collection.objects):
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new("ao")
    me.from_pydata(P.tolist(), [], T.tolist())
    me.polygons.foreach_set("use_smooth", np.ones(len(T), bool))
    l = me.uv_layers.new(name="uv")
    l.data.foreach_set("uv", uv[T.ravel()].ravel().astype(F))
    me.normals_split_custom_set_from_vertices(N.tolist())
    ob = bpy.data.objects.new("ao", me)
    sc.collection.objects.link(ob)
    im = bpy.data.images.new("ao", size, size, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    ma = bpy.data.materials.new("ao")
    ma.use_nodes = True
    nd = ma.node_tree.nodes.new("ShaderNodeTexImage")
    nd.image = im
    ma.node_tree.nodes.active = nd
    me.materials.append(ma)
    gpu(sc)
    sc.cycles.samples = samples
    w = sc.world or bpy.data.worlds.new("w")
    sc.world = w
    w.light_settings.distance = reach
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    sc.render.bake.margin = 8
    bpy.ops.object.bake(type="AO")
    a = np.empty(size * size * 4, F)
    im.pixels.foreach_get(a)
    bpy.data.objects.remove(ob)
    bpy.data.images.remove(im)
    return a.reshape(size, size, 4)[..., 0]


def gpu(sc):
    import bpy

    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "METAL"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "METAL"
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"


def save_webp(path, a, q=90, lossless=False):
    from PIL import Image

    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(x[::-1] if False else x).save(path, quality=q, method=6, lossless=lossless)
    log(os.path.basename(path), os.path.getsize(path) // 1024, "KB")


class Pack:
    """Tiny binary container: gzip(JSON header + aligned buffers)."""

    def __init__(s):
        s.head = {"meshes": [], "bones": [], "nodes": {}}
        s.blobs, s.at = [], 0

    def put(s, a, n=1, unit=False):
        a = np.ascontiguousarray(a)
        kind = {"float32": "f", "uint8": "B", "int8": "b", "uint16": "H", "int16": "h", "uint32": "I"}[str(a.dtype)]
        b = a.tobytes()
        ref = [s.at, a.size, kind, n, int(unit)]
        b += b"\0" * (-len(b) % 4)
        s.blobs.append(b)
        s.at += len(b)
        return ref

    def write(s, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        j = json.dumps(s.head, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        raw = np.array([len(j)], np.uint32).tobytes() + j + b"".join(s.blobs)
        with open(path, "wb") as f:
            f.write(gzip.compress(raw, 9, mtime=0))
        log(os.path.basename(path), os.path.getsize(path) // 1024, "KB")


def split(a, unit=True):
    """Float -1..1 to int8 with a fourth component for alignment."""
    b = np.zeros((len(a), 4), np.int8)
    b[:, :3] = np.round(np.clip(a, -1, 1) * 127)
    return b


def geometry(pk, P, N, uv, T, W=None, order=None, extra=None):
    m = {"at": {}}
    lo, hi = P.min(0), P.max(0)
    q = np.zeros((len(P), 4), np.uint16)
    q[:, :3] = np.round((P - lo) / np.maximum(hi - lo, 1e-6) * 65535)
    m["at"]["position"] = pk.put(q.ravel(), 4, True)
    m["lo"], m["hi"] = [round(float(x), 5) for x in lo], [round(float(x), 5) for x in hi]
    m["at"]["normal"] = pk.put(split(N).ravel(), 4, True)
    if uv is not None:
        m["at"]["uv"] = pk.put(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16).ravel(), 2, True)
    if W is not None:
        k = np.argsort(-W, 1)[:, :4]
        w = np.take_along_axis(W, k, 1)
        w = w / w.sum(1, keepdims=True)
        b = np.round(w * 255).astype(int)
        b[:, 0] += 255 - b.sum(1)
        m["at"]["skinIndex"] = pk.put(k.astype(np.uint8).ravel(), 4)
        m["at"]["skinWeight"] = pk.put(b.astype(np.uint8).ravel(), 4, True)
    for n, (a, c, u) in (extra or {}).items():
        m["at"][n] = pk.put(a.ravel(), c, u)
    m["index"] = pk.put(T.astype(np.uint16 if len(P) < 65536 else np.uint32).ravel(), 1)
    return m


def figure(name, parts, bones, size=2048, reach=0.35, ao=0.75, samples=64, out="public/stage", quality=90, sizes=None, opens=None):
    """Unwrap, paint, bake and save. bones: name -> (parent, position).
    opens(P) -> 0..1 marks skin that touches at rest and shows once the figure moves: no black there."""
    names = list(bones)
    atlas, _ = unwrap(parts, size)
    P, N, U, T, W, own_part, tag = [], [], [], [], [], [], []
    base = 0
    for k, (p, (vm, idx, uv)) in enumerate(zip(parts, atlas)):
        P.append(p.P[vm])
        N.append(p.N[vm])
        U.append(uv)
        T.append(idx + base)
        w = np.zeros((len(vm), len(names)), F)
        for b, a in p.W.items():
            w[:, names.index(b)] = a[vm]
        W.append(w)
        own_part.append(np.full(len(idx), k))
        tag.append(p.tag)
        base += len(vm)
    P, N, U, T, W, own_part = map(np.concatenate, (P, N, U, T, W, own_part))
    solo = np.array([p.twin is None for p in parts])[own_part]
    # Tangent frame per triangle, exactly as the runtime shader derives it.
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    ua, ub, uc = U[T[:, 0]], U[T[:, 1]], U[T[:, 2]]
    q0, q1, s0, s1 = b - a, c - a, ub - ua, uc - ua
    keep = np.nonzero(solo)[0]
    own, (tP, tN) = raster(U, T[keep], size, P, N)
    own = np.where(own >= 0, keep[own], -1)
    log("raster done")
    col = np.zeros((size, size, 3), F)
    orm = np.ones((size, size, 3), F)
    nrm = np.zeros((size, size, 3), F)
    nrm[..., 2] = 1
    for k, p in enumerate(parts):
        ys, xs = np.nonzero((own >= 0) & (own_part[own] == k))
        if not len(ys):
            continue
        q, n = tP[ys, xs], norm(tN[ys, xs])
        g = n
        if p.shape is not None:
            q = sdf.snap(p.shape, q, 0.01, 2)
            g = p.shape.grad(q, 0.0016)
        col[ys, xs], orm[ys, xs, 1], orm[ys, xs, 2] = p.paint(q, g)
        if p.relief is not None:
            e = 0.0012
            t = norm(np.cross(g, np.where(np.abs(g[:, 1:2]) > 0.9, V(1, 0, 0), V(0, 1, 0))))
            u = np.cross(g, t)
            h0 = p.relief(q, g)
            g = norm(g - t * ((p.relief(q + t * e, g) - h0) / e)[:, None] - u * ((p.relief(q + u * e, g) - h0) / e)[:, None])
        f = own[ys, xs]
        T1 = np.cross(q1[f], n) * s0[f, :1] + np.cross(n, q0[f]) * s1[f, :1]
        B1 = np.cross(q1[f], n) * s0[f, 1:] + np.cross(n, q0[f]) * s1[f, 1:]
        s = 1 / np.sqrt(np.maximum(np.maximum((T1 * T1).sum(1), (B1 * B1).sum(1)), 1e-20))[:, None]
        T1, B1 = T1 * s, B1 * s
        M = np.stack([T1, B1, n], 2)
        nrm[ys, xs] = norm(np.linalg.solve(M + np.eye(3) * 1e-6, g[..., None])[..., 0])
    log("painted")
    hidden = np.zeros(len(P), bool)
    hidden[T[~solo].ravel()] = True
    bake = ao_bake(P, T, N, np.where(hidden[:, None], -5, U).astype(F), size, samples, reach)
    for k, p in enumerate(parts):
        if p.calm:
            from scipy.ndimage import gaussian_filter

            on = ((own >= 0) & (own_part[own] == k)).astype(F)
            soft = gaussian_filter(bake * on, p.calm) / np.maximum(gaussian_filter(on, p.calm), 1e-4)
            bake = np.where(on > 0, soft, bake)
    if opens is not None:
        bake = np.maximum(bake, np.where(own >= 0, opens(tP.reshape(-1, 3)).reshape(own.shape), 0))
    orm[..., 0] = bake
    col, orm, nrm = fill(col, own), fill(orm, own), fill(nrm, own)
    # A little of the occlusion goes into the paint itself, as a figure painter would.
    k = orm[..., :1]
    col = col * (1 - ao * 0.45 * (1 - k) * np.array([0.8, 1.0, 1.0], F))
    from PIL import Image

    def half(a, s):
        if s == size:
            return a
        return a.reshape(s, size // s, s, size // s, 3).mean((1, 3))

    zs = sizes or (size, size, size // 2)
    save_webp(f"{out}/{name}_c.webp", half(col, zs[0]), quality)
    save_webp(f"{out}/{name}_n.webp", half(nrm, zs[1]) * 0.5 + 0.5, quality)
    save_webp(f"{out}/{name}_m.webp", half(orm, zs[2]), quality - 6)
    pk = Pack()
    for b, (par, pos) in bones.items():
        pk.head["bones"].append([b, names.index(par) if par else -1, [round(float(x), 5) for x in pos]])
    for g in dict.fromkeys(tag):
        sel = np.isin(own_part, [i for i, t in enumerate(tag) if t == g])
        used = np.unique(T[sel])
        mp = np.zeros(len(P), np.int64)
        mp[used] = np.arange(len(used))
        m = geometry(pk, P[used], N[used], U[used], mp[T[sel]], W[used])
        m["name"] = g
        pk.head["meshes"].append(m)
    pk.write(f"{out}/{name}.bin")
    log(f"{name}: {len(T)} tris, {len(P)} verts")
