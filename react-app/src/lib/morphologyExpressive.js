import * as THREE from 'three'
import { makeSimplex2, mulberry32 } from './noise'
import { buildBridgework, FormWriter, sphere } from './traceForms'
import { GENOMES as BASELINE, GROUND, WORLD } from './morphology'
import { createSheet, pin, sheetNormals, smoothSheet, solveSheet } from './sheetSolver'
import { surfaceNets } from './isosurface'

/**
 * Study 28B (docs/28b-expressive-morphology.md): the four colonies grown
 * by one grammar of membranes, each by the construction its body needs,
 * not one builder for all.
 *
 * The grammar: a colony is a membrane body —
 *   1. laid out by a starting form (a fan of fibres, a spiral, a strip
 *      along a path, a cluster of cells),
 *   2. grown or tensioned (rest lengths lengthening where a growth field
 *      says, so a rim growing faster than its body folds; or shortening, so
 *      it pulls taut between where it is held),
 *   3. settled (its weight, where it is held, the ground it grips, and its
 *      own thickness, so its folds lie over each other and never through),
 *   4. opened (cells fused and perforated as one implicit shell), and
 *   5. carrying tendrils that leave its tips and rims.
 *
 *   02 Unfurled / Open — one continuous sheet of fibres fanning from a
 *     single holdfast: broad spans where the fibres run long and arch,
 *     low troughs between them, the fan sweeping one way and settling
 *     where its spans land. (Study 28's frills stood each on its own
 *     ground line and could only be laid side by side.)
 *   04 Porous / Accreted — cells as shells, fused smoothly where they press
 *     together, with walls inside where they overlap, openings and pockets
 *     subtracted smoothly so every rim is rolled: meshed as a surface net
 *     from the field. (A heightfield clipped on a grid could neither close
 *     over itself nor round a rim.)
 *   03 Draped / Bridging — a strip laid along a meandering path, held
 *     high at one edge and low (or on the ground) at the other, alternating,
 *     its ends on the ground: taut along its length so it twists between
 *     its holds, given across its width so its edges fall softly, a stretch
 *     of edge here and there slack so it hangs in layers. (A heightfield
 *     cannot twist, hang beside itself or fold over; cloth hung from points
 *     under its weight read as sheets thrown over posts.)
 *   01 Folded / Flared — one sheet wound as a spiral round its centre, so
 *     its layers nest, its rim then grown faster than its body so it
 *     buckles into folds of its own choosing, twisting as it rises.
 *
 * Seeded: the same seed and genome always grow the same colony.
 */

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const deg = (v) => (v * Math.PI) / 180
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))
const UP = [0, 1, 0]
/** Rotate v about a unit axis by an angle. */
const rotate = (v, k, t) => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return add(add(scale(v, c), scale(cross(k, v), s)), scale(k, dot(k, v) * (1 - c)))
}
/** Polynomial smooth minimum and maximum (k: the blend's width). */
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
const smax = (a, b, k) => -smin(-a, -b, k)

const placeOf = (key) => {
  const g = BASELINE.find((x) => x.key === key)
  return { board: g.board, row: g.row }
}

/* --- the genomes -------------------------------------------------------------- */

export const GENOMES = [
  {
    key: 'folded',
    number: '01',
    title: 'Folded / Flared',
    note: 'One spiral sheet, its rim grown into folds',
    construction: 'spiral sheet, grown',
    spiral: {
      // Turns round the centre, and the radius it winds out from and to.
      turns: [1.25, 1.55],
      radius: [0.16, [0.82, 1.0]],
      // Off round: how much wider one way.
      ecc: [0.08, 0.2],
      // Height inside and out, the rise from the ground, and the curl at the rim (degrees).
      height: [[2.6, 3.0], [1.2, 1.55]],
      rise: [[84, 88], [56, 64]],
      curl: [[30, 45], [60, 80]],
      // Twist as it rises (radians at the rim), one way for the whole sheet.
      twist: [0.4, 0.8],
    },
    // The rim grows faster than the body along its length: how much, and from how far up.
    growth: { rim: [0.24, 0.36], from: 0.35 },
    tendrils: { tip: 1, roots: 1 },
    tint: '#D2D0F6',
    ...placeOf('folded'),
  },
  {
    key: 'open',
    number: '02',
    title: 'Unfurled / Open',
    note: 'One continuous fan of arching spans',
    construction: 'fibre fan, settled',
    fan: {
      // The holdfast it unfurls from.
      root: { radius: [0.3, 0.42], height: [0.08, 0.2] },
      // How far round the fan opens (degrees), and the spans along it.
      spread: [230, 290],
      spans: [3, 4],
      // Span lengths, and the troughs between them as a share (short, so
      // the spans part near the holdfast and each has free edges).
      length: [2.6, 4.6],
      trough: [0.14, 0.26],
      // Across a span: its edges cup up (a share of its arch), and it rolls
      // about its length, one edge higher, so only its midline lands and
      // its edges end in the air.
      cup: [0.3, 0.5],
      roll: [0.35, 0.8],
      // How high a span arches, where along it, and how its tip turns up.
      arch: [0.75, 1.45],
      peak: [0.3, 0.48],
      tip: [0.08, 0.28],
      // How far the fibres sweep sideways along their length (radians), all one way.
      sweep: [0.3, 0.6],
    },
    tendrils: { tip: 3, roots: 1 },
    tint: '#CFD6F7',
    ...placeOf('open'),
  },
  {
    key: 'draped',
    number: '03',
    title: 'Draped / Bridging',
    note: 'A membrane in tension, twisting between high and low holds',
    construction: 'strip, tensioned',
    path: {
      anchors: 4,
      spacing: [1.5, 2.4],
      meander: 0.6,
      // Held high at alternate edges: the peak, and the others as shares of it.
      peak: [2.3, 2.9],
      others: [0.4, 0.8],
      // Across from each high hold the other edge is held low: on the ground this often, else this high.
      grounded: 0.6,
      low: [0.25, 0.6],
      // How far it runs on along the ground at each end.
      lie: [0.6, 1.1],
    },
    strip: {
      width: [1.6, 2.4],
      // Pre-stress along its length (under 1: taut between holds), and give
      // across it (over 1: its width falls softly away from where it is held).
      tension: [0.88, 0.94],
      across: [1.05, 1.1],
      // Stretches of edge given slack instead, so there it hangs and layers.
      slack: [1, 2],
      give: [1.12, 1.22],
    },
    stems: { lean: [0.14, 0.38], waist: [0.035, 0.055], foot: [0.15, 0.26], top: [0.12, 0.2] },
    tendrils: { tip: 1, roots: 1 },
    tint: '#D6D0F3',
    ...placeOf('draped'),
  },
  {
    key: 'porous',
    number: '04',
    title: 'Porous / Accreted',
    note: 'Cells fused into one shell, opened unevenly',
    construction: 'implicit shell, surface net',
    cells: {
      count: [7, 9],
      spacing: 0.95,
      // Each cell's half-widths and height; some raised off the ground.
      width: [0.6, 1.0],
      height: [0.35, 0.75],
      raised: 0.5,
      // Each cell kept above a tilted plane through it (a share of its
      // height from its centre, and the plane's tilt): a hood with a free
      // rim, not a closed dome.
      cut: [-0.25, 0.3],
      tilt: 0.55,
      // The shell's half-thickness, and how widely cells fuse.
      shell: 0.03,
      fuse: 0.16,
    },
    openings: {
      // Per cell, how open (drawn unevenly: some closed, some all arches).
      // Each cell's first opening is its largest; the rest are smaller and
      // well away from it, so no two alike sit side by side (a face).
      most: 3,
      // Median radius (for a cell 0.7 across) and spread (log-normal),
      // elongation, rim roll. Large: what is left of a cell is arches.
      size: 0.4,
      spread: 0.4,
      stretch: 1.4,
      roll: 0.035,
      // Shallow pockets pressed into the cells.
      pockets: [5, 9],
    },
    tendrils: { tip: 2, roots: 1 },
    tint: '#D4CDF2',
    ...placeOf('porous'),
  },
]

/** What each genome sets, as rows for the study's table. */
export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction },
  {
    label: 'Starting form',
    value: (g) => (g.key === 'folded' ? `${g.spiral.turns[0]}–${g.spiral.turns[1]} turns` : g.key === 'open' ? `${g.fan.spread[0]}–${g.fan.spread[1]}° fan` : g.key === 'draped' ? `${g.path.anchors} high holds` : `${g.cells.count[0]}–${g.cells.count[1]} cells`),
  },
  { label: 'Spans', value: (g) => (g.key === 'open' ? `${g.fan.spans[0]}–${g.fan.spans[1]}` : g.key === 'draped' ? `${g.path.anchors + 1}` : '—') },
  { label: 'Growth', value: (g) => (g.key === 'folded' ? `rim ×${1 + g.growth.rim[0]}–${1 + g.growth.rim[1]}` : '—') },
  { label: 'Settling', value: (g) => (g.key === 'draped' ? `pre-stressed ×${g.strip.tension[0]}–${g.strip.tension[1]}, slack edges` : g.key === 'open' ? 'light weight, ground grip' : g.key === 'folded' ? 'self-contact' : '—') },
  { label: 'Twist', value: (g) => (g.key === 'folded' ? `${g.spiral.twist[0]}–${g.spiral.twist[1]} rad` : g.key === 'draped' ? 'high and low holds alternate' : g.key === 'open' ? `sweep ${g.fan.sweep[0]}–${g.fan.sweep[1]} rad` : '—') },
  { label: 'Openings', value: (g) => (g.openings ? `up to ${g.openings.most} a cell, rolled rims` : '—') },
  { label: 'Tendrils', value: (g) => `${g.tendrils.tip} from tips · ${g.tendrils.roots} root` },
]

/* --- shared output ------------------------------------------------------------ */

/** A membrane geometry with the attributes the form material reads. */
function filmGeometry({ position, normal, index, uv, edge, alpha, sway, origin }) {
  const n = position.length / 3
  const geo = new THREE.BufferGeometry()
  const anchor = new Float32Array(n * 3)
  const birth = new Float32Array(n * 2)
  const look = new Float32Array(n * 4)
  for (let k = 0; k < n; k++) {
    anchor[k * 3] = origin[0]
    anchor[k * 3 + 1] = GROUND(origin[0], origin[2])
    anchor[k * 3 + 2] = origin[2]
    birth[k * 2 + 1] = 0.001
    look[k * 4] = 0.5 + 0.2 * Math.sin(position[k * 3] * 1.7 + position[k * 3 + 2])
    look[k * 4 + 2] = alpha ? alpha[k] : 0.42
    look[k * 4 + 3] = 0.1
  }
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('aAnchor', new THREE.BufferAttribute(anchor, 3))
  geo.setAttribute('aBirth', new THREE.BufferAttribute(birth, 2))
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1))
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway ?? new Float32Array(n), 1))
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/** A settled sheet as a film: its edges lit thin, denser toward the ground. */
export function sheetFilm(sheet, origin, { uvScale = [1, 1], edgeRows = 2.5, wrapEdge = null } = {}) {
  const { nu, nv, N, x, tri } = sheet
  const normal = sheetNormals(x, tri)
  const uv = new Float32Array(N * 2)
  const edge = new Float32Array(N)
  const alpha = new Float32Array(N)
  const sway = new Float32Array(N)
  let top = 0.1
  for (let n = 0; n < N; n++) top = Math.max(top, x[n * 3 + 1])
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const n = j * nu + i
      uv[n * 2] = (i / (nu - 1)) * uvScale[0]
      uv[n * 2 + 1] = (j / (nv - 1)) * uvScale[1]
      const fromEdge = wrapEdge ? wrapEdge(i, j) : Math.min(i, nu - 1 - i, j, nv - 1 - j)
      edge[n] = clamp(fromEdge / edgeRows, 0, 1)
      const h = x[n * 3 + 1] / top
      alpha[n] = 0.3 + 0.26 * Math.pow(1 - clamp(h, 0, 1), 2)
      sway[n] = 0.25 * clamp(h, 0, 1)
    }
  }
  return filmGeometry({ position: Float32Array.from(x), normal, index: tri, uv, edge, alpha, sway, origin })
}

/** A tube along points, thinning by radius(t), into a FormWriter. */
export function tube(w, points, radius, { tone = 0.6, alpha = 1, segments = 48, radial = 8 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
  const at = (t) => {
    const v = curve.getPointAt(clamp(t, 0, 1))
    return [v.x, v.y, v.z]
  }
  w.set({ tone, glow: 0, alpha, open: 0, sway: 0, birth: 0, span: 0.1 })
  const rows = []
  let N = null
  for (let k = 0; k <= segments; k++) {
    const t = k / segments
    const c = at(t)
    const T = norm(sub(at(t + 0.005), at(t - 0.005)))
    // A frame carried along the curve, so the tube never twists on itself.
    if (!N) {
      N = cross(UP, T)
      if (Math.hypot(...N) < 1e-3) N = [1, 0, 0]
    }
    N = norm(sub(N, scale(T, dot(N, T))))
    const S = norm(cross(T, N))
    const r = radius(t)
    w.set({ anchor: c })
    const row = []
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      const n = add(scale(S, Math.cos(a)), scale(N, Math.sin(a)))
      row.push(w.vertex(add(c, scale(n, r)), n, t, j / radial, 1, 0))
    }
    rows.push(row)
  }
  for (let k = 0; k < segments; k++) {
    for (let j = 0; j < radial; j++) {
      w.tri(rows[k][j], rows[k + 1][j], rows[k][j + 1])
      w.tri(rows[k][j + 1], rows[k + 1][j], rows[k + 1][j + 1])
    }
  }
  return at
}

/**
 * A tendril leaving a tip or rim: out along `dir`, bending over more and
 * more tightly as it goes (`curl`, total turn in radians, most of it near
 * its end), thinning, a bead at its end.
 */
export function tendril(w, from, dir, { len, curl, hand = 1, r0 = 0.012, tone = 0.6 }) {
  const d0 = norm(dir)
  let axis = norm(cross(d0, UP))
  if (Math.hypot(...cross(d0, UP)) < 1e-3) axis = [1, 0, 0]
  axis = scale(axis, hand)
  const pts = [from]
  let p = from
  let h = d0
  const n = 40
  for (let k = 1; k <= n; k++) {
    const t = k / n
    // Turning slowly, then curling: most of the turn in the last third.
    const turn = curl * (0.25 * (1 / n) + 0.75 * (Math.pow(t, 3) - Math.pow(t - 1 / n, 3)))
    h = norm(rotate(h, axis, -turn))
    p = add(p, scale(h, len / n))
    pts.push(p)
  }
  tube(w, pts, (t) => r0 * (1 - 0.75 * t) + 0.002, { tone, segments: 64, radial: 7 })
  w.set({ anchor: p, tone: 0.8 })
  sphere(w, add(p, [0, -0.012, 0]), 0.014 + r0 * 0.6)
  return p
}

/** M3S's tendrils from the ground (a root leaving the body), by the scatter's builder. */
export function root(random, { a, dir, len }) {
  const [ax, az] = a
  const bx = ax + Math.cos(dir) * len
  const bz = az + Math.sin(dir) * len
  return {
    type: 'reach',
    colony: 0,
    a: [ax, GROUND(ax, az), az],
    b: [bx, GROUND(bx, bz), bz],
    len,
    arch: len * 0.14,
    grounded: false,
    end: 0.7 + 0.15 * random(),
    maturity: 0.6 + 0.3 * random(),
    birth: 0,
    seed: Math.floor(random() * 1e9),
  }
}

/* --- 02: the unfurled fan -------------------------------------------------------- */

function unfurled(genome, random, pick, noise, origin) {
  const F = genome.fan
  const spread = deg(pick(F.spread))
  const facing = random() * Math.PI * 2
  const hand = random() < 0.5 ? -1 : 1
  const rootR = pick(F.root.radius)
  const rootH = pick(F.root.height)
  const sweep = pick(F.sweep) * hand
  const peakAt = pick(F.peak)
  const skew = Math.log(0.5) / Math.log(peakAt)

  // Spans along the fan: where, how wide, how long, how high.
  const count = Math.round(pick(F.spans))
  const spans = Array.from({ length: count }, (_, k) => ({
    at: (k + 0.5) / count + (random() - 0.5) * (0.6 / count),
    width: (0.36 + 0.34 * random()) / count,
    length: pick(F.length),
    arch: pick(F.arch),
    tip: pick(F.tip),
    roll: pick(F.roll) * (random() < 0.5 ? -1 : 1),
    cup: pick(F.cup),
  }))
  const trough = pick(F.trough)
  const meanL = spans.reduce((s, x) => s + x.length, 0) / count
  // How much of a span a fibre belongs to: a soft maximum over spans.
  const weigh = (v) => {
    let best = 0
    let sum = 0
    let L = 0
    let A = 0
    let T = 0
    let Rl = 0
    for (const s of spans) {
      const nu = (v - s.at) / s.width
      const g = Math.exp(-(nu * nu))
      const g4 = g ** 4
      sum += g4
      L += g4 * s.length
      A += g4 * s.arch
      T += g4 * s.tip
      // Across the span: edges cupped up, one higher than the other.
      const c = clamp(nu, -1.3, 1.3)
      Rl += g4 * s.arch * (s.cup * c * c + s.roll * c)
      best = Math.max(best, g)
    }
    return sum > 1e-9 ? { g: best, L: L / sum, A: A / sum, T: T / sum, R: Rl / sum } : { g: 0, L: meanL, A: 0.3, T: 0, R: 0 }
  }

  const nu = 96
  const nv = 150
  const sheet = createSheet(nu, nv, (i, j) => {
    const u = i / (nu - 1)
    const v = j / (nv - 1)
    const w = weigh(v)
    // A fibre: long and arching in a span, short and low in a trough.
    const len = lerp(w.L * trough, w.L, smoothstep(0, 1, w.g))
    const arch = lerp(0.18, w.A, smoothstep(0.05, 0.5, w.g))
    // Its bearing fans round the holdfast and sweeps aside as it goes.
    const phi0 = facing + spread * (v - 0.5) + 0.15 * noise(v * 3.1, 0.7)
    // Plan distance from the centre, sweeping: integrate the bearing's turn (closed form for small turns).
    const r = rootR + len * u
    const bend = (sweep * (0.6 + 0.4 * w.g) * len * Math.pow(u, 2.3)) / 2.3 / Math.max(r, 0.3)
    const ang = phi0 + bend
    const x = Math.cos(ang) * r
    const z = Math.sin(ang) * r
    // Height: off the holdfast, over its arch, down to the ground, its tip turning up again.
    let y = rootH * Math.pow(1 - u, 2) + arch * Math.pow(Math.sin(Math.PI * Math.pow(u, skew)), 1.15)
    y += w.T * w.g * smoothstep(0.82, 1, u) ** 2
    // Its edges lifting as it goes out (held low by the troughs near the holdfast).
    y += w.R * smoothstep(0.12, 0.7, u)
    // A little unevenness across the span, so no two fibres arch alike.
    y *= 1 + 0.12 * noise(v * 7.3, u * 2.1)
    return [origin[0] + x, GROUND(x, z) + Math.max(0.02, y), origin[2] + z]
  })
  // Held at the holdfast.
  for (let j = 0; j < nv; j++) for (let i = 0; i < 3; i++) pin(sheet, j * nu + i, Array.from(sheet.x.subarray((j * nu + i) * 3, (j * nu + i) * 3 + 3)))
  // Settled lightly: its weight against the memory of its arches, landing where it reaches the ground.
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) memory[n] = 0.035
  solveSheet(sheet, { steps: 70, iterations: 4, gravity: 0.0012, damping: 0.85, bend: 0.4, ground: GROUND, friction: 0.9, thickness: 0.04, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 2, ground: GROUND })

  // Tendrils from the tips of the longest spans, and a root from the holdfast.
  const structure = new FormWriter()
  const order = [...spans].sort((a, b) => b.length - a.length)
  const at = (u, v) => {
    const i = Math.round(u * (nu - 1))
    const j = clamp(Math.round(v * (nv - 1)), 0, nv - 1)
    const n = (j * nu + i) * 3
    return [sheet.x[n], sheet.x[n + 1], sheet.x[n + 2]]
  }
  order.slice(0, genome.tendrils.tip).forEach((s, k) => {
    const p = at(0.9, s.at)
    const q = at(0.97, s.at)
    tendril(structure, p, add(norm(sub(q, p)), [0, 0.9, 0]), { len: 0.8 + 0.6 * random(), curl: 3.2 + 1.4 * random(), hand: k % 2 ? hand : -hand, r0: 0.011 })
  })
  const reaches = []
  for (let k = 0; k < genome.tendrils.roots; k++) {
    const back = facing + Math.PI + (random() - 0.5) * 0.8
    reaches.push(root(random, { a: [origin[0] + Math.cos(back) * rootR * 0.8, origin[2] + Math.sin(back) * rootR * 0.8], dir: back, len: 1.4 + 0.5 * random() }))
  }
  return { membranes: [sheetFilm(sheet, origin, { uvScale: [meanL, spread * 2] })], structure, reaches, grown: { spans: count } }
}

/* --- 04: the accreted shell -------------------------------------------------------- */

function accreted(genome, random, pick, origin) {
  const C = genome.cells
  const O = genome.openings
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())

  // Cells, packed within a disc, each its own size, height, bearing and lean.
  const count = Math.round(pick(C.count))
  const centres = [[0, 0]]
  for (let tries = 0; centres.length < count && tries < 500; tries++) {
    const a = random() * Math.PI * 2
    const r = C.spacing * 1.35 * Math.sqrt(random())
    const p = [Math.cos(a) * r, Math.sin(a) * r * 0.85]
    if (centres.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > C.spacing * 0.78)) centres.push(p)
  }
  const cells = centres.map(([x, z]) => {
    const rx = pick(C.width)
    const rz = rx * lerp(0.7, 1.15, random())
    const ry = pick(C.height)
    const raised = random() < C.raised
    const yaw = random() * Math.PI
    const lean = (random() - 0.5) * 0.5
    // Its frame: yawed, leaning about its own long axis.
    const ex = [Math.cos(yaw), 0, Math.sin(yaw)]
    const ez0 = [-Math.sin(yaw), 0, Math.cos(yaw)]
    const ey = rotate(UP, ex, lean)
    const ez = rotate(ez0, ex, lean)
    const cy = raised ? ry * lerp(0.15, 0.5, random()) : -ry * lerp(0.05, 0.3, random())
    const cut = add([x, cy, z], scale(ey, ry * pick(C.cut)))
    const tilt = rotate(UP, norm([Math.cos(yaw + 1.3), 0, Math.sin(yaw + 1.3)]), (random() - 0.5) * 2 * C.tilt)
    return { c: [x, cy, z], r: [rx, ry, rz], ex, ey, ez, open: Math.pow(random(), 0.8), cut, up: tilt }
  })
  // An ellipsoid's (approximate) distance, in its own frame.
  const cellDistance = (cl, px, py, pz) => {
    const qx = px - cl.c[0]
    const qy = py - cl.c[1]
    const qz = pz - cl.c[2]
    const lx = (qx * cl.ex[0] + qy * cl.ex[1] + qz * cl.ex[2]) / cl.r[0]
    const ly = (qx * cl.ey[0] + qy * cl.ey[1] + qz * cl.ey[2]) / cl.r[1]
    const lz = (qx * cl.ez[0] + qy * cl.ez[1] + qz * cl.ez[2]) / cl.r[2]
    const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz)
    const k1 = Math.sqrt((lx / cl.r[0]) ** 2 + (ly / cl.r[1]) ** 2 + (lz / cl.r[2]) ** 2)
    return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...cl.r)
  }
  // A point on a cell's surface at (polar from its top, azimuth), and the outward normal there.
  const onCell = (cl, theta, psi) => {
    const l = [Math.sin(theta) * Math.cos(psi), Math.cos(theta), Math.sin(theta) * Math.sin(psi)]
    const p = add(cl.c, add(add(scale(cl.ex, l[0] * cl.r[0]), scale(cl.ey, l[1] * cl.r[1])), scale(cl.ez, l[2] * cl.r[2])))
    const n = norm(add(add(scale(cl.ex, l[0] / cl.r[0]), scale(cl.ey, l[1] / cl.r[1])), scale(cl.ez, l[2] / cl.r[2])))
    // Along the meridian, toward the ground.
    const down = norm(sub(add(cl.c, add(add(scale(cl.ex, Math.sin(theta + 0.05) * Math.cos(psi) * cl.r[0]), scale(cl.ey, Math.cos(theta + 0.05) * cl.r[1])), scale(cl.ez, Math.sin(theta + 0.05) * Math.sin(psi) * cl.r[2]))), p))
    return { p, n, down }
  }

  // Openings: unevenly many per cell (some closed, some lace), their sizes
  // log-normal, elongated down the cell, some in pairs that run together.
  const openings = []
  cells.forEach((cl, i) => {
    const n = Math.round(cl.open * O.most + 0.3)
    const placed = []
    let first = 0
    for (let k = 0; k < n; k++) {
      // Low down as often as high, so some open into arches at the ground.
      const theta = lerp(0.2, 1.8, random())
      let psi = random() * Math.PI * 2
      for (let tries = 0; tries < 8 && placed.some((q) => Math.abs(Math.atan2(Math.sin(q - psi), Math.cos(q - psi))) < 1.4); tries++) psi = random() * Math.PI * 2
      placed.push(psi)
      const { p, n: nn, down } = onCell(cl, theta, psi)
      if (p[1] < -0.05) continue
      const minR = Math.min(cl.r[0], cl.r[2])
      const drawn = (clamp(O.size * Math.exp(O.spread * gauss()), 0.1, 0.72) * minR) / 0.7
      const r = k === 0 ? (first = drawn) : Math.min(drawn, first * lerp(0.35, 0.65, random()))
      const e = 1 + (O.stretch - 1) * random() ** 1.5 + 0.4
      const u = norm(sub(down, scale(nn, dot(down, nn))))
      const v = norm(cross(nn, u))
      openings.push({ c: p, n: nn, u, v, a: r * Math.sqrt(e), b: r / Math.sqrt(e), depth: 0.16, cell: i })
      // A neighbour that runs into it, now and then.
      if (random() < 0.3 * cl.open) {
        const q = add(p, add(scale(u, r * 1.2 * (random() < 0.5 ? -1 : 1)), scale(v, r * (random() - 0.5))))
        const r2 = r * lerp(0.4, 0.75, random())
        openings.push({ c: q, n: nn, u, v, a: r2 * 1.1, b: r2 * 0.9, depth: 0.16, cell: i })
      }
    }
  })
  // Pockets: shallow dents pressed into the cells.
  const pockets = []
  const pocketCount = Math.round(pick(O.pockets))
  for (let k = 0; k < pocketCount; k++) {
    const cl = cells[Math.floor(random() * cells.length)]
    const { p } = onCell(cl, lerp(0.2, 1.2, random()), random() * Math.PI * 2)
    pockets.push({ c: p, r: lerp(0.12, 0.24, random()), depth: lerp(0.05, 0.1, random()), cell: cells.indexOf(cl) })
  }
  cells.forEach((cl, i) => (cl.pockets = pockets.filter((pk) => pk.cell === i)))
  const R = Math.max(...openings.map((o) => Math.max(o.a, o.b)), 0.1) + 0.15

  const t = C.shell
  const field = (x, y, z) => {
    // Each cell its own shell, fused smoothly where they meet (walls inside where they overlap).
    let s = 1e9
    for (let i = 0; i < cells.length; i++) {
      let d = cellDistance(cells[i], x, y, z)
      for (const pk of cells[i].pockets) {
        const q = (x - pk.c[0]) ** 2 + (y - pk.c[1]) ** 2 + (z - pk.c[2]) ** 2
        if (q < pk.r * pk.r * 9) d += pk.depth * Math.exp(-q / (pk.r * pk.r))
      }
      // Kept above its plane, the rim where it is cut rounded.
      const cl = cells[i]
      const below = -((x - cl.cut[0]) * cl.up[0] + (y - cl.cut[1]) * cl.up[1] + (z - cl.cut[2]) * cl.up[2])
      s = smin(s, smax(Math.abs(d) - t, below, 0.025), C.fuse)
    }
    // Openings, subtracted smoothly: every rim rolled.
    let o = 1e9
    for (const op of openings) {
      const qx = x - op.c[0]
      const qy = y - op.c[1]
      const qz = z - op.c[2]
      if (qx * qx + qy * qy + qz * qz > R * R) continue
      const lu = (qx * op.u[0] + qy * op.u[1] + qz * op.u[2]) / op.a
      const lv = (qx * op.v[0] + qy * op.v[1] + qz * op.v[2]) / op.b
      const ln = (qx * op.n[0] + qy * op.n[1] + qz * op.n[2]) / op.depth
      const k0 = Math.sqrt(lu * lu + lv * lv + ln * ln)
      const k1 = Math.sqrt((lu / op.a) ** 2 + (lv / op.b) ** 2 + (ln / op.depth) ** 2)
      o = smin(o, k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -op.depth, 0.06)
    }
    if (o < 1e8) s = smax(s, -o, O.roll)
    // Cut just below the ground, so the cut's edge lies hidden under it.
    return Math.max(s, -(y - GROUND(x, z) + 0.03))
  }

  let x0 = 1e9
  let x1 = -1e9
  let z0 = 1e9
  let z1 = -1e9
  let y1 = 0
  for (const cl of cells) {
    const m = Math.max(...cl.r) + 0.12
    x0 = Math.min(x0, cl.c[0] - m)
    x1 = Math.max(x1, cl.c[0] + m)
    z0 = Math.min(z0, cl.c[2] - m)
    z1 = Math.max(z1, cl.c[2] + m)
    y1 = Math.max(y1, cl.c[1] + m)
  }
  const mesh = surfaceNets(field, [x0, -0.07, z0, x1, y1, z1], 0.028, { project: 2 })
  const n = mesh.position.length / 3
  // Rims lit thin: by distance from the nearest opening.
  const edge = new Float32Array(n)
  const alpha = new Float32Array(n)
  const uv = new Float32Array(n * 2)
  for (let k = 0; k < n; k++) {
    const px = mesh.position[k * 3]
    const py = mesh.position[k * 3 + 1]
    const pz = mesh.position[k * 3 + 2]
    let d = 1
    for (const op of openings) d = Math.min(d, Math.hypot(px - op.c[0], py - op.c[1], pz - op.c[2]) - Math.max(op.a, op.b))
    // (A shell shows two faces, so each is fainter; its rims already catch the light.)
    edge[k] = 0.6 + 0.4 * smoothstep(-0.02, 0.1, d)
    alpha[k] = 0.2 + 0.14 * Math.pow(1 - clamp(py / 1.4, 0, 1), 2)
    uv[k * 2] = px + pz * 0.3
    uv[k * 2 + 1] = py * 1.6
    mesh.position[k * 3] += origin[0]
    mesh.position[k * 3 + 2] += origin[2]
  }
  const shell = filmGeometry({ position: mesh.position, normal: mesh.normal, index: mesh.index, uv, edge, alpha, origin })

  // Tendrils from the rims of the most open cells' openings, and a root.
  const structure = new FormWriter()
  const rims = [...openings].sort((a, b) => cells[b.cell].open - cells[a.cell].open || b.a - a.a)
  rims.slice(0, genome.tendrils.tip).forEach((op, k) => {
    const from = add(add(op.c, scale(op.u, -op.a * 0.95)), [origin[0], 0, origin[2]])
    tendril(structure, from, add(op.n, [0, 0.6, 0]), { len: 0.6 + 0.5 * random(), curl: 2.8 + 1.2 * random(), hand: k % 2 ? 1 : -1, r0: 0.01 })
  })
  const reaches = []
  for (let k = 0; k < genome.tendrils.roots; k++) {
    const cl = cells[1 + Math.floor(random() * (cells.length - 1))] ?? cells[0]
    const out = Math.atan2(cl.c[2], cl.c[0]) + (random() - 0.5) * 0.6
    const r = Math.max(cl.r[0], cl.r[2]) * 0.9
    reaches.push(root(random, { a: [origin[0] + cl.c[0] + Math.cos(out) * r, origin[2] + cl.c[2] + Math.sin(out) * r], dir: out, len: 1.2 + 0.4 * random() }))
  }
  return { membranes: [shell], structure, reaches, grown: { cells: cells.length, openings: openings.length } }
}

/* --- 03: the tensioned strip --------------------------------------------------- */

/**
 * A strip laid along a meandering path, held high at one edge and low (or
 * on the ground) at the other, alternating side to side, its ends on the
 * ground. Pre-stressed, it pulls taut between its holds into twisting
 * saddles, its free edges drawn into curves; a stretch or two of edge is
 * given slack instead and hangs in layers. Leaning stems stand under the
 * high holds, tucked beneath the body.
 */
function hung(genome, random, pick, noise, origin) {
  const P = genome.path
  const S = genome.strip
  let heading = (random() - 0.5) * 0.4
  const pts = [[0, 0]]
  for (let k = 1; k < P.anchors; k++) {
    heading += (random() - 0.5) * 2 * P.meander
    const step = pick(P.spacing)
    pts.push([pts[k - 1][0] + Math.cos(heading) * step, pts[k - 1][1] + Math.sin(heading) * step])
  }
  const mx = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2
  const mz = pts.reduce((s, p) => s + p[1], 0) / pts.length
  const anchors = pts.map(([x, z]) => [x - mx, z - mz])
  const peakAt = 1 + Math.floor(random() * Math.max(1, P.anchors - 2))
  const peak = pick(P.peak)
  const highs = anchors.map((_, k) => (k === peakAt ? peak : peak * pick(P.others)))
  const lows = anchors.map(() => (random() < P.grounded ? 0 : pick(P.low)))
  let side = random() < 0.5 ? -1 : 1
  const sides = anchors.map(() => (side = -side))
  const dirAt = (k) => {
    const a = anchors[Math.max(0, k - 1)]
    const b = anchors[Math.min(anchors.length - 1, k + 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }
  const startDir = dirAt(0)
  const endDir = dirAt(anchors.length - 1)
  const lieA = pick(P.lie)
  const lieB = pick(P.lie)
  const ends = [
    [anchors[0][0] - Math.cos(startDir) * lieA, anchors[0][1] - Math.sin(startDir) * lieA],
    [anchors[anchors.length - 1][0] + Math.cos(endDir) * lieB, anchors[anchors.length - 1][1] + Math.sin(endDir) * lieB],
  ]
  // The plan path, and where along it each hold falls.
  const plan = [ends[0], ...anchors, ends[1]]
  const curve = new THREE.CatmullRomCurve3(
    plan.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'centripetal',
  )
  const length = curve.getLength()
  const sOf = plan.map(([x, z]) => {
    let best = 0
    let bd = Infinity
    for (let k = 0; k <= 400; k++) {
      const q = curve.getPointAt(k / 400)
      const d = (q.x - x) ** 2 + (q.z - z) ** 2
      if (d < bd) {
        bd = d
        best = k / 400
      }
    }
    return best
  })
  // Each edge's height along the strip: through its holds, down to the ground at the ends.
  const edgeKnots = (sign) => [0, ...anchors.map((_, k) => (sides[k] === sign ? highs[k] : lows[k])), 0]
  const left = edgeKnots(-1)
  const right = edgeKnots(1)
  const along = (s, knots) => {
    for (let k = 0; k + 1 < sOf.length; k++) if (s <= sOf[k + 1]) return lerp(knots[k], knots[k + 1], smoothstep(sOf[k], sOf[k + 1], s))
    return knots[knots.length - 1]
  }
  const widthAt = (s) => lerp(S.width[0], S.width[1], 0.5 + 0.5 * noise(s * 2.7, 4.1)) * (1 + 0.3 * (1 - smoothstep(0, 0.1, Math.min(s, 1 - s))))

  const nu = Math.round(length / 0.07)
  const nv = 34
  const frames = Array.from({ length: nu }, (_, i) => {
    const s = i / (nu - 1)
    const p = curve.getPointAt(s)
    const T = curve.getTangentAt(s)
    const across = norm([-T.z, 0, T.x])
    return { p: [p.x, 0, p.z], across, width: widthAt(s), hl: along(s, left), hr: along(s, right) }
  })
  // Laid as a ruled surface: each edge at its own height, so it is already twisting.
  const sheet = createSheet(nu, nv, (i, j) => {
    const f = frames[i]
    const t = j / (nv - 1)
    const q = add(f.p, scale(f.across, (t - 0.5) * f.width))
    return [origin[0] + q[0], Math.max(0.02, lerp(f.hl, f.hr, t)), origin[2] + q[2]]
  })
  // Taut: rest lengths shorter than laid, except along a stretch or two of edge given slack.
  const tension = pick(S.tension)
  const acrossGive = pick(S.across)
  const slackSpans = Array.from({ length: Math.round(pick(S.slack)) }, () => ({ k: Math.floor(random() * (anchors.length + 1)), edge: random() < 0.5 ? 0 : 1, give: pick(S.give) }))
  for (let k = 0; k < sheet.a.length; k++) {
    const n = sheet.a[k]
    const i = n % nu
    const j = Math.floor(n / nu)
    const s = i / (nu - 1)
    const t = j / (nv - 1)
    const kd = sheet.kind[k]
    let f = kd === 0 || kd === 3 ? tension : kd === 1 || kd === 4 ? acrossGive : Math.sqrt(0.5 * (tension * tension + acrossGive * acrossGive))
    for (const sp of slackSpans) {
      const inSpan = smoothstep(sOf[sp.k] - 0.02, sOf[sp.k] + 0.04, s) * (1 - smoothstep(sOf[sp.k + 1] - 0.04, sOf[sp.k + 1] + 0.02, s))
      const nearEdge = 1 - smoothstep(0, 0.45, sp.edge ? 1 - t : t)
      f = lerp(f, sp.give, inSpan * nearEdge)
    }
    sheet.r0[k] *= f
    sheet.rest[k] = sheet.r0[k]
  }
  // Holds: a patch at the high edge and one at the low edge at each anchor; the ends along the ground.
  const hold = (i0, j0, di, dj) => {
    for (let i = i0 - di; i <= i0 + di; i++) {
      for (let j = j0 - dj; j <= j0 + dj; j++) {
        if (i < 0 || j < 0 || i >= nu || j >= nv) continue
        const n = j * nu + i
        pin(sheet, n, Array.from(sheet.x.subarray(n * 3, n * 3 + 3)))
      }
    }
  }
  const stems = []
  const colliders = []
  anchors.forEach((_, k) => {
    const i = Math.round(sOf[k + 1] * (nu - 1))
    const hiJ = sides[k] < 0 ? 1 : nv - 2
    const loJ = sides[k] < 0 ? nv - 2 : 1
    // Held high over a broad patch reaching in from its edge (no point to pull into a peak), low at the other edge.
    const reach = Math.round(nv * 0.3)
    hold(i, sides[k] < 0 ? reach / 2 : nv - 1 - reach / 2, 2, reach / 2)
    hold(i, loJ, 2, 1)
    // A stem under the high hold, its foot tucked in under the body.
    const n = hiJ * nu + i
    const top = [sheet.x[n * 3], sheet.x[n * 3 + 1] - 0.07, sheet.x[n * 3 + 2]]
    const m = loJ * nu + i
    const inward = norm([sheet.x[m * 3] - top[0], 0, sheet.x[m * 3 + 2] - top[2]])
    const off = highs[k] * pick(genome.stems.lean)
    const foot = [top[0] + inward[0] * off, -0.02, top[2] + inward[2] * off]
    const bend = (random() - 0.5) * 0.3 * highs[k]
    const C = add(scale(add(foot, top), 0.5), [-inward[2] * bend, 0.06 * highs[k], inward[0] * bend])
    const axis = (t) => add(add(scale(foot, (1 - t) * (1 - t)), scale(C, 2 * t * (1 - t))), scale(top, t * t))
    const st = { axis, waist: pick(genome.stems.waist), footR: pick(genome.stems.foot), top: pick(genome.stems.top) }
    stems.push(st)
    for (let q = 0; q < 6; q++) colliders.push({ a: axis(q / 6), b: axis((q + 1) / 6), r: st.waist + 0.04 })
  })
  for (let i = 0; i < 3; i++) for (const ii of [i, nu - 1 - i]) for (let j = 0; j < nv; j++) hold(ii, j, 0, 0)
  solveSheet(sheet, { steps: 280, iterations: 10, gravity: 0.0011, damping: 0.9, bend: 0.35, ground: GROUND, friction: 0.9, thickness: 0.045, selfEvery: 2, colliders })
  smoothSheet(sheet, { passes: 2, ground: GROUND })

  const film = sheetFilm(sheet, origin, { uvScale: [length, S.width[1]] })
  // The stems, in the same film; a vein up each.
  const stemFilm = new FormWriter()
  const structure = new FormWriter()
  for (const st of stems) {
    const pts3 = Array.from({ length: 13 }, (_, k) => st.axis(k / 12))
    const radius = (t) => st.waist + (st.footR - st.waist) * Math.exp(-t / 0.09) + (st.top - st.waist) * Math.exp(-(1 - t) / 0.1)
    stemFilm.set({ open: 0.1 })
    tube(stemFilm, pts3, radius, { tone: 0.5 + 0.2 * random(), alpha: 0.42, segments: 48, radial: 20 })
    tube(structure, pts3, (t) => 0.004 + 0.005 * (1 - t), { tone: 0.6, segments: 40 })
  }
  // A tendril off the peak's free edge, and a root at one end.
  const at = (i, j) => {
    const n = (j * nu + i) * 3
    return [sheet.x[n], sheet.x[n + 1], sheet.x[n + 2]]
  }
  for (let k = 0; k < genome.tendrils.tip; k++) {
    const i = clamp(Math.round(sOf[peakAt + 1] * (nu - 1)) + 4, 0, nu - 1)
    const j = sides[peakAt] < 0 ? 0 : nv - 1
    const p = at(i, j)
    const q = at(i, sides[peakAt] < 0 ? 4 : nv - 5)
    tendril(structure, p, add(norm(sub(p, q)), [0, 0.6, 0]), { len: 0.7 + 0.4 * random(), curl: 3 + random(), hand: sides[peakAt], r0: 0.01 })
  }
  const reaches = []
  for (let k = 0; k < genome.tendrils.roots; k++) {
    const e = ends[k % 2]
    const dir = (k % 2 ? endDir : startDir + Math.PI) + (random() - 0.5) * 0.8
    reaches.push(root(random, { a: [origin[0] + e[0], origin[2] + e[1]], dir, len: 1.2 + 0.4 * random() }))
  }
  return { membranes: [film, stemFilm.toGeometry()], structure, reaches, grown: { anchors: anchors.length } }
}

/* --- 01: the grown spiral ---------------------------------------------------------- */

function folded(genome, random, pick, noise, origin) {
  const S = genome.spiral
  const turns = pick(S.turns)
  const r0 = S.radius[0]
  const r1 = pick(S.radius[1])
  const ecc = pick(S.ecc)
  const eccAt = random() * Math.PI * 2
  const start = random() * Math.PI * 2
  const hand = random() < 0.5 ? -1 : 1
  const Hin = pick(S.height[0])
  const Hout = pick(S.height[1])
  const riseIn = deg(pick(S.rise[0]))
  const riseOut = deg(pick(S.rise[1]))
  const curlIn = deg(pick(S.curl[0]))
  const curlOut = deg(pick(S.curl[1]))
  const twist = pick(S.twist) * hand
  const Phi = turns * Math.PI * 2

  const nu = 150
  const nv = 44
  const cols = Array.from({ length: nu }, (_, i) => {
    const u = i / (nu - 1)
    const phi = start + hand * Phi * u
    const rr = lerp(r0, r1, Math.pow(u, 0.85)) * (1 + ecc * Math.cos(phi - eccAt))
    const base = [Math.cos(phi) * rr, 0, Math.sin(phi) * rr]
    // Outward from the centre, leaning a little along the spiral.
    const radial = [Math.cos(phi), 0, Math.sin(phi)]
    const along = scale([-Math.sin(phi), 0, Math.cos(phi)], hand)
    const out = norm(add(radial, scale(along, 0.18)))
    const H = lerp(Hin, Hout, Math.pow(u, 0.9)) * (1 + 0.12 * noise(u * 3.1, 0.3))
    const rise = lerp(riseIn, riseOut, Math.pow(u, 1.1))
    const curl = lerp(curlIn, curlOut, u) * (1 + 0.25 * noise(u * 4.3, 1.7))
    const pts = [base]
    let p = base
    for (let j = 1; j < nv; j++) {
      const s = j / (nv - 1)
      const th = lerp(deg(10), rise, smoothstep(0, 0.12, s)) - curl * s * s
      const heading = rotate(out, UP, twist * s * s)
      p = add(p, scale(add(scale(heading, Math.cos(th)), scale(UP, Math.sin(th))), H / (nv - 1)))
      pts.push(p)
    }
    return pts
  })
  // A little unevenness off the surface near the rim, where the folds will start.
  const sheet = createSheet(nu, nv, (i, j) => {
    const p = cols[i][j]
    const s = j / (nv - 1)
    const a = cols[Math.min(nu - 1, i + 1)][j]
    const b = cols[Math.max(0, i - 1)][j]
    const c = cols[i][Math.min(nv - 1, j + 1)]
    const d = cols[i][Math.max(0, j - 1)]
    const n = norm(cross(sub(a, b), sub(c, d)))
    const bump = 0.05 * s * s * noise((i / nu) * 5, s * 1.7)
    return [origin[0] + p[0] + n[0] * bump, p[1] + n[1] * bump, origin[2] + p[2] + n[2] * bump]
  })
  for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) pin(sheet, j * nu + i, Array.from(sheet.x.subarray((j * nu + i) * 3, (j * nu + i) * 3 + 3)))
  // Its form remembered low down (the body), free toward the rim.
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) memory[n] = 0.1 * (1 - smoothstep(0.15, 0.75, Math.floor(n / nu) / (nv - 1))) + 0.006
  const rim = pick(genome.growth.rim)
  const from = genome.growth.from
  solveSheet(sheet, {
    steps: 220,
    iterations: 6,
    gravity: 0,
    damping: 0.9,
    bend: 0.75,
    growth: (i, j, t) => {
      const s = j / (nv - 1)
      const u = i / (nu - 1)
      // Faster along the rim than across it, unevenly round the spiral.
      const g = rim * Math.pow(smoothstep(from, 1, s), 1.5) * Math.max(0.2, 0.4 + 1.2 * (0.5 + 0.5 * noise(u * 2.3, 9.1)))
      return [1 + g * t, 1 + 0.06 * s * t]
    },
    growEvery: 8,
    ground: GROUND,
    friction: 0.9,
    thickness: 0.035,
    selfEvery: 2,
    memory,
  })
  smoothSheet(sheet, { passes: 2, ground: GROUND })
  const film = sheetFilm(sheet, origin, { uvScale: [Phi * 0.6, Hin] })

  // A tendril from the top of the inner sheet, curling outward; a root from the outer end.
  const structure = new FormWriter()
  const at = (i, j) => {
    const n = (j * nu + i) * 3
    return [sheet.x[n], sheet.x[n + 1], sheet.x[n + 2]]
  }
  for (let k = 0; k < genome.tendrils.tip; k++) {
    const i = Math.round(lerp(0.12, 0.3, random()) * (nu - 1))
    const p = at(i, nv - 1)
    const q = at(i, nv - 4)
    tendril(structure, p, add(norm(sub(p, q)), [0, 0.4, 0]), { len: 0.9 + 0.5 * random(), curl: 3.4 + random(), hand, r0: 0.011 })
  }
  const reaches = []
  for (let k = 0; k < genome.tendrils.roots; k++) {
    const p = at(nu - 1, 0)
    const out = Math.atan2(p[2] - origin[2], p[0] - origin[0]) + hand * 0.5
    reaches.push(root(random, { a: [p[0], p[2]], dir: out, len: 1.2 + 0.5 * random() }))
  }
  return { membranes: [film], structure, reaches, grown: { turns: +turns.toFixed(2) } }
}

/* --- the colony -------------------------------------------------------------------- */

/**
 * Grow one colony of Study 28B: its membranes (as one geometry, or several
 * merged), its tendrils' structure and sheaths, and what was grown.
 */
export function growMorphologyExpressive(genome, seed, origin = [0, 0, 0]) {
  const salt = genome.number.charCodeAt(1) * 7919 + 0x28b
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const noise = makeSimplex2(((seed * 7919) ^ (salt * 31)) | 0)

  let desc
  if (genome.key === 'open') desc = unfurled(genome, random, pick, noise, origin)
  else if (genome.key === 'porous') desc = accreted(genome, random, pick, origin)
  else if (genome.key === 'draped') desc = hung(genome, random, pick, noise, origin)
  else desc = folded(genome, random, pick, noise, origin)

  const structure = { solid: desc.structure, film: new FormWriter() }
  structure.film.strandUsed = true
  const registry = []
  buildBridgework(desc.reaches, WORLD, structure, { registry, sheath: true })
  const [membrane, extra] = desc.membranes
  return {
    frills: extra ?? null,
    membrane,
    structure: structure.solid.toGeometry(),
    sheath: structure.film.toGeometry(),
    grown: { ...desc.grown, frills: desc.membranes.length, tendrils: registry.length + genome.tendrils.tip, cavities: desc.grown.openings ?? 0 },
  }
}
