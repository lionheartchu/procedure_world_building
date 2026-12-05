// Study 96 (C06, docs/96), C2: the collective body as a reach, an initial proof of concept (headless only; the app is
// untouched). Installed by research/c06/collective.mjs when it is given a `C2` configuration.
//
// A colony's large tissue reaches further than its small residents. It slowly gathers dry residue lying outside every
// colony's ground (Study 92's "beyond reach") within `range` m of its own colony's edge, and never within `exclude` m
// of any living resident's foot (so nothing a resident could take up is taken). It holds what it gathered (to `cap`)
// and gives it back only for a new life:
//   seed  while its colony has no one living and its best establishment place (C03's criterion) holds less than
//         `target` × a newborn's share, it lays the shortfall there (keeping `reserve` for the pioneer);
//   lone  a lone pioneer (born while its colony had no one living), standing or dormant, is given its upkeep at its
//         foot (Study 95's one working lever), until another resident forms or the store is spent.
// Study 97 (`hold`, `seed.choose: 'cheapest'`): fewer, better-supported attempts. The tissue keeps gathering while its band
// still yields (its store grew by at least `hold.grow` over the last `hold.stall` s) unless full; then it seeds the place
// that needs the least matter to complete a newborn's share (not the best ratio, which favours central places with large
// needs), only to that share, and gives all the rest to the lone pioneer as its upkeep. Defaults: as Study 96.
// Provisional assumptions (a proof of concept, not a finished mechanism): every colony's tissue gathers, an abandoned
// colony's remains included; a band cell belongs to the nearest colony's tissue; gathered matter is held without loss.
// Nothing is made or lost: what the tissue gathers leaves the ground (each lifecycle's residue, by its sources in
// share), what it gives lies in its colony's ground tagged `store`, and the store is one more place in the ledger.
export const C2_DEFAULTS = {
  range: 3.0,
  exclude: 1.7,
  tau: 10800,
  every: 5,
  cap: 0.5,
  seed: { target: 1.15, reserve: 0.15, rate: 0.002, radius: 1.0, choose: 'ratio' },
  hold: null,
  lone: { cover: 1.0, radius: 0.7 },
}
export const STORE_ID = 'store'

const merge = (a, b) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b ?? {})) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...a[k], ...v } : v
  return out
}

export function installC2(config, { Lifecycle, DORMANCY, RENEW, LIFECYCLE, place, lives, cellColony, wet, res, size }) {
  const C = merge(C2_DEFAULTS, config)
  const proto = Lifecycle.prototype
  const cs = size / res
  const living = (l) => l.residents.filter((r) => r.stage !== 'ended')
  const upkeepOf = (r) => r.need * (r.stage === 'dormant' ? DORMANCY.upkeep.dormant : DORMANCY.upkeep.standing)

  // Each colony's band: dry cells beyond every colony's ground, within `range` m of this colony's edge, nearest to it.
  const cols = lives.map((l) => l.colony)
  const band = new Map(cols.map((c) => [c.index, []]))
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const cell = j * res + i
      if (cellColony[cell] >= 0 || wet[cell]) continue
      const x = (i + 0.5) * cs - size / 2
      const z = (j + 0.5) * cs - size / 2
      let best = null
      for (const c of cols) {
        const d = Math.hypot(x - c.x, z - c.z) - (c.radius + LIFECYCLE.margin)
        if (d > 0 && d <= C.range && (!best || d < best.d)) best = { d, k: c.index }
      }
      if (best) band.get(best.k).push({ cell, x, z })
    }

  // What lies in a cell, across every lifecycle's ground.
  const lying = (cell) => lives.reduce((s, l) => s + Math.max(0, l.residual[cell]), 0)
  // Take `share` of what a lifecycle's ground holds in a cell, every source in the same share (as uptake does).
  function draw(l, cell, share) {
    const m = l.residual[cell] * share
    if (!(m > 0)) return 0
    for (const g of l.bySource.values()) g[cell] -= g[cell] * share
    if (l.travel) l.forgetWay(cell, share)
    l.residual[cell] -= m
    l.version++
    return m
  }
  function deposit(l, x, z, radius, amount, kind) {
    const S = l.c2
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

  // The world's tissues gather (every `every` s of the first lifecycle's clock).
  let nextGather = 0
  function gather(t) {
    if (t < nextGather) return
    const dt = nextGather > 0 ? C.every : C.every
    nextGather = t + C.every
    const feet = []
    for (const l of lives) for (const r of living(l)) feet.push(r.desc.p[0], r.desc.p[2])
    const k = 1 - Math.exp(-dt / C.tau)
    for (const l of lives) {
      const S = l.c2
      let room = S.cap - S.held
      if (room <= 1e-9) continue
      for (const b of band.get(l.colony.index)) {
        let near = false
        for (let q = 0; q < feet.length; q += 2)
          if (Math.hypot(feet[q] - b.x, feet[q + 1] - b.z) < C.exclude) {
            near = true
            break
          }
        if (near) continue
        const there = lying(b.cell)
        if (there <= 1e-9) continue
        const want = Math.min(there * k, room)
        const share = want / there
        let got = 0
        for (const o of lives) got += draw(o, b.cell, share)
        S.held += got
        S.in += got
        S.minute.in += got
        room -= got
        if (room <= 1e-9) break
      }
    }
  }

  // Each colony's tissue gives (once a second of its own clock).
  function give(l) {
    const S = l.c2
    if (l.t < S.next) return
    const dt = S.next > 0 ? Math.max(1, l.t - S.last) : 1
    S.last = l.t
    S.next = l.t + 1
    const L = living(l)
    for (const r of L)
      if (!S.seen.has(r.id)) {
        S.seen.add(r.id)
        if (S.prevLiving === 0) S.pioneers.add(r.id)
      }
    S.prevLiving = L.length
    if (S.held <= 1e-9) return
    // (Study 97) The store's recent growth: is the band still yielding?
    S.hist.push([l.t, S.in])
    while (S.hist.length > 2 && l.t - S.hist[1][0] >= (C.hold?.stall ?? 0)) S.hist.shift()
    const yielding = C.hold && S.held < S.cap - 1e-6 && (l.t - S.hist[0][0] < C.hold.stall * 0.9 || S.in - S.hist[0][1] >= C.hold.grow)
    if (L.length === 0) {
      if (yielding && !S.seeding) return
      if (!S.seedAt || l.t - S.seedAt.t > 600) S.seedAt = { t: l.t, p: place(l, C.seed.choose) }
      const p = S.seedAt.p
      if (p) {
        // (C03's own establishment rule, the lifecycle's: `l.renew`.)
        const short = C.seed.target * l.renew.share * p.need - l.rawWithin(p.x, p.z, l.renew.reach)
        if (short > 0 && S.held > C.seed.reserve) {
          S.seeding = true
          deposit(l, p.x, p.z, C.seed.radius, Math.min(short, S.held - C.seed.reserve, C.seed.rate * dt), 'seed')
        }
      }
    } else if (L.length === 1) {
      S.seeding = false
      const r = L[0]
      if ((r.stage === 'holding' || r.stage === 'dormant') && S.pioneers.has(r.id)) deposit(l, r.desc.p[0], r.desc.p[2], C.lone.radius, C.lone.cover * upkeepOf(r) * dt, 'lone')
    }
  }

  const step = proto.stepOnce
  proto.stepOnce = function (...a) {
    const out = step.apply(this, a)
    if (this.c2) {
      if (this === lives[0]) gather(this.t)
      give(this)
    }
    return out
  }

  return {
    config: C,
    bandCells: Object.fromEntries([...band.entries()].map(([k, v]) => [k, v.length])),
    attach() {
      for (const l of lives) {
        const L = living(l)
        l.c2 = { held: 0, cap: C.cap, in: 0, out: 0, next: 0, last: l.t, seen: new Set(L.map((r) => r.id)), pioneers: new Set(), prevLiving: L.length, seedAt: null, minute: { in: 0, out: {} }, hist: [], seeding: false }
      }
    },
    /** Each colony's store and band now, and what moved this minute (then reset). */
    minute() {
      const out = {}
      for (const l of lives) {
        const S = l.c2
        const bandNow = band.get(l.colony.index).reduce((s, b) => s + lying(b.cell), 0)
        out[l.colony.index] = { held: S.held, in: S.minute.in, out: S.minute.out, cumIn: S.in, cumOut: S.out, band: bandNow }
        S.minute = { in: 0, out: {} }
      }
      return out
    },
    held() {
      return lives.reduce((s, l) => s + (l.c2?.held ?? 0), 0)
    },
  }
}
