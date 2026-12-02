import * as THREE from 'three'
import { fbm, makeSimplex2, mulberry32 } from './noise'
import { ACCRETION, hash, smooth } from './accretion'

/**
 * Accreted Habitat, third candidate (docs/68-accreted-habitat-surface-structure.md): the same record, field, tiles and
 * live response as docs 66–67, the ridge-traced, asymmetric sheets and site families of doc 67, and one accumulated
 * material from the ground up ("a surface becoming a spatial structure"). SPECULATIVE as a form; read only.
 *
 *   - Skin: flowstone. Strata as relief (soft steps, each with a slight rim, a gentle swelling where most
 *     consolidated), coloured in subtle agate bands; no grain.
 *   - Collars: the same strata mounded along each sheet's base: the ground's relief rising.
 *   - Sheets: one thin surface rising from that ridge; its lowest centimetres the same mineral, above it thin glass
 *     with fine growth lines parallel to its crest (the directional detail of a Seaform), a thin defined edge (as layered
 *     ice), and its two faces tinted differently. Rims undulate a little.
 *   - Mature sites: besides doc 67's larger sheets and nested layers, long low sweeps along the deposit (lateral
 *     extension, as an elongated glass form), not more upward petals.
 */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t

/* --- Skin ------------------------------------------------------------------------------------------------------------ */

export function buildSkin3(field, t, ground, seed) {
  const [x0, z0, x1, z1] = field.tileBounds(t)
  const pad = 0.12
  const h = 0.04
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
      pos[k * 3 + 1] = g[k] - 0.03
      pos[k * 3 + 2] = z
      nor[k * 3 + 1] = 1
      // (World-anchored, low frequencies only: the record warped, patchiness, strata edges wandering.)
      aN[k * 4] = fbm(s1, x * 1.05 + 31.7, z * 1.05 - 12.3, 3)
      aN[k * 4 + 1] = fbm(s2, x * 2.2, z * 2.2, 2)
      aN[k * 4 + 2] = fbm(s3, x * 0.7 - 7.1, z * 0.7 + 3.3, 2)
      aN[k * 4 + 3] = fbm(s1, x * 1.9 - 3.9, z * 1.9 + 8.1, 2)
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
  geo.userData = { nx, nz, h, g }
  return geo
}

/** A collar along a sheet's base: its height at full growth at a point (m). */
export function collarAt3(c, x, z) {
  let best = 0
  const s2 = c.sg * c.sg
  for (const p of c.pts) {
    const dx = x - p[0]
    const dz = z - p[1]
    const q = (dx * dx + dz * dz) / s2
    if (q < 6) {
      const v = p[2] * Math.exp(-q)
      if (v > best) best = v
    }
  }
  return best * c.H
}

// [threshold above `skin`, thickness m]: flowstone strata.
const STRATA3 = [
  [0.0, 0.015],
  [0.12, 0.014],
  [0.25, 0.012],
  [0.4, 0.011],
]

/**
 * Flowstone from the live maturity: strata as soft steps, each with a slight rim at its edge (rimstone), the
 * thickest swelling a little where most consolidated; the collars along the sheets' bases are the same strata
 * mounded. Low frequencies only: no grain.
 */
export function updateSkin3(geo, field, P = ACCRETION, collars = []) {
  const { nx, nz, h, g } = geo.userData
  const pos = geo.attributes.position.array
  const aT = geo.attributes.aT.array
  const aM = geo.attributes.aM.array
  const aK = geo.attributes.aK.array
  const aN = geo.attributes.aN.array
  for (let k = 0; k < nx * nz; k++) {
    const x = pos[k * 3]
    const z = pos[k * 3 + 2]
    const m0 = 0.55 * field.skinAt(x, z) + 0.45 * field.at(x, z)
    const n1 = aN[k * 4]
    const n2 = aN[k * 4 + 1]
    const patch = aN[k * 4 + 2]
    const wob = aN[k * 4 + 3]
    let mw = (m0 * (0.82 + 0.45 * n1) + 0.04 * n2) * mix(0.62, 1, smooth(-0.3, 0.15, patch))
    let mound = 0
    for (const c of collars) {
      if (c.g <= 0.001) continue
      const hm = collarAt3(c, x, z) * c.g
      if (hm > mound) mound = hm
    }
    if (mound > 0.001) mw = Math.max(mw, P.skin + 0.05 + 0.6 * clamp(mound / 0.06, 0, 1))
    let th = 0
    let kk = 0
    for (let l = 0; l < STRATA3.length; l++) {
      const e = P.skin + STRATA3[l][0] + 0.05 * wob * (l % 2 ? 1 : -1)
      const rise = smooth(e - 0.02, e + 0.035, mw)
      if (rise <= 0) break
      th += STRATA3[l][1] * rise + 0.005 * Math.exp(-(((mw - (e + 0.03)) / 0.02) ** 2)) * rise
      kk += rise
    }
    const deep = smooth(P.skin + 0.3, P.skin + 0.75, mw)
    th += 0.014 * deep * (0.55 + 0.45 * n1) + mound
    aT[k] = th
    aM[k] = mw
    aK[k] = kk
    pos[k * 3 + 1] = g[k] - 0.03 + (th > 0.0004 ? th + 0.027 : 0)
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
}

/* --- Sheets ----------------------------------------------------------------------------------------------------------- */

/**
 * A sheet: one thin surface. From its base (local points [x, y, z], y the surface it rises from) its rib rises in the
 * vertical plane of its face, leaning `th0` and curling `curl` (most where it is tallest, never down flat), to its
 * crest; its height along the base `h` (the record's profile), so it returns to the surface at both ends. Folds: soft
 * bulges along the base; `ruf`: its rim undulating a little (most at the crest). Per vertex: aU (0 base → 1 crest), aV
 * (along the base), aS (metres down from the crest: growth lines and bands parallel to it), aB (its lowest centimetres:
 * mineral), aWarm (where a mature sheet holds its warmth).
 */
export function sheetMesh3(B) {
  const src = B.base
  const cum = [0]
  for (let i = 1; i < src.length; i++) cum.push(cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][2] - src[i - 1][2]))
  const Lb = Math.max(0.05, cum[cum.length - 1])
  const NV = Math.round(clamp(Lb / 0.04, 12, 72))
  const NS = Math.round(clamp(B.Hmax / 0.035, 10, 52))
  const sample = (s) => {
    let i = 1
    while (i < cum.length - 1 && cum[i] < s) i++
    const t = cum[i] > cum[i - 1] ? clamp((s - cum[i - 1]) / (cum[i] - cum[i - 1]), 0, 1) : 0
    const a = src[i - 1]
    const b = src[i]
    return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(B.h[i - 1], B.h[i], t)]
  }
  let base = []
  for (let k = 0; k <= NV; k++) base.push(sample((k / NV) * Lb))
  for (let pass = 0; pass < 2; pass++)
    base = base.map((p, k) => (k === 0 || k === NV ? p : [(base[k - 1][0] + 2 * p[0] + base[k + 1][0]) / 4, p[1], (base[k - 1][2] + 2 * p[2] + base[k + 1][2]) / 4, p[3]]))
  const M = NS + 1
  const nv = (NV + 1) * M
  const pos = new Float32Array(nv * 3)
  const aU = new Float32Array(nv)
  const aV = new Float32Array(nv)
  const aS = new Float32Array(nv)
  const aB = new Float32Array(nv)
  const aW = new Float32Array(nv)
  const aX = new Float32Array(nv)
  const probe = []
  let o = 0
  let top = -Infinity
  const Hn = Math.max(1e-3, B.Hmax)
  for (let k = 0; k <= NV; k++) {
    const v = k / NV
    const p = base[k]
    const a = base[Math.max(0, k - 1)]
    const b = base[Math.min(NV, k + 1)]
    let tx = b[0] - a[0]
    let tz = b[2] - a[2]
    const tl = Math.hypot(tx, tz) || 1
    tx /= tl
    tz /= tl
    const fx = -tz * B.side
    const fz = tx * B.side
    const hv = Math.max(1e-4, p[3])
    const rel = hv / Hn
    const curl = B.curl * (0.25 + 0.75 * rel ** 1.2)
    const th0 = B.th0 + B.lean * (v - 0.5)
    const ang = []
    for (let i = 0; i <= NS; i++) ang.push(Math.max(B.minAng ?? 0.35, th0 + curl * Math.pow(i / NS, B.cp)))
    const rib = [[0, 0]]
    for (let i = 1; i <= NS; i++) {
      const aa = (ang[i - 1] + ang[i]) / 2
      rib.push([rib[i - 1][0] + (Math.cos(aa) * hv) / NS, rib[i - 1][1] + (Math.sin(aa) * hv) / NS])
    }
    let fold = 0
    for (const f of B.folds) fold += f.a * Math.exp(-(((v - f.v) / f.w) ** 2))
    const ruf = (B.ruf ?? 0) * Hn * Math.sin((2 * Math.PI * v * Lb) / (B.rufW ?? 0.12) + (B.ph ?? 0))
    for (let i = 0; i <= NS; i++) {
      const s = i / NS
      const n = [-Math.sin(ang[i]), Math.cos(ang[i])]
      const d = fold * B.Hmax * s ** 1.6 + ruf * s ** 3
      const px = rib[i][0] + n[0] * d
      const py = rib[i][1] + n[1] * d
      pos[o * 3] = p[0] + fx * px
      pos[o * 3 + 1] = p[1] + py
      pos[o * 3 + 2] = p[2] + fz * px
      aU[o] = s
      aV[o] = v
      aS[o] = hv * (1 - s)
      aB[o] = 1 - smooth(0.03, 0.22, hv * s)
      aW[o] = 1 - smooth(0.05, 0.6, s)
      aX[o] = v * Lb
      top = Math.max(top, p[1] + py)
      o++
    }
    if (k % 3 === 0 || k === NV) {
      const r = Math.max(0.07, (Lb / NV) * 2.2)
      for (const s of [0.35, 0.7, 1]) {
        const i = Math.round(s * NS)
        if (hv * s > 0.06) probe.push([pos[((k * M + i) * 3)], pos[(k * M + i) * 3 + 1], pos[(k * M + i) * 3 + 2], r])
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
  return { pos, index, aU, aV, aS, aB, aW, aX, probe, top, ribs: NV, M, NS, NR: 0, base, Lb }
}

export function sheetGeometry3(m) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(m.pos, 3))
  geo.setAttribute('aU', new THREE.BufferAttribute(m.aU, 1))
  geo.setAttribute('aV', new THREE.BufferAttribute(m.aV, 1))
  geo.setAttribute('aS', new THREE.BufferAttribute(m.aS, 1))
  geo.setAttribute('aB', new THREE.BufferAttribute(m.aB, 1))
  geo.setAttribute('aWarm', new THREE.BufferAttribute(m.aW, 1))
  geo.setAttribute('aX', new THREE.BufferAttribute(m.aX, 1))
  geo.setIndex(m.index)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/* --- Growing a tile ------------------------------------------------------------------------------------------------ */

const R = (rnd, [a, b]) => a + (b - a) * rnd()

/** Clear of the residents (as lib/accretion.js clearOfFeet). */
function clearOf(pts, ctx, P) {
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
 * The sheets a tile grows on reaching a state (`gen` 1 rising tissue, 2 collective, 3 late collective), from its
 * record now; deterministic (the tile's seed). Same contract as lib/accretion.js growTile.
 */
export function growTile3(t, gen, prior, ctx, P = ACCRETION) {
  const { field, ground } = ctx
  const rnd = mulberry32(hash(t, gen, 7331))
  // (Kept as doc 67's seed, so a site's sheets are traced where they were; their surfaces and the new sweeps differ.)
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
      if (top) peaks.push({ x, z, m })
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
  const away = (x, z) => {
    let vx = 0
    let vz = 0
    for (const f of ctx.feet) {
      if (f.ended) continue
      const dx = x - f.x
      const dz = z - f.z
      const d = Math.hypot(dx, dz)
      if (d < 3) {
        vx += (dx / (d || 1)) * (3 - d)
        vz += (dz / (d || 1)) * (3 - d)
      }
    }
    if (Math.hypot(vx, vz) < 0.05) {
      vx = (ctx.drift ?? [0.6, 0.8])[0]
      vz = (ctx.drift ?? [0.6, 0.8])[1]
    }
    const l = Math.hypot(vx, vz) || 1
    return [vx / l, vz / l]
  }
  // The deposit's ridge axis at a point (of eight): where it is most mature within 0.45 m both ways.
  const ridge = (x, z) => {
    let best = 0
    let bm = -1
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI
      const m = field.at(x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45) + field.at(x - Math.cos(a) * 0.45, z - Math.sin(a) * 0.45)
      if (m > bm) {
        bm = m
        best = a
      }
    }
    return best
  }
  // A base traced along the ridge both ways from a point while the record stays above `stop`, turning at most ~60°.
  const trace = (x, z, ang, half, stop) => {
    const run = (sx) => {
      const pts = []
      let px = x
      let pz = z
      let dx = Math.cos(ang) * sx
      let dz = Math.sin(ang) * sx
      const d0x = dx
      const d0z = dz
      for (let s = 0.06; s <= half; s += 0.06) {
        let nx = px + dx * 0.06
        let nz = pz + dz * 0.06
        const lx = -dz
        const lz = dx
        const mp = field.at(nx + lx * 0.08, nz + lz * 0.08)
        const mm = field.at(nx - lx * 0.08, nz - lz * 0.08)
        const sh = clamp((mp - mm) * 0.25, -0.025, 0.025)
        nx += lx * sh
        nz += lz * sh
        const m = field.at(nx, nz)
        if (m < stop) break
        let ex = nx - px
        let ez = nz - pz
        const el = Math.hypot(ex, ez) || 1
        ex /= el
        ez /= el
        let ux = dx * 0.75 + ex * 0.25
        let uz = dz * 0.75 + ez * 0.25
        const ul = Math.hypot(ux, uz) || 1
        ux /= ul
        uz /= ul
        if (ux * d0x + uz * d0z < 0.5) break
        dx = ux
        dz = uz
        px = nx
        pz = nz
        pts.push([px, pz, m])
      }
      return pts
    }
    return [...run(-1).reverse(), [x, z, field.at(x, z)], ...run(1)]
  }
  const others = [...prior.flatMap((b) => b.probeW), ...(ctx.near ?? [])]
  // (A site's own sheets, one family, may stand close and layered; others may not.)
  const collides = (probe, fam) => {
    for (const q of probe)
      for (const o of others) {
        if (fam && o.fam === fam) {
          if (Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < 0.07) return true
          continue
        }
        if (Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < (q[3] + o[3]) * 0.6) return true
      }
    return false
  }
  /**
   * A sheet from a traced world base [[x, z, m]]: its root the base's middle; its heights from the record along it
   * (the stronger it is there, the taller), asymmetric by `asym`, tapering to the ground at both ends.
   */
  const sheet = (bw, o) => {
    if (bw.length < 3) return null
    let L = 0
    for (let i = 1; i < bw.length; i++) L += Math.hypot(bw[i][0] - bw[i - 1][0], bw[i][1] - bw[i - 1][1])
    if (L < (o.minL ?? 0.3)) return null
    o = { ...o, Hmax: Math.min(o.Hmax, (o.hl ?? 1.0) * L) }
    const mid = bw[Math.floor(bw.length / 2)]
    const rootW = o.rootW ?? [mid[0], ground(mid[0], mid[1]) - 0.04, mid[1]]
    const base = bw.map((q) => [q[0] - rootW[0], (o.surfY ? o.surfY(q) : ground(q[0], q[1]) - 0.04) - rootW[1], q[1] - rootW[2]])
    const asym = o.asym ?? R(rnd, [-0.5, 0.5])
    const n = bw.length
    const h = bw.map((q, i) => {
      const v = i / (n - 1)
      const win = Math.sin(Math.PI * clamp(v, 0, 1)) ** (o.win ?? 0.28)
      const rec = 0.35 + 0.65 * smooth(thr - 0.08, thr + 0.32, q[2])
      return o.Hmax * win * rec * (1 + asym * (v - 0.5) * 1.6)
    })
    const hm = Math.max(...h)
    for (let i = 0; i < n; i++) h[i] *= o.Hmax / Math.max(1e-3, hm)
    // Its face: away from the living residents near it.
    const tx = bw[n - 1][0] - bw[0][0]
    const tz = bw[n - 1][1] - bw[0][1]
    const aw = away(mid[0], mid[1])
    const side = o.side ?? ((-tz * aw[0] + tx * aw[1]) * 1 >= 0 ? 1 : -1)
    const nf = 1 + (o.Hmax > 0.55 ? 1 : 0) + (rnd() < 0.3 ? 1 : 0) - (o.Hmax < 0.35 ? 1 : 0)
    const folds = []
    for (let k = 0; k < nf; k++) folds.push({ v: R(rnd, [0.18, 0.82]), w: R(rnd, [0.06, 0.16]), a: (rnd() < 0.5 ? -1 : 1) * R(rnd, [0.05, 0.13]) })
    // (A lip of glass, not a roll: about 1.5–2 cm round on a metre-high sheet.)
    const rim = clamp(o.Hmax * R(rnd, [0.011, 0.016]) + 0.003, 0.005, 0.03)
    return {
      kind: o.kind,
      base,
      h,
      Hmax: o.Hmax,
      side,
      th0: o.th0 ?? R(rnd, [1.15, 1.6]),
      lean: R(rnd, [-0.5, 0.5]),
      curl: o.curl ?? R(rnd, [-1.7, -0.5]),
      cp: R(rnd, [1.3, 2.3]),
      folds,
      // (A rim undulating a little, most at its crest: a few centimetres over 8–16 cm.)
      ruf: o.ruf ?? R(rnd, [0.006, 0.02]),
      rufW: R(rnd, [0.08, 0.16]),
      ph: rnd() * 6.28,
      minAng: o.minAng,
      rim,
      tm: rim * R(rnd, [0.42, 0.6]),
      hue: rnd(),
      rootW,
      bw,
      // (Its general direction: the face across its base.)
      dir: [(-tz * side) / (Math.hypot(tx, tz) || 1), 0, (tx * side) / (Math.hypot(tx, tz) || 1)],
      Lb: L,
      H: o.Hmax,
    }
  }
  const place = (B, m, warm, opts = {}) => {
    if (!B) return null
    let mesh = sheetMesh3(B)
    const cap = P.maxTop2 ?? 2.5
    if (mesh.top > cap) {
      const k = cap / mesh.top
      if (k < 0.5) return null
      B.Hmax *= k
      B.H = B.Hmax
      B.h = B.h.map((v) => v * k)
      B.rim = Math.max(0.006, B.rim * k)
      B.tm *= k
      mesh = sheetMesh3(B)
    }
    const probeW = mesh.probe.map((q) => [q[0] + B.rootW[0], q[1] + B.rootW[1], q[2] + B.rootW[2], q[3]])
    if (!clearOf(probeW, ctx, P)) return null
    const kin = opts.host ?? opts.src
    const fam = kin ? (kin.family ?? kin.id) : null
    if (collides(probeW, fam)) return null
    const id = `${t}.${gen}.${out.length}`
    for (const q of probeW) {
      q.owner = id
      q.fam = fam ?? id
    }
    B.family = fam ?? id
    others.push(...probeW)
    const body = { ...B, id, mesh, probeW, m, warm, gen, thr: opts.thr ?? thr, host: opts.host ?? null, rel: opts.rel ?? null, src: opts.src ?? opts.host ?? null }
    out.push(body)
    return body
  }
  const spaced = (list, p, d) => list.every((q) => q.rel || Math.hypot(q.rootW[0] - p.x, q.rootW[2] - p.z) > d)
  const avgM = (bw) => bw.reduce((s, q) => s + q[2], 0) / bw.length
  // An older sheet's base offset to its face (d > 0) or back (d < 0), trimmed, as a world base re-read from the record.
  const offsetBase = (h, d, trim) => {
    const bw = h.bw
    const n = bw.length
    const i0 = Math.floor(n * trim)
    const i1 = Math.ceil(n * (1 - trim)) - 1
    const res = []
    for (let i = i0; i <= i1; i++) {
      const a = bw[Math.max(0, i - 1)]
      const b = bw[Math.min(n - 1, i + 1)]
      let tx = b[0] - a[0]
      let tz = b[1] - a[1]
      const l = Math.hypot(tx, tz) || 1
      tx /= l
      tz /= l
      const x = bw[i][0] - tz * h.side * d
      const z = bw[i][1] + tx * h.side * d
      res.push([x, z, field.at(x, z)])
    }
    return res
  }

  if (gen === 1) {
    // Rising tissue: one or two sheets along the most consolidated ridges, as tall and long as they are mature.
    const n = 1 + (peaks[0]?.m > 0.5 ? 1 : 0)
    for (const pk of peaks) {
      if (out.length >= n) break
      if (!spaced([...prior, ...out], pk, 0.8)) continue
      const s = smooth(P.rise, P.collective + 0.1, pk.m)
      for (let tries = 0; tries < 4; tries++) {
        const bw = trace(pk.x, pk.z, ridge(pk.x, pk.z) + (rnd() - 0.5) * 0.5, mix(0.38, 0.85, s) * R(rnd, [0.85, 1.2]), thr - 0.12)
        const B = sheet(bw, { kind: 'sheet', Hmax: mix(0.36, 1.0, s) * R(rnd, [0.85, 1.15]), minL: 0.45 })
        if (place(B, pk.m, 0.12 * rnd(), { thr: P.rise + rnd() * 0.05 })) break
      }
    }
    return { bodies: out, peak: peaks[0] ?? null }
  }

  const olds = () => [...prior, ...out].filter((b) => !b.rel && b.kind !== 'peel' && b.Hmax > 0.25)
  // A later member's threshold: within the state's band, but no higher than its place's record now (a little below
  // it), so a member grown shows while its place holds, and sinks back when its record falls under it.
  const memberThr = (h, a, b) => {
    const t0 = thr + a + rnd() * (b - a)
    if (!h) return t0
    const mp = Math.max(field.at(h.rootW[0], h.rootW[2]), ...h.bw.filter((_, i) => i % 3 === 0).map((q) => field.at(q[0], q[1])))
    return clamp(Math.min(t0, mp - 0.05), thr - 0.14, t0)
  }
  const s2 = smooth(P.collective, 1.0, peaks[0]?.m ?? 0)
  // A larger sheet rising behind an older one, re-read from the record; where the site is mature enough, substantial.
  {
    const H = olds().sort((a, b) => b.Hmax * b.Lb - a.Hmax * a.Lb)
    const h = H[0]
    const tries = []
    if (h) {
      for (const d of [-0.32, -0.48, 0.45, 0.62]) {
        const off = offsetBase(h, d * R(rnd, [0.9, 1.1]), 0)
        const mid = off[Math.floor(off.length / 2)]
        if (mid) tries.push(trace(mid[0], mid[1], Math.atan2(off[off.length - 1][1] - off[0][1], off[off.length - 1][0] - off[0][0]), Math.max(0.75, h.Lb * R(rnd, [0.65, 0.9])), thr - 0.15))
      }
    }
    for (const pk of peaks.slice(0, 2)) tries.push(trace(pk.x, pk.z, ridge(pk.x, pk.z), 0.9, thr - 0.15))
    // (The most consolidated of them first.)
    const score = (bw) => (bw && bw.length > 2 ? 0.6 * Math.max(...bw.map((q) => q[2])) + 0.4 * avgM(bw) : -1)
    tries.sort((a, b) => score(b) - score(a))
    for (const bw of tries) {
      if (!bw || bw.length < 3) continue
      // (Its scale from the site's own record: its peak along the base, more than its mean, so only the most
      // consolidated sites rise to a substantial height.)
      const ms = 0.6 * Math.max(...bw.map((q) => q[2])) + 0.4 * avgM(bw)
      const big = gen === 2 ? mix(0.9, 2.4, smooth(0.8, 1.0, ms) ** 1.3) : mix(0.8, 1.7, smooth(0.88, 1.05, ms))
      const B = sheet(bw, { kind: 'tall', Hmax: big * R(rnd, [0.92, 1.06]), side: h ? h.side : undefined, th0: big > 1.4 ? R(rnd, [1.4, 1.65]) : undefined, curl: big > 1.4 ? R(rnd, [-1.6, -0.7]) : R(rnd, [-2.4, -1.1]), minL: 0.6, win: 0.26, hl: 0.95, minAng: 0.25 })
      if (place(B, ms, 0.55 + 0.45 * rnd(), { thr: memberThr(h, 0.0, 0.03), src: h ?? null })) break
    }
  }
  // Layers nested before an older sheet's face, each lower and shorter, sharing its curve: the site layered in depth.
  let layered = 0
  for (const h of olds().sort((a, b) => b.Hmax - a.Hmax)) {
    if (h.nested || layered >= 2 || h.Hmax < 0.35) continue
    let d = 0
    let k = h.Hmax
    for (let j = 0; j < (h.Hmax > 0.7 ? 2 : 1); j++) {
      d += R(rnd, [0.13, 0.22])
      k *= R(rnd, [0.55, 0.72])
      if (k < 0.3) break
      const bw = offsetBase(h, d, R(rnd, [0.1, 0.25]) + 0.06 * j)
      const B = sheet(bw, { kind: 'echo', Hmax: k, side: h.side, minL: 0.25, curl: R(rnd, [-1.4, -0.5]) })
      if (!place(B, h.m, Math.min(1, h.warm * 0.8 + 0.1), { thr: memberThr(h, 0.02 + 0.02 * j, 0.06 + 0.02 * j), src: h })) break
      h.nested = true
    }
    if (h.nested) layered++
  }
  // A long low sweep along the deposit, where the site's record runs far: lateral extension, tapering at both ends.
  if (rnd() < (gen === 2 ? 0.85 : 0.5) && peaks[0]) {
    const fam = olds().sort((a, b) => b.Hmax - a.Hmax)[0] ?? null
    const spots = [...peaks.slice(0, 3), ...(fam ? [{ x: fam.bw[0][0], z: fam.bw[0][1] }, { x: fam.bw[fam.bw.length - 1][0], z: fam.bw[fam.bw.length - 1][1] }] : [])]
    for (let k = 0; k < spots.length; k++) {
      const pk = spots[k]
      const bw = trace(pk.x, pk.z, ridge(pk.x, pk.z) + (rnd() - 0.5) * 0.3, R(rnd, [0.8, 1.4]), thr - 0.3)
      const B = sheet(bw, { kind: 'lateral', Hmax: R(rnd, [0.3, 0.55]) * (0.85 + 0.4 * s2), th0: R(rnd, [0.95, 1.25]), curl: R(rnd, [-0.6, -0.15]), minL: 0.7, win: 0.8, asym: R(rnd, [-0.6, 0.6]), minAng: 0.5, ruf: R(rnd, [0.01, 0.025]), hl: 0.8 })
      if (place(B, avgM(bw), 0.2 + 0.4 * rnd(), { thr: memberThr(fam, 0.0, 0.05), src: fam })) break
    }
  }
  // One continuing along the ridge beyond an older one's end, where the record carries on.
  for (const h of olds()) {
    if (rnd() < 0.5 || h.continued) continue
    const end = rnd() < 0.5 ? 0 : h.bw.length - 1
    const e = h.bw[end]
    const pr = h.bw[end === 0 ? 1 : end - 1]
    const ang = Math.atan2(e[1] - pr[1], e[0] - pr[0])
    const sx = e[0] + Math.cos(ang) * 0.35
    const sz = e[1] + Math.sin(ang) * 0.35
    if (field.at(sx, sz) < thr - 0.15) continue
    const bw = trace(sx, sz, ang, R(rnd, [0.35, 0.6]), thr - 0.15)
    const B = sheet(bw, { kind: 'cont', Hmax: h.Hmax * R(rnd, [0.55, 0.85]), minL: 0.35 })
    if (place(B, avgM(bw), h.warm * 0.7, { thr: memberThr(h, 0.01, 0.05), src: h })) {
      h.continued = true
      break
    }
  }
  // Folds peeling from an older sheet's face: rooted along a short line on it, leaning out from it.
  const nP = gen === 2 ? 1 + Math.floor(2 * s2) : 1 + Math.floor(1.5 * s2)
  for (let k = 0, tries = 0; k < nP && tries < nP * 5; tries++) {
    const H = olds().filter((b) => b.Hmax > 0.5)
    if (!H.length) break
    const h = H[Math.floor(rnd() * H.length)]
    const { pos, M, NS, ribs } = h.mesh
    const ka = Math.round(R(rnd, [0.15, 0.6]) * ribs)
    const kb = Math.min(ribs, ka + Math.round(R(rnd, [0.12, 0.3]) * ribs))
    const i = Math.round(R(rnd, [0.3, 0.55]) * NS)
    // (From its face side, mostly, or from its other side.)
    const front = rnd() < 0.65
    const line = []
    for (let k2 = ka; k2 <= kb; k2++) {
      const q = k2 * M + i
      line.push([pos[q * 3] + h.rootW[0], pos[q * 3 + 1] + h.rootW[1], pos[q * 3 + 2] + h.rootW[2]])
    }
    if (line.length < 3) continue
    const rootW = line[Math.floor(line.length / 2)]
    const bw = line.map((q) => [q[0], q[2], h.m])
    const fy = new Map(line.map((q) => [q[0] + ',' + q[2], q[1]]))
    const B = sheet(bw, {
      ruf: 0.004,
      kind: 'peel',
      Hmax: h.Hmax * R(rnd, [0.22, 0.38]),
      rootW,
      surfY: (q) => fy.get(q[0] + ',' + q[1]) ?? rootW[1],
      side: front ? h.side : -h.side,
      th0: R(rnd, [0.8, 1.15]),
      curl: R(rnd, [-1.2, -0.4]),
      asym: R(rnd, [-0.7, 0.7]),
      minL: 0.12,
    })
    if (!B) continue
    const rel = [rootW[0] - h.rootW[0], rootW[1] - h.rootW[1], rootW[2] - h.rootW[2]]
    if (place(B, h.m, h.warm * R(rnd, [0.2, 0.5]), { thr: memberThr(h, 0.04, 0.09), host: h, rel })) k++
  }
  return { bodies: out, peak: peaks[0] ?? null }
}

/** A sheet's collar: the mineral ridge along its (curved) base. */
export function collarOf3(b) {
  // (Its ridge: the ground's strata mounded along its base, high enough to read as rising into it.)
  const s = clamp(b.Hmax / 1.2, 0.25, 1)
  const pts = []
  const n = b.bw.length
  // (Its points every few centimetres along the base, interpolated: one continuous ridge, not a row of bumps.)
  for (let i = 0; i < n; i++) {
    const v = i / Math.max(1, n - 1)
    const p = b.bw[i]
    const q = b.bw[Math.min(n - 1, i + 1)]
    pts.push([p[0], p[1], Math.sin(Math.PI * v) ** 0.5])
    if (i < n - 1) pts.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.sin(Math.PI * (v + 0.5 / Math.max(1, n - 1))) ** 0.5])
  }
  return { pts, sg: 0.09 + 0.07 * s, H: 0.05 + 0.08 * s, g: 0, body: b, x: b.rootW[0], z: b.rootW[2] }
}
