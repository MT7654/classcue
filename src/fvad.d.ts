declare module "@echogarden/fvad-wasm" {
  interface DetectorModule {
    HEAP16: Int16Array;
    _fvad_new(): number;
    _fvad_free(handle: number): void;
    _fvad_set_mode(handle: number, mode: number): number;
    _fvad_set_sample_rate(handle: number, rate: number): number;
    _fvad_process(handle: number, input: number, samples: number): number;
    _malloc(bytes: number): number;
    _free(pointer: number): void;
  }
  export default function create(options: {wasmBinary: Uint8Array}): Promise<DetectorModule>;
}

