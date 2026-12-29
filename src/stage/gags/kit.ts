// What several of them carry in the same van: boards with writing on, windows for the glass, a hand
// that knows what it wants, and how long a line takes.
import * as T from "three";
import { R } from "../acts/kit";
import type { Actor } from "../actor";
import type { Rig } from "../camera";
import type { Script } from "../clock";
import type { Stage } from "../stage";
import { book, spare } from "../needs";
import "./gags.css";

const lines: Record<string, { sec: number } | undefined> = { ...book, ...spare };
/** How long a line takes to say. */
export const secs = (line: string) => lines[line]?.sec ?? 0;

const box = new T.BoxGeometry(1, 1, 1),
  sheet = new T.PlaneGeometry(1, 1);
export const slab = (m: T.Material, size: [number, number, number], at: [number, number, number]) => {
  const x = new T.Mesh(box, m);
  x.scale.set(...size);
  x.position.set(...at);
  x.castShadow = x.receiveShadow = true;
  return x;
};
/** A picture painted by hand, on something flat that catches a little light of its own. */
export function print(s: Stage, map: T.Texture, w: number, h: number, glow = 0.16, o: T.MeshStandardMaterialParameters = {}) {
  const x = new T.Mesh(sheet, s.matter({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, ...o }));
  x.scale.set(w, h, 1);
  x.receiveShadow = true;
  return x;
}
/** One of each way in which these are drawn, for the rehearsal. */
export const samples = (s: Stage) => {
  const dot = s.paint("dot", 4, 4, () => {});
  return [slab(s.matter(), [0.1, 0.1, 0.1], [0, 0, 0]), print(s, dot, 0.1, 0.1), print(s, dot, 0.1, 0.1, 0.1, { transparent: true, depthWrite: false })];
};

/** Something for somebody to wear. Like everything else it comes off at the end of the act. */
export function wear(a: Actor, bone: string, thing: T.Object3D, at: [number, number, number], o: { size?: number; turn?: [number, number, number] } = {}) {
  thing.position.set(...at);
  thing.rotation.set(...(o.turn ?? [0, 0, 0]));
  thing.scale.setScalar(o.size ?? 1);
  a.p.bones[bone]?.add(thing);
  return thing;
}
/** Takes the camera for a while, unless somebody else has it already. Returns how to give it back. */
export function borrow(s: Stage, rig: Rig) {
  if (s.eye.other) return () => {};
  s.eye.other = rig;
  return () => {
    if (s.eye.other === rig) s.eye.other = undefined;
  };
}
/** Small flat things let go of in mid-air, which take their time: paper, petals, feathers. With a
 *  `curl` they are locks of hair, pointed at both ends and bent by that much. */
export function shower(s: Stage, at: T.Vector3, n: number, o: { size: [number, number]; colours: number[]; dim?: [number, number]; spread?: [number, number, number]; fall?: [number, number]; floor?: number; curl?: number }) {
  const g = new T.PlaneGeometry(...o.size, 1, o.curl ? 7 : 1);
  if (o.curl) {
    const { position: p } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / o.size[1] + 0.5;
      p.setXYZ(i, p.getX(i) * Math.max(0, Math.sin(Math.PI * t)) ** 0.7 + o.curl * (4 * (t - 0.5) ** 2 - 0.5), p.getY(i), o.curl * 0.6 * Math.sin(5 * t));
    }
  }
  const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), n),
    [sx, sy, sz] = o.spread ?? [0.9, 0.5, 0.9],
    floor = (o.floor ?? 0) + 0.02,
    q = new T.Quaternion(),
    e = new T.Euler(),
    M = new T.Matrix4(),
    one = new T.Vector3(1, 1, 1),
    c = new T.Color();
  m.frustumCulled = false;
  const bits = Array.from({ length: n }, (_, i) => {
    m.setColorAt(i, c.set(o.colours[i % o.colours.length]).multiplyScalar(R(...(o.dim ?? [0.5, 0.75]))));
    return { p: new T.Vector3(at.x + R(-sx, sx), at.y + R(0, sy), at.z + R(-sz, sz)), w: R(1.5, 4), a: R(0, 6), f: R(...(o.fall ?? [0.35, 0.7])) };
  });
  s.add(m);
  s.each.add((dt) => {
    bits.forEach((b, i) => {
      b.a += b.w * dt;
      if (b.p.y > floor) {
        b.p.set(b.p.x + Math.sin(b.a) * 0.25 * dt, b.p.y - b.f * dt, b.p.z + Math.cos(b.a * 0.8) * 0.2 * dt);
        e.set(b.a, b.a * 0.7, b.a * 0.4);
      } else e.set(-Math.PI / 2, 0, b.a);
      m.setMatrixAt(i, M.compose(b.p, q.setFromEuler(e), one));
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return m;
}

export const gothic = `"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif`;
export const round = `"Hiragino Maru Gothic ProN", ${gothic}`;

/** The player's hand, as nobody has asked for one: it goes to a button by itself and presses it. */
export function pointer(on: HTMLElement) {
  const e = document.createElement("div");
  e.className = "pointer";
  e.innerHTML = `<svg viewBox="0 0 32 36"><path d="M11 3.500c2.200 0 3.400 1.500 3.400 3.600V15l1.200-.5c1.200-.4 2.700.1 3.300 1.200 1.500-.6 3.200 0 3.900 1.400 1.900-.5 3.900.8 4 2.900.1 5-.7 8.300-2.800 11.500V34H11.500v-2.800C8.700 28 6.200 24.700 4 21.300c-1.700-2.700 1-5 3.300-3.200l.4.4V7.100c0-2.100 1.200-3.600 3.300-3.600z" fill="#fff" stroke="#15101a" stroke-width="2.200" stroke-linejoin="round"/><path d="M15.800 15v6M19.700 16.500v5M23.300 18v4.500" stroke="#15101a" stroke-width="1.600" stroke-linecap="round"/></svg>`;
  on.append(e);
  const at = (x: number, y: number) => {
    e.style.left = `${x}%`;
    e.style.top = `${y}%`;
  };
  return {
    at,
    /** To the middle of something, or as far across it as asked. */
    to(target: Element, x = 0.5, y = 0.6) {
      const a = on.getBoundingClientRect(),
        b = target.getBoundingClientRect();
      if (a.width && a.height) at(((b.left + b.width * x - a.left) / a.width) * 100, ((b.top + b.height * y - a.top) / a.height) * 100);
    },
    press() {
      e.classList.remove("press");
      void e.offsetWidth;
      e.classList.add("press");
    },
  };
}

/** Takes something out of a baked room: every triangle that lies wholly inside the box. */
export function prune(s: Stage, from: [number, number, number], to: [number, number, number], only?: string) {
  const inside = new T.Box3(new T.Vector3(...from), new T.Vector3(...to)),
    v = new T.Vector3();
  s.room?.root.traverse((o) => {
    const m = o as T.Mesh;
    if (!m.isMesh || (only && (m.material as T.Material).name !== only)) return;
    const { index, attributes } = m.geometry;
    if (!index) return;
    m.updateWorldMatrix(true, false);
    const p = attributes.position,
      gone = new Uint8Array(p.count);
    let any = false;
    for (let i = 0; i < p.count; i++) if (inside.containsPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld))) any = !!(gone[i] = 1);
    if (!any) return;
    const a = index.array;
    for (let i = 0; i < a.length; i += 3) if (gone[a[i]] && gone[a[i + 1]] && gone[a[i + 2]]) a[i + 1] = a[i + 2] = a[i];
    index.needsUpdate = true;
  });
}

/** Whoever has ended up on the wheel is a long way off. Nearer, then, for as long as he is interesting. */
export function* watchWheel(s: Stage, play: () => Script, time = 1.7): Script {
  const back = borrow(s, (q, t) => {
    q.at.set(0.5 + 0.03 * t, 0.3, 12.3 - 0.05 * t);
    q.to.set(3.2, -0.42 - 0.12 * t, 9.8 + 0.05 * t);
    q.fov = 40;
  });
  const j = s.run(play());
  yield time;
  back();
  yield () => j.done;
}
