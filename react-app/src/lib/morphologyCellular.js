import * as THREE from 'three'
import { mulberry32 } from './noise'
import { surfaceNets } from './isosurface'
import { GENOMES as GENOMES_B, growMorphologyExpressive } from './morphologyExpressive'

/**
 * Study 28F (docs/28f-cellular-accretion.md): 04 rethought as cellular
 * accretion, after two photographs associated with Chiharu Shiota's
 * sculptural language (docs/references/shiota-*), in concept only:
 * chambers within chambers, and unequal volumes made one body by contact
 * and tension.
 *
 * Both are grown as chambers accreting over time. Each chamber is a
 * slightly irregular ellipsoid; the body is one implicit field meshed by
 * surface nets as a thin closed shell (like blown glass, it shows two
 * faces), with openings whose rims are rolled and smaller chambers held
 * inside the large ones.
 *
 *   04A Fused Cellular Body: one body grown from an old, broad core toward
 *     one side. Each bud is smaller than its parent and sunk partly into
 *     it; where an old pair has grown together they are one continuous
 *     chamber, elsewhere they press and are parted by a thin wall inside.
 *     The large chambers hold small chambers clustered on their floor. A
 *     low, lobed, asymmetric mound.
 *   04B Accreted Cellular Colony: unequal chambers accumulating upward and
 *     outward from one founder. Some press flat against their parent;
 *     others are held off by a waisted neck of membrane, and neighbours
 *     close enough are drawn together by necks too. A chamber lifted with
 *     nothing under it stands on a waisted stem flaring into the ground.
 *     Small young cups gather around the base. A taller, airier cluster.
 *
 * 04 is 28B's, for comparison. Seeded throughout.
 */

const TAU = Math.PI * 2
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => scale(a, 1 / (len(a) || 1))
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
const smax = (a, b, k) => -smin(-a, -b, k)

const porous = { ...GENOMES_B.find((g) => g.key === 'porous'), board: [-7.6, 3.6], row: -13 }

export const GENOMES = [
  porous,
  {
    key: 'fused',
    number: '04A',
    title: 'Fused Cellular Body',
    note: 'Unequal chambers packed from one old core toward one side, pressed and partly grown together, walls and smaller chambers inside',
    construction: 'packed chambers in one fused shell',
    body: {
      // The body plan: the old core's height and half-width, and the lobes it has grown out to one side by.
      height: [1.3, 1.7],
      width: [0.9, 1.15],
      lobes: [2, 3],
      // How far the skin lies within the plan where no chamber bulges past it.
      inset: 0.1,
      // Chambers: how many at most, their radii (the growing end's to the core's), how far they press, how flat.
      most: 34,
      size: [0.16, 0.5],
      press: 0.22,
      squash: [0.58, 0.85],
      // The chance two old neighbours have grown into one chamber.
      fuse: 0.45,
    },
    inner: { most: 4, size: [0.16, 0.3] },
    openings: [1, 3],
    shell: 0.02,
    wall: 0.012,
    tint: '#D2CFF5',
    film: { gain: 1.1, edgeGlow: 0.16, specular: 0.1, core: true },
    board: [0, -2.6],
    row: 0,
    frame: 1.05,
    refFrame: 1.0,
  },
  {
    key: 'accreted',
    number: '04B',
    title: 'Accreted Cellular Colony',
    note: 'Groups of unequal chambers pressed together, the oldest stacked, held to one another and to the ground by stretched membrane',
    construction: 'pressed chambers in groups, joined by webs',
    colony: {
      groups: [2, 4],
      spacing: [2.0, 2.8],
      // Chambers in a group, the youngest group to the oldest; their radii.
      cells: [5, 11],
      size: [0.14, 0.78],
      press: 0.15,
      sit: 0.5,
      squash: [0.72, 0.95],
      // Webs from the tallest chambers to the ground; how far a web narrows at its middle.
      tethers: [1, 3],
      waist: 0.45,
      // Within a group, the chance two neighbours this far apart (or nearer) are held by a web.
      webs: 0.35,
      reachWeb: 0.45,
      mostWebs: 10,
      satellites: [4, 7],
    },
    inner: { most: 2, size: [0.3, 0.44] },
    openings: [2, 4],
    shell: 0.02,
    tint: '#D0D2F6',
    film: { gain: 1.1, edgeGlow: 0.16, specular: 0.1, core: true },
    board: [7.6, 3.6],
    row: 13,
    frame: 1.15,
    refFrame: 1.15,
  },
]

export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction ?? '28B: implicit shell' },
  { label: 'Chambers', value: (g) => (g.body ? `up to ${g.body.most}, packed into one body` : g.colony ? `${g.colony.groups[0]}–${g.colony.groups[1]} groups of ${g.colony.cells[0]}–${g.colony.cells[1]}` : '7–9 hooded cells') },
  { label: 'Within', value: (g) => (g.body ? 'walls, small chambers held inside' : g.colony ? 'webs between, chambers held inside' : 'openings') },
]

/* --- chambers ------------------------------------------------------------------- */

/** A chamber: an ellipsoid with its own frame (yawed, tilted). */
export function chamber(c, r, yaw, tilt, info = {}) {
  const ex = [Math.cos(yaw), 0, Math.sin(yaw)]
  const ez0 = [-Math.sin(yaw), 0, Math.cos(yaw)]
  const ey = norm(add(scale([0, 1, 0], Math.cos(tilt)), scale(ez0, Math.sin(tilt))))
  const ez = norm(cross(ex, ey))
  return { c, r, ex, ey, ez, R: Math.max(...r), ...info }
}

/** An ellipsoid's (approximate) signed distance. */
export function ellipsoid(cl, x, y, z) {
  const qx = x - cl.c[0]
  const qy = y - cl.c[1]
  const qz = z - cl.c[2]
  const lx = (qx * cl.ex[0] + qy * cl.ex[1] + qz * cl.ex[2]) / cl.r[0]
  const ly = (qx * cl.ey[0] + qy * cl.ey[1] + qz * cl.ey[2]) / cl.r[1]
  const lz = (qx * cl.ez[0] + qy * cl.ez[1] + qz * cl.ez[2]) / cl.r[2]
  const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz)
  const k1 = Math.sqrt((lx / cl.r[0]) ** 2 + (ly / cl.r[1]) ** 2 + (lz / cl.r[2]) ** 2)
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...cl.r)
}

/** How far a chamber reaches from its centre along a direction. */
export function reach(cl, d) {
  const lx = dot(d, cl.ex) / cl.r[0]
  const ly = dot(d, cl.ey) / cl.r[1]
  const lz = dot(d, cl.ez) / cl.r[2]
  return 1 / Math.sqrt(lx * lx + ly * ly + lz * lz)
}

export function weighted(random, w) {
  const total = w.reduce((s, x) => s + x, 0)
  let r = random() * total
  for (let k = 0; k < w.length; k++) {
    r -= w[k]
    if (r <= 0) return k
  }
  return w.length - 1
}

/** An opening on a chamber, in the direction `dir` from its centre: rolled, elliptical, `size` across. */
export function opening(cl, dir, size, random) {
  const n = norm(dir)
  const c = add(cl.c, scale(n, reach(cl, n)))
  const u = norm(Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0]))
  const v = cross(n, u)
  const e = lerp(1, 1.5, random())
  return { c, n, u, v, a: size * Math.sqrt(e), b: size / Math.sqrt(e), depth: 0.14 }
}

/** The openings' field: negative inside any of them. */
export function openingsField(openings) {
  const R = Math.max(0.1, ...openings.map((o) => Math.max(o.a, o.b))) + 0.15
  return (x, y, z) => {
    let o = 1e9
    for (const op of openings) {
      const qx = x - op.c[0]
      const qy = y - op.c[1]
      const qz = z - op.c[2]
      if (qx * qx + qy * qy + qz * qz > R * R) continue
      const lu = (qx * op.u[0] + qy * op.u[1] + qz * op.u[2]) / op.a
      const lv = (qx * op.v[0] + qy * op.v[1] + qz * op.v[2]) / op.b
      const ln = (qx * op.n[0] + qy * op.n[1] + qz * op.n[2]) / op.depth
      const k0 = Math.sqrt(lu * lu + lv * lv + ln * ln)
      const k1 = Math.sqrt((lu / op.a) ** 2 + (lv / op.b) ** 2 + (ln / op.depth) ** 2)
      o = Math.min(o, k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -op.depth)
    }
    return o
  }
}

/** Chambers settled on a large chamber's floor, clustered and pressed together: smaller volumes held inside. */
function holdInside(host, n, size, random, clear) {
  const held = []
  const floor = host.c[1] - host.r[1]
  for (let k = 0; k < n; k++) {
    for (let tries = 0; tries < 30; tries++) {
      const r = host.R * lerp(size[0], size[1], random())
      const ry = r * lerp(0.7, 0.92, random())
      // The first anywhere low on the floor; each next against one already there.
      let c
      if (!held.length) {
        const a = random() * TAU
        const d = random() * host.R * 0.35
        c = [host.c[0] + Math.cos(a) * d, Math.max(floor, 0) + ry + 0.035, host.c[2] + Math.sin(a) * d]
      } else {
        const o = held[Math.floor(random() * held.length)]
        const a = random() * TAU
        const d = (o.R + r) * 0.92
        c = [o.c[0] + Math.cos(a) * d, Math.max(floor, 0) + ry + 0.035 + (random() < 0.3 ? o.r[1] * 0.8 : 0), o.c[2] + Math.sin(a) * d]
      }
      const cl = chamber(c, [r * lerp(1, 1.18, random()), ry, r * lerp(0.86, 1, random())], random() * Math.PI, (random() - 0.5) * 0.4)
      // Wholly inside, clear of the walls, apart from the others (or just touching).
      if (ellipsoid(host, ...c) > -(cl.R + 0.05)) continue
      if (clear(c) < cl.R + 0.04) continue
      if (held.some((o) => len(sub(o.c, c)) < (o.R + cl.R) * 0.88)) continue
      held.push(cl)
      break
    }
  }
  return held
}

/* --- packing: chambers settling among the others --------------------------------- */

export const meanR = (cl) => (cl.r[0] + cl.r[1] + cl.r[2]) / 3

/** Pressed together: overlap beyond `press` pushed apart, the smaller moving more; none below its floor. */
function relax(cells, press, sit, iterations = 30) {
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = cells[i]
        const b = cells[j]
        const d = sub(b.c, a.c)
        const dl = len(d)
        const target = (meanR(a) + meanR(b)) * (1 - press)
        if (dl >= target || dl < 1e-6) continue
        const wa = meanR(b) ** 2 / (meanR(a) ** 2 + meanR(b) ** 2)
        const push = scale(d, (target - dl) / dl)
        a.c = sub(a.c, scale(push, wa))
        b.c = add(b.c, scale(push, 1 - wa))
      }
    }
    for (const cl of cells) cl.c[1] = Math.max(cl.c[1], cl.r[1] * sit)
  }
}

/**
 * A chamber forming at the ground among others (`young`, held where it forms): whatever it presses into is
 * pushed away from it, up if anything; then everything not held settles under its own weight, resting on
 * what is below it.
 */
export function rise(cells, young, press, sit, iterations = 40) {
  for (let it = 0; it < iterations; it++) {
    for (const cl of cells) if (cl !== young) cl.c[1] -= 0.015
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = cells[i]
        const b = cells[j]
        const d = sub(b.c, a.c)
        const dl = len(d)
        const target = (meanR(a) + meanR(b)) * (1 - press)
        if (dl >= target || dl < 1e-6) continue
        // The young one holds its place and lifts what it presses into, straight up, as far as it must.
        if (a === young || b === young) {
          const o = a === young ? b : a
          const dxz = Math.hypot(o.c[0] - young.c[0], o.c[2] - young.c[2])
          if (dxz < target) o.c[1] = Math.max(o.c[1], young.c[1] + Math.sqrt(target * target - dxz * dxz))
          continue
        }
        // Between two older, the smaller moves more.
        const push = scale(d, (target - dl) / dl)
        const wa = meanR(b) ** 2 / (meanR(a) ** 2 + meanR(b) ** 2)
        a.c = sub(a.c, scale(push, wa))
        b.c = add(b.c, scale(push, 1 - wa))
      }
    }
    for (const cl of cells) cl.c[1] = Math.max(cl.c[1], cl.r[1] * sit)
  }
}

/* --- 04A: a fused cellular body ------------------------------------------------- */

function fusedBody(genome, random, pick) {
  const B = genome.body
  const growth = random() * TAU
  // The body plan: the old core high and broad, and the way it has grown since, out to one side, lower and
  // narrower, turning a little.
  const H0 = pick(B.height)
  const W0 = pick(B.width)
  const plan = [chamber([0, H0 * 0.22, 0], [W0, H0 * 0.78, W0 * lerp(0.78, 0.95, random())], growth + (random() - 0.5) * 0.6, 0)]
  const nl = Math.round(pick(B.lobes))
  let heading = growth
  let at = [0, 0, 0]
  for (let l = 1; l <= nl; l++) {
    const f = l / nl
    heading += (random() - 0.5) * 1.0
    at = add(at, scale([Math.cos(heading), 0, Math.sin(heading)], W0 * lerp(0.75, 1.0, random()) * (1 - 0.3 * f)))
    const w = W0 * lerp(0.78, 0.42, f) * lerp(0.9, 1.1, random())
    const h = H0 * lerp(0.62, 0.3, f) * lerp(0.9, 1.1, random())
    plan.push(chamber([at[0], h * 0.18, at[2]], [w * 1.15, h, w * 0.85], heading + (random() - 0.5) * 0.4, 0, { l }))
  }
  const envelope = (x, y, z) => {
    let d = 1e9
    for (const e of plan) d = smin(d, ellipsoid(e, x, y, z), 0.35)
    return d
  }
  // How old the matter is at a point: the core's oldest, the growing end youngest.
  const ageAt = (p) => {
    let best = 0
    let bd = 1e9
    plan.forEach((e, l) => {
      const d = ellipsoid(e, ...p) / e.R
      if (d < bd) {
        bd = d
        best = l
      }
    })
    return best / nl
  }

  // The chambers, packed into the plan in the order it grew: the core's large, the growing end's small. Each
  // may bulge a little past the plan, so the skin is lobed.
  const [bx0, , bz0, bx1, by1, bz1] = boundsOf(plan.map((e) => ({ c: e.c, R: e.R })))
  const tries = []
  for (let k = 0; k < 900; k++) {
    const p = [lerp(bx0, bx1, random()), lerp(0, by1, random()), lerp(bz0, bz1, random())]
    if (envelope(...p) > 0) continue
    tries.push({ p, t: ageAt(p) + 0.15 * random() })
  }
  tries.sort((a, b) => a.t - b.t)
  const cells = []
  for (const { p, t } of tries) {
    if (cells.length >= B.most) break
    const r = lerp(B.size[1], B.size[0], Math.pow(clamp(t, 0, 1), 0.8)) * lerp(0.75, 1.2, random())
    if (cells.some((o) => len(sub(o.c, p)) < (meanR(o) + r) * (1 - B.press))) continue
    const sq = pick(B.squash)
    cells.push(chamber(p, [r * lerp(1.0, 1.5, random()), r * sq, r * lerp(0.8, 1, random())], random() * Math.PI, (random() - 0.5) * 0.5, { age: t }))
  }
  const n = cells.length
  cells.forEach((cl) => (cl.old = 1 - clamp(cl.age, 0, 1)))
  // The skin follows the plan, slightly within it, where no chamber reaches past it: the body is one volume,
  // filled by its chambers.
  const within = (x, y, z) => envelope(x, y, z) + B.inset

  // Grown together: a few old neighbours are one chamber (no wall between them).
  const group = cells.map((_, i) => i)
  const find = (i) => (group[i] === i ? i : (group[i] = find(group[i])))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (cells[i].old < 0.35 || cells[j].old < 0.35) continue
      if (len(sub(cells[i].c, cells[j].c)) < (meanR(cells[i]) + meanR(cells[j])) * (1 - B.press * 0.5) && random() < B.fuse) group[find(i)] = find(j)
    }
  }
  const chambers = []
  const of = new Map()
  cells.forEach((cl, i) => {
    const g = find(i)
    if (!of.has(g)) {
      of.set(g, chambers.length)
      chambers.push([])
    }
    chambers[of.get(g)].push(cl)
  })
  const chamberAt = (members, x, y, z) => {
    let d = ellipsoid(members[0], x, y, z)
    for (let m = 1; m < members.length; m++) d = smin(d, ellipsoid(members[m], x, y, z), 0.07)
    return d
  }
  // A coarse index: each cell of a grid lists the chambers that can matter there (any nearer than its reach
  // and a margin), so a point asks only those.
  const [gx0, gy0, gz0, gx1, gy1, gz1] = boundsOf([...cells, ...plan])
  const G3 = 0.3
  const gn = [Math.ceil((gx1 - gx0) / G3) + 1, Math.ceil((gy1 - gy0) / G3) + 1, Math.ceil((gz1 - gz0) / G3) + 1]
  const lists = Array.from({ length: gn[0] * gn[1] * gn[2] }, () => [])
  chambers.forEach((members, c) => {
    for (const cl of members) {
      const m = cl.R + 0.7
      for (let k = Math.max(0, Math.floor((cl.c[2] - m - gz0) / G3)); k <= Math.min(gn[2] - 1, Math.floor((cl.c[2] + m - gz0) / G3)); k++)
        for (let j = Math.max(0, Math.floor((cl.c[1] - m - gy0) / G3)); j <= Math.min(gn[1] - 1, Math.floor((cl.c[1] + m - gy0) / G3)); j++)
          for (let i = Math.max(0, Math.floor((cl.c[0] - m - gx0) / G3)); i <= Math.min(gn[0] - 1, Math.floor((cl.c[0] + m - gx0) / G3)); i++) {
            const list = lists[i + gn[0] * (j + gn[1] * k)]
            if (list[list.length - 1] !== c) list.push(c)
          }
    }
  })
  const all = chambers.map((_, c) => c)
  const listAt = (x, y, z) => {
    const i = Math.floor((x - gx0) / G3)
    const j = Math.floor((y - gy0) / G3)
    const k = Math.floor((z - gz0) / G3)
    if (i < 0 || j < 0 || k < 0 || i >= gn[0] || j >= gn[1] || k >= gn[2]) return all
    const list = lists[i + gn[0] * (j + gn[1] * k)]
    return list.length ? list : all
  }
  const nearest2 = (x, y, z, skip = -1) => {
    let d1 = 1e9
    let d2 = 1e9
    let c1 = -1
    let U = 1e9
    for (const c of listAt(x, y, z)) {
      if (c === skip) continue
      const d = chamberAt(chambers[c], x, y, z)
      U = smin(U, d, 0.02)
      if (d < d1) {
        d2 = d1
        d1 = d
        c1 = c
      } else if (d < d2) d2 = d
    }
    return { U: smin(U, within(x, y, z), 0.05), d1, d2, c1 }
  }

  // Held inside: the large chambers keep smaller ones settled on their floor.
  const tS = genome.shell
  const inner = []
  chambers.forEach((members, ci) => {
    const host = members.reduce((a, b) => (meanR(b) > meanR(a) ? b : a))
    if (host.R < 0.36) return
    const want = Math.min(genome.inner.most, Math.round((host.R - 0.28) * 10 * random() + 0.5))
    if (want <= 0) return
    inner.push(...holdInside(host, want, genome.inner.size, random, (c) => nearest2(...c, ci).d1))
  })

  // Openings: on young chambers whose tops are open to the air, up and outward.
  const centroid = scale(cells.reduce((s, cl) => add(s, cl.c), [0, 0, 0]), 1 / n)
  const exposed = cells.filter((cl, i) => cl.old < 0.6 && cl.R > 0.14 && cells.every((o, j) => j === i || ellipsoid(o, cl.c[0], cl.c[1] + cl.r[1], cl.c[2]) > 0.06))
  const openings = []
  const nOpen = Math.min(exposed.length, Math.round(pick(genome.openings)))
  for (let k = 0; k < nOpen; k++) {
    const cl = exposed.splice(Math.floor(random() * exposed.length), 1)[0]
    const out = norm([cl.c[0] - centroid[0], 0, cl.c[2] - centroid[2]])
    openings.push(opening(cl, add([0, 1, 0], scale(out, lerp(0.3, 0.9, random()))), cl.R * lerp(0.32, 0.5, random()), random))
  }
  const holes = openingsField(openings)

  // The field: the outer skin a shell round all the chambers, creased where they meet; a thin wall inside
  // between chambers that press (bulging into the smaller, as in a foam), filleted into the skin; the held
  // chambers; openings with rolled rims.
  const tW = genome.wall
  const tI = tS * 0.8
  const reachAll = cells.map((cl) => cl.R * 1.04)
  const parts = (x, y, z) => {
    const { U, d1, d2, c1 } = nearest2(x, y, z)
    const skin = Math.abs(U) - tS
    const wall = d2 < 1e8 ? Math.max(0.5 * (d2 - d1) - tW, U + tS * 0.5) : 1e9
    let held = 1e9
    for (const cl of inner) {
      if (Math.hypot(x - cl.c[0], y - cl.c[1], z - cl.c[2]) > cl.R + 0.15) continue
      held = Math.min(held, Math.abs(ellipsoid(cl, x, y, z)) - tI)
    }
    return { skin, wall, held, c1 }
  }
  const field = (x, y, z) => {
    let near = 1e9
    for (let i = 0; i < n; i++) near = Math.min(near, Math.hypot(x - cells[i].c[0], y - cells[i].c[1], z - cells[i].c[2]) - reachAll[i])
    if (near > 0.12) {
      const e = within(x, y, z)
      if (e > 0.12) return Math.min(near, e)
    }
    const { skin, wall, held } = parts(x, y, z)
    let m = Math.min(smin(skin, wall, 0.022), held)
    const o = holes(x, y, z)
    if (o < 1e8) m = smax(m, -o, 0.03)
    return Math.max(m, -(y + 0.04))
  }
  // How old the matter is here: the oldest chamber's (of those it belongs to).
  const chamberOld = chambers.map((members) => Math.max(...members.map((cl) => cl.old)))
  return {
    field,
    bounds: boundsOf([...cells, ...plan]),
    partOf: (x, y, z) => {
      const { skin, wall, held, c1 } = parts(x, y, z)
      const a = Math.abs(skin)
      const part = a <= Math.abs(wall) && a <= Math.abs(held) ? 'skin' : Math.abs(held) < Math.abs(wall) ? 'held' : 'wall'
      return { part, old: chamberOld[c1] ?? 0 }
    },
    openings,
    top: Math.max(...[...cells, ...plan].map((cl) => cl.c[1] + cl.r[1])),
    grown: { chambers: chambers.length, cells: n, held: inner.length, openings: openings.length },
  }
}

/* --- 04B: an accreted cellular colony ------------------------------------------- */

function accretedColony(genome, random, pick) {
  const C = genome.colony
  // Where its groups gathered: along a gently turning way out from the oldest.
  const nGroups = Math.round(pick(C.groups))
  let heading = random() * TAU
  const sites = [[0, 0]]
  for (let g = 1; g < nGroups; g++) {
    heading += (random() - 0.5) * 1.6
    const s = pick(C.spacing) * lerp(1, 0.8, g / nGroups)
    const [x, z] = sites[g - 1]
    sites.push([x + Math.cos(heading) * s, z + Math.sin(heading) * s])
  }
  const cells = []
  sites.forEach(([sx, sz], g) => {
    const f = nGroups > 1 ? g / (nGroups - 1) : 0
    const want = Math.max(2, Math.round(lerp(C.cells[1], C.cells[0], f) + (random() - 0.5) * 2))
    // One dominant chamber, the others pressed round it, much smaller.
    const rMax = lerp(C.size[1], C.size[1] * 0.6, f)
    const r0 = rMax * lerp(0.9, 1, random())
    const sq0 = pick(C.squash)
    const first = cells.length
    cells.push(chamber([sx, r0 * sq0 * C.sit, sz], [r0, r0 * sq0, r0 * lerp(0.88, 1, random())], random() * Math.PI, 0, { group: g, age: g * 20 }))
    // Growth from below: each new chamber forms at the ground, under or beside the group, where matter
    // arrives; it lifts the older ones it presses into, and they settle back onto it.
    const foot = r0 * 0.5 + 0.1
    for (let k = 1; k < want; k++) {
      const r = lerp(C.size[0], rMax * 0.7, Math.pow(random(), 1.1))
      const ry = r * pick(C.squash)
      const a = random() * TAU
      const d = foot * Math.sqrt(random())
      const cl = chamber([sx + Math.cos(a) * d, ry * C.sit, sz + Math.sin(a) * d], [r * lerp(0.95, 1.1, random()), ry, r * lerp(0.88, 1, random())], random() * Math.PI, (random() - 0.5) * 0.3, { group: g, age: g * 20 + k })
      cells.push(cl)
      rise(cells.slice(first), cl, C.press, C.sit)
    }
  })
  relax(cells, C.press, C.sit)
  const main = cells.length

  // Pressed: every pair touching is flattened where they meet (a little gap: the two skins make one wall).
  const contacts = cells.map(() => [])
  for (let i = 0; i < main; i++) {
    for (let j = i + 1; j < main; j++) {
      const d = len(sub(cells[j].c, cells[i].c))
      const ri = meanR(cells[i])
      const rj = meanR(cells[j])
      if (d >= (ri + rj) * 0.99) continue
      const nn = scale(sub(cells[j].c, cells[i].c), 1 / d)
      const s = (d * d + ri * ri - rj * rj) / (2 * d)
      contacts[i].push({ n: nn, s: s - 0.006 })
      contacts[j].push({ n: scale(nn, -1), s: d - s - 0.006 })
    }
  }

  // Webs: membrane stretched between the groups (their nearest chambers), and from the tallest chambers down to
  // the ground, drawn in along their free edges and sagging a little, as a stretched film is.
  const webs = []
  // (A strap across its span, turned a little about it, its middle sagging.)
  const web = (a, b, half, { narrow = 0, waist = C.waist } = {}) => {
    const ab = sub(b, a)
    const L = len(ab)
    const n = scale(ab, 1 / L)
    let w = cross([0, 1, 0], n)
    if (len(w) < 1e-3) w = [1, 0, 0]
    const turn = (random() - 0.5) * 0.8
    const m0 = norm(cross(n, norm(w)))
    w = norm(add(scale(norm(w), Math.cos(turn)), scale(m0, Math.sin(turn))))
    let m = norm(cross(n, w))
    if (m[1] < 0) m = scale(m, -1)
    webs.push({ a, n, w, m, L, half, narrow, waist, sag: -lerp(0.06, 0.13, random()) * L, mid: scale(add(a, b), 0.5) })
  }
  for (let g = 0; g + 1 < nGroups; g++) {
    let best = null
    for (const a of cells) {
      if (a.group !== g) continue
      for (const b of cells) {
        if (b.group !== g + 1) continue
        const d = len(sub(b.c, a.c)) - meanR(a) - meanR(b)
        if (!best || d < best.d) best = { a, b, d }
      }
    }
    if (!best || best.d < 0.05) continue
    const { a, b } = best
    const n = norm(sub(b.c, a.c))
    web(add(a.c, scale(n, reach(a, n) * 0.8)), sub(b.c, scale(n, reach(b, n) * 0.8)), Math.min(meanR(a), meanR(b)) * lerp(0.75, 1.0, random()))
  }
  // Within a group too: neighbours not quite touching are held to one another by a web, as often as not.
  for (let i = 0; i < main; i++) {
    for (let j = i + 1; j < main; j++) {
      const A = cells[i]
      const Bc = cells[j]
      if (A.group !== Bc.group) continue
      const gap = len(sub(Bc.c, A.c)) - meanR(A) - meanR(Bc)
      if (gap < 0.03 || gap > C.reachWeb || random() > C.webs || webs.length >= C.mostWebs - 2) continue
      const nn = norm(sub(Bc.c, A.c))
      web(add(A.c, scale(nn, reach(A, nn) * 0.8)), sub(Bc.c, scale(nn, reach(Bc, nn) * 0.8)), Math.min(meanR(A), meanR(Bc)) * lerp(0.6, 0.9, random()))
    }
  }
  const centre = scale(cells.reduce((s, cl) => add(s, cl.c), [0, 0, 0]), 1 / main)
  const tall = [...cells].filter((cl) => cl.c[1] - cl.r[1] > 0.12).sort((a, b) => b.c[1] - a.c[1]).slice(0, Math.round(pick(C.tethers)))
  for (const cl of tall) {
    const out = norm(add([cl.c[0] - centre[0], 0, cl.c[2] - centre[2]], [(random() - 0.5) * 0.6, 0, (random() - 0.5) * 0.6]))
    const a = add(cl.c, scale(out, reach(cl, out) * 0.8))
    const b = [a[0] + out[0] * lerp(0.7, 1.3, random()) * a[1], -0.06, a[2] + out[2] * lerp(0.7, 1.3, random()) * a[1]]
    web(a, b, cl.R * lerp(0.5, 0.7, random()), { narrow: 0.55, waist: 0.3 })
  }

  // Young cups around the base: small chambers on the ground, some open, some held to their elder by a low web.
  const openings = []
  const ground = cells.filter((cl) => cl.c[1] - cl.r[1] < 0.1)
  const sats = Math.round(pick(C.satellites))
  for (let k = 0; k < sats; k++) {
    const host = ground[weighted(random, ground.map((cl) => cl.R))]
    const az = random() * TAU
    const r = lerp(0.07, 0.17, random())
    const dir = [Math.cos(az), 0, Math.sin(az)]
    const c = add([host.c[0], 0, host.c[2]], scale(dir, reach(host, dir) + r + lerp(0.12, 0.5, random())))
    c[1] = r * 0.5
    if (cells.some((o) => len(sub(o.c, c)) < (o.R + r) * 1.05)) continue
    const cl = chamber(c, [r * 1.12, r * lerp(0.7, 0.95, random()), r], random() * Math.PI, 0, { group: nGroups, age: 999, young: true })
    cells.push(cl)
    contacts.push([])
    if (random() < 0.4) {
      const n = norm(sub(cl.c, host.c))
      web(add(host.c, scale(n, reach(host, n) * 0.8)), sub(cl.c, scale(n, r * 0.6)), r * 0.7, { waist: 0.3 })
    }
    if (random() < 0.45) openings.push(opening(cl, [0, 1, 0], r * lerp(0.45, 0.7, random()), random))
  }
  const n = cells.length
  cells.forEach((cl) => (cl.old = cl.young ? 0 : 1 - cl.group / Math.max(1, nGroups)))
  // Bands: the larger chambers held in by one or two soft bands of tension, each pinching a shallow groove
  // round it (the membrane's own straps).
  for (const cl of cells) {
    cl.bands = []
    if (cl.young || cl.R < 0.24) continue
    const nb = random() < 0.45 ? 2 : 1
    for (let k = 0; k < nb; k++) {
      const th = random() * Math.PI
      const ph = random() * TAU
      cl.bands.push({ b: [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], o: (random() - 0.5) * 0.5 * cl.R, depth: cl.R * lerp(0.04, 0.08, random()), w: cl.R * lerp(0.05, 0.09, random()) })
    }
  }

  // Openings on the older chambers too: smaller ones, high, facing up and out.
  const exposed = cells.filter((cl, i) => !cl.young && i > 0 && cl.R < 0.5 && cells.every((o, j) => j === i || ellipsoid(o, cl.c[0], cl.c[1] + cl.r[1], cl.c[2]) > 0.06))
  const nOpen = Math.min(exposed.length, Math.round(pick(genome.openings)) - Math.min(openings.length, 1))
  for (let k = 0; k < nOpen; k++) {
    const cl = exposed.splice(Math.floor(random() * exposed.length), 1)[0]
    const out = norm([cl.c[0] - centre[0], 0, cl.c[2] - centre[2]])
    openings.push(opening(cl, add([0, 1, 0], scale(out, lerp(0.4, 1.1, random()))), cl.R * lerp(0.3, 0.48, random()), random))
  }
  const holes = openingsField(openings)

  // Held inside: smaller chambers settled on the floor of the largest.
  const tS = genome.shell
  const inner = []
  const largest = cells.filter((cl) => !cl.young && cl.R >= 0.36).sort((a, b) => b.R - a.R).slice(0, genome.inner.most)
  for (const cl of largest) inner.push(...holdInside(cl, 1 + Math.round(random() * 1.4), genome.inner.size, random, () => 1e9))

  const webAt = (wb, x, y, z) => {
    const p = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const along = dot(p, wb.n)
    const s = clamp(along / wb.L, 0, 1)
    const bend = Math.sin(Math.PI * s)
    const v = dot(p, wb.w)
    const h = dot(p, wb.m) - wb.sag * bend
    const half = wb.half * (1 - wb.narrow * s) * (1 - wb.waist * bend)
    return Math.max(Math.abs(h) - 0.004, Math.abs(v) - half, -along, along - wb.L)
  }
  for (const wb of webs) wb.bound = wb.half + Math.abs(wb.sag) + 0.02
  // How far from a web's span (a quick bound: no nearer than this to the web).
  const offWeb = (wb, x, y, z) => {
    const p = [x - wb.a[0], y - wb.a[1], z - wb.a[2]]
    const q = sub(p, scale(wb.n, clamp(dot(p, wb.n), 0, wb.L)))
    return len(q) - wb.bound
  }
  const reachAll = cells.map((cl) => cl.R * 1.04)
  const skinU = (x, y, z) => {
    let U = 1e9
    let c1 = -1
    for (let i = 0; i < n; i++) {
      const cl = cells[i]
      if (Math.hypot(x - cl.c[0], y - cl.c[1], z - cl.c[2]) - reachAll[i] > 0.3) continue
      let d = ellipsoid(cl, x, y, z)
      for (const bd of cl.bands) {
        const q = ((x - cl.c[0]) * bd.b[0] + (y - cl.c[1]) * bd.b[1] + (z - cl.c[2]) * bd.b[2] - bd.o) / bd.w
        if (q * q < 9) d += bd.depth * Math.exp(-q * q)
      }
      for (const ct of contacts[i]) d = smax(d, (x - cl.c[0]) * ct.n[0] + (y - cl.c[1]) * ct.n[1] + (z - cl.c[2]) * ct.n[2] - ct.s, 0.05)
      if (d < U) {
        U = d
        c1 = i
      }
    }
    let onWeb = false
    for (const wb of webs) {
      if (offWeb(wb, x, y, z) > 0.2) continue
      const d = webAt(wb, x, y, z)
      if (d < U) onWeb = true
      U = smin(U, d, 0.06)
    }
    return { U, c1, onWeb }
  }
  const tI = tS * 0.8
  const parts = (x, y, z) => {
    const { U, c1, onWeb } = skinU(x, y, z)
    let held = 1e9
    for (const cl of inner) held = Math.min(held, Math.abs(ellipsoid(cl, x, y, z)) - tI)
    return { skin: Math.abs(U) - tS, held, c1, onWeb }
  }
  const field = (x, y, z) => {
    let near = 1e9
    for (let i = 0; i < n; i++) near = Math.min(near, Math.hypot(x - cells[i].c[0], y - cells[i].c[1], z - cells[i].c[2]) - reachAll[i])
    for (const wb of webs) near = Math.min(near, offWeb(wb, x, y, z))
    if (near > 0.12) return near
    const { skin, held } = parts(x, y, z)
    let m = Math.min(skin, held)
    const o = holes(x, y, z)
    if (o < 1e8) m = smax(m, -o, 0.03)
    return Math.max(m, -(y + 0.05))
  }
  return {
    field,
    bounds: boundsOf([...cells, ...webs.map((wb) => ({ c: add(wb.a, scale(wb.n, wb.L)), R: wb.half + 0.1 }))]),
    partOf: (x, y, z) => {
      const { skin, held, c1, onWeb } = parts(x, y, z)
      const part = Math.abs(held) < Math.abs(skin) ? 'held' : onWeb ? 'web' : 'skin'
      return { part, old: cells[c1]?.old ?? 0 }
    },
    openings,
    top: Math.max(...cells.map((cl) => cl.c[1] + cl.r[1])),
    grown: { chambers: n, groups: nGroups, webs: webs.length, held: inner.length, openings: openings.length },
  }
}

export function boundsOf(cells) {
  let x0 = 1e9
  let x1 = -1e9
  let z0 = 1e9
  let z1 = -1e9
  let y1 = 0
  for (const cl of cells) {
    const m = cl.R + 0.12
    x0 = Math.min(x0, cl.c[0] - m)
    x1 = Math.max(x1, cl.c[0] + m)
    z0 = Math.min(z0, cl.c[2] - m)
    z1 = Math.max(z1, cl.c[2] + m)
    y1 = Math.max(y1, cl.c[1] + m)
  }
  return [x0, -0.08, z0, x1, y1, z1]
}

/* --- the film ---------------------------------------------------------------------- */

/**
 * The shell as a film, in the membranes' attributes. Its parts drawn
 * apart: the outer skin faint (it shows two faces, and every chamber two
 * walls), denser low down; the walls inside fainter still; the held
 * chambers denser and paler, as matter kept. Rims of openings lit a
 * little as free edges are.
 */
// (Study 28H, `faceOf` and `innerAlpha`: the shell's inner face, the side toward its hollow, drawn fainter; `rimEdge`,
// how far an opening's rim is lit as a free edge. Study 28I, `outerAlpha`: the outer face denser (a body, not an
// empty shell); `rimOf`, where a signal shows most (aRim). Study 28J, `pathOf`: where the point lies on the tissue's
// paths (aPath, aPathB; morphologyMembrane's tissuePaths). Without them, as before.)
export function cellFilm(mesh, partOf, openings, top, origin, shift = [0, 0], { faceOf = null, innerAlpha = 1, rimEdge = 0.55, outerAlpha = 1, rimOf = null, pathOf = null } = {}) {
  const { position, normal, index } = mesh
  const n = position.length / 3
  const uv = new Float32Array(n * 2)
  const look = new Float32Array(n * 4)
  const edge = new Float32Array(n)
  const sway = new Float32Array(n)
  const anchor = new Float32Array(n * 3)
  const birth = new Float32Array(n * 2)
  const core = new Float32Array(n)
  const rimW = rimOf ? new Float32Array(n) : null
  const path = pathOf ? new Float32Array(n * 4) : null
  const pathB = pathOf ? new Float32Array(n * 2) : null
  for (let k = 0; k < n; k++) {
    const x = position[k * 3]
    const y = position[k * 3 + 1]
    const z = position[k * 3 + 2]
    const { part, old } = partOf(x, y, z)
    let rim = 1
    for (const op of openings) rim = Math.min(rim, len(sub([x, y, z], op.c)) - Math.max(op.a, op.b))
    const h = clamp(y / Math.max(top, 0.4), 0, 1)
    look[k * 4] = part === 'held' ? 0.9 : part === 'wall' ? 0.35 : part === 'web' ? 0.45 : 0.5 + 0.18 * Math.sin(x * 1.9 + z * 1.3)
    look[k * 4 + 2] = part === 'held' ? 0.2 : part === 'wall' ? 0.08 : part === 'web' ? 0.12 : 0.1 + 0.07 * (1 - h) ** 2
    // Where matter has gathered or thickened (the held chambers, the walls of the old chambers, a trace in the
    // oldest skin): the material's core, for a material that marks it (formMaterial `core`).
    core[k] = part === 'held' ? 0.9 : part === 'wall' ? 0.45 * old * old : part === 'web' ? 0 : 0.22 * old * old * (1 - 0.5 * h)
    look[k * 4 + 3] = 0
    edge[k] = rimEdge + (1 - rimEdge) * smoothstep(-0.02, 0.12, rim)
    if (faceOf && faceOf(x, y, z)) look[k * 4 + 2] *= innerAlpha
    else look[k * 4 + 2] *= outerAlpha
    if (rimW) rimW[k] = rimOf(x, y, z, rim)
    if (path) {
      const q = pathOf(x, y, z)
      path.set(q.slice(0, 4), k * 4)
      pathB[k * 2] = q[4]
      pathB[k * 2 + 1] = q[5]
    }
    sway[k] = 0.06 * h
    uv[k * 2] = x + z * 0.3
    uv[k * 2 + 1] = y * 1.6
    position[k * 3] = x - shift[0] + origin[0]
    position[k * 3 + 2] = z - shift[1] + origin[2]
    anchor[k * 3] = origin[0]
    anchor[k * 3 + 2] = origin[2]
    birth[k * 2 + 1] = 0.001
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('aAnchor', new THREE.BufferAttribute(anchor, 3))
  geo.setAttribute('aBirth', new THREE.BufferAttribute(birth, 2))
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1))
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1))
  geo.setAttribute('aCore', new THREE.BufferAttribute(core, 1))
  if (rimW) geo.setAttribute('aRim', new THREE.BufferAttribute(rimW, 1))
  if (path) {
    geo.setAttribute('aPath', new THREE.BufferAttribute(path, 4))
    geo.setAttribute('aPathB', new THREE.BufferAttribute(pathB, 2))
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/* --- the colony -------------------------------------------------------------------- */

/** Grow one of Study 28F's: 04A or 04B here; 04 as 28B grows it. `cell`: the mesh's grid spacing. */
export function growMorphologyCellular(genome, seed, origin = [0, 0, 0], { cell = 0.026 } = {}) {
  if (genome.key === 'porous') return growMorphologyExpressive(genome, seed, origin)
  const salt = genome.number.charCodeAt(2) * 7919 + 0x28f
  const random = mulberry32(((seed * 2654435761) ^ salt) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  const body = genome.key === 'fused' ? fusedBody(genome, random, pick) : accretedColony(genome, random, pick)
  const mesh = surfaceNets(body.field, body.bounds, cell, { project: 2 })
  // Centred on where it reaches (it grows from its oldest chamber, often to one side).
  const [x0, , z0, x1, , z1] = body.bounds
  return {
    frills: null,
    membrane: cellFilm(mesh, body.partOf, body.openings, body.top, origin, [(x0 + x1) / 2, (z0 + z1) / 2]),
    structure: null,
    sheath: null,
    grown: body.grown,
  }
}
