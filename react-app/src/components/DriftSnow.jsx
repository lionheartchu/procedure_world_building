import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FLOC_FRAGMENT, FLOC_VERTEX } from './SnowFilms'

/**
 * Study 42b (`filmTrack: 'drift'`, M5M2; docs/42-mutual-support.md §5): a lifecycle's films drawn as marine snow that
 * keeps changing, not as a few objects carried together. One simulated film is a loose, uneven scatter of fine
 * particles (a soft speck each, a pixel or a few across) and one or two larger remnants of tissue, all of it the
 * film's own matter: where the film is, is where its scatter is centred, and nothing more is drawn than it carries.
 *
 *   - detachment   it leaves its resident as one small tight scatter
 *   - dispersion   it spreads unevenly as it goes, as a few clumps drifting apart and each loosening, so its shape
 *                  keeps changing
 *   - drift        the wind draws it out: the lighter specks run ahead along the air, the heavier lag, and each
 *                  sinks at its own pace, so nothing falls together
 *   - settling     once the film has come down (the simulation's settling), each speck still aloft comes down at
 *                  its own speed, so they land one by one over the next while and over a wider patch
 *   - incorporation  a landed speck takes on the ground's own colour, softens and is gone into it over a quarter of
 *                  a minute or so; a remnant lies flat and is taken in from its thin parts. What is left is the
 *                  residue the ground already shows
 * No outline is lit; nothing glows, sparkles or rises. A few specks and the fuller remnants keep a faint beige while
 * the matter is passing (as the warm accent is kept to matter in transit).
 */
export const DRIFT = {
  /** Fine specks per film; their radius (m), by the square of a hash so few are larger; drawn at least/most (px). */
  specks: 56,
  size: [0.0025, 0.011],
  px: [1.1, 6],
  /** Larger remnants of tissue per film, and their radius (m). */
  remnants: 2,
  remnant: [0.018, 0.04],
  /** Clumps a film breaks into. */
  clumps: 4,
  /** How far it has spread (m): at first, and growing with the square root of its time aloft; at most. */
  spread: [0.025, 0.06, 0.55],
  /** Each speck's share of the wind (drawn out along it over the film's way), and its own sinking (m/s, ±). */
  wind: [0.72, 1.28],
  stretch: 0.35,
  sink: [-0.004, 0.012],
  /** Settled: how fast the specks still aloft come down (m/s), and how long a landed one takes to be taken in (s). */
  fall: [0.018, 0.07],
  taken: [12, 22],
  /** Share of specks with a faint beige while passing, and how much of it a remnant's core keeps (more read as glowing debris). */
  warm: 0.08,
  remnantWarm: 0.45,
  /** Near and far fades (m). */
  near: [0.3, 0.8],
  far: [22, 34],
  pale: [0.94, 0.93, 0.98],
  grey: [0.79, 0.77, 0.87],
  beige: [0.93, 0.87, 0.78],
  ground: [0.72, 0.7, 0.85],
}

const SPECK_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute vec3 aLook; // opacity, warm, taken by the ground (0..1)
  uniform float uScale;
  uniform vec2 uPx;
  varying vec3 vLook;
  varying float vSoft;
  void main() {
    vec4 mv = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = 2.0 * aSize * uScale / max(-mv.z, 1e-3);
    float s = clamp(px, uPx.x, uPx.y);
    gl_PointSize = s * (1.0 + 0.6 * aLook.z);
    // Under its least size it is drawn fainter instead, so a far speck does not grow.
    vLook = vec3(aLook.x * min(1.0, px / uPx.x), aLook.y, aLook.z);
    vSoft = aLook.z;
  }
`

const SPECK_FRAGMENT = /* glsl */ `
  uniform vec3 uPale;
  uniform vec3 uGrey;
  uniform vec3 uBeige;
  uniform vec3 uGround;
  varying vec3 vLook;
  varying float vSoft;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    // A soft speck, softer still as the ground takes it.
    float a = exp(-r2 * mix(3.2, 1.6, vSoft)) * (1.0 - r2) * vLook.x;
    if (a < 0.003) discard;
    vec3 col = mix(uGrey, uPale, 0.6 + 0.4 * (1.0 - r2));
    col = mix(col, uBeige, vLook.y * 0.5);
    col = mix(col, uGround, vLook.z);
    gl_FragColor = vec4(col * a, a);
  }
`

const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const lerp = (a, b, k) => a + (b - a) * k

/** The marine snow of a lifecycle's films (LifecycleLayer `filmTrack: 'drift'`), at most `films` films at once. */
export default function DriftSnow({ lifecycle, films = 16 }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const D = DRIFT
  const made = useMemo(() => {
    const nS = films * D.specks
    const sg = new THREE.BufferGeometry()
    const attr = (g, k, n, count) => {
      const a = new THREE.BufferAttribute(new Float32Array(count * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute(k, a)
      return a
    }
    attr(sg, 'position', 3, nS)
    attr(sg, 'aSize', 1, nS)
    attr(sg, 'aLook', 3, nS)
    sg.setDrawRange(0, 0)
    const col = (c) => new THREE.Vector3(...c)
    const sm = new THREE.ShaderMaterial({
      vertexShader: SPECK_VERTEX,
      fragmentShader: SPECK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uScale: { value: 1000 },
        uPx: { value: new THREE.Vector2(...D.px) },
        uPale: { value: col(D.pale) },
        uGrey: { value: col(D.grey) },
        uBeige: { value: col(D.beige) },
        uGround: { value: col(D.ground) },
      },
    })
    const specks = new THREE.Points(sg, sm)
    specks.frustumCulled = false
    specks.name = 'lifecycle-drift-specks'
    // The remnants: the floc's ragged, flocculent tissue (SnowFilms), a couple per film.
    const nR = films * D.remnants
    const rg = new THREE.InstancedBufferGeometry()
    rg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    rg.setIndex([0, 1, 2, 0, 2, 3])
    for (const [k, n] of [['aCenter', 3], ['aShape', 4], ['aAxis', 3], ['aState', 3]]) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(nR * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      rg.setAttribute(k, a)
    }
    rg.instanceCount = 0
    const seen = (c) => new THREE.Color(...c)
    const rm = new THREE.ShaderMaterial({
      vertexShader: FLOC_VERTEX,
      fragmentShader: FLOC_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uPale: { value: seen(D.pale) }, uGrey: { value: seen(D.grey) }, uBeige: { value: seen(D.beige) } }]),
    })
    const remnants = new THREE.Mesh(rg, rm)
    remnants.frustumCulled = false
    remnants.name = 'lifecycle-drift-remnants'
    return { specks, remnants, origin: new Map() }
  }, [films, D])
  useEffect(
    () => () => {
      for (const m of [made.specks, made.remnants]) {
        m.geometry.dispose()
        m.material.dispose()
      }
    },
    [made],
  )
  const v = useMemo(() => ({ p: new THREE.Vector3(), w: [1, 0] }), [])

  useFrame(() => {
    const k = lifecycle.between
    const clear = D.taken[1] + 0.6 / D.fall[0]
    const shown = lifecycle.films.filter((f) => f.state === 'flight' || (f.state === 'settled' && f.age - f.settledAt < clear)).slice(-films)
    const S = made.specks.geometry.attributes
    const R = made.remnants.geometry.attributes
    let i = 0
    let r = 0
    for (const f of shown) {
      const w = f.was
      v.p.set(w ? w[0] + (f.p[0] - w[0]) * k : f.p[0], w ? w[1] + (f.p[1] - w[1]) * k : f.p[1], w ? w[2] + (f.p[2] - w[2]) * k : f.p[2])
      // Where it left (first seen), and the way the air takes it.
      let o = made.origin.get(f)
      if (!o) made.origin.set(f, (o = [v.p.x, v.p.z]))
      const settled = f.state === 'settled'
      const aloft = settled ? f.settledAt : f.age
      const since = settled ? f.age - f.settledAt : 0
      if (!settled && Math.hypot(f.v[0], f.v[2]) > 1e-4) {
        const m = Math.hypot(f.v[0], f.v[2])
        v.w = [f.v[0] / m, f.v[2] / m]
      }
      const way = Math.hypot(v.p.x - o[0], v.p.z - o[1])
      const spread = Math.min(D.spread[2], D.spread[0] + D.spread[1] * Math.sqrt(aloft))
      const dist = v.p.distanceTo(camera.position)
      const seenAt = smooth(D.near[0], D.near[1], dist) * (1 - smooth(D.far[0], D.far[1], dist))
      const leaving = smooth(0, 1.2, f.age)
      const warmth = settled ? Math.max(0, 1 - since / 6) : smooth(0, 1, f.age)
      const floor = lifecycle.groundAt(v.p.x, v.p.z)
      const place = (j, heavy) => {
        // Its clump, drifting off from the film's middle; and it, loosening about its clump, wandering.
        const c = Math.floor(hash(f.seed, 200 + j) * D.clumps)
        const cx = (hash(f.seed, 10 + c) - 0.5) * 1.8
        const cy = (hash(f.seed, 20 + c) - 0.5) * 0.7
        const cz = (hash(f.seed, 30 + c) - 0.5) * 1.8
        const a1 = 6.2832 * hash(f.seed, 300 + j)
        const a2 = 6.2832 * hash(f.seed, 400 + j)
        const a3 = 6.2832 * hash(f.seed, 500 + j)
        const loose = 0.55 * spread
        // (Its wandering stops where it was when the film came down.)
        const T = settled ? f.settledAt : f.age
        let x = cx * spread + loose * Math.sin(0.45 * T + a1)
        let y = cy * spread + 0.6 * loose * Math.sin(0.38 * T + a2)
        let z = cz * spread + loose * Math.sin(0.41 * T + a3)
        // Drawn out along the air by its share of the wind; sinking at its own pace.
        const ratio = lerp(D.wind[0], D.wind[1], hash(f.seed, 600 + j))
        const along = (ratio - 1) * way * D.stretch
        x += v.w[0] * along
        z += v.w[1] * along
        y -= lerp(D.sink[0], D.sink[1], hash(f.seed, 700 + j)) * (heavy ? 1.6 : 1) * aloft
        let X = v.p.x + x
        let Z = v.p.z + z
        const ground = floor + 0.004
        let Y = Math.max(ground, v.p.y + y)
        // Down, each at its own speed, once the film has settled; and how far the ground has taken it in.
        let landed = Y <= ground + 1e-4 ? 0 : -1
        if (settled) {
          const fall = lerp(D.fall[0], D.fall[1], hash(f.seed, 800 + j)) * (heavy ? 1.4 : 1)
          const above = Y - ground
          const down = above / fall
          Y = Math.max(ground, Y - fall * since)
          X += v.w[0] * 0.02 * Math.min(since, down) * ratio
          Z += v.w[1] * 0.02 * Math.min(since, down) * ratio
          landed = since >= down ? since - down : -1
        }
        const takenIn = landed < 0 ? 0 : smooth(0, lerp(D.taken[0], D.taken[1], hash(f.seed, 900 + j)), landed)
        return [X, Y, Z, takenIn]
      }
      for (let j = 0; j < D.specks && i < made.specks.geometry.attributes.position.count; j++) {
        const [X, Y, Z, takenIn] = place(j, false)
        S.position.setXYZ(i, X, Y, Z)
        S.aSize.setX(i, lerp(D.size[0], D.size[1], hash(f.seed, 1000 + j) ** 2))
        const alpha = (0.55 + 0.45 * hash(f.seed, 1100 + j)) * leaving * seenAt * (1 - takenIn)
        S.aLook.setXYZ(i, alpha, hash(f.seed, 1200 + j) < D.warm ? warmth : 0, takenIn)
        i++
      }
      for (let j = 0; j < D.remnants && r < D.remnants * films; j++) {
        const [X, Y, Z, takenIn] = place(D.specks + j, true)
        const yaw = f.seed * 2.4 + j * 1.9 + 0.5 * Math.sin(0.2 * (settled ? f.settledAt : f.age) + j)
        const tilt = settled ? 0 : 0.6 * Math.sin(0.31 * f.age + j * 2.3)
        R.aCenter.setXYZ(r, X, Y, Z)
        R.aShape.setXYZW(r, lerp(D.remnant[0], D.remnant[1], hash(f.seed, 1300 + j)), 1.3 + 0.9 * hash(f.seed, 1400 + j), hash(f.seed, 1500 + j) * 10, warmth * D.remnantWarm)
        R.aAxis.setXYZ(r, Math.cos(yaw) * Math.cos(tilt), Math.sin(tilt), Math.sin(yaw) * Math.cos(tilt))
        const lying = takenIn > 0 ? smooth(0, 0.15, takenIn) : 0
        R.aState.setXYZ(r, leaving * seenAt, lying, takenIn)
        r++
      }
    }
    made.specks.geometry.setDrawRange(0, i)
    made.remnants.geometry.instanceCount = r
    for (const a of [S.position, S.aSize, S.aLook, R.aCenter, R.aShape, R.aAxis, R.aState]) a.needsUpdate = true
    made.specks.material.uniforms.uScale.value = camera.projectionMatrix.elements[5] * size.height * 0.5 * dpr
    // Forget where films left once they are gone.
    if (made.origin.size > films * 4) for (const key of made.origin.keys()) if (!shown.includes(key)) made.origin.delete(key)
  })

  return (
    <>
      <primitive object={made.specks} renderOrder={6} />
      <primitive object={made.remnants} renderOrder={6} />
    </>
  )
}
