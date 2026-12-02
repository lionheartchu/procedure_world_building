import { makeSimplex2, mulberry32 } from './noise'
import { buildBridgework, FormWriter } from './traceForms'
import { GENOMES as BASELINE, GROUND, WORLD } from './morphology'
import { root, sheetFilm, tendril } from './morphologyExpressive'
import { clipByField } from './morphologyRefined'
import { constraintDirection, createSheet, pin, refineSheet, restrictSheet, smoothSheet, solveSheet } from './sheetSolver'

/**
 * Study 28C (docs/28c-focused-morphology.md), phase 1: two constructions
 * each for 01 and 02, side by side on the board, to choose between.
 *
 * What made 28B's 01 and 02 read as a flower and a fan was the same rule:
 * one centre. 01 was a sheet turned about a vertical axis and grown evenly
 * round its rim, so it buckled at one wavelength all the way round; 02 was
 * fibres leaving one point, so its spans were petals. Here no form has a
 * centre it is turned about, and no fold or lobe is placed by angle.
 *
 *   1A Gathered — a cupped sheet, open at one side, drawn in toward a few
 *     gather sites, each across its own fold axis and by its own amount
 *     (the Habitat's M3L membrane gathers the same way when noticed: the
 *     length it loses buckles into flutes). The folds are wherever the
 *     gathers are, bundled toward them, deep or shallow, crossing where two
 *     meet.
 *   1B Creased — a wall standing along an open, irregular curve, folded
 *     along curved creases, mountain and valley in turn, unevenly spaced
 *     and converging, each folding further toward its end. A curved crease
 *     forces the panels either side of it to bend, so the wall twists and
 *     cups as a whole: curved folding, prescribed, not buckled.
 *   2A Fronts — one sheet grown out from both sides of a long meandering
 *     seam, each stretch of each side advancing its own distance in its
 *     own direction, arching, its leading edge rolling over where it runs
 *     long, the whole cross-section turning over along the seam.
 *   2B Lamina — a flat sheet whose outline is several growth fronts fused,
 *     laid over low arches along each front, then grown faster at its
 *     margin than in its body so it buckles into a few broad waves, and
 *     settled on the ground.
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
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))

const placeOf = (key) => {
  const g = BASELINE.find((x) => x.key === key)
  return { board: g.board, row: g.row }
}

/** A particle's position, as an array. */
const at = (sheet, i, j) => {
  const n = (j * sheet.nu + i) * 3
  return [sheet.x[n], sheet.x[n + 1], sheet.x[n + 2]]
}
/** A sheet's surface normal at a grid point, from its neighbours. */
const normalAt = (sheet, i, j) => {
  const { nu, nv } = sheet
  return norm(cross(sub(at(sheet, Math.min(nu - 1, i + 1), j), at(sheet, Math.max(0, i - 1), j)), sub(at(sheet, i, Math.min(nv - 1, j + 1)), at(sheet, i, Math.max(0, j - 1)))))
}
/** Push the sheet's particles off its surface by `amount(i, j)` (seeding which way it will fold). */
const perturb = (sheet, amount) => {
  const { nu, nv } = sheet
  const offs = []
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) offs.push(scale(normalAt(sheet, i, j), amount(i, j)))
  for (let n = 0; n < sheet.N; n++) for (let c = 0; c < 3; c++) sheet.x[n * 3 + c] += offs[n][c]
  sheet.start.set(sheet.x)
}

/* --- genomes --------------------------------------------------------------- */

/**
 * The four alternatives, each in one of the board's places (01's two where
 * the small colonies stand, 02's two where the large ones do).
 */
export const GENOMES = [
  {
    key: 'folded',
    number: '1A',
    title: 'Folded · Gathered',
    family: '01',
    construction: 'cupped sheet, gathered',
    cup: { wrap: [200, 290], radius: [0.65, 0.85], aspect: [1.25, 1.6], height: [1.9, 2.9], lean: [8, 35] },
    gathers: { count: [3, 5], strength: [0.38, 0.62], draw: [0.05, 0.16], tilt: 50 },
    tint: '#D2D0F6',
    ...placeOf('folded'),
  },
  {
    key: 'open',
    number: '2A',
    title: 'Unfurled · Fronts',
    family: '02',
    construction: 'two-sided fronts from a seam',
    seam: { length: [4.2, 5.6], turn: [0.5, 0.9] },
    fronts: { base: [0.35, 0.6], lobes: [[2, 3], [2, 3]], reach: [1.6, 3.2], sweep: 0.9, arch: [0.25, 0.4], curl: [0.6, 1.9], turnOver: 0.35 },
    tint: '#CFD6F7',
    ...placeOf('open'),
  },
  {
    key: 'draped',
    number: '2B',
    title: 'Unfurled · Lamina',
    family: '02',
    construction: 'lamina of fused fronts, margin-grown',
    lamina: { centres: [3, 4], step: [1.1, 1.6], reach: [1.3, 2.3], width: [0.55, 1.0], arch: [0.5, 1.1], margin: [0.08, 0.15] },
    tint: '#CFD6F7',
    ...placeOf('draped'),
  },
  {
    key: 'porous',
    number: '1B',
    title: 'Folded · Creased',
    family: '01',
    construction: 'wall folded on curved creases',
    wall: { arc: [150, 230], radius: [0.75, 1.05], aspect: [1.15, 1.5], height: [2.0, 2.8], lean: [5, 22] },
    // A few long creases sweeping across the sheet, each its own way, folding steeply.
    creases: { count: [3, 4], fold: [100, 160] },
    tint: '#D2D0F6',
    ...placeOf('porous'),
  },
]

export const GRAMMAR = [
  { label: 'Family', value: (g) => g.family },
  { label: 'Construction', value: (g) => g.construction },
  {
    label: 'Folds / lobes from',
    value: (g) => (g.gathers ? `${g.gathers.count[0]}–${g.gathers.count[1]} gather sites` : g.creases ? `${g.creases.count[0]}–${g.creases.count[1]} long curved creases` : g.fronts ? 'fronts along a seam' : 'fused fronts, margin growth'),
  },
  { label: 'Centre', value: () => 'none' },
]

/* --- 1A: gathered ------------------------------------------------------------ */

function gathered(genome, random, pick, noise, origin) {
  const C = genome.cup
  const G = genome.gathers
  // Solved on a coarse lattice (gathers fold broadly, not into paper pleats), drawn three times finer.
  const nu = 54
  const nv = 18
  // An open cup on an elongated, uneven base: a long arc of a blob, not a circle.
  const wrap = deg(pick(C.wrap))
  const R = pick(C.radius)
  const aspect = pick(C.aspect)
  const bearing = random() * Math.PI * 2
  const start = random() * Math.PI * 2
  const Hmax = pick(C.height)
  const cb = Math.cos(bearing)
  const sb = Math.sin(bearing)
  const base = (u) => {
    const phi = start + wrap * u
    const r = R * (1 + 0.22 * noise(u * 2.3, 0.4) + 0.08 * noise(u * 6.1, 2.2))
    const lx = Math.cos(phi) * r * aspect
    const lz = Math.sin(phi) * r
    return [lx * cb - lz * sb, 0, lx * sb + lz * cb]
  }
  const centroid = [0, 0, 0]
  for (let k = 0; k < 40; k++) {
    const p = base(k / 39)
    centroid[0] += p[0] / 40
    centroid[2] += p[2] / 40
  }
  const sheet = createSheet(nu, nv, (i, j) => {
    const u = i / (nu - 1)
    const s = j / (nv - 1)
    const b = sub(base(u), centroid)
    const d = 0.004
    const t = norm(sub(base(Math.min(1, u + d)), base(Math.max(0, u - d))))
    const out = norm([t[2], 0, -t[0]])
    // Facing outward from the cup (whichever way round the arc runs).
    const o = out[0] * b[0] + out[2] * b[2] < 0 ? scale(out, -1) : out
    // Taller in one stretch, lower toward its open ends; leaning out more in some places.
    const H = Hmax * (0.35 + 0.65 * (0.5 + 0.5 * noise(u * 1.7, 5.3))) * (0.45 + 0.55 * Math.sin(Math.PI * u) ** 0.5)
    const lean = deg(lerp(C.lean[0], C.lean[1], 0.5 + 0.5 * noise(u * 2.1, 8.8)))
    const flare = lean + deg(35) * s * s
    const p = add(b, add(scale(o, Math.sin(flare) * H * s * (0.6 + 0.4 * s)), [0, Math.cos(lean) * H * s, 0]))
    return [origin[0] + p[0], p[1], origin[2] + p[2]]
  })
  // Gather sites: where on the sheet, how wide, along which axis the folds run, how hard it draws in.
  const count = Math.round(pick(G.count))
  const sites = Array.from({ length: count }, (_, k) => ({
    u: (k + 0.2 + 0.6 * random()) / count,
    s: lerp(0.15, 1.0, random()),
    ru: lerp(0.07, 0.18, random()),
    rs: lerp(0.3, 0.7, random()),
    // The fold axis in the sheet's (along, up) frame: mostly up it, leaning.
    axis: deg(90 + (random() - 0.5) * 2 * G.tilt),
    c: pick(G.strength),
    d: pick(G.draw),
  }))
  // The sheet's own aspect: its length along u against its height.
  const along = (wrap * R * (1 + aspect)) / 2
  const targets = new Float32Array(sheet.a.length)
  for (let k = 0; k < sheet.a.length; k++) {
    const pa = sheet.a[k]
    const pb = sheet.b[k]
    const u = ((pa % nu) + (pb % nu)) / 2 / (nu - 1)
    const s = (Math.floor(pa / nu) + Math.floor(pb / nu)) / 2 / (nv - 1)
    const [du, dv] = constraintDirection(sheet, k)
    const dir = norm([du * (along / nu), dv * (Hmax / nv), 0])
    let t = 1
    let gatheredHere = 0
    for (const g of sites) {
      const w = Math.exp(-(((u - g.u) / g.ru) ** 2) - ((s - g.s) / g.rs) ** 2)
      const cosA = dir[0] * Math.cos(g.axis) + dir[1] * Math.sin(g.axis)
      // Drawn in across its axis (the length lost buckles into folds along
      // it), and a little along it.
      t *= (1 - g.c * w * (1 - cosA * cosA)) * (1 - g.d * w * cosA * cosA)
      gatheredHere = Math.max(gatheredHere, w)
    }
    // Where nothing gathers it, the rim grows a little.
    t *= 1 + 0.14 * smoothstep(0.5, 1, s) * (1 - gatheredHere) * Math.abs(dir[0])
    targets[k] = t
  }
  perturb(sheet, (i, j) => 0.03 * (j / (nv - 1)) ** 1.5 * noise((i / nu) * 7, (j / nv) * 2.1))
  for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) pin(sheet, j * nu + i, at(sheet, i, j))
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) memory[n] = 0.05 * (1 - smoothstep(0.02, 0.15, Math.floor(n / nu) / (nv - 1)))
  solveSheet(sheet, { steps: 260, iterations: 6, gravity: 0.0002, damping: 0.9, bend: 0.6, targets, growEvery: 6, ground: GROUND, friction: 0.9, thickness: 0.07, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 1, ground: GROUND })
  const fine = refineSheet(sheet, 3)

  // A tendril from the rim above the strongest gather; a root from an open end.
  const structure = new FormWriter()
  const g = [...sites].sort((a, b) => b.c - a.c)[0]
  const ti = Math.round(g.u * (nu - 1))
  tendril(structure, at(sheet, ti, nv - 1), add(norm(sub(at(sheet, ti, nv - 1), at(sheet, ti, nv - 5))), [0, 0.5, 0]), { len: 0.8 + 0.4 * random(), curl: 3.2 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.011 })
  const end = at(sheet, 0, 0)
  const away = Math.atan2(end[2] - origin[2], end[0] - origin[0])
  const reaches = [root(random, { a: [end[0], end[2]], dir: away + 0.4, len: 1.1 + 0.4 * random() })]
  return { sheet, film: sheetFilm(fine, origin, { uvScale: [along, Hmax], edgeRows: 7 }), structure, reaches, grown: { gathers: count } }
}

/* --- 1B: creased ------------------------------------------------------------ */

function creased(genome, random, pick, noise, origin) {
  const W = genome.wall
  const K = genome.creases
  // Solved on a coarse lattice, about 10 cm (only long, smooth folds can form), drawn three times finer.
  const nu = 38
  const nv = 22
  const arc = deg(pick(W.arc))
  const R = pick(W.radius)
  const aspect = pick(W.aspect)
  const bearing = random() * Math.PI * 2
  const start = random() * Math.PI * 2
  const Hmax = pick(W.height)
  const cb = Math.cos(bearing)
  const sb = Math.sin(bearing)
  const base = (u) => {
    const phi = start + arc * u
    const r = R * (1 + 0.25 * noise(u * 2.1, 1.4))
    const lx = Math.cos(phi) * r * aspect
    const lz = Math.sin(phi) * r
    return [lx * cb - lz * sb, 0, lx * sb + lz * cb]
  }
  const centroid = [0, 0, 0]
  for (let k = 0; k < 40; k++) {
    const p = base(k / 39)
    centroid[0] += p[0] / 40
    centroid[2] += p[2] / 40
  }
  // Highest in one stretch, falling away to both ends.
  const peakU = lerp(0.3, 0.7, random())
  const sheet = createSheet(nu, nv, (i, j) => {
    const u = i / (nu - 1)
    const s = j / (nv - 1)
    const b = sub(base(u), centroid)
    const t = norm(sub(base(Math.min(1, u + 0.004)), base(Math.max(0, u - 0.004))))
    const out = norm([t[2], 0, -t[0]])
    const o = out[0] * b[0] + out[2] * b[2] < 0 ? scale(out, -1) : out
    const H = Hmax * (0.4 + 0.6 * Math.exp(-(((u - peakU) / 0.38) ** 2))) * (1 + 0.1 * noise(u * 3.3, 7.7))
    const lean = deg(lerp(W.lean[0], W.lean[1], 0.5 + 0.5 * noise(u * 1.9, 3.1)))
    const p = add(b, add(scale(o, Math.sin(lean) * H * s), [0, Math.cos(lean) * H * s, 0]))
    return [origin[0] + p[0], p[1], origin[2] + p[2]]
  })
  // Creases: a few long curves across the sheet, from one edge to another,
  // each at its own angle (some rising across it, some along it near the
  // rim), bowed; mountain and valley in turn, folding steeply.
  const count = Math.round(pick(K.count))
  const edgePoint = (e, t) => (e === 0 ? [t, 0] : e === 1 ? [1, t] : e === 2 ? [t, 1] : [0, t])
  const creases = Array.from({ length: count }, (_, m) => {
    // From the foot or a side to the rim or the other side.
    const e0 = random() < 0.6 ? 0 : random() < 0.5 ? 1 : 3
    let e1 = random() < 0.65 ? 2 : random() < 0.5 ? 1 : 3
    if (e1 === e0) e1 = 2
    const A = edgePoint(e0, lerp(0.1, 0.9, random()))
    const B = edgePoint(e1, lerp(0.1, 0.9, random()))
    const bow = (random() - 0.5) * 0.4
    const pts = Array.from({ length: 41 }, (_, q) => {
      const t = q / 40
      const nx = -(B[1] - A[1])
      const nz = B[0] - A[0]
      return [lerp(A[0], B[0], t) + nx * bow * Math.sin(Math.PI * t), lerp(A[1], B[1], t) + nz * bow * Math.sin(Math.PI * t)]
    })
    return { pts, fold: deg(pick(K.fold)), sign: m % 2 ? 1 : -1 }
  })
  const nearest = (c, i, j) => {
    let best = Infinity
    let tx = 1
    let ty = 0
    for (let q = 0; q + 1 < c.pts.length; q++) {
      const ax = c.pts[q][0] * (nu - 1)
      const ay = c.pts[q][1] * (nv - 1)
      const bx = c.pts[q + 1][0] * (nu - 1)
      const by = c.pts[q + 1][1] * (nv - 1)
      const dx = bx - ax
      const dy = by - ay
      const t = clamp(((i - ax) * dx + (j - ay) * dy) / Math.max(dx * dx + dy * dy, 1e-9), 0, 1)
      const d = Math.hypot(i - ax - dx * t, j - ay - dy * t)
      if (d < best) {
        best = d
        const l = Math.hypot(dx, dy) || 1
        tx = dx / l
        ty = dy / l
      }
    }
    return { d: best, tx, ty }
  }
  const targets = new Float32Array(sheet.a.length).fill(1)
  for (let k = 0; k < sheet.a.length; k++) {
    const kd = sheet.kind[k]
    if (kd !== 3 && kd !== 4) continue
    const pa = sheet.a[k]
    const pb = sheet.b[k]
    const mi = ((pa % nu) + (pb % nu)) / 2
    const mj = (Math.floor(pa / nu) + Math.floor(pb / nu)) / 2
    const [du, dv] = constraintDirection(sheet, k)
    for (const c of creases) {
      const q = nearest(c, mi, mj)
      const w = Math.max(0, 1 - q.d / 1.3)
      if (w <= 0) continue
      // Only constraints crossing the crease fold it.
      const cross2 = (du * q.ty - dv * q.tx) ** 2
      targets[k] = Math.min(targets[k], 1 - w * cross2 * (1 - Math.cos(c.fold / 2)))
    }
  }
  // Each crease nudged off the sheet its own way, so it folds mountain or valley as drawn.
  perturb(sheet, (i, j) => {
    let d = 0
    for (const c of creases) d += c.sign * 0.05 * Math.exp(-((nearest(c, i, j).d / 1.5) ** 2))
    return d
  })
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) memory[n] = Math.floor(n / nu) === 0 ? 0.04 : 0
  solveSheet(sheet, { steps: 320, iterations: 8, gravity: 0.0002, damping: 0.9, bend: 0.75, targets, growEvery: 6, ground: GROUND, friction: 0.7, thickness: 0.1, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 1, ground: GROUND })
  const fine = refineSheet(sheet, 3)

  const structure = new FormWriter()
  const ti = Math.round(peakU * (nu - 1))
  tendril(structure, at(sheet, ti, nv - 1), add(norm(sub(at(sheet, ti, nv - 1), at(sheet, ti, nv - 5))), [0, 0.5, 0]), { len: 0.8 + 0.4 * random(), curl: 3.2 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.011 })
  const end = at(sheet, nu - 1, 0)
  const away = Math.atan2(end[2] - origin[2], end[0] - origin[0])
  const reaches = [root(random, { a: [end[0], end[2]], dir: away - 0.4, len: 1.1 + 0.4 * random() })]
  return { sheet, film: sheetFilm(fine, origin, { uvScale: [arc * R, Hmax], edgeRows: 7 }), structure, reaches, grown: { creases: count } }
}

/* --- 2A: fronts ---------------------------------------------------------------- */

function fronts(genome, random, pick, noise, origin) {
  const S = genome.seam
  const F = genome.fronts
  // The seam: a long meandering line on the ground, turning one way then the other.
  const L = pick(S.length)
  const turn = pick(S.turn)
  const n = 200
  const seam = [[0, 0]]
  let h = random() * Math.PI * 2
  for (let k = 1; k <= n; k++) {
    h += (turn * L * noise((k / n) * 1.6, 3.3) * 2.2) / n
    seam.push([seam[k - 1][0] + (Math.cos(h) * L) / n, seam[k - 1][1] + (Math.sin(h) * L) / n])
  }
  const mx = seam.reduce((s, p) => s + p[0], 0) / seam.length
  const mz = seam.reduce((s, p) => s + p[1], 0) / seam.length
  const seamAt = (v) => {
    const f = clamp(v, 0, 1) * n
    const k = Math.min(n - 1, Math.floor(f))
    const t = f - k
    return [lerp(seam[k][0], seam[k + 1][0], t) - mx, lerp(seam[k][1], seam[k + 1][1], t) - mz]
  }
  // Each side's advance along the seam: a little everywhere, much in a few stretches, unlike the other side's.
  const lobes = [0, 1].map((sd) => Array.from({ length: Math.round(pick(F.lobes[sd])) }, () => ({ v: lerp(0.08, 0.92, random()), w: lerp(0.08, 0.17, random()), reach: pick(F.reach) * (sd ? 0.7 : 1), curl: random() < 0.6 ? pick(F.curl) : 0 })))
  const base = [pick(F.base), pick(F.base)]
  const advance = (sd, v) => {
    let d = base[sd] * (1 + 0.3 * noise(v * 4.1, sd * 9.7))
    let curl = 0
    let weight = 0
    for (const l of lobes[sd]) {
      const g = Math.exp(-(((v - l.v) / l.w) ** 2))
      d += l.reach * g
      curl += l.curl * g
      weight = Math.max(weight, g)
    }
    // The ends of the seam taper.
    d *= smoothstep(0, 0.08, v) * smoothstep(1, 0.92, v) * 0.85 + 0.15
    return { d, curl, weight }
  }
  const archShare = pick(F.arch)
  const nu = 110
  const nv = 120
  const half = (nu - 1) / 2
  const sheet = createSheet(nu, nv, (i, j) => {
    const v = j / (nv - 1)
    const sd = i < half ? 0 : 1
    const sign = sd ? 1 : -1
    const a = Math.abs(i - half) / half
    const p0 = seamAt(v)
    const p1 = seamAt(v + 0.003)
    const tx = p1[0] - p0[0]
    const tz = p1[1] - p0[1]
    const tl = Math.hypot(tx, tz) || 1
    const nx = (-tz / tl) * sign
    const nz = (tx / tl) * sign
    const { d, curl, weight } = advance(sd, v)
    // Out from the seam, sweeping aside its own way as it goes (each stretch differently).
    const sweep = F.sweep * noise(v * 2.3, 4.4 + sd * 3)
    let x = p0[0]
    let z = p0[1]
    let y = 0.03
    let hx = nx
    let hz = nz
    let pitch = 0
    const steps = Math.max(1, Math.round(a * 40))
    const ds = (a * d) / steps
    const arch = archShare * d
    for (let k = 1; k <= steps; k++) {
      const q = (k / steps) * a
      const ang = (sweep * ds) / Math.max(d, 0.4)
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      const rx = hx * c - hz * s
      hz = hx * s + hz * c
      hx = rx
      // Rising off the seam, over its arch, and where it runs long its leading edge rolls over.
      const slope = (arch * Math.PI * Math.cos(Math.PI * q)) / Math.max(d, 0.3)
      pitch = Math.atan(slope) + curl * weight * smoothstep(0.72, 1, q) ** 2
      x += hx * ds * Math.cos(pitch)
      z += hz * ds * Math.cos(pitch)
      y += ds * Math.sin(pitch)
    }
    // The whole cross-section turns over along the seam: one side higher here, the other there.
    y += F.turnOver * noise(v * 1.4, 12.1) * sign * a * Math.min(d, 2)
    return [origin[0] + x, Math.max(0.02, y), origin[2] + z]
  })
  for (let j = 0; j < nv; j++) for (const i of [Math.floor(half), Math.ceil(half)]) pin(sheet, j * nu + i, at(sheet, i, j))
  const memory = new Float32Array(sheet.N).fill(0.03)
  solveSheet(sheet, { steps: 90, iterations: 5, gravity: 0.001, damping: 0.86, bend: 0.45, ground: GROUND, friction: 0.9, thickness: 0.04, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 2, ground: GROUND })

  const structure = new FormWriter()
  const tips = [...lobes[0].map((l) => ({ ...l, sd: 0 })), ...lobes[1].map((l) => ({ ...l, sd: 1 }))].sort((p, q) => q.reach - p.reach).slice(0, 2)
  for (const l of tips) {
    const j = Math.round(l.v * (nv - 1))
    const i = l.sd ? nu - 2 : 1
    const ii = l.sd ? nu - 6 : 5
    tendril(structure, at(sheet, i, j), add(norm(sub(at(sheet, i, j), at(sheet, ii, j))), [0, 0.8, 0]), { len: 0.7 + 0.5 * random(), curl: 3 + 1.2 * random(), hand: l.sd ? 1 : -1, r0: 0.011 })
  }
  const end = seamAt(random() < 0.5 ? 0 : 1)
  const reaches = [root(random, { a: [origin[0] + end[0], origin[2] + end[1]], dir: Math.atan2(end[1], end[0]), len: 1.2 + 0.4 * random() })]
  return { sheet, film: sheetFilm(sheet, origin, { uvScale: [4, L] }), structure, reaches, grown: { lobes: lobes[0].length + lobes[1].length } }
}

/* --- 2B: lamina ---------------------------------------------------------------- */

function lamina(genome, random, pick, noise, origin) {
  const Lm = genome.lamina
  // Growth centres along a turning chain, each sending a front out its own way.
  const count = Math.round(pick(Lm.centres))
  const centres = [[0, 0]]
  let heading = random() * Math.PI * 2
  for (let k = 1; k < count; k++) {
    heading += (random() - 0.5) * 2.2
    const step = pick(Lm.step)
    centres.push([centres[k - 1][0] + Math.cos(heading) * step, centres[k - 1][1] + Math.sin(heading) * step])
  }
  const cx = centres.reduce((s, p) => s + p[0], 0) / count
  const cz = centres.reduce((s, p) => s + p[1], 0) / count
  const lobes = centres.map(([x, z]) => {
    const dir = Math.atan2(z - cz, x - cx) + (random() - 0.5) * 1.6
    return { x: x - cx, z: z - cz, dir, reach: pick(Lm.reach), width: pick(Lm.width), arch: pick(Lm.arch) }
  })
  // Distance inside each front (a capsule from its centre out along its direction), fused smoothly.
  const inside = (lb, x, z) => {
    const ex = Math.cos(lb.dir)
    const ez = Math.sin(lb.dir)
    const t = clamp((x - lb.x) * ex + (z - lb.z) * ez, 0, lb.reach) / lb.reach
    const px = lb.x + ex * t * lb.reach
    const pz = lb.z + ez * t * lb.reach
    const w = lb.width * (1 - 0.45 * t * t)
    return { d: w - Math.hypot(x - px, z - pz), t, across: Math.hypot(x - px, z - pz) / Math.max(w, 0.05) }
  }
  const field = (x, z) => {
    let m = -1e9
    let s = 0
    const ds = lobes.map((lb) => inside(lb, x, z).d)
    for (const d of ds) m = Math.max(m, d)
    for (const d of ds) s += Math.exp(6 * (d - m))
    return m + Math.log(s) / 6 + 0.1 * noise(x * 0.7, z * 0.7) + 0.04 * noise(x * 1.9 + 3, z * 1.9)
  }
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const lb of lobes) {
    for (const t of [0, 1]) {
      const px = lb.x + Math.cos(lb.dir) * lb.reach * t
      const pz = lb.z + Math.sin(lb.dir) * lb.reach * t
      x0 = Math.min(x0, px - lb.width - 0.4)
      x1 = Math.max(x1, px + lb.width + 0.4)
      z0 = Math.min(z0, pz - lb.width - 0.4)
      z1 = Math.max(z1, pz + lb.width + 0.4)
    }
  }
  // Solved on a coarse lattice (only broad waves can form), drawn three times finer.
  const dx = 0.15
  const nu = Math.ceil((x1 - x0) / dx) + 1
  const nv = Math.ceil((z1 - z0) / dx) + 1
  const F = new Float32Array(nu * nv)
  // Laid over a low arch along each front, highest part way out.
  const sheet = createSheet(nu, nv, (i, j) => {
    const x = x0 + i * dx
    const z = z0 + j * dx
    F[j * nu + i] = field(x, z)
    let y = 0
    for (const lb of lobes) {
      const q = inside(lb, x, z)
      y = Math.max(y, lb.arch * Math.sin(Math.PI * Math.min(1, q.t * 1.1)) ** 0.8 * Math.exp(-q.across * q.across * 1.2))
    }
    return [origin[0] + x, 0.02 + y, origin[2] + z]
  })
  const keep = new Uint8Array(sheet.N)
  // A cell wider than the outline (so its steps lie outside), clipped to the outline once drawn fine.
  for (let n = 0; n < sheet.N; n++) keep[n] = F[n] > -dx * 1.6 ? 1 : 0
  restrictSheet(sheet, keep)
  // Margin grown faster than body (isotropic), so it buckles into broad waves.
  const margin = pick(Lm.margin)
  const targets = new Float32Array(sheet.a.length)
  for (let k = 0; k < sheet.a.length; k++) {
    const f = Math.min(F[sheet.a[k]], F[sheet.b[k]])
    targets[k] = 1 + margin * (1 - smoothstep(0, 1.2, f)) ** 1.5
  }
  perturb(sheet, (i, j) => 0.06 * noise(i * dx * 0.5, j * dx * 0.5) * (1 - smoothstep(0, 1.2, F[j * nu + i])))
  // Held over a small patch at its first centre.
  for (let n = 0; n < sheet.N; n++) {
    if (!keep[n]) continue
    const x = x0 + (n % nu) * dx
    const z = z0 + Math.floor(n / nu) * dx
    if (Math.hypot(x - lobes[0].x, z - lobes[0].z) < 0.3) pin(sheet, n, at(sheet, n % nu, Math.floor(n / nu)))
  }
  const memory = new Float32Array(sheet.N).fill(0.06)
  solveSheet(sheet, { steps: 260, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.95, targets, growEvery: 6, ground: GROUND, friction: 0.85, thickness: 0.09, selfEvery: 2, memory })
  smoothSheet(sheet, { passes: 1, ground: GROUND })
  const fine = refineSheet(sheet, 3)

  const structure = new FormWriter()
  const longest = [...lobes].sort((a, b) => b.reach - a.reach).slice(0, 2)
  for (const lb of longest) {
    // The margin point furthest out along the front.
    let best = -1
    let bestT = -1
    for (let n = 0; n < sheet.N; n++) {
      if (!keep[n] || F[n] > 0.12) continue
      const x = x0 + (n % nu) * dx
      const z = z0 + Math.floor(n / nu) * dx
      const q = inside(lb, x, z)
      if (q.d > -0.05 && q.t > bestT) {
        bestT = q.t
        best = n
      }
    }
    if (best < 0) continue
    const p = at(sheet, best % nu, Math.floor(best / nu))
    tendril(structure, p, [Math.cos(lb.dir), 0.9, Math.sin(lb.dir)], { len: 0.7 + 0.5 * random(), curl: 3 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.011 })
  }
  const last = lobes[lobes.length - 1]
  const reaches = [root(random, { a: [origin[0] + last.x, origin[2] + last.z], dir: last.dir + Math.PI * 0.8, len: 1.2 + 0.4 * random() })]
  const fu = fine.nu
  const outline = new Float32Array(fine.N)
  for (let n = 0; n < fine.N; n++) outline[n] = field(x0 + ((n % fu) * dx) / 3, z0 + (Math.floor(n / fu) * dx) / 3)
  const film = clipByField(sheetFilm(fine, origin, { uvScale: [x1 - x0, z1 - z0], wrapEdge: () => 2.5 }), outline, 0.12)
  return { sheet, film, structure, reaches, grown: { fronts: count } }
}

/* --- the colony ------------------------------------------------------------------ */

/** Grow one of Study 28C's alternatives: its membrane, its tendrils' structure and sheaths, and what was grown. */
export function growMorphologyFocused(genome, seed, origin = [0, 0, 0]) {
  const salt = genome.number.charCodeAt(0) * 7919 + genome.number.charCodeAt(1) * 104729 + 0x28c
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const noise = makeSimplex2(((seed * 7919) ^ (salt * 31)) | 0)
  const build = { '1A': gathered, '1B': creased, '2A': fronts, '2B': lamina }[genome.number]
  const desc = build(genome, random, pick, noise, origin)
  const structure = { solid: desc.structure, film: new FormWriter() }
  structure.film.strandUsed = true
  const registry = []
  buildBridgework(desc.reaches, WORLD, structure, { registry, sheath: true })
  return {
    frills: null,
    membrane: desc.film,
    structure: structure.solid.toGeometry(),
    sheath: structure.film.toGeometry(),
    grown: { ...desc.grown, frills: 1, tendrils: registry.length + 2, cavities: 0 },
  }
}
