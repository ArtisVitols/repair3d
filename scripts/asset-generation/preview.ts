// Asset preview used by shots.mjs: renders raw GLBs with the production material library.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getMaterial } from '../../src/engine/materials/library'
import { buildEnvironment } from '../../src/engine/materials/environment'
const W = 1200, H = 760
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true })
r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05
const s = new THREE.Scene(); s.background = new THREE.Color('#2a2e33'); s.environment = buildEnvironment(r, 'studio')
const f = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({ color: '#25292d', roughness: .7 })); f.rotation.x = -Math.PI / 2; s.add(f)
const cam = new THREE.PerspectiveCamera(28, W / H, .02, 60)
const w = window as any; w.root = new THREE.Group(); s.add(w.root)
w.load = async (urls: string[]) => { for (const u of urls) { const g = await new GLTFLoader().loadAsync(u); g.scene.traverse((o: any) => { if (o.isMesh) o.material = getMaterial(o.material.name) }); while (g.scene.children.length) w.root.add(g.scene.children[0]) } }
w.shot = (o: any) => {
  w.root.traverse((n: any) => { n.visible = true; if (n.userData.r0) n.rotation.copy(n.userData.r0) })
  for (const [k, a] of Object.entries(o.rot ?? {})) { const n = w.root.getObjectByName(k); if (n) { n.userData.r0 ??= n.rotation.clone(); n.rotation.set(...(a as [number, number, number])) } }
  w.root.traverse((n: any) => { if (n.isMesh || n.name) { if (o.hide?.some((h: string) => n.name.startsWith(h))) n.visible = false } })
  if (o.only) w.root.traverse((n: any) => { if (n.isMesh) { let p = n, k = false; while (p) { if (o.only.some((h: string) => p.name?.startsWith(h))) k = true; p = p.parent } n.visible = k } })
  cam.fov = o.fov ?? 28; cam.position.set(...(o.p as [number, number, number])); cam.lookAt(...(o.t as [number, number, number])); cam.updateProjectionMatrix(); r.render(s, cam)
}
w.ready = true
