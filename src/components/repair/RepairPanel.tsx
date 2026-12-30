import { Check, ChevronLeft, ClipboardCheck, Focus, ChevronRight, Info, List, Pause, Play, RotateCcw, SkipBack, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { checkWork, closeUp, exitRepair, openSimulation, startProcedure, goStep, nextStep, prevStep, replayStep, restartProcedure, scrub, select, togglePlay } from '../../engine/actions'
import { stepDuration } from '../../engine/animation/timeline'
import { procedureById } from '../../engine/runtime'
import { useRepair } from '../../stores/repair'
import { useConfig } from '../../stores/config'
import { componentOf, CONCERNS, modelDifferences, partName, PROCEDURES, SIMULATIONS, systemOf, TOOLS } from '../../vehicles/audi/a4-b6'
import { TorqueDial } from './TorqueDial'
import { IconButton, SourceLinks, SpecList, Slider, Status } from '../ui/controls'

const SPEEDS = [0.5, 1, 1.5, 2]
export function RepairPanel({ compact }: { compact?: boolean }) {
  const r = useRepair(), p = procedureById(r.procedure)
  const [list, setList] = useState(false)
  const body = useRef<HTMLDivElement>(null), config = useConfig((s) => s.config)
  useEffect(() => { body.current?.scrollTo(0, 0) }, [r.index])
  if (!p) return null
  const step = p.steps[r.index], done = r.done[p.id] ?? {}, total = p.steps.length, count = p.steps.filter((s) => done[s.id]).length, end = stepDuration(step), still = step.actions.length === 0, last = r.index === total - 1
  const variants = PROCEDURES.filter((x) => x.id === (p.variantOf ?? p.id) || x.variantOf === (p.variantOf ?? p.id)), differences = p.group === 'service' ? modelDifferences(config).filter((d) => CONCERNS[systemOf(p)]?.includes(d.system)) : []
  const jump = (id: string) => void startProcedure(id), link = 'w-full rounded-sm px-1 py-0.5 text-left text-accent hover:bg-panel-2'
  return (
    <aside className={compact ? 'flex max-h-[42dvh] min-h-0 shrink-0 flex-col border-t border-line bg-panel' : 'flex w-[340px] shrink-0 flex-col border-l border-line bg-panel'} aria-label="Repair procedure" data-testid="repair-panel">
      <div className="border-b border-line px-3 pb-2 pt-2.5">
        <div className="flex items-start justify-between gap-1"><h2 className="pt-1 font-medium leading-5">{p.title}</h2><div className="flex"><IconButton label="All steps" on={list} onClick={() => setList(!list)}><List size={16} /></IconButton><IconButton label="Exit procedure" onClick={exitRepair}><X size={16} /></IconButton></div></div>
        {variants.length > 1 && <div className="my-1.5 flex flex-wrap gap-1" role="group" aria-label="Side">{variants.map((v) => <button key={v.id} data-variant={v.id} aria-pressed={v.id === p.id} className={`btn h-7 text-xs ${v.id === p.id ? 'btn-on' : ''}`} onClick={() => jump(v.id)}>{v.variantLabel}{r.finished[v.id] && <Check size={13} className="text-ok" />}</button>)}</div>}
        <div className="mt-1 flex items-center gap-2 text-xs text-muted"><div className="h-1 flex-1 bg-panel-2" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={total} aria-label="Completed steps"><div className="h-full bg-ok" style={{ width: `${(count / total) * 100}%` }} /></div><span className="tabular-nums">{count} of {total} done</span></div>
      </div>
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto">
        {list ? (
          <ol className="py-1">{p.steps.map((s, i) => <li key={s.id}><button data-step={i} className={`flex w-full gap-2 border-l-2 px-3 py-1.5 text-left hover:bg-panel-2 ${i === r.index ? 'border-accent bg-panel-2' : 'border-transparent'}`} aria-current={i === r.index ? 'step' : undefined} onClick={() => { goStep(i); setList(false) }}><span className="w-5 shrink-0 text-right tabular-nums text-muted">{i + 1}</span><span className="flex-1">{s.title}</span>{done[s.id] && <Check size={15} className="mt-0.5 shrink-0 text-ok" aria-label="Done" />}</button></li>)}</ol>
        ) : (
          <div className="space-y-4 p-3">
            {r.index === 0 && <p className="border-l-2 border-warn pl-2.5 text-muted" role="note">{p.notice}</p>}
            {r.index === 0 && differences.map((d) => <p key={d.text} className="border-l-2 border-warn pl-2.5" data-testid="difference">{d.text}</p>)}
            {last && r.report && <Report />}
            <div>
              <div className="mb-1 flex items-center justify-between"><span className="text-xs text-muted" data-testid="step-number">Step {r.index + 1} of {total}</span><Status v={step.verification} /></div>
              <h3 className="mb-1.5 text-[17px] font-semibold leading-6" data-testid="step-title">{step.title}</h3>
              <p className="text-[14px] leading-6">{step.description}</p>
            </div>
            <TorqueDial step={step} />
            {step.warnings?.map((w) => <div key={w.text} className={`flex gap-2 border-l-2 pl-2.5 ${w.level === 'danger' ? 'border-bad' : w.level === 'caution' ? 'border-warn' : 'border-line'}`}>{w.level === 'info' ? <Info size={16} className="mt-0.5 shrink-0 text-muted" /> : <TriangleAlert size={16} className={`mt-0.5 shrink-0 ${w.level === 'danger' ? 'text-bad' : 'text-warn'}`} />}<p>{w.text}</p></div>)}
            {!!step.tools.length && <div><h4 className="heading">Tools</h4><ul className="space-y-1">{step.tools.map((t) => TOOLS[t]).map((t) => <li key={t.id} className="flex justify-between gap-2"><span>{t.name}{t.size ? `, ${t.size}` : ''}{t.note && <span className="block text-xs text-muted">{t.note}</span>}</span>{t.verification !== 'ILLUSTRATIVE' && <Status v={t.verification} />}</li>)}</ul></div>}
            {!!step.specs?.length && <div><h4 className="heading">Specifications</h4><SpecList specs={step.specs} /></div>}
            {!!step.parts.length && <div><h4 className="heading">Parts</h4><ul className="flex flex-wrap gap-1.5">{step.parts.filter((x) => componentOf(x)).map((x) => <li key={x}><button className="rounded-sm border border-line px-1.5 py-0.5 text-xs hover:bg-panel-2" onClick={() => select(x)}>{partName(x)}</button></li>)}</ul></div>}
            {r.index < 2 && p.replacementParts.length > 0 && <div><h4 className="heading">Replacement parts</h4><ul className="space-y-2">{p.replacementParts.map((x) => <li key={x.number}><div className="flex justify-between"><span className="font-medium">{x.brand} {x.number}</span><Status v={x.verification} /></div><p className="text-xs text-muted">{x.note}</p></li>)}</ul></div>}
            {!!step.sources.length && <div><h4 className="heading">Sources</h4><SourceLinks ids={step.sources} /></div>}
            {r.index === 0 && !!p.consumables?.length && <div><h4 className="heading">Fluids and consumables</h4><SpecList specs={p.consumables} /></div>}
            {r.index === 0 && p.appliesTo && <div><h4 className="heading">Applies to</h4><p className="text-muted">{p.appliesTo}</p></div>}
            {r.index === 0 && !!p.outstanding?.length && <div><h4 className="heading">Still to be confirmed</h4><ul className="list-disc space-y-1 pl-4 text-muted">{p.outstanding.map((x) => <li key={x}>{x}</li>)}</ul></div>}
            {(r.index === 0 || last) && !!p.simulations?.length && <div><h4 className="heading">How it works</h4><ul className="-mx-1">{p.simulations.map((id) => SIMULATIONS.find((x) => x.id === id)).map((x) => x && <li key={x.id}><button className={link} onClick={() => void openSimulation(x.id)}>{x.title}</button></li>)}</ul></div>}
            {(r.index === 0 || last) && !!p.related?.length && <div><h4 className="heading">Related work</h4><ul className="-mx-1">{p.related.map((id) => PROCEDURES.find((x) => x.id === id)).map((x) => x && <li key={x.id}><button className={link} onClick={() => jump(x.id)}>{x.title}</button></li>)}</ul></div>}
          </div>
        )}
      </div>
      <div className="border-t border-line p-3 pt-2">
        <Slider label="Step timeline" hideLabel value={Math.min(r.time, end)} max={end} step={0.01} onChange={scrub} />
        <div className="flex items-center gap-1">
          <IconButton label="Restart procedure" onClick={restartProcedure}><SkipBack size={16} /></IconButton>
          <IconButton label="Replay step" disabled={still} onClick={replayStep}><RotateCcw size={16} /></IconButton>
          <IconButton label={r.playing ? 'Pause' : 'Play'} disabled={still} onClick={togglePlay}>{r.playing ? <Pause size={18} /> : <Play size={18} />}</IconButton>
          <IconButton label="Look closer" onClick={closeUp}><Focus size={16} /></IconButton><IconButton label="Check my work" onClick={() => { goStep(total - 1, false); checkWork() }}><ClipboardCheck size={16} /></IconButton>
          <label className="ml-auto flex items-center gap-1.5 text-xs"><input type="checkbox" className="h-4 w-4 accent-accent" checked={r.autoplay} onChange={(e) => r.set({ autoplay: e.target.checked, playing: e.target.checked ? true : r.playing })} />Autoplay</label>
          <label><span className="sr-only">Playback speed</span><select className="field w-[68px]" value={r.speed} onChange={(e) => r.set({ speed: Number(e.target.value) })}>{SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}</select></label>
        </div>
        <div className="mt-2 flex gap-2"><button className="btn flex-1" disabled={r.index === 0} onClick={prevStep}><ChevronLeft size={16} />Previous</button><button className="btn btn-primary flex-1" onClick={nextStep}>{last ? 'Finish' : 'Next step'}{last ? <Check size={16} /> : <ChevronRight size={16} />}</button></div>
      </div>
    </aside>
  )
}

/** Result of the completion check, with a way to each open step. */
function Report() {
  const r = useRepair(), report = r.report!, bad = report.some((i) => i.level === 'bad')
  return (
    <div data-testid="report" role="status" className={`border-l-2 pl-2.5 ${bad ? 'border-bad' : 'border-ok'}`}>
      <p className="flex items-center gap-2 font-medium">{bad ? <TriangleAlert size={16} className="text-bad" /> : <Check size={16} className="text-ok" />}{bad ? 'Not finished yet' : 'Procedure finished.'}</p>
      {report.length > 0 && <ul className="mt-1 space-y-1">{report.map((i) => <li key={i.text} className="flex items-baseline justify-between gap-2"><span className={i.level === 'warn' ? 'text-muted' : ''}>{i.text}</span>{i.step !== undefined && <button className="shrink-0 text-accent hover:underline" onClick={() => goStep(i.step!)}>Step {i.step + 1}</button>}</li>)}</ul>}
    </div>
  )
}
