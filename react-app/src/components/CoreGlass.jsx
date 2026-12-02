import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createCoreMaterial, createCoreTransmission } from '../lib/coreMaterial'

/**
 * Study 36: a Core in its glass (lib/coreMaterial.js). What is behind it is drawn each frame, before the frame,
 * for its refraction. `matrix`, when given, places it (the Habitat's preview); otherwise it stands at the origin.
 */
export default function CoreGlass({ geometry, volume, look, matrix, name }) {
  const mesh = useRef(null)
  const material = useMemo(() => createCoreMaterial(volume, look), [volume, look])
  const transmission = useMemo(() => createCoreTransmission(), [])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => transmission.dispose(), [transmission])
  useFrame((state) => mesh.current && transmission.render(state.gl, state.scene, state.camera, mesh.current))
  return <mesh ref={mesh} geometry={geometry} material={material} matrix={matrix} matrixAutoUpdate={!matrix} name={name} />
}
