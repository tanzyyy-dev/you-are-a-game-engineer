// A set: architecture with its light already baked in, in separate layers for moon and
// lamps, so either can be dimmed, tinted or made to flicker while the game runs.
import * as T from "three";
import { texture, unpack } from "./load";

export type Kind = {
  tex: string;
  mean: [number, number, number]; // the texture only carries variation around its tint
  rough: number;
  metal?: number;
  env?: number;
  bump?: number;
  grain?: number; // how much of the texture's own pattern shows through the tint
};
export const kinds: Record<string, Kind> = {
  wood: { tex: "wood", mean: [0.606, 0.3733, 0.1915], rough: 1.05, env: 0.6 },
  floor: { tex: "wood", mean: [0.606, 0.3733, 0.1915], rough: 0.5, env: 1.25, bump: 0.6 },
  plaster: { tex: "plaster", mean: [0.7215, 0.6426, 0.5155], rough: 1, env: 0.35 },
  tatami: { tex: "tatami", mean: [0.371, 0.319, 0.118], rough: 1, env: 0.5 },
  stone: { tex: "stone", mean: [0.221, 0.224, 0.216], rough: 1, env: 0.6 },
  ishi: { tex: "ishi", mean: [0.1669, 0.1672, 0.1635], rough: 1, env: 0.4 },
  rock: { tex: "rock", mean: [0.1789, 0.1907, 0.1944], rough: 1, env: 0.35 },
  turf: { tex: "turf", mean: [0.152, 0.1798, 0.058], rough: 1, env: 0.25 },
  clay: { tex: "clay", mean: [0.169, 0.186, 0.222], rough: 1, env: 1 },
  iron: { tex: "iron", mean: [0.048, 0.043, 0.05], rough: 1, metal: 0.7, env: 1.2 },
  leaf: { tex: "leaf", mean: [0.594, 0.309, 0.043], rough: 0.95, metal: 0.55, env: 1.2 },
  cloth: { tex: "cloth", mean: [0.724, 0.724, 0.724], rough: 1, env: 0.4 },
  straw: { tex: "straw", mean: [0.446, 0.301, 0.122], rough: 1, env: 0.4 },
  gold: { tex: "iron", mean: [0.048, 0.043, 0.05], rough: 0.62, metal: 1, env: 1.5, bump: 0.35, grain: 0.5 },
  lacquer: { tex: "iron", mean: [0.048, 0.043, 0.05], rough: 0.5, env: 1.1, bump: 0.12, grain: 0.22 },
  paper: { tex: "plaster", mean: [0.7215, 0.6426, 0.5155], rough: 1, env: 0.2 },
  lamp: { tex: "plaster", mean: [0.7215, 0.6426, 0.5155], rough: 1, env: 0.2 },
  art: { tex: "art", mean: [1, 1, 1], rough: 0.8, env: 0.5 },
};

/** Sample inside the triangle even where an edge crosses the pixel: beyond it, normals fold up
 *  to nothing and light maps bleed. */
export function inside(s: { vertexShader: string; fragmentShader: string }) {
  for (const stage of ["vertex", "fragment"] as const) {
    const k = `${stage}Shader` as const;
    for (const part of ["normal_pars", "uv_pars", "color_pars"] as const) {
      const chunk = T.ShaderChunk[`${part}_${stage}`];
      s[k] = s[k].replace(`#include <${part}_${stage}>`, chunk.replaceAll("varying vec", "centroid varying vec"));
    }
  }
}

/** Surface textures are shared between sets and loaded once. */
export class Shelf {
  private got = new Map<string, Promise<T.Texture>>();
  private here: T.Texture[] = [];
  private shut = false;
  constructor(
    private dir: string,
    private aniso = 8,
  ) {}
  get(name: string, colour = false) {
    let t = this.got.get(name);
    if (!t) {
      t = texture(`${this.dir}/tex/${name}.webp`, colour, this.aniso).then((x) => {
        x.wrapS = x.wrapT = T.RepeatWrapping;
        if (this.shut) x.dispose();
        else this.here.push(x);
        return x;
      });
      this.got.set(name, t);
    }
    return t;
  }
  /** At once, while there still is a graphics card to take them from; those on their way, on arrival. */
  free() {
    this.shut = true;
    for (const t of this.here) t.dispose();
    this.here = [];
    this.got.clear();
  }
}

/** Short-lived lights that touch the baked world: sparks, smoke bombs, flares. */
export const FLASHES = 3;
export class Glow {
  uniforms = {
    uMoon: { value: new T.Color(0.3, 0.46, 0.86) },
    uLamp: { value: new T.Color(1.75, 0.84, 0.32) },
    uMood: { value: new T.Vector3(1, 1, 1) }, // moon, lamp, reflections
    uShade: { value: new T.Vector2(0.72, 0.35) }, // how deep a cast shadow cuts into each
    uFlashAt: { value: Array.from({ length: FLASHES }, () => new T.Vector3()) },
    uFlash: { value: Array.from({ length: FLASHES }, () => new T.Color(0, 0, 0)) },
    uTime: { value: 0 },
    uHaze: { value: new T.Color(0.02, 0.03, 0.055) },
    uHazeAt: { value: new T.Vector3(6, 60, 0) }, // from, to, floor height
    uSun: { value: new T.Vector3(0.6, 0.6, -0.3) },
    uBreeze: { value: 1 },
    uDawn: { value: new T.Vector2(1e4, 1) }, // flames burn on this side of z, over so many metres
    uDeep: { value: new T.Vector3(-1e4, -9e3, 1) }, // below the first height only so much light is left
  };
}

export const MAP = /* glsl */ `
#ifdef USE_MAP
  diffuseColor.rgb *= mix(vec3(1.), texture2D(map, vMapUv).rgb / uMean, uGrain);
#endif
`;
const vertex = /* glsl */ `
attribute vec2 uv1; centroid varying vec2 vLm; centroid varying vec3 vWorld;
`;
const fragment = /* glsl */ `
centroid varying vec2 vLm; centroid varying vec3 vWorld;
uniform sampler2D tMoon, tLamp, tAO; uniform vec3 uMoon, uLamp, uMood, uMean, uScale, uSun; uniform vec2 uShade;
uniform vec3 uFlashAt[${FLASHES}]; uniform vec3 uFlash[${FLASHES}]; uniform float uTime, uBreeze;
uniform vec3 uBoxMin, uBoxMax, uProbe, uHaze, uHazeAt; uniform float uEnv, uGrain; uniform vec2 uDawn; uniform vec3 uDeep;
float flick(vec3 p) { float k = floor(p.z * .25 + 2.) * 7.13; return 1. + .055 * sin(uTime * 11. + k) * sin(uTime * 5.3 + k * 2.) + .035 * sin(uTime * 23. + k * 3.); }
`;
const light = /* glsl */ `
vec3 geometryPosition = -vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = normalize(vViewPosition);
vec3 geometryClearcoatNormal = vec3(0.);
vec3 iblIrradiance = vec3(0.), radiance = vec3(0.), clearcoatRadiance = vec3(0.);
vec2 baked = vec2(texture2D(tMoon, vLm).r, texture2D(tLamp, vLm).r);
baked *= baked * uScale.xy;
baked.y *= smoothstep(uDawn.x + uDawn.y, uDawn.x - uDawn.y, vWorld.z); // flames not lit yet
baked.y /= 1. + .42 * baked.y; // flames glow, walls beside them do not burn out
baked.x = min(baked.x, 1.2 + .25 * baked.x);
float red = clamp(1. - 1.6 * max(diffuseColor.g, diffuseColor.b) / max(diffuseColor.r, 1e-3), 0., 1.);
vec3 moon = uMoon * mix(vec3(1.), vec3(.8, .7, .38), red); // at night red lacquer goes dark, not purple
float hollow = texture2D(tAO, vLm).r;
float shade = 1.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  shade = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
#endif
vec3 nw = inverseTransformDirection(normal, viewMatrix), ng = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
float lean = 1. + .9 * (dot(nw, uSun) - dot(ng, uSun)); // grain catches the baked light
vec3 lit = moon * uMood.x * baked.x * mix(1. - uShade.x, 1., shade) * lean
         + uLamp * uMood.y * baked.y * mix(1. - uShade.y, 1., shade) * flick(vWorld) * (1. + .5 * (nw.y - ng.y) + .6 * (nw.x - ng.x));
for (int i = 0; i < ${FLASHES}; i++) {
  vec3 d = uFlashAt[i] - vWorld; float q = dot(d, d);
  lit += uFlash[i] * (.25 + .75 * max(dot(nw, d) * inversesqrt(q + 1e-4), 0.)) / (.35 + q);
}
float sunk = mix(uDeep.z, 1., smoothstep(uDeep.x, uDeep.y, vWorld.y));
vec3 irradiance = lit * sunk * PI;
#ifdef USE_ENVMAP
  vec3 rv = reflect(-geometryViewDir, geometryNormal);
  rv = inverseTransformDirection(normalize(mix(rv, geometryNormal, material.roughness * material.roughness)), viewMatrix);
  vec3 ta = (uBoxMax - vWorld) / rv, tb = (uBoxMin - vWorld) / rv, tm = max(ta, tb);
  vec3 hit = vWorld + rv * max(min(min(tm.x, tm.y), tm.z), 0.) - uProbe;
  radiance += textureCubeUV(envMap, hit, material.roughness).rgb * uEnv * uMood.z * mix(.25, 1., hollow) * sunk;
#endif
`;

export class StageSet {
  root = new T.Group();
  nodes: Record<string, T.Group> = {};
  materials: T.MeshStandardMaterial[] = [];
  /** Baked lamp positions and power, so figures can be lit by the same flames. */
  lamps: [x: number, y: number, z: number, power: number][] = [];
  /** Where the game may plant things: position, size, turn. */
  spots: [x: number, y: number, z: number, size: number, turn: number][] = [];
  private own: { dispose(): void }[] = [];
  private env: T.WebGLRenderTarget[] = [];
  private box = {
    uBoxMin: { value: new T.Vector3(-50, -50, -50) },
    uBoxMax: { value: new T.Vector3(50, 50, 50) },
    uProbe: { value: new T.Vector3() },
  };
  constructor(
    readonly name: string,
    readonly glow: Glow,
  ) {
    this.root.name = name;
  }

  static async load(name: string, dir: string, shelf: Shelf, glow: Glow) {
    const s = new StageSet(name, glow);
    const base = `${dir}/sets/${name}`;
    const [{ head, geometries }, moon, lamp, ao] = await Promise.all([
      unpack(`${base}.bin`),
      texture(`${base}_moon.webp`),
      texture(`${base}_lamp.webp`),
      texture(`${base}_ao.webp`),
    ]);
    for (const t of [moon, lamp, ao]) {
      t.format = T.RedFormat; // one byte per texel is plenty for light
      s.own.push(t);
    }
    const scale = (head as unknown as { scale: Record<string, number> }).scale;
    s.lamps = (head as unknown as { lamps?: StageSet["lamps"] }).lamps ?? [];
    s.spots = (head as unknown as { spots?: StageSet["spots"] }).spots ?? [];
    const nodes = head.nodes as Record<string, [number, number, number]>;
    for (const [k, at] of Object.entries(nodes)) {
      const g = (s.nodes[k] = new T.Group());
      g.position.set(...at);
      g.name = k;
      s.root.add(g);
    }
    const made = new Map<string, T.MeshStandardMaterial>();
    await Promise.all(
      head.meshes.map(async (m, i) => {
        const g = geometries[i],
          mat = m.mat as string,
          k = kinds[mat];
        const flat = mat === "art";
        const [map, n, orm] = await Promise.all([
          shelf.get(`${k.tex}_c`, true),
          flat ? null : shelf.get(`${k.tex}_n`),
          flat ? null : shelf.get(`${k.tex}_m`),
        ]);
        s.own.push(g);
        let q = made.get(mat);
        if (!q) made.set(mat, (q = s.surface(mat, [map, n, orm], { moon, lamp, ao, scale })));
        const mesh = new T.Mesh(g, q);
        mesh.receiveShadow = true;
        mesh.name = m.name;
        (s.nodes[m.node as string] ?? s.root).add(mesh);
      }),
    );
    return s;
  }

  /** A scrap of every kind of surface a room can have, so that their programs exist beforehand. */
  static swatches(glow: Glow) {
    const s = new StageSet("swatches", glow),
      dot = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1),
      g = new T.PlaneGeometry(0.1, 0.1);
    dot.needsUpdate = true;
    g.setAttribute("color", new T.Uint8BufferAttribute(new Uint8Array(16).fill(255), 4, true));
    g.setAttribute("uv1", g.attributes.uv);
    for (const mat of ["wood", "paper", "lamp", "art"]) {
      const m = new T.Mesh(g, s.surface(mat, mat === "art" ? [dot, null, null] : [dot, dot, dot], { moon: dot, lamp: dot, ao: dot, scale: {} }));
      m.receiveShadow = true;
      s.root.add(m);
    }
    return s;
  }

  private surface(
    mat: string,
    [map, normalMap, roughnessMap]: (T.Texture | null)[],
    l: { moon: T.Texture; lamp: T.Texture; ao: T.Texture; scale: Record<string, number> },
  ) {
    const k = kinds[mat];
    const q = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: k.rough, metalness: k.metal ?? 0, vertexColors: true });
    q.normalScale.setScalar(k.bump ?? 1);
    q.name = mat;
    this.materials.push(q);
    this.own.push(q);
    const u = {
      ...this.glow.uniforms,
      ...this.box,
      tMoon: { value: l.moon },
      tLamp: { value: l.lamp },
      tAO: { value: l.ao },
      uScale: { value: new T.Vector3(l.scale.moon ?? 1, l.scale.lamp ?? 1, 1) },
      uMean: { value: new T.Vector3(...k.mean) },
      uEnv: { value: k.env ?? 1 },
      uGrain: { value: k.grain ?? 1 },
    };
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      inside(s);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>" + vertex)
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.)).xyz; vLm = uv1;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>" + fragment)
        .replace("#include <map_fragment>", MAP)
        .replace("#include <lights_fragment_begin>", light)
        .replace("#include <lights_fragment_maps>", "")
        .replace(
          "#include <emissivemap_fragment>",
          mat === "paper"
            ? /* glsl */ `
          { // Moonlit paper with leaves stirring behind it.
            vec2 p = vec2(vWorld.z, vWorld.y); float sh = 0.;
            for (int i = 0; i < 3; i++) { float k = float(i); vec2 q = p * (1.1 + k * .5) + vec2(k * 3.7 + .05 * sin(uTime * (.7 + k * .3) + p.y * 2.) * uBreeze, k * 1.9);
              vec2 c = floor(q), f = fract(q) - .5; float h = fract(sin(dot(c, vec2(12.99, 78.23)) + k) * 43758.5);
              float a = h * 6.28 + .12 * sin(uTime * 1.3 + h * 20.) * uBreeze; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
              float w = .5 - abs(f.x); sh = max(sh, step(.35, h) * smoothstep(.085, .02, abs(f.y) / max(w, .05) * .5) * smoothstep(0., .12, w) * (.55 - k * .12)); }
            float rim = smoothstep(2.7, .3, abs(vWorld.y - 1.35));
            totalEmissiveRadiance += uMoon * uMood.x * diffuseColor.rgb * (.3 + .34 * rim) * (1. - sh * .66);
          }`
            : mat === "lamp"
              ? /* glsl */ `totalEmissiveRadiance += uLamp * uMood.y * flick(vWorld) * diffuseColor.rgb * vec3(1.55, 1.5, 1.35) * smoothstep(uDawn.x + uDawn.y, uDawn.x - uDawn.y, vWorld.z);`
              : "",
        )
        .replace(
          "#include <fog_fragment>",
          /* glsl */ `{ float d = length(vViewPosition); float f = smoothstep(uHazeAt.x, uHazeAt.y, d);
            gl_FragColor.rgb = clamp(mix(gl_FragColor.rgb, uHaze, f), 0., 40.); if (any(isnan(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(0.); }`,
        );
    };
    q.customProgramCacheKey = () => `set:${mat === "paper" || mat === "lamp" ? mat : ""}`;
    return q;
  }

  /** Photograph the room once from its middle; floors and figures reflect it. */
  capture(gl: T.WebGLRenderer, pm: T.PMREMGenerator, scene: T.Scene, at: T.Vector3, box: T.Box3, size = 256) {
    const rt = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType });
    const cam = new T.CubeCamera(0.05, 260, rt);
    const p = this.root.localToWorld(at.clone());
    cam.position.copy(p);
    scene.add(cam);
    cam.updateMatrixWorld(true);
    cam.update(gl, scene);
    scene.remove(cam);
    const env = pm.fromCubemap(rt.texture);
    rt.dispose();
    this.box.uBoxMin.value.copy(this.root.localToWorld(box.min.clone()));
    this.box.uBoxMax.value.copy(this.root.localToWorld(box.max.clone()));
    this.box.uProbe.value.copy(p);
    this.reflect(env.texture);
    this.env.push(env);
    return env.texture;
  }
  reflect(env: T.Texture) {
    for (const m of this.materials) {
      if (!m.envMap) m.needsUpdate = true;
      m.envMap = env;
    }
  }
  free() {
    this.root.removeFromParent();
    for (const o of this.own) o.dispose();
    for (const e of this.env) e.dispose();
  }
}
