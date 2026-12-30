import type { ActionType, AnimationAction, ChannelId, RepairProcedure, RepairStep } from '../../types'
import { restOf } from './channels'

/** gap: 0 = tool on the part, 1 = fully withdrawn (hidden). */
export interface ToolState { tool: string; target: string; gap: number; action: ActionType }

/** Complete description of the assembly at one instant. A pure function of (procedure, step, time). */
export interface AssemblyState {
  /** Removal progress per component: 0 installed, 1 on the bench. Missing = installed. */
  removed: Record<string, number>
  channels: Partial<Record<ChannelId, number>>
  /** Window travel at which a detached sub-assembly was taken off; it keeps that travel on the bench. */
  frozen: Record<string, number>
  opacity: Record<string, number>
  highlight: string[]
  tool: ToolState | null
  explode: Record<string, number>
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const INSTALLING = new Set<ActionType>(['SCREW_IN', 'CONNECT', 'INSTALL_COMPONENT'])
const TOGETHER = new Set<ActionType>(['REMOVE_COMPONENT', 'INSTALL_COMPONENT', 'LIFT', 'SLIDE', 'TRANSLATE', 'ROTATE'])
/** Share of a tool action spent approaching (removal) or withdrawing (installation). */
const LEAD = 0.22
/** A fastener is out of its thread at this removal progress. */
export const THREAD_END = 0.5
/** Sub-assemblies whose window travel is frozen while they are off the car. */
/** Lift and fluids move at an even pace. */
const STEADY = new Set<ChannelId>(['lift', 'oil_sump', 'oil_pan', 'brake_fluid', 'steering_fluid'])
const FREEZABLE = ['door_fl__regulator', 'door_fl__regulator__new']

export const stepDuration = (s: RepairStep) => s.actions.reduce((m, a) => Math.max(m, a.at + a.duration), 0.5) + 0.35

function move(state: AssemblyState, a: AnimationAction, raw: number, live: boolean) {
  const installing = INSTALLING.has(a.type)
  const threaded = a.type === 'UNSCREW' || a.type === 'SCREW_IN'
  const goal = a.to ?? (installing ? 0 : 1)
  a.targets.forEach((id, i) => {
    const local = TOGETHER.has(a.type) ? raw : clamp01(raw * a.targets.length - i)
    const from = a.from ?? state.removed[id] ?? (installing ? 1 : 0)
    let p = local, gap = 1
    if (a.tool) {
      if (installing) { p = clamp01(local / (1 - LEAD)); if (local > 1 - LEAD) gap = (local - 1 + LEAD) / LEAD; else gap = clamp01((from + (goal - from) * p - THREAD_END) / 0.2) }
      else { p = clamp01((local - LEAD) / (1 - LEAD)); gap = local < LEAD ? 1 - local / LEAD : clamp01(((from + (goal - from) * p) - (threaded ? THREAD_END : 0.18)) / 0.2) }
    }
    const v = from + (goal - from) * (threaded ? p : ease(p))
    if (local >= 1) state.removed[id] = goal
    else if (local > 0 || i === 0 || a.type !== 'SCREW_IN') state.removed[id] = v
    if (live && local > 0 && local < 1) {
      if (!TOGETHER.has(a.type) || a.duration < 3) state.highlight.push(id)
      if (a.tool && gap < 1) state.tool = { tool: a.tool, target: id, gap, action: a.type }
    }
    if (FREEZABLE.includes(id)) {
      if (state.removed[id] > 0) state.frozen[id] ??= state.channels.window_fl ?? 0
      else delete state.frozen[id]
    }
  })
}

function applyAction(state: AssemblyState, a: AnimationAction, time: number, live: boolean) {
  if (time < a.at) return
  const raw = clamp01(a.duration > 0 ? (time - a.at) / a.duration : 1)
  switch (a.type) {
    case 'PLAY_ANIMATION':
      if (a.channel) { const from = a.from ?? state.channels[a.channel] ?? restOf(a.channel); state.channels[a.channel] = raw >= 1 ? (a.to ?? 1) : from + ((a.to ?? 1) - from) * (STEADY.has(a.channel) ? raw : ease(raw)) }
      break
    case 'SET_TRANSPARENCY': for (const t of a.targets) { const from = state.opacity[t] ?? 1; state.opacity[t] = from + ((a.opacity ?? 0.25) - from) * raw } break
    case 'EXPLODE_ASSEMBLY': for (const t of a.targets) state.explode[t] = ease(raw) * (a.to ?? 1); break
    case 'RESTORE_ASSEMBLY': for (const t of a.targets) state.explode[t] = (state.explode[t] ?? 0) * (1 - ease(raw)); break
    case 'HIGHLIGHT_COMPONENT': case 'SELECT_COMPONENT': if (live && raw < 1) state.highlight.push(...a.targets); break
    case 'SHOW_TOOL':
      if (live && a.tool && raw < 1) { state.highlight.push(...a.targets); state.tool = { tool: a.tool, target: a.targets[0], gap: raw < LEAD ? 1 - raw / LEAD : raw > 1 - LEAD ? (raw - 1 + LEAD) / LEAD : 0, action: a.type } }
      break
    case 'REMOVE_CLIP': case 'UNSCREW': case 'SCREW_IN': case 'DISCONNECT': case 'CONNECT': case 'REMOVE_COMPONENT': case 'INSTALL_COMPONENT': case 'LIFT': case 'SLIDE': case 'TRANSLATE': case 'ROTATE':
      move(state, a, raw, live); break
    case 'MOVE_CAMERA': case 'HIDE_TOOL': break // handled by the player
  }
}

const byTime = (s: RepairStep) => [...s.actions].sort((a, b) => a.at - b.at)

/** Channels a procedure drives itself; the user cannot move them while it is open. */
export function ownedChannels(p: RepairProcedure): ChannelId[] {
  return [...new Set<ChannelId>([...(p.group === 'service' ? [] : ['door_fl', 'window_fl'] as ChannelId[]), ...(Object.keys(p.initial) as ChannelId[]), ...[...(p.completed ?? []), ...p.steps].flatMap((s) => s.actions.flatMap((a) => (a.channel ? [a.channel] : [])))])]
}

/** Assembly before the first step: replacement parts wait on the bench, a new regulator set to the travel of the old one. */
function initialState(p: RepairProcedure): AssemblyState {
  const s: AssemblyState = { removed: {}, channels: { ...p.initial }, frozen: {}, opacity: {}, highlight: [], tool: null, explode: {} }
  for (const id of p.replaces ?? []) { s.removed[`${id}__new`] = 1; if (id === 'door_fl__regulator') s.frozen[`${id}__new`] = 0.5 }
  for (const id of p.fitted ?? []) s.removed[`${id}__new`] = 0
  for (const id of p.equipment ?? []) s.removed[id] = 1
  return s
}

/**
 * Rebuild the assembly at `time` seconds into step `index` from scratch: replay every earlier action at its end
 * state, then the current step up to `time`.  No state is carried between calls, so jumping, scrubbing and
 * stepping backwards always agree and floating-point error cannot accumulate.
 */
export function evaluate(p: RepairProcedure, index: number, time: number): AssemblyState {
  const s = initialState(p)
  for (const st of [...(p.completed ?? []), ...p.steps.slice(0, index)]) { for (const a of byTime(st)) applyAction(s, a, Infinity, false); s.opacity = {} }
  const cur = p.steps[index]
  if (cur) {
    for (const a of byTime(cur)) applyAction(s, a, time, true)
    if (time < 0.5 && !s.highlight.length) s.highlight.push(...cur.highlight)
  }
  return s
}
