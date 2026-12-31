import * as THREE from 'three'
import { applyShading, paintUniforms, type ShadingKind } from './shading'
import { SHALLOW, surface, type SurfaceName } from './textures'

type Rgb = [number, number, number]
export interface PaintColor { id: string; name: string; code: string; face: Rgb; flop: Rgb; metalness: number; roughness: number }

/**
 * Names and codes from a touch-up paint list for the 2004 A4 (see RESEARCH.md). The tints are estimated by eye:
 * `face` is the linear reflectance seen head-on, `flop` at a grazing angle.
 */
export const PAINTS: PaintColor[] = [
  { id: 'silver', name: 'Light Silver', code: 'LY7W', face: [0.5, 0.52, 0.535], flop: [0.2, 0.213, 0.225], metalness: 0.86, roughness: 0.4 },
  { id: 'graphite', name: 'Dolphin Gray', code: 'LX7Z', face: [0.1, 0.108, 0.113], flop: [0.036, 0.041, 0.045], metalness: 0.8, roughness: 0.4 },
  { id: 'black', name: 'Ebony', code: 'LZ9W', face: [0.0075, 0.0075, 0.009], flop: [0.004, 0.004, 0.005], metalness: 0.4, roughness: 0.42 },
  { id: 'blue', name: 'Moro Blue', code: 'LZ5J', face: [0.011, 0.03, 0.105], flop: [0.004, 0.008, 0.026], metalness: 0.68, roughness: 0.4 },
  { id: 'red', name: 'Garnet Red', code: 'LZ3F', face: [0.17, 0.0055, 0.01], flop: [0.045, 0.002, 0.004], metalness: 0.6, roughness: 0.4 },
  { id: 'green', name: 'Cambridge Green', code: 'LZ6E', face: [0.014, 0.05, 0.034], flop: [0.005, 0.015, 0.011], metalness: 0.66, roughness: 0.4 },
]

/** Reflectances measured at normal incidence, linear sRGB (physicallybased.info, CC0). */
const METAL = {
  aluminium: [0.916, 0.923, 0.924], chromium: [0.654, 0.685, 0.701], iron: [0.53, 0.513, 0.494], stainless: [0.669, 0.639, 0.598], zinc: [0.808, 0.844, 0.865], copper: [0.932, 0.623, 0.522],
} satisfies Record<string, Rgb>
/** Lacquer, oxide or passivation lowers the reflectance of the clean metal. */
const worn = (c: Rgb, k: number, tint: Rgb = [1, 1, 1]): Rgb => [c[0] * k * tint[0], c[1] * k * tint[1], c[2] * k * tint[2]]
const grey = (v: number, warm = 0): Rgb => [v * (1 + warm), v, v * (1 - warm)]

interface Def extends Omit<THREE.MeshPhysicalMaterialParameters, 'color'> {
  rgb: Rgb
  /** detail baked in Blender, with the strength of its relief (1 = true to scale) */
  detail?: SurfaceName; relief?: number
  kind?: ShadingKind
  physical?: boolean
}

function make(name: string, d: Def): THREE.MeshStandardMaterial {
  const { rgb, detail, relief = 1, kind = 'plain', physical, ...p } = d
  const o: THREE.MeshPhysicalMaterialParameters = { side: THREE.DoubleSide, ...p }
  if (detail) {
    const s = surface(detail)
    o.normalMap = s.normal
    o.normalScale = new THREE.Vector2(1, 1).multiplyScalar(relief / (SHALLOW[detail] ?? 1))
    if (kind !== 'paint') { o.roughnessMap = s.orm; o.aoMap = s.orm }
  }
  if (kind === 'glass') Object.assign(o, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
  const m = physical ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o as THREE.MeshStandardMaterialParameters)
  m.color.setRGB(...rgb)
  m.name = name
  applyShading(m, kind)
  return m
}

function build(): Record<string, THREE.MeshStandardMaterial> {
  const peel = surface('peel').normal
  const plastic = (rgb: Rgb, roughness = 0.5): Def => ({ rgb, roughness, detail: 'moulded' })
  const wire = (rgb: Rgb): Def => ({ rgb, roughness: 0.45 })
  const cloth = (rgb: Rgb, detail: SurfaceName, sheen = 0.5): Def => ({ rgb, detail, roughness: 0.95, physical: true, sheen, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.16, 0.165, 0.175) })
  const defs: Record<string, Def> = {
    // body
    paint: { kind: 'paint', physical: true, rgb: PAINTS[0].face, metalness: PAINTS[0].metalness, roughness: PAINTS[0].roughness, detail: 'flake', clearcoat: 1, clearcoatRoughness: 0.025, clearcoatNormalMap: peel, clearcoatNormalScale: new THREE.Vector2(1, 1).divideScalar(SHALLOW.peel!) },
    // inner sheet metal gets body colour without flop, polish or much flake
    paint_shell: { rgb: PAINTS[0].face, metalness: 0.35, roughness: 0.46 },
    paint_inner: { rgb: grey(0.26), metalness: 0.45, roughness: 0.5 },
    plastic_dark: { rgb: grey(0.05, -0.02), roughness: 0.68, detail: 'grain', relief: 0.9 },
    trim_black: { rgb: grey(0.012), roughness: 0.34 },
    grille_black: { rgb: grey(0.01), roughness: 0.4 },
    rail: { rgb: worn(METAL.aluminium, 0.74), metalness: 0.9, roughness: 0.4 },
    chrome: { rgb: METAL.chromium, metalness: 1, roughness: 0.06 },
    satin: { rgb: METAL.chromium, metalness: 1, roughness: 0.34 },
    plate: { rgb: [0.78, 0.79, 0.77], roughness: 0.38 },
    liner: { rgb: grey(0.012), roughness: 0.95, detail: 'carpet', relief: 0.6 },
    void: { rgb: grey(0.0006), roughness: 1, envMapIntensity: 0 },
    recess: { rgb: grey(0.003), roughness: 0.9 },
    // glass and lamps: soda-lime glass n = 1.52, lamp covers polycarbonate n = 1.58
    glass: { kind: 'glass', physical: true, ior: 1.52, rgb: [0.012, 0.022, 0.018], roughness: 0, opacity: 0.2 },
    glass_privacy: { kind: 'glass', physical: true, ior: 1.52, rgb: [0.008, 0.014, 0.012], roughness: 0, opacity: 0.42 },
    glass_edge: { rgb: [0.06, 0.24, 0.19], roughness: 0.15, transparent: true, opacity: 0.8 },
    frit: { rgb: grey(0.004), roughness: 0.16 },
    lens: { kind: 'glass', physical: true, ior: 1.58, rgb: [0.7, 0.75, 0.78], roughness: 0.02, opacity: 0.06 },
    lens_ball: { physical: true, ior: 1.52, rgb: [0.5, 0.58, 0.62], roughness: 0.02, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.6 },
    reflector: { rgb: worn(METAL.aluminium, 0.94), metalness: 1, roughness: 0.09 },
    lamp_housing: { rgb: worn(METAL.aluminium, 0.62), metalness: 0.95, roughness: 0.3 },
    lamp_red: { physical: true, ior: 1.49, rgb: [0.52, 0.006, 0.008], roughness: 0.3, metalness: 0.35, detail: 'prism', relief: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.96, emissive: '#5a0204', emissiveIntensity: 0.35 },
    lamp_clear: { physical: true, ior: 1.49, rgb: [0.82, 0.81, 0.79], roughness: 0.28, metalness: 0.55, detail: 'prism', relief: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.88 },
    lamp_amber: { physical: true, ior: 1.49, rgb: [0.66, 0.63, 0.56], roughness: 0.18, metalness: 0.4, detail: 'prism', relief: 0.4, clearcoat: 1, clearcoatRoughness: 0.03 },
    lamp_amber_bulb: { rgb: [0.72, 0.19, 0.006], roughness: 0.18 },
    bulb_glass: { kind: 'glass', physical: true, ior: 1.52, rgb: [0.5, 0.52, 0.54], roughness: 0, opacity: 0.1 },
    bulb: { rgb: grey(0.9), emissive: '#fff3dd', emissiveIntensity: 0, roughness: 0.1 },
    mirror_glass: { rgb: worn(METAL.aluminium, 0.72, [0.95, 1, 1.04]), metalness: 1, roughness: 0.01 },
    // wheels and brakes
    alloy: { physical: true, rgb: worn(METAL.aluminium, 0.66), metalness: 0.95, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.08 },
    tyre: { rgb: grey(0.023), roughness: 0.72, detail: 'sidewall', relief: 1.5 },
    tyre_tread: { rgb: grey(0.021), roughness: 0.88, detail: 'tread' },
    tyre_groove: { rgb: grey(0.006), roughness: 1 },
    disc: { physical: true, rgb: METAL.iron, metalness: 1, roughness: 0.36, detail: 'brushed', relief: 3, anisotropy: 0.6 },
    caliper: { rgb: worn(METAL.iron, 0.42), metalness: 0.7, roughness: 0.62, detail: 'cast', relief: 1.05 },
    // cabin
    trim_soft: { rgb: grey(0.05, -0.02), roughness: 0.72, detail: 'grain', relief: 1.5 },
    trim_light: { rgb: [0.4, 0.385, 0.345], roughness: 0.74, detail: 'grain', relief: 1.2 },
    leather: { rgb: grey(0.022), roughness: 0.52, detail: 'leather', relief: 1.4 },
    trim_insert: cloth(grey(0.048, -0.04), 'cloth_flat'),
    fabric: cloth(grey(0.075, -0.05), 'cloth', 0.6),
    fabric_side: cloth(grey(0.034, -0.03), 'cloth_flat'),
    headliner: cloth([0.46, 0.45, 0.415], 'headliner', 0.2),
    carpet: cloth(grey(0.028), 'carpet', 0.35),
    trim_alu: { physical: true, rgb: worn(METAL.aluminium, 0.62), metalness: 1, roughness: 0.34, detail: 'brushed', relief: 3, anisotropy: 0.65 },
    display: { rgb: grey(0.004), roughness: 0.08, emissive: '#5c1210', emissiveIntensity: 0.25 },
    marking: { rgb: grey(0.7), roughness: 0.55 },
    // plastics
    plastic_black: plastic(grey(0.021), 0.5), plastic_grey: plastic(grey(0.11), 0.55), plastic_white: { ...plastic([0.62, 0.62, 0.57], 0.42) },
    plastic_blue: plastic([0.02, 0.11, 0.36], 0.42), plastic_orange: plastic([0.68, 0.14, 0.012], 0.42), plastic_yellow: plastic([0.66, 0.36, 0.014], 0.42),
    // metals
    steel: { rgb: METAL.stainless, metalness: 1, roughness: 0.27 },
    steel_zinc: { rgb: worn(METAL.zinc, 0.72, [1, 0.97, 0.86]), metalness: 0.85, roughness: 0.42, detail: 'spangle' },
    steel_dark: { rgb: worn(METAL.iron, 0.16), metalness: 0.85, roughness: 0.5, detail: 'moulded', relief: 1.5 },
    bolt_black: { rgb: grey(0.03), metalness: 0.75, roughness: 0.44, detail: 'moulded' },
    alu_cast: { rgb: worn(METAL.aluminium, 0.52), metalness: 0.95, roughness: 0.52, detail: 'cast', relief: 0.7 },
    galv: { rgb: worn(METAL.zinc, 0.6), metalness: 1, roughness: 0.52, detail: 'spangle', relief: 1.5 },
    copper: { rgb: worn(METAL.copper, 0.8), metalness: 1, roughness: 0.3 },
    cable: { rgb: METAL.stainless, metalness: 1, roughness: 0.36 },
    // rubber, foam, wiring
    rubber: { rgb: grey(0.017), roughness: 0.78, detail: 'moulded', relief: 1.2 },
    foam: { rgb: grey(0.045), roughness: 0.92, detail: 'foam' },
    cable_housing: { rgb: grey(0.012), roughness: 0.48 },
    wire_loom: { rgb: grey(0.01), roughness: 0.7, detail: 'cloth_flat', relief: 0.6 },
    wire_red: wire([0.4, 0.014, 0.012]), wire_yellow: wire([0.58, 0.33, 0.012]), wire_blue: wire([0.016, 0.08, 0.3]),
    grease: { rgb: [0.15, 0.1, 0.022], roughness: 0.22 },
    // service parts and fluids
    iron_cast: { rgb: worn(METAL.iron, 0.2, [1.05, 1, 0.94]), metalness: 0.7, roughness: 0.66, detail: 'cast', relief: 1.6 },
    oil_film: { rgb: [0.016, 0.009, 0.003], metalness: 0, roughness: 0.13 },
    rust: { rgb: [0.2, 0.075, 0.03], metalness: 0.15, roughness: 0.92, detail: 'cast', relief: 2.4 },
    friction: { rgb: [0.045, 0.042, 0.04], roughness: 0.94, detail: 'cast', relief: 1.4 },
    friction_glazed: { rgb: [0.03, 0.027, 0.026], roughness: 0.3, detail: 'cast', relief: 0.6 },
    seal_red: { rgb: [0.3, 0.03, 0.012], roughness: 0.55 },
    paper_clean: { rgb: [0.78, 0.6, 0.28], roughness: 0.92 }, paper_used: { rgb: [0.2, 0.15, 0.085], roughness: 0.94 }, paper_black: { rgb: [0.022, 0.018, 0.014], roughness: 0.8 },
    fleece: { rgb: [0.74, 0.74, 0.7], roughness: 0.96 }, fleece_wet: { rgb: [0.2, 0.19, 0.15], roughness: 0.28 },
    sludge: { rgb: [0.03, 0.02, 0.011], roughness: 0.5 }, leaf: { rgb: [0.22, 0.095, 0.02], roughness: 0.75 },
    belt: { rgb: grey(0.016), roughness: 0.7 }, belt_worn: { rgb: grey(0.035), roughness: 0.42 },
    hose_blue: { rgb: [0.018, 0.045, 0.14], roughness: 0.6 }, hose_braided: { rgb: grey(0.025), roughness: 0.8, detail: 'cloth_flat', relief: 0.8 }, drain_hose: { rgb: grey(0.16), roughness: 0.5 },
    filter_can: { physical: true, rgb: [0.05, 0.065, 0.08], metalness: 0.3, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 }, brown_plastic: plastic([0.1, 0.045, 0.02], 0.5),
    water: { physical: true, ior: 1.33, rgb: [0.32, 0.42, 0.47], roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.55 },
    wet: { physical: true, rgb: [0.012, 0.012, 0.014], roughness: 0.08, clearcoat: 0.6, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
    plastic_clear: { physical: true, rgb: [0.6, 0.64, 0.66], roughness: 0.18, transparent: true, opacity: 0.38 }, hose_clear: { physical: true, rgb: [0.6, 0.64, 0.66], roughness: 0.18, transparent: true, opacity: 0.45 }, cloth_rag: cloth([0.12, 0.2, 0.36], 'cloth_flat', 0.4),
    oil_can: plastic(grey(0.085), 0.42), fluid_bottle: plastic([0.5, 0.45, 0.3], 0.42), drain_cleaner: { rgb: [0.5, 0.4, 0.05], roughness: 0.5 },
    // tools and work bay
    lift_blue: { rgb: [0.018, 0.06, 0.17], roughness: 0.42, metalness: 0.1 }, tool_yellow: { rgb: [0.62, 0.38, 0.012], roughness: 0.42 }, tool_green: { rgb: [0.03, 0.2, 0.05], roughness: 0.42 },
    tool_red: { rgb: [0.4, 0.017, 0.013], roughness: 0.32 }, tool_blue: { rgb: [0.014, 0.115, 0.42], roughness: 0.4 },
    bench: { rgb: [0.07, 0.092, 0.12], roughness: 0.6, metalness: 0.3 }, bench_frame: { rgb: [0.19, 0.235, 0.28], roughness: 0.45, metalness: 0.6 },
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
const flop = new THREE.Color()
paintUniforms.flopColor.value = flop.setRGB(...PAINTS[0].flop)
export function setPaint(id: string) {
  const p = PAINTS.find((x) => x.id === id) ?? PAINTS[0]
  const m = getMaterial('paint')
  m.color.setRGB(...p.face)
  flop.setRGB(...p.flop)
  getMaterial('paint_shell').color.setRGB(...p.face)
  m.metalness = p.metalness
  m.roughness = p.roughness
}
