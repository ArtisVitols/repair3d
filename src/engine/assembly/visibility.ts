import type { Mesh } from 'three'
import type { LayerId, ModuleId } from '../../types'
import { useApp } from '../../stores/app'
import { componentOf, NEW, partHidden, REMOVAL } from '../../vehicles/audi/a4-b6'
import { cutMaterial, glowMaterial, resolveMaterial, setCut, type SurfaceStyle } from '../materials/variants'
import { activeModules, moduleOfNode, supersededBy } from '../modules'
import { conditionOf, frame, procedureById, rig } from '../runtime'
import { useRepair } from '../../stores/repair'

export interface MeshEntry { mesh: Mesh; id: string; layer: LayerId; material: string; module?: ModuleId; /** wear state this mesh stands for */ state?: string }
export const entries: MeshEntry[] = []
/** Meshes the pointer can currently hit. */
export const pickable: Mesh[] = []
export const byComponent = new Map<string, Mesh[]>()
/** Wear states that have a mesh of their own, per component. */
const states = new Map<string, Set<string>>()

/** Wear states a part can show. */
export const statesOf = (id: string) => ['normal', 'worn', 'damaged', 'failed'].filter((s) => states.get(id)?.has(s)).map((s) => s.toUpperCase())

/** Map every mesh to its nearest catalogued component. Call after assets were added. */
export function indexMeshes() {
  entries.length = 0
  byComponent.clear()
  for (const n of rig.nodes.values()) {
    let k: typeof n | null = n
    while (k && !componentOf(k.id)) k = k.parent
    if (!k) continue
    const c = componentOf(k.id)!, state = n.id.split('@')[1]?.replace(NEW, '')
    const id = k.id.replace(/@[a-z]+/, ''), plainId = id.replace(NEW, '')      // a wear state belongs to its part
    if (state) states.set(plainId, new Set([...(states.get(plainId) ?? []), state]))
    for (const mesh of n.meshes) {
      mesh.userData.component = id
      mesh.userData.baseMaterial ??= (mesh.material as { name: string }).name
      entries.push({ mesh, id, layer: c.layer, material: mesh.userData.baseMaterial as string, module: moduleOfNode.get(n.id), state })
      const l = byComponent.get(id)
      if (l) l.push(mesh); else byComponent.set(id, [mesh])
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
  /** Replacement parts exist only while a procedure uses them, or while they sit on a spare part it uses. */
  const spare = (id: string): boolean => {
    for (let n = rig.nodes.get(id) ?? null; n; n = n.parent) if (n.id.endsWith(NEW) && pose.removed[n.id] !== undefined) return true
    const lead = REMOVAL[id]?.follows
    return !!lead && lead.endsWith(NEW) && spare(lead)
  }
  const showNew = (id: string) => s !== null && (spare(id) || (id.startsWith(FL) && pose.removed['door_fl__regulator__new'] !== undefined))
  const procedure = procedureById(useRepair.getState().procedure), lights = procedure?.group === 'lights'
  const modules = activeModules(), sim = frame.sim, only = sim?.only && !isolated ? new Set(sim.only) : null, params = frame.params, simHide = sim?.hide ? new Set(typeof sim.hide === 'function' ? sim.hide(params) : sim.hide) : null, fade = typeof sim?.fade === 'function' ? sim.fade(params) : sim?.fade
  const spread = sim?.states ? new Set(sim.states(params)) : null, cut = sim?.cut && params.cut ? sim.cut : null, cutParts = new Set(cut?.parts), pressure = sim?.pressure?.(params), heat = sim?.heat?.(params) ?? 0
  setCut(cut ?? null)
  const used = new Set([...(procedure?.steps.flatMap((x) => x.parts) ?? []), ...(sim?.only ?? [])]), uses = (id: string) => used.has(id)
  const open = (cover: string) => exploding || !!isolated || mode === 'xray' || !!a.hidden[cover] || (a.opacity[cover] ?? 1) < 1 || (pose.removed[cover] ?? 0) > 0.05
  const oldOut = (pose.removed['door_fl__regulator'] ?? 0) > 0
  const plain = !sim && (mode === 'normal' || mode === 'technical') && !isolated && !exploding
  const doorTouched = Object.entries(pose.removed).some(([k, v]) => v > 0 && k.startsWith(FL) && !k.endsWith(NEW)) || !!s?.highlight.some((h) => h.startsWith(FL) && !FL_OUTER.has(h))
  const doorSealed = plain && !doorTouched && !(a.opacity[`${FL}trim_panel`] < 1) && !(a.opacity[`${FL}outer_skin`] < 1) && !a.hidden[`${FL}trim_panel`] && !a.hidden[`${FL}outer_skin`] && a.layers.interior && a.layers.exterior && !(s && Object.keys(s.opacity).length)
  const hoodShut = plain && pose.hinges.hood === 0 && !a.hidden.hood_panel && !(a.opacity.hood_panel < 1) && a.layers.exterior && !cameraBelow
  const floorShut = plain && pose.hinges.cargo_floor === 0 && !a.hidden.cargo_floor && !cameraBelow
  pickable.length = 0
  for (const e of entries) {
    const base = e.id.replace(NEW, ''), isNew = base !== e.id
    let visible = a.layers[e.layer] && !a.hidden[base]
    if (e.module ? !modules.has(e.module) : supersededBy.has(e.id) && modules.has(supersededBy.get(e.id)!)) visible = false
    const wear = conditionOf(e.id), known = states.get(base)
    if (known && !(spread?.has(base) && !isNew)) { const want = wear && known.has(wear.toLowerCase()) ? wear.toLowerCase() : undefined; if (e.state !== want) visible = false }
    if (e.id.startsWith('lift_') && frame.floor === 0 && !a.shown.includes('workshop')) visible = false
    if (partHidden(base, wear, uses, open)) visible = false
    if ((only && !only.has(base)) || simHide?.has(base) || (simHide?.size && e.id.includes('__') && simHide.has(base.split('__')[0]))) visible = false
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
    if (fade?.[base] !== undefined) opacity = Math.min(opacity, fade[base])
    if (visible && opacity <= 0.02) visible = false
    e.mesh.visible = visible
    if (!visible) continue
    const look = wear && componentOf(base)?.looks?.[wear]
    const material = look?.[e.material] ?? e.material
    if (cutParts.has(base) && opacity >= 1) e.mesh.material = cutMaterial(material)
    else if (style === 'normal' && pressure && (pressure[base] ?? 0) > 0.02 && !/bolt|bracket/.test(material)) e.mesh.material = glowMaterial(material, 'pressure', pressure[base], opacity)
    else if (style === 'normal' && heat > 0.02 && material === 'disc') e.mesh.material = glowMaterial(material, 'heat', heat, opacity)
    else e.mesh.material = resolveMaterial(material, style, opacity, e.layer)
    if (opacity >= 0.5 && style !== 'xray') pickable.push(e.mesh)
  }
  // glass is picked only when nothing solid is behind the pointer; see the picker's caller
}
