/* tslint:disable */
/* eslint-disable */
export function init_panic_hook(): void;
export function add(a: number, b: number): number;
export function greet(name: string): string;
export class RayCaster {
  free(): void;
  [Symbol.dispose](): void;
  constructor(vertices: Float32Array, indices: Uint32Array);
  cast_rays_batch(ray_origins: Float32Array, ray_directions: Float32Array): Float32Array;
  cast_ray(origin_x: number, origin_y: number, origin_z: number, direction_x: number, direction_y: number, direction_z: number): Float32Array;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly __wbg_raycaster_free: (a: number, b: number) => void;
  readonly raycaster_new: (a: number, b: number, c: number, d: number) => number;
  readonly raycaster_cast_rays_batch: (a: number, b: number, c: number, d: number, e: number) => [number, number];
  readonly raycaster_cast_ray: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
  readonly add: (a: number, b: number) => number;
  readonly greet: (a: number, b: number) => [number, number];
  readonly init_panic_hook: () => void;
  readonly __wbindgen_free: (a: number, b: number, c: number) => void;
  readonly __wbindgen_malloc: (a: number, b: number) => number;
  readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_export_3: WebAssembly.Table;
  readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;
/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
