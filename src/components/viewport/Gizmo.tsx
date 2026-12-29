import { Quaternion, Vector3, type Camera } from 'three'
import { goPreset } from '../../engine/actions'

const AXES = [
  { id: 'front', v: new Vector3(-1, 0, 0), label: 'F', title: 'Front view', c: '#4285F4' }, { id: 'rear', v: new Vector3(1, 0, 0), label: '', title: 'Rear view', c: '#4285F4' },
  { id: 'left', v: new Vector3(0, 0, 1), label: 'L', title: 'Left view', c: '#22C55E' }, { id: 'right', v: new Vector3(0, 0, -1), label: '', title: 'Right view', c: '#22C55E' },
  { id: 'top', v: new Vector3(0, 1, 0), label: 'T', title: 'Top view', c: '#98A2B3' }, { id: 'under', v: new Vector3(0, -1, 0), label: '', title: 'Underbody view', c: '#98A2B3' },
]
const q = new Quaternion(), p = new Vector3(), S = 40
export function updateGizmo(camera: Camera) {
  const el = document.getElementById('gizmo')
  if (!el) return
  q.copy(camera.quaternion).invert()
  for (const a of AXES) {
    p.copy(a.v).applyQuaternion(q)
    const n = el.querySelector<SVGGElement>(`[data-axis="${a.id}"]`)!, x = S + p.x * 27, y = S - p.y * 27
    n.querySelector('g')!.setAttribute('transform', `translate(${x} ${y})`)
    n.style.opacity = String(0.55 + p.z * 0.45)
    const l = n.querySelector('line')
    if (l) { l.setAttribute('x2', String(x)); l.setAttribute('y2', String(y)) }
  }
}
export function Gizmo() {
  return (
    <svg id="gizmo" viewBox="0 0 80 80" className="absolute right-3 top-3 h-20 w-20 max-sm:h-16 max-sm:w-16" role="group" aria-label="View orientation">
      {AXES.map((a) => (
        <g key={a.id} data-axis={a.id} className="cursor-pointer" onClick={() => goPreset(a.id)} role="button" aria-label={a.title}>
          <title>{a.title}</title>
          {a.label && <line x1={S} y1={S} x2={S} y2={S} stroke={a.c} strokeWidth="1.6" />}
          <g><circle r={a.label ? 8 : 5} fill={a.label ? a.c : '#222830'} stroke={a.c} strokeWidth="1.2" />{a.label && <text y="3.2" textAnchor="middle" fontSize="9" fontWeight="600" fill="#101317">{a.label}</text>}</g>
        </g>
      ))}
    </svg>
  )
}
