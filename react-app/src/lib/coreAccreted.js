import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36C (docs/36-core-mature.md): the mature Core as continuous ribbons, kept for comparison with the
 * swirled shells (lib/coreSwirled.js). Each side of where matter came from lays one long, thick band of glass,
 * epoch by epoch: its older stretches wound tight and low, fused with a little consolidated matter, its younger
 * ones freer, each with a gesture of its own (rising, reaching, folding back, looping). One field, one glass:
 * amber as a concentration of matter within the bands (`volume`).
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const ACCRETED = {
  height: CORE.height,
  cell: 0.03,
  volume: 96,
  /** Spacing of the samples along a stratum (m). */
  spacing: 0.03,
}

/**
 * Two constructions of one language. inner: the radius its ribbons start at (a share of the height); grow: how
 * much further out they get; turns: how far round the major ribbon winds; waves, rise: how often and how much
 * it rises and falls once free; lean: toward where matter came from; consolidate: the share of epochs wound
 * into the body; thick, breadth: the ribbon's; open: how far younger stretches stand off; reach: their gestures.
 */
export const ACCRETED_CONSTRUCTIONS = {
  accreted: { label: 'Accreted', inner: 0.17, grow: 1.1, turns: 1.7, waves: 1.6, rise: 0.11, lean: 0.14, consolidate: 0.45, thick: 0.058, breadth: 0.3, open: 1, reach: 1 },
  unfurled: { label: 'Unfurled', inner: 0.16, grow: 1.4, turns: 1.5, waves: 1.4, rise: 0.15, lean: 0.2, consolidate: 0.35, thick: 0.052, breadth: 0.32, open: 1.6, reach: 1.3 },
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b)
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return lerp(b, a, h) - k * h * (1 - h)
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
const turn = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}

/* --- the strata ---------------------------------------------------------------- */

/**
 * What a newer epoch's stretch of ribbon does, over its stretch (u: 0 .. 1), on top of the ribbon's own course:
 * how much higher (y) and further out (r) it goes, in shares of the height, and how its face turns (tilt).
 * Each is zero at the stretch's ends, so the ribbon stays one continuous band.
 */
const GESTURES = {
  rise: (u, w) => ({ y: 0.3 * w, r: 0.05 * w, tilt: -0.25 * w }),
  reach: (u, w) => ({ y: 0.05 * w, r: 0.3 * w, tilt: 0.9 * w }),
  fold: (u, w) => ({ y: -0.2 * w, r: -0.03 * w, tilt: -0.55 * w }),
  loop: (u) => ({ y: 0.16 * Math.sin(Math.PI * 2 * u), r: 0.2 * Math.sin(Math.PI * u), tilt: 0.45 * Math.sin(Math.PI * u) }),
}
const POOL = ['rise', 'reach', 'fold', 'loop']

/**
 * One ribbon: the epochs given, laid in order as one continuous broad thick band winding round the leaning
 * centre. It starts low and close, wound tight (its older stretches, consolidated); it goes further out and
 * rises and falls more as it gets younger; each younger stretch does its own gesture. Samples evenly spaced
 * along it, each with its frame, half breadth and half thickness (and how they change along), its epoch.
 */
function ribbonOf(form, list, opts, random) {
  const { H, C, D, leanX, leanZ } = form
  const { sign, turns, r0, lift } = opts
  const total = list.reduce((s2, x) => s2 + x.e.amount, 0)
  const mean = total / list.length
  const edges = [0]
  for (const x of list) edges.push(edges[edges.length - 1] + x.e.amount / total)
  const epochAt = (t) => {
    let k = 0
    while (k < list.length - 1 && edges[k + 1] < t) k++
    return { k, u: clamp((t - edges[k]) / Math.max(edges[k + 1] - edges[k], 1e-6), 0, 1) }
  }
  // Where it becomes free: the first younger epoch's stretch.
  const firstYoung = list.findIndex((x) => !x.old)
  const tFree = firstYoung < 0 ? 1 : edges[firstYoung]
  const phase = random() * Math.PI * 2
  const tiltPhase = random() * Math.PI * 2
  const waves = C.waves + random() * 0.6
  const a0 = D + Math.PI * (0.6 + 0.5 * random()) * sign
  const n = 1200
  const raw = []
  const tilt = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const { k, u } = epochAt(t)
    const x = list[k]
    const free = smoothstep(tFree - 0.04, tFree + 0.18, t)
    let a = a0 + sign * Math.PI * 2 * turns * t
    // Each stretch drawn a little toward where its matter came from.
    a += 0.3 * Math.sin(wrap(x.e.dir - a)) * Math.sin(Math.PI * u)
    const amp = (0.035 + C.rise * free) * Math.sqrt(x.e.amount / mean)
    let y = H * (0.08 + lift * Math.pow(t, 0.9) + amp * Math.sin(Math.PI * 2 * waves * t + phase))
    let r = r0 * H * (1 + C.grow * t) * (1 + 0.14 * Math.cos(a - D)) + C.open * H * free * (0.04 + 0.05 * Math.sin(3.1 * t + phase))
    let tl = 0.35 * Math.sin(Math.PI * 2 * 0.8 * t + tiltPhase) * (0.4 + 0.6 * free)
    if (x.gesture) {
      const g = GESTURES[x.gesture](u, Math.pow(Math.sin(Math.PI * u), 1.3))
      y += g.y * H * C.reach
      r += g.r * H * C.reach
      tl += g.tilt * sign
    }
    raw.push([leanX * y + Math.cos(a) * r, y, leanZ * y + Math.sin(a) * r])
    tilt.push(tl)
  }
  const len = [0]
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]))
  const length = len[n - 1]
  const m = Math.max(8, Math.round(length / ACCRETED.spacing))
  const samples = []
  let j = 0
  for (let i = 0; i < m; i++) {
    const target = (i / (m - 1)) * length
    while (j < n - 2 && len[j + 1] < target) j++
    const f = clamp((target - len[j]) / Math.max(len[j + 1] - len[j], 1e-9), 0, 1)
    const t = (j + f) / (n - 1)
    samples.push({ p: [0, 1, 2].map((c) => lerp(raw[j][c], raw[j + 1][c], f)), t, tilt: lerp(tilt[j], tilt[j + 1], f) })
  }
  for (let i = 0; i < m; i++) {
    const s = samples[i]
    const prev = samples[Math.max(i - 1, 0)].p
    const next = samples[Math.min(i + 1, m - 1)].p
    const T = norm([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]])
    let N = norm([s.p[0] - leanX * s.p[1], 0, s.p[2] - leanZ * s.p[1]])
    N = norm(N.map((v, c) => v - dot(N, T) * T[c]))
    N = turn(N, T, s.tilt)
    s.T = T
    s.N = N
    s.B = norm(cross(T, N))
    const { k, u } = epochAt(s.t)
    const x = list[k]
    s.k = x.k
    s.u = u
    // Broader where more came (eased between stretches); its two ends rounded off.
    const near = clamp(u < 0.5 ? k - 0.5 + u : k + u - 0.5, 0, list.length - 1)
    const k0 = Math.floor(near)
    const k1 = Math.min(k0 + 1, list.length - 1)
    const size = lerp(Math.sqrt(list[k0].e.amount / mean), Math.sqrt(list[k1].e.amount / mean), smoothstep(0, 1, near - k0))
    const end = Math.min(s.t, 1 - s.t) * length
    const round = Math.sqrt(Math.max(0, 1 - (1 - Math.min(end / (0.32 * C.breadth * H), 1)) ** 2))
    const free = smoothstep(tFree - 0.04, tFree + 0.18, s.t)
    s.w = 0.5 * C.breadth * H * clamp(size, 0.8, 1.25) * Math.max(round, 0.02)
    s.h = 0.5 * C.thick * H * lerp(1.15, 0.9, free) * Math.max(Math.sqrt(round), 0.06)
  }
  // (Its lower edge kept above the ground.)
  for (const s of samples) {
    const low = s.p[1] - Math.abs(s.B[1]) * s.w - Math.abs(s.N[1]) * s.h
    if (low < 0.01) s.p[1] += 0.01 - low
  }
  // How breadth and thickness change along, so each piece tapers smoothly into the next.
  for (let i = 0; i < m; i++) {
    const a = samples[Math.max(i - 1, 0)]
    const b = samples[Math.min(i + 1, m - 1)]
    const span = Math.max(Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]), 1e-4)
    samples[i].dw = (b.w - a.w) / span
    samples[i].dh = (b.h - a.h) / span
  }
  return { samples, length, sign, fuse: opts.fuse, epochs: list.map((x) => x.k) }
}

/* --- the form ------------------------------------------------------------------- */

export function accretedForm(history, { matter = 1, construction = 'accreted' } = {}) {
  const C = ACCRETED_CONSTRUCTIONS[construction] ?? ACCRETED_CONSTRUCTIONS.accreted
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 4, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 977 + 0x36c)
  const H = ACCRETED.height * Math.pow(epochs.reduce((s, e) => s + e.amount, 0) / all.reduce((s, e) => s + e.amount, 0), 0.35)
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const form = { H, C, D, leanX: Math.cos(D) * C.lean, leanZ: Math.sin(D) * C.lean }
  const consolidated = clamp(Math.round(count * C.consolidate), 2, count - 1)
  // The younger epochs' gestures: each its own, in an order the seed chooses.
  const pool = POOL.slice()
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  let young = 0
  const items = epochs.map((e, k) => ({ e, k, old: k < consolidated, gesture: k < consolidated ? null : pool[young++ % pool.length] }))
  // Matter from either side of where most came from lays its own ribbon, winding its own way; the side that
  // brought more lays the major one. (A side with fewer than three epochs joins the other.)
  const side = (x) => (wrap(x.e.dir - D) >= 0 ? 1 : -1)
  let left = items.filter((x) => side(x) > 0)
  let right = items.filter((x) => side(x) < 0)
  if (left.length < 3) [left, right] = [[], items]
  else if (right.length < 3) [left, right] = [items, []]
  const amountOf = (list) => list.reduce((s2, x) => s2 + x.e.amount, 0)
  const [major, minor, majorSign] = amountOf(left) >= amountOf(right) ? [left, right, 1] : [right, left, -1]
  const ribbons = [ribbonOf(form, major, { sign: majorSign, turns: C.turns, r0: C.inner, lift: 0.62, fuse: 0.05 * H }, random)]
  if (minor.length) {
    const share = amountOf(minor) / amountOf(major)
    ribbons.push(ribbonOf(form, minor, { sign: -majorSign, turns: C.turns * (0.45 + 0.4 * share), r0: C.inner * 1.15, lift: 0.4, fuse: 0.03 * H }, random))
  }
  form.ribbons = ribbons
  form.strata = epochs.map((e, k) => ({ k, epoch: e, old: k < consolidated, youth: k < consolidated ? 0 : (k - consolidated + 1) / (count - consolidated) }))
  form.consolidated = consolidated
  form.epochs = count
  form.coreR = C.inner * H * 0.95
  form.index = indexOf(ribbons)
  form.scratch = { d: new Float64Array(ribbons.length), at: new Int32Array(ribbons.length) }
  return form
}

/* --- the field ----------------------------------------------------------------- */

const CELL = 0.22
const keyOf = (i, j, k) => ((i + 256) * 512 + (j + 256)) * 512 + (k + 256)

/** Each ribbon's samples, by the cells their reach touches. */
function indexOf(ribbons) {
  const map = new Map()
  ribbons.forEach((rb, ri) => {
    rb.samples.forEach((s, i) => {
      const reach = s.w + s.h + 0.1
      const lo = s.p.map((v) => Math.floor((v - reach) / CELL))
      const hi = s.p.map((v) => Math.floor((v + reach) / CELL))
      for (let a = lo[0]; a <= hi[0]; a++)
        for (let b = lo[1]; b <= hi[1]; b++)
          for (let c = lo[2]; c <= hi[2]; c++) {
            const key = keyOf(a, b, c)
            let list = map.get(key)
            if (!list) map.set(key, (list = []))
            list.push(ri * 65536 + i)
          }
    })
  })
  return map
}

/** One sample's piece of its ribbon: a short slab tapering as the ribbon does, edges rounded by its thickness. */
function pieceDistance(s, x, y, z, half) {
  const qx = x - s.p[0]
  const qy = y - s.p[1]
  const qz = z - s.p[2]
  const a = qx * s.T[0] + qy * s.T[1] + qz * s.T[2]
  const b = qx * s.B[0] + qy * s.B[1] + qz * s.B[2]
  const c = qx * s.N[0] + qy * s.N[1] + qz * s.N[2]
  const aa = clamp(a, -half, half)
  const w = Math.max(s.w + s.dw * aa, 0.002)
  const h = Math.max(s.h + s.dh * aa, 0.002)
  const re = 0.9 * h
  const qb = Math.abs(b) - w + re
  const qc = Math.abs(c) - h + re
  const e = Math.hypot(Math.max(qb, 0), Math.max(qc, 0)) + Math.min(Math.max(qb, qc), 0) - re
  return Math.max(e, Math.abs(a) - half)
}

/** Consolidated matter inside the innermost windings. */
function coreDistance(form, x, y, z) {
  const ax = x - form.leanX * y
  const az = z - form.leanZ * y
  const r = Math.hypot(ax, az)
  const top = 0.38 * form.H
  const rr = form.coreR * (1 - 0.35 * clamp(y / top, 0, 1))
  return Math.max(r - rr, y - top, -y - 0.002)
}

/**
 * The body's field at a point: consolidated matter, and its ribbons fused with it (the major more deeply).
 * `out`, if given, receives the nearest epoch's stratum, where in it (along, across, through) and how near the
 * next nearest stretch is.
 */
function fieldAt(form, x, y, z, out = null) {
  const list = form.index.get(keyOf(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)))
  let d = coreDistance(form, x, y, z)
  if (!list) {
    if (out) out.owner = -1
    return Math.max(Math.min(d, 0.35), -y - 0.002)
  }
  const { d: best, at } = form.scratch
  best.fill(Infinity)
  const half = ACCRETED.spacing * 0.75
  let second = Infinity
  let firstAny = Infinity
  let firstK = -1
  for (let q = 0; q < list.length; q++) {
    const ri = (list[q] / 65536) | 0
    const i = list[q] - ri * 65536
    const s = form.ribbons[ri].samples[i]
    const dd = pieceDistance(s, x, y, z, half)
    if (dd < best[ri]) {
      best[ri] = dd
      at[ri] = i
    }
    // (For traces: the nearest piece of another epoch's stretch.)
    if (dd < firstAny) {
      if (s.k !== firstK) second = firstAny
      firstAny = dd
      firstK = s.k
    } else if (dd < second && s.k !== firstK) second = dd
  }
  let owner = -1
  let ownerD = d
  for (let ri = 0; ri < best.length; ri++) {
    if (best[ri] === Infinity) continue
    d = smin(d, best[ri], form.ribbons[ri].fuse)
    if (best[ri] < ownerD) {
      ownerD = best[ri]
      owner = ri
    }
  }
  if (out) {
    out.owner = -1
    out.gap = second - firstAny
    if (owner >= 0) {
      const s = form.ribbons[owner].samples[at[owner]]
      const qx = x - s.p[0]
      const qy = y - s.p[1]
      const qz = z - s.p[2]
      out.owner = s.k
      out.ribbon = owner
      out.along = s.u
      out.alongM = s.t * form.ribbons[owner].length
      out.across = (qx * s.B[0] + qy * s.B[1] + qz * s.B[2]) / Math.max(s.w, 1e-3)
      out.through = (qx * s.N[0] + qy * s.N[1] + qz * s.N[2]) / Math.max(s.h, 1e-3)
    }
  }
  return Math.max(Math.min(d, 0.35), -y - 0.002)
}

/* --- inside -------------------------------------------------------------------- */

/**
 * Per voxel (RGBA): age (its stratum's time); amber, a concentration of matter (along its stratum's middle and
 * through its thickness, more in older and warmer strata, in domains drawn out along it; consolidated matter
 * amber-rich); traces where strata fused, and a few inclusions; inside (a smooth ramp, two voxels each way).
 */
function bodyVolume(form, bounds, history, res) {
  const simplex = makeSimplex3((history.seed | 0) * 13 + 5)
  const random = mulberry32((history.seed | 0) * 29 + 3)
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  const where = {}
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * (size[0] / nx)
        const total = fieldAt(form, x, y, z, where)
        if (total > vox * 2.2) continue
        let age = 0
        let amber
        let trace = 0
        if (where.owner < 0) {
          amber = clamp(0.5 + 0.4 * fbm3(simplex, x * 1.3, y * 1.3, z * 1.3, 2), 0, 1)
        } else {
          const s = form.strata[where.owner]
          age = s.epoch.t
          const middle = Math.exp(-((where.across / 0.6) ** 2))
          const core = clamp(1 - where.through * where.through, 0, 1)
          const domain = smoothstep(-0.3, 0.3, fbm3(simplex, where.alongM * 1.1 + where.ribbon * 9.3, where.across * 0.8, s.k * 0.5, 2))
          const richness = clamp(0.2 + 0.7 * s.epoch.warm, 0, 1) * (s.old ? 1 : 0.9 - 0.35 * s.youth)
          amber = clamp(richness * middle * core * (0.3 + 0.7 * domain) * 1.4, 0, 1)
          if (s.old) trace = (1 - smoothstep(0, 0.03, Math.abs(where.gap))) * 0.5
        }
        data[o] = Math.round(255 * clamp(age, 0, 1))
        data[o + 1] = Math.round(255 * amber)
        data[o + 2] = Math.round(255 * trace)
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
      }
    }
  }
  // A few inclusions, in one or two places deep in the older body.
  const sites = 1 + (random() < 0.5 ? 1 : 0)
  for (let c = 0; c < sites; c++) {
    let site = null
    for (let tries = 0; tries < 400 && !site; tries++) {
      const p = [lerp(x0, x1, random()), lerp(y0, y0 + 0.5 * size[1], random()), lerp(z0, z1, random())]
      if (fieldAt(form, ...p) < -0.04) site = p
    }
    if (!site) continue
    const spread = 0.05 * form.H
    for (let q = 0; q < 8 + Math.floor(random() * 8); q++) {
      const g = () => (random() + random() + random() - 1.5) * spread
      const p = [site[0] + g(), site[1] + g() * 0.6, site[2] + g()]
      const rr = vox * (0.6 + random() * 0.7)
      const lo = [0, 1, 2].map((c2) => Math.max(0, Math.floor((p[c2] - rr - bounds[c2]) / (size[c2] / dims[c2]))))
      const hi = [0, 1, 2].map((c2) => Math.min(dims[c2] - 1, Math.ceil((p[c2] + rr - bounds[c2]) / (size[c2] / dims[c2]))))
      for (let kk = lo[2]; kk <= hi[2]; kk++)
        for (let jj = lo[1]; jj <= hi[1]; jj++)
          for (let ii = lo[0]; ii <= hi[0]; ii++) {
            const x = x0 + (ii + 0.5) * (size[0] / nx)
            const y = y0 + (jj + 0.5) * (size[1] / ny)
            const z = z0 + (kk + 0.5) * (size[2] / nz)
            const v = clamp(1 - Math.hypot(x - p[0], y - p[1], z - p[2]) / (rr + vox * 0.7), 0, 1)
            const o = 4 * (ii + nx * (jj + ny * kk)) + 2
            if (data[o + 1] > 0) data[o] = Math.max(data[o], Math.round(255 * v))
          }
    }
  }
  // (Eased across a voxel or two, so nothing inside is stepped.)
  const tmp = new Uint8Array(data.length)
  for (const axis of [1, nx, nx * ny]) {
    tmp.set(data)
    const len = axis === 1 ? nx : axis === nx ? ny : nz
    for (let v = 0; v < nx * ny * nz; v++) {
      if (data[4 * v + 3] === 0) continue
      const at = axis === 1 ? v % nx : axis === nx ? Math.floor(v / nx) % ny : Math.floor(v / (nx * ny))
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
  return { data, dims, min: [x0, y0, z0], size }
}

/* --- building it ------------------------------------------------------------- */

export function buildAccreted({ seed = 1, construction = 'accreted', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = ACCRETED.cell, volume = ACCRETED.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = accretedForm(history, { matter, construction })
  // Its extent: every stratum's samples, with their reach.
  const ext = [Infinity, 0, Infinity, -Infinity, -Infinity, -Infinity]
  for (const rb of form.ribbons) {
    for (const s of rb.samples) {
      const r = s.w + s.h + 0.06
      for (let c = 0; c < 3; c++) {
        ext[c] = Math.min(ext[c], s.p[c] - r)
        ext[c + 3] = Math.max(ext[c + 3], s.p[c] + r)
      }
    }
  }
  ext[1] = -0.04
  const mesh = surfaceNets((x, y, z) => fieldAt(form, x, y, z), ext, cell, { project: 2 })
  const tight = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < mesh.position.length; i += 3) {
    for (let c = 0; c < 3; c++) {
      tight[c] = Math.min(tight[c], mesh.position[i + c])
      tight[c + 3] = Math.max(tight[c + 3], mesh.position[i + c])
    }
  }
  for (let c = 0; c < 3; c++) {
    tight[c] -= 0.04
    tight[c + 3] += 0.04
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : 0
  const vol = bodyVolume(form, tight, history, volume)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  return {
    kind: 'accreted',
    synthetic: true,
    history,
    form: {
      construction,
      height: tight[4],
      foot: 2 * form.coreR * 2.2,
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.consolidated,
      strata: form.strata.length,
      ribbons: form.ribbons.length,
    },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
