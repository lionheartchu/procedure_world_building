import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../lib/noise'

/**
 * B03b (docs/49; 2026-11-28): the tissue as living material anchored in the world, the carrier of B's matter. It is
 * the residents' own material extended into the ground along the simulation's own joins (lib/support.js: a colony's
 * joins between its residents' feet and its hub, `links`; the strands between colonies, `strands`), not a sleeve that
 * travels with a parcel.
 *
 *   - Where it is. Every join, used or not: a join that has carried nothing is latent, low and faint in the ground; one
 *     that has carried matter is established (its record: what it has carried, how often, how lately), risen and
 *     fuller. Its presence changes over minutes, never with a single parcel. A join no longer needed (a resident
 *     ended) fades into the ground.
 *   - How it rests. Slow, delayed undulation along its length, its free edges most and its anchored edges not at all,
 *     each part at its own phase; a slower change of how far it rises (its tension). Not a pulse, not a flag.
 *   - Matter through it. Where a real parcel is, by its place, its extent and how much it is, the tissue is fuller,
 *     risen, tauter (its motion calmed) and clearer; behind it, it settles over seconds. A trickle seeps (a gentler,
 *     longer change); a gift passes. The matter itself is b01i's, drawn by SupportSubstrateFlow without its sleeve.
 *   - Its light. A frosted sheet whose depth is its optical thickness: pale and clear seen face on where it is thin and
 *     stretched, a deeper hyacinth seen edge on, where it folds, or where layers overlap (Karin Mørch's glass). Soft,
 *     no emission; into the ground it takes the ground's colour and is gone below it.
 *
 * Three morphologies (`morph`), each its own geometry:
 *   - 'folded'     A: a broad, low band anchored on one edge, its rise and roll turning along its length, curling
 *                  over itself in places, lying flat and sinking in others; a second, narrower layer here and there.
 *   - 'laminated'  B: overlapping thin plates mostly embedded in the ground, their leading edges emerging, shingled
 *                  along the join, two layers at different depths.
 *   - 'outgrowth'  C: a low continuous band with, here and there, a small asymmetric membranous fin rising from it.
 */
export const TISSUE = {
  /** Joins whose presence the shader holds (four to a vec4), and parcels it follows at once (two vec4 each). */
  rows: 128,
  parcels: 12,
  /** How fast its fullness settles behind a gift and a trickle (s); behind a moving parcel, that at its speed (m). */
  settle: [2.6, 4.5],
  /** How fast its presence follows its record (s). */
  ease: 12,
  /** Its record: what it has carried for half its maturity; recent use for half its activity. */
  carried: 0.05,
  use: 0.02,
  /** Spacing along a join (m). */
  ds: 0.045,
  // (Its depth a richer, more saturated lilac, never darker than the ground: seen low, most of it is edge on, and a
  // deep hyacinth there read as stains in the ground.)
  // (Against lavender its legibility is chroma: a saturated lilac to violet body, a white rim, never darker than the
  // ground; on pale sediment its colour, on the darker ground its light.)
  colours: { pale: '#E4D9FF', deep: '#9A78EC', rim: '#FFFBFF', ground: '#9890CA', shadow: '#4A4290' },
  light: [-0.6, 0.42, -0.55],
  /** Per morphology: resting motion (amplitude m, speed, wave number along, tension), optical thickness. */
  // (Its free edges move a few centimetres over ten to fifteen seconds: seen in real time, not only in an overlay.)
  folded: { motion: [0.034, 0.5, 1.2, 0.09], thick: 0.38 },
  laminated: { motion: [0.014, 0.35, 0.9, 0.07], thick: 0.44 },
  outgrowth: { motion: [0.04, 0.55, 1.5, 0.08], thick: 0.38 },
}

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A smooth, seeded wobble along a join: a sum of a few sines at unrelated rates (about −1..1). */
export function wobble(rnd, scale = 1) {
  const f = [0.6 + rnd() * 0.5, 1.3 + rnd() * 0.9, 2.9 + rnd() * 1.6].map((v) => v / scale)
  const p = [rnd() * 6.283, rnd() * 6.283, rnd() * 6.283]
  return (u) => 0.55 * Math.sin(f[0] * u + p[0]) + 0.3 * Math.sin(f[1] * u + p[1]) + 0.15 * Math.sin(f[2] * u + p[2])
}

/** A join's line on the ground, smoothed and evenly spaced: points, ground heights, tangents and sides. */
export function lineOf(link, groundAt, ds) {
  const P = link.pts
  const n = P.length / 3
  if (n < 2) return null
  // (Catmull-Rom through its points, finely, then evenly spaced along it.)
  const dense = []
  const at = (k) => [P[3 * Math.max(0, Math.min(n - 1, k))], P[3 * Math.max(0, Math.min(n - 1, k)) + 2]]
  for (let k = 0; k < n - 1; k++) {
    const p0 = at(k - 1)
    const p1 = at(k)
    const p2 = at(k + 1)
    const p3 = at(k + 2)
    for (let s = 0; s < 8; s++) {
      const t = s / 8
      const t2 = t * t
      const t3 = t2 * t
      dense.push(
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      )
    }
  }
  dense.push(...at(n - 1))
  const m = dense.length / 2
  const acc = [0]
  for (let k = 1; k < m; k++) acc.push(acc[k - 1] + Math.hypot(dense[2 * k] - dense[2 * k - 2], dense[2 * k + 1] - dense[2 * k - 1]))
  const L = acc[m - 1]
  if (L < 0.12) return null
  const count = Math.max(3, Math.round(L / ds))
  const xs = new Float32Array(count + 1)
  const zs = new Float32Array(count + 1)
  const us = new Float32Array(count + 1)
  let j = 0
  for (let i = 0; i <= count; i++) {
    const u = (L * i) / count
    while (j < m - 2 && acc[j + 1] < u) j++
    const f = Math.min(1, Math.max(0, (u - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j])))
    xs[i] = dense[2 * j] + (dense[2 * j + 2] - dense[2 * j]) * f
    zs[i] = dense[2 * j + 1] + (dense[2 * j + 3] - dense[2 * j + 1]) * f
    us[i] = u
  }
  const gs = new Float32Array(count + 1)
  const tx = new Float32Array(count + 1)
  const tz = new Float32Array(count + 1)
  for (let i = 0; i <= count; i++) {
    gs[i] = groundAt(xs[i], zs[i])
    const a = Math.max(0, i - 2)
    const b = Math.min(count, i + 2)
    const dx = xs[b] - xs[a]
    const dz = zs[b] - zs[a]
    const l = Math.hypot(dx, dz) || 1
    tx[i] = dx / l
    tz[i] = dz / l
  }
  return { count, xs, zs, us, gs, tx, tz, L }
}

/** Accumulates one merged mesh: positions, its attributes, and indices; normals from each grid it is given. */
class Builder {
  constructor() {
    this.pos = []
    this.cen = []
    this.bul = []
    this.att = [] // link, u, len, flex, den, seed, ground, show
    this.idx = []
  }
  /** A grid of (rows+1)×(cols+1) vertices from `at(i, j)` → { p, c, b, flex, den, ground, show }. */
  grid(rows, cols, at, link, len, seed) {
    const base = this.pos.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const v = at(i, j)
        this.pos.push(v.p[0], v.p[1], v.p[2])
        this.cen.push(v.c[0], v.c[1], v.c[2])
        this.bul.push(v.b[0], v.b[1], v.b[2])
        this.att.push(link, v.u, len, v.flex, v.den, seed, v.ground, v.show ?? 1)
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = base + i * (cols + 1) + j
        const b = a + cols + 1
        this.idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    const n = this.pos.length / 3
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('aCenter', new THREE.Float32BufferAttribute(this.cen, 3))
    g.setAttribute('aBulge', new THREE.Float32BufferAttribute(this.bul, 3))
    const A = this.att
    const take = (k) => {
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) out[i] = A[8 * i + k]
      return out
    }
    g.setAttribute('aLink', new THREE.BufferAttribute(take(0), 1))
    g.setAttribute('aU', new THREE.BufferAttribute(take(1), 1))
    g.setAttribute('aLen', new THREE.BufferAttribute(take(2), 1))
    g.setAttribute('aFlex', new THREE.BufferAttribute(take(3), 1))
    g.setAttribute('aDen', new THREE.BufferAttribute(take(4), 1))
    g.setAttribute('aSeed', new THREE.BufferAttribute(take(5), 1))
    g.setAttribute('aGround', new THREE.BufferAttribute(take(6), 1))
    g.setAttribute('aShow', new THREE.BufferAttribute(take(7), 1))
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1))
    g.computeVertexNormals()
    return g
  }
}

export const hashOf = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * A: the residents' membrane laid down along the join: a broad, thin sheet draped over the ground, its edges in it,
 * swelling here into a low dome and lying flat and sinking there; folded across by an uneven, slanting compression (as a
 * sheet pushed along its length folds), creased along a line that wanders; one edge lifting free and curling in places.
 * Near a resident's foot it rises to meet it; at a hub it narrows and lies down. A second, smaller sheet overlaps it
 * here and there, so its depth is the overlap's.
 */
function buildFolded(B, row, link, line, ends, cord, groundAt) {
  const seed = hashOf(link.key ?? 'strand' + link.id)
  const rnd = mulberry32(seed)
  const nW = wobble(rnd, cord ? 1.6 : 1.1)
  const nE = wobble(rnd, cord ? 1.2 : 0.9)
  const nL = wobble(rnd, 1.4)
  const nF = wobble(rnd, 0.7)
  const nC = wobble(rnd, 1.7)
  const nD = wobble(rnd, 1.2)
  const { count, xs, zs, us, gs, tx, tz, L } = line
  const W0 = cord ? 0.28 : 0.7
  const cols = 18
  const sd = rnd()
  // Its folds' phase along it: uneven spacing (0.16–0.4 m), so they never repeat.
  const phase = new Float32Array(count + 1)
  for (let i = 1; i <= count; i++) {
    const du = us[i] - us[i - 1]
    phase[i] = phase[i - 1] + du / (0.5 + 0.22 * nF(us[i]))
  }
  const shapeAt = (i) => {
    const u = us[i]
    const e0 = smooth(0, 0.6, u)
    const e1 = smooth(0, 0.6, L - u)
    const foot = (ends[0] === 'foot' ? 1 - e0 : 0) + (ends[1] === 'foot' ? 1 - e1 : 0)
    const hub = (ends[0] === 'hub' ? 1 - e0 : 0) + (ends[1] === 'hub' ? 1 - e1 : 0)
    const swell = smooth(-0.45, 0.85, nE(u))
    const W = W0 * (0.7 + 0.42 * nW(u)) * (1 - 0.62 * hub) * (1 + 0.1 * foot)
    // How far its body rises (m): a low dome where it swells, nearly flat elsewhere; up to its resident's foot.
    const Hb = (cord ? 0.016 + 0.07 * swell : 0.026 + 0.24 * swell) * (1 - 0.7 * hub) + 0.07 * foot
    // One edge lifting free (side, how far): where nL is strong.
    const lift = (cord ? 0.1 : 0.4) * smooth(0.45, 0.92, Math.abs(nL(u))) * (1 - hub) * (1 - 0.8 * Math.min(1, foot))
    const side = nL(u) >= 0 ? 1 : -1
    const skew = 0.18 * nC(u)
    const crease = 0.25 + 0.5 * (0.5 + 0.5 * nC(u * 1.7 + 3))
    const folds = (cord ? 0.014 : 0.05) * (0.4 + 0.6 * swell)
    return { W, Hb, lift, side, skew, crease, folds, swell }
  }
  const sheet = (scale, raise, ox, showOf, lay) => (i, j) => {
    const u = us[i]
    const S = shapeAt(i)
    const sx = -tz[i]
    const sz = tx[i]
    const g = gs[i]
    const v = j / cols
    const W = S.W * scale
    // Across: centred a little to one side; a low bell, its edges in the ground.
    const xa = (v - 0.5 + S.skew * 0.3 + ox) * W
    const bell = Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.75)
    let y = (S.Hb * raise) * bell - 0.016 * (1 - bell)
    // The crease: a line along it where the sheet bends more sharply.
    y -= 0.35 * S.Hb * raise * Math.exp(-(((v - S.crease) / 0.07) ** 2))
    // Its folds across: slanting, uneven, deepest in its middle.
    const ph = phase[i] + 0.9 * (v - 0.5) * (0.6 + 0.4 * S.skew)
    y += S.folds * raise * Math.cos(6.2832 * ph) * Math.pow(bell, 0.6)
    // One edge lifting free and curling outward.
    const ev = S.side > 0 ? v : 1 - v
    const fl = smooth(0.62, 1, ev)
    const ly = S.lift * raise * fl * fl
    const lx = S.side * S.lift * raise * 0.45 * fl * fl * fl
    y += ly
    const px = xs[i] + sx * (xa + lx)
    const pz = zs[i] + sz * (xa + lx)
    // (On the ground where it is, across its width too: on a slope a sheet levelled at its middle sank on one side and
    // floated on the other.)
    const gv = groundAt(px, pz)
    return {
      p: [px, gv + y, pz],
      c: [xs[i], g, zs[i]],
      b: [sx * S.side * 0.03 * fl, 0.045 * bell + 0.04 * fl, sz * S.side * 0.03 * fl],
      u,
      flex: Math.min(1, 0.25 * bell + fl),
      den: lay + 0.3 * Math.exp(-(((v - S.crease) / 0.1) ** 2)) + 0.2 * smooth(0.9, 1, ev),
      ground: gv,
      show: showOf ? showOf(u) : 1,
    }
  }
  B.grid(count, cols, sheet(1, 1, 0, null, 0.22), row, L, sd)
  // The overlapping sheet: smaller, a little raised, offset, where it is.
  if (!cord) B.grid(count, cols, sheet(0.55, 1.25, 0.12, (u) => smooth(0.2, 0.6, nD(u)), 0.3), row, L, sd + 0.37)
}

/**
 * B: overlapping thin plates, mostly in the ground, shingled along the join: each a broad rounded sheet tilted so its
 * leading edge emerges a few centimetres (with a lip down into the ground, its thickness), the rest sunk; a second,
 * smaller layer at another depth and tilt. Along a cord, fewer, smaller and further apart.
 */
function buildLaminated(B, row, link, line, ends, cord, groundAt) {
  const seed = hashOf(link.key ?? 'strand' + link.id)
  const rnd = mulberry32(seed)
  const { count, xs, zs, us, tx, tz, L } = line
  const sample = (u) => {
    const i = Math.max(0, Math.min(count, Math.round((u / L) * count)))
    return i
  }
  const W0 = cord ? 0.24 : 0.52
  let u = 0.12 + rnd() * 0.1
  while (u < L - 0.08) {
    const step = cord ? 0.55 + rnd() * 0.6 : 0.3 + rnd() * 0.22
    const len = step * (cord ? 1.2 : 1.75)
    const e0 = smooth(0, 0.6, u)
    const e1 = smooth(0, 0.6, L - u)
    const hub = (ends[0] === 'hub' ? 1 - e0 : 0) + (ends[1] === 'hub' ? 1 - e1 : 0)
    const foot = (ends[0] === 'foot' ? 1 - e0 : 0) + (ends[1] === 'foot' ? 1 - e1 : 0)
    for (let layer = 0; layer < (cord ? 1 : 2); layer++) {
      const i = sample(u + layer * step * 0.45)
      const cx = xs[i]
      const cz = zs[i]
      const yaw = (rnd() - 0.5) * 0.3
      const ca = Math.cos(yaw)
      const sa = Math.sin(yaw)
      // Its axis: along the join, turned a little.
      const ax = tx[i] * ca - tz[i] * sa
      const az = tz[i] * ca + tx[i] * sa
      const sx = -az
      const sz = ax
      const off = (rnd() - 0.5) * 0.1 * W0
      const w = W0 * (0.75 + 0.5 * rnd()) * (layer ? 0.7 : 1) * (1 - 0.4 * hub) * (1 + 0.25 * foot)
      const l = len * (layer ? 0.65 : 1)
      // How far its leading edge emerges, and how deep its trailing edge lies (m); its roll across.
      const emerge = (cord ? 0.025 : 0.05) + (cord ? 0.04 : 0.11) * rnd() * (1 - 0.7 * hub) + 0.06 * foot
      const deep = 0.035 + 0.02 * rnd()
      const roll = (rnd() - 0.5) * 0.08
      const dir = rnd() < 0.82 ? 1 : -1
      const cup = 0.012 + 0.012 * rnd()
      const sd = rnd()
      const nl = 14
      const nw = 10
      const plate = (ia, jb) => {
        const a = (ia / nl - 0.5) * l
        // (A rounded outline, wider behind its leading edge: a lens, not a cut shard.)
        const round = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * a) / l, 2.4)), 0.42)
        const b = (jb / nw - 0.5) * w * round
        const t = dir > 0 ? ia / nl : 1 - ia / nl
        const px = cx + ax * a + sx * (b + off)
        const pz = cz + az * a + sz * (b + off)
        const g = groundAt(px, pz)
        const y = g - deep + (deep + emerge) * Math.pow(t, 1.6) + roll * b + cup * (1 - Math.pow((2 * b) / Math.max(w, 1e-3), 2)) - 0.004 * layer
        return { px, py: y, pz, g, t }
      }
      B.grid(nl, nw, (ia, jb) => {
        const q = plate(ia, jb)
        return { p: [q.px, q.py, q.pz], c: [q.px, q.g, q.pz], b: [0, 0.03 * q.t, 0], u: Math.max(0, Math.min(L, us[i] + (ia / nl - 0.5) * l)), flex: 0.5 * smooth(0.5, 1, q.t), den: 0.28 + 0.4 * smooth(0.75, 1, q.t), ground: q.g }
      }, row, L, sd)
      // Its lip: from its leading edge down into the ground, so the edge reads as a thickness.
      const lead = dir > 0 ? nl : 0
      B.grid(4, nw, (k, jb) => {
        const q = plate(lead, jb)
        const d = (k / 4) * 0.06
        return { p: [q.px + ax * 0.006 * dir * (k / 4), q.py - d, q.pz + az * 0.006 * dir * (k / 4)], c: [q.px, q.g, q.pz], b: [0, 0.03, 0], u: Math.max(0, Math.min(L, us[i] + (lead / nl - 0.5) * l)), flex: 0.4, den: 0.8, ground: q.g }
      }, row, L, sd)
    }
    u += step
  }
}

/**
 * C: a low continuous band (A lying down: rising a little, barely curling), and here and there a small asymmetric
 * membranous fin from it: a leaf of tissue rising from a short base, leaning to one side and curling, its free edge
 * ruffled. More along an established join than a latent one; few along a cord.
 */
function buildOutgrowth(B, row, link, line, ends, cord, groundAt) {
  const seed = hashOf(link.key ?? 'strand' + link.id)
  const rnd = mulberry32(seed)
  const nW = wobble(rnd, 1.2)
  const nE = wobble(rnd, 1.0)
  const nR = wobble(rnd, 1.8)
  const { count, xs, zs, us, gs, tx, tz, L } = line
  const W0 = cord ? 0.2 : 0.42
  const cols = 10
  const sd = rnd()
  B.grid(count, cols, (i, j) => {
    const u = us[i]
    const e = Math.min(smooth(0, 0.5, u), smooth(0, 0.5, L - u))
    const W = W0 * (0.75 + 0.35 * nW(u)) * (0.75 + 0.25 * e)
    const lean = nR(u) >= 0 ? 1 : -1
    const psi = 0.1 + 0.32 * smooth(-0.2, 0.8, nE(u)) * e
    const sx = -tz[i]
    const sz = tx[i]
    const g = gs[i]
    const v = j / cols
    const bx = xs[i] - sx * lean * W * 0.45
    const bz = zs[i] - sz * lean * W * 0.45
    const th = psi * (1 - 0.6 * v)
    const px = bx + sx * lean * Math.cos(th) * W * v
    const pz = bz + sz * lean * Math.cos(th) * W * v
    const gv = groundAt(px, pz)
    return {
      p: [px, gv - 0.016 + Math.sin(th) * W * v * (1 - 0.3 * v), pz],
      c: [xs[i], g, zs[i]],
      b: [0, 0.035 * Math.sin(Math.PI * v), 0],
      u,
      flex: Math.pow(v, 1.2) * 0.7,
      den: 0.2 + 0.25 * smooth(0.85, 1, v),
      ground: gv,
    }
  }, row, L, sd)
  // Its fins.
  let u = 0.45 + rnd() * 0.5
  while (u < L - 0.4) {
    const i = Math.max(0, Math.min(count, Math.round((u / L) * count)))
    if (rnd() < (cord ? 0.4 : 0.92)) {
      const lb = 0.14 + 0.2 * rnd()
      const h = (cord ? 0.06 : 0.09) + (cord ? 0.08 : 0.15) * rnd()
      const lean = rnd() < 0.5 ? -1 : 1
      const leanA = 0.35 + 0.75 * rnd()
      const off = (rnd() - 0.5) * 0.5 * W0
      const curl = 0.4 + 0.9 * rnd()
      const fsd = rnd()
      const nb = 8
      const nh = 9
      B.grid(nb, nh, (ib, jh) => {
        const w = ib / nb
        const t = jh / nh
        const k = Math.max(0, Math.min(count, i + Math.round(((w - 0.5) * lb) / (L / count))))
        const sx = -tz[k]
        const sz = tx[k]
        // A leaf: tall in its middle, low at its ends, a little forward-swept; rising, leaning, curling over.
        const hw = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * w)), 0.7) * (0.85 + 0.3 * (w - 0.5))
        const al = leanA * Math.pow(t, 1.4) + curl * Math.pow(t, 3)
        const rx = xs[k] + sx * off
        const rz = zs[k] + sz * off
        const gr = groundAt(rx, rz)
        const r = h * hw * t
        const ruffle = 0.012 * Math.sin(11 * w + 6 * fsd) * t * t
        const px = rx + sx * lean * (Math.sin(al) * r + ruffle) + tx[k] * 0.03 * t * hw
        const pz = rz + sz * lean * (Math.sin(al) * r + ruffle) + tz[k] * 0.03 * t * hw
        const py = gr - 0.01 + Math.cos(al) * r
        // (Its fins the tissue's own material, as deep as its folds: pale, they read as more residents.)
        return { p: [px, py, pz], c: [rx, gr, rz], b: [sx * lean * -0.02 * t, 0.025 * t, sz * lean * -0.02 * t], u: us[k], flex: Math.pow(t, 1.2), den: 0.45 + 0.3 * smooth(0.82, 1, t), ground: gr }
      }, row, L, fsd)
    }
    u += (cord ? 1.4 : 0.7) + rnd() * (cord ? 1.6 : 0.9)
  }
}

/**
 * Every morphology: the ground where the tissue lies, a little darker and deeper, softly, as wide as it is and wider
 * where it is established (its imprint in the substrate: what anchors it, and what it stands out against). Drawn still,
 * a negative density telling the shader so.
 */
function buildImprint(B, row, link, line, cord, groundAt) {
  const seed = hashOf((link.key ?? 'strand' + link.id) + 'imprint')
  const rnd = mulberry32(seed)
  const nW = wobble(rnd, 1.3)
  const { count, xs, zs, us, tx, tz, L } = line
  const W0 = cord ? 0.42 : 0.95
  const cols = 8
  B.grid(count, cols, (i, j) => {
    const u = us[i]
    const e = Math.min(smooth(0, 0.35, u), smooth(0, 0.35, L - u))
    const W = W0 * (0.7 + 0.35 * nW(u)) * (0.6 + 0.4 * e)
    const v = j / cols
    const x = (v - 0.5) * W
    const sx = -tz[i]
    const sz = tx[i]
    const px = xs[i] + sx * x
    const pz = zs[i] + sz * x
    const gv = groundAt(px, pz)
    return { p: [px, gv + 0.004, pz], c: [px, gv, pz], b: [0, 0, 0], u, flex: Math.exp(-(((v - 0.5) / 0.26) ** 2)), den: -1, ground: gv - 0.01 }
  }, row, L, 0)
}

const BUILD = { folded: buildFolded, laminated: buildLaminated, outgrowth: buildOutgrowth }

const VERTEX = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aBulge;
  attribute float aLink;
  attribute float aU;
  attribute float aLen;
  attribute float aFlex;
  attribute float aDen;
  attribute float aSeed;
  attribute float aGround;
  attribute float aShow;
  // Each join's presence (eased from its record), four to a vec4; and the parcels in the tissue now, two vec4 each:
  // (its join, its front along it (m), its body (m), strength), (a trickle (1) or a gift (0), the way it goes (+1
  // toward the join's end), how far behind it the tissue is still full (m), 0). (Uniforms, not a texture: a texture
  // re-sent every frame stalled the GPU by 6–7 ms.)
  uniform vec4 uPresence[32];
  uniform vec4 uParcels[24];
  uniform float uTime;
  uniform vec4 uMotion;
  varying vec3 vW;
  varying vec3 vN;
  varying float vDen;
  varying float vF;
  varying float vP;
  varying float vAbove;
  varying float vShow;
  varying float vFall;
  #include <fog_pars_vertex>
  float presenceOf(float row) {
    int r = int(row + 0.5);
    if (r >= 128) return 1.0;
    vec4 v = uPresence[r / 4];
    int c = r - (r / 4) * 4;
    return c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w;
  }
  void main() {
    float P = presenceOf(aLink);
    // Matter here: by each parcel's place, extent and how much it is; behind it, still full a while.
    float F = 0.0;
    float S = 0.0;
    for (int i = 0; i < 12; i++) {
      vec4 a = uParcels[2 * i];
      vec4 b = uParcels[2 * i + 1];
      if (a.w <= 0.0 || abs(a.x - aLink) > 0.5) continue;
      float db = (a.y - aU) * b.y;
      if (db < -0.25) continue;
      float body = a.z;
      float sig = b.x < 0.5 ? 0.25 + 0.45 * body : 0.6 + 0.5 * body;
      float d0 = db - 0.35 * body;
      float w = exp(-(d0 / sig) * (d0 / sig));
      if (d0 > 0.0) w = max(w, exp(-d0 / b.z));
      w *= a.w;
      if (b.x < 0.5) F = max(F, w);
      else S = max(S, w);
    }
    F = clamp(F, 0.0, 1.4);
    S = clamp(S, 0.0, 1.0);
    // A latent join lies lower and a little narrower, in the ground; an established one risen (its record).
    vec3 off = position - aCenter;
    float hs = mix(0.4, 1.0, P);
    float ws = mix(0.85, 1.0, P);
    vec3 p = aCenter + vec3(off.x * ws, off.y * hs - (1.0 - hs) * 0.012, off.z * ws);
    // At rest: a slow, delayed undulation along it, its free edges most; tauter where matter passes.
    float ph = aSeed * 6.2831;
    float w1 = sin(uTime * uMotion.y - aU * uMotion.z + ph);
    float w2 = sin(uTime * uMotion.y * 0.57 + aU * uMotion.z * 0.43 + ph * 1.9);
    float calm = 1.0 - 0.75 * clamp(F + 0.5 * S, 0.0, 1.0);
    float moves = aDen < 0.0 ? 0.0 : 1.0;
    p += normal * (0.62 * w1 + 0.38 * w2) * uMotion.x * aFlex * calm * moves;
    // Its tension: how far it rises, changing slowly, each part at its own phase.
    float above = max(p.y - aGround, 0.0);
    p.y += above * uMotion.w * sin(uTime * uMotion.y * 0.37 + aU * 0.35 + ph * 0.7);
    // Matter in it: fuller, risen.
    p += aBulge * (F + 0.45 * S) * hs;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vW = world.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vDen = aDen;
    vFall = aFlex;
    vF = F + 0.4 * S;
    vP = P;
    vAbove = p.y - aGround;
    vShow = aShow;
    vec4 mv = viewMatrix * world;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uPale;
  uniform vec3 uDeep;
  uniform vec3 uRim;
  uniform vec3 uGround;
  uniform vec3 uLightDir;
  uniform float uThick;
  varying vec3 vW;
  varying vec3 vN;
  varying float vDen;
  varying float vF;
  varying float vP;
  varying float vAbove;
  varying float vShow;
  varying float vFall;
  uniform vec3 uShadow;
  #include <fog_pars_fragment>
  vec3 fogged(vec3 c, float a) {
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      #else
        float fogF = smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      return mix(c, fogColor * a, fogF);
    #else
      return c;
    #endif
  }
  void main() {
    if (vDen < 0.0) {
      // Its imprint: the ground a little deeper where it lies.
      float ai = 0.17 * vFall * mix(0.4, 1.0, vP) * vShow;
      gl_FragColor = vec4(fogged(uShadow * ai, ai), ai);
      return;
    }
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN);
    float nv = abs(dot(N, V));
    // Its depth is its optical thickness: the eye's path through a thin sheet, longer edge on and where it is thicker.
    // (Steeper than the path itself, so a face seen square on is clear and its turning, folded edges have body.)
    float path = uThick * (0.45 + 1.6 * vDen) / pow(max(nv, 0.1), 1.45);
    float a = 1.0 - exp(-path);
    vec3 body = mix(uPale, uDeep, smoothstep(0.25, 0.95, a));
    // Frosted: soft light from both faces, no sharp highlight; luminous where it turns away (its folds and edges), as
    // the residents' membranes are.
    float lam = 0.7 + 0.36 * abs(dot(N, normalize(uLightDir)));
    vec3 col = body * lam;
    float turn = pow(1.0 - nv, 2.5);
    // A thin film's colour where it turns away, faint: lilac to rose to a pale cyan (the residents' own pearl).
    vec3 film = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + 1.4 * nv + 0.15 * vDen));
    col = mix(col, mix(uRim, film, 0.22), 0.5 * turn);
    // Its free edges and lips: a luminous line.
    float edge = smoothstep(0.62, 0.9, vDen);
    col = mix(col, uRim, 0.55 * edge);
    a = max(a, 0.5 * turn * a + 0.1 * turn + 0.35 * edge);
    // Matter passing: clearer and lighter.
    float f = clamp(vF, 0.0, 1.0);
    col = mix(col, uRim, 0.16 * f);
    a *= 1.0 - 0.28 * f;
    // Into the ground: its colour, and gone below.
    float emerge = smoothstep(-0.008, 0.012, vAbove);
    col = mix(uGround, col, 0.4 + 0.6 * emerge);
    a *= (0.2 + 0.8 * emerge) * mix(0.45, 1.0, vP) * vShow;
    a = clamp(a, 0.0, 0.88);
    vec3 c = col * a;
    gl_FragColor = vec4(fogged(c, a), a);
  }
`

/**
 * Each join's presence (eased toward its record's `target`) and the parcels in the tissue (in flight, the join each has
 * just left, and those just arrived), into the material's uniform arrays (`uPresence`, `uParcels`). Shared by
 * LivingTissue and TidalTissue. `N` holds `rows`, `presence`, `moving`, `arrived`.
 */
export function driveTissue(S, N, material, dt, target, settleScale = 1, maxEntries = 0) {
  const ease = 1 - Math.exp(-dt / TISSUE.ease)
  const rowOf = new Map()
  const Pu = material.uniforms.uPresence.value
  N.rows.forEach((r, k) => {
    rowOf.set(r.g, k)
    N.presence[k] += (target(r) - N.presence[k]) * ease
    if (k < TISSUE.rows) Pu[k >> 2].setComponent(k & 3, N.presence[k])
  })
  // Each parcel where it really is: its join, its front along it, its body and how much it is; the join it has just
  // left (its front past that join's end, so the tissue behind it settles on across the junction); and those just
  // arrived, settling at the foot they reached.
  const now = ((S.n ?? 0) + (S.frac ?? 0)) * 0.1
  const entries = []
  const add = (k, front, dir, q, strength) => {
    const gift = q.kind !== 'spent'
    const body = Math.min(1.5, Math.max(0.25, Math.sqrt(q.amount / 0.026)))
    entries.push([k, front, body, strength, gift ? 0 : 1, dir, (gift ? TISSUE.settle[0] : TISSUE.settle[1]) * settleScale * (S.S?.speed ?? 0.16)])
  }
  const strengthOf = (q) => (q.kind !== 'spent' ? Math.min(1.2, 0.5 + 0.7 * Math.sqrt(q.amount / 0.026)) : 0.6)
  const seen = new Set()
  for (const q of S.parcels ?? []) {
    if (q.state !== 'moving') continue
    seen.add(q.id)
    const seg = q.segs[q.seg]
    const k = rowOf.get(seg.part)
    if (k === undefined) continue
    const L = Math.max(seg.part.len, 1e-3)
    add(k, seg.forward ? q.s : L - q.s, seg.forward ? 1 : -1, q, strengthOf(q))
    N.moving.set(q.id, { q, k, front: seg.forward ? L : 0, dir: seg.forward ? 1 : -1 })
    if (q.seg > 0) {
      const pg = q.segs[q.seg - 1]
      const kp = rowOf.get(pg.part)
      if (kp !== undefined) add(kp, pg.forward ? pg.part.len + q.s : -q.s, pg.forward ? 1 : -1, q, strengthOf(q))
    }
  }
  for (const [id, m] of N.moving) {
    if (seen.has(id)) continue
    N.moving.delete(id)
    N.arrived.push({ ...m, at: now })
  }
  N.arrived = N.arrived.filter((a) => now - a.at < 5 * settleScale * (a.q.kind !== 'spent' ? TISSUE.settle[0] : TISSUE.settle[1]) && now >= a.at)
  for (const a of N.arrived) add(a.k, a.front, a.dir, a.q, strengthOf(a.q) * Math.exp(-(now - a.at) / (settleScale * (a.q.kind !== 'spent' ? TISSUE.settle[0] : TISSUE.settle[1]))))
  const Qu = material.uniforms.uParcels.value
  // (With a limit of its own (a whole network's tissue), the strongest are kept: in order, the settling of older
  // arrivals had taken the place of new ones.)
  if (maxEntries > 0) entries.sort((x, y) => y[3] - x[3])
  for (let i = 0; i < (maxEntries > 0 ? maxEntries : TISSUE.parcels); i++) {
    const e = entries[i]
    if (e) {
      Qu[2 * i].set(e[0], e[1], e[2], e[3])
      Qu[2 * i + 1].set(e[4], e[5], e[6], 0)
    } else Qu[2 * i].set(-1, 0, 0, 0)
  }
}

/** B03b: the living tissue along every join of the support's network, in morphology `morph`. */
export default function LivingTissue({ support, morph = 'folded', visible = true }) {
  const M = TISSUE[morph] ?? TISSUE.folded
  const material = useMemo(() => {
    const C = TISSUE.colours
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uPresence: { value: Array.from({ length: TISSUE.rows / 4 }, () => new THREE.Vector4(1, 1, 1, 1)) },
        uParcels: { value: Array.from({ length: TISSUE.parcels * 2 }, () => new THREE.Vector4()) },
        uTime: { value: 0 },
        uMotion: { value: new THREE.Vector4(...M.motion) },
        uThick: { value: M.thick },
        uPale: { value: new THREE.Color(C.pale) },
        uDeep: { value: new THREE.Color(C.deep) },
        uRim: { value: new THREE.Color(C.rim) },
        uGround: { value: new THREE.Color(C.ground) },
        uShadow: { value: new THREE.Color(C.shadow) },
        uLightDir: { value: new THREE.Vector3(...TISSUE.light).normalize() },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  }, [M])
  useEffect(() => () => material.dispose(), [material])
  // The network as last built: its joins (a row each), the merged mesh, their presences; the parcels last seen moving
  // and those just arrived (settling at the foot they reached).
  const net = useRef({ version: -1, keys: '', rows: [], mesh: null, presence: null, moving: new Map(), arrived: [] })
  const group = useRef(null)

  const rebuild = () => {
    const S = support
    const joins = [...(S.links?.values() ?? [])]
    const strands = S.strands ?? []
    const all = [...joins.map((g) => ({ g, cord: false })), ...strands.map((g) => ({ g, cord: true }))]
    const keys = all.map((x) => x.g.key ?? 's' + x.g.id).join('|')
    const N = net.current
    if (keys === N.keys && N.mesh) return
    const B = new Builder()
    const build = BUILD[morph] ?? buildFolded
    const rows = []
    all.forEach(({ g, cord }, row) => {
      rows.push({ g, cord })
      const line = lineOf(g, (x, z) => S.groundAt(x, z), TISSUE.ds)
      if (!line) return
      const ends = cord ? ['hub', 'hub'] : [g.a === 'h' ? 'hub' : 'foot', g.b === 'h' ? 'hub' : 'foot']
      const ground = (x, z) => S.groundAt(x, z)
      buildImprint(B, row, g, line, cord, ground)
      build(B, row, g, line, ends, cord, ground)
    })
    const geo = B.geometry()
    const old = N.mesh
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3.5
    if (old) {
      group.current?.remove(old)
      old.geometry.dispose()
    }
    group.current?.add(mesh)
    // (Presence carried over by key, so rebuilding never makes it jump.)
    const before = new Map(N.rows.map((r, k) => [r.g.key ?? 's' + r.g.id, N.presence?.[k] ?? null]))
    const presence = new Float32Array(Math.max(1, rows.length))
    rows.forEach((r, k) => {
      const was = before.get(r.g.key ?? 's' + r.g.id)
      presence[k] = was ?? target(r)
    })
    Object.assign(N, { keys, rows, mesh, presence })
  }

  // Its presence from its record: latent if it has carried nothing; established by what it has carried; risen a
  // little more while in recent use. A join no longer joined fades.
  const target = (r) => {
    const g = r.g
    if (g.live === false) return 0
    const M = 1 - Math.exp(-(g.carried ?? 0) / TISSUE.carried)
    const A = 1 - Math.exp(-(g.use ?? 0) / TISSUE.use)
    return r.cord ? 0.2 + 0.52 * M + 0.28 * A : 0.32 + 0.46 * M + 0.22 * A
  }

  useEffect(() => {
    rebuild()
    return () => {
      const N = net.current
      if (N.mesh) N.mesh.geometry.dispose()
      N.mesh = null
      N.keys = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [support, morph, material])

  useFrame((state, delta) => {
    const S = support
    const N = net.current
    if (!S || !N.mesh) return
    if ((S.netVersion ?? 0) !== N.version) {
      N.version = S.netVersion ?? 0
      rebuild()
    }
    const dt = Math.min(Math.max(delta, 0), 0.1)
    material.uniforms.uTime.value = state.clock.elapsedTime
    driveTissue(S, N, material, dt, target)
  })

  return <group ref={group} visible={visible} />
}
