// Injected before the page loads: listens at the speakers without altering playback.
window.peak = 0;
window.cues = 0;
{
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode && !this.tapped) {
      this.tapped = true;
      const a = this.context.createAnalyser(),
        data = new Float32Array(2048);
      connect.call(this, a);
      const timer = setInterval(() => {
        if (a.context.state === "closed") return clearInterval(timer);
        a.getFloatTimeDomainData(data);
        for (const f of data) window.peak = Math.max(window.peak, Math.abs(f));
      }, 32);
    }
    return connect.call(this, target, ...rest);
  };
  // Music and ambience run for ten seconds or more; one-shots do not.
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.duration > 10) window.cues++;
    return start.apply(this, args);
  };
}
