import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Object3D } from 'three'
import { Mesh } from 'three'
import type { ModuleId } from '../types'
import { useApp } from '../stores/app'
import { addSpareHeadlights, MODULES, NEW, REPLACEABLE, SPARES, vehicle } from '../vehicles/audi/a4-b6'
import { detail } from './assembly/detail'
import { indexMeshes } from './assembly/visibility'
import { getMaterial } from './materials/library'
import { texturesReady } from './materials/textures'
import { moduleOfNode, supersededBy } from './modules'
import { invalidate, rig } from './runtime'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const toolModels = new Map<string, Object3D>()

async function load(url: string): Promise<Object3D> {
  const g = await loader.loadAsync(import.meta.env.BASE_URL + url)
  g.scene.traverse((o) => { if (o instanceof Mesh) { const n = (o.material as { name: string }).name; o.userData.baseMaterial = n; o.material = getMaterial(n); o.matrixAutoUpdate = false } })
  return g.scene
}

/** Let the browser draw in between, so a big module never freezes the page. */
let since = 0
const breathe = () => { if (performance.now() - since < 12) return; return new Promise<void>((r) => setTimeout(() => { since = performance.now(); r() })) }
const pending = new Map<ModuleId, Promise<void>>()
/** Fetch an extra model file once and hang its parts into the car. Safe to call repeatedly. */
export function loadModule(id: ModuleId): Promise<void> {
  let p = pending.get(id)
  if (!p) {
    const set = useApp.getState().set, mark = (v: 'loading' | 'ready') => set({ modules: { ...useApp.getState().modules, [id]: v } })
    p = (async () => {
      await loadVehicle()
      mark('loading')
      const m = MODULES[id], before = new Set(rig.nodes.keys())
      const scene = await load(m.url)
      for (const t of [...scene.children]) if (t.name.startsWith('tool_')) { t.removeFromParent(); toolModels.set(t.name, t) }
      rig.add(scene)
      if (id === 'xenon') addSpareHeadlights(rig, true)
      for (const r of m.replaceable) { rig.duplicate(r, NEW, false); await breathe() }
      rig.sort()
      for (const [k, n] of rig.nodes) if (!before.has(k)) { moduleOfNode.set(k, id); for (const s of (n.object.userData.supersedes as string[] | undefined) ?? []) supersededBy.set(s, id) }
      indexMeshes(); mark('ready'); invalidate(); detail.prepare()
    })()
    p.catch((e: unknown) => { pending.delete(id); console.error('[loader]', e); const m = { ...useApp.getState().modules }; delete m[id]; set({ modules: m, notice: `Could not load ${MODULES[id].title}. Check the connection and try again.` }) })
    pending.set(id, p)
  }
  return p
}
export const loadModules = (ids: ModuleId[]) => Promise.all(ids.map(loadModule)).then(() => undefined)

let started: Promise<void> | null = null
/** Files download in parallel and are attached in dependency order: body, cabin and door detail, then engine bay and tools. */
export function loadVehicle(): Promise<void> {
  return (started ??= (async () => {
    const set = useApp.getState().set
    getMaterial('paint')      // starts the texture downloads alongside the models
    const mark = (k: keyof ReturnType<typeof useApp.getState>['loaded'], progress: number) => { set({ loaded: { ...useApp.getState().loaded, [k]: true }, progress }); invalidate() }
    try {
      const a = vehicle.assets
      const [ext, door, int] = [load(a.exterior), load(a.doorDetail), load(a.interior)]
      rig.add(await ext); addSpareHeadlights(rig, false); for (const id of REPLACEABLE) rig.duplicate(id, NEW, false); rig.sort(); set({ progress: 0.45 })
      rig.add(await door); rig.duplicate('door_fl__regulator', NEW); set({ progress: 0.7 })
      rig.add(await int); indexMeshes(); mark('exterior', 0.85); mark('door', 0.9); mark('interior', 1)
      rig.add(await load(a.engine)); for (const id of SPARES.engine) rig.duplicate(id, NEW, false); rig.sort(); indexMeshes(); mark('engine', 1)
      const tools = await load(a.tools)
      for (const t of [...tools.children]) toolModels.set(t.name, t)
      await texturesReady()
      mark('tools', 1); detail.prepare()
    } catch (e) {
      console.error('[loader]', e)
      set({ error: e instanceof Error ? e.message : String(e) })
    }
  })())
}
