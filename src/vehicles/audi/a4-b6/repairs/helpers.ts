import { Euler, Vector3 } from 'three'
import type { AnimationAction, CameraPreset, ChannelId, SafetyWarning } from '../../../../types'
import { HINGE_PIVOT, OPEN_ANGLE } from '../vehicle'

export const D = 'door_fl__'
export const d = (...ids: string[]) => ids.map((i) => D + i)
export const range = (p: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${D}${p}_${a + i}`)

/** Camera on a point of the opened front left door, given in closed-door coordinates. */
export function doorCam(id: string, name: string, x: number, y: number, dist: number, yaw = 0, pitch = 8, z = 0.72): CameraPreset {
  const hinge = new Vector3(-0.846, 0.6, 0.792).add(new Vector3(...HINGE_PIVOT.door_fl.pivot)), q = new Euler(0, (-OPEN_ANGLE.front * Math.PI) / 180, 0)
  const t = new Vector3(x, y, z).sub(hinge).applyEuler(q).add(hinge)
  const e = (pitch * Math.PI) / 180, p = new Vector3()
  // turn outwards until the line of sight clears the B-pillar and the rear door
  for (let deg = yaw; deg < 80; deg += 2) {
    const a = (deg * Math.PI) / 180
    p.copy(t).addScaledVector(new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).applyEuler(q), dist)
    const atPillar = p.x > 0.12 ? t.z + ((p.z - t.z) * (0.12 - t.x)) / (p.x - t.x) : 9
    if (Math.min(atPillar, p.x > 0.12 ? p.z : 9) > 1.12) break
  }
  const r = (v: Vector3) => v.toArray().map((n) => Math.round(n * 1000) / 1000) as [number, number, number]
  return { id, name, position: r(p), target: r(t), fov: 34 }
}
export const cam = (id: string, name: string, position: CameraPreset['position'], target: CameraPreset['target'], fov = 34): CameraPreset => ({ id, name, position, target, fov })

/** Lays actions out one after another; `par` starts together with the previous one. */
export class Seq {
  readonly list: AnimationAction[] = []
  private t = 0.5
  private last = 0.5
  private push(a: Omit<AnimationAction, 'at'>, gap = 0.12) { this.last = this.t; this.list.push({ ...a, at: this.t }); this.t += a.duration + gap; return this }
  unscrew(targets: string[], tool: string, each = 1.9, to = 1) { return this.push({ type: 'UNSCREW', targets, tool, duration: each * targets.length, to }) }
  screw(targets: string[], tool: string, each = 1.9, to = 0, from?: number) { return this.push({ type: 'SCREW_IN', targets, tool, duration: each * targets.length, to, from }) }
  /** Final tightening. The dial in the panel shows `nm`, which must come from a verified specification. */
  torque(targets: string[], tool: string, nm: number, each = 1.7) { return this.push({ type: 'SCREW_IN', targets, tool, duration: each * targets.length, to: 0, torque: nm }) }
  clips(targets: string[], tool: string, each = 0.55) { return this.push({ type: 'REMOVE_CLIP', targets, tool, duration: each * targets.length }) }
  remove(id: string, duration = 2, to = 1, tool?: string) { return this.push({ type: 'REMOVE_COMPONENT', targets: [id], duration, to, tool }) }
  install(id: string, duration = 2, to = 0) { return this.push({ type: 'INSTALL_COMPONENT', targets: [id], duration, to }) }
  disconnect(id: string, tool?: string, duration = 1.5) { return this.push({ type: 'DISCONNECT', targets: [id], duration, tool }) }
  connect(id: string, duration = 1.2) { return this.push({ type: 'CONNECT', targets: [id], duration }) }
  channel(channel: ChannelId, to: number, duration = 1.8) { return this.push({ type: 'PLAY_ANIMATION', targets: [], channel, to, duration }) }
  show(targets: string[], duration = 1.6) { return this.push({ type: 'HIGHLIGHT_COMPONENT', targets, duration }) }
  tool(tool: string, target: string, duration = 2) { return this.push({ type: 'SHOW_TOOL', targets: [target], tool, duration }) }
  fade(targets: string[], opacity: number, duration = 0.5) { return this.push({ type: 'SET_TRANSPARENCY', targets, opacity, duration }) }
  explode(target: 'door' | 'regulator' | 'system', to = 1, duration = 1.6) { return this.push({ type: 'EXPLODE_ASSEMBLY', targets: [target], to, duration }) }
  restore(target: 'door' | 'regulator' | 'system', duration = 1.4) { return this.push({ type: 'RESTORE_ASSEMBLY', targets: [target], duration }) }
  wait(s: number) { this.t += s; return this }
  /** Start the next action together with the previous one. */
  together(offset = 0) { this.t = this.last + offset; return this }
}
/** View whose heights count from the workshop floor, for whole-car pictures on the lift. */
export const ground = (id: string, name: string, position: CameraPreset['position'], target: CameraPreset['target'], fov = 34): CameraPreset => ({ ...cam(id, name, position, target, fov), ground: true })
export const seq = () => new Seq()
export const warn = (level: SafetyWarning['level'], text: string): SafetyWarning => ({ level, text })

export const CAM = {
  bay: cam('bay', 'Work bay', [2.7, 1.75, 3.3], [-0.45, 0.72, 1.95], 38),
  doorWide: cam('door-wide', 'Door, inner side', [1.5, 1.3, 1.95], [-0.55, 0.78, 1.3], 38),
  doorTop: doorCam('door-top', 'Upper trim edge', -0.33, 0.78, 1.15, 10, 24),
  grip: doorCam('door-grip', 'Pull handle', -0.35, 0.69, 0.62, 12, -12, 0.65),
  edge: doorCam('door-edge', 'Panel edge', -0.33, 0.55, 1.5, 20, 6),
  handle: doorCam('door-handle', 'Handle cable', -0.62, 0.73, 0.62, 48, 22),
  switchPack: doorCam('door-switch', 'Switch pack connector', -0.33, 0.69, 0.6, 58, 6, 0.69),
  inner: doorCam('door-inner', 'Inner door sheet', -0.36, 0.62, 1.45, 4, 6),
  motor: doorCam('door-motor', 'Window motor', -0.62, 0.61, 0.62, 14, 10),
  speaker: doorCam('door-speaker', 'Speaker', -0.64, 0.43, 0.75, 12, 10),
  rails: doorCam('door-rails', 'Lower rail ends', -0.4, 0.44, 0.85, 8, 4),
  frontBolts: doorCam('door-front-bolts', 'Front frame bolts', -0.76, 0.82, 0.58, 26, 8),
  rearBolts: doorCam('door-rear-bolts', 'Rear frame bolts', 0.12, 0.85, 0.62, 50, 10, 0.76),
  lift: cam('lift', 'Frame assembly', [2.3, 1.75, 3.0], [-0.75, 1.02, 2.1], 42),
  stand: cam('stand', 'Frame assembly on the stand', [0.95, 1.25, 3.6], [-0.9, 0.72, 3.9], 40),
  glassBolts: cam('glass-bolts', 'Glass carriers', [0.02, 0.92, 3.7], [-0.92, 0.55, 3.8], 34),
  railTops: cam('rail-tops', 'Upper rail ends', [-1.95, 1.35, 3.6], [-0.95, 0.78, 3.82], 34),
  bench: cam('bench', 'Regulators on the bench', [1.35, 1.65, 4.3], [0.3, 0.68, 4.22], 38),
  cables: cam('cables', 'Regulator on the bench', [1.3, 1.6, 3.86], [0.3, 0.68, 3.82], 36),
  window: cam('window', 'Window from outside', [-0.6, 1.35, 3.3], [-0.55, 0.85, 1.3], 38),
}
