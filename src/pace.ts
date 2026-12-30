// How fast a film plays. Its clock, its sound and whatever moves on the glass all go by this; what
// lies between two films does not.
import { tempo } from "./audio";

const speeds = [1, 1.5, 2];
let chosen = 1, // kept from one film to the next, until the page is closed
  on = false;
/** What the film has to be multiplied by just now. */
export const speed = () => (on ? chosen : 1);
/** A film begins, or is over. */
export function rolling(now: boolean) {
  on = now;
  tempo(speed());
}
/** Titles, prompts and doors run on the browser's own clock: that has to be told every time one starts. */
const told = new WeakSet<Element>();
export function hasten(glass: Element) {
  const v = speed();
  if (v === 1 && !told.has(glass)) return;
  for (const a of glass.getAnimations({ subtree: true })) if (a.playbackRate !== v) a.playbackRate = v;
  if (v === 1) told.delete(glass);
  else told.add(glass);
}
/** The three buttons for it. */
export function dial() {
  const box = document.createElement("div");
  box.className = "pace";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "再生速度");
  const show = () => box.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(speeds[i] === chosen)));
  for (const v of speeds) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = v + "倍";
    b.onclick = () => {
      chosen = v;
      tempo(speed());
      show();
    };
    box.append(b);
  }
  show();
  return box;
}
/** Whether whoever is watching should be reminded that they asked for this. */
export const hurried = () => chosen !== 1;
