// The running game: one world clock that can slow down, one real clock that cannot, the
// figures, the room they are in, the light that follows them, and what the player sees.
import * as T from "three";
import { Actor, type Point } from "./actor";
import { Flames } from "./bits";
import { Eye } from "./camera";
import { Clock, type Script } from "./clock";
import { Fx } from "./fx";
import { Hud, type Who } from "./hud";
import { CUT, Lens, type Grade, type Tier } from "./lens";
import { tone, type Look, type Mood } from "./face";
import type { Gag } from "./gag";
import { ease } from "./moves";
import { Props } from "./props";
import { Puppet } from "./puppet";
import { Scarf } from "./scarf";
import { Glow, Shelf, StageSet } from "./set";
import { Mist, Sky, Water, type SkyLook } from "./sky";
import { book, spare } from "./needs";
import type { mixer, Tread } from "../audio";
import type { JobId, Maker } from "../job";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { clamp, damp } = T.MathUtils;
function* nothing(): Script {}
type Num3 = [number, number, number];
export type LineId = keyof typeof book;
const lines = { ...book, ...spare } as Record<string, { who: Who; text: string; sec: number; loud: string; vowel: string }>;

/** How a baked set is to be lit and heard. */
export type Place = {
  set: string;
  probe: Num3;
  room: [Num3, Num3]; // walls for reflections
  bounds?: [Num3, Num3]; // where the camera may go
  moon: { from: Num3; colour?: number; power: number; at?: (p: T.Vector3) => number; baked?: Num3 }; // baked: its colour on the set
  mood?: Num3; // moon, lamp, reflections in the baked light
  lamp?: number; // strength of nearby flames on figures
  env?: number;
  fill?: number; // light from beside the camera, so faces read
  lift?: number; // how dark a figure is allowed to get
  haze?: [colour: number, from: number, to: number];
  deep?: Num3; // light fails between these two heights, down to this much
  sky?: number | SkyLook;
  mist?: Omit<ConstructorParameters<typeof Mist>[1], "moon">;
  water?: Omit<ConstructorParameters<typeof Water>[1], "moon">;
  tread: Tread;
  echo: number;
  grade?: Partial<{ exposure: number; saturation: number; shadow: number; gain: number }>;
};

export type Still = { name: string; picture: HTMLCanvasElement; by?: { job: JobId; maker: Maker } };
type Overlay = (g: CanvasRenderingContext2D, w: number, h: number) => void;

type Link = { a: Actor; b: Actor; sa: "L" | "R"; sb: "L" | "R"; k: number; to: number; at: T.Vector3 };

export class Stage extends Clock {
  readonly real = new Clock();
  scene = new T.Scene();
  eye = new Eye();
  glow = new Glow();
  fx: Fx;
  lens: Lens;
  shelf: Shelf;
  props!: Props;
  cast: Record<string, Actor> = {};
  room?: StageSet;
  place?: Place;
  grade: Grade = { exposure: 1, shadow: new T.Color(0.006, 0.01, 0.022), gain: new T.Color(1, 1, 1), saturation: 1.05 };
  flames = new Flames();
  sky?: Sky;
  water?: Water;
  private air2: { uniforms: { uTime: { value: number } }; free(): void }[] = [];
  /** Added by a scene, cleared when it ends. */
  extras = new T.Group();
  each = new Set<(dt: number) => void>();
  wind = V();
  floor = 0;
  /** What the client's director asked for at the great sword: the hero's face, or the blade. */
  close = true;
  /** Whatever the team has done to the film; nothing, if it is the one that was ordered. */
  gags: Gag[] = [];
  /** The light kept beside the lens for faces; 0 leaves them silhouettes. */
  near = 1;
  private key = new T.DirectionalLight(0xa9c4ff, 1.5);
  private rim = new T.DirectionalLight(0x9fc0ff, 0.9);
  private warm = new T.PointLight(0xffa04d, 0, 7, 1.6);
  private blaze = new T.PointLight(0xffffff, 0, 9, 1.6);
  /** Rooms carry their own baked light, so this only ever touches figures and props. */
  private fill = new T.DirectionalLight(0xfff0e4, 1);
  private focus = V();
  private scarves: Scarf[] = [];
  private red?: T.MeshStandardMaterial;
  /** Smoke filling the room: 0 clear, 1 so thick that only what is near can be seen. */
  murk = { k: 0, c: new T.Color(0x8a7d72), from: 0.9, to: 4.4 };
  private links: Link[] = [];
  private slows: { rate: number; until: number }[] = [];
  rate = 1;
  private waiting = new Map<string, Promise<StageSet>>();
  private pm: T.PMREMGenerator;
  /** Reflections of a room without light: worn until a real one has been photographed. */
  blank!: T.WebGLRenderTarget;
  private stock?: T.Object3D;
  private pictures = new Map<string, T.CanvasTexture>();
  private talk?: { who?: Actor; lips: string; from: number; till: number };
  private cutting?: Actor;
  private dir: string;

  constructor(
    readonly gl: T.WebGLRenderer,
    readonly hud: Hud,
    readonly sound: ReturnType<typeof mixer>,
    dir: string,
    /** What it plays on: 0 a desk, 1 a lap, 2 a palm. */
    private size: 0 | 1 | 2 = 0,
  ) {
    super();
    const small = size > 0;
    this.dir = dir;
    this.shelf = new Shelf(dir, small ? 4 : 8);
    this.lens = new Lens(gl);
    this.pm = new T.PMREMGenerator(gl);
    this.fx = new Fx(this.glow);
    const s = this.key.shadow;
    this.key.castShadow = true;
    s.mapSize.setScalar(small ? 1024 : 2048);
    Object.assign(s.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 22 });
    s.bias = -0.0006;
    s.normalBias = 0.015;
    s.radius = small ? 3 : 6;
    for (const l of [this.key, this.rim, this.warm, this.blaze, this.fill]) l.layers.enable(CUT);
    this.scene.add(this.key, this.key.target, this.rim, this.rim.target, this.warm, this.blaze, this.fill, this.fill.target, this.extras, this.fx.root, this.flames.mesh, this.flames.halo);
  }

  // --- loading ---------------------------------------------------------------
  async open() {
    const dark = new T.WebGLCubeRenderTarget(this.probe, { type: T.HalfFloatType });
    for (let i = 0; i < 6; i++) {
      this.gl.setRenderTarget(dark, i);
      this.gl.clear();
    }
    this.gl.setRenderTarget(null);
    this.blank = this.pm.fromCubemap(dark.texture);
    this.air = this.blank.texture;
    dark.dispose();
    const [ninja, princess] = await Promise.all([this.recruit("ninja"), this.recruit("princess")]);
    this.red = new T.MeshStandardMaterial({ color: 0xb3202c, roughness: 0.92, side: T.DoubleSide, envMapIntensity: 0.9 });
    const cloth = await this.shelf.get("cloth_n");
    this.red.normalMap = cloth;
    this.red.normalScale.setScalar(0.5);
    for (const [len, x] of [[0.86, 1], [0.7, -1]] as const) {
      const s = new Scarf(len, [0.07, 0.125], this.red);
      s.mesh.layers.enable(CUT);
      s.mesh.userData.side = x;
      this.scarves.push(s);
      this.scene.add(s.mesh);
    }
    this.red.envMap = this.air;
    this.props = await Props.load(`${this.dir}/props.bin`, this.shelf);
    if (this.gags.length) await this.props.more(`${this.dir}/gags.bin`, this.shelf);
    this.props.swaps = Object.assign({}, ...this.gags.map((g) => g.props));
    this.props.soft = new Set(this.gags.flatMap((g) => g.soft ?? []));
    this.hud.words = Object.assign({}, ...this.gags.map((g) => g.words));
    this.props.lit(this.air);
    return [ninja, princess];
  }
  /** How finely a room is photographed for reflections. */
  private get probe() {
    return this.size ? 128 : 256;
  }
  /** Draw one of everything while the screen is still covered. A graphics driver builds each
   *  program the first time it is needed, and nothing may be needed first in mid-leap. */
  async rehearse(all: T.Object3D) {
    const { gl, scene, lens, eye } = this,
      ninja = this.cast.ninja,
      was: [T.Object3D, boolean, boolean][] = [];
    this.stock = all;
    scene.add(all);
    scene.traverse((o) => {
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    scene.updateMatrixWorld(true);
    gl.compile(scene, eye.cam);
    const patience = performance.now() + 20000;
    while (!this.built() && performance.now() < patience) await new Promise((r) => setTimeout(r, 12));
    // Once for real: shadows, the soft background and the close-up have programs of their own.
    const { fade, cut } = lens,
      { blur } = eye.shot;
    this.cutting = ninja;
    for (const m of ninja.p.meshes) m.layers.enable(CUT);
    lens.fade = 0;
    cut.open = 1;
    eye.shot.blur = 0.5;
    this.draw();
    this.cutting = undefined;
    for (const m of ninja.p.meshes) m.layers.disable(CUT);
    lens.fade = fade;
    cut.open = 0;
    eye.shot.blur = blur;
    for (const [o, visible, culled] of was) {
      o.visible = visible;
      o.frustumCulled = culled;
    }
    scene.remove(all);
  }
  private built = () => !!(this.gl.info.programs as unknown as { isReady(): boolean }[]).every((p) => p.isReady());
  /** Whatever a room brings that is new: let the driver work on all of it at once, in the dark. */
  private *build(): Script {
    this.gl.compile(this.scene, this.eye.cam);
    this.busy = this.blind = true;
    yield this.built;
    this.busy = this.blind = false;
  }
  /** Nothing is ready to be drawn; whatever was last shown stays. */
  private blind = false;
  /** A picture drawn by hand, once. */
  paint(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
    let t = this.pictures.get(name);
    if (!t) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d")!);
      t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      this.pictures.set(name, t);
    }
    return t;
  }
  async recruit(kind: string, name = kind) {
    // Somebody else may have been cast in the part.
    for (const g of this.gags) kind = g.guise?.[kind] ?? kind;
    const a = new Actor(await Puppet.load(kind, this.dir, this.size > 1), name);
    this.cast[name] = a;
    a.onStep = this.tread(a);
    a.shown = false;
    a.place();
    this.scene.add(a.root);
    a.p.lit(this.air, this.place?.env ?? 1.2);
    return a;
  }
  private tread = (a: Actor) => (_left: boolean, force: number) => this.step(a, force);
  /** Have someone on hand, waiting for them if they are still on their way. */
  *call(kind: string, name = kind): Script {
    if (this.cast[name]) return;
    let failed: unknown;
    const key = `cast:${name}`;
    if (!this.coming.has(key)) this.coming.set(key, this.recruit(kind, name));
    this.coming.get(key)!.catch((e) => (failed = e));
    this.busy = true;
    yield () => !!this.cast[name] || !!failed;
    this.busy = false;
    if (failed) throw failed;
  }
  /** Start fetching people without waiting. */
  soon(kind: string, name = kind) {
    const key = `cast:${name}`;
    if (this.cast[name] || this.coming.has(key)) return;
    const w = this.recruit(kind, name);
    w.catch(() => {});
    this.coming.set(key, w);
  }
  private coming = new Map<string, Promise<Actor>>();
  /** Fetch a set ahead of time so entering it is instant. */
  fetch(set: string) {
    let w = this.waiting.get(set);
    if (!w) {
      w = StageSet.load(set, this.dir, this.shelf, this.glow);
      w.catch(() => {});
      this.waiting.set(set, w);
    }
    return w;
  }
  private air!: T.Texture;
  /** Swap the room. Call while the screen is dark. */
  *enter(place: Place): Script {
    let ready: StageSet | undefined, failed: unknown;
    this.fetch(place.set).then(
      (s) => (ready = s),
      (e) => (failed = e),
    );
    this.busy = true;
    yield () => !!ready || !!failed;
    this.busy = false;
    if (!ready) throw failed;
    this.leave();
    const s = (this.room = ready);
    this.gleam = 1;
    this.waiting.delete(place.set);
    this.place = place;
    const u = this.glow.uniforms;
    u.uMood.value.set(...(place.mood ?? [1, 1, 1]));
    u.uMoon.value.setRGB(...(place.moon.baked ?? [0.3, 0.46, 0.86]));
    const [hc, h0, h1] = place.haze ?? [0x05070e, 6, 60];
    u.uHaze.value.set(hc);
    u.uHazeAt.value.set(h0, h1, 0);
    u.uDawn.value.set(1e4, 1);
    u.uDeep.value.set(...(place.deep ?? [-1e4, -9e3, 1]));
    const noise = this.fx.noise;
    if (typeof place.sky === "object") {
      this.sky = new Sky(noise, place.sky, u);
      this.scene.background = null;
      s.root.add(this.sky.mesh);
      this.air2.push(this.sky);
    } else this.scene.background = new T.Color(place.sky ?? 0x0a1226);
    const m = V(...place.moon.from).normalize();
    u.uSun.value.copy(m);
    this.key.color.set(place.moon.colour ?? 0xa9c4ff);
    this.fx.smoke.uniforms.uKey.value.copy(m);
    const g = place.grade ?? {};
    this.grade.exposure = g.exposure ?? 1;
    this.grade.saturation = g.saturation ?? 1.05;
    this.grade.shadow.set(g.shadow ?? 0).add(new T.Color(0.006, 0.01, 0.022));
    this.grade.gain.set(g.gain ?? 0xffffff);
    if (place.water) {
      const w = (this.water = new Water(noise, { ...place.water, moon: typeof place.sky === "object" ? place.sky.moon : place.moon.from }));
      s.root.add(w.mesh);
      this.air2.push(w);
    }
    if (place.mist) {
      const w = new Mist(noise, { ...place.mist, moon: place.moon.from });
      s.root.add(w.root);
      this.air2.push(w);
    }
    s.reflect(this.blank.texture);
    this.scene.add(s.root);
    this.scene.updateMatrixWorld(true);
    yield* this.build();
    this.empty(() => (this.air = s.capture(this.gl, this.pm, this.scene, V(...place.probe), new T.Box3(V(...place.room[0]), V(...place.room[1])), this.probe)));
    // Whoever may walk in later has their picture ready.
    for (const a of Object.values(this.cast)) for (const m of a.p.materials) for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) this.gl.initTexture(t);
    for (const a of Object.values(this.cast)) a.p.lit(this.air, place.env ?? 1.2);
    this.props.lit(this.air, place.env ?? 1.2);
    if (this.red) {
      this.red.envMapIntensity = 0.9;
      this.red.envMap = this.air;
    }
    this.eye.box = place.bounds ? new T.Box3(V(...place.bounds[0]), V(...place.bounds[1])) : undefined;
    this.sound.space(place.echo);
    yield* this.beat(`${place.set}.set`);
  }
  /** Take a picture of the room with nobody in it. Lights stay on, so that the same programs serve:
   *  a set ignores them, and for once their shadows too. */
  private empty(shoot: () => void) {
    const { gl, scene } = this,
      { value } = this.glow.uniforms.uShade,
      shade = value.clone(),
      hidden = scene.children.filter((o) => o !== this.room?.root && o.visible && !(o as T.Light).isLight);
    for (const o of hidden) o.visible = false;
    value.set(0, 0);
    gl.shadowMap.autoUpdate = false;
    shoot();
    gl.shadowMap.autoUpdate = true;
    value.copy(shade);
    for (const o of hidden) o.visible = true;
  }
  /** How much of the room's own reflected light reaches people and floors. */
  shine(k: number) {
    this.gleam = k;
    const e = (this.place?.env ?? 1.2) * k;
    for (const a of Object.values(this.cast)) a.p.lit(this.air, e);
    this.props.lit(this.air, e);
    if (this.red) this.red.envMapIntensity = 0.9 * k;
    this.glow.uniforms.uMood.value.z = (this.place?.mood?.[2] ?? 1) * k;
  }
  private gleam = 1;
  private smother() {
    const m = this.murk,
      g = this.glow.uniforms,
      [hc, h0, h1] = this.place?.haze ?? [0x05070e, 6, 60];
    g.uHaze.value.set(hc).lerp(m.c, Math.min(1, m.k * 1.6));
    // Densities add up; distances do not.
    const near = m.k > 0 ? m.from / m.k : 1e4,
      far = m.k > 0 ? m.to / m.k : 2e4;
    g.uHazeAt.value.set(Math.min(h0, near), Math.min(h1, far), 0);
    tone.uFog.value.copy(m.c);
    tone.uFogAt.value.set(near, far);
    this.lens.fog.set(Math.min(h0, near), Math.min(h1, far));
  }
  /** Somebody has stopped the film in the middle of an act: it goes on with the next one. */
  halted = false;
  /** True while a room is still arriving. */
  busy = false;
  leave() {
    this.links = [];
    this.each.clear();
    this.fx.clear();
    this.extras.clear();
    this.flames.clear();
    for (const a of this.air2) a.free();
    this.air2 = [];
    this.sky = this.water = undefined;
    this.wind.set(0, 0, 0);
    this.floor = 0;
    this.near = 1;
    this.murk.k = 0;
    this.subject = undefined;
    this.eye.other = undefined;
    this.slows = [];
    this.hud.tool(null);
    for (const a of Object.values(this.cast)) {
      a.fresh();
      a.onStep = this.tread(a);
    }
    for (const p of this.photos) p.dispose();
    this.photos = [];
    this.room?.free();
    this.room = undefined;
  }
  get node() {
    return this.room!.nodes;
  }
  /** The film is cut right here: nothing that was going on goes on. */
  reset() {
    this.clear();
    this.real.clear();
    for (const m of this.cutting?.p.meshes ?? []) m.layers.disable(CUT);
    this.cutting = this.talk = undefined;
    const l = this.lens;
    l.fade = l.flash = l.rush = l.ink = l.split = l.dim = l.cut.open = 0;
    this.rate = 1;
    this.busy = this.blind = false;
    this.hud.reset();
    this.sound.haze(0);
    this.sound.level(1);
    this.leave();
  }

  // --- what else may happen --------------------------------------------------
  /** A moment in the script that a gag may play with. A gag that breaks is dropped on the spot, and
   *  the moment goes ahead as written. */
  *beat(name: string, as: () => Script = nothing, kit?: unknown): Script {
    const who = this.gags.filter((g) => g.beats?.[name]).sort((a, b) => +!!b.outer?.includes(name) - +!!a.outer?.includes(name));
    const from = (i: number): (() => Script) => {
      if (i === who.length) return as;
      const next = from(i + 1),
        s = this;
      return function* () {
        let played = false,
          theirs = true;
        const play = function* () {
          played = true;
          theirs = false;
          yield* next();
          theirs = true;
        };
        try {
          yield* who[i].beats![name](s, play, kit);
          // Everybody gets to furnish a new room.
          if (!played && name.endsWith(".set")) yield* next();
        } catch (why) {
          if (!theirs) throw why;
          console.error(name, why);
          s.gags = s.gags.filter((g) => g !== who[i]);
          if (!played) yield* next();
        }
      };
    };
    yield* from(0)();
  }

  // --- direction -------------------------------------------------------------
  /** The world runs at `rate` for so many real seconds. */
  slow(rate: number, seconds: number) {
    const s = { rate, until: this.real.time + seconds };
    this.slows.push(s);
    return s;
  }
  /** A blow lands: everything stops for a breath and the lens jumps. */
  hit(freeze = 0.07, shake = 0.5) {
    this.slow(0.02, freeze);
    this.rate = Math.min(this.rate, 0.02);
    this.eye.kick(shake);
  }
  *pause(seconds: number): Script {
    const t = this.real.time + seconds;
    yield () => this.real.time >= t;
  }
  *fade(to: number, seconds: number): Script {
    const from = this.lens.fade;
    const j = this.real.run(this.real.tween(seconds, (k) => (this.lens.fade = from + (to - from) * k), "line"));
    yield () => j.done;
  }
  /** Begin a line; returns how long it takes. */
  say(line: string, who?: Actor) {
    const meant = lines[line]?.sec;
    for (const g of this.gags) line = g.lines?.[line] ?? line;
    const l = lines[line] ?? { who: "ninja", text: line, sec: 1.4, loud: "", vowel: "" };
    // Somebody else's voice may be heard under the same words.
    let lips = line;
    for (const g of this.gags) lips = g.dub?.(lips, l.who) ?? lips;
    const sec = Math.max(l.sec, lines[lips]?.sec ?? 0);
    this.extra = Math.max(0, sec - (meant ?? sec));
    this.sound.say(lips);
    this.hud.say(l.who, l.text);
    const a = who ?? this.cast[l.who];
    if (this.talk?.who) this.talk.who.p.voice = 0;
    this.talk = { who: a, lips, from: this.real.time, till: this.real.time + sec };
    return sec;
  }
  *speak(line: string, after = 0.12, who?: Actor): Script {
    yield* this.pause(this.say(line, who) + after);
    this.extra = 0;
  }
  private extra = 0;
  /** The script's pauses were made for the script's lines. If somebody has just been given more to
   *  say, let them finish; at this pace, if the world was running slow. */
  *linger(rate?: number): Script {
    const t = this.extra;
    this.extra = 0;
    if (!t) return;
    if (rate) this.slow(rate, t + 0.1);
    yield* this.pause(t);
  }
  /** Hands meet wherever the two of them can reach. */
  link(a: Actor, sa: "L" | "R", b: Actor, sb: "L" | "R") {
    const l: Link = { a, b, sa, sb, k: 0, to: 1, at: V() };
    this.links.push(l);
    return l;
  }
  unlink(a: Actor) {
    for (const l of this.links) if (l.a === a || l.b === a) l.to = 0;
  }
  /** The world holds its breath while a face cuts across the screen. */
  *cutin(o: { who: Actor; line?: string; shout?: string; mood?: Mood | Look; hold?: number; side?: 1 | -1; a?: number; b?: number; yaw?: number; rate?: number }): Script {
    const j = this.real.run(this.band(o));
    yield () => j.done;
  }
  private *band(o: Parameters<Stage["cutin"]>[0]): Script {
    const { real, lens } = this,
      c = lens.cut,
      side = o.side ?? 1;
    this.cutting = o.who;
    this.cutYaw = o.yaw ?? -0.32 * side;
    for (const m of o.who.p.meshes) m.layers.enable(CUT);
    for (const s of this.scarves) s.mesh.visible = o.who.name === "ninja" || this.cast.ninja?.shown;
    if (o.mood) o.who.feel(o.mood, 40);
    c.a.set(o.a ?? 0x0a1238);
    c.b.set(o.b ?? 0x4a78ea);
    c.side = side;
    const slow = this.slow(o.rate ?? 0.05, 99);
    this.hud.cut(true);
    this.sound.haze(0.7);
    real.run(
      real.tween(0.5, (k) => (c.slide = 0.5 * (1 - k)), "snap"),
    );
    yield* real.tween(0.17, (k) => (c.open = k), "over");
    if (o.shout) this.hud.shout(o.shout, side > 0 ? "left" : "right");
    const len = o.line ? this.say(o.line, o.who) : 0;
    yield Math.max(len + 0.2, o.hold ?? 0.9);
    this.hud.shout(null);
    slow.until = 0;
    this.hud.cut(false);
    this.sound.haze(0);
    yield* real.tween(0.12, (k) => (c.open = 1 - k), "in");
    c.open = 0;
    for (const m of o.who.p.meshes) m.layers.disable(CUT);
    this.cutting = undefined;
  }
  private cutYaw = 0;
  /** Footfall: sound, and dust when it is heavy. */
  step(a: Actor, force: number) {
    if (!this.place || !a.shown || a.up.y < 0.4) return;
    this.sound.play(this.place.tread, 0.16 * force * (a.name === "princess" ? 0.7 : 1), a.pos, { vary: 0.1 });
    if (a.speed > 2.6) this.fx.dust(a.pos, 2, { spread: 0.3, alpha: 0.16 });
  }
  puffAt(p: Point | T.Vector3, n = 8, o = {}) {
    this.fx.dust(p instanceof T.Vector3 ? p : V(...(p as Num3)), n, o);
  }
  add(...o: T.Object3D[]) {
    this.extras.add(...o);
    return o[0];
  }
  /** Something to make a new thing of, lit by whatever room this is. */
  matter(o: T.MeshStandardMaterialParameters = {}) {
    const m = new T.MeshStandardMaterial({ roughness: 0.6, ...o });
    m.envMap = this.air;
    m.envMapIntensity *= (this.place?.env ?? 1.2) * 0.6;
    return m;
  }

  // --- one frame -------------------------------------------------------------
  advance(raw: number) {
    const real = Math.min(raw, 0.05);
    this.real.tick(real);
    this.slows = this.slows.filter((s) => s.until > this.real.time);
    const want = this.slows.reduce((a, s) => Math.min(a, s.rate), 1);
    this.rate = want < this.rate ? damp(this.rate, want, 30, real) : Math.min(want, damp(this.rate, want * 1.02, 9, real));
    const dt = real * this.rate;
    this.tick(dt);
    const all = Object.values(this.cast).filter((a) => a.shown || a.root.visible);
    for (const a of all) a.travel(dt);
    this.join(real);
    this.speech();
    const base = all.filter((a) => !a.mount),
      held = all.filter((a) => a.mount);
    for (const a of [...base, ...held]) {
      a.ride();
      a.act(dt);
      const v = V().copy(a.forward()).multiplyScalar(-a.speed * 6);
      a.p.wind.copy(this.wind).add(v);
      a.p.floor = this.floor;
      a.p.update(dt);
      a.p.follow(dt);
    }
    this.cloth(dt);
    for (const f of this.each)
      try {
        f(dt);
      } catch (why) {
        this.each.delete(f);
        console.error(why);
      }
    this.eye.update(real);
    this.light(real);
    const px = this.gl.domElement.height / 900;
    this.fx.update(dt, this.eye.cam, this.time, px);
    this.glow.uniforms.uTime.value = this.time;
    this.flames.update(dt, this.time);
    for (const a of this.air2) a.uniforms.uTime.value = this.time;
    this.hud.update(real);
    const c = this.eye.cam,
      r = V(1).applyQuaternion(c.quaternion);
    this.sound.listen(c.position.x, c.position.y, c.position.z, r.x, r.z);
    this.sound.update(real);
  }
  private join(dt: number) {
    for (const l of this.links) {
      l.k = damp(l.k, l.to, 12, dt);
      const pa = l.a.p.where(`arm${l.sa}`),
        pb = l.b.p.where(`arm${l.sb}`);
      l.at.addVectors(pa, pb).multiplyScalar(0.5);
      l.at.y -= 0.1;
      for (const [p, s] of [[l.a.p, l.sa], [l.b.p, l.sb]] as const) {
        p.grasp[s].at.copy(l.at);
        p.grasp[s].k = l.k;
      }
    }
    this.links = this.links.filter((l) => l.to > 0 || l.k > 0.01);
  }
  private speech() {
    const t = this.talk;
    if (!t) return;
    const l = lines[t.lips];
    const now = this.real.time;
    if (now >= t.till) {
      if (t.who) t.who.p.voice = 0;
      this.hud.say(null);
      this.talk = undefined;
      return;
    }
    if (!t.who || !l) return;
    const i = Math.floor((now - t.from) * 30);
    t.who.p.voice = damp(t.who.p.voice, Number(l.loud[i] ?? 0) / 9, 34, 1 / 60);
    t.who.p.vowel = Number(l.vowel[i] ?? 5) / 4.5 - 1;
  }
  private cloth(dt: number) {
    const n = this.cast.ninja;
    if (!n) return;
    const on = n.shown;
    const out = V(),
      side = V(1),
      at = V(),
      wind = V();
    const q = n.p.bones.chest.getWorldQuaternion(new T.Quaternion());
    side.applyQuaternion(q);
    wind.copy(n.forward()).multiplyScalar(-Math.min(9, n.speed * 4.4)).addScaledVector(this.wind, 1);
    wind.y += Math.min(2.4, n.speed * 0.7);
    for (const s of this.scarves) {
      s.mesh.visible = on;
      if (!on) {
        s.reset();
        continue;
      }
      const x = s.mesh.userData.side as number;
      n.p.where("chest", at, 0.045 * x, 0.105, -0.135);
      out.set(0.35 * x, -0.25, -1).normalize().applyQuaternion(q);
      s.update(dt, at, out, side, wind, this.floor, n.p.balls, this.time + x);
    }
  }
  /** Who the light and shadow should serve. */
  subject?: Actor;
  private light(dt: number) {
    const p = this.place;
    if (!p) return;
    const a = this.subject ?? this.cast.ninja;
    const f = a?.shown ? a.pos : this.eye.shot.to;
    if (this.focus.distanceToSquared(f) > 25) this.focus.copy(f);
    this.focus.lerp(f, 1 - Math.exp(-10 * dt));
    const m = V(...p.moon.from).normalize();
    // Shadow texels stay put as the box glides along.
    const texel = 6 / this.key.shadow.mapSize.x;
    const c = V(Math.round(this.focus.x / texel) * texel, Math.round(this.focus.y / texel) * texel, Math.round(this.focus.z / texel) * texel);
    this.key.target.position.copy(c).setY(c.y + 0.7);
    this.key.position.copy(this.key.target.position).addScaledVector(m, 9);
    const u = this.glow.uniforms.uMood.value;
    this.key.intensity = damp(this.key.intensity, p.moon.power * (p.moon.at?.(this.focus) ?? 1) * u.x, 6, dt);
    const eye = this.eye.cam.position;
    const back = V(c.x - eye.x, 0, c.z - eye.z).normalize();
    this.rim.target.position.copy(c).setY(c.y + 0.9);
    this.rim.position.copy(this.rim.target.position).addScaledVector(back, 3).add(V(back.z * 1.4, 2.6, -back.x * 1.4));
    this.rim.intensity = 0.95 * (0.35 + 0.65 * u.x);
    // A face must always read: soft light from beside the lens.
    this.fill.target.position.copy(this.rim.target.position);
    this.fill.position.copy(this.fill.target.position).addScaledVector(back, -3).add(V(-back.z * 1.5, 1.5, back.x * 1.5));
    this.fill.intensity = (p.fill ?? 2) * (this.cutting ? 1.3 : 1) * this.near;
    tone.uLift.value = (p.lift ?? 0.11) * this.near;
    this.smother();
    // The nearest flame lights them.
    let best: Num3 | undefined,
      near = 1e9;
    const dawn = this.glow.uniforms.uDawn.value.x;
    for (const [x, y, z] of this.room?.lamps ?? []) {
      if (z > dawn) continue;
      const d = (x - c.x) ** 2 + (z - c.z) ** 2 + ((y - c.y - 1) * 0.6) ** 2;
      if (d < near) {
        near = d;
        best = [x, y, z];
      }
    }
    if (best) {
      const w = this.warm;
      if (w.position.distanceTo(V(...best)) > 6) w.position.set(...best);
      w.position.lerp(V(...best), 1 - Math.exp(-4 * dt));
      const fl = 1 + 0.05 * Math.sin(this.time * 11) * Math.sin(this.time * 5.3);
      w.intensity = damp(w.intensity, 3.4 * (p.lamp ?? 1) * u.y * clamp(1.6 - near / 26, 0.25, 1), 5, dt) * fl;
    } else this.warm.intensity = 0;
    const b = this.fx.strongest;
    this.blaze.position.copy(b.at);
    this.blaze.color.copy(b.c);
    this.blaze.intensity = b.k * 2.2;
    const k = this.fx.smoke.uniforms;
    k.uKeyC.value.copy(this.key.color).multiplyScalar(this.key.intensity * 0.3);
    // Dust hangs in whatever light the room has, not only by the nearest lamp.
    const w = 0.09 * u.y * u.y * this.gleam;
    k.uAmb.value.setRGB(0.075, 0.08, 0.12).multiplyScalar(0.5 + u.x);
    k.uAmb.value.r += w;
    k.uAmb.value.g += w * 0.62;
    k.uAmb.value.b += w * 0.36;
    k.uWarmAt.value.copy(this.warm.position);
    k.uWarmC.value.copy(this.warm.color).multiplyScalar(this.warm.intensity * 0.42);
  }
  draw() {
    if (this.blind) return;
    const l = this.lens;
    if (this.cutting) {
      const b = this.cutting.p.bones.head,
        c = l.portrait;
      b.updateWorldMatrix(true, false);
      const q = new T.Quaternion(),
        at = V(),
        s = V();
      b.matrixWorld.decompose(at, q, s);
      const M = this.cutting.p.unit > 1 ? 1.5 : 1;
      const to = V(0, 0.235 * M, 0.05).applyQuaternion(q).add(at);
      const from = V(Math.sin(this.cutYaw) * 2.5 * M, 0.02, Math.cos(this.cutYaw) * 2.5 * M).applyQuaternion(q).add(to);
      c.position.copy(from);
      c.up.set(0, 1, 0).applyQuaternion(q);
      c.lookAt(to);
      c.updateMatrixWorld();
    }
    l.focus = this.eye.shot.focus || this.eye.shot.at.distanceTo(this.eye.shot.to);
    l.aperture = this.eye.shot.blur;
    l.render(this.scene, this.eye.cam, this.grade, this.real.time);
    if (this.keep) this.develop(this.keep);
    this.keep = undefined;
  }
  /** Moments worth keeping, for whoever talks about the film afterwards. */
  stills: Still[] = [];
  private keep?: Omit<Still, "picture"> & { over?: Overlay };
  /** Take a photograph of the next picture. by: whose doing it is, if anybody's; over: what lay on
   *  the glass at the time, to be drawn in by hand. */
  snap(name: string, by?: Still["by"], over?: Overlay) {
    // The picture the script asks for may have turned out to be of something else.
    const g = by ? undefined : this.gags.find((g) => g.stills?.[name]);
    if (g) [name, by] = [g.stills![name], g.finale ? undefined : g];
    this.keep = { name, by: by && { job: by.job, maker: by.maker }, over };
  }
  private develop({ name, by, over }: NonNullable<Stage["keep"]>) {
    const from = this.gl.domElement,
      picture = document.createElement("canvas"),
      w = Math.min(from.width, from.height * 1.6),
      h = w / 1.6;
    picture.width = 800;
    picture.height = 500;
    const g = picture.getContext("2d")!;
    g.drawImage(from, (from.width - w) / 2, (from.height - h) * 0.45, w, h, 0, 0, 800, 500);
    over?.(g, 800, 500);
    this.stills = [...this.stills.filter((s) => s.name !== name), { name, picture, by }];
  }
  /** Small round portraits for the interface, taken from the figures themselves. */
  portrait(a: Actor, mood: Mood, size = 192) {
    const parent = a.root.parent;
    for (const m of a.p.meshes) m.receiveShadow = false;
    a.shown = true;
    a.put([0, 0], 0);
    a.feel(mood);
    a.act(0);
    a.p.snap();
    a.p.update(0);
    a.p.follow(0.01);
    a.root.visible = true;
    const h = a.p.where("head", V(), 0, 0.23, 0),
      url = this.likeness(a.root, V(h.x + 0.75, h.y + 0.05, h.z + 2.7), h, size);
    for (const m of a.p.meshes) m.receiveShadow = true;
    parent?.add(a.root);
    a.shown = false;
    return url;
  }
  /** The same of a thing, seen from its front and a little above. `big`: how far across it is. */
  icon(o: T.Object3D, big: number, size = 192) {
    const c = new T.Box3().setFromObject(o).getCenter(V());
    return this.likeness(o, c.clone().add(V(0.42, 0.3, 1).normalize().multiplyScalar(big * 3.3)), c, size, 1.6);
  }
  private likeness(o: T.Object3D, from: T.Vector3, to: T.Vector3, size: number, solid = 1) {
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4, type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace });
    const cam = new T.PerspectiveCamera(18, 1, 0.02, 60);
    // As many lights of each kind as the stage has, so that no new programs are needed.
    const world = new T.Scene(),
      key = new T.DirectionalLight(0xfff0dc, 2.3),
      sky = new T.DirectionalLight(0xaebfff, 0.7);
    key.position.set(1.5, 2.2, 3);
    key.castShadow = true;
    sky.position.set(0, 3, 0);
    world.add(key, sky, new T.DirectionalLight(0, 0), new T.PointLight(0, 0), new T.PointLight(0, 0), new T.AmbientLight(0x9a98a8, 0.7));
    this.gl.shadowMap.autoUpdate = false;
    world.add(o);
    cam.position.copy(from);
    cam.lookAt(to);
    this.gl.setRenderTarget(rt);
    this.gl.setClearColor(0, 0);
    this.gl.clear();
    this.gl.render(world, cam);
    const px = new Uint8Array(size * size * 4);
    this.gl.readRenderTargetPixels(rt, 0, 0, size, size, px);
    this.gl.setRenderTarget(null);
    this.gl.shadowMap.autoUpdate = true;
    o.removeFromParent();
    rt.dispose();
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d")!,
      im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const row = px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4);
      for (let i = 0; i < size * 4; i++) im.data[y * size * 4 + i] = i % 4 === 3 ? Math.min(255, row[i] * solid) : 255 * Math.min(1, row[i] / 255) ** (1 / 2.05);
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  resize(w: number, h: number) {
    this.eye.aspect = w / h;
  }
  /** Spend as much on the picture as this device can keep up with. */
  quality(w: number, h: number, t: Tier) {
    this.lens.resize(w, h, t);
    const s = this.key.shadow;
    if (s.mapSize.x === t.shadow) return;
    s.mapSize.setScalar(t.shadow);
    s.map?.dispose();
    s.map = null;
  }
  free() {
    this.clear();
    this.real.clear();
    this.leave();
    for (const w of this.waiting.values()) void w.then((s) => s.free()).catch(() => {});
    for (const w of this.coming.values()) void w.then((a) => a.p.free()).catch(() => {});
    for (const a of Object.values(this.cast)) a.p.free();
    for (const s of this.scarves) s.free();
    this.red?.dispose();
    this.props?.free();
    this.fx.free();
    this.flames.free();
    this.lens.dispose();
    this.stock?.traverse((o) => {
      const m = o as T.Mesh;
      m.geometry?.dispose();
      (m.material as T.Material | undefined)?.dispose();
    });
    for (const t of this.pictures.values()) t.dispose();
    this.pm.dispose();
    this.blank?.dispose();
    this.shelf.free();
    this.key.shadow.map?.dispose();
  }
  private photos: T.WebGLRenderTarget[] = [];
  /** A flat photograph of the bare set, for things painted to look like it. It lasts as long as the
   *  room does, whether or not the scene gets to clear up after itself. */
  photo(centre: T.Vector3, toward: T.Vector3, w: number, h: number, px = 300) {
    const rt = new T.WebGLRenderTarget(Math.round(px * w), Math.round(px * h), { type: T.HalfFloatType, samples: 4 });
    const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.02, 3);
    cam.position.copy(centre).addScaledVector(toward, 1.2);
    cam.lookAt(centre);
    cam.updateMatrixWorld();
    this.empty(() => {
      this.gl.setRenderTarget(rt);
      this.gl.clear();
      this.gl.render(this.scene, cam);
      this.gl.setRenderTarget(null);
    });
    this.photos.push(rt);
    return rt;
  }
  /** Eased value over time, for scripts that steer something by hand. */
  *drive(seconds: number, f: (k: number) => void, e: keyof typeof ease = "soft"): Script {
    yield* this.tween(seconds, f, e);
  }
}
