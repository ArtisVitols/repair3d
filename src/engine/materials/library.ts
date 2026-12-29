import * as THREE from 'three'
import { textures } from './textures'

export interface PaintColor { id: string; name: string; hex: string; metalness: number; roughness: number }

/** Studio paint tints. Names are descriptive, not factory paint codes. */
export const PAINTS: PaintColor[] = [
  { id: 'silver', name: 'Light silver', hex: '#a9b0b5', metalness: 0.78, roughness: 0.36 },
  { id: 'blue', name: 'Deep blue', hex: '#10264a', metalness: 0.6, roughness: 0.34 },
  { id: 'graphite', name: 'Graphite', hex: '#3d4246', metalness: 0.72, roughness: 0.36 },
  { id: 'red', name: 'Dark red', hex: '#5e0a12', metalness: 0.5, roughness: 0.34 },
  { id: 'green', name: 'Dark green', hex: '#17352c', metalness: 0.6, roughness: 0.36 },
  { id: 'black', name: 'Black', hex: '#0a0b0d', metalness: 0.4, roughness: 0.3 },
]

type Opts = THREE.MeshPhysicalMaterialParameters & { physical?: boolean }

function make(name: string, o: Opts): THREE.MeshStandardMaterial {
  const { physical, ...p } = o
  const m = physical ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p as THREE.MeshStandardMaterialParameters)
  m.name = name
  return m
}

const v2 = (n: number) => new THREE.Vector2(n, n)

function build(): Record<string, THREE.MeshStandardMaterial> {
  const t = textures()
  const D = THREE.DoubleSide
  const glass = (color: string, opacity: number): Opts => ({ color, metalness: 0, roughness: 0.03, transparent: true, opacity, envMapIntensity: 1.5, side: D, depthWrite: false })
  const defs: Record<string, Opts> = {
    paint: { physical: true, color: PAINTS[0].hex, metalness: PAINTS[0].metalness, roughness: PAINTS[0].roughness, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: t.flake, normalScale: v2(0.25), side: D },
    paint_inner: { color: '#8d9397', metalness: 0.5, roughness: 0.5, side: D },
    plastic_dark: { color: '#34393e', roughness: 0.72, normalMap: t.grain, normalScale: v2(0.25), side: D },
    plastic_black: { color: '#1d2023', roughness: 0.55, side: D },
    plastic_grey: { color: '#5c6166', roughness: 0.6, side: D },
    plastic_white: { color: '#c9ccc8', roughness: 0.5, side: D },
    plastic_blue: { color: '#2b5f9e', roughness: 0.5, side: D },
    plastic_orange: { color: '#d8691c', roughness: 0.5, side: D },
    plastic_yellow: { color: '#d3a81f', roughness: 0.5, side: D },
    trim_black: { color: '#121417', roughness: 0.38, side: D },
    trim_soft: { color: '#454a50', roughness: 0.82, normalMap: t.grain, normalScale: v2(0.55), side: D },
    trim_light: { color: '#a09c92', roughness: 0.85, normalMap: t.grain, normalScale: v2(0.4), side: D },
    trim_insert: { color: '#454b52', roughness: 0.9, normalMap: t.fabric, normalScale: v2(0.8), side: D },
    trim_alu: { color: '#a7abad', metalness: 0.9, roughness: 0.38, side: D },
    fabric: { color: '#4a5058', roughness: 0.95, normalMap: t.fabric, normalScale: v2(0.9), side: D },
    fabric_side: { color: '#373c42', roughness: 0.92, normalMap: t.fabric, normalScale: v2(0.5), side: D },
    headliner: { color: '#b3b0a7', roughness: 0.97, normalMap: t.carpet, normalScale: v2(0.25), side: D },
    carpet: { color: '#2a2d30', roughness: 1, normalMap: t.carpet, normalScale: v2(0.9), side: D },
    glass: glass('#1d2a28', 0.24),
    glass_privacy: glass('#0c1112', 0.55),
    glass_edge: { color: '#4f8f83', roughness: 0.15, transparent: true, opacity: 0.75 },
    frit: { color: '#050607', roughness: 0.3, side: D },
    lens: { ...glass('#dfe8ee', 0.13), envMapIntensity: 1.1 },
    lens_ball: { physical: true, color: '#c4d2da', roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55 },
    reflector: { color: '#e8ebee', metalness: 1, roughness: 0.14, side: D },
    lamp_housing: { color: '#7d8387', metalness: 0.75, roughness: 0.38, side: D },
    lamp_red: { physical: true, color: '#8d0509', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.93, emissive: '#5a0204', emissiveIntensity: 0.35, side: D },
    lamp_clear: { physical: true, color: '#d9d4d2', roughness: 0.14, clearcoat: 1, transparent: true, opacity: 0.7, side: D },
    lamp_amber: { color: '#d9d5cc', roughness: 0.2, side: D },
    lamp_amber_bulb: { color: '#d07a16', roughness: 0.25 },
    bulb: { color: '#ffffff', emissive: '#fff3dd', emissiveIntensity: 0, roughness: 0.2 },
    chrome: { color: '#dfe3e6', metalness: 1, roughness: 0.1, side: D },
    mirror_glass: { color: '#aeb8bf', metalness: 1, roughness: 0.02, side: D },
    rail: { color: '#8f959a', metalness: 0.85, roughness: 0.35, side: D },
    alloy: { color: '#a3a8ac', metalness: 0.85, roughness: 0.34, side: D },
    alu_cast: { color: '#82878a', metalness: 0.75, roughness: 0.55, normalMap: t.galv, normalScale: v2(0.5), side: D },
    steel: { color: '#aab0b4', metalness: 0.95, roughness: 0.34, side: D },
    steel_zinc: { color: '#b9b7a6', metalness: 0.9, roughness: 0.36, side: D },
    steel_dark: { color: '#3a3e42', metalness: 0.8, roughness: 0.45, side: D },
    bolt_black: { color: '#1c1e20', metalness: 0.7, roughness: 0.42, side: D },
    recess: { color: '#050506', roughness: 0.9, side: D },
    disc: { color: '#8c8f91', metalness: 0.95, roughness: 0.3, side: D },
    caliper: { color: '#5b6063', metalness: 0.7, roughness: 0.5, side: D },
    galv: { color: '#9aa0a3', metalness: 0.72, roughness: 0.46, normalMap: t.galv, normalScale: v2(0.6), side: D },
    tyre: { color: '#131415', roughness: 0.88, side: D },
    tyre_groove: { color: '#070707', roughness: 1, side: D },
    rubber: { color: '#0e0f10', roughness: 0.8, side: D },
    grille_black: { color: '#0c0d0e', roughness: 0.42, side: D },
    void: { color: '#020203', roughness: 1, metalness: 0, envMapIntensity: 0, side: D },
    liner: { color: '#0b0c0d', roughness: 0.95, side: D },
    plate: { color: '#e4e6e4', roughness: 0.45, side: D },
    foam: { color: '#3c4043', roughness: 0.97, normalMap: t.foam, normalScale: v2(0.8), side: D },
    cable: { color: '#8f969b', metalness: 0.9, roughness: 0.35 },
    cable_housing: { color: '#17191b', roughness: 0.6 },
    wire_loom: { color: '#101112', roughness: 0.75 },
    wire_red: { color: '#a32222', roughness: 0.6 },
    wire_yellow: { color: '#c79a18', roughness: 0.6 },
    wire_blue: { color: '#22508f', roughness: 0.6 },
    grease: { color: '#6b5a2a', roughness: 0.3 },
    copper: { color: '#a65f35', metalness: 0.9, roughness: 0.35 },
    display: { color: '#0a0c0f', roughness: 0.12, emissive: '#5c1210', emissiveIntensity: 0.25 },
    marking: { color: '#d7dadb', roughness: 0.6, side: D },
    tool_red: { color: '#a3231f', roughness: 0.45 },
    tool_blue: { color: '#1f5fae', roughness: 0.5 },
    bench: { color: '#4a5561', roughness: 0.6, metalness: 0.3 },
    bench_frame: { color: '#7a8591', roughness: 0.45, metalness: 0.6 },
  }
  return Object.fromEntries(Object.entries(defs).map(([k, d]) => [k, make(k, d)]))
}

let lib: Record<string, THREE.MeshStandardMaterial> | null = null
export const materialLibrary = () => (lib ??= build())
export function getMaterial(name: string): THREE.MeshStandardMaterial {
  const l = materialLibrary()
  const m = l[name]
  if (!m) {
    console.warn(`[materials] unknown material "${name}"`)
    return l.plastic_grey
  }
  return m
}
export function setPaint(id: string) {
  const p = PAINTS.find((x) => x.id === id) ?? PAINTS[0]
  const m = getMaterial('paint')
  m.color.set(p.hex)
  m.metalness = p.metalness
  m.roughness = p.roughness
}
