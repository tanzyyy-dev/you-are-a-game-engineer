// Where a sub-agent's habits get into the film. The acts stay as they were written: they offer
// named beats, and a gag may play before one, after it or instead of it, say another line where
// the script has this one, or put another thing where the set has that one. With no gags on board
// all of it passes straight through, and the film is the one that was ordered.
import type * as T from "three";
import type { Delivery, JobId, Maker } from "../job";
import type { Script } from "./clock";
import type { Who } from "./hud";
import type { Stage } from "./stage";

/** play: the beat as written (or as the next gag in line would have it). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Beat = (s: Stage, play: () => Script, kit: any) => Script;
export type Spot = { x: number; y: number; z: number };
export type Play = (name: string, gain: number, at?: Spot, o?: { rate?: number; wet?: number; vary?: number }) => void;
export type Gag = {
  job: JobId;
  maker: Maker;
  /** Which of the three this maker has ready for this job: the small, the middle or the great one. */
  size: 1 | 2 | 3;
  /** The one that must turn up wherever the habit shows at all. */
  lead?: boolean;
  beats?: Record<string, Beat>;
  /** Beats in which this one comes first and has everybody else's version inside its own. */
  outer?: string[];
  /** Another line in place of this one: words, voice and all. */
  lines?: Record<string, string>;
  /** Another voice for this line, or none for "". The subtitles stay as they are. */
  dub?: (line: string, who: Who) => string | undefined;
  /** Another sound in place of this one. */
  sounds?: Record<string, string | ((play: Play, gain: number, at?: Spot, o?: Parameters<Play>[3]) => void)>;
  /** Another thing in place of this one. */
  props?: Record<string, string>;
  /** Things of the scenes' own that bend from now on. */
  soft?: string[];
  /** Other words on the screen. */
  words?: Record<string, string>;
  /** Who else has to be in the building. */
  figures?: [kind: string, name: string][];
  /** Who plays whom: another body in the part of this one. */
  guise?: Record<string, string>;
  /** What a photograph is called, now that it shows this. */
  stills?: Record<string, string>;
  /** How high whatever they ride home on jumps, against a toad. */
  spring?: number;
  /** It is nobody's job in particular: it is how the whole thing ends. */
  finale?: boolean;
  /** What it plays besides: names of files. */
  audio?: string[];
  /** Whatever it draws that nothing else draws the same way, for the rehearsal. */
  stock?: (s: Stage) => T.Object3D[];
};

/** Which gags come with this delivery. */
export function troupe({ parts }: Delivery, all: Gag[]) {
  const on = new Set<Gag>();
  for (const [job, { maker, weight, dry }] of Object.entries(parts)) {
    const here = all.filter((g) => g.job === job),
      own = here.filter((g) => g.maker === maker && weight && g.size <= weight),
      // Whoever finishes a job that ran dry brings the great gag of their own.
      relief = dry ? here.filter((g) => g.maker === "WILD" && g.size === 3) : [],
      lead = here.filter((g) => g.lead && g.maker === (weight ? maker : "WILD"));
    for (const g of [...own, ...relief]) on.add(g);
    if (weight && !dry) for (const g of lead) on.add(g);
    if (dry && !own.length && !relief.length) for (const g of lead) on.add(g);
  }
  // In whatever order the work was handed out, the film is put together in one.
  return all.filter((g) => on.has(g));
}
/** The sound files these gags ask for. */
export const audible = (gags: Gag[]) => [
  ...new Set(gags.flatMap((g) => [...Object.values(g.lines ?? {}).map((l) => "say_" + l), ...Object.values(g.sounds ?? {}).filter((x) => typeof x === "string"), ...(g.audio ?? [])])),
];
