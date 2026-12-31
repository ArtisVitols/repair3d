import * as THREE from 'three'
import type { LayerId } from '../../types'
import { getMaterial, materialLibrary } from './library'
import { applyShading, type ShadingKind } from './shading'

export type SurfaceStyle = 'normal' | 'xray' | 'technical'

export const LAYER_COLOR: Record<LayerId, string> = {
  exterior: '#8a94a0', glass: '#6fb7c9', interior: '#6b7280', engine: '#8a94a0', structure: '#a7b0ba', electrical: '#d9a441', regulator: '#4285f4', fasteners: '#e0663f', chassis: '#7f93a8', brakes: '#c08a5a', sunroof: '#5fa8a0', workshop: '#5b6470',
}

const cache = new Map<string, THREE.Material>()
let planes: THREE.Plane[] | null = null

function fresnel(color: string, strength: number) {
  const m = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
    vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 vN; varying vec3 vV;\nvoid main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mvPosition.xyz); gl_Position = projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV;\nvoid main(){\n#include <clipping_planes_fragment>\nfloat f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(color, (.035 + f*.55)*strength); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
  })
  return m
}

/** One cached material per (source, style, opacity step); meshes share them, so switching modes allocates once. */
export function resolveMaterial(name: string, style: SurfaceStyle, opacity: number, layer: LayerId): THREE.Material {
  const step = Math.round(opacity * 20) / 20
  if (style === 'normal' && step >= 1) return getMaterial(name)
  const key = style === 'normal' ? `${name}|${step}` : `${style}|${layer}|${step}`
  let m = cache.get(key)
  if (m) return m
  if (style === 'xray') m = fresnel(LAYER_COLOR[layer], step >= 1 ? 1 : 0.45)
  else if (style === 'technical') {
    m = new THREE.MeshStandardMaterial({ color: LAYER_COLOR[layer], roughness: 0.85, metalness: 0, side: THREE.DoubleSide, transparent: layer === 'glass' || step < 1, opacity: layer === 'glass' ? 0.3 * step : step, depthWrite: !(layer === 'glass' || step < 1), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  } else {
    const c = getMaterial(name).clone()
    applyShading(c, c.userData.shading as ShadingKind)      // clone() leaves shader hooks behind
    c.transparent = true
    c.opacity = c.opacity * step
    c.depthWrite = false
    m = c
  }
  m.clippingPlanes = planes
  cache.set(key, m)
  return m
}

const cutPlane = new THREE.Plane(), CUT = [cutPlane]
let cutting = false
/** Plane for parts that are drawn cut open. */
export function setCut(c: { axis: 'x' | 'y' | 'z'; at: number; keep: 1 | -1 } | null) {
  cutting = !!c
  if (c) { cutPlane.normal.set(c.axis === 'x' ? c.keep : 0, c.axis === 'y' ? c.keep : 0, c.axis === 'z' ? c.keep : 0); cutPlane.constant = -c.keep * c.at }
}
export const isCutting = () => cutting
/** Each material gets its own section colour, so neighbouring parts can be told apart. */
const SECTION: Record<string, string> = { friction: '#b5793a', friction_glazed: '#b5793a', rubber: '#d2a02c', seal_red: '#d2a02c', disc: '#8fa3b8', caliper: '#5f86ad', iron_cast: '#6d7f94', alu_cast: '#5f86ad', steel: '#c3cbd4', steel_zinc: '#c3cbd4' }
/** Part in front of the plane is not drawn; the inside, seen through the opening, is filled with a flat colour and looks like a cut face. */
export function cutMaterial(name: string): THREE.Material {
  const key = `cut|${name}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (m) return m
  m = getMaterial(name).clone()
  applyShading(m, m.userData.shading as ShadingKind)
  const before = m.onBeforeCompile, c = new THREE.Color(SECTION[name] ?? '#9aa4b0')
  m.onBeforeCompile = (s, r) => { before.call(m!, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor = vec4(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')}, 1.);`) }
  const id = m.customProgramCacheKey()
  m.customProgramCacheKey = () => `${id}|cut|${c.getHexString()}`
  m.side = THREE.DoubleSide
  m.clippingPlanes = CUT
  cache.set(key, m)
  return m
}
const GLOW = { pressure: ['#3f6fa8', '#d2452d'], heat: ['#1a0300', '#ff5a14'], filament: ['#5a1a00', '#ffd9a0'], arc: ['#5f74c8', '#eef4ff'] } as const
/** Lines under pressure change from blue to red; hot discs start to glow. */
export function glowMaterial(name: string, kind: keyof typeof GLOW, v: number, opacity: number): THREE.Material {
  const k = Math.min(10, Math.max(0, Math.round(v * 10))), o = Math.round(opacity * 10), key = `${kind}|${name}|${k}|${o}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (m) return m
  m = getMaterial(name).clone()
  applyShading(m, m.userData.shading as ShadingKind)
  const c = new THREE.Color(GLOW[kind][0]).lerp(new THREE.Color(GLOW[kind][1]), k / 10)
  if (kind === 'pressure') { m.color.copy(c); m.metalness = 0.2 }
  m.emissive.copy(c); m.emissiveIntensity = kind === 'pressure' ? 0.12 + k * 0.03 : kind === 'heat' ? (k / 10) * 1.6 : (k / 10) * (name === 'bulb' ? 9 : 0.9)
  if (o < 10) { m.transparent = true; m.opacity = o / 10; m.depthWrite = false }
  m.clippingPlanes = planes
  cache.set(key, m)
  return m
}

/** Mirror whose coating has gone dull and flaked, or cloudy plastic glass. The spots follow the surface in car space. */
export function wornMaterial(name: string, v: number, opacity: number): THREE.Material {
  const k = Math.min(10, Math.max(0, Math.round(v * 10))), o = Math.round(opacity * 10), key = `worn|${name}|${k}|${o}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (m) return m
  m = getMaterial(name).clone()
  applyShading(m, m.userData.shading as ShadingKind)
  const w = k / 10, before = m.onBeforeCompile, mirror = name === 'reflector'
  if (mirror) { m.roughness = 0.09 + w * 0.5; m.color.lerp(new THREE.Color('#6b5f52'), w * 0.65) } else { m.roughness = w * 0.55; m.color.lerp(new THREE.Color('#e8e2c4'), w * 0.5); m.opacity = Math.min(1, m.opacity + w * 0.45) }
  m.onBeforeCompile = (s, r) => {
    before.call(m!, s, r)
    if (!mirror) return
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt;
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      { float n = n3(vAt * 260.) * .6 + n3(vAt * 700.) * .4, flaked = smoothstep(${(1.02 - w * 0.5).toFixed(3)}, ${(1.07 - w * 0.5).toFixed(3)}, n + ${(w > 0.9 ? 0.08 : 0).toFixed(2)});
        roughnessFactor = mix(clamp(roughnessFactor + (n - .5) * ${(w * 0.4).toFixed(3)}, .05, 1.), .85, flaked); metalnessFactor = mix(metalnessFactor, .1, flaked); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .06, .045), flaked); }`)
  }
  const id = m.customProgramCacheKey()
  m.customProgramCacheKey = () => `${id}|worn${mirror ? k : ''}`
  if (o < 10) { m.transparent = true; m.opacity *= o / 10; m.depthWrite = false }
  m.clippingPlanes = planes
  cache.set(key, m)
  return m
}

export function setClipping(p: THREE.Plane[] | null) {
  const changed = (p?.length ?? 0) !== (planes?.length ?? 0)
  planes = p
  if (!changed && p) return
  for (const m of [...Object.values(materialLibrary()), ...cache.values()]) { if (m.clippingPlanes === CUT) continue; m.clippingPlanes = p; m.needsUpdate = true }
}

/** Paint tint also applies to the translucent copies. */
export function refreshPaintVariants() {
  for (const [k, m] of cache) if (/^paint(_shell)?\|/.test(k)) { const src = getMaterial(k.split('|')[0]), c = m as THREE.MeshStandardMaterial; c.color.copy(src.color); c.metalness = src.metalness; c.roughness = src.roughness }
}
export function disposeVariants() { for (const m of cache.values()) m.dispose(); cache.clear() }
