import * as THREE from 'three'

/**
 * Study 90 (docs/90, C06-A): how colour is distributed through the world, not only which colours it has. Shared
 * uniforms (one setting reaches every material that reads them), read by the ground, the water and streams, the
 * membranes, the formations' glass and the deposits, each from its own fields:
 * - the ground by its height over the water (wet shallows, shorelines), its slope, its sediment record and slow,
 *   warped flow fields, so zones meet along meandering boundaries; its own relief and shading kept;
 * - the water by its depth and flow, with sediment-laden streaks in its shallows;
 * - a membrane by its optics: its thin edges (grazing), its folds and thick paths (curvature), its clear interior and
 *   zones across it, and a restrained warm reflection where light catches it;
 * - a formation's glass by zones through its body (slow fields, height, maturity: clear, aged, clouded);
 * - deposits by mineral layers.
 * Off (the default) changes nothing anywhere. Set by a world look (lib/worldLook.js, `?world=`).
 */
const C = (n) => Array.from({ length: n }, () => new THREE.Color())
// (The strengths below start at zero, explicitly: THREE.Vector4() defaults its w to 1, which left the water's zone
// colour (uWZo.w), the ground's deposits (uWZ.w) and its dust (uWZd.w) fully on wherever no look had reset them, so
// Explore's water, for one, was painted toward these default-white colours. Found 2026-12-07.)
export const WORLD_ZONE = {
  // x strength over the ground, y the flow fields' scale (1/m), z steep faces, w deposited matter.
  uWZ: { value: new THREE.Vector4(0, 0, 0, 0) },
  // ground: 0 wet shallows, 1 land, 2 land (its other zone), 3 crests, 4 steep faces, 5 deposited matter
  uWZt: { value: C(6) },
  // water: 0 shallows, 1 depth, 2 sediment-laden streaks
  uWZw: { value: C(3) },
  // membranes: 0 thin edges, 1 clear interior, 2 folds and thick paths, 3 zones, 4 warm reflection
  uWZf: { value: C(5) },
  // formations: 0, 1, 2 zones, 3 aged and clouded
  uWZg: { value: C(4) },
  // deposits: three mineral layers, as the satin's own factors
  uWZr: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
  // strengths: x membranes, y formations, z deposits, w water
  uWZo: { value: new THREE.Vector4(0, 0, 0, 0) },
  // x the membranes' light (a dark world's bodies dimmer), y a faint rim of light on the ground's relief, z the light of
  // a membrane's interior against its edges (under 1: clearer bodies, their colour at their edges and folds), w (docs/91)
  // twilight: the low light held to the ground that faces it, the rest left to the sky's cool light
  uWZq: { value: new THREE.Vector4(1, 0, 1, 0) },
  // C06 Residual Afterglow (docs/91), a staged global decline (not a simulated condition): x the colonies' own
  // structures' loss of vitality, y the living residents' (read per resident by LifecycleLayer), z the formations'
  // fragility, w fine dust on the ground.
  uWZd: { value: new THREE.Vector4(0, 0, 0, 0) },
  // (107D, docs/107D) The ecological atmosphere's optics, set only by EcoAtmosphere (components/EcoAtmosphere.jsx): x
  // Flourishing, the optical richness of living material (the films' iridescence and travelling sheen, the formations'
  // and the water's highlights); y Emergence, crisper, cooler highlights on the films; z Quiet, the films' own light kept
  // in the dark (a moonlit rim); w unused. All zero (the default) changes nothing anywhere.
  uWZe: { value: new THREE.Vector4(0, 0, 0, 0) },
  // (107E) Flourishing's expression, with uWZe.x: x its colour (the films' pearl iridescence), y its movement (regions of
  // iridescence travelling through the films), z its resonance in the water and wet ground, w the champagne in its
  // pearl; and uWZn: x the movement's interval (s), y a region's breadth (m). Nothing is drawn while uWZe.x is zero.
  uWZp: { value: new THREE.Vector4(0, 0, 0, 0) },
  uWZn: { value: new THREE.Vector4(10, 0.5, 0, 0) },
  // (107H) Flourishing's colony scale: each colony's centre (x, z), radius and living matter (0–1), set by EcoAtmosphere
  // from the simulation's residents; zero (the default) draws nothing.
  uWZc: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) },
}

if (typeof window !== 'undefined') window.__worldZone = WORLD_ZONE

/** Its uniforms on a material (shared objects). */
export function attachWorldZone(material) {
  for (const [k, u] of Object.entries(WORLD_ZONE)) material.uniforms[k] = u
  return material
}

/** One distribution (a look's `zone`), or none; `t` how far toward it (docs/91's staged decline). */
export function setWorldZone(z, t = 1) {
  if (!z) {
    WORLD_ZONE.uWZ.value.set(0, 0, 0, 0)
    WORLD_ZONE.uWZo.value.set(0, 0, 0, 0)
    WORLD_ZONE.uWZq.value.set(1, 0, 1, 0)
    WORLD_ZONE.uWZd.value.set(0, 0, 0, 0)
    return
  }
  WORLD_ZONE.uWZ.value.set(z.on[0] * t, z.on[1], z.on[2], z.on[3])
  WORLD_ZONE.uWZo.value.set(...z.optics.map((v) => v * t))
  WORLD_ZONE.uWZq.value.set(1 + ((z.filmLight ?? 1) - 1) * t, (z.groundRim ?? 0) * t, 1 + ((z.interior ?? 1) - 1) * t, (z.twilight ?? 0) * t)
  WORLD_ZONE.uWZd.value.set(...(z.decline ?? [0, 0, 0, 0]).map((v) => v * t))
  z.ground.forEach((h, i) => WORLD_ZONE.uWZt.value[i].set(h))
  z.water.forEach((h, i) => WORLD_ZONE.uWZw.value[i].set(h))
  z.film.forEach((h, i) => WORLD_ZONE.uWZf.value[i].set(h))
  z.glass.forEach((h, i) => WORLD_ZONE.uWZg.value[i].set(h))
  z.deposit.forEach((f, i) => WORLD_ZONE.uWZr.value[i].set(...f))
}

export const WZ_GLSL = /* glsl */ `
  uniform vec4 uWZ;
  uniform vec3 uWZt[6];
  uniform vec3 uWZw[3];
  uniform vec3 uWZf[5];
  uniform vec3 uWZg[4];
  uniform vec3 uWZr[3];
  uniform vec4 uWZo;
  uniform vec4 uWZq;
  uniform vec4 uWZd;
  uniform vec4 uWZe;
  uniform vec4 uWZp;
  uniform vec4 uWZn;
  uniform vec4 uWZc[16];
  // (107G) Flourishing's pearl at a phase, at unit luminance: 107E's, its colour rebalanced. Ice periwinkle and pale
  // cyan-blue, amethyst lavender and orchid pearl, rose pearl (still visible, about a third less of the cycle than in
  // 107E: 27% against 41%) and a pale champagne between rose and ice (champ, its strength). The hues are the review's
  // references (#A8BCEB, #B2D9E8, #BBA9E5, #D9C6EF, #E3BBD2, #F0DFB9), their chroma raised to 107E's (mean 0.344
  // against 0.342 over the cycle), since they are light in a transparent film, not surface colours.
  vec3 wzPearl(float ph, float champ) {
    ph = fract(ph);
    vec3 ice = vec3(0.62, 0.73, 1.00);
    vec3 cyan = vec3(0.68, 0.91, 1.00);
    vec3 lav = vec3(0.76, 0.65, 1.00);
    vec3 orc = vec3(0.86, 0.74, 1.00);
    vec3 rose = vec3(1.00, 0.76, 0.90);
    vec3 chp = mix(rose, vec3(1.00, 0.90, 0.68), champ);
    vec3 mid = mix(chp, ice, 0.5);
    vec3 c = ph < 0.13 ? mix(ice, cyan, ph / 0.13) : ph < 0.25 ? mix(cyan, ice, (ph - 0.13) / 0.12) : ph < 0.4 ? mix(ice, lav, (ph - 0.25) / 0.15) : ph < 0.52 ? mix(lav, orc, (ph - 0.4) / 0.12) : ph < 0.64 ? mix(orc, rose, (ph - 0.52) / 0.12) : ph < 0.8 ? mix(rose, chp, (ph - 0.64) / 0.16) : ph < 0.9 ? mix(chp, mid, (ph - 0.8) / 0.1) : mix(mid, ice, (ph - 0.9) / 0.1);
    return c / dot(c, vec3(0.299, 0.587, 0.114));
  }
  float wzHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float wzNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(wzHash(i), wzHash(i + vec2(1.0, 0.0)), u.x), mix(wzHash(i + vec2(0.0, 1.0)), wzHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // A flowing field: two octaves warped by another, so its boundaries meander as currents do.
  float wzFlow(vec2 q) {
    vec2 w = q + 1.6 * vec2(wzNoise(q * 0.6 + 3.1) - 0.5, wzNoise(q * 0.6 + 7.7) - 0.5);
    return 0.65 * wzNoise(w) + 0.35 * wzNoise(w * 2.1 + 5.3);
  }
  float wzLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  // A colour's hue at a given lightness (own: how much of its own lightness it keeps).
  vec3 wzHueAt(vec3 c, float L, float own) {
    vec3 h = c * clamp(L / max(wzLum(c), 1e-4), 0.25, 4.0);
    return mix(h, c, own);
  }
  // The ground: its zones by height over the water, slope, sediment and flow; its own lightness kept in part.
  vec3 wzGround(vec3 base, vec2 p, float h, float slope, float sed) {
    float L = wzLum(base);
    float f = wzFlow(p * uWZ.y);
    float g = wzFlow(p * uWZ.y * 2.7 + 11.0);
    vec3 land = mix(uWZt[1], uWZt[2], smoothstep(0.38, 0.66, f));
    // (The ramp's own bands: its shore at 0, its flats to 0.12, its crests from 0.32.)
    land = mix(land, uWZt[3], smoothstep(0.3, 0.62, h + 0.1 * (g - 0.5)) * 0.7);
    vec3 c = mix(uWZt[0], land, smoothstep(-0.06, 0.02, h + 0.04 * (g - 0.5)));
    c = mix(c, uWZt[4], smoothstep(0.3, 0.7, slope) * uWZ.z);
    c = mix(c, uWZt[5], smoothstep(0.12, 0.65, sed) * uWZ.w * (0.6 + 0.4 * g));
    return mix(base, wzHueAt(c, L, 0.4), uWZ.x);
  }
  // (docs/91) Fine dust settled on the ground: sparse soft specks of uneven size (most very fine), gathered in slow
  // drifts and where matter has accumulated, none elsewhere; gone where they would be finer than a pixel (no shimmer).
  float wzDust(vec2 p, float sed) {
    float drift = smoothstep(0.5, 0.85, wzFlow(p * 0.7 + 4.0) + 0.3 * sed);
    vec2 q = p * 30.0;
    vec2 c = floor(q);
    vec2 f = fract(q) - 0.5;
    vec2 o = vec2(wzHash(c + 7.1), wzHash(c + 3.3)) - 0.5;
    float r = length(f - 0.7 * o) / (0.07 + 0.26 * pow(wzHash(c + 1.9), 4.0));
    float speck = step(1.0 - 0.4 * drift, wzHash(c)) * (1.0 - smoothstep(0.45, 1.0, r));
    float px = length(fwidth(q));
    return speck * (1.0 - smoothstep(0.18, 0.45, px)) * (0.55 + 0.45 * wzHash(c + 5.7));
  }
  // The water: its depth and flow, sediment-laden streaks in its shallows.
  vec3 wzWater(vec3 body, vec2 p, float deep) {
    float f = wzFlow(p * max(uWZ.y, 0.05) * 1.4 + 2.0);
    vec3 c = mix(uWZw[0], uWZw[1], clamp(deep * 1.2 + 0.25 * (f - 0.5), 0.0, 1.0));
    c = mix(c, uWZw[2], smoothstep(0.55, 0.85, f) * (1.0 - clamp(deep, 0.0, 1.0)) * 0.7);
    return mix(body, c, uWZo.w);
  }
  // (107H) Flourishing around living colonies: broad pearlescent reflections drifting slowly (several metres across),
  // and soft caustic light moving through them (filaments a metre or two apart, never a fine grid), each colony on its
  // own time, its strength its living matter, falling off over about two and a half of its radii; summed where colonies
  // meet, so there is no seam. rgb: its pearl (unit luminance); a: how much moving light is here.
  vec4 wzFlourish(vec2 p, float t, float champ) {
    vec3 col = vec3(0.0);
    float sum = 0.0;
    float lightF = 0.0;
    for (int k = 0; k < 16; k++) {
      vec4 c = uWZc[k];
      if (c.w <= 0.0) continue;
      float f = c.w * (1.0 - smoothstep(0.5, 2.6, length(p - c.xy) / max(c.z, 0.5)));
      if (f < 0.01) continue;
      float fk = float(k);
      float tk = t + fk * 7.3;
      float sh = wzFlow(p * 0.16 + vec2(0.021 * tk, -0.013 * tk) + fk * 3.1);
      vec2 q = p * 0.6 + fk * 1.7;
      float a = wzNoise(q + vec2(0.09 * tk, 0.05 * tk));
      float b = wzNoise(q * 1.27 + vec2(-0.06 * tk, 0.08 * tk) + 3.7);
      float caus = smoothstep(0.6, 1.0, 1.0 - abs(a - b) * 2.6);
      col += f * wzPearl(sh * 1.6 + 0.02 * tk, champ);
      sum += f;
      lightF += f * (0.5 * smoothstep(0.35, 0.8, sh) + 1.1 * caus);
    }
    if (sum <= 0.0) return vec4(0.0);
    return vec4(col / sum, lightF);
  }
`
