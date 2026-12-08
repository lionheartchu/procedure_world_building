/**
 * Study 28B (docs/28b-expressive-morphology.md): a membrane as a sheet of
 * particles, grown and settled by position-based dynamics.
 *
 * The sheet is a grid (nu × nv) laid out by a parametric starting form.
 * Constraints hold its edges and diagonals to their rest lengths (its
 * tension) and particles two apart to theirs (its bending). Then:
 *
 *   - growth: rest lengths lengthen where a growth field says, each way at
 *     its own rate (along u, along v), so a rim growing faster than the
 *     body it is attached to has to buckle out of its surface (frills,
 *     ruffles, nested folds), as leaves, kale and fungal caps do
 *   - weight: gravity, so a sheet held at a few places drapes
 *   - pins: particles held where the body is attached
 *   - the ground: particles rest on it and grip it (friction), so a sheet
 *     that reaches it pools and creases irregularly
 *   - itself: particles are kept a thickness apart from any not close to
 *     them on the grid (a spatial hash), so folds lie over one another
 *     instead of passing through
 *   - colliders: capsules (stems) the sheet drapes over
 *
 * Deterministic: the same start and options always settle the same way.
 */

/** A sheet from a parametric form: `at(i, j)` gives particle (i, j)'s starting position. */
export function createSheet(nu, nv, at) {
  const N = nu * nv
  const x = new Float32Array(N * 3)
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = at(i, j)
      const n = (j * nu + i) * 3
      x[n] = p[0]
      x[n + 1] = p[1]
      x[n + 2] = p[2]
    }
  }
  // Constraints: [a, b, kind] — 0 along u, 1 along v, 2 diagonal, 3 skip along u, 4 skip along v.
  const pairs = []
  const add = (i0, j0, i1, j1, kind) => pairs.push(j0 * nu + i0, j1 * nu + i1, kind)
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      if (i + 1 < nu) add(i, j, i + 1, j, 0)
      if (j + 1 < nv) add(i, j, i, j + 1, 1)
      if (i + 1 < nu && j + 1 < nv) {
        add(i, j, i + 1, j + 1, 2)
        add(i + 1, j, i, j + 1, 2)
      }
      if (i + 2 < nu) add(i, j, i + 2, j, 3)
      if (j + 2 < nv) add(i, j, i, j + 2, 4)
    }
  }
  const M = pairs.length / 3
  const a = new Uint32Array(M)
  const b = new Uint32Array(M)
  const kind = new Uint8Array(M)
  const r0 = new Float32Array(M)
  for (let k = 0; k < M; k++) {
    a[k] = pairs[k * 3]
    b[k] = pairs[k * 3 + 1]
    kind[k] = pairs[k * 3 + 2]
    const p = a[k] * 3
    const q = b[k] * 3
    r0[k] = Math.hypot(x[p] - x[q], x[p + 1] - x[q + 1], x[p + 2] - x[q + 2])
  }
  const tri = []
  for (let j = 0; j + 1 < nv; j++) {
    for (let i = 0; i + 1 < nu; i++) {
      const p = j * nu + i
      // Alternate diagonals, so no grain runs through the folds.
      if ((i + j) % 2) tri.push(p, p + 1, p + nu, p + 1, p + nu + 1, p + nu)
      else tri.push(p, p + 1, p + nu + 1, p, p + nu + 1, p + nu)
    }
  }
  return { nu, nv, N, x, start: Float32Array.from(x), a, b, kind, r0, rest: Float32Array.from(r0), tri: Uint32Array.from(tri), inv: new Float32Array(N).fill(1), target: new Float32Array(N * 3) }
}

/** Hold particle n at p (or release it). */
export function pin(sheet, n, p) {
  sheet.inv[n] = 0
  sheet.target[n * 3] = p[0]
  sheet.target[n * 3 + 1] = p[1]
  sheet.target[n * 3 + 2] = p[2]
}

/**
 * Settle a sheet. `growth(i, j, t)` → [along u, along v] (multiples of the
 * starting length; t from 0 to 1 over the run); or (Study 28C) `targets`,
 * each constraint's own final multiple, reached over the run, so a sheet
 * can be compressed or folded along any direction, not only its grid's;
 * `ground(x, z)` → height; `colliders`: capsules { a, b, r }.
 * (Study 28K, each off unless given: `lift`, per particle, an upward push each step, as `gravity` pulls down;
 * `pressure`, per particle, a push along the sheet's normal each step, so a sheet held round its edges swells;
 * `stiffOf(p, q, kind)`, a constraint's own stiffness, or undefined for the default.)
 */
export function solveSheet(sheet, { steps = 240, iterations = 6, gravity = 0, damping = 0.92, stretch = 1, bend = 0.3, growth = null, targets = null, growEvery = 10, ground = null, friction = 0.8, thickness = 0, selfEvery = 2, colliders = [], memory = null, lift = null, pressure = null, stiffOf = null, ceiling = null }) {
  const { nu, N, x, a, b, kind, r0, rest, inv, target } = sheet
  // (Study 107) `ceiling` (m above the ground): lift and held air fade over its last quarter, so what a sheet holds
  // cannot raise it past it; below it, as before.
  const g0 = ceiling && ground ? Float32Array.from({ length: N }, (_, n) => ground(x[3 * n], x[3 * n + 2])) : null
  const under = (n, p) => (g0 ? Math.min(1, Math.max(0, (ceiling - (x[p + 1] - g0[n])) / (0.25 * ceiling))) : 1)
  const prev = Float32Array.from(x)
  const M = a.length
  const stiff = new Float32Array(M)
  for (let k = 0; k < M; k++) {
    stiff[k] = kind[k] >= 3 ? bend : stretch
    if (stiffOf) stiff[k] = stiffOf(a[k], b[k], kind[k]) ?? stiff[k]
  }
  let normals = null
  const ghost = sheet.ghost ?? null
  for (let n = 0; n < N; n++) {
    if (inv[n] === 0) {
      x[n * 3] = target[n * 3]
      x[n * 3 + 1] = target[n * 3 + 1]
      x[n * 3 + 2] = target[n * 3 + 2]
    }
  }
  prev.set(x)

  // Growth, per particle (along u, along v), applied to each constraint by its two ends.
  const gu = new Float32Array(N).fill(1)
  const gv = new Float32Array(N).fill(1)
  const regrow = (t) => {
    for (let n = 0; n < N; n++) {
      const [u, v] = growth(n % nu, Math.floor(n / nu), t)
      gu[n] = u
      gv[n] = v
    }
    for (let k = 0; k < M; k++) {
      const p = a[k]
      const q = b[k]
      const u = 0.5 * (gu[p] + gu[q])
      const v = 0.5 * (gv[p] + gv[q])
      const kd = kind[k]
      rest[k] = r0[k] * (kd === 0 || kd === 3 ? u : kd === 1 || kd === 4 ? v : Math.sqrt(0.5 * (u * u + v * v)))
    }
  }

  // The spatial hash for self-contact.
  const cell = Math.max(thickness, 1e-3)
  const tableSize = 1 << Math.ceil(Math.log2(N * 2))
  const cellStart = new Int32Array(tableSize + 1)
  const cellEntries = new Int32Array(N)
  const hash = (xi, yi, zi) => (Math.abs((xi * 92837111) ^ (yi * 689287499) ^ (zi * 283923481)) % tableSize)
  const contact = () => {
    cellStart.fill(0)
    for (let n = 0; n < N; n++) cellStart[hash(Math.floor(x[n * 3] / cell), Math.floor(x[n * 3 + 1] / cell), Math.floor(x[n * 3 + 2] / cell))]++
    let s = 0
    for (let h = 0; h < tableSize; h++) {
      s += cellStart[h]
      cellStart[h] = s
    }
    cellStart[tableSize] = s
    for (let n = 0; n < N; n++) cellEntries[--cellStart[hash(Math.floor(x[n * 3] / cell), Math.floor(x[n * 3 + 1] / cell), Math.floor(x[n * 3 + 2] / cell))]] = n
    const t2 = thickness * thickness
    for (let n = 0; n < N; n++) {
      if (ghost && ghost[n]) continue
      const xi = Math.floor(x[n * 3] / cell)
      const yi = Math.floor(x[n * 3 + 1] / cell)
      const zi = Math.floor(x[n * 3 + 2] / cell)
      const ni = n % nu
      const nj = Math.floor(n / nu)
      for (let dz = -1; dz <= 1; dz++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const h = hash(xi + dx, yi + dy, zi + dz)
            for (let e = cellStart[h]; e < cellStart[h + 1]; e++) {
              const m = cellEntries[e]
              if (m <= n || (ghost && ghost[m])) continue
              const mi = m % nu
              const mj = Math.floor(m / nu)
              // Neighbours on the sheet are held by its constraints, not pushed apart.
              if (Math.abs(mi - ni) <= 3 && Math.abs(mj - nj) <= 3) continue
              const ex = x[m * 3] - x[n * 3]
              const ey = x[m * 3 + 1] - x[n * 3 + 1]
              const ez = x[m * 3 + 2] - x[n * 3 + 2]
              const d2 = ex * ex + ey * ey + ez * ez
              if (d2 >= t2 || d2 < 1e-12) continue
              const w = inv[n] + inv[m]
              if (!w) continue
              const d = Math.sqrt(d2)
              const c = (thickness - d) / (d * w)
              x[n * 3] -= ex * c * inv[n]
              x[n * 3 + 1] -= ey * c * inv[n]
              x[n * 3 + 2] -= ez * c * inv[n]
              x[m * 3] += ex * c * inv[m]
              x[m * 3 + 1] += ey * c * inv[m]
              x[m * 3 + 2] += ez * c * inv[m]
            }
          }
        }
      }
    }
  }

  for (let step = 0; step < steps; step++) {
    if (growth && step % growEvery === 0) regrow(Math.min(1, step / (steps * 0.75)))
    if (targets && step % growEvery === 0) {
      const t = Math.min(1, step / (steps * 0.75))
      for (let k = 0; k < M; k++) rest[k] = r0[k] * (1 + (targets[k] - 1) * t)
    }
    if (pressure && step % growEvery === 0) normals = sheetNormals(x, sheet.tri)
    // Move on (Verlet), under weight (and, where given, lift and pressure).
    for (let n = 0; n < N; n++) {
      if (inv[n] === 0) continue
      const p = n * 3
      let vx = (x[p] - prev[p]) * damping
      const up = under(n, p)
      let vy = (x[p + 1] - prev[p + 1]) * damping - gravity + (lift ? (lift[n] > 0 ? lift[n] * up : lift[n]) : 0)
      let vz = (x[p + 2] - prev[p + 2]) * damping
      if (normals) {
        const f = pressure[n] * (normals[p + 1] > 0 ? up : 1)
        vx += normals[p] * f
        vy += normals[p + 1] * f
        vz += normals[p + 2] * f
      }
      prev[p] = x[p]
      prev[p + 1] = x[p + 1]
      prev[p + 2] = x[p + 2]
      x[p] += vx
      x[p + 1] += vy
      x[p + 2] += vz
    }
    for (let it = 0; it < iterations; it++) {
      // Alternate the order, so no direction is favoured.
      const forward = (it + step) % 2 === 0
      for (let kk = 0; kk < M; kk++) {
        const k = forward ? kk : M - 1 - kk
        const p = a[k]
        const q = b[k]
        const w = inv[p] + inv[q]
        if (!w) continue
        const P = p * 3
        const Q = q * 3
        const ex = x[Q] - x[P]
        const ey = x[Q + 1] - x[P + 1]
        const ez = x[Q + 2] - x[P + 2]
        const d = Math.sqrt(ex * ex + ey * ey + ez * ez)
        if (d < 1e-9) continue
        const c = ((d - rest[k]) / (d * w)) * stiff[k]
        x[P] += ex * c * inv[p]
        x[P + 1] += ey * c * inv[p]
        x[P + 2] += ez * c * inv[p]
        x[Q] -= ex * c * inv[q]
        x[Q + 1] -= ey * c * inv[q]
        x[Q + 2] -= ez * c * inv[q]
      }
      // A remembered form, where given: some particles pulled back toward their start.
      if (memory) {
        for (let n = 0; n < N; n++) {
          const s = memory[n]
          if (!s || inv[n] === 0) continue
          const p = n * 3
          x[p] += (sheet.start[p] - x[p]) * s
          x[p + 1] += (sheet.start[p + 1] - x[p + 1]) * s
          x[p + 2] += (sheet.start[p + 2] - x[p + 2]) * s
        }
      }
    }
    if (thickness > 0 && step % selfEvery === 0) contact()
    for (const c of colliders) {
      const abx = c.b[0] - c.a[0]
      const aby = c.b[1] - c.a[1]
      const abz = c.b[2] - c.a[2]
      const ll = abx * abx + aby * aby + abz * abz
      for (let n = 0; n < N; n++) {
        if (inv[n] === 0) continue
        const p = n * 3
        const t = Math.max(0, Math.min(1, ((x[p] - c.a[0]) * abx + (x[p + 1] - c.a[1]) * aby + (x[p + 2] - c.a[2]) * abz) / ll))
        const cx = c.a[0] + abx * t
        const cy = c.a[1] + aby * t
        const cz = c.a[2] + abz * t
        const ex = x[p] - cx
        const ey = x[p + 1] - cy
        const ez = x[p + 2] - cz
        const d = Math.hypot(ex, ey, ez)
        if (d < c.r && d > 1e-9) {
          const s = c.r / d
          x[p] = cx + ex * s
          x[p + 1] = cy + ey * s
          x[p + 2] = cz + ez * s
        }
      }
    }
    if (ground) {
      for (let n = 0; n < N; n++) {
        if (inv[n] === 0) continue
        const p = n * 3
        const g = ground(x[p], x[p + 2]) + 0.012
        if (x[p + 1] < g) {
          x[p + 1] = g
          // It grips where it lies.
          prev[p] += (x[p] - prev[p]) * friction
          prev[p + 2] += (x[p + 2] - prev[p + 2]) * friction
          prev[p + 1] = g
        }
      }
    }
  }
  return sheet
}

/** Area-weighted vertex normals for a sheet (or any positions and triangles). */
export function sheetNormals(x, tri) {
  const nrm = new Float32Array(x.length)
  for (let t = 0; t < tri.length; t += 3) {
    const A = tri[t] * 3
    const B = tri[t + 1] * 3
    const C = tri[t + 2] * 3
    const ux = x[B] - x[A]
    const uy = x[B + 1] - x[A + 1]
    const uz = x[B + 2] - x[A + 2]
    const vx = x[C] - x[A]
    const vy = x[C + 1] - x[A + 1]
    const vz = x[C + 2] - x[A + 2]
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    for (const P of [A, B, C]) {
      nrm[P] += nx
      nrm[P + 1] += ny
      nrm[P + 2] += nz
    }
  }
  for (let p = 0; p < nrm.length; p += 3) {
    const l = Math.hypot(nrm[p], nrm[p + 1], nrm[p + 2]) || 1
    nrm[p] /= l
    nrm[p + 1] /= l
    nrm[p + 2] /= l
  }
  return nrm
}

/**
 * Smooth a settled sheet without shrinking it (Taubin: a step in, a step
 * back out), leaving held particles where they are: the solver's last
 * small crinkles go, its folds stay. Never below the ground.
 */
export function smoothSheet(sheet, { passes = 2, lambda = 0.5, mu = -0.53, ground = null } = {}) {
  const { nu, nv, N, x, inv } = sheet
  const ghost = sheet.ghost ?? null
  const tmp = new Float32Array(N * 3)
  const step = (f) => {
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const n = j * nu + i
        let sx = 0
        let sy = 0
        let sz = 0
        let k = 0
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const ii = i + di
          const jj = j + dj
          if (ii < 0 || jj < 0 || ii >= nu || jj >= nv) continue
          if (ghost && ghost[jj * nu + ii]) continue
          const m = (jj * nu + ii) * 3
          sx += x[m]
          sy += x[m + 1]
          sz += x[m + 2]
          k++
        }
        const p = n * 3
        if (inv[n] === 0 || !k) {
          tmp[p] = x[p]
          tmp[p + 1] = x[p + 1]
          tmp[p + 2] = x[p + 2]
          continue
        }
        tmp[p] = x[p] + f * (sx / k - x[p])
        tmp[p + 1] = x[p + 1] + f * (sy / k - x[p + 1])
        tmp[p + 2] = x[p + 2] + f * (sz / k - x[p + 2])
      }
    }
    x.set(tmp)
  }
  for (let k = 0; k < passes; k++) {
    step(lambda)
    step(mu)
  }
  if (ground) for (let n = 0; n < N; n++) x[n * 3 + 1] = Math.max(x[n * 3 + 1], ground(x[n * 3], x[n * 3 + 2]) + 0.008)
  return sheet
}

/**
 * Keep only part of a sheet (Study 28C: a lamina of any outline): particles
 * outside `keep` become ghosts, held where they are and touching nothing,
 * and every constraint and triangle reaching them goes.
 */
export function restrictSheet(sheet, keep) {
  const { a, b, kind, r0, tri } = sheet
  const idx = []
  for (let k = 0; k < a.length; k++) if (keep[a[k]] && keep[b[k]]) idx.push(k)
  sheet.a = Uint32Array.from(idx, (k) => a[k])
  sheet.b = Uint32Array.from(idx, (k) => b[k])
  sheet.kind = Uint8Array.from(idx, (k) => kind[k])
  sheet.r0 = Float32Array.from(idx, (k) => r0[k])
  sheet.rest = Float32Array.from(sheet.r0)
  const t = []
  for (let k = 0; k < tri.length; k += 3) if (keep[tri[k]] && keep[tri[k + 1]] && keep[tri[k + 2]]) t.push(tri[k], tri[k + 1], tri[k + 2])
  sheet.tri = Uint32Array.from(t)
  sheet.ghost = new Uint8Array(sheet.N)
  for (let n = 0; n < sheet.N; n++) {
    if (keep[n]) continue
    sheet.ghost[n] = 1
    sheet.inv[n] = 0
    sheet.target.set(sheet.x.subarray(n * 3, n * 3 + 3), n * 3)
  }
  return sheet
}

/** A constraint's direction in the sheet's own grid (du, dv), unit length; for rules that act along a direction on the sheet. */
export function constraintDirection(sheet, k) {
  const { nu, a, b } = sheet
  const du = (b[k] % nu) - (a[k] % nu)
  const dv = Math.floor(b[k] / nu) - Math.floor(a[k] / nu)
  const l = Math.hypot(du, dv) || 1
  return [du / l, dv / l]
}

/**
 * A settled sheet refined `factor` times finer by smooth (Catmull-Rom)
 * interpolation of its particles (Study 28C): the mechanics solved on a
 * coarse lattice, where only long waves can form, and the surface drawn
 * fine and smooth. A fine point is kept where all four coarse particles
 * round it are. (Study 28E: `basis: 'bspline'`, a uniform cubic B-spline
 * instead, its end rows extrapolated so the edges stay where they were:
 * smoother still, its curvature continuous, so a broad curved sheet is not
 * lit in bands a coarse row apart, as Catmull-Rom's can be.)
 */
export function refineSheet(sheet, factor, { basis = 'catmullrom' } = {}) {
  const { nu, nv, x } = sheet
  const ghost = sheet.ghost ?? null
  const fu = (nu - 1) * factor + 1
  const fv = (nv - 1) * factor + 1
  const bspline = basis === 'bspline'
  // Beyond an edge: clamped (Catmull-Rom), or extrapolated (B-spline, so it interpolates its edge).
  const P = (i, j, c) => {
    if (!bspline) return x[(clampIndex(j, nv) * nu + clampIndex(i, nu)) * 3 + c]
    const ii = clampIndex(i, nu)
    const jj = clampIndex(j, nv)
    const at = (a, b) => x[(b * nu + a) * 3 + c]
    let v = at(ii, jj)
    if (i < 0) v = 2 * at(0, jj) - at(1, jj)
    else if (i >= nu) v = 2 * at(nu - 1, jj) - at(nu - 2, jj)
    if (j < 0) v += 2 * at(ii, 0) - at(ii, 1) - at(ii, jj)
    else if (j >= nv) v += 2 * at(ii, nv - 1) - at(ii, nv - 2) - at(ii, jj)
    return v
  }
  const cr = bspline
    ? (p0, p1, p2, p3, t) => ((1 - t) ** 3 * p0 + (3 * t ** 3 - 6 * t * t + 4) * p1 + (-3 * t ** 3 + 3 * t * t + 3 * t + 1) * p2 + t ** 3 * p3) / 6
    : (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
  const fine = createSheet(fu, fv, (I, J) => {
    const i = Math.min(nu - 2, Math.floor(I / factor))
    const j = Math.min(nv - 2, Math.floor(J / factor))
    const s = I / factor - i
    const t = J / factor - j
    const out = [0, 0, 0]
    for (let c = 0; c < 3; c++) {
      const row = (jj) => cr(P(i - 1, jj, c), P(i, jj, c), P(i + 1, jj, c), P(i + 2, jj, c), s)
      out[c] = cr(row(j - 1), row(j), row(j + 1), row(j + 2), t)
    }
    return out
  })
  if (ghost) {
    const keep = new Uint8Array(fine.N)
    for (let J = 0; J < fv; J++) {
      for (let I = 0; I < fu; I++) {
        const i = Math.min(nu - 2, Math.floor(I / factor))
        const j = Math.min(nv - 2, Math.floor(J / factor))
        const ok = !ghost[j * nu + i] && !ghost[j * nu + i + 1] && !ghost[(j + 1) * nu + i] && !ghost[(j + 1) * nu + i + 1]
        keep[J * fu + I] = ok ? 1 : 0
      }
    }
    restrictSheet(fine, keep)
  }
  return fine
}

const clampIndex = (i, n) => (i < 0 ? 0 : i >= n ? n - 1 : i)
