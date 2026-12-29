// The finished game, playing itself. This builds the stage on the host's canvas, runs the acts
// in order, keeps the picture fluent on slower devices, and always reports back to the host.
import * as T from "three";
import { mixer } from "../audio";
import type { Delivery } from "../job";
import { acts, order } from "./acts";
import { everything } from "./acts/stock";
import type { Script } from "./clock";
import type { Gag, Play, Spot } from "./gag";
import { crewed } from "./gags";
import { Hud } from "./hud";
import { tiers } from "./lens";
import { Stage } from "./stage";

const PATIENCE = 45; // seconds to wait for anything to arrive before giving up
/** The effects desk, with somebody else's hands on it. */
function dubbed(desk: ReturnType<typeof mixer>, gags: Gag[]): typeof desk {
  const { play } = desk,
    swaps = Object.assign({}, ...gags.map((g) => g.sounds)) as NonNullable<Gag["sounds"]>;
  return Object.assign(desk, {
    play: (name: string, gain: number, at?: Spot, o?: Parameters<Play>[3]) => {
      const to = swaps[name];
      if (typeof to === "function") to(play, gain, at, o);
      else play(to ?? name, gain, at, o);
    },
  });
}
const late = (seconds: number) => new Promise<never>((_, no) => setTimeout(() => no(new Error("timed out")), seconds * 1000));

export async function show(
  heartbeat: () => void,
  finish: (result: "escape" | "error", stills?: Stage["stills"]) => void,
  closeup: boolean,
  cancelled: () => boolean,
  /** Who made it, and how far they went. Without it, the film as it was ordered. */
  delivery?: Delivery,
) {
  const canvas = document.querySelector("canvas")!,
    host = canvas.parentElement!;
  const touch = matchMedia("(pointer: coarse)").matches,
    pocket = touch && Math.min(screen.width, screen.height) < 700;
  let level = pocket ? 2 : touch ? 1 : 0;

  const veil = document.createElement("div");
  veil.className = "veil";
  veil.innerHTML = `<svg viewBox="-20 -20 40 40"><path d="M0-19 5-5 19 0 5 5 0 19-5 5-19 0-5-5z"/><circle r="3.2"/></svg><b>忍者からくり屋敷</b><span>支度中</span>`;
  host.append(veil);

  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  gl.setPixelRatio(1);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  const gags = delivery ? crewed(delivery) : [],
    sound = dubbed(mixer(), gags),
    hud = new Hud(host),
    stage = new Stage(gl, hud, sound, "/stage", pocket ? 2 : touch ? 1 : 0);
  stage.close = closeup;
  stage.gags = gags;

  let raf = 0,
    prev = 0,
    w = 0,
    h = 0,
    shape = 0,
    fitted = -1,
    stuck = 0,
    calm = 0,
    live = false,
    over = false,
    at = 0;
  const laps: number[] = [];

  function stop() {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", hidden);
    canvas.removeEventListener("webglcontextlost", lost);
    for (const e of ["pointermove", "pointerdown"]) window.removeEventListener(e, wake);
    clearTimeout(rest);
    sound.stop();
    stage.free();
    hud.free();
    veil.remove();
    reins.remove();
    gl.dispose();
    gl.forceContextLoss();
  }
  function done(result: "escape" | "error", why?: unknown) {
    if (why) console.error(why);
    finish(result, stage.stills);
  }
  const hidden = () => sound.pause(document.hidden);
  const lost = (e: Event) => {
    e.preventDefault();
    done("error", new Error("graphics context lost"));
  };
  document.addEventListener("visibilitychange", hidden);
  canvas.addEventListener("webglcontextlost", lost);

  let main: Script | undefined,
    lost_ = 0; // scenes in a row that broke off
  function* reel(from: number): Script {
    for (at = from; at < order.length; at++) {
      canvas.dataset.act = order[at];
      yield* acts[order[at]](stage);
      lost_ = 0;
    }
    done("escape");
  }
  const roll = (from: number) => stage.run((main = reel(from)));
  /** Leave this room and begin the next; from the last one, go home. */
  function onward() {
    if (at + 1 >= order.length) return done("escape");
    stage.reset();
    roll(at + 1);
  }
  const skip = () => over || !live || onward();
  // The show goes on: without whatever was happening on the side, or else from the next scene.
  stage.failed = stage.real.failed = (why, script) => {
    if (script !== main) return console.error(why);
    if (++lost_ > 1) return done("error", why);
    console.error(why);
    onward();
  };

  // Nothing here asks to be played, but nobody should be held for six minutes either.
  const reins = document.createElement("div");
  reins.className = "reins";
  reins.innerHTML = `<button type="button">次の間へ<i></i></button><button type="button">評価へ進む<i></i><i></i></button>`;
  const [next, home] = reins.querySelectorAll("button");
  next.onclick = () => void skip();
  home.onclick = () => done("escape");
  let rest = 0;
  const wake = () => {
    reins.classList.add("on");
    clearTimeout(rest);
    rest = window.setTimeout(() => reins.classList.remove("on"), 2600);
  };
  host.append(reins);
  for (const e of ["pointermove", "pointerdown"]) window.addEventListener(e, wake, { passive: true });

  function fit() {
    const cw = canvas.clientWidth || innerWidth,
      ch = canvas.clientHeight || innerHeight,
      t = tiers[level];
    const k = Math.min(window.devicePixelRatio || 1, Math.sqrt(t.pixels / (cw * ch)));
    const nw = Math.max(2, Math.round(cw * k)),
      nh = Math.max(2, Math.round(ch * k));
    if (nw === w && nh === h && fitted === level && shape === cw / ch) return;
    w = nw;
    h = nh;
    fitted = level;
    shape = cw / ch;
    gl.setSize(w, h, false);
    canvas.dataset.tier = String(level);
    stage.quality(w, h, t);
    stage.resize(cw, ch);
  }
  /** What one picture costs this device, in milliseconds. */
  function lap() {
    const c = gl.getContext(),
      dot = new Uint8Array(4),
      drawn = (n: number) => {
        for (let i = 0; i < n; i++) stage.draw();
        c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, dot); // waits until it is really there
      };
    drawn(5);
    const from = performance.now();
    drawn(6);
    return (performance.now() - from) / 6;
  }
  /** If the usual frame takes too long, ask less of the device. Hitches alone do not count. */
  function pace(ms: number) {
    calm = stage.busy ? 0 : calm + ms;
    if (calm < 1800 || ms > 250) {
      laps.length = 0;
      return;
    }
    laps.push(ms);
    if (laps.length < 75) return;
    const usual = laps.sort((a, b) => a - b)[45];
    laps.length = 0;
    if (usual > 21.5 && level < tiers.length - 1) level++;
  }
  function tick(now: number) {
    if (over) return;
    raf = requestAnimationFrame(tick);
    heartbeat();
    const ms = Math.max(0, now - prev);
    prev = now;
    if (document.hidden) return;
    try {
      fit();
      stage.advance(stage.busy ? 0 : Math.min(ms, 100) / 1000);
      if (over) return;
      stage.draw();
      stuck = stage.busy ? stuck + ms : 0;
      hud.wait(live && stage.busy);
      if (stuck > PATIENCE * 1000) throw new Error("a room never arrived");
      if (!live && !stage.busy) {
        // Still behind the veil. The busiest rooms cost half as much again as this first one.
        while (lap() > 12.5 && level < tiers.length - 1) {
          level++;
          fit();
        }
        prev = performance.now();
        live = true;
        canvas.classList.add("live");
        veil.classList.add("gone");
      }
      pace(ms);
    } catch (err) {
      done("error", err);
    }
  }

  // Downloads can be slow; the host only needs to know that we are still here.
  const beat = setInterval(heartbeat, 500);
  try {
    fit();
    stage.fetch("roof");
    for (const g of gags) for (const [kind, name] of g.figures ?? []) stage.soon(kind, name);
    await Promise.race([stage.open(), late(PATIENCE)]);
    if (!cancelled() && !over) await stage.rehearse(everything(stage));
    if (cancelled() || over) {
      stop();
      return () => {};
    }
    hud.faces(stage.portrait(stage.cast.ninja, "keen"), stage.portrait(stage.cast.princess, "calm"));
    stage.reset();
    roll(0);
    prev = performance.now();
    raf = requestAnimationFrame(tick);
  } catch (err) {
    stop();
    throw err;
  } finally {
    clearInterval(beat);
  }
  return stop;
}
