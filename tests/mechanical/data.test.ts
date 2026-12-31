import { beforeAll, describe, expect, it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { frame, rig } from '../../src/engine/runtime'
import { checkSequence } from '../../src/engine/mechanics/graph'
import { fastenerRegister, measureFastener } from '../../src/engine/mechanics/fasteners'
import { fitsHeadlight, PROCEDURES, REMOVAL, ROUTES, SEATS } from '../../src/vehicles/audi/a4-b6'
import { loadWorld } from './world'

const rigPose = () => ({ ...frame.pose! })
beforeAll(async () => { await loadWorld() }, 120_000)

describe('mechanical data', () => {
  it('lets no part leave while a bolt, clip or plug still holds it', () => { expect(PROCEDURES.flatMap((p) => checkSequence(p).map((v) => `${p.id} step ${v.index + 1}: ${v.text}`))).toEqual([]) })
  it('has a complete entry for every bolt and nut', () => {
    const bad: string[] = [], used = new Set(PROCEDURES.flatMap((p) => p.steps.flatMap((s) => s.actions.flatMap((a) => (/SCREW/.test(a.type) ? a.targets : [])))))
    for (const f of fastenerRegister(rig)) {
      if (Math.abs(new Vector3(...f.axis).length() - 1) > 1e-3) bad.push(`${f.id}: axis`)
      if (!/^(bolt|nut|captive bolt)$/.test(f.kind)) continue
      const m = measureFastener(rig, rig.nodes.get(f.id)!)!
      if (!f.attached.length) bad.push(`${f.id}: holds nothing`)
      if (used.has(f.id) && !f.tool) bad.push(`${f.id}: no tool`)
      if (f.pitch <= 0.0002 || f.pitch > 0.0031) bad.push(`${f.id}: ${(f.pitch * 1000).toFixed(2)} mm per turn`)
      if (m.offCentre > 0.002) bad.push(`${f.id}: turns ${(m.offCentre * 1000).toFixed(1)} mm beside its own middle`)
    }
    expect(bad).toEqual([])
  })
  it('turns every bolt about its own axis and moves it nowhere else until the thread is free', () => {
    const bad: string[] = [], q0 = new Quaternion(), q1 = new Quaternion(), s = new Vector3(), v = new Vector3()
    for (const f of fastenerRegister(rig)) {
      if (!/^(bolt|nut|captive bolt|cap)$/.test(f.kind) || !f.removal[0]?.axial) continue
      const n = rig.nodes.get(f.id)!, r = REMOVAL[f.id], first = r.via[0].at, head = n.tip, pose = { removed: {}, window: 0, channels: {} } as never as Parameters<typeof rig.apply>[0], base = { ...(rigPose()), ...pose }
      const ax = n.axis!, free = first * (r.tray && !r.captive && f.turns >= 1 ? 0.7 : 1), O = n.object
      rig.apply({ ...base, removed: {} }); const p0 = head.clone().applyQuaternion(O.quaternion).add(O.position); q0.copy(O.quaternion)
      let out = 0
      for (let k = 1; k <= 12; k++) {
        rig.apply({ ...base, removed: { [f.id]: (free * k) / 12 } })
        const p = head.clone().applyQuaternion(O.quaternion).add(O.position).sub(p0), along = p.dot(ax), side = p.addScaledVector(ax, -along).length()
        if (side > 1e-5) { bad.push(`${f.id}: ${(side * 1000).toFixed(2)} mm sideways`); break }
        if (Math.sign(along) !== Math.sign(f.removal[0].axial) || Math.abs(along) < out - 1e-9) { bad.push(`${f.id}: goes back in`); break }
        out = Math.abs(along); q1.copy(O.quaternion).multiply(q0.clone().invert()); s.set(q1.x, q1.y, q1.z)
        if (s.length() > 1e-4 && v.copy(s).normalize().cross(ax).length() > 1e-4) { bad.push(`${f.id}: turns about another axis`); break }
      }
    }
    expect(bad).toEqual([])
  })
  it('has both sides of the car laid out as mirror images', () => {
    // same bolts and plugs, same removal, axes and paths mirrored at the middle of the car
    const other = (id: string) => id.replace(/_l(?=_|$)/, '_#').replace(/_r(?=_|$)/, '_l').replace('_#', '_r').replace(/(^|_)fl(?=_)/, '$1##').replace('##', 'fr').replace(/(^|_)rl(?=_)/, '$1##').replace('##', 'rr'), bad: string[] = [], all = new Map(fastenerRegister(rig).map((f) => [f.id, f]))
    for (const f of all.values()) {
      const g = all.get(other(f.id)); if (!g || g === f || !/_l(_|$)|(^|_)(fl|rl)_/.test(f.id)) continue
      const d = Math.hypot(f.axis[0] - g.axis[0], f.axis[1] - g.axis[1], f.axis[2] + g.axis[2]), h = Math.hypot(f.head[0] - g.head[0], f.head[1] - g.head[1], f.head[2] + g.head[2])
      if (d > 0.02 && !/headlight.*(clip|cover_screw)|cable_clip/.test(f.id)) bad.push(`${f.id}: axis differs by ${d.toFixed(2)}`)
      if (h > 0.003) bad.push(`${f.id}: ${(h * 1000).toFixed(0)} mm off its mirror image`)
      // the workshop manual has the levelling motor turn clockwise on the left and anti-clockwise on the right
      if (f.kind !== g.kind || f.turns !== (/motor_range$/.test(f.id) ? -g.turns : g.turns)) bad.push(`${f.id}: other movement than ${g.id}`)
    }
    expect(bad).toEqual([])
  })
  it('names parts of the right side and of one headlight type only', () => {
    const bad: string[] = []
    for (const p of PROCEDURES) for (const s of p.steps) for (const a of s.actions) for (const id of a.targets) {
      if (!rig.nodes.has(id)) continue
      if (!fitsHeadlight(id, p.headlight?.[0] ?? 'halogen')) bad.push(`${p.id}/${s.id}: ${id} belongs to another headlight`)
      if (REMOVAL[id]?.tray && !(ROUTES[id.replace(/@.*/, '')] || SEATS[id])) if (/REMOVE_COMPONENT/.test(a.type) && (a.to ?? 1) >= 1 && ROUTES[id] === undefined) bad.push(`${p.id}/${s.id}: no checked way for ${id}`)
    }
    expect([...new Set(bad)]).toEqual([])
  })
})
