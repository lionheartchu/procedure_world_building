import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'

/**
 * Study 36H (docs/36-core-mature.md): ONE mature Core, composed by hand, as a sculptural prototype. Not
 * procedural yet: its aesthetic is to be found first, and its grammar derived from it afterwards.
 *
 * The body is a gathering of broad, volumetric layers (lobes): each a full, rounded volume swept along its
 * own composed curve, its section a thick lens, its two ends drawn in and rounded. They overlap and fuse into
 * one body, each keeping its own direction: a broad foot lying along the ground, layers rising, one reaching
 * out to the side and curling back down to the ground, one wrapping round the front, one turning outward,
 * one spreading behind. Abundant and grounded, not crowned.
 *
 * Inside (`volume`), one glass: each lobe's own body, honey and champagne amber where its matter is
 * concentrated (some lobes honey throughout, every lobe a fine golden vein along its middle), soft traces
 * where lobes fused, a few inclusions.
 */

export const SPECIMEN = { cell: 0.022, volume: 112, samples: 72 }

/**
 * The lobes, by hand (metres; x to the right, y up, z toward the front). `path`: control points along its
 * middle; `width`, `thick`: its section; `face`: which way its broad face looks (it turns to keep facing it as
 * well as its path allows); `honey`: how much amber it carries throughout; `vein`: where its vein runs across
 * it (-1 .. 1); `order`: when it was laid (0 oldest).
 */
/** A path round the body's axis: from angle a0 to a1 (radians; 0 toward +x, turning toward +z), rising from y0
 *  to y1, from radius r0 to r1, eased; `bow` lifts its middle. */
function round(a0, a1, y0, y1, r0, r1, bow = 0, n = 6) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const e = t * t * (3 - 2 * t)
    const a = a0 + (a1 - a0) * t
    const r = r0 + (r1 - r0) * e
    const y = y0 + (y1 - y0) * e + bow * Math.sin(Math.PI * t)
    pts.push([AXIS[0] + Math.cos(a) * r, y, AXIS[1] + Math.sin(a) * r])
  }
  return pts
}
const AXIS = [0.05, 0]
const D = Math.PI / 180

export const SPECIMEN_LOBES = [
  // Within: the oldest layers, thick, wound right round low, fused: the body's mass.
  { name: 'heart', order: 0, width: 0.95, thick: 0.21, cup: 0.25, face: 'out', tilt: 0.1, honey: 0.35, vein: -0.2, path: round(-200 * D, 190 * D, 0.42, 0.62, 0.32, 0.36) },
  { name: 'body', order: 1, width: 1.0, thick: 0.19, cup: 0.28, face: 'out', tilt: 0.05, honey: 0.3, vein: 0.2, path: round(150 * D, -170 * D, 0.38, 0.86, 0.52, 0.56, 0.1) },
  // Laid over it: rising round the body from low behind on the left, across the front, to the upper right.
  { name: 'first', order: 2, width: 1.0, thick: 0.14, cup: 0.3, face: 'out', tilt: 0.12, honey: 0.15, vein: 0.15, path: round(215 * D, 15 * D, 0.32, 1.42, 0.66, 0.62, 0.05) },
  { name: 'second', order: 3, width: 0.95, thick: 0.12, cup: 0.28, face: 'out', tilt: 0.1, honey: 0.45, vein: -0.1, path: round(240 * D, 50 * D, 0.3, 1.22, 0.78, 0.74, 0.08) },
  { name: 'third', order: 4, width: 0.9, thick: 0.12, cup: 0.26, face: 'out', tilt: 0.15, honey: 0.2, vein: 0.1, path: round(170 * D, -40 * D, 0.28, 1.72, 0.84, 0.66, 0.12) },
  // Reaching out to the right and turning down to the ground: honey.
  { name: 'reach', order: 5, width: 0.85, thick: 0.12, cup: 0.18, face: 'out', tilt: 0.25, honey: 0.62, vein: 0.1, path: [[0.35, 0.95, 0.62], [0.85, 1.0, 0.6], [1.25, 0.82, 0.42], [1.45, 0.5, 0.25], [1.42, 0.16, 0.12]] },
  // Wrapping the front, low.
  { name: 'wrap', order: 6, width: 0.7, thick: 0.11, cup: 0.22, face: 'out', tilt: -0.05, honey: 0.1, vein: 0, path: round(20 * D, 150 * D, 0.24, 0.46, 1.02, 0.98, 0.06) },
  // Turning outward at the upper left, behind.
  { name: 'turn', order: 7, width: 0.62, thick: 0.10, cup: -0.15, face: 'out', tilt: 0.6, honey: 0.05, vein: 0, path: round(160 * D, 225 * D, 1.05, 1.38, 0.62, 0.98, 0.08, 4) },
]

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b)
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return lerp(b, a, h) - k * h * (1 - h)
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

/** Centripetal Catmull–Rom through the points: n samples, evenly spaced by length. */
function spline(pts, n) {
  const P = [pts[0].map((v, i) => 2 * v - pts[1][i]), ...pts, pts[pts.length - 1].map((v, i) => 2 * v - pts[pts.length - 2][i])]
  const dense = []
  for (let s = 1; s < P.length - 2; s++) {
    const [p0, p1, p2, p3] = [P[s - 1], P[s], P[s + 1], P[s + 2]]
    const d = (a, b) => Math.max(Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), 1e-4)
    const t1 = d(p0, p1)
    const t2 = t1 + d(p1, p2)
    const t3 = t2 + d(p2, p3)
    for (let j = 0; j < 40; j++) {
      const t = lerp(t1, t2, j / 40)
      const out = [0, 0, 0]
      for (let c = 0; c < 3; c++) {
        const a1 = ((t1 - t) / t1) * p0[c] + (t / t1) * p1[c]
        const a2 = ((t2 - t) / (t2 - t1)) * p1[c] + ((t - t1) / (t2 - t1)) * p2[c]
        const a3 = ((t3 - t) / (t3 - t2)) * p2[c] + ((t - t2) / (t3 - t2)) * p3[c]
        const b1 = ((t2 - t) / t2) * a1 + (t / t2) * a2
        const b2 = ((t3 - t) / (t3 - t1)) * a2 + ((t - t1) / (t3 - t1)) * a3
        out[c] = ((t2 - t) / (t2 - t1)) * b1 + ((t - t1) / (t2 - t1)) * b2
      }
      dense.push(out)
    }
  }
  dense.push(pts[pts.length - 1].slice())
  const len = [0]
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]))
  const total = len[len.length - 1]
  const out = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * total
    while (j < dense.length - 2 && len[j + 1] < target) j++
    const f = clamp((target - len[j]) / Math.max(len[j + 1] - len[j], 1e-9), 0, 1)
    out.push([0, 1, 2].map((c) => lerp(dense[j][c], dense[j + 1][c], f)))
  }
  return { points: out, length: total }
}

/* --- the lobes ------------------------------------------------------------------ */

function lobeOf(L) {
  const n = SPECIMEN.samples
  const { points, length } = spline(L.path, n)
  const samples = points.map((p, i) => {
    const prev = points[Math.max(i - 1, 0)]
    const next = points[Math.min(i + 1, n - 1)]
    const T = norm([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]])
    // Its broad face looks out from the body (its surface's normal there), out from its axis (tilted up), or a
    // given way.
    const face = L.faceAt ? L.faceAt(p) : L.face === 'out' ? norm([p[0] - AXIS[0], L.tilt ?? 0, p[2] - AXIS[1]]) : norm(L.face)
    let N = face.map((v, c) => v - dot(face, T) * T[c])
    if (Math.hypot(...N) < 1e-3) N = [0, 1, 0]
    N = norm(N)
    const B = norm(cross(T, N))
    const s = i / (n - 1)
    // Full through its middle; its two ends drawn in and rounded.
    const e = Math.abs(2 * s - 1)
    // Full through its middle; its ends drawn in and rounded, its tip (its younger end) more than its root.
    const tipward = s > 0.5 ? 1.25 : 2.4
    return { p, T, N, B, s, w: 0.5 * L.width * Math.sqrt(Math.max(1 - Math.pow(e, tipward), 0.0004)), h: 0.5 * L.thick * Math.sqrt(Math.max(1 - Math.pow(e, 5), 0.0004)) }
  })
  let cx = 0
  let cy = 0
  let cz = 0
  for (const s of samples) {
    cx += s.p[0] / n
    cy += s.p[1] / n
    cz += s.p[2] / n
  }
  let radius = 0
  for (const s of samples) radius = Math.max(radius, Math.hypot(s.p[0] - cx, s.p[1] - cy, s.p[2] - cz) + s.w)
  return { ...L, samples, length, centre: [cx, cy, cz], radius }
}

/** A lobe's signed distance (approximately): its section, a lens, round the nearest point of its middle. */
function lobeDistance(lobe, x, y, z, out = null) {
  const c = lobe.centre
  const far = Math.hypot(x - c[0], y - c[1], z - c[2]) - lobe.radius
  if (far > 0.35) return far
  const S = lobe.samples
  // Nearest sample: coarse, then fine.
  let bi = 0
  let bd = Infinity
  for (let i = 0; i < S.length; i += 4) {
    const p = S[i].p
    const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2
    if (d2 < bd) {
      bd = d2
      bi = i
    }
  }
  for (let i = Math.max(0, bi - 4); i <= Math.min(S.length - 1, bi + 4); i++) {
    const p = S[i].p
    const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2
    if (d2 < bd) {
      bd = d2
      bi = i
    }
  }
  // Between it and its neighbour, where p projects.
  const s0 = S[bi]
  const q0 = [x - s0.p[0], y - s0.p[1], z - s0.p[2]]
  const along0 = dot(q0, s0.T)
  const j = along0 >= 0 ? Math.min(bi + 1, S.length - 1) : Math.max(bi - 1, 0)
  const s1 = S[j]
  const seg = [s1.p[0] - s0.p[0], s1.p[1] - s0.p[1], s1.p[2] - s0.p[2]]
  const sl = dot(seg, seg)
  const f = sl > 1e-12 ? clamp(dot(q0, seg) / sl, 0, 1) : 0
  const P = [s0.p[0] + seg[0] * f, s0.p[1] + seg[1] * f, s0.p[2] + seg[2] * f]
  const N = norm([lerp(s0.N[0], s1.N[0], f), lerp(s0.N[1], s1.N[1], f), lerp(s0.N[2], s1.N[2], f)])
  const B = norm([lerp(s0.B[0], s1.B[0], f), lerp(s0.B[1], s1.B[1], f), lerp(s0.B[2], s1.B[2], f)])
  const T = norm([lerp(s0.T[0], s1.T[0], f), lerp(s0.T[1], s1.T[1], f), lerp(s0.T[2], s1.T[2], f)])
  const w = lerp(s0.w, s1.w, f)
  const h = lerp(s0.h, s1.h, f)
  const q = [x - P[0], y - P[1], z - P[2]]
  const u = dot(q, B)
  // Its section: a broad slab with rounded edges, a little fuller through its middle, cupped across (its edges
  // drawn toward the body, or, negative, away).
  const v = dot(q, N) + lobe.cup * ((u * u) / Math.max(w, 0.05))
  // (A slab: flat broad faces, its edges rounded only at their corners, as cast glass is.)
  const hh = h
  const r = Math.min(0.38 * hh, w)
  const qu = Math.abs(u) - (w - r)
  const qv = Math.abs(v) - (hh - r)
  let d = Math.hypot(Math.max(qu, 0), Math.max(qv, 0)) + Math.min(Math.max(qu, qv), 0) - r
  // Past its ends.
  const beyond = (j === S.length - 1 || bi === S.length - 1) && f >= 0.999 ? dot(q, T) : (j === 0 || bi === 0) && f >= 0.999 && along0 < 0 ? -dot(q, T) : 0
  if (beyond > 0) d = d > 0 ? Math.hypot(d, beyond) : Math.max(d, beyond)
  if (out) {
    out.s = lerp(s0.s, s1.s, f)
    out.across = u / Math.max(w, 1e-3)
    out.through = v / Math.max(hh, 1e-3)
  }
  return d
}

/* --- the wrapped specimen ----------------------------------------------------- */

/**
 * The wrapped specimen (after C01): a full, asymmetric body (a broad base, a rounded shoulder on the left, the
 * mass rising to its height on the right, a lobe swelling out low on the right), clad in many bands of glass
 * wound round it on one diagonal, from the lower left up to the right, each laid a little further out than
 * the one before, close over it; a few lifting free at their ends.
 */
const WRAP_BODY = [
  // A broad base.
  { c: [0.05, 0.4, 0.0], r: [1.05, 0.58, 0.78] },
  // The shoulder on the left: lower, rounder.
  { c: [-0.55, 0.72, 0.0], r: [0.58, 0.48, 0.62] },
  // The mass rising on the right: tall and broad, leaning a little.
  { c: [0.28, 1.05, -0.05], r: [0.66, 0.88, 0.58] },
  { c: [0.4, 1.52, -0.08], r: [0.48, 0.5, 0.44] },
  // A lobe swelling out low on the right.
  { c: [0.98, 0.62, 0.16], r: [0.42, 0.46, 0.44] },
]

function ellipsoid(e, x, y, z) {
  const px = (x - e.c[0]) / e.r[0]
  const py = (y - e.c[1]) / e.r[1]
  const pz = (z - e.c[2]) / e.r[2]
  const k0 = Math.hypot(px, py, pz)
  const k1 = Math.hypot(px / e.r[0], py / e.r[1], pz / e.r[2])
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...e.r)
}

function wrapBodyDistance(x, y, z) {
  let d = ellipsoid(WRAP_BODY[0], x, y, z)
  for (let i = 1; i < WRAP_BODY.length; i++) d = smin(d, ellipsoid(WRAP_BODY[i], x, y, z), 0.28)
  return Math.max(d, -y - 0.002)
}

function wrapBodyNormal(p) {
  const e = 0.01
  const [x, y, z] = p
  return norm([
    wrapBodyDistance(x + e, y, z) - wrapBodyDistance(x - e, y, z),
    wrapBodyDistance(x, y + e, z) - wrapBodyDistance(x, y - e, z),
    wrapBodyDistance(x, y, z + e) - wrapBodyDistance(x, y, z - e),
  ])
}

/** Where the body's surface is, out from (cx, cz) at height y toward angle a. */
function wrapSurface(a, y, cx = 0.1, cz = 0) {
  let lo = 0
  let hi = 2.4
  if (wrapBodyDistance(cx, y, cz) > 0) return [cx, y, cz]
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2
    if (wrapBodyDistance(cx + Math.cos(a) * m, y, cz + Math.sin(a) * m) < 0) lo = m
    else hi = m
  }
  return [cx + Math.cos(a) * lo, y, cz + Math.sin(a) * lo]
}

/**
 * The bands, in the order they were laid: start angle, how far round (radians, + turning from +x toward +z),
 * start and end height, breadth, how far out (beyond those before), honey, and how far its end lifts free.
 * They all run one way: rising as they go round from the left, behind, across the front, up to the right.
 */
const WRAP_BANDS = [
  { a: 200, sweep: -200, y0: 0.06, y1: 1.05, width: 0.6, out: 0.0, honey: 0.35, lift: 0 },
  { a: 150, sweep: -190, y0: 0.2, y1: 1.45, width: 0.55, out: 0.03, honey: 0.15, lift: 0 },
  { a: 250, sweep: -210, y0: 0.05, y1: 0.95, width: 0.58, out: 0.06, honey: 0.45, lift: 0 },
  { a: 180, sweep: -190, y0: 0.42, y1: 1.75, width: 0.52, out: 0.08, honey: 0.1, lift: 0 },
  { a: 225, sweep: -180, y0: 0.18, y1: 1.3, width: 0.5, out: 0.1, honey: 0.25, lift: 0 },
  { a: 160, sweep: -170, y0: 0.7, y1: 1.98, width: 0.48, out: 0.12, honey: 0.08, lift: 0.06 },
  { a: 280, sweep: -190, y0: 0.08, y1: 1.0, width: 0.5, out: 0.14, honey: 0.55, lift: 0 },
  { a: 205, sweep: -170, y0: 0.35, y1: 1.62, width: 0.46, out: 0.16, honey: 0.12, lift: 0.08 },
  { a: 240, sweep: -160, y0: 0.1, y1: 0.95, width: 0.44, out: 0.18, honey: 0.3, lift: 0.1 },
  { a: 150, sweep: -150, y0: 0.95, y1: 2.0, width: 0.42, out: 0.2, honey: 0.05, lift: 0.12 },
  { a: 215, sweep: -160, y0: 0.55, y1: 1.6, width: 0.4, out: 0.22, honey: 0.2, lift: 0.14 },
  { a: 300, sweep: -150, y0: 0.25, y1: 1.05, width: 0.4, out: 0.24, honey: 0.4, lift: 0.16 },
  // Behind, the same way round.
  { a: 20, sweep: -170, y0: 0.08, y1: 1.1, width: 0.55, out: 0.02, honey: 0.3, lift: 0 },
  { a: -20, sweep: -160, y0: 0.3, y1: 1.5, width: 0.5, out: 0.07, honey: 0.12, lift: 0 },
  { a: 60, sweep: -180, y0: 0.15, y1: 1.25, width: 0.5, out: 0.11, honey: 0.35, lift: 0.04 },
  { a: 0, sweep: -150, y0: 0.6, y1: 1.8, width: 0.46, out: 0.15, honey: 0.1, lift: 0.08 },
  { a: 40, sweep: -160, y0: 0.05, y1: 0.85, width: 0.44, out: 0.19, honey: 0.45, lift: 0.1 },
  { a: -40, sweep: -140, y0: 0.45, y1: 1.35, width: 0.42, out: 0.23, honey: 0.15, lift: 0.14 },
]

function wrapBands() {
  return WRAP_BANDS.map((B, i) => {
    const n = 9
    const path = []
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1)
      const e = t * t * (3 - 2 * t)
      const a = (B.a + B.sweep * t) * D
      const y = B.y0 + (B.y1 - B.y0) * e + 0.06 * Math.sin(Math.PI * 2 * t)
      const sp = wrapSurface(a, y)
      const nrm = wrapBodyNormal(sp)
      // Out from the body by those laid before it, and, at its end, lifting free.
      const out = B.out * 0.8 + 0.04 + B.lift * smoothstep(0.65, 1, t) ** 2
      path.push([sp[0] + nrm[0] * out, sp[1] + nrm[1] * out, sp[2] + nrm[2] * out])
    }
    return {
      name: `band-${i}`,
      order: i,
      width: B.width * 1.3,
      thick: 0.065,
      cup: 0.12,
      faceAt: wrapBodyNormal,
      honey: B.honey,
      vein: ((i * 0.37) % 0.6) - 0.3,
      path,
    }
  })
}

/* --- the field ----------------------------------------------------------------- */

export function specimenForm(variant = 'specimen') {
  if (variant === 'wrapped') {
    const lobes = wrapBands().map(lobeOf)
    return { lobes, fuse: 0.018, body: true, simplex: makeSimplex3(377) }
  }
  const lobes = SPECIMEN_LOBES.map(lobeOf)
  return { lobes, fuse: 0.05, simplex: makeSimplex3(361) }
}

const W = {}

/** The body: its lobes, oldest first, fused; set on the ground. `out` receives the lobe p is most within. */
function fieldAt(form, x, y, z, out = null) {
  let d = form.body ? wrapBodyDistance(x, y, z) : Infinity
  let best = Infinity
  let second = Infinity
  if (out) {
    out.lobe = -1
    out.bodyD = form.body ? d : Infinity
  }
  for (let i = 0; i < form.lobes.length; i++) {
    const L = form.lobes[i]
    const dl = lobeDistance(L, x, y, z, out ? W : null)
    if (out && dl < best) {
      second = best
      best = dl
      out.lobe = i
      out.s = W.s
      out.across = W.across
      out.through = W.through
    } else if (out && dl < second) second = dl
    d = d === Infinity ? dl : smin(d, dl, form.fuse)
  }
  if (out) {
    out.gap = second - best
    out.bodyBand = best
  }
  return Math.max(d, -y - 0.002)
}

/* --- inside -------------------------------------------------------------------- */

function bodyVolume(form, bounds, res) {
  const { simplex } = form
  const random = mulberry32(977)
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  const where = {}
  const n = form.lobes.length
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * (size[0] / nx)
        const total = fieldAt(form, x, y, z, where)
        if (total > vox * 2.2) continue
        if (where.lobe < 0 || (form.body && where.bodyD < -0.01 && where.bodyD < where.bodyBand)) {
          // Within the body: amber gathered in a few broad, soft-edged places, lavender between; fine seams
          // where they meet; plain within the deepest.
          const depth = Math.max(-where.bodyD, 0)
          const f = fbm3(simplex, x * 1.15, y * 1.3, z * 1.15, 3)
          // (Soft, broad and low in contrast: warmth gathered, not patches.)
          const gather = smoothstep(-0.5, 0.6, f) * smoothstep(0.05, 0.16, depth) * (1 - smoothstep(0.45, 0.65, depth))
          const seam = (1 - smoothstep(0, 0.03, Math.abs(f - 0.05))) * smoothstep(0.03, 0.1, depth) * 0.3
          data[o] = 0
          data[o + 1] = Math.round(255 * clamp(gather * 0.5, 0, 1))
          data[o + 2] = Math.round(255 * clamp(seam, 0, 0.5))
          data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
          continue
        }
        const L = form.lobes[where.lobe]
        // Honey throughout some lobes, densest through their middle and a little way in; in domains drawn
        // along the lobe.
        const core = clamp(1 - where.through * where.through, 0, 1) * clamp(1 - 0.6 * where.across * where.across, 0, 1)
        const domain = smoothstep(-0.25, 0.45, fbm3(simplex, where.s * L.length * 0.9 + where.lobe * 5.3, where.across * 0.8, where.through * 0.6, 2))
        const within = smoothstep(0.02, 0.09, -total)
        let amber = L.honey * core * (0.55 + 0.45 * domain) * within * 1.5
        // Its vein: fine, golden, along its middle, fading toward its ends.
        const vein = Math.exp(-(((where.across - L.vein) / 0.13) ** 2) - (where.through / 0.32) ** 2) * smoothstep(0.06, 0.22, where.s) * (1 - smoothstep(0.78, 0.94, where.s))
        amber = Math.max(amber, vein * 0.95 * within)
        // Where it fused with another: a soft trace.
        const trace = (1 - smoothstep(0, 0.035, Math.abs(where.gap))) * 0.4 * within
        data[o] = Math.round(255 * (L.order / Math.max(n - 1, 1)))
        data[o + 1] = Math.round(255 * clamp(amber, 0, 1))
        data[o + 2] = Math.round(255 * clamp(trace, 0, 0.5))
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
      }
    }
  }
  // A few inclusions, in two places within the body.
  for (let c = 0; c < 2; c++) {
    let site = null
    for (let tries = 0; tries < 500 && !site; tries++) {
      const p = [lerp(x0, x1, random()), lerp(y0, y0 + 0.6 * size[1], random()), lerp(z0, z1, random())]
      const d = fieldAt(form, ...p)
      if (d < -0.1 && d > -0.22) site = p
    }
    if (!site) continue
    for (let q = 0; q < 10 + Math.floor(random() * 8); q++) {
      const g = () => (random() + random() + random() - 1.5) * 0.11
      const p = [site[0] + g(), site[1] + g() * 0.6, site[2] + g()]
      const rr = vox * (0.6 + random() * 0.7)
      const lo = [0, 1, 2].map((c2) => Math.max(0, Math.floor((p[c2] - rr - bounds[c2]) / (size[c2] / dims[c2]))))
      const hi = [0, 1, 2].map((c2) => Math.min(dims[c2] - 1, Math.ceil((p[c2] + rr - bounds[c2]) / (size[c2] / dims[c2]))))
      for (let kk = lo[2]; kk <= hi[2]; kk++)
        for (let jj = lo[1]; jj <= hi[1]; jj++)
          for (let ii = lo[0]; ii <= hi[0]; ii++) {
            const x = x0 + (ii + 0.5) * (size[0] / nx)
            const y = y0 + (jj + 0.5) * (size[1] / ny)
            const z = z0 + (kk + 0.5) * (size[2] / nz)
            const v = clamp(1 - Math.hypot(x - p[0], y - p[1], z - p[2]) / (rr + vox * 0.7), 0, 1)
            const o = 4 * (ii + nx * (jj + ny * kk)) + 2
            if (data[o + 1] > 0) data[o] = Math.max(data[o], Math.round(255 * v))
          }
    }
  }
  return { data, dims, min: [x0, y0, z0], size }
}

/* --- building it ------------------------------------------------------------- */

export function buildSpecimen({ variant = 'specimen', cell = SPECIMEN.cell, volume = SPECIMEN.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const form = specimenForm(variant)
  const ext = [Infinity, -0.04, Infinity, -Infinity, -Infinity, -Infinity]
  if (form.body) {
    for (const e of WRAP_BODY) {
      ext[0] = Math.min(ext[0], e.c[0] - e.r[0] - 0.2)
      ext[3] = Math.max(ext[3], e.c[0] + e.r[0] + 0.2)
      ext[2] = Math.min(ext[2], e.c[2] - e.r[2] - 0.2)
      ext[5] = Math.max(ext[5], e.c[2] + e.r[2] + 0.2)
      ext[4] = Math.max(ext[4], e.c[1] + e.r[1] + 0.2)
    }
  }
  for (const L of form.lobes) {
    for (const s of L.samples) {
      const r = Math.max(s.w, s.h) + 0.12
      for (let c = 0; c < 3; c++) {
        if (c === 1) {
          ext[4] = Math.max(ext[4], s.p[1] + r)
          continue
        }
        ext[c] = Math.min(ext[c], s.p[c] - r)
        ext[c + 3] = Math.max(ext[c + 3], s.p[c] + r)
      }
    }
  }
  const mesh = surfaceNets((x, y, z) => fieldAt(form, x, y, z), ext, cell, { project: 1 })
  const tight = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < mesh.position.length; i += 3) {
    for (let c = 0; c < 3; c++) {
      tight[c] = Math.min(tight[c], mesh.position[i + c])
      tight[c + 3] = Math.max(tight[c + 3], mesh.position[i + c])
    }
  }
  for (let c = 0; c < 3; c++) {
    tight[c] -= 0.04
    tight[c + 3] += 0.04
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  const vol = bodyVolume(form, tight, volume)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  return {
    kind: 'specimen',
    synthetic: true,
    history: null,
    form: { construction: variant, height: tight[4], foot: tight[3] - tight[0], lean: 0, epochs: form.lobes.length, consolidated: 0, strata: form.lobes.length },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
