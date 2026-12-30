import { useEffect, useState } from 'react'
import { frame } from '../../engine/runtime'
import { useRepair } from '../../stores/repair'
import type { RepairStep } from '../../types'

/** Virtual torque wrench. Appears only where the target value is verified. */
export function TorqueDial({ step }: { step: RepairStep }) {
  const action = step.actions.find((a) => a.torque), playing = useRepair((s) => s.playing), time = useRepair((s) => s.time), [now, setNow] = useState(0)
  useEffect(() => {
    if (!action?.torque) return
    // resistance rises over the last part of each bolt's travel
    const read = () => { const t = frame.state?.tool, left = t && action.targets.includes(t.target) ? frame.state!.removed[t.target] ?? 0 : null; setNow(left === null ? (useRepair.getState().time >= action.at + action.duration ? action.torque! : 0) : Math.round(action.torque! * Math.min(1, Math.max(0, 1 - left / 0.12)))) }
    read()
    if (!playing) return
    const i = setInterval(read, 60); return () => clearInterval(i)
  }, [action, playing, time])
  if (!action?.torque) return null
  const share = now / action.torque, a = (-120 + 240 * share) * (Math.PI / 180), p = (r: number, x: number) => `${(50 + Math.sin(x) * r).toFixed(1)} ${(50 - Math.cos(x) * r).toFixed(1)}`, at = (x: number) => ((-120 + 240 * x) * Math.PI) / 180
  return (
    <div className="flex items-center gap-3" data-testid="torque" role="meter" aria-label="Torque wrench" aria-valuemin={0} aria-valuemax={action.torque} aria-valuenow={now}>
      <svg viewBox="0 0 100 84" className="h-20 w-24"><path d={`M ${p(42, at(0))} A 42 42 0 1 1 ${p(42, at(1))}`} fill="none" stroke="var(--color-panel-2)" strokeWidth="7" />{share > 0.01 && <path d={`M ${p(42, at(0))} A 42 42 0 ${share > 0.75 ? 1 : 0} 1 ${p(42, a)}`} fill="none" stroke={share >= 1 ? 'var(--color-ok)' : 'var(--color-accent)'} strokeWidth="7" />}<path d={`M 50 50 L ${p(34, a)}`} stroke="var(--color-text)" strokeWidth="2" /><circle cx="50" cy="50" r="3" fill="var(--color-text)" /></svg>
      <p><span className="text-lg font-semibold tabular-nums">{now}</span><span className="text-muted"> of {action.torque} Nm</span><span className="block text-xs text-muted">{share >= 1 ? 'Click. Stop turning.' : 'Tighten evenly until it clicks.'}</span></p>
    </div>
  )
}
