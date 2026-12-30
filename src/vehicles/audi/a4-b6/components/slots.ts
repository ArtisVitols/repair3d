import type { Vec3 } from '../../../../types'
import { holderById } from '../assemblies/workbay'
/** Place `i` of `n` in a foam holder; the row runs along the longer side. */
export const slot = (holder: string, i: number, n: number): Vec3 => { const h = holderById(holder); return [h.center[0], h.center[1] + h.size[1] / 2 + 0.004, h.center[2] + (n > 1 ? (i / (n - 1) - 0.5) * (h.size[2] - 0.05) : 0)] }
