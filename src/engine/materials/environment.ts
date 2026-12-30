import * as THREE from 'three'

export type LightingId = 'studio' | 'workshop' | 'inspection'

interface Panel { pos: [number, number, number]; size: [number, number]; i: number; color?: string; look?: [number, number, number] }
interface Setup { ambient: string; panels: Panel[] }

/** Softbox layouts: a photographic studio described as geometry, so no HDR file (or licence) is needed. */
const SETUPS: Record<LightingId, Setup> = {
  studio: {
    ambient: '#1b1e22',
    panels: [
      { pos: [0, 6, 0], size: [9, 3.2], i: 5.2 },
      { pos: [-1, 3.2, 7.5], size: [11, 1.5], i: 3.4 },
      { pos: [1, 3.2, -7.5], size: [11, 1.5], i: 3 },
      { pos: [-9, 2.6, 0], size: [7, 2.2], i: 2.6, color: '#eaf1ff' },
      { pos: [9, 3, 0], size: [6, 2], i: 2.2, color: '#fff3e4' },
      { pos: [0, 0.9, 9], size: [14, 0.5], i: 0.9 },
      { pos: [0, 0.9, -9], size: [14, 0.5], i: 0.9 },
      { pos: [-9, 0.7, 0], size: [9, 0.6], i: 1.1 },
      { pos: [9, 0.7, 0], size: [9, 0.6], i: 0.8 },
    ],
  },
  workshop: {
    ambient: '#6f767d',
    panels: [
      ...[-4.5, -1.5, 1.5, 4.5].map((x): Panel => ({ pos: [x, 6, 0], size: [0.9, 10], i: 9 })),
      { pos: [0, 3, 9], size: [14, 3], i: 2.6 },
      { pos: [0, 3, -9], size: [14, 3], i: 2 },
      { pos: [-10, 3, 0], size: [9, 3], i: 2.6 },
    ],
  },
  inspection: {
    ambient: '#07080a',
    panels: [
      { pos: [0, 6, 0], size: [8, 0.9], i: 1.5, color: '#cfe0ff' },
      { pos: [-9, 2.5, 3], size: [4, 1], i: 0.8, color: '#cfe0ff' },
    ],
  },
}

/** Diffuser cloth is brightest in the middle and falls off to its frame; tubes are even along their length. */
function softbox(color: THREE.Color, tube: boolean) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { c: { value: color }, k: { value: tube ? 0.15 : 0.62 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying vec2 u; void main(){ vec2 e = smoothstep(vec2(1.), vec2(.82), abs(u)); gl_FragColor = vec4(c * mix(1., 1.35 * exp(-1.3 * dot(u, u)), k) * e.x * e.y, e.x * e.y); }',
    transparent: true, depthWrite: false,
  })
}

export function buildEnvironment(renderer: THREE.WebGLRenderer, id: LightingId): THREE.Texture {
  const s = SETUPS[id]
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(s.ambient)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: id === 'workshop' ? '#4a4e52' : id === 'studio' ? '#33373c' : '#0d0f11' }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.6
  scene.add(floor)
  for (const p of s.panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), softbox(new THREE.Color(p.color ?? '#ffffff').multiplyScalar(p.i), id === 'workshop'))
    m.position.set(...p.pos)
    if (p.pos[0] === 0 && p.pos[2] === 0) m.rotation.x = Math.PI / 2
    else if (Math.abs(p.pos[1]) > 5) m.rotation.x = Math.PI / 2
    else m.lookAt(0, 0.8, 0)
    scene.add(m)
  }
  const pm = new THREE.PMREMGenerator(renderer)
  const rt = pm.fromScene(scene, 0.01, 0.1, 40, { size: 512 })
  pm.dispose()
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose()
      ;(o.material as THREE.Material).dispose()
    }
  })
  return rt.texture
}
