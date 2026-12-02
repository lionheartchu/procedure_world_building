// C04 (docs/78), headless: weathering and material recycling on ahab11. The space is built as the Habitat builds it,
// renewal turned on at arrival as /habitat/ahab11 does, with one weathering variant (lib/lifecycle.js WEATHER, its
// opt-in `slow`), then every lifecycle stepped together, as `?at=` steps them. Only weathering differs between modes:
// establishment, seedlings, exchange, support and film release are ahab11's. Everything below the build is a record.
//
//   MODE   w0 (ahab11 unchanged) | w1f | w1l | w2s | w2m | w2l   (below)      SEED  0: the page's
//          or custom: KEEPS, TAU, SLOW (seconds) over ahab11's weathering     MIN   simulated minutes after arrival
//   OUT    output folder      GROW=0  no formations      CP  checkpoint minutes (maps, potentials, memory)
//
//   node --import ./register.mjs weathering.mjs      (from this folder)
//
// Rates are set against a resident's lifespan: L = 2400 s, the median lifespan of a newborn in C03's ahab11 runs
// (37–42 min over five seeds; docs/78). Study 32's labile time constant (150 s) is L/16.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const SRC = process.env.SRC ?? fileURLToPath(new URL('../../react-app/src', import.meta.url))
const OUT = process.env.OUT ?? '.'
const MODE = process.env.MODE ?? 'w0'
const SEED = +(process.env.SEED ?? 0)
const MIN = +(process.env.MIN ?? 1440)
const CP = new Set((process.env.CP ?? '0,60,120,240,480,720,960,1200,1440,2160,2880').split(',').map(Number))
const GROW = process.env.GROW !== '0'

const { SPACES, LOOKS, withLook } = await import(SRC + '/lib/habitat.js')
const { deriveWorld } = await import(SRC + '/lib/deriveWorld.js')
const { gatherPockets } = await import(SRC + '/lib/habitatPockets.js')
const { composeSpace } = await import(SRC + '/lib/habitatCompose.js')
const { Exchange, LIFECYCLE, Lifecycle, RENEW: RENEW_RULES, WEATHER } = await import(SRC + '/lib/lifecycle.js')
const { SUPPORT, Support } = await import(SRC + '/lib/support.js')
const { Commons, MORPH, prerunTogether } = await import(SRC + '/lib/morph.js')
const { ACCRETION, AccretionField, clearOfFeet } = await import(SRC + '/lib/accretion.js')
const { bloomFits } = await import(SRC + '/lib/scatter.js')
const KIT = await import(SRC + '/lib/accretionV7.js')
const FIELD_SIZE = 26

const L = 2400
// Each mode's weathering, over ahab11's (Study 32's WEATHER: labile above 15 % at 150 s, after 30 s; remnant kept).
const MODES = {
  w0: true, //                                     W0: ahab11 unchanged
  w1f: { keeps: 0 }, //                            W1: one pool, all of it at Study 32's labile rate (150 s)
  w1l: { keeps: 0, tau: L }, //                    W1: one pool, all of it at a lifespan (2400 s)
  w2s: { slow: 2 * L }, //                         W2: labile at 150 s; remnant at 2 lifespans (80 min)
  w2m: { slow: 8 * L }, //                         W2: remnant at 8 lifespans (5.3 h)
  w2l: { slow: 32 * L }, //                        W2: remnant at 32 lifespans (21.3 h)
}
let weather = MODES[MODE] ?? true
if (process.env.KEEPS || process.env.TAU || process.env.SLOW) {
  weather = { ...(weather === true ? {} : weather) }
  if (process.env.KEEPS) weather.keeps = +process.env.KEEPS
  if (process.env.TAU) weather.tau = +process.env.TAU
  if (process.env.SLOW) weather.slow = +process.env.SLOW
}
const RENEW = { ...SPACES.ahab11.renew, weather }
const W = { ...WEATHER, ...(weather === true ? {} : weather) }
const SP = SPACES.ahab11
const TAG = `${MODE}${process.env.KEEPS ? `-k${process.env.KEEPS}` : ''}${process.env.TAU ? `-t${process.env.TAU}` : ''}${process.env.SLOW ? `-s${process.env.SLOW}` : ''}_s${SEED}`

/* --- records (wrapping the app's methods; each calls the original and only notes what happened) --------------- */

let T = 0
const GEN = new Map()
const REC = new Map()
const OBJ = new Map()
const keyOf = (l, r) => `${l.colony.index}:${r.id}`
const proto = Lifecycle.prototype
const origForm = proto.form
proto.form = function (site, home) {
  // What lay where it formed, by source (the residue under its place). Weathered matter is recorded as the dead
  // resident's own residue, so `onRemains` (residue whose source had ended by then) is a nurse-log reading: how much
  // of the ground a newborn rose from was a dead resident's.
  const prov = this.provenance(site.x, site.z)
  let total = 0
  let dead = 0
  for (const [k, v] of Object.entries(prov)) {
    total += v
    const src = this.residents.find((o) => `#${o.id}` === k)
    if (src && src.stage === 'ended') dead += v
  }
  const n0 = this.residents.length
  origForm.call(this, site, home)
  if (this.residents.length > n0) {
    const r = this.residents[this.residents.length - 1]
    const key = keyOf(this, r)
    OBJ.set(key, r)
    REC.set(key, { key, colony: this.colony.index, born: T, need: +r.need.toFixed(3), m: +site.m.toFixed(3), at: [+site.x.toFixed(2), +site.z.toFixed(2)], onRemains: total > 0 ? +(dead / total).toFixed(3) : 0 })
  }
}
// The generation by what its body was actually taken from (C03's `genT`): at least a quarter from one source.
const GENT = new Map()
function bodyOrigin(l, r) {
  const by = new Map()
  let sum = 0
  let other = 0
  let contour = 0
  for (const [k, v] of Object.entries(r.takenFrom ?? {})) {
    let src = null
    let m = /^residue of colony (\d+) #(\d+)$/.exec(k)
    if (m) {
      src = `${m[1]}:${m[2]}`
      other += v
    } else if ((m = /^(residue|contour) of #(\d+)$/.exec(k))) {
      src = `${l.colony.index}:${m[2]}`
      if (m[1] === 'contour') contour += v
    }
    if (!src) continue
    by.set(src, (by.get(src) ?? 0) + v)
    sum += v
  }
  let genT = 1
  for (const [src, v] of by) if (v >= 0.25 * sum && GENT.has(src)) genT = Math.max(genT, GENT.get(src) + 1)
  return { genT, fromOther: sum > 0 ? other / sum : 0, fromContour: sum > 0 ? contour / sum : 0 }
}
const origTo = proto.to
proto.to = function (r, stage) {
  const key = keyOf(this, r)
  let rec = REC.get(key)
  if (!rec) REC.set(key, (rec = { key, colony: this.colony.index, born: null }))
  if (r.stage === 'forming' && (stage === 'holding' || stage === 'ended') && rec.born) {
    const o = bodyOrigin(this, r)
    rec.genT = o.genT
    GENT.set(key, o.genT)
    rec.fromOther = +o.fromOther.toFixed(3)
    rec.fromContour = +o.fromContour.toFixed(3)
    if (stage === 'holding') rec.formed = +(r.body / r.need).toFixed(3)
    else rec.failed = +(r.body / r.need).toFixed(3)
  }
  if (stage === 'ended') {
    rec.ended = T
    rec.contour0 = +r.body.toFixed(5)
  }
  if (stage === 'releasing') rec.releases = (rec.releases ?? 0) + 1
  if (stage === 'dormant') rec.dormancies = (rec.dormancies ?? 0) + 1
  return origTo.call(this, r, stage)
}

/* --- the space, as the Habitat builds it -------------------------------------------------------------------- */

function build(asked) {
  const H = withLook(asked, LOOKS[asked.lookKey] ?? null)
  const size = H.size ?? FIELD_SIZE
  const { world, scatter: foundScatter, history, field, streamLook } = deriveWorld({ params: H.params, simParams: H.simParams, scatter: H.scatter, size })
  const pocketed = H.pockets ? gatherPockets(world, foundScatter, { places: H.pockets.places, streams: streamLook.lines }) : null
  const composed = composeSpace(H, { world, scatter: pocketed?.scatter ?? foundScatter })
  const { scatter } = composed
  const air = { current: { drift: H.air.drift, curl: H.air.curl, colony: H.air.colony } }
  const commons = H.morph ? new Commons({ world, air, ...(H.cueOwnColony ? { rules: { ...MORPH, ownByColony: true } } : {}) }) : null
  const shared = H.exchange && H.dormancy ? new Exchange() : null
  const support = H.support ?? false
  const tissue = support && shared && commons ? new Support(support === true ? {} : { rules: { ...SUPPORT, ...support } }) : null
  const lives = composed.patches.map((patch, k, all) => {
    const life = new Lifecycle({
      world, scatter, history, field, streams: streamLook.lines, simParams: H.simParams, air, feedback: true, seed: patch.seed + SEED * 7919, colony: patch.colony,
      ...(patch.holds ? { holds: patch.holds } : {}), airNear: size > FIELD_SIZE,
      ...(commons ? { commons, worldOffset: Math.round((patch.age ?? 0) / LIFECYCLE.step), respond: 'full' } : {}),
      ...(H.dormancy ? { dormancy: H.dormancy } : {}), ...(shared ? { exchange: shared } : {}), ...(tissue ? { support: tissue } : {}),
      ...(H.inherit ? { inherit: H.inherit } : {}), ...(H.start ? { start: H.start } : {}), ...(H.consolidate ? { consolidate: H.consolidate } : {}),
    })
    life.setWarm(H.warm)
    if (size > FIELD_SIZE) life.acc = (k / all.length) * LIFECYCLE.step
    return life
  })
  if (commons) prerunTogether(lives, composed.patches.map((p) => p.age ?? 0))
  // (As the Habitat: renewal, and this mode's weathering, from arrival on.)
  for (const l of lives) l.renewFrom(RENEW)
  tissue?.build?.()
  return { lives, world }
}

const tBuild = Date.now()
const { lives, world } = build(SP)
const buildS = (Date.now() - tBuild) / 1000
const COLS = lives.map((l) => l.colony)
for (const l of lives)
  for (const r of l.residents) {
    const key = keyOf(l, r)
    OBJ.set(key, r)
    GENT.set(key, 0)
    if (!REC.has(key)) REC.set(key, { key, colony: l.colony.index, born: r.stage === 'ended' ? null : 0, before: true, ...(r.stage === 'ended' ? { ended: 0, contour0: +r.contour0.toFixed(5) } : {}) })
  }

/* --- the world's ground: each cell's colony (within its reach: radius and margin) and whether it is water --------- */

const res = world.res
const n = res * res
const cs = world.size / res
const P = { ...ACCRETION, ...SP.accreted }
const F = new AccretionField(world, P)
const cellColony = new Int16Array(n).fill(-1)
const wet = new Uint8Array(n)
for (let j = 0; j < res; j++)
  for (let i = 0; i < res; i++) {
    const x = (i + 0.5) * cs - world.size / 2
    const z = (j + 0.5) * cs - world.size / 2
    const [u, v] = world.toUV(x, z)
    if (world.groundY(u, v) < world.waterY) wet[j * res + i] = 1
    let bd = Infinity
    COLS.forEach((c, k) => {
      const d = Math.hypot(x - c.x, z - c.z)
      if (d <= c.radius + LIFECYCLE.margin && d < bd) {
        bd = d
        cellColony[j * res + i] = k
      }
    })
  }
const cellsOf = COLS.map((c, k) => {
  const out = []
  for (let cell = 0; cell < n; cell++) if (cellColony[cell] === k) out.push(cell)
  return out
})
const tileOwner = new Int16Array(F.tiles * F.tiles).fill(-1)
for (let t = 0; t < tileOwner.length; t++) {
  const x = ((t % F.tiles) + 0.5) * P.tile - world.size / 2
  const z = (Math.floor(t / F.tiles) + 0.5) * P.tile - world.size / 2
  let best = -1
  let bd = Infinity
  COLS.forEach((c, k) => {
    const d = Math.hypot(x - c.x, z - c.z)
    if (d <= c.radius + LIFECYCLE.margin + P.tile && d < bd) {
      bd = d
      best = k
    }
  })
  tileOwner[t] = best
}

/* --- the matter, by pool ----------------------------------------------------------------------------------------- */

// A contour's stable part (the remnant, by this mode's rule) and its labile rest. W0: the remnant never returns.
const stableOf = (l, r) => {
  const w = l.weather
  if (!w) return Math.min(r.contour, LIFECYCLE.keeps * r.contour0)
  if (w.slow) return r.stable ?? Math.min(r.contour, w.keeps * r.contour0)
  return Math.min(r.contour, w.keeps * r.contour0)
}
function pools() {
  let bodies = 0, flight = 0, contourLabile = 0, contourStable = 0, out = 0, given = 0, received = 0, exported = 0, imported = 0
  let ended = 0, traces = 0, ageW = 0, oldest = 0
  // Residue on a colony's ground (land within its reach), on water within its reach (uptake reaches it, establishment
  // does not), on water beyond any colony, and on open land beyond any colony.
  const residue = { colony: 0, colonyWater: 0, water: 0, open: 0 }
  for (const l of lives) {
    const g = l.ledger()
    bodies += g.bodies
    flight += g.flight
    out += l.lost + l.unrecorded
    given += l.given
    received += l.received
    exported += l.exported
    imported += l.imported
    for (const r of l.residents) {
      if (r.stage !== 'ended') continue
      ended++
      const s = stableOf(l, r)
      contourStable += s
      contourLabile += r.contour - s
      // A material trace: a contour still holding at least 5 % of a full body for its height.
      const full = LIFECYCLE.bodyPerHeight * r.desc.height
      if (r.contour >= 0.05 * full) {
        traces++
        oldest = Math.max(oldest, r.stageTime)
      }
      ageW += r.contour * r.stageTime
    }
    const R = l.residual
    for (let c = 0; c < n; c++) {
      const v = R[c]
      if (v === 0) continue
      if (cellColony[c] >= 0) {
        if (wet[c]) residue.colonyWater += v
        else residue.colony += v
      } else if (wet[c]) residue.water += v
      else residue.open += v
    }
  }
  const contours = contourLabile + contourStable
  const residual = residue.colony + residue.colonyWater + residue.water + residue.open
  const transit = given - received + exported - imported
  const total = bodies + flight + residual + contours + out + transit
  return {
    bodies, flight, residual, residue, contourLabile, contourStable, contours, lost: out, transit, total,
    ended, traces, oldestTrace: oldest, contourAge: contours > 0 ? ageW / contours : 0,
  }
}
const round = (o, d = 5) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(d) : typeof v === 'object' ? round(v, d) : v]))

// By colony, now: who lives there, what lies on its ground (free residue, contours), its record and tiles.
function byColony() {
  return COLS.map((c, k) => {
    let alive = 0, bodies = 0, free = 0, lain = 0, labile = 0, stable = 0
    for (const l of lives)
      for (const r of l.residents) {
        if (Math.hypot(r.desc.p[0] - c.x, r.desc.p[2] - c.z) > c.radius + LIFECYCLE.margin) continue
        if (r.stage === 'ended') {
          const s = stableOf(l, r)
          stable += s
          labile += r.contour - s
        } else if ((r.desc.colony ?? l.colony.index) === c.index) {
          alive++
          bodies += r.body + (r.owed ?? 0)
        }
      }
    for (const l of lives)
      for (const cell of cellsOf[k]) {
        free += Math.max(0, l.residual[cell])
        if (l.lain) lain += l.lain[cell]
      }
    let coll = 0, tsum = 0, tn = 0
    for (let t = 0; t < tileOwner.length; t++) {
      if (tileOwner[t] !== k) continue
      tsum += F.tileMax[t]
      tn++
      if (F.tileMax[t] >= P.collective) coll++
    }
    return [alive, +bodies.toFixed(4), +free.toFixed(4), +labile.toFixed(4), +stable.toFixed(4), Math.round(lain), +(tsum / Math.max(1, tn)).toFixed(3), coll]
  })
}
const COLUMNS = ['alive', 'bodies', 'free', 'labile', 'stable', 'lain', 'tileMean', 'collective']

// Establishment potential, by colony (at checkpoints): the places establishment would accept now, as `establish` scans
// them (its grid, its own ground, raw residue within reach against a newborn's need, suitable and clear ground, matter
// rested), leaving out only what is not about the ground: the draw, the cool-down, and who stands or forms there.
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0 || 1e-6)))
  return t * t * (3 - 2 * t)
}
function potential() {
  return lives.map((l) => {
    const R = l.renew
    const site = l.sites[0]
    const c = site.colony
    const H = site.anchor?.height ?? 2.5
    const reach = c.radius + LIFECYCLE.margin
    const d = {}
    let places = 0, ok = 0, best = 0
    for (let z = c.z - reach; z <= c.z + reach + 1e-9; z += 0.3)
      for (let x = c.x - reach; x <= c.x + reach + 1e-9; x += 0.3) {
        const rc = Math.hypot(x - c.x, z - c.z)
        if (rc > reach) continue
        if (l.sites.length > 1 && l.sites.some((o) => o !== site && Math.hypot(x - o.colony.x, z - o.colony.z) < rc)) continue
        const [u, v] = world.toUV(x, z)
        if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue
        world.sample(u, v, d)
        d.trace = l.liveTrace(u, v, d.trace)
        if (bloomFits(d, l.protocol) < 0.2) continue
        places++
        const need = LIFECYCLE.bodyPerHeight * Math.max(0.6, H * (0.48 + (0.2 - 0.48) * Math.min(1, rc / c.radius)))
        const m = l.rawWithin(x, z, R.reach)
        best = Math.max(best, m / (R.share * need))
        if (m < R.share * need) continue
        let latest = -1e9
        l.footprint(x, z, LIFECYCLE.footprint, (cell) => (latest = Math.max(latest, l.arrived[cell])))
        if (l.t - latest >= LIFECYCLE.rest) ok++
      }
    return { colony: c.index, places, ok, best: +best.toFixed(3) }
  })
}

// Maps at checkpoints: the record (lain, matter·s), the free residue, and every contour with what it still holds.
function maps() {
  const lain = new Float32Array(n)
  const resid = new Float32Array(n)
  for (const l of lives)
    for (let c = 0; c < n; c++) {
      resid[c] += l.residual[c]
      if (l.lain) lain[c] += l.lain[c]
    }
  const contours = []
  for (const l of lives)
    for (const r of l.residents)
      if (r.stage === 'ended') contours.push([+r.desc.p[0].toFixed(2), +r.desc.p[2].toFixed(2), +r.contour.toFixed(5), +r.contour0.toFixed(5), Math.round(r.stageTime), +(LIFECYCLE.bodyPerHeight * r.desc.height).toFixed(4), +r.desc.lean.toFixed(3), +r.desc.height.toFixed(3)])
  return { lain: Array.from(lain, (v) => Math.round(v)), residue: Array.from(resid, (v) => +v.toFixed(5)), contours }
}

/* --- the formations, grown as the component grows them (kit 7), as in C03's harness ------------------------------ */

const ground = (x, z) => world.groundY(...world.toUV(x, z))
const grown = new Map()
const bodies = []
const want = (m) => (m >= P.late - P.lead ? 3 : m >= P.collective - P.lead ? 2 : m >= P.rise - P.lead ? 1 : 0)
function grow(feet) {
  for (let pass = 0; pass < 4; pass++) {
    const q = []
    for (let t = 0; t < F.tileMax.length; t++) {
      const w = want(F.tileMax[t])
      if (w >= 1 && w > (grown.get(t)?.gen ?? 0)) q.push(t)
    }
    if (!q.length) break
    q.sort((a, b) => F.tileMax[b] - F.tileMax[a])
    for (const t of q) {
      let S = grown.get(t)
      if (!S) grown.set(t, (S = { t, gen: 0, bodies: [], peak: null }))
      while (S.gen < want(F.tileMax[t])) {
        const gen = S.gen + 1
        const ti = t % F.tiles
        const tj = Math.floor(t / F.tiles)
        const neighbours = []
        const near = []
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const o = grown.get((tj + dj) * F.tiles + ti + di)
            if (!o || o === S) continue
            if (o.gen >= 2 && o.peak) neighbours.push({ t: o.t, peak: o.peak })
            for (const b of o.bodies) near.push(b)
          }
        const ctx = { field: F, ground, feet, nearJoin: () => Infinity, drift: P.drift, neighbours, near }
        const { bodies: made, peak } = KIT.growTile(t, gen, S.bodies, ctx, P)
        S.bodies.push(...made)
        bodies.push(...made)
        if (peak && (!S.peak || peak.m > S.peak.m)) S.peak = peak
        S.gen = gen
      }
    }
  }
}
// The formation bodies shown now (target growth > 0.1, clear of living feet), by colony.
function shown(feet) {
  const living = feet.filter((f) => !f.ended)
  const tgt = new Map()
  const per = COLS.map(() => 0)
  let open = 0
  const order = [...bodies].sort((p, q) => (p.src ? 1 : 0) - (q.src ? 1 : 0))
  for (const b of order) {
    const r = (b.src ?? b).rootW
    let g = smooth(b.thr, b.thr + 0.12, F.placeAt(r[0], r[2]))
    if (living.some((f) => Math.hypot(f.x - b.rootW[0], f.z - b.rootW[2]) < 2.5 && !clearOfFeet(b.probeW, { ground, feet: [f], nearJoin: () => Infinity }, P))) g = 0
    if (b.src) g = Math.min(g, tgt.get(b.src) ?? 0)
    tgt.set(b, g)
    if (g <= 0.1) continue
    const t = F.tileOf(b.rootW[0], b.rootW[2])
    const k = t < 0 ? -1 : tileOwner[t]
    if (k >= 0) per[k]++
    else open++
  }
  return { per, open, grown: bodies.length }
}

/* --- the run -------------------------------------------------------------------------------------------------- */

const series = []
const colony = []
const checkpoints = {}
let prevColl = null
let drops = 0
let regains = 0
const lostColl = new Set()
let stepMs = 0
const t0 = Date.now()
for (let minute = 0; minute <= MIN; minute++) {
  if (minute > 0) {
    const s0 = performance.now()
    for (let k = 0; k < 600; k++) {
      T = (minute - 1) * 60 + (k + 1) * 0.1
      for (const l of lives) l.stepOnce()
    }
    stepMs += performance.now() - s0
  }
  F.update(lives)
  const coll = new Set()
  for (let t = 0; t < F.tileMax.length; t++) if (F.tileMax[t] >= P.collective) coll.add(t)
  if (prevColl) {
    for (const t of prevColl)
      if (!coll.has(t)) {
        drops++
        lostColl.add(t)
      }
    for (const t of coll) if (!prevColl.has(t) && lostColl.has(t)) regains++
  }
  prevColl = coll
  const alive = {}
  for (const l of lives) alive[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended').length
  let weathered = 0, weatheredSlow = 0
  for (const l of lives) {
    weathered += l.weathered
    weatheredSlow += l.weatheredSlow ?? 0
  }
  const p = pools()
  series.push({ minute, alive, collective: coll.size, drops, regains, pools: round(p), weathered: +weathered.toFixed(5), weatheredSlow: +weatheredSlow.toFixed(5), stepS: +(stepMs / 1000).toFixed(2) })
  colony.push(byColony())
  const feet = GROW ? lives.flatMap((l) => l.residents.map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], ended: r.stage === 'ended' }))) : null
  if (GROW) grow(feet)
  if (CP.has(minute)) {
    const mem = process.memoryUsage()
    checkpoints[minute] = { potential: potential(), ...maps(), ...(GROW ? { shown: shown(feet) } : {}), tileMax: Array.from(F.tileMax, (v) => +v.toFixed(3)), heapMB: +(mem.heapUsed / 1048576).toFixed(1), residents: lives.reduce((s, l) => s + l.residents.length, 0), logEvents: lives.reduce((s, l) => s + l.log.length, 0), sourceGrids: lives.reduce((s, l) => s + l.bySource.size, 0), sourceMB: +(lives.reduce((s, l) => { let b = 0; for (const g of l.bySource.values()) b += g.byteLength; return s + b }, 0) / 1048576).toFixed(1) }
    const a = Object.values(alive).reduce((s, v) => s + v, 0)
    console.log(`${TAG} m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s (steps ${(stepMs / 1000).toFixed(0)}s) alive ${a} total ${p.total.toFixed(4)} residue ${p.residual.toFixed(3)} [colony ${p.residue.colony.toFixed(3)} its water ${p.residue.colonyWater.toFixed(3)} water ${p.residue.water.toFixed(3)} open ${p.residue.open.toFixed(3)}] contours ${p.contours.toFixed(3)} (stable ${p.contourStable.toFixed(3)}) bodies ${p.bodies.toFixed(3)} weathered ${weathered.toFixed(3)} traces ${p.traces}/${p.ended} coll ${coll.size} heap ${checkpoints[minute].heapMB}MB`)
  }
}
for (const [key, r] of OBJ) {
  const rec = REC.get(key)
  if (!rec) continue
  // Where every resident stood (founders' included), for the recurrence measures.
  if (!rec.at) rec.at = [+r.desc.p[0].toFixed(2), +r.desc.p[2].toFixed(2)]
  if (r.gave) rec.gave = +r.gave.toFixed(5)
  if (r.supportIn) rec.supportIn = +r.supportIn.toFixed(5)
  if (r.imported) rec.imported = +r.imported.toFixed(5)
  if (r.released) rec.released = +r.released.toFixed(5)
}
fs.writeFileSync(
  `${OUT}/c04_${TAG}.json`,
  JSON.stringify({ MODE, TAG, SEED, MIN, weather: W, L, buildS, series, colony, COLUMNS, checkpoints, res, size: world.size, cellColony: Array.from(cellColony), wet: Array.from(wet), tiles: { owner: Array.from(tileOwner), n: F.tiles, size: P.tile }, residents: [...REC.values()], colonies: COLS.map((c) => ({ index: c.index, x: +c.x.toFixed(2), z: +c.z.toFixed(2), radius: +c.radius.toFixed(2) })), wallS: (Date.now() - t0) / 1000 }),
)
console.log('done', TAG, ((Date.now() - t0) / 1000).toFixed(0), 's')
