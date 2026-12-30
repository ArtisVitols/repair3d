import { ChevronRight, Eye, EyeOff, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { focus, select, startProcedure, toggleHidden } from '../../engine/actions'
import { useApp } from '../../stores/app'
import { useRepair } from '../../stores/repair'
import type { LayerId } from '../../types'
import { ASSEMBLIES, COMPONENT_MAP, COMPONENTS, leaves, NEW, PROCEDURES } from '../../vehicles/audi/a4-b6'
import { IconButton, Section, Toggle } from '../ui/controls'

const LAYERS: [LayerId | 'tools' | 'labels' | 'arrows', string][] = [['exterior', 'Exterior'], ['interior', 'Interior trim'], ['structure', 'Structure'], ['glass', 'Glass'], ['electrical', 'Electrics'], ['regulator', 'Window regulator'], ['engine', 'Engine'], ['fasteners', 'Fasteners'], ['tools', 'Tools'], ['labels', 'Labels'], ['arrows', 'Movement arrows']]

const GROUPS = [['door', 'Repairs: door and window'], ['lights', 'Repairs: light bulbs']] as const

export function LeftPanel({ drawer }: { drawer: boolean }) {
  const [query, setQuery] = useState('')
  const set = useApp((s) => s.set), layers = useApp((s) => s.layers), procedure = useRepair((s) => s.procedure)
  const hits = useMemo(() => { const q = query.trim().toLowerCase(); return q ? COMPONENTS.filter((c) => `${c.name} ${c.id.replaceAll('_', ' ')}`.toLowerCase().includes(q)) : null }, [query])
  const pick = (id: string) => { select(id); focus(id); if (drawer) set({ leftOpen: false }) }
  return (
    <aside className={`flex w-72 shrink-0 flex-col border-r border-line bg-panel ${drawer ? 'absolute inset-y-0 left-0 z-20 max-w-[85vw] shadow-xl shadow-black/50' : ''}`} aria-label="Components and procedures">
      <div className="flex items-center gap-1 border-b border-line p-2">
        <div className="relative flex-1"><Search size={15} className="absolute left-2 top-2 text-muted" /><input className="field pl-7" type="search" placeholder="Search components" aria-label="Search components" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        {drawer && <IconButton label="Close panel" onClick={() => set({ leftOpen: false })}><X size={16} /></IconButton>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {hits ? (
          <ul className="py-1">{hits.length === 0 && <li className="px-3 py-2 text-muted">No component matches “{query}”.</li>}{hits.map((c) => <li key={c.id}><button className="w-full px-3 py-1 text-left hover:bg-panel-2" onClick={() => pick(c.id)}>{c.name}<span className="block text-xs text-muted">{ASSEMBLIES[c.parent]?.name}</span></button></li>)}</ul>
        ) : (
          <>
            {GROUPS.map(([group, title]) => <Section key={group} title={title}><ul className="-mx-3">{PROCEDURES.filter((p) => p.group === group).map((p) => <li key={p.id}><button data-procedure={p.id} className={`w-full border-l-2 px-3 py-1.5 text-left hover:bg-panel-2 ${procedure === p.id ? 'border-accent bg-panel-2' : 'border-transparent'}`} onClick={() => startProcedure(p.id)}>{p.title}<span className="block text-xs text-muted">{p.kind === 'education' ? 'Demonstration' : p.difficulty} · {p.steps.length} steps</span></button></li>)}</ul></Section>)}
            <Section title="Components"><ul className="-mx-3" role="tree" aria-label="Component hierarchy">{ASSEMBLIES.vehicle.children.map((id) => <Node key={id} id={id} depth={0} pick={pick} />)}</ul></Section>
            <Section title="Visibility">{LAYERS.map(([id, name]) => <Toggle key={id} label={name} on={layers[id]} onChange={(v) => set({ layers: { ...useApp.getState().layers, [id]: v } })} />)}</Section>
          </>
        )}
      </div>
    </aside>
  )
}

function Node({ id, depth, pick }: { id: string; depth: number; pick: (id: string) => void }) {
  const node = ASSEMBLIES[id], selected = useApp((s) => s.selected?.replace(NEW, '') ?? null), hidden = useApp((s) => (node ? leaves(id).every((x) => s.hidden[x]) : !!s.hidden[id]))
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
      {node && open && <ul role="group">{node.children.map((c) => <Node key={c} id={c} depth={depth + 1} pick={pick} />)}</ul>}
    </li>
  )
}
