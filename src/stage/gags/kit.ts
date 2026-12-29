// What several of them carry in the same van: boards with writing on, windows for the glass, a hand
// that knows what it wants, and how long a line takes.
import * as T from "three";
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
