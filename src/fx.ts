// Sparks, dust, embers, flames, petals and blade trails. All pools are fixed size.
import * as T from "three";
import { disc } from "./mansion";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
type Bit = {
  p: T.Vector3;
  v: T.Vector3;
  life: number;
  max: number;
  size: number;
  grow: number;
  fall: number;
  drag: number;
  stretch: number;
  c: T.Color;
};
class Pool {
  mesh: T.InstancedMesh;
  private bits: Bit[] = [];
  private next = 0;
  constructor(
    scene: T.Object3D,
    private n: number,
    additive: boolean,
    map: T.Texture,
  ) {
    this.mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        opacity: additive ? 1 : 0.34,
        fog: !additive,
      }),
      n,
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) {
      this.mesh.setMatrixAt(i, zero);
      this.mesh.setColorAt(i, new T.Color());
      this.bits.push({ p: V(), v: V(), life: 0, max: 1, size: 0, grow: 0, fall: 0, drag: 0, stretch: 0, c: new T.Color() });
    }
    scene.add(this.mesh);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, o: { life: number; size: number; grow?: number; fall?: number; drag?: number; stretch?: number; c: number; power?: number }) {
    const b = this.bits[this.next];
    this.next = (this.next + 1) % this.n;
    b.p.set(x, y, z);
    b.v.set(vx, vy, vz);
    b.life = b.max = o.life;
    b.size = o.size;
    b.grow = o.grow ?? 0;
    b.fall = o.fall ?? 0;
    b.drag = o.drag ?? 0;
    b.stretch = o.stretch ?? 0;
    b.c.set(o.c).multiplyScalar(o.power ?? 1);
  }
  update(dt: number, camera: T.Camera) {
    const m = new T.Matrix4(),
      q = camera.getWorldQuaternion(new T.Quaternion()),
      right = V(1).applyQuaternion(q),
      up = V(0, 1).applyQuaternion(q),
      back = V(0, 0, 1).applyQuaternion(q);
    const a = V(),
      b2 = V(),
      c = new T.Color();
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      b.life -= dt;
      const k = Math.max(0, b.life / b.max);
      b.v.y -= b.fall * dt;
      b.v.multiplyScalar(Math.exp(-b.drag * dt));
      b.p.addScaledVector(b.v, dt);
      if (b.fall > 0 && b.p.y < 0.03) {
        b.p.y = 0.03;
        b.v.y *= -0.32;
        b.v.x *= 0.6;
        b.v.z *= 0.6;
      }
      const s = (b.size + b.grow * (1 - k)) * (b.life > 0 ? 1 : 0);
      if (b.stretch) {
        // Streak along the screen-space velocity.
        a.copy(right).multiplyScalar(b.v.dot(right)).addScaledVector(up, b.v.dot(up));
        const l = a.length();
        if (l > 0.001) a.divideScalar(l);
        else a.copy(right);
        b2.crossVectors(back, a);
        m.makeBasis(a.clone().multiplyScalar(s + l * b.stretch), b2.multiplyScalar(s), back);
      } else m.makeBasis(a.copy(right).multiplyScalar(s), b2.copy(up).multiplyScalar(s), back);
      m.setPosition(b.p);
      this.mesh.setMatrixAt(i, m);
      this.mesh.setColorAt(i, c.copy(b.c).multiplyScalar(Math.min(1, k * 2.4) * Math.min(1, (1 - k) * 12 + 0.2)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
/** Ribbon of light behind a moving edge. */
class Trail {
  mesh: T.Mesh;
  private rows: { a: T.Vector3; b: T.Vector3; t: number }[] = [];
  power = 0;
  constructor(
    scene: T.Object3D,
    c: number,
    private keep = 0.13,
  ) {
    const n = 26;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute("fade", new T.BufferAttribute(new Float32Array(n * 4), 2));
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
        uniforms: { color: { value: new T.Color(c) } },
        vertexShader: "attribute vec2 fade; varying vec2 f; void main(){ f=fade; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: "varying vec2 f; uniform vec3 color; void main(){ gl_FragColor=vec4(color*f.x*f.x*pow(f.y,5.)*1.15*smoothstep(1.,.93,f.y),1.); }",
      }),
    );
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  update(now: number, a: T.Vector3, b: T.Vector3, on: boolean) {
    if (on) this.rows.unshift({ a: a.clone(), b: b.clone(), t: now });
    while (this.rows.length > 26 || (this.rows.length && now - this.rows.at(-1)!.t > this.keep)) this.rows.pop();
    const p = this.mesh.geometry.attributes.position as T.BufferAttribute,
      f = this.mesh.geometry.attributes.fade as T.BufferAttribute;
    this.mesh.visible = this.rows.length > 2;
    if (!this.mesh.visible) return;
    for (let i = 0; i < 26; i++) {
      const r = this.rows[Math.min(i, this.rows.length - 1)];
      p.setXYZ(i * 2, r.a.x, r.a.y, r.a.z);
      p.setXYZ(i * 2 + 1, r.b.x, r.b.y, r.b.z);
      const k = Math.max(0, 1 - (now - r.t) / this.keep) * (this.power || 1);
      f.setXY(i * 2, k, 0);
      f.setXY(i * 2 + 1, k, 1);
    }
    p.needsUpdate = f.needsUpdate = true;
  }
}

export class Effects {
  private glow: Pool;
  private smoke: Pool;
  sword: Trail;
  spear: Trail;
  pendulum: Trail;
  private motes: T.Points;
  private flames: T.InstancedMesh;
  private flameAt: [number, number, number, number][];
  private petals: T.InstancedMesh;
  private flakes: { p: T.Vector3; r: number; s: number; f: number }[] = [];
  private mist: T.ShaderMaterial;
  constructor(scene: T.Object3D) {
    const soft = disc();
    this.smoke = new Pool(scene, 90, false, soft);
    this.glow = new Pool(scene, 260, true, soft);
    this.sword = new Trail(scene, 0xa8d4ff);
    this.spear = new Trail(scene, 0xffb27a);
    this.pendulum = new Trail(scene, 0x7fa4d8, 0.2);
    const n = 240,
      seeds = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) seeds[i] = Math.random();
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(seeds, 3));
    this.motes = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { time: { value: 0 }, eye: { value: V() }, color: { value: new T.Color(1, 0.8, 0.6) }, scale: { value: 700 } },
        vertexShader: `uniform float time, scale; uniform vec3 eye; varying float a;
        void main(){ vec3 box=vec3(7.,3.2,7.); vec3 p=position*box+vec3(sin(time*.21+position.y*30.)*.4,time*.05+sin(time*.3+position.x*20.)*.1,cos(time*.17+position.x*30.)*.4);
          p=mod(p-eye,box)-box*.5+eye; p.y=max(p.y,.02); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
          a=smoothstep(3.5,1.,length(p-eye)*.7)*smoothstep(.25,.9,-v.z)*(.4+.6*sin(time*1.7+position.z*60.)); gl_PointSize=scale*(.005+.008*position.z)/-v.z; }`,
        fragmentShader: "uniform vec3 color; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(color*max(a,0.)*smoothstep(.5,.05,d)*.42,1.); }",
      }),
    );
    this.motes.frustumCulled = false;
    scene.add(this.motes);
    // Flames: one shader on a handful of upright cards.
    this.flameAt = [[-2.2, 1.17, 1.6, 0.3]];
    for (const s of [-1, 1]) for (const z of [-22.2, -25.1, -29.2]) this.flameAt.push([s * 2.45, 1.16, z, 0.62]);
    this.flames = new T.InstancedMesh(
      new T.PlaneGeometry(0.7, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { time: { value: 0 } },
        vertexShader: "varying vec2 q; varying float k; void main(){ q=uv; vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); k=o.x*3.+o.z; float s=length(instanceMatrix[1].xyz); vec4 v=viewMatrix*o; v.xy+=position.xy*s; gl_Position=projectionMatrix*v; }",
        fragmentShader: `varying vec2 q; varying float k; uniform float time;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=vec2(q.x*2.-1.,q.y); float t=time*1.9+k;
          p.x+=(n(vec2(p.y*2.4-t*1.6,k))-.5)*p.y*1.15; float w=.52*pow(1.-p.y,.72)*smoothstep(-.02,.16,p.y);
          float body=smoothstep(w,w*.25,abs(p.x))*smoothstep(.0,.12,p.y); float tear=n(vec2(p.x*4.+k,p.y*3.4-t*2.4)); body*=smoothstep(p.y*1.05-.32,p.y*1.05+.1,tear+.12);
          vec3 c=mix(vec3(1.5,.24,.03),vec3(2.7,1.25,.36),body*(1.-p.y)); c=mix(c,vec3(.3,.42,1.),smoothstep(.12,.0,p.y)*.5); gl_FragColor=vec4(c*body*1.5,1.); }`,
      }),
      this.flameAt.length,
    );
    this.flames.frustumCulled = false;
    const m = new T.Matrix4();
    this.flameAt.forEach(([x, y, z, s], i) => this.flames.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, y, z)));
    scene.add(this.flames);
    const shape = new T.PlaneGeometry(0.075, 0.055, 2, 1);
    shape.attributes.position.setZ(1, 0.014);
    shape.attributes.position.setZ(4, 0.014);
    this.petals = new T.InstancedMesh(shape, new T.MeshStandardMaterial({ color: 0xffc4cc, side: T.DoubleSide, roughness: 0.8, emissive: 0x7a3040, emissiveIntensity: 0.55 }), 230);
    this.petals.frustumCulled = false;
    for (let i = 0; i < 230; i++) this.flakes.push({ p: V((Math.random() - 0.5) * 13, Math.random() * 6, -34 - Math.random() * 18), r: Math.random() * 7, s: 0.7 + Math.random() * 0.7, f: 0.8 + Math.random() * 0.6 });
    scene.add(this.petals);
    this.mist = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 }, color: { value: new T.Color(0x7f92c8) }, power: { value: 1 } },
      vertexShader: "varying vec2 q; varying vec3 w; varying float z; void main(){ q=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 v=viewMatrix*p; z=-v.z; gl_Position=projectionMatrix*v; }",
      fragmentShader: `varying vec2 q; varying vec3 w; varying float z; uniform float time,power; uniform vec3 color;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=w.xz*.55+vec2(time*.07,w.y*3.); float f=n(p)*.5+n(p*2.3-time*.05)*.3+n(p*5.1)*.2; vec2 e=smoothstep(0.,.18,q)*smoothstep(1.,.82,q);
        gl_FragColor=vec4(color,smoothstep(.34,.85,f)*e.x*e.y*.3*power*smoothstep(.6,2.6,z)); }`,
    });
    for (const [x, y, z, w, d] of [[0, 0.12, -18, 18, 5.8], [0, 0.34, -18.4, 18, 5], [0, -0.55, -46, 44, 24], [0, -0.35, -44, 40, 18]]) {
      const p = new T.Mesh(new T.PlaneGeometry(w, d), this.mist);
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, y, z);
      p.renderOrder = 2;
      scene.add(p);
    }
  }
  clash(at: T.Vector3, n = 34) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        u = Math.random() * 1.6 - 0.35,
        s = 1.6 + Math.random() * 5;
      this.glow.emit(at.x, at.y, at.z, Math.cos(a) * s, u * s * 0.8 + 0.8, Math.sin(a) * s, { life: 0.22 + Math.random() * 0.45, size: 0.014, fall: 9, drag: 1.6, stretch: 0.034, c: i % 3 ? 0xffa040 : 0xfff0c8, power: 5 });
    }
    this.glow.emit(at.x, at.y, at.z, 0, 0, 0, { life: 0.13, size: 0.7, grow: 0.5, c: 0xffd9a0, power: 1.8 });
    this.glow.emit(at.x, at.y, at.z, 0.001, 0, 0, { life: 0.09, size: 0.02, stretch: 900, c: 0xfff4e0, power: 2.4 });
  }
  dust(x: number, y: number, z: number, n = 3, size = 0.14, c = 0x9a8d84, push = 0.4) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      this.smoke.emit(x, y + 0.04, z, Math.cos(a) * push, 0.12 + Math.random() * 0.25, Math.sin(a) * push, { life: 0.5 + Math.random() * 0.5, size, grow: size * 2.4, drag: 3, c });
    }
  }
  embers(x: number, y: number, z: number, n = 1, c = 0xff8a3a, rise = 0.7) {
    for (let i = 0; i < n; i++)
      this.glow.emit(x + (Math.random() - 0.5) * 0.24, y, z + (Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.4, rise * (0.6 + Math.random() * 0.8), (Math.random() - 0.5) * 0.4, { life: 1 + Math.random() * 1.4, size: 0.02, drag: 0.4, c, power: 4 });
  }
  shards(x: number, y: number, z: number) {
    for (let i = 0; i < 24; i++) this.smoke.emit(x + (Math.random() - 0.5) * 2.2, y, z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.6, 1 + Math.random() * 2.4, (Math.random() - 0.5) * 1.6, { life: 0.5 + Math.random() * 0.6, size: 0.05 + Math.random() * 0.2, grow: 0.3, fall: 5, drag: 1.4, c: i % 2 ? 0xb59a6a : 0x7d6a58 });
  }
  update(dt: number, time: number, camera: T.PerspectiveCamera, focus: T.Vector3, tone: T.Color, swirl: number, pixels: number) {
    this.glow.update(dt, camera);
    this.smoke.update(dt, camera);
    const u = (this.motes.material as T.ShaderMaterial).uniforms;
    u.time.value = time;
    u.eye.value.copy(focus);
    u.color.value.copy(tone);
    u.scale.value = pixels;
    (this.flames.material as T.ShaderMaterial).uniforms.time.value = time;
    this.mist.uniforms.time.value = time;
    for (const [x, y, z, s] of this.flameAt) if (s > 0.5 && Math.abs(z - focus.z) < 9 && Math.random() < dt * 2.2) this.embers(x, y + 0.2, z);
    const near = focus.z < -27;
    this.petals.visible = near;
    if (near) {
      const o = new T.Object3D();
      this.flakes.forEach((f, i) => {
        const gust = 0.35 + Math.sin(time * 0.5 + f.r) * 0.3;
        f.p.x += (gust + Math.sin(time * 1.3 + f.r * 3) * 0.3) * dt;
        f.p.y -= 0.42 * f.f * dt * (1 - swirl * 0.75);
        f.p.z += Math.cos(time * 0.8 + f.r * 5) * 0.35 * dt;
        if (swirl > 0) {
          // The wind gathers around the pair and lifts.
          const dx = f.p.x - focus.x,
            dz = f.p.z - focus.z,
            d = Math.hypot(dx, dz) + 0.6;
          const k = (swirl * 2.4 * dt) / d;
          f.p.x += -dz * k - dx * k * 0.1;
          f.p.z += dx * k - dz * k * 0.1;
          f.p.y += swirl * 0.5 * dt * Math.max(0, 1.4 - d * 0.18);
        }
        if (f.p.y < -0.7 || f.p.y > 8) f.p.y = f.p.y < 0 ? 5.6 : 0.5;
        if (f.p.distanceToSquared(camera.position) < 1.1) f.p.y += 2.6;
        if (f.p.x > 7) f.p.x -= 14;
        if (f.p.x < -7) f.p.x += 14;
        if (f.p.z > -33) f.p.z = -51;
        if (f.p.z < -52) f.p.z = -34;
        o.position.copy(f.p);
        o.rotation.set(time * f.f * 1.8 + f.r, f.r * 2 + time * 0.7, Math.sin(time * f.f * 2 + f.r));
        o.scale.setScalar(f.s);
        o.updateMatrix();
        this.petals.setMatrixAt(i, o.matrix);
      });
      this.petals.instanceMatrix.needsUpdate = true;
    }
  }
}
