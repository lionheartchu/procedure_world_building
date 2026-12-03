import * as THREE from 'three'

/**
 * C05 (docs/86), an art-direction prototype of local historical identity: soft regional weights of three readings of a
 * place's history (x persistent, y recolonized, z abandoned) around up to sixteen centres, shared by the ground's
 * infusion (lib/residuePatch.js), the ground skins (lib/accretedMaterialV7.js), the formations' glass
 * (lib/accretedMaterialV8.js) and the terrain. `mode`: how strongly each carries it (x the deposits, with the ground
 * leaning a little with them; y the formations; z the local light and air; w the skins softened into the ground).
 * All zero (the default) changes nothing anywhere.
 *
 * The prototype sets the centres from the colonies and their population histories (persistent, recolonized,
 * abandoned at world 5 h): an art-direction staging, not a live mapping. docs/86 proposes the per-place continuous
 * mapping a live version would use.
 */
export const HISTORY = {
  centres: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) },
  weights: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) },
  mode: { value: new THREE.Vector4() },
}

if (typeof window !== 'undefined') window.__history = HISTORY

/**
 * The prototype's places (docs/86): ahab12's colonies (seed 0), each read at world 5 h from its own population history
 * in the stored run (research/c05/classify_histories.py): 0 persistent (alive throughout), 1 recolonized (emptied,
 * then settled again), 2 abandoned (empty since it ended). [x, z, radius, reading].
 */
const PLACES_5H = [
  [15.8, -8.4, 3, 1], [-11.68, 5.32, 2.57, 0], [-9.5, 0.5, 2.35, 2], [-9.35, 10.98, 2.46, 0], [1.13, 5.63, 2.55, 0],
  [5.2, 2.65, 2.32, 2], [18.4, -12.4, 2.22, 0], [11.79, 6.51, 2.42, 2], [11.5, -4.5, 2.22, 0], [-5.5, -16.75, 2.52, 2],
  [13.4, 19.73, 2.51, 0], [15.88, 16.42, 2.31, 2], [-4.13, -7.88, 2.5, 0],
]
/** The approaches (docs/86), as `mode`: A deposits, B formations and membranes, C local light and air, R integrated. */
export const HISTORY_LOOKS = { skins: [0, 0, 0, 1], A: [1.2, 0, 0, 1], B: [0, 1.3, 0, 1], C: [0, 0, 1.6, 1], R: [1.1, 1, 0.85, 1] }

/** Lays the prototype's places and one approach over the landscape; false if there is no such approach. */
export function applyHistoryPrototype(look) {
  const m = HISTORY_LOOKS[look]
  if (!m) return false
  PLACES_5H.forEach(([x, z, r, k], i) => {
    HISTORY.centres.value[i].set(x, z, r * 1.6, 1)
    HISTORY.weights.value[i].set(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0)
  })
  HISTORY.mode.value.set(...m)
  return true
}

/** Its uniforms on a material (shared objects, so one setting reaches every material that reads it). */
export function attachHistory(material) {
  material.uniforms.uHistC = HISTORY.centres
  material.uniforms.uHistW = HISTORY.weights
  material.uniforms.uHistMode = HISTORY.mode
  return material
}

export const HISTORY_GLSL = /* glsl */ `
  uniform vec4 uHistC[16];
  uniform vec3 uHistW[16];
  uniform vec4 uHistMode;
  // The three readings here: a soft partition (each place mostly its own centre's, easing into its neighbour's across
  // a band between them), fading where no centre reaches.
  vec3 historyAt(vec2 q) {
    // (Its boundaries wander, never straight lines between centres.)
    vec2 p = q + 1.1 * vec2(sin(q.y * 0.43 + 1.3 + 0.8 * sin(q.x * 0.31)), sin(q.x * 0.39 - 0.7 + 0.8 * sin(q.y * 0.27)));
    float dmin = 1e9;
    for (int k = 0; k < 16; k++) {
      vec4 c = uHistC[k];
      if (c.w <= 0.0) continue;
      dmin = min(dmin, length(p - c.xy) / c.z);
    }
    if (dmin > 3.5) return vec3(0.0);
    vec3 acc = vec3(0.0);
    float ws = 0.0;
    for (int k = 0; k < 16; k++) {
      vec4 c = uHistC[k];
      if (c.w <= 0.0) continue;
      float d = length(p - c.xy) / c.z;
      float w = exp(-3.0 * (d * d - dmin * dmin));
      acc += uHistW[k] * w;
      ws += w;
    }
    float reach = exp(-1.5 * max(dmin - 1.0, 0.0) * max(dmin - 1.0, 0.0));
    return acc / ws * reach;
  }
  // Each place's light: persistent clear and cool; recolonized a little rose-lilac; abandoned a violet dusk.
  vec3 historyLight(vec3 h) {
    return mix(vec3(1.0), vec3(0.9, 1.0, 1.14), h.x) * mix(vec3(1.0), vec3(1.08, 0.94, 1.03), h.y) * mix(vec3(1.0), vec3(0.86, 0.78, 1.04), h.z);
  }
  // Each place's air: a faint luminous colour gathering with distance (persistent clear and cool, recolonized a rose
  // dawn, abandoned a violet dusk that glows rather than darkens).
  vec3 historyAir(vec3 h, float dist) {
    float g = 0.35 + 0.65 * (1.0 - exp(-dist * 0.06));
    return (h.x * vec3(0.0, 0.02, 0.05) + h.y * vec3(0.06, 0.028, 0.06) + h.z * vec3(0.065, 0.02, 0.13)) * g;
  }
  // A fossil opal's play of colour, violet into rose into ice, by the angle it is seen at and where it lies.
  vec3 historyOpal(float a, vec2 p) {
    float t = fract(a * 1.3 + 0.18 * sin(p.x * 1.7 + 2.0 * sin(p.y * 1.1)) + 0.12 * sin(p.y * 2.3 - p.x * 0.7));
    vec3 c = mix(vec3(0.5, 0.36, 0.92), vec3(0.76, 0.52, 0.92), smoothstep(0.15, 0.45, t));
    c = mix(c, vec3(0.56, 0.78, 1.0), smoothstep(0.55, 0.8, t));
    return mix(c, vec3(0.5, 0.36, 0.92), smoothstep(0.85, 1.0, t));
  }
  // A slow field over the ground: where old and young matter lie side by side (no grain).
  float historyLayer(vec2 p) {
    // (Irregular, slow patches, warped, at two scales: never bands.)
    vec2 q = p * 0.45 + vec2(1.7 * sin(p.y * 0.31 + 1.3), 1.5 * sin(p.x * 0.27 - 0.7));
    float f = 0.55 * sin(q.x * 1.1 + 0.4) * sin(q.y * 0.9 - 1.2) + 0.45 * sin(q.x * 0.47 - q.y * 0.61 + 2.3);
    return smoothstep(-0.25, 0.35, f);
  }
`
