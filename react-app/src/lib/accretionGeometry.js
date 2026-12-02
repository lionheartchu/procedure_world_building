import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * A02, organic mineral accretion: the small solid forms the ground's matter takes where it is dense
 * (components/ResidueAccretions.jsx), each built once, at unit size, base at y = 0, partly below it.
 *   lump    a botryoidal accretion: rounded lobes of two sizes fused into one body (a smooth union, not separate
 *           balls), low and partly sunk
 *   tuft    coralloid: a few fine, knobbled branches from one foot, some forking
 *   flake   a nacreous chip with a real, slight thickness and an uneven edge
 */

/** A small seeded random (mulberry32). */
export function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAU = Math.PI * 2
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

export function lumpGeometry(seed) {
  const r = seeded(seed)
  const lobes = [{ c: [0, 0, 0], r: 0.25 }]
  const n = 5 + Math.floor(r() * 4)
  for (let k = 0; k < n; k++) {
    const az = r() * TAU
    const el = 0.15 + r() * 1.1
    const d = 0.28 + r() * 0.3
    lobes.push({ c: [Math.cos(az) * Math.cos(el) * d, Math.sin(el) * d * 0.8, Math.sin(az) * Math.cos(el) * d], r: 0.18 + r() * 0.16 })
  }
  // Smaller lobes on the larger ones: the second scale.
  const m = 6 + Math.floor(r() * 6)
  for (let k = 0; k < m; k++) {
    const host = lobes[1 + Math.floor(r() * n)]
    const az = r() * TAU
    const el = r() * 1.3 - 0.1
    const dir = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]
    lobes.push({ c: host.c.map((v, i) => v + dir[i] * host.r * 0.75), r: host.r * (0.35 + r() * 0.2) })
  }
  const g = new THREE.IcosahedronGeometry(1, 3)
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  const P = g.attributes.position
  const K = 26
  const ph = [r() * TAU, r() * TAU, r() * TAU]
  let reach = 0
  for (let i = 0; i < P.count; i++) {
    const d = norm([P.getX(i), P.getY(i), P.getZ(i)])
    // Along this direction, where the fused body ends: a smooth union of the lobes' far surfaces.
    let sum = 0
    for (const L of lobes) {
      const b = d[0] * L.c[0] + d[1] * L.c[1] + d[2] * L.c[2]
      const disc = b * b - (L.c[0] ** 2 + L.c[1] ** 2 + L.c[2] ** 2) + L.r * L.r
      if (disc > 0) sum += Math.exp(K * (b + Math.sqrt(disc)))
    }
    let R = Math.log(sum) / K
    R *= 1 + 0.025 * (Math.sin(13 * d[0] + ph[0]) * Math.sin(11 * d[2] + ph[1]) + Math.sin(9 * d[1] + ph[2]))
    const x = d[0] * R
    const z = d[2] * R
    reach = Math.max(reach, Math.hypot(x, z))
    P.setXYZ(i, x, d[1] * R * 0.78, z)
  }
  for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) / reach, (P.getY(i) - 0.06) / reach, P.getZ(i) / reach)
  const out = mergeVertices(g)
  out.computeVertexNormals()
  g.dispose()
  return out
}

export function tuftGeometry(seed) {
  const r = seeded(seed)
  const pos = []
  const idx = []
  const SIDES = 5
  const tube = (base, dir, len, r0, bend, segs, phase) => {
    const pts = []
    for (let s = 0; s <= segs; s++) {
      const t = s / segs
      pts.push([base[0] + dir[0] * len * t + bend[0] * t * t, base[1] + dir[1] * len * t + bend[1] * t * t, base[2] + dir[2] * len * t + bend[2] * t * t])
    }
    let prev = -1
    for (let s = 0; s <= segs; s++) {
      const t = s / segs
      const T = norm(sub(pts[Math.min(segs, s + 1)], pts[Math.max(0, s - 1)]))
      const U = norm(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
      const W = cross(T, U)
      // Tapering, with knobs along it.
      const rad = r0 * (1 - 0.5 * t) * (1 + 0.25 * Math.sin(s * 2.3 + phase))
      const ring = pos.length / 3
      for (let k = 0; k < SIDES; k++) {
        const th = (k / SIDES) * TAU + phase
        const c = Math.cos(th)
        const sn = Math.sin(th)
        pos.push(pts[s][0] + (U[0] * c + W[0] * sn) * rad, pts[s][1] + (U[1] * c + W[1] * sn) * rad, pts[s][2] + (U[2] * c + W[2] * sn) * rad)
      }
      if (prev >= 0) {
        for (let k = 0; k < SIDES; k++) {
          const a0 = prev + k
          const a1 = prev + ((k + 1) % SIDES)
          const b0 = ring + k
          const b1 = ring + ((k + 1) % SIDES)
          idx.push(a0, a1, b0, a1, b1, b0)
        }
      }
      prev = ring
    }
    // A rounded tip.
    const last = pts[segs]
    const T = norm(sub(pts[segs], pts[segs - 1]))
    const tip = pos.length / 3
    const k0 = r0 * 0.5 * 1.1
    pos.push(last[0] + T[0] * k0, last[1] + T[1] * k0, last[2] + T[2] * k0)
    for (let k = 0; k < SIDES; k++) idx.push(prev + k, prev + ((k + 1) % SIDES), tip)
    return pts
  }
  const n = 5 + Math.floor(r() * 4)
  for (let b = 0; b < n; b++) {
    const az = r() * TAU
    const tilt = 0.15 + r() * 0.8
    const dir = [Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az)]
    const base = [Math.cos(az) * 0.2 * r(), -0.08, Math.sin(az) * 0.2 * r()]
    const len = 0.35 + r() * 0.35
    const r0 = 0.12 + r() * 0.06
    const pts = tube(base, dir, len, r0, [(r() - 0.5) * 0.3, -0.1 * r(), (r() - 0.5) * 0.3], 4, r() * TAU)
    if (r() < 0.6) {
      const az2 = az + (r() - 0.5) * 2
      const tilt2 = tilt + 0.3 + r() * 0.4
      tube(pts[2], [Math.sin(tilt2) * Math.cos(az2), Math.cos(tilt2), Math.sin(tilt2) * Math.sin(az2)], len * (0.35 + r() * 0.25), r0 * 0.6, [0, -0.04, 0], 3, r() * TAU)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function flakeGeometry(seed) {
  const r = seeded(seed)
  const N = 7 + Math.floor(r() * 3)
  const pos = [0, 0.07, 0]
  const rim = []
  for (let k = 0; k < N; k++) {
    const a = ((k + (r() - 0.5) * 0.5) / N) * TAU
    const rad = 0.55 + 0.45 * r()
    rim.push([Math.cos(a) * rad, 0.02 + 0.05 * r(), Math.sin(a) * rad])
  }
  for (const p of rim) pos.push(...p)
  // Its edge has a slight thickness: a skirt down to the ground.
  for (const p of rim) pos.push(p[0] * 1.02, -0.04, p[2] * 1.02)
  const idx = []
  for (let k = 0; k < N; k++) {
    const a = 1 + k
    const b = 1 + ((k + 1) % N)
    idx.push(0, b, a)
    idx.push(a, b, a + N, b, b + N, a + N)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
