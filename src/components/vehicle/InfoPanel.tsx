import { Boxes, Crosshair, Eye, EyeOff, Focus, Play, X } from 'lucide-react'
import { explode, focus, isolate, openMechanism, select, setCondition, setOpacity, startProcedure, toggle, toggleHidden } from '../../engine/actions'
import { useApp } from '../../stores/app'
import type { Condition } from '../../types'
import { byComponent, statesOf } from '../../engine/assembly/visibility'
import { ASSEMBLIES, componentOf, leaves, NEW, PROCEDURES, SYSTEM_EXPLODE, vehicle } from '../../vehicles/audi/a4-b6'
import { IconButton, Section, Slider, SpecList, Status } from '../ui/controls'

export function InfoPanel({ drawer }: { drawer: boolean }) {
  const selected = useApp((s) => s.selected)
  return (
    <aside className={drawer ? 'absolute inset-x-0 bottom-0 z-20 max-h-[55%] overflow-y-auto border-t border-line bg-panel shadow-xl shadow-black/50' : 'w-80 shrink-0 overflow-y-auto border-l border-line bg-panel'} aria-label="Details">
      {selected ? <PartInfo id={selected} /> : <VehicleInfo />}
    </aside>
  )
}

function VehicleInfo() {
  return (
    <>
      <Section title={`${vehicle.manufacturer} ${vehicle.model} ${vehicle.platform}`}>
        <p className="text-muted">Select a part in the model or in the list to see its function and the procedures that involve it.</p>
      </Section>
      <Section title="Window regulator"><p className="mb-3 text-muted">See how motor, drum, cable and carriers move the driver’s window.</p><button className="btn w-full" onClick={() => openMechanism(true)}><Play size={15} />Show mechanism</button></Section>
      <Section title="Exterior data" action={<Status v="REFERENCE_BASED" />}><SpecList plain specs={vehicle.dimensions} /></Section>
      <Section title="Accuracy"><p className="text-muted">The model is reconstructed from a dimensioned drawing and photographs. Door parts follow the layout in the workshop manual, but their sizes are estimated.</p></Section>
    </>
  )
}

const CONDITION: Record<Condition, string> = { NEW: 'New', NORMAL: 'In use', WORN: 'Worn', DAMAGED: 'Damaged', FAILED: 'Failed' }
function PartInfo({ id }: { id: string }) {
  const hidden = useApp((s) => s.hidden), isolated = useApp((s) => s.isolated), opacity = useApp((s) => s.opacity), inRepair = useApp((s) => s.mode === 'repair')
  const base = id.replace(NEW, ''), c = componentOf(id), node = ASSEMBLIES[id]
  const ids = node ? leaves(id) : [base], name = (c?.name ?? node?.name ?? id) + (id.endsWith(NEW) ? ' (replacement)' : '')
  const off = ids.every((i) => hidden[i]), iso = !!isolated && ids.every((i) => isolated.includes(i)) && isolated.length === ids.length
  const related = PROCEDURES.filter((p) => !(p.variantOf && ids.length > 12) && p.steps.some((s) => s.parts.some((x) => ids.includes(x))))
  const scope = (Object.keys(SYSTEM_EXPLODE) as (keyof typeof SYSTEM_EXPLODE)[]).find((k) => SYSTEM_EXPLODE[k]!.some((a) => a === id || a === c?.parent || a === c?.parent?.replace(/r$/, 'l')))
  const door = ids.some((i) => i.startsWith('door_fl')), regulator = ids.some((i) => componentOf(i)?.parent === 'door_fl_regulator')
  const alpha = opacity[ids[0]] ?? 1, wear = useApp((s) => s.conditions[base] ?? 'NEW'), states = node || !byComponent.has(base) ? [] : statesOf(base)
  return (
    <div data-testid="part-info">
      <div className="section flex items-start justify-between gap-2"><div><h2 className="text-[15px] font-semibold leading-5">{name}</h2><p className="text-xs text-muted">{c ? ASSEMBLIES[c.parent]?.name : `${ids.length} parts`}</p></div><IconButton label="Clear selection" onClick={() => select(null)}><X size={16} /></IconButton></div>
      <div className="section">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" onClick={() => focus(id)}><Crosshair size={15} />Focus</button>
          <button className={`btn ${iso ? 'btn-on' : ''}`} aria-pressed={iso} onClick={() => isolate(iso ? null : id)}><Focus size={15} />Isolate</button>
          <button className={`btn ${off ? 'btn-on' : ''}`} aria-pressed={off} onClick={() => toggleHidden(id)}>{off ? <Eye size={15} /> : <EyeOff size={15} />}{off ? 'Show' : 'Hide'}</button>
          {door ? <button className="btn" onClick={() => explode(regulator ? 'regulator' : 'door', 1)}><Boxes size={15} />Explode</button> : scope ? <button className="btn" onClick={() => explode(scope, 1)}><Boxes size={15} />Explode</button> : c?.action ? <button className="btn" onClick={() => toggle(c.action!)}><Play size={15} />Operate</button> : <span />}
        </div>
        <div className="mt-3"><Slider label="Opacity" value={alpha} min={0.1} max={1} step={0.05} onChange={(v) => ids.forEach((i) => setOpacity(i, v))} /></div>
        {c?.action && door && !inRepair && <button className="btn mt-1 w-full" onClick={() => toggle(c.action!)}><Play size={15} />{c.action === 'window_fl' ? 'Raise or lower window' : 'Operate'}</button>}
        {regulator && !inRepair && <button className="btn mt-2 w-full" onClick={() => openMechanism(true)}><Play size={15} />Show mechanism</button>}
      </div>
      {(c?.description || node?.description) && <Section title="Function" action={c && <Status v={c.verification} />}><p className="text-muted">{c?.description ?? node?.description}</p></Section>}
      {states.length > 0 && !inRepair && <Section title="Condition"><div className="flex flex-wrap gap-1.5" role="group" aria-label="Condition">{(['NEW', ...states] as Condition[]).map((k) => <button key={k} data-condition={k} className={`btn h-7 text-xs ${wear === k ? 'btn-on' : ''}`} aria-pressed={wear === k} onClick={() => setCondition(base, k === 'NEW' ? null : k)}>{CONDITION[k]}</button>)}</div><p className="mt-2 text-xs text-muted">Example of how this part looks when it is worn or damaged.</p></Section>}
      {!!c?.specs?.length && <Section title="Specifications"><SpecList specs={c.specs} /></Section>}
      <Section title="Part numbers">
        {c?.parts?.length ? <ul className="space-y-2">{c.parts.map((p) => <li key={p.number}><div className="flex justify-between gap-2"><span className="font-medium tabular-nums">{p.brand} {p.number}</span><Status v={p.verification} /></div><p className="text-xs text-muted">{p.note}</p></li>)}</ul> : <p className="text-muted">No verified part number. Look it up by VIN.</p>}
      </Section>
      {related.length > 0 && !inRepair && <Section title="Procedures"><ul className="-mx-1 space-y-0.5">{related.map((p) => <li key={p.id}><button className="w-full rounded-sm px-1 py-1 text-left text-accent hover:bg-panel-2" onClick={() => startProcedure(p.id)}>{p.title}</button></li>)}</ul></Section>}
    </div>
  )
}
