import * as THREE from 'three'
import { makeSimplex2, mulberry32 } from './noise'
import { buildBridgework, FormWriter } from './traceForms'
import { GROUND, WORLD } from './morphology'
import { GENOMES as GENOMES_B, growMorphologyExpressive, root, sheetFilm, tendril } from './morphologyExpressive'
import { constraintDirection, createSheet, pin, refineSheet, restrictSheet, smoothSheet, solveSheet } from './sheetSolver'

/**
 * Study 28D (docs/28d-reference-morphology.md): 01 and 02 brought back to
 * the Morphology Range Study board's panels, each a colony of several
 * membrane bodies rather than one sheet. 03 and 04 are 28B's.
 *
 *   01 Folded / Flared — 3–5 blades rising from one gathered foot. Each is
 *     narrow and gathered where it leaves the ground (28C's 1A: drawn in
 *     across itself), widens and flares as it rises, curls over at its
 *     tip, and twists a little; long curved creases run up it (28C's 1B),
 *     folding mountain and valley in turn. The blades nest, taller behind,
 *     and lean together one way. Low curling sheets lie at the foot.
 *   02 Unfurled / Open — 3–5 long ribbons sweeping one way across the
 *     ground: each rises from where it is rooted, arches long and low,
 *     dips, and ends in a raised curl or a light landing; its width rolls
 *     along it and its free edge rolls up and over. They cross over one
 *     another at different heights, leaving the ground open beneath.
 *
 * The bodies of a colony are solved together as one lattice, each a block
 * of rows with ghost rows between, so they press on one another where they
 * overlap instead of passing through. Seeded throughout.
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
const rotate = (v, k, t) => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return add(add(scale(v, c), scale(cross(k, v), s)), scale(k, dot(k, v) * (1 - c)))
}

/* --- genomes ----------------------------------------------------------------- */

const draped = GENOMES_B.find((g) => g.key === 'draped')
const porous = GENOMES_B.find((g) => g.key === 'porous')

export const GENOMES = [
  {
    key: 'folded',
    number: '01',
    title: 'Folded / Flared',
    note: 'Blades rising from one gathered foot',
    construction: 'gathered, creased blades',
    blades: {
      count: [4, 6],
      // The tallest, and the outermost as a share of it.
      height: [2.6, 3.1],
      others: [0.42, 0.65],
      // Width at the foot and at the top; how far the outermost lean out
      // to the side by their tops (degrees); the curl out of its plane at its tip.
      foot: [0.3, 0.5],
      top: [1.1, 1.8],
      flare: [55, 85],
      curl: [40, 95],
      // The tallest arches over to its side at its top, by this much more (degrees).
      arch: [35, 60],
      twist: [0.15, 0.5],
      cup: [0.12, 0.25],
      // The foot drawn in across itself (28C's 1A), and creases up it (28C's 1B).
      gather: [0.25, 0.45],
      creases: [2, 3],
      fold: [50, 100],
    },
    waves: [2, 3],
    tint: '#D2D0F6',
    board: [-5.0, -3.4],
    row: -13.6,
  },
  {
    key: 'open',
    number: '02',
    title: 'Unfurled / Open',
    note: 'Long ribbons sweeping one way',
    construction: 'swept ribbons',
    ribbons: {
      count: [3, 5],
      // The longest, and the others as shares of it.
      length: [6.2, 7.2],
      others: [0.45, 0.75],
      width: [1.0, 1.9],
      // First crest, the dip after it, and the end (a raised curl or a landing).
      crest: [1.1, 2.0],
      dip: [0.35, 0.7],
      tip: [1.3, 2.3],
      curls: 0.6,
      // How far it sweeps aside (a share of its length, all one way), and how far round it rolls (degrees).
      sweep: [0.08, 0.22],
      roll: [8, 32],
      // The free edge rolling up and over (degrees).
      edge: [100, 180],
      // How many sweep back against the flow, crossing the others.
      against: 0.3,
    },
    waves: [2, 3],
    tint: '#CFD6F7',
    board: [5.2, -3.4],
    row: -4.6,
  },
  draped,
  porous,
]

export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction ?? (g.key === 'draped' ? '28B: strip, tensioned' : '28B: implicit shell') },
  { label: 'Bodies', value: (g) => (g.blades ? `${g.blades.count[0]}–${g.blades.count[1]} blades` : g.ribbons ? `${g.ribbons.count[0]}–${g.ribbons.count[1]} ribbons` : '1') },
  { label: 'Folds', value: (g) => (g.blades ? `gathered foot, ${g.blades.creases[0]}–${g.blades.creases[1]} creases a blade` : g.ribbons ? `edges rolled ${g.ribbons.edge[0]}–${g.ribbons.edge[1]}°` : '—') },
  { label: 'Ground', value: (g) => (g.waves ? `${g.waves[0]}–${g.waves[1]} low waves` : '—') },
]

/* --- shared ------------------------------------------------------------------- */

/**
 * Several bodies as one lattice: each a block of `nv` rows (all `nu`
 * wide), `gap` ghost rows between, so the solver's self-contact keeps them
 * apart where they overlap. `at(b, i, j)` lays out body b.
 */
export function stackedSheet(count, nu, nv, at, gap = 5) {
  const rows = count * nv + (count - 1) * gap
  const blockOf = (J) => {
    const b = Math.floor(J / (nv + gap))
    const j = J - b * (nv + gap)
    return j < nv ? [b, j] : null
  }
  const sheet = createSheet(nu, rows, (i, J) => {
    const bj = blockOf(J)
    if (bj) return at(bj[0], i, bj[1])
    // A ghost row: kept beside the body below it, touching nothing.
    const b = Math.floor(J / (nv + gap))
    return at(b, i, nv - 1)
  })
  const keep = new Uint8Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) keep[n] = blockOf(Math.floor(n / nu)) ? 1 : 0
  restrictSheet(sheet, keep)
  return { sheet, blockOf, rowOf: (b, j) => b * (nv + gap) + j }
}

/** One body of a stacked sheet, as a sheet of its own (for refining). */
export function bodySheet(stack, b, nv) {
  const { sheet } = stack
  const nu = sheet.nu
  const j0 = stack.rowOf(b, 0)
  return createSheet(nu, nv, (i, j) => {
    const n = ((j0 + j) * nu + i) * 3
    return [sheet.x[n], sheet.x[n + 1], sheet.x[n + 2]]
  })
}

/** Films merged into one geometry (the same attributes in each). */
export function mergeFilms(geos) {
  const list = geos.filter(Boolean)
  const out = new THREE.BufferGeometry()
  for (const name of Object.keys(list[0].attributes)) {
    const size = list[0].attributes[name].itemSize
    const total = list.reduce((s, g) => s + g.attributes[name].array.length, 0)
    const arr = new Float32Array(total)
    let o = 0
    for (const g of list) {
      arr.set(g.attributes[name].array, o)
      o += g.attributes[name].array.length
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size))
  }
  const index = []
  let base = 0
  for (const g of list) {
    const ix = g.index.array
    for (let k = 0; k < ix.length; k++) index.push(ix[k] + base)
    base += g.attributes.position.count
  }
  out.setIndex(index)
  out.computeBoundingSphere()
  out.computeBoundingBox()
  return out
}

/**
 * A ribbon: a path (t → point), its width (t → metres), how far it rolls
 * about its length (t → radians), its cup across (t → share of its half
 * width), and which edge is free to curl (+1, -1) and how far over (t →
 * radians). Gives a point for (t, a), a from -1 to 1 across.
 */
function ribbonSurface({ path, width, roll, cup, edge, curl }) {
  const curve = new THREE.CatmullRomCurve3(
    path.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    'centripetal',
  )
  const P = (t) => {
    const v = curve.getPointAt(clamp(t, 0, 1))
    return [v.x, v.y, v.z]
  }
  return (t, a) => {
    const c = P(t)
    const T = norm(sub(P(Math.min(1, t + 0.004)), P(Math.max(0, t - 0.004))))
    let S = cross(UP, T)
    if (Math.hypot(...S) < 1e-3) S = [1, 0, 0]
    S = rotate(norm(S), T, roll(t))
    const N = norm(cross(T, S))
    const w = width(t) / 2
    // Across: straight to where the free edge starts to roll, then round an arc.
    const start = 0.55
    const ae = a * edge
    let along = a * w
    let lift = cup(t) * a * a * w
    if (ae > start) {
      const l = (ae - start) * w
      const k = curl(t) / Math.max((1 - start) * w, 1e-3)
      along = edge * (start * w + (k > 1e-4 ? Math.sin(k * l) / k : l))
      lift += k > 1e-4 ? (1 - Math.cos(k * l)) / k : 0
    }
    return add(add(c, scale(S, along)), scale(N, lift))
  }
}

/** Low curling sheets lying at a colony's edge, as the board's are. */
function groundWaves(count, around, reach, random, origin) {
  const films = []
  for (let k = 0; k < count; k++) {
    const ang = random() * Math.PI * 2
    const r = reach * lerp(0.75, 1.05, random())
    const dir = ang + Math.PI / 2 + (random() - 0.5) * 0.8
    const L = lerp(1.3, 2.3, random())
    const c = [around[0] + Math.cos(ang) * r, around[1] + Math.sin(ang) * r]
    const d = [Math.cos(dir), 0, Math.sin(dir)]
    const h = lerp(0.2, 0.45, random())
    const p0 = [c[0] - d[0] * L * 0.5, 0.02, c[1] - d[2] * L * 0.5]
    const path = [p0, add(p0, [d[0] * L * 0.35, h, d[2] * L * 0.35]), add(p0, [d[0] * L * 0.7, h * 0.8, d[2] * L * 0.7]), add(p0, [d[0] * L, 0.03, d[2] * L])]
    const rollSign = random() < 0.5 ? -1 : 1
    const surf = ribbonSurface({
      path,
      width: (t) => lerp(0.3, 0.8, Math.sin(Math.PI * t)),
      roll: () => 0.35 * rollSign,
      cup: () => 0.08,
      edge: random() < 0.5 ? 1 : -1,
      curl: (t) => deg(75) * Math.sin(Math.PI * t),
    })
    const nu = 48
    const nv = 12
    const sheet = createSheet(nu, nv, (i, j) => {
      const p = surf(i / (nu - 1), (j / (nv - 1)) * 2 - 1)
      return [origin[0] + p[0], Math.max(0.015, p[1]), origin[2] + p[2]]
    })
    films.push(sheetFilm(sheet, origin, { uvScale: [L, 0.6] }))
  }
  return films
}

/* --- 01: gathered, creased blades ------------------------------------------------- */

function blades(genome, random, pick, noise, origin) {
  const B = genome.blades
  const count = Math.round(pick(B.count))
  // Layered sheets facing the front (+z, as the board is seen), each at
  // its own depth: the middle ones tall and nearly upright, the outer ones
  // shorter and leaning further out to their side, so together they rise
  // as a flame from one narrow foot. The tallest leans to one side and
  // arches over. Each tip curls out of its plane, toward or away.
  const tallest = pick(B.height)
  const leanSign = random() < 0.5 ? -1 : 1
  const lean = leanSign > 0 ? 0 : Math.PI
  const leanDir = [leanSign, 0, 0]
  const spread = Array.from({ length: count }, (_, k) => (count === 1 ? 0 : (k / (count - 1)) * 2 - 1) + (random() - 0.5) * 0.25).sort((p, q) => p - q)
  const tallestAt = spread.reduce((best, v, k) => (Math.abs(v - leanSign * 0.25) < Math.abs(spread[best] - leanSign * 0.25) ? k : best), 0)
  const bodies = spread.map((side, k) => {
    const centrality = 1 - Math.min(1, Math.abs(side - spread[tallestAt]) / 1.4)
    const H = k === tallestAt ? tallest : tallest * lerp(pick(B.others), 0.92, centrality ** 1.5)
    const yaw = (random() - 0.5) * deg(60) + side * deg(20)
    const face = [Math.sin(yaw), 0, Math.cos(yaw)]
    return {
      side,
      // Behind or in front: the middle ones further back.
      foot0: [side * lerp(0.08, 0.3, random()), 0, lerp(-0.3, 0.1, centrality) + (random() - 0.5) * 0.2],
      face,
      across: [Math.cos(yaw), 0, -Math.sin(yaw)],
      H,
      foot: pick(B.foot),
      top: pick(B.top) * lerp(0.8, 1.1, H / tallest),
      // In its plane: how far it leans out to its side by its top.
      flare: deg(pick(B.flare)) * (k === tallestAt ? 0.75 : Math.abs(side) ** 1.2 + 0.1),
      flareSign: k === tallestAt ? leanSign : Math.sign(side) || leanSign,
      arch: k === tallestAt ? deg(pick(B.arch)) : 0,
      curl: deg(pick(B.curl)) * (random() < 0.5 ? -1 : 1),
      twist: pick(B.twist) * (random() < 0.5 ? -1 : 1),
      cup: pick(B.cup) * (random() < 0.5 ? -1 : 1),
      gather: pick(B.gather),
      creases: Array.from({ length: Math.round(pick(B.creases)) }, (_, m) => ({ a0: lerp(-0.6, 0.6, random()), a1: lerp(-0.7, 0.7, random()), bow: (random() - 0.5) * 0.4, fold: deg(pick(B.fold)), sign: m % 2 ? 1 : -1 })),
    }
  })
  // Tallest first (it gets the long tendril).
  bodies.sort((p, q) => q.H - p.H)

  const nu = 22
  const nv = 28
  const layout = (body, i, j) => {
    const a = (i / (nu - 1)) * 2 - 1
    const s = j / (nv - 1)
    // Its centreline in its own plane (up, and across toward its side),
    // leaning out late, and near its tip curling out of the plane.
    let p = [0, 0, 0]
    let tangent = UP
    const ds = (body.H * 1.06) / (nv - 1)
    for (let q = 1; q <= j; q++) {
      const sq = q / (nv - 1)
      const lam = body.flare * Math.pow(sq, 0.95) + body.arch * smoothstep(0.6, 1, sq) ** 2
      const out = body.curl * smoothstep(0.72, 1, sq) ** 2
      const inPlane = add(scale(UP, Math.cos(lam)), scale(body.across, body.flareSign * Math.sin(lam)))
      tangent = norm(add(scale(inPlane, Math.cos(out)), scale(body.face, Math.sin(out))))
      p = add(p, scale(tangent, ds))
    }
    // Across it: perpendicular to its centreline in its plane, turning a little as it rises.
    const lam = body.flare * Math.pow(s, 0.95) + body.arch * smoothstep(0.6, 1, s) ** 2
    let wdir = add(scale(body.across, Math.cos(lam)), scale(UP, -body.flareSign * Math.sin(lam)))
    wdir = rotate(norm(wdir), tangent, body.twist * s * s)
    // Broadest two thirds up, tapering to a point that curls.
    const w = lerp(body.foot, body.top, Math.pow(Math.min(1, s / 0.68), 0.7)) * (1 - 0.88 * smoothstep(0.66, 1, s))
    const q = add(add(add(body.foot0, p), scale(wdir, (a * w) / 2)), scale(body.face, body.cup * a * a * w))
    return [origin[0] + q[0], Math.max(0.01, q[1]), origin[2] + q[2]]
  }
  const stack = stackedSheet(bodies.length, nu, nv, (b, i, j) => layout(bodies[b], i, j))
  const { sheet } = stack

  // Targets: each blade's foot drawn in across itself (gathered), and its creases folding.
  const targets = new Float32Array(sheet.a.length).fill(1)
  for (let k = 0; k < sheet.a.length; k++) {
    const pa = sheet.a[k]
    const pb = sheet.b[k]
    const ba = stack.blockOf(Math.floor(pa / nu))
    if (!ba) continue
    const body = bodies[ba[0]]
    const mi = ((pa % nu) + (pb % nu)) / 2
    const mj = (stack.blockOf(Math.floor(pa / nu))[1] + stack.blockOf(Math.floor(pb / nu))[1]) / 2
    const s = mj / (nv - 1)
    const [du, dv] = constraintDirection(sheet, k)
    let t = 1 - body.gather * du * du * (1 - smoothstep(0, 0.38, s))
    const kd = sheet.kind[k]
    if (kd === 3 || kd === 4) {
      for (const c of body.creases) {
        // The crease's position across the blade at this height (in columns), and its slope.
        const ac = lerp(c.a0, c.a1, s) + c.bow * Math.sin(Math.PI * s)
        const ci = ((ac + 1) / 2) * (nu - 1)
        const w = Math.max(0, 1 - Math.abs(mi - ci) / 1.3)
        if (w <= 0 || s < 0.06) continue
        const phi = c.fold * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, s * 1.1)))
        const tx = ((c.a1 - c.a0) / 2) * (nu - 1)
        const ty = nv - 1
        const tl = Math.hypot(tx, ty)
        const cr = (du * (ty / tl) - dv * (tx / tl)) ** 2
        t = Math.min(t, 1 - w * cr * (1 - Math.cos(phi / 2)))
      }
    }
    targets[k] = t
  }
  // Each crease nudged off its blade its own way.
  const offs = []
  for (let n = 0; n < sheet.N; n++) {
    const bj = stack.blockOf(Math.floor(n / nu))
    if (!bj) {
      offs.push(null)
      continue
    }
    const body = bodies[bj[0]]
    const i = n % nu
    const j = bj[1]
    const s = j / (nv - 1)
    let d = 0
    for (const c of body.creases) {
      const ac = lerp(c.a0, c.a1, s) + c.bow * Math.sin(Math.PI * s)
      d += c.sign * 0.03 * Math.exp(-(((i - ((ac + 1) / 2) * (nu - 1)) / 1.4) ** 2)) * Math.min(1, s * 4)
    }
    const r = stack.rowOf(bj[0], 0) * nu
    const p = (row, col) => {
      const m = (r + clamp(row, 0, nv - 1) * nu + clamp(col, 0, nu - 1)) * 3
      return [sheet.x[m], sheet.x[m + 1], sheet.x[m + 2]]
    }
    const nrm = norm(cross(sub(p(j, i + 1), p(j, i - 1)), sub(p(j + 1, i), p(j - 1, i))))
    offs.push(scale(nrm, d))
  }
  for (let n = 0; n < sheet.N; n++) if (offs[n]) for (let c = 0; c < 3; c++) sheet.x[n * 3 + c] += offs[n][c]
  sheet.start.set(sheet.x)
  // Held at their feet; their form remembered, most strongly low down.
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) {
    const bj = stack.blockOf(Math.floor(n / nu))
    if (!bj) continue
    const s = bj[1] / (nv - 1)
    memory[n] = 0.07 * (1 - smoothstep(0, 0.5, s)) + 0.02
    if (bj[1] === 0) pin(sheet, n, Array.from(sheet.x.subarray(n * 3, n * 3 + 3)))
  }
  solveSheet(sheet, { steps: 260, iterations: 7, gravity: 0.0001, damping: 0.9, bend: 0.7, targets, growEvery: 6, ground: GROUND, friction: 0.9, thickness: 0.08, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 1, ground: GROUND })

  const films = bodies.map((_, b) => sheetFilm(refineSheet(bodySheet(stack, b, nv), 3), origin, { uvScale: [1.2, 3], edgeRows: 6 }))
  films.push(...groundWaves(Math.round(pick(genome.waves)), [0, 0], 1.6, random, origin))

  // Tendrils from the tips of the tallest blades, arching over; a root.
  const structure = new FormWriter()
  bodies.slice(0, 2).forEach((_, b) => {
    const top = (stack.rowOf(b, nv - 1) * nu + Math.floor(nu / 2)) * 3
    const below = (stack.rowOf(b, nv - 4) * nu + Math.floor(nu / 2)) * 3
    const p = [sheet.x[top], sheet.x[top + 1], sheet.x[top + 2]]
    const q = [sheet.x[below], sheet.x[below + 1], sheet.x[below + 2]]
    tendril(structure, p, add(norm(sub(p, q)), [0, 0.9, 0]), { len: b ? 0.9 + 0.4 * random() : 1.3 + 0.5 * random(), curl: 3.6 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.012 })
  })
  const reaches = [root(random, { a: [origin[0] - leanDir[0] * 0.4, origin[2] - leanDir[2] * 0.4], dir: lean + Math.PI + 0.5, len: 1.1 + 0.4 * random() })]
  return { films, structure, reaches, grown: { blades: bodies.length } }
}

/* --- 02: swept ribbons -------------------------------------------------------------- */

function ribbons(genome, random, pick, noise, origin) {
  const R = genome.ribbons
  const count = Math.round(pick(R.count))
  // One flow across the colony, roughly along the board's x (seen broadside), turned a little by the seed.
  const flow = (random() - 0.5) * 0.6 + (random() < 0.5 ? 0 : Math.PI)
  const F = [Math.cos(flow), 0, Math.sin(flow)]
  const Lt = [-F[2], 0, F[0]]
  const longest = pick(R.length)
  const sweepSign = random() < 0.5 ? -1 : 1
  const bodies = Array.from({ length: count }, (_, k) => {
    const L = k === 0 ? longest : longest * pick(R.others)
    // Rooted upstream, spread across the flow; the longest near the middle.
    const across = k === 0 ? (random() - 0.5) * 0.6 : (random() - 0.5) * 3.2
    const along = k === 0 ? -longest / 2 : (random() - 0.5) * longest * 0.5
    const back = k > 0 && random() < R.against
    const heading = flow + (back ? Math.PI : 0) + (random() - 0.5) * 0.7
    return {
      L,
      root: add(scale(F, along), scale(Lt, across)),
      dir: [Math.cos(heading), 0, Math.sin(heading)],
      side: [-Math.sin(heading), 0, Math.cos(heading)],
      width: pick(R.width) * (k === 0 ? 1.1 : 1),
      crest: pick(R.crest) * (k === 0 ? 1.1 : lerp(0.6, 1, random())),
      dip: pick(R.dip),
      tip: pick(R.tip),
      curls: random() < R.curls || k === 0,
      sweep: pick(R.sweep) * sweepSign * (0.6 + 0.8 * random()),
      edge: random() < 0.5 ? 1 : -1,
      edgeCurl: deg(pick(R.edge)),
      crestAt: lerp(0.22, 0.38, random()),
    }
  })
  // Each rolls the way its free edge lifts, a little more toward its end.
  for (const b of bodies) {
    b.roll0 = deg(pick(R.roll)) * b.edge * 0.5
    b.roll1 = deg(pick(R.roll)) * b.edge
  }
  // Each ribbon's path: rising from its root, over a first crest, down to a
  // dip, and either up into a curl that turns back on itself or down to a light landing.
  const surfaces = bodies.map((b) => {
    const at = (t, lat, y) => add(add(b.root, scale(b.dir, b.L * t)), add(scale(b.side, b.L * b.sweep * lat), [0, y, 0]))
    const sw = (t) => t * t - 0.3 * t
    const path = [at(0, 0, 0.03), at(0.07, sw(0.07), b.crest * 0.45), at(b.crestAt, sw(b.crestAt), b.crest), at(0.6, sw(0.6), b.crest * b.dip)]
    if (b.curls) {
      path.push(at(0.85, sw(0.85), b.tip * 0.85), at(0.97, sw(0.97), b.tip), at(0.93, sw(1.0), b.tip * 0.82))
    } else {
      path.push(at(0.85, sw(0.85), b.crest * b.dip * 0.6), at(1.0, sw(1.0), 0.12))
    }
    return ribbonSurface({
      path,
      // Pointed at both ends, broadest a little before its middle, as a long leaf.
      width: (t) => b.width * (0.08 + 0.92 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t), 0.8)), 0.75)),
      roll: (t) => lerp(b.roll0, b.roll1, smoothstep(0.1, 0.9, t)),
      cup: (t) => 0.12 + 0.1 * Math.sin(Math.PI * t),
      edge: b.edge,
      curl: (t) => b.edgeCurl * smoothstep(0.05, 0.4, t) * (1 - 0.5 * smoothstep(0.85, 1, t)),
    })
  })
  // Centred on where the ribbons actually reach.
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const surf of surfaces) {
    for (let t = 0; t <= 1; t += 0.05) {
      for (const a of [-1, 1]) {
        const p = surf(t, a)
        x0 = Math.min(x0, p[0])
        x1 = Math.max(x1, p[0])
        z0 = Math.min(z0, p[2])
        z1 = Math.max(z1, p[2])
      }
    }
  }
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const nu = 90
  const nv = 18
  const stack = stackedSheet(bodies.length, nu, nv, (b, i, j) => {
    const p = surfaces[b](i / (nu - 1), (j / (nv - 1)) * 2 - 1)
    return [origin[0] + p[0] - cx, Math.max(0.015, p[1]), origin[2] + p[2] - cz]
  })
  const { sheet } = stack
  // Held where rooted; light, remembering its sweep, pressing where ribbons cross.
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) {
    const bj = stack.blockOf(Math.floor(n / nu))
    if (!bj) continue
    memory[n] = 0.06
    if (n % nu < 2) pin(sheet, n, Array.from(sheet.x.subarray(n * 3, n * 3 + 3)))
  }
  solveSheet(sheet, { steps: 90, iterations: 5, gravity: 0.0005, damping: 0.88, bend: 0.5, ground: GROUND, friction: 0.9, thickness: 0.07, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 1, ground: GROUND })
  const edge = (i, J) => {
    const bj = stack.blockOf(J)
    return bj ? Math.min(i, nu - 1 - i, bj[1], nv - 1 - bj[1]) : 0
  }
  const films = [sheetFilm(sheet, origin, { uvScale: [longest, 1.5], wrapEdge: edge })]
  films.push(...groundWaves(Math.round(pick(genome.waves)), [0, 0], longest * 0.42, random, origin))

  // Tendrils from the curled tips, the longest's long and arching; a root upstream.
  const structure = new FormWriter()
  bodies.forEach((b, k) => {
    if (!b.curls || k > 1) return
    const J = stack.rowOf(k, Math.floor(nv / 2))
    const tip = (J * nu + nu - 1) * 3
    const before = (J * nu + nu - 5) * 3
    const p = [sheet.x[tip], sheet.x[tip + 1], sheet.x[tip + 2]]
    const q = [sheet.x[before], sheet.x[before + 1], sheet.x[before + 2]]
    tendril(structure, p, add(norm(sub(p, q)), [0, 0.5, 0]), { len: k === 0 ? 1.6 + 0.6 * random() : 0.9 + 0.4 * random(), curl: 3.2 + random(), hand: b.edge, r0: 0.012 })
  })
  const up = bodies[0].root
  const reaches = [root(random, { a: [origin[0] + up[0] - cx, origin[2] + up[2] - cz], dir: flow + Math.PI + (random() - 0.5) * 0.8, len: 1.0 + 0.5 * random() })]
  return { films, structure, reaches, grown: { ribbons: bodies.length } }
}

/* --- the colony ------------------------------------------------------------------- */

/** Grow one colony of Study 28D: 01 and 02 here; 03 and 04 as 28B grows them. */
export function growMorphologyReference(genome, seed, origin = [0, 0, 0]) {
  if (genome.key === 'draped' || genome.key === 'porous') return growMorphologyExpressive(genome, seed, origin)
  const salt = genome.number.charCodeAt(1) * 7919 + 0x28d
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const noise = makeSimplex2(((seed * 7919) ^ (salt * 31)) | 0)
  const desc = genome.key === 'folded' ? blades(genome, random, pick, noise, origin) : ribbons(genome, random, pick, noise, origin)
  const structure = { solid: desc.structure, film: new FormWriter() }
  structure.film.strandUsed = true
  const registry = []
  buildBridgework(desc.reaches, WORLD, structure, { registry, sheath: true })
  return {
    frills: null,
    membrane: mergeFilms(desc.films),
    structure: structure.solid.toGeometry(),
    sheath: structure.film.toGeometry(),
    grown: { ...desc.grown, frills: desc.films.length, tendrils: registry.length + 2, cavities: 0 },
  }
}
