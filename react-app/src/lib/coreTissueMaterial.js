import * as THREE from 'three'
import { ARMATURE_LOOK } from './armatureMaterial'

/**
 * C01 tissue's material (docs/58-core-tissue.md): a translucent body seen through its own thickness. From each
 * fragment of its front surface the view ray is marched into the body through its field (a 3D texture: the field and a
 * slow noise), until it leaves: along the way the tissue scatters the sky's light back and dims what lies behind, more
 * the thicker it is and the deeper the ray goes (its mature core), most at its strata (the field's nested levels, so
 * the layers follow the body's shape as growth layers do, unevenly). At its surface: the sky's reflection at grazing
 * angles and a soft highlight, as the residents' membranes have. Premultiplied: what lies behind is dimmed by its
 * transmittance, its scattered light added.
 */

const VERTEX = /* glsl */ `
  attribute float aAge;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vAge;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vAge = aAge;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uField;
  uniform vec3 uScale;
  uniform vec3 uOffset;
  uniform float uIso;
  uniform float uFmax;
  uniform float uStrata;
  uniform float uDensity;
  uniform vec3 uLavender;
  uniform vec3 uLilac;
  uniform vec3 uMist;
  uniform vec3 uPearl;
  uniform vec3 uViolet;
  uniform vec3 uSky;
  uniform vec3 uLightDir;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vAge;
  #include <common>
  #include <fog_pars_fragment>

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 N = normalize(vNormalW);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    vec3 dir = -V;
    vec3 L = normalize(uLightDir);
    float jit = hash12(gl_FragCoord.xy);
    float ds = 0.026;
    float T = 1.0;
    vec3 S = vec3(0.0);
    float inside = 0.0;
    for (int i = 0; i < 48; i++) {
      vec3 p = vWorld + dir * ((float(i) + jit) * ds);
      vec2 s = texture(uField, p * uScale + uOffset).rg;
      if (s.r < uIso) {
        if (i > 2) break;
        continue;
      }
      inside += ds;
      // How far into the body (0 at its skin, 1 where it is densest: a band's core, or where bands fused). Its
      // density follows: thin at the skin, deeper in its cores, so a band shows its core and fused bands their
      // overlap (its strata); matter held unevenly (the noise); a faint lamination along its levels.
      float k = clamp((s.r - uIso) / (uFmax - uIso), 0.0, 1.0);
      // Its density follows its bands' cores (where it grew, and where bands fused): fine strata running along it,
      // the matter held in it varying slowly (the noise), its skin clear.
      // Clouds of held matter within its thicker parts (soft, rounded, low in contrast), and a faint lamination
      // along its levels (its growth layers); its skin and thin rims clear.
      float cloud = smoothstep(0.42, 0.78, s.g) * smoothstep(0.12, 0.5, k) * 0.45;
      float lam = 1.0 - smoothstep(0.0, 0.25, abs(fract(s.r * uStrata + (s.g - 0.5) * 1.2) - 0.5) * 2.0);
      float sigma = uDensity * (0.7 + 3.4 * k + 2.0 * k * k + 7.0 * cloud) * (1.0 + 0.5 * lam * smoothstep(0.05, 0.3, k));
      vec3 c = mix(mix(uLilac, uLavender, 0.4), mix(uLilac, uViolet, 0.32), smoothstep(0.05, 0.6, k));
      c = mix(c, mix(uPearl, uLilac, 0.3), cloud * 0.65 + lam * 0.08);
      float a = 1.0 - exp(-sigma * ds);
      S += T * a * c;
      T *= 1.0 - a;
      if (T < 0.03) break;
    }
    // Lit from the sky: brighter where it faces up, the sun through its thin parts.
    float sky = 0.78 + 0.22 * N.y;
    S *= sky;
    // Its skin, as the residents' membranes: a rim at grazing angles, a wet highlight, the sun through it.
    float fres = pow(1.0 - ndv, 4.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 70.0);
    float sheen = pow(max(dot(N, H), 0.0), 12.0);
    float back = pow(max(dot(-V, L), 0.0), 4.0);
    vec3 skin = mix(uLilac, uPearl, 0.75) * fres * 1.0 + uPearl * (spec * 0.75 + sheen * 0.07) + uPearl * back * 0.12 * (1.0 - T);
    float alpha = clamp(1.0 - T * (1.0 - 0.6 * fres - 0.35 * spec), 0.0, 0.95);
    vec3 col = (S + skin) / max(alpha, 0.02);
    gl_FragColor = vec4(min(col, vec3(1.25)), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`

const color = (hex) => ({ value: new THREE.Color(hex) })

/** The field's 3D texture (half floats: the field, a slow noise). */
export function createFieldTexture(tex) {
  const [nx, ny, nz] = tex.dims
  const half = new Uint16Array(tex.data.length)
  for (let i = 0; i < tex.data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(tex.data[i])
  const t = new THREE.Data3DTexture(half, nx, ny, nz)
  t.format = THREE.RGFormat
  t.type = THREE.HalfFloatType
  t.minFilter = THREE.LinearFilter
  t.magFilter = THREE.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

export function createTissueMaterial(look = {}, texture, tex, { iso, fmax, strata = 3.2, density = 1 }) {
  const Lk = { ...ARMATURE_LOOK }
  for (const [k, v] of Object.entries(look ?? {})) if (v !== undefined && v !== null) Lk[k] = v
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uField: { value: texture },
      // (World to texture, texel centres: sample i of the field at (i + 0.5) / n.)
      uScale: { value: new THREE.Vector3(...tex.dims.map((n) => 1 / (tex.cell * n))) },
      uOffset: { value: new THREE.Vector3(...tex.dims.map((n, q) => -tex.min[q] / (tex.cell * n) + 0.5 / n)) },
      uIso: { value: iso },
      uFmax: { value: fmax },
      uStrata: { value: strata },
      uDensity: { value: density },
      uLavender: color(Lk.lavender),
      uLilac: color(Lk.lilac),
      uMist: color(Lk.mist),
      uPearl: color(Lk.pearl),
      uViolet: color(Lk.violet),
      uSky: color(Lk.sky),
      uLightDir: { value: new THREE.Vector3(...Lk.lightDir).normalize() },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    fog: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.FrontSide,
  })
}
