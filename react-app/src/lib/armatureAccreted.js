import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, band, bead, curveWith, lamina, strand, transport } from './armature'

/**
 * C01, accreted canopy (docs/55-core-accreted.md): the Core as a formation accumulated from smaller structures,
 * SPECULATIVE. Nothing in the simulation makes it or reads it.
 *
 * c01arm's construction (lib/armature.js) drew a few long members end to end across the island, crossing in one
 * place, then attached clusters to them where they met: an armature with ornaments, its members' ends coming down to
 * the ground as legs round a body. Here nothing is drawn end to end. The formation is a volume of accumulation
 * (`volumes`: tubes braided along the island at different heights, each with its own thickness and density along
 * it), and what fills it is many smaller structures whose kind and size follow the local density:
 *   - membranes: lipped strands flowing along the volume, weaving in and out of it, each emerging and dissolving
 *     (tapered at both ends); narrow at its fringes, a few broad ones in its densest parts
 *   - laminae: plates accreted on the membranes in tiers (mineral layers), more and larger where it is dense
 *   - fine tissue: pendants and threads from its underside, as many as it is dense there; granules where it is dense
 *   - deposits: where it meets the ground, embedded domes and low plates (the residue's and the tissue's vocabulary),
 *     out of which its membranes emerge
 * Elsewhere, younger, smaller accretions at the actual residue round other colonies.
 *
 * Out: as lib/armature.js: { bands, films, fine } (bands: membranes and domes; films: laminae; fine: stems, threads,
 * beads), `met`, inputs and stats.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const addS = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const UP = [0, 1, 0]

/** An embedded dome: a shallow cap of base radius rb and height hd on c (aSide its radial share, for its rim). */
export function dome(M, c, rb, hd, at) {
  const R = (rb * rb + hd * hd) / (2 * hd)
  const th = Math.asin(Math.min(1, rb / R))
  const centre = [c[0], c[1] + hd - R, c[2]]
  const nr = 5
  const na = 16
  const rows = []
  for (let i = 0; i <= nr; i++) {
    const t = (th * i) / nr
    const row = []
    for (let j = 0; j <= na; j++) {
      const f = (j / na) * Math.PI * 2
      const n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]
      row.push(M.v(addS(centre, n, R), n, { ...at, aSide: Math.sin(t) / Math.sin(th), aThick: 0.01 }))
    }
    rows.push(row)
  }
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < na; j++) {
      M.t(rows[i][j], rows[i][j + 1], rows[i + 1][j])
      M.t(rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
    }
}

/**
 * A lamella (the refined section): a curved, elongated sheet growing from `base` along o, narrow where it grows,
 * widest past its middle; each side its own lobed outline; its rim rolled back and ruffled in waves; arching away from
 * what it grows on (along nrm) and cupped across. aSway and aSide are its rim share (drawn as a lip); aAlong runs with
 * its distance from the rim, so the film's fine lines run parallel to its rim (growth lines), never radially; aThick
 * its density (a unit's inner layers denser).
 */
function shell(M, base, nrm, o, sd, L, W, arch, cup, ruffle, ph, at) {
  const ns = 12
  const nt = 10
  const rows = []
  for (let i = 0; i <= ns; i++) {
    const s = i / ns
    const row = []
    for (let j = 0; j <= nt; j++) {
      const t = (j / nt) * 2 - 1
      const side = t > 0 ? 1 : -1
      const lobe = 1 + 0.22 * Math.sin(s * (side > 0 ? 5.3 : 4.1) + ph * side) + 0.1 * Math.sin(s * 11 + ph)
      const hw = W * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.05 + 0.95 * s)), 0.5) * (0.35 + 0.65 * s) * lobe
      const q = Math.abs(t)
      const roll = q > 0.72 ? Math.pow((q - 0.72) / 0.28, 2) : 0
      const lift = arch * Math.sin(Math.PI * 0.85 * s) * L + cup * q * q * hw + roll * 0.35 * hw + ruffle * W * q * q * (0.3 + s) * Math.sin(s * 13 + t * 1.7 + ph)
      const p = [0, 1, 2].map((k) => base[k] + o[k] * s * L + sd[k] * t * hw * (1 - 0.25 * roll) + nrm[k] * lift)
      const edge = Math.max(q, Math.pow(s, 5))
      row.push(M.v(p, nrm, { ...at, aAlong: (1 - edge) * 0.23, aSide: edge, aSway: edge }))
    }
    rows.push(row)
  }
  for (let i = 0; i < ns; i++)
    for (let j = 0; j < nt; j++) {
      M.t(rows[i][j], rows[i + 1][j], rows[i][j + 1])
      M.t(rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1])
    }
}

export function buildAccreted(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 3)
  const n2 = makeSimplex2((P.seed ?? 3) + 5)
  const bands = new Mesh()
  const films = new Mesh()
  const fine = new Mesh()
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { membranes: 0, broad: 0, underside: 0, laminae: 0, pendants: 0, threads: 0, granules: 0, domes: 0, rejected: 0, young: 0, units: 0, shells: 0 }
  // Clear of residents' feet below 1.2 m and of joins near the ground, by a width w.
  const clear = (p, w) => {
    const h = p[1] - ground(p[0], p[2])
    if (h < 1.2 + w && nearFoot(p[0], p[2]) < 0.7 + w) return false
    if (h < 0.45 && input.nearJoin(p[0], p[2]) < 0.3 + w) return false
    return true
  }

  // --- A refined section (`refine.box`, [x0, z0, x1, z1], its edge broken), after review: there, what were fans
  // become units of layered shells and its stems and threads curve; everything else is exactly as without it (its
  // random sequence is used exactly as before; the refinement draws from its own).
  const RF = P.refine
  const rndR = mulberry32((P.seed ?? 3) + 101)
  const inRefine = (p) => {
    if (!RF) return false
    const [x0, z0, x1, z1] = RF.box
    const m = 0.4 * fbm(n2, p[0] * 0.7 + 31, p[2] * 0.7 + 17, 2)
    return p[0] > x0 + m && p[0] < x1 - m && p[2] > z0 + m && p[2] < z1 - m
  }
  const gathered = []
  const skip = (n) => {
    for (let q = 0; q < n; q++) rnd()
  }

  // --- A volume of accumulation along a path ([x, height, z, half across, half up, density] at its points): its axis
  // above the ground (or the water) beneath, a frame along it (across and up), and its size and density along it.
  const volume = (spec) => {
    const { pts: hp, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4], q[5] ?? 1]),
      0.1,
    )
    const ax = hp.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const { T, N, B } = transport(ax)
    const U = B.map((b) => (b[1] < 0 ? [-b[0], -b[1], -b[2]] : b))
    const s = [0]
    for (let i = 1; i < ax.length; i++) s.push(s[i - 1] + length(sub(ax[i], ax[i - 1])))
    const V = { id: spec.id, spec, ax, T, A: N, U, s, L: s[s.length - 1], n: ax.length, h: hp.map((p) => p[1]), rH: vals.map((v) => v[0]), rV: vals.map((v) => v[1]), dens: vals.map((v) => v[2]) }
    // Where along it things start: as much as it is thick and dense there.
    V.cum = []
    let acc = 0
    for (let i = 0; i < V.n; i++) {
      acc += V.rH[i] * V.rV[i] * V.dens[i]
      V.cum.push(acc)
    }
    V.mass = acc * 0.1
    return V
  }
  const indexAt = (V, t) => {
    let lo = 0
    let hi = V.n - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (V.s[mid] < t) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  const pickT = (V) => {
    const r = rnd() * V.cum[V.n - 1]
    let lo = 0
    let hi = V.n - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (V.cum[mid] < r) lo = mid + 1
      else hi = mid
    }
    return V.s[lo]
  }
  const place = (V, i, a, b) => {
    const p = [0, 1, 2].map((k) => V.ax[i][k] + V.A[i][k] * a * V.rH[i] + V.U[i][k] * b * V.rV[i])
    const fl = floorAt(p[0], p[2])
    if (p[1] < fl + 0.03) p[1] = fl + 0.03
    return p
  }
  const local = (V, i, a, b) => V.dens[i] * Math.pow(Math.max(0, 1 - a * a - b * b), 0.6)

  // --- A membrane: flowing along the volume, weaving in and out of it, emerging and dissolving (tapered at both
  // ends). Most lie in layers; some stand on edge. It emerges from the deposits rather than lying along the ground.
  const membrane = (V, broad, scale = 1) => {
    const L = (broad ? 4.0 + 3.5 * rnd() : 1.0 + 3.2 * rnd()) * scale
    let t0 = pickT(V)
    for (let tries = 0; tries < 3 && V.h[indexAt(V, t0)] < 1.0 && rnd() < 0.7; tries++) t0 = pickT(V)
    const dir = rnd() < 0.5 ? 1 : -1
    let a0
    let b0
    if (broad) {
      // (Broad ones at its top and sides, where they shape it, not buried in it.)
      a0 = (rnd() < 0.5 ? -1 : 1) * (0.35 + 0.45 * rnd())
      b0 = -0.1 + 0.7 * rnd()
    } else {
      const r = Math.sqrt(rnd()) * 0.92
      const th = rnd() * Math.PI * 2
      a0 = r * Math.cos(th)
      b0 = r * Math.sin(th)
    }
    const seed = rnd() * 100
    const onEdge = !broad && rnd() < 0.2
    const pts = []
    const loc = []
    const bs = []
    for (let s = 0; s <= L; s += 0.07) {
      const t = t0 + dir * s
      if (t < 0 || t > V.L) break
      const i = indexAt(V, t)
      // (Near the ground it is laminae and deposits only: membranes end above it.)
      if (V.h[i] < (P.membraneFloor ?? 0.12) && s > 0.25) break
      const wv = broad ? 0.8 : 1
      let a = a0 + 0.36 * wv * fbm(n2, s * 0.3 + seed, 1.3, 2)
      let b = b0 + 0.22 * wv * fbm(n2, s * 0.3 + seed, 5.9, 2)
      const r = Math.hypot(a, b)
      if (r > 0.96) {
        a *= 0.96 / r
        b *= 0.96 / r
      }
      pts.push(place(V, i, a, b))
      loc.push(local(V, i, a, b))
      bs.push(b)
    }
    const m = pts.length
    if (m < 8) return null
    const mean = loc.reduce((x, y) => x + y, 0) / m
    const w0 = (broad ? 0.3 + 0.24 * rnd() : (0.06 + 0.16 * rnd()) * (0.45 + 0.8 * mean)) * Math.sqrt(scale)
    const hw = pts.map((_, j) => Math.max(0.003, w0 * Math.pow(Math.sin(Math.PI * (j / (m - 1))), 0.55) * (0.8 + 0.3 * fbm(n2, j * 0.05 + seed, 9.1, 2))))
    for (let j = 0; j < m; j++)
      if (!clear(pts[j], hw[j])) {
        stats.rejected++
        return null
      }
    const tw = pts.map((_, j) => (onEdge ? Math.PI / 2 : 0) + 0.55 * fbm(n2, j * 0.03 + seed, 3.3, 2))
    band(bands, pts, hw, tw, broad ? 0.012 : 0.008, broad ? 0.04 : 0.022, (s2, t, j) => ({ aAlong: s2 + seed, aAge: clamp(1 - loc[j] * 1.05, 0.04, 1), aAccum: loc[j] * 0.5, aPhase: seed }), { R: broad ? 22 : 12 })
    stats.membranes++
    if (broad) stats.broad++
    return { pts, hw, loc, bs, m }
  }

  // --- Laminae accreted on a membrane in tiers (mineral layers): more and larger where it is dense; roughly level,
  // leaning out from it, dipping where they are on the volume's underside.
  const accrete = (mem, rate, scale = 1) => {
    for (let j = 2; j < mem.m - 2; j++) {
      const d = mem.loc[j]
      if (rnd() > rate * Math.pow(d, 1.3)) continue
      const p = mem.pts[j]
      if (p[1] - ground(p[0], p[2]) < 0.2) continue
      const tan = norm(sub(mem.pts[j + 1], mem.pts[j - 1]))
      const across = norm(cross(tan, UP))
      const under = mem.bs[j] < -0.35
      const tiers = 1 + Math.floor(rnd() * (1 + 2.4 * d))
      const R0 = (0.09 + 0.3 * rnd()) * (0.5 + 0.8 * d) * scale
      const ang = rnd() * Math.PI * 2
      const out = norm([Math.cos(ang) * across[0] + Math.sin(ang) * tan[0], (rnd() - 0.5) * 0.4 + (under ? -0.3 : 0.08), Math.cos(ang) * across[2] + Math.sin(ang) * tan[2]])
      const side = norm(cross(out, UP))
      const phase = rnd() * 6.28
      for (let k = 0; k < tiers; k++) {
        const base = addS(addS(p, out, mem.hw[j] * 0.6), UP, (k - (tiers - 1) / 2) * 0.05)
        if (inRefine(base)) {
          skip(4)
          const w = norm(cross(out, side))
          gathered.push({ p: base, nrm: w[1] > 0 ? [-w[0], -w[1], -w[2]] : w, out, d, R: R0 * (1 - 0.12 * k) })
        } else lamina(films, base, out, side, R0 * (1 - 0.12 * k), 1.3 + 1.7 * rnd(), rnd, { aPhase: phase + k, aAccum: d })
        stats.laminae++
      }
      // Granules where it is densest.
      if (d > 0.55 && rnd() < 0.25) {
        bead(fine, addS(p, UP, mem.hw[j] * 0.2), 0.008 + 0.016 * rnd() * d, { aAccum: 0.9, aPhase: phase })
        stats.granules++
      }
    }
  }

  // --- What hangs from an underside at sp: a pendant (a stem with laminae and beads gathered along its lower part)
  // or a thread with beads; more and longer where it is dense (d).
  const hangAt = (sp, d) => {
    const h = sp[1] - ground(sp[0], sp[2])
    const room = h - 1.45
    if (room < 0.35) return false
    const phase = rnd() * 6.28
    if (rnd() < 0.62) {
      const L = Math.min(room, 0.45 + 1.25 * rnd() * (0.5 + 0.5 * d))
      const curl = rnd() * 6.28
      const refinedHere = inRefine(sp)
      // (In the refined section its stem curves, swaying out and back as it falls.)
      const bend = refinedHere ? 0.16 * L : 0
      const pts = []
      for (let q = 0; q <= 12; q++) {
        const f = q / 12
        const sw = bend * Math.sin(Math.PI * f * 0.9)
        pts.push([sp[0] + Math.cos(curl + f * 2.5) * 0.05 * f + Math.cos(curl) * sw, sp[1] - L * f * (1 - 0.05 * Math.sin(Math.PI * f)), sp[2] + Math.sin(curl + f * 2.5) * 0.05 * f + Math.sin(curl) * sw])
      }
      if (!pts.every((q) => clear(q, 0.1))) return false
      strand(fine, pts, 0.016, 0.005, 6, (s2) => ({ aAlong: s2, aHang: s2, aPhase: phase }))
      const many = Math.round((5 + 14 * rnd()) * (0.5 + 0.7 * d))
      for (let q = 0; q < many; q++) {
        const f = 0.3 + 0.7 * Math.pow(rnd(), 0.7)
        const on = pts[Math.min(11, Math.floor(f * 12))]
        const ang = rnd() * 6.28
        const outd = norm([Math.cos(ang), -0.35 - 0.4 * rnd(), Math.sin(ang)])
        if (rnd() < 0.85) {
          if (refinedHere) {
            const sz = (0.08 + 0.16 * rnd()) * (1.2 - 0.5 * f)
            skip(4)
            const sd = norm(cross(outd, UP))
            shell(films, on, norm(cross(sd, outd)), outd, sd, sz * 1.8, sz * 0.6, 0.15, -0.35, 0.12, rndR() * 6.28, { aHang: f * L, aPhase: phase, aAccum: 0.5 + 0.5 * d, aThick: 0.1 })
            stats.shells++
          } else lamina(films, on, outd, norm(cross(outd, UP)), (0.08 + 0.16 * rnd()) * (1.2 - 0.5 * f), 1.5 + 1.6 * rnd(), rnd, { aHang: f * L, aPhase: phase, aAccum: 0.5 + 0.5 * d })
          stats.laminae++
        } else bead(fine, addS(on, outd, 0.03), 0.011 + 0.014 * rnd(), { aHang: f * L, aPhase: phase, aAccum: 0.8 })
      }
      stats.pendants++
      return true
    }
    const L = Math.min(h - 1.4, 0.15 + 0.8 * rnd())
    if (L < 0.1) return false
    const end = addS(sp, [0.02 * (rnd() - 0.5), -1, 0.02 * (rnd() - 0.5)], L)
    // (In the refined section a thread sags sideways as it falls, rather than hanging straight.)
    const mid = inRefine(sp) ? addS(addS(sp, [0, -1, 0], L * 0.5), [Math.cos(phase), 0, Math.sin(phase)], 0.14 * L) : addS(sp, [0, -1, 0], L * 0.5)
    const { pts: curve } = curveWith([sp, mid, end], null, 0.04)
    strand(fine, curve, 0.0028, 0.0018, 3, (s2) => ({ aAlong: s2, aHang: s2, aPhase: phase }))
    for (let f = 0.15 + 0.2 * rnd(); f < 1; f += 0.12 + 0.25 * rnd()) bead(fine, curve[Math.min(curve.length - 1, Math.round(f * (curve.length - 1)))], 0.005 + 0.008 * rnd(), { aHang: L * f, aPhase: phase, aAccum: 0.4 })
    stats.threads++
    return true
  }
  const hangFrom = (V, count) => {
    let made = 0
    for (let k = 0; k < count * 4 && made < count; k++) {
      const i = indexAt(V, pickT(V))
      const a = (rnd() - 0.5) * 1.6
      const b = -Math.sqrt(Math.max(0, 1 - a * a)) * (0.7 + 0.25 * rnd())
      const d = local(V, i, a, b * 0.6)
      if (rnd() > 0.3 + 0.7 * d) continue
      if (hangAt(place(V, i, a, b), d)) made++
    }
  }

  // --- Deposits where it meets the ground: embedded domes and low plates across its spread, most at its axis and
  // where it is lowest, thinning out round it.
  const deposit = (V, scale = 1) => {
    for (let i = 0; i < V.n; i += 2) {
      if (V.h[i] > 0.75) continue
      const amount = (0.75 - V.h[i]) / 0.75
      const many = Math.round(amount * V.rH[i] * 1.6 * scale + rnd() * 0.6)
      for (let k = 0; k < many; k++) {
        const a = (rnd() * 2 - 1) * 1.2
        const along = (rnd() - 0.5) * 0.4
        const x = V.ax[i][0] + V.A[i][0] * a * V.rH[i] + V.T[i][0] * along
        const z = V.ax[i][2] + V.A[i][2] * a * V.rH[i] + V.T[i][2] * along
        const g = ground(x, z)
        if (g < input.waterY + 0.01) continue
        const rb = (0.08 + 0.22 * rnd()) * (1 - 0.45 * Math.abs(a) / 1.2) * (0.55 + 0.6 * amount) * Math.sqrt(scale)
        if (nearFoot(x, z) < 0.8 + rb || input.nearJoin(x, z) < 0.35 + rb) continue
        dome(bands, [x, g - 0.02, z], rb, rb * (0.3 + 0.35 * rnd()), { aAlong: rnd() * 50, aAge: 0.06, aAccum: 0.35 })
        stats.domes++
        if (rnd() < 0.45) {
          const ang = rnd() * 6.28
          const out = [Math.cos(ang), 0.06, Math.sin(ang)]
          lamina(films, [x, g + 0.02, z], out, norm(cross(out, UP)), rb * (1.4 + rnd()), 2.2 + 2.4 * rnd(), rnd, { aAccum: 0.4, aPhase: ang })
          stats.laminae++
        }
      }
    }
  }

  // --- Its underside: laminae accumulated on the volume's lower surface, overlapping like layers laid on layers,
  // 1–3 deep as it is dense, larger where it is dense, along its flow but turned every way; its top stays open.
  const underside = (V, scale = 1) => {
    let owed = 0
    const seed = rnd() * 100
    // Bellies: where it sags (lumps along and across it, to different depths), it is denser; holes where it is open.
    const belly = (t, a) => Math.max(0, fbm(n2, t * 0.32 + a * 0.55 + seed, 2.7, 2))
    const open = (t, a) => fbm(n2, t * 0.6 + seed + 40, a * 1.3 + 8.1, 2)
    for (let i = 0; i < V.n; i++) {
      // (Where it thins out, only its membranes continue: no laminae left floating alone.)
      if (V.dens[i] < 0.3) continue
      const fanArea = 0.11 * scale * scale
      const low = 1 + 0.9 * (1 - Math.min(1, Math.max(0, (V.h[i] - 0.3) / 1.2)))
      owed += ((Math.PI * V.rH[i] * 0.1) / fanArea) * (P.undersideRate ?? 0.8) * Math.pow(V.dens[i], 0.8) * low
      while (owed >= 1) {
        owed -= 1
        const a = (rnd() * 2 - 1) * 0.97
        const bl = belly(V.s[i], a)
        const d = clamp(V.dens[i] * (0.65 + 0.7 * bl), 0, 1)
        if (open(V.s[i], a) < -0.34 + 0.2 * bl) continue
        const hi = Math.min(1, Math.max(0, (V.h[i] - 0.6) / 1.0))
        const sag = 1 + 0.9 * bl * (P.sag ?? 1) * hi
        const layers = 1 + Math.floor(rnd() * (0.6 + 2.2 * d))
        for (let k = 0; k < layers; k++) {
          const depth = (0.98 - 0.13 * k - 0.05 * rnd()) * sag
          const b = -Math.sqrt(Math.max(0, 1 - a * a)) * depth
          const p = place(V, clamp(i + Math.floor((rnd() - 0.5) * 3), 0, V.n - 1), a, b)
          const hp = p[1] - ground(p[0], p[2])
          if (hp < 0.1) continue
          // (Low down they lie flatter, layers laid on the ground: its deposits continue up into it.)
          const flat = 1 - Math.min(1, Math.max(0, (hp - 0.1) / 0.8))
          const nrm = norm(addS([0, 1, 2].map((q) => V.A[i][q] * (a / V.rH[i]) + V.U[i][q] * (b / V.rV[i])), [0, -1, 0], 3 * flat))
          const th = rnd() * Math.PI * 2
          const tp = norm(sub(V.T[i], addS([0, 0, 0], nrm, dot(V.T[i], nrm))))
          const out = norm(addS(addS([0, 0, 0], tp, Math.cos(th)), cross(nrm, tp), Math.sin(th)))
          const side = norm(cross(nrm, out))
          const R = (0.2 + 0.32 * rnd()) * (0.6 + 0.6 * d) * scale * (1 - 0.15 * k)
          if (!clear(p, R)) continue
          if (inRefine(p)) {
            skip(5)
            gathered.push({ p, nrm, out, d, R })
          } else lamina(films, p, out, side, R, 1.5 + 1.7 * rnd(), rnd, { aAccum: d * 0.6, aPhase: rnd() * 6.28 })
          stats.underside++
        }
      }
    }
  }

  // --- A whole accretion: its membranes (a few broad, many narrow, as many as it is massive), what accretes on them,
  // what hangs from it, and its deposits.
  const accretion = (V, { maturity = 1, broad = 0 } = {}) => {
    const scale = 0.55 + 0.45 * maturity
    const many = Math.round(V.mass * (P.membraneRate ?? 6) * maturity)
    const made = []
    for (let k = 0; k < broad; k++) for (let tries = 0; tries < 6; tries++) {
      const m = membrane(V, true, scale)
      if (m) {
        made.push([m, true])
        break
      }
    }
    for (let k = 0; k < many; k++) for (let tries = 0; tries < 4; tries++) {
      const m = membrane(V, false, scale)
      if (m) {
        made.push([m, false])
        break
      }
    }
    for (const [m, isBroad] of made) accrete(m, (P.laminaRate ?? 0.12) * (isBroad ? 1.4 : 1) * mix(0.5, 1, maturity), scale)
    underside(V, scale)
    hangFrom(V, Math.round(V.mass * (P.hangRate ?? 1.2) * maturity))
    deposit(V, scale)
  }

  const volumes = (P.volumes ?? []).map(volume)
  for (const V of volumes) accretion(V, { broad: V.spec.broad ?? 0 })

  // --- The refined section's units: the fans gathered there become units of layered shells, each where they were
  // densest, its size and its layers from how many it gathers and how dense it was; each layer turned a little
  // further, so neighbouring units overlap and interlock; granules caught between its layers; quieter stretches
  // where a slow field says so.
  const unitAt = (p, nrm, out0, size, layers, d) => {
    const side0 = norm(cross(nrm, out0))
    const fan = (rndR() < 0.5 ? -1 : 1) * (0.45 + 0.4 * rndR())
    for (let k = 0; k < layers; k++) {
      // (Its first lamella the largest; the others smaller, fanning out at their own angles, a little apart.)
      const a = (rndR() - 0.5) * 0.6 + fan * (k - (layers - 1) / 2) * 0.8
      const o = norm([0, 1, 2].map((q) => out0[q] * Math.cos(a) + side0[q] * Math.sin(a)))
      const sd = norm(cross(nrm, o))
      const L = size * (k === 0 ? 1 : 0.45 + 0.4 * rndR())
      const W = L * (0.32 + 0.16 * rndR())
      const base = addS(addS(p, nrm, (0.05 + 0.03 * rndR()) * k * size), o, -0.1 * L)
      if (!clear(base, L)) continue
      shell(films, base, nrm, o, sd, L, W, 0.12 + 0.14 * rndR(), -(0.25 + 0.3 * rndR()), 0.14 + 0.08 * rndR(), rndR() * 6.28, { aAccum: d, aThick: k === 0 ? 0.2 : 0.08, aPhase: rndR() * 6.28 })
      stats.shells++
      // Granules caught along its rim, now and then.
      if (rndR() < 0.35 * d) {
        const g = 2 + Math.floor(3 * rndR())
        for (let q = 0; q < g; q++) {
          const f = 0.35 + 0.5 * rndR()
          const sgn = rndR() < 0.5 ? -1 : 1
          bead(fine, addS(addS(addS(base, o, f * L), sd, sgn * 0.3 * W * (0.4 + f)), nrm, 0.05 * L), 0.006 + 0.008 * rndR(), { aAccum: 0.9, aPhase: rndR() * 6.28 })
          stats.granules++
        }
      }
    }
  }
  if (gathered.length) {
    const used = new Array(gathered.length).fill(false)
    const order = gathered.map((_, i) => i).sort((a, b) => gathered[b].d - gathered[a].d)
    for (const i of order) {
      if (used[i]) continue
      const f = gathered[i]
      const reach = 0.3 + 0.28 * f.d
      let n = 0
      for (let j = 0; j < gathered.length; j++)
        if (!used[j] && length(sub(gathered[j].p, f.p)) < reach) {
          used[j] = true
          n++
        }
      const quiet = fbm(n2, f.p[0] * 0.45 + 50, f.p[2] * 0.45 + 50, 2)
      if (quiet < -0.3 && rndR() < 0.5) continue
      const layers = clamp(Math.round(2 + 0.5 * n + 2.2 * f.d + 1.5 * quiet), 2, 8)
      const size = (0.26 + 0.12 * Math.sqrt(n) + 0.22 * f.d) * (quiet < -0.3 ? 0.75 : 1)
      unitAt(f.p, f.nrm, f.out, size, layers, f.d)
      stats.units++
    }
  }

  // --- Younger, smaller accretions elsewhere: rooted at their colonies' edges where the actual residue lies, turned
  // toward their neighbours; their maturity from how much matter lies round them, against the central island's.
  const matterRound = (cols) => {
    let sum = 0
    for (const c of cols)
      for (let x = c.x - c.radius - 2; x <= c.x + c.radius + 2; x += 0.2)
        for (let z = c.z - c.radius - 2; z <= c.z + c.radius + 2; z += 0.2) if (Math.hypot(x - c.x, z - c.z) < c.radius + 2) sum += input.residue(x, z)
    return sum
  }
  const centralMatter = Math.max(1e-9, matterRound(input.colonies.filter((c) => (P.centralColonies ?? [4, 5, 7]).includes(c.index))))
  const young = []
  for (const R of P.regions ?? []) {
    const cols = input.colonies.filter((c) => R.colonies.includes(c.index))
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
        if (R.avoid && Math.hypot(x - R.avoid[0], z - R.avoid[1]) < R.avoid[2]) continue
        let v = 0
        for (let q = 0; q < 7; q++) v += input.residue(x + 0.35 * Math.cos(q * 0.9), z + 0.35 * Math.sin(q * 0.9))
        const side = R.toward ? Math.max(0, dot(norm([x - c.x, 0, z - c.z]), norm([R.toward[0] - c.x, 0, R.toward[1] - c.z]))) : 0.5
        cands.push({ x, z, score: v * (0.55 + 0.45 * side) })
      }
    cands.sort((a, b) => b.score - a.score)
    for (const cand of cands) {
      const d = R.toward ? norm([R.toward[0] - cand.x, 0, R.toward[1] - cand.z]) : [1, 0, 0]
      const reach = 1.6 + 2.6 * m
      const H = 0.7 + 1.6 * m
      const w = 0.35 + 0.5 * m
      const pt = (f, h, rh, rv, dn) => [cand.x + d[0] * reach * f, h, cand.z + d[2] * reach * f, rh, rv, dn]
      const spec = { id: R.name, pts: [pt(0, 0, w * 1.2, 0.1, 0.55), pt(0.3, H * 0.45, w, 0.25, 0.75), pt(0.65, H * 0.9, w * 0.9, 0.3, 0.7), pt(1, H, w * 0.45, 0.18, 0.3)] }
      // (Its low part clear of feet and joins, by its spread.)
      const ok = [0, 0.15, 0.3, 0.45].every((f) => {
        const x = cand.x + d[0] * reach * f
        const z = cand.z + d[2] * reach * f
        return nearFoot(x, z) > 0.9 + w && input.nearJoin(x, z) > 0.5 + w
      })
      if (!ok) continue
      accretion(volume(spec), { maturity: m })
      young.push({ region: R.name, maturity: +m.toFixed(2), root: [+cand.x.toFixed(2), +cand.z.toFixed(2)] })
      stats.young++
      break
    }
  }

  // What the visitor meets: every fourth band vertex below 2.4 m.
  const met = []
  for (let i = 0; i < bands.p.length; i += 12) {
    const x = bands.p[i]
    const y = bands.p[i + 1]
    const z = bands.p[i + 2]
    if (y - ground(x, z) < 2.4) met.push(x, y, z)
  }
  return {
    kind: 'accreted',
    speculative: true,
    bands: bands.out(),
    films: films.out(),
    fine: fine.out(),
    met: Float32Array.from(met),
    inputs: { volumes: volumes.map((V) => ({ id: V.id, length: +V.L.toFixed(1), mass: +V.mass.toFixed(2) })), young },
    stats: { ...stats, bands: bands.count, films: films.count, fine: fine.count },
  }
}
