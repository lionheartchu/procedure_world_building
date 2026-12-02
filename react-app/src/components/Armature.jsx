import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { createArmatureMaterial } from '../lib/armatureMaterial'
import { createFieldTexture, createTissueMaterial } from '../lib/coreTissueMaterial'

/** One family's geometry, from lib/armature.js. */
function geometryOf(fam, faceNormals = false) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(fam.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(fam.normal, 3))
  for (const [k, v] of Object.entries(fam.attributes)) g.setAttribute(k, new THREE.BufferAttribute(v, 1))
  g.setIndex(new THREE.BufferAttribute(fam.index, 1))
  // (The bands' normals from their faces.)
  if (faceNormals) g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

/**
 * C01, revised (docs/52-core-armature.md): the armature drawn (hooks/useArmature.js builds it). Its bands are mostly
 * clear, so none of it writes depth; it is drawn after the residents and the tissue, its bands, then its laminae, then
 * its fine parts. SPECULATIVE: nothing in the simulation makes it or reads it.
 */
export function ArmatureMeshes({ armature, look }) {
  const geometry = useMemo(() => ({ bands: geometryOf(armature.bands, true), films: geometryOf(armature.films), fine: geometryOf(armature.fine), ...(armature.sheets ? { sheets: geometryOf(armature.sheets, true) } : {}) }), [armature])
  // (The woven canopy's films, one mesh each, so they are drawn back to front: docs/57-core-woven.md.)
  const woven = useMemo(() => (armature.filmList ?? []).map((fam) => geometryOf(fam)), [armature])
  const field = armature.kind === 'field'
  const material = useMemo(() => ({ bands: createArmatureMaterial(field ? 'field' : 'band', look), films: createArmatureMaterial('film', look), fine: createArmatureMaterial('fine', look), sheets: createArmatureMaterial('sheet', look), woven: createArmatureMaterial('woven', look, { residentOptics: !!armature.tissue, thickOptics: !!armature.optical }) }), [look, field, armature.tissue, armature.optical])
  useEffect(() => () => Object.values(geometry).forEach((g) => g.dispose()), [geometry])
  useEffect(() => () => woven.forEach((g) => g.dispose()), [woven])
  // (C01 tissue, docs/58-core-tissue.md: its chunks, its field as a 3D texture, its material.)
  const tissue = useMemo(() => {
    const T = armature.tissue
    if (!T) return null
    // (One field, texture and material per cluster of tissue.)
    return T.parts.map((part) => {
      const texture = createFieldTexture(part.tex)
      return { texture, material: createTissueMaterial(look, texture, part.tex, { iso: T.iso, fmax: part.fmax, strata: T.strata, density: T.density }), geometries: part.chunks.map((c) => geometryOf(c)) }
    })
  }, [armature, look])
  useEffect(
    () => () => {
      if (!tissue) return
      for (const t of tissue) {
        t.texture.dispose()
        t.material.dispose()
        t.geometries.forEach((g) => g.dispose())
      }
    },
    [tissue],
  )
  useEffect(() => () => Object.values(material).forEach((m) => m.dispose()), [material])
  useFrame((state) => {
    for (const m of Object.values(material)) m.uniforms.uTime.value = state.clock.elapsedTime
  })
  return (
    <>
      {geometry.sheets && <mesh geometry={geometry.sheets} material={material.sheets} renderOrder={3.45} frustumCulled={false} name="armature-sheets" />}
      {tissue?.flatMap((t, k) => t.geometries.map((g, i) => <mesh key={`t${k}.${i}`} geometry={g} material={t.material} renderOrder={3.45} name="armature-tissue" />))}
      {woven.map((g, i) => (
        // (Named by its layer, aThick: 0 strands, 2 branches, 3 layers within a body; for the study's captures.)
        <mesh key={i} geometry={g} material={material.woven} renderOrder={3.45} name={`armature-woven-${g.attributes.aThick.array[0] ?? 0}`} />
      ))}
      {armature.bands.position.length > 0 && <mesh geometry={geometry.bands} material={material.bands} renderOrder={3.5} name="armature-bands" />}
      {armature.films.position.length > 0 && <mesh geometry={geometry.films} material={material.films} renderOrder={3.6} frustumCulled={false} name="armature-films" />}
      {armature.fine.position.length > 0 && <mesh geometry={geometry.fine} material={material.fine} renderOrder={3.7} frustumCulled={false} name="armature-fine" />}
    </>
  )
}
