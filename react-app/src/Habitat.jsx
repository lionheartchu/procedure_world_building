import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Scene from './components/Scene'
import ScatterLayers, { RESIDENT_MESHES } from './components/ScatterLayers'
import PresenceCamera from './components/PresenceCamera'
import EncounterVeil from './components/EncounterVeil'
import FarField from './components/FarField'
import { FIELD_SIZE } from './components/Terrain'
import { deriveWorld } from './lib/deriveWorld'
import { buildAccumulation } from './lib/accumulation'
import { createAccumulationTexture, createFormMaterial, FAR_FOCUS, setAccumulation } from './lib/formMaterial'
import { Exchange, LIFECYCLE, Lifecycle } from './lib/lifecycle'
import { SUPPORT, Support } from './lib/support'
import SupportLayer from './components/SupportLayer'
import CueThreads from './components/CueThreads'
import AirThreads from './components/AirThreads'
import CueGusts from './components/CueGusts'
import { strayResidue } from './lib/scatter'
import { buildBlooms, FormWriter } from './lib/traceForms'
import { buildFarField } from './lib/farField'
import { Membrane, ResidentEncounter, tensionOf } from './lib/encounter'
import { FEATURED, LOOKS, SPACES, withLook } from './lib/habitat'
import { composeSpace } from './lib/habitatCompose'
import { gatherPockets } from './lib/habitatPockets'
import CoreGlass from './components/CoreGlass'
import { CoreSiteGlass } from './components/CoreSite'
import { useCoreSite } from './hooks/useCoreSite'
import { ArmatureMeshes } from './components/Armature'
import { accretedGrids, useArmature } from './hooks/useArmature'
import AccretedHabitat from './components/AccretedHabitat'
import { revealAccreted } from './lib/armatureGrown'
import CoreGrown from './components/CoreGrown'
import { unpack } from './lib/grownGeometry'
import { aimAlongPassage, cellularForms, cellularJobs, GROWN02, grown02Forms, grown02Jobs } from './lib/habitatComposition'
import { arriveAt } from './lib/habitatSpaces'
import { prerun } from './lib/habitatWorld'
import { Commons, MORPH, prerunTogether } from './lib/morph'
import { Acknowledging } from './lib/signal'
import CueStrand from './components/CueStrand'
import SignalDebug from './components/SignalDebug'
import MorphAir from './components/MorphAir'
import PerceptionInspector, { createPerceptionStore, PerceptionProbe } from './components/PerceptionInspector'
import { Noticing } from './lib/notice'
import { softLink, usePath } from './lib/route'
import { applyHistoryPrototype, clearHistory } from './lib/historyField'
import WorldLook from './components/WorldLook'
import EcoAtmosphere from './components/EcoAtmosphere'
import { installObserver } from './lib/ecologyObserver'
import { registerWorldGround } from './lib/worldLook'
import CollectiveDriver from './components/CollectiveDriver'
import { enableCollective } from './lib/collectiveBody'
import { attachC2 } from './lib/c2page'
import { installAnatomy } from './lib/tissueAnatomy'
import './App.css'
import './Habitat.css'

/**
 * The Habitat, v0 (`/habitat/v0`; docs/12-habitat-v0.md): Explore's world as a
 * place to be in. The same generation and the same ecological code, with
 * its own state: its world is derived once from a pinned configuration
 * (lib/habitat.js), and its lifecycles, encounter and presence are its own
 * objects, so nothing here touches Explore or is touched by it.
 *
 *   - autonomous: two lifecycle patches (colonies 0 and 3), each its own
 *     simulation, on their own clocks; the air
 *   - reactive: one membrane on the northern colony yields to the visitor
 *   - static: the landform, History's record, the colonies, the residue
 *     between them, and the far field
 */

/** Nothing to do with a thumbnail here. */
const noop = () => {}

/** For measurement only: `?dpr=2` renders at Explore's pixel ratio, to compare like with like. */
const DPR = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('dpr')) || null : null

/** Development diagnostics, like the lifecycle's own (`window.__habitat`). */
function Diagnostics({ lifecycles, membrane, composed, ground, commons, encounter, notice, remake, pockets, residue, core, coreSite, armature }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const clock = useThree((s) => s.clock)
  useEffect(() => {
    window.__habitat = { gl, scene, camera, clock, lifecycles, membrane, composed, ground, commons, encounter, notice, remake, pockets, residue, core, coreSite, armature }
    return () => {
      delete window.__habitat
    }
  }, [gl, scene, camera, clock, lifecycles, membrane, composed, ground, commons, encounter, notice, remake, pockets, residue, core, coreSite, armature])
  return null
}

/**
 * A spatial study's formation (B's vessels, C's canopy): one sheet in the
 * bloom layer's film, drawn as its membranes are; `look` overrides the
 * film's own (C's canopy is quieter: less gain and rim, so its large
 * overlapping folds do not flare).
 */
/**
 * Accreted Habitat (docs/65): every half second (and whenever the simulation has moved), each grown sheet as developed as
 * the matter-time recorded at its source says (lib/armatureGrown.js revealAccreted); exposed for captures.
 */
function AccretionDriver({ armature, lives, size }) {
  const last = useRef({ at: -1, t: -1 })
  const update = useCallback(() => {
    const live = lives.filter((l) => l.lain)
    if (!live.length) return
    const { C } = accretedGrids(live, size)
    const F = { res: live[0].res, size }
    const P = armature.habitat
    const cell = size / F.res
    const near = Math.max(1, Math.round((P.near ?? 0.5) / cell))
    const liveAt = (x, z) => {
      const i0 = Math.round((x / size + 0.5) * F.res - 0.5)
      const j0 = Math.round((z / size + 0.5) * F.res - 0.5)
      let v = 0
      for (let j = j0 - near; j <= j0 + near; j++)
        for (let i = i0 - near; i <= i0 + near; i++) if (i >= 0 && j >= 0 && i < F.res && j < F.res) v += C[j * F.res + i]
      return ((P.rate ?? 1) * v) / (P.cref ?? 200)
    }
    revealAccreted(armature.forms, liveAt, P)
  }, [armature, lives, size])
  useEffect(() => {
    window.__accreted = { update }
    return () => {
      if (window.__accreted?.update === update) delete window.__accreted
    }
  }, [update])
  useFrame((state) => {
    const t = lives[0]?.t ?? 0
    if (t === last.current.t && state.clock.elapsedTime - last.current.at < 0.5) return
    last.current = { at: state.clock.elapsedTime, t }
    update()
  })
  return null
}

function Formation({ geometry, formOptions, accumulation, openness, world, look = null, core = null, cull = false, signal = null, kind = 'film', cue = null }) {
  // (Study 28F: `core`, how much of the form's core material shows, 0 .. 1; none, a film as before.)
  const hasCore = core !== null
  // (Study 28K: `kind` 'tension', a form's structure, in the colony's bridgework material.)
  const material = useMemo(
    () =>
      kind === 'tension'
        ? createFormMaterial({ kind: 'tension', gain: 0.6, body: 0.78, ...formOptions, collective: COLLECTIVE_ASKED ? 'landmark' : false })
        : createFormMaterial({ ...RESIDENT_MESHES.find((m) => m.part === 'film'), ...look, ...formOptions, core: hasCore, collective: COLLECTIVE_ASKED ? 'landmark' : false }),
    [formOptions, look, hasCore, kind],
  )
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame((state) => {
    const u = material.uniforms
    const t = state.clock.elapsedTime
    u.uGrowth.value = 1
    u.uTime.value = t
    u.uWaterY.value = world.waterY + Math.sin(t * 0.125) * world.elevation * 0.012
    u.uGlow.value = 0.6
    u.uOpenness.value = openness * 1.6
    if (u.uCore) u.uCore.value = core
    // Study 28I: the exchange this form is signalling, if any (SignalDriver), or none.
    if (u.uSignalA) {
      const ev = signal?.current
      if (ev) u.uSignalA.value.set(ev.origin[0], ev.origin[1], ev.origin[2], ev.start)
      u.uSignalB.value.x = ev && t - ev.start < 12 ? ev.strength : 0
    }
    // Study 28J: the same exchange, carried through the tissue: where it entered (and how far that is from the
    // core), or at the core; the young body it is sent back toward, if any.
    if (u.uTxA) {
      const ev = signal?.current
      if (ev) {
        u.uTxA.value.set(ev.start, ev.entry ?? -1, ev.entryDist ?? 0, ev.focus ?? -1)
        u.uTxC.value.w = ev.reach ?? 5
      }
      u.uTxB.value.x = ev && t - ev.start < 14 ? ev.strength : 0
    }
    // M4L: the cue passing through it, as CueDriver read it this frame.
    if (u.uCue) {
      const c = cue?.current
      if (c) {
        for (let i = 0; i < 32; i++) {
          u.uCue.value[i] = c.now[i]
          u.uCueRise.value[i] = c.front[i]
          u.uCueHist.value[i] = c.hist[i]
        }
      }
    }
    setAccumulation(u, accumulation)
  })
  // (Study 28F's bodies, `cull`: dense, and drawn only where they are in view.)
  return <mesh geometry={geometry} material={material} frustumCulled={cull} />
}

/**
 * Study 28I (M3X): the membranes' signals, driven by the Habitat's own exchanges. Each frame, any new entry in a
 * lifecycle's log near one of the signalling forms sets off its signal: a film settling (matter arriving), a
 * front inward from the form's point nearest where it landed; a resident forming (matter taken up), a front
 * outward from its core. While one is still crossing the form (SIGNAL_REST), what else arrives is taken into
 * it: in a colony's release a film lands every few seconds, and a front begun at each would never finish.
 * Read only: nothing here reaches the simulation. `manual` (the preview's button) sends one at once, inward and
 * outward in turn.
 * Study 28J's forms (with ports) carry it through their tissue instead: a settling film enters at the young
 * body nearest where it landed, travels its path to the core, is gathered and sent out again; a resident
 * forming is gathered in the core and sent out, most toward the young body nearest it. Its whole course is
 * longer (TRANSMIT_REST).
 */
const SIGNAL_REST = 6.5
const TRANSMIT_REST = 9.5
const nearestTo = (points, x, z, of = (q) => q) => points.reduce((a, b) => (Math.hypot(of(b)[0] - x, of(b)[2] - z) < Math.hypot(of(a)[0] - x, of(a)[2] - z) ? b : a))
function SignalDriver({ lifecycles, forms, slots, manual, wakes = false, imports = false }) {
  const seen = useRef(null)
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (!seen.current) seen.current = lifecycles.map((l) => l.log.length)
    lifecycles.forEach((life, i) => {
      const log = life.log
      if (log.length < seen.current[i]) seen.current[i] = log.length
      for (let k = seen.current[i]; k < log.length; k++) {
        const e = log[k]
        // (Study 40b, `wakes`: a resident waking, matter taken back into a living body, as a resident forming. Study 41,
        // `imports`: matter from another colony settling here, as a film settling.)
        if ((e.kind !== 'settle' && e.kind !== 'form' && !(wakes && e.kind === 'wake') && !(imports && e.kind === 'import')) || !e.at) continue
        forms.forEach((f) => {
          const S = f.signal
          if (!S || Math.hypot(e.at[0] - S.center[0], e.at[1] - S.center[2]) > S.radius + 6) return
          if (slots.current[f.site] && t - slots.current[f.site].start < (S.ports ? TRANSMIT_REST : SIGNAL_REST)) return
          const inward = e.kind === 'settle' || e.kind === 'import'
          const near = nearestTo(S.points, e.at[0], e.at[1])
          const ev = { origin: inward ? near : S.core, start: t, strength: inward ? 0.9 : 0.75, kind: e.kind }
          if (S.ports?.length) {
            const port = nearestTo(S.ports, e.at[0], e.at[1], (q) => q.at)
            Object.assign(ev, inward ? { entry: port.bit, entryDist: port.dist, focus: -1 } : { entry: -1, entryDist: 0, focus: port.bit }, { reach: S.reach, strength: 1 })
          }
          slots.current[f.site] = ev
          window.__signalLog?.push({ t: +t.toFixed(1), kind: e.kind, site: f.site })
        })
      }
      seen.current[i] = log.length
    })
    const kind = manual.take()
    if (kind) {
      forms.forEach((f) => {
        const S = f.signal
        if (!S) return
        const far = S.points.reduce((a, b) => (Math.hypot(b[0] - S.core[0], b[2] - S.core[2]) > Math.hypot(a[0] - S.core[0], a[2] - S.core[2]) ? b : a))
        const ev = { origin: kind === 'inward' ? far : S.core, start: t, strength: kind === 'inward' ? 0.9 : 0.75, kind: `preview ${kind}` }
        if (S.ports?.length) {
          const port = S.ports.reduce((a, b) => (b.dist > a.dist ? b : a))
          Object.assign(ev, kind === 'inward' ? { entry: port.bit, entryDist: port.dist, focus: -1 } : { entry: -1, entryDist: 0, focus: -1 }, { reach: S.reach, strength: 1 })
        }
        slots.current[f.site] = ev
      })
    }
  })
  return null
}

/**
 * M3E: the resident encounter, once a frame: which resident is met (from
 * where the visitor is), how taut it is now (its matter and stage), and its
 * spring. It reads the lifecycle; nothing here writes to it.
 */
function ResidentEncounterDriver({ encounter, lifecycles }) {
  const camera = useThree((s) => s.camera)
  useFrame((_, delta) => {
    encounter.choose(camera.position.toArray(), lifecycles)
    const r = encounter.resident
    encounter.respond(r ? tensionOf(r, LIFECYCLE.bodyPerHeight, LIFECYCLE.lies) : 0)
    encounter.update(Math.min(delta, 0.1))
  })
  return null
}

/** M3N: the residents noticing the visitor (lib/notice.js), each frame, on the visitor's clock. */
function NoticeDriver({ notice, lifecycles }) {
  const camera = useThree((s) => s.camera)
  useFrame((_, delta) => notice.update(camera.position.toArray(), lifecycles, Math.min(delta, 0.1)))
  return null
}

/** The visitor's place on the water, for the water's cue (Terrain `cue`): set each frame from the camera. */
/**
 * M4L: the commons' cue (lib/morph.js) as it passes through each 02, read each frame along its course: at 32
 * places along it (the centres of its tissue at each share along, from its aBirth, and two thirds of the way to
 * its edges either side: the most of the three), how much cue is there now,
 * from the puffs as the commons holds them (the same field a resident gathers, by the same puffs), eased a
 * little; how fast it is arriving (its front); and how much has passed there over the world's life, from the
 * commons' slow record (`passage`), against the most anywhere. Read only: it uses the commons' `now()` and its
 * record, not `cueAt` (which keeps who gave most, for the lifecycles), and nothing here reaches the simulation.
 */
const CUE02 = {
  /** Cue (as residents gather it) where a form shows none, and where it shows fully. */
  range: [0.002, 0.02],
  /** Easing of what it shows (s), and of its front (s); how fast an arrival shows fully (per s: the cue drifts slowly, rising over seconds). */
  ease: 0.35,
  frontEase: 0.6,
  frontFull: 0.4,
  /** The record: refreshed this often (s); a share of the most anywhere that shows fully. */
  histEvery: 2,
  histFull: 1,
}
function CueDriver({ commons, forms, slots }) {
  const places = useRef(null)
  const histAt = useRef(-1e9)
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.1)
    // Each form's places along its course, once (from its tissue as placed).
    if (!places.current || places.current.forms !== forms) {
      places.current = {
        forms,
        list: forms.map((f) => {
          const P = f.geometry.attributes.position.array
          const B = f.geometry.attributes.aBirth.array
          const sum = Array.from({ length: 32 }, () => [0, 0, 0])
          const bin = (n) => Math.min(31, Math.max(0, Math.round(((B[n * 2] - 0.04) / 0.62) * 31)))
          for (let n = 0; n < P.length / 3; n++) {
            const i = bin(n)
            sum[i][0] += P[n * 3]
            sum[i][1] += P[n * 3 + 2]
            sum[i][2]++
          }
          const mid = sum.map(([x, z, c]) => (c ? [x / c, z / c] : null))
          // And either side of it, across its course (a cue passing beside or beneath its body reaches it too):
          // the furthest its tissue reaches each way there, two thirds out.
          const side = mid.map(() => [0, 0])
          const perpOf = (i) => {
            const p0 = mid[Math.max(0, i - 1)] ?? mid[i]
            const p1 = mid[Math.min(31, i + 1)] ?? mid[i]
            const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
            return [-(p1[1] - p0[1]) / l, (p1[0] - p0[0]) / l]
          }
          for (let n = 0; n < P.length / 3; n++) {
            const i = bin(n)
            if (!mid[i]) continue
            const q = perpOf(i)
            const o = (P[n * 3] - mid[i][0]) * q[0] + (P[n * 3 + 2] - mid[i][1]) * q[1]
            side[i][0] = Math.min(side[i][0], o)
            side[i][1] = Math.max(side[i][1], o)
          }
          return mid.map((m, i) => {
            if (!m) return null
            const q = perpOf(i)
            return [m, [m[0] + q[0] * side[i][0] * 0.67, m[1] + q[1] * side[i][0] * 0.67], [m[0] + q[0] * side[i][1] * 0.67, m[1] + q[1] * side[i][1] * 0.67]]
          })
        }),
      }
      histAt.current = -1e9
    }
    const puffs = [...commons.now()]
    const [c0, c1] = CUE02.range
    const ease = 1 - Math.exp(-dt / CUE02.ease)
    const frontEase = 1 - Math.exp(-dt / CUE02.frontEase)
    const refreshHist = t - histAt.current > CUE02.histEvery
    let most = 0
    if (refreshHist) {
      histAt.current = t
      for (const v of commons.passage) most = Math.max(most, v)
    }
    forms.forEach((f, k) => {
      const at = places.current.list[k]
      const slot = (slots.current[f.site] ??= { now: new Array(32).fill(0), front: new Array(32).fill(0), hist: new Array(32).fill(0) })
      for (let i = 0; i < 32; i++) {
        const qs = at[i] ?? at[Math.max(0, i - 1)]
        if (!qs) continue
        let c = 0
        for (const q of qs) {
          let cq = 0
          for (const p of puffs) {
            const d2 = ((p.x - q[0]) ** 2 + (p.z - q[1]) ** 2) / (p.r * p.r)
            if (d2 < 9) cq += p.s * Math.exp(-d2)
          }
          c = Math.max(c, cq)
        }
        const q = qs[0]
        const k1 = Math.min(1, Math.max(0, (c - c0) / (c1 - c0)))
        const was = slot.now[i]
        slot.now[i] = was + (k1 - was) * ease
        const rise = Math.max(0, (slot.now[i] - was) / Math.max(dt, 1e-3)) / CUE02.frontFull
        slot.front[i] += (Math.min(1, rise) - slot.front[i]) * frontEase
        if (refreshHist && most > 0) {
          const R = commons.K.passageRes
          const size = commons.world.size
          const gx = Math.min(R - 1, Math.max(0, Math.round((q[0] / size + 0.5) * R - 0.5)))
          const gz = Math.min(R - 1, Math.max(0, Math.round((q[1] / size + 0.5) * R - 0.5)))
          slot.hist[i] = Math.min(1, Math.sqrt(commons.passage[gz * R + gx] / (most * CUE02.histFull)))
        }
      }
    })
  })
  return null
}

/**
 * M4C: the cue in the air, as the commons holds it (lib/morph.js), drawn for a visitor: each puff it carries is a
 * few soft, pale veils low over the ground, where the puff is, as wide as it has spread and as strong as it is, so
 * a release is seen as a breath leaving a colony, carried downwind, spreading and fading. Only a puff strong enough
 * to matter to a resident shows (the range its gathering reaches); nothing shows where there is no cue. Read only:
 * the commons' `now()`; nothing here reaches the simulation.
 */
const CUE_VEIL = {
  /** Cue at which a puff begins to show, and shows fully (as residents gather it). */
  range: [0.0012, 0.012],
  /** Veils per puff; their size (a share of the puff's radius); their height above its floor (m). */
  per: 7,
  size: [0.9, 1.5],
  height: [0.2, 1.3],
  /** How much light at most each veil holds (opacity), and how long a new puff takes to show (s). */
  most: 0.14,
  rise: 1.5,
  /** At most this many puffs, strongest first. */
  puffs: 48,
}
const CUE_VEIL_VERTEX = /* glsl */ `
  attribute vec3 iAt;
  attribute vec2 iLook;
  uniform float uGain;
  varying vec2 vQ;
  varying float vA;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 p = iAt + (right * position.x + up * position.y * 0.6) * iLook.x;
    vQ = position.xy;
    // Study 32: a veil is the size of its puff (metres across): with the eye in or beside it, it filled the view
    // as a fog. It shows only from where it can be seen as a veil, beyond about its own size.
    float dc = length(iAt - cameraPosition);
    vA = iLook.y * uGain * smoothstep(iLook.x * 0.8, iLook.x * 1.8 + 2.0, dc);
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`
const CUE_VEIL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vQ;
  varying float vA;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float d2 = dot(vQ, vQ);
    float a = vA * exp(-d2 * 3.2) * (1.0 - smoothstep(0.8, 1.0, sqrt(d2)));
    gl_FragColor = vec4(uColor, a);
    #include <fog_fragment>
  }
`
function makeCueVeil() {
  const n = CUE_VEIL.puffs * CUE_VEIL.per
  const base = new THREE.PlaneGeometry(2, 2)
  const geo = new THREE.InstancedBufferGeometry()
  geo.index = base.index
  geo.attributes.position = base.attributes.position
  geo.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3))
  geo.setAttribute('iLook', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2))
  geo.instanceCount = 0
  const material = new THREE.ShaderMaterial({
    vertexShader: CUE_VEIL_VERTEX,
    fragmentShader: CUE_VEIL_FRAGMENT,
    uniforms: { ...THREE.UniformsLib.fog, uColor: { value: new THREE.Color('#ECE7F8') }, uGain: { value: 1 } },
    transparent: true,
    depthWrite: false,
    fog: true,
  })
  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}
/** Each frame: the veils where the commons' puffs are now (CueVeil). */
function writeCueVeil(veil, commons, t, gain = 1) {
  const V = CUE_VEIL
  veil.material.uniforms.uGain.value = gain
  const [c0, c1] = V.range
  // (Study 39: between the commons' steps, so the veils move continuously.)
  const puffs = [...commons.drawn()].filter((q) => q.s > c0).sort((a, b) => b.s - a.s).slice(0, V.puffs)
  const at = veil.geometry.attributes.iAt
  const look = veil.geometry.attributes.iLook
  let n = 0
  for (const q of puffs) {
    const id = q.p.id
    // (On a log scale: a breath fresh from a release, and the same half a minute on, spread thin, both show.)
    const k = Math.min(1, Math.log(q.s / c0) / Math.log(c1 / c0))
    const show = V.most * Math.sqrt(k) * Math.min(1, q.age / V.rise)
    const floor = commons.floorAt(q.x, q.z)
    for (let j = 0; j < V.per; j++) {
      // (Each veil's place in the puff, its own: from the puff's id; turning slowly, as air does in a puff.)
      const h1 = Math.sin(id * 12.9898 + j * 78.233) * 43758.5453
      const h2 = Math.sin(id * 39.346 + j * 11.135) * 24634.6345
      const f1 = h1 - Math.floor(h1)
      const f2 = h2 - Math.floor(h2)
      const ang = f1 * 6.283 + t * 0.06 * (j % 2 ? 1 : -1)
      const rad = q.r * 0.6 * Math.sqrt(f2)
      at.array.set([q.x + Math.cos(ang) * rad, floor + V.height[0] + (V.height[1] - V.height[0]) * f2, q.z + Math.sin(ang) * rad], n * 3)
      look.array.set([q.r * (V.size[0] + (V.size[1] - V.size[0]) * f1), show], n * 2)
      n++
    }
  }
  veil.geometry.instanceCount = n
  at.needsUpdate = true
  look.needsUpdate = true
}
function CueVeil({ commons, gain = 1 }) {
  const veil = useMemo(() => makeCueVeil(), [])
  useEffect(() => () => {
    veil.geometry.dispose()
    veil.material.dispose()
  }, [veil])
  useFrame((state) => writeCueVeil(veil, commons, state.clock.elapsedTime, gain))
  return <primitive object={veil} />
}

/** Study 39 (M5R2S): each frame, which residents the cue has reached (lib/signal.js); `window.__signal` for checks. */
function AckDriver({ acknowledging, lifecycles }) {
  useFrame((state) => acknowledging.update(lifecycles, state.clock.elapsedTime))
  useEffect(() => {
    window.__signal = acknowledging
    return () => {
      delete window.__signal
    }
  }, [acknowledging])
  return null
}

/**
 * M4C, for verification only (not for a visitor): the commons as it is, drawn plainly. Each puff a ring on the
 * ground (its radius; brighter as it is stronger); each release within the last minute a short post where it
 * was; each response (a resident letting go at the cue) a line from it to the release that gave it most
 * (`responses[].from`, as the commons recorded it). On with `window.__cueDebug = true` or `?cuedebug`.
 */
function makeCueDebug() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 4096), 3))
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(6 * 4096), 3))
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false })
  const seg = new THREE.LineSegments(geo, material)
  seg.frustumCulled = false
  seg.renderOrder = 20
  return seg
}
/** Each frame: the commons drawn plainly, or nothing (CueDebug). */
function writeCueDebug(lines, commons, on) {
  lines.visible = !!on
  if (!on) return
  const P = lines.geometry.attributes.position.array
  const C = lines.geometry.attributes.color.array
  let v = 0
  const seg = (a, b, col) => {
    if (v + 2 > 2 * 4096) return
    P.set(a, v * 3)
    P.set(b, v * 3 + 3)
    C.set(col, v * 3)
    C.set(col, v * 3 + 3)
    v += 2
  }
  for (const q of commons.now()) {
    const k = Math.min(1, q.s / 0.012)
    if (k < 0.02) continue
    const y = commons.floorAt(q.x, q.z) + 0.05
    const col = [0.2 + 0.8 * k, 0.9, 1.0]
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * 6.283
      const a1 = ((i + 1) / 24) * 6.283
      seg([q.x + Math.cos(a0) * q.r, y, q.z + Math.sin(a0) * q.r], [q.x + Math.cos(a1) * q.r, y, q.z + Math.sin(a1) * q.r], col)
    }
  }
  const recent = commons.n - 60 / commons.K.step
  for (let i = commons.releases.length - 1; i >= 0 && commons.releases[i].n >= recent; i--) {
    const e = commons.releases[i]
    const y = commons.floorAt(e.x, e.z)
    seg([e.x, y, e.z], [e.x, y + 2.5, e.z], [1.0, 0.75, 0.3])
  }
  for (const r of commons.responses) {
    if (!r.from || commons.n - r.n > 90 / commons.K.step) continue
    const src = [...commons.releases].reverse().find((e) => e.colony === r.from.colony && e.resident === r.from.resident && e.n <= r.n)
    if (!src) continue
    const y0 = commons.floorAt(src.x, src.z) + 2.5
    const y1 = commons.floorAt(r.at[0], r.at[1]) + 2.5
    seg([src.x, y0, src.z], [r.at[0], y1, r.at[1]], [1.0, 0.35, 0.6])
    seg([r.at[0], y1 - 2.5, r.at[1]], [r.at[0], y1, r.at[1]], [1.0, 0.35, 0.6])
  }
  lines.geometry.setDrawRange(0, v)
  lines.geometry.attributes.position.needsUpdate = true
  lines.geometry.attributes.color.needsUpdate = true
}
function CueDebug({ commons }) {
  const lines = useMemo(() => makeCueDebug(), [])
  useEffect(() => () => {
    lines.geometry.dispose()
    lines.material.dispose()
  }, [lines])
  const fromUrl = useMemo(() => typeof location !== 'undefined' && new URLSearchParams(location.search).has('cuedebug'), [])
  useFrame(() => writeCueDebug(lines, commons, fromUrl || window.__cueDebug))
  return <primitive object={lines} />
}

/**
 * Study 32, for verification only (not for a visitor): the material cycle as the lifecycles recorded it, drawn
 * plainly over the world, and listed. For each colony within `near` m of the eye, over the last `window` s:
 *   - a release: a post where the film came away (gold);
 *   - a film's flight: its path, sampled here as it flies (amber);
 *   - a settle: a ring as wide as the film's matter (orange);
 *   - a place waiting for its matter to rest (`wait`): a cross (blue);
 *   - a new resident: a ring as wide as the footprint it gathers from, and a line to each settle of the
 *     residents it gathered from (`form.on`) within that reach (green);
 *   - an old contour weathering (`?weather` only): a ring where it returns its matter (brown);
 *   - (Study 43, `inherit`) at a new resident, arrows: the way its matter came (blue, longer as those ways agree),
 *     the lean the deposit alone would give it (grey), and the lean it took (green).
 * And a panel listing the nearest colony's events in world seconds since arrival: ids, places, matter.
 * On with `?cycledebug` or `window.__cycleDebug = true`. It reads the lifecycles; nothing here writes to them.
 */
const CYCLE_DEBUG = {
  window: 150,
  near: 30,
  every: 0.25,
  colors: { release: [1.0, 0.83, 0.42], flight: [0.94, 0.63, 0.25], settle: [1.0, 0.48, 0.24], wait: [0.5, 0.83, 1.0], form: [0.36, 0.88, 0.54], weather: [0.63, 0.44, 0.23], way: [0.45, 0.62, 1.0], before: [0.62, 0.62, 0.66] },
}
const CYCLE_DEBUG_MAX = 6 * 8192
function makeCycleDebug() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * CYCLE_DEBUG_MAX), 3))
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * CYCLE_DEBUG_MAX), 3))
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false })
  const seg = new THREE.LineSegments(geo, material)
  seg.frustumCulled = false
  seg.renderOrder = 21
  const panel = document.createElement('pre')
  panel.className = 'habitat-cycle-debug'
  return { seg, panel, paths: new Map(), at: -1e9 }
}
/** World seconds since arrival, for a lifecycle's own time. */
const worldSeconds = (l, t) => +(t - l.worldOffset * LIFECYCLE.step).toFixed(1)
const fmt = (v, d = 2) => (v ?? 0).toFixed(d)
/** Each frame: the cycle drawn plainly, and now and then listed (CycleDebug). */
function writeCycleDebug(D, lifecycles, cam, look, on, now) {
  D.seg.visible = !!on
  D.panel.style.display = on ? '' : 'none'
  if (!on) return
  const K = CYCLE_DEBUG
  const P = D.seg.geometry.attributes.position.array
  const C = D.seg.geometry.attributes.color.array
  let v = 0
  const seg = (a, b, col) => {
    if (v + 2 > CYCLE_DEBUG_MAX) return
    P.set(a, v * 3)
    P.set(b, v * 3 + 3)
    C.set(col, v * 3)
    C.set(col, v * 3 + 3)
    v += 2
  }
  const ring = (l, x, z, r, col, lift = 0.04) => {
    const y = l.groundAt(x, z) + lift
    for (let i = 0; i < 28; i++) {
      const a0 = (i / 28) * 6.283
      const a1 = ((i + 1) / 28) * 6.283
      seg([x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], col)
    }
  }
  const near = lifecycles.filter((l) => Math.hypot(l.colony.x - cam.x, l.colony.z - cam.z) < K.near + l.colony.radius)
  // Listed: the colony nearest where the eye is looking, a few metres ahead.
  const ahead = [cam.x + look.x * 6, cam.z + look.z * 6]
  const nearest = near.reduce((a, l) => (!a || Math.hypot(l.colony.x - ahead[0], l.colony.z - ahead[1]) < Math.hypot(a.colony.x - ahead[0], a.colony.z - ahead[1]) ? l : a), null)
  const listed = []
  for (const l of near) {
    const from = l.t - K.window
    // Each film's path, as it flies (a record for this view only).
    for (const f of l.films) {
      if (f.state !== 'flight') continue
      let path = D.paths.get(`${l.colony.index}:${f.id}`)
      if (!path) D.paths.set(`${l.colony.index}:${f.id}`, (path = { pts: [], t: -1e9, l }))
      if (l.t - path.t >= 0.2) {
        path.pts.push([f.p[0], f.p[1], f.p[2]])
        path.t = l.t
      }
    }
    let first = l.log.length
    while (first > 0 && l.log[first - 1].t >= from) first--
    for (let k = first; k < l.log.length; k++) {
      const e = l.log[k]
      if (e.kind === 'release') {
        const y = l.groundAt(e.at[0], e.at[1])
        seg([e.at[0], y, e.at[1]], [e.at[0], y + 1.1, e.at[1]], K.colors.release)
      } else if (e.kind === 'settle' && e.at) {
        const m = l.films[e.film]?.matter ?? 0
        ring(l, e.at[0], e.at[1], 0.06 + 0.9 * Math.sqrt(m), K.colors.settle)
      } else if (e.kind === 'wait') {
        const y = l.groundAt(e.at[0], e.at[1]) + 0.05
        seg([e.at[0] - 0.15, y, e.at[1]], [e.at[0] + 0.15, y, e.at[1]], K.colors.wait)
        seg([e.at[0], y, e.at[1] - 0.15], [e.at[0], y, e.at[1] + 0.15], K.colors.wait)
      } else if (e.kind === 'form') {
        ring(l, e.at[0], e.at[1], LIFECYCLE.footprint, K.colors.form)
        const sources = Object.keys(e.on ?? {}).map((s) => +s.slice(1))
        const y0 = l.groundAt(e.at[0], e.at[1]) + 0.05
        for (const s of l.log) {
          if (s.t > e.t) break
          if (s.kind !== 'settle' || !s.at || !sources.includes(s.from)) continue
          if (Math.hypot(s.at[0] - e.at[0], s.at[1] - e.at[1]) > LIFECYCLE.footprint + 0.3) continue
          seg([e.at[0], y0, e.at[1]], [s.at[0], l.groundAt(s.at[0], s.at[1]) + 0.05, s.at[1]], K.colors.form)
        }
        if (e.inherited) {
          const arrow = (angle, len, col) => {
            const a = (angle * Math.PI) / 180
            const tip = [e.at[0] + Math.cos(a) * len, y0 + 0.03, e.at[1] + Math.sin(a) * len]
            seg([e.at[0], y0 + 0.03, e.at[1]], tip, col)
            for (const s of [-1, 1]) seg(tip, [tip[0] - Math.cos(a + s * 0.45) * 0.16, tip[1], tip[2] - Math.sin(a + s * 0.45) * 0.16], col)
          }
          if (e.inherited.way !== null) arrow(e.inherited.way, 0.5 + 0.7 * e.inherited.coherence, K.colors.way)
          arrow(e.inherited.before, 0.75, K.colors.before)
          arrow(e.inherited.lean, 1.05, K.colors.form)
        }
      } else if (e.kind === 'weather') {
        ring(l, e.at[0], e.at[1], 0.3, K.colors.weather)
      }
      if (l === nearest && e.kind !== 'respond' && e.kind !== 'reach' && e.kind !== 'arrive') listed.push(e)
    }
  }
  for (const [key, path] of D.paths) {
    const f = path.l.films[+key.split(':')[1]]
    const done = !f || f.state !== 'flight'
    if (done && path.l.t - path.t > K.window) {
      D.paths.delete(key)
      continue
    }
    const pts = done && f ? [...path.pts, f.p] : path.pts
    for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], K.colors.flight)
  }
  D.seg.geometry.setDrawRange(0, v)
  D.seg.geometry.attributes.position.needsUpdate = true
  D.seg.geometry.attributes.color.needsUpdate = true

  if (now - D.at < K.every || !nearest) return
  D.at = now
  const l = nearest
  const lines = []
  const g = l.ledger()
  lines.push(`colony ${l.colony.index}   world ${fmt(l.worldStep * LIFECYCLE.step, 1)} s since arrival   (?at= to begin later)`)
  lines.push(`ledger  bodies ${fmt(g.bodies, 3)}  flight ${fmt(g.flight, 3)}  residue ${fmt(g.residual, 3)}  contours ${fmt(g.contours, 3)}  out ${fmt(g.out, 3)}  = ${fmt(g.total, 4)} (began ${fmt(l.initial, 4)})`)
  lines.push(`forms where ≥ ${l.start} lies within ${LIFECYCLE.footprint} m, lain ≥ ${LIFECYCLE.rest} s${l.weather ? '   · weathering on' : ''}${l.inherit ? '   · inheriting its lean' : ''}`)
  lines.push('residents')
  for (const r of l.residents) {
    if (r.stage === 'ended' && r.stageTime > K.window && !(r.weatheredAt > l.t - K.window)) continue
    lines.push(`  #${r.id}  ${r.stage.padEnd(9)} ${fmt(r.stageTime, 0).padStart(4)} s  at ${fmt(r.desc.p[0])}, ${fmt(r.desc.p[2])}  body ${fmt(r.body, 3)}  contour ${fmt(r.contour, 3)}${r.need ? `  need ${fmt(r.need, 3)} taken ${fmt(r.taken, 3)}` : ''}`)
  }
  lines.push(`events, last ${K.window} s`)
  for (const e of listed.slice(-18)) {
    const w = worldSeconds(l, e.t).toFixed(1).padStart(6)
    if (e.kind === 'release') lines.push(`  ${w}  release  #${e.resident} → film ${e.film}  ${e.matter}  at ${e.at.join(', ')}`)
    else if (e.kind === 'settle') lines.push(`  ${w}  settle   film ${e.film} (of #${e.from})  ${fmt(l.films[e.film]?.matter, 4)}  at ${e.at.join(', ')}  after ${e.flight} s`)
    else if (e.kind === 'wait') lines.push(`  ${w}  waiting  ${e.matter} at ${e.at.join(', ')}, lain ${e.lain} s`)
    else if (e.kind === 'form') {
      lines.push(`  ${w}  form     #${e.resident}  ${e.matter} at ${e.at.join(', ')}  from ${Object.entries(e.on ?? {}).map(([k, m]) => `${k} ${m}`).join(', ')}`)
      const i = e.inherited
      if (i) lines.push(`                 inherits: its matter came ${i.way ?? '—'}° (agreeing ${i.coherence}); lean ${i.before}° → ${i.lean}°`)
    }
    else if (e.kind === 'stage') lines.push(`  ${w}  stage    #${e.resident} ${e.stage}`)
    else if (e.kind === 'weather') lines.push(`  ${w}  weather  #${e.resident} begins returning ${e.spare} at ${e.at.join(', ')}`)
    else if (e.kind === 'lost') lines.push(`  ${w}  lost     film ${e.film} ${e.matter}`)
  }
  D.panel.textContent = lines.join('\n')
}
/**
 * Study 45, for verification only (not for a visitor): B as the simulation has it (lib/support.js), drawn plainly
 * and listed. The tissue's strands (blue) and roots (grey); each parcel moving (an amber post, and a line to the
 * resident it is for); each arrival in the last 30 s (a green ring at that resident's foot); each need's puff in the
 * air (a rose ring: information, no matter). A panel lists the B events nearest the eye, the residents in them, and
 * the world's ledger: every colony's matter, what has been given, received and is in transit.
 * On with `?supportdebug` or `window.__supportDebug = true`. It reads the simulation; nothing here writes to it.
 */
const SUPPORT_DEBUG_MAX = 6 * 4096
function makeSupportDebug() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * SUPPORT_DEBUG_MAX), 3))
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * SUPPORT_DEBUG_MAX), 3))
  const seg = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false }))
  seg.frustumCulled = false
  seg.renderOrder = 21
  const panel = document.createElement('pre')
  panel.className = 'habitat-cycle-debug'
  return { seg, panel, at: -1e9 }
}
function writeSupportDebug(D, lifecycles, cam, on, now) {
  D.seg.visible = !!on
  D.panel.style.display = on ? '' : 'none'
  if (!on) return
  const S = lifecycles[0].support
  const commons = lifecycles[0].commons
  const P = D.seg.geometry.attributes.position.array
  const C = D.seg.geometry.attributes.color.array
  let v = 0
  const seg = (a, b, col) => {
    if (v + 2 > SUPPORT_DEBUG_MAX) return
    P.set(a, v * 3)
    P.set(b, v * 3 + 3)
    C.set(col, v * 3)
    C.set(col, v * 3 + 3)
    v += 2
  }
  const ring = (x, y, z, r, col) => {
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * 6.283
      const a1 = ((i + 1) / 24) * 6.283
      seg([x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], col)
    }
  }
  const path = (g, col) => {
    const p = g.pts
    for (let k = 3; k < p.length; k += 3) seg([p[k - 3], p[k - 2] + 0.05, p[k - 1]], [p[k], p[k + 1] + 0.05, p[k + 2]], col)
  }
  for (const g of S.strands ?? []) path(g, [0.45, 0.62, 1.0])
  for (const g of S.roots.values()) path(g, [0.62, 0.62, 0.68])
  const life = (c) => lifecycles.find((l) => l.colony.index === c)
  const foot = (to) => life(to.colony)?.residents.find((r) => r.id === to.resident)?.desc.p
  for (const q of S.parcels) {
    if (q.state !== 'moving') continue
    seg([q.p[0], q.p[1], q.p[2]], [q.p[0], q.p[1] + 0.9, q.p[2]], [1.0, 0.8, 0.4])
    const f = foot(q.to)
    if (f) seg([q.p[0], q.p[1] + 0.9, q.p[2]], [f[0], f[1] + 0.9, f[2]], [1.0, 0.55, 0.45])
  }
  const n = commons.n
  for (const a of S.arrivals) {
    if (n - a.n > 300) continue
    const l = life(a.to.colony)
    if (l) ring(a.at[0], l.groundAt(a.at[0], a.at[1]) + 0.05, a.at[1], 0.35, [0.36, 0.88, 0.54])
  }
  for (const q of commons.now()) {
    if (q.p.kind !== 'need' || q.s < 1e-4) continue
    ring(q.x, commons.floorAt(q.x, q.z) + 0.08, q.z, q.r, [1.0, 0.5, 0.72])
  }
  D.seg.geometry.setDrawRange(0, v)
  D.seg.geometry.attributes.position.needsUpdate = true
  D.seg.geometry.attributes.color.needsUpdate = true

  if (now - D.at < 0.25) return
  D.at = now
  const lines = []
  let start = 0
  let held = 0
  let given = 0
  let received = 0
  for (const l of lifecycles) {
    const g = l.ledger()
    start += l.initial
    held += g.bodies + g.flight + g.residual + g.contours + l.lost + l.unrecorded
    given += l.given
    received += l.received
  }
  const transit = S.inTransit()
  const w0 = lifecycles[0]
  lines.push(`B · world ${fmt(w0.worldStep * LIFECYCLE.step, 1)} s since arrival`)
  lines.push(`ledger  all matter ${fmt(held + transit, 5)} (began ${fmt(start, 5)})   given ${fmt(given, 4)}  received ${fmt(received, 4)}  in transit ${fmt(transit, 4)}`)
  // B's events near the eye, from every colony, in world seconds.
  const near = lifecycles.filter((l) => Math.hypot(l.colony.x - cam.x, l.colony.z - cam.z) < 18)
  const events = []
  // (In world seconds: each lifecycle keeps its own clock.)
  for (const l of near) for (const e of l.log) if (['need', 'give', 'arrive', 'wake'].includes(e.kind) && l.t - e.t < 240) events.push({ l, e, w: worldSeconds(l, e.t) })
  events.sort((a, b) => a.w - b.w)
  const who = new Set()
  lines.push('events, last 240 s')
  for (const { l, e, w: ws } of events.slice(-14)) {
    const w = ws.toFixed(1).padStart(6)
    const c = l.colony.index
    if (e.kind === 'need') lines.push(`  ${w}  need    c${c} #${e.resident} at ${fmt(e.fill, 2)} of its need (a cue: no matter)`)
    else if (e.kind === 'give') lines.push(`  ${w}  give    c${c} #${e.resident} → c${e.to.colony} #${e.to.resident}  ${e.matter}${e.spent ? ' (its spending)' : ''}  parcel ${e.parcel}`)
    else if (e.kind === 'arrive') lines.push(`  ${w}  arrive  c${c} #${e.resident}  ${e.matter}  parcel ${e.parcel}, at its foot`)
    else if (e.kind === 'wake') lines.push(`  ${w}  wake    c${c} #${e.resident}`)
    if (e.kind === 'need' || e.kind === 'arrive') who.add(l.colony.index + ':' + e.resident)
    if (e.kind === 'give') who.add(e.to.colony + ':' + e.to.resident)
  }
  lines.push('receivers')
  for (const k of who) {
    const [c, id] = k.split(':').map(Number)
    const r = life(c)?.residents.find((o) => o.id === id)
    if (!r) continue
    const sup = Object.entries(r.takenFrom ?? {}).filter(([s]) => s.includes('support')).reduce((a, [, m]) => a + m, 0)
    lines.push(`  c${c} #${id}  ${r.stage.padEnd(9)} ${fmt(r.body / r.need, 2)} of its need   arrived ${fmt(r.supportIn, 4)}   taken up of it ${fmt(sup, 4)}`)
  }
  D.panel.textContent = lines.join('\n')
}
function SupportDebug({ lifecycles }) {
  const D = useMemo(() => makeSupportDebug(), [])
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    document.body.appendChild(D.panel)
    return () => {
      D.panel.remove()
      D.seg.geometry.dispose()
      D.seg.material.dispose()
    }
  }, [D])
  const fromUrl = useMemo(() => typeof location !== 'undefined' && new URLSearchParams(location.search).has('supportdebug'), [])
  useFrame((state) => writeSupportDebug(D, lifecycles, camera.position, fromUrl || window.__supportDebug, state.clock.elapsedTime))
  return <primitive object={D.seg} />
}

function CycleDebug({ lifecycles }) {
  const D = useMemo(() => makeCycleDebug(), [])
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    document.body.appendChild(D.panel)
    return () => {
      D.panel.remove()
      D.seg.geometry.dispose()
      D.seg.material.dispose()
    }
  }, [D])
  const fromUrl = useMemo(() => typeof location !== 'undefined' && new URLSearchParams(location.search).has('cycledebug'), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame((state) => writeCycleDebug(D, lifecycles, camera.position, camera.getWorldDirection(look), fromUrl || window.__cycleDebug, state.clock.elapsedTime))
  return <primitive object={D.seg} />
}

/**
 * Study 35 (M5R2): which pocket the visitor is attending to, for the quieting of distant membranes (`farQuiet`,
 * FAR_FOCUS). Pockets are the colonies linked within `link` units of one another; the one attended to is the one
 * whose nearest colony's edge is nearest the visitor, its reach that colony group's extent and `margin`. Eased
 * over `ease` s, so walking from one pocket to the next hands the attention over rather than switching it.
 */
function pocketsOf(colonies, link) {
  const group = colonies.map((_, k) => k)
  const find = (k) => (group[k] === k ? k : (group[k] = find(group[k])))
  colonies.forEach((a, i) => colonies.forEach((b, j) => {
    if (j > i && Math.hypot(a.x - b.x, a.z - b.z) < link) group[find(i)] = find(j)
  }))
  const by = new Map()
  colonies.forEach((c, k) => {
    const g = find(k)
    if (!by.has(g)) by.set(g, [])
    by.get(g).push(c)
  })
  return [...by.values()].map((cs) => {
    const x = cs.reduce((a, c) => a + c.x, 0) / cs.length
    const z = cs.reduce((a, c) => a + c.z, 0) / cs.length
    return { cs, x, z, reach: Math.max(...cs.map((c) => Math.hypot(c.x - x, c.z - z) + c.radius)) }
  })
}
function writeFocus(focus, pockets, cam, dt, F) {
  let best = null
  let near = Infinity
  for (const p of pockets) {
    const d = Math.min(...p.cs.map((c) => Math.hypot(c.x - cam.x, c.z - cam.z) - c.radius))
    if (d < near) {
      near = d
      best = p
    }
  }
  if (!best) return
  const v = focus.value
  const k = v.w === 0 ? 1 : 1 - Math.exp(-dt / F.ease)
  v.x += (best.x - v.x) * k
  v.y += (best.z - v.y) * k
  v.z += (best.reach + F.margin - v.z) * k
  v.w = F.spare
}
function FocusDriver({ colonies, config }) {
  const camera = useThree((s) => s.camera)
  const pockets = useMemo(() => pocketsOf(colonies, config.link), [colonies, config])
  useEffect(() => () => FAR_FOCUS.value.set(0, 0, 0, 0), [])
  useFrame((_, delta) => writeFocus(FAR_FOCUS, pockets, camera.position, Math.min(delta, 0.1), config))
  return null
}

/**
 * Study 36 (M5R2C): a mature Core placed for review (`corePreview`): built off the page's thread from its
 * SYNTHETIC history (lib/core.js, lib/coreWorker.js), at a test place, its foot set into the ground there. Not
 * part of the simulation: nothing reads it, and it reads nothing. Its vertices, in the world, are what the
 * visitor meets.
 */
function useCorePreview(config, world) {
  const [core, setCore] = useState(null)
  useEffect(() => {
    if (!config) return undefined
    const worker = new Worker(new URL('./lib/coreWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      if (e.data.error) console.error('Habitat: the Core preview could not be built', e.data.error)
      else setCore(e.data.core)
    }
    worker.postMessage({ id: 1, options: config.build })
    return () => worker.terminate()
  }, [config])
  return useMemo(() => {
    if (!config || !core) return null
    const [x, z] = config.at
    const g = (gx, gz) => world.groundY(...world.toUV(gx, gz))
    // Its foot set into the ground: as low as the ground under it reaches, and a little into it.
    const r = (core.form.foot / 2) * config.scale
    let low = g(x, z)
    for (let k = 0; k < 12; k++) low = Math.min(low, g(x + Math.cos((k / 12) * Math.PI * 2) * r * 0.7, z + Math.sin((k / 12) * Math.PI * 2) * r * 0.7))
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(x, low - 0.05 * config.scale, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), config.yaw ?? 0), new THREE.Vector3(config.scale, config.scale, config.scale))
    const met = metOf(core.kind === 'grown' ? [core.mass.mesh.position, core.sheets.position] : [core.mesh.position], matrix)
    return { core, matrix, met }
  }, [config, core, world])
}
/** Every third vertex, in the world. */
function metOf(lists, matrix) {
  const met = new Float32Array(lists.reduce((n, p) => n + Math.ceil(p.length / 9) * 3, 0))
  const v = new THREE.Vector3()
  let o = 0
  for (const p of lists) {
    for (let i = 0; i < p.length; i += 9, o += 3) {
      v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(matrix)
      met[o] = v.x
      met[o + 1] = v.y
      met[o + 2] = v.z
    }
  }
  return met
}
function CorePreview({ preview, look }) {
  if (preview.core.kind === 'grown') return <CoreGrown core={preview.core} look={look} matrix={preview.matrix} name="core-preview" />
  return <CorePreviewFirst preview={preview} look={look} />
}
function CorePreviewFirst({ preview, look }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(preview.core.mesh.position, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(preview.core.mesh.normal, 3))
    g.setIndex(new THREE.BufferAttribute(preview.core.mesh.index, 1))
    g.computeBoundingSphere()
    return g
  }, [preview])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <CoreGlass geometry={geometry} volume={preview.core.volume} look={look} matrix={preview.matrix} name="core-preview" />
}

function WaterCue({ cue, world }) {
  const camera = useThree((s) => s.camera)
  useFrame((_, delta) => {
    const { x, y, z } = camera.position
    const over = world.groundY(...world.toUV(x, z)) < world.waterY - 0.01 && Math.abs(x) < world.size / 2 && Math.abs(z) < world.size / 2
    const v = cue.value
    v.x = x
    v.y = z
    v.z = y - world.waterY
    v.w += ((over ? 1 : 0) - v.w) * Math.min(1, delta / 0.4)
  })
  return null
}

/**
 * The way back to Explore: a small arrow in the corner, its label shown on
 * hover or focus, so the world stays clear. Under a pale sky (D's look and
 * after) it is drawn in a dark ink, since Explore's pale one would vanish
 * there. A study's title sits beneath it.
 */
function HabitatCorner({ title, pale }) {
  return (
    <div className={`habitat-corner${pale ? ' is-pale' : ''}`}>
      <a className="habitat-back" href="/" onClick={softLink('/')}>
        <span className="habitat-back-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M17.5 12H6.5M11 7.5 6.5 12l4.5 4.5" />
          </svg>
        </span>
        <span className="habitat-back-label">Back to Explore</span>
      </a>
      {title && <p className="habitat-title">{title}</p>}
    </div>
  )
}

/**
 * Which space the path asks for: `/habitat` the featured one (FEATURED),
 * `/habitat/<key>` each space by its key (`v0`, `a` … `m2`).
 */
const spaceKey = (path) => path.split('/')[2] || null
const spaceOf = (path) => SPACES[spaceKey(path)] ?? SPACES[FEATURED]

/**
 * How the visitor moves: the space's own (smooth in C; as before elsewhere),
 * or, to compare, `?motion=smooth` or `?motion=classic` on any of them.
 */
const QUERY = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const MOTION = QUERY.get('motion')

/**
 * Visual comparisons (docs/15-habitat-c-visual.md), on any Habitat page:
 * `?look=soft` (LOOKS in lib/habitat.js) and `?canopy=0` (C's canopy
 * hidden: neither drawn nor met). Neither changes the world, its ecology or
 * where the visitor arrives.
 */
const LOOK_ASKED = QUERY.get('look')
/** Study 23's development inspector (`?perceive=1`): what the resident nearest the visitor could read. */
const PERCEIVE = QUERY.get('perceive') === '1'
/** Study 23's experiment (`?respond=matter`, spaces with a commons only): the cue sets off a resident by its gathered cue weighed by its fullness, not only a full one (Lifecycle `respond`). */
const RESPOND = QUERY.get('respond') === 'matter' ? 'matter' : 'full'
const CANOPY_ASKED = QUERY.get('canopy')
/** Study 32's longevity proposal (`?weather`, opt-in on any Habitat page): old contours weather back into the residue (Lifecycle `weather`). Off: the simulation as before. */
const WEATHER_ASKED = QUERY.has('weather')
/** Study 32 (debug, to reproduce a sequence): `?at=140` begins 140 s after arrival, every lifecycle run there together first. */
const AHEAD = Math.max(0, Number(QUERY.get('at')) || 0)
// C04's weathering study (docs/79): `?weatherLook=<colony>:<resident>` draws that one contour by what it still holds
// (LifecycleLayer weatherLookOf), on ahab12 only; `window.__weatherLook.on = false` shows it as drawn now, to compare.
const WEATHER_LOOK = (() => {
  const m = /^(\d+):(\d+)$/.exec(QUERY.get('weatherLook') ?? '')
  // (docs/80: `&weatherStyle=nacre|lace|drape`, one of three approaches; `window.__weatherLook.clock`, a visual study
  // clock, 0 just ended .. 3 incorporated, in place of the simulation's phase.)
  return m ? { colony: +m[1], id: +m[2], on: true, style: QUERY.get('weatherStyle'), clock: null } : null
})()
if (WEATHER_LOOK && typeof window !== 'undefined') window.__weatherLook = WEATHER_LOOK
// docs/85: the space's farewell for every resident that ends, phased by the world (`?farewell=0`: none, to compare).
const FAREWELL_OFF = QUERY.get('farewell') === '0'
// docs/87-88 (C05, art-direction prototypes, ahab12 only): `?history=A|B|S88|skins` reads each place's history from
// the stored run at world 6 h (seed 0, so open it with `&at=21600`): A and B as material conditions (docs/87), S88 the
// staged endpoints (docs/88). `window.__history.apply('A' | 'B' | 'S88' | 'skins' | 'now')` switches live.
const HISTORY_LOOK = QUERY.get('history')
// docs/89 (C06-A, an art-direction study): `?world=A|B|C|D` lays one of four directions over the whole world (`ref`: the
// Habitat as drawn); `window.__worldLook.apply(...)` switches live. Off unless asked.
const WORLD_ASKED = QUERY.get('world')
// docs/91 (C06 Residual Afterglow): a staged global decline, how far toward the look's endpoint (`?decline=0..1`, 1 if
// not given). Staged for a visual study; not a simulated condition.
const WORLD_STAGE = QUERY.has('decline') ? Math.min(1, Math.max(0, Number(QUERY.get('decline')) || 0)) : 1
// docs/93 (C06, Study 93, a visual prototype): `?collective=live` gives each colony's own architecture (and its
// landmarks) its collective body's condition (lib/collectiveBody.js), observed from the simulation as it steps (installed
// here, before any lifecycle steps); staged states for comparison through `window.__collective.stage(...)`. Off unless
// asked.
const COLLECTIVE_ASKED = QUERY.get('collective')
if (COLLECTIVE_ASKED) enableCollective()
// docs/97 (C06, Study 97, research only): `?reach=nurse|reach3` runs C2, the collective body as a reach
// (lib/c2page.js), live in this world, from arrival on. Off unless asked.
// docs/106 (C06, Study 106, research only, ahab12 only): `?eco=1`, the integrated experimental world, each part
// switchable: C2 `renew` (an empty colony's ground reclaimed, a companion for a lone founder; `&circ=nurse` Study 97's,
// `&circ=0` none), the ecology observer (lib/ecologyObserver.js, read-only, `window.__ecology`), the ecological
// atmosphere drawn from it (`&atmo=0` none; `&atmo=EM|FL|AG|QU` one condition staged, for review), and the gathering
// tissue across the world (`&tissue=0` none; `window.__anatomy.world`). Off unless asked.
const ECO_ASKED = QUERY.get('eco') && /\/habitat\/ahab12(\/|$)/.test(window.location.pathname)
const ECO_ATMO = ECO_ASKED && QUERY.get('atmo') !== '0' ? QUERY.get('atmo') ?? 'live' : null
const REACH_ASKED = QUERY.get('reach') ?? (ECO_ASKED && QUERY.get('circ') !== '0' ? QUERY.get('circ') ?? 'renew' : null)
// docs/98 (C06, Study 98, research only): `?anatomy=1` stages a material anatomy for colony 9's great arch
// (lib/tissueAnatomy.js, window.__anatomy); `?anatomy=b`, Study 98B's growth and giving. Nothing unless asked.
if (QUERY.get('anatomy')) installAnatomy(QUERY.get('anatomy'))
else if (ECO_ASKED && REACH_ASKED && QUERY.get('tissue') !== '0') installAnatomy('world')
// (Accreted Habitat review, docs/66: `?speed=` runs the simulation that many times faster after arrival; shown in a
// corner with the simulation's time, as is `?at=` when given. Off unless asked.)
const SPEED = Math.max(0, Number(QUERY.get('speed')) || 0)
/**
 * (Final Review polish) The featured Habitat as the public sees it: no study controls (04, 02, Core, Cycle) and no
 * study title. `?controls=1` shows them there as before; every other space always shows them. Only what is shown
 * changes: each control keeps the space's own default.
 */
const CONTROLS_ASKED = QUERY.get('controls') === '1'
/**
 * Study 39 (`?quietair`, for checking only): the air's decoration hidden (dust, the colonies' lingering grains,
 * wisps, haze), so what the simulation carries (films, the cue) can be told from it. Nothing simulated changes.
 */
const QUIET_AIR = QUERY.has('quietair')
/** Study 39b (`?strand`, M5R2S): the first prototype's drawing (the strand, the wisps' colour), for comparison. */
const STRAND_ASKED = QUERY.has('strand')

/**
 * Study 32 (M4M): the material cycle's presentation, revised, to compare in place with M4C's. In the revised one
 * the cue's veils are quieter (`veil`, their opacity's share), so are the colonies' lingering grains in the air
 * (`lingering`: decoration the simulation does not carry, the same size as its films), and 04C′ carries no
 * exchange from the lifecycles' settles and forms (the simulation moves no matter through it); the residents,
 * films and residue are drawn by LifecycleLayer's `cycle`.
 */
const CYCLE_VIEW = { veil: 0.6, lingering: 0.35 }

/** C's canopy: the bloom film, quieter (see Formation). */
const CANOPY_LOOK = { tint: '#C9C8EE', gain: 1.0, edgeGlow: 0.16, specular: 0.08 }

/**
 * The Habitat's lifecycles: each its own simulation, begun with the page. In D
 * each has already lived its colony's age (composed.ages), run before the
 * first frame, by its own rules and clock. `weather` (Study 32, opt-in): old
 * contours weather back into the residue.
 */
function buildLifecycles({ H, world, scatter, history, field, streamLook, composed, size, air, weather = false, ahead = 0, dormancy = H.dormancy ?? null, exchange = H.exchange ?? false, support = H.support ?? false, inherit = !!H.inherit && QUERY.get('inherit') !== '0', start = H.start ?? null }) {
  // M1: the commons the lifecycles share (lib/morph.js); none elsewhere.
  // Made here, with them, so a second build (React's StrictMode) has its own.
  // (Study 39, M5R2S: `cueOwnColony`, a resident's own puffs are its own colony's: lib/morph.js `ownByColony`.)
  const commons = H.morph ? new Commons({ world, air, ...(H.cueOwnColony ? { rules: { ...MORPH, ownByColony: true } } : {}) }) : null
  // Study 41 (opt-in): one exchange the lifecycles share, so a film settling on another colony's ground is handed to it.
  const shared = exchange && dormancy ? new Exchange() : null
  // Study 42 (opt-in, with the exchange and the commons): one tissue the lifecycles share, through which a need is answered.
  // (`support` may be an object of rules over SUPPORT's, for comparisons: remake({ support: { call: 0.45 } }).)
  const tissue = support && shared && commons ? new Support(support === true ? {} : { rules: { ...SUPPORT, ...support } }) : null
  const lives = composed.patches.map((patch, k, all) => {
    const life = new Lifecycle({
      world,
      scatter,
      history,
      field,
      streams: streamLook.lines,
      simParams: H.simParams,
      air,
      feedback: true,
      seed: patch.seed,
      colony: patch.colony,
      ...(patch.holds ? { holds: patch.holds } : {}),
      airNear: size > FIELD_SIZE,
      ...(commons ? { commons, worldOffset: Math.round((patch.age ?? 0) / LIFECYCLE.step), respond: RESPOND } : {}),
      ...(weather ? { weather } : {}),
      // Study 40 (opt-in): the lifecycle states (lib/lifecycle.js DORMANCY).
      ...(dormancy ? { dormancy } : {}),
      ...(shared ? { exchange: shared } : {}),
      ...(tissue ? { support: tissue } : {}),
      // Study 43 (opt-in; `?inherit=0`: the same world without it): a new resident leans the way its matter came.
      ...(inherit ? { inherit } : {}),
      // Study 43 (opt-in): the least matter a resident starts forming from (lib/lifecycle.js START).
      ...(start ? { start } : {}),
      // Accreted Habitat (docs/65, opt-in; a record only): how long each cell's matter has lain.
      ...(H.consolidate ? { consolidate: H.consolidate } : {}),
    })
    life.setWarm(H.warm)
    if (patch.age && !commons) prerun(life, patch.age)
    // Many lifecycles (D): each a little ahead of the next within one
    // step (under 0.1 s), so their steps fall on different frames.
    if (size > FIELD_SIZE) life.acc = (k / all.length) * LIFECYCLE.step
    return life
  })
  // M1: run together before arrival, on one world clock, so one's cue can reach another.
  if (commons) prerunTogether(lives, composed.patches.map((p) => p.age ?? 0))
  // C03 (`renew`, docs/77): renewal, and contour weathering, from arrival on; the world before arrival is as without it.
  if (H.renew) for (const l of lives) l.renewFrom(H.renew)
  // (docs/97: C2 from arrival on, before any `?at=` stepping, as the headless runner attaches it.)
  if (REACH_ASKED) attachC2(lives, world, REACH_ASKED)
  // (docs/106: the observer from arrival on, so `?at=` stepping is observed as the visitor's waiting would be.)
  if (ECO_ASKED) installObserver(Lifecycle, lives)
  // `?at=`: on past arrival, the same world steps the visitor would have waited through.
  if (ahead > 0) {
    if (commons) for (let k = Math.round(ahead / LIFECYCLE.step); k > 0; k--) for (const l of lives) l.stepOnce()
    else for (const l of lives) prerun(l, ahead)
  }
  return lives
}

export default function Habitat() {
  const root = useRef(null)
  const path = usePath()
  const asked = spaceOf(path)
  const base = useMemo(() => (STRAND_ASKED && asked.cueAck ? { ...asked, cueStrand: true, airSoft: false, cueFront: false, filmTrack: false } : asked), [asked])
  // The look asked for in the URL, else the space's own (C1's foundation), else none.
  const H = useMemo(() => withLook(base, LOOKS[LOOK_ASKED] ?? LOOKS[base.lookKey] ?? null), [base])
  // The featured Habitat is the site's own: no study title, and its study controls only with `?controls=1`.
  const studyUi = asked !== SPACES[FEATURED] || CONTROLS_ASKED
  const title = spaceKey(path) && studyUi ? H.title : null
  const paleSky = useMemo(() => new THREE.Color(H.render?.sky?.horizon ?? H.render?.background ?? '#000').getHSL({}).l > 0.5, [H])
  const showCanopy = CANOPY_ASKED ? CANOPY_ASKED !== '0' : !base.hideCanopy
  // The water reflects the look's horizon (and in D its zenith, in its own water colours), if it has them.
  const ground = useMemo(() => {
    const g = { ...H.ground }
    for (const key of ['skyHorizon', 'skyZenith', 'waterShallow', 'waterDeep']) if (g[key]) g[key] = new THREE.Color(g[key])
    if (g.colours) g.colours = Object.fromEntries(Object.entries(g.colours).map(([k, v]) => [k, new THREE.Color(v)]))
    return g
  }, [H])
  // (docs/89: the world look lays its terrain and water colours on this descriptor, which the terrain copies each frame.)
  useEffect(() => {
    if (WORLD_ASKED || ECO_ATMO) registerWorldGround(ground)
  }, [ground])
  // The slab's side: 26 units, or D's 48.
  const size = H.size ?? FIELD_SIZE

  useEffect(() => {
    if (!HISTORY_LOOK || H.key !== 'ahab12' || !applyHistoryPrototype(HISTORY_LOOK)) return undefined
    return clearHistory
  }, [H.key])

  // The world, once. (About half a second, on the main thread; D's about a second.)
  const derived = useMemo(() => deriveWorld({ params: H.params, simParams: H.simParams, scatter: H.scatter, size }), [H, size])
  const { world, scatter: foundScatter, history, field, streamLook, baseField } = derived
  // Study 33 (M5): some colonies moved, each as a whole, into pockets (lib/habitatPockets.js); everything after
  // this reads the moved scatter.
  const pocketed = useMemo(() => (H.pockets ? gatherPockets(world, foundScatter, { places: H.pockets.places, streams: streamLook.lines }) : null), [H, world, foundScatter, streamLook])
  const placedScatter = pocketed?.scatter ?? foundScatter
  // (For the pockets' own checks in the page: where each colony was found and went, and the streams.)
  const pocketsDebug = useMemo(() => ({ report: pocketed?.report ?? null, found: foundScatter, streams: streamLook.lines }), [pocketed, foundScatter, streamLook])
  // What the space places by its rule: thresholds or vessels, patches, encounter, arrival.
  const composed = useMemo(() => composeSpace(H, { world, scatter: placedScatter }), [H, world, placedScatter])
  const { scatter } = composed
  // Study 29 (M3T): the scatter as drawn, its whorl colonies' anchors drawn as the whorls' first members; the lifecycles live in `scatter`.
  const drawnScatter = composed.drawn ?? scatter
  const waterCue = useMemo(() => (H.waterCue ? { value: new THREE.Vector4(0, 0, 9, 0) } : null), [H])
  // The light held in matter: the colonies' own (thresholds hold none).
  const accumulation = useMemo(() => createAccumulationTexture(buildAccumulation(world, placedScatter)), [world, placedScatter])
  useEffect(() => () => accumulation.texture.dispose(), [accumulation])
  const residue = useMemo(() => strayResidue(world, scatter, { ...H.scatter, streams: streamLook.lines }, H.residue ?? undefined), [world, scatter, streamLook, H])
  const far = useMemo(
    () =>
      buildFarField({
        baseField,
        world,
        elevation: H.params.elevation,
        resolution: H.params.resolution,
        ...(H.look?.far?.sink !== undefined ? { sink: H.look.far.sink, flatten: H.look.far.flatten } : {}),
        ...(H.farTerrain ? { fine: 3.5, field } : {}),
        ...(H.horizon ? { horizon: H.horizon, sink: H.horizon.sink, flatten: H.horizon.flatten } : {}),
        // M3: the slab's seam with the far ground sealed.
        ...(H.seal ? { seal: H.seal } : {}),
      }),
    [baseField, world, H, field],
  )

  // The lifecycles (buildLifecycles).
  // The air's settings, held as a ref is (`current`), for the lifecycles and their commons.
  const airNow = useMemo(() => ({ current: { drift: H.air.drift, curl: H.air.curl, colony: H.air.colony } }), [H])
  // (Accreted Habitat spaces, docs/69: `?at=` steps the same world in slices of about 40 ms, the page staying
  // responsive, and the scene is entered only when it has arrived; elsewhere as before, at once.)
  const asyncAhead = AHEAD > 0 && !!H.accreted && !!H.morph
  const lifecycles = useMemo(() => buildLifecycles({ H, world, scatter, history, field, streamLook, composed, size, air: airNow, weather: WEATHER_ASKED, ahead: asyncAhead ? 0 : AHEAD }), [world, scatter, history, field, streamLook, H, composed, size, airNow, asyncAhead])
  const [prepared, setPrepared] = useState(!asyncAhead)
  const [preparing, setPreparing] = useState(0)
  useEffect(() => {
    if (!asyncAhead) return undefined
    const total = Math.round(AHEAD / LIFECYCLE.step)
    // (Kept on the lifecycles themselves, so a remount continues the steps and never repeats them.)
    const st = lifecycles.ahead ?? (lifecycles.ahead = { done: 0 })
    let cancelled = false
    let timer = 0
    const run = () => {
      if (cancelled) return
      const t0 = performance.now()
      while (st.done < total && performance.now() - t0 < 40) {
        for (const l of lifecycles) l.stepOnce()
        st.done++
      }
      // (Its progress drawn at whole percents only: re-rendering every slice slowed it.)
      const pct = Math.floor((100 * st.done) / total)
      if (pct !== st.pct) {
        st.pct = pct
        setPreparing(st.done / total)
      }
      if (st.done < total) timer = setTimeout(run, 0)
      else setPrepared(true)
    }
    timer = setTimeout(run, 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [lifecycles, asyncAhead])
  // Study 32: the same lifecycles built again from the same inputs, unrendered, for long comparisons (debug only).
  const remake = useMemo(() => (options = {}) => buildLifecycles({ H, world, scatter, history, field, streamLook, composed, size, air: { current: { drift: H.air.drift, curl: H.air.curl, colony: H.air.colony } }, ...options }), [world, scatter, history, field, streamLook, H, composed, size])
  const commons = lifecycles[0]?.commons ?? null
  // Study 39 (M5R2S): which residents the cue has actually reached, read from the commons (lib/signal.js).
  const acknowledging = useMemo(() => (H.cueAck && commons ? new Acknowledging(commons) : null), [H, commons])

  // The encounter: its membrane, built as the bloom layer builds it.
  const veil = composed.encounter
  const veilGeometry = useMemo(() => (veil ? buildBlooms([veil], world, new FormWriter()) : null), [veil, world])
  const membrane = useMemo(() => {
    if (!veilGeometry) return null
    const positions = [veilGeometry.film, veilGeometry.solid].filter((g) => g?.attributes?.position).map((g) => g.attributes.position.array)
    return new Membrane({ positions, foot: veil.p[1], height: veil.height })
  }, [veil, veilGeometry])
  // M3E: the resident encounter, met as the veil is (a contact that yields).
  const residentEncounter = useMemo(() => (H.encounter ? new ResidentEncounter({ world }) : null), [H, world])
  const contacts = useMemo(() => [membrane, residentEncounter].filter(Boolean), [membrane, residentEncounter])
  const perception = useMemo(() => (PERCEIVE ? createPerceptionStore() : null), [])
  const noticing = useMemo(() => (H.notice ? new Noticing(H.living ? { frost: 0.35, cup: false, curl: false } : undefined) : null), [H])
  const drawnApart = useMemo(() => (veil ? [veil] : []), [veil])
  const metApart = useMemo(() => [...drawnApart, ...lifecycles.flatMap((l) => l.first)], [drawnApart, lifecycles])

  const formOptions = useMemo(() => ({ nearFade: H.nearFade, ...H.look?.form }), [H])
  // Study 35 (M5R2): the large forms (whorls, 02, 04C′), landmarks across the pockets, quiet only further off.
  const landmarkOptions = useMemo(() => {
    const q = formOptions.farQuiet
    return q && H.landmarkFar ? { ...formOptions, farQuiet: [q[0] * H.landmarkFar, q[1] * H.landmarkFar, q[2], q[3]] } : formOptions
  }, [formOptions, H])
  const layerParams = useMemo(() => ({ ...H.scatter }), [H])
  // Study 32 (M4M): the material cycle drawn as revised, or as M4C drew it.
  const [cycleView, setCycleView] = useState(H.cycle ? 'revised' : null)
  const revised = cycleView === 'revised'
  const air = useMemo(
    () => ({
      ...H.air,
      colonies: scatter.colonies,
      blooms: scatter.layers.bloom.instances,
      // M2: the cue drawn in the wisps, whose colony air follows the visitor.
      ...(H.cueAir === 'wisps' && commons ? { cue: commons, wispFollow: true, cueGlobal: !!H.cueGlobal, cueFront: H.cueFront ?? false } : {}),
      // (Study 42, `cueAir: 'threads'`: the cue drawn by CueThreads; the air's wisps as they were, without it.)
      ...((H.cueAir === 'threads' || H.cueAir === 'airthreads' || H.cueAir === 'gusts') && commons ? { wispFollow: true } : {}),
      ...(H.airSoft ? { soft: true } : {}),
      // (Study 42d, M5M4: the air's wisps laid over the pale world, not screened.)
      ...(H.airOver ? { over: true } : {}),
      // (E01: the wisps as a medium the visitor is in, AirWisps `medium`.)
      ...(H.airMedium ? { medium: H.airMedium } : {}),
      // (E01 iteration 3: the cue's own air, placed by its puffs, AirWisps `cueGrains`.)
      ...(H.cueGrains ? { cueGrains: true } : {}),
      // (E01 iteration 4: the cue as folds in a continuous medium, AirWisps `cueVeil`.)
      ...(H.cueVeil ? { cueVeil: true } : {}),
      // (E01 iteration 5: those folds refined as rendering, AirWisps `cueVeil: 'refined'`. Its own flag: `cueVeil` also
      // brings M4C's veils, CueVeil below.)
      // (E01 iteration 6: `airFolds: 'lifted'`, the same folds suspended, `cueVeil: 'lifted'`.)
      // (6b: `airFolds: 'stretched'`, e01f's folds drawn out along the wind.)
      ...(H.airFolds ? { cueVeil: H.airFolds === 'lifted' || H.airFolds === 'stretched' ? H.airFolds : 'refined' } : {}),
      ...(revised ? { lingering: CYCLE_VIEW.lingering } : {}),
      ...(QUIET_AIR ? { density: 0, wisps: 0, haze: 0, lingering: 0, fragments: false } : {}),
    }),
    [H, scatter, commons, revised],
  )
  const presenceAir = useMemo(() => ({ drift: H.air.drift, curl: H.air.curl, colony: H.air.colony }), [H])
  // M3L: a space may set where the visitor arrives (`arriveAt`: [x, z] and where they look).
  const arrival = useMemo(() => (H.arriveAt ? arriveAt(world, H.arriveAt.at[0], H.arriveAt.at[1], H.arriveAt.look, H.bound ?? undefined) : composed.arrival), [H, world, composed])
  const canopy = showCanopy ? composed.canopy : null
  // Study 28F (M3U): what grows at 04's places, chosen here (built as it is chosen, a few seconds), and the
  // core's material on or off.
  const sites = composed.tendencies?.sites ?? null
  const [cells, setCells] = useState(composed.tendencies?.initial ?? 'a')
  const [core, setCore] = useState(1)
  // The membrane variants (04C, 04C′) grown by the grow worker, seconds each: on the page they froze it. Each
  // shows as it comes.
  const jobs = useMemo(() => (sites ? cellularJobs(sites, cells) : null), [sites, cells])
  const [grownCells, setGrownCells] = useState({ jobs: null, colonies: [] })
  useEffect(() => {
    if (!jobs) return undefined
    const worker = new Worker(new URL('./lib/growWorker.js', import.meta.url), { type: 'module' })
    const got = jobs.map(() => null)
    worker.onmessage = (e) => {
      const { k, parts, grown, error } = e.data
      if (error) console.error(`Habitat: 04 at site ${k} could not grow`, error)
      got[k] = error ? null : { membrane: unpack(parts.membrane), grown }
      setGrownCells({ jobs, colonies: [...got] })
    }
    worker.postMessage({ id: 1, colonies: jobs })
    return () => {
      worker.terminate()
      got.forEach((c) => c?.membrane.dispose())
    }
  }, [jobs])
  const colonies = grownCells.jobs === jobs ? grownCells.colonies : null
  const cellForms = useMemo(() => (sites ? cellularForms(world, sites, cells, colonies) : null), [sites, world, cells, colonies])
  // Study 28K (M3Z): what grows at 02's places, by variant; B and D grown by the grow worker, each shown as it comes.
  const silkSites = composed.tendencies?.silkSites ?? null
  const [silk02, setSilk02] = useState(composed.tendencies?.silkInitial ?? 'd')
  const jobs02 = useMemo(() => (silkSites ? grown02Jobs(silkSites, silk02) : null), [silkSites, silk02])
  const [grown02, setGrown02] = useState({ jobs: null, colonies: [] })
  useEffect(() => {
    if (!jobs02) return undefined
    const worker = new Worker(new URL('./lib/growWorker.js', import.meta.url), { type: 'module' })
    const got = jobs02.map(() => null)
    worker.onmessage = (e) => {
      const { k, parts, grown, error } = e.data
      if (error) console.error(`Habitat: 02 at site ${k} could not grow`, error)
      got[k] = error ? null : { frills: unpack(parts.frills), membrane: unpack(parts.membrane), structure: unpack(parts.structure), grown }
      setGrown02({ jobs: jobs02, colonies: [...got] })
    }
    worker.postMessage({ id: 1, grown02: jobs02 })
    return () => {
      worker.terminate()
      got.forEach((c) => c && [c.frills, c.membrane, c.structure].forEach((g) => g?.dispose()))
    }
  }, [jobs02])
  const colonies02 = grown02.jobs === jobs02 ? grown02.colonies : null
  // M4: 02 aimed along where the cue has passed before arrival (the commons' record, read once).
  // (M5R, `aim02Clear`: not across another colony.)
  const aims02 = useMemo(
    () => (H.aim02 && commons && silkSites ? silkSites.map(({ pair }) => aimAlongPassage(commons, pair, H.aim02Clear ? { avoid: scatter.colonies } : undefined)) : null),
    [H, commons, silkSites, scatter],
  )
  const forms02 = useMemo(() => (silkSites ? grown02Forms(world, silkSites, silk02, colonies02, aims02) : null), [silkSites, world, silk02, colonies02, aims02])
  // M4L: 02 registering the cue passing through it (CueDriver), its films only.
  const cueSlots = useRef([])
  const cueLook = useMemo(() => ({ ...(H.grown02Look === 'legible' ? GROWN02.legible : GROWN02.look), cue: true }), [H])
  const cueForms = useMemo(() => (H.cue02 && forms02 ? forms02.forms.filter((f) => f.kind === 'film') : null), [H, forms02])
  // Study 28I (M3X): each signalling form's current exchange (SignalDriver), and the preview's own.
  const signalSlots = useRef([])
  const [manualSignal] = useState(() => {
    let last = 'outward'
    let pending = null
    return {
      // The preview's button: inward and outward in turn.
      send() {
        last = last === 'inward' ? 'outward' : 'inward'
        pending = last
      },
      take() {
        const kind = pending
        pending = null
        return kind
      },
    }
  })
  const hasSignal = !!cellForms?.forms.some((f) => f.signal)
  // Study 36 (M5R2C): a mature Core placed for review, from a synthetic history (not the simulation's).
  const corePreview = useCorePreview(H.corePreview ?? null, world)
  const coreLook = useMemo(
    () => (H.corePreview ? { skyHorizon: H.render.sky?.horizon, skyZenith: H.render.sky?.zenith, sky: H.ground.colours?.uSkyAmbient, ground: H.ground.colours?.uGroundAmbient, ...H.corePreview.look } : null),
    [H],
  )
  // C01: a Core study, one HYPOTHETICAL accumulated formation shaped by the actual island (not the simulation's).
  const coreSite = useCoreSite(H.coreSite ?? null, world, lifecycles)
  const coreSiteLook = useMemo(
    () => (H.coreSite ? { skyHorizon: H.render.sky?.horizon, skyZenith: H.render.sky?.zenith, sky: H.ground.colours?.uSkyAmbient, ground: H.ground.colours?.uGroundAmbient, ...H.coreSite.look } : null),
    [H],
  )
  // C01, revised: the Core as a distributed armature, SPECULATIVE, shaped by the actual Habitat (not the simulation's).
  const armature = useArmature(H.coreArmature ?? null, world, lifecycles)
  const forms = useMemo(
    () => [...(composed.tendencies?.met ?? composed.vessels?.met ?? canopy?.met ?? []), ...(cellForms?.met ?? []), ...(forms02?.met ?? []), ...(corePreview ? [corePreview.met] : []), ...(coreSite ? [coreSite.met] : []), ...(armature ? [armature.met] : [])],
    [composed, canopy, cellForms, forms02, corePreview, coreSite, armature],
  )
  // (A01 review) The forms the visitor meets, read by the presence each frame: they arrive as they are grown, and as a
  // prop each arrival re-rendered the camera with all of them (in development, a stall of its own).
  const formsRef = useRef(forms)
  useEffect(() => {
    formsRef.current = forms
  }, [forms])

  // The keys, for a while after arriving.
  const [hint, setHint] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setHint(false), 16000)
    return () => clearTimeout(id)
  }, [])

  return (
    <div className="app habitat" ref={root}>
      {prepared ? (
      <Scene
        field={field}
        params={H.params}
        streams={streamLook}
        air={air}
        sim={history.sim}
        simParams={H.simParams}
        running={false}
        wireframe={false}
        eventSource={root}
        onCapture={noop}
        shader={ground}
        accumulation={accumulation}
        profile={DPR ? { ...H.render, dpr: DPR } : H.render}
        far={far.water}
        farGround={H.farTerrain ? far.ground : null}
        waterCue={waterCue}
        size={size}
      >
        {!H.farTerrain && <FarField ground={far.ground} waterY={world.waterY} elevation={world.elevation} palette={H.look?.far ?? null} />}
        <ScatterLayers
          world={world}
          scatter={drawnScatter}
          accumulation={accumulation}
          streams={streamLook}
          params={layerParams}
          growing={false}
          onGrowth={noop}
          onGrowthEnd={noop}
          lifecycles={lifecycles}
          withhold={drawnApart}
          residue={residue}
          formOptions={formOptions}
          frame={false}
          carriers
          cullLives={size > FIELD_SIZE}
          legible={!!H.legible}
          ageLook={!!H.residueAge}
          closeRange={!!H.closeRange}
          encounter={residentEncounter}
          kinFilms={!!H.kinFilms}
          notice={noticing}
          living={H.living ?? false}
          tendrils={H.tendrils ?? false}
          passage={!!H.passage}
          cueLegible={!!H.cueLegible}
          cycle={revised}
          acknowledging={acknowledging}
          filmTrack={H.filmTrack ?? false}
          states={H.lifeStates ?? false}
          bow={H.releaseBow ?? false}
          receive={!!H.supportLook}
          sense={H.residentSense ?? false}
          crestBead={H.crestBead ?? true}
          matterLook={H.matterLook ?? null}
          circulation={H.circulation ?? false}
          weatherLook={H.key === 'ahab12' ? WEATHER_LOOK : null}
          farewell={H.farewell && !FAREWELL_OFF ? H.farewell : null}
          tendrilCalm={!!H.tendrilCalm}
          groundFirst={!!H.groundFirst}
          readability={H.readability ?? null}
          sediment={H.sediment ?? null}
          crust={H.crust ?? null}
          residueDense={!!H.residueDense}
          veinPulse={H.veinPulse ?? true}
        />
        {composed.vessels?.film && (
          <Formation geometry={composed.vessels.film} formOptions={formOptions} accumulation={accumulation} openness={H.scatter.bloomOpenness} world={world} />
        )}
        {composed.tendencies?.forms.map((f, k) => (
          <Formation key={k} geometry={f.geometry} formOptions={landmarkOptions} accumulation={accumulation} openness={H.scatter.bloomOpenness} world={world} look={f.look ?? null} />
        ))}
        {forms02?.forms.map((f, k) => (
          <Formation
            key={`${silk02}-${f.site}-${k}${cueForms ? '-cue' : ''}`}
            geometry={f.geometry}
            formOptions={landmarkOptions}
            accumulation={accumulation}
            openness={H.scatter.bloomOpenness}
            world={world}
            look={cueForms && f.kind === 'film' ? cueLook : f.look}
            kind={f.kind}
            cull
            cue={cueForms && f.kind === 'film' ? { get current() { return cueSlots.current[f.site] ?? null } } : null}
          />
        ))}
        {cueForms && commons && <CueDriver commons={commons} forms={cueForms} slots={cueSlots} />}
        {H.cueVeil && commons && <CueVeil commons={commons} gain={revised ? CYCLE_VIEW.veil : 1} />}
        {H.cueStrand && commons && <CueStrand commons={commons} />}
        {/* (Study 42: the tissue between the colonies, and what moves through it.) */}
        {lifecycles?.[0]?.support && <SupportLayer support={lifecycles[0].support} look={H.supportLook ?? null} />}
        {lifecycles?.[0]?.support && <SupportDebug lifecycles={lifecycles} />}
        {acknowledging && <AckDriver acknowledging={acknowledging} lifecycles={lifecycles} />}
        {H.cueAck && commons && <SignalDebug commons={commons} acknowledging={acknowledging} lifecycles={lifecycles} />}
        {H.cycle && <CycleDebug lifecycles={lifecycles} />}
        {H.focus && <FocusDriver colonies={scatter.colonies} config={H.focus} />}
        {corePreview && <CorePreview preview={corePreview} look={coreLook} />}
        {coreSite && <CoreSiteGlass site={coreSite} look={coreSiteLook} />}
        {armature && <ArmatureMeshes armature={armature} look={H.coreArmature.look ?? null} />}
        {/* (C01 grown, docs/59: the Core's grown sheets, in the residents' own film, as the grown landmarks are.) */}
        {armature?.forms?.map((f, k) => (
          <Formation key={`core-${k}`} geometry={f.geometry} formOptions={landmarkOptions} accumulation={accumulation} openness={H.coreArmature.openness ?? 0} world={world} look={f.look ?? CANOPY_LOOK} />
        ))}
        {/* (Accreted Habitat, docs/65: its sheets as developed as the live matter-time says, half a second at a time.) */}
        {armature?.habitat && <AccretionDriver armature={armature} lives={lifecycles} size={world.size} />}
        {/* (Accreted Habitat, docs/66: formations from the lifecycles' consolidation record, live.) */}
        {H.accreted && lifecycles?.length > 0 && <AccretedHabitat config={H.accreted} lives={lifecycles} world={world} />}
        {H.cueVeil && commons && <CueDebug commons={commons} />}
        {cellForms?.forms.map((f) => (
          // (No lace: its openings are its own.)
          <Formation
            key={`${cells}-${f.site}`}
            geometry={f.geometry}
            formOptions={landmarkOptions}
            accumulation={accumulation}
            openness={f.core || f.signal ? 0 : H.scatter.bloomOpenness}
            world={world}
            look={f.look ?? null}
            core={f.core ? core : null}
            cull
            signal={f.signal ? { get current() { return revised ? null : signalSlots.current[f.site] ?? null } } : null}
          />
        ))}
        {canopy?.film && (
          <Formation geometry={canopy.film} formOptions={formOptions} accumulation={accumulation} openness={H.scatter.bloomOpenness} world={world} look={CANOPY_LOOK} />
        )}
        {/* (Study 40b: with `transmitWakes` the landmarks carry the lifecycles' genuine events in the revised view too.) */}
        {hasSignal && (!revised || H.transmitWakes) && <SignalDriver lifecycles={lifecycles} forms={cellForms.forms} slots={signalSlots} manual={manualSignal} wakes={!!H.transmitWakes} imports={!!H.exchange} />}
        {waterCue && <WaterCue cue={waterCue} world={world} />}
        {membrane && (
          <EncounterVeil
            membrane={membrane}
            geometry={veilGeometry}
            meshes={RESIDENT_MESHES}
            formOptions={formOptions}
            accumulation={accumulation}
            openness={H.scatter.bloomOpenness}
            world={world}
          />
        )}
        {commons && !['wisps', 'threads', 'airthreads', 'gusts'].includes(H.cueAir) && <MorphAir commons={commons} />}
        {commons && H.cueAir === 'threads' && <CueThreads commons={commons} />}
        {/* (Study 42b: the air itself as flow lines, the cue a passing change in them.) */}
        {commons && H.cueAir === 'airthreads' && <AirThreads commons={commons} />}
        {/* (Study 42c: only a real cue passing reveals the air it is in, there and for a while.) */}
        {commons && H.cueAir === 'gusts' && <CueGusts commons={commons} />}
        {residentEncounter && <ResidentEncounterDriver encounter={residentEncounter} lifecycles={lifecycles} />}
        {noticing && <NoticeDriver notice={noticing} lifecycles={lifecycles} />}
        {perception && <PerceptionProbe store={perception} lifecycles={lifecycles} accumulation={accumulation} encounter={residentEncounter} />}
        <PresenceCamera world={world} scatter={drawnScatter} lifecycle={null} air={presenceAir} inside arrival={arrival} withhold={metApart} contacts={contacts} formsRef={formsRef} smooth={(MOTION ?? H.motion) === 'smooth'} bound={H.bound} nearAir={size > FIELD_SIZE} unstick={!!H.unstick} />
        {WORLD_ASKED ? <WorldLook name={WORLD_ASKED} stage={WORLD_STAGE} /> : null}
        {ECO_ATMO ? <EcoAtmosphere staged={ECO_ATMO === 'live' ? null : ECO_ATMO} /> : null}
        {COLLECTIVE_ASKED ? <CollectiveDriver lifecycles={lifecycles} /> : null}
        <Diagnostics lifecycles={lifecycles} membrane={membrane} composed={composed} ground={ground} commons={commons} encounter={residentEncounter} notice={noticing} remake={remake} pockets={pocketsDebug} residue={residue} core={corePreview} coreSite={coreSite?.site ?? null} armature={armature ? { stats: armature.stats, inputs: armature.inputs } : null} />
      </Scene>
      ) : (
        <p className="habitat-keys" style={{ bottom: 'auto', top: '46%', color: 'rgba(64, 58, 112, 0.85)' }}>
          Arriving {Math.round(AHEAD / 60)} min on · {Math.round(preparing * 100)}%
        </p>
      )}

      {/* X01 (`render.vignette`): a soft indigo falling-off at the frame's edges, as the Atlas's still has. */}
      {H.render?.vignette > 0 && (
        <div
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1, background: `radial-gradient(ellipse 85% 75% at 50% 46%, rgba(30, 26, 72, 0) 55%, rgba(30, 26, 72, ${H.render.vignette}) 100%)` }}
        />
      )}
      <HabitatCorner title={title} pale={paleSky} />
      {studyUi && sites && (
        <div className={`habitat-study-toggle${paleSky ? ' is-pale' : ''}`}>
          <span>04</span>
          {(composed.tendencies?.variants ?? []).map((v) => [v, v === '28b' ? '28B' : v === 'c2' ? '04C′' : v === 'c3' ? '04C′ · signal' : v === 'c4' ? '04C′ · transmit' : `04${v.toUpperCase()}`]).map(([v, label]) => (
            <button key={v} type="button" className={cells === v ? 'is-current' : ''} onClick={() => setCells(v)}>
              {label}
            </button>
          ))}
          {hasSignal && (
            <button type="button" onClick={() => manualSignal.send()}>
              Exchange (preview)
            </button>
          )}
          <span>Core</span>
          {[
            [0, 'Current'],
            [1, 'Living'],
          ].map(([v, label]) => (
            <button key={v} type="button" className={core === v ? 'is-current' : ''} onClick={() => setCore(v)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {studyUi && silkSites && (
        <div className={`habitat-study-toggle${paleSky ? ' is-pale' : ''}${sites ? ' is-second' : ''}`}>
          <span>02</span>
          {(composed.tendencies?.silkVariants ?? []).map((v) => (
            <button key={v} type="button" className={silk02 === v ? 'is-current' : ''} onClick={() => setSilk02(v)}>
              {v === '28e' ? '28E' : v.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      {studyUi && H.cycle && (
        <div className={`habitat-study-toggle${paleSky ? ' is-pale' : ''}${sites && silkSites ? ' is-third' : sites || silkSites ? ' is-second' : ''}`}>
          <span>Cycle</span>
          {[
            ['original', 'As M4C'],
            ['revised', 'Revised'],
          ].map(([v, label]) => (
            <button key={v} type="button" className={cycleView === v ? 'is-current' : ''} onClick={() => setCycleView(v)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {perception && <PerceptionInspector store={perception} />}
      <p className={`habitat-keys${hint ? '' : ' is-quiet'}`}>Drag to look · W A S D or arrows to drift · Q E lower, rise · Shift faster · scroll to edge closer</p>
      {(SPEED > 0 || (H.accreted && AHEAD > 0)) && <SimClock lives={lifecycles} speed={SPEED} ahead={AHEAD} />}
    </div>
  )
}

/** (Accreted Habitat review) The simulation's time since arrival, and its speed when run faster. */
function SimClock({ lives, speed, ahead }) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (speed > 0) for (const l of lives) l.setSpeed(speed)
    const id = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [lives, speed])
  // (The commons' step: the world's own clock since arrival, including `?at=`.)
  const n = lives?.[0]?.commons?.n
  const t = Number.isFinite(n) ? n * 0.1 : 0
  const mm = Math.floor(t / 60)
  const ss = Math.floor(t % 60)
  return (
    <p className="habitat-keys" style={{ top: 16, right: 16, bottom: 'auto', left: 'auto', transform: 'none', color: 'rgba(64, 58, 112, 0.85)' }}>
      simulation {speed > 0 ? `×${speed} · ` : ''}
      {mm}:{String(ss).padStart(2, '0')} after arrival{ahead > 0 ? ` (arrived ${Math.round(ahead / 60)} min on)` : ''}
    </p>
  )
}
