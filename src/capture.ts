import processorSource from "./pcm-capture.js?raw";
import { speechDetector } from "./voice-activity";

export function wav(samples: Float32Array, rate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2),
    view = new DataView(buffer);
  function label(n: number, s: string) {
    for (let i = 0; i < s.length; i++) view.setUint8(n + i, s.charCodeAt(i));
  }
  label(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  label(8, "WAVE");
  label(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  label(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++)
    view.setInt16(
      44 + i * 2,
      Math.max(-1, Math.min(1, samples[i])) * 32767,
      true,
    );
  return new Blob([buffer], { type: "audio/wav" });
}

// Use the input track's PCM clock when available. Routing a microphone through
// a second audio output clock can time-stretch a MediaStream during rate matching.
interface PcmFrame {
  timestamp: number;
  sampleRate: number;
  numberOfFrames: number;
  copyTo(output: Float32Array, options: { planeIndex: number; format: "f32-planar" }): void;
  close(): void;
}
type TrackReader = new (options: { track: MediaStreamTrack; maxBufferSize: number }) => { readable: ReadableStream<PcmFrame> };

export async function microphone(
  offset: number,
  turn: (blob: Blob, start: number, end: number) => void,
  lost: () => void,
  activity: (speaking: boolean) => void,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: false, autoGainControl: false, noiseSuppression: true },
  });
  const track = stream.getAudioTracks()[0];
  const detector = await speechDetector().catch(() => undefined);
  let stopInput = () => {};
  let closed = false;
  let elapsed = 0, start = 0, quiet = 0, voiced = 0, rate = 0;
  let frames: Float32Array[] = [], lead: Float32Array[] = [], leadSamples = 0;
  let lastSample = 0, filtered = 0;
  const levels: {time: number; level: number}[] = [];
  const onset: {end: number; duration: number}[] = [];

  function flush() {
    if (frames.length) activity(false);
    if (voiced >= 0.14) {
      const size = frames.reduce((sum, frame) => sum + frame.length, 0);
      const pcm = new Float32Array(size);
      let at = 0;
      for (const frame of frames) { pcm.set(frame, at); at += frame.length; }
      // Keep the source clock and bound upload size even with a 96 kHz input.
      const stride = Math.ceil(rate / 24000);
      const samples = stride === 1 ? pcm : new Float32Array(Math.floor(size / stride));
      if (stride > 1) {
        for (let i = 0; i < samples.length; i++) {
          let sum = 0;
          for (let j = 0; j < stride; j++) sum += pcm[i * stride + j];
          samples[i] = sum / stride;
        }
      }
      turn(wav(samples, Math.round(rate / stride)), offset + start, offset + start + size / rate);
    }
    frames = []; lead = []; leadSamples = 0; voiced = 0; quiet = 0; onset.length = 0;
  }
  function receive(data: Float32Array, sampleRate: number) {
    if (closed || !data.length) return;
    if (rate && rate !== sampleRate) flush();
    rate = sampleRate;
    const dt = data.length / rate;
    // Reject low-frequency room rumble for the level meter only. Keep the
    // unfiltered voice in the saved evidence and transcription upload.
    const alpha = Math.exp(-2 * Math.PI * 220 / rate);
    let energy = 0;
    for (const sample of data) {
      filtered = alpha * (filtered + sample - lastSample);
      lastSample = sample;
      energy += filtered * filtered;
    }
    const level = Math.sqrt(energy / data.length);
    levels.push({time: elapsed, level});
    while (elapsed - levels[0].time > 6) levels.shift();
    const sorted = levels.map(x => x.level).sort((a,b) => a-b);
    const floor = sorted[Math.floor(sorted.length * 0.22)];
    const threshold = Math.max(0.0018, floor * (frames.length ? 2.0 : 2.8));
    const speech = detector
      ? detector.detect(data, rate) && level > Math.max(.0012, floor * (frames.length ? 1.9 : 2.6))
      : level > threshold;
    if (!frames.length && speech) onset.push({end: elapsed + dt, duration: dt});
    while (onset.length && onset[0].end < elapsed - .16) onset.shift();
    const begins = !frames.length && speech && onset.reduce((sum, frame) => sum + frame.duration, 0) >= .06;
    if (begins) {
      activity(true);
      start = elapsed - leadSamples / rate;
      frames = lead;
      lead = []; leadSamples = 0;
    }
    if (frames.length || begins) {
      frames.push(data);
      // A single click or other brief sound in a pause should not restart
      // the entire end-of-turn delay. Sustained voice clears it quickly.
      quiet = speech ? Math.max(0, quiet - 3.5 * dt) : quiet + dt;
      if (speech) voiced += dt;
    } else {
      lead.push(data); leadSamples += data.length;
      while (leadSamples > rate * 0.46 && lead.length > 1) leadSamples -= lead.shift()!.length;
    }
    elapsed += dt;
    if (frames.length && (quiet >= 1.45 || elapsed - start >= 22)) flush();
  }

  try {
    const Processor = (window as typeof window & { MediaStreamTrackProcessor?: TrackReader }).MediaStreamTrackProcessor;
    let reader: ReadableStreamDefaultReader<PcmFrame> | undefined;
    if (Processor) {
      try { reader = new Processor({track, maxBufferSize: 100}).readable.getReader(); } catch { /* audio track processing unavailable */ }
    }
    if (reader) {
      const input = reader;
      let nextTimestamp: number | undefined, lastFrameAt = performance.now();
      // Some devices suspend their track completely during silence. Close the
      // last utterance even if the device sends no more silent audio buffers.
      const idle = window.setInterval(() => {
        if (frames.length && performance.now() - lastFrameAt >= 1500) flush();
      }, 150);
      stopInput = () => { window.clearInterval(idle); void input.cancel().catch(() => {}); };
      void (async () => {
        try {
          while (!closed) {
            const {value, done} = await input.read();
            if (done) break;
            try {
              const gap = nextTimestamp === undefined ? 0 : (value.timestamp - nextTimestamp) / 1e6;
              if (gap > 1.2) { flush(); elapsed += gap; }
              else if (gap > .015) receive(new Float32Array(Math.round(value.sampleRate * gap)), value.sampleRate);
              const data = new Float32Array(value.numberOfFrames);
              value.copyTo(data, {planeIndex: 0, format: "f32-planar"});
              receive(data, value.sampleRate);
              nextTimestamp = value.timestamp + data.length / value.sampleRate * 1e6;
              lastFrameAt = performance.now();
            } finally { value.close(); }
          }
        } finally { input.releaseLock(); if (!closed) lost(); }
      })().catch(() => {});
    } else {
      const ctx = new AudioContext();
      stopInput = () => { void ctx.close(); };
      await ctx.resume();
      const url = URL.createObjectURL(new Blob([processorSource], {type: "text/javascript"}));
      try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      const source = ctx.createMediaStreamSource(stream), node = new AudioWorkletNode(ctx, "classcue-input");
      node.port.onmessage = (event: MessageEvent<Float32Array>) => receive(event.data, ctx.sampleRate);
      source.connect(node); node.connect(ctx.destination);
      stopInput = () => { node.port.close(); source.disconnect(); node.disconnect(); void ctx.close(); };
    }
  } catch (error) { closed = true; stopInput(); track.stop(); detector?.close(); throw error; }
  track.onended = () => { if (!closed) lost(); };
  return {
    async setPlayback(active: boolean) {
      if (!closed) await track.applyConstraints({echoCancellation: active}).catch(() => {});
    },
    stop() {
      if (!closed) { closed = true; stopInput(); track.stop(); flush(); detector?.close(); }
      return offset + elapsed;
    },
  };
}
