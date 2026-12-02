import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, curveWith, transport } from './armature'

/**
 * C01, grown sheets (docs/56-core-grown-sheets.md): the accreted canopy refined in the Habitat's own morphological
 * language, SPECULATIVE. Nothing in the simulation makes it or reads it.
 *
 * One resolved element, the grown sheet, after the residents' membranes (28G, 28K), B03's veins and A02's
 * sediment:
 *   - one continuous tissue, grown from a source (a line in the ground, or another sheet it is fused to), so it is
 *     old where it began (dense, a second skin laid on it) and young toward its free end (thin, wide, open)
 *   - veins that grow less carry it; the tissue between them bows into long channels; they are drawn together
 *     toward its source
 *   - its section cups and its rims roll over, more where it is young; growth folds where it buckles
 *   - its outline broken as a flake's is and its tissue opened unevenly (holes), both cut smoothly in the shader by
 *     a field carried on its vertices, every opening with a lip; no seams, no blunt ends, no fans
 *   - where it grows faster at its young edges than along its middle it buckles: its rims ruffle
 * The same element at every scale: primary formations and secondary sheets fused onto them; and laminated crusts (as
 * A02's sheets laid on sheets) conforming to the old tissue at a few junctions (its fine detail) and to the ground
 * round its foundations (its deposits), out of which it rises.
 *
 * Out: as lib/armature.js, with its sheets in `sheets` (aAlong: m along it; aSide: m across; aSway: the outline
 * field, below 0 outside; aThick: vein; aAge: 0 young .. 1 old; aAccum: matter it holds).
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const DEG = Math.PI / 180
// A smooth minimum: where two edges of an outline meet, a rounded junction rather than a corner.
const smin = (a, b, k) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k))

export function buildSheets(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 5)
  const n2 = makeSimplex2((P.seed ?? 5) + 9)
  const S = new Mesh()
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { sheets: 0, skins: 0, buds: 0, crusts: 0, deposits: 0, rejected: 0 }
  const built = {}

  /**
   * A grown sheet. spec: { id, path: [[x, height, z], ...] from its source (or `from: [hostId, u, v]`, its source on
   * that sheet), w: half widths, twist (deg), cup (its section's curvature: below 0 its sides droop), roll: [left,
   * right] (its rims rolling over), folds: [[u0, u1, deg, v]], veins, channel, erode, holes, skin (how far its second
   * skin reaches, 0..1), age: [at its source, at its end], matter, step }.
   */
  const sheet = (spec) => {
    const seed = spec.seed ?? rnd() * 100
    const ctrl = spec.path.map((q) => [q[0], q[1], q[2]])
    if (spec.from) {
      const host = built[spec.from[0]]
      if (!host) return null
      const p0 = host.at(spec.from[1], spec.from[2])
      ctrl.unshift([p0[0], p0[1] - floorAt(p0[0], p0[2]), p0[2]])
    }
    const pick = (arr, i, d) => (arr ? arr[Math.min(arr.length - 1, i)] : d)
    const vals = ctrl.map((_, i) => [pick(spec.w, i, 0.6), pick(spec.twist, i, 0) * DEG, pick(spec.cup, i, -0.3)])
    const step = spec.step ?? 0.07
    const { pts: hp, vals: v } = curveWith(ctrl, vals, step)
    const C = hp.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const nu = C.length
    if (nu < 4) return null
    const { N, B } = transport(C)
    const s = [0]
    for (let i = 1; i < nu; i++) s.push(s[i - 1] + length(sub(C[i], C[i - 1])))
    const L = s[nu - 1]
    const maxW = Math.max(...v.map((q) => q[0]))
    const ns = Math.max(4, Math.ceil(maxW / step))
    const nv = 2 * ns + 1
    // (Its section's "up" the same way all along it.)
    const mid = Math.floor(nu / 2)
    const flip = -N[mid][1] * Math.sin(v[mid][1]) + B[mid][1] * Math.cos(v[mid][1]) < 0 ? -1 : 1
    const veins = spec.veins ?? 3
    const rollL = spec.roll?.[0] ?? 0.6
    const rollR = spec.roll?.[1] ?? 0.6
    const rimW = spec.rimW ?? 0.45
    const skinTo = spec.skin ?? 0
    const age0 = spec.age?.[0] ?? 0.9
    const age1 = spec.age?.[1] ?? 0.15
    const grid = []
    const field = []
    const skinGrid = []
    const skinField = []
    const pos = []
    for (let i = 0; i < nu; i++) {
      const u = s[i] / L
      const [hw, tw, cup] = v[i]
      const ct = Math.cos(tw)
      const st = Math.sin(tw)
      const Wd = [0, 1, 2].map((k) => N[i][k] * ct + B[i][k] * st)
      const Qd = [0, 1, 2].map((k) => flip * (-N[i][k] * st + B[i][k] * ct))
      const young = smoothstep(0.1, 1, u)
      // Its section: integrated from its middle outward, cupping, folding where it buckles, its rims rolling over.
      const xs = new Array(nv).fill(0)
      const ys = new Array(nv).fill(0)
      const ds = hw / ns
      for (const dir of [1, -1]) {
        let x = 0
        let y = 0
        const roll = dir > 0 ? rollR : rollL
        for (let j = 1; j <= ns; j++) {
          const q = (j - 0.5) / ns
          let a = cup * q * 1.5
          if (q > 0.6) a -= roll * Math.PI * 1.05 * Math.pow((q - 0.6) / 0.4, 2) * (0.45 + 0.55 * young)
          for (const [u0, u1, deg, vf] of spec.folds ?? []) {
            if (Math.sign(vf) !== dir) continue
            const w = smoothstep(u0, u0 + 0.15, u) * (1 - smoothstep(u1 - 0.15, u1, u))
            a += deg * DEG * w * smoothstep(Math.abs(vf) - 0.06, Math.abs(vf) + 0.06, q)
          }
          x += dir * Math.cos(a) * ds
          y += Math.sin(a) * ds
          xs[ns + dir * j] = x
          ys[ns + dir * j] = y
        }
      }
      // Where its young edges grow faster than its middle it buckles: they ruffle, in long slow waves.
      const ruffle = (spec.ruffle ?? 0.2) * hw * Math.pow(young, 0.8)
      if (ruffle > 0)
        for (let j = 0; j < nv; j++) {
          const q = Math.abs(j - ns) / ns
          const rq = Math.max(0, (q - 0.4) / 0.6)
          const side = j > ns ? 1 : -1
          ys[j] += ruffle * rq * rq * Math.sin(((u * L) / (spec.waveLen ?? 1.8)) * Math.PI * 2 + side * 1.9 + seed)
        }
      // Its veins: spread where it is young, drawn together toward its source, wandering a little.
      const vPos = []
      for (let k = 0; k < veins; k++) {
        const f = ((k + 0.5) / veins) * 2 - 1
        vPos.push(f * mix(spec.gather ?? 0.3, 0.8, smoothstep(0, 0.7, u)) + 0.16 * fbm(n2, u * L * 0.22 + k * 3.1 + seed, 2.0, 2))
      }
      const row = []
      const fieldRow = []
      const skinRow = []
      const skinFieldRow = []
      const posRow = []
      for (let j = 0; j < nv; j++) {
        const vv = (j - ns) / ns
        let vein = 0
        let bow = 0
        for (let k = 0; k < veins; k++) {
          const d = Math.abs(vv - vPos[k]) * hw
          vein = Math.max(vein, Math.exp(-(d * d) / 0.0018))
          if (k < veins - 1 && vv > vPos[k] && vv < vPos[k + 1]) bow = Math.sin((Math.PI * (vv - vPos[k])) / (vPos[k + 1] - vPos[k]))
        }
        // (The tissue between its veins bows into channels, deeper where it is young; veins stand a little proud.)
        const yy = ys[j] - (spec.channel ?? 0.012) * hw * bow * (0.5 + 0.5 * fbm(n2, u * L * 0.4 + seed + 11, 0.7, 2)) + 0.008 * vein
        const p = [0, 1, 2].map((k) => C[i][k] + Wd[k] * xs[j] + Qd[k] * yy)
        posRow.push(p)
        // Its outline field: from its rims and its free end (its source has none where it is fused), broken as a
        // flake's edge is, more where it is young; openings in its tissue, more where it is young.
        const sideLobe = (spec.lobes ?? 0.24) * hw * fbm(n2, u * L * 0.32 + seed + 30, vv > 0 ? 2.3 : -2.3, 2) * (0.3 + 0.7 * young)
        const endLobe = (spec.lobes ?? 0.24) * 2 * fbm(n2, vv * hw * 0.35 + seed + 9, 1.1, 2)
        // (Its free end convex, receding toward its corners, as a grown tip is: never an edge straight across it.)
        const endRound = (spec.endRound ?? 0.8) * hw * vv * vv
        let e = smin(smin(((1 - Math.abs(vv)) * hw + sideLobe) / rimW, spec.from || spec.rooted ? 9 : (u * L) / (rimW * 0.8), 0.35), ((1 - u) * L - endRound + endLobe) / (rimW * 1.3), 0.35)
        e -= (spec.erode ?? 0.4) * (0.5 + 0.5 * fbm(n2, u * L * 0.5 + seed, vv * hw * 0.65, 3)) * (0.35 + 0.9 * young)
        const hole = fbm(n2, u * L * 0.7 + seed + 20, vv * hw * 0.75 + 3.7, 2)
        const holeAt = 1 - (spec.holes ?? 0.3) * (0.25 + young)
        if (hole > holeAt) e -= (hole - holeAt) * 3.5
        const age = clamp(mix(age0, age1, Math.pow(u, 0.8)) + 0.3 * vein, 0, 1)
        const at = { aAlong: u * L + seed, aSide: vv * hw, aThick: vein * mix(1, 0.45, u), aAccum: (spec.matter ?? 0.6) * (1 - 0.65 * u), aSway: e, aAge: age, aPhase: seed }
        row.push([p, Qd, at])
        fieldRow.push(e)
        // A second skin laid on its old part: partial, its own broken edge, denser.
        if (u < skinTo) {
          const off = 0.05 + 0.02 * fbm(n2, u * L + seed + 5, vv * 2, 2)
          const ps = [0, 1, 2].map((k) => p[k] + Qd[k] * off)
          let es = e - 0.25 - 0.9 * Math.max(0, fbm(n2, u * L * 0.6 + seed + 60, vv * hw * 0.9, 3)) - ((u / skinTo) * 1.2) ** 2
          // (Its end broken as its edges are, not cut across.)
          es = Math.min(es, ((skinTo - u) * L + 0.9 * fbm(n2, vv * hw * 0.7 + seed + 70, 4.2, 2)) / rimW)
          skinRow.push([ps, Qd, { ...at, aSway: es, aAge: clamp(age + 0.15, 0, 1), aAccum: at.aAccum + 0.2 }])
          skinFieldRow.push(es)
        }
      }
      grid.push(row)
      field.push(fieldRow)
      pos.push(posRow)
      if (skinRow.length) {
        skinGrid.push(skinRow)
        skinField.push(skinFieldRow)
      }
    }
    // Clear of residents' feet below 1.2 m, and of joins near the ground, wherever it is drawn.
    for (let i = 0; i < nu; i += 2)
      for (let j = 0; j < nv; j += 2) {
        if (field[i][j] < 0) continue
        const p = pos[i][j]
        const h = p[1] - ground(p[0], p[2])
        if ((h < 1.25 && nearFoot(p[0], p[2]) < 0.75) || (h < 0.45 && input.nearJoin(p[0], p[2]) < 0.35)) {
          stats.rejected++
          return null
        }
      }
    const emit = (g, f) => {
      const idx = g.map((row) => row.map(([p, nrm, at]) => S.v(p, nrm, at)))
      for (let i = 0; i + 1 < g.length; i++)
        for (let j = 0; j + 1 < g[i].length; j++) {
          if (Math.max(f[i][j], f[i + 1][j], f[i][j + 1], f[i + 1][j + 1]) < -0.05) continue
          S.t(idx[i][j], idx[i + 1][j], idx[i][j + 1])
          S.t(idx[i][j + 1], idx[i + 1][j], idx[i + 1][j + 1])
        }
    }
    emit(grid, field)
    if (skinGrid.length > 2) {
      emit(skinGrid, skinField)
      stats.skins++
    }
    const at = (u, vv) => {
      const i = clamp(Math.round(u * (nu - 1)), 0, nu - 1)
      const j = clamp(Math.round(((vv + 1) / 2) * (nv - 1)), 0, nv - 1)
      return pos[i][j]
    }
    const out = { id: spec.id, L, at, normalAt: (u) => grid[clamp(Math.round(u * (nu - 1)), 0, nu - 1)][ns][1], grid, field, s, hw: v.map((q) => q[0]), nu, nv, ns }
    if (spec.id) built[spec.id] = out
    return out
  }

  // --- The formations (primary, then those fused onto them).
  for (const spec of P.sheets ?? []) if (sheet(spec)) stats.sheets++

  // --- Buds: small sheets fused onto a sheet's old tissue at a junction, growing out of its underside and curling,
  // as young membranes do: its fine detail, gathered where it is oldest rather than spread over it.
  for (const [hostId, u0, v0, many, size] of P.buds ?? []) {
    const host = built[hostId]
    if (!host) continue
    for (let k = 0; k < many; k++) {
      const u = clamp(u0 + (rnd() - 0.5) * 0.08, 0, 1)
      const vv = clamp(v0 + (rnd() - 0.5) * 0.7, -0.95, 0.95)
      const p0 = host.at(u, vv)
      const nrm = host.normalAt(u)
      const down = nrm[1] > 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm
      const a = rnd() * Math.PI * 2
      const len = size * (0.65 + 0.7 * rnd())
      const d = [down[0] * 0.75 + Math.cos(a) * 0.65, down[1] * 0.75 - 0.2, down[2] * 0.75 + Math.sin(a) * 0.65]
      const dl = Math.hypot(d[0], d[1], d[2])
      const dir = [d[0] / dl, d[1] / dl, d[2] / dl]
      const curl = 0.25 * len
      const pt = (f, up) => {
        const x = p0[0] + dir[0] * len * f
        const y = p0[1] + dir[1] * len * f + up
        const z = p0[2] + dir[2] * len * f
        return [x, y - floorAt(x, z), z]
      }
      const ok = sheet({
        from: [hostId, u, vv],
        path: [pt(0.5, 0), pt(0.85, curl * 0.4), pt(1, curl)],
        w: [len * 0.12, len * 0.24, len * 0.32, len * 0.3],
        twist: [0, rnd() * 60 - 30, rnd() * 90 - 45, rnd() * 120 - 60],
        cup: [-0.3, -0.4, -0.5, -0.5],
        roll: [0.85, 0.85],
        veins: 1,
        ruffle: 0.3,
        waveLen: len * 0.45,
        lobes: 0.2,
        holes: 0,
        erode: 0.3,
        age: [0.85, 0.35],
        matter: 0.9,
        rimW: len * 0.16,
        step: 0.035,
      })
      if (ok) stats.buds++
    }
  }

  // --- A crust: thin layers laid one on another (as A02's sheets), each smaller than the one under it, its edge broken
  // as a flake's, conforming to what it lies on: a sheet's old tissue (on its underside, seen from beneath) or the
  // ground. `on(i, j)` gives a point there and its normal; its rows' arc lengths and widths give distances.
  const crust = (cell, size, layers, place, rimC = 0.12) => {
    const [ni, nj, at, dist] = place
    for (let k = 0; k < layers; k++) {
      const r = size * (1 - 0.24 * k) * (0.85 + 0.3 * rnd())
      const sd = rnd() * 100
      const off = 0.012 + 0.011 * k
      const verts = []
      const f = []
      for (let i = 0; i < ni; i++) {
        const row = []
        const frow = []
        for (let j = 0; j < nj; j++) {
          const [p, nrm, dx, dz] = at(i, j)
          const d = dist(dx, dz)
          const ang = Math.atan2(dz, dx)
          const e = (r * (1 + 0.4 * fbm(n2, Math.cos(ang) * 1.2 + sd, Math.sin(ang) * 1.2 + k, 2) + 0.15 * fbm(n2, dx * 4 + sd, dz * 4, 2)) - d) / rimC - 0.7 * Math.max(0, fbm(n2, dx * 2.5 + sd, dz * 2.5, 2))
          const q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off, p[2] + nrm[2] * off]
          row.push([q, nrm, { aAlong: dx + sd, aSide: dz, aThick: -1, aAccum: 1, aSway: e, aAge: clamp(0.8 + 0.1 * k, 0, 1), aPhase: sd }])
          frow.push(e)
        }
        verts.push(row)
        f.push(frow)
      }
      const idx = verts.map((row) => row.map(([p, nrm, a]) => S.v(p, nrm, a)))
      for (let i = 0; i + 1 < ni; i++)
        for (let j = 0; j + 1 < nj; j++) {
          if (Math.max(f[i][j], f[i + 1][j], f[i][j + 1], f[i + 1][j + 1]) < -0.05) continue
          S.t(idx[i][j], idx[i + 1][j], idx[i][j + 1])
          S.t(idx[i][j + 1], idx[i + 1][j], idx[i + 1][j + 1])
        }
    }
    return cell
  }
  // On a sheet, at (u0, v0): its underside, over a window of its rows.
  for (const [hostId, u0, v0, size, layers] of P.crusts ?? []) {
    const host = built[hostId]
    if (!host) continue
    const i0 = clamp(Math.round(u0 * (host.nu - 1)), 0, host.nu - 1)
    const j0 = clamp(Math.round(((v0 + 1) / 2) * (host.nv - 1)), 0, host.nv - 1)
    const span = Math.ceil((size * 1.4) / 0.07)
    const ia = Math.max(0, i0 - span)
    const ib = Math.min(host.nu - 1, i0 + span)
    const ja = Math.max(0, j0 - span)
    const jb = Math.min(host.nv - 1, j0 + span)
    const s0 = host.s[i0]
    const w0 = ((j0 - host.ns) / host.ns) * host.hw[i0]
    crust(
      0.07,
      size,
      layers,
      [
        ib - ia + 1,
        jb - ja + 1,
        (i, j) => {
          const [p, nrm] = host.grid[ia + i][ja + j]
          const down = nrm[1] > 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm
          return [p, down, host.s[ia + i] - s0, ((ja + j - host.ns) / host.ns) * host.hw[ia + i] - w0]
        },
        (dx, dz) => Math.hypot(dx, dz),
      ],
    )
    stats.crusts++
  }
  // On the ground round its foundations: [x, z, size, layers].
  for (const [x0, z0, size, layers] of P.deposits ?? []) {
    const cell = 0.06
    const n = Math.ceil((size * 1.5) / cell) * 2 + 1
    const half = (n - 1) / 2
    let ok = true
    for (let i = 0; i < n && ok; i += 4)
      for (let j = 0; j < n && ok; j += 4) {
        const x = x0 + (i - half) * cell
        const z = z0 + (j - half) * cell
        if (Math.hypot(x - x0, z - z0) < size && (nearFoot(x, z) < 0.85 || input.nearJoin(x, z) < 0.4)) ok = false
      }
    if (!ok) {
      stats.rejected++
      continue
    }
    crust(cell, size, layers, [
      n,
      n,
      (i, j) => {
        const x = x0 + (i - half) * cell
        const z = z0 + (j - half) * cell
        return [[x, Math.max(ground(x, z), input.waterY) + 0.004, z], [0, 1, 0], x - x0, z - z0]
      },
      (dx, dz) => Math.hypot(dx, dz),
    ], 0.1)
    stats.deposits++
  }

  // What the visitor meets: every fourth sheet vertex below 2.4 m.
  const met = []
  for (let i = 0; i < S.p.length; i += 12) {
    const x = S.p[i]
    const y = S.p[i + 1]
    const z = S.p[i + 2]
    if (y - ground(x, z) < 2.4) met.push(x, y, z)
  }
  const empty = new Mesh().out()
  return { kind: 'sheets', speculative: true, sheets: S.out(), bands: empty, films: empty, fine: empty, met: Float32Array.from(met), inputs: { sheets: Object.keys(built) }, stats: { ...stats, vertices: S.count, triangles: S.i.length / 3 } }
}
