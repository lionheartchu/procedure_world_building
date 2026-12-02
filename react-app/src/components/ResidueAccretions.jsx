import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SEDIMENT } from '../lib/sedimentMaterial'
import { RESIDUE } from '../lib/residueField'
import { flakeGeometry, lumpGeometry, tuftGeometry } from '../lib/accretionGeometry'
import { createAccretionMaterial } from '../lib/accretionMaterial'

/**
 * A02, organic mineral accretion: where the ground's shared matter is dense, small solid forms stand in its thin
 * layer (lib/sedimentMaterial.js): botryoidal lumps and coralloid tufts where it is densest, nacreous chips where it
 * thins. Every one stands for matter that is there (lib/residueField.js, the pool as drawn): a cell holds a few
 * candidates fixed to its place, each appearing only once the matter there passes its own threshold and growing
 * with it, and shrinking away as the matter is taken up. Which forms a place takes leans by region (lumps in one,
 * tufts in another), so places differ. Nothing here is matter of its own, and nothing here grows by itself.
 *
 * Drawn within `reach` of the visitor; read again as the matter changes (at most every `every` s) or the visitor
 * moves `move`.
 */
export const ACCRETION = {
  reach: 13,
  every: 0.25,
  move: 0.8,
  lump: { per: 6, from: 0.42, step: 0.08, size: [0.012, 0.034], cap: 1200, variants: [11, 23, 37] },
  tuft: { per: 4, from: 0.34, step: 0.11, size: [0.01, 0.022], cap: 1200, variants: [5, 9] },
  flake: { per: 5, from: 0.12, step: 0.08, size: [0.003, 0.009], cap: 3600, variants: [3, 7] },
}

const KINDS = ['lump', 'tuft', 'flake']
const PALETTE = {
  lump: ['#E6DFE8', '#DAD4E7', '#E5D3DB', '#EDE9F0'],
  tuft: ['#EEEAF2', '#E2DCE7', '#E8E2EA'],
  flake: ['#E3DDE7', '#D3D1E4', '#DDD3D8'],
}

const hash = (a, b, c) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function valueNoise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(xi, yi, 91)
  const b = hash(xi + 1, yi, 91)
  const c = hash(xi, yi + 1, 91)
  const d = hash(xi + 1, yi + 1, 91)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

export default function ResidueAccretions({ field, world, waterLine, light = null, visible = true }) {
  const material = useMemo(() => createAccretionMaterial({ light }), [light])
  const meshes = useMemo(() => {
    const out = {}
    for (const kind of KINDS) {
      const K = ACCRETION[kind]
      const make = kind === 'lump' ? lumpGeometry : kind === 'tuft' ? tuftGeometry : flakeGeometry
      out[kind] = K.variants.map((seed) => {
        const cap = Math.ceil(K.cap / K.variants.length)
        const mesh = new THREE.InstancedMesh(make(seed), material, cap)
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)
        mesh.count = 0
        mesh.frustumCulled = false
        mesh.name = `residue-${kind}`
        return mesh
      })
    }
    return out
  }, [material])
  useEffect(
    () => () => {
      material.dispose()
      for (const kind of KINDS) for (const mesh of meshes[kind]) mesh.geometry.dispose()
    },
    [material, meshes],
  )
  const palette = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, PALETTE[k].map((h) => new THREE.Color(h))])), [])
  const state = useRef({ version: -1, at: -1, eye: null, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color() })

  const place = (eye) => {
    const st = state.current
    const { res } = field
    const [u0, v0] = world.toUV(0, 0)
    const [u1, v1] = world.toUV(1, 1)
    const du = u1 - u0
    const dv = v1 - v0
    const cellX = 1 / (res * du)
    const [L0, L1] = SEDIMENT.accretion.levels
    const R2 = ACCRETION.reach * ACCRETION.reach
    const counts = Object.fromEntries(KINDS.map((k) => [k, meshes[k].map(() => 0)]))
    for (const c of field.active) {
      const i = c % res
      const j = (c - i) / res
      const x = ((i + 0.5) / res - u0) / du
      const z = ((j + 0.5) / res - v0) / dv
      if ((x - eye.x) ** 2 + (z - eye.z) ** 2 > R2) continue
      const phi = Math.min(1, Math.max(0, (Math.log10(field.amount[c]) - L0) / (L1 - L0)))
      if (phi < 0.12) continue
      // Lumps lean to one kind of region, tufts to another.
      const habit = smooth(0.3, 0.7, valueNoise(x * 0.45 + 3.1, z * 0.45 + 7.7))
      for (let kk = 0; kk < KINDS.length; kk++) {
        const kind = KINDS[kk]
        const K = ACCRETION[kind]
        const lean = kind === 'lump' ? habit : kind === 'tuft' ? 1 - habit : 1
        for (let k = 0; k < K.per; k++) {
          const th = K.from + K.step * k + 0.08 * hash(c, kk, k)
          if (phi <= th) break
          if (hash(c, kk, k + 17) > 0.25 + 0.75 * lean) continue
          const size = (K.size[0] + (K.size[1] - K.size[0]) * hash(c, kk, k + 31)) * smooth(th, th + 0.1, phi) * (0.7 + 0.5 * phi) * (kind === 'lump' ? 1 - 0.18 * k : 1)
          if (size < 0.0015) continue
          const variant = Math.floor(hash(c, kk, k + 43) * meshes[kind].length)
          const mesh = meshes[kind][variant]
          const n = counts[kind][variant]
          if (n >= mesh.instanceMatrix.count) continue
          // Lumps gather into one aggregate in a cell, about a point of its own, the first the largest.
          const gather = kind === 'lump'
          const ox = gather ? (hash(c, kk, 101) - 0.5) * 0.6 * cellX + (hash(c, kk, k + 59) - 0.5) * size * 2.4 : (hash(c, kk, k + 59) - 0.5) * cellX
          const oz = gather ? (hash(c, kk, 103) - 0.5) * 0.6 * cellX + (hash(c, kk, k + 61) - 0.5) * size * 2.4 : (hash(c, kk, k + 61) - 0.5) * cellX
          const px = x + ox
          const pz = z + oz
          const u = u0 + px * du
          const v = v0 + pz * dv
          // Standing in the thin layer (which lies RESIDUE.lift above the ground), not under it.
          const y = Math.max(world.groundY(u, v), world.waterY - 0.6) + RESIDUE.lift + (kind === 'flake' ? 0.001 : kind === 'lump' ? -0.001 : -0.002)
          const tilt = kind === 'flake' ? 0.25 : kind === 'tuft' ? 0.15 : 0.08
          st.e.set((hash(c, kk, k + 71) - 0.5) * tilt, hash(c, kk, k + 73) * Math.PI * 2, (hash(c, kk, k + 79) - 0.5) * tilt)
          st.q.setFromEuler(st.e)
          st.s.set(size, size * (kind === 'lump' ? 0.8 + 0.4 * hash(c, kk, k + 83) : 1), size)
          st.p.set(px, y, pz)
          st.m.compose(st.p, st.q, st.s)
          mesh.setMatrixAt(n, st.m)
          const pal = palette[kind]
          st.c.copy(pal[Math.floor(hash(c, kk, k + 89) * pal.length)]).multiplyScalar(0.96 + 0.08 * hash(c, kk, k + 97))
          mesh.setColorAt(n, st.c)
          counts[kind][variant] = n + 1
        }
      }
    }
    for (const kind of KINDS) {
      meshes[kind].forEach((mesh, v) => {
        mesh.count = counts[kind][v]
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      })
    }
  }

  useFrame((s) => {
    material.uniforms.uWaterY.value = waterLine.current
    const st = state.current
    const now = s.clock.elapsedTime
    const eye = s.camera.position
    const moved = st.eye ? st.eye.distanceTo(eye) : Infinity
    if ((field.version !== st.version && now - st.at >= ACCRETION.every) || moved > ACCRETION.move) {
      st.version = field.version
      st.at = now
      st.eye = eye.clone()
      place(eye)
    }
  })

  return (
    <group visible={visible}>
      {KINDS.flatMap((kind) => meshes[kind].map((mesh) => <primitive key={mesh.uuid} object={mesh} />))}
    </group>
  )
}
