import { fbm, makeSimplex2, mulberry32 } from './noise'
import { Mesh, curveWith, transport } from './armature'
import { chunks } from './coreTissue'

/**
 * C01 minimal-surface tissue (docs/59-core-minimal.md): c01acc's accumulation (its volumes: where the formation is,
 * how mature, authored), filled with one continuous membrane that folds as concentrated membranes do: the zero set of
 * a gyroid (a minimal surface, the bicontinuous phase lipid membranes take when concentrated) in each volume's own
 * curvilinear coordinates (along it, across it, up), flattened so its surfaces lie mostly as a canopy, its cells
 * elongated along the volume's flow, warped by slow noise so it is never a lattice. Where it is young its cells are
 * large (a few broad saddle surfaces and tunnels); where it is mature they are smaller (more surfaces through one
 * another, more openings, more optical depth); where volumes overlap their fields interfere (the surface reorganises:
 * accumulation where growths meet). Its edges are where it leaves its volume, each a lip.
 * SPECULATIVE; nothing in the simulation makes or reads it. Out: `filmList` (chunks, drawn with `WOVEN` and the
 * residents' optics, `THICK_OPTICS`), stats.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const length = (a) => Math.hypot(a[0], a[1], a[2])
const TAU = Math.PI * 2
const RIM = 0.3

export function buildMinimal(input) {
  const P = input.params
  const ground = input.ground
  const floorAt = (x, z) => Math.max(ground(x, z), input.waterY)
  const rnd = mulberry32(P.seed ?? 9)
  const n2 = makeSimplex2((P.seed ?? 9) + 7)
  const feet = input.residents
  const nearFoot = (x, z) => feet.reduce((m, r) => Math.min(m, Math.hypot(x - r.x, z - r.z)), Infinity)
  const stats = { samples: 0, voxels: 0, vertices: 0, triangles: 0, chunks: 0, ms: 0 }
  const t0 = Date.now()
  const young = P.young ?? [9, 3.0, 5.5]
  const mature = P.mature ?? [4.8, 1.9, 3.2]
  const warp = P.warp ?? [0.9, 0.35, 0.6]

  // --- The volumes' axis samples: position, frame (T along, A across, U up), radii, density, and the phase along it
  // (integrated, so its cells' length can change with its maturity without distortion).
  const samples = []
  const volumes = (P.volumes ?? []).map((spec, vi) => {
    const { pts, vals } = curveWith(
      spec.pts.map((q) => [q[0], q[1], q[2]]),
      spec.pts.map((q) => [q[3], q[4], q[5] ?? 1]),
      0.1,
    )
    const ax = pts.map((p) => [p[0], floorAt(p[0], p[2]) + p[1], p[2]])
    const { T, N, B } = transport(ax)
    const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU]
    let s = 0
    let phi = ph[0]
    const list = []
    for (let i = 0; i < ax.length; i++) {
      if (i > 0) s += length(sub(ax[i], ax[i - 1]))
      // (Maturity smoothed along it over ±1.5 m.)
      let d = 0
      let n = 0
      for (let j = Math.max(0, i - 15); j <= Math.min(ax.length - 1, i + 15); j++) {
        d += vals[j][2]
        n++
      }
      d /= n
      const k = smoothstep(P.matureFrom ?? 0.55, P.matureTo ?? 0.95, d)
      const L = [mix(young[0], mature[0], k), mix(young[1], mature[1], k), mix(young[2], mature[2], k)]
      if (i > 0) phi += (TAU * length(sub(ax[i], ax[i - 1]))) / L[0]
      const U = B[i][1] < 0 ? [-B[i][0], -B[i][1], -B[i][2]] : B[i]
      const q = { p: ax[i], T: T[i], A: N[i], U, rH: vals[i][0], rV: vals[i][1], d, L, phi, vol: vi, ph }
      list.push(q)
      samples.push(q)
    }
    return { id: spec.id, list }
  })
  stats.samples = samples.length

  // A spatial hash of the samples (cells of 2.4 m: a point's samples within reach are in its 27 neighbours).
  const HC = 2.4
  const key = (i, j, k) => i * 73856093 + j * 19349663 + k * 83492791
  const hash = new Map()
  for (const q of samples) {
    const kk = key(Math.floor(q.p[0] / HC), Math.floor(q.p[1] / HC), Math.floor(q.p[2] / HC))
    if (!hash.has(kk)) hash.set(kk, [])
    hash.get(kk).push(q)
  }
  const nv = volumes.length
  const best = new Array(nv)
  const bestD = new Float64Array(nv)

  /** The field at p: g (its zero set the membrane), D (metres inside its volumes), M (maturity), w (presence). */
  const field = (x, y, z) => {
    bestD.fill(Infinity)
    best.fill(null)
    const i0 = Math.floor(x / HC)
    const j0 = Math.floor(y / HC)
    const k0 = Math.floor(z / HC)
    for (let i = i0 - 1; i <= i0 + 1; i++)
      for (let j = j0 - 1; j <= j0 + 1; j++)
        for (let k = k0 - 1; k <= k0 + 1; k++) {
          const list = hash.get(key(i, j, k))
          if (!list) continue
          for (const q of list) {
            const dx = x - q.p[0]
            const dy = y - q.p[1]
            const dz = z - q.p[2]
            const d2 = dx * dx + dy * dy + dz * dz
            if (d2 < bestD[q.vol]) {
              bestD[q.vol] = d2
              best[q.vol] = q
            }
          }
        }
    // (A slow warp, in world coordinates, so it is continuous across volumes.)
    const wf = P.warpFreq ?? 0.15
    const w1 = fbm(n2, x * wf + 3.1, z * wf - 7.3, 2)
    const w2 = fbm(n2, z * wf * 1.1 + 11.7, y * wf * 1.4 + x * wf * 0.5, 2)
    const w3 = fbm(n2, x * wf * 0.9 - 5.2, y * wf * 1.3 + 2.9, 2)
    let gs = 0
    let ws = 0
    let wmax = 0
    let D = -Infinity
    let M = 0
    for (let v = 0; v < nv; v++) {
      const q = best[v]
      if (!q) continue
      const d = [x - q.p[0], y - q.p[1], z - q.p[2]]
      const along = dot(d, q.T)
      const a = dot(d, q.A)
      const u = dot(d, q.U)
      const r = Math.hypot(a / q.rH, u / q.rV)
      const inside = 1 - r
      const Dv = inside * Math.min(q.rH, q.rV)
      if (Dv > D) D = Dv
      const w = smoothstep(-0.35, 0.35, inside)
      if (w <= 0) continue
      const X = q.phi + (TAU * (along + warp[0] * w1)) / q.L[0]
      const Y = (TAU * (u + warp[1] * w2)) / q.L[1] + q.ph[1]
      const Z = (TAU * (a + warp[2] * w3)) / q.L[2] + q.ph[2]
      const g = Math.sin(X) * Math.cos(Y) + Math.sin(Y) * Math.cos(Z) + Math.sin(Z) * Math.cos(X)
      gs += w * g
      ws += w
      wmax = Math.max(wmax, w)
      M += w * q.d
    }
    if (ws < 1e-4) return null
    // (Where volumes overlap, more mature: their histories meet.)
    M = clamp(M / ws + 0.3 * (ws - wmax), 0, 1)
    return { g: gs / ws, D, M, w: ws }
  }
  const gAt = (x, y, z) => field(x, y, z)?.g ?? 1

  // --- The grid: over the volumes' extent, evaluated only near them (mask).
  let lo = [Infinity, Infinity, Infinity]
  let hi = [-Infinity, -Infinity, -Infinity]
  for (const q of samples) {
    const r = Math.max(q.rH, q.rV) + 0.5
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], q.p[c] - r)
      hi[c] = Math.max(hi[c], q.p[c] + r)
    }
  }
  const h = P.cell ?? 0.12
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1
  const ny = Math.ceil((hi[1] - lo[1]) / h) + 1
  const nz = Math.ceil((hi[2] - lo[2]) / h) + 1
  const idx = (i, j, k) => i + nx * (j + ny * k)
  const mask = new Uint8Array(nx * ny * nz)
  // Near a volume: splat each sample's ellipse (plus 0.4 m).
  for (const q of samples) {
    const r = Math.max(q.rH, q.rV) + 0.45
    const i0 = Math.max(0, Math.floor((q.p[0] - r - lo[0]) / h))
    const i1 = Math.min(nx - 1, Math.ceil((q.p[0] + r - lo[0]) / h))
    const j0 = Math.max(0, Math.floor((q.p[1] - r - lo[1]) / h))
    const j1 = Math.min(ny - 1, Math.ceil((q.p[1] + r - lo[1]) / h))
    const k0 = Math.max(0, Math.floor((q.p[2] - r - lo[2]) / h))
    const k1 = Math.min(nz - 1, Math.ceil((q.p[2] + r - lo[2]) / h))
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const d = [lo[0] + i * h - q.p[0], lo[1] + j * h - q.p[1], lo[2] + k * h - q.p[2]]
          if (Math.abs(dot(d, q.T)) > 0.12) continue
          const rr = Math.hypot(dot(d, q.A) / (q.rH + 0.4), dot(d, q.U) / (q.rV + 0.4))
          if (rr < 1) mask[idx(i, j, k)] = 1
        }
  }
  const G = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = idx(i, j, k)
        if (!mask[q]) continue
        const f = field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h)
        if (!f) {
          mask[q] = 0
          continue
        }
        G[q] = f.g
        stats.voxels++
      }

  // --- Surface nets on the zero set (cells whose corners are all near a volume), each vertex projected onto the
  // field's zero set (the field itself, so the surface is smooth whatever the grid), normals from its gradient.
  const cx = nx - 1
  const cy = ny - 1
  const cellOf = new Int32Array(cx * cy * (nz - 1)).fill(-1)
  const cIdx = (i, j, k) => i + cx * (j + cy * k)
  const corners = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ]
  const edges = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ]
  const pos = []
  const vals = new Float32Array(8)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let ok = true
        let inside = 0
        for (let c = 0; c < 8; c++) {
          const q = idx(i + corners[c][0], j + corners[c][1], k + corners[c][2])
          if (!mask[q]) {
            ok = false
            break
          }
          vals[c] = G[q]
          if (vals[c] > 0) inside++
        }
        if (!ok || inside === 0 || inside === 8) continue
        let sx = 0
        let sy = 0
        let sz = 0
        let n = 0
        for (const [a, b] of edges) {
          if (vals[a] > 0 === vals[b] > 0) continue
          const t = vals[a] / (vals[a] - vals[b])
          sx += corners[a][0] + t * (corners[b][0] - corners[a][0])
          sy += corners[a][1] + t * (corners[b][1] - corners[a][1])
          sz += corners[a][2] + t * (corners[b][2] - corners[a][2])
          n++
        }
        cellOf[cIdx(i, j, k)] = pos.length / 3
        pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h)
      }
  const tri = []
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    tri.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const q = idx(i, j, k)
        if (!mask[q]) continue
        const a = G[q] > 0
        if (mask[idx(i + 1, j, k)] && a !== G[idx(i + 1, j, k)] > 0) quad(cellOf[cIdx(i, j - 1, k - 1)], cellOf[cIdx(i, j, k - 1)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i, j - 1, k)])
        if (mask[idx(i, j + 1, k)] && a !== G[idx(i, j + 1, k)] > 0) quad(cellOf[cIdx(i - 1, j, k - 1)], cellOf[cIdx(i - 1, j, k)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i, j, k - 1)])
        if (mask[idx(i, j, k + 1)] && a !== G[idx(i, j, k + 1)] > 0) quad(cellOf[cIdx(i - 1, j - 1, k)], cellOf[cIdx(i, j - 1, k)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i - 1, j, k)])
      }

  // Vertices onto the zero set; attributes: its outline field (inside its volumes, clear of the ground, the
  // residents' feet and the joins), maturity, optical thickness.
  const V = pos.length / 3
  const Pp = new Float32Array(V * 3)
  const Nn = new Float32Array(V * 3)
  const at = { aAlong: new Float32Array(V), aSide: new Float32Array(V), aSway: new Float32Array(V), aAge: new Float32Array(V), aThick: new Float32Array(V), aAccum: new Float32Array(V), aPhase: new Float32Array(V), aHang: new Float32Array(V) }
  const e = 0.025
  const grad = (x, y, z) => [(gAt(x + e, y, z) - gAt(x - e, y, z)) / (2 * e), (gAt(x, y + e, z) - gAt(x, y - e, z)) / (2 * e), (gAt(x, y, z + e) - gAt(x, y, z - e)) / (2 * e)]
  for (let v = 0; v < V; v++) {
    let x = pos[v * 3]
    let y = pos[v * 3 + 1]
    let z = pos[v * 3 + 2]
    for (let s = 0; s < 2; s++) {
      const g = gAt(x, y, z)
      const gr = grad(x, y, z)
      const g2 = gr[0] * gr[0] + gr[1] * gr[1] + gr[2] * gr[2]
      if (g2 < 1e-8) break
      const step = clamp(g / g2, -h * 0.6, h * 0.6)
      x -= gr[0] * step
      y -= gr[1] * step
      z -= gr[2] * step
    }
    const gr = grad(x, y, z)
    const gl = Math.hypot(gr[0], gr[1], gr[2]) || 1
    Pp[v * 3] = x
    Pp[v * 3 + 1] = y
    Pp[v * 3 + 2] = z
    Nn[v * 3] = gr[0] / gl
    Nn[v * 3 + 1] = gr[1] / gl
    Nn[v * 3 + 2] = gr[2] / gl
    const f = field(x, y, z) ?? { D: -1, M: 0 }
    const hg = y - floorAt(x, z)
    let o = (f.D - (P.edgeIn ?? 0.05) + (P.edgeNoise ?? 0.22) * fbm(n2, x * 0.4 + 5.5, z * 0.4 + y * 0.3 - 2.1, 2)) / RIM
    o = Math.min(o, (hg - 0.03) / RIM)
    if (hg < 1.3) o = Math.min(o, (nearFoot(x, z) - 0.85) / RIM)
    if (hg < 0.5) o = Math.min(o, (input.nearJoin(x, z) - 0.4) / RIM)
    at.aSway[v] = o
    at.aAge[v] = f.M
    at.aAccum[v] = f.M
    at.aHang[v] = (P.vt0 ?? 0.01) + (P.vt1 ?? 0.08) * smoothstep(0.4, 1, f.M)
    at.aAlong[v] = x * 0.8 + z * 0.6
    at.aSide[v] = y * 1.3 + z * 0.2
  }
  // Its curvature at each vertex (the change of normal per metre along its edges), for the light its folds hold
  // (computed here: a per-pixel estimate from interpolated normals shows its triangles).
  const curv = new Float32Array(V)
  for (let t = 0; t < tri.length; t += 3)
    for (const [a, b] of [
      [tri[t], tri[t + 1]],
      [tri[t + 1], tri[t + 2]],
      [tri[t + 2], tri[t]],
    ]) {
      const dn = Math.hypot(Nn[a * 3] - Nn[b * 3], Nn[a * 3 + 1] - Nn[b * 3 + 1], Nn[a * 3 + 2] - Nn[b * 3 + 2])
      const dp = Math.hypot(Pp[a * 3] - Pp[b * 3], Pp[a * 3 + 1] - Pp[b * 3 + 1], Pp[a * 3 + 2] - Pp[b * 3 + 2]) || 1
      const k = dn / dp
      if (k > curv[a]) curv[a] = k
      if (k > curv[b]) curv[b] = k
    }
  at.aCurv = new Float32Array(V)
  for (let v = 0; v < V; v++) at.aCurv[v] = 0.001 + smoothstep(1.2, 5.0, curv[v])
  // Only triangles that are drawn.
  const keep = []
  for (let t = 0; t < tri.length; t += 3) if (Math.max(at.aSway[tri[t]], at.aSway[tri[t + 1]], at.aSway[tri[t + 2]]) > -0.05) keep.push(tri[t], tri[t + 1], tri[t + 2])
  const mesh = { position: Pp, normal: Nn, index: Uint32Array.from(keep) }
  const filmList = chunks(mesh, P.chunk ?? 2.4, at)
  stats.vertices = V
  stats.triangles = keep.length / 3
  stats.chunks = filmList.length
  stats.ms = Date.now() - t0
  const empty = new Mesh().out()
  return { kind: 'minimal', speculative: true, filmList, optical: true, bands: empty, films: empty, fine: empty, met: new Float32Array(0), inputs: { volumes: volumes.map((v) => v.id) }, stats }
}
