/**
 * Study 102 (docs/102, research only): spatial foraging anatomy. Study 101's foraging veil, a branching network grown
 * toward where matter lies, made the structural organization of a three-dimensional tissue.
 *
 * The network is laid flat on the ground as a sheet's material: a grid over its extent, kept within its web. Its veins
 * become constraints in the native growth solver (sheetSolver.js). Each of the sheet's constraints takes its growth and
 * stiffness from:
 *   - the vein nearest it: how strong that vein is, how near, and how closely the constraint runs along it;
 *   - the tissue's age there.
 * The membrane between the veins grows, is lifted or weighed, and is held where the network collects. So the body's
 * curvature comes from how veins and membrane differ, not from a drawn height. The veins' roles are in ORGS.
 * Pure geometry, no rendering.
 */
import { spaceColonize, smin } from './tissueMorph'
import { createSheet, pin, solveSheet, smoothSheet, refineSheet, restrictSheet, sheetNormals } from './sheetSolver'

// The actual record: colony 9's gathering band in C2's nurse run (seed 0, research/c06/runs/c2/c2_nurse_s0.json.gz).
// Every dry cell of the band (as c2reach.mjs defines it) that held matter at 0 h, as four numbers:
//   - its cell column and row (cells 0.1875 m wide, in the 48 m world);
//   - the matter lying there at 0 h and at 6 h, ×1e-5.
// In total, 0.134 at 0 h and 0.020 at 6 h.
const RECORD9 =
  '107,56,5,2,105,57,233,102,106,57,145,20,107,57,43,6,108,57,4,1,92,58,1,0,93,58,4,1,94,58,9,3,95,58,9,0,' +
  '96,58,2,0,100,58,2,1,101,58,14,6,102,58,79,35,103,58,147,65,104,58,573,79,105,58,492,68,106,58,703,97,' +
  '107,58,117,16,108,58,23,3,109,58,2,0,91,59,1,0,92,59,9,1,93,59,40,6,94,59,58,8,95,59,87,12,96,59,17,6,' +
  '97,59,4,1,98,59,1,0,100,59,1,0,101,59,5,1,102,59,33,4,103,59,210,29,104,59,411,57,105,59,504,69,' +
  '106,59,236,33,107,59,117,16,108,59,20,3,109,59,4,1,90,60,1,0,91,60,8,1,92,60,36,5,93,60,132,18,' +
  '94,60,313,43,95,60,206,28,96,60,90,12,97,60,24,3,98,60,8,1,99,60,2,0,100,60,3,0,101,60,9,1,102,60,91,13,' +
  '103,60,285,39,104,60,1036,143,105,60,441,61,106,60,271,37,107,60,171,24,108,60,105,14,109,60,16,2,' +
  '110,60,2,0,90,61,1,0,91,61,6,1,92,61,32,4,93,61,105,14,94,61,251,35,95,61,269,37,96,61,101,14,' +
  '97,61,157,22,98,61,48,7,99,61,28,4,100,61,21,3,101,61,17,2,102,61,59,8,103,61,390,54,104,61,537,74,' +
  '105,61,757,104,106,61,320,44,107,61,846,116,91,62,1,0,92,62,10,1,93,62,54,7,94,62,188,26,95,62,345,47,' +
  '96,62,236,32,97,62,297,41,98,62,257,35,99,62,132,18,100,62,188,26,101,62,60,8,92,63,2,0,93,63,13,2,' +
  '94,63,41,6'
const CS = 48 / 256

/** The record's cells: centre (x, z), matter at 0 h and at 6 h. */
export function recordCells() {
  const v = RECORD9.split(',').map(Number)
  const out = []
  for (let k = 0; k + 3 < v.length; k += 4) out.push({ x: (v[k] + 0.5) * CS - 24, z: (v[k + 1] + 0.5) * CS - 24, m0: v[k + 2] * 1e-5, m6: v[k + 3] * 1e-5 })
  return out
}

/**
 * Where matter lay, as points carrying it. Each cell holding at least `min` gives `per` points, placed at random within
 * it, sharing its matter, so the network reaches every cell that held matter. Returns [x, y, z, matter].
 */
export function cellPoints(cells, { min = 2e-4, per = 1, seed = 1, y = 0, size = CS } = {}) {
  let rs = seed * 9301 + 49297
  const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280
  const out = []
  for (const c of cells) {
    if (c.m0 < min) continue
    for (let k = 0; k < per; k++) out.push([c.x + (rnd() - 0.5) * size, y, c.z + (rnd() - 0.5) * size, c.m0 / per])
  }
  return out
}

/** n points in cells, each chosen in proportion to its matter (to `power`), placed at random within it. */
export function sampleCells(cells, n, { seed = 1, power = 0.7, y = 0, size = CS } = {}) {
  let rs = seed * 9301 + 49297
  const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280
  const w = cells.map((c) => Math.pow(c.m0, power))
  const total = w.reduce((a, b) => a + b, 0)
  const out = []
  for (let k = 0; k < n && total > 0; k++) {
    let r = rnd() * total
    let c = 0
    while (c < cells.length - 1 && (r -= w[c]) > 0) c++
    out.push([cells[c].x + (rnd() - 0.5) * size, y, cells[c].z + (rnd() - 0.5) * size])
  }
  return out
}

// A vein's role, by what it carries: the trunk (before the network first divides), its branches, and its twigs; the
// newest twigs are its collecting front.
const TRUNK = 0.9
const TWIG = 0.3
export const roleOf = (n) => n.role ?? (n.w >= TRUNK ? 'trunk' : n.w >= TWIG ? 'branch' : n.young > 0.75 ? 'front' : 'twig')

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * The network, grown on the ground toward pts (spaceColonize). Each node gains:
 *   - w: its strength, by the pipe model, √(tips it serves / all tips);
 *   - young: its age, 0 at the root to 1 at the newest;
 *   - len: its distance from the root along the network;
 *   - lobe: the major branch it belongs to, where the network divides into branches that each serve at least
 *     `lobeShare` of its tips;
 *   - feeds: whether it reached matter.
 */
export function forage(root, pts, opts = {}) {
  const nodes = spaceColonize(root, pts.map((q) => q.slice(0, 3)), opts)
  const maxBorn = nodes.reduce((m, n) => Math.max(m, n.born), 1)
  const maxTips = nodes[0].tips || 1
  const kids = nodes.map(() => [])
  nodes.forEach((n, i) => n.parent >= 0 && kids[n.parent].push(i))
  // What each node gathered: the matter of the points it reached (each point to its nearest node); and what each carries
  // back toward the root, its own and all it serves (its flow).
  const kill = opts.kill ?? 0.12
  for (const n of nodes) {
    n.flow = 0
    n.kept = 0
  }
  for (const q of pts) {
    let best = -1
    let bd = kill * 1.6
    nodes.forEach((n, i) => {
      const d = Math.hypot(q[0] - n.p[0], q[2] - n.p[2])
      if (d < bd) {
        bd = d
        best = i
      }
    })
    if (best >= 0) {
      nodes[best].feeds = (nodes[best].feeds ?? 0) + 1
      nodes[best].flow += q[3] ?? 1
      nodes[best].own = nodes[best].own ?? []
      nodes[best].own.push(pts.indexOf(q))
      // (Where given, the point's patch (its sixth number): what each node carries from each patch.)
      if (q[5] != null) {
        nodes[best].pflow = nodes[best].pflow ?? {}
        nodes[best].pflow[q[5]] = (nodes[best].pflow[q[5]] ?? 0) + (q[3] ?? 1)
      }
      // (What still lies there: the point's fifth number, the share of its matter not yet gathered; all, if not given.)
      nodes[best].kept += (q[3] ?? 1) * (q[4] ?? 1)
    }
  }
  for (let i = nodes.length - 1; i > 0; i--) {
    const par = nodes[nodes[i].parent]
    par.flow += nodes[i].flow
    par.kept += nodes[i].kept
    if (nodes[i].pflow) {
      par.pflow = par.pflow ?? {}
      for (const [k, v] of Object.entries(nodes[i].pflow)) par.pflow[k] = (par.pflow[k] ?? 0) + v
    }
  }
  for (const n of nodes) n.p0 = n.p.slice()
  // remain: the share of what it serves that still lies there (1 where its matter is untouched, 0 where all is gathered).
  for (const n of nodes) n.remain = n.flow > 0 ? n.kept / n.flow : 1
  const total = nodes[0].flow || 1
  const share = opts.lobeShare ?? 0.12
  let lobes = 0
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    // Its strength, by the pipe model: a vein's section in proportion to what it carries (Physarum's tubes thicken with
    // their flow).
    n.w = Math.sqrt(n.flow / total)
    n.young = n.born / maxBorn
    n.kids = kids[i]
    if (n.parent < 0) {
      n.len = 0
      n.lobe = 0
      continue
    }
    const p = nodes[n.parent]
    n.len = p.len + Math.hypot(n.p[0] - p.p[0], n.p[2] - p.p[2])
    const major = p.kids.filter((k) => nodes[k].flow >= share * total)
    n.lobe = major.length >= 2 && major.includes(i) ? ++lobes : p.lobe
  }
  // How far along its lobe each node lies (lobeT: 0 where the lobe leaves the network, 1 at its furthest reach).
  const base = new Map()
  const reach = new Map()
  for (const n of nodes) {
    if (!base.has(n.lobe)) base.set(n.lobe, n.len)
    reach.set(n.lobe, Math.max(reach.get(n.lobe) ?? 0, n.len))
  }
  for (const n of nodes) n.lobeT = (n.len - base.get(n.lobe)) / Math.max(1e-6, reach.get(n.lobe) - base.get(n.lobe))
  // (A lobe is terminal when it divides no further into lobes.)
  const parentLobes = new Set()
  for (const n of nodes) if (n.parent >= 0 && nodes[n.parent].lobe !== n.lobe) parentLobes.add(nodes[n.parent].lobe)
  for (const n of nodes) n.terminal = !parentLobes.has(n.lobe)
  const segs = []
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i]
    const a = nodes[n.parent].p
    segs.push({ i, ia: n.parent, ib: i, ax: a[0], az: a[2], bx: n.p[0], bz: n.p[2], w: n.w, young: n.young, tips: n.tips, lobe: n.lobe, len: n.len, role: roleOf(n), lobeT: n.lobeT, terminal: n.terminal, remain: n.remain })
  }
  // Its hub: where it first divides into major branches.
  let hub = 0
  while (nodes[hub].kids.length && nodes[hub].kids.filter((k) => nodes[k].flow >= share * total).length < 2) hub = nodes[hub].kids.reduce((b, k) => (nodes[k].flow > nodes[b].flow ? k : b), nodes[hub].kids[0])
  let x0 = 1e9
  let x1 = -1e9
  let z0 = 1e9
  let z1 = -1e9
  for (const n of nodes) {
    x0 = Math.min(x0, n.p[0])
    x1 = Math.max(x1, n.p[0])
    z0 = Math.min(z0, n.p[2])
    z1 = Math.max(z1, n.p[2])
  }
  return { nodes, segs, pts, root: nodes[0].p, hub, maxTips, lobes: lobes + 1, box: [x0, z0, x1, z1] }
}

/**
 * A ring canal: the network's branches joined where its front stood when it was `at` of its age (as Physarum's tubes
 * anastomose behind its front). On each path from the hub to a tip, the first node at least that age; these, in order
 * around the hub, joined by gently outward-bowed runs. Where the largest gap between them exceeds `gapMax` (rad) the
 * ring stays open there, and the body it encloses is closed through the hub. Adds the ring's nodes and segments (role
 * `ring`) to the network, and its body's outline (net.ring.poly).
 */
export function anastomose(net, { at = 0.5, bulge = 0.12, gapMax = 2.4, w = 0.45, spacing = 0.08 } = {}) {
  const { nodes, segs, hub } = net
  const H = nodes[hub].p
  // (Its age measured from the hub's: `at` of the way from when the hub formed to the newest tip.)
  const age = nodes[hub].young + at * (1 - nodes[hub].young)
  const pick = new Set()
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].kids.length) continue
    // (Each tip beyond the hub: its path from the hub.)
    const path = []
    let c = i
    while (c >= 0 && c !== hub) {
      path.push(c)
      c = nodes[c].parent
    }
    if (c !== hub) continue
    path.reverse()
    const q = path.find((k) => nodes[k].young >= age && Math.hypot(nodes[k].p[0] - H[0], nodes[k].p[2] - H[2]) > 0.3)
    if (q !== undefined) pick.add(q)
  }
  const ring = [...pick].map((k) => ({ k, a: Math.atan2(nodes[k].p[2] - H[2], nodes[k].p[0] - H[0]) })).sort((p, q) => p.a - q.a)
  if (ring.length < 2) return null
  // The largest gap around the hub: open there if too wide.
  let gi = 0
  let gap = -1
  for (let r = 0; r < ring.length; r++) {
    const d = (ring[(r + 1) % ring.length].a - ring[r].a + Math.PI * 4) % (Math.PI * 2) || Math.PI * 2
    if (d > gap) {
      gap = d
      gi = r
    }
  }
  const closed = gap <= gapMax
  const order = ring.slice(gi + 1).concat(ring.slice(0, gi + 1)).map((o) => o.k)
  const pairs = []
  for (let r = 0; r + 1 < order.length; r++) pairs.push([order[r], order[r + 1]])
  if (closed) pairs.push([order[order.length - 1], order[0]])
  // (Open: the outline closes back to the hub along the ribs to its first and last members, not across.)
  const ribTo = (k) => {
    const path = []
    for (let c = k; c >= 0 && c !== hub; c = nodes[c].parent) path.push([nodes[c].p[0], nodes[c].p[2]])
    path.push([H[0], H[2]])
    return path.reverse()
  }
  const poly = closed ? [] : ribTo(order[0]).slice(0, -1)
  const ids = []
  const arcs = []
  for (const [A, B] of pairs) {
    const arc = [A]
    const a = nodes[A].p
    const b = nodes[B].p
    const mx = 0.5 * (a[0] + b[0]) - H[0]
    const mz = 0.5 * (a[2] + b[2]) - H[2]
    const ml = Math.hypot(mx, mz) || 1
    const L = Math.hypot(b[0] - a[0], b[2] - a[2])
    const n = Math.max(2, Math.round(L / spacing))
    let prev = A
    poly.push([a[0], a[2]])
    for (let t = 1; t < n; t++) {
      const u = t / n
      const bow = bulge * L * Math.sin(Math.PI * u)
      const p = [a[0] + (b[0] - a[0]) * u + (mx / ml) * bow, a[1], a[2] + (b[2] - a[2]) * u + (mz / ml) * bow]
      const id = nodes.length
      nodes.push({ p, p0: p.slice(), parent: prev, born: nodes[A].born, tips: 0, flow: 0, w, young: age, kids: [], lobe: -1, lobeT: 0, len: 0, ring: true, role: 'ring', arc: arcs.length, arcU: u })
      segs.push({ i: id, ia: prev, ib: id, ax: nodes[prev].p[0], az: nodes[prev].p[2], bx: p[0], bz: p[2], w, young: age, tips: 0, lobe: -1, len: 0, role: 'ring', lobeT: 0 })
      ids.push(id)
      arc.push(id)
      poly.push([p[0], p[2]])
      prev = id
    }
    arc.push(B)
    arcs.push(arc)
    // (Its last run, into B.)
    segs.push({ i: B, ia: prev, ib: B, ax: nodes[prev].p[0], az: nodes[prev].p[2], bx: b[0], bz: b[2], w, young: age, tips: 0, lobe: -1, len: 0, role: 'ring', lobeT: 0, closing: true })
    nodes[prev].ringTo = B
  }
  if (!closed) poly.push(...ribTo(order[order.length - 1]).reverse())
  net.ring = { ids, arcs, closed, poly, age, members: order, reachR: Math.max(...poly.map(([x, z]) => Math.hypot(x - H[0], z - H[2]))) + 0.15 }
  // (Which nodes lie within it: on a path from the hub, before the ring's age.)
  for (const nd of nodes) nd.inRing = false
  const mark = (k) => {
    nodes[k].inRing = true
    for (const c of nodes[k].kids) if (nodes[c].young < age) mark(c)
  }
  mark(hub)
  // (Beyond the ring: how far along from where each branch leaves it toward its furthest tip, outT 0..1.)
  for (const nd of nodes) nd.outT = 0
  for (const m of order) {
    const sub = []
    const walk = (k) => {
      sub.push(k)
      for (const c of nodes[k].kids) walk(c)
    }
    walk(m)
    const L0 = nodes[m].len
    const D = Math.max(1e-6, ...sub.map((k) => nodes[k].len - L0))
    for (const k of sub) nodes[k].outT = (nodes[k].len - L0) / D
  }
  // (The trunk where it passes within the body: a stalk inside it, not part of its wall.)
  for (const sg of segs) if (sg.role === 'trunk' && sdPoly(0.5 * (sg.ax + sg.bx), 0.5 * (sg.az + sg.bz), poly) < 0.05) sg.internal = true
  for (const nd of nodes) nd.internal = false
  for (const sg of segs) if (sg.internal) nodes[sg.ib].internal = true
  for (const sg of segs) {
    sg.outT = nodes[sg.ib].outT
    sg.inRing = nodes[sg.ib].inRing
  }
  return net.ring
}

// Signed distance to a polygon [[x, z], ...] (< 0 inside).
function sdPoly(x, z, poly) {
  let d = 1e9
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j]
    const [bx, bz] = poly[i]
    const ex = bx - ax
    const ez = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1e-9)))
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t))
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside
  }
  return inside ? -d : d
}

// (Segments bucketed on a coarse grid by their reach, so each point meets only its neighbours.)
function bucketed(segs, lo, hi, B, reach) {
  const bx = Math.ceil((hi[0] - lo[0]) / B) + 1
  const bz = Math.ceil((hi[1] - lo[1]) / B) + 1
  const cells = Array.from({ length: bx * bz }, () => [])
  segs.forEach((s, i) => {
    const pad = reach(s)
    const xa = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - pad - lo[0]) / B))
    const xb = Math.min(bx - 1, Math.floor((Math.max(s.ax, s.bx) + pad - lo[0]) / B))
    const za = Math.max(0, Math.floor((Math.min(s.az, s.bz) - pad - lo[1]) / B))
    const zb = Math.min(bz - 1, Math.floor((Math.max(s.az, s.bz) + pad - lo[1]) / B))
    for (let zz = za; zz <= zb; zz++) for (let xx = xa; xx <= xb; xx++) cells[xx + bx * zz].push(i)
  })
  return (x, z) => cells[Math.max(0, Math.min(bx - 1, Math.floor((x - lo[0]) / B))) + bx * Math.max(0, Math.min(bz - 1, Math.floor((z - lo[1]) / B)))]
}

// Distance from (x, z) to a segment, and where along it.
function segDist(x, z, s) {
  const ex = s.bx - s.ax
  const ez = s.bz - s.az
  const l2 = ex * ex + ez * ez || 1e-9
  const t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2))
  return Math.hypot(x - s.ax - ex * t, z - s.az - ez * t)
}

/**
 * The network's fields on the ground plane:
 *   - web(x, z): the tissue's outline (< 0 inside). Either (`width`) a lamina, each vein carrying tissue to its own
 *     half-width, by its role and how far along its lobe it lies; or (101) a smooth union of its branches whose blend
 *     radius follows age;
 *   - vein(x, z): the strongest vein near the point (strength × nearness), its direction, the local age, and the
 *     nearest vein's distance.
 */
export function networkFields(net, W) {
  const { segs } = net
  const [x0, z0, x1, z1] = net.box
  const m = 1.2
  const lo = [x0 - m, z0 - m]
  const hi = [x1 + m, z1 + m]
  for (const s of segs) {
    s.r = W.r0 + W.rk * s.w
    // (Blend: by its role, where given; otherwise by age, the oldest apart, the mature webbed, the young widest.)
    const y = s.young
    s.k = W.kOf ? W.kOf(s) : W.kOld + (W.kMid - W.kOld) * smooth(W.yOld[0], W.yOld[1], y) + (W.kYoung - W.kMid) * smooth(W.yYoung[0], W.yYoung[1], y)
    if (W.width) s.half = W.width(s)
  }
  const near = bucketed(segs, lo, hi, 0.3, (s) => (W.width ? s.half + (W.blend ?? 0.18) : s.r + s.k) + 0.4)
  const web = (x, z) => {
    let f = 1e9
    // (Lamina: each vein carries tissue to its own half-width, blended smoothly where veins meet.)
    if (W.width) {
      let dB = 1e9
      for (const si of near(x, z)) {
        const sg = segs[si]
        if (sg.off) continue
        const d = segDist(x, z, sg)
        f = smin(f, d - sg.half, W.blend ?? 0.18)
        if (sg.inRing || sg.role === 'ring') dB = Math.min(dB, d)
      }
      // (body: and all the ring encloses; (103) while it is filling, only as far from its own veins as it has spread.)
      const fill = net.ring?.fill ?? 1
      if (W.body && net.ring && fill > 0) {
        let b = sdPoly(x, z, net.ring.poly)
        if (fill < 1 && net.ring.fillFrom === 'hub') {
          // (From where the trunk meets the hub, outward, as far as it has spread.)
          const H = net.nodes[net.hub].p0
          b = Math.max(b, Math.hypot(x - H[0], z - H[2]) - fill * (net.ring.reachR ?? 2))
        } else if (fill < 1) b = Math.max(b, dB - fill * 0.8)
        f = smin(f, b, W.blend ?? 0.18)
      }
      // (104: where it has dissolved, beyond its giving front, nothing remains.)
      if (net.cut) f = Math.max(f, Math.hypot(x - net.cut.x, z - net.cut.z) - net.cut.r)
      return f
    }
    if (!W.ownLobe) {
      for (const si of near(x, z)) {
        const s = segs[si]
        f = smin(f, segDist(x, z, s) - s.r, s.k)
      }
      return f
    }
    const per = new Map()
    for (const si of near(x, z)) {
      const s = segs[si]
      per.set(s.lobe, smin(per.get(s.lobe) ?? 1e9, segDist(x, z, s) - s.r, s.k))
    }
    for (const v of per.values()) f = Math.min(f, v)
    return f
  }
  const vein = (x, z, rv = 0.1, wMin = 0.12) => {
    let v = 0
    let tx = 1
    let tz = 0
    let dn = 1e9
    let yng = 0
    let ys = 0
    let lobe = 0
    let w = 0
    let stretch = 1
    for (const si of near(x, z)) {
      const s = segs[si]
      if (s.internal || s.off) continue
      const d = segDist(x, z, s)
      const g = Math.exp(-((d / 0.3) ** 2))
      yng += s.young * g
      ys += g
      if (s.w < wMin) continue
      if (d < dn) dn = d
      const q = s.w * Math.exp(-((d / rv) ** 2))
      if (q > v) {
        v = q
        const l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1
        tx = (s.bx - s.ax) / l
        tz = (s.bz - s.az) / l
        lobe = s.lobe
        w = s.w
        stretch = s.stretch ?? 1
      }
    }
    return { v, tx, tz, d: dn, young: ys > 1e-6 ? yng / ys : 1, lobe, w, stretch }
  }
  // Its canals: how much a vein swells the tissue at a point, its strength over a radius that grows with it.
  const canal = (x, z) => {
    let c = 0
    for (const si of near(x, z)) {
      const sg = segs[si]
      if (sg.internal || sg.off) continue
      const rc = 0.02 + 0.045 * sg.w
      c = Math.max(c, sg.w * Math.exp(-((segDist(x, z, sg) / rc) ** 2)))
    }
    return c
  }
  // Its canals as tubes within the tissue: the half-thickness a vein gives at a point, a round section of radius
  // 0.008 + 0.02·strength.
  const tube = (x, z) => {
    let t = 0
    for (const si of near(x, z)) {
      const sg = segs[si]
      if (sg.internal || sg.off) continue
      // (structTube: the body's own ribs and its ring canal a little fuller, as its structure.)
      const R = (0.008 + 0.02 * sg.w) * (W.tubeScale ?? 1) + (W.structTube && (sg.inRing || sg.role === 'ring') ? W.structTube : 0)
      const d = segDist(x, z, sg)
      if (d < R) t = Math.max(t, Math.sqrt(R * R - d * d))
    }
    return t
  }
  const inBody = (x, z) => (net.ring ? sdPoly(x, z, net.ring.poly) : 1e9)
  return { web, vein, canal, tube, near, inBody, lo, hi }
}

/**
 * Stage 1, the structure: the network as elastic rods. Each node is a particle. Each link between a node and its
 * parent keeps its length times the vein's growth. Links to the grandparent and to ancestors 4 and 8 back resist
 * bending, at 0.14–0.56 m, so a vein bends as a whole rather than wrinkling. Across a branching they also keep the
 * branch's angle.
 *
 * Held at the root and (holdTips) where its newest branches reached matter; lifted by its canals (lighter than air) or
 * weighed down; never below the ground. A vein that has lengthened between two holds must arch.
 *
 * Returns each node's place.
 */
export function solveSkeleton(net, S, ground, opt = {}) {
  const { nodes } = net
  const n = nodes.length
  const x = new Float32Array(3 * n)
  // (103: a node is present as far as `on` says (1 where unset); one not yet grown, or dissolved, takes no part.)
  const on = (i) => nodes[i].on ?? 1
  const warm = opt.warm ?? null
  nodes.forEach((nd, i) => {
    if (warm && warm.on[i] > 0) x.set([warm.x[3 * i], warm.x[3 * i + 1], warm.x[3 * i + 2]], 3 * i)
    else if (warm && nd.parent >= 0) {
      // (Newly grown: from where its parent is, laid out flat as far as it has grown.)
      const q = 3 * nd.parent
      const pp = nodes[nd.parent].p
      x.set([x[q] + nd.p[0] - pp[0], x[q + 1], x[q + 2] + nd.p[2] - pp[2]], 3 * i)
    } else x.set([nd.p[0], ground(nd.p[0], nd.p[2]) + 0.01, nd.p[2]], 3 * i)
  })
  const prev = Float32Array.from(x)
  const inv = new Float32Array(n).fill(1)
  // (107) With a ceiling, a rib's lengthening is bounded by it: a rib held at both ends across the ring's span c must
  // arch, a parabola of height h for an added length of about 8/3·(h/c)² of c; so it lengthens at most that much for
  // h = the ceiling. A small body's ribs are unchanged; a wide one (Study 106's colony 11, ~3 m across) no longer stands
  // about 1.2 m tall.
  let emax = Infinity
  if (S.ribCap && S.ceiling && net.ring?.poly?.length) {
    const H = nodes[net.hub].p
    const R = net.ring.poly.reduce((m, [x, z]) => m + Math.hypot(x - H[0], z - H[2]), 0) / net.ring.poly.length
    emax = (8 / 3) * (S.ceiling(net) / Math.max(0.3, 2 * R)) ** 2
  }
  const g = nodes.map((nd) => {
    const v = S.grow(nd)
    return v > 1 && nd.inRing ? 1 + Math.min(v - 1, emax) : v
  })
  const cons = []
  const ringFormed = (net.ring?.grow ?? 1) >= 1
  const anc = (i, k) => {
    let c = i
    for (let q = 0; q < k && c >= 0; q++) c = nodes[c].parent
    return c
  }
  for (let i = 1; i < n; i++) {
    if (on(i) <= 0) continue
    // (A ring canal: drawn in to ringC of its laid length, bending along itself only.)
    if (nodes[i].ring) {
      const ends = [nodes[i].parent, ...(nodes[i].ringTo != null && ringFormed ? [nodes[i].ringTo] : [])].filter((j) => on(j) > 0)
      for (const j of ends) cons.push(i, j, Math.hypot(nodes[i].p[0] - nodes[j].p[0], nodes[i].p[2] - nodes[j].p[2]) * (S.ringC ?? 1), 1)
      const j2 = nodes[nodes[i].parent].parent
      if (nodes[nodes[i].parent].ring && j2 >= 0) cons.push(i, j2, Math.hypot(nodes[i].p[0] - nodes[j2].p[0], nodes[i].p[2] - nodes[j2].p[2]) * (S.ringC ?? 1), S.bend * 0.5)
      continue
    }
    for (const [k, st] of [[1, 1], [2, S.bend], [4, S.bend * 0.8], [8, S.bend * 0.6]]) {
      const j = anc(i, k)
      if (j < 0 || on(j) <= 0) continue
      // (Its rest: the flat distance, grown by the mean growth along the way.)
      let gs = 0
      let c = i
      for (let q = 0; q < k; q++) {
        gs += g[c]
        c = nodes[c].parent
      }
      const d = Math.hypot(nodes[i].p[0] - nodes[j].p[0], nodes[i].p[2] - nodes[j].p[2])
      // (Across a branching, the joint: as stiff as `joint` says, so where a vein divides it may hinge.)
      let joint = 1
      for (let q = nodes[i].parent; q !== j && q >= 0; q = nodes[q].parent) if (nodes[q].kids.length > 1) joint = S.joint ?? 1
      // (trunkC: the trunk drawn in, as a tendon contracting.)
      const tc = S.trunkC != null && nodes[i].w >= TRUNK && nodes[j].w >= TRUNK ? S.trunkC : 1
      cons.push(i, j, d * (gs / k) * tc, st * (k === 1 ? 1 : (0.5 + 0.5 * nodes[i].w) * joint))
    }
  }
  const pinAt = (i, y = 0) => {
    inv[i] = 0
    x[3 * i + 1] += y
  }
  pinAt(0, S.rootRise ?? 0)
  // (holdHub: the place where the network first divides, held on the ground.)
  if (S.holdHub) pinAt(net.hub)
  // (holdRing: the ring and the nodes it joins held on the ground, as the body's margin.)
  if (S.holdRing && net.ring) for (const k of [...net.ring.ids, ...net.ring.members]) pinAt(k)
  // (holdFeet: only where its ribs meet the ring, so between them the ring is free.)
  if (S.holdFeet && net.ring && ringFormed) for (const k of net.ring.members) pinAt(k)
  if (S.holdTips) for (let i = 0; i < n; i++) if (nodes[i].feeds && nodes[i].kids.length === 0 && nodes[i].young > 0.5 && on(i) >= 1) pinAt(i)
  // (Absent nodes held where their parent is, out of the way.)
  for (let i = 1; i < n; i++)
    if (on(i) <= 0) {
      inv[i] = 0
      const q = 3 * nodes[i].parent
      x[3 * i] = x[q]
      x[3 * i + 1] = x[q + 1]
      x[3 * i + 2] = x[q + 2]
    }
  const lift = nodes.map((nd) => S.lift(nd))
  // (106) A ceiling (`S.ceiling(net)`, m above the ground): the lift fades out over its last quarter, so a lifted chain
  // the ring does not close cannot stand up as far as its length allows (Study 105's upright blade): the height is
  // bounded by what the body holds. Below it, the lift is as before.
  const ceil = S.ceiling ? S.ceiling(net) : Infinity
  const gy0 = isFinite(ceil) ? nodes.map((nd) => ground(nd.p[0], nd.p[2])) : null
  const steps = opt.steps ?? (warm ? 160 : 500)
  const C = cons.length / 4
  for (let step = 0; step < steps; step++) {
    // (Warm: already grown, so its rests hold from the start.)
    const t = warm ? 1 : Math.min(1, step / (steps * 0.7))
    for (let i = 0; i < n; i++) {
      if (!inv[i]) continue
      const p = 3 * i
      const vx = (x[p] - prev[p]) * 0.9
      const vy = (x[p + 1] - prev[p + 1]) * 0.9 - 0.0003 + (gy0 && lift[i] > 0 ? lift[i] * Math.min(1, Math.max(0, (ceil - (x[p + 1] - gy0[i])) / (0.25 * ceil))) : lift[i])
      const vz = (x[p + 2] - prev[p + 2]) * 0.9
      prev[p] = x[p]
      prev[p + 1] = x[p + 1]
      prev[p + 2] = x[p + 2]
      x[p] += vx
      x[p + 1] += vy
      x[p + 2] += vz
    }
    for (let it = 0; it < 8; it++)
      for (let kk = 0; kk < C; kk++) {
        const k = (it + step) % 2 ? kk : C - 1 - kk
        const a = cons[4 * k]
        const b = cons[4 * k + 1]
        const w = inv[a] + inv[b]
        if (!w) continue
        const flat = Math.hypot(nodes[a].p[0] - nodes[b].p[0], nodes[a].p[2] - nodes[b].p[2])
        const rest = flat + (cons[4 * k + 2] - flat) * t
        const ex = x[3 * b] - x[3 * a]
        const ey = x[3 * b + 1] - x[3 * a + 1]
        const ez = x[3 * b + 2] - x[3 * a + 2]
        const d = Math.hypot(ex, ey, ez)
        if (d < 1e-9) continue
        const c = ((d - rest) / (d * w)) * cons[4 * k + 3]
        x[3 * a] += ex * c * inv[a]
        x[3 * a + 1] += ey * c * inv[a]
        x[3 * a + 2] += ez * c * inv[a]
        x[3 * b] -= ex * c * inv[b]
        x[3 * b + 1] -= ey * c * inv[b]
        x[3 * b + 2] -= ez * c * inv[b]
      }
    for (let i = 0; i < n; i++) {
      const gy = ground(x[3 * i], x[3 * i + 2]) + 0.01
      if (x[3 * i + 1] < gy) {
        x[3 * i + 1] = gy
        prev[3 * i] += (x[3 * i] - prev[3 * i]) * 0.9
        prev[3 * i + 2] += (x[3 * i + 2] - prev[3 * i + 2]) * 0.9
        prev[3 * i + 1] = gy
      }
    }
  }
  // (Absent nodes: where their parent ended.)
  for (let i = 1; i < n; i++)
    if (on(i) <= 0) {
      const q = 3 * nodes[i].parent
      x[3 * i] = x[q]
      x[3 * i + 1] = x[q + 1]
      x[3 * i + 2] = x[q + 2]
    }
  return x
}

/**
 * The veins' roles (ORGS), each in two stages:
 *   - skel: the structure (solveSkeleton): how much each vein lengthens (grow), whether its canals lift it, where it is
 *     held;
 *   - memb: the membrane between the veins: how much it grows across them (across: 1 is taut, more is slack), whether it
 *     lifts, and which veins hold it (pinW: veins at least this strong);
 *   - web: overrides for its outline (ownLobe: lobes stay apart).
 * Ages: young 0 at the root to 1 at the newest; mature, neither the oldest nor the newest; fresh, the newest.
 */
const mature = (y) => smooth(0.08, 0.35, y) * (1 - smooth(0.72, 0.95, y))
const fresh = (y) => smooth(0.75, 1.0, y)
const lamina = (W) => ({ width: (sg) => W[sg.role](sg.lobeT ?? 0, sg), blend: 0.2 })
export const ORGS = {
  // Bell: a ring canal where the front stood halfway from the hub's age to the newest (anastomose). Within it, the
  // branches are ribs that lengthen, stiff and continuous through the hub, their canals lifting them, so they raise it
  // as the bell's apex. It stands on its feet, where the ribs meet the ring, held on the ground there; between them the
  // ring's own canal lengthens a little and lifts, so the margin arches up between the feet and the bell opens there. The membrane within it
  // holds air: it grows a little and is pressed outward, so it swells between the ribs, which hold it in as tendons.
  // Beyond it the branches neither lengthen nor lift: runners over the ground to where they collect, held there. The
  // trunk passes inside it to the apex, a stalk, not part of its wall.
  bell: {
    ring: { at: 0.45 },
    skel: {
      grow: (nd) => (nd.inRing && roleOf(nd) !== 'ring' && !nd.internal ? 1.4 : 1),
      lift: (nd) => (nd.inRing && roleOf(nd) !== 'ring' && !nd.internal ? 0.001 : roleOf(nd) === 'ring' ? 0.0014 : 0),
      bend: 0.9,
      joint: 1,
      ringC: 1.15,
      holdTips: true,
      holdFeet: true,
    },
    memb: { across: (q) => 1 + 0.12 * q.body + 0.06 * q.fresh, lift: () => 0, pressure: (q) => 0.001 * q.body, pinW: 0.3 },
    web: { ...lamina({ trunk: () => 0.03, branch: () => 0.06, twig: () => 0.05, front: () => 0.1, ring: () => 0.06 }), body: true },
  },
  // Lobed body: the bell, and beyond its ring each branch a lobe (as a ctenophore's lobes flow out of its body):
  // lengthening and lifted, so it arches out from the bell's foot and down to where it collects. Its lamina is broad
  // where it leaves the bell and narrows to its tip; its margins grow more than its middle and lift, so they curl. The
  // clefts between the lobes stay open, up to the bell's arched margin. A lobe whose matter has been gathered recedes
  // (remain): narrower, neither lengthened nor lifted, it lies back on the ground as little more than its vein.
  lobed: {
    ring: { at: 0.45 },
    skel: {
      grow: (nd) => (roleOf(nd) === 'ring' || nd.internal ? 1 : nd.inRing ? 1.4 : roleOf(nd) === 'branch' ? 1 + 0.3 * (1 - fresh(nd.young)) * nd.remain : 1),
      lift: (nd) => (roleOf(nd) === 'ring' ? 0.0012 : nd.internal ? 0 : nd.inRing ? 0.001 : roleOf(nd) === 'branch' ? 0.0007 * (1 - fresh(nd.young)) * nd.remain : 0),
      bend: 0.8,
      joint: 1,
      ringC: 1.1,
      holdTips: true,
      holdFeet: true,
    },
    memb: {
      across: (q) => 1 + 0.12 * q.body + (1 - q.body) * (0.1 * q.mature + 0.22 * q.edge ** 1.5) + 0.06 * q.fresh,
      lift: (q) => (1 - q.body) * 0.0006 * q.edge ** 1.5,
      pressure: (q) => 0.001 * q.body,
      pinW: 0.3,
    },
    web: { ...lamina({ trunk: () => 0.03, branch: (t, sg) => (sg.inRing ? 0.06 : 0.05 + (0.07 + 0.34 * Math.sin(Math.PI * (0.32 + 0.68 * Math.min(1, sg.outT))) ** 0.8) * sg.remain), twig: () => 0.05, front: (t, sg) => 0.04 + 0.06 * sg.remain, ring: () => 0.06 }), body: true },
  },
  // Lobes: a small body where the network divides, and each lobe that divides no further a broad blade, held apart from
  // the others by open clefts. Each arches from the hub, its canals lifting it, with stiff joints, so the hub stays low.
  // Its lamina grows across its rib as it matures, and lifts, so it cups.
  petals: {
    skel: {
      grow: (nd) => (roleOf(nd) === 'branch' ? 1 + 0.32 * (1 - fresh(nd.young)) : 1),
      lift: (nd) => (roleOf(nd) === 'branch' ? 0.0007 * (1 - fresh(nd.young)) : 0),
      bend: 0.6,
      joint: 1,
      holdTips: true,
    },
    memb: { across: (q) => 1 + 0.2 * q.mature + 0.08 * q.fresh, lift: (q) => 0.0004 * q.mature, pinW: 0.3 },
    web: lamina({ trunk: (t) => 0.05 + 0.32 * smooth(0.55, 1, t), branch: (t, sg) => (sg.terminal ? 0.05 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * t)) ** 0.9 : 0.36), twig: () => 0.07, front: () => 0.14 }),
  },
}

/**
 * (103) An inner lip, as a medusa's velum: a second, narrower membrane hanging inward from the ring canal under the
 * body's arched margin, between each pair of feet. Laid as a strip from the ring's place in the structure, inward
 * toward the hub and a little down, as deep as `depth` × how far the margin is from its feet (none at them). Held
 * along the ring, its free edge grown more than its root, so it curls under; settled by the native solver and
 * refined. Returns one fine grid per arc, with a cut field (> 0 kept).
 */
export function growVelum(net, skel, ground, { depth = 0.34, level = 1, curl = 0.55 } = {}) {
  if (!net.ring || level <= 0) return []
  const H = [skel[3 * net.hub], skel[3 * net.hub + 1], skel[3 * net.hub + 2]]
  const out = []
  for (const arc of net.ring.arcs) {
    const NV = arc.length
    if (NV < 5) continue
    const NU = 5
    const P = arc.map((k) => [skel[3 * k], skel[3 * k + 1], skel[3 * k + 2]])
    // (Its depth along the arc: none at the feet, deepest where the margin is highest.)
    const rise = P.map((p) => Math.max(0, p[1] - ground(p[0], p[2])))
    const hmax = Math.max(1e-6, ...rise)
    const D = P.map((p, j) => depth * level * Math.sin((Math.PI * j) / (NV - 1)) * Math.min(1, (rise[j] / hmax) * 1.4))
    const lay = (i, j) => {
      const p = P[j]
      let ix = H[0] - p[0]
      let iz = H[2] - p[2]
      const il = Math.hypot(ix, iz) || 1
      ix /= il
      iz /= il
      const u = i / (NU - 1)
      const d = D[j] * u
      return [p[0] + ix * d * 0.8, Math.max(ground(p[0], p[2]) + 0.02, p[1] - d * 0.6 - 0.015), p[2] + iz * d * 0.8]
    }
    const sheet = createSheet(NU, NV, lay)
    for (let j = 0; j < NV; j++) pin(sheet, j * NU, lay(0, j))
    solveSheet(sheet, {
      steps: 160,
      iterations: 6,
      gravity: 0.0003,
      damping: 0.9,
      bend: 0.5,
      growth: (i, j, t) => [1 + t * curl * (i / (NU - 1)) ** 1.5 * level, 1 + t * 0.06 * level],
      growEvery: 8,
      ground: (x, z) => ground(x, z),
      thickness: 0.04,
      selfEvery: 2,
    })
    smoothSheet(sheet, { passes: 1 })
    const fine = refineSheet(sheet, 4, { basis: 'bspline' })
    const s = new Float32Array(fine.nu * fine.nv)
    for (let J = 0; J < fine.nv; J++)
      for (let I = 0; I < fine.nu; I++) {
        const a = J / (fine.nv - 1)
        // (Cut where it is too shallow to read, near the feet, with a softly rounded free edge.)
        s[J * fine.nu + I] = Math.sin(Math.PI * a) - 0.18 - 0.1 * (I / (fine.nu - 1)) ** 4
      }
    out.push({ fine, s, nu: fine.nu, nv: fine.nv })
  }
  return out
}

/**
 * The body, in two stages:
 *   1. its structure (solveSkeleton);
 *   2. its membrane. A sheet over the network's web, its particles on strong veins held to the structure, grown and
 *      settled by the native solver.
 * The membrane runs along each vein as far as the vein has lengthened, and grows across as its role says. It starts
 * where the structure's movement carries it.
 *
 * Returns:
 *   - the fine grid's positions;
 *   - per vertex: the web's value (> 0 inside, for a smooth cut), the veins' presence, the tissue's age;
 *   - the structure (nodes' places);
 *   - a map from the ground plane into the body.
 */
export function growBody(net, org, opt = {}) {
  const h = opt.h ?? 0.13
  const F = opt.refine ?? 5
  const ground = opt.ground ?? (() => 0)
  const W = { r0: 0.03, rk: 0.02, kOld: 0.05, kMid: 0.42, kYoung: 0.5, yOld: [0.08, 0.3], yYoung: [0.6, 0.9], ...(opt.web ?? {}), ...(org.web ?? {}) }
  const fields = networkFields(net, W)
  const { nodes, segs } = net
  const warm = opt.warm ?? null
  // (103: the body's filling and giving, where its life sets them, for its structure's roles.)
  for (const nd of nodes) {
    nd.fillNow = net.ring?.fill ?? 1
    nd.giveNow = net.give ?? 0
  }
  const S = { ...org.skel, ...(opt.skel ?? {}) }
  if (net.give) S.trunkC = 1 - 0.16 * net.give
  const skel = solveSkeleton(net, S, ground, { ...opt, warm: warm?.skel ?? null })
  const P = (i) => [skel[3 * i], skel[3 * i + 1], skel[3 * i + 2]]
  // (A vein's stretch: its length in the structure over its length as laid.)
  for (const sg of segs) {
    const a = P(sg.ia)
    const b = P(sg.ib)
    sg.stretch = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (Math.hypot(sg.bx - sg.ax, sg.bz - sg.az) || 1)
  }
  // The structure's movement, carried to any point of the ground plane: from its nearest veins, weighted by nearness.
  const moved = (mx, mz) => {
    let sx = 0
    let sy = 0
    let sz = 0
    let sw = 0
    for (const si of fields.near(mx, mz)) {
      const sg = segs[si]
      if (sg.internal || sg.off) continue
      const ex = sg.bx - sg.ax
      const ez = sg.bz - sg.az
      const l2 = ex * ex + ez * ez || 1e-9
      const t = Math.max(0, Math.min(1, ((mx - sg.ax) * ex + (mz - sg.az) * ez) / l2))
      const d = Math.hypot(mx - sg.ax - ex * t, mz - sg.az - ez * t)
      const w = sg.w / (d * d + 0.004)
      const a = P(sg.ia)
      const b = P(sg.ib)
      sx += w * (a[0] + (b[0] - a[0]) * t - (sg.ax + ex * t))
      sy += w * (a[1] + (b[1] - a[1]) * t - ground(sg.ax + ex * t, sg.az + ez * t))
      sz += w * (a[2] + (b[2] - a[2]) * t - (sg.az + ez * t))
      sw += w
    }
    return sw > 0 ? [sx / sw, sy / sw, sz / sw] : [0, 0, 0]
  }
  const [bx0, bz0, bx1, bz1] = net.box
  const m = 0.7
  const x0 = bx0 - m
  const z0 = bz0 - m
  const NU = Math.ceil((bx1 + m - x0) / h) + 1
  const NV = Math.ceil((bz1 + m - z0) / h) + 1
  const N = NU * NV
  const X = (n) => x0 + (n % NU) * h
  const Z = (n) => z0 + Math.floor(n / NU) * h
  const web = new Float32Array(N)
  for (let n = 0; n < N; n++) web[n] = fields.web(X(n), Z(n))
  // Kept: within the web, and a margin beyond it that carries the surface past its cut but holds nothing (padding).
  const keep = new Uint8Array(N)
  for (let n = 0; n < N; n++) keep[n] = web[n] < 1.6 * h ? 1 : 0
  const padding = (n) => web[n] > 0.2 * h
  // (103, warm: where it was a moment before.)
  const sheet = createSheet(NU, NV, (i, j) => {
    if (warm?.x) {
      const o = 3 * (j * NU + i)
      return [warm.x[o], warm.x[o + 1], warm.x[o + 2]]
    }
    const mx = x0 + i * h
    const mz = z0 + j * h
    const d = moved(mx, mz)
    return [mx + d[0], ground(mx, mz) + 0.012 + d[1], mz + d[2]]
  })
  // (Its rest lengths are those it was laid with on the ground, not where it starts.)
  const flatLen = (p, q) => Math.hypot(X(p) - X(q), Z(p) - Z(q))
  for (let k = 0; k < sheet.a.length; k++) sheet.r0[k] = flatLen(sheet.a[k], sheet.b[k])
  sheet.rest.set(sheet.r0)
  restrictSheet(sheet, keep)
  const { a, b, kind } = sheet
  const M = a.length
  // (Where matter lay: 1 within 0.25 m of any point that held it, falling to 0 by 0.6 m.)
  const matterAt = (x, z) => {
    let d = 1e9
    for (const q of net.pts) d = Math.min(d, Math.hypot(x - q[0], z - q[2]))
    return 1 - smooth(0.25, 0.6, d)
  }
  const ctxAt = (x, z) => {
    const V = fields.vein(x, z, opt.rv ?? 0.14)
    // (edge: 1 at the outline, 0 from 0.35 m inside it.)
    const edge = 1 - Math.min(1, Math.max(0, -fields.web(x, z) / 0.35))
    return { v: V.v, tx: V.tx, tz: V.tz, young: V.young, mature: mature(V.young), fresh: fresh(V.young), lobe: V.lobe, stretch: V.stretch ?? 1, edge, matter: matterAt(x, z), body: 1 - smooth(-0.05, 0.12, fields.inBody(x, z)), beyond: smooth(0.15, 0.5, fields.inBody(x, z)), fill: net.ring?.fill ?? 1, give: net.give ?? 0, full: net.full ?? 1 }
  }
  const targets = new Float32Array(M)
  const stiffMap = new Map()
  for (let k = 0; k < M; k++) {
    const p = a[k]
    const q = b[k]
    const ex = X(q) - X(p)
    const ez = Z(q) - Z(p)
    const el = Math.hypot(ex, ez) || 1
    const C = ctxAt(0.5 * (X(p) + X(q)), 0.5 * (Z(p) + Z(q)))
    const c = ((ex / el) * C.tx + (ez / el) * C.tz) ** 2
    const pad = padding(p) || padding(q)
    // Along a vein: as far as the vein has lengthened. Across: as its role says.
    // (edgeAlong: near its outline the membrane also grows along it, so a margin longer than its middle saddles.)
    const along = (1 + (C.stretch - 1) * Math.min(1, C.v * 1.6)) * (1 + (org.memb.edgeAlong ? org.memb.edgeAlong(C) : 0))
    const across = org.memb.across(C)
    // (alongToo: the membrane's own growth is in every direction, the vein's stretch where it runs along one.)
    targets[k] = pad ? 1 : org.memb.alongToo ? Math.max(along, across) * c * Math.min(1, C.v * 1.6) + across * (1 - c * Math.min(1, C.v * 1.6)) : along * c + across * (1 - c)
    stiffMap.set(p * N + q, pad ? 0.05 : kind[k] >= 3 ? 0.25 : 0.8)
    // (Warm: already grown, so its rests hold from the start.)
    if (warm) sheet.rest[k] = sheet.r0[k] * targets[k]
  }
  const lift = new Float32Array(N)
  // (Pressure, where its role holds air: along the sheet's normal, which for this grid points down, so negative is up.)
  const pressure = org.memb.pressure ? new Float32Array(N) : null
  for (let n = 0; n < N; n++) {
    if (!keep[n]) continue
    const C = ctxAt(X(n), Z(n))
    lift[n] = padding(n) ? 0.0003 : org.memb.lift(C)
    if (pressure && !padding(n)) pressure[n] = -org.memb.pressure(C)
  }
  // Held: every particle on a strong vein, to where the structure carries it.
  let held = 0
  for (let n = 0; n < N; n++) {
    if (!keep[n] || padding(n)) continue
    const V = fields.vein(X(n), Z(n), 0.1, org.memb.pinW)
    if (V.d > 0.55 * h) continue
    const d = moved(X(n), Z(n))
    pin(sheet, n, [X(n) + d[0], ground(X(n), Z(n)) + 0.012 + d[1], Z(n) + d[2]])
    held++
  }
  solveSheet(sheet, {
    steps: opt.steps ?? (warm ? 110 : 260),
    iterations: 6,
    gravity: 0.0003,
    damping: 0.9,
    bend: 0.3,
    targets: warm ? null : targets,
    growEvery: 6,
    ground: (x, z) => ground(x, z),
    friction: 0.9,
    thickness: opt.thickness ?? 0.08,
    selfEvery: 2,
    lift,
    pressure,
    stiffOf: (p, q) => stiffMap.get(p * N + q),
    // (107) The organ's ceiling bounds its membrane too (Study 106's colony 11: an open ring's membrane, not its veins,
    // stood about 1 m).
    ceiling: org.memb.ceiling && org.skel.ceiling ? org.skel.ceiling(net) : null,
  })
  smoothSheet(sheet, { passes: 2, ground: (x, z) => ground(x, z) })
  // The surface carried on past its kept region (harmonic: each unkept particle the mean of its neighbours), so the
  // refined surface near the cut does not bend toward where the sheet was laid.
  const x = sheet.x
  for (let it = 0; it < 60; it++)
    for (let n = 0; n < N; n++) {
      if (keep[n]) continue
      const i = n % NU
      const j = Math.floor(n / NU)
      let sx = 0
      let sy = 0
      let sz = 0
      let c = 0
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di
        const jj = j + dj
        if (ii < 0 || jj < 0 || ii >= NU || jj >= NV) continue
        const o = 3 * (jj * NU + ii)
        sx += x[o]
        sy += x[o + 1]
        sz += x[o + 2]
        c++
      }
      x[3 * n] = sx / c
      x[3 * n + 1] = sy / c
      x[3 * n + 2] = sz / c
    }
  const fine = refineSheet({ nu: NU, nv: NV, x }, F, { basis: 'bspline' })
  const fu = fine.nu
  const fv = fine.nv
  const fh = h / F
  const nf = fu * fv
  const s = new Float32Array(nf)
  const vein = new Float32Array(nf)
  const tube = new Float32Array(nf)
  const age = new Float32Array(nf)
  for (let J = 0; J < fv; J++)
    for (let I = 0; I < fu; I++) {
      const k = J * fu + I
      const mx = x0 + I * fh
      const mz = z0 + J * fh
      s[k] = -fields.web(mx, mz)
      const V = fields.vein(mx, mz, 0.035, 0.08)
      vein[k] = fields.canal(mx, mz)
      tube[k] = fields.tube(mx, mz)
      age[k] = V.young
    }
  const nrm = sheetNormals(fine.x, fine.tri)
  // A point on the ground plane, carried into the body (bilinear on the fine grid), with the body's normal there.
  const carry = (px, pz) => {
    const fi = Math.max(0, Math.min(fu - 1.001, (px - x0) / fh))
    const fj = Math.max(0, Math.min(fv - 1.001, (pz - z0) / fh))
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const v = fj - j
    const out = [0, 0, 0, 0, 0, 0]
    for (const [di, dj, wgt] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) {
      const o = 3 * ((j + dj) * fu + i + di)
      for (let c = 0; c < 3; c++) {
        out[c] += fine.x[o + c] * wgt
        out[3 + c] += nrm[o + c] * wgt
      }
    }
    const l = Math.hypot(out[3], out[4], out[5]) || 1
    return { p: out.slice(0, 3), n: [out[3] / l, out[4] / l, out[5] / l] }
  }
  let top = 0
  for (let n = 0; n < N; n++) if (keep[n] && !padding(n)) top = Math.max(top, x[3 * n + 1] - ground(x[3 * n], x[3 * n + 2]))
  let skTop = 0
  for (let i = 0; i < nodes.length; i++) skTop = Math.max(skTop, skel[3 * i + 1] - ground(skel[3 * i], skel[3 * i + 2]))
  return { fine, fu, fv, s, vein, tube, age, nrm, carry, skel, sheetX: Float32Array.from(x), top, skTop, held, kept: keep.reduce((t, v) => t + v, 0), N }
}

// (103) Lobed body, refined: as `lobed`, with
//   - lobe margins that also grow along their length, so they saddle in a few broad waves;
//   - its own ribs and ring canal a little fuller.
ORGS.lobedR = {
  ...ORGS.lobed,
  // (Only on the lobes, clearly beyond the body (0.15-0.5 m past its ring): on the body's own margin it would sag
  // into the arched openings.)
  memb: { ...ORGS.lobed.memb, edgeAlong: (q) => q.beyond * 0.16 * q.edge ** 2 },
  web: { ...ORGS.lobed.web, structTube: 0.008 },
}
// (103, tried, not adopted) And an inner lip (velum) under its arched margin between the feet: in clay it hangs inside,
// barely seen from outside; untested in the film.
ORGS.lobedV = { ...ORGS.lobedR, velum: { depth: 0.2, curl: 0.9 } }

/**
 * (103) The body's life. A staged schedule, in the body's own normalized time L (0..1); every phase follows from the
 * network's own growth order and ages:
 *   - grow: the network extends toward the matter in the order it grew (space colonization's steps), eased over
 *     this span of L. A node grows out from its parent;
 *   - matDur: each part matures over this share of the network's growth after it is born, so older parts develop
 *     first and the youngest last (asynchronous);
 *   - ringDelay, ringSpan: the ring canal forms behind the front once the front has passed the ring's age by
 *     ringDelay, running along each arc from one foot to the next over ringSpan;
 *   - fillSpan: once the ring is closed, the body's membrane spreads inward from its ribs and ring over this span, and
 *     the body rises as it fills;
 *   - spent (staged): one patch's matter is gathered between `from` and `to`. The lobe that carries it narrows, lowers,
 *     and dissolves from its tip back toward the body, youngest first (as 98C's organ);
 *   - give (staged): its trunk draws in and its held air eases, so the body bows toward its root.
 */
export const LIFE = { grow: [0, 0.52], matDur: 0.4, ringDelay: 0.12, ringSpan: 0.07, fillSpan: 0.13, spent: { patch: 3, from: 0.64, to: 0.83 }, give: [0.87, 1] }

// (Ease out: fast at first, then slowing as it reaches its last matter.)
const easeOut = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 1.7

/** Sets each node's presence (on), maturity (mat) and matter remaining (remain) at life time L, and the ring's state. */
export function applyLife(net, sched, L) {
  const { nodes, ring } = net
  const maxBorn = nodes.reduce((m, n) => (n.ring ? m : Math.max(m, n.born)), 1)
  const span = sched.grow[1] - sched.grow[0]
  const b = maxBorn * easeOut((L - sched.grow[0]) / span)
  // (The L at which the network's growth reaches a given born step: the ease inverted.)
  const whenBorn = (born) => sched.grow[0] + span * (1 - (1 - Math.min(1, born / maxBorn)) ** (1 / 1.7))
  const sp = sched.spent
  const rX = sp ? 1 - smooth(sp.from, sp.to, L) : 1
  // (The spent lobe's dissolving front, along it from its tip (outT 1) back to the body (0).)
  const front = sp ? 1.08 - 1.2 * smooth(sp.from + 0.02, sp.to + 0.03, L) : 2
  const give = sched.give ? smooth(sched.give[0], sched.give[1], L) : 0
  let ringGrow = 0
  let fill = 0
  if (ring) {
    const Lr = whenBorn(ring.age * maxBorn + sched.ringDelay * maxBorn)
    ringGrow = smooth(Lr, Lr + sched.ringSpan, L)
    // (105, fillFrom 'hub': the membrane spreads out from the hub while the ring forms, not after it closes.)
    fill = sched.fillFrom === 'hub' ? smooth(Lr - 0.04, Lr + sched.ringSpan + 1.4 * sched.fillSpan, L) : smooth(Lr + sched.ringSpan, Lr + sched.ringSpan + sched.fillSpan, L)
    ring.grow = ringGrow
    ring.fill = fill
    ring.fillFrom = sched.fillFrom ?? 'veins'
  }
  net.give = give
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    let on = 1
    if (n.ring) {
      // (Along its arc, from its first foot.)
      const arcLen = ring.arcs[n.arc].length - 1
      on = Math.max(0, Math.min(1, (ringGrow - n.arcU) * arcLen + 1))
    } else if (i > 0) on = Math.max(0, Math.min(1, b - n.born + 1))
    const share = sp && n.pflow && n.flow > 0 ? (n.pflow[sp.patch] ?? 0) / n.flow : 0
    n.remain = 1 - share * (1 - rX)
    // (The spent lobe, beyond the ring, dissolving from its tip. Its foot, where it meets the ring, is the body's own
    // and stays.)
    if (share > 0.5 && !n.inRing && !n.ring && (n.outT ?? 0) > 0.04) on *= smooth(-0.1, 0.06, front - n.outT)
    n.on = on
    n.mat = n.ring ? ringGrow : smooth(0, sched.matDur * maxBorn, b - n.born)
  }
  settleNet(net)
  return { b, maxBorn, ringGrow, fill, give, rX }
}

// (Each node where its presence puts it (grown out from its parent as far as `on`), and each segment between them.)
function settleNet(net) {
  const { nodes, segs, ring } = net
  const ringGrow = ring?.grow ?? 1
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    const on = n.on ?? 1
    if (i === 0) n.p = n.p0.slice()
    else {
      const pp = nodes[n.parent]
      n.p = on >= 1 ? n.p0.slice() : [pp.p[0] + (n.p0[0] - pp.p0[0]) * on, n.p0[1], pp.p[2] + (n.p0[2] - pp.p0[2]) * on]
    }
  }
  for (const sg of segs) {
    const a = nodes[sg.ia]
    const z = nodes[sg.ib]
    sg.ax = a.p[0]
    sg.az = a.p[2]
    sg.bx = sg.closing ? z.p0[0] : z.p[0]
    sg.bz = sg.closing ? z.p0[2] : z.p[2]
    const absent = sg.closing ? (a.on ?? 1) < 1 || ringGrow < 1 : (z.on ?? 1) <= 0
    sg.off = absent || Math.hypot(sg.bx - sg.ax, sg.bz - sg.az) < 1e-4
    sg.remain = z.remain
    sg.mat = z.mat
  }
}

/**
 * The body's life: solved at `samples` moments of L, each from where the last left it (its structure and its
 * membrane), so it develops continuously rather than being re-made. Returns per moment the fine grid's positions,
 * cut field, canal and tube fields; drawn by interpolating between moments.
 */
export function lifeOf(net, org, sched = LIFE, opt = {}) {
  const K = opt.samples ?? 56
  const out = []
  let warm = null
  let grid = null
  for (let k = 0; k < K; k++) {
    const L = k / (K - 1)
    const st = applyLife(net, sched, L)
    const B = growBody(net, org, { ...opt, warm })
    out.push({ L, x: B.fine.x, s: B.s, vein: B.vein, tube: B.tube, top: B.top, st })
    grid = { fu: B.fu, fv: B.fv, tri: B.fine.tri }
    warm = { skel: { x: B.skel, on: Float32Array.from(net.nodes, (n) => n.on ?? 1) }, x: B.sheetX }
  }
  return { samples: out, ...grid }
}

// (103) The lobed body (refined) over its life: as lobedR, with every growth and lift following each part's maturity
// and matter remaining, the body's own ribs and membrane following the ring and its filling, and, giving, its trunk
// drawn in and its held air eased so it bows toward its root.
const ringOf = (nd) => roleOf(nd) === 'ring'
ORGS.lobedLife = {
  ring: { at: 0.45 },
  skel: {
    grow: (nd) => {
      if ((nd.on ?? 1) <= 0 || ringOf(nd) || nd.internal) return 1
      if (nd.inRing) return 1 + 0.4 * (nd.mat ?? 1) * (nd.fillNow ?? 1)
      return roleOf(nd) === 'branch' ? 1 + 0.3 * (1 - fresh(nd.young)) * nd.remain * (nd.mat ?? 1) : 1
    },
    lift: (nd) => {
      if ((nd.on ?? 1) <= 0 || nd.internal) return 0
      // (The ring's canal lifts only as the body fills, once its feet are held: the margin arches as the body matures.)
      if (ringOf(nd)) return 0.0012 * (nd.fillNow ?? 1) * (1 - 0.4 * (nd.giveNow ?? 0))
      if (nd.inRing) return 0.001 * (nd.mat ?? 1) * (nd.fillNow ?? 1) * (1 - 0.5 * (nd.giveNow ?? 0))
      return roleOf(nd) === 'branch' ? 0.0007 * (1 - fresh(nd.young)) * nd.remain * (nd.mat ?? 1) : 0
    },
    bend: 0.8,
    joint: 1,
    ringC: 1.1,
    holdTips: true,
    holdFeet: true,
  },
  memb: {
    across: (q) => 1 + 0.12 * q.body + (1 - q.body) * (0.1 * q.mature + 0.22 * q.edge ** 1.5) + 0.06 * q.fresh,
    lift: (q) => (1 - q.body) * 0.0006 * q.edge ** 1.5,
    pressure: (q) => 0.001 * q.body * (q.fill ?? 1) * (1 - 0.6 * (q.give ?? 0)),
    edgeAlong: (q) => q.beyond * 0.16 * q.edge ** 2,
    pinW: 0.3,
  },
  web: {
    ...lamina({
      trunk: () => 0.03,
      // (A lobe broadens late in its own maturing, so the collecting lobes develop after the body, each in turn.)
      branch: (t, sg) => (sg.inRing ? 0.06 : 0.05 + (0.07 + 0.34 * Math.sin(Math.PI * (0.32 + 0.68 * Math.min(1, sg.outT))) ** 0.8) * sg.remain * smooth(0.45, 1, sg.mat ?? 1)),
      twig: () => 0.05,
      front: (t, sg) => 0.04 + 0.06 * sg.remain,
      ring: () => 0.06,
    }),
    body: true,
    structTube: 0.008,
  },
}

/**
 * (104) The body driven by C2's actual ecology instead of a staged time. Three quantities, kept apart:
 *   - gathered: what C2 has taken in from the colony's band, as a share of the band's matter at 0 h. The body develops
 *     with it (its growth order, maturing, ring and body as Study 103's life, its development time running with
 *     intake): growth from intake, which does not undo;
 *   - full: what C2 holds now, against a reference. The held air and the rise of its ribs and ring follow it, so it
 *     slackens as it empties;
 *   - given: what C2 has given (laid at a seed site, or covering a lone pioneer's upkeep), as a share of the most it
 *     held. The tissue dissolves from its furthest part back toward its root (the release site lies beside it), so far
 *     as that share, 98C's dissolution;
 * and, per place, `avail`: the matter still lying at each point the network grew toward, as a share of what lay there
 * at 0 h. Each part's remain is what still lies where it serves; its collecting lobes broaden and lift by it.
 * Representational: nothing here moves matter. C2 gathers from every band cell at once, so the network's growth order
 * is not a record of where it gathered first.
 */
export const ECO = { devAt: 0.55, devTo: 0.8, dissolveMax: 0.9, life: { ...LIFE, spent: null, give: null, fillFrom: 'hub' } }
export function applyEco(net, eco, drv) {
  const Ldev = eco.devTo * Math.min(1, drv.gathered / eco.devAt)
  const st = applyLife(net, eco.life, Ldev)
  const { nodes, pts } = net
  // What still lies where each part serves (its own points and all beyond it).
  const live = new Float64Array(nodes.length)
  for (let i = 0; i < nodes.length; i++) for (const k of nodes[i].own ?? []) live[i] += (pts[k][3] ?? 1) * Math.max(0, Math.min(1, drv.avail[k]))
  for (let i = nodes.length - 1; i > 0; i--) if (!nodes[i].ring) live[nodes[i].parent] += live[i]
  for (let i = 0; i < nodes.length; i++) if (!nodes[i].ring) nodes[i].remain = nodes[i].flow > 0 ? live[i] / nodes[i].flow : 1
  // Giving: the furthest tissue first, back toward the root.
  const root = nodes[0].p0
  let maxRad = 1e-6
  for (const n of nodes) maxRad = Math.max(maxRad, Math.hypot(n.p0[0] - root[0], n.p0[2] - root[2]))
  const given = Math.max(0, Math.min(1, drv.given))
  const front = 1 - eco.dissolveMax * given
  // (Once it opens to give, its held air goes: an opened body cannot hold it.)
  const full = drv.full * (1 - smooth(0, 0.12, given))
  for (const n of nodes) {
    const rad = Math.hypot(n.p0[0] - root[0], n.p0[2] - root[2]) / maxRad
    n.on = (n.on ?? 1) * smooth(-0.06, 0.06, front - rad)
    n.full = full
  }
  net.full = full
  net.cut = given > 0 ? { x: root[0], z: root[2], r: (front + 0.04) * maxRad } : null
  settleNet(net)
  return { ...st, Ldev, front }
}

// (104) The lobed body (refined) living by C2: as lobedLife, its held air and its ribs' and ring's rise by how full its
// store is (net.full), with no staged bow.
ORGS.lobedEco = {
  ...ORGS.lobedLife,
  skel: {
    ...ORGS.lobedLife.skel,
    lift: (nd) => {
      if ((nd.on ?? 1) <= 0 || nd.internal) return 0
      const full = nd.full ?? 1
      if (ringOf(nd)) return 0.0012 * (nd.fillNow ?? 1) * (0.35 + 0.65 * full)
      if (nd.inRing) return 0.001 * (nd.mat ?? 1) * (nd.fillNow ?? 1) * (0.35 + 0.65 * full)
      return roleOf(nd) === 'branch' ? 0.0007 * (1 - fresh(nd.young)) * nd.remain * (nd.mat ?? 1) : 0
    },
    // (106) Its lift's ceiling: 0.7 m above the ground when its store is full, 0.25 m when empty (what it holds).
    ceiling: (net) => 0.25 + 0.45 * (net.full ?? 1),
  },
  memb: {
    ...ORGS.lobedLife.memb,
    pressure: (q) => 0.001 * q.body * (q.fill ?? 1) * (q.full ?? 1),
  },
  // (105: the body's own ribs broaden into membrane as they mature, so the network passes into the body without a gap.)
  web: {
    ...ORGS.lobedLife.web,
    width: (sg) => (sg.inRing && sg.role === 'branch' ? 0.05 + 0.14 * smooth(0.2, 1, sg.mat ?? 1) : ORGS.lobedLife.web.width(sg)),
  },
}

/** (105) Whether a point of the ground plane lies within the body its ring encloses (< 0 inside). */
export const sdPolyOf = (net, x, z) => (net.ring ? sdPoly(x, z, net.ring.poly) : 1)

// (107) The live gathering tissue, simpler in its expression (complex rules, simple form): its lobes' margins saddle
// and curl half as much as Study 103's, so the few major lobes read as broad, smooth surfaces rather than many folded
// edges. Its structure, life, dissolution and ceiling are lobedEco's.
// Its height is bounded by what it holds throughout: its ribs lengthen no more than the ceiling allows across the
// ring's span (`ribCap`), and its membrane's lift and held air fade below it (`ceiling`), as its veins' lift already did.
ORGS.lobedEco107 = {
  ...ORGS.lobedEco,
  skel: { ...ORGS.lobedEco.skel, ribCap: true },
  memb: {
    ...ORGS.lobedEco.memb,
    lift: (q) => 0.5 * ORGS.lobedEco.memb.lift(q),
    edgeAlong: (q) => 0.5 * ORGS.lobedEco.memb.edgeAlong(q),
    ceiling: true,
  },
}

// (107B) The tissue's relationship to the collective body: it grows out of its attachment as one surface rather than
// as a stalk beside the colony. Its trunk is a broad band from the attachment into the body (the architecture's own
// dense attachment, thin free margins); neighbouring laminae merge into larger surfaces; the veins that are not its
// structure are quieter tubes, so the network stays underneath without every branch reading as a vein. Its veins are
// a drawing of the gathering, not channels: nothing travels through them.
ORGS.lobedEco107B = {
  ...ORGS.lobedEco107,
  web: {
    ...ORGS.lobedEco107.web,
    width: (sg) => (sg.role === 'trunk' ? 0.26 : ORGS.lobedEco107.web.width(sg)),
    blend: 0.42,
    tubeScale: 0.35,
  },
}
