import * as THREE from 'three'
import { Lifecycle } from './lifecycle'

/**
 * Study 93 (docs/93, C06): the colony as a collective body, a visual prototype (`?collective=live` on a Habitat route;
 * off everywhere else, and then nothing here runs; staged states through `window.__collective.stage`).
 *
 * The colony's own architecture (its bloom films, Bridgework strands and films, beads: placed once from the world's
 * history and otherwise unchanging) takes a slow state from the life the colony actually holds. Representational only:
 * the state is observed from the simulation as it steps and changes nothing in it.
 *
 * Per colony, on the simulation's own clock:
 *   - vitality, fast (x) and slow (y): its living residents' presence (each by its fill), eased over minutes and
 *     about three quarters of an hour, so one resident's end does not undo the colony;
 *   - weathering (z): absence accumulated, over hours while the colony stands empty; recovering more slowly still
 *     while it is inhabited, so its history stays in it;
 *   - renewal (w): raised when a resident is born after an absence, fading over an hour and a half.
 * Every structure takes its own mix of the fast and slow vitality (by a hash of where it stands) and is weighted by
 * the living close to it, so the parts of one colony differ and change at different times.
 */
const N_COL = 16
const N_RES = 32
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4())
export const COLLECTIVE = {
  // colony centre x, z, its reach, present (1)
  uCBc: { value: V4(N_COL) },
  // vitality fast, vitality slow, weathering, renewal
  uCBs: { value: V4(N_COL) },
  // the living (and the just ended) near the architecture: x, z, presence 0..1, freshness 0..1 (a newborn)
  uCBr: { value: V4(N_RES) },
  // x on, y staged, z staged freshness of the living near, w how much the living near count (live: 1)
  uCBo: { value: new THREE.Vector4() },
}

/** Its uniforms on a material (shared objects). */
export function attachCollective(material) {
  for (const [k, u] of Object.entries(COLLECTIVE)) material.uniforms[k] = u
  return material
}

export const CB_GLSL = /* glsl */ `
  uniform vec4 uCBc[${N_COL}];
  uniform vec4 uCBs[${N_COL}];
  uniform vec4 uCBr[${N_RES}];
  uniform vec4 uCBo;
  float cbHash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
  // The state of the colony a place belongs to: a soft partition over the colonies' centres by distance over each
  // one's reach, so nothing has a seam; beyond every colony, as one long abandoned.
  vec4 cbState(vec2 p) {
    float wsum = 0.0;
    vec4 s = vec4(0.0);
    for (int i = 0; i < ${N_COL}; i++) {
      if (uCBc[i].w <= 0.0) continue;
      float d = length(p - uCBc[i].xy) / max(uCBc[i].z, 0.5);
      float w = exp(-4.0 * d * d);
      s += uCBs[i] * w;
      wsum += w;
    }
    return wsum > 1e-4 ? s / wsum : vec4(0.0, 0.0, 1.0, 0.0);
  }
  // The living close to a place (within a couple of metres), and how much of that life is newborn.
  vec2 cbNear(vec2 p) {
    float life = 0.0;
    float fresh = 0.0;
    for (int i = 0; i < ${N_RES}; i++) {
      vec4 r = uCBr[i];
      if (r.z <= 0.0) continue;
      vec2 d = p - r.xy;
      float w = r.z * exp(-dot(d, d) / 5.0);
      life += w;
      fresh += w * r.w;
    }
    return vec2(min(life, 1.5), min(fresh, 1.0));
  }
  // One structure's condition, from where it stands (its anchor): x vitality, y weathering, z renewal, w its own hash.
  vec4 cbStructure(vec2 anchor) {
    vec4 s = cbState(anchor);
    vec2 n = cbNear(anchor);
    // (Staged: the living near as the stage says, not as they are.)
    n.x *= uCBo.w;
    n.y = uCBo.y > 0.5 ? min(n.x * uCBo.z, 1.0) : n.y;
    float h = cbHash(floor(anchor * 3.0) + 0.37);
    float local = smoothstep(0.05, 0.9, n.x);
    // (Its own pace: some parts follow the colony's recent life, others its long history.)
    float colV = mix(s.x, s.y, 0.25 + 0.6 * h);
    float r = max(s.w * (0.35 + 0.65 * n.y), 0.8 * n.y);
    // (The colony's sustained life holds its whole body; the parts in use a little fuller; near a newborn, the old
    // body re-tensioned first.)
    float v = colV * (0.85 + 0.25 * local) + 0.45 * r * (1.0 - colV);
    // (Life close by holds weathering back: renewal reactivates parts of the body, not all of it.)
    float w = s.z * (1.0 - 0.55 * local);
    return vec4(clamp(v, 0.0, 1.0), clamp(w, 0.0, 1.0), clamp(r, 0.0, 1.0), h);
  }
`

/* --- the live state, observed as the simulation steps ---------------------------------------------------------- */

const RATES = { fast: 480, slow: 2700, weather: 10800, mend: 28800, renewal: 5400, every: 2 }
const state = new Map()
let STAGED = null
let enabled = false
const presenceOf = (l) => {
  let p = 0
  for (const r of l.residents) {
    if (r.stage === 'ended') continue
    const fill = r.need > 0 ? r.body / r.need : 0
    const f = Math.min(1, Math.max(0, (fill - 0.12) / (0.6 - 0.12)))
    p += 0.35 + 0.65 * f * f * (3 - 2 * f)
  }
  return Math.min(1.2, p / 3)
}
function observe(l) {
  const k = l.colony?.index
  if (k == null) return
  let s = state.get(k)
  if (!s) {
    const p = presenceOf(l)
    s = { t: l.t, vf: p, vs: p, w: 0, n: 0, seen: new Set(l.residents.map((r) => r.id)), born: new Map(), emptySince: null }
    state.set(k, s)
    return
  }
  const dt = l.t - s.t
  if (dt < RATES.every) return
  s.t = l.t
  const p = presenceOf(l)
  const e = (tau) => 1 - Math.exp(-dt / tau)
  s.vf += (p - s.vf) * e(RATES.fast)
  s.vs += (p - s.vs) * e(RATES.slow)
  if (p < 0.02) {
    if (s.emptySince == null) s.emptySince = l.t
    s.w += (1 - s.w) * e(RATES.weather)
  } else {
    s.emptySince = null
    s.w += (0 - s.w) * e(RATES.mend)
  }
  // A birth after an absence (the colony's slow vitality low, or its body weathered) renews it.
  for (const r of l.residents) {
    if (s.seen.has(r.id)) continue
    s.seen.add(r.id)
    s.born.set(r.id, l.t)
    if (r.stage !== 'ended' && (s.vs < 0.35 || s.w > 0.2)) s.n = 1
  }
  s.n *= 1 - e(RATES.renewal)
}

/** Whether the collective body is on (`?collective=`). */
export function collectiveOn() {
  return enabled
}

/** Observing the simulation (installed once, before any lifecycle steps; `?collective=` routes only). */
export function enableCollective() {
  if (!enabled) {
    enabled = true
    const step = Lifecycle.prototype.stepOnce
    Lifecycle.prototype.stepOnce = function (...a) {
      const out = step.apply(this, a)
      observe(this)
      return out
    }
  }
  COLLECTIVE.uCBo.value.set(1, 0, 0, 1)
}

/**
 * Staged states, by colony index ({ 4: { vf, vs, w, n }, ... }), and how much the living near count (`near`, 0..1)
 * and how fresh they are (`fresh`); null returns to the live state. A staged visual prototype: these are not the
 * simulation's.
 */
export function stageCollective(states, { near = 0, fresh = 0 } = {}) {
  STAGED = states
  if (states) COLLECTIVE.uCBo.value.set(COLLECTIVE.uCBo.value.x, 1, fresh, near)
  else COLLECTIVE.uCBo.value.set(COLLECTIVE.uCBo.value.x, 0, 0, 1)
}

/** Each frame: the colonies' states and the living near the architecture into the uniforms. */
export function updateCollective(lives) {
  let i = 0
  for (const l of lives) {
    if (i >= N_COL) break
    const c = l.colony
    const k = c.index
    const s = STAGED?.[k] ?? state.get(k) ?? { vf: 1, vs: 1, w: 0, n: 0 }
    COLLECTIVE.uCBc.value[i].set(c.x, c.z, c.radius + 1.2, 1)
    COLLECTIVE.uCBs.value[i].set(s.vf, s.vs, s.w, s.n)
    i++
  }
  for (; i < N_COL; i++) COLLECTIVE.uCBc.value[i].set(0, 0, 1, 0)
  // The living (and the recently ended, fading) close to the architecture: up to N_RES, nearest the visitor's colonies
  // first is not needed at this size (about 20 living).
  const list = []
  for (const l of lives) {
    const born = state.get(l.colony.index)?.born
    for (const r of l.residents) {
      if (r.stage === 'ended') {
        const since = r.stageTime ?? 0
        if (since > 900) continue
        list.push([r.desc.p[0], r.desc.p[2], 0.6 * (1 - since / 900), 0])
        continue
      }
      const fill = r.need > 0 ? r.body / r.need : 0
      // (A newborn's freshness: 1 at its birth, gone after half an hour.)
      const b = born?.get(r.id)
      const fresh = b != null ? 1 - Math.min(1, Math.max(0, (l.t - b) / 1800)) : 0
      list.push([r.desc.p[0], r.desc.p[2], Math.min(1, 0.45 + 0.55 * Math.min(1, fill / 0.55)), fresh])
    }
  }
  list.sort((a, b) => b[2] - a[2])
  for (let j = 0; j < N_RES; j++) {
    const r = list[j]
    if (r) COLLECTIVE.uCBr.value[j].set(r[0], r[1], r[2], r[3])
    else COLLECTIVE.uCBr.value[j].set(0, 0, 0, 0)
  }
}

/** For scripted reads (research): the live per-colony states. */
export function collectiveStates() {
  return Object.fromEntries([...state.entries()].map(([k, s]) => [k, { vf: +s.vf.toFixed(3), vs: +s.vs.toFixed(3), w: +s.w.toFixed(3), n: +s.n.toFixed(3), empty: s.emptySince != null }]))
}
