import { ChevronRight, Eye, EyeOff, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { focus, openSimulation, select, startProcedure, toggleHidden } from '../../engine/actions'
import { useApp } from '../../stores/app'
import { useRepair } from '../../stores/repair'
import { useConfig } from '../../stores/config'
import type { LayerId } from '../../types'
import { ASSEMBLIES, COMPONENT_MAP, COMPONENTS, fitsCar, fitsHeadlight, leaves, NEW, PROCEDURES, SIMULATIONS, SYMPTOMS, SYSTEMS, systemOf, type VehicleConfig } from '../../vehicles/audi/a4-b6'
import { IconButton, Section, Toggle } from '../ui/controls'
import { HeadlightType } from '../ui/HeadlightType'

const LAYERS: [LayerId | 'tools' | 'labels' | 'arrows', string][] = [['exterior', 'Exterior'], ['interior', 'Interior trim'], ['structure', 'Structure'], ['glass', 'Glass'], ['electrical', 'Electrics'], ['regulator', 'Window regulator'], ['engine', 'Engine'], ['brakes', 'Brakes'], ['chassis', 'Suspension and underbody'], ['sunroof', 'Sunroof'], ['workshop', 'Lift'], ['fasteners', 'Fasteners'], ['tools', 'Tools'], ['labels', 'Labels'], ['arrows', 'Movement arrows']]

type Hit = { key: string; title: string; note: string; run: () => void }
/** Searches repairs, demonstrations, symptoms and parts, including part numbers. */
function useHits(query: string, pick: (id: string) => void, config: VehicleConfig, after: () => void) {
  return useMemo(() => {
    const q = query.trim().toLowerCase(), words = q.split(/\s+/), match = (s: string) => words.every((w) => s.toLowerCase().includes(w))
    if (!q) return null
    const name = (id: string) => SYSTEMS.find((s) => s.id === id)?.name ?? ''
    const repairs: Hit[] = PROCEDURES.filter((p) => !p.variantOf && fitsCar(p, config) && match(`${p.title} ${p.summary} ${name(systemOf(p))} ${(p.symptoms ?? []).join(' ')} ${p.replacementParts.map((x) => `${x.brand} ${x.number}`).join(' ')}`)).map((p) => ({ key: `p-${p.id}`, title: p.title, note: `Repair · ${name(systemOf(p))}`, run: () => { void startProcedure(p.id); after() } }))
    const demos: Hit[] = SIMULATIONS.filter((s) => fitsCar(s, config) && match(`${s.title} ${s.summary}`)).map((s) => ({ key: `s-${s.id}`, title: s.title, note: 'Demonstration', run: () => { void openSimulation(s.id); after() } }))
    const symptoms: Hit[] = SYMPTOMS.filter((s) => match(`${s.title} ${s.causes.map((c) => c.text).join(' ')}`)).flatMap((s) => s.procedures.slice(0, 2).map((id) => PROCEDURES.find((p) => p.id === id)).flatMap((p) => (p && fitsCar(p, config) ? [{ key: `y-${s.id}-${p.id}`, title: p.title, note: `For “${s.title}”`, run: () => { void startProcedure(p.id); after() } }] : [])))
    const parts: Hit[] = COMPONENTS.filter((c) => !c.detail && fitsHeadlight(c.id, config.headlight) && match(`${c.name} ${c.id.replaceAll('_', ' ')} ${(c.parts ?? []).map((x) => `${x.brand} ${x.number}`).join(' ')}`)).map((c) => ({ key: c.id, title: c.name, note: ASSEMBLIES[c.parent]?.name ?? '', run: () => pick(c.id) }))
    return [...repairs, ...demos, ...symptoms.filter((s) => !repairs.some((r) => r.title === s.title)), ...parts].slice(0, 120)
  }, [query, pick, config, after])
}

export function LeftPanel({ drawer }: { drawer: boolean }) {
  const [query, setQuery] = useState('')
  const set = useApp((s) => s.set), layers = useApp((s) => s.layers), procedure = useRepair((s) => s.procedure)
  const config = useConfig((s) => s.config), after = useCallback(() => { if (drawer) set({ leftOpen: false }) }, [drawer, set])
  const pick = useCallback((id: string) => { select(id); void focus(id); after() }, [after])
  const hits = useHits(query, pick, config, after)
  return (
    <aside className={`flex w-72 shrink-0 flex-col border-r border-line bg-panel ${drawer ? 'absolute inset-y-0 left-0 z-20 max-w-[85vw] shadow-xl shadow-black/50' : ''}`} aria-label="Components and procedures">
      <div className="flex items-center gap-1 border-b border-line p-2">
        <div className="relative flex-1"><Search size={15} className="absolute left-2 top-2 text-muted" /><input className="field pl-7" type="search" placeholder="Search repairs, parts, symptoms" aria-label="Search components, repairs and symptoms" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        {drawer && <IconButton label="Close panel" onClick={() => set({ leftOpen: false })}><X size={16} /></IconButton>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {hits ? (
          <ul className="py-1">{hits.length === 0 && <li className="px-3 py-2 text-muted">Nothing matches “{query}”.</li>}{hits.map((h) => <li key={h.key}><button className="w-full px-3 py-1 text-left hover:bg-panel-2" onClick={h.run}>{h.title}<span className="block text-xs text-muted">{h.note}</span></button></li>)}</ul>
        ) : (
          <>
            <Section title="Repairs"><div className="-mx-3">{SYSTEMS.map((s) => <Category key={s.id} id={s.id} name={s.name} current={procedure} config={config} after={after} />)}</div></Section>
            <Section title="Components"><ul className="-mx-3" role="tree" aria-label="Component hierarchy">{ASSEMBLIES.vehicle.children.map((id) => <Node key={id} id={id} depth={0} pick={pick} />)}</ul></Section>
            <Section title="Visibility">{LAYERS.map(([id, name]) => <Toggle key={id} label={name} on={layers[id]} onChange={(v) => set({ layers: { ...useApp.getState().layers, [id]: v } })} />)}</Section>
          </>
        )}
      </div>
    </aside>
  )
}

/** One heading of the repair library with its demonstrations and repairs. */
function Category({ id, name, current, config, after }: { id: string; name: string; current: string | null; config: VehicleConfig; after: () => void }) {
  const list = PROCEDURES.filter((p) => systemOf(p) === id && !p.variantOf && fitsCar(p, config)), demos = SIMULATIONS.filter((s) => s.system === id && fitsCar(s, config)), sim = useApp((s) => s.sim.id), finished = useRepair((s) => s.finished), done = useRepair((s) => s.done)
  const active = PROCEDURES.find((p) => p.id === current), holds = (active && systemOf(active) === id) || demos.some((d) => d.id === sim)
  const [open, setOpen] = useState(id === 'doors')
  useEffect(() => { if (holds) setOpen(true) }, [holds])
  if (!list.length && !demos.length) return null
  const row = (on: boolean) => `w-full border-l-2 py-1.5 pl-7 pr-3 text-left hover:bg-panel-2 ${on ? 'border-accent bg-panel-2' : 'border-transparent'}`
  return (
    <div>
      <button data-category={id} aria-expanded={open} className="flex w-full items-center gap-1.5 px-3 py-1.5 text-left hover:bg-panel-2" onClick={() => setOpen(!open)}><ChevronRight size={14} className={`text-muted transition-transform ${open ? 'rotate-90' : ''}`} /><span className="flex-1">{name}</span><span className="text-xs tabular-nums text-muted">{list.length + demos.length}</span></button>
      {open && id === 'lights' && <div className="px-3 pb-2 pl-7"><HeadlightType note={false} /></div>}
      {open && <ul>
        {demos.map((d) => <li key={d.id}><button data-simulation={d.id} className={row(sim === d.id)} onClick={() => { void openSimulation(d.id); after() }}>{d.title}<span className="block text-xs text-muted">Demonstration</span></button></li>)}
        {list.map((p) => { const n = p.steps.filter((s) => done[p.id]?.[s.id]).length; return <li key={p.id}><button data-procedure={p.id} className={row(current === p.id || active?.variantOf === p.id)} onClick={() => { void startProcedure(p.id); after() }}>{p.title}<span className="block text-xs text-muted">{p.kind === 'education' ? 'Overview' : p.difficulty} · {p.steps.length} steps{finished[p.id] ? ' · finished' : n ? ` · ${n} done` : ''}</span></button></li> })}
      </ul>}
    </div>
  )
}

function Node({ id, depth, pick }: { id: string; depth: number; pick: (id: string) => void }) {
  const type = useConfig((s) => s.config.headlight), node = ASSEMBLIES[id], selected = useApp((s) => s.selected?.replace(NEW, '') ?? null), hidden = useApp((s) => (node ? leaves(id).every((x) => s.hidden[x]) : !!s.hidden[id]))
  const contains = useMemo(() => !!node && !!selected && leaves(id).includes(selected), [node, id, selected])
  const [open, setOpen] = useState(id === 'door_fl')
  useEffect(() => { if (contains) setOpen(true) }, [contains])
  const active = selected === id, name = node?.name ?? COMPONENT_MAP[id]?.name ?? id
  return (
    <li role="treeitem" aria-expanded={node ? open : undefined} aria-selected={active}>
      <div className={`group flex items-center border-l-2 pr-2 hover:bg-panel-2 ${active ? 'border-select bg-panel-2' : 'border-transparent'}`} style={{ paddingLeft: 6 + depth * 12 }}>
        {node ? <button className="grid h-7 w-5 place-items-center text-muted" aria-label={open ? `Collapse ${name}` : `Expand ${name}`} onClick={() => setOpen(!open)}><ChevronRight size={14} className={`transition-transform ${open ? 'rotate-90' : ''}`} /></button> : <span className="w-5" />}
        <button className={`min-w-0 flex-1 truncate py-1 text-left ${hidden ? 'text-muted line-through' : ''}`} onClick={() => pick(id)} title={name}>{name}</button>
        <button className={`grid h-6 w-6 place-items-center text-muted hover:text-text ${hidden ? '' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100'}`} aria-label={hidden ? `Show ${name}` : `Hide ${name}`} onClick={() => toggleHidden(id)}>{hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
      </div>
      {node && open && <ul role="group">{node.children.filter((c) => fitsHeadlight(c, type)).map((c) => <Node key={c} id={c} depth={depth + 1} pick={pick} />)}</ul>}
    </li>
  )
}
