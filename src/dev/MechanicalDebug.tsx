import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Pause, Play } from 'lucide-react'
import { IconButton, Section, Slider, Status, Toggle } from '../components/ui/controls'
import { focus, goStep, nextStep, scrub, select, startProcedure, togglePlay } from '../engine/actions'
import { stepDuration } from '../engine/animation/timeline'
import { MOVEMENTS } from '../engine/mechanics/movement'
import { procedureById } from '../engine/runtime'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import type { RepairStep } from '../types'
import { partName, PROCEDURES } from '../vehicles/audi/a4-b6'
import { auditStep, checkSequence, collisions, describe, names, snapshot } from './inspect'
import { OVERLAYS, useDebug } from './store'

const vec = (v: number[] | null | undefined) => (v ? v.map((x) => x.toFixed(4)).join('  ') : 'none')
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => <div className="grid grid-cols-[92px_1fr] gap-2"><dt className="text-muted">{k}</dt><dd className="break-words font-mono text-[11px] leading-5">{children}</dd></div>
const Ids = ({ ids }: { ids: string[] }) => ids.length ? <>{ids.map((i) => <button key={i} className="mr-2 text-accent hover:underline" onClick={() => select(i)}>{i}</button>)}</> : <>none</>
function save(name: string, data: unknown) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }

/** Developer panel for checking how parts move. Loaded only in developer mode. */
export default function MechanicalDebug() {
  const ready = useApp((s) => s.loaded.engine), selected = useApp((s) => s.selected), r = useRepair(), { on, hits, live, set } = useDebug(), [query, setQuery] = useState(''), [report, setReport] = useState<string[] | null>(null), [, again] = useState(0)
  const p = procedureById(r.procedure), step: RepairStep | undefined = p?.steps[r.index], end = step ? stepDuration(step) : 1
  const list = useMemo(() => { void ready; const q = query.toLowerCase().trim(); return q ? names().filter((n) => n.toLowerCase().includes(q) || partName(n).toLowerCase().includes(q)).slice(0, 60) : [] }, [query, ready])
  const violations = useMemo(() => (p ? checkSequence(p) : []), [p])
  const look = () => { const ids = selected ? [selected] : step ? [...new Set(step.actions.flatMap((a) => (a.type === 'PLAY_ANIMATION' ? [] : a.targets)))] : []; set({ hits: collisions(ids) }); again((x) => x + 1) }
  useEffect(() => { if (!live || r.playing) return; const t = setTimeout(look, 160); return () => clearTimeout(t) }, [live, selected, r.time, r.index, r.procedure, r.playing]) // eslint-disable-line react-hooks/exhaustive-deps
  const d = selected ? describe(selected) : null
  return (
    <aside data-testid="mechanical-debug" className="flex w-[360px] shrink-0 flex-col overflow-y-auto border-l border-line bg-panel text-[13px]">
      <Section title="Mechanical debug" action={<IconButton label="Export state as JSON" onClick={() => save(`mechanical-debug-${r.procedure ?? 'car'}.json`, snapshot(p, r.index, r.time, selected, hits))}><Download size={16} /></IconButton>}>
        <select className="field" aria-label="Procedure" value={r.procedure ?? ''} onChange={(e) => e.target.value && void startProcedure(e.target.value)}><option value="">No procedure</option>{PROCEDURES.map((x) => <option key={x.id} value={x.id}>{x.id}</option>)}</select>
        {p && step && <>
          <div className="mt-2 flex items-center gap-1">
            <IconButton label="Previous step" disabled={r.index === 0} onClick={() => goStep(r.index - 1, false)}><ChevronLeft size={16} /></IconButton>
            <IconButton label={r.playing ? 'Pause' : 'Play'} onClick={togglePlay}>{r.playing ? <Pause size={16} /> : <Play size={16} />}</IconButton>
            <IconButton label="Next step" disabled={r.index === p.steps.length - 1} onClick={nextStep}><ChevronRight size={16} /></IconButton>
            <span className="min-w-0 truncate font-mono text-[11px]">{r.index + 1}/{p.steps.length} {step.id}</span>
          </div>
          <Slider label="Step time" value={Math.min(r.time, end)} max={end} step={0.01} onChange={scrub} format={(v) => `${v.toFixed(2)} of ${end.toFixed(2)} s`} />
          <div className="mt-2 flex items-center justify-between"><Status v={step.verification} />
            <button className="btn" onClick={() => { const at = r.time, x = auditStep(p, r.index, { stride: 0.03, dt: 0.15 }); scrub(at); setReport([`${x.samples} positions checked`, ...x.findings.map((f) => `${f.severity}: ${f.component} × ${f.other} at ${f.time} s, ${f.measure} mm`)]) }}>Check this step</button></div>
          {report && <ul className="mt-2 space-y-1 font-mono text-[11px]" data-testid="step-report">{report.map((x) => <li key={x} className={x.startsWith('error') ? 'text-bad' : x.startsWith('warning') ? 'text-warn' : 'text-ok'}>{x}</li>)}</ul>}
          <ul className="mt-2 space-y-1 text-xs">{violations.length ? violations.map((v) => <li key={v.step + v.part} className="text-bad">Step {v.index + 1}: {v.text}</li>) : <li className="text-ok">Order of the steps: nothing leaves while it is still held</li>}</ul>
        </>}
      </Section>
      <Section title="Overlays"><div className="grid grid-cols-2 gap-x-4">{OVERLAYS.map(([id, name]) => <Toggle key={id} label={name} on={on[id]} onChange={(v) => set({ on: { ...on, [id]: v } })} />)}</div></Section>
      <Section title={`Contacts of ${selected ?? 'the moving parts'}`} action={<button className="btn" onClick={look}>Check now</button>}>
        <Toggle label="Check after every change" on={live} onChange={(v) => set({ live: v })} />
        <ul className="mt-1 space-y-1 font-mono text-[11px]" data-testid="contacts">{hits.length ? hits.slice(0, 40).map((h) => <li key={h.a + h.b} className={h.kind === 'collision' ? 'text-bad' : 'text-warn'}>{h.a} × <button className="hover:underline" onClick={() => select(h.b)}>{h.b}</button> {h.length} mm{h.why ? `, ${h.why}` : ''}</li>) : <li className="text-ok">Clear</li>}</ul>
      </Section>
      <Section title="Component">
        <input className="field" type="search" placeholder="Search id or name" aria-label="Search component" value={query} onChange={(e) => setQuery(e.target.value)} />
        {list.length > 0 && <ul className="mt-1 max-h-48 overflow-y-auto font-mono text-[11px]">{list.map((i) => <li key={i}><button className="w-full py-0.5 text-left hover:text-accent" onClick={() => { select(i); void focus(i); setQuery('') }}>{i}</button></li>)}</ul>}
        {d && <dl className="mt-2 space-y-0.5" data-testid="component-data">
          <Row k="id">{d.id}</Row><Row k="Name">{d.name}</Row><Row k="Status"><Status v={d.verification} /></Row><Row k="Parent"><Ids ids={d.parent ? [d.parent] : []} /></Row><Row k="Children"><Ids ids={d.children} /></Row><Row k="Assembly">{d.assembly ?? 'none'}</Row>
          <Row k="Local pos">{vec(d.local.position)}</Row><Row k="Local rot">{vec(d.local.quaternion)}</Row><Row k="World pos">{vec(d.world.position)}</Row><Row k="World rot">{vec(d.world.quaternion)}</Row><Row k="Scale">{vec(d.scale)}</Row><Row k="Fitted pos">{vec(d.fitted.position)}</Row><Row k="Fitted rot">{vec(d.fitted.quaternion)}</Row>
          <Row k="Axis">{vec(d.axis)}</Row><Row k="Removed">{(d.removed * 100).toFixed(1)} %</Row><Row k="Movement">{d.movement ? `${d.movement}: ${MOVEMENTS[d.movement].rule}` : 'does not move by hand'}</Row>
          {d.fastener && <Row k="Fastener">{d.fastener.kind}, {(d.fastener.length * 1000).toFixed(1)} mm long, {d.fastener.turns} turns, {(d.fastener.pitch * 1000).toFixed(2)} mm per turn ({d.fastener.pitchStatus.toLowerCase()}), tool {d.fastener.tool ?? 'by hand'}</Row>}
          <Row k="Held by"><Ids ids={d.heldBy} /></Row><Row k="Still held by">{d.stillHeldBy.length ? <span className="text-warn"><Ids ids={d.stillHeldBy} /></span> : <span className="text-ok">nothing</span>}</Row><Row k="Holds"><Ids ids={d.holds} /></Row><Row k="Route">{d.route.length} way-points</Row>
        </dl>}
      </Section>
    </aside>
  )
}
