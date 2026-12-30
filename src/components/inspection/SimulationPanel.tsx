import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { closeSimulation, playSimulation, resetSimulation, setParam, setScenario, slowSimulation, startProcedure } from '../../engine/actions'
import { goTo } from '../../engine/camera/controller'
import { rig, simulationById } from '../../engine/runtime'
import type { Params, Readout, SimControl } from '../../engine/systems/types'
import { useApp } from '../../stores/app'
import { useConfig } from '../../stores/config'
import { frontBrake, PROCEDURES, rearBrake, SIMULATIONS } from '../../vehicles/audi/a4-b6'
import { measure } from '../../vehicles/audi/a4-b6/systems/brakes'
import { IconButton, Slider, SourceLinks, Status, Toggle } from '../ui/controls'

const LEVEL = { ok: '', warn: 'text-warn', bad: 'text-bad' } as const
function Control({ c, v }: { c: SimControl; v: number }) {
  if (c.kind === 'toggle') return <Toggle label={c.label} on={v > 0.5} onChange={(x) => setParam(c.id, x ? 1 : 0)} />
  if (c.kind === 'choice') return <label className="flex items-center justify-between gap-3 py-0.5"><span className="shrink-0">{c.label}</span><select className="field w-44" value={v} onChange={(e) => setParam(c.id, Number(e.target.value))}>{c.options!.map((o, i) => <option key={o} value={i}>{o}</option>)}</select></label>
  return <Slider label={c.label} value={Math.min(c.max ?? 1, Math.max(c.min ?? 0, v))} min={c.min} max={c.max} step={c.step} format={c.format} onChange={(x) => setParam(c.id, x)} />
}
const Rows = ({ rows }: { rows: Readout[] }) => <dl className="space-y-1" data-testid="readouts">{rows.map((r) => <div key={r.label} className="flex justify-between gap-3"><dt className="text-muted">{r.label}</dt><dd className={`text-right font-medium tabular-nums ${LEVEL[r.level ?? 'ok']}`}>{r.value}</dd></div>)}</dl>

/** Side panel of a running demonstration. */
export function SimulationPanel({ compact }: { compact?: boolean }) {
  const sim = useApp((s) => s.sim), s = simulationById(sim.id)
  if (!s) return null
  const p = sim.values, scenario = s.scenarios.find((x) => x.id === sim.scenario), views = [s.camera, ...(s.views ?? [])]
  return (
    <aside className={compact ? 'flex max-h-[46dvh] min-h-0 shrink-0 flex-col border-t border-line bg-panel' : 'flex w-[340px] shrink-0 flex-col border-l border-line bg-panel'} aria-label="Demonstration" data-testid="simulation-panel">
      <div className="flex items-start justify-between gap-1 border-b border-line px-3 py-2"><h2 className="pt-1 font-medium leading-5">{s.title}</h2><div className="flex">
        {s.step && <IconButton label={sim.playing ? 'Pause' : 'Play'} onClick={() => playSimulation(!sim.playing)}>{sim.playing ? <Pause size={16} /> : <Play size={16} />}</IconButton>}
        <IconButton label="Start again" onClick={resetSimulation}><RotateCcw size={16} /></IconButton><IconButton label="Close demonstration" onClick={() => closeSimulation()}><X size={16} /></IconButton></div></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="section"><p className="text-[14px] leading-6">{scenario ? scenario.text : s.summary}</p></div>
        <div className="section space-y-2">{s.controls.map((c) => <Control key={c.id} c={c} v={p[c.id] ?? 0} />)}{(s.step || s.fluids) && <Toggle label="Slow motion" on={sim.slow} onChange={slowSimulation} />}</div>
        {s.id === 'brake-wear' ? <WearGauge p={p} /> : s.readouts && <div className="section"><Rows rows={s.readouts(p)} />{s.diagram === 'gauge' && p.pressure !== undefined && <PressureBar id={s.id} p={p} />}</div>}
        {s.diagram === 'belt' && <BeltDiagram />}
        {!!s.scenarios.length && <div className="section"><h3 className="heading">Compare</h3><ul className="-mx-3">{s.scenarios.map((x) => <li key={x.id}><button data-scenario={x.id} aria-pressed={sim.scenario === x.id} className={`w-full border-l-2 px-3 py-1.5 text-left hover:bg-panel-2 ${sim.scenario === x.id ? 'border-accent bg-panel-2' : 'border-transparent'}`} onClick={() => setScenario(x.id)}>{x.title}</button></li>)}</ul></div>}
        {views.length > 1 && <div className="section"><h3 className="heading">Views</h3><div className="flex flex-wrap gap-1.5">{views.map((v) => <button key={v.id} data-view={v.id} className="btn h-7 text-xs" onClick={() => goTo(v)}>{v.name}</button>)}</div></div>}
        {!!s.procedures?.length && <div className="section"><h3 className="heading">Related work</h3><ul className="-mx-1">{s.procedures.map((id) => PROCEDURES.find((x) => x.id === id)).map((x) => x && <li key={x.id}><button className="w-full rounded-sm px-1 py-1 text-left text-accent hover:bg-panel-2" onClick={() => void startProcedure(x.id)}>{x.title}</button></li>)}</ul></div>}
        <div className="section space-y-2"><div className="flex items-center justify-between"><h3 className="heading mb-0">Accuracy</h3><Status v={s.verification} /></div><p className="text-xs text-muted">{s.notice}</p><SourceLinks ids={s.sources} /></div>
      </div>
    </aside>
  )
}
/** Filling bar for the pressure of the teaching model, with the published minimum where there is one. */
function PressureBar({ id, p }: { id: string; p: Params }) {
  const max = id === 'oil-circuit' ? 3 : 1, mark = id === 'oil-circuit' ? 0.8 : null, v = Math.min(1, p.pressure / max)
  return <div className="relative mt-3 h-1.5 bg-panel-2" role="meter" aria-label="Pressure" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Number(p.pressure.toFixed(2))}><div className="h-full bg-accent" style={{ width: `${v * 100}%` }} />{mark && <span className="absolute -top-1 h-3.5 w-px bg-warn" style={{ left: `${(mark / max) * 100}%` }} title="Lowest allowed at idle, 80 °C" />}</div>
}
/** Virtual micrometer: new size from the chosen brake, minus what the model has lost. */
function WearGauge({ p }: { p: Params }) {
  const config = useConfig((s) => s.config), rear = p.axle === 1, d = rear ? rearBrake(config) : frontBrake(config)
  if (!d) return <div className="section"><p className="border-l-2 border-warn pl-2.5 text-muted">Choose the {rear ? 'rear' : 'front'} brake under Settings to see sizes and limits.</p></div>
  const axle = rear ? 'rear' as const : 'front' as const, disc = measure(axle, 'disc', p.state, d.thickness), pad = measure(axle, 'pad', p.state, d.pad)
  return <div className="section space-y-3"><Rows rows={[
    { label: 'Brake', value: `${d.pr}, ${d.name}` }, { label: 'Disc measured', value: `${disc.toFixed(1)} mm`, level: disc <= d.limit ? 'bad' : disc < d.limit + 0.7 ? 'warn' : 'ok' }, { label: 'Disc wear limit', value: `${d.limit} mm` },
    { label: 'Pad with backplate', value: `${pad.toFixed(1)} mm`, level: d.padLimit && pad <= d.padLimit ? 'bad' : 'ok' }, { label: 'Pad wear limit', value: d.padLimit ? `${d.padLimit} mm` : 'Not verified' },
  ]} /><p className="text-xs text-muted">{disc <= d.limit ? 'Below the limit: renew both discs of the axle and all four pads.' : p.state === 2 ? 'Thickness alone is not enough: deep grooves or uneven pads also mean renewal.' : p.state === 1 ? 'Close to the limit. New pads would not last on this disc.' : 'Within the limit.'}</p></div>
}
/** Belt routing seen from the front, drawn from the pulley positions of the 3D model. */
function BeltDiagram() {
  const u = rig.nodes.get('poly_belt')?.object.userData as { wheels?: { id: string; y: number; z: number; r: number; side: number }[]; path?: [number, number, number][] } | undefined
  if (!u?.wheels || !u.path) return null
  const NAME: Record<string, string> = { crank: 'Crankshaft', tensioner: 'Tensioner', alternator: 'Alternator', pump: 'Steering pump', idler: 'Idler', ac: 'A/C' }
  // car y (right positive) to the left of the drawing, because we look at the engine from the front
  const X = (z: number) => 150 + z * 640 - 50, Y = (y: number) => 390 - y * 640
  const pts = u.path.map(([, y, z]) => `${X(z).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')
  return <div className="section"><h3 className="heading">Belt routing, seen from the front</h3><svg viewBox="20 -10 260 260" className="w-full" role="img" aria-label="Belt routing diagram" data-testid="belt-diagram">
    {u.wheels.map((w) => <g key={w.id}><circle cx={X(-w.y)} cy={Y(w.z)} r={w.r * 640} fill="var(--color-panel-2)" stroke="var(--color-muted)" /><text x={X(-w.y)} y={Y(w.z) + 3} textAnchor="middle" fontSize="8.5" fill="var(--color-text)">{NAME[w.id] ?? w.id}</text></g>)}
    <polyline points={pts} fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinejoin="round" />
  </svg><p className="mt-1 text-xs text-muted">Tensioner and idler run on the back of the belt.</p></div>
}
export const simulationsOf = (system: string) => SIMULATIONS.filter((s) => s.system === system)
