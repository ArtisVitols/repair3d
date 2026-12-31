import { CameraControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type CameraControlsImpl from 'camera-controls'
import { Video } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, CanvasTexture, type Mesh, type PerspectiveCamera, RepeatWrapping, SRGBColorSpace } from 'three'
import { bindCamera, goTo, presetById, returnToView } from '../../engine/camera/controller'
import { getMaterial } from '../../engine/materials/library'
import { useApp } from '../../stores/app'
import { partName } from '../../vehicles/audi/a4-b6'
import { FluidLayer } from './FluidLayer'
import { OpticsLayer } from './OpticsLayer'
import { frame } from '../../engine/runtime'
import { Gizmo, updateGizmo } from './Gizmo'
import { LabelLayer } from './LabelLayer'
import { MechanismOverlay } from './MechanismOverlay'
import { PerfOverlay } from './PerfOverlay'
import { quality } from './quality'
import { VehicleScene } from './VehicleScene'
import { ToolView, Workbay } from './Workbay'
import { isDebug } from '../../dev/store'

const DebugOverlay = isDebug() ? lazy(() => import('../../dev/DebugOverlay').then((m) => ({ default: m.DebugOverlay }))) : null
const FLOOR = { studio: '#4a5058', workshop: '#8b939b', inspection: '#23272d' }
const BACKGROUND = { studio: '#1b1f24', workshop: '#33383e', inspection: '#0b0d10' }

function Controls() {
  const ref = useRef<CameraControlsImpl>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const aspect = useThree((s) => s.size.width / s.size.height)
  const placed = useRef(0)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.smoothTime = 0.42; c.draggingSmoothTime = 0.09; c.maxDistance = 13; c.minPolarAngle = 0.02; c.maxPolarAngle = Math.PI - 0.1
    c.dollySpeed = 0.7; c.truckSpeed = 1.6; c.dollyToCursor = true
    bindCamera(c, camera)
    return () => bindCamera(null, null)
  }, [camera])
  useEffect(() => { // first view, and again if the layout changed orientation before the user moved
    if (Math.abs(aspect - placed.current) < 0.12) return
    const first = placed.current === 0
    placed.current = aspect
    if (first) goTo(presetById('front34'), false)
  }, [aspect])
  useFrame(() => updateGizmo(camera))
  return <CameraControls ref={ref as never} makeDefault />
}

function Floor() {
  const lighting = useApp((s) => s.lighting)
  const map = useMemo(() => { // bright pool under the car that dissolves into the backdrop, so there is no horizon line
    const c = document.createElement('canvas'); c.width = c.height = 512
    const g = c.getContext('2d')!, r = g.createRadialGradient(256, 256, 0, 256, 256, 256)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.62)'); r.addColorStop(0.7, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, 512, 512)
    return new CanvasTexture(c)
  }, [])
  const ref = useRef<Mesh>(null)
  useFrame(() => { if (ref.current) ref.current.position.y = frame.floor })
  return <mesh ref={ref} name="floor" rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} renderOrder={-2}><circleGeometry args={[11, 64]} /><meshBasicMaterial map={map} color={FLOOR[lighting]} transparent depthWrite={false} toneMapped={false} fog={false} /></mesh>
}

/** Strand pattern for the regulator cable; its offset follows the travel so the cable visibly runs. */
function CableTexture() {
  useEffect(() => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 16
    const g = c.getContext('2d')!
    g.fillStyle = '#e8ecef'; g.fillRect(0, 0, 32, 16); g.strokeStyle = '#5d656b'; g.lineWidth = 5
    for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 16, 0); g.stroke() }
    const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(160, 1); t.colorSpace = SRGBColorSpace
    const m = getMaterial('cable'); m.map = t; m.needsUpdate = true
  }, [])
  return null
}

export function Viewport() {
  const host = useRef<HTMLDivElement>(null)
  const lighting = useApp((s) => s.lighting), stats = useApp((s) => s.stats), ready = useApp((s) => s.loaded.interior), progress = useApp((s) => s.progress), error = useApp((s) => s.error), notice = useApp((s) => s.notice)
  const onLost = useCallback((e: Event) => { e.preventDefault(); useApp.getState().set({ error: 'The graphics context was lost. Reload the page to continue.' }) }, [])
  return (
    <div className="relative h-full w-full overflow-hidden" data-testid="viewport">
      <Canvas
        frameloop="demand" dpr={quality.initial()} flat={false}
        camera={{ fov: 32, near: 0.03, far: 70, position: [-5.2, 1.75, 4.5] }}
        gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
        onCreated={({ gl }) => { gl.toneMapping = ACESFilmicToneMapping; gl.domElement.addEventListener('webglcontextlost', onLost) }}
        style={{ touchAction: 'none', cursor: 'grab' }} aria-label="Interactive 3D model of the Audi A4 Avant"
      >
        <color attach="background" args={[BACKGROUND[lighting]]} />
        <hemisphereLight args={['#dfe6ee', '#7d848c', lighting === 'inspection' ? 0.2 : 0.55]} />
        <directionalLight position={[-3, 6, 4.5]} intensity={lighting === 'inspection' ? 0.25 : 0.7} />
        <Floor /><CableTexture /><Controls /><VehicleScene /><Workbay /><ToolView /><FluidLayer /><OpticsLayer /><MechanismOverlay />{DebugOverlay && <Suspense fallback={null}><DebugOverlay /></Suspense>}<LabelLayer host={host} />
      </Canvas>
      <div ref={host} className="label-host" aria-hidden={false}><svg className="absolute inset-0 h-full w-full" /></div>
      <HoverName />
      <ReturnToView />
      <Gizmo />
      {stats && <PerfOverlay />}
      {ready && notice && <p role="status" className="absolute left-1/2 top-3 z-10 -translate-x-1/2 border border-line bg-panel px-3 py-1.5 text-sm">{notice}</p>}
      {!ready && !error && (
        <div className="absolute inset-0 grid place-items-center bg-bg" role="status">
          <div className="w-56"><p className="mb-2 text-sm text-muted">Loading vehicle</p><div className="h-0.5 bg-panel-2"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${Math.max(6, progress * 100)}%` }} /></div></div>
        </div>
      )}
      {error && <div className="absolute inset-0 grid place-items-center bg-bg/90 p-6" role="alert"><div className="max-w-sm text-sm"><p className="mb-1 font-medium">The vehicle could not be displayed</p><p className="mb-4 text-muted">{error}</p><button className="btn" onClick={() => location.reload()}>Reload</button></div></div>}
    </div>
  )
}

/** Appears once the user has moved the camera during a step; the view is never taken over without being asked. */
function ReturnToView() {
  const moved = useApp((s) => s.viewMoved)
  if (!moved) return null
  return <button className="btn absolute bottom-3 left-1/2 z-10 -translate-x-1/2" onClick={returnToView}><Video size={15} />Return to recommended view</button>
}

function HoverName() {
  const id = useApp((s) => s.hovered)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = (e: PointerEvent) => { const r = ref.current?.parentElement?.getBoundingClientRect(); if (ref.current && r) ref.current.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - 220)}px, ${e.clientY - r.top + 16}px)` }
    window.addEventListener('pointermove', f)
    return () => window.removeEventListener('pointermove', f)
  }, [])
  return <div ref={ref} className="hover-name" style={{ visibility: id ? 'visible' : 'hidden' }}>{id ? partName(id) : ''}</div>
}
