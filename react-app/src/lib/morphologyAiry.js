import { makeSimplex2, mulberry32 } from './noise'
import { bloomSurfaces, buildBlooms, buildBridgework, FormWriter } from './traceForms'
import { GROUND, WORLD } from './morphology'
import { GENOMES as GENOMES_B, growMorphologyExpressive, root, sheetFilm, tendril } from './morphologyExpressive'
import { mergeFilms, stackedSheet } from './morphologyReference'
import { createSheet, pin, solveSheet } from './sheetSolver'

/**
 * Study 28E (docs/28e-gathered-and-airy.md): the range simplified to 01,
 * 02 and 04. 03 is set aside (it kept drifting toward tents); 04 is 28B's.
 *
 *   01 Folded / Flared — the Habitat's own membranes, in a whorl round one
 *     body. Each member is grown by the scatter's frill builder
 *     (buildBlooms, the Habitat anchors' shape, its crests rounded) and
 *     carries the M3L living membrane's folds baked into it: flutes up the
 *     sheet, unevenly spaced and turning as they rise; a ruffled rim
 *     standing in lobes over the flutes; and gathering. The members follow
 *     one loosening spiral (each a little further round, by an uneven step,
 *     and a little further out), each facing partly along it, more so
 *     outward, and twisting the same way: layer over layer, turning as they
 *     open out. How far each is gathered depends on which side it faces (as
 *     if a visitor stood there). Solved together for contact.
 *   02 Unfurled / Open — one length of silk, flung: after Daniel Wurtzel's
 *     Magic Carpet and a dancer's long sleeves, in concept only. Its course
 *     a large spiral arc, rising and falling; it twists gently and
 *     continuously as it goes; its cross-section curls into a part tube
 *     that opens and closes again (it holds air, it has volume); a wave
 *     runs along it, growing toward its end, as cloth does when flicked. Its
 *     branches are the same cloth: it parts lengthwise into lanes (one lane
 *     may part again), each identical to the whole until it parts, then
 *     drifting away, turning its own way and thinning to its tip. So every
 *     branch grows out of the central piece without a seam or a break.
 *
 * Seeded throughout.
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

// 28E's own places on the board and in the row: 02 given the middle and room.
const porous = { ...GENOMES_B.find((g) => g.key === 'porous'), board: [7.2, 3.8], row: 13.4 }

export const GENOMES = [
  {
    key: 'folded',
    number: '01',
    title: 'Folded / Flared',
    note: "The Habitat's membranes in a whorl round one body",
    construction: 'a whorl of living membranes',
    whorl: {
      count: [18, 28],
      // Radius at the first member and the last.
      radius: [0.15, 1.6],
      // How far round each next member stands (degrees), unevenly.
      step: [38, 62],
      // Inner (tall, upright) to outer (low, flared).
      height: [[2.3, 2.8], [1.0, 1.4]],
      rise: [[80, 88], [58, 70]],
      // How far each faces along the spiral rather than straight out (degrees), inner to outer.
      swirl: [[15, 30], [45, 70]],
      // Members overlap the one before this much (width over the step's arc).
      overlap: [1.8, 2.6],
      gap: 0.08,
    },
    living: {
      // Flutes across a member, the ruffle's count, their depths and the
      // rim's lobes (shares of its height), how far its flutes turn as they rise.
      flutes: [3, 5],
      ruffle: [7, 11],
      flute: [0.025, 0.045],
      rim: [0.008, 0.016],
      lobe: [0.03, 0.06],
      twist: [0.4, 0.9],
    },
    tint: '#D2D0F6',
    board: [-7.8, 3.8],
    row: -14.2,
    frame: 1.15,
    refFrame: 0.95,
  },
  {
    key: 'open',
    number: '02',
    title: 'Unfurled / Open',
    note: 'One length of silk, flung, parting into lanes',
    construction: 'flung silk, forking',
    silk: {
      // Along its course; how far its course turns (degrees, a flung spiral).
      length: [11, 14],
      turn: [130, 210],
      // Heights: where it first rises to, and how much its course rises and falls after.
      rise: [1.6, 2.3],
      swell: [0.4, 0.8],
      width: [2.0, 3.0],
      // Turns of twist over its length, gentle and continuous.
      twist: [1.0, 2.0],
      // Its cross-section curled (degrees round a part tube), from open to most closed.
      curl: [[30, 70], [170, 240]],
      // The wave along it, at its end (metres).
      whip: [0.25, 0.5],
      // Lanes it parts into, where (along it), and how far they drift apart (metres).
      lanes: [3, 4],
      split: [0.35, 0.72],
      spread: [0.8, 2.2],
    },
    tint: '#CFD6F7',
    board: [0.0, -3.0],
    row: -1.0,
    frame: 1.7,
    refFrame: 1.75,
  },
  porous,
]

export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction ?? '28B: implicit shell' },
  { label: 'Bodies', value: (g) => (g.whorl ? `${g.whorl.count[0]}–${g.whorl.count[1]} members in a whorl` : g.silk ? `1 silk, ${g.silk.lanes[0]}–${g.silk.lanes[1]} lanes` : '1') },
  { label: 'Folds', value: (g) => (g.living ? `${g.living.flutes[0]}–${g.living.flutes[1]} flutes, ruffled rim, gathered` : g.silk ? `${g.silk.twist[0]}–${g.silk.twist[1]} turns of twist, curled section` : '—') },
]

/* --- 01: a whorl of living membranes -------------------------------------------- */

/**
 * The M3L living membrane's folds (formMaterial's LIVING block), baked into
 * a member's grid: flutes up the sheet, a ruffle at its rim, lobes over the
 * flutes, and gathering (g, 0..1): drawn down and in, the flutes deeper,
 * the rim more crumpled.
 */
export function bakeLiving(grid, { W, H, flutes, ruffle, flute, rim, lobe, twist, g, phase }) {
  const I = grid.length - 1
  const J = grid[0].length - 1
  const P = (i, j) => grid[clamp(i, 0, I)][clamp(j, 0, J)]
  const out = grid.map((col) => col.slice())
  for (let i = 0; i <= I; i++) {
    const u = (i / I) * 2 - 1
    for (let j = 1; j <= J; j++) {
      const s = j / J
      const tU = norm(sub(P(i + 1, j), P(i - 1, j)))
      const tV = norm(sub(P(i, j + 1), P(i, j - 1)))
      const n = norm(cross(tU, tV))
      // Flutes unevenly spaced and turning a little up the sheet, as grown tissue is.
      const th1 = 2 * Math.PI * flutes * (0.5 + 0.5 * u) + phase + 0.9 * Math.sin(3.1 * u + 1.3 * phase) + twist * s
      const th2 = 2 * Math.PI * ruffle * (0.5 + 0.5 * u) + 1.7 * phase
      const a1 = flute * H * Math.pow(s, 1.2) * (1 + 0.9 * g)
      const a2 = rim * H * s * s * s * (1 + 1.6 * g)
      const D = a1 * Math.sin(th1) + a2 * Math.sin(th2)
      const lb = lobe * H * s * s * s * Math.pow(0.5 + 0.5 * Math.cos(th1), 1.5) * (1 + 0.5 * g)
      // Gathered: drawn down along itself, and in across toward its middle.
      const down = 0.14 * g * s * H
      const inward = 0.12 * g * u * (W / 2) * s
      out[i][j] = add(add(add(P(i, j), scale(n, D)), scale(tV, lb - down)), scale(tU, -inward))
    }
  }
  return out
}

function whorl(genome, random, pick, noise, origin) {
  const Wh = genome.whorl
  const Lv = genome.living
  // The side a visitor stands on: members facing it gathered, the far side open.
  const visitor = random() * Math.PI * 2
  // The colony leans: taller toward one side; and turns one way.
  const tallSide = random() * Math.PI * 2
  const hand = random() < 0.5 ? -1 : 1
  // One loosening spiral: each member a little further round (by an
  // uneven step) and a little further out, facing partly along the spiral.
  const count = Math.round(pick(Wh.count))
  const members = []
  let ang = random() * Math.PI * 2
  for (let k = 0; k < count; k++) {
    const f = count === 1 ? 0 : k / (count - 1)
    const step = deg(pick(Wh.step))
    ang += hand * step
    if (k > 2 && random() < Wh.gap) continue
    const rr = lerp(Wh.radius[0], Wh.radius[1], Math.pow(f, 0.85)) + (random() - 0.5) * 0.12
    const swirl = deg(lerp(pick(Wh.swirl[0]), pick(Wh.swirl[1]), f))
    const toward = Math.cos(ang - visitor)
    const g = clamp(smoothstep(-0.2, 0.9, toward) * lerp(0.6, 1, random()) + (random() - 0.5) * 0.15, 0, 1)
    const H = lerp(pick(Wh.height[0]), pick(Wh.height[1]), Math.pow(f, 0.9)) * lerp(0.85, 1.12, random()) * (1 + 0.15 * Math.cos(ang - tallSide))
    const width = Math.max(0.45, Math.max(rr, 0.3) * step * pick(Wh.overlap))
    members.push({ ring: k < 3 ? 0 : 1, ang, rr, centre: [0, 0], H, width, g, facing: ang + hand * swirl, rise: [lerp(Wh.rise[0][0], Wh.rise[1][0], f), lerp(Wh.rise[0][1], Wh.rise[1][1], f)] })
  }
  // Each member a frill from the Habitat's builder, its anchors' shape, leaning out from the middle.
  const blooms = members.map((mb) => ({
    role: 'anchor',
    colony: 0,
    p: [mb.centre[0] + Math.cos(mb.ang) * mb.rr, 0, mb.centre[1] + Math.sin(mb.ang) * mb.rr],
    lean: mb.facing + (random() - 0.5) * 0.3,
    height: mb.H,
    crests: mb.ring === 0 ? 1 : random() < 0.6 ? 1 : 2,
    width: mb.width,
    openness: 0.1,
    glow: 0.05,
    maturity: 0.5 + 0.5 * random(),
    ribs: 0,
    birth: 0,
    seed: Math.floor(random() * 1e9),
    // (Its crests rounded and broad, with 28A's opt-in frill rules, rather than the anchors' sharp waves.)
    // (Crests rounded and broad, with 28A's opt-in frill rules; every one twisting the same way.)
    shape: { lean: mb.rise, cup: 0.3 + 0.2 * random(), height: [1, 1.06], scroll: [0.3, 0.6], hand, round: 1.3, endRound: true, blend: true, lobe: 1.5, rise: 1.6, fall: 0.95, curlFocus: 0.55 },
  }))
  buildBlooms(blooms, WORLD, new FormWriter(), { detail: [1.4, 1.2] })
  // The living folds baked in, then each member resampled to one lattice for contact.
  const nu = 44
  const nv = 26
  const grids = blooms.map((b, k) => {
    const cols = bloomSurfaces.get(b).columns
    const grid = cols.map((c) => c.column)
    const mb = members[k]
    return bakeLiving(grid, {
      W: mb.width,
      H: mb.H,
      flutes: Math.round(pick(Lv.flutes)),
      ruffle: Math.round(pick(Lv.ruffle)),
      flute: pick(Lv.flute),
      rim: pick(Lv.rim),
      lobe: pick(Lv.lobe),
      twist: pick(Lv.twist),
      g: mb.g,
      phase: random() * 6.28,
    })
  })
  const sample = (grid, i, j) => {
    const I = grid.length - 1
    const J = grid[0].length - 1
    const x = (i / (nu - 1)) * I
    const y = (j / (nv - 1)) * J
    const i0 = Math.min(I - 1, Math.floor(x))
    const j0 = Math.min(J - 1, Math.floor(y))
    const s = x - i0
    const t = y - j0
    const a = add(scale(grid[i0][j0], 1 - s), scale(grid[i0 + 1][j0], s))
    const b = add(scale(grid[i0][j0 + 1], 1 - s), scale(grid[i0 + 1][j0 + 1], s))
    return add(scale(a, 1 - t), scale(b, t))
  }
  const stack = stackedSheet(grids.length, nu, nv, (b, i, j) => {
    const p = sample(grids[b], i, j)
    return [origin[0] + p[0], Math.max(0.005, p[1]), origin[2] + p[2]]
  })
  const { sheet } = stack
  // Held at their feet; otherwise only pushed apart where they meet.
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) {
    const bj = stack.blockOf(Math.floor(n / nu))
    if (!bj) continue
    memory[n] = 0.2
    if (bj[1] === 0) pin(sheet, n, Array.from(sheet.x.subarray(n * 3, n * 3 + 3)))
  }
  solveSheet(sheet, { steps: 40, iterations: 3, gravity: 0, damping: 0.8, bend: 0.3, ground: GROUND, friction: 0.9, thickness: 0.035, selfEvery: 1, memory })
  const edge = (i, J) => {
    const bj = stack.blockOf(J)
    return bj ? Math.min(i, nu - 1 - i, nv - 1 - bj[1]) * 1.4 + (bj[1] < 2 ? 2 : 0) : 0
  }
  const films = [sheetFilm(sheet, origin, { uvScale: [2.5, 3], wrapEdge: edge })]

  // Tendrils from the crests of the tallest few, curling out; a root.
  const structure = new FormWriter()
  const tallest = members.map((mb, k) => ({ k, H: mb.H })).sort((a, b) => b.H - a.H).slice(0, 3)
  for (const { k } of tallest) {
    let best = 0
    let bestY = -Infinity
    for (let i = 0; i < nu; i++) {
      const n = (stack.rowOf(k, nv - 1) * nu + i) * 3
      if (sheet.x[n + 1] > bestY) {
        bestY = sheet.x[n + 1]
        best = i
      }
    }
    const top = (stack.rowOf(k, nv - 1) * nu + best) * 3
    const below = (stack.rowOf(k, nv - 4) * nu + best) * 3
    const p = [sheet.x[top], sheet.x[top + 1], sheet.x[top + 2]]
    const q = [sheet.x[below], sheet.x[below + 1], sheet.x[below + 2]]
    tendril(structure, p, add(norm(sub(p, q)), [0, 0.5, 0]), { len: 0.8 + 0.6 * random(), curl: 3.2 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.011 })
  }
  const away = visitor + Math.PI
  const reaches = [root(random, { a: [origin[0] + Math.cos(away) * 1.6, origin[2] + Math.sin(away) * 1.6], dir: away, len: 1.1 + 0.4 * random() })]
  return { films, structure, reaches, grown: { members: members.length } }
}

/* --- 02: a length of silk, flung, parting into lanes ------------------------------------ */

/**
 * The cloth: along a course (`path` points), carried by a rotation-
 * minimising frame, turned by `roll(t)`, `width(t)` across, its section
 * curled round a part tube by `curl(t)` (radians round), a wave running
 * along it (`whip(t)`, metres, across its face). Gives a point for (t, a),
 * a from -1 to 1 across; and the frame at t, for the lanes.
 */
function silkSurface({ path, roll, width, curl, whip }) {
  const M = path.length - 1
  const T = []
  for (let k = 0; k <= M; k++) T.push(norm(sub(path[Math.min(M, k + 1)], path[Math.max(0, k - 1)])))
  const S = []
  let s0 = cross(UP, T[0])
  if (Math.hypot(...s0) < 1e-3) s0 = [1, 0, 0]
  S.push(norm(s0))
  for (let k = 1; k <= M; k++) {
    const prev = S[k - 1]
    S.push(norm(sub(prev, scale(T[k], dot(prev, T[k])))))
  }
  const frame = (t) => {
    const k = Math.round(clamp(t, 0, 1) * M)
    const side = rotate(S[k], T[k], roll(t))
    return { c: path[k], T: T[k], side, N: norm(cross(T[k], side)) }
  }
  const at = (t, a) => {
    const f = frame(t)
    const half = width(t) / 2
    const phi = Math.max(curl(t), 1e-3)
    // Across: round an arc of the cloth's own width, so curling never stretches it.
    const R = half / (phi / 2)
    const psi = (a * phi) / 2
    const across = add(scale(f.side, R * Math.sin(psi)), scale(f.N, R * (1 - Math.cos(psi))))
    return add(add(f.c, across), scale(f.N, whip(t)))
  }
  return { at, frame }
}

export function silk(genome, random, pick, noise, origin, { centred = true } = {}) {
  const K = genome.silk
  const L = pick(K.length)
  const turn = deg(pick(K.turn)) * (random() < 0.5 ? -1 : 1)
  const h0 = random() * Math.PI * 2
  const rise = pick(K.rise)
  const swell = pick(K.swell)
  const swellPhase = random() * 6.28
  // Its course: a flung spiral arc, rising from its root, rising and falling, lifting at its end.
  const M = 900
  const path = []
  let p = [0, 0.04, 0]
  for (let k = 0; k <= M; k++) {
    const t = k / M
    const h = h0 + turn * Math.pow(smoothstep(0.02, 1, t), 1.1)
    const y = 0.04 + rise * smoothstep(0, 0.13, t) + swell * Math.sin(2 * Math.PI * 1.3 * t + swellPhase) * smoothstep(0.1, 0.3, t) + (K.endLift ?? 0.6) * smoothstep(0.78, 1, t)
    if (k) p = add(p, [Math.cos(h) * (L / M), 0, Math.sin(h) * (L / M)])
    path.push([p[0], Math.max(0.35 * smoothstep(0, 0.1, t), y), p[2]])
  }
  const twist = pick(K.twist) * 2 * Math.PI * (random() < 0.5 ? -1 : 1)
  const W = pick(K.width)
  const c0 = deg(pick(K.curl[0]))
  const c1 = deg(pick(K.curl[1]))
  const curlPhase = random() * 6.28
  const whipA = pick(K.whip)
  const whipPhase = random() * 6.28
  const cloth = silkSurface({
    path,
    // Twisting gently and continuously, a little faster then slower.
    roll: (t) => twist * (t + 0.08 * Math.sin(2 * Math.PI * t + curlPhase)),
    // Narrow at its root, broad through its course, the lanes thinning it at its end.
    width: (t) => 0.3 + (W - 0.3) * smoothstep(0, 0.18, t) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 0.9 * t + whipPhase)),
    // Its section opening and closing round a part tube: it holds air.
    curl: (t) => lerp(c0, c1, 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.1 * t + curlPhase)) * smoothstep(0, 0.12, t) + deg(10),
    // The wave along it, growing toward its end, its crests closer there, as a flicked cloth's are.
    whip: (t) => whipA * Math.pow(t, 1.4) * Math.sin(2 * Math.PI * (2.2 * t + 1.6 * t * t) + whipPhase),
  })
  // Lanes: the cloth parts lengthwise. The widest lane runs on to the end;
  // the others part from it (and one may part from another), drift away,
  // turn their own way, and thin to their tips.
  const nLanes = Math.round(pick(K.lanes))
  const cuts = Array.from({ length: nLanes - 1 }, () => lerp(-0.75, 0.75, random())).sort((x, y) => x - y)
  const bounds = [-1, ...cuts, 1]
  // Keep the lanes from being slivers.
  for (let k = 1; k < bounds.length - 1; k++) bounds[k] = clamp(bounds[k], bounds[k - 1] + 0.3, 1 - 0.3 * (bounds.length - 1 - k))
  const lanes = bounds.slice(0, -1).map((lo, k) => ({ lo, hi: bounds[k + 1], k }))
  const main = lanes.reduce((best, ln) => (ln.hi - ln.lo > best.hi - best.lo ? ln : best), lanes[0])
  for (const ln of lanes) {
    if (ln === main) {
      ln.parent = null
      ln.split = 1
      ln.end = 1
      continue
    }
    // Next to the main lane it parts from it; further out, from the lane between.
    const towardMain = ln.k < main.k ? ln.k + 1 : ln.k - 1
    ln.parent = lanes[towardMain]
    ln.side = ln.k < main.k ? -1 : 1
  }
  // Split times: nearer the main lane first; a lane further out parts later from its neighbour.
  const order = [...lanes].filter((ln) => ln !== main).sort((x, y) => Math.abs(x.k - main.k) - Math.abs(y.k - main.k))
  for (const ln of order) {
    const base = ln.parent === main ? pick(K.split) : Math.max(ln.parent.split + 0.08, pick(K.split))
    ln.split = Math.min(0.85, base)
    ln.end = lerp(Math.min(1, ln.split + 0.25), 1, random())
    ln.drift = pick(K.spread)
    ln.lift = lerp(...(K.lift ?? [-0.6, 1.1]), random())
    ln.turn = deg(lerp(60, 170, random())) * (random() < 0.5 ? -1 : 1)
  }
  // A lane's own departure from the one it parts from, at (t, a) on the cloth.
  const depart = (ln, t, a) => {
    if (!ln.parent) return null
    const e = Math.pow(smoothstep(ln.split, ln.split + 0.5 * (1 - ln.split) + 0.15, t), 1.4)
    if (e <= 0) return null
    const mid = (ln.lo + ln.hi) / 2
    const f = cloth.frame(t)
    const centre = cloth.at(t, mid)
    const off = add(scale(f.side, ln.side * ln.drift * e), scale(UP, ln.lift * e))
    // Turned about its own length, round its own middle, and thinning to its tip.
    const thin = 1 - 0.85 * smoothstep(ln.end - 0.22, ln.end, t)
    return { centre, off, angle: ln.turn * e, axis: f.T, thin, a, mid }
  }
  const lanePoint = (ln, t, a) => {
    let pnt = cloth.at(t, a)
    // Every lane it descends from, outermost last.
    const chain = []
    for (let x = ln; x; x = x.parent) chain.push(x)
    for (const x of chain.reverse()) {
      const d = depart(x, t, a)
      if (!d) continue
      const rel = scale(sub(pnt, d.centre), d.thin)
      pnt = add(add(d.centre, rotate(rel, d.axis, d.angle)), d.off)
    }
    // (The main lane, too, thins only at its very end.)
    return pnt
  }
  // Centred on where it reaches.
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const ln of lanes) {
    for (let t = 0; t <= ln.end; t += 0.04) {
      for (const a of [ln.lo, ln.hi]) {
        const q = lanePoint(ln, t, a)
        x0 = Math.min(x0, q[0])
        x1 = Math.max(x1, q[0])
        z0 = Math.min(z0, q[2])
        z1 = Math.max(z1, q[2])
      }
    }
  }
  // (Or, `centred: false`, its root at the origin: the Habitat's composition study.)
  const cx = centred ? (x0 + x1) / 2 : 0
  const cz = centred ? (z0 + z1) / 2 : 0
  const films = []
  const tipsOut = []
  for (const ln of lanes) {
    const nu = Math.max(40, Math.round(260 * ln.end))
    const nv = Math.max(6, Math.round(30 * ((ln.hi - ln.lo) / 2)) + 2)
    const sheet = createSheet(nu, nv, (i, j) => {
      const t = (i / (nu - 1)) * ln.end
      const a = lerp(ln.lo, ln.hi, j / (nv - 1))
      const q = lanePoint(ln, t, a)
      return [origin[0] + q[0] - cx, Math.max(0.02, q[1]), origin[2] + q[2] - cz]
    })
    // Its sides are edges only where it has parted (before that it is the
    // cloth's middle, shared with its neighbour); its root and tip are edges.
    // Two neighbours part where the one that leaves the other does.
    const partTime = (x, y) => (y.parent === x ? y.split : x.parent === y ? x.split : Math.min(x.split, y.split))
    const leftShared = lanes.find((o) => o.hi === ln.lo)
    const rightShared = lanes.find((o) => o.lo === ln.hi)
    const leftSplit = leftShared ? partTime(ln, leftShared) : 0
    const rightSplit = rightShared ? partTime(ln, rightShared) : 0
    const edge = (i, j) => {
      const t = (i / (nu - 1)) * ln.end
      const ends = Math.min(i, nu - 1 - i)
      const l = leftShared && t < leftSplit + 0.02 ? 99 : j
      const r = rightShared && t < rightSplit + 0.02 ? 99 : nv - 1 - j
      return Math.min(ends * 0.5, l, r)
    }
    films.push(sheetFilm(sheet, origin, { uvScale: [L * ln.end, W * ((ln.hi - ln.lo) / 2)], wrapEdge: edge }))
    const j = Math.floor(nv / 2)
    const tip = sheet.x.subarray((j * nu + nu - 1) * 3, (j * nu + nu - 1) * 3 + 3)
    const before = sheet.x.subarray((j * nu + nu - 6) * 3, (j * nu + nu - 6) * 3 + 3)
    tipsOut.push({ p: Array.from(tip), q: Array.from(before), main: ln === main })
  }
  // Tendrils from the main lane's end and one other lane's tip; a root by the cloth's root.
  const structure = new FormWriter()
  const chosen = [tipsOut.find((x) => x.main), tipsOut.find((x) => !x.main)].filter(Boolean)
  chosen.forEach((tp, k) => {
    tendril(structure, tp.p, add(norm(sub(tp.p, tp.q)), [0, 0.6, 0]), { len: k ? 0.8 + 0.4 * random() : 1.5 + 0.7 * random(), curl: 3.4 + random(), hand: random() < 0.5 ? -1 : 1, r0: 0.012 })
  })
  const reaches = [root(random, { a: [origin[0] - cx, origin[2] - cz], dir: h0 + Math.PI + (random() - 0.5) * 0.8, len: 1.0 + 0.5 * random() })]
  return { films, structure, reaches, grown: { lanes: lanes.length }, tip: tipsOut.find((x) => x.main).p }
}

/* --- the colony -------------------------------------------------------------------- */

/** Grow one colony of Study 28E: 01 and 02 here; 04 as 28B grows it. */
export function growMorphologyAiry(genome, seed, origin = [0, 0, 0]) {
  if (genome.key === 'porous') return growMorphologyExpressive(genome, seed, origin)
  const salt = genome.number.charCodeAt(1) * 7919 + 0x28e
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const noise = makeSimplex2(((seed * 7919) ^ (salt * 31)) | 0)
  const desc = genome.key === 'folded' ? whorl(genome, random, pick, noise, origin) : silk(genome, random, pick, noise, origin)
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
