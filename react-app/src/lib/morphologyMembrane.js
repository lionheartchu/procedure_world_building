import { mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { GENOMES as GENOMES_B, growMorphologyExpressive } from './morphologyExpressive'
import { boundsOf, cellFilm, chamber, ellipsoid, GENOMES as GENOMES_F, growMorphologyCellular, meanR, opening, openingsField, reach } from './morphologyCellular'

/**
 * Study 28G (docs/28g-porous-accretive-membrane.md): 04C, a porous
 * accretive membrane. One continuous tissue, not a collection of
 * chambers:
 *
 *   - 28B's language: bodies of membrane fused into one shell and opened
 *     unevenly, every rim rolled.
 *   - 04B's growth: the first material forms at the ground under the old
 *     core and lifts it (dense, higher, older); later material forms at
 *     the ground further out along the way it grows, spaced wider the
 *     younger it is (extended).
 *   - Webs as tissue: each body joined to the one it grew from (and now
 *     and then a second, so the network closes) by a broad membrane, drawn
 *     in at its middle and sagging, thinner where it is stretched, filleted
 *     into both bodies (saddles). Bodies and webs are one solid shelled at
 *     once: one hollow tissue.
 *   - A little of 04A: two of the oldest bodies swell into closed chambers,
 *     parted from the rest of the tissue by a thin wall.
 *   - Openings by age and stretch: the old core few and small; the young
 *     bodies and the long webs many and large, elongated along the stretch.
 *
 * 04, 04A and 04B are as before (28B and 28F), for comparison. Seeded.
 */

const TAU = Math.PI * 2
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => scale(a, 1 / (len(a) || 1))
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
const smax = (a, b, k) => -smin(-a, -b, k)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** The four, on Study 28's two-by-two board and in a row (materials understated: no living core here). */
const at = (g, board, row) => ({ ...g, board, row, ...(g.film ? { film: { ...g.film, core: false } } : null) })
const porous = GENOMES_B.find((g) => g.key === 'porous')
const fused = GENOMES_F.find((g) => g.key === 'fused')
const accreted = GENOMES_F.find((g) => g.key === 'accreted')

export const GENOMES = [
  at(porous, [-5.6, 3.6], -15),
  at(fused, [-5.0, -3.4], -5.5),
  at(accreted, [5.2, -3.4], 4.5),
  {
    key: 'membrane',
    number: '04C',
    title: 'Porous Accretive Membrane',
    note: 'One porous membrane grown from below: a dense old core lifted by what formed under it, extending in stretched webs and open bodies',
    construction: 'bodies and webs as one opened tissue',
    growth: {
      bodies: [17, 22],
      // The old core's radius; the others', the youngest to the oldest.
      founder: [0.36, 0.46],
      size: [0.19, 0.34],
      squash: [0.62, 0.9],
      // The share formed under the core (lifting it), how far they press, how smoothly bodies fuse.
      under: 0.45,
      press: 0.26,
      fuse: 0.12,
      // How far the young front reaches; spacing between neighbours (a multiple of their radii), old to young.
      reach: [3.2, 4.4],
      spread: [1.1, 2.7],
      // The chance a new body is joined to a second neighbour too.
      loops: 0.5,
    },
    web: {
      // Half-width (a share of the smaller body's radius), how far it narrows at its middle, its solid
      // thickness before the shell, and how smoothly it joins the bodies.
      width: [1.0, 1.5],
      waist: 0.5,
      thick: 0.06,
      blend: 0.16,
      // Webs longer than this arch up, as often as this.
      archFrom: 0.55,
      arches: 0.7,
    },
    chambers: 2,
    openings: {
      // Per body, the oldest to the youngest; their size (a share of its radius); the chance a long web opens.
      count: [1, 3],
      size: [0.22, 0.52],
      webs: 0.7,
    },
    shell: 0.024,
    wall: 0.012,
    tint: '#D0CFF4',
    film: { gain: 1.0, edgeGlow: 0.2, specular: 0.08 },
    board: [5.4, 3.6],
    row: 15,
    frame: 1.25,
    refFrame: 1.3,
  },
]

/** Study 28H: 04C′, 04C refined toward a hierarchy (spanBody), beside 28G's 04C and 28B's 04. */
export const SPAN = {
  key: 'span',
  number: '04C′',
  title: 'Porous Accretive Membrane, refined',
  note: 'A dense old core, one or two broad membranes spanning high from it, and lower young growth further out',
  construction: 'core, spans and young growth as one opened tissue',
  growth: {
    founder: [0.46, 0.58],
    squash: [0.56, 0.8],
    // Bodies formed under the core (lifting it); young bodies further out, their radii (youngest to oldest).
    core: [3, 4],
    young: [4, 6],
    size: [0.24, 0.42],
    press: 0.26,
    fuse: 0.14,
    coreFuse: 0.32,
    reach: [3.6, 4.6],
  },
  web: { width: [1.1, 1.5], waist: 0.3, thick: 0.065, blend: 0.2 },
  spans: {
    // The chance of a second; half-width; how far it narrows; its crest's height (m) and place along it
    // (nearer the core); how far it leans and twists along its length (radians); how it joins its ends.
    second: 0.65,
    width: [0.5, 0.75],
    waist: 0.22,
    height: [1.9, 2.5],
    crest: [0.3, 0.42],
    lean: [0.45, 0.9],
    twist: [0.4, 0.9],
    blend: 0.26,
  },
  openings: { young: [1, 2], size: [0.42, 0.6], core: 0.5, coreSize: [0.22, 0.32], span: 0.5 },
  shell: 0.026,
  wall: 0.012,
  cell: 0.03,
  innerAlpha: 0.45,
  rimEdge: 0.8,
  tint: '#D0CFF4',
  film: { gain: 1.0, edgeGlow: 0.16, specular: 0.08 },
  board: [5.6, -2.6],
  row: 10,
  frame: 1.35,
  refFrame: 1.4,
}
/**
 * Study 28I: 04C′ with a light polish of its spans and a membrane that signals (`film.signal`): denser at rest,
 * its thin-film colours carrying an exchange. The same structure as 28H's at each seed (the same salt).
 */
export const SIGNAL = {
  ...SPAN,
  key: 'signal',
  number: '04C′ · 28I',
  title: 'Porous Accretive Membrane, signalling',
  note: '04C′ lightly polished, its membrane calm at rest and signalling in an exchange',
  polish: { lobe: 0.13, lobe2: 0.06, thick: 0.45, blend: 0.32 },
  // Denser outer face (a body, not an empty shell), a quieter inner face, rims lit less.
  outerAlpha: 1.8,
  innerAlpha: 0.32,
  rimEdge: 0.88,
  film: { gain: 1.0, edgeGlow: 0.1, specular: 0.07, signal: true },
  board: [4.2, 0.2],
  row: 6,
}
export const GENOMES_I = [{ ...SPAN, number: '04C′ · 28H', board: [-4.6, 0.2], row: -6 }, SIGNAL]

/**
 * Study 28J: 28I's 04C′ (the same geometry, seed for seed), its signal carried through the tissue: in at a
 * young body, along the webs and spans to the core, gathered there, and out again (`film.transmit`, and the
 * tissue's paths, tissuePaths).
 */
export const TRANSMIT = {
  ...SIGNAL,
  key: 'transmit',
  number: '04C′ · 28J',
  title: 'Porous Accretive Membrane, transmitting',
  note: '04C′ as 28I has it, an exchange carried along its tissue through the core',
  film: { gain: 1.0, edgeGlow: 0.1, specular: 0.07, transmit: true },
  // A thicker shell (7.6 cm, against 5.2) on its webs and spans and their junctions; within a band too thin to keep
  // a hollow, closed (spanBody). Its bodies' hollows as they were.
  shellLocal: { t: 0.038, reach: 0.25, gap: 0.08, bandOnly: true },
}
export const GENOMES_J = [{ ...SIGNAL, board: [-4.6, 0.2], row: -6 }, { ...TRANSMIT, board: [4.2, 0.2], row: 6 }]

export const GENOMES_H = [
  { ...GENOMES[0], board: [-7.6, 3.6], row: -12 },
  { ...GENOMES[3], board: [0, 4.2], row: 0 },
  SPAN,
]

export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction ?? '28B: implicit shell' },
  { label: 'Growth', value: (g) => (g.growth ? 'from below, then outward: dense and old to extended and young' : g.colony ? 'groups from below' : g.body ? 'packed into one plan' : 'cells in a disc') },
  { label: 'Joins', value: (g) => (g.web ? 'broad webs, filleted, stretched thin' : g.colony ? 'thin webs' : g.body ? 'walls inside' : 'fused hoods') },
]

/* --- 04C ------------------------------------------------------------------------ */

/**
 * Growth from below, as 04B's (lib/morphologyCellular.js rise), but what is older yields: a body forming at
 * the ground lifts what it presses into, and between two older bodies the older moves more, so each new layer
 * lifts the whole stack above it, the oldest highest. Everything not held settles under its own weight, and
 * what rests on another grips it (sideways pushes are damped), so the stack stands rather than slides apart.
 */
function riseUnder(cells, young, press, sit, iterations = 40) {
  for (let it = 0; it < iterations; it++) {
    for (const cl of cells) if (cl !== young) cl.c[1] -= 0.008
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = cells[i]
        const b = cells[j]
        const d = sub(b.c, a.c)
        const dl = len(d)
        const target = (meanR(a) + meanR(b)) * (1 - press)
        if (dl >= target || dl < 1e-6) continue
        if (a === young || b === young) {
          const o = a === young ? b : a
          const dxz = Math.hypot(o.c[0] - young.c[0], o.c[2] - young.c[2])
          if (dxz < target) o.c[1] = Math.max(o.c[1], young.c[1] + Math.sqrt(target * target - dxz * dxz))
          continue
        }
        const push = scale(d, (target - dl) / dl)
        push[0] *= 0.35
        push[2] *= 0.35
        push[1] = Math.sign(push[1] || 1) * Math.hypot(push[1], 0.6 * Math.hypot(push[0], push[2]) / 0.35)
        const wa = a.age < b.age ? 0.8 : a.age > b.age ? 0.2 : 0.5
        a.c = sub(a.c, scale(push, wa))
        b.c = add(b.c, scale(push, 1 - wa))
      }
    }
    for (const cl of cells) cl.c[1] = Math.max(cl.c[1], cl.r[1] * sit)
  }
}

function membraneBody(genome, random, pick) {
  const Gr = genome.growth
  const W = genome.web
  const O = genome.openings
  const heading = random() * TAU
  const G = [Math.cos(heading), 0, Math.sin(heading)]
  const S = [-G[2], 0, G[0]]
  const N = Math.round(pick(Gr.bodies))
  const L = pick(Gr.reach)
  const nodes = []
  const links = []
  // The old core.
  const F = pick(Gr.founder)
  const sq0 = pick(Gr.squash)
  nodes.push(chamber([0, F * sq0 * 0.5, 0], [F * 1.15, F * sq0, F * 0.95], random() * Math.PI, (random() - 0.5) * 0.3, { age: 0 }))
  for (let k = 1; k < N; k++) {
    const f = k / (N - 1)
    const r = lerp(Gr.size[1], Gr.size[0], Math.pow(f, 0.8)) * lerp(0.8, 1.2, random())
    const ry = r * pick(Gr.squash)
    if (f < Gr.under) {
      // Early: formed at the ground under the core, lifting what it presses into.
      const a = random() * TAU
      const d = F * 0.75 * Math.sqrt(random())
      const nd = chamber([Math.cos(a) * d, ry * 0.5, Math.sin(a) * d], [r * lerp(1, 1.3, random()), ry, r * lerp(0.85, 1, random())], random() * Math.PI, (random() - 0.5) * 0.4, { age: f })
      nodes.push(nd)
      riseUnder(nodes, nd, Gr.press, 0.4)
    } else {
      // Later: at the ground, out along the way it grows, the younger the wider apart (extended).
      const want = lerp(Gr.spread[0], Gr.spread[1], f)
      let best = null
      for (let t = 0; t < 18; t++) {
        const along = L * Math.pow(f, 0.9) * lerp(0.7, 1.1, random())
        const side = (random() - 0.5) * 2 * L * lerp(0.15, 0.45, f)
        const p = add(scale(G, along), scale(S, side))
        p[1] = ry * lerp(0.35, 0.6, random())
        let near = 1e9
        for (const o of nodes) near = Math.min(near, len(sub(o.c, p)) / (meanR(o) + r))
        const sc = -Math.abs(near - want) + 0.1 * random()
        if (!best || sc > best.sc) best = { p, sc, near }
      }
      if (best.near < 0.85) continue
      nodes.push(chamber(best.p, [r * lerp(1, 1.4, random()), ry, r * lerp(0.8, 1, random())], random() * Math.PI, (random() - 0.5) * 0.4, { age: f }))
    }
    // Joined to the tissue it grew from: its nearest elder; now and then a second, so the network closes.
    const me = nodes.length - 1
    const order = nodes
      .slice(0, me)
      .map((o, i) => ({ i, d: len(sub(o.c, nodes[me].c)) - meanR(o) - meanR(nodes[me]) }))
      .sort((a, b) => a.d - b.d)
    links.push([order[0].i, me])
    if (order[1] && random() < Gr.loops && order[1].d < order[0].d + 0.9) links.push([order[1].i, me])
  }
  const n = nodes.length

  // Webs: broad, lying across the span (turned a little about it), drawn in at the middle and sagging.
  const webs = links.map(([i, j]) => {
    const A = nodes[i]
    const B = nodes[j]
    const d = norm(sub(B.c, A.c))
    const a = add(A.c, scale(d, reach(A, d) * 0.55))
    const b = sub(B.c, scale(d, reach(B, d) * 0.55))
    const ab = sub(b, a)
    const Lw = Math.max(len(ab), 0.05)
    const nn = scale(ab, 1 / Lw)
    let w = cross([0, 1, 0], nn)
    w = len(w) < 1e-3 ? [1, 0, 0] : norm(w)
    // Long webs arch up off the ground, leaving open space beneath, and stand steeper (a vault, a sail); the
    // rest lie lower and sag.
    const arches = Lw > W.archFrom && random() < W.arches
    const turn = (random() < 0.5 ? -1 : 1) * (arches ? lerp(0.45, 1.1, random()) : random() * 0.5)
    const m0 = norm(cross(nn, w))
    w = norm(add(scale(w, Math.cos(turn)), scale(m0, Math.sin(turn))))
    let m = norm(cross(nn, w))
    if (m[1] < 0) m = scale(m, -1)
    // Younger webs broader: the extended growth is carried by them.
    const age = Math.max(A.age, B.age)
    const half = Math.min(meanR(A), meanR(B)) * pick(W.width) * (1 + 0.45 * age)
    return { a, n: nn, w, m, L: Lw, half, age, sag: arches ? lerp(0.28, 0.45, random()) * Lw : -lerp(0.04, 0.1, random()) * Lw, mid: scale(add(a, b), 0.5) }
  })
  const webAt = (wb, x, y, z) => {
    const q = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const along = q[0] * wb.n[0] + q[1] * wb.n[1] + q[2] * wb.n[2]
    const s = clamp(along / wb.L, 0, 1)
    const bend = Math.sin(Math.PI * s)
    const v = q[0] * wb.w[0] + q[1] * wb.w[1] + q[2] * wb.w[2]
    const h = q[0] * wb.m[0] + q[1] * wb.m[1] + q[2] * wb.m[2] - wb.sag * bend
    const half = wb.half * (1 - W.waist * bend)
    const thick = W.thick * (1 - 0.3 * bend)
    // Across it an ellipse, broad and thin, rounded at its edges.
    const k0 = Math.sqrt((v / half) ** 2 + (h / thick) ** 2)
    const k1 = Math.sqrt((v / (half * half)) ** 2 + (h / (thick * thick)) ** 2)
    const d = k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -thick
    return { d: Math.max(d, -along, along - wb.L), bend }
  }
  for (const wb of webs) wb.bound = wb.half + Math.abs(wb.sag) + W.thick + 0.05
  const offWeb = (wb, x, y, z) => {
    const q = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const r = sub(q, scale(wb.n, clamp(dot(q, wb.n), 0, wb.L)))
    return len(r) - wb.bound
  }

  // Chambers: two of the oldest, largest bodies swollen shut, a thin wall between them and the rest.
  // (Among the old, not the largest: the largest closed read as eggs. Drawn out unevenly as they swell.)
  const old = nodes.map((nd, i) => ({ i, nd })).filter(({ nd, i }) => i > 0 && nd.age < Gr.under + 0.05).sort((a, b) => meanR(a.nd) - meanR(b.nd))
  const chambers = old.slice(Math.floor(old.length * 0.3), Math.floor(old.length * 0.3) + genome.chambers).map(({ i }) => i)
  for (const i of chambers) {
    const nd = nodes[i]
    nd.chamber = true
    nd.r = [nd.r[0] * 1.2, nd.r[1] * 0.75, nd.r[2] * 0.8]
    nd.R = Math.max(...nd.r)
  }

  // Openings: by age and stretch. Bodies: few and small in the old core, more and larger out at the young
  // front, facing up and away from their webs. Long webs: elongated along their stretch.
  const openings = []
  nodes.forEach((nd, i) => {
    if (nd.chamber) return
    const count = Math.round(lerp(O.count[0], O.count[1], Math.pow(nd.age, 0.8)) * lerp(0.7, 1.15, random()))
    const away = links.filter(([a, b]) => a === i || b === i).map(([a, b]) => norm(sub(nodes[a === i ? b : a].c, nd.c)))
    for (let k = 0; k < count; k++) {
      let best = null
      for (let t = 0; t < 10; t++) {
        const th = Math.acos(lerp(0.05, 1, random()))
        const ph = random() * TAU
        const dir = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
        const sc = -Math.max(0, ...away.map((v) => dot(v, dir))) - Math.max(0, ...openings.filter((o) => o.of === i).map((o) => dot(o.dir, dir)))
        if (!best || sc > best.sc) best = { dir, sc }
      }
      // Each body's first opening large (an open hood, as 28B's cells are), the rest smaller, larger the younger.
      const size = k === 0 ? lerp(0.4, 0.58, random()) : lerp(O.size[0], O.size[1], random()) * lerp(0.7, 1.1, nd.age)
      const op = opening(nd, best.dir, nd.R * size, random)
      openings.push({ ...op, of: i, dir: best.dir })
    }
  })
  for (const wb of webs) {
    if (wb.L < 0.5 || random() > O.webs * (0.4 + wb.age)) continue
    const s = lerp(0.3, 0.7, random())
    const bend = Math.sin(Math.PI * s)
    const c = add(add(wb.a, scale(wb.n, wb.L * s)), scale(wb.m, wb.sag * bend))
    openings.push({ c, n: wb.m, u: wb.n, v: wb.w, a: wb.L * lerp(0.12, 0.22, random()), b: wb.half * (1 - W.waist * bend) * lerp(0.35, 0.6, random()), depth: 0.14 })
  }
  const holes = openingsField(openings)

  // The field: bodies and webs one solid, shelled at once (thinner where a web is stretched); chambers walled
  // off from the rest; openings rolled; cut just under the ground.
  const tS = genome.shell
  const reachAll = nodes.map((nd) => nd.R * 1.04)
  const solid = (x, y, z) => {
    let U = 1e9
    let nd = 1e9
    let c1 = 0
    for (let i = 0; i < n; i++) {
      const o = nodes[i]
      if (Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - reachAll[i] > 0.4) continue
      const d = ellipsoid(o, x, y, z)
      U = smin(U, d, Gr.fuse)
      if (d < nd) {
        nd = d
        c1 = i
      }
    }
    let web = 0
    for (const wb of webs) {
      if (offWeb(wb, x, y, z) > 0.3) continue
      const { d, bend } = webAt(wb, x, y, z)
      if (d < U) web = bend
      U = smin(U, d, W.blend)
    }
    return { U, nd, c1, web }
  }
  const tW = genome.wall
  const parts = (x, y, z) => {
    const { U, nd, c1, web } = solid(x, y, z)
    const t = tS * (1 - 0.25 * web)
    const skin = Math.abs(U) - t
    // A chamber's wall: where it and the rest of the tissue meet, inside.
    let wall = 1e9
    for (const i of chambers) {
      const e = ellipsoid(nodes[i], x, y, z)
      if (e > 0.15) continue
      let rest = 1e9
      for (let j = 0; j < n; j++) if (j !== i) rest = Math.min(rest, ellipsoid(nodes[j], x, y, z))
      wall = Math.min(wall, Math.max(0.5 * Math.abs(e - rest) - tW, U + t))
    }
    return { skin, wall, web, c1, nd }
  }
  const field = (x, y, z) => {
    let near = 1e9
    for (let i = 0; i < n; i++) near = Math.min(near, Math.hypot(x - nodes[i].c[0], y - nodes[i].c[1], z - nodes[i].c[2]) - reachAll[i])
    for (const wb of webs) near = Math.min(near, offWeb(wb, x, y, z))
    if (near > 0.12) return near
    const { skin, wall } = parts(x, y, z)
    let m = smin(skin, wall, 0.02)
    const o = holes(x, y, z)
    if (o < 1e8) m = smax(m, -o, 0.035)
    return Math.max(m, -(y + 0.04))
  }
  return {
    field,
    bounds: boundsOf([...nodes, ...webs.map((wb) => ({ c: wb.mid, R: wb.L * 0.5 + wb.bound }))]),
    partOf: (x, y, z) => {
      const { skin, wall, web, c1 } = parts(x, y, z)
      const part = Math.abs(wall) < Math.abs(skin) ? 'wall' : web > 0 ? 'web' : 'skin'
      return { part, old: 1 - nodes[c1].age }
    },
    openings,
    top: Math.max(...nodes.map((nd) => nd.c[1] + nd.r[1])),
    grown: { bodies: n, webs: webs.length, chambers: chambers.length, openings: openings.length },
  }
}

/* --- 04C′ (Study 28H): spatial hierarchy -------------------------------------------- */

/**
 * 04C refined toward a hierarchy of three parts, fewer and larger:
 *   - the old core: a founder and a few bodies formed under it, lifting it (dense, accumulated, higher),
 *     mostly closed
 *   - the dominant spans: one or two broad membranes from the core out to the furthest young growth,
 *     arching high (their crest nearer the core, so they rise steeply from it and run long down to the
 *     young), leaning and twisting along their length so their surface reads from several sides, open space
 *     beneath; smooth, at most one large window
 *   - transitional growth: young bodies at the ground further out, fewer and wider apart, joined by short,
 *     broad, low webs without openings
 * Bodies and webs are one solid shelled once, as 04C's. Openings: a few large ones in the young bodies,
 * small ones in the core, none in an ordinary web.
 */
function spanBody(genome, random, pick) {
  // (Study 28I's light polish of the spans, or none: 28H's 04C′ as it was.)
  const P = genome.polish ?? null
  const Gr = genome.growth
  const W = genome.web
  const O = genome.openings
  const Sp = genome.spans
  const heading = random() * TAU
  const G = [Math.cos(heading), 0, Math.sin(heading)]
  const S = [-G[2], 0, G[0]]
  const nodes = []
  const links = []
  const join = (me, from = 0) => {
    const order = nodes
      .slice(from, me)
      .map((o, i) => ({ i: i + from, d: len(sub(o.c, nodes[me].c)) - meanR(o) - meanR(nodes[me]) }))
      .sort((a, b) => a.d - b.d)
    if (order.length) links.push([order[0].i, me])
  }
  // The old core: a founder, and a few formed under it that lift it.
  const F = pick(Gr.founder)
  const sq0 = pick(Gr.squash)
  nodes.push(chamber([0, F * sq0 * 0.5, 0], [F * 1.15, F * sq0, F * 0.95], random() * Math.PI, (random() - 0.5) * 0.3, { age: 0, core: true }))
  const nCore = Math.round(pick(Gr.core))
  for (let k = 1; k <= nCore; k++) {
    const r = F * lerp(0.62, 0.85, random())
    const ry = r * pick(Gr.squash)
    const a = random() * TAU
    const d = F * 0.7 * Math.sqrt(random())
    const nd = chamber([Math.cos(a) * d, ry * 0.5, Math.sin(a) * d], [r * lerp(1, 1.25, random()), ry, r * lerp(0.85, 1, random())], random() * Math.PI, (random() - 0.5) * 0.4, { age: (0.3 * k) / (nCore + 1), core: true })
    nodes.push(nd)
    riseUnder(nodes, nd, Gr.press, 0.4)
    join(nodes.length - 1)
  }
  const coreCount = nodes.length
  // Younger growth: out along the way it grows, to either side in turn, wider apart the younger, at the ground.
  const L = pick(Gr.reach)
  const nYoung = Math.round(pick(Gr.young))
  let side = random() < 0.5 ? -1 : 1
  for (let k = 0; k < nYoung; k++) {
    const f = (k + 1) / nYoung
    const r = lerp(Gr.size[1], Gr.size[0], f) * lerp(0.85, 1.15, random())
    const ry = r * pick(Gr.squash)
    side = -side
    let best = null
    for (let t = 0; t < 16; t++) {
      const along = L * lerp(0.35, 1, f) * lerp(0.85, 1.1, random())
      const lateral = side * L * lerp(0.1, 0.55, random()) * lerp(0.4, 1, f)
      const p = add(scale(G, along), scale(S, lateral))
      p[1] = ry * lerp(0.35, 0.55, random())
      let near = 1e9
      for (const o of nodes) near = Math.min(near, len(sub(o.c, p)) / (meanR(o) + r))
      const sc = -Math.abs(near - lerp(1.6, 2.6, f)) + 0.1 * random()
      if (!best || sc > best.sc) best = { p, sc, near }
    }
    if (best.near < 1.1) continue
    nodes.push(chamber(best.p, [r * lerp(1, 1.35, random()), ry, r * lerp(0.8, 1, random())], random() * Math.PI, (random() - 0.5) * 0.4, { age: 0.3 + 0.7 * f, side }))
    join(nodes.length - 1)
  }
  const n = nodes.length

  // Ordinary webs: short, broad, low, sagging a little; no openings.
  const webs = []
  const frame = (a, b) => {
    const ab = sub(b, a)
    const Lw = Math.max(len(ab), 0.05)
    const nn = scale(ab, 1 / Lw)
    let w0 = cross([0, 1, 0], nn)
    w0 = len(w0) < 1e-3 ? [1, 0, 0] : norm(w0)
    let m0 = norm(cross(nn, w0))
    if (m0[1] < 0) m0 = scale(m0, -1)
    return { a, L: Lw, n: nn, w0, m0 }
  }
  for (const [i, j] of links) {
    const A = nodes[i]
    const B = nodes[j]
    const d = norm(sub(B.c, A.c))
    const f = frame(add(A.c, scale(d, reach(A, d) * 0.55)), sub(B.c, scale(d, reach(B, d) * 0.55)))
    const half = Math.min(meanR(A), meanR(B)) * pick(W.width)
    webs.push({ ...f, half, waist: W.waist, turn: (random() - 0.5) * 0.5, twist: 0, lift: 0, p: 1, sag: -lerp(0.03, 0.08, random()) * f.L, kind: 'web', ij: [i, j] })
  }
  // The spans: from the core's highest body to the furthest young body, and (if there are two) to the furthest
  // on the other side.
  // (The second, if any, from another core body, lower and narrower: never a pair standing together.)
  const byHeight = nodes.slice(0, coreCount).sort((a, b) => b.c[1] + b.r[1] - (a.c[1] + a.r[1]))
  const young = nodes.slice(coreCount).sort((a, b) => len(sub(b.c, byHeight[0].c)) - len(sub(a.c, byHeight[0].c)))
  const ends = []
  if (young[0]) ends.push({ from: byHeight[0], end: young[0], k: 1 })
  const other = young.find((y) => y !== young[0] && y.side !== young[0].side)
  if (other && random() < Sp.second) ends.push({ from: byHeight[1] ?? byHeight[0], end: other, k: lerp(0.65, 0.8, random()) })
  const spans = ends.map(({ from: top, end, k: rank }) => {
    const d = norm(sub(end.c, top.c))
    const f = frame(add(top.c, scale(d, reach(top, d) * 0.5)), sub(end.c, scale(d, reach(end, d) * 0.5)))
    // Its crest nearer the core; its height above the line between its ends, so it stands well clear of the ground.
    const crest = lerp(Sp.crest[0], Sp.crest[1], random())
    const lineY = f.a[1] + (f.L * f.n[1]) * crest
    const lift = Math.max(0.3, pick(Sp.height) * rank - lineY)
    return {
      ...f,
      // Fanning wider toward the young end, its edges in broad lobes, its section cupped a little.
      lobes: lerp(1.2, 2.2, random()),
      lobePhase: random() * TAU,
      cup: (random() < 0.5 ? -1 : 1) * lerp(0.12, 0.26, random()),
      half: pick(Sp.width) * (rank < 1 ? 0.8 : 1),
      waist: Sp.waist,
      turn: (random() < 0.5 ? -1 : 1) * lerp(Sp.lean[0], Sp.lean[1], random()),
      twist: (random() < 0.5 ? -1 : 1) * lerp(Sp.twist[0], Sp.twist[1], random()),
      lift,
      p: Math.log(0.5) / Math.log(crest),
      sag: 0,
      kind: 'span',
      ij: [nodes.indexOf(top), nodes.indexOf(end)],
    }
  })
  webs.push(...spans)
  // A span along its true centre line: sampled, each sample with its own section (across it and through it,
  // perpendicular to the curve, leaning and twisting), so it is as thick where it climbs as where it runs.
  const K = 48
  for (const sp of spans) {
    sp.P = []
    sp.T = []
    sp.Wd = []
    sp.Mn = []
    sp.H = []
    for (let k = 0; k <= K; k++) {
      const s = k / K
      const bend = Math.sin(Math.PI * Math.pow(s, sp.p))
      sp.P.push(add(add(sp.a, scale(sp.n, sp.L * s)), [0, sp.lift * bend, 0]))
      // (28I's polish: its edges lobed less evenly, a second, quicker undulation over the first.)
      const lobe = P ? P.lobe * Math.sin(TAU * sp.lobes * s + sp.lobePhase) + P.lobe2 * Math.sin(TAU * 2.3 * sp.lobes * s + 1.7 * sp.lobePhase) : 0.12 * Math.sin(TAU * sp.lobes * s + sp.lobePhase)
      sp.H.push(sp.half * (0.75 + 0.55 * Math.pow(s, 1.3)) * (1 - sp.waist * bend) * (1 + lobe))
    }
    for (let k = 0; k <= K; k++) {
      const T = norm(sub(sp.P[Math.min(K, k + 1)], sp.P[Math.max(0, k - 1)]))
      let wh = cross([0, 1, 0], T)
      wh = len(wh) < 1e-3 ? sp.w0 : norm(wh)
      const mh = cross(T, wh)
      const th = sp.turn + sp.twist * (k / K - 0.5)
      const w = add(scale(wh, Math.cos(th)), scale(mh, Math.sin(th)))
      sp.T.push(T)
      sp.Wd.push(w)
      sp.Mn.push(cross(T, w))
    }
    sp.reachMax = Math.max(...sp.H) * (1 + Math.abs(sp.cup)) + W.thick + 0.05
    sp.bound = sp.reachMax + sp.lift
  }
  const spanAt = (sp, x, y, z) => {
    // The nearest sample, then the nearer of its two segments.
    let kb = 0
    let db = 1e18
    for (let k = 0; k <= K; k++) {
      const P = sp.P[k]
      const d2 = (x - P[0]) ** 2 + (y - P[1]) ** 2 + (z - P[2]) ** 2
      if (d2 < db) {
        db = d2
        kb = k
      }
    }
    let best = null
    for (const j of [kb - 1, kb]) {
      if (j < 0 || j >= K) continue
      const A = sp.P[j]
      const B = sp.P[j + 1]
      const AB = sub(B, A)
      const t = clamp(dot(sub([x, y, z], A), AB) / Math.max(dot(AB, AB), 1e-9), 0, 1)
      const C = add(A, scale(AB, t))
      const d2 = (x - C[0]) ** 2 + (y - C[1]) ** 2 + (z - C[2]) ** 2
      if (!best || d2 < best.d2) best = { j, t, C, d2 }
    }
    if (!best) best = { j: 0, t: 0, C: sp.P[0], d2: db }
    const { j, t, C } = best
    const lerp3 = (a, b) => norm(add(scale(a, 1 - t), scale(b, t)))
    const w = lerp3(sp.Wd[j], sp.Wd[j + 1])
    const m = lerp3(sp.Mn[j], sp.Mn[j + 1])
    const T = lerp3(sp.T[j], sp.T[j + 1])
    const q = [x - C[0], y - C[1], z - C[2]]
    const v = dot(q, w)
    const h = dot(q, m)
    const s = (j + t) / K
    const half = lerp(sp.H[j], sp.H[j + 1], t)
    // (28I's polish: thicker where it holds to the core and the young growth, thinner where it is stretched.)
    const thick = W.thick * (P ? 1 + P.thick * (0.5 - Math.sin(Math.PI * Math.pow(s, sp.p))) : 1 - 0.2 * Math.sin(Math.PI * Math.pow(s, sp.p)))
    // Across it a band of even thickness, cupped a little, its edges rounded (an ellipse thinned its edges below
    // the mesh).
    const u = clamp(v / half, -1, 1)
    let d = Math.hypot(Math.max(Math.abs(v) - (half - thick), 0), h - sp.cup * half * u * u) - thick
    // Its ends: cut square across its centre line (they lie inside the bodies it joins).
    if (j === 0 && t === 0) d = Math.max(d, -dot(q, T))
    if (j === K - 1 && t === 1) d = Math.max(d, dot(q, T))
    return { d, s, u, th: thick }
  }

  const webAt = (wb, x, y, z) => {
    const q0 = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const along = dot(q0, wb.n)
    const s = clamp(along / wb.L, 0, 1)
    // (Its rise and its narrowing, at their most where its crest is: nearer one end for a span.)
    const bend = Math.sin(Math.PI * Math.pow(s, wb.p))
    const q = [q0[0], q0[1] - wb.lift * bend, q0[2]]
    const th = wb.turn + wb.twist * (s - 0.5)
    const c = Math.cos(th)
    const sn = Math.sin(th)
    const w = [wb.w0[0] * c + wb.m0[0] * sn, wb.w0[1] * c + wb.m0[1] * sn, wb.w0[2] * c + wb.m0[2] * sn]
    const m = [wb.m0[0] * c - wb.w0[0] * sn, wb.m0[1] * c - wb.w0[1] * sn, wb.m0[2] * c - wb.w0[2] * sn]
    const v = dot(q, w)
    const h = dot(q, m) - wb.sag * bend
    const half = wb.half * (1 - wb.waist * bend)
    const thick = W.thick * (1 - 0.2 * bend)
    const dd = Math.hypot(Math.max(Math.abs(v) - (half - thick), 0), h) - thick
    return { d: Math.max(dd, -along, along - wb.L), bend, s, u: clamp(v / half, -1, 1), th: thick }
  }
  for (const wb of webs) if (wb.kind !== 'span') wb.bound = wb.half + Math.abs(wb.sag) + wb.lift + W.thick + 0.05
  const offWeb = (wb, x, y, z) => {
    if (wb.kind === 'span') {
      let d2 = 1e18
      for (let k = 0; k <= K; k += 4) d2 = Math.min(d2, (x - wb.P[k][0]) ** 2 + (y - wb.P[k][1]) ** 2 + (z - wb.P[k][2]) ** 2)
      // (Every fourth sample: no further than half that spacing from the curve.)
      return Math.sqrt(d2) - wb.reachMax - (wb.L + wb.lift) / (K / 4) * 0.6
    }
    const q = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const r = sub(q, scale(wb.n, clamp(dot(q, wb.n), 0, wb.L)))
    return len(r) - wb.bound
  }

  // One chamber: an old core body swollen shut, walled from the rest.
  const coreBodies = nodes.slice(1, coreCount).sort((a, b) => meanR(a) - meanR(b))
  const chamberNode = coreBodies[Math.floor(coreBodies.length / 2)] ?? null
  if (chamberNode) chamberNode.chamber = true

  // Openings: young bodies one or two, generous; core bodies at most one, small; a span at most one large window.
  const openings = []
  nodes.forEach((nd, i) => {
    if (nd.chamber) return
    const count = nd.core ? (random() < O.core ? 1 : 0) : Math.round(pick(O.young))
    const away = links.filter(([a, b]) => a === i || b === i).map(([a, b]) => norm(sub(nodes[a === i ? b : a].c, nd.c)))
    for (let k = 0; k < count; k++) {
      let best = null
      for (let t = 0; t < 10; t++) {
        const th = Math.acos(lerp(0.15, 1, random()))
        const ph = random() * TAU
        const dir = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
        const sc = -Math.max(0, ...away.map((v) => dot(v, dir))) - Math.max(0, ...openings.filter((o) => o.of === i).map((o) => dot(o.dir, dir)))
        if (!best || sc > best.sc) best = { dir, sc }
      }
      const size = nd.core ? lerp(O.coreSize[0], O.coreSize[1], random()) : lerp(O.size[0], O.size[1], random())
      openings.push({ ...opening(nd, best.dir, nd.R * size, random), of: i, dir: best.dir })
    }
  })
  for (const sp of spans) {
    if (random() > O.span) continue
    const s = lerp(0.6, 0.78, random())
    const bend = Math.sin(Math.PI * Math.pow(s, sp.p))
    const th = sp.turn + sp.twist * (s - 0.5)
    const w = norm(add(scale(sp.w0, Math.cos(th)), scale(sp.m0, Math.sin(th))))
    const m = norm(cross(sp.n, w))
    const c = add(add(sp.a, scale(sp.n, sp.L * s)), [0, sp.lift * bend, 0])
    openings.push({ c, n: m, u: sp.n, v: w, a: sp.L * lerp(0.1, 0.15, random()), b: sp.half * (1 - sp.waist * bend) * lerp(0.4, 0.55, random()), depth: 0.16 })
  }
  const holes = openingsField(openings)

  const tS = genome.shell
  const reachAll = nodes.map((nd) => nd.R * 1.04)
  const solid = (x, y, z) => {
    let U = 1e9
    let nd = 1e9
    let c1 = 0
    for (let i = 0; i < n; i++) {
      const o = nodes[i]
      if (Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - reachAll[i] > 0.45) continue
      const d = ellipsoid(o, x, y, z)
      // The core's bodies fused broadly into one continuous mass; the young ones more crisply.
      U = smin(U, d, o.core ? Gr.coreFuse : Gr.fuse)
      if (d < nd) {
        nd = d
        c1 = i
      }
    }
    let web = 0
    // (The nearest web or span, and its half thickness there: Study 28J's local shell.)
    let dw = 1e9
    let bt = 1
    for (const wb of webs) {
      if (offWeb(wb, x, y, z) > 0.35) continue
      const { d, th } = wb.kind === 'span' ? spanAt(wb, x, y, z) : webAt(wb, x, y, z)
      if (d < dw) {
        dw = d
        bt = th
      }
      if (d < U) web = wb.kind === 'span' ? 1 : 0.5
      U = smin(U, d, wb.kind === 'span' ? (P?.blend ?? Sp.blend) : W.blend)
    }
    return { U, c1, web, dw, bt, nd }
  }
  const tW = genome.wall
  // Study 28J: a thicker shell on the webs and spans and where they join the bodies (`shellLocal`). At 28H's
  // thickness (5 cm) on the Habitat's 4.2 cm mesh, a wall was about a cell thick: its surface's normals, taken
  // across half a cell, reached over the wall's middle and turned the wrong way, and its tightest crests showed
  // as small bright triangles. And a band too thin to keep a hollow between its walls once they are thicker is
  // closed (solid, two faces), rather than holding a hollow narrower than a cell.
  const SL = genome.shellLocal ?? null
  const parts = (x, y, z) => {
    const { U, c1, web, dw, bt, nd } = solid(x, y, z)
    let t = tS
    let skin = Math.abs(U) - tS
    if (SL) {
      const near = 1 - smoothstep(0, SL.reach, dw)
      t = tS + (SL.t - tS) * near
      // (Closed only within the band itself, where it is nearer than any body: a body keeps its hollow.)
      const inBand = SL.bandOnly ? 1 - smoothstep(-0.03, 0.03, dw - nd) : 1
      const fill = near * inBand * (1 - smoothstep(t + 0.4 * SL.gap, t + SL.gap, bt))
      skin = U >= 0 ? U - t : (-U - t) * (1 - fill) + (U - t) * fill
    }
    let wall = 1e9
    if (chamberNode) {
      const e = ellipsoid(chamberNode, x, y, z)
      if (e < 0.15) {
        let rest = 1e9
        for (const o of nodes) if (o !== chamberNode) rest = Math.min(rest, ellipsoid(o, x, y, z))
        wall = Math.max(0.5 * Math.abs(e - rest) - tW, U + t)
      }
    }
    return { U, skin, wall, web, c1 }
  }
  const field = (x, y, z) => {
    let near = 1e9
    for (let i = 0; i < n; i++) near = Math.min(near, Math.hypot(x - nodes[i].c[0], y - nodes[i].c[1], z - nodes[i].c[2]) - reachAll[i])
    for (const wb of webs) near = Math.min(near, offWeb(wb, x, y, z))
    if (near > 0.12) return near
    const { skin, wall } = parts(x, y, z)
    let m = smin(skin, wall, 0.02)
    const o = holes(x, y, z)
    if (o < 1e8) m = smax(m, -o, 0.04)
    return Math.max(m, -(y + 0.04))
  }
  const crestOf = (sp) => sp.a[1] + sp.L * sp.n[1] * Math.pow(0.5, 1 / sp.p) + sp.lift
  const root = nodes.indexOf(byHeight[0])
  const network = genome.film?.transmit ? tissuePaths(nodes, webs, root, coreCount, K, spanAt, webAt) : null
  return {
    field,
    bounds: boundsOf([...nodes, ...webs.map((wb) => ({ c: add(wb.a, scale(wb.n, wb.L * 0.5)), R: wb.L * 0.5 + wb.bound }))]),
    partOf: (x, y, z) => {
      const { skin, wall, web, c1 } = parts(x, y, z)
      const part = Math.abs(wall) < Math.abs(skin) ? 'wall' : web > 0 ? 'web' : 'skin'
      return { part, old: 1 - nodes[c1].age }
    },
    // The shell's inner face: the side toward its hollow.
    faceOf: (x, y, z) => solid(x, y, z).U < 0,
    // Where a signal shows most: an opening's rim, a span, a web; least on the core's own body.
    rimOf: (x, y, z, rim) => {
      const { web } = solid(x, y, z)
      return Math.max(1 - smoothstep(0.02, 0.2, rim), web === 1 ? 0.75 : web > 0 ? 0.5 : 0.12)
    },
    // For a signal's origin: the core's highest body, and the young bodies (local, before centring).
    core: byHeight[0].c,
    tips: nodes.slice(coreCount).map((nd) => nd.c),
    // Study 28J: the tissue's paths, from each young body to the core (tissuePaths).
    network,
    openings,
    top: Math.max(...nodes.map((nd) => nd.c[1] + nd.r[1]), ...spans.map(crestOf)),
    grown: { bodies: n, core: coreCount, webs: webs.length - spans.length, spans: spans.length, crest: +Math.max(0, ...spans.map(crestOf)).toFixed(2), openings: openings.length },
  }
}

/**
 * Study 28J: the paths through 04C′'s tissue, for a signal carried along it rather than across space. A small
 * graph of what was grown: each body's centre, and each web's or span's two ends where it joins its bodies;
 * joined body to end (through the body) and end to end (along the web, or along the span's own centre line).
 * From the core (`root`, its highest body) the distance through the tissue to every point of the graph
 * (Dijkstra), and for each young body (a port, where matter arriving enters) its path to the core.
 * A span conducts faster than the rest (SPAN_COST): stretched tissue carries a signal quickly, and its high arch,
 * measured as it stands, was always the long way round (no path used it at seed 7). So its distances are
 * conduction distances, not metres.
 *
 * `pathOf(x, y, z)`, for a point of the membrane: the part it lies on (the nearest body, web or span), and from
 * it [how far through the tissue from the core, which ports' paths pass here (a bit each), where across its
 * part it lies (rows: across a web or span; round a body, eight meridians, as a comb jelly's), how near a
 * junction (where two parts meet), how much of the core it is, its kind (1 web, 2 span; a body 0 .. 0.9, how far
 * from its poles: its meridians meet there, and give way)].
 */
const SPAN_COST = 0.5
function tissuePaths(nodes, webs, root, coreCount, K, spanAt, webAt) {
  const n = nodes.length
  const V = n + 2 * webs.length
  const pos = nodes.map((o) => o.c)
  const adj = Array.from({ length: V }, () => [])
  const link = (a, b, w) => {
    adj[a].push([b, w])
    adj[b].push([a, w])
  }
  const arcs = webs.map((wb, e) => {
    const A = wb.kind === 'span' ? wb.P[0] : wb.a
    const B = wb.kind === 'span' ? wb.P[K] : add(wb.a, scale(wb.n, wb.L))
    pos[n + 2 * e] = A
    pos[n + 2 * e + 1] = B
    // Along a span, its arc (cumulative, sample by sample); a web, straight.
    let S = null
    let total = wb.L
    if (wb.kind === 'span') {
      S = [0]
      for (let k = 1; k <= K; k++) S.push(S[k - 1] + SPAN_COST * len(sub(wb.P[k], wb.P[k - 1])))
      total = S[K]
    }
    link(wb.ij[0], n + 2 * e, len(sub(A, nodes[wb.ij[0]].c)))
    link(wb.ij[1], n + 2 * e + 1, len(sub(B, nodes[wb.ij[1]].c)))
    link(n + 2 * e, n + 2 * e + 1, total)
    return { S, total }
  })
  const D = new Array(V).fill(Infinity)
  const parent = new Array(V).fill(-1)
  const done = new Array(V).fill(false)
  D[root] = 0
  for (let it = 0; it < V; it++) {
    let u = -1
    for (let k = 0; k < V; k++) if (!done[k] && (u < 0 || D[k] < D[u])) u = k
    if (u < 0 || D[u] === Infinity) break
    done[u] = true
    for (const [w, c] of adj[u]) {
      if (D[u] + c < D[w]) {
        D[w] = D[u] + c
        parent[w] = u
      }
    }
  }
  // The ports: the young bodies, a bit each; the graph's points on each one's path to the core.
  const ports = []
  const onPath = new Array(V).fill(0)
  for (let i = coreCount; i < n && ports.length < 8; i++) {
    if (D[i] === Infinity) continue
    const bit = ports.length
    ports.push({ c: nodes[i].c, dist: D[i], bit })
    for (let u = i; u >= 0; u = parent[u]) onPath[u] |= 1 << bit
  }
  const bodyAttach = nodes.map(() => [])
  webs.forEach((wb, e) => {
    bodyAttach[wb.ij[0]].push(n + 2 * e)
    bodyAttach[wb.ij[1]].push(n + 2 * e + 1)
  })
  const pathOf = (x, y, z) => {
    const p = [x, y, z]
    let d1 = 1e9
    let d2 = 1e9
    let best = null
    const consider = (d, what) => {
      if (d < d1) {
        d2 = d1
        d1 = d
        best = what
      } else if (d < d2) d2 = d
    }
    for (let i = 0; i < n; i++) {
      const o = nodes[i]
      if (Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.R * 1.04 > 0.6) continue
      consider(ellipsoid(o, x, y, z), { kind: 0, i })
    }
    webs.forEach((wb, e) => {
      const r = wb.kind === 'span' ? spanAt(wb, x, y, z) : webAt(wb, x, y, z)
      consider(r.d, { kind: wb.kind === 'span' ? 2 : 1, e, s: r.s, u: r.u })
    })
    if (!best) return [0, 0, 0, 0, 0, 0]
    const junction = 1 - smoothstep(0, 0.12, d2 - d1)
    if (best.kind === 0) {
      const o = nodes[best.i]
      let dist = D[best.i] + len(sub(p, o.c))
      for (const a of bodyAttach[best.i]) dist = Math.min(dist, D[a] + len(sub(p, pos[a])))
      const row = (Math.atan2(z - o.c[2], x - o.c[0]) / TAU) * 8
      const core = best.i === root ? 1 : o.core ? 0.75 : 0
      const equator = Math.hypot(x - o.c[0], z - o.c[2]) / Math.max(len(sub(p, o.c)), 1e-6)
      return [dist, onPath[best.i], row, junction, core, 0.9 * equator]
    }
    const wb = webs[best.e]
    const arc = arcs[best.e]
    const along = arc.S ? lerp(arc.S[Math.min(K, Math.floor(best.s * K))], arc.S[Math.min(K, Math.ceil(best.s * K))], best.s * K - Math.floor(best.s * K)) : best.s * arc.total
    const a0 = n + 2 * best.e
    const dist = Math.min(D[a0] + along, D[a0 + 1] + arc.total - along)
    const routes = onPath[a0] & onPath[a0 + 1]
    // A part between two core bodies is core tissue; a span's foot, a little.
    const coreEnds = (nodes[wb.ij[0]].core ? 1 : 0) + (nodes[wb.ij[1]].core ? 1 : 0)
    const core = coreEnds === 2 ? 0.6 : nodes[wb.ij[0]].core ? 0.5 * (1 - smoothstep(0, 0.2, best.s)) : 0
    return [dist, routes, best.u * (best.kind === 2 ? 2.5 : 1.5), junction, core, best.kind]
  }
  return { pathOf, ports, root: nodes[root].c, reach: Math.max(...ports.map((q) => q.dist), 0.5) }
}

/* --- the colony -------------------------------------------------------------------- */

/** Grow one of Study 28G's four (and 28H's 04C′): 04C and 04C′ here; 04 as 28B grows it; 04A and 04B as 28F does. */
export function growMorphologyMembrane(genome, seed, origin = [0, 0, 0], { cell = 0.028 } = {}) {
  if (genome.key === 'porous') return growMorphologyExpressive(genome, seed, origin)
  if (genome.key !== 'membrane' && genome.key !== 'span' && genome.key !== 'signal' && genome.key !== 'transmit') return growMorphologyCellular(genome, seed, origin)
  const refined = genome.key === 'span' || genome.key === 'signal' || genome.key === 'transmit'
  const random = mulberry32(((seed * 2654435761) ^ (refined ? 0x28c05 : 0x28c04)) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const body = refined ? spanBody(genome, random, pick) : membraneBody(genome, random, pick)
  const mesh = surfaceNets(body.field, body.bounds, refined ? (genome.cell ?? cell) : cell, { project: 2 })
  const [x0, , z0, x1, , z1] = body.bounds
  // (04C′: its inner face fainter, its rims lit less: fewer bright lines inside it.)
  const signalling = genome.film?.signal || genome.film?.transmit
  const film = refined ? { faceOf: body.faceOf, innerAlpha: genome.innerAlpha, rimEdge: genome.rimEdge, outerAlpha: genome.outerAlpha ?? 1, rimOf: signalling ? body.rimOf : null, pathOf: body.network?.pathOf ?? null } : undefined
  // (Where a signal may start, in the colony's own coordinates: centred as its film is.)
  const at = (c) => [c[0] - (x0 + x1) / 2 + origin[0], c[1], c[2] - (z0 + z1) / 2 + origin[2]]
  const net = body.network
  const signal = signalling
    ? {
        core: at(body.core),
        tips: body.tips.map(at),
        // 28J: the ports (where matter enters), each its distance through the tissue to the core and its bit.
        ...(net ? { ports: net.ports.map((q) => ({ at: at(q.c), dist: +q.dist.toFixed(3), bit: q.bit })), reach: +net.reach.toFixed(3) } : {}),
      }
    : null
  return {
    frills: null,
    membrane: cellFilm(mesh, body.partOf, body.openings, body.top, origin, [(x0 + x1) / 2, (z0 + z1) / 2], film),
    structure: null,
    sheath: null,
    grown: signal ? { ...body.grown, signal } : body.grown,
  }
}
