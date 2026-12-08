/**
 * Study 106 (docs/106, research): an observer of the ecology's conditions at three scales, read-only (it changes nothing
 * in the simulation). Fed once a simulated minute (`update(snapshot)`), from a headless record (research/c06/
 * s106_observe.mjs) or the running page (`installObserver`), so both read the world the same way.
 *
 *   snapshot  { minute, colonies: [{ alive, dormant, bodies, births, endings, held, storeIn, storeOut }] }
 *             births and endings: in the minute just past; held: the colony's tissue store (C2), if any.
 *
 * Individual scale: the residents' own rules, untouched (nothing here). Colony scale, each a reading of its own
 * quantities, smoothed (EMA over `fast` and `slow` minutes) and held only once it has persisted:
 *   absence      no one living for `absent` min (its remains weathering)
 *   emergence    a birth after an absence, for up to `emerging` min, until established or gone (the world counts it
 *                only once the colony is still living `persist` min on)
 *   renewal      after an absence, never empty again for `established` min, with three or more lives born since:
 *                recolonised, generations overlapping
 *   sustained    someone living for `sustained` min without a break
 *   growth       its living matter (fast) above its own slow mean by `grow`, births not below endings
 *   decline      its living matter (fast) below its slow mean by `decline`, endings above births, for `persist` min
 *   dormancy     living, most of them dormant (`dormant`), neither growing nor declining: maintenance
 * World scale: the same quantities summed, and four collective conditions as weights (0–1), each from inspectable
 * readings with persistence, then eased (EMA `ease` min). The world's ordinary, resource-limited equilibrium (Study 92:
 * 15–23 living, living matter about 2.2–2.7, 5–9 colonies occupied, births ≈ endings) reads as none of them: neutral.
 * The arrival's adjustment (its first `arrival` min) is marked `arrival` and read as none of them (its endowment is
 * not flourishing, its losses not a decline).
 *   emergence    renewals and emergences after absence in the last 3 h, while occupancy rises
 *   flourishing  living matter above the equilibrium's range (`richFrom`–`richTo`), or life in more colonies than it
 *                holds (`wideFrom`–`wideTo`), births keeping pace with endings
 *   afterglow    (107) a contraction after abundance: colonies emptying or living matter falling against their slow
 *                means (`fallFrom`–`fallTo`, `ebbFrom`–`ebbTo`), while the world still remembers flourishing (its
 *                slow mean of the flourishing reading, `glowFrom`–`glowTo`). It fades as that memory and the slow
 *                means settle; nothing here is a timer
 *   decline      (107) a sustained decline below ordinary conditions: living matter or occupancy below the
 *                equilibrium's floor (`floorL`, `floorO`) and still falling, persisting `persistLong` min
 *   quiet        few colonies occupied (`quietO`) or little activity (births + endings an hour below `quietRate`),
 *                persisting: latency, absence
 */
export const OBS = {
  fast: 30, slow: 360, persist: 45, arrival: 240, ease: 45,
  absent: 30, emerging: 120, established: 90, sustained: 180, grow: 0.12, decline: 0.15, dormant: 0.6,
  richFrom: 2.9, richTo: 3.8, wideFrom: 9, wideTo: 12, fallFrom: 0.06, fallTo: 0.2, loseFrom: 0.15, loseTo: 0.35, quietO: [5, 3], quietRate: [9, 4],
  glowFrom: 0.02, glowTo: 0.1, ebbFrom: 0.1, ebbTo: 0.3, floorL: [2.4, 1.9], floorO: [5.5, 4], persistLong: 60,
}
export const COLONY_STATES = ['absence', 'emergence', 'renewal', 'decline', 'growth', 'dormancy', 'sustained', 'present']
export const WORLD_STATES = ['emergence', 'flourishing', 'afterglow', 'decline', 'quiet']

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const ema = (prev, x, tau) => (prev == null ? x : prev + (x - prev) / tau)

export function createObserver(n, opts = {}) {
  const O = { ...OBS, ...opts }
  const C = Array.from({ length: n }, () => ({ fast: null, slow: null, dorm: null, absentSince: 0, presentSince: null, emergeAt: null, emergeCounted: false, bornSince: [], renewAt: null, declineFor: 0, growFor: 0, births60: [], endings60: [], state: 'present' }))
  const W = { L: null, Lslow: null, O: null, Oslow: null, flSlow: 0, births: [], endings: [], renewals: [], emergences: [], w: { emergence: 0, flourishing: 0, afterglow: 0, decline: 0, quiet: 0 }, raw: null, persist: { decline: 0, quiet: 0, flourishing: 0, afterglow: 0 } }
  let last = null
  const win = (arr, m, span) => {
    while (arr.length && arr[0][0] <= m - span) arr.shift()
    return arr.reduce((s, v) => s + v[1], 0)
  }

  function update(snap) {
    const m = snap.minute
    let L = 0
    let N = 0
    let occ = 0
    let births = 0
    let endings = 0
    let held = 0
    let storeIn = 0
    let storeOut = 0
    snap.colonies.forEach((s, k) => {
      const c = C[k]
      L += s.bodies
      N += s.alive
      if (s.alive > 0) occ++
      births += s.births ?? 0
      endings += s.endings ?? 0
      held += s.held ?? 0
      storeIn += s.storeIn ?? 0
      storeOut += s.storeOut ?? 0
      c.fast = ema(c.fast, s.bodies, O.fast)
      // (The slow mean begins after the arrival's adjustment, so the adjustment is not read as a decline after it.)
      c.slow = m < O.arrival ? c.fast : ema(c.slow, s.bodies, O.slow)
      c.dorm = ema(c.dorm, s.alive ? s.dormant / s.alive : 0, O.fast)
      if (s.births) c.births60.push([m, s.births])
      if (s.endings) c.endings60.push([m, s.endings])
      const b60 = win(c.births60, m, 60)
      const e60 = win(c.endings60, m, 60)
      // Absence, and what follows it.
      if (s.alive === 0) {
        if (c.presentSince != null) c.absentSince = m
        c.presentSince = null
        c.emergeAt = null
        c.bornSince = []
      } else {
        if (c.presentSince == null) {
          c.presentSince = m
          // (After an absence long enough to count, this is an emergence.)
          if (m - c.absentSince >= O.absent && m > 0) {
            c.emergeAt = m
            c.emergeCounted = false
          }
        }
        if (c.emergeAt != null && s.births) c.bornSince.push(m)
        // (The world counts an emergence only once its colony is still living `persist` min on: a lone attempt that
        // fails within a pioneer's usual life is a fluctuation, not an emergence.)
        if (c.emergeAt != null && !c.emergeCounted && m - c.emergeAt >= O.persist) {
          c.emergeCounted = true
          W.emergences.push([m, 1])
        }
      }
      // Renewal: since an emergence, the colony never empty again for `established` min, and at least three lives born
      // since (successive, overlapping generations, not one pioneer's life).
      if (c.emergeAt != null && c.renewAt == null && m - c.emergeAt >= O.established && c.bornSince.length >= 3) {
        c.renewAt = m
        W.renewals.push([m, 1])
      }
      if (c.renewAt != null && (s.alive === 0 || m - c.renewAt > 360)) c.renewAt = null
      const rel = c.slow > 1e-6 ? c.fast / c.slow - 1 : 0
      c.declineFor = rel < -O.decline && e60 > b60 ? c.declineFor + 1 : 0
      c.growFor = rel > O.grow && b60 >= e60 ? c.growFor + 1 : 0
      let state = 'present'
      if (s.alive === 0) state = m - c.absentSince >= O.absent ? 'absence' : 'present'
      else if (c.renewAt != null && m - c.renewAt < 180) state = 'renewal'
      else if (c.emergeAt != null && m - c.emergeAt < O.emerging) state = 'emergence'
      else if (c.declineFor >= O.persist) state = 'decline'
      else if (c.growFor >= O.persist / 1.5) state = 'growth'
      else if (c.dorm >= O.dormant) state = 'dormancy'
      else if (m - c.presentSince >= O.sustained) state = 'sustained'
      c.state = state
    })
    // The world.
    W.L = ema(W.L, L, O.fast)
    W.Lslow = m < O.arrival ? W.L : ema(W.Lslow, L, O.slow)
    W.O = ema(W.O, occ, O.fast)
    W.Oslow = m < O.arrival ? W.O : ema(W.Oslow, occ, O.slow)
    W.births.push([m, births])
    W.endings.push([m, endings])
    const b60 = win(W.births, m, 60)
    const e60 = win(W.endings, m, 60)
    const ren = win(W.renewals, m, 180)
    const emg = win(W.emergences, m, 180)
    const arrival = m < O.arrival
    const fall = W.Lslow > 1e-6 ? 1 - W.L / W.Lslow : 0
    // Each condition's reading (0–1) now, then held only once it has persisted, then eased.
    const raw = {
      emergence: arrival ? 0 : Math.min(1, smooth(0, 1, (emg + 2 * ren) / 3) * (W.O >= W.Oslow - 0.05 ? 1 : 0.5)),
      flourishing: arrival ? 0 : Math.max(smooth(O.richFrom, O.richTo, W.L), smooth(O.wideFrom, O.wideTo, W.O)) * (b60 >= 0.8 * e60 ? 1 : 0.5),
      // (107) A contraction after abundance, while the world remembers it.
      afterglow: arrival ? 0 : smooth(O.glowFrom, O.glowTo, W.flSlow) * Math.max(smooth(O.fallFrom, O.fallTo, fall), smooth(O.ebbFrom, O.ebbTo, W.Oslow > 1e-6 ? 1 - W.O / W.Oslow : 0)),
      // (107) A decline below ordinary conditions, still falling.
      decline: arrival ? 0 : Math.max(smooth(O.floorL[0], O.floorL[1], W.L), smooth(O.floorO[0], O.floorO[1], W.O)) * Math.max(smooth(0.04, 0.15, fall), smooth(0.08, 0.25, W.Oslow > 1e-6 ? 1 - W.O / W.Oslow : 0)) * (e60 > b60 ? 1 : 0.5),
      quiet: arrival ? 0 : Math.max(smooth(O.quietO[0], O.quietO[1], W.O), smooth(O.quietRate[0], O.quietRate[1], b60 + e60)),
    }
    for (const k of ['decline', 'quiet', 'flourishing', 'afterglow']) W.persist[k] = raw[k] > 0.25 ? W.persist[k] + 1 : 0
    const held2 = {
      emergence: raw.emergence,
      flourishing: W.persist.flourishing >= O.persist ? raw.flourishing : 0,
      afterglow: W.persist.afterglow >= O.persist ? raw.afterglow : 0,
      decline: W.persist.decline >= O.persistLong ? raw.decline : 0,
      quiet: W.persist.quiet >= O.persist ? raw.quiet : 0,
    }
    let sum = 0
    for (const k of WORLD_STATES) {
      W.w[k] = ema(W.w[k], held2[k], O.ease)
      sum += W.w[k]
    }
    const scale = sum > 1 ? 1 / sum : 1
    // (The world's memory of flourishing, over the slow mean.)
    W.flSlow = m < O.arrival ? 0 : ema(W.flSlow, W.w.flourishing * scale, O.slow)
    W.raw = raw
    last = {
      minute: m, arrival,
      world: { living: N, livingMatter: +L.toFixed(4), livingMatterFast: +W.L.toFixed(4), livingMatterSlow: +W.Lslow.toFixed(4), occupied: occ, birthsHour: b60, endingsHour: e60, renewals3h: ren, emergences3h: emg, held: +held.toFixed(4), storeIn, storeOut },
      weights: Object.fromEntries(WORLD_STATES.map((k) => [k, +(W.w[k] * scale).toFixed(4)])),
      readings: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, +v.toFixed(3)])),
      colonies: C.map((c) => c.state),
    }
    return last
  }
  return { update, state: () => last, options: O }
}

/**
 * The live page (Study 106's route): observes the Habitat's own lifecycles once a simulated minute of the first one's
 * clock, through `?at=` stepping and ordinary time alike, by wrapping `stepOnce` (as C2 is installed). Births and endings
 * are counted from the residents' own lists. `window.__ecology` reads it.
 */
export function installObserver(Lifecycle, lives, opts = {}) {
  const obs = createObserver(lives.length, opts)
  const t0 = lives[0].t
  let next = 60
  const known = lives.map((l) => new Map(l.residents.map((r) => [r.id, r.stage])))
  const history = []
  const proto = Lifecycle.prototype
  const step = proto.stepOnce
  proto.stepOnce = function (...a) {
    const out = step.apply(this, a)
    if (this === lives[0] && this.t - t0 >= next) {
      const minute = Math.round(next / 60)
      next += 60
      const colonies = lives.map((l, k) => {
        let alive = 0
        let dormant = 0
        let bodies = 0
        let births = 0
        let endings = 0
        for (const r of l.residents) {
          const was = known[k].get(r.id)
          if (was === undefined) births++
          if (r.stage === 'ended' && was !== undefined && was !== 'ended') endings++
          known[k].set(r.id, r.stage)
          if (r.stage === 'ended') continue
          alive++
          if (r.stage === 'dormant') dormant++
          bodies += r.body + (r.owed ?? 0)
        }
        const S = l.c2
        const s = { alive, dormant, bodies, births, endings, held: S?.held ?? 0, storeIn: S ? S.in - (S._obsIn ?? 0) : 0, storeOut: S ? S.out - (S._obsOut ?? 0) : 0 }
        if (S) {
          S._obsIn = S.in
          S._obsOut = S.out
        }
        return s
      })
      const st = obs.update({ minute, colonies })
      history.push({ m: minute, w: st.weights, L: st.world.livingMatter, O: st.world.occupied })
      if (history.length > 2000) history.shift()
    }
    return out
  }
  const api = { state: () => obs.state(), history: () => history, options: obs.options }
  if (typeof window !== 'undefined') window.__ecology = api
  return api
}
