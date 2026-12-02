import { buildControl } from './controlStudy'

/** Study 38's control geometries, built off the page's thread with both glasses' inputs. */
self.onmessage = (e) => {
  const { id, geometry, light } = e.data
  try {
    const r = buildControl(geometry, light)
    const transfer = [r.bake.shape.buffer, r.bake.matter.buffer, r.volume.data.buffer]
    for (const l of r.layers) transfer.push(l.position.buffer, l.normal.buffer, l.index.buffer)
    self.postMessage({ id, result: r }, transfer)
  } catch (err) {
    self.postMessage({ id, error: String(err?.stack ?? err) })
  }
}
