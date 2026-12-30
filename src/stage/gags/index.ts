// Everything the ten of them can do to the film: one file to each pairing of job and maker.
import type { Delivery } from "../../job";
import { audible, troupe, type Gag } from "../gag";
import { sounds } from "../needs";
import { finales } from "./finale";
import { finishMix } from "./finish-mix";
import { finishMore } from "./finish-more";
import { finishWild } from "./finish-wild";
import { finishZen } from "./finish-zen";
import { hasty } from "./hasty";
import { houseNono } from "./house-nono";
import { housePoo } from "./house-poo";
import { houseVivid } from "./house-vivid";
import { houseWild } from "./house-wild";
import { mindsGoma } from "./minds-goma";
import { mindsNono } from "./minds-nono";
import { mindsWild } from "./minds-wild";
import { mindsZen } from "./minds-zen";
import { movesPrima } from "./moves-prima";
import { movesRush } from "./moves-rush";
import { movesVivid } from "./moves-vivid";
import { movesWild } from "./moves-wild";
import { scriptGoma } from "./script-goma";
import { scriptMix } from "./script-mix";
import { scriptMore } from "./script-more";
import { scriptWild } from "./script-wild";
import { soundPoo } from "./sound-poo";
import { soundPrima } from "./sound-prima";
import { soundRush } from "./sound-rush";
import { soundWild } from "./sound-wild";
import { stopped } from "./sorry";

export const gags: Gag[] = [
  ...scriptGoma, ...scriptMix, ...scriptMore, ...scriptWild,
  ...housePoo, ...houseVivid, ...houseNono, ...houseWild,
  ...movesRush, ...movesVivid, ...movesPrima, ...movesWild,
  ...mindsZen, ...mindsGoma, ...mindsNono, ...mindsWild,
  ...soundPrima, ...soundRush, ...soundPoo, ...soundWild,
  ...finishZen, ...finishMix, ...finishMore, ...finishWild,
];
/** The gags that come with this delivery, and what is waiting at the end of it. Nobody who is in
 *  that much of a hurry gets round to their habits. */
export const crewed = (d: Delivery) => (d.ending === "draft" ? hasty(d) : [...troupe(d, gags), ...(finales[d.ending] ?? []), ...stopped(d)]);
/** Every sound the film will play, the unexpected ones included. */
export const heard = (d?: Delivery) => (d ? [...new Set([...sounds.slice(0, 20), ...audible(crewed(d)), ...sounds])] : sounds);
