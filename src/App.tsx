import { lazy, Suspense, useEffect } from 'react'
import { useApp } from './stores/app'
import { useShortcuts } from './hooks/useShortcuts'
import { Header } from './components/ui/Header'
import { LeftPanel } from './components/vehicle/LeftPanel'
import { InfoPanel } from './components/vehicle/InfoPanel'
import { RepairPanel } from './components/repair/RepairPanel'
import { BottomBar } from './components/inspection/BottomBar'
import { MechanismPanel } from './components/inspection/MechanismPanel'
import { Viewport } from './components/viewport/Viewport'
import { DiagnosePage } from './components/diagnose/DiagnosePage'
import { SimulationPanel } from './components/inspection/SimulationPanel'
import { MaintenancePage } from './components/maintenance/MaintenancePage'
import { applyEquipment, openSimulation, startProcedure } from './engine/actions'
import { useIsWide } from './hooks/useIsWide'
import { isDebug } from './dev/store'

const DEBUG = isDebug(), MechanicalDebug = lazy(() => import('./dev/MechanicalDebug'))

export function App() {
  const mode = useApp((s) => s.mode), left = useApp((s) => s.leftOpen), right = useApp((s) => s.rightOpen), selected = useApp((s) => s.selected), mechanism = useApp((s) => s.mechanism.open)
  const page = useApp((s) => s.page), sim = useApp((s) => !!s.sim.id), wide = useIsWide()
  useShortcuts()
  useEffect(() => { void applyEquipment() }, [])
  useEffect(() => { // deep links: #procedure-id/step and #demo/id/scenario
    const [id, step, extra] = location.hash.slice(1).split('/')
    if (!id || id === 'mechanical-debug') return
    const stop = useApp.subscribe((s) => { if (s.loaded.engine) { stop(); if (id === 'demo') void openSimulation(step, extra); else void startProcedure(id, Math.max(0, Number(step || 1) - 1)) } })
    return stop
  }, [])
  const repairing = mode === 'repair'
  const diagnosing = page === 'diagnose', showInfo = wide ? right && !((repairing || sim || diagnosing) && !selected) : !!selected && !repairing && !sim && !diagnosing
  return (
    <div className="flex h-dvh flex-col">
      <Header />
      <div className="relative flex min-h-0 flex-1">
        {left && <LeftPanel drawer={!wide} />}
        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1"><Viewport />{mechanism && <MechanismPanel />}</div>
          {!wide && repairing && <RepairPanel compact />}
          {!wide && sim && <SimulationPanel compact />}
          {!wide && diagnosing && !sim && <DiagnosePage compact />}
          <BottomBar />
        </main>
        {DEBUG && <Suspense fallback={null}><MechanicalDebug /></Suspense>}
        {!DEBUG && wide && repairing && !selected && right && <RepairPanel />}
        {wide && sim && !selected && right && <SimulationPanel />}
        {wide && diagnosing && !sim && !selected && <DiagnosePage />}
        {!DEBUG && showInfo && <InfoPanel drawer={!wide} />}
        {page === 'maintenance' && <MaintenancePage />}
      </div>
    </div>
  )
}
