import * as THREE from 'three'
import { WZ_GLSL, attachWorldZone } from './worldZone'

/**
 * C05's shared history field (docs/86, its technical foundation; docs/87, how it is read): around up to sixteen
 * centres, each place's history as two kinds of value, kept apart:
 * - current vitality (x, V): recent living activity and the living matter there now;
 * - historical memory: absence remembered (y, M), which does not fade when life returns, and silence now (z, S), how
 *   long the place has been empty.
 * The ground's infusion (lib/residuePatch.js), the ground skins (lib/accretedMaterialV7.js), the formations' glass
 * (lib/accretedMaterialV8.js) and the living films (lib/formMaterial.js) read it as material conditions, not colours:
 * circulation (hydrated, clear), weathering (old, frosted, faded), silence (quieter light). `mode`: x the deposits, y
 * the formations, z the contrast between generations (old matter against young growth), w the skins softened into the
 * ground. All zero (the default) changes nothing anywhere.
 */
export const HISTORY = {
  centres: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) },
  weights: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) },
  mode: { value: new THREE.Vector4() },
  // (How strongly each condition shows: x deposits, y formations, z films.)
  amp: { value: new THREE.Vector4(1, 1, 1, 1) },
  // docs/88, the staged endpoints (art direction): x deposits and formations, y young growth, z the ground, w the
  // colonies' own architecture (membranes, arches, bodies, tissue).
  stage: { value: new THREE.Vector4() },
}

/**
 * docs/87's moment: ahab12's colonies (seed 0) at world 6 h, each with its signals from the stored C04 run
 * (research/c05/history_signals.py): [x, z, radius, V, M, S]. An art-direction staging of one moment; a live version
 * would compute them as the world runs.
 */
const PLACES_6H = [
  [15.8, -8.4, 3, 0.02, 0.951, 0.259], [-11.68, 5.32, 2.57, 1.0, 0.0, 0.0], [-9.5, 0.5, 2.35, 0.0, 0.904, 0.967],
  [-9.35, 10.98, 2.46, 0.849, 0.0, 0.0], [1.13, 5.63, 2.55, 1.0, 0.0, 0.0], [5.2, 2.65, 2.32, 0.322, 0.936, 0.0],
  [18.4, -12.4, 2.22, 0.454, 0.033, 0.0], [11.79, 6.51, 2.42, 0.0, 0.969, 0.994], [11.5, -4.5, 2.22, 0.713, 0.054, 0.0],
  [-5.5, -16.75, 2.52, 0.0, 0.796, 0.908], [13.4, 19.73, 2.51, 0.654, 0.0, 0.0], [15.88, 16.42, 2.31, 0.0, 0.976, 0.996],
  [-4.13, -7.88, 2.5, 1.0, 0.0, 0.0],
]
/** docs/87's two directions as `mode`: A weathered continuity, B generational layering; `skins` the skins alone. */
export const HISTORY_LOOKS = { now: [0, 0, 0, 0], skins: [0, 0, 0, 1], A: [1, 1, 0, 1], B: [1, 1, 1, 1], S88: [0, 0, 0, 1] }
/** docs/88's staged endpoints, as `stage`. */
const HISTORY_STAGES = { S88: [1, 1, 1, 1] }

// The ground skins draw their partial alpha by alpha-to-coverage, a regular dot pattern close by. Blending them instead
// (drawn before the residue's passes, as before) removes the dots but draws their inner thickness contours more
// crisply, which the dither had softened (docs/87): not adopted, kept for inspection as window.__history.blend(true).
const SKINS = new Set()
const SKIN_MESHES = new Set()
let skinsBlended = false
/** A ground skin's material, so the softened look can blend it. */
export function registerSkin(material) {
  SKINS.add(material)
  return material
}
/** A ground skin's mesh (its draw order while blended). */
export function registerSkinMesh(mesh) {
  SKIN_MESHES.add(mesh)
  mesh.renderOrder = skinsBlended ? -2 : 0
  return mesh
}
function blendSkins(on) {
  skinsBlended = on
  for (const m of SKINS) {
    if (m.transparent === on) continue
    m.transparent = on
    m.alphaToCoverage = !on
    m.needsUpdate = true
  }
  for (const mesh of SKIN_MESHES) mesh.renderOrder = on ? -2 : 0
}

/** Lays docs/87's places and one look over the landscape; false if there is no such look. */
export function applyHistoryPrototype(look, amp = 1) {
  const m = HISTORY_LOOKS[look]
  if (!m) return false
  PLACES_6H.forEach(([x, z, r, V, M, S], i) => {
    HISTORY.centres.value[i].set(x, z, r * 1.6, 1)
    HISTORY.weights.value[i].set(V, M, S)
  })
  HISTORY.mode.value.set(...m)
  HISTORY.amp.value.set(amp, amp, amp, 1)
  HISTORY.stage.value.set(...(HISTORY_STAGES[look] ?? [0, 0, 0, 0]).map((v) => v * amp))
  blendSkins(false)
  return true
}
/** The landscape as it is. */
export function clearHistory() {
  HISTORY.mode.value.set(0, 0, 0, 0)
  HISTORY.stage.value.set(0, 0, 0, 0)
  blendSkins(false)
}

if (typeof window !== 'undefined') window.__history = Object.assign(HISTORY, { apply: applyHistoryPrototype, clear: clearHistory, blend: blendSkins })

/** Its uniforms on a material (shared objects, so one setting reaches every material that reads it). */
export function attachHistory(material) {
  material.uniforms.uHistC = HISTORY.centres
  material.uniforms.uHistW = HISTORY.weights
  material.uniforms.uHistMode = HISTORY.mode
  material.uniforms.uHistAmp = HISTORY.amp
  material.uniforms.uHistStage = HISTORY.stage
  // (docs/90: the world's colour distribution, shared the same way.)
  return attachWorldZone(material)
}

export const HISTORY_GLSL = /* glsl */ `
  ${WZ_GLSL}
  uniform vec4 uHistC[16];
  uniform vec3 uHistW[16];
  uniform vec4 uHistMode;
  uniform vec4 uHistAmp;
  uniform vec4 uHistStage;
  // A place's history here (x vitality, y absence remembered, z silence now): a soft partition (each place mostly its
  // own centre's, easing into its neighbour's across a band between them), fading where no centre reaches.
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
  // A colour toward its own grey by k (its luminance kept).
  vec3 historyDesat(vec3 c, float k) {
    return mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), k);
  }
  // (docs/88, staged) The endpoints, 0..1 each: abandoned (absence remembered, nothing living now) and renewed (life back
  // on remembered ground). Persistent is the Habitat as it is.
  vec2 historyEnds(vec3 h) {
    float live = smoothstep(0.04, 0.2, h.x);
    return vec2(h.y * (1.0 - live), h.y * live);
  }
  // A silent ruin's material, by k: flatter (its darks lifted toward a pale middle, its brights dimmed: frosted, still),
  // under half its own chroma, and a cool lavender cast, so it is pale lavender and cool grey-blue, never neutral
  // grey.
  vec3 historyRuin(vec3 c, float k) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    float lt = mix(l, 0.33, 0.5);
    vec3 r = vec3(lt) + (c - vec3(l)) * 0.4 + lt * vec3(-0.03, -0.05, 0.22);
    return mix(c, r, k);
  }
  // How faded a colony's own structures are: all of them where it is abandoned, a little less where it is renewed
  // (they are its old structures; its young growth is not).
  float historyFaded(vec3 h) {
    vec2 e = historyEnds(h);
    return clamp((e.x + 0.75 * e.y) * uHistStage.w, 0.0, 1.0);
  }
  // A slow field over the ground (no grain), for a delicate drift of colour within living matter.
  float historyLayer(vec2 p) {
    // (Irregular, slow patches, warped, at two scales: never bands.)
    vec2 q = p * 0.45 + vec2(1.7 * sin(p.y * 0.31 + 1.3), 1.5 * sin(p.x * 0.27 - 0.7));
    float f = 0.55 * sin(q.x * 1.1 + 0.4) * sin(q.y * 0.9 - 1.2) + 0.45 * sin(q.x * 0.47 - q.y * 0.61 + 2.3);
    return smoothstep(-0.25, 0.35, f);
  }
`
