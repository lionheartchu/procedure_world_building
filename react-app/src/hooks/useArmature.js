import { useMemo } from 'react'
import { buildArmature } from '../lib/armature'
import { buildAccreted } from '../lib/armatureAccreted'
import { buildField } from '../lib/armatureField'
import { buildSheets } from '../lib/armatureSheets'
import { buildWoven } from '../lib/armatureWoven'
import { buildSails } from '../lib/armatureSails'
import { buildMinimal } from '../lib/armatureMinimal'
import { buildGrown } from '../lib/armatureGrown'
import { readRecord } from '../lib/coreHistory'

/**
 * C01, revised (docs/52-core-armature.md): the armature (lib/armature.js), built once the colonies are there, from the
 * actual Habitat: its ground, residents' feet, colonies, joins and cords, and the residue at arrival. SPECULATIVE:
 * nothing in the simulation makes it or reads it. Its limbs' lower vertices are what the visitor meets.
 */
/** Accreted Habitat: the residue and matter-time (`lain`, lib/lifecycle.js) of every lifecycle, summed per cell. */
export function accretedGrids(lives, size) {
  const { res } = lives[0]
  const R = new Float32Array(res * res)
  const C = new Float32Array(res * res)
  for (const l of lives) {
    for (let c = 0; c < R.length; c++) R[c] += l.residual[c]
    if (l.lain) for (let c = 0; c < C.length; c++) C[c] += l.lain[c]
  }
  return { res, size, R, C }
}

export function useArmature(config, world, lifecycles) {
  return useMemo(() => {
    if (!config || !lifecycles?.length) return null
    const lives = lifecycles.filter((l) => l.colony)
    if (!lives.length) return null
    const support = lifecycles[0].support
    support?.build?.()
    const ground = (x, z) => world.groundY(...world.toUV(x, z))
    const residents = lives.flatMap((l) => l.residents.filter((r) => r.stage !== 'ended').map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], colony: l.colony.index })))
    const colonies = lives.map((l) => ({ index: l.colony.index, x: l.colony.x, z: l.colony.z, radius: l.colony.radius }))
    const paths = support ? [...support.strands.map((s) => s.pts), ...[...support.links.values()].filter((k) => k.live).map((k) => k.pts)].filter(Boolean) : []
    const nearJoin = (x, z) => {
      let m = Infinity
      for (const p of paths) for (let q = 0; q < p.length; q += 3) m = Math.min(m, Math.hypot(p[q] - x, p[q + 2] - z))
      return m
    }
    // The residue at arrival, every colony's, at a point (its grid's cell centres at ((i + 0.5) / res - 0.5) * size).
    const { res } = lives[0]
    const size = world.size
    const residue = (x, z) => {
      const i = Math.round((x / size + 0.5) * res - 0.5)
      const j = Math.round((z / size + 0.5) * res - 0.5)
      if (i < 0 || j < 0 || i >= res || j >= res) return 0
      let v = 0
      for (const l of lives) v += l.residual[j * res + i]
      return v
    }
    const builders = { field: buildField, accreted: buildAccreted, sheets: buildSheets, woven: buildWoven, sails: buildSails, minimal: buildMinimal, grown: buildGrown }
    const build = builders[config.kind] ?? buildArmature
    // (C01 from history: the pre-arrival record, read at arrival; lib/coreHistory.js.)
    const history = config.fromHistory || config.historyMaturity ? readRecord(lives, support) : null
    // (Accreted Habitat, docs/65: every colony's residue and the matter-time it has lain, summed, at arrival.)
    const field = config.habitat ? accretedGrids(lives, size) : null
    return build({ params: config, ground, residents, colonies, residue, nearJoin, waterY: world.waterY, history, field })
  }, [config, world, lifecycles])
}
