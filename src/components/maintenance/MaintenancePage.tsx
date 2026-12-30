import { Download, Plus, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { startProcedure } from '../../engine/actions'
import { useApp } from '../../stores/app'
import { useConfig } from '../../stores/config'
import { dueState, EMPTY, loadBook, parseBook, saveBook, type Logbook } from '../../stores/logbook'
import { frontBrake, GEARBOXES, MAINTENANCE, rearBrake, vehicle } from '../../vehicles/audi/a4-b6'
import { IconButton, Status } from '../ui/controls'

const COLOR = { unknown: 'text-muted', ok: 'text-ok', soon: 'text-warn', due: 'text-bad' } as const
const km = (v: number | null) => (v === null ? 'mileage not given' : `${v.toLocaleString('en-GB')} km`)
const toNumber = (s: string) => { const n = Number(s.replace(/[^\d]/g, '')); return s.trim() === '' || !Number.isFinite(n) ? null : n }

/** Service book: what was done, when it is due again, and notes. */
export function MaintenancePage() {
  const [book, setBook] = useState<Logbook>(EMPTY), [ready, setReady] = useState(false), [error, setError] = useState<string | null>(null), [form, setForm] = useState<string | null>(null)
  const set = useApp((s) => s.set), config = useConfig((s) => s.config), file = useRef<HTMLInputElement>(null)
  useEffect(() => { loadBook().then((b) => { setBook(b); setReady(true) }).catch(() => { setError('This browser does not allow the service book to be stored. Entries last until you close the page.'); setReady(true) }) }, [])
  const update = (p: Partial<Logbook>) => { const b = { ...book, ...p }; setBook(b); saveBook(b).then(() => setError(null)).catch(() => setError('The entry could not be stored on this device. Export the book to keep it.')) }
  const today = new Date().toISOString().slice(0, 10)
  const add = (e: React.FormEvent<HTMLFormElement>, item: string) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget), at = toNumber(String(d.get('km') ?? '')), date = String(d.get('date') || today)
    update({ entries: [...book.entries, { id: `${Date.now()}`, item, date, km: at, note: String(d.get('note') ?? '').slice(0, 500) }].sort((a, b) => a.date.localeCompare(b.date)), km: at !== null && (book.km === null || at > book.km) ? at : book.km })
    setForm(null)
  }
  const exportBook = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...book, vehicle: { id: vehicle.id, ...config } }, null, 2)], { type: 'application/json' })); a.download = `service-book-${today}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
  const importBook = async (f: File | undefined) => { if (!f) return; let b: Logbook | null = null; try { b = f.size < 2e6 ? parseBook(JSON.parse(await f.text())) : null } catch { /* reported below */ } if (!b) { setError('This file is not a service book from Repair3D.'); return } if (book.entries.length && !window.confirm(`Replace the ${book.entries.length} entries in this browser with ${b.entries.length} from the file?`)) return; update(b) }
  const shown = MAINTENANCE.filter((m) => m.id !== 'sunroof' || config.sunroof), brakes = [frontBrake(config)?.pr, rearBrake(config)?.pr].map((x) => x ?? 'not chosen')
  return (
    <section className="absolute inset-0 z-20 overflow-y-auto bg-bg" aria-label="Maintenance" data-testid="maintenance">
      <div className="mx-auto max-w-4xl px-4 py-5">
        <div className="mb-4 flex items-start justify-between gap-3"><div><h1 className="text-lg font-semibold">Service book</h1><p className="text-muted">Kept only in this browser. Export it to have a copy.</p></div><div className="flex gap-1"><button className="btn" onClick={exportBook}><Download size={15} />Export</button><button className="btn" onClick={() => file.current?.click()}><Upload size={15} />Import</button><input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Import service book" onChange={(e) => { void importBook(e.target.files?.[0]); e.target.value = '' }} /><IconButton label="Close service book" onClick={() => set({ page: 'car' })}><X size={18} /></IconButton></div></div>
        {error && <p role="alert" className="mb-3 border-l-2 border-bad pl-2.5">{error}</p>}
        <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-3 border-y border-line py-3">
          <label><span className="mb-1 block text-xs text-muted">Current mileage (km)</span><input className="field w-36" inputMode="numeric" value={book.km ?? ''} onChange={(e) => update({ km: toNumber(e.target.value) })} /></label>
          <p className="text-muted">{vehicle.manufacturer} {vehicle.model} {vehicle.platform}, {vehicle.year} · engine {config.engine === 'unknown' ? 'code not chosen' : config.engine} · {config.drive === 'fwd' ? 'front-wheel drive' : 'quattro'} · {GEARBOXES[config.gearbox].name} · brakes {brakes.join(' and ')}</p>
        </div>
        {ready && (['schedule', 'condition'] as const).map((kind) => (
          <div key={kind} className="mb-6">
            <h2 className="mb-1 font-medium">{kind === 'schedule' ? 'By interval' : 'By condition'}</h2>
            <p className="mb-2 text-xs text-muted">{kind === 'schedule' ? 'Intervals come from a translated handbook and other secondary sources. Your service booklet decides. You can enter your own.' : 'No interval was found for these. Check them regularly.'}</p>
            <ul className="border-t border-line">{shown.filter((m) => m.kind === kind).map((m) => {
              const own = book.intervals[m.id], interval = { km: own?.km ?? m.km, months: own?.months ?? m.months }, last = book.entries.filter((e) => e.item === m.id).at(-1), due = dueState(last, interval, book.km)
              return <li key={m.id} className="border-b border-line py-2.5" data-item={m.id}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><div className="min-w-52 flex-1"><p className="font-medium">{m.name}</p><p className="text-xs text-muted">{m.hint}</p></div>
                  <div className="w-52 text-xs"><p className={`text-[13px] ${COLOR[due.state]}`}>{due.state === 'due' ? 'Due: ' : due.state === 'soon' ? 'Due soon: ' : ''}{due.text}</p><p className="text-muted">{last ? `Last: ${last.date}, ${km(last.km)}` : 'No entry'}</p></div>
                  <div className="flex gap-1">{m.procedure && <button className="btn h-7 text-xs" onClick={() => void startProcedure(m.procedure!)}>Show work</button>}<button className="btn h-7 text-xs" aria-expanded={form === m.id} onClick={() => setForm(form === m.id ? null : m.id)}><Plus size={13} />Entry</button></div></div>
                {form === m.id && <form className="mt-2 flex flex-wrap items-end gap-2 bg-panel p-2.5" onSubmit={(e) => add(e, m.id)}>
                  <label><span className="block text-xs text-muted">Date</span><input name="date" type="date" className="field w-36" defaultValue={today} max={today} required /></label><label><span className="block text-xs text-muted">Mileage (km)</span><input name="km" inputMode="numeric" className="field w-28" defaultValue={book.km ?? ''} /></label><label className="min-w-40 flex-1"><span className="block text-xs text-muted">Note</span><input name="note" className="field" maxLength={500} /></label><button className="btn btn-primary">Save</button>
                  <div className="flex basis-full flex-wrap items-end gap-2 border-t border-line pt-2">{(['km', 'months'] as const).map((k) => <label key={k}><span className="block text-xs text-muted">Own interval ({k === 'km' ? 'km' : 'months'})</span><input className="field w-32" inputMode="numeric" placeholder={String(m[k] ?? 'none')} value={own?.[k] ?? ''} onChange={(e) => update({ intervals: { ...book.intervals, [m.id]: { ...own, [k]: toNumber(e.target.value) || undefined } } })} /></label>)}{m.spec && <span className="flex items-center gap-2 pb-1.5 text-xs text-muted">Source value: {m.spec.value} <Status v={m.spec.verification} /></span>}</div>
                </form>}
              </li>
            })}</ul>
          </div>
        ))}
        <div className="mb-6"><h2 className="mb-2 font-medium">History</h2>{book.entries.length ? <ul className="border-t border-line">{[...book.entries].reverse().map((e) => <li key={e.id} className="flex items-center gap-3 border-b border-line py-1.5"><span className="w-24 tabular-nums text-muted">{e.date}</span><span className="w-44">{MAINTENANCE.find((m) => m.id === e.item)?.name ?? e.item}</span><span className="w-32 tabular-nums text-muted">{km(e.km)}</span><span className="flex-1 text-muted">{e.note}</span><IconButton label={`Delete entry of ${e.date}`} onClick={() => update({ entries: book.entries.filter((x) => x.id !== e.id) })}><Trash2 size={15} /></IconButton></li>)}</ul> : <p className="text-muted">Nothing entered yet.</p>}</div>
        <label className="block"><span className="mb-1 block font-medium">Notes</span><textarea className="field h-28 py-1.5" maxLength={5000} value={book.notes} onChange={(e) => update({ notes: e.target.value })} /></label>
      </div>
    </section>
  )
}
