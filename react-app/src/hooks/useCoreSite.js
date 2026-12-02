import { useEffect, useMemo, useState } from 'react'

/**
 * C01 (docs/51-core-spatial-morphology.md): a Core study's formation (lib/coreSite.js). Once the colonies are there,
 * the actual island is gathered from the page (its ground, residents' feet, the colonies, the joins and cords, the
 * residue at arrival) and the formation is built from it off the page's thread (components/CoreSite.jsx draws it).
 * HYPOTHETICAL: nothing in the simulation makes it or reads it. Its vertices, every sixth, are what the visitor
 * meets.
 */
export function useCoreSite(config, world, lifecycles) {
  const [site, setSite] = useState(null)
  useEffect(() => {
    if (!config || !lifecycles?.length) return undefined
    const input = gather(config, world, lifecycles)
    const worker = new Worker(new URL('../lib/coreSiteWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      if (e.data.error) console.error('Habitat: the Core study could not be built', e.data.error)
      else setSite(e.data.site)
      worker.terminate()
    }
    worker.postMessage({ id: 1, input })
    return () => worker.terminate()
  }, [config, world, lifecycles])
  return useMemo(() => (site ? { site, met: metOf(site.mesh.position, 6) } : null), [site])
}

/** What the study is built from: the actual island, over its region. */
function gather(config, world, lifecycles) {
  const [x0, z0, x1, z1] = config.region
  const dx = 0.1
  const nx = Math.round((x1 - x0) / dx) + 1
  const nz = Math.round((z1 - z0) / dx) + 1
  const h = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = world.groundY(...world.toUV(x0 + i * dx, z0 + j * dx))
  const lives = lifecycles.filter((l) => l.colony)
  const support = lifecycles[0].support
  support?.build?.()
  const residents = lives.flatMap((l) => l.residents.filter((r) => r.stage !== 'ended').map((r) => ({ x: r.desc.p[0], z: r.desc.p[2], h: r.desc.height, colony: l.colony.index })))
  const colonies = lives.map((l) => ({ index: l.colony.index, x: l.colony.x, z: l.colony.z, radius: l.colony.radius }))
  const strands = (support?.strands ?? []).map((s) => ({ a: support.hubs[s.a].colony, b: support.hubs[s.b].colony, pts: s.pts ? Float32Array.from(s.pts) : null, use: s.use, carried: s.carried }))
  const links = support ? [...support.links.values()].filter((k) => k.live).map((k) => ({ colony: k.colony, pts: Float32Array.from(k.pts), carried: k.carried, count: k.count })) : []
  // The residue at arrival, every colony's, over the region (its grid: cell centres at ((i + 0.5) / res - 0.5) * size).
  const { res } = lives[0]
  const size = world.size
  const cell = size / res
  const i0 = Math.max(0, Math.floor((x0 / size + 0.5) * res - 0.5))
  const i1 = Math.min(res - 1, Math.ceil((x1 / size + 0.5) * res - 0.5))
  const j0 = Math.max(0, Math.floor((z0 / size + 0.5) * res - 0.5))
  const j1 = Math.min(res - 1, Math.ceil((z1 / size + 0.5) * res - 0.5))
  const rnx = i1 - i0 + 1
  const rnz = j1 - j0 + 1
  const v = new Float32Array(rnx * rnz)
  for (const l of lives) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) v[(j - j0) * rnx + (i - i0)] += l.residual[j * res + i]
  const residue = { x0: ((i0 + 0.5) / res - 0.5) * size, z0: ((j0 + 0.5) / res - 0.5) * size, dx: cell, nx: rnx, nz: rnz, v }
  return { kind: config.kind, params: config, terrain: { x0, z0, dx, nx, nz, h }, residents, colonies, strands, links, residue, waterY: world.waterY }
}

/** Every nth vertex (world). */
function metOf(position, every) {
  const n = Math.floor(position.length / 3 / every)
  const met = new Float32Array(n * 3)
  for (let k = 0; k < n; k++) {
    met[k * 3] = position[k * every * 3]
    met[k * 3 + 1] = position[k * every * 3 + 1]
    met[k * 3 + 2] = position[k * every * 3 + 2]
  }
  return met
}
