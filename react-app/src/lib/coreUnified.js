import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36D (docs/36-core-mature.md): the mature Core, unified. One body first; then its layered history;
 * then, here and there, local freedom.
 *
 *   - the BODY: one grounded sculptural mass, swept up a single leaning spine (which turns a little to one
 *     side and curls back at its top): a broad, flattened section low, narrowing and flattening as it rises,
 *     turning as it goes. It is the Core's oldest matter, consolidated, and most of its mass
 *   - its STRATA: every later epoch thickens the body where its matter arrived: a layer grown over the body as
 *     it then was (its surface offset outward by the layer's thickness), within a broad patch on the diagonal,
 *     on the side the matter came from, higher as the history goes on. Older layers fuse in until only a soft
 *     step shows; newer ones keep a clearer edge
 *   - LOCAL FREEDOM: the newest layer or two lift along one edge, a lip standing off the body with space
 *     beneath it
 *
 * Inside (`volume`), one glass carries the history: growth rings parallel to the body's surface at depth (its
 * consolidated epochs), with amber concentrated in some of them (the warm ones), broken into domains; amber
 * along the middle of the warmer layers; soft traces where layers were laid; a few inclusions.
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const UNIFIED = { height: CORE.height, cell: 0.028, volume: 100, samples: 72 }

/**
 * width, depth: the body's section at its foot (semi-axes, shares of the height); lean, curl, sway: its spine;
 * twist: how far its section turns as it rises (radians); core: epochs in the body itself; layer: a layer's
 * thickness; patch: a layer's extent; lift: how far the newest layers' edges stand off.
 */
export const UNIFIED_CONSTRUCTIONS = {
  unified: { label: 'Unified', width: 0.4, depth: 0.3, lean: 0.3, curl: 0.14, sway: 0.08, twist: 0.8, bend: 0.9, core: 2, layer: 0.032, patch: 1, lift: 1 },
  lifted: { label: 'Lifted', width: 0.38, depth: 0.28, lean: 0.36, curl: 0.2, sway: 0.12, twist: 1.1, bend: 1.3, core: 2, layer: 0.036, patch: 1.1, lift: 1.8 },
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
const smax = (a, b, k) => -smin(-a, -b, k)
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

/* --- the form ------------------------------------------------------------------- */

export function unifiedForm(history, { matter = 1, construction = 'unified' } = {}) {
  const C = UNIFIED_CONSTRUCTIONS[construction] ?? UNIFIED_CONSTRUCTIONS.unified
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 3, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 401 + 0x36e)
  const H = UNIFIED.height * Math.pow(epochs.reduce((s, e) => s + e.amount, 0) / all.reduce((s, e) => s + e.amount, 0), 0.35)
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const toward = [Math.cos(D), 0, Math.sin(D)]
  const swaySign = random() < 0.5 ? -1 : 1
  const side = [-Math.sin(D) * swaySign, 0, Math.cos(D) * swaySign]
  const twistSign = random() < 0.5 ? -1 : 1

  // The body's spine and section.
  const M = UNIFIED.samples
  const spine = []
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1)
    const along = C.lean * H * (0.1 * t + 0.6 * t * t) - C.curl * H * smoothstep(0.7, 1, t) ** 2
    const off = C.sway * H * Math.sin(Math.PI * t)
    const y = 0.97 * H * t
    const foot = 0.9 + 0.1 * smoothstep(0, 0.12, t)
    spine.push({
      t,
      p: [toward[0] * along + side[0] * off, y, toward[2] * along + side[2] * off],
      // Broad low; up high a thick, curved wing, still broad, thinning toward its edge.
      a: C.width * H * (1 - 0.48 * t) * foot,
      b: C.depth * H * (1 - 0.8 * t) * foot,
      bend: C.bend * smoothstep(0.2, 0.95, t),
    })
  }
  let length = 0
  for (let i = 0; i < M; i++) {
    const s = spine[i]
    const prev = spine[Math.max(i - 1, 0)].p
    const next = spine[Math.min(i + 1, M - 1)].p
    s.T = norm([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]])
    let N1 = toward.map((v, c) => v - dot(toward, s.T) * s.T[c])
    N1 = turn(norm(N1), s.T, C.twist * twistSign * s.t * s.t)
    s.N1 = N1
    s.N2 = norm(cross(s.T, N1))
    if (i > 0) length += Math.hypot(s.p[0] - spine[i - 1].p[0], s.p[1] - spine[i - 1].p[1], s.p[2] - spine[i - 1].p[2])
  }

  // Its layers: every epoch after the body's own, over the body as it then was.
  const core = clamp(C.core, 1, count - 1)
  const later = epochs.slice(core)
  const mean = later.reduce((s, e) => s + e.amount, 0) / Math.max(later.length, 1)
  const n = later.length
  const layers = later.map((e, j) => {
    const youth = (j + 1) / n
    const size = clamp(Math.sqrt(e.amount / mean), 0.8, 1.25)
    const rel = wrap(e.dir - D)
    const sign = Math.abs(rel) > 0.15 ? Math.sign(rel) : random() < 0.5 ? -1 : 1
    // The newest one or two keep a freer edge: a rim lifting from the body along one side.
    const lifts = j >= n - Math.min(2, n) && j > 0
    return {
      k: core + j,
      epoch: e,
      youth,
      theta: rel * 0.85 + (random() - 0.5) * 0.5,
      s: clamp(lerp(0.12, 0.7, youth) + (random() - 0.5) * 0.14, 0.06, 0.82),
      A: C.patch * H * (0.13 + 0.06 * size) * lerp(1.35, 0.9, youth),
      B: C.patch * H * (0.1 + 0.05 * size) * lerp(1.3, 0.9, youth),
      beta: sign * lerp(0.35, 0.85, random()),
      T: C.layer * H * (0.8 + 0.35 * size) * lerp(1.15, 0.9, youth),
      fuse: lerp(0.05, 0.012, youth) * H,
      lift: lifts ? C.lift * H * lerp(0.025, 0.045, youth) : 0,
      liftSide: random() < 0.6 ? 1 : -1,
    }
  })
  return { H, C, D, spine, length, layers, core, epochs: count, history, simplex: makeSimplex3((history.seed | 0) * 7 + 11) }
}

/* --- the field ----------------------------------------------------------------- */

/** Where p is relative to the body: its signed distance, and its place on the body (t up the spine, angle round it). */
function bodyAt(form, x, y, z, out) {
  const S = form.spine
  let best = Infinity
  let bi = 0
  for (let i = 0; i < S.length; i++) {
    const p = S[i].p
    const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2
    if (d2 < best) {
      best = d2
      bi = i
    }
  }
  // Refine on the neighbouring segments.
  let i0 = bi
  let i1 = bi
  let f = 0
  let bd = Infinity
  for (const [a, b] of [
    [bi - 1, bi],
    [bi, bi + 1],
  ]) {
    if (a < 0 || b >= S.length) continue
    const A = S[a].p
    const B = S[b].p
    const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]
    const ll = dot(ab, ab) || 1e-9
    const ff = clamp(((x - A[0]) * ab[0] + (y - A[1]) * ab[1] + (z - A[2]) * ab[2]) / ll, 0, 1)
    const q = [A[0] + ab[0] * ff - x, A[1] + ab[1] * ff - y, A[2] + ab[2] * ff - z]
    const dd = dot(q, q)
    if (dd < bd) {
      bd = dd
      i0 = a
      i1 = b
      f = ff
    }
  }
  const s0 = S[i0]
  const s1 = S[i1]
  const P = [lerp(s0.p[0], s1.p[0], f), lerp(s0.p[1], s1.p[1], f), lerp(s0.p[2], s1.p[2], f)]
  const T = norm([lerp(s0.T[0], s1.T[0], f), lerp(s0.T[1], s1.T[1], f), lerp(s0.T[2], s1.T[2], f)])
  let N1 = [lerp(s0.N1[0], s1.N1[0], f), lerp(s0.N1[1], s1.N1[1], f), lerp(s0.N1[2], s1.N1[2], f)]
  N1 = norm(N1.map((v, c) => v - dot(N1, T) * T[c]))
  const N2 = cross(T, N1)
  const a = lerp(s0.a, s1.a, f)
  const b = lerp(s0.b, s1.b, f)
  const bend = lerp(s0.bend, s1.bend, f)
  const q = [x - P[0], y - P[1], z - P[2]]
  const u = dot(q, N1)
  // (Its section bent into a crescent: concave on one side, more so as it rises.)
  const v = dot(q, N2) - bend * ((u * u) / a) * 0.5
  const k0 = Math.hypot(u / a, v / b)
  const k1 = Math.hypot(u / (a * a), v / (b * b))
  let d = k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b)
  // Its upper end: a rounded edge, as a thick sheet's.
  const w = dot(q, T)
  if (i1 === S.length - 1 && f >= 0.999 && w > 0) d = d > 0 ? Math.hypot(d, w) : Math.max(d, w)
  else if (i0 === 0 && f <= 0.001 && w < 0) d = Math.max(d, -w)
  out.t = lerp(s0.t, s1.t, f)
  out.theta = Math.atan2(v / b, u / a)
  out.r = Math.sqrt((a * a + b * b) / 2)
  out.d0 = Math.max(d, -y - 0.002)
  return out.d0
}

/** A layer laid over the body as it was (dPrev): its signed distance, and where in it p is. */
function layerAt(form, L, dPrev, at, out) {
  const x = wrap(at.theta - L.theta) * Math.max(at.r, 0.05)
  const y = (at.t - L.s) * form.length
  const cb = Math.cos(L.beta)
  const sb = Math.sin(L.beta)
  const xr = x * cb - y * sb
  const yr = x * sb + y * cb
  // Its patch: a rounded, near-rectangular outline on the diagonal.
  const e = Math.pow(Math.pow(Math.abs(xr) / L.A, 3) + Math.pow(Math.abs(yr) / L.B, 3), 1 / 3)
  const mask = (e - 1) * Math.min(L.A, L.B) * 0.85
  // A freer edge: along one side the layer thickens into a rim and reaches a little past its patch, standing
  // out from the body. (Held by the body throughout: no thin gaps.)
  const edge = clamp((L.liftSide * yr) / L.B, -1, 1.4)
  const rim = L.lift > 0 ? L.lift * smoothstep(0.35, 1.1, edge) : 0
  const d = smax(dPrev - L.T - rim, mask - 0.8 * rim, 0.7 * L.T)
  if (out) {
    out.across = xr / L.A
    out.along = yr / L.B
    out.through = clamp(dPrev / (L.T + rim), -1, 2)
    out.e = e
  }
  return d
}

const scratchAt = {}
const scratchIn = {}

/** The Core's field: the body, then each layer laid over it in turn, fused as deeply as it is old. */
function fieldAt(form, x, y, z, out = null) {
  let d = bodyAt(form, x, y, z, scratchAt)
  if (d > 0.6) return Math.min(d, 0.6)
  let top = -1
  for (let j = 0; j < form.layers.length; j++) {
    const L = form.layers[j]
    const dl = layerAt(form, L, d, scratchAt, out ? scratchIn : null)
    if (out && dl < 0) {
      top = j
      out.across = scratchIn.across
      out.along = scratchIn.along
      out.through = scratchIn.through
      out.e = scratchIn.e
    }
    d = smin(d, dl, L.fuse)
  }
  if (out) {
    out.layer = top
    out.depth = -scratchAt.d0
    out.t = scratchAt.t
    out.theta = scratchAt.theta
  }
  return Math.max(Math.min(d, 0.6), -y - 0.002)
}

/* --- inside -------------------------------------------------------------------- */

/**
 * Per voxel (RGBA): age; amber (a concentration of matter: in the warm growth rings at depth within the body,
 * broken into domains; along the middles of the warmer layers); traces (where layers were laid on the body,
 * faintly, and between rings); inclusions; inside (a smooth ramp, two voxels each way).
 */
function bodyVolume(form, bounds, res) {
  const { simplex, history } = form
  const random = mulberry32((history.seed | 0) * 53 + 1)
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  const where = {}
  // The body's growth rings, outermost first: the consolidated epochs (most recent outermost), then older,
  // repeating their warmth as the body deepens.
  const ringW = 0.055 * form.H
  const bodyEpochs = form.history.epochs.slice(0, form.core)
  const ringWarm = (i) => {
    const e = bodyEpochs[bodyEpochs.length - 1 - (i % bodyEpochs.length)]
    const h = Math.sin(i * 12.9898 + (history.seed | 0) * 0.37) * 43758.5453
    return clamp(e.warm * 0.8 + 0.5 * (h - Math.floor(h)) - 0.15, 0, 1)
  }
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * (size[0] / nx)
        const total = fieldAt(form, x, y, z, where)
        if (total > vox * 2.2) continue
        let age
        let amber
        let trace = 0
        if (where.layer >= 0) {
          const L = form.layers[where.layer]
          age = L.epoch.t
          const middle = Math.exp(-(((where.through - 0.5) / 0.38) ** 2))
          const inPatch = clamp(1 - where.e * where.e, 0, 1)
          const domain = smoothstep(-0.3, 0.35, fbm3(simplex, where.across * 1.3 + L.k * 3.1, where.along * 1.1, L.k * 0.7, 2))
          amber = clamp((0.15 + 0.85 * L.epoch.warm) * middle * (0.4 + 0.6 * inPatch) * domain * 1.25, 0, 1)
          // (Where it was laid on the body, faintly, while it is held there.)
          trace = (1 - smoothstep(0, 0.18, Math.abs(where.through))) * 0.45 * (1 - L.youth * 0.5)
        } else {
          // Within the body: growth rings parallel to its surface.
          const depth = Math.max(where.depth, 0)
          const ring = Math.floor(depth / ringW)
          const fr = depth / ringW - ring
          age = clamp(0.3 * (1 - depth / (0.5 * form.H)), 0, 0.3)
          const warmRing = ringWarm(ring)
          const band = Math.exp(-(((fr - 0.5) / 0.3) ** 2))
          const domain = smoothstep(-0.25, 0.35, fbm3(simplex, where.theta * 1.1, where.t * 4.0, ring * 0.9, 2))
          // (Amber at depth, in some rings, broken; not a nugget at the centre.)
          const reach = smoothstep(0.02, 0.1, depth) * (1 - smoothstep(0.32 * form.H, 0.42 * form.H, depth))
          amber = clamp(warmRing * band * domain * reach * 1.3, 0, 1)
          trace = (1 - smoothstep(0, 0.07, Math.min(fr, 1 - fr))) * 0.18 * smoothstep(0.03, 0.08, depth)
        }
        data[o] = Math.round(255 * clamp(age, 0, 1))
        data[o + 1] = Math.round(255 * amber)
        data[o + 2] = Math.round(255 * clamp(trace, 0, 0.55))
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
      }
    }
  }
  // A few inclusions, in one or two places a little within the body.
  const sites = 1 + (random() < 0.5 ? 1 : 0)
  for (let c = 0; c < sites; c++) {
    let site = null
    for (let tries = 0; tries < 400 && !site; tries++) {
      const p = [lerp(x0, x1, random()), lerp(y0, y0 + 0.6 * size[1], random()), lerp(z0, z1, random())]
      const d = fieldAt(form, ...p)
      if (d < -0.08 && d > -0.25) site = p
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

export function buildUnified({ seed = 1, construction = 'unified', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = UNIFIED.cell, volume = UNIFIED.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = unifiedForm(history, { matter, construction })
  const ext = [Infinity, -0.04, Infinity, -Infinity, -Infinity, -Infinity]
  for (const s of form.spine) {
    const r = Math.max(s.a, s.b) + 0.45
    for (const c of [0, 2]) {
      ext[c] = Math.min(ext[c], s.p[c] - r)
      ext[c + 3] = Math.max(ext[c + 3], s.p[c] + r)
    }
    ext[4] = Math.max(ext[4], s.p[1] + 0.3)
  }
  const mesh = surfaceNets((x, y, z) => fieldAt(form, x, y, z), ext, cell, { project: 1 })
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
  const vol = bodyVolume(form, tight, volume)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  return {
    kind: 'unified',
    synthetic: true,
    history,
    form: {
      construction,
      height: tight[4],
      foot: 2 * form.spine[0].a,
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.core,
      strata: form.layers.length,
      lifted: form.layers.filter((l) => l.lift > 0).length,
    },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
