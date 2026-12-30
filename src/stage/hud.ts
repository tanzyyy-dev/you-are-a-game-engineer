// What a player would see over the picture: life, tools on wooden tags, what to press now,
// who has noticed. It steps aside for the film moments and comes back for play.
import { speed } from "../pace";
import "./hud.css";

export type Tool = "stone" | "smoke" | "kunai" | "hook" | "scroll";
export type Who = "ninja" | "princess" | "guard" | "oni" | "far" | "rush" | "mom" | "ad" | "nature" | "press";
const speakers: Record<Who, [name: string, colour: string]> = {
  ninja: ["忍", "#a9c6ff"],
  princess: ["姫", "#ffb3c1"],
  guard: ["見張り", "#e4d3a6"],
  oni: ["鬼面", "#ff8a6b"],
  far: ["追手", "#e4d3a6"],
  // Nobody the script knows about.
  rush: ["録音担当", "#b9c0c9"],
  mom: ["母", "#ffd9a8"],
  ad: ["提供", "#ffe98a"],
  nature: ["解説", "#bfe3b4"],
  press: ["記者", "#cfd8e6"],
};
const tools: Record<Tool, [label: string, count: number, art: string]> = {
  stone: ["小石", 3, `<path d="M9 30 15 17 27 11l10 6 3 13-7 9-15 1z" fill="#8b8f98"/><path d="m15 17 12-6 10 6-9 6z" fill="#c6cad0"/><path d="m28 23 9-6 3 13-7 9z" fill="#5d616b"/>`],
  smoke: ["煙玉", 1, `<circle cx="23" cy="28" r="13" fill="#2b2430"/><path d="M14 24a10 10 0 0 1 9-7" stroke="#8d7f9b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M23 15c0-6 5-8 10-7" stroke="#c9a15f" stroke-width="3" fill="none"/><path d="m36 3 1 4 4-1-3 3 3 3-4-1-1 4-2-4-4 1 3-3-3-3 4 1z" fill="#ff7a2f"/><path d="M12 30h22" stroke="#a83a26" stroke-width="3"/>`],
  kunai: ["苦無", 2, `<path d="M24 3 31 21 24 29 17 21z" fill="#4a5060"/><path d="M24 3 31 21 24 29z" fill="#8d95a8"/><path d="M22 28h4v10h-4z" fill="#a83a26"/><circle cx="24" cy="41" r="4.2" fill="none" stroke="#4a5060" stroke-width="3"/>`],
  hook: ["鉤縄", 1, `<path d="M24 24v15a5 5 0 0 1-10 0" stroke="#b98a4a" stroke-width="3.4" fill="none"/><path d="M24 26V9M24 22c-9 0-13-5-12-13M24 22c9 0 13-5 12-13" stroke="#4a5060" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m8 12 4-7 4 7zM32 12l4-7 4 7zM20.500 10 24 3l3.500 7z" fill="#4a5060"/>`],
  // Not something he mentions until there is nothing else left.
  scroll: ["巻物", 1, `<path d="M11 14h26v20H11z" fill="#efe0b8"/><path d="M15 19h18M15 24h18M15 29h12" stroke="#5a3d2a" stroke-width="2" stroke-linecap="round"/><path d="M6 11h36v6H6zM6 31h36v6H6z" fill="#2f7a5b"/><path d="M6 11h36v2H6zM6 31h36v2H6z" fill="#6fc79f"/><path d="M3 10h4v8H3zM41 10h4v8h-4zM3 30h4v8H3zM41 30h4v8h-4z" fill="#c9983f"/>`],
};
const jewel = `<svg viewBox="0 0 30 30"><path d="M15 3a11 11 0 1 0 9 17c-6 2-9-1-8-5 1-3 5-3 7-1 1-6-3-11-8-11z" fill="#1f8a64"/><path d="M14 6a8 8 0 0 0-8 8" stroke="#b9ffe0" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle cx="16" cy="9.500" r="2" fill="#0d3b2b"/></svg>`;
const petal = `<svg viewBox="0 0 30 30"><path d="M15 27C5 21 4 11 11 4l4 4 4-4c7 7 6 17-4 23z" fill="#ff8fa8"/><path d="M15 25V13" stroke="#c94a68" stroke-width="1.600"/></svg>`;
const digits = "一二三四五六七八九十";

export class Hud {
  el = document.createElement("div");
  private q = <E extends Element = HTMLElement>(s: string) => this.el.querySelector<E>(s)!;
  private left: Record<Tool, number> = { stone: 3, smoke: 1, kunai: 2, hook: 1, scroll: 1 };
  private timers = new Set<number>();
  private senseTo = 0;
  private senseAt = 0;
  /** Other words in the place of these. */
  words: Record<string, string> = {};
  put = (text: string) => this.words[text] ?? text;
  private panels = new Set<HTMLElement>();
  /** Something nobody ordered, over everything else on the glass. It goes when the scene does. */
  panel(name: string, html = "") {
    const e = document.createElement("div");
    e.className = "panel " + name;
    e.innerHTML = html;
    this.el.append(e);
    this.panels.add(e);
    return Object.assign(e, { gone: () => (this.panels.delete(e), e.remove()) });
  }
  constructor(host: HTMLElement) {
    this.el.className = "hud film";
    this.el.innerHTML = `
      <div class="bar a"></div><div class="bar b"></div>
      <div class="top"><div class="face"></div><div class="pips hero">${jewel.repeat(5)}</div><div class="pips lady"><div class="face small"></div>${petal.repeat(3)}</div></div>
      <div class="goal" hidden></div><div class="auto">自動演舞</div>
      <div class="sense"><svg viewBox="0 0 110 44"><path class="w"/><circle class="i" cx="55" cy="22" r="11"/><circle class="p" cx="55" cy="22" r="4.500"/><path class="l" fill="none" stroke-width="5" stroke-linecap="round"/><path class="m" fill="none" stroke-width="3" stroke-linecap="round"/></svg>気配</div>
      <div class="tools">${(Object.keys(tools) as Tool[]).map((k) => `<div class="tag${k === "scroll" ? " secret" : ""}" data-t="${k}"><svg viewBox="0 0 48 48">${tools[k][2]}</svg><b>${tools[k][0]}</b><u>${tools[k][1]}</u></div>`).join("")}</div>
      <div class="ask"><span class="key"><i></i><b></b></span><span class="what"></span></div>
      <div class="praise"></div><div class="place"><b></b><br><span></span></div>
      <div class="boss"><b></b><i></i></div><div class="shout"></div>
      <div class="title"><b></b><span></span></div><div class="clear"><b></b><i></i><span></span></div>
      <div class="doors"><div></div><div></div><div></div><div></div></div>
      <div class="wait"><svg viewBox="-20 -20 40 40"><path d="M0-19 5-5 19 0 5 5 0 19-5 5-19 0-5-5z"/><circle r="3.200"/></svg></div>
      <div class="talk" aria-live="polite"><em></em><span></span></div>`;
    host.append(this.el);
    this.drawEye(0);
  }
  private later(f: () => void, ms: number) {
    const t = window.setTimeout(() => {
      this.timers.delete(t);
      f();
    }, ms / speed());
    this.timers.add(t);
  }
  /** Restart a one-shot animation class. */
  private flick(e: HTMLElement, c: string, ms?: number) {
    e.classList.remove(c);
    void e.offsetWidth;
    e.classList.add(c);
    if (ms) this.later(() => e.classList.remove(c), ms);
  }
  faces(hero: string, lady: string) {
    this.q(".face").style.backgroundImage = `url(${hero})`;
    this.q(".face.small").style.backgroundImage = `url(${lady})`;
  }
  /** As it was before the first word. */
  reset() {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.film(true);
    this.cut(false);
    this.doors(false);
    this.goal("");
    this.tool(null);
    this.unask();
    this.sense(null);
    this.boss(null);
    this.say(null);
    this.shout(null);
    this.clear(null);
    for (const e of this.panels) e.remove();
    this.panels.clear();
    for (const c of [".praise", ".place", ".title"]) this.q(c).classList.remove("on");
  }
  /** Still fetching: say so only if it takes a while. */
  wait(on: boolean) {
    this.q(".wait").classList.toggle("on", on);
  }
  /** Film moments hide the play interface and letterbox the picture. */
  film(on: boolean) {
    this.el.classList.toggle("film", on);
  }
  /** Clear the screen for a face. */
  cut(on: boolean) {
    this.el.classList.toggle("cut", on);
  }
  goal(text: string) {
    const g = this.q(".goal");
    g.hidden = !text;
    g.textContent = this.put(text);
    this.flick(g, "new");
  }
  place(n: number, name: string) {
    const p = this.q(".place");
    p.querySelector("b")!.textContent = this.put(name);
    p.querySelector("span")!.textContent = n ? `${digits[n - 1]}ノ間` : "";
    this.flick(p, "on", 4300);
  }
  /** The name of the game, brushed on. */
  title(name: string, sub = "") {
    const t = this.q(".title");
    t.querySelector("b")!.innerHTML = [...this.put(name)].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("");
    t.querySelector("span")!.textContent = this.put(sub);
    this.flick(t, "on", 3600);
  }
  /** Mission accomplished. */
  clear(name: string | null, sub = "") {
    const t = this.q(".clear");
    t.classList.toggle("on", !!name);
    if (!name) return;
    t.querySelector("b")!.innerHTML = [...this.put(name)].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("");
    t.querySelector("span")!.textContent = this.put(sub);
  }
  /** Painted doors slide across the picture between rooms. */
  doors(shut: boolean) {
    this.el.classList.toggle("shut", shut);
  }
  life(who: "hero" | "lady", n: number) {
    const l = this.q(`.pips.${who}`);
    l.querySelectorAll("svg").forEach((c, i) => c.classList.toggle("gone", i >= n));
    this.flick(this.q(".top"), "hit", 500);
  }
  tool(t: Tool | null) {
    if (t) this.q(`.tag[data-t=${t}]`).classList.remove("secret");
    this.el.querySelectorAll<HTMLElement>(".tag").forEach((e) => e.classList.toggle("on", e.dataset.t === t));
  }
  use(t: Tool) {
    const e = this.q(`.tag[data-t=${t}]`);
    this.left[t] = Math.max(0, this.left[t] - 1);
    e.querySelector("u")!.textContent = String(this.left[t]);
    this.flick(e, "used", 460);
    this.later(() => {
      e.classList.remove("on");
      e.classList.toggle("none", !this.left[t]);
    }, 520);
  }
  /** Show a prompt. time > 0 closes a ring on it; the script calls press() on the beat. */
  ask(key: string, what: string, time = 0, red = false) {
    const a = this.q(".ask");
    a.className = "ask";
    void a.offsetWidth;
    a.style.setProperty("--time", `${time}s`);
    a.querySelector("b")!.textContent = this.put(key);
    a.querySelector(".what")!.textContent = this.put(what);
    a.classList.add("on");
    if (!time) a.classList.add("hold");
    if (red) a.classList.add("red");
  }
  /** The prompt is answered. at: where the word of praise goes, in per cent, when the middle holds a face. */
  press(praise = "", at?: [x: number, y: number]) {
    const a = this.q(".ask");
    a.classList.remove("hold");
    a.classList.add("done");
    this.later(() => a.classList.remove("on"), 340);
    if (praise) {
      const p = this.q(".praise");
      p.textContent = this.put(praise);
      p.style.left = at ? `${at[0]}%` : "";
      p.style.top = at ? `${at[1]}%` : "";
      this.flick(p, "on", 960);
    }
  }
  unask() {
    this.q(".ask").classList.remove("on");
  }
  sense(level: number | null) {
    this.q(".sense").classList.toggle("on", level !== null);
    this.senseTo = level ?? 0;
  }
  private drawEye(k: number) {
    const open = 2 + k * 17;
    const col = k < 0.45 ? "#f7ecd2" : k < 0.75 ? "#ffc35a" : "#ff4326";
    const lid = `M10 24Q55 ${24 - open * 2} 100 24`,
      low = `M10 24Q55 ${24 + open * 1.1} 100 24`;
    const s = this.q<SVGElement>(".sense svg");
    s.querySelector(".w")!.setAttribute("d", `${lid}Q55 ${24 + open * 1.1} 10 24`);
    s.querySelector(".w")!.setAttribute("fill", "#0b0710aa");
    s.querySelector(".l")!.setAttribute("d", lid);
    s.querySelector(".l")!.setAttribute("stroke", col);
    s.querySelector(".m")!.setAttribute("d", low);
    s.querySelector(".m")!.setAttribute("stroke", col);
    const r = Math.min(11, open * 0.72);
    const i = s.querySelector(".i")!,
      p = s.querySelector(".p")!;
    i.setAttribute("r", String(k < 0.1 ? 0 : r));
    i.setAttribute("fill", col);
    p.setAttribute("r", String(k < 0.1 ? 0 : r * 0.4));
    p.setAttribute("fill", "#120d14");
    this.q(".sense").classList.toggle("hot", k > 0.8);
  }
  boss(name: string | null) {
    const b = this.q(".boss");
    if (name) b.querySelector("b")!.textContent = this.put(name);
    b.classList.remove("beaten");
    b.classList.toggle("on", !!name);
    this.el.classList.toggle("boss-on", !!name);
  }
  /** All of it, in one go. */
  beaten() {
    this.q(".boss").classList.add("beaten");
  }
  say(who: Who | null, text = "") {
    const t = this.q(".talk");
    t.classList.toggle("on", !!who);
    if (!who) return;
    const [n, c] = speakers[who];
    const e = t.querySelector("em")!;
    e.textContent = this.put(n);
    e.style.color = c;
    t.querySelector("span")!.textContent = text;
  }
  shout(text: string | null, side: "left" | "right" = "right") {
    const s = this.q(".shout");
    if (!text) {
      s.classList.remove("on");
      return;
    }
    s.textContent = this.put(text);
    s.style.left = side === "left" ? "8%" : "auto";
    s.style.right = side === "right" ? "8%" : "auto";
    s.style.setProperty("--from", side === "right" ? "40%" : "-40%");
    this.flick(s, "on");
  }
  update(dt: number) {
    const d = this.senseTo - this.senseAt;
    if (Math.abs(d) > 0.004) {
      this.senseAt += d * (1 - Math.exp(-7 * dt));
      this.drawEye(this.senseAt);
    }
  }
  free() {
    for (const t of this.timers) clearTimeout(t);
    this.el.remove();
  }
}
