import * as THREE from 'three'
import { coreVolumeTexture } from './coreMaterial'

/**
 * Study 36C: the accreted Core's material (lib/coreAccreted.js). ONE luminous glass, art-directed: lavender
 * glass whose matter is, here and there, concentrated into honey and champagne amber. Not two materials: the
 * same glass, more or less charged.
 *
 * From the nearest surface the view ray bends a little into it and is followed through its volume:
 *   - the glass: clear where thin, deepening to lavender and violet with thickness (more in older strata), and
 *     faintly luminous, so it reads as light held in glass rather than a lit surface
 *   - amber: where matter is concentrated it holds back blue and glows honey to champagne, more where the sun
 *     reaches it through the glass toward it
 *   - what is behind is seen through it, softened (`uScene`, lib/coreMaterial.js createCoreTransmission)
 *   - soft traces where strata fused; a few small inclusions
 *   - its surfaces: smooth; the sky by Fresnel, softly, and a soft highlight
 * Still: no movement, no iridescence, no signal.
 */

export const ACCRETED_LOOK = {
  // The glass's absorption per metre (linear rgb), old .. young, and amber's (at full concentration).
  glassOld: [0.95, 1.0, 0.24],
  glassYoung: [0.45, 0.48, 0.11],
  amber: [0.45, 1.25, 3.4],
  // Its own light: the glass's (faint lavender) and amber's (honey to champagne).
  glassLight: '#C9C0F2',
  glassGlow: 0.6,
  champagne: '#F2C46A',
  honey: '#E08A28',
  amberGlow: 3.0,
  inner: 0.42,
  sunIn: 0.85,
  trace: 0.3,
  speck: 0.9,
  // What is behind, softened (mip levels), and how far bent.
  soften: 1.4,
  bend: 0.05,
  sky: '#9A92CB',
  sun: '#E8E0F4',
  ground: '#504C80',
  skyHorizon: '#BBAFDB',
  skyZenith: '#6C64AF',
  lightDir: [-0.6, 0.42, -0.55],
}

/**
 * Study 36H's specimen: the same glass, clearer and richer. Its own light is mostly amber's; the lavender glass
 * barely glows (that read as cloudy and waxy), so it is clear, coloured by its thickness, and what is behind
 * is seen through it; amber deep honey, champagne where thin.
 */
export const SPECIMEN_LOOK = {
  glassOld: [0.78, 0.82, 0.2],
  glassYoung: [0.5, 0.54, 0.12],
  amber: [0.35, 1.05, 3.2],
  glassGlow: 0.12,
  champagne: '#F7D27E',
  honey: '#E68E22',
  amberGlow: 4.2,
  inner: 0.5,
  sunIn: 1.0,
  trace: 0.45,
  speck: 1.2,
  soften: 0.6,
  bend: 0.09,
}

const VERTEX = /* glsl */ `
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

const FRAGMENT = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uVolume;
  uniform sampler2D uScene;
  uniform vec2 uViewport;
  uniform vec3 uMin;
  uniform vec3 uSize;
  uniform vec3 uLightDir;
  uniform vec3 uSun;
  uniform vec3 uSky;
  uniform vec3 uGround;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uGlassOld;
  uniform vec3 uGlassYoung;
  uniform vec3 uAmber;
  uniform vec3 uGlassLight;
  uniform float uGlassGlow;
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  uniform float uAmberGlow;
  uniform float uInner;
  uniform float uSunIn;
  uniform float uTrace;
  uniform float uSpeck;
  uniform float uSoften;
  uniform float uBend;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vObjNormal;
  varying vec3 vObjRay;
  varying vec3 vLightObj;
  varying float vScale;
  #include <common>
  #include <fog_pars_fragment>

  vec3 skyOf(vec3 d) {
    vec3 s = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.7, d.y));
    return mix(uGround, s, smoothstep(-0.25, 0.05, d.y));
  }

  void main() {
    vec3 Nw = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float cosI = clamp(dot(Nw, V), 0.0, 1.0);
    float F = min(0.04 + 0.96 * pow(1.0 - cosI, 5.0), 0.28);

    vec3 D = normalize(vObjRay);
    vec3 R = refract(D, normalize(vObjNormal), 1.0 / 1.25);
    if (dot(R, R) < 1e-4) R = D;
    vec3 dirT = R / uSize + vec3(1e-6);
    vec3 q0 = (vObj - uMin) / uSize;
    vec3 tMax = max(-q0 / dirT, (vec3(1.0) - q0) / dirT);
    float L = clamp(min(min(tMax.x, tMax.y), tMax.z), 0.0, 4.0);
    const int STEPS = 72;
    float ds = L / float(STEPS);
    float dsW = ds * vScale;
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 lightT = vLightObj / uSize;
    float cosL = dot(-V, uLightDir);
    float phase = 0.6 + 0.4 * smoothstep(0.0, 1.0, cosL);

    vec3 T = vec3(1.0);
    vec3 light = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 q = q0 + dirT * (ds * (float(i) + jit));
      vec4 s = texture(uVolume, q);
      if (s.a < 0.02) continue;
      float c = s.g;
      vec3 sigma = (mix(uGlassOld, uGlassYoung, s.r) + uAmber * c) * s.a;
      vec3 stepT = exp(-sigma * dsW);
      // The sun reaching here through the glass toward it.
      vec3 tl = vec3(1.0);
      for (int k = 1; k <= 2; k++) {
        vec4 sl = texture(uVolume, q + lightT * (0.09 * float(k)));
        tl *= exp(-(mix(uGlassOld, uGlassYoung, sl.r) + uAmber * sl.g) * sl.a * 0.09 * vScale);
      }
      vec3 lit = uInner + uSunIn * tl * phase;
      // Its own light: faint lavender in the glass; honey to champagne where matter is concentrated.
      vec3 amberC = mix(uChampagne, uHoney, smoothstep(0.35, 0.9, c));
      float emG = uGlassGlow * (1.0 - c);
      float emA = uAmberGlow * c;
      vec3 src = (uGlassLight * emG * (0.4 * uSky + 0.5 * uSun * tl * phase) + amberC * emA * lit) / max(emG + emA, 1e-3);
      float em = 1.0 - exp(-(emG + emA) * s.a * dsW);
      light += T * src * em;
      // Soft traces where strata fused, and small inclusions.
      light += T * uChampagne * lit * (uTrace * smoothstep(0.1, 0.5, s.b) * dsW * 6.0 + uSpeck * smoothstep(0.6, 0.95, s.b) * 0.2);
      T *= stepT;
      if (max(T.r, max(T.g, T.b)) < 0.01) break;
    }
    light /= 1.0 + 0.4 * max(light.r, max(light.g, light.b));

    // What is behind, seen through it, softened and a little bent.
    vec2 uv = gl_FragCoord.xy / uViewport;
    vec3 Nv = normalize((viewMatrix * vec4(Nw, 0.0)).xyz);
    vec2 off = -Nv.xy * uBend;
    vec3 behind = textureLod(uScene, clamp(uv + off, vec2(0.002), vec2(0.998)), uSoften).rgb;

    vec3 sky = skyOf(reflect(-V, Nw));
    vec3 Hh = normalize(uLightDir + V);
    float nh = max(dot(Nw, Hh), 0.0);
    float spec = pow(nh, 45.0) * 0.12 + pow(nh, 260.0) * 0.45;
    vec3 outc = (1.0 - F) * (light + behind * T) + F * sky * 0.85 + uSun * spec;
    gl_FragColor = vec4(outc, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

const color = (hex) => ({ value: new THREE.Color(hex) })
const vec = (v) => ({ value: new THREE.Vector3(...v) })

/** The accreted Core's material for one built Core's volume. It looks through `uScene` (createCoreTransmission). */
export function createAccretedMaterial(volume, look = {}) {
  const Lk = { ...ACCRETED_LOOK, ...look }
  const texture = coreVolumeTexture(volume)
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uVolume: { value: texture },
      uScene: { value: null },
      uViewport: { value: new THREE.Vector2(1, 1) },
      uMin: vec(volume.min),
      uSize: vec(volume.size),
      uLightDir: { value: new THREE.Vector3(...Lk.lightDir).normalize() },
      uSun: color(Lk.sun),
      uSky: color(Lk.sky),
      uGround: color(Lk.ground),
      uSkyHorizon: color(Lk.skyHorizon),
      uSkyZenith: color(Lk.skyZenith),
      uGlassOld: vec(Lk.glassOld),
      uGlassYoung: vec(Lk.glassYoung),
      uAmber: vec(Lk.amber),
      uGlassLight: color(Lk.glassLight),
      uGlassGlow: { value: Lk.glassGlow },
      uChampagne: color(Lk.champagne),
      uHoney: color(Lk.honey),
      uAmberGlow: { value: Lk.amberGlow },
      uInner: { value: Lk.inner },
      uSunIn: { value: Lk.sunIn },
      uTrace: { value: Lk.trace },
      uSpeck: { value: Lk.speck },
      uSoften: { value: Lk.soften },
      uBend: { value: Lk.bend },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    fog: true,
  })
  const dispose = material.dispose.bind(material)
  material.dispose = () => {
    texture.dispose()
    dispose()
  }
  return material
}
