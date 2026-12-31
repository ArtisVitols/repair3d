import { readFileSync } from 'node:fs'
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { indexNodes } from '../../src/engine/mechanics/audit'
import { useProxies } from '../../src/engine/mechanics/collision'
import { indexMeshes } from '../../src/engine/assembly/visibility'
import { moduleOfNode, supersededBy } from '../../src/engine/modules'
import { rig, tick } from '../../src/engine/runtime'
import { useApp } from '../../src/stores/app'
import type { ModuleId } from '../../src/types'
import { addSpareHeadlights, MODULES, NEW, REPLACEABLE, SPARES } from '../../src/vehicles/audi/a4-b6'

export const toolModels = new Map<string, Object3D>()
interface Accessor { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean }
const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as unknown as Record<number, new (b: ArrayBuffer, o: number, n: number) => Int8Array>
const WIDTH: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }

/** The shipped model files with their geometry, read without a browser. */
async function scene(name: string): Promise<Object3D> {
  await MeshoptDecoder.ready
  const b = readFileSync(`public/models/${name}.glb`), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl)
  const views = new Map<number, Uint8Array>()
  const view = (i: number) => {
    let v = views.get(i)
    if (!v) {
      const d = j.bufferViews[i], c = d.extensions?.EXT_meshopt_compression ?? d.extensions?.KHR_meshopt_compression
      if (c) { v = new Uint8Array(c.count * c.byteStride); MeshoptDecoder.decodeGltfBuffer(v, c.count, c.byteStride, bin.subarray(c.byteOffset ?? 0, (c.byteOffset ?? 0) + c.byteLength), c.mode, c.filter ?? 'NONE') }
      else v = new Uint8Array(bin.subarray(d.byteOffset ?? 0, (d.byteOffset ?? 0) + d.byteLength))
      views.set(i, v)
    }
    return v
  }
  const read = (i: number) => {
    const a: Accessor = j.accessors[i], T = ARRAY[a.componentType], n = WIDTH[a.type], v = view(a.bufferView), size = T.name.match(/\d+/)![0] as unknown as number / 8, stride = j.bufferViews[a.bufferView].byteStride ?? j.bufferViews[a.bufferView].extensions?.EXT_meshopt_compression?.byteStride ?? n * size
    const out = a.type === 'SCALAR' ? new Uint32Array(a.count) : new Float32Array(a.count * n), max = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType]! : 1
    const src = new T(v.buffer as ArrayBuffer, v.byteOffset, Math.floor(v.byteLength / size)), step = stride / size, o = (a.byteOffset ?? 0) / size
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = src[o + k * step + c] / max
    return out
  }
  const mats = (j.materials ?? []).map((m: { name: string }) => { const x = new MeshStandardMaterial(); x.name = m.name; return x })
  const geo = j.meshes.map((m: { primitives: { attributes: Record<string, number>; indices: number; material: number }[] }) => m.primitives.map((p) => {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(read(p.attributes.POSITION), 3)); g.setAttribute('normal', new BufferAttribute(read(p.attributes.NORMAL), 3)); g.setIndex(new BufferAttribute(read(p.indices), 1)); return { g, m: mats[p.material] }
  }))
  const nodes: Object3D[] = j.nodes.map((n: { name: string; mesh?: number; translation?: [number, number, number]; rotation?: [number, number, number, number]; scale?: [number, number, number]; extras?: object }) => {
    const prim = n.mesh === undefined ? [] : geo[n.mesh], o: Object3D = prim.length === 1 ? new Mesh(prim[0].g, prim[0].m) : new Object3D()
    if (prim.length > 1) for (const x of prim) o.add(new Mesh(x.g, x.m))
    o.name = n.name; o.userData = { ...n.extras, name: n.name }
    if (n.translation) o.position.set(...n.translation); if (n.rotation) o.quaternion.set(...n.rotation); if (n.scale) o.scale.set(...n.scale)
    return o
  })
  j.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => nodes[i].add(nodes[c])))
  const root = new Object3D(); for (const i of j.scenes[0].nodes) root.add(nodes[i]); return root
}

/** Builds the car exactly as the loader of the app does. */
export async function loadWorld() {
  rig.add(await scene('exterior')); addSpareHeadlights(rig, false); for (const id of REPLACEABLE) rig.duplicate(id, NEW, false); rig.sort()
  rig.add(await scene('door')); rig.duplicate('door_fl__regulator', NEW); rig.add(await scene('interior'))
  rig.add(await scene('engine')); for (const id of SPARES.engine) rig.duplicate(id, NEW, false); rig.sort()
  for (const t of [...(await scene('tools')).children]) toolModels.set(t.name, t)
  const modules: Partial<Record<ModuleId, 'ready'>> = {}
  for (const [id, m] of Object.entries(MODULES) as [ModuleId, (typeof MODULES)[ModuleId]][]) {
    const before = new Set(rig.nodes.keys()), s = await scene(id)
    for (const t of [...s.children]) if (t.name.startsWith('tool_')) { t.removeFromParent(); toolModels.set(t.name, t) }
    rig.add(s); if (id === 'xenon') addSpareHeadlights(rig, true)
    for (const r of m.replaceable) rig.duplicate(r, NEW, false); rig.sort()
    for (const [k, n] of rig.nodes) if (!before.has(k)) { moduleOfNode.set(k, id); for (const x of (n.object.userData.supersedes as string[] | undefined) ?? []) supersededBy.set(x, id) }
    modules[id] = 'ready'
  }
  indexMeshes(); indexNodes()
  await MeshoptSimplifier.ready      // collision proxies: at most 0.4 mm off the drawn surface
  useProxies((index, position) => MeshoptSimplifier.simplify(index, position, 3, 300, 0.0004, ['ErrorAbsolute'])[0])
  useApp.setState({ modules: modules as never, loaded: { ...useApp.getState().loaded, exterior: true, door: true, interior: true, engine: true, tools: true } as never })
  tick(1)
}
export { Box3, Matrix4, Vector3 }
