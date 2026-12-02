import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { createCoreNeutral } from '../lib/coreMaterial'
import { createGrownMaterials } from '../lib/coreGrownMaterial'

/**
 * Study 36B: a grown Core (lib/coreGrown.js): its mass, then its sheets in two passes (lib/coreGrownMaterial.js);
 * or both as clay or a silhouette. `matrix`, when given, places it (the Habitat's preview).
 */
export default function CoreGrown({ core, mode = 'material', look, matrix, name = 'core' }) {
  const massGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(core.mass.mesh.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(core.mass.mesh.normal, 3))
    g.setIndex(new THREE.BufferAttribute(core.mass.mesh.index, 1))
    g.computeBoundingSphere()
    return g
  }, [core])
  const sheetGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(core.sheets.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(core.sheets.normal, 3))
    g.setAttribute('info', new THREE.BufferAttribute(core.sheets.info, 4))
    g.setIndex(new THREE.BufferAttribute(core.sheets.index, 1))
    g.computeBoundingSphere()
    return g
  }, [core])
  const materials = useMemo(() => (mode === 'material' ? createGrownMaterials(core.mass.volume, look) : { neutral: createCoreNeutral(mode) }), [core, mode, look])
  useEffect(
    () => () => {
      massGeometry.dispose()
      sheetGeometry.dispose()
    },
    [massGeometry, sheetGeometry],
  )
  useEffect(() => () => (materials.dispose ? materials.dispose() : materials.neutral.dispose()), [materials])
  const place = matrix ? { matrix, matrixAutoUpdate: false } : {}
  if (materials.neutral) {
    return (
      <>
        <mesh geometry={massGeometry} material={materials.neutral} name={`${name}-mass`} {...place} />
        <mesh geometry={sheetGeometry} material={materials.neutral} name={`${name}-sheets`} {...place} />
      </>
    )
  }
  return (
    <>
      <mesh geometry={massGeometry} material={materials.mass} name={`${name}-mass`} {...place} />
      <mesh geometry={sheetGeometry} material={materials.transmit} renderOrder={5} name={`${name}-sheets-transmit`} {...place} />
      <mesh geometry={sheetGeometry} material={materials.light} renderOrder={6} name={`${name}-sheets-light`} {...place} />
    </>
  )
}
