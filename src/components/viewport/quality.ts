import { Matrix4, type PerspectiveCamera, type WebGLRenderer } from 'three'
import { invalidate } from '../../engine/runtime'
import { useApp } from '../../stores/app'

const STEPS = [0.6, 0.75, 1, 1.25, 1.5, 2]
/**
 * Adaptive resolution. While things move the pixel ratio follows the measured frame time; as soon as the view
 * rests, one frame is drawn at full resolution.
 */
class QualityGovernor {
  stats = { fps: 0, ms: 0, calls: 0, triangles: 0, ratio: 1 }
  private avg = 16
  private moving = 1
  private rest = 0
  private samples = 0
  private lastTime = 0
  private max() { const q = useApp.getState().quality; const d = window.devicePixelRatio || 1; return q === 'low' ? Math.min(d, 0.75) : q === 'high' ? Math.min(d, 2) : Math.min(d, window.innerWidth < 900 ? 1.5 : 2) }
  /** Called when the canvas is created. */
  initial() { this.moving = this.max(); return this.moving }
  frame(gl: WebGLRenderer, _delta: number, active: boolean, _camera: PerspectiveCamera) {
    const now = performance.now(), ms = now - this.lastTime
    this.lastTime = now
    const s = this.stats
    s.calls = gl.info.render.calls; s.triangles = gl.info.render.triangles; s.ratio = gl.getPixelRatio()
    const max = this.max()
    if (ms < 120) {
      this.avg += (ms - this.avg) * 0.12; s.ms = this.avg; s.fps = 1000 / this.avg; this.samples++
      if (useApp.getState().quality === 'auto' && this.samples > 14) {
        const i = STEPS.findIndex((x) => x >= Math.min(this.moving, max) - 1e-3)
        if (this.avg > 26 && i > 0) { this.moving = STEPS[i - 1]; this.samples = 0 } else if (this.avg < 13.5 && this.moving < max) { this.moving = Math.min(max, STEPS[Math.min(STEPS.length - 1, i + 1)]); this.samples = 0 }
      }
    }
    if (useApp.getState().quality !== 'auto') this.moving = max
    this.moving = Math.min(this.moving, max)
    // resting views are always sharp; the reduced ratio applies only while something moves
    const moved = !_camera.matrixWorld.equals(this.view)
    this.view.copy(_camera.matrixWorld)
    const want = active || moved ? this.moving : max
    window.clearTimeout(this.rest)
    if (Math.abs(gl.getPixelRatio() - want) > 1e-3) { this.next = want; invalidate(); this.rest = window.setTimeout(invalidate, 120) }
    else if (want < max) this.rest = window.setTimeout(invalidate, 120)
  }
  /** Changing the ratio clears the canvas, so it happens right before a frame is drawn and never after it. */
  begin(gl: WebGLRenderer) { if (this.next && Math.abs(gl.getPixelRatio() - this.next) > 1e-3) gl.setPixelRatio(this.next); this.next = 0 }
  private next = 0
  private view = new Matrix4()
}
export const quality = new QualityGovernor()
