import { useEffect } from 'react'
import { useApp } from './stores/app'
import { useShortcuts } from './hooks/useShortcuts'
import { Header } from './components/ui/Header'
import { LeftPanel } from './components/vehicle/LeftPanel'
import { InfoPanel } from './components/vehicle/InfoPanel'
import { RepairPanel } from './components/repair/RepairPanel'
import { BottomBar } from './components/inspection/BottomBar'
import { MechanismPanel } from './components/inspection/MechanismPanel'
import { Viewport } from './components/viewport/Viewport'
import { startProcedure } from './engine/actions'
import { useIsWide } from './hooks/useIsWide'

export function App() {
  const mode = useApp((s) => s.mode), left = useApp((s) => s.leftOpen), right = useApp((s) => s.rightOpen), selected = useApp((s) => s.selected), mechanism = useApp((s) => s.mechanism.open)
  const wide = useIsWide()
  useShortcuts()
  useEffect(() => { // deep link: #procedure-id/step
    const [id, step] = location.hash.slice(1).split('/')
    if (!id) return
    const stop = useApp.subscribe((s) => { if (s.loaded.engine) { stop(); startProcedure(id, Math.max(0, Number(step || 1) - 1)) } })
    return stop
  }, [])
  const repairing = mode === 'repair'
  const showInfo = wide ? right && !(repairing && !selected) : !!selected && !repairing
  return (
    <div className="flex h-dvh flex-col">
      <Header />
      <div className="relative flex min-h-0 flex-1">
        {left && <LeftPanel drawer={!wide} />}
        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1"><Viewport />{mechanism && <MechanismPanel />}</div>
          {!wide && repairing && <RepairPanel compact />}
          <BottomBar />
        </main>
        {wide && repairing && !selected && right && <RepairPanel />}
        {showInfo && <InfoPanel drawer={!wide} />}
      </div>
    </div>
  )
}
