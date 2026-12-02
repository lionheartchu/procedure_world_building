import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, curveWith, transport } from './armature'
import { dome } from './armatureAccreted'
import { coursesFromRecord } from './coreHistory'
import { Field, chunks, clusterSources, dropSmall, fieldTexture, surfaceNets } from './coreTissue'

/**
 * C01, woven canopy (docs/57-core-woven.md): c01acc refined, SPECULATIVE; nothing in the simulation makes it or reads
 * it. c01acc's extent, heights, foundations and maturity are kept (its volumes are the envelope here: how mature the
 * formation is at a point); what fills them is rebuilt.
 *
 * c01acc filled its volumes with about 1,100 small fans, all drawn in one mesh in the order they were made: nothing
 * large enough to carry a gesture, every overlap averaged into one milky haze, the same texture everywhere. Here:
 *   - courses: a few broad films (the residents' membrane: continuous, curved, thin clear edges), each along its own
 *     trajectory at its own height, crossing one another at different depths, banking and twisting as they go;
 *   - where the formation is mature (c01acc's dense volumes, and where courses meet), a course thickens into a body:
 *     a lower and an upper skin apart, joining at its ends, and between them partial layers conformal to them (its
 *     lamination, its accumulated history), denser and holding more matter; a few smaller films grow off it at their
 *     own angles (the intermediate scale). Where it is young, it is single, clear and thin;
 *   - each film is cut into short meshes so they are drawn back to front and their layering reads;
 *   - where a course comes down it lands in small deposits; younger, single films rise at the residue of other
 *     colonies (as c01acc's younger accretions).
 * Out: `filmList` (meshes drawn with the woven material: aSway its outline field, cut in the shader; aAge maturity;
 * aThick its layer; aAccum the matter it holds), `bands` (deposits), `met`, inputs, stats.
 */

const UP = [0, 1, 0]
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const addS = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
// (v turned by angle a about the unit axis k.)
const rot = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}
// A free end, rounded: 0 at the end, 1 beyond `len` (a finite slope at the end, so its outline has no corner).
const tip = (d, len) => (d >= len ? 1 : Math.sin((Math.PI / 2) * Math.max(0, d / len)) ** 0.75)

const RIM = 0.3
const CHUNK = 34

export function buildWoven(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 7)
  const n2 = makeSimplex2((P.seed ?? 7) + 13)
  const bands = new Mesh()
  const filmList = []
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { courses: 0, strands: 0, skins: 0, layers: 0, branches: 0, young: 0, domes: 0, meshes: 0, vertices: 0, rejected: [] }

  // --- The envelope (c01acc's volumes): how mature the formation is at a point.
  const env = (P.volumes ?? []).map((spec) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4], q[5] ?? 1]),
      0.25,
    )
    const ax = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const { T, N, B } = transport(ax)
    return { ax, T, A: N, U: B.map((b) => (b[1] < 0 ? scale(b, -1) : b)), vals }
  })
  const envAt = (p) => {
    let m = 0
    for (const V of env)
      for (let i = 0; i < V.ax.length; i++) {
        const d = sub(p, V.ax[i])
        if (Math.abs(dot(d, V.T[i])) > 0.2) continue
        const [rH, rV, dn] = V.vals[i]
        const r = Math.hypot(dot(d, V.A[i]) / rH, dot(d, V.U[i]) / rV)
        m = Math.max(m, dn * (1 - smoothstep(0.8, 2.0, r)))
      }
    return m
  }

  // --- A spine's frame: T along it; W across it, turned by its bank about T (0: lying flat); Nn its normal.
  const framesOf = (sp, bank) => {
    const n = sp.length
    const T = []
    const W = []
    const Nn = []
    let Hp = null
    for (let i = 0; i < n; i++) {
      const t = norm(sub(sp[Math.min(n - 1, i + 1)], sp[Math.max(0, i - 1)]))
      let H = cross(t, UP)
      H = length(H) < 0.15 ? (Hp ?? [0, 0, 1]) : norm(H)
      if (Hp && dot(H, Hp) < 0) H = scale(H, -1)
      Hp = H
      const N0 = cross(H, t)
      const c = Math.cos(bank[i])
      const s = Math.sin(bank[i])
      T.push(t)
      W.push(add(scale(H, c), scale(N0, s)))
      Nn.push(add(scale(N0, c), scale(H, -s)))
    }
    return { T, W, Nn }
  }
  const lengths = (sp) => {
    const s = [0]
    for (let i = 1; i < sp.length; i++) s.push(s[i - 1] + length(sub(sp[i], sp[i - 1])))
    return s
  }
  const reject = (id, why) => {
    stats.rejected.push(`${id}:${why}`)
    return false
  }

  /**
   * A film: rows along a spine R (c, across W, normal Nn, s, age, matter), columns across it: its own half widths wl
   * and wr about x0 (across), lifted off along Nn. Its section follows its course's (cup over the course's half width
   * wRef), so the layers of one body lie conformal to one another. Its outline field is the distance to its edges
   * (its ends' rounding is in its widths) and the ground. Cut into meshes of CHUNK rows. Rejected if it comes low near
   * a resident's foot or a join.
   */
  const film = (R, { layer = 0, minH = 0, cut = 0.42, sheet = false } = {}) => {
    const n = R.c.length
    if (n < 4) return false
    let wmax = 0
    for (let i = 0; i < n; i++) wmax = Math.max(wmax, R.wl[i], R.wr[i])
    const half = clamp(Math.ceil(wmax / 0.09), 4, 24)
    const cols = 2 * half + 1
    const grid = []
    const field = []
    for (let i = 0; i < n; i++) {
      const row = []
      const fr = []
      for (let j = 0; j < cols; j++) {
        const u = (j - half) / half
        const w = u < 0 ? R.wl[i] : R.wr[i]
        const x = R.x0[i] + u * w
        const xr = clamp(x / Math.max(0.05, R.wRef[i]), -1.4, 1.4)
        const cup = (R.cup[i] * (1 - xr * xr) + R.curl[i] * (xr * xr * xr - xr)) * R.wRef[i]
        const roll = 0.08 * Math.pow(Math.max(0, (Math.abs(u) - 0.72) / 0.28), 2) * Math.min(1, w / 0.35)
        const p = [0, 1, 2].map((k) => R.c[i][k] + R.W[i][k] * x + R.Nn[i][k] * (R.off[i] + cup + roll))
        const h = p[1] - floorAt(p[0], p[2])
        let e = Math.min((1 - Math.abs(u)) * w, h - 0.02)
        // (Where a body of tissue is, a film is cut where it enters it: it grows out of the body.)
        // (Within the tissue's mature zone a film gives way to the plate entirely, smoothly, so no pieces remain.)
        // (Within the tissue's box: its strands give way as they mature (`cut`); a course's own sheet is there only
        // where it is developing or older (and inside the box), so strands draw together into a sheet, and the sheet
        // thickens into the plate.)
        if (tissueField && TI.mode !== 'bands') {
          if (sheet) e = Math.min(e, (R.age[i] - 0.22) * 3, tBoxIn(p) * 2 - 0.15)
          else if (inTissue(p)) e = Math.min(e, (cut - R.age[i]) * 3)
        }
        if (TI?.mode === 'optical') {
          if (sheet) e = Math.min(e, (R.age[i] - (TI.sheetFrom ?? 0.24)) * 3)
          else if (layer === 0) e = Math.min(e, (cut - R.age[i]) * 3)
        }
        if (tissueField) {
          const f = tissueField.F.sample(p[0], p[1], p[2])
          if (f > 0.05) {
            const g = tissueField.F.gradient(p[0], p[1], p[2])
            e = Math.min(e, (0.8 * tissueField.iso - f) / Math.max(0.5, Math.hypot(g[0], g[1], g[2])))
          }
        }
        if (e > 0 && h < minH) return reject(R.id, 'low')
        if (e > 0 && h < 1.25 && nearFoot(p[0], p[2]) < 0.75) return reject(R.id, 'foot')
        if (e > 0 && h < 0.45 && input.nearJoin(p[0], p[2]) < 0.35) return reject(R.id, 'join')
        row.push(p)
        fr.push(e / RIM)
      }
      grid.push(row)
      field.push(fr)
    }
    // Normals from the surface, before it is cut into meshes (so its shading is continuous).
    const nrm = (i, j) => {
      const a = grid[Math.min(n - 1, i + 1)][j]
      const b = grid[Math.max(0, i - 1)][j]
      const c = grid[i][Math.min(cols - 1, j + 1)]
      const d = grid[i][Math.max(0, j - 1)]
      const v = cross(sub(a, b), sub(c, d))
      return length(v) < 1e-9 ? R.Nn[i] : norm(v)
    }
    for (let a = 0; a < n - 1; a += CHUNK) {
      const b = Math.min(n - 1, a + CHUNK)
      const M = new Mesh()
      const vi = []
      for (let i = a; i <= b; i++) {
        const row = []
        for (let j = 0; j < cols; j++) {
          const u = (j - half) / half
          row.push(M.v(grid[i][j], nrm(i, j), { aAlong: R.s[i] + R.phase, aSide: R.x0[i] + u * (u < 0 ? R.wl[i] : R.wr[i]), aSway: field[i][j], aAge: R.age[i], aThick: layer, aAccum: R.matter[i], aPhase: R.phase, aHang: R.vt ? R.vt[i] : 0 }))
        }
        vi.push(row)
      }
      let tris = 0
      for (let i = a; i < b; i++)
        for (let j = 0; j + 1 < cols; j++) {
          if (Math.max(field[i][j], field[i + 1][j], field[i][j + 1], field[i + 1][j + 1]) < -0.05) continue
          const q = i - a
          M.t(vi[q][j], vi[q + 1][j], vi[q][j + 1])
          M.t(vi[q][j + 1], vi[q + 1][j], vi[q + 1][j + 1])
          tris++
        }
      if (tris) {
        filmList.push(M.out())
        stats.meshes++
        stats.vertices += M.count
      }
    }
    return true
  }

  // --- The courses: each its own trajectory ([x, height above the ground or water, z, half width, bank, maturity]):
  // given (P.courses), or from the Habitat's own history (input.history: lib/coreHistory.js).
  const fromHistory = P.fromHistory && input.history ? coursesFromRecord(input.history, { ground, waterY: input.waterY, feet, nearJoin: input.nearJoin, opts: P.fromHistory }) : null
  const specs = fromHistory ? fromHistory.courses : (P.courses ?? [])
  const courses = specs.map((spec) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4] ?? 0, q[5] ?? -1]),
      0.1,
    )
    const sp = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const s = lengths(sp)
    return { id: spec.id, sp, s, L: s[s.length - 1], hw: vals.map((v) => v[0]), bank0: vals.map((v) => v[1]), given: vals.map((v) => v[2]), phase: rnd() * 100, grounded: spec.pts[0][1] <= 0.01, landed: spec.pts[spec.pts.length - 1][1] <= 0.01 }
  })
  // (`historyMaturity`, docs/58: courses placed (an authored site), their maturity read from the pre-arrival record:
  // how much matter settled near each point and how long ago, and how many separate periods of colonies' histories
  // left it there. Read only; scale by `years`, a declared extrapolation.)
  const HM = P.historyMaturity && input.history ? P.historyMaturity : null
  if (HM) {
    const rec = input.history
    const span = Math.max(1, rec.span)
    const rad = HM.radius ?? 2.2
    const periodOf = new Map()
    {
      const by = new Map()
      for (const f of rec.films) {
        if (!by.has(f.colony)) by.set(f.colony, [])
        by.get(f.colony).push(f)
      }
      for (const [c, fs] of by) {
        fs.sort((a, b) => a.ts - b.ts)
        const col = rec.colonies.find((q) => q.index === c)
        const per = clamp(Math.floor((col?.age ?? 0) / 230) + 1, 1, 3)
        fs.forEach((f, k) => periodOf.set(f, `${c}.${Math.floor((k * per) / fs.length)}`))
      }
    }
    let top = 1e-9
    for (const C of courses) {
      C.hist = C.sp.map((p) => {
        let v = 0
        const seen = new Set()
        for (const f of rec.films) {
          const d = Math.min(Math.hypot(f.p[0] - p[0], f.p[2] - p[2]), Math.hypot(f.r[0] - p[0], f.r[1] - p[2]))
          if (d > rad) continue
          v += f.matter * (0.4 + 0.6 * clamp(-f.ts / span, 0, 1)) * (1 - d / rad) ** 2
          seen.add(periodOf.get(f))
        }
        return { v, periods: seen.size }
      })
      for (const h of C.hist) top = Math.max(top, h.v)
    }
    const k = Math.max(1, HM.years ?? 1)
    for (const C of courses) {
      const raw = C.hist.map((h) => clamp(0.2 + 0.85 * Math.pow(clamp((h.v * k) / top, 0, 1), 0.55), 0, 1))
      // (Smoothed along it over about ±2.5 m: accumulation spreads along a course, it does not stay in spots.)
      const win = Math.round((HM.smooth ?? 2.5) / 0.1)
      C.given = raw.map((_, i) => {
        let a = 0
        let n = 0
        for (let j = Math.max(0, i - win); j <= Math.min(raw.length - 1, i + win); j++) {
          a += raw[j]
          n++
        }
        return a / n
      })
    }
    stats.historyMaturity = { films: rec.films.length, span }
  }
  // How mature each is along it: given (from history), or the envelope; and where it meets another course.
  for (const C of courses) {
    C.meet = C.sp.map((p) => {
      let m = Infinity
      for (const D of courses) if (D !== C) for (let k = 0; k < D.sp.length; k += 3) m = Math.min(m, length(sub(p, D.sp[k])))
      return m
    })
    C.age = C.sp.map((p, i) => clamp((C.given[i] >= 0 ? C.given[i] : smoothstep(0.55, 1.0, envAt(p)) * 0.75) + (C.given[i] >= 0 ? 0.25 : 0.55) * (1 - smoothstep(0.8, 2.4, C.meet[i])), 0, 1))
  }

  // A course's rows: banked and turning as it goes; broader where mature; lobed edges; rounded free ends; sagging.
  // Where it is mature it thickens into a body (th): this film is its lower skin, body() lays the rest.
  const rowsOf = (C) => {
    const n = C.sp.length
    const bank = C.bank0.map((b, i) => b + 0.45 * fbm(n2, C.s[i] * 0.17 + C.phase, 3.3, 2))
    const { T, W, Nn } = framesOf(C.sp, bank)
    const R = { id: C.id, c: C.sp, T, W, Nn, bank, wl: [], wr: [], x0: [], off: [], wRef: [], cup: [], curl: [], th: [], s: C.s, age: C.age, matter: [], phase: C.phase }
    for (let i = 0; i < n; i++) {
      const w = C.hw[i] * (0.9 + 0.25 * C.age[i]) * (0.85 + 0.35 * fbm(n2, C.s[i] * 0.22 + C.phase + 55, 2.7, 2))
      const ends = (C.grounded ? 1 : tip(C.s[i], 1.3)) * (C.landed ? 1 : tip(C.L - C.s[i], 1.3))
      const th = (P.bodyThick ?? 0.8) * smoothstep(0.45, 0.95, C.age[i]) * (0.55 + 0.45 * (0.5 + 0.5 * fbm(n2, C.s[i] * 0.25 + C.phase + 70, 6.1, 2)))
      R.wl.push(w * ends * (1 + 0.16 * fbm(n2, C.s[i] * 0.42 + C.phase, 7.7, 2)))
      R.wr.push(w * ends * (1 + 0.16 * fbm(n2, C.s[i] * 0.42 + C.phase + 40, 7.7, 2)))
      R.x0.push(0)
      R.th.push(th * Math.min(1, ends * 1.5))
      R.off.push(-0.5 * R.th[i])
      R.wRef.push(w * ends)
      R.cup.push(-(0.22 + 0.16 * fbm(n2, C.s[i] * 0.2 + C.phase + 9, 1.9, 2)))
      R.curl.push(0.3 * fbm(n2, C.s[i] * 0.18 + C.phase + 90, 8.3, 2))
      R.matter.push(C.age[i] * (0.6 + 0.4 * fbm(n2, C.s[i] * 0.3 + C.phase + 21, 4.4, 2)))
    }
    return R
  }

  // Its strands: films braiding along it, each round its axis at its own phase (all turning one way, slowly), far
  // apart where it is young (independent clear spans, sky between them), drawn together where it is mature (into its
  // body, where they fuse); each starts and ends at its own place, its free ends rounded.
  const indexAt = (C, t) => {
    let lo = 0
    let hi = C.s.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (C.s[mid] < t) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  const strands = (C, R, collect = null) => {
    let maxAge = 0
    for (const a of C.age) maxAge = Math.max(maxAge, a)
    const K = clamp(Math.round(1.5 + 1.4 * maxAge + (C.L > 14 ? 0.5 : 0)), 2, 3)
    const rate = (rnd() < 0.5 ? -1 : 1) * (0.12 + 0.14 * rnd())
    for (let k = 0; k < K; k++) {
      const ph0 = (k / K) * Math.PI * 2 + (rnd() - 0.5) * 0.8
      let a = 0
      let b = C.L
      // (Where it lands, one strand comes down, broad; the others start and end higher, at their own places.)
      if (k > 0) a = (C.grounded ? 2.5 : 0) + rnd() * 0.25 * C.L
      if (k > 0) b = C.L - (C.landed ? 2.5 : 0) - rnd() * 0.25 * C.L
      const ia = indexAt(C, a)
      const ib = indexAt(C, b)
      if (ib - ia < 20) continue
      const ph = C.phase + 200 + 17 * k
      const spine = []
      const bank = []
      for (let q = ia; q <= ib; q++) {
        const r = R.wRef[q] * (0.9 * (1 - 0.85 * smoothstep(0.3, 0.8, C.age[q])) + 0.06) * (0.75 + 0.5 * (0.5 + 0.5 * fbm(n2, C.s[q] * 0.2 + ph, 4.4, 2)))
        const f = ph0 + rate * C.s[q] + 0.5 * fbm(n2, C.s[q] * 0.12 + ph + 9, 1.7, 2)
        // (With tissue: where mature, the strands lie side by side, overlapping a little, so their bands fuse into one
        // broad plate, a little staggered in height; where the braid parts them, openings framed by their edges.)
        const mt = collect && TI?.mode === 'bands' ? smoothstep(0.42, 0.8, C.age[q]) : 0
        const side = (k - (K - 1) / 2) * (TI?.spacing ?? 0.45) * C.hw[q] + 0.15 * r * Math.cos(f)
        // (Side by side on its course's own section, so the plate they make bows as the course does.)
        const xr = clamp(side / Math.max(0.1, R.wRef[q]), -1.2, 1.2)
        const onSection = (R.cup[q] * (1 - xr * xr) + R.curl[q] * (xr * xr * xr - xr)) * R.wRef[q] + (k - (K - 1) / 2) * 0.03
        spine.push(addS(addS(C.sp[q], R.W[q], mix(r * Math.cos(f), side, mt)), R.Nn[q], mix(0.32 * r * Math.sin(f), onSection, mt)))
        bank.push(R.bank[q] + 0.3 * Math.sin(f) + 0.2 * fbm(n2, C.s[q] * 0.3 + ph + 3, 6.6, 2))
      }
      const { T, W, Nn } = framesOf(spine, bank)
      const s2 = lengths(spine)
      const L2 = s2[s2.length - 1]
      const S = { id: `${C.id}.strand${k}`, c: spine, T, W, Nn, wl: [], wr: [], x0: [], off: [], wRef: [], cup: [], curl: [], s: s2.map((v) => v + C.s[ia]), age: [], matter: [], phase: ph }
      const freeA = ia > 0 || !C.grounded
      const freeB = ib < C.s.length - 1 || !C.landed
      for (let q = ia; q <= ib; q++) {
        const u = s2[q - ia]
        const foot = (!freeA ? 1 - smoothstep(0.5, 3.0, C.s[q]) : 0) + (!freeB ? 1 - smoothstep(0.5, 3.0, C.L - C.s[q]) : 0)
        const w = C.hw[q] * mix(0.34 + 0.16 * (0.5 + 0.5 * fbm(n2, C.s[q] * 0.35 + ph + 40, 2.2, 2)), 1, foot) * (0.85 + 0.4 * C.age[q]) * (freeA ? tip(u, 1.0) : 1) * (freeB ? tip(L2 - u, 1.0) : 1)
        S.wl.push(w * (1 + 0.14 * fbm(n2, C.s[q] * 0.5 + ph + 60, 7.1, 2)))
        S.wr.push(w * (1 + 0.14 * fbm(n2, C.s[q] * 0.5 + ph + 80, 7.1, 2)))
        S.x0.push(0)
        S.off.push(0)
        S.wRef.push(Math.max(0.05, w))
        S.cup.push(-(0.2 + 0.18 * fbm(n2, C.s[q] * 0.25 + ph + 100, 2.9, 2)))
        S.curl.push(0.3 * fbm(n2, C.s[q] * 0.2 + ph + 120, 5.3, 2))
        S.age.push(C.age[q])
        S.matter.push(R.matter[q])
      }
      S.k = k
      S.K = K
      if (collect) collect.push(S)
      else if (film(S)) stats.strands++
    }
  }

  // A layer of a course's body, from row ia to ib: at fraction f of its thickness (0 its lower skin, 1 its upper),
  // `ratio` of its width about `shift` (across), turned by `tilt`, its ends rounded over `tipLen`, its edges lobed.
  const layerRows = (C, R, ia, ib, o) => {
    const S = { id: o.id, c: [], T: [], W: [], Nn: [], wl: [], wr: [], x0: [], off: [], wRef: [], cup: [], curl: [], s: [], age: [], matter: [], phase: o.phase }
    const sa = C.s[ia]
    const sb = C.s[ib]
    for (let q = ia; q <= ib; q++) {
      const t = (C.s[q] - sa) / (sb - sa)
      const W2 = o.tilt ? norm(rot(R.W[q], R.T[q], o.tilt * Math.sin(Math.PI * t))) : R.W[q]
      const N2 = norm(cross(W2, R.T[q]))
      const w = R.wRef[q]
      const ww = o.ratio * w * tip(C.s[q] - sa, o.tipLen) * tip(sb - C.s[q], o.tipLen) * (o.mature ? smoothstep(0.45, 0.72, C.age[q]) : 1)
      S.c.push(R.c[q])
      S.T.push(R.T[q])
      S.W.push(W2)
      S.Nn.push(dot(N2, R.Nn[q]) < 0 ? scale(N2, -1) : N2)
      S.wl.push(ww * (1 + o.lobe * fbm(n2, C.s[q] * 0.7 + o.phase, 1.3, 2)))
      S.wr.push(ww * (1 + o.lobe * fbm(n2, C.s[q] * 0.7 + o.phase + 30, 1.3, 2)))
      S.x0.push(o.shift * w)
      S.off.push((o.f - 0.5) * R.th[q])
      S.wRef.push(w)
      S.cup.push(R.cup[q])
      S.curl.push(R.curl[q])
      S.s.push(C.s[q])
      S.age.push(Math.min(1, C.age[q] + 0.08))
      S.matter.push(Math.min(1, R.matter[q] * 1.15))
    }
    return S
  }

  // Its body, where it is mature: an upper skin over the lower one, the two apart by its thickness and joining at its
  // ends; between them, partial layers conformal to them (smaller, lobed, at their own depths and places): its
  // lamination, as many as it is mature.
  const body = (C, R) => {
    const n = C.sp.length
    let i = 0
    while (i < n) {
      if (C.age[i] < 0.45) {
        i++
        continue
      }
      let j = i
      while (j < n && C.age[j] >= 0.45) j++
      const ia = i
      const ib = j - 1
      const len = C.s[ib] - C.s[ia]
      if (len >= 2) {
        let avg = 0
        for (let q = ia; q <= ib; q++) avg += C.age[q] / (ib - ia + 1)
        const many = Math.round(len * (0.15 + 1.0 * avg * avg) * (P.layerRate ?? 1))
        for (let k = 0; k < many; k++) {
          const Lp = 0.8 + 2.4 * rnd()
          const a0 = C.s[ia] + rnd() * Math.max(0.01, len - Lp)
          const qa = ia + Math.round((a0 - C.s[ia]) / 0.1)
          const qb = Math.min(ib, qa + Math.round(Lp / 0.1))
          if (qb - qa < 8 || R.th[Math.round((qa + qb) / 2)] < 0.12 || inTissue(C.sp[Math.round((qa + qb) / 2)])) continue
          const o = { id: `${C.id}.layer${k}`, f: 0.15 + 0.7 * rnd(), ratio: 0.18 + 0.3 * rnd(), shift: (rnd() - 0.5) * 0.9, tilt: (rnd() - 0.5) * 0.3, tipLen: 0.45, lobe: 0.3, phase: C.phase + 31 + k * 7 }
          if (film(layerRows(C, R, qa, qb, o), { layer: 3 })) stats.layers++
        }
      }
      i = j
    }
  }

  // Branches: smaller films growing off a course where it is mature, each at its own angle, curving away and
  // twisting; their roots fused into it (narrow, inside its surface), their free ends rounded. Below it and above it
  // alternately, so they overlap and interlock rather than stack.
  const branches = (C, R) => {
    const n = C.sp.length
    let budget = 0
    for (let i = 0; i < n; i++) budget += C.age[i] > 0.4 ? C.age[i] * 0.1 : 0
    const many = Math.round(budget * (P.branchRate ?? 0.35))
    let last = -9
    let made = 0
    let side = rnd() < 0.5 ? 1 : -1
    for (let tries = 0; tries < many * 8 && made < many; tries++) {
      const i0 = 5 + Math.floor(rnd() * (n - 10))
      if (C.age[i0] < 0.4 || Math.abs(C.s[i0] - last) < 0.9 || inTissue(C.sp[i0])) continue
      side = -side
      const u0 = (rnd() - 0.5) * 1.1
      const w0 = u0 < 0 ? R.wl[i0] : R.wr[i0]
      const root = addS(addS(R.c[i0], R.W[i0], u0 * w0), R.Nn[i0], R.cup[i0] * (1 - u0 * u0) * w0 + (side > 0 ? 0.5 : -0.5) * R.th[i0] - 0.03 * side)
      const alpha = (rnd() < 0.5 ? -1 : 1) * (0.2 + 0.4 * rnd())
      const beta = side * (0.1 + 0.22 * rnd()) * (side < 0 ? 1.2 : 0.8)
      let dir = norm(rot(R.T[i0], R.Nn[i0], alpha))
      dir = norm(add(scale(dir, Math.cos(beta)), scale(R.Nn[i0], Math.sin(beta))))
      if (rnd() < 0.3) dir = scale(dir, -1)
      const L = (1.6 + 2.6 * rnd()) * (0.6 + 0.5 * C.age[i0])
      const kap = (rnd() - 0.5) * 0.6
      const pit = (rnd() - 0.5) * 0.3
      const sp = [root]
      let d = dir
      for (let t = 0.1; t <= L; t += 0.1) {
        d = norm(rot(d, UP, kap * 0.1))
        const hz = cross(d, UP)
        if (length(hz) > 0.1) d = norm(rot(d, norm(hz), pit * 0.1))
        sp.push(addS(sp[sp.length - 1], d, 0.1))
      }
      const s = lengths(sp)
      const tilt = C.bank0[i0] * 0.6 + side * 0.25 + (alpha > 0 ? 0.2 : -0.2)
      const ph = C.phase + 50 + made * 11
      const bank = s.map((v) => tilt + 0.35 * fbm(n2, v * 0.4 + ph, 2.2, 2))
      const { T, W, Nn } = framesOf(sp, bank)
      const wMax = (0.28 + 0.42 * rnd()) * (0.65 + 0.6 * C.age[i0])
      const sag = (0.08 + 0.1 * rnd()) * (side < 0 ? -1 : 0.6)
      const B = { id: `${C.id}.br${made}`, c: sp, T, W, Nn, wl: [], wr: [], x0: [], off: [], wRef: [], cup: [], curl: [], s, age: [], matter: [], phase: ph }
      for (let q = 0; q < sp.length; q++) {
        const t = s[q] / L
        const w = wMax * (0.45 + 0.55 * Math.sin((Math.PI / 2) * Math.min(1, t / 0.45))) * tip(s[q], 0.35) * tip(L - s[q], 0.8)
        B.wl.push(w * (1 + 0.2 * fbm(n2, s[q] * 0.8 + ph, 5.5, 2)))
        B.wr.push(w * (1 + 0.2 * fbm(n2, s[q] * 0.8 + ph + 30, 5.5, 2)))
        B.x0.push(0)
        B.off.push(0)
        B.wRef.push(Math.max(0.05, w))
        B.cup.push(sag)
        B.curl.push(0.25 * fbm(n2, s[q] * 0.5 + ph + 70, 3.1, 2))
        B.age.push(clamp(C.age[i0] * (1 - 0.35 * t), 0, 1))
        B.matter.push(R.matter[i0] * (1 - 0.5 * t))
      }
      if (film(B, { layer: 2, minH: 1.7 })) {
        stats.branches++
        made++
        last = C.s[i0]
      }
    }
  }

  // Where a course lands: small deposits, as foam, mostly ahead of where it comes down. (Off with `deposits: false`:
  // the ground's own residue, which A02 draws, is what it lands in; nothing is added there.)
  const deposit = (p, dir, many, size = 1) => {
    if (P.deposits === false) return
    for (let k = 0; k < many; k++) {
      const a = rnd() * Math.PI * 2
      const r = 0.15 + 0.8 * Math.sqrt(rnd())
      const x = p[0] + Math.cos(a) * r + dir[0] * 0.35
      const z = p[2] + Math.sin(a) * r + dir[2] * 0.35
      const g = ground(x, z)
      if (g < input.waterY + 0.01) continue
      const rb = (0.04 + 0.12 * rnd() * rnd()) * size * (1.2 - 0.5 * (r / 0.95))
      if (nearFoot(x, z) < 0.8 + rb || input.nearJoin(x, z) < 0.35 + rb) continue
      dome(bands, [x, g - 0.015, z], rb, rb * (0.35 + 0.3 * rnd()), { aAlong: rnd() * 50, aAge: 0.06, aAccum: 0.35 })
      stats.domes++
    }
  }
  const flat = (a, b) => norm([b[0] - a[0], 0, b[2] - a[2]])

  // --- C01 tissue (docs/58-core-tissue.md, `P.tissue`): within its box, where a course is mature, its body is a
  // volume: flattened kernels along its spine (thicker the more mature), so that where courses overlap they make one
  // shared, thicker body, and a bridge where two pass close. Its strands, branches and layers there are cut where they
  // enter it (they grow out of it); its layers within are replaced by it.
  const Rs = courses.map((C) => rowsOf(C))
  let tissue = null
  let tissueField = null
  const TI = P.tissue ? { ...P.tissue } : null
  if (TI && TI.box === 'auto') {
    // (Its box: round wherever a course is mature, a metre beyond.)
    let b = [Infinity, Infinity, -Infinity, -Infinity]
    for (const C of courses)
      for (let i = 0; i < C.sp.length; i++)
        if (C.age[i] >= (TI.ageFrom ?? 0.45) - 0.05) b = [Math.min(b[0], C.sp[i][0]), Math.min(b[1], C.sp[i][2]), Math.max(b[2], C.sp[i][0]), Math.max(b[3], C.sp[i][2])]
    TI.box = Number.isFinite(b[0]) ? [b[0] - 1.6, b[1] - 1.6, b[2] + 1.6, b[3] + 1.6] : [0, 0, 0.1, 0.1]
  }
  const tEdge = (p) => 0.5 * fbm(n2, p[0] * 0.6 + 17, p[2] * 0.6 - 9, 2)
  const inTissue = (p) => !!TI && p[0] > TI.box[0] + tEdge(p) && p[0] < TI.box[2] - tEdge(p) && p[2] > TI.box[1] + tEdge(p) && p[2] < TI.box[3] - tEdge(p)
  const tBoxIn = (p) => (TI ? Math.min(p[0] - TI.box[0], TI.box[2] - p[0], p[2] - TI.box[1], TI.box[3] - p[2]) - tEdge(p) : -1)
  // (With tissue, every course's strands are laid out first, so the body is built from them before any film is cut.)
  const laid = []
  if (TI) {
    for (let ci = 0; ci < courses.length; ci++) {
      const from = laid.length
      strands(courses[ci], Rs[ci], laid)
      for (let q = from; q < laid.length; q++) laid[q].course = ci
    }
    const [bx0, bz0, bx1, bz1] = TI.box
    const fadeAt = (p) => Math.min(...[p[0] - bx0, bx1 - p[0], p[2] - bz0, bz1 - p[2]].map((d) => smoothstep(0, 1.8, d + tEdge(p))))
    const src = []
    let ylo = Infinity
    let yhi = -Infinity
    // Plate (the default): each course, where it is mature, is one broad plate along its own section (flat across, its
    // edge rounded and a little thickened), thicker the more mature; its strands are within it and leave it at its
    // ends. Bands: each strand's own band (an earlier study).
    if (TI.mode !== 'bands')
      courses.forEach((C, ci) => {
        const R = Rs[ci]
        let mMax = 0
        for (let i = 0; i < C.sp.length; i++) if (inTissue(C.sp[i])) mMax = Math.max(mMax, smoothstep(TI.ageFrom ?? 0.45, 0.95, C.age[i]))
        // Growth layers: the oldest narrow and only where it is most mature, each younger one wider and reaching
        // further, a little apart along its normal, each edge undulating its own way; where they overlap the plate is
        // thicker and denser, and where each ends, a growth ring.
        let periods = 0
        if (C.hist) for (let i = 0; i < C.sp.length; i++) if (inTissue(C.sp[i])) periods = Math.max(periods, C.hist[i].periods)
        // (Its growth layers: as many as separate periods of history left matter here, when that is known.)
        const L = Math.max(1, C.hist ? Math.min(TI.layers ?? 5, Math.max(1, periods)) : Math.round((TI.layers ?? 5) * mMax))
        for (let l = 0; l < L; l++) {
          const young = (l + 1) / L
          const from = 0.95 - 0.55 * young
          const lp = C.phase + 300 + 37 * l
          for (let i = 0; i < C.sp.length; i++) {
            const p = C.sp[i]
            const fade = fadeAt(p)
            const m = smoothstep(TI.ageFrom ?? 0.45, 0.95, C.age[i])
            const w = Math.min(1, fade * 1.3) * smoothstep(from - 0.12, from + 0.08, m)
            if (w < 0.02) continue
            const rn = TI.tLayer ?? 0.05
            const rw = R.wRef[i] * (0.42 + 0.62 * young) * (1 + 0.14 * fbm(n2, C.s[i] * 0.45 + lp, 2.3, 2))
            const shift = R.wRef[i] * 0.08 * fbm(n2, C.s[i] * 0.3 + lp + 9, 5.1, 2)
            const off = R.cup[i] * R.wRef[i] * 0.9 + (l - (L - 1) / 2) * (TI.layerGap ?? 0.028)
            const centre = addS(addS(p, R.Nn[i], off), R.W[i], shift)
            src.push({ c: centre, T: R.T[i], W: R.W[i], N: R.Nn[i], ra: 0.3, rw, rn, camber: R.cup[i] * 0.9, w, flat: 3 })
            ylo = Math.min(ylo, p[1] - rw - rn - 0.3)
            yhi = Math.max(yhi, p[1] + rw + rn + 0.3)
          }
        }
        stats.layersIn = (stats.layersIn ?? 0) + L
      })
    // Each strand, where it is mature, thickens into a band: flattened kernels along it, thicker the more mature.
    for (const S of TI.mode === 'bands' ? laid : []) {
      for (let q = 0; q < S.c.length; q++) {
        const p = S.c[q]
        const fade = fadeAt(p)
        const m = smoothstep(TI.ageFrom ?? 0.45, 0.95, S.age[q])
        if (fade <= 0 || m <= 0) continue
        const rn = (TI.tMin ?? 0.05) + (TI.tMax ?? 0.1) * m * (0.65 + 0.35 * (0.5 + 0.5 * fbm(n2, S.s[q] * 0.35 + S.phase + 140, 3.9, 2)))
        const rw = 0.5 * (S.wl[q] + S.wr[q]) * (0.95 + 0.15 * m)
        // (Its weight fades with its maturity and the box's edge, so a band's end recedes smoothly, rounded.)
        const w = Math.min(1, fade * 1.3) * smoothstep(0, 0.5, m)
        if (w < 0.02 || rw < 0.1) continue
        src.push({ c: p, T: S.T[q], W: S.W[q], N: S.Nn[q], ra: 0.3, rw, rn, camber: S.cup[q] * 0.9 * (1 - m), w })
        ylo = Math.min(ylo, p[1] - rw - rn)
        yhi = Math.max(yhi, p[1] + rw + rn)
        // The plate's rim: a rounded bead along the outer edge of its outermost strands.
        if (S.k === 0 || S.k === S.K - 1) {
          const sgn = S.k === 0 ? -1 : 1
          const e = addS(p, S.W[q], sgn * (sgn < 0 ? S.wl[q] : S.wr[q]) * 0.8)
          src.push({ c: e, T: S.T[q], W: S.W[q], N: S.Nn[q], ra: 0.3, rw: 0.07, rn: 0.045 + 0.025 * m, camber: 0, w: w * 0.9 })
        }
      }
    }
    // A few openings where it is most mature, between its strands, framed by the plate (none small).
    const holes = []
    if (TI.mode !== 'bands')
      courses.forEach((C, ci) => {
        for (let i = 0; i < C.sp.length; i += 8) {
          if (C.age[i] < 0.8 || !inTissue(C.sp[i]) || holes.some((h) => length(sub(h, C.sp[i])) < 2.4)) continue
          if (rnd() < 0.5) continue
          holes.push(addS(C.sp[i], Rs[ci].W[i], (rnd() - 0.5) * Rs[ci].wRef[i] * 0.9))
        }
      })
    for (const S of TI.mode === 'bands' ? laid : []) {
      if (S.k !== 0) continue
      for (let q = 0; q < S.c.length; q += 6) {
        if (S.age[q] < 0.82 || !inTissue(S.c[q]) || holes.some((h) => length(sub(h, S.c[q])) < 2.6)) continue
        if (rnd() < 0.55) continue
        holes.push(addS(S.c[q], S.W[q], (S.wr[q] + 0.1) * 0.9))
      }
    }
    // Where two strands of different courses pass close and both are mature, a bridge joins them (they fuse there).
    for (let a = 0; a < laid.length; a++)
      for (let b = a + 1; b < laid.length; b++) {
        const A = laid[a]
        const B = laid[b]
        if (A.course === B.course) continue
        let best = null
        for (let i = 0; i < A.c.length; i += 2)
          for (let j = 0; j < B.c.length; j += 2) {
            if (A.age[i] < 0.55 || B.age[j] < 0.55 || !inTissue(A.c[i])) continue
            const d = length(sub(A.c[i], B.c[j]))
            if (d < (best?.d ?? 1.0)) best = { i, j, d }
          }
        if (!best) continue
        const pa = A.c[best.i]
        const pb = B.c[best.j]
        const Nb = norm(sub(pb, pa))
        const tb = B.T[best.j]
        const Ta = norm(add(A.T[best.i], scale(tb, dot(A.T[best.i], tb) < 0 ? -1 : 1)))
        const Wb = norm(cross(Ta, Nb))
        // (A web, not a lump: broad across the gap, thin through it.)
        const Tw = norm(cross(Nb, Wb))
        src.push({ c: scale(add(pa, pb), 0.5), T: Nb, W: Wb, N: Tw, ra: best.d / 2 + 0.18, rw: 0.65, rn: 0.1, camber: 0, w: 1 })
        stats.bridges = (stats.bridges ?? 0) + 1
      }
    if (src.length && TI.mode !== 'optical') {
      // Each cluster of touching sources its own small field (a formation over the island is several).
      const iso = TI.iso ?? 0.45
      const groups = clusterSources(src)
      const fields = []
      const parts = []
      let voxels = 0
      let verts = 0
      let tris = 0
      for (const g of groups) {
        const F = new Field(g.box, TI.cell ?? 0.05)
        const inBox = (q) => q.c[0] + 1.6 > g.box[0] && q.c[0] - 1.6 < g.box[3] && q.c[1] + 1.6 > g.box[1] && q.c[1] - 1.6 < g.box[4] && q.c[2] + 1.6 > g.box[2] && q.c[2] - 1.6 < g.box[5]
        for (const q of src) if (inBox(q)) F.splat(q.c, q.T, q.W, q.N, q.ra, q.rw, q.rn, q.camber, q.w, q.flat ?? 1)
        for (const h of holes) if (h[0] > g.box[0] && h[0] < g.box[3] && h[2] > g.box[2] && h[2] < g.box[5]) F.sphere(h, 0.45 + 0.25 * rnd(), -3)
        F.blur(TI.blur ?? 1)
        const mesh = dropSmall(surfaceNets(F, iso), 400)
        if (!mesh.index.length) continue
        fields.push(F)
        parts.push({ chunks: chunks(mesh, 2.4, { aAge: new Float32Array(mesh.position.length / 3).fill(1) }), tex: fieldTexture(F), fmax: F.max() })
        voxels += F.data.length
        verts += mesh.position.length / 3
        tris += mesh.index.length / 3
      }
      stats.openings = holes.length
      if (fields.length) {
        const sampleAll = (x, y, z) => fields.reduce((m, F) => Math.max(m, F.sample(x, y, z)), 0)
        tissueField = {
          iso,
          F: {
            sample: sampleAll,
            gradient: (x, y, z) => {
              const e = 0.03
              return [(sampleAll(x + e, y, z) - sampleAll(x - e, y, z)) / (2 * e), (sampleAll(x, y + e, z) - sampleAll(x, y - e, z)) / (2 * e), (sampleAll(x, y, z + e) - sampleAll(x, y, z - e)) / (2 * e)]
            },
          },
        }
        tissue = { parts, iso, strata: TI.strata ?? 3.2, density: TI.density ?? 1 }
        stats.tissue = { sources: src.length, clusters: parts.length, vertices: verts, triangles: tris, voxels }
      }
    }
    for (const S of laid) if (film(S, { cut: TI.strandCut ?? 0.3 })) stats.strands++
    // Each course's own sheet, where it is developing (the strands drawn together), thickening into the plate (or,
    // optical: its thickness held in its optics, vt, metres, grown with its maturity).
    if (TI.mode !== 'bands')
      courses.forEach((C, ci) => {
        const R = Rs[ci]
        const vt = TI.mode === 'optical' ? C.age.map((a, i) => (TI.tv0 ?? 0.015) + (TI.tv1 ?? 0.16) * smoothstep(0.3, 0.95, a) * (0.75 + 0.25 * (0.5 + 0.5 * fbm(n2, C.s[i] * 0.4 + C.phase + 160, 2.9, 2)))) : null
        if (film({ ...R, off: R.off.map(() => 0), id: `${C.id}.sheet`, vt }, { sheet: true })) stats.sheets = (stats.sheets ?? 0) + 1
      })
  }

  for (let ci = 0; ci < courses.length; ci++) {
    const C = courses[ci]
    const R = Rs[ci]
    stats.courses++
    if (!TI) strands(C, R)
    body(C, R)
    branches(C, R)
    const n = C.sp.length
    if (C.grounded) deposit(C.sp[0], flat(C.sp[1], C.sp[0]), 16)
    if (C.landed) deposit(C.sp[n - 1], flat(C.sp[n - 2], C.sp[n - 1]), 16)
  }

  // --- Younger, single films elsewhere, rising at the actual residue round other colonies (as c01acc's younger
  // accretions), their size and maturity from how much lies there.
  const matterRound = (cols) => {
    let sum = 0
    for (const c of cols)
      for (let x = c.x - c.radius - 2; x <= c.x + c.radius + 2; x += 0.2)
        for (let z = c.z - c.radius - 2; z <= c.z + c.radius + 2; z += 0.2) if (Math.hypot(x - c.x, z - c.z) < c.radius + 2) sum += input.residue(x, z)
    return sum
  }
  const centralMatter = Math.max(1e-9, matterRound(input.colonies.filter((c) => (P.centralColonies ?? [4, 5, 7]).includes(c.index))))
  const young = []
  for (const Rg of fromHistory ? [] : (P.regions ?? [])) {
    const cols = input.colonies.filter((c) => Rg.colonies.includes(c.index))
    if (!cols.length) continue
    const m = clamp(0.15 + 0.35 * (matterRound(cols) / centralMatter), 0.15, 0.5)
    const cands = []
    for (const c of cols)
      for (let k = 0; k < 220; k++) {
        const ang = (k / 220) * Math.PI * 2 * 7.3
        const rr = c.radius * 0.9 + 2.2 * ((k * 0.618) % 1)
        const x = c.x + Math.cos(ang) * rr
        const z = c.z + Math.sin(ang) * rr
        if (ground(x, z) < input.waterY + 0.04 || nearFoot(x, z) < 1.6 || input.nearJoin(x, z) < 0.9) continue
        if (Rg.avoid && Math.hypot(x - Rg.avoid[0], z - Rg.avoid[1]) < Rg.avoid[2]) continue
        let v = 0
        for (let q = 0; q < 7; q++) v += input.residue(x + 0.35 * Math.cos(q * 0.9), z + 0.35 * Math.sin(q * 0.9))
        const toward = Rg.toward ? norm([Rg.toward[0] - c.x, 0, Rg.toward[1] - c.z]) : [1, 0, 0]
        const side = Math.max(0, (toward[0] * (x - c.x) + toward[2] * (z - c.z)) / Math.max(0.1, Math.hypot(x - c.x, z - c.z)))
        cands.push({ x, z, score: v * (0.55 + 0.45 * side) })
      }
    cands.sort((a, b) => b.score - a.score)
    for (const cand of cands) {
      const d = Rg.toward ? norm([Rg.toward[0] - cand.x, 0, Rg.toward[1] - cand.z]) : [1, 0, 0]
      const side = [-d[2], 0, d[0]]
      const reach = 2.6 + 3 * m
      const H = 1.3 + 1.8 * m
      const bend = (rnd() - 0.5) * 1.2
      const at = (f) => [cand.x + d[0] * reach * f + side[0] * bend * f * f, cand.z + d[2] * reach * f + side[2] * bend * f * f]
      const ok = [0, 0.2, 0.4, 0.6].every((f) => {
        const [x, z] = at(f)
        return nearFoot(x, z) > 1.3 && input.nearJoin(x, z) > 0.6
      })
      if (!ok) continue
      const w = 0.3 + 0.5 * m
      const spec = [0, 0.22, 0.5, 0.78, 1].map((f, q) => {
        const [x, z] = at(f)
        return [x, [0, 0.45, 1.05, 1.5, 1.7][q] * H * 0.6, z, [0.16, 0.6, 1, 0.8, 0.35][q] * w, 0.35 + 0.3 * f]
      })
      const { pts, vals } = curveWith(
        spec.map((q) => [q[0], q[1], q[2]]),
        spec.map((q) => [q[3], q[4]]),
        0.1,
      )
      const sp = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
      const s = lengths(sp)
      const L = s[s.length - 1]
      const C = { id: `young.${Rg.name}`, sp, s, L, hw: vals.map((v) => v[0]), bank0: vals.map((v) => v[1]), phase: rnd() * 100, grounded: true, landed: false, age: s.map((v) => m * (0.5 + 0.5 * (1 - v / L))) }
      if (!film(rowsOf(C))) continue
      deposit(sp[0], scale(d, -1), Math.round(6 + 10 * m), 0.8)
      young.push({ region: Rg.name, maturity: +m.toFixed(2), root: [+cand.x.toFixed(2), +cand.z.toFixed(2)] })
      stats.young++
      break
    }
  }

  // What the visitor meets: every fourth film vertex below 2.4 m that is drawn.
  const met = []
  for (const fam of filmList) {
    const p = fam.position
    const e = fam.attributes.aSway
    for (let i = 0, k = 0; i < p.length; i += 12, k += 4) if (e[k] > 0 && p[i + 1] - ground(p[i], p[i + 2]) < 2.4) met.push(p[i], p[i + 1], p[i + 2])
  }
  const empty = new Mesh().out()
  return { kind: 'woven', speculative: true, filmList, tissue, optical: TI?.mode === 'optical', bands: bands.out(), films: empty, fine: empty, met: Float32Array.from(met), inputs: { courses: courses.map((C) => ({ id: C.id, length: +C.L.toFixed(1), maturity: +Math.max(...C.age).toFixed(2) })), young, streams: fromHistory?.streams.map((S) => ({ id: S.id, kind: S.kind, colony: S.colony ?? null, colonies: S.colonies ?? null, films: S.films ?? 0, matter: +(S.matter ?? S.carried ?? 0).toFixed(3), age: Math.round(S.age ?? 0), coherence: S.coherence ? +S.coherence.toFixed(2) : null })) ?? null }, stats }
}
