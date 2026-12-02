import * as THREE from 'three'
import { makeSimplex2, mulberry32 } from './noise'
import { bloomSurfaces, buildBlooms, buildBridgework, FormWriter } from './traceForms'
import { GENOMES as BASELINE, GROUND, WORLD } from './morphology'

/**
 * Study 28A (docs/28a-morphology-refinement.md): Study 28's four colonies
 * refined by changing the grammar's rules, not by placing anything by hand.
 * Study 28 (lib/morphology.js) is unchanged; this sits beside it so the two
 * can be compared from the same seed and camera.
 *
 * What changed, by cause:
 *
 *   - frills: lobes broader and rounder where several crests share a frill,
 *     their curl and twist blended between crests (no crease where one
 *     crest takes over from the next), pleats unevenly spaced and deep,
 *     ends rounded down to the ground (the frill builder's opt-in `lobe`,
 *     `round`, `blend`, `warp`, `endRound`)
 *   - growth rules for where frills stand: `gathered` (01) nests a few
 *     frills round one centre, each curving round it, all growing outward
 *     from it and folding at the same bearings (`arc`, `valleys`, `hand`);
 *     `spine` (02) stands one frill per centre on alternate sides of a
 *     spine, so no two cross
 *   - the connective membrane: settled as before, but held by soft
 *     attachments (elliptical, tilted, with no hard rim), its outline a
 *     smooth union with low-frequency irregularity, its weight uneven. 03's
 *     anchors lie along a meandering path at unequal spacing, rising from
 *     the ground to a peak and back down, each raised one held over a
 *     broad attachment on a leaning stem of the same film, flaring into the
 *     ground and into the membrane (no posts).
 *     04's edge is light and lifts into a thin lip between its feet
 *   - openings cut in the geometry (clipByField): the outline and every
 *     cavity is a field the mesh is clipped against, so a cut is real
 *     geometry with a thin rim, not a shader mask. 04's cavities sit where
 *     the membrane is stretched, elongated along the stretch, their sizes
 *     heavy-tailed and their outlines lobed, merging where they meet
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

/** A smooth maximum (k: sharpness), so shapes in a union meet without a crease. */
function softMax(values, k) {
  let m = -Infinity
  for (const v of values) m = Math.max(m, v)
  let s = 0
  for (const v of values) s += Math.exp(k * (v - m))
  return m + Math.log(s) / k
}

/** A point's distance to a segment in the ground plane, and where along it (0..1). */
function toSegment(x, z, a, b) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / Math.max(dx * dx + dz * dz, 1e-9), 0, 1)
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]
}

const placeOf = (key) => {
  const g = BASELINE.find((x) => x.key === key)
  return { board: g.board, row: g.row }
}

/** What every refined frill shares: broad rounded lobes, blended curl, irregular pleats, rounded ends. */
const SOFT = { lobe: 1.6, round: 1.6, blend: true, endRound: true, crest: [0.35, 0.65], height: [1, 1.05] }

/**
 * The four genomes. A range [a, b] is drawn from by the seed. Each says
 * which growth rule it follows; the rest are that rule's parameters.
 */
export const GENOMES = [
  {
    key: 'folded',
    number: '01',
    title: 'Folded / Flared',
    note: 'One gathered body, nested folds',
    growth: 'gathered',
    centres: { count: 1, spacing: 0 },
    frills: {
      // Nested round one centre, inner tallest and most upright, each
      // curving round the centre and open on one side, each turned from the
      // last so the openings do not line up.
      layers: [
        { radius: 0.3, span: [235, 275], height: [3.1, 3.5], rise: [84, 88], curl: [45, 70], crests: [2, 3] },
        { radius: 0.64, span: [205, 240], height: [2.3, 2.7], rise: [72, 78], curl: [40, 60], crests: [2, 3] },
        { radius: 0.96, span: [170, 205], height: [1.55, 1.85], rise: [58, 66], curl: [32, 50], crests: [2, 2] },
      ],
      turn: [105, 150],
      // Fold valleys at shared bearings: how many round the centre, and
      // their depth in metres at the middle layer (deepening outward, as a
      // fluted cup's do).
      valleys: [6, 8],
      fold: 0.12,
      warp: 0.8,
      low: 0.72,
      curlFocus: 0.35,
      peel: 0.06,
      scroll: [0.05, 0.12],
    },
    tendrils: { ribs: 1, reaches: 2, length: [1.3, 1.8], arch: 0.13 },
    tint: '#D2D0F6',
    detail: [2.4, 1.6],
    ...placeOf('folded'),
  },
  {
    key: 'open',
    number: '02',
    title: 'Unfurled / Open',
    note: 'Broad, low, calm spans',
    growth: 'spine',
    centres: { count: 3, spacing: 1.55, bend: 0.3 },
    frills: {
      // One broad frill per centre, on alternate sides of the spine: wider
      // than it is long, low, running along the ground before it rises.
      height: [2.2, 2.8],
      width: [2.8, 3.3],
      rise: [32, 44],
      curl: [30, 50],
      // One broad crest off-centre, reaching most of the way along on both
      // sides, the ends rounded down: an ovate span, never a peak or a pane.
      crests: [1, 1],
      reach: [1.5, 1.0],
      crest: [0.1, 0.3],
      round: 1.3,
      offset: [0.15, 0.28],
      arc: 0.4,
      splay: 0.2,
      fold: 0.45,
      pleat: 0.5,
      warp: 0.9,
      low: 0.3,
      curlFocus: 0.3,
      peel: 0.28,
      scroll: [0.06, 0.14],
    },
    tendrils: { ribs: 0, reaches: 2, length: [1.8, 2.4], arch: 0.15 },
    tint: '#CFD6F7',
    detail: [2, 1.4],
    ...placeOf('open'),
  },
  {
    key: 'draped',
    number: '03',
    title: 'Draped / Bridging',
    note: 'One suspended body on flaring stems',
    growth: 'path',
    centres: { count: 5, spacing: [1.35, 2.15] },
    path: {
      // How much the path turns at each anchor (radians either way).
      meander: 0.5,
      // The gesture: rising from the ground to a peak and back down.
      peak: [2.1, 2.55],
      peakAt: [0.3, 0.7],
      // A low end that stays a little raised, a hanging lip, this often.
      lip: 0.4,
    },
    membrane: {
      // Elliptical attachments: the long axis, its ratio, and tilt (rise per metre).
      attach: [0.42, 0.66],
      aspect: [0.4, 0.6],
      tilt: [0.1, 0.3],
      dome: 0.08,
      // Half-width of the body along each span, drawn per span: narrow
      // enough that its edges stay off the ground, so it hangs.
      width: [0.5, 0.85],
      // A stem under each raised anchor, of the same film: how far its foot
      // lies from beneath the anchor (a share of its height, so it leans),
      // its radius at the waist, the foot and the top, and how often an
      // anchor has a second, thinner one.
      stems: { lean: [0.14, 0.38], waist: [0.035, 0.06], foot: [0.16, 0.28], top: [0.18, 0.28], second: 0.4 },
      // Tongues: sections drawn down to the ground off the path.
      tongues: 1,
      sag: [0.3, 0.55],
      heavy: 0.45,
      skirt: [0.05, 0.45],
      gathers: [3, 6],
      gather: 0.07,
    },
    tendrils: { veins: true, reaches: 1, length: [1.3, 1.8], arch: 0.12 },
    tint: '#D6D0F3',
    ...placeOf('draped'),
  },
  {
    key: 'porous',
    number: '04',
    title: 'Porous / Accreted',
    note: 'Fused lobes, grown openings',
    growth: 'cluster',
    centres: { count: 7, spacing: 1.0 },
    frills: {
      // Hood lobes at three of the outer centres, growing from the fused
      // body's own surface and rolling over its edge.
      only: 3,
      height: [0.45, 0.7],
      width: [0.9, 1.2],
      rise: [46, 58],
      curl: [55, 80],
      crests: [1, 2],
      fold: 0.9,
      pleat: 1.2,
      warp: 0.8,
      low: 0.35,
      curlFocus: 0.45,
      peel: 0.1,
      scroll: [0.08, 0.2],
    },
    membrane: {
      attach: [0.42, 0.62],
      aspect: [0.6, 0.85],
      dome: 0.3,
      heights: [0.55, 1.45],
      reach: [0.95, 1.2],
      sag: 0.45,
      // The edge: lighter than the body, lifted into a thin lip between feet.
      lip: 0.07,
      feet: [4, 7],
    },
    cavities: {
      count: [10, 14],
      // Median radius, and spread (sizes are log-normal: a few large, many small).
      size: 0.17,
      spread: 0.5,
      // How far the stretch elongates an opening, and how lobed its outline is.
      stretch: 1.1,
      lobes: 0.16,
    },
    tendrils: { ribs: 1, reaches: 1, length: [1.3, 1.7], arch: 0.13 },
    tint: '#D4CDF2',
    detail: [2, 1.4],
    ...placeOf('porous'),
  },
]

/** What each genome sets, as rows for the study's table. */
const range = ([a, b], unit = '') => (a === b ? `${a}${unit}` : `${a}–${b}${unit}`)
const RULES = { gathered: 'gathered', spine: 'spine', path: 'path', cluster: 'cluster' }
export const GRAMMAR = [
  { label: 'Growth rule', value: (g) => RULES[g.growth] },
  { label: 'Growth centres', value: (g) => `${g.centres.count}` },
  {
    label: 'Frills',
    value: (g) => (g.growth === 'gathered' ? `${g.frills.layers.length} nested` : g.growth === 'spine' ? `${g.centres.count}, alternate sides` : g.frills ? `${g.frills.only} hoods` : '—'),
  },
  {
    label: 'Growth direction',
    value: (g) => (g.growth === 'gathered' ? `${g.frills.layers[g.frills.layers.length - 1].rise[0]}–${g.frills.layers[0].rise[1]}°` : g.frills ? range(g.frills.rise, '°') : '—'),
  },
  { label: 'Lobes', value: (g) => (g.growth === 'spine' ? 'one broad crest, ends rounded' : g.frills ? `×${SOFT.lobe} broad, round ${g.frills.round ?? SOFT.round}` : '—') },
  { label: 'Fold valleys', value: (g) => (g.growth === 'gathered' ? `${range(g.frills.valleys)}, shared` : g.frills ? `warped ×${g.frills.warp}` : '—') },
  { label: 'Curl at the rim', value: (g) => (g.growth === 'gathered' ? `${g.frills.layers[2].curl[0]}–${g.frills.layers[0].curl[1]}°` : g.frills ? range(g.frills.curl, '°') : '—') },
  { label: 'Membrane', value: (g) => (g.growth === 'path' ? 'suspended' : g.growth === 'cluster' ? 'fused' : 'none') },
  { label: 'Supports', value: (g) => (g.growth === 'path' ? 'flaring stems' : g.growth === 'cluster' ? 'soft domes, feet' : '—') },
  { label: 'Sag', value: (g) => (g.membrane ? (Array.isArray(g.membrane.sag) ? range(g.membrane.sag) : `${g.membrane.sag}`) : '—') },
  { label: 'Cavities', value: (g) => (g.cavities ? `${range(g.cavities.count)}, cut` : '—') },
  { label: 'Tendrils', value: (g) => `${g.tendrils.veins ? 'veins' : `${g.tendrils.ribs} ribs`} · ${g.tendrils.reaches} reaches` },
]

/* --- cutting ---------------------------------------------------------------- */

/**
 * Clip an indexed geometry where `field` (one value a vertex) is negative:
 * triangles wholly outside go, those across the zero line are cut along it
 * (every attribute interpolated, the cut shared between neighbours), so an
 * outline or an opening is real geometry. The rim is lit thin: a vertex's
 * aEdge falls to 0 over `rim` (in field units) toward the cut.
 */
export function clipByField(geo, field, rim = 0.12) {
  if (!geo) return null
  const names = Object.keys(geo.attributes)
  const src = names.map((k) => geo.attributes[k])
  const out = names.map(() => [])
  const kept = []
  const N = field.length
  const remap = new Int32Array(N).fill(-1)
  const cuts = new Map()
  let count = 0
  const keep = (i) => {
    if (remap[i] >= 0) return remap[i]
    src.forEach((a, k) => {
      for (let c = 0; c < a.itemSize; c++) out[k].push(a.array[i * a.itemSize + c])
    })
    kept.push(field[i])
    remap[i] = count
    return count++
  }
  const between = (i, j) => {
    const key = i < j ? i * N + j : j * N + i
    const got = cuts.get(key)
    if (got !== undefined) return got
    const t = field[i] / (field[i] - field[j])
    src.forEach((a, k) => {
      const s = a.itemSize
      for (let c = 0; c < s; c++) out[k].push(lerp(a.array[i * s + c], a.array[j * s + c], t))
    })
    kept.push(0)
    cuts.set(key, count)
    return count++
  }
  const index = geo.index.array
  const tri = []
  for (let f = 0; f < index.length; f += 3) {
    const v = [index[f], index[f + 1], index[f + 2]]
    const inside = v.map((i) => field[i] >= 0)
    const n = inside[0] + inside[1] + inside[2]
    if (n === 0) continue
    if (n === 3) {
      tri.push(keep(v[0]), keep(v[1]), keep(v[2]))
      continue
    }
    // The odd one out first, the winding kept.
    const r = n === 1 ? inside.indexOf(true) : inside.indexOf(false)
    const a = v[r]
    const b = v[(r + 1) % 3]
    const c = v[(r + 2) % 3]
    if (n === 1) {
      const ab = between(a, b)
      const ac = between(a, c)
      tri.push(keep(a), ab, ac)
    } else {
      const ab = between(a, b)
      const ac = between(a, c)
      const kb = keep(b)
      const kc = keep(c)
      tri.push(ab, kb, kc, ab, kc, ac)
    }
  }
  const result = new THREE.BufferGeometry()
  names.forEach((name, k) => {
    const s = src[k].itemSize
    const array = new Float32Array(out[k])
    if (name === 'normal') {
      for (let i = 0; i < array.length; i += 3) {
        const l = Math.hypot(array[i], array[i + 1], array[i + 2]) || 1
        array[i] /= l
        array[i + 1] /= l
        array[i + 2] /= l
      }
    }
    if (name === 'aEdge') for (let i = 0; i < array.length; i++) array[i] = Math.min(array[i], smoothstep(0, rim, kept[i]))
    result.setAttribute(name, new THREE.BufferAttribute(array, s))
  })
  result.setIndex(tri)
  result.computeBoundingSphere()
  result.computeBoundingBox()
  return result
}

/**
 * Tissue an opening has cut loose falls away: connected pieces of a mesh
 * smaller than `share` of its largest piece are dropped.
 */
export function dropIslands(geo, share = 0.15) {
  if (!geo) return null
  const index = geo.index.array
  const parent = Int32Array.from({ length: geo.attributes.position.count }, (_, i) => i)
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let f = 0; f < index.length; f += 3) {
    const a = find(index[f])
    parent[find(index[f + 1])] = a
    parent[find(index[f + 2])] = a
  }
  const size = new Map()
  for (let f = 0; f < index.length; f += 3) {
    const r = find(index[f])
    size.set(r, (size.get(r) ?? 0) + 1)
  }
  const largest = Math.max(0, ...size.values())
  const tri = []
  for (let f = 0; f < index.length; f += 3) if (size.get(find(index[f])) >= share * largest) tri.push(index[f], index[f + 1], index[f + 2])
  geo.setIndex(tri)
  return geo
}

/**
 * An opening: centred on a sheet at `c`, in the sheet's frame (u along the
 * stretch, v across it, n its normal), radii a (along) and b (across), its
 * outline lobed by two harmonics, cutting every sheet within `depth` of its
 * plane. Its field: roughly the distance outside its rim (negative inside).
 */
function cavityDistance(cv, p) {
  const l = sub(p, cv.c)
  const pu = dot(l, cv.u) / cv.a
  const pv = dot(l, cv.v) / cv.b
  const rho = Math.hypot(pu, pv)
  const psi = Math.atan2(pv, pu)
  const f = 1 + cv.e2 * Math.cos(2 * psi + cv.p2) + cv.e3 * Math.cos(3 * psi + cv.p3)
  const planar = (rho - f) * Math.sqrt(cv.a * cv.b)
  return Math.max(planar, Math.abs(dot(l, cv.n)) - cv.depth)
}

/** All the openings as one field: a smooth minimum, so openings that meet merge into one with a rounded waist. */
function cavitiesField(cavities, p, k = 14) {
  if (!cavities.length) return 10
  let s = 0
  let m = Infinity
  const d = cavities.map((cv) => cavityDistance(cv, p))
  for (const v of d) m = Math.min(m, v)
  for (const v of d) s += Math.exp(-k * (v - m))
  return m - Math.log(s) / k
}

/* --- the membrane ---------------------------------------------------------- */

/**
 * A membrane over a grid: `outline(x, z)` (positive inside), `pins` (each
 * `(x, z) => [weight, height]`: weight 1 holds it there, less pulls it
 * toward that height softly, so no attachment has a hard rim), `load(x, z)`
 * its weight over its tension. It settles (successive over-relaxation)
 * never below the ground, its edge free.
 */
function settleMembrane({ bounds, dx, outline, pins, load }) {
  const [x0, x1, z0, z1] = bounds
  const nx = Math.ceil((x1 - x0) / dx) + 1
  const nz = Math.ceil((z1 - z0) / dx) + 1
  const N = nx * nz
  const X = (i) => x0 + i * dx
  const Z = (j) => z0 + j * dx
  const o = new Float32Array(N)
  const g = new Float32Array(N)
  const h = new Float32Array(N)
  const q = new Float32Array(N)
  const pinW = new Float32Array(N)
  const pinH = new Float32Array(N)
  const inside = new Uint8Array(N)
  let meanH = 0
  let held = 0
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i
      const x = X(i)
      const z = Z(j)
      o[n] = outline(x, z)
      g[n] = GROUND(x, z)
      inside[n] = o[n] > -2.5 * dx ? 1 : 0
      if (!inside[n]) continue
      q[n] = load(x, z) * dx * dx
      // Overlapping attachments blend: the strongest holds, heights weighed softly.
      let wMax = 0
      let sw = 0
      let sh = 0
      for (const pin of pins) {
        const [w, y] = pin(x, z)
        if (w <= 0) continue
        wMax = Math.max(wMax, w)
        const w4 = w ** 4
        sw += w4
        sh += w4 * y
      }
      pinW[n] = wMax
      pinH[n] = sw > 0 ? sh / sw : 0
      if (wMax > 0.5) {
        meanH += pinH[n]
        held++
      }
    }
  }
  meanH = held ? meanH / held : 0.5
  for (let n = 0; n < N; n++) h[n] = pinW[n] > 0 ? lerp(g[n] + 0.5 * meanH, pinH[n], pinW[n]) : g[n] + 0.5 * meanH
  const omega = 1.86
  for (let it = 0; it < 900; it++) {
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const n = j * nx + i
        if (!inside[n] || pinW[n] >= 0.999) continue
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
        const relaxed = (sum - q[n]) / k
        const target = relaxed + pinW[n] * (pinH[n] - relaxed)
        let v = h[n] + omega * (target - h[n])
        if (v < g[n] + 0.03) v = g[n] + 0.03
        h[n] = v
      }
    }
  }
  return { nx, nz, N, X, Z, dx, o, g, h, pinW, inside }
}

/** The settled membrane's height at (x, z) (bilinear), or the ground outside it. */
function heightAt(m, y, x, z) {
  const fi = (x - m.X(0)) / m.dx
  const fj = (z - m.Z(0)) / m.dx
  const i = Math.floor(fi)
  const j = Math.floor(fj)
  if (i < 0 || j < 0 || i >= m.nx - 1 || j >= m.nz - 1) return GROUND(x, z)
  const s = fi - i
  const t = fj - j
  const n = j * m.nx + i
  const at = (k) => (m.inside[k] ? y[k] : m.g[k])
  return lerp(lerp(at(n), at(n + 1), s), lerp(at(n + m.nx), at(n + m.nx + 1), s), t)
}

/** The membrane as a mesh with the builders' attributes, over every cell inside its outline's margin (to be clipped). */
function membraneMesh(m, y, origin, { lookAt }) {
  const { nx, nz, N, X, Z, dx, g, inside } = m
  const index = new Int32Array(N).fill(-1)
  const position = []
  const normal = []
  const uv = []
  const anchor = []
  const birth = []
  const look = []
  const edge = []
  const sway = []
  let top = 0
  for (let n = 0; n < N; n++) if (inside[n]) top = Math.max(top, y[n] - g[n])
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i
      if (!inside[n]) continue
      const x = X(i)
      const z = Z(j)
      const at = (ii, jj) => {
        const k = clamp(jj, 0, nz - 1) * nx + clamp(ii, 0, nx - 1)
        return inside[k] ? y[k] : y[n]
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
      look.push(0.5 + 0.2 * Math.sin(x * 1.7 + z), 0, lookAt(x, z, n), 0.1)
      edge.push(1)
      sway.push((0.3 * (y[n] - g[n])) / Math.max(top, 0.1))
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
      // Alternate diagonals, so the clipped outline has no grain.
      if ((i + j) % 2) tri.push(index[a], index[c], index[b], index[b], index[c], index[d])
      else tri.push(index[a], index[c], index[d], index[a], index[d], index[b])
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
  geo.setIndex(tri)
  return { geo, index }
}

/** The membrane's field for clipping, one value a mesh vertex, from one a grid point. */
function vertexField(m, index, perPoint) {
  const out = []
  for (let n = 0; n < m.N; n++) if (index[n] >= 0) out[index[n]] = perPoint(n)
  return Float32Array.from(out)
}

/**
 * An elliptical attachment: centre, long axis `a` at bearing `phi`, short
 * axis `b`, held at `h`, tilted along its long axis (`tilt`, rise per
 * metre), domed (`dome` lower at its rim). Held fully over its inner part,
 * softly out to a little past its rim.
 */
function attachment({ x, z, a, b, phi, h, tilt = 0, dome = 0 }) {
  const c = Math.cos(phi)
  const s = Math.sin(phi)
  return (px, pz) => {
    const u = (px - x) * c + (pz - z) * s
    const v = -(px - x) * s + (pz - z) * c
    const r = Math.hypot(u / a, v / b)
    if (r > 1.25) return [0, 0]
    return [1 - smoothstep(0.6, 1.25, r), h + tilt * u - dome * r * r]
  }
}

/** A tube along points (a vein), thinning by `radius(t)`, into a FormWriter. */
function vein(w, points, radius, { tone = 0.6, alpha = 1, segments = 40, radial = 7 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
  const at = (t) => {
    const v = curve.getPointAt(clamp(t, 0, 1))
    return [v.x, v.y, v.z]
  }
  w.set({ tone, glow: 0, alpha, open: 0, sway: 0, birth: 0, span: 0.1 })
  const rows = []
  for (let k = 0; k <= segments; k++) {
    const t = k / segments
    const c = at(t)
    const T = norm(sub(at(t + 0.01), at(t - 0.01)))
    let N = cross([0, 1, 0], T)
    if (Math.hypot(...N) < 1e-4) N = [1, 0, 0]
    N = norm(N)
    const S = norm(cross(T, N))
    const r = radius(t)
    w.set({ anchor: c })
    const row = []
    for (let j = 0; j <= radial; j++) {
      const ang = (j / radial) * Math.PI * 2
      const n = add(scale(S, Math.cos(ang)), scale(N, Math.sin(ang)))
      row.push(w.vertex(add(c, scale(n, r)), n, t, j / radial, 1, 0))
    }
    rows.push(row)
  }
  for (let k = 0; k < segments; k++) {
    for (let j = 0; j < radial; j++) {
      const a = rows[k][j]
      const b = rows[k][j + 1]
      const c = rows[k + 1][j]
      const d = rows[k + 1][j + 1]
      w.tri(a, c, b)
      w.tri(b, c, d)
    }
  }
}

/* --- growth rules ------------------------------------------------------------ */

function reach({ a, dir, len, arch, random, seed }) {
  const [ax, az] = a
  const bx = ax + Math.cos(dir) * len
  const bz = az + Math.sin(dir) * len
  return {
    type: 'reach',
    colony: 0,
    a: [ax, GROUND(ax, az), az],
    b: [bx, GROUND(bx, bz), bz],
    len,
    arch: len * arch * (0.85 + 0.3 * random()),
    grounded: false,
    end: 0.65 + 0.2 * random(),
    maturity: 0.5 + 0.4 * random(),
    birth: 0,
    seed,
  }
}

/** A frill instance for buildBlooms, its shape given in full. */
function frill({ p, lean, height, crests, width, maturity, seed, shape }) {
  return { role: 'anchor', colony: 0, p: [p[0], GROUND(p[0], p[1]), p[1]], lean, height, crests, width, openness: 0.1, glow: 0.05, maturity, ribs: 0, birth: 0, seed, shape }
}

/** The fold multiplier that gives a frill an absolute pleat depth (the builder scales it by height). */
const foldFor = (depth, height, crests) => depth / (0.1 * height * (crests > 1 ? 1 : 0.4))

/** 01: frills nested round one centre, growing outward from it, folding together. */
function gathered(genome, random, pick, seed) {
  const F = genome.frills
  const hand = random() < 0.5 ? -1 : 1
  const valleys = { count: Math.round(pick(F.valleys)), phase: random() * Math.PI * 2 }
  let lean = random() * Math.PI * 2
  const blooms = F.layers.map((layer, k) => {
    if (k) lean += hand * deg(pick(F.turn))
    const span = deg(pick(layer.span))
    const R = layer.radius * (0.95 + 0.1 * random())
    const height = pick(layer.height)
    const crests = Math.round(pick(layer.crests))
    return frill({
      p: [Math.cos(lean) * R, Math.sin(lean) * R],
      lean,
      height,
      crests,
      width: R * span,
      maturity: 0.6 + 0.4 * random(),
      seed: seed(),
      shape: {
        ...SOFT,
        lean: layer.rise,
        curl: layer.curl,
        cup: 0,
        flare: 0,
        fold: foldFor(F.fold * (R / F.layers[1].radius) * (0.85 + 0.3 * random()), height, crests),
        warp: F.warp,
        peel: F.peel,
        low: F.low,
        scroll: F.scroll,
        curlFocus: F.curlFocus,
        arc: span,
        valleys,
        hand,
      },
    })
  })
  blooms[0].ribs = genome.tendrils.ribs
  // Roots from under the outermost layer, outward.
  const outer = F.layers[F.layers.length - 1]
  const reaches = []
  for (let k = 0; k < genome.tendrils.reaches; k++) {
    const bearing = lean + (k % 2 ? 1 : -1) * (0.25 + 0.5 * random()) * deg(outer.span[0]) * 0.5
    const r = outer.radius + 0.08
    reaches.push(reach({ a: [Math.cos(bearing) * r, Math.sin(bearing) * r], dir: bearing + (random() - 0.5) * 0.8, len: pick(genome.tendrils.length), arch: genome.tendrils.arch, random, seed: seed() }))
  }
  return { centres: [[0, 0]], blooms, reaches }
}

/** 02: one broad frill per centre on alternate sides of a gently bending spine, so no two cross. */
function spine(genome, random, pick, seed) {
  const C = genome.centres
  const F = genome.frills
  let heading = (random() - 0.5) * 0.4
  const pts = [[0, 0]]
  for (let k = 1; k < C.count; k++) {
    heading += (random() - 0.5) * 2 * C.bend
    const step = C.spacing * (0.9 + 0.2 * random())
    const [x, z] = pts[k - 1]
    pts.push([x + Math.cos(heading) * step, z + Math.sin(heading) * step])
  }
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const mz = pts.reduce((s, p) => s + p[1], 0) / pts.length
  const centres = pts.map(([x, z]) => [x - mx, z - mz])
  const side0 = random() < 0.5 ? -1 : 1
  const blooms = centres.map((c, k) => {
    const a = centres[Math.max(0, k - 1)]
    const b = centres[Math.min(centres.length - 1, k + 1)]
    const along = Math.atan2(b[1] - a[1], b[0] - a[0])
    const side = k % 2 ? -side0 : side0
    const lean = along + (side * Math.PI) / 2 + (random() - 0.5) * 2 * F.splay
    const off = pick(F.offset)
    const height = pick(F.height)
    const crests = Math.round(pick(F.crests))
    return frill({
      p: [c[0] + Math.cos(lean) * off, c[1] + Math.sin(lean) * off],
      lean,
      height,
      crests,
      width: pick(F.width),
      maturity: 0.5 + 0.5 * random(),
      seed: seed(),
      shape: {
        ...SOFT,
        round: F.round,
        rise: F.reach[0],
        fall: F.reach[1],
        crest: F.crest,
        lean: F.rise,
        curl: F.curl,
        cup: 0,
        flare: 0,
        fold: F.fold,
        pleat: F.pleat,
        warp: F.warp,
        peel: F.peel,
        low: F.low,
        scroll: F.scroll,
        curlFocus: F.curlFocus,
        arc: F.arc,
        // Mirrored across the spine, so both sides unfurl the same way round.
        hand: side,
      },
    })
  })
  // Reaches continue the spine from its two ends.
  const reaches = []
  for (let k = 0; k < genome.tendrils.reaches; k++) {
    const end = k % 2 ? centres.length - 1 : 0
    const [x, z] = centres[end]
    const [px, pz] = centres[end === 0 ? 1 : end - 1]
    const out = Math.atan2(z - pz, x - px)
    reaches.push(reach({ a: [x + Math.cos(out) * 0.3, z + Math.sin(out) * 0.3], dir: out + (random() - 0.5) * 0.7, len: pick(genome.tendrils.length), arch: genome.tendrils.arch, random, seed: seed() }))
  }
  return { centres, blooms, reaches }
}

/** A cluster: packed within a disc, no two closer than most of the spacing (as Study 28's). */
function cluster({ count, spacing }, random) {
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

/* --- 03: the suspended body ------------------------------------------------- */

function suspended(genome, random, pick, seed, noise, origin) {
  const C = genome.centres
  const P = genome.path
  const M = genome.membrane

  // The path: anchors at unequal steps, turning as it goes.
  let heading = (random() - 0.5) * 0.5
  const pts = [[0, 0]]
  for (let k = 1; k < C.count; k++) {
    heading += (random() - 0.5) * 2 * P.meander
    const step = pick(C.spacing)
    const [x, z] = pts[k - 1]
    pts.push([x + Math.cos(heading) * step, z + Math.sin(heading) * step])
  }
  const mx = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2
  const mz = pts.reduce((s, p) => s + p[1], 0) / pts.length
  const centres = pts.map(([x, z]) => [x - mx, z - mz])

  // Heights: one gesture, from the ground up to a peak (off-centre) and
  // down again; one end may stay a little raised, a hanging lip.
  const lengths = [0]
  for (let k = 1; k < centres.length; k++) lengths.push(lengths[k - 1] + Math.hypot(centres[k][0] - centres[k - 1][0], centres[k][1] - centres[k - 1][1]))
  const total = lengths[lengths.length - 1]
  const peak = pick(P.peak)
  const skew = Math.log(0.5) / Math.log(pick(P.peakAt))
  const lipEnd = random() < P.lip ? (random() < 0.5 ? 0 : centres.length - 1) : -1
  const heights = centres.map((_, k) => {
    if (k === lipEnd) return 0.35 + 0.25 * random()
    if (k === 0 || k === centres.length - 1) return 0
    return peak * Math.pow(Math.sin(Math.PI * Math.pow(lengths[k] / total, skew)), 0.8) * (0.78 + 0.3 * random())
  })
  const tangent = (k) => {
    const a = centres[Math.max(0, k - 1)]
    const b = centres[Math.min(centres.length - 1, k + 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }

  // Attachments: tilted ellipses, each its own way; ends at the ground.
  const pins = []
  const raised = []
  centres.forEach(([x, z], k) => {
    const h = heights[k]
    const a = pick(M.attach)
    const phi = tangent(k) + (random() - 0.5) * 1.2
    if (h < 0.05) {
      // Where it comes down, it lies on the ground over a broad patch.
      pins.push(attachment({ x, z, a: a * 1.7, b: a * 1.7 * pick(M.aspect), phi, h: GROUND(x, z) + 0.02 }))
      return
    }
    const b = a * pick(M.aspect)
    const tilt = (random() < 0.5 ? -1 : 1) * pick(M.tilt)
    pins.push(attachment({ x, z, a, b, phi, h, tilt, dome: M.dome }))
    raised.push({ k, b, tilt, phi })
  })

  // Stems: one under each raised anchor (a second, thinner one sometimes),
  // leaning, its foot out to one side or along the path, curving a little,
  // waisted and flaring into the ground and up into the membrane.
  const S = M.stems
  const stems = []
  let side = random() < 0.5 ? -1 : 1
  for (const r of raised) {
    const count = random() < S.second ? 2 : 1
    for (let f = 0; f < count; f++) {
      side = -side
      const [x, z] = centres[r.k]
      const h = heights[r.k]
      const bearing = tangent(r.k) + (side * Math.PI) / 2 + (random() - 0.5) * 1.6
      const off = h * pick(S.lean) * (f ? 1.3 : 1)
      const foot = [x + Math.cos(bearing) * off, z + Math.sin(bearing) * off]
      const thin = f ? 0.7 : 1
      const top = pick(S.top) * thin
      // Its top tucked under the membrane, below the attachment's low side.
      const T = [x + Math.cos(bearing) * top * 0.3, h - 0.05 - Math.abs(r.tilt) * top - M.dome * 0.3, z + Math.sin(bearing) * top * 0.3]
      const F = [foot[0], GROUND(foot[0], foot[1]) - 0.02, foot[1]]
      const bend = (random() - 0.5) * 0.35 * h
      const C = add(scale(add(F, T), 0.5), [-Math.sin(bearing) * bend, 0.08 * h, Math.cos(bearing) * bend])
      const axis = (t) => add(add(scale(F, (1 - t) * (1 - t)), scale(C, 2 * t * (1 - t))), scale(T, t * t))
      stems.push({ k: r.k, foot, axis, h, waist: pick(S.waist) * thin, footR: pick(S.foot) * thin, top })
    }
  }

  // Tongues: a section drawn down to the ground off the path, from the low point of a span.
  const tongues = []
  for (let k = 0; k < M.tongues; k++) {
    const span = 1 + Math.floor(random() * (centres.length - 3))
    const a = centres[span]
    const b = centres[span + 1]
    const at = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)]
    const along = Math.atan2(b[1] - a[1], b[0] - a[0])
    const bearing = along + (random() < 0.5 ? -1 : 1) * (Math.PI / 2 + (random() - 0.5) * 0.8)
    const len = 1.2 + 0.6 * random()
    const foot = [at[0] + Math.cos(bearing) * len, at[1] + Math.sin(bearing) * len]
    tongues.push({ from: at, foot, width: [0.45, 0.6 + 0.2 * random()] })
    pins.push(attachment({ x: foot[0], z: foot[1], a: 0.5, b: 0.35, phi: bearing, h: GROUND(foot[0], foot[1]) + 0.02 }))
  }

  // The outline: a smooth union of the attachments, the spans (each its
  // own width) and the tongues,
  // with irregularity at two scales.
  const spanWidth = centres.slice(1).map(() => pick(M.width))
  const reachOf = centres.map((_, k) => (heights[k] < 0.05 ? 0.65 : 0.45 + 0.2 * random()))
  const outline = (x, z) => {
    const parts = []
    centres.forEach(([cx, cz], k) => parts.push(reachOf[k] - Math.hypot(x - cx, z - cz)))
    for (let k = 0; k + 1 < centres.length; k++) {
      const [d, t] = toSegment(x, z, centres[k], centres[k + 1])
      // Narrower toward a grounded end, so the body tapers into the ground.
      const taper = lerp(heights[k] < 0.05 ? 0.6 : 1, heights[k + 1] < 0.05 ? 0.6 : 1, t)
      parts.push(spanWidth[k] * taper * (0.9 + 0.2 * Math.sin(Math.PI * t)) - d)
    }
    for (const tg of tongues) {
      const [d, t] = toSegment(x, z, tg.from, tg.foot)
      parts.push(lerp(tg.width[0], tg.width[1], t) - d)
    }
    return softMax(parts, 5) + 0.12 * noise(x * 0.55, z * 0.55) + 0.05 * noise(x * 1.3 + 7.1, z * 1.3 - 3.7)
  }

  const sag = pick(M.sag)
  const load = (x, z) => sag * (1 + M.heavy * noise(x * 0.45 + 3.3, z * 0.45 + 1.9))
  const xs = [...centres.map((c) => c[0]), ...tongues.map((t) => t.foot[0])]
  const zs = [...centres.map((c) => c[1]), ...tongues.map((t) => t.foot[1])]
  const pad = 1.6
  const m = settleMembrane({ bounds: [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...zs) - pad, Math.max(...zs) + pad], dx: 0.06, outline, pins, load })

  // Finished: gathers falling from each attachment (their number and
  // phase its own, summed, so no seam where one gives way to another), and
  // an edge that hangs in places and lifts in others.
  const gathers = raised.map(({ k }) => ({ k, count: Math.round(pick(M.gathers)), phase: random() * 6.28, depth: M.gather * (0.7 + 0.6 * random()) }))
  const skirtAt = (x, z) => lerp(M.skirt[0], M.skirt[1], 0.5 + 0.5 * noise(x * 0.5 + 11.3, z * 0.5 - 5.1))
  const y = new Float32Array(m.N)
  for (let j = 0; j < m.nz; j++) {
    for (let i = 0; i < m.nx; i++) {
      const n = j * m.nx + i
      if (!m.inside[n]) continue
      const x = m.X(i)
      const z = m.Z(j)
      let v = m.h[n]
      const free = 1 - m.pinW[n]
      const hang = Math.min(1, (v - m.g[n]) / 0.8)
      for (const gt of gathers) {
        const [cx, cz] = centres[gt.k]
        const d = Math.hypot(x - cx, z - cz)
        const phi = Math.atan2(z - cz, x - cx)
        v += gt.depth * Math.sin(gt.count * phi + gt.phase) * smoothstep(0.3, 0.7, d) * Math.exp(-d / 1.1) * free * hang
      }
      // (Less where it is high, or the highest part hangs like a cloth over a pole.)
      const rim = 1 - smoothstep(0, 0.55, m.o[n])
      v -= skirtAt(x, z) * (v - m.g[n]) * rim ** 1.5 * free * (1 - 0.6 * smoothstep(1.0, 2.2, v - m.g[n]))
      y[n] = Math.max(v, m.g[n] + 0.02)
    }
  }

  const { geo, index } = membraneMesh(m, y, origin, {
    // Denser where it is held, thinning out across the spans.
    lookAt: (x, z, n) => 0.3 + 0.24 * m.pinW[n],
  })
  const membrane = clipByField(geo, vertexField(m, index, (n) => m.o[n]), 0.12)

  // The stems, in the membrane's film; a vein up each, rooting at its foot
  // and running on under the attachment it holds.
  const film = new FormWriter()
  const structure = new FormWriter()
  for (const st of stems) {
    const pts = Array.from({ length: 13 }, (_, i) => st.axis(i / 12))
    const radius = (t) => st.waist + (st.footR - st.waist) * Math.exp(-t / 0.09) + (st.top - st.waist) * Math.exp(-(1 - t) / 0.1)
    film.set({ anchor: pts[0], open: 0.1 })
    vein(film, pts, radius, { tone: 0.5 + 0.2 * random(), alpha: 0.42, segments: 48, radial: 20 })
    if (!genome.tendrils.veins) continue
    const [fx, fz] = st.foot
    const [cx, cz] = centres[st.k]
    const out = norm([fx - cx, 0, fz - cz])
    const along = tangent(st.k) + (random() < 0.5 ? 0 : Math.PI)
    const under = (u) => {
      const x = cx + Math.cos(along) * u
      const z = cz + Math.sin(along) * u
      return [x, heightAt(m, y, x, z) - 0.035, z]
    }
    const path = [[fx + out[0] * 0.3, GROUND(fx, fz) + 0.01, fz + out[2] * 0.3], [fx + out[0] * 0.12, GROUND(fx, fz) + 0.01, fz + out[2] * 0.12], ...pts.slice(1, -1), under(0), under(0.3), under(0.6)]
    vein(structure, path, (t) => 0.004 + 0.006 * (1 - t) * smoothstep(0, 0.08, t) + 0.003 * smoothstep(0.08, 0, t), { tone: 0.55 + 0.2 * random(), segments: 56 })
  }
  // A root from a grounded end, onward.
  const reaches = []
  const ends = [0, centres.length - 1].filter((k) => heights[k] < 0.05)
  for (let k = 0; k < genome.tendrils.reaches && ends.length; k++) {
    const e = ends[k % ends.length]
    const [x, z] = centres[e]
    const [px, pz] = centres[e === 0 ? 1 : e - 1]
    const out = Math.atan2(z - pz, x - px)
    reaches.push(reach({ a: [x + Math.cos(out) * 0.35, z + Math.sin(out) * 0.35], dir: out + (random() - 0.5) * 0.9, len: pick(genome.tendrils.length), arch: genome.tendrils.arch, random, seed: seed() }))
  }
  return { centres, membrane, stems: film.toGeometry(), structure, reaches, grown: { stems: stems.length, tongues: tongues.length } }
}

/* --- 04: the fused, porous body --------------------------------------------- */

function accreted(genome, random, pick, seed, noise, origin) {
  const M = genome.membrane
  const V = genome.cavities
  const F = genome.frills
  const centres = cluster(genome.centres, random)
  const cx = centres.reduce((s, c) => s + c[0], 0) / centres.length
  const cz = centres.reduce((s, c) => s + c[1], 0) / centres.length

  // Each centre held up on a soft elliptical dome of its own height and bearing.
  const lobes = centres.map(([x, z]) => {
    const a = pick(M.attach)
    return { x, z, a, b: a * pick(M.aspect), phi: random() * Math.PI, h: GROUND(x, z) + pick(M.heights), reach: pick(M.reach), squash: lerp(0.75, 1, random()) }
  })
  const pins = lobes.map((l) => attachment({ ...l, dome: M.dome }))
  const outline = (x, z) => {
    const parts = lobes.map((l) => {
      const c = Math.cos(l.phi)
      const s = Math.sin(l.phi)
      const u = (x - l.x) * c + (z - l.z) * s
      const v = (-(x - l.x) * s + (z - l.z) * c) / l.squash
      return l.reach - Math.hypot(u, v)
    })
    return softMax(parts, 4) + 0.1 * noise(x * 0.7, z * 0.7) + 0.04 * noise(x * 1.6 + 5.2, z * 1.6 + 2.4)
  }
  // Its edge is lighter than its body, so it does not roll down into a thick lip.
  const load = (x, z) => M.sag * (0.35 + 0.65 * smoothstep(0, 0.6, outline(x, z)))
  const pad = 1.6
  const m = settleMembrane({
    bounds: [Math.min(...centres.map((c) => c[0])) - pad, Math.max(...centres.map((c) => c[0])) + pad, Math.min(...centres.map((c) => c[1])) - pad, Math.max(...centres.map((c) => c[1])) + pad],
    dx: 0.05,
    outline,
    pins,
    load,
  })

  // Feet: where the edge comes down, spaced round it, each its own width.
  const feet = []
  const footCount = Math.round(pick(M.feet))
  const edgeCells = []
  for (let n = 0; n < m.N; n++) if (m.inside[n] && Math.abs(m.o[n]) < m.dx) edgeCells.push(n)
  for (let tries = 0; feet.length < footCount && tries < 300 && edgeCells.length; tries++) {
    const n = edgeCells[Math.floor(random() * edgeCells.length)]
    const p = [m.X(n % m.nx), m.Z(Math.floor(n / m.nx))]
    if (feet.every((f) => Math.hypot(f[0] - p[0], f[1] - p[1]) > 1.0)) feet.push([p[0], p[1], lerp(0.08, 0.2, random())])
  }
  const y = new Float32Array(m.N)
  for (let j = 0; j < m.nz; j++) {
    for (let i = 0; i < m.nx; i++) {
      const n = j * m.nx + i
      if (!m.inside[n]) continue
      const x = m.X(i)
      const z = m.Z(j)
      let v = m.h[n]
      let foot = 0
      for (const [fx, fz, s] of feet) foot = Math.max(foot, Math.exp(-((x - fx) ** 2 + (z - fz) ** 2) / s))
      v = lerp(v, m.g[n] + 0.01, foot * (1 - smoothstep(0, 0.6, m.o[n])))
      // Between the feet the edge lifts, thin.
      v += M.lip * Math.exp(-((m.o[n] / 0.16) ** 2)) * (1 - foot)
      y[n] = Math.max(v, m.g[n] + 0.02)
    }
  }

  // Openings, where the sheet is most stretched (steepest), elongated
  // along the stretch, sized log-normally, their outlines lobed; they may
  // run into each other, or into the edge.
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const grad = (n) => {
    const i = n % m.nx
    const at = (k) => (m.inside[k] ? y[k] : y[n])
    const sx = (at(n + (i < m.nx - 1 ? 1 : 0)) - at(n - (i > 0 ? 1 : 0))) / (2 * m.dx)
    const sz = (at(Math.min(m.N - 1, n + m.nx)) - at(Math.max(0, n - m.nx))) / (2 * m.dx)
    return [sx, sz]
  }
  const want = Math.round(pick(V.count))
  const candidates = []
  for (let n = 0; n < m.N; n++) {
    if (!m.inside[n] || m.o[n] < 0.12 || m.pinW[n] > 0.9) continue
    const [sx, sz] = grad(n)
    candidates.push({ n, w: (0.2 + Math.hypot(sx, sz)) * random() })
  }
  candidates.sort((a, b) => b.w - a.w)
  const makeCavity = (c, normal, along, r, stretch) => {
    const e = 1 + V.stretch * stretch
    const n = norm(normal)
    let u = sub(along, scale(n, dot(along, n)))
    if (Math.hypot(...u) < 1e-4) u = norm(cross(n, [0, 0, 1]))
    u = norm(u)
    return { c, n, u, v: norm(cross(n, u)), a: r * Math.sqrt(e), b: r / Math.sqrt(e), e2: (random() - 0.5) * 2 * V.lobes, p2: random() * 6.28, e3: (random() - 0.5) * 1.4 * V.lobes, p3: random() * 6.28, depth: 0.22 }
  }
  const cavities = []
  for (const cd of candidates) {
    if (cavities.length >= want) break
    const r = clamp(V.size * Math.exp(V.spread * gauss()), 0.08, 0.5)
    const n = cd.n
    const p = [m.X(n % m.nx), y[n], m.Z(Math.floor(n / m.nx))]
    // Near neighbours are allowed to touch, so some openings merge.
    if (!cavities.every((q) => Math.hypot(q.c[0] - p[0], q.c[1] - p[1], q.c[2] - p[2]) > 0.8 * (Math.max(q.a, q.b) + r))) continue
    const [sx, sz] = grad(n)
    const slope = Math.hypot(sx, sz)
    cavities.push(makeCavity(p, [-sx, 1, -sz], [sx, slope * slope, sz], r, slope / (slope + 0.6)))
  }

  // A raised rim round each opening, as round the edge.
  const field = new Float32Array(m.N)
  for (let n = 0; n < m.N; n++) {
    if (!m.inside[n]) continue
    const p = [m.X(n % m.nx), y[n], m.Z(Math.floor(n / m.nx))]
    const d = cavitiesField(cavities, p)
    field[n] = -softMax([-m.o[n], -d], 18)
    if (d > 0) y[n] += 0.035 * Math.exp(-((d / 0.08) ** 2))
  }
  const { geo, index } = membraneMesh(m, y, origin, {
    lookAt: (x, z, n) => 0.3 + 0.22 * m.pinW[n],
  })
  const membrane = dropIslands(clipByField(geo, vertexField(m, index, (n) => field[n]), 0.1), 0.3)

  // Hood lobes at the outer centres, rounded, rolling over less, grown
  // from the membrane's surface (the builders' ground, here) rather than
  // from the ground beside it, where they lay apart from the body.
  const outer = centres
    .map((c, k) => ({ k, d: Math.hypot(c[0] - cx, c[1] - cz) }))
    .sort((a, b) => b.d - a.d)
    .slice(0, F.only)
    .map((e) => e.k)
  const blooms = outer.map((k) => {
    const [x0, z0] = centres[k]
    const away = Math.atan2(z0 - cz, x0 - cx) + (random() - 0.5) * 0.4
    const height = pick(F.height)
    const crests = Math.round(pick(F.crests))
    const at = [x0 + Math.cos(away) * lobes[k].a * 0.85, z0 + Math.sin(away) * lobes[k].a * 0.85]
    return frill({
      p: at,
      lean: away,
      height,
      crests,
      width: pick(F.width),
      maturity: 0.4 + 0.6 * random(),
      seed: seed(),
      shape: {
        ...SOFT,
        round: 1.3,
        rise: 1.6,
        fall: 0.7,
        lean: F.rise,
        curl: F.curl,
        cup: 0.3,
        flare: 0.4,
        fold: F.fold,
        pleat: F.pleat,
        warp: F.warp,
        peel: F.peel,
        low: F.low,
        scroll: F.scroll,
        curlFocus: F.curlFocus,
      },
    })
  })
  ;[...blooms].sort((a, b) => b.height - a.height).slice(0, genome.tendrils.ribs).forEach((b) => (b.ribs = 1))

  const reaches = []
  for (let k = 0; k < genome.tendrils.reaches; k++) {
    const e = outer[(k + 1) % outer.length]
    const [x, z] = centres[e]
    const out = Math.atan2(z - cz, x - cx) + (random() - 0.5) * 1.2
    const r = lobes[e].reach * 0.9
    reaches.push(reach({ a: [x + Math.cos(out) * r, z + Math.sin(out) * r], dir: out, len: pick(genome.tendrils.length), arch: genome.tendrils.arch, random, seed: seed() }))
  }
  const bloomWorld = { ...WORLD, groundY: (x, z) => heightAt(m, y, x, z) }
  return { centres, membrane, blooms, bloomWorld, reaches, cavities, makeCavity, feet: feet.length }
}

/* --- the colony -------------------------------------------------------------- */

/**
 * Grow one refined colony from a genome and a seed at `origin`: the same
 * geometries Study 28's colonies give (frills' film, membrane's film,
 * tendrils' structure, their sheaths) and what was grown.
 */
export function growMorphologyRefined(genome, seed, origin = [0, 0, 0]) {
  const salt = genome.number.charCodeAt(1) * 7919 + 0x28a
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const nextSeed = () => Math.floor(random() * 1e9)
  const noise = makeSimplex2(((seed * 7919) ^ (salt * 31)) | 0)

  let desc
  if (genome.growth === 'gathered') desc = gathered(genome, random, pick, nextSeed)
  else if (genome.growth === 'spine') desc = spine(genome, random, pick, nextSeed)
  else if (genome.growth === 'path') desc = suspended(genome, random, pick, nextSeed, noise, origin)
  else desc = accreted(genome, random, pick, nextSeed, noise, origin)

  // The existing builders, as the scatter calls them (M3S's tendrils).
  const structure = { solid: desc.structure ?? new FormWriter(), film: new FormWriter() }
  structure.film.strandUsed = true
  const registry = []
  buildBridgework(desc.reaches, WORLD, structure, { registry, sheath: true })
  const blooms = desc.blooms ?? []
  const bloom = blooms.length ? buildBlooms(blooms, desc.bloomWorld ?? WORLD, structure.solid, { registry, sheath: structure.film, detail: genome.detail }) : { film: null }

  // 04: each hood opened by one of its own part way up (sometimes two),
  // smaller, elongated up the hood (the membrane's openings cut only the
  // membrane: through the hoods' rims they left bites); what they cut
  // loose falls away.
  let frills = bloom.film ?? desc.stems ?? null
  let cavities = desc.cavities ?? []
  if (genome.cavities && frills) {
    const own = []
    for (const b of blooms) {
      const cols = bloomSurfaces.get(b).columns
      const extra = random() < 0.25 ? 2 : 1
      for (let k = 0; k < extra; k++) {
        const i = Math.floor(lerp(0.25, 0.75, random()) * (cols.length - 1))
        const col = cols[i].column
        const j = Math.floor(lerp(0.3, 0.65, random()) * (col.length - 1))
        const up = sub(col[j + 1], col[j - 1])
        const across = sub(cols[Math.min(cols.length - 1, i + 1)].column[j], cols[Math.max(0, i - 1)].column[j])
        const r = clamp(genome.cavities.size * 0.65 * Math.exp(genome.cavities.spread * 0.6 * (random() - 0.5) * 2), 0.06, 0.2)
        own.push(desc.makeCavity(col[j], cross(up, across), up, r, 0.35))
      }
    }
    cavities = [...cavities, ...own]
    const p = frills.attributes.position
    const field = new Float32Array(p.count)
    for (let k = 0; k < p.count; k++) field[k] = cavitiesField(own, [p.getX(k), p.getY(k), p.getZ(k)])
    frills = dropIslands(clipByField(frills, field, 0.08), 0.3)
  }

  return {
    frills,
    membrane: desc.membrane ?? null,
    structure: structure.solid.toGeometry(),
    sheath: structure.film.toGeometry(),
    grown: {
      centres: desc.centres.length,
      frills: blooms.length,
      tendrils: registry.length,
      cavities: cavities.length,
      feet: desc.feet ?? 0,
      stems: desc.grown?.stems ?? 0,
    },
  }
}
