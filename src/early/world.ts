// x across the mansion, d toward the river. Navigation and rendering share these coordinates.
export type Point = { x: number; d: number };
const point = (x: number, d: number) => ({ x, d });
export const nodes = {
  cell: point(-0.45, 1.7),
  fork: point(0, 6),
  gate: point(0, 7.68),
  west: point(-6, 6),
  probe: point(-6, 7.55),
  store: point(-6, 12),
  east: point(6, 6),
  panel: point(6, 7.7),
  study: point(6, 12),
  cover: point(0, 12),
};
type Node = keyof typeof nodes;
export const links: [Node, Node][] = [
  ["cell", "fork"],
  ["fork", "gate"],
  ["gate", "cover"],
  ["fork", "west"],
  ["west", "probe"],
  ["probe", "store"],
  ["store", "cover"],
  ["fork", "east"],
  ["east", "panel"],
  ["panel", "study"],
  ["study", "cover"],
];
type Actor = Point & {
  yaw: number;
  stride: number;
  moving: boolean;
  hurt: boolean;
};
function actor(x: number, d: number, yaw: number): Actor {
  return { x, d, yaw, stride: 0, moving: false, hurt: false };
}
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.d - b.d);
function walk(a: Actor, b: Point, amount: number) {
  const len = dist(a, b);
  if (len < 0.0001) return true;
  const step = Math.min(len, amount);
  if (step <= 0) return false;
  a.yaw = Math.atan2(b.x - a.x, a.d - b.d);
  a.x += ((b.x - a.x) * step) / len;
  a.d += ((b.d - a.d) * step) / len;
  a.stride += step;
  a.moving = true;
  return step === len;
}
export type Outcome = "escape" | "caught" | "injured" | "blocked";
const defaults = {
  gateOpen: false,
  spikes: true,
  secret: true,
  guardSpeed: 2.28,
  guardStart: -3,
  vision: 4.3,
  bladeRate: 1.91,
  bladePhase: 0,
  escortSpeed: 2.06,
  dash: 4.8,
  reach: 1,
  // Metres at which footsteps on the courtyard gravel make the sentry turn.
  hearing: 0,
};
export type Rules = typeof defaults;
// The screening uses the same rules with a sentry who also listens.
export const premiere: Partial<Rules> = { hearing: 5.4 };
// Seconds into an exchange at which each beat lands.
export const beats = { thrust: 0.42, parry: 0.62, cut: 1.42, dodge: 1.6 };
const finish = 2.45;
export const labels = {
  rescue: "牢の錠を外す",
  escort: "姫を護衛",
  inspect: "格子戸を調べる",
  scout: "西の蔵を偵察",
  retreat: "竹槍を回避",
  search: "別の道を探す",
  unlock: "隠し戸を開く",
  hide: "巡回をやり過ごす",
  cross: "中庭を横切る",
  watch: "刃の間合いを読む",
  dash: "刃をくぐる",
  brake: "歯車を止める",
  call: "姫を呼び寄せる",
  exit: "月見橋へ",
  fight: "追手を退ける",
  duel: "姫をかばう",
  regroup: "姫の無事を確かめる",
};
type Mode = keyof typeof labels;
export class World {
  rules: Rules;
  hero = actor(-0.64, -0.38, 2.24);
  lady = actor(0.88, 0.58, -0.96);
  guard = actor(-3, 18, Math.PI / 2);
  direction = 1;
  alerted = false;
  stunned = 0;
  // Time inside the current exchange, -1 while nobody is in reach.
  duel = -1;
  suspicion = 0;
  // A discovered sentry takes a breath before charging.
  startled = 0;
  mode: Mode = "rescue";
  result: Outcome | null = null;
  events: string[] = ["rescue"];
  visited = new Set<Node>(["cell"]);
  node: Node = "cell";
  target: Node | null = null;
  blocked = new Set<Node>();
  cage = 0;
  wall = 0;
  spikes = 0;
  sprung = false;
  bladeActive = false;
  phase = 0;
  stopped = false;
  door = 0;
  operation = 0;
  private idle = 0;
  private aligned = false;
  private trailEnd = point(-0.45, 1.7);
  private history: Point[] = [point(-0.45, 1.7)];
  constructor(config: Partial<Rules> = {}) {
    this.rules = { ...defaults, ...config };
    this.guard.x = this.rules.guardStart;
    this.phase = this.rules.bladePhase;
  }
  get angle() {
    return this.stopped
      ? 1.01
      : this.bladeActive
        ? 1.01 * Math.sin(this.phase)
        : 0;
  }
  get concealed() {
    return (
      this.mode === "hide" ||
      this.mode === "watch" ||
      this.mode === "scout" ||
      this.mode === "retreat" ||
      this.mode === "dash" ||
      this.mode === "brake"
    );
  }
  private set(m: Mode) {
    if (m === this.mode) return;
    this.mode = m;
    this.events.push(m);
    this.operation = 0;
  }
  // Shortest known path, with the hidden panel cost paid only before opening.
  route() {
    const cost = new Map<Node, number>([[this.node, 0]]);
    const prev = new Map<Node, Node>();
    const queue = new Set<Node>(Object.keys(nodes) as Node[]);
    while (queue.size) {
      const u = [...queue].sort(
        (a, b) => (cost.get(a) ?? Infinity) - (cost.get(b) ?? Infinity),
      )[0];
      queue.delete(u);
      if (!cost.has(u)) break;
      for (const [a, b] of links) {
        const v = a === u ? b : b === u ? a : null;
        if (
          !v ||
          !queue.has(v) ||
          this.blocked.has(v) ||
          (this.blocked.has(u) &&
            (v === "cover" || v === "store" || v === "study"))
        )
          continue;
        const next =
          cost.get(u)! +
          dist(nodes[u], nodes[v]) +
          (v === "panel" && this.wall < 1 ? 1 : 0);
        if (next < (cost.get(v) ?? Infinity)) {
          cost.set(v, next);
          prev.set(v, u);
        }
      }
    }
    const path: Node[] = [];
    let v: Node = "cover";
    while (v !== this.node) {
      path.unshift(v);
      const before: Node | undefined = prev.get(v);
      if (!before) return [];
      v = before;
    }
    return path;
  }
  private follow(dt: number, gap = 1.28) {
    const h = this.hero,
      p = this.lady;
    if (dist(this.trailEnd, h) > 0.13) {
      this.trailEnd = point(h.x, h.d);
      const offset =
        (h.d > 12.4 && h.d < 25) || h.d > 30.9
          ? 0.66
          : h.d > 2 && h.d < 6
            ? 0.44
            : 0;
      this.history.push(point(h.x + offset, h.d));
    }
    let budget = this.rules.escortSpeed * dt;
    while (this.history.length && budget > 0 && dist(h, p) > gap + 0.0001) {
      const next = this.history[0],
        len = dist(p, next);
      if (!walk(p, next, Math.min(budget, dist(h, p) - gap))) break;
      budget -= len;
      this.history.shift();
    }
  }
  private explore(dt: number) {
    const h = this.hero;
    if (!this.target) {
      if (
        this.node === "gate" &&
        !this.rules.gateOpen &&
        !this.blocked.has("gate")
      ) {
        this.set("inspect");
        if ((this.operation += dt) < 0.72) return;
        this.blocked.add("gate");
      }
      if (
        this.node === "probe" &&
        this.rules.spikes &&
        !this.blocked.has("probe")
      ) {
        this.sprung = true;
        this.operation = 0;
        this.set("retreat");
        this.blocked.add("probe");
      }
      if (
        this.node === "panel" &&
        this.wall < 1 &&
        !this.blocked.has("panel")
      ) {
        this.set("unlock");
        if (!this.rules.secret) {
          if ((this.operation += dt) < 1) return;
          this.blocked.add("panel");
        } else {
          this.wall = Math.min(1, this.wall + dt * 0.64);
          return;
        }
      }
      const next = this.route()[0];
      if (!next) {
        this.result = "blocked";
        return;
      }
      this.target = next;
      const scout = next === "west" || next === "probe";
      this.set(
        this.blocked.has("probe") && h.x < -0.01
          ? "retreat"
          : scout
            ? "scout"
            : next === "east" || next === "panel"
              ? "search"
              : "escort",
      );
    }
    const solo =
      this.mode === "scout" ||
      this.mode === "retreat" ||
      this.target === "gate" ||
      (this.node === "gate" && this.target === "fork");
    const speed = solo
      ? 3.49
      : dist(h, this.lady) > 1.95
        ? this.rules.escortSpeed * 0.7
        : 2.49;
    const reached = walk(h, nodes[this.target], speed * dt);
    if (!solo) this.follow(dt);
    if (reached) {
      if (this.target === "probe" && !this.rules.spikes)
        this.history.push(nodes.west, nodes.probe);
      this.node = this.target;
      this.target = null;
      this.visited.add(this.node);
      if (this.node === "cover") this.set("hide");
    }
  }
  private patrol(dt: number) {
    const g = this.guard;
    if (this.stunned > 0) {
      this.stunned -= dt;
      return;
    }
    const sees = (a: Actor) =>
      Math.abs(a.d - 18) < 2.4 &&
      dist(g, a) < this.rules.vision &&
      ((a.x - g.x) * this.direction > dist(g, a) * Math.cos(0.54) ||
        dist(g, a) < 1.2);
    const heard = [this.lady, this.hero].some(
      (a) =>
        a.moving && Math.abs(a.d - 18) < 2.4 && dist(g, a) < this.rules.hearing,
    );
    if (heard && this.suspicion === 0) this.events.push("noise");
    this.suspicion = heard || this.suspicion > 0 ? this.suspicion + dt : 0;
    if (
      !this.alerted &&
      (sees(this.lady) || sees(this.hero) || this.suspicion > 0.85)
    ) {
      this.alerted = true;
      this.startled = 0.7;
      this.events.push("alarm");
    }
    if (this.duel >= 0) this.exchange(dt);
    else if (this.alerted) {
      const prey =
        dist(g, this.lady) < dist(g, this.hero) ? this.lady : this.hero;
      if (this.startled > 0) {
        this.startled -= dt;
        g.yaw = Math.atan2(prey.x - g.x, g.d - prey.d);
      } else
        walk(
          g,
          point(prey.x, Math.max(16, Math.min(20, prey.d))),
          this.rules.guardSpeed * 1.45 * dt,
        );
      if (dist(g, this.lady) < 0.79) {
        this.lady.hurt = true;
        this.result = "caught";
      } else if (dist(g, this.hero) < 1.6) this.duel = 0;
    } else if (
      this.suspicion === 0 &&
      walk(g, point(this.direction * 7, 18), this.rules.guardSpeed * dt)
    )
      this.direction *= -1;
  }
  // Spear against short blade: parry, slip the sweep, strike with the flat.
  private exchange(dt: number) {
    const g = this.guard,
      h = this.hero;
    const before = this.duel;
    this.duel += dt;
    for (const [name, at] of Object.entries(beats))
      if (before < at && this.duel >= at) this.events.push(name);
    // Hold spear distance along the line between them.
    const side = Math.sign(g.x - h.x || this.direction);
    const len = dist(g, h);
    const nx = len > 0.05 ? (g.x - h.x) / len : side,
      nd = len > 0.05 ? (g.d - h.d) / len : 0;
    const want = this.duel < beats.dodge ? 1.62 : 1.12;
    const shift = Math.max(-2.6 * dt, Math.min(2.6 * dt, want - len));
    g.x += nx * shift;
    g.d += nd * shift;
    g.yaw = Math.atan2(-nx, nd);
    h.yaw = Math.atan2(nx, -nd);
    if (this.duel >= finish) {
      this.events.push("fight");
      this.duel = -1;
      this.stunned = 9;
      this.suspicion = 0;
      this.alerted = false;
    }
  }
  private courtyard(dt: number) {
    const h = this.hero,
      p = this.lady,
      g = this.guard;
    if (this.alerted) this.set("duel");
    if (this.mode === "duel") {
      if (this.alerted) {
        // Put a body between the spear and the princess; she runs for the arch.
        if (this.duel < 0) {
          const len = Math.max(0.1, dist(g, p));
          const reach = Math.min(2.1, len * 0.62);
          walk(
            h,
            point(p.x + ((g.x - p.x) / len) * reach, p.d + ((g.d - p.d) / len) * reach),
            4.3 * dt,
          );
        }
        if (!walk(p, point(0.62, 21), this.rules.escortSpeed * 1.12 * dt)) return;
        p.yaw = Math.atan2(h.x - p.x, p.d - h.d);
        return;
      }
      if ((this.operation += dt) < 1.1) return;
      this.set("regroup");
    }
    if (this.mode === "regroup") {
      p.yaw = Math.atan2(h.x - p.x, p.d - h.d);
      const near = walk(h, point(-0.31, 21.1), 2.7 * dt);
      const settled = walk(p, point(0.62, 21), this.rules.escortSpeed * dt);
      if (!near || !settled) return;
      h.yaw = Math.atan2(p.x - h.x, h.d - p.d);
      if ((this.operation += dt) < 4.4) return;
      this.history = [];
      this.trailEnd = point(h.x, h.d);
      this.set("cross");
    } else if (this.mode === "hide") {
      walk(h, point(-0.31, 14.35), 2 * dt);
      this.follow(dt);
      h.yaw = this.guard.x > 0 ? 2.18 : -2.18;
      const x = this.guard.x * this.direction;
      const away =
        x > 1.22 ||
        (this.rules.guardSpeed === 0 && Math.abs(x) > this.rules.vision);
      // Both must clear the line before the sentry can return to sight range.
      const window =
        (14 - Math.abs(x) - this.rules.vision) / this.rules.guardSpeed;
      if (
        h.d >= 14.34 &&
        dist(h, p) < 1.55 &&
        away &&
        window > (19.8 - p.d) / this.rules.escortSpeed
      )
        this.set("cross");
    } else {
      if (
        walk(
          h,
          point(-0.31, 25.49),
          dt * (dist(h, p) > 1.85 ? this.rules.escortSpeed * 0.82 : 2.88),
        )
      )
        this.set("watch");
      this.follow(dt);
    }
  }
  private trap(dt: number) {
    const h = this.hero,
      p = this.lady;
    if (this.mode === "watch") {
      h.yaw = Math.PI;
      this.follow(dt);
      const next = Math.PI * 0.5 - (this.phase % Math.PI);
      const timeToBlade = (27 - h.d) / this.rules.dash;
      if (
        this.phase > Math.PI &&
        next > 0 &&
        Math.abs(next - this.rules.bladeRate * timeToBlade) < 0.09 &&
        this.rules.dash > 0
      )
        this.set("dash");
    } else if (this.mode === "dash") {
      if (walk(h, point(-0.31, 29.4), this.rules.dash * dt)) this.set("brake");
    } else if (this.mode === "brake") {
      if (walk(h, point(1.57, 30), 2.56 * dt)) {
        h.yaw = Math.PI;
        this.operation += dt;
        if (this.operation > 0.48 && this.angle > 0.94) {
          this.stopped = true;
          this.set("call");
        }
      }
    } else if (this.mode === "call") {
      this.door = Math.min(1, this.door + dt * 0.65);
      if (
        walk(p, point(0, 29.34), this.rules.escortSpeed * dt) &&
        this.door === 1
      ) {
        this.set("exit");
      }
    } else {
      if (!this.aligned) {
        if (walk(h, point(-0.28, 30.23), dt * 2.86)) {
          this.aligned = true;
          this.history = [point(0.26, 30.17)];
          this.trailEnd = point(h.x, h.d);
        }
        return;
      }
      walk(
        h,
        point(-0.52, 41),
        dt * (dist(h, p) > 2 ? this.rules.escortSpeed * 0.78 : 2.55),
      );
      if (h.d < 40.98) this.follow(dt);
      else if (walk(p, point(0.61, 40.8), dt * this.rules.escortSpeed)) {
        this.result = "escape";
        h.yaw = 1.54;
        p.yaw = -1.54;
      }
    }
  }
  // Collision checks apply even when the controller makes a bad decision.
  private hazards() {
    for (const a of [this.hero, this.lady]) {
      const hitBlade =
        this.bladeActive &&
        Math.abs(a.d - 27) < 0.52 &&
        Math.abs(a.x - 2.42 * Math.sin(this.angle)) < this.rules.reach;
      const hitSpike =
        this.spikes > 0.32 && Math.abs(a.x + 6) < 1.6 && Math.abs(a.d - 9) < 1;
      if (hitBlade || hitSpike) {
        a.hurt = true;
        this.result = "injured";
      }
    }
  }
  tick(dt: number) {
    if (this.result) return;
    const h = this.hero,
      p = this.lady;
    h.moving = p.moving = this.guard.moving = false;
    if (
      this.rules.spikes &&
      [h, p].some((a) => Math.abs(a.x + 6) < 1.4 && Math.abs(a.d - 9) < 1.46)
    )
      this.sprung = true;
    if (this.sprung) this.spikes = Math.min(1, this.spikes + dt * 3.3);
    if (h.d >= 22.45 && !this.bladeActive) {
      this.bladeActive = true;
      this.events.push("armed");
    }
    if (this.bladeActive && !this.stopped) {
      const old = this.phase;
      this.phase += dt * this.rules.bladeRate;
      if (Math.floor(old / Math.PI) !== Math.floor(this.phase / Math.PI))
        this.events.push("sweep");
    }
    if (this.mode === "rescue") {
      if (this.cage < 0.52 && this.cage + dt * 0.39 >= 0.52)
        this.events.push("release");
      this.cage = Math.min(1, this.cage + dt * 0.39);
      if (this.cage === 1 && walk(h, nodes.cell, 2.85 * dt)) this.set("escort");
    } else if (this.node !== "cover") this.explore(dt);
    else if (
      this.mode === "hide" ||
      this.mode === "cross" ||
      this.mode === "duel" ||
      this.mode === "regroup"
    )
      this.courtyard(dt);
    else this.trap(dt);
    this.patrol(dt);
    this.hazards();
    this.idle = h.moving || p.moving ? 0 : this.idle + dt;
    if (this.idle > 13 && !this.result) this.result = "blocked";
  }
}
