/**
 * C01, the Core from the Habitat's own history (docs/57-core-woven.md §History). SPECULATIVE as a form: it reads the
 * record the pre-arrival simulation leaves (lib/lifecycle.js, lib/support.js) and turns it into the courses the woven
 * builder (lib/armatureWoven.js) draws. It moves no matter and adds none: the residue stays the ground's (A02 draws
 * it, the ledger holds it); here it is only cause: where matter went, which way, how much and how long ago.
 *
 * The record (readRecord, at arrival, copied so later steps do not change it):
 *   - every film that settled: where it came away (`from0`), how high (`lift`), where it settled (`p`), its matter, and
 *     when it settled (world time: seconds before arrival);
 *   - the B03 cords (support strands laid between colonies' hubs) and how much they carried;
 *   - each colony's age.
 * The courses (coursesFromRecord):
 *   - a stream for each colony and period of its history: its films grouped by when they settled (one group for a
 *     young colony, up to three for an old one); its course runs the way that matter travelled (the matter-weighted
 *     direction of its flights), through where it went, as far as it went (a little beyond), bending as the fan
 *     bends. Older periods stand higher and broader; a stream comes down where its matter settled, if enough did;
 *   - a cord between colonies with a history: an arch along it, higher the more it carried;
 *   - each point's maturity: the stream's age, and how many other streams pass near (where histories meet).
 * Where streams of different colonies or periods cross, they cross at their own headings and heights: the formation's
 * interweaving is the record's.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const r3 = (v) => Math.round(v * 1000) / 1000

/** The record at arrival, from the lifecycles (each colony's films and log) and the B03 tissue. Read only. */
export function readRecord(lives, support) {
  const step = 0.1
  const out = { colonies: [], films: [], strands: [], span: 0 }
  for (const l of lives) {
    const off = (l.worldOffset ?? 0) * step
    out.span = Math.max(out.span, off)
    out.colonies.push({ index: l.colony.index, x: l.colony.x, z: l.colony.z, radius: l.colony.radius, age: off })
    const set = new Map()
    for (const e of l.log ?? []) if (e.kind === 'settle') set.set(e.film, e.t - off)
    for (const f of l.films ?? []) {
      if (f.state === 'flight' || !set.has(f.id)) continue
      out.films.push({ colony: l.colony.index, r: [f.from0[0], f.from0[1]], lift: f.lift ?? 0, p: [f.p[0], f.p[1], f.p[2]], matter: f.matter, ts: set.get(f.id) })
    }
  }
  for (const s of support?.strands ?? []) if (s.pts) out.strands.push({ carried: s.carried ?? 0, count: s.count ?? 0, pts: Array.from(s.pts) })
  return out
}

/**
 * The streams and their courses. `ground(x, z)`, `feet` ([{x, z}]) and `waterY` keep courses clear of the residents.
 * Out: courses for the woven builder ({ id, pts: [[x, height, z, half width, bank, maturity]] }), and the streams
 * themselves (for diagrams).
 */
export function coursesFromRecord(rec, { ground, waterY, feet = [], nearJoin = () => Infinity, opts = {} }) {
  const O = { periodAge: 230, minFilms: 5, peak: [1.9, 3.0], width: [0.35, 0.85], reach: 1.6, cordHeight: [2.2, 1.8], years: 1, ...opts }
  // `years`: the record's pattern continued for that many times its span (a declared extrapolation, 1: none): its
  // streams reach further, stand higher and broader and are more mature; where, which way and in what proportion
  // stay the record's.
  const yrs = Math.max(1, O.years)
  const kReach = Math.pow(yrs, 0.6) - 1
  const kSize = Math.pow(yrs, 0.3)
  const kAge = 0.12 * Math.log2(yrs)
  const span = Math.max(rec.span, 1)
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const streams = []

  // --- Streams of films: each colony's, by period.
  const byColony = new Map()
  for (const f of rec.films) {
    if (!byColony.has(f.colony)) byColony.set(f.colony, [])
    byColony.get(f.colony).push(f)
  }
  for (const [colony, films] of byColony) {
    const C = rec.colonies.find((c) => c.index === colony)
    films.sort((a, b) => a.ts - b.ts)
    const periods = clamp(Math.floor((C?.age ?? 0) / O.periodAge) + 1, 1, 3)
    const per = Math.max(1, Math.min(periods, Math.floor(films.length / O.minFilms)))
    for (let g = 0; g < per; g++) {
      const group = films.slice(Math.floor((g * films.length) / per), Math.floor(((g + 1) * films.length) / per))
      const s = stream(group, `c${colony}.${g}`, colony)
      if (s) streams.push(s)
    }
  }

  function stream(group, id, colony) {
    let m = 0
    let ux = 0
    let uz = 0
    let cx = 0
    let cz = 0
    let age = 0
    for (const f of group) {
      const dx = f.p[0] - f.r[0]
      const dz = f.p[2] - f.r[1]
      const L = Math.hypot(dx, dz) || 1
      ux += (f.matter * dx) / L
      uz += (f.matter * dz) / L
      cx += (f.matter * (f.r[0] + f.p[0])) / 2
      cz += (f.matter * (f.r[1] + f.p[2])) / 2
      age += f.matter * -f.ts
      m += f.matter
    }
    if (m <= 0) return null
    const coherence = Math.hypot(ux, uz) / m
    const ul = Math.hypot(ux, uz) || 1
    ux /= ul
    uz /= ul
    cx /= m
    cz /= m
    age /= m
    // Along it (a) and across it (b): where its films came away and settled.
    const A = []
    for (const f of group) {
      for (const [x, z, w] of [
        [f.r[0], f.r[1], 0.4],
        [f.p[0], f.p[2], 1],
      ]) {
        const a = (x - cx) * ux + (z - cz) * uz
        const b = -(x - cx) * uz + (z - cz) * ux
        A.push({ a, b, w: w * f.matter })
      }
    }
    let a0 = Infinity
    let a1 = -Infinity
    for (const q of A) {
      a0 = Math.min(a0, q.a)
      a1 = Math.max(a1, q.a)
    }
    // Its bend: the fan's middle across it, a weighted quadratic in a (least squares, lightly damped).
    const fit = quadratic(A)
    let spread = 0
    let ws = 0
    for (const q of A) {
      spread += q.w * (q.b - (fit[0] + fit[1] * q.a + fit[2] * q.a * q.a)) ** 2
      ws += q.w
    }
    spread = Math.sqrt(spread / ws)
    // The upwind end where films came away, the downwind end where they settled.
    let ar = 0
    let wr = 0
    let as = 0
    for (const f of group) {
      ar += f.matter * ((f.r[0] - cx) * ux + (f.r[1] - cz) * uz)
      as += f.matter * ((f.p[0] - cx) * ux + (f.p[2] - cz) * uz)
      wr += f.matter
    }
    ar /= wr
    as /= wr
    const start = Math.min(a0, ar) - O.reach * 0.6
    const end = Math.max(a1, as) + O.reach
    return { id, colony, kind: 'fan', films: group.length, matter: m, age, coherence, dir: [ux, uz], c: [cx, cz], fit, start, end, release: ar, settle: as, spread }
  }

  // --- Streams along the B03 cords between colonies with a history.
  const hasHistory = new Set(byColony.keys())
  for (let k = 0; k < rec.strands.length; k++) {
    const s = rec.strands[k]
    const P = []
    for (let i = 0; i < s.pts.length; i += 3) P.push([s.pts[i], s.pts[i + 2]])
    if (P.length < 2) continue
    const endA = nearestColony(P[0])
    const endB = nearestColony(P[P.length - 1])
    if (!endA || !endB || endA.index === endB.index || !hasHistory.has(endA.index) || !hasHistory.has(endB.index)) continue
    streams.push({ id: `cord${k}`, kind: 'cord', colonies: [endA.index, endB.index], carried: s.carried, count: s.count, pts: P, age: Math.min(endA.age, endB.age) })
  }
  function nearestColony([x, z]) {
    let best = null
    let bd = Infinity
    for (const c of rec.colonies) {
      const d = Math.hypot(x - c.x, z - c.z)
      if (d < bd && d < c.radius + 1.5) {
        bd = d
        best = c
      }
    }
    return best
  }

  // --- Each stream's course: points along it with height, half width and bank.
  const courses = []
  for (const S of streams) {
    const pts = S.kind === 'fan' ? fanCourse(S) : cordCourse(S)
    if (pts && pts.length >= 6) courses.push({ id: S.id, stream: S, pts })
  }

  function fanCourse(S) {
    const pts = []
    const [ux, uz] = S.dir
    const ageK = Math.sqrt(clamp(S.age / span, 0, 1))
    const mK = clamp((S.matter * yrs) / 0.15, 0, 1)
    const peak = Math.min(5.2, (O.peak[0] + O.peak[1] * ageK * (0.55 + 0.45 * mK)) * kSize)
    const hw = (O.width[0] + O.width[1] * clamp(S.spread / 1.2, 0, 1) * (0.5 + 0.5 * mK)) * kSize
    S = { ...S, start: S.start - 0.6 * O.reach * kReach, end: S.end + 1.2 * O.reach * kReach }
    const L = S.end - S.start
    // It lands where its matter settled, if enough did and the ground there is land; its other end is free.
    const ex = S.c[0] + ux * S.end - uz * (S.fit[0] + S.fit[1] * S.end + S.fit[2] * S.end * S.end)
    const ez = S.c[1] + uz * S.end + ux * (S.fit[0] + S.fit[1] * S.end + S.fit[2] * S.end * S.end)
    const lands = S.matter > 0.08 && ground(ex, ez) > waterY + 0.03 && L > 3 && nearFoot(ex, ez) > 1.3 && clearOfJoins(S, ux, uz)
    const n = Math.max(4, Math.round(L / 0.8))
    for (let k = 0; k <= n; k++) {
      const a = S.start + (L * k) / n
      const b = S.fit[0] + S.fit[1] * a + S.fit[2] * a * a
      const x = S.c[0] + ux * a - uz * b
      const z = S.c[1] + uz * a + ux * b
      const t = (a - S.start) / L
      // High over where it came away, coming down toward where it settled (if it lands), its upwind end free.
      const up = 0.65 + 0.35 * Math.sin((Math.PI / 2) * Math.min(1, t / 0.3))
      let h = peak * (lands ? (t <= 0.3 ? up : (1 - smoothstep(0.3, 1, t)) ** 0.8) : 0.65 + 0.35 * Math.sin(Math.PI * t))
      if (!lands) h = Math.max(h, 1.8)
      // Clear of the residents: never below 1.6 m within 0.9 m of a foot.
      const nf = nearFoot(x, z)
      if (nf < 0.9) h = Math.max(h, 1.6 + 0.4 * (1 - nf / 0.9))
      const w = hw * (lands ? 0.55 + 0.45 * Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.5 + 0.35 * smoothstep(0.88, 1, t) : Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.4)
      const maturity = clamp(0.2 + 0.6 * ageK * (0.6 + 0.4 * mK) + kAge, 0, 1)
      pts.push([r3(x), r3(h), r3(z), r3(w), 0, r3(maturity)])
    }
    if (lands) pts[pts.length - 1][1] = 0
    return bankBy(pts)
  }

  // (Where it comes down, its last two metres clear of the B03 joins.)
  function clearOfJoins(S, ux, uz) {
    for (let a = S.end - 2; a <= S.end; a += 0.25) {
      const b = S.fit[0] + S.fit[1] * a + S.fit[2] * a * a
      if (nearJoin(S.c[0] + ux * a - uz * b, S.c[1] + uz * a + ux * b) < 0.7) return false
    }
    return true
  }

  function cordCourse(S) {
    // An arch along the cord, from above one colony to above the other: higher the more it carried.
    const P = S.pts
    let L = 0
    const acc = [0]
    for (let i = 1; i < P.length; i++) acc.push((L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])))
    if (L < 3) return null
    const used = clamp((S.carried * yrs) / 0.05, 0, 1)
    const peak = Math.min(5, O.cordHeight[0] + O.cordHeight[1] * used + 0.6 * Math.log2(yrs))
    const pts = []
    const n = Math.max(4, Math.round(L / 0.8))
    let i = 0
    for (let k = 0; k <= n; k++) {
      const s = (L * k) / n
      while (i < P.length - 2 && acc[i + 1] < s) i++
      const u = (s - acc[i]) / Math.max(1e-6, acc[i + 1] - acc[i])
      const x = P[i][0] + (P[i + 1][0] - P[i][0]) * u
      const z = P[i][1] + (P[i + 1][1] - P[i][1]) * u
      const t = s / L
      let h = 2.1 + (peak - 2.1) * Math.sin(Math.PI * t) ** 0.8
      const nf = nearFoot(x, z)
      if (nf < 0.9) h = Math.max(h, 1.6 + 0.4 * (1 - nf / 0.9))
      const w = (0.3 + 0.35 * used) * (0.6 + 0.4 * Math.sin(Math.PI * t)) * Math.pow(yrs, 0.25)
      pts.push([r3(x), r3(h), r3(z), r3(w), 0, r3(clamp(0.3 + 0.4 * used + 0.3 * Math.sqrt(clamp(S.age / span, 0, 1)) + kAge, 0, 1))])
    }
    return bankBy(pts)
  }

  // Banked into its turns (as a ribbon on the air turns), a little.
  function bankBy(pts) {
    for (let k = 1; k + 1 < pts.length; k++) {
      const a = Math.atan2(pts[k][2] - pts[k - 1][2], pts[k][0] - pts[k - 1][0])
      const b = Math.atan2(pts[k + 1][2] - pts[k][2], pts[k + 1][0] - pts[k][0])
      let d = b - a
      while (d > Math.PI) d -= 2 * Math.PI
      while (d < -Math.PI) d += 2 * Math.PI
      pts[k][4] = r3(clamp(d * 2.2, -0.6, 0.6))
    }
    return pts
  }

  // --- Where courses cross, they pass at different heights: the older (or more used) above, the other below.
  for (let i = 0; i < courses.length; i++)
    for (let j = i + 1; j < courses.length; j++) {
      const A = courses[i]
      const B = courses[j]
      for (const p of A.pts)
        for (const q of B.pts) {
          const d = Math.hypot(p[0] - q[0], p[2] - q[2])
          if (d > 1.1 || p[1] <= 0.05 || q[1] <= 0.05) continue
          const gap = p[1] - q[1]
          if (Math.abs(gap) >= 0.9) continue
          const up = (A.stream.age ?? 0) >= (B.stream.age ?? 0) ? p : q
          const down = up === p ? q : p
          const need = (0.9 - Math.abs(up[1] - down[1])) * (1 - d / 1.1)
          up[1] = r3(up[1] + need * 0.6)
          down[1] = r3(Math.max(down[1] - need * 0.4, nearFoot(down[0], down[2]) < 0.9 ? 1.6 : 1.3))
        }
    }

  // Maturity where histories meet: another colony's stream (or a cord) passing near.
  for (const C of courses)
    for (const p of C.pts) {
      let meet = 0
      for (const D of courses) if (D !== C && (D.stream.colony ?? -1) !== (C.stream.colony ?? -2)) for (const q of D.pts) if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.6) meet = Math.max(meet, 1 - Math.hypot(p[0] - q[0], p[2] - q[2]) / 1.6)
      p[5] = r3(clamp(p[5] + 0.35 * meet, 0, 1))
    }
  return { courses, streams }
}

function smoothstep(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Weighted least squares b = c0 + c1 a + c2 a^2, damped toward a straight line.
function quadratic(A) {
  let s0 = 0
  let s1 = 0
  let s2 = 0
  let s3 = 0
  let s4 = 0
  let t0 = 0
  let t1 = 0
  let t2 = 0
  for (const { a, b, w } of A) {
    s0 += w
    s1 += w * a
    s2 += w * a * a
    s3 += w * a * a * a
    s4 += w * a * a * a * a
    t0 += w * b
    t1 += w * a * b
    t2 += w * a * a * b
  }
  const lam = 0.05 * s0
  const M = [
    [s0, s1, s2],
    [s1, s2 + lam, s3],
    [s2, s3, s4 + lam * 4],
  ]
  const v = [t0, t1, t2]
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  const D = det(M)
  if (Math.abs(D) < 1e-12) return [t0 / Math.max(s0, 1e-9), 0, 0]
  const col = (k) => M.map((row, i) => row.map((x, j) => (j === k ? v[i] : x)))
  const c = [det(col(0)) / D, det(col(1)) / D, det(col(2)) / D]
  // (Damped: a strong bend only where the fan really bends.)
  return [c[0], c[1], clamp(c[2], -0.12, 0.12)]
}
