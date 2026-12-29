import * as THREE from 'three'
import type { LayerId } from '../../types'
import { getMaterial, materialLibrary } from './library'
import { applyShading, type ShadingKind } from './shading'

export type SurfaceStyle = 'normal' | 'xray' | 'technical'

export const LAYER_COLOR: Record<LayerId, string> = {
  exterior: '#8a94a0', glass: '#6fb7c9', interior: '#6b7280', engine: '#8a94a0', structure: '#a7b0ba', electrical: '#d9a441', regulator: '#4285f4', fasteners: '#e0663f',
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

export function setClipping(p: THREE.Plane[] | null) {
  const changed = (p?.length ?? 0) !== (planes?.length ?? 0)
  planes = p
  if (!changed && p) return
  for (const m of [...Object.values(materialLibrary()), ...cache.values()]) { m.clippingPlanes = p; m.needsUpdate = true }
}

/** Paint tint also applies to the translucent copies. */
export function refreshPaintVariants() {
  for (const [k, m] of cache) if (/^paint(_shell)?\|/.test(k)) { const src = getMaterial(k.split('|')[0]), c = m as THREE.MeshStandardMaterial; c.color.copy(src.color); c.metalness = src.metalness; c.roughness = src.roughness }
}
export function disposeVariants() { for (const m of cache.values()) m.dispose(); cache.clear() }
