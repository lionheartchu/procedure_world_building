import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { airWaves } from '../lib/air'

/**
 * Study 42c (`cueAir: 'gusts'`, M5M3; docs/42-mutual-support.md §3d): a real cue passing reveals the air it is in,
 * for a while, where it is; otherwise the air is only its own faint wisps (AirWisps), as before.
 *
 * Where a puff of the commons' cue actually is (lib/morph.js: a need breathed out, a resident's films coming away),
 * short traces of air emerge at its leading edge, at heights from the ground to about the eye, as many as the event
 * matters (a need by its show, a release) and as long as it is fresh. Each moves with the air the cue is carried
 * in (`airWaves` at the commons' carriage), leaving a fading tail of where it has just been, so the way the air
 * goes can be read; it lives a few seconds and dissolves, as the puff's edge moves on past it. What appears, and
 * where, depends only on the cue, never on where the visitor looks or stands (within `reach`).
 *
 * Drawn at their size in the world, so nearer traces are fuller and further ones finer and fainter, softening into
 * the haze: depth reads as it does in air. Soft, translucent, gently iridescent: a need's air rose, a release's lilac
 * and ice. Nothing here is matter, and it changes nothing.
 */
export const GUSTS = {
  /**
   * Traces at once (a guard), points kept along each tail, and how often one is kept (s). (The air here moves 5–10 cm
   * a second: a tail of 3.6 s was a 0.2 m dash; about 7 s draws the way the air went.)
   */
  most: 420,
  tail: 14,
  every: 0.5,
  /** Puffs read at once, within `reach` (m) of the visitor, any direction; births per second for a fully-mattering one. */
  puffs: 10,
  reach: 36,
  rate: 5,
  /** Strength: a need (at least, then by its show) and a release; fading over (s). */
  need: 0.45,
  release: 0.7,
  fade: { need: 60, release: 35 },
  /** Born in the puff's leading half: `ahead` its radius before its middle (range), up to `across` to either side. */
  ahead: [0.05, 0.95],
  across: 0.8,
  /** At heights over the ground (m), mostly low; living (s); moving at a little more or less than the air (share). */
  height: [0.15, 1.7],
  life: [6, 10],
  pace: 0.15,
  /** Half its width at its head (m: in the world, so nearer is fuller); its least on screen (px), fainter below it. */
  width: [0.01, 0.024],
  minPx: 0.8,
  /** Where its colour starts on the cycle lilac (0), rose (1/3), ice (2/3): a need's rose, a release's ice and lilac. */
  hue: { need: [0.25, 0.38], release: [0.6, 0.98] },
  /** Opacity at its head; nearer than `near` (m) it fades; with distance it softens and quietens (m, e-folding). */
  alpha: [0.5, 0.8],
  near: [0.5, 1.4],
  far: 22,
}

const VERTEX = /* glsl */ `
  attribute vec3 aDir;
  attribute vec4 aLook; // opacity, half width (m), colour seed, along (0 head .. 1 tail)
  attribute float aSide;
  uniform float uViewH;
  uniform float uProj;
  uniform float uMinPx;
  varying vec4 vLook;
  varying float vSide;
  varying float vDist;
  varying float vFacing;
  void main() {
    vec3 p = position;
    vec3 toEye = cameraPosition - p;
    float dist = length(toEye);
    vec3 view = toEye / max(dist, 1e-4);
    vec3 t = normalize(aDir + 1e-6);
    vec3 across = normalize(cross(t, view) + 1e-6);
    float px = 2.0 * dist / (uProj * uViewH);
    // Its width in the world, so nearer is fuller; under about a pixel, drawn at a pixel and fainter instead.
    float w = aLook.y * (1.0 - 0.65 * aLook.w);
    float shown = max(w, uMinPx * px * 0.5);
    vLook = vec4(aLook.x * min(1.0, w / max(shown, 1e-6) * 1.6), aLook.y, aLook.z, aLook.w);
    vSide = aSide;
    vDist = dist;
    // (Running toward or away from the eye it is only a point, and reads as nothing of the air: let it go.)
    vFacing = 1.0 - smoothstep(0.55, 0.9, abs(dot(t, view)));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + across * aSide * shown, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec2 uNear;
  uniform float uFar;
  varying vec4 vLook;
  varying float vSide;
  varying float vDist;
  varying float vFacing;
  void main() {
    // Soft across, fullest at its middle; softer still further off.
    float soft = mix(0.15, 0.45, smoothstep(2.0, 14.0, vDist));
    float across = 1.0 - smoothstep(soft, 1.0, abs(vSide));
    // Full at its head, fading along its tail.
    float tail = pow(1.0 - vLook.w, 1.6);
    float seen = smoothstep(uNear.x, uNear.y, vDist) * exp(-vDist / uFar);
    float a = vLook.x * tail * across * seen * vFacing;
    if (a < 0.002) discard;
    // Gently iridescent, turning a little along it, on a cycle (lilac, rose, ice, back to lilac) so it never steps;
    // a little toward pearl, and toward the haze with distance.
    float k = fract(vLook.z + 0.12 * vLook.w) * 3.0;
    vec3 lilac = vec3(0.82, 0.75, 0.97);
    vec3 rose = vec3(0.95, 0.77, 0.92);
    vec3 ice = vec3(0.74, 0.88, 0.98);
    vec3 col = k < 1.0 ? mix(lilac, rose, k) : k < 2.0 ? mix(rose, ice, k - 1.0) : mix(ice, lilac, k - 2.0);
    // (Its tint kept: held back to pearl it was lost against the colonies' white sheets and the snow.)
    col = mix(vec3(0.92, 0.91, 0.98), col, 0.85);
    col = mix(col, vec3(0.84, 0.83, 0.93), smoothstep(6.0, 22.0, vDist) * 0.5);
    gl_FragColor = vec4(col * a, a);
  }
`

const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const lerp = (a, b, k) => a + (b - a) * k

export default function CueGusts({ commons, rules = GUSTS }) {
  const G = rules
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const state = useMemo(() => {
    const V = G.most * G.tail * 2
    const geo = new THREE.BufferGeometry()
    const attr = (k, n) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
      return a
    }
    attr('position', 3)
    attr('aDir', 3)
    attr('aLook', 4)
    const side = new Float32Array(V)
    for (let i = 0; i < V; i++) side[i] = i % 2 ? 1 : -1
    geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1))
    const index = []
    for (let k = 0; k < G.most; k++)
      for (let i = 0; i < G.tail - 1; i++) {
        const b = (k * G.tail + i) * 2
        index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
      }
    geo.setIndex(index)
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uViewH: { value: 1000 },
        uProj: { value: 1.7 },
        uMinPx: { value: G.minPx },
        uNear: { value: new THREE.Vector2(...G.near) },
        uFar: { value: G.far },
      },
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 7
    mesh.name = 'cue-gusts'
    const traces = Array.from({ length: G.most }, () => ({ alive: false, hist: new Float32Array(G.tail * 3), n: 0 }))
    return { mesh, traces, born: new Map(), count: 0, last: null }
  }, [G])
  useEffect(
    () => () => {
      state.mesh.geometry.dispose()
      state.mesh.material.dispose()
    },
    [state],
  )

  useFrame(() => {
    const K = commons.K
    const phi = commons.frac ?? 0
    const t = (commons.n - 1 + phi) * K.step
    const dt = state.last === null ? 0 : Math.min(0.1, Math.max(0, t - state.last))
    state.last = t
    const air = commons.air.current
    const controls = { drift: air.drift, curl: air.curl }
    const eye = [camera.position.x, camera.position.z]
    // The cue near the visitor, any direction: each puff as its event matters, and the way the air is taking it.
    const puffs = []
    for (const q of commons.drawn(phi)) {
      if (Math.hypot(q.x - eye[0], q.z - eye[1]) > G.reach + q.r) continue
      const need = q.p.kind === 'need'
      const w = (need ? G.need + (1 - G.need) * (q.p.show ?? 0.6) : G.release) * Math.exp(-q.age / (need ? G.fade.need : G.fade.release))
      if (w < 0.03) continue
      const ring = K.ring
      const k1 = ((commons.n % ring) + ring) % ring
      const k0 = ((Math.max(q.p.born, commons.n - 6) % ring) + ring) % ring
      let hx = q.p.xs[k1] - q.p.xs[k0]
      let hz = q.p.zs[k1] - q.p.zs[k0]
      const hl = Math.hypot(hx, hz)
      if (hl > 1e-6) {
        hx /= hl
        hz /= hl
      } else {
        const v = airWaves(q.x, commons.floorAt(q.x, q.z) + K.height, q.z, t, controls)
        const m = Math.hypot(v.vx, v.vz) || 1
        hx = v.vx / m
        hz = v.vz / m
      }
      puffs.push({ id: q.p.id, need, x: q.x, z: q.z, r: q.r, w, hx, hz })
    }
    puffs.sort((a, b) => b.w - a.w)
    puffs.length = Math.min(puffs.length, G.puffs)
    // Births at each puff's leading edge, as many as it matters.
    const free = []
    for (let k = 0; k < G.most; k++) if (!state.traces[k].alive) free.push(k)
    for (const q of puffs) {
      const acc = (state.born.get(q.id) ?? 0) + q.w * G.rate * dt
      let n = Math.floor(acc)
      state.born.set(q.id, acc - n)
      while (n-- > 0 && free.length) {
        const k = free.pop()
        const s = ++state.count * 0.618
        const ahead = lerp(G.ahead[0], G.ahead[1], hash(s, 1)) * q.r
        const side = (hash(s, 2) - 0.5) * 2 * G.across * q.r
        const x = q.x + q.hx * ahead - q.hz * side
        const z = q.z + q.hz * ahead + q.hx * side
        const T = state.traces[k]
        T.alive = true
        T.age = 0
        T.life = lerp(G.life[0], G.life[1], hash(s, 3))
        T.h = lerp(G.height[0], G.height[1], hash(s, 4) ** 1.5)
        T.pace = 1 + (hash(s, 5) - 0.5) * 2 * G.pace
        T.width = lerp(G.width[0], G.width[1], hash(s, 6))
        T.alpha = lerp(G.alpha[0], G.alpha[1], hash(s, 7)) * Math.min(1, 0.4 + q.w)
        const hue = q.need ? G.hue.need : G.hue.release
        T.seed = lerp(hue[0], hue[1], hash(s, 8))
        T.x = x
        T.z = z
        T.y = commons.floorAt(x, z) + T.h
        // Its tail begins where it is born.
        for (let i = 0; i < G.tail; i++) {
          T.hist[3 * i] = x
          T.hist[3 * i + 1] = T.y
          T.hist[3 * i + 2] = z
        }
        T.n = 1
        T.since = 0
      }
    }
    if (state.born.size > 200) for (const id of [...state.born.keys()]) if (!puffs.some((q) => q.id === id)) state.born.delete(id)
    // Each moves with the air the cue is carried in, keeping its recent path as a tail.
    const g = state.mesh.geometry
    const P = g.attributes.position.array
    const D = g.attributes.aDir.array
    const L = g.attributes.aLook.array
    for (let k = 0; k < G.most; k++) {
      const T = state.traces[k]
      const base = k * G.tail * 2
      if (T.alive) {
        T.age += dt
        if (T.age > T.life) T.alive = false
      }
      if (!T.alive) {
        for (let i = 0; i < G.tail * 2; i++) L[(base + i) * 4] = 0
        continue
      }
      if (dt > 0) {
        const floor = commons.floorAt(T.x, T.z)
        const v = airWaves(T.x, floor + T.h, T.z, t, controls)
        T.x += v.vx * K.carry * T.pace * dt
        T.z += v.vz * K.carry * T.pace * dt
        // (Level at its own height: a bob up and down, seen end-on where the air ran toward the visitor, drew it as a
        // short upright dash, like rain.)
        T.y = floor + T.h
        T.since += dt
        if (T.since >= G.every) {
          T.since = 0
          T.hist.copyWithin(3, 0, (G.tail - 1) * 3)
          T.hist[0] = T.x
          T.hist[1] = T.y
          T.hist[2] = T.z
          T.n = Math.min(G.tail, T.n + 1)
        }
      }
      // In and out over its life.
      const life = Math.min(1, T.age / 0.8) * Math.min(1, (T.life - T.age) / 1.6)
      for (let i = 0; i < G.tail; i++) {
        // Its head where it is now, then the points it has kept; a point not yet kept sits on the last one.
        const j = Math.min(i, Math.max(0, T.n - 1))
        const px = i === 0 ? T.x : T.hist[3 * j]
        const py = i === 0 ? T.y : T.hist[3 * j + 1]
        const pz = i === 0 ? T.z : T.hist[3 * j + 2]
        const jn = Math.min(i + 1, Math.max(0, T.n - 1))
        const qx = (i === 0 ? T.x : px) - T.hist[3 * jn]
        const qy = (i === 0 ? T.y : py) - T.hist[3 * jn + 1]
        const qz = (i === 0 ? T.z : pz) - T.hist[3 * jn + 2]
        const along = T.n > 1 ? Math.min(1, i / (G.tail - 1)) : 1
        const shown = i < T.n + 1 ? 1 : 0
        for (let s = 0; s < 2; s++) {
          const v = base + i * 2 + s
          P[3 * v] = px
          P[3 * v + 1] = py
          P[3 * v + 2] = pz
          D[3 * v] = qx
          D[3 * v + 1] = qy
          D[3 * v + 2] = qz
          L[4 * v] = T.alpha * life * shown
          L[4 * v + 1] = T.width
          L[4 * v + 2] = T.seed
          L[4 * v + 3] = along
        }
      }
    }
    g.attributes.position.needsUpdate = true
    g.attributes.aDir.needsUpdate = true
    g.attributes.aLook.needsUpdate = true
    const u = state.mesh.material.uniforms
    u.uViewH.value = size.height
    u.uProj.value = camera.projectionMatrix.elements[5]
  })

  return <primitive object={state.mesh} />
}
