import create from "@echogarden/fvad-wasm";
import detectorUrl from "@echogarden/fvad-wasm/fvad.wasm?url";

export async function speechDetector() {
  const bytes = await (await fetch(detectorUrl)).arrayBuffer();
  const api = await create({wasmBinary: new Uint8Array(bytes)});
  const handle = api._fvad_new();
  const input = api._malloc(320);
  if (!handle || !input) throw Error("Speech detector unavailable");
  api._fvad_set_sample_rate(handle, 16000);
  api._fvad_set_mode(handle, 3);
  let phase = 0, count = 0, sum = 0, used = 0, last = false;
  return {
    detect(data: Float32Array, rate: number) {
      let any = false, complete = false;
      // The detector accepts 10 ms of 16 kHz mono. Only its scratch buffer is
      // resampled. The evidence and upload keep the original microphone timing.
      for (const sample of data) {
        sum += sample; count++; phase += 16000;
        while (phase >= rate) {
          const averaged = count ? sum / count : sample;
          api.HEAP16[(input >> 1) + used++] = Math.round(Math.max(-1, Math.min(1, averaged)) * 32767);
          phase -= rate; count = 0; sum = 0;
          if (used === 160) {
            last = api._fvad_process(handle, input, used) === 1;
            any ||= last; used = 0; complete = true;
          }
        }
      }
      return complete ? any : last;
    },
    close() { api._free(input); api._fvad_free(handle); },
  };
}

