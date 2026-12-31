import { X } from 'lucide-react'
import { PAINTS } from '../../engine/materials/library'
import type { LightingId } from '../../engine/materials/environment'
import { useApp, type Quality } from '../../stores/app'
import { applyEquipment } from '../../engine/actions'
import { useConfig } from '../../stores/config'
import { FRONT_BRAKES, GEARBOXES, modelDifferences, REAR_BRAKES, type VehicleConfig } from '../../vehicles/audi/a4-b6'
import { IconButton, Toggle } from './controls'
import { HeadlightType } from './HeadlightType'

const LIGHT: [LightingId, string][] = [['studio', 'Studio'], ['workshop', 'Bright workshop'], ['inspection', 'Dark inspection']]
const QUALITY: [Quality, string][] = [['auto', 'Automatic'], ['high', 'High'], ['low', 'Low']]
export function SettingsPanel() {
  const config = useConfig((s) => s.config), set2 = (p: Partial<VehicleConfig>) => void applyEquipment(p)
  const pick = <K extends keyof VehicleConfig>(k: K, label: string, options: [VehicleConfig[K] & string, string][]) => <label className="block"><span className="mb-1 block text-muted">{label}</span><select className="field" value={config[k] as string} onChange={(e) => set2({ [k]: e.target.value } as Partial<VehicleConfig>)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  const { lighting, lamp, paint, quality, stats, set } = useApp()
  return (
    <div className="absolute right-2 top-12 z-40 max-h-[calc(100dvh-4rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto border border-line bg-panel p-3 shadow-lg shadow-black/40" role="dialog" aria-label="Settings">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-medium">Settings</h2><IconButton label="Close settings" onClick={() => set({ settingsOpen: false })}><X size={16} /></IconButton></div>
      <div className="space-y-3">
        <label className="block"><span className="mb-1 block text-muted">Lighting</span><select className="field" value={lighting} onChange={(e) => set({ lighting: e.target.value as LightingId })}>{LIGHT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <Toggle label="Inspection lamp" on={lamp} onChange={(v) => set({ lamp: v })} />
        <div><span className="mb-1 block text-muted">Paint</span><div className="flex gap-2">{PAINTS.map((p) => <button key={p.id} aria-label={p.name} title={`${p.name} (${p.code})`} aria-pressed={paint === p.id} onClick={() => set({ paint: p.id })} className={`h-7 w-7 rounded-full border-2 ${paint === p.id ? 'border-select' : 'border-line'}`} style={{ background: `rgb(${p.face.map((v) => Math.round(255 * Math.min(1, v * 1.15) ** (1 / 2.2))).join()})` }} />)}</div></div>
        <label className="block"><span className="mb-1 block text-muted">Quality</span><select className="field" value={quality} onChange={(e) => set({ quality: e.target.value as Quality })}>{QUALITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <Toggle label="Performance figures" on={stats} onChange={(v) => set({ stats: v })} />
        <div className="border-t border-line pt-3"><h3 className="font-medium">Your car</h3><p className="mt-1 text-xs text-muted">The PR codes are printed on the data sticker in the spare wheel well and in the service booklet.</p></div>
        {pick('engine', 'Engine code', [['unknown', 'Not known'], ['AVF', 'AVF (310 Nm)'], ['AWX', 'AWX (285 Nm)']])}
        {pick('drive', 'Drive', [['fwd', 'Front-wheel drive'], ['quattro', 'quattro']])}
        {pick('gearbox', 'Gearbox', Object.entries(GEARBOXES).filter(([, g]) => !g.drive || g.drive === config.drive).map(([k, g]) => [k as VehicleConfig['gearbox'], g.name]))}
        <p className="text-xs text-muted">{GEARBOXES[config.gearbox].note}</p>
        {pick('front', 'Front brakes', [['unknown', 'Not known'], ...Object.entries(FRONT_BRAKES).map(([k, d]) => [k, `${d.pr}: ${d.name}, ${d.caliper}`] as [VehicleConfig['front'], string])])}
        {pick('rear', 'Rear brakes', [['unknown', 'Not known'], ...Object.entries(REAR_BRAKES).map(([k, d]) => [k, `${d.pr}: ${d.name}, ${d.caliper}`] as [VehicleConfig['rear'], string])])}
        <HeadlightType />
        <Toggle label="Sunroof" on={config.sunroof} onChange={(v) => set2({ sunroof: v })} />
        {modelDifferences(config).map((d) => <p key={d.text} className="border-l-2 border-warn pl-2.5 text-xs text-muted">{d.text}</p>)}
      </div>
    </div>
  )
}
