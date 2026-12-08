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
    const life = new Lifecycle({ world, scatter, history, field, streams: streamLook.lines, simParams: H.simParams, air, feedback: true, seed: patch.seed, colony: patch.colony, ...(patch.holds ? { holds: patch.holds } : {}), airNear: size > FIELD_SIZE,
      ...(commons ? { commons, worldOffset: Math.round((patch.age ?? 0) / LIFECYCLE.step), respond: 'full' } : {}), ...(H.dormancy ? { dormancy: H.dormancy } : {}), ...(shared ? { exchange: shared } : {}), ...(tissue ? { support: tissue } : {}), ...(H.inherit ? { inherit: H.inherit } : {}), ...(H.start ? { start: H.start } : {}), ...extra })
    life.setWarm(H.warm)
    if (size > FIELD_SIZE) life.acc = (k / all.length) * LIFECYCLE.step
    return life
  })
  if (commons) prerunTogether(lives, composed.patches.map((p) => p.age ?? 0))
  return { lives, tissue, commons, H, ages: composed.patches.map((p) => p.age ?? 0) }
}

// Growth, headless, as the component grows it: each tile's next state when its record passes it (with the lead), in
// tile order, once a minute; kit 7 (ahab9) or kit 8 (ahab10) with its context. At checkpoints, the bodies shown
// (target growth > 0.5: its place's maturity and the clearance of living feet), with role, height and facing.
const KEY = process.env.KEY
const SP = SPACES[KEY]
const KIT = SP.accreted.kit === 8 ? await import(SRC + '/lib/accretionV8.js') : await import(SRC + '/lib/accretionV7.js')
const { clearOfFeet } = await import(SRC + '/lib/accretion.js')
const { lives, tissue } = build(SP, { consolidate: SP.consolidate })
tissue?.build?.()
const world = lives[0].world
const ground = (x, z) => world.groundY(...world.toUV(x, z))
const P = { ...ACCRETION, ...SP.accreted, ...(process.env.HIERH && SP.accreted.hier ? { hier: { ...SP.accreted.hier, primaryH: [1.3, +process.env.HIERH] } } : null) }
const F = new AccretionField(world, P)
const tiles = new Map()
const all = []
const want = (m) => (m >= P.late - P.lead ? 3 : m >= P.collective - P.lead ? 2 : m >= P.rise - P.lead ? 1 : 0)
const CP = (process.env.CP ?? '40,120,240').split(',').map(Number)
const DBG = { asked: 0, placed: 0, ms: [] }
const out = {}
const t0 = Date.now()
for (let minute = 0; minute <= Math.max(...CP); minute++) {
  if (minute > 0) for (let k = 0; k < 600; k++) for (const l of lives) l.stepOnce()
  F.update(lives)
  const feet = process.env.NOFEET ? [] : lives.flatMap((l) => l.residents.map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], ended: r.stage === 'ended' })))
  const tn = F.tiles
  const ARR = process.env.MODE === 'arrive'
  if (!ARR || CP.includes(minute)) for (let pass = 0; pass < 4; pass++) {
    const q = []
    for (let t = 0; t < F.tileMax.length; t++) { const w = want(F.tileMax[t]); if (w >= 1 && w > (tiles.get(t)?.gen ?? 0)) q.push(t) }
    if (!q.length) break
    q.sort((a, b) => F.tileMax[b] - F.tileMax[a])
    for (const t of q) {
      let S = tiles.get(t)
      if (!S) { S = { t, gen: 0, bodies: [], peak: null }; tiles.set(t, S) }
      while (S.gen < want(F.tileMax[t])) {
      const gen = S.gen + 1, ti = t % tn, tj = Math.floor(t / tn), neighbours = [], near = []
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const o = tiles.get((tj + dj) * tn + ti + di); if (!o || o === S) continue; if (o.gen >= 2 && o.peak) neighbours.push({ t: o.t, peak: o.peak }); for (const b of o.bodies) near.push(...b.probeW) }
      const cc = SP.accreted.kit === 8 && P.hier ? KIT.coreContext(F, tiles, t, gen, P) : null
      const ctx = { field: F, ground, feet, nearJoin: () => Infinity, drift: P.drift, neighbours, near, ...cc }
      const tg = performance.now()
      const { bodies, peak } = KIT.growTile(t, gen, S.bodies, ctx, P)
      DBG.ms.push(performance.now() - tg)
      const lead = bodies.find((b) => b.role === 'primary')
      if (cc?.core?.primaryHere) { DBG.asked++; if (lead) DBG.placed++ }
      if (lead) S.primary = { x: lead.rootW[0], z: lead.rootW[2], H: lead.H, dir: lead.dir }
      S.bodies.push(...bodies); all.push(...bodies.map((b) => ((b.born = minute), b)))
      if (peak && (!S.peak || peak.m > S.peak.m)) S.peak = peak
      S.gen = gen
      }
    }
  }
  if (CP.includes(minute)) {
    const living = feet.filter((f) => !f.ended)
    const shown = []
    const cores = SP.accreted.kit === 8 && P.hier ? KIT.coreSizes(F, P) : null
    const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
    const tgt = new Map()
    const order = [...all].sort((p, q) => (p.src ? 1 : 0) - (q.src ? 1 : 0))
    for (const b of order) {
      const r = (b.src ?? b).rootW
      let g = sm(b.thr, b.thr + 0.12, F.placeAt(r[0], r[2]))
      if (living.some((f) => Math.hypot(f.x - b.rootW[0], f.z - b.rootW[2]) < 2.5 && !clearOfFeet(b.probeW, { ground, feet: [f], nearJoin: () => Infinity }, P))) g = 0
      if (b.src) g = Math.min(g, tgt.get(b.src) ?? 0)
      const lead = cores && (b.role === 'primary' ? b : b.src?.role === 'primary' ? b.src : null)
      if (lead) g = Math.min(g, KIT.extentCap(cores[F.tileOf(lead.rootW[0], lead.rootW[2])], P, lead.H))
      tgt.set(b, g)
      const sc = g <= 0.002 ? 0 : 0.12 + 0.88 * (1 - (1 - g) ** 2)
      if (g > 0.1) shown.push({ x: +b.rootW[0].toFixed(2), z: +b.rootW[2].toFixed(2), H: +(b.H * sc).toFixed(2), W: +((b.Lb ?? 0) * sc).toFixed(2), top: +((b.mesh?.top ?? 0) * sc).toFixed(2), dir: [+b.dir[0].toFixed(3), +b.dir[2].toFixed(3)], role: b.role ?? (b.src ? 'family' : b.gen === 1 ? 'frill' : 'other'), gen: b.gen })
    }
    out[minute] = { shown, grown: all.length, feet: feet.map((f) => [+f.x.toFixed(2), +f.z.toFixed(2), f.ended ? 1 : 0]) }
    const roles = {}; for (const b of shown) roles[b.role] = (roles[b.role] ?? 0) + 1
    console.log(`${KEY} m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s grown ${all.length} shown ${shown.length} tallest ${Math.max(...shown.map((b) => b.top)).toFixed(2)} roles ${JSON.stringify(roles)} primaries asked/placed ${DBG.asked}/${DBG.placed} growTile ms p95 ${[...DBG.ms].sort((a, b) => a - b)[Math.floor(DBG.ms.length * 0.95)]?.toFixed(1)} max ${Math.max(...DBG.ms).toFixed(1)}`)
  }
}
fs.writeFileSync(`${OUT}/grow_${KEY}_${process.env.MODE ?? 'live'}_${CP.join('-')}.json`, JSON.stringify(out))
