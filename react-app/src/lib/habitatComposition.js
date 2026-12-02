import { makeSimplex2, mulberry32 } from './noise'
import { bloomSurfaces, buildBlooms, FormWriter } from './traceForms'
import { bakeLiving, GENOMES as AIRY, silk } from './morphologyAiry'
import { growMorphologyExpressive, sheetFilm } from './morphologyExpressive'
import { mergeFilms, stackedSheet } from './morphologyReference'
import { pin, solveSheet } from './sheetSolver'
import { composeDistributed } from './habitatWorld'
import { GENOMES as CELLULAR, growMorphologyCellular } from './morphologyCellular'
import { GENOMES as MEMBRANE, SIGNAL, SPAN, TRANSMIT } from './morphologyMembrane'

/**
 * Study 29 (docs/29-habitat-composition.md): 28E's forms in the Habitat, as
 * tendencies some colonies take, not as sculptures set among them. M3S's
 * world, simulation and look exactly; what changes is drawn.
 *
 *   01 (membrane and colony): the most mature colonies grow a whorl round
 *     their anchor. The anchor stays (its tissue, its sheathed tendril, its
 *     place in the air and the lifecycle), drawn narrower and rounded as the
 *     whorl's first, tallest member; around it the whorl's members turn
 *     outward in one loosening spiral, the M3L living folds baked into them,
 *     solved for contact with each other and the anchor. The colony's own
 *     membranes, its residents among them, take the whorl's frill shape and
 *     turn the same way, so its living layer continues the whorl.
 *   02 (between colonies): a length of silk flung downwind from a colony by
 *     the prevailing current, over the open ground or shallows toward the
 *     next colony that way, ending short of it.
 *   04 (the record): where an old colony's matter has settled thickest (its
 *     heap), it has fused into porous cells.
 *
 * Only the residents' shape reaches the lifecycle's own objects, and the
 * simulation reads none of it. Everything else here is static: placed once
 * from the world as it is at arrival, and drawn.
 */

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const deg = (v) => (v * Math.PI) / 180

/** The prevailing current's heading (air.js airWaves: it turns about this over many minutes). */
const CURRENT = -0.2

export const TENDENCIES = {
  whorl: {
    /** Colonies this mature or more; members, least to most mature. */
    mature: 0.73,
    count: [8, 16],
    /** Drawn quieter than a single membrane (as C's canopy is): at full gain its overlapping layers stacked to white. */
    look: { tint: '#C9C8EE', gain: 1.0, edgeGlow: 0.16, specular: 0.08 },
    /** Members' feet from the anchor, first to last (m, at a 2.2 m anchor), along one scroll of this many turns. */
    radius: [0.35, 1.9],
    turns: [1.0, 1.35],
    /** A member's foot keeps this far from another membrane's (and a share of its height), and from the anchor's base. */
    clear: [0.3, 0.3],
    core: 0.28,
  },
  silk: {
    most: 2,
    /** Colonies this far apart, the second within this angle of downwind of the first. */
    gap: [7, 14],
    cone: 0.75,
    /** How far toward the other colony it reaches (a share of the gap). */
    reach: 0.7,
    /** Lower and narrower than 28E's, so it stays below the anchors. */
    genome: { turn: [80, 140], rise: [0.8, 1.15], swell: [0.2, 0.4], width: [1.3, 1.9], whip: [0.15, 0.3], spread: [0.6, 1.4], lift: [-0.4, 0.5], endLift: 0.3 },
  },
  accreted: {
    most: 2,
    /** Drawn quieter than the membranes' film: its shell has two faces and many layers, and at full gain read as foam. */
    look: { gain: 0.8, edgeGlow: 0.2, specular: 0.06 },
    /** Colonies this old (s) or more, with a heap. */
    age: 300,
    scale: 0.6,
  },
}

/** Every membrane of a whorl colony in its members' shape (its residents too): broad rounded crests, all turning one way. */
const kinShape = (hand) => ({ hand, round: 1.3, endRound: true, blend: true, lobe: 1.5, fall: 0.95, curlFocus: 0.55, cup: 0.38, scroll: [0.3, 0.6], lean: [64, 76] })
/** Which way a colony's whorl turns, by its anchor. */
const handOf = (anchor) => (anchor.seed % 2 ? 1 : -1)

/** The world about a point as the builders expect it: x and z from there, heights from its ground, no water. */
function localFrame(world, [ox, oy, oz]) {
  const ground = (x, z) => world.groundY(...world.toUV(x + ox, z + oz)) - oy
  return { local: { groundY: ground, toUV: (x, z) => [x, z], waterY: -10 }, ground }
}

/** A film built about the origin, turned about the vertical by `turn`, then moved by `by` and raised by `lift(x, z)` where it lands. */
function place(geo, by, { turn = 0, lift = null, scale = 1 } = {}) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const move = (arr, normal = false) => {
    for (let k = 0; k < arr.length; k += 3) {
      const x = arr[k] * (normal ? 1 : scale)
      const y = arr[k + 1] * (normal ? 1 : scale)
      const z = arr[k + 2] * (normal ? 1 : scale)
      arr[k] = x * c - z * s
      arr[k + 1] = y
      arr[k + 2] = x * s + z * c
      if (normal) continue
      arr[k] += by[0]
      arr[k + 2] += by[2]
      arr[k + 1] += by[1] + (lift ? lift(arr[k], arr[k + 2]) : 0)
    }
  }
  move(geo.attributes.position.array)
  move(geo.attributes.normal.array, true)
  if (geo.attributes.aAnchor) move(geo.attributes.aAnchor.array)
  for (const name of ['position', 'normal', 'aAnchor']) if (geo.attributes[name]) geo.attributes[name].needsUpdate = true
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/** A point placed as `place` places a film's (for a signal's origins). */
function placePoint(p, by, { turn = 0, lift = null, scale = 1 } = {}) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const x = p[0] * scale * c - p[2] * scale * s + by[0]
  const z = p[0] * scale * s + p[2] * scale * c + by[2]
  return [x, p[1] * scale + by[1] + (lift ? lift(x, z) : 0), z]
}

/** The points of a film the visitor meets (those its triangles use). */
function metOf(geo) {
  const p = geo.attributes.position.array
  const used = new Uint8Array(p.length / 3)
  for (const k of geo.index.array) used[k] = 1
  const out = []
  for (let k = 0; k < used.length; k++) if (used[k]) out.push(p[3 * k], p[3 * k + 1], p[3 * k + 2])
  return new Float32Array(out)
}

/* --- 01: a whorl round the anchor ------------------------------------------------ */

function whorlAround(world, colony, anchor, others) {
  const T = TENDENCIES.whorl
  const G = AIRY.find((g) => g.key === 'folded')
  const Wh = G.whorl
  const Lv = G.living
  const random = mulberry32((anchor.seed * 2654435761) ^ 0x29a)
  const pick = ([a, b]) => lerp(a, b, random())
  const hand = handOf(anchor)
  const o = anchor.p
  const { local, ground } = localFrame(world, o)
  // Heights by the anchor's (its crest stands about 1.4 times its height), none taller than it; the spiral no wider than 28E's.
  const s = Math.min(1, anchor.height / 2.2)
  const rs = clamp(s, 0.8, 1.05)
  const count = Math.round(lerp(T.count[0], T.count[1], smoothstep(T.mature, 1, colony.maturity)))

  // The anchor as drawn: the whorl's first and broadest layer, its crests rounded and lower (no taller than its
  // height, not 1.3 to 1.5 times it), turning the same way. (Narrowed to one crest it stood up as a fin.)
  const core = { ...anchor, crests: 2, width: anchor.height * 0.8, shape: { ...kinShape(hand), lean: [76, 84], cup: 0.35, height: [0.95, 1.05] } }
  const coreLocal = { ...core, p: [0, 0, 0] }
  buildBlooms([coreLocal], local, new FormWriter(), { detail: [1.4, 1.2] })
  const coreGrid = bloomSurfaces.get(coreLocal).columns.map((c) => c.column)
  const coreFeet = coreGrid.map((col) => col[0])

  // The current presses on members facing into it: those gather (drawn down and in), the rest stand open.
  const wind = [Math.cos(CURRENT), Math.sin(CURRENT)]
  // One scroll (a logarithmic spiral) out from the anchor, opening on the side the colony leans: the members
  // evenly spaced along it, so they crowd and overlap at the anchor and loosen as it opens. (Evenly spaced by
  // angle, over two turns or more, they stood in rings: a crown.)
  const total = pick(T.turns) * 2 * Math.PI
  const r0 = T.radius[0] * rs
  const r1 = T.radius[1] * rs
  const b = Math.log(r1 / r0) / total
  const along = Math.sqrt(1 + b * b)
  const spacing = ((r0 / b) * along * (Math.exp(b * total) - 1)) / count
  const ang0 = anchor.lean + (random() - 0.5) * 0.6 - hand * total
  const members = []
  let theta = 0
  for (let k = 0; k < count; k++) {
    const f = theta / total
    const rr = r0 * Math.exp(b * theta) + (random() - 0.5) * 0.1
    const ang = ang0 + hand * theta
    const step = (spacing / (rr * along)) * lerp(0.75, 1.25, random())
    theta = Math.min(total, theta + step)
    const skip = k > 1 && random() < Wh.gap
    const swirl = deg(lerp(pick(Wh.swirl[0]), pick(Wh.swirl[1]), f))
    const H = lerp(pick(Wh.height[0]), pick(Wh.height[1]), Math.pow(f, 0.9)) * lerp(0.85, 1.12, random()) * s
    const width = Math.max(0.45, Math.max(rr, 0.3) * step * pick(Wh.overlap))
    const facing = ang + hand * swirl
    const g = clamp(smoothstep(-0.2, 0.9, -(Math.cos(facing) * wind[0] + Math.sin(facing) * wind[1])) * lerp(0.5, 0.9, random()), 0, 1)
    if (skip) continue
    const x = Math.cos(ang) * rr
    const z = Math.sin(ang) * rr
    // Clear of the colony's other membranes, the anchor's base, and the water.
    const wx = o[0] + x
    const wz = o[2] + z
    if (others.some((b) => Math.hypot(b.p[0] - wx, b.p[2] - wz) < T.clear[0] + T.clear[1] * b.height)) continue
    if (coreFeet.some((q) => Math.hypot(q[0] - x, q[2] - z) < T.core)) continue
    if (world.groundY(...world.toUV(wx, wz)) < world.waterY - 0.05) continue
    members.push({ x, z, H, width, g, facing, inner: k < 3, rise: [lerp(Wh.rise[0][0], Wh.rise[1][0], f), lerp(Wh.rise[0][1], Wh.rise[1][1], f)] })
  }
  if (!members.length) return { core, film: null, members: 0 }

  const blooms = members.map((mb) => ({
    role: 'anchor',
    colony: colony.index,
    p: [mb.x, ground(mb.x, mb.z), mb.z],
    lean: mb.facing + (random() - 0.5) * 0.3,
    height: mb.H,
    crests: mb.inner ? 1 : random() < 0.6 ? 1 : 2,
    width: mb.width,
    openness: 0.1,
    glow: 0.05,
    maturity: 0.5 + 0.5 * random(),
    ribs: 0,
    birth: 0,
    seed: Math.floor(random() * 1e9),
    shape: { lean: mb.rise, cup: 0.3 + 0.2 * random(), height: [1, 1.06], scroll: [0.3, 0.6], hand, round: 1.3, endRound: true, blend: true, lobe: 1.5, rise: 1.6, fall: 0.95, curlFocus: 0.55 },
  }))
  buildBlooms(blooms, local, new FormWriter(), { detail: [1.4, 1.2] })
  const grids = [
    coreGrid,
    ...blooms.map((b, k) => {
      const mb = members[k]
      return bakeLiving(
        bloomSurfaces.get(b).columns.map((c) => c.column),
        { W: mb.width, H: mb.H, flutes: Math.round(pick(Lv.flutes)), ruffle: Math.round(pick(Lv.ruffle)), flute: pick(Lv.flute), rim: pick(Lv.rim), lobe: pick(Lv.lobe), twist: pick(Lv.twist), g: mb.g, phase: random() * 6.28 },
      )
    }),
  ]
  // One lattice: the anchor's body held still, the members pressed off it and each other.
  const nu = 44
  const nv = 26
  const sample = (grid, i, j) => {
    const I = grid.length - 1
    const J = grid[0].length - 1
    const x = (i / (nu - 1)) * I
    const y = (j / (nv - 1)) * J
    const i0 = Math.min(I - 1, Math.floor(x))
    const j0 = Math.min(J - 1, Math.floor(y))
    const u = x - i0
    const v = y - j0
    const at = (a, b, c) => grid[a][b][c]
    return [0, 1, 2].map((c) => (at(i0, j0, c) * (1 - u) + at(i0 + 1, j0, c) * u) * (1 - v) + (at(i0, j0 + 1, c) * (1 - u) + at(i0 + 1, j0 + 1, c) * u) * v)
  }
  const stack = stackedSheet(grids.length, nu, nv, (b, i, j) => sample(grids[b], i, j))
  const { sheet } = stack
  const memory = new Float32Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) {
    const bj = stack.blockOf(Math.floor(n / nu))
    if (!bj) continue
    if (bj[0] === 0 || bj[1] === 0) pin(sheet, n, Array.from(sheet.x.subarray(n * 3, n * 3 + 3)))
    else memory[n] = 0.2
  }
  const before = Float32Array.from(sheet.x)
  solveSheet(sheet, { steps: 40, iterations: 3, gravity: 0, damping: 0.8, bend: 0.3, ground, friction: 0.9, thickness: 0.035, selfEvery: 1, memory })
  // How far contact moved the members (for the study's record): mean and most, in metres.
  let moved = 0
  let most = 0
  let n0 = 0
  for (let n = stack.rowOf(1, 0) * nu; n < sheet.N; n++) {
    if (!stack.blockOf(Math.floor(n / nu))) continue
    const d = Math.hypot(sheet.x[3 * n] - before[3 * n], sheet.x[3 * n + 1] - before[3 * n + 1], sheet.x[3 * n + 2] - before[3 * n + 2])
    moved += d
    most = Math.max(most, d)
    n0++
  }
  const edge = (i, J) => {
    const bj = stack.blockOf(J)
    return bj ? Math.min(i, nu - 1 - i, nv - 1 - bj[1]) * 1.4 + (bj[1] < 2 ? 2 : 0) : 0
  }
  const film = sheetFilm(sheet, [0, 0, 0], { uvScale: [2.5, 3], wrapEdge: edge })
  // The anchor's own body is drawn by the colony: left out here.
  const first = stack.rowOf(1, 0) * nu
  const ix = film.index.array
  const kept = []
  for (let k = 0; k < ix.length; k += 3) if (ix[k] >= first && ix[k + 1] >= first && ix[k + 2] >= first) kept.push(ix[k], ix[k + 1], ix[k + 2])
  film.setIndex(kept)
  return { core, film: place(film, o), members: members.length, moved: [+(moved / n0).toFixed(3), +most.toFixed(3)] }
}

/* --- 02: silk flung downwind --------------------------------------------------- */

/** Pairs of colonies a silk is flung between: the second downwind of the first, open ground or shallows between. */
function chooseSilks(world, colonies, exclude) {
  const T = TENDENCIES.silk
  const wind = [Math.cos(CURRENT), Math.sin(CURRENT)]
  const wetAt = (x, z) => world.groundY(...world.toUV(x, z)) < world.waterY
  const pairs = []
  for (const a of colonies) {
    if (exclude.has(a.index)) continue
    for (const b of colonies) {
      if (b === a) continue
      const dx = b.x - a.x
      const dz = b.z - a.z
      const d = Math.hypot(dx, dz)
      if (d < T.gap[0] || d > T.gap[1]) continue
      const along = (dx * wind[0] + dz * wind[1]) / d
      if (along < Math.cos(T.cone)) continue
      let open = true
      let wet = 0
      for (let t = 0.15; t <= 0.85; t += 0.05) {
        const x = a.x + dx * t
        const z = a.z + dz * t
        if (colonies.some((o) => o !== a && o !== b && Math.hypot(o.x - x, o.z - z) < o.radius + 0.8)) open = false
        wet += wetAt(x, z) ? 1 : 0
      }
      if (!open) continue
      pairs.push({ a, b, d, score: wet / 15 + 0.5 * a.maturity + 0.3 * along - 0.03 * Math.abs(d - 10) })
    }
  }
  pairs.sort((p, q) => q.score - p.score)
  const used = new Set()
  const out = []
  for (const p of pairs) {
    if (out.length >= T.most) break
    if (used.has(p.a.index) || used.has(p.b.index)) continue
    used.add(p.a.index)
    used.add(p.b.index)
    out.push(p)
  }
  return out
}

function silkBetween(world, { a, b, d }) {
  const T = TENDENCIES.silk
  const G = AIRY.find((g) => g.key === 'open')
  const dir = [(b.x - a.x) / d, (b.z - a.z) / d]
  // From the colony's edge facing the other, over open ground to most of the way there.
  const root = [a.x + dir[0] * a.radius * 0.75, a.z + dir[1] * a.radius * 0.75]
  const target = d * T.reach - a.radius * 0.75
  const seed = a.index * 7919 + b.index * 104729 + 0x29b
  const grow = (L) => {
    const random = mulberry32((seed * 2654435761) >>> 0)
    const pick = ([lo, hi]) => lerp(lo, hi, random())
    const noise = makeSimplex2(seed | 0)
    return silk({ ...G, silk: { ...G.silk, ...T.genome, length: [L, L] } }, random, pick, noise, [0, 0, 0], { centred: false })
  }
  // Its length, so the course carries it as far as wanted (its plan scales with its length).
  let L = 10
  let grown = grow(L)
  for (let k = 0; k < 2; k++) {
    L *= target / Math.max(0.5, Math.hypot(grown.tip[0], grown.tip[2]))
    grown = grow(L)
  }
  const turn = Math.atan2(dir[1], dir[0]) - Math.atan2(grown.tip[2], grown.tip[0])
  const support = (x, z) => Math.max(world.groundY(...world.toUV(x, z)), world.waterY)
  return { film: place(mergeFilms(grown.films), [root[0], 0, root[1]], { turn, lift: support }), length: L }
}

/* --- 04: the record fused into cells -------------------------------------------- */

function accretedAt(world, heap, seed) {
  const T = TENDENCIES.accreted
  const genome = AIRY.find((g) => g.key === 'porous')
  const { membrane } = growMorphologyExpressive(genome, seed, [0, 0, 0])
  const ground = (x, z) => world.groundY(...world.toUV(x, z))
  return place(membrane, [heap.center[0], 0, heap.center[2]], { scale: T.scale, turn: (seed % 628) / 100, lift: ground })
}

/* --- the composition ------------------------------------------------------------- */

/**
 * D's composition (composeDistributed) with the tendencies: the scatter
 * the lifecycles live in (the whorl colonies' membranes in their shape),
 * the scatter drawn (their anchors as the whorls' first members), and
 * what is drawn besides (`tendencies.forms`) and met (`tendencies.met`).
 */
export function composeTendencies(space, { world, scatter }) {
  const blooms = scatter.layers.bloom.instances
  const anchorOf = (c) => blooms.find((b) => b.colony === c.index && b.role === 'anchor')
  const whorlColonies = scatter.colonies.filter((c) => c.maturity >= TENDENCIES.whorl.mature && anchorOf(c))
  const hands = new Map(whorlColonies.map((c) => [c.index, handOf(anchorOf(c))]))
  // The lifecycles' scatter: a whorl colony's other membranes in its members' shape (the simulation reads no shape).
  const kin = blooms.map((b) => (hands.has(b.colony) && b.role !== 'anchor' ? { ...b, shape: kinShape(hands.get(b.colony)) } : b))
  const lived = { ...scatter, layers: { ...scatter.layers, bloom: { ...scatter.layers.bloom, instances: kin } } }
  const base = composeDistributed(space, { world, scatter: lived })

  const forms = []
  const cores = new Map()
  const plan = { whorls: [], silks: [], accreted: [] }
  for (const c of whorlColonies) {
    const anchor = kin.find((b) => b.colony === c.index && b.role === 'anchor')
    const others = kin.filter((b) => b.colony === c.index && b !== anchor)
    const w = whorlAround(world, c, anchor, others)
    cores.set(anchor, w.core)
    if (w.film) forms.push({ kind: 'whorl', colony: c.index, geometry: w.film, look: TENDENCIES.whorl.look })
    plan.whorls.push({ colony: c.index, members: w.members, moved: w.moved })
  }
  // (Study 28K, `tendencies.silks`: 02's places only; what grows there is chosen in the page, grown02Forms.)
  const silks02 = space.tendencies?.silks
  const silkSites = []
  for (const pair of chooseSilks(world, scatter.colonies, new Set(hands.keys()))) {
    if (silks02) {
      silkSites.push({ pair, colony: pair.a.index, seed: pair.a.index * 7919 + pair.b.index * 104729 + 0x28b })
      plan.silks.push({ from: pair.a.index, to: pair.b.index, gap: +pair.d.toFixed(2) })
      continue
    }
    const s = silkBetween(world, pair)
    forms.push({ kind: 'silk', colony: pair.a.index, geometry: s.film })
    plan.silks.push({ from: pair.a.index, to: pair.b.index, gap: +pair.d.toFixed(2), length: +s.length.toFixed(2) })
  }
  const A = TENDENCIES.accreted
  const heaps = scatter.layers.shard.instances
    .filter((h) => h.kind === 'heap' && (base.ages.get(h.colony) ?? 0) >= A.age && !hands.has(h.colony))
    .sort((p, q) => q.radius - p.radius)
  const taken = new Set()
  // (Study 28F, `tendencies.cells`: 04's places only; what grows there is chosen in the page, cellularForms.)
  const cells = space.tendencies?.cells
  const sites = []
  for (const h of heaps) {
    if (plan.accreted.length >= (cells?.most ?? A.most) || taken.has(h.colony)) continue
    taken.add(h.colony)
    if (cells) sites.push({ colony: h.colony, center: h.center, seed: h.colony * 31 + 0x29c })
    else forms.push({ kind: 'accreted', colony: h.colony, geometry: accretedAt(world, h, h.colony * 31 + 0x29c), look: A.look })
    plan.accreted.push({ colony: h.colony, at: [+h.center[0].toFixed(2), +h.center[2].toFixed(2)] })
  }

  const drawn = { ...lived, layers: { ...lived.layers, bloom: { ...lived.layers.bloom, instances: kin.map((b) => cores.get(b) ?? b) } } }
  return { ...base, drawn, tendencies: { forms, met: forms.map((f) => metOf(f.geometry)), plan, ...(cells ? { sites, variants: cells.variants ?? ['28b', 'a', 'b'], initial: cells.initial ?? 'a' } : {}), ...(silks02 ? { silkSites, silkVariants: silks02.variants ?? ['28e', 'b', 'd'], silkInitial: silks02.initial ?? 'd' } : {}) } }
}

/**
 * Study 28F's preview: what grows at 04's places, by `variant`: '28b' (28B's porous cells, as M3T has them),
 * 'a' (04A, a fused cellular body) or 'b' (04B, an accreted cellular colony). Static films, as 04 is in M3T,
 * with the core's material (`core`) for 04A and 04B.
 */
export const CELLS = {
  a: { genome: 'fused', scale: 0.72 },
  b: { genome: 'accreted', scale: 0.68 },
  // Study 28G's 04C, on a finer mesh: its webs are thin.
  // (A little larger than the study's: at its own size, seen from eye height, its network was nearly edge-on.)
  c: { genome: 'membrane', scale: 1.2, cell: 0.042 },
  // Study 28H's 04C′, at its own size: its spans already stand 2–2.8 m, below the anchors' crests.
  c2: { genome: 'span', scale: 1, cell: 0.042 },
  // Study 28I's 04C′, polished, its membrane signalling (`signal` below): a little more gain than the others, for
  // its body.
  c3: { genome: 'signal', scale: 1, cell: 0.042, look: { gain: 0.72, edgeGlow: 0.1, specular: 0.06 } },
  // Study 28J's: the same, its exchanges carried through its tissue.
  c4: { genome: 'transmit', scale: 1, cell: 0.042, look: { gain: 0.72, edgeGlow: 0.1, specular: 0.06 } },
  // Quieter than in the study: on a heap the accumulated light rises into every layer, and a body of
  // chambers has many (at the study's gain it read as a white cloud).
  look: { gain: 0.62, edgeGlow: 0.12, specular: 0.05, dense: true },
  // A coarser mesh than the study's: it is drawn smaller and seen from further, and a body at the study's
  // (about 250,000 triangles) cost some 5 ms a frame wherever it stood in view.
  cell: 0.05,
}

// The variants grown off the page's thread (seconds each: 28G's 04C, 28H's and 28I's 04C′).
const MEMBRANE_FORMS = ['c', 'c2', 'c3', 'c4']

/**
 * What the grow worker (lib/growWorker.js) is to grow for a variant's forms, a colony a site, or null where
 * the variant is grown here. Its results, in the same order, are `cellularForms`'s `grown`.
 */
export function cellularJobs(sites, variant) {
  if (!MEMBRANE_FORMS.includes(variant)) return null
  const V = CELLS[variant]
  return sites.map(({ seed }) => ({ genome: V.genome, seed, cell: V.cell ?? CELLS.cell }))
}

/** The forms at 04's places for a variant (CELLS), those of the membrane variants as `grown` has them so far. */
/**
 * (A01 review) Each site's form as placed once its grown membrane has come (keyed by that result: the grow worker's,
 * for one variant and one site), kept, so a site that arrives later does not make every earlier one again. Made
 * again, each earlier form came back as new geometry and a new look, and the Habitat built and uploaded them all
 * anew: the frame stalled at every arrival.
 */
const PLACED_CELLS = new WeakMap()

export function cellularForms(world, sites, variant, grown = null) {
  const ground = (x, z) => world.groundY(...world.toUV(x, z))
  const forms = sites.map(({ colony, center, seed }, site) => {
    if (variant === '28b') return { kind: 'accreted', colony, site, geometry: accretedAt(world, { center }, seed), look: TENDENCIES.accreted.look }
    const V = CELLS[variant]
    const membraneForm = MEMBRANE_FORMS.includes(variant)
    const genome = { c2: SPAN, c3: SIGNAL, c4: TRANSMIT }[variant] ?? (membraneForm ? MEMBRANE : CELLULAR).find((g) => g.key === V.genome)
    // The membrane forms as the grow worker sent them (cellularJobs), once each has come; the others here.
    const colonyGrown = membraneForm ? grown?.[site] : growMorphologyCellular(genome, seed, [0, 0, 0], { cell: V.cell ?? CELLS.cell })
    if (!colonyGrown) return null
    const kept = membraneForm ? PLACED_CELLS.get(colonyGrown) : null
    if (kept) return kept
    const at = { scale: V.scale, turn: (seed % 628) / 100, lift: ground }
    const by = [center[0], 0, center[2]]
    const geometry = place(colonyGrown.membrane.clone(), by, at)
    // 28I: where its exchanges' signals start: the core, and the points nearest where matter settles (the young
    // bodies and the core), in the world; and how far from it an exchange is near enough to be signalled.
    const S = colonyGrown.grown?.signal
    const signal = S
      ? {
          core: placePoint(S.core, by, at),
          points: [S.core, ...S.tips].map((q) => placePoint(q, by, at)),
          center: [center[0], 0, center[2]],
          radius: geometry.boundingSphere.radius,
          // 28J: where matter enters (each young body: in the world, its distance through the tissue, its bit).
          ...(S.ports ? { ports: S.ports.map((q) => ({ ...q, at: placePoint(q.at, by, at) })), reach: S.reach } : {}),
        }
      : null
    const form = { kind: 'cells', colony, site, geometry, look: { ...genome.film, ...CELLS.look, ...V.look }, core: !membraneForm, signal }
    if (membraneForm) PLACED_CELLS.set(colonyGrown, form)
    return form
  }).filter(Boolean)
  return { forms, met: forms.map((f) => f.met ?? (f.met = metOf(f.geometry))) }
}

/* --- Study 28K's 02 in the Habitat (M3Z) ------------------------------------------- */

/**
 * 02 at its places (`silkSites`, from colony a downwind toward colony b), by variant: '28e' (28E's silk, as M3T
 * has it, grown here) or 'b', 'd', 'e', 'f', 'g', 'g2', 'g4' and 'g5' (Study 28K's grown membranes, grown by the grow worker). Smaller than in the
 * study, so they stay about the anchors' height; its source at colony a's edge facing b, its course turned so it
 * ends toward b, reaching as far as 28E's does.
 */
export const GROWN02 = {
  scale: 0.8,
  look: { gain: 1.0, edgeGlow: 0.18, specular: 0.08 },
  // M4C: the residents' light (gain, edge), and fuller where its density is high: from G5's broad surfaces (0.12)
  // to its joins, tension and foot (0.2–0.3).
  legible: { gain: 1.3, edgeGlow: 0.26, specular: 0.1, structure: [0.17, 0.3, 0.2, 0.05] },
}

/** What the grow worker is to grow for a variant's 02, one a site; null for 28E's (grown here). */
export function grown02Jobs(silkSites, variant) {
  if (!['b', 'd', 'e', 'f', 'g', 'g2', 'g4', 'g5'].includes(variant)) return null
  const T = TENDENCIES.silk
  return silkSites.map(({ pair, seed }) => {
    const reach = pair.d * T.reach - pair.a.radius * 0.75
    // Its course turns, so its chord is shorter than its length: about 0.8 of it.
    return { key: { b: 'grownB', d: 'grownD', e: 'grownE', f: 'grownF', g: 'grownG', g2: 'grownG2', g4: 'grownG4', g5: 'grownG5' }[variant], seed, length: clamp(reach / (0.8 * GROWN02.scale), 6, 11) }
  })
}

/**
 * M4: where 02 is aimed from its colony, along where the commons' cue has actually passed (its slow record,
 * `passage`, as the lifecycles laid it before arrival): of the headings within 70 degrees of the next colony's,
 * the one along which most cue has passed over the length 02 reaches. Composition, read once: 02 grows along the
 * cue's habitual path from its colony (the air's own waves bend it away from the straight line to the next
 * colony). Nothing in the simulation reads it.
 */
export function aimAlongPassage(commons, { a, b, d }, { avoid = null } = {}) {
  const R = commons.K.passageRes
  const size = commons.world.size
  const at = (x, z) => {
    const gx = Math.round((x / size + 0.5) * R - 0.5)
    const gz = Math.round((z / size + 0.5) * R - 0.5)
    return gx < 0 || gz < 0 || gx >= R || gz >= R ? 0 : commons.passage[gz * R + gx]
  }
  const toward = Math.atan2(b.z - a.z, b.x - a.x)
  const reach = d * TENDENCIES.silk.reach
  let best = toward
  let most = -1
  for (let deg = -70; deg <= 70; deg += 5) {
    const h = toward + (deg * Math.PI) / 180
    const root = [a.x + Math.cos(h) * a.radius * 0.75, a.z + Math.sin(h) * a.radius * 0.75]
    // Study 34 (`avoid`, M5R): not across another colony's body, nor within 1.5 m of its edge (02's own half-width
    // and spread).
    if (avoid) {
      let crosses = false
      for (let s = 0.5; s <= reach && !crosses; s += 0.5) {
        const x = root[0] + Math.cos(h) * s
        const z = root[1] + Math.sin(h) * s
        crosses = avoid.some((o) => o.index !== a.index && o.index !== b.index && Math.hypot(o.x - x, o.z - z) < o.radius + 1.5)
      }
      if (crosses) continue
    }
    let sum = 0
    for (let s = 0.5; s <= reach; s += 0.5) sum += at(root[0] + Math.cos(h) * s, root[1] + Math.sin(h) * s)
    // (A little in favour of the next colony's heading, where the record is even.)
    sum *= 1 - 0.15 * Math.abs(deg / 70)
    if (sum > most) {
      most = sum
      best = h
    }
  }
  return [Math.cos(best), Math.sin(best)]
}

/** 02's forms at its places: films (with the colony's film) and D's structure (with its tension material). */
export function grown02Forms(world, silkSites, variant, grown = null, aims = null) {
  const support = (x, z) => Math.max(world.groundY(...world.toUV(x, z)), world.waterY)
  const forms = []
  silkSites.forEach(({ pair }, site) => {
    if (variant === '28e') {
      const s = silkBetween(world, pair)
      forms.push({ kind: 'film', site, geometry: s.film, look: null })
      return
    }
    const g = grown?.[site]
    if (!g) return
    const { a, b, d } = pair
    // (M4: aimed along where the cue has passed, if given; toward the next colony otherwise.)
    const dir = aims?.[site] ?? [(b.x - a.x) / d, (b.z - a.z) / d]
    const root = [a.x + dir[0] * a.radius * 0.75, 0, a.z + dir[1] * a.radius * 0.75]
    const tip = g.grown.tip
    const turn = Math.atan2(dir[1], dir[0]) - Math.atan2(tip[2], tip[0])
    const at = { scale: GROWN02.scale, turn, lift: support }
    for (const [part, kind] of [['frills', 'film'], ['membrane', 'film'], ['structure', 'tension']]) {
      if (g[part]) forms.push({ kind, site, geometry: place(g[part].clone(), root, at), look: kind === 'film' ? GROWN02.look : null })
    }
  })
  return { forms, met: forms.filter((f) => f.kind === 'film').map((f) => metOf(f.geometry)) }
}
