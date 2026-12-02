import * as THREE from 'three'
import { LANDING, passedShare, sinceSettled } from './flocLanding'

/**
 * A02 (docs/Working_Checklist_2026-11-23.md): the ground's shared pool of matter as drawn. One field for every
 * colony, read from the simulation and never written to it.
 *
 * The pool is the residual. Each colony's lifecycle keeps a grid over the whole world; A's films (`settle`), B's
 * support (`receiveSupport`, at the needy resident's foot) and a standing resident's shed (`layShed`) put matter
 * there, and a resident's uptake (`takeUp`) and the tissue (seep) take it out. Their sum is the ground's matter,
 * whatever colony it came from. Before A02 each colony drew its own grid, and only over a square about itself
 * (LifecycleLayer's Deposit): matter carried further was not drawn (about a fifth of it), and grids that met were
 * drawn as two films.
 *
 * Drawn per cell (a texture, RGBA8, cell (i, j) at the residual's index j·res + i):
 *   R  the amount, as sqrt(amount / RESIDUE.top)
 *   G  arrival: how recently matter came here (1 now), A's films as they pass into the ground
 *   B  age: how long its matter has lain since it last came (0 new, 1 long lain)
 *   A  drawn: how recently matter was taken from here (1 now)
 *
 * A01's landing (`filmTrack: 'floc'`): a settled film's matter is in the residual from the step it settled, and
 * its floc is drawn passing into the ground over some seconds (lib/flocLanding.js). Its share still to pass in is
 * not drawn here (as the Deposit's handoff). If the ground loses that matter first (taken up, seeped into the
 * tissue, or moved on by the sediment's own transport), its floc passes in sooner, by as much as is gone
 * (`FLOC_AHEAD`, FlocSnow `ledgerCap`): what is drawn of a film never exceeds what the ground holds of it.
 */
export const RESIDUE = {
  /** The amount at the top of the drawn range (the densest cells seen hold about 0.013). */
  top: 0.016,
  /** The least amount drawn in a cell. */
  least: 2e-6,
  /** Cells per tile side and vertices per tile side: a tile is drawn once matter is within two cells of it. */
  tile: 16,
  verts: 25,
  /** Lift off the ground (units). */
  lift: 0.012,
  /** Seconds over which an arrival's mark fades and a draw's mark fades, and for matter to read as long lain. */
  arrive: 18,
  drawn: 6,
  age: 240,
}

/** For A01's flocs (FlocSnow `ledgerCap`): a settled film → its ground clock brought forward (s). Display only. */
export const FLOC_AHEAD = new WeakMap()

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const recency = (since, fade) => 1 - smooth(0, fade, since)

/** The time since settling at which `share` of a film has passed into the ground (passedShare's inverse). */
function sinceForShare(share) {
  let lo = LANDING.land * LANDING.from
  let hi = lo + LANDING.spread + LANDING.merge
  if (share <= 0) return lo
  if (share >= 1) return hi
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (passedShare(mid) < share) lo = mid
    else hi = mid
  }
  return hi
}

/** A film's ground clock, brought forward where the ground lost its matter first. */
export const groundClock = (f, between) => Math.max(sinceSettled(f, between), FLOC_AHEAD.get(f) ?? 0)

export class ResidueField {
  constructor(lifecycles) {
    const res = lifecycles[0].res
    const n = res * res
    this.lifecycles = lifecycles
    this.res = res
    /** The pool as drawn (all colonies), and each colony's part of it. */
    this.amount = new Float32Array(n)
    this.own = lifecycles.map(() => new Float32Array(n))
    this.versions = lifecycles.map(() => -1)
    this.pending = lifecycles.map(() => '')
    this.active = new Int32Array(0)
    this.data = new Uint8Array(n * 4)
    const texture = new THREE.DataTexture(this.data, res, res, THREE.RGBAFormat, THREE.UnsignedByteType)
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearFilter
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.generateMipmaps = false
    texture.needsUpdate = true
    this.texture = texture
    /** Tiles drawn (ty · tiles + tx); a tile once drawn stays. */
    this.tiles = new Set()
    /** Counts each change in the pool as drawn (for what reads it: ResidueAccretions). */
    this.version = 0
    this.t = -1
  }

  /** Read the simulation again where it changed. True when tiles were added. */
  update() {
    const { lifecycles: L, res, data } = this
    let changed = false
    for (let li = 0; li < L.length; li++) {
      const l = L[li]
      const k = l.between
      let landing = null
      let key = ''
      for (const f of l.films) {
        if (f.state !== 'settled' || !f.laid) continue
        const left = 1 - passedShare(groundClock(f, k))
        if (left < 0.004) continue
        ;(landing ??= []).push([f, left])
        key += `${f.id}:${Math.round(left * 64)},`
      }
      if (l.version === this.versions[li] && key === this.pending[li]) continue
      this.versions[li] = l.version
      this.pending[li] = key
      changed = true
      const own = this.own[li]
      own.set(l.residual)
      if (!landing) continue
      // What is still to come in each cell, and of each film the share the ground still holds.
      const still = new Map()
      for (const [f, left] of landing) {
        const { cells, amounts } = f.laid
        for (let i = 0; i < cells.length; i++) still.set(cells[i], (still.get(cells[i]) ?? 0) + left * amounts[i])
      }
      for (const [f, left] of landing) {
        const { cells, amounts } = f.laid
        let want = 0
        let held = 0
        for (let i = 0; i < cells.length; i++) {
          const p = left * amounts[i]
          if (p <= 0) continue
          want += p
          held += p * Math.min(1, l.residual[cells[i]] / still.get(cells[i]))
        }
        let share = left
        if (want > 0 && held < want * 0.995) {
          // The ground lost part of it before it was drawn passing in: it passes in sooner, by as much.
          share = left * (held / want)
          FLOC_AHEAD.set(f, Math.max(FLOC_AHEAD.get(f) ?? 0, sinceForShare(1 - share)))
        }
        for (let i = 0; i < cells.length; i++) own[cells[i]] = Math.max(0, own[cells[i]] - share * amounts[i])
      }
    }

    let added = false
    if (changed) {
      this.version++
      const A = this.amount
      A.set(this.own[0])
      for (let li = 1; li < L.length; li++) {
        const own = this.own[li]
        for (let c = 0; c < A.length; c++) A[c] += own[c]
      }
      const was = this.active
      for (const c of was) data[c * 4] = 0
      const list = []
      const T = RESIDUE.tile
      const nT = Math.ceil(res / T)
      for (let c = 0; c < A.length; c++) {
        if (A[c] <= RESIDUE.least) continue
        list.push(c)
        data[c * 4] = Math.round(255 * Math.sqrt(Math.min(1, A[c] / RESIDUE.top)))
        const i = c % res
        const j = (c - i) / res
        for (const dj of [-2, 2]) for (const di of [-2, 2]) {
          const tx = Math.floor(Math.min(res - 1, Math.max(0, i + di)) / T)
          const ty = Math.floor(Math.min(res - 1, Math.max(0, j + dj)) / T)
          const id = ty * nT + tx
          if (!this.tiles.has(id)) {
            this.tiles.add(id)
            added = true
          }
        }
      }
      this.active = Int32Array.from(list)
      // Cells no longer holding anything read nothing.
      for (const c of was) if (A[c] <= RESIDUE.least) data[c * 4 + 1] = data[c * 4 + 2] = data[c * 4 + 3] = 0
    }

    // Arrival, age and draw, read as the simulation's clock moves (over the cells holding matter).
    const now = L[0].t
    if (changed || now !== this.t) {
      this.t = now
      const warm = new Map()
      for (const l of L) {
        // (A01) A film's arrival comes as its matter passes into the ground, then fades as any arrival's does.
        for (const f of l.films) {
          const since = f.age - f.settledAt
          if (f.state !== 'settled' || !f.laid || since >= RESIDUE.arrive) continue
          const w = passedShare(groundClock(f, l.between)) * recency(since, RESIDUE.arrive)
          const at = l.t - since
          const { cells, amounts } = f.laid
          for (let i = 0; i < cells.length; i++) {
            if (amounts[i] <= 1e-6) continue
            const prev = warm.get(cells[i])
            if (!prev) warm.set(cells[i], [w, at])
            else {
              prev[0] = Math.max(prev[0], w)
              prev[1] = Math.max(prev[1], at)
            }
          }
        }
      }
      for (const c of this.active) {
        let arrive = 0
        let last = -1e9
        let drawn = 0
        for (const l of L) {
          const a = l.arrived[c]
          if (a > last) last = a
          if (a > -1e8) {
            const film = warm.get(c)
            const r = recency(l.t - a, RESIDUE.arrive)
            arrive = Math.max(arrive, film && a <= film[1] + 1e-6 ? film[0] : Math.max(r, film?.[0] ?? 0))
          }
          if (l.drawn && l.drawn[c] > -1e8) drawn = Math.max(drawn, recency(l.t - l.drawn[c], RESIDUE.drawn))
        }
        const o = c * 4
        data[o + 1] = Math.round(255 * arrive)
        data[o + 2] = Math.round(255 * Math.min(1, Math.max(0, (now - last) / RESIDUE.age)))
        data[o + 3] = Math.round(255 * drawn)
      }
      this.texture.needsUpdate = true
    }
    return added
  }
}
