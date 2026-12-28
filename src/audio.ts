let ctx: AudioContext | undefined;
let noise: AudioBuffer;
export let enabled = true;
export function toggle() {
  enabled = !enabled;
  if (enabled) unlock();
  else {
    void ctx?.close();
    ctx = undefined;
  }
}
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    try {
      ctx = new AudioContext();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      enabled = false;
      return;
    }
  }
  void ctx.resume();
}
export function hit(
  hz = 620,
  len = 0.08,
  level = 0.07,
  delay = 0,
  wind = false,
  end = hz * 0.72,
) {
  const a = ctx;
  if (!a || !enabled) return;
  const t = a.currentTime + delay,
    g = a.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + Math.min(0.02, len * 0.1));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(a.destination);
  const source = wind ? a.createBufferSource() : a.createOscillator();
  let freq: AudioParam;
  if (source instanceof AudioBufferSourceNode) {
    source.buffer = noise;
    source.loop = true;
    const filter = a.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 2;
    source.connect(filter).connect(g);
    freq = filter.frequency;
  } else {
    source.connect(g);
    freq = source.frequency;
  }
  freq.setValueAtTime(hz, t);
  freq.exponentialRampToValueAtTime(end, t + len);
  source.start(t);
  source.stop(t + len);
}
export function bell() {
  for (const ratio of [1, 2.03, 3.17])
    hit(750 * ratio, 3 / ratio, 0.064 / ratio, 0, false, 748 * ratio);
}

const names = [
  "search",
  "rush",
  "dawn",
  "night",
  "door",
  "steel",
  "steps",
  "gears",
  "v0",
  "thanks",
] as const;
type Sound = (typeof names)[number];
const buffers = new Map<Sound, AudioBuffer>();
let loading: Promise<void> | undefined;
export function prepare() {
  const a = ctx;
  if (!a) return;
  return (loading ??= Promise.all(
    names.map(async (name) => {
      try {
        const r = await fetch("/audio/" + name + ".mp3");
        if (!r.ok) throw Error(String(r.status));
        buffers.set(name, await a.decodeAudioData(await r.arrayBuffer()));
      } catch (err) {
        console.warn(name, err);
      }
    }),
  ).then(() => {}));
}
export function soundtrack() {
  const sources = new Set<AudioBufferSourceNode>();
  function play(name: Sound, volume: number, loop = false) {
    const a = ctx,
      buf = buffers.get(name);
    if (!a || !enabled || !buf || document.hidden) return;
    const s = a.createBufferSource(),
      g = a.createGain();
    g.gain.value = volume;
    s.buffer = buf;
    s.loop = loop;
    s.connect(g).connect(a.destination);
    s.onended = () => sources.delete(s);
    sources.add(s);
    s.start();
    return { s, g };
  }
  let bed: ReturnType<typeof play>, music: ReturnType<typeof play>;
  let track: Sound | undefined;
  function sync(name: Sound, gain: number, outdoors: boolean) {
    if (!enabled || !ctx) return;
    if (!loading) void prepare();
    if (bed?.s.context !== ctx) bed = play("night", 0.21, true);
    if (bed)
      bed.g.gain.setTargetAtTime(outdoors ? 0.51 : 0.19, ctx.currentTime, 0.4);
    if (track !== name || music?.s.context !== ctx) {
      if (music && music.s.context === ctx) {
        music.g.gain.setTargetAtTime(0, ctx.currentTime, 0.19);
        music.s.stop(ctx.currentTime + 1);
      }
      track = name;
      music = play(name, 0, name !== "dawn");
    }
    music?.g.gain.setTargetAtTime(gain, ctx.currentTime, 0.24);
  }
  function visibility() {
    if (document.hidden) void ctx?.suspend();
    else if (enabled) void ctx?.resume();
  }
  document.addEventListener("visibilitychange", visibility);
  return {
    play,
    sync,
    stop() {
      document.removeEventListener("visibilitychange", visibility);
      for (const s of sources) {
        s.disconnect();
        s.stop();
      }
      sources.clear();
    },
  };
}
