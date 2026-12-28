// The house, its courtyard and the river. Navigation coordinates: x, z = -d.
import * as T from "three";
import { Kit, type Mat } from "./surface";

const PI = Math.PI;
const mat = {
  beam: { c: 0x4a2a1d, s: "timber", r: 0.55 },
  dark: { c: 0x2a1815, s: "timber", r: 0.5 },
  floor: { c: 0x5a3d2e, s: "timber", r: 0.46 },
  floor2: { c: 0x4d3427, s: "timber", r: 0.5 },
  board: { c: 0x54301f, s: "timber", r: 0.6 },
  brass: { c: 0xc79244, s: "metal", r: 0.36, m: 0.9 },
  iron: { c: 0x2b2a33, s: "metal", r: 0.5, m: 0.75 },
  steel: { c: 0xc9d6e2, s: "metal", r: 0.2, m: 1 },
  plaster: { c: 0x8a7f74, s: "plaster", r: 0.95 },
  stone: { c: 0x595a6a, s: "stone", r: 0.9 },
  gravel: { c: 0x7e86a6, s: "gravel", r: 1 },
  tatami: { c: 0xa39254, s: "tatami", r: 0.85 },
  hem: { c: 0x1c3a35, s: "cloth", r: 0.8 },
  lacquer: { c: 0x8f1a1c, r: 0.26, s: "plain" },
  red: { c: 0xa5281f, s: "timber", r: 0.45 },
  ink: { c: 0x120e17, r: 0.35 },
  gilt: { c: 0xd9a44b, s: "gilt", r: 0.42, m: 0.7 },
  tile: { c: 0x2e3850, s: "tile", r: 0.5 },
  ridge: { c: 0x3b4560, s: "stone", r: 0.55 },
  moss: { c: 0x2f4a3a, s: "leaf", r: 1 },
  bark: { c: 0x2a1d22, s: "leaf", r: 1 },
  bamboo: { c: 0x8a9a4c, s: "timber", r: 0.45 },
} satisfies Record<string, Mat>;
/** Bridge arch; flat everywhere else. */
export const ground = (d: number) =>
  d < 34 || d > 58 ? 0 : 0.85 * Math.sin(((d - 34) / 24) * PI) ** 1.3;

export type Wall = {
  g: T.Group;
  x: number;
  d: number;
  side: boolean;
  gap: boolean;
};
export type Lamp = { x: number; y: number; z: number; c: number; power: number };

function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const disc = () =>
  picture(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.25, "#ffffff90");
    r.addColorStop(0.6, "#ffffff22");
    r.addColorStop(1, "#ffffff00");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
let dice = 7;
const rnd = () => {
  dice = (dice * 16807) % 2147483647;
  return dice / 2147483647;
};

/** Leaves and petals as lit cards; far cheaper and softer than solid clumps. */
function foliage(kind: "cherry" | "pine" | "maple") {
  const tex = picture(256, 256, (g) => {
    dice = kind === "pine" ? 31 : 17;
    if (kind === "pine")
      for (let i = 0; i < 190; i++) {
        const a = rnd() * PI * 2,
          x = 128 + (rnd() - 0.5) * 150,
          y = 128 + (rnd() - 0.5) * 80,
          l = 16 + rnd() * 26;
        g.strokeStyle = `hsl(${135 + rnd() * 35} ${26 + rnd() * 16}% ${17 + rnd() * 26}%)`;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y - Math.abs(Math.sin(a)) * l);
        g.stroke();
      }
    else
      for (let i = 0; i < 120; i++) {
        const r = Math.sqrt(rnd()) * 104,
          a = rnd() * PI * 2,
          x = 128 + Math.cos(a) * r,
          y = 128 + Math.sin(a) * r * 0.82;
        const s = 7 + rnd() * 6;
        const l = 62 + rnd() * 26;
        for (let k = 0; k < 5; k++) {
          const q = (k / 5) * PI * 2 + i;
          g.fillStyle =
            kind === "cherry"
              ? `hsl(${342 + rnd() * 14} ${62 + rnd() * 22}% ${l}%)`
              : `hsl(${8 + rnd() * 16} 70% ${l - 32}%)`;
          g.beginPath();
          g.ellipse(x + Math.cos(q) * s * 0.7, y + Math.sin(q) * s * 0.7, s * 0.62, s * 0.42, q, 0, 7);
          g.fill();
        }
        g.fillStyle = "#c4566a";
        g.beginPath();
        g.arc(x, y, s * 0.2, 0, 7);
        g.fill();
      }
  });
  return new T.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    roughness: 0.9,
    emissive: kind === "cherry" ? 0x6a2a3c : 0x0a1410,
    emissiveMap: tex,
    emissiveIntensity: kind === "cherry" ? 0.55 : 0.6,
  });
}
type Clump = [x: number, y: number, z: number, r: number, n: number];
function scatter(parent: T.Object3D, m: T.Material, clumps: Clump[], size: number, flat = 0.6) {
  const total = clumps.reduce((a, c) => a + c[4], 0);
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, total);
  const o = new T.Object3D(),
    c = new T.Color();
  let i = 0;
  for (const [x, y, z, r, n] of clumps)
    for (let k = 0; k < n; k++) {
      const a = rnd() * PI * 2,
        u = Math.sqrt(rnd());
      const h = (rnd() - 0.35) * 2 * flat;
      o.position.set(x + Math.cos(a) * u * r, y + h * r * (1 - u * u * 0.6), z + Math.sin(a) * u * r);
      o.rotation.set((rnd() - 0.5) * 1.9, rnd() * PI * 2, rnd() * 6);
      o.scale.setScalar(size * (0.7 + rnd() * 0.7));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      // Shaded inside and below, bright on the moonlit crown.
      c.setScalar(0.42 + 0.58 * T.MathUtils.clamp(0.45 + h * 0.9 + u * 0.25, 0, 1));
      mesh.setColorAt(i++, c);
    }
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}
function trunk(k: Kit, m: Mat, points: [number, number, number][], r0: number, r1: number) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const g = new T.TubeGeometry(curve, 14, 1, 9);
  const p = g.attributes.position;
  const c = new T.Vector3();
  for (let i = 0; i <= 14; i++) {
    curve.getPointAt(i / 14, c);
    const r = T.MathUtils.lerp(r0, r1, i / 14) * (1 + (i === 0 ? 0.35 : 0));
    for (let j = 0; j <= 9; j++) {
      const q = i * 10 + j;
      const rr = r * (1 + 0.14 * Math.sin(j * 2.1 + i * 0.7));
      p.setXYZ(q, c.x + (p.getX(q) - c.x) * rr, c.y + (p.getY(q) - c.y) * rr, c.z + (p.getZ(q) - c.z) * rr);
    }
  }
  g.computeVertexNormals();
  k.add(m, g);
}

/** The same sheet seen from below. Copy before `add`, which transforms in place. */
function under(g: T.BufferGeometry) {
  const u = g.clone(),
    i = u.index!,
    n = u.attributes.normal;
  for (let k = 0; k < i.count; k += 3) {
    const a = i.getX(k);
    i.setX(k, i.getX(k + 1));
    i.setX(k + 1, a);
  }
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  return u;
}
/** Hipped roof with swept eaves. */
function roof(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, inset = 0.45, curl = 0.35, tile: Mat = mat.tile) {
  const N = 10;
  const slope = (along: number, across: number, ry: number, ridge: number) => {
    const g = new T.PlaneGeometry(1, 1, N, 7);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2,
        t = 0.5 - p.getY(i); // 0 ridge, 1 eave
      const half = T.MathUtils.lerp(ridge, along, t);
      const up = curl * t ** 3 * Math.abs(u) ** 3.2;
      p.setXYZ(i, u * half, h * (1 - t) ** 1.35 + up, across * t);
      uv.setXY(i, (u * half) * 0.9, t * across * 0.75);
    }
    g.computeVertexNormals();
    k.add(mat.dark, under(g), x, y - 0.09, z, { ry, uv: [1, 1] });
    k.add(tile, g, x, y, z, { ry, uv: [1, 1] });
  };
  const long = w >= d;
  const L = (long ? w : d) / 2,
    S = (long ? d : w) / 2;
  const ridge = Math.max(0.05, L - S * (1 - inset));
  const turn = long ? 0 : PI / 2;
  slope(L, S, turn, ridge);
  slope(L, S, turn + PI, ridge);
  for (const s of [1, -1]) {
    // Hip ends meet the ridge ends.
    const g = new T.PlaneGeometry(1, 1, N, 7);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2,
        t = 0.5 - p.getY(i);
      const up = curl * t ** 3 * Math.abs(u) ** 3.2;
      p.setXYZ(i, u * S * t, h * (1 - t) ** 1.35 + up, T.MathUtils.lerp(ridge, L, t));
      uv.setXY(i, u * S * t * 0.9, t * (L - ridge) * 0.75);
    }
    g.computeVertexNormals();
    k.add(mat.dark, under(g), x, y - 0.09, z, { ry: turn + (s > 0 ? PI / 2 : -PI / 2), uv: [1, 1] });
    k.add(tile, g, x, y, z, { ry: turn + (s > 0 ? PI / 2 : -PI / 2), uv: [1, 1] });
  }
  const c = Math.cos(turn),
    q = Math.sin(turn);
  k.box(mat.ridge, x, y + h + 0.07, z, long ? ridge * 2 + 0.3 : 0.24, 0.2, long ? 0.24 : ridge * 2 + 0.3);
  for (const s of [-1, 1]) {
    k.box(mat.ridge, x + s * (ridge + 0.1) * c, y + h + 0.24, z - s * (ridge + 0.1) * q, 0.2, 0.36, 0.2);
    k.oval(mat.brass, x + s * (ridge + 0.1) * c, y + h + 0.46, z - s * (ridge + 0.1) * q, 0.06, 0.12, 0.06, {}, 8);
  }
}
const paperGlow = (c: number, g: number, s: "washi" | "bamboo" = "washi"): Mat => ({ c, s, r: 0.9, g });

export function mansion(scene: T.Scene) {
  dice = 7;
  const lamps: Lamp[] = [];
  const room = new Kit(),
    props = new Kit(),
    over = new Kit();
  const walls: Wall[] = [];
  const cells: [number, number][] = [
    [0, 0], [-6, 6], [0, 6], [6, 6], [-6, 12], [0, 12],
    [6, 12], [-6, 18], [0, 18], [6, 18], [0, 24], [0, 30],
  ];
  const exists = (x: number, d: number) => cells.some(([a, b]) => a === x && b === d);

  function lantern(k: Kit, x: number, y: number, z: number, scale = 1, power = 1) {
    const paper = paperGlow(0xffa663, 2.1 * power);
    k.turn(paper, [[0.09, -0.24], [0.155, -0.17], [0.175, 0], [0.155, 0.17], [0.09, 0.24]].map((p) => p.map((v) => v * scale)), x, y, z, {}, 16);
    for (let i = -2; i <= 2; i++)
      k.add(mat.ink, new T.TorusGeometry((0.176 - Math.abs(i) * 0.009) * scale, 0.004, 4, 16), x, y + i * 0.075 * scale, z, { rx: PI / 2 });
    for (const s of [-1, 1]) k.rod(mat.ink, x, y + s * 0.26 * scale, z, 0.1 * scale, 0.1 * scale, 0.05, {}, 12);
  }
  const light = (x: number, y: number, z: number, c: number, power: number) => lamps.push({ x, y, z, c, power });

  type Zone = "cell" | "hall" | "store" | "study" | "court" | "blade" | "gate";
  const zone = (x: number, d: number): Zone =>
    d === 0 ? "cell" : d === 18 ? "court" : d === 24 ? "blade" : d === 30 ? "gate" : x < 0 ? "store" : x > 0 ? "study" : "hall";

  function wall(x: number, d: number, side: boolean, gap: boolean, z: Zone) {
    const g = new T.Group();
    g.position.set(x, 0, -d);
    if (side) g.rotation.y = PI / 2;
    scene.add(g);
    walls.push({ g, x, d, side, gap });
    const k = new Kit(),
      paper = new Kit();
    for (const s of [-1, 1]) {
      const w = gap ? 1.73 : 3,
        mid = s * (3 - w / 2);
      const post = s * (gap ? 1.3 : 2.92);
      k.box(mat.dark, post, 1.75, 0, 0.2, 3.5, 0.24, { bevel: 0.02 });
      if (gap) k.box(mat.dark, s * 2.92, 1.75, 0, 0.18, 3.5, 0.22, { bevel: 0.02 });
      for (const y of [0.16, 2.5]) k.box(mat.brass, post, y, 0, 0.215, 0.09, 0.255, { bevel: 0.01 });
      if (z === "cell") {
        // Prison: rough plaster above dressed stone, iron-strapped timber.
        k.box(mat.plaster, mid, 2.1, 0, w, 2.75, 0.16, { shade: 0.3 });
        for (let i = 0; i < Math.round(w / 0.75); i++)
          for (let r = 0; r < 2; r++)
            k.box(mat.stone, mid - w / 2 + 0.375 + i * 0.75 + (r % 2 ? 0.12 : 0), 0.18 + r * 0.35, 0, 0.72, 0.33, 0.27, { bevel: 0.03 });
        k.box(mat.beam, mid, 0.78, 0, w, 0.12, 0.26);
      } else {
        const court = z === "court" || z === "blade" || z === "gate";
        // Panelled skirting, papered screens, carved transom.
        k.box(mat.board, mid, 0.3, 0, w, 0.5, 0.07, { shade: 0.35 });
        for (let i = 0; i <= Math.round(w / 0.42); i++)
          k.box(mat.beam, mid - w / 2 + i * (w / Math.round(w / 0.42)), 0.3, 0, 0.03, 0.5, 0.1);
        k.box(mat.beam, mid, 0.03, 0, w, 0.08, 0.2);
        k.box(mat.beam, mid, 0.57, 0, w, 0.07, 0.13);
        const panels = gap ? 2 : 3,
          pw = w / panels;
        for (let i = 0; i < panels; i++) {
          const px = mid - w / 2 + pw * (i + 0.5);
          // Lamps burn behind only some of the screens.
          const lit = ((Math.round(x * 3 + d * 5 + i * 2 + (s > 0 ? 1 : 0)) % 5) + 5) % 5;
          const warm = court ? [0x46507e, 0x3f4a7a, 0xe0a878, 0x434d7c, 0x39446f][lit] : [0xffcb94, 0xb8967a, 0xf2bd84, 0x8c7668, 0xd8ac80][lit];
          const glow = court ? [0.16, 0.12, 0.5, 0.14, 0.1][lit] : [0.62, 0.16, 0.5, 0.08, 0.32][lit];
          const art = !gap && (z === "study" || z === "hall") && i === 1;
          if (z === "study" && side && !gap) {
            k.box(mat.gilt, px, 1.52, 0, pw - 0.06, 1.8, 0.03);
          } else {
            paper.box(paperGlow(warm, glow, art ? "bamboo" : "washi"), px, 1.52, 0, pw - 0.06, 1.84, 0.02, { fit: art, bevel: 0.002, shade: 0.35 });
            for (let q = 1; q < 4; q++) k.box(mat.beam, px - pw / 2 + (q * pw) / 4, 1.52, 0, 0.014, 1.84, 0.034, { bevel: 0.003 });
            for (let q = 1; q < 7; q++) k.box(mat.beam, px, 0.6 + q * 0.262, 0, pw, 0.014, 0.034, { bevel: 0.003 });
          }
          for (const e of [-1, 1]) k.box(mat.beam, px + e * (pw / 2 - 0.02), 1.52, 0, 0.045, 1.9, 0.07, { bevel: 0.006 });
        }
        k.box(mat.beam, mid, 2.5, 0, w, 0.12, 0.18);
        // Transom: diagonal lattice against dark plaster.
        k.box({ ...mat.plaster, c: court ? 0x3d3f58 : 0x5d4a40 }, mid, 2.98, 0, w, 0.86, 0.05);
        for (let i = 0; i < Math.round(w / 0.17); i++)
          for (const e of [-1, 1]) k.box(mat.dark, mid - w / 2 + 0.085 + i * 0.17, 2.78, 0, 0.014, 0.52, 0.07, { rz: e * 0.55, bevel: 0.003 });
        k.box(mat.beam, mid, 3.05, 0, w, 0.06, 0.12);
      }
    }
    if (gap) {
      k.box(mat.dark, 0, 2.62, 0, 2.6, 0.24, 0.26, { bevel: 0.02 });
      k.box(mat.brass, 0, 2.62, 0, 0.2, 0.2, 0.275, { rz: PI / 4 });
      if (z !== "cell") {
        k.box({ ...mat.plaster, c: 0x4a3a35 }, 0, 3.1, 0, 2.5, 0.72, 0.05);
        for (let i = -7; i <= 7; i++) k.box(mat.dark, i * 0.17, 3.08, 0, 0.022, 0.66, 0.09, { bevel: 0.003 });
      }
    }
    k.box(mat.dark, 0, 3.52, 0, 6, 0.2, 0.32);
    k.build(g, false);
    if (z !== "cell" && !(z === "study" && side && !gap)) paper.build(g, false);
  }

  for (const [x, d] of cells) {
    const z = zone(x, d),
      yard = z === "court";
    if (!yard) {
      room.box({ ...mat.board, c: 0x2c1a17 }, x, 3.78, -d, 6, 0.08, 6);
      for (let i = -3; i <= 3; i++) room.box(mat.dark, x + i * 0.98, 3.68, -d, 0.09, 0.14, 6);
      for (const t of [-2.95, -1, 1, 2.95]) room.box(mat.dark, x, 3.6, -d + t, 6, 0.2, 0.18, { bevel: 0.02 });
      over.box({ ...mat.dark }, x, 3.9, -d, 6.3, 0.1, 6.3);
    }
    if (z === "cell")
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) room.box(mat.stone, x - 2.5 + i, -0.08 + rnd() * 0.012, -d - 2.5 + j, 0.985, 0.16, 0.985, { bevel: 0.02 });
    else if (yard) room.box(mat.gravel, x, -0.08, -d, 6, 0.14, 6, { bevel: 0.001 });
    else if (z === "study") {
      // Half-and-whole mat layout.
      for (const [mx, mz, w, h] of [[-2, -2, 2, 2], [0.5, -2.25, 3, 1.5], [2.5, -2, 1, 2], [-2, 0.5, 2, 3], [0.5, -0.5, 3, 2], [2.5, 0.75, 1, 3.5], [0, 1.25, 2, 1.5], [1.5, 1.25, 1, 1.5], [-0.5, 2.5, 5, 1], [2.5, 2.75, 1, 0.5]] as number[][]) {
        room.box(mat.tatami, x + mx, -0.05, -d + mz, w - 0.01, 0.1, h - 0.01, { bevel: 0.004 });
        for (const s of [-1, 1])
          if (w > h) room.box(mat.hem, x + mx, 0.001, -d + mz + s * (h / 2 - 0.035), w - 0.02, 0.006, 0.055, { bevel: 0.001 });
          else room.box(mat.hem, x + mx + s * (w / 2 - 0.035), 0.001, -d + mz, 0.055, 0.006, h - 0.02, { bevel: 0.001 });
      }
    } else
      for (let i = 0; i < 20; i++) {
        const cut = 0.8 + rnd() * 4.4;
        for (const [c, w] of [[cut / 2 - 3, cut], [cut / 2, 6 - cut]])
          room.box(i % 3 ? mat.floor : mat.floor2, x + c, -0.06, -d - 2.85 + i * 0.3, w - 0.006, 0.12, 0.294, { bevel: 0.006 });
      }
    if (!exists(x - 6, d)) wall(x - 3, d, true, false, z);
    if (!exists(x, d - 6)) wall(x, d - 3, false, false, z);
    if (!yard || x === 6) wall(x + 3, d, true, exists(x + 6, d), z);
    if (d === 30) wall(0, 33, false, true, "gate");
    else
      wall(x, d + 3, false, exists(x, d + 6) && !(yard && x !== 0) && !(d === 12 && x !== 0), z === "cell" ? "hall" : z === "court" ? "blade" : d === 12 ? "court" : z);
  }

  // --- Cell ---------------------------------------------------------------
  // One barred opening lets the moon in; it is the only cold light indoors.
  const window_ = new Kit();
  for (let i = 0; i < 6; i++) window_.box(mat.iron, 2.9, 2.35, -0.95 + i * 0.22 - 0.0, 0.05, 0.95, 0.05);
  window_.box(mat.beam, 2.88, 1.83, -0.4, 0.22, 0.12, 1.5);
  window_.box(mat.beam, 2.88, 2.87, -0.4, 0.22, 0.12, 1.5);
  for (const s of [-1, 1]) window_.box(mat.beam, 2.88, 2.35, -0.4 + s * 0.72, 0.22, 1.1, 0.12);
  window_.box({ c: 0xb8d4ff, g: 2.6 }, 2.915, 2.35, -0.4, 0.01, 0.94, 1.36);
  window_.build(scene, false);
  const cage = new T.Group();
  cage.position.set(0.88, 0, 0);
  scene.add(cage);
  const ck = new Kit();
  // Front and the side toward the corridor rise as one frame.
  for (let i = 0; i <= 8; i++) ck.box(mat.beam, -1.05 + i * 0.2625, 1.4, 0, 0.075, 2.8, 0.09, { bevel: 0.012 });
  for (let i = 1; i <= 7; i++) ck.box(mat.beam, -1.05, 1.4, -i * 0.27, 0.09, 2.8, 0.075, { bevel: 0.012 });
  for (const y of [0.12, 0.95, 1.8, 2.7]) {
    ck.box(mat.dark, 0, y, 0, 2.2, 0.1, 0.13, { bevel: 0.015 });
    ck.box(mat.dark, -1.05, y, -0.97, 0.13, 0.1, 1.95, { bevel: 0.015 });
    for (const q of [-1.05, 0, 1.05]) ck.box(mat.iron, q, y, 0, 0.13, 0.13, 0.15, { bevel: 0.01 });
  }
  ck.box(mat.iron, -0.62, 0.95, 0.1, 0.17, 0.2, 0.07, { bevel: 0.02 });
  ck.add(mat.brass, new T.TorusGeometry(0.055, 0.014, 6, 14, PI), -0.62, 1.05, 0.1);
  for (let i = 0; i <= 8; i++) ck.box(mat.beam, -1.05 + i * 0.2625, 1.4, -1.98, 0.075, 2.8, 0.075, { bevel: 0.012 });
  for (const y of [0.12, 0.95, 1.8, 2.7]) ck.box(mat.dark, 0, y, -1.98, 2.2, 0.09, 0.12);
  ck.build(cage);
  for (let i = 0; i <= 7; i++) props.box(mat.beam, 1.93, 1.4, -0.04 - i * 0.277, 0.075, 2.8, 0.075, { bevel: 0.012 });
  for (const y of [0.12, 0.95, 1.8, 2.7]) {
    props.box(mat.dark, 1.93, y, -0.98, 0.12, 0.09, 2);
  }
  // Straw, a broken bowl, chains.
  for (let i = 0; i < 90; i++) {
    const a = rnd() * PI * 2,
      r = Math.sqrt(rnd());
    props.box({ c: 0x9b8248, s: "tatami", r: 1 }, 0.98 + Math.cos(a) * r * 0.78, 0.012 + rnd() * 0.02, -0.95 + Math.sin(a) * r * 0.8, 0.3 + rnd() * 0.2, 0.008, 0.012, { ry: rnd() * 6, bevel: 0.001 });
  }
  props.turn({ c: 0x54443c, r: 0.5, s: "stone" }, [[0.03, 0], [0.05, 0.01], [0.085, 0.06], [0.08, 0.06], [0.04, 0.015]], 1.62, 0.01, -0.4);
  for (let i = 0; i < 9; i++) props.add(mat.iron, new T.TorusGeometry(0.03, 0.009, 5, 10), -2.84, 2.2 - i * 0.05, -0.8, { ry: i % 2 ? 0 : PI / 2 });
  // Oil lamp on a stand: warmth on the rescuer's side.
  props.rod(mat.iron, -2.2, 0.5, 1.6, 0.015, 0.02, 1, {}, 8);
  props.rod(mat.iron, -2.2, 0.02, 1.6, 0.05, 0.17, 0.04, {}, 12);
  props.turn(mat.iron, [[0.02, 0], [0.12, 0.05], [0.115, 0.06]], -2.2, 1, 1.6);
  light(-2.1, 1.25, 1.5, 0xff8438, 7);

  // --- Hall and wings -------------------------------------------------------
  for (const [x, z] of [[-2.35, -3.5], [2.35, -3.5], [-2.35, -8.5], [2.35, -8.5], [2.3, -14.4], [-2.3, -14.4], [-2.35, -9.6], [2.35, -9.6]]) {
    lantern(props, x, 2.05, z);
    props.box(mat.dark, x, 2.52, z, 0.05, 0.42, 0.05);
    light(x * 0.93, 1.95, z, 0xffa86c, 9);
  }
  // Umbrella stand, vase alcove; asymmetry in an otherwise strict room.
  props.box(mat.dark, -2.55, 0.22, -6, 0.5, 0.44, 1.3, { bevel: 0.02 });
  props.turn({ c: 0x23475a, r: 0.22, s: "stone" }, [[0.07, 0], [0.13, 0.08], [0.16, 0.2], [0.11, 0.34], [0.05, 0.4], [0.075, 0.46]], -2.55, 0.44, -5.75);
  for (let i = 0; i < 5; i++) props.rod(mat.bark, -2.55 + Math.sin(i * 2) * 0.12, 1.1 + i * 0.07, -5.75 + Math.cos(i * 2) * 0.1, 0.004, 0.009, 0.75, { rz: Math.sin(i * 2) * 0.35, rx: Math.cos(i * 2) * 0.3 }, 5);
  // Archive: chests, bales and shelving close in around the trap.
  for (const [x, z, w, h, r] of [[-8.25, -3.9, 1.1, 0.78, 0], [-8.2, -4.95, 1.2, 0.62, 0.08], [-8.3, -3.95, 0.85, 0.55, 0], [-4.1, -3.7, 1, 0.7, 0], [-8.25, -13.4, 1.1, 0.8, 0], [-8.2, -14.3, 0.9, 0.6, 0.1]] as number[][]) {
    const y = z === -3.95 ? 0.78 : 0;
    props.box(mat.floor2, x, y + h / 2, z, w, h, 0.8, { ry: r, bevel: 0.02 });
    for (const s of [-1, 1]) props.box(mat.iron, x + s * w * 0.36, y + h / 2, z, 0.07, h + 0.015, 0.82, { ry: r, bevel: 0.006 });
    props.box(mat.brass, x, y + h * 0.62, z + 0.41, 0.14, 0.16, 0.02, { ry: r, bevel: 0.01 });
  }
  for (const [x, z, y] of [[-8.3, -6.6, 0.3], [-8.3, -7.3, 0.3], [-8.3, -6.95, 0.8]]) {
    props.rod({ c: 0x9a8145, s: "tatami", r: 1 }, x, y, z, 0.29, 0.29, 0.85, { rz: PI / 2 }, 16);
    for (const s of [-0.26, 0, 0.26]) props.add({ c: 0x5a4524, s: "cloth" }, new T.TorusGeometry(0.295, 0.018, 5, 18), x + s, y, z, { ry: PI / 2 });
  }
  for (let r = 0; r < 4; r++) {
    props.box(mat.dark, -8.55, 0.5 + r * 0.6, -11, 0.5, 0.05, 2.6);
    for (let i = 0; i < 9; i++) {
      const s = 0.1 + rnd() * 0.07;
      props.rod({ c: [0xb9a57c, 0x8c3029, 0x34506a, 0xa98f55][(rnd() * 4) | 0], s: "washi", r: 0.9 }, -8.52, 0.53 + r * 0.6 + s / 2, -12.1 + i * 0.27, s / 2, s / 2, 0.42, { rz: PI / 2 }, 10);
    }
  }
  for (const s of [-1, 1]) props.box(mat.dark, -8.55, 1.25, -11 + s * 1.3, 0.5, 2.5, 0.06);
  light(-8, 1.7, -5.7, 0xff9a55, 6);
  props.turn({ c: 0xffa659, s: "washi", g: 2.2 }, [[0.11, 0], [0.12, 0.05], [0.12, 0.44], [0.1, 0.46]], -8.1, 0.02, -5.7, {}, 4);
  light(-7.4, 1.4, -12.6, 0xff8a48, 6);
  lantern(props, -7.6, 2.05, -14.6);
  // Study: writing desk, screen, and a floor lamp by the painted door.
  props.box(mat.lacquer, 4.1, 0.32, -4.2, 1.1, 0.05, 0.5, { bevel: 0.012 });
  for (const s of [-1, 1]) props.box(mat.lacquer, 4.1 + s * 0.48, 0.16, -4.2, 0.05, 0.3, 0.46);
  props.box({ c: 0xefe4cc, s: "washi", r: 1 }, 4.0, 0.352, -4.2, 0.36, 0.006, 0.26, { ry: 0.1, bevel: 0.001 });
  props.rod(mat.ink, 4.32, 0.39, -4.12, 0.03, 0.035, 0.06, {}, 10);
  for (const [x, z, power] of [[8.3, -8.1, 11], [3.8, -8.2, 8], [8.35, -14.2, 9]]) {
    props.box(mat.ink, x, 0.04, z, 0.36, 0.07, 0.36);
    props.box(paperGlow(0xffb25e, 2.1), x, 0.46, z, 0.27, 0.74, 0.27);
    for (const a of [-1, 1]) for (const b of [-1, 1]) props.box(mat.ink, x + a * 0.145, 0.46, z + b * 0.145, 0.022, 0.82, 0.022, { bevel: 0.004 });
    props.box(mat.ink, x, 0.87, z, 0.33, 0.03, 0.33);
    light(x + (x > 6 ? -0.25 : 0.25), 0.95, z + 0.25, 0xffa050, power);
  }
  // Folding gold screen with pine, set in the corner.
  const pineArt = picture(1024, 320, (g) => {
    g.fillStyle = "#c08f3e";
    g.fillRect(0, 0, 1024, 320);
    dice = 5;
    for (let i = 0; i < 220; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? "255,215,130" : "130,86,30"},${rnd() * 0.16})`;
      g.fillRect(((rnd() * 22) | 0) * 48, ((rnd() * 7) | 0) * 48, 47, 47);
    }
    g.lineCap = "round";
    g.strokeStyle = "#2c1a14";
    for (const [x, w] of [[180, 30], [780, 24]]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, 330);
      g.bezierCurveTo(x + 70, 240, x - 80, 190, x + 60, 110);
      g.stroke();
      g.lineWidth = w * 0.5;
      g.beginPath();
      g.moveTo(x + 5, 190);
      g.quadraticCurveTo(x + 120, 170, x + 210, 120);
      g.stroke();
    }
    for (const [x, y, r] of [[230, 90, 95], [120, 120, 70], [390, 110, 80], [840, 90, 90], [990, 110, 74], [720, 130, 66]]) {
      for (let i = 0; i < 150; i++) {
        const a = rnd() * 7,
          q = Math.sqrt(rnd());
        g.strokeStyle = ["#1f3f30", "#2f5a3c", "#16302a"][i % 3];
        g.lineWidth = 2.5;
        const px = x + Math.cos(a) * q * r,
          py = y + Math.sin(a) * q * r * 0.38;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + (rnd() - 0.5) * 22, py - 14 * rnd() - 5);
        g.stroke();
      }
    }
    g.fillStyle = "#c0392bcc";
    g.beginPath();
    g.arc(560, 90, 42, 0, 7);
    g.fill();
  });
  const fold = new T.PlaneGeometry(3.6, 1.15, 6, 1);
  for (let i = 0; i < fold.attributes.position.count; i++) fold.attributes.position.setZ(i, (i % 7) % 2 ? 0.14 : -0.1);
  fold.computeVertexNormals();
  const screen = new T.Mesh(fold.toNonIndexed(), new T.MeshStandardMaterial({ map: pineArt, roughness: 0.45, metalness: 0.35, side: T.DoubleSide }));
  screen.geometry.computeVertexNormals();
  screen.position.set(6, 0.6, -14.62);
  screen.receiveShadow = true;
  scene.add(screen);

  // --- Mechanisms -----------------------------------------------------------
  const spikes = new T.Group();
  spikes.position.set(-6, 0, -9);
  scene.add(spikes);
  const sk = new Kit();
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 0, 1]) {
      const x = i * 0.27 - 1.08 + (s ? 0 : 0.13),
        h = 2.15 + rnd() * 0.35;
      const tilt = { rz: (rnd() - 0.5) * 0.1, rx: s * 0.05 };
      sk.rod(mat.bamboo, x, -h / 2 - 0.12, s * 0.4, 0.043, 0.05, h, tilt, 9);
      for (const q of [0.35, 0.95, 1.55]) sk.add({ ...mat.bamboo, c: 0x5e6b33 }, new T.TorusGeometry(0.047, 0.007, 5, 10), x, -q, s * 0.4, { rx: PI / 2 });
      sk.add({ c: 0xe8dfae, s: "timber", r: 0.5 }, new T.CylinderGeometry(0.003, 0.043, 0.3, 9), x, 0.02, s * 0.4, tilt);
      room.rod(mat.ink, x - 6, 0.0015, -9 + s * 0.4, 0.07, 0.07, 0.006, {}, 10);
    }
  sk.build(spikes);
  const grate = new T.Group();
  grate.position.set(0, 0, -9);
  scene.add(grate);
  const gk = new Kit();
  for (let i = -5; i <= 5; i++) gk.box(mat.iron, i * 0.23, 1.25, 0, 0.055, 2.5, 0.055, { bevel: 0.012 });
  for (const y of [0.35, 1.25, 2.15]) gk.box(mat.iron, 0, y, 0, 2.5, 0.09, 0.075, { bevel: 0.01 });
  for (let i = -5; i <= 5; i++) for (const y of [0.35, 1.25, 2.15]) gk.oval(mat.brass, i * 0.23, y, 0.045, 0.022, 0.022, 0.012, {}, 8);
  gk.add(mat.iron, new T.TorusGeometry(0.19, 0.035, 8, 22), 0, 1.25, 0.07);
  gk.build(grate);
  // Painted moon door on a hidden pivot.
  const panel = new T.Group();
  panel.position.set(7.24, 0, -9);
  scene.add(panel);
  const moonArt = picture(512, 560, (g) => {
    const bg = g.createLinearGradient(0, 0, 0, 560);
    bg.addColorStop(0, "#131a3a");
    bg.addColorStop(0.7, "#26305c");
    bg.addColorStop(1, "#3c3a5e");
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 560);
    dice = 23;
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(228,184,96,${rnd() * 0.5})`;
      g.fillRect(rnd() * 512, rnd() ** 2 * 560, 2 + rnd() * 5, 2 + rnd() * 5);
    }
    const m = g.createRadialGradient(330, 190, 40, 330, 190, 124);
    m.addColorStop(0, "#fff3cc");
    m.addColorStop(0.9, "#f0c878");
    m.addColorStop(1, "#d9a24e");
    g.fillStyle = m;
    g.beginPath();
    g.arc(330, 190, 122, 0, 7);
    g.fill();
    g.fillStyle = "#e9c98422";
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(120 + i * 110, 300 + i * 46, 230, 15, 0, 0, 7);
      g.fill();
    }
    g.lineCap = "round";
    g.strokeStyle = "#1d1216";
    const twig = (x: number, y: number, a: number, l: number, w: number) => {
      if (l < 14) return;
      const x2 = x + Math.cos(a) * l,
        y2 = y + Math.sin(a) * l;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + x2) / 2 + 8, (y + y2) / 2 - 10, x2, y2);
      g.stroke();
      if (l < 62)
        for (let i = 0; i < 4; i++) {
          const px = x2 + (rnd() - 0.5) * 34,
            py = y2 + (rnd() - 0.5) * 34;
          g.fillStyle = ["#e0525c", "#f0888a", "#fbd0c8"][(rnd() * 3) | 0];
          for (let k = 0; k < 5; k++) {
            g.beginPath();
            g.ellipse(px + Math.cos(k * 1.257) * 5, py + Math.sin(k * 1.257) * 5, 5, 3.6, k * 1.257, 0, 7);
            g.fill();
          }
        }
      twig(x2, y2, a - 0.35 - rnd() * 0.35, l * 0.7, w * 0.62);
      twig(x2, y2, a + 0.3 + rnd() * 0.4, l * 0.66, w * 0.58);
    };
    twig(20, 560, -1.05, 145, 24);
  });
  const pk = new Kit();
  pk.box(mat.ink, -1.24, 1.25, 0, 2.48, 2.5, 0.08);
  for (const y of [0.04, 2.46]) pk.box(mat.brass, -1.24, y, 0, 2.48, 0.07, 0.11);
  for (const x of [-0.04, -2.44]) pk.box(mat.brass, x, 1.25, 0, 0.07, 2.5, 0.11);
  pk.build(panel);
  for (const s of [1, -1]) {
    const art = new T.Mesh(new T.PlaneGeometry(2.34, 2.36), new T.MeshStandardMaterial({ map: moonArt, roughness: 0.6, emissive: 0xffffff, emissiveMap: moonArt, emissiveIntensity: 0.16 }));
    art.position.set(-1.24, 1.25, s * 0.043);
    art.rotation.y = s > 0 ? 0 : PI;
    art.receiveShadow = true;
    panel.add(art);
  }

  // --- Courtyard --------------------------------------------------------------
  const yard = new Kit();
  function stoneLantern(x: number, z: number, h = 1) {
    yard.rod(mat.stone, x, 0.06, z, 0.24, 0.3, 0.14, {}, 6);
    yard.rod(mat.stone, x, 0.42 * h, z, 0.09, 0.12, 0.72 * h, {}, 8);
    yard.rod(mat.stone, x, 0.8 * h, z, 0.24, 0.13, 0.1, {}, 6);
    yard.box(paperGlow(0xffa24a, 3), x, 0.98 * h, z, 0.19, 0.22, 0.19);
    for (const a of [-1, 1]) for (const b of [-1, 1]) yard.box(mat.stone, x + a * 0.12, 0.98 * h, z + b * 0.12, 0.07, 0.26, 0.07);
    yard.turn(mat.stone, [[0.33, 1.1 * h], [0.34, 1.14 * h], [0.17, 1.24 * h], [0.06, 1.34 * h], [0.07, 1.4 * h], [0.001, 1.47 * h]], x, 0, z, {}, 6);
    light(x, 0.98 * h, z, 0xffb273, 6);
  }
  for (const [x, z, h] of [[-1.95, -15.7, 1], [1.95, -20.4, 1], [5.6, -15.9, 1.15], [-5.4, -20.2, 1.1], [7.9, -19.6, 0.9]]) stoneLantern(x, z, h);
  for (let i = 0; i < 9; i++) yard.oval(mat.stone, -0.15 + Math.sin(i * 1.9) * 0.24, -0.01, -15.3 - i * 0.68, 0.36 + rnd() * 0.08, 0.045, 0.27, { ry: rnd() * 2 }, 10);
  // Dry landscape: islands of rock and moss in raked gravel.
  for (const [x, z, s] of [[-4.2, -16.6, 1], [-3.5, -17.1, 0.6], [4.6, -20.1, 0.9], [5.3, -19.9, 0.5], [-7.7, -16.3, 1.15], [3.3, -15.75, 0.5]]) {
    const rock = new T.IcosahedronGeometry(0.42 * s, 2);
    const p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = 1 + 0.24 * Math.sin(p.getX(i) * 9 + z) * Math.cos(p.getZ(i) * 8 + x) + 0.12 * Math.sin(p.getY(i) * 17);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 1.25, p.getZ(i) * f);
    }
    rock.computeVertexNormals();
    yard.add(mat.stone, rock, x, 0.16 * s, z, { ry: x });
    yard.oval(mat.moss, x + 0.1, -0.03, z, 0.85 * s, 0.1, 0.62 * s, { ry: x }, 16);
    for (let r = 1; r < 4; r++) yard.add({ ...mat.gravel, c: 0x8f97b8 }, new T.TorusGeometry(0.72 * s + r * 0.17, 0.018, 4, 44), x + 0.1, -0.008, z, { rx: PI / 2, ry: 0, sy: 0.8 });
  }
  // Leaning pine.
  trunk(yard, mat.bark, [[-7.2, -0.1, -19.6], [-6.9, 0.8, -19.5], [-7.3, 1.7, -19.2], [-6.6, 2.7, -19], [-5.9, 3.4, -18.9]], 0.17, 0.05);
  trunk(yard, mat.bark, [[-7.25, 1.6, -19.2], [-7.9, 2.1, -18.7], [-8.3, 2.3, -18.2]], 0.075, 0.025);
  trunk(yard, mat.bark, [[-6.7, 2.55, -19], [-5.9, 2.6, -18.5], [-5.2, 2.5, -18.1]], 0.07, 0.02);
  const pine = foliage("pine"),
    cherry = foliage("cherry");
  scatter(scene, pine, [[-5.9, 3.5, -18.9, 1, 46], [-8.3, 2.4, -18.2, 0.75, 30], [-5.1, 2.6, -18, 0.75, 30], [-7.1, 2.9, -19.5, 0.8, 26]], 0.85, 0.16);
  yard.build(scene);
  // Eaves turn the wall tops into a building.
  const eave = (z: number, face: number) => {
    const g = new T.PlaneGeometry(18.6, 1, 30, 5);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i);
      p.setXYZ(i, p.getX(i), 0.85 * (1 - t) ** 1.3 + 3.58, t * 1.25 - 0.2);
      uv.setXY(i, p.getX(i) * 0.9, t);
    }
    g.computeVertexNormals();
    over.add(mat.dark, under(g), 0, -0.06, z, { ry: face, uv: [1, 1] });
    over.add(mat.tile, g, 0, 0, z, { ry: face, uv: [1, 1] });
    for (let i = 0; i < 31; i++) over.box(mat.dark, -9 + i * 0.6, 3.52, z + (face ? -1 : 1) * 0.45, 0.07, 0.09, 1.1);
    over.box(mat.beam, 0, 3.55, z + (face ? -1 : 1) * 0.98, 18.6, 0.06, 0.05);
  };
  eave(-15, PI);
  eave(-21, 0);

  // --- Pendulum room ------------------------------------------------------------
  const blade = new T.Group();
  blade.position.set(0, 3.62, -27);
  scene.add(blade);
  const bk = new Kit();
  bk.rod(mat.iron, 0, -1.1, 0, 0.038, 0.05, 2.2, {}, 10);
  for (const s of [-1, 1]) bk.box(mat.brass, 0, -1.1, s * 0.045, 0.026, 1.9, 0.02);
  // Crescent blade with a bright ground edge.
  const crescent = new T.Shape();
  crescent.absarc(0, 0, 0.86, PI * 1.12, PI * 1.88, false);
  crescent.absarc(0, 0.26, 0.74, PI * 1.84, PI * 1.16, true);
  bk.add({ c: 0xb9c8d6, s: "plain", r: 0.24, m: 0.92 }, new T.ExtrudeGeometry(crescent, { depth: 0.035, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.022, bevelSegments: 1, curveSegments: 28 }), 0, -1.72, -0.018);
  const edge = new T.TorusGeometry(0.885, 0.008, 5, 40, PI * 0.76);
  bk.add({ c: 0xf4fbff, r: 0.1, m: 0.4, g: 0.35 }, edge, 0, -1.72, 0, { rz: PI * 1.12 });
  bk.oval(mat.brass, 0, -2.2, 0, 0.13, 0.13, 0.1, {}, 16);
  for (const s of [-1, 1]) bk.add(mat.iron, new T.TorusGeometry(0.1, 0.02, 6, 18), 0, -2.2, s * 0.085);
  bk.build(blade);
  function gear(k: Kit, x: number, y: number, z: number, r: number, teeth: number, o: { ry?: number } = {}) {
    const s = new T.Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * PI * 2,
        q = i % 4 < 2 ? r : r * 0.86;
      if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      else s.moveTo(q, 0);
    }
    for (let i = 0; i < 5; i++) {
      const h = new T.Path();
      const a = (i / 5) * PI * 2;
      h.absarc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.19, 0, PI * 2, true);
      s.holes.push(h);
    }
    k.add(mat.brass, new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 8 }), x, y, z - 0.025, o);
    k.rod(mat.iron, x, y, z, r * 0.16, r * 0.16, 0.16, { rx: PI / 2, ...o }, 14);
  }
  // The visible train: axle wheel plus meshing idlers high on both walls.
  const wheel = new T.Group();
  wheel.position.set(0, 3.62, -27.16);
  scene.add(wheel);
  const wk = new Kit();
  gear(wk, 0, 0, 0, 0.4, 18);
  wk.build(wheel);
  const idlers = [[-0.72, 3.4, 0.38, 16], [0.74, 3.42, 0.4, 18], [-1.42, 3.25, 0.34, 14], [1.46, 3.28, 0.36, 16]].map(([x, y, r, t], i) => {
    const g = new T.Group();
    g.position.set(x, y - 0.1, -27.17 - (i % 2) * 0.02);
    scene.add(g);
    const k = new Kit();
    gear(k, 0, 0, 0, r, t);
    k.build(g);
    return { g, ratio: (i < 2 ? -1 : 1) * (0.4 / r) };
  });
  props.box(mat.dark, 0, 3.62, -27.1, 6, 0.26, 0.2, { bevel: 0.02 });
  // Scarred slot under the blade's path, edged in vermilion.
  props.box(mat.ink, 0, 0.004, -27, 5.6, 0.01, 0.22, { bevel: 0.002 });
  for (const s of [-1, 1]) {
    props.box(mat.lacquer, 0, 0.012, -27 + s * 0.17, 5.7, 0.03, 0.09, { bevel: 0.008 });
    for (const z of [-22.2, -25.1, -29.2]) {
      // Fire bowls: this room is lit from below.
      const x = s * 2.45;
      props.rod(mat.iron, x, 0.36, z, 0.03, 0.05, 0.72, {}, 8);
      props.rod(mat.iron, x, 0.02, z, 0.06, 0.2, 0.05, {}, 10);
      props.turn(mat.iron, [[0.04, 0], [0.19, 0.08], [0.24, 0.2], [0.22, 0.2], [0.1, 0.06]], x, 0.7, z);
      for (let i = 0; i < 5; i++) props.oval({ c: 0xff6a20, g: 2.2, s: "stone" }, x + Math.cos(i * 1.3) * 0.09, 0.83, z + Math.sin(i * 1.3) * 0.09, 0.07, 0.05, 0.06, {}, 6);
      light(x * 0.92, 1.12, z, 0xff6a2a, 11);
    }
  }
  const lever = new T.Group();
  lever.position.set(1.57, 0.92, -30.77);
  scene.add(lever);
  props.box(mat.dark, 1.57, 0.42, -30.77, 0.44, 0.84, 0.4, { bevel: 0.03 });
  for (const y of [0.1, 0.74]) props.box(mat.brass, 1.57, y, -30.77, 0.46, 0.06, 0.42);
  gear(props, 1.57, 0.48, -30.55, 0.15, 10);
  new Kit().rod(mat.iron, 0, 0.28, 0, 0.018, 0.024, 0.56, {}, 8).oval(mat.lacquer, 0, 0.58, 0, 0.06, 0.06, 0.06, {}, 14).add(mat.brass, new T.TorusGeometry(0.03, 0.01, 5, 12), 0, 0.51, 0, { rx: PI / 2 }).build(lever);

  // --- Gate -----------------------------------------------------------------
  const doors = [-1, 1].map((s) => {
    const hinge = new T.Group();
    hinge.position.set(s * 1.36, 0, -33);
    scene.add(hinge);
    const k = new Kit();
    const at = -s * 0.67;
    k.box(mat.lacquer, at, 1.27, 0, 1.33, 2.5, 0.1);
    for (const f of [-1, 1]) {
      for (const y of [0.2, 0.9, 1.6, 2.3]) {
        k.box(mat.iron, at, y, f * 0.055, 1.33, 0.12, 0.03);
        for (let i = 0; i < 6; i++) k.oval(mat.brass, at - 0.55 + i * 0.22, y, f * 0.075, 0.036, 0.036, 0.026, {}, 10);
      }
      k.add(mat.brass, new T.TorusGeometry(0.1, 0.018, 8, 20), -s * 1.18, 1.2, f * 0.1);
      k.oval(mat.brass, -s * 1.18, 1.31, f * 0.07, 0.05, 0.05, 0.03, {}, 10);
    }
    k.build(hinge);
    return hinge;
  });
  for (const s of [-1, 1]) {
    props.box(mat.red, s * 1.52, 1.9, -33.05, 0.3, 3.8, 0.34, { bevel: 0.03 });
    over.box(mat.red, s * 3.1, 1.75, -33.3, 0.3, 3.5, 0.3, { bevel: 0.03 });
    over.box({ ...mat.plaster, c: 0xa79a8a }, s * 5.2, 1.4, -33.2, 4.2, 2.8, 0.4, { shade: 0.35 });
    roof(over, s * 5.4, 2.8, -33.2, 4.6, 1.5, 0.5, 0.3, 0.1);
    lantern(over, s * 1.9, 2.1, -33.75, 1.35, 1.1);
    over.box(mat.dark, s * 1.9, 2.55, -33.6, 0.05, 0.3, 0.5);
    light(s * 1.9, 2, -34, 0xffa86c, 12);
  }
  over.box(mat.red, 0, 2.72, -33.3, 6.6, 0.3, 0.36, { bevel: 0.03 });
  over.box(mat.dark, 0, 3.15, -33.2, 6.4, 0.5, 0.2);
  over.box(mat.gilt, 0, 3.15, -33.32, 1.1, 0.4, 0.04);
  roof(over, 0, 3.55, -33.1, 9, 3.4, 1.35, 0.35, 0.5);
  // Rooflines, seen from above and when they look back.
  for (const [x, d, w, l] of [[0, 0, 7.4, 7.2], [-6, 9, 7.2, 13], [6, 9, 7.2, 13], [0, 9, 6.6, 13], [0, 27, 7.6, 12.6]]) roof(over, x, 3.92, -d, w, l, 1.7, 0.4, 0.32);
  // Keep, set back above the living quarters.
  const kx = -3.5,
    kz = -5;
  over.box(mat.stone, kx, 4.2, kz, 6.4, 2.6, 6);
  for (const [i, w] of [5.4, 4.2, 3].entries()) {
    const y = 5.4 + i * 2.1;
    over.box({ ...mat.plaster, c: 0xb8afa4 }, kx, y + 0.7, kz, w, 1.5, w * 0.86, { shade: 0.25 });
    over.box(mat.dark, kx, y + 0.12, kz, w + 0.06, 0.32, w * 0.86 + 0.06);
    for (let q = 0; q < 3 - (i > 1 ? 1 : 0); q++)
      for (const f of [-1, 1]) {
        const wx = kx + (q - (i > 1 ? 0.5 : 1)) * w * 0.29;
        over.box(paperGlow(0xffa552, i === 2 || q === 1 ? 2.2 : 0.35), wx, y + 0.86, kz + f * (w * 0.43 + 0.01), 0.42, 0.56, 0.03);
        for (let b = 0; b < 4; b++) over.box(mat.dark, wx - 0.15 + b * 0.1, y + 0.86, kz + f * (w * 0.43 + 0.035), 0.025, 0.58, 0.03);
      }
    roof(over, kx, y + 1.42, kz, w + 1.9, w * 0.86 + 1.8, i === 2 ? 1.25 : 0.75, i === 2 ? 0.5 : 0.1, 0.42);
  }

  // --- River, bridge, trees -----------------------------------------------------
  const garden = new Kit();
  for (let i = 0; i < 50; i++) {
    const d = 33.6 + i * 0.5;
    const slope = ground(d + 0.25) - ground(d - 0.25);
    garden.box({ ...mat.floor, c: i % 4 ? 0x6e2f28 : 0x612823, r: 0.42 }, 0, ground(d) - 0.075, -d, 3.5, 0.13, 0.485, { rx: Math.atan(slope / 0.5), bevel: 0.012 });
  }
  for (const s of [-1, 1]) {
    let last: T.Vector3[] | undefined;
    for (let i = 0; i <= 14; i++) {
      const d = 34.4 + i * 1.66,
        y = ground(d);
      garden.box(mat.red, s * 1.68, y + 0.42, -d, 0.12, 1, 0.12, { bevel: 0.018 });
      garden.turn(mat.brass, [[0.05, 0], [0.066, 0.03], [0.075, 0.09], [0.03, 0.16], [0.001, 0.2]], s * 1.68, y + 0.92, -d, {}, 12);
      const now = [0.76, 0.42].map((h) => new T.Vector3(s * 1.68, y + h, -d));
      if (last)
        for (const [q, a] of last.entries()) {
          const b = now[q],
            len = a.distanceTo(b);
          garden.box(mat.red, s * 1.68, (a.y + b.y) / 2, (a.z + b.z) / 2, q ? 0.06 : 0.095, q ? 0.07 : 0.09, len, { rx: Math.asin((b.y - a.y) / len), bevel: 0.012 });
        }
      last = now;
      if (i % 3 === 1) garden.box(mat.dark, s * 1.45, y - 1.1, -d, 0.24, 2.2, 0.24);
    }
  }
  // Banks.
  for (const s of [-1, 1]) {
    garden.oval(mat.moss, s * 8.5, -0.95, -35, 6.6, 1.15, 3.4, {}, 26);
    garden.oval(mat.moss, s * 13, -1.1, -44, 5.5, 1.5, 10, {}, 26);
    for (let i = 0; i < 9; i++) garden.oval(mat.stone, s * (3.2 + rnd() * 5), -0.75 + rnd() * 0.15, -36.4 - rnd() * 2.6, 0.3 + rnd() * 0.45, 0.28 + rnd() * 0.2, 0.3 + rnd() * 0.3, { ry: rnd() * 3 }, 9);
  }
  const clumps: Clump[] = [];
  for (const [x, z, h, r] of [[-5, -36, 5.2, 2.4], [5.6, -37, 5.6, 2.6], [-7.6, -41, 5.6, 2.8], [8.2, -43, 6, 2.9], [-8.6, -47.5, 6, 3], [9, -50, 6.2, 3], [-4.6, -33.8, 4.6, 1.6]]) {
    const s = Math.sign(-x);
    trunk(garden, mat.bark, [[x, -0.6, z], [x - s * 0.3, h * 0.28, z + 0.2], [x + s * 0.3, h * 0.52, z], [x + s * 0.9, h * 0.8, z - 0.3]], 0.3, 0.1);
    trunk(garden, mat.bark, [[x - s * 0.1, h * 0.4, z], [x - s * 1, h * 0.62, z + 0.6], [x - s * 1.7, h * 0.78, z + 0.9]], 0.13, 0.04);
    trunk(garden, mat.bark, [[x + s * 0.25, h * 0.5, z], [x + s * 1.5, h * 0.66, z + 0.4], [x + s * 2.5, h * 0.64, z + 0.7]], 0.12, 0.03);
    clumps.push([x + s * 0.8, h * 0.94, z - 0.3, r, 80], [x - s * 1.4, h * 0.84, z + 0.8, r * 0.7, 48], [x + s * 2, h * 0.76, z + 0.6, r * 0.72, 50], [x + s * 2.9, h * 0.56, z + 0.7, r * 0.4, 18]);
  }
  const blossom = scatter(scene, cherry, clumps.map(([x, y, z, r, n]) => [x, y, z, r, n * 2] as Clump), 0.72, 0.42);
  scatter(scene, pine, [[-14, 3, -30, 3, 50], [14, 3, -30, 3, 50]], 2.2, 0.7);

  // Lanterns set on the water; the director lights them.
  const count = 72;
  const lit = { value: 0 };
  const floatGeo = new T.CylinderGeometry(0.15, 0.13, 0.32, 6, 1, true);
  const floatMat = new T.MeshBasicMaterial({ toneMapped: false, side: T.DoubleSide });
  const floats = new T.InstancedMesh(floatGeo, floatMat, count);
  const glow = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: disc(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }),
    count * 2,
  );
  const drift: { x: number; z: number; p: number; s: number }[] = [];
  for (let i = 0; i < count; i++) {
    // Two streams that converge towards the moon.
    const s = i % 2 ? 1 : -1,
      t = i / count;
    drift.push({ x: s * (2.5 + rnd() * (4.4 - t * 2.4) + 0.4), z: -35.5 - t * 34 - rnd() * 1.4, p: rnd() * 6, s: 0.8 + rnd() * 0.5 });
  }
  floats.frustumCulled = glow.frustumCulled = false;
  const paperTone = new T.Color();
  for (let i = 0; i < count; i++) {
    floats.setColorAt(i, paperTone);
    glow.setColorAt(i, paperTone);
    glow.setColorAt(i + count, paperTone);
  }
  scene.add(floats, glow);

  const river = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, lit, warm: { value: 0 }, fogColor: { value: new T.Color(0x1a2146) } },
    vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }",
    fragmentShader: `varying vec3 w; uniform float time, lit, warm; uniform vec3 fogColor;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float f(vec2 p){ return n(p*vec2(1.6,.8)+vec2(time*.12,time*.5))*.5 + n(p*vec2(4.6,2.1)-vec2(time*.2,-time*.55))*.3 + n(p*vec2(11.,5.)+time*.7)*.2; }
    void main(){ vec2 e=vec2(.05,0.); float c=f(w.xz);
      vec3 nn=normalize(vec3((c-f(w.xz+e.xy))*1.1,1.,(c-f(w.xz+e.yx))*1.1));
      vec3 v=normalize(cameraPosition-w); vec3 r=reflect(-v,nn);
      float fr=.04+.96*pow(1.-max(dot(nn,v),0.),5.);
      vec3 sky=mix(vec3(.05,.075,.2),vec3(.012,.018,.06),smoothstep(0.,.7,r.y));
      sky+=vec3(.16,.09,.13)*exp(-max(r.y,0.)*9.);
      vec3 moon=normalize(vec3(0.,14.,-74.)-w);
      float m=max(dot(r,moon),0.);
      vec3 col=mix(vec3(.004,.012,.03),sky,.25+.75*fr)+vec3(1.,.86,.62)*(pow(m,420.)*5.+pow(m,60.)*.42);
      col+=vec3(1.,.42,.12)*warm*.05*(.6+.8*c);
      float d=length(cameraPosition-w); col=mix(col,fogColor,smoothstep(22.,80.,d)*.85);
      gl_FragColor=vec4(col,1.); }`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(330, 130), river);
  water.rotation.x = -PI / 2;
  water.position.set(0, -0.82, -98);
  scene.add(water);
  garden.build(scene, false);
  // Mountains in mist.
  for (const [z, h, c, seed] of [[-104, 13, 0x2a3466, 1], [-92, 8.5, 0x1d2550, 2], [-82, 4.6, 0x141a3a, 3]]) {
    const g = new T.PlaneGeometry(330, 1, 200, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = h * (0.5 + 0.32 * Math.sin(x * 0.055 + seed * 2.1) + 0.2 * Math.sin(x * 0.13 + seed) + 0.06 * Math.sin(x * 0.43));
      p.setXYZ(i, x, p.getY(i) > 0 ? y * (0.55 + 0.45 * Math.min(1, Math.abs(x) / 26)) : -3, (x / 100) ** 2 * 62);
    }
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, fog: false }));
    m.position.z = z;
    scene.add(m);
  }

  // Sky dome: gradient, stars, drifting cloud, one large moon low over the river.
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { time: { value: 0 }, clear: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }",
    fragmentShader: `varying vec3 d; uniform float time, clear;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
    void main(){ vec3 v=normalize(d);
      vec3 c=mix(vec3(.085,.075,.2),vec3(.008,.012,.045),smoothstep(-.02,.62,v.y));
      c+=vec3(.22,.1,.13)*exp(-max(v.y,0.)*8.)*smoothstep(.4,-1.,v.z);
      vec2 g=vec2(atan(v.x,-v.z),asin(v.y))*70.; vec2 id=floor(g); float q=h(id);
      float star=step(.94,q)*smoothstep(.09+.12*fract(q*77.),0.,length(fract(g)-.5-.3*vec2(h(id+3.)-.5,h(id+9.)-.5)));
      c+=star*vec3(.75,.85,1.)*(.35+.65*sin(time*(1.+q*3.)+q*90.)*.4+.3)*smoothstep(.02,.25,v.y);
      vec3 m=normalize(vec3(0.,14.,-74.)); float a=acos(clamp(dot(v,m),-1.,1.));
      vec2 u=(v.xy-m.xy)*9.; float mare=fbm(u*2.6+4.);
      float disc=smoothstep(.1035,.1,a);
      vec3 moon=mix(vec3(1.,.9,.7),vec3(.78,.62,.46),smoothstep(.42,.72,mare))*2.05*(1.-.22*a/.1);
      vec2 w=vec2(atan(v.x,-v.z)*2.4+time*.006,v.y*9.); float cl=smoothstep(.5-.02*clear,.86,fbm(w+vec2(0.,fbm(w*1.7))));
      cl*=smoothstep(.02,.16,v.y)*smoothstep(1.,.3,v.y)*(1.-.72*clear);
      vec3 halo=vec3(1.,.72,.45)*(exp(-a*8.5)*.36+exp(-a*30.)*.35)*(1.+clear*.35);
      c=mix(c,moon,disc)+halo*(1.-disc);
      c=mix(c,vec3(.10,.095,.2)+vec3(1.,.7,.46)*exp(-a*5.5)*.5,cl*.82);
      gl_FragColor=vec4(c,1.); }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(80, 40, 24), sky);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);

  // Moonlight made visible.
  const beamMat = (c: number, o: number) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { color: { value: new T.Color(c) }, power: { value: o }, time: { value: 0 } },
      vertexShader: "varying vec2 q; varying float z; void main(){ q=uv; vec4 v=modelViewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }",
      fragmentShader: `varying vec2 q; varying float z; uniform vec3 color; uniform float power,time;
      void main(){ float e=smoothstep(0.,.35,q.x)*smoothstep(1.,.65,q.x); float s=.78+.22*sin(q.x*31.+sin(time*.3+q.y*3.)*1.2);
        gl_FragColor=vec4(color*e*s*smoothstep(0.,.5,q.y)*power*smoothstep(.8,4.5,z),1.); }`,
    });
  const cellBeam = beamMat(0x86aef0, 0.24),
    gateBeam = beamMat(0xffe2b0, 0);
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    return g;
  };
  for (const y of [2.05, 2.35, 2.65]) scene.add(new T.Mesh(quad([2.85, y, -1.1], [2.85, y, 0.3], [0.1, 0.0, -1.7], [0.1, 0.0, 0.1]), cellBeam));
  const shafts = new T.Group();
  for (const x of [-0.5, 0, 0.5]) shafts.add(new T.Mesh(quad([x - 0.5, 2.5, -33.4], [x + 0.5, 2.5, -33.4], [x * 1.4 - 0.9, 0.01, -28.4], [x * 1.4 + 0.9, 0.01, -28.4]), gateBeam));
  scene.add(shafts);

  // The sentry's awareness, drawn as lantern light on gravel.
  const sight = new T.Mesh(
    new T.CircleGeometry(4.3, 40, -PI / 2 - 0.54, 1.08),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 1 }, color: { value: new T.Color(0xff9a3c) } },
      vertexShader: "varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 q; uniform float power; uniform vec3 color; void main(){ float r=length(q.xy)/4.3; float a=abs(atan(q.x,-q.y))/.54;
        gl_FragColor=vec4(color*power*(1.-smoothstep(.55,1.,a))*(.42*(1.-r)+.12*smoothstep(1.,.93,r))*smoothstep(.04,.16,r),1.); }`,
    }),
  );
  sight.rotation.x = -PI / 2;
  scene.add(sight);

  room.build(scene, false);
  props.build(scene);
  const above = over.build(scene, false);
  const o = new T.Object3D(),
    q = new T.Quaternion();
  return {
    walls, lamps, cage, spikes, grate, panel, blade, wheel, idlers, lever, doors, sight, above, blossom, sky, river, cellBeam, gateBeam,
    /** `reveal` 0..1 lights the river lanterns from the bridge outward. */
    flow(time: number, reveal: number, camera: T.Camera) {
      camera.getWorldQuaternion(q);
      drift.forEach((f, i) => {
        const on = T.MathUtils.smoothstep(reveal * 1.25 - (i / count) * 1.0, 0, 0.16);
        const base = i % 4 === 0 ? 0.35 : 0.05;
        const power = Math.max(base, on);
        const y = -0.66 + Math.sin(time * 1.1 + f.p) * 0.025;
        o.position.set(f.x + Math.sin(time * 0.25 + f.p) * 0.14, y, f.z);
        o.rotation.set(Math.sin(time * 0.9 + f.p) * 0.05, f.p + time * 0.06, 0);
        o.scale.setScalar(f.s);
        o.updateMatrix();
        floats.setMatrixAt(i, o.matrix);
        const fl = power * (0.9 + 0.1 * Math.sin(time * 7 + f.p * 5));
        floats.setColorAt(i, paperTone.setRGB(2.3 * fl, 0.95 * fl, 0.33 * fl));
        o.quaternion.copy(q);
        o.scale.setScalar(1.5 * f.s);
        o.updateMatrix();
        glow.setMatrixAt(i, o.matrix);
        glow.setColorAt(i, paperTone.setRGB(0.42 * fl, 0.17 * fl, 0.05 * fl));
        // Broken reflection.
        o.position.y = -1.05;
        o.scale.set(0.5 * f.s, 1.5 * f.s, 1);
        o.updateMatrix();
        glow.setMatrixAt(i + count, o.matrix);
        glow.setColorAt(i + count, paperTone.setRGB(0.3 * fl, 0.11 * fl, 0.03 * fl));
      });
      floats.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
      floats.instanceColor!.needsUpdate = glow.instanceColor!.needsUpdate = true;
    },
  };
}
