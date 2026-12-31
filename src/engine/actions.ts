import type { ChannelId, Condition, ModuleId } from '../types'
import { initialLayers, useApp, type ExplodeScope, type InspectionMode } from '../stores/app'
import { useConfig } from '../stores/config'
import { useRepair } from '../stores/repair'
import { ASSEMBLIES, componentOf, leaves, LIFT_HEIGHTS, NEW, standardModules, SYSTEM_EXPLODE, type VehicleConfig, HEADLIGHT_TYPES } from '../vehicles/audi/a4-b6'
import { restOf } from './animation/channels'
import { ownedChannels, stepDuration } from './animation/timeline'
import { focusOn, goTo, onViewMoved, presetById, recommend } from './camera/controller'
import { loadModules, loadVehicle } from './loader'
import { checkWork, channels, frame, glide, invalidate, procedureById, simulationById } from './runtime'

/** Every user command goes through here, so buttons, keyboard and tests share one behaviour. */
const app = () => useApp.getState()
const DOORS: ChannelId[] = ['door_fl', 'door_fr', 'door_rl', 'door_rr']
const DOOR_IDS = () => leaves('door_fl')

onViewMoved((viewMoved) => { if (useApp.getState().viewMoved !== viewMoved) useApp.getState().set({ viewMoved }) })
export function setChannel(id: ChannelId, value: number) {
  channels.setTarget(id, value)
  app().set({ targets: { ...app().targets, [id]: Math.min(1, Math.max(0, value)) } })
  invalidate()
}
/** Fetch extra models and say so while the user has to wait. Resolves to false when a file could not be loaded. */
export async function need(ids: ModuleId[]): Promise<boolean> {
  const missing = ids.filter((m) => app().modules[m] !== 'ready')
  if (!missing.length) return true
  app().set({ notice: 'Loading parts…' })
  try { await loadModules(missing); app().set({ notice: null }); return true } catch { return false }
}
/** Models that belong to the chosen equipment. */
export async function applyEquipment(p?: Partial<VehicleConfig>) {
  if (p) useConfig.getState().set(p)
  const want = standardModules(useConfig.getState().config), a = app()
  a.set({ shown: [...a.shown.filter((m) => m !== 'sunroof' && m !== 'xenon'), ...want] })
  await loadVehicle(); if (await need(want)) invalidate()
}
/** Bring the car to a working height. */
export async function setLift(height: keyof typeof LIFT_HEIGHTS) { if (height !== 'ground' && !(await need(['workshop', 'chassis', 'brakes']))) return; setChannel('lift', LIFT_HEIGHTS[height]) }
export const toggle = (id: ChannelId) => setChannel(id, (app().targets[id] ?? 0) > 0.5 ? 0 : 1)
export function toggleAllDoors() { const open = DOORS.some((d) => (app().targets[d] ?? 0) < 0.5); for (const d of DOORS) if (!(app().mode === 'repair' && d === 'door_fl')) setChannel(d, open ? 1 : 0) }

export function select(id: string | null) {
  const c = id ? componentOf(id) : undefined
  if (c?.detail || (c?.module && app().modules[c.module] !== 'ready')) { // a simple stand-in was picked: fetch the detailed part first
    const target = c.detail ?? c.id, m = componentOf(target)?.module
    if (m) { void need([m]).then((ok) => { if (ok) { app().set({ selected: target }); invalidate() } }); if (window.innerWidth >= 1100) app().set({ rightOpen: true }); return }
  }
  app().set({ selected: id, ...(id && window.innerWidth >= 1100 ? { rightOpen: true } : {}) }); invalidate()
}
export function goPreset(id: string) {
  if (id === 'interior') { /* nothing needs opening: the camera sits inside */ } else if (id === 'engine') setChannel('hood', 1)
  else if (id === 'cargo') setChannel('tailgate', 1)
  else if (id === 'door') { if (app().mode === 'explore') setChannel('door_fl', 1); setChannel('door_rl', 0) }
  goTo(presetById(id))
}
export async function focus(id: string) {
  const ids = ASSEMBLIES[id] ? leaves(id) : [id], modules = [...new Set(ids.flatMap((i) => componentOf(i)?.module ?? []))]
  if (modules.length) { if (!(await need(modules))) return; const a = app(); a.set({ shown: [...new Set([...a.shown, ...modules])] }); await new Promise((r) => setTimeout(r, 60)) }
  if (componentOf(ids[0])?.layer === 'engine' && a0() < 0.5) setChannel('hood', 1)
  focusOn(ids)
}
const a0 = () => app().targets.hood ?? 0

export function toggleHidden(id: string) {
  const ids = ASSEMBLIES[id] ? leaves(id) : [id.replace(NEW, '')], h = { ...app().hidden }, hide = ids.some((i) => !h[i])
  for (const i of ids) if (hide) h[i] = true; else delete h[i]
  app().set({ hidden: h }); invalidate()
}
export function setOpacity(id: string, v: number) { const o = { ...app().opacity }; if (v >= 1) delete o[id]; else o[id] = v; app().set({ opacity: o }); invalidate() }
export function isolate(id: string | null) {
  if (!id) { app().set({ isolated: null, inspection: app().inspection === 'isolate' ? 'normal' : app().inspection }); invalidate(); return }
  const ids = (ASSEMBLIES[id] ? leaves(id) : [id]).map((x) => x.replace(NEW, ''))
  app().set({ isolated: ids, inspection: 'isolate' })
  invalidate()
  focusOn(ids)
}

const MECH = () => [...leaves('door_fl_regulator'), 'door_fl__window_motor', 'door_fl__glass', 'door_fl__motor_bolt_1', 'door_fl__motor_bolt_2', 'door_fl__motor_bolt_3']
export function setInspection(mode: InspectionMode) {
  const a = app(), repairing = a.mode === 'repair'
  if (!repairing && mode !== 'normal' && mode !== 'technical' && mode !== 'section') setChannel('door_rl', 0)
  if (a.inspection === 'exploded' && mode !== 'exploded') { setChannel('explode_door', 0); setChannel('explode_regulator', 0); setChannel('explode_system', 0) }
  a.set({ inspection: mode, isolated: null })
  if (mode === 'isolate') isolate(a.selected ?? 'door_fl_regulator')
  if (mode === 'exploded') explode(a.explodeScope, 1)
  if (mode === 'section' && a.inspection !== 'section' && !repairing) goTo(presetById('left'))
  if (mode === 'transparent' || mode === 'xray') if (!repairing) { setChannel('door_fl', 1); goTo(presetById('door')) }
  invalidate()
}
/** Explode the chosen scope; the rest of the car is set aside so parts do not run into it. */
const SCOPE_VIEW: Partial<Record<ExplodeScope, { modules: ModuleId[]; position: [number, number, number]; target: [number, number, number]; fov: number }>> = {
  brake_front: { modules: ['brakes'], position: [-2.95, 1.05, 2.35], target: [-1.18, 0.33, 0.78], fov: 30 }, brake_rear: { modules: ['brakes'], position: [2.95, 1.05, 2.35], target: [1.46, 0.33, 0.78], fov: 30 },
  engine: { modules: [], position: [-4.4, 2.2, 2.5], target: [-1.55, 0.72, 0], fov: 32 }, turbo: { modules: [], position: [-2.9, 1.35, -2.1], target: [-1.55, 0.6, -0.3], fov: 32 }, steering: { modules: ['chassis'], position: [-3.9, 1.9, 2.6], target: [-1.4, 0.55, 0.1], fov: 32 }, sunroof: { modules: ['sunroof'], position: [-2.4, 2.6, 2.4], target: [0.2, 1.36, 0], fov: 32 },
}
function explodeSystem(scope: ExplodeScope, amount: number) {
  const v = SCOPE_VIEW[scope]!, changed = app().explodeScope !== scope || !app().isolated
  void need(v.modules).then((ok) => {
    if (!ok) return
    app().set({ explodeScope: scope, inspection: 'exploded', isolated: SYSTEM_EXPLODE[scope]!.flatMap(leaves) })
    setChannel('explode_door', 0); setChannel('explode_regulator', 0); setChannel('explode_system', amount)
    if (changed) goTo({ id: `x-${scope}`, name: '', position: v.position, target: v.target, fov: v.fov })
  })
}
export function explode(scope: ExplodeScope, amount: number) {
  if (scope !== 'door' && scope !== 'layers' && scope !== 'regulator') { explodeSystem(scope, amount); return }
  setChannel('explode_system', 0)
  const a = app(), changed = a.explodeScope !== scope || !a.isolated
  a.set({ explodeScope: scope, inspection: 'exploded', isolated: scope === 'regulator' ? MECH() : DOOR_IDS() })
  if (a.mode === 'explore') setChannel('door_fl', 1)
  setChannel('explode_door', scope === 'regulator' ? 0 : amount)
  setChannel('explode_regulator', scope === 'regulator' ? amount : 0)
  if (changed && a.mode === 'explore') goTo(scope === 'regulator' ? { id: 'x-reg', name: '', position: [1.25, 1.2, 2.6], target: [-0.62, 0.76, 1.32], fov: 34 } : { id: 'x-door', name: '', position: [1.5, 1.55, 3.55], target: [-0.05, 0.80, 1.1], fov: 40 })
}
export const explodeAmount = () => Math.max(app().targets.explode_door ?? 0, app().targets.explode_regulator ?? 0, app().targets.explode_system ?? 0)

export function openMechanism(open: boolean) {
  const a = app()
  if (open) {
    setChannel('door_rl', 0)
    if (a.mode === 'repair') exitRepair()
    a.set({ mechanism: { ...a.mechanism, open: true, playing: true, broken: false, effort: 0, direction: 1 }, inspection: 'isolate', isolated: MECH(), selected: null })
    setChannel('explode_door', 0); setChannel('explode_regulator', 0); setChannel('door_fl', 1)
    goTo({ id: 'mech', name: 'Mechanism', position: [1.0, 1.0, 2.05], target: [-0.62, 0.84, 1.42], fov: 34 })
  } else { a.set({ mechanism: { ...a.mechanism, open: false, playing: false, broken: false, effort: 0, routing: false }, isolated: null, inspection: 'normal' }); setChannel('window_fl', 0) }
  invalidate()
}
export const MECHANISM_IDS = MECH

export function resetVehicle() {
  const a = app()
  if (a.mode === 'repair') { restartProcedure(); return }
  if (a.sim.id) closeSimulation(false)
  channels.reset()
  glide()
  a.set({ conditions: {}, notice: null, shown: standardModules(useConfig.getState().config), page: 'car', targets: {}, hidden: {}, isolated: null, opacity: {}, layers: { ...initialLayers }, inspection: 'normal', explodeScope: 'door', selected: null, removedParts: {}, section: { axis: 'z', position: 0.5, flip: false }, mechanism: { open: false, playing: false, slow: false, direction: 1, routing: false, broken: false, effort: 0 } })
  goTo(presetById('front34'))
}
export function toggleCargoCover() {
  const a = app(), r = { ...a.removedParts }
  if (r.cargo_cover) delete r.cargo_cover; else { r.cargo_cover = true; setChannel('tailgate', 1); setChannel('cargo_cover', 1) }
  glide(1.6); a.set({ removedParts: r }); invalidate()
}
export function inspectSpare() {
  const a = app(), open = (a.targets.cargo_floor ?? 0) > 0.5
  if (!open) { setChannel('tailgate', 1); setChannel('cargo_cover', 1); goTo({ id: 'spare', name: 'Spare wheel', position: [3.5, 1.95, 0.35], target: [1.75, 0.5, 0], fov: 34 }) }
  setChannel('cargo_floor', open ? 0 : 1)
}

// ---------------------------------------------------------------- procedures
let request = 0
export async function startProcedure(id: string, index = 0) {
  const p = procedureById(id)
  if (!p) return
  const ticket = ++request
  if (p.modules?.length && !(await need(p.modules))) return
  if (ticket !== request) return      // another job was opened while the models loaded
  if (app().sim.id) closeSimulation(false)
  const a = app()
  channels.setTarget('explode_system', 0)
  channels.setTarget('explode_door', 0); channels.setTarget('explode_regulator', 0)
  a.set({ mode: 'repair', page: 'car', conditions: {}, selected: null, isolated: null, inspection: 'normal', hidden: {}, opacity: {}, layers: { ...initialLayers }, targets: { ...a.targets, explode_door: 0, explode_regulator: 0, explode_system: 0 }, mechanism: { ...a.mechanism, open: false, playing: false, broken: false }, removedParts: {}, ...(window.innerWidth < 1600 ? { leftOpen: false } : {}), rightOpen: true })
  // what the last job moved and this one does not set goes back to rest; without this the car would stay on the lift, away from the bench
  const before = procedureById(useRepair.getState().procedure), own = new Set(ownedChannels(p))
  for (const c of new Set<ChannelId>([...(before ? ownedChannels(before) : []), 'lift'])) if (!own.has(c)) setChannel(c, restOf(c))
  useRepair.getState().set({ procedure: id })
  setChannel('door_rl', 0)
  goStep(index, false)
}
export function goStep(index: number, play = true) {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  const i = Math.min(p.steps.length - 1, Math.max(0, index))
  glide()
  r.set({ index: i, time: 0, report: null, playing: play && p.steps[i].actions.length > 0 })
  recommend(p.steps[i].camera)
}
export function nextStep() {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  r.set({ done: { ...r.done, [p.id]: { ...r.done[p.id], [p.steps[r.index].id]: true } } })
  if (r.index < p.steps.length - 1) goStep(r.index + 1)
  else { r.set({ time: stepDuration(p.steps[r.index]), playing: false }); checkWork() }
  invalidate()
}
export { checkWork }
export const prevStep = () => goStep(useRepair.getState().index - 1)
export function togglePlay() {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  const end = stepDuration(p.steps[r.index])
  if (!r.playing && r.time >= end) { glide(); r.set({ time: 0, playing: true }) } else r.set({ playing: !r.playing })
  invalidate()
}
export function replayStep() { glide(); useRepair.getState().set({ time: 0, playing: true }); const r = useRepair.getState(); recommend(procedureById(r.procedure)!.steps[r.index].camera); invalidate() }
export function restartProcedure() { const r = useRepair.getState(); const finished = { ...r.finished }; delete finished[r.procedure ?? '']; r.set({ done: { ...r.done, [r.procedure ?? '']: {} }, finished }); goStep(0, false) }
export function scrub(time: number) { useRepair.getState().set({ time, playing: false }); invalidate() }
export function exitRepair() {
  const state = frame.state, p = procedureById(useRepair.getState().procedure)
  glide()
  useRepair.getState().set({ report: null, procedure: null, playing: false, autoplay: false, time: 0, index: 0 })
  app().set({ mode: 'explore', isolated: null, inspection: 'normal', selected: null })
  // continue from the procedure's pose, then close up
  if (state && p) for (const id of ownedChannels(p)) setChannel(id, restOf(id))
  setChannel('explode_door', 0); setChannel('explode_regulator', 0)
  recommend(null); goTo(presetById('front34'))
}

// ---------------------------------------------------------------- demonstrations
export async function openSimulation(id: string, scenario?: string) {
  const s = simulationById(id)
  if (!s) return
  const ticket = ++request
  if (s.modules.length && !(await need(s.modules))) return
  if (ticket !== request) return
  if (app().mode === 'repair') exitRepair()
  if (app().mechanism.open) openMechanism(false)
  if (app().sim.id) closeSimulation(false)
  glide()
  frame.params = { ...s.params }; frame.sim = s; if (s.headlight && 'type' in s.params) frame.params.type = Math.max(0, HEADLIGHT_TYPES.indexOf(useConfig.getState().config.headlight))
  s.derive?.(frame.params)
  app().set({ page: 'car', selected: null, isolated: null, inspection: 'normal', hidden: {}, opacity: {}, layers: { ...initialLayers }, conditions: {}, removedParts: {}, sim: { id, values: { ...frame.params }, scenario: null, slow: false, playing: true }, ...(window.innerWidth < 1100 ? { leftOpen: false } : {}), rightOpen: true })
  for (const c of ['explode_door', 'explode_regulator', 'explode_system', ...DOORS] as ChannelId[]) setChannel(c, 0)
  recommend(s.camera)
  if (scenario) setScenario(scenario)
  invalidate()
}
export function closeSimulation(home = true) {
  const s = frame.sim
  if (!s) return
  const used = Object.keys(s.channels(frame.params)) as ChannelId[]
  frame.sim = null; frame.params = {}
  app().set({ sim: { id: null, values: {}, scenario: null, slow: false, playing: true }, conditions: {} })
  for (const c of used) setChannel(c, restOf(c))
  recommend(null); if (home) goTo(presetById('front34'))
  invalidate()
}
const copyParams = (x: Partial<ReturnType<typeof app>['sim']> = {}) => { frame.sim?.derive?.(frame.params); app().set({ sim: { ...app().sim, ...x, values: { ...frame.params } } }); invalidate() }
export function setParam(id: string, v: number) {
  const auto = 'auto' in frame.params && ['pedal', 'hand', 'steer'].includes(id)      // taking hold of a control ends the automatic run
  frame.params[id] = v; if (auto) frame.params.auto = 0
  const s = frame.sim, c = v > 0.5 ? s?.controls.find((k) => k.id === id && k.kind === 'toggle') : undefined
  if (c?.with) Object.assign(frame.params, c.with)
  copyParams({ scenario: null })
  const view = c?.view && [s!.camera, ...(s!.views ?? [])].find((x) => x.id === c.view)
  if (view) recommend(view)
}
export function setScenario(id: string) {
  const s = frame.sim, x = s?.scenarios.find((k) => k.id === id)
  if (!s || !x) return
  Object.assign(frame.params, x.set)
  app().set({ conditions: { ...(x.conditions ?? {}) } })
  copyParams({ scenario: id, playing: true })
  const view = x.view && [s.camera, ...(s.views ?? [])].find((v) => v.id === x.view)
  if (view) recommend(view)
}
export function resetSimulation() { const s = frame.sim; if (!s) return; frame.params = { ...s.params }; app().set({ conditions: {} }); copyParams({ scenario: null, playing: true }); recommend(s.camera) }
export const playSimulation = (playing: boolean) => copyParams({ playing })
export const slowSimulation = (slow: boolean) => copyParams({ slow })
export function setCondition(id: string, c: Condition | null) { const all = { ...app().conditions }; if (c) all[id] = c; else delete all[id]; app().set({ conditions: all }); invalidate() }
/** Close-up along the axis of the part that is being worked on. */
export function closeUp() {
  const t = frame.state?.tool?.target ?? frame.state?.highlight[0] ?? app().selected
  if (t) focusOn([t], true, 3.2)
}
/** Shows a few parts through the rest of the car, used by the diagnosis. */
export async function showParts(ids: string[]) {
  const modules = [...new Set(ids.flatMap((i) => componentOf(i)?.module ?? []))]
  if (!(await need(modules))) return
  if (app().sim.id) closeSimulation(false)
  app().set({ isolated: ids, inspection: 'isolate', selected: null })
  if (ids.some((i) => componentOf(i)?.layer === 'engine')) setChannel('hood', 1)
  invalidate()
  await new Promise((r) => setTimeout(r, 80))      // the parts must be visible before they can be framed
  focusOn(ids, true, 1.6)
}
