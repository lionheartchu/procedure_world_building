import { buildBand, discsOf, occlusionFrom } from './surfaceBand'

/**
 * Study 37 (at /study/composed): mature Cores composed from Study A's surfaces, as one vocabulary of growth
 * behaviours rather than three objects:
 *   - lily: a broad sheet wrapping round a leaning axis, consolidating and enclosing; the body forms in its
 *     curvature, not round a solid;
 *   - swell: a broad sheet rising from the ground and turning outward, expanding the body;
 *   - line: a narrower band twisting and folding at the body's edges, free.
 * Every layer is a band (lib/surfaceBand.js); the body is their union. Each says how much honey it carries and
 * where (along it, across it, always under a clear skin on both faces), and where it holds grains and seams.
 *
 * Built off the page's thread: the layers' meshes, soft occlusion among them all, and a bake of the union for
 * the glass (lib/composedMaterial.js): its signed distance, which layer is nearest and how far through it,
 * where two layers meet, its honey and grains, and how much glass lies toward the light.
 */

const D = Math.PI / 180
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const smooth = (e0, e1, x) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1)
  return t * t * (3 - 2 * t)
}

/** A place round the body: θ degrees from the front (+z) toward the right (+x), at height y, r out. */
export const cyl = (deg, y, r) => [r * Math.sin(deg * D), y, r * Math.cos(deg * D)]
/** A way at θ: so much up, so much outward, so much along (toward increasing θ). */
export const way = (deg, up, out, along = 0) => [out * Math.sin(deg * D) + along * Math.cos(deg * D), up, out * Math.cos(deg * D) - along * Math.sin(deg * D)]

/** A keyed value at t in [0, 1]: one value, or a list eased through (Catmull–Rom on even keys). */
function keyed(v, t) {
  if (!Array.isArray(v)) return v
  if (v.length === 1) return v[0]
  const x = Math.min(Math.max(t, 0), 1) * (v.length - 1)
  const i = Math.min(Math.floor(x), v.length - 2)
  const f = x - i
  const p0 = v[Math.max(i - 1, 0)]
  const p1 = v[i]
  const p2 = v[i + 1]
  const p3 = v[Math.min(i + 2, v.length - 1)]
  return 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
}

/**
 * A wrap round an axis: control points from angle a[0] to a[1] in degrees (0 toward `start`), its radius, its
 * rise along the axis, the tilt of its breadth outward (a wrap with tilt is a cone, opening), its half-breadth,
 * thickness and cup each one value or a list eased along it.
 */
export function wrap({ c, axis, start, a, r, rise = 0, tilt = 0, w, t, cup = 0, n = 8 }) {
  const A = norm(axis)
  const U = norm(sub(start, mul(A, dot(start, A))))
  const V = cross(A, U)
  const out = []
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    const ang = (a[0] + (a[1] - a[0]) * k) * D
    const radial = add(mul(U, Math.cos(ang)), mul(V, Math.sin(ang)))
    const p = add(add(c, mul(radial, keyed(r, k))), mul(A, keyed(rise, k)))
    const tl = keyed(tilt, k) * D
    out.push({ p, b: add(mul(A, Math.cos(tl)), mul(radial, Math.sin(tl))), w: keyed(w, k), t: keyed(t, k), cup: keyed(cup, k) })
  }
  return out
}

/**
 * A massing: the body's envelope, never drawn, round a leaning axis. `axis(y)` its centre at height y;
 * `radius(θ, y)` how far out it is there (θ degrees from the front toward the right). Layers lie on it at a
 * depth (inner layers deeper), so each later layer is outside the earlier where they overlap.
 */
export function massing({ height, lean = 0, leanTo = 90, base, top = 0.06, power = 0.62, lobes = [], aspect = [1, 1] }) {
  const lx = Math.sin(leanTo * D)
  const lz = Math.cos(leanTo * D)
  const axis = (y) => {
    const k = lean * Math.pow(Math.max(y, 0) / height, 1.4)
    return [k * lx, y, k * lz]
  }
  const radius = (deg, y) => {
    const h = Math.min(Math.max(y / height, 0), 1)
    let r = (base - top) * Math.pow(1 - h, power) + top
    // (Its plan an ellipse, wider one way than the other.)
    r /= Math.hypot(Math.sin(deg * D) / aspect[0], Math.cos(deg * D) / aspect[1])
    for (const L of lobes) {
      const dθ = ((((deg - L.at) % 360) + 540) % 360) - 180
      r *= 1 + L.amount * Math.exp(-((dθ / L.spread) ** 2)) * Math.exp(-(((h - L.h) / L.hSpread) ** 2))
    }
    return r
  }
  return { height, axis, radius }
}

/** A place on the massing at depth `depth` (inward), θ degrees, height y; and the outward normal there. */
function onMass(M, deg, y, depth) {
  const c = M.axis(y)
  const r = Math.max(M.radius(deg, y) - depth, 0.04)
  return add(c, [r * Math.sin(deg * D), 0, r * Math.cos(deg * D)])
}
function massNormal(M, deg, y, depth) {
  const e = 0.01
  const p = onMass(M, deg, y, depth)
  const r = Math.max(M.radius(deg, y) - depth, 0.04)
  const pa = onMass(M, deg + (e / Math.max(r, 0.05)) * (180 / Math.PI), y, depth)
  const pb = onMass(M, deg, y + e, depth)
  let n = norm(cross(sub(pb, p), sub(pa, p)))
  const out = sub(p, M.axis(y))
  if (dot(n, out) < 0) n = mul(n, -1)
  return n
}

/**
 * A layer lying on the massing: through keys { θ, y, w, t } at `depth`, its breadth tangent to the massing
 * and square to its course, its upper edge to the right (+B). Its section hugs the massing's curvature
 * (`hug`, 0 flat … 1 fully), and its upper edge may lift away as a lip (`lip`, outward; negative tucks in).
 * Per key: `lift` stands it off the massing, `turn` (degrees) rolls its breadth about its course, away from
 * lying on it, for where it leaves the body.
 */
export function lay(M, keys, { depth = 0, hug = 0.8, lip = 0 } = {}) {
  const ks = keys.map((k) => ({ lift: 0, turn: 0, lip, ...k }))
  const pts = ks.map((k) => add(onMass(M, k.θ, k.y, depth), mul(massNormal(M, k.θ, k.y, depth), k.lift)))
  return ks.map((k, i) => {
    const T = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]))
    const nOut = massNormal(M, k.θ, k.y, depth)
    let B = norm(cross(nOut, T))
    if (B[1] < 0) B = mul(B, -1)
    if (k.turn) {
      const a = k.turn * D
      B = norm(add(mul(B, Math.cos(a)), mul(cross(T, B), Math.sin(a))))
    }
    const N = norm(cross(T, B))
    const sgn = dot(N, nOut) >= 0 ? 1 : -1
    const r = Math.max(M.radius(k.θ, k.y) - depth, 0.1)
    const conform = -sgn * hug * (k.w / (2 * r))
    return { p: pts[i], b: B, w: k.w, t: k.t, cup: [conform, conform + sgn * k.lip] }
  })
}

/**
 * The compositions. Each layer: its role, its age (0 the first laid, 1 the last), its band, and its matter:
 * `honey` { amount, along: [from, to] of its length, side (-1 left edge … 1 right), spread, core (how far
 * through its thickness from its middle, under the clear skin) }, `grains` likewise, `seam` how golden its
 * meetings with other layers are.
 */
const E = (start, end) => ({ start: [start, 0.08], end: [end, 0.07] })
const K = (θ, y, w, t, extra = {}) => ({ θ, y, w, t, ...extra })
const layer = (role, age, matter, ends, points) => ({ role, age, ...matter, band: { ends, ruffle: [0, 0], points } })

const GATHERED = massing({ height: 1.9, lean: 0.42, leanTo: 90, base: 0.95, top: 0.14, power: 0.58, lobes: [{ at: 95, amount: 0.18, spread: 55, h: 0.25, hSpread: 0.18 }, { at: 265, amount: 0.12, spread: 60, h: 0.45, hSpread: 0.2 }] })
const SPREAD = massing({ height: 1.25, lean: 0.15, leanTo: 270, base: 0.95, top: 0.25, power: 0.75, aspect: [1.55, 0.9], lobes: [{ at: 90, amount: 0.15, spread: 40, h: 0.15, hSpread: 0.2 }] })
const TURNED = massing({ height: 1.7, lean: 0.3, leanTo: 225, base: 0.85, top: 0.15, power: 0.65, lobes: [{ at: 120, amount: 0.15, spread: 50, h: 0.35, hSpread: 0.2 }] })

/**
 * The compositions. Each layer: its role, its age (0 the first laid, 1 the last), its band, and its matter:
 * `honey` { amount, along: [from, to] of its length, side (-1 left edge … 1 right), spread, core (how far
 * through its thickness from its middle, under the clear skin) }, `grains` likewise, `seam` how golden its
 * meetings with other layers are. Layers lie on their composition's massing, inner (deeper) first.
 */
export const COMPOSITIONS = {
  gathered: {
    label: 'Gathered',
    note: 'After C01: a leaning mound, a rounded shoulder on the left, rising to the right. Two lily wraps rise round its core on the diagonal and hold most of its honey; four broad swells rise steeply across it, each from the ground at its own side, each over the last, their upper edges lifting; one swell runs the other way over the top and narrows into the crest; a line twists from the crest down the right.',
    layers: [
      layer('lily', 0, { honey: { amount: 1, core: 0.4, patches: [[0.12, 0.3, -0.2, 0.6], [0.45, 0.58, 0.25, 0.5], [0.7, 0.86, -0.1, 0.6]] }, grains: { amount: 0.5, along: [0.3, 0.5], side: 0.4, spread: 0.5 }, seam: 0.8 }, E(0.3, 0.32), lay(GATHERED, [K(140, 0.12, 0.3, 0.11), K(230, 0.35, 0.32, 0.11), K(320, 0.6, 0.32, 0.11), K(410, 0.85, 0.31, 0.105), K(480, 1.0, 0.28, 0.1)], { depth: 0.32, hug: 0.9 })),
      layer('lily', 0.12, { honey: { amount: 0.85, core: 0.4, patches: [[0.25, 0.42, 0.3, 0.5], [0.6, 0.8, -0.2, 0.6]] }, grains: { amount: 0.4, along: [0.05, 0.25], side: -0.3, spread: 0.5 }, seam: 0.7 }, E(0.32, 0.4), lay(GATHERED, [K(250, 0.3, 0.32, 0.1), K(340, 0.6, 0.34, 0.1), K(430, 0.95, 0.34, 0.1), K(510, 1.25, 0.32, 0.096), K(570, 1.45, 0.26, 0.09)], { depth: 0.23, hug: 0.85, lip: 0.08 })),
      layer('swell', 0.3, { honey: { amount: 0.6, core: 0.35, patches: [[0.05, 0.22, -0.4, 0.5]] }, grains: { amount: 0.3, along: [0.3, 0.5], spread: 0.6 }, seam: 0.5 }, E(0.34, 0.46), lay(GATHERED, [K(200, 0.12, 0.44, 0.095), K(270, 0.45, 0.46, 0.095), K(340, 0.85, 0.46, 0.094), K(410, 1.25, 0.4, 0.09), K(470, 1.5, 0.3, 0.085)], { depth: 0.15, hug: 0.75, lip: 0.3 })),
      layer('swell', 0.45, { honey: { amount: 0.45, core: 0.35, patches: [[0.3, 0.45, 0.3, 0.4]] }, grains: { amount: 0.5, along: [0.15, 0.35], side: 0.5, spread: 0.5 }, seam: 0.6 }, E(0.34, 0.5), lay(GATHERED, [K(290, 0.1, 0.42, 0.095), K(355, 0.5, 0.44, 0.094), K(420, 0.95, 0.4, 0.09), K(470, 1.3, 0.3, 0.085), K(505, 1.5, 0.16, 0.078, { lift: 0.04 })], { depth: 0.11, hug: 0.72, lip: 0.34 })),
      layer('swell', 0.58, { honey: { amount: 0.6, core: 0.35, patches: [[0.1, 0.28, -0.3, 0.5], [0.55, 0.66, 0.2, 0.4]] }, grains: { amount: 0.3, along: [0.4, 0.55], spread: 0.6 }, seam: 0.4 }, E(0.32, 0.46), lay(GATHERED, [K(30, 0.1, 0.42, 0.095), K(100, 0.55, 0.44, 0.094), K(170, 1.0, 0.4, 0.09), K(235, 1.38, 0.3, 0.085)], { depth: 0.07, hug: 0.72, lip: 0.3 })),
      layer('swell', 0.7, { honey: { amount: 0 }, grains: { amount: 0.6, along: [0.1, 0.5], side: -0.3, spread: 0.5 }, seam: 0.5 }, E(0.32, 0.46), lay(GATHERED, [K(120, 0.12, 0.4, 0.092), K(195, 0.6, 0.42, 0.09), K(265, 1.02, 0.36, 0.087), K(320, 1.3, 0.24, 0.082, { lift: 0.07, turn: 22 })], { depth: 0.03, hug: 0.7, lip: 0.38 })),
      layer('swell', 0.82, { honey: { amount: 0 }, grains: { amount: 0.4, along: [0, 0.4], spread: 0.6 }, seam: 0.6 }, E(0.32, 0.55), lay(GATHERED, [K(110, 1.22, 0.3, 0.088), K(60, 1.5, 0.28, 0.084), K(15, 1.7, 0.2, 0.078, { lift: 0.04 }), K(335, 1.76, 0.11, 0.07, { lift: 0.08 })], { depth: 0.0, hug: 0.7, lip: 0.4 })),
      layer('line', 0.92, { honey: { amount: 0 }, grains: { amount: 0.3, along: [0, 0.3], spread: 0.6 }, seam: 0.6 }, E(0.2, 0.3), lay(GATHERED, [K(20, 1.74, 0.14, 0.07, { lift: 0.05 }), K(60, 1.52, 0.16, 0.07, { lift: 0.1, turn: 15 }), K(100, 1.18, 0.16, 0.068, { lift: 0.16, turn: 40 }), K(130, 0.84, 0.12, 0.064, { lift: 0.22, turn: 60 })], { depth: -0.04, hug: 0.3 })),
    ],
  },
  spread: {
    label: 'Spread',
    note: 'Low and wide, growing sideways. Two lily wraps rise round a low core on the diagonal with its honey; from high on the body broad swells pour outward and down to either side, reaching the ground far out, their outer edges lifting; others rise across the front and back on the diagonal; a line rises from the top, twists and folds back over to the left.',
    layers: [
      layer('lily', 0, { honey: { amount: 1, core: 0.4, patches: [[0.1, 0.26, 0.2, 0.5], [0.42, 0.55, -0.2, 0.6], [0.72, 0.88, 0.1, 0.5]] }, grains: { amount: 0.5, along: [0.3, 0.45], side: -0.3, spread: 0.6 }, seam: 0.8 }, E(0.3, 0.32), lay(SPREAD, [K(150, 0.1, 0.28, 0.11), K(240, 0.3, 0.3, 0.11), K(330, 0.48, 0.3, 0.11), K(420, 0.62, 0.29, 0.105), K(490, 0.7, 0.26, 0.1)], { depth: 0.3, hug: 0.9 })),
      layer('lily', 0.12, { honey: { amount: 0.8, core: 0.4, patches: [[0.2, 0.36, -0.3, 0.5], [0.6, 0.78, 0.2, 0.5]] }, grains: { amount: 0.4, along: [0, 0.2], spread: 0.5 }, seam: 0.7 }, E(0.32, 0.38), lay(SPREAD, [K(330, 0.15, 0.3, 0.1), K(250, 0.4, 0.32, 0.1), K(170, 0.62, 0.32, 0.1), K(90, 0.78, 0.3, 0.096), K(30, 0.88, 0.26, 0.09)], { depth: 0.2, hug: 0.85, lip: 0.08 })),
      layer('swell', 0.3, { honey: { amount: 0.6, core: 0.35, patches: [[0.55, 0.75, -0.4, 0.5]] }, grains: { amount: 0.3, along: [0.1, 0.3], spread: 0.6 }, seam: 0.5 }, E(0.36, 0.34), lay(SPREAD, [K(200, 1.0, 0.3, 0.09), K(150, 0.85, 0.4, 0.092), K(115, 0.55, 0.46, 0.095), K(95, 0.25, 0.46, 0.095), K(85, 0.08, 0.38, 0.095, { lift: 0.04 })], { depth: 0.12, hug: 0.72, lip: 0.45 })),
      layer('swell', 0.42, { honey: { amount: 0.5, core: 0.35, patches: [[0.6, 0.8, 0.4, 0.5]] }, grains: { amount: 0.5, along: [0.1, 0.3], side: -0.4, spread: 0.5 }, seam: 0.5 }, E(0.36, 0.34), lay(SPREAD, [K(20, 1.05, 0.3, 0.09), K(330, 0.88, 0.4, 0.092), K(295, 0.58, 0.46, 0.095), K(275, 0.28, 0.46, 0.095), K(265, 0.08, 0.38, 0.095, { lift: 0.04 })], { depth: 0.12, hug: 0.72, lip: 0.45 })),
      layer('swell', 0.58, { honey: { amount: 0 }, grains: { amount: 0.5, along: [0.2, 0.7], side: 0.3, spread: 0.6 }, seam: 0.6 }, E(0.34, 0.44), lay(SPREAD, [K(300, 0.1, 0.38, 0.092), K(350, 0.4, 0.42, 0.09), K(40, 0.72, 0.42, 0.088), K(90, 0.95, 0.36, 0.085), K(130, 1.05, 0.26, 0.08, { lift: 0.06, turn: 20 })], { depth: 0.05, hug: 0.72, lip: 0.38 })),
      layer('swell', 0.7, { honey: { amount: 0.4, core: 0.35, patches: [[0.08, 0.24, 0, 0.5]] }, grains: { amount: 0.4, along: [0.5, 0.7], spread: 0.6 }, seam: 0.6 }, E(0.34, 0.44), lay(SPREAD, [K(110, 0.1, 0.38, 0.092), K(170, 0.42, 0.42, 0.09), K(220, 0.75, 0.42, 0.088), K(270, 0.98, 0.34, 0.084), K(310, 1.08, 0.24, 0.08, { lift: 0.06, turn: 20 })], { depth: 0.03, hug: 0.72, lip: 0.38 })),
      layer('line', 0.88, { honey: { amount: 0 }, grains: { amount: 0.3, along: [0, 0.3], spread: 0.6 }, seam: 0.6 }, E(0.2, 0.3), lay(SPREAD, [K(40, 1.08, 0.14, 0.07, { lift: 0.05 }), K(350, 1.22, 0.16, 0.07, { lift: 0.14, turn: 20 }), K(300, 1.16, 0.16, 0.068, { lift: 0.22, turn: 45 }), K(260, 0.92, 0.12, 0.064, { lift: 0.28, turn: 70 })], { depth: -0.03, hug: 0.3 })),
    ],
  },
  turned: {
    label: 'Turned',
    note: 'Open at the front. A broad lily rises round the back on the diagonal, leaning back to the left, so the hollow it holds opens forward in a slanting mouth; at either side of the mouth a swell turns outward like the lip of a shell, one high on the right, one low on the left; a crest rolls forward over the mouth from above; the honey lies deep in the hollow’s back wall.',
    layers: [
      layer('lily', 0, { honey: { amount: 1, core: 0.4, patches: [[0.15, 0.35, 0, 0.6], [0.55, 0.8, -0.2, 0.6]] }, grains: { amount: 0.5, along: [0.35, 0.5], spread: 0.6 }, seam: 0.8 }, E(0.3, 0.32), lay(TURNED, [K(80, 0.2, 0.3, 0.11), K(140, 0.4, 0.33, 0.11), K(200, 0.62, 0.34, 0.11), K(260, 0.8, 0.32, 0.105), K(300, 0.9, 0.28, 0.1)], { depth: 0.26, hug: 0.9 })),
      layer('lily', 0.2, { honey: { amount: 0.6, core: 0.35, patches: [[0.3, 0.5, -0.3, 0.5]] }, grains: { amount: 0.4, along: [0.6, 0.8], spread: 0.5 }, seam: 0.7 }, E(0.36, 0.44), lay(TURNED, [K(50, 0.15, 0.46, 0.1), K(110, 0.45, 0.54, 0.1), K(175, 0.8, 0.56, 0.1), K(240, 1.12, 0.52, 0.098), K(300, 1.3, 0.44, 0.094), K(335, 1.36, 0.34, 0.09, { lift: 0.04 })], { depth: 0.12, hug: 0.85, lip: 0.18 })),
      layer('swell', 0.45, { honey: { amount: 0.3, along: [0, 0.4], spread: 0.6, core: 0.5 }, grains: { amount: 0.4, along: [0.2, 0.7], spread: 0.5 }, seam: 0.5 }, E(0.32, 0.46), lay(TURNED, [K(78, 0.12, 0.28, 0.095), K(64, 0.4, 0.32, 0.094, { lift: 0.04, turn: -20 }), K(56, 0.75, 0.3, 0.09, { lift: 0.1, turn: -40 }), K(51, 1.05, 0.24, 0.085, { lift: 0.18, turn: -58 }), K(48, 1.25, 0.14, 0.08, { lift: 0.25, turn: -68 })], { depth: 0.06, hug: 0.5, lip: 0.3 })),
      layer('swell', 0.55, { honey: { amount: 0 }, grains: { amount: 0.5, along: [0.2, 0.8], spread: 0.5 }, seam: 0.5 }, E(0.32, 0.42), lay(TURNED, [K(318, 1.25, 0.18, 0.088), K(306, 0.95, 0.28, 0.09, { lift: 0.04, turn: 20 }), K(299, 0.62, 0.32, 0.094, { lift: 0.1, turn: 40 }), K(295, 0.32, 0.28, 0.094, { lift: 0.18, turn: 55 }), K(292, 0.1, 0.2, 0.09, { lift: 0.25, turn: 65 })], { depth: 0.06, hug: 0.5, lip: 0.3 })),
      layer('swell', 0.7, { honey: { amount: 0 }, grains: { amount: 0.4, along: [0, 0.4], spread: 0.6 }, seam: 0.6 }, E(0.34, 0.5), lay(TURNED, [K(160, 0.6, 0.4, 0.09), K(195, 1.05, 0.44, 0.088), K(240, 1.42, 0.38, 0.084), K(310, 1.6, 0.3, 0.08, { lift: 0.06 }), K(10, 1.46, 0.2, 0.075, { lift: 0.16, turn: 25 })], { depth: 0.0, hug: 0.7, lip: 0.38 })),
      layer('line', 0.88, { honey: { amount: 0 }, grains: { amount: 0.3, along: [0, 0.3], spread: 0.6 }, seam: 0.6 }, E(0.2, 0.3), lay(TURNED, [K(250, 1.52, 0.14, 0.07, { lift: 0.05 }), K(210, 1.28, 0.16, 0.07, { lift: 0.1, turn: 20 }), K(170, 0.95, 0.15, 0.068, { lift: 0.16, turn: 45 }), K(150, 0.6, 0.12, 0.064, { lift: 0.22, turn: 65 })], { depth: -0.04, hug: 0.3 })),
    ],
  },
}

/** Each layer meshed; soft occlusion among them all. */
export function buildComposition(comp, { stations = 340, across = 24, rim = 8 } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const built = comp.layers.map((layer) => buildBand(layer.band, { stations, across, rim, occlusion: false }))
  const discs = built.flatMap((b) => discsOf(b.mids, b.length, 46, 6))
  for (const b of built) b.ao = occlusionFrom(b.position, b.normal, discs)
  const lo = [Infinity, Infinity, Infinity]
  const hi = [-Infinity, -Infinity, -Infinity]
  for (const b of built) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], b.bounds[k])
    hi[k] = Math.max(hi[k], b.bounds[k + 3])
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  return { built, bounds: [...lo, ...hi], meshMs: Math.round(t1 - t0) }
}

/**
 * A layer's honey (or grains) at a place: along its length s in [0, 1], across q in [-1, 1], through u in
 * [-1, 1]. Held in `patches` [from, to, side, spread] along it (or one, from `along`, `side`, `spread`), and
 * only within `core` of its middle, under a clear skin on either face.
 */
function matterAt(m, s, q, u) {
  if (!m || !m.amount) return 0
  const core = m.core ?? 0.55
  const through = 1 - smooth(core, core + 0.3, Math.abs(u))
  const patches = m.patches ?? [[...(m.along ?? [0, 1]), m.side ?? 0, m.spread ?? 0.7]]
  const soft = m.soften ?? 0.1
  let most = 0
  for (const [s0, s1, side = 0, spread = 0.7] of patches) {
    const along = smooth(s0 - soft, s0 + soft, s) * (1 - smooth(s1 - soft, s1 + soft, s))
    const across = 1 - smooth(spread * 0.55, spread, Math.abs(q - side))
    most = Math.max(most, along * across)
  }
  return m.amount * most * through
}

const SDF_RANGE = 0.1
const SEAM_RANGE = 0.08
const LIGHT = norm([-0.55, 0.62, 0.55])

/**
 * The bake: over the union's box, at `voxel` metres, two RGBA volumes.
 *   shape: R signed distance (±SDF_RANGE), G how far through its nearest layer (-1 … 1), B how far to the next
 *          layer beyond the nearest (a meeting of two layers where it is small), A which layer is nearest
 *          (its index + 1, over 255; 0 none);
 *   matter: R honey, G grains, B glass toward the light (0 … 1.2 m), A the nearest layer's age.
 * Voxel (i, j, k) is the place box + voxel × (i, j, k).
 * Each layer's mid-surface is sampled and splatted: near a sample the distance is to its tangent plane less
 * the half-thickness, further off to the sample itself, so a rounded edge comes out round.
 */
export function bakeComposition(comp, made, { voxel = 0.018 } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const margin = 0.1
  const box = [made.bounds[0] - margin, Math.max(made.bounds[1] - margin, -0.05), made.bounds[2] - margin, made.bounds[3] + margin, made.bounds[4] + margin, made.bounds[5] + margin]
  const dims = [0, 1, 2].map((k) => Math.ceil((box[k + 3] - box[k]) / voxel) + 1)
  const [nx, ny, nz] = dims
  const N = nx * ny * nz
  const d1 = new Float32Array(N).fill(SDF_RANGE)
  const d2 = new Float32Array(N).fill(SDF_RANGE)
  const owner = new Int16Array(N).fill(-1)
  const thr = new Float32Array(N)
  const sAt = new Float32Array(N)
  const qAt = new Float32Array(N)
  const spacing = 0.02
  made.built.forEach((b, li) => {
    const stride = Math.max(1, Math.round(spacing / (b.length / b.mids.length)))
    for (let i = 0; i < b.mids.length; i += stride) {
      const { sec, s } = b.mids[i]
      const width = sec.wL + sec.wR
      const nA = Math.max(2, Math.ceil(width / spacing) + 1)
      const h = sec.h
      const R = h + 0.05
      for (let k = 0; k < nA; k++) {
        const a = -sec.wL + (width * k) / (nA - 1)
        const m = sec.mid(a)
        const n = sec.normal(a)
        const q = a < 0 ? a / Math.max(sec.wL, 1e-4) : a / Math.max(sec.wR, 1e-4)
        const i0 = Math.max(0, Math.floor((m[0] - R - box[0]) / voxel))
        const i1 = Math.min(nx - 1, Math.ceil((m[0] + R - box[0]) / voxel))
        const j0 = Math.max(0, Math.floor((m[1] - R - box[1]) / voxel))
        const j1 = Math.min(ny - 1, Math.ceil((m[1] + R - box[1]) / voxel))
        const k0 = Math.max(0, Math.floor((m[2] - R - box[2]) / voxel))
        const k1 = Math.min(nz - 1, Math.ceil((m[2] + R - box[2]) / voxel))
        // (A sample at its edge or end is a ball, so the round edge comes out where the mesh has it.)
        const lat = k === 0 || k === nA - 1 || i === 0 || i + stride >= b.mids.length ? 0 : spacing * 0.75
        for (let z = k0; z <= k1; z++) {
          const vz = box[2] + z * voxel - m[2]
          for (let y = j0; y <= j1; y++) {
            const vy = box[1] + y * voxel - m[1]
            let o = x0Index(i0, y, z)
            for (let x = i0; x <= i1; x++, o++) {
              const vx = box[0] + x * voxel - m[0]
              const dn = vx * n[0] + vy * n[1] + vz * n[2]
              const lx = vx - dn * n[0]
              const ly = vy - dn * n[1]
              const lz = vz - dn * n[2]
              const l = Math.sqrt(lx * lx + ly * ly + lz * lz)
              const dist = (l < lat ? Math.abs(dn) : Math.sqrt((l - lat) * (l - lat) + dn * dn)) - h
              // The nearest layer and its distance; the nearest of any other layer.
              if (owner[o] === li) {
                if (dist < d1[o]) {
                  d1[o] = dist
                  thr[o] = Math.max(-1, Math.min(1, dn / Math.max(h, 1e-4)))
                  sAt[o] = s / b.length
                  qAt[o] = q
                }
              } else if (dist < d1[o]) {
                d2[o] = d1[o]
                d1[o] = dist
                owner[o] = li
                thr[o] = Math.max(-1, Math.min(1, dn / Math.max(h, 1e-4)))
                sAt[o] = s / b.length
                qAt[o] = q
              } else if (dist < d2[o]) d2[o] = dist
            }
          }
        }
      }
    }
  })
  function x0Index(x, y, z) {
    return x + nx * (y + ny * z)
  }

  // Flat where it meets the ground, as its meshes are.
  for (let y = 0; y < ny; y++) {
    const below = -(box[1] + y * voxel)
    if (below <= 0) continue
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const o = x0Index(x, y, z)
      d1[o] = Math.max(d1[o], below)
    }
  }

  // Glass toward the light, from each place in or near the glass.
  const toLight = new Float32Array(N)
  const step = voxel
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const o = x0Index(x, y, z)
        if (d1[o] > 0.02) continue
        let px = x
        let py = y
        let pz = z
        let glass = 0
        for (let k = 0; k < 90; k++) {
          px += LIGHT[0]
          py += LIGHT[1]
          pz += LIGHT[2]
          const ix = Math.round(px)
          const iy = Math.round(py)
          const iz = Math.round(pz)
          if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) break
          if (d1[x0Index(ix, iy, iz)] < 0) glass += step
        }
        toLight[o] = glass
      }

  const shape = new Uint8Array(N * 4)
  const matter = new Uint8Array(N * 4)
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
  for (let o = 0; o < N; o++) {
    const li = owner[o]
    const layer = li >= 0 ? comp.layers[li] : null
    shape[o * 4] = byte(d1[o] / (2 * SDF_RANGE) + 0.5)
    shape[o * 4 + 1] = byte(thr[o] * 0.5 + 0.5)
    shape[o * 4 + 2] = byte((d2[o] - d1[o]) / SEAM_RANGE)
    shape[o * 4 + 3] = li + 1
    if (layer && d1[o] < 0.02) {
      matter[o * 4] = byte(matterAt(layer.honey, sAt[o], qAt[o], thr[o]))
      matter[o * 4 + 1] = byte(matterAt({ core: 0.85, ...layer.grains }, sAt[o], qAt[o], thr[o]))
    }
    matter[o * 4 + 2] = byte(toLight[o] / 1.2)
    matter[o * 4 + 3] = byte(layer ? layer.age : 0)
  }
  const seams = comp.layers.map((l) => l.seam ?? 0.5)
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  return { dims, box: [box[0], box[1], box[2]], voxel, range: SDF_RANGE, seamRange: SEAM_RANGE, shape, matter, seams, ms: Math.round(t1 - t0) }
}
