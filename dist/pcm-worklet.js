// Batch small browser audio frames before passing them to the recognizer.
class MicrophonePCM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunk = new Float32Array(2048);
    this.used = 0;
  }
  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    let offset = 0;
    while (offset < input.length) {
      const length = Math.min(this.chunk.length - this.used, input.length - offset);
      this.chunk.set(input.subarray(offset, offset + length), this.used);
      this.used += length;
      offset += length;
      if (this.used === this.chunk.length) {
        this.port.postMessage(this.chunk, [this.chunk.buffer]);
        this.chunk = new Float32Array(2048);
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor('microphone-pcm', MicrophonePCM);
