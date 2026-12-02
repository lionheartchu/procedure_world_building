import { COMPOSITIONS, bakeComposition, buildComposition } from './coreComposition'

/** Study 37's composed Core, built off the page's thread: the layers' meshes, their occlusion, the bake. */
self.onmessage = (e) => {
  const { id, key, trial } = e.data
  try {
    const comp = trial ?? COMPOSITIONS[key]
    const made = buildComposition(comp)
    const bake = bakeComposition(comp, made)
    const layers = made.built.map((b) => ({ position: b.position, normal: b.normal, index: b.index, ao: b.ao }))
    const transfer = [bake.shape.buffer, bake.matter.buffer]
    for (const l of layers) transfer.push(l.position.buffer, l.normal.buffer, l.index.buffer, l.ao.buffer)
    const vertices = made.built.reduce((a, b) => a + b.stats.vertices, 0)
    self.postMessage({ id, result: { key, layers, bounds: made.bounds, bake: { dims: bake.dims, box: bake.box, voxel: bake.voxel, range: bake.range, seamRange: bake.seamRange, shape: bake.shape, matter: bake.matter }, stats: { meshMs: made.meshMs, bakeMs: bake.ms, vertices } } }, transfer)
  } catch (err) {
    self.postMessage({ id, error: String(err?.stack ?? err) })
  }
}
