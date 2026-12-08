// Long-term run, headless: ahab9 (b03final's simulation with the consolidation record), unchanged app modules, the
// same seed and rules as the page. Every simulated minute: stocks, the record, the field's tile states, residents by
// stage, births and endings. At checkpoints: the grids (residual, record, maturity, tile maxima) as Float32 dumps and
// the residents. Alongside, a counterfactual record WITHOUT the 1800 s cap (matter × its age, receding in proportion
// when matter is taken): what the same history would mean if age kept counting. Nothing is fed back.
import fs from 'node:fs'
const SRC = '/Users/lionheart/Desktop/my-world/pwb_hw0/react-app/src'
const OUT = process.env.OUT
const MINUTES = +(process.env.MIN ?? 480)
const { SPACES, LOOKS, withLook } = await import(SRC + '/lib/habitat.js')
const { deriveWorld } = await import(SRC + '/lib/deriveWorld.js')
const { gatherPockets } = await import(SRC + '/lib/habitatPockets.js')
const { composeSpace } = await import(SRC + '/lib/habitatCompose.js')
const { Exchange, LIFECYCLE, Lifecycle } = await import(SRC + '/lib/lifecycle.js')
const { SUPPORT, Support } = await import(SRC + '/lib/support.js')
const { Commons, MORPH, prerunTogether } = await import(SRC + '/lib/morph.js')
const { ACCRETION, AccretionField } = await import(SRC + '/lib/accretion.js')
const FIELD_SIZE = 26
function build(asked, extra = {}) {
  const H = withLook(asked, LOOKS[asked.lookKey] ?? null)
  const size = H.size ?? FIELD_SIZE
  const derived = deriveWorld({ params: H.params, simParams: H.simParams, scatter: H.scatter, size })
  const { world, scatter: foundScatter, history, field, streamLook } = derived
  const pocketed = H.pockets ? gatherPockets(world, foundScatter, { places: H.pockets.places, streams: streamLook.lines }) : null
  const composed = composeSpace(H, { world, scatter: pocketed?.scatter ?? foundScatter })
  const { scatter } = composed
  const air = { current: { drift: H.air.drift, curl: H.air.curl, colony: H.air.colony } }
  const commons = H.morph ? new Commons({ world, air, ...(H.cueOwnColony ? { rules: { ...MORPH, ownByColony: true } } : {}) }) : null
  const shared = H.exchange && H.dormancy ? new Exchange() : null
  const support = H.support ?? false
  const tissue = support && shared && commons ? new Support(support === true ? {} : { rules: { ...SUPPORT, ...support } }) : null
  const lives = composed.patches.map((patch, k, all) => {
    const life = new Lifecycle({ world, scatter, history, field, streams: streamLook.lines, simParams: H.simParams, air, feedback: true, seed: patch.seed + SEED * 7919, colony: patch.colony, ...(patch.holds ? { holds: patch.holds } : {}), airNear: size > FIELD_SIZE,
      ...(commons ? { commons, worldOffset: Math.round((patch.age ?? 0) / LIFECYCLE.step), respond: 'full' } : {}), ...(H.dormancy ? { dormancy: H.dormancy } : {}), ...(shared ? { exchange: shared } : {}), ...(tissue ? { support: tissue } : {}), ...(H.inherit ? { inherit: H.inherit } : {}), ...(H.start ? { start: H.start } : {}), ...extra })
    life.setWarm(H.warm)
    if (size > FIELD_SIZE) life.acc = (k / all.length) * LIFECYCLE.step
    return life
  })
  if (commons) prerunTogether(lives, composed.patches.map((p) => p.age ?? 0))
  return { lives, tissue, commons, H, ages: composed.patches.map((p) => p.age ?? 0) }
}

// C03, headless: resident renewal as an experimental mechanism, against ahab9's unchanged ecology. Nothing here is in
// the app. MODE base: unchanged. MODE renew: the birth rule replaced by occasional establishment (below). MODE
// renewW: renew plus the existing (off by default) contour weathering. SEED: the lifecycles' random streams.
const MODE = process.env.MODE ?? 'base'
const SEED = +(process.env.SEED ?? 0)
const MIN = +(process.env.MIN ?? 480)
const { bloomFits } = await import(SRC + '/lib/scatter.js')
const lerp = (a, b, t) => a + (b - a) * t
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const RENEW = { share: +(process.env.SHARE ?? 0.6), p: +(process.env.P ?? 0.05), cool: +(process.env.COOL ?? 240), space: +(process.env.SPACE ?? 1.2), ageFull: 1800 }
let T = 0
const GEN = new Map(), REC = new Map()
const keyOf = (l, r) => `${l.colony.index}:${r.id}`
const origForm = Lifecycle.prototype.form
Lifecycle.prototype.form = function (site, home) {
  const prov = this.provenance(site.x, site.z)
  let total = 0; for (const v of Object.values(prov)) total += v
  let gen = 1
  for (const [k, v] of Object.entries(prov)) { if (v < 0.25 * total) continue; const g = GEN.get(`${this.colony.index}:${k.slice(1)}`); if (g != null) gen = Math.max(gen, g + 1) }
  const n0 = this.residents.length
  origForm.call(this, site, home)
  if (this.residents.length > n0) { const r = this.residents[this.residents.length - 1]; const key = keyOf(this, r); GEN.set(key, gen); REC.set(key, { key, colony: this.colony.index, gen, born: T, need: +r.need.toFixed(3), m: +site.m.toFixed(3), at: [+site.x.toFixed(2), +site.z.toFixed(2)] }) }
}
const origTo = Lifecycle.prototype.to
Lifecycle.prototype.to = function (r, stage) {
  const key = keyOf(this, r)
  let rec = REC.get(key); if (!rec) REC.set(key, (rec = { key, colony: this.colony.index, gen: GEN.get(key) ?? 0, born: null }))
  if (r.stage === 'forming' && stage === 'holding') rec.formed = +(r.body / r.need).toFixed(3)
  if (stage === 'ended') rec.ended = T
  if (stage === 'releasing') rec.releases = (rec.releases ?? 0) + 1
  if (stage === 'dormant') rec.dormancies = (rec.dormancies ?? 0) + 1
  if (r.stage === 'dormant' && stage === 'holding') rec.woke = (rec.woke ?? 0) + 1
  return origTo.call(this, r, stage)
}
let RENEW_ON = false
const origLookAt = Lifecycle.prototype.lookAt
const SEEDLING = MODE.startsWith('seed')
const GATHER = { radius: 1.6, time: +(process.env.GATHER ?? 300) }
// (Weighted matter within r of (x, z), as uptake weighs it.)
const poolAt = (l, x, z, r) => { let m = 0; l.footprint(x, z, r, (c, w) => (m += Math.max(0, l.residual[c]) * w)); return m }
// (Raw matter within r: what a gathering that empties cells can reach over time.)
const rawAt = (l, x, z, r) => { let m = 0; l.footprint(x, z, r, (c) => (m += Math.max(0, l.residual[c]))); return m }
if (MODE.startsWith('renew') || SEEDLING) {
  // Occasional establishment where enough residual matter and suitable ground coexist. A newborn draws its body from
  // that residue through the existing uptake (nothing is made); it must find most of its need there (`share`), keep
  // its distance from standing residents (`space`); a colony waits `cool` s after one; each look tries with
  // probability `p`; deposits that have lain longer are preferred (`ageFull`), not required. The colony's limit of
  // standing residents and one forming at a time are kept.
  Lifecycle.prototype.lookAt = function (site) {
    if (!RENEW_ON) return origLookAt.call(this, site)
    const L = LIFECYCLE, R = RENEW, c = site.colony
    if (this.t < (site.coolUntil ?? -1e9)) return
    const standing = this.residents.filter((r) => r.stage !== 'ended' && (r.desc.colony ?? 0) === c.index)
    if (standing.length >= L.most || standing.some((r) => r.stage === 'forming')) return
    if (this.random() > R.p) return
    const H = site.anchor?.height ?? 2.5
    const reach = c.radius + L.margin
    const d = {}
    let best = null
    for (let z = c.z - reach; z <= c.z + reach + 1e-9; z += 0.3) {
      for (let x = c.x - reach; x <= c.x + reach + 1e-9; x += 0.3) {
        const rc = Math.hypot(x - c.x, z - c.z)
        if (rc > reach) continue
        if (this.sites.length > 1 && this.sites.some((o) => o !== site && Math.hypot(x - o.colony.x, z - o.colony.z) < rc)) continue
        const need = L.bodyPerHeight * Math.max(0.6, H * lerp(0.48, 0.2, Math.min(1, rc / c.radius)))
        const m = SEEDLING ? rawAt(this, x, z, GATHER.radius) : this.matterAt(x, z)
        if (m < R.share * need) continue
        if (this.residents.some((r) => r.stage !== 'ended' && Math.hypot(r.desc.p[0] - x, r.desc.p[2] - z) < R.space)) continue
        const [u, v] = this.world.toUV(x, z)
        if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue
        this.world.sample(u, v, d)
        d.trace = this.liveTrace(u, v, d.trace)
        const suit = bloomFits(d, this.protocol)
        if (suit < 0.2 || !this.clear(x, z, 0.3)) continue
        let latest = -1e9
        this.footprint(x, z, L.footprint, (cell) => (latest = Math.max(latest, this.arrived[cell])))
        const age = this.t - latest
        if (age < L.rest) continue
        const g = this.gradient(x, z)
        const edge = sstep(0.15, 0.6, (Math.hypot(g[0], g[1]) * L.footprint) / Math.max(m, 1e-6))
        const score = suit * (m / need) * (0.5 + 0.5 * sstep(0, R.ageFull, age)) * (0.35 + 0.65 * edge)
        if (!best || score > best.score) best = { x, z, m, suit, edge, g, score, fromPocket: 0, age }
      }
    }
    if (best) {
      this.form(best, site)
      site.coolUntil = this.t + R.cool
      if (SEEDLING) this.residents[this.residents.length - 1].seedling = true
    }
  }
}
if (SEEDLING) {
  // A seedling gathers what lies round it through the existing uptake, its reach widening as a dormant resident's does
  // (0.8 -> 1.6 m over 180 s), at the forming rate, for up to `GATHER.time` s. It stands once it holds `share` of its
  // need (or, when its time is up, at least the dormancy threshold); otherwise it ends, as any resident does.
  const origLive = Lifecycle.prototype.liveStates
  Lifecycle.prototype.liveStates = function (r, dt) {
    if (!(RENEW_ON && r.seedling && r.stage === 'forming')) return origLive.call(this, r, dt)
    const L = LIFECYCLE, D = this.dormancy
    if (r.body < r.need) {
      r.stage = 'dormant'
      const got = this.takeUp(r, Math.min(L.uptake * dt, r.need - r.body))
      r.stage = 'forming'
      r.taken += got
      r.body += got
    }
    r.unfold = Math.min(r.taken / r.need, sstep(0, L.form * 0.8, r.stageTime))
    const fill = r.body / r.need
    if ((r.stageTime >= L.form && fill >= RENEW.share) || (r.stageTime >= GATHER.time && fill >= D.enter)) {
      r.unfold = Math.min(1, r.taken / r.need)
      this.to(r, 'holding')
      r.hold = lerp(L.hold[0], L.hold[1], this.random())
    } else if (r.stageTime >= GATHER.time) this.endNow(r)
  }
}
const SP = SPACES.ahab9
const { lives, tissue } = build(SP, { consolidate: SP.consolidate })
// (Both ecologies arrive identical: renewal and weathering act from arrival on.)
const { WEATHER } = await import(SRC + '/lib/lifecycle.js')
RENEW_ON = true
if (MODE === 'renewW' || MODE === 'seedW') for (const l of lives) l.weather = { ...WEATHER }
tissue?.build?.()
const world = lives[0].world
const P = { ...ACCRETION, ...SP.accreted }
const F = new AccretionField(world, P)
for (const l of lives) for (const r of l.residents) { const key = keyOf(l, r); if (!GEN.has(key)) GEN.set(key, 0); if (!REC.has(key)) REC.set(key, { key, colony: l.colony.index, gen: GEN.get(key), born: r.stage === 'ended' ? null : 0, before: true, ...(r.stage === 'ended' ? { ended: 0 } : {}) }) }
const ledger = () => {
  let bodies = 0, flight = 0, residual = 0, contours = 0, out = 0, given = 0, received = 0, exported = 0, imported = 0
  for (const l of lives) { const g = l.ledger(); bodies += g.bodies; flight += g.flight; residual += g.residual; contours += g.contours; out += l.lost + l.unrecorded; given += l.given; received += l.received; exported += l.exported; imported += l.imported }
  const transit = given - received + exported - imported
  return { bodies, flight, residual, contours, lost: out, transit, total: bodies + flight + residual + contours + out + transit }
}
const n = world.res * world.res
const accessible = () => {
  let acc = 0, tot = 0
  const cs = world.size / world.res
  const reachOf = (r) => (r.stage === 'dormant' ? 1.6 : r.stage === 'forming' ? 0.6 : 0.8)
  const best = new Float32Array(n)
  const anyR = new Float32Array(n)
  for (const l of lives) {
    for (const r of l.residents) {
      if (r.stage === 'ended') continue
      const own = l.bySource.get(r.id)
      const R = reachOf(r), [x, , z] = r.desc.p
      const i0 = Math.max(0, Math.floor((x - R) / cs + world.res / 2)), i1 = Math.min(world.res - 1, Math.ceil((x + R) / cs + world.res / 2))
      const j0 = Math.max(0, Math.floor((z - R) / cs + world.res / 2)), j1 = Math.min(world.res - 1, Math.ceil((z + R) / cs + world.res / 2))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cx = (i + 0.5) * cs - world.size / 2, cz = (j + 0.5) * cs - world.size / 2
        if (Math.hypot(cx - x, cz - z) > R) continue
        const c = j * world.res + i
        const v = l.residual[c] - (own ? own[c] : 0)
        if (v > best[c]) best[c] = v
        if (l.residual[c] > anyR[c]) anyR[c] = l.residual[c]
      }
    }
  }
  for (const l of lives) for (let c = 0; c < n; c++) tot += l.residual[c]
  for (let c = 0; c < n; c++) acc += best[c]
  // (Also: within reach of a living resident at all, its own ring included.)
  let near = 0
  for (let c = 0; c < n; c++) near += anyR[c]
  return { accessible: +acc.toFixed(3), nearAny: +near.toFixed(3), residual: +tot.toFixed(3) }
}
const CP = new Set([0, 40, 120, 240, 360, 480])
const series = [], checkpoints = {}
let prevColl = null, drops = 0, regains = 0
const everColl = new Set(), lostColl = new Set()
const t0 = Date.now()
for (let minute = 0; minute <= MIN; minute++) {
  if (minute > 0) for (let k = 0; k < 600; k++) { T = (minute - 1) * 60 + (k + 1) * 0.1; for (const l of lives) l.stepOnce() }
  const st = {}
  for (const l of lives) for (const r of l.residents) st[r.stage] = (st[r.stage] ?? 0) + 1
  const g = ledger()
  F.update(lives)
  const coll = new Set(); for (let t = 0; t < F.tileMax.length; t++) if (F.tileMax[t] >= P.collective) coll.add(t)
  if (prevColl) { for (const t of prevColl) if (!coll.has(t)) { drops++; lostColl.add(t) } for (const t of coll) if (!prevColl.has(t) && lostColl.has(t)) regains++ }
  for (const t of coll) everColl.add(t)
  prevColl = coll
  const alive = {}; for (const l of lives) alive[l.colony.index] = l.residents.filter((r) => r.stage !== 'ended').length
  series.push({ minute, st, alive, collective: coll.size, drops, regains, ledger: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, +v.toFixed(4)])) })
  if (CP.has(minute)) {
    let max06 = 0, max16 = 0
    for (const l of lives) { const c = l.colony; const reach = (c.radius ?? 2) + LIFECYCLE.margin; for (let z = c.z - reach; z <= c.z + reach; z += 0.3) for (let x = c.x - reach; x <= c.x + reach; x += 0.3) { if (Math.hypot(x - c.x, z - c.z) > reach) continue; max06 = Math.max(max06, l.matterAt(x, z)); max16 = Math.max(max16, rawAt(l, x, z, 1.6)) } }
    checkpoints[minute] = { ...accessible(), max06: +max06.toFixed(3), max16: +max16.toFixed(3), tileMax: Array.from(F.tileMax, (v) => +v.toFixed(3)) }
    console.log(`${MODE} s${SEED} m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s alive ${Object.values(alive).reduce((a, b) => a + b, 0)} st ${JSON.stringify(st)} total ${g.total.toFixed(4)} residual ${g.residual.toFixed(3)} contours ${g.contours.toFixed(3)} bodies ${g.bodies.toFixed(3)} coll ${coll.size} drops ${drops} regains ${regains} acc ${checkpoints[minute].accessible} nearAny ${checkpoints[minute].nearAny} max06 ${checkpoints[minute].max06} max16 ${checkpoints[minute].max16}`)
  }
}
fs.writeFileSync(`${OUT}/rn_${MODE}_s${SEED}.json`, JSON.stringify({ MODE, SEED, RENEW, series, checkpoints, residents: [...REC.values()], colonies: lives.map((l) => ({ index: l.colony.index, x: l.colony.x, z: l.colony.z })) }))
console.log('done', MODE, SEED, ((Date.now() - t0) / 1000).toFixed(0), 's')
