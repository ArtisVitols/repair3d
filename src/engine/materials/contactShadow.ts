import * as THREE from 'three'
import { frame, rig } from '../runtime'

const W = 9, H = 9.5, CZ = 1.4
/** Soft ambient shadow: body depth seen from below, blurred twice, drawn on the floor. */
export class ContactShadow {
  readonly mesh: THREE.Mesh
  private a = new THREE.WebGLRenderTarget(384, 384)
  private b = new THREE.WebGLRenderTarget(384, 384)
  private cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0, 3.4)
  private depth = new THREE.ShaderMaterial({ uniforms: { ground: { value: 0 } }, vertexShader: 'uniform float ground; varying float h; void main(){ vec4 w = modelMatrix*vec4(position,1.); h = w.y - ground; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(vec3(0.), exp(-max(h,0.)*2.6)); }', side: THREE.DoubleSide })
  private blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 u; void main(){ float s = 0.; for (int i=-6;i<=6;i++){ float w = exp(-float(i*i)/16.); s += texture2D(t, u + d*float(i)).a*w; } gl_FragColor = vec4(0.,0.,0., s/6.94); }', depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blur)
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  constructor() {
    this.cam.position.set(0, -0.01, CZ); this.cam.rotation.x = Math.PI / 2; this.cam.updateMatrixWorld(true)
    this.quad.frustumCulled = false
    const m = new THREE.MeshBasicMaterial({ map: this.a.texture, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m)
    // the camera looks up, so its image is mirrored in z
    this.mesh.rotation.x = -Math.PI / 2; this.mesh.scale.y = -1; m.side = THREE.DoubleSide
    this.mesh.position.set(0, 0.004, CZ); this.mesh.renderOrder = -1; this.mesh.raycast = () => {}
  }
  update(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    const hide: THREE.Object3D[] = []
    for (const id of ['cabin', 'cargo', 'engine_bay']) { const o = rig.nodes.get(id)?.object; if (o?.visible) { o.visible = false; hide.push(o) } }
    const fluids = scene.getObjectByName('fluids'); if (fluids?.visible) { fluids.visible = false; hide.push(fluids) }
    this.depth.uniforms.ground.value = frame.floor; this.cam.position.y = frame.floor - 0.01; this.cam.updateMatrixWorld(true)
    const bg = scene.background, target = gl.getRenderTarget(), color = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(), local = gl.localClippingEnabled
    const floor = scene.getObjectByName('floor'), fv = floor?.visible
    if (floor) floor.visible = false
    this.mesh.visible = false
    scene.background = null; scene.overrideMaterial = this.depth; gl.setClearColor('#000', 0); gl.localClippingEnabled = false
    const auto = scene.matrixWorldAutoUpdate
    gl.setRenderTarget(this.a); gl.clear(); gl.render(scene, this.cam)
    scene.overrideMaterial = null; scene.background = bg; scene.matrixWorldAutoUpdate = auto
    for (const r of [2.2, 1.1]) {
      this.blur.uniforms.t.value = this.a.texture; this.blur.uniforms.d.value.set(r / 384, 0); gl.setRenderTarget(this.b); gl.render(this.quad, this.quadCam)
      this.blur.uniforms.t.value = this.b.texture; this.blur.uniforms.d.value.set(0, r / 384); gl.setRenderTarget(this.a); gl.render(this.quad, this.quadCam)
    }
    gl.setRenderTarget(target); gl.setClearColor(color, alpha); gl.localClippingEnabled = local
    for (const o of hide) o.visible = true
    if (floor) floor.visible = fv ?? true
    this.mesh.visible = true
  }
}
