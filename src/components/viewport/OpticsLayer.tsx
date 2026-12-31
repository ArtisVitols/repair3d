import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, LineSegments, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { frame, rig } from '../../engine/runtime'
import type { LightFrame } from '../../engine/systems/types'

const MAX = 1200
/** Virtual wall in front of the car: x, middle of the picture, size. Lengths on it are drawn smaller than on a real wall. */
const WALL = { x: -5.6, y: 0.98, w: 5.6, h: 1.9 }
const LAMP = { y: 0.66, z: 0.61 }

const wallShader = {
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `
    varying vec2 vP;
    uniform float low, high, flap, warm, kind, panels, wear, lampY, both; uniform vec3 worn;   // worn: reflector, cover glass, old bulb
    const vec3 HAL = vec3(1., .80, .52), GAS = vec3(.90, .96, 1.);
    float bell(vec2 q, vec2 s) { q /= s; return exp(-dot(q, q)); }
    // light of one lamp at p, metres on the wall from the point straight ahead of it; +x is the kerb side
    vec3 lamp(vec2 p, float k, float lo, float hi, float fl, float wm, vec3 w) {
      bool gas = k > .5;
      float soft = (gas ? .012 : .022) + w.x * .11 + w.y * .05, spread = gas ? 1.55 : 1.05;
      float edge = -.045 + clamp(p.x + .02, 0., 1.5) * .20;
      float under = smoothstep(edge + soft, edge - soft, p.y), over = 1. - under;
      float carpet = bell(vec2(p.x, min(0., p.y - edge)), vec2(spread, gas ? .52 : .42)), spot = bell(p - vec2(.10, edge - .07), vec2(gas ? .55 : .38, .11));
      float loss = (1. - w.x * .72) * (1. - w.y * .45) * (1. - w.z * .3);
      float body = (carpet * (gas ? .60 : .40) + spot * (gas ? .62 : .55)) * under;
      body += over * fl * (bell(p - vec2(0., .07), vec2(.62, .22)) * .75);
      float stray = (w.x * .10 + w.y * .12) * bell(p, vec2(1.4, .7));
      vec3 c = gas ? mix(vec3(.55, .62, 1.), GAS, smoothstep(.25, 1., wm)) : mix(HAL, vec3(1., .62, .30), w.z * .6);
      vec3 sum = c * (body + stray) * lo * loss;
      return sum + HAL * hi * (bell(p - vec2(0., .02), vec2(.42, .24)) * .85 + bell(p, vec2(1.1, .5)) * .16);
    }
    void main() {
      float n = panels, W = ${WALL.w.toFixed(2)}, w = W / n, i = clamp(floor((vP.x + W * .5) / w), 0., n - 1.), scale = n > 1.5 ? 2.0 : 1.35;
      vec2 p = vec2(vP.x + W * .5 - (i + .5) * w, vP.y - lampY) * scale;
      float k = kind, lo = low, hi = high, fl = flap, wm = warm; vec3 wo = worn;
      if (n > 2.5 && n < 3.5) { k = i; fl = i > 1.5 ? high : 0.; wm = 1.; }
      if (n > 3.5) { wo = i < .5 ? vec3(0.) : i < 1.5 ? vec3(max(worn.x, .35), 0., 0.) : i < 2.5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); wm = 1.; }
      vec3 c = lamp(p, k, lo, hi, fl, wm, wo);
      if (both > .5) c += lamp(p + vec2(${(LAMP.z * 2).toFixed(2)}, 0.), k, lo, hi, fl, wm, wo) * .8;
      vec2 g = abs(fract(vP / .5 + .5) - .5) * .5, f = fwidth(vP);
      float grid = max(1. - smoothstep(0., f.x * 1.2, g.x), 1. - smoothstep(0., f.y * 1.2, g.y)) * .035;
      float level = (1. - smoothstep(0., f.y * 1.4, abs(vP.y - lampY))) * step(.5, fract(vP.x * 10.)) * .30;
      float border = n > 1.5 ? 1. - smoothstep(.003, .003 + f.x, min(abs(p.x / scale + w * .5), abs(p.x / scale - w * .5))) : 0.;
      gl_FragColor = vec4(vec3(.040, .043, .048) + c * 1.05 + grid + vec3(level * .8, level * .9, level) + border * .10, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}
const rayShader = {
  vertexShader: 'attribute vec4 tint; attribute float way; varying vec4 vT; varying float vW; void main(){ vT = tint; vW = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float clock; varying vec4 vT; varying float vW; void main(){ float s = fract(vW * 7. - clock * 1.3); gl_FragColor = vec4(vT.rgb, vT.a * (.45 + .55 * smoothstep(.55, .95, s) * (1. - smoothstep(.95, 1., s)))); }',
}

/** Rays through the headlight and its light on a wall. Drawn only while a demonstration asks for it. */
export function OpticsLayer() {
  const layer = useMemo(() => {
    const group = new Group(); group.name = 'optics'
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(MAX * 3), 3)); g.setAttribute('tint', new BufferAttribute(new Float32Array(MAX * 4), 4)); g.setAttribute('way', new BufferAttribute(new Float32Array(MAX), 1))
    const rays = new LineSegments(g, new ShaderMaterial({ ...rayShader, uniforms: { clock: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }))
    rays.frustumCulled = false; rays.renderOrder = 20; rays.raycast = () => undefined
    const u = Object.fromEntries(['low', 'high', 'flap', 'warm', 'kind', 'panels', 'wear', 'lampY', 'both'].map((k) => [k, { value: 0 }]))
    const wall = new Mesh(new PlaneGeometry(WALL.w, WALL.h), new ShaderMaterial({ ...wallShader, uniforms: { ...u, worn: { value: new Vector3() } }, side: DoubleSide }))
    wall.position.set(WALL.x, WALL.y, 0); wall.rotation.y = Math.PI / 2; wall.raycast = () => undefined
    group.add(rays, wall)
    return { group, rays, wall }
  }, [])
  useFrame(() => {
    const f = frame.sim?.light?.(frame.params) ?? null, { rays, wall } = layer
    wall.visible = !!f?.wall
    if (f?.wall) {
      const u = (wall.material as ShaderMaterial).uniforms
      u.low.value = f.low; u.high.value = f.high; u.flap.value = f.flap; u.warm.value = f.warm; u.kind.value = f.type === 'halogen' ? 0 : 1; u.panels.value = f.wall === 'types' ? 3 : f.wall === 'wear' ? 4 : 1; u.lampY.value = LAMP.y - WALL.y + 0.12; u.both.value = f.both && f.wall === 'one' ? 1 : 0
      ;(u.worn.value as Vector3).set(f.tarnish, f.haze, f.aged)
    }
    rays.visible = !!f?.rays && trace(f, rays.geometry)
    if (f) (rays.material as ShaderMaterial).uniforms.clock.value = f.clock
  })
  return <primitive object={layer.group} dispose={null} />
}

const UP = new Vector3(0, 1, 0), w = new Vector3(), a = new Vector3(), b = new Vector3(), o = new Vector3(), q = new Vector3()
/**
 * Rays by the principle of the projector: from the light source to the bowl, through the focal plane at the shield, through the lens.
 * The lens turns the picture round: light that passes high above the edge of the shield leaves downwards.
 * Positions come from the bowl on screen; `h` counts metres behind the seat of the bulb, as in scripts/blender/headlamp.py.
 */
function trace(f: LightFrame, g: BufferGeometry): boolean {
  const pre = { halogen: '', xenon: 'x_', bixenon: 'b_' }[f.type], id = `headlight_${f.side}__`, bowl = rig.nodes.get(`${id}${pre}bowl`), refl = rig.nodes.get(`${id}reflector_high`)
  if (!bowl?.axis || !refl) return false
  const P = g.getAttribute('position') as BufferAttribute, T = g.getAttribute('tint') as BufferAttribute, L = g.getAttribute('way') as BufferAttribute
  let n = 0
  w.copy(bowl.axis).transformDirection(bowl.object.parent!.matrixWorld); a.crossVectors(UP, w).normalize(); b.crossVectors(w, a)
  const seat = (node: typeof bowl) => o.setFromMatrixPosition(node.object.matrixWorld).addScaledVector(w, 0.02)
  const line = (pts: [number, number, number][], c: [number, number, number], alpha: number, dull = 1) => {      // points as (h, up, side)
    let way = 0
    for (let i = 1; i < pts.length && n + 2 <= MAX; i++) {
      const [h0, y0, z0] = pts[i - 1], [h1, y1, z1] = pts[i], d = Math.hypot(h1 - h0, y1 - y0, z1 - z0), k = i > 1 ? dull : 1, last = i === pts.length - 1 && d > 0.2
      for (const [h, y, z, s, fade] of [[h0, y0, z0, way, 1], [h1, y1, z1, way + d, last ? 0 : 1]] as const) {
        q.copy(o).addScaledVector(w, h).addScaledVector(b, y).addScaledVector(a, z)
        P.setXYZ(n, q.x, q.y, q.z); T.setXYZW(n, c[0], c[1], c[2], alpha * k * fade); L.setX(n, s); n++
      }
      way += d
    }
  }
  if (f.low > 0.03) {
    seat(bowl)
    const gas = f.type !== 'halogen', c: [number, number, number] = gas ? [0.62, 0.78, 1] : [1, 0.76, 0.42], B = f.type === 'bixenon' ? 0.034 : 0.033, A = 0.04, focus = -0.0204, dull = (1 - f.tarnish * 0.72) * (1 - f.haze * 0.35)
    for (let i = 0; i < 12; i++) {
      const t = ((i % 12) / 12) * Math.PI * 2 + Math.PI / 2, up = Math.sin(t), out = Math.cos(t)
      for (const [j, z] of [0.0062, 0.0095, 0.0135].entries()) {
        const u = (z - 0.003) / A - 1, r = B * Math.sqrt(1 - u * u)
        if (r < 0.0135) continue
        const at: [number, number, number] = [-z, r * up, r * out], alpha = f.low * (f.aged ? 0.6 : 1) * 0.55
        // where it crosses the plane of the shield; a dull bowl scatters
        const jitter = f.tarnish * 0.02 * Math.sin(i * 12.9 + j * 78.2), y = [0.0045, -0.0042, 0.0095][(i + j) % 3] * (up >= 0 ? 1 : 0.9) + jitter, s = out * 0.006 * (j - 1) + jitter * 0.6
        const start: [number, number, number] = [focus, 0, 0], shield = -0.048
        if (y < -0.0006 && f.flap < 0.5) { line([start, at, [shield, y, s]], c, alpha * 0.55, dull); continue }      // stopped by the shield
        const k = 0.0395 / (z - 0.048), ly = Math.max(-0.027, Math.min(0.027, y + (at[1] - y) * k)), ls = Math.max(-0.027, Math.min(0.027, s + (at[2] - s) * k)), front = 0.093 + 0.0135 * Math.sqrt(Math.max(0, 1 - (ly * ly + ls * ls) / 0.00096))
        const reach = 1.1, tilt = -y * 9 * 0.8 - 0.012, turn = -s * 14 + f.tarnish * jitter * 6
        line([start, at, [shield, y, s], [-0.0875, ly, ls], [-front, ly * 0.96, ls * 0.96], [-front - reach, ly * 0.96 + tilt * reach, ls * 0.96 + turn * reach]], c, alpha, dull)
      }
    }
  }
  if (f.high > 0.03) {
    seat(refl)
    const F = 0.0215, hole = 0.0118, z0 = 0.002 - (hole * hole) / (4 * F), c: [number, number, number] = [1, 0.8, 0.5]
    for (let i = 0; i < 12; i++) for (const r of [0.019, 0.029, 0.038]) {
      const t = (i / 12) * Math.PI * 2 + r * 40, y = r * Math.sin(t), s = r * Math.cos(t)
      line([[-(z0 + F), 0, 0], [-(z0 + (r * r) / (4 * F)), y, s], [-1.15, y * 1.35, s * 1.5]], c, f.high * 0.5)
    }
  }
  g.setDrawRange(0, n); for (const x of [P, T, L]) x.needsUpdate = true
  return n > 0
}
