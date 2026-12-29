// Scene -> occlusion, depth of field, bloom -> grade. The last pass also draws what makes a
// game feel fast: speed lines, impact frames, and the slanted close-up that cuts in.
import * as T from "three";

export const CUT = 2; // figures on this layer can appear in the cut-in
const quad = /* glsl */ `out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv = p; gl_Position = vec4(p*2.-1.,0.,1.); }`;
const head = `precision highp float; in vec2 uv; out vec4 o;`;
const depthLib = `uniform highp sampler2D depth; uniform float near, far;
float dist(vec2 p){ float z = texture(depth,p).r*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }`;
function pass(fragment: string, uniforms: Record<string, unknown>, add = false) {
  return new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: quad,
    fragmentShader: head + fragment,
    uniforms: Object.fromEntries(
      Object.entries(uniforms).map(([k, value]) => [k, { value }]),
    ),
    depthTest: false,
    depthWrite: false,
    blending: add ? T.AdditiveBlending : T.NoBlending,
  });
}
export type Grade = {
  exposure: number;
  shadow: T.Color; // added to darks
  gain: T.Color; // multiplies lights
  saturation: number;
};
export type Tier = {
  pixels: number;
  shadow: number;
  occlusion: boolean;
  focus: boolean;
  samples: number;
  /** Is there room for more of somebody than the story needs? */
  crowd: boolean;
};
// Chosen by trial before the film begins, then lowered if frames run long.
export const tiers: Tier[] = [
  { pixels: 2.3e6, shadow: 2048, occlusion: true, focus: true, samples: 4, crowd: true },
  { pixels: 1.7e6, shadow: 1536, occlusion: true, focus: true, samples: 4, crowd: true },
  { pixels: 1.4e6, shadow: 1024, occlusion: true, focus: true, samples: 2, crowd: true },
  { pixels: 1.1e6, shadow: 1024, occlusion: false, focus: true, samples: 2, crowd: false },
  { pixels: 0.75e6, shadow: 1024, occlusion: false, focus: false, samples: 0, crowd: false },
];
export class Lens {
  fade = 1;
  focus = 4;
  aperture = 0;
  /** Where the air grows thick: corners stop being dark there. */
  fog = new T.Vector2(1e4, 2e4);
  bloom = 0.36;
  flash = 0;
  /** 0..1 radial smear and streaks toward `centre`. */
  rush = 0;
  centre = new T.Vector2(0.5, 0.5);
  /** Impact frame: the picture snaps to ink and paper. */
  ink = 0;
  split = 0;
  dim = 0;
  /** The cut-in: how open the band is, where the face sits, its slant and place. */
  cut = { open: 0, slide: 0, side: 1, tilt: -0.16, y: 0.02, half: 0.23, a: new T.Color(0x0b1640), b: new T.Color(0x3f6fe0), line: new T.Color(0xff3b1e) };
  /** Frames the face; kept on the hero by the stage. */
  portrait = new T.PerspectiveCamera(14.5, 2, 0.05, 20);
  private face?: T.WebGLRenderTarget;
  tier!: Tier;
  private scene!: T.WebGLRenderTarget;
  private rough!: T.WebGLRenderTarget;
  private ao!: T.WebGLRenderTarget;
  private soft!: T.WebGLRenderTarget;
  private chain: T.WebGLRenderTarget[] = [];
  private tri = new T.Mesh(new T.BufferGeometry());
  private cam = new T.Camera();
  private bright = pass(
    `uniform sampler2D src; uniform vec2 px;
    vec3 s(vec2 d){ vec3 c = min(texture(src, uv + d*px).rgb, vec3(24.)); return c/(1.+max(c.r,max(c.g,c.b))*.25); }
    void main(){ vec3 c = (s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25;
      float l = max(c.r,max(c.g,c.b)); o = vec4(c*smoothstep(.62,1.5,l),1.); }`,
    { src: null, px: new T.Vector2() },
  );
  private down = pass(
    `uniform sampler2D src; uniform vec2 px;
    void main(){ vec3 c = texture(src,uv).rgb*4.;
      for(int i=0;i<4;i++){ vec2 d = vec2(i<2?-1.:1., (i&1)==0?-1.:1.); c += texture(src,uv+d*px).rgb*2.; c += texture(src,uv+vec2(d.x,0.)*px*float(i&1)*2.).rgb + texture(src,uv+vec2(0.,d.y)*px*float(i/2)*2.).rgb; }
      o = vec4(c/16.,1.); }`,
    { src: null, px: new T.Vector2() },
  );
  private up = pass(
    `uniform sampler2D src; uniform vec2 px; uniform float k;
    void main(){ vec3 c = texture(src,uv).rgb*4.;
      for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) if(i!=0||j!=0) c += texture(src,uv+vec2(i,j)*px).rgb*(i==0||j==0?2.:1.);
      o = vec4(c/16.*k,1.); }`,
    { src: null, px: new T.Vector2(), k: 1 },
    true,
  );
  private occ = pass(
    `${depthLib} uniform vec2 px, tanfov, fog;
    // Half-size pixels sit on texel corners; snap, or rounding draws bands.
    vec3 at(vec2 p){ p = (floor(p/px+.25)+.5)*px; float d = dist(p); return vec3((p*2.-1.)*tanfov*d, -d); }
    void main(){ vec3 p = at(uv); if(-p.z > 40.){ o = vec4(1.); return; }
      vec3 dx1 = at(uv+vec2(px.x,0.))-p, dx2 = p-at(uv-vec2(px.x,0.)), dy1 = at(uv+vec2(0.,px.y))-p, dy2 = p-at(uv-vec2(0.,px.y));
      vec3 n = normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2, abs(dy1.z)<abs(dy2.z)?dy1:dy2));
      float spin = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
      float r = .5, sum = 0.; vec2 scale = r/(tanfov*-p.z)*.5;
      for(int i=0;i<11;i++){ float f = (float(i)+.5)/11.; float a = spin + float(i)*2.39996;
        vec3 v = at(uv+vec2(cos(a),sin(a))*f*scale)-p; float l2 = dot(v,v);
        sum += max(0., dot(v,n)-.025-.004*-p.z)/(l2+.02)*max(0.,1.-l2/(r*r*1.4)); }
      o = vec4(mix(clamp(1.-sum*.075*2.6,0.,1.), 1., smoothstep(fog.x, fog.y, length(p)))); }`,
    {
      depth: null,
      near: 0.1,
      far: 100,
      px: new T.Vector2(),
      tanfov: new T.Vector2(),
      fog: new T.Vector2(1e4, 2e4),
    },
  );
  // Four by four, the size of the grain above, in four reads that each fall between four pixels.
  private smooth = pass(
    `uniform sampler2D src; uniform vec2 px;
    void main(){ o = vec4((texture(src,uv-1.5*px).r + texture(src,uv+vec2(.5,-1.5)*px).r + texture(src,uv+vec2(-1.5,.5)*px).r + texture(src,uv+.5*px).r)*.25); }`,
    { src: null, px: new T.Vector2() },
  );
  private blur = pass(
    `${depthLib} uniform sampler2D src; uniform vec2 px; uniform float focus, aperture;
    float coc(vec2 p){ float d = dist(p); return clamp(abs(d-focus)/d*aperture*(d<focus?.8:1.),0.,1.); }
    void main(){ float c = coc(uv); float here = dist(uv); vec3 sum = min(texture(src,uv).rgb,vec3(14.)); float w = 1.;
      for(int i=0;i<20;i++){ float f = sqrt((float(i)+.5)/20.); float a = float(i)*2.39996;
        vec2 q = uv+vec2(cos(a),sin(a))*f*px*9.; float k = coc(q); float d = dist(q);
        // Sharp things in front must not smear over a soft background.
        float m = smoothstep(f-.15,f+.15,d<here-.1?k:max(c,k*.6)); sum += min(texture(src,q).rgb,vec3(14.))*m; w += m; }
      o = vec4(sum/w,c); }`,
    {
      src: null,
      depth: null,
      near: 0.1,
      far: 100,
      px: new T.Vector2(),
      focus: 4,
      aperture: 0,
    },
  );
  private grade = pass(
    `uniform sampler2D src, soft, glow, ao, face; uniform vec2 px, half_, centre; uniform float useAo, useDof, bloom, exposure, saturation, fade, time, flash, rush, ink, split, dim, aspect; uniform vec3 shadow, gain;
    uniform vec4 cutA, cutB; uniform vec3 cutC, cutD, cutL;
    float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
    vec3 shot(vec2 p){ vec3 c = texture(src,p).rgb; if(useDof>.5){ vec4 b = texture(soft,p); c = mix(c,b.rgb,smoothstep(.06,.4,b.a)); } return c; }
    vec3 film(vec3 x){ // ACES fit (Narkowicz) with a softened toe
      x *= .72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c;
      vec2 away = uv-centre;
      if(rush>.01){ c = vec3(0.); float j = hash(dot(gl_FragCoord.xy,vec2(.071,.113))); for(int i=0;i<7;i++) c += shot(uv-away*rush*.11*(float(i)+j)/7.); c /= 7.; }
      else c = shot(uv);
      if(split>.001){ vec2 d = away*split*.05; c.r = shot(uv+d).r; c.b = shot(uv-d).b; }
      if(useAo>.5){ float a = mix(1., texture(ao,uv+.5*half_).r, clamp(texture(src,uv).a,0.,1.));
        float l = max(c.r,max(c.g,c.b)); c *= mix(a,1.,smoothstep(.5,1.6,l)); }
      c += texture(glow,uv).rgb*bloom;
      c *= 1.-dim;
      if(rush>.01){ vec2 p = away*vec2(aspect,1.); float an = atan(p.y,p.x)*19., f = floor(time*18.);
        float k = floor(an), h = hash(k+f*7.), w = abs(fract(an)-.5)*2.; float r = length(p);
        c += vec3(.75,.85,1.)*rush*.55*step(.62,h)*smoothstep(.5+h*.3,1.1,r)*smoothstep(.9,.1,w); }
      if(cutA.x>.002){ // Slanted band: streaking ground, the face, two hard edges.
        vec2 p = (uv-.5)*vec2(aspect,1.)-vec2(0.,cutA.w); vec2 t = vec2(cos(cutA.z),sin(cutA.z)), n = vec2(-t.y,t.x);
        float d = dot(p,n), x = dot(p,t), H = cutB.x*cutA.x, aa = 1.5*px.y;
        float in_ = smoothstep(aa,-aa,abs(d)-H);
        float row = floor(d*64.), sp = 1.4+hash(row)*3.2, s1 = hash(floor(x*1.6*(.4+hash(row+3.))+time*sp*cutB.y)+row*17.);
        vec3 bg = mix(cutC,cutD,.18+.5*smoothstep(-.9,.9,x*cutB.y)+.5*(d/H)*-.25);
        bg += cutD*.9*step(.72,s1)*(.35+.65*hash(row+9.));
        vec2 q = vec2(x-cutA.y,d)/vec2(cutB.x*2.*1.16*2.,cutB.x*2.*1.16)+.5;
        vec4 fc = (q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture(face,q):vec4(0.);
        vec3 band = mix(bg,fc.rgb/max(fc.a,1e-3)*1.08,fc.a);
        c = mix(c*(1.-.62*cutA.x),band,in_);
        float e = abs(abs(d)-H); c = mix(c,cutL*1.6,smoothstep(aa,-aa,e-.0085)); c = mix(c,vec3(2.2),smoothstep(aa,-aa,abs(abs(d)-H-.016)-.0025)); }
      vec2 v = (uv-.5)*vec2(1.05,1.); float vig = 1.-dot(v,v)*1.05; c *= mix(1.,vig,.8);
      c = c*exposure + flash*vec3(1.,.93,.8);
      c = film(c*gain);
      float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,saturation);
      c += shadow*(1.-l)*(1.-l);
      c = mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
      if(ink>.01){ float y = dot(c,vec3(.3,.6,.1)); vec3 bw = y>.42?vec3(.98,.96,.92):(y>.16?vec3(.78,.09,.05):vec3(.03,.02,.05)); c = mix(c,bw,step(.02,ink)); }
      float g = fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(time)*vec2(47.,17.),vec2(.06711056,.00583715))))-.5;
      c += g*.018; o = vec4(c*fade,1.); }`,
    {
      src: null,
      soft: null,
      glow: null,
      ao: null,
      px: new T.Vector2(),
      half_: new T.Vector2(),
      useAo: 0,
      useDof: 0,
      bloom: 0.5,
      exposure: 1,
      saturation: 1,
      fade: 1,
      flash: 0,
      time: 0,
      face: null,
      centre: new T.Vector2(0.5, 0.5),
      rush: 0,
      ink: 0,
      split: 0,
      dim: 0,
      aspect: 1,
      cutA: new T.Vector4(),
      cutB: new T.Vector4(),
      cutC: new T.Color(),
      cutD: new T.Color(),
      cutL: new T.Color(),
      shadow: new T.Color(0, 0, 0),
      gain: new T.Color(1, 1, 1),
    },
  );
  constructor(private gl: T.WebGLRenderer) {
    this.tri.geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array(9), 3),
    );
    this.tri.frustumCulled = false;
    gl.toneMapping = T.NoToneMapping;
    gl.outputColorSpace = T.LinearSRGBColorSpace;
  }
  resize(w: number, h: number, tier: Tier) {
    this.free();
    this.tier = tier;
    const make = (a: number, b: number, type: T.TextureDataType = T.HalfFloatType) =>
      new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), {
        type,
        depthBuffer: false,
      });
    this.scene = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: tier.samples,
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    });
    this.rough = make(w / 2, h / 2, T.UnsignedByteType);
    this.ao = make(w / 2, h / 2, T.UnsignedByteType);
    this.soft = make(w / 2, h / 2);
    for (let i = 1; i < 7; i++) this.chain.push(make(w >> i, h >> i));
  }
  private draw(m: T.RawShaderMaterial, to: T.WebGLRenderTarget | null) {
    this.tri.material = m;
    this.gl.setRenderTarget(to);
    this.gl.render(this.tri, this.cam);
  }
  render(scene: T.Scene, camera: T.PerspectiveCamera, look: Grade, time: number) {
    const { gl, tier } = this,
      s = this.scene;
    const { width: w, height: h } = s;
    gl.autoClear = true;
    const cut = this.cut;
    if (cut.open > 0.002) {
      this.face ??= new T.WebGLRenderTarget(960, 480, { type: T.HalfFloatType, samples: tier.samples });
      const back = scene.background;
      scene.background = null;
      this.portrait.layers.set(CUT);
      gl.setClearColor(0x000000, 0);
      gl.setRenderTarget(this.face);
      const auto = gl.shadowMap.autoUpdate;
      gl.render(scene, this.portrait);
      gl.shadowMap.autoUpdate = false; // already drawn this frame
      scene.background = back;
      gl.setRenderTarget(s);
      gl.render(scene, camera);
      gl.shadowMap.autoUpdate = auto;
    } else {
      gl.setRenderTarget(s);
      gl.render(scene, camera);
    }
    gl.autoClear = false;
    const depth = s.depthTexture;
    if (tier.occlusion) {
      const u = this.occ.uniforms;
      const t = Math.tan((camera.fov * Math.PI) / 360);
      u.depth.value = depth;
      u.near.value = camera.near;
      u.far.value = camera.far;
      u.px.value.set(1 / w, 1 / h);
      u.tanfov.value.set(t * camera.aspect, t);
      u.fog.value.copy(this.fog);
      this.draw(this.occ, this.rough);
      this.smooth.uniforms.src.value = this.rough.texture;
      this.smooth.uniforms.px.value.set(1 / this.ao.width, 1 / this.ao.height);
      this.draw(this.smooth, this.ao);
    }
    const dof = tier.focus && this.aperture > 0.01;
    if (dof) {
      const u = this.blur.uniforms;
      u.src.value = s.texture;
      u.depth.value = depth;
      u.near.value = camera.near;
      u.far.value = camera.far;
      u.px.value.set(h / w / 700, 1 / 700);
      u.focus.value = this.focus;
      u.aperture.value = this.aperture;
      this.draw(this.blur, this.soft);
    }
    const c = this.chain;
    this.bright.uniforms.src.value = s.texture;
    this.bright.uniforms.px.value.set(1 / w, 1 / h);
    this.draw(this.bright, c[0]);
    for (let i = 1; i < c.length; i++) {
      this.down.uniforms.src.value = c[i - 1].texture;
      this.down.uniforms.px.value.set(1 / c[i - 1].width, 1 / c[i - 1].height);
      this.draw(this.down, c[i]);
    }
    for (let i = c.length - 1; i > 0; i--) {
      this.up.uniforms.src.value = c[i].texture;
      this.up.uniforms.px.value.set(1 / c[i].width, 1 / c[i].height);
      this.up.uniforms.k.value = 0.86;
      this.draw(this.up, c[i - 1]);
    }
    const g = this.grade.uniforms;
    g.src.value = s.texture;
    g.soft.value = this.soft.texture;
    g.glow.value = c[0].texture;
    g.ao.value = this.ao.texture;
    g.half_.value.set(2 / w, 2 / h);
    g.useAo.value = +tier.occlusion;
    g.useDof.value = +dof;
    g.bloom.value = this.bloom;
    g.exposure.value = look.exposure;
    g.saturation.value = look.saturation;
    g.shadow.value.copy(look.shadow);
    g.gain.value.copy(look.gain);
    g.fade.value = this.fade;
    g.flash.value = this.flash;
    g.time.value = time;
    g.face.value = this.face?.texture ?? null;
    g.centre.value.copy(this.centre);
    g.rush.value = this.rush;
    g.ink.value = this.ink;
    g.split.value = this.split;
    g.dim.value = this.dim;
    g.aspect.value = w / h;
    g.px.value.set(1 / w, 1 / h);
    const wide = Math.min(1, Math.max(0, w / h - 0.8));
    g.cutA.value.set(cut.open, cut.side * (0.42 * wide + cut.slide), cut.tilt, cut.y);
    g.cutB.value.set(cut.half * Math.min(1, 0.72 + 0.28 * wide), cut.side, 0, 0);
    g.cutC.value.copy(cut.a);
    g.cutD.value.copy(cut.b);
    g.cutL.value.copy(cut.line);
    this.draw(this.grade, null);
  }
  free() {
    this.scene?.depthTexture?.dispose();
    this.scene?.dispose();
    this.rough?.dispose();
    this.ao?.dispose();
    this.soft?.dispose();
    for (const c of this.chain) c.dispose();
    this.chain = [];
  }
  dispose() {
    this.free();
    this.face?.dispose();
    this.tri.geometry.dispose();
    for (const m of [this.bright, this.down, this.up, this.occ, this.smooth, this.blur, this.grade])
      m.dispose();
  }
}
