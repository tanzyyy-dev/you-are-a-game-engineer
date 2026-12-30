let ctx: AudioContext | undefined;
export let enabled = true;
type Desk = {
  music: GainNode;
  duck: GainNode;
  haze: BiquadFilterNode;
  sfx: GainNode;
  voice: GainNode;
  bed: GainNode;
  room: GainNode;
  /** Send everything the way it has to go at this speed. */
  way: (speed: number) => void;
};
let desk: Desk | undefined;
/** How fast the film is playing. Every sound in it plays that much faster, and is then brought back
 *  to its own pitch on the way out (pitch.worklet.js). */
let speed = 1;
const running = new Map<AudioBufferSourceNode, number>(); // each with the rate it was asked for
export function tempo(v: number) {
  if (v === speed) return;
  speed = v;
  for (const [s, rate] of running) s.playbackRate.value = rate * v;
  desk?.way(v);
}

export function toggle() {
  enabled = !enabled;
  if (enabled) unlock();
  else {
    void ctx?.close();
    ctx = desk = undefined;
    running.clear();
  }
}
/** Must run inside a user gesture: Safari keeps the context suspended otherwise. */
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    try {
      ctx = new AudioContext();
      desk = wire(ctx);
    } catch {
      ctx = undefined;
      enabled = false;
      return;
    }
  }
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}
function wire(a: AudioContext): Desk {
  const gain = (v = 1) => {
    const g = a.createGain();
    g.gain.value = v;
    return g;
  };
  // Glue, then a fast limiter so stacked hits never clip.
  const glue = a.createDynamicsCompressor();
  glue.threshold.value = -11;
  glue.ratio.value = 1.7;
  glue.attack.value = 0.02;
  glue.release.value = 0.25;
  const limit = a.createDynamicsCompressor();
  limit.threshold.value = -5;
  limit.knee.value = 3;
  limit.ratio.value = 20;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  const out = gain(0.8);
  const plain = gain(),
    last = gain();
  glue.connect(limit).connect(out).connect(plain).connect(last).connect(a.destination);
  let pitch: AudioWorkletNode | undefined;
  const lowered = gain(0);
  lowered.connect(last);
  const way = (v: number) => {
    const t = a.currentTime,
      through = v !== 1 && !!pitch;
    pitch && (pitch.parameters.get("speed")!.value = v); // at 1 it has nothing to do, and does nothing
    plain.gain.setTargetAtTime(through ? 0 : 1, t, 0.008);
    lowered.gain.setTargetAtTime(through ? 1 : 0, t, 0.008);
  };
  // Where this cannot be had, faster is higher.
  void a.audioWorklet
    ?.addModule(new URL("./pitch.worklet.js", import.meta.url).href)
    .then(() => {
      if (a.state === "closed") return;
      pitch = new AudioWorkletNode(a, "pitch", { outputChannelCount: [2] });
      out.connect(pitch).connect(lowered);
      way(speed);
    })
    .catch((why) => console.warn("pitch", why));
  const haze = a.createBiquadFilter();
  haze.type = "lowpass";
  haze.frequency.value = 20000;
  haze.Q.value = 0.4;
  haze.connect(glue);
  const duck = gain();
  duck.connect(haze);
  const music = gain(0.84),
    sfx = gain(),
    bed = gain(),
    voice = gain(1.25),
    room = gain(0.3);
  music.connect(duck);
  bed.connect(duck);
  sfx.connect(haze);
  voice.connect(glue);
  // Timber hall response, generated rather than shipped.
  const n = Math.floor(a.sampleRate * 1.5);
  const ir = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / a.sampleRate;
      low += (Math.random() * 2 - 1 - low) * (0.55 * Math.exp(-t * 2.4) + 0.06);
      d[i] = low * Math.exp(-t * 4.6) * Math.min(1, t / 0.006);
    }
  }
  const verb = a.createConvolver();
  verb.buffer = ir;
  room.connect(verb).connect(haze);
  const send = gain(0.16);
  voice.connect(send).connect(verb);
  return { music, duck, haze, sfx, voice, bed, room, way };
}

/** Interface ticks for the control room. */
export function hit(hz = 620, len = 0.08, level = 0.07) {
  if (!ctx || !desk || !enabled) return;
  const t = ctx.currentTime,
    g = ctx.createGain(),
    o = ctx.createOscillator();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(hz * 0.72, t + len);
  o.connect(g).connect(desk.sfx);
  o.start(t);
  o.stop(t + len);
}

const BEAT = 60 / 72,
  LEAD = 0.25;
// Loop length in beats; 0 plays once.
const cues = {
  prologue: 0,
  explore: 32,
  danger: 32,
  duel: 16,
  hope: 0,
  blade: 16,
  escape: 24,
  ending: 0,
  loss: 0,
};
export type Cue = keyof typeof cues;
const beds = { hall: 12.5, flame: 10.5, river: 14.5, night: 14.5 };
export type Bed = keyof typeof beds;
const variants = { wood: 5, mat: 5, gravel: 5, bridge: 4, armor: 4, clash: 2, tile: 4 };
export type Tread = keyof typeof variants;
/** Every take of the sounds that vary. */
export const takes = (kinds: Tread[]) => kinds.flatMap((k) => Array.from({ length: variants[k] }, (_, i) => k + (i + 1)));
const singles = [
  "draw", "whoosh", "sweep", "pendulum", "fall", "spears", "grille", "panel", "gate", "gears", "silk",
] as const;
const lines = ["come", "who", "behind", "unhurt", "fine", "thanks", "moon", "home"] as const;
export type Line = (typeof lines)[number];
/** Everything the hurried build (src/early) plays. */
export const files = [
  ...Object.keys(cues),
  ...Object.keys(beds),
  ...singles,
  ...lines.map((l) => "say_" + l),
  ...takes(["wood", "mat", "gravel", "bridge", "armor", "clash"]),
];
const buffers = new Map<string, AudioBuffer>();
/** Decoded, a minute of music is ten megabytes, and all there is to be heard is more than a phone
 *  will put up with. One film fits, with whatever is said between two of them. */
const ROOM = 130e6;
/** Make room for this one: out go those that nobody has asked for in the longest time. */
function shelve(name: string, b: AudioBuffer) {
  const size = (x: AudioBuffer) => x.length * x.numberOfChannels * 4;
  buffers.set(name, b);
  let all = 0;
  for (const x of buffers.values()) all += size(x);
  for (const [old, x] of buffers) {
    if (all <= ROOM) break;
    if (list.includes(old)) continue;
    buffers.delete(old);
    all -= size(x);
  }
}
let loading: Promise<void> | undefined,
  list: string[] = files;
const coming = new Map<string, Promise<void>>();
/** Fetch and decode one of them, once. */
function bring(name: string) {
  const now =
    coming.get(name) ??
    (async () => {
      try {
        const r = await fetch("audio/" + name + ".mp3");
        if (!r.ok) throw Error(String(r.status));
        // Decoding needs neither a press of a button nor speakers.
        shelve(name, await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer()));
      } catch (err) {
        console.warn(name, err);
      }
      coming.delete(name);
    })();
  coming.set(name, now);
  return now;
}
/** Fetch and decode what a reel needs; calling again with the same list costs nothing, and calling
 *  with another one lets go of whatever was left of the first. */
export function prepare(names: string[] = list) {
  if (names !== list) {
    list = names;
    loading = undefined;
    // What is wanted again goes to the back of the queue for the door.
    for (const n of names) {
      const b = buffers.get(n);
      if (b) buffers.delete(n), buffers.set(n, b);
    }
  }
  if (!enabled || !window.AudioContext) return;
  return (loading ??= (async () => {
    // Four at a time keeps decoding from stalling a tablet.
    const queue = names.filter((n) => !buffers.has(n));
    await Promise.all(
      [0, 1, 2, 3].map(async () => {
        for (let name = queue.shift(); name && list === names; name = queue.shift()) await bring(name);
      }),
    );
  })());
}

type Spot = { x: number; y: number; z: number };
type Voice = { s: AudioBufferSourceNode; g: GainNode };
export function mixer() {
  const live = new Set<AudioBufferSourceNode>();
  const ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  let home = ctx,
    track: Cue | undefined,
    trackAt = 0,
    clock = 0,
    grid = 0,
    pace = speed, // what the grid was laid out for
    layer: Voice | undefined,
    playing: Voice | undefined,
    tension = 0,
    level = 1,
    held = 0,
    last: Record<string, number> = {};
  const wanted: Record<Bed, number> = { hall: 0, flame: 0, river: 0, night: 0 };
  let bedding: Partial<Record<Bed, Voice>> = {};

  function start(name: string, to: AudioNode, gain: number, o: { rate?: number; loop?: number; at?: number; offset?: number } = {}) {
    const buf = buffers.get(name);
    if (!ctx || !buf || !enabled || document.hidden) return;
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = buf;
    s.playbackRate.value = (o.rate ?? 1) * speed;
    running.set(s, o.rate ?? 1);
    g.gain.value = gain;
    let offset = o.offset ?? 0;
    if (o.loop) {
      s.loop = true;
      s.loopStart = LEAD;
      s.loopEnd = LEAD + o.loop;
      offset = LEAD + (offset % o.loop);
    }
    s.connect(g).connect(to);
    s.onended = () => {
      live.delete(s);
      running.delete(s);
      g.disconnect();
    };
    live.add(s);
    s.start(Math.max(ctx.currentTime, o.at ?? 0), Math.min(offset, buf.duration - 0.01));
    return { s, g };
  }
  function fade(v: Voice | undefined, to: number, time: number, stop = false, at?: number) {
    if (!v || !ctx || v.s.context !== ctx) return;
    const t = Math.max(at ?? 0, ctx.currentTime);
    time /= speed;
    v.g.gain.setTargetAtTime(to, t, time / 3);
    if (stop) v.s.stop(t + time * 2);
  }
  function begin(name: Cue, attack: number, at: number, offset = 0) {
    const loop = cues[name] * BEAT;
    playing = start(name, desk!.music, attack ? 0 : level, { loop, at, offset });
    if (attack && playing) playing.g.gain.setTargetAtTime(level, at, attack / 3 / speed);
    layer = undefined;
    if (name === "explore") {
      layer = start("danger", desk!.music, 0, { loop: cues.danger * BEAT, at, offset });
      layer?.g.gain.setTargetAtTime(tension, at, 0.4);
    }
  }
  /** The beat goes on where it was, only faster. */
  function regrid() {
    if (pace === speed || !ctx) return;
    grid = ctx.currentTime - ((ctx.currentTime - grid) * pace) / speed;
    pace = speed;
  }
  return {
    get track() {
      return track;
    },
    /** Change cue on the next beat, or at once when the picture demands it. */
    cue(name: Cue | undefined, o: { now?: boolean; out?: number; in?: number } = {}) {
      if (name === track) return;
      track = name;
      if (!ctx || !desk) {
        trackAt = clock;
        return;
      }
      const t = ctx.currentTime + 0.03;
      regrid();
      const beat = BEAT / speed,
        at = o.now ? t : grid + Math.ceil((t - grid) / beat) * beat;
      const out = o.out ?? 0.9;
      fade(playing, 0, out, true, at);
      fade(layer, 0, out, true, at);
      playing = layer = undefined;
      trackAt = clock + (at - ctx.currentTime) * speed;
      grid = at;
      if (name) begin(name, o.in ?? 0, at);
    },
    level(v: number, time = 0.8) {
      if (v === level) return;
      level = v;
      fade(playing, v, time);
    },
    tension(v: number) {
      if (Math.abs(v - tension) < 0.02) return;
      tension = v;
      fade(layer, v, 1.1);
    },
    bed(name: Bed, v: number) {
      if (Math.abs(wanted[name] - v) < 0.01) return;
      wanted[name] = v;
      fade(bedding[name], v, 1.4);
    },
    listen(x: number, y: number, z: number, rx: number, rz: number) {
      Object.assign(ear, { x, y, z, rx, rz });
    },
    /** One-shot placed in the scene. */
    play(name: string, gain: number, at?: Spot, o: { rate?: number; wet?: number; vary?: number } = {}) {
      if (!ctx || !desk) return;
      let file: string = name;
      if (name in variants) {
        const n = variants[name as Tread];
        let i = 1 + Math.floor(Math.random() * n);
        if (i === last[name]) i = (i % n) + 1;
        last[name] = i;
        file += i;
      }
      const vary = o.vary ?? 0.05;
      const rate = (o.rate ?? 1) * (1 + (Math.random() - 0.5) * 2 * vary);
      gain *= 1 + (Math.random() - 0.5) * 3 * vary;
      const pan = ctx.createStereoPanner(),
        air = ctx.createBiquadFilter();
      air.type = "lowpass";
      air.Q.value = 0.3;
      let wet = o.wet ?? 0.4;
      if (at) {
        const dx = at.x - ear.x,
          dy = at.y - ear.y,
          dz = at.z - ear.z,
          d = Math.hypot(dx, dy, dz) || 1;
        pan.pan.value = Math.max(-0.85, Math.min(0.85, ((dx * ear.rx + dz * ear.rz) / d) * 0.85));
        air.frequency.value = 1400 + 17000 * Math.exp(-d / 11);
        gain /= 1 + (d / 5) ** 1.6;
        wet *= 1 + d / 9;
      } else air.frequency.value = 19000;
      air.connect(pan);
      pan.connect(desk.sfx);
      const send = ctx.createGain();
      send.gain.value = Math.min(1.4, wet);
      pan.connect(send).connect(desk.room);
      const v = start(file, air, gain, { rate });
      if (!v) return;
      const done = v.s.onended as () => void;
      v.s.onended = () => {
        done();
        pan.disconnect();
        send.disconnect();
      };
    },
    /** Dialogue leads: music and ambience step back for exactly its length. */
    say(line: string, gain = 1) {
      const length = buffers.get("say_" + line)?.duration ?? 1.5;
      if (desk && ctx && start("say_" + line, desk.voice, gain)) {
        const g = desk.duck.gain,
          t = ctx.currentTime;
        g.cancelScheduledValues(t);
        g.setTargetAtTime(0.34, t, 0.05);
        g.setTargetAtTime(1, t + length / speed, 0.35 / speed);
      }
      return length;
    },
    /** How much the current space answers back. */
    space(v: number) {
      if (desk && ctx) desk.room.gain.setTargetAtTime(v * 0.9, ctx.currentTime, 0.25);
    },
    /** 0 clear, 1 underwater: used while time is stretched. */
    haze(v: number) {
      if (v === held || !desk || !ctx) return;
      held = v;
      desk.haze.frequency.setTargetAtTime(v ? 20000 * 0.05 ** v : 20000, ctx.currentTime, v ? 0.05 : 0.18);
    },
    update(dt: number) {
      clock += dt;
      if (!enabled || !ctx || !desk) return;
      regrid();
      if (!loading) void prepare();
      if (home !== ctx) {
        // Sound was switched off and on: pick the score up where it would be.
        home = ctx;
        playing = layer = undefined;
        bedding = {};
        held = 0;
        grid = ctx.currentTime;
        const past = clock - trackAt;
        if (track && (cues[track] || past < 30)) begin(track, 0.5, ctx.currentTime + 0.03, Math.max(0, past));
      }
      if (track && !playing && buffers.has(track) && clock - trackAt < 1.5) begin(track, 0.2, ctx.currentTime + 0.03, Math.max(0, clock - trackAt));
      for (const name of Object.keys(beds) as Bed[])
        if (!bedding[name] && buffers.has(name)) {
          bedding[name] = start(name, desk.bed, 0, { loop: beds[name] });
          fade(bedding[name], wanted[name], 1.4);
        }
    },
    pause(hidden: boolean) {
      if (hidden) void ctx?.suspend();
      else if (enabled) void ctx?.resume();
    },
    stop() {
      if (desk && ctx) {
        desk.haze.frequency.value = 20000;
        desk.duck.gain.cancelScheduledValues(0);
        desk.duck.gain.value = 1;
      }
      for (const s of live) {
        running.delete(s);
        try {
          s.stop();
          s.disconnect();
        } catch {
          // Scheduled but never started.
        }
      }
      live.clear();
      last = {};
    },
  };
}
export type Mixer = ReturnType<typeof mixer>;
