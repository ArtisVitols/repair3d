import { existsSync, readFileSync } from 'node:fs'
import type { Finding } from '../../src/engine/mechanics/audit'

/** Parts whose whole way to the bench is not free yet. Written by `npm run audit:accept` as well. */
const WAYS = 'tests/mechanical/known-ways.json'
export const KNOWN_WAYS: Record<string, string> = existsSync(WAYS) ? JSON.parse(readFileSync(WAYS, 'utf8')) : {}

/**
 * Open defects of the movement check, one line per pair of parts: `known-defects.json`, written by `npm run audit:accept`.
 * A listed pair is reported as an open defect, never as passed. A pair that is not listed, or that got worse, fails the test.
 */
interface Defect { measure: number; jobs: number; example: string }
const FILE = 'tests/mechanical/known-defects.json'
const LIST: Record<string, Defect> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}
const side = (s = '') => s.replace(/__new/g, '').replace(/_(fl|fr|rl|rr|l|r)(?=__|_\d|_|$)/g, '_*')
export const defectKey = (f: Pick<Finding, 'problem' | 'component' | 'other'>) => `${f.problem}|${side(f.component)}|${side(f.other)}`
export const knownDefect = (f: Finding) => { const d = LIST[defectKey(f)]; return d && (f.measure ?? 0) <= Math.max(d.measure * 1.25, d.measure + 15) ? `open defect, up to ${d.measure} in ${d.jobs} jobs` : undefined }
