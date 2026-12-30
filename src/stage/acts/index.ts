// The running order. Each act is one script; the reel plays them back to back.
import type { Ending } from "../../job";
import type { Script } from "../clock";
import type { Stage } from "../stage";
import { scenes } from "../gags/hasty";
import { curtain, sorry } from "../gags/sorry";
import { away } from "./away";
import { cell } from "./cell";
import { cliff } from "./cliff";
import { corridor } from "./corridor";
import { deadend } from "./deadend";
import { hall } from "./hall";
import { hide } from "./hide";
import { roof } from "./roof";
import { shaft } from "./shaft";

export const acts: Record<string, (s: Stage) => Script> = { roof, cell, corridor, hide, deadend, shaft, hall, cliff, away, curtain, sorry, ...scenes };
export const order = ["roof", "cell", "corridor", "hide", "deadend", "shaft", "hall", "cliff", "away"];
/** What there is to see of it. Some deliveries have less of a film to them than others. */
export const programme = (ending?: Ending) =>
  ending === "draft" ? Object.keys(scenes) : ending === "curtain" ? ["curtain"] : ending === "halt" ? [...order.slice(0, order.indexOf("shaft") + 1), "sorry"] : order;
/** The room an act opens in, where it is not called after it. */
export const opens = (act: string) => ({ curtain: "valley", sorry: "valley" })[act] ?? act.replace("hasty.", "");
/** An act, for as long as nobody stops it. */
export function* perform(s: Stage, name: string): Script {
  const g = acts[name](s);
  s.halted = false;
  for (;;) {
    const r = g.next();
    if (r.done) return;
    yield r.value;
    if (s.halted) return void (s.halted = false);
  }
}
