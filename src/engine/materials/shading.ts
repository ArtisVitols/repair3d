import type * as THREE from 'three'

export type ShadingKind = 'plain' | 'paint' | 'glass'

/** Shared by all paint materials so that a colour change needs no new shader. */
export const paintUniforms = { flopColor: { value: null as THREE.Color | null }, flake: { value: 1 } }
/** 1 shows the baked occlusion alone; used while checking the bake. */
export const debugUniforms = { showAO: { value: 0 } }

/**
 * Additions to three's physical shader:
 * - all: ambient occlusion baked per vertex in Blender. It darkens indirect light only, and reflections by view angle.
 * - paint: metallic base coat whose colour shifts from face to flop with the viewing angle, and flakes that fade
 *   into plain roughness before they get smaller than a pixel.
 * - glass: reflections keep their full strength although the pane itself is nearly transparent.
 */
export function applyShading(m: THREE.Material, kind: ShadingKind) {
  m.userData.shading = kind
  m.customProgramCacheKey = () => `r3d-${kind}`
  m.onBeforeCompile = (s) => {
    s.uniforms.showAO = debugUniforms.showAO
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _ao;\nvarying float vOcc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOcc = _ao;')
    let f = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOcc;\nuniform float showAO;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        {
          float open = 1. - clamp(vOcc, 0., 1.);
          float ao = mix(open, 1., .2);
          vec3 aoRgb = computeMultiBounceOcclusion(ao, material.diffuseContribution);      // less darkening between bright surfaces
          float nv = saturate(dot(normal, normalize(vViewPosition)));
          float so = computeSpecularOcclusion(nv, ao, material.roughness);
          reflectedLight.indirectDiffuse *= aoRgb;
          reflectedLight.indirectSpecular *= so;
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect *= computeSpecularOcclusion(nv, ao, material.clearcoatRoughness);
          #endif
          #ifdef USE_SHEEN
            sheenSpecularIndirect *= ao;
          #endif
          // a little of it on direct light too, since lamps cast no shadows here
          reflectedLight.directDiffuse *= mix(1., ao, .55);
          reflectedLight.directSpecular *= mix(1., so, .55);
        }`)
      .replace('#include <opaque_fragment>', `${kind === 'glass' ? GLASS : ''}\n#include <opaque_fragment>\nif (showAO > .5) gl_FragColor = vec4(vec3(pow(1. - vOcc, 2.2)), 1.);`)
    if (kind === 'paint') {
      Object.assign(s.uniforms, paintUniforms)
      f = f
        .replace('#include <common>', '#include <common>\nuniform vec3 flopColor;\nuniform float flake;')
        .replace('#include <normal_fragment_maps>', PAINT_NORMAL)
        .replace('#include <lights_physical_fragment>', PAINT_BASE + '\n#include <lights_physical_fragment>')
    }
    s.fragmentShader = f
  }
}

const PAINT_NORMAL = `
  float flakeSeen = 0.;
  #ifdef USE_NORMALMAP_TANGENTSPACE
  {
    float texel = max(length(dFdx(vNormalMapUv)), length(dFdy(vNormalMapUv))) * 512.;
    flakeSeen = flake * (1. - smoothstep(.7, 4., texel));
    vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
    mapN.xy *= normalScale * flakeSeen;
    normal = normalize(tbn * mapN);
  }
  #endif`
const PAINT_BASE = `
  {
    float nv = saturate(dot(nonPerturbedNormal, normalize(vViewPosition)));
    diffuseColor.rgb = mix(flopColor, diffuseColor.rgb, pow(nv, .8));
    roughnessFactor = mix(roughnessFactor, roughnessFactor * .72, flakeSeen);
  }`
/** Premultiplied output: tint covers with the pane's opacity, reflections are added on top. */
const GLASS = `
  {
    vec3 spec = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    outgoingLight = (outgoingLight - spec) * diffuseColor.a + spec;
    diffuseColor.a = saturate(diffuseColor.a + max(spec.r, max(spec.g, spec.b)) * .35);
  }`
