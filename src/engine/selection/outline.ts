import * as THREE from 'three'

export type OutlineKind = 'selected' | 'hovered' | 'guided'
const COLORS: Record<OutlineKind, string> = { selected: '#38bdf8', hovered: '#dfe7f0', guided: '#f59e0b' }
const CHANNEL: Record<OutlineKind, [number, number, number]> = { selected: [1, 0, 0], hovered: [0, 1, 0], guided: [0, 0, 1] }

/** Outline pass: outlined meshes go into a mask, then one screen-space edge pass. Costs nothing while nothing is outlined. */
export class OutlinePass {
  private target = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })
  private materials = Object.fromEntries((Object.keys(CHANNEL) as OutlineKind[]).map((k) => [k, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...CHANNEL[k]), side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, depthTest: false, depthWrite: false, toneMapped: false })])) as Record<OutlineKind, THREE.MeshBasicMaterial>
  private maskScene = new THREE.Scene()
  private quadScene = new THREE.Scene()
  private quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad: THREE.ShaderMaterial
  private pool: THREE.Mesh[] = []
  private size = new THREE.Vector2()
  constructor() {
    this.quad = new THREE.ShaderMaterial({
      uniforms: { mask: { value: this.target.texture }, px: { value: new THREE.Vector2() }, cs: { value: new THREE.Color(COLORS.selected) }, ch: { value: new THREE.Color(COLORS.hovered) }, cg: { value: new THREE.Color(COLORS.guided) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D mask; uniform vec2 px; uniform vec3 cs, ch, cg; varying vec2 vUv;
        void main(){ vec3 c = texture2D(mask, vUv).rgb, hi = c, lo = c;
          for (int i = 0; i < 12; i++) { float a = float(i) * .5236; float r = i % 2 == 0 ? 2. : 1.2; vec3 s = texture2D(mask, vUv + vec2(cos(a), sin(a)) * px * r).rgb; hi = max(hi, s); lo = min(lo, s); }
          vec3 e = hi - lo; float fs = c.r * .10, fg = c.b * .12;
          vec3 col = e.r > .05 ? cs : e.b > .05 ? cg : e.g > .05 ? ch : c.r > .5 ? cs : cg;
          float al = max(max(e.r, e.b) * .95, max(e.g * .8, max(fs, fg))); if (al < .01) discard; gl_FragColor = vec4(col, al);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthTest: false, depthWrite: false,
    })
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.quad)
    q.frustumCulled = false
    this.quadScene.add(q)
    this.maskScene.matrixWorldAutoUpdate = false
  }
  render(gl: THREE.WebGLRenderer, camera: THREE.Camera, sets: Record<OutlineKind, THREE.Mesh[]>) {
    let n = 0
    for (const kind of Object.keys(sets) as OutlineKind[]) for (const src of sets[kind]) {
      const m = (this.pool[n] ??= (() => { const x = new THREE.Mesh(); x.matrixAutoUpdate = false; x.matrixWorldAutoUpdate = false; this.maskScene.add(x); return x })())
      m.geometry = src.geometry; m.material = this.materials[kind]; m.matrixWorld.copy(src.matrixWorld); m.visible = true; n++
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].visible = false
    if (!n) return
    gl.getDrawingBufferSize(this.size)
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y)
    const ratio = gl.getPixelRatio()
    this.quad.uniforms.px.value.set(ratio / this.size.x, ratio / this.size.y)
    const auto = gl.autoClear, clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha()
    gl.setRenderTarget(this.target); gl.setClearColor('#000000', 0); gl.autoClear = true
    gl.render(this.maskScene, camera)
    gl.setRenderTarget(null); gl.setClearColor(clear, alpha); gl.autoClear = false
    gl.render(this.quadScene, this.quadCamera)
    gl.autoClear = auto
  }
  dispose() { this.target.dispose(); this.quad.dispose(); for (const m of Object.values(this.materials)) m.dispose() }
}
