import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { WORLD_LOOKS, applyWorldLook } from '../lib/worldLook'

/**
 * Study 89 (docs/89, C06-A): one of four art directions over the whole world (`?world=A|B|C|D`, `ref` the Habitat as
 * drawn); `window.__worldLook.apply(name)` switches live. Materials made later, as the world grows, take it within two
 * seconds. Leaving gives the Habitat back as it was.
 */
export default function WorldLook({ name }) {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let current = name
    window.__worldLook = { names: ['ref', ...Object.keys(WORLD_LOOKS)], apply: (n) => applyWorldLook(scene, gl, (current = n)) }
    applyWorldLook(scene, gl, current)
    const id = setInterval(() => applyWorldLook(scene, gl, current), 2000)
    return () => {
      clearInterval(id)
      applyWorldLook(scene, gl, 'ref')
      delete window.__worldLook
    }
  }, [scene, gl, name])
  return null
}
