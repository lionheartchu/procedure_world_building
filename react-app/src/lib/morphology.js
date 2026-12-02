import * as THREE from 'three'
import { mulberry32 } from './noise'
import { bloomSurfaces, buildBlooms, buildBridgework, FormWriter } from './traceForms'

/**
 * Study 28 (docs/28-morphology-range.md): one colony grammar, four genomes.
 *
 * A colony is grown from the same organs the scatter grows (lib/scatter.js,
 * lib/traceForms.js), described by a genome instead of by the terrain:
 *
 *   - growth centres: how many, how far apart, in what arrangement
 *   - frills from each centre: the existing membrane builder (buildBlooms),
 *     its shape given by the genome: the direction a sheet grows (its rise
 *     from the ground), its extent, how far its base line folds and how
 *     often, how far its rim curls, whether its base cups toward or away
 *     from the centre, how much it fans
 *   - tendrils: the M3S tendrils (ribs up a frill's crest and past its lip,
 *     reaches from a centre), unchanged
 *   - a connective membrane between centres, the one organ added here: a
 *     sheet attached to each centre over some area and otherwise hanging
 *     free, settled under its own weight against its tension (a membrane
 *     relaxed by successive over-relaxation, resting on the ground where it
 *     reaches it). Where centres stand further apart than their
 *     attachments reach, it sags between them and its edge hangs (draped);
 *     where their attachments overlap, it holds up between them and fuses
 *     into one body (accreted)
 *   - cavities: rounded openings where a fused membrane is stretched most,
 *     cut through every sheet they meet (spheres of absence, so they pass
 *     through overlapping layers alike)
 *
 * Seeded: the same seed and genome always grow the same colony. Geometry
 * only; nothing here reads or writes the lifecycle.
 */

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** The study's ground: level, the same under every colony, so a colony can be placed anywhere on it. */
export const GROUND = () => 0

/** The builders' world: this ground, and no water near it. */
export const WORLD = { groundY: (x, z) => GROUND(x, z), toUV: (x, z) => [x, z], waterY: -10 }

/**
 * The four genomes. Every number is a parameter of the same grammar; a
 * range [a, b] is drawn from by the seed.
 */
export const GENOMES = [
  {
    key: 'folded',
    number: '01',
    title: 'Folded / Flared',
    note: 'Upright, cupped, layered folds',
    centres: { count: 1, spacing: 0, layout: 'point' },
    frills: {
      // Two rings round one centre: three tall inner sheets, five outer.
      rings: [
        { count: 3, radius: 0.1, height: [2.8, 3.3], width: [1.0, 1.25] },
        { count: 4, radius: 0.36, height: [1.9, 2.5], width: [1.4, 1.8] },
      ],
      azimuth: 'outward',
      rise: [80, 88],
      curl: [60, 95],
      cup: -0.9,
      flare: 0.45,
      fold: 2.2,
      pleat: 2.0,
      peel: 0.05,
      low: 0.2,
      crests: [1, 2],
      scroll: [0.25, 0.5],
    },
    membrane: null,
    cavities: null,
    tendrils: { ribs: 2, reaches: 2, length: [1.6, 2.2] },
    tint: '#D2D0F6',
    detail: [3, 1.6],
    // Where it stands in the study's two layouts: the board (as the
    // reference's 2 × 2) and the row (side by side, for silhouettes).
    board: [-5.0, -3.4],
    row: -13.6,
  },
  {
    key: 'open',
    number: '02',
    title: 'Unfurled / Open',
    note: 'Broad, low, calm spans',
    centres: { count: 3, spacing: 1.5, layout: 'line' },
    frills: {
      rings: [{ count: 2, radius: 0.15, height: [2.8, 3.6], width: [2.3, 3.0] }],
      azimuth: 'away',
      rise: [42, 56],
      curl: [60, 85],
      cup: 0.12,
      flare: 0.7,
      fold: 0.45,
      pleat: 0.55,
      peel: 0.24,
      low: 0.4,
      crests: [2, 3],
      scroll: [0.15, 0.3],
    },
    membrane: null,
    cavities: null,
    tendrils: { ribs: 0, reaches: 3, length: [2.0, 2.6] },
    // Its crests broad and slow on both sides (the scatter's frills fall steeply on one).
    crest: { rise: 1.8, fall: 1.1 },
    tint: '#CFD6F7',
    detail: [2, 1.4],
    board: [5.2, -3.4],
    row: -4.6,
  },
  {
    key: 'draped',
    number: '03',
    title: 'Draped / Bridging',
    note: 'Hanging spans between growth points',
    centres: { count: 4, spacing: 1.95, layout: 'arc' },
    frills: {
      // Each centre one narrow upright sheet, which the membrane hangs from.
      rings: [{ count: 1, radius: 0, height: [1.9, 2.5], width: [0.65, 0.9] }],
      azimuth: 'front',
      rise: [80, 86],
      curl: [10, 24],
      cup: 0.85,
      flare: 0.3,
      fold: 0.9,
      pleat: 1.3,
      peel: 0.16,
      low: 0.1,
      crests: [1, 1],
      scroll: [0.05, 0.15],
    },
    membrane: { attach: 0.26, dome: 0.1, reach: 1.0, link: 0.85, sag: 0.55, heights: 'frills', skirt: 0.4, ruffle: 5.5, wrinkle: 0.07, feet: 0 },
    cavities: null,
    tendrils: { ribs: 2, reaches: 1, length: [1.6, 2.0] },
    tint: '#D6D0F3',
    detail: [2, 1.4],
    board: [-5.6, 3.6],
    row: 5.0,
  },
  {
    key: 'porous',
    number: '04',
    title: 'Porous / Accreted',
    note: 'Fused lobes, rounded openings',
    centres: { count: 7, spacing: 1.0, layout: 'cluster' },
    frills: {
      // Hood lobes rolling over at three of the outer centres.
      rings: [{ count: 1, radius: 0, height: [0.9, 1.25], width: [0.9, 1.2] }],
      only: 3,
      azimuth: 'away',
      rise: [62, 72],
      curl: [95, 125],
      cup: 0.3,
      flare: 0.4,
      fold: 0.9,
      pleat: 1.5,
      peel: 0.1,
      low: 0.3,
      crests: [1, 2],
      scroll: [0.1, 0.25],
    },
    membrane: { attach: 0.5, dome: 0.45, reach: 1.0, link: 0, sag: 0.45, heights: [0.6, 1.55], skirt: 0, ruffle: 0, wrinkle: 0, feet: 6 },
    cavities: { porosity: 0.9, radius: [0.22, 0.42] },
    tendrils: { ribs: 2, reaches: 1, length: [1.4, 1.9] },
    tint: '#D4CDF2',
    detail: [2, 1.4],
    board: [5.4, 3.6],
    row: 12.6,
  },
]

/**
 * What each genome sets, as rows for the study's table: a label, and the
 * value for a genome as text.
 */
const range = ([a, b], unit = '') => (a === b ? `${a}${unit}` : `${a}–${b}${unit}`)
const frillCount = (g) => {
  const per = g.frills.rings.reduce((s, r) => s + r.count, 0)
  return g.frills.only ? Math.min(g.frills.only, g.centres.count) * per : per * g.centres.count
}
export const GRAMMAR = [
  { label: 'Growth centres', value: (g) => `${g.centres.count} · ${g.centres.layout}` },
  { label: 'Centre spacing', value: (g) => (g.centres.spacing ? `${g.centres.spacing}` : '—') },
  { label: 'Frills', value: (g) => `${frillCount(g)}` },
  { label: 'Growth direction', value: (g) => range(g.frills.rise, '°') },
  { label: 'Extent (length)', value: (g) => range([Math.min(...g.frills.rings.map((r) => r.height[0])), Math.max(...g.frills.rings.map((r) => r.height[1]))]) },
  { label: 'Width', value: (g) => range([Math.min(...g.frills.rings.map((r) => r.width[0])), Math.max(...g.frills.rings.map((r) => r.width[1]))]) },
  { label: 'Fold amplitude', value: (g) => `×${g.frills.fold}` },
  { label: 'Fold frequency', value: (g) => `×${(g.frills.pleat / 0.9).toFixed(1)}` },
  { label: 'Curl at the rim', value: (g) => range(g.frills.curl, '°') },
  { label: 'Base cup', value: (g) => `${g.frills.cup > 0 ? '+' : ''}${g.frills.cup}` },
  { label: 'Connective membrane', value: (g) => (g.membrane ? (g.membrane.attach * 2 >= g.centres.spacing * 0.9 ? 'fused' : 'hanging') : 'none') },
  { label: 'Attachment', value: (g) => (g.membrane ? `${g.membrane.attach}` : '—') },
  { label: 'Sag', value: (g) => (g.membrane ? `${g.membrane.sag}` : '—') },
  { label: 'Hanging edge', value: (g) => (g.membrane?.skirt ? `${g.membrane.skirt}` : '—') },
  { label: 'Cavities', value: (g) => (g.cavities ? `${g.cavities.porosity}` : '—') },
  { label: 'Tendrils', value: (g) => `${g.tendrils.ribs} ribs · ${g.tendrils.reaches} reaches` },
]

/* --- growth centres -------------------------------------------------------- */

function layoutCentres({ count, spacing, layout }, random) {
  if (layout === 'point' || count === 1) return [[0, 0]]
  if (layout === 'line') {
    return Array.from({ length: count }, (_, k) => [(k - (count - 1) / 2) * spacing + (random() - 0.5) * 0.3, (random() - 0.5) * 0.6])
  }
  if (layout === 'arc') {
    const half = ((count - 1) / 2) * spacing
    return Array.from({ length: count }, (_, k) => {
      const x = (k - (count - 1) / 2) * spacing + (random() - 0.5) * 0.25
      return [x, 0.55 * (x / Math.max(half, 1e-3)) ** 2 - 0.3 + (random() - 0.5) * 0.25]
    })
  }
  // A cluster: packed within a disc, no two closer than most of the spacing.
  const R = spacing * 1.25
  const out = [[0, 0]]
  for (let tries = 0; out.length < count && tries < 400; tries++) {
    const a = random() * Math.PI * 2
    const r = R * Math.sqrt(random())
    const p = [Math.cos(a) * r, Math.sin(a) * r * 0.85]
    if (out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > spacing * 0.82)) out.push(p)
  }
  return out
}

/* --- the colony's description --------------------------------------------- */

/** The colony as instances the existing builders take (blooms, reaches) and the membrane's specification. */
function describe(genome, random, origin) {
  const pick = ([a, b]) => lerp(a, b, random())
  const seed = () => Math.floor(random() * 1e6)
  const [ox, , oz] = origin
  const local = layoutCentres(genome.centres, random)
  const centres = local.map(([x, z]) => [ox + x, oz + z])
  const cx = centres.reduce((s, c) => s + c[0], 0) / centres.length
  const cz = centres.reduce((s, c) => s + c[1], 0) / centres.length
  const F = genome.frills

  // Which centres carry frills (`only`: the outermost few).
  const carriers = F.only
    ? centres
        .map((c, k) => ({ k, d: Math.hypot(c[0] - cx, c[1] - cz) }))
        .sort((a, b) => b.d - a.d)
        .slice(0, F.only)
        .map((e) => e.k)
    : centres.map((_, k) => k)

  const blooms = []
  for (const k of carriers) {
    const [x0, z0] = centres[k]
    const away = Math.hypot(x0 - cx, z0 - cz) > 1e-3 ? Math.atan2(z0 - cz, x0 - cx) : random() * Math.PI * 2
    F.rings.forEach((ring, ri) => {
      for (let j = 0; j < ring.count; j++) {
        let lean
        if (F.azimuth === 'outward') lean = (j / ring.count) * Math.PI * 2 + ri * 0.6 + (random() - 0.5) * 0.5
        else if (F.azimuth === 'front') lean = Math.PI / 2 + (random() - 0.5) * 0.6
        else lean = away + (j === 0 ? 0 : (j % 2 ? 1 : -1) * (0.8 + 0.5 * random())) + (random() - 0.5) * 0.4
        const r = ring.radius
        const x = x0 + Math.cos(lean) * r
        const z = z0 + Math.sin(lean) * r
        const crests = Math.round(pick(F.crests))
        blooms.push({
          role: 'anchor',
          colony: 0,
          p: [x, GROUND(x, z), z],
          lean,
          height: pick(ring.height),
          crests,
          width: pick(ring.width),
          openness: 0.1,
          glow: 0.05,
          maturity: 0.4 + 0.6 * random(),
          ribs: 0,
          birth: 0,
          seed: seed(),
          centre: k,
          shape: {
            lean: F.rise,
            curl: F.curl,
            cup: F.cup,
            flare: F.flare,
            fold: F.fold,
            pleat: F.pleat,
            peel: F.peel,
            low: F.low,
            scroll: F.scroll,
            height: [1, 1.08],
            crest: [0.35, 0.65],
            curlFocus: 0.85,
            ...(genome.crest ?? null),
          },
        })
      }
    })
  }
  // Ribs up the tallest frills.
  ;[...blooms].sort((a, b) => b.height - a.height).slice(0, genome.tendrils.ribs).forEach((b) => (b.ribs = 1))

  // Reaches: from a centre outward, ending in the air.
  const reaches = []
  const outer = centres
    .map((c, k) => ({ c, d: Math.hypot(c[0] - cx, c[1] - cz) + 0.01 * k }))
    .sort((a, b) => b.d - a.d)
    .map((e) => e.c)
  for (let k = 0; k < genome.tendrils.reaches; k++) {
    // From the outermost centres, so a tendril leaves the colony's edge.
    const [x0, z0] = outer[k % outer.length]
    const base = Math.hypot(x0 - cx, z0 - cz) > 1e-3 ? Math.atan2(z0 - cz, x0 - cx) : random() * Math.PI * 2
    const dir = base + (k % 2 ? 1 : -1) * (0.4 + 0.6 * random())
    const len = pick(genome.tendrils.length)
    const ax = x0 + Math.cos(dir) * 0.25
    const az = z0 + Math.sin(dir) * 0.25
    const bx = ax + Math.cos(dir) * len
    const bz = az + Math.sin(dir) * len
    reaches.push({
      type: 'reach',
      colony: 0,
      a: [ax, GROUND(ax, az), az],
      b: [bx, GROUND(bx, bz), bz],
      len,
      arch: len * (0.3 + 0.12 * random()),
      grounded: false,
      end: 0.65 + 0.2 * random(),
      maturity: 0.5 + 0.4 * random(),
      birth: 0,
      seed: seed(),
    })
  }
  return { centres, blooms, reaches }
}

/* --- the connective membrane ----------------------------------------------- */

/** Distance from a point to a segment, in the ground plane. */
function segmentDistance(x, z, a, b) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / Math.max(dx * dx + dz * dz, 1e-9), 0, 1)
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}

/**
 * The membrane between growth centres. `supports`: where it is attached
 * ({ x, z, h }, h its height there). It is held over a disc of radius
 * `attach` round each (as a shallow dome, `dome` lower at its edge), and
 * elsewhere settles under its own weight against its tension (`sag`: weight
 * over tension, per unit), never below the ground, its outer edge free.
 * Its outline: within `reach` of a support, or (`link`) of the line between
 * two neighbours. Then the edge hangs (`skirt`, scalloped by `ruffle`),
 * gathers radiate from the attachments (`wrinkle`), or the edge comes down
 * to the ground at a few feet and stays raised between them (`feet`).
 */
function growMembrane(spec, supports, random, origin) {
  const dx = 0.06
  const reachOf = supports.map(() => spec.reach * (0.9 + 0.2 * random()))
  const ph = [random() * 6.28, random() * 6.28, random() * 6.28]
  const outline = (x, z) => {
    let o = -1e9
    supports.forEach((s, k) => (o = Math.max(o, reachOf[k] - Math.hypot(x - s.x, z - s.z))))
    if (spec.link) for (let k = 0; k + 1 < supports.length; k++) o = Math.max(o, spec.link - segmentDistance(x, z, [supports[k].x, supports[k].z], [supports[k + 1].x, supports[k + 1].z]))
    // An organic edge, not a drawn one.
    return o + 0.07 * Math.sin(2.9 * x + ph[0]) * Math.cos(2.3 * z + ph[1]) + 0.04 * Math.sin(5.3 * x - 4.1 * z + ph[2])
  }
  const pad = Math.max(...reachOf) + 0.25
  const x0 = Math.min(...supports.map((s) => s.x)) - pad
  const x1 = Math.max(...supports.map((s) => s.x)) + pad
  const z0 = Math.min(...supports.map((s) => s.z)) - pad
  const z1 = Math.max(...supports.map((s) => s.z)) + pad
  const nx = Math.ceil((x1 - x0) / dx) + 1
  const nz = Math.ceil((z1 - z0) / dx) + 1
  const N = nx * nz
  const X = (i) => x0 + i * dx
  const Z = (j) => z0 + j * dx
  const o = new Float32Array(N)
  const g = new Float32Array(N)
  const h = new Float32Array(N)
  const pinned = new Uint8Array(N)
  const inside = new Uint8Array(N)
  const meanH = supports.reduce((s, p) => s + p.h, 0) / supports.length
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i
      const x = X(i)
      const z = Z(j)
      o[n] = outline(x, z)
      g[n] = GROUND(x, z)
      inside[n] = o[n] > -2 * dx ? 1 : 0
      h[n] = g[n] + 0.5 * (meanH - g[n])
      for (const s of supports) {
        const d = Math.hypot(x - s.x, z - s.z)
        if (d < spec.attach) {
          const v = s.h - spec.dome * (d / spec.attach) ** 2
          if (!pinned[n] || v > h[n]) h[n] = v
          pinned[n] = 1
        }
      }
    }
  }
  // Settle: each free point toward the mean of its neighbours less its
  // weight (a discrete membrane under load, free where it has no
  // neighbour), resting on the ground.
  const q = spec.sag * dx * dx
  const omega = 1.88
  for (let it = 0; it < 900; it++) {
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const n = j * nx + i
        if (!inside[n] || pinned[n]) continue
        let sum = 0
        let k = 0
        if (i > 0 && inside[n - 1]) {
          sum += h[n - 1]
          k++
        }
        if (i < nx - 1 && inside[n + 1]) {
          sum += h[n + 1]
          k++
        }
        if (j > 0 && inside[n - nx]) {
          sum += h[n - nx]
          k++
        }
        if (j < nz - 1 && inside[n + nx]) {
          sum += h[n + nx]
          k++
        }
        if (!k) continue
        const target = (sum - q) / k
        let v = h[n] + omega * (target - h[n])
        if (v < g[n] + 0.03) v = g[n] + 0.03
        h[n] = v
      }
    }
  }

  // Its feet: points on the outline where the edge comes down.
  const feet = []
  if (spec.feet) {
    const edge = []
    for (let n = 0; n < N; n++) if (Math.abs(o[n]) < dx) edge.push(n)
    for (let tries = 0; feet.length < spec.feet && tries < 300 && edge.length; tries++) {
      const n = edge[Math.floor(random() * edge.length)]
      const p = [X(n % nx), Z(Math.floor(n / nx))]
      if (feet.every((f) => Math.hypot(f[0] - p[0], f[1] - p[1]) > 1.0)) feet.push(p)
    }
  }

  // The finished surface: gathers, a hanging edge, feet.
  const y = new Float32Array(N)
  const nearest = new Int16Array(N)
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i
      if (!inside[n]) continue
      const x = X(i)
      const z = Z(j)
      let v = h[n]
      let best = 1e9
      supports.forEach((s, k) => {
        const d = Math.hypot(x - s.x, z - s.z)
        if (d < best) {
          best = d
          nearest[n] = k
        }
      })
      if (spec.wrinkle) {
        const s = supports[nearest[n]]
        const phi = Math.atan2(z - s.z, x - s.x)
        v += spec.wrinkle * Math.sin(7 * phi + s.x * 3.1) * smoothstep(spec.attach, spec.attach + 0.3, best) * Math.exp(-(best - spec.attach) / 0.9)
      }
      const rim = 1 - smoothstep(0, 0.45, o[n])
      if (spec.skirt) {
        const scallop = 0.72 + 0.16 * Math.sin(spec.ruffle * (x + 0.6 * z) + ph[0]) + 0.12 * Math.sin(spec.ruffle * 2.3 * (0.7 * x - z) + ph[1])
        v -= spec.skirt * (v - g[n]) * rim ** 1.5 * scallop
      }
      if (feet.length) {
        let m = 0
        for (const f of feet) m = Math.max(m, Math.exp(-((x - f[0]) ** 2 + (z - f[1]) ** 2) / 0.12))
        v = lerp(v, g[n] + 0.01, m * (1 - smoothstep(0, 0.5, o[n])))
      }
      y[n] = Math.max(v, g[n] + 0.02)
    }
  }

  // Cavities, where the fused sheet is stretched most.
  const cavities = []
  if (spec.cavities) {
    const { porosity, radius } = spec.cavities
    const want = Math.round(porosity * supports.length * 1.8)
    const candidates = []
    for (let j = 1; j < nz - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const n = j * nx + i
        if (!inside[n] || o[n] < 0.3) continue
        const sx = (y[n + 1] - y[n - 1]) / (2 * dx)
        const sz = (y[n + nx] - y[n - nx]) / (2 * dx)
        candidates.push({ n, w: (0.25 + Math.hypot(sx, sz)) * random() })
      }
    }
    candidates.sort((a, b) => b.w - a.w)
    for (const c of candidates) {
      if (cavities.length >= want) break
      const r = lerp(radius[0], radius[1], random())
      const p = [X(c.n % nx), y[c.n], Z(Math.floor(c.n / nx))]
      if (cavities.every((q2) => Math.hypot(q2.c[0] - p[0], q2.c[1] - p[1], q2.c[2] - p[2]) > q2.r + r + 0.12)) cavities.push({ c: p, r })
    }
  }

  // The mesh: every point of the grid near the outline; what lies outside
  // it, or inside a cavity, is cut by the material (aHole), its rim lit.
  const index = new Int32Array(N).fill(-1)
  const position = []
  const normal = []
  const uv = []
  const anchor = []
  const birth = []
  const look = []
  const edge = []
  const sway = []
  const hole = []
  let top = 0
  for (let n = 0; n < N; n++) if (inside[n]) top = Math.max(top, y[n] - g[n])
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i
      if (!inside[n]) continue
      const x = X(i)
      const z = Z(j)
      const at = (ii, jj) => {
        const m = clamp(jj, 0, nz - 1) * nx + clamp(ii, 0, nx - 1)
        return inside[m] ? y[m] : y[n]
      }
      const sx = (at(i + 1, j) - at(i - 1, j)) / (2 * dx)
      const sz = (at(i, j + 1) - at(i, j - 1)) / (2 * dx)
      const nl = Math.hypot(sx, 1, sz)
      index[n] = position.length / 3
      position.push(x, y[n], z)
      normal.push(-sx / nl, 1 / nl, -sz / nl)
      uv.push(x - origin[0], z - origin[2])
      anchor.push(origin[0], GROUND(origin[0], origin[2]), origin[2])
      birth.push(0, 0.001)
      const s = supports[nearest[n]]
      const dAttach = Math.max(0, Math.hypot(x - s.x, z - s.z) - spec.attach)
      look.push(0.5 + 0.2 * Math.sin(x * 1.7 + z), 0, 0.3 + 0.22 * Math.exp(-dAttach / 0.6), 0.1)
      edge.push(clamp(o[n] / 0.45, 0, 1))
      sway.push(0.3 * (y[n] - g[n]) / Math.max(top, 0.1))
      let d = o[n]
      for (const cv of cavities) d = Math.min(d, Math.hypot(x - cv.c[0], y[n] - cv.c[1], z - cv.c[2]) - cv.r)
      hole.push(d)
    }
  }
  const tri = []
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i
      const b = a + 1
      const c = a + nx
      const d = c + 1
      if (index[a] < 0 || index[b] < 0 || index[c] < 0 || index[d] < 0) continue
      if (Math.max(o[a], o[b], o[c], o[d]) < 0) continue
      tri.push(index[a], index[c], index[b], index[b], index[c], index[d])
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('aAnchor', new THREE.Float32BufferAttribute(anchor, 3))
  geo.setAttribute('aBirth', new THREE.Float32BufferAttribute(birth, 2))
  geo.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 4))
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1))
  geo.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1))
  geo.setAttribute('aHole', new THREE.Float32BufferAttribute(hole, 1))
  geo.setIndex(tri)
  geo.computeBoundingSphere()
  return { geometry: geo, cavities, feet: feet.length }
}

/** Every film the study draws carries aHole: how far a point lies inside the sheet from a cavity's rim (or far, with none). */
function cutCavities(geo, cavities) {
  if (!geo) return
  const p = geo.attributes.position
  const out = new Float32Array(p.count)
  for (let k = 0; k < p.count; k++) {
    let d = 10
    for (const cv of cavities) d = Math.min(d, Math.hypot(p.getX(k) - cv.c[0], p.getY(k) - cv.c[1], p.getZ(k) - cv.c[2]) - cv.r)
    out[k] = d
  }
  geo.setAttribute('aHole', new THREE.BufferAttribute(out, 1))
}

/* --- the colony -------------------------------------------------------------- */

/**
 * Grow one colony from a genome and a seed at `origin`: its geometries (the
 * frills' film, the membrane's film, the tendrils' structure and their
 * sheaths) and what was grown, for the study's readout.
 */
export function growMorphology(genome, seed, origin) {
  const salt = genome.number.charCodeAt(1) * 7919
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const desc = describe(genome, random, origin)

  // The existing builders, as the scatter calls them (M3S's tendrils).
  const structure = { solid: new FormWriter(), film: new FormWriter() }
  structure.film.strandUsed = true
  const registry = []
  buildBridgework(desc.reaches, WORLD, structure, { registry, sheath: true })
  const bloom = buildBlooms(desc.blooms, WORLD, structure.solid, { registry, sheath: structure.film, detail: genome.detail })

  let membrane = null
  let cavities = []
  let feet = 0
  if (genome.membrane) {
    const M = genome.membrane
    // Hung from the tops of the centres' frills, or held at its own heights over the centres.
    const supports =
      M.heights === 'frills'
        ? desc.blooms.map((b) => {
            const cols = bloomSurfaces.get(b).columns
            let best = cols[0].column[cols[0].column.length - 1]
            for (const c of cols) {
              const t = c.column[c.column.length - 1]
              if (t[1] > best[1]) best = t
            }
            return { x: best[0], z: best[2], h: best[1] - 0.05 }
          })
        : desc.centres.map(([x, z]) => ({ x, z, h: GROUND(x, z) + lerp(M.heights[0], M.heights[1], random()) }))
    const grown = growMembrane({ ...M, cavities: genome.cavities }, supports, random, origin)
    membrane = grown.geometry
    cavities = grown.cavities
    feet = grown.feet
  }
  // The hood lobes are opened too, where the cavities meet them, and each
  // has one or two of its own, part way up.
  if (genome.cavities) {
    for (const b of desc.blooms) {
      const cols = bloomSurfaces.get(b).columns
      const extra = random() < genome.cavities.porosity ? 2 : 1
      for (let k = 0; k < extra; k++) {
        const col = cols[Math.floor(lerp(0.25, 0.75, random()) * (cols.length - 1))].column
        const p = col[Math.floor(lerp(0.35, 0.7, random()) * (col.length - 1))]
        cavities.push({ c: p, r: lerp(genome.cavities.radius[0], genome.cavities.radius[1], random()) * 0.9 })
      }
    }
  }
  cutCavities(bloom.film, cavities)
  const sheath = structure.film.toGeometry()
  cutCavities(sheath, [])
  return {
    frills: bloom.film,
    membrane,
    structure: structure.solid.toGeometry(),
    sheath,
    grown: { centres: desc.centres.length, frills: desc.blooms.length, tendrils: registry.length, cavities: cavities.length, feet },
  }
}
