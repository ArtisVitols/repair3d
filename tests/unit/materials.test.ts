import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getMaterial, materialLibrary, PAINTS, setPaint } from '../../src/engine/materials/library'
import { SURFACES } from '../../src/engine/materials/textures'
import { resolveMaterial } from '../../src/engine/materials/variants'

interface Gltf { materials: { name: string }[]; meshes: { name: string; primitives: { material: number; attributes: Record<string, number> }[] }[] }
const FILES = ['exterior', 'interior', 'engine', 'door', 'tools', 'workshop', 'chassis', 'brakes', 'sunroof']
const read = (f: string): Gltf => { const b = readFileSync(`public/models/${f}.glb`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) }
/** Transparent, luminous or printed surfaces carry no baked occlusion. */
const CLEAR = ['glass', 'glass_privacy', 'glass_edge', 'lens', 'lens_ball', 'lamp_clear', 'bulb', 'bulb_glass', 'frit', 'marking', 'display', 'wet', 'water', 'plastic_clear']

describe('materials', () => {
  const lib = materialLibrary()
  it('defines every material the models use', () => {
    for (const f of FILES) for (const m of read(f).materials) expect(lib, `${f}: ${m.name}`).toHaveProperty(m.name)
  })
  it('has baked occlusion on every opaque part', () => {
    for (const f of FILES) { const g = read(f); for (const mesh of g.meshes) for (const p of mesh.primitives) expect('_AO' in p.attributes, `${mesh.name} / ${g.materials[p.material].name}`).toBe(!CLEAR.includes(g.materials[p.material].name)) }
  })
  it('ships both maps of every surface', () => { for (const s of Object.keys(SURFACES)) for (const k of ['n', 'o']) expect(existsSync(`public/textures/${s}_${k}.jpg`), `${s}_${k}`).toBe(true) })
  it('keeps reflectances physically possible', () => {
    for (const [n, m] of Object.entries(lib)) for (const c of [m.color.r, m.color.g, m.color.b]) { expect(c, n).toBeGreaterThan(0); expect(c, n).toBeLessThan(0.95) }
  })
  it('repaints outer and inner panels together and keeps the shading on translucent copies', () => {
    for (const p of PAINTS) { setPaint(p.id); expect(getMaterial('paint').color.toArray()).toEqual(getMaterial('paint_shell').color.toArray()) }
    setPaint('silver')
    const copy = resolveMaterial('paint', 'normal', 0.3, 'exterior')
    expect(copy.opacity).toBeCloseTo(0.3); expect(copy.customProgramCacheKey()).toBe('r3d-paint')
  })
})
