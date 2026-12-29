// Faces are drawn by the shader itself: every lid, iris and lip is a formula, so
// expressions stay razor sharp in a close-up and can melt from one into another.
import * as T from "three";

export const features = [
  "open", // upper lid: 0 shut, 1 relaxed, 1.3 startled
  "wink", // subtracts from the figure's left eye only
  "happy", // 1 turns a shut eye into a ^ instead of a drooping line
  "slant", // + angry, - pleading
  "squint", // lower lid pushed up by the cheek
  "iris", // iris size; small means terror
  "gx",
  "gy",
  "brow", // height
  "tilt", // + angry, - worried
  "mouth", // opening
  "wide", // mouth width
  "smile", // + corners up
  "round", // o shape
  "teeth", // clenched
  "blush",
  "wet", // trembling highlights
  "pale", // below zero the face turns red instead
] as const;
export type Feature = (typeof features)[number];
export type Look = Record<Feature, number>;
const base: Look = {
  open: 1, wink: 0, happy: 0, slant: 0, squint: 0, iris: 1, gx: 0, gy: 0, brow: 0, tilt: 0,
  mouth: 0, wide: 1, smile: 0.6, round: 0, teeth: 0, blush: 0.35, wet: 0, pale: 0,
};
const look = (o: Partial<Look> = {}): Look => ({ ...base, ...o });
export const looks = {
  calm: look(),
  keen: look({ open: 0.86, slant: 0.35, tilt: 0.55, brow: -0.25, smile: 0.1 }),
  grin: look({ open: 0.95, squint: 0.3, slant: 0.2, tilt: 0.35, mouth: 0.42, wide: 1.25, smile: 1, blush: 0.6 }),
  joy: look({ open: 0, happy: 1, brow: 0.5, mouth: 0.75, wide: 1.2, smile: 1, blush: 0.9 }),
  soft: look({ open: 0.8, squint: 0.2, brow: 0.2, tilt: -0.25, smile: 0.7, blush: 0.7 }),
  shut: look({ open: 0, smile: 0.1 }),
  sleep: look({ open: 0, tilt: -0.2, mouth: 0.25, wide: 0.55, round: 0.7, smile: 0 }),
  shock: look({ open: 1.32, iris: 0.62, brow: 0.95, mouth: 0.8, wide: 0.75, round: 0.8, smile: -0.2, pale: 0.4, blush: 0 }),
  alert: look({ open: 1.18, iris: 0.86, brow: 0.45, tilt: 0.3, mouth: 0.12, wide: 0.6, round: 0.6, smile: -0.2 }),
  fear: look({ open: 1.12, iris: 0.72, slant: -0.4, brow: 0.6, tilt: -1, mouth: 0.4, wide: 1.1, smile: -0.7, wet: 1, pale: 0.5, blush: 0.1 }),
  strain: look({ open: 0.55, squint: 0.55, slant: 0.7, tilt: 1, brow: -0.6, mouth: 0.5, wide: 1.15, smile: -0.5, teeth: 1 }),
  roar: look({ open: 0.9, slant: 0.8, tilt: 1, brow: -0.4, iris: 0.86, mouth: 1.15, wide: 1.25, smile: 0.1 }),
  sad: look({ open: 0.75, slant: -0.5, tilt: -0.9, brow: 0.25, smile: -0.7, wet: 1 }),
  smug: look({ open: 0.6, slant: 0.1, tilt: 0.3, brow: 0.2, smile: 0.9, wide: 1.1, wink: 0.1 }),
} satisfies Record<string, Look>;
export type Mood = keyof typeof looks;

export type FaceStyle = {
  eye: [x: number, y: number, w: number, h: number]; // centre and half size of one eye
  iris: number;
  glow: number;
  ink: number;
  brow: [x: number, y: number, len: number, thick: number];
  browInk: number;
  mouth: [y: number, w: number];
  lip: number;
  lipstick: number;
  lashes: number;
  cheek: [x: number, y: number, r: number];
};
export const styles = {
  ninja: {
    eye: [0.139, 1.116, 0.067, 0.087], iris: 0x7a3f1d, glow: 0xe8963e, ink: 0x1a0f18,
    brow: [0.139, 1.248, 0.066, 0.0155], browInk: 0x1c121b, mouth: [0.984, 0.046],
    lip: 0x5b1f24, lipstick: 0, lashes: 0, cheek: [0.222, 1.005, 0.055],
  },
  princess: {
    eye: [0.135, 1.056, 0.067, 0.09], iris: 0x5a2148, glow: 0xe0668f, ink: 0x1f0d1c,
    brow: [0.13, 1.186, 0.048, 0.0085], browInk: 0x3a1c2c, mouth: [0.932, 0.034],
    lip: 0x7a1d2c, lipstick: 1, lashes: 1, cheek: [0.205, 0.962, 0.056],
  },
  guard: {
    eye: [0.119, 1.128, 0.045, 0.05], iris: 0x2e1c14, glow: 0x8a5a34, ink: 0x1a0f12,
    brow: [0.126, 1.206, 0.062, 0.028], browInk: 0x1d141a, mouth: [0.948, 0.07],
    lip: 0x6b2420, lipstick: 0, lashes: 0, cheek: [0.215, 1.02, 0.06],
  },
} satisfies Record<string, FaceStyle>;

const pars = /* glsl */ `
varying vec3 vRest;
uniform float uF[${features.length}];
uniform vec4 uEye, uBrow; uniform vec3 uCheek; uniform vec2 uMouth;
uniform vec3 uIris, uGlow, uInk, uBrowInk, uLip; uniform float uStick, uLash, uTime;
float eyeGloss = 0.; vec3 eyeLight = vec3(0.);
#define OPEN uF[0]
#define WINK uF[1]
#define HAPPY uF[2]
#define SLANT uF[3]
#define SQUINT uF[4]
#define IRIS uF[5]
#define GAZE vec2(uF[6],uF[7])
#define BROW uF[8]
#define TILT uF[9]
#define MOUTH uF[10]
#define WIDE uF[11]
#define SMILE uF[12]
#define ROUND uF[13]
#define TEETH uF[14]
#define BLUSH uF[15]
#define WET uF[16]
#define PALE uF[17]
float cover(float d, float w) { return clamp(.5 - d / w, 0., 1.); }
float oval(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.) * min(r.x, r.y); }
float lid(float x, float shut) {
  float H = uEye.w, ax = min(abs(x), 1.);
  float arch = pow(1. - pow(ax, 2.5), .55);
  float line = mix(-.42 * H * (1. - ax * ax) + H * .02 * x, H * (.5 * (1. - ax * ax) - .18), HAPPY);
  float y = mix(line, H * arch * (1. + .1 * x) * min(shut, 1.) + H * .16 * max(shut - 1., 0.) * arch, smoothstep(0., 1., min(shut, 1.)));
  return y + SLANT * x * H * .34 * smoothstep(0., .5, shut);
}
vec3 paintFace(vec3 skin) {
  vec2 q = vRest.xy; float front = smoothstep(.06, .12, vRest.z);
  float w = max(fwidth(q.y), fwidth(q.x)) * 1.1 + 1e-5;
  float side = sign(q.x);
  vec3 c = skin;
  c = mix(c, c * vec3(.78, .9, 1.02), max(PALE, 0.) * .55 * smoothstep(1.1, 1.3, q.y));
  c = mix(c, c * vec3(1.06, .5, .46), clamp(-PALE, 0., 1.) * smoothstep(1.32, .9, q.y)); // holding one's breath
  // Cheeks.
  float ch = length((vec2(abs(q.x), q.y) - uCheek.xy) / vec2(1.25, .85)) / uCheek.z;
  c = mix(c, c * vec3(1.02, .62, .6), BLUSH * exp(-ch * ch * 1.3) * .8);
  // Eyes, in half-width units; +x is the outer corner.
  vec2 e = vec2(abs(q.x) - uEye.x, q.y - uEye.y);
  float shut = clamp(OPEN - (side > 0. ? WINK : 0.), 0., 1.4);
  float x = e.x / uEye.z, ax = min(abs(x), 1.);
  float bowl = pow(1. - pow(ax, 2.3), .7);
  float H = uEye.w;
  float line = mix(-.42 * H * (1. - ax * ax) + H * .02 * x, H * (.5 * (1. - ax * ax) - .18), HAPPY);
  float up = lid(x, shut);
  float low = mix(-H * .8 * bowl * (1. - SQUINT * .55), line, HAPPY * (1. - min(shut, 1.)));
  low = min(low, up);
  float in_x = (1. - abs(x)) * uEye.z;
  float slope = 1. / sqrt(1. + .55 * ax * ax * 4. * smoothstep(.1, .9, shut));
  float inside = min(min((up - e.y) * slope, (e.y - low) * slope), in_x * 1.4);
  float eye = cover(-inside, w) * front * step(.04, shut);
  vec2 g = GAZE * vec2(uEye.z * .36, H * .28); g.x *= side;
  vec2 ir = vec2(.735 * uEye.z, .8 * H) * mix(1., IRIS, 1.);
  vec2 ic = e - vec2(g.x - uEye.z * .06, g.y + H * .04);
  float rr = length(ic / ir);
  vec3 white = mix(vec3(.93, .9, .9), vec3(1., .985, .97), smoothstep(-H, H * .3, e.y));
  float vert = smoothstep(ir.y, -ir.y, ic.y);
  vec3 iris = mix(uIris * .45, mix(uIris, uGlow, smoothstep(.35, 1., vert)), smoothstep(-.1, .75, vert));
  iris = mix(iris, uGlow * 1.25, .55 * smoothstep(.62, .86, rr) * smoothstep(.45, 1., vert));
  iris *= mix(1., .34, smoothstep(.84, .98, rr));
  iris = mix(iris, uInk * .6, cover(oval(ic, ir * vec2(.42, .46)), w * 1.5));
  vec3 eb = mix(white, iris, cover((rr - 1.) * min(ir.x, ir.y), w));
  eb *= mix(1., .58, smoothstep(H * .34, 0., up - e.y) * step(.2, shut));
  vec2 hl = ic * vec2(side, 1.);
  float tremble = WET * .0022 * sin(uTime * 23.);
  float h1 = cover(oval(hl - vec2(-ir.x * .34 + tremble, ir.y * .4), ir * vec2(.3, .29)), w * 1.4);
  float h2 = cover(oval(hl - vec2(ir.x * .36, -ir.y * .42 - tremble), ir * vec2(.15, .14) * (1. + WET * .7)), w * 1.4);
  float hi = max(h1, h2 * .85) * step(rr, 1.25);
  eb = mix(eb, vec3(1.), hi);
  c = mix(c, eb, eye);
  eyeGloss = eye; eyeLight = eb * eye * .07 + vec3(.32) * hi * eye;
  // Soft shadow of the socket, then the lash line.
  float sock = smoothstep(H * .42, 0., abs(e.y - up)) * smoothstep(1.35, .7, abs(x)) * (1. - eye);
  c = mix(c, c * vec3(.86, .7, .72), sock * .35 * front);
  float ex = max(abs(x) - .985, 0.) * uEye.z;
  float outer = smoothstep(-1.05, .8, x);
  float thick = mix(.003, .0145, outer) * mix(.75, 1., smoothstep(0., .4, shut)) * (1. - .55 * smoothstep(.86, 1., abs(x)) * smoothstep(.2, .6, shut));
  float lash = length(vec2(ex, (e.y - up) * slope)) - thick * .5;
  float inkA = cover(lash, w) * front;
  float under = abs(e.y - low) * slope - .0015;
  inkA = max(inkA, cover(under, w) * step(abs(x), .97) * smoothstep(-.9, .6, x) * .85 * front * step(.12, shut));
  if (uLash > .5) for (int i = 0; i < 3; i++) {
    float k = float(i), lx = .93 - k * .2, s1 = min(shut, 1.);
    vec2 a = vec2(uEye.z * lx, lid(lx, shut));
    vec2 b = a + mix(vec2(.017, mix(-.012, .004, HAPPY)), vec2(.019 - k * .004, .010 + k * .004), smoothstep(.1, .5, s1));
    vec2 pa = e - a, ba = b - a; float t = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
    inkA = max(inkA, cover(length(pa - ba * t) - .0032 * (1. - t * .9), w) * front);
  }
  c = mix(c, uInk, inkA);
  // Brows.
  vec2 b = vec2(abs(q.x), q.y) - vec2(uBrow.x, uBrow.y + BROW * .024);
  float bx = b.x / uBrow.z; float ang = TILT * .33;
  float by = b.y - (.17 * (1. - bx * bx) - .1) * uBrow.z * (1. - .6 * abs(TILT)) - ang * b.x;
  float bt = uBrow.w * (.62 + .38 * smoothstep(1., -.6, bx)) * (1. - .75 * smoothstep(.35, 1.05, bx));
  float bd = length(vec2(max(abs(b.x) - uBrow.z, 0.), by)) - bt * .5;
  c = mix(c, uBrowInk, cover(bd, w) * front);
  // Mouth.
  vec2 m = vec2(q.x, q.y - uMouth.x); float mw = uMouth.y * WIDE * mix(1., .62, ROUND);
  float mx = m.x / mw, am = min(abs(mx), 1.);
  float curve = SMILE * uMouth.y * .34 * (am * am - .38);
  float drop = MOUTH * uMouth.y * mix(1., 1.35, ROUND);
  float box = pow(max(1. - pow(am, 5.), 0.), .5); // clenched, the lips are drawn back square
  float lipT = curve + mix(0., drop * .42 * sqrt(1. - am * am), ROUND) + TEETH * drop * .42 * box;
  float lipB = curve - drop * mix(mix(pow(1. - am * am, .62), .62 * box, TEETH), .9 * sqrt(1. - am * am), ROUND);
  float mi = min(min(lipT - m.y, m.y - lipB), (1. - abs(mx)) * mw);
  float hole = cover(-mi, w) * front * step(.03, MOUTH);
  vec3 inn = mix(uLip * .42, uLip, smoothstep(lipT, lipB, m.y));
  inn = mix(inn, vec3(.93, .42, .42), cover(oval(m - vec2(0., lipB + drop * .06), vec2(mw * .56, drop * .42)), w * 2.));
  float teeth = cover(m.y * -1. + lipT - drop * mix(.2, 1.2, TEETH), w) * smoothstep(1., .86, abs(mx));
  inn = mix(inn, vec3(.98, .96, .93), teeth * step(.2, MOUTH) * (1. - ROUND * (1. - TEETH)));
  float bite = min(abs(m.y - mix(lipT, lipB, .5)) - .0011, abs(fract(mx * 2.5 + .5) - .5) * mw * .4 - .0004);
  inn *= 1. - .34 * TEETH * cover(bite, w);
  c = mix(c, inn, hole);
  float ml = length(vec2(max(abs(m.x) - mw, 0.), m.y - lipT)) - mix(.0034, .0034, uStick) * (1. - .45 * am);
  float ol = max(cover(ml, w), cover(abs(m.y - lipB) - .0013, w) * step(abs(mx), 1.) * step(.03, MOUTH));
  c = mix(c, mix(uLip * .55, vec3(.72, .08, .14), uStick), ol * front);
  if (uStick > .5) {
    float lp = oval(m - vec2(0., curve - .004), vec2(mw * .42, .0085)); 
    c = mix(c, vec3(.82, .12, .17), cover(lp, w * 1.5) * front * (1. - step(.12, MOUTH)));
  }
  return c;
}
`;

/** Soft terminator so skin glows a little where light runs out. Diffuse only: the
 *  highlight must still die with the light, or grazing edges blow up into sparks. */
export const softSkin = (s: string) =>
  s.replace(
    "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
    `float nl = dot(geometryNormal, directLight.direction);
  vec3 bleed = pow(saturate((nl + vec3(.42, .2, .14)) / vec3(1.42, 1.2, 1.14)), vec3(1.35)) * directLight.color;
  reflectedLight.directDiffuse += mix(irradiance, bleed, .8) * BRDF_Lambert( material.diffuseColor );`,
  );

/** Shared by every figure: a floor under the darkness, and a line of light round the edge. */
export const tone = {
  uLift: { value: 0.1 },
  uEdge: { value: new T.Color(0.32, 0.42, 0.7) },
  uFog: { value: new T.Color(0, 0, 0) }, // smoke thick enough to lose people in
  uFogAt: { value: new T.Vector2(1e4, 2e4) },
};
export function dress(m: T.MeshStandardMaterial, skin = false, eyes = false) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, tone);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uLift; uniform vec3 uEdge, uFog; uniform vec2 uFogAt;")
      .replace("#include <fog_fragment>", `#include <fog_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, smoothstep(uFogAt.x, uFogAt.y, length(vViewPosition)) * ${eyes ? ".35" : "1."});`)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * uLift${skin ? " * vec3(1.35, 1.2, 1.15)" : ""};
  { vec3 wn = inverseTransformDirection(normal, viewMatrix); float f = 1. - saturate(dot(normal, normalize(vViewPosition)));
    totalEmissiveRadiance += uEdge * (.25 + diffuseColor.rgb) * f * f * f * smoothstep(-.35, .75, wn.y); }`,
      );
  };
  const key = m.customProgramCacheKey?.() ?? "";
  m.customProgramCacheKey = () => `${key}:dress${skin}${eyes}`;
  return m;
}

export class Face {
  now: Look = look();
  uniforms;
  constructor(style: FaceStyle) {
    const col = (h: number) => new T.Color(h);
    this.uniforms = {
      uF: { value: features.map((f) => this.now[f]) },
      uEye: { value: new T.Vector4(...style.eye) },
      uBrow: { value: new T.Vector4(...style.brow) },
      uCheek: { value: new T.Vector3(...style.cheek) },
      uMouth: { value: new T.Vector2(...style.mouth) },
      uIris: { value: col(style.iris) },
      uGlow: { value: col(style.glow) },
      uInk: { value: col(style.ink) },
      uBrowInk: { value: col(style.browInk) },
      uLip: { value: col(style.lip) },
      uStick: { value: style.lipstick },
      uLash: { value: style.lashes },
      uTime: { value: 0 },
    };
  }
  set(l: Partial<Look>) {
    Object.assign(this.now, l);
    features.forEach((f, i) => (this.uniforms.uF.value[i] = this.now[f]));
  }
  wear(m: T.MeshStandardMaterial) {
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n" + pars)
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = paintFace(diffuseColor.rgb);")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .1, eyeGloss);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += eyeLight;")
        .replace("#include <lights_physical_pars_fragment>", softSkin(T.ShaderChunk.lights_physical_pars_fragment));
    };
    m.customProgramCacheKey = () => "face";
    return m;
  }
}
