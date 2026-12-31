/** Headlight builds of the A4 up to 10.2004. The workshop manual has a chapter of its own for each. */
export type HeadlightType = 'halogen' | 'xenon' | 'bixenon'
export const HEADLIGHT_TYPES: HeadlightType[] = ['halogen', 'xenon', 'bixenon']
export const HEADLIGHT_NAME: Record<HeadlightType, string> = { halogen: 'Halogen', xenon: 'Xenon', bixenon: 'Bi-Xenon' }
export const HEADLIGHT_NOTE: Record<HeadlightType, string> = {
  halogen: 'H7 projector for dipped beam, H7 reflector for main beam. Two rear covers.',
  xenon: 'D1S gas discharge bulb for dipped beam, H7 reflector for main beam. Ballast under the housing, two rear covers.',
  bixenon: 'D1S gas discharge bulb with a moving shield for dipped and main beam, plus the H7 main beam. One wide rear cover that carries the ballast.',
}
const H = '(headlight_[lr](?:__new)?__)'
/** Parts that only some builds have. A headlight never shows parts of two builds. */
const ONLY: [RegExp, HeadlightType[]][] = [
  [new RegExp(`^${H}(bulb_low|plug_low|spring_low|cover_low|bowl|shield|frame|projector_lens|holder_side|bulb_side|label)$`), ['halogen']],
  [new RegExp(`^${H}(housing|bezel|cover_high|cover_clip_high|cover_clip_low|motor_range|vent_2)$`), ['halogen', 'xenon']],
  [/^(connector_headlight|headlight_loom)_[lr]$/, ['halogen', 'xenon']],
  [new RegExp(`^${H}x_`), ['xenon']],
  [new RegExp(`^${H}b_`), ['bixenon']],
  [/^(connector_headlight|headlight_loom)_b_[lr]$/, ['bixenon']],
  [new RegExp(`^${H}k_`), ['xenon', 'bixenon']],
]
const cache = new Map<string, HeadlightType[] | null>()
/** Builds a part belongs to; null for parts that every car has. Accepts node ids of old and new headlights. */
export function buildsOf(id: string): HeadlightType[] | null {
  let v = cache.get(id)
  if (v === undefined) { const k = id.replace(/@[a-z]+/, '').replace(/__new$/, ''); v = /headlight/.test(k) ? ONLY.find(([r]) => r.test(k))?.[1] ?? null : null; cache.set(id, v) }
  return v
}
export const fitsHeadlight = (id: string, type: HeadlightType) => { const b = buildsOf(id); return !b || b.includes(type) }
export const plugOf = (s: string, t: HeadlightType) => (t === 'bixenon' ? `connector_headlight_b_${s}` : `connector_headlight_${s}`)
/** Makes the complete spare headlight `headlight_l__new`. Call after the base car and again after the xenon parts were added, before loose spares. */
export function addSpareHeadlights(rig: { nodes: Map<string, { object: { userData: Record<string, unknown> } }>; cloneUnit: (id: string, from: string, to: string) => void }, xenon: boolean) {
  for (const s of ['l', 'r']) {
    const from = `headlight_${s}`, to = `${from}__new`
    if (!xenon) { rig.cloneUnit(from, from, to); continue }
    for (const [id, n] of [...rig.nodes]) if (/__[xbk]_/.test(id) && !id.startsWith(to) && [from, `${from}__optics`].includes(n.object.userData.attach as string)) rig.cloneUnit(id, from, to)
  }
}
