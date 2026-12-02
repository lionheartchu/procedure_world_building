import * as THREE from 'three'
import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, curveWith } from './armature'
import { createSheet, pin, refineSheet, sheetNormals, smoothSheet, solveSheet } from './sheetSolver'

/**
 * C01 grown (docs/59-core-grown.md): the Core grown by the Habitat's own membrane grammar (Study 28K's grown sheet,
 * lib/sheetSolver.js: position-based dynamics, growth as rest lengths lengthening), at the scale of a long history,
 * and drawn with the residents' own film material (as the Habitat's grown 02 landmarks are: `Formation`).
 * SPECULATIVE; nothing in the simulation makes or reads it.
 *
 * Each course (authored here, or from the record) is a broad sheet laid along it, held where it rises from the
 * ground and at a few points along its middle (where older tissue carries it), nearly weightless (the air holds it),
 * and grown: its tissue lengthens and widens as much as it is mature, its margins more than its middle, so it
 * buckles into broad saddles and folds of its own, more and deeper where it is older; where it is most mature, a
 * growth centre swells it (a lobe). Its folds are kept from passing through one another (self-contact), so what
 * accumulates lies over itself. Where it is mature, newer tissue grows out of its margin and curls back under it (a
 * second layer, as the 02 landmark's), and its old parts are doubled (a second skin). As the residents': dense and
 * anchored where old, thin, wide and open where young, its free edges lit.
 * Out: `forms` ([{ geometry: THREE.BufferGeometry in the film layout, look }], drawn by Habitat's `Formation`), met,
 * stats.
 */

const UP = [0, 1, 0]
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
// (v turned by angle a about the unit axis k.)
const rot = (v, k, a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const kv = cross(k, v)
  const kd = dot(k, v) * (1 - c)
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]
}
// A free end, rounded: 0 at the end, 1 beyond `len`.
const tip = (d, len) => (d >= len ? 1 : Math.sin((Math.PI / 2) * Math.max(0, d / len)) ** 0.75)
/** Geometries in the film layout, merged into one (one draw). */
function mergeGeos(list) {
  const names = ['position', 'normal', 'uv', 'aAnchor', 'aBirth', 'aLook', 'aEdge', 'aSway']
  const out = Object.fromEntries(names.map((n) => [n, []]))
  const index = []
  let base = 0
  for (const g of list) {
    for (const n of names) {
      const a = g.attributes[n].array
      for (let i = 0; i < a.length; i++) out[n].push(a[i])
    }
    const idx = g.index.array
    for (let i = 0; i < idx.length; i++) index.push(idx[i] + base)
    base += g.attributes.position.count
    g.dispose()
  }
  const geo = new THREE.BufferGeometry()
  const size = { position: 3, normal: 3, uv: 2, aAnchor: 3, aBirth: 2, aLook: 4, aEdge: 1, aSway: 1 }
  for (const n of names) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[n]), size[n]))
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/**
 * Accreted Habitat (docs/65-accreted-habitat.md): the fields over its sites, from what the lifecycles record. `input.field`
 * = { res, size, R, C } (every colony's residue and matter-time, summed); `input.residents` the living feet.
 */
function habitatField(P, input, floorAt) {
  const { res, size, R, C } = input.field
  const cell = size / res
  const near = Math.max(1, Math.round((P.near ?? 0.5) / cell))
  const cref = P.cref ?? 200
  const hold = P.hold ?? 1800
  const idx = (x, z) => [Math.round((x / size + 0.5) * res - 0.5), Math.round((z / size + 0.5) * res - 0.5)]
  const sumNear = (G, x, z) => {
    const [i0, j0] = idx(x, z)
    let v = 0
    for (let j = j0 - near; j <= j0 + near; j++)
      for (let i = i0 - near; i <= i0 + near; i++) if (i >= 0 && j >= 0 && i < res && j < res) v += G[j * res + i]
    return v
  }
  // (Only the feet near the sites matter here.)
  const feet = input.residents.filter((f) => (P.sites ?? []).some((S) => Math.hypot(f.x - S.x, f.z - S.z) < S.r + 2))
  const ringW = (d) => {
    const [a, b] = P.ringAt ?? [0.7, 1.25]
    return Math.min(1, Math.max(0, Math.min((d - (a - 0.15)) / 0.15, ((b + 0.2) - d) / 0.2)))
  }
  const inSite = (x, z) => (P.sites ?? []).reduce((m, S) => Math.max(m, 1 - Math.max(0, Math.min(1, (Math.hypot(x - S.x, z - S.z) - S.r) / 1.0))), 0)
  const potAt = (x, z) => {
    const site = inSite(x, z)
    if (site <= 0) return 0
    let ring = 0
    for (const f of feet) ring += ringW(Math.hypot(x - f.x, z - f.z))
    return Math.min(1, ((sumNear(R, x, z) * hold) / cref + (P.ring ?? 0.5) * ring) * site)
  }
  const liveAt = (x, z) => ((P.rate ?? 1) * sumNear(C, x, z)) / cref
  const cells = []
  let total = 0
  for (const S of P.sites ?? [])
    for (let z = S.z - S.r; z <= S.z + S.r; z += cell)
      for (let x = S.x - S.r; x <= S.x + S.r; x += cell) {
        const pot = potAt(x, z)
        if (pot < (P.potMin ?? 0.08)) continue
        const w = Math.pow(pot, P.potPower ?? 2)
        cells.push({ x, z, pot, w })
        total += w
      }
  const flow = P.flow ? [P.flow[0], 0, P.flow[1]] : [0, 0, 0]
  const dirAt = (x, z) => {
    const e = 0.3
    const gx = potAt(x + e, z) - potAt(x - e, z)
    const gz = potAt(x, z + e) - potAt(x, z - e)
    let nf = null
    let nd = Infinity
    for (const f of feet) {
      const d = Math.hypot(x - f.x, z - f.z)
      if (d < nd) {
        nd = d
        nf = f
      }
    }
    const away = nf && nd > 1e-3 ? [(x - nf.x) / nd, 0, (z - nf.z) / nd] : [0, 0, 0]
    const gl = Math.hypot(gx, gz) || 1
    const v = [
      flow[0] * (P.wFlow ?? 0.6) + (gx / gl) * (P.wGrad ?? 0.6) + away[0] * (P.wAway ?? 0.4),
      0,
      flow[2] * (P.wFlow ?? 0.6) + (gz / gl) * (P.wGrad ?? 0.6) + away[2] * (P.wAway ?? 0.4),
    ]
    const l = Math.hypot(v[0], v[2]) || 1
    return [v[0] / l, 0, v[2] / l]
  }
  // (No sheet within `clear` m of a living resident's foot below `clearH` above the ground: its body is there.)
  const crowds = (sheet) => {
    const x = sheet.x
    for (let n = 0; n < x.length; n += 3) {
      const hg = x[n + 1] - floorAt(x[n], x[n + 2])
      if (hg > (P.clearH ?? 2.4)) continue
      for (const f of feet) if (Math.hypot(x[n] - f.x, x[n + 2] - f.z) < (P.clear ?? 0.8)) return true
    }
    return false
  }
  // (`streams`: courses traced through each site's most consolidated places along the way its deposit lies (the drift,
  // bent toward richer deposit), on the ground where young and rising where consolidated, so the sheets laid along them
  // are related, not radial or round each resident.)
  const courses = []
  const feetNear = (x, z) => feet.reduce((m, f) => Math.min(m, Math.hypot(x - f.x, z - f.z)), Infinity)
  const SS = P.streams
  if (SS) {
    const cdir = (x, z) => {
      const e = 0.3
      const gx = potAt(x + e, z) - potAt(x - e, z)
      const gz = potAt(x, z + e) - potAt(x, z - e)
      const gl = Math.hypot(gx, gz) || 1
      const v = [flow[0] * (SS.wFlow ?? 1) + (gx / gl) * (SS.wGrad ?? 0.3), flow[2] * (SS.wFlow ?? 1) + (gz / gl) * (SS.wGrad ?? 0.3)]
      const l = Math.hypot(v[0], v[1]) || 1
      return [v[0] / l, v[1] / l]
    }
    let n = 0
    for (const S of P.sites ?? []) {
      const cand = cells.filter((q) => Math.hypot(q.x - S.x, q.z - S.z) <= S.r).sort((a, b) => b.pot - a.pot)
      const seeds = []
      for (const q of cand) {
        if (q.pot < (SS.from ?? 0.3) || seeds.length >= (SS.perSite ?? 5)) break
        if (seeds.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < (SS.spacing ?? 1.0))) continue
        if (feetNear(q.x, q.z) < (SS.clear ?? 0.85)) continue
        seeds.push(q)
      }
      for (const q of seeds) {
        const trace = (sgn) => {
          const out = []
          let x = q.x
          let z = q.z
          for (let k = 0; k < (SS.steps ?? 24); k++) {
            const d = cdir(x, z)
            x += sgn * d[0] * 0.15
            z += sgn * d[1] * 0.15
            const pot = potAt(x, z)
            if (pot < (SS.end ?? 0.12) || feetNear(x, z) < (SS.clear ?? 0.85)) break
            out.push([x, z, pot])
          }
          return out
        }
        const line = [...trace(-1).reverse(), [q.x, q.z, q.pot], ...trace(1)]
        const pts = []
        for (let k = 0; k < line.length; k += 3) {
          const [x, z, pot] = line[k]
          pts.push([x, (SS.lift ?? 1) * Math.pow(pot, SS.liftPow ?? 2), z, (SS.hw ?? 0.4) * (0.6 + 0.4 * pot), (SS.bank ?? 0.5) * pot])
        }
        if (pts.length >= 3) courses.push({ id: `S${n++}`, strands: SS.strands ?? 2, minH: 0, pts })
      }
    }
  }
  return { P, cell, cells, total, potAt, liveAt, dirAt, crowds, courses }
}

/**
 * Accreted Habitat, live: each sheet as developed as the maturity at its source says (`liveAt(x, z)`), over `w` past
 * its threshold, from its source to its free end (`unfold`); written into the films' aBirth (their uGrowth stays 1:
 * smoothstep(1 − s, 2 − s, 1) = smoothstep(0, 1, s)). Receding when the maturity falls.
 */
export function revealAccreted(forms, liveAt, P) {
  const w = P.w ?? 0.25
  const U = P.unfold ?? 0.6
  for (const f of forms) {
    const E = f.geometry.userData.elements
    if (!E) continue
    const attr = f.geometry.attributes.aBirth
    const b = attr.array
    for (const e of E) {
      const s = Math.min(1, Math.max(0, (liveAt(e.anchor[0], e.anchor[2]) - e.thr) / w))
      for (let k = 0; k < e.count; k++) {
        const sv = Math.min(1, Math.max(0, s * (1 + U) - e.u[k] * U))
        b[(e.start + k) * 2] = 1 - sv
        b[(e.start + k) * 2 + 1] = 1
      }
    }
    attr.needsUpdate = true
  }
}

export function buildGrown(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 13)
  const n2 = makeSimplex2((P.seed ?? 13) + 5)
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { sheets: 0, layers: 0, skins: 0, vertices: 0, dropped: 0, ms: 0 }
  const t0 = Date.now()
  const forms = []

  // --- Maturity: c01acc's volumes as an envelope (authored), or the record (P.historyMaturity).
  const env = (P.volumes ?? []).map((spec) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4], q[5] ?? 1]),
      0.25,
    )
    return { ax: pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]]), vals }
  })
  const envAt = (p) => {
    let m = 0
    for (const V of env)
      for (let i = 0; i < V.ax.length; i++) {
        const [rH, rV, dn] = V.vals[i]
        const d = sub(p, V.ax[i])
        const r = Math.hypot(Math.hypot(d[0], d[2]) / (rH + 0.6), d[1] / (rV + 0.6))
        if (r < 1.6) m = Math.max(m, dn * (1 - smoothstep(0.7, 1.6, r)))
      }
    return m
  }

  // --- Or maturity from the pre-arrival record (`historyMaturity`, read only): the matter that settled within
  // `radius` of a point, weighted by how long ago, against the most anywhere along the courses (×`years`, a declared
  // extrapolation).
  const HM = P.historyMaturity && input.history ? P.historyMaturity : null
  const histAt = HM
    ? (p) => {
        const rec = input.history
        const span = Math.max(1, rec.span)
        const rad = HM.radius ?? 2.4
        let v = 0
        for (const f of rec.films) {
          const d = Math.min(Math.hypot(f.p[0] - p[0], f.p[2] - p[2]), Math.hypot(f.r[0] - p[0], f.r[1] - p[2]))
          // (With `abs`, how long it has lain there in seconds, fully developed after `matureAge`, so a longer record
          // counts its older matter as more developed; otherwise as a share of the record's own span.)
          const age = HM.abs ? clamp(-f.ts / (HM.matureAge ?? 900), 0, 1) : clamp(-f.ts / span, 0, 1)
          if (d < rad) v += f.matter * (0.4 + 0.6 * age) * (1 - d / rad) ** 2
        }
        return v
      }
    : null
  let histTop = 0
  if (HM)
    for (const spec of P.courses ?? []) for (const q of spec.pts) histTop = Math.max(histTop, histAt([q[0], 0, q[2]]))
  // (`ref`: a fixed calibration instead of this record's own most, so records can be compared: authored, the value
  // b03final's 900 s record gives.)
  if (HM?.ref) {
    stats.histOwn = +histTop.toFixed(4)
    histTop = HM.ref
  }

  // --- A course: spine, widths, banks, maturity along it.
  const courseOf = (spec) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4] ?? 0]),
      0.05,
    )
    const grounded = spec.pts[0][1] <= 0.01
    const landed = spec.pts[spec.pts.length - 1][1] <= 0.01
    const s = [0]
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + length(sub(pts[i], pts[i - 1])))
    const L = s[s.length - 1]
    // Where it meets the ground it lies along it first (its source, broad, as the residents' frills run along the
    // ground before they rise), then rises.
    const peel = P.peel ?? 2.2
    const hw = vals.map((v) => v[0])
    const sp = pts.map((p, i) => {
      let k = 1
      if (grounded) k *= smoothstep(peel * 0.35, peel * 1.5, s[i])
      if (landed) k *= smoothstep(peel * 0.35, peel * 1.5, L - s[i])
      const near = Math.max(grounded ? 1 - smoothstep(0, peel * 1.4, s[i]) : 0, landed ? 1 - smoothstep(0, peel * 1.4, L - s[i]) : 0)
      hw[i] = Math.max(hw[i], (P.sourceW ?? 0.95) * near)
      return [p[0], floorAt(p[0], p[2]) + p[1] * k + 0.02, p[2]]
    })
    return { id: spec.id, sp, s, L, hw, bank: vals.map((v, i) => v[1] * (1 - 0.8 * Math.max(grounded ? 1 - smoothstep(0, peel * 1.4, s[i]) : 0, landed ? 1 - smoothstep(0, peel * 1.4, L - s[i]) : 0))), grounded, landed }
  }
  const sampleAt = (C, t) => {
    let i = 0
    while (i < C.s.length - 2 && C.s[i + 1] < t) i++
    const u = clamp((t - C.s[i]) / Math.max(1e-6, C.s[i + 1] - C.s[i]), 0, 1)
    return { p: [0, 1, 2].map((k) => mix(C.sp[i][k], C.sp[i + 1][k], u)), hw: mix(C.hw[i], C.hw[i + 1], u), bank: mix(C.bank[i], C.bank[i + 1], u) }
  }

  /** The sheet as the Habitat's film (grownFilm's layout): uv in metres, alpha by maturity, edges lit. */
  // (`born(u, v)`: when this part of it is born, [birth, duration], for a development order; `anchorAt`: the point it grows
  // out of. Without them it is simply there.)
  // (`optics`: { a: [young, mature] alpha, t: [young, mature] tone }: how dense and how deep its film is as it matures;
  // the tone's lower values draw more of the film's mid lavender. Without it, the residents' own.)
  // (`track`: an array given each emitted vertex's place along the sheet, 0 at its source, 1 at its free end.)
  const film = (sheet, ageOf, { skin = 0, edges = [true, true, true, true], alphaScale = 1, lowCut = true, edgeW = null, born = null, anchorAt = null, optics = null, track = null } = {}) => {
    const { nu, nv, x, tri } = sheet
    const N = nu * nv
    const nrm = sheetNormals(x, tri)
    const pos = []
    const nor = []
    const uv = []
    const anchor = []
    const birth = []
    const look = []
    const edge = []
    const sway = []
    const idx = new Int32Array(N).fill(-1)
    // Metres along u and v (for the film's patterns, which are in world units).
    const su = new Float32Array(N)
    const sv = new Float32Array(N)
    for (let j = 0; j < nv; j++)
      for (let i = 1; i < nu; i++) {
        const a = (j * nu + i - 1) * 3
        const b = (j * nu + i) * 3
        su[j * nu + i] = su[j * nu + i - 1] + Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2])
      }
    for (let i = 0; i < nu; i++)
      for (let j = 1; j < nv; j++) {
        const a = ((j - 1) * nu + i) * 3
        const b = (j * nu + i) * 3
        sv[j * nu + i] = sv[(j - 1) * nu + i] + Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2])
      }
    let k = 0
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const n = j * nu + i
        const m = ageOf(i / (nu - 1), j / (nv - 1))
        if (skin && m < 0.45) continue
        const nn = [nrm[n * 3], nrm[n * 3 + 1], nrm[n * 3 + 2]]
        const off = skin ? -skin * smoothstep(0.45, 0.9, m) - 0.01 : 0
        const p = [x[n * 3] + nn[0] * off, x[n * 3 + 1] + nn[1] * off, x[n * 3 + 2] + nn[2] * off]
        const hg = p[1] - floorAt(p[0], p[2])
        if (lowCut && hg < 1.25 && nearFoot(p[0], p[2]) < 0.8) continue
        if (lowCut && hg < 0.45 && input.nearJoin(p[0], p[2]) < 0.35) continue
        idx[n] = k++
        if (track) track.push(i / (nu - 1))
        pos.push(p[0], p[1], p[2])
        nor.push(nn[0], nn[1], nn[2])
        uv.push(su[n], sv[n])
        const an = anchorAt ?? p
        anchor.push(an[0], an[1], an[2])
        const bo = born ? born(i / (nu - 1), j / (nv - 1)) : null
        birth.push(bo ? bo[0] : 0, bo ? bo[1] : 0.05)
        const alpha = (skin ? 0.16 * smoothstep(0.45, 0.9, m) : optics ? mix(optics.a[0], optics.a[1], Math.pow(m, 1.3)) : 0.13 + 0.34 * Math.pow(m, 1.3)) * alphaScale
        look.push(optics ? mix(optics.t[0], optics.t[1], m) : 0.42 + 0.2 * m, 0, alpha, (1 - m) * 0.55)
        // (Its lit rim: `edgeW` metres wide where given, so a small sheet has a thin rim and a clear body; otherwise six
        // rows, as the residents' films.)
        const fe = edgeW
          ? Math.min(edges[0] ? sv[n] : 99, edges[1] ? sv[(nv - 1) * nu + i] - sv[n] : 99, edges[2] ? su[n] : 99, edges[3] ? su[j * nu + nu - 1] - su[n] : 99) / edgeW
          : Math.min(edges[0] ? j : 99, edges[1] ? nv - 1 - j : 99, edges[2] ? i * 0.6 : 99, edges[3] ? (nu - 1 - i) * 0.6 : 99) / 6
        edge.push(skin ? 1 : clamp(fe, 0, 1))
        sway.push(0)
      }
    const index = []
    for (let t = 0; t < tri.length; t += 3) {
      const a = idx[tri[t]]
      const b = idx[tri[t + 1]]
      const c = idx[tri[t + 2]]
      if (a < 0 || b < 0 || c < 0) {
        stats.dropped++
        continue
      }
      index.push(a, b, c)
    }
    if (!index.length) return null
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2))
    geo.setAttribute('aAnchor', new THREE.BufferAttribute(new Float32Array(anchor), 3))
    geo.setAttribute('aBirth', new THREE.BufferAttribute(new Float32Array(birth), 2))
    geo.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(look), 4))
    geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(edge), 1))
    geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(sway), 1))
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1))
    geo.computeBoundingSphere()
    geo.computeBoundingBox()
    stats.vertices += pos.length / 3
    return geo
  }

  // --- Collective (`P.collective`, docs/62-core-collective.md): a course's body is not one sheet but many
  // intermediate ones, each its own curved form, grown one out of another along the course (strands): as many strands
  // as it is mature, wandering apart where it is mature and together where it is not (so they part and rejoin round
  // openings), the upper ones lifted as it matures, so the formation rises where it has developed most. Its outline is
  // theirs. Only where the course leaves the body (its young reaches, and where it comes down to the ground) does one
  // broad, clear sheet go on, emerging from the body: held there, narrow where it emerges.
  const CO = P.collective ?? null
  // (Accreted Habitat: its field, and its traced courses for the collective, docs/65.)
  const AHF = P.habitat && input.field ? habitatField(P.habitat, input, floorAt) : null
  const bodyEls = []
  const DEV = CO?.develop ?? null
  // Development order (`develop`): when each place became mature enough for what grows there (0 the start of the record,
  // 1 arrival). From the record: the earliest moment at which the matter that had settled there by then (its age counted
  // to then) made it so. Without the record: the most mature first. Nothing is born before what it grew out of. One
  // build: the stages reveal it in this order (`aBirth`, the film's uGrowth); they are not rebuilt.
  const histAtT = (p, tau) => {
    const rad = HM.radius ?? 2.4
    let v = 0
    for (const f of input.history.films) {
      if (f.ts > tau) continue
      const d = Math.min(Math.hypot(f.p[0] - p[0], f.p[2] - p[2]), Math.hypot(f.r[0] - p[0], f.r[1] - p[2]))
      const age = HM.abs ? clamp((tau - f.ts) / (HM.matureAge ?? 900), 0, 1) : clamp((tau - f.ts) / Math.max(1, input.history.span), 0, 1)
      if (d < rad) v += f.matter * (0.4 + 0.6 * age) * (1 - d / rad) ** 2
    }
    return v
  }
  const bornAt = (p, thr) => {
    if (!DEV) return 0
    if (HM) {
      const span = Math.max(1, input.history.span)
      const K = DEV.steps ?? 18
      for (let k = 0; k <= K; k++) {
        const tau = -span + (k / K) * span
        if (clamp(0.15 + 0.85 * Math.pow(clamp((histAtT(p, tau) * (HM.years ?? 1)) / Math.max(1e-9, histTop), 0, 1), 0.55), 0, 1) >= thr) return k / K
      }
      return 1
    }
    return clamp(1 - envAt(p), 0, 1)
  }
  const step = DEV?.step ?? 0.04
  const bodyGeos = []
  const bodySheets = []
  const extSpecs = []
  if (CO) {
    const matAt = AHF ? (p) => AHF.potAt(p[0], p[2]) : (p) => (HM ? clamp(0.15 + 0.85 * Math.pow(clamp((histAt(p) * (HM.years ?? 1)) / Math.max(1e-9, histTop), 0, 1), 0.55), 0, 1) : envAt(p))
    const rand = (r) => r[0] + r[1] * rnd()
    // (The course as authored: heights above the ground, no source laid along it.)
    const rawOf = (spec) => {
      const { pts, vals } = curveWith(
        spec.pts.map((q) => [q[0], q[1], q[2]]),
        spec.pts.map((q) => [q[3], q[4] ?? 0]),
        0.05,
      )
      const sp = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
      const s = [0]
      for (let i = 1; i < sp.length; i++) s.push(s[i - 1] + length(sub(sp[i], sp[i - 1])))
      return { sp, h: pts.map((p) => p[1]), s, L: s[s.length - 1], hw: vals.map((v) => v[0]), bank: vals.map((v) => v[1]) }
    }
    const rawAt = (R, t) => {
      let i = 0
      while (i < R.s.length - 2 && R.s[i + 1] < t) i++
      const u = clamp((t - R.s[i]) / Math.max(1e-6, R.s[i + 1] - R.s[i]), 0, 1)
      return { p: [0, 1, 2].map((k) => mix(R.sp[i][k], R.sp[i + 1][k], u)), h: mix(R.h[i], R.h[i + 1], u), hw: mix(R.hw[i], R.hw[i + 1], u), bank: mix(R.bank[i], R.bank[i + 1], u) }
    }
    const frameAt = (R, t) => {
      const q = rawAt(R, clamp(t, 0, R.L))
      const T = norm(sub(rawAt(R, clamp(t + 0.3, 0, R.L)).p, rawAt(R, clamp(t - 0.3, 0, R.L)).p))
      let H = cross(T, UP)
      H = length(H) < 0.1 ? [1, 0, 0] : norm(H)
      const b = q.bank * (CO.bankScale ?? 1)
      const W = add(scale(H, Math.cos(b)), scale(cross(H, T), Math.sin(b)))
      return { ...q, T, W, N: norm(cross(W, T)) }
    }
    for (const spec of AHF ? AHF.courses : (P.courses ?? [])) {
      const R = rawOf(spec)
      // (`spread`: tissue extends from where it is mature along the course, its maturity falling off over that many metres,
      // so mature places grow on into the young stretches between them: a procedural reading of growth, not matter.)
      const spread = spec.spread ?? CO.spread ?? 0
      const mGrid = []
      if (spread) for (let t = 0; t <= R.L + 0.25; t += 0.25) mGrid.push(matAt(rawAt(R, Math.min(t, R.L)).p))
      const mSp = mGrid.map((_, k) => mGrid.reduce((a, mj, j) => Math.max(a, mj * Math.exp((-Math.abs(k - j) * 0.25) / spread)), 0))
      const matC = spread
        ? (t) => {
            const k = clamp(t / 0.25, 0, mSp.length - 1.001)
            const k0 = Math.floor(k)
            return mix(mSp[k0], mSp[k0 + 1], k - k0)
          }
        : (t) => matAt(rawAt(R, clamp(t, 0, R.L)).p)
      // (With a development order from the record and spread: the same spread of its maturity at each moment, so tissue
      // grown on from a mature place is born as that place matures.)
      let bornC = (t, thr) => bornAt(rawAt(R, clamp(t, 0, R.L)).p, thr)
      if (DEV && HM && spread) {
        const span = Math.max(1, input.history.span)
        const K = DEV.steps ?? 18
        const nG = mGrid.length
        const mT = Array.from({ length: K + 1 }, (_, k) => {
          const tau = -span + (k / K) * span
          const raw = Array.from({ length: nG }, (_, j) => clamp(0.15 + 0.85 * Math.pow(clamp((histAtT(rawAt(R, Math.min(j * 0.25, R.L)).p, tau) * (HM.years ?? 1)) / Math.max(1e-9, histTop), 0, 1), 0.55), 0, 1))
          return raw.map((_, i) => raw.reduce((a, mj, j) => Math.max(a, mj * Math.exp((-Math.abs(i - j) * 0.25) / spread)), 0))
        })
        bornC = (t, thr) => {
          const i = clamp(Math.round(t / 0.25), 0, nG - 1)
          for (let k = 0; k <= K; k++) if (mT[k][i] >= thr) return k / K
          return 1
        }
      }
      // Its bodies: the stretches where it is mature and aloft (gaps shorter than `gap` closed, stretches shorter than
      // 3 m dropped), so where matter accumulated apart, separate bodies form, with clear tissue between them.
      const runs = []
      for (let t = 0, cur = null; t <= R.L; t += 0.25) {
        const q = rawAt(R, t)
        if (matC(t) >= CO.from && q.h >= (spec.minH ?? CO.minH ?? 2.2)) {
          if (cur && t - cur[1] <= (CO.gap ?? 2)) cur[1] = t
          else runs.push((cur = [t, t]))
        }
      }
      const bodies = runs.filter(([a, b]) => b - a >= (CO.minBody ?? 3))
      // (No body: the whole course one clear sheet, as its young reaches are.)
      if (!bodies.length) {
        // (With `reach`: where nothing accumulated along it, nothing grows.)
        if (CO.reach) continue
        extSpecs.push({ ...spec, ext: true, inner: null, taper: 1, kMin: spec.kMin ?? CO.extK, extHW: spec.extHW ?? CO.extHW ?? 1.0 })
        continue
      }
      // Strands: the first through the whole body, the others where it is more mature, each wandering about the
      // course at its own wavelength and phase, the upper ones lifted as it matures.
      const K = spec.strands ?? CO.strands ?? 2
      const strands = Array.from({ length: K }, (_, j) => ({
        j,
        ph: rnd() * Math.PI * 2,
        lam: rand(CO.wave ?? [7, 3]),
        a: j ? rand(CO.apart ?? [0.7, 0.4]) : 0.3,
        b: j ? rand(CO.apartUp ?? [0.45, 0.3]) : 0.25,
        thr: CO.from + j * (CO.strandStep ?? 0.15),
        up: K > 1 ? j / (K - 1) : 0,
        // (How its sheets lie across the course turns slowly along it, so neighbours are related: a gesture.)
        bph: rnd() * Math.PI * 2,
        blam: rand(CO.bankWave ?? [9, 4]),
      }))
      const offset = (st, t, m) => {
        const r = (CO.radius ?? 0.8) * smoothstep(st.thr, st.thr + 0.2, m)
        const ang = (2 * Math.PI * t) / st.lam + st.ph
        return [r * st.a * Math.sin(ang), r * st.b * Math.cos(ang) + (spec.rise ?? CO.rise ?? 1.0) * st.up * smoothstep(st.thr, 1, m) ** 2]
      }
      const bankAt = (st, t) => (CO.bankDev ?? 0.8) * Math.sin((2 * Math.PI * t) / st.blam + st.bph)
      // (How developed, within the body: from its youngest (0) to its most mature (1).)
      const devOf = (m) => smoothstep(CO.from, 1, m)
      /** One sheet of strand st, from t0, L long: its source held in what it grew out of, its free end its own. */
      const segment = (st, t0, L, m, side, dir = 1) => {
        const nu2 = clamp(Math.round(L / (CO.ds ?? 0.3)) + 1, 7, 26)
        const nv2 = CO.nv ?? 7
        // (`dir` -1: it grows toward the course's start, from a seed within the body.)
        const fr = Array.from({ length: nu2 }, (_, i) => {
          const f = frameAt(R, t0 + dir * (i / (nu2 - 1)) * L)
          return dir > 0 ? f : { ...f, T: scale(f.T, -1), N: scale(f.N, -1) }
        })
        // (Young: broader; mature: narrower, more of them.)
        const W2 = CO.width ?? [[1.0, 0.7], 0.3]
        const hw = mix(W2[0][0], W2[0][1], devOf(m)) * (1 - W2[1] / 2 + W2[1] * rnd()) * clamp(fr[Math.floor(nu2 / 2)].hw, 0.75, 1.1)
        const bankJit = (rnd() - 0.5) * (CO.bankJit ?? 0.25)
        // (`bankMature`, `twistMature`: where mature, its sheets turn further from the course's own lie and twist more, so
        // a developed region holds differently oriented surfaces; young ones keep the course's calm.)
        const turnK = mix(1, CO.bankMature ?? 1, devOf(m))
        const twist = (rnd() - 0.5) * (CO.twist ?? 0.6) * mix(1, CO.twistMature ?? 1, devOf(m))
        const bow = (rnd() - 0.5) * 2 * (CO.bow ?? 0.25)
        const lift = (rnd() - 0.3) * (CO.endLift ?? 0.5)
        const yaw = (rnd() - 0.5) * 2 * (CO.endYaw ?? 0.4)
        const spine = fr.map((f, i) => {
          const u = i / (nu2 - 1)
          const o = offset(st, t0 + dir * u * L, matC(t0 + dir * u * L))
          const e = smoothstep(0.35, 1, u) ** 1.5
          // (Its offsets keep their sense when it grows the other way.)
          return add(add(f.p, scale(f.W, o[0] + yaw * e)), scale(f.N, dir * (o[1] + side * (CO.shingle ?? 0.1) + bow * Math.sin(Math.PI * u) + lift * e)))
        })
        const at = (i, j) => {
          const u = i / (nu2 - 1)
          const v = (j / (nv2 - 1)) * 2 - 1
          const f = fr[i]
          const across = norm(rot(f.W, f.T, (bankAt(st, t0 + dir * u * L) + bankJit) * turnK + twist * u))
          const nn = norm(cross(across, f.T))
          // (Narrow where it emerges, broad, its free end rounded.)
          const w = hw * ((CO.source ?? 0.3) + (1 - (CO.source ?? 0.3)) * smoothstep(0, 0.4, u)) * tip((1 - u) * L, hw * 0.9)
          const p = add(add(spine[i], scale(across, v * w)), scale(nn, (CO.cup ?? 0.12) * (1 - v * v) * w))
          return [p[0], Math.max(floorAt(p[0], p[2]) + 0.05, p[1]), p[2]]
        }
        const sheet = createSheet(nu2, nv2, at)
        for (let j = 0; j < nv2; j++) for (let i = 0; i < 2; i++) pin(sheet, j * nu2 + i, at(i, j))
        const growth = (i, j, t) => {
          const u = i / (nu2 - 1)
          const v = (j / (nv2 - 1)) * 2 - 1
          return [1 + t * (CO.ga ?? 0.06) * u * (0.5 + m), 1 + t * (CO.gc ?? 0.3) * u * (0.3 + 0.7 * v * v) * (0.5 + m)]
        }
        const N2 = nu2 * nv2
        const memory = new Float32Array(N2).fill(CO.memory ?? 0.003)
        solveSheet(sheet, { steps: CO.steps ?? 150, iterations: 5, gravity: 0.0004, damping: 0.9, bend: CO.bend ?? 0.45, growth, growEvery: 7, ground: floorAt, friction: 0.9, thickness: Math.min(0.1, (L / (nu2 - 1)) * 0.45), selfEvery: 2, lift: new Float32Array(N2).fill(0.0004), memory })
        smoothSheet(sheet, { passes: 2, ground: floorAt })
        return sheet
      }
      // (Per body, when its ends were reached: what grows on beyond them is born after.)
      const ends = bodies.map(() => ({ lo: 0, hi: 0 }))
      bodies.forEach(([tb0, tb1], bk) => {
        // (`fromSeed`: growth starts where the body is most mature, or first so, and goes both ways from there.)
        let seed = tb0
        if (CO.fromSeed) {
          let best = Infinity
          for (let t = tb0; t <= tb1; t += 0.25) {
            const key = DEV ? bornC(t, CO.from) - 0.01 * matC(t) : -matC(t)
            if (key < best) {
              best = key
              seed = t
            }
          }
        }
        const seedB = bornC(seed, CO.from)
        ends[bk] = { lo: seedB, hi: seedB }
        for (const st of strands)
          for (const dir of CO.fromSeed ? [1, -1] : [1]) {
            let t = CO.fromSeed ? seed : tb0 + (st.j ? rnd() * 1.5 : 0)
            let side = rnd() < 0.5 ? 1 : -1
            let prevB = st.j ? seedB + step : seedB - step
            let prevA = 0
            while (dir > 0 ? t < tb1 - 0.6 : t > tb0 + 0.6) {
              const m = matC(t + dir)
              const L = mix((CO.long ?? [4.4, 2.8])[0], (CO.long ?? [4.4, 2.8])[1], devOf(m)) * (0.85 + 0.3 * rnd())
              const Lc = Math.min(L, dir > 0 ? tb1 + (CO.overrun ?? 0.8) - t : t - tb0 + (CO.overrun ?? 0.8))
              if ((st.j === 0 || m >= st.thr) && Lc > (CO.minSeg ?? 1.2)) {
                const sheet = segment(st, t, Lc, m, side, dir)
                const fine = refineSheet(sheet, CO.refine ?? 3)
                // (Its film as developed as it is: clear where young, fuller where mature.)
                const ageOf = (u) => clamp((0.15 + 0.85 * devOf(m)) * (1 - 0.2 * u), 0, 1)
                const b = Math.max(bornC(t, st.j ? st.thr : CO.from), prevB + step)
                prevB = b
                if (dir > 0) ends[bk].hi = Math.max(ends[bk].hi, b)
                else ends[bk].lo = Math.max(ends[bk].lo, b)
                const born = DEV ? (u) => [b + (DEV.unfold ?? 0.05) * u, DEV.dur ?? 0.06] : null
                // (`rim`: [young, mature] lit rim in metres: a young sheet's margin drawn clearly, a mature one's a fine lip, so
                // the layers inside a developed region are not each outlined.)
                const rimW = CO.rim ? mix(CO.rim[0], CO.rim[1], devOf(m)) : (CO.edgeW ?? null)
                // (Accreted Habitat: the live maturity at which it appears, after the sheet before it on its strand.)
                const thrA = AHF ? Math.max((CO.thr ?? 0.15) + st.j * (CO.thrStrand ?? 0.15) + rnd() * (CO.thrJit ?? 0.08), prevA + (AHF.P.step ?? 0.03)) : 0
                prevA = thrA
                const track = AHF ? [] : null
                const geo = film(fine, ageOf, { edges: [true, true, false, true], alphaScale: CO.alpha ?? 1, edgeW: rimW, born, anchorAt: DEV || AHF ? [sheet.x[0], sheet.x[1], sheet.x[2]] : null, optics: CO.optics ?? null, track })
                if (geo) {
                  bodyGeos.push(geo)
                  bodySheets.push({ sheet, ageOf, birth: AHF ? thrA : b })
                  if (AHF) bodyEls.push({ count: geo.attributes.position.count, anchor: [sheet.x[0], sheet.x[1], sheet.x[2]], thr: thrA, u: track })
                }
            // Where it is mature, newer tissue grows out of one of its margins and rolls back under it (now and then over
            // it): the primaries' second layer, at this sheet's scale, so each is a shell of its own.
            const RL = CO.roll
            if (RL && rnd() < RL.chance * devOf(m)) {
              const nu2 = sheet.nu
              const i0 = Math.floor(nu2 * rand(RL.from ?? [0.2, 0.2]))
              const i1 = Math.min(nu2 - 1, i0 + Math.max(4, Math.floor(nu2 * rand(RL.span ?? [0.5, 0.3]))))
              const dir = rnd() < (RL.under ?? 0.7) ? 1 : -1
              const L2 = secondLayer(sheet, rnd() < 0.5 ? 0 : sheet.nv - 1, i0, i1, { reach: rand(RL.reach ?? [0.6, 0.5]) * (0.7 + 0.5 * devOf(m)), curl: rand(RL.curl ?? [100, 60]) * (Math.PI / 180), dir })
              if (L2) {
                const dv = 0.15 + 0.85 * devOf(m)
                const track2 = AHF ? [] : null
                const g2 = film(L2.fine, (u, v) => clamp(dv * (0.85 + 0.15 * (1 - v)), 0, 1), { edges: [false, true, true, true], alphaScale: (CO.alpha ?? 1) * 0.9, edgeW: CO.rim ? CO.rim[1] : CO.edgeW ? CO.edgeW * 0.7 : null, born: DEV ? (u, v) => [b + step + 0.04 * v, DEV.dur ?? 0.06] : null, anchorAt: DEV || AHF ? [L2.sheet.x[0], L2.sheet.x[1], L2.sheet.x[2]] : null, optics: CO.optics ?? null, track: track2 })
                if (g2) {
                  bodyGeos.push(g2)
                  if (AHF) bodyEls.push({ count: g2.attributes.position.count, anchor: [L2.sheet.x[0], L2.sheet.x[1], L2.sheet.x[2]], thr: thrA + (CO.rollThr ?? 0.15), u: track2 })
                  bodySheets.push({ sheet: L2.sheet, ageOf: () => dv, birth: b + step })
                  stats.rolls = (stats.rolls ?? 0) + 1
                }
              }
            }
          }
              t += dir * L * (1 - mix((CO.overlap ?? [0.25, 0.45])[0], (CO.overlap ?? [0.25, 0.45])[1], devOf(m)))
              side = -side
            }
          }
      })
      // Where the course leaves the body, one broad, clear sheet goes on: from the ground into it, or out of it.
      const subSpec = (t0, t1, inner, born = 0, anchor = null, growFrom = inner) => {
        const n = Math.max(4, Math.round((t1 - t0) / 0.9))
        const pts = []
        for (let k = 0; k <= n; k++) {
          const q = rawAt(R, t0 + (k / n) * (t1 - t0))
          pts.push([q.p[0], q.h, q.p[2], q.hw, q.bank])
        }
        return { id: `${spec.id}.ext`, pts, ext: true, inner, taper: CO.taper ?? 2.0, kMin: spec.kMin ?? CO.extK, extHW: spec.extHW ?? CO.extHW ?? 1.0, born, anchor, growFrom }
      }
      // (Before the first body, between bodies, after the last. With `reach`, a young reach goes at most that far beyond
      // a body, and two bodies are joined only across `spanMax`; otherwise each reaches toward the other. Born when the
      // body it grows from has reached there; a joining sheet when both have.)
      const inset = CO.inset ?? 1.8
      const reach = CO.reach ?? Infinity
      const tb0 = bodies[0][0]
      const tb1 = bodies[bodies.length - 1][1]
      const at = (t) => rawAt(R, t).p
      if (tb0 > (CO.extMin ?? 3)) extSpecs.push(subSpec(Math.max(0, tb0 - reach), Math.min(R.L, tb0 + inset), 'end', ends[0].lo + step, at(tb0)))
      for (let k = 0; k + 1 < bodies.length; k++) {
        const a = bodies[k][1]
        const b = bodies[k + 1][0]
        if (b - a <= (CO.spanMax ?? Infinity)) {
          const first = ends[k].hi <= ends[k + 1].lo
          extSpecs.push(subSpec(Math.max(0, a - inset), Math.min(R.L, b + inset), 'both', Math.max(ends[k].hi, ends[k + 1].lo) + step, at(first ? a : b), first ? 'start' : 'end'))
        } else if (reach > 1.5) {
          extSpecs.push(subSpec(Math.max(0, a - inset), Math.min(R.L, a + reach), 'start', ends[k].hi + step, at(a)))
          extSpecs.push(subSpec(Math.max(0, b - reach), Math.min(R.L, b + inset), 'end', ends[k + 1].lo + step, at(b)))
        }
      }
      if (R.L - tb1 > (CO.extMin ?? 3)) extSpecs.push(subSpec(Math.max(0, tb1 - inset), Math.min(R.L, tb1 + reach), 'start', ends[bodies.length - 1].hi + step, at(tb1)))
    }
    stats.body = bodyGeos.length
    // (`split`: each sheet its own mesh, so its translucent sheets are drawn far to near (three.js sorts them by their
    // bounding spheres); merged, they are drawn in the order they grew, a far sheet over a near one as often as not.)
    if (CO.split)
      bodyGeos.forEach((geo, k) => {
        geo.userData.part = 'body'
        if (AHF) geo.userData.elements = [{ start: 0, count: bodyEls[k].count, anchor: bodyEls[k].anchor, thr: bodyEls[k].thr, u: Float32Array.from(bodyEls[k].u) }]
        forms.push({ geometry: geo, look: CO.look ?? P.look ?? null, course: 'body' })
      })
    else if (bodyGeos.length) {
      const geo = mergeGeos(bodyGeos)
      geo.userData.part = 'body'
      if (AHF) {
        let start = 0
        geo.userData.elements = bodyEls.map((e) => {
          const o = { start, count: e.count, anchor: e.anchor, thr: e.thr, u: Float32Array.from(e.u) }
          start += e.count
          return o
        })
      }
      forms.push({ geometry: geo, look: CO.look ?? P.look ?? null, course: 'body' })
    }
  }

  // --- Grow each course's sheet.
  const ds = P.ds ?? 0.5
  const nv = P.nv ?? 11
  const grown = []
  for (const spec of CO ? extSpecs : (P.courses ?? [])) {
    const C = courseOf(spec)
    const nu = Math.max(8, Math.round(C.L / ds) + 1)
    const S = Array.from({ length: nu }, (_, i) => sampleAt(C, (i / (nu - 1)) * C.L))
    const T = S.map((q, i) => norm(sub(S[Math.min(nu - 1, i + 1)].p, S[Math.max(0, i - 1)].p)))
    const M = S.map((q) => (HM ? clamp(0.15 + 0.85 * Math.pow(clamp((histAt(q.p) * (HM.years ?? 1)) / Math.max(1e-9, histTop), 0, 1), 0.55), 0, 1) : envAt(q.p)))
    // (Maturity smoothed along it.)
    const Ms = M.map((_, i) => {
      let a = 0
      let n = 0
      const win = HM ? Math.round((HM.smooth ?? 2.5) / ds) : 4
      for (let k = Math.max(0, i - win); k <= Math.min(nu - 1, i + win); k++) {
        a += M[k]
        n++
      }
      return clamp(a / n, 0, 1)
    })
    const widen = P.widen ?? 1.25
    const droop = P.droop ?? 0.18
    const at = (i, j) => {
      const v = (j / (nv - 1)) * 2 - 1
      const q = S[i]
      let H = cross(T[i], UP)
      H = length(H) < 0.1 ? [1, 0, 0] : norm(H)
      const N0 = cross(H, T[i])
      const c = Math.cos(q.bank)
      const s = Math.sin(q.bank)
      const W = add(scale(H, c), scale(N0, s))
      // (Broad where it is mature, narrower toward its young ends: its width changes along it, not a ribbon's.)
      // (A collective's extension is narrow where it emerges from the body: `inner`.)
      const si = (i / (nu - 1)) * C.L
      const emerge =
        spec.inner === 'start'
          ? smoothstep(0, spec.taper, si)
          : spec.inner === 'end'
            ? smoothstep(0, spec.taper, C.L - si)
            : spec.inner === 'both'
              ? Math.min(smoothstep(0, spec.taper, si), smoothstep(0, spec.taper, C.L - si))
              : 1
      // (An extension: broad along its length (`extHW`), narrowing toward a rounded free end, or meeting the ground.)
      const far = spec.inner === 'start' ? C.L - si : si
      const farFree = spec.inner === 'both' ? false : spec.inner === 'start' ? !C.landed : !C.grounded
      // (`extHW: 'course'`: as broad as the course says, as a primary is.)
      const w =
        spec.ext && spec.extHW !== 'course'
          ? spec.extHW * (0.25 + 0.75 * emerge) * (0.55 + 0.45 * smoothstep(0, 4, far)) * (farFree ? tip(far, spec.extHW * 1.4) : 1) * (0.85 + 0.3 * smoothstep(0.2, 0.85, Ms[i]))
          : q.hw * widen * (0.5 + (P.matureWide ?? 0.8) * smoothstep(0.2, 0.85, Ms[i])) * (spec.ext ? 0.25 + 0.75 * emerge : 1) * (spec.ext && CO.extTip && farFree ? tip(far, 1.2) : 1)
      const p = add(add(q.p, scale(W, v * w)), scale(UP, -droop * w * v * v))
      return [p[0], Math.max(floorAt(p[0], p[2]) + 0.03, p[1]), p[2]]
    }
    const sheet = createSheet(nu, nv, at)
    // Held: where it rises from the ground (its first rows) and where it comes down; and along its middle every few
    // metres, where older tissue carries it.
    if (C.grounded) for (let i = 0; i < 2; i++) for (let j = 0; j < nv; j++) pin(sheet, j * nu + i, at(i, j))
    if (C.landed) for (let i = nu - 2; i < nu; i++) for (let j = 0; j < nv; j++) pin(sheet, j * nu + i, at(i, j))
    // (An extension is held where it emerges from the body.)
    if (spec.inner === 'start' || spec.inner === 'both') for (let i = 0; i < 2; i++) for (let j = 0; j < nv; j++) pin(sheet, j * nu + i, at(i, j))
    if (spec.inner === 'end' || spec.inner === 'both') for (let i = nu - 2; i < nu; i++) for (let j = 0; j < nv; j++) pin(sheet, j * nu + i, at(i, j))
    const mid = Math.floor(nv / 2)
    const every = Math.max(4, Math.round((P.support ?? 4.5) / ds))
    const off = Math.floor(rnd() * every)
    for (let i = off + 2; i < nu - 2; i += every) if (S[i].p[1] - floorAt(S[i].p[0], S[i].p[2]) > 1.6) pin(sheet, mid * nu + i, at(i, mid))
    // Growth centres where it is most mature (lobes).
    const lobes = []
    for (let i = 2; i < nu - 2; i++) if (Ms[i] > 0.72 && Ms[i] >= Ms[i - 2] && Ms[i] >= Ms[i + 2] && !lobes.some((l) => Math.abs(l.i - i) < 8)) lobes.push({ i, v: (rnd() - 0.5) * 1.2, a: (P.lobe ?? 0.35) * Ms[i] })
    const ga = P.along ?? 0.32
    const gc = P.across ?? 0.45
    const growth = (i, j, t) => {
      const v = (j / (nv - 1)) * 2 - 1
      const m = Ms[i]
      let lobe = 0
      for (const L of lobes) lobe += L.a * Math.exp(-(((i - L.i) / 3.5) ** 2) - ((v - L.v) / 0.6) ** 2)
      // (More where it is older, its margins more than its middle; a slow variation along it.)
      const vary = 0.75 + 0.5 * (0.5 + 0.5 * fbm(n2, i * 0.15 + C.L, j * 0.3, 2))
      // (Only where it is mature does it grow enough to buckle: elsewhere it keeps its laid, sweeping course.)
      // (`kMin` per course: a younger course still grows a little, so it is never a flat band.)
      const k = (P.growFrom ?? null) === null ? 0.25 + 0.75 * m : Math.max(spec.kMin ?? 0, smoothstep(P.growFrom, Math.min(1, P.growFrom + 0.3), m))
      const gu = 1 + t * (ga * k * vary + lobe)
      const gv = 1 + t * (gc * (0.2 + 0.8 * v * v) * k * vary + lobe)
      return [gu, gv]
    }
    const N = nu * nv
    const g = P.gravity ?? 0.0005
    const lift = new Float32Array(N).fill(g * (P.carry ?? 0.85))
    // (Its course remembered, most along its middle: it keeps its line and height, its margins free to buckle.)
    const memory = new Float32Array(N)
    for (let n = 0; n < N; n++) {
      const v = ((Math.floor(n / nu) / (nv - 1)) * 2 - 1) ** 2
      // (Where young, it keeps its course more firmly.)
      const young = P.growFrom !== undefined ? 1 + 2 * (1 - smoothstep(P.growFrom - 0.1, P.growFrom + 0.2, Ms[n % nu])) : 1
      memory[n] = (P.memory ?? 0.004) * (1 - 0.8 * v) * young
    }
    solveSheet(sheet, { steps: P.steps ?? 260, iterations: 6, gravity: g, damping: 0.9, stretch: 1, bend: P.bend ?? 0.35, growth, growEvery: 8, ground: floorAt, friction: 0.9, thickness: P.thickness ?? 0.14, selfEvery: 2, lift, memory })
    smoothSheet(sheet, { passes: 3, ground: floorAt })
    const factor = P.refine ?? 4
    const fine = refineSheet(sheet, factor)
    const ageOf = (u, v) => {
      const i = u * (nu - 1)
      const i0 = Math.floor(i)
      const m = mix(Ms[i0], Ms[Math.min(nu - 1, i0 + 1)], i - i0)
      return m * (1 - 0.15 * Math.abs(v * 2 - 1))
    }
    grown.push({ C, sheet, Ms, nu, fine, ageOf, birth: spec.born ?? 0 })
    // (An extension's end inside the body is not a free edge: it is where it emerges.)
    const freeEnds = [true, true, !C.grounded && spec.inner !== 'start' && spec.inner !== 'both', !C.landed && spec.inner !== 'end' && spec.inner !== 'both']
    // (In a development order: born when its body reached here, growing out from where it emerges.)
    const extBorn = DEV && spec.ext ? (u) => [(spec.born ?? 0) + 0.12 * (spec.growFrom === 'end' ? 1 - u : u), DEV.dur ?? 0.06] : null
    const geo = film(fine, ageOf, { edges: freeEnds, edgeW: spec.ext && CO.extRim ? CO.extRim : (P.edgeW ?? null), alphaScale: spec.ext ? (CO.extAlpha ?? 1) : 1, born: extBorn, anchorAt: extBorn ? spec.anchor : null, optics: spec.ext ? (CO.extOptics ?? null) : null })
    if (geo) {
      // (Named, so a capture can show or re-material the parts one by one.)
      geo.userData.part = spec.ext ? 'ext' : 'primary'
      forms.push({ geometry: geo, look: (spec.ext ? CO.extLook : null) ?? P.look ?? null, course: C.id })
      stats.sheets++
    }
    if (P.skins !== false && !(spec.ext && !CO.extSkins)) {
      const sk = film(fine, ageOf, { skin: 0.06, edges: freeEnds, edgeW: P.edgeW ?? null })
      if (sk) {
        sk.userData.part = 'primary'
        forms.push({ geometry: sk, look: P.look ?? null, course: `${C.id}.skin` })
        stats.skins++
      }
    }

    // --- Where it is mature: newer tissue grows out of its margin and curls back under it (a second layer).
    // (Not on a collective's extensions: the body is its newer tissue.)
    for (const side of spec.ext && (!CO.extLayers || C.L < (CO.extLayerMin ?? 0)) ? [] : [0, nv - 1]) {
      let i = 0
      while (i < nu) {
        if (Ms[i] < (P.layerFrom ?? 0.6)) {
          i++
          continue
        }
        let j = i
        while (j < nu && Ms[j] >= (P.layerFrom ?? 0.6)) j++
        // Along a mature stretch, segments of newer tissue every few metres, as many as it is mature; each curls
        // under (or, now and then, up and over), and where it is most mature a third generation grows out of its
        // free margin.
        let a = i + Math.floor(rnd() * 2)
        while (j - i >= 5 && a < j - 3) {
          const len = Math.round(((P.layerLen ?? [2.0, 2.5])[0] + (P.layerLen ?? [2.0, 2.5])[1] * rnd()) / ds)
          const b = Math.min(j - 1, a + len)
          const m = Ms[Math.round((a + b) / 2)]
          if (b - a >= 3 && rnd() < (P.layerChance ?? 0.8) * (0.5 + 0.5 * m)) {
            const dir = rnd() < (P.underShare ?? 0.72) ? 1 : -1
            const R2 = P.layerReach ?? [0.8, 1.0]
            const CU = P.layerCurl ?? [80, 70]
            const L2 = secondLayer(sheet, side, a, b, { reach: (R2[0] + R2[1] * rnd()) * (0.7 + 0.5 * m), curl: (CU[0] + CU[1] * rnd()) * (Math.PI / 180), dir })
            if (L2) {
              const g2 = film(L2.fine, (u, v) => clamp(0.5 + 0.4 * (1 - v) * m, 0, 1), { edges: [false, true, true, true], alphaScale: 0.85, edgeW: P.edgeW ? P.edgeW * 0.7 : null, born: extBorn ? (u, v) => [(spec.born ?? 0) + 0.12 + 0.04 * v, DEV.dur ?? 0.06] : null, anchorAt: extBorn ? spec.anchor : null })
              if (g2) {
                g2.userData.part = spec.ext ? 'ext' : 'primary'
                forms.push({ geometry: g2, look: (spec.ext ? CO.extLook : null) ?? P.look ?? null, course: `${C.id}.layer` })
                stats.layers++
              }
              if (m > (P.thirdFrom ?? 0.8) && rnd() < 0.7) {
                const k0 = Math.floor(rnd() * 2)
                const k1 = Math.min(L2.sheet.nu - 1, k0 + 3 + Math.floor(rnd() * 3))
                const L3 = secondLayer(L2.sheet, L2.sheet.nv - 1, k0, k1, { reach: 0.45 + 0.45 * rnd(), curl: (70 + 60 * rnd()) * (Math.PI / 180), dir: rnd() < 0.5 ? 1 : -1 })
                if (L3) {
                  const g3 = film(L3.fine, (u, v) => clamp(0.6 + 0.3 * (1 - v), 0, 1), { edges: [false, true, true, true], alphaScale: 0.8 })
                  if (g3) {
                    g3.userData.part = spec.ext ? 'ext' : 'primary'
                    forms.push({ geometry: g3, look: (spec.ext ? CO.extLook : null) ?? P.look ?? null, course: `${C.id}.layer3` })
                    stats.third = (stats.third ?? 0) + 1
                  }
                }
              }
            }
          }
          a = b + 1 + Math.floor(rnd() * (P.layerGap ?? 3))
        }
        i = j
      }
    }
  }

  /** A second layer from a sheet's margin (row `side`), columns i0..i1: out, down and back under it, grown. */
  function secondLayer(primary, side, i0, i1, { reach, curl, dir = 1 }) {
    const { nu: pu, nv: pv, x } = primary
    const inner = side === 0 ? Math.min(pv - 1, 2) : Math.max(0, pv - 3)
    const Pp = (i, j) => [x[(j * pu + i) * 3], x[(j * pu + i) * 3 + 1], x[(j * pu + i) * 3 + 2]]
    const n2u = i1 - i0 + 1
    if (n2u < 4) return null
    const n2v = 7
    const at = (i, jj) => {
      const base = Pp(i0 + i, side)
      const out = norm(sub(base, Pp(i0 + i, inner)))
      const s = jj / (n2v - 1)
      const a = curl * s
      const r = reach / curl
      const p = add(base, add(scale(out, r * Math.sin(a)), scale(UP, -dir * r * (1 - Math.cos(a)))))
      return [p[0], Math.max(floorAt(p[0], p[2]) + 0.05, p[1]), p[2]]
    }
    const sheet = createSheet(n2u, n2v, at)
    for (let i = 0; i < n2u; i++) pin(sheet, i, at(i, 0))
    const growth = (i, jj, t) => {
      const s = jj / (n2v - 1)
      const midc = 1 - Math.abs((i / (n2u - 1)) * 2 - 1)
      return [1 + t * 0.55 * s * (0.6 + 0.4 * midc), 1 + t * 0.25 * s]
    }
    solveSheet(sheet, { steps: 200, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.6, growth, growEvery: 8, ground: floorAt, friction: 0.9, thickness: 0.07, selfEvery: 2 })
    smoothSheet(sheet, { passes: 2, ground: floorAt })
    return { sheet, fine: refineSheet(sheet, 4) }
  }

  // --- Where two courses' margins pass close and both are mature, tissue spans between them (a bridge: held at both
  // margins, a little slack, so it sags into a saddle): the courses grown into one another there.
  for (let a = 0; a < (CO && !CO.bridges ? 0 : grown.length); a++)
    for (let b = a + 1; b < grown.length; b++) {
      const A = grown[a]
      const B = grown[b]
      const PA = (i, j) => [A.sheet.x[(j * A.nu + i) * 3], A.sheet.x[(j * A.nu + i) * 3 + 1], A.sheet.x[(j * A.nu + i) * 3 + 2]]
      const PB = (i, j) => [B.sheet.x[(j * B.nu + i) * 3], B.sheet.x[(j * B.nu + i) * 3 + 1], B.sheet.x[(j * B.nu + i) * 3 + 2]]
      const found = []
      for (const ja of [0, nv - 1])
        for (const jb of [0, nv - 1])
          for (let i = 3; i < A.nu - 3; i++) {
            if (A.Ms[i] < (P.bridgeFrom ?? 0.55)) continue
            const pa = PA(i, ja)
            let best = null
            for (let k = 3; k < B.nu - 3; k++) {
              if (B.Ms[k] < (P.bridgeFrom ?? 0.55)) continue
              const d = length(sub(pa, PB(k, jb)))
              if (d > 0.5 && d < (P.bridgeReach ?? 1.9) && d < (best?.d ?? 9)) best = { k, d }
            }
            if (best && !found.some((f) => Math.abs(f.i - i) < 6)) found.push({ i, ja, jb, k: best.k, d: best.d })
          }
      for (const f of found.slice(0, P.bridgesPer ?? 2)) {
        const cols = 7
        const rows = 6
        const ia = clamp(f.i - 3, 0, A.nu - cols)
        const ka = clamp(f.k - 3, 0, B.nu - cols)
        // (B's columns run the same way as A's here.)
        const dirA = sub(PA(ia + cols - 1, f.ja), PA(ia, f.ja))
        const dirB = sub(PB(ka + cols - 1, f.jb), PB(ka, f.jb))
        const flip = dot(dirA, dirB) < 0
        const bAt = (c) => PB(flip ? ka + cols - 1 - c : ka + c, f.jb)
        const at = (c, r) => {
          const p0 = PA(ia + c, f.ja)
          const p1 = bAt(c)
          const t = r / (rows - 1)
          const p = add(scale(p0, 1 - t), scale(p1, t))
          return [p[0], p[1] - 0.25 * f.d * Math.sin(Math.PI * t), p[2]]
        }
        const sh = createSheet(cols, rows, at)
        for (let c = 0; c < cols; c++) {
          pin(sh, c, at(c, 0))
          pin(sh, (rows - 1) * cols + c, at(c, rows - 1))
        }
        solveSheet(sh, { steps: 160, iterations: 6, gravity: 0.0004, damping: 0.9, bend: 0.5, growth: (i, j, t) => [1 + 0.1 * t, 1 + 0.22 * t], growEvery: 8, ground: floorAt, thickness: 0.07, selfEvery: 2 })
        smoothSheet(sh, { passes: 2, ground: floorAt })
        const g = film(refineSheet(sh, 4), () => 0.8, { edges: [false, false, true, true], alphaScale: 0.9, edgeW: P.edgeW ? P.edgeW * 0.7 : null })
        if (g) {
          g.userData.part = 'primary'
          forms.push({ geometry: g, look: P.look ?? null, course: `bridge.${A.C.id}.${B.C.id}` })
          stats.bridges = (stats.bridges ?? 0) + 1
        }
      }
    }

  // --- Accretion (`P.accrete`, docs/60-core-accretion.md): successive generations of the same grammar, each smaller,
  // grown out of older tissue toward where the formation is mature (its accumulation field: c01acc's volumes, authored,
  // or the record), so related growth concentrates where it is oldest and thins toward its young, open parts. Each
  // unit is a small grown sheet (the residents' grammar: a source held in older tissue, widening toward a young free
  // end that grows more at its margins, so it buckles into a saddle), with its own length, width, curvature, lean and
  // turn; it may curl back around its host. Hosts are the tissue already grown, of any older generation or its own,
  // so growth gathers where growth already is (accretion), between and around the larger forms.
  if (P.accrete) {
    const AC = P.accrete
    const rand = (r) => r[0] + r[1] * rnd()
    // --- Accreted Habitat (`P.habitat`, docs/65-accreted-habitat.md): the generations grow from the ground's own
    // deposits instead of from courses. Two fields over the sites (`sites`: [{ x, z, r }]):
    //   - live maturity (`liveAt`): the matter-time the lifecycles record (lib/lifecycle.js `lain`, with its pre-arrival
    //     history) within `near` m of a point, over `cref`: how long how much matter has lain there; it recedes when
    //     the matter is taken;
    //   - potential (`potAt`), what the structure is grown for: what the present deposit would come to if it lay
    //     `hold` seconds, plus, round each living resident, the ring its upkeep is laid in (`ring`, authored: the
    //     deposit it is still laying).
    // Each sheet appears when the live maturity at its source passes its threshold (its generation's `thr`), after the
    // sheet it grew from, and recedes if the maturity falls (revealAccreted, live).
    const AH = AHF
    if (AH) stats.habitat = { cells: AH.cells.length, hosts: 0, courses: AH.courses.length }
    // The accumulation field: points within the volumes (more toward their undersides), as many as they are dense;
    // or, with the record (HM), evenly by volume, so that where growth is accepted and how large it grows (below) come
    // from the record alone, within the volumes' authored extent.
    const vols = env.map((V) => {
      const T = V.ax.map((p, i) => norm(sub(V.ax[Math.min(V.ax.length - 1, i + 1)], V.ax[Math.max(0, i - 1)])))
      let mass = 0
      const w = V.vals.map((v) => {
        const a = v[0] * v[1] * (HM ? 1 : Math.pow(v[2], AC.densityPower ?? 2))
        mass += a
        return a
      })
      return { ...V, T, w, mass }
    })
    const totalMass = vols.reduce((a, V) => a + V.mass, 0)
    const sampleField = AH
      ? () => {
          // (A deposit cell, as often as its potential says; a point above it as high as it is mature.)
          let r = rnd() * AH.total
          let k = 0
          while (k < AH.cells.length - 1 && r > AH.cells[k].w) {
            r -= AH.cells[k].w
            k++
          }
          const q = AH.cells[k]
          const x = q.x + (rnd() - 0.5) * AH.cell
          const z = q.z + (rnd() - 0.5) * AH.cell
          const m = AH.potAt(x, z)
          return { p: [x, floorAt(x, z) + rnd() * (AH.P.lift ?? 1) * m, z], m, flow: AH.dirAt(x, z) }
        }
      : () => {
      let r = rnd() * totalMass
      let V = vols[0]
      for (const W of vols) {
        if (r < W.mass) {
          V = W
          break
        }
        r -= W.mass
      }
      let q = rnd() * V.mass
      let i = 0
      while (i < V.w.length - 1 && q > V.w[i]) {
        q -= V.w[i]
        i++
      }
      const T = V.T[i]
      let A = cross(T, UP)
      A = length(A) < 0.1 ? [1, 0, 0] : norm(A)
      const U = norm(cross(A, T))
      const Uup = U[1] < 0 ? scale(U, -1) : U
      const [rH, rV] = V.vals[i]
      const ang = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * (AC.spread ?? 1.4)
      const rr = Math.sqrt(rnd()) * 1.05
      const p = add(add(V.ax[i], scale(A, Math.cos(ang) * rH * rr)), scale(Uup, Math.sin(ang) * rV * rr))
      const m = HM ? clamp(0.15 + 0.85 * Math.pow(clamp((histAt(p) * (HM.years ?? 1)) / Math.max(1e-9, histTop), 0, 1), 0.55), 0, 1) : envAt(p)
      return { p, m, flow: T }
    }
    // Hosts: points on the tissue already grown.
    const HC = 1.0
    const hhash = new Map()
    const hkey = (i, j, k) => `${i},${j},${k}`
    let sidN = 0
    const addHosts = (sheet, gen, mOf, every = 1, birth = 0) => {
      const { nu: hu, nv: hv, x, tri } = sheet
      const nrm = sheetNormals(x, tri)
      const sid = sidN++
      const rows = []
      for (let j = 0; j < hv; j += every) rows.push(j)
      // (With `edgeHosts`, its last margin too, so both margins can grow outward.)
      if (AC.edgeHosts && rows[rows.length - 1] !== hv - 1) rows.push(hv - 1)
      for (const j of rows)
        for (let i = 0; i < hu; i += every) {
          const n = j * hu + i
          const p = [x[n * 3], x[n * 3 + 1], x[n * 3 + 2]]
          const a = (j * hu + Math.min(hu - 1, i + 1)) * 3
          const b = (j * hu + Math.max(0, i - 1)) * 3
          const t = norm([x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]])
          // At a margin, the way the surface would go on beyond it.
          const jIn = j === 0 ? 1 : j === hv - 1 ? hv - 2 : -1
          const out = jIn >= 0 ? norm([x[n * 3] - x[(jIn * hu + i) * 3], x[n * 3 + 1] - x[(jIn * hu + i) * 3 + 1], x[n * 3 + 2] - x[(jIn * hu + i) * 3 + 2]]) : null
          const h = { p, n: [nrm[n * 3], nrm[n * 3 + 1], nrm[n * 3 + 2]], t, m: mOf(i / (hu - 1), j / (hv - 1)), gen, sid, out, birth }
          const k = hkey(Math.floor(p[0] / HC), Math.floor(p[1] / HC), Math.floor(p[2] / HC))
          if (!hhash.has(k)) hhash.set(k, [])
          hhash.get(k).push(h)
        }
    }
    const nearestHost = (p, reach, maxGen, filter = null, minD = 0) => {
      const R = Math.ceil(reach / HC)
      const i0 = Math.floor(p[0] / HC)
      const j0 = Math.floor(p[1] / HC)
      const k0 = Math.floor(p[2] / HC)
      let best = null
      let bd = reach
      for (let i = i0 - R; i <= i0 + R; i++)
        for (let j = j0 - R; j <= j0 + R; j++)
          for (let k = k0 - R; k <= k0 + R; k++) {
            const list = hhash.get(hkey(i, j, k))
            if (!list) continue
            for (const h of list) {
              if (h.gen > maxGen || (filter && !filter(h))) continue
              const d = length(sub(h.p, p))
              if (d < bd && d >= minD) {
                bd = d
                best = h
              }
            }
          }
      return best
    }
    for (const g of grown) addHosts(g.fine, 0, g.ageOf, 2, g.birth ?? 0)
    for (const b of bodySheets) addHosts(b.sheet, 0, b.ageOf, 1, b.birth ?? 0)
    // (Accreted Habitat: the deposits are the first hosts: points on the ground where the potential is enough, each
    // facing up, its way on the direction the growth takes there.)
    if (AH)
      for (let k = 0; k < AH.cells.length; k += AH.P.hostEvery ?? 2) {
        const q = AH.cells[k]
        if (q.pot < (AH.P.groundFrom ?? 0.1)) continue
        const d = AH.dirAt(q.x, q.z)
        const p = [q.x, floorAt(q.x, q.z) + 0.03, q.z]
        const h = { p, n: [0, 1, 0], t: norm([-d[2], 0, d[0]]), m: q.pot, gen: 0, sid: sidN++, out: d, birth: 0 }
        const key = hkey(Math.floor(p[0] / HC), Math.floor(p[1] / HC), Math.floor(p[2] / HC))
        if (!hhash.has(key)) hhash.set(key, [])
        hhash.get(key).push(h)
        stats.habitat.hosts++
      }
    /** Hosts within `rx` (horizontally) of p, from ry0 to ry1 above it. */
    const hostsIn = (p, rx, ry0, ry1) => {
      const out = []
      const R = Math.ceil(rx / HC)
      const i0 = Math.floor(p[0] / HC)
      const k0 = Math.floor(p[2] / HC)
      for (let i = i0 - R; i <= i0 + R; i++)
        for (let j = Math.floor((p[1] + ry0) / HC); j <= Math.floor((p[1] + ry1) / HC); j++)
          for (let k = k0 - R; k <= k0 + R; k++) {
            const list = hhash.get(hkey(i, j, k))
            if (list) for (const h of list) if (Math.hypot(h.p[0] - p[0], h.p[2] - p[2]) < rx && h.p[1] - p[1] >= ry0 && h.p[1] - p[1] <= ry1) out.push(h)
          }
      return out
    }

    /** One unit of generation G, held at host h, reaching toward the field point c. */
    const unit = (h, G, c, mode = 'grow') => {
      const m = c.m
      const L = rand(G.length) * (0.7 + 0.5 * m) * (mode === 'edge' ? (G.edgeLong ?? 1) : 1)
      const Ls = rand(G.src)
      const Wend = Ls * rand(G.flare)
      // Its source runs across its host at its own angle (in the host's surface); it grows away from the host,
      // toward where the field says accumulation is, leaning along the flow, below its host more often than above.
      let sdir = norm(rot(h.t, h.n, (rnd() - 0.5) * Math.PI))
      // (`align`: its source across its host's length, so it grows on along it, as a finer layer of the same flow.)
      if (G.align) sdir = norm(rot(norm(cross(h.n, h.t)), h.n, (rnd() - 0.5) * Math.PI * (1 - G.align)))
      // (Where its host faces up or down, it grows below it as often as `under` says; from a host facing sideways it
      // grows outward. It keeps the primaries' upper silhouette clear: accumulation gathers beneath and between.)
      const below = rnd() < (G.under ?? 0.65)
      let nOut = scale(h.n, (h.n[1] < 0) === below ? 1 : -1)
      if (Math.abs(h.n[1]) < 0.45) nOut = scale(h.n, rnd() < 0.5 ? 1 : -1)
      const toC = length(sub(c.p, h.p)) > 0.2 ? norm(sub(c.p, h.p)) : nOut
      let fl = sub(c.flow, scale(sdir, dot(c.flow, sdir)))
      fl = length(fl) < 0.1 ? nOut : norm(fl)
      if (dot(fl, nOut) < -0.2) fl = scale(fl, -1)
      let out0 = add(add(scale(nOut, G.away ?? 0.4), scale(toC, G.toward ?? 0.4)), scale(fl, G.lean ?? 0.35))
      // (`edge`: from a margin of older tissue it goes on beyond it, in its surface, turning a little up or down: the
      // older sheet extended by newer growth, so the younger generations shape the outline too.)
      if (mode === 'edge' && h.out) {
        sdir = h.t
        out0 = add(add(scale(h.out, 0.8), scale(nOut, 0.35)), scale(fl, 0.15))
      }
      out0 = norm(sub(out0, scale(sdir, dot(out0, sdir))))
      // (It leans out more than it hangs: never steeply down, so nothing dangles below the formation.)
      if (G.maxDown !== undefined && out0[1] < -G.maxDown) out0 = norm([out0[0], -G.maxDown, out0[2]])
      const curl = (rnd() < 0.5 ? -1 : 1) * rand(mode === 'edge' ? (G.edgeCurl ?? G.curl) : G.curl)
      const twist = (rnd() - 0.5) * (G.twist ?? 0.8)
      const nu2 = clamp(Math.round(L / G.ds) + 1, 5, 18)
      const nv2 = G.nv ?? 6
      const dirs = []
      const spine = []
      for (let i = 0; i < nu2; i++) {
        dirs.push(norm(rot(out0, sdir, (curl * i) / (nu2 - 1))))
        spine.push(i ? add(spine[i - 1], scale(dirs[i - 1], L / (nu2 - 1))) : h.p)
      }
      const maxRise = mode === 'edge' ? (G.edgeRise ?? G.maxRise) : G.maxRise
      if (maxRise !== undefined && spine.some((q) => q[1] > h.p[1] + maxRise)) return null
      if (G.maxDrop !== undefined && spine.some((q) => q[1] < h.p[1] - G.maxDrop)) return null
      const at = (i, j) => {
        const u = i / (nu2 - 1)
        const v = (j / (nv2 - 1)) * 2 - 1
        const w = mix(Ls / 2, Wend / 2, smoothstep(0, 0.75, u)) * tip((1 - u) * L, Math.max(0.05, Wend * 0.5))
        const across = norm(rot(sdir, dirs[i], twist * u))
        const nn = norm(cross(across, dirs[i]))
        const p = add(add(spine[i], scale(across, v * w)), scale(nn, (G.cup ?? 0.15) * (1 - v * v) * w))
        return [p[0], Math.max(floorAt(p[0], p[2]) + 0.05, p[1]), p[2]]
      }
      const sheet = createSheet(nu2, nv2, at)
      for (let j = 0; j < nv2; j++) pin(sheet, j * nu2, at(0, j))
      const growth = (i, j, t) => {
        const u = i / (nu2 - 1)
        const v = (j / (nv2 - 1)) * 2 - 1
        return [1 + t * (G.ga ?? 0.12) * u, 1 + t * (G.gc ?? 0.4) * u * (0.3 + 0.7 * v * v)]
      }
      const N2 = nu2 * nv2
      solveSheet(sheet, { steps: G.steps ?? 140, iterations: 5, gravity: 0.0004, damping: 0.9, bend: G.bend ?? 0.4, growth, growEvery: 7, ground: floorAt, friction: 0.9, thickness: Math.min(0.08, (L / (nu2 - 1)) * 0.45), selfEvery: 2, lift: new Float32Array(N2).fill(0.0003) })
      smoothSheet(sheet, { passes: 2, ground: floorAt })
      // (As grown, not only as laid: nothing hangs further below its host than `maxDrop`, nor lower than `minH` above the
      // ground.)
      if (G.maxDrop !== undefined) for (let n = 0; n < N2; n++) if (sheet.x[n * 3 + 1] < h.p[1] - G.maxDrop) return null
      if (G.minH !== undefined) for (let n = 0; n < N2; n++) if (sheet.x[n * 3 + 1] - floorAt(sheet.x[n * 3], sheet.x[n * 3 + 2]) < G.minH) return null
      return sheet
    }

    /** A web of generation G spanning from host h to host h2 (another sheet): held at both, sagging, buckled. */
    const span = (h, h2, G) => {
      const L = length(sub(h2.p, h.p))
      const T = norm(sub(h2.p, h.p))
      let acr = add(h.t, scale(h2.t, dot(h.t, h2.t) < 0 ? -1 : 1))
      acr = sub(acr, scale(T, dot(acr, T)))
      if (length(acr) < 0.1) acr = cross(T, UP)
      acr = norm(acr)
      let down = sub([0, -1, 0], scale(T, -T[1]))
      down = length(down) < 0.1 ? norm(cross(acr, T)) : norm(down)
      const w0 = rand(G.src) * 0.6
      const w1 = rand(G.src) * 0.6
      const sag = (G.bridgeSag ?? 0.16) * L
      const nu2 = clamp(Math.round(L / G.ds) + 1, 5, 18)
      const nv2 = G.nv ?? 6
      const at = (i, j) => {
        const u = i / (nu2 - 1)
        const v = (j / (nv2 - 1)) * 2 - 1
        const w = mix(w0, w1, u) * (1 - 0.35 * Math.sin(Math.PI * u))
        const p = add(add(add(h.p, scale(T, u * L)), scale(acr, v * w)), scale(down, sag * Math.sin(Math.PI * u)))
        return [p[0], Math.max(floorAt(p[0], p[2]) + 0.05, p[1]), p[2]]
      }
      const sheet = createSheet(nu2, nv2, at)
      for (let j = 0; j < nv2; j++) {
        pin(sheet, j * nu2, at(0, j))
        pin(sheet, j * nu2 + nu2 - 1, at(nu2 - 1, j))
      }
      const growth = (i, j, t) => {
        const v = (j / (nv2 - 1)) * 2 - 1
        return [1 + t * 0.06, 1 + t * (G.gc ?? 0.4) * (0.3 + 0.7 * v * v)]
      }
      solveSheet(sheet, { steps: G.steps ?? 140, iterations: 5, gravity: 0.0004, damping: 0.9, bend: G.bend ?? 0.4, growth, growEvery: 7, ground: floorAt, friction: 0.9, thickness: Math.min(0.08, (L / (nu2 - 1)) * 0.45), selfEvery: 2 })
      smoothSheet(sheet, { passes: 2, ground: floorAt })
      const lowest = Math.min(h.p[1], h2.p[1]) - (G.maxDrop ?? 9)
      for (let n = 0; n < nu2 * nv2; n++) if (sheet.x[n * 3 + 1] < lowest) return null
      return sheet
    }

    // --- Rising growth (`AC.rise`, docs/61): where the formation meets the ground (its courses' sources and
    // landings) and beneath its most mature accumulation, a few sheets grow up from a shared foundation into the tissue
    // above: each broad where it spreads on the ground (as the residents' sources do), drawn in as it rises, spreading
    // again into the tissue it reaches, turning as it goes (a twisted saddle), held at both ends and buckled by its
    // margins; at their own angles round the foundation, overlapping. Support grown from the same membranes, not a
    // column: the generations then accrete on them too.
    if (AC.rise) {
      const RS = AC.rise
      const sites = []
      for (const g of grown) {
        // (`at`: only these courses' ground contacts.)
        if (RS.at && !RS.at.includes(g.C.id)) continue
        const n = g.C.sp.length
        if (g.C.grounded) sites.push({ p: g.C.sp[0], m: g.Ms[0], kind: 'source' })
        if (g.C.landed) sites.push({ p: g.C.sp[n - 1], m: g.Ms[g.Ms.length - 1], kind: 'landing' })
      }
      const cands = []
      for (let k = 0; k < (RS.samples ?? 500); k++) {
        const c = sampleField()
        if (c.m < (RS.from ?? 0.55)) continue
        const x = c.p[0]
        const z = c.p[2]
        const gy = ground(x, z)
        if (gy < input.waterY + 0.03 || nearFoot(x, z) < (RS.clear ?? 2.0) || input.nearJoin(x, z) < 0.9) continue
        if (hostsIn([x, gy, z], RS.reach ?? 2.6, RS.minTop ?? 1.8, RS.maxTop ?? 4.6).length < 6) continue
        cands.push({ p: [x, gy, z], m: c.m, kind: 'beneath' })
      }
      cands.sort((a, b) => b.m - a.m)
      for (const q of cands) {
        if (sites.filter((t) => t.kind === 'beneath').length >= (RS.beneath ?? 2)) break
        if (sites.some((t) => Math.hypot(t.p[0] - q.p[0], t.p[2] - q.p[2]) < (RS.spacing ?? 5))) continue
        sites.push(q)
      }
      const support = (src, top) => {
        const H = top.p[1] - src[1]
        const hd = [top.p[0] - src[0], 0, top.p[2] - src[2]]
        const hl = Math.hypot(hd[0], hd[2]) || 1e-3
        const outd = [hd[0] / hl, 0, hd[2] / hl]
        const P0 = src
        const P1 = add(src, add(scale(UP, H * 0.5), scale(outd, hl * 0.2)))
        const P2 = add(top.p, add(scale(UP, -H * 0.35), scale(outd, -hl * 0.15)))
        const P3 = top.p
        const bez = (u) => {
          const a = (1 - u) ** 3
          const b = 3 * (1 - u) ** 2 * u
          const c = 3 * (1 - u) * u * u
          const d = u ** 3
          return [0, 1, 2].map((k) => a * P0[k] + b * P1[k] + c * P2[k] + d * P3[k])
        }
        let L = 0
        let prev = P0
        for (let u = 0.05; u <= 1.0001; u += 0.05) {
          const q = bez(u)
          L += length(sub(q, prev))
          prev = q
        }
        const nu2 = clamp(Math.round(L / (RS.ds ?? 0.2)) + 1, 8, 36)
        const nv2 = RS.nv ?? 7
        const spine = Array.from({ length: nu2 }, (_, i) => bez(i / (nu2 - 1)))
        const T = spine.map((q, i) => norm(sub(spine[Math.min(nu2 - 1, i + 1)], spine[Math.max(0, i - 1)])))
        const a0 = norm(cross(UP, outd))
        const twist = (rnd() < 0.5 ? -1 : 1) * rand(RS.twist ?? [0.8, 0.9])
        const wb = rand(RS.base ?? [0.45, 0.35])
        const ww = rand(RS.waist ?? [0.14, 0.1])
        const wt = rand(RS.top ?? [0.35, 0.3])
        const at = (i, j) => {
          const u = i / (nu2 - 1)
          const v = (j / (nv2 - 1)) * 2 - 1
          let acr = rot(a0, T[i], twist * u)
          acr = norm(sub(acr, scale(T[i], dot(acr, T[i]))))
          const w = ww + (wb - ww) * Math.pow(1 - smoothstep(0, 0.42, u), 1.6) + (wt - ww) * Math.pow(smoothstep(0.5, 1, u), 1.4)
          const nn = norm(cross(acr, T[i]))
          const p = add(add(spine[i], scale(acr, v * w)), scale(nn, (RS.cup ?? 0.2) * (1 - v * v) * w))
          return [p[0], Math.max(floorAt(p[0], p[2]) + 0.02, p[1]), p[2]]
        }
        const sheet = createSheet(nu2, nv2, at)
        for (let j = 0; j < nv2; j++) {
          pin(sheet, j * nu2, at(0, j))
          pin(sheet, j * nu2 + 1, at(1, j))
          pin(sheet, j * nu2 + nu2 - 1, at(nu2 - 1, j))
        }
        const growth = (i, j, t) => {
          const v = (j / (nv2 - 1)) * 2 - 1
          return [1 + t * (RS.ga ?? 0.04), 1 + t * (RS.gc ?? 0.3) * (0.3 + 0.7 * v * v)]
        }
        solveSheet(sheet, { steps: RS.steps ?? 160, iterations: 5, gravity: 0.0003, damping: 0.9, bend: RS.bend ?? 0.45, growth, growEvery: 7, ground: floorAt, friction: 0.9, thickness: 0.08, selfEvery: 2 })
        smoothSheet(sheet, { passes: 2, ground: floorAt })
        // (Clear of the residents and the joins, or not grown.)
        for (let n = 0; n < nu2 * nv2; n++) {
          const x = sheet.x[n * 3]
          const z = sheet.x[n * 3 + 2]
          const hg = sheet.x[n * 3 + 1] - floorAt(x, z)
          if ((hg < 1.25 && nearFoot(x, z) < 0.85) || (hg < 0.45 && input.nearJoin(x, z) < 0.4)) return null
        }
        return sheet
      }
      const rgeos = []
      stats.riseSites = sites.map((t) => t.kind)
      stats.rise = 0
      for (const site of sites) {
        const many = Math.round(rand(RS.per ?? [3, 2]))
        const tops = []
        for (let k = 0; k < many; k++) {
          let src = null
          for (let t = 0; t < 10 && !src; t++) {
            const a = rnd() * Math.PI * 2
            const r = (RS.spread ?? 1.3) * Math.sqrt(rnd())
            const x = site.p[0] + Math.cos(a) * r
            const z = site.p[2] + Math.sin(a) * r
            const gy = ground(x, z)
            if (gy < input.waterY + 0.03 || nearFoot(x, z) < (RS.clear ?? 2.0) - 0.4 || input.nearJoin(x, z) < 0.8) continue
            src = [x, gy + 0.02, z]
          }
          if (!src) continue
          // (Tissue it can reach, at least `minLean` away across the ground: it leans into what it carries.)
          const list = hostsIn(src, RS.reach ?? 2.6, RS.minTop ?? 1.8, RS.maxTop ?? 4.6).filter((h) => Math.hypot(h.p[0] - src[0], h.p[2] - src[2]) >= (RS.minLean ?? 0))
          if (!list.length) continue
          let top = null
          for (let t = 0; t < 14 && !top; t++) {
            const h = list[Math.floor(rnd() * list.length)]
            const az = Math.atan2(h.p[2] - src[2], h.p[0] - src[0])
            if (tops.some((b) => Math.abs(Math.atan2(Math.sin(az - b), Math.cos(az - b))) < (RS.apart ?? 0.8))) continue
            top = h
            tops.push(az)
          }
          if (!top) continue
          const sheet = support(src, top)
          if (!sheet) continue
          const fine = refineSheet(sheet, RS.refine ?? 3)
          const mS = clamp(site.m, 0.35, 1)
          const geo = film(fine, (u) => clamp(mS * (0.65 + 0.35 * Math.abs(2 * u - 1)), 0, 1), { edges: [true, true, false, false], alphaScale: RS.alpha ?? 1, edgeW: RS.edgeW ?? null })
          if (!geo) continue
          rgeos.push(geo)
          addHosts(sheet, 0, (u) => mS * (0.7 + 0.3 * u), 1)
          stats.rise++
        }
      }
      if (rgeos.length) {
        const geo = mergeGeos(rgeos)
        geo.userData.part = 'rise'
        forms.push({ geometry: geo, look: RS.look ?? P.look ?? null, course: 'rise' })
      }
    }

    AC.gens.forEach((G, gi) => {
      const gen = gi + 1
      const geos = []
      const roots = []
      const elements = []
      let placed = 0
      // (`samples`: a fixed number of opportunities, so how many units grow is the field's outcome (the record's, with
      // history); otherwise a target count, which the budget below always reaches.)
      const going = (tries) => (G.samples ? tries < G.samples : placed < G.count && tries < G.count * 14)
      const modes = { grow: 0, edge: 0, bridge: 0, chain: 0 }
      for (let tries = 0; going(tries); tries++) {
        const c = sampleField()
        if (c.m < (G.from ?? 0.3) || rnd() > Math.pow(c.m, G.power ?? 2)) continue
        // How it attaches: grown out of older tissue (as before), out of a margin (`edge`), spanning to a neighbouring
        // sheet (`bridge`, more likely the more mature), or on from its own generation (`chain`: an existing unit
        // developed further, more likely the more mature).
        let mode = 'grow'
        if (G.edge || G.bridge || G.chain) {
          const r = rnd()
          const e = G.edge ?? 0
          const b = e + (G.bridge ?? 0) * c.m
          if (r < e) mode = 'edge'
          else if (r < b) mode = 'bridge'
          else if (r < b + (G.chain ?? 0) * c.m) mode = 'chain'
        }
        // (`edgeGen`: from the margins of which generation; the primaries' by default.)
        const h = mode === 'edge' ? nearestHost(c.p, G.edgeReach ?? 2.6, G.edgeGen ?? 0, (q) => !!q.out && q.gen >= (G.edgeFrom ?? 0)) : mode === 'chain' ? nearestHost(c.p, G.reach ?? 1.8, gen, (q) => q.gen === gen) : nearestHost(c.p, G.reach ?? 1.8, gen)
        if (!h) continue
        if (roots.some((r) => length(sub(r, h.p)) < (G.space ?? 0.5))) continue
        // (`cover`: only between layers of the body (older tissue of other sheets above it and below it, within
        // [radius, depth]), so what accumulates is held inside the formation and seen through its clearer layers.)
        if (G.cover && mode !== 'edge') {
          const others = (list) => list.some((q) => q.gen === 0 && q.sid !== h.sid)
          if (!others(hostsIn(h.p, G.cover[0], 0.2, G.cover[1])) || !others(hostsIn(h.p, G.cover[0], -G.cover[1], -0.2))) continue
        }
        let sheet = null
        let edgesF = [true, true, false, true]
        if (mode === 'bridge') {
          const h2 = nearestHost(h.p, G.bridgeReach ?? 2.2, gen, (q) => q.sid !== h.sid, 0.6)
          if (!h2) continue
          sheet = span(h, h2, G)
          edgesF = [true, true, false, false]
        } else sheet = unit(h, G, c, mode)
        if (!sheet) continue
        // (Accreted Habitat: clear of the residents' bodies, not only their feet.)
        if (AH && AH.crowds(sheet)) continue
        const fine = refineSheet(sheet, G.refine ?? 3)
        // (Accreted Habitat: the live maturity at which it appears, after what it grew from.)
        const ub = AH ? Math.max((G.thr ?? G.from ?? 0.3) + rnd() * (G.thrJit ?? 0.1), (h.birth ?? 0) + (AH.P.step ?? 0.03)) : DEV ? Math.max(bornAt(c.p, G.from ?? 0.3), (h.birth ?? 0) + step) : 0
        const track = AH ? [] : null
        const geo = film(fine, (u) => clamp(c.m * (G.dense ?? 0.9) * (1 - 0.35 * u), 0, 1), { edges: edgesF, alphaScale: G.alpha ?? 1, edgeW: G.edgeW ?? null, born: DEV ? (u) => [ub + 0.04 * u, DEV.dur ?? 0.06] : null, anchorAt: DEV || AH ? h.p : null, optics: G.optics ?? null, track })
        if (!geo) continue
        geos.push(geo)
        if (AH) elements.push({ count: geo.attributes.position.count, anchor: h.p, thr: ub, u: track })
        roots.push(h.p)
        addHosts(sheet, gen, (u) => c.m * (1 - 0.25 * u), 1, ub)
        placed++
        modes[mode]++
      }
      if (G.edge || G.bridge || G.chain) stats[`gen${gen}modes`] = modes
      if (geos.length) {
        const geo = mergeGeos(geos)
        // (Named, so a capture can show the generations one by one.)
        geo.userData.part = `gen${gen}`
        if (AH) {
          let start = 0
          geo.userData.elements = elements.map((e) => {
            const o = { start, count: e.count, anchor: e.anchor, thr: e.thr, u: Float32Array.from(e.u) }
            start += e.count
            return o
          })
        }
        forms.push({ geometry: geo, look: G.look ?? P.look ?? null, course: `gen${gen}` })
      }
      stats[`gen${gen}`] = placed
    })
  }

  // (A development order is in the record's time, and what grows on after its host is born a little later still, past
  // arrival: the whole build is rescaled so that everything has grown by arrival, the order kept. `devScale`: record
  // time × devScale = the films' uGrowth.)
  if (DEV) {
    let top = 0
    for (const f of forms) {
      const b = f.geometry.attributes.aBirth.array
      for (let i = 0; i < b.length; i += 2) top = Math.max(top, b[i] + b[i + 1])
    }
    const k = top > 1 ? 1 / top : 1
    for (const f of forms) {
      const attr = f.geometry.attributes.aBirth
      for (let i = 0; i < attr.array.length; i += 2) {
        attr.array[i] *= k
        attr.array[i + 1] *= k
      }
      attr.needsUpdate = true
    }
    stats.devScale = +k.toFixed(4)
  }

  // (Accreted Habitat: as developed as the live maturity at arrival says.)
  if (P.habitat && input.field) {
    const F = habitatField(P.habitat, input, floorAt)
    revealAccreted(forms, (x, z) => F.liveAt(x, z), P.habitat)
  }

  // What the visitor meets: film vertices below 2.4 m.
  const met = []
  for (const f of forms) {
    const p = f.geometry.attributes.position.array
    for (let i = 0; i < p.length; i += 12) if (p[i + 1] - ground(p[i], p[i + 2]) < 2.4) met.push(p[i], p[i + 1], p[i + 2])
  }
  stats.ms = Date.now() - t0
  const empty = new Mesh().out()
  return { kind: 'grown', speculative: true, habitat: P.habitat && input.field ? P.habitat : null, forms, bands: empty, films: empty, fine: empty, met: Float32Array.from(met), inputs: { courses: (P.courses ?? []).map((c) => c.id) }, stats }
}
