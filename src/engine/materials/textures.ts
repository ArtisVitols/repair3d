import * as THREE from 'three'

/**
 * Surface detail baked in Blender by scripts/blender/textures.py. `tile` is the real size of one repeat in metres;
 * model UVs are metric, so grain, weave and casting texture appear at their true scale.
 * Only the paint flakes are enlarged (three times), as real ones are far smaller than a pixel.
 */
export const SURFACES = {
  grain: 0.036, leather: 0.03, moulded: 0.02, cast: 0.045, spangle: 0.1, brushed: 0.04, foam: 0.045, flake: 0.09, peel: 0.16,
  cloth: 0.0208, cloth_flat: 0.0192, carpet: 0.03, headliner: 0.024, prism: 0.032, sidewall: 1, tread: 1,
} as const
/** Slopes stored amplified by the bake (`gain` in textures.py); divided out through normalScale. */
export const SHALLOW: Partial<Record<SurfaceName, number>> = { peel: 60, brushed: 10 }
export type SurfaceName = keyof typeof SURFACES
export interface Surface { normal: THREE.Texture; orm: THREE.Texture }

const cache = new Map<SurfaceName, Surface>()
const FLAT = new Uint8Array([128, 128, 255, 255]), WHITE = new Uint8Array([255, 255, 255, 255])
let pending: Promise<unknown>[] = []

/** The texture works at once with a neutral pixel and gets its image when the download is complete. */
function load(file: string, repeat: number, neutral: Uint8Array): THREE.Texture {
  const t = new THREE.Texture()
  t.image = neutralImage(neutral)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.setScalar(repeat)
  t.anisotropy = 4
  t.colorSpace = THREE.NoColorSpace
  t.needsUpdate = true
  if (typeof document === 'undefined') return t
  pending.push(new THREE.ImageLoader().loadAsync(`${import.meta.env.BASE_URL}textures/${file}.jpg`).then((img) => { t.dispose(); t.image = img; t.needsUpdate = true }, () => console.warn(`[textures] ${file} is missing; the surface stays smooth`)))
  return t
}
function neutralImage(px: Uint8Array): HTMLCanvasElement | { data: Uint8Array; width: number; height: number } {
  if (typeof document === 'undefined') return { data: px, width: 1, height: 1 }
  const c = document.createElement('canvas'); c.width = c.height = 1
  const g = c.getContext('2d')!; g.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; g.fillRect(0, 0, 1, 1)
  return c
}

export function surface(name: SurfaceName): Surface {
  let s = cache.get(name)
  if (!s) { const r = 1 / SURFACES[name]; s = { normal: load(`${name}_n`, r, FLAT), orm: load(`${name}_o`, r, WHITE) }; cache.set(name, s) }
  return s
}
/** Resolves when every texture requested so far has arrived (or failed). */
export const texturesReady = () => { const p = pending; pending = []; return Promise.all(p) }
