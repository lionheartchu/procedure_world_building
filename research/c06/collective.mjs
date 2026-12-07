// Study 92 (C06, docs/92), headless: collective vitality on ahab12 (C03's renewal with C04's W2 weathering, the remnant
// at 19 200 s), built as the Habitat builds it and stepped as `?at=` steps it (every lifecycle together, 0.1 s a step),
// as research/c04/weathering.mjs does for its mode w2m. An observational record only: the wrappers call the originals
// and note what happened; nothing in the simulation is changed.
//   - every SAMPLE s, every living resident: stage, fill (body / need), need, calling, and its running totals (taken,
//     gave, supportIn, released);
//   - every stage change, with the fill it changed at (an ending with the matter it left), and every birth (its place,
//     need, and how much of the ground it rose from was the dead's); the lifecycles' own events (wake, need, give,
//     arrive, release, import, weather) on one clock, seconds after arrival;
//   - every minute: alive per colony, the world's matter by pool, per colony [alive, dormant, bodies, meanFill, free,
//     labile, stable], and uptake by where it came from (the living's shed, the remains of the dead, another colony's
//     ground, contours, the tissue's gifts);
//   - every POT minutes, establishment potential per colony; every CP minutes, the residue map and the contours.
// The file is written every FLUSH minutes (a partial record, `done: false`) and at the end.
//
//   SEED   0: the page's world (each lifecycle's seed + SEED·7919, as research/c04)     MIN  minutes after arrival
//   SAMPLE seconds between resident samples (10)    POT  minutes between potentials (10)    CP  map minutes    OUT
//
//   node --import ./register.mjs collective.mjs      (from this folder)
import fs from 'node:fs'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const SRC = process.env.SRC ?? fileURLToPath(new URL('../../react-app/src', import.meta.url))
const OUT = process.env.OUT ?? '.'
const SEED = +(process.env.SEED ?? 0)
const MIN = +(process.env.MIN ?? 1440)
const SAMPLE = +(process.env.SAMPLE ?? 10)
const POT = +(process.env.POT ?? 10)
const FLUSH = +(process.env.FLUSH ?? 240)
const CP = new Set((process.env.CP ?? '0,360,720,1080,1440,2160,2880,4320').split(',').map(Number))
// Study 95 (docs/95): `C1` (JSON, with a `name`) installs C1, the collective body as a store (./c1store.mjs), from
// arrival on; without it, this is Study 92's run exactly.
const C1 = process.env.C1 ? JSON.parse(process.env.C1) : null
// Study 96 (docs/96): `C2` (JSON, with a `name`) installs C2, the collective body as a reach (./c2reach.mjs).
const C2 = process.env.C2 ? JSON.parse(process.env.C2) : null
const TAG = C1 ? `c1_${C1.name}_s${SEED}` : C2 ? `c2_${C2.name}_s${SEED}` : `s92_ahab12_s${SEED}`

const { SPACES, LOOKS, withLook } = await import(SRC + '/lib/habitat.js')
const { deriveWorld } = await import(SRC + '/lib/deriveWorld.js')
const { gatherPockets } = await import(SRC + '/lib/habitatPockets.js')
const { composeSpace } = await import(SRC + '/lib/habitatCompose.js')
const { Exchange, LIFECYCLE, Lifecycle, WEATHER } = await import(SRC + '/lib/lifecycle.js')
const { SUPPORT, Support } = await import(SRC + '/lib/support.js')
const { Commons, MORPH, prerunTogether } = await import(SRC + '/lib/morph.js')
const { bloomFits } = await import(SRC + '/lib/scatter.js')
const FIELD_SIZE = 26
const SP = SPACES.ahab12
const RENEW = SP.renew

/* --- records (wrapping the app's methods; each calls the original and only notes what happened) --------------- */

let T = 0
const STAGE = { forming: 0, holding: 1, receding: 2, releasing: 3, dormant: 4, ended: 5 }
const births = []
const changes = []
const proto = Lifecycle.prototype
const origForm = proto.form
proto.form = function (site, home) {
  // (As research/c04: the share of the residue under its place whose source had ended, a nurse-log reading.)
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
    births.push([+T.toFixed(1), this.colony.index, r.id, +r.need.toFixed(4), +site.x.toFixed(2), +site.z.toFixed(2), total > 0 ? +(dead / total).toFixed(3) : 0, +site.m.toFixed(4)])
  }
}
const origTo = proto.to
proto.to = function (r, stage) {
  // [t, colony, resident, from, to, fill as it changed; an ending: the matter its contour holds]
  const fill = r.need > 0 ? r.body / r.need : 0
  changes.push([+T.toFixed(1), this.colony.index, r.id, STAGE[r.stage] ?? -1, STAGE[stage] ?? -1, +fill.toFixed(4), stage === 'ended' ? +(r.contour0 ?? 0).toFixed(5) : null])
  return origTo.call(this, r, stage)
}

/* --- the space, as the Habitat builds it (as research/c04/weathering.mjs) ------------------------------------- */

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
  for (const l of lives) l.renewFrom(RENEW)
  tissue?.build?.()
  return { lives, world }
}

const tBuild = Date.now()
const { lives, world } = build(SP)
const buildS = (Date.now() - tBuild) / 1000
// (Study 95) C1 from arrival on: each colony's best establishment place (C03's criterion, as `potential` reads it).
let c1 = null
let c2 = null
const { DORMANCY } = await import(SRC + '/lib/lifecycle.js')
// (`mode` 'cheapest', Study 97: the place needing the least matter to complete a newborn's share.)
const place = (l, mode = 'ratio', near = null) => {
    const R = l.renew
    const site = l.sites[0]
    const c = site.colony
    const H = site.anchor?.height ?? 2.5
    const reach = c.radius + LIFECYCLE.margin
    const d = {}
    let best = null
    for (let z = c.z - reach; z <= c.z + reach + 1e-9; z += 0.3)
      for (let x = c.x - reach; x <= c.x + reach + 1e-9; x += 0.3) {
        const rc = Math.hypot(x - c.x, z - c.z)
        if (rc > reach) continue
        // (106) A companion's place: within a ring around its founder.
        if (near && !(Math.hypot(x - near.x, z - near.z) >= near.min && Math.hypot(x - near.x, z - near.z) <= near.max)) continue
        if (l.sites.length > 1 && l.sites.some((o) => o !== site && Math.hypot(x - o.colony.x, z - o.colony.z) < rc)) continue
        const [u, v] = world.toUV(x, z)
        if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue
        world.sample(u, v, d)
        d.trace = l.liveTrace(u, v, d.trace)
        if (bloomFits(d, l.protocol) < 0.2) continue
        const need = LIFECYCLE.bodyPerHeight * Math.max(0.6, H * (0.48 + (0.2 - 0.48) * Math.min(1, rc / c.radius)))
        const m = l.rawWithin(x, z, R.reach)
        const score = mode === 'cheapest' ? -Math.max(0, R.share * need - m) - 0.001 * rc : m / (R.share * need) - 0.05 * rc
        if (!best || score > best.score) best = { x, z, need, m, score }
      }
    return best
  }
if (C1) {
  c1 = (await import('./c1store.mjs')).installC1(C1, { Lifecycle, DORMANCY, RENEW, place })
  c1.attach(lives)
}
const COLS = lives.map((l) => l.colony)
// Each lifecycle's own clock at arrival (they ran their own ages before it): its events on the common clock.
const OFF = lives.map((l) => l.t)
// (Births and stage changes during the build are the world before arrival: its residents are recorded as they stand.)
births.length = 0
changes.length = 0
const LOGI = lives.map((l) => l.log.length)
const arrival = lives.flatMap((l) => l.residents.map((r) => [l.colony.index, r.id, STAGE[r.stage] ?? -1, r.need > 0 ? +(r.body / r.need).toFixed(4) : 0, +r.need.toFixed(4), +r.desc.p[0].toFixed(2), +r.desc.p[2].toFixed(2), r.stage === 'ended' ? +(r.contour ?? 0).toFixed(5) : null]))

/* --- the ground: each cell's colony (within its reach) and whether it is water (as research/c04) ----------------- */

const res = world.res
const n = res * res
const cs = world.size / res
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
// (Study 96) C2 from arrival on, once the ground's colonies and water are known.
if (C2) {
  c2 = (await import('./c2reach.mjs')).installC2(C2, { Lifecycle, DORMANCY, RENEW, LIFECYCLE, place, lives, cellColony, wet, res, size: world.size })
  c2.attach()
  console.log(`${TAG} band cells by colony`, JSON.stringify(c2.bandCells))
}

/* --- the matter, by pool (as research/c04) ----------------------------------------------------------------------- */

const stableOf = (l, r) => {
  const w = l.weather
  if (!w) return Math.min(r.contour, LIFECYCLE.keeps * r.contour0)
  if (w.slow) return r.stable ?? Math.min(r.contour, w.keeps * r.contour0)
  return Math.min(r.contour, w.keeps * r.contour0)
}
function pools() {
  let bodies = 0, flight = 0, contourLabile = 0, contourStable = 0, out = 0, given = 0, received = 0, exported = 0, imported = 0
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
      const s = stableOf(l, r)
      contourStable += s
      contourLabile += r.contour - s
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
  // (Study 95) What the colonies' collective tissue holds (C1); none without it.
  const store = (c1 ? c1.held(lives) : 0) + (c2 ? c2.held() : 0)
  return { bodies, flight, residue, contourLabile, contourStable, lost: out, transit, store, total: bodies + flight + residual + contours + out + transit + store }
}
const r5 = (v) => +v.toFixed(5)

// By colony, now: [alive, dormant, bodies, meanFill, free residue on its ground, labile, stable contours there].
function byColony() {
  return COLS.map((c, k) => {
    let alive = 0, dormant = 0, bodies = 0, fills = 0, labile = 0, stable = 0, free = 0
    for (const l of lives)
      for (const r of l.residents) {
        if (Math.hypot(r.desc.p[0] - c.x, r.desc.p[2] - c.z) > c.radius + LIFECYCLE.margin) continue
        if (r.stage === 'ended') {
          const s = stableOf(l, r)
          stable += s
          labile += r.contour - s
        } else if ((r.desc.colony ?? l.colony.index) === c.index) {
          alive++
          if (r.stage === 'dormant') dormant++
          bodies += r.body + (r.owed ?? 0)
          fills += r.body / r.need
        }
      }
    for (const l of lives) for (const cell of cellsOf[k]) free += Math.max(0, l.residual[cell])
    return [alive, dormant, r5(bodies), alive ? +(fills / alive).toFixed(4) : null, r5(free), r5(labile), r5(stable)]
  })
}
const COLUMNS = ['alive', 'dormant', 'bodies', 'meanFill', 'free', 'labile', 'stable']

// Establishment potential by colony (as research/c04): the places establishment would accept now (its grid, its own
// ground, raw residue within reach against a newborn's need, suitable and clear ground, matter rested), leaving out
// the draw, the cool-down and who stands or forms there. `best`: the most matter within reach of any place, over need.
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
    return [c.index, places, ok, +best.toFixed(3)]
  })
}

// Uptake by where it came from, from each resident's own account (`takenFrom`), as running totals: the residue of a
// living resident (what the living shed: upkeep, films), of a dead one (its weathered remains, or what it shed while it
// lived), another colony's ground (exchange), a contour directly, the tissue (a gift).
const UPTAKE = { living: 0, dead: 0, abroad: 0, contour: 0, gift: 0, store: 0, other: 0 }
const OTHERKEYS = new Set()
const seen = new Map()
const stageOf = (l, id) => {
  for (const r of l.residents) if (r.id === id) return r.stage
  return null
}
function tallyUptake() {
  const byColonyIndex = new Map(lives.map((l) => [l.colony.index, l]))
  for (const l of lives)
    for (const r of l.residents) {
      const key = `${l.colony.index}:${r.id}`
      const prev = seen.get(key)
      if (r.stage === 'ended' && !prev) continue
      const now = r.takenFrom ?? {}
      const last = prev ?? {}
      for (const [k, v] of Object.entries(now)) {
        const dv = v - (last[k] ?? 0)
        if (dv <= 0) continue
        let m
        if ((m = /^residue of colony (\d+) #(.+)$/.exec(k))) UPTAKE.abroad += dv
        else if (/^contour of #/.test(k)) UPTAKE.contour += dv
        else if (/^tissue: /.test(k) || /^residue of #support from colony /.test(k)) UPTAKE.gift += dv
        else if (/^residue of #store$/.test(k)) UPTAKE.store += dv
        else if ((m = /^residue of #(\d+)$/.exec(k))) UPTAKE[stageOf(l, +m[1]) === 'ended' ? 'dead' : 'living'] += dv
        else {
          UPTAKE.other += dv
          OTHERKEYS.add(k.replace(/\d+/g, 'N'))
        }
      }
      if (r.stage === 'ended') seen.delete(key)
      else seen.set(key, { ...now })
    }
  void byColonyIndex
}

/* --- the run -------------------------------------------------------------------------------------------------- */

const KEEP = new Set(['wake', 'need', 'give', 'arrive', 'release', 'import', 'weather', 'lost'])
const events = []
function harvest() {
  lives.forEach((l, k) => {
    for (let i = LOGI[k]; i < l.log.length; i++) {
      const e = l.log[i]
      if (!KEEP.has(e.kind)) continue
      const t = +(e.t - OFF[k]).toFixed(1)
      const row = [t, l.colony.index, e.kind, e.resident ?? null]
      if (e.matter != null) row.push(e.matter)
      if (e.kind === 'give' && e.to) row.push(e.to.colony ?? null, e.to.resident ?? null, e.spent ? 1 : 0)
      if (e.kind === 'arrive' && e.from) row.push(e.from.colony ?? null, e.from.resident ?? null)
      if (e.kind === 'need') row.push(e.fill)
      events.push(row)
    }
    LOGI[k] = l.log.length
  })
}

const samples = []
function sample() {
  for (const l of lives)
    for (const r of l.residents) {
      if (r.stage === 'ended') continue
      samples.push([+T.toFixed(1), l.colony.index, r.id, STAGE[r.stage], +(r.body / r.need).toFixed(4), +r.need.toFixed(4), r.calling ? 1 : 0, r5(r.taken ?? 0), r5(r.gave ?? 0), r5(r.supportIn ?? 0), r5(r.released ?? 0), r.seedling ? 1 : 0])
    }
}
const SAMPLE_COLUMNS = ['t', 'colony', 'id', 'stage', 'fill', 'need', 'calling', 'taken', 'gave', 'supportIn', 'released', 'seedling']

const series = []
let TOTAL0 = null
const colony = []
const potentials = []
const maps = {}
const t0 = Date.now()
let stepMs = 0
function write(done) {
  const out = {
    study: C1 ? 95 : C2 ? 96 : 92, TAG, SEED, MIN, done, c1: c1 ? c1.config : null, c2: c2 ? { ...c2.config, bandCells: c2.bandCells } : null, minutesDone: series.length - 1, renew: RENEW, weather: { ...WEATHER, ...(RENEW.weather === true ? {} : RENEW.weather) }, buildS,
    colonies: COLS.map((c) => ({ index: c.index, x: +c.x.toFixed(2), z: +c.z.toFixed(2), radius: +c.radius.toFixed(2) })),
    STAGE, COLUMNS, SAMPLE_COLUMNS, sampleEvery: SAMPLE, arrival, series, colony, potentials, births, changes, events, samples, maps, res, size: world.size,
    cellColony: Array.from(cellColony), wet: Array.from(wet), wallS: (Date.now() - t0) / 1000, stepS: stepMs / 1000,
  }
  fs.writeFileSync(`${OUT}/${TAG}.json.gz`, zlib.gzipSync(JSON.stringify(out)))
}
for (let minute = 0; minute <= MIN; minute++) {
  if (minute > 0) {
    const s0 = performance.now()
    for (let k = 0; k < 600; k++) {
      T = (minute - 1) * 60 + (k + 1) * 0.1
      for (const l of lives) l.stepOnce()
      if ((k + 1) % (SAMPLE * 10) === 0) sample()
    }
    stepMs += performance.now() - s0
  } else sample()
  harvest()
  tallyUptake()
  const alive = {}
  for (const l of lives) alive[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended').length
  let weathered = 0, weatheredSlow = 0
  for (const l of lives) {
    weathered += l.weathered
    weatheredSlow += l.weatheredSlow ?? 0
  }
  const p = pools()
  // (Study 95) The ledger, every minute: stop at once on an accounting error beyond Float32 drift.
  if (minute === 0) TOTAL0 = p.total
  else if (Math.abs(p.total - TOTAL0) > 0.003) {
    console.error(`${TAG} m${minute}: matter not conserved (${p.total.toFixed(6)} against ${TOTAL0.toFixed(6)}); stopping`)
    series.push({ minute, alive, pools: p, conservationError: p.total - TOTAL0 })
    write(false)
    process.exit(2)
  }
  series.push({ minute, alive, ...(c1 ? { c1: c1.minute(lives) } : {}), ...(c2 ? { c2: c2.minute() } : {}), pools: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === 'number' ? r5(v) : Object.fromEntries(Object.entries(v).map(([a, b]) => [a, r5(b)]))])), weathered: r5(weathered), weatheredSlow: r5(weatheredSlow), uptake: Object.fromEntries(Object.entries(UPTAKE).map(([k, v]) => [k, r5(v)])) })
  colony.push(byColony())
  if (minute % POT === 0) potentials.push([minute, potential()])
  if (CP.has(minute)) {
    const resid = new Float32Array(n)
    for (const l of lives) for (let c = 0; c < n; c++) resid[c] += l.residual[c]
    const contours = []
    for (const l of lives) for (const r of l.residents) if (r.stage === 'ended') contours.push([l.colony.index, r.id, +r.desc.p[0].toFixed(2), +r.desc.p[2].toFixed(2), r5(r.contour), r5(r.contour0 ?? 0)])
    maps[minute] = { residue: Array.from(resid, (v) => +v.toFixed(5)), contours }
  }
  if (minute % 60 === 0) {
    const a = Object.values(alive).reduce((s, v) => s + v, 0)
    console.log(`${TAG} m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s alive ${a} total ${p.total.toFixed(4)} bodies ${p.bodies.toFixed(3)} births ${births.length} changes ${changes.length} samples ${samples.length}`)
  }
  if (minute > 0 && minute % FLUSH === 0 && minute < MIN) write(false)
}
write(true)
console.log('other uptake keys', [...OTHERKEYS].slice(0, 12))
console.log('done', TAG, ((Date.now() - t0) / 1000).toFixed(0), 's')
