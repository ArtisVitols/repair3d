import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Object3D } from 'three'
import { Mesh } from 'three'
import { useApp } from '../stores/app'
import { NEW, REPLACEABLE, vehicle } from '../vehicles/audi/a4-b6'
import { indexMeshes } from './assembly/visibility'
import { getMaterial } from './materials/library'
import { texturesReady } from './materials/textures'
import { invalidate, rig } from './runtime'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export const toolModels = new Map<string, Object3D>()

async function load(url: string): Promise<Object3D> {
  const g = await loader.loadAsync(import.meta.env.BASE_URL + url)
  g.scene.traverse((o) => { if (o instanceof Mesh) { const n = (o.material as { name: string }).name; o.userData.baseMaterial = n; o.material = getMaterial(n); o.matrixAutoUpdate = false } })
  return g.scene
}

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
      rig.add(await ext); for (const id of REPLACEABLE) rig.duplicate(id, NEW); set({ progress: 0.45 })
      rig.add(await door); rig.duplicate('door_fl__regulator', NEW); set({ progress: 0.7 })
      rig.add(await int); indexMeshes(); mark('exterior', 0.85); mark('door', 0.9); mark('interior', 1)
      rig.add(await load(a.engine)); indexMeshes(); mark('engine', 1)
      const tools = await load(a.tools)
      for (const t of [...tools.children]) toolModels.set(t.name, t)
      await texturesReady()
      mark('tools', 1)
    } catch (e) {
      console.error('[loader]', e)
      set({ error: e instanceof Error ? e.message : String(e) })
    }
  })())
}
