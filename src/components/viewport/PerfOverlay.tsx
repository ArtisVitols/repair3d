import { useEffect, useState } from 'react'
import { quality } from './quality'
export function PerfOverlay() {
  const [s, set] = useState({ ...quality.stats })
  useEffect(() => { const t = setInterval(() => set({ ...quality.stats }), 250); return () => clearInterval(t) }, [])
  return <div className="absolute left-3 top-3 rounded-sm bg-bg/85 px-2 py-1.5 font-mono text-[11px] leading-4 text-muted tabular-nums" data-testid="perf">{s.fps.toFixed(0)} fps · {s.ms.toFixed(1)} ms<br />{s.triangles.toLocaleString('en')} triangles<br />{s.calls} draw calls · {s.ratio.toFixed(2)}×</div>
}
