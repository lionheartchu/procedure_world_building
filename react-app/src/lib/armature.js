import { fbm, makeSimplex2, mulberry32 } from './noise'

/**
 * C01, revised (docs/52-core-armature.md): the Core as a distributed armature, a SPECULATIVE historical formation.
 * Nothing in the simulation makes it or reads it. One grammar, at different maturities over the Habitat:
 *   - bands (macro): the connecting tissue's own material lifted into the air. Wide, thin, slowly turning bands of
 *     mineralised tissue, thin in their middle with a lip at each edge, rising from the ground (rooted as the veins
 *     are), dividing along their width and joining one another overhead. On the central island three gestures rise
 *     from five places, divide twice, join twice, and one reaches toward the arrival, its end free; on other land
 *     one or two young bands each
 *   - clusters (meso): laminae (fan-like sheets with lipped edges, in tiers: matter laid on matter) and pendants
 *     (stems hanging from the bands with laminae and beads gathered along them), most where bands divide and join
 *   - fine detail (micro): threads with beads, and granules where matter gathered
 * Where it stands comes from the actual island: the central composition (config) is set at real deposits and kept
 * clear of residents' feet and joins; elsewhere each young expression roots at the actual residue round its colonies
 * (their edges, where rings and downwind deposits lie), its maturity from how much matter lies there against the
 * central island. Its shapes, sizes and the history in its layers are invented.
 *
 * Out: three families of geometry (bands, films, fine), each { position, normal, index, attributes }; attributes
 * per vertex: aAlong (m along its member), aSide (across a band, -1..1), aThick (m), aAccum (gathered matter, 0..1),
 * aHang (m below where it hangs from), aSway (how free its edge is, 0..1), aPhase; and `met`, what the visitor meets.
 * The bands' normals are left to be computed from their faces.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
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
const DEG = Math.PI / 180

const ATTRS = ['aAlong', 'aSide', 'aThick', 'aAccum', 'aHang', 'aSway', 'aPhase', 'aAge']

/** One family's geometry, as it is built. */
export class Mesh {
  constructor() {
    this.p = []
    this.n = []
    this.i = []
    this.a = Object.fromEntries(ATTRS.map((k) => [k, []]))
    this.count = 0
  }
  v(p, n, at) {
    this.p.push(p[0], p[1], p[2])
    this.n.push(n[0], n[1], n[2])
    for (const k of ATTRS) this.a[k].push(at[k] ?? 0)
    return this.count++
  }
  t(a, b, c) {
    this.i.push(a, b, c)
  }
  out() {
    return {
      position: Float32Array.from(this.p),
      normal: Float32Array.from(this.n),
      index: Uint32Array.from(this.i),
      attributes: Object.fromEntries(ATTRS.map((k) => [k, Float32Array.from(this.a[k])])),
    }
  }
}

/**
 * A centripetal Catmull–Rom through control points (xyz), sampled about every `step` metres, carrying values given
 * at the control points (eased between them).
 */
export function curveWith(points, vals, step) {
  const pts = []
  const out = []
  const n = points.length
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(n - 1, i + 2)]
    const d = (a, b) => Math.max(1e-4, Math.sqrt(length(sub(a, b))))
    const t0 = 0
    const t1 = t0 + d(p0, p1)
    const t2 = t1 + d(p1, p2)
    const t3 = t2 + d(p2, p3)
    const m = Math.max(2, Math.ceil(length(sub(p2, p1)) / step))
    for (let s = 0; s < m; s++) {
      const t = mix(t1, t2, s / m)
      const lerp = (a, b, ta, tb) => {
        const w = (t - ta) / (tb - ta || 1)
        return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]
      }
      const A1 = lerp(p0, p1, t0, t1)
      const A2 = lerp(p1, p2, t1, t2)
      const A3 = lerp(p2, p3, t2, t3)
      pts.push(lerp(lerp(A1, A2, t0, t2), lerp(A2, A3, t1, t3), t1, t2))
      const u = smoothstep(0, 1, s / m)
      if (vals) out.push(vals[i].map((v, k) => mix(v, vals[i + 1][k], u)))
    }
  }
  pts.push(points[n - 1].slice())
  if (vals) out.push(vals[n - 1].slice())
  return { pts, vals: out }
}
const curveThrough = (points, step) => curveWith(points, null, step).pts

/** Frames along a curve (parallel transport): tangent, normal (as level as it can start), binormal. */
export function transport(pts) {
  const n = pts.length
  const T = []
  for (let i = 0; i < n; i++) T.push(norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])))
  const N = []
  const B = []
  let nn = cross(T[0], UP)
  if (length(nn) < 1e-3) nn = cross(T[0], [1, 0, 0])
  nn = norm(nn)
  for (let i = 0; i < n; i++) {
    nn = norm(addS(nn, T[i], -dot(nn, T[i])))
    N.push(nn)
    B.push(cross(T[i], nn))
  }
  return { T, N, B }
}

/**
 * A band along a curve: half width hw[i], turned tw[i] round its tangent, thin in its middle (`thin`) with a lip at
 * each edge (`lip`): rings of R points, aSide across it. `attrs(s, t, i)` gives its other attributes; a tip closes it.
 */
export function band(M, pts, hw, tw, thin, lip, attrs, { tip = false, R = 22, thick = null, rib = 0, cup = null } = {}) {
  const { T, N, B } = transport(pts)
  let total = 0
  for (let i = 1; i < pts.length; i++) total += length(sub(pts[i], pts[i - 1]))
  const rings = []
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) s += length(sub(pts[i], pts[i - 1]))
    const t = total ? s / total : 0
    const a = hw[i]
    const ct = Math.cos(tw[i])
    const st = Math.sin(tw[i])
    const W = [N[i][0] * ct + B[i][0] * st, N[i][1] * ct + B[i][1] * st, N[i][2] * ct + B[i][2] * st]
    const Q = [-N[i][0] * st + B[i][0] * ct, -N[i][1] * st + B[i][1] * ct, -N[i][2] * st + B[i][2] * ct]
    const at = attrs(s, t, i)
    const k0 = thick ? thick[i] : 1
    const lipHere = Math.min(lip * k0, a * 0.45)
    const thinHere = thin * k0
    const ring = []
    for (let k = 0; k < R; k++) {
      const u = (k / R) * Math.PI * 2
      const cu = Math.cos(u)
      const su = Math.sin(u)
      const x = Math.sign(cu) * Math.pow(Math.abs(cu), 0.55) * a
      const q = Math.abs(x) / a
      const b = thinHere + (lipHere - thinHere) * Math.pow(q, 6) + (Array.isArray(rib) ? rib[i] : rib) * k0 * Math.exp(-(q * q) / 0.03)
      const y = Math.sign(su) * Math.pow(Math.abs(su), 0.8) * b + (cup ? cup[i] * a * q * q : 0)
      ring.push(M.v(addS(addS(pts[i], W, x), Q, y), Q, { ...at, aSide: x / a, aThick: b }))
    }
    rings.push(ring)
  }
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < R; k++) {
      const a0 = rings[i][k]
      const a1 = rings[i][(k + 1) % R]
      const b0 = rings[i + 1][k]
      const b1 = rings[i + 1][(k + 1) % R]
      M.t(a0, b0, a1)
      M.t(a1, b0, b1)
    }
  if (tip) {
    const last = pts.length - 1
    const end = M.v(addS(pts[last], T[last], hw[last] * 0.5), T[last], { ...attrs(total, 1, last), aThick: thin })
    for (let k = 0; k < R; k++) M.t(rings[last][k], end, rings[last][(k + 1) % R])
  }
  return { pts, T, N, B, total }
}

/** A thin round tube along points (pendant stems, threads): radius r0 to r1, R sides, closed at its end. */
export function strand(M, pts, r0, r1, R, attrs) {
  if (pts.length < 2) return
  const { T, N, B } = transport(pts)
  let total = 0
  for (let i = 1; i < pts.length; i++) total += length(sub(pts[i], pts[i - 1]))
  const rings = []
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) s += length(sub(pts[i], pts[i - 1]))
    const t = total ? s / total : 0
    const r = mix(r0, r1, t)
    const at = attrs(s, t, i)
    const ring = []
    for (let k = 0; k < R; k++) {
      const u = (k / R) * Math.PI * 2
      const o = [N[i][0] * Math.cos(u) + B[i][0] * Math.sin(u), N[i][1] * Math.cos(u) + B[i][1] * Math.sin(u), N[i][2] * Math.cos(u) + B[i][2] * Math.sin(u)]
      ring.push(M.v(addS(pts[i], o, r), o, { ...at, aThick: r }))
    }
    rings.push(ring)
  }
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < R; k++) {
      M.t(rings[i][k], rings[i + 1][k], rings[i][(k + 1) % R])
      M.t(rings[i][(k + 1) % R], rings[i + 1][k], rings[i + 1][(k + 1) % R])
    }
  const last = pts.length - 1
  const end = M.v(addS(pts[last], T[last], r1), T[last], { ...attrs(total, 1, last), aThick: r1 })
  for (let k = 0; k < R; k++) M.t(rings[last][k], end, rings[last][(k + 1) % R])
}

/**
 * A lamina: a fan of sheet from a base point, spreading along `out` and `side`, cupped away from above, its edge
 * rippled and lipped (aSide is its radial share, so its edge can be drawn as a lip; aSway lets its edge flutter).
 */
export function lamina(M, base, out, side, R, span, rnd, at) {
  let w = norm(cross(out, side))
  if (w[1] > 0) w = [-w[0], -w[1], -w[2]]
  const nr = 6
  const na = Math.max(8, Math.round(span * 7))
  const ph = rnd() * 6.28
  const ph2 = rnd() * 6.28
  const cup = 0.15 + 0.25 * rnd()
  const idx = []
  for (let i = 0; i <= nr; i++) {
    const row = []
    for (let j = 0; j <= na; j++) {
      const al = (j / na - 0.5) * span
      const rr = (i / nr) * R * (1 + 0.14 * Math.sin(al * 4 + ph))
      const q = rr / R
      const lift = -cup * rr * q + 0.1 * R * Math.sin(al * 6 + ph2) * q * q
      const p = [
        base[0] + out[0] * rr * Math.cos(al) + side[0] * rr * Math.sin(al) + w[0] * lift,
        base[1] + out[1] * rr * Math.cos(al) + side[1] * rr * Math.sin(al) + w[1] * lift,
        base[2] + out[2] * rr * Math.cos(al) + side[2] * rr * Math.sin(al) + w[2] * lift,
      ]
      row.push(M.v(p, w, { ...at, aAlong: al * R, aSide: q, aSway: q, aThick: 0.004 }))
    }
    idx.push(row)
  }
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < na; j++) {
      M.t(idx[i][j], idx[i + 1][j], idx[i][j + 1])
      M.t(idx[i][j + 1], idx[i + 1][j], idx[i + 1][j + 1])
    }
}

/** A bead: a small sphere. */
export function bead(M, c, r, at) {
  const rings = 5
  const segs = 8
  const idx = []
  for (let i = 0; i <= rings; i++) {
    const v = (i / rings) * Math.PI
    const row = []
    for (let j = 0; j <= segs; j++) {
      const u = (j / segs) * Math.PI * 2
      const n = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]
      row.push(M.v(addS(c, n, r), n, { ...at, aThick: r }))
    }
    idx.push(row)
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segs; j++) {
      M.t(idx[i][j], idx[i + 1][j], idx[i][j + 1])
      M.t(idx[i][j + 1], idx[i + 1][j], idx[i + 1][j + 1])
    }
}

/** Where a member is, sampled for what grows on it: point, frame, half width, lip, turn, s, t. */
function stations(m, every) {
  const out = []
  let s = 0
  let next = every * 0.5
  for (let i = 1; i < m.pts.length; i++) {
    s += length(sub(m.pts[i], m.pts[i - 1]))
    if (s < next) continue
    next += every
    out.push({ p: m.pts[i], T: m.T[i], N: m.N[i], B: m.B[i], a: m.hw[i], b: m.lip, tw: m.tw[i], s, t: m.total ? s / m.total : 0 })
  }
  return out
}

/** A point on a band at angle psi round its section (0 its edge, pi/2 its face), and the outward direction there. */
function onSurface(st, psi) {
  const c = Math.cos(psi + st.tw)
  const sn = Math.sin(psi + st.tw)
  const o = norm([st.N[0] * c + st.B[0] * sn, st.N[1] * c + st.B[1] * sn, st.N[2] * c + st.B[2] * sn])
  const r = Math.abs(Math.cos(psi)) * st.a + Math.abs(Math.sin(psi)) * st.b
  return { p: addS(st.p, o, r * 0.95), o }
}

/** The section angle facing a world direction (e.g. down). */
function facing(st, dir) {
  return Math.atan2(dot(dir, st.B), dot(dir, st.N)) - st.tw
}

/**
 * Build the armature. `input`: { params, ground(x, z), residents, colonies, residue(x, z), nearJoin(x, z), waterY }.
 */
export function buildArmature(input) {
  const P = input.params
  const ground = input.ground
  const rnd = mulberry32(P.seed ?? 7)
  const n2 = makeSimplex2((P.seed ?? 7) + 3)
  const bands = new Mesh()
  const films = new Mesh()
  const fine = new Mesh()
  const members = []
  const nodes = []
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const nodeNear = (p) => nodes.reduce((m, q) => Math.max(m, Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / 0.55)), 0)

  // What heights are measured from: the ground, or (`waterBase`) the water where it is above the ground.
  const floorAt = (x, z) => (P.waterBase ? Math.max(ground(x, z), input.waterY) : ground(x, z))
  // A root lying on the ground from (x, z) along a heading in plan, curving a little and thinning to nothing; shortened
  // if it would come near a foot or a join (its width allowed for), left out if it still would.
  const groundRoot = (x0, z0, dir, len, w0, seed) => {
    const perp = [-dir[2], 0, dir[0]]
    const curl = (rnd() - 0.5) * 0.5
    for (let tries = 0; tries < 3; tries++, len *= 0.7) {
      const at = (f) => [x0 + dir[0] * len * f + perp[0] * curl * len * f * f, z0 + dir[2] * len * f + perp[2] * curl * len * f * f]
      const clear = [0.35, 0.7, 1].every((f) => {
        const [x, z] = at(f)
        const w = mix(w0, 0.02, f)
        return nearFoot(x, z) > 0.75 + w && input.nearJoin(x, z) > 0.45 + w
      })
      if (!clear) continue
      const rp = []
      for (let q = 0; q <= 8; q++) {
        const [x, z] = at(q / 8)
        rp.push([x, ground(x, z) + mix(0.07, -0.02, q / 8), z])
      }
      const curve = curveThrough(rp, 0.05)
      const m = curve.length
      band(bands, curve, curve.map((_, i) => mix(w0, 0.015, Math.pow(i / (m - 1), 0.45))), curve.map(() => 0), 0.012, 0.03, (s2) => ({ aAlong: s2 + seed + 40, aAccum: 0.15, aAge: 0 }), { tip: true, R: 14, rib: 0.02 })
      return true
    }
    return false
  }

  // --- A band: through its control points ([x, height above the ground, z, half width, turn in degrees]), with a
  // little wander of its own; where it meets the ground, rooted. With `follow`, its heights are eased along it above
  // the ground beneath (so what lies on the ground lies on it all along), not only at its points.
  const member = (spec, maturity, region) => {
    const follow = !!P.follow
    const ctrl = spec.pts.map((q) => [q[0], (follow ? 0 : ground(q[0], q[2])) + q[1], q[2]])
    const vals = spec.pts.map((q) => [q[3], q[4] * DEG])
    const { pts: rawH, vals: v } = curveWith(ctrl, vals, 0.05)
    const raw = follow ? rawH.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]]) : rawH
    const { N, B } = transport(raw)
    let total = 0
    for (let i = 1; i < raw.length; i++) total += length(sub(raw[i], raw[i - 1]))
    const seed = rnd() * 100
    let s = 0
    const pts = raw.map((p, i) => {
      if (i > 0) s += length(sub(raw[i], raw[i - 1]))
      const keep = smoothstep(0, 0.9, s) * smoothstep(0, 0.9, total - s)
      const wa = 0.12 * fbm(n2, s * 0.4 + seed, 1.7, 2) * keep
      const wb = 0.12 * fbm(n2, s * 0.4 + seed, 7.3, 2) * keep
      // (Where it lies on the ground, it wanders only along it.)
      const up = follow ? smoothstep(0.3, 0.9, rawH[i][1]) : 1
      return [p[0] + N[i][0] * wa + B[i][0] * wb, p[1] + (N[i][1] * wa + B[i][1] * wb) * up, p[2] + N[i][2] * wa + B[i][2] * wb]
    })
    s = 0
    const hw = v.map((q, i) => {
      if (i > 0) s += length(sub(raw[i], raw[i - 1]))
      return q[0] * (1 + 0.12 * fbm(n2, s * 0.8 + seed, 3.1, 2))
    })
    const tw = v.map((q) => q[1])
    const thin = spec.thin ?? 0.014
    const lip = spec.lip ?? 0.04
    const heights = pts.map((p) => p[1] - floorAt(p[0], p[2]))
    const thick = heights.map((h) => mix(2.1, 1.0, smoothstep(0.2, 2.6, h)))
    const m = band(
      bands,
      pts,
      hw,
      tw,
      thin,
      lip,
      (s2, t, i) => ({ aAlong: s2 + seed, aAge: smoothstep(0.1, 3.4, heights[i]), aAccum: Math.min(1, nodeNear(pts[i]) + 0.3 * Math.max(0, fbm(n2, s2 * 0.6 + seed, 5.5, 2))), aPhase: seed }),
      { tip: !!spec.tip, thick, rib: P.lyingRib ? heights.map((h) => P.lyingRib * (1 - smoothstep(0.15, 0.9, h))) : 0 },
    )
    Object.assign(m, { hw, tw, lip, spec, maturity, region })
    members.push(m)
    // Rooted: where it meets the ground (either end), its band splays into thinner bands lying on it, as the veins'
    // roots do: at random, or as given (`roots: { start, end }`, each [[turn from straight on in degrees, length in m,
    // share of its width]]). Along what lies on the ground, side roots may leave it (`sideRoots`: [[m along it, turn
    // from its heading in degrees, length, share of its width]]).
    const ends = []
    const last = raw.length - 1
    const away = (i, j) => norm([raw[i][0] - raw[j][0], 0, raw[i][2] - raw[j][2]])
    if (spec.pts[0][1] < 0) ends.push({ base: ctrl[0], w: hw[0], out: away(0, Math.min(last, 10)), given: spec.roots?.start })
    if (spec.pts[spec.pts.length - 1][1] < 0) ends.push({ base: ctrl[ctrl.length - 1], w: hw[last], out: away(last, Math.max(0, last - 10)), given: spec.roots?.end })
    const turned = (d, deg) => [d[0] * Math.cos(deg * DEG) - d[2] * Math.sin(deg * DEG), 0, d[0] * Math.sin(deg * DEG) + d[2] * Math.cos(deg * DEG)]
    for (const { base, w: wEnd, out, given } of ends) {
      if (given) {
        for (const [deg, len, share] of given) groundRoot(base[0], base[2], turned(out, deg), len, wEnd * share, seed)
        continue
      }
      const many = 2 + Math.round(rnd() * 2)
      for (let k = 0; k < many; k++) {
        const len = (0.5 + 0.9 * rnd()) * (0.6 + 0.6 * maturity)
        // (Following the ground, its roots are kept clear by their width too.)
        if (follow) {
          const a0 = rnd() * Math.PI * 2
          groundRoot(base[0], base[2], [Math.cos(a0), 0, Math.sin(a0)], len, wEnd * 0.5, seed)
          continue
        }
        let ang = null
        for (let tries = 0; tries < 10 && ang === null; tries++) {
          const a0 = rnd() * Math.PI * 2
          const ok = [0.5, 1].every((f) => {
            const x = base[0] + Math.cos(a0) * len * f
            const z = base[2] + Math.sin(a0) * len * f
            return nearFoot(x, z) > 0.75 && input.nearJoin(x, z) > 0.45
          })
          if (ok) ang = a0
        }
        if (ang === null) continue
        const rp = []
        for (let q = 0; q <= 6; q++) {
          const f = q / 6
          const x = base[0] + Math.cos(ang + 0.5 * f * (rnd() - 0.5)) * len * f
          const z = base[2] + Math.sin(ang + 0.5 * f * (rnd() - 0.5)) * len * f
          rp.push([x, ground(x, z) + mix(0.1, -0.03, f), z])
        }
        const curve = curveThrough(rp, 0.05)
        const h0 = wEnd * 0.5
        band(bands, curve, curve.map((_, i) => mix(h0, 0.02, i / (curve.length - 1))), curve.map(() => 0), 0.012, 0.03, (s2) => ({ aAlong: s2 + seed + 40, aAccum: 0.15, aAge: 0 }), { tip: true, R: 14 })
      }
    }
    if (spec.sideRoots) {
      let acc = 0
      let i = 0
      for (const [at, deg, len, share] of [...spec.sideRoots].sort((p, q) => p[0] - q[0])) {
        while (i < last && acc < at) acc += length(sub(raw[i + 1], raw[i++]))
        const heading = away(Math.min(last, i + 2), Math.max(0, i - 2))
        const dir = turned(heading, deg)
        groundRoot(raw[i][0] + dir[0] * hw[i] * 0.5, raw[i][2] + dir[2] * hw[i] * 0.5, dir, len, hw[i] * share, seed)
      }
    }
    return m
  }

  // The central composition: its nodes (where bands divide and join), then its bands.
  const C = P.central
  for (const q of Object.values(C.nodes)) nodes.push([q[0], floorAt(q[0], q[2]) + q[1], q[2]])
  const central = C.bands.map((spec) => member(spec, 1, 'central'))

  // Overhead, the central bands branch: where they are high, a few branches leave them along their width, fan out
  // and either join another band (closing a loop overhead) or end free, curling down. Where they leave and join,
  // matter gathers (nodes).
  const nearestOn = (p, skip) => {
    let best = null
    for (const m of central) {
      if (m === skip) continue
      for (let i = 0; i < m.pts.length; i += 3) {
        const d = length(sub(m.pts[i], p))
        if (!best || d < best.d) best = { d, m, i }
      }
    }
    return best
  }
  let nBranch = 0
  for (const m of central) {
    const high = stations(m, 0.4).filter((st) => st.p[1] - ground(st.p[0], st.p[2]) > (C.branchFrom ?? 2.7) && st.t > 0.18 && st.t < 0.82)
    const picks = []
    for (const st of high) if (!picks.some((q) => Math.abs(q.s - st.s) < 2.2) && rnd() < 0.32) picks.push(st)
    for (const st of picks.slice(0, C.branchesEach ?? 3)) {
      const side = rnd() < 0.5 ? 1 : -1
      const W = norm([st.N[0] * Math.cos(st.tw) + st.B[0] * Math.sin(st.tw), st.N[1] * Math.cos(st.tw) + st.B[1] * Math.sin(st.tw), st.N[2] * Math.cos(st.tw) + st.B[2] * Math.sin(st.tw)])
      const start = addS(st.p, W, side * st.a * 0.45)
      // Its heading: the band's own, turned 30–65 degrees in plan, a little up or down.
      const ang = side * (0.52 + 0.6 * rnd())
      const tx = st.T[0] * Math.cos(ang) - st.T[2] * Math.sin(ang)
      const tz = st.T[0] * Math.sin(ang) + st.T[2] * Math.cos(ang)
      const dir = norm([tx, 0, tz])
      const len = 1.8 + 2.6 * rnd()
      const lift = (rnd() - 0.4) * 0.6
      const pts = []
      for (let k = 0; k <= 4; k++) {
        const f = k / 4
        const bend = Math.sin(f * Math.PI) * (rnd() - 0.5) * 0.8
        pts.push([start[0] + dir[0] * len * f - dir[2] * bend, start[1] + lift * f - 0.35 * f * f, start[2] + dir[2] * len * f + dir[0] * bend])
      }
      // Join another band if its end comes near one; else end free, curling down.
      const to = nearestOn(pts[4], m)
      const joins = to && to.d < 1.6
      if (joins) {
        pts[4] = to.m.pts[to.i].slice()
        nodes.push(pts[4].slice())
      } else pts.push(addS(pts[4], [dir[0] * 0.35, -0.45, dir[2] * 0.35], 1))
      nodes.push(start.slice())
      const hw0 = st.a * 0.5
      const tw0 = st.tw / DEG
      const spec = {
        pts: pts.map((q, k) => {
          const f = k / (pts.length - 1)
          const h = Math.max(1.9, q[1] - ground(q[0], q[2]))
          return [q[0], h, q[2], joins ? mix(hw0, hw0 * 0.75, f) : mix(hw0, 0.05, Math.pow(f, 1.3)), tw0 + (rnd() - 0.5) * 120 * f]
        }),
        tip: !joins,
        lip: 0.035,
      }
      member(spec, 1, 'central')
      nBranch++
    }
  }

  // Reeds: groups of slender upright stalks of the same tissue round its ground origins and at its edges.
  let nReed = 0
  const reed = (x, z, H, lean, seedR) => {
    const g0 = ground(x, z)
    const L = H
    const pts = []
    for (let q = 0; q <= 10; q++) {
      const f = q / 10
      pts.push([x + lean[0] * L * f * f, g0 - 0.15 + L * f, z + lean[1] * L * f * f])
    }
    const curve = curveThrough(pts, 0.05)
    const n = curve.length
    const w0 = 0.035 + 0.025 * rnd()
    band(
      bands,
      curve,
      curve.map((_, i) => mix(w0, 0.006, Math.pow(i / (n - 1), 1.3))),
      curve.map((_, i) => seedR + (i / (n - 1)) * 1.6),
      0.006,
      0.014,
      (s2, t) => ({ aAlong: s2 + seedR * 10, aAge: t, aAccum: 0.1, aSway: t * t * 0.9, aPhase: seedR }),
      { tip: true, R: 10 },
    )
    nReed++
  }
  for (const [cx, cz, many, tallest] of C.reeds ?? []) {
    let made = 0
    for (let k = 0; k < many * 4 && made < many; k++) {
      const x = cx + (rnd() - 0.5) * 1.6
      const z = cz + (rnd() - 0.5) * 1.6
      if (ground(x, z) < input.waterY - 0.08 || nearFoot(x, z) < 1.0 || input.nearJoin(x, z) < 0.6) continue
      reed(x, z, tallest * (0.45 + 0.55 * rnd()), [(rnd() - 0.5) * 0.25 + 0.06, (rnd() - 0.5) * 0.25], rnd() * 6.28)
      made++
    }
  }

  // The younger expressions elsewhere: one or two bands each, rooted at their colonies' edges where the actual
  // residue lies, preferring the side toward their neighbours, their low parts clear of feet and joins; their maturity
  // from how much matter lies round their colonies, against the central island's.
  const matterRound = (cols) => {
    let sum = 0
    for (const c of cols)
      for (let x = c.x - c.radius - 2; x <= c.x + c.radius + 2; x += 0.2)
        for (let z = c.z - c.radius - 2; z <= c.z + c.radius + 2; z += 0.2) if (Math.hypot(x - c.x, z - c.z) < c.radius + 2) sum += input.residue(x, z)
    return sum
  }
  const centralMatter = Math.max(1e-9, matterRound(input.colonies.filter((c) => (P.centralColonies ?? [4, 5, 7]).includes(c.index))))
  const clearPath = (ctrl) => {
    const curve = curveThrough(ctrl.map((q) => [q[0], ground(q[0], q[2]) + q[1], q[2]]), 0.1)
    // (Its centre line, so a band's width is allowed for.)
    return curve.every((q) => q[1] - ground(q[0], q[2]) > 1.1 || (nearFoot(q[0], q[2]) > 1.25 && input.nearJoin(q[0], q[2]) > 0.75))
  }
  const young = []
  for (const R of P.regions) {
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
        if (ground(x, z) < input.waterY + 0.04 || nearFoot(x, z) < 1.1 || input.nearJoin(x, z) < 0.7) continue
        if (R.avoid && Math.hypot(x - R.avoid[0], z - R.avoid[1]) < R.avoid[2]) continue
        let v = 0
        for (let q = 0; q < 7; q++) v += input.residue(x + 0.35 * Math.cos(q * 0.9), z + 0.35 * Math.sin(q * 0.9))
        const side = R.toward ? Math.max(0, dot(norm([x - c.x, 0, z - c.z]), norm([R.toward[0] - c.x, 0, R.toward[1] - c.z]))) : 0.5
        cands.push({ x, z, score: v * (0.55 + 0.45 * side) })
      }
    cands.sort((a, b) => b.score - a.score)
    const count = m > 0.42 ? 2 : 1
    const placed = []
    for (const cand of cands) {
      if (placed.length >= count) break
      if (placed.some((q) => Math.hypot(q.x - cand.x, q.z - cand.z) < 1.4)) continue
      const k = placed.length
      const toward = R.toward ? norm([R.toward[0] - cand.x, 0, R.toward[1] - cand.z]) : [1, 0, 0]
      // (Early accretion: a ribbon rising low out of the ground and ending free, not yet arching back to it.)
      const H = (0.45 + 1.6 * m) * (k ? 0.8 : 1)
      const reach = (0.9 + 2.4 * m) * (k ? 0.8 : 1)
      const d = norm([toward[0] + (rnd() - 0.5) * 0.7, 0, toward[2] + (rnd() - 0.5) * 0.7])
      const w0 = 0.14 + 0.24 * m
      const t0 = (rnd() - 0.5) * 40
      const pts = [
        [cand.x, -0.3, cand.z, w0 * 1.1, t0],
        [cand.x + d[0] * 0.15, 0.45 * H, cand.z + d[2] * 0.15, w0, t0 + 30],
        [cand.x + d[0] * reach * 0.4, 0.95 * H, cand.z + d[2] * reach * 0.4, w0 * 0.8, t0 + 75],
        [cand.x + d[0] * reach * 0.78, 1.0 * H, cand.z + d[2] * reach * 0.78, w0 * 0.55, t0 + 110],
        [cand.x + d[0] * reach + d[2] * 0.25, 1.12 * H, cand.z + d[2] * reach - d[0] * 0.25, w0 * 0.3, t0 + 160],
      ]
      if (!clearPath(pts)) continue
      placed.push(cand)
      member({ pts, tip: true, lip: 0.03 }, m, R.name)
      for (let r = 0; r < Math.round(2 + 4 * m); r++) {
        const x = cand.x + (rnd() - 0.5) * 1.4
        const z = cand.z + (rnd() - 0.5) * 1.4
        if (ground(x, z) < input.waterY - 0.05 || nearFoot(x, z) < 1.0 || input.nearJoin(x, z) < 0.6) continue
        reed(x, z, (0.5 + 1.6 * m) * (0.5 + 0.5 * rnd()), [(rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.25], rnd() * 6.28)
      }
      young.push({ region: R.name, maturity: +m.toFixed(2), root: [+cand.x.toFixed(2), +cand.z.toFixed(2)], height: +H.toFixed(2) })
    }
  }

  // --- What grows on the bands: laminae in tiers, pendants, threads and granules; most where bands divide and join,
  // and as much as each is mature.
  let nLam = 0
  let nPend = 0
  let nThread = 0
  for (const m of members) {
    const mat = m.maturity
    for (const st of stations(m, 0.09)) {
      const h = st.p[1] - ground(st.p[0], st.p[2])
      const near = nodeNear(st.p)
      if (h < 0.12) continue
      const phase = rnd() * 6.28
      // Laminae, in tiers, from its edges and its lower face: larger and more where bands meet; a few at its foot.
      if (rnd() < mat * (0.012 + 0.3 * Math.pow(near, 1.3) + (h > 2.6 ? 0.02 : 0) + (h < 0.8 ? 0.04 : 0))) {
        const edge = rnd() < 0.6
        const psi = edge ? (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.5 : facing(st, [0, -1, 0]) + (rnd() - 0.5) * 0.8
        const tiers = 1 + Math.floor(rnd() * (1.2 + 2.0 * near))
        const R0 = (0.12 + 0.3 * rnd()) * (0.6 + 1.0 * near) * (0.6 + 0.4 * mat)
        for (let k = 0; k < tiers; k++) {
          const sp = onSurface(st, psi + (rnd() - 0.5) * 0.25)
          lamina(films, addS(sp.p, st.T, (k - tiers / 2) * 0.05), sp.o, st.T, R0 * (1 - 0.14 * k), 1.2 + 1.5 * rnd(), rnd, { aPhase: phase + k, aAccum: near })
          nLam++
        }
      }
      // Pendants: stems hanging from its lower face where it is high, laminae and beads gathered along their lower
      // parts (an elongated hanging cluster), more where bands meet.
      const room = h - 1.45
      if (room > 0.35 && rnd() < mat * (0.004 + 0.05 * Math.pow(near, 1.2) + (m.spec.tip && m.region === 'central' && st.t > 0.6 ? 0.04 : 0))) {
        const sp = onSurface(st, facing(st, [0, -1, 0]))
        const L = Math.min(room, 0.45 + 1.25 * rnd() * (0.5 + 0.5 * near))
        const curl = rnd() * 6.28
        const pts = []
        for (let q = 0; q <= 12; q++) {
          const f = q / 12
          pts.push([sp.p[0] + Math.cos(curl + f * 2.5) * 0.05 * f, sp.p[1] - L * f, sp.p[2] + Math.sin(curl + f * 2.5) * 0.05 * f])
        }
        strand(fine, pts, 0.016, 0.005, 6, (s2) => ({ aAlong: s2, aHang: s2, aPhase: phase }))
        const many = Math.round((5 + 14 * rnd()) * (0.5 + 0.7 * near))
        for (let k = 0; k < many; k++) {
          const f = 0.3 + 0.7 * Math.pow(rnd(), 0.7)
          const at = pts[Math.min(11, Math.floor(f * 12))]
          const ang = rnd() * 6.28
          const outd = norm([Math.cos(ang), -0.35 - 0.4 * rnd(), Math.sin(ang)])
          if (rnd() < 0.85) {
            lamina(films, at, outd, norm(cross(outd, UP)), (0.08 + 0.16 * rnd()) * (1.2 - 0.5 * f), 1.5 + 1.6 * rnd(), rnd, { aHang: f * L, aPhase: phase, aAccum: 0.5 + 0.5 * near })
            nLam++
          } else bead(fine, addS(at, outd, 0.03), 0.011 + 0.014 * rnd(), { aHang: f * L, aPhase: phase, aAccum: 0.8 })
        }
        nPend++
      }
      // Threads: fine filaments with beads, from its lower face.
      if (h > 1.7 && rnd() < mat * (0.005 + 0.04 * near)) {
        const sp = onSurface(st, facing(st, [0, -1, 0]) + (rnd() - 0.5) * 1.2)
        const L = Math.min(h - 1.4, 0.15 + 0.8 * rnd())
        if (L > 0.1) {
          const curve = curveThrough([sp.p, addS(sp.p, [0, -1, 0], L * 0.5), addS(sp.p, [0.02 * (rnd() - 0.5), -1, 0.02 * (rnd() - 0.5)], L)], 0.04)
          strand(fine, curve, 0.0028, 0.0018, 3, (s2) => ({ aAlong: s2, aHang: s2, aPhase: phase }))
          for (let f = 0.15 + 0.2 * rnd(); f < 1; f += 0.12 + 0.25 * rnd()) bead(fine, addS(sp.p, [0, -1, 0], L * f), 0.005 + 0.008 * rnd(), { aHang: L * f, aPhase: phase, aAccum: 0.4 })
          nThread++
        }
      }
      // Granules: matter gathered on its faces where bands meet.
      if (near > 0.25 && rnd() < mat * 0.45 * near) {
        const sp = onSurface(st, (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2) + (rnd() - 0.5) * 0.6)
        bead(fine, sp.p, 0.008 + 0.02 * rnd() * near, { aAccum: 0.9, aPhase: phase })
      }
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
    speculative: true,
    bands: bands.out(),
    films: films.out(),
    fine: fine.out(),
    met: Float32Array.from(met),
    inputs: { young, nodes: nodes.map((q) => q.map((v) => +v.toFixed(2))) },
    stats: { bands: bands.count, films: films.count, fine: fine.count, laminae: nLam, pendants: nPend, threads: nThread, reeds: nReed, branches: nBranch, members: members.length },
  }
}
