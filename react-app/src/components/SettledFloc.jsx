import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createFlocMaterial } from './FlocSnow'

/**
 * A02 (after the material study): the ground's shared matter, A's and B's alike (lib/residueField.js), drawn as
 * marine snow come to rest, in the floc's own parts and material (FlocSnow): fine grains, fibres (chains of fine
 * beads) and, where it is dense, small pieces of its binding tissue.
 *
 * Loose matter is the default: sparse grains and a fibre or two in small groups, each group laid its own way, with
 * bare ground between them. Where more lies there are more and larger groups, more fibres and fuller grains; where it
 * is dense, a group is partly bound: a small piece of binding holds its grains together. Nothing is a continuous
 * film. Each part is partly passed into the ground (FlocSnow's own `passed`: duller, sunk toward the ground's tone,
 * a little spread), so it reads settled, not airborne; and none carries the floc's bright centre.
 *
 * Every group stands for matter that is there: a cell holding matter has its groups fixed to its place, each present
 * only once the amount passes its own threshold, sized by it, and gone as it is taken up. Read again as the matter
 * changes (at most every `every` s) or the visitor moves `move`, within `reach` of the visitor, nearest first.
 */
export const SETTLED = {
  reach: 12,
  every: 0.3,
  move: 1,
  levels: [-4.5, -1.8],
  cap: 160000,
  // Groups a cell can hold, and the matter (phi) at which the first appears.
  groups: 6,
  from: 0.06,
  // A group's length (units), its grains, a grain's radius, a fibre's length, a bead's radius and spacing.
  span: [0.015, 0.07],
  grains: [3, 22],
  grain: [0.001, 0.0038],
  fibre: [0.022, 0.075],
  bead: [0.0003, 0.00055],
  pitch: 0.0014,
  // Where binding begins (phi), and a piece's radius.
  bind: 0.45,
  binding: [0.008, 0.024],
}

const hash = (a, b, c) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
const lerp = (a, b, k) => a + (b - a) * k
function valueNoise(x, y, s) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(xi, yi, s)
  const b = hash(xi + 1, yi, s)
  const c = hash(xi, yi + 1, s)
  const d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

// `options` overrides SETTLED (A02's patches use it for a few accents close by, where the matter is dense).
export default function SettledFloc({ field, world, visible = true, options = null }) {
  const S = useMemo(() => ({ ...SETTLED, ...options }), [options])
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const made = useMemo(() => {
    const n = S.cap
    const geometry = new THREE.BufferGeometry()
    const arrays = {}
    for (const [k, w] of [['position', 3], ['aSize', 1], ['aLook', 4], ['aTone', 4], ['aAxis', 4]]) {
      arrays[k] = new Float32Array(n * w)
      const a = new THREE.BufferAttribute(arrays[k], w)
      a.setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute(k, a)
    }
    geometry.setDrawRange(0, 0)
    const points = new THREE.Points(geometry, createFlocMaterial())
    points.frustumCulled = false
    // After the colony's ground skin (−2 with `groundFirst`), before what stands on the ground.
    points.renderOrder = -1
    points.name = 'residue-settled-floc'
    return { points, arrays }
  }, [S.cap])
  useEffect(
    () => () => {
      made.points.geometry.dispose()
      made.points.material.dispose()
    },
    [made],
  )
  const state = useRef({ version: -1, at: -1, eye: null })

  const place = (eye) => {
    const { res } = field
    const [u0, v0] = world.toUV(0, 0)
    const [u1, v1] = world.toUV(1, 1)
    const du = u1 - u0
    const dv = v1 - v0
    const cellX = 1 / (res * du)
    const ground = (x, z) => Math.max(world.groundY(u0 + x * du, v0 + z * dv), world.waterY - 0.6)
    const { position, aSize, aLook, aTone, aAxis } = made.arrays
    let n = 0
    const put = (x, y, z, r, look, tone, axis) => {
      if (n >= S.cap) return false
      position[n * 3] = x
      position[n * 3 + 1] = y
      position[n * 3 + 2] = z
      aSize[n] = r
      aLook.set(look, n * 4)
      aTone.set(tone, n * 4)
      aAxis.set(axis, n * 4)
      n++
      return true
    }
    const NONE = [0, 1, 0, 1]
    const LYING = [0, 1, 0, 1]
    // Nearest cells first, so what is cut by the cap is far.
    const cells = []
    const R2 = S.reach * S.reach
    for (const c of field.active) {
      const i = c % res
      const j = (c - i) / res
      const x = ((i + 0.5) / res - u0) / du
      const z = ((j + 0.5) / res - v0) / dv
      const d2 = (x - eye.x) ** 2 + (z - eye.z) ** 2
      if (d2 <= R2) cells.push([d2, c, x, z])
    }
    cells.sort((a, b) => a[0] - b[0])
    for (const [, c, x, z] of cells) {
      const phi = Math.min(1, Math.max(0, (Math.log10(field.amount[c]) - S.levels[0]) / (S.levels[1] - S.levels[0])))
      if (phi < S.from) continue
      // Places differ: how thickly groups gather, and which way the matter was laid.
      const gather = valueNoise(x * 3, z * 3, 5)
      const laid = valueNoise(x * 0.7, z * 0.7, 9) * Math.PI * 2
      for (let g = 0; g < S.groups; g++) {
        const th = S.from + (g / S.groups) * 0.7 * (1.3 - 0.7 * gather) + 0.08 * hash(c, g, 1)
        if (phi <= th) break
        const grow = Math.min(1, (phi - th) / 0.15)
        // Where it is dense, a cell's groups draw together into one larger, partly bound gathering.
        const pull = Math.min(1, Math.max(0, (phi - 0.6) * 1.5))
        const cx = x + lerp((hash(c, g, 2) - 0.5) * cellX, (hash(c, 0, 900) - 0.5) * 0.5 * cellX, pull)
        const cz = z + lerp((hash(c, g, 3) - 0.5) * cellX, (hash(c, 0, 901) - 0.5) * 0.5 * cellX, pull)
        const a = laid + (hash(c, g, 4) - 0.5) * 1.1
        const ca = Math.cos(a)
        const sa = Math.sin(a)
        const span = lerp(S.span[0], S.span[1], phi) * (0.6 + 0.8 * hash(c, g, 5)) * (0.6 + 0.4 * grow)
        // Grains, gathered toward the group's middle, along its way.
        const ng = Math.round(lerp(S.grains[0], S.grains[1], phi) * (0.6 + 0.8 * hash(c, g, 6)) * grow)
        for (let k = 0; k < ng; k++) {
          const along = (hash(c, g, 10 + k) + hash(c, g, 40 + k) - 1) * span * 0.6
          const across = (hash(c, g, 70 + k) + hash(c, g, 100 + k) - 1) * span * 0.16
          const px = cx + ca * along - sa * across
          const pz = cz + sa * along + ca * across
          const r = lerp(S.grain[0], S.grain[1], hash(c, g, 130 + k) ** 2) * (0.8 + 0.4 * phi)
          const fuller = hash(c, g, 160 + k) < 0.25 + 0.4 * phi ? 1 : 0
          if (!put(px, ground(px, pz) + r * 0.5, pz, r, [0.72 + 0.23 * hash(c, g, 190 + k), 0, 0.15 + 0.2 * hash(c, g, 220 + k), fuller], [0.72, 0, 0, 0.6], NONE)) break
        }
        // A fibre or two, laid near the group's way, gently bent: chains of fine beads.
        const nf = hash(c, g, 250) < 0.2 + 0.55 * phi ? (phi > 0.6 && hash(c, g, 251) < 0.5 ? 2 : 1) : 0
        for (let f = 0; f < nf; f++) {
          const L = lerp(S.fibre[0], S.fibre[1], hash(c, g, 260 + f)) * (0.7 + 0.5 * phi)
          const fa = a + (hash(c, g, 270 + f) - 0.5) * 0.7
          const bend = (hash(c, g, 280 + f) - 0.5) * 2.2
          const br = lerp(S.bead[0], S.bead[1], hash(c, g, 290 + f))
          const nb = Math.ceil(L / S.pitch)
          const ox = cx + (hash(c, g, 300 + f) - 0.5) * span * 0.5
          const oz = cz + (hash(c, g, 310 + f) - 0.5) * span * 0.5
          for (let b = 0; b <= nb; b++) {
            const t = b / nb - 0.5
            const ang = fa + bend * t
            const px = ox + Math.cos(ang) * t * L
            const pz = oz + Math.sin(ang) * t * L
            if (!put(px, ground(px, pz) + 0.0006, pz, br, [0.65, 3, 0.2, 0], [0.7, 0, 0, 0.5], NONE)) break
          }
        }
        // Where it is dense, the group is partly bound: a small piece of its binding tissue, lying.
        if (phi > S.bind && hash(c, g, 320) < (phi - S.bind) * 2.5) {
          const nbind = phi > 0.8 && hash(c, g, 321) < 0.5 ? 2 : 1
          for (let k = 0; k < nbind; k++) {
            const off = (k - (nbind - 1) / 2) * span * 0.45
            const px = cx + ca * off
            const pz = cz + sa * off
            const r = lerp(S.binding[0], S.binding[1], hash(c, g, 330 + k)) * (0.7 + 0.6 * phi)
            if (!put(px, ground(px, pz) + 0.0012, pz, r, [0.42 + 0.2 * hash(c, g, 340 + k), 1, 0.2, hash(c, g, 350 + k)], [0.85, 0, 0, 1], LYING)) break
          }
        }
      }
      if (n >= S.cap) break
    }
    const geo = made.points.geometry
    for (const k of ['position', 'aSize', 'aLook', 'aTone', 'aAxis']) geo.attributes[k].needsUpdate = true
    geo.setDrawRange(0, n)
  }

  useFrame((s) => {
    const U = made.points.material.uniforms
    U.uScale.value = camera.projectionMatrix.elements[5] * size.height * 0.5 * dpr
    const st = state.current
    const now = s.clock.elapsedTime
    const eye = camera.position
    const moved = st.eye ? st.eye.distanceTo(eye) : Infinity
    if ((field.version !== st.version && now - st.at >= S.every) || moved > S.move) {
      st.version = field.version
      st.at = now
      st.eye = eye.clone()
      place(eye)
    }
  })

  return <primitive object={made.points} visible={visible} />
}
