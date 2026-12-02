import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, band, curveWith, transport } from './armature'

/**
 * C01, spatial field (docs/53-core-field.md): the Core as a distributed field of formations, SPECULATIVE. Nothing in
 * the simulation makes it or reads it. There is no centre, no apex and no legs: each formation is born lying in the
 * ground at a deposit (old, dense, continuous with the veins), crawls for metres, and only then lifts, gradually, into
 * a free, asymmetric, cantilevered end. Formations differ in direction, height and extent, and overlap in depth
 * without joining. Their complexity is the tissue's own:
 *   - eyes: a band splitting along its width into two strands that turn differently and rejoin (partial fusion)
 *   - forks: a band dividing into two free ends
 *   - folds: a half turn of the band through a pinch
 *   - swellings: where matter gathered, the band wider and thicker
 *   - fine extensions: narrow bands continuing from a free end, as the formation's youngest growth
 * Over the central island, the most developed; on other land, younger formations, rooted at the actual residue round
 * their colonies and turned toward the island, their maturity from how much matter lies there.
 *
 * Out: { kind: 'field', bands } (as lib/armature.js's families; films and fine empty), `met`, inputs and stats. Per
 * vertex, aSway is how free a part is (0 where it lies, 1 at a free end), for its slow bending.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const DEG = Math.PI / 180

/** A smooth bump: 1 at c, 0 beyond c ± w. */
const bump = (x, c, w) => (Math.abs(x - c) >= w ? 0 : 0.5 + 0.5 * Math.cos(((x - c) / w) * Math.PI))

export function buildField(input) {
  const P = input.params
  const ground = input.ground
  const rnd = mulberry32(P.seed ?? 5)
  const rndYoung = mulberry32((P.seed ?? 5) + 7)
  const n2 = makeSimplex2((P.seed ?? 5) + 1)
  const M = new Mesh()
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { formations: 0, eyes: 0, forks: 0, folds: 0, extensions: 0 }
  const lying = []

  /**
   * One formation through control points [x, height above the ground, z, half width, turn (deg)], following the
   * ground. `spec`: splits [[s0, s1, open, lift]] (eyes, s in metres along it), fork [s0, spread, rise], folds
   * [[s, len]], swells [[s, len, amount]], ext (fine extensions at its end), free (default true).
   */
  const formation = (spec, maturity, region) => {
    const ctrl = spec.pts.map((q) => [q[0], 0, q[2]])
    const vals = spec.pts.map((q) => [q[3], q[4] * DEG, q[1]])
    const { pts: flat, vals: v } = curveWith(ctrl, vals, 0.05)
    const seed = rnd() * 100
    const pts = flat.map((p, i) => [p[0], ground(p[0], p[2]) + v[i][2], p[2]])
    const n = pts.length
    const s = [0]
    for (let i = 1; i < n; i++) s.push(s[i - 1] + length(sub(pts[i], pts[i - 1])))
    const L = s[n - 1]
    const h = v.map((q) => q[2])
    let iLift = 0
    for (let i = 0; i < n; i++) if (h[i] < 0.25) iLift = i
    const sLift = s[iLift]
    const isFree = spec.free !== false
    const hw = []
    const tw = []
    const thick = []
    const accum = []
    const free = []
    const age = []
    for (let i = 0; i < n; i++) {
      let a = v[i][0] * (1 + 0.1 * fbm(n2, s[i] * 0.7 + seed, 3.1, 2))
      let t = v[i][1]
      // Thick where it lies (old), thin where it rises; wider and thicker where matter gathered.
      let k = 1 + 1.3 * (1 - smoothstep(0.1, 0.9, h[i]))
      let acc = 0
      for (const [c, len, amt] of spec.swells ?? []) {
        const b = bump(s[i], c, len)
        a *= 1 + 0.25 * amt * b
        k *= 1 + 1.1 * amt * b
        acc = Math.max(acc, amt * b)
      }
      for (const [c, len] of spec.folds ?? []) {
        t += 0.5 * Math.PI * smoothstep(c - len / 2, c + len / 2, s[i])
        a *= 1 - 0.2 * bump(s[i], c, len / 2)
      }
      hw.push(a)
      tw.push(t)
      thick.push(k)
      accum.push(acc)
      free.push(isFree ? Math.pow(clamp((s[i] - sLift) / Math.max(0.5, L - sLift), 0, 1), 1.5) : 0)
      age.push(clamp(0.7 * (s[i] / L) + 0.3 * smoothstep(0.2, 2.8, h[i]), 0, 1))
      if (h[i] < 0.3) lying.push({ x: pts[i][0], z: pts[i][2], w: a, id: spec.id ?? region })
    }
    // Its end tapers, where it is free. Through an eye its body thins away as its two strands part (they grow out of
    // it, no cut), and after a fork it tapers out into the two ends.
    if (isFree) for (let i = 0; i < n; i++) hw[i] *= mix(1, 0.25, smoothstep(L - 1.2, L, s[i]))
    for (const [s0, s1] of spec.splits ?? [])
      for (let i = 0; i < n; i++) if (s[i] > s0 && s[i] < s1) hw[i] *= Math.max(0.004, 1 - smoothstep(s0, s0 + 0.4, s[i]) * (1 - smoothstep(s1 - 0.4, s1, s[i])))
    if (spec.fork) for (let i = 0; i < n; i++) hw[i] *= Math.max(0.004, 1 - smoothstep(spec.fork[0], spec.fork[0] + 1.0, s[i]))
    // Its section cups as it lifts (a curved lamina, not a flat sheet), unevenly along it, curling more at a free end.
    const cupAmt = spec.cup ?? 0.3
    const cup = s.map((si, i) => cupAmt * (0.12 + 0.88 * smoothstep(0.2, 1.8, h[i])) * (0.75 + 0.35 * fbm(n2, si * 0.3 + seed + 23, 2.3, 2)) + (isFree ? 0.15 * smoothstep(L - 2.2, L, si) : 0))
    const { N, B, T } = transport(pts)
    const W = (i) => [N[i][0] * Math.cos(tw[i]) + B[i][0] * Math.sin(tw[i]), N[i][1] * Math.cos(tw[i]) + B[i][1] * Math.sin(tw[i]), N[i][2] * Math.cos(tw[i]) + B[i][2] * Math.sin(tw[i])]
    const at = (i) => ({ aAlong: s[i] + seed, aAge: age[i], aAccum: accum[i], aSway: free[i], aPhase: seed })
    const thin = spec.thin ?? 0.028
    const lip = spec.lip ?? 0.08
    const rib = spec.rib ?? 0.05
    const idx = (sv) => {
      let i = 0
      while (i < n - 1 && s[i] < sv) i++
      return i
    }
    // Its main body ends a metre after a fork (by then it has tapered away); through an eye it is only thinned.
    const cut = new Array(n).fill(false)
    const iFork = spec.fork ? idx(spec.fork[0]) : n
    for (let i = Math.min(n, iFork + 22); i < n; i++) cut[i] = true
    let run = []
    const flush = (end) => {
      if (run.length > 1) {
        const lastIsEnd = run[run.length - 1] === n - 1
        band(M, run.map((i) => pts[i]), run.map((i) => hw[i]), run.map((i) => tw[i]), thin, lip, (ss, t, j) => at(run[j]), { tip: (lastIsEnd && isFree) || !!spec.fork, thick: run.map((i) => thick[i]), rib, cup: run.map((i) => cup[i]) })
      }
      run = []
      return end
    }
    for (let i = 0; i < n; i++) {
      if (cut[i]) flush()
      else run.push(i)
    }
    flush()
    // Eyes: two strands, each about half its width, parting and turning differently, rejoining.
    for (const [s0, s1, open, lift] of spec.splits ?? []) {
      const i0 = idx(s0)
      const i1 = idx(s1)
      for (const side of [1, -1]) {
        const turn = side * (0.25 + 0.25 * rnd())
        const sp = []
        const sh = []
        const st = []
        const sk = []
        const ids = []
        for (let i = i0; i <= i1; i++) {
          const u = (i - i0) / Math.max(1, i1 - i0)
          const b = Math.pow(Math.sin(Math.PI * u), 0.8)
          const w = W(i)
          const off = side * (hw[i] * 0.5 + open * b * (side > 0 ? 1 : 0.8))
          const up = (side > 0 ? lift : -0.35 * lift) * b
          sp.push([pts[i][0] + w[0] * off, pts[i][1] + w[1] * off + up, pts[i][2] + w[2] * off])
          sh.push(hw[i] * (0.52 - 0.1 * b))
          st.push(tw[i] + turn * b)
          sk.push(thick[i] * (1 - 0.3 * b))
          ids.push(i)
        }
        band(M, sp, sh, st, thin, lip, (ss, t, j) => ({ ...at(ids[j]), aAccum: Math.max(accum[ids[j]], 0.5 * (1 - Math.sin(Math.PI * (j / Math.max(1, ids.length - 1))))) }), { thick: sk, R: 18, rib: rib * 0.7, cup: ids.map((i) => cup[i] * 0.8) })
      }
      stats.eyes++
    }
    // A fork: two free ends parting, one rising, one falling.
    if (spec.fork) {
      const [, spread, rise] = spec.fork
      for (const side of [1, -1]) {
        const sp = []
        const sh = []
        const st = []
        const sk = []
        const ids = []
        for (let i = iFork; i < n; i++) {
          const u = (i - iFork) / Math.max(1, n - 1 - iFork)
          const w = W(i)
          const off = side * (hw[i] * 0.5 + spread * Math.pow(u, 1.3))
          const up = (side > 0 ? rise : -0.5 * rise) * u * u
          sp.push([pts[i][0] + w[0] * off, pts[i][1] + w[1] * off + up, pts[i][2] + w[2] * off])
          sh.push(hw[i] * mix(0.52, 0.3, u) * (side > 0 ? 1 : 0.85))
          st.push(tw[i] + side * 0.7 * u)
          sk.push(thick[i])
          ids.push(i)
        }
        band(M, sp, sh, st, thin, lip, (ss, t, j) => at(ids[j]), { tip: true, thick: sk, R: 18, rib: rib * 0.7, cup: ids.map((i, j) => cup[i] * (0.8 + 0.6 * (j / Math.max(1, ids.length - 1)))) })
      }
      stats.forks++
    }
    stats.folds += (spec.folds ?? []).length
    // Fine extensions: narrow bands continuing from its free end, its youngest growth.
    const ext = spec.ext ?? 0
    for (let k = 0; k < ext; k++) {
      const ie = Math.max(0, n - 1 - Math.round((0.15 + 0.45 * rnd()) / 0.05))
      const w = W(ie)
      const base = [pts[ie][0] + w[0] * (rnd() - 0.5) * hw[ie], pts[ie][1] + w[1] * (rnd() - 0.5) * hw[ie], pts[ie][2] + w[2] * (rnd() - 0.5) * hw[ie]]
      const turn = (rnd() < 0.5 ? -1 : 1) * (0.25 + 0.5 * rnd())
      const d = norm([T[ie][0] * Math.cos(turn) + w[0] * Math.sin(turn), T[ie][1] + (rnd() - 0.4) * 0.5, T[ie][2] * Math.cos(turn) + w[2] * Math.sin(turn)])
      const len = (0.5 + 0.9 * rnd()) * (0.6 + 0.5 * maturity)
      const curl = (rnd() - 0.5) * 0.8
      const ep = []
      for (let q = 0; q <= 8; q++) {
        const f = q / 8
        ep.push([base[0] + d[0] * len * f + w[0] * curl * f * f, base[1] + d[1] * len * f + 0.25 * (rnd() - 0.6) * f * f, base[2] + d[2] * len * f + w[2] * curl * f * f])
      }
      const { pts: ec } = curveWith(ep, null, 0.04)
      const m = ec.length
      const hw0 = hw[ie] * 0.35
      band(
        M,
        ec,
        ec.map((_, i) => mix(hw0, 0.008, Math.pow(i / (m - 1), 0.9))),
        ec.map((_, i) => tw[ie] + turn + (i / (m - 1)) * 1.2),
        0.006,
        0.016,
        (ss, t) => ({ aAlong: s[ie] + ss + seed + 7, aAge: 1, aAccum: 0, aSway: Math.min(1, free[ie] + t * 0.5), aPhase: seed }),
        { tip: true, R: 12 },
      )
      stats.extensions++
    }
    stats.formations++
    return { region, maturity: +maturity.toFixed(2), length: +L.toFixed(1), top: +Math.max(...h).toFixed(2) }
  }

  const made = []
  for (const spec of P.formations) made.push({ id: spec.id, ...formation(spec, 1, 'central') })

  // Younger formations elsewhere: one each, rooted at their colonies' edges where the actual residue lies, crawling
  // toward the island and lifting a little at their ends; their lying parts clear of feet and joins.
  const matterRound = (cols) => {
    let sum = 0
    for (const c of cols)
      for (let x = c.x - c.radius - 2; x <= c.x + c.radius + 2; x += 0.2)
        for (let z = c.z - c.radius - 2; z <= c.z + c.radius + 2; z += 0.2) if (Math.hypot(x - c.x, z - c.z) < c.radius + 2) sum += input.residue(x, z)
    return sum
  }
  const centralMatter = Math.max(1e-9, matterRound(input.colonies.filter((c) => (P.centralColonies ?? [4, 5, 7]).includes(c.index))))
  for (const R of P.regions ?? []) {
    const cols = input.colonies.filter((c) => R.colonies.includes(c.index))
    if (!cols.length) continue
    const m = clamp(0.2 + 0.3 * (matterRound(cols) / centralMatter), 0.2, 0.5)
    const cands = []
    for (const c of cols)
      for (let k = 0; k < 240; k++) {
        const ang = (k / 240) * Math.PI * 2 * 7.3
        const rr = c.radius * 0.9 + 2.2 * ((k * 0.618) % 1)
        const x = c.x + Math.cos(ang) * rr
        const z = c.z + Math.sin(ang) * rr
        if (ground(x, z) < input.waterY + 0.04 || nearFoot(x, z) < 1.3 || input.nearJoin(x, z) < 0.9) continue
        if (R.avoid && Math.hypot(x - R.avoid[0], z - R.avoid[1]) < R.avoid[2]) continue
        let val = 0
        for (let q = 0; q < 7; q++) val += input.residue(x + 0.35 * Math.cos(q * 0.9), z + 0.35 * Math.sin(q * 0.9))
        const toward = norm([R.toward[0] - x, 0, R.toward[1] - z])
        const side = Math.max(0, toward[0] * (x - c.x) + toward[2] * (z - c.z)) / Math.max(0.1, Math.hypot(x - c.x, z - c.z))
        cands.push({ x, z, score: val * (0.5 + 0.5 * side), toward })
      }
    cands.sort((a, b) => b.score - a.score)
    const bend0 = (rndYoung() - 0.5) * 0.3
    let chosen = null
    for (const cand of cands) {
      const crawl = 1.4 + 1.8 * m
      const rise = 1.6 + 2.4 * m
      const H = 0.35 + 1.1 * m
      const w0 = 0.38 + 0.36 * m
      // Toward the island, or turned along the shore; with its slight bend, straight, or the other way: the first whose
      // lying part is on land and whose low parts are clear of feet and joins by its width (as it may swell and part).
      for (const [turn, bend] of [0, 0.45, -0.45, 0.9, -0.9].flatMap((tr) => [bend0, 0, -bend0].map((b) => [tr, b]))) {
        const d = [cand.toward[0] * Math.cos(turn) - cand.toward[2] * Math.sin(turn), 0, cand.toward[0] * Math.sin(turn) + cand.toward[2] * Math.cos(turn)]
        const at = (f, side) => [cand.x + d[0] * f - d[2] * side, cand.z + d[2] * f + d[0] * side]
        const p = [
          [...at(0, 0), 0.0, w0, 0],
          [...at(crawl * 0.5, bend * 0.2), 0.0, w0 * 1.05, 5],
          [...at(crawl, bend * 0.5), 0.1, w0, 15],
          [...at(crawl + rise * 0.45, bend * 0.8), H * 0.6, w0 * 0.8, 45],
          [...at(crawl + rise, bend), H, w0 * 0.5, 90],
        ].map((q) => [q[0], q[2], q[1], q[3], q[4]])
        const dense = curveWith(p.map((q) => [q[0], 0, q[2]]), p.map((q) => [q[1], q[3]]), 0.1)
        const ok = dense.pts.every(
          (q, i) =>
            dense.vals[i][0] > 0.7 ||
            ((dense.vals[i][0] > 0.3 || ground(q[0], q[2]) > input.waterY + 0.015) && nearFoot(q[0], q[2]) > dense.vals[i][1] * 1.35 + 0.75 && input.nearJoin(q[0], q[2]) > dense.vals[i][1] * 1.35 + 0.45),
        )
        if (ok) {
          chosen = { cand, spec: { id: R.name, pts: p, ext: m > 0.4 ? 1 : 0, swells: [[0.6, 0.8, 0.6]], splits: m > 0.4 ? [[crawl * 0.3, crawl * 0.9, 0.16, 0.05]] : [] } }
          break
        }
      }
      if (chosen) break
    }
    if (chosen) {
      const { cand, spec } = chosen
      made.push({ id: R.name, root: [+cand.x.toFixed(2), +cand.z.toFixed(2)], ...formation(spec, m, R.name) })
    }
  }

  // What the visitor meets: every fourth vertex below 2.4 m.
  const met = []
  for (let i = 0; i < M.p.length; i += 12) {
    const x = M.p[i]
    const y = M.p[i + 1]
    const z = M.p[i + 2]
    if (y - ground(x, z) < 2.4) met.push(x, y, z)
  }
  const empty = new Mesh().out()
  return { kind: 'field', speculative: true, bands: M.out(), films: empty, fine: empty, met: Float32Array.from(met), inputs: { formations: made }, stats: { ...stats, vertices: M.count }, lying }
}
