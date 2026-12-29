import { useEffect } from 'react'
import { exitRepair, goPreset, nextStep, prevStep, resetVehicle, select, togglePlay } from '../engine/actions'
import { rotateBy, zoomBy } from '../engine/camera/controller'
import { useApp } from '../stores/app'

export function useShortcuts() {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return
      const repair = useApp.getState().mode === 'repair'
      const run = (fn: () => void) => { e.preventDefault(); fn() }
      if (e.key === 'Escape') run(() => (useApp.getState().selected ? select(null) : repair ? exitRepair() : undefined))
      else if (e.key === ' ' && repair && !t.closest('button')) run(togglePlay)
      else if (e.key === 'ArrowRight') run(() => (repair ? nextStep() : rotateBy(0.25, 0)))
      else if (e.key === 'ArrowLeft') run(() => (repair ? prevStep() : rotateBy(-0.25, 0)))
      else if (e.key === 'ArrowUp') run(() => rotateBy(0, -0.15))
      else if (e.key === 'ArrowDown') run(() => rotateBy(0, 0.15))
      else if (e.key === '+' || e.key === '=') run(() => zoomBy(0.8))
      else if (e.key === '-') run(() => zoomBy(1.25))
      else if (e.key === 'r' && !repair) run(resetVehicle)
      else if (/^[1-7]$/.test(e.key) && !repair) run(() => goPreset(['front34', 'front', 'left', 'rear', 'right', 'top', 'interior'][Number(e.key) - 1]))
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])
}
