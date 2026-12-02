import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createCoreNeutral, createCoreTransmission } from '../lib/coreMaterial'
import { createAccretedMaterial } from '../lib/coreAccretedMaterial'

/**
 * Study 36C: an accreted Core (lib/coreAccreted.js) in its glass (lib/coreAccretedMaterial.js), what is behind
 * it drawn each frame for it to look through; or as clay or a silhouette.
 */
export default function CoreAccreted({ core, mode = 'material', look }) {
  const mesh = useRef(null)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(core.mesh.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(core.mesh.normal, 3))
    g.setIndex(new THREE.BufferAttribute(core.mesh.index, 1))
    g.computeBoundingSphere()
    return g
  }, [core])
  const material = useMemo(() => (mode === 'material' ? createAccretedMaterial(core.volume, look) : createCoreNeutral(mode)), [core, mode, look])
  const transmission = useMemo(() => createCoreTransmission(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame((state) => mode === 'material' && mesh.current && transmission.render(state.gl, state.scene, state.camera, mesh.current))
  return <mesh ref={mesh} geometry={geometry} material={material} name="core" />
}
