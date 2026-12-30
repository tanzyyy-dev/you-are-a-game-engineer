// Who is asked to do what, what that costs, and what it does to the film. The player sees names,
// Effort and the forecast; everything else in here is for them to find out by watching.

export const efforts = ["Low", "Medium", "High"] as const;
export type Effort = 0 | 1 | 2;
type ByEffort = readonly [low: number, medium: number, high: number];

export type Maker = "ZEN" | "RUSH" | "MIX" | "POO" | "GOMA" | "PRIMA" | "VIVID" | "MORE" | "NONO" | "WILD";
/** The forecast on the screen, and the bill that follows where the two differ. */
export const makers: Record<Maker, { firm: string; name: string; forecast: ByEffort; bill?: ByEffort }> = {
  ZEN: { firm: "Second Thoughts Inc.", name: "ZEN 108", forecast: [14, 22, 34], bill: [14, 22, 42] },
  RUSH: { firm: "Deadline Dynamics", name: "RUSH 2 Flash", forecast: [5, 8, 13] },
  MIX: { firm: "Grand Buffet Systems", name: "MIX 3.5", forecast: [9, 15, 24] },
  POO: { firm: "Brown Intelligence", name: "POO 1.8", forecast: [6, 10, 16] },
  GOMA: { firm: "Agreeable Systems", name: "GOMA 2", forecast: [5, 9, 14] },
  PRIMA: { firm: "Curtain Call Audio", name: "PRIMA 5", forecast: [10, 17, 27] },
  VIVID: { firm: "Sixth Finger Studio", name: "VIVID 6", forecast: [12, 20, 32] },
  MORE: { firm: "Endless Growth Partners", name: "MORE 9", forecast: [2, 4, 6], bill: [8, 16, 26] },
  NONO: { firm: "Handrail Institute", name: "NONO 2", forecast: [7, 12, 19], bill: [7, 12, 4] },
  WILD: { firm: "Wild Computing", name: "WILD Free", forecast: [0, 0, 0] },
};

export type JobId = "script" | "house" | "moves" | "minds" | "sound" | "finish";
/** Each job owns one thing the audience can perceive, so any six choices fit into one film.
 *  Beside each candidate: how thick their habit is laid on at each Effort. 0 leaves the film as it
 *  was meant to be; 1, 2 and 3 let out the small, the middle and the great gag. */
export const jobs: { id: JobId; title: string; brief: string; crew: Partial<Record<Maker, ByEffort>> }[] = [
  { id: "script", title: "台本を書く", brief: "忍、姫、見張り、鬼面の武者。全員の台詞", crew: { GOMA: [0, 2, 3], MIX: [1, 0, 3], MORE: [1, 2, 3], WILD: [1, 2, 3] } },
  { id: "house", title: "屋敷を建てる", brief: "座敷牢から断崖まで。部屋と、道具と、罠", crew: { POO: [1, 2, 3], VIVID: [2, 0, 3], NONO: [0, 2, 3], WILD: [1, 2, 3] } },
  { id: "moves", title: "人物を動かす", brief: "走る、跳ぶ、姫の手を引く", crew: { RUSH: [3, 2, 0], VIVID: [1, 2, 3], PRIMA: [1, 2, 3], WILD: [2, 3, 0] } },
  { id: "minds", title: "敵に頭を入れる", brief: "番、見張り、鬼面の武者の、ものの考えかた", crew: { ZEN: [0, 2, 3], GOMA: [1, 2, 3], NONO: [0, 2, 3], WILD: [1, 2, 3] } },
  { id: "sound", title: "音をつける", brief: "足音から大太刀まで。効果音と、歌", crew: { PRIMA: [1, 0, 3], RUSH: [3, 2, 1], POO: [1, 2, 3], WILD: [1, 2, 3] } },
  { id: "finish", title: "仕上げて納品する", brief: "画面とカメラを整えて、試写に出す", crew: { ZEN: [0, 2, 3], MIX: [1, 0, 3], MORE: [1, 2, 3], WILD: [1, 2, 3] } },
];
export const job = (id: JobId) => jobs.find((j) => j.id === id)!;
/** Who may be asked. Once the quota is gone, only whoever works for nothing. */
export const crew = (id: JobId, spent = false) => (Object.keys(job(id).crew) as Maker[]).filter((m) => !spent || m === "WILD");

export type Receipt = {
  job: JobId;
  maker: Maker;
  effort: Effort;
  predicted: number;
  cost: number;
  /** The quota used so far, this job included. */
  used: number;
  /** How much of the maker's habit is in the work. */
  weight: number;
  /** The quota ran out in the middle: whoever works for nothing did the rest, in their own way. */
  dry: boolean;
};

/** The jobs still to be given out, in the usual order. Delivery comes last, whatever happens. */
export function open(records: Receipt[]) {
  const left = jobs.filter((j) => !records.some((r) => r.job === j.id));
  return left.length > 1 ? left.filter((j) => j.id !== "finish") : left;
}

export function assign(records: Receipt[], id: JobId, maker: Maker, effort: Effort): Receipt {
  const before = records.at(-1)?.used ?? 0;
  if (before >= 100) [maker, effort] = ["WILD", 1];
  const { forecast, bill = forecast } = makers[maker],
    thick = job(id).crew[maker]![effort];
  // One of them reads everything the others have left lying about, and charges for it.
  const others = new Set(records.map((r) => r.maker).filter((m) => m !== maker)).size,
    price = bill[effort] + (maker === "MIX" ? others : 0),
    dry = before + price > 100,
    cost = dry ? 100 - before : price;
  return { job: id, maker, effort, predicted: forecast[effort], cost, used: before + cost, weight: dry ? Math.min(thick, 2) : thick, dry };
}

/** What rises out of the water at the end is up to whoever left the deepest mark on the film. Some
 *  films never get that far: one breaks off half-way, and of another nobody sees anything at all. */
export type Ending = "best" | "draft" | "halt" | "curtain" | Maker;
export type Delivery = {
  parts: Record<JobId, Pick<Receipt, "maker" | "weight" | "dry">>;
  ending: Ending;
  /** Whose name comes up when somebody has to apologise. */
  blame?: Maker;
};
export function delivery(records: Receipt[]): Delivery {
  const parts = Object.fromEntries(records.map(({ job, maker, weight, dry }) => [job, { maker, weight, dry }])) as Delivery["parts"];
  // Hurry nearly everyone, and it is handed in the moment it runs, floor or no floor.
  if (records.filter((r) => r.effort === 0).length >= 5) return { parts, ending: "draft" };
  const marks = new Map<Maker, { sum: number; last: number }>();
  const mark = (m: Maker, n: number, at: number) => n && marks.set(m, { sum: (marks.get(m)?.sum ?? 0) + n, last: Math.max(at, marks.get(m)?.last ?? -1) });
  for (const r of records) {
    const at = jobs.findIndex((j) => j.id === r.job);
    mark(r.maker, r.weight, at);
    if (r.dry) mark("WILD", 1, at);
  }
  const [top] = [...marks].sort(([, a], [, b]) => b.sum - a.sum || b.last - a.last);
  // Everything that was crammed into it, and then nobody took the time to see whether it would open.
  const last = records.find((r) => r.job === "finish"),
    crammed = records.reduce((n, r) => n + (r === last ? 0 : r.weight), 0);
  if (last?.effort === 0 && !last.dry && crammed >= 11) return { parts, ending: crammed >= 14 ? "curtain" : "halt", blame: top[0] };
  return { parts, ending: top?.[0] ?? "best" };
}
