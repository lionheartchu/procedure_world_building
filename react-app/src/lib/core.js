import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'

/**
 * Study 36 (docs/36-core-mature.md): the mature Core, a first procedural study.
 *
 * The Core is matter that has gathered at one place over a long history and become one sculptural body. Here it
 * is built from that history, epoch by epoch:
 *
 *   - its oldest epochs are consolidated into one grounded bulk (a few fused, leaning masses on a broad foot,
 *     inclined toward where most of their matter came from)
 *   - each later epoch adds a stratum: one broad, thick, curved band of matter that wraps round what is
 *     already there, from the side its matter arrived on, turning as it goes. Its older end is fused into the
 *     body; its newer end is freer, lifting away from it. Older strata fuse more deeply than newer ones
 *   - inside, what each part is made of is kept as a volume (`volume`): when it formed (age), its irregular
 *     material domains (drawn out along its own growth, never cells), and where warm matter was laid in it
 *     (honey and amber), all bounded by the body
 *
 * The body is one signed field (bulk and strata joined smoothly, older joins wider), meshed by surface nets
 * (lib/isosurface.js), so it is one closed, smooth object.
 *
 * Its history here is SYNTHETIC (`syntheticHistory`): a seeded list of arrivals, labelled as such in everything
 * built from it. Nothing in the Habitat's simulation feeds it yet. The same construction would take real
 * arrivals (their times, amounts, directions and warmth) in their place: a prefix of a history is an earlier
 * Core (`matter`), and the epochs' directions turn its growth.
 */

export const CORE = {
  /** The mature Core's height (m), when its whole history has arrived. */
  height: 2.3,
  /** Epochs in a history (the oldest few consolidate into the bulk). */
  epochs: 10,
  /** Mesh grid spacing (m), and the history volume's resolution along its longest side. */
  cell: 0.032,
  volume: 96,
}

/**
 * Two constructions, the same language (sizes as shares of the height):
 *   - folded: a compact folded mass; more of its history consolidated, its strata wrapped close and sweeping
 *     both ways, little lift
 *   - sweeping: a directional mass; less consolidated, leaning toward where its matter came from, its newer
 *     strata reaching further and lifting more on that side
 */
export const CONSTRUCTIONS = {
  folded: { label: 'Folded', bulk: 0.5, aspect: 1.1, lean: 0.22, reach: [0.62, 0.95], lift: [0.05, 0.15], embed: 0.6, width: [0.17, 0.24], thick: [0.04, 0.054], slope: 0.14, tilt: [0.45, 0.75], spread: 0.9, twist: 1.1, alternate: 0.85, k: [0.2, 0.1], low: 0.4 },
  sweeping: { label: 'Sweeping', bulk: 0.38, aspect: 1.25, lean: 0.38, reach: [0.7, 1.1], lift: [0.07, 0.22], embed: 0.45, width: [0.17, 0.25], thick: [0.036, 0.05], slope: 0.2, tilt: [0.5, 0.85], spread: 0.7, twist: 1.3, alternate: 0.6, k: [0.19, 0.09], low: 0.45 },
  /**
   * Study 38's limited refinement of Folded: Folded as it is, less what made it read as an organ. Its newest
   * strata are laid lower and lift less, so none rises into a stub at its top; a stratum runs on less far beyond
   * what holds it, so none rings empty air like a rim; and it is meshed finer, so thin ends are not serrated.
   * And not every arrival lays a stratum: a newer one, now and then, thickens the stratum before it and leaves
   * its warm matter inside it instead (accumulation as local thickening and deposition, not always a new layer).
   */
  refined: {
    label: 'Folded, refined',
    bulk: 0.35,
    aspect: 1.1,
    lean: 0.22,
    reach: [0.62, 0.95],
    lift: [0.1, 0.26],
    embed: 0.6,
    width: [0.17, 0.24],
    thick: [0.04, 0.054],
    slope: 0.14,
    tilt: [0.45, 0.75],
    spread: 0.9,
    twist: 1.0,
    alternate: 0.6,
    k: [0.2, 0.1],
    low: 0.3,
    top: 0.74,
    beyond: 0.65,
    flare: 1.25,
    merge: 0.2,
    thicken: 0.3,
    bulkK: 0.16,
    lens: 0.6,
    // Its masses (heights and the y radius as shares of its height, other radii and shifts as shares of its
    // breadth; shift along the lean, and to its side; tilt in leans): a broad, low base; the body; an upper body
    // carried forward along the lean; a low lobe out to the other side.
    masses: [
      { y: 0.12, r: [0.52, 0.18, 0.42], tilt: 0.1, shift: [-0.08, 0.04] },
      { y: 0.38, r: [0.4, 0.3, 0.34], tilt: 1.0, shift: [0.04, -0.02] },
      { y: 0.68, r: [0.3, 0.2, 0.24], tilt: 1.6, shift: [0.3, 0.08] },
      { y: 0.22, r: [0.26, 0.18, 0.24], tilt: 0.3, shift: [0.2, -0.42] },
    ],
    // What is taken away again, smoothly: only a waist, scooped from the front between the body and its upper
    // body, so it narrows there and swells again above.
    carves: [{ y: 0.55, r: [0.2, 0.11, 0.28], tilt: 0.6, shift: [0.38, 0.3] }],
    carveK: 0.08,
    // A stratum swells in its middle (by up to this share), and its free end turns back against its curl (up
    // to this many radians), each its own amount, either way.
    swell: 0.3,
    counter: 1.1,
    cell: 0.024,
  },
  /**
   * Study 38's next refinement of Folded: its body built by its own accumulation. Its masses are only a small
   * core (a low, broad foot and a modest body); the strata of its consolidated history, thicker, broader and
   * less buried, joined wider, lie over it one after another, each on its own diagonal, and are its volume:
   * broad, interconnected curved masses rather than rounded blobs. Its newest strata are its few freer folds.
   */
  matured: {
    label: 'Folded, matured',
    bulk: 0.5,
    aspect: 1.1,
    lean: 0.24,
    reach: [0.62, 0.95],
    lift: [0.06, 0.18],
    embed: 0.6,
    width: [0.17, 0.24],
    thick: [0.04, 0.054],
    slope: 0.14,
    tilt: [0.45, 0.75],
    spread: 1.5,
    twist: 1.0,
    alternate: 0.5,
    k: [0.2, 0.1],
    low: 0.4,
    top: 0.72,
    beyond: 0.45,
    flare: 1.0,
    merge: 0.25,
    thicken: 0.3,
    masses: [
      { y: 0.12, r: [0.3, 0.17, 0.27], tilt: 0.2, shift: [-0.03, 0] },
      { y: 0.42, r: [0.23, 0.38, 0.21], tilt: 1.0, shift: [0.02, 0] },
    ],
    // Its consolidated strata: broader, much thicker, less buried, joined wider, and reaching higher.
    fused: { W: 1.4, T: 1.2, embed: 0.5, k: 0.24, range: [0.18, 0.72], reach: 1.0 },
    swell: 0.2,
    lens: 0.3,
    counter: 0.8,
    // Its strata face half the way they came from, half round the body (by the golden angle), so it grows round
    // itself, compact, rather than out to one side; and their ends thin as they close.
    orbit: 0.22,
    endTaper: 0.55,
    cell: 0.024,
  },
  /**
   * Study 38's attempt to break Matured, flowing's concentric organisation (its ear): Folded's body, its
   * consolidated strata sunk into it, and only a few younger strata, each a different gesture: unlike strata
   * that all wrap one way round one axis, they are inclined against each other, face different sides, and two
   * of them turn over at their ends, curving the other way (see `roles` in coreForm). No ear; but in clay, from
   * most sides, still a wrapped object: a sack gathered at its top.
   */
  counter: {
    label: 'Folded, counter-curved',
    bulk: 0.5,
    aspect: 1.1,
    lean: 0.22,
    reach: [0.62, 0.95],
    lift: [0.05, 0.15],
    embed: 0.6,
    width: [0.17, 0.24],
    thick: [0.04, 0.054],
    slope: 0.14,
    tilt: [0.45, 0.75],
    spread: 0.9,
    twist: 1.1,
    alternate: 0.85,
    k: [0.26, 0.18],
    low: 0.4,
    thicken: 0.3,
    // Its consolidated strata sunk into its bulk (only broad swellings of it), joined wide.
    fused: { embed: 1.1, k: 0.3, T: 1.2 },
    // Its younger strata: three sweeps, each its own gesture, from the first three newer arrivals; later
    // arrivals thicken whichever lies most toward where they came from. A dominant sweep, broad, reaching far
    // round, turning over at its end; a counter-sweep inclined the other way, lower, from well round the body,
    // thick and nearly fused; and a short, thick one emerging higher on another side, turning over too.
    roles: [
      { level: 0.45, tilt: 0.55, ta: 0, face: 0, reach: 1.35, w: 1.35, t: 1.1, lift: 0.8, flare: 0.6, roll: { p: 1, phi: [0.15, 0.4], RB: [0.22, 0.3], beta: [0.9, 1.3], kB: 0.55 } },
      { level: 0.3, tilt: -0.6, ta: 0.8, face: 2.2, reach: 1.0, w: 1.1, t: 1.35, lift: 0.5, flare: 0.3 },
      { level: 0.75, tilt: 0.9, ta: -1.2, face: -1.9, reach: 0.7, w: 1.0, t: 1.25, lift: 1.4, flare: 1.0, roll: { p: 1, phi: [0.3, 0.6], RB: [0.16, 0.22], beta: [0.7, 1.0], kB: 0.5 } },
    ],
    cell: 0.024,
  },
  /** The same, its strata mostly one way round, sweeping further: more flowing, but from the front a spiral. */
  maturedFlow: {
    label: 'Folded, matured (flowing)',
    bulk: 0.5,
    aspect: 1.1,
    lean: 0.24,
    reach: [0.62, 0.95],
    lift: [0.06, 0.18],
    embed: 0.6,
    width: [0.17, 0.24],
    thick: [0.04, 0.054],
    slope: 0.14,
    tilt: [0.45, 0.75],
    spread: 0.9,
    twist: 1.0,
    alternate: 0.75,
    k: [0.2, 0.1],
    low: 0.4,
    top: 0.72,
    beyond: 0.45,
    flare: 1.0,
    merge: 0.25,
    thicken: 0.3,
    masses: [
      { y: 0.12, r: [0.3, 0.17, 0.27], tilt: 0.2, shift: [-0.03, 0] },
      { y: 0.42, r: [0.23, 0.38, 0.21], tilt: 1.0, shift: [0.02, 0] },
    ],
    // Its consolidated strata: broader, much thicker, less buried, joined wider, and reaching higher.
    fused: { W: 1.4, T: 1.2, embed: 0.5, k: 0.24, range: [0.18, 0.72] },
    swell: 0.2,
    lens: 0.3,
    counter: 0.8,
    // Its strata face half the way they came from, half round the body (by the golden angle), so it grows round
    // itself, compact, rather than out to one side; and their ends thin as they close.
    orbit: 0.22,
    endTaper: 0.55,
    cell: 0.024,
  },
}

const TAU = Math.PI * 2
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
const smax = (a, b, k) => -smin(-a, -b, k)

/* --- the history ----------------------------------------------------------- */

/**
 * A SYNTHETIC history, for this study only: `epochs` arrivals, oldest first. Each brings an amount of matter
 * from a direction (azimuth, radians: x = cos, z = sin), at a time t (0 oldest .. 1 newest), some of it warm
 * (honey-toned matter: 0 none .. 1 much). `bias` is the direction most arrivals came from, `focus` how closely
 * they kept to it (0 from anywhere .. 1 always from there), `warmth` how often matter arrived warm. The
 * direction drifts slowly over the life, as a place's neighbours and air change.
 */
export function syntheticHistory(seed, { bias = 0.6, focus = 0.6, warmth = 0.5 } = {}) {
  const random = mulberry32((seed | 0) * 7919 + 0x36c)
  const n = CORE.epochs
  let drift = (random() - 0.5) * 0.9
  const epochs = []
  for (let i = 0; i < n; i++) {
    drift += (random() - 0.5) * 0.55
    const scatter = (1 - focus) * (random() * 2 - 1) * 1.8
    const warmArrival = random() < 0.2 + 0.6 * warmth
    epochs.push({
      t: i / (n - 1),
      dir: bias + drift + scatter,
      amount: (0.75 + 0.5 * random()) * (1.3 - 0.6 * (i / (n - 1))),
      warm: warmArrival ? (0.4 + 0.6 * random()) * (0.45 + 0.55 * warmth) : 0.08 * random(),
      seed: Math.floor(random() * 1e9),
    })
  }
  return { synthetic: true, seed, bias, focus, warmth, epochs }
}

/* --- the form ---------------------------------------------------------------- */

/** A rotation (row-major 3 × 3, world into its frame) whose frame has `x` and `up` as its x and y axes. */
function frameOf(x, up) {
  const z = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]
  return [x[0], x[1], x[2], up[0], up[1], up[2], z[0], z[1], z[2]]
}
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

/** A rotated ellipsoid's (approximate) signed distance. */
function ellipsoid(e, x, y, z) {
  const px = x - e.c[0]
  const py = y - e.c[1]
  const pz = z - e.c[2]
  const m = e.m
  const qx = (m[0] * px + m[1] * py + m[2] * pz) / e.r[0]
  const qy = (m[3] * px + m[4] * py + m[5] * pz) / e.r[1]
  const qz = (m[6] * px + m[7] * py + m[8] * pz) / e.r[2]
  const k0 = Math.hypot(qx, qy, qz)
  const k1 = Math.hypot(qx / e.r[0], qy / e.r[1], qz / e.r[2])
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(e.r[0], e.r[1], e.r[2])
}

/** The bulk: its fused masses (oldest first). */
export function bulkDistance(form, x, y, z) {
  let d = Infinity
  for (const e of form.masses) d = d === Infinity ? ellipsoid(e, x, y, z) : smin(d, ellipsoid(e, x, y, z), form.bulkK)
  return d
}

/**
 * One stratum's signed distance, and (into `out`, when given) where the point lies in it: along its sweep
 * (arc, m), across its width (along), through its thickness (across), and its radius from its axis.
 */
export function stratumDistance(s, x, y, z, out = null) {
  const px = x - s.o[0]
  const py = y - s.o[1]
  const pz = z - s.o[2]
  const far = Math.hypot(px, py, pz) - s.bound
  if (far > 0.25 && !out) return far
  const m = s.m
  const qx = m[0] * px + m[1] * py + m[2] * pz
  const qy = m[3] * px + m[4] * py + m[5] * pz
  const qz = m[6] * px + m[7] * py + m[8] * pz
  const r = Math.hypot(qx, qz)
  let a = Math.atan2(qz, qx) - s.mid
  a -= TAU * Math.round(a / TAU)
  const u = clamp(a / s.half, -1, 1)
  const f = (u + 1) * 0.5 * (s.n - 1)
  const i0 = Math.min(s.n - 2, Math.floor(f))
  const t = f - i0
  const at = (tab) => tab[i0] + (tab[i0 + 1] - tab[i0]) * t
  const R = at(s.R)
  const H = at(s.H)
  const W = at(s.W)
  const T = at(s.T)
  const c = at(s.C)
  const sn = at(s.S)
  const dh = qy - H
  const dr = r - R
  const along = c * dh + sn * dr
  const across = -sn * dh + c * dr
  // A slab, W wide and T thick (half), its edges rounded by a little over half its thickness: substantial, its
  // edges soft but defined, as cast glass is.
  // (A stratum may swell as a lens: thickest along its middle, thinning toward its edges, its section rounded.)
  const Tl = s.lens ? T * (1 - s.lens + s.lens * Math.sqrt(Math.max(1 - (along / W) ** 2, 0.04))) : T
  const rr = 0.6 * Tl
  const qa = Math.abs(along) - (W - rr)
  const qc = Math.abs(across) - (Tl - rr)
  let d = Math.hypot(Math.max(qa, 0), Math.max(qc, 0)) + Math.min(Math.max(qa, qc), 0) - rr
  // Its ends, rounded: cut across its sweep, the cut's edges softened by about its thickness.
  const over = (Math.abs(a) - s.half) * Math.max(r, 0.25)
  d = smax(d, over, 0.9 * T)
  if (out) {
    out.arc = a * Math.max(r, 0.25)
    out.along = along
    out.across = across
    out.u = u
    out.W = W
    out.T = T
  }
  return d
}

/** The whole body, as far as stratum `upto` (all, by default): bulk and strata fused, on a flat foot. */
export function bodyDistance(form, x, y, z, upto = form.strata.length) {
  let d = bulkDistance(form, x, y, z)
  for (let i = 0; i < upto; i++) {
    const s = form.strata[i]
    d = smin(d, stratumDistance(s, x, y, z), s.k)
  }
  if (form.carves) for (const c of form.carves) d = smax(d, -ellipsoid(c, x, y, z), form.carveK)
  return smax(d, -y, form.footK)
}

/** Along a ray from `o` in direction `dir`, the outermost radius (up to 3 m) where the field so far is inside; -1 where it is nowhere. */
function outerRadius(form, upto, o, dir) {
  let inside = -1
  for (let r = 3; r >= 0.05; r -= 0.04) {
    if (bodyDistance(form, o[0] + dir[0] * r, o[1] + dir[1] * r, o[2] + dir[2] * r, upto) < 0) {
      inside = r
      break
    }
  }
  if (inside < 0) return -1
  let lo = inside
  let hi = inside + 0.04
  for (let k = 0; k < 10; k++) {
    const mid = (lo + hi) / 2
    if (bodyDistance(form, o[0] + dir[0] * mid, o[1] + dir[1] * mid, o[2] + dir[2] * mid, upto) < 0) lo = mid
    else hi = mid
  }
  return lo
}

/**
 * The Core's form from a history: how much of it has arrived (`matter`: 0.3 an early Core .. 1 the mature one;
 * a prefix of the same history, so the same seed grows one family) and its construction.
 */
export function coreForm(history, { matter = 1, construction = 'folded' } = {}) {
  const C = CONSTRUCTIONS[construction] ?? CONSTRUCTIONS.folded
  const all = history.epochs
  const m = clamp(Math.round(3 + 7 * matter), 3, all.length)
  const epochs = all.slice(0, m)
  const total = all.reduce((a, e) => a + e.amount, 0)
  const got = epochs.reduce((a, e) => a + e.amount, 0)
  const H = CORE.height * Math.cbrt(got / total)
  const F = (H / C.aspect) * 1.05
  const nb = clamp(Math.round(m * C.bulk), 2, m - 1)
  const old = epochs.slice(0, nb)
  // The bulk leans toward where its matter came from, as an amount-weighted mean.
  let sx = 0
  let sz = 0
  for (const e of old) {
    sx += Math.cos(e.dir) * e.amount
    sz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(sz, sx)
  const d = [Math.cos(D), 0, Math.sin(D)]
  const side = [-d[2], 0, d[0]]
  const random = mulberry32(old[0].seed ^ 0x5eed)
  const jit = (k) => 1 + (random() - 0.5) * 2 * k
  const lean = (amount) => norm3([d[0] * Math.sin(amount), Math.cos(amount), d[2] * Math.sin(amount)])
  // Its spine: from the middle of its foot, leaning toward where its matter came from, bending a little aside.
  const bend = (random() - 0.5) * 0.5
  const spine = (y) => {
    const a = y * Math.tan(C.lean)
    const b = (bend * y * y) / H
    return [d[0] * a + side[0] * b, y, d[2] * a + side[2] * b]
  }
  // Its masses along the spine: a broad foot, the body, and its upper body, leaning further as they rise.
  const mass = (y, r, tilt) => {
    const upAxis = lean(tilt)
    const xAxis = norm3([d[0] * Math.cos(tilt), -Math.sin(tilt), d[2] * Math.cos(tilt)])
    return { c: spine(y), r, m: frameOf(xAxis, upAxis) }
  }
  // (A construction may give its own masses; otherwise the foot, the body and the upper body, in this order, as
  // the history's random numbers are drawn.)
  const shifted = (e, sh) => {
    e.c = [e.c[0] + (d[0] * sh[0] + side[0] * sh[1]) * F, e.c[1], e.c[2] + (d[2] * sh[0] + side[2] * sh[1]) * F]
    return e
  }
  let masses
  if (C.masses) {
    masses = C.masses.map((m) => shifted(mass(m.y * H, [m.r[0] * F * jit(0.08), m.r[1] * H * jit(0.06), m.r[2] * F * jit(0.08)], C.lean * m.tilt), m.shift))
  } else {
    const foot = C.foot ?? [0.42, 0.28]
    const U = C.upper ?? { y: 0.56, r: [0.2, 0.2, 0.18], shift: [0, 0] }
    const footMass = mass(0.15 * H, [foot[0] * F * jit(0.08), foot[1] * H, 0.34 * F * jit(0.08)], C.lean * 0.3)
    const bodyMass = mass(0.36 * H, [0.36 * F * jit(0.1), 0.3 * H * jit(0.06), 0.3 * F * jit(0.1)], C.lean)
    const upper = shifted(mass(U.y * H, [U.r[0] * F * jit(0.12), U.r[1] * H * jit(0.08), U.r[2] * F * jit(0.12)], C.lean * 1.3), U.shift)
    masses = [footMass, bodyMass, upper]
  }
  // (And what a construction takes away again, made as its masses are; drawing no random numbers.)
  const carves = (C.carves ?? []).map((m) => shifted(mass(m.y * H, [m.r[0] * F, m.r[1] * H, m.r[2] * F], C.lean * m.tilt), m.shift))
  const form = { synthetic: history.synthetic, construction, H, F, D, masses, carves, carveK: (C.carveK ?? 0.08) * H, bulkK: (C.bulkK ?? 0.18) * H, footK: 0.05 * H, strata: [], epochs: m, consolidated: nb }

  // The spine, by height (for each stratum's axis).
  const centreAt = spine
  // (A construction's lobes: its body's own thick curved slabs, laid first, so its strata lie on them.)
  for (const L of C.lobes ?? []) {
    const mix = (v) => norm3([d[0] * v[0] + side[0] * v[2], v[1], d[2] * v[0] + side[2] * v[2]])
    const axis = mix(L.axis)
    const x0 = mix(L.x)
    const dt = x0[0] * axis[0] + x0[1] * axis[1] + x0[2] * axis[2]
    const xa = norm3([x0[0] - axis[0] * dt, x0[1] - axis[1] * dt, x0[2] - axis[2] * dt])
    const at = centreAt(L.y * H)
    const o = [at[0] + (d[0] * L.shift[0] + side[0] * L.shift[1]) * F, at[1], at[2] + (d[2] * L.shift[0] + side[2] * L.shift[1]) * F]
    const lobe = { epoch: -1, fused: true, lobe: true, t: 0.04, warm: L.warm, o, m: frameOf(xa, axis), mid: L.mid, half: L.half, sense: 1, k: L.k * H, n: 33 }
    for (const key of ['R', 'H', 'W', 'T', 'C', 'S']) lobe[key] = new Float32Array(lobe.n)
    for (let j = 0; j < lobe.n; j++) {
      const t = j / (lobe.n - 1)
      const u = t * 2 - 1
      const ends = smoothstep(1, 0.7, Math.abs(u))
      lobe.R[j] = lerp(L.R[0], L.R[1], t) * H
      lobe.H[j] = lerp(L.rise[0], L.rise[1], t) * H
      lobe.W[j] = L.W * H * (0.55 + 0.45 * ends)
      lobe.T[j] = L.T * H * (0.6 + 0.4 * ends) * (1 + L.swell * Math.sin(Math.PI * t) ** 2)
      const p = lerp(L.lie[0], L.lie[1], t)
      lobe.C[j] = Math.cos(p)
      lobe.S[j] = Math.sin(p)
    }
    lobe.bound = Math.max(...lobe.R) + Math.max(...lobe.W) + Math.max(...lobe.T) + Math.max(...lobe.H.map(Math.abs)) + 0.1
    form.strata.push(lobe)
  }
  // The strata's common inclination: across the lean, one way; each within `spread` of it, as layers laid down
  // over one history lie roughly together.
  const layAzimuth = D + (Math.PI / 2) * (random() < 0.5 ? 1 : -1)
  const laySign = random() < 0.5 ? 1 : -1
  const younger = epochs.slice(nb)
  // Every epoch lays a stratum. The oldest (`fused`, those consolidated into the bulk) lie deep in it, broad and
  // thick, joined widely: on its surface they leave only soft broad ridges, from whichever side each came; the
  // younger lie over them, freer the newer they are.
  const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  // `v` turned by `phi` about the unit axis `t`.
  const turnAbout = (v, t, phi) => {
    const c = Math.cos(phi)
    const sn = Math.sin(phi)
    const tv = cross(t, v)
    const td = dot(t, v) * (1 - c)
    return [v[0] * c + tv[0] * sn + t[0] * td, v[1] * c + tv[1] * sn + t[1] * td, v[2] * c + tv[2] * sn + t[2] * td]
  }
  /**
   * A stratum's second arc, turning the other way: from its free end, on along the same tangent at the same
   * breadth, thickness and lie, curving away from the body about a centre beyond it; that centre turned about
   * the tangent by `phi` (signed by `side`), so the stratum twists as it turns over. `o` and `axis` its first
   * arc's centre and axis; `L` the construction's ranges (RB its radius and beta its sweep, in heights and
   * radians; phi; kB its join as a share of the first arc's).
   */
  const rollFrom = (s, o, axis, side, r, pick, L) => {
    const dirOf = (m, th) => {
      const f = [Math.cos(th), 0, Math.sin(th)]
      return [m[0] * f[0] + m[3] * f[1] + m[6] * f[2], m[1] * f[0] + m[4] * f[1] + m[7] * f[2], m[2] * f[0] + m[5] * f[1] + m[8] * f[2]]
    }
    const jJ = s.sense > 0 ? s.n - 1 : 0
    const point = (j) => add(add(o, axis, s.H[j]), dirOf(s.m, s.mid + s.half * ((j / (s.n - 1)) * 2 - 1)), s.R[j])
    const J = point(jJ)
    const tJ = norm3(add(J, point(jJ - 2 * s.sense), -1))
    const nJ = dirOf(s.m, s.mid + s.half * s.sense)
    const wA = norm3(add(axis.map((x) => x * s.C[jJ]), nJ, s.S[jJ]))
    let th = norm3(add(axis.map((x) => -x * s.S[jJ]), nJ, s.C[jJ]))
    if (dot(th, nJ) < 0) th = th.map((x) => -x)
    const phi = side * pick(L.phi ?? [0.3, 0.8])
    const RB = H * pick(L.RB ?? [0.12, 0.22])
    const nB = turnAbout(th, tJ, phi)
    const cB = add(J, nB, RB)
    const xB = nB.map((x) => -x)
    const axisB = norm3(cross(tJ, xB))
    const beta = pick(L.beta ?? [0.8, 1.4])
    const WJ = s.W[jJ]
    const TJ = s.T[jJ]
    const et = C.endTaper ?? 0.72
    const back = Math.min(0.5, (0.8 * TJ) / RB)
    const b = {
      epoch: s.epoch,
      fused: s.fused,
      fold: true,
      t: s.t,
      warm: s.warm,
      o: cB,
      m: frameOf(xB, axisB),
      mid: (beta - back) / 2,
      half: (beta + back) / 2,
      sense: 1,
      k: s.k * (L.kB ?? 0.45),
      n: 25,
      lens: s.lens,
    }
    for (const key of ['R', 'H', 'W', 'T', 'C', 'S']) b[key] = new Float32Array(b.n)
    const lie0 = Math.atan2(dot(wA, xB), dot(wA, axisB))
    const turnB = -lie0 * (L.relax ?? 0.5) + (r() - 0.5) * C.twist
    for (let j = 0; j < b.n; j++) {
      const u = (j / (b.n - 1)) * 2 - 1
      const q = clamp((b.mid + b.half * u) / beta, 0, 1)
      const ends = smoothstep(1, 0.7, u)
      b.R[j] = RB
      b.W[j] = Math.max(WJ * lerp(1, L.narrow ?? 0.75, q) * (0.62 + 0.38 * ends), TJ * 2.2)
      b.T[j] = TJ * (et + (1 - et) * ends)
      const p = lie0 + turnB * q
      b.C[j] = Math.cos(p)
      b.S[j] = Math.sin(p)
    }
    b.bound = RB + WJ + TJ + 0.1
    return b
  }

  // (Where the construction gives its younger strata roles, a few broad sweeps, each its own gesture: the
  // first arrivals lay them, in order, and later arrivals thicken whichever lies most toward where they came
  // from. Their faces are set about the younger arrivals' mean direction.)
  let rolesLaid = 0
  let yx = 0
  let yz = 0
  for (const e of younger) {
    yx += Math.cos(e.dir) * e.amount
    yz += Math.sin(e.dir) * e.amount
  }
  const Dy = Math.atan2(yz, yx)
  epochs.forEach((e, idx) => {
    const fused = idx < nb
    const k = fused ? idx : idx - nb
    const r = mulberry32(e.seed)
    const pick = ([a, b]) => lerp(a, b, r())
    let role = null
    if (C.roles && !fused) {
      if (rolesLaid >= C.roles.length) {
        let best = null
        let bestD = Infinity
        for (const t of form.strata) {
          if (t.fused || t.fold || t.face === undefined) continue
          const dd = Math.abs(Math.atan2(Math.sin(t.face - e.dir), Math.cos(t.face - e.dir)))
          if (dd < bestD) {
            bestD = dd
            best = t
          }
        }
        if (best) {
          const f = 1 + C.thicken * clamp(e.amount / 1.1, 0.5, 1.3)
          const i = form.strata.indexOf(best)
          const next = form.strata[i + 1]
          for (const p of next && next.fold && next.epoch === best.epoch ? [best, next] : [best]) {
            for (let j = 0; j < p.n; j++) {
              p.T[j] *= f
              p.W[j] *= 1 + (f - 1) * 0.25
            }
            p.warm = Math.max(p.warm, e.warm)
            p.bound += Math.max(...p.T) * (f - 1) + 0.05
          }
        }
        return
      }
      role = C.roles[rolesLaid++]
    }
    // (Where the construction says, a newer arrival now and then lays no stratum of its own: it thickens the one
    // before it, and its warm matter is left inside that one.)
    if (C.merge && !fused && k > 0 && form.strata.length > 0) {
      const prev = form.strata[form.strata.length - 1]
      if (!prev.fused && mulberry32(e.seed ^ 0x6d65)() < C.merge) {
        const f = 1 + C.thicken * clamp(e.amount / 1.1, 0.5, 1.3)
        for (let j = 0; j < prev.n; j++) {
          prev.T[j] *= f
          prev.W[j] *= 1 + (f - 1) * 0.25
        }
        prev.warm = Math.max(prev.warm, e.warm)
        prev.bound += Math.max(...prev.T) * (f - 1) + 0.05
        return
      }
    }
    // Its age among the younger strata: 0 the oldest .. 1 the newest (the fused: 0).
    const rho = fused ? 0 : younger.length > 1 ? k / (younger.length - 1) : 1
    const amount = clamp(e.amount / 1.1, 0.5, 1.3)
    const level = fused ? clamp(0.1 + (0.75 * idx) / Math.max(1, nb - 1) + (r() - 0.5) * 0.3, 0, 1) : clamp(0.2 + 0.6 * rho + (r() - 0.5) * 0.45, 0, 1)
    const FS = C.fused ?? {}
    const levelUsed = role?.level !== undefined ? clamp(role.level + (level - 0.5) * 0.15, 0, 1) : level
    const o = centreAt(H * (fused ? lerp(...(FS.range ?? [0.12, 0.48]), levelUsed) : lerp(C.low, C.top ?? 0.8, levelUsed)))
    // Its axis: the spine's lean, tilted further toward one side, so each stratum crosses the body on a diagonal
    // of its own, rising one way or the other.
    let tilt = pick(C.tilt) * (r() < C.alternate ? laySign : -laySign)
    let ta = layAzimuth + (r() - 0.5) * C.spread
    // (A role's own inclination: its sign and size, and its azimuth turned from the common one.)
    if (role) {
      tilt = laySign * role.tilt + (Math.abs(tilt) - lerp(...C.tilt, 0.5)) * 0.5
      ta = layAzimuth + (role.ta ?? 0) + (ta - layAzimuth) * 0.3
    }
    const tx = Math.sin(tilt) * Math.cos(ta) + d[0] * Math.sin(C.lean)
    const tz = Math.sin(tilt) * Math.sin(ta) + d[2] * Math.sin(C.lean)
    const up = norm3([tx, Math.cos(tilt) * Math.cos(C.lean), tz])
    // Its sweep's middle faces where its matter came from (or, as far as the construction says, a way round the
    // body by the golden angle from the one before).
    const orbit = C.orbit
    const faceDir = role
      ? Dy + (role.face ?? 0) + Math.atan2(Math.sin(e.dir - Dy), Math.cos(e.dir - Dy)) * 0.3
      : orbit
        ? Math.atan2((1 - orbit) * Math.sin(e.dir) + orbit * Math.sin(D + idx * 2.39996), (1 - orbit) * Math.cos(e.dir) + orbit * Math.cos(D + idx * 2.39996))
        : e.dir
    const toward = [Math.cos(faceDir), 0, Math.sin(faceDir)]
    const dot = toward[0] * up[0] + toward[2] * up[2]
    const x = norm3([toward[0] - up[0] * dot, -up[1] * dot, toward[2] - up[2] * dot])
    const s = {
      epoch: idx,
      fused,
      t: e.t,
      warm: e.warm,
      o,
      m: frameOf(x, up),
      mid: (r() - 0.5) * 0.6,
      half: Math.PI * 0.5 * pick(C.reach) * (0.8 + 0.25 * amount) * (fused ? (C.fused?.reach ?? 1.35) : role?.reach ?? 1),
      sense: (k % 2 === 0) === (r() < C.alternate) ? 1 : -1,
      face: faceDir,
      k: (fused ? FS.k ?? 0.15 : lerp(C.k[0], C.k[1], rho)) * (H / CORE.height),
      n: 33,
      lens: C.lens && !fused ? C.lens : 0,
    }
    const Wf = H * pick(C.width) * (0.75 + 0.35 * amount) * (fused ? 1.2 * (FS.W ?? 1) : role?.w ?? 1)
    const Tf = H * pick(C.thick) * (0.85 + 0.25 * amount) * (fused ? 1.25 * (FS.T ?? 1) : role?.t ?? 1)
    if (role?.sense) s.sense = role.sense
    const slope = H * C.slope * (0.35 + 0.65 * r()) * (r() < 0.5 ? 1 : -1)
    const bow = H * (r() - 0.4) * 0.12
    // Its own turn away from lying flat on what it wraps, and its twist along its sweep (both modest: it lies on
    // the body as a scarf does, turning as it goes).
    const slant = (r() - 0.5) * 0.7
    const twist = (r() - 0.5) * C.twist
    // Only the newer strata lift much from the body.
    const lift = fused ? 0 : H * pick(C.lift) * (0.2 + 0.8 * rho * rho) * (0.15 + 0.85 * levelUsed * levelUsed) * (role?.lift ?? 1)
    // (Fused, its outer face a third of its thickness over what it lies on: a ridge, not a band.)
    const embed = fused ? Tf * (FS.embed ?? 0.7) : C.embed * Tf * (1.6 - 0.8 * rho)
    s.R = new Float32Array(s.n)
    s.H = new Float32Array(s.n)
    s.W = new Float32Array(s.n)
    s.T = new Float32Array(s.n)
    s.C = new Float32Array(s.n)
    s.S = new Float32Array(s.n)
    const upto = form.strata.length
    const dirAt = (th) => {
      const f = [Math.cos(th), 0, Math.sin(th)]
      return [s.m[0] * f[0] + s.m[3] * f[1] + s.m[6] * f[2], s.m[1] * f[0] + s.m[4] * f[1] + s.m[7] * f[2], s.m[2] * f[0] + s.m[5] * f[1] + s.m[8] * f[2]]
    }
    // (A younger stratum first finds what it can lie on: from its fused end along its sweep, as far as the body so
    // far holds it, and then a little beyond, free. Never round empty air: one with nothing under it would ring it
    // like a rim.)
    if (!fused) {
      let vHeld = -2
      // (Where nothing holds it at its height, it lies lower, a step at a time, until something does.)
      for (let tries = 0; tries < 5 && vHeld < -1; tries++) {
        if (tries > 0) {
          const lower = centreAt(Math.max(0.1 * H, o[1] - 0.09 * H))
          o[0] = lower[0]
          o[1] = lower[1]
          o[2] = lower[2]
          s.o = o
        }
        let started = false
        for (let j = 0; j < s.n; j++) {
          const v = -1 + (2 * j) / (s.n - 1)
          const u = s.sense * v
          const hh = slope * v + bow * (1 - u * u)
          const at = [o[0] + up[0] * hh, o[1] + up[1] * hh, o[2] + up[2] * hh]
          if (outerRadius(form, upto, at, dirAt(s.mid + s.half * u)) >= 0) {
            vHeld = v
            started = true
          } else if (started) break
        }
      }
      // (Nothing anywhere to lie on: it is not laid; a stub would read as a loose fragment.)
      if (vHeld < -1) return
      const vMax = Math.min(1, Math.max(-0.2, vHeld + (C.beyond ?? 0.5)))
      const ta = s.mid - s.sense * s.half
      const tb = s.mid + s.sense * s.half * vMax
      s.mid = (ta + tb) / 2
      s.half = Math.abs(tb - ta) / 2
    }
    // (Its own swell and counter-turn, from a generator of its own, so nothing else drawn changes.)
    const own = mulberry32(e.seed ^ 0x5157)
    // (Where its role says, it turns over at its free end, curving the other way: it runs on there at full
    // breadth and thickness, into a second arc.)
    const R2 = role?.roll ?? null
    const roller = R2 ? mulberry32(e.seed ^ 0x7011) : null
    const rolls = R2 ? roller() < (R2.p ?? 1) : false
    const swellBy = C.swell && !fused ? C.swell * (0.25 + 0.75 * own()) : 0
    const counterBy = C.counter && !fused ? C.counter * (0.4 + 0.6 * own()) * (own() < 0.5 ? 1 : -1) : 0
    const surface = []
    const held = []
    const lie = []
    for (let j = 0; j < s.n; j++) {
      const u = (j / (s.n - 1)) * 2 - 1
      const v = s.sense * u
      // Its height across its sweep: rising or falling, and bowed.
      s.H[j] = slope * v + bow * (1 - u * u)
      // Hugging what is already there, a little into it at its older end and lifting free toward its newer end.
      const dirW = dirAt(s.mid + s.half * u)
      const lift0 = [o[0] + up[0] * s.H[j], o[1] + up[1] * s.H[j], o[2] + up[2] * s.H[j]]
      surface.push(outerRadius(form, upto, lift0, dirW))
      held.push(surface[j] >= 0 ? 1 : 0)
      // Which way the body's surface runs there, in its (height, radius) plane: the stratum lies along it.
      if (surface[j] >= 0) {
        const px = lift0[0] + dirW[0] * surface[j]
        const py = lift0[1] + dirW[1] * surface[j]
        const pz = lift0[2] + dirW[2] * surface[j]
        const e = 0.03
        const gx = bodyDistance(form, px + e, py, pz, upto) - bodyDistance(form, px - e, py, pz, upto)
        const gy = bodyDistance(form, px, py + e, pz, upto) - bodyDistance(form, px, py - e, pz, upto)
        const gz = bodyDistance(form, px, py, pz + e, upto) - bodyDistance(form, px, py, pz - e, upto)
        const nh = gx * up[0] + gy * up[1] + gz * up[2]
        const nr = gx * dirW[0] + gy * dirW[1] + gz * dirW[2]
        lie.push(Math.atan2(-nh, nr))
      } else lie.push(null)
      const free = Math.pow(smoothstep(-1, 1, v), 1.6)
      s.H[j] += free * lift * 0.35
      s.R[j] = -embed * (1 - free) + lift * free
      // Broad where it is fused, narrowing toward its free end, both ends rounded.
      const ends = rolls && v > 0 ? 1 : smoothstep(1, 0.72, Math.abs(u))
      s.W[j] = Wf * (rolls ? 1 : 0.6 + 0.4 * smoothstep(1, 0.15, v)) * (0.62 + 0.38 * ends)
      const et = C.endTaper ?? 0.72
      s.T[j] = Tf * (0.9 + 0.1 * smoothstep(1, 0, v)) * (et + (1 - et) * ends) * (1 + swellBy * Math.sin((Math.PI * (u + 1)) / 2) ** 2)
    }
    // Lying along the surface (smoothed; where there is none, as at its nearest held point, or upright), turned by
    // its own slant and twist, and its free end flaring out from the body.
    let last = 0
    const lies = lie.map((a) => (a === null ? null : (last = a)))
    for (let j = 0; j < s.n; j++) if (lies[j] === null) lies[j] = j > 0 ? lies[j - 1] ?? last : last
    for (let j = s.n - 2; j >= 0; j--) if (lie[j] === null && lie[j + 1] !== null) lies[j] = lies[j + 1]
    for (let j = 0; j < s.n; j++) {
      const u = (j / (s.n - 1)) * 2 - 1
      const v = s.sense * u
      let sum = 0
      let wsum = 0
      for (let q = -4; q <= 4; q++) {
        const jj = clamp(j + q, 0, s.n - 1)
        const w = 5 - Math.abs(q)
        sum += lies[jj] * w
        wsum += w
      }
      const flare = fused ? 0 : (role?.flare ?? C.flare ?? 0.7) * Math.pow(smoothstep(-0.2, 1, v), 2) * (0.4 + 0.6 * rho)
      const p = sum / wsum + slant + twist * v * 0.5 + flare + counterBy * Math.pow(smoothstep(0.2, 1, v), 2)
      s.C[j] = Math.cos(p)
      s.S[j] = Math.sin(p)
    }
    // (The surface it hugs, smoothed, so it follows the body's large form, not each join. Where there is no body
    // to hug, as broad a curl as the body is wide, never a tight one round its axis; a fused stratum there narrows
    // away, as it has nothing to lie on.)
    const floor = 0.16 * H
    for (let j = 0; j < s.n; j++) if (surface[j] < floor) surface[j] = floor
    for (let j = 0; j < s.n; j++) {
      let sum = 0
      let wsum = 0
      for (let q = -3; q <= 3; q++) {
        const jj = clamp(j + q, 0, s.n - 1)
        const w = 4 - Math.abs(q)
        sum += surface[jj] * w
        wsum += w
      }
      s.R[j] += sum / wsum
      if (fused && !held[j]) s.W[j] *= 0.35
      s.W[j] = Math.max(s.W[j], s.T[j] * 2.2)
    }
    s.bound = Math.max(...s.R) + Math.max(...s.W) + Math.max(...s.T) + Math.max(...s.H.map(Math.abs)) + 0.1
    form.strata.push(s)
    if (rolls) form.strata.push(rollFrom(s, o, up, roller() < 0.5 ? 1 : -1, roller, ([a, b]) => lerp(a, b, roller()), R2))
  })
  return form
}

/* --- the body and its history -------------------------------------------- */

/** Where the form reaches (a box round its masses and strata, with room). */
export function boundsOf(form) {
  const lo = [Infinity, 0, Infinity]
  const hi = [-Infinity, -Infinity, -Infinity]
  const grow = (p, r) => {
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], p[a] - r)
      hi[a] = Math.max(hi[a], p[a] + r)
    }
  }
  for (const e of form.masses) grow(e.c, Math.max(...e.r))
  for (const s of form.strata) grow(s.o, s.bound)
  lo[1] = -0.06
  // (A stratum's bound is a sphere: trim to what the field reaches, sampling coarsely.)
  const step = 0.08
  const t0 = [Infinity, Infinity, Infinity]
  const t1 = [-Infinity, -Infinity, -Infinity]
  for (let x = lo[0]; x <= hi[0]; x += step) {
    for (let y = lo[1]; y <= hi[1]; y += step) {
      for (let z = lo[2]; z <= hi[2]; z += step) {
        if (bodyDistance(form, x, y, z) < step) {
          t0[0] = Math.min(t0[0], x)
          t0[1] = Math.min(t0[1], y)
          t0[2] = Math.min(t0[2], z)
          t1[0] = Math.max(t1[0], x)
          t1[1] = Math.max(t1[1], y)
          t1[2] = Math.max(t1[2], z)
        }
      }
    }
  }
  const pad = 0.12
  return [t0[0] - pad, -0.06, t0[2] - pad, t1[0] + pad, t1[1] + pad, t1[2] + pad]
}

/**
 * The history inside, per voxel (RGBA, 0..255):
 *   - R its age: when the matter there formed (0 the oldest .. 1 the newest). In the bulk, older deeper in; in
 *     a stratum, its epoch's time, a little younger on its outer face
 *   - G its material domain: an irregular value, drawn out along the part's own growth (along the bulk's lean,
 *     along a stratum's sweep), shifted from part to part, so domains break at the joins. The material reads
 *     its levels as fused pieces and their meeting as seams
 *   - B warm matter: honey and amber laid along a stratum's middle where its epoch arrived warm, in some of its
 *     domains, and in the bulk a broken band along its lean and warm domains
 *   - A inside (0 outside .. 1 inside, soft over a voxel)
 */
function historyVolume(form, bounds, history, res) {
  const [x0, y0, z0, x1, y1, z1] = bounds
  const longest = Math.max(x1 - x0, y1 - y0, z1 - z0)
  const vox = longest / res
  const nx = Math.max(8, Math.round((x1 - x0) / vox))
  const ny = Math.max(8, Math.round((y1 - y0) / vox))
  const nz = Math.max(8, Math.round((z1 - z0) / vox))
  const data = new Uint8Array(nx * ny * nz * 4)
  const simplex = makeSimplex3((history.seed | 0) * 31 + 0x36d)
  const d = [Math.cos(form.D), 0, Math.sin(form.D)]
  const side = [-d[2], 0, d[0]]
  const oldWarm = Math.max(0.15, ...history.epochs.slice(0, form.consolidated).map((e) => e.warm))
  const bulkAge = form.consolidated > 1 ? history.epochs[form.consolidated - 1].t : 0
  const mid = form.masses[1].c
  const where = {}
  const H = form.H
  let o = 0
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * ((z1 - z0) / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * ((y1 - y0) / ny)
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * ((x1 - x0) / nx)
        const total = bodyDistance(form, x, y, z)
        if (total > vox * 2.2) continue
        // Which part it belongs to: the nearest (most inside).
        const db = bulkDistance(form, x, y, z)
        let owner = -1
        let best = db
        for (let s = 0; s < form.strata.length; s++) {
          const ds = stratumDistance(form.strata[s], x, y, z)
          if (ds < best) {
            best = ds
            owner = s
          }
        }
        let age
        let dom
        let warm
        if (owner < 0) {
          // The bulk: older deeper in.
          age = bulkAge * smoothstep(-0.32 * H * 0.45, 0, db)
          const a = x * d[0] + z * d[2]
          const b = x * side[0] + z * side[2]
          const n = fbm3(simplex, a * 1.05, y * 1.8, b * 1.8, 3)
          // Its growth shells: a step in its domains every so deep, so the old body reads as laid down in turns.
          dom = n + Math.floor(clamp(-db / (0.075 * H), 0, 6)) * 0.23
          // A broken warm band along its lean, and warm domains.
          const off = (b - (mid[0] * side[0] + mid[2] * side[2]) + 0.12 * Math.sin(y * 2.2 + a * 1.4)) / (0.075 * H)
          const band = Math.exp(-off * off * 0.55)
          const gate = smoothstep(-0.15, 0.35, simplex(a * 2.4 + 9.1, y * 1.6, b * 2.4))
          warm = oldWarm * (0.95 * band * (0.55 + 0.45 * gate) + 0.45 * smoothstep(0.2, 0.34, n) * smoothstep(0.04, 0.25, -db))
        } else {
          const s = form.strata[owner]
          stratumDistance(s, x, y, z, where)
          age = s.t * (0.92 + 0.08 * clamp(where.across / Math.max(s.T[16], 0.01), -1, 1))
          const n = fbm3(simplex, where.arc * 0.7 + owner * 7.31, where.along * 2.3, where.across * 2.3 + owner * 3.7, 3)
          // Laid in a few laminae through its thickness, parallel to its faces.
          const lamina = Math.floor(clamp((where.across / Math.max(where.T, 0.02) + 1) * 1.5, 0, 2.99))
          dom = n + owner * 0.137 + lamina * 0.23
          // Warm matter laid along its middle, as its epoch carried it, broken; and in some of its domains.
          const along = Math.exp(-((where.along / Math.max(0.35 * where.W + 0.6 * where.T, 0.05)) ** 2))
          const gate = smoothstep(-0.25, 0.3, simplex(where.arc * 1.6 + owner * 5.1, where.along * 4, 2.7))
          warm = s.warm * (0.9 * along * (0.5 + 0.5 * gate) + 0.15 * smoothstep(0.26, 0.38, n))
        }
        // (A smooth ramp, two voxels each way, so its gradient gives the surface's normal where a ray leaves.)
        const inside = smoothstep(vox * 2, -vox * 2, total)
        data[o] = Math.round(255 * clamp(age, 0, 1))
        // (Its domain value, unwrapped, a quarter scale: the material counts a seam every 1/16; a wrap would be a
        // false seam.)
        data[o + 1] = Math.round(255 * clamp((dom * 0.5 + 0.5) / 4 + 0.1, 0, 1))
        data[o + 2] = Math.round(255 * clamp(warm, 0, 1))
        data[o + 3] = Math.round(255 * inside)
      }
    }
  }
  return { data, dims: [nx, ny, nz], min: [x0, y0, z0], size: [x1 - x0, y1 - y0, z1 - z0] }
}

/**
 * Build a Core: its form from a (synthetic) history, its mesh (position, normal, index; metres, its foot at
 * y = 0) and its history volume. `options`: seed, construction, matter, bias, focus, warmth; `cell` and
 * `volume` the mesh and volume resolutions.
 */
export function buildCore({ seed = 1, construction = 'folded', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = CORE.cell, volume = CORE.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = coreForm(history, { matter, construction })
  const bounds = boundsOf(form)
  const mesh = surfaceNets((x, y, z) => bodyDistance(form, x, y, z), bounds, CONSTRUCTIONS[construction]?.cell ?? cell, { project: 2 })
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  const vol = historyVolume(form, bounds, history, volume)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  return {
    synthetic: true,
    history,
    form: { construction, height: form.H, foot: form.F, lean: form.D, epochs: form.epochs, consolidated: form.consolidated, strata: form.strata.filter((s) => !s.fused).length },
    mesh,
    volume: vol,
    bounds,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
