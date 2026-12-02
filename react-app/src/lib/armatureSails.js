import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, curveWith, transport } from './armature'

/**
 * C01 webs (docs/59-core-webs.md): c01acc's accumulation, its units remade in the morphology of the approved
 * references. SPECULATIVE; nothing in the simulation makes or reads it.
 *
 * c01acc's fullness came from its laminae: many translucent units distributed through its volumes, at every depth,
 * so the eye sees into the accumulation (its membranes alone are parallel strips; its pendants rain). Its weakness
 * was the unit: one small fan, repeated. Here the volumes (c01acc's spatial distribution, authored) are filled again,
 * at every depth, but each unit is a web: a membrane spanning between two curved edges that come from different
 * directions and heights, so it twists (a saddle) and bows between them, its two free ends drawn in (concave), every
 * edge a lip. Where webs sit near one another their ends and edges frame openings, as in the references.
 *   - primary: a few long webs following each volume's own gesture (the large curved forms);
 *   - intermediate: most of it, 1-4 m, at every depth of a volume, their directions and tilts varied about its flow,
 *     as many as it is dense (overlapping, nesting);
 *   - fine: small webs only where it is most mature, gathered at the intermediate webs' ends (its finer accumulation).
 * Material: the residents' film optics, its optical thickness grown with maturity (armatureMaterial `WOVEN`,
 * `RESIDENT_OPTICS`, `THICK_OPTICS`). Out: `filmList` (one mesh per web), `optical: true`, stats.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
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
const rot = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}
const RIM = 0.3

export function buildSails(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 5)
  const n2 = makeSimplex2((P.seed ?? 5) + 21)
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const filmList = []
  const stats = { primary: 0, intermediate: 0, fine: 0, rejected: 0, vertices: 0 }
  const placed = []

  // --- c01acc's volumes (authored distribution): an axis above the ground, a frame, size and density along it.
  const volumes = (P.volumes ?? []).map((spec) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4], q[5] ?? 1]),
      0.1,
    )
    const ax = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const { T, N, B } = transport(ax)
    const U = B.map((b) => (b[1] < 0 ? scale(b, -1) : b))
    const s = [0]
    for (let i = 1; i < ax.length; i++) s.push(s[i - 1] + length(sub(ax[i], ax[i - 1])))
    let mass = 0
    for (const v of vals) mass += v[0] * v[1] * v[2] * 0.1
    return { id: spec.id, ax, T, A: N, U, s, L: s[s.length - 1], rH: vals.map((v) => v[0]), rV: vals.map((v) => v[1]), dens: vals.map((v) => v[2]), mass, spec }
  })

  /**
   * A web between two curved edges V1(t), V2(t) (t 0..1): rows along them, columns from one to the other, the membrane
   * bowing between them (sag along its normal), its two free ends drawn in by `concave` (the end recedes most midway
   * between the edges). Its outline field: distance to its edges (each a lip) and its ends, and the ground.
   */
  const web = (V1, V2, o) => {
    const rows = clamp(Math.round(o.length / 0.09), 10, 90)
    const cols = clamp(Math.round(o.span / 0.08), 6, 40)
    const grid = []
    const field = []
    let low = false
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const a = V1(t)
      const b = V2(t)
      const across = sub(b, a)
      const span = length(across)
      const tg = norm(sub(V1(Math.min(1, t + 0.01)), V1(Math.max(0, t - 0.01))))
      let nn = norm(cross(tg, across))
      if (dot(nn, o.up) < 0) nn = scale(nn, -1)
      const row = []
      const fr = []
      for (let j = 0; j <= cols; j++) {
        const u = j / cols
        const bow = 4 * u * (1 - u)
        const p = addS(addS(a, across, u), nn, o.sag * span * bow)
        const h = p[1] - floorAt(p[0], p[2])
        const end = o.concave * Math.sin(Math.PI * u) * (1 + 0.25 * fbm(n2, u * 3 + o.seed, t * 2, 2))
        const eEnd = Math.min(t - end * 0.5, 1 - end * 0.5 - t) * o.length
        const eSide = Math.min(u, 1 - u) * span
        // (Its corners rounded: a smooth minimum, so no web ends in a point.)
        const k = 0.18 * Math.min(o.length, o.span)
        const e = Math.min(-k * Math.log(Math.exp(-eEnd / k) + Math.exp(-eSide / k)), h - 0.02)
        if (e > 0 && ((h < 1.25 && nearFoot(p[0], p[2]) < 0.75) || (h < 0.45 && input.nearJoin(p[0], p[2]) < 0.35) || h < (o.minH ?? 0))) low = true
        row.push(p)
        fr.push(e / RIM)
      }
      grid.push(row)
      field.push(fr)
    }
    if (low) {
      stats.rejected++
      return false
    }
    const M = new Mesh()
    const vi = []
    const nrm = (i, j) => {
      const g = grid
      const v = cross(sub(g[Math.min(rows, i + 1)][j], g[Math.max(0, i - 1)][j]), sub(g[i][Math.min(cols, j + 1)], g[i][Math.max(0, j - 1)]))
      return length(v) < 1e-9 ? o.up : norm(v)
    }
    for (let i = 0; i <= rows; i++) {
      const row = []
      for (let j = 0; j <= cols; j++) row.push(M.v(grid[i][j], nrm(i, j), { aAlong: (i / rows) * o.length + o.seed, aSide: (j / cols) * o.span, aSway: field[i][j], aAge: o.age, aThick: 0, aAccum: o.matter, aPhase: o.seed, aHang: o.vt }))
      vi.push(row)
    }
    let tris = 0
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        if (Math.max(field[i][j], field[i + 1][j], field[i][j + 1], field[i + 1][j + 1]) < -0.05) continue
        M.t(vi[i][j], vi[i + 1][j], vi[i][j + 1])
        M.t(vi[i][j + 1], vi[i + 1][j], vi[i + 1][j + 1])
        tris++
      }
    if (!tris) return false
    filmList.push(M.out())
    stats.vertices += M.count
    return true
  }

  /**
   * A web about centre c, its flow T and up N: two edges `length` long, `span` apart across, turned from T by ±angle/2
   * (diverging or converging), at heights crossing by `twist` (one rising as the other falls: a saddle), each bowed.
   */
  const webAt = (c, T, N, o) => {
    const W = norm(cross(N, T))
    const d1 = norm(rot(T, N, o.angle / 2))
    const d2 = norm(rot(T, N, -o.angle / 2))
    const curve = (side, d, rise, bend) => (t) => {
      const x = t - 0.5
      return addS(addS(addS(c, W, side * o.span * 0.5 * (1 + o.flare * x)), d, x * o.length), N, rise * x * 2 + bend * (x * x - 0.25) * o.length)
    }
    return web(curve(-1, d1, o.twist / 2, o.bend1), curve(1, d2, -o.twist / 2, o.bend2), o)
  }

  // Where it is mature (its volume's density), for maturity and optical thickness.
  const ageOf = (d) => clamp(smoothstep(0.35, 1.0, d), 0, 1)

  // --- Fibres (`mode: 'fibres'`): long curves through each volume along its flow, wandering slowly across its
  // section so they pass over and under one another; some run its whole length, some leave it partway (younger). The
  // tissue spans between neighbouring fibres where they run close (a web between them, bowing, twisting where they
  // cross at different heights), and leaves an opening where they part (its ends drawn in): fibres are its edges, and
  // neighbouring webs share them.
  if (P.mode === 'fibres') {
    for (const V of volumes) {
      const n = V.ax.length
      const at = (t) => {
        let i = 0
        while (i < n - 1 && V.s[i] < t) i++
        return i
      }
      const nf = Math.max(3, Math.round(V.mass * (P.fibreRate ?? 1.1)))
      const fib = []
      for (let k = 0; k < nf; k++) {
        const full = rnd() < 0.55
        const a = full ? 0 : rnd() * V.L * 0.5
        const b = full ? V.L : V.L - rnd() * V.L * 0.45
        if (b - a < 2.5) continue
        const ph = rnd() * 100
        const pts = []
        const ss = []
        for (let t = a; t <= b; t += 0.15) {
          const i = at(t)
          const x = 0.9 * fbm(n2, t * 0.16 + ph, 1.3, 2)
          const y = 0.9 * fbm(n2, t * 0.14 + ph + 40, 4.1, 2)
          pts.push(addS(addS(V.ax[i], V.A[i], x * V.rH[i]), V.U[i], y * V.rV[i]))
          ss.push(t)
        }
        fib.push({ pts, ss, a, b, k })
      }
      // Neighbouring fibres: where two run within reach of each other for a while, the tissue spans between them.
      const reach = (i) => (P.reach ?? 0.75) * (V.rH[i] + V.rV[i]) * 0.5 + 0.35
      for (let x = 0; x < fib.length; x++)
        for (let y = x + 1; y < fib.length; y++) {
          const F1 = fib[x]
          const F2 = fib[y]
          const lo = Math.max(F1.a, F2.a)
          const hi = Math.min(F1.b, F2.b)
          if (hi - lo < 1.2) continue
          const pos = (F, t) => F.pts[clamp(Math.round((t - F.a) / 0.15), 0, F.pts.length - 1)]
          // stretches where they are within reach
          let start = null
          for (let t = lo; t <= hi + 1e-6; t += 0.15) {
            const i = at(t)
            const close = length(sub(pos(F1, t), pos(F2, t))) < reach(i) && rnd() < 0.999
            if (close && start === null) start = t
            if ((!close || t + 0.15 > hi) && start !== null) {
              const end = close ? t : t - 0.15
              const len = end - start
              const im = at((start + end) / 2)
              const d = V.dens[im]
              if (len >= 1.2 && rnd() < (P.webChance ?? 0.55) * (0.35 + 0.65 * d)) {
                const t0 = start
                const V1 = (u) => pos(F1, t0 + u * len)
                const V2 = (u) => pos(F2, t0 + u * len)
                const ok = web(V1, V2, { length: len, span: length(sub(pos(F1, t0 + len / 2), pos(F2, t0 + len / 2))), sag: 0.1 + 0.16 * rnd(), concave: 0.35 + 0.25 * rnd(), up: V.U[im], seed: rnd() * 100, age: ageOf(d), matter: d, vt: (P.vt0 ?? 0.01) + (P.vt1 ?? 0.08) * ageOf(d), minH: 0.6 })
                if (ok) stats.intermediate++
              }
              start = null
            }
          }
        }
      // Each fibre's own narrow young web where it leaves the bundle (its free end), tapering as it goes.
      for (const F of fib) {
        for (const [from, to] of [
          [F.a, Math.min(F.b, F.a + 2.2)],
          [Math.max(F.a, F.b - 2.2), F.b],
        ]) {
          if (to - from < 1.2 || (from <= 0.01 && to >= V.L - 0.01)) continue
          const i = at((from + to) / 2)
          if (V.dens[i] > 0.75 && rnd() < 0.5) continue
          const pos = (t) => F.pts[clamp(Math.round((t - F.a) / 0.15), 0, F.pts.length - 1)]
          const w = 0.25 + 0.3 * rnd()
          const side = norm(add(V.A[i], scale(V.U[i], (rnd() - 0.5) * 1.2)))
          const ok = web((u) => pos(from + u * (to - from)), (u) => addS(pos(from + u * (to - from)), side, w * Math.sin(Math.PI * clamp(u, 0.05, 0.95))), { length: to - from, span: w, sag: 0.1, concave: 0.15, up: V.U[i], seed: rnd() * 100, age: ageOf(V.dens[i]) * 0.5, matter: V.dens[i] * 0.5, vt: P.vt0 ?? 0.01, minH: 0.6 })
          if (ok) stats.fine++
        }
      }
    }
    const empty = new Mesh().out()
    return { kind: 'sails', speculative: true, filmList, optical: true, bands: empty, films: empty, fine: empty, met: new Float32Array(0), inputs: { volumes: volumes.map((V) => ({ id: V.id, length: +V.L.toFixed(1), mass: +V.mass.toFixed(2) })) }, stats }
  }

  for (const V of volumes) {
    const n = V.ax.length
    const at = (t) => {
      let i = 0
      while (i < n - 1 && V.s[i] < t) i++
      return i
    }
    // --- Primary: a few long webs along the volume's own gesture, each between two edges along it at different sides
    // and heights of the volume, so it sweeps and twists along it.
    const prim = V.spec.primary ?? Math.max(1, Math.round(V.mass * (P.primaryRate ?? 0.12)))
    for (let k = 0; k < prim; k++) {
      const len = Math.min(V.L * (0.45 + 0.4 * rnd()), 11)
      const t0 = rnd() * (V.L - len)
      const ph1 = rnd() * Math.PI * 2
      const ph2 = ph1 + 1.2 + rnd() * 1.6
      const r1 = 0.55 + 0.4 * rnd()
      const r2 = 0.55 + 0.4 * rnd()
      const along = (ph, r, drift) => (t) => {
        const s = t0 + t * len
        const i = at(s)
        const f = ph + drift * (t - 0.5)
        return addS(addS(V.ax[i], V.A[i], Math.cos(f) * V.rH[i] * r), V.U[i], Math.sin(f) * V.rV[i] * r)
      }
      const im = at(t0 + len / 2)
      const ok = web(along(ph1, r1, 0.9 * (rnd() - 0.5)), along(ph2, r2, 1.4 * (rnd() - 0.5)), { length: len, span: (V.rH[im] + V.rV[im]) * 0.8, sag: 0.08 + 0.1 * rnd(), concave: 0.18 + 0.12 * rnd(), up: V.U[im], seed: rnd() * 100, age: ageOf(V.dens[im]) * 0.9, matter: V.dens[im], vt: (P.vt0 ?? 0.01) + (P.vt1 ?? 0.08) * ageOf(V.dens[im]), minH: 1.5 })
      if (ok) stats.primary++
    }
    // --- Intermediate: through the volume at every depth, as many as it is dense; spaced so they overlap but do not
    // pile up; their directions and tilts varied about its flow.
    const many = Math.round(V.mass * (P.webRate ?? 14))
    for (let tries = 0; tries < many * 6 && stats.intermediate < 1e6; tries++) {
      if (placedIn(V) >= many) break
      const t = rnd() * V.L
      const i = at(t)
      const d = V.dens[i]
      if (rnd() > d * d) continue
      // A point within the volume (its section an ellipse), more of them toward its underside.
      const ang = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * (1.2 + 0.6 * rnd())
      const rr = Math.sqrt(rnd()) * 0.95
      const c = addS(addS(V.ax[i], V.A[i], Math.cos(ang) * V.rH[i] * rr), V.U[i], Math.sin(ang) * V.rV[i] * rr)
      const sr = rnd()
      const size = (sr < 0.3 ? 2.5 + 2.0 * rnd() : sr < 0.8 ? 1.2 + 1.3 * rnd() : 0.6 + 0.6 * rnd()) * (0.75 + 0.4 * d)
      if (placed.some((q) => length(sub(q.c, c)) < (q.size + size) * (P.spacing ?? 0.22))) continue
      const yaw = (rnd() - 0.5) * 1.3
      const tilt = (rnd() - 0.5) * 2.0
      const Tq = norm(rot(V.T[i], V.U[i], yaw))
      const Nq = norm(rot(V.U[i], Tq, tilt))
      const ok = webAt(c, Tq, Nq, { length: size, span: size * (0.3 + 0.35 * rnd()), angle: (rnd() - 0.5) * 1.6, twist: (rnd() - 0.5) * size * 0.9, bend1: (rnd() - 0.5) * 0.7, bend2: (rnd() - 0.5) * 0.7, flare: (rnd() - 0.5) * 1.4, sag: 0.12 + 0.18 * rnd(), concave: 0.25 + 0.2 * rnd(), up: Nq, seed: rnd() * 100, age: ageOf(d), matter: d, vt: (P.vt0 ?? 0.01) + (P.vt1 ?? 0.08) * ageOf(d) * (0.6 + 0.4 * rnd()), minH: 0.6 })
      if (ok) {
        placed.push({ c, size, vol: V.id, d, T: Tq, N: Nq })
        stats.intermediate++
      }
    }
  }
  function placedIn(V) {
    let k = 0
    for (const q of placed) if (q.vol === V.id) k++
    return k
  }

  // --- Fine: where it is most mature only, small webs gathered at the intermediate webs' ends.
  for (const q of placed) {
    if (q.d < (P.fineFrom ?? 0.85) || rnd() > (P.fineRate ?? 0.5)) continue
    const k = 2 + Math.floor(rnd() * 3)
    for (let m = 0; m < k; m++) {
      const end = (rnd() < 0.5 ? -1 : 1) * q.size * 0.45
      const c = addS(addS(q.c, q.T, end), q.N, (rnd() - 0.5) * 0.3)
      const size = 0.35 + 0.5 * rnd()
      const Tq = norm(rot(q.T, q.N, (rnd() - 0.5) * 2.2))
      const Nq = norm(rot(q.N, Tq, (rnd() - 0.5) * 1.6))
      if (webAt(c, Tq, Nq, { length: size, span: size * (0.4 + 0.3 * rnd()), angle: (rnd() - 0.5) * 1.2, twist: (rnd() - 0.5) * size * 0.6, bend1: (rnd() - 0.5) * 0.4, bend2: (rnd() - 0.5) * 0.4, flare: (rnd() - 0.5), sag: 0.08 + 0.1 * rnd(), concave: 0.25 + 0.15 * rnd(), up: Nq, seed: rnd() * 100, age: 1, matter: 1, vt: (P.vt0 ?? 0.01) + (P.vt1 ?? 0.08), minH: 1.6 })) stats.fine++
    }
  }

  const empty = new Mesh().out()
  return { kind: 'sails', speculative: true, filmList, optical: true, bands: empty, films: empty, fine: empty, met: new Float32Array(0), inputs: { volumes: volumes.map((V) => ({ id: V.id, length: +V.L.toFixed(1), mass: +V.mass.toFixed(2) })) }, stats }
}
