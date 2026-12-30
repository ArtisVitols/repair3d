/** Service book of the user's car, kept in IndexedDB on this device. Nothing leaves the browser. */
export interface LogEntry { id: string; item: string; date: string; km: number | null; note: string }
export interface Logbook { version: 1; km: number | null; entries: LogEntry[]; /** Intervals the user entered. */ intervals: Record<string, { km?: number; months?: number }>; notes: string }
export const EMPTY: Logbook = { version: 1, km: null, entries: [], intervals: {}, notes: '' }
const open = () => new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open('repair3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('book'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error ?? new Error('IndexedDB')) })
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try { return await new Promise<T>((ok, fail) => { const q = f(db.transaction('book', mode).objectStore('book')); q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error ?? new Error('IndexedDB')) }) } finally { db.close() }
}
export const loadBook = async (): Promise<Logbook> => { const b = await run<unknown>('readonly', (s) => s.get('main')); return parseBook(b) ?? EMPTY }
export const saveBook = (b: Logbook) => run('readwrite', (s) => s.put(b, 'main'))

const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null)
/** Checks a stored or imported book. Returns null when it is not one; broken entries are dropped. */
export function parseBook(x: unknown): Logbook | null {
  if (!x || typeof x !== 'object' || (x as Logbook).version !== 1 || !Array.isArray((x as Logbook).entries)) return null
  const b = x as Logbook, intervals: Logbook['intervals'] = {}
  for (const [k, v] of Object.entries(b.intervals ?? {})) { const km = num(v?.km, 1e6), months = num(v?.months, 240); intervals[k.slice(0, 40)] = { ...(km ? { km } : {}), ...(months ? { months } : {}) } }
  return { version: 1, km: num(b.km, 2e6), notes: String(b.notes ?? '').slice(0, 5000), intervals, entries: b.entries.filter((e) => e && typeof e.item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !Number.isNaN(Date.parse(e.date))).map((e, i) => ({ id: String(e.id ?? i).slice(0, 60), item: e.item.slice(0, 40), date: e.date, km: num(e.km, 2e6), note: String(e.note ?? '').slice(0, 500) })) }
}
export interface Due { state: 'unknown' | 'ok' | 'soon' | 'due'; text: string }
/** Compares the last entry with an interval; whichever limit comes first counts. */
export function dueState(last: LogEntry | undefined, interval: { km?: number; months?: number }, km: number | null, today = new Date()): Due {
  if (!interval.km && !interval.months) return { state: 'unknown', text: 'By condition' }
  if (!last) return { state: 'unknown', text: 'No entry yet' }
  const parts: string[] = []; let share = 0
  if (interval.km && last.km !== null && km !== null) { const left = last.km + interval.km - km; share = Math.max(share, 1 - left / interval.km); parts.push(left > 0 ? `in ${left.toLocaleString('en-GB')} km` : `${(-left).toLocaleString('en-GB')} km overdue`) }
  if (interval.months) { const d = new Date(`${last.date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + interval.months); const days = Math.round((d.getTime() - today.getTime()) / 864e5); share = Math.max(share, 1 - days / (interval.months * 30.4)); parts.push(days > 0 ? `by ${d.toISOString().slice(0, 10)}` : `since ${d.toISOString().slice(0, 10)}`) }
  if (!parts.length) return { state: 'unknown', text: 'Mileage missing' }
  return { state: share >= 1 ? 'due' : share > 0.9 ? 'soon' : 'ok', text: parts.join(' or ') }
}
