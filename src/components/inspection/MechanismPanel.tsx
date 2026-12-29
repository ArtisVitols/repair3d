import { ArrowDown, ArrowUp, Pause, Play, Repeat, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MECHANISM_IDS, openMechanism, setChannel, setOpacity } from '../../engine/actions'
import { channels, frame, invalidate } from '../../engine/runtime'
import { useApp } from '../../stores/app'
import { IconButton, Slider, Toggle } from '../ui/controls'

export function MechanismPanel() {
  const m = useApp((s) => s.mechanism), set = useApp((s) => s.set), opacity = useApp((s) => s.opacity), layers = useApp((s) => s.layers), isolated = useApp((s) => s.isolated)
  const [travel, setTravel] = useState(0)
  useEffect(() => { const t = setInterval(() => setTravel(frame.travel), 80); return () => clearInterval(t) }, [])
  const up = (p: Partial<typeof m>) => { set({ mechanism: { ...useApp.getState().mechanism, ...p } }); invalidate() }
  const drive = (dir: 1 | -1) => { if (m.broken) up({ playing: false, effort: dir, direction: dir }); else { up({ playing: false, effort: 0, direction: dir }); setChannel('window_fl', dir > 0 ? 1 : 0) } }
  const stop = () => { up({ playing: false, effort: 0 }); channels.setTarget('window_fl', channels.get('window_fl')) }
  const running = m.playing || (m.broken && m.effort !== 0)
  const shell = !isolated
  const seeThrough = (opacity.door_fl__inner_shell ?? 1) < 1
  const showDoor = (v: boolean) => {
    for (const p of ['outer_skin', 'inner_shell', 'trim_panel', 'moisture_barrier']) setOpacity(`door_fl__${p}`, v ? 0.15 : 1)
    set(v ? { isolated: null, inspection: 'normal' } : { isolated: MECHANISM_IDS(), inspection: 'isolate' })
  }
  const fault = (broken: boolean) => { channels.snap('window_fl', broken ? 0.62 : channels.get('window_fl')); set({ targets: { ...useApp.getState().targets, window_fl: broken ? 0.62 : channels.get('window_fl') } }); up({ broken, playing: false, effort: broken ? -1 : 0 }) }
  return (
    <section className="absolute bottom-3 left-3 z-10 w-72 border border-line bg-panel/95 p-3 max-sm:inset-x-0 max-sm:bottom-0 max-sm:w-auto" aria-label="Window regulator mechanism" data-testid="mechanism-panel">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-medium">Window regulator</h2><IconButton label="Close mechanism view" onClick={() => openMechanism(false)}><X size={16} /></IconButton></div>
      <div className="mb-2 grid grid-cols-4 gap-1.5">
        <button className="btn px-0" aria-label={running ? 'Pause mechanism' : 'Play mechanism'} onClick={() => (running ? stop() : up({ playing: true, effort: 0 }))}>{running ? <Pause size={16} /> : <Play size={16} />}</button>
        <button className="btn px-0" aria-label="Reverse direction" title="Reverse direction" onClick={() => (m.broken ? up({ effort: m.effort === 1 ? -1 : 1, playing: false }) : up({ direction: m.direction > 0 ? -1 : 1, playing: true }))}><Repeat size={16} /></button>
        <button className="btn px-0" aria-label="Raise window" title="Raise window" onClick={() => drive(-1)}><ArrowUp size={16} /></button>
        <button className="btn px-0" aria-label="Lower window" title="Lower window" onClick={() => drive(1)}><ArrowDown size={16} /></button>
      </div>
      <Slider label="Window position" value={travel} format={(v) => (v < 0.005 ? 'Closed' : `${Math.round(v * 100)} % open`)} onChange={(v) => { if (m.broken) return; up({ playing: false, effort: 0 }); channels.snap('window_fl', v); setChannel('window_fl', v) }} />
      <div className="mt-1 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4">
        <Toggle label="Slow motion" on={m.slow} onChange={(v) => up({ slow: v })} />
        <Toggle label="Cable routing" on={m.routing} onChange={(v) => up({ routing: v })} />
        <Toggle label="Movement arrows" on={layers.arrows} onChange={(v) => set({ layers: { ...useApp.getState().layers, arrows: v } })} />
        <Toggle label="Labels" on={layers.labels} onChange={(v) => set({ layers: { ...useApp.getState().layers, labels: v } })} />
        <Toggle label="Transparent door" on={shell && seeThrough} onChange={showDoor} />
        <Toggle label="Broken cable" on={m.broken} onChange={fault} />
      </div>
      {m.broken && <p className="mt-2 border-l-2 border-warn pl-2.5 text-xs leading-5 text-muted">The drum turns, but the front cable run has snapped, so nothing pulls the carriers and the glass stays down. Typical signs: motor noise without movement, a crunching sound, or glass that drops. This failure is illustrative.</p>}
    </section>
  )
}
