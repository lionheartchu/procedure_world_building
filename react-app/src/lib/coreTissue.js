import { makeSimplex2 } from './noise'

/**
 * C01 tissue (docs/58-core-tissue.md): mature Core tissue as a body, not as sheets. A scalar field on a grid is built
 * from oriented, flattened kernels (lens-shaped in section: thick in its middle, thinning to rounded edges); where
 * contributions overlap they add, so overlapping growth becomes one shared, thicker body (and a bridge where two
 * courses pass close). Its surface (the field's iso level) is extracted with surface nets, each vertex projected onto
 * the iso surface, normals from the field's gradient; it is cut into chunks so they sort. The field itself (and a
 * slow noise) is kept for the material, which marches through it: its thickness, and its strata (the field's nested
 * levels, following the body's shape as growth layers do).
 */

export class Field {
  constructor(box, cell) {
    this.cell = cell
    this.min = [box[0], box[1], box[2]]
    this.n = [Math.max(2, Math.ceil((box[3] - box[0]) / cell) + 1), Math.max(2, Math.ceil((box[4] - box[1]) / cell) + 1), Math.max(2, Math.ceil((box[5] - box[2]) / cell) + 1)]
    this.data = new Float32Array(this.n[0] * this.n[1] * this.n[2])
  }
  index(i, j, k) {
    return i + this.n[0] * (j + this.n[1] * k)
  }
  /**
   * An oriented flattened kernel at c: radii ra along T, rw along W, rn along N; its middle surface bowed by `camber`
   * (offset along N by camber (1 - (b/rw)^2) rw). Adds weight (1 - r^2)^2 inside.
   */
  splat(c, T, W, N, ra, rw, rn, camber, weight, flat = 1) {
    const e = [0, 1, 2].map((q) => Math.abs(T[q]) * ra + Math.abs(W[q]) * rw + Math.abs(N[q]) * (rn + Math.abs(camber) * rw))
    const [nx, ny, nz] = this.n
    const h = this.cell
    const i0 = Math.max(0, Math.floor((c[0] - e[0] - this.min[0]) / h))
    const i1 = Math.min(nx - 1, Math.ceil((c[0] + e[0] - this.min[0]) / h))
    const j0 = Math.max(0, Math.floor((c[1] - e[1] - this.min[1]) / h))
    const j1 = Math.min(ny - 1, Math.ceil((c[1] + e[1] - this.min[1]) / h))
    const k0 = Math.max(0, Math.floor((c[2] - e[2] - this.min[2]) / h))
    const k1 = Math.min(nz - 1, Math.ceil((c[2] + e[2] - this.min[2]) / h))
    const D = this.data
    for (let k = k0; k <= k1; k++) {
      const dz = this.min[2] + k * h - c[2]
      for (let j = j0; j <= j1; j++) {
        const dy = this.min[1] + j * h - c[1]
        let idx = this.index(i0, j, k)
        for (let i = i0; i <= i1; i++, idx++) {
          const dx = this.min[0] + i * h - c[0]
          const a = dx * T[0] + dy * T[1] + dz * T[2]
          const b = dx * W[0] + dy * W[1] + dz * W[2]
          const bb = b / rw
          if (bb * bb >= 1) continue
          const n = dx * N[0] + dy * N[1] + dz * N[2] - camber * (1 - bb * bb) * rw
          // (flat > 1: a flat-topped section across its width, its edge rounded: (b/rw)^(2 flat).)
          const r2 = (a / ra) ** 2 + (flat > 1 ? (bb * bb) ** flat : bb * bb) + (n / rn) ** 2
          if (r2 < 1) D[idx] += weight * (1 - r2) * (1 - r2)
        }
      }
    }
  }
  /** A separable box blur (radius one cell, `passes` times): rounds what the grid would otherwise step. */
  blur(passes = 1) {
    const [nx, ny, nz] = this.n
    const D = this.data
    const tmp = new Float32Array(D.length)
    const axis = (stride, len, count) => {
      tmp.set(D)
      for (let q = 0; q < D.length; q++) {
        const c = Math.floor(q / stride) % len
        const a = c > 0 ? tmp[q - stride] : tmp[q]
        const b = c < len - 1 ? tmp[q + stride] : tmp[q]
        D[q] = 0.25 * a + 0.5 * tmp[q] + 0.25 * b
      }
      void count
    }
    for (let p = 0; p < passes; p++) {
      axis(1, nx)
      axis(nx, ny)
      axis(nx * ny, nz)
    }
  }
  /** A round kernel (negative weight: an opening). */
  sphere(c, r, weight) {
    this.splat(c, [1, 0, 0], [0, 0, 1], [0, 1, 0], r, r, r, 0, weight)
  }
  /** Trilinear value at a world point (0 outside the grid). */
  sample(x, y, z) {
    const h = this.cell
    const fx = (x - this.min[0]) / h
    const fy = (y - this.min[1]) / h
    const fz = (z - this.min[2]) / h
    const [nx, ny, nz] = this.n
    if (fx < 0 || fy < 0 || fz < 0 || fx > nx - 1.001 || fy > ny - 1.001 || fz > nz - 1.001) return 0
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const k = Math.floor(fz)
    const u = fx - i
    const v = fy - j
    const w = fz - k
    const D = this.data
    const a = this.index(i, j, k)
    const sx = 1
    const sy = nx
    const sz = nx * ny
    const c00 = D[a] * (1 - u) + D[a + sx] * u
    const c10 = D[a + sy] * (1 - u) + D[a + sy + sx] * u
    const c01 = D[a + sz] * (1 - u) + D[a + sz + sx] * u
    const c11 = D[a + sz + sy] * (1 - u) + D[a + sz + sy + sx] * u
    return (c00 * (1 - v) + c10 * v) * (1 - w) + (c01 * (1 - v) + c11 * v) * w
  }
  gradient(x, y, z) {
    const e = this.cell * 0.5
    return [(this.sample(x + e, y, z) - this.sample(x - e, y, z)) / (2 * e), (this.sample(x, y + e, z) - this.sample(x, y - e, z)) / (2 * e), (this.sample(x, y, z + e) - this.sample(x, y, z - e)) / (2 * e)]
  }
  max() {
    let m = 0
    for (let i = 0; i < this.data.length; i++) if (this.data[i] > m) m = this.data[i]
    return m
  }
}

/**
 * Surface nets: a vertex in every cell the iso level crosses (the mean of its edge crossings, then projected onto the
 * iso surface along the gradient), a quad across every grid edge the level crosses. Normals point out of the body
 * (down the field's gradient). Out: { position, normal, index } in world coordinates.
 */
export function surfaceNets(F, iso) {
  const [nx, ny, nz] = F.n
  const D = F.data
  const h = F.cell
  const cx = nx - 1
  const cy = ny - 1
  const cellOf = new Int32Array(cx * cy * (nz - 1)).fill(-1)
  const cIdx = (i, j, k) => i + cx * (j + cy * k)
  const pos = []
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
  const v = new Float32Array(8)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let inside = 0
        for (let c = 0; c < 8; c++) {
          v[c] = D[F.index(i + corners[c][0], j + corners[c][1], k + corners[c][2])]
          if (v[c] > iso) inside++
        }
        if (inside === 0 || inside === 8) continue
        let sx = 0
        let sy = 0
        let sz = 0
        let n = 0
        for (const [a, b] of edges) {
          if (v[a] > iso === v[b] > iso) continue
          const t = (iso - v[a]) / (v[b] - v[a])
          sx += corners[a][0] + t * (corners[b][0] - corners[a][0])
          sy += corners[a][1] + t * (corners[b][1] - corners[a][1])
          sz += corners[a][2] + t * (corners[b][2] - corners[a][2])
          n++
        }
        cellOf[cIdx(i, j, k)] = pos.length / 3
        pos.push(F.min[0] + (i + sx / n) * h, F.min[1] + (j + sy / n) * h, F.min[2] + (k + sz / n) * h)
      }
  const idx = []
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) idx.push(a, c, b, a, d, c)
    else idx.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const a = D[F.index(i, j, k)] > iso
        if (i < nx - 1 && a !== D[F.index(i + 1, j, k)] > iso) quad(cellOf[cIdx(i, j - 1, k - 1)], cellOf[cIdx(i, j, k - 1)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i, j - 1, k)], a)
        if (j < ny - 1 && a !== D[F.index(i, j + 1, k)] > iso) quad(cellOf[cIdx(i - 1, j, k - 1)], cellOf[cIdx(i - 1, j, k)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i, j, k - 1)], a)
        if (k < nz - 1 && a !== D[F.index(i, j, k + 1)] > iso) quad(cellOf[cIdx(i - 1, j - 1, k)], cellOf[cIdx(i, j - 1, k)], cellOf[cIdx(i, j, k)], cellOf[cIdx(i - 1, j, k)], a)
      }
  // Onto the iso surface (two Newton steps along the gradient), normals out of the body.
  const P = Float32Array.from(pos)
  const Nrm = new Float32Array(P.length)
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q]
    let y = P[q + 1]
    let z = P[q + 2]
    for (let s = 0; s < 2; s++) {
      const g = F.gradient(x, y, z)
      const g2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]
      if (g2 < 1e-8) break
      const d = (F.sample(x, y, z) - iso) / g2
      const step = Math.max(-h * 0.6, Math.min(h * 0.6, d))
      x -= g[0] * step
      y -= g[1] * step
      z -= g[2] * step
    }
    P[q] = x
    P[q + 1] = y
    P[q + 2] = z
    const g = F.gradient(x, y, z)
    const l = Math.hypot(g[0], g[1], g[2]) || 1
    Nrm[q] = -g[0] / l
    Nrm[q + 1] = -g[1] / l
    Nrm[q + 2] = -g[2] / l
  }
  // Triangles wound to face their normals.
  const I = Uint32Array.from(idx)
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3
    const b = I[t + 1] * 3
    const c = I[t + 2] * 3
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]]
    const e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]
    const gx = e1[1] * e2[2] - e1[2] * e2[1]
    const gy = e1[2] * e2[0] - e1[0] * e2[2]
    const gz = e1[0] * e2[1] - e1[1] * e2[0]
    if (gx * (Nrm[a] + Nrm[b] + Nrm[c]) + gy * (Nrm[a + 1] + Nrm[b + 1] + Nrm[c + 1]) + gz * (Nrm[a + 2] + Nrm[b + 2] + Nrm[c + 2]) < 0) {
      const s = I[t + 1]
      I[t + 1] = I[t + 2]
      I[t + 2] = s
    }
  }
  return { position: P, normal: Nrm, index: I }
}

/**
 * Sources grouped into clusters that touch (their extents within `link` m), each with its own tight box, so a
 * formation spread over an island is built as several small fields rather than one large one. A source is splatted
 * into every cluster's field its extent reaches, so where clusters' boxes meet, nothing is cut.
 */
export function clusterSources(src, link = 0.6) {
  const ext = src.map((q) => {
    const e = [0, 1, 2].map((k) => Math.abs(q.T[k]) * q.ra + Math.abs(q.W[k]) * q.rw + Math.abs(q.N[k]) * (q.rn + Math.abs(q.camber) * q.rw))
    return [q.c[0] - e[0], q.c[1] - e[1], q.c[2] - e[2], q.c[0] + e[0], q.c[1] + e[1], q.c[2] + e[2]]
  })
  const parent = src.map((_, i) => i)
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  const cell = 1.5
  const hash = new Map()
  ext.forEach((b, i) => {
    for (let x = Math.floor((b[0] - link) / cell); x <= Math.floor((b[3] + link) / cell); x++)
      for (let z = Math.floor((b[2] - link) / cell); z <= Math.floor((b[5] + link) / cell); z++) {
        const key = x + ',' + z
        if (!hash.has(key)) hash.set(key, [])
        hash.get(key).push(i)
      }
  })
  const overlap = (a, b) => a[0] - link < b[3] && b[0] - link < a[3] && a[1] - link < b[4] && b[1] - link < a[4] && a[2] - link < b[5] && b[2] - link < a[5]
  for (const list of hash.values())
    for (let x = 0; x < list.length; x++)
      for (let y = x + 1; y < list.length; y++) {
        const i = list[x]
        const j = list[y]
        if (find(i) !== find(j) && overlap(ext[i], ext[j])) parent[find(i)] = find(j)
      }
  const groups = new Map()
  src.forEach((_, i) => {
    const r = find(i)
    if (!groups.has(r)) groups.set(r, [])
    groups.get(r).push(i)
  })
  return [...groups.values()].map((ids) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    for (const i of ids) for (let k = 0; k < 3; k++) {
      box[k] = Math.min(box[k], ext[i][k])
      box[k + 3] = Math.max(box[k + 3], ext[i][k + 3])
    }
    return { box: box.map((v, k) => v + (k < 3 ? -0.15 : 0.15)), ids }
  })
}

/** Drop the mesh's small pieces (connected parts of fewer than `min` triangles): no flakes. */
export function dropSmall(mesh, min) {
  const { index: I } = mesh
  const nv = mesh.position.length / 3
  const parent = new Int32Array(nv).map((_, i) => i)
  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  for (let t = 0; t < I.length; t += 3) {
    const a = find(I[t])
    const b = find(I[t + 1])
    const c = find(I[t + 2])
    parent[b] = a
    parent[find(c)] = a
  }
  const count = new Map()
  for (let t = 0; t < I.length; t += 3) {
    const r = find(I[t])
    count.set(r, (count.get(r) ?? 0) + 1)
  }
  const keep = []
  for (let t = 0; t < I.length; t += 3) if (count.get(find(I[t])) >= min) keep.push(I[t], I[t + 1], I[t + 2])
  return { ...mesh, index: Uint32Array.from(keep) }
}

/** Cut a mesh into chunks (by triangle centre, cubes of `size` m), so transparent chunks sort back to front. */
export function chunks(mesh, size, attrs = {}) {
  const { position: P, normal: Nn, index: I } = mesh
  const groups = new Map()
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3
    const b = I[t + 1] * 3
    const c = I[t + 2] * 3
    const key = [0, 1, 2].map((q) => Math.floor((P[a + q] + P[b + q] + P[c + q]) / 3 / size)).join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(I[t], I[t + 1], I[t + 2])
  }
  const out = []
  for (const tri of groups.values()) {
    const map = new Map()
    const pos = []
    const nrm = []
    const at = Object.fromEntries(Object.keys(attrs).map((k) => [k, []]))
    const idx = []
    for (const v of tri) {
      if (!map.has(v)) {
        map.set(v, pos.length / 3)
        pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])
        nrm.push(Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2])
        for (const k of Object.keys(attrs)) at[k].push(attrs[k][v])
      }
      idx.push(map.get(v))
    }
    out.push({ position: Float32Array.from(pos), normal: Float32Array.from(nrm), index: Uint32Array.from(idx), attributes: Object.fromEntries(Object.entries(at).map(([k, a]) => [k, Float32Array.from(a)])) })
  }
  return out
}

/** The field and a slow noise, packed for a two-channel 3D texture (values as they are; the material normalises). */
export function fieldTexture(F, seed = 5) {
  const n2 = makeSimplex2(seed)
  const [nx, ny, nz] = F.n
  const out = new Float32Array(nx * ny * nz * 2)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = F.index(i, j, k)
        const x = F.min[0] + i * F.cell
        const y = F.min[1] + j * F.cell
        const z = F.min[2] + k * F.cell
        out[q * 2] = F.data[q]
        // (Clouds of held matter, about 0.25-0.5 m across: three planes of simplex noise, two octaves.)
        // (Clouds about 0.3-0.6 m across, from three planes so they are round in every direction, two octaves.)
        const a = n2(x * 0.95 + 3.1, z * 0.95 - 1.7) + n2(x * 0.9 + 11, y * 0.95 + 5) + n2(y * 1.0 - 7, z * 0.9 + 2)
        const b = n2(x * 2.1 - 2, z * 2.0 + 9) + n2(y * 2.1 + 4, x * 2.0 - 6) + n2(z * 2.1 + 8, y * 1.9 - 3)
        out[q * 2 + 1] = 0.5 + 0.14 * a + 0.06 * b
      }
  return { data: out, dims: [nx, ny, nz], min: F.min, cell: F.cell }
}
