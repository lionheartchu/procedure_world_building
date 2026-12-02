import * as THREE from 'three'

/**
 * Geometry across the grow worker's boundary (lib/growWorker.js): `pack` makes plain arrays of it (their
 * buffers added to `transfer`, so they are moved, not copied); `unpack` makes a geometry of them again.
 */
export function pack(geo, transfer) {
  if (!geo) return null
  const attributes = {}
  for (const [name, a] of Object.entries(geo.attributes)) {
    attributes[name] = { array: a.array, itemSize: a.itemSize, normalized: a.normalized }
    transfer.add(a.array.buffer)
  }
  const index = geo.index ? geo.index.array : null
  if (index) transfer.add(index.buffer)
  return { attributes, index }
}

export function unpack(p) {
  if (!p) return null
  const geo = new THREE.BufferGeometry()
  for (const [name, a] of Object.entries(p.attributes)) geo.setAttribute(name, new THREE.BufferAttribute(a.array, a.itemSize, a.normalized))
  if (p.index) geo.setIndex(new THREE.BufferAttribute(p.index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}
