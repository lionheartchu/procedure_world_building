import * as THREE from 'three'

/**
 * Study 36 (docs/36-core-mature.md): the Core's material, cast glass and amber, clear, with its history inside.
 *
 * What makes glass and gems clear is optical, not colour: what is behind them is seen through them, bent; their
 * colour comes from what their thickness absorbs; and they sparkle, where light meets their inner faces and
 * comes back. So, from the Core's nearest surface, its view ray bends into the glass (index 1.5) and is followed
 * through the whole of its history volume (lib/core.js):
 *   - refraction: bent again where it leaves (its normal from the volume), it meets what was behind, sampled
 *     from the scene as drawn without the Core (`uScene`, createCoreTransmission): horizon, ground and membranes
 *     behind are seen through it, shifted and magnified; split a little by colour at its strongest bends
 *     (dispersion), a glass's fire
 *   - colour by absorption, channel by channel (Beer–Lambert): lavender glass almost clear where thin and violet
 *     where thick; the old body deeper; amber champagne, then honey with thickness
 *   - clear: little haze. Amber scatters, the sun reaching it through the matter toward the sun, so it glows
 *     honey from inside, most when backlit
 *   - brilliance: past the critical angle the ray cannot leave (total internal reflection) and shows the sky and
 *     sun it meets going back, deepened by the glass
 *   - sparkle: a seam is an inner face, counted where a step crosses one; where one turns the sun toward the eye,
 *     a small glint inside
 *   - its surface: the sky by Fresnel and the sun as sharp glints; polished where new, satin where old (what is
 *     behind seen softened)
 * Nothing in it emits or moves: it is lit, not lighting. No signal, no flow.
 */

/** Colours (sRGB), absorption (per metre, linear rgb) and strengths. `look` overrides any (the Habitat passes its light and sky). */
export const CORE_LOOK = {
  absYoung: [0.62, 0.6, 0.14],
  absOld: [1.5, 1.42, 0.34],
  absRose: [0.8, 1.45, 0.75],
  absAmber: [0.28, 0.95, 4.6],
  glassLight: '#D8D2F6',
  amberLight: '#FFDDA8',
  seamLight: '#F4E6D6',
  sky: '#9A92CB',
  sun: '#E8E0F4',
  ground: '#504C80',
  skyHorizon: '#BBAFDB',
  skyZenith: '#6C64AF',
  lightDir: [-0.6, 0.42, -0.55],
  /** Absorption's scale; haze in clear glass and in amber (per metre); warm matter's strength; the sun's gain inside. */
  density: 1.0,
  haze: 0.06,
  amberHaze: 4.0,
  warmth: 1.2,
  sunGain: 2.2,
  /** Inner faces (seams): how much each one crossed scatters, and its glints (how bright, how tight). */
  sheet: 0.012,
  sparkle: 7.0,
  sparkleTight: 260,
  /** Refraction: how far beyond its exit what is behind is looked for (metres), its colours' split, and how
   *  frosted old surfaces are (mip levels of what is behind). */
  reach: 1.4,
  dispersion: 0.05,
  satin: 1.2,
  /** (Off unless a look asks: Study 38's specimen.) Light within the amber; needles of gold in some of it, their
   *  cell, width and how many; dark specks; how golden inner faces turn in warm matter; how glossy the face is. */
  amberGlow: 0,
  needles: 0,
  needleLight: '#FFD37A',
  needleCell: 0.035,
  needleWidth: 0.004,
  needleDensity: 0.2,
  specks: 0,
  seamGold: 0,
  gloss: 1,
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
    // The view ray and the sun in the Core's own space (it is turned and scaled uniformly).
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
  uniform vec3 uAbsRose;
  uniform vec3 uAbsAmber;
  uniform vec3 uGlassLight;
  uniform vec3 uAmberLight;
  uniform vec3 uSeamLight;
  uniform float uDensity;
  uniform float uHaze;
  uniform float uAmberHaze;
  uniform float uWarmth;
  uniform float uSunGain;
  uniform float uSheet;
  uniform float uSparkle;
  uniform float uSparkleTight;
  uniform float uReach;
  uniform float uDispersion;
  uniform float uSatin;
  uniform float uAmberGlow;
  uniform float uNeedles;
  uniform vec3 uNeedleLight;
  uniform float uNeedleCell;
  uniform float uNeedleWidth;
  uniform float uNeedleDensity;
  uniform float uSpecks;
  uniform float uSeamGold;
  uniform float uGloss;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vObj;
  varying vec3 vObjNormal;
  varying vec3 vObjRay;
  varying vec3 vLightObj;
  varying float vScale;
  #include <common>
  #include <fog_pars_fragment>

  float hash11(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Needles of gold in a domain (as in rutilated amber and quartz): lines along a direction of the domain's own,
  // mostly upward, in a grid of cells across it, each needle of its own length. Found against the step's whole
  // segment (p0 to p1, metres), so they are drawn as lines however long the steps are.
  float needlesOn(vec3 p0, vec3 p1, float dom) {
    vec3 nd = normalize(vec3(hash11(dom * 3.1) - 0.5, 1.3, hash11(dom * 5.7) - 0.5));
    vec3 a1 = normalize(cross(nd, vec3(0.31, 0.17, 0.93)));
    vec3 a2 = cross(nd, a1);
    vec2 s0 = vec2(dot(p0, a1), dot(p0, a2)) / uNeedleCell;
    vec2 s1 = vec2(dot(p1, a1), dot(p1, a2)) / uNeedleCell;
    vec2 base = floor(0.5 * (s0 + s1));
    vec2 ba = s1 - s0;
    float bb = max(dot(ba, ba), 1e-6);
    float best = 0.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec2 ci = base + vec2(float(i), float(j));
      if (hash12(ci + dom * 17.31) > uNeedleDensity) continue;
      vec2 np = ci + 0.5 + (vec2(hash12(ci + 3.3), hash12(ci + 7.7)) - 0.5) * 0.8;
      float h = clamp(dot(np - s0, ba) / bb, 0.0, 1.0);
      float dd = length(np - (s0 + ba * h)) * uNeedleCell;
      float al = dot(mix(p0, p1, h), nd) + hash12(ci + 9.2) * 2.0;
      float len = mix(0.05, 0.16, hash12(ci + 5.1));
      float f = mod(al, 0.24);
      float seg = smoothstep(0.0, 0.012, f) * (1.0 - smoothstep(len - 0.012, len, f));
      best = max(best, exp(-dd * dd / (uNeedleWidth * uNeedleWidth)) * seg * (0.6 + 0.8 * hash12(ci + 1.9)));
    }
    return best;
  }
  // A dark speck, now and then, in the cell the step's middle is in.
  float speckOn(vec3 p0, vec3 p1) {
    vec3 m = 0.5 * (p0 + p1);
    vec3 ci = floor(m / 0.07);
    if (hash13(ci + 4.4) > 0.12) return 0.0;
    vec3 c = (ci + 0.2 + 0.6 * vec3(hash13(ci + 1.1), hash13(ci + 2.2), hash13(ci + 3.3))) * 0.07;
    float r = mix(0.004, 0.011, hash13(ci + 5.5));
    vec3 ba = p1 - p0;
    float h = clamp(dot(c - p0, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    float d = length(p0 + ba * h - c);
    return 1.0 - smoothstep(r * 0.6, r, d);
  }

  vec3 absorbs(vec4 s, float h, float wa) {
    vec3 a = mix(uAbsOld, uAbsYoung, smoothstep(0.05, 0.95, s.r));
    a *= 0.7 + 0.6 * h;
    a = mix(a, uAbsRose, step(0.72, h) * 0.5);
    return mix(a, uAbsAmber, wa);
  }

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

  // A channel's gradient in the Core's own space (per metre).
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
    float F = 0.04 + 0.96 * pow(1.0 - cosI, 5.0);

    // Into the glass, bent, and through the whole of the Core's volume.
    vec3 D = normalize(vObjRay);
    vec3 R = refract(D, N, 1.0 / 1.5);
    if (dot(R, R) < 1e-4) R = D;
    vec3 dirT = R / uSize + vec3(1e-6);
    vec3 q0 = (vObj - uMin) / uSize;
    vec3 tMax = max(-q0 / dirT, (vec3(1.0) - q0) / dirT);
    float L = clamp(min(min(tMax.x, tMax.y), tMax.z), 0.0, 6.0);
    const int STEPS = 48;
    float ds = L / float(STEPS);
    float dsW = ds * vScale;
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 lightT = vLightObj / uSize;
    float c = dot(-V, uLightDir);
    float g = 0.45;
    float phase = 0.6 + 0.14 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
    vec3 e = 1.0 / vec3(textureSize(uVolume, 0));
    // Toward the eye and toward the sun, inside: an inner face turns the sun to the eye about their half.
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
      if (s.a < 0.02) { lvPrev = -1.0; continue; }
      if (s.a > 0.5) tLast = t;
      float lv = s.g * 16.0;
      float h = hash11(floor(lv));
      float wa = clamp(s.b * uWarmth, 0.0, 1.0);
      vec3 sa = absorbs(s, h, wa) * uDensity;
      float ss = uHaze * (0.4 + 0.6 * (1.0 - s.r)) + uAmberHaze * wa * (1.0 - 0.6 * s.r);
      vec3 ext = (sa + ss) * s.a;
      vec3 stepT = exp(-ext * dsW);
      // The sun reaching this point, through the matter toward it.
      vec3 tl = vec3(1.0);
      for (int k = 1; k <= 3; k++) {
        vec4 sl = texture(uVolume, q + lightT * (0.12 * float(k)));
        float wl = clamp(sl.b * uWarmth, 0.0, 1.0);
        tl *= exp(-(absorbs(sl, 0.5, wl) * uDensity + uHaze + uAmberHaze * wl) * sl.a * 0.12 * vScale);
      }
      vec3 Li = uSun * uSunGain * tl * phase + uSky * 0.5;
      vec3 alb = mix(uGlassLight, uAmberLight, wa);
      glow += T * alb * Li * (ss * s.a / max(ext, vec3(1e-4))) * (1.0 - stepT);
      // (A specimen's amber: light within it, a little exaggerated, brighter where the sun reaches it; needles of
      // gold and dark specks in some of it.)
      if (uAmberGlow > 0.0 && wa > 0.01) glow += T * uAmberLight * wa * uAmberGlow * (0.35 + 0.9 * (tl.r + tl.g) * 0.5) * dsW * s.a;
      if ((uNeedles > 0.0 || uSpecks > 0.0) && wa > 0.4 && s.a > 0.5) {
        vec3 pa = uMin + (q - dirT * (0.5 * ds)) * uSize;
        vec3 pb = uMin + (q + dirT * (0.5 * ds)) * uSize;
        float dom = floor(lv);
        if (uNeedles > 0.0 && hash11(dom * 7.7) < 0.3) glow += T * uNeedleLight * needlesOn(pa, pb, dom) * uNeedles * smoothstep(0.45, 0.8, wa);
        if (uSpecks > 0.0) T *= 1.0 - speckOn(pa, pb) * uSpecks * vec3(0.55, 0.62, 0.8);
      }
      // Inner faces crossed in this step (where domains, shells, laminae and parts meet): each holds back and
      // scatters a little, and where it faces between the sun and the eye it glints.
      if (lvPrev >= 0.0 && floor(lv) != floor(lvPrev)) {
        float n = min(abs(floor(lv) - floor(lvPrev)), 3.0);
        vec3 gr = gradOf(q, e, 1);
        float gl = length(gr);
        vec3 nf = gl > 1e-4 ? gr / gl : -R;
        float spec = pow(abs(dot(nf, Hin)), uSparkleTight);
        spark += T * tl * uSun * spec * uSparkle * n;
        float sheet = min(uSheet * n, 0.3);
        glow += T * mix(mix(uGlassLight, uSeamLight, wa), uNeedleLight * 1.5, wa * uSeamGold) * Li * sheet * (1.0 + 2.0 * wa * uSeamGold);
        T *= 1.0 - sheet;
      }
      lvPrev = lv;
      T *= stepT;
      if (max(T.r, max(T.g, T.b)) < 0.01) break;
    }

    // Its surface: polished where new, satin where old.
    vec4 s0 = texture(uVolume, q0 + dirT * 0.03);
    float young = smoothstep(0.3, 0.9, s0.r);
    float lod = (1.0 - young) * uSatin;

    // Where the ray leaves: what is behind, bent again as it leaves; or, past the critical angle, turned back
    // inside (total internal reflection), seen as the sky and sun it leaves toward then.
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
      vec3 inner = (skyOf(back) * 1.25 + uSun * (pow(max(dot(back, uLightDir), 0.0), 40.0) * 2.5 + pow(max(dot(back, uLightDir), 0.0), 400.0) * 6.0)) * sqrt(T);
      vec3 outD = refract(RW, -nOutW, 1.5);
      if (dot(outD, outD) < 1e-4) {
        behind = inner;
      } else {
        float Fe = 0.04 + 0.96 * pow(1.0 - clamp(dot(outD, nOutW), 0.0, 1.0), 5.0);
        vec2 uvB = screenOf(exitW + outD * uReach * vScale);
        vec2 off = clamp(uvB - uv0, vec2(-0.3), vec2(0.3));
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
    float glint = (pow(nh, mix(380.0, 1400.0, young)) * mix(2.0, 5.0, young) + pow(nh, 60.0) * 0.05) * uGloss;
    // (Its own light eased toward a knee, so its brightest stays a glow, never a white sheet.)
    glow /= 1.0 + 0.9 * max(glow.r, max(glow.g, glow.b));
    vec3 outc = (1.0 - F) * (behind * T + glow + spark) + F * sky * mix(0.75, 1.0, young) * mix(0.55, 1.0, uGloss) + uSun * glint;
    gl_FragColor = vec4(outc, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

/** The history volume as a 3D texture. */
export function coreVolumeTexture(volume) {
  const [nx, ny, nz] = volume.dims
  const tex = new THREE.Data3DTexture(volume.data, nx, ny, nz)
  tex.format = THREE.RGBAFormat
  tex.type = THREE.UnsignedByteType
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}

const color = (hex) => ({ value: new THREE.Color(hex) })
const vec = (v) => ({ value: new THREE.Vector3(...v) })

/**
 * The Core's material, for one built Core's volume (lib/core.js buildCore). It is drawn as an opaque body: what
 * is behind it comes through `uScene`, the scene drawn without it each frame (CoreTransmission).
 */
export function createCoreMaterial(volume, look = {}) {
  const Lk = { ...CORE_LOOK, ...look }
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
      uAbsYoung: vec(Lk.absYoung),
      uAbsOld: vec(Lk.absOld),
      uAbsRose: vec(Lk.absRose),
      uAbsAmber: vec(Lk.absAmber),
      uGlassLight: color(Lk.glassLight),
      uAmberLight: color(Lk.amberLight),
      uSeamLight: color(Lk.seamLight),
      uDensity: { value: Lk.density },
      uHaze: { value: Lk.haze },
      uAmberHaze: { value: Lk.amberHaze },
      uWarmth: { value: Lk.warmth },
      uSunGain: { value: Lk.sunGain },
      uSheet: { value: Lk.sheet },
      uSparkle: { value: Lk.sparkle },
      uSparkleTight: { value: Lk.sparkleTight },
      uReach: { value: Lk.reach },
      uDispersion: { value: Lk.dispersion },
      uSatin: { value: Lk.satin },
      uAmberGlow: { value: Lk.amberGlow },
      uNeedles: { value: Lk.needles },
      uNeedleLight: color(Lk.needleLight),
      uNeedleCell: { value: Lk.needleCell },
      uNeedleWidth: { value: Lk.needleWidth },
      uNeedleDensity: { value: Lk.needleDensity },
      uSpecks: { value: Lk.specks },
      uSeamGold: { value: Lk.seamGold },
      uGloss: { value: Lk.gloss },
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

/**
 * What is behind the Core, for its refraction: the scene drawn without it into a half-size target (with mips,
 * for its satin), before each frame, while it is in view. Call `render` from a frame callback that runs before
 * the frame is drawn.
 */
export function createCoreTransmission() {
  const target = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType,
    depthBuffer: true,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  })
  const size = new THREE.Vector2()
  const frustum = new THREE.Frustum()
  const viewProj = new THREE.Matrix4()
  const sphere = new THREE.Sphere()
  return {
    target,
    render(gl, scene, camera, mesh) {
      const material = mesh.material
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld)
      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(viewProj)
      if (!frustum.intersectsSphere(sphere)) return
      gl.getDrawingBufferSize(size)
      const w = Math.max(2, Math.floor(size.x / 2))
      const h = Math.max(2, Math.floor(size.y / 2))
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      const was = mesh.visible
      mesh.visible = false
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(prev)
      mesh.visible = was
      material.uniforms.uScene.value = target.texture
      material.uniforms.uViewport.value.copy(size)
    },
    dispose() {
      target.dispose()
    },
  }
}

/** Clay (`clay`) or silhouette, for judging its form without its material. */
export function createCoreNeutral(mode) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(mode === 'clay' ? '#ECE8F2' : '#2E2A3E') },
      uShade: { value: mode === 'clay' ? 1 : 0 },
      uLightDir: { value: new THREE.Vector3(...CORE_LOOK.lightDir).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      void main() {
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uShade;
      uniform vec3 uLightDir;
      varying vec3 vNormalW;
      void main() {
        vec3 n = normalize(vNormalW);
        float key = max(dot(n, normalize(vec3(-0.5, 0.75, 0.45))), 0.0);
        float fill = 0.5 + 0.5 * n.y;
        float l = mix(1.0, 0.42 + 0.4 * key + 0.22 * fill, uShade);
        gl_FragColor = vec4(uColor * l, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}
