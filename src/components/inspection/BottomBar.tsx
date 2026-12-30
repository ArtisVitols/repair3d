import { Camera, ChevronUp, DoorOpen, Lightbulb, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { explode, goPreset, inspectSpare, openMechanism, resetVehicle, setChannel, setInspection, setLift, toggle, toggleAllDoors, toggleCargoCover } from '../../engine/actions'
import { ownedChannels } from '../../engine/animation/timeline'
import { invalidate, procedureById } from '../../engine/runtime'
import { useRepair } from '../../stores/repair'
import { useApp, type ExplodeScope, type InspectionMode } from '../../stores/app'
import type { ChannelId } from '../../types'
import { useConfig } from '../../stores/config'
import { CAMERAS, LIFT_HEIGHTS } from '../../vehicles/audi/a4-b6'
import { Slider } from '../ui/controls'

const MODES: [InspectionMode, string][] = [['normal', 'Normal'], ['transparent', 'Transparent'], ['exploded', 'Exploded'], ['isolate', 'Isolate'], ['technical', 'Technical'], ['xray', 'X-ray'], ['section', 'Cross-section']]

function Menu({ label, icon, children }: { label: string; icon: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }; window.addEventListener('pointerdown', f); window.addEventListener('keydown', k, true); return () => { window.removeEventListener('pointerdown', f); window.removeEventListener('keydown', k, true) } }, [open])
  return <div ref={ref} className="relative"><button className={`btn ${open ? 'btn-on' : ''}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}><span className="@max-[430px]:hidden">{icon}</span>{label}<ChevronUp size={13} className="text-muted @max-[430px]:hidden" /></button>{open && <div className="absolute bottom-10 left-0 z-30 max-h-[60dvh] w-60 overflow-y-auto border border-line bg-panel py-1 shadow-lg shadow-black/40 max-sm:bottom-12">{children(() => setOpen(false))}</div>}</div>
}
function Row({ id, name }: { id: ChannelId; name: string }) {
  const on = useApp((s) => (s.targets[id] ?? 0) > 0.5), procedure = procedureById(useRepair((s) => s.procedure)), locked = !!procedure && ownedChannels(procedure).includes(id)
  return <button data-channel={id} role="menuitemcheckbox" aria-checked={on} disabled={locked} className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-panel-2" onClick={() => toggle(id)}><span>{name}</span><span className={`text-xs ${on ? 'text-select' : 'text-muted'}`}>{on ? 'Open' : 'Closed'}</span></button>
}

const LIFTS: [keyof typeof LIFT_HEIGHTS, string][] = [['ground', 'On the ground'], ['inspection', 'Inspection'], ['wheels', 'Wheel removal'], ['under', 'Underbody']]
function SteerSlider() { const v = useApp((s) => s.targets.steer ?? 0.5); return <Slider label="Steering" value={v} format={(x) => (Math.abs(x - 0.5) < 0.01 ? 'straight' : x > 0.5 ? 'left' : 'right')} onChange={(x) => setChannel('steer', x)} /> }

export function BottomBar() {
  const mode = useApp((s) => s.inspection), scope = useApp((s) => s.explodeScope), section = useApp((s) => s.section), set = useApp((s) => s.set), lights = useApp((s) => (s.targets.lights ?? 0) > 0.5), repair = useApp((s) => s.mode === 'repair')
  const amount = useApp((s) => Math.max(s.targets.explode_door ?? 0, s.targets.explode_regulator ?? 0, s.targets.explode_system ?? 0)), sunroof = useConfig((s) => s.config.sunroof), lift = useApp((s) => s.targets.lift ?? 0), sim = useApp((s) => !!s.sim.id), hand = useApp((s) => (s.targets.handbrake ?? 0) > 0.5), system = scope !== 'door' && scope !== 'layers' && scope !== 'regulator'
  const seats = useApp((s) => (s.targets.seat_l ?? 0) > 0.5), cover = useApp((s) => !!s.removedParts.cargo_cover), spare = useApp((s) => (s.targets.cargo_floor ?? 0) > 0.5)
  const item = 'flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-panel-2'
  return (
    <div className="@container shrink-0 border-t border-line bg-panel">
      {mode === 'exploded' && (
        <div className="flex items-center gap-4 border-b border-line px-3 py-1.5 max-sm:flex-wrap max-sm:gap-2" data-testid="explode-bar">
          <div className="flex min-w-0 flex-wrap gap-1" role="group" aria-label="Exploded view scope">{([['door', 'Whole door'], ['layers', 'Layers'], ['regulator', 'Regulator'], ['brake_front', 'Front brake'], ['brake_rear', 'Rear brake'], ['engine', 'Engine'], ['turbo', 'Turbo and intake'], ['steering', 'Steering'], ...(sunroof ? [['sunroof', 'Sunroof']] : [])] as [ExplodeScope, string][]).map(([v, l]) => <button key={v} className={`btn h-7 ${scope === v ? 'btn-on' : ''}`} aria-pressed={scope === v} onClick={() => explode(v, amount || 1)}>{l}</button>)}</div>
          <div className="max-w-md min-w-40 flex-1 max-sm:order-last max-sm:basis-full"><Slider label="Explosion distance" hideLabel value={amount} onChange={(v) => { setChannel(system ? 'explode_system' : scope === 'regulator' ? 'explode_regulator' : 'explode_door', v) }} /></div>
          <button className="btn h-7 shrink-0" onClick={() => setInspection('normal')}>Reassemble</button>
        </div>
      )}
      {mode === 'section' && (
        <div className="flex items-center gap-4 border-b border-line px-3 py-1.5 max-sm:flex-wrap max-sm:gap-2" data-testid="section-bar">
          <div className="flex gap-1" role="group" aria-label="Section plane">{([['z', 'Lengthwise'], ['x', 'Crosswise'], ['y', 'Horizontal']] as const).map(([v, l]) => <button key={v} className={`btn h-7 ${section.axis === v ? 'btn-on' : ''}`} aria-pressed={section.axis === v} onClick={() => set({ section: { ...section, axis: v } })}>{l}</button>)}</div>
          <div className="max-w-md flex-1 max-sm:order-last max-sm:basis-full"><Slider label="Section position" hideLabel value={section.position} onChange={(v) => { set({ section: { ...section, position: v } }); invalidate() }} /></div>
          <button className="btn h-7" onClick={() => set({ section: { ...section, flip: !section.flip } })}>Flip side</button>
        </div>
      )}
      <div className="flex min-h-12 flex-wrap items-center gap-2 px-2 py-1.5 @max-[430px]:gap-1.5">
        <Menu label="Views" icon={<Camera size={15} />}>{(close) => CAMERAS.map((c) => <button key={c.id} data-camera={c.id} className={item} onClick={() => { goPreset(c.id); close() }}>{c.name}</button>)}</Menu>
        <Menu label="Vehicle" icon={<DoorOpen size={15} />}>{() => <>
          <Row id="door_fl" name="Front left door" /><Row id="door_fr" name="Front right door" /><Row id="door_rl" name="Rear left door" /><Row id="door_rr" name="Rear right door" />
          <button data-action="all-doors" className={item} onClick={toggleAllDoors}>All doors</button>
          <div className="my-1 border-t border-line" /><Row id="hood" name="Bonnet" /><Row id="tailgate" name="Tailgate" /><Row id="window_fl" name="Driver’s window" />
          <div className="my-1 border-t border-line" />
          <button data-action="seats" className={item} onClick={() => { setChannel('seat_l', seats ? 0 : 1); setChannel('seat_r', seats ? 0 : 1) }}>{seats ? 'Raise rear seats' : 'Fold rear seats'}</button>
          <Row id="cargo_cover" name="Luggage blind" />
          <button data-action="cover" className={item} disabled={repair} onClick={toggleCargoCover}>{cover ? 'Install luggage cover' : 'Remove luggage cover'}</button>
          <Row id="cargo_floor" name="Load floor" />
          <button data-action="spare" className={item} onClick={inspectSpare}>{spare ? 'Cover spare wheel' : 'Inspect spare wheel'}</button>
          <div className="my-1 border-t border-line" />
          <button data-action="handbrake" className={item} disabled={repair || sim} onClick={() => toggle('handbrake')}><span>Handbrake</span><span className={`text-xs ${hand ? 'text-select' : 'text-muted'}`}>{hand ? 'Applied' : 'Released'}</span></button>
          {!repair && !sim && <div className="px-3 py-1"><SteerSlider /></div>}
          <div className="my-1 border-t border-line" /><p className="px-3 py-1 text-xs text-muted">Working height</p>
          {LIFTS.map(([k, n]) => <button key={k} data-lift={k} role="menuitemradio" aria-checked={Math.abs(lift - LIFT_HEIGHTS[k]) < 0.01} disabled={repair || sim} className={item} onClick={() => void setLift(k)}><span>{n}</span>{Math.abs(lift - LIFT_HEIGHTS[k]) < 0.01 && <span className="text-xs text-select">Now</span>}</button>)}
          {!repair && <><div className="my-1 border-t border-line" /><button data-action="mechanism" className={item} onClick={() => openMechanism(true)}>Window regulator mechanism</button></>}
        </>}</Menu>
        <button className={`btn ${lights ? 'btn-on' : ''}`} aria-pressed={lights} onClick={() => toggle('lights')}><Lightbulb size={15} /><span className="max-md:sr-only">Headlights</span></button>
        <button className="btn" onClick={resetVehicle}><RotateCcw size={15} /><span className="max-md:sr-only">Reset</span></button>
        <div className="ml-auto flex overflow-x-auto @max-[930px]:hidden" role="group" aria-label="Inspection mode">{MODES.map(([v, l]) => <button key={v} data-mode={v} aria-pressed={mode === v} onClick={() => setInspection(v)} className={`h-8 border-y border-r border-line px-2.5 first:border-l ${mode === v ? 'bg-accent/20 text-text' : 'text-muted hover:text-text'}`}>{l}</button>)}</div>
        <label className="ml-auto @min-[930px]:hidden"><span className="sr-only">Inspection mode</span><select className="field w-auto max-sm:h-10 @max-[430px]:w-28" value={mode} onChange={(e) => setInspection(e.target.value as InspectionMode)}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
    </div>
  )
}
