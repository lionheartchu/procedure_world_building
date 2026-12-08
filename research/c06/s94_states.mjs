// Study 94 (C06, docs/94), headless: the colonies' collective-body conditions (react-app/src/lib/collectiveBody.js) through
// seed 0's world, as `?collective=live` observes them on the page: the observer installed before anything steps (the
// page installs it at load, before the lifecycles are built and run to arrival), the world built as the Habitat builds
// it and stepped as `?at=` steps it (every lifecycle together, 0.1 s a step). Observational only: nothing in the
// simulation is changed. Every minute after arrival: per colony, every field the observer reports (Study 94: maintenance
// M, activity A, weathering W, a landmark's ML and WL, renewal, living, pioneers), in `fields` order.
//   SEED 0 (the page's world)    MIN minutes after arrival (1440)    OUT folder
//   node --import ./register.mjs s93_states.mjs      (from this folder)
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const SRC = process.env.SRC ?? fileURLToPath(new URL('../../react-app/src', import.meta.url))
const OUT = process.env.OUT ?? '.'
const SEED = +(process.env.SEED ?? 0)
const MIN = +(process.env.MIN ?? 1440)

const { SPACES, LOOKS, withLook } = await import(SRC + '/lib/habitat.js')
const { deriveWorld } = await import(SRC + '/lib/deriveWorld.js')
const { gatherPockets } = await import(SRC + '/lib/habitatPockets.js')
const { composeSpace } = await import(SRC + '/lib/habitatCompose.js')
const { Exchange, LIFECYCLE, Lifecycle } = await import(SRC + '/lib/lifecycle.js')
const { SUPPORT, Support } = await import(SRC + '/lib/support.js')
const { Commons, MORPH, prerunTogether } = await import(SRC + '/lib/morph.js')
const { enableCollective, collectiveStates } = await import(SRC + '/lib/collectiveBody.js')
const FIELD_SIZE = 26
const SP = SPACES.ahab12
const RENEW = SP.renew
void Lifecycle

// (As the page: observing from before the build.)
enableCollective()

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

const t0 = Date.now()
const { lives } = build(SP)
const cols = lives.map((l) => l.colony.index)
const out = { seed: SEED, minutes: [], colonies: cols, fields: null, states: Object.fromEntries(cols.map((k) => [k, []])) }
const sample = (m) => {
  const s = collectiveStates()
  out.minutes.push(m)
  for (const l of lives) {
    const k = l.colony.index
    const v = s[k] ?? {}
    out.fields ??= Object.keys(v).length ? Object.keys(v) : null
    out.states[k].push((out.fields ?? []).map((f) => v[f] ?? 0))
  }
}
sample(0)
for (let m = 1; m <= MIN; m++) {
  for (let k = 0; k < 600; k++) for (const l of lives) l.stepOnce()
  sample(m)
  if (m % 120 === 0) console.error(JSON.stringify({ minute: m, s: (Date.now() - t0) / 1000 }))
}
fs.writeFileSync(`${OUT}/s94_states_s${SEED}.json`, JSON.stringify(out))
console.log(JSON.stringify({ done: true, minutes: MIN, s: (Date.now() - t0) / 1000 }))
