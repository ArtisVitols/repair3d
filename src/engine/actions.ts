import type { ChannelId } from '../types'
import { initialLayers, useApp, type InspectionMode } from '../stores/app'
import { useRepair } from '../stores/repair'
import { ASSEMBLIES, leaves, NEW } from '../vehicles/audi/a4-b6'
import { ownedChannels, stepDuration } from './animation/timeline'
import { focusOn, goTo, presetById } from './camera/controller'
import { channels, frame, glide, invalidate, procedureById } from './runtime'

/** Every user command goes through here, so buttons, keyboard and tests share one behaviour. */
const app = () => useApp.getState()
const DOORS: ChannelId[] = ['door_fl', 'door_fr', 'door_rl', 'door_rr']
const DOOR_IDS = () => leaves('door_fl')

export function setChannel(id: ChannelId, value: number) {
  channels.setTarget(id, value)
  app().set({ targets: { ...app().targets, [id]: Math.min(1, Math.max(0, value)) } })
  invalidate()
}
export const toggle = (id: ChannelId) => setChannel(id, (app().targets[id] ?? 0) > 0.5 ? 0 : 1)
export function toggleAllDoors() { const open = DOORS.some((d) => (app().targets[d] ?? 0) < 0.5); for (const d of DOORS) if (!(app().mode === 'repair' && d === 'door_fl')) setChannel(d, open ? 1 : 0) }

export function select(id: string | null) { app().set({ selected: id, ...(id && window.innerWidth >= 1100 ? { rightOpen: true } : {}) }); invalidate() }
export function goPreset(id: string) {
  if (id === 'interior') { /* nothing needs opening: the camera sits inside */ } else if (id === 'engine') setChannel('hood', 1)
  else if (id === 'cargo') setChannel('tailgate', 1)
  else if (id === 'door') { if (app().mode === 'explore') setChannel('door_fl', 1); setChannel('door_rl', 0) }
  goTo(presetById(id))
}
export const focus = (id: string) => focusOn(ASSEMBLIES[id] ? leaves(id) : [id])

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
  if (a.inspection === 'exploded' && mode !== 'exploded') { setChannel('explode_door', 0); setChannel('explode_regulator', 0) }
  a.set({ inspection: mode, isolated: null })
  if (mode === 'isolate') isolate(a.selected ?? 'door_fl_regulator')
  if (mode === 'exploded') explode(a.explodeScope, 1)
  if (mode === 'section' && a.inspection !== 'section' && !repairing) goTo(presetById('left'))
  if (mode === 'transparent' || mode === 'xray') if (!repairing) { setChannel('door_fl', 1); goTo(presetById('door')) }
  invalidate()
}
/** Explode the chosen scope; the rest of the car is set aside so parts do not run into it. */
export function explode(scope: 'door' | 'layers' | 'regulator', amount: number) {
  const a = app(), changed = a.explodeScope !== scope || !a.isolated
  a.set({ explodeScope: scope, inspection: 'exploded', isolated: scope === 'regulator' ? MECH() : DOOR_IDS() })
  if (a.mode === 'explore') setChannel('door_fl', 1)
  setChannel('explode_door', scope === 'regulator' ? 0 : amount)
  setChannel('explode_regulator', scope === 'regulator' ? amount : 0)
  if (changed && a.mode === 'explore') goTo(scope === 'regulator' ? { id: 'x-reg', name: '', position: [1.25, 1.2, 2.6], target: [-0.62, 0.76, 1.32], fov: 34 } : { id: 'x-door', name: '', position: [1.5, 1.55, 3.55], target: [-0.05, 0.80, 1.1], fov: 40 })
}
export const explodeAmount = () => Math.max(app().targets.explode_door ?? 0, app().targets.explode_regulator ?? 0)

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
  channels.reset()
  glide()
  a.set({ targets: {}, hidden: {}, isolated: null, opacity: {}, layers: { ...initialLayers }, inspection: 'normal', explodeScope: 'door', selected: null, removedParts: {}, section: { axis: 'z', position: 0.5, flip: false }, mechanism: { open: false, playing: false, slow: false, direction: 1, routing: false, broken: false, effort: 0 } })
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
export function startProcedure(id: string, index = 0) {
  const p = procedureById(id)
  if (!p) return
  const a = app()
  channels.setTarget('explode_door', 0); channels.setTarget('explode_regulator', 0)
  a.set({ mode: 'repair', selected: null, isolated: null, inspection: 'normal', hidden: {}, opacity: {}, layers: { ...initialLayers }, targets: { ...a.targets, explode_door: 0, explode_regulator: 0 }, mechanism: { ...a.mechanism, open: false, playing: false, broken: false }, removedParts: {}, ...(window.innerWidth < 1600 ? { leftOpen: false } : {}), rightOpen: true })
  useRepair.getState().set({ procedure: id })
  setChannel('door_rl', 0)
  goStep(index, false)
}
export function goStep(index: number, play = true) {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  const i = Math.min(p.steps.length - 1, Math.max(0, index))
  glide()
  r.set({ index: i, time: 0, playing: play && p.steps[i].actions.length > 0 })
  goTo(p.steps[i].camera)
}
export function nextStep() {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  r.set({ done: { ...r.done, [p.id]: { ...r.done[p.id], [p.steps[r.index].id]: true } } })
  if (r.index < p.steps.length - 1) goStep(r.index + 1)
  else r.set({ time: stepDuration(p.steps[r.index]), playing: false })
  invalidate()
}
export const prevStep = () => goStep(useRepair.getState().index - 1)
export function togglePlay() {
  const r = useRepair.getState(), p = procedureById(r.procedure)
  if (!p) return
  const end = stepDuration(p.steps[r.index])
  if (!r.playing && r.time >= end) { glide(); r.set({ time: 0, playing: true }) } else r.set({ playing: !r.playing })
  invalidate()
}
export function replayStep() { glide(); useRepair.getState().set({ time: 0, playing: true }); const r = useRepair.getState(); goTo(procedureById(r.procedure)!.steps[r.index].camera); invalidate() }
export function restartProcedure() { const r = useRepair.getState(); r.set({ done: { ...r.done, [r.procedure ?? '']: {} } }); goStep(0, false) }
export function scrub(time: number) { useRepair.getState().set({ time, playing: false }); invalidate() }
export function exitRepair() {
  const state = frame.state, p = procedureById(useRepair.getState().procedure)
  glide()
  useRepair.getState().set({ procedure: null, playing: false, autoplay: false, time: 0, index: 0 })
  app().set({ mode: 'explore', isolated: null, inspection: 'normal', selected: null })
  // continue from the procedure's pose, then close up
  if (state && p) for (const id of ownedChannels(p)) setChannel(id, 0)
  setChannel('explode_door', 0); setChannel('explode_regulator', 0)
  goTo(presetById('front34'))
}
