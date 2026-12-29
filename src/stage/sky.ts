// Out of doors: a great moon, moving cloud, mist lying in the hollows and dark water. All of it
// is drawn by formula; nothing here is a picture.
import * as T from "three";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
type Num3 = [number, number, number];
export type SkyLook = {
  moon: Num3; // direction
  size?: number; // radius of the disc, radians
  zenith?: number;
  horizon?: number;
  glow?: number; // colour round the moon
  cloud?: number; // 0 clear .. 1 covered
  stars?: number;
  /** Seen from indoors: the walls of the house, and the one opening that looks out of it. Boards
   *  shrink and doors never quite meet; without this the night would shine in at every crack. */
  house?: { walls: [Num3, Num3]; open: [Num3, Num3] };
};
type Haze = { uHaze: { value: T.Color }; uHazeAt: { value: T.Vector3 } };
const noise = /* glsl */ `
uniform sampler2D tNoise;
float fog(vec2 p) { return texture2D(tNoise, p).r * .6 + texture2D(tNoise, p * 2.7 + .3).g * .28 + texture2D(tNoise, p * 6.1).b * .12; }
`;

export class Sky {
  mesh: T.Mesh;
  uniforms;
  constructor(tNoise: T.Texture, o: SkyLook, haze: Haze = { uHaze: { value: new T.Color(0) }, uHazeAt: { value: V(1e4, 2e4) } }) {
    const far: Num3 = [1e5, 2e5, 3e5],
      { walls, open } = o.house ?? { walls: [far, far], open: [far, far] };
    this.uniforms = {
      tNoise: { value: tNoise },
      uHaze: haze.uHaze,
      uHazeAt: haze.uHazeAt,
      uWall0: { value: V(...walls[0]) },
      uWall1: { value: V(...walls[1]) },
      uOpen0: { value: V(...open[0]) },
      uOpen1: { value: V(...open[1]) },
      uMoon: { value: V(...o.moon).normalize() },
      uSize: { value: o.size ?? 0.09 },
      uTop: { value: new T.Color(o.zenith ?? 0x060d22) },
      uLow: { value: new T.Color(o.horizon ?? 0x2c4674) },
      uGlow: { value: new T.Color(o.glow ?? 0xa9c6ff) },
      uCloud: { value: o.cloud ?? 0.5 },
      uStars: { value: o.stars ?? 1 },
      uTime: { value: 0 },
      uDrift: { value: new T.Vector2(0.006, 0.0015) },
      // One moon, unless somebody has ordered more: how many above and below it, how far apart in
      // its own radii, and how high a stick has gone through them (in the same measure).
      uMoons: { value: V(0, 2.1, -99) },
    };
    this.mesh = new T.Mesh(
      new T.SphereGeometry(1, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 10., 1.); gl_Position = p.xyww; }`,
        fragmentShader: /* glsl */ `
          varying vec3 vD; uniform vec3 uMoon, uTop, uLow, uGlow, uMoons; uniform float uSize, uCloud, uStars, uTime; uniform vec2 uDrift;
          uniform vec3 uWall0, uWall1, uOpen0, uOpen1, uHaze, uHazeAt;
          ${noise}
          float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
          void main() {
            vec3 d = normalize(vD);
            // Where does this line of sight leave the house?
            vec3 w0 = (uWall0 - cameraPosition) / d, w1 = (uWall1 - cameraPosition) / d, near = min(w0, w1), far = max(w0, w1);
            float go = min(min(far.x, far.y), far.z);
            if (go > max(max(max(near.x, near.y), near.z), 0.)) {
              vec3 e = cameraPosition + d * go;
              if (any(lessThan(e, uOpen0)) || any(greaterThan(e, uOpen1))) {
                gl_FragColor = vec4(mix(vec3(.004, .0032, .004), uHaze, smoothstep(uHazeAt.x, uHazeAt.y, go)), 1.);
                return;
              }
            }
            float up = max(d.y, 0.), c = dot(d, uMoon), a = acos(clamp(c, -1., 1.));
            vec3 col = mix(uLow, uTop, pow(smoothstep(-.05, .75, d.y), .55));
            // Stars, thinning out near the moon.
            vec2 g = vec2(atan(d.x, d.z) * 26., d.y * 34.); vec2 i = floor(g), f = fract(g) - .5;
            float h = h21(i); vec2 o = (vec2(h21(i + 3.1), h21(i + 7.7)) - .5) * .7;
            float s = smoothstep(.07 * h, 0., length(f - o)) * step(.55, h) * (.55 + .45 * sin(uTime * (1. + h * 3.) + h * 50.));
            col += uStars * s * (.35 + h) * smoothstep(uSize * 1.2, uSize * 7., a) * smoothstep(-.02, .16, d.y) * 1.3;
            // The disc, with its seas.
            vec3 r = normalize(cross(vec3(0., 1., 0.), uMoon)), u = cross(uMoon, r);
            vec2 m = vec2(dot(d, r), dot(d, u)) / sin(uSize);
            float next = 0.;
            if (uMoons.x > 0. && c > 0.) {
              // Whichever of them is nearest; and as many again of its light.
              next = clamp(floor(m.y / uMoons.y + .5), -uMoons.x, uMoons.x);
              float side = m.x / .085, tall = m.y, joint = abs(fract(tall * .4) - .5);
              m.y -= next * uMoons.y;
              if (abs(side) < 1. && tall < uMoons.z - .5 * abs(side) && length(m) > .985)
                col = mix(vec3(.62, .66, .3), vec3(.2, .26, .1), side * side) * (1. - .45 * smoothstep(.03, .01, joint));
              a = min(a, length(m) * uSize);
            }
            float disc = smoothstep(1., .985, length(m)) * step(0., c);
            float sea = smoothstep(.42, .72, fog(m * .11 + .37 + next * .31)) * .42 + smoothstep(.5, .8, fog(m * .3 + 1.7 + next)) * .16;
            vec3 face = vec3(1., .955, .83) * (1.12 - sea * 1.25) * (.8 + .2 * sqrt(max(0., 1. - dot(m, m))));
            if (uMoons.x > 0. && uMoons.z > (next - .5) * uMoons.y) {
              // Once there is a stick in it, there can be no doubt what it is.
              vec3 dough = next > .5 ? vec3(1., .36, .47) : next < -.5 ? vec3(.44, .7, .2) : vec3(1., .95, .86);
              face = dough * (.5 + .46 * sqrt(max(0., 1. - dot(m, m)))) * (1.03 - .12 * sea) + .35 * smoothstep(.32, .1, length(m - vec2(-.38, .42)));
            }
            // Cloud drifting across, silver where the moon stands behind it.
            vec2 q = d.xz / (up + .22) * .16 + uDrift * uTime;
            float n = fog(q) * .72 + fog(q * 2.3 - uDrift * uTime * 1.6) * .28;
            float cl = smoothstep(1. - uCloud * .72, 1.12 - uCloud * .5, n + .12) * smoothstep(-.02, .1, d.y);
            float halo = exp(-a / (uSize * 1.5)) * .85 + exp(-a / (uSize * 5.5)) * .34;
            col = mix(col + face * disc, col, cl * .82);
            col += uGlow * halo * (.42 + .3 * cl);
            col = mix(col, uLow * 1.15 + uGlow * (.05 + halo * .95) , cl * .62);
            gl_FragColor = vec4(col, 1.);
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -20;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
  }
}

/** Sheets of mist, one above another, thinning towards the top. */
export class Mist {
  root = new T.Group();
  uniforms;
  constructor(tNoise: T.Texture, o: { y: number; depth?: number; layers?: number; size?: number; scale?: number; colour?: number; lit?: number; moon: Num3; thick?: number; at?: [number, number]; hole?: number }) {
    const n = o.layers ?? 4;
    this.uniforms = {
      tNoise: { value: tNoise },
      uTime: { value: 0 },
      uC: { value: new T.Color(o.colour ?? 0x26395e) },
      uLit: { value: new T.Color(o.lit ?? 0x9fbcf0) },
      uMoon: { value: V(...o.moon).normalize() },
      uScale: { value: o.scale ?? 0.012 },
      uThick: { value: o.thick ?? 1 },
      uHole: { value: o.hole ?? 0 },
      uSize: { value: (o.size ?? 240) / 2 },
    };
    const g = new T.PlaneGeometry(o.size ?? 240, o.size ?? 240).rotateX(-Math.PI / 2);
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0;
      const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { ...this.uniforms, uK: { value: k } },
        vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          varying vec3 vW; uniform vec3 uC, uLit, uMoon; uniform float uTime, uK, uScale, uThick, uHole, uSize; ${noise}
          void main() {
            vec2 p = vW.xz * uScale + vec2(uTime * .0021, uTime * .0011) * (1. + uK) + uK * .137;
            float a = fog(p), b = fog(p + uMoon.xz * .022);
            float d = smoothstep(mix(.2, .56, uK), mix(.62, .86, uK), a);
            vec3 e = cameraPosition - vW; float far = length(e.xz);
            float edge = smoothstep(uSize, uSize * .55, length(vW.xz - cameraPosition.xz * 0.));
            float graze = smoothstep(.0, .14, abs(e.y) / max(length(e), .1));
            float alpha = d * uThick * mix(.85, .5, uK) * edge * graze * smoothstep(uHole, uHole * 1.7 + 4., length(vW.xz));
            float lit = clamp(.42 + (a - b) * 5.5 + uK * .34, 0., 1.3);
            gl_FragColor = vec4(mix(uC, uLit, lit * .62) * (.7 + .5 * uK), alpha * smoothstep(.5, 5., far));
          }`,
      });
      const q = new T.Mesh(g, m);
      q.position.set(o.at?.[0] ?? 0, o.y + k * (o.depth ?? 3), o.at?.[1] ?? 0);
      q.renderOrder = 2 + i;
      this.root.add(q);
    }
  }
  free() {
    this.root.removeFromParent();
    this.root.children.forEach((c) => {
      (c as T.Mesh).geometry.dispose();
      ((c as T.Mesh).material as T.Material).dispose();
    });
  }
}

/** Black water with the moon broken up in it. */
export class Water {
  mesh: T.Mesh;
  uniforms;
  private next = 0;
  constructor(tNoise: T.Texture, o: { y: number; size?: number; moon: Num3; deep?: number; sky?: number; at?: [number, number] }) {
    this.uniforms = {
      tNoise: { value: tNoise },
      uTime: { value: 0 },
      uMoon: { value: V(...o.moon).normalize() },
      uDeep: { value: new T.Color(o.deep ?? 0x050b18) },
      uSky: { value: new T.Color(o.sky ?? 0x35548c) },
      uRing: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, -100, 0)) },
    };
    this.mesh = new T.Mesh(
      new T.PlaneGeometry(o.size ?? 220, o.size ?? 220).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          varying vec3 vW; uniform vec3 uMoon, uDeep, uSky; uniform vec4 uRing[3]; uniform float uTime; uniform sampler2D tNoise;
          void main() {
            vec3 e = normalize(cameraPosition - vW); float far = length(cameraPosition - vW);
            vec2 p = vW.xz; vec2 g = vec2(0.);
            g += (texture2D(tNoise, p * .035 + uTime * vec2(.004, .003)).rg - .5) * 1.3;
            g += (texture2D(tNoise, p * .11 - uTime * vec2(.009, .005)).ba - .5) * .8;
            g += (texture2D(tNoise, p * .37 + uTime * vec2(.02, -.013)).gr - .5) * .45;
            float foam = 0.;
            for (int i = 0; i < 3; i++) { vec4 r = uRing[i]; float t = uTime - r.z; if (t < 0. || t > 6.) continue;
              vec2 q = p - r.xy; float l = length(q), w = l - t * 5.5; float a = r.w * exp(-t * .8) * exp(-w * w * .22);
              g += q / max(l, .1) * a * cos(w * 2.6) * 1.6; foam += a * smoothstep(.2, 1., texture2D(tNoise, p * .12 + t * .02).r + .35) * .8 + r.w * exp(-t * 1.4) * smoothstep(5. + t * 2., 1., l) * texture2D(tNoise, p * .2 - t * .06).g; }
            vec3 n = normalize(vec3(g.x * .34, 1., g.y * .34));
            float fr = .03 + .97 * pow(1. - max(dot(n, e), 0.), 5.);
            vec3 r = reflect(-e, n); r.y = abs(r.y);
            vec3 sky = mix(uSky, uSky * .16, smoothstep(0., .7, r.y));
            float m = max(dot(r, uMoon), 0.);
            vec3 c = mix(uDeep, sky, fr) + vec3(1., .95, .82) * (pow(m, 420.) * 5. + pow(m, 60.) * .28);
            c = mix(c, vec3(.62, .74, .95) * .62, clamp(foam, 0., .92));
            c = mix(c, uSky * .3, smoothstep(50., 130., far));
            gl_FragColor = vec4(c, 1.);
          }`,
      }),
    );
    this.mesh.position.set(o.at?.[0] ?? 0, o.y, o.at?.[1] ?? 0);
  }
  /** Something fell in, or came out. */
  ring(x: number, z: number, power = 1) {
    this.uniforms.uRing.value[this.next].set(x, z, this.uniforms.uTime.value, power);
    this.next = (this.next + 1) % 3;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
  }
}

/** Moonlight made visible where it falls through an opening. */
export class Shaft {
  mesh: T.Mesh;
  uniforms;
  constructor(tNoise: T.Texture, o: { corners: [Num3, Num3]; dir: Num3; length: number; slices?: number; colour?: number; power?: number }) {
    // corners: two opposite corners of an upright opening facing Z.
    const [a, b] = o.corners,
      n = o.slices ?? 12,
      d = V(...o.dir).normalize().multiplyScalar(o.length);
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    const quad = (p: T.Vector3, q: T.Vector3, u0: number, u1: number, w: number) => {
      const i = pos.length / 3;
      for (const [s, u, v] of [[p, u0, 0], [q, u1, 0], [q.clone().add(d), u1, 1], [p.clone().add(d), u0, 1]] as const) {
        pos.push(s.x, s.y, s.z);
        uv.push(u, v, w);
      }
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * k;
      quad(V(x, a[1], a[2]), V(x, b[1], b[2]), 0, 1, 1);
    }
    for (let i = 0; i < 6; i++) {
      const y = a[1] + (b[1] - a[1]) * ((i + 0.5) / 6);
      quad(V(a[0], y, a[2]), V(b[0], y, b[2]), 0, 1, 0);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("aUv", new T.Float32BufferAttribute(uv, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.uniforms = { tNoise: { value: tNoise }, uTime: { value: 0 }, uC: { value: new T.Color(o.colour ?? 0xa9c6ff).multiplyScalar(o.power ?? 0.06) }, uBars: { value: 8 } };
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: this.uniforms,
        vertexShader: `attribute vec3 aUv; varying vec3 vU, vW, vN; void main(){ vU = aUv; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `varying vec3 vU, vW, vN; uniform sampler2D tNoise; uniform vec3 uC; uniform float uTime, uBars;
          void main(){ float facing = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
            float a = smoothstep(0., .12, vU.x) * smoothstep(1., .88, vU.x) * pow(max(0., 1. - vU.y), 1.15) * smoothstep(0., .03, vU.y);
            if (vU.z < .5) a *= .35 + .65 * smoothstep(.12, .3, abs(fract(vU.x * uBars) - .5));
            float n = texture2D(tNoise, vW.xz * .13 + vec2(uTime * .006, vW.y * .1)).r;
            gl_FragColor = vec4(uC * a * facing * (.45 + n) * smoothstep(.3, 1.4, length(cameraPosition - vW)), 1.); }`,
      }),
    );
    this.mesh.renderOrder = 5;
    this.mesh.frustumCulled = false;
  }
}
