// The one page there is, and the buttons on it.
import { enabled, hit, toggle, unlock } from "./audio";

export const main = document.querySelector("main")!;
const sound = document.querySelector<HTMLButtonElement>("#sound")!;
function label() {
  sound.textContent = enabled ? "音声　ON" : "音声　OFF";
  sound.setAttribute("aria-pressed", String(enabled));
}
sound.onclick = () => {
  toggle();
  label();
  hit();
};
label();

export function view(html: string) {
  main.innerHTML = html;
  window.scrollTo(0, 0);
}
/** Every step of the way begins with a press of a button, which is also what lets a browser make a sound. */
export function pressed(fn: () => void) {
  return () => {
    unlock();
    label();
    hit();
    fn();
  };
}
export function action(title: string, fn: () => void, host: Element = main.querySelector("section")!) {
  const button = document.createElement("button");
  button.className = "go";
  button.innerHTML = title + "<span>→</span>";
  button.onclick = pressed(fn);
  host.append(button);
  return button;
}
