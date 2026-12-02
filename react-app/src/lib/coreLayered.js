import { fbm3, makeSimplex3, mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { CORE, syntheticHistory } from './core'

/**
 * Study 36E (docs/36-core-mature.md): the mature Core, layered. Its strata ARE its body, and every accumulation
 * may reshape it.
 *
 * The Core is kept as one solid: how far its surface lies from a leaning, gently curving axis, round it and up
 * it (a radius map). Its first epoch's matter is a low, broad heap. Every later epoch lays a coat over the body
 * as it then is, on the side its matter came from: within a broad band on its own diagonal, the body grows
 * outward by the coat's thickness, and is carried upward by its rise, so a large arrival pushes the silhouette
 * out and up on its side, and a small one adds a layer. Older coats meet the body softly, so their edges
 * become gentle folds; newer ones keep clearer edges. The newest one or two lift along their upper edge: a lip
 * standing off the body.
 *
 * The held constructions (36G) lay only the older epochs as coats; the newest few are thick shells lying on the
 * body (their inner face on its surface, each over those before it), turning as they rise, and rising on past
 * its shoulder into the crest, leaning in over it, free only along their upper edges.
 *
 * Inside (`volume`), one glass: each point's coat (and so its age), and amber as a concentration of matter
 * within the coats, through their middles and more in the warm ones, in domains drawn along the coat;
 * growth rings within the first heap; faint traces where coats were laid; a few inclusions.
 *
 * Its history is SYNTHETIC (lib/core.js syntheticHistory), labelled as such in everything built from it.
 */

export const LAYERED = { height: CORE.height, cell: 0.021, volume: 100, nTheta: 192, nY: 160 }

/**
 * heap, heapH: the first heap's radius and height (shares of the height); lean, curl, sway: the axis; coat: a
 * coat's thickness; band: a coat's breadth (up the body); round: how far round it reaches (radians, half);
 * rise: how far a coat carries the body up; soft: how softly older coats meet the body; lip: the newest coats'
 * lift.
 */
export const LAYERED_CONSTRUCTIONS = {
  // 36G: the older strata layered into the body; the newest few as thick shells lying on it, rising past its
  // shoulder into the crest, free only along their upper edges.
  held: { label: 'Held', heap: 0.3, heapH: 0.5, lean: 0.16, curl: 0.06, sway: 0.06, coat: 0.07, band: 0.22, round: 1.4, rise: 0.012, soft: 1, lip: 0, shells: true, consolidate: 0.55, shell: 0.055, crest: 0.42, flare: 1 },
  heldFree: { label: 'Held, freer', heap: 0.28, heapH: 0.46, lean: 0.22, curl: 0.1, sway: 0.08, coat: 0.07, band: 0.22, round: 1.3, rise: 0.012, soft: 1, lip: 0, shells: true, consolidate: 0.45, shell: 0.05, crest: 0.55, flare: 1.8 },
  layered: { label: 'Layered', heap: 0.27, heapH: 0.42, lean: 0.22, curl: 0.1, sway: 0.06, coat: 0.075, band: 0.2, round: 1.35, rise: 0.045, soft: 1, lip: 1 },
  risen: { label: 'Risen', heap: 0.25, heapH: 0.38, lean: 0.3, curl: 0.15, sway: 0.1, coat: 0.08, band: 0.2, round: 1.25, rise: 0.065, soft: 0.85, lip: 1.6 },
}

const TAU = Math.PI * 2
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

/* --- the radius map ------------------------------------------------------------ */

/** A map's radius at (angle, height), bilinear, wrapping round. */
function sample(form, map, a, y) {
  const { NT, NY, dy } = form
  const fi = ((((a / TAU) % 1) + 1) % 1) * NT
  const fj = y / dy
  if (fj < 0) return map[Math.floor(fi) % NT]
  if (fj >= NY - 1) return 0
  const i0 = Math.floor(fi) % NT
  const i1 = (i0 + 1) % NT
  const j0 = Math.floor(fj)
  const tx = fi - Math.floor(fi)
  const ty = fj - j0
  const r00 = map[j0 * NT + i0]
  const r10 = map[j0 * NT + i1]
  const r01 = map[(j0 + 1) * NT + i0]
  const r11 = map[(j0 + 1) * NT + i1]
  return lerp(lerp(r00, r10, tx), lerp(r01, r11, tx), ty)
}

/** The axis at height y: leaning toward where matter came from, a little to one side, curling back up high. */
function axisAt(form, y) {
  const { H, C, toward, side } = form
  const u = y / H
  const along = C.lean * H * (0.12 * u + 0.55 * u * u) - C.curl * H * smoothstep(0.7, 1.05, u) ** 2
  const off = C.sway * H * Math.sin(Math.PI * clamp(u, 0, 1))
  return [toward[0] * along + side[0] * off, toward[2] * along + side[2] * off]
}

/* --- the form ------------------------------------------------------------------- */

export function layeredForm(history, { matter = 1, construction = 'layered' } = {}) {
  const C = LAYERED_CONSTRUCTIONS[construction] ?? LAYERED_CONSTRUCTIONS.layered
  const all = history.epochs
  const count = clamp(Math.round(all.length * matter), 3, all.length)
  const epochs = all.slice(0, count)
  const random = mulberry32((history.seed | 0) * 709 + 0x36f)
  const H = LAYERED.height * Math.pow(epochs.reduce((s, e) => s + e.amount, 0) / all.reduce((s, e) => s + e.amount, 0), 0.35)
  let cx = 0
  let cz = 0
  for (const e of epochs) {
    cx += Math.cos(e.dir) * e.amount
    cz += Math.sin(e.dir) * e.amount
  }
  const D = Math.atan2(cz, cx)
  const swaySign = random() < 0.5 ? -1 : 1
  const NT = LAYERED.nTheta
  const NY = LAYERED.nY
  const Ymax = 1.3 * H
  const form = {
    H,
    C,
    D,
    NT,
    NY,
    dy: Ymax / (NY - 1),
    toward: [Math.cos(D), 0, Math.sin(D)],
    side: [-Math.sin(D) * swaySign, 0, Math.cos(D) * swaySign],
    history,
    simplex: makeSimplex3((history.seed | 0) * 7 + 23),
  }
  const mean = epochs.reduce((s, e) => s + e.amount, 0) / count
  const consolidated = clamp(Math.round(count * (C.consolidate ?? 0.5)), 1, count - 1)

  // The first epoch's matter: a broad heap whose section draws out as it rises, so its top is a rounded ridge
  // (not a point), the ridge turning a little as it rises; a little fuller on the side its matter came from.
  const e0 = epochs[0]
  const heapH = C.heapH * H * clamp(Math.sqrt(e0.amount / mean), 0.85, 1.2)
  const ridge = D + Math.PI / 2 + (random() - 0.5) * 0.8
  const ridgeTurn = (random() - 0.5) * 1.2
  let r = new Float32Array(NT * NY)
  for (let j = 0; j < NY; j++) {
    const y = j * form.dy
    for (let i = 0; i < NT; i++) {
      const a = (i / NT) * TAU
      const v = clamp(y / heapH, 0, 1.5)
      const c2 = Math.cos(2 * (a - ridge - ridgeTurn * v))
      const u = y / (heapH * (1 + 0.14 * c2))
      const prof = u >= 1 ? 0 : Math.pow(1 - Math.pow(u, 2.4), 0.5) * (1 - 0.1 * u)
      const draw = 1 + (0.08 + 0.2 * Math.pow(clamp(v, 0, 1), 1.4)) * c2
      r[j * NT + i] = C.heap * H * prof * draw * (1 + 0.1 * Math.cos(a - e0.dir))
    }
  }
  const maps = [r]
  const coats = []
  for (let k = 1; k < count; k++) {
    const e = epochs[k]
    const old = k < consolidated
    // (In the held constructions the newest strata are shells, laid after the body: see below.)
    if (C.shells && !old) break
    const youth = k / (count - 1)
    const size = clamp(Math.sqrt(e.amount / mean), 0.8, 1.25)
    // Where the body now reaches up to.
    let top = 0
    for (let j = NY - 1; j >= 0 && !top; j--) for (let i = 0; i < NT; i++) if (r[j * NT + i] > 0.02) top = j * form.dy
    const coat = {
      k,
      epoch: e,
      old,
      youth,
      a: e.dir + (random() - 0.5) * 0.5,
      // Its band climbs as the history goes on; its own diagonal; how far round and how broad.
      yc: clamp(lerp(0.3, 0.78, youth) * top + (random() - 0.5) * 0.15 * top, 0.15 * top, 0.92 * top),
      slope: (random() * 2 - 1) * 0.16 * H,
      round: C.round * lerp(0.75, 1.15, random()) * (old ? 1.15 : 1) * size,
      band: C.band * H * (0.8 + 0.3 * size) * (old ? 1.2 : 1),
      thick: C.coat * H * (0.75 + 0.4 * size) * (old ? 1.1 : 0.9),
      rise: C.rise * H * size * (0.4 + 0.9 * random()),
      soft: clamp((old ? (C.shells ? 0.5 : 0.95) : lerp(0.6, 0.25, youth)) * C.soft, 0.12, 0.97),
      lip: 0,
    }
    // A large arrival late in the history reaches the top: it carries the body up on its side.
    if (!old && !C.shells && size > 1.02 && random() < 0.7) {
      coat.yc = lerp(coat.yc, 0.85 * top, 0.6)
      coat.rise *= 2.2
    }
    // Where the body reaches up to, round its axis, before this coat.
    const topAt = new Float32Array(NT)
    for (let i = 0; i < NT; i++) {
      for (let j = NY - 1; j >= 0; j--) {
        if (r[j * NT + i] > 0.01) {
          topAt[i] = j * form.dy
          break
        }
      }
    }
    const next = r.slice()
    for (let i = 0; i < NT; i++) {
      const a = (i / NT) * TAU
      const da = wrap(a - coat.a)
      const mr = 1 - smoothstep(coat.round * (1 - coat.soft), coat.round, Math.abs(da))
      if (mr <= 0) continue
      // On its side the coat carries the body's upper part up (stretching it, not widening it)...
      const top = topAt[i]
      const lift = coat.rise * mr
      const ya = 0.2 * top
      for (let j = 0; j < NY; j++) {
        const y = j * form.dy
        const ys = y <= ya || top <= ya ? y : ya + ((y - ya) * (top - ya)) / (top + lift - ya)
        const base = sample(form, r, a, ys)
        // ...and grows it outward within its band, more low than high.
        const centre = coat.yc + coat.slope * da
        const mb = 1 - smoothstep(coat.band * (1 - coat.soft), coat.band, Math.abs(y - centre))
        const taper = 1 - 0.6 * clamp(y / (top + lift + 1e-3), 0, 1)
        const grown = base > 0.01 ? base + coat.thick * mb * taper * (0.55 + 0.45 * mr) : base
        const here = r[j * NT + i]
        next[j * NT + i] = here + mr * (Math.max(grown, here * (1 - mr)) - here)
      }
    }
    // (A little easing round and up, so nothing is stepped by the map's grid.)
    r = ease(form, next, 1)
    maps.push(r)
    coats.push(coat)
  }
  // The newest one or two lift along their upper edge.
  const young = coats.filter((c) => !c.old)
  // (Lips are left out of this pass: the body first.)
  void young
  form.maps = maps
  form.coats = coats
  form.final = r
  form.consolidated = consolidated
  form.epochs = count
  form.lips = []
  // How high the body reaches round its axis.
  form.top = new Float32Array(NT)
  for (let i = 0; i < NT; i++) {
    let t = 0
    for (let j = NY - 1; j >= 0; j--) {
      if (r[j * NT + i] > 0.004) {
        t = j * form.dy
        break
      }
    }
    form.top[i] = t
  }
  form.shells = []
  if (C.shells) shellsOf(form, epochs, consolidated, mean, random)
  // Where the warmest matter came from.
  let wx = 0
  let wz = 0
  for (const e of epochs) {
    wx += Math.cos(e.dir) * e.warm * e.amount
    wz += Math.sin(e.dir) * e.warm * e.amount
  }
  form.warmDir = Math.atan2(wz, wx)
  return form
}

/**
 * The held constructions' newest strata: thick shells lying on the body (their inner face on its surface, a
 * little into it), each over those laid before it, turning as they rise; past the body's shoulder they rise on
 * free, leaning in over it (or, the newest, opening out), and make its crest.
 */
function shellsOf(form, epochs, consolidated, mean, random) {
  const { C, H, NT, NY, final: r } = form
  // The body's shoulder round its axis: the highest point still broad.
  form.shoulderY = new Float32Array(NT)
  form.shoulderR = new Float32Array(NT)
  let top0 = 0
  for (let i = 0; i < NT; i++) {
    let rmax = 0
    for (let j = 0; j < NY; j++) rmax = Math.max(rmax, r[j * NT + i])
    let sj = 0
    for (let j = NY - 1; j >= 0; j--) {
      if (r[j * NT + i] >= 0.6 * rmax) {
        sj = j
        break
      }
    }
    form.shoulderY[i] = sj * form.dy
    form.shoulderR[i] = r[sj * NT + i]
    top0 = Math.max(top0, form.top[i])
  }
  // (Eased round the axis, so the shells above the shoulder run smoothly.)
  for (let pass = 0; pass < 6; pass++) {
    for (const arr of [form.shoulderY, form.shoulderR]) {
      const c = arr.slice()
      for (let i = 0; i < NT; i++) arr[i] = 0.25 * c[(i + NT - 1) % NT] + 0.5 * c[i] + 0.25 * c[(i + 1) % NT]
    }
  }
  const young = epochs.slice(consolidated)
  const swirlSign = random() < 0.5 ? -1 : 1
  // The one that brought most rises highest; the newest opens out.
  let most = 0
  young.forEach((e, q) => {
    if (e.amount > young[most].amount) most = q
  })
  young.forEach((e, q) => {
    const youth = (q + 1) / young.length
    const size = clamp(Math.sqrt(e.amount / mean), 0.8, 1.25)
    const crest = q === most
    const newest = q === young.length - 1
    const y1 = crest ? top0 + C.crest * H * (0.75 + 0.35 * size) * 0.85 : top0 * lerp(0.78, 1.08, random()) + (newest ? 0.1 * H : 0)
    form.shells.push({
      k: consolidated + q,
      epoch: e,
      youth,
      a: e.dir + (random() - 0.5) * 0.6,
      y0: lerp(0, 0.14, random()) * top0,
      y1,
      half: lerp(0.95, 1.35, random()) * size,
      swirl: swirlSign * lerp(0.8, 1.5, random()),
      thick: C.shell * H * (0.85 + 0.3 * size),
      lean: newest ? 0.18 * C.flare : -lerp(0.05, 0.2, random()),
      curl: newest ? 0 : lerp(0.25, 0.6, random()) / H,
      slant: (random() < 0.5 ? -1 : 1) * lerp(0.15, 0.35, random()),
      fuse: lerp(0.03, 0.012, youth) * H,
    })
  })
}

/** Where a held shell's outline is, in metres (negative within), at a point round the axis; and where in it. */
function shellPlan(form, s, a, y, rp, out = null) {
  const span = s.y1 - s.y0
  const v0 = (y - s.y0) / span
  const centre = s.a + s.swirl * clamp(v0, 0, 1)
  const da = wrap(a - centre)
  const breadth = s.half * (0.45 + 0.55 * Math.sin(Math.PI * clamp(0.08 + 0.84 * clamp(v0, 0, 1), 0, 1)))
  // (Its upper edge on a slant, one side running higher: a sweeping edge, not a level one.)
  const X = clamp(da / Math.max(breadth, 0.05), -1.2, 1.2)
  const v = v0 + s.slant * 0.5 * (X + 1) * smoothstep(0.4, 1, v0)
  const vc = clamp(v, 0, 1)
  const qa = (Math.abs(v - 0.5) - 0.5) * span
  const qc = (Math.abs(da) - breadth) * Math.max(rp, 0.15)
  const rr = 0.35 * Math.min(breadth * Math.max(rp, 0.15), 0.5 * span)
  if (out) {
    out.up = vc
    out.across = da / Math.max(breadth, 0.05)
  }
  return Math.hypot(Math.max(qa + rr, 0), Math.max(qc + rr, 0)) + Math.min(Math.max(qa + rr, qc + rr), 0) - rr
}

/** A held shell's signed distance: lying on the body (and on the shells before it), free past its shoulder. */
function shellDistance(form, s, a, y, rp, out = null) {
  const plan = shellPlan(form, s, a, y, rp, out)
  if (plan > 0.4) return plan
  const fi = ((((a / TAU) % 1) + 1) % 1) * form.NT
  const i0 = Math.floor(fi) % form.NT
  const i1 = (i0 + 1) % form.NT
  const tf = fi - Math.floor(fi)
  const sy = lerp(form.shoulderY[i0], form.shoulderY[i1], tf)
  const sr = lerp(form.shoulderR[i0], form.shoulderR[i1], tf)
  // Past the shoulder it rises on free, leaning, and curls in over the body (the newest opens out).
  const up = Math.max(y - sy, 0)
  let base = y < sy ? sample(form, form.final, a, y) : sr + up * s.lean - s.curl * up * up
  // (Curling in, never so far that it would fold onto its own axis.)
  base = Math.max(base, y < sy ? 0.06 : 0.45 * sr)
  for (const o of form.shells) {
    if (o === s) break
    base += o.thick * 0.8 * (1 - smoothstep(-0.12, 0.04, shellPlan(form, o, a, y, rp)))
  }
  const half = 0.5 * s.thick
  const through = rp - (base + half - 0.3 * s.thick)
  if (out) out.through = through / half
  const re = 0.9 * half
  const qt = Math.abs(through) - half
  return Math.hypot(Math.max(plan + re, 0), Math.max(qt + re, 0)) + Math.min(Math.max(plan + re, qt + re), 0) - re
}

/** Ease a map across neighbouring cells (round and up). */
function ease(form, map, passes) {
  const { NT, NY } = form
  let a = map
  for (let p = 0; p < passes; p++) {
    const b = new Float32Array(a.length)
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NT; i++) {
        const c = a[j * NT + i]
        const l = a[j * NT + ((i + NT - 1) % NT)]
        const rr = a[j * NT + ((i + 1) % NT)]
        const dn = a[Math.max(j - 1, 0) * NT + i]
        const up = a[Math.min(j + 1, NY - 1) * NT + i]
        b[j * NT + i] = c > 0 ? 0.4 * c + 0.15 * (l + rr + dn + up) : c
      }
    }
    a = b
  }
  return a
}

/* --- the field ----------------------------------------------------------------- */

const at = { a: 0, r: 0, y: 0 }

/** The body's signed distance (approximately): how far out from its surface, round its axis. */
function bodyDistance(form, x, y, z, map = form.final) {
  const [ax, az] = axisAt(form, y)
  const dx = x - ax
  const dz = z - az
  const rp = Math.hypot(dx, dz)
  const a = Math.atan2(dz, dx)
  at.a = a
  at.r = rp
  at.y = y
  const rb = sample(form, map, a, y)
  let d
  if (rb > 0.006) {
    const h = form.dy
    const dr = (sample(form, map, a, y + h) - sample(form, map, a, Math.max(y - h, 0))) / (2 * h)
    const da = (sample(form, map, a + 0.03, y) - sample(form, map, a - 0.03, y)) / 0.06 / Math.max(rp, 0.08)
    d = (rp - rb) / Math.sqrt(1 + dr * dr + da * da)
  } else {
    // Above it: toward its top round there.
    const fi = ((((a / TAU) % 1) + 1) % 1) * form.NT
    const top = form.top[Math.floor(fi) % form.NT]
    d = Math.hypot(rp, Math.max(y - top, 0)) - 0.004
  }
  return Math.max(d, -y - 0.002)
}

/** A lip: the coat's upper edge lifted off the body, standing out from it. */
function lipDistance(form, c, x, y, z) {
  const [ax, az] = axisAt(form, y)
  const dx = x - ax
  const dz = z - az
  const rp = Math.hypot(dx, dz)
  const a = Math.atan2(dz, dx)
  const da = wrap(a - c.a)
  const mr = 1 - Math.abs(da) / (c.round * 0.8)
  if (mr <= -0.2) return 0.5
  const edge = c.yc + c.slope * da + c.band * 0.75
  const e = (y - edge) / (c.band * 0.6)
  if (e < -1.2 || e > 1.5) return 0.5
  // Its underside: the body there, lifting with distance past the edge.
  const under = sample(form, form.final, a, Math.max(edge - c.band * 0.3, 0))
  const gap = c.lip * smoothstep(-0.2, 1, e)
  const mid = under + gap + 0.5 * c.thick * 0.8
  const across = Math.abs(rp - mid) - 0.4 * c.thick * (1 - 0.4 * clamp(e, 0, 1))
  const along = Math.max(-mr * c.round * 0.8 * Math.max(rp, 0.2), (e - 1) * c.band * 0.6, (-e - 0.2) * c.band * 0.6)
  return Math.hypot(Math.max(across, 0), Math.max(along, 0)) + Math.min(Math.max(across, along), 0)
}

const SH = {}

function fieldAt(form, x, y, z, out = null) {
  let d = bodyDistance(form, x, y, z)
  const { a, r: rp } = at
  for (const c of form.lips) d = smin(d, lipDistance(form, c, x, y, z), 0.025 * form.H)
  if (out) out.shell = -1
  for (let q = 0; q < form.shells.length; q++) {
    const s = form.shells[q]
    const ds = shellDistance(form, s, a, y, rp, out ? SH : null)
    if (out && ds < 0) {
      out.shell = q
      out.up = SH.up
      out.across = SH.across
      out.through = SH.through
    }
    d = smin(d, ds, s.fuse)
  }
  return Math.max(Math.min(d, 0.5), -y - 0.002)
}

/* --- inside -------------------------------------------------------------------- */

function bodyVolume(form, bounds, res) {
  const { simplex, history } = form
  const random = mulberry32((history.seed | 0) * 59 + 5)
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const longest = Math.max(...size)
  const dims = size.map((s) => Math.max(8, Math.round((s / longest) * res)))
  const vox = longest / res
  const [nx, ny, nz] = dims
  const data = new Uint8Array(nx * ny * nz * 4)
  const n = form.maps.length
  const ringW = 0.05 * form.H
  const held = {}
  for (let k = 0; k < nz; k++) {
    const z = z0 + (k + 0.5) * (size[2] / nz)
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + 0.5) * (size[1] / ny)
      let o = 4 * (nx * (j + ny * k))
      for (let i = 0; i < nx; i++, o += 4) {
        const x = x0 + (i + 0.5) * (size[0] / nx)
        const total = fieldAt(form, x, y, z, held)
        if (total > vox * 2.2) continue
        if (held.shell >= 0) {
          // In one of the held shells: amber through its middle, along it, more in the warmer; the newest clear.
          const sh = form.shells[held.shell]
          const middle = Math.exp(-((held.through / 0.5) ** 2))
          const inside = Math.exp(-(held.across * held.across) / 0.6)
          const domain = smoothstep(-0.1, 0.4, fbm3(simplex, held.up * 1.6 + sh.k * 3.1, held.across * 0.9, sh.k * 0.7, 2))
          const richness = clamp(0.2 + sh.epoch.warm, 0, 1) * (1 - 0.6 * sh.youth)
          data[o] = Math.round(255 * clamp(sh.epoch.t, 0, 1))
          data[o + 1] = Math.round(255 * clamp(richness * middle * inside * (0.7 + 0.3 * domain) * 1.3, 0, 1))
          data[o + 2] = 0
          data[o + 3] = Math.round(255 * smoothstep(vox * 2, -vox * 2, total))
          continue
        }
        bodyDistance(form, x, y, z)
        const { a, r: rp } = at
        // Which coat it is in: the first whose outer surface is beyond it.
        let c = n - 1
        let inner = 0
        let outer = 0
        for (let m = 0; m < n; m++) {
          outer = sample(form, form.maps[m], a, y)
          if (rp <= outer + 0.002) {
            c = m
            break
          }
          inner = outer
        }
        if (c > 0) inner = sample(form, form.maps[c - 1], a, y)
        let age
        let amber
        let trace = 0
        if (c === 0) {
          // The first heap: growth rings within it, amber in some, broken; its centre plain glass.
          const depth = Math.max(outer - rp, 0)
          const ring = Math.floor(depth / ringW)
          const fr = depth / ringW - ring
          const domain = smoothstep(-0.1, 0.4, fbm3(simplex, a * 0.9, y * 1.4, 0.7, 2))
          age = 0
          // (One honey stratum beneath a lavender skin, over a lavender heart: not rings, which read as stripes.)
          const stratum = smoothstep(0.05 * form.H, 0.09 * form.H, depth) * (1 - smoothstep(0.17 * form.H, 0.24 * form.H, depth))
          // (Gathered in a few broad places, more on the side warm matter came from: concentrations, not a glow.)
          const side = smoothstep(-0.3, 0.8, Math.cos(a - form.warmDir))
          amber = clamp((0.45 + 0.55 * form.history.epochs[0].warm) * stratum * (0.35 + 0.65 * smoothstep(0, 0.9, domain)) * side * 1.35, 0, 1)
          trace = (1 - smoothstep(0, 0.08, Math.min(fr, 1 - fr))) * 0.15 * smoothstep(0.03, 0.08, depth)
        } else {
          const coat = form.coats[c - 1]
          const span = Math.max(outer - inner, 1e-3)
          const through = clamp((rp - inner) / span, 0, 1)
          const da = wrap(a - coat.a) / coat.round
          const across = (y - coat.yc - coat.slope * wrap(a - coat.a)) / coat.band
          const middle = Math.exp(-(((through - 0.5) / 0.45) ** 2))
          const inBand = Math.exp(-(across * across) / 0.5) * (1 - da * da * 0.5)
          const domain = smoothstep(-0.1, 0.4, fbm3(simplex, da * 1.3 + coat.k * 3.1, across * 0.8, coat.k * 0.9, 2))
          // (Amber as matter gathered within: richer in older, warmer coats, and only a little way in from the
          // surface; the newest coats clear.)
          const richness = clamp(coat.epoch.warm * 1.3 - 0.05, 0, 1) * (coat.old ? 1 : 0.9 - 0.75 * coat.youth)
          const within = smoothstep(0.08, 0.18, Math.max(sample(form, form.final, a, y) - rp, 0))
          age = coat.epoch.t
          amber = clamp(richness * middle * clamp(inBand, 0, 1) * (0.7 + 0.3 * domain) * within * 1.3, 0, 1)
          // (Faintly, where it was laid on the body.)
          trace = (1 - smoothstep(0, 0.12, through)) * 0.35 * (span > 0.03 ? 1 : 0)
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

export function buildLayered({ seed = 1, construction = 'layered', matter = 1, bias = 0.6, focus = 0.6, warmth = 0.5, cell = LAYERED.cell, volume = LAYERED.volume } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const history = syntheticHistory(seed, { bias, focus, warmth })
  const form = layeredForm(history, { matter, construction })
  let maxR = 0
  for (let v = 0; v < form.final.length; v++) maxR = Math.max(maxR, form.final[v])
  let maxTop = 0
  for (let i = 0; i < form.NT; i++) maxTop = Math.max(maxTop, form.top[i])
  // (The held shells rise past the body: room for them.)
  for (const sh of form.shells) maxTop = Math.max(maxTop, sh.y1 + 0.6 * (sh.y1 - sh.y0) + 0.1)
  const reach = maxR + 0.35
  const [lx, lz] = axisAt(form, maxTop)
  const ext = [Math.min(-reach, lx - reach), -0.04, Math.min(-reach, lz - reach), Math.max(reach, lx + reach), maxTop + 0.25, Math.max(reach, lz + reach)]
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
    kind: 'layered',
    synthetic: true,
    history,
    form: {
      construction,
      height: tight[4],
      foot: 2 * maxR,
      lean: form.D,
      epochs: form.epochs,
      consolidated: form.consolidated,
      strata: form.coats.length,
      lips: form.lips.length,
    },
    mesh,
    volume: vol,
    bounds: tight,
    stats: { vertices: mesh.position.length / 3, triangles: mesh.index.length / 3, meshMs: Math.round(t1 - t0), volumeMs: Math.round(t2 - t1) },
  }
}
