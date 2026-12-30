import { BookOpen, Car, Maximize, PanelLeft, PanelRight, Settings2, Stethoscope, Wrench } from 'lucide-react'
import { closeSimulation, exitRepair, startProcedure } from '../../engine/actions'
import { useApp } from '../../stores/app'
import { vehicle } from '../../vehicles/audi/a4-b6'
import { IconButton } from './controls'
import { SettingsPanel } from './SettingsPanel'

export function Header() {
  const { page, mode, leftOpen, rightOpen, settingsOpen, set } = useApp()
  return (
    <header className="relative z-30 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-2">
      <IconButton label="Components and procedures" on={leftOpen} onClick={() => set({ leftOpen: !leftOpen })}><PanelLeft size={18} /></IconButton>
      <div className="flex items-center gap-2 font-semibold"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-6 w-6" /><span className="max-sm:hidden">Repair3D</span></div>
      <div className="h-5 w-px bg-line max-md:hidden" />
      <label className="max-md:hidden"><span className="sr-only">Vehicle</span>
        <select className="field w-auto pr-6" defaultValue={vehicle.id}><option value={vehicle.id}>{vehicle.manufacturer} {vehicle.model} {vehicle.platform}</option></select>
      </label>
      <p className="truncate text-xs text-muted max-xl:hidden">{vehicle.generation} · {vehicle.year} · {vehicle.variant.engine} {vehicle.variant.powerKw} kW ({vehicle.variant.powerHp} hp) · {vehicle.variant.engineCodes.join(' or ')} · {vehicle.variant.steering}</p>
      <div className="ml-auto flex rounded-sm border border-line" role="group" aria-label="Mode">
        <button className={`flex h-8 items-center gap-1.5 px-3 ${page === 'car' && mode === 'explore' ? 'bg-panel-2 text-text' : 'text-muted hover:text-text'}`} aria-pressed={page === 'car' && mode === 'explore'} onClick={() => { set({ page: 'car' }); if (mode === 'repair') exitRepair() }}><Car size={15} /><span className="max-sm:sr-only">Explore</span></button>
        <button className={`flex h-8 items-center gap-1.5 px-3 ${page === 'car' && mode === 'repair' ? 'bg-panel-2 text-text' : 'text-muted hover:text-text'}`} aria-pressed={page === 'car' && mode === 'repair'} onClick={() => { set({ page: 'car' }); if (mode === 'explore') void startProcedure('replace-regulator') }}><Wrench size={15} /><span className="max-sm:sr-only">Repair</span></button>
        <button className={`flex h-8 items-center gap-1.5 px-3 ${page === 'diagnose' ? 'bg-panel-2 text-text' : 'text-muted hover:text-text'}`} aria-pressed={page === 'diagnose'} onClick={() => { if (mode === 'repair') exitRepair(); closeSimulation(false); set({ page: 'diagnose', selected: null }) }}><Stethoscope size={15} /><span className="max-sm:sr-only">Diagnose</span></button>
        <button className={`flex h-8 items-center gap-1.5 px-3 ${page === 'maintenance' ? 'bg-panel-2 text-text' : 'text-muted hover:text-text'}`} aria-pressed={page === 'maintenance'} onClick={() => set({ page: 'maintenance' })}><BookOpen size={15} /><span className="max-sm:sr-only">Service book</span></button>
      </div>
      <IconButton label="Settings" on={settingsOpen} onClick={() => set({ settingsOpen: !settingsOpen })}><Settings2 size={18} /></IconButton>
      <IconButton label="Fullscreen" className="max-sm:hidden" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => undefined) }}><Maximize size={17} /></IconButton>
      <IconButton label="Details panel" className="max-[1099px]:hidden" on={rightOpen} onClick={() => set({ rightOpen: !rightOpen })}><PanelRight size={18} /></IconButton>
      {settingsOpen && <SettingsPanel />}
    </header>
  )
}
