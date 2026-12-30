import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import type { TechnicalSpecification, Verification } from '../../types'
import { useConfig } from '../../stores/config'
import { resolveSpec, SOURCES } from '../../vehicles/audi/a4-b6'

export function IconButton({ label, on, className = '', children, ...p }: { label: string; on?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`btn-icon ${on ? 'is-on' : ''} ${className}`} aria-label={label} title={label} aria-pressed={on} {...p}>{children}</button>
}
export function Slider({ label, value, min = 0, max = 1, step = 0.01, onChange, format, hideLabel }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; hideLabel?: boolean }) {
  return (
    <label className="block w-full">
      {!hideLabel && <span className="flex justify-between text-xs text-muted"><span>{label}</span><span className="tabular-nums">{format ? format(value) : `${Math.round(((value - min) / (max - min)) * 100)} %`}</span></span>}
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex min-h-7 cursor-pointer items-center justify-between gap-2"><span>{label}</span><input type="checkbox" className="h-4 w-4 accent-accent" checked={on} onChange={(e) => onChange(e.target.checked)} /></label>
}
const STATUS: Record<Verification, { text: string; cls: string; help: string }> = {
  VERIFIED: { text: 'Verified', cls: 'text-ok', help: 'Taken from the 8E workshop manual listed under Sources.' },
  REFERENCE_BASED: { text: 'Reference-based', cls: 'text-accent', help: 'Based on a related source, not confirmed for this exact car.' },
  ILLUSTRATIVE: { text: 'Illustrative', cls: 'text-warn', help: 'Shows the principle. Shape, position or method is not confirmed.' },
  UNKNOWN: { text: 'Not verified', cls: 'text-bad', help: 'No reliable value was found.' },
}
export function Status({ v }: { v: Verification }) { const s = STATUS[v]; return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${s.cls}`} title={s.help}><span className="h-1.5 w-1.5 rounded-full bg-current" />{s.text}</span> }
export function SpecList({ specs: raw, plain }: { specs: TechnicalSpecification[]; plain?: boolean }) {
  const config = useConfig((s) => s.config), specs = raw.map((s) => resolveSpec(s, config))
  if (plain) return <dl className="space-y-1">{specs.map((s) => <div key={s.label} className="flex justify-between gap-3"><dt className="text-muted">{s.label}</dt><dd className="tabular-nums">{s.value}</dd></div>)}</dl>
  return <dl className="space-y-2">{specs.map((s) => <div key={s.label}><div className="flex items-baseline justify-between gap-3"><dt className="text-muted">{s.label}</dt><dd className="text-right font-medium tabular-nums">{s.verification === 'UNKNOWN' ? <Status v="UNKNOWN" /> : s.value}</dd></div><div className="flex justify-between gap-3 text-xs"><span className="text-muted">{s.note}</span>{s.verification !== 'UNKNOWN' && <Status v={s.verification} />}</div></div>)}</dl>
}
export function SourceLinks({ ids }: { ids: string[] }) {
  return <ul className="space-y-1 text-xs">{ids.map((i) => SOURCES[i]).filter(Boolean).map((s) => <li key={s.id}><a className="text-accent underline-offset-2 hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a><span className="block text-muted">{s.note}</span></li>)}</ul>
}
export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) { return <section className="section"><div className="flex items-start justify-between"><h2 className="heading">{title}</h2>{action}</div>{children}</section> }
