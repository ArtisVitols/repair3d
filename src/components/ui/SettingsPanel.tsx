import { X } from 'lucide-react'
import { PAINTS } from '../../engine/materials/library'
import type { LightingId } from '../../engine/materials/environment'
import { useApp, type Quality } from '../../stores/app'
import { IconButton, Toggle } from './controls'

const LIGHT: [LightingId, string][] = [['studio', 'Studio'], ['workshop', 'Bright workshop'], ['inspection', 'Dark inspection']]
const QUALITY: [Quality, string][] = [['auto', 'Automatic'], ['high', 'High'], ['low', 'Low']]
export function SettingsPanel() {
  const { lighting, lamp, paint, quality, stats, set } = useApp()
  return (
    <div className="absolute right-2 top-12 z-40 w-72 border border-line bg-panel p-3 shadow-lg shadow-black/40" role="dialog" aria-label="Settings">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-medium">Settings</h2><IconButton label="Close settings" onClick={() => set({ settingsOpen: false })}><X size={16} /></IconButton></div>
      <div className="space-y-3">
        <label className="block"><span className="mb-1 block text-muted">Lighting</span><select className="field" value={lighting} onChange={(e) => set({ lighting: e.target.value as LightingId })}>{LIGHT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <Toggle label="Inspection lamp" on={lamp} onChange={(v) => set({ lamp: v })} />
        <div><span className="mb-1 block text-muted">Paint</span><div className="flex gap-2">{PAINTS.map((p) => <button key={p.id} aria-label={p.name} title={`${p.name} (${p.code})`} aria-pressed={paint === p.id} onClick={() => set({ paint: p.id })} className={`h-7 w-7 rounded-full border-2 ${paint === p.id ? 'border-select' : 'border-line'}`} style={{ background: `rgb(${p.face.map((v) => Math.round(255 * Math.min(1, v * 1.15) ** (1 / 2.2))).join()})` }} />)}</div></div>
        <label className="block"><span className="mb-1 block text-muted">Quality</span><select className="field" value={quality} onChange={(e) => set({ quality: e.target.value as Quality })}>{QUALITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <Toggle label="Performance figures" on={stats} onChange={(v) => set({ stats: v })} />
      </div>
    </div>
  )
}
