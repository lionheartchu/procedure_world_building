import * as THREE from 'three'

/**
 * C01 (docs/51-core-spatial-morphology.md): the material of the Core studies' formations (lib/coreSite.js), the
 * Core's glass (lib/coreMaterial.js) turned to layered ice and mineral, with nothing warm in it. From its nearest
 * surface the view ray bends in (ice, index 1.31) and is followed through its volume:
 *   - band by band, from the table it was built with: clear bands lavender and nearly clear, milky ones pearl
 *     (they scatter), lilac mineral ones deeper and rose, thin dust lines dense; faint laminae within each
 *   - colour by what its thickness absorbs, light by what it scatters (the sun through the matter toward it, and
 *     the sky): thin edges and ledges glow lit from behind, thick parts deepen
 *   - each band's edge an inner face: it holds back and scatters a little, and glints where it turns the sun
 *   - its foot clouded with sediment where it meets the ground
 *   - what is behind it seen through it, bent, from the scene drawn without it (createCoreTransmission)
 * Only the solid the ray first meets is followed: once out of it, what is behind is seen. Nothing in it moves
 * or emits: it is lit, not lighting.
 */
export const CORE_SITE_LOOK = {
  absYoung: [0.55, 0.85, 0.25],
  absOld: [1.0, 1.4, 0.45],
  absTint: [0.7, 1.6, 0.6],
  glassLight: '#D8D2F6',
  milkLight: '#F1EDFB',
  tintLight: '#E7CBEA',
  seamLight: '#F4EEFA',
  sky: '#9A92CB',
  sun: '#E8E0F4',
  ground: '#504C80',
  skyHorizon: '#BBAFDB',
  skyZenith: '#6C64AF',
  lightDir: [-0.6, 0.42, -0.55],
  /** Absorption's scale; haze in clear matter and milk's scattering (per metre); the sun's gain inside. */
  density: 1.3,
  haze: 0.06,
  milk: 2.8,
  sunGain: 2.2,
  /** Inner faces: how much each scatters, and its glints. */
  sheet: 0.02,
  sparkle: 2.5,
  sparkleTight: 220,
  /** Refraction: how far beyond its exit what is behind is looked for (m), its colours' split, how frosted old
   *  surfaces are (mip levels of what is behind). */
  reach: 0.7,
  dispersion: 0.03,
  satin: 2.4,
  /** How high its foot is clouded (m); how far a ray is followed inside (m). */
  foot: 0.25,
  path: 4.0,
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
  uniform mat4 modelMatrix;
  uniform mat4 projectionMatrix;
  uniform vec3 uMin;
  uniform vec3 uSize;
  uniform vec3 uLightDir;
  uniform vec3 uSun;
  uniform vec3 uSky;
  uniform vec3 uGround;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uAbsYoung;
  uniform vec3 uAbsOld;
  uniform vec3 uAbsTint;
  uniform vec3 uGlassLight;
  uniform vec3 uMilkLight;
  uniform vec3 uTintLight;
  uniform vec3 uSeamLight;
  uniform float uDensity;
  uniform float uHaze;
  uniform float uMilk;
  uniform float uSunGain;
  uniform float uSheet;
  uniform float uSparkle;
  uniform float uSparkleTight;
  uniform float uReach;
  uniform float uDispersion;
  uniform float uSatin;
  uniform float uFoot;
  uniform float uPath;
  uniform vec4 uBands[96];
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vObjNormal;
  varying vec3 vObjRay;
  varying vec3 vLightObj;
  varying float vScale;
  #include <common>
  #include <fog_pars_fragment>

  vec4 bandAt(float G) { return uBands[int(clamp(floor(G), 0.0, 95.0))]; }

  vec3 skyOf(vec3 d) {
    vec3 s = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.7, d.y));
    return mix(uGround, s, smoothstep(-0.25, 0.05, d.y));
  }
  vec2 screenOf(vec3 w) {
    vec4 c = projectionMatrix * viewMatrix * vec4(w, 1.0);
    return c.xy / max(c.w, 1e-3) * 0.5 + 0.5;
  }
  vec3 sceneAt(vec2 uv, float lod) {
    return textureLod(uScene, clamp(uv, vec2(0.002), vec2(0.998)), lod).rgb;
  }
  vec3 gradOf(vec3 q, vec3 e, int ch) {
    vec3 g = vec3(
      texture(uVolume, q + vec3(e.x, 0.0, 0.0))[ch] - texture(uVolume, q - vec3(e.x, 0.0, 0.0))[ch],
      texture(uVolume, q + vec3(0.0, e.y, 0.0))[ch] - texture(uVolume, q - vec3(0.0, e.y, 0.0))[ch],
      texture(uVolume, q + vec3(0.0, 0.0, e.z))[ch] - texture(uVolume, q - vec3(0.0, 0.0, e.z))[ch]
    );
    return g / (2.0 * e * uSize);
  }

  void main() {
    vec3 N = normalize(vObjNormal);
    vec3 Nw = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    float cosI = clamp(dot(Nw, V), 0.0, 1.0);
    float F = 0.03 + 0.97 * pow(1.0 - cosI, 5.0);

    vec3 D = normalize(vObjRay);
    vec3 R = refract(D, N, 1.0 / 1.31);
    if (dot(R, R) < 1e-4) R = D;
    vec3 dirT = R / uSize + vec3(1e-6);
    vec3 q0 = (vObj - uMin) / uSize;
    vec3 tMax = max(-q0 / dirT, (vec3(1.0) - q0) / dirT);
    float L = clamp(min(min(tMax.x, tMax.y), tMax.z), 0.0, uPath);
    const int STEPS = 36;
    float ds = L / float(STEPS);
    float dsW = ds * vScale;
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 lightT = vLightObj / uSize;
    float c = dot(-V, uLightDir);
    float g = 0.5;
    float phase = 0.55 + 0.18 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
    vec3 e = 1.0 / vec3(textureSize(uVolume, 0));
    vec3 Hin = normalize(vLightObj - R);

    vec3 T = vec3(1.0);
    vec3 glow = vec3(0.0);
    vec3 spark = vec3(0.0);
    float tLast = -1.0;
    float lvPrev = -1.0;
    for (int i = 0; i < STEPS; i++) {
      float t = ds * (float(i) + jit);
      vec3 q = q0 + dirT * t;
      vec4 s = texture(uVolume, q);
      if (s.a < 0.02) {
        if (tLast >= 0.0 && t - tLast > 0.3) break;
        lvPrev = -1.0;
        continue;
      }
      if (s.a > 0.5) tLast = t;
      vec4 b = bandAt(s.g);
      float lam = fract(s.g * 3.0);
      float foot = 1.0 - smoothstep(0.0, uFoot, s.b);
      float milk = b.y * (0.7 + 0.6 * smoothstep(0.3, 0.7, lam)) + 0.45 * foot;
      vec3 sa = mix(mix(uAbsOld, uAbsYoung, smoothstep(0.1, 0.9, s.r)), uAbsTint, b.z * 0.85) * b.x * uDensity;
      float ss = uHaze + uMilk * milk;
      vec3 ext = (sa + ss) * s.a;
      vec3 stepT = exp(-ext * dsW);
      // The sun reaching this point, through the matter toward it.
      vec3 tl = vec3(1.0);
      for (int k = 1; k <= 2; k++) {
        vec4 sl = texture(uVolume, q + lightT * (0.16 * float(k)));
        vec4 bl = bandAt(sl.g);
        tl *= exp(-(uAbsYoung * bl.x * uDensity + uHaze + uMilk * bl.y) * sl.a * 0.16 * vScale);
      }
      vec3 Li = uSun * uSunGain * tl * phase + uSky * 0.6;
      vec3 alb = mix(mix(uGlassLight, uMilkLight, clamp(milk, 0.0, 1.0)), uTintLight, b.z * 0.65);
      alb = mix(alb, uGround * 1.8, foot * 0.3);
      glow += T * alb * Li * (ss * s.a / max(ext, vec3(1e-4))) * (1.0 - stepT);
      // A band's edge crossed: an inner face.
      float lv = s.g;
      if (lvPrev >= 0.0 && floor(lv) != floor(lvPrev)) {
        float n = min(abs(floor(lv) - floor(lvPrev)), 3.0);
        vec3 gr = gradOf(q, e, 1);
        float gl = length(gr);
        vec3 nf = gl > 1e-4 ? gr / gl : -R;
        float spec = pow(abs(dot(nf, Hin)), uSparkleTight);
        spark += T * tl * uSun * spec * uSparkle * n;
        float sheet = min(uSheet * n, 0.3);
        glow += T * uSeamLight * Li * sheet;
        T *= 1.0 - sheet;
      }
      lvPrev = lv;
      T *= stepT;
      if (max(T.r, max(T.g, T.b)) < 0.01) break;
    }

    vec4 s0 = texture(uVolume, q0 + dirT * 0.03);
    float young = smoothstep(0.3, 0.9, s0.r);
    float lod = (1.0 - young) * uSatin;

    vec2 uv0 = gl_FragCoord.xy / uViewport;
    vec3 behind = sceneAt(uv0, lod);
    if (tLast >= 0.0) {
      float ta = tLast;
      float tb = tLast + ds;
      for (int k = 0; k < 4; k++) {
        float tm = 0.5 * (ta + tb);
        if (texture(uVolume, q0 + dirT * tm).a > 0.5) ta = tm; else tb = tm;
      }
      vec3 qe = q0 + dirT * ta;
      vec3 ga = gradOf(qe, e * 2.5, 3);
      vec3 nOut = length(ga) > 1e-4 ? -normalize(ga) : R;
      vec3 nOutW = normalize(mat3(modelMatrix) * nOut);
      vec3 RW = normalize(mat3(modelMatrix) * R);
      vec3 exitW = (modelMatrix * vec4(vObj + R * ta, 1.0)).xyz;
      vec3 back = reflect(RW, nOutW);
      vec3 inner = (skyOf(back) * 1.15 + uSun * pow(max(dot(back, uLightDir), 0.0), 40.0) * 2.0) * sqrt(T);
      vec3 outD = refract(RW, -nOutW, 1.31);
      if (dot(outD, outD) < 1e-4) {
        behind = inner;
      } else {
        float Fe = 0.03 + 0.97 * pow(1.0 - clamp(dot(outD, nOutW), 0.0, 1.0), 5.0);
        vec2 uvB = screenOf(exitW + outD * uReach * vScale);
        vec2 off = clamp(uvB - uv0, vec2(-0.25), vec2(0.25));
        vec3 seen = vec3(
          sceneAt(uv0 + off * (1.0 + uDispersion), lod).r,
          sceneAt(uv0 + off, lod).g,
          sceneAt(uv0 + off * (1.0 - uDispersion), lod).b
        );
        behind = mix(seen, inner, Fe);
      }
    }

    vec3 Rr = reflect(-V, Nw);
    vec3 sky = skyOf(Rr);
    vec3 Hh = normalize(uLightDir + V);
    float nh = max(dot(Nw, Hh), 0.0);
    float glint = pow(nh, mix(260.0, 900.0, young)) * mix(0.5, 1.4, young) + pow(nh, 40.0) * 0.03;
    glow /= 1.0 + 0.9 * max(glow.r, max(glow.g, glow.b));
    vec3 outc = (1.0 - F) * (behind * T + glow + spark) + F * sky * mix(0.7, 0.95, young) + uSun * glint;
    gl_FragColor = vec4(outc, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

/** The volume (half floats: age, layer coordinate, height above ground, inside) as a 3D texture. */
function volumeTexture(volume) {
  const [nx, ny, nz] = volume.dims
  const tex = new THREE.Data3DTexture(volume.data, nx, ny, nz)
  tex.format = THREE.RGBAFormat
  tex.type = THREE.HalfFloatType
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}

const color = (hex) => ({ value: new THREE.Color(hex) })
const vec = (v) => ({ value: new THREE.Vector3(...v) })

/** A formation's material, for its volume and band table. Drawn opaque: what is behind comes through `uScene`. */
export function createCoreSiteMaterial(volume, bands, look = {}) {
  const Lk = { ...CORE_SITE_LOOK }
  for (const [k, v] of Object.entries(look ?? {})) if (v !== undefined && v !== null) Lk[k] = v
  const texture = volumeTexture(volume)
  const table = []
  for (let k = 0; k < 96; k++) table.push(new THREE.Vector4(bands[k * 4], bands[k * 4 + 1], bands[k * 4 + 2], bands[k * 4 + 3]))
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
      uAbsYoung: vec(Lk.absYoung),
      uAbsOld: vec(Lk.absOld),
      uAbsTint: vec(Lk.absTint),
      uGlassLight: color(Lk.glassLight),
      uMilkLight: color(Lk.milkLight),
      uTintLight: color(Lk.tintLight),
      uSeamLight: color(Lk.seamLight),
      uDensity: { value: Lk.density },
      uHaze: { value: Lk.haze },
      uMilk: { value: Lk.milk },
      uSunGain: { value: Lk.sunGain },
      uSheet: { value: Lk.sheet },
      uSparkle: { value: Lk.sparkle },
      uSparkleTight: { value: Lk.sparkleTight },
      uReach: { value: Lk.reach },
      uDispersion: { value: Lk.dispersion },
      uSatin: { value: Lk.satin },
      uFoot: { value: Lk.foot },
      uPath: { value: Lk.path },
      uBands: { value: table },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    fog: true,
    side: THREE.FrontSide,
  })
  const dispose = material.dispose.bind(material)
  material.dispose = () => {
    texture.dispose()
    dispose()
  }
  return material
}
