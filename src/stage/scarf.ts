// The long red tails of the ninja's scarf: a verlet strip that streams, sags and settles.
import * as T from "three";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const RING = 8;
export class Scarf {
  mesh: T.Mesh;
  private p: T.Vector3[] = [];
  private q: T.Vector3[] = [];
  private last = 0.01;
  private fresh = true;
  private flat = V(1, 0, 0);
  constructor(
    private length: number,
    private width: [number, number],
    material: T.Material,
    private n = 13,
  ) {
    for (let i = 0; i < n; i++) {
      this.p.push(V());
      this.q.push(V());
    }
    const g = new T.BufferGeometry();
    const count = n * (RING + 1);
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute("normal", new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage));
    const uv = new Float32Array(count * 2),
      idx: number[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= RING; j++) {
        uv.set([(j / RING) * width[1] * 12, (i / (n - 1)) * length * 6], (i * (RING + 1) + j) * 2);
        if (i < n - 1 && j < RING) {
          const a = i * (RING + 1) + j,
            b = a + RING + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new T.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  reset() {
    this.fresh = true;
  }
  /** anchor: the knot; out: the way it leaves the neck; side: across the cloth. */
  update(dt: number, anchor: T.Vector3, out: T.Vector3, side: T.Vector3, wind: T.Vector3, floor: number, balls: { world: T.Vector3; r: number }[], time: number) {
    const { n } = this,
      seg = this.length / (n - 1),
      d = V();
    if (this.fresh || this.p[0].distanceTo(anchor) > 1.5) {
      this.p.forEach((v, i) => {
        v.copy(anchor).addScaledVector(out, seg * i);
        this.q[i].copy(v);
      });
      this.fresh = false;
    }
    const steps = dt < 1e-6 ? 0 : Math.min(5, Math.max(1, Math.round(dt * 100))),
      h = steps ? dt / steps : 0;
    let pace = steps ? h / this.last : 1;
    if (steps) this.last = h;
    for (let step = 0; step < steps; step++) {
      for (let i = 1; i < n; i++) {
        const v = this.p[i],
          o = this.q[i],
          u = i / (n - 1);
        d.subVectors(v, o).multiplyScalar(0.955 ** (h * 100) * pace);
        o.copy(v);
        v.add(d);
        v.y -= 5.2 * h * h;
        v.addScaledVector(wind, h * h * (0.5 + u));
        // Air rolls along the cloth: a travelling flutter that grows with wind.
        const gust = 0.6 + wind.length() * 0.35;
        v.addScaledVector(this.flat, Math.sin(time * 13 - i * 1.05) * gust * h * h * 0.9 * u);
        v.y += Math.sin(time * 10.5 - i * 0.9 + 1) * gust * h * h * 1.1 * u;
      }
      pace = 1;
      this.p[0].copy(anchor);
      for (let k = 0; k < 6; k++) {
        for (let i = 1; i < n; i++) {
          d.subVectors(this.p[i], this.p[i - 1]);
          const l = d.length() || 1e-5;
          d.multiplyScalar((l - seg) / l);
          if (i > 1) {
            this.p[i - 1].addScaledVector(d, 0.5);
            this.p[i].addScaledVector(d, -0.5);
          } else this.p[i].sub(d);
        }
        d.copy(anchor).addScaledVector(out, seg);
        this.p[1].lerp(d, 0.16);
        for (let i = 1; i < n; i++) {
          for (const c of balls) {
            d.subVectors(this.p[i], c.world);
            const l = d.length(),
              r = c.r + 0.02;
            if (l < r) this.p[i].addScaledVector(d, (r - l) / (l || 1));
          }
          if (this.p[i].y < floor + 0.02) this.p[i].y = floor + 0.02;
        }
      }
    }
    this.flat.copy(side).normalize();
    const pos = this.mesh.geometry.attributes.position as T.BufferAttribute,
      nor = this.mesh.geometry.attributes.normal as T.BufferAttribute;
    const t = V(),
      w = V(),
      b = V();
    let last = this.flat.clone();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      t.subVectors(this.p[Math.min(n - 1, i + 1)], this.p[Math.max(0, i - 1)]).normalize();
      w.copy(last).addScaledVector(t, -last.dot(t));
      if (w.lengthSq() < 1e-6) w.copy(this.flat);
      w.normalize();
      last = w.clone();
      b.crossVectors(w, t).normalize();
      const twist = Math.sin(time * 4.3 - i * 0.55) * 0.35 * u;
      w.multiplyScalar(Math.cos(twist)).addScaledVector(b, Math.sin(twist));
      b.crossVectors(w, t).normalize();
      const wide = T.MathUtils.lerp(this.width[0], this.width[1], Math.min(1, u * 1.6)) * (i === n - 1 ? 0.9 : 1),
        thick = T.MathUtils.lerp(0.02, 0.0085, Math.min(1, u * 2.5)) * (i === n - 1 ? 0.3 : 1);
      for (let j = 0; j <= RING; j++) {
        const a = (j / RING) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          k = i * (RING + 1) + j;
        const fold = 0.012 * Math.sin(c * 5 + i * 0.4) * u;
        pos.setXYZ(
          k,
          this.p[i].x + (w.x * c * wide) / 2 + b.x * (s * thick + fold),
          this.p[i].y + (w.y * c * wide) / 2 + b.y * (s * thick + fold),
          this.p[i].z + (w.z * c * wide) / 2 + b.z * (s * thick + fold),
        );
        d.copy(w).multiplyScalar(c * 0.35).addScaledVector(b, s).normalize();
        nor.setXYZ(k, d.x, d.y, d.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
  free() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
