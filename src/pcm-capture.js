// Copy input on the audio rendering thread. UI rendering and network callbacks
// can delay delivery to the page without shortening the recorded PCM stream.
class ClassCueInput extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1024);
    this.used = 0;
  }
  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    let cursor = 0;
    while (cursor < input.length) {
      const count = Math.min(input.length - cursor, this.block.length - this.used);
      this.block.set(input.subarray(cursor, cursor + count), this.used);
      this.used += count;
      cursor += count;
      if (this.used === this.block.length) {
        this.port.postMessage(this.block, [this.block.buffer]);
        this.block = new Float32Array(1024);
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor('classcue-input', ClassCueInput);

