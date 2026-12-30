// Procedural surfaces. Every material lives in one texture array, so a wall made
// of timber, paper, plaster and brass is still a single draw call.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const layers = [
  "plain",
  "timber",
  "tatami",
  "washi",
  "plaster",
  "stone",
  "gravel",
  "cloth",
  "brocade",
  "metal",
  "leaf",
  "bamboo",
  "gilt",
  "tile",
] as const;
type Layer = (typeof layers)[number];
export type Mat = {
  c: number; // base colour
  s?: Layer;
  r?: number; // roughness
  m?: number; // metalness
  g?: number; // glow
  u?: number; // texture repeats per metre
};
const repeats: Record<Layer, number> = {
  plain: 1,
  timber: 0.7,
  tatami: 1.6,
  washi: 0.8,
  plaster: 0.45,
  stone: 0.7,
  gravel: 0.5,
  cloth: 3.4,
  brocade: 1.9,
  metal: 1.6,
  leaf: 1,
  bamboo: 0.4,
  gilt: 0.8,
  tile: 0.8,
};

function lattice(seed: number) {
  const table = new Float32Array(4096);
  let s = seed * 7919 + 13;
  for (let i = 0; i < 4096; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    table[i] = (s >>> 8) / 16777216;
  }
  // Tileable value noise over [0,1)², fx by fy cells.
  return (u: number, v: number, fx: number, fy = fx) => {
    const x = u * fx,
      y = v * fy;
    const xi = Math.floor(x),
      yi = Math.floor(y);
    let a = x - xi,
      b = y - yi;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const x0 = xi % fx,
      x1 = (xi + 1) % fx,
      y0 = (yi % fy) * 57,
      y1 = ((yi + 1) % fy) * 57;
    const p = table[(x0 + y0) & 4095],
      q = table[(x1 + y0) & 4095],
      r = table[(x0 + y1) & 4095],
      t = table[(x1 + y1) & 4095];
    return p + (q - p) * a + (r - p + (p - q - r + t) * a) * b;
  };
}
const n = lattice(3),
  n2 = lattice(11);
const step = (a: number, b: number, x: number) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const tri = (x: number) => Math.abs((((x % 1) + 1) % 1) * 2 - 1);
// height, tint (1 = unchanged), roughness factor, normal strength
const recipes: Record<Layer, (u: number, v: number) => [number, number, number]> =
  {
    plain: (u, v) => {
      const a = n(u, v, 16) * 0.6 + n(u, v, 64) * 0.4;
      return [a * 0.12, 0.94 + a * 0.12, 0.92 + a * 0.16];
    },
    timber: (u, v) => {
      const warp = n(u, v, 3, 6) * 0.13 + n2(u, v, 6, 24) * 0.03;
      const ring = tri((v + warp) * 9);
      const fibre = n(u, v, 8, 180) * 0.6 + n2(u, v, 16, 256) * 0.4;
      const pore = step(0.72, 0.95, n(u, v, 20, 250));
      return [
        ring * 0.25 + fibre * 0.4 - pore * 0.35,
        0.7 + ring * 0.24 + fibre * 0.22 - pore * 0.2,
        0.86 + fibre * 0.2 - ring * 0.12,
      ];
    },
    tatami: (u, v) => {
      const rib = Math.abs(Math.sin(v * Math.PI * 72));
      const thread = step(0.86, 1, Math.abs(Math.cos(u * Math.PI * 12)));
      const straw = n(u, v, 12, 144);
      return [
        rib * 0.75 * (1 - thread * 0.6),
        0.74 + rib * 0.13 + straw * 0.24 - thread * 0.1 + n(u, v, 4) * 0.06,
        1,
      ];
    },
    washi: (u, v) => {
      const fibre =
        step(0.8, 0.95, n(u, v, 9, 80)) + step(0.84, 0.97, n2(u, v, 90, 8));
      const cloud = n(u, v, 5) * 0.6 + n2(u, v, 14) * 0.4;
      return [fibre * 0.25, 0.8 + cloud * 0.2 + fibre * 0.07, 1];
    },
    plaster: (u, v) => {
      const a =
        n(u, v, 4) * 0.45 + n(u, v, 12) * 0.3 + n2(u, v, 60) * 0.25;
      const crack = step(0.485, 0.5, n2(u, v, 7)) * step(0.515, 0.5, n2(u, v, 7));
      return [a * 0.5 - crack * 0.5, 0.68 + a * 0.42 - crack * 0.16, 1];
    },
    stone: (u, v) => {
      const a = n(u, v, 6) * 0.4 + n(u, v, 22) * 0.3 + n2(u, v, 90) * 0.3;
      const pit = step(0.7, 0.9, n2(u, v, 48));
      return [a - pit * 0.3, 0.62 + a * 0.5 - pit * 0.14, 0.9 + a * 0.15];
    },
    gravel: (u, v) => {
      // Raked lines with loose pebbles.
      const rake = Math.sin((v + n(u, v, 4) * 0.012) * Math.PI * 2 * 14);
      const grit = n(u, v, 96) * 0.55 + n2(u, v, 160) * 0.45;
      return [
        rake * 0.32 + grit * 0.8,
        0.6 + rake * 0.13 + grit * 0.5,
        1,
      ];
    },
    cloth: (u, v) => {
      const weave =
        Math.sin(u * Math.PI * 128) * Math.sin(v * Math.PI * 128) * 0.5 + 0.5;
      const fold = n(u, v, 4, 3);
      return [weave * 0.35 + fold * 0.2, 0.84 + weave * 0.12 + fold * 0.1, 1];
    },
    brocade: (u, v) => {
      // Scattered blossoms woven into silk.
      let bloom = 0;
      for (const [x, y, r, t] of [
        [0.25, 0.3, 0.15, 0.3],
        [0.76, 0.7, 0.19, 1.1],
        [0.72, 0.2, 0.09, 2],
        [0.2, 0.8, 0.1, 0.7],
      ]) {
        const dx = u - x,
          dy = v - y,
          d = Math.hypot(dx, dy) / r;
        if (d > 1.2) continue;
        const petal = 0.68 + 0.32 * Math.abs(Math.cos(Math.atan2(dy, dx) * 2.5 + t));
        bloom = Math.max(
          bloom,
          step(petal, petal - 0.09, d) * (1 - 0.55 * step(0.24, 0.14, d)),
        );
      }
      const weave = Math.sin((u + v) * Math.PI * 110) * 0.5 + 0.5;
      return [
        weave * 0.12 + bloom * 0.6,
        0.62 + weave * 0.05 + bloom * 0.62,
        1.05 - bloom * 0.4,
      ];
    },
    metal: (u, v) => {
      const dent = n(u, v, 14) * 0.6 + n2(u, v, 30) * 0.4;
      const wear = n(u, v, 5) * 0.5 + n2(u, v, 80) * 0.5;
      return [dent * 0.6, 0.78 + wear * 0.34, 0.72 + wear * 0.56];
    },
    leaf: (u, v) => {
      const a = n(u, v, 10) * 0.6 + n2(u, v, 40) * 0.4;
      return [a * 0.8, 0.66 + a * 0.55, 1];
    },
    bamboo: (u, v) => {
      // Shoji paper with the garden's leaf shadows falling on it.
      let shade = 0;
      for (let i = 0; i < 17; i++) {
        const x = ((i * 0.377 + 0.13) % 1) * 0.9 + 0.05,
          y = (i * 0.619 + 0.2) % 1,
          a = -0.5 - ((i * 0.71) % 1) * 1.1;
        const dx = u - x,
          dy = v - y;
        const s = dx * Math.cos(a) + dy * Math.sin(a),
          t = -dx * Math.sin(a) + dy * Math.cos(a);
        if (s < 0 || s > 0.25) continue;
        const w = 0.02 * Math.sin((s / 0.25) * Math.PI) ** 0.7;
        shade = Math.max(shade, step(w + 0.012, w - 0.004, Math.abs(t)));
      }
      const stalk = step(0.02, 0.008, Math.abs(u - 0.3 - v * 0.09));
      shade = Math.max(shade, stalk * 0.9);
      return [0.1, (0.86 + n(u, v, 6) * 0.14) * (1 - shade * 0.62), 1];
    },
    gilt: (u, v) => {
      const cu = u * 5,
        cv = v * 5;
      const edge = Math.min(tri(cu + 0.5), tri(cv + 0.5));
      const cell = n(Math.floor(cu) / 5 + 0.01, Math.floor(cv) / 5 + 0.01, 25);
      const fleck = n2(u, v, 60);
      return [
        fleck * 0.2 + step(0, 0.04, edge) * 0.2,
        0.74 + cell * 0.22 + fleck * 0.12 - step(0.05, 0, edge) * 0.13,
        0.8 + fleck * 0.5,
      ];
    },
    tile: (u, v) => {
      // Rounded cover tiles running down the roof.
      const across = Math.abs(Math.sin(u * Math.PI * 4));
      const row = (v * 6) % 1;
      const lip = step(0.9, 1, row);
      return [
        across * 1.8 + lip * 0.5,
        0.55 + across * 0.32 + n(u, v, 24) * 0.22 - lip * 0.12,
        0.9 + n2(u, v, 40) * 0.2,
      ];
    },
  };
const relief: Record<Layer, number> = {
  plain: 1.5,
  timber: 2.2,
  tatami: 2.4,
  washi: 1.5,
  plaster: 5,
  stone: 6,
  gravel: 4.5,
  cloth: 0.7,
  brocade: 1.2,
  metal: 3,
  leaf: 5,
  bamboo: 1,
  gilt: 2,
  tile: 5,
};

let atlas: T.DataArrayTexture | undefined;
/** Paints the texture array in slices so the page stays responsive. */
export async function weave(size = 512) {
  if (atlas) return;
  const data = new Uint8Array(size * size * 4 * layers.length);
  const height = new Float32Array(size * size);
  for (const [k, name] of layers.entries()) {
    const base = k * size * size * 4;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [h, tint, rough] = recipes[name](x / size, y / size);
        const i = y * size + x;
        height[i] = h;
        data[base + i * 4] = Math.min(255, tint * 204);
        data[base + i * 4 + 1] = Math.min(255, rough * 170);
      }
    const scale = (relief[name] * size) / 512,
      at = (a: number, b: number) => height[((b + size) % size) * size + ((a + size) % size)];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const dx = (at(x - 1, y) - at(x + 1, y)) * scale,
          dy = (at(x, y - 1) - at(x, y + 1)) * scale;
        const len = Math.hypot(dx, dy, 1);
        const i = base + (y * size + x) * 4;
        data[i + 2] = 127.5 + (dx / len) * 127;
        data[i + 3] = 127.5 + (dy / len) * 127;
      }
    await new Promise((r) => setTimeout(r));
  }
  atlas = new T.DataArrayTexture(data, size, size, layers.length);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.magFilter = T.LinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
}
/** Shared by every Kit mesh. `side` is for cloth. */
export function surface(double = false) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: double ? T.DoubleSide : T.FrontSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.atlas = { value: atlas };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 surf;\nattribute vec2 suv;\nvarying vec4 vSurf;\nvarying vec2 vSuv;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSurf = surf;\nvSuv = suv;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2DArray atlas;\nvarying vec4 vSurf;\nvarying vec2 vSuv;",
      )
      .replace(
        "#include <map_fragment>",
        "vec4 tx = texture(atlas, vec3(vSuv, floor(vSurf.x + 0.5)));\ndiffuseColor.rgb *= tx.r * 1.25;",
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = clamp(vSurf.y * tx.g * 1.5, 0.05, 1.0);",
      )
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurf.z;")
      .replace(
        "#include <normal_fragment_maps>",
        `vec2 bump = (tx.ba * 2.0 - 1.0) * 0.8;
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
        vec2 s0 = dFdx(vSuv), s1 = dFdy(vSuv);
        vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
        vec3 tangent = q1p * s0.x + q0p * s1.x, bitan = q1p * s0.y + q0p * s1.y;
        float det = max(dot(tangent, tangent), dot(bitan, bitan));
        float inv = det == 0.0 ? 0.0 : inversesqrt(det);
        normal = normalize(normal + (tangent * bump.x + bitan * bump.y) * inv * faceDirection);
        // Grain finer than a pixel becomes roughness instead of sparkle.
        vec3 dn = fwidth(normal);
        roughnessFactor = min(1.0, sqrt(roughnessFactor * roughnessFactor + min(0.45, dot(dn, dn) * 1.6)));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance += vColor * vSurf.w * tx.r * 1.25;",
      );
  };
  return m;
}

// Chamfered box: 24 vertices, edges catch the light like planed timber.
const faces = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
];
const va = new T.Vector3(),
  vb = new T.Vector3(),
  vc = new T.Vector3();
export function block(w: number, h: number, d: number, bevel = 0.012) {
  const half = [w / 2, h / 2, d / 2];
  const b = Math.min(bevel, w * 0.3, h * 0.3, d * 0.3);
  const pos: number[] = [],
    nor: number[] = [],
    idx: number[] = [];
  // Vertex id by face axis, face sign, and the two tangent signs.
  const id = (axis: number, s: number, a: number, c: number) =>
    (axis * 2 + (s > 0 ? 1 : 0)) * 4 + (a > 0 ? 1 : 0) + (c > 0 ? 2 : 0);
  for (const [axis, t, r] of faces)
    for (const s of [-1, 1])
      for (const c of [-1, 1])
        for (const a of [-1, 1]) {
          const p = [0, 0, 0],
            q = [0, 0, 0];
          p[axis] = s * half[axis];
          p[t] = a * (half[t] - b);
          p[r] = c * (half[r] - b);
          q[axis] = s;
          pos.push(...p);
          nor.push(...q);
        }
  const face = (a: number, b: number, c: number, out: number[]) => {
    va.fromArray(pos, a * 3);
    vb.fromArray(pos, b * 3).sub(va);
    vc.fromArray(pos, c * 3).sub(va);
    if (vb.cross(vc).dot(va.fromArray(out)) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };
  for (const [axis, t, r] of faces)
    for (const s of [-1, 1]) {
      const out = [0, 0, 0];
      out[axis] = s;
      face(id(axis, s, -1, -1), id(axis, s, 1, -1), id(axis, s, 1, 1), out);
      face(id(axis, s, -1, -1), id(axis, s, 1, 1), id(axis, s, -1, 1), out);
      for (const e of [-1, 1]) {
        // Edge shared with the +t face; its tangent axes are (r, axis).
        const o = [0, 0, 0];
        o[axis] = s;
        o[t] = e;
        const p0 = id(axis, s, e, -1),
          p1 = id(axis, s, e, 1);
        const q0 = id(t, e, -1, s),
          q1 = id(t, e, 1, s);
        face(p0, p1, q1, o);
        face(p0, q1, q0, o);
      }
    }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1])
        face(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y), [x, y, z]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

type Place = {
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  bevel?: number;
  uv?: [number, number]; // use the geometry's own uv, scaled
  fit?: boolean; // stretch one texture tile over the largest face
  shade?: number; // darken towards the bottom, for contact
};
let salt = 1;
const random = () => {
  salt = (Math.imul(salt, 48271) >>> 0) % 2147483647;
  return salt / 2147483647;
};
const tint = new T.Color(),
  euler = new T.Euler(),
  quat = new T.Quaternion(),
  matrix = new T.Matrix4();
/** Collects parts, then bakes them into one mesh. */
export class Kit {
  private parts: T.BufferGeometry[] = [];
  box(
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    o: Place = {},
  ) {
    return this.add(m, block(w, h, d, o.bevel), x, y, z, o);
  }
  oval(
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    o: Place = {},
    detail = 18,
  ) {
    const g = new T.SphereGeometry(1, detail, Math.ceil(detail * 0.7));
    g.scale(w, h, d);
    return this.add(m, g, x, y, z, o);
  }
  rod(
    m: Mat,
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    o: Place = {},
    sides = 12,
  ) {
    return this.add(m, new T.CylinderGeometry(top, bottom, h, sides), x, y, z, o);
  }
  /** Turned profile: [radius, y] pairs from bottom to top. */
  turn(m: Mat, points: number[][], x = 0, y = 0, z = 0, o: Place = {}, sides = 22) {
    return this.add(
      m,
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        sides,
      ),
      x,
      y,
      z,
      o,
    );
  }
  add(m: Mat, geo: T.BufferGeometry, x = 0, y = 0, z = 0, o: Place = {}) {
    const g = geo.index ? geo : geo.clone();
    if (!g.index)
      g.setIndex([...Array(g.attributes.position.count).keys()]);
    if (o.sx || o.sy || o.sz) g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    const pos = g.attributes.position,
      nor = g.attributes.normal,
      count = pos.count;
    const layer = m.s ?? "plain",
      k = m.u ?? repeats[layer];
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(new T.Vector3()).toArray(),
      low = g.boundingBox!.min.toArray();
    const long = size.indexOf(Math.max(...size));
    const suv = new Float32Array(count * 2),
      surf = new Float32Array(count * 4),
      col = new Float32Array(count * 3);
    const ou = o.fit || o.uv ? 0 : random(),
      ov = o.fit || o.uv ? 0 : random();
    const lift = 1 + (random() - 0.5) * (layer === "timber" ? 0.2 : 0.07);
    tint.set(m.c);
    const old = g.attributes.uv;
    // Hundreds of thousands of corners come through here: nothing in this loop is made anew, or the
    // page carries it all along until somebody sweeps.
    const p = [0, 0, 0];
    for (let i = 0; i < count; i++) {
      p[0] = pos.getX(i);
      p[1] = pos.getY(i);
      p[2] = pos.getZ(i);
      if (o.uv && old) {
        suv[i * 2] = old.getX(i) * o.uv[0];
        suv[i * 2 + 1] = old.getY(i) * o.uv[1];
      } else {
        // Project along the dominant normal; grain follows the longest axis.
        const nx = Math.abs(nor.getX(i)),
          ny = Math.abs(nor.getY(i)),
          nz = Math.abs(nor.getZ(i)),
          axis = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2;
        let a = axis === 0 ? 1 : 0,
          b = axis === 2 ? 1 : 2;
        if (b === long) (b = a), (a = long);
        if (o.fit) {
          if (b !== 1) {
            const c = a;
            a = b;
            b = c;
          }
          suv[i * 2] = (p[a] - low[a]) / (size[a] || 1);
          suv[i * 2 + 1] = (p[b] - low[b]) / (size[b] || 1);
        } else {
          suv[i * 2] = p[a] * k + ou;
          suv[i * 2 + 1] = p[b] * k + ov;
        }
      }
      const f = o.shade
        ? 1 - o.shade * (1 - (p[1] - low[1]) / (size[1] || 1))
        : 1;
      col[i * 3] = tint.r * lift * f;
      col[i * 3 + 1] = tint.g * lift * f;
      col[i * 3 + 2] = tint.b * lift * f;
      surf[i * 4] = layers.indexOf(layer);
      surf[i * 4 + 1] = m.r ?? 0.75;
      surf[i * 4 + 2] = m.m ?? 0;
      surf[i * 4 + 3] = m.g ?? 0;
    }
    g.deleteAttribute("uv");
    g.setAttribute("suv", new T.BufferAttribute(suv, 2));
    g.setAttribute("surf", new T.BufferAttribute(surf, 4));
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    euler.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    g.applyMatrix4(
      matrix.compose(
        new T.Vector3(x, y, z),
        quat.setFromEuler(euler),
        new T.Vector3(1, 1, 1),
      ),
    );
    this.parts.push(g);
    return this;
  }
  build(parent: T.Object3D, cast = true, receive = true) {
    const mesh = new T.Mesh(mergeGeometries(this.parts), shared());
    for (const p of this.parts) p.dispose();
    this.parts = [];
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }
}
let common: T.MeshStandardMaterial | undefined;
const shared = () => (common ??= surface());
/** GPU resources belong to a renderer; the painted pixels are kept. */
export function release() {
  common?.dispose();
  common = undefined;
  atlas?.dispose();
  if (atlas) atlas.needsUpdate = true;
}
