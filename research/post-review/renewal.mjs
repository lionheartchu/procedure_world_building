// C03 (docs/76, 77), headless: the app's own renewal (lib/lifecycle.js RENEW, `Lifecycle.renewFrom`), run as
// /habitat/ahab11 runs it: the space built as the Habitat builds it, renewal (and weathering) turned on at arrival, then
// every lifecycle stepped together, as `?at=` steps them. Everything below the build is a record: nothing here changes
// the simulation.
//
// Recorded: generations (by whose matter a newborn formed: `gen` as doc 76 counted it, from the residue under its
// place; `genT` from what its body was actually taken from, across colonies), stage changes, releases and where their
// films came down, exchange B's gifts, the ledger, the record, and the formations grown from it (kit 7, as the
// component grows them, once a minute), world-wide and by colony.
//
//   MODE   base (ahab9) | v2 (renewal, no weathering) | v2w (ahab11) | v2wf (v2w, seedlings gather their whole need)
//   SEED   the lifecycles' random streams (0: the page's)      MIN  simulated minutes after arrival
//   STAND  (optional) a seedling's `stand`, over the mode's     OUT  output folder      GROW=0  no formations
//
//   node --import ./register.mjs renewal.mjs      (from this folder)
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const SRC = process.env.SRC ?? fileURLToPath(new URL('../../react-app/src', import.meta.url))
const OUT = process.env.OUT ?? '.'
const MODE = process.env.MODE ?? 'v2w'
const SEED = +(process.env.SEED ?? 0)
const MIN = +(process.env.MIN ?? 480)
const CP = new Set((process.env.CP ?? '0,40,120,240,480,720,960,1440').split(',').map(Number))
const GROW = process.env.GROW !== '0'

const { SPACES, LOOKS, withLook } = await import(SRC + '/lib/habitat.js')
const { deriveWorld } = await import(SRC + '/lib/deriveWorld.js')
const { gatherPockets } = await import(SRC + '/lib/habitatPockets.js')
const { composeSpace } = await import(SRC + '/lib/habitatCompose.js')
const { Exchange, LIFECYCLE, Lifecycle } = await import(SRC + '/lib/lifecycle.js')
const { SUPPORT, Support } = await import(SRC + '/lib/support.js')
const { Commons, MORPH, prerunTogether } = await import(SRC + '/lib/morph.js')
const { ACCRETION, AccretionField, clearOfFeet } = await import(SRC + '/lib/accretion.js')
const KIT = await import(SRC + '/lib/accretionV7.js')
const FIELD_SIZE = 26

// Which space, and its renewal as `renewFrom` takes it (null: none).
const MODES = {
  base: ['ahab9', null],
  v2: ['ahab11', { ...SPACES.ahab11.renew, weather: false }],
  v2w: ['ahab11', SPACES.ahab11.renew],
  v2wf: ['ahab11', { ...SPACES.ahab11.renew, rules: { stand: 1 } }],
}
const [KEY, RENEW0] = MODES[MODE]
const RENEW = RENEW0 && process.env.STAND ? { ...RENEW0, rules: { ...RENEW0.rules, stand: +process.env.STAND } } : RENEW0
const SP = SPACES[KEY]
const TAG = `${MODE}${process.env.STAND ? `-stand${process.env.STAND}` : ''}_s${SEED}`

/* --- records (wrapping the app's methods; each calls the original and only notes what happened) --------------- */

let T = 0
const GEN = new Map()
const REC = new Map()
const OBJ = new Map()
const keyOf = (l, r) => `${l.colony.index}:${r.id}`
const proto = Lifecycle.prototype
const origForm = proto.form
proto.form = function (site, home) {
  // (doc 76's count: the residue under its place, its own colony's, at least a quarter of it from one source.)
  const prov = this.provenance(site.x, site.z)
  let total = 0
  for (const v of Object.values(prov)) total += v
  let gen = 1
  for (const [k, v] of Object.entries(prov)) {
    if (v < 0.25 * total) continue
    const g = GEN.get(`${this.colony.index}:${k.slice(1)}`)
    if (g != null) gen = Math.max(gen, g + 1)
  }
  const n0 = this.residents.length
  origForm.call(this, site, home)
  if (this.residents.length > n0) {
    const r = this.residents[this.residents.length - 1]
    const key = keyOf(this, r)
    GEN.set(key, gen)
    OBJ.set(key, r)
    REC.set(key, { key, colony: this.colony.index, gen, born: T, need: +r.need.toFixed(3), m: +site.m.toFixed(3), at: [+site.x.toFixed(2), +site.z.toFixed(2)] })
  }
}
// What its body was taken from, by source resident (across colonies), and the generation that gives (`genT`).
function bodyOrigin(l, r) {
  const by = new Map()
  let sum = 0
  let other = 0
  for (const [k, v] of Object.entries(r.takenFrom ?? {})) {
    let src = null
    let m = /^residue of colony (\d+) #(\d+)$/.exec(k)
    if (m) {
      src = `${m[1]}:${m[2]}`
      other += v
    } else if ((m = /^(?:residue|contour) of #(\d+)$/.exec(k))) src = `${l.colony.index}:${m[1]}`
    if (!src) continue
    by.set(src, (by.get(src) ?? 0) + v)
    sum += v
  }
  let genT = 1
  for (const [src, v] of by) if (v >= 0.25 * sum && GEN.has(src)) genT = Math.max(genT, (GENT.get(src) ?? GEN.get(src)) + 1)
  return { genT, fromOther: sum > 0 ? other / sum : 0 }
}
const GENT = new Map()
const origTo = proto.to
proto.to = function (r, stage) {
  const key = keyOf(this, r)
  let rec = REC.get(key)
  if (!rec) REC.set(key, (rec = { key, colony: this.colony.index, gen: GEN.get(key) ?? 0, born: null }))
  if (r.stage === 'forming' && (stage === 'holding' || stage === 'ended') && rec.born) {
    const o = bodyOrigin(this, r)
    rec.genT = o.genT
    GENT.set(key, o.genT)
    rec.fromOther = +o.fromOther.toFixed(3)
    rec.seedling = !!r.seedling
    if (stage === 'holding') rec.formed = +(r.body / r.need).toFixed(3)
    else rec.failed = +(r.body / r.need).toFixed(3)
  }
  if (stage === 'ended') rec.ended = T
  if (stage === 'releasing') rec.releases = (rec.releases ?? 0) + 1
  if (stage === 'dormant') rec.dormancies = (rec.dormancies ?? 0) + 1
  if (r.stage === 'dormant' && stage === 'holding') rec.woke = (rec.woke ?? 0) + 1
  return origTo.call(this, r, stage)
}
// Films: who let them go (residents there at arrival, or born since: `renewed`), and where they came down.
const FILMS = { arrival: {}, renewed: {} }
const origRelease = proto.release
proto.release = function (r, matter) {
  const rec = REC.get(keyOf(this, r))
  if (rec) {
    rec.films = (rec.films ?? 0) + 1
    rec.relMatter = +((rec.relMatter ?? 0) + matter).toFixed(5)
  }
  return origRelease.call(this, r, matter)
}
let COLS = null
let LIVES = []
const placeOf = (x, z) => {
  let best = null
  for (const c of COLS) {
    const d = Math.hypot(x - c.x, z - c.z)
    if (d <= c.radius + LIFECYCLE.margin && (!best || d < best.d)) best = { k: c.index, d }
  }
  return best ? best.k : null
}
const origSettle = proto.settle
proto.settle = function (f, ground) {
  const out = origSettle.call(this, f, ground)
  if (COLS) {
    const rec = REC.get(`${this.colony.index}:${f.from}`)
    const who = rec && rec.born > 0 && !rec.before ? FILMS.renewed : FILMS.arrival
    const k = placeOf(f.p[0], f.p[2])
    // (Another colony's ground: there for its residents only if this colony's residue is within their exchange,
    // Exchange.near; else stranded there, as on open ground.)
    const there = k == null || k === this.colony.index ? null : LIVES.find((l) => l.colony.index === k)
    const usable = there && this.exchange ? this.exchange.near(there).includes(this) : false
    const where = ground < this.world.waterY ? 'water' : k == null ? 'open' : k === this.colony.index ? 'own' : usable ? 'otherNear' : 'otherFar'
    who[where] = +((who[where] ?? 0) + f.matter).toFixed(5)
    if (there) {
      const tag = `${this.colony.index}>${k}`
      who.pairs = who.pairs ?? {}
      who.pairs[tag] = +((who.pairs[tag] ?? 0) + f.matter).toFixed(5)
    }
  }
  return out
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
  // (As the Habitat: renewal, and weathering, from arrival on.)
  if (RENEW) for (const l of lives) l.renewFrom(RENEW)
  tissue?.build?.()
  return { lives, H, world }
}

const { lives, world } = build(SP)
LIVES = lives
COLS = lives.map((l) => l.colony)
for (const l of lives)
  for (const r of l.residents) {
    const key = keyOf(l, r)
    OBJ.set(key, r)
    if (!GEN.has(key)) GEN.set(key, 0)
    if (!REC.has(key)) REC.set(key, { key, colony: l.colony.index, gen: GEN.get(key), born: r.stage === 'ended' ? null : 0, before: true, ...(r.stage === 'ended' ? { ended: 0 } : {}) })
  }

/* --- the world's ground, by colony ----------------------------------------------------------------------------- */

const n = world.res * world.res
const cs = world.size / world.res
const P = { ...ACCRETION, ...SP.accreted }
const F = new AccretionField(world, P)
// Each colony's ground: the cells within its reach (its radius and the margin); each tile by the colony its centre is
// nearest, within that reach and a tile more.
const cellsOf = COLS.map((c) => {
  const out = []
  const R = c.radius + LIFECYCLE.margin
  for (let j = 0; j < world.res; j++)
    for (let i = 0; i < world.res; i++) {
      const x = (i + 0.5) * cs - world.size / 2
      const z = (j + 0.5) * cs - world.size / 2
      if (Math.hypot(x - c.x, z - c.z) <= R) out.push(j * world.res + i)
    }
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
const ownerAt = (x, z) => {
  const t = F.tileOf(x, z)
  return t < 0 ? -1 : tileOwner[t]
}

const ledger = () => {
  let bodies = 0, flight = 0, residual = 0, contours = 0, out = 0, given = 0, received = 0, exported = 0, imported = 0
  for (const l of lives) {
    const g = l.ledger()
    bodies += g.bodies
    flight += g.flight
    residual += g.residual
    contours += g.contours
    out += l.lost + l.unrecorded
    given += l.given
    received += l.received
    exported += l.exported
    imported += l.imported
  }
  const transit = given - received + exported - imported
  return { bodies, flight, residual, contours, lost: out, transit, total: bodies + flight + residual + contours + out + transit }
}
const accessible = () => {
  let acc = 0
  let tot = 0
  const reachOf = (r) => (r.stage === 'dormant' ? 1.6 : r.stage === 'forming' ? 0.6 : 0.8)
  const best = new Float32Array(n)
  for (const l of lives)
    for (const r of l.residents) {
      if (r.stage === 'ended') continue
      const own = l.bySource.get(r.id)
      const R = reachOf(r)
      const [x, , z] = r.desc.p
      l.footprint(x, z, R, (c) => {
        const v = l.residual[c] - (own ? own[c] : 0)
        if (v > best[c]) best[c] = v
      })
    }
  for (const l of lives) for (let c = 0; c < n; c++) tot += l.residual[c]
  for (let c = 0; c < n; c++) acc += best[c]
  return { accessible: +acc.toFixed(3), residual: +tot.toFixed(3) }
}
// By colony, now: who lives there, what lies on its ground (free or locked in contours), its record and tiles.
function byColony() {
  return COLS.map((c, k) => {
    let alive = 0, standing = 0, bodies = 0
    for (const l of lives)
      for (const r of l.residents) {
        if (r.stage === 'ended' || (r.desc.colony ?? l.colony.index) !== c.index) continue
        alive++
        if (r.stage !== 'dormant') standing++
        bodies += r.body + (r.owed ?? 0)
      }
    let free = 0, lain = 0
    for (const l of lives)
      for (const cell of cellsOf[k]) {
        free += Math.max(0, l.residual[cell])
        if (l.lain) lain += l.lain[cell]
      }
    let locked = 0
    for (const l of lives) for (const r of l.residents) if (r.stage === 'ended' && Math.hypot(r.desc.p[0] - c.x, r.desc.p[2] - c.z) <= c.radius + LIFECYCLE.margin) locked += r.contour
    let tmax = 0, tsum = 0, tn = 0, coll = 0, rise = 0
    for (let t = 0; t < tileOwner.length; t++) {
      if (tileOwner[t] !== k) continue
      const m = F.tileMax[t]
      tmax = Math.max(tmax, m)
      tsum += m
      tn++
      if (m >= P.collective) coll++
      else if (m >= P.rise) rise++
    }
    return [alive, standing, +bodies.toFixed(4), +free.toFixed(4), +locked.toFixed(4), Math.round(lain), +tmax.toFixed(3), +(tsum / Math.max(1, tn)).toFixed(3), coll, rise]
  })
}
const COLUMNS = ['alive', 'standing', 'bodies', 'free', 'locked', 'lain', 'tileMax', 'tileMean', 'collective', 'rise']

/* --- the formations, grown as the component grows them (kit 7) -------------------------------------------------- */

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
        bodies.push(...made.map((b) => ((b.born = T), b)))
        if (peak && (!S.peak || peak.m > S.peak.m)) S.peak = peak
        S.gen = gen
      }
    }
  }
}
// The bodies shown now (target growth > 0.1: the maturity at its root, and clear of living feet), by colony.
function shownByColony(feet) {
  const living = feet.filter((f) => !f.ended)
  const sm = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const tgt = new Map()
  const per = COLS.map(() => ({ n: 0, tallest: 0, height: 0, roles: {} }))
  const open = { n: 0, tallest: 0, height: 0, roles: {} }
  const order = [...bodies].sort((p, q) => (p.src ? 1 : 0) - (q.src ? 1 : 0))
  for (const b of order) {
    const r = (b.src ?? b).rootW
    let g = sm(b.thr, b.thr + 0.12, F.placeAt(r[0], r[2]))
    if (living.some((f) => Math.hypot(f.x - b.rootW[0], f.z - b.rootW[2]) < 2.5 && !clearOfFeet(b.probeW, { ground, feet: [f], nearJoin: () => Infinity }, P))) g = 0
    if (b.src) g = Math.min(g, tgt.get(b.src) ?? 0)
    tgt.set(b, g)
    if (g <= 0.1) continue
    const sc = 0.12 + 0.88 * (1 - (1 - g) ** 2)
    const k = ownerAt(b.rootW[0], b.rootW[2])
    const s = k >= 0 ? per[k] : open
    const top = (b.mesh?.top ?? 0) * sc
    s.n++
    s.tallest = Math.max(s.tallest, +top.toFixed(2))
    s.height = +(s.height + b.H * sc).toFixed(2)
    s.roles[b.role] = (s.roles[b.role] ?? 0) + 1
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
const tileDrops = new Int32Array(F.tiles * F.tiles)
const tileRegains = new Int32Array(F.tiles * F.tiles)
const t0 = Date.now()
for (let minute = 0; minute <= MIN; minute++) {
  if (minute > 0)
    for (let k = 0; k < 600; k++) {
      T = (minute - 1) * 60 + (k + 1) * 0.1
      for (const l of lives) l.stepOnce()
    }
  const st = {}
  for (const l of lives) for (const r of l.residents) st[r.stage] = (st[r.stage] ?? 0) + 1
  const g = ledger()
  F.update(lives)
  const coll = new Set()
  for (let t = 0; t < F.tileMax.length; t++) if (F.tileMax[t] >= P.collective) coll.add(t)
  if (prevColl) {
    for (const t of prevColl)
      if (!coll.has(t)) {
        drops++
        tileDrops[t]++
        lostColl.add(t)
      }
    for (const t of coll)
      if (!prevColl.has(t) && lostColl.has(t)) {
        regains++
        tileRegains[t]++
      }
  }
  prevColl = coll
  const alive = {}
  for (const l of lives) alive[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended').length
  let weathered = 0, given = 0, received = 0, imported = 0
  for (const l of lives) {
    weathered += l.weathered
    given += l.given
    received += l.received
    imported += l.imported
  }
  series.push({ minute, st, alive, collective: coll.size, drops, regains, ledger: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, +v.toFixed(4)])), total9: +g.total.toFixed(9), weathered: +weathered.toFixed(4), given: +given.toFixed(4), received: +received.toFixed(4), imported: +imported.toFixed(4) })
  colony.push(byColony())
  const feet = GROW ? lives.flatMap((l) => l.residents.map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], ended: r.stage === 'ended' }))) : null
  if (GROW) grow(feet)
  if (CP.has(minute)) {
    checkpoints[minute] = { ...accessible(), ...(GROW ? { shown: shownByColony(feet) } : {}), tileMax: Array.from(F.tileMax, (v) => +v.toFixed(3)) }
    const a = Object.values(alive).reduce((s, v) => s + v, 0)
    console.log(`${TAG} m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s alive ${a} st ${JSON.stringify(st)} total ${g.total.toFixed(4)} residual ${g.residual.toFixed(3)} contours ${g.contours.toFixed(3)} bodies ${g.bodies.toFixed(3)} weathered ${weathered.toFixed(3)} coll ${coll.size} drops ${drops} regains ${regains}${GROW ? ` grown ${bodies.length}` : ''}`)
  }
}
// Each resident at the end: what it gave and received through exchange B, imported, released.
for (const [key, r] of OBJ) {
  const rec = REC.get(key)
  if (!rec) continue
  if (r.gave) rec.gave = +r.gave.toFixed(5)
  if (r.supportIn) rec.supportIn = +r.supportIn.toFixed(5)
  if (r.imported) rec.imported = +r.imported.toFixed(5)
  if (r.released) rec.released = +r.released.toFixed(5)
}
fs.writeFileSync(
  `${OUT}/c03_${TAG}.json`,
  JSON.stringify({ MODE, SEED, KEY, RENEW, MIN, series, colony, COLUMNS, checkpoints, films: FILMS, tiles: { drops: Array.from(tileDrops), regains: Array.from(tileRegains), owner: Array.from(tileOwner) }, residents: [...REC.values()], colonies: COLS.map((c) => ({ index: c.index, x: +c.x.toFixed(2), z: +c.z.toFixed(2), radius: +c.radius.toFixed(2) })) }),
)
console.log('done', TAG, ((Date.now() - t0) / 1000).toFixed(0), 's')
