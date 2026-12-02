import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36F (docs/36-core-mature.md): the mature Core, coated. Its strata are its body, and every epoch can
 * reshape it.
 *
 * The first epoch's matter is a low, broad heap. Every later epoch's matter does two things, on the side it came
 * from:
 *   - it SPREADS over the body as it then is (everything laid before), within a broad band on its own diagonal:
 *     a coat of even thickness with a clear, rounded edge
 *   - it RUNS ON past the coat's upper edge as a thick, curved sheet rising up and round the body
 * Each later coat spreads over what is beneath it, sheets included, and fills what lies between them, so
 * older sheets are taken into the body and push its silhouette out and up where they rose; the newest
 * one or two still stand free along their edges. One field throughout: older matter fused deeply, newer less.
 *
 * Inside (`volume`), one glass: each point's stratum (and so its age), amber as matter concentrated within the
 * strata (through their middles, more in the warmer and older), growth rings within the heap, faint traces
 * where strata were laid, a few inclusions.
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const COATED = { height: CORE.height, cell: 0.026, volume: 100 }

/**
 * heap, heapH: the first heap's radius and height (shares of the height); lean, curl: the axis; coat: a coat's
 * thickness; band: its breadth up the body; round: how far round (radians, half); sheet: a sheet's thickness;
 * rise: how far a sheet rises past its coat; flare: how much the newest sheets open outward.
 */
export const COATED_CONSTRUCTIONS = {
  coated: { label: 'Coated', heap: 0.27, heapH: 0.5, lean: 0.18, curl: 0.08, coat: 0.03, band: 0.17, round: 1.2, sheet: 0.05, rise: 0.34, flare: 1 },
  reaching: { label: 'Reaching', heap: 0.26, heapH: 0.46, lean: 0.24, curl: 0.12, coat: 0.03, band: 0.16, round: 1.1, sheet: 0.048, rise: 0.42, flare: 1.7 },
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

/** The axis at height y: leaning toward where matter came from, curling back a little up high. */
function axisAt(form, y) {
  const { H, C, D } = form
  const u = y / H
  const along = C.lean * H * (0.15 * u + 0.6 * u * u) - C.curl * H * smoothstep(0.7, 1.05, u) ** 2
  return [Math.cos(D) * along, Math.sin(D) * along]
}

/** Where p is round the axis: its height, distance and angle. */
function polar(form, x, y, z, out) {
  const [ax, az] = axisAt(form, y)
  const dx = x - ax
  const dz = z - az
  out.r = Math.hypot(dx, dz)
  out.a = Math.atan2(dz, dx)
  out.y = y
  return out
}

/* --- the pieces ---------------------------------------------------------------- */

/** The first heap: a broad, low half-ellipsoid on the ground, a little fuller on its side. */
function heapDistance(form, x, y, z) {
  const h = form.heap
  const [ax, az] = axisAt(form, y)
  const px = (x - ax - h.cx) / h.rx
  const pz = (z - az - h.cz) / h.rz
  const py = y / h.ry
  const k0 = Math.hypot(px, py, pz)
  const k1 = Math.hypot(px / h.rx, py / h.ry, pz / h.rz)
  const d = k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(h.rx, h.ry, h.rz)
  return Math.max(d, -y - 0.002)
}

/** A coat's reach on the body: its band round and up the body, in metres outside it (negative within). */
function coatMask(c, p) {
  const da = wrap(p.a - c.a)
  const across = Math.abs(p.y - (c.yc + c.slope * da)) - c.band
  const round = (Math.abs(da) - c.round) * Math.max(p.r, 0.2)
  // (A rounded outline.)
  const k = 0.35 * c.band
  return Math.hypot(Math.max(across + k, 0), Math.max(round + k, 0)) + Math.min(Math.max(across + k, round + k), 0) - k
}

/** A sheet: a thick, curved piece rising from a coat's upper edge, up and round the body; its edges rounded. */
function sheetDistance(form, s, p, out = null) {
  const v = (p.y - s.y0) / s.h
  const vc = clamp(v, 0, 1)
  const centre = s.a + s.swirl * vc
  const da = wrap(p.a - centre)
  const breadth = s.round * (1 - 0.45 * vc)
  // Its guide: from the body where it starts, drawing in as it rises, the newest opening outward.
  const R = s.r0 * (1 - s.draw * Math.pow(vc, 1.3)) + s.flare * vc * vc
  const through = p.r - R
  const half = 0.5 * s.thick * (1 - 0.35 * vc)
  const qa = (Math.abs(v - 0.5) - 0.5) * s.h
  const qc = (Math.abs(da) - breadth) * Math.max(p.r, 0.15)
  const rp = 0.35 * Math.min(breadth * s.r0, 0.5 * s.h)
  const plan = Math.hypot(Math.max(qa + rp, 0), Math.max(qc + rp, 0)) + Math.min(Math.max(qa + rp, qc + rp), 0) - rp
  const re = 0.9 * half
  const qt = Math.abs(through) - half
  if (out) {
    out.up = vc
    out.across = da / Math.max(breadth, 0.05)
    out.through = through / half
  }
  return Math.hypot(Math.max(plan + re, 0), Math.max(qt + re, 0)) + Math.min(Math.max(plan + re, qt + re), 0) - re
}

/* --- the field ----------------------------------------------------------------- */

const P = { r: 0, a: 0, y: 0 }
const S = {}

/**
 * The Core's field, up to (not including) epoch `upto`: the heap; then each epoch's coat spread over the body
 * as it was, and its sheet, fused in as deeply as it is old. `out` receives the outermost stratum p is in.
 */
function fieldAt(form, x, y, z, upto = form.strata.length, out = null) {
  polar(form, x, y, z, P)
  let d = heapDistance(form, x, y, z)
  if (out) {
    out.owner = -1
    out.part = 'heap'
    out.depth = -d
  }
  for (let k = 0; k < upto; k++) {
    const st = form.strata[k]
    // Its coat: the body as it was, grown by the coat's thickness within its band, with a clear rounded edge.
    const mask = coatMask(st.coat, P)
    const coat = mask > 0.5 ? 1 : smax(d - st.coat.thick, mask, 0.6 * st.coat.thick)
    const sheet = sheetDistance(form, st.sheet, P, out ? S : null)
    const piece = smin(coat, sheet, 0.5 * st.sheet.thick)
    if (out && piece < 0) {
      out.owner = k
      if (sheet < coat) {
        out.part = 'sheet'
        out.up = S.up
        out.across = S.across
        out.through = S.through
      } else {
        out.part = 'coat'
        out.through = clamp(d / st.coat.thick, -1, 1.2)
        const da = wrap(P.a - st.coat.a)
        out.across = (P.y - st.coat.yc - st.coat.slope * da) / st.coat.band
        out.up = da / st.coat.round
      }
    }
    d = smin(d, piece, st.fuse)
  }
  return Math.max(Math.min(d, 0.6), -y - 0.002)
}

/** How far out the body reaches, round its axis at angle a and height y (up to epoch `upto`). */
function radiusAt(form, a, y, upto) {
  const [ax, az] = axisAt(form, y)
  let lo = 0
  let hi = 3
  if (fieldAt(form, ax, y, az, upto) > 0) return 0
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    if (fieldAt(form, ax + Math.cos(a) * m, y, az + Math.sin(a) * m, upto) < 0) lo = m
    else hi = m
  }
  return lo
}

/** How high the body reaches, round its axis at angle a (up to epoch `upto`). */
function topAt(form, a, upto) {
  let top = 0
  for (let y = 0.02; y < 3.5; y += 0.04) if (radiusAt(form, a, y, upto) > 0.03) top = y
  return top
}

/* --- the form ------------------------------------------------------------------- */

export function coatedForm(history, { matter = 1, construction = 'coated' } = {}) {
  const C = COATED_CONSTRUCTIONS[construction] ?? COATED_CONSTRUCTIONS.coated
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 3, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 811 + 0x370)
  const H = COATED.height * Math.pow(epochs.reduce((s, e) => s + e.amount, 0) / all.reduce((s, e) => s + e.amount, 0), 0.35)
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const form = { H, C, D, history, simplex: makeSimplex3((history.seed | 0) * 7 + 29), strata: [] }
  const mean = epochs.reduce((s, e) => s + e.amount, 0) / count
  const e0 = epochs[0]
  const size0 = clamp(Math.sqrt(e0.amount / mean), 0.85, 1.2)
  const across = D + Math.PI / 2
  form.heap = {
    rx: C.heap * H * size0 * (1.05 + 0.1 * Math.abs(Math.cos(across))),
    rz: C.heap * H * size0 * (1.05 + 0.1 * Math.abs(Math.sin(across))),
    ry: C.heapH * H * size0,
    cx: Math.cos(e0.dir) * 0.05 * H,
    cz: Math.sin(e0.dir) * 0.05 * H,
  }
  const n = count - 1
  const swirlSign = random() < 0.5 ? -1 : 1
  for (let k = 1; k < count; k++) {
    const e = epochs[k]
    const j = k - 1
    const youth = (j + 1) / n
    const size = clamp(Math.sqrt(e.amount / mean), 0.8, 1.25)
    const a = e.dir + (random() - 0.5) * 0.5
    const top = topAt(form, a, j)
    const yc = clamp(lerp(0.3, 0.72, youth) * top + (random() - 0.5) * 0.1 * top, 0.15 * top, 0.85 * top)
    const coat = {
      a,
      yc,
      // (On its own diagonal: strata sweep, they do not stack.)
      slope: (random() < 0.5 ? -1 : 1) * lerp(0.18, 0.32, random()) * H,
      band: C.band * H * (0.85 + 0.25 * size),
      round: C.round * (0.8 + 0.35 * random()) * size,
      thick: C.coat * H * (0.8 + 0.4 * size),
    }
    // Its sheet rises from the coat's upper edge, on the body as it now is.
    const y0 = yc + 0.4 * coat.band
    const r0 = radiusAt(form, a, y0, j) + coat.thick * 0.6
    const newest = j >= n - 2
    const sheet = {
      a,
      y0,
      h: C.rise * H * (0.6 + 0.6 * size) * lerp(0.7, 1.15, youth),
      r0,
      draw: lerp(0.08, 0.22, random()),
      swirl: swirlSign * (0.35 + 0.5 * random()),
      round: coat.round * 0.75,
      thick: C.sheet * H * (0.85 + 0.3 * size),
      flare: newest ? C.flare * H * 0.05 : 0,
    }
    form.strata.push({ k, epoch: e, youth, coat, sheet, newest, fuse: lerp(0.06, 0.014, youth) * H })
  }
  form.epochs = count
  return form
}

/* --- inside -------------------------------------------------------------------- */

function bodyVolume(form, bounds, res) {
  const { simplex, history } = form
  const random = mulberry32((history.seed | 0) * 61 + 3)
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  const where = {}
  const ringW = 0.05 * form.H
  const n = form.strata.length
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * (size[0] / nx)
        const total = fieldAt(form, x, y, z, n, where)
        if (total > vox * 2.2) continue
        const within = smoothstep(0.03, 0.1, -total)
        let age = 0
        let amber = 0
        let trace = 0
        if (where.owner < 0) {
          // The heap: growth rings within it, amber in some of them, broken.
          const depth = Math.max(where.depth, 0)
          const ring = Math.floor(depth / ringW)
          const fr = depth / ringW - ring
          const hh = Math.sin(ring * 12.9898 + (history.seed | 0) * 0.37) * 43758.5453
          const warm = clamp(form.history.epochs[0].warm * 0.7 + 0.6 * (hh - Math.floor(hh)) - 0.2, 0, 1)
          const domain = smoothstep(-0.1, 0.4, fbm3(simplex, x * 1.1, y * 1.6, z * 1.1, 2))
          amber = clamp(warm * Math.exp(-(((fr - 0.5) / 0.32) ** 2)) * (0.45 + 0.55 * domain) * within * 1.2, 0, 1)
          trace = (1 - smoothstep(0, 0.08, Math.min(fr, 1 - fr))) * 0.12 * within
        } else {
          const st = form.strata[where.owner]
          age = st.epoch.t
          const t = where.part === 'sheet' ? (where.through + 1) / 2 : where.through
          const middle = Math.exp(-(((t - 0.5) / 0.36) ** 2))
          const inside = Math.exp(-(where.across * where.across) / 0.6)
          const domain = smoothstep(-0.1, 0.4, fbm3(simplex, where.up * 1.6 + st.k * 3.1, where.across * 0.9, st.k * 0.7, 2))
          const richness = clamp(st.epoch.warm * 1.2 - 0.1, 0, 1) * (1 - 0.6 * st.youth)
          amber = clamp(richness * middle * inside * (0.45 + 0.55 * domain) * within * 1.35, 0, 1)
          // (Faintly, where it was laid on what was there.)
          trace = where.part === 'coat' ? (1 - smoothstep(0, 0.14, Math.abs(where.through))) * 0.3 : 0
        }
        data[o] = Math.round(255 * clamp(age, 0, 1))
        data[o + 1] = Math.round(255 * amber)
        data[o + 2] = Math.round(255 * clamp(trace, 0, 0.5))
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
      }
    }
  }
  // A few inclusions, in one or two places a little within the body.
  const sites = 1 + (random() < 0.5 ? 1 : 0)
  for (let s = 0; s < sites; s++) {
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
      const pos = axis === 1 ? v % nx : axis === nx ? Math.floor(v / nx) % ny : Math.floor(v / (nx * ny))
      for (const c of [0, 1]) {
        let sum = 2 * tmp[4 * v + c]
        let w = 2
        if (pos > 0 && tmp[4 * (v - axis) + 3] > 0) {
          sum += tmp[4 * (v - axis) + c]
          w++
        }
        if (pos < len - 1 && tmp[4 * (v + axis) + 3] > 0) {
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

export function buildCoated({ seed = 1, construction = 'coated', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = COATED.cell, volume = COATED.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = coatedForm(history, { matter, construction })
  let reach = Math.max(form.heap.rx, form.heap.rz) + 0.4
  let top = form.heap.ry
  for (const st of form.strata) {
    reach = Math.max(reach, st.sheet.r0 + st.sheet.flare + st.coat.thick + 0.35)
    top = Math.max(top, st.sheet.y0 + st.sheet.h + 0.1)
  }
  const [lx, lz] = axisAt(form, top)
  const ext = [Math.min(-reach, lx - reach), -0.04, Math.min(-reach, lz - reach), Math.max(reach, lx + reach), top + 0.15, Math.max(reach, lz + reach)]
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
    kind: 'coated',
    synthetic: true,
    history,
    form: {
      construction,
      height: tight[4],
      foot: 2 * Math.max(form.heap.rx, form.heap.rz),
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.strata.filter((s) => !s.newest).length,
      strata: form.strata.length,
    },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}

