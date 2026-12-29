// Small living things a scene hangs in the air: flames, cords, a sleeper's bubble.
import * as T from "three";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { damp, lerp } = T.MathUtils;

export type Flame = { at: T.Vector3; size: number; on: number; lit: number; lean: T.Vector2; now: T.Vector2; seed: number };
/** Candle flames that lean with the draught, each with its own soft halo. */
export class Flames {
  mesh: T.InstancedMesh;
  halo: T.InstancedMesh;
  list: Flame[] = [];
  private uniforms = { uTime: { value: 0 } };
  constructor(private max = 40) {
    const g = new T.PlaneGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
    const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute("aF", a);
    this.mesh = new T.InstancedMesh(
      g,
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.uniforms,
        vertexShader: /* glsl */ `attribute vec4 aF; varying vec2 vU; varying float vK, vS; uniform float uTime;
          void main() { vU = uv; vK = aF.z; vS = aF.w; vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz);
            vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float h = position.y;
            float w = sin(uTime * 13. + aF.w * 9. + h * 3.) * .05 + sin(uTime * 7.3 + aF.w * 5.) * .05;
            vec3 p = c.xyz + r * position.x * s * .5 + vec3(0., h * s * (1. - .32 * min(length(aF.xy), 1.2)), 0.) + (vec3(aF.x, 0., aF.y) + r * w) * h * h * s;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
        fragmentShader: /* glsl */ `varying vec2 vU; varying float vK, vS; uniform float uTime;
          void main() { float x = abs(vU.x - .5) * 2., y = vU.y; float w = sqrt(max(y * 1.7, 0.)) * (1. - y) * 1.28 + .015;
            float a = smoothstep(w, w * .35, x) * smoothstep(0., .05, y); float core = smoothstep(w * .62, 0., x) * smoothstep(.72, .12, y);
            vec3 c = mix(vec3(1., .34, .05), vec3(1., .72, .28), core) * a * 2.2 + vec3(1., .9, .62) * core * 2.6; c = mix(c, vec3(.12, .2, .9) * a, smoothstep(.13, .0, y) * .7);
            gl_FragColor = vec4(c * vK, 1.); }`,
      }),
      max,
    );
    const h = new T.PlaneGeometry(1, 1);
    h.setAttribute("aF", a);
    this.halo = new T.InstancedMesh(
      h,
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.uniforms,
        vertexShader: /* glsl */ `attribute vec4 aF; varying vec2 vU; varying float vK; void main() { vU = uv * 2. - 1.; vK = aF.z; vec4 c = viewMatrix * modelMatrix * instanceMatrix * vec4(0., .45, 0., 1.); float s = length(instanceMatrix[0].xyz); c.xy += position.xy * s * 9.; gl_Position = projectionMatrix * c; }`,
        fragmentShader: /* glsl */ `varying vec2 vU; varying float vK; void main() { float r = max(0., 1. - length(vU)); gl_FragColor = vec4(vec3(1., .5, .16) * (pow(r, 5.) * .75 + r * r * .045) * vK, 1.); }`,
      }),
      max,
    );
    for (const m of [this.mesh, this.halo]) {
      m.frustumCulled = false;
      m.renderOrder = 7;
      m.count = 0;
    }
  }
  add(at: T.Vector3, size = 0.13, on = 1) {
    const f: Flame = { at: at.clone(), size, on, lit: on, lean: new T.Vector2(), now: new T.Vector2(), seed: Math.random() * 10 };
    if (this.list.length < this.max) this.list.push(f);
    return f;
  }
  private m = new T.Matrix4();
  update(dt: number, time: number) {
    this.uniforms.uTime.value = time;
    const a = this.mesh.geometry.attributes.aF as T.InstancedBufferAttribute;
    this.list.forEach((f, i) => {
      f.lit = damp(f.lit, f.on, 9, dt);
      f.now.x = damp(f.now.x, f.lean.x, 7, dt);
      f.now.y = damp(f.now.y, f.lean.y, 7, dt);
      const s = f.size * (0.4 + 0.6 * f.lit);
      this.m.makeScale(s, s, s).setPosition(f.at);
      this.mesh.setMatrixAt(i, this.m);
      this.halo.setMatrixAt(i, this.m);
      const fl = 1 + 0.1 * Math.sin(time * 11 + f.seed * 7) * Math.sin(time * 5.3 + f.seed);
      a.setXYZW(i, f.now.x, f.now.y, f.lit * fl, f.seed);
    });
    for (const m of [this.mesh, this.halo]) {
      m.count = this.list.length;
      m.instanceMatrix.needsUpdate = true;
      m.visible = this.list.length > 0;
    }
    a.needsUpdate = true;
  }
  clear() {
    this.list = [];
  }
  free() {
    for (const m of [this.mesh, this.halo]) {
      m.geometry.dispose();
      (m.material as T.Material).dispose();
      m.dispose();
    }
  }
}

/** A line or rope through whatever points a scene gives it each frame. */
export class Cord {
  mesh: T.Mesh;
  private pos: T.BufferAttribute;
  private nor: T.BufferAttribute;
  constructor(
    private n: number,
    private r: number,
    mat: T.Material,
    private ring = 6,
    twist = 0,
  ) {
    const g = new T.BufferGeometry();
    this.pos = new T.BufferAttribute(new Float32Array(n * (ring + 1) * 3), 3).setUsage(T.DynamicDrawUsage);
    this.nor = new T.BufferAttribute(new Float32Array(n * (ring + 1) * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute("position", this.pos);
    g.setAttribute("normal", this.nor);
    const uv: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= ring; j++) {
        uv.push(j / ring + i * twist, i * 0.4);
        const s = twist ? 0.72 + 0.28 * Math.sin((j / ring) * Math.PI * 4 + i * 2.2) : 1;
        col.push(s, s, s);
      }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < ring; j++) {
        const a = i * (ring + 1) + j,
          b = a + ring + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    this.mesh = new T.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = r > 0.008;
  }
  /** f gives the point at k = 0..1. */
  set(f: (k: number, out: T.Vector3) => void) {
    const pts = Array.from({ length: this.n }, (_, i) => {
      const p = V();
      f(i / (this.n - 1), p);
      return p;
    });
    const t = V(),
      u = V(0.31, 0.2, 0.93),
      a = V(),
      b = V();
    for (let i = 0; i < this.n; i++) {
      t.subVectors(pts[Math.min(this.n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      a.crossVectors(t, u).normalize();
      b.crossVectors(t, a);
      u.crossVectors(a, t); // carried along, so the tube never twists
      for (let j = 0; j <= this.ring; j++) {
        const w = (j / this.ring) * Math.PI * 2,
          x = Math.cos(w),
          y = Math.sin(w),
          k = i * (this.ring + 1) + j;
        const nx = a.x * x + b.x * y,
          ny = a.y * x + b.y * y,
          nz = a.z * x + b.z * y;
        this.pos.setXYZ(k, pts[i].x + nx * this.r, pts[i].y + ny * this.r, pts[i].z + nz * this.r);
        this.nor.setXYZ(k, nx, ny, nz);
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
/** Hanging line between two points: slack 0 is taut. */
export const sag = (a: T.Vector3, b: T.Vector3, slack: number) => (k: number, out: T.Vector3) => {
  out.lerpVectors(a, b, k);
  out.y -= slack * 4 * k * (1 - k);
};

/** The bubble at a sleeper's nose. */
export class Bubble {
  mesh: T.Mesh;
  uniforms = { uTime: { value: 0 }, uWarm: { value: new T.Color(1, 0.62, 0.3) }, uMoon: { value: new T.Color(0.55, 0.72, 1) } };
  constructor() {
    this.mesh = new T.Mesh(
      new T.SphereGeometry(1, 28, 20),
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: this.uniforms,
        vertexShader: `varying vec3 vN, vV; uniform float uTime; void main(){ vec3 p = position * (1. + .03 * sin(uTime * 5. + position.y * 3.)); vec4 v = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -v.xyz; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `varying vec3 vN, vV; uniform vec3 uWarm, uMoon; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - max(dot(n, v), 0.), 2.4);
          float s = smoothstep(.93, .985, dot(n, normalize(vec3(-.45, .6, .66)))) + .5 * smoothstep(.95, .99, dot(n, normalize(vec3(.5, -.5, .7))));
          vec3 c = mix(uMoon, uWarm, .5 + .5 * n.x) * f * 1.1 + vec3(1.4) * s; gl_FragColor = vec4(c, clamp(f * .75 + s + .1, 0., 1.)); }`,
      }),
    );
    this.mesh.renderOrder = 8;
  }
}

export type Bump = { y: number; z: number; r: number; out: number };
/** A cloth painted to be the wall behind it: flung from a fist, pinned up, bulging over
 *  whoever stands under it, and in the end wrapped round somebody's head. */
export class Veil {
  mesh: T.Mesh;
  spread = 0; // 0 still in the fist, 1 on the wall
  bumps: Bump[] = [];
  from = V();
  jolt = 0;
  k = 0; // 0 on the wall, 1 on the head
  head?: T.Object3D;
  cap = { y: 0.3, z: 0, r: 0.46 };
  private pos: T.BufferAttribute;
  private col: T.BufferAttribute;
  private wall: T.Vector3[] = [];
  constructor(
    private photo: T.WebGLRenderTarget,
    readonly x: number,
    readonly z: [number, number],
    readonly y: [number, number],
    private nu = 44,
    private nv = 40,
  ) {
    const g = new T.PlaneGeometry(1, 1, nu, nv);
    this.pos = g.attributes.position as T.BufferAttribute;
    this.pos.setUsage(T.DynamicDrawUsage);
    this.col = new T.BufferAttribute(new Float32Array(this.pos.count * 3).fill(1), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute("color", this.col);
    const m = new T.MeshStandardMaterial({ map: photo.texture, emissiveMap: photo.texture, emissive: 0xffffff, color: 0x5a5a5a, roughness: 0.95, side: T.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor * (gl_FrontFacing ? 1. : .3);");
    };
    this.mesh = new T.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    for (let i = 0; i < this.pos.count; i++) this.wall.push(V());
  }
  /** How far the cloth stands off the wall. */
  private off(y: number, z: number, t: number) {
    let sum = 0;
    for (const b of this.bumps) {
      const dz = (z - b.z) / (b.r * 1.12),
        up = (y - b.y) / (b.r * 1.1);
      const v = up > 0 ? Math.sqrt(Math.max(0, 1 - up * up)) : 1 - 0.13 * Math.min(1, -up / 1.6);
      const h = b.out * Math.exp(-(dz ** 4)) * v * (1 + 0.012 * Math.sin(t * 2.2 + b.z * 5));
      sum += Math.max(0, h) ** 5;
    }
    return 0.022 + sum ** 0.2;
  }
  update(dt: number, t: number) {
    const { nu, nv, pos, col } = this,
      p = V(),
      q = V(),
      n = V(),
      [z0, z1] = this.z,
      [y0, y1] = this.y;
    this.jolt = damp(this.jolt, 0, 9, dt);
    const m = this.head?.matrixWorld;
    let i = 0;
    for (let b = 0; b <= nv; b++)
      for (let a = 0; a <= nu; a++, i++) {
        const u = a / nu,
          v = 1 - b / nv,
          w = this.wall[i];
        // Pinned at the two top corners, so the hem between them hangs a little.
        const z = z1 + (z0 - z1) * u,
          y = y0 + (y1 - y0) * v - 0.05 * 4 * u * (1 - u) * v ** 3;
        w.set(this.x + this.off(y, z, t) + this.jolt * 0.02 * Math.sin(u * 19 + t * 60) + 0.007 * Math.sin(u * 23 + v * 6) * v, y, z);
        if (this.spread < 1) {
          const k = T.MathUtils.clamp(this.spread * 1.6 - 0.6 * (0.5 * u + 0.5 * v), 0, 1),
            e = 1 - (1 - k) ** 3;
          q.copy(w);
          p.copy(this.from).add(q.multiplyScalar(0).set(0.05 * Math.sin(u * 30), 0.05 * Math.sin(v * 27), 0.05 * Math.sin((u + v) * 21)));
          p.lerp(w, e);
          const air = Math.sin(Math.PI * e);
          p.x += air * (0.42 + 0.12 * Math.sin(u * 9 + t * 24));
          p.y += air * 0.12 * Math.sin(u * 7 + t * 19);
        } else p.copy(w);
        if (this.k > 0 && m) {
          // The dome of a head, then straight down in folds.
          const px = (0.5 - u) * 2.1,
            pz = (v - 0.5) * 2.0,
            r = Math.hypot(px, pz),
            f = Math.atan2(pz, px),
            R = this.cap.r,
            quarter = (R * Math.PI) / 2;
          if (r < quarter) q.set(Math.sin(r / R) * Math.cos(f) * R, Math.cos(r / R) * R * 1.12, Math.sin(r / R) * Math.sin(f) * R);
          else {
            const d = r - quarter,
              wide = R + (0.05 * Math.sin(f * 9 + 1) + 0.012 * Math.sin(t * 9 + f * 3)) * Math.min(1, d / 0.16) + d * 0.1;
            q.set(Math.cos(f) * wide, -d, Math.sin(f) * wide);
          }
          q.y += this.cap.y;
          q.z += this.cap.z;
          q.applyMatrix4(m);
          const k = T.MathUtils.clamp(this.k * 1.55 - 0.55 * (1 - u), 0, 1),
            e = k * k * (3 - 2 * k),
            air = Math.sin(Math.PI * e);
          p.lerp(q, e);
          p.y += air * (0.3 + 0.1 * Math.sin(v * 9 + t * 21));
          p.x += air * 0.16 * Math.sin(u * 8 + v * 5 + t * 17);
        }
        pos.setXYZ(i, p.x, p.y, p.z);
      }
    pos.needsUpdate = true;
    const g = this.mesh.geometry;
    g.computeVertexNormals();
    const nor = g.attributes.normal as T.BufferAttribute;
    // Painted light: flat cloth looks exactly like the wall, a bulge does not.
    for (let j = 0; j < pos.count; j++) {
      n.fromBufferAttribute(nor, j);
      const s = lerp(T.MathUtils.clamp(1 + 0.85 * (n.x * 0.62 + n.y * 0.55 - n.z * 0.36 - 0.62), 0.32, 1.3), 0.92 + 0.42 * n.y + 0.22 * n.x, Math.min(1, this.k * 1.5));
      col.setXYZ(j, s, s, s);
    }
    col.needsUpdate = true;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
    this.photo.dispose();
  }
}
