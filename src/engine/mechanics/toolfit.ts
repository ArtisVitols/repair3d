import { Vector3, type Box3, type Object3D } from 'three'
import type { RepairProcedure } from '../../types'
import { APPROACH, EXTENSIONS, FITS, HANDLES } from '../../vehicles/audi/a4-b6'
import { stepDuration, evaluate } from '../animation/timeline'
import { entries, presence, type MeshEntry } from '../assembly/visibility'
import { pose, toolCuts } from './audit'
import { rig } from '../runtime'
import { TOOL_ANCHORS, TOOLS } from '../../vehicles/audi/a4-b6'
import { worldBox } from './collision'
import { BARS, CRANKED, INSERT, LOW_BIT, INSERT_FOR, liftRange, meshFor, extendable, fitOf, holdStill, isRatchet, KEY, SPANNER, SPANNER_FOR, standIn } from './tool'

export const ANGLES = 24
export interface HandleCost { tool: string; bar: number; cost: number[]; hits: string[] }
/** Cost of every handle position for the bolts of a step: how much of the tool would be inside other parts while it swings. */
export function handleCosts(p: RepairProcedure, k: number, tools: Map<string, Object3D>, bars?: RegExp): Map<string, HandleCost[]> {
  const end = stepDuration(p.steps[k]), times = new Map<string, { tool: string; at: number[] }>()
  for (let t = 0.02; t < end; t += 0.08) { const s = evaluate(p, k, t).tool; if (!s || s.gap > 0.02 || !isRatchet(s.tool)) continue; const e = times.get(s.target) ?? times.set(s.target, { tool: s.tool, at: [] }).get(s.target)!; e.at.push(t) }
  const out = new Map<string, HandleCost[]>()
  for (const [target, { tool, at }] of times) for (const bar of bars?.test(target) ? (extendable(tool) ? [0, ...(tool in SPANNER_FOR ? [SPANNER] : []), ...BARS] : [0]) : [0]) {
    const pick = [...new Set([0, 0.15, 0.3, 0.45, 0.6].map((f) => at[Math.floor(f * (at.length - 1))]))], cost = Array(ANGLES).fill(0) as number[], old = HANDLES[target], was = EXTENSIONS[target], who: Map<string, number>[] = cost.map(() => new Map())
    if (bar) EXTENSIONS[target] = bar; else delete EXTENSIONS[target]
    for (const t of pick) {
      pose(p, k, t); const live = entries.filter(presence()), boxes = new Map<MeshEntry, Box3>(live.map((e) => [e, worldBox(e.mesh, e.mesh.matrixWorld)]))
      for (let i = 0; i < ANGLES; i++) { HANDLES[target] = (i / ANGLES) * Math.PI * 2; for (const [e, c] of toolCuts(tools, live, boxes)) { cost[i] += c; who[i].set(e.id, Math.max(who[i].get(e.id) ?? 0, c)) } }
    }
    if (old === undefined) delete HANDLES[target]; else HANDLES[target] = old
    if (was === undefined) delete EXTENSIONS[target]; else EXTENSIONS[target] = was
    const b = cost.indexOf(Math.min(...cost)); (out.get(target) ?? out.set(target, []).get(target)!).push({ tool, bar, cost: cost.map((c) => Math.round(c * 1000) / 1000), hits: [...who[b]].map(([id, c]) => `${id} ${Math.round(c * 1000)}`) })
  }
  return out
}

/** The way of a tool to the part and back in small steps, so that it does not jump over a thin sheet. The distance grows with the square of `gap`. */
function steps<T extends { gap: number }>(l: T[], n = 12): T[] {
  if (!l.length) return []
  return [...new Set(Array.from({ length: n }, (_, i) => (i + 1) / n).map((d) => l.reduce((a, b) => (Math.abs(b.gap * b.gap - d) < Math.abs(a.gap * a.gap - d) ? b : a))))]
}

export interface ApproachCost { tool: string; target: string; now: number; dirs: [number, number, number][]; cost: number[] }
/** Cost of coming from other directions, for tools that are not lined up with a thread: lamps, spray cans, pliers, bottles. */
export function approachCosts(p: RepairProcedure, k: number, tools: Map<string, Object3D>): ApproachCost[] {
  const end = stepDuration(p.steps[k]), uses = new Map<string, { tool: string; target: string; at: { t: number; gap: number }[] }>(), out: ApproachCost[] = []
  for (let t = 0.02; t < end; t += 0.01) { const s = evaluate(p, k, t).tool; if (!s || s.action === 'UNSCREW' || s.action === 'SCREW_IN' || isRatchet(s.tool)) continue; const id = `${s.tool}|${s.target}`; (uses.get(id) ?? uses.set(id, { tool: s.tool, target: s.target, at: [] }).get(id)!).at.push({ t, gap: s.gap }) }
  for (const { tool, target, at } of uses.values()) {
    const key = `${tool}|${target.replace('__new', '')}`, old = APPROACH[key], work = at.filter((x) => x.gap <= 0.02), pick = [...new Set([...steps(at.filter((x) => x.gap > 0.02)), ...[0, 0.5, 1].map((q) => work[Math.floor(q * (work.length - 1))]).filter(Boolean)])].map((x) => x.t)
    const frames = pick.map((t) => { pose(p, k, t); const live = entries.filter(presence()); return { t, live, boxes: new Map<MeshEntry, Box3>(live.map((e) => [e, worldBox(e.mesh, e.mesh.matrixWorld)])) } })
    const total = () => { let c = 0; for (const f of frames) { pose(p, k, f.t); for (const [, l] of toolCuts(tools, f.live, f.boxes)) c += l } return c }
    delete APPROACH[key]
    const usual = rig.toolFrame(target, TOOL_ANCHORS[target.replace('__new', '')])?.axis.clone(), now = total(), dirs: [number, number, number][] = [], cost: number[] = []
    if (usual) {
      const bottle = tool === 'brake_fluid' || tool === 'bleed_bottle', all = bottle ? Array.from({ length: 24 }, (_, i) => new Vector3(Math.cos((i * Math.PI) / 12) * 0.94, 0.34, Math.sin((i * Math.PI) / 12) * 0.94)) : Array.from({ length: 90 }, (_, i) => { const y = 1 - (2 * i + 1) / 90, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r) }).sort((a, b) => b.dot(usual) - a.dot(usual))
      // directions close to the usual one are tried first
      for (const d of now < 0.02 ? [] : all) { const v = d.toArray().map((n) => Math.round(n * 1000) / 1000) as [number, number, number]; APPROACH[key] = v; dirs.push(v); cost.push(Math.round(total() * 1000) / 1000) }
    }
    if (old) APPROACH[key] = old; else delete APPROACH[key]
    out.push({ tool, target: target.replace('__new', ''), now: Math.round(now * 1000) / 1000, dirs, cost })
  }
  return out
}

export interface FitCost { tool: string; target: string; now: number; /** per bar: `hold` per handle position while it works, `put` per reach and position while it is put on and taken off */ bars: { bar: number; lift: number; hold: number[]; put: number[][]; hits: string[][] }[] }
export const FIT_ANGLES = 48, REACHES = [0.2, 0.09, 0.03]
/** Tries every bar, spanner, handle position and reach for the ratchets and spanners of a step. */
export function fitCosts(p: RepairProcedure, k: number, tools: Map<string, Object3D>, only?: RegExp): FitCost[] {
  const end = stepDuration(p.steps[k]), uses = new Map<string, { tool: string; target: string; at: { t: number; gap: number }[] }>(), out: FitCost[] = []
  for (let t = 0.02; t < end; t += 0.01) { const s = evaluate(p, k, t).tool; if (!s || !isRatchet(s.tool)) continue; const id = `${s.tool}|${s.target}`; if (only && !only.test(id)) continue; (uses.get(id) ?? uses.set(id, { tool: s.tool, target: s.target, at: [] }).get(id)!).at.push({ t, gap: s.gap }) }
  for (const [id, { tool, target, at }] of uses) {
    const work = at.filter((x) => x.gap <= 0.02), off = at.filter((x) => x.gap > 0.02), pick = <T,>(l: T[], q: number[]) => [...new Set(q.map((f) => l[Math.floor(f * (l.length - 1))]))].filter(Boolean)
    const look = (t: number) => { pose(p, k, t); const live = entries.filter(presence()); return { t, live, boxes: new Map<MeshEntry, Box3>(live.map((e) => [e, worldBox(e.mesh, e.mesh.matrixWorld)])) } }
    const held = pick(work, [0, 0.5, 1]).map((x) => look(x.t)), moved = steps(off, 24).map((x) => look(x.t)), was = FITS[id], now = fitOf(tool, target)
    const total = (f: { t: number; live: MeshEntry[]; boxes: Map<MeshEntry, Box3> }, who?: Map<string, number>) => { let c = 0; for (const [e, l] of toolCuts(tools, f.live, f.boxes)) { c += l; who?.set(e.id, Math.max(who.get(e.id) ?? 0, l)) } return c }
    let cost = 0; for (const f of [...held, ...moved]) { pose(p, k, f.t); cost += total(f) }
    const bars = [0, ...(tool in SPANNER_FOR ? [SPANNER] : []), ...(standIn(tool, CRANKED) ? [CRANKED] : []), ...(tool === 'allen' ? [KEY] : []), ...(tool in INSERT_FOR && meshFor(tool, target) !== 'tool_torque_bit' ? [INSERT] : []), ...(tool === 'torque_small' && meshFor(tool, target) === 'tool_torque_bit' ? [LOW_BIT] : []), ...(extendable(tool) ? BARS : [])], res: FitCost = { tool, target, now: Math.round(cost * 1000) / 1000, bars: [] }
    holdStill(true)
    for (const bar of bars) {
      const hold = Array(FIT_ANGLES).fill(0) as number[], put = REACHES.map(() => Array(FIT_ANGLES).fill(0) as number[]), who = hold.map(() => new Map<string, number>())
      // how deep the tool goes: it rests on what lies round the head
      const mesh = standIn(tool, bar) ? TOOLS[standIn(tool, bar)!].mesh! : meshFor(tool, target) ?? '', lifts = liftRange(rig, target, mesh).map((lift) => { const sum = Array(16).fill(0) as number[]; for (const f of held) { pose(p, k, f.t); for (let i = 0; i < 16; i++) { FITS[id] = { angle: (i / 16) * Math.PI * 2, bar, lift }; sum[i] += total(f) } } const least = Math.min(...sum); return { lift, least } }), bottom = Math.min(...lifts.map((x) => x.least)), lift = lifts.find((x) => x.least <= bottom + 0.002)!.lift
      for (const f of held) { pose(p, k, f.t); for (let i = 0; i < FIT_ANGLES; i++) { FITS[id] = { angle: (i / FIT_ANGLES) * Math.PI * 2, bar, lift, reach: 0.2 }; hold[i] += total(f, who[i]) } }
      for (const [n, f] of moved.entries()) { pose(p, k, f.t); REACHES.forEach((reach, r) => { if (n % [1, 2, 6][r]) return; for (let i = 0; i < FIT_ANGLES; i++) { if (hold[i] > 0.3) { put[r][i] += 1; continue } FITS[id] = { angle: (i / FIT_ANGLES) * Math.PI * 2, bar, lift, reach }; put[r][i] += total(f) } }) }
      const mm = (c: number) => Math.round(c * 1000) / 1000
      res.bars.push({ bar, lift, hold: hold.map(mm), put: put.map((l) => l.map(mm)), hits: who.map((w) => [...w].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, c]) => `${n} ${Math.round(c * 1000)}`)) })
    }
    holdStill(false); if (was) FITS[id] = was; else delete FITS[id]
    void now; out.push(res)
  }
  return out
}
