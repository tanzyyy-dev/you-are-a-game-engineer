// What this browser remembers of its player: that they have seen the client's current version, and
// which films they have had delivered, by whom. There is no server, and nothing leaves the device.
import { assign, crew, delivery, jobs, open, type Effort, type Ending, type JobId, type Maker, type Receipt } from "./job.ts";

/** Every game under the same address shares one store, so this one signs its name. */
export const KEY = "you-are-a-game-engineer";
export type Reel = {
  /** Who was asked for what, in the order they were asked, the first time this came of it. */
  team: [JobId, Maker, Effort][];
  closeup: boolean;
  /** A picture of how it ended, and how many had been taken by then: whoever leaves early gets a
   *  better one the next time. */
  still?: string;
  shots: number;
};
type Memory = { v: 1; opened: boolean; films: Partial<Record<Ending, Reel>> };

/** The work as it was handed out, done again; nothing, if that cannot be. */
export function redo(team: unknown): Receipt[] | undefined {
  if (!Array.isArray(team) || team.length !== jobs.length) return;
  const records: Receipt[] = [];
  for (const pick of team) {
    const [id, maker, effort] = Array.isArray(pick) ? (pick as Reel["team"][number]) : [];
    if (!id || !maker || !open(records).some((j) => j.id === id) || !crew(id).includes(maker) || ![0, 1, 2].includes(effort!)) return;
    records.push(assign(records, id, maker, effort!));
  }
  return records;
}

let spare: Memory | undefined; // where the browser keeps nothing, at least until the page is closed
function load(): Memory {
  const none: Memory = { v: 1, opened: false, films: {} };
  if (spare) return spare;
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? "null") as Memory | null;
    if (m?.v !== 1) return none;
    // Whatever cannot have come about is not ours, or no longer is.
    const films = Object.entries(m.films ?? {}).filter(([ending, reel]) => {
      const records = redo(reel?.team);
      return records && delivery(records).ending === ending;
    });
    // …and a picture is a picture, whoever else writes to this store.
    for (const [, reel] of films) if (!/^data:image\/jpeg;base64,[\w+/=]+$/.test(reel.still ?? "")) delete reel.still;
    return { v: 1, opened: m.opened === true, films: Object.fromEntries(films) };
  } catch {
    return none;
  }
}
function save(m: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
    spare = undefined;
  } catch {
    spare = m;
  }
}

export const opened = () => load().opened;
export const remember = () => save({ ...load(), opened: true });
export const films = () => load().films;
/** As if they had never been here. What others keep under the same address is none of our business. */
export function forget() {
  spare = undefined;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept in the first place.
  }
}
/** Put a film on the shelf. True if it was not there before. */
export function keep(records: Receipt[], closeup: boolean, shots = 0, still?: string) {
  const m = load(),
    { ending } = delivery(records),
    had = m.films[ending],
    team = records.map((r): Reel["team"][number] => [r.job, r.maker, r.effort]);
  if (had && (!still || shots < had.shots)) return false;
  m.films[ending] = had ? { ...had, shots, still } : { team, closeup, shots, still };
  save(m);
  return !had;
}
