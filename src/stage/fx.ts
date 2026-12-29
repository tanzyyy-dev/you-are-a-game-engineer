// Smoke, sparks, splinters, blade arcs and drifting dust. Fixed pools, no allocation per frame.
import * as T from "three";
import { FLASHES, type Glow } from "./set";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const R = (a: number, b: number) => a + Math.random() * (b - a);

/** Tileable cloud noise in four channels, made once. */
function clouds(n = 128) {
  const out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n);
    for (let o = 0, cells = 4, amp = 1; o < 5; o++, cells *= 2, amp *= 0.55) {
      const g = Float32Array.from({ length: cells * cells }, () => Math.random());
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const fx = (x / n) * cells,
            fy = (y / n) * cells,
            ix = Math.floor(fx),
            iy = Math.floor(fy);
          const s = (k: number) => k * k * (3 - 2 * k),
            u = s(fx - ix),
            v = s(fy - iy);
          const at = (i: number, j: number) => g[(j % cells) * cells + (i % cells)];
          f[y * n + x] += amp * ((at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v);
        }
    }
    let lo = Infinity,
      hi = -Infinity;
    for (const v of f) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < n * n; i++) out[i * 4 + c] = ((f[i] - lo) / (hi - lo)) * 255;
  }
  const t = new T.DataTexture(out, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

type Puff = { p: T.Vector3; v: T.Vector3; age: number; life: number; size: number; grow: number; rot: number; spin: number; seed: number; alpha: number; rise: number; drag: number; c: T.Color; floor: number };
export type PuffOptions = { life?: number; size?: number; grow?: number; alpha?: number; rise?: number; drag?: number; c?: number; floor?: number };

/** Billowing smoke and dust, lit by moon, lamps and any flash inside it. */
class Smoke {
  mesh: T.Mesh;
  uniforms;
  private list: Puff[] = [];
  private pos: T.InstancedBufferAttribute;
  private look: T.InstancedBufferAttribute;
  private tint: T.InstancedBufferAttribute;
  constructor(
    private max: number,
    noise: T.Texture,
    glow: Glow,
  ) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.look = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.tint = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute("aPos", this.pos);
    g.setAttribute("aLook", this.look);
    g.setAttribute("aTint", this.tint);
    this.uniforms = {
      tNoise: { value: noise },
      uKey: { value: V(0.4, 0.8, -0.3) },
      uKeyC: { value: new T.Color(0.5, 0.65, 1) },
      uAmb: { value: new T.Color(0.1, 0.11, 0.16) },
      uWarmAt: { value: V() },
      uWarmC: { value: new T.Color(1.2, 0.6, 0.25) },
      uFlashAt: glow.uniforms.uFlashAt,
      uFlash: glow.uniforms.uFlash,
    };
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        // The picture's alpha keeps how much still shows through, so contact shadows stay behind the smoke.
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        vertexShader: /* glsl */ `
          attribute vec4 aPos, aLook, aTint; varying vec2 vP, vU; varying vec4 vLook, vTint; varying vec3 vW, vR, vUp, vB;
          void main() {
            float c = cos(aLook.x), s = sin(aLook.x);
            vP = position.xy; vLook = aLook; vTint = aTint;
            vec2 q = mat2(c, s, -s, c) * position.xy; vU = position.xy;
            vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            vB = cross(vR, vUp);
            vR = vR * c + vUp * s; vUp = cross(vB, vR);
            vW = aPos.xyz + (vR * position.x + vUp * position.y) * aPos.w;
            gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vP, vU; varying vec4 vLook, vTint; varying vec3 vW, vR, vUp, vB;
          uniform sampler2D tNoise; uniform vec3 uKey, uKeyC, uAmb, uWarmAt, uWarmC; uniform vec3 uFlashAt[${FLASHES}], uFlash[${FLASHES}];
          void main() {
            float r2 = dot(vP, vP); if (r2 > 1.) discard;
            float age = vLook.y, seed = vLook.z;
            vec4 a = texture2D(tNoise, vU * .23 + seed + age * .05), b = texture2D(tNoise, vU * .61 - seed * 2.3 - age * .1);
            float f = a.r * .62 + b.g * .38;
            float d = (1. - sqrt(r2)) * 1.25 + (f - .5) * 1.05 - mix(.12, .95, age * age) ;
            float alpha = smoothstep(0., .34, d) * vLook.w * smoothstep(0., .06, age) * smoothstep(1., .72, age);
            alpha *= smoothstep(vTint.w, vTint.w + .14, vW.y);
            if (alpha < .006) discard;
            vec2 bump = (vec2(a.g + b.b, a.b + b.a) - 1.) * 1.25;
            vec3 n = normalize(vR * (vP.x * .9 + bump.x) + vUp * (vP.y * .9 + bump.y) + vB * (sqrt(1. - r2) * .8 + .15));
            float k = dot(n, uKey) * .5 + .5; k = k * k * smoothstep(-.1, .5, d);
            vec3 c = uAmb * (.65 + .35 * n.y) + uKeyC * k;
            vec3 w = uWarmAt - vW; float q = dot(w, w);
            c += uWarmC * pow(dot(n, w) * inversesqrt(q + .01) * .5 + .5, 2.) / (.6 + q);
            for (int i = 0; i < ${FLASHES}; i++) { vec3 e = uFlashAt[i] - vW; float z = dot(e, e); c += uFlash[i] * (.35 + .65 * max(dot(n, e) * inversesqrt(z + .01), 0.)) / (.25 + z); }
            gl_FragColor = vec4(c * vTint.rgb, alpha);
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }
  emit(at: T.Vector3, v: T.Vector3, o: PuffOptions = {}) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({
      p: at.clone(), v: v.clone(), age: 0, life: o.life ?? 1, size: o.size ?? 0.2, grow: o.grow ?? 0.3,
      rot: R(0, 6.28), spin: R(-0.5, 0.5), seed: Math.random() * 7, alpha: o.alpha ?? 0.6, rise: o.rise ?? 0.05, drag: o.drag ?? 2.5,
      c: new T.Color(o.c ?? 0xffffff), floor: o.floor ?? -100,
    });
  }
  update(dt: number, cam: T.Camera) {
    const l = this.list;
    for (const b of l) {
      b.age += dt / b.life;
      b.v.multiplyScalar(Math.exp(-b.drag * dt));
      b.v.y += b.rise * dt;
      b.p.addScaledVector(b.v, dt);
      b.rot += b.spin * dt;
      b.size += b.grow * dt * Math.exp(-b.age * 2.2);
    }
    this.list = l.filter((b) => b.age < 1);
    const f = cam.getWorldDirection(V());
    this.list.sort((a, b) => b.p.dot(f) - a.p.dot(f));
    this.list.forEach((b, i) => {
      this.pos.setXYZW(i, b.p.x, b.p.y, b.p.z, b.size);
      this.look.setXYZW(i, b.rot, b.age, b.seed, b.alpha);
      this.tint.setXYZW(i, b.c.r, b.c.g, b.c.b, b.floor);
    });
    (this.mesh.geometry as T.InstancedBufferGeometry).instanceCount = this.list.length;
    this.pos.needsUpdate = this.look.needsUpdate = this.tint.needsUpdate = true;
    this.mesh.visible = this.list.length > 0;
  }
  clear() {
    this.list = [];
  }
}

type Spark = { p: T.Vector3; v: T.Vector3; age: number; life: number; w: number; len: number; fall: number; drag: number; c: T.Color; floor: number };
/** Glowing streaks: sparks, embers, speed lines through the air. */
class Sparks {
  mesh: T.InstancedMesh;
  private list: Spark[] = [];
  constructor(private max: number) {
    this.mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 vU; varying vec3 vC; void main(){ vU = uv * 2. - 1.; vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
        fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ float a = (1. - vU.y * vU.y) * smoothstep(-1., .7, vU.x) * smoothstep(1., .8, vU.x); gl_FragColor = vec4(vC * a * a, 1.); }`,
      }),
      max,
    );
    this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
  }
  emit(at: T.Vector3, v: T.Vector3, o: { life?: number; w?: number; len?: number; fall?: number; drag?: number; c?: number; power?: number; floor?: number } = {}) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({
      p: at.clone(), v: v.clone(), age: 0, life: o.life ?? 0.4, w: o.w ?? 0.012, len: o.len ?? 0.03, fall: o.fall ?? 8, drag: o.drag ?? 1.2,
      c: new T.Color(o.c ?? 0xffb45a).multiplyScalar(o.power ?? 5), floor: o.floor ?? -100,
    });
  }
  private m = new T.Matrix4();
  update(dt: number, cam: T.Camera) {
    const x = V(),
      y = V(),
      z = V(),
      c = new T.Color();
    for (const b of this.list) {
      b.age += dt / b.life;
      b.v.y -= b.fall * dt;
      b.v.multiplyScalar(Math.exp(-b.drag * dt));
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < b.floor + 0.01) {
        b.p.y = b.floor + 0.01;
        b.v.y = Math.abs(b.v.y) * 0.35;
        b.v.x *= 0.6;
        b.v.z *= 0.6;
      }
    }
    this.list = this.list.filter((b) => b.age < 1);
    this.list.forEach((b, i) => {
      const l = b.v.length();
      x.copy(b.v).divideScalar(l || 1);
      z.subVectors(cam.position, b.p).normalize();
      y.crossVectors(z, x).normalize();
      z.crossVectors(x, y);
      const w = b.w * (1 - b.age * 0.6);
      this.m.makeBasis(x.multiplyScalar(Math.max(b.w * 2, l * b.len)), y.multiplyScalar(w * 2), z);
      this.m.setPosition(b.p);
      this.mesh.setMatrixAt(i, this.m);
      this.mesh.setColorAt(i, c.copy(b.c).multiplyScalar((1 - b.age) ** 1.4));
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.visible = this.list.length > 0;
  }
  clear() {
    this.list = [];
  }
}

type Chip = { p: T.Vector3; v: T.Vector3; q: T.Quaternion; w: T.Vector3; s: T.Vector3; age: number; life: number; floor: number; c: T.Color };
/** Tumbling solids: splinters, tiles, petals of wood. */
class Chips {
  mesh: T.InstancedMesh;
  private list: Chip[] = [];
  constructor(private max: number) {
    const g = new T.BoxGeometry(1, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setXYZ(i, p.getX(i), p.getY(i) * 0.25, p.getZ(i) * 0.35);
    g.computeVertexNormals();
    this.mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.9 }), max);
    this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
  }
  emit(at: T.Vector3, v: T.Vector3, size: [number, number, number], o: { life?: number; floor?: number; c?: number } = {}) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({
      p: at.clone(), v: v.clone(), q: new T.Quaternion().random(), w: V(R(-14, 14), R(-14, 14), R(-14, 14)), s: V(...size),
      age: 0, life: o.life ?? 1.6, floor: o.floor ?? 0, c: new T.Color(o.c ?? 0xc99a64).multiplyScalar(R(0.7, 1.15)),
    });
  }
  private m = new T.Matrix4();
  update(dt: number) {
    const dq = new T.Quaternion(),
      s = V();
    for (const b of this.list) {
      b.age += dt / b.life;
      b.v.y -= 9.8 * dt;
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < b.floor + b.s.y) {
        b.p.y = b.floor + b.s.y;
        if (b.v.y < 0) b.v.y *= -0.34;
        b.v.x *= 0.72;
        b.v.z *= 0.72;
        b.w.multiplyScalar(0.6);
      }
      const a = b.w.length();
      if (a > 0.05) b.q.premultiply(dq.setFromAxisAngle(s.copy(b.w).divideScalar(a), a * dt));
    }
    this.list = this.list.filter((b) => b.age < 1);
    this.list.forEach((b, i) => {
      const k = Math.min(1, (1 - b.age) * 5);
      this.m.compose(b.p, b.q, s.copy(b.s).multiplyScalar(k));
      this.mesh.setMatrixAt(i, this.m);
      this.mesh.setColorAt(i, b.c);
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.visible = this.list.length > 0;
  }
  clear() {
    this.list = [];
  }
}

/** Light left behind by a moving edge: feed it the two ends every frame. */
export class Arc {
  mesh: T.Mesh;
  private rows: { a: T.Vector3; b: T.Vector3; age: number; w: number }[] = [];
  private pos: T.BufferAttribute;
  private fade: T.BufferAttribute;
  constructor(
    colour: number,
    power = 3,
    private keep = 0.16,
    private n = 96,
  ) {
    const g = new T.BufferGeometry();
    this.pos = new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage);
    this.fade = new T.BufferAttribute(new Float32Array(n * 4), 2).setUsage(T.DynamicDrawUsage);
    g.setAttribute("position", this.pos);
    g.setAttribute("fade", this.fade);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { c: { value: new T.Color(colour).multiplyScalar(power) } },
        vertexShader: `attribute vec2 fade; varying vec2 f; void main(){ f = fade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        // Streaks run along the cut, as if it had been done with a brush.
        fragmentShader: `varying vec2 f; uniform vec3 c;
          float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
          void main() { float y = clamp(f.y, 0., 1.), k = clamp(f.x, 0., 1.), q = y * 17., i = floor(q);
            float hair = mix(h(i), h(i + 1.), smoothstep(0., 1., q - i));
            float e = (y * y * y * 1.15 + .05 * y) * smoothstep(1., .94, y);
            gl_FragColor = vec4(c * e * pow(k, 1.6 + 3.4 * hair) * (.55 + .7 * hair), 1.); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }
  /** w: how strongly this moment shows; let slow edges leave nothing. */
  add(a: T.Vector3, b: T.Vector3, w = 1) {
    this.rows.unshift({ a: a.clone(), b: b.clone(), age: 0, w });
    if (this.rows.length > this.n) this.rows.pop();
  }
  update(dt: number) {
    for (const r of this.rows) r.age += dt;
    this.rows = this.rows.filter((r) => r.age < this.keep);
    for (let i = 0; i < this.n; i++) {
      const r = this.rows[Math.min(i, this.rows.length - 1)];
      const k = r && i < this.rows.length ? (1 - r.age / this.keep) * r.w : 0;
      if (r) {
        this.pos.setXYZ(i * 2, r.a.x, r.a.y, r.a.z);
        this.pos.setXYZ(i * 2 + 1, r.b.x, r.b.y, r.b.z);
      }
      this.fade.setXY(i * 2, k, 0);
      this.fade.setXY(i * 2 + 1, k, 1);
    }
    this.pos.needsUpdate = this.fade.needsUpdate = true;
    this.mesh.visible = this.rows.length > 1;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
  }
}

/** Dust hanging in the air, always around the lens. */
class Motes {
  mesh: T.Points;
  uniforms = {
    uTime: { value: 0 },
    uEye: { value: V() },
    uBox: { value: V(5, 3, 5) },
    uDrift: { value: V(0.02, 0.012, 0.03) },
    uC: { value: new T.Color(0.5, 0.46, 0.4) },
    uSize: { value: 5 },
    uPx: { value: 1 },
  };
  constructor(n: number) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, Math.random), 3));
    this.mesh = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: this.uniforms,
        vertexShader: `uniform float uTime, uSize, uPx; uniform vec3 uEye, uBox, uDrift; varying float vA;
          void main(){ float h = fract(position.x * 91.7 + position.y * 37.1); vec3 p = position + uDrift / uBox * uTime * (.5 + h) + vec3(sin(uTime * .4 + h * 40.), cos(uTime * .31 + h * 60.), sin(uTime * .27 + h * 90.)) * .012;
            p = fract(p - uEye / uBox) - .5; vec3 w = uEye + p * uBox; vec4 v = viewMatrix * vec4(w, 1.);
            vec3 e = 1. - smoothstep(.32, .5, abs(p)); vA = e.x * e.y * e.z * smoothstep(.15, .7, -v.z) * (.35 + .65 * h) * (.6 + .4 * sin(uTime * (1. + h) + h * 30.));
            gl_Position = projectionMatrix * v; gl_PointSize = uSize * uPx * (.5 + h) / max(.4, -v.z); }`,
        fragmentShader: `varying float vA; uniform vec3 uC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float a = max(0., 1. - dot(p, p)); gl_FragColor = vec4(uC * a * a * vA, 1.); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
  }
}

export class Fx {
  root = new T.Group();
  smoke: Smoke;
  sparks = new Sparks(220);
  chips = new Chips(150);
  motes = new Motes(150);
  arcs = new Set<Arc>();
  readonly noise = clouds();
  constructor(private glow: Glow) {
    this.smoke = new Smoke(230, this.noise, glow);
    this.root.add(this.smoke.mesh, this.sparks.mesh, this.chips.mesh, this.motes.mesh);
  }
  private flashes = Array.from({ length: FLASHES }, () => ({ at: V(), c: new T.Color(0, 0, 0), k: 0, decay: 8 }));
  private nextFlash = 0;
  /** A light someone carries. While it burns it keeps one of the slots. */
  torch?: { at: T.Vector3; c: T.Color; k: number };
  /** A burst of light that touches walls, people and smoke. */
  flash(at: T.Vector3, colour: number, power: number, decay = 9) {
    const n = this.torch ? FLASHES - 1 : FLASHES,
      f = this.flashes[this.nextFlash % n];
    this.nextFlash = (this.nextFlash + 1) % n;
    f.at.copy(at);
    f.c.set(colour);
    f.k = power;
    f.decay = decay;
    return f;
  }
  /** A step, a landing, a skid. */
  dust(at: T.Vector3, n: number, o: PuffOptions & { spread?: number; up?: number; dir?: T.Vector3 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28),
        s = (o.spread ?? 0.6) * R(0.4, 1.2);
      const v = V(Math.cos(a) * s, (o.up ?? 0.25) * R(0.3, 1.2), Math.sin(a) * s);
      if (o.dir) v.addScaledVector(o.dir, R(0.3, 1));
      this.smoke.emit(V(at.x + Math.cos(a) * 0.05, at.y + R(0.02, 0.08), at.z + Math.sin(a) * 0.05), v, {
        life: R(0.5, 1), size: R(0.07, 0.14), grow: 0.42, alpha: 0.3, rise: 0.1, drag: 3.2, c: 0xcbb79c, floor: at.y - 0.02, ...o,
      });
    }
  }
  strike(at: T.Vector3, dir: T.Vector3, n = 26, power = 1) {
    for (let i = 0; i < n; i++) {
      const v = V(R(-1, 1), R(-0.7, 1), R(-1, 1)).normalize().multiplyScalar(R(1.2, 6.5) * power).addScaledVector(dir, R(1, 5) * power);
      this.sparks.emit(at, v, { life: R(0.18, 0.62), w: R(0.005, 0.013), len: 0.028, power: R(4, 11), c: Math.random() < 0.35 ? 0xfff0c8 : 0xffa446, fall: 9 });
    }
    this.flash(at, 0xffb866, 7 * power, 11);
  }
  splinters(at: T.Vector3, n: number, power = 1, c = 0xc0915c, floor = 0) {
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28),
        s = R(0.3, 1.5) * power;
      const l = R(0.025, 0.09);
      this.chips.emit(V(at.x + R(-0.05, 0.05), at.y + 0.03, at.z + R(-0.05, 0.05)), V(Math.cos(a) * s, R(1.4, 4.2) * power, Math.sin(a) * s), [l, l * R(0.1, 0.25), l * R(0.2, 0.45)], { c, floor, life: R(1.1, 2.2) });
    }
  }
  /** A smoke bomb: a white core that rolls outward and lingers. */
  *burst(at: T.Vector3, o: { n?: number; reach?: number; life?: number; c?: number; floor?: number } = {}): Generator<number, void, void> {
    const n = o.n ?? 70,
      reach = o.reach ?? 2.2,
      life = o.life ?? 4;
    this.flash(at, 0xfff3d8, 16, 7);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28),
        e = R(-0.1, 1.1),
        s = reach * R(0.6, 2.4);
      const v = V(Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s * 0.75, Math.sin(a) * Math.cos(e) * s);
      this.smoke.emit(at.clone().addScaledVector(v, 0.05), v, {
        life: life * R(0.6, 1.15), size: R(0.22, 0.5), grow: R(0.7, 1.3) * (reach / 2.2), alpha: R(0.75, 1), rise: 0.12, drag: 2.4, c: o.c ?? 0xe9e6ea, floor: o.floor ?? at.y - 0.1,
      });
      if (i % 14 === 13) yield 0.02;
    }
  }
  arc(colour: number, power = 3, keep = 0.16) {
    const a = new Arc(colour, power, keep);
    this.arcs.add(a);
    this.root.add(a.mesh);
    return a;
  }
  drop(a: Arc) {
    a.free();
    this.arcs.delete(a);
  }
  /** Lights that three.js itself needs to know about read from here. */
  get strongest() {
    return this.flashes.reduce((a, b) => (b.k > a.k ? b : a));
  }
  update(dt: number, cam: T.PerspectiveCamera, time: number, px: number) {
    if (this.torch) {
      const f = this.flashes[FLASHES - 1];
      f.at.copy(this.torch.at);
      f.c.copy(this.torch.c);
      f.k = this.torch.k;
      f.decay = 0;
    }
    this.flashes.forEach((f, i) => {
      f.k *= Math.exp(-f.decay * dt);
      if (f.k < 0.004) f.k = 0;
      this.glow.uniforms.uFlashAt.value[i].copy(f.at);
      this.glow.uniforms.uFlash.value[i].copy(f.c).multiplyScalar(f.k);
    });
    this.smoke.update(dt, cam);
    this.sparks.update(dt, cam);
    this.chips.update(dt);
    for (const a of this.arcs) a.update(dt);
    const m = this.motes.uniforms;
    m.uTime.value = time;
    m.uEye.value.copy(cam.position);
    m.uPx.value = px;
  }
  clear() {
    this.smoke.clear();
    this.sparks.clear();
    this.chips.clear();
    for (const a of this.arcs) a.free();
    this.arcs.clear();
    this.torch = undefined;
    for (const f of this.flashes) f.k = 0;
  }
  free() {
    this.clear();
    this.noise.dispose();
    for (const m of [this.smoke.mesh, this.sparks.mesh, this.chips.mesh, this.motes.mesh]) {
      m.geometry.dispose();
      (m.material as T.Material).dispose();
    }
  }
}
