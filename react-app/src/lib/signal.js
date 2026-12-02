/**
 * Study 39 (M5R2S, `/habitat/m5r2s`): one real signal followed, read only. The commons' cue (lib/morph.js) is
 * the signal: a release breathes it into the air, the air carries it, residents gather it. Nothing here writes
 * to the commons or the lifecycles, and nothing here is matter.
 *
 *   - `puffPath`: where a puff has been, step by step since its release, carried again exactly as the commons
 *     carries it (the same air, the same steps, the same rounding), since the commons keeps only its last few
 *     places
 *   - `cueTerms`: the cue at a place as a resident gathers it, puff by puff: the terms of the commons' `cueAt`,
 *     with the same rule for a resident's own puffs
 *   - `Acknowledging`: which residents the cue has actually reached (the reading a resident's gathering takes
 *     crossing the level it registers), from which side, and when; the debug record of each arrival
 */

import { airWaves } from './air'

export const SIGNAL = {
  /**
   * The cue a resident's gathering registers (cue units): a puff reaching a resident at least this much has
   * arrived there. The same level from which M4C's veils show (Habitat.jsx CUE_VEIL.range).
   */
  arrive: 0.0012,
  /** The acknowledgement: how long it takes to rise, to cross the sheet, to fade (s); a new arrival within `merge` s renews it. */
  ack: { rise: 0.5, cross: 1.8, fade: 4.5, merge: 6 },
  /** Kept per puff: at most this many steps of its path (the commons' own life, 220 s). */
  pathSteps: 2300,
}

/** An acknowledgement's strength from the cue gathered: 0.5 at the level that registers, 1 at ten times it. */
const strengthOf = (cue) => (cue < SIGNAL.arrive ? 0 : Math.min(1, 0.5 + 0.5 * (Math.log(cue / SIGNAL.arrive) / Math.log(10))))

const smoothstep = (e0, e1, x) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1)
  return t * t * (3 - 2 * t)
}

/**
 * A puff's path: x and z (Float32Array, rounded as the commons rounds them) at each world step from its birth,
 * carried to world step `n`. Kept on the puff's record in `cache` and extended only as far as needed. As the
 * commons's `carryOne`: the air at the step's time at the place it was, at the commons' carry and height.
 */
export function puffPath(commons, p, n, cache) {
  const K = commons.K
  let e = cache.get(p.id)
  if (!e) {
    e = { xs: new Float32Array(SIGNAL.pathSteps), zs: new Float32Array(SIGNAL.pathSteps), last: 0, gone: false }
    e.xs[0] = p.x0
    e.zs[0] = p.z0
    cache.set(p.id, e)
  }
  const air = commons.air.current
  const controls = { drift: air.drift, curl: air.curl }
  const half = commons.world.size / 2 - 0.2
  const to = Math.min(n - p.born, SIGNAL.pathSteps - 1)
  while (e.last < to) {
    let x = e.xs[e.last]
    let z = e.zs[e.last]
    const m = p.born + e.last + 1
    if (!e.gone) {
      const w = airWaves(x, commons.floorAt(x, z) + K.height, z, m * K.step, controls)
      x += w.vx * K.carry * K.step
      z += w.vz * K.carry * K.step
      if (Math.abs(x) > half || Math.abs(z) > half) e.gone = true
    }
    e.last++
    e.xs[e.last] = x
    e.zs[e.last] = z
  }
  return e
}

/**
 * The cue at (x, z) as it was at world step m, puff by puff: [{ p, v, x, z }] for each puff that reaches it (as
 * the commons' `cueAt` sums them, excluding a resident's own by the commons' own rule: its number, and with
 * `ownByColony` its colony too).
 */
export function cueTerms(commons, x, z, m, self = null, least = 0, selfColony = null) {
  const K = commons.K
  const k = (m % K.ring + K.ring) % K.ring
  const out = []
  for (const p of commons.puffs) {
    if (p.born > m || p.at < m || m - p.at <= -K.ring) continue
    if (self && p.resident === self && (!K.ownByColony || p.colony === selfColony)) continue
    const { s, r, age } = commons.shape(p, m)
    if (age > K.life) continue
    const dx = p.xs[k] - x
    const dz = p.zs[k] - z
    const d2 = (dx * dx + dz * dz) / (r * r)
    if (d2 > 9) continue
    const v = s * Math.exp(-d2)
    if (v >= least) out.push({ p, v, x: p.xs[k], z: p.zs[k] })
  }
  return out
}

/**
 * Which residents the cue has reached, read from the commons as their gathering reads it (the world step of
 * their last gathering, less the commons' lag). A puff has arrived at a resident when its own term there first
 * reaches `SIGNAL.arrive`. Each arrival starts (or renews) that resident's acknowledgement, from the side the
 * puff is on. What had already arrived when this began is taken as known, not shown. Presentation only.
 */
export class Acknowledging {
  constructor(commons) {
    this.commons = commons
    /** resident (object) → { lifecycle, seen: Set of puff ids, ack: { t0, side, k, puff } | null } */
    this.of_ = new Map()
    /** Every arrival seen, in order: the debug record. */
    this.arrivals = []
    this.started = false
    this.step = -1
  }

  /** Read the commons as it now stands. `t` the page's clock (s), on which acknowledgements are timed. */
  update(lifecycles, t) {
    const C = this.commons
    const K = C.K
    if (C.n === this.step) return
    this.step = C.n
    const w = Math.floor(C.n / K.every) * K.every
    const m = w - K.lag
    for (const life of lifecycles) {
      for (const r of life.residents) {
        if (r.stage === 'ended') continue
        let e = this.of_.get(r)
        if (!e) this.of_.set(r, (e = { lifecycle: life, seen: new Set(), ack: null }))
        for (const term of cueTerms(C, r.desc.p[0], r.desc.p[2], m, r.id, SIGNAL.arrive, life.colony.index)) {
          if (e.seen.has(term.p.id)) continue
          e.seen.add(term.p.id)
          if (!this.started) continue
          const dx = term.x - r.desc.p[0]
          const dz = term.z - r.desc.p[2]
          const d = Math.hypot(dx, dz)
          const side = d > 1e-3 ? [dx / d, dz / d] : [Math.cos(r.desc.lean), Math.sin(r.desc.lean)]
          // How strongly: by all the cue it is gathering (its own reading), not this puff's alone.
          const k = strengthOf(Math.max(term.v, r.cue ?? 0))
          const a = e.ack
          if (a && t - a.t0 < SIGNAL.ack.merge) {
            a.k = Math.max(a.k, k)
            a.renewed = t
          } else e.ack = { t0: t, side, k, puff: term.p.id }
          this.arrivals.push({
            n: m,
            t,
            puff: term.p.id,
            from: [term.p.colony, term.p.resident],
            born: term.p.born,
            to: [life.colony.index, r.id],
            cue: term.v,
            at: [r.desc.p[0], r.desc.p[2]],
            puffAt: [term.x, term.z],
            stage: r.stage,
            full: r.need > 0 ? r.taken / r.need : 1,
          })
        }
        // While it is still answering, it answers as strongly as what it gathers has since become.
        const a = e.ack
        if (a && t - (a.renewed ?? a.t0) < SIGNAL.ack.merge) a.k = Math.max(a.k, strengthOf(r.cue ?? 0))
      }
    }
    this.started = true
  }

  /** Resident r's acknowledgement now, or null: { level (0..1), front (0 at the side it arrived from .. 1 across), side [x, z] }. */
  of(r, t) {
    const e = this.of_.get(r)
    const a = e?.ack
    if (!a) return null
    const A = SIGNAL.ack
    const age = t - a.t0
    const since = t - (a.renewed ?? a.t0)
    if (age < 0 || since > A.cross + A.fade * 3) return null
    const level = a.k * smoothstep(0, A.rise, age) * Math.exp(-Math.max(0, since - A.cross) / A.fade)
    return { level, front: Math.min(1.4, age / A.cross), side: a.side }
  }
}
