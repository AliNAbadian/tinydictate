// Packaged AudioWorklet for local mono PCM capture. It never outputs microphone
// audio or sends it over the network. A capture epoch prevents old samples
// buffered before switching fields from entering the next ASR segment.
class TinyDictatePcmProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.epoch = options.processorOptions?.epoch ?? 0;
    this.enabled = options.processorOptions?.enabled ?? true;
    this.batchSize = Math.max(1, Math.round(sampleRate / 10));
    this.buffer = new Float32Array(this.batchSize);
    this.offset = 0;
    this.port.onmessage = ({ data }) => {
      if (data.type !== 'capture') return;
      this.epoch = data.epoch;
      this.enabled = data.enabled;
      this.offset = 0;
    };
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!this.enabled || !input?.length) return true;
    let position = 0;
    while (position < input.length) {
      const count = Math.min(input.length - position, this.batchSize - this.offset);
      this.buffer.set(input.subarray(position, position + count), this.offset);
      position += count;
      this.offset += count;
      if (this.offset === this.batchSize) {
        const samples = this.buffer;
        this.buffer = new Float32Array(this.batchSize);
        this.offset = 0;
        this.port.postMessage({ epoch: this.epoch, samples }, [samples.buffer]);
      }
    }
    return true;
  }
}
registerProcessor('tinydictate-pcm', TinyDictatePcmProcessor);
