/**
 * Study 101 (docs/101, research only): advanced morphology for temporary tissue. Pure geometry, no rendering:
 *   - surfaceNets: a scalar field meshed as a closed surface (naive surface nets: a vertex per cell that the surface
 *     crosses, at the mean of its edge crossings; a quad per crossed grid edge);
 *   - signed-distance primitives and a smooth union (its radius is how much two parts web together);
 *   - spaceColonize: a branching skeleton grown toward attractor points (Runions et al. 2007): each node grows toward
 *     the points nearest to it, points are consumed as it reaches them.
 */

export function surfaceNets(field, lo, hi, cell) {
  const nx = Math.max(2, Math.ceil((hi[0] - lo[0]) / cell))
  const ny = Math.max(2, Math.ceil((hi[1] - lo[1]) / cell))
  const nz = Math.max(2, Math.ceil((hi[2] - lo[2]) / cell))
  const sx = nx + 1
  const sy = ny + 1
  const S = new Float32Array(sx * sy * (nz + 1))
  for (let k = 0; k <= nz; k++)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) S[i + sx * (j + sy * k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell)
  const at = (i, j, k) => S[i + sx * (j + sy * k)]
  const vid = new Int32Array(nx * ny * nz).fill(-1)
  const pos = []
  const corner = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ]
  const edges = [
    [0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7],
  ]
  const v = new Float32Array(8)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        let mask = 0
        for (let c = 0; c < 8; c++) {
          v[c] = at(i + corner[c][0], j + corner[c][1], k + corner[c][2])
          if (v[c] < 0) mask |= 1 << c
        }
        if (mask === 0 || mask === 255) continue
        let px = 0
        let py = 0
        let pz = 0
        let m = 0
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue
          const t = v[a] / (v[a] - v[b])
          px += corner[a][0] + t * (corner[b][0] - corner[a][0])
          py += corner[a][1] + t * (corner[b][1] - corner[a][1])
          pz += corner[a][2] + t * (corner[b][2] - corner[a][2])
          m++
        }
        vid[i + nx * (j + ny * k)] = pos.length / 3
        pos.push(lo[0] + (i + px / m) * cell, lo[1] + (j + py / m) * cell, lo[2] + (k + pz / m) * cell)
      }
  const index = []
  const cellId = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : vid[i + nx * (j + ny * k)])
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const inside = at(i, j, k) < 0
        // (Each grid edge leaving this grid point along +x, +y, +z that the surface crosses: one quad of the four cells
        // around it.)
        if (j > 0 && k > 0 && inside !== at(i + 1, j, k) < 0) quad(cellId(i, j - 1, k - 1), cellId(i, j, k - 1), cellId(i, j, k), cellId(i, j - 1, k), !inside)
        if (i > 0 && k > 0 && inside !== at(i, j + 1, k) < 0) quad(cellId(i - 1, j, k - 1), cellId(i - 1, j, k), cellId(i, j, k), cellId(i, j, k - 1), !inside)
        if (i > 0 && j > 0 && inside !== at(i, j, k + 1) < 0) quad(cellId(i - 1, j - 1, k), cellId(i, j - 1, k), cellId(i, j, k), cellId(i - 1, j, k), !inside)
      }
  return { positions: new Float32Array(pos), index: new Uint32Array(index) }
}

// Smooth union (polynomial): k is the radius over which two parts web together.
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

// Distance to a segment a-b with radii ra at a and rb at b (a tapered capsule; Inigo Quilez's round cone, simplified).
export function sdTaper(px, py, pz, ax, ay, az, bx, by, bz, ra, rb) {
  const bax = bx - ax
  const bay = by - ay
  const baz = bz - az
  const pax = px - ax
  const pay = py - ay
  const paz = pz - az
  const l2 = bax * bax + bay * bay + baz * baz || 1e-9
  const t = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / l2))
  const dx = pax - bax * t
  const dy = pay - bay * t
  const dz = paz - baz * t
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)
}

/**
 * A branching skeleton grown toward attractor points. root: [x, y, z]; points: [[x, y, z], ...]; step: growth length;
 * influence: how far a point draws a node; kill: how close a node consumes a point; steps: iterations; bias(x, y, z)
 * -> [dx, dy, dz]: an added direction (e.g. lift or the ground). Returns nodes [{ p, parent, born, tips }] (born: the
 * step it was made, so its age; tips: how many growing tips it serves, for its thickness).
 */
export function spaceColonize(root, points, { step = 0.08, influence = 1.2, kill = 0.12, steps = 80, bias = null, rng = Math.random } = {}) {
  const nodes = [{ p: root.slice(), parent: -1, born: 0, tips: 0 }]
  let live = points.map((q) => q.slice())
  for (let s = 1; s <= steps && live.length; s++) {
    const pull = new Map()
    for (const q of live) {
      let best = -1
      let bd = influence
      for (let n = 0; n < nodes.length; n++) {
        const d = Math.hypot(q[0] - nodes[n].p[0], q[1] - nodes[n].p[1], q[2] - nodes[n].p[2])
        if (d < bd) {
          bd = d
          best = n
        }
      }
      if (best < 0) continue
      const dir = [(q[0] - nodes[best].p[0]) / bd, (q[1] - nodes[best].p[1]) / bd, (q[2] - nodes[best].p[2]) / bd]
      const acc = pull.get(best) ?? [0, 0, 0, 0]
      acc[0] += dir[0]
      acc[1] += dir[1]
      acc[2] += dir[2]
      acc[3]++
      pull.set(best, acc)
    }
    if (!pull.size) break
    for (const [n, acc] of pull) {
      let d = [acc[0] / acc[3], acc[1] / acc[3], acc[2] / acc[3]]
      if (bias) {
        const b = bias(...nodes[n].p)
        d = [d[0] + b[0], d[1] + b[1], d[2] + b[2]]
      }
      const l = Math.hypot(...d) || 1
      const jit = 0.15
      const p = [
        nodes[n].p[0] + (d[0] / l + (rng() - 0.5) * jit) * step,
        nodes[n].p[1] + (d[1] / l + (rng() - 0.5) * jit * 0.5) * step,
        nodes[n].p[2] + (d[2] / l + (rng() - 0.5) * jit) * step,
      ]
      nodes.push({ p, parent: n, born: s, tips: 0 })
    }
    live = live.filter((q) => !nodes.some((nd) => Math.hypot(q[0] - nd.p[0], q[1] - nd.p[1], q[2] - nd.p[2]) < kill))
  }
  // Tips served by each node (a tip serves itself), for thickness that grows toward the root.
  const kids = nodes.map(() => 0)
  for (const nd of nodes) if (nd.parent >= 0) kids[nd.parent]++
  for (let n = nodes.length - 1; n >= 0; n--) {
    if (kids[n] === 0) nodes[n].tips += 1
    if (nodes[n].parent >= 0) nodes[nodes[n].parent].tips += nodes[n].tips
  }
  return nodes
}

/**
 * A foraging veil (Study 101, direction B): one membrane over the ground, grown as a branching skeleton toward where
 * matter lies, its tissue the 2D region within a smooth union of its branches. Its union's radius follows age: young
 * branches (near the advancing front) web together into a continuous fan; older ones stay apart, so behind its front
 * the veil opens into veins with windows between them (as Physarum's fan gives way to its network). A branch's width
 * grows with the tips it serves (r ∝ tips^⅓); veins stand a little proud of the web; the front lifts and the root rises
 * onto the parent. Growth admits nodes in the order they were born; dissolution withdraws the youngest first, the web
 * contracting to its veins, the veins to the root. Returns per-vertex positions and the keep field (s > 0) on a grid.
 */
export function foragingVeil(nodes, { lo, hi, cell = 0.03, ground = 0, grow = 1, give = 0, r0 = 0.018, rk = 0.02, webYoung = 0.34, webOld = 0.035, vein = 0.045, lift = 0.32, rootRise = 0.3 } = {}) {
  const maxBorn = nodes.reduce((m, n) => Math.max(m, n.born), 1)
  // (Present: born before the growth front; withdrawn: the youngest first as it gives.)
  const until = maxBorn * grow * (1 - 0.92 * give)
  const shrink = 1 - 0.8 * give
  const segs = []
  for (const n of nodes) {
    if (n.parent < 0 || n.born > until) continue
    const a = nodes[n.parent].p
    const young = n.born / maxBorn
    segs.push({ ax: a[0], az: a[2], bx: n.p[0], bz: n.p[2], r: (r0 + rk * Math.cbrt(n.tips)) * shrink, k: (webOld + (webYoung - webOld) * young * young) * shrink * shrink, young })
  }
  const NX = Math.ceil((hi[0] - lo[0]) / cell)
  const NZ = Math.ceil((hi[1] - lo[1]) / cell)
  // (Branches bucketed on a coarse grid, by their reach (radius and web), so each point meets only its neighbours.)
  const B = 0.35
  const bx = Math.ceil((hi[0] - lo[0]) / B) + 1
  const bz = Math.ceil((hi[1] - lo[1]) / B) + 1
  const buckets = Array.from({ length: bx * bz }, () => [])
  segs.forEach((s, i) => {
    const pad = s.r + s.k
    const x0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - pad - lo[0]) / B))
    const x1 = Math.min(bx - 1, Math.floor((Math.max(s.ax, s.bx) + pad - lo[0]) / B))
    const z0 = Math.max(0, Math.floor((Math.min(s.az, s.bz) - pad - lo[1]) / B))
    const z1 = Math.min(bz - 1, Math.floor((Math.max(s.az, s.bz) + pad - lo[1]) / B))
    for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) buckets[xx + bx * zz].push(i)
  })
  const root = nodes[0].p
  const pos = new Float32Array(3 * (NX + 1) * (NZ + 1))
  const keep = new Float32Array((NX + 1) * (NZ + 1))
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const x = lo[0] + i * cell
      const z = lo[1] + j * cell
      const list = buckets[Math.min(bx - 1, Math.floor((x - lo[0]) / B)) + bx * Math.min(bz - 1, Math.floor((z - lo[1]) / B))]
      let f = 1e9
      let dv = 1e9
      let yng = 0
      let wsum = 0
      for (const si of list) {
        const s = segs[si]
        const ex = s.bx - s.ax
        const ez = s.bz - s.az
        const l2 = ex * ex + ez * ez || 1e-9
        const t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2))
        const d = Math.hypot(x - s.ax - ex * t, z - s.az - ez * t)
        f = smin(f, d - s.r, s.k)
        if (d < dv) dv = d
        const w = Math.exp(-((d / 0.25) ** 2))
        yng += s.young * w
        wsum += w
      }
      const k = j * (NX + 1) + i
      keep[k] = -f
      const young = wsum > 1e-6 ? yng / wsum : 0
      // Its relief: veins proud of the web; the advancing front lifting; the root rising onto its parent.
      const rr = Math.hypot(x - root[0], z - root[2])
      const h = vein * Math.exp(-((dv / 0.05) ** 2)) + lift * Math.pow(Math.max(0, (young - 0.55) / 0.45), 1.6) * shrink + rootRise * Math.exp(-((rr / 0.35) ** 2))
      pos[3 * k] = x
      pos[3 * k + 1] = ground + 0.012 + h
      pos[3 * k + 2] = z
    }
  return { NX, NZ, pos, keep }
}

/**
 * A budding chain (Study 101, direction C): the native cellular grammar (Study 28F: ellipsoid chambers, one field, a
 * thin two-faced shell, walls between fused chambers, chambers held inside, openings with rolled rims) given a new
 * logic of its own: a temporary organ budding along a path, each chamber younger and smaller than the one it buds
 * from; the oldest fused into one body (walls inside, a chamber held in the first), the youngest joined only at
 * necks, opening in rolled mouths toward where it will give its matter. Growth admits chambers in age order, each
 * swelling from a bud; giving opens the youngest first, its mouths widening until its shell is gone, back toward the
 * root. path(t) -> [x, y, z] for t in 0..1; chamber helpers from morphologyCellular.js (passed in).
 */
export function buddingChainField({ path, count = 9, r0 = 0.42, taper = 0.6, flat = 0.78, shell = 0.022, wall = 0.012, fuseOld = 0.16, fuseYoung = 0.035, mouths = 3, toward = null, grow = 1, give = 0, ground = 0, C }) {
  const { chamber, ellipsoid, opening, openingsField } = C
  const cells = []
  const born = (k) => k / count
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count
    // (Admitted in age order, each swelling from a bud as the growth front passes it.)
    const swell = Math.max(0, Math.min(1, (grow * (count + 1.2) - k) / 1.2))
    if (swell <= 0) continue
    const p = path(t)
    const a = path(Math.max(0, t - 0.03))
    const b = path(Math.min(1, t + 0.03))
    const tg = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const yaw = Math.atan2(tg[2], tg[0])
    const tilt = Math.atan2(tg[1], Math.hypot(tg[0], tg[2]))
    const r = r0 * (1 - taper * t) * (0.55 + 0.45 * swell) * (0.92 + 0.16 * Math.sin(k * 2.3))
    cells.push(chamber(p, [r * 1.25, r * flat, r * 0.95], yaw, -tilt, { k, age: born(k), t }))
  }
  if (!cells.length) return null
  // Fused where old, joined at necks where young.
  const sminK = (x, y, k) => {
    const h = Math.max(k - Math.abs(x - y), 0) / k
    return Math.min(x, y) - h * h * k * 0.25
  }
  const smaxK = (x, y, k) => -sminK(-x, -y, k)
  // Mouths on the youngest, toward where it gives; a vent on the oldest; giving, they widen from the tip back.
  const ops = []
  let rs = 11
  const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647)
  const young = cells.slice(-mouths)
  young.forEach((cl, i) => {
    const dir = toward ? [toward[0] - cl.c[0], toward[1] - cl.c[1] + 0.25, toward[2] - cl.c[2]] : [cl.ex[0], 0.3, cl.ex[2]]
    const widen = 1 + 2.4 * Math.max(0, Math.min(1, give * 1.6 - (young.length - 1 - i) * 0.25))
    ops.push(opening(cl, dir, Math.min(cl.r[1], cl.r[2]) * 0.42 * widen, rnd))
  })
  if (cells.length > 2) ops.push(opening(cells[0], [0.2, 1, 0.1], cells[0].r[1] * 0.26 * (1 + 1.5 * give), rnd))
  const holes = openingsField(ops)
  const held = cells.length > 1 ? chamber(cells[0].c.map((v, c) => v + (c === 1 ? -0.05 : 0)), cells[0].r.map((v) => v * 0.42), 0.6, 0.2) : null
  // (Giving: the youngest chambers' shells thin away first, back toward the root.)
  const gone = (cl) => Math.max(0, Math.min(1, give * 1.35 - (1 - cl.t) * 0.9))
  return (x, y, z) => {
    let U = 1e9
    let d1 = 1e9
    let d2 = 1e9
    for (const cl of cells) {
      const dx = x - cl.c[0]
      const dy = y - cl.c[1]
      const dz = z - cl.c[2]
      if (dx * dx + dy * dy + dz * dz > (cl.R + 0.3) ** 2) continue
      const e = ellipsoid(cl, x, y, z) + 0.08 * gone(cl)
      const k = fuseOld + (fuseYoung - fuseOld) * cl.t
      U = sminK(U, e, k)
      if (e < d1) {
        d2 = d1
        d1 = e
      } else if (e < d2) d2 = e
    }
    if (U > 0.35) return U
    // The thin shell, its walls between the old fused chambers, the chamber held in the first.
    let m = Math.abs(U) - shell
    if (d2 < 1e8 && U < 0) m = Math.min(m, Math.max(0.5 * (d2 - d1) - wall, U + 0.02 + 0.4 * Math.max(0, d1 + d2)))
    if (held) m = Math.min(m, Math.abs(ellipsoid(held, x, y, z)) - wall)
    // Openings rolled (a smooth max with their field), and cut just below the ground.
    m = smaxK(m, -holes(x, y, z), 0.03)
    return Math.max(m, -(y - ground + 0.03))
  }
}
