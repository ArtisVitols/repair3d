import { useId } from 'react'
import { applyEquipment } from '../../engine/actions'
import { useConfig } from '../../stores/config'
import { HEADLIGHT_NAME, HEADLIGHT_NOTE, HEADLIGHT_TYPES } from '../../vehicles/audi/a4-b6'

/** Chooses the headlight build of the car. Both sides change together, and the job list follows. */
export function HeadlightType({ note = true }: { note?: boolean }) {
  const type = useConfig((s) => s.config.headlight), label = useId()
  return (
    <div>
      <span id={label} className="mb-1 block text-muted">Headlight type</span>
      <div className="flex gap-1" role="group" aria-labelledby={label}>{HEADLIGHT_TYPES.map((t) => <button key={t} data-headlight={t} aria-pressed={type === t} className={`btn h-7 flex-1 px-1 text-xs ${type === t ? 'btn-on' : ''}`} onClick={() => void applyEquipment({ headlight: t })}>{HEADLIGHT_NAME[t]}</button>)}</div>
      {note && <p className="mt-1 text-xs text-muted">{HEADLIGHT_NOTE[type]}</p>}
    </div>
  )
}
