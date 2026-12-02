import { buildCore } from './core'
import { buildGrown } from './coreGrown'
import { buildAccreted } from './coreAccreted'
import { buildSwirled } from './coreSwirled'
import { buildUnified } from './coreUnified'
import { buildLayered } from './coreLayered'
import { buildCoated } from './coreCoated'
import { buildSpecimen } from './coreSpecimen'

/**
 * Study 36: the Core built off the page's thread (lib/core.js, about a second). Posts back its mesh, its
 * history volume and what it was built from (its synthetic history, labelled as such).
 */
self.onmessage = (event) => {
  const { id, options } = event.data
  try {
    if (options.kind === 'grown') {
      // Study 36B: a grown Core (lib/coreGrown.js), its mass and its sheets.
      const core = buildGrown(options)
      const { mesh, volume } = core.mass
      const sh = core.sheets
      self.postMessage({ id, core }, [mesh.position.buffer, mesh.normal.buffer, mesh.index.buffer, volume.data.buffer, sh.position.buffer, sh.normal.buffer, sh.info.buffer, sh.index.buffer])
      return
    }
    const core = options.kind === 'specimen' ? buildSpecimen(options) : options.kind === 'coated' ? buildCoated(options) : options.kind === 'layered' ? buildLayered(options) : options.kind === 'unified' ? buildUnified(options) : options.kind === 'swirled' ? buildSwirled(options) : options.kind === 'accreted' ? buildAccreted(options) : buildCore(options)
    const { position, normal, index } = core.mesh
    self.postMessage(
      { id, core: { kind: core.kind ?? 'first', synthetic: core.synthetic, history: core.history, form: core.form, mesh: { position, normal, index }, volume: core.volume, bounds: core.bounds, stats: core.stats } },
      [position.buffer, normal.buffer, index.buffer, core.volume.data.buffer],
    )
  } catch (error) {
    self.postMessage({ id, error: String(error?.stack ?? error) })
  }
}
