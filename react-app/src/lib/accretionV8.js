/* (kit 8, docs/75: a copy of kit 7 (lib/accretionV7.js, ahab9's approved geometry, unchanged) with a hierarchy
 * across tiles, `P.hier`: see `coreContext` below. Without `P.hier` it grows exactly as kit 7.) */
import * as THREE from 'three'
import { fbm, makeSimplex2, mulberry32 } from './noise'
import { bloomSurfaces, buildBlooms } from './traceForms'

/**
 * Accreted Habitat, ahab7 (docs/72-accreted-habitat-free-membranes.md): a copy of lib/accretionV6.js (doc 71, kept
 * unchanged). Where a tile is in `trial` (or everywhere without it) and a membrane variant is set (`mv`), its bodies
 * are the residents' membranes grown freely (their own proportions, scale and facing; one to three crests), each
 * thin and delicate above a dense mineral root, thicker along its crests: 'veil' (singles and groups), 'layer'
 * (laminae of one body), 'whorl' (a loosening spiral round the most mature place). Placement from the record, growth,
 * recession and regrowth as before.
 *
 * (Doc 71:) Accreted Habitat, ahab6 (docs/71-accreted-habitat-membrane-bodies.md): a copy of lib/accretionV5.js (doc 70, kept
 * unchanged). An experiment: where a tile is in `trial` (or everywhere without it), its waves, scoops and long sails
 * take the residents' own membrane surface (lib/traceForms.js `buildBlooms`: crests, pleats, curl, twist, cup) at the
 * sail's place, size and facing, built as a thick mineral-glass shell (`bloomMesh`). Placement, growth, recession and
 * regrowth as ahab5: the shapes' extra draws come from their own stream, so the tile's draws are unchanged.
 *
 * (Doc 70:) Accreted Habitat, ahab5 (docs/70-accreted-habitat-final-polish.md): a copy of lib/accretionV4.js (doc 69, kept
 * unchanged). The same mechanism and grammar; its sails' proportions and curvature refined (asymmetric, tapering
 * crests curling over at their peak, a thicker root, more varied inclination and twist, far fewer broad scoops) and
 * the crust's relief localized.
 *
 * (Doc 69:) Accreted Habitat, ahab refined (docs/69-accreted-habitat-ahab-refined.md): a copy of lib/accretion.js (doc 66, kept
 * unchanged), with a modest change of arrangement and proportion (companions continuing along the deposit instead of
 * fanning from their host; fewer nested copies and sprouts; flatter scoops; a long low sail for lateral extension),
 * collars rising a little more into each sail, and a crust with a gentle swelling where most consolidated and no
 * outline at its edge. Everything else as doc 66.
 *
 * (Doc 66:) Accreted Habitat: the Habitat's material history made visible where it
 * actually accumulated. SPECULATIVE as a form; read only: it holds and moves no matter, and nothing in the simulation
 * reads it.
 *
 * The driver is the lifecycles' consolidation record (lib/lifecycle.js `lain`: per residue cell, matter × seconds lain,
 * capped by the present matter × `hold`, so it recedes when a resident takes the matter; kept from each colony's first
 * step, so it holds the pre-arrival history). From it:
 *   - maturity at a point: the matter-time near it on a log scale (`a`, `mref`: an authored calibration);
 *   - tiles of `tile` m, each developing from its own record through three states of one grammar:
 *       residual skin       mineral strata on the deposit: more layers, higher, paler and more crystalline as it
 *                           consolidates (live, everywhere)
 *       rising tissue       glass bodies rising from the most consolidated places, sized by their maturity
 *       collective          where a tile is most mature: larger bodies of a later generation, intermediate ones on
 *                           the shared ground, small ones grown from older bodies' surfaces, nested ones in their
 *                           hollows, a few long gestures, bridges to a neighbouring mature place, crystals at the base
 * A tile's bodies are grown (deterministically: the tile's seed and its record at that moment) the first time it
 * reaches a state, so places that mature later grow too; afterwards each body only rises and sinks back with the
 * live maturity at its root, and is cooler or warmer with it. Nothing is re-solved.
 */
export const ACCRETION = {
  tile: 1.5,
  // (The bodies' maturity: matter-time within `near` m; the skin's: the local density within `skinNear` m.)
  near: 0.5,
  skinNear: 0.25,
  // maturity = log(1 + M / a) / log(1 + mref / a), M the matter-time (matter × s).
  a: 10,
  mref: 300,
  skin: 0.24,
  rise: 0.35,
  collective: 0.7,
  late: 0.88,
  // (A body is grown a little before it shows, so it can rise from its root as maturity passes its threshold.)
  lead: 0.05,
  // How fast a body follows its target, per second (times the simulation's speed).
  follow: 0.3,
  clearLiving: 0.75,
  clearLivingH: 2.2,
  clearEnded: 0.55,
  clearJoin: 0.3,
  maxTop: 1.7,
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const rotY = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), v[1], v[0] * Math.sin(a) + v[2] * Math.cos(a)]
const rotAxis = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}
export const hash = (...n) => {
  let h = 2166136261
  for (const v of n) {
    h ^= v & 0xffff
    h = Math.imul(h, 16777619)
    h ^= v >>> 16
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/* --- The field ---------------------------------------------------------------------------------------------------- */

export class AccretionField {
  constructor(world, P = ACCRETION) {
    this.P = P
    this.size = world.size
    this.res = world.res
    this.cell = this.size / this.res
    const n = this.res * this.res
    this.C = new Float32Array(n)
    this.S = new Float64Array((this.res + 1) * (this.res + 1))
    this.mat = new Float32Array(n)
    this.sk = new Float32Array(n)
    this.tiles = Math.ceil(this.size / P.tile)
    this.tileMax = new Float32Array(this.tiles * this.tiles)
    this.tileSkin = new Float32Array(this.tiles * this.tiles)
    this.k = Math.log(1 + P.mref / P.a)
  }

  /** The live record, every lifecycle's, summed; both maturities per cell; each tile's most mature. */
  update(lives) {
    const { res, C, S, mat, sk, P } = this
    C.fill(0)
    for (const l of lives) if (l.lain) for (let c = 0; c < C.length; c++) C[c] += l.lain[c]
    const W = res + 1
    for (let j = 0; j < res; j++) {
      let row = 0
      for (let i = 0; i < res; i++) {
        row += C[j * res + i]
        S[(j + 1) * W + i + 1] = S[j * W + i + 1] + row
      }
    }
    const box = (i, j, r) => {
      const i0 = Math.max(0, i - r)
      const j0 = Math.max(0, j - r)
      const i1 = Math.min(res - 1, i + r)
      const j1 = Math.min(res - 1, j + r)
      return S[(j1 + 1) * W + i1 + 1] - S[j0 * W + i1 + 1] - S[(j1 + 1) * W + i0] + S[j0 * W + i0]
    }
    const r = Math.max(1, Math.round(P.near / this.cell))
    const r2 = Math.max(1, Math.round(P.skinNear / this.cell))
    // (The skin's: the local matter-time as a density over the bodies' area, half weighted, so one calibration
    // serves both.)
    const area = (2 * r + 1) ** 2 / (2 * r2 + 1) ** 2
    const A = this.A ?? (this.A = new Float32Array(res * res))
    const B = this.B ?? (this.B = new Float32Array(res * res))
    for (let j = 0; j < res; j++)
      for (let i = 0; i < res; i++) {
        A[j * res + i] = box(i, j, r)
        B[j * res + i] = box(i, j, r2) * area * 0.5
      }
    // A second, small box over each (box ∘ box: no square contours from a square window), averaged, so the
    // calibration holds.
    const blur = (X, q, out) => {
      for (let j = 0; j < res; j++) {
        let row = 0
        for (let i = 0; i < res; i++) {
          row += X[j * res + i]
          S[(j + 1) * W + i + 1] = S[j * W + i + 1] + row
        }
      }
      for (let j = 0; j < res; j++)
        for (let i = 0; i < res; i++) {
          const i0 = Math.max(0, i - q)
          const j0 = Math.max(0, j - q)
          const i1 = Math.min(res - 1, i + q)
          const j1 = Math.min(res - 1, j + q)
          const M = (S[(j1 + 1) * W + i1 + 1] - S[j0 * W + i1 + 1] - S[(j1 + 1) * W + i0] + S[j0 * W + i0]) / ((i1 - i0 + 1) * (j1 - j0 + 1))
          out[j * res + i] = M > 0 ? Math.log(1 + M / P.a) / this.k : 0
        }
    }
    blur(A, 2, mat)
    blur(B, 1, sk)
    this.tileMax.fill(0)
    this.tileSkin.fill(0)
    for (let j = 0; j < res; j++)
      for (let i = 0; i < res; i++) {
        const t = this.tileOf((i + 0.5) * this.cell - this.size / 2, (j + 0.5) * this.cell - this.size / 2)
        if (t < 0) continue
        if (mat[j * res + i] > this.tileMax[t]) this.tileMax[t] = mat[j * res + i]
        if (sk[j * res + i] > this.tileSkin[t]) this.tileSkin[t] = sk[j * res + i]
      }
  }

  tileOf(x, z) {
    const ti = Math.floor((x + this.size / 2) / this.P.tile)
    const tj = Math.floor((z + this.size / 2) / this.P.tile)
    if (ti < 0 || tj < 0 || ti >= this.tiles || tj >= this.tiles) return -1
    return tj * this.tiles + ti
  }

  tileBounds(t) {
    const ti = t % this.tiles
    const tj = Math.floor(t / this.tiles)
    const x0 = ti * this.P.tile - this.size / 2
    const z0 = tj * this.P.tile - this.size / 2
    return [x0, z0, x0 + this.P.tile, z0 + this.P.tile]
  }

  sample(A, x, z) {
    const { res } = this
    const fx = (x + this.size / 2) / this.cell - 0.5
    const fz = (z + this.size / 2) / this.cell - 0.5
    const i = Math.floor(fx)
    const j = Math.floor(fz)
    if (i < 0 || j < 0 || i >= res - 1 || j >= res - 1) return 0
    const u = fx - i
    const v = fz - j
    const a = A[j * res + i]
    const b = A[j * res + i + 1]
    const c = A[(j + 1) * res + i]
    const d = A[(j + 1) * res + i + 1]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
  }

  /** The bodies' maturity at a point. */
  at(x, z) {
    return this.sample(this.mat, x, z)
  }

  /** A place's maturity: the most within `r` m of a point (what a body and the members grown from it follow). */
  placeAt(x, z, r = 0.35) {
    let m = this.at(x, z)
    for (let k = 0; k < 6; k++) m = Math.max(m, this.at(x + r * Math.cos(k * 1.047), z + r * Math.sin(k * 1.047)))
    return m
  }

  /** The skin's maturity at a point. */
  skinAt(x, z) {
    return this.sample(this.sk, x, z)
  }

  /** The record's own matter-time (matter × s) within `near` m: for reports. */
  matterTime(x, z) {
    return this.P.a * (Math.exp(this.at(x, z) * this.k) - 1)
  }
}

/* --- Residual skin: mineral strata on the deposit -------------------------------------------------------------------- */

// [threshold above `skin`, thickness m]: each a stratum with its own lip.
const STRATA = [
  [0.0, 0.016],
  [0.09, 0.014],
  [0.19, 0.013],
  [0.3, 0.012],
  [0.42, 0.011],
  [0.56, 0.01],
]

/** A patch of skin over a tile: a grid following the ground; its relief follows the live maturity (`updateSkin`). */
export function buildSkin(field, t, ground, seed) {
  const [x0, z0, x1, z1] = field.tileBounds(t)
  const pad = 0.1
  const h = 0.045
  const nx = Math.ceil((x1 - x0 + 2 * pad) / h) + 1
  const nz = Math.ceil((z1 - z0 + 2 * pad) / h) + 1
  const n = nx * nz
  const pos = new Float32Array(n * 3)
  const nor = new Float32Array(n * 3)
  const aT = new Float32Array(n)
  const aM = new Float32Array(n)
  const aK = new Float32Array(n)
  const aN = new Float32Array(n * 4)
  const g = new Float32Array(n)
  const s1 = makeSimplex2(seed)
  const s2 = makeSimplex2(seed + 7)
  const s3 = makeSimplex2(seed + 13)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i
      const x = x0 - pad + i * h
      const z = z0 - pad + j * h
      g[k] = ground(x, z)
      pos[k * 3] = x
      pos[k * 3 + 1] = g[k] - 0.025
      pos[k * 3 + 2] = z
      nor[k * 3 + 1] = 1
      // (Irregular strata: the record's maturity warped at two scales, broken into patches, each stratum's edge its
      // own way.)
      aN[k * 4] = fbm(s1, x * 1.1 + 31.7, z * 1.1 - 12.3, 3)
      aN[k * 4 + 1] = fbm(s2, x * 4.3, z * 4.3, 2)
      aN[k * 4 + 2] = fbm(s3, x * 0.8 - 7.1, z * 0.8 + 3.3, 2)
      aN[k * 4 + 3] = fbm(s1, x * 2.6 - 3.9, z * 2.6 + 8.1, 2)
    }
  const index = []
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i
      index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1)
    }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1))
  geo.setAttribute('aM', new THREE.BufferAttribute(aM, 1))
  geo.setAttribute('aK', new THREE.BufferAttribute(aK, 1))
  geo.setAttribute('aN', new THREE.BufferAttribute(aN, 4))
  geo.setIndex(index)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, g[Math.floor(n / 2)], (z0 + z1) / 2), (x1 - x0) * 0.85)
  geo.userData = { nx, nz, h, g, x0: x0 - pad, z0: z0 - pad }
  return geo
}

/** The mineral collar a body rises from, at a point: its height at full growth (m). */
export function collarAt(c, x, z) {
  const dx = x - c.x
  const dz = z - c.z
  const along = dx * c.ax + dz * c.az
  const perp = dx * c.hx + dz * c.hz
  const ea = Math.max(0, Math.abs(along) - c.bw)
  const q = (ea * ea + perp * perp) / (c.sg * c.sg)
  return q < 9 ? c.H * Math.exp(-q) : 0
}

/**
 * The skin's relief from the live maturity: strata appear past the skin threshold, each a thin layer with a lip;
 * under each body (`collars`, each as grown as its body), a mound of the same strata it rises from.
 */
export function updateSkin(geo, field, P = ACCRETION, collars = []) {
  const { nx, nz, h, g } = geo.userData
  const pos = geo.attributes.position.array
  const aT = geo.attributes.aT.array
  const aM = geo.attributes.aM.array
  const aK = geo.attributes.aK.array
  const aN = geo.attributes.aN.array
  let any = 0
  for (let k = 0; k < nx * nz; k++) {
    const x = pos[k * 3]
    const z = pos[k * 3 + 2]
    // (Its own field, finer, filled toward the bodies' broader one, so it lies on the deposit without tracing its
    // rings.)
    const m = 0.55 * field.skinAt(x, z) + 0.45 * field.at(x, z)
    const n1 = aN[k * 4]
    const n2 = aN[k * 4 + 1]
    const patch = aN[k * 4 + 2]
    const wob = aN[k * 4 + 3]
    let mw = (m * (0.8 + 0.55 * n1) + 0.06 * n2) * mix(0.55, 1, smooth(-0.25, 0.2, patch))
    let mound = 0
    for (const c of collars) {
      const hm = collarAt(c, x, z) * c.g
      if (hm > mound) mound = hm
    }
    // (The collar lifts the crust a little and carries its tone; it does not force strata on its steep, narrow
    // flanks, where the mesh could only draw them as a staircase.)
    if (mound > 0.001) mw = Math.max(mw, P.skin + 0.02 + 0.2 * clamp(mound / 0.07, 0, 1))
    // A smooth crust, thicker as it consolidates; a lip at its edge; one more stratum where most consolidated.
    const e0 = P.skin + 0.03 * wob
    const a0 = smooth(e0 - 0.03, e0 + 0.12, mw)
    let th = 0
    let kk = 0
    if (a0 > 0) {
      // (A thinner even plate; its relief in lumps where most consolidated, not a raised sheet.)
      th = 0.008 * a0 + 0.022 * smooth(e0, e0 + 0.6, mw) ** 0.8 + 0.02 * smooth(e0 + 0.3, e0 + 0.75, mw) * smooth(-0.15, 0.55, n1)
      const e1 = e0 + STRATA[3][0] + 0.05 * wob
      const a1 = smooth(e1 - 0.03, e1 + 0.16, mw)
      th += 0.01 * a1
      kk = a0 + a1
    }
    th += mound
    aT[k] = th
    aM[k] = mw
    aK[k] = kk
    pos[k * 3 + 1] = g[k] - 0.025 + (th > 0.0004 ? th + 0.02 : 0)
    if (th > 0.0004) any++
  }
  const nor = geo.attributes.normal.array
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i
      const l = pos[(j * nx + Math.max(0, i - 1)) * 3 + 1]
      const r = pos[(j * nx + Math.min(nx - 1, i + 1)) * 3 + 1]
      const d = pos[(Math.max(0, j - 1) * nx + i) * 3 + 1]
      const u = pos[(Math.min(nz - 1, j + 1) * nx + i) * 3 + 1]
      const nxv = -(r - l) / (2 * h)
      const nzv = -(u - d) / (2 * h)
      const il = 1 / Math.hypot(nxv, 1, nzv)
      nor[k * 3] = nxv * il
      nor[k * 3 + 1] = il
      nor[k * 3 + 2] = nzv * il
    }
  geo.attributes.position.needsUpdate = true
  geo.attributes.normal.needsUpdate = true
  geo.attributes.aT.needsUpdate = true
  geo.attributes.aM.needsUpdate = true
  geo.attributes.aK.needsUpdate = true
  return any
}

/* --- Glass bodies ----------------------------------------------------------------------------------------------------- */

/**
 * A glass body: a curved sheet, thin through its middle, its edges and free end a rounded bead of glass (thicker,
 * denser in colour, catching the light), swept along a spine that rises from its root and curls over; broad by its
 * middle, its free end rounded; its section cupped; its edge, in some, gently ruffled. Built about its root (the
 * origin); a solid, open only at its base, which is below the ground. `B.spine(u)` (bridges) replaces the spine.
 * Returns arrays and probes (for clearance and collision).
 */
export function sheetMesh(B) {
  const L = B.L
  const NU = B.nu ?? (L > 0.9 ? 30 : L > 0.45 ? 22 : 14)
  const NS = L > 0.9 ? 10 : L > 0.45 ? 7 : 5
  const NR = L > 0.45 ? 5 : 3
  const up = [0, 1, 0]
  const h0 = norm([B.dir[0], 0, B.dir[2]])
  const heading = (u) => rotY(h0, (B.yaw ?? 0) * u)
  const tang = (u) => {
    const hd = heading(u)
    const th = B.th0 + B.curl * Math.pow(u, B.cp ?? 1.6)
    return norm(add(scale(hd, Math.cos(th)), scale(up, Math.sin(th))))
  }
  const spine = [[0, 0, 0]]
  if (B.spine) for (let k = 1; k <= NU; k++) spine.push(B.spine(k / NU))
  else for (let k = 1; k <= NU; k++) spine.push(add(spine[k - 1], scale(tang((k - 0.5) / NU), L / NU)))
  const ring = 2 * (NS + 1) + 2 * NR
  const nv = (NU + 1) * ring + 1
  const pos = new Float32Array(nv * 3)
  const aU = new Float32Array(nv)
  const aTh = new Float32Array(nv)
  const aRim = new Float32Array(nv)
  const probe = []
  let o = 0
  const put = (p, u, th, rim) => {
    pos[o * 3] = p[0]
    pos[o * 3 + 1] = p[1]
    pos[o * 3 + 2] = p[2]
    aU[o] = u
    aTh[o] = th
    aRim[o] = rim
    o++
  }
  let lastT = up
  let lastR = 0
  for (let k = 0; k <= NU; k++) {
    const u = k / NU
    const T = B.spine ? norm(sub(spine[Math.min(NU, k + 1)], spine[Math.max(0, k - 1)])) : tang(u)
    lastT = T
    const hd = B.spine ? norm([T[0], 0, T[2]]) : heading(u)
    let A = [-hd[2], 0, hd[0]]
    A = norm(sub(A, scale(T, dot(A, T))))
    A = norm(rotAxis(A, T, (B.twist ?? 0) * u + (B.roll ?? 0)))
    const N = cross(T, A)
    // Width: from its base (b0 of it), broad by `um`, then a rounded free end (the bead closes it).
    const r = B.rim * (B.spine ? 1 : mix(0.55, 1, smooth(0.15, 0.9, u)))
    lastR = r
    const shape = B.spine
      ? 1 - 0.25 * Math.sin(Math.PI * u)
      : u <= B.um
        ? mix(B.b0, 1, smooth(0, 1, u / B.um))
        : Math.sqrt(Math.max(0, 1 - ((u - B.um) / (1 - B.um)) ** 2))
    const w = r + (B.W - r) * shape
    const wp = Math.max(0, w - r)
    const c = (B.cup ?? 0) * mix(0.35, 1, smooth(0, 0.6, u))
    const f = (x) => c * w * (1 - (x / w) ** 2)
    const fp = (x) => (-2 * c * x) / w
    const rf = (B.ruffle ?? 0) * w * smooth(0.25, 0.6, u)
    const d = (x) => rf * Math.pow(Math.abs(x) / w, 2.5) * Math.sin((B.rk ?? 3) * Math.PI * 2 * u + (B.ph ?? 0) + (x > 0 ? 0 : 1.7))
    const tm = B.tm * mix(1.5, 0.8, u)
    const tmE = mix(2 * r, tm, smooth(0, 2 * r, wp))
    const t = (x) => tmE + (2 * r - tmE) * (wp > 1e-5 ? (Math.abs(x) / wp) ** 4 : 1)
    const P3 = (a, n) => add(add(spine[k], scale(A, a)), scale(N, n))
    const n2 = (x) => {
      const l = Math.hypot(fp(x), 1)
      return [-fp(x) / l, 1 / l]
    }
    const o2 = (x) => {
      const l = Math.hypot(1, fp(x))
      return [1 / l, fp(x) / l]
    }
    // (Top face, −w' → +w'.)
    for (let i = 0; i <= NS; i++) {
      const x = -wp + (2 * wp * i) / NS
      const nn = n2(x)
      const th = t(x)
      put(P3(x + (nn[0] * th) / 2, f(x) + d(x) + (nn[1] * th) / 2), u, th, (Math.abs(x) / Math.max(wp, 1e-5)) ** 4)
    }
    // (Its edge at +w': a half-round bead to the bottom face.)
    {
      const nn = n2(wp)
      const oo = o2(wp)
      const cy = f(wp) + d(wp)
      for (let j = 1; j <= NR; j++) {
        const al = (Math.PI * j) / (NR + 1)
        put(P3(wp + r * (Math.cos(al) * nn[0] + Math.sin(al) * oo[0]), cy + r * (Math.cos(al) * nn[1] + Math.sin(al) * oo[1])), u, 2 * r, 1)
      }
    }
    for (let i = NS; i >= 0; i--) {
      const x = -wp + (2 * wp * i) / NS
      const nn = n2(x)
      const th = t(x)
      put(P3(x - (nn[0] * th) / 2, f(x) + d(x) - (nn[1] * th) / 2), u, th, (Math.abs(x) / Math.max(wp, 1e-5)) ** 4)
    }
    {
      const nn = n2(-wp)
      const oo = o2(-wp)
      const cy = f(-wp) + d(-wp)
      for (let j = 1; j <= NR; j++) {
        const al = (Math.PI * j) / (NR + 1)
        put(P3(-wp + r * (-Math.cos(al) * nn[0] - Math.sin(al) * oo[0]), cy + r * (-Math.cos(al) * nn[1] - Math.sin(al) * oo[1])), u, 2 * r, 1)
      }
    }
    if (k % 3 === 0 || k === NU) {
      const cr = Math.max(0.05, w * 0.45)
      probe.push([...P3(0, f(0)), cr])
      if (wp > 0.12) {
        probe.push([...P3(wp * 0.75, f(wp * 0.75)), Math.max(0.05, w * 0.3)])
        probe.push([...P3(-wp * 0.75, f(-wp * 0.75)), Math.max(0.05, w * 0.3)])
      }
    }
  }
  // (The free end's bead closed; bridges are open at both ends, in the ground.)
  const tip = add(spine[NU], scale(lastT, lastR * 0.85))
  put(tip, 1, 2 * lastR, 1)
  const index = []
  for (let k = 0; k < NU; k++)
    for (let j = 0; j < ring; j++) {
      const a = k * ring + j
      const b = k * ring + ((j + 1) % ring)
      const c2 = (k + 1) * ring + j
      const d2 = (k + 1) * ring + ((j + 1) % ring)
      index.push(a, c2, b, b, c2, d2)
    }
  if (!B.spine) for (let j = 0; j < ring; j++) index.push(NU * ring + j, NU * ring + ((j + 1) % ring), nv - 1)
  let top = -Infinity
  for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i])
  return { pos, index, aU, aTh, aRim, probe, top, spine }
}

/**
 * A glass sail: a sheet rising from a base line on the ground (curved, following the ground) to a crest that curls
 * over into a rounded bead of glass, the crest highest at `vp` along the base and returning to the ground at both
 * ends, so it emerges from its deposit and goes back into it. Thin through its middle; thicker at its base and in the
 * bead along its crest (denser, catching the light). Built about its root (the base's middle, the origin); open only
 * underground. Its rib (the section from the ground to the crest) leans `th0` from the horizontal and curls by `curl`
 * (radians), most where it is highest. B.gy(x, z): the ground's height, local.
 */
export function sailMesh(B) {
  const NV = Math.round(clamp(B.Lb / 0.045, 8, 44))
  const NS = Math.round(clamp(B.H / 0.045, 7, 26))
  const NR = B.H > 0.4 ? 6 : 4
  const h0 = norm([B.dir[0], 0, B.dir[2]])
  const a0 = [-h0[2], 0, h0[0]]
  const M = 2 * (NS + 1) + NR
  const nv = (NV + 1) * M
  const pos = new Float32Array(nv * 3)
  const aU = new Float32Array(nv)
  const aTh = new Float32Array(nv)
  const aRim = new Float32Array(nv)
  const probe = []
  let o = 0
  const put = (p, u, th, rim) => {
    pos[o * 3] = p[0]
    pos[o * 3 + 1] = p[1]
    pos[o * 3 + 2] = p[2]
    aU[o] = u
    aTh[o] = th
    aRim[o] = rim
    o++
  }
  let top = -Infinity
  for (let k = 0; k <= NV; k++) {
    const v = k / NV
    const x = (v - 0.5) * B.Lb
    // The base: a gentle bend (bend > 0: its ends turn toward its face); its facing at v the curve's normal.
    const bx = a0[0] * x - h0[0] * (B.bend * x * x) / 2
    const bz = a0[2] * x - h0[2] * (B.bend * x * x) / 2
    const by = B.gy ? B.gy(bx, bz) : 0
    const hv = norm(add(h0, scale(a0, B.bend * x)))
    // Height along the base: from the ground to the crest's highest at vp and down again.
    const rho = v < B.vp ? Math.sin((Math.PI / 2) * (v / B.vp)) ** B.ea : Math.sin((Math.PI / 2) * ((1 - v) / (1 - B.vp))) ** B.eb
    const ell = Math.max(1e-4, B.H * rho * 1.1)
    // (Curling over most at its peak, not along its whole edge: a crest, not a rolled cover.)
    const curl = B.curl * rho ** (B.cq ?? 1.4)
    const th0 = B.th0 + (B.lean ?? 0) * (v - 0.5)
    const rim = B.rim * mix(0.25, 1, rho ** 1.5)
    // The rib: points (x along the facing, y up), each with its normal.
    const rib = [[0, 0]]
    const ang = []
    for (let i = 0; i <= NS; i++) ang.push(th0 + curl * Math.pow(i / NS, B.cp))
    for (let i = 1; i <= NS; i++) {
      const a = (ang[i - 1] + ang[i]) / 2
      rib.push([rib[i - 1][0] + (Math.cos(a) * ell) / NS, rib[i - 1][1] + (Math.sin(a) * ell) / NS])
    }
    const rf = (B.ruffle ?? 0) * B.H * Math.sin((B.rk ?? 3) * Math.PI * v + (B.ph ?? 0))
    const P3 = (px, py, s) => {
      const d = rf * s * s
      return [bx + hv[0] * (px + d), by + py, bz + hv[2] * (px + d)]
    }
    const tk = (i) => {
      const s = i / NS
      return B.tm * mix(B.tb ?? 1.7, 0.7, smooth(0, 0.65, s)) * mix(0.6, 1, rho) + (2 * rim - B.tm) * smooth(0.72, 1, s)
    }
    const nrm = (i) => [-Math.sin(ang[i]), Math.cos(ang[i])]
    // (Its back face, base → crest; the bead round the crest; its front face, crest → base.)
    for (let i = 0; i <= NS; i++) {
      const n = nrm(i)
      const t = tk(i)
      put(P3(rib[i][0] - (n[0] * t) / 2, rib[i][1] - (n[1] * t) / 2, i / NS), i / NS, t, smooth(0.7, 1, i / NS))
    }
    {
      const c = rib[NS]
      const n = nrm(NS)
      const T = [Math.cos(ang[NS]), Math.sin(ang[NS])]
      for (let j = 1; j <= NR; j++) {
        const al = (Math.PI * j) / (NR + 1)
        const px = c[0] + rim * (-Math.cos(al) * n[0] + Math.sin(al) * T[0])
        const py = c[1] + rim * (-Math.cos(al) * n[1] + Math.sin(al) * T[1])
        put(P3(px, py, 1), 1, 2 * rim, 1)
      }
    }
    for (let i = NS; i >= 0; i--) {
      const n = nrm(i)
      const t = tk(i)
      put(P3(rib[i][0] + (n[0] * t) / 2, rib[i][1] + (n[1] * t) / 2, i / NS), i / NS, t, smooth(0.7, 1, i / NS))
    }
    for (let i = 0; i <= NS; i++) top = Math.max(top, by + rib[i][1])
    if (k % 3 === 0 || k === NV) {
      const r = Math.max(0.07, (B.Lb / NV) * 2.2)
      for (const s of [0.3, 0.65, 1]) {
        const i = Math.round(s * NS)
        if (rho * B.H * s > 0.05) probe.push([...P3(rib[i][0], rib[i][1], s), r])
      }
    }
  }
  const index = []
  for (let k = 0; k < NV; k++)
    for (let j = 0; j < M - 1; j++) {
      const a = k * M + j
      const b = k * M + j + 1
      const c = (k + 1) * M + j
      const d = (k + 1) * M + j + 1
      index.push(a, b, c, b, d, c)
    }
  return { pos, index, aU, aTh, aRim, probe, top, ribs: NV, M, NS }
}

export function sheetGeometry(m) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(m.pos, 3))
  geo.setAttribute('aU', new THREE.BufferAttribute(m.aU, 1))
  geo.setAttribute('aTh', new THREE.BufferAttribute(m.aTh, 1))
  geo.setAttribute('aRim', new THREE.BufferAttribute(m.aRim, 1))
  geo.setAttribute('aRoot', new THREE.BufferAttribute(m.aRoot ?? new Float32Array(m.aU.length), 1))
  geo.setIndex(m.index)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** A crystal: a hexagonal prism with a pointed tip, its base a little below its foot; unit height. */
export function crystalGeometry() {
  const g = new THREE.CylinderGeometry(0.16, 0.19, 0.8, 6, 1, true)
  g.translate(0, 0.25, 0)
  const tip = new THREE.ConeGeometry(0.16, 0.3, 6, 1, true)
  tip.translate(0, 0.8, 0)
  const parts = [g.toNonIndexed(), tip.toNonIndexed()]
  g.dispose()
  tip.dispose()
  let n = 0
  for (const p of parts) n += p.attributes.position.count
  const pos = new Float32Array(n * 3)
  let o = 0
  for (const p of parts) {
    pos.set(p.attributes.position.array, o)
    o += p.attributes.position.array.length
    p.dispose()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return geo
}

/* --- ahab6: bodies from the residents' membrane surface ---------------------------------------------------------- */

/** A body's mesh: the residents' membrane surface as a thick shell where it has one (`B.bloom`), else a sail. */
function bodyMesh(B) {
  return B.bloom ? bloomMesh(B) : sailMesh(B)
}

/**
 * Gives a sail the residents' membrane in its place: one crest (falling steeply toward its near end), or two or three
 * merged into one pleated frill along a long sail, or one curving round a centre for a scoop; its curl by its place's
 * maturity, as a resident's by its own. Draws from its own stream (`seed`).
 */
function membraneOf(B, m, seed) {
  const r = mulberry32(seed)
  // (A resident's proportions: about as wide as it is tall, at most the deposit's length; two crests only where wide.)
  const width = clamp(B.H * (0.85 + 0.25 * r()), 0.45, B.Lb)
  const crests = B.kind === 'long' || width > 1.15 ? 2 : 1
  const shape = {}
  if (crests > 1) shape.blend = true
  if (r() < 0.45) shape.warp = 0.5 + 0.5 * r()
  if (B.kind === 'scoop') shape.arc = 0.7 + 0.4 * r()
  if (r() < 0.5) shape.endRound = true
  B.Lb = width
  B.bloom = { seed: Math.floor(r() * 2 ** 31), crests, shape, maturity: clamp((m - 0.3) / 0.7, 0, 1) }
}

/**
 * The residents' membrane surface (lib/traceForms.js `buildBlooms`, unchanged) at the body's root, facing and size,
 * as a shell of glass: thick at its root (1.5–4 cm), thinner toward its crest, a rounded lip along its rim, closing to
 * nothing at both ends. The same layout as `sailMesh` (columns of back face, lip, front face), so everything built on
 * a sail (probes, hosts' crests, collars, growth) works on it.
 */
export function bloomMesh(B) {
  const inst = { seed: B.bloom.seed, role: 'bloom', p: [0, 0, 0], maturity: B.bloom.maturity, birth: 0, height: B.H, lean: Math.atan2(B.dir[2], B.dir[0]), crests: B.bloom.crests, width: B.Lb, openness: 0, glow: 0, shape: B.bloom.shape }
  // (Its ground, local to the root: the builder sets each column's foot just below it.)
  const local = { toUV: (x, z) => [x, z], groundY: (x, z) => (B.gy ? B.gy(x, z) + 0.05 : 0) }
  buildBlooms([inst], local, null, { detail: [1.15, 1.2], bead: false })
  const cols = bloomSurfaces.get(inst).columns
  const I = cols.length - 1
  const NS = cols[0].column.length - 1
  const NR = B.H > 0.4 ? 6 : 4
  const M = 2 * (NS + 1) + NR
  const nv = (I + 1) * M
  const pos = new Float32Array(nv * 3)
  const aU = new Float32Array(nv)
  const aTh = new Float32Array(nv)
  const aRim = new Float32Array(nv)
  const aRoot = new Float32Array(nv)
  const probe = []
  const t0 = B.bloom.t0 ?? clamp(0.025 * B.H + 0.008, 0.014, 0.04)
  // (ahab7: a film above a mineral root (`rootFrac` of its height), thicker along its crests (`veins`).)
  const free = B.bloom.rootFrac !== undefined
  const tf = B.bloom.tf ?? 0.35 * t0
  const rf = B.bloom.rootFrac ?? 0.8
  const vein = B.bloom.veins ?? 0
  const Ls = cols.map((c) => c.L)
  const vw = Ls.map((_, i) => {
    let s = 0
    for (let k = Math.max(1, i - 3); k <= Math.min(cols.length - 2, i + 3); k++)
      if (Ls[k] >= Ls[k - 1] && Ls[k] >= Ls[k + 1]) s = Math.max(s, Math.exp(-(((i - k) / 1.4) ** 2)))
    return s
  })
  let o = 0
  const put = (p, u, th, rim, root = 0) => {
    pos[o * 3] = p[0]
    pos[o * 3 + 1] = p[1]
    pos[o * 3 + 2] = p[2]
    aU[o] = u
    aTh[o] = th
    aRim[o] = rim
    aRoot[o] = root
    o++
  }
  const at = (i, j) => cols[Math.max(0, Math.min(I, i))].column[Math.max(0, Math.min(NS, j))]
  let top = -Infinity
  for (let i = 0; i <= I; i++) {
    const w = cols[i].w
    const endT = smooth(0, 0.12, 1 - Math.abs(w))
    const nrm = (j) => {
      const du = sub(at(i + 1, j), at(i - 1, j))
      const dv = sub(at(i, j + 1), at(i, j - 1))
      const n = cross(du, dv)
      return len(n) > 1e-9 ? norm(n) : [0, 1, 0]
    }
    const tk = (j) => {
      const s = j / NS
      const base = free ? tf + (t0 - tf) * (1 - smooth(0, rf, s)) ** 1.5 : t0 * mix(1, 0.35, smooth(0, 0.8, s))
      return (base + vein * vw[i] * (1 - 0.7 * s)) * endT
    }
    const rootAt = (j) => (free ? 1 - smooth(0, rf * 1.1, j / NS) : 0)
    for (let j = 0; j <= NS; j++) {
      const c = at(i, j)
      const n = nrm(j)
      const t = tk(j)
      put(sub(c, scale(n, t / 2)), j / NS, t, smooth(0.7, 1, j / NS), rootAt(j))
      top = Math.max(top, c[1])
    }
    {
      const c = at(i, NS)
      const n = nrm(NS)
      const T = norm(sub(c, at(i, NS - 1)))
      const rim = free ? 0.5 * Math.max(tk(NS), 0.0015) + 0.0003 : 0.5 * t0 * 0.55 * endT + 0.0005
      for (let j = 1; j <= NR; j++) {
        const al = (Math.PI * j) / (NR + 1)
        put(add(c, add(scale(n, -rim * Math.cos(al)), scale(T, rim * Math.sin(al)))), 1, 2 * rim, 1)
      }
    }
    for (let j = NS; j >= 0; j--) {
      const c = at(i, j)
      const n = nrm(j)
      const t = tk(j)
      put(add(c, scale(n, t / 2)), j / NS, t, smooth(0.7, 1, j / NS), rootAt(j))
    }
    if (i % 3 === 0 || i === I) {
      const r = Math.max(0.07, (B.Lb / I) * 2.2)
      for (const s of [0.3, 0.65, 1]) {
        const c = at(i, Math.round(s * NS))
        if (c[1] - at(i, 0)[1] > 0.05) probe.push([c[0], c[1], c[2], r])
      }
    }
  }
  const index = []
  for (let k = 0; k < I; k++)
    for (let j = 0; j < M - 1; j++) {
      const a = k * M + j
      const b = k * M + j + 1
      const c = (k + 1) * M + j
      const d = (k + 1) * M + j + 1
      index.push(a, b, c, b, d, c)
    }
  return { pos, index, aU, aTh, aRim, aRoot, probe, top, ribs: I, M, NS }
}

/* --- Growing a tile ------------------------------------------------------------------------------------------------ */

const R = (rnd, [a, b]) => a + (b - a) * rnd()
// The grammar's forms, as sails (sizes in m; angles in radians from the horizontal; curl < 0 turns the crest over
// toward its face).
const KINDS = {
  wave: { Lb: [1.1, 1.9], H: [0.42, 0.85], vp: [0.6, 0.8], ea: [1.0, 1.5], eb: [0.75, 1.05], th0: [1.05, 1.5], curl: [-1.8, -0.8], cp: [1.6, 2.5], cq: [2.2, 3.4], tb: [1.9, 2.4], bend: [-0.3, 0.5], lean: [-0.75, 0.75], ruffle: [0, 0.025] },
  scoop: { Lb: [0.85, 1.25], H: [0.28, 0.42], vp: [0.62, 0.78], ea: [1.1, 1.5], eb: [0.6, 0.9], th0: [1.0, 1.3], curl: [-0.9, -0.3], cp: [1.2, 1.8], cq: [1.8, 2.6], tb: [1.8, 2.2], bend: [0.35, 0.75], lean: [-0.4, 0.4], ruffle: [0.01, 0.03] },
  // (A long low sail along the deposit: lateral extension, its ends tapering.)
  long: { Lb: [1.7, 2.4], H: [0.45, 0.6], vp: [0.6, 0.8], ea: [1.0, 1.5], eb: [0.75, 1.0], th0: [1.35, 1.55], curl: [-0.9, -0.3], cp: [1.4, 2.1], cq: [2.4, 3.4], tb: [1.8, 2.2], bend: [-0.25, 0.35], lean: [-0.6, 0.6], ruffle: [0, 0.02] },
  ridge: { Lb: [0.9, 1.5], H: [0.14, 0.24], vp: [0.3, 0.7], ea: [0.6, 1.0], eb: [0.6, 1.0], th0: [1.1, 1.5], curl: [-1.4, -0.5], cp: [1.3, 2.0], bend: [-0.3, 0.6], lean: [-0.3, 0.3], ruffle: [0, 0.03] },
  hook: { Lb: [0.18, 0.3], H: [1.0, 1.4], vp: [0.45, 0.6], ea: [0.8, 1.1], eb: [0.8, 1.1], th0: [1.35, 1.7], curl: [-4.4, -2.9], cp: [1.6, 2.4], bend: [0, 0.4], lean: [-0.3, 0.3], ruffle: [0, 0.01] },
}

function makeSail(kind, rnd, dir, k, extra = {}) {
  const K = KINDS[kind]
  const H = R(rnd, K.H) * k
  // (Wave-proportioned: never much taller than its base is long, which stood up as a feather or a fin; hooks aside.)
  const Lb = kind === 'hook' ? R(rnd, K.Lb) * k : Math.max(R(rnd, K.Lb) * k, H / 0.6)
  const vp = rnd() < 0.5 ? R(rnd, K.vp) : 1 - R(rnd, K.vp)
  // (Glass, not film: a body a few centimetres thick, its crest a rolled lip thicker still.)
  const rim = clamp(H * R(rnd, [0.016, 0.026]) + 0.002, 0.006, 0.032)
  return {
    kind,
    dir,
    Lb,
    H,
    vp,
    ea: R(rnd, K.ea),
    eb: R(rnd, K.eb),
    th0: R(rnd, K.th0),
    curl: R(rnd, K.curl),
    cp: R(rnd, K.cp),
    bend: R(rnd, K.bend) / Math.max(0.5, Lb),
    lean: R(rnd, K.lean),
    cq: K.cq ? R(rnd, K.cq) : 1.4,
    tb: K.tb ? R(rnd, K.tb) : 1.7,
    ruffle: R(rnd, K.ruffle),
    rk: R(rnd, [1.5, 3.5]),
    ph: rnd() * 6.28,
    rim,
    tm: rim * R(rnd, [0.36, 0.5]),
    hue: rnd(),
    ...extra,
  }
}

/** Clear of the residents' bodies (living: `clearLiving` m below `clearLivingH`; ended: lying, closer and lower) and
 * of the joins near the ground. Points: [x, y, z, (radius)], world. */
export function clearOfFeet(pts, ctx, P = ACCRETION) {
  for (const p of pts) {
    const hg = p[1] - ctx.ground(p[0], p[2])
    const pr = Math.min(0.25, p[3] ?? 0)
    for (const f of ctx.feet) {
      const d = Math.hypot(p[0] - f.x, p[2] - f.z) - pr
      if (f.ended ? d < P.clearEnded && hg < 1.0 : d < P.clearLiving && hg < P.clearLivingH) return false
    }
    if (hg < 0.9 && ctx.nearJoin(p[0], p[2]) < P.clearJoin) return false
  }
  return true
}

/**
 * The bodies a tile grows on reaching a state (`gen`: 1 rising tissue, 2 collective, 3 late collective), from its
 * record now. Deterministic: the tile's seed. Each sail's base laid along its deposit's ridge (the axis of most
 * maturity round its root), its face away from the residents near it; its size from its root's maturity. Later
 * generations: larger sails at the most mature free places, smaller ones nested before older ones' faces, others on
 * the shared ground beside them, hooks from their crests and faces, a few long gestures, and low sails joining a
 * neighbouring mature place where matter lies between.
 * ctx: { field, ground, feet: [{ x, z, ended }], nearJoin(x, z), drift: [x, z], neighbours: [{ t, peak }], near: probes }.
 */
export function growTile(t, gen, prior, ctx, P = ACCRETION) {
  const { field, ground } = ctx
  const rnd = mulberry32(hash(t, gen, 9173))
  const [x0, z0, x1, z1] = field.tileBounds(t)
  const thr = gen === 1 ? P.rise : gen === 2 ? P.collective : P.late
  const out = []
  const peaks = []
  const st = 0.12
  for (let z = z0 + st / 2; z < z1; z += st)
    for (let x = x0 + st / 2; x < x1; x += st) {
      const m = field.at(x, z)
      if (m < thr - P.lead) continue
      let top = true
      for (const [dx, dz] of [[st, 0], [-st, 0], [0, st], [0, -st], [st, st], [-st, -st], [st, -st], [-st, st]])
        if (field.at(x + dx, z + dz) > m + 1e-6) {
          top = false
          break
        }
      if (top) peaks.push({ x: x + (rnd() - 0.5) * 0.06, z: z + (rnd() - 0.5) * 0.06, m })
    }
  if (!peaks.length) {
    let best = null
    for (let z = z0 + st / 2; z < z1; z += st)
      for (let x = x0 + st / 2; x < x1; x += st) {
        const m = field.at(x, z)
        if (m >= thr - P.lead && (!best || m > best.m)) best = { x, z, m }
      }
    if (best) peaks.push(best)
  }
  peaks.sort((a, b) => b.m - a.m)
  // The face: away from the living residents near it (else the drift), within its ridge's two sides.
  const away = (x, z) => {
    let v = [0, 0, 0]
    for (const f of ctx.feet) {
      if (f.ended) continue
      const dx = x - f.x
      const dz = z - f.z
      const d = Math.hypot(dx, dz)
      if (d < 3) v = add(v, scale([dx / (d || 1), 0, dz / (d || 1)], (3 - d) / 3))
    }
    if (len(v) < 0.05) v = [(ctx.drift ?? [0.6, 0.8])[0], 0, (ctx.drift ?? [0.6, 0.8])[1]]
    return norm(v)
  }
  // The deposit's ridge at a point: the axis (of four) along which it is most mature within 0.45 m.
  const ridge = (x, z) => {
    let best = 0
    let bm = -1
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI
      const ca = Math.cos(a) * 0.45
      const sa = Math.sin(a) * 0.45
      const m = field.at(x + ca, z + sa) + field.at(x - ca, z - sa)
      if (m > bm) {
        bm = m
        best = a
      }
    }
    return best
  }
  const facing = (x, z, jitter = 0.4) => {
    const a = ridge(x, z) + (rnd() - 0.5) * 2 * jitter
    let f = [-Math.sin(a), 0, Math.cos(a)]
    if (dot(f, away(x, z)) < 0) f = scale(f, -1)
    return f
  }
  const others = [...prior.flatMap((b) => b.probeW), ...(ctx.near ?? [])]
  const collides = (probe, host) => {
    for (const q of probe)
      for (const o of others) {
        if (host && o.owner === host.id) continue
        if (Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < (q[3] + o[3]) * 0.7) return true
      }
    return false
  }
  // (ahab6: in a trial tile, waves, scoops and long sails take the residents' membrane surface; drawn from their own
  // stream, so the tile's draws, and with them every placement, are as ahab5's.)
  const tc = [(x0 + x1) / 2, (z0 + z1) / 2]
  const trial = !P.trial || P.trial.some(([x, z, r]) => Math.hypot(tc[0] - x, tc[1] - z) < r)
  const place = (B, m, warm, opts = {}) => {
    if (trial && !opts.rel && (B.kind === 'wave' || B.kind === 'scoop' || B.kind === 'long')) membraneOf(B, m, hash(t, gen, out.length, 4211))
    const root = B.rootW
    B.gy = (x, z) => ground(root[0] + x, root[2] + z) - 0.05 - root[1]
    let mesh = bodyMesh(B)
    // (Kept low: no mass overhead.)
    const maxTop = B.kind === 'membrane' ? (P.maxTopM ?? P.maxTop) : P.maxTop
    if (mesh.top > maxTop) {
      const k = maxTop / mesh.top
      if (k < 0.5) return null
      B.H *= k
      B.rim = Math.max(0.007, B.rim * k)
      B.tm *= k
      mesh = bodyMesh(B)
    }
    const probeW = mesh.probe.map((q) => [...add(root, q.slice(0, 3)), q[3]])
    if (!clearOfFeet(probeW, ctx, P)) return null
    if (collides(probeW, opts.host)) return null
    const id = `${t}.${gen}.${out.length}`
    for (const q of probeW) q.owner = id
    others.push(...probeW)
    // (`src`: the older body whose place's maturity a later member's growth follows: it develops with its place.)
    const body = { ...B, id, mesh, probeW, m, warm, gen, thr: opts.thr ?? thr, host: opts.host ?? null, rel: opts.rel ?? null, src: opts.src ?? opts.host ?? null }
    out.push(body)
    return body
  }
  const atGround = (x, z) => [x, ground(x, z) - 0.05, z]
  const spaced = (list, p, d) => list.every((q) => Math.hypot(q.rootW[0] - p.x, q.rootW[2] - p.z) > d)

  // (ahab7, docs/72: in a trial tile with a membrane variant (`P.mv`), the residents' membranes grown freely, in their
  // own proportions and scale, turned freely, delicate above dense mineral roots; from their own stream.)
  if (trial && P.mv) {
    const rM = mulberry32(hash(t, gen, 7331))
    const RR = ([a, b]) => a + (b - a) * rM()
    const membrane = (pk, H, W0, face, o = {}) => {
      // (`mvNarrowLow`: a low body no wider than it is tall: low wide ones lay as boats.)
      let W = P.mvNarrowLow && !o.seed ? Math.min(W0, H * (H < 0.7 ? 1.0 : 1.4)) : W0
      // (`mvMaxW`: no wider than a resident is for its height (young frills, given their crests, aside): broad faces
      // seen front-on lay flat as plates.)
      if (P.mvMaxW && !o.seed && !o.crests) W = Math.min(W, H * P.mvMaxW)
      const crests = o.crests ?? (W > 1.3 * H ? 2 : rM() < 0.25 ? 2 : 1)
      // (`mvNoRound`: a single crest keeps the residents' slow rise and steep fall; rounded ends made it a symmetric shield.)
      // (`mvFrillRound`: a frill of several crests tapers into the ground at both ends rather than stopping at a cut.)
      const round = (P.mvFrillRound && crests > 1) || (rM() < 0.5 && !(P.mvNoRound && crests === 1))
      // (`mvCup`: more cup across its face, so a broad face curves rather than lies flat.)
      const shape = o.shape ?? { ...(crests > 1 ? { blend: true } : {}), ...(rM() < 0.4 ? { warp: RR([0.4, 1.0]) } : {}), ...(round ? { endRound: true } : {}), ...(P.mvCup ? { cup: RR(P.mvCup) } : {}) }
      const B = { kind: 'membrane', dir: face, H, Lb: W, rootW: o.rootW ?? atGround(pk.x, pk.z), hue: o.hue ?? rM(), rim: 0.003, tm: 0.002 }
      B.bloom = {
        seed: o.seed ?? Math.floor(rM() * 2 ** 31),
        crests,
        shape,
        // (`mvCurlMin`: crests turning over, as an established resident's, not standing as fins.)
        maturity: Math.max(P.mvCurlMin ?? 0, clamp((pk.m - 0.3) / 0.7, 0, 1)),
        t0: o.t0 ?? clamp(0.016 + 0.024 * H, 0.022, 0.065),
        // (`mvTf`: glass a few millimetres thick through its middle rather than film; `mvRoot`: a root band of a set
        // height (m) rather than a share of the body; `mvVeins`: thicker crests.)
        tf: o.tf ?? RR(P.mvTf ?? [0.0015, 0.003]),
        // (`mvRootYoung`: a young body's root band a share of the mature one's.)
        rootFrac: o.rootFrac ?? (P.mvRoot ? clamp((RR(P.mvRoot) * (gen === 1 ? (P.mvRootYoung ?? 1) : 1)) / (1.25 * H), 0.06, 0.4) : RR([0.16, 0.32])),
        veins: o.veins ?? RR(P.mvVeins ?? [0.004, 0.01]),
      }
      return B
    }
    const tryPlace = (make, m, warm, opts, tries = 4) => {
      for (let k = 0; k < tries; k++) {
        const b = place(make(), m, warm, opts)
        if (b) return b
      }
      return null
    }
    if (gen === 1 && P.hier && ctx.rise && (!ctx.rise.upper || ctx.rise.coreBound)) {
      // (`hier`) Rising tissue only where its tile is in the more mature half of its neighbourhood (kit 7's frills
      // there, unchanged): it gathers along the concentrations and leaves their flanks open. Nor where the tile is
      // already past the collective threshold as it grows, as on arriving later: its role in its core is decided at
      // once, and a frill would only stand in its primary's way.
      return { bodies: out, peak: peaks[0] ?? null }
    }
    if (gen === 1) {
      // Rising: one or two membranes from the most consolidated places, about a resident's young size, turned freely.
      const n = 1 + (peaks[0]?.m > 0.5 ? 1 : 0)
      for (const pk of peaks) {
        if (out.length >= n) break
        if (!spaced([...prior, ...out], pk, 0.6)) continue
        const sc = smooth(P.rise, P.collective + 0.1, pk.m)
        tryPlace(
          () => {
            // (`mvRiseFrill`: a young body a low frill of two crests, wider than it is tall: tissue emerging, not a fin.)
            // (`mvRiseFrill: 'peel'`: young tissue peeling from the crust, as a resident's base runs along the ground before it
            // rises: lower, leaning back, cupped, its ends rounded down.)
            if (P.mvRiseFrill === 'peel') {
              const H = mix(0.45, 0.8, sc) * RR([0.85, 1.15])
              const crests = rM() < 0.5 ? 2 : 1
              return membrane(pk, H, H * RR([1.0, 1.4]), facing(pk.x, pk.z, 0.9), { crests, shape: { lean: [38, 58], peel: 0.32, cup: 0.6, endRound: true, ...(crests > 1 ? { blend: true } : {}) } })
            }
            if (P.mvRiseFrill) {
              const H = mix(0.4, 0.75, sc) * RR([0.85, 1.15])
              return membrane(pk, H, H * RR([1.15, 1.6]), facing(pk.x, pk.z, 0.9), { crests: 2 })
            }
            const H = mix(0.5, 0.95, sc) * RR([0.85, 1.15])
            return membrane(pk, H, H * RR([0.65, 1.25]), facing(pk.x, pk.z, 0.9))
          },
          pk.m,
          0.1 * rM(),
          { thr: P.rise + rM() * 0.05 },
        )
      }
      return { bodies: out, peak: peaks[0] ?? null }
    }
    const pk0 = peaks[0]
    if (!pk0) return { bodies: out, peak: null }
    const sc0 = smooth(P.collective, 1.0, pk0.m)
    if (P.hier && ctx.core) {
      // (`hier`, docs/75) Roles across tiles, from the core (connected collective tiles) this tile belongs to now:
      //   primary    at a core's peak tile, once per `spacing` m (`coreContext`): taller with the core's extent, its
      //              sheet along the core's axis, so a core's primaries read as one formation;
      //   secondary  elsewhere in the core: one, lower with distance from its core's nearest primary, turned with it;
      //   late       at a primary's tile, a companion beside it along the axis; elsewhere nothing more.
      const C = ctx.core
      const Hh = P.hier
      // (A secondary's face: its own deposit's ridge, as kit 7 turns it, leaning toward its primary's by `lean`.)
      const leanTo = (f, g, w) => {
        const h = dot(f, g) < 0 ? scale(g, -1) : g
        return norm(add(scale(f, 1 - w), scale(h, w)))
      }
      const axisFace = (jit) => {
        let f = norm(rotY([-C.axis[1], 0, C.axis[0]], (rM() - 0.5) * 2 * jit))
        if (dot(f, away(pk0.x, pk0.z)) < 0) f = scale(f, -1)
        return f
      }
      // Candidate places: the tile's three most mature points and rings round them, most mature first.
      const spots = []
      for (const pk of peaks.slice(0, 3)) {
        spots.push(pk)
        for (const r of [0.5, 1.0, 1.5])
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + rM() * 0.4
            spots.push({ x: pk.x + r * Math.cos(a), z: pk.z + r * Math.sin(a), m: field.at(pk.x + r * Math.cos(a), pk.z + r * Math.sin(a)) })
          }
      }
      spots.sort((a, b) => b.m - a.m)
      let lead = null
      if (gen === 2 && C.primaryHere) {
        // Built at the tallest a primary reaches; its live growth is capped by its core's extent now (`extentCap`).
        // (At most 16 places tried: each try builds a body, and a tile grows within one frame. Where none is free at the
        // tallest, as among a crowded colony's remains, smaller: `extentCap` aims at a height, not a share.)
        for (const f of [1, 0.78, 0.62]) {
          for (const pk of spots.slice(0, 16)) {
            if (pk.m < thr - 0.05) break
            if (!spaced([...prior, ...out], pk, 0.6)) continue
            lead = tryPlace(() => { const H = Hh.primaryH[1] * f * RR([0.95, 1.05]); return membrane(pk, H, H * RR([0.75, 1.4]), axisFace(0.2)) }, pk.m, 0.6 + 0.4 * rM(), { thr: thr + rM() * 0.03 }, 2)
            if (lead) { lead.role = 'primary'; break }
          }
          if (lead) break
        }
      }
      if (gen === 2 && !lead) {
        let np = null
        for (const q of C.primaries) if (!np || Math.hypot(q.x - pk0.x, q.z - pk0.z) < Math.hypot(np.x - pk0.x, np.z - pk0.z)) np = q
        const d = np ? Math.hypot(np.x - pk0.x, np.z - pk0.z) : Infinity
        // (Graded from its primary: about half the primary's height beside it, low at the core's edge, so a core reads as one
        // formation with a summit; the primary's height there is its core's extent's share of the tallest, as now.)
        const Hp = np ? np.H * mix(Hh.primaryH[0] / Hh.primaryH[1], 1, smooth(Hh.extent[0], Hh.extent[1], C.size)) : 0
        const grade = mix(Hh.grade[0], Hh.grade[1], smooth(0.8, 4.0, d))
        const n = 1 + (pk0.m >= 0.8 || d < 2.2 ? 1 : 0)
        let k = 0
        for (const pk of spots.slice(0, 10)) {
          if (k >= n || pk.m < thr - 0.12) break
          if (!spaced([...prior, ...out], pk, Hh.secondarySpace)) continue
          const sv = smooth(P.collective, 1.0, pk.m)
          // (In kit 7's proportions: a low one a frill of two crests wider than it is tall, as its young bodies; taller ones as its
          // medium membranes. Narrow single crests at these heights stood as fins.)
          const b = tryPlace(() => { const H = (np ? Hp * grade * mix(0.8, 1.0, sv) : mix(0.45, 0.8, sv)) * RR([0.9, 1.1]); const f = leanTo(facing(pk.x, pk.z, 0.6), np ? np.dir : axisFace(0.35), Hh.lean); return H < 0.7 ? membrane(pk, H, H * RR([1.15, 1.6]), f, { crests: 2 }) : membrane(pk, H, H * RR([0.75, 1.4]), f) }, pk.m, 0.3 + 0.4 * rM(), { thr: thr + rM() * 0.04 }, 2)
          if (b) { b.role = 'secondary'; k++ }
        }
      } else if (C.primaryOwn) {
        const h = prior.find((q) => q.role === 'primary')
        if (h) {
          const along = [h.dir[2], 0, -h.dir[0]]
          for (const sgn of rM() < 0.5 ? [1, -1] : [-1, 1]) {
            const p = add(h.rootW, scale(along, sgn * RR([0.9, 1.4])))
            const m = field.at(p[0], p[2])
            if (m < thr - 0.15) continue
            const b = tryPlace(() => { const H = h.H * RR([0.62, 0.8]); return membrane({ x: p[0], z: p[2], m }, H, H * RR([0.75, 1.0]), norm(rotY(h.dir, RR([-0.25, 0.25]))), { rootW: atGround(p[0], p[2]) }) }, m, Math.min(1, h.warm * RR([0.7, 1])), { thr: thr + rM() * 0.04, src: h }, 3)
            if (b) { b.role = 'companion'; break }
          }
        }
      }
    } else if (P.mv === 'whorl' && gen === 2) {
      // A loosening spiral round the most mature place, turning one way: tallest at its centre, lower as it opens.
      const hand = rM() < 0.5 ? -1 : 1
      const count = Math.round(mix(5, 9, sc0))
      const total = RR([1.1, 1.6]) * Math.PI * 2
      const r0 = 0.25
      const r1 = mix(1.1, 1.7, sc0)
      const b = Math.log(r1 / r0) / total
      const a0 = rM() * Math.PI * 2
      for (let k = 0; k < count; k++) {
        const f = k / Math.max(1, count - 1)
        const theta = f * total
        const rr = r0 * Math.exp(b * theta)
        const ang = a0 + hand * theta
        const x = pk0.x + Math.cos(ang) * rr
        const z = pk0.z + Math.sin(ang) * rr
        const m = field.at(x, z)
        if (m < thr - 0.15) continue
        const face = norm(add(scale([-Math.sin(ang) * hand, 0, Math.cos(ang) * hand], 0.8), scale([Math.cos(ang), 0, Math.sin(ang)], 0.6)))
        tryPlace(
          () => {
            const H = mix(1.5, 0.6, f ** 0.8) * mix(0.85, 1.15, sc0) * RR([0.88, 1.1])
            return membrane({ x, z, m }, H, H * RR([0.7, 1.1]), face)
          },
          m,
          (0.6 + 0.4 * rM()) * (1 - 0.5 * f),
          { thr: P.collective + rM() * 0.04 },
          2,
        )
      }
    } else {
      // A few larger membranes at the most mature free places, turned freely; medium ones round them.
      const spots = []
      for (const pk of peaks.slice(0, 3)) {
        spots.push(pk)
        for (const r of [0.5, 1.0])
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + rM() * 0.4
            const x = pk.x + r * Math.cos(a)
            const z = pk.z + r * Math.sin(a)
            spots.push({ x, z, m: field.at(x, z) })
          }
      }
      spots.sort((a, b) => b.m - a.m)
      // (`mvLeadAt`: a leading membrane only in a tile whose record is most mature, a hierarchy rather than a leader
      // per tile; `mvFamily`: a leader's family at its foot (below) instead of free medium ones, which other tiles keep.)
      const lead = !P.mvLeadAt || pk0.m >= P.mvLeadAt
      const nBig = !lead ? 0 : gen === 2 ? 1 + (pk0.m > 0.86 ? 1 : 0) : rM() < 0.5 ? 1 : 0
      const nMid = P.mvFamily && lead ? 0 : P.mvOneMid ? 1 : gen === 2 ? 1 + Math.floor((P.mvLeadAt ? 1.5 : 2) * sc0) : 1
      let big = 0
      let mid = 0
      for (const pk of spots) {
        if ((big >= nBig && mid >= nMid) || pk.m < thr - 0.12) break
        const isBig = big < nBig
        if (!spaced([...prior, ...out], pk, isBig ? 0.6 : 0.45)) continue
        const s = smooth(P.collective, 1.0, pk.m)
        const b = tryPlace(
          () => {
            // (`mvLeadH`: the leading membranes' heights, clearly above their families.)
            const H = (isBig ? mix(...(P.mvLeadH ?? [1.0, 1.7]), s) : mix(0.55, 1.0, s)) * RR([0.9, 1.1])
            return membrane(pk, H, H * RR([0.75, 1.4]), facing(pk.x, pk.z, 1.2))
          },
          pk.m,
          isBig ? 0.55 + 0.45 * rM() : 0.3 + 0.4 * rM(),
          { thr: thr + rM() * 0.04 },
          3,
        )
        if (b && isBig) big++
        else if (b) mid++
      }
    }
    if (P.mvFamily) {
      // A family at a larger membrane's foot, as a resident colony's veils stand round its anchor: smaller, beside
      // and a little behind it, turned with it, growing with its place.
      for (const h of out.filter((q) => q.kind === 'membrane' && !q.host && !q.src && q.H > 0.9 && (!P.hier || q.role === 'primary'))) {
        const nS = (gen === 2 ? 2 : 1) + Math.floor(rM() * 3)
        const side = [-h.dir[2], 0, h.dir[0]]
        for (let k = 0; k < nS; k++) {
          // (`hier`: a primary's family beyond its sheet's edge, a little behind it.)
          const off = P.hier ? 0.5 * h.Lb + RR([0.15, 0.5]) : RR([0.35, 0.9])
          const p = add(add(h.rootW, scale(side, (k % 2 ? 1 : -1) * off)), scale(h.dir, RR(P.hier ? [-0.5, 0.1] : [-0.35, 0.25])))
          const m = field.at(p[0], p[2])
          if (m < thr - 0.2) continue
          tryPlace(
            () => {
              const H = h.H * RR([0.35, 0.65])
              return membrane({ x: p[0], z: p[2], m }, H, H * RR([0.7, 1.15]), norm(rotY(h.dir, RR([-0.4, 0.4]))), { rootW: atGround(p[0], p[2]) })
            },
            m,
            Math.min(1, h.warm * RR([0.5, 0.9])),
            { thr: h.thr + 0.02 + rM() * 0.05, src: h },
            2,
          )
        }
      }
    }
    if (P.mv === 'layer') {
      // Laminae: behind a larger membrane's face, the same membrane smaller, as layers of one body.
      for (const h of out.filter((q) => q.kind === 'membrane' && q.H > 0.75 && !q.host)) {
        const nL = 1 + (rM() < 0.5 ? 1 : 0)
        for (let k = 1; k <= nL; k++) {
          const p = add(h.rootW, scale(h.dir, -RR([0.05, 0.09]) * k))
          const B = membrane({ x: p[0], z: p[2], m: h.m }, h.H * (1 - 0.17 * k), h.Lb * (1 - 0.08 * k), norm(rotY(h.dir, RR([-0.12, 0.12]))), {
            seed: h.bloom.seed,
            crests: h.bloom.crests,
            shape: h.bloom.shape,
            hue: (h.hue + 0.27 * k) % 1,
            t0: h.bloom.t0 * 0.8,
            rootFrac: h.bloom.rootFrac * 0.8,
            rootW: atGround(p[0], p[2]),
          })
          place(B, h.m, Math.min(1, h.warm + 0.1 * k), { thr: h.thr + 0.02 * k, host: h })
        }
      }
    }
    return { bodies: out, peak: peaks[0] ?? null }
  }

  if (gen === 1) {
    // Rising tissue: one or two sails from the most consolidated places, as large as their places are mature.
    const n = 1 + (peaks[0]?.m > 0.52 ? 1 : 0)
    for (const pk of peaks) {
      if (out.length >= n) break
      if (!spaced([...prior, ...out], pk, 0.7)) continue
      const s = smooth(P.rise, P.collective + 0.1, pk.m)
      const q = rnd()
      const kind = q < 0.8 ? 'wave' : q < 0.86 ? 'scoop' : 'long'
      for (let tries = 0; tries < 5; tries++) {
        const B = makeSail(kind, rnd, facing(pk.x, pk.z, 0.55), mix(0.6, 1.05, s) * R(rnd, [0.8, 1.2]), { rootW: atGround(pk.x, pk.z) })
        if (place(B, pk.m, 0.1 * rnd(), { thr: P.rise + rnd() * 0.05 })) break
      }
    }
    return { bodies: out, peak: peaks[0] ?? null }
  }

  const hosts = () => [...prior, ...out].filter((b) => !b.rel && b.kind !== 'hook' && b.kind !== 'bridge' && b.H > 0.2)
  const s2 = smooth(P.collective, 1.0, peaks[0]?.m ?? 0)
  if (gen === 2) {
    // A later, larger generation at the most mature free places: warm (mature) at their bases.
    const n = 1 + (peaks[0]?.m > 0.86 ? 1 : 0)
    const spots = []
    for (const pk of peaks.slice(0, 3)) {
      spots.push(pk)
      for (const r of [0.4, 0.8])
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + rnd() * 0.4
          const x = pk.x + r * Math.cos(a)
          const z = pk.z + r * Math.sin(a)
          spots.push({ x, z, m: field.at(x, z) })
        }
    }
    spots.sort((a, b) => b.m - a.m)
    let placed = 0
    for (const pk of spots) {
      if (placed >= n || pk.m < P.collective - 0.12) break
      if (!spaced([...prior, ...out], pk, 0.5)) continue
      const s = smooth(P.collective, 1.0, pk.m)
      for (let tries = 0; tries < 3; tries++) {
        const B = makeSail('wave', rnd, facing(pk.x, pk.z, 0.5), mix(1.25, 1.75, s) * R(rnd, [0.92, 1.08]), { rootW: atGround(pk.x, pk.z) })
        if (place(B, pk.m, 0.55 + 0.45 * rnd(), { thr: P.collective + rnd() * 0.04 })) {
          placed++
          break
        }
      }
    }
  }
  // Nested, now and then: a lower, longer sail before an older one's face, along it.
  for (const h of hosts()) {
    if (h.nested || rnd() < 0.65) continue
    const p = add(h.rootW, scale(h.dir, R(rnd, [0.12, 0.22]) * h.H))
    const B = makeSail('wave', rnd, norm(rotY(h.dir, (rnd() - 0.5) * 0.5)), 1, { rootW: atGround(p[0], p[2]) })
    B.H = h.H * R(rnd, [0.42, 0.55])
    B.Lb = h.Lb * R(rnd, [0.75, 0.95])
    B.rim = Math.max(0.012, h.rim * 0.75)
    B.tm = h.tm * 0.8
    if (place(B, h.m, Math.min(1, h.warm + 0.15), { thr: thr + 0.02 + rnd() * 0.05, host: h })) h.nested = true
  }
  // Along the deposit beyond an older sail's ends, continuing its line (a train of sails, not a fan round a point).
  const nI = gen === 2 ? 1 + Math.floor(2 * s2) : 1 + Math.floor(s2)
  for (let k = 0, tries = 0; k < nI && tries < nI * 6; tries++) {
    const H = hosts()
    if (!H.length) break
    const h = H[Math.floor(rnd() * H.length)]
    const side = [-h.dir[2], 0, h.dir[0]]
    const sgn = rnd() < 0.5 ? -1 : 1
    const off = add(scale(side, sgn * (h.Lb * 0.5 + R(rnd, [0.25, 0.55]))), scale(h.dir, R(rnd, [-0.2, 0.15])))
    const x = h.rootW[0] + off[0]
    const z = h.rootW[2] + off[2]
    const m = field.at(x, z)
    if (m < thr - 0.2) continue
    const q = rnd()
    const kind = q < 0.6 ? 'wave' : q < 0.92 ? 'long' : 'scoop'
    const B = makeSail(kind, rnd, norm(rotY(h.dir, sgn * R(rnd, [-0.3, 0.45]))), h.H > 0.6 ? R(rnd, [0.55, 0.95]) : R(rnd, [0.5, 0.85]), { rootW: atGround(x, z) })
    if (place(B, m, Math.min(1, h.warm * R(rnd, [0.45, 0.9])), { thr: thr + rnd() * 0.06, src: h })) k++
  }
  // Hooks from an older sail: rising from its crest or its face, at an angle to it.
  // (Rarely now: a few, not a crown of them.)
  const nS = gen === 2 ? Math.floor(1.5 * s2) : Math.floor(s2)
  for (let k = 0, tries = 0; k < nS && tries < nS * 6; tries++) {
    const H = hosts().filter((b) => b.H > 0.4)
    if (!H.length) break
    const h = H[Math.floor(rnd() * H.length)]
    const { pos, M, NS, ribs } = h.mesh
    const kv = Math.round(R(rnd, [0.2, 0.8]) * ribs)
    const onCrest = rnd() < 0.55
    const i = onCrest ? NS : Math.round(R(rnd, [0.35, 0.7]) * NS)
    const vi = kv * M + i
    const rel = [pos[vi * 3], pos[vi * 3 + 1], pos[vi * 3 + 2]]
    if (rel[1] < 0.15) continue
    const dirH = norm(rotY(h.dir, (rnd() < 0.5 ? -1 : 1) * R(rnd, [0.5, 1.4])))
    const B = makeSail('wave', rnd, dirH, onCrest ? R(rnd, [0.45, 0.6]) : R(rnd, [0.5, 0.7]), { rootW: add(h.rootW, rel) })
    B.Lb = Math.min(B.Lb, 0.45)
    if (place(B, h.m, h.warm * R(rnd, [0.2, 0.6]), { thr: thr + 0.04 + rnd() * 0.08, host: h, rel })) k++
  }
  if (gen === 2 && rnd() < 0.15 + 0.25 * s2) {
    // A longer gesture: a tall hook at the tile's edge of maturity.
    const pk = peaks[Math.min(peaks.length - 1, 1 + Math.floor(rnd() * 2))] ?? peaks[0]
    if (pk) {
      const B = makeSail('hook', rnd, facing(pk.x, pk.z, 0.8), R(rnd, [1.0, 1.2]), { rootW: atGround(pk.x, pk.z) })
      B.Lb = R(rnd, [0.32, 0.5])
      place(B, pk.m, 0.3 * rnd(), { thr: P.collective + 0.06 + rnd() * 0.06 })
    }
  }
  if (gen === 2) {
    // Joined to a neighbouring mature place by a low sail along the ground, only where matter lies between.
    const pk = peaks[0]
    for (const nb of ctx.neighbours ?? []) {
      if (!pk || nb.t < t) continue
      const d = Math.hypot(nb.peak.x - pk.x, nb.peak.z - pk.z)
      if (d < 1.3 || d > 3.0 || nb.peak.m < P.collective) continue
      let gap = 1
      for (let q = 0.2; q <= 0.8; q += 0.2) gap = Math.min(gap, field.at(mix(pk.x, nb.peak.x, q), mix(pk.z, nb.peak.z, q)))
      if (gap < P.skin + 0.12) continue
      const mx = (pk.x + nb.peak.x) / 2
      const mz = (pk.z + nb.peak.z) / 2
      const along = norm([nb.peak.x - pk.x, 0, nb.peak.z - pk.z])
      let f = [-along[2], 0, along[0]]
      if (dot(f, away(mx, mz)) < 0) f = scale(f, -1)
      const B = makeSail('wave', rnd, f, 1, { rootW: atGround(mx, mz), kind: 'bridge' })
      B.Lb = d * 0.95
      B.H = R(rnd, [0.34, 0.5])
      B.vp = R(rnd, [0.35, 0.65])
      B.bend = R(rnd, [-0.3, 0.3]) / d
      place(B, Math.min(pk.m, nb.peak.m), 0.3 * smooth(0.7, 1, Math.min(pk.m, nb.peak.m)), { thr: P.collective + 0.08 })
      break
    }
  }
  return { bodies: out, peak: peaks[0] ?? null }
}

/** A sail's collar (the mineral ridge along its base, which it rises from), world. */
export function collarOf(b) {
  const s = clamp(b.H / 1.2, 0.2, 1)
  return { x: b.rootW[0], z: b.rootW[2], ax: -b.dir[2], az: b.dir[0], hx: b.dir[0], hz: b.dir[2], bw: b.Lb * 0.42, sg: 0.14 + 0.1 * s, H: 0.03 + 0.045 * s, g: 0, body: b }
}

/**
 * (kit 8, docs/75) A tile's place in the history's structure above the tile, for `growTile` with `P.hier`. Read from
 * the record only (the field's tile maxima now) and from what has already grown:
 *   - rising (gen 1): whether the tile is its neighbourhood's most mature (a ridge of its halo);
 *   - collective and late: its core, the collective tiles connected to it now (8-neighbour): extent, the axis it
 *     extends along (principal axis, weighted by maturity above the threshold), the primaries already grown in it,
 *     and whether this tile leads: the most mature within two tiles, no primary within `spacing` m, the core's
 *     quota (one more per `perPrimary` tiles, at most `maxPrimaries`) not reached. A place that matured first
 *     keeps its lead.
 * `states`: tile index → { primary?: { x, z, H, dir } }.
 */
export function coreContext(field, states, t, gen, P) {
  const tn = field.tiles
  const Hh = P.hier
  const ti = t % tn
  const tj = Math.floor(t / tn)
  const M = field.tileMax
  if (gen === 1) {
    // In the more mature half of its neighbourhood (the tiles round it that hold any record).
    const around = []
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const i = ti + di
        const j = tj + dj
        if ((!di && !dj) || i < 0 || j < 0 || i >= tn || j >= tn) continue
        if (M[j * tn + i] >= P.skin) around.push(M[j * tn + i])
      }
    around.sort((a, b) => a - b)
    const median = around.length ? around[Math.floor(around.length / 2)] : 0
    return { rise: { upper: M[t] >= median, coreBound: M[t] >= P.collective - P.lead } }
  }
  const thr = P.collective - P.lead
  const seen = new Set([t])
  const list = [t]
  for (let k = 0; k < list.length; k++) {
    const u = list[k]
    const ui = u % tn
    const uj = Math.floor(u / tn)
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const i = ui + di
        const j = uj + dj
        if (i < 0 || j < 0 || i >= tn || j >= tn) continue
        const v = j * tn + i
        if (!seen.has(v) && M[v] >= thr) {
          seen.add(v)
          list.push(v)
        }
      }
  }
  const centre = (u) => {
    const [x0, z0, x1, z1] = field.tileBounds(u)
    return [(x0 + x1) / 2, (z0 + z1) / 2]
  }
  let sw = 0
  let cx = 0
  let cz = 0
  for (const u of list) {
    const w = Math.max(0.02, M[u] - thr + 0.05)
    const c = centre(u)
    sw += w
    cx += w * c[0]
    cz += w * c[1]
  }
  cx /= sw
  cz /= sw
  let sxx = 0
  let szz = 0
  let sxz = 0
  for (const u of list) {
    const w = Math.max(0.02, M[u] - thr + 0.05)
    const c = centre(u)
    sxx += w * (c[0] - cx) ** 2
    szz += w * (c[1] - cz) ** 2
    sxz += w * (c[0] - cx) * (c[1] - cz)
  }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz)
  const axis = [Math.cos(ang), Math.sin(ang)]
  const primaries = []
  for (const u of list) {
    const o = states.get(u)
    if (o?.primary) primaries.push(o.primary)
  }
  const quota = Math.min(Hh.maxPrimaries, 1 + Math.floor((list.length - 1) / Hh.perPrimary))
  let peak = true
  for (const u of list) {
    if (Math.max(Math.abs((u % tn) - ti), Math.abs(Math.floor(u / tn) - tj)) <= 2 && M[u] > M[t] + 1e-6) {
      peak = false
      break
    }
  }
  const c = centre(t)
  const far = primaries.every((q) => Math.hypot(q.x - c[0], q.z - c[1]) >= Hh.spacing)
  return {
    core: {
      size: list.length,
      axis,
      centroid: [cx, cz],
      primaries,
      primaryHere: gen === 2 && peak && far && primaries.length < quota,
      primaryOwn: states.get(t)?.primary ?? null,
    },
  }
}

/** (kit 8, docs/75) Each tile's core extent now (collective tiles connected, 8-neighbour); 0 outside cores. */
export function coreSizes(field, P) {
  const tn = field.tiles
  const M = field.tileMax
  const thr = P.collective - P.lead
  const size = new Int16Array(tn * tn)
  const done = new Uint8Array(tn * tn)
  for (let t = 0; t < tn * tn; t++) {
    if (done[t] || M[t] < thr) continue
    const list = [t]
    done[t] = 1
    for (let k = 0; k < list.length; k++) {
      const u = list[k]
      const ui = u % tn
      const uj = Math.floor(u / tn)
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const i = ui + di
          const j = uj + dj
          if (i < 0 || j < 0 || i >= tn || j >= tn) continue
          const v = j * tn + i
          if (!done[v] && M[v] >= thr) {
            done[v] = 1
            list.push(v)
          }
        }
    }
    for (const u of list) size[u] = list.length
  }
  return size
}

/**
 * (kit 8) The most a primary (and what grows from it) may grow now, as a growth target, so that its height is what its
 * core's extent allows (`primaryH`, by `extent`) for a body built `built` m tall, through the component's growth curve
 * (scale 0.12 + 0.88 (1 - (1 - g)^2)).
 */
export function extentCap(size, P, built = P.hier.primaryH[1]) {
  const Hh = P.hier
  const r = Math.min(1, mix(Hh.primaryH[0], Hh.primaryH[1], smooth(Hh.extent[0], Hh.extent[1], size)) / built)
  return 1 - Math.sqrt(Math.max(0, 1 - (r - 0.12) / 0.88))
}
