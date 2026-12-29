// 台本 × WILD Free. It wrote every line the way it talks itself. The subtitles were somebody else's job.
import type { Gag } from "../gag";
import type { Who } from "../hud";

const me = { job: "script", maker: "WILD" } as const;
/** What each of them says instead of this or that, and instead of anything else. */
const beasts = (all: Partial<Record<Who, [rest: string, as?: Record<string, string>]>>) => {
  const file = (n: string) => `w_${n}`;
  return {
    dub: (line: string, who: Who) => {
      const v = all[who];
      // Two words of plain speech, for once.
      return v && !line.startsWith("w_human") ? file(v[1]?.[line] ?? v[0]) : undefined;
    },
    audio: Object.values(all).flatMap(([rest, as]) => [...new Set([rest, ...Object.values(as ?? {})])].map((n) => "say_" + file(n))),
  };
};
const shout = (n: string, ...lines: string[]) => Object.fromEntries(lines.map((l) => [l, n]));

export const scriptWild: Gag[] = [
  {
    ...me,
    size: 1,
    // Ga. Ga, ga-ga-ga. (Princess. Please, put your trust in me.)
    ...beasts({
      ninja: ["n1", { ...shout("n3", "pardon", "run", "gotcha", "hang", "now", "parry", "reach", "summon", "bridge", "gomen"), follow: "n4", trust: "n4", wait: "n2", draft: "n2", step: "n2" }],
    }),
  },
  {
    ...me,
    size: 2,
    lead: true,
    lines: { nyan: "w_human", cat: "w_onlyman" },
    ...beasts({
      guard: ["g1", { dango: "g2", odd: "g2", thief: "g3" }],
      far: ["g1"],
      oni: ["o1", { none: "o2", where: "o2", there: "o3", what: "o3", ouch: "o3" }],
    }),
  },
  {
    ...me,
    size: 3,
    ...beasts({
      princess: ["p1", { ...shout("p3", "eek", "dead", "slip", "gate", "toad", "hii", "ride"), late: "p2", next: "p2", notme: "p4", nothing: "p4", breath: "p4", wow: "p4", again: "p4", close: "p4", giggle: "p4" }],
    }),
  },
];
