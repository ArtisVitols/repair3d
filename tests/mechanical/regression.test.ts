import { Box3, Mesh, Vector3, type Object3D } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { stepDuration } from '../../src/engine/animation/timeline'
import { cutLength } from '../../src/engine/mechanics/collision'
import { fastenerRegister } from '../../src/engine/mechanics/fasteners'
import { rig, tick } from '../../src/engine/runtime'
import { useRepair } from '../../src/stores/repair'
import type { RepairProcedure } from '../../src/types'
import { contactRule, plain } from '../../src/engine/mechanics/contacts'
import { flights, situations } from '../../src/engine/mechanics/planner'
import { fitOf, toolModel } from '../../src/engine/mechanics/tool'
import { drives, padWear } from '../../src/vehicles/audi/a4-b6/kinematics/drives'
import { PROCEDURES, REMOVAL } from '../../src/vehicles/audi/a4-b6'
import { loadWorld, toolModels } from './world'

/** One test for every significant fault that was found and corrected. They must never come back. See MECHANICAL_AUDIT.md. */
const at = (p: RepairProcedure, index: number, time: number) => { useRepair.setState({ procedure: p.id, index, time, playing: false } as never); tick(0) }
const own = (id: string) => { const out: Mesh[] = [], walk = (o: Object3D) => { if ((o as Mesh).isMesh) out.push(o as Mesh); for (const c of o.children) if (!rig.nodes.has(c.name)) walk(c) }; const n = rig.nodes.get(id); if (n) walk(n.object); return out }
const cut = (a: string, b: string, limit = 0.3) => { let l = 0; for (const x of own(a)) { x.updateWorldMatrix(true, false); for (const y of own(b)) { y.updateWorldMatrix(true, false); l += cutLength(x, x.matrixWorld, y, y.matrixWorld, limit, 'full') } } return l }
const v = new Vector3()

beforeAll(async () => { await loadWorld() }, 120_000)

describe('headlight screws', () => {
  const jobs = PROCEDURES.filter((p) => /headlight|bulbs-(front|xenon|bixenon)|ballast/.test(p.id) && p.steps.some((s) => s.actions.some((a) => a.targets.some((t) => /^headlight_bolt_/.test(t)))))
  it('are found in the jobs of all three headlight types on both sides', () => { for (const t of ['halogen', 'xenon', 'bixenon']) for (const s of ['l', 'r']) expect(jobs.some((p) => p.id === `headlight-${t}-${s}`)).toBe(true) })
  it.each(jobs.map((p) => [p.id, p] as const))('%s: never touch the side skirt, a wing, the bumper, the bonnet, a door or a wheel', (_, p) => {
    const body = [...rig.nodes.keys()].filter((id) => /^(sill_trim|fender_[lr]|bumper_front|hood_panel|grille|door_(fl|fr|rl|rr)__outer_skin|rear_door.*|wheel_.*|tire_.*|wheel_liners|body_structure|windshield)$/.test(id))
    expect(body).toEqual(expect.arrayContaining(['sill_trim', 'fender_l', 'fender_r', 'bumper_front', 'hood_panel']))
    const bad = new Set<string>()
    p.steps.forEach((s, i) => {
      const bolts = [...new Set(s.actions.flatMap((a) => a.targets))].filter((t) => /^headlight_bolt_|^air_duct_bolt_/.test(t)); if (!bolts.length) return
      const end = stepDuration(s); for (let k = 0; k <= 60; k++) { at(p, i, (end * k) / 60); for (const b of bolts) for (const o of body) if (cut(b, o, 0.02) > 0.012) bad.add(`${b} × ${o} in ${s.id} at ${Math.round((100 * k) / 60)} %`) }
    })
    expect([...bad]).toEqual([])
  }, 60_000)
  it('leave straight along their own thread, towards the head', () => {
    const seen = new Set<string>()
    for (const p of jobs) p.steps.forEach((s, i) => {
      const bolts = [...new Set(s.actions.filter((a) => a.type === 'UNSCREW').flatMap((a) => a.targets.filter((t) => /^headlight_bolt_/.test(t))))].filter((b) => !seen.has(`${b}|${s.id}|${p.headlight ?? ''}`)); if (!bolts.length) return
      const track = bolts.map((b) => { seen.add(`${b}|${s.id}|${p.headlight ?? ''}`); const n = rig.nodes.get(b)!; return { b, n, axis: n.axis!.clone(), home: new Vector3().setFromMatrixPosition(rig.restWorld(n)), out: 0, free: false } }), end = stepDuration(s)
      for (let k = 0; k <= 240; k++) {
        at(p, i, (end * k) / 240)
        for (const t of track) {
          if (t.free) continue
          const d = v.setFromMatrixPosition(t.n.object.matrixWorld).sub(t.home).clone(), along = d.dot(t.axis)
          if (d.length() > 0.02) { t.free = true; continue }      // clear of its hole
          expect(d.addScaledVector(t.axis, -along).length(), `${p.id} ${t.b} moves sideways in its thread`).toBeLessThan(0.0008); expect(along).toBeGreaterThan(-1e-5); t.out = Math.max(t.out, along)
        }
      }
      for (const t of track) expect(t.out, `${t.b} comes out`).toBeGreaterThan(0.001)
    })
    expect(seen.size).toBeGreaterThanOrEqual(8)
  }, 60_000)
})

describe('geometry', () => {
  it('window glass passes beside the door lock at every height', () => {
    const base = { removed: {}, frozen: {}, explode: new Map(), hinges: new Map(), drumSpin: 0, floor: 0, drives: new Map() }
    for (const w of [0, 0.25, 0.5, 0.75, 1]) { rig.apply({ ...base, window: w } as never); for (const o of ['lock', 'exterior_handle_mechanism']) expect(cut('door_fl__glass', `door_fl__${o}`), `${o} with the window at ${w}`).toBe(0) }
  })
  it('every bolt has a head, an axis and a tool that fits it', () => {
    for (const f of fastenerRegister(rig)) { if (!REMOVAL[f.id]?.turns) continue; expect(f.axis.every(Number.isFinite) && Math.abs(Math.hypot(...f.axis) - 1) < 1e-3, f.id).toBe(true); expect(f.length, f.id).toBeGreaterThan(0) }
  })
  it('every part that is put down stands on its bench, neither above nor in it', () => {
    const wrong: string[] = [], all = [...rig.nodes.values()], at = (removed: Record<string, number>) => rig.apply({ removed, window: 0, frozen: {}, explode: new Map(), hinges: {}, drumSpin: 0 })
    // as in the app: the leads are bent before the height of a part is measured for the first time
    at({}); at({ headlight_l: 0.5, headlight_r: 0.5 }); for (const n of all) { n.foot = undefined; n.middle = undefined }
    for (const [id, r] of Object.entries(REMOVAL)) {
      const n = rig.nodes.get(id); if (!n || !r.tray?.stand || r.follows || r.draw || r.captive) continue
      rig.apply({ removed: { [id]: 1 }, window: 0, frozen: {}, explode: new Map(), hinges: {}, drumSpin: 0 }); rig.root.updateMatrixWorld(true)
      let low = Infinity; const walk = (o: Object3D) => { const k = rig.nodes.get(o.name); if (k && k.id !== k.key) return; if ((o as Mesh).isMesh) { const P = (o as Mesh).geometry.getAttribute('position'); for (let i = 0; i < P.count; i++) low = Math.min(low, v.fromBufferAttribute(P as never, i).applyMatrix4(o.matrixWorld).y) }; for (const c of o.children) walk(c) }; walk(n.object)
      if (Math.abs(low - r.tray.position[1]) > 0.004) wrong.push(`${id} ${Math.round((low - r.tray.position[1]) * 1000)} mm`)
    }
    expect(wrong).toEqual([])
  }, 60_000)
  it('the leads inside the old headlight stay with it while the new one is fitted', () => {
    for (const lamp of ['headlight_l', 'headlight_r']) {
      rig.apply({ removed: { [lamp]: 1, [`${lamp}__new`]: 0.5 }, window: 0, frozen: {}, explode: new Map(), hinges: {}, drumSpin: 0 }); rig.root.updateMatrixWorld(true)
      const wire = new Box3().setFromObject(rig.nodes.get(`${lamp}__wire_turn`)!.object, true), size = wire.getSize(new Vector3())
      expect(size.length(), lamp).toBeLessThan(0.12)
      const live = rig.nodes.get(`${lamp}__x_lead`)!.object as Mesh, copy = rig.nodes.get(`${lamp}__new__x_lead`)!.object as Mesh
      expect(rig.original.get(copy)!.geometry, 'the copy has a built shape of its own').not.toBe(live.geometry)
    }
  })
  it('contact rules reach the rear wheels, which carry their side in the name', () => {
    expect(['upright_rl', 'upright_fr', 'hub_rr', 'wheel_rl', 'rear_damper_top_l_1', 'brake_rl__disc', 'headlight_r__b_housing'].map(plain)).toEqual(['upright_r', 'upright_f', 'hub_r', 'wheel_r', 'rear_damper_top_1', 'brake__disc', 'headlight__b_housing'])
    expect(contactRule('upright_rl', 'rear_upper_link_l')?.kind).toBe('joint'); expect(contactRule('upright_rl', 'hood_panel')).toBeNull()
  })
  it('the front left door swings open without cutting into the pillar', () => {
    const p = PROCEDURES.find((x) => x.id === 'remove-trim')!, k = p.steps.findIndex((s) => s.id === 'open-door'), end = stepDuration(p.steps[k])
    for (const part of ['inner_shell', 'trim_panel', 'window_frame', 'glass', 'lock']) for (let i = 0; i <= 12; i++) { at(p, k, (end * i) / 12); if (i > 3) expect(cut(`door_fl__${part}`, 'body_structure'), `${part} at ${i} of 12`).toBeLessThan(0.18) }
  }, 60_000)
  it('a tool with an extension bar is longer by exactly that bar', () => {
    const box = (o: Object3D) => new Box3().setFromObject(o), a = box(toolModels.get('tool_socket_13')!), b = box(toolModel(toolModels, 'tool_socket_13+0.15')!)
    expect(b.max.y - a.max.y).toBeCloseTo(0.15, 3); expect(b.min.y).toBeCloseTo(a.min.y, 4)
  })
  it('bolts that need a bar or a spanner have it in the tool list of their step', () => {
    for (const p of PROCEDURES) for (const s of p.steps) for (const a of s.actions) if (a.type === 'UNSCREW' || a.type === 'SCREW_IN') for (const t of a.targets) if (fitOf(a.tool ?? '', t).bar > 0) expect(s.tools, `${p.id}/${s.id} ${t}`).toContain('extension')
  })
  it('the bi-xenon bulbs pass the opening they are taken out through', () => {
    for (const id of ['bulbs-bixenon-l', 'bulbs-bixenon-r']) { const p = PROCEDURES.find((x) => x.id === id)!, side = id.at(-1); p.steps.forEach((s, i) => { for (const t of new Set(s.actions.flatMap((a) => a.targets))) if (/__(k_bulb|bulb_high|k_bulb_side)$/.test(t)) { const end = stepDuration(s); for (let k = 0; k <= 40; k++) { at(p, i, (end * k) / 40); expect(cut(t, `headlight_${side}__b_housing`), `${t} in ${s.id} at ${k} of 40`).toBeLessThan(0.05) } } }) }
  }, 60_000)
})

describe('mechanisms and paths corrected in the mechanical overhaul', () => {
  const still = { window: 0, frozen: {}, explode: new Map(), hinges: {}, drumSpin: 0 }, place = (id: string) => new Vector3().setFromMatrixPosition(rig.nodes.get(id)!.object.matrixWorld)
  const pose = (removed: Record<string, number>) => { rig.apply({ removed, ...still } as never); rig.root.updateMatrixWorld(true) }
  it('bolts that are started by hand and then tightened get a planned path as well', () => {
    const f = flights(PROCEDURES); for (const id of ['turbo_nut_1', 'turbo_nut_1__new', 'brake_rl__caliper_bolt_1__new', 'intake_bolt_3', 'intake_bolt_5']) expect(f.has(id), id).toBe(true)
  })
  it('the old damper rod stays with the old damper when the new one is fitted', () => {
    pose({}); const rest = place('rear_damper_rod_l').distanceTo(place('rear_damper_body_l'))
    pose({ rear_damper_body_l: 1, rear_damper_body_l__new: 0 }); expect(place('rear_damper_rod_l').distanceTo(place('rear_damper_body_l'))).toBeCloseTo(rest, 2)
  })
  it('turbocharger nuts come off their studs beside the housing, not into it', () => {
    for (const i of [1, 2, 3]) for (const k of [0.1, 0.25, 0.4, 0.5]) { pose({ [`turbo_nut_${i}`]: k }); expect(cut(`turbo_nut_${i}`, 'turbocharger', 0.2), `nut ${i} at ${k}`).toBeLessThan(0.045) }
  })
  it('the steering pipes leave their eyes sideways, clear of bolt and housing', () => {
    pose({}); for (const [hose, bolt] of [['ps_hose_pressure', 'ps_rack_pressure_bolt'], ['ps_hose_return', 'ps_rack_return_bolt']]) { expect(cut(hose, bolt, 0.2), bolt).toBeLessThan(0.1); expect(cut(hose, 'steering_rack', 0.2), hose).toBeLessThan(0.1) }
  })
  it('a step along the axis can go aside at the same time', () => {
    const id = 'headlight_l__k_bulb_side', r = REMOVAL[id], w = r.via.find((x) => x.axial !== undefined && x.offset)!; expect(w).toBeTruthy()
    pose({ [id]: 0 }); const home = place(id); pose({ [id]: w.at }); const n = rig.nodes.get(id)!, d = place(id).sub(home); expect(d.length()).toBeGreaterThan(Math.abs(w.axial!)); expect(n.axis).toBeTruthy()
  })
  it('the regulator drum swings clear of the inner sheet only while the frame is lifted', () => {
    const z = (f: number) => drives({ get: () => 0, sim: {}, removed: { door_fl__frame_assembly: f }, turn: 0, condition: () => 1 } as never).get('door_fl__drum_housing')?.offset?.[2] ?? 0
    expect(z(0)).toBe(0); expect(z(0.2)).toBeGreaterThan(0.02); expect(z(1)).toBe(0)
  })
  it('the exhaust pipe is pushed back before the gasket and the turbocharger come off its studs', () => {
    for (const k of [0.05, 0.1, 0.2]) { pose({ exhaust_front_pipe: 1, exhaust_gasket: 1, turbocharger: k }); expect(cut('turbocharger', 'exhaust_front_pipe'), `turbocharger at ${k}`).toBeLessThan(0.01); pose({ exhaust_front_pipe: 1, exhaust_gasket: k }); expect(cut('exhaust_gasket', 'exhaust_front_pipe'), `gasket at ${k}`).toBeLessThan(0.01) }
    const p = PROCEDURES.find((x) => x.id === 'turbo-replace')!, order = p.steps.flatMap((s) => s.actions.flatMap((x) => x.targets.map((t) => `${x.type} ${t}`))), first = (id: string) => order.findIndex((x) => /REMOVE|DISCONNECT|UNPLUG/.test(x) && x.endsWith(` ${id}`))
    expect(first('exhaust_front_pipe')).toBeGreaterThanOrEqual(0); expect(first('exhaust_front_pipe')).toBeLessThan(first('exhaust_gasket')); expect(first('exhaust_gasket')).toBeLessThan(first('turbocharger'))
  })
  it('the turbocharger stays clear of the manifold studs, the engine mount and the frame rail on its way out', () => {
    for (let k = 0.02; k <= 0.6; k += 0.02) { pose({ exhaust_front_pipe: 1, exhaust_gasket: 1, turbo_bracket: 1, turbo_oil_return: 1, turbo_oil_supply: 1, vacuum_hose_turbo: 1, turbo_nut_1: 1, turbo_nut_2: 1, turbo_nut_3: 1, intake_hose: 1, turbocharger: k }); for (const o of ['engine_studs', 'engine_mounts', 'exhaust_manifold', 'bay_structure']) expect(cut('turbocharger', o), `${o} at ${k.toFixed(2)}`).toBeLessThan(0.03) }
  }, 60_000)
  it('the intake gasket leaves the cylinder head, it does not dive into it', () => {
    pose({ intake_gasket: 0 }); const z = place('intake_gasket').z; for (const k of [0.05, 0.1, 0.2, 0.3]) { pose({ intake_gasket: k }); expect(place('intake_gasket').z, `at ${k}`).toBeLessThan(z) }
  })
  it('both front brakes have their hose', () => { for (const c of ['fl', 'fr', 'rl', 'rr']) expect(own(`brake_${c}__hose`).length, c).toBeGreaterThan(0) })
  it('new brake pads are not worn', () => {
    const x = { removed: { brake_fl__pad_inner: 1, brake_fl__pad_inner__new: 0 }, condition: () => 1 } as never; expect(padWear('fl', 'inner', x)).toBeCloseTo(0, 6)
  })
})

it('every spanner or insert that stands in for a ratchet exists', async () => {
  const { SPANNER_FOR, INSERT_FOR } = await import('../../src/engine/mechanics/tool'), { TOOLS: all } = await import('../../src/vehicles/audi/a4-b6')
  expect([...Object.values(SPANNER_FOR), ...Object.values(INSERT_FOR)].filter((x) => !all[x]?.mesh)).toEqual([])
})

it('nothing is taken out downwards while the car stands on its wheels', () => {
  // the ballast is taken off a headlight on the bench, the trim off the open tailgate
  const low: string[] = []
  for (const [part, list] of flights(PROCEDURES)) {
    if (/^door_fl__|x_ballast|^tailgate_trim/.test(part) || Math.min(0, ...(REMOVAL[part.replace(/@.*/, '')]?.via ?? []).map((v) => v.offset?.[1] ?? 0)) > -0.12) continue
    if (situations(list).some((s) => !s.lifted)) low.push(part)
  }
  expect(low).toEqual([])
}, 60_000)
it('a job starts with the lift down and the wheels straight, whatever was done before', async () => {
  const { pose } = await import('../../src/engine/mechanics/audit'), { frame, channels } = await import('../../src/engine/runtime'), job = (id: string) => PROCEDURES.find((p) => p.id === id)!
  const up = job('handbrake-cables'); pose(up, up.steps.findIndex((x) => x.id === 'out'), 0.1); expect(frame.floor).toBeLessThan(-0.4)
  pose(job('intake-manifold'), 0, 0.1); expect(frame.floor).toBeCloseTo(0); expect(channels.get('steer')).toBeCloseTo(0.5)
})
