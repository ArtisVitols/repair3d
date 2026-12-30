import type { Mesh } from 'three'
import type { LayerId } from '../../types'
import { useApp } from '../../stores/app'
import { componentOf, NEW } from '../../vehicles/audi/a4-b6'
import { resolveMaterial, type SurfaceStyle } from '../materials/variants'
import { frame, procedureById, rig } from '../runtime'
import { useRepair } from '../../stores/repair'

export interface MeshEntry { mesh: Mesh; id: string; layer: LayerId; material: string }
export const entries: MeshEntry[] = []
/** Meshes the pointer can currently hit. */
export const pickable: Mesh[] = []
export const byComponent = new Map<string, Mesh[]>()

/** Map every mesh to its nearest catalogued component. Call after assets were added. */
export function indexMeshes() {
  entries.length = 0
  byComponent.clear()
  for (const n of rig.nodes.values()) {
    let k: typeof n | null = n
    while (k && !componentOf(k.id)) k = k.parent
    if (!k) continue
    const c = componentOf(k.id)!
    for (const mesh of n.meshes) {
      mesh.userData.component = k.id
      mesh.userData.baseMaterial ??= (mesh.material as { name: string }).name
      entries.push({ mesh, id: k.id, layer: c.layer, material: mesh.userData.baseMaterial as string })
      const l = byComponent.get(k.id)
      if (l) l.push(mesh); else byComponent.set(k.id, [mesh])
    }
  }
}

const FL = 'door_fl__'
/** Visible from outside even when the door trim is fitted. */
const FL_OUTER = new Set(['outer_skin', 'outer_handle', 'inner_shell', 'lock', 'trim_panel', 'trim_strip', 'interior_handle', 'pull_handle', 'switch_pack', 'window_frame', 'window_seal', 'glass', 'mirror', 'wiring_conduit', 'frame_bolt_4', 'bolt_cap'].map((x) => FL + x))
/** Backs of the lamps: covered by body and lining unless a lamp is being worked on. */
const BEHIND_REAR = /^(taillight_[lr]__|connector_(taillight|fog|side|brake)|taillight_(recess|bolt)|fog_(bolt|light_[lr]__)|side_indicator_[lr]__|plate_light_[lr]__|brake_light_clip)/
const BEHIND_LAMPS = new RegExp(`${BEHIND_REAR.source}|^(headlight_[lr]__(cover|plug|spring|holder|motor)|headlight_(support|bolt)|connector_headlight|bay_cover|air_)`)
const TECH_LAYERS = new Set<LayerId>(['regulator', 'electrical', 'fasteners'])

export function applyVisibility(cameraBelow: boolean) {
  const a = useApp.getState(), s = frame.state, pose = frame.pose
  if (!pose) return
  const mode = a.inspection
  const isolated = a.isolated ? new Set(a.isolated) : null
  const exploding = pose.explode.size > 0
  /** Replacement parts exist only while a procedure uses them. */
  const showNew = (id: string) => s !== null && [id, 'door_fl__regulator__new'].some((k) => pose.removed[k] !== undefined && (k === id || id.startsWith(FL)))
  const lights = procedureById(useRepair.getState().procedure)?.group === 'lights'
  const oldOut = (pose.removed['door_fl__regulator'] ?? 0) > 0
  const plain = (mode === 'normal' || mode === 'technical') && !isolated && !exploding
  const doorTouched = Object.entries(pose.removed).some(([k, v]) => v > 0 && k.startsWith(FL) && !k.endsWith(NEW)) || !!s?.highlight.some((h) => h.startsWith(FL) && !FL_OUTER.has(h))
  const doorSealed = plain && !doorTouched && !(a.opacity[`${FL}trim_panel`] < 1) && !(a.opacity[`${FL}outer_skin`] < 1) && !a.hidden[`${FL}trim_panel`] && !a.hidden[`${FL}outer_skin`] && a.layers.interior && a.layers.exterior && !(s && Object.keys(s.opacity).length)
  const hoodShut = plain && pose.hinges.hood === 0 && !a.hidden.hood_panel && !(a.opacity.hood_panel < 1) && a.layers.exterior && !cameraBelow
  const floorShut = plain && pose.hinges.cargo_floor === 0 && !a.hidden.cargo_floor && !cameraBelow
  pickable.length = 0
  for (const e of entries) {
    const base = e.id.replace(NEW, ''), isNew = base !== e.id
    let visible = a.layers[e.layer] && !a.hidden[base]
    if (isNew && !showNew(e.id)) visible = false
    if (base === 'door_fl__cable_broken') visible = visible && a.mechanism.broken && !isNew
    else if (base === 'door_fl__regulator_cable' && a.mechanism.broken && !isNew && !oldOut) visible = false
    if (isolated && !isolated.has(base)) visible = false
    if (plain && !lights && (hoodShut ? BEHIND_LAMPS : BEHIND_REAR).test(base)) visible = false
    if (doorSealed && e.id.startsWith(FL) && !FL_OUTER.has(e.id)) visible = false
    if (hoodShut && e.layer === 'engine') visible = false
    if (hoodShut && (e.id === 'battery' || e.id === 'engine_wiring' || e.id === 'hood_inner')) visible = false
    if (floorShut && (e.id === 'spare_wheel' || e.id === 'spare_wheel_well' || e.id === 'vehicle_tools')) visible = false
    let opacity = (a.opacity[base] ?? 1) * (s?.opacity[base] ?? 1)
    let style: SurfaceStyle = 'normal'
    if (mode === 'transparent' && (e.layer === 'exterior' || e.layer === 'interior' || (e.layer === 'structure' && base === `${FL}inner_shell`))) opacity = Math.min(opacity, 0.16)
    else if (mode === 'technical') style = 'technical'
    else if (mode === 'xray' && !(TECH_LAYERS.has(e.layer) && e.id.startsWith(FL))) style = 'xray'
    if (visible && opacity <= 0.02) visible = false
    e.mesh.visible = visible
    if (!visible) continue
    e.mesh.material = resolveMaterial(e.material, style, opacity, e.layer)
    if (opacity >= 0.5 && style !== 'xray') pickable.push(e.mesh)
  }
  // glass is picked only when nothing solid is behind the pointer; see the picker's caller
}
