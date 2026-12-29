// What the last scene conjures: a paper scroll, a seal of light on the water, a pillar of
// spray, boards that fly apart, and one very long tongue.
import * as T from "three";
import { Cord } from "../bits";
import type { Many } from "../props";
import type { Stage } from "../stage";
import { clamp, lerp, light, R, smoothstep, V } from "./kit";

const BRUSH = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';

/** A scroll thrown open: paper with writing that begins to burn. */
export class Ribbon {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  private pos: T.BufferAttribute;
  constructor(
    s: Stage,
    private n = 90,
    readonly wide = 0.3,
  ) {
    const words = "大蝦蟇来来　水底長眠　月満三更　疾疾如風　";
    const ink = (g: CanvasRenderingContext2D, colour: string) => {
      g.fillStyle = colour;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `900 92px ${BRUSH}`;
      [...words].forEach((c, i) => {
        g.save();
        g.translate(54 + i * 97, 66);
        g.rotate(Math.PI / 2 + (i % 3) * 0.03 - 0.03);
        g.fillText(c, 0, 0);
        g.restore();
      });
    };
    const map = s.paint("scroll", 2048, 128, (g) => {
      g.fillStyle = "#efe2c0";
      g.fillRect(0, 0, 2048, 128);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(120,90,40,${Math.random() * 0.09})`;
        g.fillRect(Math.random() * 2048, Math.random() * 128, 2 + Math.random() * 40, 1);
      }
      g.fillStyle = "#7c1f22";
      g.fillRect(0, 0, 2048, 7);
      g.fillRect(0, 121, 2048, 7);
      ink(g, "#1a1210");
    });
    const fire = s.paint("scroll-fire", 2048, 128, (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 2048, 128);
      g.filter = "blur(5px)";
      ink(g, "#ff9a30");
      g.filter = "none";
      ink(g, "#fff0c0");
    });
    for (const t of [map, fire]) t.wrapS = T.RepeatWrapping;
    const g = new T.BufferGeometry();
    this.pos = new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute("position", this.pos);
    const uv: number[] = [],
      idx: number[] = [];
    for (let i = 0; i < n; i++) {
      uv.push((i / (n - 1)) * 2.4, 0, (i / (n - 1)) * 2.4, 1);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map, emissiveMap: fire, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.9, side: T.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
  }
  set glow(k: number) {
    this.mesh.material.emissiveIntensity = k;
  }
  /** f gives the middle of the paper at k and which way its width runs. */
  set(f: (k: number, at: T.Vector3, side: T.Vector3) => void) {
    const p = V(),
      s = V();
    for (let i = 0; i < this.n; i++) {
      s.set(0, 1, 0);
      f(i / (this.n - 1), p, s);
      s.normalize().multiplyScalar(this.wide / 2);
      this.pos.setXYZ(i * 2, p.x - s.x, p.y - s.y, p.z - s.z);
      this.pos.setXYZ(i * 2 + 1, p.x + s.x, p.y + s.y, p.z + s.z);
    }
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** A wheel of light written on whatever it lies on. */
export function sigil(s: Stage, size: number, colour = 0xffc060) {
  const map = s.paint("sigil", 1024, 1024, (g) => {
    g.translate(512, 512);
    g.strokeStyle = g.fillStyle = "#fff";
    for (const [r, w] of [[488, 10], [458, 4], [352, 6], [214, 8], [196, 3]] as const) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 76px ${BRUSH}`;
    [..."疾風迅雷水底長眠大蝦蟇来"].forEach((c, i) => {
      g.save();
      g.rotate((i / 12) * Math.PI * 2);
      g.fillText(c, 0, -406);
      g.restore();
    });
    g.lineWidth = 5;
    for (const o of [0, Math.PI / 4]) {
      g.beginPath();
      for (let i = 0; i <= 4; i++) g.lineTo(Math.cos(o + (i * Math.PI) / 2) * 350, Math.sin(o + (i * Math.PI) / 2) * 350);
      g.stroke();
    }
    g.font = `900 270px ${BRUSH}`;
    g.fillText("蟇", 0, 12);
  });
  const m = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ ...light, map, color: new T.Color(colour) }));
  m.renderOrder = 4;
  return m;
}

/** Water thrown up in a pillar. */
export class Geyser {
  root = new T.Group();
  uniforms;
  constructor(s: Stage, at: T.Vector3, r = 2.6) {
    this.uniforms = { tNoise: { value: s.fx.noise }, uTime: { value: 0 }, uH: { value: 0 }, uK: { value: 1 }, uOpen: { value: 0.6 }, uR: { value: r } };
    for (const [k, seed] of [[1, 0], [0.72, 0.37], [1.28, 0.71]] as const) {
      const m = new T.Mesh(
        new T.CylinderGeometry(1, 1, 1, 64, 26, true).translate(0, 0.5, 0),
        new T.ShaderMaterial({
          transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...this.uniforms, uS: { value: seed }, uW: { value: k } },
          vertexShader: /* glsl */ `varying vec2 vU; varying float vF; uniform sampler2D tNoise; uniform float uTime, uH, uOpen, uR, uS, uW;
            void main() { vec3 q = position; float y = q.y, a = uv.x; vU = vec2(a, y);
              float n = texture2D(tNoise, vec2(a * 2. + uS, y * .3 - uTime * .35)).r;
              float r = uR * uW * (1. + uOpen * y * y * 1.5 + (n - .45) * (.25 + 1.1 * y) + .55 * exp(-y * 14.));
              vec3 p = vec3(q.x * r, y * uH * mix(1.15, .7, abs(uW - 1.) * 2.) * (.7 + .62 * texture2D(tNoise, vec2(a * 3. + uS, uTime * .12)).g), q.z * r);
              vec4 w = modelMatrix * vec4(p, 1.); vec3 e = normalize(cameraPosition - w.xyz); vF = abs(dot(normalize(vec3(q.x, 0., q.z)), normalize(vec3(e.x, 0., e.z))));
              gl_Position = projectionMatrix * viewMatrix * w; }`,
          fragmentShader: /* glsl */ `varying vec2 vU; varying float vF; uniform sampler2D tNoise; uniform float uTime, uK, uS, uH;
            void main() { float y = vU.y;
              float a = texture2D(tNoise, vec2(vU.x * 5. + uS, y * uH * .055 - uTime * .9)).g, b = texture2D(tNoise, vec2(vU.x * 13. + uS, y * uH * .11 - uTime * 1.5)).b;
              float s = a * .6 + b * .4, c = smoothstep(mix(.26, .52, y), mix(.52, .86, y), s) * smoothstep(1., .82, y);
              vec3 k = mix(vec3(.07, .14, .28), vec3(.72, .86, 1.) * .95, smoothstep(.35, .85, s)) * (.55 + .6 * (1. - vF));
              gl_FragColor = vec4(k, c * uK * smoothstep(.0, .25, vF) * .92); }`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 5;
      this.root.add(m);
    }
    this.root.position.copy(at);
    s.add(this.root);
    s.each.add(() => (this.uniforms.uTime.value = s.time));
  }
}
/** Drops and spray from where something large has broken the surface. */
export function spray(s: Stage, at: T.Vector3, n: number, up: number, wide: number) {
  for (let i = 0; i < n; i++) {
    const a = R(0, 6.28),
      r = R(0.5, 1) * wide;
    const v = V(Math.cos(a) * r * 0.8, up * R(0.45, 1.05), Math.sin(a) * r * 0.8);
    s.fx.sparks.emit(V(at.x + Math.cos(a) * wide * 0.5, at.y, at.z + Math.sin(a) * wide * 0.5), v, { life: R(0.8, 1.9), w: R(0.012, 0.03), len: 0.05, power: R(0.5, 1.4), c: 0xbcd6ff });
    if (i % 4 === 0) s.fx.smoke.emit(V(at.x + Math.cos(a) * wide * 0.4, at.y, at.z + Math.sin(a) * wide * 0.4), v.multiplyScalar(0.6), { life: R(0.8, 1.7), size: R(0.4, 0.9), grow: 2, alpha: 0.4, drag: 1.4, c: 0xd6e6ff });
  }
}

/** Boards that stood together a moment ago. */
export class Wreck {
  private m: Many;
  private list: { p: T.Vector3; v: T.Vector3; q: T.Quaternion; w: T.Vector3; s: T.Vector3; free: boolean }[];
  /** boards: middle, length along Y, width along X, which way they lean. */
  constructor(
    private s: Stage,
    boards: { at: T.Vector3; long: number; wide: number; thick?: number }[],
    stain = 0xffffff,
  ) {
    this.m = s.props.many("plank", boards.length);
    this.m.tint(stain);
    const up = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
    // The plank lies along Z, two metres long and .3 wide.
    this.list = boards.map((b) => ({ p: b.at.clone(), v: V(), q: up.clone(), w: V(), s: V(b.wide / 0.3, b.thick ?? 1.6, b.long / 2), free: false }));
    s.add(this.m.root);
    this.draw();
  }
  get size() {
    return this.list.length;
  }
  set shown(on: boolean) {
    this.m.root.visible = on;
  }
  at(i: number) {
    return this.list[i].p;
  }
  push(i: number, v: T.Vector3, w: T.Vector3) {
    Object.assign(this.list[i], { v, w, free: true });
  }
  update(dt: number, floor = 0.03) {
    const turn = new T.Quaternion(),
      axis = V();
    for (const b of this.list) {
      if (!b.free) continue;
      b.v.y -= 9.8 * dt;
      b.p.addScaledVector(b.v, dt);
      const rate = b.w.length();
      if (rate > 1e-3) b.q.premultiply(turn.setFromAxisAngle(axis.copy(b.w).divideScalar(rate), rate * dt));
      const lie = Math.abs(V(0, 0, 1).applyQuaternion(b.q).y) * b.s.z,
        low = floor + lie * 0.95;
      if (b.p.y < low && b.p.z < 8.5) {
        b.p.y = low;
        if (b.v.y < -1.2) this.s.sound.play("tile", clamp(-b.v.y * 0.07, 0, 0.5), b.p, { rate: R(0.6, 0.9), vary: 0.1 });
        b.v.y = Math.abs(b.v.y) * 0.24;
        b.v.x *= 0.62;
        b.v.z *= 0.62;
        b.w.multiplyScalar(0.55);
        // Fall flat.
        const n = V(0, 1, 0).applyQuaternion(b.q);
        turn.setFromUnitVectors(n, V(0, Math.sign(n.y) || 1, 0));
        b.q.premultiply(new T.Quaternion().slerp(turn, 0.35));
      }
    }
    this.draw();
  }
  private draw() {
    this.list.forEach((b, i) => this.m.put(i, b.p, b.q, b.s));
  }
}

/** It is a toad, after all. */
export class Tongue {
  private cord: Cord;
  private tip: T.Mesh;
  root = new T.Group();
  k = 0;
  constructor(
    s: Stage,
    readonly from: (out: T.Vector3) => T.Vector3,
    readonly to: (out: T.Vector3) => T.Vector3,
  ) {
    const m = new T.MeshStandardMaterial({ color: 0xe0566c, roughness: 0.16, emissive: 0x4a0d18, envMapIntensity: 1.6, vertexColors: true }),
      m2 = m.clone();
    m2.vertexColors = false;
    this.cord = new Cord(30, 0.11, m, 12);
    this.tip = new T.Mesh(new T.SphereGeometry(0.3, 24, 16), m2);
    this.tip.castShadow = true;
    this.root.add(this.cord.mesh, this.tip);
    s.add(this.root);
    s.each.add(() => this.update(s.time));
    this.update(0);
  }
  private update(time: number) {
    this.root.visible = this.k > 0.01;
    if (!this.root.visible) return;
    const a = this.from(V()),
      b = this.to(V()),
      end = V().lerpVectors(a, b, this.k);
    this.cord.set((u, o) => {
      o.lerpVectors(a, end, u);
      o.y -= Math.sin(u * Math.PI) * 0.12 * (1 - this.k) - Math.sin(u * 9 - time * 40) * 0.05 * Math.sin(u * Math.PI);
    });
    this.tip.position.copy(end);
    const flat = smoothstep(this.k, 0.9, 1);
    this.tip.scale.set(lerp(1, 1.35, flat), lerp(0.8, 1.5, flat), lerp(1.1, 0.5, flat));
  }
}
