import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { airWaves } from '../lib/air'

/**
 * Study 42b (`cueAir: 'airthreads'`, M5M2; docs/42-mutual-support.md §5): the air itself, drawn as a loose, layered
 * field of flow lines around the visitor, and the cue as a passing change in it.
 *
 * The air is always there: a few dozen flow lines, each traced along the wind where it is (lib/air.js `airWaves`, the
 * field the films and the cue ride), from 2.5 m to 26 m out and from the ground to above the eye, each living
 * half a minute, born somewhere else as another fades, so the field's density and curvature keep changing.
 * A faint brightening runs along each at the speed the air moves there. They are as wide on screen near and far
 * (about a pixel or two) and quieten only with distance, as air does; they never wait for the visitor to stand at
 * the right distance or the right moment.
 *
 * A cue (lib/morph.js: a need breathed out, a resident's films coming away) changes the lines it is in: where the
 * commons' puffs actually are, as wide as they have spread, the lines there take on its colours (rose lilac for a
 * need, lilac to ice for a release, toward silver as it travels), grow a little fuller and clearer, and more of the
 * lines born while it lasts are born in it, so the air there briefly gathers into a coloured current. How strongly a
 * puff colours the air is what its event is (a need by its show, a release), fading as the puff ages; never a
 * film's matter. Nothing here is matter, and it changes nothing.
 */
export const AIR_THREADS = {
  /** Lines at once, where they live around the eye (m), and at what heights over the ground (m). */
  count: 140,
  ring: [3, 18],
  height: [0.3, 2.2],
  /**
   * Share of lines born within the visitor's view (a cone `cone` rad either side of where they look), so the air is
   * there wherever they look and however they walk; and how many lines outside it may be born again in it each
   * frame, as they turn. (Born all round, a few dozen lines left a dozen in view, and most of those far off.)
   */
  inView: 0.75,
  cone: 0.9,
  turn: 2,
  /** Length along the air (m), the spacing of its points (m), and its life (s). */
  span: [3, 7.5],
  every: 0.22,
  life: [20, 36],
  /** How much a line wanders off the wind as it is traced (rad per m). */
  wander: 0.12,
  /** Share of new lines born in the cue while there is any about, and how many may be born each frame. */
  inCue: 0.45,
  perFrame: 3,
  /** Half width (px): fine to soft (a soft one is wider and fainter), and how much fuller where a cue is. */
  width: [0.9, 2.8],
  cueWidth: 0.6,
  /**
   * Opacity: plain air (a range, by line), and where a cue is fully. (Pearl over the lilac ground changes it by
   * about a third: at a tenth of that, as first set, a line of a pixel or two was not seen at all.)
   */
  alpha: [0.36, 0.6],
  cueAlpha: 0.82,
  /** Fades: within `near` (m) of the eye, and with distance (m, e-folding). */
  near: [0.35, 1.0],
  far: 40,
  /** Puffs read: most at once, within (m) of the eye; strength of a need (at least) and of a release; fading (s). */
  puffs: 24,
  reach: 34,
  need: 0.45,
  release: 0.7,
  fade: { need: 70, release: 40 },
}

const MAX_POINTS = 40

const VERTEX = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec3 aInfo; // along (m), side (-1, 1), which line
  uniform vec4 uLine[${AIR_THREADS.count}]; // born (s), life (s), half width (px), opacity
  uniform vec4 uLine2[${AIR_THREADS.count}]; // air speed (m/s), phase, length (m), seed
  uniform vec4 uPuff[${AIR_THREADS.puffs}]; // x, z, radius, strength
  uniform vec2 uPuffInfo[${AIR_THREADS.puffs}]; // need (0 or 1), travelled (0..1)
  uniform float uTime;
  uniform float uViewH;
  uniform float uProj;
  uniform float uCueWidth;
  varying float vAlong;
  varying float vSide;
  varying float vLife;
  varying float vDist;
  varying float vCue;
  varying float vNeed;
  varying float vTrav;
  varying float vFacing;
  varying vec4 vLine;
  varying vec4 vLine2;
  void main() {
    int k = int(aInfo.z + 0.5);
    vec4 L = uLine[k];
    vec4 L2 = uLine2[k];
    float age = uTime - L.x;
    vLife = smoothstep(0.0, 3.5, age) * (1.0 - smoothstep(L.y - 5.0, L.y, age));
    vec3 p = position;
    vec3 toEye = cameraPosition - p;
    float dist = length(toEye);
    vec3 view = toEye / max(dist, 1e-4);
    vec3 t = normalize(aTangent + 1e-6);
    vec3 across = normalize(cross(t, view) + 1e-6);
    // Where the cue is, by the commons' own puffs: how much, whose, and how far it has travelled.
    float c = 0.0;
    float need = 0.0;
    float trav = 0.0;
    for (int i = 0; i < ${AIR_THREADS.puffs}; i++) {
      vec4 q = uPuff[i];
      if (q.w <= 0.0) continue;
      vec2 d = (p.xz - q.xy) / q.z;
      float v = q.w * exp(-dot(d, d));
      c += v;
      need += v * uPuffInfo[i].x;
      trav += v * uPuffInfo[i].y;
    }
    vCue = clamp(c, 0.0, 1.0);
    vNeed = c > 1e-4 ? need / c : 0.0;
    vTrav = c > 1e-4 ? trav / c : 0.0;
    // As wide on screen near and far: its half width in pixels, a little fuller where a cue is.
    float px = 2.0 * dist / (uProj * uViewH);
    float w = L.z * (1.0 + uCueWidth * vCue) * px;
    vFacing = 1.0 - 0.7 * abs(dot(t, view));
    vAlong = aInfo.x;
    vSide = aInfo.y;
    vDist = dist;
    vLine = L;
    vLine2 = L2;
    gl_Position = projectionMatrix * viewMatrix * vec4(p + across * aInfo.y * w, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uCueAlpha;
  uniform vec2 uNear;
  uniform float uFar;
  varying float vAlong;
  varying float vSide;
  varying float vLife;
  varying float vDist;
  varying float vCue;
  varying float vNeed;
  varying float vTrav;
  varying float vFacing;
  varying vec4 vLine;
  varying vec4 vLine2;
  void main() {
    float len = vLine2.z;
    // Soft at both ends, and a faint brightening running along it the way the air goes there.
    float ends = smoothstep(0.0, 1.0, vAlong) * (1.0 - smoothstep(len - 1.0, len, vAlong));
    float run = 0.7 + 0.3 * smoothstep(0.15, 0.95, 0.5 + 0.5 * sin(6.2832 * (vAlong - uTime * vLine2.x) / 1.1 + vLine2.y));
    // Looser and denser stretches along it.
    float loose = 0.75 + 0.25 * sin(1.7 * vAlong + 7.0 * vLine2.w);
    float across = 1.0 - smoothstep(0.25, 1.0, abs(vSide));
    float seen = smoothstep(uNear.x, uNear.y, vDist) * exp(-vDist / uFar);
    float a = mix(vLine.w, uCueAlpha, vCue) * vLife * ends * run * loose * across * seen * clamp(vFacing, 0.45, 1.0);
    if (a < 0.002) discard;
    // Plain air pearl; where a cue is, its colours: rose lilac for a need, lilac to ice for a release, toward silver
    // as it travels, turning a little along the line.
    vec3 pearl = vec3(0.88, 0.87, 0.97);
    vec3 need = mix(vec3(0.95, 0.72, 0.9), vec3(0.82, 0.72, 0.98), smoothstep(0.0, 0.6, vTrav));
    vec3 rel = mix(vec3(0.84, 0.7, 0.98), vec3(0.66, 0.86, 0.99), smoothstep(0.0, 0.6, vTrav));
    vec3 cue = mix(rel, need, vNeed);
    cue = mix(cue, vec3(0.8, 0.82, 0.94), smoothstep(0.6, 1.0, vTrav));
    cue = mix(cue, mix(vec3(0.96, 0.74, 0.92), vec3(0.7, 0.9, 0.98), 0.5 + 0.5 * sin(0.9 * vAlong + 9.0 * vLine2.w)), 0.22);
    vec3 col = mix(pearl, cue, smoothstep(0.0, 0.6, vCue));
    gl_FragColor = vec4(col * a, a);
  }
`

const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export default function AirThreads({ commons, rules = AIR_THREADS }) {
  const R = rules
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dir = useMemo(() => new THREE.Vector3(), [])
  const state = useMemo(() => {
    const N = R.count
    const verts = N * MAX_POINTS * 2
    const pos = new Float32Array(verts * 3)
    const tan = new Float32Array(verts * 3)
    const info = new Float32Array(verts * 3)
    const index = []
    for (let k = 0; k < N; k++)
      for (let i = 0; i < MAX_POINTS - 1; i++) {
        const b = (k * MAX_POINTS + i) * 2
        index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
      }
    for (let k = 0; k < N; k++) for (let i = 0; i < MAX_POINTS * 2; i++) info[(k * MAX_POINTS * 2 + i) * 3 + 2] = k
    const geo = new THREE.BufferGeometry()
    const P = new THREE.BufferAttribute(pos, 3)
    const T = new THREE.BufferAttribute(tan, 3)
    const I = new THREE.BufferAttribute(info, 3)
    for (const a of [P, T, I]) a.setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', P)
    geo.setAttribute('aTangent', T)
    geo.setAttribute('aInfo', I)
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
        uLine: { value: Array.from({ length: N }, () => new THREE.Vector4(-1e9, 1, 1, 0)) },
        uLine2: { value: Array.from({ length: N }, () => new THREE.Vector4(0.1, 0, 1, 0)) },
        uPuff: { value: Array.from({ length: R.puffs }, () => new THREE.Vector4()) },
        uPuffInfo: { value: Array.from({ length: R.puffs }, () => new THREE.Vector2()) },
        uTime: { value: 0 },
        uViewH: { value: 1000 },
        uProj: { value: 1.7 },
        uCueWidth: { value: R.cueWidth },
        uCueAlpha: { value: R.cueAlpha },
        uNear: { value: new THREE.Vector2(...R.near) },
        uFar: { value: R.far },
      },
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 7
    mesh.name = 'air-threads'
    return { mesh, lines: Array.from({ length: N }, () => ({ end: -1 })), count: 0, cue: [] }
  }, [R])
  useEffect(
    () => () => {
      state.mesh.geometry.dispose()
      state.mesh.material.dispose()
    },
    [state],
  )

  /** Trace line k afresh: from a seed, back and forth along the wind there, at its height over the ground. */
  function lay(k, t, eye, look) {
    const N = state.count++
    const seed = N * 0.618 + k * 0.137
    const air = commons.air.current
    const controls = { drift: air.drift, curl: air.curl }
    // Where: in the cue (when there is some about, a share of the time), else anywhere in the ring.
    let x
    let z
    const cue = state.cue
    if (cue.length && hash(seed, 1) < R.inCue) {
      const q = cue[Math.floor(hash(seed, 2) * cue.length)]
      const a = 6.2832 * hash(seed, 3)
      const r = q.r * 0.7 * Math.sqrt(hash(seed, 4))
      x = q.x + Math.cos(a) * r
      z = q.z + Math.sin(a) * r
    } else {
      // (Thicker near the eye than by area: by area most were far off, and the air about the visitor was empty.)
      const a = hash(seed, 12) < R.inView ? look + (hash(seed, 3) - 0.5) * 2 * R.cone : 6.2832 * hash(seed, 3)
      const r = R.ring[0] + (R.ring[1] - R.ring[0]) * hash(seed, 4) ** 1.4
      x = eye[0] + Math.cos(a) * r
      z = eye[1] + Math.sin(a) * r
    }
    const h = R.height[0] + (R.height[1] - R.height[0]) * hash(seed, 5) ** 1.4
    // (Longer further off, so a near one is not drawn right across the view and a far one is not a dash.)
    const near = Math.min(1, Math.hypot(x - eye[0], z - eye[1]) / 14)
    const len = (R.span[0] + (R.span[1] - R.span[0]) * hash(seed, 6)) * (0.45 + 0.55 * near)
    const n = Math.min(MAX_POINTS, Math.max(4, Math.round(len / R.every) + 1))
    // Back half a line upwind first, then the whole of it downwind from there, so along runs with the air.
    const step = (px, pz, sign, wob) => {
      const w = airWaves(px, commons.floorAt(px, pz) + h, pz, t, controls)
      const m = Math.hypot(w.vx, w.vz) || 1
      let dx = w.vx / m
      let dz = w.vz / m
      const turn = R.wander * Math.sin(wob)
      const c = Math.cos(turn)
      const s = Math.sin(turn)
      ;[dx, dz] = [dx * c - dz * s, dx * s + dz * c]
      return [px + sign * dx * R.every, pz + sign * dz * R.every, m]
    }
    let bx = x
    let bz = z
    const ph = 6.2832 * hash(seed, 7)
    for (let i = 0; i < Math.floor(n / 2); i++) [bx, bz] = step(bx, bz, -1, ph + i * 0.9)
    const g = state.mesh.geometry
    const P = g.attributes.position.array
    const T = g.attributes.aTangent.array
    const I = g.attributes.aInfo.array
    const pts = []
    let speed = 0
    let px = bx
    let pz = bz
    for (let i = 0; i < n; i++) {
      const y = commons.floorAt(px, pz) + h + 0.06 * Math.sin(0.7 * i + ph)
      pts.push(px, y, pz)
      const [nx, nz, m] = step(px, pz, 1, ph + i * 0.9)
      speed += m
      px = nx
      pz = nz
    }
    speed /= n
    for (let i = 0; i < MAX_POINTS; i++) {
      const j = Math.min(i, n - 1)
      const a = Math.max(0, j - 1)
      const b = Math.min(n - 1, j + 1)
      for (const side of [0, 1]) {
        const v = (k * MAX_POINTS + i) * 2 + side
        P[3 * v] = pts[3 * j]
        P[3 * v + 1] = pts[3 * j + 1]
        P[3 * v + 2] = pts[3 * j + 2]
        T[3 * v] = pts[3 * b] - pts[3 * a]
        T[3 * v + 1] = pts[3 * b + 1] - pts[3 * a + 1]
        T[3 * v + 2] = pts[3 * b + 2] - pts[3 * a + 2]
        I[3 * v] = j * R.every
        I[3 * v + 1] = side ? 1 : -1
      }
    }
    const life = R.life[0] + (R.life[1] - R.life[0]) * hash(seed, 8)
    const u = state.mesh.material.uniforms
    // A soft line wider and fainter, a fine one narrow and clearer.
    const soft = hash(seed, 9) ** 1.6
    u.uLine.value[k].set(t, life, R.width[0] + (R.width[1] - R.width[0]) * soft, (R.alpha[0] + (R.alpha[1] - R.alpha[0]) * hash(seed, 10)) * (1 - 0.5 * soft))
    // (The air's speed scaled to how the commons carries things, so the brightening moves as what the air carries.)
    u.uLine2.value[k].set(speed * commons.K.carry, ph, (n - 1) * R.every, hash(seed, 11))
    state.lines[k] = { end: t + life, x, z }
  }

  useFrame(() => {
    const K = commons.K
    const phi = commons.frac ?? 0
    const t = (commons.n - 1 + phi) * K.step
    const eye = [camera.position.x, camera.position.z]
    // The cue near the eye, by what its events are, as the commons' puffs carry it now.
    const cue = []
    for (const q of commons.drawn(phi)) {
      if (Math.hypot(q.x - eye[0], q.z - eye[1]) > R.reach + q.r) continue
      const need = q.p.kind === 'need'
      const w = (need ? R.need + (1 - R.need) * (q.p.show ?? 0.6) : R.release) * Math.exp(-q.age / (need ? R.fade.need : R.fade.release))
      if (w > 0.02) cue.push({ x: q.x, z: q.z, r: Math.max(0.6, q.r * 1.3), w, need: need ? 1 : 0, trav: Math.min(1, q.age / (q.p.life ?? K.life)) })
    }
    cue.sort((a, b) => b.w - a.w)
    cue.length = Math.min(cue.length, R.puffs)
    state.cue = cue
    const u = state.mesh.material.uniforms
    for (let i = 0; i < R.puffs; i++) {
      const q = cue[i]
      if (q) {
        u.uPuff.value[i].set(q.x, q.z, q.r, q.w)
        u.uPuffInfo.value[i].set(q.need, q.trav)
      } else u.uPuff.value[i].set(0, 0, 1, 0)
    }
    // Lines whose life is over, or left far behind, are born again elsewhere (a few each frame); and, as the
    // visitor turns, a couple of those now behind them are born again in view.
    camera.getWorldDirection(dir)
    const look = Math.atan2(dir.z, dir.x)
    let laid = 0
    let turned = 0
    for (let k = 0; k < R.count && laid < R.perFrame + R.turn; k++) {
      const L = state.lines[k]
      const gone = L.end < 0 || t > L.end || Math.hypot(L.x - eye[0], L.z - eye[1]) > R.ring[1] + 6
      let behind = false
      if (!gone && turned < R.turn) {
        const off = Math.atan2(L.z - eye[1], L.x - eye[0]) - look
        behind = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > R.cone + 0.6
      }
      if ((gone && laid < R.perFrame) || behind) {
        lay(k, t, eye, look)
        if (behind) turned++
        else laid++
      }
    }
    laid += turned
    if (laid) {
      const g = state.mesh.geometry
      g.attributes.position.needsUpdate = true
      g.attributes.aTangent.needsUpdate = true
      g.attributes.aInfo.needsUpdate = true
    }
    u.uTime.value = t
    u.uViewH.value = size.height
    u.uProj.value = camera.projectionMatrix.elements[5]
  })

  return <primitive object={state.mesh} />
}
