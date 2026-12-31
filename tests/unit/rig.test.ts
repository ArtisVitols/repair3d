import { readFileSync } from 'node:fs'
import { Mesh, BufferGeometry, Object3D, Vector3 } from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { VehicleRig, type RigPose } from '../../src/engine/assembly/rig'
import { carriagePoint } from '../../src/engine/assembly/kinematics'
import { explodeOffsets } from '../../src/engine/runtime'
import { addSpareHeadlights, COMPONENTS, NEW, partInfo, FLEXIBLE, MODULES, PROCEDURES, REMOVAL, REPLACEABLE, SPARES } from '../../src/vehicles/audi/a4-b6'
import { evaluate, stepDuration } from '../../src/engine/animation/timeline'

vi.stubGlobal('window', { innerWidth: 1440 })
/** Scene graph from the shipped GLB files, without geometry. */
function scene(name: string): Object3D {
  const b = readFileSync(`public/models/${name}.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString())
  const nodes: Object3D[] = j.nodes.map((n: { name: string; mesh?: number; translation?: number[]; extras?: object }) => { const o = n.mesh === undefined ? new Object3D() : new Mesh(new BufferGeometry()); o.name = n.name; o.userData = { ...n.extras, name: n.name }; if (n.translation) o.position.fromArray(n.translation); return o })
  j.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => nodes[i].add(nodes[c])))
  const root = new Object3D(); for (const i of j.scenes[0].nodes) root.add(nodes[i]); return root
}
const rest = (): RigPose => ({ removed: {}, window: 0, frozen: {}, explode: new Map(), hinges: {}, drumSpin: 0 })
let rig: VehicleRig
beforeAll(() => {
  rig = new VehicleRig(partInfo, { door_fl: { axis: 'y', angle: -1.2 } })
  for (const [id, f] of Object.entries(FLEXIBLE)) rig.flexible.set(id, f)
  rig.add(scene('exterior')); addSpareHeadlights(rig, false); for (const id of REPLACEABLE) rig.duplicate(id, NEW); rig.add(scene('door')); rig.duplicate('door_fl__regulator', NEW); rig.add(scene('interior')); rig.add(scene('engine')); for (const id of SPARES.engine) rig.duplicate(id, NEW)
  for (const [id, m] of Object.entries(MODULES)) { rig.add(scene(id)); if (id === 'xenon') addSpareHeadlights(rig, true); for (const r of m.replaceable) rig.duplicate(r, NEW, false); rig.sort() }
})
const snapshot = () => [...rig.nodes.values()].map((n) => [...n.object.matrixWorld.elements])
const world = (id: string) => new Vector3().setFromMatrixPosition(rig.nodes.get(id)!.object.matrixWorld)

describe('assets', () => {
  it('contain a mesh for every catalogued component', () => { for (const c of COMPONENTS) expect(rig.nodes.has(c.id) || [...rig.nodes.keys()].some((k) => k.startsWith(`${c.id}@`)), c.id).toBe(true) })
  it('have a node for every removal path', () => { for (const id of Object.keys(REMOVAL)) expect(rig.nodes.has(id), id).toBe(true) })
  it('are the Avant: tailgate, roof rails and rear quarter are present', () => { for (const id of ['tailgate_panel', 'roof_rails', 'cargo_cover', 'body_side_l', 'spare_wheel_well']) expect(rig.nodes.has(id)).toBe(true) })
})
describe('assembly', () => {
  it('returns bit-exactly to the assembled state after every procedure, explosion and window cycle', () => {
    rig.apply(rest()); const before = snapshot()
    for (const p of PROCEDURES) for (let i = 0; i < p.steps.length; i++) for (const t of [0.7, stepDuration(p.steps[i])]) { const s = evaluate(p, i, t); rig.apply({ ...rest(), removed: s.removed, frozen: s.frozen, window: s.channels.window_fl ?? 0, hinges: { door_fl: s.channels.door_fl ?? 0 } }) }
    for (let i = 0; i <= 50; i++) rig.apply({ ...rest(), window: i / 50, explode: explodeOffsets(i / 50, 0, false) })
    rig.apply(rest()); expect(snapshot()).toEqual(before)
  }, 180_000)      // more than 3,600 states
  it('opens the front left door outwards', () => {
    rig.apply(rest()); const a = world('door_fl__lock').z
    rig.apply({ ...rest(), hinges: { door_fl: 1 } }); expect(world('door_fl__lock').z).toBeGreaterThan(a + 0.5)
  })
  it('brings removed parts to their place on the bench, wherever the door stands', () => {
    for (const id of ['door_fl__speaker', 'door_fl__trim_screw_1', 'door_fl__trim_panel']) { rig.apply({ ...rest(), removed: { [id]: 1 }, hinges: { door_fl: 0.8 } }); expect(world(id).distanceTo(new Vector3(...REMOVAL[id].tray!.position))).toBeLessThan(1e-6) }
  })
  it('explodes to nothing at zero', () => { expect(explodeOffsets(0, 0, false).size).toBe(0) })
})
describe('window regulator', () => {
  const glass = () => rig.nodes.get('door_fl__glass')!
  it('moves glass, both carriers and clamp bolts by the same rigid motion', () => {
    for (const w of [0, 0.25, 0.5, 1]) {
      rig.apply({ ...rest(), window: w })
      const m = glass().object.matrixWorld.elements
      for (const id of ['carrier_front', 'carrier_rear', 'glass_bolt_front', 'glass_bolt_rear']) rig.nodes.get(`door_fl__${id}`)!.object.matrixWorld.elements.forEach((v, i) => expect(v).toBeCloseTo(m[i], 9))
    }
  })
  it('lowers the glass and keeps it on its cylinder', () => {
    const c = glass().carriage!, origin = new Vector3(), p = new Vector3(0, 0.25, Math.sqrt(1.25 ** 2 - 0.25 ** 2)), axis = new Vector3(...c.axis).normalize()
    let y = Infinity
    for (let s = 0; s <= 0.4; s += 0.05) { const q = carriagePoint(c, origin, p, s); expect(q.y).toBeLessThan(y); y = q.y; expect(q.clone().addScaledVector(axis, -q.dot(axis)).length()).toBeCloseTo(p.clone().addScaledVector(axis, -p.dot(axis)).length(), 9) }
  })
  it('turns the drum in proportion to the travel', () => {
    const angle = (w: number) => { rig.apply({ ...rest(), window: w }); return rig.nodes.get('door_fl__cable_drum')! }
    const r = angle(0).wheel!, t = glass().carriage!.travel
    const n = angle(0.05); expect(2 * Math.asin(n.object.quaternion.z)).toBeCloseTo((-0.05 * t) / r, 9)
  })
  it('leaves a detached regulator at the travel at which it was removed', () => {
    rig.apply({ ...rest(), window: 0.5, removed: { door_fl__regulator: 1 }, frozen: { door_fl__regulator: 0.5 } }); const a = world('door_fl__carrier_front')
    rig.apply({ ...rest(), window: 0, removed: { door_fl__regulator: 1 }, frozen: { door_fl__regulator: 0.5 } }); expect(world('door_fl__carrier_front').distanceTo(a)).toBeLessThan(1e-9)
  })
})
