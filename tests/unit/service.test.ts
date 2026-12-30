import { describe, expect, it } from 'vitest'
import { validate } from '../../src/engine/validation'
import { dueState, parseBook } from '../../src/stores/logbook'
import { componentOf, PROCEDURES, TOOLS } from '../../src/vehicles/audi/a4-b6'
import { DEFAULT_CONFIG, FRONT_BRAKES, modelDifferences, REAR_BRAKES, resolveSpec } from '../../src/vehicles/audi/a4-b6/configuration'
import { SYMPTOMS } from '../../src/vehicles/audi/a4-b6/diagnose/symptoms'
import { SYSTEMS, systemOf } from '../../src/vehicles/audi/a4-b6/library'
import { MAINTENANCE } from '../../src/vehicles/audi/a4-b6/maintenance/items'
import { SERVICE } from '../../src/vehicles/audi/a4-b6/specifications/serviceSpecs'
import { SIMULATIONS } from '../../src/vehicles/audi/a4-b6/systems'

const ids = new Set(PROCEDURES.map((p) => p.id)), sims = new Map(SIMULATIONS.map((s) => [s.id, s])), service = PROCEDURES.filter((p) => p.group === 'service' && p.kind === 'repair')
const all = (id: string) => Object.fromEntries(PROCEDURES.find((p) => p.id === id)!.steps.map((s) => [s.id, true as const]))
const P = (id: string) => PROCEDURES.find((p) => p.id === id)!

describe('library links', () => {
  it('every reference between jobs, demonstrations, symptoms and maintenance items resolves', () => {
    const bad: string[] = [], job = (id: string | undefined, from: string) => { if (id && !ids.has(id)) bad.push(`${from} -> job ${id}`) }, sim = (id: string | undefined, from: string) => { if (id && !sims.has(id)) bad.push(`${from} -> demo ${id}`) }
    for (const p of PROCEDURES) { p.related?.forEach((x) => job(x, p.id)); p.pairedWith?.forEach((x) => job(x, p.id)); job(p.variantOf, p.id); p.simulations?.forEach((x) => sim(x, p.id)) }
    for (const s of SYMPTOMS) { s.procedures.forEach((x) => job(x, s.id)); sim(s.show?.sim, s.id); if (s.show?.scenario && !sims.get(s.show.sim)?.scenarios.some((x) => x.id === s.show!.scenario)) bad.push(`${s.id} -> scenario ${s.show.scenario}`); s.causes.forEach((c) => c.parts.forEach((x) => { if (!componentOf(x)) bad.push(`${s.id} -> part ${x}`) })) }
    for (const m of MAINTENANCE) job(m.procedure, m.id)
    expect(bad).toEqual([])
  })
  it('every library category holds a job', () => { const used = new Set(PROCEDURES.map(systemOf)); expect(SYSTEMS.filter((s) => !used.has(s.id)).map((s) => s.id)).toEqual([]) })
  it('there are 20 symptoms and none claims a confirmed diagnosis', () => { expect(SYMPTOMS.length).toBeGreaterThanOrEqual(20); for (const s of SYMPTOMS) { expect(s.causes.length).toBeGreaterThan(1); expect(JSON.stringify(s)).not.toMatch(/confirmed fault|definitely/i) } })
})

describe('completion check', () => {
  it.each(service.map((p) => [p.id] as const))('%s: all steps done means nothing is missing', (id) => expect(validate(P(id), all(id)).filter((x) => x.level === 'bad')).toEqual([]))
  it.each(service.map((p) => [p.id] as const))('%s: an untouched job is not complete', (id) => expect(validate(P(id), {}).length).toBeGreaterThan(0))
  it('names a skipped new pad, a missing drain plug and a pedal that was not pumped', () => {
    const skip = (id: string, step: string) => { const d = all(id); delete d[step]; return validate(P(id), d).map((x) => x.text).join(' ') }
    expect(skip('pads-front', 'pads-on-fl')).toMatch(/pad/i); expect(skip('oil-change', 'plug')).toMatch(/plug/i); expect(skip('pads-front', 'pump')).toMatch(/Pump the brake pedal/)
    expect(skip('discs-rear', 'wheel-torque')).toMatch(/Tighten the wheel bolts/); expect(skip('caliper-front', 'line-on')).toMatch(/hydraulics are open/); expect(skip('pads-front', 'lift-down')).toMatch(/raised/)
  })
  it('notices a spring compressor that was left in the car', () => { const d = all('rear-damper'); delete d['compressor-off']; expect(validate(P('rear-damper'), d).map((x) => x.text).join(' ')).toMatch(/Still attached: Spring compressor/) })
  it('asks for the other wheel of the axle until it is done', () => { expect(validate(P('pads-front'), all('pads-front')).some((x) => /other wheel/.test(x.text))).toBe(true); expect(validate(P('pads-front'), all('pads-front'), { 'pads-front-fr': true })).toEqual([]) })
})

describe('safety rules', () => {
  const brakes = PROCEDURES.filter((p) => ['front_brakes', 'rear_brakes', 'hydraulics', 'parking_brake', 'steering'].includes(systemOf(p)))
  it('brake and steering jobs carry the educational notice', () => { for (const p of brakes) expect(p.notice, p.id).toMatch(/learning|Overview only/) })
  it('front pistons are pressed, rear pistons are turned', () => { for (const p of PROCEDURES) for (const s of p.steps) { if (/^piston-f/.test(s.id)) expect(s.tools).toContain('piston_press'); if (/^piston-r/.test(s.id)) { expect(s.tools).toContain('windback'); expect(s.tools).not.toContain('piston_press') } } })
  it('a caliper that comes off is hung up in the same step', () => { for (const p of PROCEDURES) for (const s of p.steps) if (/^caliper-off-/.test(s.id)) expect(s.tools, p.id).toContain('caliper_hook') })
  it('self-locking bolts of the rear brake are replaced', () => { for (const id of ['pads-rear', 'discs-rear', 'caliper-rear', 'carrier-rear']) expect(P(id).replaces).toEqual(expect.arrayContaining(['brake_rl__caliper_bolt_1', 'brake_rl__caliper_bolt_2'])); expect(P('discs-rear').replaces).toContain('brake_rl__carrier_bolt_1') })
  it('handbrake is adjusted after work on the rear brake', () => { for (const id of ['pads-rear', 'discs-rear', 'caliper-rear', 'service-rear', 'handbrake-cables']) expect(P(id).steps.map((s) => s.id)).toEqual(expect.arrayContaining(['adjust-gauge', 'adjust-pull', 'adjust-check'])) })
  it('the torque wrench only shows torques that are backed by the workshop manual', () => {
    const known = Object.values(SERVICE).filter((s) => s.verification === 'VERIFIED').map((s) => s.value).join(' ')
    for (const p of PROCEDURES) for (const s of p.steps) for (const a of s.actions) if (a.torque) expect(known, `${p.id}/${s.id}`).toMatch(new RegExp(`(^|[^\\d.])${a.torque}(?![\\d.])`))
  })
  it('tools that were not verified say so', () => { for (const p of service) for (const s of p.steps) for (const t of s.tools) expect(TOOLS[t]?.verification, t).toBeDefined() })
})

describe('vehicle equipment', () => {
  it('brake data follow the PR code and disappear when it is unknown', () => {
    const c = { ...DEFAULT_CONFIG, front: '1LT' as const }
    expect(resolveSpec(SERVICE.frontDisc, DEFAULT_CONFIG).value).toBe(FRONT_BRAKES['1LB'].name); expect(resolveSpec(SERVICE.frontDisc, c).value).toBe(FRONT_BRAKES['1LT'].name); expect(resolveSpec(SERVICE.rearDisc, DEFAULT_CONFIG).value).toBe(REAR_BRAKES['1KD'].name)
    const u = resolveSpec(SERVICE.frontDisc, { ...DEFAULT_CONFIG, front: 'unknown' }); expect(u.value).toBe('Not verified'); expect(u.verification).toBe('UNKNOWN')
  })
  it('names the differences of a car that is not the one shown', () => { expect(modelDifferences({ ...DEFAULT_CONFIG, engine: 'AVF', drive: 'quattro', gearbox: 'unknown', sunroof: false }).map((x) => x.system)).toEqual(expect.arrayContaining(['drive', 'sunroof'])) })
})

describe('service book', () => {
  const e = { id: '1', item: 'oil', date: '2025-01-10', km: 100000, note: '' }
  it('counts whichever limit comes first', () => {
    const today = new Date('2025-06-10T00:00:00Z')
    expect(dueState(e, { km: 15000, months: 12 }, 105000, today).state).toBe('ok'); expect(dueState(e, { km: 15000, months: 12 }, 116000, today).state).toBe('due'); expect(dueState(e, { km: 15000, months: 12 }, 114000, today).state).toBe('soon')
    expect(dueState(e, { months: 4 }, null, today).state).toBe('due'); expect(dueState(undefined, { km: 1 }, 5, today).state).toBe('unknown'); expect(dueState(e, {}, 5, today).text).toBe('By condition')
  })
  it('rejects files that are not a service book and drops broken entries', () => {
    for (const x of [null, 5, 'x', {}, { version: 2, entries: [] }]) expect(parseBook(x)).toBeNull()
    const b = parseBook({ version: 1, km: -5, entries: [e, { item: 'oil', date: 'yesterday' }, { item: 3 }, null], intervals: { oil: { km: 1e9, months: 12 } }, notes: 7 })!
    expect(b.entries).toHaveLength(1); expect(b.km).toBeNull(); expect(b.intervals.oil).toEqual({ months: 12 }); expect(b.notes).toBe('7'); expect(parseBook(JSON.parse(JSON.stringify(b)))).toEqual(b)
  })
})
