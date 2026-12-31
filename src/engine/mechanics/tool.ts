import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, type Object3D, Quaternion, Vector3 } from 'three'
import { APPROACH, EXTENSIONS, FITS, HANDLES, REMOVAL, TOOL_ANCHORS, TOOLS } from '../../vehicles/audi/a4-b6'
import type { AssemblyState } from '../animation/timeline'
import { toolFor } from './fasteners'
import { THREADED, turnShare, type VehicleRig } from '../assembly/rig'

const Y = new Vector3(0, 1, 0), roll = new Quaternion(), X = new Vector3(1, 0, 0)
/** Tools with a handle at the side: they swing to and fro. Only screwdrivers turn round and round. */
export const isRatchet = (tool: string) => /spanner|wrench|torque|ratchet|t30_long|ring_19|deep_10|hex_7|hex_key|allen|compressor_key|carrier_21|t40027|socket_13|wheel_17|filter_socket/.test(tool)

/** How far the mouth of a socket or the lower face of a spanner lies below the tool's origin. Bits go into the head and have none. */
export const MOUTH: Record<string, number> = { tool_socket_10: 0.004, tool_socket_13: 0.009, tool_deep_10: 0.009, tool_socket_h17: 0.012, tool_socket_h21: 0.012, tool_breaker_19: 0.012, tool_torque_19: 0.012, tool_torque_17: 0.012, tool_torque_21: 0.012, tool_torque_13: 0.012, tool_torque_18: 0.012, tool_socket_h18: 0.012, tool_socket_16: 0.009, tool_spanner_11: 0.0035, tool_spanner_13: 0.0035, tool_spanner_16: 0.0035, tool_spanner_18: 0.0035, tool_spanner_19: 0.0035, tool_spanner_21: 0.0035, tool_spanner_22: 0.0035 }
/** Bolts with a socket in their head are tightened with a bit, not with a socket. */
const INSIDE = /^(allen|hex_|t\d\d$|t\d\d_|torx)/
export const meshFor = (tool: string, target: string): string | undefined => { const m = TOOLS[tool]?.mesh; return m === 'tool_rag' && /drain_channel/.test(target) ? 'tool_rag_folded' : m === 'tool_torque_13' && (/_clip(_\d)?(__new)?$/.test(target) || INSIDE.test(toolFor(target.replace('__new', '')) ?? '')) ? 'tool_torque_bit' : m }
/** Distance of the tool from the tool point: a socket is pushed over the head down to its base, never through the part below. */
export function seating(rig: VehicleRig, id: string, mesh: string): number {
  const mouth = MOUTH[mesh], n = rig.nodes.get(id)
  if (mouth === undefined || !n || !REMOVAL[n.key]?.turns) return 0
  return Math.max(rig.headOf(n).base, rig.headOf(n).top - (mouth < 0.01 ? 0.0135 : 0.0175)) + mouth + 0.0004
}

/** How far a tool may sit above its full depth and still grip: at least 4 mm of the head for a socket or spanner, 3 mm of a bit in the socket of the head. */
export function liftRange(rig: VehicleRig, id: string, mesh: string): number[] {
  const n = rig.nodes.get(id); if (!n) return [0]
  const h = rig.headOf(n), over = MOUTH[mesh] === undefined ? 0.003 : Math.min(h.top - h.base, mesh.includes('spanner') ? 0.007 : 0.0175) - 0.004
  return [0, 0.0015, 0.003, 0.005, 0.0075, 0.01].filter((x) => x <= Math.max(0, over) + 1e-6)
}

/** Lengths of the extension bars, metres. Usual sizes; the manual names none, so they are illustrative. */
export const BARS = [0.075, 0.15, 0.25, 0.4]
export const extendable = (tool: string) => isRatchet(tool) && !/spanner|ring_19|filter_socket|hex_7|hex_key|compressor_key|carrier_21/.test(tool)
/** The spanner of the same size, for nuts that no socket reaches. Not for a torque wrench: tightening to a value needs the wrench. */
export const SPANNER_FOR: Record<string, string> = { ratchet_13: 'spanner_13', socket_13: 'spanner_13', ratchet_18: 'spanner_18' }
export const SPANNER = -1, CRANKED = -2, KEY = -3, INSERT = -4, LOW_BIT = -5
/** Ring insert for a torque wrench: grips a nut from the side where no socket fits over it. */
export const INSERT_FOR: Record<string, string> = { torque_small: 'spanner_13', torque_18: 'spanner_18' }
/** Torque wrenches: they need a socket, so a spanner cannot stand in for them. */
export const isTorque = (tool: string) => /torque/.test(tool)
/** The hand tool that stands in for a ratchet where its head has no room. */
export function standIn(tool: string, bar: number): string | undefined {
  if (bar === SPANNER) return SPANNER_FOR[tool]
  if (bar === CRANKED) return /^(spanner|carrier)_/.test(tool) ? tool : SPANNER_FOR[tool]
  if (bar === INSERT) return INSERT_FOR[tool]
  if (bar === LOW_BIT) return tool === 'torque_small' ? 'hex_key' : undefined
  return bar === KEY && tool === 'allen' ? 'hex_key' : undefined
}
const STROKE = 0.7, stiff = { on: false }
/** Holds the handle in the middle of its swing while the planner compares positions. */
export const holdStill = (on: boolean) => { stiff.on = on }
export function fitOf(tool: string, target: string) {
  const f = FITS[`${tool}|${target}`], old = EXTENSIONS[target] ?? 0
  return { angle: f?.angle ?? HANDLES[target] ?? 1.1, bar: f?.bar ?? (old < 0 ? (SPANNER_FOR[tool] ? old : 0) : old), stroke: f?.stroke ?? STROKE, reach: f?.reach ?? 0.2, lift: f?.lift ?? 0 }
}
/** A ring spanner with a cranked handle: the handle rises beside the ring, so that it passes over what lies next to the bolt. */
function crank(from: Object3D): Object3D {
  const out = from.clone(true)
  out.traverse((o) => {
    if (!(o as Mesh).isMesh) return
    const m = o as Mesh, g = m.geometry.clone(), p = g.getAttribute('position'), flat = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.014) / 0.024)); flat[3 * i] = x; flat[3 * i + 1] = p.getY(i) + 0.022 * t * t * (3 - 2 * t); flat[3 * i + 2] = z }
    g.setAttribute('position', new BufferAttribute(flat, 3)); g.computeVertexNormals(); m.geometry = g
  })
  return out
}
/** The cranked ring of a spanner on the lever of a torque wrench. */
function withInsert(wrench: Object3D, spanner: Object3D): Object3D {
  const low = spanner.name.includes('hex_key'), out = new Group(), ring = low ? spanner : crank(spanner); let blue: Mesh['material'] | undefined, end = 0
  wrench.traverse((o) => { if ((o as Mesh).isMesh) { const m = o as Mesh, p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getX(i) > end) { end = p.getX(i); blue = m.material } } })
  ring.traverse((o) => {
    if (!(o as Mesh).isMesh) return
    const m = o as Mesh, g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), pos: number[] = [], nor: number[] = []
    for (let i = 0; i < p.count; i += 3) if (Math.max(p.getX(i), p.getX(i + 1), p.getX(i + 2)) < 0.062) for (let k = 0; k < 3; k++) { pos.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); nor.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)) }
    // the long sides of the shank are single faces, so they are drawn again up to the lever
    const h = new BufferGeometry(); h.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); h.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); out.add(new Mesh(h, m.material))
  })
  const steel = new MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.32 }), y = low ? 0.03 : 0.022, rod = (r: number, a: number, b: number, m: Mesh['material']) => out.add(new Mesh(new CylinderGeometry(r, r, b - a, 20).rotateZ(Math.PI / 2).translate((a + b) / 2, y, 0), m))
  const from = new Vector3(low ? 0.004 : 0.0125, low ? y : 0.001, 0), to = new Vector3(0.042, y, 0), neck = new CylinderGeometry(0.0042, 0.0042, from.distanceTo(to), 16); neck.applyQuaternion(new Quaternion().setFromUnitVectors(Y, to.clone().sub(from).normalize())).translate((from.x + to.x) / 2, (from.y + to.y) / 2, 0); out.add(new Mesh(neck, steel))
  rod(0.0088, 0.042, end * 0.55, steel); rod(0.0132, end * 0.55, end, blue ?? steel)
  out.traverse((o) => { o.castShadow = true }); return out
}

/** The model of a tool. `tool_ratchet_13+0.15` is the ratchet with an extension bar between socket and handle, made on first use. */
export function toolModel(models: Map<string, Object3D>, name: string): Object3D | undefined {
  const have = models.get(name), [base, bar] = name.split(/[+~]/), from = have ?? models.get(base)
  const [wrench, ring] = name.split('^')
  if (!have && ring && models.get(wrench) && models.get(ring)) { const c = withInsert(models.get(wrench)!, models.get(ring)!); c.name = name; models.set(name, c); return c }
  if (!have && from && name.endsWith('~')) { const c = crank(from); c.name = name; models.set(name, c); return c }
  if (have || !bar || !from) return from
  const ext = Number(bar), out = new Group(), v = new Vector3(), parts: { g: BufferGeometry; m: Mesh['material'] }[] = []; let lever = Infinity
  from.traverse((o) => {
    if (!(o as Mesh).isMesh) return
    const m = new Matrix4(); for (let k: Object3D | null = o; k && k !== from; k = k.parent) { k.updateMatrix(); m.premultiply(k.matrix) }
    const src = (o as Mesh).geometry, g = src.index ? src.toNonIndexed() : src.clone(), p = g.getAttribute('position'), flat = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(flat, i * 3); if (Math.hypot(v.x, v.z) > 0.03) lever = Math.min(lever, v.y) }
    g.setAttribute('position', new BufferAttribute(flat, 3)); if (g.getAttribute('normal')) g.computeVertexNormals(); parts.push({ g, m: (o as Mesh).material })
  })
  // everything from just below the lever upwards moves back by the length of the bar
  const seam = lever - 0.012
  for (const { g, m } of parts) { const p = g.getAttribute('position') as BufferAttribute; for (let i = 0; i < p.count; i += 3) if (p.getY(i) >= seam && p.getY(i + 1) >= seam && p.getY(i + 2) >= seam) for (let k = 0; k < 3; k++) p.setY(i + k, p.getY(i + k) + ext); const mesh = new Mesh(g, m); mesh.castShadow = true; out.add(mesh) }
  const rod = new Mesh(new CylinderGeometry(0.0056, 0.0056, ext + 0.02, 20).translate(0, seam + ext / 2, 0), new MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.32 })); rod.castShadow = true; out.add(rod)
  out.name = name; models.set(name, out); return out
}

/** Parts that a tool is meant to touch: it measures, cleans, presses, pries or holds them. */
export const WORKS_ON: Record<string, RegExp> = {
  vernier: /__(pad_(outer|inner)|disc|carrier|caliper)$/, feeler: /__(lever|caliper)$/, micrometer: /__disc$/, rag: /__(pad_(outer|inner)|carrier|disc)$|^intake_(manifold|soot)$/, piston_press: /__(caliper|piston|pad_(outer|inner))$/, windback: /__(caliper|piston)$/,
  caliper_hook: /__(caliper|pin_boot_\d)$/, wedge: /__(trim_panel|switch_pack|pull_handle)$/, flat: /__(trim_panel|switch_pack)$/,
}
/** Tools that are not lined up with a fastener: a bottle hangs or is poured upright, whatever way the part points. */
const UPRIGHT = new Set(['bleed_bottle', 'brake_fluid', 'water'])
/** Tools that do not come from above. Next to the bonnet hinge there is no room over the reservoir. */
const COMES_FROM: Record<string, Vector3> = { brake_fluid: new Vector3(-0.94, 0.34, 0), water: new Vector3(-0.94, 0.34, 0) }

/** Where the active tool is: on the part, in line with its axis, turning with it. `beat` is a clock for prying motions. */
/** An inspection lamp shines at a part from a little way off instead of touching it. */
const LAMP_DISTANCE = 0.09
/** Tools that work from a distance: lamp and spray cans. */
const OFF: Record<string, number | undefined> = { flashlight: LAMP_DISTANCE, rust_remover: 0.15, brake_cleaner: 0.15 }
export function toolPose(state: AssemblyState | null, rig: VehicleRig, beat: number, position: Vector3, quaternion: Quaternion): string | null {
  const t = state?.tool ?? null, mesh0 = t ? meshFor(t.tool, t.target) : undefined
  if (!state || !t || !mesh0) return null
  const fit = fitOf(t.tool, t.target), swap = standIn(t.tool, fit.bar), mesh = swap ? TOOLS[swap].mesh! : mesh0
  const f = rig.toolFrame(t.target, TOOL_ANCHORS[t.target.replace('__new', '')])
  if (!f) return null
  const free = t.action !== 'UNSCREW' && t.action !== 'SCREW_IN' && !isRatchet(t.tool) ? APPROACH[`${t.tool}|${t.target.replace('__new', '')}`] : undefined
  if (free && !UPRIGHT.has(t.tool)) f.axis.set(...free)
  const threaded = t.action === 'UNSCREW' || t.action === 'SCREW_IN', removed = state.removed[t.target] ?? 0
  const r = REMOVAL[t.target], angle = r?.turns ? r.turns * 2 * Math.PI * turnShare(r, removed) : 0, ratchet = isRatchet(t.tool)
  // once the thread is free the tool is drawn back along the axis and put away; the bolt is taken out by hand
  const loose = r?.turns ? THREADED * (r.via[0]?.at ?? 0.5) : 1, away = threaded && r?.tray && !r.captive ? Math.max(0, removed - loose) : 0
  if (away > Math.min(0.12, fit.reach)) return null
  // a ratchet handle swings to and fro while the bit keeps turning
  // it is put on with the handle in the middle of its swing
  const swing = ratchet ? (stiff.on ? 0 : (Math.asin(Math.sin(angle * 0.9)) / (Math.PI / 2)) * fit.stroke * (1 - Math.min(1, t.gap * 8))) : angle
  quaternion.setFromUnitVectors(Y, f.axis).multiply(roll.setFromAxisAngle(Y, ratchet ? swing + fit.angle + (threaded ? 0 : (1 - Math.min(1, t.gap * 8)) * Math.sin(beat * 0.35) * Math.min(0.12, fit.stroke)) : threaded ? swing : 0))
  const pry = threaded || ratchet || t.tool === 'support' ? 0 : Math.sin((1 - t.gap) * Math.PI * 0.5) * 0.16 * Math.sin(beat) * (t.gap === 0 ? 1 : 0)
  if (pry) quaternion.multiply(roll.setFromAxisAngle(X, pry))
  if (UPRIGHT.has(t.tool)) quaternion.setFromAxisAngle(Y, t.tool === 'bleed_bottle' && f.point.z < 0 ? Math.PI : 0)
  const usual = COMES_FROM[t.tool], from = usual && free ? new Vector3(...free) : usual
  if (t.tool === 'bleed_bottle' && free) quaternion.setFromAxisAngle(Y, Math.atan2(free[0], free[2]))      // hangs wherever there is room
  if (from && free) quaternion.setFromAxisAngle(Y, Math.atan2(usual.z, usual.x) - Math.atan2(from.z, from.x))
  if (from) position.copy(f.point).addScaledVector(from, t.gap * t.gap * 0.2).addScaledVector(f.axis, 0.0005 + fit.lift)
  else position.copy(f.point).addScaledVector(f.axis, t.gap * t.gap * fit.reach + away * 0.6 + 0.0005 + (OFF[t.tool] ?? seating(rig, t.target, mesh) + fit.lift))
  if ((fit.bar === INSERT || fit.bar === LOW_BIT) && swap) return `${mesh0}^${mesh}`
  if (fit.bar === CRANKED && swap) return `${mesh}~`
  return extendable(t.tool) && fit.bar > 0 ? `${mesh}+${fit.bar}` : mesh
}
