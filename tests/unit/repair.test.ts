import { describe, expect, it } from 'vitest'
import { restOf } from '../../src/engine/animation/channels'
import { evaluate, ownedChannels, stepDuration } from '../../src/engine/animation/timeline'
import { COMPONENT_MAP, GROUP_NAMES, NEW, PROCEDURES, REMOVAL, REPLACEABLE, SOURCES, SPARES, TOOLS } from '../../src/vehicles/audi/a4-b6'
import { TOOL_LIST } from '../../src/vehicles/audi/a4-b6/specifications/tools'

/** Everything that is not back in place, apart from old parts whose replacement is fitted. */
const missing = (r: Record<string, number>, replaces: string[] = [], equipment: string[] = []) => Object.entries(r).filter(([k, v]) => v !== 0 && !equipment.includes(k) && !/trim_clip|plenum_debris|intake_soot/.test(k) && !(replaces.includes(k) && r[k + NEW] === 0)).map(([k]) => k)

it('no two tools share an id, which would show the wrong name in a step', () => {
  const ids = TOOL_LIST.map((t) => t.id)
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
})

describe.each(PROCEDURES)('$id', (p) => {
  it('is well-formed: ids, tools, sources and parts resolve', () => {
    expect(new Set(p.steps.map((s) => s.id)).size).toBe(p.steps.length)
    for (const s of p.steps) {
      expect(s.title.length).toBeGreaterThan(3)
      for (const t of s.tools) expect(TOOLS[t], `${s.id}: tool ${t}`).toBeDefined()
      for (const x of s.sources) expect(SOURCES[x], `${s.id}: source ${x}`).toBeDefined()
      for (const id of [...s.parts, ...s.highlight, ...s.actions.flatMap((a) => a.targets)]) if (!['door', 'regulator', 'system'].includes(id)) expect(COMPONENT_MAP[id.replace(NEW, '')] ?? GROUP_NAMES[id], `${s.id}: ${id}`).toBeDefined()
      for (const a of s.actions) {
        if (a.tool) expect(TOOLS[a.tool]).toBeDefined()
        if (/UNSCREW|SCREW_IN|REMOVE_COMPONENT|INSTALL_COMPONENT|CONNECT/.test(a.type)) for (const t of a.targets) expect(REMOVAL[t], `${s.id}: no removal path for ${t}`).toBeDefined()
      }
    }
  })
  it('claims "verified" only with a source, and never states a value for an unknown specification', () => {
    for (const s of p.steps) {
      if (s.verification === 'VERIFIED') expect(s.sources.some((x) => x.startsWith('wm_')), s.id).toBe(true)
      for (const x of s.specs ?? []) { if (x.verification === 'VERIFIED') expect(x.sourceId).toMatch(/^wm_/); if (x.verification === 'UNKNOWN') expect(x.value).toBe('Not verified') }
    }
  })
  it('gives the same assembly whether a step is reached by playing, jumping or going back', () => {
    p.steps.forEach((s, i) => {
      const atEnd = evaluate(p, i, stepDuration(s))
      if (i + 1 < p.steps.length) {
        const next = evaluate(p, i + 1, 0)
        expect(next.removed).toEqual(atEnd.removed)
        expect(next.channels).toEqual(atEnd.channels)
        expect(next.frozen).toEqual(atEnd.frozen)
      }
      evaluate(p, p.steps.length - 1, 1) // an unrelated evaluation must not leak into the next one
      expect(evaluate(p, i, 1.3)).toEqual(evaluate(p, i, 1.3))
    })
  })
  it('moves parts continuously inside every step', () => {
    p.steps.forEach((s, i) => {
      let prev = evaluate(p, i, 0)
      for (let t = 0.02; t <= stepDuration(s); t += 0.02) {
        const cur = evaluate(p, i, t)
        for (const k of new Set([...Object.keys(prev.removed), ...Object.keys(cur.removed)])) expect(Math.abs((cur.removed[k] ?? 0) - (prev.removed[k] ?? 0)), `${s.id} ${k} at ${t.toFixed(2)}`).toBeLessThan(0.14)
        for (const [k, v] of Object.entries(cur.channels)) expect(Math.abs(v - (prev.channels[k as 'door_fl'] ?? restOf(k as 'door_fl')))).toBeLessThan(0.06)
        prev = cur
      }
    })
  })
})

it('every complete repair ends with all parts refitted', () => {
  for (const p of PROCEDURES.filter((x) => x.kind === 'repair' && x.id !== 'exchange-regulator')) {
    const end = evaluate(p, p.steps.length - 1, Infinity)
    expect(missing(end.removed, p.replaces, p.equipment), p.id).toEqual([])
    for (const id of [...(p.replaces ?? []), ...(p.equipment ?? [])]) expect(end.removed[id], id).toBe(1)
    for (const c of ownedChannels(p)) expect(end.channels[c] ?? restOf(c), `${p.id}: ${c}`).toBe(restOf(c))
    expect(end.channels.door_fl ?? 0).toBe(0)
    expect(end.channels.window_fl ?? 0).toBe(0)
  }
  const r = PROCEDURES.find((x) => x.id === 'replace-regulator')!, end = evaluate(r, r.steps.length - 1, Infinity)
  expect(end.removed[`door_fl__regulator${NEW}`]).toBe(0)
  expect(end.removed.door_fl__regulator).toBe(1)
})
it('keeps the contradiction about bolt 8 visible instead of choosing a torque', () => {
  const step = PROCEDURES[0].steps.find((s) => s.id === 'frame-torque')!
  const spec = step.specs!.find((s) => s.label === 'Bolt 8')!
  expect(spec.verification).toBe('UNKNOWN')
  expect(spec.note).toMatch(/10 Nm.*32 Nm/)
})
describe('light bulbs', () => {
  const lights = PROCEDURES.filter((p) => p.group === 'lights')
  it('covers every bulb of the car on both sides', () => {
    expect([...new Set(lights.flatMap((p) => p.replaces ?? []))].sort()).toEqual([...new Set([...REPLACEABLE, ...SPARES.xenon, 'headlight_l', 'headlight_r'])].sort())
    expect(REPLACEABLE.filter((x) => x.includes('bulb'))).toHaveLength(22)
  })
  it('never fits a new bulb before the old one is out, and names its type in that step', () => {
    for (const p of lights) for (const id of p.replaces ?? []) {
      const out = p.steps.findIndex((s) => s.actions.some((a) => a.targets.includes(id) && a.to === 1)), into = p.steps.findIndex((s) => s.actions.some((a) => a.targets.includes(id + NEW)))
      expect(out, id).toBeGreaterThan(0); expect(into, id).toBeGreaterThanOrEqual(out)
      if (id.includes('bulb')) expect(p.steps[into].specs?.length, id).toBeGreaterThan(0)
    }
  })
  it('admits that the order of the rear bulbs is unknown', () => { for (const s of lights.find((p) => p.id === 'bulbs-rear')!.steps.filter((x) => x.id.includes('bulbs'))) expect(s.specs?.some((x) => x.verification === 'UNKNOWN')).toBe(true) })
})
