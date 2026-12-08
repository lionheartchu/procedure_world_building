// Study 106 (C06, docs/106): the ecology observer (react-app/src/lib/ecologyObserver.js), read over a collective.mjs record
// minute by minute, exactly as the page reads its running world. Read-only.
//
//   node s106_observe.mjs runs/c2/c2_renew_s0.json.gz [out.json]
import fs from 'node:fs'
import zlib from 'node:zlib'
import { createObserver, COLONY_STATES } from '../../react-app/src/lib/ecologyObserver.js'

const [path, outPath] = process.argv.slice(2)
const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path)))
const n = d.colonies.length
const end = d.series[d.series.length - 1].minute
const per = (rows, pick) => {
  const out = Array.from({ length: end + 1 }, () => Array.from({ length: n }, () => 0))
  for (const r of rows) {
    const k = pick(r)
    if (k == null) continue
    const m = Math.min(end, Math.max(0, Math.ceil(r[0] / 60)))
    out[m][d.colonies.findIndex((c) => c.index === k)]++
  }
  return out
}
const births = per(d.births, (r) => r[1])
const endings = per(d.changes, (r) => (r[4] === 5 ? r[1] : null))
const C = d.COLUMNS
const obs = createObserver(n)
const rows = []
for (let m = 0; m <= end; m++) {
  const s = d.series[m]
  const colonies = d.colonies.map((c, k) => {
    const row = d.colony[m][k]
    const c2 = s.c2?.[c.index]
    return {
      alive: row[C.indexOf('alive')], dormant: row[C.indexOf('dormant')], bodies: row[C.indexOf('bodies')], births: births[m][k], endings: endings[m][k],
      held: c2?.held ?? 0, storeIn: c2?.in ?? 0, storeOut: c2 ? Object.values(c2.out ?? {}).reduce((a, b) => a + b, 0) : 0,
    }
  })
  const st = obs.update({ minute: m, colonies })
  rows.push({ m, w: st.weights, r: st.readings, world: st.world, arrival: st.arrival, c: st.colonies.map((x) => COLONY_STATES.indexOf(x)) })
}
const out = { tag: d.TAG, end, states: COLONY_STATES, options: obs.options, rows }
if (outPath) fs.writeFileSync(outPath, JSON.stringify(out))
// A summary: each world condition's share of time (weight > 0.3) after arrival, and each colony's time in each state.
const after = rows.filter((r) => !r.arrival)
const share = (k) => (after.filter((r) => r.w[k] > 0.3).length / Math.max(1, after.length)).toFixed(2)
console.log(`${d.TAG}: ${end} min; after arrival, time with weight > 0.3: emergence ${share('emergence')}, flourishing ${share('flourishing')}, afterglow ${share('afterglow')}, decline ${share('decline')}, quiet ${share('quiet')}; max ${['emergence', 'flourishing', 'afterglow', 'decline', 'quiet'].map((k) => k + ' ' + Math.max(...after.map((r) => r.w[k])).toFixed(2)).join(', ')}`)
for (let k = 0; k < n; k++) {
  const counts = {}
  for (const r of after) counts[COLONY_STATES[r.c[k]]] = (counts[COLONY_STATES[r.c[k]]] ?? 0) + 1
  console.log(`  colony ${d.colonies[k].index}: ` + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([s, v]) => `${s} ${Math.round(v)}`).join(', '))
}
