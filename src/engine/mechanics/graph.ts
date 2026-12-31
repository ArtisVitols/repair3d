import type { RepairProcedure } from '../../types'
import { ATTACHED, COMPONENTS, fitsHeadlight, partName, REMOVAL } from '../../vehicles/audi/a4-b6'
import { evaluate, stepDuration } from '../animation/timeline'
import { movementOf } from './movement'

/**
 * What holds what. `ATTACHED` lists for every bolt, clip and plug the parts it touches in the assembled car; it is
 * measured on the models by `npm run plan:graph`. Everything else is worked out from it.
 */
export interface MechanicalNode { id: string; parent: string | null; /** bolts, nuts and clips that hold it */ fasteners: string[]; /** plugs on it */ connections: string[]; /** things it holds itself, for a fastener */ holds: string[] }

const plain = (id: string) => id.replace('__new', '')
const held = new Map<string, string[]>()
for (const [f, l] of Object.entries(ATTACHED)) for (const x of l) (held.get(x) ?? held.set(x, []).get(x)!).push(f)
const parentOf = new Map(COMPONENTS.map((c) => [c.id, c.parent]))
const isPlug = (id: string) => /connector_|_plug$|__plug/.test(id)

export function nodeInfo(id: string): MechanicalNode {
  const b = plain(id), l = held.get(b) ?? []
  return { id, parent: parentOf.get(b) ?? null, fasteners: l.filter((x) => !isPlug(x)), connections: l.filter(isPlug), holds: ATTACHED[b] ?? [] }
}
/** Bolts and plugs that touch a part without holding it. */
export const TOUCHES_ONLY: { fastener: RegExp; part: RegExp; why: string }[] = [
  { fastener: /trim_screw_4$/, part: /trim_strip$/, why: 'the screw sits behind the strip and comes after it' },
  { fastener: /connector_switch$/, part: /pull_handle$/, why: 'the plug belongs to the switch next to it' },
  { fastener: /frame_bolt_\d|connector_(motor|speaker)$/, part: /moisture_barrier$|bolt_cap$/, why: 'reached through openings in the barrier, or covered by the cap' },
  { fastener: /connector_speaker$/, part: /window_motor$/, why: 'the lead passes the motor' },
  { fastener: /fog_bolt_\d/, part: /fog_grille/, why: 'the grille covers the bolts of the lamp' },
  { fastener: /connector_brake_light$/, part: /tailgate_trim_upper$/, why: 'the plug belongs to the lamp behind the trim' },
  { fastener: /drain_plug$/, part: /undertray$/, why: 'the tray lies below the sump' },
  { fastener: /guide_pin_\d$/, part: /pin_cap_\d$/, why: 'the cap covers the pin' },
  { fastener: /carrier_bolt_\d$/, part: /pad_inner$|caliper$/, why: 'the bolts hold the carrier, which stays' },
  { fastener: /bleed_screw$/, part: /bleed_cap$/, why: 'the cap covers the nipple' },
  { fastener: /motor_range$/, part: /cover_high$/, why: 'the levelling motor sits next to the cover' },
  { fastener: /__(b_ballast_screw_\d|b_motor_cap(_screw)?|b_lead_plug|k_plug)$/, part: /b_cover$/, why: 'the ballast is screwed to this cover and comes off with it' },
  { fastener: /brake_light_clip_\d$/, part: /brake_light_upper$/, why: 'the lamp is pulled out of the tailgate together with its clips' },
  { fastener: /holder_turn$/, part: /motor_cap$/, why: 'neighbours on the back of the lamp' },
]
/** Progress of a fastener from which it no longer holds anything. */
export const freeAt = (id: string) => { const r = REMOVAL[id]; return r ? (r.turns ? 0.7 * (r.via[0]?.at ?? 0.5) : (r.via[0]?.at ?? 0.5) * 0.5) : 0 }
const carried = (id: string, by: string): boolean => { let x: string | undefined = id; for (let i = 0; x && i < 6; i++) { if (plain(x) === plain(by)) return true; x = REMOVAL[x]?.follows ?? REMOVAL[x]?.joins ?? (x.includes('__') && x !== by ? x.slice(0, x.lastIndexOf('__')) : undefined) } return false }

/** Bolts, clips and plugs that still hold `id` to something that stays behind. Empty when it may come off. */
export function blockedBy(id: string, removed: Record<string, number>, present: (id: string) => boolean = () => true): string[] {
  const n = nodeInfo(id)
  return [...n.fasteners, ...n.connections].filter((f) => {
    if (!REMOVAL[f] || !present(f)) return false
    if (TOUCHES_ONLY.some((t) => t.fastener.test(f) && t.part.test(plain(id)))) return false
    if (carried(f, id)) return false                                   // stays on the part and comes with it
    const rest = (ATTACHED[f] ?? []).filter((x) => x !== plain(id))
    if (rest.length && rest.every((x) => carried(x, id))) return false      // joins only parts that come off together; a bolt that touches nothing else goes into the body
    const now = Math.max(removed[f] ?? 0, removed[`${f}__new`] ?? 0)
    return now < freeAt(f) - 0.02 && (removed[f] ?? 0) < freeAt(f) - 0.02
  })
}
export interface Violation { step: string; index: number; part: string; blockers: string[]; text: string }
/** Goes through a job and reports parts that leave while something still holds them. */
export function checkSequence(p: RepairProcedure, present: (id: string) => boolean = (id) => fitsHeadlight(id, p.headlight?.[0] ?? 'halogen')): Violation[] {
  const out: Violation[] = []
  p.steps.forEach((s, index) => {
    for (const a of s.actions) if (/REMOVE_COMPONENT|DISCONNECT/.test(a.type)) for (const id of a.targets) {
      const r = REMOVAL[id]; if (!r?.tray || (a.to ?? 1) <= (r.via.at(-1)?.at ?? 0)) continue
      const st = evaluate(p, index, Math.min(stepDuration(s), a.at + 0.01)), was = st.removed[id] ?? 0
      if (was > 0.5) continue
      const blockers = blockedBy(id, st.removed, present)
      if (blockers.length) out.push({ step: s.id, index, part: id, blockers, text: `${partName(id)} comes off while ${blockers.map(partName).join(', ')} still ${blockers.length > 1 ? 'hold' : 'holds'} it` })
    }
  })
  return out
}
export const kindOf = (id: string) => (REMOVAL[id] ? movementOf(id, REMOVAL[id]) : null)
