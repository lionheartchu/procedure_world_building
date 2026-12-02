/**
 * Study 42 · Mutual support (docs/42-mutual-support.md). Opt-in: the Lifecycle's `support`, one `Support` shared by
 * the world's lifecycles, with `dormancy` and `exchange`.
 *
 * Study 41's exchange is passive: films go where the air takes them, whoever needs them. Here a need reaches those
 * who can give, and what they give goes to it. Three things, kept apart:
 *
 *   - information  a resident running low (standing or dormant, below `call` of its need) breathes a need into the
 *                  air: a puff of cue as a release's is (lib/morph.js, kind 'need'), carrying no matter, as strong
 *                  as its need. It calls at once, then less often and more faintly, and falls silent; after a long
 *                  silence it may call again. The air carries it downwind, as it carries everything.
 *   - transport    a resident with plenty (standing, at least `gives` of its need) that gathers enough of a need
 *                  gives what it holds above its reserve into the ground at its foot. The colonies are joined by a
 *                  tissue in the ground: strands between colonies within `reach` on the same land (grown before
 *                  arrival: a precomputed history), and a root from each resident to its colony's hub. What it
 *                  gives moves through them at `speed` to the resident whose need it gathered, so it can go back
 *                  upwind, where the air could not take it.
 *   - uptake       it comes out into the ground at that resident's foot, as residue, and the resident takes it up
 *                  as it takes up any residue (lib/lifecycle.js `takeUp`), and may wake.
 *
 * Nothing is made or lost: what a giver gives leaves its body into the tissue (its lifecycle's `given`), and is in
 * the receiving colony's residue when it arrives (`received`). The tissue only carries. Who needs is said by the
 * need's cue; what is given is decided by the giver; neither carries the other.
 *
 * Stepped on the world clock (`reach`, by whichever lifecycle reaches a world step first), as the commons is. A
 * parcel arriving is handed to its colony's lifecycle at once, which may be a step or two ahead or behind, as Study
 * 41's shared residue is: a live run can differ from a headless one in the last decimals.
 */

import { mulberry32 } from './noise'

export const SUPPORT = {
  /**
   * A need: a resident standing or dormant below `call` of its need calls (about to go dormant, or dormant: M5X's
   * standing residents hold 0.40–0.60 almost all the time, and all of them calling made a chain of small gifts
   * passed down from one to the next); its calling ends above `quiet`, when it has woken.
   */
  call: 0.42,
  quiet: 0.56,
  /**
   * Its calls: the first at once, then each `grow` times longer after the last (s), at most `most`; after `again`
   * s of silence, still in need, it may call again.
   */
  calls: { first: 10, grow: 1.5, most: 7, again: 300 },
  /** A first call's cue at full need (cue units, as a release's matter · MORPH.strength); each later one `fade` as strong. */
  strength: 0.02,
  fade: 0.8,
  /**
   * A need's puff lasts longer than a release's (MORPH: fades over 70 s, gone at 220 s): it is breathed to be
   * gathered, and the air here is slow (a puff moves at about 0.06 m/s, so 5 m takes it well over a minute).
   */
  puff: { fade: 140, life: 320 },
  /**
   * A giver: standing, with at least `gives` of its need, having gathered `threshold` of need (cue · s, forgotten
   * over `forget` s). (The standing residents of M5X hold 0.40–0.60 of their need almost all the time: a giver
   * is one of the fuller among them, not a full one.)
   */
  gives: 0.52,
  threshold: 0.0015,
  forget: 30,
  /** It gives what it holds above `reserve` of its need (above `call`: giving never makes it call), at most `most` and at least `least`; then rests `rest` s. */
  reserve: 0.48,
  most: 0.05,
  least: 0.004,
  rest: 60,
  /**
   * And any standing resident still hearing a need sends what it spends to stay as it is (DORMANCY.upkeep, which
   * would otherwise go into the ground around it) to that need, `trickle` at a time: it gives nothing it would not
   * have spent, so its reserve is never touched. (At 0.0015 two givers kept a strand so full of small parcels that
   * it read as one warm line: gathered to `trickle`, one goes every half minute or so.)
   */
  trickle: 0.005,
  /**
   * The tissue: strands between colonies whose hubs are within `reach` (m) over land, each colony's `strands`
   * nearest, and enough to join every colony that can be joined. What moves through it moves at `speed` (m/s).
   */
  reach: 9,
  strands: 3,
  speed: 0.16,
  /** Where it comes out: over `spread` (m) at the resident's foot. */
  spread: 0.22,
  /** A strand's use: the matter it has carried, thinning over `thin` s; `use` is about where it has thickened most. */
  use: 0.04,
  thin: 900,
  /** Its points' spacing (m); how far a strand may bow round water (shares of its length, tried in turn); how it wanders. */
  spacing: 0.2,
  bow: [0.18, -0.18, 0.32, -0.32],
  wander: 0.05,
  /** Lift of its points above the ground (m): drawn on it. */
  lift: 0.012,
  /**
   * B03a (docs/49 §5, 2026-11-28; off unless a space asks, so b02f and earlier are as they were):
   *   - `direct`     within a colony the tissue joins its living residents' feet to one another and to its hub (the
   *                  Gabriel graph: a pair is joined unless another lies between them, inside the circle on the pair,
   *                  so the joins are short, never cross, the colony is one piece, and a way round another never
   *                  turns back by more than a right angle). What is given within a colony goes the
   *                  short way; between colonies it goes through the hubs and strands as before, the hub only a
   *                  junction. (Without it, every gift went foot → hub → foot: 3.2× the direct way, turning back.)
   *   - `keepFor`    s for which what comes out at a resident's foot is its own to take up; then the ground's
   *                  (lib/lifecycle.js `receiveSupport`, `takeUp`). (Not `reserve`: that is what a giver keeps.)
   *   - `reachable`  a resident perceives every need, but gives (or sends what it spends) only to a need its tissue
   *                  reaches (lib/lifecycle.js `hearNeed`, `spendToNeed`).
   */
  direct: false,
  keepFor: 0,
  reachable: false,
}

const STEP = 0.1

export class Support {
  constructor({ seed = 42, rules = SUPPORT } = {}) {
    this.S = rules
    this.lives = []
    this.parcels = []
    /** Every parcel that has come out, for the report and the display (a record). */
    this.arrivals = []
    this.n = null
    this.nextId = 0
    this.built = false
    this.random = mulberry32(seed)
    this.roots = new Map()
    // B03a (`direct`): the colonies' own joins (kept, with their records, whether used now or not) and each colony's
    // current graph; `netVersion` changes whenever a graph does.
    this.links = new Map()
    this.graphs = new Map()
    this.netVersion = 0
  }

  join(life) {
    this.lives.push(life)
    this.built = false
  }

  lifeOf(index) {
    return this.lives.find((l) => l.colony?.index === index)
  }

  /** The tissue between the colonies, once every lifecycle has joined: hubs, strands, and the hub graph. */
  build() {
    if (this.built) return
    this.built = true
    const S = this.S
    const lives = this.lives.filter((l) => l.colony)
    const first = lives[0]
    this.world = first.world
    this.groundAt = (x, z) => first.groundAt(x, z)
    this.wetPoints = []
    for (const sl of first.streams ?? []) for (let k = 0; k < sl.points.length; k += 2) this.wetPoints.push(sl.points[k].x, sl.points[k].z, sl.width[k] * 0.7)
    this.hubs = lives.map((l) => ({ colony: l.colony.index, x: l.colony.x, z: l.colony.z, links: [] }))
    const hubs = this.hubs
    // Candidates, nearest first: enough to join every colony that can be joined (a spanning tree), then each
    // colony's nearest few.
    const pairs = []
    for (let i = 0; i < hubs.length; i++)
      for (let j = i + 1; j < hubs.length; j++) {
        const d = Math.hypot(hubs[i].x - hubs[j].x, hubs[i].z - hubs[j].z)
        if (d < S.reach) pairs.push([d, i, j])
      }
    pairs.sort((a, b) => a[0] - b[0])
    const parent = hubs.map((_, i) => i)
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])))
    this.strands = []
    const paths = new Map()
    const pathOf = (i, j) => {
      const key = i + ':' + j
      if (!paths.has(key)) paths.set(key, this.lay(hubs[i], hubs[j], i * 31 + j))
      return paths.get(key)
    }
    const add = (i, j, pts) => {
      const strand = { id: this.strands.length, a: i, b: j, ...pts, use: 0, carried: 0, lastAt: -1e9 }
      this.strands.push(strand)
      hubs[i].links.push({ strand, to: j })
      hubs[j].links.push({ strand, to: i })
    }
    for (const [, i, j] of pairs) {
      if (find(i) === find(j)) continue
      const pts = pathOf(i, j)
      if (!pts) continue
      parent[find(i)] = find(j)
      add(i, j, pts)
    }
    for (const [, i, j] of pairs) {
      if (hubs[i].links.some((l) => l.to === j)) continue
      if (hubs[i].links.length >= S.strands || hubs[j].links.length >= S.strands) continue
      const pts = pathOf(i, j)
      if (pts) add(i, j, pts)
    }
    // (Which hubs the strands join, as one piece each: what the tissue can reach.)
    this.comp = hubs.map((_, i) => find(i))
  }

  /**
   * B03a (`reachable`): whether the tissue reaches resident `to` ({ colony, resident }) from `life`'s colony, and it
   * has not ended. A colony is one piece (its roots, or its own graph); between colonies, the strands must join them.
   */
  reachable(life, to) {
    this.build()
    const target = this.lifeOf(to.colony)
    if (!target?.residents.some((o) => o.id === to.resident && o.stage !== 'ended')) return false
    if (to.colony === life.colony.index) return true
    const a = this.hubs.findIndex((h) => h.colony === life.colony.index)
    const b = this.hubs.findIndex((h) => h.colony === to.colony)
    return a >= 0 && b >= 0 && this.comp[a] === this.comp[b]
  }

  /**
   * B03a (`direct`): a colony's own tissue: its living residents' feet and its hub, each joined to its near
   * neighbours (the Gabriel graph: not where another lies between them). Rebuilt as residents come and end; a join
   * kept keeps its record, and one no longer joined stays, latent (`live` false), with its record. (The
   * relative-neighbourhood graph, sparser, dropped every triangle's longest side: two of three neighbours went round
   * the third, turning back.)
   */
  graphOf(life) {
    this.build()
    const c = life.colony.index
    const alive = life.residents.filter((r) => r.stage !== 'ended')
    const sig = alive.map((r) => r.id).join(',')
    let G = this.graphs.get(c)
    if (G && G.sig === sig) return G
    const hub = this.hubs.find((h) => h.colony === c)
    const nodes = [{ id: 'h', x: hub.x, z: hub.z }, ...alive.map((r) => ({ id: r.id, x: r.desc.p[0], z: r.desc.p[2] }))]
    const adj = new Map(nodes.map((n) => [n.id, []]))
    const keep = new Set()
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const p = nodes[i]
        const q = nodes[j]
        const mx = (p.x + q.x) / 2
        const mz = (p.z + q.z) / 2
        const r2 = ((p.x - q.x) ** 2 + (p.z - q.z) ** 2) / 4
        let blocked = false
        for (let k = 0; k < nodes.length && !blocked; k++) {
          if (k === i || k === j) continue
          const o = nodes[k]
          if ((o.x - mx) ** 2 + (o.z - mz) ** 2 < r2 * 0.999) blocked = true
        }
        if (blocked) continue
        const link = this.linkOf(c, p, q)
        link.live = true
        keep.add(link.key)
        adj.get(p.id).push({ link, to: q.id })
        adj.get(q.id).push({ link, to: p.id })
      }
    }
    for (const link of this.links.values()) if (link.colony === c && !keep.has(link.key)) link.live = false
    G = { sig, nodes, adj }
    this.graphs.set(c, G)
    this.netVersion++
    return G
  }

  /** B03a: the join between two of a colony's nodes (its hub 'h', or a resident's id), laid once and kept. */
  linkOf(c, p, q) {
    const [a, b] = String(p.id) < String(q.id) ? [p, q] : [q, p]
    const key = c + ':' + a.id + '-' + b.id
    let link = this.links.get(key)
    if (!link) {
      const seed = 5000 + c * 977 + (a.id === 'h' ? 0 : a.id) * 31 + (b.id === 'h' ? 0 : b.id)
      // (Round water when it can be, and under a stream's bed when it cannot, as a root is: a colony is one piece.)
      const pts =
        this.lay(a, b, seed, { bows: [0.2, -0.2, 0.4, -0.4, 0.7, -0.7], dryEnds: false }) ??
        this.lay(a, b, seed, { bows: [0.2, -0.2], dryEnds: false, streams: false }) ??
        this.lay(a, b, seed, { bows: [], dryEnds: false, streams: false, water: false })
      link = { key, colony: c, a: a.id, b: b.id, ...(pts ?? { pts: new Float32Array([a.x, this.groundAt(a.x, a.z) + this.S.lift, a.z]), along: new Float32Array([0]), len: 0 }), use: 0, carried: 0, count: 0, lastAt: -1e9, firstAt: null, live: true }
      this.links.set(key, link)
    }
    return link
  }

  /** B03a: the joins from node `from` to node `to` within `life`'s colony, shortest (null if not joined). */
  pathIn(life, from, to) {
    if (from === to) return []
    const G = this.graphOf(life)
    const dist = new Map([[from, 0]])
    const prev = new Map()
    const done = new Set()
    for (;;) {
      let u = null
      let du = Infinity
      for (const [n, d] of dist) if (!done.has(n) && d < du) [u, du] = [n, d]
      if (u === null || u === to) break
      done.add(u)
      for (const { link, to: v } of G.adj.get(u) ?? []) {
        const d = du + Math.max(link.len, 1e-3)
        if (d < (dist.get(v) ?? Infinity)) {
          dist.set(v, d)
          prev.set(v, { from: u, link })
        }
      }
    }
    if (!prev.has(to)) return null
    const out = []
    for (let k = to; k !== from; k = prev.get(k).from) out.unshift({ part: prev.get(k).link, forward: prev.get(k).link.a === prev.get(k).from })
    return out
  }

  /** Under open water (the tissue is in the ground: a stream's bed it may pass under, if `streams` is false; any bed, if `water` is false). */
  wet(x, z, streams = true, water = true) {
    const w = this.world
    if (water && this.groundAt(x, z) < w.waterY + 0.02) return true
    if (!streams) return false
    const P = this.wetPoints
    for (let k = 0; k < P.length; k += 3) if ((P[k] - x) ** 2 + (P[k + 1] - z) ** 2 < P[k + 2] ** 2) return true
    return false
  }

  /** A path on the ground from a to b, bowing round water if it must (null if it cannot): points and lengths. */
  lay(a, b, seed, { bows = this.S.bow, dryEnds = true, streams = true, water = true } = {}) {
    const S = this.S
    const L = Math.hypot(b.x - a.x, b.z - a.z)
    if (L < 1e-3) return null
    const nx = -(b.z - a.z) / L
    const nz = (b.x - a.x) / L
    const rnd = mulberry32(seed * 7 + 3)
    const ph = [rnd() * 6.283, rnd() * 6.283]
    for (const bow of [0, ...bows]) {
      const mx = (a.x + b.x) / 2 + nx * bow * L
      const mz = (a.z + b.z) / 2 + nz * bow * L
      const count = Math.max(4, Math.ceil((L * (1 + Math.abs(bow))) / S.spacing))
      const pts = []
      let dry = true
      for (let k = 0; k <= count; k++) {
        const t = k / count
        // A quadratic from a through the bowed middle to b, wandering a little to either side as tissue does.
        const u = 1 - t
        let x = u * u * a.x + 2 * u * t * mx + t * t * b.x
        let z = u * u * a.z + 2 * u * t * mz + t * t * b.z
        const sway = S.wander * Math.min(L, 6) * Math.sin(Math.PI * t) * (0.6 * Math.sin(5.1 * t + ph[0]) + 0.4 * Math.sin(11.3 * t + ph[1]))
        x += nx * sway
        z += nz * sway
        const end = t * L < 0.4 || u * L < 0.4
        if ((dryEnds || !end) && this.wet(x, z, streams, water)) {
          dry = false
          break
        }
        pts.push(x, this.groundAt(x, z) + S.lift, z)
      }
      if (!dry) continue
      const along = [0]
      for (let k = 3; k < pts.length; k += 3) along.push(along[along.length - 1] + Math.hypot(pts[k] - pts[k - 3], pts[k + 2] - pts[k - 1]))
      return { pts: new Float32Array(pts), along: new Float32Array(along), len: along[along.length - 1] }
    }
    return null
  }

  /** A resident's root: from its foot to its colony's hub (made the first time it is needed, and kept). */
  rootOf(life, r) {
    const key = life.colony.index + ':' + r.id
    let root = this.roots.get(key)
    if (!root) {
      const hub = this.hubs.find((h) => h.colony === life.colony.index)
      const foot = { x: r.desc.p[0], z: r.desc.p[2] }
      // (Within its colony, round water when it can be, and under its bed when it cannot: a resident's root always
      // reaches its hub. With none, what was sent to it came out at its colony's hub, out of its reach.)
      const seed = life.colony.index * 977 + r.id
      const pts =
        this.lay(foot, hub, seed, { bows: [0.25, -0.25, 0.5, -0.5, 0.8, -0.8], dryEnds: false }) ??
        this.lay(foot, hub, seed, { bows: [0.25, -0.25], dryEnds: false, streams: false }) ??
        this.lay(foot, hub, seed, { bows: [], dryEnds: false, streams: false, water: false })
      root = { key, colony: life.colony.index, resident: r.id, ...(pts ?? { pts: new Float32Array([foot.x, this.groundAt(foot.x, foot.z) + this.S.lift, foot.z]), along: new Float32Array([0]), len: 0 }), use: 0, carried: 0, lastAt: -1e9 }
      this.roots.set(key, root)
    }
    return root
  }

  /** The strands from hub a to hub b, shortest over the tissue (null if they are not joined). */
  route(a, b) {
    if (a === b) return []
    const hubs = this.hubs
    const dist = hubs.map(() => Infinity)
    const prev = hubs.map(() => null)
    const done = hubs.map(() => false)
    dist[a] = 0
    for (;;) {
      let i = -1
      for (let k = 0; k < hubs.length; k++) if (!done[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k
      if (i < 0 || i === b) break
      done[i] = true
      for (const { strand, to } of hubs[i].links) {
        const d = dist[i] + strand.len
        if (d < dist[to]) {
          dist[to] = d
          prev[to] = { from: i, strand }
        }
      }
    }
    if (dist[b] === Infinity) return null
    const out = []
    for (let k = b; k !== a; k = prev[k].from) out.unshift({ part: prev[k].strand, forward: prev[k].strand.a === prev[k].from })
    return out
  }

  /**
   * A giver gives `amount` to the resident `to` ({ colony, resident }) whose need it gathered: a parcel into its
   * root, through the strands, and up the other's root. Null (and nothing leaves the giver) if the needy resident
   * has ended or the tissue does not join them.
   */
  send(life, r, to, amount, n, kind = 'surplus') {
    this.build()
    const target = this.lifeOf(to.colony)
    const needy = target?.residents.find((o) => o.id === to.resident && o.stage !== 'ended')
    if (!needy) return null
    const a = this.hubs.findIndex((h) => h.colony === life.colony.index)
    const b = this.hubs.findIndex((h) => h.colony === to.colony)
    const strands = this.route(a, b)
    if (!strands) return null
    let segs
    if (this.S.direct) {
      // (B03a: within a colony the short way through its own tissue; between colonies to its hub, along the strands,
      // and from the other's hub to the one in need.)
      if (target === life) segs = this.pathIn(life, r.id, needy.id)
      else {
        const out = this.pathIn(life, r.id, 'h')
        const into = this.pathIn(target, 'h', needy.id)
        segs = out && into ? [...out, ...strands, ...into] : null
      }
      if (!segs) return null
      segs = segs.filter((g) => g.part.len > 1e-3)
    } else segs = [{ part: this.rootOf(life, r), forward: true }, ...strands, { part: this.rootOf(target, needy), forward: false }].filter((g) => g.part.len > 1e-3)
    if (!segs.length) return null
    const p = this.pointOn(segs[0], 0, [0, 0, 0])
    const parcel = { id: this.nextId++, kind, amount, origin: life.colony.index, from: { colony: life.colony.index, resident: r.id }, to: { ...to }, segs, seg: 0, s: 0, p, was: [...p], born: n, state: 'moving' }
    this.parcels.push(parcel)
    return parcel
  }

  /** Where a parcel is: `s` along part `g` (in its direction). */
  pointOn(g, s, out) {
    const { pts, along, len } = g.part
    const d = g.forward ? s : len - s
    let k = 0
    while (k < along.length - 2 && along[k + 1] < d) k++
    const span = Math.max(1e-6, along[k + 1] - along[k])
    const f = Math.min(1, Math.max(0, (d - along[k]) / span))
    for (let c = 0; c < 3; c++) out[c] = pts[3 * k + c] + (pts[3 * (k + 1) + c] - pts[3 * k + c]) * f
    return out
  }

  /** Bring the tissue up to world step n. */
  reach(n) {
    if (this.n === null) this.n = n - 1
    while (this.n < n) this.step(++this.n)
  }

  step(n) {
    const S = this.S
    const thin = Math.exp(-STEP / S.thin)
    for (const g of this.strands ?? []) g.use *= thin
    for (const g of this.roots.values()) g.use *= thin
    for (const g of this.links.values()) g.use *= thin
    // (B03a: each colony's tissue follows its residents as they come and end, about once a second.)
    if (S.direct && n % 10 === 0) for (const l of this.lives) if (l.colony) this.graphOf(l)
    let gone = 0
    for (const q of this.parcels) {
      if (q.state !== 'moving') continue
      q.was[0] = q.p[0]
      q.was[1] = q.p[1]
      q.was[2] = q.p[2]
      q.s += S.speed * STEP
      while (q.state === 'moving' && q.s >= q.segs[q.seg].part.len) {
        const part = q.segs[q.seg].part
        part.use += q.amount
        part.carried += q.amount
        part.lastAt = n
        // (B03a: how often, and since when: its record, for how established it is.)
        part.count = (part.count ?? 0) + 1
        if (part.firstAt == null) part.firstAt = n
        if (q.seg === q.segs.length - 1) {
          q.s = part.len
          this.pointOn(q.segs[q.seg], q.s, q.p)
          this.arrive(q, n)
        } else {
          q.s -= part.len
          q.seg++
        }
      }
      if (q.state === 'moving') this.pointOn(q.segs[q.seg], q.s, q.p)
      else gone++
    }
    if (gone) this.parcels = this.parcels.filter((q) => q.state === 'moving')
  }

  arrive(q, n) {
    q.state = 'arrived'
    q.at = n
    const life = this.lifeOf(q.to.colony)
    if (life) life.receiveSupport(q)
    this.arrivals.push({ id: q.id, kind: q.kind, n, amount: q.amount, from: q.from, to: q.to, at: [q.p[0], q.p[2]], born: q.born })
  }

  /** Matter in the tissue now. */
  inTransit() {
    let m = 0
    for (const q of this.parcels) if (q.state === 'moving') m += q.amount
    return m
  }
}
