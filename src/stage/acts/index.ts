// The running order. Each act is one script; the reel plays them back to back.
import type { Script } from "../clock";
import type { Stage } from "../stage";
import { away } from "./away";
import { cell } from "./cell";
import { cliff } from "./cliff";
import { corridor } from "./corridor";
import { deadend } from "./deadend";
import { hall } from "./hall";
import { hide } from "./hide";
import { roof } from "./roof";
import { shaft } from "./shaft";

export const acts: Record<string, (s: Stage) => Script> = { roof, cell, corridor, hide, deadend, shaft, hall, cliff, away };
export const order = ["roof", "cell", "corridor", "hide", "deadend", "shaft", "hall", "cliff", "away"];
