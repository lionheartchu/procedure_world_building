import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36C (docs/36-core-mature.md): the mature Core, swirled. The body is its strata: every epoch lays one
 * broad, thick, curved shell of glass that rises from the ground up the body, turning as it rises (so its
 * edges run on long diagonals), over the shells laid before it.
 *
 * The shells lie on nested, leaning guides (wide low, drawn in toward a tip that leans toward where matter came
 * from); each a little further out than those before. Older shells lie close and fuse deeply: together they are
 * the grounded body. Newer ones stand off, leaving space between, and each does something of its own: rises
 * tall, opens outward low and to the side, turns its upper edge out, or draws it in over what is there. A
 * shell's breadth and height follow how much matter its epoch brought, not how new it is.
 *
 * Inside (`volume`), one glass: each shell's age, and amber as a concentration of matter within the shells
 * (along their middles and through their thickness, more in older and warmer ones, in domains drawn out up
 * them); soft traces where shells fused; a few inclusions.
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const SWIRLED = { height: CORE.height, cell: 0.025, volume: 96 }

/**
 * inner, outer: the guides' base radius for the oldest and newest shells (shares of the height); lean; swirl:
 * how far a shell turns as it rises (radians); consolidate: the share of epochs fused into the body; thick:
 * a shell's thickness; breadth: how far round it reaches (radians, half); open: how far newer shells stand off;
 * free: how much they do their own thing.
 */
export const SWIRLED_CONSTRUCTIONS = {
  swirled: { label: 'Swirled', inner: 0.27, outer: 0.42, lean: 0.18, swirl: 3.0, consolidate: 0.45, thick: 0.05, breadth: 0.95, open: 1.1, free: 1.4 },
  opened: { label: 'Opened', inner: 0.25, outer: 0.48, lean: 0.24, swirl: 2.6, consolidate: 0.35, thick: 0.046, breadth: 0.85, open: 1.7, free: 2 },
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

/** A guide's profile up its height (u: 0 .. 1): wide low, fullest a little up, drawn in to its tip. */
const profile = (u) => (u >= 1 ? 0 : Math.pow(1 - Math.pow(Math.max(u, 0), 1.7), 0.5) * (0.82 + 0.5 * u - 0.45 * u * u))

/** The guides' axis at height y: leaning toward D, more as it rises. */
function axisAt(form, y) {
  const lean = form.C.lean * y * (0.5 + 0.9 * clamp(y / form.H, 0, 1.2))
  return [Math.cos(form.D) * lean, Math.sin(form.D) * lean]
}

/* --- the form ------------------------------------------------------------------- */

export function swirledForm(history, { matter = 1, construction = 'swirled' } = {}) {
  const C = SWIRLED_CONSTRUCTIONS[construction] ?? SWIRLED_CONSTRUCTIONS.swirled
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 4, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 613 + 0x36d)
  const H = SWIRLED.height * Math.pow(epochs.reduce((s, e) => s + e.amount, 0) / all.reduce((s, e) => s + e.amount, 0), 0.35)
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const form = { H, C, D }
  const consolidated = clamp(Math.round(count * C.consolidate), 2, count - 1)
  const mean = epochs.reduce((s, e) => s + e.amount, 0) / count
  // The younger shells' gestures, each its own, in an order the seed chooses.
  const pool = ['rise', 'open', 'turn', 'draw']
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const swirlSign = random() < 0.5 ? -1 : 1
  let young = 0
  let R = C.inner * H
  const shells = epochs.map((e, k) => {
    const old = k < consolidated
    const youth = old ? 0 : (k - consolidated + 1) / (count - consolidated)
    const size = clamp(Math.sqrt(e.amount / mean), 0.8, 1.25)
    const gesture = old ? null : pool[young++ % pool.length]
    const thick = C.thick * H * (old ? 1.15 : 1 - 0.15 * youth)
    // Its height: older shells reach most of the way up; younger ones by how much they brought and what they do.
    // (Never so high up its guide that it would cross over the top.)
    const top = old ? lerp(0.62, 0.84, random()) : clamp((gesture === 'rise' ? 0.86 : gesture === 'open' ? 0.6 : 0.8) * (0.9 + 0.1 * size) + (random() - 0.5) * 0.06, 0.5, 0.86)
    const bottom = old ? 0 : gesture === 'rise' ? 0.02 : gesture === 'open' ? 0 : lerp(0.04, 0.18, random())
    const shell = {
      k,
      epoch: e,
      old,
      youth,
      gesture,
      R,
      h: H * (old ? lerp(0.72, 0.9, k / Math.max(consolidated - 1, 1)) : gesture === 'rise' ? 1.16 : 1.04),
      top,
      bottom,
      // Older shells laid round the whole body in turn; younger ones round where their matter came from.
      phi: old ? D + k * 2.4 + (random() - 0.5) * 0.4 : e.dir + (random() - 0.5) * 0.9,
      // (The rising one turns least.)
      swirl: swirlSign * C.swirl * (0.8 + 0.4 * random()) * (old ? 0.8 : 1),
      half: C.breadth * size * (old ? 1.35 : 1) * (0.85 + 0.3 * random()),
      thick,
      flare: old ? 0 : C.free * H * (gesture === 'turn' ? 0.035 : gesture === 'open' ? 0.05 : gesture === 'rise' ? 0.03 : -0.03),
      gap: old ? 0 : C.open * H * (0.03 + 0.07 * youth),
      fuse: (old ? 0.05 : lerp(0.025, 0.01, youth)) * H,
    }
    R += old ? thick * 0.55 : thick * 0.8 + shell.gap
    return shell
  })
  // The newest shells' guide stays within the outer radius.
  const scale = Math.min(1, (C.outer * H) / R)
  if (scale < 1) for (const s of shells) s.R = lerp(C.inner * H, s.R, scale)
  // (So every shell's edges run on about the same diagonal, a shell further out turns less.)
  for (const s of shells) s.swirl *= Math.pow((C.inner * H) / s.R, 1.2)
  form.shells = shells
  form.consolidated = consolidated
  form.epochs = count
  return form
}

/**
 * A shell's signed distance (approximately), in its guide's own coordinates: up it (u), round it (turning as
 * it rises) and out from it. Its outline rounded; its edges rounded by half its thickness. `out` receives where
 * in it p is (up 0..1, across -1..1, through -1..1).
 */
function shellDistance(form, s, x, y, z, out = null) {
  const [ax, az] = axisAt(form, y)
  const rx = x - ax
  const rz = z - az
  const r = Math.hypot(rx, rz)
  const a = Math.atan2(rz, rx)
  const u = y / s.h
  const span = s.top - s.bottom
  const v = (u - s.bottom) / Math.max(span, 1e-3)
  const vc = clamp(v, 0, 1)
  const rho = s.R * profile(Math.min(u, 0.999)) * (1 + 0.12 * Math.cos(a - form.D))
  // Round it: from its centre, which turns as it rises; broadest a little below its middle.
  const centre = s.phi + s.swirl * vc
  const da = wrap(a - centre)
  const breadth = s.half * (0.35 + 0.65 * Math.sin(Math.PI * clamp(0.12 + 0.82 * vc, 0, 1)))
  const across = da / Math.max(breadth, 0.05)
  // Out from the guide, by its gesture: its upper part turning out (or in), opening outward low.
  const X = clamp(across, -1.3, 1.3)
  let lift = s.gap * smoothstep(0, 0.4, vc)
  if (s.gesture === 'open') lift += s.flare * smoothstep(0, 0.6, 1 - vc) * (0.4 + 0.6 * X * X)
  else lift += s.flare * smoothstep(0.45, 1, vc) ** 2 * (0.7 + 0.3 * X * X)
  const through = r - rho - lift + 0.5 * s.thick
  const radius = Math.max(rho, 0.15 * s.R)
  // Its outline in metres: up it, and round it.
  const qa = Math.abs(v - 0.5) * span * s.h - 0.5 * span * s.h
  const qc = Math.abs(da) * radius - breadth * radius
  const rp = 0.4 * Math.min(breadth * radius, 0.5 * span * s.h)
  const p2 = Math.hypot(Math.max(qa + rp, 0), Math.max(qc + rp, 0)) + Math.min(Math.max(qa + rp, qc + rp), 0) - rp
  const t = 0.5 * s.thick * (0.55 + 0.45 * Math.sin(Math.PI * clamp(0.1 + 0.85 * vc, 0, 1)))
  const re = 0.9 * t
  const qt = Math.abs(through) - t
  const d = Math.hypot(Math.max(p2 + re, 0), Math.max(qt + re, 0)) + Math.min(Math.max(p2 + re, qt + re), 0) - re
  if (out) {
    out.up = vc
    out.across = across
    out.through = through / t
  }
  return d
}

/** Consolidated matter inside the innermost shell. */
function coreDistance(form, x, y, z) {
  const s = form.shells[0]
  const [ax, az] = axisAt(form, y)
  const r = Math.hypot(x - ax, z - az)
  const top = s.h * s.top * 0.85
  const rho = s.R * profile(Math.min(y / s.h, 0.999)) * 0.85 * Math.sqrt(Math.max(0, 1 - (y / top) ** 2))
  return Math.max(r - rho, -y - 0.002)
}

function fieldAt(form, x, y, z, out = null) {
  let d = coreDistance(form, x, y, z)
  let owner = -1
  let first = d
  let second = Infinity
  for (let i = 0; i < form.shells.length; i++) {
    const s = form.shells[i]
    const ds = shellDistance(form, s, x, y, z)
    d = smin(d, ds, s.fuse)
    if (ds < first) {
      second = first
      first = ds
      owner = i
    } else if (ds < second) second = ds
  }
  if (out) {
    out.owner = owner
    out.gap = second - first
    out.second = second
    if (owner >= 0) shellDistance(form, form.shells[owner], x, y, z, out)
  }
  return Math.max(Math.min(d, 0.4), -y - 0.002)
}

/* --- inside -------------------------------------------------------------------- */

function bodyVolume(form, bounds, history, res) {
  const simplex = makeSimplex3((history.seed | 0) * 17 + 9)
  const random = mulberry32((history.seed | 0) * 31 + 7)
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
          amber = clamp(0.35 + 0.35 * fbm3(simplex, x * 1.2, y * 1.2, z * 1.2, 2), 0, 1)
        } else {
          const s = form.shells[where.owner]
          age = s.epoch.t
          const middle = Math.exp(-((where.across / 0.7) ** 2))
          const core = Math.sqrt(clamp(1 - where.through * where.through, 0, 1))
          const domain = smoothstep(-0.35, 0.35, fbm3(simplex, where.up * 1.4 + s.k * 3.7, where.across * 0.5, s.k * 1.3, 2))
          const richness = clamp(0.2 + 0.7 * s.epoch.warm, 0, 1) * (s.old ? 1 : 0.85 - 0.35 * s.youth)
          amber = clamp(richness * middle * core * (0.3 + 0.7 * domain) * 1.45, 0, 1)
          // (Only where two shells truly met and fused: the other is here too.)
          if (s.old && where.second < 0.01) trace = (1 - smoothstep(0, 0.025, Math.abs(where.gap))) * 0.5
        }
        data[o] = Math.round(255 * clamp(age, 0, 1))
        data[o + 1] = Math.round(255 * amber)
        data[o + 2] = Math.round(255 * trace)
        data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
      }
    }
  }
  // A few inclusions in one or two places in the older body.
  const sites = 1 + (random() < 0.5 ? 1 : 0)
  for (let c = 0; c < sites; c++) {
    let site = null
    for (let tries = 0; tries < 400 && !site; tries++) {
      const p = [lerp(x0, x1, random()), lerp(y0, y0 + 0.5 * size[1], random()), lerp(z0, z1, random())]
      if (fieldAt(form, ...p) < -0.05) site = p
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

export function buildSwirled({ seed = 1, construction = 'swirled', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = SWIRLED.cell, volume = SWIRLED.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = swirledForm(history, { matter, construction })
  const reach = Math.max(...form.shells.map((s) => s.R)) * 1.25 + 0.4
  const top = form.H + 0.2
  const [lx, lz] = axisAt(form, top)
  const ext = [Math.min(-reach, lx - reach), -0.04, Math.min(-reach, lz - reach), Math.max(reach, lx + reach), top, Math.max(reach, lz + reach)]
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
  const vol = bodyVolume(form, tight, history, volume)
  const t2 = typeof performance !== 'undefined' ? performance.now() : 0
  return {
    kind: 'swirled',
    synthetic: true,
    history,
    form: {
      construction,
      height: tight[4],
      foot: 2 * form.shells[0].R,
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.consolidated,
      strata: form.shells.length,
      gestures: form.shells.map((s) => s.gesture ?? 'body'),
    },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
