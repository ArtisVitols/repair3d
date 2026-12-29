import * as THREE from 'three'

/** Small procedural, licence-free detail textures. UVs in the asset pipeline are metric (1 unit = 1 m). */
type HeightFn = (x: number, y: number, n: number) => number

function rand(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function normalFromHeight(n: number, height: HeightFn, strength: number, repeatPerMetre: number) {
  const h = new Float32Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x, y, n)
  const d = new Uint8Array(n * n * 4)
  const at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength
      const l = Math.hypot(dx, dy, 1)
      const i = (y * n + x) * 4
      d[i] = (dx / l) * 127 + 128
      d[i + 1] = (dy / l) * 127 + 128
      d[i + 2] = (1 / l) * 127 + 128
      d[i + 3] = 255
    }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.repeat.setScalar(repeatPerMetre)
  t.needsUpdate = true
  return t
}

/** Smooth tileable value noise. */
function noise(n: number, cells: number, seed: number) {
  const r = rand(seed)
  const g = Array.from({ length: cells * cells }, r)
  return (x: number, y: number) => {
    const u = (x / n) * cells, v = (y / n) * cells
    const i = Math.floor(u), j = Math.floor(v)
    const f = (t: number) => t * t * (3 - 2 * t)
    const a = f(u - i), b = f(v - j)
    const p = (k: number, l: number) => g[((l + cells) % cells) * cells + ((k + cells) % cells)]
    return (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b
  }
}

let cache: ReturnType<typeof create> | null = null
function create() {
  const N = 128
  const n1 = noise(N, 32, 11), n2 = noise(N, 64, 23)
  const flakes = rand(5)
  const fl = Array.from({ length: N * N }, flakes)
  return {
    /** leather-like grain on soft-touch trim */
    grain: normalFromHeight(N, (x, y) => n1(x, y) * 0.7 + n2(x, y) * 0.5, 1.5, 22),
    /** woven seat cloth */
    fabric: normalFromHeight(N, (x, y, n) => Math.sin((x / n) * Math.PI * 32) * Math.sin((y / n) * Math.PI * 32) * 0.5 + n2(x, y) * 0.35, 1.3, 16),
    /** needle-felt carpet */
    carpet: normalFromHeight(N, (x, y) => n2(x, y), 3, 14),
    /** orange-peel free metallic flake sparkle */
    flake: normalFromHeight(N, (x, y, n) => fl[y * n + x], 0.18, 60),
    /** closed-cell foam moisture barrier */
    foam: normalFromHeight(N, (x, y) => n1(x, y), 1.2, 10),
    /** faint sheet-metal undulation */
    galv: normalFromHeight(N, (x, y) => noise(N, 12, 7)(x, y), 0.35, 5),
  }
}
export const textures = () => (cache ??= create())
