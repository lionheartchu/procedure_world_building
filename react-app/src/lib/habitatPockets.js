/**
 * Study 33 (M5, docs/33-pockets.md): the Habitat composed in pockets.
 *
 * D's world places its colonies by rule (scatter.js), where the record gathered matter, and they came to lie
 * about evenly over the whole slab: groups 20–27 m apart, which the haze evens out further. Here some are
 * moved, each as a whole (its membranes, strands, plates, beads and heap: everything placed for it), to
 * authored places, so that several stand together in a few pockets, with quiet ground and shallows between
 * and the far ring left open.
 *
 * Each moved colony is set down at its new place with every point keeping its height over the ground, and
 * nudged, if it must be, onto land, clear of the streams and of the colonies already standing (`RULE`). Nothing
 * about a colony but its place changes. The lifecycles, the commons and the forms (whorls, 02, 04) are then
 * chosen from the moved scatter by their own rules. The ground's own record (where the history laid matter)
 * stays where it was: the old places keep a faint trace, and the new ones carry their colony's skin.
 */

export const RULE = {
  /** Least share of a colony's ground (its centre and a ring at 0.85 of its radius) that must be land. */
  land: 0.85,
  /** Clearance from a stream's edge (units), beyond its own width × 1.5 (as the lifecycles claim it). */
  stream: 0.5,
  /** Two colonies' centres at least this share of their radii's sum apart (D's own closest pair is 0.87). */
  apart: 0.85,
  /** The nudge: rings this far apart, out to this far (units), 16 places on each. */
  nudge: [0.25, 3],
  /** Kept this far inside the slab's edge, past its radius. */
  edge: 1,
}

const shiftArray = (p, dx, dz, lift) => [p[0] + dx, p[1] + lift(p[0], p[2]), p[2] + dz]
const shiftPoint = (q, dx, dz, lift) => ({ ...q, x: q.x + dx, y: q.y + lift(q.x, q.z), z: q.z + dz })

/**
 * Move colonies to `places` ([[index, x, z], ...], placed in that order). A colony still to be moved does not
 * stand in the way of one being placed; one already placed, or not moving, does. Returns the moved scatter and
 * what happened to each ({ index, from, asked, to, nudged } or, when no place nearby would do, `kept`).
 */
export function gatherPockets(world, scatter, { places, streams = [] }) {
  const ground = (x, z) => world.groundY(...world.toUV(x, z))
  const half = world.size / 2
  const moving = new Set(places.map(([index]) => index))
  const stand = new Map(scatter.colonies.filter((c) => !moving.has(c.index)).map((c) => [c.index, { x: c.x, z: c.z, r: c.radius }]))
  const landAt = (x, z, r) => {
    let n = ground(x, z) > world.waterY + 0.01 ? 1 : 0
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * Math.PI
      n += ground(x + Math.cos(a) * r * 0.85, z + Math.sin(a) * r * 0.85) > world.waterY + 0.01 ? 1 : 0
    }
    return n / 13
  }
  const clearOfStreams = (x, z, r) => {
    for (const sl of streams) {
      for (let k = 0; k < sl.points.length; k++) {
        const p = sl.points[k]
        if (Math.hypot(p.x - x, p.z - z) < r + (sl.width?.[k] ?? 0) * 1.5 + RULE.stream) return false
      }
    }
    return true
  }
  const fits = (index, x, z, r) =>
    Math.abs(x) <= half - r - RULE.edge &&
    Math.abs(z) <= half - r - RULE.edge &&
    landAt(x, z, r) >= RULE.land &&
    clearOfStreams(x, z, r) &&
    [...stand].every(([j, o]) => j === index || Math.hypot(o.x - x, o.z - z) >= RULE.apart * (o.r + r))

  const report = []
  const moves = new Map()
  for (const [index, ax, az] of places) {
    const asked = [ax, az]
    const c = scatter.colonies.find((o) => o.index === index)
    if (!c) continue
    let to = null
    for (let d = 0; d <= RULE.nudge[1] + 1e-9 && !to; d += RULE.nudge[0]) {
      const ring = d === 0 ? [0] : Array.from({ length: 16 }, (_, k) => (k / 16) * 2 * Math.PI)
      for (const a of ring) {
        const x = asked[0] + Math.cos(a) * d
        const z = asked[1] + Math.sin(a) * d
        if (fits(index, x, z, c.radius)) {
          to = [x, z]
          break
        }
      }
    }
    if (!to) {
      // (It stays where it was, and stands in the way of the rest there.)
      stand.set(index, { x: c.x, z: c.z, r: c.radius })
      report.push({ index, from: [+c.x.toFixed(2), +c.z.toFixed(2)], asked, kept: true })
      continue
    }
    stand.set(index, { x: to[0], z: to[1], r: c.radius })
    moves.set(index, [to[0] - c.x, to[1] - c.z])
    report.push({ index, from: [+c.x.toFixed(2), +c.z.toFixed(2)], asked, to: [+to[0].toFixed(2), +to[1].toFixed(2)], nudged: +Math.hypot(to[0] - asked[0], to[1] - asked[1]).toFixed(2) })
  }

  // Everything placed for a moved colony goes with it, each point keeping its height over the ground.
  const by = (colony) => moves.get(colony)
  const liftFor = (dx, dz) => (x, z) => ground(x + dx, z + dz) - ground(x, z)
  const layers = {}
  for (const [name, layer] of Object.entries(scatter.layers)) {
    const instances = layer.instances.map((s) => {
      const m = by(s.colony)
      if (!m) return s
      const [dx, dz] = m
      const lift = liftFor(dx, dz)
      const out = { ...s }
      if (s.p) out.p = shiftArray(s.p, dx, dz, lift)
      if (s.a) out.a = shiftArray(s.a, dx, dz, lift)
      if (s.b) out.b = shiftArray(s.b, dx, dz, lift)
      if (s.center) out.center = shiftArray(s.center, dx, dz, lift)
      if (s.plates) out.plates = s.plates.map((q) => shiftPoint(q, dx, dz, lift))
      if (s.beads) out.beads = s.beads.map((q) => shiftPoint(q, dx, dz, lift))
      return out
    })
    layers[name] = { ...layer, instances }
  }
  const colonies = scatter.colonies.map((c) => {
    const m = by(c.index)
    if (!m) return c
    const [dx, dz] = m
    return { ...c, x: c.x + dx, z: c.z + dz, y: c.y + ground(c.x + dx, c.z + dz) - ground(c.x, c.z) }
  })
  return { scatter: { ...scatter, colonies, layers }, report }
}
