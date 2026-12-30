import { Play, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { goPreset, openSimulation, showParts, startProcedure } from '../../engine/actions'
import { useApp } from '../../stores/app'
import { useConfig } from '../../stores/config'
import { PROCEDURES, SIMULATIONS, SYMPTOMS } from '../../vehicles/audi/a4-b6'
import { IconButton } from '../ui/controls'

const URGENCY = { stop: ['Do not drive on', 'text-bad'], soon: ['Have it checked soon', 'text-warn'], watch: ['Keep an eye on it', 'text-muted'] } as const
/** From a symptom to possible causes. It never states a diagnosis. */
export function DiagnosePage({ compact }: { compact?: boolean }) {
  const [id, setId] = useState<string | null>(null), [open, setOpen] = useState<number | null>(null), set = useApp((s) => s.set), sunroof = useConfig((s) => s.config.sunroof)
  const s = SYMPTOMS.find((x) => x.id === id), groups = [...new Set(SYMPTOMS.map((x) => x.system))]
  const hasRoof = (parts: string[]) => sunroof || !parts.every((p) => /^(drain_|sunroof_)/.test(p))
  const sim = s?.show && SIMULATIONS.find((x) => x.id === s.show!.sim)
  return (
    <aside className={compact ? 'flex max-h-[55dvh] min-h-0 shrink-0 flex-col border-t border-line bg-panel' : 'flex w-[380px] shrink-0 flex-col border-l border-line bg-panel'} aria-label="Diagnose" data-testid="diagnose">
      <div className="flex items-center justify-between border-b border-line px-3 py-2"><h2 className="font-medium">{s ? s.title : 'What is wrong?'}</h2><IconButton label={s ? 'All symptoms' : 'Close diagnosis'} onClick={() => { if (s) { setId(null); setOpen(null) } else { set({ page: 'car' }); goPreset('front34') } }}><X size={16} /></IconButton></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="section flex gap-2"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" /><span className="text-muted">This list shows possible causes, not a diagnosis. If brakes or steering feel wrong, do not drive.</span></p>
        {!s ? groups.map((g) => <div key={g} className="section"><h3 className="heading">{g}</h3><ul className="-mx-3">{SYMPTOMS.filter((x) => x.system === g).map((x) => <li key={x.id}><button data-symptom={x.id} className="flex w-full items-baseline justify-between gap-3 px-3 py-1.5 text-left hover:bg-panel-2" onClick={() => { setId(x.id); setOpen(null) }}><span>{x.title}</span><span className={`shrink-0 text-xs ${URGENCY[x.urgency][1]}`}>{URGENCY[x.urgency][0]}</span></button></li>)}</ul></div>) : <>
          <div className="section space-y-2"><p className={`font-medium ${URGENCY[s.urgency][1]}`}>{URGENCY[s.urgency][0]}</p><p className="text-[14px] leading-6">{s.first}</p>{sim && (sunroof || !sim.requires?.sunroof) && <button className="btn" onClick={() => void openSimulation(sim.id, s.show!.scenario)}><Play size={15} />Show how this fails</button>}</div>
          <div className="section"><h3 className="heading">Possible causes</h3><ol className="-mx-3">{s.causes.filter((c) => hasRoof(c.parts)).map((c, i) => <li key={c.text}><button data-cause={i} aria-pressed={open === i} className={`w-full border-l-2 px-3 py-1.5 text-left hover:bg-panel-2 ${open === i ? 'border-accent bg-panel-2' : 'border-transparent'}`} onClick={() => { setOpen(i); void showParts(c.parts) }}>{c.text}<span className="block text-xs text-muted">Check: {c.check}</span></button></li>)}</ol></div>
          <div className="section"><h3 className="heading">Related work</h3><ul className="-mx-1">{s.procedures.map((x) => PROCEDURES.find((p) => p.id === x)).map((p) => p && (sunroof || !p.requires?.sunroof) && <li key={p.id}><button className="w-full rounded-sm px-1 py-1 text-left text-accent hover:bg-panel-2" onClick={() => void startProcedure(p.id)}>{p.title}</button></li>)}</ul></div>
          <div className="section"><h3 className="heading">When to see a workshop</h3><p className="text-muted">{s.professional}</p></div></>}
      </div>
    </aside>
  )
}
