// Study 95 (C06, docs/95), C1: the collective body as a store, a functional research experiment (headless only; the
// app is untouched). Installed by research/c06/collective.mjs when it is given a `C1` configuration; without one the
// runner is exactly Study 92's.
//
// Each colony's collective tissue holds a finite store of matter. Nothing is made or lost: the store is one more place
// in the ledger, and every amount that enters it leaves a resident's spending, and every amount that leaves it lies in
// that colony's ground as residue (its source `store`), taken up by the existing uptake like any other residue.
//
//   source    `divert` of the upkeep a resident would lay in the ground around its foot (after the support tissue has
//             taken what goes to a calling need: gifts are untouched), while the store is below `cap`. `when`:
//             'always', or 'good' (only while the colony's living hold at least `good.fill` on average and none is
//             below `rescue.below`: a store filled in good times). `minLiving` (> 1): only while at least that many
//             are living, so a lone resident's spending never passes through the store back to itself.
//   endow     at arrival, `endow` of each living resident's body goes into its colony's store (a conserved initial
//             allocation: the same matter, held by the tissue instead of the bodies). 0: stores start empty.
//   releases  (any of)
//             rescue   a resident below `rescue.below` of its need (Study 92: dormant at fill ≤ 0.2 and losing, 96–98%
//                      end within 20 min) is given, at its foot, `cover` × what its upkeep costs, until it is back at
//                      `rescue.until`
//             lone     a colony's only living resident (a pioneer, or the last of a colony) is given `cover` × its
//                      upkeep: alone, it cannot take up what it spends, and Study 92's pioneers die in about half an
//                      hour, before their own shed could hold a second newborn's share. `lone.pioneersOnly`: only a
//                      pioneer (born while its colony had no one living), not the last of a declining colony
//             seed     a colony with no one living raises its best establishment place (C03's rule: raw residue within
//                      reach against a newborn's need) toward `target` × that share, `1/tau` of its store a second, and
//                      holds the rest for a pioneer
//             trickle  (a comparison) `1/tau` of the store a second into the ground around its living (or its best
//                      place), whatever their state: a plain delay buffer
//
// The store's matter enters the ground without resetting its rest (it seeps from tissue, it does not land as a film).
export const C1_DEFAULTS = {
  divert: 0.1,
  when: 'always',
  cap: 0.4,
  endow: 0,
  releases: ['rescue', 'lone', 'seed'],
  good: { fill: 0.45 },
  minLiving: 1,
  rescue: { below: 0.22, until: 0.3, cover: 1.5, radius: 0.7 },
  lone: { cover: 1.0, radius: 0.7, pioneersOnly: false },
  seed: { target: 1.15, tau: 1800, radius: 1.0 },
  trickle: { tau: 7200, radius: 0.9 },
}
export const STORE_ID = 'store'

const merge = (a, b) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b ?? {})) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...a[k], ...v } : v
  return out
}

/**
 * Installs C1 on the lifecycle class (wrapping `spendToNeed`, `layShed` and `stepOnce`; each wrapper acts only on a
 * lifecycle given a store by `attach`). `place(l)`: the runner's best establishment place for a colony,
 * { x, z, need, m } (C03's own criterion), or null.
 */
export function installC1(config, { Lifecycle, DORMANCY, RENEW, place }) {
  const C = merge(C1_DEFAULTS, config)
  const proto = Lifecycle.prototype
  const upkeepOf = (r) => r.need * (r.stage === 'dormant' ? DORMANCY.upkeep.dormant : DORMANCY.upkeep.standing)
  const living = (l) => l.residents.filter((r) => r.stage !== 'ended')

  function divert(l, r, amount) {
    const S = l.c1
    if (!(amount > 0) || S.held >= S.cap - 1e-12) return amount
    if (C.when === 'good' && !S.good) return amount
    if (C.minLiving > 1 && !(S.nLiving >= C.minLiving)) return amount
    const d = Math.min(amount * C.divert, S.cap - S.held)
    S.held += d
    S.in += d
    S.minute.in += d
    return amount - d
  }

  // The store's matter into this colony's ground, footprint-weighted around (x, z), tagged as the store's.
  function deposit(l, x, z, radius, amount, kind) {
    const S = l.c1
    amount = Math.min(amount, S.held)
    if (!(amount > 1e-12)) return 0
    const cells = []
    let sum = 0
    l.footprint(x, z, radius, (c, w) => {
      cells.push(c, w)
      sum += w
    })
    if (sum <= 0) return 0
    let g = l.bySource.get(STORE_ID)
    if (!g) l.bySource.set(STORE_ID, (g = new Float32Array(l.residual.length)))
    for (let k = 0; k < cells.length; k += 2) {
      const m = (amount * cells[k + 1]) / sum
      l.residual[cells[k]] += m
      g[cells[k]] += m
    }
    S.held -= amount
    S.out += amount
    S.minute.out[kind] = (S.minute.out[kind] ?? 0) + amount
    l.version++
    return amount
  }

  // Once a second of the colony's own time.
  function storeStep(l) {
    const S = l.c1
    if (l.t < S.next) return
    const dt = S.next > 0 ? Math.max(1, l.t - S.last) : 1
    S.last = l.t
    S.next = l.t + 1
    const L = living(l)
    S.nLiving = L.length
    // (Pioneers: residents first seen while their colony had no one else living.)
    if (C.lone.pioneersOnly) {
      for (const r of L)
        if (!S.seen.has(r.id)) {
          S.seen.add(r.id)
          if (S.prevLiving === 0) S.pioneers.add(r.id)
        }
      S.prevLiving = L.length
    }
    const fills = L.map((r) => (r.need > 0 ? r.body / r.need : 0))
    S.good = L.length > 0 && fills.reduce((a, b) => a + b, 0) / L.length >= C.good.fill && fills.every((f) => f >= C.rescue.below)
    if (S.held <= 1e-9) return
    const has = (k) => C.releases.includes(k)
    if (L.length === 0) {
      if (has('seed')) {
        if (!S.seedAt || l.t - S.seedAt.t > 600) S.seedAt = { t: l.t, p: place(l) }
        const p = S.seedAt.p
        // (C03's own establishment rule, the lifecycle's `l.renew`. Study 96 found that Study 95 read the space's
        // renewal settings here instead, so its seed release could never fire.)
        if (p && l.rawWithin(p.x, p.z, l.renew.reach) < C.seed.target * l.renew.share * p.need) deposit(l, p.x, p.z, C.seed.radius, (S.held * dt) / C.seed.tau, 'seed')
      }
    } else {
      S.seedAt = null
      if (has('lone') && L.length === 1) {
        const r = L[0]
        if ((r.stage === 'holding' || r.stage === 'dormant') && (!C.lone.pioneersOnly || S.pioneers.has(r.id))) {
          deposit(l, r.desc.p[0], r.desc.p[2], C.lone.radius, C.lone.cover * upkeepOf(r) * dt, 'lone')
          S.lone.add(r.id)
        }
      } else if (has('rescue')) {
        L.forEach((r, i) => {
          if (r.stage !== 'holding' && r.stage !== 'dormant') return
          if (fills[i] < C.rescue.below) S.rescuing.add(r.id)
          else if (fills[i] >= C.rescue.until) S.rescuing.delete(r.id)
          if (S.rescuing.has(r.id)) deposit(l, r.desc.p[0], r.desc.p[2], C.rescue.radius, C.rescue.cover * upkeepOf(r) * dt, 'rescue')
        })
      }
    }
    if (has('trickle') && S.held > 1e-9) {
      const r = L.length ? L[Math.floor((l.t * 7.31) % L.length)] : null
      const p = r ? { x: r.desc.p[0], z: r.desc.p[2] } : place(l)
      if (p) deposit(l, p.x, p.z, C.trickle.radius, (S.held * dt) / C.trickle.tau, 'trickle')
    }
  }

  const spend = proto.spendToNeed
  proto.spendToNeed = function (r, amount) {
    const rest = spend.call(this, r, amount)
    return this.c1 ? divert(this, r, rest) : rest
  }
  const lay = proto.layShed
  proto.layShed = function () {
    // (Without the support tissue spending is laid straight from what it owes.)
    if (this.c1 && !this.support) for (const r of this.residents) if ((r.owed ?? 0) > 0) r.owed = divert(this, r, r.owed)
    return lay.call(this)
  }
  const step = proto.stepOnce
  proto.stepOnce = function (...a) {
    const out = step.apply(this, a)
    if (this.c1) storeStep(this)
    return out
  }

  return {
    config: C,
    /** Gives each lifecycle its store (from now on), and the conserved endowment if asked. */
    attach(lives) {
      for (const l of lives) {
        l.c1 = { held: 0, cap: C.cap, in: 0, out: 0, endowed: 0, next: 0, last: l.t, good: false, rescuing: new Set(), lone: new Set(), seedAt: null, minute: { in: 0, out: {} }, nLiving: living(l).length, seen: new Set(living(l).map((r) => r.id)), pioneers: new Set(), prevLiving: living(l).length }
        if (C.endow > 0)
          for (const r of living(l)) {
            const d = Math.min(r.body * C.endow, l.c1.cap - l.c1.held)
            if (d <= 0) continue
            r.body -= d
            l.c1.held += d
            l.c1.endowed += d
          }
      }
    },
    /** Each colony's store now, and what moved this minute (then reset). */
    minute(lives) {
      const out = {}
      for (const l of lives) {
        const S = l.c1
        out[l.colony.index] = { held: S.held, in: S.minute.in, out: S.minute.out, cumIn: S.in, cumOut: S.out }
        S.minute = { in: 0, out: {} }
      }
      return out
    },
    held(lives) {
      return lives.reduce((s, l) => s + (l.c1?.held ?? 0), 0)
    },
  }
}
