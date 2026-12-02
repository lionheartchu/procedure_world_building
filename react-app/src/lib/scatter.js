/**
 * The scatter system: where the colony forms, and how it organises itself.
 *
 * The first passes scattered each language on its own over all suitable
 * ground. Every rule held, and the result still read as props: many forms of
 * similar size, evenly spread, each standing alone. This version forms
 * *colonies* instead:
 *
 *     world data (worldData.js)
 *       -> site potential: dry ground near water, gentle, with a record, in
 *          the colony field
 *       -> colony sites that gather: the strongest place first, then sites
 *          drawn toward established colonies (offshoots, younger and
 *          smaller), with now and then a separate group
 *       -> per colony, in order:
 *            one anchor membrane at the site
 *            smaller veils on suitable ground nearby, smaller further out
 *            structure: ribs in the anchor, strands toward the others, and
 *              one crossing where a hollow or water lies within reach
 *            residue around every base, along the trace running downhill,
 *              and one heap where the record is thickest
 *       -> instance descriptors -> form builders (traceForms.js)
 *
 * Nothing grows outside a colony. Each language's per-point rules are
 * unchanged: they now decide where *inside* a colony a member may stand.
 *
 * Placement is deterministic: each colony draws from its own seeded stream.
 */

import { mulberry32 } from './noise'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-6))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, t) => a + (b - a) * t

/* --- rule vocabulary ----------------------------------------------------- */

/**
 * A rule reads one channel and returns 0..1. `edge` may be a number or a
 * function of the layer's params, so a slider can move a threshold without
 * the rule itself changing. `soft` is the half-width of the blend either side
 * of the edge: rules are gradients, not cliffs.
 */
const above = (channel, edge, soft, why) => ({ kind: 'above', channel, edge, soft, why })
const below = (channel, edge, soft, why) => ({ kind: 'below', channel, edge, soft, why })
const band = (channel, lo, hi, soft, why) => ({ kind: 'band', channel, lo, hi, soft, why })

const resolve = (value, params) => (typeof value === 'function' ? value(params) : value)

function evaluate(rule, d, params) {
  const v = d[rule.channel]
  if (rule.kind === 'above') {
    const e = resolve(rule.edge, params)
    return smoothstep(e - rule.soft, e + rule.soft, v)
  }
  if (rule.kind === 'below') {
    const e = resolve(rule.edge, params)
    return 1 - smoothstep(e - rule.soft, e + rule.soft, v)
  }
  const lo = resolve(rule.lo, params)
  const hi = resolve(rule.hi, params)
  return smoothstep(lo - rule.soft, lo + rule.soft, v) * (1 - smoothstep(hi - rule.soft, hi + rule.soft, v))
}

const UNITS = { slope: '°', shore: 'u', depth: 'u' }
const fmt = (channel, v) => {
  const unit = UNITS[channel] ?? ''
  const digits = unit === '°' ? 0 : Math.abs(v) < 1 ? 2 : 1
  return `${Number(v).toFixed(digits)}${unit}`
}

/** One readable line per rule, with the current slider values filled in. */
export function describeRule(rule, params) {
  if (rule.kind === 'above') return `${rule.channel} > ${fmt(rule.channel, resolve(rule.edge, params))}`
  if (rule.kind === 'below') return `${rule.channel} < ${fmt(rule.channel, resolve(rule.edge, params))}`
  return `${rule.channel} ${fmt(rule.channel, resolve(rule.lo, params))} … ${fmt(rule.channel, resolve(rule.hi, params))}`
}

/* --- internal protocol ---------------------------------------------------- */

/**
 * Tuned once, not exposed: the panel prints every rule and leaves only design
 * controls adjustable.
 */
const PROTOCOL = {
  /** Share of the world the colony field leaves empty (it is ranked). */
  quiet: 0.35,
  /** How far inland of the waterline the wet margin extends, world units. */
  bloomReach: 2.2,
  /** Trace Beads are an accent: a fixed flow threshold. */
  beadThreshold: 0.3,
}

/**
 * Design params with the internal protocol filled in. Accumulation is one
 * control standing for things that only make sense together: residue settles
 * on thinner record, heaps grow taller, trails run further.
 */
export function withProtocol(params) {
  const accumulation = params.shardAccumulation ?? 0.5
  return {
    ...PROTOCOL,
    ...params,
    shardAccumulation: accumulation,
    shardThreshold: 0.7 - 0.45 * accumulation,
  }
}

/* --- protocols ----------------------------------------------------------- */

/**
 * The layers. Three are the scatter languages; Trace Beads is a small accent
 * shown only with the whole colony. `rules` are per point: inside a colony
 * they decide where a member may stand, and over the whole world they draw
 * the suitability map.
 */
export const LAYERS = [
  {
    id: 'bridgework',
    label: 'Bridgework',
    role: 'Structural support',
    summary: 'Structure inside each colony: ribs in its anchor membrane, strands reaching toward its other forms, and a crossing where the world offers one.',
    protocol: 'Structure first stiffens the anchor membrane with ribs, then reaches toward the colony’s other forms — not always arriving — and, where a hollow or water lies within reach, crosses it once. Every footing must be dry and stable.',
    varies: 'Ribs, strands and the crossing from Amount and the colony’s maturity · strands peak off-centre and may end in the air · a crossing carries a film, and a small membrane at its far footing',
    rules: [
      above('depth', 0.06, 0.05, 'footing stands clear of the water'),
      below('slope', 16, 5, 'no footing on a cliff'),
    ],
    colony: 1,
  },
  {
    id: 'bloom',
    label: 'Membrane Bloom',
    role: 'Soft surface / growth',
    summary: 'One large anchor membrane per colony, with smaller veils gathered around it.',
    protocol: 'Each colony grows from one anchor membrane at its strongest point. Smaller veils follow on suitable ground nearby — the wet margin, gentle slopes, gathered trace — smaller the further out they stand.',
    varies: 'Anchor size from the colony’s maturity · veils shrink with distance from it and lean with the colony toward the water · openness from distance to the water: wet skins at the waterline, lace further up',
    rules: [
      band('shore', -0.3, (p) => p.bloomReach, 0.3, 'the wet margin'),
      below('slope', 20, 6, 'sheets cannot stand on steep ground'),
      above('trace', 0.2, 0.12, 'something has gathered here'),
    ],
    colony: 1,
    prefer: (d) => 0.55 + 0.45 * d.hollow,
  },
  {
    id: 'shard',
    label: 'Shard / Residue',
    role: 'Sediment / fragment',
    summary: 'Material caught around bases, laid along the trace downhill, and one heap where the record is thickest.',
    protocol: 'Residue gathers where forms stand and where material moved: banked around every base, laid along the trace running downhill from the anchor, and in one heap at the colony’s thickest record.',
    varies: 'How much from trace and Amount · trails, heaps and fine grains from Accumulation · plates lie along the flow, partly buried',
    rules: [
      above('trace', (p) => p.shardThreshold, 0.1, 'enough sediment settled'),
      below('slope', 24, 6, 'fragments slide off steep faces'),
      above('depth', -0.45, 0.15, 'dry or shallow enough to be seen'),
    ],
    colony: 0.6,
  },
  {
    id: 'bead',
    label: 'Trace Beads',
    role: 'Active trace',
    accent: true,
    summary: 'A small accent: bead trails on live channels near the colonies.',
    protocol: 'Where traces are still being made: short bead trails running downhill along the live flow channels.',
    varies: 'Trail length and bead size from flow · the only mint in the scene',
    rules: [
      above('flow', (p) => p.beadThreshold, 0.08, 'material is moving here'),
      above('depth', -0.12, 0.08, 'at the surface'),
    ],
    colony: 0.35,
  },
]

const LAYER_BY_ID = Object.fromEntries(LAYERS.map((layer) => [layer.id, layer]))

/** The colony field as a gate, for the suitability map. */
function colonyGate(d, params, weight) {
  if (weight <= 0 || params.quiet <= 0) return 1
  return Math.pow(smoothstep(params.quiet - 0.06, params.quiet + 0.06, d.colony), weight)
}

/** A layer's own rules at one point, 0..1 — where a member may stand. */
function fits(layer, d, params) {
  let s = 1
  for (const rule of layer.rules) {
    s *= evaluate(rule, d, params)
    if (s <= 0) return 0
  }
  return layer.prefer ? s * layer.prefer(d, params) : s
}

/** The membrane rules alone at one point (lib/lifecycle.js reads them). */
export function bloomFits(d, params) {
  return fits(LAYER_BY_ID.bloom, d, params)
}

/** A layer's rules times the colony field: what the suitability map shows. */
export function suitability(layer, d, params) {
  return colonyGate(d, params, layer.colony) * fits(layer, d, params)
}

/** Suitability of one layer over the whole field, for the map. */
export function suitabilityGrid(world, layerId, design, res = world.res) {
  const params = withProtocol(design)
  const layer = LAYER_BY_ID[layerId]
  const grid = new Float32Array(res * res)
  const d = {}
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      world.sample((i + 0.5) / res, (j + 0.5) / res, d)
      grid[j * res + i] = suitability(layer, d, params)
    }
  }
  return grid
}

/* --- helpers ------------------------------------------------------------- */

function sampleAt(world, x, z, out = {}) {
  const [u, v] = world.toUV(x, z)
  return world.sample(u, v, out)
}

function surfaceAt(world, x, z) {
  const [u, v] = world.toUV(x, z)
  return world.surface(u, v)
}

const groundAt = (world, x, z) => world.groundY(...world.toUV(x, z))

const inBounds = (world, x, z, margin) => {
  const h = world.size / 2 - margin
  return x > -h && x < h && z > -h && z < h
}

/** A point in a disc, area-uniform. */
function inDisc(random, x, z, rMin, rMax) {
  const angle = random() * Math.PI * 2
  const r = Math.sqrt(lerp((rMin / rMax) ** 2, 1, random())) * rMax
  return [x + Math.cos(angle) * r, z + Math.sin(angle) * r, r]
}

/**
 * Footprints claimed by placed forms, so members of a colony never stand on
 * top of each other.
 */
class Claims {
  constructor() {
    this.items = []
  }

  add(x, z, r) {
    this.items.push(x, z, r)
  }

  clear(x, z, r) {
    const a = this.items
    for (let k = 0; k < a.length; k += 3) {
      const dx = a[k] - x
      const dz = a[k + 1] - z
      const rr = a[k + 2] + r
      if (dx * dx + dz * dz < rr * rr) return false
    }
    return true
  }
}

/* --- colony sites -------------------------------------------------------- */

const COLONY = {
  /** At most this many colonies; fewer if the world offers fewer sites. */
  max: 5,
  /**
   * A site must reach this share of the best site's potential: `floor` when
   * it is drawn close to an established colony, up to `apart` when it would
   * begin a group of its own — a new group needs a much better place than
   * joining one does.
   */
  floor: 0.3,
  apart: 0.72,
  /**
   * Gathering. Each established colony draws the next ones toward it: its
   * pull falls off over `reach` world units, in proportion to its own
   * maturity. A site far from every colony keeps `independent` of its
   * potential, so a strong place elsewhere can still start its own group.
   */
  reach: 5.5,
  independent: 0.3,
  /** Centres stay this share of the two colonies' radii apart: tissue may
   *  meet and overlap at the edges, anchors never crowd. */
  spacing: 0.85,
  /**
   * Age. A colony drawn up close to an older one is its offshoot: younger
   * and smaller, by up to `offshoot`. One that began a group of its own
   * began later than the first, by `later`.
   */
  offshoot: 0.45,
  later: 0.25,
  /** Grid the potential is evaluated on. */
  grid: 64,
  /**
   * Depletion (`deplete`, off unless a view asks: the Habitat's D). A
   * colony draws on the record around it, so a site near one keeps less of
   * its potential, falling off over the colony's radius plus `drawn`
   * units. Offshoots still begin near a parent (its pull reaches further
   * than what it draws on), but a group fills its ground and stops, and the
   * next colony begins wherever the ground is still unclaimed.
   */
  drawn: 3,
}

/**
 * Where a colony would begin: dry ground near the water (the wet margin, a
 * little wider), gentle, holding some record, inside the colony field, and
 * sheltered rather than exposed.
 */
function sitePotential(d, params, withField = true) {
  const margin = smoothstep(-0.2, 0.4, d.shore) * (1 - smoothstep(3, 5, d.shore))
  const gentle = 1 - smoothstep(12, 22, d.slope)
  const record = 0.3 + 0.7 * smoothstep(0.1, 0.7, d.trace)
  const field = withField ? smoothstep(params.quiet - 0.1, params.quiet + 0.3, d.colony) : 1
  const shelter = 0.75 + 0.25 * d.hollow
  return margin * gentle * record * field * shelter
}

/**
 * Colonies gather. The first takes the strongest place in the site
 * potential. Every later one is chosen by potential *and* by the pull of the
 * colonies already there, so growth tends to begin near established growth
 * (as matter settles where matter has settled): one strong concentration,
 * smaller offshoots around it, and only occasionally a separate group where
 * the world offers a much better place. Spacing follows the colonies' own
 * sizes, so a small offshoot can sit close to its parent and large colonies
 * keep apart. Nothing is placed by position: change the seed, the history or
 * the landform and the same rules give a different gathering.
 *
 * The potential is blurred first, so a colony starts at a broad strong
 * place rather than a spike.
 *
 * Two options, both off unless a view asks (the Habitat's D):
 *   - `colonyMax`: more colonies than COLONY.max, for a wider world. It is
 *     only a ceiling; the potential's own thresholds decide how many
 *   - `gatherBy: 'land'`: a colony draws others only on its own land. The
 *     matter it sheds settles on the ground around it, and a channel of
 *     open water between two places interrupts that, so a group stays on
 *     the rise it began on, and a place across the water has to be good
 *     enough (`apart`) to begin a group of its own
 */
export function findColonies(world, params) {
  const n = COLONY.grid
  const most = params.colonyMax ?? COLONY.max
  const raw = new Float32Array(n * n)
  const rawNear = new Float32Array(n * n)
  const land = params.gatherBy === 'land' ? new Int32Array(n * n).fill(-1) : null
  const d = {}
  // A colony does not take root in a stream: its site keeps clear of the
  // water veins (they are part of the world it grows in).
  const lines = params.streams ?? []
  const clearOfStreams = (x, z) => {
    let near = Infinity
    for (const sl of lines) for (let k = 0; k < sl.points.length; k += 3) near = Math.min(near, Math.hypot(sl.points[k].x - x, sl.points[k].z - z))
    return smoothstep(1.2, 2.6, near)
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      world.sample((i + 0.5) / n, (j + 0.5) / n, d)
      const x = ((i + 0.5) / n - 0.5) * world.size
      const z = ((j + 0.5) / n - 0.5) * world.size
      const clear = clearOfStreams(x, z)
      raw[j * n + i] = sitePotential(d, params) * clear
      rawNear[j * n + i] = sitePotential(d, params, false) * clear
      if (land && d.depth > 0) land[j * n + i] = 0
    }
  }
  // Land bodies on the same grid: each dry region its own label.
  if (land) {
    let label = 0
    for (let k = 0; k < n * n; k++) {
      if (land[k] !== 0) continue
      label++
      const stack = [k]
      land[k] = label
      while (stack.length) {
        const c = stack.pop()
        const i = c % n
        const j = (c - i) / n
        for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
          if (a < 0 || b < 0 || a >= n || b >= n || land[b * n + a] !== 0) continue
          land[b * n + a] = label
          stack.push(b * n + a)
        }
      }
    }
  }
  const cellOf = (x, z) => {
    const i = Math.min(n - 1, Math.max(0, Math.floor((x / world.size + 0.5) * n)))
    const j = Math.min(n - 1, Math.max(0, Math.floor((z / world.size + 0.5) * n)))
    return j * n + i
  }
  // The land a site belongs to: its own cell's, or (a site at the wet margin)
  // the nearest dry cell's within a cell or two.
  const landOf = (x, z) => {
    const k = cellOf(x, z)
    if (land[k] > 0) return land[k]
    const i = k % n
    const j = (k - i) / n
    for (let r = 1; r <= 2; r++) {
      for (let b = j - r; b <= j + r; b++) {
        for (let a = i - r; a <= i + r; a++) {
          if (a >= 0 && b >= 0 && a < n && b < n && land[b * n + a] > 0) return land[b * n + a]
        }
      }
    }
    return -1
  }
  const potential = blur(raw, n, 2)
  // Near an established colony the colony field no longer decides: the
  // colony has made the ground around it habitable (its matter settles
  // there), so only the ground's own conditions count.
  const potentialNear = blur(rawNear, n, 2)
  let best = 0
  for (let k = 0; k < potential.length; k++) best = Math.max(best, potential[k])
  if (!(best > 0.01)) return []

  const cell = world.size / n
  const colonies = []
  const pull = (x, z) => {
    let p = 0
    const here = land ? landOf(x, z) : 0
    for (const c of colonies) {
      if (land && c.land !== here) continue
      p = Math.max(p, c.maturity * Math.exp(-((Math.hypot(c.x - x, c.z - z) / COLONY.reach) ** 2)))
    }
    return p
  }
  const deplete = params.deplete ?? 0
  const taken = (x, z) => {
    let t = 0
    for (const c of colonies) t += c.maturity * Math.exp(-((Math.hypot(c.x - x, c.z - z) / (c.radius + COLONY.drawn)) ** 2))
    return Math.min(1, t * deplete)
  }
  const tooClose = (x, z, r) => colonies.some((c) => Math.hypot(c.x - x, c.z - z) < COLONY.spacing * (c.radius + r))
  const rejected = new Set()
  while (colonies.length < most) {
    let pick = null
    for (let k = 0; k < potential.length; k++) {
      if (rejected.has(k) || potentialNear[k] < best * COLONY.floor) continue
      const x = ((k % n) + 0.5) * cell - world.size / 2
      const z = (Math.floor(k / n) + 0.5) * cell - world.size / 2
      if (!inBounds(world, x, z, 2)) continue
      const near = pull(x, z)
      const settled = Math.min(1, near / 0.6)
      let here = Math.max(potential[k], potentialNear[k] * settled * 0.9)
      if (deplete) here *= 1 - taken(x, z)
      if (here < best * COLONY.floor) continue
      if (colonies.length && here < best * lerp(COLONY.apart, COLONY.floor, settled)) continue
      const score = here * (COLONY.independent + (1 - COLONY.independent) * near) * (colonies.length ? 1 : 1 / COLONY.independent)
      if (pick && score <= pick.score) continue
      // A newcomer is at most mid-sized, so it may stand closer than two
      // full colonies would.
      if (tooClose(x, z, 2.2)) continue
      pick = { k, x, z, score, strength: Math.min(1, here / best), near }
    }
    if (!pick) break
    // Settling onto dry ground can move a site inland: check where it ends.
    const colony = describeColony(world, pick, colonies.length, colonies[0])
    if (tooClose(colony.x, colony.z, colony.radius)) {
      rejected.add(pick.k)
      continue
    }
    if (land) colony.land = landOf(colony.x, colony.z)
    colonies.push(colony)
  }
  return colonies
}

/**
 * A colony's centre, direction and maturity. Maturity comes mostly from the
 * record around the site, so a longer History makes colonies *older* — larger
 * anchors, more members, more residue — rather than just more numerous.
 */
function describeColony(world, site, index, first) {
  const d = {}
  const e = 0.8
  // Toward the water: down the shore-distance gradient.
  let dx = sampleAt(world, site.x - e, site.z, d).shore - sampleAt(world, site.x + e, site.z, d).shore
  let dz = sampleAt(world, site.x, site.z - e, d).shore - sampleAt(world, site.x, site.z + e, d).shore
  let len = Math.hypot(dx, dz)
  if (len < 1e-4) {
    sampleAt(world, site.x, site.z, d)
    dx = d.downX
    dz = d.downZ
    len = Math.hypot(dx, dz) || 1
  }
  dx /= len
  dz /= len

  // Settle the anchor on dry ground, stepping inland if needed.
  let x = site.x
  let z = site.z
  for (let k = 0; k < 10 && sampleAt(world, x, z, d).depth < 0.1; k++) {
    x -= dx * 0.3
    z -= dz * 0.3
  }

  let trace = 0
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    trace += sampleAt(world, x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4, d).trace
  }
  const record = smoothstep(0.1, 0.7, trace / 12)
  let maturity = clamp01((0.3 + 0.7 * record) * (0.55 + 0.45 * Math.sqrt(site.strength)))
  // An offshoot drawn up close to an older colony is younger than it; one
  // that began on its own keeps its own age. None outgrows the first.
  if (first) {
    const near = Math.min(1, (site.near ?? 0) / Math.max(0.3, first.maturity))
    maturity *= 1 - COLONY.offshoot * near - COLONY.later * (1 - near)
    maturity = Math.min(maturity, first.maturity * 0.92)
  }

  return {
    index,
    x,
    z,
    y: groundAt(world, x, z),
    dir: [dx, dz],
    maturity,
    radius: lerp(1.3, 3, maturity),
    // The most established colonies begin first.
    birth: (1 - maturity) * 0.12,
  }
}

/* --- placement ----------------------------------------------------------- */

/**
 * Find the colonies, then grow each one.
 *
 * @returns {{ colonies: object[], layers: Record<string, { instances: object[], stats: object }> }}
 */
export function placeScatter(world, design) {
  const params = withProtocol(design)
  const colonies = findColonies(world, params)
  const claims = new Claims()
  // Each stream claims its course, so no membrane or residue stands in the
  // water. Structure may still cross it — a strand over a stream is a span.
  for (const sl of params.streams ?? []) {
    for (let k = 0; k < sl.points.length; k += 3) claims.add(sl.points[k].x, sl.points[k].z, sl.width[k] * 1.5)
  }
  const out = { bridgework: [], bloom: [], shard: [], bead: [] }
  for (const colony of colonies) {
    growColony(world, params, colony, claims, out, mulberry32((params.seed | 0) * 7919 + colony.index * 104729 + 1))
  }

  const by = (list, key) => list.filter((i) => i.type === key || i.role === key).length
  return {
    colonies,
    layers: {
      bridgework: {
        instances: out.bridgework,
        stats: {
          count: out.bridgework.length + out.bloom.reduce((s, b) => s + (b.ribs ?? 0), 0),
          ribs: out.bloom.reduce((s, b) => s + (b.ribs ?? 0), 0),
          reaches: by(out.bridgework, 'reach'),
          spans: by(out.bridgework, 'span'),
        },
      },
      bloom: {
        instances: out.bloom,
        stats: { count: out.bloom.length, anchors: by(out.bloom, 'anchor'), secondaries: out.bloom.length - by(out.bloom, 'anchor') },
      },
      shard: {
        instances: out.shard,
        stats: {
          count: out.shard.length,
          plates: out.shard.reduce((s, i) => s + i.plates.length, 0),
          grains: out.shard.reduce((s, i) => s + i.beads.length, 0),
        },
      },
      bead: {
        instances: out.bead,
        stats: { count: out.bead.length, beads: out.bead.reduce((s, i) => s + i.beads.length, 0) },
      },
    },
  }
}

/**
 * One colony, in order: anchor, smaller veils, structure, residue, beads.
 * Hierarchy is built in, not tuned: the anchor's size comes from the
 * colony's maturity, every other member is a fraction of the anchor, and
 * that fraction falls with distance from it.
 */
function growColony(world, params, colony, claims, out, random) {
  const d = {}
  const seed = () => Math.floor(random() * 1e6)
  const { x: cx, z: cz, maturity: M, radius: R, birth: cb } = colony
  // The colony leans toward the water, turned 20–40° along the shore: square
  // on to the water, every anchor faced anyone looking from the water head-on
  // and read as a rounded bell; turned, its asymmetry and curl show.
  const twist = (random() < 0.5 ? -1 : 1) * (0.35 + 0.35 * random())
  const Dx = colony.dir[0] * Math.cos(twist) - colony.dir[1] * Math.sin(twist)
  const Dz = colony.dir[0] * Math.sin(twist) + colony.dir[1] * Math.cos(twist)
  const bases = []

  // 1. The anchor membrane, at the site: one continuous frill whose crests
  // multiply as the colony matures, its base line running across the lean.
  sampleAt(world, cx, cz, d)
  const p = surfaceAt(world, cx, cz)
  const H = lerp(1.4, 2.5, M) * (0.9 + 0.2 * random())
  const crests = 2 + (M > 0.6 ? 1 : 0)
  const width = H * (0.55 + 0.4 * crests)
  const anchor = {
    role: 'anchor',
    colony: colony.index,
    p: [p.x, p.y, p.z],
    lean: Math.atan2(Dz, Dx),
    height: H,
    crests,
    width,
    // The anchor is a fuller skin than its satellites: lace across a sheet
    // this large read as dense spotting, not as openness.
    openness: 0.15 + 0.4 * smoothstep(-0.1, params.bloomReach, d.shore),
    glow: Math.pow(d.flow, 1.5) * 0.7,
    maturity: M,
    // Bridgework merging into the membrane: ribs along it.
    ribs: params.bridgeAmount > 0.12 ? (params.bridgeAmount > 0.75 && M > 0.7 ? 2 : 1) : 0,
    birth: cb + 0.22,
    seed: seed(),
  }
  out.bloom.push(anchor)
  // The frill claims its whole base line, not just its centre.
  for (const f of [-0.4, 0, 0.4]) claims.add(cx - Dz * width * f, cz + Dx * width * f, 0.35 * H)
  bases.push({ x: cx, z: cz, r: 0.2 + 0.12 * H, weight: 1 })

  // 2. Smaller veils on suitable ground nearby. The first colony, the one
  // the others gathered around, has grown the fullest body.
  const bloomLayer = LAYER_BY_ID.bloom
  const want = Math.round(lerp(0.5, 5, params.bloomAmount) * (0.35 + 0.65 * M) * (colony.index === 0 ? 1.5 : 1))
  const candidates = []
  for (let k = 0; k < 80; k++) {
    const [x, z, r] = inDisc(random, cx, cz, 0.35 * H + 0.5, R)
    if (!inBounds(world, x, z, 0.6)) continue
    const s = fits(bloomLayer, sampleAt(world, x, z, d), params)
    if (s > 0.2) candidates.push({ x, z, r, score: s * (1 - 0.45 * (r / R)) * (0.8 + 0.4 * random()) })
  }
  candidates.sort((a, b) => b.score - a.score)
  const secondaries = []
  for (const c of candidates) {
    if (secondaries.length >= want) break
    const h = H * lerp(0.48, 0.2, c.r / R) * (0.85 + 0.3 * random())
    if (!claims.clear(c.x, c.z, 0.25 + 0.25 * h)) continue
    const s = surfaceAt(world, c.x, c.z)
    sampleAt(world, c.x, c.z, d)
    // Lean with the colony toward the water, fanning slightly outward.
    const ox = (c.x - cx) / c.r
    const oz = (c.z - cz) / c.r
    const lx = Dx * 0.65 + ox * 0.35 + d.downX * 0.15
    const lz = Dz * 0.65 + oz * 0.35 + d.downZ * 0.15
    const veil = {
      role: 'secondary',
      colony: colony.index,
      p: [s.x, s.y, s.z],
      lean: Math.atan2(lz, lx),
      height: h,
      // Two crests only for the largest, most established satellites: small
      // two-crested frills came out squat, like boxes.
      crests: h > 0.42 * H && M > 0.75 ? 2 : 1,
      width: h * (h > 0.42 * H && M > 0.75 ? 1.4 : 0.85),
      openness: 0.25 + 0.75 * smoothstep(-0.1, params.bloomReach, d.shore),
      glow: Math.pow(d.flow, 1.5) * 0.7,
      maturity: M * (1 - 0.4 * (c.r / R)),
      ribs: 0,
      // The colony grows outward from its anchor.
      birth: cb + 0.32 + 0.14 * (c.r / R),
      seed: seed(),
      distance: c.r,
    }
    secondaries.push(veil)
    out.bloom.push(veil)
    claims.add(c.x, c.z, 0.2 + 0.25 * h)
    bases.push({ x: c.x, z: c.z, r: 0.12 + 0.1 * h, weight: 0.45 })
  }

  // 3. Structure.
  if (params.bridgeAmount > 0) {
    // Strands from the anchor toward its largest neighbours. Not all arrive.
    const reaches = Math.min(secondaries.length, Math.round(params.bridgeAmount * 2.4 * (0.4 + 0.6 * M)))
    const targets = [...secondaries].sort((a, b) => b.height - a.height).slice(0, reaches)
    targets.forEach((t, k) => {
      const ux = t.p[0] - cx
      const uz = t.p[2] - cz
      const len = Math.hypot(ux, uz)
      const start = 0.12 + 0.08 * H
      const ax = cx + (ux / len) * start
      const az = cz + (uz / len) * start
      const bx = t.p[0] - (ux / len) * 0.1
      const bz = t.p[2] - (uz / len) * 0.1
      const grounded = random() < 0.6
      out.bridgework.push({
        type: 'reach',
        colony: colony.index,
        a: [ax, groundAt(world, ax, az), az],
        b: [bx, groundAt(world, bx, bz), bz],
        len: Math.hypot(bx - ax, bz - az),
        arch: Math.hypot(bx - ax, bz - az) * (0.28 + 0.14 * random()),
        grounded,
        end: grounded ? 1 : 0.5 + 0.25 * random(),
        maturity: M,
        birth: cb + 0.48 + 0.05 * k,
        seed: seed(),
      })
    })

    // One crossing, where the world offers it.
    if (params.bridgeAmount > 0.45) {
      // The anchor frill's base line, which a crossing may not pass through.
      const frill = [cx + Dz * width * 0.5, cz - Dx * width * 0.5, cx - Dz * width * 0.5, cz + Dx * width * 0.5]
      const span = findCrossing(world, params, colony, claims, random, frill)
      if (span) {
        out.bridgework.push({ ...span, colony: colony.index, maturity: M, birth: cb + 0.55, seed: seed() })
        claims.add(span.a[0], span.a[2], 0.5)
        claims.add(span.b[0], span.b[2], 0.5)
        bases.push({ x: span.a[0], z: span.a[2], r: 0.18, weight: 0.4 })
        bases.push({ x: span.b[0], z: span.b[2], r: 0.18, weight: 0.4 })
        // A small membrane at the far footing: the crossing lands in growth.
        const fb = sampleAt(world, span.b[0], span.b[2], d)
        if (fits(bloomLayer, fb, params) > 0.1) {
          out.bloom.push({
            role: 'footing',
            colony: colony.index,
            p: span.b,
            lean: Math.atan2(span.b[2] - span.a[2], span.b[0] - span.a[0]),
            height: H * 0.28,
            crests: 1,
            width: H * 0.24,
            openness: 0.6,
            glow: 0,
            maturity: M * 0.6,
            ribs: 0,
            birth: cb + 0.72,
            seed: seed(),
          })
        }
      }
    }
  }

  // 4. Residue.
  gatherResidue(world, params, colony, bases, claims, out, random)

  // 5. A trace bead trail or two on the live channels nearby.
  traceBeads(world, params, colony, out, random)
}

/* --- Bridgework: one crossing ------------------------------------------- */

const SPAN_MIN = 2.4
const SPAN_SAMPLES = 20

/**
 * The ground between two footings: how far it dips below the lower foot
 * (the hollow being crossed), how much of it is water, and how far it rises
 * above the straight line (a hill in the way).
 */
function profile(world, ax, az, bx, bz) {
  const ya = groundAt(world, ax, az)
  const yb = groundAt(world, bx, bz)
  const d = {}
  let lowest = Infinity
  let rise = 0
  let wet = 0
  for (let k = 1; k < SPAN_SAMPLES; k++) {
    const t = k / SPAN_SAMPLES
    const x = lerp(ax, bx, t)
    const z = lerp(az, bz, t)
    const y = groundAt(world, x, z)
    if (t > 0.15 && t < 0.85) lowest = Math.min(lowest, y)
    rise = Math.max(rise, y - lerp(ya, yb, t))
    if (sampleAt(world, x, z, d).depth < 0) wet++
  }
  return { ya, yb, gap: Math.min(ya, yb) - lowest, rise, wet: wet / (SPAN_SAMPLES - 1) }
}

/**
 * The colony's one crossing: a footing inside the colony, the other across a
 * real dip or water within reach. A crossing over nothing is not a bridge;
 * the dip is measured against the relief so the rule holds on any landform.
 */
function findCrossing(world, params, colony, claims, random, frill) {
  const layer = LAYER_BY_ID.bridgework
  const reach = Math.max(SPAN_MIN + 0.4, params.bridgeReach)
  const relief = Math.max(0.2, world.elevation)
  const d = {}
  let best = null
  for (let k = 0; k < 48; k++) {
    const [ax, az] = inDisc(random, colony.x, colony.z, 0.6, colony.radius)
    // Footings may sit close to other members: their tissue merges anyway.
    if (!inBounds(world, ax, az, 0.8) || !claims.clear(ax, az, 0.2)) continue
    const sa = fits(layer, sampleAt(world, ax, az, d), params)
    if (sa < 0.3) continue
    for (let attempt = 0; attempt < 14; attempt++) {
      const angle = random() * Math.PI * 2
      const len = lerp(SPAN_MIN, reach, Math.pow(random(), 0.8))
      const bx = ax + Math.cos(angle) * len
      const bz = az + Math.sin(angle) * len
      if (!inBounds(world, bx, bz, 0.8) || !claims.clear(bx, bz, 0.2)) continue
      const sb = fits(layer, sampleAt(world, bx, bz, d), params)
      if (sb < 0.3) continue
      // Never through the anchor's frill.
      if (segmentGap(ax, az, bx, bz, ...frill) < 0.6) continue
      const g = profile(world, ax, az, bx, bz)
      if (g.rise > 0.3 * len) continue
      const crossing = Math.max(smoothstep(0.03 * relief, 0.2 * relief, g.gap), g.wet > 0.1 ? 0.75 + 0.25 * g.wet : 0)
      const score = sa * sb * crossing * (0.75 + 0.25 * random())
      if (score > 0.05 && (!best || score > best.score)) best = { ax, az, bx, bz, len, g, score }
    }
  }
  if (!best) return null

  const { ax, az, bx, bz, len, g } = best
  // Arch: a share of the span, raised to clear the ground across its middle.
  let arch = len * 0.18
  for (let k = 1; k < SPAN_SAMPLES; k++) {
    const t = k / SPAN_SAMPLES
    if (t < 0.2 || t > 0.8) continue
    const y = groundAt(world, lerp(ax, bx, t), lerp(az, bz, t))
    arch = Math.max(arch, (y - lerp(g.ya, g.yb, t) + 0.3) / Math.pow(Math.sin(Math.PI * t), 0.8))
  }
  return {
    type: 'span',
    a: [ax, g.ya, az],
    b: [bx, g.yb, bz],
    len,
    arch: Math.min(arch, len * 0.32),
    gap: g.gap,
  }
}

/** Shortest distance between two segments, 0 if they cross. */
function segmentGap(ax, az, bx, bz, cx, cz, dx, dz) {
  const side = (ox, oz, px, pz, qx, qz) => (px - ox) * (qz - oz) - (pz - oz) * (qx - ox)
  const d1 = side(cx, cz, dx, dz, ax, az)
  const d2 = side(cx, cz, dx, dz, bx, bz)
  const d3 = side(ax, az, bx, bz, cx, cz)
  const d4 = side(ax, az, bx, bz, dx, dz)
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0
  return Math.min(
    pointSegment(ax, az, cx, cz, dx, dz),
    pointSegment(bx, bz, cx, cz, dx, dz),
    pointSegment(cx, cz, ax, az, bx, bz),
    pointSegment(dx, dz, ax, az, bx, bz),
  )
}

function pointSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax
  const vz = bz - az
  const t = clamp01(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))
  return Math.hypot(px - ax - vx * t, pz - az - vz * t)
}

/* --- Shard / Residue: accumulation -------------------------------------- */

/**
 * Residue is accumulation, not a population of objects:
 *
 *   around bases  plates banked against each base on its upstream side,
 *                 raised end resting on it, with fine grains between —
 *                 the most at the anchor
 *   along trace   a trail laid down the gradient from the anchor, thinning
 *                 as it goes, until the water or a steep face stops it
 *   one heap      at the thickest record in or near the colony
 *
 * Plates on a trail or in the heap must pass every residue rule where they
 * land. Material *caught by a form* need not: it only needs ground it can
 * lie on (not steep, not deep under water), and the record there decides
 * how much of it there is rather than whether there is any.
 */
function gatherResidue(world, params, colony, bases, claims, out, random) {
  const layer = LAYER_BY_ID.shard
  const amount = params.shardAmount
  const acc = params.shardAccumulation
  if (amount <= 0) return
  const d = {}
  const at = {}
  const cb = colony.birth

  const [, slopeRule, depthRule] = layer.rules
  const ground = (q) => evaluate(slopeRule, q, params) * evaluate(depthRule, q, params)
  const plate = (x, z, dirX, dirZ, len, dip, lift, order, caught = false) => {
    const [u, v] = world.toUV(x, z)
    world.sample(u, v, at)
    if ((caught ? ground(at) : fits(layer, at, params)) < 0.15) return null
    return {
      x,
      y: world.groundY(u, v),
      z,
      dirX,
      dirZ,
      len,
      width: len * (0.3 + 0.2 * random()),
      dip,
      roll: (random() - 0.5) * 0.35,
      lift,
      submerged: clamp01(-at.depth / 0.45),
      order,
      seed: Math.floor(random() * 1e6),
    }
  }
  const grain = (x, z, order, size = 1) => {
    const r = (0.012 + 0.02 * random() * random()) * size
    return { x, y: groundAt(world, x, z) + r * 0.4, z, r, order }
  }

  // Around every base.
  for (const base of bases) {
    sampleAt(world, base.x, base.z, d)
    if (ground(d) < 0.1) continue
    const upstream = Math.atan2(-d.downZ, -d.downX)
    const plates = []
    const beads = []
    // Fewer plates than grains: most of what a base catches is fine material,
    // which the colony's tissue shows as crust; plates are the coarse part.
    const n = Math.round(amount * 14 * base.weight * (0.45 + 0.55 * d.trace) * (0.6 + 0.8 * acc))
    for (let k = 0; k < n; k++) {
      const phi = upstream + (random() - 0.5) * 2.6
      const dist = base.r + 0.04 + random() * 0.22 * (1 + acc)
      const p = plate(
        base.x + Math.cos(phi) * dist,
        base.z + Math.sin(phi) * dist,
        -Math.cos(phi),
        -Math.sin(phi),
        (0.12 + 0.18 * d.trace) * (0.7 + 0.6 * random()),
        0.3 + 0.3 * random(),
        0,
        k / Math.max(1, n),
        true,
      )
      if (p) plates.push(p)
    }
    const m = Math.round(amount * 50 * base.weight * (0.3 + 0.7 * d.trace) * (0.5 + acc))
    for (let k = 0; k < m; k++) {
      const [x, z] = inDisc(random, base.x, base.z, base.r, base.r + 0.5)
      beads.push(grain(x, z, random()))
    }
    if (plates.length || beads.length) {
      out.shard.push({ kind: 'base', colony: colony.index, center: [base.x, groundAt(world, base.x, base.z), base.z], radius: base.r + 0.45, plates, beads, birth: cb + 0.16 + 0.06 * random() })
    }
  }

  // Along the trace, downhill from the anchor.
  {
    sampleAt(world, colony.x, colony.z, d)
    let x = colony.x + d.downX * (0.3 + bases[0].r)
    let z = colony.z + d.downZ * (0.3 + bases[0].r)
    const length = (1.2 + 2.6 * acc) * (0.5 + 0.5 * colony.maturity)
    const plates = []
    const beads = []
    const path = []
    for (let s = 0; s < length; s += 0.22) {
      if (!inBounds(world, x, z, 0.4)) break
      sampleAt(world, x, z, d)
      if (d.depth < -0.4) break
      path.push([x, z, 1 - s / length])
      const fade = 1 - s / length
      if (random() < amount * 0.9 && d.trace > params.shardThreshold * 0.7) {
        const turn = (random() - 0.5) * 0.8
        const p = plate(
          x + (random() - 0.5) * 0.12,
          z + (random() - 0.5) * 0.12,
          d.downX * Math.cos(turn) - d.downZ * Math.sin(turn),
          d.downX * Math.sin(turn) + d.downZ * Math.cos(turn),
          0.08 + 0.2 * fade * (0.7 + 0.6 * random()),
          0.15 + 0.2 * random(),
          0,
          s / length,
        )
        if (p) plates.push(p)
      }
      const g = Math.round((1 + 2 * acc) * fade * amount * 2 * random())
      for (let k = 0; k < g; k++) beads.push(grain(x + (random() - 0.5) * 0.25, z + (random() - 0.5) * 0.25, s / length, 0.5 + 0.5 * fade))
      const wobble = (random() - 0.5) * 0.5
      x += (d.downX * Math.cos(wobble) - d.downZ * Math.sin(wobble)) * 0.22
      z += (d.downX * Math.sin(wobble) + d.downZ * Math.cos(wobble)) * 0.22
    }
    if (plates.length || beads.length) {
      out.shard.push({ kind: 'trail', colony: colony.index, center: [colony.x, colony.y, colony.z], path, plates, beads, birth: cb + 0.04 })
    }
  }

  // One heap at the thickest record in or near the colony.
  if (amount > 0.2) {
    let best = null
    for (let k = 0; k < 40; k++) {
      // Inside the colony, so the heap lies in its tissue rather than apart.
      const [x, z] = inDisc(random, colony.x, colony.z, 0.9, colony.radius + 0.3)
      if (!inBounds(world, x, z, 0.6) || !claims.clear(x, z, 0.3)) continue
      sampleAt(world, x, z, d)
      if (fits(layer, d, params) < 0.3) continue
      if (!best || d.trace > best.trace) best = { x, z, trace: d.trace, downX: d.downX, downZ: d.downZ }
    }
    if (best && best.trace > params.shardThreshold + 0.05) {
      const { x, z, trace } = best
      const radius = 0.25 + 0.25 * acc
      const dirX = best.downX || 1
      const dirZ = best.downZ || 0
      const plates = []
      const n = Math.round((8 + 18 * acc) * amount * (0.5 + 0.5 * trace))
      for (let k = 0; k < n; k++) {
        const [px, pz, r] = inDisc(random, x, z, 0, radius)
        const turn = (random() - 0.5) * 0.9
        const p = plate(
          px,
          pz,
          dirX * Math.cos(turn) - dirZ * Math.sin(turn),
          dirX * Math.sin(turn) + dirZ * Math.cos(turn),
          (0.16 + 0.26 * trace) * (0.7 + 0.6 * random()),
          random() < 0.12 ? 0.45 + 0.25 * random() : 0.15 + 0.3 * random(),
          // A heap, not a scatter: plates nearer the middle sit higher.
          (1 - r / radius) * (0.04 + 0.08 * acc),
          k / n,
        )
        if (p) plates.push(p)
      }
      const beads = []
      for (let k = 0; k < Math.round(amount * 24 * acc); k++) {
        const [bx, bz] = inDisc(random, x, z, 0, radius + 0.3)
        beads.push(grain(bx, bz, random()))
      }
      if (plates.length) {
        out.shard.push({ kind: 'heap', colony: colony.index, center: [x, groundAt(world, x, z), z], radius: radius + 0.3, plates, beads, birth: cb + 0.2 })
        claims.add(x, z, radius)
      }
    }
  }
}

/* --- Trace Beads --------------------------------------------------------- */

/**
 * One or two short bead trails on the liveliest channels in or near the
 * colony, walking downhill one bead per step: the trace still being made.
 */
function traceBeads(world, params, colony, out, random) {
  const layer = LAYER_BY_ID.bead
  const d = {}
  const seeds = []
  for (let k = 0; k < 30; k++) {
    const [x, z] = inDisc(random, colony.x, colony.z, 0.5, colony.radius + 1.2)
    if (!inBounds(world, x, z, 0.6)) continue
    sampleAt(world, x, z, d)
    if (fits(layer, d, params) > 0.3) seeds.push({ x, z, flow: d.flow })
  }
  seeds.sort((a, b) => b.flow - a.flow)
  for (const seed of seeds.slice(0, 2)) {
    const beads = []
    let { x, z } = seed
    const steps = 3 + Math.round(seed.flow * 4)
    for (let k = 0; k < steps; k++) {
      const [u, v] = world.toUV(x, z)
      world.sample(u, v, d)
      if (k > 0 && (d.depth < -0.15 || d.flow < params.beadThreshold * 0.4)) break
      const r = lerp(0.045, 0.018, k / steps)
      beads.push({ x, y: world.groundY(u, v) + r * 0.55, z, r, glow: Math.pow(d.flow, 1.2), order: k / steps })
      const step = 0.2 + 0.06 * random()
      x += d.downX * step
      z += d.downZ * step
      if (!inBounds(world, x, z, 0.3)) break
    }
    if (beads.length >= 2) out.bead.push({ colony: colony.index, beads, birth: colony.birth + 0.02 + random() * 0.08 })
  }
}

/* --- grid helpers -------------------------------------------------------- */

/** Separable box blur, clamped at the edges. */
function blur(src, n, radius) {
  const tmp = new Float32Array(src.length)
  const dst = new Float32Array(src.length)
  const span = radius * 2 + 1
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let s = 0
      for (let k = -radius; k <= radius; k++) s += src[j * n + Math.max(0, Math.min(n - 1, i + k))]
      tmp[j * n + i] = s / span
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let s = 0
      for (let k = -radius; k <= radius; k++) s += tmp[Math.max(0, Math.min(n - 1, j + k)) * n + i]
      dst[j * n + i] = s / span
    }
  }
  return dst
}

/* --- stray residue (the Habitat) ----------------------------------------- */

/**
 * Residue no colony holds: the Habitat's transitional forms between
 * colonies (docs/12-habitat-v0.md). A few small strands of plates and
 * grains, in the residue layer's own grammar and materials, wherever the
 * world itself would leave them — and nowhere because of a path:
 *
 *   - well away from every colony (beyond its radius and a margin), where
 *     nothing gathers matter
 *   - in the tide band, the shallows and the wet margin, where water leaves
 *     what it carries
 *   - where History's record is thick, and on ground the residue's own
 *     slope and depth rules accept
 *
 * The strongest few such places, apart from each other, only those within
 * reach of the best: so a world with no such ground has none. They lie
 * along the shore (across the slope), the coarse plates downhill of the
 * grains. Static, like all placement; nothing reads them.
 */
export function strayResidue(world, scatter, design, { most = 6, apart = 2.8, share = 0.45, outskirts = null } = {}) {
  const params = withProtocol(design)
  const layer = LAYER_BY_ID.shard
  const [, slopeRule, depthRule] = layer.rules
  const random = mulberry32((params.seed | 0) * 6151 + 3)
  const lines = params.streams ?? []
  const d = {}
  const found = []
  const around = []
  const step = 0.5
  for (let z = -world.size / 2 + step; z < world.size / 2; z += step) {
    for (let x = -world.size / 2 + step; x < world.size / 2; x += step) {
      if (!inBounds(world, x, z, 1)) continue
      let away = Infinity
      for (const c of scatter.colonies) away = Math.min(away, Math.hypot(c.x - x, c.z - z) - c.radius)
      if (away < 1.2) continue
      let stream = Infinity
      for (const sl of lines) for (let k = 0; k < sl.points.length; k += 3) stream = Math.min(stream, Math.hypot(sl.points[k].x - x, sl.points[k].z - z))
      if (stream < 1.2) continue
      sampleAt(world, x, z, d)
      const tide = smoothstep(-0.5, -0.1, d.shore) * (1 - smoothstep(0.3, 1.0, d.shore))
      const record = smoothstep(0.35, 0.85, d.trace)
      const ground = evaluate(slopeRule, d, params) * evaluate(depthRule, d, params)
      const score = record * tide * smoothstep(1.2, 3, away) * (0.4 + 0.6 * ground)
      if (score > 0.02) found.push({ x, z, score, downX: d.downX, downZ: d.downZ, trace: d.trace })
      // Study 35 (`outskirts`): the dry ground around a colony as far as its films reach when they settle,
      // `ring` units beyond its edge, where the record need not be thick to hold some.
      if (outskirts) {
        const [r0, r1] = outskirts.ring
        const ring = smoothstep(r0, r0 + 0.8, away) * (1 - smoothstep(r1 - 1.5, r1, away)) * smoothstep(0.1, 0.4, d.shore)
        const near = ring * (0.35 + 0.65 * record) * (0.4 + 0.6 * ground)
        let of = -1
        let best = Infinity
        for (const c of scatter.colonies) {
          const e = Math.hypot(c.x - x, c.z - z) - c.radius
          if (e < best) {
            best = e
            of = c.index
          }
        }
        if (near > 0.02) around.push({ x, z, score: near, downX: d.downX, downZ: d.downZ, trace: d.trace, outskirts: true, of })
      }
    }
  }
  found.sort((a, b) => b.score - a.score)
  const best = found[0]?.score ?? 0
  const picked = []
  for (const f of found) {
    if (picked.length >= most || f.score < best * share) break
    if (picked.some((p) => Math.hypot(p.x - f.x, p.z - f.z) < apart)) continue
    picked.push(f)
  }
  // (Study 35: the outskirts, their own count and spacing, apart from the shore's too. After the shore's, so
  // those are drawn as before.)
  if (outskirts) {
    around.sort((a, b) => b.score - a.score)
    const top = around[0]?.score ?? 0
    let n = 0
    // (At most `each` around any one colony, so they lie around every pocket, not only where the record is thick.)
    const each = new Map()
    for (const f of around) {
      if (n >= outskirts.most || f.score < top * (outskirts.share ?? share)) break
      if ((each.get(f.of) ?? 0) >= (outskirts.each ?? Infinity)) continue
      if (picked.some((p) => Math.hypot(p.x - f.x, p.z - f.z) < outskirts.apart)) continue
      picked.push(f)
      each.set(f.of, (each.get(f.of) ?? 0) + 1)
      n++
    }
  }

  const at = {}
  return picked.map((f, index) => {
    const len = Math.hypot(f.downX, f.downZ) || 1
    const down = [f.downX / len, f.downZ / len]
    const along = [-down[1], down[0]]
    const plates = []
    const beads = []
    const size = Math.max(0.6 + 0.6 * smoothstep(0.35, 0.95, f.trace), f.outskirts ? outskirts.size ?? 0 : 0)
    const reach = 0.35 + 0.45 * random()
    const n = 2 + Math.round(3 * random() * size)
    for (let k = 0; k < n; k++) {
      const t = (random() - 0.5) * 2 * reach
      const x = f.x + along[0] * t + down[0] * (0.05 + 0.15 * random())
      const z = f.z + along[1] * t + down[1] * (0.05 + 0.15 * random())
      const [u, v] = world.toUV(x, z)
      world.sample(u, v, at)
      const turn = (random() - 0.5) * 0.9
      const plen = (0.07 + 0.1 * random()) * size
      plates.push({
        x,
        y: world.groundY(u, v),
        z,
        dirX: down[0] * Math.cos(turn) - down[1] * Math.sin(turn),
        dirZ: down[0] * Math.sin(turn) + down[1] * Math.cos(turn),
        len: plen,
        width: plen * (0.3 + 0.2 * random()),
        dip: 0.15 + 0.3 * random(),
        roll: (random() - 0.5) * 0.35,
        lift: 0,
        submerged: clamp01(-at.depth / 0.45),
        order: k / n,
        seed: Math.floor(random() * 1e6),
      })
    }
    const m = 6 + Math.round(12 * random() * size)
    for (let k = 0; k < m; k++) {
      const t = (random() - 0.5) * 2 * (reach + 0.15)
      const x = f.x + along[0] * t - down[0] * 0.12 * random()
      const z = f.z + along[1] * t - down[1] * 0.12 * random()
      const r = (0.01 + 0.016 * random() * random()) * size
      beads.push({ x, y: groundAt(world, x, z) + r * 0.4, z, r, order: random() })
    }
    return { kind: 'stray', colony: -1, index, center: [f.x, groundAt(world, f.x, f.z), f.z], radius: reach + 0.3, plates, beads, birth: 0 }
  })
}
