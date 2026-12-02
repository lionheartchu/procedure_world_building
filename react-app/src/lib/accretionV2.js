import * as THREE from 'three'
import { fbm, makeSimplex2, mulberry32 } from './noise'
import { ACCRETION, hash, smooth } from './accretion'

/**
 * Accreted Habitat, second candidate (docs/67-accreted-habitat-refined.md): the same record, field, tiles and live
 * response as lib/accretion.js (doc 66), with a revised growth grammar and skin. SPECULATIVE as a form; read only.
 *
 *   - A sheet's base is traced along its deposit's ridge (where the record is most consolidated, as it runs), so it
 *     curves as the deposit does; its height along the base follows the record there (taller where more
 *     consolidated); it curls most where it is tallest, and carries one or two soft folds of its own. Continuous and
 *     asymmetric from the record, not a repeated lobe.
 *   - Later generations relate to older sheets: a larger one rising behind an older one's back (where the record
 *     supports it, to a substantial height), a smaller one nested before its face, one continuing along the ridge
 *     beyond its end, and smaller folds peeling from its face. A mature site is organised round its older sheets,
 *     not filled with more separate bodies.
 *   - The skin: a mineral crust with grain, fine strata only on its flanks, a granular edge, and low swellings where
 *     most consolidated; its collars follow each sheet's curved base.
 */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t

/* --- Skin ------------------------------------------------------------------------------------------------------------ */

export function buildSkin2(field, t, ground, seed) {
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
      // (World-anchored: the record warped at two scales; patchiness; nodules.)
      aN[k * 4] = fbm(s1, x * 1.05 + 31.7, z * 1.05 - 12.3, 3)
      aN[k * 4 + 1] = fbm(s2, x * 3.7, z * 3.7, 2)
      aN[k * 4 + 2] = fbm(s3, x * 0.7 - 7.1, z * 0.7 + 3.3, 2)
      aN[k * 4 + 3] = fbm(s1, x * 7.5 - 3.9, z * 7.5 + 8.1, 2)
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
  geo.setAttribute('aN', new THREE.BufferAttribute(aN, 4))
  geo.setIndex(index)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, g[Math.floor(n / 2)], (z0 + z1) / 2), (x1 - x0) * 0.85)
  geo.userData = { nx, nz, h, g }
  return geo
}

/** A collar along a sheet's base: its height at full growth at a point (m). */
export function collarAt2(c, x, z) {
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

/**
 * The crust from the live maturity: thicker as it consolidates (to about 3.5 cm), low swellings and nodules where most
 * consolidated, thin and broken toward its edge (the edge itself granular in the shader, not outlined); collars along
 * the sheets' bases.
 */
export function updateSkin2(geo, field, P = ACCRETION, collars = []) {
  const { nx, nz, h, g } = geo.userData
  const pos = geo.attributes.position.array
  const aT = geo.attributes.aT.array
  const aM = geo.attributes.aM.array
  const aN = geo.attributes.aN.array
  for (let k = 0; k < nx * nz; k++) {
    const x = pos[k * 3]
    const z = pos[k * 3 + 2]
    const m0 = 0.55 * field.skinAt(x, z) + 0.45 * field.at(x, z)
    const n1 = aN[k * 4]
    const n2 = aN[k * 4 + 1]
    const patch = aN[k * 4 + 2]
    const nod = aN[k * 4 + 3]
    let mw = (m0 * (0.82 + 0.5 * n1) + 0.05 * n2) * mix(0.6, 1, smooth(-0.3, 0.15, patch))
    let mound = 0
    for (const c of collars) {
      if (c.g <= 0.001) continue
      const hm = collarAt2(c, x, z) * c.g
      if (hm > mound) mound = hm
    }
    if (mound > 0.001) mw = Math.max(mw, P.skin + 0.04 + 0.5 * clamp(mound / 0.06, 0, 1))
    const e0 = P.skin
    // Thin at first (a film of grain), then a crust; swellings and nodules only where consolidated.
    const a0 = smooth(e0 - 0.02, e0 + 0.12, mw)
    let th = 0
    if (a0 > 0) {
      const deep = smooth(e0 + 0.1, e0 + 0.65, mw)
      th = 0.004 * a0 + 0.02 * deep ** 0.9 + 0.012 * deep * (0.5 + 0.5 * nod) + 0.008 * deep * Math.max(0, n2)
    }
    th += mound
    aT[k] = th
    aM[k] = mw
    pos[k * 3 + 1] = g[k] - 0.03 + (th > 0.0005 ? th + 0.027 : 0)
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
}

/* --- Sheets ----------------------------------------------------------------------------------------------------------- */

const PALETTE = {
  pearl: new THREE.Color('#E8E4F3'),
  ice: new THREE.Color('#CFDFF6'),
  lav: new THREE.Color('#D3C8EF'),
  pink: new THREE.Color('#ECD6EA'),
  crest: new THREE.Color('#F2F0FA'),
}

/**
 * A sheet: from a base (local points [x, y, z], y the surface it rises from) its rib rises in the vertical plane of
 * its face, leaning `th0` and curling `curl` (most where it is tallest), to a crest closed by a rolled lip; its height
 * along the base `h` (per base point, already the record's profile), so it returns to the surface at both ends. A
 * solid: back face, lip, front face; open only below its base. Folds: soft bulges along the base, growing toward the
 * crest. Vertex colours: the cool palette (warmth is drawn live by the material); aTh: thickness (0..1); aWarm: where a
 * mature body holds its warmth (its lower part).
 */
export function sheetMesh2(B) {
  // Resample the base by length, smoothed.
  const src = B.base
  const cum = [0]
  for (let i = 1; i < src.length; i++) cum.push(cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][2] - src[i - 1][2]))
  const Lb = Math.max(0.05, cum[cum.length - 1])
  const NV = Math.round(clamp(Lb / 0.045, 10, 64))
  const NS = Math.round(clamp(B.Hmax / 0.04, 8, 46))
  const NR = B.Hmax > 0.6 ? 7 : 5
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
  const M = 2 * (NS + 1) + NR
  const nv = (NV + 1) * M
  const pos = new Float32Array(nv * 3)
  const col = new Float32Array(nv * 3)
  const aU = new Float32Array(nv)
  const aTh = new Float32Array(nv)
  const aW = new Float32Array(nv)
  const probe = []
  const faces = []
  let o = 0
  const c0 = new THREE.Color()
  const c1 = new THREE.Color()
  const put = (p, u, th, rimness, v) => {
    pos[o * 3] = p[0]
    pos[o * 3 + 1] = p[1]
    pos[o * 3 + 2] = p[2]
    aU[o] = u
    aTh[o] = th
    // (The cool palette: the body's own hue, varying slowly along it; paler toward its crest and in its lip.)
    const hv = B.hue + 0.18 * Math.sin(v * 3.1 + B.hue * 6.0)
    c0.copy(hv < 0.33 ? PALETTE.ice : hv < 0.66 ? PALETTE.lav : PALETTE.pearl)
    c1.copy(hv < 0.33 ? PALETTE.lav : hv < 0.66 ? PALETTE.pearl : PALETTE.pink)
    c0.lerp(c1, (hv * 3) % 1)
    c0.lerp(PALETTE.crest, smooth(0.6, 1, u) * 0.6 + 0.3 * rimness)
    col[o * 3] = c0.r
    col[o * 3 + 1] = c0.g
    col[o * 3 + 2] = c0.b
    aW[o] = 1 - smooth(0.05, 0.6, u)
    o++
  }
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
    faces.push([fx, fz])
    const hv = Math.max(1e-4, p[3])
    const rel = hv / Hn
    const curl = B.curl * (0.25 + 0.75 * rel ** 1.2)
    const th0 = B.th0 + B.lean * (v - 0.5)
    const rim = B.rim * mix(0.35, 1, rel)
    // (Its crest turns over, but never down flat onto the ground: from above, a flat glass reads as a pale slug.)
    const ang = []
    for (let i = 0; i <= NS; i++) ang.push(Math.max(B.minAng ?? 0.35, th0 + curl * Math.pow(i / NS, B.cp)))
    const rib = [[0, 0]]
    for (let i = 1; i <= NS; i++) {
      const aa = (ang[i - 1] + ang[i]) / 2
      rib.push([rib[i - 1][0] + (Math.cos(aa) * hv) / NS, rib[i - 1][1] + (Math.sin(aa) * hv) / NS])
    }
    // Folds: bulges along the base growing toward the crest, along the sheet's normal.
    let fold = 0
    for (const f of B.folds) fold += f.a * Math.exp(-(((v - f.v) / f.w) ** 2))
    const P3 = (px, py) => [p[0] + fx * px, p[1] + py, p[2] + fz * px]
    const tk = (i) => {
      const s = i / NS
      return B.tm * mix(1.7, 0.7, smooth(0, 0.6, s)) * mix(0.6, 1, rel) + (2 * rim - B.tm) * smooth(0.74, 1, s)
    }
    const nrm = (i) => [-Math.sin(ang[i]), Math.cos(ang[i])]
    const off = (i) => {
      const s = i / NS
      return fold * B.Hmax * s ** 1.6
    }
    const tmax = 2 * B.rim
    for (let i = 0; i <= NS; i++) {
      const n = nrm(i)
      const t = tk(i)
      const d = off(i) - t / 2
      put(P3(rib[i][0] + n[0] * d, rib[i][1] + n[1] * d), i / NS, t / tmax, smooth(0.8, 1, i / NS), v)
    }
    {
      const c = rib[NS]
      const n = nrm(NS)
      const T = [Math.cos(ang[NS]), Math.sin(ang[NS])]
      const dc = off(NS)
      for (let j = 1; j <= NR; j++) {
        const al = (Math.PI * j) / (NR + 1)
        put(P3(c[0] + n[0] * dc + rim * (-Math.cos(al) * n[0] + Math.sin(al) * T[0]), c[1] + n[1] * dc + rim * (-Math.cos(al) * n[1] + Math.sin(al) * T[1])), 1, (2 * rim) / tmax, 1, v)
      }
    }
    for (let i = NS; i >= 0; i--) {
      const n = nrm(i)
      const t = tk(i)
      const d = off(i) + t / 2
      put(P3(rib[i][0] + n[0] * d, rib[i][1] + n[1] * d), i / NS, t / tmax, smooth(0.8, 1, i / NS), v)
    }
    for (let i = 0; i <= NS; i++) top = Math.max(top, p[1] + rib[i][1])
    if (k % 3 === 0 || k === NV) {
      const r = Math.max(0.07, (Lb / NV) * 2.2)
      for (const s of [0.35, 0.7, 1]) {
        const i = Math.round(s * NS)
        if (hv * s > 0.06) {
          const n = nrm(i)
          const d = off(i)
          probe.push([...P3(rib[i][0] + n[0] * d, rib[i][1] + n[1] * d), r])
        }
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
  // (Ring layout: indices 0..NS its face side (+face) base to crest, then the lip, then its other side crest to base.)
  return { pos, col, index, aU, aTh, aW, probe, top, ribs: NV, M, NS, NR, faces, base, Lb }
}

export function sheetGeometry2(m) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(m.pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(m.col, 3))
  geo.setAttribute('aU', new THREE.BufferAttribute(m.aU, 1))
  geo.setAttribute('aTh', new THREE.BufferAttribute(m.aTh, 1))
  geo.setAttribute('aWarm', new THREE.BufferAttribute(m.aW, 1))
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
export function growTile2(t, gen, prior, ctx, P = ACCRETION) {
  const { field, ground } = ctx
  const rnd = mulberry32(hash(t, gen, 7331))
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
    o = { ...o, Hmax: Math.min(o.Hmax, (o.hl ?? 1.5) * L) }
    const mid = bw[Math.floor(bw.length / 2)]
    const rootW = o.rootW ?? [mid[0], ground(mid[0], mid[1]) - 0.04, mid[1]]
    const base = bw.map((q) => [q[0] - rootW[0], (o.surfY ? o.surfY(q) : ground(q[0], q[1]) - 0.04) - rootW[1], q[1] - rootW[2]])
    const asym = o.asym ?? R(rnd, [-0.5, 0.5])
    const n = bw.length
    const h = bw.map((q, i) => {
      const v = i / (n - 1)
      const win = Math.sin(Math.PI * clamp(v, 0, 1)) ** (o.win ?? 0.38)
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
      curl: o.curl ?? R(rnd, [-2.3, -0.7]),
      cp: R(rnd, [1.3, 2.3]),
      folds,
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
    let mesh = sheetMesh2(B)
    const cap = P.maxTop2 ?? 2.5
    if (mesh.top > cap) {
      const k = cap / mesh.top
      if (k < 0.5) return null
      B.Hmax *= k
      B.H = B.Hmax
      B.h = B.h.map((v) => v * k)
      B.rim = Math.max(0.006, B.rim * k)
      B.tm *= k
      mesh = sheetMesh2(B)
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
      const B = sheet(bw, { kind: 'tall', Hmax: big * R(rnd, [0.92, 1.06]), side: h ? h.side : undefined, th0: big > 1.4 ? R(rnd, [1.4, 1.65]) : undefined, curl: big > 1.4 ? R(rnd, [-1.6, -0.7]) : R(rnd, [-2.4, -1.1]), minL: 0.6, win: 0.32, hl: 1.2, minAng: 0.25 })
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
    const { pos, M, NS, NR, ribs } = h.mesh
    const ka = Math.round(R(rnd, [0.15, 0.6]) * ribs)
    const kb = Math.min(ribs, ka + Math.round(R(rnd, [0.12, 0.3]) * ribs))
    const i = Math.round(R(rnd, [0.3, 0.55]) * NS)
    // (From its face side, mostly, or from its other side.)
    const front = rnd() < 0.65
    const line = []
    for (let k2 = ka; k2 <= kb; k2++) {
      const q = front ? k2 * M + i : k2 * M + (NS + 1) + NR + (NS - i)
      line.push([pos[q * 3] + h.rootW[0], pos[q * 3 + 1] + h.rootW[1], pos[q * 3 + 2] + h.rootW[2]])
    }
    if (line.length < 3) continue
    const rootW = line[Math.floor(line.length / 2)]
    const bw = line.map((q) => [q[0], q[2], h.m])
    const fy = new Map(line.map((q) => [q[0] + ',' + q[2], q[1]]))
    const B = sheet(bw, {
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
export function collarOf2(b) {
  const s = clamp(b.Hmax / 1.4, 0.2, 1)
  const pts = []
  const n = b.bw.length
  for (let i = 0; i < n; i += 2) {
    const v = i / Math.max(1, n - 1)
    pts.push([b.bw[i][0], b.bw[i][1], Math.sin(Math.PI * v) ** 0.5])
  }
  return { pts, sg: 0.08 + 0.07 * s, H: 0.022 + 0.04 * s, g: 0, body: b, x: b.rootW[0], z: b.rootW[2] }
}
