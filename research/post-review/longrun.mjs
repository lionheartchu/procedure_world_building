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
const SP = SPACES.ahab9
const { lives, tissue, ages } = build(SP, { consolidate: SP.consolidate })
tissue?.build?.()
const world = lives[0].world
const P = { ...ACCRETION, ...SP.accreted }
const F = new AccretionField(world, P)
const n = world.res * world.res
const resid = new Float32Array(n), lain = new Float32Array(n), U = new Float32Array(n), prevR = new Float32Array(n)
const sumInto = (out, key) => { out.fill(0); for (const l of lives) { const a = l[key]; if (a) for (let c = 0; c < n; c++) out[c] += a[c] } }
const seen = lives.map((l) => new Set(l.residents.map((r) => r.id)))
const endedSeen = lives.map((l) => new Set(l.residents.filter((r) => r.stage === 'ended').map((r) => r.id)))
// The counterfactual record starts from the real one at arrival (the pre-arrival history, capped), then counts age.
sumInto(resid, 'residual'); sumInto(lain, 'lain'); U.set(lain); prevR.set(resid)
const CP = new Set([0, 10, 20, 40, 60, 80, 100, 120, 180, 240, 300, 360, 420, 480])
const series = []
const t0 = Date.now()
const meta = { size: world.size, res: world.res, tile: P.tile, tiles: F.tiles, colonies: lives.map((l, k) => ({ k, index: l.colony.index, x: l.colony.x, z: l.colony.z, age: ages[k] })), thresholds: { skin: P.skin, rise: P.rise, collective: P.collective, late: P.late, a: P.a, mref: P.mref, hold: lives[0].lainRule?.hold } }
fs.writeFileSync(OUT + '/meta.json', JSON.stringify(meta))
const matOf = (M) => (M > 0 ? Math.log(1 + M / P.a) / Math.log(1 + P.mref / P.a) : 0)
for (let minute = 0; minute <= MINUTES; minute++) {
  if (minute > 0) for (let k = 0; k < 600; k++) for (const l of lives) l.stepOnce()
  sumInto(resid, 'residual'); sumInto(lain, 'lain')
  // counterfactual: matter × age, receding in proportion when matter is taken
  if (minute > 0) for (let c = 0; c < n; c++) { const r = resid[c], p = prevR[c]; let u = U[c]; if (r < p) u *= p > 0 ? r / p : 0; U[c] = u + r * 60 }
  prevR.set(resid)
  F.update(lives)
  let R = 0, L = 0, Ucap = 0, capped = 0, held = 0
  for (let c = 0; c < n; c++) { R += resid[c]; L += lain[c]; Ucap += U[c]; if (resid[c] > 1e-6) { held++; if (lain[c] >= resid[c] * 1800 * 0.999) capped++ } }
  const st = [0, 0, 0, 0, 0], sat = [0, 0]
  for (let t = 0; t < F.tileMax.length; t++) { const m = F.tileMax[t]; if (m >= P.skin) st[0]++; if (m >= P.rise) st[1]++; if (m >= P.collective) st[2]++; if (m >= P.late) st[3]++; if (m >= P.late + 0.12) sat[0]++; if (m >= 1.0) sat[1]++ }
  const stages = {}; let births = 0, endings = 0
  lives.forEach((l, k) => { for (const r of l.residents) { stages[r.stage] = (stages[r.stage] ?? 0) + 1; if (!seen[k].has(r.id)) { seen[k].add(r.id); births++ } if (r.stage === 'ended' && !endedSeen[k].has(r.id)) { endedSeen[k].add(r.id); endings++ } } })
  series.push({ minute, R: +R.toFixed(4), L: +L.toFixed(1), Ucf: +Ucap.toFixed(1), heldCells: held, cappedFrac: held ? +(capped / held).toFixed(3) : 0, tiles: st, sat, stages, births, endings })
  if (CP.has(minute)) {
    const tag = String(minute).padStart(3, '0')
    fs.writeFileSync(`${OUT}/cp/resid_${tag}.bin`, Buffer.from(resid.buffer.slice(0)))
    fs.writeFileSync(`${OUT}/cp/lain_${tag}.bin`, Buffer.from(lain.buffer.slice(0)))
    fs.writeFileSync(`${OUT}/cp/U_${tag}.bin`, Buffer.from(U.buffer.slice(0)))
    fs.writeFileSync(`${OUT}/cp/mat_${tag}.bin`, Buffer.from(F.mat.buffer.slice(0)))
    fs.writeFileSync(`${OUT}/cp/tile_${tag}.bin`, Buffer.from(F.tileMax.buffer.slice(0)))
    const res = lives.flatMap((l, k) => l.residents.map((r) => ({ c: l.colony.index, id: r.id, stage: r.stage, x: +r.desc.p[0].toFixed(2), z: +r.desc.p[2].toFixed(2) })))
    fs.writeFileSync(`${OUT}/cp/res_${tag}.json`, JSON.stringify(res))
    console.log(`m${minute} ${((Date.now() - t0) / 1000).toFixed(0)}s R=${R.toFixed(3)} tiles=${st.join('/')} sat=${sat.join('/')} capped=${series.at(-1).cappedFrac} stages=${JSON.stringify(stages)}`)
  }
  if (minute % 30 === 0) fs.writeFileSync(OUT + '/series.json', JSON.stringify(series))
}
fs.writeFileSync(OUT + '/series.json', JSON.stringify(series))
console.log('done', ((Date.now() - t0) / 1000).toFixed(0), 's')
