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

// Decode one locally mixed reel. Keep the film clock when audio is unavailable.
let reel: AudioBuffer | undefined;
let loading: Promise<void> | undefined;
export function prepare() {
  const a = ctx;
  if (!a || reel) return;
  return (loading ??= fetch("/audio/moon.mp3")
    .then((r) => {
      if (!r.ok) throw Error("audio " + r.status);
      return r.arrayBuffer();
    })
    .then((bytes) => a.decodeAudioData(bytes))
    .then((buffer) => {
      reel = buffer;
    })
    .catch((err) => {
      // Retain the settled request to avoid retrying on every animation frame.
      console.warn("劇伴を読み込めません", err);
    }));
}
export function soundtrack() {
  let source: AudioBufferSourceNode | undefined;
  let origin = 0;
  function pause() {
    if (source) {
      source.stop();
      source.disconnect();
      source = undefined;
    }
  }
  document.addEventListener("visibilitychange", pause);
  return {
    sync(time: number) {
      if (!enabled || !ctx || ctx.state !== "running") {
        pause();
        return;
      }
      if (!reel) {
        void prepare();
        return;
      }
      if (
        source?.context !== ctx ||
        Math.abs(ctx.currentTime - origin - time) > 0.18
      ) {
        pause();
        if (time >= reel.duration) return;
        source = ctx.createBufferSource();
        source.buffer = reel;
        const level = ctx.createGain();
        source.connect(level).connect(ctx.destination);
        origin = ctx.currentTime - time;
        source.start(0, time);
      }
    },
    stop() {
      document.removeEventListener("visibilitychange", pause);
      pause();
    },
  };
}
