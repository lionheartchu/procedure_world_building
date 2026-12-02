import { surfaceNets } from './isosurface'
import { fbm, makeSimplex2, mulberry32 } from './noise'

/**
 * C01 (docs/51-core-spatial-morphology.md): the Core as an accumulated place, three spatial studies. Each builds
 * one HYPOTHETICAL formation, off the page's thread (lib/coreSiteWorker.js), as a signed distance field over the
 * actual island the page passes: its terrain, residents' feet, the colonies, the joins and cords, and (terraces) the
 * residue at arrival. Where it stands, what it keeps clear and what it follows come from those; its heights, layers
 * and erosion are invented. Nothing in the simulation makes it, and nothing reads it.
 *
 *   - strata     a drift ridge of tilted, folded layers across the island downwind of colonies 4 and 5 (the air
 *                moves mostly toward +x), steep where the layers are cut (its scarp) and stepped where they are not,
 *                with a cleft where the actual 5–7 cord crosses it, an arch near its north headland and blocks fallen
 *                into the shallows
 *   - sanctuary  a rampart round two colonies whose layers step inward as they rise (corbelled, as wind-laid
 *                cornices grow), leaving each court open to the sky and closing as a vault over their shared cord;
 *                open where cords leave, and toward the shore
 *   - terraces   rimstone terraces over the island from the residue at arrival (rings round residents' feet become
 *                pool rims) and the joins' use, stepping down toward the shores, and rising to a field of shingled
 *                plates where both colonies' halos and their cord overlap; feet kept low and joins kept clear
 *
 * Out: its mesh (world metres: position, normal, index), its volume (RGBA half floats: R age 0 oldest .. 1 newest,
 * G layer coordinate (band k + how far through it), B height above the ground (m), A inside) and its bands (the
 * table lib/coreSiteMaterial.js reads), with what it was built from.
 */

export const CORE_SITE = { cell: 0.06, vox: 0.075 }

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return mix(b, a, h) - k * h * (1 - h)
}
const smax = (a, b, k) => -smin(-a, -b, k)

/** The ground, bilinear over the grid the page sampled (world heights). */
function groundOf({ x0, z0, dx, nx, nz, h }) {
  return (x, z) => {
    const fi = clamp((x - x0) / dx, 0, nx - 1.001)
    const fj = clamp((z - z0) / dx, 0, nz - 1.001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const v = fj - j
    const o = j * nx + i
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + nx] * (1 - u) + h[o + nx + 1] * u) * v
  }
}

/** A 2D field sampled once on a grid (`comps` values a cell, filled by `fill(x, z, out)`), read back bilinear. */
function grid2(x0, z0, x1, z1, d, comps, fill) {
  const nx = Math.ceil((x1 - x0) / d) + 1
  const nz = Math.ceil((z1 - z0) / d) + 1
  const v = new Float32Array(nx * nz * comps)
  const out = new Float32Array(comps)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      fill(x0 + i * d, z0 + j * d, out)
      for (let c = 0; c < comps; c++) v[(j * nx + i) * comps + c] = out[c]
    }
  const res = new Float32Array(comps)
  return (x, z) => {
    const fi = clamp((x - x0) / d, 0, nx - 1.001)
    const fj = clamp((z - z0) / d, 0, nz - 1.001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const w = fj - j
    const o = (j * nx + i) * comps
    const o2 = o + nx * comps
    for (let c = 0; c < comps; c++) res[c] = (v[o + c] * (1 - u) + v[o + comps + c] * u) * (1 - w) + (v[o2 + c] * (1 - u) + v[o2 + comps + c] * u) * w
    return res
  }
}

/** A separable Gaussian blur of a grid, sigma in cells. */
function blur(src, nx, nz, sigma) {
  const r = Math.max(1, Math.ceil(sigma * 2.5))
  const k = new Float32Array(2 * r + 1)
  let s = 0
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma))
  for (let i = 0; i < k.length; i++) k[i] /= s
  const tmp = new Float32Array(src.length)
  const out = new Float32Array(src.length)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      let a = 0
      for (let q = -r; q <= r; q++) a += src[j * nx + clamp(i + q, 0, nx - 1)] * k[q + r]
      tmp[j * nx + i] = a
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      let a = 0
      for (let q = -r; q <= r; q++) a += tmp[clamp(j + q, 0, nz - 1) * nx + i] * k[q + r]
      out[j * nx + i] = a
    }
  return out
}

/** A polyline ([x, z] points) through Catmull–Rom, resampled about every `step` metres. */
function smoothPath(points, step) {
  const out = []
  const n = points.length
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(n - 1, i + 2)]
    const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let s = 0; s < m; s++) {
      const t = s / m
      const t2 = t * t
      const t3 = t2 * t
      const c = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3)
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push(points[n - 1])
  return out
}

/**
 * Along a path and across it: `at(x, z)` gives the distance along it (a, m; below 0 before its start and past its
 * length beyond its end, its ends running on along their tangents) and across it (u, m; + to its right).
 */
function pathFrame(path) {
  const segs = []
  let a = 0
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i]
    const [bx, bz] = path[i + 1]
    const len = Math.hypot(bx - ax, bz - az)
    segs.push({ ax, az, tx: (bx - ax) / len, tz: (bz - az) / len, len, a0: a })
    a += len
  }
  return {
    L: a,
    at(x, z, out) {
      let best = Infinity
      for (let s = 0; s < segs.length; s++) {
        const g = segs[s]
        let t = (x - g.ax) * g.tx + (z - g.az) * g.tz
        if (s > 0) t = Math.max(t, 0)
        if (s < segs.length - 1) t = Math.min(t, g.len)
        const px = g.ax + g.tx * t
        const pz = g.az + g.tz * t
        const d2 = (x - px) ** 2 + (z - pz) ** 2
        if (d2 < best) {
          best = d2
          out[0] = g.a0 + t
          out[1] = (x - g.ax) * g.tz - (z - g.az) * g.tx
        }
      }
    },
  }
}

/** Where a cord (its points, xyz) crosses a path ([x, z]), with the cord's direction there; null if it does not. */
function crossingOf(path, pts) {
  if (!pts) return null
  const n = pts.length / 3
  for (let i = 0; i < n - 1; i++) {
    const ax = pts[i * 3]
    const az = pts[i * 3 + 2]
    const bx = pts[i * 3 + 3]
    const bz = pts[i * 3 + 5]
    for (let k = 0; k < path.length - 1; k++) {
      const [cx, cz] = path[k]
      const [dx, dz] = path[k + 1]
      const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx)
      if (Math.abs(den) < 1e-9) continue
      const s = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den
      const t = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den
      if (s < 0 || s > 1 || t < 0 || t > 1) continue
      // (Its direction over a few points either side, so a kink does not turn the cleft.)
      const i0 = Math.max(0, i - 2)
      const i1 = Math.min(n - 1, i + 3)
      const ex = pts[i1 * 3] - pts[i0 * 3]
      const ez = pts[i1 * 3 + 2] - pts[i0 * 3 + 2]
      const el = Math.hypot(ex, ez)
      return { x: ax + (bx - ax) * s, z: az + (bz - az) * s, dx: ex / el, dz: ez / el }
    }
  }
  return null
}

/** Residents keep their sites clear: how far (x, z) is inside the nearest one's niche (radius r), for subtraction. */
function nichesOf(residents, bounds, r) {
  const near = residents.filter((o) => o.x > bounds[0] - r && o.x < bounds[3] + r && o.z > bounds[2] - r && o.z < bounds[5] + r)
  return (x, z) => {
    let d = Infinity
    for (const o of near) d = Math.min(d, Math.hypot(x - o.x, z - o.z))
    return r - d
  }
}

/** How far each place is from the nearest join or cord (paths: points xyz), on a grid, read back bilinear. */
function pathsNear(paths, x0, z0, x1, z1, d, r) {
  const nx = Math.ceil((x1 - x0) / d) + 1
  const nz = Math.ceil((z1 - z0) / d) + 1
  const v = new Float32Array(nx * nz).fill(r)
  const rr = Math.ceil(r / d)
  const stamp = (x, z) => {
    const ci = Math.round((x - x0) / d)
    const cj = Math.round((z - z0) / d)
    for (let j = Math.max(0, cj - rr); j <= Math.min(nz - 1, cj + rr); j++)
      for (let i = Math.max(0, ci - rr); i <= Math.min(nx - 1, ci + rr); i++) {
        const dd = Math.hypot(x0 + i * d - x, z0 + j * d - z)
        if (dd < v[j * nx + i]) v[j * nx + i] = dd
      }
  }
  for (const pts of paths) {
    if (!pts) continue
    for (let q = 0; q + 2 < pts.length; q += 3) {
      if (pts[q] < x0 - r || pts[q] > x1 + r || pts[q + 2] < z0 - r || pts[q + 2] > z1 + r) continue
      const n = q + 5 < pts.length ? Math.max(1, Math.ceil(Math.hypot(pts[q + 3] - pts[q], pts[q + 5] - pts[q + 2]) / (d * 2))) : 1
      for (let s = 0; s < n; s++) stamp(mix(pts[q], pts[q + 3] ?? pts[q], s / n), mix(pts[q + 2], pts[q + 5] ?? pts[q + 2], s / n))
    }
  }
  return (x, z) => {
    const fi = clamp((x - x0) / d, 0, nx - 1.001)
    const fj = clamp((z - z0) / d, 0, nz - 1.001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const w = fj - j
    const o = j * nx + i
    return (v[o] * (1 - u) + v[o + 1] * u) * (1 - w) + (v[o + nx] * (1 - u) + v[o + nx + 1] * u) * w
  }
}

/** The distance from (x, z) to a polyline (points xyz). */
function distToPath(pts, x, z) {
  let best = Infinity
  for (let i = 0; i + 5 < pts.length; i += 3) {
    const ax = pts[i]
    const az = pts[i + 2]
    const ex = pts[i + 3] - ax
    const ez = pts[i + 5] - az
    const l2 = ex * ex + ez * ez || 1e-9
    const t = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1)
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t))
  }
  return best
}

/** An oriented, rounded box: centre, half sizes, a frame (rows: its axes in the world). */
function box(c, half, axes, round = 0.03) {
  return { c, half, axes, round }
}
function boxLocal(b, x, y, z, out) {
  const px = x - b.c[0]
  const py = y - b.c[1]
  const pz = z - b.c[2]
  const [e1, e2, e3] = b.axes
  out[0] = px * e1[0] + py * e1[1] + pz * e1[2]
  out[1] = px * e2[0] + py * e2[1] + pz * e2[2]
  out[2] = px * e3[0] + py * e3[1] + pz * e3[2]
  return out
}
const local3 = new Float32Array(3)
/** A shard: a thin box whose outline narrows toward one edge, one corner broken off (`taper`, `cut` on the box). */
function shardDist(b, x, y, z) {
  boxLocal(b, x, y, z, local3)
  const lx = local3[0]
  const ly = local3[1]
  const hx = b.half[0] * (1 - b.taper * (0.5 + 0.5 * clamp(ly / b.half[1], -1, 1)))
  const qx = Math.abs(lx) - hx + b.round
  const qy = Math.abs(ly) - b.half[1] + b.round
  const qz = Math.abs(local3[2]) - b.half[2] + b.round
  const o = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0))
  const d = o + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - b.round
  return Math.max(d, (lx * b.cut[0] + ly * b.cut[1] - b.cut[2]) * 0.9)
}
function shardOf(b, rnd) {
  b.taper = 0.2 + 0.4 * rnd()
  const ca = 0.3 + 1.0 * rnd()
  b.cut = [Math.cos(ca) * (rnd() < 0.5 ? 1 : -1), Math.sin(ca), (0.55 + 0.3 * rnd()) * Math.hypot(b.half[0], b.half[1])]
  return b
}

/** A frame turned `yaw` about the vertical, then tipped `tilt` about its own first axis. */
function frameOf(yaw, tilt) {
  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  const e1 = [cy, 0, sy]
  const up = [0, 1, 0]
  const side = [-sy, 0, cy]
  const e2 = [up[0] * ct + side[0] * st, up[1] * ct + side[1] * st, up[2] * ct + side[2] * st]
  const e3 = [side[0] * ct - up[0] * st, side[1] * ct - up[1] * st, side[2] * ct - up[2] * st]
  return [e1, e2, e3]
}

/**
 * Its layers, as laid: bands up a column, each its own thickness and kind, in irregular cycles (mostly clear;
 * milky; now and then a lilac mineral band; thin dust lines between). `coord(h)` gives the band coordinate of a
 * height in the column; `hardAt(G)` how hard the matter is there (eased across a band's edges); `table` (96 bands:
 * absorption scale, milk, tint, hardness) is what the material reads, by band.
 */
const KINDS = {
  clear: [0.6, 0.02, 0.0, 1.0],
  milk: [0.7, 1.0, 0.1, 0.4],
  mineral: [1.4, 0.12, 1.0, 0.8],
  dust: [3.2, 0.35, 0.6, 0.12],
}
export function layersOf(seed, { from = -2, to = 6, scale = 1 } = {}) {
  const rnd = mulberry32(seed)
  const table = new Float32Array(96 * 4)
  const edges = [from]
  let h = from
  let count = 0
  for (let k = 0; k < 96; k++) {
    const r = rnd()
    const kind = r < 0.12 ? 'dust' : r < 0.42 ? 'milk' : r < 0.52 ? 'mineral' : 'clear'
    const t = scale * (kind === 'dust' ? 0.015 + 0.03 * rnd() : kind === 'milk' ? 0.06 + 0.13 * rnd() : kind === 'mineral' ? 0.05 + 0.11 * rnd() : 0.1 + 0.26 * rnd())
    const K = KINDS[kind]
    table[k * 4] = K[0] * (0.85 + 0.3 * rnd())
    table[k * 4 + 1] = K[1] * (0.8 + 0.4 * rnd())
    table[k * 4 + 2] = K[2]
    table[k * 4 + 3] = K[3]
    if (h < to) {
      h += t
      edges.push(h)
      count = k + 1
    }
  }
  const step = 0.005
  const m = Math.ceil((h - from) / step) + 2
  const lut = new Float32Array(m)
  let e = 0
  for (let q = 0; q < m; q++) {
    const y = from + q * step
    while (e < count - 1 && edges[e + 1] <= y) e++
    lut[q] = e + clamp((y - edges[e]) / (edges[e + 1] - edges[e]), 0, 1)
  }
  const coord = (y) => {
    const f = clamp((y - from) / step, 0, m - 1.001)
    const q = Math.floor(f)
    return lut[q] + (lut[q + 1] - lut[q]) * (f - q)
  }
  const hardAt = (G) => {
    const k0 = clamp(Math.floor(G), 0, 95)
    const fr = G - Math.floor(G)
    const h0 = table[k0 * 4 + 3]
    if (fr > 0.93 && k0 < 95) return mix(h0, table[(k0 + 1) * 4 + 3], 0.5 * smoothstep(0.93, 1.0, fr))
    if (fr < 0.07 && k0 > 0) return mix(table[(k0 - 1) * 4 + 3], h0, 0.5 + 0.5 * smoothstep(0.0, 0.07, fr))
    return h0
  }
  return { coord, hardAt, table, count }
}

// ---------------------------------------------------------------------------------------------------------------
// Strata: a drift ridge.

function strataSite(input, ground) {
  const P = input.params
  const n2 = makeSimplex2(P.seed)
  const rnd = mulberry32(P.seed + 5)
  const layers = layersOf(P.seed + 3, { from: -3, to: 7 })
  const path = smoothPath(P.spine, 0.2)
  const spine = pathFrame(path)
  const L = spine.L
  let bx0 = Infinity
  let bz0 = Infinity
  let bx1 = -Infinity
  let bz1 = -Infinity
  for (const [x, z] of path) {
    bx0 = Math.min(bx0, x)
    bz0 = Math.min(bz0, z)
    bx1 = Math.max(bx1, x)
    bz1 = Math.max(bz1, z)
  }
  bx0 -= 3.4
  bx1 += 2.4
  bz0 -= 3.2
  bz1 += 2.0
  const frame = grid2(bx0, bz0, bx1, bz1, 0.05, 2, (x, z, out) => spine.at(x, z, out))
  // The cleft: where the actual cord crosses (P.cord, its colonies).
  const cord = input.strands.find((s) => (s.a === P.cord[0] && s.b === P.cord[1]) || (s.a === P.cord[1] && s.b === P.cord[0]))
  const cut = crossingOf(path, cord?.pts)
  // Blocks fallen into the shallows beyond its north headland, their layers tipped with them.
  const [sx, sz] = path[0]
  const tx0 = path[1][0] - sx
  const tz0 = path[1][1] - sz
  const tl = Math.hypot(tx0, tz0)
  const T = [tx0 / tl, tz0 / tl]
  const N = [T[1], -T[0]]
  const blocks = []
  for (const [al, la] of [[-0.8, 1.0], [-1.5, -0.4], [-0.3, 1.9]]) {
    const x = sx + T[0] * al + N[0] * la
    const z = sz + T[1] * al + N[1] * la
    const half = [0.55 + 0.35 * rnd(), 0.35 + 0.25 * rnd(), 0.08 + 0.06 * rnd()]
    const b = shardOf(box([x, ground(x, z) + 0.02, z], half, frameOf(rnd() * Math.PI, Math.PI / 2 - (0.3 + 0.4 * rnd())), 0.03), rnd)
    b.offset = 1.5 + rnd() * 2.0
    blocks.push(b)
  }
  const tanDip = Math.tan(P.dip)
  let niche = () => -1
  const near = pathsNear([...input.strands.map((s) => s.pts), ...input.links.map((k) => k.pts)], bx0, bz0, bx1, bz1, 0.05, 0.8)
  // The layers' own surface: tilted (rising toward its scarp, so the scarp cuts them) and folded along it.
  const ref = (a, u) => P.base + tanDip * u + 0.36 * Math.sin(a * 0.7 + 0.4) + 0.15 * Math.sin(a * 1.85 + 1.3) + 0.05 * fbm(n2, a * 0.8, u * 0.8 + 40, 2)
  const sdf = (x, y, z) => {
    const g = ground(x, z)
    const fr = frame(x, z)
    const a = fr[0]
    const u = fr[1]
    const t = a / L
    // Its crest: low at the headlands, two summits.
    let Hc = P.height * (0.38 + 0.62 * smoothstep(-0.02, 0.24, t) * smoothstep(1.02, 0.78, t))
    Hc *= 1 + 0.14 * Math.sin(t * 8.7 + 0.9)
    Hc += 0.2 * fbm(n2, a * 0.42, 3.7, 3)
    // Across: a narrow crest, a stepped back (west) and a steep scarp (east).
    const cw = 0.35 + 0.2 * (fbm(n2, a * 0.55, 9.1, 2) + 1)
    const sW = 0.72 + 0.16 * fbm(n2, a * 0.33, 1.3, 2)
    const sE = 3.0 + 1.0 * fbm(n2, a * 0.5, 5.5, 2)
    let over = 0
    let slope = 0.25
    if (u < -cw) {
      over = (-u - cw) * sW
      slope = sW
    } else if (u > cw) {
      over = (u - cw) * sE
      slope = sE
    }
    const hy = y - g
    let f = (hy - (Hc - over)) / Math.sqrt(1 + slope * slope)
    {
      const out = Math.max(-(cw + Hc / sW) - u, u - (cw + Hc / sE), 0)
      const ends = (a < 0 ? smoothstep(1.2, 0, -a) : a > L ? smoothstep(3.0, 0, a - L) : 1) * smoothstep(input.waterY + 0.02, input.waterY + 0.1, g)
      f = smin(f, (hy - 0.16 * (1 - smoothstep(0, 1.7, out)) * ends) * 0.95, 0.3)
    }
    // Beyond its ends it falls away as a headland.
    // Beyond its north end it falls away as a headland; beyond its south end it runs on, low, into the water.
    if (a < 0) f = smax(f, (hy - (Hc + 3.2 * a)) / 3.35, 0.15)
    else if (a > L) f = smax(f, (hy - (Hc - 0.5 * (a - L))) / 1.12, 0.15)
    // (Far outside it, only the blocks matter.)
    if (f > 0.7) {
      for (const b of blocks) f = Math.min(f, shardDist(b, x, y, z))
      return f
    }
    // The cleft where the cord crosses: narrow at its floor, opening upward, its walls wandering.
    if (cut) {
      // (Along the cord itself, so the tissue keeps to the cleft's floor.)
      const along = (x - cut.x) * cut.dx + (z - cut.z) * cut.dz
      const lat = distToPath(cord.pts, x, z)
      const hw = 0.62 + 0.3 * smoothstep(0, 2.4, hy) + 0.1 * fbm(n2, along * 1.3 + 31, hy * 1.2, 2)
      f = smax(f, hw - lat, 0.16)
    }
    // An arch through it near its north headland, its sides worn unevenly, its roof a harder band.
    {
      const da = (a - P.arch * L) / (0.82 + 0.12 * fbm(n2, u * 0.9, hy * 1.3 + 7, 2))
      const ay = (hy - 0.62) / (0.66 + 0.1 * fbm(n2, u * 0.7 + 3, da, 2))
      const tun = (Math.pow(Math.pow(Math.abs(da), 3) + Math.pow(Math.abs(ay), 3), 1 / 3) - 1) * 0.68
      f = smax(f, -tun, 0.1)
    }
    // Differential erosion: soft bands recede, more on the scarp and most at its foot (undercut).
    const G = layers.coord(y - ref(a, u))
    const soft = 1 - layers.hardAt(G)
    const scarp = smoothstep(-0.3, 0.5, u)
    const foot = Math.exp(-Math.max(0, hy) / 0.45)
    f += (0.06 + 0.08 * scarp + 0.22 * foot * scarp) * soft
    f = smax(f, niche(x, z), 0.3)
    f = smax(f, 0.34 - near(x, z), 0.15)
    for (const b of blocks) f = smin(f, shardDist(b, x, y, z), 0.04)
    return smax(f, g - 0.45 - y, 0.04)
  }
  const layer = (x, y, z, out) => {
    for (const b of blocks)
      if (shardDist(b, x, y, z) < 0.1) {
        boxLocal(b, x, y, z, local3)
        out[0] = 0.25
        out[1] = layers.coord(local3[2] + b.offset)
        return out
      }
    const fr = frame(x, z)
    const hr = y - ref(fr[0], fr[1])
    out[0] = clamp((hr + 0.5) / 3.5, 0, 1)
    out[1] = layers.coord(hr)
    return out
  }
  let top = 0
  for (const [x, z] of path) top = Math.max(top, ground(x, z))
  const bounds = [bx0, -0.75, bz0, bx1, top + P.height * 1.35 + 0.4, bz1]
  niche = nichesOf(input.residents, bounds, 0.8)
  return {
    bounds,
    sdf,
    layer,
    layers,
    inputs: { cleft: cut ? { x: cut.x, z: cut.z, cord: P.cord } : null, spineLength: L },
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Sanctuary: corbelled courts.

function sanctuarySite(input, ground) {
  const P = input.params
  const n2 = makeSimplex2(P.seed)
  const layers = layersOf(P.seed + 1, { from: -2, to: 6 })
  const courts = P.colonies.map((index, k) => {
    const c = input.colonies.find((o) => o.index === index)
    return { index, x: c.x, z: c.z, R: c.radius + P.grow[k], sectors: P.sectors[index] ?? [] }
  })
  const [A, B] = courts
  const foot = (x, z) => smin(Math.hypot(x - A.x, z - A.z) - A.R, Math.hypot(x - B.x, z - B.z) - B.R, 1.1)
  // Where the courts meet, on the line between their centres.
  const D = Math.hypot(B.x - A.x, B.z - A.z)
  const aW = (D * D + A.R * A.R - B.R * B.R) / (2 * D)
  const W = { x: A.x + ((B.x - A.x) / D) * aW, z: A.z + ((B.z - A.z) / D) * aW }
  // Its openings: the designed ones (toward the shore, and round the courts), and one where each actual cord leaves.
  const openings = P.openings.map((o) => ({ ...o, court: courts.find((c) => c.index === o.colony) }))
  for (const s of input.strands) {
    const inA = P.colonies.includes(s.a)
    const inB = P.colonies.includes(s.b)
    if (inA === inB || !s.pts) continue
    const n = s.pts.length / 3
    for (let q = 0; q < n; q++) {
      const i = inA ? q : n - 1 - q
      const x = s.pts[i * 3]
      const z = s.pts[i * 3 + 2]
      if (foot(x, z) > -0.2) {
        const c = Math.hypot(x - A.x, z - A.z) - A.R < Math.hypot(x - B.x, z - B.z) - B.R ? A : B
        openings.push({ court: c, angle: Math.atan2(z - c.z, x - c.x), halfWidth: 0.85, top: 2.0, sill: 0, cord: [s.a, s.b] })
        break
      }
    }
  }
  const ref = (x, z) => P.base + 0.07 * fbm(n2, x * 0.35, z * 0.35, 2)
  let niche = () => -1
  const sdf = (x, y, z) => {
    const w = foot(x, z)
    if (w > 3) return w - 2.4
    const g = ground(x, z)
    const h = y - g
    const yr = y - ref(x, z)
    const G = layers.coord(yr)
    const dA = Math.hypot(x - A.x, z - A.z) - A.R
    const dB = Math.hypot(x - B.x, z - B.z) - B.R
    const c = dA < dB ? A : B
    const th = Math.atan2(z - c.z, x - c.x)
    const arc = th * c.R
    const waist = Math.exp(-((x - W.x) ** 2 + (z - W.z) ** 2) / 4.0)
    // Its height round each court: a low rampart, rising to cornices in some sectors; highest where the courts meet.
    let rise = 0
    for (const sct of c.sectors) {
      let dd = th - sct[0]
      dd -= Math.round(dd / (2 * Math.PI)) * 2 * Math.PI
      rise = Math.max(rise, sct[2] * Math.exp(-((dd / sct[1]) ** 2)))
    }
    const top = (P.low + rise) * (0.86 + 0.14 * fbm(n2, arc * 0.35, 4.2 + c.index, 2)) + P.nave * 0.55 * waist
    // Inward: the wall, then a step at each band above the eave line, each layer laid a little further in; most
    // where the courts meet, so the two close over their cord.
    const Ge = layers.coord(g + P.eave - ref(x, z))
    const up = Math.max(0, G - Ge)
    const k = Math.floor(up)
    const steps = k + smoothstep(0.65, 1.0, up - k)
    const reach = P.wall + P.corbel * steps * (1 + P.nave * waist) + 0.12 * fbm(n2, arc * 0.6, yr * 0.8 + 2.1, 2)
    // Outside: battered, with an apron into the ground.
    const outer = 0.15 + 0.6 * (1 - smoothstep(0, top, h)) + 0.45 * (1 - smoothstep(0, 0.45, h)) + 0.12 * fbm(n2, arc * 0.5, yr + 9.3, 2)
    let f = Math.max(w - outer, -w - reach)
    f = smax(f, h - top, 0.14)
    for (const o of openings) {
      if (o.court !== c) continue
      let dth = th - o.angle
      dth -= Math.round(dth / (2 * Math.PI)) * 2 * Math.PI
      const s = Math.abs(dth) * c.R
      const hw = o.top > 50 ? o.halfWidth : o.halfWidth * Math.sqrt(Math.max(0, 1 - (Math.max(0, h - o.sill) / (o.top - o.sill)) ** 2))
      let d = s - hw - 0.08 * fbm(n2, h * 1.5, arc + 3.3, 2)
      if (o.sill > 0) d = Math.max(d, o.sill - h)
      if (o.top < 50) d = Math.max(d, h - o.top)
      f = smax(f, -d, 0.1)
    }
    f += (0.05 + 0.07 * smoothstep(-0.2, 0.5, w)) * (1 - layers.hardAt(G))
    f = smax(f, niche(x, z), 0.3)
    return smax(f, -0.45 - h, 0.04)
  }
  const layer = (x, y, z, out) => {
    const yr = y - ref(x, z)
    out[0] = clamp((yr + 0.3) / 3.2, 0, 1)
    out[1] = layers.coord(yr)
    return out
  }
  let x0 = Infinity
  let z0 = Infinity
  let x1 = -Infinity
  let z1 = -Infinity
  let gTop = 0
  for (const c of courts) {
    x0 = Math.min(x0, c.x - c.R)
    x1 = Math.max(x1, c.x + c.R)
    z0 = Math.min(z0, c.z - c.R)
    z1 = Math.max(z1, c.z + c.R)
    gTop = Math.max(gTop, ground(c.x, c.z))
  }
  const bounds = [x0 - 1.9, -0.75, z0 - 1.9, x1 + 1.9, gTop + P.low + P.top + P.nave * 0.55 + 0.6, z1 + 1.9]
  niche = nichesOf(input.residents, bounds, 0.55)
  return {
    bounds,
    sdf,
    layer,
    layers,
    inputs: { courts: courts.map((c) => ({ colony: c.index, x: c.x, z: c.z, R: c.R })), waist: W, openings: openings.map((o) => ({ colony: o.court.index, angle: +o.angle.toFixed(3), cord: o.cord ?? null })) },
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Terraces: an accretion field.

function terracesSite(input, ground) {
  const P = input.params
  const [x0, z0, x1, z1] = P.region
  const n2 = makeSimplex2(P.seed)
  const rnd = mulberry32(P.seed + 9)
  const layers = layersOf(P.seed + 2, { from: -1.2, to: 3.6, scale: 0.55 })
  const d = 0.1
  const nx = Math.round((x1 - x0) / d) + 1
  const nz = Math.round((z1 - z0) / d) + 1
  // The actual residue at arrival, resampled.
  const res = input.residue
  const R = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const fi = clamp((x0 + i * d - res.x0) / res.dx, 0, res.nx - 1.001)
      const fj = clamp((z0 + j * d - res.z0) / res.dx, 0, res.nz - 1.001)
      const ii = Math.floor(fi)
      const jj = Math.floor(fj)
      const u = fi - ii
      const w = fj - jj
      const o = jj * res.nx + ii
      R[j * nx + i] = (res.v[o] * (1 - u) + res.v[o + 1] * u) * (1 - w) + (res.v[o + res.nx] * (1 - u) + res.v[o + res.nx + 1] * u) * w
    }
  const Rs = blur(R, nx, nz, 0.35 / d)
  const Rb = blur(R, nx, nz, 2.8 / d)
  // The joins' and cords' use, along them; and how near each cell is to one, and to a foot.
  const U = new Float32Array(nx * nz)
  const nearPath = new Float32Array(nx * nz).fill(9)
  const nearFoot = new Float32Array(nx * nz).fill(9)
  const stamp = (field, x, z, r) => {
    const ci = Math.round((x - x0) / d)
    const cj = Math.round((z - z0) / d)
    const rr = Math.ceil(r / d)
    for (let j = Math.max(0, cj - rr); j <= Math.min(nz - 1, cj + rr); j++)
      for (let i = Math.max(0, ci - rr); i <= Math.min(nx - 1, ci + rr); i++) {
        const dd = Math.hypot(x0 + i * d - x, z0 + j * d - z)
        if (dd < field[j * nx + i]) field[j * nx + i] = dd
      }
  }
  const paths = [...input.strands.map((s) => ({ pts: s.pts, w: 0.25 + 20 * (s.carried ?? 0) })), ...input.links.map((k) => ({ pts: k.pts, w: 0.15 + 20 * (k.carried ?? 0) + (k.count ? 0.3 : 0) }))]
  for (const p of paths) {
    if (!p.pts) continue
    for (let q = 0; q + 2 < p.pts.length; q += 3) {
      const x = p.pts[q]
      const z = p.pts[q + 2]
      const i = Math.round((x - x0) / d)
      const j = Math.round((z - z0) / d)
      if (i >= 0 && j >= 0 && i < nx && j < nz) U[j * nx + i] += p.w
      // (Between its points too, so the clearance has no gaps.)
      if (q + 5 < p.pts.length) for (let s = 0; s < 1; s += 0.25) stamp(nearPath, mix(x, p.pts[q + 3], s), mix(z, p.pts[q + 5], s), 0.6)
    }
  }
  for (const r of input.residents) stamp(nearFoot, r.x, r.z, 2.6)
  const Ub = blur(U, nx, nz, 0.9 / d)
  let mRs = 1e-9
  let mRb = 1e-9
  let mU = 1e-9
  for (let c = 0; c < R.length; c++) {
    mRs = Math.max(mRs, Rs[c])
    mRb = Math.max(mRb, Rb[c])
    mU = Math.max(mU, Ub[c])
  }
  // The potential: the actual patterns, amplified (hypothetical); kept low by feet, cleared along joins, ending at
  // the water.
  const A = new Float32Array(nx * nz)
  let Amax = 0
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const c = j * nx + i
      const x = x0 + i * d
      const z = z0 + j * d
      const g = ground(x, z)
      let a = P.amp * Math.pow(0.6 * (Rb[c] / mRb) + 0.15 * (Rs[c] / mRs) + 0.25 * (Ub[c] / mU), 0.85)
      a *= 1 + 0.15 * fbm(n2, x * 0.5, z * 0.5, 2)
      const df = nearFoot[c]
      a = Math.min(a, 0.1 + P.amp * smoothstep(0.7, 2.4, df)) * smoothstep(0.36, 0.62, df)
      a *= smoothstep(0.2, 0.42, nearPath[c])
      a *= smoothstep(input.waterY - 0.08, input.waterY + 0.06, g)
      A[c] = a
      Amax = Math.max(Amax, a)
    }
  const Af = blur(A, nx, nz, 0.06 / d)
  const field = grid2(x0, z0, x1, z1, d, 1, (x, z, out) => {
    const fi = clamp(Math.round((x - x0) / d), 0, nx - 1)
    const fj = clamp(Math.round((z - z0) / d), 0, nz - 1)
    out[0] = Af[fj * nx + fi]
  })
  const Aat = (x, z) => field(x, z)[0] + 0.035 * fbm(n2, x * 0.9, z * 0.9, 2)
  // (Below the threshold, the ordinary ground: the field's crust begins where it is thick enough.)
  const terr = (a0, x, z) => {
    const a = a0 - P.from
    if (a < 0.06) return a
    const step = P.step * (0.8 + 0.4 * (0.5 + 0.5 * fbm(n2, x * 0.25 + 17, z * 0.25, 2)))
    const v = (a - 0.06) / step
    const k = Math.floor(v)
    const fr = v - k
    return 0.06 + step * (k + smoothstep(0.72, 1.0, fr)) + P.rim * (1 - smoothstep(0.0, 0.28, fr))
  }
  // (Its surface, cached at 2 cm and eased a little, so its rims are rounded, not spiked.)
  const tnx = Math.ceil((x1 - x0) / 0.02) + 1
  const tnz = Math.ceil((z1 - z0) / 0.02) + 1
  const traw = new Float32Array(tnx * tnz)
  for (let j = 0; j < tnz; j++) for (let i = 0; i < tnx; i++) traw[j * tnx + i] = terr(Aat(x0 + i * 0.02, z0 + j * 0.02), x0 + i * 0.02, z0 + j * 0.02)
  const tsm = blur(traw, tnx, tnz, 1.6)
  const topAt = (x, z) => {
    const fi = clamp((x - x0) / 0.02, 0, tnx - 1.001)
    const fj = clamp((z - z0) / 0.02, 0, tnz - 1.001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const w = fj - j
    const o = j * tnx + i
    return ground(x, z) - 0.025 + (tsm[o] * (1 - u) + tsm[o + 1] * u) * (1 - w) + (tsm[o + tnx] * (1 - u) + tsm[o + tnx + 1] * u) * w
  }
  // Plates where the field is thickest: striking along its contours, dipping away from its rise (shingled
  // outward), steeper toward its middle.
  const plates = []
  const bins = new Map()
  const binOf = (x, z) => Math.floor((x - x0) / 1.0) + 1000 * Math.floor((z - z0) / 1.0)
  for (let gz = z0; gz < z1; gz += 0.3)
    for (let gx = x0; gx < x1; gx += 0.3) {
      const x = gx + (rnd() - 0.5) * 0.25
      const z = gz + (rnd() - 0.5) * 0.25
      const a = Aat(x, z)
      const ci = clamp(Math.round((x - x0) / d), 0, nx - 1)
      const cj = clamp(Math.round((z - z0) / d), 0, nz - 1)
      if (nearPath[cj * nx + ci] < 0.9 || nearFoot[cj * nx + ci] < 1.1) continue
      const from = P.plateFrom * Amax
      const q = clamp((a - from) / (Amax - from), 0, 1)
      if (q <= 0 || rnd() > 0.15 + 0.75 * q) continue
      const ax = Aat(x + 0.2, z) - Aat(x - 0.2, z)
      const az = Aat(x, z + 0.2) - Aat(x, z - 0.2)
      const gl = Math.hypot(ax, az) || 1
      // (Its tilt from upright: lying shingled at the field's edge, standing toward its middle; leaning either way.)
      const yaw = Math.atan2(ax / gl, -az / gl) + (rnd() - 0.5) * 0.6 + (rnd() < 0.35 ? Math.PI : 0)
      const tilt = (1.25 - 0.85 * q) * (0.75 + 0.5 * rnd())
      // (No thinner than two of the volume's voxels, or its matter is missed between samples.)
      const half = [(0.22 + 0.3 * rnd()) * (0.8 + 1.1 * q), (0.14 + 0.18 * rnd()) * (0.8 + 1.0 * q), 0.07 + 0.03 * rnd()]
      const axes = frameOf(yaw, tilt)
      const base = topAt(x, z) - 0.05
      const b = box([x, base + half[1] * Math.cos(tilt) * 0.9, z], half, [axes[0], axes[1], axes[2]], 0.018)
      b.id = plates.length
      shardOf(b, rnd)
      plates.push(b)
      const r = Math.hypot(...half)
      for (let bzz = Math.floor((z - r - z0) / 1.0); bzz <= Math.floor((z + r - z0) / 1.0); bzz++)
        for (let bxx = Math.floor((x - r - x0) / 1.0); bxx <= Math.floor((x + r - x0) / 1.0); bxx++) {
          const key = bxx + 1000 * bzz
          if (!bins.has(key)) bins.set(key, [])
          bins.get(key).push(b)
        }
    }
  const platesNear = (x, z) => bins.get(binOf(x, z)) ?? []
  const EMPTY = []
  const sdf = (x, y, z) => {
    const t0 = topAt(x, z)
    let f = (y - t0) * 0.7
    // (Its slope only near its surface: far from it, the sign is enough.)
    if (Math.abs(y - t0) < 0.35) {
      const gx = (topAt(x + 0.05, z) - topAt(x - 0.05, z)) / 0.1
      const gz = (topAt(x, z + 0.05) - topAt(x, z - 0.05)) / 0.1
      f = (y - t0) / Math.sqrt(1 + gx * gx + gz * gz)
    }
    const near = plates.length ? platesNear(x, z) : EMPTY
    for (const b of near) f = smin(f, shardDist(b, x, y, z), 0.04)
    return smax(f, ground(x, z) - 0.3 - y, 0.03)
  }
  const layer = (x, y, z, out) => {
    for (const b of platesNear(x, z))
      if (shardDist(b, x, y, z) < 0.06) {
        boxLocal(b, x, y, z, local3)
        out[0] = 1
        out[1] = 24 + ((b.id * 5) % 60) + clamp(local3[2] / (b.half[2] * 2), -0.5, 0.5) * 3
        return out
      }
    const depth = topAt(x, z) - y
    out[0] = clamp(1 - depth / 1.4, 0, 1)
    out[1] = layers.coord(1.6 - depth)
    return out
  }
  let gTop = 0
  for (let j = 0; j < nz; j += 4) for (let i = 0; i < nx; i += 4) gTop = Math.max(gTop, ground(x0 + i * d, z0 + j * d) + A[j * nx + i])
  return {
    bounds: [x0, -0.5, z0, x1, gTop + 0.9, z1],
    sdf,
    layer,
    layers,
    inputs: { plates: plates.length, peak: +Amax.toFixed(3) },
  }
}

// ---------------------------------------------------------------------------------------------------------------

const BUILD = { strata: strataSite, sanctuary: sanctuarySite, terraces: terracesSite }

/** Its field sampled on the mesh's own grid, and read back trilinear (so the mesh and the volume agree). */
function sampleGrid(sdf, bounds, cell) {
  const [x0, y0, z0, x1, y1, z1] = bounds
  const nx = Math.ceil((x1 - x0) / cell) + 1
  const ny = Math.ceil((y1 - y0) / cell) + 1
  const nz = Math.ceil((z1 - z0) / cell) + 1
  const v = new Float32Array(nx * ny * nz)
  let o = 0
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[o++] = sdf(x0 + i * cell, y0 + j * cell, z0 + k * cell)
  const sxy = nx * ny
  return (x, y, z) => {
    const fi = clamp((x - x0) / cell, 0, nx - 1.0001)
    const fj = clamp((y - y0) / cell, 0, ny - 1.0001)
    const fk = clamp((z - z0) / cell, 0, nz - 1.0001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const k = Math.floor(fk)
    const u = fi - i
    const w = fj - j
    const s = fk - k
    const c = k * sxy + j * nx + i
    const a0 = v[c] * (1 - u) + v[c + 1] * u
    const a1 = v[c + nx] * (1 - u) + v[c + nx + 1] * u
    const b0 = v[c + sxy] * (1 - u) + v[c + sxy + 1] * u
    const b1 = v[c + sxy + nx] * (1 - u) + v[c + sxy + nx + 1] * u
    return (a0 * (1 - w) + a1 * w) * (1 - s) + (b0 * (1 - w) + b1 * w) * s
  }
}

// (Float to half float, for the volume.)
const f32 = new Float32Array(1)
const u32 = new Uint32Array(f32.buffer)
function toHalf(val) {
  f32[0] = val
  const x = u32[0]
  let bits = (x >> 16) & 0x8000
  let m = (x >> 12) & 0x07ff
  const e = (x >> 23) & 0xff
  if (e < 103) return bits
  if (e > 142) return bits | 0x7c00
  if (e < 113) {
    m |= 0x0800
    return bits | ((m >> (114 - e)) + ((m >> (113 - e)) & 1))
  }
  bits |= ((e - 112) << 10) | (m >> 1)
  return bits + (m & 1)
}

function volumeOf(site, field, ground, bounds, vox) {
  const [x0, y0, z0, x1, y1, z1] = bounds
  const nx = Math.max(8, Math.round((x1 - x0) / vox))
  const ny = Math.max(8, Math.round((y1 - y0) / vox))
  const nz = Math.max(8, Math.round((z1 - z0) / vox))
  const data = new Uint16Array(nx * ny * nz * 4)
  const out = new Float32Array(2)
  const sx = (x1 - x0) / nx
  const sy = (y1 - y0) / ny
  const sz = (z1 - z0) / nz
  const v = Math.max(sx, sy, sz)
  let o = 0
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * sz
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * sy
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * sx
        const dist = field(x, y, z)
        if (dist > v * 4) continue
        site.layer(x, y, z, out)
        data[o] = toHalf(out[0])
        data[o + 1] = toHalf(out[1])
        data[o + 2] = toHalf(y - ground(x, z))
        data[o + 3] = toHalf(smoothstep(v * 2, -v * 2, dist))
      }
    }
  }
  return { data, dims: [nx, ny, nz], min: [x0, y0, z0], size: [x1 - x0, y1 - y0, z1 - z0] }
}

/** Build one study's formation. `input`: { kind, params, terrain, residents, colonies, strands, links, residue, waterY }. */
export function buildCoreSite(input) {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : 0)
  const t0 = now()
  const ground = groundOf(input.terrain)
  const site = BUILD[input.kind](input, ground)
  const cell = input.params.cell ?? CORE_SITE.cell
  const field = sampleGrid(site.sdf, site.bounds, cell)
  const t1 = now()
  const mesh = surfaceNets(field, site.bounds, cell, { project: 1 })
  const t2 = now()
  const volume = volumeOf(site, field, ground, site.bounds, input.params.vox ?? CORE_SITE.vox)
  const t3 = now()
  return {
    kind: input.kind,
    hypothetical: true,
    mesh,
    volume,
    bands: site.layers.table,
    bounds: site.bounds,
    inputs: site.inputs,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, fieldMs: Math.round(t1 - t0), meshMs: Math.round(t2 - t1), volumeMs: Math.round(t3 - t2), voxels: volume.dims },
  }
}
