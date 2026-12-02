/**
 * Study A (at /study/surface): one sculptural surface, after Karin Mørch's Big Line and Flow. Not a Core: a
 * single broad band of thick glass, composed by hand and judged in clay.
 *
 * A band is a centre line through control points, and at each point: which way its breadth points, how broad
 * it is either side of the line, how thick, and how its section bends (cupped, or one edge curling on its
 * own). It is meshed directly, not from a field: its two faces are offset from a bent mid-surface by its
 * thickness, and its edges are full rounds joining them, so its surfaces are continuous and its contours
 * exact. Where it meets the ground it sits flat, as cast glass does.
 */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

const D = Math.PI / 180

/**
 * Control points round an axis (a wrap): from angle a[0] to a[1] in degrees (0 toward `start`), its radius
 * easing r[0] to r[1], rising along the axis by `rise`; its breadth along the axis, tilted outward by `tilt`
 * degrees, so a wrap is a cone, not a tube; its half-breadth w[0] to w[1], thickness t[0] to t[1].
 */
export function around({ c, axis, start, r, a, rise = 0, tilt = 0, w, t, cup = 0, n = 6 }) {
  const A = norm(axis)
  const U = norm(sub(start, mul(A, dot(start, A))))
  const V = cross(A, U)
  const out = []
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    const ang = (a[0] + (a[1] - a[0]) * k) * D
    const radial = add(mul(U, Math.cos(ang)), mul(V, Math.sin(ang)))
    const p = add(add(c, mul(radial, r[0] + (r[1] - r[0]) * k)), mul(A, rise * k))
    const b = add(mul(A, Math.cos(tilt * D)), mul(radial, Math.sin(tilt * D)))
    out.push({ p, b, w: w[0] + (w[1] - w[0]) * k, t: t[0] + (t[1] - t[0]) * k, cup: Array.isArray(cup) ? cup : cup })
  }
  return out
}

/**
 * The compositions. Each point: `p` where the centre line passes; `b` the way its breadth points there; `w`
 * its half-breadth (or [left, right] of the line, looking along it with its breadth pointing right… see
 * `section`); `t` its thickness; `cup` how far its section bends toward its face, as a fraction of its
 * half-breadth (or [left, right], so one edge can curl on its own). `ends` say over what length it rounds off
 * at either end, in breadth and in thickness. `ruffle` waves its edges: [amount, waves along its length].
 */
export const BANDS = {
  swell: {
    label: 'Swell',
    note: 'After Flow: one broad sheet with a counter-curve. It starts as a shallow dish on the ground, its front lip lifted; rises steeply behind, turning as it rises and leaning a little to the left, so its face is a long hollow; and at the top rolls forward over itself in a crest. Thickest in the dish, thinning toward the roll.',
    ends: { start: [0.3, 0.07], end: [0.34, 0.05] },
    ruffle: [0, 0],
    points: [
      { p: [0.3, 0.34, 0.84], b: [1, 0.12, 0.22], w: [0.3, 0.42], t: 0.085, cup: [0.12, 0.02] },
      { p: [0.18, 0.08, 0.47], b: [1, 0, 0.12], w: [0.46, 0.52], t: 0.1, cup: 0.06 },
      { p: [0.08, 0.12, 0.06], b: [0.98, 0, -0.05], w: 0.56, t: 0.105, cup: 0.06 },
      { p: [0.02, 0.5, -0.3], b: [0.9, 0, -0.42], w: 0.56, t: 0.1, cup: 0.05 },
      { p: [-0.08, 0.96, -0.38], b: [0.72, 0.05, -0.7], w: 0.53, t: 0.094, cup: 0.05 },
      { p: [-0.18, 1.38, -0.26], b: [0.62, 0.12, -0.78], w: 0.49, t: 0.086, cup: 0.05 },
      { p: [-0.24, 1.62, -0.02], b: [0.9, 0.1, -0.3], w: 0.45, t: 0.078, cup: 0.05 },
      { p: [-0.3, 1.64, 0.24], b: [0.95, 0.15, 0.1], w: 0.41, t: 0.07, cup: 0.05 },
      { p: [-0.36, 1.48, 0.44], b: [0.96, 0.05, 0.25], w: 0.36, t: 0.064, cup: 0.04 },
      { p: [-0.4, 1.26, 0.48], b: [0.97, -0.05, 0.2], w: 0.28, t: 0.058, cup: 0.03 },
      { p: [-0.4, 1.12, 0.36], b: [0.97, -0.1, 0.1], w: 0.18, t: 0.054, cup: 0 },
    ],
  },
  line: {
    label: 'Line',
    note: 'After Big Line: one long band drawn like a stroke. It stands on its edge along the ground at the back, turns up at the left and climbs to the right, twisting so its face comes round; loops over at the top, its breadth running through the loop like a short tube; and comes down through the middle in front of itself, broad face forward, turning as it lands to lie along the ground.',
    ends: { start: [0.22, 0.06], end: [0.3, 0.06] },
    ruffle: [0, 0],
    points: [
      { p: [0.85, 0.2, -0.25], b: [0, 1, 0], w: 0.14, t: 0.07, cup: 0 },
      { p: [0.4, 0.22, -0.22], b: [0, 1, 0], w: 0.19, t: 0.075, cup: 0 },
      { p: [-0.15, 0.23, -0.12], b: [0, 1, 0], w: 0.21, t: 0.078, cup: 0 },
      { p: [-0.58, 0.32, 0.0], b: [0.2, 0.9, 0.3], w: 0.22, t: 0.078, cup: 0 },
      { p: [-0.62, 0.72, -0.15], b: [0.6, 0.2, 0.75], w: 0.23, t: 0.075, cup: 0 },
      { p: [-0.25, 1.12, -0.28], b: [0.5, -0.3, 0.8], w: 0.24, t: 0.072, cup: 0 },
      { p: [0.22, 1.45, -0.22], b: [0.2, -0.3, 0.95], w: 0.25, t: 0.07, cup: 0 },
      { p: [0.5, 1.62, -0.05], b: [0, 0, 1], w: 0.25, t: 0.068, cup: 0 },
      { p: [0.3, 1.8, 0.1], b: [0, 0, 1], w: 0.25, t: 0.066, cup: 0 },
      { p: [0.02, 1.62, 0.22], b: [0, 0, 1], w: 0.24, t: 0.064, cup: 0 },
      { p: [-0.05, 1.25, 0.32], b: [-0.6, 0, 0.8], w: 0.24, t: 0.064, cup: 0 },
      { p: [0.0, 0.8, 0.38], b: [-0.95, 0.1, 0.3], w: 0.23, t: 0.064, cup: 0 },
      { p: [0.1, 0.42, 0.42], b: [-0.6, 0.2, 0.8], w: 0.21, t: 0.064, cup: 0 },
      { p: [0.3, 0.08, 0.48], b: [0, 0.1, 1], w: 0.2, t: 0.064, cup: 0 },
      { p: [0.66, 0.06, 0.5], b: [0, 0, 1], w: 0.17, t: 0.062, cup: 0 },
    ],
  },
  lily: {
    label: 'Lily',
    note: 'After Flow Pink: one broad sheet wrapped once round a leaning cone, so the wrap is a mouth opening forward and up, its outer lip turning out; its lower edge rests on the ground where the wrap begins; past the wrap it narrows and rises into a horn that bends back over the mouth.',
    ends: { start: [0.36, 0.07], end: [0.5, 0.05] },
    ruffle: [0, 0],
    points: [
      ...around({ c: [0.0, 0.62, -0.05], axis: [-0.45, 0.4, 0.8], start: [0.3, -1, -0.2], r: [0.52, 0.42], a: [20, 320], rise: 0.28, tilt: 26, w: [0.46, 0.5], t: [0.095, 0.075], cup: [0, -0.18], n: 7 }),
      { p: [-0.6, 0.72, 0.42], b: [0.3, 0.2, 0.95], w: 0.36, t: 0.07, cup: 0 },
      { p: [-0.5, 1.22, 0.36], b: [0.5, 0.1, 0.85], w: 0.28, t: 0.064, cup: 0 },
      { p: [-0.18, 1.58, 0.16], b: [0.4, -0.3, 0.85], w: 0.2, t: 0.058, cup: 0 },
      { p: [0.18, 1.76, -0.04], b: [0.2, -0.5, 0.85], w: 0.12, t: 0.052, cup: 0 },
    ],
  },
}

/** A control point as one record: position, breadth's way, half-breadths, thickness, cups. */
function record(P) {
  const w = Array.isArray(P.w) ? P.w : [P.w, P.w]
  const cup = Array.isArray(P.cup) ? P.cup : [P.cup ?? 0, P.cup ?? 0]
  const b = norm(P.b)
  return [P.p[0], P.p[1], P.p[2], b[0], b[1], b[2], w[0], w[1], P.t, cup[0], cup[1], P.ruffle ?? 1]
}

/** Centripetal Catmull–Rom between r1 and r2 (knots from their positions), every field of the record alike. */
function catmull(r0, r1, r2, r3, u) {
  const d = (a, b) => Math.max(Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), 1e-4)
  const t1 = d(r0, r1)
  const t2 = t1 + d(r1, r2)
  const t3 = t2 + d(r2, r3)
  const t = t1 + (t2 - t1) * u
  const lerp = (a, b, ta, tb) => {
    const k = (t - ta) / (tb - ta)
    return a.map((v, i) => v + (b[i] - v) * k)
  }
  const A1 = lerp(r0, r1, 0, t1)
  const A2 = lerp(r1, r2, t1, t2)
  const A3 = lerp(r2, r3, t2, t3)
  return lerp(lerp(A1, A2, 0, t2), lerp(A2, A3, t1, t3), t1, t2)
}

/** The band's stations, evenly spaced along its centre line: each a record, its tangent and arc length. */
function stationsOf(spec, count) {
  const R = spec.points.map(record)
  const n = R.length
  const ext = (a, b) => a.map((v, i) => 2 * v - b[i])
  const at = (i) => (i < 0 ? ext(R[0], R[1]) : i >= n ? ext(R[n - 1], R[n - 2]) : R[i])
  const dense = []
  const SUB = 80
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < SUB; k++) dense.push(catmull(at(i - 1), at(i), at(i + 1), at(i + 2), k / SUB))
  dense.push(R[n - 1])
  const arc = [0]
  for (let i = 1; i < dense.length; i++) arc.push(arc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]))
  const L = arc[arc.length - 1]
  const out = []
  let j = 0
  for (let i = 0; i < count; i++) {
    // (Never quite at the ends, where it closes to nothing.)
    const s = L * (0.002 + (0.996 * i) / (count - 1))
    while (j < dense.length - 2 && arc[j + 1] < s) j++
    const k = (s - arc[j]) / Math.max(arc[j + 1] - arc[j], 1e-9)
    out.push({ rec: dense[j].map((v, f) => v + (dense[j + 1][f] - v) * k), s })
  }
  for (let i = 0; i < count; i++) {
    const a = out[Math.max(i - 1, 0)].rec
    const b = out[Math.min(i + 1, count - 1)].rec
    out[i].T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  }
  framesOf(
    out,
    R.map((_, k) => arc[Math.min(k * SUB, arc.length - 1)]),
    L,
  )
  bendLimits(out, L / (count - 1))
  return { stations: out, length: L }
}

/**
 * Which way its breadth points at each station: a frame carried along the line without twisting (rotation
 * minimizing, by double reflection), turned about the line by a roll that meets the composed way (`b`) at each
 * control point and eases between them; so the band twists only as composed, evenly, never in creases.
 */
function framesOf(S, ctrlS, L) {
  const n = S.length
  const pos = (i) => [S[i].rec[0], S[i].rec[1], S[i].rec[2]]
  const along = (i) => [S[i].rec[3], S[i].rec[4], S[i].rec[5]]
  const R = new Array(n)
  const T0 = S[0].T
  R[0] = norm(sub(along(0), mul(T0, dot(along(0), T0))))
  for (let i = 0; i < n - 1; i++) {
    const v1 = sub(pos(i + 1), pos(i))
    const c1 = dot(v1, v1) || 1e-12
    const rL = sub(R[i], mul(v1, (2 * dot(v1, R[i])) / c1))
    const tL = sub(S[i].T, mul(v1, (2 * dot(v1, S[i].T)) / c1))
    const v2 = sub(S[i + 1].T, tL)
    const c2 = dot(v2, v2)
    const r = c2 < 1e-12 ? rL : sub(rL, mul(v2, (2 * dot(v2, rL)) / c2))
    R[i + 1] = norm(sub(r, mul(S[i + 1].T, dot(r, S[i + 1].T))))
  }
  // The roll at each control point, unwound so it turns the short way from the one before.
  const stationOf = (s) => Math.min(n - 1, Math.max(0, Math.round(((s / L - 0.002) / 0.996) * (n - 1))))
  const knots = []
  let prev = null
  for (const sk of ctrlS) {
    const i = stationOf(sk)
    const T = S[i].T
    const Nr = cross(T, R[i])
    const b = along(i)
    // (A way given nearly along the line says little about its breadth there: that point is left to its
    // neighbours.)
    if (Math.hypot(...sub(b, mul(T, dot(b, T)))) < 0.5 && knots.length > 0) continue
    let phi = Math.atan2(dot(b, Nr), dot(b, R[i]))
    if (prev !== null) phi = prev + Math.atan2(Math.sin(phi - prev), Math.cos(phi - prev))
    knots.push([S[i].s, phi])
    prev = phi
  }
  // Eased between them (a cubic through the knots, its slopes from its neighbours).
  const slope = (k) => {
    const a = knots[Math.max(k - 1, 0)]
    const c = knots[Math.min(k + 1, knots.length - 1)]
    return c[0] > a[0] ? (c[1] - a[1]) / (c[0] - a[0]) : 0
  }
  let k = 0
  for (let i = 0; i < n; i++) {
    const s = S[i].s
    while (k < knots.length - 2 && knots[k + 1][0] < s) k++
    const [s0, p0] = knots[k]
    const [s1, p1] = knots[Math.min(k + 1, knots.length - 1)]
    const h = Math.max(s1 - s0, 1e-6)
    const t = Math.min(Math.max((s - s0) / h, 0), 1)
    const h00 = 2 * t * t * t - 3 * t * t + 1
    const h10 = t * t * t - 2 * t * t + t
    const h01 = -2 * t * t * t + 3 * t * t
    const h11 = t * t * t - t * t
    const phi = h00 * p0 + h10 * h * slope(k) + h01 * p1 + h11 * h * slope(Math.min(k + 1, knots.length - 1))
    const T = S[i].T
    const Nr = cross(T, R[i])
    S[i].B = norm(add(mul(R[i], Math.cos(phi)), mul(Nr, Math.sin(phi))))
  }
}

/**
 * Where the line bends the hard way (within the band's own breadth), the edge on the inside of the bend can be
 * no further out than the bend is tight, or it would fold over itself: the band narrows there on that side,
 * smoothly, as a strip bent edgewise would have to.
 */
function bendLimits(S, ds) {
  const n = S.length
  const m = Math.max(2, Math.round(0.04 / ds))
  const lim = S.map((st, i) => {
    const a = S[Math.max(i - m, 0)].rec
    const c = S[Math.min(i + m, n - 1)].rec
    const r = st.rec
    const h = ds * m
    const K = [(a[0] - 2 * r[0] + c[0]) / (h * h), (a[1] - 2 * r[1] + c[1]) / (h * h), (a[2] - 2 * r[2] + c[2]) / (h * h)]
    const kb = dot(K, st.B)
    // Toward +B the right edge is inside the bend; toward -B, the left.
    const reach = Math.abs(kb) > 1e-6 ? 0.82 / Math.abs(kb) : Infinity
    return kb > 0 ? [Infinity, reach] : [reach, Infinity]
  })
  // Each side's limit, eased along the line so it narrows gradually.
  const k = Math.max(2, Math.round(0.12 / ds))
  for (let i = 0; i < n; i++) {
    let L = Infinity
    let Rr = Infinity
    for (let j = -k; j <= k; j++) {
      const q = lim[Math.min(Math.max(i + j, 0), n - 1)]
      const relax = 1 + 0.6 * (j / k) ** 2
      L = Math.min(L, q[0] * relax)
      Rr = Math.min(Rr, q[1] * relax)
    }
    S[i].limit = [L, Rr]
  }
}

const roundOff = (x) => (x >= 1 ? 1 : Math.sqrt(Math.max(1 - (1 - x) * (1 - x), 0)))

/**
 * One station's section: its frame, and a function from across (a, from -left to +right) to the mid-surface
 * there and its normal and outward edge direction.
 */
function sectionAt(spec, st, length) {
  const r = st.rec
  const C = [r[0], r[1], r[2]]
  const T = st.T
  const B = st.B
  const N = norm(cross(T, B))
  // Rounding off at its ends: in breadth over one length, in thickness over another.
  const fromStart = st.s
  const fromEnd = length - st.s
  const fw = Math.min(roundOff(fromStart / spec.ends.start[0]), roundOff(fromEnd / spec.ends.end[0]))
  const ft = Math.min(roundOff(fromStart / spec.ends.start[1]), roundOff(fromEnd / spec.ends.end[1]))
  const wL = Math.min(Math.max(r[6], 0), st.limit[0]) * fw
  const wR = Math.min(Math.max(r[7], 0), st.limit[1]) * fw
  const h = 0.5 * Math.max(r[8], 0.004) * ft
  const W = Math.max((Math.max(r[6], 0) + Math.max(r[7], 0)) / 2, 0.02)
  const [amount, waves] = spec.ruffle
  const phase = (2 * Math.PI * waves * st.s) / length
  // The bend across: a cup (from the left edge's to the right's), and ruffled edges.
  const off = (a) => {
    const q = a / W
    const cup = r[9] + ((r[10] - r[9]) * (q + 1)) / 2
    return W * (cup * q * q + amount * r[11] * q * q * q * q * Math.sin(phase + 1.7 * Math.sign(q)))
  }
  const slope = (a) => (off(a + 1e-4) - off(a - 1e-4)) / 2e-4
  return {
    wL,
    wR,
    h,
    mid: (a) => add(add(C, mul(B, a)), mul(N, off(a))),
    normal: (a) => norm(sub(N, mul(B, slope(a)))),
    edge: (a) => norm(add(B, mul(N, slope(a)))),
  }
}

/**
 * The band's mesh. Each station's ring: the top face from its left edge to its right, the right edge's round,
 * the bottom face back, the left edge's round. Closed at either end with a small fan.
 */
export function buildBand(spec, { stations = 520, across = 30, rim = 10, occlusion = true } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const { stations: S, length } = stationsOf(spec, stations)
  const ring = 2 * across + 2 * rim
  const nV = stations * ring + 2
  const position = new Float32Array(nV * 3)
  const mids = []
  let v = 0
  const put = (p) => {
    position[v * 3] = p[0]
    position[v * 3 + 1] = p[1]
    position[v * 3 + 2] = p[2]
    v++
  }
  for (const st of S) {
    const sec = sectionAt(spec, st, length)
    const { wL, wR, h } = sec
    // Across, closer together toward the edges.
    const as = []
    for (let j = 0; j < across; j++) as.push(-wL + (wL + wR) * (0.5 - 0.5 * Math.cos((Math.PI * j) / (across - 1))))
    for (const a of as) put(add(sec.mid(a), mul(sec.normal(a), h)))
    const mR = sec.mid(wR)
    const nR = sec.normal(wR)
    const eR = sec.edge(wR)
    for (let k = 1; k <= rim; k++) {
      const phi = (Math.PI * k) / (rim + 1)
      put(add(mR, add(mul(nR, h * Math.cos(phi)), mul(eR, h * Math.sin(phi)))))
    }
    for (let j = across - 1; j >= 0; j--) put(sub(sec.mid(as[j]), mul(sec.normal(as[j]), h)))
    const mL = sec.mid(-wL)
    const nL = sec.normal(-wL)
    const eL = mul(sec.edge(-wL), -1)
    for (let k = 1; k <= rim; k++) {
      const phi = (Math.PI * k) / (rim + 1)
      put(add(mL, add(mul(nL, -h * Math.cos(phi)), mul(eL, h * Math.sin(phi)))))
    }
    mids.push({ sec, s: st.s })
  }
  // The ends' tips.
  const first = S[0]
  const last = S[S.length - 1]
  put(sub([first.rec[0], first.rec[1], first.rec[2]], mul(first.T, 0.004)))
  put(add([last.rec[0], last.rec[1], last.rec[2]], mul(last.T, 0.004)))

  // Sitting on the ground: flat where it would go below.
  for (let i = 1; i < position.length; i += 3) if (position[i] < 0) position[i] = 0

  const index = []
  for (let i = 0; i < stations - 1; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j
      const b = i * ring + ((j + 1) % ring)
      const c = (i + 1) * ring + ((j + 1) % ring)
      const d = (i + 1) * ring + j
      index.push(a, b, c, a, c, d)
    }
  }
  const tipA = stations * ring
  const tipB = tipA + 1
  for (let j = 0; j < ring; j++) {
    index.push(tipA, (j + 1) % ring, j)
    const o = (stations - 1) * ring
    index.push(tipB, o + j, o + ((j + 1) % ring))
  }
  const idx = new Uint32Array(index)
  const normal = vertexNormals(position, idx)
  // Facing out: if the first station's top-face normal points into the band, turn every triangle.
  const sec0 = mids[Math.floor(stations / 2)].sec
  const probe = Math.floor(stations / 2) * ring + Math.floor(across / 2)
  const nz = [normal[probe * 3], normal[probe * 3 + 1], normal[probe * 3 + 2]]
  if (dot(nz, sec0.normal(0)) < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const tmp = idx[i + 1]
      idx[i + 1] = idx[i + 2]
      idx[i + 2] = tmp
    }
    for (let i = 0; i < normal.length; i++) normal[i] = -normal[i]
  }
  const ao = occlusion ? occlusionFrom(position, normal, discsOf(mids, length)) : null
  let lo = [Infinity, Infinity, Infinity]
  let hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i += 3) {
    lo = [Math.min(lo[0], position[i]), Math.min(lo[1], position[i + 1]), Math.min(lo[2], position[i + 2])]
    hi = [Math.max(hi[0], position[i]), Math.max(hi[1], position[i + 1]), Math.max(hi[2], position[i + 2])]
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  return { position, normal, index: idx, ao, mids, bounds: [...lo, ...hi], length, stats: { vertices: nV, ms: Math.round(t1 - t0) } }
}

function vertexNormals(position, index) {
  const normal = new Float32Array(position.length)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3
    const b = index[i + 1] * 3
    const c = index[i + 2] * 3
    const e1 = [position[b] - position[a], position[b + 1] - position[a + 1], position[b + 2] - position[a + 2]]
    const e2 = [position[c] - position[a], position[c + 1] - position[a + 1], position[c + 2] - position[a + 2]]
    const n = cross(e1, e2)
    for (const o of [a, b, c]) {
      normal[o] += n[0]
      normal[o + 1] += n[1]
      normal[o + 2] += n[2]
    }
  }
  for (let i = 0; i < normal.length; i += 3) {
    const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1
    normal[i] /= l
    normal[i + 1] /= l
    normal[i + 2] /= l
  }
  return normal
}

/** The band's mid-surface as small discs (position, normal, area), about `count` stations along it. */
export function discsOf(mids, length, count = 90, across = 9) {
  const discs = []
  const step = Math.max(1, Math.round(mids.length / count))
  const ds = (length / mids.length) * step
  for (let i = 0; i < mids.length; i += step) {
    const { sec } = mids[i]
    const da = (sec.wL + sec.wR) / across
    for (let k = 0; k < across; k++) {
      const a = -sec.wL + da * (k + 0.5)
      const p = sec.mid(a)
      discs.push([p[0], p[1], p[2], ...sec.normal(a), ds * da])
    }
  }
  return discs
}

/**
 * Soft occlusion, for reading it in clay: each vertex shadowed by mid-surfaces taken as small discs (Bunnell's
 * approximation), the ground counted as one more occluder below.
 */
export function occlusionFrom(position, normal, discs) {
  const nV = position.length / 3
  const ao = new Float32Array(nV)
  for (let i = 0; i < nV; i++) {
    const px = position[i * 3]
    const py = position[i * 3 + 1]
    const pz = position[i * 3 + 2]
    const nx = normal[i * 3]
    const ny = normal[i * 3 + 1]
    const nz = normal[i * 3 + 2]
    let occ = 0
    for (const d of discs) {
      const vx = d[0] - px
      const vy = d[1] - py
      const vz = d[2] - pz
      const d2 = vx * vx + vy * vy + vz * vz + 1e-6
      const inv = 1 / Math.sqrt(d2)
      const cr = (vx * nx + vy * ny + vz * nz) * inv
      if (cr <= 0.05) continue
      const ce = Math.abs(vx * d[3] + vy * d[4] + vz * d[5]) * inv
      occ += (d[6] * ce * cr) / (Math.PI * d2 + d[6])
    }
    // The ground: open sky above, closed below; low, downward-facing surfaces darken.
    const ground = Math.max(0, -ny) * Math.exp(-py / 0.35) * 0.6
    ao[i] = Math.max(0.28, 1 - 0.9 * occ - ground)
  }
  return ao
}
