import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RESIDUE, ResidueField } from '../lib/residueField'
import { createSedimentMaterial } from '../lib/sedimentMaterial'
import { createLaminationMaterial } from '../lib/sedimentLamination'
import { createResidueStudyMaterial } from '../lib/residueStudy'
import ResidueAccretions from './ResidueAccretions'
import SettledFloc from './SettledFloc'
import { createPatchMaterial } from '../lib/residuePatch'

/**
 * A02: the ground's shared matter, every colony's, drawn once over the ground wherever it lies (lib/residueField.js):
 * a thin layer (lib/sedimentMaterial.js) and, where it is dense, small accretions standing in it (ResidueAccretions).
 * It replaces each colony's own Deposit (LifecycleLayer `deposit`).
 *
 * Drawn on tiles laid over the terrain where matter is, or has been: a tile is added once matter comes within two
 * cells of it, and stays (where the matter is gone, nothing of it is drawn).
 */
function tileGeometry(world, tiles, res) {
  const { tile: T, verts: N, lift } = RESIDUE
  const nT = Math.ceil(res / T)
  const position = []
  const normal = []
  const index = []
  const step = 0.5 / res
  const height = (u, v) => Math.max(world.groundY(u, v), world.waterY - 0.6)
  // The world's mapping, inverted (linear: world.toUV).
  const [u0, v0] = world.toUV(0, 0)
  const [u1, v1] = world.toUV(1, 1)
  const toX = (u) => (u - u0) / (u1 - u0)
  const toZ = (v) => (v - v0) / (v1 - v0)
  const dx = step / (u1 - u0)
  const dz = step / (v1 - v0)
  for (const id of [...tiles].sort((a, b) => a - b)) {
    const tx = id % nT
    const ty = (id - tx) / nT
    const base = position.length / 3
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const u = ((tx + i / (N - 1)) * T) / res
        const v = ((ty + j / (N - 1)) * T) / res
        position.push(toX(u), height(u, v) + lift, toZ(v))
        // The ground's slope here, so it is lit as the ground is.
        const gx = (height(u + step, v) - height(u - step, v)) / (2 * dx)
        const gz = (height(u, v + step) - height(u, v - step)) / (2 * dz)
        const l = Math.hypot(gx, 1, gz)
        normal.push(-gx / l, 1 / l, -gz / l)
      }
    }
    for (let j = 0; j < N - 1; j++) {
      for (let i = 0; i < N - 1; i++) {
        const a = base + j * N + i
        index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}

// `treatment`: 'patch' (A02 after the walk through a02h: soft patches; 'patch-gold' with study 01's gold traces;
// 'patch-violet' and 'patch-silver', the final material study; 'patch-ground', its refinement), 'accretion' (A02: a thin layer of sheets, and small accretions where it is dense), 'lamination' (A02's
// second pass, kept for comparison), or the material study's 'study-floc' | 'study-film' | 'study-hybrid'
// (lib/residueStudy.js), or 'settled' (A02 after the study: the floc's own parts come to rest, SettledFloc; no film).
export default function SharedResidue({ lifecycles, world, waterLine, light = null, treatment = 'accretion', visible = true, dense = false }) {
  const field = useMemo(() => new ResidueField(lifecycles), [lifecycles])
  const material = useMemo(() => {
    const study = treatment.startsWith('study-') ? treatment.slice(6) : null
    const m = study
      ? createResidueStudyMaterial({ world, light, variant: study })
      : treatment === 'patch' || treatment === 'patch-gold' || treatment === 'patch-violet' || treatment === 'patch-silver' || treatment === 'patch-ground'
        ? createPatchMaterial({ world, light, gold: treatment === 'patch-gold' ? 1 : 0, material: { 'patch-violet': 'violet', 'patch-silver': 'silver', 'patch-ground': 'ground' }[treatment] ?? null, dense })
        : treatment === 'lamination'
          ? createLaminationMaterial({ world, light })
          : createSedimentMaterial({ world, light })
    m.uniforms.uField.value = field.texture
    m.uniforms.uRes.value = field.res
    m.uniforms.uTop.value = RESIDUE.top
    return m
  }, [treatment, world, light, field, dense])
  // 'patch-ground' changes the ground in two passes over the same tiles: its depth (multiplied, the material above),
  // then its satin (screened).
  const satin = useMemo(() => {
    if (treatment !== 'patch-ground') return null
    const m = createPatchMaterial({ world, light, material: 'ground', pass: 'finish', dense })
    m.uniforms.uField.value = field.texture
    m.uniforms.uRes.value = field.res
    m.uniforms.uTop.value = RESIDUE.top
    return m
  }, [treatment, world, light, field, dense])
  const mesh = useMemo(() => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), material)
    m.frustumCulled = false
    // After the colony's ground skin (−2 with `groundFirst`), before what stands on the ground.
    m.renderOrder = -1
    m.name = 'shared-residue'
    return m
  }, [material])
  const satinMesh = useMemo(() => {
    if (!satin) return null
    const m = new THREE.Mesh(mesh.geometry, satin)
    m.frustumCulled = false
    m.renderOrder = -0.95
    m.name = 'shared-residue-satin'
    return m
  }, [satin, mesh])
  useEffect(
    () => () => {
      material.dispose()
      mesh.geometry.dispose()
    },
    [material, mesh],
  )
  useEffect(() => () => satin?.dispose(), [satin])
  useEffect(() => () => field.texture.dispose(), [field])

  useFrame(() => {
    if (field.update()) {
      const old = mesh.geometry
      mesh.geometry = tileGeometry(world, field.tiles, field.res)
      if (satinMesh) satinMesh.geometry = mesh.geometry
      old.dispose()
    }
    material.uniforms.uWaterY.value = waterLine.current
    if (satin) satin.uniforms.uWaterY.value = waterLine.current
  })

  return (
    <>
      <primitive object={mesh} visible={visible && treatment !== 'settled'} />
      {satinMesh && <primitive object={satinMesh} visible={visible} />}
      {treatment === 'accretion' && <ResidueAccretions field={field} world={world} waterLine={waterLine} light={light} visible={visible} />}
      {treatment === 'settled' && <SettledFloc field={field} world={world} visible={visible} />}
    </>
  )
}
