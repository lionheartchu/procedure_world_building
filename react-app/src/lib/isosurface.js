/**
 * Study 28B (docs/28b-expressive-morphology.md): a surface where a field
 * crosses zero, meshed by surface nets.
 *
 * The field is sampled on a grid. Every grid cube the surface passes
 * through gets one vertex (the mean of the points where the surface crosses
 * its edges), every grid edge it crosses gets a quad joining the four cubes
 * round that edge, and each vertex is then moved onto the surface itself
 * (Newton steps along the field's gradient) and given the gradient as its
 * normal. So any topology a field describes (fused lobes, tunnels,
 * openings with rolled rims, walls inside) comes out as one closed,
 * smoothly lit mesh.
 */

/**
 * `field(x, y, z)` → signed value (negative inside); `bounds` [x0, y0, z0,
 * x1, y1, z1]; `cell` the grid spacing. Returns { position, normal, index }.
 */
export function surfaceNets(field, bounds, cell, { project = 2 } = {}) {
  const [x0, y0, z0, x1, y1, z1] = bounds
  const nx = Math.ceil((x1 - x0) / cell) + 1
  const ny = Math.ceil((y1 - y0) / cell) + 1
  const nz = Math.ceil((z1 - z0) / cell) + 1
  const sx = nx
  const sxy = nx * ny
  const v = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++) {
    const z = z0 + k * cell
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * cell
      let o = k * sxy + j * sx
      for (let i = 0; i < nx; i++) v[o++] = field(x0 + i * cell, y, z)
    }
  }

  // One vertex per cube the surface passes through.
  const vid = new Int32Array(nx * ny * nz).fill(-1)
  const pos = []
  const corner = [0, 1, sx, sx + 1, sxy, sxy + 1, sxy + sx, sxy + sx + 1]
  const offs = [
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
  const c = new Float32Array(8)
  for (let k = 0; k + 1 < nz; k++) {
    for (let j = 0; j + 1 < ny; j++) {
      for (let i = 0; i + 1 < nx; i++) {
        const o = k * sxy + j * sx + i
        let mask = 0
        for (let q = 0; q < 8; q++) {
          c[q] = v[o + corner[q]]
          if (c[q] < 0) mask |= 1 << q
        }
        if (mask === 0 || mask === 255) continue
        let px = 0
        let py = 0
        let pz = 0
        let count = 0
        for (const [e0, e1] of edges) {
          const a = c[e0]
          const b = c[e1]
          if (a < 0 === b < 0) continue
          const t = a / (a - b)
          px += offs[e0][0] + (offs[e1][0] - offs[e0][0]) * t
          py += offs[e0][1] + (offs[e1][1] - offs[e0][1]) * t
          pz += offs[e0][2] + (offs[e1][2] - offs[e0][2]) * t
          count++
        }
        vid[o] = pos.length / 3
        pos.push(x0 + (i + px / count) * cell, y0 + (j + py / count) * cell, z0 + (k + pz / count) * cell)
      }
    }
  }

  // A quad for every grid edge the surface crosses, joining the four cubes round it.
  const index = []
  const quad = (a, b, cc, d, flip) => {
    if (a < 0 || b < 0 || cc < 0 || d < 0) return
    // Split along the shorter diagonal.
    const dist = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2
    const ac = dist(a, cc) < dist(b, d)
    if (!flip) {
      if (ac) index.push(a, b, cc, a, cc, d)
      else index.push(a, b, d, b, cc, d)
    } else if (ac) index.push(a, cc, b, a, d, cc)
    else index.push(a, d, b, b, d, cc)
  }
  for (let k = 1; k + 1 < nz; k++) {
    for (let j = 1; j + 1 < ny; j++) {
      for (let i = 1; i + 1 < nx; i++) {
        const o = k * sxy + j * sx + i
        const inside = v[o] < 0
        // Along x: the cubes sharing this edge differ in j and k.
        if (inside !== v[o + 1] < 0) quad(vid[o], vid[o - sx], vid[o - sx - sxy], vid[o - sxy], !inside)
        if (inside !== v[o + sx] < 0) quad(vid[o], vid[o - sxy], vid[o - sxy - 1], vid[o - 1], !inside)
        if (inside !== v[o + sxy] < 0) quad(vid[o], vid[o - 1], vid[o - 1 - sx], vid[o - sx], !inside)
      }
    }
  }

  // Onto the surface, and lit by its gradient.
  const position = new Float32Array(pos)
  const normal = new Float32Array(pos.length)
  const h = cell * 0.5
  for (let p = 0; p < position.length; p += 3) {
    let x = position[p]
    let y = position[p + 1]
    let z = position[p + 2]
    let gx = 0
    let gy = 1
    let gz = 0
    for (let s = 0; s <= project; s++) {
      gx = field(x + h, y, z) - field(x - h, y, z)
      gy = field(x, y + h, z) - field(x, y - h, z)
      gz = field(x, y, z + h) - field(x, y, z - h)
      const g2 = gx * gx + gy * gy + gz * gz
      if (s === project || g2 < 1e-12) break
      // (The gradient above is over 2h; f / |∇f| in field units.)
      const f = field(x, y, z)
      const scale = (f * 2 * h) / g2
      // Never further than half a cell, so a vertex keeps to its own cube's neighbourhood.
      const mx = Math.max(-h, Math.min(h, gx * scale))
      const my = Math.max(-h, Math.min(h, gy * scale))
      const mz = Math.max(-h, Math.min(h, gz * scale))
      x -= mx
      y -= my
      z -= mz
    }
    position[p] = x
    position[p + 1] = y
    position[p + 2] = z
    const l = Math.hypot(gx, gy, gz) || 1
    normal[p] = gx / l
    normal[p + 1] = gy / l
    normal[p + 2] = gz / l
  }
  return { position, normal, index: Uint32Array.from(index) }
}
