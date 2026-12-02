import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { createCoreTransmission } from '../lib/coreMaterial'
import { createCoreSiteMaterial } from '../lib/coreSiteMaterial'

/**
 * C01 (docs/51-core-spatial-morphology.md): a Core study's formation (hooks/useCoreSite.js builds it), drawn in its
 * glass, what is behind it drawn each frame for its refraction (as the Core's). HYPOTHETICAL: nothing in the
 * simulation makes it or reads it.
 */
export function CoreSiteGlass({ site, look }) {
  const mesh = useRef(null)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(site.site.mesh.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(site.site.mesh.normal, 3))
    g.setIndex(new THREE.BufferAttribute(site.site.mesh.index, 1))
    g.computeBoundingSphere()
    return g
  }, [site])
  const material = useMemo(() => createCoreSiteMaterial(site.site.volume, site.site.bands, look), [site, look])
  const transmission = useMemo(() => createCoreTransmission(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame((state) => mesh.current && transmission.render(state.gl, state.scene, state.camera, mesh.current))
  return <mesh ref={mesh} geometry={geometry} material={material} name="core-site" />
}
