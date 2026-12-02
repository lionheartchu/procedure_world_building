import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { puffPath } from '../lib/signal'

/**
 * Study 39 (M5R2S): the commons' cue (lib/morph.js) drawn as a pulse of moving air, in place of M4C's veils.
 * Each puff strong enough to show is drawn where it is and where it has just been: a soft core and three fine
 * streaks along its own path (re-carried exactly as the commons carries it, lib/signal.js), its head a little
 * ahead of where it is now, its tail thinning back along the way it came, nothing at the release itself.
 *
 * The path is the simulation's, and smooth (a puff turns a few degrees a second and never doubles back). What
 * made the first strands tangle was the drawing, so here:
 *   - every streak lies at one height over the floor under the puff's own path, eased along it (not over the
 *     ground under each streak, which stepped at every ripple and shoreline)
 *   - the streaks keep fixed lanes either side of the path, the same for every puff, so successive puffs from
 *     one release run along one corridor as a train of pulses instead of crossing; they do not wander
 *   - breaks of light drift along at the puff's own speed, so its direction shows in motion; they fade out with
 *     distance, where they broke the strand into stipple
 *   - a streak is never drawn thinner than about a pixel: thinner, it fades instead of breaking up
 * The colour is the cue's own by how long it has travelled (lilac, ice, silver: MorphAir's and the wisps'), at a
 * set brightness, as the wisps lay the cue over the scene. Only real puffs, as strong as they are: with no cue,
 * nothing; the ambient air is untouched. Read only.
 */
const STRAND = {
  /**
   * Cue at which a puff begins to show, and shows fully (log scale between). It begins below what a resident
   * registers (lib/signal.js SIGNAL.arrive, 0.0012), so a puff is still seen where it arrives.
   */
  range: [0.0005, 0.012],
  /** How far back along its path a puff is drawn (s), and how quickly its tail thins behind its head (m). */
  trail: 14,
  thin: 0.9,
  /** Its head: how far ahead of its middle, as a share of its radius; nothing within this of its release (m). */
  ahead: 0.3,
  clear: 0.3,
  /** The fine streaks' lanes (shares of its half-width, either side of its path); their half-width and the core's (m). */
  lanes: [-0.62, 0, 0.62],
  fine: 0.016,
  core: 0.075,
  /** Its half-width: a share of the puff's radius, and at most (m). */
  spread: [0.13, 0.16],
  /**
   * Height over the floor under its path (m), eased along it. The commons carries the cue at 0.5; drawn a little
   * lower, under a walking eye (0.5–0.65), so it is seen against the ground, not the pale horizon.
   */
  height: 0.34,
  /** Breaks of light along a streak (m), how deep, and the distances over which they fade out (m). */
  dash: 0.3,
  depth: 0.4,
  dashFar: [5, 10],
  /** Most opacity, fine and core; how long a new puff takes to show (s); its brightness (as the wisps' cue). */
  most: [0.75, 0.22],
  show: 1.5,
  value: 0.86,
  /** At most this many puffs, strongest first; points along each streak. */
  puffs: 24,
  points: 24,
  /** Distances (m) over which a pulse fades out: it is a local event. */
  far: [11, 17],
}

const VERTEX = /* glsl */ `
  attribute vec3 aDir;
  attribute float aSide;
  attribute float aWidth;
  attribute float aAlpha;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uPx;
  uniform float uDepth;
  uniform vec2 uDashFar;
  uniform vec2 uFar;
  varying float vSide;
  varying float vAlpha;
  varying float vPhase;
  varying float vDepth;
  varying vec3 vColor;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    // A ribbon facing the eye: across its own direction and the line of sight; never under about a pixel wide
    // (thinner, it fades rather than breaking up).
    vec3 toEye = cameraPosition - position;
    float dist = length(toEye);
    vec3 across = cross(aDir, toEye);
    float l = length(across);
    across = l > 1e-5 ? across / l : vec3(0.0, 1.0, 0.0);
    float w = max(aWidth, 0.8 * dist * uPx);
    vec3 p = position + across * w * aSide;
    vSide = aSide;
    // (A cue is a local event: seen from nearby, gone by pocket distance, never a line along the horizon.)
    vAlpha = aAlpha * aWidth / w * (1.0 - smoothstep(uFar.x, uFar.y, dist));
    vPhase = aPhase;
    vDepth = uDepth * (1.0 - smoothstep(uDashFar.x, uDashFar.y, dist));
    vColor = aColor;
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`
const FRAGMENT = /* glsl */ `
  varying float vSide;
  varying float vAlpha;
  varying float vPhase;
  varying float vDepth;
  varying vec3 vColor;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float across = exp(-3.0 * vSide * vSide) * (1.0 - smoothstep(0.75, 1.0, abs(vSide)));
    float dash = 1.0 - vDepth * (0.5 + 0.5 * cos(6.2832 * vPhase));
    gl_FragColor = vec4(vColor, vAlpha * across * dash);
    #include <fog_fragment>
  }
`

const LILAC = new THREE.Color(0.765, 0.608, 0.875)
const ICE = new THREE.Color(0.565, 0.714, 0.925)
const SILVER = new THREE.Color(0.7, 0.73, 0.85)
const tmp = new THREE.Color()
function smoothstep(e0, e1, x) {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1)
  return t * t * (3 - 2 * t)
}
/**
 * The cue's colour by how long it has travelled (as the wisps': its age over 1.6 of its fade), at a set
 * brightness a step above the ground's, as the wisps lay the cue over the scene (AirWisps CUE_OVER): at its own
 * brightness its lilac and ice are the ground's and sky's, and do not show.
 */
function cueColour(age, fade) {
  const t = Math.min(1, age / (fade * 1.6))
  tmp.copy(LILAC).lerp(ICE, smoothstep(0, 0.45, t))
  tmp.lerp(SILVER, smoothstep(0.45, 1, t))
  const lum = 0.3 * tmp.r + 0.5 * tmp.g + 0.2 * tmp.b
  tmp.multiplyScalar(STRAND.value / lum)
  tmp.r = Math.min(1, tmp.r)
  tmp.g = Math.min(1, tmp.g)
  tmp.b = Math.min(1, tmp.b)
  return tmp
}

function makeStrands() {
  const S = STRAND
  const per = S.lanes.length + 1
  const perStreak = S.points * 2
  const n = S.puffs * per * perStreak
  const geo = new THREE.BufferGeometry()
  const attr = (name, size) => geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage))
  attr('position', 3)
  attr('aDir', 3)
  attr('aSide', 1)
  attr('aWidth', 1)
  attr('aAlpha', 1)
  attr('aPhase', 1)
  attr('aColor', 3)
  const index = []
  for (let s = 0; s < S.puffs * per; s++) {
    const o = s * perStreak
    for (let i = 0; i < S.points - 1; i++) {
      const a = o + 2 * i
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  geo.setIndex(index)
  geo.setDrawRange(0, 0)
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...THREE.UniformsLib.fog, uPx: { value: 0.001 }, uDepth: { value: S.depth }, uDashFar: { value: new THREE.Vector2(...S.dashFar) }, uFar: { value: new THREE.Vector2(...S.far) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  })
  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}

/** One puff's points, from the end of its tail to its head: place, floor (eased), age there, how far behind its head, direction. */
function makeTrack(n) {
  return { x: new Float32Array(n), z: new Float32Array(n), floor: new Float32Array(n), eased: new Float32Array(n), age: new Float32Array(n), behind: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n) }
}

/** A place on a path at a fractional step (between the steps the commons carries it by). */
function along(path, at, out) {
  const a = Math.max(0, Math.min(path.last - 1, Math.floor(at)))
  const w = Math.min(1, Math.max(0, at - a))
  out[0] = path.xs[a] + (path.xs[a + 1] - path.xs[a]) * w
  out[1] = path.zs[a] + (path.zs[a + 1] - path.zs[a]) * w
  return out
}
const pa = [0, 0]
const pb = [0, 0]

/**
 * Lay one puff's track along its path: the last `trail` seconds of it, and its head a little ahead. `last` is
 * fractional: where the puff is drawn between two of the commons' steps.
 */
function trackOf(T, commons, path, last, ageNow, ahead) {
  const S = STRAND
  const K = commons.K
  const n = S.points
  const first = Math.max(0, last - Math.round(S.trail / K.step))
  // Where it is going (over its last second), and how fast.
  const head = along(path, last, pa)
  const hx = head[0]
  const hz = head[1]
  const tailOfSecond = along(path, Math.max(0, last - 10), pb)
  let dx = hx - tailOfSecond[0]
  let dz = hz - tailOfSecond[1]
  const dl = Math.hypot(dx, dz)
  const speed = dl / Math.max(Math.min(10, last) * K.step, K.step)
  dx = dl > 1e-5 ? dx / dl : 1
  dz = dl > 1e-5 ? dz / dl : 0
  const run = last - first + ahead / Math.max(speed * K.step, 1e-4)
  for (let i = 0; i < n; i++) {
    const at = first + (i / (n - 1)) * run
    if (at <= last) {
      along(path, at, pb)
      T.x[i] = pb[0]
      T.z[i] = pb[1]
      T.age[i] = at * K.step
      T.behind[i] = Math.hypot(hx - T.x[i], hz - T.z[i])
    } else {
      const over = Math.min(ahead, (at - last) * speed * K.step)
      T.x[i] = hx + dx * over
      T.z[i] = hz + dz * over
      T.age[i] = ageNow
      T.behind[i] = -over
    }
    T.floor[i] = commons.floorAt(T.x[i], T.z[i])
  }
  // Its floor eased along it; its direction at each point, from its neighbours.
  for (let i = 0; i < n; i++) {
    let sum = 0
    let wsum = 0
    for (let k = -3; k <= 3; k++) {
      const wk = 4 - Math.abs(k)
      sum += T.floor[Math.min(n - 1, Math.max(0, i + k))] * wk
      wsum += wk
    }
    T.eased[i] = sum / wsum
    const a = Math.max(0, i - 1)
    const b = Math.min(n - 1, i + 1)
    const tx = T.x[b] - T.x[a]
    const tz = T.z[b] - T.z[a]
    const tl = Math.hypot(tx, tz)
    T.tx[i] = tl > 1e-6 ? tx / tl : dx
    T.tz[i] = tl > 1e-6 ? tz / tl : dz
  }
  return speed
}

/**
 * Each frame: a pulse for each puff strong enough to show, where it is and has just been. `phi` (0..1): how far
 * the world is toward its next step; each pulse is drawn that far between its step before and its last, so it
 * moves continuously (drawn at each step only, it jumped ten times a second).
 */
function writeStrands(mesh, commons, cache, track, gain, px, phi) {
  const S = STRAND
  const K = commons.K
  const [c0, c1] = S.range
  mesh.material.uniforms.uPx.value = px
  const puffs = [...commons.now()].filter((q) => q.s > c0).sort((a, b) => b.s - a.s).slice(0, S.puffs)
  const A = mesh.geometry.attributes
  const P = A.position.array
  const D = A.aDir.array
  const SD = A.aSide.array
  const W = A.aWidth.array
  const AL = A.aAlpha.array
  const PH = A.aPhase.array
  const CO = A.aColor.array
  let v = 0
  let streaks = 0
  for (const q of puffs) {
    const p = q.p
    const path = puffPath(commons, p, commons.n, cache)
    const step = Math.min(path.last, commons.n - p.born)
    if (step < 3) continue
    // Drawn between its step before and its last, as the residents and films are (Study 39).
    const last = step - 1 + phi
    // Its age, radius and strength there, by the commons' own shape of a puff.
    const ageNow = q.age - (1 - phi) * K.step
    const rNow = K.radius[0] + K.radius[1] * Math.sqrt(ageNow)
    const sNow = p.s0 * Math.exp(-ageNow / K.fade) * (K.radius[0] / rNow) ** 2
    if (sNow <= c0) continue
    const ahead = S.ahead * rNow
    const speed = trackOf(track, commons, path, last, ageNow, ahead)
    const k = Math.min(1, Math.log(sNow / c0) / Math.log(c1 / c0))
    const strength = Math.sqrt(k) * Math.min(1, ageNow / S.show) * gain
    const colour = cueColour(ageNow, K.fade)
    for (let s = 0; s <= S.lanes.length; s++) {
      const core = s === S.lanes.length
      const lane = core ? 0 : S.lanes[s]
      for (let i = 0; i < S.points; i++) {
        const f = i / (S.points - 1)
        const r = K.radius[0] + K.radius[1] * Math.sqrt(Math.max(track.age[i], 0))
        const half = Math.min(S.spread[1], S.spread[0] * r)
        const x = track.x[i] - track.tz[i] * half * lane
        const z = track.z[i] + track.tx[i] * half * lane
        const y = track.eased[i] + S.height
        // Strongest at its head; thinning behind it; nothing just ahead of its tip, or at its release.
        const b = track.behind[i]
        const lead = b < 0 ? 1 - smoothstep(0, ahead, -b) : 1
        const tail = Math.exp(-Math.max(0, b) / S.thin)
        const clear = smoothstep(0.1, S.clear, Math.hypot(track.x[i] - p.x0, track.z[i] - p.z0))
        const alpha = strength * (core ? S.most[1] : S.most[0]) * lead * tail * clear * smoothstep(0, 0.15, f)
        // Breaks of light, fixed to the air where the puff passed, so they drift forward as it goes.
        const phase = (speed * (track.age[i] - ageNow)) / S.dash + lane * 0.37
        for (const side of [-1, 1]) {
          P[v * 3] = x
          P[v * 3 + 1] = y
          P[v * 3 + 2] = z
          D[v * 3] = track.tx[i]
          D[v * 3 + 1] = 0
          D[v * 3 + 2] = track.tz[i]
          SD[v] = side
          W[v] = core ? S.core * (0.6 + 0.4 * Math.min(1, r / 1.2)) : S.fine
          AL[v] = alpha
          PH[v] = phase
          CO[v * 3] = colour.r
          CO[v * 3 + 1] = colour.g
          CO[v * 3 + 2] = colour.b
          v++
        }
      }
      streaks++
    }
  }
  mesh.geometry.setDrawRange(0, streaks * (S.points - 1) * 6)
  for (const name of ['position', 'aDir', 'aSide', 'aWidth', 'aAlpha', 'aPhase', 'aColor']) A[name].needsUpdate = true
  // Forget paths of puffs the commons no longer holds.
  if (cache.size > 4 * S.puffs) {
    const live = new Set(commons.puffs.map((p) => p.id))
    for (const id of cache.keys()) if (!live.has(id)) cache.delete(id)
  }
}

export default function CueStrand({ commons, gain = 1 }) {
  const mesh = useMemo(() => makeStrands(), [])
  const cache = useMemo(() => new Map(), [])
  const track = useMemo(() => makeTrack(STRAND.points), [])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
    [mesh],
  )
  useFrame((state) => {
    // The world size of a pixel at a unit's distance, for the streaks' least width.
    const px = (2 * Math.tan(((state.camera.fov ?? 50) * Math.PI) / 360)) / Math.max(1, state.size.height)
    // How far the world is toward its next step (set by the lifecycles that step it).
    writeStrands(mesh, commons, cache, track, gain, px, commons.frac ?? 0)
  })
  return <primitive object={mesh} />
}
