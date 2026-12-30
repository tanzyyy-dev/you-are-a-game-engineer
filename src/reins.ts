// The way out of whatever is playing. It comes up when somebody touches the screen, and goes away
// again when they let the film play.

import { dial, hurried } from "./pace";

/** ways: what it says, how far that goes (1 the next bit, 2 all the way), and how. */
export function reins(host: Element, ...ways: [label: string, far: 1 | 2, go: () => void][]) {
  const bar = document.createElement("div");
  bar.className = "reins";
  for (const [label, far, go] of ways) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.insertAdjacentHTML("beforeend", "<i></i>".repeat(far));
    b.onclick = go;
    bar.append(b);
  }
  let rest = 0;
  const wake = () => {
    bar.classList.add("on");
    clearTimeout(rest);
    rest = window.setTimeout(() => bar.classList.remove("on"), 2600);
  };
  /** A film has begun: how fast it plays, with a reminder for whoever asked for that some time ago. */
  const paced = () => {
    bar.append(dial());
    if (hurried()) wake();
  };
  // It stays for whoever is in it with the keyboard; a click must not leave the focus behind.
  bar.addEventListener("mousedown", (e) => e.preventDefault());
  host.append(bar);
  for (const e of ["pointermove", "pointerdown"]) window.addEventListener(e, wake, { passive: true });
  return {
    bar,
    wake,
    paced,
    free() {
      for (const e of ["pointermove", "pointerdown"]) window.removeEventListener(e, wake);
      clearTimeout(rest);
      bar.remove();
    },
  };
}
