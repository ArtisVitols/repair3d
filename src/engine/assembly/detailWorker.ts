import { MeshoptSimplifier } from 'meshoptimizer'
/** Request: triangle list with positions and, per vertex, normal and baked shadow. Answer: one shorter triangle list per permitted error, over the same vertices. */
export interface DetailJob { id: number; index: Uint32Array; position: Float32Array; look: Float32Array; errors: number[] }
export interface DetailResult { id: number; levels: Uint32Array[] }

self.onmessage = async ({ data }: MessageEvent<DetailJob>) => {
  await MeshoptSimplifier.ready
  let index = data.index
  // shading gives a shorter list away sooner than its outline: weights of 1 and more keep highlights and baked shadows in place
  const levels = data.errors.map((e) => (index = MeshoptSimplifier.simplifyWithAttributes(index, data.position, 3, data.look, 4, [1.5, 1.5, 1.5, 1], null, 3 * 40, e, ['ErrorAbsolute'])[0]))
  self.postMessage({ id: data.id, levels } satisfies DetailResult, { transfer: levels.map((l) => l.buffer as ArrayBuffer) })
}
