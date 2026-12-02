import { buildCoreSite } from './coreSite'

/** C01: a Core study's formation, built off the page's thread (lib/coreSite.js, a few seconds). */
self.onmessage = (event) => {
  const { id, input } = event.data
  try {
    const site = buildCoreSite(input)
    const { position, normal, index } = site.mesh
    self.postMessage({ id, site }, [position.buffer, normal.buffer, index.buffer, site.volume.data.buffer, site.bands.buffer])
  } catch (error) {
    self.postMessage({ id, error: String(error?.stack ?? error) })
  }
}
