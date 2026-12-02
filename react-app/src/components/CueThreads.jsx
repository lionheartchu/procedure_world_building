import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { airWaves } from '../lib/air'

/**
 * Study 42 (`cueAir: 'threads'`, M5M; the M5 Habitat Direction board, "wind-borne signal"): the cue drawn as a few
 * loose, winding threads of air from each event that matters, carried by the wind. A need breathed out (lib/
 * support.js) or a resident's films coming away (a release) lets out a handful of threads from about where it
 * happened, each from its own point and at its own height, traced along the air the commons carries the cue in
 * (lib/morph.js: `airWaves` at its carriage), winding a little on small eddies and rising and falling gently along
 * its way. A thread grows from its source as the air carries it, so its head is where the cue has got to, and a
 * faint brightening runs along it the way it goes. Some are fine and clear, some soft and wider, some nearer, some
 * further off; their tint is held back (pearl, lilac, ice, a little rose), turning slightly with the angle seen.
 * How strongly an event's threads show is what the event is (a need's `show`, a release's), fading after its last
 * breath or film; never how much matter a film carried. Nothing here is matter, and it changes nothing.
 *
 * (Drawn in the air's own grains (AirWisps `cueFront: 'flow'`) the cue came out as one striped sheet, then, wound,
 * as scattered dashes: those grains are let out too sparsely along a thread to make a line of it.)
 */
export const THREADS = {
  /** Events drawn at once, within `reach` (m) of the eye. */
  most: 7,
  reach: 30,
  /** Threads per event (more for a stronger one). */
  threads: [3, 6],
  /** Each thread traced for `span` s of air, a point every `every` s. */
  span: 40,
  every: 0.5,
  /** Where threads leave from: within `spread` (m) of the event, at heights `height` (m) over the ground. */
  spread: 0.9,
  height: [0.3, 1.6],
  /** Rising and falling along its way (m), and how much the small eddies wind it (m/s). */
  wave: [0.08, 0.28],
  meander: 0.02,
  /** Strength: a need by its show (at least about half), a release; fading over `hold` s (need, release) after the last. */
  release: 0.7,
  hold: [40, 20],
  recent: { need: 90, release: 30 },
  /** Half widths (m): fine and soft threads; least on screen (px). */
  width: [0.005, 0.016],
  minPx: 1.3,
  /** Opacity of a fine and of a soft thread at full strength; nearer than `near` (m) it fades out. */
  alpha: [0.95, 0.5],
  near: [1.2, 3.0],
}

const MAX_EVENTS = 8

const VERTEX = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec4 aThread; // along (s), side (-1..1), width (m), softness
  attribute vec2 aEvent; // which event, colour seed
  uniform vec4 uEvent[${MAX_EVENTS}]; // age (s), strength, kind (0 release, 1 need), -
  uniform float uViewH;
  uniform float uProj;
  uniform float uMinPx;
  varying float vAlong;
  varying float vSide;
  varying float vSoft;
  varying float vSeed;
  varying float vDist;
  varying vec4 vEvent;
  varying float vFacing;
  void main() {
    vEvent = uEvent[int(aEvent.x + 0.5)];
    vec3 p = position;
    vec3 toEye = cameraPosition - p;
    float dist = length(toEye);
    vec3 t = normalize(aTangent + 1e-5);
    vec3 across = normalize(cross(t, toEye / max(dist, 1e-4)) + 1e-5);
    // At least a pixel or so wide, fainter for it, so a far thread does not shimmer.
    float px = dist / (uProj * uViewH * 0.5);
    float w = max(aThread.z, uMinPx * px);
    vSoft = aThread.w;
    vAlong = aThread.x;
    vSide = aThread.y;
    vSeed = aEvent.y;
    vDist = dist;
    vFacing = aThread.z / w;
    vFacing *= 1.0 - 0.6 * abs(dot(t, toEye / max(dist, 1e-4)));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + across * aThread.y * w, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec2 uAlpha;
  uniform vec2 uNear;
  uniform float uSpan;
  varying float vAlong;
  varying float vSide;
  varying float vSoft;
  varying float vSeed;
  varying float vDist;
  varying vec4 vEvent;
  varying float vFacing;
  void main() {
    float age = vEvent.x;
    // Grown from its source as far as the air has carried it, a soft head; thinning toward its far end.
    float grown = 1.0 - smoothstep(age - 2.5, age + 0.2, vAlong);
    float ends = smoothstep(0.0, 1.5, vAlong) * (1.0 - smoothstep(uSpan * 0.55, uSpan, vAlong));
    // A faint brightening running along it the way it goes, and looser and denser stretches.
    float run = 0.8 + 0.2 * sin(0.9 * (vAlong - age) * 1.2 + vSeed * 6.0);
    float loose = 0.7 + 0.3 * sin(0.37 * vAlong + vSeed * 11.0);
    float across = 1.0 - smoothstep(0.2, 1.0, abs(vSide));
    float near = smoothstep(uNear.x, uNear.y, vDist) * (1.0 - smoothstep(22.0, 34.0, vDist));
    float a = mix(uAlpha.x, uAlpha.y, vSoft) * vEvent.y * grown * ends * run * loose * across * near * clamp(vFacing, 0.35, 1.0);
    if (a < 0.002) discard;
    // Held-back tints: pearl, lilac, ice, a little rose for a need; turning slightly with how it is seen.
    vec3 pearl = vec3(0.92, 0.9, 0.98);
    vec3 lilac = vec3(0.82, 0.74, 0.97);
    vec3 ice = vec3(0.72, 0.86, 0.98);
    vec3 rose = vec3(0.95, 0.76, 0.92);
    float k = fract(vSeed * 7.31 + 0.11 * vAlong);
    vec3 col = mix(lilac, ice, smoothstep(0.2, 0.8, k));
    col = mix(col, rose, vEvent.z * 0.45 * (1.0 - k));
    col = mix(pearl, col, 0.72 + 0.2 * sin(vAlong * 0.8 + vSeed * 4.0));
    gl_FragColor = vec4(col * a, a);
  }
`

const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** One thread's way through the air from (x0, z0), as the commons carries the cue: points and tangents. */
function trace(commons, x0, z0, t0, seed, T) {
  const K = commons.K
  const air = commons.air.current
  const controls = { drift: air.drift, curl: air.curl }
  const h0 = T.height[0] + (T.height[1] - T.height[0]) * hash(seed, 1)
  const amp = T.wave[0] + (T.wave[1] - T.wave[0]) * hash(seed, 2)
  const ph = 6.2832 * hash(seed, 3)
  const n = Math.round(T.span / T.every)
  const pts = new Float32Array((n + 1) * 3)
  let x = x0
  let z = z0
  for (let k = 0; k <= n; k++) {
    const t = t0 + k * T.every
    const floor = commons.floorAt(x, z)
    const y = floor + h0 + amp * (Math.sin(2.1 * (0.8 * x + 0.6 * z) + ph + 0.25 * t) + 0.5 * Math.sin(3.7 * (0.6 * z - 0.8 * x) + 1.7 * ph - 0.17 * t))
    pts[3 * k] = x
    pts[3 * k + 1] = y
    pts[3 * k + 2] = z
    const w = airWaves(x, floor + K.height, z, t, controls)
    x += (w.vx * K.carry + T.meander * Math.sin(1.3 * z + 0.4 * t + ph)) * T.every
    z += (w.vz * K.carry + T.meander * Math.sin(1.1 * x - 0.3 * t + 1.3 * ph)) * T.every
  }
  return pts
}

export default function CueThreads({ commons, rules = THREADS }) {
  const T = rules
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const events = useRef(new Map())
  const built = useRef('')
  const mesh = useMemo(() => {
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
        uEvent: { value: Array.from({ length: MAX_EVENTS }, () => new THREE.Vector4()) },
        uViewH: { value: 1000 },
        uProj: { value: 1.7 },
        uMinPx: { value: T.minPx },
        uAlpha: { value: new THREE.Vector2(...T.alpha) },
        uNear: { value: new THREE.Vector2(...T.near) },
        uSpan: { value: T.span },
      },
    })
    const m = new THREE.Mesh(new THREE.BufferGeometry(), material)
    m.frustumCulled = false
    m.renderOrder = 7
    m.name = 'cue-threads'
    return m
  }, [T])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
    [mesh],
  )

  useFrame(() => {
    const K = commons.K
    const phi = commons.frac ?? 0
    const now = commons.n - 1 + phi
    const at = [camera.position.x, camera.position.z]
    const near = (e) => Math.hypot(e.x - at[0], e.z - at[1]) < T.reach
    // The events that matter now: each need's breath its own, a release's films one event while they go on.
    const live = events.current
    const needs = commons.needs ?? []
    for (let i = needs.length - 1; i >= 0; i--) {
      const e = needs[i]
      if (e.n < commons.n - T.recent.need / K.step) break
      const id = `n${e.n}:${e.colony}:${e.resident}`
      if (!live.has(id) && near(e)) live.set(id, { id, kind: 1, x: e.x, z: e.z, n0: e.n, last: e.n, show: 0.45 + 0.55 * (e.show ?? 0.6) })
    }
    for (let i = commons.releases.length - 1; i >= 0; i--) {
      const e = commons.releases[i]
      if (e.n < commons.n - T.recent.release / K.step) break
      if (!near(e)) continue
      let ev = null
      for (const v of live.values()) if (v.kind === 0 && v.key === `${e.colony}:${e.resident}` && e.n - v.last < 30 / K.step) ev = v
      if (ev) ev.last = Math.max(ev.last, e.n)
      else live.set(`r${e.n}:${e.colony}:${e.resident}`, { id: `r${e.n}:${e.colony}:${e.resident}`, key: `${e.colony}:${e.resident}`, kind: 0, x: e.x, z: e.z, n0: e.n, last: e.n, show: T.release })
    }
    // Strength now; gone once faded and its threads have run their length.
    const strength = (v) => v.show * Math.exp(-Math.max(0, now - v.last) * K.step / T.hold[v.kind === 1 ? 0 : 1])
    for (const [id, v] of live) if (strength(v) < 0.02 && (now - v.n0) * K.step > T.span) live.delete(id)
    // The strongest, kept in a fixed order so the threads are traced again only when which events are shown changes.
    const shown = [...live.values()]
      .sort((a, b) => strength(b) - strength(a))
      .slice(0, MAX_EVENTS)
      .sort((a, b) => (a.id < b.id ? -1 : 1))
    const key = shown.map((v) => v.id).join(',')
    if (key !== built.current) {
      built.current = key
      mesh.geometry.dispose()
      mesh.geometry = build(shown)
    }
    const u = mesh.material.uniforms
    u.uViewH.value = size.height
    u.uProj.value = camera.projectionMatrix.elements[5]
    for (let k = 0; k < MAX_EVENTS; k++) {
      const v = shown[k]
      if (v) u.uEvent.value[k].set((now - v.n0) * K.step, strength(v), v.kind, 0)
      else u.uEvent.value[k].set(0, 0, 0, 0)
    }
  })

  /** The ribbons of every thread of the events shown: one mesh. */
  function build(shown) {
    const pos = []
    const tan = []
    const thread = []
    const event = []
    const index = []
    let base = 0
    shown.forEach((v, k) => {
      const count = Math.round(T.threads[0] + (T.threads[1] - T.threads[0]) * Math.min(1, v.show))
      for (let j = 0; j < count; j++) {
        const seed = (v.n0 % 9973) * 0.013 + j * 1.618 + (v.kind ? 0.5 : 0)
        const x0 = v.x + (hash(seed, 7) - 0.5) * T.spread
        const z0 = v.z + (hash(seed, 8) - 0.5) * T.spread
        const pts = trace(commons, x0, z0, v.n0 * commons.K.step, seed, T)
        const n = pts.length / 3
        const soft = hash(seed, 9)
        const w = T.width[0] + (T.width[1] - T.width[0]) * soft * soft
        for (let i = 0; i < n; i++) {
          const a = Math.max(0, i - 1)
          const b = Math.min(n - 1, i + 1)
          const tx = pts[3 * b] - pts[3 * a]
          const ty = pts[3 * b + 1] - pts[3 * a + 1]
          const tz = pts[3 * b + 2] - pts[3 * a + 2]
          for (const side of [-1, 1]) {
            pos.push(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2])
            tan.push(tx, ty, tz)
            thread.push(i * T.every, side, w, soft)
            event.push(k, hash(seed, 10))
          }
          if (i < n - 1) index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
          base += 2
        }
      }
    })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('aTangent', new THREE.Float32BufferAttribute(tan, 3))
    geo.setAttribute('aThread', new THREE.Float32BufferAttribute(thread, 4))
    geo.setAttribute('aEvent', new THREE.Float32BufferAttribute(event, 2))
    geo.setIndex(index)
    return geo
  }

  return <primitive object={mesh} />
}
