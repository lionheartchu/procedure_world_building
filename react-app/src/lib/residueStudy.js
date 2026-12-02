import * as THREE from 'three'
import { residueLight } from './sedimentMaterial'

/**
 * A02 material study (after the user's third review): the ground's matter as residual biological matter, the
 * settled remains of A01's marine snow, not a mineral crust. A lightweight study on A02's infrastructure (the same
 * field, tiles and coverage), one shader with three settings:
 *
 *   floc     settled floc: fine fibres lying on the ground, laid one way here and another there, and soft grains,
 *            as FlocSnow's fall and pass into the ground; loose
 *   film     bound residual film: where it is dense, a thin translucent veil binds the fibres, its edge torn into
 *            fibrous remnants; few loose grains
 *   hybrid   both: loose fibres and grains throughout, bound into veils where it is dense
 *
 * The amount here sets how many of the fibres and grains are present (each by its own chance), never where an
 * edge lies, so the matter thins out without an outline; clusters at a scale of ~10 cm make some places dense and
 * intricate and others sparse. Its detail is carried by brightness and opacity (pale fibres over the darker ground
 * between them), since the scene's soft, ambient light and ACES tone mapping flatten shading; and at walking
 * distance, where a pixel is several millimetres, the fibres become their bundles' directional sheen.
 */
export const STUDY = {
  floc: [1, 0, 1],
  film: [0.35, 1, 0.4],
  hybrid: [1, 1, 1],
}
const LEVELS = [-4.5, -1.8]

const VERTEX = /* glsl */ `
  uniform vec4 uUV;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vField;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vField = vec2(world.x * uUV.x + uUV.y, world.z * uUV.z + uUV.w);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uField;
  uniform float uRes;
  uniform float uTop;
  uniform vec2 uLevels;
  // Loose fibres, bound veil, loose grains.
  uniform vec3 uMode;
  uniform float uWaterY;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uPale;
  uniform vec3 uBody;
  uniform vec3 uDense;
  uniform vec3 uVeil;
  uniform vec3 uWarmTint;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vField;

  #include <common>
  #include <fog_pars_fragment>

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  vec4 cubic(float v) {
    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
    vec4 s = n * n * n;
    float x = s.x;
    float y = s.y - 4.0 * s.x;
    float z = s.z - 4.0 * s.y + 6.0 * s.x;
    return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
  }
  vec4 field(vec2 uv) {
    vec2 st = uv * uRes - 0.5;
    vec2 f = fract(st);
    st -= f;
    vec4 xc = cubic(f.x);
    vec4 yc = cubic(f.y);
    vec4 c = st.xxyy + vec2(-0.5, 1.5).xyxy;
    vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
    vec4 o = (c + vec4(xc.yw, yc.yw) / s) / uRes;
    vec4 a = texture2D(uField, o.xz);
    vec4 b = texture2D(uField, o.yz);
    vec4 d = texture2D(uField, o.xw);
    vec4 e = texture2D(uField, o.yw);
    float sx = s.x / (s.x + s.y);
    float sy = s.z / (s.z + s.w);
    return mix(mix(e, d, sx), mix(b, a, sx), sy);
  }
  // A family of fine fibres laid along angle a: thin bright lines, broken along their length; at a distance
  // (where a fibre is under a pixel) the bundles' soft streaks instead.
  float fibres(vec2 p, float a, vec2 o, float px) {
    // (A constant angle per family: turning the coordinates by an angle that varies over the ground swirled them.)
    vec2 r = vec2(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y);
    r.y += 0.004 * vnoise(vec2(r.x * 8.0, r.y * 3.0) + o);
    float n = vnoise(vec2(r.x * 30.0, r.y * 420.0) + o);
    float line = pow(1.0 - abs(2.0 * n - 1.0), 7.0);
    float broken = smoothstep(0.35, 0.7, vnoise(vec2(r.x * 14.0, r.y * 60.0) + o * 1.7));
    float fine = line * broken;
    float bundle = smoothstep(0.45, 0.85, vnoise(vec2(r.x * 9.0, r.y * 70.0) + o * 0.9)) * 0.35;
    float k = smoothstep(0.6, 1.6, 0.0024 / px);
    return mix(bundle, fine, k);
  }

  void main() {
    vec2 p = vWorld.xz;
    vec2 lean = vec2(vnoise(p * 1.7 + 4.1), vnoise(p * 1.7 + 31.7)) * 0.6 + vec2(vnoise(p * 4.3 + 8.3), vnoise(p * 4.3 + 2.2)) * 0.4 - 0.5;
    vec4 F = field(vField + lean * (1.5 / uRes));
    float amount = F.r * F.r * uTop;
    if (amount < 1e-6) discard;
    float arrive = F.g;
    float drawn = F.a;
    float px = max(length(fwidth(p)), 1e-5);

    // How much lies here (0 .. 1), and clusters ~10 cm across: some places dense and intricate, others sparse.
    float d = clamp((log2(amount) * 0.30103 - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0) * (1.0 - 0.25 * drawn);
    float cluster = vnoise(p * 9.0 + 3.3) * 0.65 + vnoise(p * 23.0 + 9.1) * 0.35;
    float dens = clamp(d * (0.55 + 0.9 * cluster), 0.0, 1.0);

    // Loose fibres: three families, each laid its own way; which lie where changes slowly over the ground; each
    // fibre present by its own chance.
    float fib = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec2 o = vec2(13.1, 7.3) * fk;
      float here = smoothstep(0.35, 0.75, vnoise(p * 0.9 + o * 0.37));
      float present = smoothstep(1.0 - dens * 1.15, 1.25 - dens * 1.15, vnoise(p * 38.0 + o));
      fib = max(fib, fibres(p, 0.4 + 1.1 * fk, o, px) * present * (0.35 + 0.65 * here));
    }
    fib *= uMode.x;

    // Soft grains, as the floc's: a jittered scatter, each present by its own chance; fuller ones lilac-grey.
    float grain = 0.0;
    float fuller = 0.0;
    vec2 gp = p * 110.0;
    vec2 gi = floor(gp);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 cell = gi + vec2(float(x), float(y));
        vec2 h = hash22(cell);
        float chance = hash12(cell + 17.0);
        if (chance > dens * 0.35 * (0.3 + 1.2 * cluster)) continue;
        float r = 0.15 + 0.25 * h.y;
        float dist = length(gp - cell - h);
        float g = 1.0 - smoothstep(r * 0.55, r, dist);
        if (g > grain) {
          grain = g;
          fuller = step(0.7, h.x);
        }
      }
    }
    float kGrain = smoothstep(0.6, 1.6, 0.003 / px);
    grain = mix(dens * 0.18, grain, kGrain) * uMode.z;

    // The bound veil: where it is dense, a thin translucent film binding the fibres; its edge torn into fibres.
    float veilField = dens + 0.35 * (vnoise(p * 7.0 + 5.5) * 0.6 + vnoise(p * 19.0 + 2.2) * 0.4 - 0.5);
    float veil = smoothstep(0.55, 0.8, veilField) * uMode.y;
    float edge = smoothstep(0.42, 0.62, veilField) * (1.0 - smoothstep(0.62, 0.8, veilField)) * uMode.y;
    float thick = vnoise(p * 26.0 + 1.1) * 0.5 + vnoise(p * 61.0 + 4.4) * 0.5;
    float bound = fibres(p, 0.9, vec2(31.7, 2.9), px) * 0.6 + fibres(p, 2.4, vec2(5.3, 19.1), px) * 0.5;
    float veilA = veil * (0.22 + 0.22 * thick) + edge * bound * 0.55;

    // Composition, from the ground up: the veil; fibres over it (those within it softened toward it); grains.
    vec3 acc = uVeil * (0.92 + 0.1 * thick) * veilA;
    float alpha = veilA;
    float fa = clamp(fib * 0.9 + bound * veil * 0.5, 0.0, 1.0);
    vec3 fibCol = mix(mix(uBody, uPale, 0.6), uVeil, 0.4 * veil);
    acc = fibCol * fa + acc * (1.0 - fa);
    alpha = fa + alpha * (1.0 - fa);
    float ga = grain * 0.85;
    acc = mix(uPale, uDense, 0.7 * fuller) * ga + acc * (1.0 - ga);
    alpha = ga + alpha * (1.0 - ga);
    if (alpha < 0.004) discard;
    vec3 col = acc / alpha;

    // Lit as the ground is; a soft sheen where the veil is, and on the fibres toward the light.
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vWorld);
    float ndl = dot(n, uLightDir);
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    vec3 lit = col * (ambient * 0.9 + uLightColor * (ndl * 0.5 + 0.5) * 0.75);
    vec3 hv = normalize(uLightDir + v);
    lit += uLightColor * (0.06 * veil + 0.04 * fib) * pow(max(dot(n, hv), 0.0), 10.0);
    lit += uLightColor * 0.08 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0) * veil;
    lit = mix(lit, lit * uWarmTint * 1.08, 0.3 * arrive);
    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - 0.5 * under;
    alpha *= smoothstep(0.015, 0.08, v.y);

    gl_FragColor = vec4(lit, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function createResidueStudyMaterial({ world, light = null, variant = 'hybrid' }) {
  const [u0, v0] = world.toUV(0, 0)
  const [u1, v1] = world.toUV(1, 1)
  const L = residueLight(light)
  // FlocSnow's own colours (components/FlocSnow.jsx), so the residue reads as its matter.
  const v3 = (a) => new THREE.Vector3(...a)
  return new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uField: { value: null },
        uRes: { value: 1 },
        uTop: { value: 1 },
        uUV: { value: new THREE.Vector4(u1 - u0, u0, v1 - v0, v0) },
        uLevels: { value: new THREE.Vector2(...LEVELS) },
        uMode: { value: v3(STUDY[variant] ?? STUDY.hybrid) },
        uWaterY: { value: 0 },
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: { value: L.color },
        uSkyAmbient: { value: L.sky },
        uGroundAmbient: { value: L.ground },
        uPale: { value: v3([0.97, 0.96, 1.0]) },
        uBody: { value: v3([0.92, 0.91, 0.97]) },
        uDense: { value: v3([0.64, 0.61, 0.83]) },
        uVeil: { value: v3([0.88, 0.86, 0.97]) },
        uWarmTint: { value: new THREE.Color('#EFDCC0') },
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })
}
