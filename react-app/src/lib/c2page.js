import { LIFECYCLE, Lifecycle, DORMANCY, RENEW } from './lifecycle'
import { bloomFits } from './scatter'
import { installC2 } from '../../../research/c06/c2reach.mjs'

/**
 * Study 97 (docs/97, research only): C2, the collective body as a reach (research/c06/c2reach.mjs), run live in the page
 * behind `?reach=<name>`, so its real material events show in the Habitat: the ground's residue drawn as it is (the
 * tissue gathering it, laying it at a place), the residents as they are. Attached after renewal begins and before any
 * `?at=` stepping, as the headless runner attaches it, so the page's world is the headless run's. Off unless asked.
 */
export const C2_CONFIGS = {
  // Study 96's corrected configuration.
  reach3: { name: 'reach3', seed: { target: 1.05, reserve: 0 } },
  // Study 97: fewer, better-supported attempts.
  nurse: { name: 'nurse', seed: { target: 1.0, reserve: 0, rate: 0.01, choose: 'cheapest' }, hold: { stall: 1800, grow: 0.003 } },
  // Study 106 (docs/106): Study 97's, with an empty colony's own ground gathered, seeding only from a sufficient store,
  // a companion seeded near a lone founder, and a living colony's edge left to it.
  renew: { name: 'renew', seed: { target: 1.0, reserve: 0, rate: 0.01, choose: 'cheapest', min: 0.3 }, hold: { stall: 1800, grow: 0.003 }, own: { after: 1800 }, companion: { min: 1.5, max: 2.1, radius: 0.6 }, edge: 1.6 },
}

export function attachC2(lives, world, name) {
  const config = C2_CONFIGS[name]
  if (!config || !lives.length) return null
  // The ground: each cell's colony (within its reach) and whether it is water (as research/c06/collective.mjs).
  const res = world.res
  const n = res * res
  const cs = world.size / res
  const cellColony = new Int16Array(n).fill(-1)
  const wet = new Uint8Array(n)
  const cols = lives.map((l) => l.colony)
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const x = (i + 0.5) * cs - world.size / 2
      const z = (j + 0.5) * cs - world.size / 2
      const [u, v] = world.toUV(x, z)
      if (world.groundY(u, v) < world.waterY) wet[j * res + i] = 1
      let bd = Infinity
      cols.forEach((c, k) => {
        const d = Math.hypot(x - c.x, z - c.z)
        if (d <= c.radius + LIFECYCLE.margin && d < bd) {
          bd = d
          cellColony[j * res + i] = k
        }
      })
    }
  // A colony's establishment place (C03's criterion, as the runner reads it).
  const place = (l, mode = 'ratio', near = null) => {
    const R = l.renew
    const site = l.sites[0]
    const c = site.colony
    const H = site.anchor?.height ?? 2.5
    const reach = c.radius + LIFECYCLE.margin
    const d = {}
    let best = null
    for (let z = c.z - reach; z <= c.z + reach + 1e-9; z += 0.3)
      for (let x = c.x - reach; x <= c.x + reach + 1e-9; x += 0.3) {
        const rc = Math.hypot(x - c.x, z - c.z)
        if (rc > reach) continue
        // (106) A companion's place: within a ring around its founder.
        if (near && !(Math.hypot(x - near.x, z - near.z) >= near.min && Math.hypot(x - near.x, z - near.z) <= near.max)) continue
        if (l.sites.length > 1 && l.sites.some((o) => o !== site && Math.hypot(x - o.colony.x, z - o.colony.z) < rc)) continue
        const [u, v] = world.toUV(x, z)
        if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) continue
        world.sample(u, v, d)
        d.trace = l.liveTrace(u, v, d.trace)
        if (bloomFits(d, l.protocol) < 0.2) continue
        const need = LIFECYCLE.bodyPerHeight * Math.max(0.6, H * (0.48 + (0.2 - 0.48) * Math.min(1, rc / c.radius)))
        const m = l.rawWithin(x, z, R.reach)
        const score = mode === 'cheapest' ? -Math.max(0, R.share * need - m) - 0.001 * rc : m / (R.share * need) - 0.05 * rc
        if (!best || score > best.score) best = { x, z, need, m, score }
      }
    return best
  }
  const c2 = installC2(config, { Lifecycle, DORMANCY, RENEW, LIFECYCLE, place, lives, cellColony, wet, res, size: world.size })
  c2.attach()
  window.__c2 = { config, minute: () => c2.minute(), held: () => c2.held(), cellsOf: (k) => c2.cellsOf(k) }
  return c2
}
