import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { WORLD_LOOKS, applyWorldLook } from '../lib/worldLook'

/**
 * Study 89 (docs/89, C06-A): one of four art directions over the whole world (`?world=A|B|C|D`, `ref` the Habitat as
 * drawn); `window.__worldLook.apply(name)` switches live. Materials made later, as the world grows, take it within two
 * seconds. Leaving gives the Habitat back as it was.
 * docs/91: `stage`, how far toward the look (0 the Habitat as drawn, 1 its endpoint; `?decline=`, Residual Afterglow's
 * staged global decline); `apply(name, stage)` live.
 */
export default function WorldLook({ name, stage = 1 }) {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let current = name
    let t = stage
    window.__worldLook = { names: ['ref', ...Object.keys(WORLD_LOOKS)], looks: WORLD_LOOKS, apply: (n, s = t) => applyWorldLook(scene, gl, (current = n), (t = s)) }
    applyWorldLook(scene, gl, current, t)
    const id = setInterval(() => applyWorldLook(scene, gl, current, t), 2000)
    return () => {
      clearInterval(id)
      applyWorldLook(scene, gl, 'ref')
      delete window.__worldLook
    }
  }, [scene, gl, name, stage])
  return null
}
