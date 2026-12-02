import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36B (docs/36-core-mature.md): the mature Core, grown. A second construction, made after the first
 * (lib/core.js) read as a compact, wrapped lump: its strata were laid on the body's surface by rule, so they
 * could only cling to it.
 *
 * Here the same history becomes two kinds of matter:
 *   - a grounded MASS: its oldest epochs, consolidated. One smooth, leaning body on a broad foot; inside it, its
 *     epochs as eccentric layers (each laid thicker on the side its matter came from), the traces where they
 *     fused, and a few small inclusions in places (`volume`)
 *   - RIBBONS: the later epochs' matter laid, in order, as broad, thick, continuous bands of glass (swept
 *     ribbons, their own smooth surfaces, not a field), so they can stand away from the mass and leave space
 *     between. Matter from either side of where most came from lays its own band, winding its own way: the side
 *     that brought more lays the primary, rising to the crest; the other a lower, more open one. Each epoch is a
 *     stretch of its band: drawn toward where its matter came from, broader and rising and falling more where
 *     more arrived; its oldest stretch lies on the mass, and it stands further off the younger it is
 *   - LAPS: the two epochs that brought least, short sheets of their own lying on the mass, half attached
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const GROWN = {
  height: CORE.height,
  /** The mass's mesh grid (m) and its volume's resolution (voxels along its longest side). */
  cell: 0.024,
  volume: 88,
  /** Samples along a sheet and round its section. */
  along: 120,
  around: 44,
}

/**
 * Two constructions of the same language. Heights and sizes are fractions of the Core's height.
 *   mass: the mass's height; girth: its half-width; lean: its lean toward where its matter came from
 *   consolidate: the share of epochs consolidated into the mass
 *   attach, lift, curl: how long sheets lie along the mass, how strongly they bend away from it, how they curl
 *   width, thick: a sheet's breadth and thickness
 */
export const GROWN_CONSTRUCTIONS = {
  open: { label: 'Open', mass: 0.4, girth: 0.28, lean: 0.3, consolidate: 0.4, attach: 1, lift: 1, curl: 1, width: 1, thick: 0.05, turns: 1.45, waves: 1.4, open: 1, ribbon: 0.36, crestHeight: 1 },
  gathered: { label: 'Gathered', mass: 0.45, girth: 0.3, lean: 0.24, consolidate: 0.5, attach: 1.3, lift: 0.6, curl: 0.8, width: 0.92, thick: 0.055, turns: 1.25, waves: 1.2, open: 0.6, ribbon: 0.32, crestHeight: 0.92 },
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return lerp(b, a, h) - k * h * (1 - h)
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/* --- the mass ---------------------------------------------------------------- */

function ellipsoid(l, x, y, z) {
  const px = (x - l.x) / l.rx
  const py = (y - l.y) / l.ry
  const pz = (z - l.z) / l.rz
  const k0 = Math.hypot(px, py, pz)
  const k1 = Math.hypot(px / l.rx, py / l.ry, pz / l.rz)
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(l.rx, l.ry, l.rz)
}

/** The mass's signed distance. Its lobes lean with height toward where its matter came from (`lean`). */
function massDistance(m, x, y, z) {
  const sx = x - m.leanX * y
  const sz = z - m.leanZ * y
  let d = ellipsoid(m.lobes[0], sx, y, sz)
  for (let i = 1; i < m.lobes.length; i++) d = smin(d, ellipsoid(m.lobes[i], sx, y, sz), m.k)
  // A flat foot, set on the ground.
  return Math.max(d, -y - 0.002)
}

function massOf(epochs, H, C, D, random) {
  const Hm = C.mass * H
  const R = C.girth * H
  const ca = Math.cos(D)
  const sa = Math.sin(D)
  const at = (along, across, y, rx, ry, rz) => ({ x: ca * along - sa * across, y, z: sa * along + ca * across, rx, ry, rz })
  // A broad foot, a leaning body, and a shoulder drawn up toward where most matter came from.
  const lobes = [
    at(-0.08 * R, 0.05 * R, 0.18 * Hm, R * 1.05, 0.26 * Hm, R * 0.95),
    at(0.16 * R, -0.04 * R, 0.5 * Hm, R * 0.76, 0.42 * Hm, R * 0.68),
    at(0.55 * R, 0.14 * R, 0.8 * Hm, R * 0.5, 0.26 * Hm, R * 0.44),
  ]
  // Each consolidated epoch a lobe, laid toward where its matter came from, higher as it is younger.
  const n = epochs.length
  epochs.forEach((e, k) => {
    const rel = wrap(e.dir - D)
    const r = 0.36 * R
    const size = Math.cbrt(e.amount)
    const y = lerp(0.28, 0.74, n > 1 ? k / (n - 1) : 0.5) * Hm
    lobes.push(at(Math.cos(rel) * r, Math.sin(rel) * r, y, R * 0.56 * size, 0.3 * Hm * size, R * 0.5 * size))
  })
  return {
    H,
    Hm,
    R,
    lobes,
    k: 0.1 * H,
    leanX: ca * C.lean,
    leanZ: sa * C.lean,
    seed: Math.floor(random() * 1e9),
  }
}

/** Where the mass's surface is, from its axis at height y toward azimuth `a`: [x, z, radius]. */
function surfaceAt(m, a, y) {
  const ox = m.leanX * y
  const oz = m.leanZ * y
  const dx = Math.cos(a)
  const dz = Math.sin(a)
  if (massDistance(m, ox, y, oz) > 0) return [ox, oz, 0]
  let lo = 0
  let hi = 2.5 * m.R
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (massDistance(m, ox + dx * mid, y, oz + dz * mid) < 0) lo = mid
    else hi = mid
  }
  return [ox + dx * lo, oz + dz * lo, lo]
}

/* --- the sheets ---------------------------------------------------------------- */

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
/** v turned about unit axis k by angle a. */
const turn = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}

function massNormal(m, x, y, z) {
  const e = 0.004
  return norm([
    massDistance(m, x + e, y, z) - massDistance(m, x - e, y, z),
    massDistance(m, x, y + e, z) - massDistance(m, x, y - e, z),
    massDistance(m, x, y, z + e) - massDistance(m, x, y, z - e),
  ])
}

/**
 * A lap: a short sheet of its own, from an epoch that brought little. It grows like a strip of cast glass laid
 * while soft: from its root in the mass it first lies along the mass (`attach`, a share
 * of its length; `hug`, how close), heading round or up it (`heading`, radians up from round); then, free, it
 * bends away from it (`lift`), may keep going round it standing off (`orbit`), veers (`veer`), twists (`twist`, radians over its free part) and at its end curls
 * (`curl` over the last `curlLen`; positive away from the mass, negative back over it). Lengths are fractions
 * of the Core's height, curvatures per Core height.
 */
const GESTURES = {
  // Laps the mass on its own diagonal, mostly attached, its end lifting a little.
  lap: { height: 0, turn: 0, heading: 0.45, length: 0.55, width: 0.28, attach: 0.7, hug: 0.004, lift: 2.4, orbit: 0.8, veer: 0, twist: 0.3, curl: 1.8, curlLen: 0.2, cup: 0.04, skew: 0.5 },
}

/** One sheet: its spine and frames, grown along the mass and then free. */
function growSheet(m, e, role, sign, size, H, C, random, lapAt) {
  const G = GESTURES[role]
  const n = GROWN.along
  const L = G.length * H * Math.sqrt(size)
  const ds = L / (n - 1)
  const thick = C.thick * H * (role === 'lap' ? 0.85 : 1)
  const width = G.width * size * C.width * H
  const attach = Math.min(0.85, G.attach * C.attach)
  const lift = (G.lift * C.lift) / H
  const curl = (G.curl * C.curl) / H
  const twist = G.twist * sign * (0.8 + 0.4 * random())
  const freeLen = Math.max((1 - attach) * L, 1e-3)
  const tau = twist / freeLen
  // Its root: on the mass, on the side its matter came from.
  // (The crest starts on the far side, so that it rises on the near.)
  const a0 = e.dir - G.turn * sign + (random() - 0.5) * (role === 'lap' ? 1.2 : 0.3)
  const y0 = clamp((role === 'lap' ? lapAt : G.height) * H + (random() - 0.5) * 0.04 * H, 0.08 * H, 0.82 * m.Hm)
  const [sx, sz] = surfaceAt(m, a0, y0)
  let p = [sx, y0, sz]
  let N = massNormal(m, ...p)
  const round = norm(cross([0, 1, 0], N))
  const up = norm(cross(N, round))
  const around = round.map((v) => v * sign)
  // Laps each on their own diagonal, some climbing, some descending, some nearly level.
  const heading = role === 'lap' ? (random() - 0.5) * 0.4 : G.heading
  let T = norm(around.map((v, c) => Math.cos(heading) * v + Math.sin(heading) * up[c]))
  const offset = (s) => lerp(-2.5 * thick, 0.5 * thick + G.hug * H, smoothstep(0, Math.max(attach, 0.05), s))
  const points = []
  const frames = []
  const lie = []
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1)
    if (s <= attach) {
      // Lying along the mass: on its surface (offset), its face to the mass, keeping its heading.
      const d = massDistance(m, ...p)
      const g = massNormal(m, ...p)
      p = p.map((v, c) => v - (d - offset(s)) * g[c])
      N = g
      // Keeping its inclination on the mass (not drifting up or down it as a geodesic would).
      const rd = norm(cross([0, 1, 0], N))
      const ud = norm(cross(N, rd))
      T = norm(rd.map((v, c) => Math.cos(heading) * v * sign + Math.sin(heading) * ud[c]))
      lie.push(1)
    } else {
      // Free: what it bends toward is said in the world (away from the mass, round it, up), so twisting turns
      // only its face; its end curls over its own face. Kept off the mass and the ground.
      const f = smoothstep(attach, attach + 0.08, s)
      const off = 1 - smoothstep(attach + 0.1, attach + 0.22, s)
      const ax = p[0] - m.leanX * p[1]
      const az = p[2] - m.leanZ * p[1]
      const r = Math.max(Math.hypot(ax, az), 0.3 * m.R)
      const inward = [-ax / r, 0, -az / r]
      const away = massNormal(m, ...p)
      const before = 1 - smoothstep(1 - G.curlLen - 0.1, 1 - G.curlLen, s)
      const K = [0, 0, 0]
      const add = (v, k) => {
        K[0] += v[0] * k
        K[1] += v[1] * k
        K[2] += v[2] * k
      }
      add(away, lift * f * off)
      add(inward, (G.orbit * (1 - off) * f * before) / r)
      add([0, 1, 0], (G.veer / H) * f)
      // (Some hold their level.)
      if (G.level) add([0, 1, 0], (-T[1] * G.level * f * before) / H)
      add(N, curl * smoothstep(1 - G.curlLen, 1, s))
      const clear = massDistance(m, ...p)
      if (clear < 0.6 * thick + 0.03) add(away, 6 / H)
      const B0 = cross(T, N)
      // (Its lower edge, not only its spine, kept off the ground.)
      const low = p[1] - Math.abs(B0[1]) * width * 0.5
      if (low < thick + 0.08) add([0, 1, 0], (14 / H) * smoothstep(thick + 0.08, thick, low) + 4 / H)
      const kN = dot(K, N)
      const kB = dot(K, B0)
      const omega = [0, 1, 2].map((c) => tau * T[c] - kB * N[c] + kN * B0[c])
      const w = Math.hypot(...omega)
      if (w > 1e-9) {
        const k = omega.map((v) => v / w)
        T = norm(turn(T, k, w * ds))
        N = norm(turn(N, k, w * ds))
      }
      N = norm(N.map((v, c) => v - dot(N, T) * T[c]))
      lie.push(1 - f)
    }
    points.push(p.slice())
    frames.push({ T: T.slice(), N: N.slice(), B: norm(cross(T, N)) })
    p = p.map((v, c) => v + T[c] * ds)
  }
  const skew = G.skew * (role === 'lap' && random() < 0.5 ? -1 : 1) * sign
  return { role, epoch: e, points, frames, lie, width, thick, cupFree: G.cup, skew, R: m.R }
}

/**
 * The laid ribbon: the later epochs' matter laid as ONE continuous broad band, in order, each epoch a stretch
 * of it. It runs on an envelope round the mass (larger than the mass, leaning with it, drawn in toward the top
 * like a flame), so the whole stays bounded and its turns make loops with space inside. Along it:
 *   - round: it winds round the mass (`turns`), each stretch drawn toward where its epoch's matter came from
 *   - up: it rises through the history to the crest, rising and falling as it goes, more where more arrived
 *   - off: its oldest stretch lies on the mass; it stands further off the younger it is (`open`)
 *   - its face: looking out from the envelope, tilting stretch by stretch, flaring at the crest
 *   - its breadth: broader where more matter arrived
 */
function laidRibbon(m, epochs, H, C, D, random, { sign = 1, share = 1, crest = C.crestHeight, open = C.open } = {}) {
  const n = Math.round(GROWN.along * (1 + share))
  const total = epochs.reduce((s2, e) => s2 + e.amount, 0)
  const mean = total / epochs.length
  // Where along it each epoch's stretch lies.
  const edges = [0]
  for (const e of epochs) edges.push(edges[edges.length - 1] + e.amount / total)
  const epochAt = (t) => {
    let k = 0
    while (k < epochs.length - 1 && edges[k + 1] < t) k++
    return { k, u: (t - edges[k]) / Math.max(edges[k + 1] - edges[k], 1e-6) }
  }
  const phase = random() * Math.PI * 2
  const waves = C.waves + random() * 0.5
  const tiltPhase = random() * Math.PI * 2
  const start = D + Math.PI * (0.65 + 0.3 * random()) * sign
  const sweep = C.turns * (0.45 + 0.55 * share) * Math.PI * 2 * sign
  const at = (t) => {
    const { k } = epochAt(t)
    const e = epochs[k]
    const near = Math.exp(-((t - (edges[k] + edges[k + 1]) / 2) ** 2) / (2 * 0.06 * 0.06))
    let a = start + sweep * t
    a += 0.35 * Math.sin(wrap(e.dir - a)) * near
    const amp = 0.15 * H * Math.sqrt(e.amount / mean)
    const rise = lerp(0.07, 0.8, Math.pow(t, 0.9)) * H + amp * Math.sin(Math.PI * 2 * waves * t + phase) * smoothstep(0, 0.12, t) * (1 - smoothstep(0.82, 1, t))
    const top = Math.max(crest * H, 0.9 * m.Hm)
    const rise2 = rise * (top / H)
    const y = t > 0.8 ? lerp(rise2, top, smoothstep(0.8, 1, t)) : rise2
    const gap = open * H * (0.02 + 0.2 * smoothstep(0.05, 0.9, t)) * (0.85 + 0.3 * Math.sin(5.1 * t + phase))
    const ox = m.leanX * y
    const oz = m.leanZ * y
    // The envelope: the mass's surface below its shoulder; above it, drawn in toward the crest.
    const yy = Math.min(y, 0.82 * m.Hm)
    const sr = surfaceAt(m, a, yy)[2]
    const above = smoothstep(0.82 * m.Hm, Math.max(top, 0.82 * m.Hm + 0.05), y)
    const r = lerp(sr, 0.45 * m.R, above) + gap - (t < 0.04 ? (1 - t / 0.04) * C.thick * H * 2 : 0)
    return [ox + Math.cos(a) * r, y, oz + Math.sin(a) * r]
  }
  const points = []
  for (let i = 0; i < n; i++) points.push(at(i / (n - 1)))
  // Its frame: facing out from the envelope, tilting along it, flaring at the crest.
  const frames = []
  const widths = []
  const lie = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const p = points[i]
    const T = norm(points[Math.min(i + 1, n - 1)].map((v, c) => v - points[Math.max(i - 1, 0)][c]))
    const ax = p[0] - m.leanX * p[1]
    const az = p[2] - m.leanZ * p[1]
    let out = norm([ax, 0.25, az])
    out = norm(out.map((v, c) => v - dot(out, T) * T[c]))
    const tilt = 0.5 * Math.sin(Math.PI * 2 * 0.9 * t + tiltPhase) * smoothstep(0.1, 0.3, t) + 0.55 * smoothstep(0.82, 1, t) * -sign
    const N = turn(out, T, tilt)
    frames.push({ T, N, B: norm(cross(T, N)) })
    const { k } = epochAt(t)
    widths.push(C.ribbon * H * (0.8 + 0.25 * Math.sqrt(epochs[k].amount / mean)))
    lie.push(1 - smoothstep(0.02, 0.2, t))
  }
  // (Its lower edge kept just above the ground, eased along it.)
  const lift = points.map((p, i) => Math.max(0, 0.02 + 0.5 * widths[i] * Math.abs(frames[i].B[1]) - p[1]))
  for (let pass = 0; pass < 3; pass++) {
    const prev = lift.slice()
    for (let i = 0; i < n; i++) {
      let sum = 0
      let wsum = 0
      for (let j = -6; j <= 6; j++) {
        const k = Math.min(n - 1, Math.max(0, i + j))
        const wgt = Math.exp(-(j * j) / 18)
        sum += prev[k] * wgt
        wsum += wgt
      }
      lift[i] = Math.max(prev[i], sum / wsum)
    }
  }
  points.forEach((p, i) => {
    if (i / (n - 1) > 0.04) p[1] += lift[i]
  })
  // (Each epoch's warmth along its own stretch.)
  const warmAt = points.map((_, i) => epochs[epochAt(i / (n - 1)).k])
  return { role: 'laid', epochs: warmAt, points, frames, lie, widths, thick: C.thick * H, cupFree: 0.06, skew: 0.5 * sign, R: m.R, n }
}

/**
 * A sheet's surface: its spine swept by a rounded section (flat faces, rounded edges). Where it lies along the
 * mass its breadth curves to the mass; free, it straightens. Its root, inside the mass, and its tip close.
 * Attributes per vertex: info = (its epoch's time, warmth, how far along it, its full thickness here).
 */
function sheetMesh(sheet, out) {
  const { around } = GROWN
  const along = sheet.n ?? GROWN.along
  const base = out.position.length / 3
  for (let i = 0; i < along; i++) {
    const u = i / (along - 1)
    const e = sheet.epochs ? sheet.epochs[i] : sheet.epoch
    const p = sheet.points[i]
    const { N: n, B: b } = sheet.frames[i]
    const rootClose = Math.sqrt(smoothstep(0, sheet.widths ? 0.025 : 0.06, u))
    const t0 = sheet.widths ? 0.9 : 0.8
    const tip = u > t0 ? Math.sqrt(Math.max(0, 1 - ((u - t0) / (1 - t0)) ** 2)) : 1
    const breadth = sheet.widths ? sheet.widths[i] : sheet.width
    const full = 0.5 * breadth * (0.5 + 0.5 * smoothstep(0.02, sheet.widths ? 0.08 : 0.3, u)) * rootClose
    const w = full * tip
    // Its end cut on a slant: one edge runs on, the other comes in.
    const shift = sheet.skew * (full - w)
    const h = 0.5 * sheet.thick * (1 - 0.3 * u) * rootClose * Math.sqrt(tip)
    const rho = Math.min(h, w)
    const flat = Math.max(w - rho, 0)
    // Curved across to lie on the mass; free, a little cupped.
    const hugCup = (w * w) / (2 * sheet.R * 1.1)
    const cup = lerp(sheet.cupFree * breadth, hugCup, sheet.lie[i])
    for (let j = 0; j < around; j++) {
      const q = j / around
      let x
      let y
      if (q < 0.3) {
        x = lerp(-flat, flat, q / 0.3)
        y = h
      } else if (q < 0.5) {
        const a = Math.PI / 2 - ((q - 0.3) / 0.2) * Math.PI
        x = flat + rho * Math.cos(a)
        y = h * Math.sin(a)
      } else if (q < 0.8) {
        x = lerp(flat, -flat, (q - 0.5) / 0.3)
        y = -h
      } else {
        const a = -Math.PI / 2 - ((q - 0.8) / 0.2) * Math.PI
        x = -flat + rho * Math.cos(a)
        y = h * Math.sin(a)
      }
      const X = w > 1e-6 ? x / w : 0
      const bend = -cup * (X * X - 0.33)
      const xs = x + shift
      out.position.push(p[0] + b[0] * xs + n[0] * (y + bend), p[1] + b[1] * xs + n[1] * (y + bend), p[2] + b[2] * xs + n[2] * (y + bend))
      out.info.push(e.t, e.warm, sheet.widths ? 2 + u : u, 2 * h)
    }
  }
  for (let i = 0; i < along - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = base + i * around + j
      const b = base + i * around + ((j + 1) % around)
      const c = base + (i + 1) * around + j
      const d = base + (i + 1) * around + ((j + 1) % around)
      out.index.push(a, c, b, b, c, d)
    }
  }
  return { start: base, count: along * around, along, tangents: sheet.frames.map((f) => f.T) }
}

/** Smooth normals from the faces round each vertex; at a closed root or tip, along the spine. */
function normalsOf(position, index, spans) {
  const n = new Float32Array(position.length)
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3
    const b = index[t + 1] * 3
    const c = index[t + 2] * 3
    const e1 = [position[b] - position[a], position[b + 1] - position[a + 1], position[b + 2] - position[a + 2]]
    const e2 = [position[c] - position[a], position[c + 1] - position[a + 1], position[c + 2] - position[a + 2]]
    const f = cross(e1, e2)
    for (const v of [a, b, c]) {
      n[v] += f[0]
      n[v + 1] += f[1]
      n[v + 2] += f[2]
    }
  }
  for (const s of spans) {
    for (let i = 0; i < s.along; i++) {
      for (let j = 0; j < GROWN.around; j++) {
        const v = (s.start + i * GROWN.around + j) * 3
        const l = Math.hypot(n[v], n[v + 1], n[v + 2])
        if (l > 1e-12) {
          n[v] /= l
          n[v + 1] /= l
          n[v + 2] /= l
        } else {
          const t = s.tangents[i]
          const sg = i < s.along / 2 ? -1 : 1
          n[v] = t[0] * sg
          n[v + 1] = t[1] * sg
          n[v + 2] = t[2] * sg
        }
      }
    }
  }
  return n
}

/* --- the form ---------------------------------------------------------------- */

export function grownForm(history, { matter = 1, construction = 'open' } = {}) {
  const C = GROWN_CONSTRUCTIONS[construction] ?? GROWN_CONSTRUCTIONS.open
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 4, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 131 + 0x36b)
  const sum = (list) => list.reduce((s, e) => s + e.amount, 0)
  const H = GROWN.height * Math.pow(sum(epochs) / sum(all), 0.4)
  // Where most of its matter came from: their mean direction, by amount.
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const consolidated = clamp(Math.round(count * C.consolidate), 3, count - 1)
  const mass = massOf(epochs.slice(0, consolidated), H, C, D, random)
  // The later epochs, laid in order as ribbons: matter from either side of where most came from lays its own,
  // winding its own way; the side that brought more lays the primary, rising to the crest, the other a lower,
  // more open one. The two that brought least lap the mass on their own.
  const later = epochs.slice(consolidated)
  const byAmount = later.map((e, i) => ({ e, i })).sort((a, b) => a.e.amount - b.e.amount)
  const lapping = new Set(later.length > 5 ? byAmount.slice(0, 2).map((x) => x.i) : later.length > 4 ? [byAmount[0].i] : [])
  const laid = later.filter((_, i) => !lapping.has(i))
  const sideOf = (e) => (wrap(e.dir - D) >= 0 ? 1 : -1)
  let left = laid.filter((e) => sideOf(e) > 0)
  let right = laid.filter((e) => sideOf(e) < 0)
  // (A side with a single epoch lays nothing of its own: it joins the other.)
  if (left.length < 2) [left, right] = [[], laid]
  else if (right.length < 2) [left, right] = [laid, []]
  const amountOf = (list) => list.reduce((s2, e) => s2 + e.amount, 0)
  const [major, minor, majorSign] = amountOf(left) >= amountOf(right) ? [left, right, 1] : [right, left, -1]
  const sheets = [laidRibbon(mass, major, H, C, D, random, { sign: majorSign, share: 1 })]
  if (minor.length) sheets.push(laidRibbon(mass, minor, H, C, D, random, { sign: -majorSign, share: amountOf(minor) / amountOf(major), crest: 0.55 * C.crestHeight, open: 1.25 * C.open }))
  let lapIndex = 0
  later.forEach((e, i) => {
    if (!lapping.has(i)) return
    const sign = lapIndex % 2 ? 1 : -1
    sheets.push(growSheet(mass, e, 'lap', sign, 1, H, C, random, lerp(0.14, 0.3, lapIndex++)))
  })
  return { construction, H, D, mass, sheets, epochs: count, consolidated }
}

/* --- the mass's history, inside it ------------------------------------------- */

/**
 * The mass's volume: per voxel (RGBA) its layer (which consolidated epoch laid it: eccentric shells, each
 * thicker toward where its matter came from, their boundaries gently waved; its outermost skin clear glass),
 * its warmth (honey and champagne within, more in warm epochs and deeper in), small inclusions in a few places,
 * and inside (a smooth ramp, two voxels each way).
 */
function massVolume(form, history, res, extent) {
  const { mass: m } = form
  const epochs = history.epochs.slice(0, form.consolidated)
  const n = epochs.length
  const simplex = makeSimplex3(m.seed)
  const random = mulberry32(m.seed + 17)
  // Its box: the mesh's own extent, a little larger.
  const pad = 0.04
  const b = [extent[0] - pad, -pad, extent[2] - pad, extent[3] + pad, extent[4] + pad, extent[5] + pad]
  const size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  // Each consolidated epoch's stage: the mass so far, smaller, its centre held away from where that epoch's
  // matter came from (so what it laid is thicker on that side).
  const cx = m.leanX * m.Hm * 0.5
  const cz = m.leanZ * m.Hm * 0.5
  const stages = epochs.map((e, k) => {
    const f = Math.pow((k + 1) / (n + 0.6), 0.5)
    const push = 0.22 * m.R * (1 - f)
    return { f, ox: cx - Math.cos(e.dir) * push, oy: 0.02 * m.H * (1 - f), oz: cz - Math.sin(e.dir) * push }
  })
  const skin = 0.06 * m.H
  for (let k = 0; k < nz; k++) {
    const z = b[2] + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = b[1] + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = b[0] + (i + 0.5) * (size[0] / nx)
        const d = massDistance(m, x, y, z)
        if (d > vox * 2.2) continue
        const wave = 0.03 * m.H * fbm3(simplex, x * 1.4, y * 1.1, z * 1.4, 2)
        let layer = n
        for (let s = 0; s < n; s++) {
          const st = stages[s]
          const ds = massDistance(m, st.ox + (x - st.ox) / st.f, st.oy + (y - st.oy) / st.f, st.oz + (z - st.oz) / st.f) * st.f
          if (ds + wave < 0) {
            layer = s
            break
          }
        }
        const isSkin = -d < skin + 0.4 * wave
        const age = isSkin ? 1 : (layer + 0.5) / (n + 1)
        let warm = 0
        if (!isSkin) {
          const e = epochs[Math.min(layer, n - 1)]
          const deep = 1 - layer / n
          warm = clamp(0.3 + 0.55 * e.warm + 0.3 * deep, 0, 1) * (0.85 + 0.15 * fbm3(simplex, x * 2.2 + 5.1, y * 2.2, z * 2.2, 2))
          // (Into the clear skin gradually: amber held inside glass, not outlined.)
          warm *= smoothstep(skin, skin * 1.6, -d + 0.4 * wave)
        }
        data[o] = Math.round(255 * clamp(age, 0, 1))
        data[o + 1] = Math.round(255 * clamp(warm, 0, 1))
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, d))
      }
    }
  }
  // (Layers and warmth eased across a few voxels, so their boundaries are soft, never stepped.)
  const tmp = new Uint8Array(data.length)
  for (let pass = 0; pass < 2; pass++) {
    for (const axis of [1, nx, nx * ny]) {
      tmp.set(data)
      const len = axis === 1 ? nx : axis === nx ? ny : nz
      for (let v = 0; v < nx * ny * nz; v++) {
        const at = axis === 1 ? v % nx : axis === nx ? Math.floor(v / nx) % ny : Math.floor(v / (nx * ny))
        if (data[4 * v + 3] === 0) continue
        for (const c of [0, 1]) {
          let sum = 2 * tmp[4 * v + c]
          let w = 2
          if (at > 0 && tmp[4 * (v - axis) + 3] > 0) {
            sum += tmp[4 * (v - axis) + c]
            w++
          }
          if (at < len - 1 && tmp[4 * (v + axis) + 3] > 0) {
            sum += tmp[4 * (v + axis) + c]
            w++
          }
          data[4 * v + c] = Math.round(sum / w)
        }
      }
    }
  }
  // A few small inclusions, gathered in two or three places deep inside, where layers fused.
  const sites = 1 + (random() < 0.5 ? 1 : 0)
  for (let c = 0; c < sites; c++) {
    let site = null
    for (let tries = 0; tries < 200 && !site; tries++) {
      const x = lerp(b[0], b[3], random())
      const y = lerp(b[1] + 0.25 * size[1], b[4] - 0.3 * size[1], random())
      const z = lerp(b[2], b[5], random())
      if (massDistance(m, x, y, z) < -0.1 * m.H) site = [x, y, z]
    }
    if (!site) continue
    const spread = (0.06 + 0.05 * random()) * m.H
    const count = 6 + Math.floor(random() * 8)
    for (let s = 0; s < count; s++) {
      const g = () => (random() + random() + random() - 1.5) * spread
      const p = [site[0] + g(), site[1] + g() * 0.6, site[2] + g()]
      const r = vox * (0.7 + random() * 0.9)
      const lo = [0, 1, 2].map((c2) => Math.max(0, Math.floor((p[c2] - r - b[c2]) / (size[c2] / dims[c2]))))
      const hi = [0, 1, 2].map((c2) => Math.min(dims[c2] - 1, Math.ceil((p[c2] + r - b[c2]) / (size[c2] / dims[c2]))))
      for (let k = lo[2]; k <= hi[2]; k++)
        for (let j = lo[1]; j <= hi[1]; j++)
          for (let i = lo[0]; i <= hi[0]; i++) {
            const x = b[0] + (i + 0.5) * (size[0] / nx)
            const y = b[1] + (j + 0.5) * (size[1] / ny)
            const z = b[2] + (k + 0.5) * (size[2] / nz)
            const v = clamp(1 - Math.hypot(x - p[0], y - p[1], z - p[2]) / (r + vox * 0.7), 0, 1)
            const o = 4 * (i + nx * (j + ny * k)) + 2
            data[o] = Math.max(data[o], Math.round(255 * v))
          }
    }
  }
  return { data, dims, min: [b[0], b[1], b[2]], size }
}

/* --- building it ------------------------------------------------------------- */

export function buildGrown({ seed = 1, construction = 'open', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = GROWN.cell, volume = GROWN.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = grownForm(history, { matter, construction })
  const m = form.mass
  // The mass, meshed.
  const vb = [Infinity, -0.03, Infinity, -Infinity, -Infinity, -Infinity]
  for (const l of m.lobes) {
    vb[0] = Math.min(vb[0], l.x - l.rx)
    vb[2] = Math.min(vb[2], l.z - l.rz)
    vb[3] = Math.max(vb[3], l.x + l.rx)
    vb[4] = Math.max(vb[4], l.y + l.ry)
    vb[5] = Math.max(vb[5], l.z + l.rz)
  }
  const top = vb[4]
  // (Smoothly joined lobes swell past their own extents: room for that.)
  const room = 0.05 + 0.35 * m.k
  const massBounds = [vb[0] + Math.min(0, m.leanX * top) - room, vb[1], vb[2] + Math.min(0, m.leanZ * top) - room, vb[3] + Math.max(0, m.leanX * top) + room, top + room, vb[5] + Math.max(0, m.leanZ * top) + room]
  const massMesh = surfaceNets((x, y, z) => massDistance(m, x, y, z), massBounds, cell, { project: 2 })
  // The sheets, swept.
  const acc = { position: [], info: [], index: [] }
  const spans = form.sheets.map((s) => sheetMesh(s, acc))
  const position = new Float32Array(acc.position)
  const index = new Uint32Array(acc.index)
  const normal = normalsOf(position, index, spans)
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  const extent = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < massMesh.position.length; i += 3) {
    for (let c = 0; c < 3; c++) {
      extent[c] = Math.min(extent[c], massMesh.position[i + c])
      extent[c + 3] = Math.max(extent[c + 3], massMesh.position[i + c])
    }
  }
  const vol = massVolume(form, history, volume, extent)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  // Its extent, and its foot's breadth.
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (const p of [massMesh.position, position]) {
    for (let i = 0; i < p.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        bounds[c] = Math.min(bounds[c], p[i + c])
        bounds[c + 3] = Math.max(bounds[c + 3], p[i + c])
      }
    }
  }
  return {
    kind: 'grown',
    synthetic: true,
    history,
    form: {
      construction,
      height: bounds[4],
      foot: 2 * m.R * 1.02,
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.consolidated,
      strata: form.sheets.length,
      roles: form.sheets.map((s) => s.role),
    },
    mass: { mesh: massMesh, volume: vol },
    sheets: { position, normal, info: new Float32Array(acc.info), index },
    bounds,
    stats: {
      vertices: massMesh.position.length / 3 + position.length / 3,
      triangles: massMesh.index.length / 3 + index.length / 3,
      meshMs: Math.round(t1 - t0),
      volumeMs: Math.round(t2 - t1),
    },
  }
}
