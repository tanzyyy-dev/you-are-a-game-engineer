// Loose objects: everything a scene can throw, hang, swing or break. One small file holds
// them all; scenes ask for a copy or for many instances.
import * as T from "three";
import { unpack } from "./load";
import { kinds, MAP, type Shelf } from "./set";

/** What moves a field. */
const breeze = () => ({
  uTime: { value: 0 },
  uGust: { value: new T.Vector2(0.25, 0.1) },
  uPush: { value: new T.Vector4(0, 0, 3, 0) }, // x, z, how wide, how hard
  uWave: { value: new T.Vector2(0, 0) }, // a ring running outwards: how far, how strong
});
export class Props {
  private items = new Map<string, { g: T.BufferGeometry; mat: string }[]>();
  private mats = new Map<string, T.MeshStandardMaterial>();

  /** Things that have been put in the place of others, and those of them that will not keep still. */
  swaps: Record<string, string> = {};
  soft = new Set<string>();
  private find = (name: string) => this.items.get(this.swaps[name] ?? name) ?? [];

  static async load(url: string, shelf: Shelf) {
    const p = new Props();
    await p.more(url, shelf);
    return p;
  }
  /** Another box of them. */
  async more(url: string, shelf: Shelf) {
    const { head, geometries } = await unpack(url);
    await Promise.all(
      head.meshes.map(async (m, i) => {
        const mat = m.mat as string,
          name = m.node as string;
        const list = this.items.get(name) ?? [];
        list.push({ g: geometries[i], mat });
        this.items.set(name, list);
        if (!this.mats.has(mat)) {
          const k = kinds[mat];
          const q = new T.MeshStandardMaterial({ roughness: k.rough, metalness: k.metal ?? 0, vertexColors: true });
          this.mats.set(mat, q);
          q.name = mat;
          const flat = mat === "art";
          const [map, n, orm] = await Promise.all([shelf.get(`${k.tex}_c`, true), flat ? null : shelf.get(`${k.tex}_n`), flat ? null : shelf.get(`${k.tex}_m`)]);
          q.map = map;
          q.normalMap = n;
          q.roughnessMap = orm;
          q.normalScale.setScalar(k.bump ?? 1);
          const mean = new T.Vector3(...k.mean);
          q.onBeforeCompile = (s) => {
            s.uniforms.uMean = { value: mean };
            s.uniforms.uGrain = { value: k.grain ?? 1 };
            s.fragmentShader = s.fragmentShader
              .replace("#include <common>", "#include <common>\nuniform vec3 uMean; uniform float uGrain;")
              .replace("#include <map_fragment>", MAP)
              .replace("#include <emissivemap_fragment>", mat === "lamp" ? "totalEmissiveRadiance += vec3(2.7, 1.25, .45) * diffuseColor.rgb;" : "");
          };
          q.customProgramCacheKey = () => `prop:${mat === "lamp"}`;
        }
      }),
    );
  }
  make(name: string) {
    const g = new T.Group();
    g.name = name;
    for (const { g: geo, mat } of this.find(name)) {
      const m = new T.Mesh(geo, this.mats.get(mat));
      m.castShadow = mat !== "lamp";
      m.receiveShadow = true;
      g.add(m);
    }
    if (!g.children.length) throw new Error(`no prop named ${name}`);
    return g;
  }
  many(name: string, n: number): Many & { uniforms?: ReturnType<typeof breeze> } {
    if (this.soft.has(name)) return this.field(name, n);
    return new Many(
      this.find(name).map(({ g, mat }) => {
        const m = new T.InstancedMesh(g, this.mats.get(mat)!, n);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        return m;
      }),
      n,
    );
  }
  /** Each surface once: alone, in numbers, and in numbers with stains of their own. */
  samples() {
    const g = new T.Group(),
      seen = new Set<string>();
    for (const [name, list] of this.items) {
      if (list.every((x) => seen.has(x.mat))) continue;
      for (const x of list) seen.add(x.mat);
      const stained = this.many(name, 1);
      stained.tint(0xffffff);
      g.add(this.make(name), this.many(name, 1).root, stained.root);
    }
    return g;
  }
  /** Things with roots: they sway, and lean away from whatever comes down beside them. */
  field(name: string, n: number) {
    const u = breeze();
    const made = new Map<string, T.MeshStandardMaterial>();
    const parts = this.find(name).map(({ g, mat }) => {
      let q = made.get(mat);
      if (!q) {
        const old = this.mats.get(mat)!;
        q = old.clone();
        q.side = T.DoubleSide;
        q.onBeforeCompile = (s, r) => {
          old.onBeforeCompile.call(old, s, r);
          Object.assign(s.uniforms, u);
          s.vertexShader = s.vertexShader
            .replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec2 uGust, uWave; uniform vec4 uPush;")
            .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
              { mat3 M = mat3(instanceMatrix); vec2 root = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xz; float k = dot(M[0], M[0]), h = max(position.y, 0.) * sqrt(k), ph = dot(root, vec2(.35, .27));
                vec2 lean = uGust * (.65 + .4 * sin(uTime * 1.7 + ph) + .22 * sin(uTime * 4.3 + ph * 2.6)), off = root - uPush.xy; float d = length(off) + 1e-3;
                lean += off / d * (uPush.w * exp(-d * d / (uPush.z * uPush.z)) + uWave.y * exp(-(d - uWave.x) * (d - uWave.x) * .5));
                vec3 w = vec3(lean.x, -.4 * min(dot(lean, lean), 1.6), lean.y) * h * h * .3; transformed += transpose(M) * w / k; }`);
        };
        q.customProgramCacheKey = () => "prop:field";
        made.set(mat, q);
        this.wild.push(q);
      }
      const m = new T.InstancedMesh(g, q, n);
      m.receiveShadow = true;
      m.frustumCulled = false;
      return m;
    });
    return Object.assign(new Many(parts, n), { uniforms: u });
  }
  private wild: T.Material[] = [];
  lit(env: T.Texture | null, strength = 1) {
    for (const m of this.mats.values()) {
      if (!!m.envMap !== !!env) m.needsUpdate = true;
      m.envMap = env;
      m.envMapIntensity = strength * (kinds[m.name].env ?? 1);
    }
  }
  free() {
    for (const l of this.items.values()) for (const { g } of l) g.dispose();
    for (const m of [...this.mats.values(), ...this.wild]) m.dispose();
  }
}
export class Many {
  root = new T.Group();
  private m = new T.Matrix4();
  constructor(
    private parts: T.InstancedMesh[],
    readonly n: number,
  ) {
    this.root.add(...parts);
    const none = new T.Matrix4().makeScale(0, 0, 0);
    for (const p of parts) for (let i = 0; i < n; i++) p.setMatrixAt(i, none);
  }
  /** Stain them all, or one of them. */
  tint(c: T.ColorRepresentation, i?: number) {
    const k = new T.Color(c);
    for (const p of this.parts) {
      for (let j = i ?? 0; j <= (i ?? this.n - 1); j++) p.setColorAt(j, k);
      p.instanceColor!.needsUpdate = true;
    }
  }
  put(i: number, at: T.Vector3, q: T.Quaternion, s: T.Vector3) {
    this.m.compose(at, q, s);
    for (const p of this.parts) {
      p.setMatrixAt(i, this.m);
      p.instanceMatrix.needsUpdate = true;
    }
  }
  free() {
    this.root.removeFromParent();
    for (const p of this.parts) p.dispose();
  }
}
