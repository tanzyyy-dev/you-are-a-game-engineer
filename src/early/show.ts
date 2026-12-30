import * as T from "three";
import { mansion, ground, type Lamp } from "./mansion";
import { weave, release } from "./surface";
import { Performer } from "./cast";
import { Effects } from "./fx";
import { Lens, tiers } from "./post";
import { frame, moods, moodAt, type Mood, type Shot } from "./director";
import { hero, lady, sentry, INTRO, ROOF, BAR, type Film } from "./acting";
import { World, premiere, nodes, links, labels, type Outcome, type Point } from "./world";
import { mixer, type Cue, type Line, type Tread } from "../audio";
import { hasten, speed } from "../pace";
import { quit } from "../stage/load";

const mix = T.MathUtils.lerp;
const ramp = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
const TITLE = 7 * BAR; // the final chord
const words: Record<Line, string> = {
  come: "忍「姫。お迎えに上がりました。」",
  who: "番兵「何奴！」",
  behind: "忍「私の後ろへ！」",
  unhurt: "忍「お怪我は、ありませんか。」",
  fine: "姫「はい。あなたが、いてくださるから。」",
  thanks: "姫「ありがとう。迎えに来てくれて。」",
  moon: "姫「月が、こんなに近い。」",
  home: "忍「帰りましょう。」",
};
const drawer = (canvas: HTMLCanvasElement) =>
  new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });

export async function show(
  heartbeat: () => void,
  finish: (ok: Outcome | "error") => void,
  closeup: boolean,
  cancelled: () => boolean,
) {
  const canvas = document.querySelector("canvas")!;
  const sub = document.querySelector("#sub")!,
    end = document.querySelector<HTMLElement>("#end")!,
    card = document.querySelector<HTMLElement>("#card")!;
  const touch = matchMedia("(pointer: coarse)").matches;
  let level = touch ? 1 : 0;
  await weave(touch ? 256 : 512);
  heartbeat();
  if (cancelled()) return () => {};

  const gl = drawer(canvas);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.12, 170);
  scene.fog = new T.Fog(0, 5, 40);
  const fog = scene.fog as T.Fog;
  const key = new T.DirectionalLight(),
    rim = new T.DirectionalLight(),
    fill = new T.DirectionalLight(0xffe6d6),
    air = new T.HemisphereLight();
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 26 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 3;
  scene.add(key, key.target, rim, rim.target, fill, fill.target, air);
  // Lamps near the action are real lights; the rest glow through bloom.
  const pool = Array.from({ length: touch ? 3 : 5 }, () => {
    const light = new T.PointLight(0, 0, 7, 1.8);
    scene.add(light);
    return { light, lamp: undefined as Lamp | undefined, gain: 0 };
  });
  const torch = new T.PointLight(0xff9a45, 0, 5.5, 1.7),
    flare = new T.PointLight(0xffc890, 0, 7, 1.6);
  scene.add(torch, flare);
  const stage = mansion(scene);
  heartbeat();
  const cast = {
    hero: new Performer(scene, "shinobi"),
    lady: new Performer(scene, "princess"),
    guard: new Performer(scene, "sentry"),
  };
  const fx = new Effects(scene);
  const lens = new Lens(gl);
  let sheen: T.WebGLRenderTarget;
  {
    // Small reflection environment: night above, lamps at the sides.
    const env = new T.Scene();
    env.background = new T.Color(0x141a34);
    for (const [x, y, z, r, c, p] of [[4, 2, 3, 1, 0xff9a50, 9], [-4, 1, -3, 1, 0xff8a40, 7], [0, 5, -5, 1.4, 0xbcd0ff, 7], [0, -5, 0, 3, 0x2a1810, 1]]) {
      const b = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p) }));
      b.position.set(x, y, z);
      env.add(b);
    }
    const pm = new T.PMREMGenerator(gl);
    scene.environment = (sheen = pm.fromScene(env, 0.03)).texture;
    scene.environmentIntensity = 0.5;
    pm.dispose();
    env.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }

  const w = new World(premiere);
  const view = Object.create(w) as World;
  const sound = mixer();
  const hud = document.createElement("div");
  hud.id = "mission";
  hud.className = "off";
  hud.innerHTML = "<b></b>";
  const chart = document.createElement("canvas");
  chart.width = 172;
  chart.height = 162;
  hud.append(chart);
  canvas.after(hud);
  const pen = chart.getContext("2d")!;

  const film: Film = { w: view, age: 0, outro: 0, intro: 0, clock: 0, still: 0 };
  let previous = "",
    acc = 0,
    prev = 0,
    raf = 0,
    width = 0,
    height = 0,
    pixels = 800,
    shake = 0,
    flash = 0,
    spark = 0,
    shotId = "",
    line = "",
    lineLeft = 0,
    fallen = 0,
    slow = 0,
    samples = 0,
    sum = 0,
    settle = 0,
    muffled = 0,
    echo = -1;
  const tempo: { left: number; rate: number }[] = [];
  const said = new Set<string>();
  const eye = new T.Vector3(),
    look = new T.Vector3(),
    focus = new T.Vector3(),
    tmp = new T.Vector3(),
    wind = new T.Vector3();
  const mood = { ...moods.roof };
  const tint = {
    key: new T.Color(mood.key), rim: new T.Color(mood.rim), sky: new T.Color(mood.sky), earth: new T.Color(mood.earth),
    fog: new T.Color(mood.fog), shadow: new T.Color(mood.shadow), gain: new T.Color(mood.gain), dust: new T.Color(mood.dust),
  };
  const from = new T.Vector3(...mood.from);

  function say(l: Line) {
    if (said.has(l)) return;
    said.add(l);
    lineLeft = sound.say(l) + 0.45;
    line = words[l];
  }
  const jolt = (v: number) => (shake = Math.max(shake, v));
  const stretch = (...steps: [number, number][]) => {
    tempo.length = 0;
    for (const [left, rate] of steps) tempo.push({ left, rate });
  };
  const at = (p: Point, y = 1) => ({ x: p.x, y: y + ground(p.d), z: -p.d });
  const tread = (x: number, z: number): Tread =>
    z < -33.4 ? "bridge" : z < -15 && z > -21 ? "gravel" : z < -3 && z > -15 && x > 3 ? "mat" : "wood";
  for (const [who, gain] of [["hero", 0.3], ["lady", 0.36], ["guard", 0.95]] as const)
    cast[who].onStep = (x, z, speed) => {
      if (film.intro < INTRO || (who === "guard" && Math.abs(w.hero.d - 18) > 6)) return;
      const kind = tread(x, z);
      sound.play(kind, gain * (0.7 + Math.min(0.5, speed * 0.1)) * (kind === "mat" ? 0.8 : 1), { x, y: 0, z }, { rate: who === "guard" ? 0.86 : who === "lady" ? 1.1 : 1, vary: 0.08 });
      if (who === "guard") sound.play("armor", 0.34, { x, y: 1, z }, { vary: 0.1 });
      if (who === "lady" && Math.random() < 0.3) sound.play("silk", 0.4, { x, y: 1, z });
      if (kind === "gravel" || speed > 3.4) fx.dust(x, ground(-z), z, 2, kind === "gravel" ? 0.1 : 0.07, kind === "gravel" ? 0x8d95b4 : 0x7a6658, 0.3);
    };

  function map() {
    const x = (n: number) => 86 + n * 10,
      y = (d: number) => 153 - d * 9;
    pen.clearRect(0, 0, 172, 162);
    pen.lineCap = "round";
    pen.lineWidth = 7;
    for (const [a, b] of links) {
      pen.strokeStyle = w.visited.has(a) && w.visited.has(b) ? "#e8c98a" : "#ffffff30";
      pen.beginPath();
      pen.moveTo(x(nodes[a].x), y(nodes[a].d));
      pen.lineTo(x(nodes[b].x), y(nodes[b].d));
      pen.stroke();
    }
    pen.lineWidth = 5;
    pen.strokeStyle = "#e5432c";
    for (const n of w.blocked) {
      const px = x(nodes[n].x),
        py = y(9);
      pen.beginPath();
      pen.moveTo(px - 7, py - 6);
      pen.lineTo(px + 7, py + 6);
      pen.moveTo(px + 7, py - 6);
      pen.lineTo(px - 7, py + 6);
      pen.stroke();
    }
    for (const a of [w.lady, w.hero]) {
      pen.fillStyle = a === w.hero ? "#9cc4ff" : "#ff7d74";
      pen.beginPath();
      pen.arc(x(a.x), y(a.d), 7, 0, 7);
      pen.fill();
    }
  }

  function signals() {
    const h = w.hero,
      g = w.guard;
    for (const ev of w.events.splice(0)) {
      switch (ev) {
        case "release":
          sound.play("grille", 0.85, { x: 0.5, y: 1.5, z: 0 });
          sound.cue("hope", { now: true, out: 2.2, in: 1.2 });
          fx.dust(0.3, 0, 0, 6, 0.16, 0x857a72);
          break;
        case "inspect":
          sound.play("gears", 0.28, at(h));
          break;
        case "retreat":
          sound.play("spears", 1, { x: -6, y: 1, z: -9 }, { wet: 0.7 });
          fx.shards(-6, 0.05, -9);
          fx.dust(-6, 0, -9, 10, 0.22);
          jolt(0.9);
          stretch([0.05, 0.05], [0.8, 0.34]);
          break;
        case "unlock":
          sound.play("panel", 0.8, { x: 6, y: 1.2, z: -9 });
          break;
        case "noise":
          sound.play("gravel", 1.1, at(w.lady, 0), { rate: 0.92 });
          break;
        case "alarm":
          sound.level(1, 0.05);
          sound.cue("duel", { now: true, out: 0.18 });
          say("who");
          jolt(0.25);
          break;
        case "duel":
          sound.play("draw", 0.7, at(h, 1.3));
          break;
        case "thrust":
          sound.play("whoosh", 0.8, at(g, 1.2));
          break;
        case "parry":
          cast.hero.point("tip", tmp).lerp(cast.guard.point("tip"), 0.35);
          tmp.set((h.x + g.x) / 2, 1.24, -(h.d + g.d) / 2);
          fx.clash(tmp);
          flare.position.copy(tmp);
          spark = 1;
          sound.play("clash", 1, tmp, { rate: 1, wet: 0.7 });
          jolt(0.75);
          flash = 0.1;
          stretch([0.09, 0.02], [0.36, 0.45]);
          break;
        case "cut":
          sound.play("sweep", 1, at(g, 1.2));
          stretch([0.42, 0.55]);
          break;
        case "fight":
          tmp.set(mix(h.x, g.x, 0.72), 1.05, -mix(h.d, g.d, 0.72));
          fx.clash(tmp, 26);
          flare.position.copy(tmp);
          spark = 1;
          sound.play("whoosh", 0.9, tmp, { rate: 1.1 });
          sound.play("clash", 0.8, tmp, { rate: 0.7, wet: 0.8 });
          sound.cue(undefined, { now: true, out: 1.6 });
          jolt(1);
          flash = 0.14;
          stretch([0.13, 0.015], [1.35, 0.24]);
          fallen = 0.001;
          break;
        case "armed":
          sound.play("gears", 0.7, { x: 0, y: 3.4, z: -27 });
          break;
        case "sweep":
          sound.play("pendulum", h.d > 25 ? 0.75 : 0.4, { x: 0, y: 1.2, z: -27 }, { rate: 0.92 });
          break;
        case "dash":
          sound.play("whoosh", 0.7, at(h));
          fx.dust(h.x, 0, -h.d, 8, 0.14);
          break;
        case "call":
          sound.play("gears", 0.9, { x: 1.6, y: 1, z: -30.7 }, { rate: 0.85 });
          sound.play("clash", 0.4, { x: 1.6, y: 1, z: -30.7 }, { rate: 0.6 });
          sound.play("gate", 1, { x: 0, y: 1.5, z: -33 }, { wet: 0.6 });
          sound.cue("escape", { now: true, out: 0.8, in: 0.5 });
          jolt(0.4);
          break;
      }
    }
    if (w.mode !== previous) {
      film.age = 0;
      previous = w.mode;
    }
  }
  /** Score, ambience and scheduled dialogue follow the state of the scene. */
  function conduct() {
    const { age, intro, outro: o } = film;
    const h = w.hero;
    if (w.result) {
      if (w.result === "escape") {
        sound.cue("ending", { now: true, out: 1.6 });
        sound.level(1);
        if (o > 3.5) say("thanks");
        if (o > 15.2) say("moon");
        if (o > 19.3) say("home");
      } else sound.cue("loss", { now: true, out: 0.4 });
    } else if (intro < INTRO) {
      sound.level(0.85);
      if (intro > 0.15) sound.cue("prologue", { now: true, out: 0.2 });
      if (intro > 8.32 && !said.has("land")) {
        said.add("land");
        sound.play("wood", 0.7, at(h, 0), { rate: 0.8 });
        sound.play("silk", 0.7, at(h));
        fx.dust(h.x, 0, -h.d, 7, 0.12);
        jolt(0.12);
      }
    } else {
      if (w.mode === "rescue" && age > 0.1) say("come");
      if (w.mode === "inspect") sound.cue("explore", { out: 2.5, in: 1.2 });
      if (w.mode === "regroup" && age > 0.3) sound.cue("hope", { now: true, in: 1.4 });
      if (w.mode === "cross" && h.d > 22.4) sound.cue("blade", { out: 2.2 });
      if (w.duel > 0.9) say("behind");
      if (w.mode === "regroup") {
        if (age > 1) say("unhurt");
        if (age > 3.05) say("fine");
      }
      const tight =
        w.mode === "retreat" ? 1 : w.mode === "scout" ? (h.x < -3 ? 0.75 : 0.35) : w.mode === "hide" ? 0.6 : w.mode === "cross" ? 1 : w.mode === "unlock" ? 0.3 : 0.15;
      sound.tension(tight);
      // Hold the score back so that danger and release have somewhere to go.
      sound.level({ inspect: 0.72, scout: 0.68, retreat: 0.95, search: 0.72, unlock: 0.64, hide: 0.34, cross: h.d > 21 ? 0.8 : 0.42, regroup: 0.8, watch: 0.85 }[w.mode as string] ?? (sound.track === "explore" ? 0.74 : 1), w.mode === "retreat" ? 0.08 : 0.9);
    }
    const z = -camera.position.z;
    const open = intro < ROOF || (z > 14.9 && z < 21.4) || z > 33;
    sound.bed("hall", open ? 0.02 : 0.42);
    sound.bed("night", intro < ROOF ? 0.6 : open && z < 30 ? 0.6 : z > 9 && z < 24 ? 0.24 : 0.05);
    sound.bed("river", z > 33 ? 0.75 : intro < ROOF ? 0.25 : w.door * 0.4);
    sound.bed("flame", !open && z > 21 && z < 33 ? 0.6 : !open ? 0.14 : 0.03);
    if (Math.abs(mood.room - echo) > 0.02) sound.space((echo = mood.room));
    const thick = tempo.length && tempo[0].rate < 0.6 ? 1 : slow < 0.6 ? 0.8 : 0;
    if (thick !== muffled) sound.haze((muffled = thick));
  }

  function animate(dt: number, real: number) {
    const { clock, intro, outro } = film;
    const out = w.result === "escape";
    // A breeze outdoors, a draught inside; it rises with the finale.
    const open = intro < ROOF || -camera.position.z > 33;
    wind.set(open ? 1.9 : 0.35, 0.25, open ? 1.4 : 0.5);
    if (out) wind.multiplyScalar(1 + 0.6 * ramp(12, 16, outro));
    const heads = {
      hero: cast.hero.point("head", new T.Vector3()),
      lady: cast.lady.point("head", new T.Vector3()),
      guard: cast.guard.point("head", new T.Vector3()),
    };
    const parts = {
      hero: hero(film, heads),
      lady: lady(film, heads),
      guard: sentry(film, heads),
    };
    parts.guard.on = intro >= INTRO && w.hero.d > 9.5 && w.hero.d < 25;
    parts.lady.on = intro >= ROOF - 0.1;
    if (lineLeft > 0) {
      const speaker = line[0] === "忍" ? parts.hero : line[0] === "姫" ? parts.lady : parts.guard;
      speaker.act.talk = lineLeft > 0.45;
    }
    for (const who of ["hero", "lady", "guard"] as const) {
      const p = cast[who],
        q = parts[who];
      p.show(q.on);
      if (q.on) p.update(dt, clock, q, q.act, wind);
      else p.reset();
    }
    stage.cage.position.y = 3.6 * ramp(0.52, 1, view.cage);
    stage.grate.visible = !w.rules.gateOpen;
    stage.panel.rotation.y = (-view.wall * Math.PI) / 2.05;
    stage.spikes.position.y = 2.15 * Math.min(1, view.spikes * 1.35);
    const swing = view.angle;
    stage.blade.rotation.z = swing;
    stage.wheel.rotation.z = view.phase * 0.61;
    for (const { g, ratio } of stage.idlers) g.rotation.z = view.phase * 0.61 * ratio;
    stage.lever.rotation.x = w.stopped ? Math.min(1.1, film.age * 5) * (w.mode === "call" ? 1 : 1) : -0.35;
    if (w.stopped && w.mode !== "call") stage.lever.rotation.x = 1.1;
    const open2 = T.MathUtils.smootherstep(view.door, 0, 1);
    stage.doors.forEach((d, i) => (d.rotation.y = (i ? -1 : 1) * open2 * 1.72));
    const g = parts.guard;
    stage.sight.visible = g.on && !w.alerted && w.stunned <= 0;
    const u = (stage.sight.material as T.ShaderMaterial).uniforms;
    stage.sight.position.set(cast.guard.root.position.x, 0.03, cast.guard.root.position.z);
    stage.sight.rotation.z = cast.guard.yaw;
    u.power.value = 1 - 0.5 * ramp(0, 0.3, w.suspicion);
    torch.intensity = g.on ? 4.6 + Math.sin(clock * 9) * 0.6 + Math.sin(clock * 23) * 0.4 : 0;
    if (g.on && cast.guard.lantern) cast.guard.lantern.getWorldPosition(torch.position).add(tmp.set(0, -0.05, 0.12));
    // The guard meets the ground a beat after the blow.
    if (fallen > 0) {
      fallen += dt;
      if (fallen > 0.62) {
        fallen = 0;
        const b = cast.guard.root.position;
        sound.play("fall", 1, { x: b.x, y: 0.2, z: b.z });
        for (let i = 0; i < 5; i++) fx.dust(b.x + (Math.random() - 0.5), 0, b.z + (Math.random() - 0.5), 3, 0.2, 0x8d95b4, 0.8);
        jolt(0.4);
      }
    }
    spark = Math.max(0, spark - real * 4);
    flare.intensity = 60 * spark * spark;
    // Blade trails.
    const fast = (w.duel > 0.4 && w.duel < 0.95) || w.stunned > 8.55;
    const swordA = cast.hero.weapon.localToWorld(new T.Vector3(0, 0.12, 0)),
      swordB = cast.hero.point("tip", new T.Vector3());
    fx.sword.update(clock, swordA, swordB, fast && cast.hero.weapon.visible);
    const spearB = cast.guard.point("tip", new T.Vector3()),
      spearA = cast.guard.weapon.localToWorld(new T.Vector3(0, 0.98, 0));
    fx.spear.update(clock, spearA, spearB, (w.duel > 0.4 && w.duel < 0.62) || (w.duel > 1.36 && w.duel < 1.86));
    const near = Math.abs(w.hero.d - 27) < 4 && !w.stopped;
    fx.pendulum.power = 0.55;
    fx.pendulum.update(clock, stage.blade.localToWorld(new T.Vector3(0, -1.9, 0)), stage.blade.localToWorld(new T.Vector3(0, -2.58, 0)), near && w.bladeActive);
    // Sky, water and the lanterns they finally notice.
    stage.sky.uniforms.time.value = stage.river.uniforms.time.value = clock;
    const reveal = out ? ramp(12.6, 23.4, outro) * 1.02 : 0;
    stage.sky.uniforms.clear.value = out ? ramp(11, 21, outro) : intro < ROOF ? 0.2 : 0;
    stage.river.uniforms.warm.value = reveal;
    if (camera.position.z < -26 || intro < ROOF || view.door > 0) stage.flow(clock, reveal, camera);
    stage.cellBeam.uniforms.time.value = stage.gateBeam.uniforms.time.value = clock;
    stage.gateBeam.uniforms.power.value = 0.26 * open2 * (1 - ramp(30, 34, w.hero.d));
    stage.cellBeam.uniforms.power.value = w.hero.d < 5 ? 0.24 : 0;
  }

  const span = new T.Vector2();
  function compose(real: number) {
    const s: Shot = frame(film, closeup);
    const cut = s.id !== shotId;
    shotId = s.id;
    const [x, y, d] = s.eye;
    const k = cut || !s.follow ? 1 : 1 - Math.exp(-real * s.follow);
    eye.lerp(tmp.set(x, y, -d), k);
    look.lerp(tmp.set(s.look[0], s.look[1], -s.look[2]), k);
    const f = s.focus ?? s.look;
    focus.lerp(tmp.set(f[0], f[1], -f[2]), cut ? 1 : 1 - Math.exp(-real * 6));
    if (cut) shake *= 0.4;
    // Operator breath, plus impacts that decay.
    shake = Math.max(0, shake - real * (1.1 + shake * 2.6));
    const t = film.clock,
      hand = 0.006 * (s.sway ?? 0.8),
      j = shake * shake * 0.075;
    camera.position.set(
      eye.x + Math.sin(t * 0.9) * hand + Math.sin(t * 61) * j,
      eye.y + Math.sin(t * 1.27 + 1) * hand * 0.8 + Math.sin(t * 73 + 2) * j,
      eye.z + Math.sin(t * 0.7 + 2) * hand,
    );
    camera.lookAt(look);
    camera.rotateZ((s.roll ?? 0) + Math.sin(t * 47) * j * 0.4);
    // Narrow screens keep the horizontal framing by opening the lens.
    const wide = Math.min(1.85, Math.max(1, 1.25 / camera.aspect));
    camera.fov = Math.min(88, (Math.atan(Math.tan((s.fov * Math.PI) / 360) * wide) * 360) / Math.PI);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lens.focus = camera.position.distanceTo(focus);
    lens.aperture += ((s.blur ?? 0.4) - lens.aperture) * (cut ? 1 : 1 - Math.exp(-real * 5));
    // Remove a wall only when it stands between the lens and its subject.
    const from2 = { x: camera.position.x, d: -camera.position.z },
      subjects: Point[] = [{ x: focus.x, d: -focus.z }];
    if (film.intro >= INTRO) subjects.push({ x: cast.hero.root.position.x, d: -cast.hero.root.position.z });
    for (const wall of stage.walls) {
      wall.g.visible =
        film.intro < ROOF ||
        !subjects.some((a) => {
          const u = wall.side ? (wall.x - from2.x) / (a.x - from2.x) : (wall.d - from2.d) / (a.d - from2.d);
          if (!(u > 0 && u < 0.97)) return false;
          const off = Math.abs(wall.side ? from2.d + u * (a.d - from2.d) - wall.d : from2.x + u * (a.x - from2.x) - wall.x);
          return off < 3 && !(wall.gap && off < 1.3);
        });
    }
    // Mood follows the subject: snaps on a cut, breathes otherwise.
    const target: Mood = moods[moodAt(film, focus.x, -focus.z)];
    const m = cut ? 1 : 1 - Math.exp(-real * 1.8);
    for (const n of ["power", "rimPower", "fill", "near", "far", "exposure", "saturation", "room"] as const) mood[n] = mix(mood[n], target[n], m);
    for (const n of Object.keys(tint) as (keyof typeof tint)[]) tint[n].lerp(new T.Color(target[n]), m);
    from.lerp(tmp.set(...target.from), m);
    key.color.copy(tint.key);
    key.intensity = mood.power;
    air.color.copy(tint.sky);
    air.groundColor.copy(tint.earth);
    air.intensity = mood.fill * 1.5;
    fog.color.copy(tint.fog);
    fog.near = mood.near;
    fog.far = mood.far;
    stage.river.uniforms.fogColor.value.copy(tint.fog);
    // Shadow frustum moves in whole texels, so edges do not crawl.
    const size = 13 / key.shadow.mapSize.x;
    const dir = tmp.copy(from).normalize(),
      a = new T.Vector3(0, 1, 0).cross(dir).normalize(),
      b = new T.Vector3().crossVectors(dir, a);
    span.set(Math.round(focus.dot(a) / size) * size, Math.round(focus.dot(b) / size) * size);
    key.target.position.copy(focus).addScaledVector(a, span.x - focus.dot(a)).addScaledVector(b, span.y - focus.dot(b));
    key.position.copy(key.target.position).addScaledVector(dir, 13);
    // Rim from behind the subject, soft fill from beside the lens.
    rim.target.position.copy(focus);
    rim.position.subVectors(focus, camera.position).setY(0).normalize().multiplyScalar(4).add(focus);
    rim.position.y += 3.2;
    rim.position.x += 1.4;
    rim.color.copy(tint.rim);
    rim.intensity = mood.rimPower * 1.5;
    fill.target.position.copy(focus);
    fill.position.copy(camera.position);
    fill.position.y += 0.8;
    fill.intensity = shotId === "hands" ? 1.3 : 0.42;
    lamps(real, cut);
    const e = camera.matrixWorld.elements;
    sound.listen(camera.position.x, camera.position.y, camera.position.z, e[0], e[2]);
  }
  function lamps(real: number, cut: boolean) {
    const rank = stage.lamps
      .map((l) => ({ l, d: Math.hypot(l.x - focus.x, l.z - focus.z) - l.power * 0.05 }))
      .filter((r) => r.d < 8.5)
      .sort((a, b) => a.d - b.d)
      .slice(0, pool.length)
      .map((r) => r.l);
    for (const p of pool) {
      if (p.lamp && !rank.includes(p.lamp)) {
        p.gain -= real * 3.5;
        if (p.gain <= 0 || cut) p.lamp = undefined;
      }
      if (!p.lamp) {
        p.lamp = rank.find((l) => !pool.some((q) => q.lamp === l));
        p.gain = cut ? 1 : 0;
        if (p.lamp) {
          p.light.position.set(p.lamp.x, p.lamp.y, p.lamp.z);
          p.light.color.set(p.lamp.c);
        }
      } else if (rank.includes(p.lamp)) p.gain = Math.min(1, p.gain + real * 3);
      const t = film.clock,
        s = p.lamp ? p.lamp.x * 3 + p.lamp.z : 0;
      p.light.intensity = p.lamp ? p.lamp.power * 0.72 * Math.max(0, p.gain) * (1 + 0.07 * Math.sin(t * 8.3 + s) + 0.05 * Math.sin(t * 19 + s * 2)) : 0;
    }
  }

  function fit() {
    width = innerWidth;
    height = innerHeight;
    const tier = tiers[level];
    const scale = Math.min(devicePixelRatio, Math.sqrt(tier.pixels / (width * height)));
    const iw = Math.round(width * scale),
      ih = Math.round(height * scale);
    gl.setPixelRatio(1);
    gl.setSize(iw, ih, false);
    lens.resize(iw, ih, tier);
    pixels = ih;
    if (key.shadow.mapSize.x !== tier.shadow) {
      key.shadow.mapSize.set(tier.shadow, tier.shadow);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
    camera.aspect = width / height;
    canvas.dataset.tier = String(level);
  }
  /** Lower quality only after a sustained shortfall; never flap back up. */
  function govern(ms: number) {
    settle += ms;
    if (settle < 2500 || ms > 250) return;
    sum += ms;
    if (++samples < 75) return;
    const mean = sum / samples;
    samples = sum = 0;
    if (mean > 21.5 && level < tiers.length - 1) {
      level++;
      settle = 0;
      fit();
    }
  }

  const fields = ["cage", "wall", "spikes", "door", "phase"] as const;
  const snap = () => ({
    hero: { ...w.hero }, lady: { ...w.lady }, guard: { ...w.guard },
    cage: w.cage, wall: w.wall, spikes: w.spikes, door: w.door, phase: w.phase, duel: w.duel,
  });
  let before = snap();
  function step(dt: number) {
    acc += dt;
    while (acc >= 1 / 60) {
      before = snap();
      w.tick(1 / 60);
      acc -= 1 / 60;
    }
    // Stretched time shows positions between ticks.
    const k = w.result ? 1 : acc * 60;
    for (const n of fields) view[n] = mix(before[n], w[n], k);
    for (const n of ["hero", "lady", "guard"] as const)
      view[n] = { ...w[n], x: mix(before[n].x, w[n].x, k), d: mix(before[n].d, w[n].d, k) };
    view.duel = before.duel >= 0 && w.duel >= 0 ? mix(before.duel, w.duel, k) : w.duel;
  }

  function draw(real: number) {
    const look2 = { exposure: mood.exposure, shadow: tint.shadow, gain: tint.gain, saturation: mood.saturation };
    fx.update(real * (tempo[0]?.rate ?? slow), film.clock, camera, focus, tint.dust, w.result === "escape" ? ramp(12.5, 17, film.outro) * (1 - 0.6 * ramp(24, 30, film.outro)) : 0, pixels);
    flash = Math.max(0, flash - real * 1.4);
    lens.flash = flash;
    lens.bloom = 0.42 + (w.result === "escape" ? 0.1 * ramp(13, 20, film.outro) : 0);
    lens.render(scene, camera, look2, film.clock);
  }
  function render(now: number) {
    try {
      heartbeat();
      const gap = prev ? now - prev : 0;
      const real = prev && !document.hidden ? Math.min((gap / 1000) * speed(), 0.1) : 0;
      prev = now;
      if (!document.hidden) {
        if (width !== innerWidth || height !== innerHeight) fit();
        else govern(gap);
        // Stretched time: impacts first, then the pass beneath the blade.
        const under = w.mode === "dash" && w.hero.d > 26.0 && w.hero.d < 27.75;
        slow += ((under ? 0.24 : 1) - slow) * (1 - Math.exp(-real * 16));
        if (tempo.length && (tempo[0].left -= real) <= 0) tempo.shift();
        const dt = real * (tempo[0]?.rate ?? slow);
        film.clock += dt;
        if (film.intro < INTRO) film.intro += real;
        else step(dt);
        if (film.intro < INTRO && film.clock === dt) step(0);
        film.age += dt;
        signals();
        if (w.result) film.outro += real;
        conduct();
        sound.update(real);
        animate(dt, real);
        compose(real);
        const { intro, outro } = film;
        const dip = intro < INTRO ? Math.max(ramp(ROOF - 0.22, ROOF - 0.02, intro) * (1 - ramp(ROOF + 0.05, ROOF + 0.75, intro)), 0) : 0;
        const escaped = w.result === "escape";
        const last = escaped ? [31.2, 34.2] : [5.6, 7];
        lens.fade = ramp(0.1, 1.7, intro) * (1 - dip) * (w.result ? 1 - ramp(last[0], last[1], outro) : 1);
        captions(real, last);
        hasten(end);
        hasten(card);
        draw(real);
        if (w.result && outro > last[1] + 0.35) {
          finish(w.result);
          return;
        }
      }
      raf = requestAnimationFrame(render);
    } catch (error) {
      console.error(error);
      finish("error");
    }
  }
  function captions(real: number, last: number[]) {
    const { intro, outro } = film;
    card.classList.toggle("on", intro > 1.1 && intro < 4.5);
    const quiet = intro < INTRO || !!w.result || w.mode === "rescue" || w.mode === "regroup" || w.mode === "exit" || (w.mode === "duel" && w.duel >= 0);
    hud.classList.toggle("off", quiet);
    chart.hidden = w.node === "cover";
    if (!chart.hidden && !quiet) map();
    const title = w.alerted ? "発見された" : w.stunned > 0 && w.mode === "duel" ? labels.fight : labels[w.mode];
    if (hud.firstChild!.textContent !== title) hud.firstChild!.textContent = title;
    lineLeft -= real;
    if (lineLeft <= 0) line = "";
    if (sub.textContent !== line) sub.textContent = line;
    if (w.result === "escape") {
      if (outro > TITLE - 0.05 && !end.textContent) end.innerHTML = "<div class='seal'><span>月下の二人</span><small>無事脱出</small></div>";
      end.classList.toggle("on", outro > TITLE && outro < last[1] - 1.2);
    } else if (w.result) {
      if (outro > 2.2 && !end.textContent) end.innerHTML = "<div><span>任務失敗</span></div>";
      end.classList.toggle("on", outro > 2.3 && outro < last[1] - 0.8);
    }
  }
  function visibility() {
    sound.pause(document.hidden);
  }
  document.addEventListener("visibilitychange", visibility);
  let gone = false;
  const lost = (e: Event) => {
    e.preventDefault();
    if (!gone) finish("error");
  };
  canvas.addEventListener("webglcontextlost", lost);
  // Compile every material and upload every texture before the curtain rises,
  // including the things that only appear later.
  fit();
  lens.fade = 0;
  const hidden = new Set<T.Object3D>(),
    culled = new Set<T.Object3D>();
  for (const [x, y, d, tx, td] of [[2, 8, -2, 0, 30], [-1, 1.4, -1, 1, 3], [0, 1.5, 4, 0, 10], [0, 1.5, 14, 0, 22], [0, 1.5, 23, 0, 33], [0, 2, 36, 0, 50]]) {
    camera.position.set(x, y, -d);
    camera.lookAt(tx, y - 0.4, -td);
    camera.updateProjectionMatrix();
    stage.flow(0, 0, camera);
    lens.aperture = 0.5;
    scene.traverse((o) => {
      if (!o.visible) hidden.add(o);
      o.visible = true;
      if (o instanceof T.Mesh && o.frustumCulled) {
        o.frustumCulled = false;
        culled.add(o);
      }
    });
    lens.render(scene, camera, { exposure: 1, shadow: tint.shadow, gain: tint.gain, saturation: 1 }, 0);
    heartbeat();
    await new Promise((r) => setTimeout(r));
    if (cancelled()) break;
  }
  for (const o of hidden) o.visible = false;
  for (const o of culled) o.frustumCulled = true;
  canvas.classList.add("live");
  if (!cancelled()) raf = requestAnimationFrame(render);
  return () => {
    gone = true;
    sound.stop();
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", visibility);
    canvas.removeEventListener("webglcontextlost", lost);
    const seen = new Set<T.Texture>();
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        for (const m of [o.material].flat() as T.Material[]) {
          for (const v of Object.values(m)) if (v instanceof T.Texture) seen.add(v);
          m.dispose();
        }
        if (o instanceof T.InstancedMesh) o.dispose();
      }
    });
    for (const t of seen) t.dispose();
    sheen.dispose();
    key.shadow.map?.dispose();
    lens.dispose();
    release();
    quit(gl);
  };
}
export type { Cue };
