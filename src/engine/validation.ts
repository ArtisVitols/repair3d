import type { RepairProcedure } from '../types'
import { componentOf, NEW, partName, PROCEDURES, REMOVAL } from '../vehicles/audi/a4-b6'
import { restOf } from './animation/channels'
import { evaluate, ownedChannels } from './animation/timeline'

export interface Issue { text: string; /** Step that puts it right. */ step?: number; level: 'bad' | 'warn' }
const OPEN: Partial<Record<string, string>> = {
  oil_sump: 'There is not enough oil in the engine.', oil_drain: 'Oil is still running out of the drain hole.', brake_open: 'The brake hydraulics are open.', brake_fluid: 'The brake fluid reservoir is not filled.', steering_open: 'The steering hydraulics are open.', steering_fluid: 'The steering reservoir is not filled.', belt_slack: 'The belt is not under tension.', lift: 'The car is still raised.', handbrake: 'The handbrake is still applied.', hood: 'The bonnet is still open.', engine_run: 'The engine is still running.', spring_rl: 'The rear left spring is still under the force of the compressor.', spring_rr: 'The rear right spring is still under the force of the compressor.', axle_rl: 'The jack still stands below the axle.', axle_rr: 'The jack still stands below the axle.',
}
/** Assembly after only those steps the user has completed. Skipped steps leave their parts where they were. */
export function stateOf(p: RepairProcedure, done: Record<string, true>) { const steps = p.steps.filter((s) => done[s.id]); return steps.length ? evaluate({ ...p, steps }, steps.length - 1, Infinity) : evaluate({ ...p, steps: [{ ...p.steps[0], actions: [] }] }, 0, Infinity) }

/** Completion check: what is still missing, open or untested. Empty when the job can be called finished. */
export function validate(p: RepairProcedure, done: Record<string, true>, finished: Record<string, true> = {}): Issue[] {
  const s = stateOf(p, done), out: Issue[] = [], fits = (ids: string[]) => { const i = p.steps.findIndex((x) => !done[x.id] && x.actions.some((a) => (a.to ?? (/INSTALL|SCREW_IN|CONNECT/.test(a.type) && a.type !== 'DISCONNECT' ? 0 : 1)) < 0.02 && a.targets.some((t) => ids.includes(t)))); return i < 0 ? undefined : i }
  const seen = new Set<string>()
  for (const [id, v] of Object.entries(s.removed)) {
    if (p.equipment?.includes(id)) {
      if (v < 0.98) { const i = p.steps.findIndex((x) => !done[x.id] && x.actions.some((a) => a.type === 'REMOVE_COMPONENT' && a.targets.includes(id))); out.push({ level: 'bad', text: `Still attached: ${partName(id)}.`, step: i < 0 ? undefined : i }) }
      continue
    }
    const base = id.replace(NEW, ''), other = id === base ? id + NEW : base
    if (v < 0.02 || seen.has(base) || (s.removed[other] !== undefined ? s.removed[other] : id === base ? 1 : 0) < 0.02 || /trim_clip|plenum_debris|intake_soot/.test(id) || (!REMOVAL[id]?.tray && !componentOf(base)?.required)) continue
    seen.add(base)
    const swap = p.replaces?.includes(base) && s.removed[base] >= 0.98
    out.push({ level: 'bad', text: swap ? `The new part is not fitted: ${partName(base)}.` : componentOf(base)?.required ?? `Not fitted: ${partName(base)}.`, step: fits([id, other]) })
  }
  for (const c of ownedChannels(p)) { const v = s.channels[c] ?? restOf(c), t = OPEN[c]; if (t && Math.abs(v - restOf(c)) > 0.06) { const i = p.steps.findIndex((x) => !done[x.id] && x.actions.some((a) => a.channel === c && Math.abs((a.to ?? 1) - restOf(c)) < 0.06)); out.push({ level: 'bad', text: t, step: i < 0 ? undefined : i }) } }
  p.steps.forEach((x, i) => { if (x.critical && !done[x.id]) out.push({ level: 'bad', text: `Check not done: ${x.title}.`, step: i }) })
  const skipped = p.steps.filter((x) => !done[x.id] && !x.critical).length
  if (skipped && !out.length) out.push({ level: 'warn', text: `${skipped} ${skipped === 1 ? 'step was' : 'steps were'} skipped.`, step: p.steps.findIndex((x) => !done[x.id]) })
  for (const id of p.pairedWith ?? []) if (!finished[id]) out.push({ level: 'warn', text: `The other wheel of the axle is still to be done: ${PROCEDURES.find((x) => x.id === id)?.title ?? id}.` })
  return out
}
