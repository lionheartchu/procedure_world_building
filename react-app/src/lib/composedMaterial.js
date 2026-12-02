import * as THREE from 'three'

/**
 * Study 37's glass (lib/coreComposition.js), Study B's optics carried onto the composed meshes.
 *
 * The meshes give the faces exactly (each layer a band from Study A); the bake gives the inside: the union's
 * signed distance, which layer is nearest and how far through it, where two layers meet, the honey and grains
 * each layer carries, how much glass lies toward the light. A face lying within another layer is not drawn,
 * so where layers overlap they read as one fused glass. From each face drawn, the eye's ray refracts in and
 * crosses the glass, the air between layers and the glass again, as the bake says, and leaves into the scene.
 *
 * The material, after Seaform and C01 together: clear lavender glass, undisturbed for the most part, a little
 * deeper in older layers; honey only where a layer carries it, in its middle under a clear skin, its edges
 * broken by noise, lit from within, a fine golden crackle in it; grains settled along a layer's middle and a
 * few seed bubbles, only where a layer holds them; a fine golden seam where two layers have fused. The detail
 * is drawn in the shader, so it is as sharp as the pixels; the bake only says where.
 */

export const COMPOSED_LOOK = {
  lavSigma: [0.3, 0.52, 0.11],
  amberSigma: [2.6, 5.6, 12.5],
  honey: '#FFA126',
  champagne: '#FFD670',
  deepAmber: '#B8480C',
  gold: '#FFC54A',
  grain: '#FFE9B0',
  glow: 6.4,
  litFalloff: 2.4,
  crackle: 1.8,
  cells: 15,
  seamGlow: 3.2,
  grains: 1.5,
  bubbles: 0.08,
  ior: 1.35,
  iorOut: 1.05,
}

/** The bake as two volumes the shaders sample. */
export function createBakeTextures(bake) {
  const make = (data) => {
    const t = new THREE.Data3DTexture(data, bake.dims[0], bake.dims[1], bake.dims[2])
    t.format = THREE.RGBAFormat
    t.type = THREE.UnsignedByteType
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping
    t.unpackAlignment = 1
    t.needsUpdate = true
    return t
  }
  // Voxel i's value is at box + voxel × i; in the texture its texel's centre is at (i + 0.5) / dims.
  const v = bake.voxel
  return {
    shape: make(bake.shape),
    matter: make(bake.matter),
    boxMin: new THREE.Vector3(bake.box[0] - v / 2, bake.box[1] - v / 2, bake.box[2] - v / 2),
    boxSize: new THREE.Vector3(bake.dims[0] * v, bake.dims[1] * v, bake.dims[2] * v),
    dims: new THREE.Vector3(...bake.dims),
    range: bake.range,
    seamRange: bake.seamRange,
  }
}

/**
 * The face test shared by every material: is this face inside another layer (so not drawn)? A face knows its
 * own layer; where its own layer is the nearest, the distance that counts is to the next nearest, so an
 * error in a layer's distance to itself never hides it.
 */
export const HIDE_GLSL = /* glsl */ `
  uniform highp sampler3D uShape;
  uniform vec3 uBoxMin;
  uniform vec3 uBoxSize;
  uniform vec3 uDims;
  uniform float uRange;
  uniform float uSeamRange;
  uniform float uHide;
  bool insideOther(vec3 p, float self) {
    vec3 u = (p - uBoxMin) / uBoxSize;
    if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) return false;
    vec4 sh = texture(uShape, u);
    float d1 = (sh.r - 0.5) * 2.0 * uRange;
    float owner = texelFetch(uShape, ivec3(min(u * uDims, uDims - 1.0)), 0).a;
    float other = abs(owner - self) < 0.5 / 255.0 ? d1 + sh.b * uSeamRange : d1;
    return other < -uHide;
  }
`

export function withHiding(material, textures) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uShape = { value: textures.shape }
    shader.uniforms.uBoxMin = { value: textures.boxMin }
    shader.uniforms.uBoxSize = { value: textures.boxSize }
    shader.uniforms.uDims = { value: textures.dims }
    shader.uniforms.uRange = { value: textures.range }
    shader.uniforms.uSeamRange = { value: textures.seamRange }
    shader.uniforms.uHide = { value: 0.006 }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLayer;\nvarying vec3 vHideWorld;\nvarying float vLayer;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHideWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvLayer = aLayer;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vHideWorld;\nvarying float vLayer;\n${HIDE_GLSL}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (insideOther(vHideWorld, vLayer)) discard;')
  }
  material.customProgramCacheKey = () => 'composed-hide'
  return material
}

/** Clay (with soft occlusion in its vertex colours) or a silhouette; faces within another layer not drawn. */
export function createComposedNeutral(mode, textures) {
  const m =
    mode === 'silhouette'
      ? new THREE.MeshBasicMaterial({ color: '#2E2A3E' })
      : new THREE.MeshStandardMaterial({ color: '#CEC8D8', roughness: 0.46, metalness: 0, vertexColors: true, envMapIntensity: 0.16 })
  return withHiding(m, textures)
}

/** For its shadows, the same faces. */
export function createComposedDepth(textures) {
  return withHiding(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), textures)
}

const color = (hex) => new THREE.Color(hex)

/** The glass. `sky` as in Study B: horizon, mid, zenith, glow, groundNear, groundFar. */
export function createComposedGlass(textures, sky, look = COMPOSED_LOOK) {
  const v3 = (a) => new THREE.Vector3(...a)
  return new THREE.ShaderMaterial({
    uniforms: {
      uShape: { value: textures.shape },
      uMatter: { value: textures.matter },
      uBoxMin: { value: textures.boxMin },
      uBoxSize: { value: textures.boxSize },
      uDims: { value: textures.dims },
      uRange: { value: textures.range },
      uSeamRange: { value: textures.seamRange },
      uHide: { value: 0.006 },
      uScene: { value: null },
      uIor: { value: look.ior },
      uIorOut: { value: look.iorOut },
      uLightDir: { value: new THREE.Vector3(-0.55, 0.62, 0.55).normalize() },
      uHorizon: { value: color(sky.horizon) },
      uMid: { value: color(sky.mid) },
      uZenith: { value: color(sky.zenith) },
      uGlowSky: { value: color(sky.glow) },
      uGroundNear: { value: color(sky.groundNear) },
      uGroundFar: { value: color(sky.groundFar) },
      uLavSigma: { value: v3(look.lavSigma) },
      uAmberSigma: { value: v3(look.amberSigma) },
      uHoney: { value: color(look.honey) },
      uChampagne: { value: color(look.champagne) },
      uDeepAmber: { value: color(look.deepAmber) },
      uGold: { value: color(look.gold) },
      uGrainColor: { value: color(look.grain) },
      uGlow: { value: look.glow },
      uLitFalloff: { value: look.litFalloff },
      uCrackle: { value: look.crackle },
      uCells: { value: look.cells },
      uSeamGlow: { value: look.seamGlow },
      uGrains: { value: look.grains },
      uBubbles: { value: look.bubbles },
      uHoneyGamma: { value: look.honeyGamma ?? 1 },
      uLavGlow: { value: look.lavGlow ?? 0 },
      uLavLight: { value: color(look.lavLight ?? '#CFC6F5') },
      uHoneyScale: { value: look.honeyScale ?? 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aLayer;
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying float vLayer;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vLayer = aLayer;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: GLASS_FRAGMENT,
  })
}

const GLASS_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  uniform mat4 projectionMatrix;
  uniform sampler3D uShape;
  uniform sampler3D uMatter;
  uniform vec3 uBoxMin;
  uniform vec3 uBoxSize;
  uniform vec3 uDims;
  uniform float uRange;
  uniform float uSeamRange;
  uniform float uHide;
  uniform sampler2D uScene;
  uniform float uIor, uIorOut;
  uniform vec3 uLightDir, uHorizon, uMid, uZenith, uGlowSky, uGroundNear, uGroundFar;
  uniform vec3 uLavSigma, uAmberSigma, uHoney, uChampagne, uDeepAmber, uGold, uGrainColor;
  uniform float uGlow, uLitFalloff, uCrackle, uCells, uSeamGlow, uGrains, uBubbles, uHoneyGamma, uHoneyScale, uLavGlow;
  uniform vec3 uLavLight;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vLayer;

  float sdf(vec3 p) {
    vec3 u = (p - uBoxMin) / uBoxSize;
    if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) return uRange;
    return (texture(uShape, u).r - 0.5) * 2.0 * uRange;
  }
  bool insideOther(vec3 p, float self) {
    vec3 u = (p - uBoxMin) / uBoxSize;
    if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) return false;
    vec4 sh = texture(uShape, u);
    float d1 = (sh.r - 0.5) * 2.0 * uRange;
    float owner = texelFetch(uShape, ivec3(min(u * uDims, uDims - 1.0)), 0).a;
    float other = abs(owner - self) < 0.5 / 255.0 ? d1 + sh.b * uSeamRange : d1;
    return other < -uHide;
  }
  vec3 sdfNormal(vec3 p) {
    const float e = 0.012;
    return normalize(vec3(sdf(p + vec3(e, 0, 0)) - sdf(p - vec3(e, 0, 0)), sdf(p + vec3(0, e, 0)) - sdf(p - vec3(0, e, 0)), sdf(p + vec3(0, 0, e)) - sdf(p - vec3(0, 0, e))) + 1e-6);
  }

  // --- the world round it -----------------------------------------------------------------------------
  vec3 env(vec3 d) {
    float h = d.y;
    vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uZenith, smoothstep(0.28, 0.9, h));
    float sun = max(dot(d, uLightDir), 0.0);
    sky += uGlowSky * (pow(sun, 10.0) * 0.35 + pow(sun, 90.0) * 0.8);
    vec3 box = normalize(vec3(-0.45, 0.72, 0.5));
    vec3 bu = normalize(cross(box, vec3(0.0, 1.0, 0.0)));
    vec3 bv = cross(bu, box);
    vec2 bq = vec2(dot(d, bu), dot(d, bv)) / max(dot(d, box), 1e-3);
    sky += vec3(1.0, 0.98, 1.0) * exp(-dot(bq / vec2(0.2, 0.3), bq / vec2(0.2, 0.3)) * 1.6) * step(0.0, dot(d, box)) * 1.3;
    vec3 ground = mix(uGroundFar, uGroundNear, smoothstep(-0.05, -0.6, h));
    return mix(ground, sky, smoothstep(-0.015, 0.015, h));
  }
  vec3 behind(vec3 p, vec3 dir) {
    vec3 q = p + dir * 1.4;
    vec4 clip = projectionMatrix * viewMatrix * vec4(q, 1.0);
    if (clip.w <= 0.0) return env(dir);
    vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return env(dir);
    return textureLod(uScene, uv, 0.0).rgb;
  }

  // --- hashes, noise, grains, cells --------------------------------------------------------------------
  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i), n100 = hash13(i + vec3(1, 0, 0)), n010 = hash13(i + vec3(0, 1, 0)), n110 = hash13(i + vec3(1, 1, 0));
    float n001 = hash13(i + vec3(0, 0, 1)), n101 = hash13(i + vec3(1, 0, 1)), n011 = hash13(i + vec3(0, 1, 1)), n111 = hash13(i + vec3(1, 1, 1));
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
  }
  float grain(vec3 p) {
    vec3 i = floor(p);
    vec3 h = hash33(i + 17.0);
    if (h.x > 0.4) return 0.0;
    vec3 c = i + 0.2 + 0.6 * h;
    float r = 0.12 + 0.2 * h.y;
    return 1.0 - smoothstep(r * 0.4, r, length(p - c));
  }
  // How near a cell wall (the second-nearest seed less the nearest): small on a wall.
  float cellEdge(vec3 v) {
    vec3 b = floor(v);
    float f1 = 1e9, f2 = 1e9;
    // (The eight cells round the nearest corner: enough for lines.)
    vec3 o = step(0.5, fract(v)) - 1.0;
    for (int i = 0; i <= 1; i++) for (int j = 0; j <= 1; j++) for (int k = 0; k <= 1; k++) {
      vec3 id = b + o + vec3(float(i), float(j), float(k));
      vec3 dd = id + 0.5 + (hash33(id) - 0.5) * 0.7 - v;
      float d = dot(dd, dd);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return sqrt(f2) - sqrt(f1);
  }
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (insideOther(vWorld, vLayer)) discard;
    vec3 rd = normalize(vWorld - cameraPosition);
    vec3 n = normalize(vNormalW);
    if (dot(n, rd) > 0.0) n = -n;

    // Its face: a clean reflection.
    float cosi = clamp(dot(-rd, n), 0.0, 1.0);
    float F = 0.04 + 0.96 * pow(1.0 - cosi, 5.0);
    vec3 R = reflect(rd, n);
    vec3 reflected = env(R);
    float sun = max(dot(R, uLightDir), 0.0);
    reflected += vec3(1.0, 0.97, 0.93) * (pow(sun, 900.0) * 14.0 + pow(sun, 70.0) * 0.35);

    // Through the glass, the air between its layers, and the glass again.
    vec3 d = refract(rd, n, 1.0 / uIor);
    vec3 x = vWorld - n * 0.003 + d * 0.004 * hash12(gl_FragCoord.xy);
    vec3 T = vec3(1.0);
    vec3 Lsum = vec3(0.0);
    bool inGlass = true;
    for (int i = 0; i < 150; i++) {
      float s = sdf(x);
      if (inGlass) {
        if (s > 0.0) {
          inGlass = false;
          vec3 ne = sdfNormal(x);
          // Each face within shows as it is crossed: a gloss, edgewise a bright line.
          float fi = 0.02 + 0.55 * pow(1.0 - abs(dot(d, ne)), 5.0);
          Lsum += T * env(reflect(d, -ne)) * fi;
          T *= 1.0 - fi;
          vec3 dOut = refract(d, -ne, uIorOut);
          if (dot(dOut, dOut) > 1e-6) d = dOut;
          x += d * 0.004;
          continue;
        }
        float h = clamp(-s * 0.7, 0.005, 0.018);
        vec3 q = x + d * (h * 0.5);
        vec3 u = (q - uBoxMin) / uBoxSize;
        vec4 sh = texture(uShape, u);
        vec4 mt = texture(uMatter, u);
        float through = sh.g * 2.0 - 1.0;
        float seam = sh.b * uSeamRange;
        float tint = fract(sh.a * 255.0 * 0.618034);
        float honey = pow(mt.r, uHoneyGamma) * uHoneyScale;
        float grains = mt.g;
        float toLight = mt.b * 1.2;
        float age = mt.a;
        // Lavender, a little deeper in older layers, each layer its own.
        vec3 sig = uLavSigma * (0.7 + 0.6 * (1.0 - age)) * (0.85 + 0.3 * tint);
        vec3 em = vec3(0.0);
        // (The lavender glass scatters a little of the light that reaches it, more toward the light: so a thick
        // body is luminous, not merely deep.)
        if (uLavGlow > 0.0) em += uLavLight * uLavGlow * (0.3 + 0.9 * exp(-toLight * uLitFalloff * 0.5));
        if (honey > 0.01) {
          // Honey where the layer carries it, its edges broken; lit from within; a fine golden crackle in it.
          float nz = vnoise(q * 5.0 + tint * 17.0) * 0.6 + vnoise(q * 13.0) * 0.4;
          float hv = smoothstep(0.34, 0.6, honey * (0.4 + 1.2 * nz));
          if (hv > 0.0) {
            float lit = exp(-toLight * uLitFalloff);
            vec3 tone = mix(uDeepAmber, mix(uHoney, uChampagne, smoothstep(0.45, 1.0, lit)), clamp(lit * 1.4, 0.0, 1.0));
            sig += hv * uAmberSigma;
            em += hv * tone * uGlow * (0.3 + 1.2 * lit);
            if (uCrackle > 0.0) {
              float e = cellEdge(q * uCells + tint * 9.0);
              em += hv * (1.0 - smoothstep(0.0, 0.06, e)) * uGold * uCrackle * (0.4 + lit);
            }
          }
        }
        if (grains > 0.02) {
          // Grains settled along the layer's middle, and a few seed bubbles.
          float sed = 1.0 - smoothstep(0.06, 0.32, abs(through + 0.18 * sin(q.x * 9.0 + q.z * 7.0 + q.y * 4.0)));
          float g = grain(q * 150.0) + 0.6 * grain(q * 310.0 + 7.0);
          em += grains * g * uGrainColor * uGrains * (0.3 + sed);
          sig += grains * g * vec3(0.4, 0.6, 1.2) * 2.5;
          vec3 cb = floor(q * 26.0);
          vec3 hb = hash33(cb + 5.0);
          if (hb.x < uBubbles * grains) {
            vec3 c = (cb + 0.25 + 0.5 * hb) / 26.0;
            float r = mix(0.0015, 0.006, hb.y * hb.y);
            float tb = clamp(dot(c - x, d), 0.0, h);
            float db = length(x + d * tb - c);
            if (db < r) Lsum += T * vec3(0.95, 0.92, 1.0) * (0.2 + 1.2 * smoothstep(r * 0.5, r, db)) * 0.5;
          }
        }
        if (seam < 0.012) {
          // Where two layers have fused: a fine golden seam, edgewise brighter.
          float film = 1.0 - smoothstep(0.0, 0.006, seam);
          em += film * uGold * uSeamGlow * (0.25 + grains + honey);
          sig += film * vec3(0.3, 0.6, 1.4) * 2.0;
        }
        Lsum += T * em * h;
        T *= exp(-sig * h);
        x += d * h;
        if (max(T.r, max(T.g, T.b)) < 0.01) break;
      } else {
        if (s < -0.0005) {
          inGlass = true;
          vec3 ne = sdfNormal(x);
          float fi = 0.02 + 0.55 * pow(1.0 - abs(dot(d, ne)), 5.0);
          Lsum += T * env(reflect(d, ne)) * fi;
          T *= 1.0 - fi;
          vec3 dIn = refract(d, ne, 1.0 / 1.12);
          if (dot(dIn, dIn) > 1e-6) d = dIn;
          continue;
        }
        x += d * max(s * 0.9, 0.006);
        vec3 u = (x - uBoxMin) / uBoxSize;
        if (any(lessThan(u, vec3(-0.01))) || any(greaterThan(u, vec3(1.01)))) break;
      }
    }
    vec3 col = F * reflected + (1.0 - F) * (T * behind(x, d) + Lsum);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
