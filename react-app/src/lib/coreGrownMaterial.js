import * as THREE from 'three'
import { coreVolumeTexture } from './coreMaterial'

/**
 * Study 36B (docs/36-core-mature.md): the grown Core's materials (lib/coreGrown.js), art-directed rather than
 * physical, in three registers:
 *
 *   - its SHEETS: pale lavender cast glass, smooth and clear, with soft controlled highlights. Their colour is
 *     what their thickness holds back along the view: almost clear seen face on, saturated where seen edge on,
 *     as Mørch's glass is. They are drawn in two passes over what is behind them (what it lets through,
 *     multiplied; then their light, added), which commute, so overlapping sheets need no sorting
 *   - its MASS: denser, a body filled with light. Its view ray is followed through its volume: a thin clear
 *     lavender skin, and within it honey and champagne matter that glows (each layer tending toward its own
 *     luminous colour, more where the sun reaches it through the mass), its layers at different depths, bright
 *     traces where they fused, and small inclusions in a few places
 *   - its surfaces: smooth; the sky by Fresnel, and soft highlights
 *
 * Its resting light is gentle and still: no movement, no iridescence, no signal.
 */

export const GROWN_LOOK = {
  // Sheets: absorption per metre (linear rgb), by age (old .. young), and amber near warm sheets' roots.
  sheetOld: [1.9, 2.0, 0.45],
  sheetYoung: [1.3, 1.4, 0.3],
  sheetAmber: [0.12, 0.5, 2.0],
  sheetGlow: 0.42,
  // The mass: its skin's and its amber's absorption, its luminous colours, and how bright.
  massGlass: [0.7, 0.75, 0.16],
  massAmber: [0.75, 1.5, 3.4],
  glassLight: '#CFC7F4',
  champagne: '#EFB75A',
  honey: '#D8741C',
  inner: 0.4,
  sunIn: 0.7,
  trace: 0.09,
  speck: 1.0,
  emit: 1.7,
  // Light and sky (the Habitat passes its own).
  sky: '#9A92CB',
  sun: '#E8E0F4',
  ground: '#504C80',
  skyHorizon: '#BBAFDB',
  skyZenith: '#6C64AF',
  lightDir: [-0.6, 0.42, -0.55],
}

const color = (hex) => ({ value: new THREE.Color(hex) })
const vec = (v) => ({ value: new THREE.Vector3(...v) })

const SKY = /* glsl */ `
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uGround;
  vec3 skyOf(vec3 d) {
    vec3 s = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.7, d.y));
    return mix(uGround, s, smoothstep(-0.25, 0.05, d.y));
  }
`

/* --- the sheets ---------------------------------------------------------------- */

const SHEET_VERTEX = /* glsl */ `
  attribute vec4 info;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec4 vInfo;
  varying float vScale;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vInfo = info;
    vScale = length(modelMatrix[0].xyz);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const SHEET_FRAGMENT = /* glsl */ `
  uniform vec3 uSheetOld;
  uniform vec3 uSheetYoung;
  uniform vec3 uSheetAmber;
  uniform float uSheetGlow;
  uniform vec3 uGlassLight;
  uniform vec3 uChampagne;
  uniform vec3 uSun;
  uniform vec3 uSky;
  uniform vec3 uLightDir;
  ${SKY}
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec4 vInfo;
  varying float vScale;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float c = abs(dot(N, V));
    // Its colour is what its thickness holds back along the view: little face on, much edge on.
    // (Steeper than the plain chord: nearly clear face on, so what is behind keeps its colour; saturated edge on.)
    float path = min(vInfo.w * vScale / max(pow(c, 1.6), 0.06), 1.2);
    float young = smoothstep(0.35, 1.0, vInfo.x);
    // (A laid ribbon (z >= 2) carries its warm epochs' honey along their whole stretch; a lap near its root.)
    float root = vInfo.z >= 2.0 ? 0.6 : 1.0 - smoothstep(0.05, 0.42, vInfo.z);
    float warm = vInfo.y * root;
    vec3 sigma = mix(mix(uSheetOld, uSheetYoung, young), uSheetAmber, warm * 0.8);
    vec3 T = exp(-sigma * path);
    float F = min(0.04 + 0.96 * pow(1.0 - c, 5.0), 0.32);
    float fogF = 0.0;
    #ifdef USE_FOG
      fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #endif
    #ifdef TRANSMIT_PASS
      gl_FragColor = vec4(pow(clamp(mix(T * (1.0 - 0.85 * F), vec3(1.0), fogF), 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    #else
      vec3 sky = skyOf(reflect(-V, N));
      float cosL = dot(-V, uLightDir);
      float phase = 0.55 + 0.45 * smoothstep(0.2, 1.0, cosL);
      // Light held in the glass where it is thick, lavender (champagne by a warm root): its own soft luminosity.
      // (Not at its edges seen edge on: there it is saturated lavender, never a white rim.)
      vec3 glow = mix(uGlassLight, uChampagne, warm) * (vec3(1.0) - T) * (uSky * 0.55 + uSun * 0.5 * phase) * uSheetGlow * smoothstep(0.05, 0.6, c);
      vec3 Hh = normalize(uLightDir + V);
      float nh = max(dot(N, Hh), 0.0);
      float spec = pow(nh, 80.0) * 0.16 + pow(nh, 700.0) * mix(0.5, 1.1, young);
      vec3 outc = (1.0 - F) * glow + F * sky * 0.4 + uSun * spec;
      gl_FragColor = vec4(outc, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb *= 1.0 - fogF;
    #endif
  }
`

/* --- the mass ---------------------------------------------------------------- */

const MASS_VERTEX = /* glsl */ `
  uniform vec3 uLightDir;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vObjNormal;
  varying vec3 vObjRay;
  varying vec3 vLightObj;
  varying float vScale;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vObj = position;
    vObjNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    mat3 toObj = inverse(mat3(modelMatrix));
    vObjRay = toObj * (world.xyz - cameraPosition);
    vLightObj = normalize(toObj * uLightDir);
    vScale = length(modelMatrix[0].xyz);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const MASS_FRAGMENT = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uVolume;
  uniform vec3 uMin;
  uniform vec3 uSize;
  uniform vec3 uLightDir;
  uniform vec3 uSun;
  uniform vec3 uSky;
  uniform vec3 uMassGlass;
  uniform vec3 uMassAmber;
  uniform vec3 uGlassLight;
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  uniform float uInner;
  uniform float uSunIn;
  uniform float uTrace;
  uniform float uSpeck;
  uniform float uEmit;
  ${SKY}
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vObjNormal;
  varying vec3 vObjRay;
  varying vec3 vLightObj;
  varying float vScale;
  #include <common>
  #include <fog_pars_fragment>

  void main() {
    vec3 Nw = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float cosI = clamp(dot(Nw, V), 0.0, 1.0);
    float F = min(0.04 + 0.96 * pow(1.0 - cosI, 5.0), 0.3);

    // Into it, bent a little, and through its volume.
    vec3 D = normalize(vObjRay);
    vec3 R = refract(D, normalize(vObjNormal), 1.0 / 1.3);
    if (dot(R, R) < 1e-4) R = D;
    vec3 dirT = R / uSize + vec3(1e-6);
    vec3 q0 = (vObj - uMin) / uSize;
    vec3 tMax = max(-q0 / dirT, (vec3(1.0) - q0) / dirT);
    float L = clamp(min(min(tMax.x, tMax.y), tMax.z), 0.0, 4.0);
    const int STEPS = 64;
    float ds = L / float(STEPS);
    float dsW = ds * vScale;
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 lightT = vLightObj / uSize;
    float cosL = dot(-V, uLightDir);
    float phase = 0.6 + 0.4 * smoothstep(0.0, 1.0, cosL);

    vec3 T = vec3(1.0);
    vec3 light = vec3(0.0);
    float layerPrev = -1.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 q = q0 + dirT * (ds * (float(i) + jit));
      vec4 s = texture(uVolume, q);
      if (s.a < 0.02) { layerPrev = -1.0; continue; }
      float warm = s.g;
      vec3 sigma = mix(uMassGlass, uMassAmber, warm) * s.a;
      vec3 stepT = exp(-sigma * dsW);
      // The sun reaching here through the mass toward it.
      vec3 tl = vec3(1.0);
      for (int k = 1; k <= 2; k++) {
        vec4 sl = texture(uVolume, q + lightT * (0.1 * float(k)));
        tl *= exp(-mix(uMassGlass, uMassAmber, sl.g) * sl.a * 0.1 * vScale);
      }
      // Each layer tends toward its own luminous colour: champagne to honey, a little brighter or quieter
      // layer by layer, so its layers read at their depths; the skin toward a faint lavender.
      float layer = floor(s.r * 15.0 + 0.5);
      // (Layer by layer brighter or quieter, eased across their boundaries.)
      float lift = 0.8 + 0.4 * sin(s.r * 47.0 + 1.3) + 0.15 * sin(s.r * 113.0);
      vec3 amber = mix(uChampagne, uHoney, smoothstep(0.35, 0.95, warm)) * (uInner + uSunIn * tl * phase) * lift;
      vec3 glass = uGlassLight * (0.35 * uSky + 0.25 * uSun * tl * phase);
      vec3 source = mix(glass, amber, smoothstep(0.08, 0.45, warm));
      // (Its glow is laid evenly across colour; what lies in front then holds back blue, so deeper is richer.)
      // (Brighter deeper in, its oldest layers, so it reads as filled with light, not lit on its skin.)
      float em = 1.0 - exp(-uEmit * s.a * dsW * mix(0.35, 1.0, smoothstep(0.08, 0.45, warm)) * mix(2.2, 0.35, s.r));
      light += T * source * em;
      // Where two layers fused: a thin bright trace.
      if (layerPrev >= 0.0 && layer != layerPrev && s.a > 0.6) light += T * uChampagne * uTrace * (uInner + uSunIn * tl * phase);
      layerPrev = layer;
      // Small inclusions, in a few places.
      float sp = smoothstep(0.25, 0.85, s.b);
      light += T * uChampagne * uSpeck * sp * (0.6 + tl * phase);
      T *= stepT * (1.0 - 0.35 * sp);
      if (max(T.r, max(T.g, T.b)) < 0.01) break;
    }
    light /= 1.0 + 0.45 * max(light.r, max(light.g, light.b));
    // What lies beyond it, seen faintly through.
    // (What lies beyond, seen faintly through: the sky, or the lit ground round it, not the ground's shade.)
    vec3 dir = -V;
    vec3 beyond = mix(mix(uGround, uSkyHorizon, 0.6), skyOf(dir), smoothstep(-0.2, 0.05, dir.y)) * T * 0.4;

    vec3 sky = skyOf(reflect(-V, Nw));
    vec3 Hh = normalize(uLightDir + V);
    float nh = max(dot(Nw, Hh), 0.0);
    float spec = pow(nh, 70.0) * 0.16 + pow(nh, 500.0) * 0.7;
    vec3 outc = (1.0 - F) * (light + beyond) + F * sky * 0.9 + uSun * spec;
    gl_FragColor = vec4(outc, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

/** The grown Core's materials, for one built Core's mass volume: { mass, transmit, light, dispose() }. */
export function createGrownMaterials(volume, look = {}) {
  const Lk = { ...GROWN_LOOK, ...look }
  const texture = coreVolumeTexture(volume)
  const shared = {
    uLightDir: { value: new THREE.Vector3(...Lk.lightDir).normalize() },
    uSun: color(Lk.sun),
    uSky: color(Lk.sky),
    uGround: color(Lk.ground),
    uSkyHorizon: color(Lk.skyHorizon),
    uSkyZenith: color(Lk.skyZenith),
    uGlassLight: color(Lk.glassLight),
    uChampagne: color(Lk.champagne),
  }
  const mass = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      ...shared,
      uVolume: { value: texture },
      uMin: vec(volume.min),
      uSize: vec(volume.size),
      uMassGlass: vec(Lk.massGlass),
      uMassAmber: vec(Lk.massAmber),
      uHoney: color(Lk.honey),
      uInner: { value: Lk.inner },
      uSunIn: { value: Lk.sunIn },
      uTrace: { value: Lk.trace },
      uSpeck: { value: Lk.speck },
      uEmit: { value: Lk.emit },
    },
    vertexShader: MASS_VERTEX,
    fragmentShader: MASS_FRAGMENT,
    fog: true,
  })
  const sheetUniforms = () => ({
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    ...shared,
    uSheetOld: vec(Lk.sheetOld),
    uSheetYoung: vec(Lk.sheetYoung),
    uSheetAmber: vec(Lk.sheetAmber),
    uSheetGlow: { value: Lk.sheetGlow },
  })
  const transmit = new THREE.ShaderMaterial({
    uniforms: sheetUniforms(),
    vertexShader: SHEET_VERTEX,
    fragmentShader: SHEET_FRAGMENT,
    defines: { TRANSMIT_PASS: '' },
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    toneMapped: false,
  })
  const light = new THREE.ShaderMaterial({
    uniforms: sheetUniforms(),
    vertexShader: SHEET_VERTEX,
    fragmentShader: SHEET_FRAGMENT,
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  })
  return {
    mass,
    transmit,
    light,
    dispose() {
      texture.dispose()
      mass.dispose()
      transmit.dispose()
      light.dispose()
    },
  }
}
