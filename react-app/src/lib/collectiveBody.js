import * as THREE from 'three'
import { Lifecycle } from './lifecycle'

/**
 * Studies 93–94 (docs/93, docs/94, C06): the colony as a collective body, a visual prototype (`?collective=live` on a
 * Habitat route; off everywhere else, and then nothing here runs; staged states through `window.__collective.stage`).
 *
 * The colony's own architecture (its bloom films, Bridgework strands and films, beads) and its landmarks, placed once
 * from the world's history and otherwise unchanging, take a slow condition from the life the colony actually holds.
 * Representational only: the condition is observed from the simulation as it steps and changes nothing in it.
 *
 * Per colony, on the simulation's own clock (Study 94: three aspects, kept apart):
 *   - maintenance: sustained living presence, the capacity to keep the body standing (about 40 min; a landmark, being
 *     long-lived, about 2 h). Dormant residents maintain it as fully as awake ones: dormancy is not decline;
 *   - activity: what its inhabitants are doing now (about 6 min), in their own terms (LifecycleLayer's LIFE_STATES):
 *     awake and full, active; dormant, resting; losing ground (Study 92's starving), lower; filling, higher. Study 92's
 *     ordinary equilibrium (most of the living dormant) reads as a resting body, not a failing one;
 *   - history: weathering, accumulated while the body is not maintained (over hours) and mended, slower still, only
 *     while it is well maintained; and renewal, carried by each pioneer (a resident born into a weathered or
 *     unmaintained body): growing over its first quarter hour alive (Study 94's record: pioneers mostly live under
 *     half an hour) and fading after its end, around it only, so one brief recolonisation does not restore the body.
 * Study 94's 24 h record of seed 0: inhabited colonies' activity 0.28–0.53 (10th–90th percentile) after the first hours,
 * so a resting body (about 0.4) is drawn close to as placed, an active one fuller, a quiet one quieter.
 * Every structure reads these where it stands (its anchor) and takes its own share of them.
 */
const N_COL = 16
const N_RES = 32
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4())
export const COLLECTIVE = {
  // colony centre x, z, its reach, present (1)
  uCBc: { value: V4(N_COL) },
  // maintenance, activity, weathering, renewal (the colony's strongest pioneer, for reading)
  uCBs: { value: V4(N_COL) },
  // a landmark's slower maintenance and weathering
  uCBl: { value: V4(N_COL) },
  // the living (and pioneers lately ended) near the architecture: x, z, activity (0 once ended), renewal
  uCBr: { value: V4(N_RES) },
  // x on, y staged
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
  uniform vec4 uCBl[${N_COL}];
  uniform vec4 uCBr[${N_RES}];
  uniform vec4 uCBo;
  float cbHash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
  // The condition of the colony a place belongs to: a soft partition over the colonies' centres by distance over each
  // one's reach, so nothing has a seam; beyond every colony, as one long abandoned. l: a landmark's slower terms; c: the
  // centre it belongs to.
  vec4 cbColony(vec2 p, out vec2 l, out vec2 c) {
    float wsum = 0.0;
    vec4 s = vec4(0.0);
    l = vec2(0.0);
    c = vec2(0.0);
    for (int i = 0; i < ${N_COL}; i++) {
      if (uCBc[i].w <= 0.0) continue;
      float d = length(p - uCBc[i].xy) / max(uCBc[i].z, 0.5);
      float w = exp(-4.0 * d * d);
      s += uCBs[i] * w;
      l += uCBl[i].xy * w;
      c += uCBc[i].xy * w;
      wsum += w;
    }
    if (wsum < 1e-4) {
      l = vec2(0.0, 1.0);
      c = p;
      return vec4(0.0, 0.0, 1.0, 0.0);
    }
    l /= wsum;
    c /= wsum;
    return s / wsum;
  }
  // The living close to a place: x presence (within a couple of metres), y their activity, z renewal: the strongest
  // pioneer's, within its reach (which grows with it, 0.8 .. 2.5 m).
  vec3 cbNear(vec2 p) {
    float life = 0.0;
    float act = 0.0;
    float ren = 0.0;
    for (int i = 0; i < ${N_RES}; i++) {
      vec4 r = uCBr[i];
      if (r.z <= 0.0 && r.w <= 0.0) continue;
      vec2 d = p - r.xy;
      float dd = dot(d, d);
      float w = exp(-dd / 5.0);
      life += step(0.001, r.z) * w;
      act += r.z * w;
      float reach = 0.8 + 1.7 * r.w;
      ren = max(ren, r.w * (1.0 - smoothstep(0.45 * reach, reach, sqrt(dd))));
    }
    return vec3(min(life, 1.5), min(act, 1.0), ren);
  }
  // One structure's condition, from where it stands (its anchor): x integrity (1 as placed .. 0 its most declined),
  // y activity, z weathering, w renewal; h its own hashes (its exposure, its way of declining, its direction, its pace);
  // away: from its colony's centre to it.
  // (Study 97) The matter its colony's tissue holds under C2, as a share of a fill, read by cbStructure; 0 without C2.
  float cbFill = 0.0;
  vec4 cbStructure(vec2 anchor, out vec4 h, out vec2 away) {
    vec2 l;
    vec2 c;
    vec4 s = cbColony(anchor, l, c);
    cbFill = s.w;
    away = anchor - c;
    #ifdef CB_LANDMARK
    s.x = l.x;
    s.z = l.y;
    #endif
    vec3 n = cbNear(anchor);
    vec2 q = floor(anchor * 3.0);
    h = vec4(cbHash(q + 0.37), cbHash(q + 5.11), cbHash(q + 9.73), cbHash(q + 13.3));
    float local = smoothstep(0.05, 0.9, n.x);
    // (Its weathering: the exposed parts more, held back where life is close.)
    float W = clamp(s.z * (0.7 + 0.6 * h.x) * (1.0 - 0.45 * local), 0.0, 1.0);
    // (Its integrity: maintenance holds it, weathering undoes it, a renewing newborn re-tensions what is near it.)
    float decline = clamp(0.8 * W + 0.25 * (1.0 - s.x), 0.0, 1.0) * (1.0 - 0.85 * n.z);
    // (Study 97, provisional: s.w is the matter the colony's tissue holds under C2, as a share of a fill; the remains
    // regain tension and some body as matter gathers in them, and lose it again as they give it away. 0 without C2.)
    decline *= 1.0 - 0.6 * s.w;
    W *= 1.0 - 0.4 * s.w;
    // (Its activity: the colony's, the inhabitants near it, and a renewing newborn's.)
    float A = clamp(0.7 * s.y + 0.5 * n.y + 0.45 * n.z, 0.0, 1.0);
    return vec4(1.0 - decline, A, W, n.z);
  }
`

/* --- the condition, observed as the simulation steps ------------------------------------------------------------ */

// (Study 97) The C2 store at which a tissue reads as filled: about what an abandoned colony's tissue gathers (doc 96).
const C2_FULL = 0.12
const RATES = {
  every: 2,
  maintain: 2400,
  active: 360,
  weather: 10800,
  mend: 28800,
  landMaintain: 7200,
  landWeather: 21600,
  landMend: 57600,
  renewRise: 900,
  renewFade: 1800,
  trend: 300,
}
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const state = new Map()
let STAGED = null
let STAGE_OPTS = { near: 0, renew: 0 }
let enabled = false

// A resident's activity, in its own terms (LifecycleLayer LIFE_STATES: awake 0.66, asleep 0.34): awake, by its fill;
// dormant, resting; losing ground over five minutes (Study 92's starving, when dormant), lower; filling, higher.
function activityOf(r, trend) {
  const f = r.need > 0 ? r.body / r.need : 0
  let a = r.stage === 'dormant' ? 0.25 + 0.15 * ss(0.12, 0.4, f) : 0.55 + 0.45 * ss(0.34, 0.66, f)
  if (trend < -0.05) a *= 0.6
  else if (trend > 0.03) a = Math.min(1, a + 0.15)
  return a
}

function observe(l) {
  const k = l.colony?.index
  if (k == null) return
  let s = state.get(k)
  if (!s) {
    const occ = Math.min(1, l.residents.filter((r) => r.stage !== 'ended').length / 2)
    s = { t: l.t, M: occ, A: 0, W: 0, ML: occ, WL: 0, res: new Map(), renew: 0, seeded: false }
    state.set(k, s)
  }
  const dt = l.t - s.t
  if (dt < RATES.every && s.seeded) return
  s.t = l.t
  const e = (tau) => 1 - Math.exp(-Math.max(dt, 0) / tau)
  // Each resident: when born, whether a pioneer, its fill a few minutes ago (its trend), its activity, its end. (Those
  // standing when observing began are the colony's own, not pioneers.)
  let aSum = 0
  let living = 0
  for (const r of l.residents) {
    let o = s.res.get(r.id)
    const f = r.need > 0 ? r.body / r.need : 0
    if (!o) {
      // (An old contour, ended before observing began or let go since: nothing more to read.)
      if (r.stage === 'ended') continue
      o = { born: l.t, pioneer: s.seeded && (s.W > 0.2 || s.M < 0.3), fills: [[l.t, f]], a: 0, ended: null, ren: 0 }
      s.res.set(r.id, o)
    }
    if (r.stage === 'ended') {
      if (o.ended == null) {
        o.ended = l.t
        o.renAtEnd = o.ren
      }
      o.a = 0
      o.ren = o.pioneer ? o.renAtEnd * Math.max(0, 1 - (l.t - o.ended) / RATES.renewFade) : 0
      continue
    }
    if (l.t - o.fills[o.fills.length - 1][0] >= 30) o.fills.push([l.t, f])
    while (o.fills.length > 2 && l.t - o.fills[1][0] >= RATES.trend) o.fills.shift()
    const trend = l.t - o.fills[0][0] >= RATES.trend * 0.8 ? f - o.fills[0][1] : 0
    o.a = activityOf(r, trend)
    o.ren = o.pioneer ? ss(0, 1, (l.t - o.born) / RATES.renewRise) : 0
    aSum += o.a
    living++
  }
  s.seeded = true
  const occ = Math.min(1, living / 2)
  const act = living ? aSum / living : 0
  s.M += (occ - s.M) * e(RATES.maintain)
  s.A += (act - s.A) * e(RATES.active)
  s.ML += (occ - s.ML) * e(RATES.landMaintain)
  // Weathering, while it is not maintained (below half); mending, while it is well maintained (above half).
  const unkept = (M) => Math.max(0, 1 - M / 0.5)
  const kept = (M) => Math.max(0, (M - 0.5) / 0.5)
  s.W += (1 - s.W) * e(RATES.weather) * unkept(s.M) - s.W * e(RATES.mend) * kept(s.M)
  s.WL += (1 - s.WL) * e(RATES.landWeather) * unkept(s.ML) - s.WL * e(RATES.landMend) * kept(s.ML)
  let renew = 0
  for (const [id, o] of s.res) {
    if (o.ended != null && l.t - o.ended > RATES.renewFade) {
      s.res.delete(id)
      continue
    }
    renew = Math.max(renew, o.ren)
  }
  s.renew = renew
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
  COLLECTIVE.uCBo.value.set(1, 0, 0, 0)
}

/**
 * Staged conditions, by colony index ({ 4: { M, A, W, ML, WL }, ... }; a landmark's terms default to the colony's),
 * how much its living count near the architecture (`near`, 0..1), and how strongly they renew it (`renew`, as
 * pioneers that strong); null returns to the live. A staged visual prototype: these are not the simulation's.
 */
export function stageCollective(states, { near = 0, renew = 0 } = {}) {
  STAGED = states
  STAGE_OPTS = { near, renew }
  COLLECTIVE.uCBo.value.y = states ? 1 : 0
}

/** Each frame: the colonies' conditions and the living near the architecture into the uniforms. */
export function updateCollective(lives) {
  let i = 0
  for (const l of lives) {
    if (i >= N_COL) break
    const c = l.colony
    const k = c.index
    const st = STAGED?.[k]
    const s = st ? { M: st.M, A: st.A, W: st.W, ML: st.ML ?? st.M, WL: st.WL ?? st.W, renew: STAGE_OPTS.renew } : (state.get(k) ?? { M: 1, A: 0.5, W: 0, ML: 1, WL: 0, renew: 0 })
    COLLECTIVE.uCBc.value[i].set(c.x, c.z, c.radius + 1.2, 1)
    // (Study 97: w, the C2 tissue's fill when C2 runs; else 0, which the shader reads as nothing.)
    COLLECTIVE.uCBs.value[i].set(s.M, s.A, s.W, l.c2 ? Math.min(1, l.c2.held / C2_FULL) : 0)
    COLLECTIVE.uCBl.value[i].set(s.ML, s.WL, 0, 0)
    i++
  }
  for (; i < N_COL; i++) COLLECTIVE.uCBc.value[i].set(0, 0, 1, 0)
  // The living, and pioneers lately ended, near the architecture (about 20 living in the equilibrium).
  const list = []
  for (const l of lives) {
    const s = state.get(l.colony.index)
    const st = STAGED?.[l.colony.index]
    for (const r of l.residents) {
      const o = s?.res.get(r.id)
      if (st) {
        if (r.stage === 'ended' || STAGE_OPTS.near <= 0) continue
        list.push([r.desc.p[0], r.desc.p[2], (o?.a || 0.5) * STAGE_OPTS.near, STAGE_OPTS.renew])
        continue
      }
      if (!o) continue
      if (r.stage === 'ended') {
        if (o.ren > 0) list.push([r.desc.p[0], r.desc.p[2], 0, o.ren])
        continue
      }
      list.push([r.desc.p[0], r.desc.p[2], o.a, o.ren])
    }
  }
  list.sort((a, b) => b[2] + b[3] - (a[2] + a[3]))
  for (let j = 0; j < N_RES; j++) {
    const r = list[j]
    if (r) COLLECTIVE.uCBr.value[j].set(r[0], r[1], r[2], r[3])
    else COLLECTIVE.uCBr.value[j].set(0, 0, 0, 0)
  }
}

/** For scripted reads (research): the live conditions per colony. */
export function collectiveStates() {
  const r3 = (v) => +v.toFixed(3)
  return Object.fromEntries(
    [...state.entries()].map(([k, s]) => {
      let living = 0
      let pioneers = 0
      for (const o of s.res.values()) {
        if (o.ended == null) {
          living++
          if (o.pioneer) pioneers++
        }
      }
      return [k, { M: r3(s.M), A: r3(s.A), W: r3(s.W), ML: r3(s.ML), WL: r3(s.WL), renew: r3(s.renew), living, pioneers }]
    }),
  )
}
