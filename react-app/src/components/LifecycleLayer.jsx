import { useEffect, useMemo, useRef, useState } from 'react'
import { RESIDUE_PULSE_TINT, setResiduePulse } from '../lib/residuePatch'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildBlooms, FormWriter } from '../lib/traceForms'
import { createFormMaterial, setAccumulation } from '../lib/formMaterial'
import { WORLD_ZONE } from '../lib/worldZone'
import { DORMANCY, DRAWN, EXCHANGE, LIFECYCLE, RECENT, recentAt } from '../lib/lifecycle'
import { airWaves } from '../lib/air'
import { NOTICE } from '../lib/notice'
import { passedShare, sinceSettled } from '../lib/flocLanding'
import { createFilmMesh } from './AirFragments'
import ConduitLayer from './ConduitLayer'
import ConduitFold from './ConduitFold'
import ConduitGreybox from './ConduitGreybox'
import DriftSnow from './DriftSnow'
import FlocSnow from './FlocSnow'
import SnowFilms from './SnowFilms'

/**
 * Study 10, behind `?lifecycle=1`: the lifecycle's patch, drawn with what the
 * colony already uses (lib/lifecycle.js holds the simulation):
 *
 *   - each resident is one membrane, built by the bloom layer's own builder
 *     in the bloom layer's own materials (`meshes`, from ScatterLayers). It
 *     unfolds as far as its matter allows; lying down, it folds over toward
 *     its lean (the form vertex shader's `uRecline`); ended, it stays as a
 *     low contour on the ground, fainter as its matter is taken up, never
 *     gone (`uFade`)
 *   - the residue is a thin skin lying on the ground, in the colony's own
 *     ground-skin material, as thick as the residual is, granular where it
 *     is thickest, with a faint fold where the deposit thins out: the edge a
 *     new resident rises from
 *   - the films in the air are the air's fragments (AirFragments' mesh and
 *     material), placed where the simulation carries them, fading into the
 *     ground where they settle
 *
 * The simulation steps here, once per frame, on its fixed step.
 *
 * A warm accent can be tried on top (`&warm=1|2|3`, or the inspector; off by
 * default, and then not compiled at all): see WARM.
 */

/** Films shown at once: in flight, or fading where they settled. */
const FILMS = 16

/** A film's matter that shows as a full load (`carriers`): about what one film of a 0.7 resident carries. */
const FULL_LOAD = 0.07

/**
 * A carrier's wake (`carriers`): a few motes of its matter left along its
 * path as it flies, sinking and fading. Display only: the simulation's
 * matter stays in the film until it settles. It marks where matter is going
 * where the film itself, thin and screened, is lost against pale ground.
 */
const WAKE = { per: 22, every: 0.3, life: 6, sink: 0.025, size: 0.028, color: '#EEE6F6' }

/** Where carriers fade near the camera (units): the overview's distances, or (first person) close. */
const NEAR = { overview: [1.2, 2.4], carriers: [0.35, 0.9] }

function createWake() {
  const n = FILMS * WAKE.per
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('aAge', new THREE.BufferAttribute(new Float32Array(n).fill(1e3), 1).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('aLoad', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uColor: { value: new THREE.Color(WAKE.color) }, uSize: { value: WAKE.size }, uLife: { value: WAKE.life }, uScale: { value: 400 } },
    ]),
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aLoad;
      uniform float uSize;
      uniform float uLife;
      uniform float uScale;
      varying float vAlpha;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float k = clamp(aAge / uLife, 0.0, 1.0);
        vAlpha = (1.0 - k) * (1.0 - k) * smoothstep(0.0, 0.4, aAge) * (0.35 + 0.65 * aLoad) * smoothstep(0.3, 0.8, -mvPosition.z);
        gl_PointSize = uSize * (0.7 + 0.5 * aLoad) * uScale / max(-mvPosition.z, 0.1);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.35, 1.0, r)) * vAlpha;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a * 0.8);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.name = 'lifecycle-wake'
  return points
}

/** Seconds a settled film lies on the ground before it has merged into the residue. */
const FADE_OUT = 10

/**
 * M3S (`passage`, docs/27-sheath-and-passage.md): the films' real passage,
 * from where each came away to where it settled, drawn to be followed from
 * eye height. All of it read from the simulation (its films' positions,
 * velocities, ages and its record of releases), on its clock; none of it
 * read back.
 *
 *   - `mark`: the thin film's colours round a fresh mark on the resident it
 *     left: rising as it parts (s), gone after `mark[2]` s; and there the
 *     sheet springs back a little as it tears free, settling in a few
 *     seconds (the form shader's PASSAGE)
 *   - `comb`: the film's comb rows, a phase per unit it travels (so rows
 *     cross it about once a second at a typical 0.1 units/s), showing in
 *     its first `comb.rise` s, and at the speeds `comb.speed`; once it has
 *     settled they fade over `comb.settle` s
 *   - `trace`: its wake, the air it has just passed through a little
 *     brighter, along its actual path (a point every `every` s of its
 *     flight, each fading over `life` s), `width` units across and soft at
 *     its sides, near the camera fading as `near`, in the colour of the
 *     residue it becomes. (A fine line read as a strand joining resident
 *     and ground, as if the matter ran along it.)
 *   - `land`: settling, it spreads to `land.spread` times its size over
 *     `land.time` s as it clears into the residue
 *   - `tumble`: and it turns over more as it is carried (flat, from eye
 *     height it was seen only edge on)
 */
const PASSAGE = {
  mark: [0.3, 2.5, 9],
  comb: { phase: 55, rise: 1.2, speed: [0.004, 0.04], settle: 2.5 },
  trace: { every: 0.2, points: 40, life: 6, width: 0.035, near: [0.4, 1.2], alpha: 0.2, color: '#F1ECF8' },
  land: { spread: 1.5, time: 4 },
  /** How far it turns over as it is carried (radians, either way; 0.35 elsewhere). */
  tumble: 1.1,
}

/**
 * M3S: the trace, one camera-facing strip per film, rebuilt each frame from
 * its recorded points (`slots`: the film each strip follows and its points
 * [x, y, z, t] on the simulation's clock).
 */
function createTrace() {
  const T = PASSAGE.trace
  const per = T.points + 1
  const n = FILMS * per * 2
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('aAcross', new THREE.BufferAttribute(new Float32Array(n).map((_, k) => (k % 2 ? 1 : -1)), 1))
  const index = []
  for (let f = 0; f < FILMS; f++) {
    for (let k = 0; k < per - 1; k++) {
      const a = (f * per + k) * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  geometry.setIndex(index)
  const material = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: new THREE.Color(T.color) } }]),
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute float aAcross;
      varying float vAlpha;
      varying float vAcross;
      #include <fog_pars_vertex>
      void main() {
        vAlpha = aAlpha;
        vAcross = aAcross;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      varying float vAcross;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float a = vAlpha * exp(-3.5 * vAcross * vAcross);
        if (a < 0.003) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.name = 'lifecycle-trace'
  return { mesh, slots: Array.from({ length: FILMS }, () => ({ id: -1, points: [] })), phase: new Map(), t: null }
}

/** The residue's film: vertices per side, and its lift off the ground (units). */
const DEPOSIT_GRID = 128
const DEPOSIT_LIFT = 0.02

/**
 * How the residue is drawn: in the colony's ground-skin material (tissue),
 * paler and warmer than the colony's own skin; a little softer than the
 * grid holds it (a display blur, radius in cells); granular where it lies
 * thickest (the material's crust); a faint brighter fold where it thins out
 * (its vein light). `full` is the residual that reads as fully present.
 */
const DEPOSIT_LOOK = { blur: 2, tint: '#EEE6F6', full: 0.008 }

/**
 * C04's weathering study (docs/79; `weatherLook`, one contour, ahab12 only). A contour's look follows what it still
 * holds, by the two pools W2 weathers at their own rates:
 *   - its labile part (returning within minutes of its end): while it is in the contour, the contour is consolidated,
 *     milky and denser; as it goes, the contour turns frosted, its held light and rim dulled
 *   - its remnant (returning over hours): weathered, it stays pale and matte (read by its value against the ground,
 *     not its light); as it goes, the sheet recedes along its own growth toward its foot, its edges soften, and its
 *     colour goes toward the deposits'
 *   - its trace: in place of the drawing's permanent floor (0.2), how present it is (`held` at the start of its
 *     weathering) by the square root of the larger of its remnant still in it and its matter still here (in it, or
 *     in the ground where it lies: its own residue, by provenance). It lasts as long as the world's record of it
 *     does, and fades as the remnant weathers and the living take that matter up; with a remnant that never
 *     weathers (ahab11), it never fades
 * Nothing here moves matter; the simulation is ahab12's.
 */
const WEATHER_LOOK = { tint: '#ECE5F3', ground: DEPOSIT_LOOK.tint, read: 1, reach: 0.3, held: 0.42 }
function weatherLookOf(r, lifecycle, cache) {
  const W = lifecycle.weather
  const c0 = Math.max(r.contour0, 1e-9)
  const keeps = W ? W.keeps : LIFECYCLE.keeps
  const stable0 = keeps * c0
  const stable = W?.slow ? (r.stable ?? Math.min(r.contour, stable0)) : Math.min(r.contour, stable0)
  const l = Math.min(1, Math.max(0, (r.contour - stable) / Math.max(1e-9, c0 - stable0)))
  const s = Math.min(1, Math.max(0, stable / Math.max(1e-9, stable0)))
  // Its own matter in the ground where it lies (weathered back into its footprint, or spent there), once a second.
  if (lifecycle.t - (cache.at ?? -1e9) >= WEATHER_LOOK.read) {
    cache.at = lifecycle.t
    const mine = lifecycle.bySource.get(r.id)
    let g = 0
    if (mine) {
      const d = r.desc
      const x = d.p[0] + Math.cos(d.lean) * 0.45 * d.height
      const z = d.p[2] + Math.sin(d.lean) * 0.45 * d.height
      lifecycle.footprint(x, z, Math.max(0.3, 0.45 * d.height) + WEATHER_LOOK.reach, (c) => (g += Math.max(0, mine[c])))
    }
    cache.ground = g
  }
  const psi = Math.min(1, (r.contour + (cache.ground ?? 0)) / c0)
  return { l, s, psi, trace: Math.max(s, psi), dense: 1 + 3.5 * l, grow: 0.22 + 0.78 * s, milk: 0.55 + 0.3 * l, matte: 0.3 + 0.6 * (1 - l), soft: 0.2 + 0.8 * (1 - s), ground: 0.55 * (1 - s), edge: 0.06 * l }
}

/**
 * C04's three approaches (docs/80), on the one contour `weatherLook` names, when it names a `style`. Each draws the
 * contour by its phase φ, continuous: 0 just ended, 1 consolidated, 2 weathering, 3 incorporated. φ comes from a
 * labelled visual study clock (`window.__weatherLook.clock`, not the simulation) or, without one, from the simulation
 * by the coupling docs/80 proposes: consolidating over the first 90 s after its end, weathering as its labile matter
 * goes (minutes), incorporated as its remnant goes (hours). Each style gives the shader's terms (formMaterial
 * WEATHERING: settling, nacre, lace, a dissolving edge, the ground's tone, matte, ice) and its presence against the
 * living resident's at its end.
 *   nacre (A, pearl settling): a pearly sheen in its growth bands, then slumping unevenly, its edge dissolving
 *   lace (B, ice lace): clearer and glassier, then opening into the membrane's own lace, its lips catching light
 *   drape (C, into the ground): losing tension early, draping onto the ground and spreading, passing into its tone
 */
const seg = (f, a, b) => smoothstep(a, b, f)
const WEATHER_STYLES = {
  nacre: (f) => ({
    settle: 0.3 * seg(f, 0.2, 1.2) + 0.5 * seg(f, 1.2, 2.2) + 0.2 * seg(f, 2.2, 3), uneven: 0.8, spread: 0.1 * seg(f, 1, 3),
    nacre: seg(f, 0, 1) - 0.65 * seg(f, 1.2, 2.8), lace: 0, erode: 0.45 * seg(f, 1.3, 2.3) + 0.25 * seg(f, 2.3, 3),
    ground: 0.35 * seg(f, 1.4, 2.4) + 0.65 * seg(f, 2.2, 3), matte: 0.6 * seg(f, 1.2, 2.5), clarity: 0, lip: 0, soft: 0.08,
    presence: 1 + 0.35 * seg(f, 0, 1) - 0.45 * seg(f, 1.5, 2.5) - 0.35 * seg(f, 2.3, 3),
  }),
  lace: (f) => ({
    settle: 0.15 * seg(f, 0.2, 1.2) + 0.35 * seg(f, 1.4, 2.4) + 0.35 * seg(f, 2.3, 3), uneven: 0.6, spread: 0,
    nacre: 0, lace: 0.3 * seg(f, 0.8, 1.6) + 0.45 * seg(f, 1.4, 2.4) + 0.1 * seg(f, 2.3, 3), erode: 0.2 * seg(f, 2.2, 3),
    ground: 0.5 * seg(f, 2.2, 3), matte: 0.3 * seg(f, 2, 3), clarity: seg(f, 0, 1) * (1 - 0.5 * seg(f, 2, 3)),
    lip: seg(f, 1, 2) * (1 - 0.5 * seg(f, 2.3, 3)), soft: 0.06,
    presence: 1 + 0.25 * seg(f, 0, 1) - 0.2 * seg(f, 1.5, 2.5) - 0.3 * seg(f, 2.3, 3),
  }),
  drape: (f) => ({
    settle: 0.55 * seg(f, 0.1, 1.1) + 0.3 * seg(f, 1.1, 2) + 0.05 * seg(f, 2, 3), uneven: 1, spread: 0.35 * seg(f, 0.5, 2.2),
    nacre: 0.35 * seg(f, 0, 1) * (1 - seg(f, 1.3, 2.2)), lace: 0, erode: 0.3 * seg(f, 1.6, 2.6) + 0.15 * seg(f, 2.5, 3), thin: 0.6 * seg(f, 1.5, 3),
    ground: 0.5 * seg(f, 1, 2) + 0.5 * seg(f, 2, 3), matte: 0.5 * seg(f, 1, 2.2), clarity: 0, lip: 0, soft: 0.25,
    presence: 1 + 0.1 * seg(f, 0, 1) - 0.3 * seg(f, 1.5, 2.5) - 0.25 * seg(f, 2.4, 3),
  }),
}

/**
 * C04's farewell (docs/81), two directions on the contour `weatherLook` names, by its phase φ, continuous:
 * 0 its end → 1 its last breath (one slow, full opening: its folds restored, its posture unfurled, a wave and a
 * flush travelling up it) → 2 its surrender (losing tension: sagging from its foot, its crest curling inward, its
 * folds deepening into ruffles, rose pearl settling into it) → 3 its dissolution (from its thin edges and flat parts
 * inward, its folds holding longest, frost on the receding edge, cooling to dusty lilac) → 4 at rest (what remains
 * low in the ground, a pearl warmth, one slow pulse, then quiet). φ from the labelled visual study clock
 * (`window.__weatherLook.clock`) or, without one, from the simulation: its breath over the first 20 s after its end,
 * its surrender over the next two minutes, its dissolution as its labile matter goes, its rest as its remnant goes.
 *   mineral: restrained, elegant: a small opening, a slow settling, soft frosted pearl, no pulse to speak of
 *   farewell: expressive: a full last breath, a deep inward curl, rose pearl, a frost-edged dissolution, one pulse
 */
const FAREWELLS = {
  quiet: { look: quietLook },
  mineral: { open: (p) => [p[0] * 0.8, p[1], p[2] * 0.7], surrender: [1.2, 0.55, 1.5], rest: [1.4, 0.4, 1.3], folds: [0.55, 0.5, 0.35, 0.18], breath: -0.35, wave: 0.012, flow: 0.55, glow: 0.12, nacre: 0.8, pulse: 0.2, ribs: 0.1, gone: 0.65, presence: [1.5, 1.7, 1.2, 0.5] },
  farewell: { open: () => [0.3, 0.55, 0.2], surrender: [1.35, 0.7, 2.1], rest: [1.45, 0.45, 1.6], folds: [1.0, 0.85, 0.5, 0.2], breath: -0.7, wave: 0.035, flow: 1, glow: 0.3, nacre: 0, pulse: 0.8, ribs: 0.42, gone: 0.8, presence: [2.3, 1.9, 1.3, 0.6] },
}
const easeIn = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/**
 * C04's quiet farewell (docs/82), refining the expressive one: a gradual loss of light, tension and movement. Living →
 * weakening (its breath slowing and shallowing to stillness, its light beginning to drain from its crest, a slight
 * droop; no rise) → surrender (the inward curl and settling of docs/81, folds softening into ruffles, its tone to grey
 * rose and dusty mauve) → dissolution (thinning, then receding softly and unevenly, as one material; muted violet, a
 * translucent mineral) → one small slow pearl pulse in the residue where its matter lies, as the last of it settles
 * (RESIDUE_PULSE: within the matter already there) → rest. Never brighter than it was alive.
 */
const QUIET_MATERIALS = { nacre: 1, opal: 2, tissue: 3, glacial: 4, roseopal: 5, deeptissue: 6 }
function quietLook(f, p0, material = null, rest = null) {
  // (docs/83: with a material, its body held longer through its dissolution, softening and receding visibly first.)
  const m83 = !!QUIET_MATERIALS[material]
  let posture = mix3(p0, [p0[0] + 0.12, p0[1], p0[2] + 0.25], easeIn(f / 1.0))
  posture = mix3(posture, [1.35, 0.7, 2.1], easeIn((f - 0.8) / 1.5))
  posture = mix3(posture, [1.5, 0.5, 1.7], easeIn((f - 2.1) / 1.2))
  const bump = (c, w) => Math.exp(-(((f - c) / w) ** 2))
  return {
    quiet: true,
    posture,
    fold: stops(f, LIVING.contour, [0.25, 0.42, 0.25, 0.1]),
    breathAmp: 1 - easeIn(f / 1.8),
    breathSlow: 1 + 1.4 * Math.min(f, 2),
    dim: easeIn(f / 2.6),
    drain: 1.2 - 1.5 * easeIn(f / 2.4),
    recede: (m83 ? 0.95 * easeIn((f - 1.9) / 1.4) : 0.95 * easeIn((f - 1.7) / 1.5)) * (rest ? 1 - 0.4 * easeIn((f - 3.3) / 0.3) : 1),
    settle: 0.85 * easeIn((f - 2.2) / 1.2),
    bodyPulse: 0.25 * bump(3.35, 0.25),
    pulse: m83 ? 1.3 * bump(3.35, 0.32) : bump(3.35, 0.3),
    pulseWiden: m83 ? 0.3 * easeIn((f - 3.35) / 0.6) : 0,
    material: QUIET_MATERIALS[material] ?? 0,
    presence: Math.max(
      m83
        ? (1 - 0.08 * easeIn(f)) * (1 - 0.1 * easeIn(f - 1)) * (1 - 0.8 * easeIn((f - 2.35) / 0.95)) * (1 - easeIn((f - 3.2) / 0.6))
        : (1 - 0.08 * easeIn(f)) * (1 - 0.1 * easeIn(f - 1)) * (1 - 0.85 * easeIn((f - 2) / 1.3)) * (1 - easeIn((f - 3.2) / 0.6)),
      // (docs/85, live) Its trace held as long as its remnant is: low, faint, fading as the remnant weathers.
      rest ? 0.5 * Math.sqrt(rest.s) * easeIn((f - 3.3) / 0.3) : 0,
    ),
  }
}
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
/** Four stops at φ 1, 2, 3, 4 (after `from` at 0), eased between. */
const stops = (f, from, v) => (f < 1 ? from + (v[0] - from) * easeIn(f) : f < 2 ? v[0] + (v[1] - v[0]) * easeIn(f - 1) : f < 3 ? v[1] + (v[2] - v[1]) * easeIn(f - 2) : v[2] + (v[3] - v[2]) * easeIn(f - 3))
function farewellLook(kind, f, p0, material = null, rest = null) {
  const F = FAREWELLS[kind]
  if (F.look) return F.look(f, p0, material, rest)
  const breath = Math.sin(Math.PI * Math.min(1, Math.max(0, f)))
  let posture = mix3(p0, F.open(p0), easeIn(f / 0.55))
  posture = mix3(posture, F.surrender, easeIn((f - 0.7) / 1.3))
  posture = mix3(posture, F.rest, easeIn((f - 2) / 1.2))
  return {
    posture,
    fold: stops(f, LIVING.contour, F.folds),
    breathG: F.breath * breath,
    front: -0.3 + 1.5 * easeIn(f / 0.95),
    waveAmp: F.wave * breath,
    flow: F.flow * Math.sin(Math.PI * Math.min(1, Math.max(0, f / 1.4))),
    consolidated: seg(f, 0.6, 1.6) * (1 - 0.6 * seg(f, 2, 3)),
    weathering: seg(f, 1.8, 2.8) * (1 - 0.5 * seg(f, 3.2, 4)),
    rest: seg(f, 2.9, 3.6),
    // (At rest what remains softens and spreads low, as its light gathers into the ground: not stripes.)
    dissolve: F.gone * seg(f, 2, 3.3) - 0.18 * seg(f, 3.05, 3.6),
    soft: (kind === 'mineral' ? 0.12 : 0.05) + 0.3 * seg(f, 3.05, 3.5),
    ribs: F.ribs,
    frost: seg(f, 2, 2.4) * (1 - seg(f, 3.2, 3.8)) * (kind === 'mineral' ? 0.5 : 1),
    pulse: F.pulse * Math.exp(-(((f - 3.45) / 0.18) ** 2)),
    glow: F.glow,
    settle: 0.85 * seg(f, 2.8, 3.5),
    nacre: F.nacre * seg(f, 0.6, 1.6) * (1 - 0.6 * seg(f, 2, 3)),
    presence: stops(f, 1, F.presence),
  }
}

/**
 * docs/85: the approved farewell (docs/84) phased by the world itself, for every resident that ends (ahab12's
 * `farewell`): its weakening over the first 25 s after the simulation's end event, its surrender over the next two
 * minutes, its dissolution as its labile matter actually leaves (minutes), then, a minute and a half once that is done,
 * its pulse in the residue and its rest; after which a low trace as long as its remnant lasts (hours). Seen first
 * after its end (the visitor arrived later), it is drawn where its matter says, with no pulse.
 */
function liveFarewellPhase(t, wl, m) {
  if (m.first == null) m.first = t
  const p1 = Math.min(1, t / 25)
  const p2 = Math.min(1, Math.max(0, (t - 25) / 120))
  const raw = smoothstep(0.45, 0.97, 1 - wl.l)
  let d = 0
  if (p2 >= 1) {
    if (m.d0 == null) m.d0 = m.first > 145 ? 0 : raw
    d = m.d0 >= 0.98 ? 1 : Math.min(1, Math.max(0, (raw - m.d0) / (1 - m.d0)))
  }
  let p3 = 0
  if (d >= 0.999) {
    if (m.tD == null) m.tD = m.first > 145 && raw >= 0.999 ? -1e9 : t
    p3 = 0.6 * Math.min(1, Math.max(0, (t - m.tD) / 90))
  }
  return p1 + p2 + d + p3
}

/**
 * D1 (`legible`): the residue drawn to be seen from eye height. One
 * resident's films leave a few thousandths in a cell, which at `full` 0.008
 * and a blur of two cells read as a faint haze on the skin around it; here a
 * lighter blur keeps its shape and it shows fully at half as much. The
 * residual itself is the same.
 */
const DEPOSIT_LEGIBLE = { blur: 1, full: 0.004 }

/**
 * M3 (`age`): the residue drawn by how long its matter has lain, from the
 * lifecycle's own record of when matter last arrived in each cell (the clock
 * its rest rule reads): `full` s reads as long lain, and it is re-read every
 * `every` s of simulation time. And an old contour settles toward the ground
 * as it ages (`contour`: s over which, and how much).
 */
const AGE = { full: 240, every: 0.5, contour: [60, 360, 0.3] }

/**
 * The warm accent, a development A/B. Only where matter is crossing from one
 * state to another, for as long as the simulation records it doing so, the
 * surface shifts toward a pale champagne at its own brightness, then returns:
 *
 *   - release   the spot on a lying resident a film has just left, and the
 *               film itself for its first seconds in the air
 *   - deposit   a film just settled (only when the record keeps it), and
 *               the fresh deposit: its thin edge, or (variant 3) all of it
 *   - uptake    the residue being taken up (cells the simulation is drawing
 *               from), the new resident's foot while it takes matter in,
 *               and an old contour while it gives
 *
 * Nothing is drawn along the films' paths: the matter travels as the films,
 * through open air, not along any channel. `fade` is how long (simulation
 * seconds) each cue takes to return after its transition.
 *
 * Variants 4 and 5 are a study of the uptake alone, one approach each, and
 * follow how much is being taken up, not only when (the simulation's
 * recent-uptake records, which forget over RECENT seconds):
 *
 *   - A absorb  the deposit skin, cell by cell, as much as is being drawn out
 *               of it, in the skin's own grain; it recedes with the matter
 *   - B growth  the new resident, from its foot a short way up its own
 *               columns, as far as its recent intake reaches
 */
const NONE = { film: 0, left: 0, edge: 0, fresh: 0, drawn: 0, take: 0, give: 0, glow: 0, absorb: null, grow: null }
const WARM = {
  tint: '#EFDCC0',
  fade: { release: 8, land: 4, arrive: 18, drawn: 3, take: 2.5, give: 2.5, left: 3 },
  variants: {
    1: { ...NONE, name: 'edge', film: 0.55, left: 0.5, edge: 0.7, drawn: 0.4, take: 0.4, give: 0.25, glow: 0.03 },
    2: { ...NONE, name: 'uptake', film: 0.75, left: 0.8, edge: 0.7, drawn: 0.8, take: 0.75, give: 0.5, glow: 0.06 },
    3: { ...NONE, name: 'deposit', film: 0.75, left: 0.8, edge: 0.7, fresh: 0.6, drawn: 0.4, take: 0.4, give: 0.25, glow: 0.1 },
    // strength, light, density, grain
    4: { ...NONE, name: 'A absorb', tint: '#EBDBB6', absorb: [1.2, 0.26, 0.12, 1.0] },
    5: { ...NONE, name: 'B growth', tint: '#EBDBB6', grow: { strength: 0.85, reach: [0.08, 0.32], glow: 0.26, density: 0.06 } },
    // The Habitat's D1: the whole passage at once, each cue only where and
    // while the simulation records matter crossing — a film coming away
    // (and in its first seconds in the air), a fresh deposit's edge, the
    // skin as it is drawn out (A), the new resident as it takes it in (B),
    // and an old contour giving part of itself.
    6: { ...NONE, name: 'D1 passage', tint: '#EBDBB6', film: 0.5, left: 0.55, edge: 0.6, give: 0.35, glow: 0.03, absorb: [1.1, 0.2, 0.1, 1.0], grow: { strength: 0.75, reach: [0.08, 0.32], glow: 0.18, density: 0.05 } },
  },
}

/**
 * Study 32 (M4M, `cycle`): the material cycle drawn as revised. Matter alone is warm, and only where and while the
 * simulation has it crossing or newly lying; the cue keeps the cool and thin-film colours.
 *   - a film is warm for its whole flight (it is matter carried), not only its first seconds, holding a little
 *     light of its own (`filmGlow`) so it can be told from the air's grains, and shows no thin-film comb rows
 *     (those colours belong to the cue);
 *   - where a film came away, the sheet's thinning is a warm pearl (`opal`), not a thin film's colours;
 *   - a fresh deposit is warm over its body as well as its edge, and wet: it gives back the pale sky seen low
 *     across it (`sheen`: from walking height a deposit is a sliver, and this is what reaches the eye from
 *     further off). Both fade over the lifecycle's own `rest` (`arrive`: how long its matter must lie before it
 *     can be taken up), so once it has dulled it can be drawn on;
 *   - the residue is drawn against what a resident needs to start (`deposit.full`, about LIFECYCLE.start spread
 *     over a footprint, per cell), so a deposit that could carry one stands apart from the thin spread;
 *   - uptake as D1's: the skin drawn out (A) and the new resident's foot taking it in (B), a little stronger.
 */
const CYCLE = {
  warm: {
    ...WARM.variants[6],
    name: 'cycle',
    film: 0.55,
    flight: true,
    // A film's own light while it carries matter (the accent's glow on films), and a fresh deposit's sheen.
    filmGlow: 0.6,
    sheen: 1.0,
    left: 0.6,
    edge: 0.45,
    fresh: 0.4,
    glow: 0.05,
    arrive: LIFECYCLE.rest,
    absorb: [1.3, 0.24, 0.12, 1.0],
    grow: { strength: 0.85, reach: [0.08, 0.32], glow: 0.22, density: 0.06 },
  },
  opal: ['#F4EFEA', '#EEE2C8', '#F3E9DA'],
  deposit: { full: 0.006 },
}
/** The warm accent this layer draws: the revised cycle's, or the lifecycle's own variant. */
const warmOf = (lifecycle, cycle) => (cycle ? CYCLE.warm : WARM.variants[lifecycle.warm])

/**
 * The Habitat's D1 (`legible`): a resident bent by the air its films ride.
 * The air's horizontal velocity at its crest, on the simulation's clock, as
 * a displacement there (units per unit of air speed), eased over `ease` s
 * (a sheet has some weight). How far it gives is its state: fuller and
 * standing, it holds; half-formed, or lying down, it gives more; ended, it
 * lies on the ground and does not move.
 */
const WIND = { gain: 1.0, ease: 1.5, give: { forming: 1.25, holding: 1, receding: 0.8, releasing: 0.55, dormant: 0.3 } }

/** D1: a film's mark on the resident it left, as wide as this share of its height, and how long it takes to come away (s). */
const MARK = { radius: 0.24, away: 2.5 }

/**
 * M1 (a lifecycle with a commons, lib/morph.js): the cue a resident has
 * gathered, as a cool stain in its film (`full` gathered shows at `most`),
 * the air study's ice-lilac. A signal, drawn apart from matter's champagne.
 */
const STAIN = { full: 0.012, most: 0.5, color: [0.74, 0.8, 1.0] }

/**
 * M4C (`cueLegible`): the stain as a receiver's response, read from the resident (nothing written): as now, a
 * little more of it; while it is gathering the cue (its dose rising: `rate` per s shows fully), a little more,
 * eased; and when it lets go at the cue (`respondedAt`: the commons' one new rule), more, fading over `flash` s.
 */
const STAIN_LEGIBLE = { full: 0.008, most: 0.55, rate: 0.004, gathering: 0.25, ease: 1.2, respond: 0.45, flash: 5 }

/**
 * Study 39 (M5R2S, `acknowledging`, lib/signal.js): a resident the cue has actually reached registers it, from
 * the side it arrived on: its film holds a breath there (the opal 02 shows where the cue passes through it), and
 * lets it go. Information only: no change of posture (posture is only ever the simulation's own response,
 * letting go or turning) and nothing warm (warmth is matter). `tint`: how much. Read from the commons; nothing
 * written.
 */
const ACK_LOOK = { tint: 1 }
/**
 * (For review, `?ackgather`: the acknowledgement as the design notes first described it, a slight gathering of
 * the arrival side as well, brief and fully undone, a third as far as the visitor's noticing. Off by default: it
 * risks reading as behaviour the simulation does not have.)
 */
const ACK_GATHER = typeof location !== 'undefined' && new URLSearchParams(location.search).has('ackgather') ? 0.35 : 0

/**
 * E01 part 2 (`sense`, /habitat/e01r): what a resident perceives of its neighbours and what it does about it, on its
 * own body, read from the simulation (lib/lifecycle.js; nothing written). docs/46-perception-response-audit.md.
 *
 *   - Exposure, the cue merely at its foot and not read (a need at a resident not standing; its own puffs):
 *     nothing on its body. The air shows the cue.
 *   - Perception, what the simulation gathers (a release: its dose, toward letting go, MORPH.threshold; a need: a
 *     standing resident's need dose, toward giving, SUPPORT.threshold; each forgetting as the simulation does): a
 *     comb jelly's shimmer in part of its membrane (the form material's SENSE), a release's in its upper body
 *     toward where the cue is, a need's in its lower body toward the one calling, as far as the gathering has come.
 *   - A, commitment and release: its receding (the simulation's 20 s between deciding and letting go) gathers its
 *     crown (`prep.gather`) and spreads the shimmer round it, as it bows (A01's bow); releasing, the gathering
 *     opens and the shimmer runs up toward its crest as its films leave.
 *   - B, readiness and gift: the simulation has no decision apart from the send (a gift goes the moment the need
 *     dose passes the threshold), so readiness is the gathering itself, shown only while it could give (standing,
 *     with plenty, rested): it turns toward the one calling (`give.lean`), draws its lower body in
 *     (`give.squeeze`) and holds its breath (`give.hold`). At the send (sentAt) its foot contracts and lets go
 *     (`give.pulse`, by how much it gave, a gift or a trickle of its spending).
 *   - Receiving: while it takes matter up at its foot (inflow), its foot opens (`take.open`); dormant, it unrolls by
 *     its share of the way back to waking (`wake.unroll`). Waking itself is the simulation's stage change.
 *   - Calling: each call (calling.last), one slow breath out (`call`).
 *
 * The visitor's noticing (frost, gathering away, the dent) is unchanged: immediate, on the visitor's clock. The
 * neighbours' cue reaches a resident over tens of seconds, as the simulation gathers and forgets it.
 */
const SENSE = {
  /** How quickly the drawing follows what it perceives (s), and its commitment; how much the shimmers show. */
  ease: 1.6,
  slow: 3,
  look: 1,
  /**
   * Perception's two measures, both the simulation's: how strongly it is reading the cue now (its reading, against
   * `intake`: a release's cue, a need's), which sets how strongly the shimmer shows, so it comes as a cue arrives and
   * goes as it passes; and how far its gathering has come toward the threshold, which sets how much of the membrane
   * it takes. (Shown by the gathering alone it stood full for minutes wherever the air held cue: a memory, not
   * perceiving.)
   */
  intake: { release: 0.0006, need: 0.0003 },
  /** Committed after perceiving (its gathering at least this share of the threshold as it began to recede), the shimmer is held by its commitment. */
  held: { from: 0.5, most: 0.55 },
  prep: { gather: 0.55, ease: 1.2 },
  give: { lean: 0.1, squeeze: 0.08, hold: 0.55, pulse: 0.42, rise: 0.3, fall: 1.8, unit: 0.02 },
  take: { open: 0.1 },
  wake: { unroll: 0.55 },
  call: { breath: 1.6, rise: 0.8, fall: 4 },
  /**
   * E01 part 2, refined (`sense: 'soft'`, /habitat/e01s): perception only, as a quality of the membrane (the film's
   * SENSE_SOFT), and no change to the body: its movement is e01g's (A01's release). It comes more slowly, and it
   * adapts, as a living sense does: held under a steady cue it settles to `1 - depth` of what it was as the cue
   * arrived (over `rise` s), and recovers as the cue passes (over `fall` s), so a long hearing does not stay at its
   * fullest. The simulation's states for B (readiness, a gift, uptake, recovery, calling) are still read and logged
   * (`window.__senseLog`), not drawn: B's body is redesigned with B01/B02.
   */
  soft: { ease: 2.4, adapt: { rise: 16, fall: 24, depth: 0.62 } },
}

/**
 * B01/B02 (`matterLook: 'nacre'`): matter held in a resident's lower body, as the transmission's nacre (the warm
 * accent's uGrow, its colour and weight): its tint, how strongly and how fully it shows, how little light of its own;
 * how far along its root a sent parcel drains it (m), and the amount that shows fully (the reference gift).
 */
const NACRE_HELD = { tint: '#EAE5F7', strength: 1, density: 0.3, glow: 0.05, drain: 0.8, ref: 0.026 }

/** E01 part 2: the commons' puffs as drawn, read once a step (shared by every resident). */
const senseCache = new WeakMap()
function sensePuffs(commons) {
  const c = senseCache.get(commons)
  if (c && c.n === commons.n) return c.list
  const list = []
  for (const q of commons.drawn(commons.frac ?? 0)) list.push({ x: q.x, z: q.z, r: q.r, s: q.s, kind: q.p.kind, colony: q.p.colony, resident: q.p.resident, x0: q.p.x0, z0: q.p.z0 })
  senseCache.set(commons, { n: commons.n, list })
  return list
}

/**
 * E01 part 2: where a release's cue reaches it from (its puffs' share at its foot, leaving out what the simulation's
 * reading leaves out, MORPH's cueAt), and where the need it hears comes from (the one calling, where its call left).
 */
function senseDirs(list, r, colony, own, out) {
  const fx = r.desc.p[0]
  const fz = r.desc.p[2]
  let rx = 0
  let rz = 0
  let nx = 0
  let nz = 0
  let caller = null
  for (const q of list) {
    if (q.kind !== 'need' && q.kind !== 'release') continue
    if (q.kind === 'need' && r.heard && q.colony === r.heard.colony && q.resident === r.heard.resident) caller = q
    if (q.resident === r.id && (!own || q.colony === colony)) continue
    const dx = q.x - fx
    const dz = q.z - fz
    const d2 = (dx * dx + dz * dz) / (q.r * q.r)
    if (d2 > 9) continue
    const w = q.s * Math.exp(-d2)
    const l = Math.hypot(dx, dz) + 1e-3
    if (q.kind === 'need') {
      nx += (dx / l) * w
      nz += (dz / l) * w
    } else {
      rx += (dx / l) * w
      rz += (dz / l) * w
    }
  }
  if (caller) {
    nx = caller.x0 - fx
    nz = caller.z0 - fz
  }
  out.rel = Math.hypot(rx, rz) > 1e-9 ? [rx, rz] : null
  out.need = Math.hypot(nx, nz) > 1e-9 ? [nx, nz] : null
  return out
}

/** How much of its films a releasing resident has let go, between one's leaving and the next (as postureOf's A01 bow). */
function goneOf(r, now) {
  if (!r.filmCount) return 1
  const left = r.schedule?.length ?? 0
  const done = r.filmCount - left
  const last = done > 0 && r.lastRelease ? r.stageTime - (now - r.lastRelease.t) : 0
  const next = left ? r.schedule[0] : last
  const along = next > last ? Math.min(1, Math.max(0, (r.stageTime - last) / (next - last))) : 0
  return Math.min(1, (done + along) / r.filmCount)
}

/** Ease a unit direction toward `to` (xz), by `a`. */
function easeDir(dir, to, a) {
  if (!to) return dir
  const l = Math.hypot(to[0], to[1])
  const x = dir[0] + (to[0] / l - dir[0]) * a
  const z = dir[1] + (to[1] / l - dir[1]) * a
  const m = Math.hypot(x, z) || 1
  dir[0] = x / m
  dir[1] = z / m
  return dir
}

/** Matter taken lately from one cell that shows fully (approach A); about the most a cell gives. */
const UPTAKE_FULL = 0.005

/**
 * The Habitat's M3R (`closeRange`): a resident's posture through its life, as
 * the form material's bend from its foot ([bend at the foot (rad), how far up
 * it builds (share of its height), the crest's own fold (rad)]). Read from
 * the simulation's own clock for it (stage, stageTime, recline); nothing in
 * the simulation reads it back.
 *
 *   - forming   it rises from lying low over its lean, its crest curled,
 *               lifting and opening as it unfolds (`young` at its start)
 *   - holding   it stands as built
 *   - receding  it loses tension: the crest folds over first, then the whole
 *               sheet sags from a soft bend along its height (`droop`)
 *   - releasing the bend moves down to its foot until it lies flat on the
 *               ground ahead of it (`lie`), its crest relaxing as it goes
 *   - ended     it lies so, an outline on the ground
 *
 * Each stage ends where the next begins, so there is no jump between them.
 * Its bead (a crest's drop of matter) goes with the last of its films.
 */
const POSTURE = {
  young: [0.75, 0.45, 0.7],
  droop: [0.55, 0.75, 0.6],
  lie: [1.53, 0.12, 0],
  /** Study 40: at rest (dormant, as low as DORMANCY.lie): bent over from its foot, its crest curled down. */
  rest: [0.8, 0.6, 1.15],
  /** Study 40b (`states: 'curl'`): bowed over from its foot, its crest only turned down (folded further, it met itself). */
  restCurl: [0.55, 0.7, 0.4],
  /**
   * Study 44 (`bow`): releasing its surplus, a resident bows: its foot stays nearly upright (`base`: radians, the
   * least, and more by the share of its need it gives), its upper part curls over (`crest`, likewise, curling
   * further as its films leave), over a long bend (`length`). It gives a part of itself and keeps the rest.
   */
  bow: { base: [0.15, 0.35], length: 0.85, crest: [0.45, 1.4] },
  /** Study 44 (`bow`): dormant, lower and more folded than any release: bent from near its foot, its crest folded in. */
  dome: [0.95, 0.45, 0.85],
}

/**
 * The Habitat's M3L (docs/25-living-membrane.md): a resident's membrane as
 * living tissue, drawn only (the form vertex shader's LIVING block):
 *
 *   - at rest, flutes run up the sheet and its rim ruffles and lobes, as
 *     deep as the matter its body holds: a young resident is smooth, a full
 *     one convoluted (how many flutes is its own, by its seed)
 *   - noticing the visitor (lib/notice.js), it gathers: it draws down and a
 *     little in, around its crest, and the length it loses buckles into
 *     deeper flutes and a crumpled rim, its rim and the side the visitor is
 *     on first; on its tension's timing, a taut one quickly and less far, a
 *     slack one slowly and further
 *   - as they leave it opens again, a little past rest before it settles,
 *     the last parts gathered the first to open
 *   - it breathes, very slightly, all the time
 *
 * On the visitor's clock; nothing in the simulation reads it.
 */
const LIVING = {
  /** The membrane's grid, columns across and rows up (buildBlooms `detail`). */
  detail: [3, 1.5],
  /** Flutes across the sheet: how many (by its seed), and how deep (a share of its height), empty .. full. */
  flutes: [3, 5],
  flute: [0.025, 0.085],
  /** The rim's ruffle: how many to a flute, and how deep (share of its height) when full. */
  ruffle: 2.3,
  ruffleDepth: 0.04,
  /** Lobes standing above the bays of its rim (share of its height), empty .. full. */
  lobe: [0.04, 0.16],
  /** How far it draws down when gathered (a share of its length up the sheet; in across, a third as much), slack .. taut. */
  draw: [0.28, 0.18],
  /** Its gathering's spring: natural frequency (Hz) and damping, slack .. taut. */
  hz: [0.32, 0.85],
  damping: [0.6, 0.45],
  /** Its folds relax as it lies down (with the square of how far it lies); an old contour keeps this share of them. */
  contour: 0.15,
  /** Breathing: how much, and its period (s); the ruffle's drift along the rim (rad/s, on the shader's uTime). */
  breath: [0.05, 9],
  drift: 0.12,
  /** How far it cups as it gathers, how its lobes change as it gathers (a share), how round their tops (a power); how far its folds turn up the sheet (rad). */
  form: [0, -0.85, 1],
  twist: 0.7,
}

/**
 * M3C (docs/26-colony-motion.md): the same tissue, refined toward the colony
 * encounter study. At rest fewer, broader folds that turn across the sheet
 * as they rise, not pleats up it; gathering as M3L does, a little cupped,
 * and drawing down less. (Lobes that grew as it gathered, with a deeper cup,
 * sharpened its crest into points: tried, and set aside.)
 */
const LIVING_FAN = {
  ...LIVING,
  flutes: [2, 3],
  flute: [0.015, 0.05],
  ruffle: 2.4,
  ruffleDepth: 0.035,
  lobe: [0.05, 0.14],
  draw: [0.16, 0.1],
  form: [0.4, -0.6, 1],
  twist: 1.6,
  /** Its bead is drawn in fully early in the gathering (M3L: in proportion). */
  beadIn: 0.4,
}

/**
 * Study 40 (`states`, M5L): a resident's state drawn from what its body holds and how that is changing
 * (lib/lifecycle.js DORMANCY), by the living membrane's own means (LIVING): how gathered it is, how taut, how it
 * breathes, how much it gives to the air. Emptying toward dormancy, it gathers around its crest, slackens,
 * breathes slower and shallower and gives less to the air (the simulation lays it low: its recline). Taking
 * matter up again, it opens as its body fills, breathing quicker while it fills. Its stage is not read: a
 * resident is drawn by its fill, so nothing changes at once when its stage does.
 */
const LIFE_STATES = {
  /** The fill (body / need) at which it is fully awake, and fully at rest. */
  awake: 0.66,
  asleep: 0.34,
  /** How far it gathers at rest (the gathering's target). */
  furl: 0.85,
  /** Its fill's rate of change (/s) over which it reads as filling. */
  flow: [0.0008, 0.006],
  /** Breathing: its depth and period (shares of LIVING's), awake .. at rest; and how much deeper and quicker while filling. */
  breath: { amp: [1.5, 0.3], period: [0.85, 2.6], filling: 0.8, quicker: 0.35 },
  /** How quickly the drawing follows (s). */
  ease: 1.5,
  /**
   * Study 40b (`states: 'curl'`, M5L2): at rest it rolls rather than gathers, as a resurrection plant's fronds do
   * drying (docs/40-lifecycle-states.md §8): its sides curl in toward its face in one smooth arc (the noticing's
   * cup, a curvature: `roll` radians at its edge, at its top), its folds relax (`relax` of their depth at full
   * rest), and it gathers only a little (`furl`): gathered to 0.85 its rim crumpled into sharp folds. Its edges
   * lead as it rolls and lag as it opens (`ease`, s: rolling, opening). Noticing the visitor it gathers `notice`
   * as far as M3L's resident does, and turns away in its cup: gathered fully, close to, its crest buckled into
   * steep folds which, translucent and drawn in no order of depth, seemed to pass through one another as one
   * walked round it.
   */
  curl: { furl: 0.2, roll: 0.95, relax: 0.55, ease: [2.5, 7], notice: 0.3 },
}

const lerpN = (a, b, k) => a + (b - a) * k
/**
 * B02b (`circulation: 'bloom'`, /habitat/b02b; docs/48 §7): the circulation's events as an optical bloom of the
 * membrane's own material (the film's CIRC_BLOOM), in place of b02's tint, read from the same records.
 *   - Giving, gathering light: as the transfer begins, a faint warm light across its lower body draws in to its foot
 *     (`gather` s, from `wide` to `tight` of its length), and is handed on as the parcel's body leaves the root (its
 *     first `emerge` m: lead and a share of its body by amount), so it drains as the matter appears outside.
 *   - Uptake, spreading light: rising at its foot while it takes B's matter up (the actual absorber and amount), then
 *     spreading up and out through its lower body over `spread` s, settling to pearl.
 *   - Waking, returning luminosity: from the stage change, its light comes back up the sheet as it unfolds (`sweep`),
 *     fuller for a few seconds, then as it lives. A dormant sheet is held `quiet`er, less so by its share of recovery.
 */
const BLOOM = {
  give: { gather: 1.2, wide: 0.5, tight: 0.18, at: 0.1, emerge: [0.3, 0.6], drift: 0.45 },
  take: { rise: 1.0, spread: 7, from: 0.14, to: 0.62, climb: 0.22, fade: 4.0, pearl: [1.5, 8], drift: 0.35 },
  wake: { rise: 1.2, hold: 4, end: 9.5, sweep: 4.5, width: 0.4 },
  quiet: 0.85,
}

/**
 * B02c (`circulation: 'bloomFront'`, /habitat/b02c; docs/48 §8): giving and assimilation told apart by their movement
 * in one material (the film's BLOOM_FRONT), waking and the quiet as B02b's.
 *   - Assimilation diffuses: as it takes B's matter up (the actual absorber and amount), its richness moves out from
 *     its foot at a margin (`from` → `from` + `reach` of its length, as a diffusion: quickly, then slowing over
 *     `spread` s), and what it has reached takes it in, turning to its own pearl (`incorp`).
 *   - Giving converges: from the send, its richness is drawn in from `from` to `to` of its length over `gather` s,
 *     gathering at its foot; it is handed on as the parcel's body leaves the root (its first `emerge` m), and what is
 *     left settles back into the sheet (`settle` s).
 */
const BLOOM_FRONT = {
  take: { rise: 0.8, from: 0.04, reach: 0.62, spread: 9, width: 0.14, fade: 5, incorp: [1, 9] },
  give: { gather: 2.0, from: 0.62, to: 0.1, start: 0.55, emerge: [0.3, 0.6], settle: 2.5 },
}

/**
 * B02d (`circulation: 'bloomSoft'`, /habitat/b02d; docs/48 §9): B02b's material with no pattern of its own, the
 * exchanges as the membrane's optics changing (the film's BLOOM_SOFT); waking and the quiet as B02b's.
 *   - Assimilation permeates: as it takes B's matter up (the actual absorber and amount) the change spreads from its
 *     foot (`from` → `from` + `reach` of its length, quickly then slowing, over about `spread` s) with a broad soft
 *     edge (`soft`). Its warmth rises while it takes the matter in and passes into its pearl as it is integrated
 *     (`integrate` s); what it has reached stays fuller for `hold` s, then settles (`settle` s).
 *   - Giving gathers: from the send, a broad region of warmth draws in from `from` to `to` of its length over
 *     `gather` s, toward its foot; it is handed on as the parcel's body leaves the root, and settles back.
 */
const BLOOM_SOFT = {
  take: { rise: 1.0, from: 0.12, reach: 0.6, spread: 3.5, soft: 0.28, integrate: 4.5, hold: 3, settle: 10 },
  give: { gather: 2.0, from: 0.6, to: 0.15, start: 0.55, emerge: [0.3, 0.6], settle: 2.5, full: 3 },
}

/**
 * B02e (`circulation: 'nourish'`, /habitat/b02e; docs/48 §10): B02d, and the matter it takes up restoring its
 * tissue's tension. As it actually takes B's matter in (its own record, by the amount), the membrane becomes a
 * little fuller and more open by its own living channels: it rests a little less (`rest`: tauter, less gathered,
 * breathing as one rested less), its curled sides unroll a little (`curl`), its folds and lobes fill a little
 * (`full`), and its crest stands a few percent more (`open`, its posture's fold; the foot stays). Rising as the
 * matter comes in (`rise`), held softly once it is in (`hold`), then settling slowly into the state its matter holds
 * (`settle`), through two followers in series so that it starts and ends softly. Smaller than waking, which stays
 * the simulation's own event.
 */
// (A first pass at about half these read as 2–4% of the sheet, within its own breathing: lost in motion.)
const NOURISH = { rest: 0.24, curl: 0.28, full: 0.1, open: 0.08, rise: 2.5, hold: 1.5, follow: [0.9, 2.2] }

/**
 * B02f (`circulation: 'fullness'`, /habitat/b02f; docs/48 §11): b02d, and nourishment as its own moment. When a bout
 * of the resident's own actual uptake of B's matter is complete (none for `quiet` s, after at least `least` of the
 * smallest gift the simulation sends, its trickle: a standing resident takes about 0.0036 of a 0.005 trickle in one
 * bout), the membrane breathes in once, deeply: over `rise` s its middle swells along its own normal (`swell` of its
 * length; the film's LIVING_SWELL), its curl unrolls from above (`unroll`, its foot as it was), it rests less (`rest`:
 * tauter, less gathered), its folds firm and fill (`full`) and its crest stands a little (`open` of its fold; dormant,
 * it stays far from standing); it holds for `hold` s, then settles over `settle` s into the posture its matter holds.
 * Its size by what it took, nonlinearly (`base` for the least): a small gift is still a clear moment. A second bout
 * during it rises again from where it is.
 */
// (Seen held at full: its crest standing 18% read as rising toward standing and the whole as a dome, and its curl
// opened past flat thinned it to a blade. The fullness is its middle's and its sides'.)
const FULLNESS = { rest: 0.3, unroll: 0.8, swell: 0.09, open: 0.1, full: 0.12, base: 0.55, rise: 2.5, hold: 1.0, settle: 5.0, quiet: 0.4, least: 0.3 }

// B02: a dormant resident's share of the way from its lowest to waking.
const recovered = (low, fill) => Math.min(1, Math.max(0, (fill - low) / Math.max(1e-3, DORMANCY.leave - low)))

/**
 * B02 (`circulation`, /habitat/b02; docs/48-b02-receiving-recovery-waking.md): the circulation's matter and its
 * consequences in residents' bodies, by the existing channels only (the film's grow accent, the life states' rest,
 * the posture's fold), read from the simulation's own records. Nothing in the simulation changes.
 *   - Giving: the matter perceptible in the donor's lower membrane, gathering toward its foot as its parcel sets out
 *     (the parcel's distance along its root, its amount). The loss itself is its fill's, through the life states,
 *     settling gently (`loss`).
 *   - Uptake: the B matter this resident itself takes up (its `takenFrom`, support's share: the actual absorber and
 *     amount, not the parcel's addressee), rising into its membrane from the foot while it takes it in (`rise`), then
 *     assimilated, spreading thinner and turning pearl as it fades (`settle`).
 *   - Recovery: dormant, by its share of the way from the lowest it has fallen in this dormancy to waking (linear: a
 *     gift's share, drawn as its share), short of standing (`gap`). Waking only at the simulation's stage change, over
 *     `wake` seconds, as its rest, tension, breathing and posture return together.
 */
const CIRCULATION = {
  ref: 0.026,
  drain: 0.8,
  rise: 1.2,
  settle: 2.6,
  episode: 4,
  reach: [0.1, 0.34],
  // (A little light of its own, as the transmission's veils have; a membrane's colour is carried by its fullness.)
  glow: 0.1,
  // (Fuller where it is: a membrane's own colour shows only as far as it is full, so recoloured alone it hardly read.)
  density: 0.4,
  pearl: 0.8,
  // (Short of waking it stays clearly folded, so that waking is more than any recovery.)
  gap: { rest: 0.6, fold: 0.65 },
  wake: 6.5,
  loss: 5,
}

/**
 * M3L: where LIVING moves one vertex of the sheet as built (its normal n,
 * its uv.x, its aSway), for the encounter and the bead. The shader's block,
 * in JS. L: { shape, move, size, lean } as the uniforms.
 */
function livingAt(n, ux, uy, sway, L, out) {
  const ax = -L.lean[1]
  const az = L.lean[0]
  const dn = ax * n[0] + az * n[2]
  let tx = ax - n[0] * dn + 1e-5
  let ty = -n[1] * dn + 1e-5
  let tz = az - n[2] * dn + 1e-5
  let l = Math.hypot(tx, ty, tz)
  tx /= l
  ty /= l
  tz /= l
  let vx = n[1] * tz - n[2] * ty
  let vy = n[2] * tx - n[0] * tz
  let vz = n[0] * ty - n[1] * tx
  l = Math.hypot(vx, vy, vz) || 1
  vx /= l
  vy /= l
  vz /= l
  const [k1, k2, A1, A2] = L.shape
  const [G, draw, side, crestU] = L.move
  const [halfW, , lobeA, phase] = L.size
  const s = Math.sqrt(Math.max(sway, 0))
  const u = Math.min(1, Math.max(-1, ux / Math.max(halfW, 0.05)))
  const lag = 0.35 * (1 - s) + 0.45 * (0.5 - 0.5 * u * side)
  const gc = G >= 0 ? smoothstep(0, 1, (G * 1.8 - lag) / 0.8) : G
  const th1 = 2 * Math.PI * k1 * (0.5 + 0.5 * u) + phase + 0.9 * Math.sin(3.1 * u + 1.3 * phase) + L.twist * s
  const th2 = 2 * Math.PI * k2 * (0.5 + 0.5 * u) + 1.7 * phase + LIVING.drift * L.time
  const a1 = A1 * Math.pow(s, 1.2) * (1 + 0.9 * gc)
  const a2 = A2 * s * s * s * (1 + 1.6 * gc)
  const [cupA, cupSide, lobeGather, lobePow] = L.form
  // (B02f: and its middle's swell, nourished.)
  const D = a1 * Math.sin(th1) + a2 * Math.sin(th2) + cupA * Math.max(gc, 0) * cupSide * (u * u - 0.33) * s * halfW + (L.swell ?? 0) * Math.sin(Math.PI * s) * (1 - u * u)
  const lobe = lobeA * s * s * s * Math.pow(0.5 + 0.5 * Math.cos(th1), lobePow) * (1 + lobeGather * Math.max(gc, 0))
  const sq = 0.35 * draw * gc * (ux - crestU)
  const down = lobe - draw * gc * uy
  out[0] = n[0] * D + vx * down - tx * sq
  out[1] = n[1] * D + vy * down - ty * sq
  out[2] = n[2] * D + vz * down - tz * sq
  return out
}

/**
 * M3E: a resident's film where the form vertex shader draws it now, before
 * its air (its growth and POSTURE, in JS: the same formulas; and M3N's cup,
 * `cup` over a sheet `cupH` high), for the encounter to meet. Returns the
 * sheet's height above its foot.
 */
function poseFilm(geo, growth, bent, r, tilt, out, cup = 0, cupH = 1, liv = null) {
  const pos = geo.attributes.position.array
  const anc = geo.attributes.aAnchor.array
  const bir = geo.attributes.aBirth.array
  const nor = geo.attributes.normal.array
  const uvs = geo.attributes.uv.array
  const swy = geo.attributes.aSway.array
  const nv = [0, 0, 0]
  const off = [0, 0, 0]
  const [bx, by, bz] = r.desc.p
  const lx = Math.cos(r.desc.lean)
  const lz = Math.sin(r.desc.lean)
  const H = Math.max(r.desc.height * 1.4 * Math.max(r.unfold, 0.05), 0.05)
  const bending = bent && (bent[0] !== 0 || bent[2] !== 0)
  const angle = (u) => bent[0] * (1 - Math.exp(-u / Math.max(bent[1] * H, 1e-3))) + bent[2] * smoothstep(0.25 * H, H, u)
  let top = 0
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const g = smoothstep(bir[2 * i], bir[2 * i] + Math.max(bir[2 * i + 1], 1e-3), growth)
    let x = anc[3 * i] + (pos[3 * i] - anc[3 * i]) * g
    let y = anc[3 * i + 1] + (pos[3 * i + 1] - anc[3 * i + 1]) * g
    let z = anc[3 * i + 2] + (pos[3 * i + 2] - anc[3 * i + 2]) * g
    if (liv) {
      nv[0] = nor[3 * i]
      nv[1] = nor[3 * i + 1]
      nv[2] = nor[3 * i + 2]
      livingAt(nv, uvs[2 * i], uvs[2 * i + 1], swy[i], liv, off)
      x += off[0]
      y += off[1]
      z += off[2]
    }
    if (bending) {
      const qx = x - bx
      const qy = y - by
      const qz = z - bz
      const a = qx * lx + qz * lz
      const c = -qx * lz + qz * lx
      const h = Math.max(qy, 0)
      let X = 0
      let Y = 0
      const du = h / 10
      for (let k = 0; k < 10; k++) {
        const th = angle((k + 0.5) * du)
        X += Math.sin(th) * du
        Y += Math.cos(th) * du
      }
      const th = angle(h)
      const A = X + a * Math.cos(th)
      const rx = lx * A - lz * c
      const rz = lz * A + lx * c
      let ry = Y - a * Math.sin(th) + Math.min(qy, 0)
      const groundRest = tilt[2] + qx * tilt[0] + qz * tilt[1]
      const groundNow = tilt[2] + rx * tilt[0] + rz * tilt[1]
      ry = Math.max(ry, groundNow + Math.min(0.03, qy - groundRest))
      x = bx + rx
      y = by + ry
      z = bz + rz
    }
    if (cup) {
      const qx = x - bx
      const qz = z - bz
      const a = qx * lx + qz * lz
      const c = -qx * lz + qz * lx
      const kk = cup * (0.35 + 0.65 * Math.min(1, Math.max(0, (y - by) / Math.max(cupH, 0.05))))
      const th = c * kk
      const A = a + (1 - Math.cos(th)) / kk
      const C = Math.sin(th) / kk
      x = bx + lx * A - lz * C
      z = bz + lz * A + lx * C
    }
    out[3 * i] = x
    out[3 * i + 1] = y
    out[3 * i + 2] = z
    top = Math.max(top, y - by)
  }
  return top
}

/**
 * A resident as drawn now: its changing quantities between the step before and the last (`lifecycle.between`),
 * the rest as it is. `view` inherits everything else from the resident. (Study 39: drawn as each step left it,
 * a growing, lying or filling form moved in ten jumps a second.)
 */
function drawnOf(view, r, k) {
  const w = r.was
  const across = w && w.stage === r.stage
  for (const f of DRAWN) {
    const a = across ? w[f] : undefined
    view[f] = typeof a === 'number' && typeof r[f] === 'number' ? a + (r[f] - a) * k : r[f]
  }
  return view
}

/** A film as drawn: between where it was before the last step and where it is (`k`: `lifecycle.between`). */
function filmAt(f, k, out) {
  const w = f.was
  if (!w) return out.set(f.p[0], f.p[1], f.p[2])
  return out.set(w[0] + (f.p[0] - w[0]) * k, w[1] + (f.p[1] - w[1]) * k, w[2] + (f.p[2] - w[2]) * k)
}

function postureOf(r, states = false, bow = false, now = 0, exchange = null, restK = null) {
  const L = LIFECYCLE
  const { young, droop, lie } = POSTURE
  // Study 44 (`bow`): the release drawn as what it is since Study 41, a part given and the reserve kept. It bows
  // and relaxes back; only dormancy folds it low (POSTURE.dome), and only ending lays it down (as before). Drawn
  // only: the simulation's own recline, which sets where its films leave, is not changed.
  if (bow && r.stage !== 'forming' && r.stage !== 'ended') {
    const D = DORMANCY
    const B = POSTURE.bow
    // A01 (`bow: 'continuous'`): drawn without the jumps the stepwise records gave it (below). Otherwise as before.
    const continuous = bow === 'continuous'
    // The share of its need it gives in this release (the simulation's record). (A01: while it lies down to give,
    // the share it is about to give, by the simulation's own rule, which records it only as the release begins:
    // drawn from that record alone, its bow jumped deeper at that moment.)
    const coming = continuous && r.stage === 'receding' ? (exchange ? Math.max(0, r.body - exchange.reserve * r.need) : r.body * L.shed) : (r.shedTotal ?? 0)
    const share = Math.min(1, coming / Math.max(r.need, 1e-6))
    const bowed = (k, gone) => [k * (B.base[0] + B.base[1] * share), B.length, k * (B.crest[0] + B.crest[1] * share * (0.5 + 0.5 * gone))]
    // Holding or dormant: as low as it is empty, folding toward the dome.
    const dome = POSTURE.dome
    const low = (k) => [dome[0] * k, droop[1] + (dome[1] - droop[1]) * k, dome[2] * k]
    if (r.stage === 'receding') {
      if (!continuous) return bowed(Math.min(1, r.recline / L.lies), 0)
      // (A01) From the posture it stood in as it began to lie down to its bow, as the simulation lays it down; begun
      // from upright, as before.
      const from = low(Math.min(1, (r.recline0 ?? 0) / D.lie))
      const to = bowed(1, 0)
      const k = smoothstep(0, L.recede, r.stageTime)
      return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k]
    }
    if (r.stage === 'releasing') {
      // How much of its films have gone. (A01: between one film's leaving and the next, by the simulation's own
      // times, so it deepens as it gives rather than in a notch a film.)
      let gone = r.filmCount ? 1 - (r.schedule?.length ?? 0) / r.filmCount : 1
      if (continuous && r.filmCount) {
        const left = r.schedule?.length ?? 0
        const done = r.filmCount - left
        const last = done > 0 && r.lastRelease ? r.stageTime - (now - r.lastRelease.t) : 0
        const next = left ? r.schedule[0] : last
        const along = next > last ? Math.min(1, Math.max(0, (r.stageTime - last) / (next - last))) : 0
        gone = Math.min(1, (done + along) / r.filmCount)
      }
      return bowed(1, gone)
    }
    const rest = smoothstep(D.leave + 0.1, D.enter - 0.05, r.body / Math.max(r.need, 1e-6))
    // Just after a release, the simulation's recline eases down from 0.95, above any rest: it relaxes from its bow
    // to where it rests now, not up from the ground.
    const target = D.lie * rest
    if (r.lastRelease && now - r.lastRelease.t < 60 && r.recline > target + 1e-3) {
      const k = Math.min(1, (r.recline - target) / Math.max(0.95 - target, 1e-3))
      const a = low(rest)
      const b = bowed(1, 1)
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
    }
    // (B02, `circulation`: the fold as drawn, restK, where given.)
    return low(restK ?? Math.min(1, r.recline / D.lie))
  }
  if (r.stage === 'forming') {
    const lift = smoothstep(0, L.form, r.stageTime)
    return [young[0] * (1 - lift) ** 2, young[1], young[2] * (1 - smoothstep(0.25, 1, lift))]
  }
  if (r.stage === 'receding') {
    const k = r.recline / L.lies
    return [droop[0] * smoothstep(0.15, 1, k), droop[1], droop[2] * smoothstep(0, 0.7, k)]
  }
  if (r.stage === 'releasing') {
    const k = smoothstep(0, 1, (r.recline - L.lies) / (0.95 - L.lies))
    return [droop[0] + (lie[0] - droop[0]) * k, droop[1] + (lie[1] - droop[1]) * k, droop[2] * (1 - smoothstep(0.2, 0.9, k))]
  }
  if (r.stage === 'ended') return lie
  // Study 40 (`states`): standing or dormant, as low as the simulation lays it (its recline): from upright to a
  // low curl, bent over from its foot with its crest turned down; coming up from lying after its films have gone,
  // from the ground into that curl.
  if (states && (r.stage === 'holding' || r.stage === 'dormant') && r.recline > 0) {
    const D = DORMANCY
    const curl = states === 'curl' ? POSTURE.restCurl : POSTURE.rest
    if (r.recline <= D.lie) {
      const k = r.recline / D.lie
      return [curl[0] * k, droop[1] + (curl[1] - droop[1]) * k, curl[2] * k]
    }
    const k = Math.min(1, (r.recline - D.lie) / (0.95 - D.lie))
    return [curl[0] + (lie[0] - curl[0]) * k, curl[1] + (lie[1] - curl[1]) * k, curl[2] * (1 - k)]
  }
  return [0, droop[1], 0]
}

/** 1 when a transition happened `since` seconds ago, 0 once `fade` has passed. */
const recency = (since, fade) => 1 - smoothstep(0, fade, since)

/** Compile the accent into a material, or take it out again (exactly as before). */
function setWarm(material, on) {
  const has = material.defines?.WARM !== undefined
  if (has === on) return
  material.defines = { ...material.defines }
  if (on) material.defines.WARM = ''
  else delete material.defines.WARM
  material.needsUpdate = true
}

/** The accent's uniforms, on one of the lifecycle's own materials. */
function warmUniforms(material) {
  const u = material.uniforms
  u.uWarmTint = { value: new THREE.Color(WARM.tint) }
  u.uWarmGlow = { value: 0 }
  u.uWarmIn = { value: 0 }
  u.uWarmAt = { value: new THREE.Vector4(0, 0, 0, 1) }
  u.uWarm = { value: new THREE.Vector4() }
  u.uAbsorb = { value: new THREE.Vector4() }
  u.uGrow = { value: new THREE.Vector4() }
  u.uWarmSheen = { value: 0 }
  return material
}

/** The patch's default view, relative to the colony: inside the orbit's own limits. */
const VIEW = { target: [1.0, 0, -0.33], from: [6.2, 5.0, 0.6] }

/**
 * With the shared tissue: every colony it joins and the ground between, from
 * the south, well above; `from` is per unit of how far the colonies spread.
 */
const VIEW_CONDUIT = { from: [0.03, 1.15, 0.8], least: 7 }

/** A separable box blur of a res × res grid, for display. */
function blur(src, out, res, radius) {
  const tmp = new Float32Array(src.length)
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const ii = i + k
        if (ii < 0 || ii >= res) continue
        s += src[j * res + ii]
        n++
      }
      tmp[j * res + i] = s / n
    }
  }
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const jj = j + k
        if (jj < 0 || jj >= res) continue
        s += tmp[jj * res + i]
        n++
      }
      out[j * res + i] = s / n
    }
  }
}

/**
 * As `blur`, inside a window of the grid only ([i0, i1, j0, j1], inclusive),
 * reading the cells around it; the rest of `out` is left as it was. `tmp` is
 * the caller's (as long as the grid).
 */
function blurWindow(src, out, res, radius, [i0, i1, j0, j1], tmp) {
  const ja = Math.max(0, j0 - radius)
  const jb = Math.min(res - 1, j1 + radius)
  for (let j = ja; j <= jb; j++) {
    for (let i = i0; i <= i1; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const ii = i + k
        if (ii < 0 || ii >= res) continue
        s += src[j * res + ii]
        n++
      }
      tmp[j * res + i] = s / n
    }
  }
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const jj = j + k
        if (jj < 0 || jj >= res) continue
        s += tmp[jj * res + i]
        n++
      }
      out[j * res + i] = s / n
    }
  }
}

/** Bilinear read of a res × res grid at (u, v). */
function sample(grid, res, u, v) {
  const x = Math.min(1, Math.max(0, u)) * res - 0.5
  const y = Math.min(1, Math.max(0, v)) * res - 0.5
  const i0 = Math.max(0, Math.min(res - 1, Math.floor(x)))
  const j0 = Math.max(0, Math.min(res - 1, Math.floor(y)))
  const i1 = Math.min(res - 1, i0 + 1)
  const j1 = Math.min(res - 1, j0 + 1)
  const fx = Math.min(1, Math.max(0, x - i0))
  const fy = Math.min(1, Math.max(0, y - j0))
  return (
    grid[j0 * res + i0] * (1 - fx) * (1 - fy) +
    grid[j0 * res + i1] * fx * (1 - fy) +
    grid[j1 * res + i0] * (1 - fx) * fy +
    grid[j1 * res + i1] * fx * fy
  )
}

const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

const tmp = {
  m: new THREE.Matrix4(),
  q: new THREE.Quaternion(),
  p: new THREE.Vector3(),
  s: new THREE.Vector3(),
  x: new THREE.Vector3(),
  y: new THREE.Vector3(),
  z: new THREE.Vector3(),
  v: new THREE.Vector3(),
  up: new THREE.Vector3(0, 1, 0),
}

/** One resident: its membrane, its own two materials, its own stage. */
function Resident({ resident: r, lifecycle, world, meshes, growth, waterLine, openness, accumulation, visible, legible = false, age = false, closeRange = false, encounter = null, notice = null, living = false, passage = false, cueLegible = false, cycle = false, acknowledging = null, states = false, bow = false, receive = false, sense = false, crestBead = true, matterLook = null, circulation = false, weathered = null }) {
  // M3R (`closeRange`): its posture (POSTURE), and a closed sheet.
  const posture = closeRange
  const shared = !!lifecycle.commons
  const acks = !!acknowledging
  const materials = useMemo(
    () =>
      meshes.map((m) =>
        warmUniforms(
          createFormMaterial({
            ...m,
            ...(legible ? { wind: true, release: true, passage } : null),
            ...(shared ? { stain: true } : null),
            ...(posture ? { posture: true } : null),
            ...(encounter ? { encounter: true } : null),
            ...(notice ? { notice: NOTICE.tint } : null),
            ...(living ? { living: true } : null),
            ...(acks ? { ack: true } : null),
            ...(sense ? { sense } : null),
            ...(circulation ? { circulation } : null),
            ...(weathered ? { weathering: WEATHER_LOOK } : null),
          }),
        ),
      ).map((material) => {
        // Study 32: where a film came away, a warm pearl rather than a thin film's colours.
        if (cycle && material.uniforms.uOpalA) CYCLE.opal.forEach((hex, k) => material.uniforms[['uOpalA', 'uOpalB', 'uOpalC'][k]].value.set(hex))
        return material
      }),
    [meshes, legible, shared, posture, encounter, notice, living, passage, cycle, acks, sense, circulation, weathered],
  )
  // M3R: the ground under it, as a plane (its slope along x and z, and its
  // height at the foot against the foot's own), for it to lie on.
  const tilt = useMemo(() => {
    if (!posture) return null
    const [x, y, z] = r.desc.p
    const g = (gx, gz) => world.groundY(...world.toUV(gx, gz))
    const e = 0.35
    return [(g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e), g(x, z) - y]
  }, [posture, r, world])
  // D1: where its films came away (as it stood), and the air bending it now.
  const marks = useRef({ list: [] })
  // M4C: its dose as last seen, and how fast it has been rising (eased).
  const gathering = useRef({ dose: 0, t: -1, rate: 0 })
  const bend = useRef(new THREE.Vector3())
  // M3E: its film as drawn now, for the encounter (only while it is the one met).
  const posed = useRef({ array: null, tick: 0 })
  // (C04's study) What it holds in the ground under it, read once a second.
  const weatherCache = useRef({})
  // (docs/81) The posture it held as it ended: where its farewell begins. (docs/82) Its breath's phase as it slows.
  const lastBent = useRef(null)
  const farewellMemo = useRef({})
  const quietPhase = useRef(0)
  const edgeGlows = useMemo(() => materials.map((m) => m.uniforms.uEdgeGlow?.value ?? 0), [materials])
  // (M3C, `living: 'fan'`: the refined preset.)
  const LV = living === 'fan' ? LIVING_FAN : LIVING
  const geo = useMemo(() => buildBlooms([r.desc], world, new FormWriter(), { ...(living ? { detail: LIVING.detail } : null), bead: crestBead }), [r, world, living, crestBead])
  // E01 part 2: the sheet's length up its columns (its uv.y is the arc length from its foot), so what it perceives
  // keeps to its part of the sheet however the sheet curls or bows.
  const senseLen = useMemo(() => {
    const uv = sense && geo.film?.attributes?.uv
    if (!uv) return r.desc.height * 1.4
    let most = 0
    for (let i = 0; i < uv.count; i++) most = Math.max(most, uv.getY(i))
    return Math.max(most, 0.05)
  }, [geo, sense, r])
  // M3L: its own shape of folds (by its seed), how gathered it is (a spring,
  // on the visitor's clock) and from which side; and the film's point its
  // bead hangs from.
  const fold = useMemo(() => {
    if (!living) return null
    const seed = r.desc.seed ?? 0
    const f = (k) => ((seed * k) % 997) / 997
    const k1 = LV.flutes[0] + Math.floor(f(7) * (LV.flutes[1] - LV.flutes[0] + 1))
    return { k1, k2: k1 * LV.ruffle + f(13), phase: f(29) * 2 * Math.PI, breath: f(41) * 2 * Math.PI }
  }, [living, r, LV])
  const gather = useRef({ G: 0, v: 0, side: 0 })
  // M3L: where across the sheet its crest stands (uv.x of its highest point), which it closes around.
  const crestU = useMemo(() => {
    if (!living || !geo.film) return 0
    const p = geo.film.attributes.position.array
    const uvA = geo.film.attributes.uv.array
    let best = 0
    let top = -Infinity
    for (let i = 0; i < p.length / 3; i++) {
      if (p[3 * i + 1] > top) {
        top = p[3 * i + 1]
        best = uvA[2 * i]
      }
    }
    return best
  }, [living, geo])
  const tip = useMemo(() => {
    if (!living || !geo.solid || !geo.film || !geo.solid.attributes.position.count) return -1
    const a = geo.solid.attributes.aAnchor.array
    const p = geo.film.attributes.position.array
    let best = -1
    let bd = Infinity
    for (let i = 0; i < p.length / 3; i++) {
      const d = (p[3 * i] - a[0]) ** 2 + (p[3 * i + 1] - a[1]) ** 2 + (p[3 * i + 2] - a[2]) ** 2
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best
  }, [living, geo])
  useEffect(
    () => () => {
      materials.forEach((m) => m.dispose())
      geo.solid?.dispose()
      geo.film?.dispose()
    },
    [materials, geo],
  )
  const solid = useRef(null)
  // Study 39: the resident as drawn between the simulation's steps.
  const view = useMemo(() => Object.create(r), [r])
  // Study 40 (`states`): how far at rest it is drawn, how much it is filling (both eased), and its breath's phase;
  // (40b, `'curl'`) how far its edges have rolled.
  const rest = useRef({ d: 0, w: 0, phase: 0, c: 0 })
  // B02 (`circulation`): the B matter it has itself taken up, its current episode, the donor's matter setting out, and
  // its dormancy (where it fell asleep, how deep it settled, how it stood as it woke).
  const circ = useRef({ bPrev: null, bRecent: 0, bRecentAt: -1e9, epStart: -1e9, epAmt: 0, lastTake: -1e9, donor: 0, share: 0, stage: null, fill0: DORMANCY.enter, dMax: 0, kMax: 0, kf: null, dW: null, kW: null, bloomG: 0, quiet: null })
  // E01 part 2 (`sense`): what it perceives and does, as drawn (SENSE).
  const senseRef = useRef({ init: false, rel: 0, need: 0, inR: 0, inN: 0, adR: 0, adN: 0, prep: 0, flowR: 0, flowN: 0, ready: 0, open: 0, prog: 0, dirR: [1, 0], dirN: [1, 0], sentSeen: null, gaveSeen: 0, pulseAt: -1e9, pulseAmt: 0, callSeen: null, callAt: -1e9, stage: null, fill0: 0.4, relAtCommit: 0, dirs: {} })

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const ended = r.stage === 'ended'
    // (docs/91, staged) A living resident's share of the global decline (Residual Afterglow), drawn only: softer
    // tension, a shallower, slower breath, a slower answer to the air, a little more bow, its light lower. Its stage,
    // matter and timing are the simulation's; an ended contour and its farewell are untouched.
    const dR = ended ? 0 : WORLD_ZONE.uWZd.value.y
    const R = drawnOf(view, r, lifecycle.between)
    const now = lifecycle.drawnT
    // E01 part 2 (`sense`): perception, commitment, readiness, a gift, uptake, calling (SENSE).
    const SN = senseRef.current
    let sensed = null
    if (sense && !ended && lifecycle.commons) {
      const K = lifecycle.commons.K
      const SS = lifecycle.support?.S ?? null
      const D = DORMANCY
      const dtS = Math.min(delta, 0.1)
      // (e01r draws the body's responses too; e01s, `soft`, only what it perceives.)
      const soft = sense === 'soft'
      const a = 1 - Math.exp(-dtS / (soft ? SENSE.soft.ease : SENSE.ease))
      const fillS = R.body / Math.max(r.need, 1e-6)
      // (What it had sent and called before it was first drawn is not news.)
      if (!SN.init) {
        SN.init = true
        SN.sentSeen = r.sentAt ?? null
        SN.gaveSeen = r.gave ?? 0
        SN.callSeen = r.calling?.last ?? null
        SN.stage = r.stage
      }
      const relT = Math.min(1, (r.dose ?? 0) / K.threshold)
      SN.rel += (relT - SN.rel) * a
      const needT = SS ? Math.min(1, (r.needDose ?? 0) / SS.threshold) : 0
      SN.need += (needT - SN.need) * a
      // How strongly it reads each now (a need is read only standing, as the simulation reads it).
      SN.inR += (Math.min(1, (r.cue ?? 0) / SENSE.intake.release) - SN.inR) * a
      SN.inN += ((r.stage === 'holding' ? Math.min(1, (r.needCue ?? 0) / SENSE.intake.need) : 0) - SN.inN) * a
      // Adapting to what it reads: slowly toward it while it holds, recovering slowly as it passes (on the world's
      // clock, as the simulation's own gathering and forgetting are).
      const AD = SENSE.soft.adapt
      const dtW = Math.max(0, Math.min(1, now - (SN.lastNow ?? now)))
      SN.lastNow = now
      SN.adR += (SN.inR - SN.adR) * (1 - Math.exp(-dtW / (SN.inR > SN.adR ? AD.rise : AD.fall)))
      SN.adN += (SN.inN - SN.adN) * (1 - Math.exp(-dtW / (SN.inN > SN.adN ? AD.rise : AD.fall)))
      senseDirs(sensePuffs(lifecycle.commons), r, lifecycle.colony.index, K.ownByColony, SN.dirs)
      easeDir(SN.dirR, SN.dirs.rel, a)
      easeDir(SN.dirN, SN.dirs.need, a)
      // A: committed (receding), then letting go.
      let prep = 0
      let flowR = 0
      if (r.stage === 'receding' && SN.stage !== 'receding') SN.relAtCommit = relT
      if (r.stage === 'receding') prep = smoothstep(0, LIFECYCLE.recede, R.stageTime)
      else if (r.stage === 'releasing') {
        prep = 1 - goneOf(r, now)
        flowR = 1
      }
      SN.prep += (prep - SN.prep) * (1 - Math.exp(-dtS / SENSE.prep.ease))
      SN.flowR += (flowR - SN.flowR) * a
      // B: ready to give only while it could (standing, with plenty, rested, hearing one); or to send its spending.
      // A gift: as its gathering nears the threshold, while what it hears now would carry it over (the simulation's
      // own arithmetic: the dose its reading now would settle at, against the threshold). A far, faint call that
      // holds its gathering below the threshold for minutes is heard (the shimmer), not answered, so nothing gathers.
      // A trickle: as its spending gathers toward a parcel (toGive), while the simulation has it sending it.
      let ready = 0
      if (SS && r.stage === 'holding' && r.heard) {
        const settles = ((r.needCue ?? 0) * K.every * LIFECYCLE.step) / (1 - Math.exp((-K.every * LIFECYCLE.step) / SS.forget))
        if (fillS >= SS.gives && lifecycle.t >= (r.restUntil ?? 0)) ready = smoothstep(0.3, 1, needT) * smoothstep(0.85, 1.15, settles / SS.threshold)
        else if (fillS >= SS.call && (r.needDose ?? 0) >= 0.5 * SS.threshold) ready = 0.35 * smoothstep(0, 1, (r.toGive ?? 0) / SS.trickle)
      }
      SN.ready += (ready - SN.ready) * a
      // A gift (or a trickle of its spending) sent: its foot contracts and lets go, by how much it gave.
      if (r.sentAt !== undefined && r.sentAt !== SN.sentSeen) {
        SN.pulseAt = r.sentAt
        SN.pulseAmt = Math.min(1.4, Math.max(0.25, ((r.gave ?? 0) - SN.gaveSeen) / SENSE.give.unit))
        SN.sentSeen = r.sentAt
      }
      SN.gaveSeen = r.gave ?? 0
      const G = SENSE.give
      const sinceGive = now - SN.pulseAt
      const pulse = sinceGive >= 0 && sinceGive < 14 ? (1 - Math.exp(-sinceGive / G.rise)) * Math.exp(-sinceGive / G.fall) * SN.pulseAmt : 0
      SN.flowN += ((pulse > 0.04 ? 1 : 0) - SN.flowN) * a
      // Taking matter up at its foot (as the warm accent reads it: against what it can take in now).
      const taking = r.stage === 'forming' || r.stage === 'holding' || r.stage === 'dormant'
      const rateUp = LIFECYCLE.uptake * (r.stage === 'dormant' ? D.uptake : r.stage === 'holding' ? 0.5 : 1)
      const takeT = taking ? Math.min(1, recentAt(r.inflow ?? 0, r.inflowAt ?? -1e9, now) / (rateUp * RECENT)) : 0
      SN.open += (takeT - SN.open) * a
      // Dormant: its share of the way back to waking, from where it lay down.
      if (r.stage === 'dormant' && SN.stage !== 'dormant') SN.fill0 = Math.min(fillS, D.enter)
      const prog = r.stage === 'dormant' ? Math.min(1, Math.max(0, (fillS - SN.fill0) / Math.max(D.leave - SN.fill0, 0.05))) : 0
      SN.prog += (prog - SN.prog) * (1 - Math.exp(-dtS / SENSE.slow))
      // Each call: one slow breath out.
      const last = r.calling?.last
      if (last !== undefined && last !== SN.callSeen) {
        SN.callAt = last
        SN.callSeen = last
      }
      SN.stage = r.stage
      // The shimmers: as strongly as it reads the cue now (a release's held by its commitment, if it perceived what
      // it committed to), over as much of it as its gathering has come toward the threshold, or its commitment.
      const heldR = SENSE.held.most * SN.prep * smoothstep(SENSE.held.from * 0.6, SENSE.held.from, SN.relAtCommit)
      SN.showR = Math.max(SN.inR * (0.35 + 0.65 * SN.rel), heldR)
      SN.spreadR = Math.max(0.6 * SN.rel, SN.prep)
      SN.showN = SN.inN * (0.35 + 0.65 * SN.need)
      SN.spreadN = Math.max(0.6 * SN.need, SN.ready)
      if (soft) {
        // Refined: as strongly as it reads the cue now, less as it adapts to it; as much of it as its gathering has
        // come toward the threshold. Nothing held by its commitment: that is the body's (e01g's release).
        SN.showR = SN.inR * (1 - AD.depth * SN.adR) * (0.4 + 0.6 * SN.rel)
        SN.spreadR = SN.rel
        SN.showN = SN.inN * (1 - AD.depth * SN.adN) * (0.4 + 0.6 * SN.need)
        SN.spreadN = SN.need
      }

      const sinceCall = now - SN.callAt
      const callPulse = sinceCall >= 0 && sinceCall < 16 ? (1 - Math.exp(-sinceCall / SENSE.call.rise)) * Math.exp(-sinceCall / SENSE.call.fall) : 0
      sensed = { pulse, callPulse, bodily: !soft, squeeze: soft ? 0 : G.squeeze * SN.ready + G.pulse * pulse - SENSE.take.open * SN.open }
      if (typeof window !== 'undefined' && window.__senseLog) {
        window.__senseLog[lifecycle.colony.index + '.' + r.id] = { t: +now.toFixed(2), stage: r.stage, fill: +fillS.toFixed(3), showR: +SN.showR.toFixed(3), showN: +SN.showN.toFixed(3), dirR: SN.dirR.map((x) => +x.toFixed(2)), dirN: SN.dirN.map((x) => +x.toFixed(2)), rel: +SN.rel.toFixed(3), need: +SN.need.toFixed(3), prep: +SN.prep.toFixed(3), ready: +SN.ready.toFixed(3), pulse: +pulse.toFixed(3), open: +SN.open.toFixed(3), prog: +SN.prog.toFixed(3), call: +callPulse.toFixed(3), dose: r.dose ?? 0, needDose: r.needDose ?? 0, heard: r.heard ? r.heard.colony + '.' + r.heard.resident : null }
      }
    }
    // B02 (`circulation`): what of B's matter it has itself taken up since the last frame (its own record), and its
    // stage's moments: falling asleep (where, from what), and waking (how it lay).
    const C = circ.current
    if (circulation) {
      let bTaken = 0
      if (r.takenFrom) for (const k in r.takenFrom) if (k.includes('support from colony')) bTaken += r.takenFrom[k]
      if (C.bPrev === null) C.bPrev = bTaken
      const dB = Math.max(0, bTaken - C.bPrev)
      C.bPrev = bTaken
      if (dB > 1e-7) {
        if (now - C.lastTake > CIRCULATION.episode) {
          C.epStart = now
          C.epAmt = 0
        }
        C.epAmt += dB
        C.lastTake = now
        C.bRecent = recentAt(C.bRecent, C.bRecentAt, now) + dB
        C.bRecentAt = now
        // (B02f: a bout of uptake: what it has taken since it last paused.)
        if (C.boutDone !== false) C.bout = 0
        C.bout = (C.bout ?? 0) + dB
        C.boutDone = false
      }
      // B02f: a bout complete, its moment of fullness begins, from wherever the last one is.
      if (circulation === 'fullness' && C.boutDone === false && now - C.lastTake > FULLNESS.quiet) {
        C.boutDone = true
        if (C.bout >= FULLNESS.least * (lifecycle.support?.S.trickle ?? 0.005)) {
          C.evFrom = C.ev ?? 0
          C.evAt = now
          C.evAmp = Math.min(1, FULLNESS.base + (1 - FULLNESS.base) * Math.sqrt(C.bout / CIRCULATION.ref))
        }
      }
      if (circulation === 'fullness') {
        const F = FULLNESS
        let E = 0
        if (C.evAt != null) {
          const te = now - C.evAt
          if (te < F.rise) E = C.evFrom + (C.evAmp - C.evFrom) * smoothstep(0, F.rise, te)
          else if (te < F.rise + F.hold) E = C.evAmp
          else E = C.evAmp * (1 - smoothstep(F.rise + F.hold, F.rise + F.hold + F.settle, te))
        }
        C.ev = E
      }
      if (r.stage !== C.stage) {
        if (r.stage === 'dormant') {
          // (Its lowest in this dormancy, kept below, as the simulation records it: the same for a visitor who saw it
          // fall asleep and one who arrived later, whatever it fell to, or recovered, between.)
          C.fill0 = Math.min(r.lowFill ?? R.body / r.need, R.body / r.need, DORMANCY.enter)
          C.dMax = rest.current.d
          C.kMax = C.kf ?? Math.min(1, r.recline / DORMANCY.lie)
        }
        if (C.stage === 'dormant' && r.stage === 'holding') {
          C.dW = rest.current.d
          C.kW = C.kf
        }
        C.stage = r.stage
      }
      if (r.stage === 'dormant') C.fill0 = Math.min(C.fill0, R.body / r.need, r.lowFill ?? 1)
      // B02e: nourishment, by the matter it has itself taken up in this episode (rising as it comes in), held
      // softly once it is in, then let go; two followers in series, rising and falling at their own pace.
      if (circulation === 'nourish') {
        const NR = NOURISH
        const amtN = Math.min(1, Math.sqrt(C.epAmt / CIRCULATION.ref))
        const tN = now - C.epStart
        const target = tN >= 0 && tN < 40 && amtN > 0.01 ? amtN * smoothstep(0, NR.rise, tN) * (now - C.lastTake < NR.hold ? 1 : 0) : 0
        const dtN = Math.min(delta, 0.1)
        const f1 = target > (C.n1 ?? 0) ? NR.follow[0] : NR.follow[1]
        C.n1 = (C.n1 ?? 0) + (target - (C.n1 ?? 0)) * (1 - Math.exp(-dtN / f1))
        const f2 = C.n1 > (C.n2 ?? 0) ? NR.follow[0] : NR.follow[1]
        C.n2 = (C.n2 ?? 0) + (C.n1 - (C.n2 ?? 0)) * (1 - Math.exp(-dtN / f2))
      }
    }
    // Study 40: at rest by the matter it holds (standing or dormant), filling by how fast that is rising.
    const SV = rest.current
    if (states) {
      const LS = LIFE_STATES
      const settled = r.stage === 'holding' || r.stage === 'dormant'
      const fillNow = R.body / r.need
      let target = settled ? smoothstep(LS.awake, LS.asleep, fillNow) : 0
      let ease = LS.ease
      if (circulation && settled) {
        const CI = CIRCULATION
        if (r.stage === 'dormant') {
          // (How deep it has settled into this dormancy: as the simulation lays it, falling asleep.)
          // (Recovery unfolds only what lies beyond the gap: never below how the simulation has laid it, which a
          // resident falling asleep from forming has not yet done.)
          // (And as deep as its lowest would lay it, if that was before it was first drawn.)
          C.dMax = Math.max(C.dMax, target, smoothstep(LS.awake, LS.asleep, C.fill0))
          target = C.dMax - Math.max(0, C.dMax - CI.gap.rest) * recovered(C.fill0, fillNow)
        } else if (r.wokeAt != null && now - r.wokeAt < CI.wake && C.dW != null) {
          target = C.dW + (target - C.dW) * smoothstep(0, CI.wake, now - r.wokeAt)
          ease = 0.4
        }
        // (A standing resident's loss, a gift's, settles gently.)
        if (r.stage === 'holding' && target > SV.d && ease === LS.ease) ease = CI.loss
      }
      const a = 1 - Math.exp(-Math.min(delta, 0.1) / ease)
      // (B02: drawn first where it already is, rather than settling into it from upright as the Habitat opens.)
      if (circulation && !SV.seen) {
        SV.d = target
        SV.seen = true
      }
      SV.d += (target - SV.d) * a
      SV.w += ((settled ? smoothstep(LS.flow[0], LS.flow[1], r.flow ?? 0) : 0) - SV.w) * a
      if (states === 'curl') {
        const tau = SV.d > SV.c ? LS.curl.ease[0] : LS.curl.ease[1]
        SV.c += (SV.d - SV.c) * (1 - Math.exp(-Math.min(delta, 0.1) / tau))
      }
    }
    if (legible) {
      const d = r.desc
      // Where its films came away (the simulation's record of each release):
      // its place across the sheet, and its height on the resident as it
      // stood, from how far it lay then.
      const m = marks.current
      const left = r.left ?? []
      while (m.list.length < Math.min(4, left.length)) {
        const e = left[m.list.length]
        const k = Math.min(1, Math.max(0, (e.height - 0.1) / Math.max(d.height * (1 - e.recline), 1e-3)))
        m.list.push([e.along, d.height * k, MARK.radius * d.height, e.t])
      }
      // The air at its crest, on the simulation's own clock.
      const target = tmp.x.set(0, 0, 0)
      const give = WIND.give[r.stage] ?? 0
      if (give > 0) {
        const air = typeof lifecycle.air === 'function' ? lifecycle.air() : lifecycle.air.current
        const w = airWaves(d.p[0], d.p[1] + d.height * 0.8, d.p[2], lifecycle.t, air)
        const full = r.need > 0 ? Math.min(1, R.taken / r.need) : 1
        const k = WIND.gain * give * (1.4 - 0.4 * full) * (1 - R.recline) * R.unfold * (states ? 1 - 0.7 * SV.d : 1) * (1 - 0.2 * dR)
        target.set(w.vx * k, 0, w.vz * k)
      }
      // M1: turned toward a neighbour's release (the simulation's `reach`), as far as it stands.
      if (r.reach && r.stage !== 'ended') {
        const turn = d.height * (1 - R.recline) * R.unfold
        target.x += r.reach[0] * turn
        target.z += r.reach[1] * turn
      }
      // E01 part 2: ready to give, it turns toward the one calling.
      if (sensed?.bodily && SN.ready > 0.005) {
        const turn = d.height * (1 - R.recline) * R.unfold * SENSE.give.lean * SN.ready
        target.x += SN.dirN[0] * turn
        target.z += SN.dirN[1] * turn
      }
      bend.current.lerp(target, Math.min(1, Math.min(delta, 0.1) / (WIND.ease * (1 + dR))))
    }
    // Releasing, it thins as its films leave; ended, its contour is as
    // present as the matter it still holds, and never less than a trace.
    // D1 (`legible`): as present as the matter its body holds now, against
    // a full body for its height — faint as it begins to form, filling as it
    // takes matter up, a little denser than the colony's placed veils when
    // full, thinner as its films leave, and as an old contour, as much as
    // it still holds.
    const full = LIFECYCLE.bodyPerHeight * r.desc.height
    // (M3, `age`: an old contour settles toward the ground as it ages.)
    const settled = age && ended ? 1 - AGE.contour[2] * smoothstep(AGE.contour[0], AGE.contour[1], R.stageTime) : 1
    // (M3R, `closeRange`: as it ends, from the one to the other over a few
    // seconds, not at once: the body becomes the contour, it does not dim.)
    // C04's study (`weatherLook`): its look from what it holds; its trace from its matter still here (weatherLookOf).
    const wl = weathered && ended && weathered.on !== false ? weatherLookOf(r, lifecycle, weatherCache.current) : null
    // (docs/80: one of C04's three approaches, by its phase from the study clock or the simulation.)
    const styleOf = wl && WEATHER_STYLES[weathered.style]
    const sl = styleOf ? styleOf(weathered.clock ?? Math.min(1, R.stageTime / 90) + (1 - wl.l) + (1 - wl.s * wl.s)) : null
    // (docs/81: the farewell, by its phase from the study clock or the simulation.)
    // (docs/85: live, phased by the world; otherwise the study clock, or the proposed coupling of docs/80.)
    const phase = !wl ? 0 : weathered.clock ?? (weathered.live ? liveFarewellPhase(R.stageTime, wl, farewellMemo.current) : Math.min(1, R.stageTime / 20) + Math.min(1, Math.max(0, (R.stageTime - 20) / 120)) + (1 - wl.l) + (1 - wl.s * wl.s))
    const fw = wl && FAREWELLS[weathered.style]
      ? farewellLook(weathered.style, phase, lastBent.current ?? POSTURE.rest, weathered.material, weathered.live ? { s: wl.s } : null)
      : null
    // (docs/82) Its last pulse in the residue where it lies (docs/85: each resident in its own slot).
    if (weathered) {
      const d = r.desc
      setResiduePulse(`${lifecycle.colony?.index}:${r.id}`, d.p[0] + Math.cos(d.lean) * 0.45 * d.height, d.p[2] + Math.sin(d.lean) * 0.45 * d.height, 0.6 + (fw?.pulseWiden ?? 0), fw?.quiet ? fw.pulse : 0)
      // (docs/83: a little rose and champagne warmth in it; docs/82's pearl otherwise.)
      // (docs/84: a lilac rose-opal, no champagne.)
      if (fw?.material >= 4) RESIDUE_PULSE_TINT.value.set(0.56, 0.47, 0.66)
      else if (fw?.material) RESIDUE_PULSE_TINT.value.set(0.66, 0.5, 0.52)
      else RESIDUE_PULSE_TINT.value.set(0.54, 0.47, 0.58)
    }
    const asEnded = sl || fw
      ? (0.3 + 0.85 * Math.min(1.1, r.contour0 / full)) * (sl ?? fw).presence
      : (wl ? WEATHER_LOOK.held * Math.sqrt(wl.trace) + 0.75 * (R.contour / full) * wl.dense : 0.2 + 0.75 * (R.contour / full)) * settled
    const presence = legible
      ? ended
        ? closeRange && !fw
          ? asEnded + (0.3 + 0.85 * Math.min(1.1, R.contour / full) - asEnded) * (1 - smoothstep(0, 6, R.stageTime))
          : asEnded
        : 0.3 + 0.85 * Math.min(1.1, R.body / full)
      : ended
        ? 0.22 + 0.4 * (r.contour0 > 0 ? R.contour / r.contour0 : 0)
        : r.stage === 'releasing'
          ? 1 - 0.3 * smoothstep(0, LIFECYCLE.release, R.stageTime)
          : 1
    // M3N: noticing the visitor (lib/notice.js), on the visitor's clock: its
    // lean and its crest's fold drawn with its air and posture (so the
    // encounter meets it where it is drawn), and its frost.
    const seen = notice ? notice.of(r, (ended ? R.contour : R.body) / full) : null
    // Study 39: the cue's arrival, if it has reached it (read from the commons).
    const ack = acknowledging && !ended ? acknowledging.of(r, t) : null
    // B02 (`circulation`): the fold as drawn: dormant, by its share of the way to waking, short of standing; waking, over
    // `wake` s from how it lay to how the simulation now stands it. Drawing only: the simulation's recline, which sets
    // where films leave, is unchanged.
    let restK = null
    if (circulation && posture && (r.stage === 'holding' || r.stage === 'dormant')) {
      const CI = CIRCULATION
      const simK = Math.min(1, r.recline / DORMANCY.lie)
      let target = simK
      if (r.stage === 'dormant') {
        // (As far as it has lain in this dormancy, as the simulation records it, if that was before it was first drawn.)
        C.kMax = Math.max(C.kMax, simK, Math.min(1, (r.deepest ?? 0) / DORMANCY.lie))
        target = C.kMax - Math.max(0, C.kMax - CI.gap.fold) * recovered(C.fill0, R.body / r.need)
      } else if (r.wokeAt != null && now - r.wokeAt < CI.wake && C.kW != null) {
        target = C.kW + (simK - C.kW) * smoothstep(0, CI.wake, now - r.wokeAt)
      }
      C.kf = C.kf == null ? target : C.kf + (target - C.kf) * (1 - Math.exp(-Math.min(delta, 0.1) / 0.8))
      restK = circulation === 'nourish' ? C.kf * (1 - NOURISH.open * (C.n2 ?? 0)) : circulation === 'fullness' ? C.kf * (1 - FULLNESS.open * (C.ev ?? 0)) : C.kf
    }
    let bent = posture ? postureOf(R, states, bow, bow === 'continuous' ? lifecycle.drawnT : lifecycle.t, lifecycle.exchange ? EXCHANGE : null, restK) : null
    if (bent && seen?.curl) bent = [bent[0], bent[1], bent[2] + seen.curl]
    // E01 part 2: dormant, unrolled by its share of the way back to waking (drawn only: its stage, and its waking,
    // are the simulation's).
    if (bent && sensed?.bodily && SN.prog > 0.001) {
      const k = SENSE.wake.unroll * SN.prog
      bent = [bent[0] * (1 - k), bent[1] + (POSTURE.droop[1] - bent[1]) * k, bent[2] * (1 - k)]
    }
    // (The air's bend grows with the square of the height over r.desc.height,
    // so the crest's own displacement is set through that.)
    const crest = Math.max(0.05, Math.min(1.4, 1.4 * Math.max(R.unfold, 0.05)) ** 2)
    const sheetH = r.desc.height * 1.4 * Math.max(R.unfold, 0.05)
    // (Study 40b, `'curl'`: its folds relax as it rests, and its sides roll in toward its face: a curvature
    // across it, `roll` radians at its edge.)
    // (B02e: nourished, it rests a little less and its curled sides unroll a little.)
    const nour = circulation === 'nourish' ? (C.n2 ?? 0) : 0
    // (B02f: its moment of fullness: tauter, its sides opening out past flat, its folds firm.)
    const evF = circulation === 'fullness' ? (C.ev ?? 0) : 0
    const dN = Math.max(0, SV.d - NOURISH.rest * nour - FULLNESS.rest * evF)
    const cN = Math.max(0, (SV.c ?? 0) - NOURISH.curl * nour)
    const halfWN = Math.max((r.desc.width ?? r.desc.height * 0.9) / 2, 0.08)
    const relaxed = states === 'curl' ? 1 - LIFE_STATES.curl.relax * cN * (1 - 0.6 * evF) : 1
    const rolled = states === 'curl' ? (LIFE_STATES.curl.roll * cN) / halfWN : 0
    // (B02f: its curl opening from above, toward flat: the foot as it was.)
    const unrolled = states === 'curl' ? (-FULLNESS.unroll * evF * LIFE_STATES.curl.roll * cN) / halfWN : 0
    // (docs/81) Its farewell carries its posture from the one it held as it ended, rather than laying it down at once.
    if (bent && dR > 0) bent = [bent[0] + 0.08 * dR, bent[1], bent[2] + 0.12 * dR]
    if (bent && !ended) lastBent.current = bent
    if (bent && fw) bent = fw.posture
    // M3L: its folds now, and how gathered it is.
    let liv = null
    if (fold) {
      const Gs = gather.current
      // (Study 40: taut as far as it is awake.)
      const k = (seen ? seen.tension : states ? (1 - dN) * (r.stage === 'forming' ? 0.55 : 1) : Gs.k ?? 0.5) * (1 - 0.3 * dR)
      Gs.k = k
      const w = 2 * Math.PI * lerpN(LV.hz[0], LV.hz[1], k)
      const zeta = lerpN(LV.damping[0], LV.damping[1], k)
      const dt = Math.min(delta, 0.05)
      const ackTarget = ack && ACK_GATHER ? ack.level * ACK_GATHER * (1 - R.recline) : 0
      const restTarget = states ? dN * (states === 'curl' ? LIFE_STATES.curl.furl : LIFE_STATES.furl) : 0
      // (`'curl'`: it gathers less as it notices the visitor; LIFE_STATES.curl.notice.)
      const noticed = seen ? seen.target * (states === 'curl' ? LIFE_STATES.curl.notice : 1) : 0
      // (E01 part 2: committed to letting go, its crown gathers; releasing, it opens as its films leave.)
      const prepTarget = sensed?.bodily ? SENSE.prep.gather * SN.prep * (1 - 0.5 * R.recline) : 0
      Gs.v += (w * w * (Math.max(noticed, ackTarget, restTarget, prepTarget) - Gs.G) - 2 * zeta * w * Gs.v) * dt
      Gs.G = Math.min(1.25, Math.max(-0.35, Gs.G + Gs.v * dt))
      const lx = Math.cos(r.desc.lean)
      const lz = Math.sin(r.desc.lean)
      if (seen) {
        Gs.side = seen.side[0] * -lz + seen.side[1] * lx
        // (M3C: the side it cups away from: in front of its face or behind it.)
        Gs.cup = Math.min(1, Math.max(-1, 3 * (seen.side[0] * lx + seen.side[1] * lz)))
      } else if (ackTarget > 0) {
        Gs.side = ack.side[0] * -lz + ack.side[1] * lx
        Gs.cup = 0
      } else if (prepTarget > 0.01) {
        Gs.side = Math.max(-1, Math.min(1, SN.dirR[0] * -lz + SN.dirR[1] * lx))
        Gs.cup = 0
      }
      // As deep as the matter it holds; relaxing as it lies down; grown as far as it has.
      const fill = Math.min(1, (ended ? R.contour : R.body) / full + NOURISH.full * nour + FULLNESS.full * evF)
      const amp = r.desc.height * Math.min(1, R.unfold * 1.2) * (ended ? LV.contour : Math.max(LV.contour, (1 - R.recline) ** 2))
      let breath = LV.breath[0] * Math.sin((t * 2 * Math.PI) / (LV.breath[1] * (1 + 0.5 * dR)) + fold.breath)
      if (states) {
        // (Study 40: its depth and period by how far at rest and how much filling; its phase carried on, so a
        // change of period never jumps.)
        const B = LIFE_STATES.breath
        const period = LV.breath[1] * lerpN(B.period[0], B.period[1], dN) * (1 - B.quicker * SV.w) * (1 + 0.5 * dR)
        SV.phase += (dt * 2 * Math.PI) / period
        breath = LV.breath[0] * lerpN(B.amp[0], B.amp[1], dN) * (1 + B.filling * SV.w) * Math.sin(SV.phase + fold.breath)
      }
      breath *= 1 - 0.35 * dR
      // (E01 part 2: ready to give, it holds its breath; calling, it breathes out.)
      if (sensed?.bodily) breath *= (1 - SENSE.give.hold * SN.ready) * (1 + SENSE.call.breath * sensed.callPulse)
      liv = {
        shape: [fold.k1, fold.k2, amp * lerpN(LV.flute[0], LV.flute[1], fill) * relaxed, amp * LV.ruffleDepth * fill * relaxed],
        move: [Gs.G + breath, lerpN(LV.draw[0], LV.draw[1], k), Gs.side, crestU],
        size: [(r.desc.width ?? r.desc.height * 0.9) / 2, sheetH, amp * lerpN(LV.lobe[0], LV.lobe[1], fill), fold.phase],
        form: [LV.form[0], Gs.cup ?? 0, LV.form[1], LV.form[2]],
        twist: LV.twist,
        lean: [lx, lz],
        time: t,
        // (B02f: how far its middle swells, nourished: none at its foot, its crest or its edges.)
        swell: FULLNESS.swell * evF * r.desc.height * 1.4 * Math.max(R.unfold, 0.05),
      }
    }
    if (liv && fw) {
      // (docs/81) Its folds restored for its last breath and deepened as it surrenders; one slow opening.
      const k = fw.fold / LV.contour
      liv.shape[2] *= k
      liv.shape[3] *= k
      liv.size[2] *= k
      if (fw.quiet) {
        // (docs/82) Its breath slowing and shallowing to stillness: a phase carried on, so the slowing never jumps.
        quietPhase.current += (Math.min(delta, 0.05) * 2 * Math.PI) / (LV.breath[1] * fw.breathSlow)
        liv.move[0] = LV.breath[0] * fw.breathAmp * Math.sin(quietPhase.current + fold.breath)
      } else liv.move[0] = fw.breathG
    }
    const leanX = bend.current.x + (seen ? seen.lean[0] / crest : 0)
    const leanZ = bend.current.z + (seen ? seen.lean[1] / crest : 0)
    // M3R: its bead goes with the last of its films (it shrinks into the
    // crest it hangs from), rather than vanishing once it has lain down.
    const bead = posture && r.stage === 'releasing' ? 1 - smoothstep(0.55, 1, R.stageTime / LIFECYCLE.release) : 1
    materials.forEach((material, k) => {
      const u = material.uniforms
      // (107D) How fully it answers Flourishing's optics (drawn only under the ecological atmosphere): a living resident
      // fully, a dormant one partly, an ended contour's remains faintly; eased, so an end never steps.
      if (u.uEcoLive) u.uEcoLive.value += ((ended ? 0.15 : r.stage === 'dormant' ? 0.6 : 1) - u.uEcoLive.value) * Math.min(1, delta * 0.4)
      // (M3L: its bead draws into its crest while it is gathered.)
      const drawn = liv ? (LV.beadIn ? 1 - smoothstep(0.03, LV.beadIn, liv.move[0]) : 1 - 0.9 * Math.min(1, Math.max(0, liv.move[0]))) : 1
      u.uGrowth.value = R.unfold * growth.current * (k === 0 ? bead * drawn : 1) * (wl && !sl && !fw ? wl.grow : 1)
      if (u.uWeather) {
        if (wl && !sl && !fw) u.uWeather.value.set(wl.milk, wl.matte, wl.soft, wl.ground)
        else u.uWeather.value.set(0, 0, 0, 0)
        if (fw?.quiet) {
          u.uWb.value.set(-1, 0, 0, 0)
          u.uWc.value.set(0, 0, 0, 0)
          u.uWd.value.set(0, 0, 0, 0)
          u.uWq.value.set(fw.dim, fw.drain, fw.recede, fw.bodyPulse)
          // (docs/84: its body's density as its own, against the resident's presence; docs/83: denser by 1.1.)
          u.uWm.value.set(fw.material, fw.material >= 4 ? 1 / (0.3 + 0.85 * Math.min(1.1, r.contour0 / full)) : 1.1, fw.material ? 1 : 0, 1)
        } else if (fw) {
          u.uWm.value.set(0, 0, 0, 0)
          u.uWb.value.set(fw.front, fw.waveAmp, fw.glow, fw.ribs)
          u.uWc.value.set(fw.flow, fw.consolidated, fw.weathering, fw.rest)
          u.uWd.value.set(fw.dissolve, fw.soft, fw.frost, fw.pulse)
          u.uWq.value.set(0, 0, 0, 0)
        } else {
          u.uWq.value.set(0, 0, 0, 0)
          u.uWm.value.set(0, 0, 0, 0)
          u.uWb.value.set(-1, 0, 0, 0)
          u.uWc.value.set(0, 0, 0, 0)
          u.uWd.value.set(0, 0, 0, 0)
        }
        if (fw) {
          u.uWx.value.set(fw.settle, 0.8, 0, 0)
          u.uWf.value.set(fw.nacre ?? 0, 0, 0, 0)
          u.uWg.value.set(0, 0, 0, 0.1)
        } else if (sl) {
          u.uWx.value.set(sl.settle, sl.uneven, sl.spread, sl.thin ?? 0)
          u.uWf.value.set(sl.nacre, sl.lace, sl.erode, sl.ground)
          u.uWg.value.set(sl.matte, sl.clarity, sl.lip, sl.soft)
        } else {
          u.uWx.value.set(0, 0, 0, 0)
          u.uWf.value.set(0, 0, 0, 0)
          u.uWg.value.set(0, 0, 0, 0.1)
        }
      }
      if (bent && u.uPosture) {
        u.uPosture.value.set(bent[0], bent[1], bent[2], r.desc.height * 1.4 * Math.max(R.unfold, 0.05))
        u.uTilt.value.set(...tilt)
      }
      u.uTime.value = t
      u.uWaterY.value = waterLine.current
      u.uGlow.value = 0.6
      // M3R: a living sheet stays closed (its thin spots light, never a few
      // holes, which read as eyes); it opens only where its films left.
      // (docs/81: its farewell keeps it whole; it dissolves from its edges and between its folds, not through holes.)
      u.uOpenness.value = fw ? 0 : closeRange ? Math.min(openness * 1.6, 0.34 / Math.max(r.desc.openness ?? 1, 1e-3)) : openness * 1.6
      u.uRecline.value = R.recline
      u.uBase.value.set(r.desc.p[0], r.desc.p[1], r.desc.p[2])
      u.uLean.value.set(Math.cos(r.desc.lean), Math.sin(r.desc.lean))
      u.uFade.value = presence
      // A contour's rim is quiet: it lies on the ground, it is not an object.
      if (u.uEdgeGlow) u.uEdgeGlow.value = ended ? (sl ? 0.06 * (1 - sl.matte) : fw ? 0.06 * (1 - 0.7 * (fw.dim ?? 0)) : wl ? wl.edge : 0.06) : edgeGlows[materials.indexOf(material)] * (1 - 0.35 * dR)
      if (u.uDeclineR) u.uDeclineR.value = dR
      setAccumulation(u, accumulation)
      if (u.uWind) u.uWind.value.set(leanX, 0, leanZ, r.desc.height)
      if (u.uLivingSwell) u.uLivingSwell.value = liv ? liv.swell : 0
      if (u.uLivingShape && liv) {
        u.uLivingShape.value.set(...liv.shape)
        u.uLivingMove.value.set(...liv.move)
        u.uLivingSize.value.set(...liv.size)
        u.uLivingForm.value.set(...liv.form)
        u.uLivingTwist.value = liv.twist
      }
      if (u.uLivingTip) {
        if (liv && tip >= 0) {
          const A = geo.film.attributes
          const at = livingAt([A.normal.array[3 * tip], A.normal.array[3 * tip + 1], A.normal.array[3 * tip + 2]], A.uv.array[2 * tip], A.uv.array[2 * tip + 1], A.aSway.array[tip], liv, [0, 0, 0])
          u.uLivingTip.value.set(at[0], at[1], at[2])
        } else u.uLivingTip.value.set(0, 0, 0)
      }
      if (u.uNotice) {
        if (seen) {
          u.uNotice.value.set(seen.side[0], seen.side[1], seen.frost, seen.spread)
          u.uNoticeAt.value.set(r.desc.p[0], r.desc.p[1], r.desc.p[2], sheetH)
          u.uNoticeCup.value.set(seen.cup + rolled, sheetH, unrolled, 0)
        } else {
          u.uNotice.value.z = 0
          u.uNoticeCup.value.set(rolled, sheetH, unrolled, 0)
        }
      }
      if (u.uSenseR) {
        if (sensed) {
          u.uSenseR.value.set(SN.dirR[0], SN.dirR[1], SN.showR * SENSE.look, SN.spreadR)
          u.uSenseN.value.set(SN.dirN[0], SN.dirN[1], SN.showN * SENSE.look, SN.spreadN)
          u.uSenseAt.value.set(r.desc.p[0], r.desc.p[1], r.desc.p[2], senseLen)
          if (sensed.bodily) u.uSenseF.value.set(SN.flowR, SN.flowN, sensed.pulse, sensed.squeeze)
          else u.uSenseF.value.set(0, 0, 0, 0)
        } else {
          u.uSenseR.value.z = 0
          u.uSenseN.value.z = 0
          u.uSenseF.value.w = 0
        }
      }
      if (u.uAck) {
        if (ack) {
          u.uAck.value.set(ack.side[0], ack.side[1], ack.level * ACK_LOOK.tint, ack.front)
          u.uAckAt.value.set(r.desc.p[0], r.desc.p[1], r.desc.p[2], sheetH)
        } else u.uAck.value.z = 0
      }
      if (u.uStain && sense) u.uStain.value.w = 0
      else if (u.uStain) {
        if (!cueLegible) u.uStain.value.set(...STAIN.color, ended ? 0 : STAIN.most * Math.min(1, Math.sqrt((r.dose ?? 0) / STAIN.full)))
        else {
          const S = STAIN_LEGIBLE
          const g = gathering.current
          const dose = r.dose ?? 0
          // (Study 39: on the simulation's time as drawn, so the stain changes continuously, not at each step.)
          const t = now
          if (g.t >= 0 && t > g.t) {
            const rate = Math.max(0, (dose - g.dose) / (t - g.t))
            g.rate += (rate - g.rate) * (1 - Math.exp(-(t - g.t) / S.ease))
          }
          g.dose = dose
          g.t = t
          const since = r.respondedAt === undefined ? 1e9 : t - r.respondedAt
          const w = S.most * Math.min(1, Math.sqrt(dose / S.full)) + S.gathering * Math.min(1, g.rate / S.rate) + S.respond * Math.exp(-since / (S.flash / 3)) * (since < S.flash ? 1 : 0)
          u.uStain.value.set(...STAIN.color, ended ? 0 : Math.min(0.85, w))
        }
      }
      if (u.uLeft) {
        const list = marks.current.list
        for (let k = 0; k < 4; k++) {
          const e = list[k]
          if (e) u.uLeft.value[k].set(e[0], e[1], e[2], smoothstep(0, MARK.away, now - e[3]))
          else u.uLeft.value[k].set(0, 0, 1, 0)
          // M3S: how freshly it parted there, and how long ago (the sheet's spring back).
          if (u.uLeftFresh) {
            const since = e ? now - e[3] : 1e9
            const [rise, full, gone] = PASSAGE.mark
            u.uLeftFresh.value.setComponent(k, smoothstep(0, rise, since) * (1 - smoothstep(full, gone, since)))
            u.uLeftSince.value.setComponent(k, e ? since : -1)
          }
        }
        u.uAcross.value.set(-Math.sin(r.desc.lean), Math.cos(r.desc.lean))
      }
    })
    // The warm accent (only the membrane carries it): where matter crosses
    // this body now, and how recently.
    const W = warmOf(lifecycle, cycle)
    const film = materials[1]
    if (film) {
      setWarm(film, !!W && !!(W.left || W.take || W.give || W.grow))
      if (W) {
        const u = film.uniforms
        u.uWarmTint.value.set(W.tint ?? WARM.tint)
        // B: the matter it has taken in over the last few seconds, as a share
        // of what full-rate uptake brings in that time.
        const g = W.grow
        const taking = g && (r.stage === 'forming' || r.stage === 'holding' || r.stage === 'dormant')
        // (Study 45, `receive`: against what it can take in now, in its own state (dormant, a third of a forming
        // resident's rate; standing, half), so a dormant resident taking up what reached it shows it at its foot.)
        const D = DORMANCY
        const rate = receive && lifecycle.dormancy ? LIFECYCLE.uptake * (r.stage === 'dormant' ? D.uptake : r.stage === 'holding' ? 0.5 : 1) : LIFECYCLE.uptake
        let n = taking ? Math.min(1, recentAt(r.inflow, r.inflowAt, now) / (rate * RECENT)) : 0
        // B01/B02 (`matterLook: 'nacre'`, NACRE_HELD): matter in its lower body, drawn as nacre rather than a warm
        // glow: what it takes up (as above), and, giving, what leaves it: a gift or a trickle of its spending drains
        // down into its foot as it sets out along its root (the simulation's parcel, while within `drain` m of it), and
        // the spending it is gathering to send (`toGive`) fills it as it gathers. Nothing before a gift: the simulation
        // has none.
        const nacre = matterLook === 'nacre'
        if (nacre && lifecycle.support && r.stage !== 'ended') {
          const Sp = lifecycle.support
          const NH = NACRE_HELD
          for (const q of Sp.parcels) {
            if (q.state !== 'moving' || q.from?.resident !== r.id || q.from?.colony !== lifecycle.colony.index) continue
            let gone = q.s
            for (let i = 0; i < q.seg; i++) gone += q.segs[i].part.len
            n = Math.max(n, (1 - smoothstep(0, NH.drain, gone)) * Math.min(1, Math.sqrt(q.amount / NH.ref)))
          }
          if ((r.toGive ?? 0) > 0) n = Math.max(n, Math.min(1, r.toGive / Sp.S.trickle) * Math.sqrt(Sp.S.trickle / NH.ref))
        }
        if (circulation && u.uCirc) {
          // B02: B's matter (b01i's mineral) where the warm accent drew all uptake. A's matter, what it takes up that is
          // not B's, keeps the warm accent, in proportion.
          const CI = CIRCULATION
          const nB = taking ? Math.min(1, recentAt(C.bRecent, C.bRecentAt, now) / (rate * RECENT)) : 0
          const nA = Math.max(0, n - nB)
          // Taking it in (rising while it comes), then assimilated: spreading thinner and turning pearl as it fades.
          const since = now - C.lastTake
          const amt = Math.min(1, Math.sqrt(C.epAmt / CI.ref))
          const takingB = since < 0.6
          const mB = takingB ? amt * smoothstep(0, CI.rise, now - C.epStart) : amt * Math.exp(-(since - 0.6) / CI.settle)
          const settle = takingB ? 0 : smoothstep(0, 3 * CI.settle, since)
          // Giving: its own parcel setting out along its root, gathering toward its foot as it goes.
          let mD = 0
          let left = 1
          if (lifecycle.support && r.stage !== 'ended') {
            const Sp = lifecycle.support
            for (const q of Sp.parcels) {
              if (q.state !== 'moving' || q.from?.resident !== r.id || q.from?.colony !== lifecycle.colony.index) continue
              let gone = q.s
              for (let i = 0; i < q.seg; i++) gone += q.segs[i].part.len
              const k = 1 - smoothstep(0, CI.drain, gone)
              if (k > 0) left = Math.min(left, 1 - k)
              mD = Math.max(mD, k * Math.min(1, Math.sqrt(q.amount / CI.ref)))
            }
            // (Only as the actual transfer begins: not the spending it gathers toward a trickle, `toGive`, which held the
            // matter in donors' bodies for tens of seconds at a time.)
          }
          C.donor += (mD - C.donor) * (1 - Math.exp(-Math.min(delta, 0.1) / (mD > C.donor ? 0.5 : 0.25)))
          const giving = C.donor > mB
          const m = Math.max(mB, C.donor)
          const strength = Math.max(nA, m)
          C.share = m / Math.max(1e-4, nA + m)
          const reach = giving ? CI.reach[0] + CI.reach[1] * (1 - left) * Math.min(1, C.donor + 0.3) : CI.reach[0] + CI.reach[1] * amt * (takingB ? smoothstep(0, CI.rise, now - C.epStart) : 1) + 0.1 * settle
          const gs = g ?? CYCLE.warm.grow
          if (u.uBloom) {
            // B02b: B's matter as the bloom instead; A's keeps the warm accent.
            const BL = BLOOM
            const L = senseLen
            u.uGrow.value.set(gs.strength * nA, CI.reach[0] + CI.reach[1] * Math.min(1, nA), gs.glow, gs.density)
            u.uCirc.value.set(0, settle, CI.pearl, (r.id * 1.7) % 6.283)
            if (u.uDiff) {
              // B02c: assimilation diffusing from its foot as it takes B's matter in; giving converging to its foot from
              // the send, handed on as the parcel's body leaves the root, then settling back.
              const BF = BLOOM_FRONT
              const BS = BLOOM_SOFT
              const soft = circulation === 'bloomSoft' || circulation === 'nourish' || circulation === 'fullness'
              const tD = now - C.epStart
              let dS = 0
              let dR = 0
              let dI = 0
              if (soft) {
                // B02d: permeating from its foot; its warmth integrated into its pearl; the fullness it leaves settling.
                if (tD >= 0 && tD < 40 && amt > 0.01) {
                  dR = L * (BS.take.from + BS.take.reach * (1 - Math.exp(-tD / BS.take.spread)))
                  dS = amt * smoothstep(0, BS.take.rise, tD) * (takingB ? 1 : Math.exp(-(since - 0.6) / BS.take.integrate))
                  dI = amt * smoothstep(0.3, 2.5, tD) * (since < BS.take.hold ? 1 : Math.exp(-(since - BS.take.hold) / BS.take.settle))
                }
                u.uDiff.value.set(dS, dR, BS.take.soft * L, dI)
              } else {
                if (tD >= 0 && tD < 30 && amt > 0.01) {
                  dS = amt * smoothstep(0, BF.take.rise, tD) * (takingB ? 1 : Math.exp(-(since - 0.6) / BF.take.fade))
                  dR = L * (BF.take.from + BF.take.reach * Math.sqrt(Math.min(1, tD / BF.take.spread)))
                  dI = smoothstep(BF.take.incorp[0], BF.take.incorp[1], tD)
                }
                u.uDiff.value.set(dS, dR, BF.take.width * L, dI)
              }
              let cS = 0
              let cR = BF.give.from * L
              let cC = 0
              let cSet = 0
              if (lifecycle.support && r.stage !== 'ended') {
                const Sp = lifecycle.support
                for (const q of Sp.parcels) {
                  if (q.state !== 'moving' || q.from?.resident !== r.id || q.from?.colony !== lifecycle.colony.index) continue
                  let gone = q.s
                  for (let i = 0; i < q.seg; i++) gone += q.segs[i].part.len
                  const speed = Math.max(1e-3, Sp.S.speed)
                  const age = gone / speed
                  const rel = Math.sqrt(q.amount / CI.ref)
                  const G = soft ? BS.give : BF.give
                  const gather = smoothstep(0, G.gather, age)
                  const eLen = G.emerge[0] + G.emerge[1] * rel
                  const out = smoothstep(0.12, 1, gone / eLen)
                  const after = Math.max(0, age - eLen / speed)
                  const k = Math.min(1, rel) * (G.start + (1 - G.start) * gather) * (gone < eLen ? 1 - 0.8 * out : 0.2 * Math.exp(-after / G.settle))
                  if (k > cS) {
                    cS = k
                    cR = L * (G.from - (G.from - G.to) * gather + (soft ? 0 : 0.12 * smoothstep(0.6, 1, out)))
                    cC = gather * (1 - out)
                    // (B02d: the fullness settling back near its foot as the matter has left, fading.)
                    cSet = soft ? Math.min(1, rel) * smoothstep(0.5, 1, out) * 0.5 * Math.exp(-after / G.full) : smoothstep(0.5, 1, out)
                  }
                }
              }
              C.bloomG += (cS - C.bloomG) * (1 - Math.exp(-Math.min(delta, 0.1) / 0.25))
              u.uConv.value.set(C.bloomG, cR, cC, cSet)
              u.uBloom.value.set(0, 0, 0.1, 1)
              const tw = r.wokeAt != null ? now - r.wokeAt : 1e9
              const quietTo = r.stage === 'dormant' ? BL.quiet * (1 - 0.5 * recovered(C.fill0, R.body / r.need)) : 0
              if (C.quiet == null) C.quiet = quietTo
              else if (!(tw >= 0 && tw < BL.wake.sweep)) C.quiet += (quietTo - C.quiet) * (1 - Math.exp(-Math.min(delta, 0.1) / 1.5))
              u.uBloomS.value.set(0, 0, L, C.quiet)
              if (tw >= 0 && tw < BL.wake.end) {
                const ws = smoothstep(0, BL.wake.rise, tw) * (1 - smoothstep(BL.wake.hold, BL.wake.end, tw))
                const W = BL.wake.width * L
                u.uWake.value.set(ws, -W + (1.3 * L + W) * smoothstep(0, BL.wake.sweep, tw), W, 0)
              } else u.uWake.value.set(0, 0, 1, 0)
              if (typeof window !== 'undefined' && window.__circLog) window.__bloomLog = Object.assign(window.__bloomLog || {}, { [lifecycle.colony.index + '.' + r.id]: { diff: +dS.toFixed(3), diffR: +(dR / L).toFixed(2), conv: +C.bloomG.toFixed(3), convR: +(cR / L).toFixed(2), conc: +cC.toFixed(2), wake: +u.uWake.value.x.toFixed(3), quiet: +C.quiet.toFixed(3), nour: +(C.n2 ?? 0).toFixed(3), ev: +(C.ev ?? 0).toFixed(3) } })
            } else {
            // Giving: gathering in to its foot as its own parcel sets out, handed on as the parcel's body leaves the root.
            let gS = 0
            let gIn = 0
            let gAge = 0
            if (lifecycle.support && r.stage !== 'ended') {
              const Sp = lifecycle.support
              for (const q of Sp.parcels) {
                if (q.state !== 'moving' || q.from?.resident !== r.id || q.from?.colony !== lifecycle.colony.index) continue
                let gone = q.s
                for (let i = 0; i < q.seg; i++) gone += q.segs[i].part.len
                const age = gone / Math.max(1e-3, Sp.S.speed)
                const rel = Math.sqrt(q.amount / CI.ref)
                const gather = smoothstep(0, BL.give.gather, age)
                const out = smoothstep(0.12, 1, gone / (BL.give.emerge[0] + BL.give.emerge[1] * rel))
                const k = Math.min(1, rel) * (0.3 + 0.7 * gather) * (1 - out)
                if (k > gS) {
                  gS = k
                  gIn = gather
                  gAge = age
                }
              }
            }
            C.bloomG += (gS - C.bloomG) * (1 - Math.exp(-Math.min(delta, 0.1) / 0.3))
            // Uptake: what it has itself taken up of B's matter in this episode, rising, spreading, settling to pearl.
            const tT = now - C.epStart
            const tk = tT >= 0 && tT < 25 ? amt * smoothstep(0, BL.take.rise, tT) * (takingB ? 1 : Math.exp(-(since - 0.6) / BL.take.fade)) : 0
            const spread = smoothstep(0, BL.take.spread, tT)
            if (C.bloomG >= tk) u.uBloom.value.set(C.bloomG, L * BL.give.at, L * (BL.give.wide - (BL.give.wide - BL.give.tight) * gIn), 1)
            else u.uBloom.value.set(tk, L * (0.04 + BL.take.climb * spread), L * (BL.take.from + (BL.take.to - BL.take.from) * spread), 1 - smoothstep(BL.take.pearl[0], BL.take.pearl[1], tT))
            // Dormant, held quieter (less as it recovers); waking returns it up the sheet, then it eases away.
            const tw = r.wokeAt != null ? now - r.wokeAt : 1e9
            const quietTo = r.stage === 'dormant' ? BL.quiet * (1 - 0.5 * recovered(C.fill0, R.body / r.need)) : 0
            if (C.quiet == null) C.quiet = quietTo
            else if (!(tw >= 0 && tw < BL.wake.sweep)) C.quiet += (quietTo - C.quiet) * (1 - Math.exp(-Math.min(delta, 0.1) / 1.5))
            u.uBloomS.value.set(C.bloomG >= tk ? -BL.give.drift * gAge : BL.take.drift * tT, 0, L, C.quiet)
            if (tw >= 0 && tw < BL.wake.end) {
              const ws = smoothstep(0, BL.wake.rise, tw) * (1 - smoothstep(BL.wake.hold, BL.wake.end, tw))
              const W = BL.wake.width * L
              u.uWake.value.set(ws, -W + (1.3 * L + W) * smoothstep(0, BL.wake.sweep, tw), W, 0)
            } else u.uWake.value.set(0, 0, 1, 0)
            if (typeof window !== 'undefined' && window.__circLog) window.__bloomLog = Object.assign(window.__bloomLog || {}, { [lifecycle.colony.index + '.' + r.id]: { give: +C.bloomG.toFixed(3), take: +tk.toFixed(3), wake: +u.uWake.value.x.toFixed(3), quiet: +C.quiet.toFixed(3) } })
            }
          } else {
            u.uGrow.value.set(gs.strength * strength, reach, lerpN(gs.glow, CI.glow, C.share), lerpN(gs.density, CI.density, C.share))
            u.uCirc.value.set(C.share, settle, CI.pearl, (r.id * 1.7) % 6.283)
          }
          // (For checking against the simulation's record, as `__senseLog`.)
          if (typeof window !== 'undefined' && window.__circLog) window.__circLog[lifecycle.colony.index + '.' + r.id] = { t: +now.toFixed(2), stage: r.stage, fill: +(R.body / r.need).toFixed(3), fill0: +C.fill0.toFixed(3), rest: +rest.current.d.toFixed(3), fold: C.kf == null ? null : +C.kf.toFixed(3), sim: +(r.recline / DORMANCY.lie).toFixed(3), grow: +(gs.strength * strength).toFixed(3), share: +C.share.toFixed(2), taken: +C.epAmt.toFixed(4), donor: +C.donor.toFixed(3), settle: +settle.toFixed(2) }
        } else if (g && nacre) u.uGrow.value.set(NACRE_HELD.strength * n, g.reach[0] + g.reach[1] * n, NACRE_HELD.glow, NACRE_HELD.density)
        else if (g) u.uGrow.value.set(g.strength * n, g.reach[0] + g.reach[1] * n, g.glow, g.density)
        else u.uGrow.value.set(0, 1, 0, 0)
        // (Its foot taking matter in, and the matter in its body, in nacre; A's accents stay warm.)
        if (nacre && (r.stage === 'forming' || r.stage === 'holding' || r.stage === 'dormant')) u.uWarmTint.value.set(NACRE_HELD.tint)
        const [x, y, z] = r.desc.p
        let strength = 0
        if (r.stage === 'ended') {
          // An old contour giving part of itself to a resident forming on it.
          strength = W.give * recency(now - (r.gaveAt ?? -1e9), WARM.fade.give)
          u.uWarmAt.value.set(x, y, z, 0.3 + 0.6 * r.desc.height)
        } else if (r.stage === 'releasing' && r.lastRelease) {
          // Where its last film came away.
          strength = W.left * recency(now - r.lastRelease.t, WARM.fade.left)
          u.uWarmAt.value.set(...r.lastRelease.at, 0.35)
        } else {
          // Its foot, while it takes matter in from the ground. (B02: B's matter is drawn in its membrane instead, so
          // the warm foot only as far as what it takes is A's.)
          strength = W.take * recency(now - (r.tookAt ?? -1e9), WARM.fade.take) * (circulation ? 1 - C.share : 1)
          u.uWarmAt.value.set(x, y, z, 0.45)
        }
        u.uWarmIn.value = strength
        u.uWarmGlow.value = matterLook === 'nacre' && r.stage !== 'releasing' && r.stage !== 'ended' ? W.glow * 0.2 : W.glow
      }
    }
    // M3E: the one met gives the encounter its surface as drawn (a few
    // times a second, and at once when first met) and its air; it shows the
    // dent. Every other resident shows none.
    if (encounter) {
      const mine = encounter.resident === r && geo.film
      if (mine) {
        const P = posed.current
        if (!P.array) P.array = new Float32Array(geo.film.attributes.position.count * 3)
        if (!encounter.ready || ++P.tick % 4 === 0) {
          const top = poseFilm(geo.film, R.unfold * growth.current, bent, R, tilt ?? [0, 0, 0], P.array, seen?.cup ?? 0, sheetH, liv)
          encounter.surface(r, P.array, r.desc.p[1], top)
        }
        encounter.wind = [leanX, 0, leanZ, r.desc.height]
      }
      const D = mine ? encounter.displacement : null
      for (const material of materials) {
        const u = material.uniforms
        if (!u.uDent) continue
        if (D) {
          u.uDent.value.set(D[0], D[1], D[2])
          u.uDentAt.value.set(encounter.at[0], encounter.at[1], encounter.at[2], encounter.radius)
          u.uDentFoot.value.set(encounter.foot, encounter.footSpan, encounter.height, encounter.E.bend)
        } else u.uDent.value.set(0, 0, 0)
      }
    }
    if (solid.current) solid.current.visible = visible && !ended
  })

  return (
    <group>
      {geo.solid && <mesh ref={solid} geometry={geo.solid} material={materials[0]} frustumCulled={false} />}
      {geo.film && <mesh geometry={geo.film} material={materials[1]} visible={visible} frustumCulled={false} />}
    </group>
  )
}

/**
 * The residue: a film lying on the ground over the patch, reading the live
 * residual. Rebuilt only when the residual changes.
 */
function Deposit({ lifecycle, world, waterLine, accumulation, visible, cull = false, light = null, legible = false, age = false, cycle = false, handoff = false, groundFirst = false }) {
  const LOOK = cycle ? { ...DEPOSIT_LOOK, ...DEPOSIT_LEGIBLE, ...CYCLE.deposit } : legible ? { ...DEPOSIT_LOOK, ...DEPOSIT_LEGIBLE } : DEPOSIT_LOOK
  // D1 (`light`): the residue lit as the ground it lies on is (its own entry, else the colony skin's).
  const material = useMemo(() => warmUniforms(createFormMaterial({ kind: 'tissue', tint: DEPOSIT_LOOK.tint, light: light && { tissue: light.deposit ?? light.tissue }, age })), [light, age])
  // M3: the age field, and when it was last read.
  const ageField = useMemo(() => (age ? { cells: new Float32Array(lifecycle.residual.length), shown: new Float32Array(lifecycle.residual.length), at: -1e9 } : null), [age, lifecycle])
  const shown = useMemo(() => new Float32Array(lifecycle.residual.length), [lifecycle])
  // A01 (`handoff`, with `filmTrack: 'floc'`): the residual as drawn while films are still passing into the ground.
  // A settled film's matter is in the residual from the step it settled (the simulation's own record, unchanged); it
  // is drawn here only as its snow is drawn passing into the ground (lib/flocLanding.js), so it is drawn once.
  const arriving = useMemo(() => (handoff ? new Float32Array(lifecycle.residual.length) : null), [handoff, lifecycle])
  // The warm accent's grids: how recently matter arrived in each cell, and
  // was taken up from it (1 now, 0 faded), as drawn (blurred like the residue).
  const warmth = useMemo(() => {
    const n = lifecycle.residual.length
    return { arrived: new Float32Array(n), drawn: new Float32Array(n), arrivedShown: new Float32Array(n), drawnShown: new Float32Array(n), soft: new Float32Array(n), t: -1, variant: 0, any: false }
  }, [lifecycle])
  const { geometry, uvs } = useMemo(() => {
    const c = lifecycle.colony
    const half = c.radius + LIFECYCLE.margin + 0.6
    const n = DEPOSIT_GRID
    const position = []
    const uvs = []
    const index = []
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = c.x + (i / (n - 1) - 0.5) * 2 * half
        const z = c.z + (j / (n - 1) - 0.5) * 2 * half
        const [u, v] = world.toUV(x, z)
        position.push(x, Math.max(world.groundY(u, v), world.waterY - 0.6) + DEPOSIT_LIFT, z)
        uvs.push([u, v])
      }
    }
    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i
        index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
      }
    }
    const count = n * n
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(count).fill([0, 1, 0]).flat(), 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(position.filter((_, k) => k % 3 !== 1), 2))
    geometry.setAttribute('aAnchor', new THREE.Float32BufferAttribute(position, 3))
    geometry.setAttribute('aBirth', new THREE.Float32BufferAttribute(new Array(count).fill([0, 0.001]).flat(), 2))
    const look = new THREE.Float32BufferAttribute(new Float32Array(count * 4), 4)
    const edge = new THREE.Float32BufferAttribute(new Float32Array(count).fill(1), 1)
    look.setUsage(THREE.DynamicDrawUsage)
    edge.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aLook', look)
    geometry.setAttribute('aEdge', edge)
    geometry.setAttribute('aSway', new THREE.Float32BufferAttribute(new Float32Array(count), 1))
    // Read only when the warm accent is compiled in.
    const warm = new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2)
    warm.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aWarm', warm)
    // Read only with M3's age (AGE).
    const ageAttr = new THREE.Float32BufferAttribute(new Float32Array(count).fill(1), 1)
    ageAttr.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aAge', ageAttr)
    geometry.setIndex(index)
    geometry.computeBoundingSphere()
    return { geometry, uvs }
  }, [lifecycle, world])
  // Culled (the Habitat's D, where each grid spans the whole wider world):
  // the display's work only over the cells this deposit reads, with room
  // for its blurs, so its result there is the same. `scratch` for blurWindow.
  const win = useMemo(() => {
    if (!cull) return null
    const res = lifecycle.res
    let u0 = 1
    let u1 = 0
    let v0 = 1
    let v1 = 0
    for (const [u, v] of uvs) {
      u0 = Math.min(u0, u)
      u1 = Math.max(u1, u)
      v0 = Math.min(v0, v)
      v1 = Math.max(v1, v)
    }
    const M = 8
    const at = (t, edge) => Math.max(0, Math.min(res - 1, Math.floor(t * res) + edge))
    return [at(u0, -M), at(u1, M), at(v0, -M), at(v1, M)]
  }, [cull, uvs, lifecycle])
  const scratch = useMemo(() => (cull ? new Float32Array(lifecycle.residual.length) : null), [cull, lifecycle])
  const blurShown = (src, out, radius) => (win ? blurWindow(src, out, lifecycle.res, radius, win, scratch) : blur(src, out, lifecycle.res, radius))
  useEffect(
    () => () => {
      material.dispose()
      geometry.dispose()
    },
    [material, geometry],
  )
  const seen = useRef(-1)
  // Culled only: whether anything has settled here yet.
  const [empty, setEmpty] = useState(true)

  useFrame((state) => {
    // A01: the films still passing into the ground, and how much of each is still to come.
    let landing = null
    let still = ''
    if (arriving) {
      const k = lifecycle.between
      for (const f of lifecycle.films) {
        if (f.state !== 'settled' || !f.laid) continue
        const left = 1 - passedShare(sinceSettled(f, k))
        if (left < 0.004) continue
        ;(landing ??= []).push([f, left])
        still += `${f.id}:${Math.round(left * 64)},`
      }
    }
    // (Read again when the residue changes, or the way it is drawn.)
    const key = `${lifecycle.version}:${LOOK.full}:${LOOK.blur}:${still}`
    if (key !== seen.current) {
      seen.current = key
      let residual = lifecycle.residual
      if (landing) {
        residual = arriving
        residual.set(lifecycle.residual)
        for (const [f, left] of landing) {
          const { cells, amounts } = f.laid
          for (let i = 0; i < cells.length; i++) residual[cells[i]] = Math.max(0, residual[cells[i]] - left * amounts[i])
        }
      }
      blurShown(residual, shown, LOOK.blur)
      const look = geometry.attributes.aLook
      const F = LOOK.full
      for (let k = 0; k < uvs.length; k++) {
        const r = sample(shown, lifecycle.res, uvs[k][0], uvs[k][1])
        // The tissue material reads (thickness, vein light, presence, crust).
        const fold = smoothstep(F * 0.04, F * 0.15, r) * (1 - smoothstep(F * 0.15, F * 0.45, r))
        look.setXYZW(k, smoothstep(0, F, r), 0.35 * fold, smoothstep(F * 0.04, F * 0.5, r), 0.9 * smoothstep(F * 0.3, F * 1.5, r))
      }
      look.needsUpdate = true
      // Culled (a world of many lifecycles: the Habitat's D): nothing is drawn
      // until something has settled here.
      if (cull) {
        let any = false
        for (let k = 0; k < uvs.length && !any; k++) any = look.getX(k) > 0.002
        if (any === empty) setEmpty(!any)
      }
    }
    const u = material.uniforms
    u.uGrowth.value = 1
    u.uTime.value = state.clock.elapsedTime
    u.uWaterY.value = waterLine.current
    setAccumulation(u, accumulation)

    // M3: how long the matter in each cell has lain, re-read now and then.
    if (ageField && (!cull || !empty) && lifecycle.t - ageField.at >= AGE.every) {
      ageField.at = lifecycle.t
      const res = lifecycle.res
      const [i0, i1, j0, j1] = win ?? [0, res - 1, 0, res - 1]
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = j * res + i
        ageField.cells[c] = Math.min(1, Math.max(0, (lifecycle.t - lifecycle.arrived[c]) / AGE.full))
      }
      blurShown(ageField.cells, ageField.shown, 1)
      const attr = geometry.attributes.aAge
      for (let k = 0; k < uvs.length; k++) attr.setX(k, sample(ageField.shown, res, uvs[k][0], uvs[k][1]))
      attr.needsUpdate = true
    }

    const W = warmOf(lifecycle, cycle)
    const on = !!W && !!(W.edge || W.fresh || W.drawn || W.absorb)
    setWarm(material, on)
    if (on && (warmth.t !== lifecycle.t || warmth.variant !== W.name)) {
      warmth.t = lifecycle.t
      warmth.variant = W.name
      const now = lifecycle.t
      let any = false
      const res = lifecycle.res
      const [i0, i1, j0, j1] = win ?? [0, res - 1, 0, res - 1]
      // (A01, `handoff`) Where a film's matter is arriving, its warmth comes as its matter passes into the ground,
      // then fades as a fresh deposit's does; a later film landing there does not take it away. Matter arriving
      // otherwise (support) is as before.
      const fade = W.arrive ?? WARM.fade.arrive
      const films = arriving ? (warmth.films ??= { warm: new Float32Array(arriving.length), at: new Float32Array(arriving.length) }) : null
      if (films) {
        films.warm.fill(0)
        films.at.fill(-1e9)
        for (const f of lifecycle.films) {
          const since = f.age - f.settledAt
          if (f.state !== 'settled' || !f.laid || since >= fade) continue
          const w = passedShare(sinceSettled(f, lifecycle.between)) * recency(since, fade)
          const { cells, amounts } = f.laid
          for (let i = 0; i < cells.length; i++) {
            if (amounts[i] <= 1e-6) continue
            films.warm[cells[i]] = Math.max(films.warm[cells[i]], w)
            films.at[cells[i]] = Math.max(films.at[cells[i]], now - since)
          }
        }
      }
      for (let c0 = j0 * res + i0, j = j0; j <= j1; j++, c0 += res) for (let c = c0; c <= c0 + i1 - i0; c++) {
        let a = recency(now - lifecycle.arrived[c], fade)
        if (films && films.at[c] > -1e8) a = lifecycle.arrived[c] <= films.at[c] + 1e-6 ? films.warm[c] : Math.max(a, films.warm[c])
        // A: how much was drawn from here lately; otherwise how recently.
        const d = W.absorb
          ? Math.min(1, recentAt(lifecycle.uptake[c], lifecycle.uptakeAt[c], now) / UPTAKE_FULL)
          : recency(now - lifecycle.drawn[c], WARM.fade.drawn)
        warmth.arrived[c] = a
        warmth.drawn[c] = d > 0.002 ? d : 0
        if (a > 0 || warmth.drawn[c] > 0) any = true
      }
      // Nothing recent, now or last time: the attribute already reads 0.
      if (any || warmth.any) {
        blurShown(warmth.arrived, warmth.arrivedShown, LOOK.blur)
        // A keeps close to the cells it is drawn from: two light passes, so
        // the cells' grid does not show.
        if (W.absorb) {
          blurShown(warmth.drawn, warmth.soft, 1)
          blurShown(warmth.soft, warmth.drawnShown, 1)
        } else blurShown(warmth.drawn, warmth.drawnShown, LOOK.blur)
        const attr = geometry.attributes.aWarm
        for (let k = 0; k < uvs.length; k++) {
          attr.setXY(k, sample(warmth.arrivedShown, lifecycle.res, uvs[k][0], uvs[k][1]), sample(warmth.drawnShown, lifecycle.res, uvs[k][0], uvs[k][1]))
        }
        attr.needsUpdate = true
      }
      warmth.any = any
    }
    if (on) {
      u.uWarmSheen.value = W.sheen ?? 0
      u.uWarm.value.set(W.edge, W.fresh, W.drawn, W.glow)
      u.uAbsorb.value.set(...(W.absorb ?? [0, 0, 0, 0]))
      u.uWarmTint.value.set(W.tint ?? WARM.tint)
    }
  })

  // Culled (a world of many lifecycles: the Habitat's D): off screen, or
  // before anything has settled, it is not drawn.
  // (A01 review, `groundFirst`: drawn before what stands on it; see ScatterLayers.)
  const order = groundFirst ? -2 : 0
  if (cull) return <mesh geometry={geometry} material={material} visible={visible && !empty} renderOrder={order} />
  return <mesh geometry={geometry} material={material} visible={visible} frustumCulled={false} renderOrder={order} />
}

/**
 * `carriers` (the Habitat): the films show the matter they carry as grains
 * (AirFragments' CARRIER), so they read apart from the air's own particles.
 */
export default function LifecycleLayer({ lifecycle, world, meshes, growth, waterLine, openness, accumulation, visible, frame = true, carriers = false, cull = false, legible = false, light = null, age = false, closeRange = false, encounter = null, kinFilms = false, notice = null, living = false, passage = false, cueLegible = false, cycle = false, acknowledging = null, filmTrack = false, states = false, bow = false, receive = false, groundFirst = false, deposit = true, flocCap = false, sense = false, crestBead = true, matterLook = null, circulation = false, weatherLook = null, farewell = null }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  // (M3S: its passage traced instead.)
  const wake = useMemo(() => (carriers && !passage ? { points: createWake(), next: new Map(), slot: new Map(), cursor: 0 } : null), [carriers, passage])
  useEffect(
    () => () => {
      wake?.points.geometry.dispose()
      wake?.points.material.dispose()
    },
    [wake],
  )
  const trace = useMemo(() => (passage ? createTrace() : null), [passage])
  useEffect(
    () => () => {
      trace?.mesh.geometry.dispose()
      trace?.mesh.material.dispose()
    },
    [trace],
  )
  const size = useThree((s) => s.size)
  const films = useMemo(() => {
    const mesh = createFilmMesh(FILMS, { carrier: carriers, over: legible, kin: kinFilms, passage, track: !!filmTrack, tissue: filmTrack === 'tissue' })
    mesh.name = 'lifecycle-films'
    warmUniforms(mesh.material)
    const warm = new THREE.InstancedBufferAttribute(new Float32Array(FILMS), 1)
    warm.setUsage(THREE.DynamicDrawUsage)
    mesh.geometry.setAttribute('aWarm', warm)
    return mesh
  }, [carriers, legible, kinFilms, passage, filmTrack])
  useEffect(
    () => () => {
      films.geometry.dispose()
      films.material.dispose()
    },
    [films],
  )
  // New residents are new components: the count is the only thing React sees.
  const [count, setCount] = useState(lifecycle.residents.length)

  // The patch's view, once, when the experiment begins.
  const framed = useRef(false)
  useEffect(() => {
    if (!frame || framed.current || !controls) return
    framed.current = true
    if (lifecycle.conduit) {
      // Every colony the tissue joins, from the south, well above, as far
      // back as they are spread (never nearer than `least`).
      const cs = lifecycle.conduit.colonies
      const xs = cs.map((c) => c.x)
      const zs = cs.map((c) => c.z)
      const tx = (Math.min(...xs) + Math.max(...xs)) / 2
      const tz = (Math.min(...zs) + Math.max(...zs)) / 2
      const spread = Math.max(VIEW_CONDUIT.least, Math.max(...xs) - Math.min(...xs), (Math.max(...zs) - Math.min(...zs)) * 1.6)
      const y = world.groundY(...world.toUV(tx, tz))
      const [fx, fy, fz] = VIEW_CONDUIT.from
      controls.target.set(tx, y, tz)
      camera.position.set(tx + fx * spread, y + fy * spread, tz + fz * spread)
      controls.update()
      return
    }
    const c = lifecycle.colony
    const y = world.groundY(...world.toUV(c.x, c.z))
    controls.target.set(c.x + VIEW.target[0], y + VIEW.target[1], c.z + VIEW.target[2])
    camera.position.set(c.x + VIEW.target[0] + VIEW.from[0], y + VIEW.from[1], c.z + VIEW.target[2] + VIEW.from[2])
    controls.update()
  }, [frame, controls, camera, lifecycle, world])

  useFrame((state, delta) => {
    lifecycle.advance(Math.min(delta, 0.1))
    if (lifecycle.residents.length !== count) setCount(lifecycle.residents.length)
    const t = state.clock.elapsedTime

    // The films: in flight, then fading where they settled.
    films.material.uniforms.uTime.value = t
    const seeds = films.geometry.attributes.aSeed
    const fades = films.geometry.attributes.aFade
    const softs = films.geometry.attributes.aSoft
    const ages = films.geometry.attributes.aAge
    const warms = films.geometry.attributes.aWarm
    const loads = films.geometry.attributes.aLoad
    const W = warmOf(lifecycle, cycle)
    setWarm(films.material, !!W && W.film > 0)
    if (W) films.material.uniforms.uWarmGlow.value = W.filmGlow ?? W.glow
    const shown = lifecycle.films.filter((f) => f.state === 'flight' || (f.state === 'settled' && f.age - f.settledAt < FADE_OUT)).slice(-FILMS)
    // M3S: the simulation's time since the last frame (0 while it is paused).
    const passes = films.geometry.attributes.aPass
    const simDt = trace ? (trace.t == null ? 0 : Math.max(0, lifecycle.t - trace.t)) : 0
    if (trace) trace.t = lifecycle.t
    for (let i = 0; i < FILMS; i++) {
      const f = shown[i]
      if (!f) {
        films.setMatrixAt(i, tmp.m.makeScale(0, 0, 0))
        fades.setX(i, 0)
        warms.setX(i, 0)
        loads?.setX(i, 0)
        passes?.setXY(i, 0, 0)
        continue
      }
      if (passes) {
        // Its comb rows: as far as it has travelled since the last frame, and
        // as strongly as it is moving; settled, they fade where they stand.
        const C = PASSAGE.comb
        let c = trace.phase.get(f.id)
        if (!c) trace.phase.set(f.id, (c = { phase: f.seed * 3.7, k: 0 }))
        if (f.state === 'flight') {
          const speed = Math.hypot(f.v[0], f.v[1], f.v[2])
          c.phase += speed * simDt * C.phase
          c.k = smoothstep(0, C.rise, f.age) * smoothstep(C.speed[0], C.speed[1], speed)
          passes.setXY(i, c.phase, c.k)
        } else passes.setXY(i, c.phase, c.k * (1 - smoothstep(0, C.settle, f.age - f.settledAt)))
        // Study 32: no comb rows (their colours are the cue's).
        if (cycle) passes.setXY(i, c.phase, 0)
      }
      // Lying along the air that carries it, tilted up from flat.
      tmp.x.set(f.v[0], f.v[1] * 0.5, f.v[2])
      if (tmp.x.lengthSq() < 1e-10) tmp.x.set(1, 0, 0)
      tmp.x.normalize()
      tmp.z.copy(tmp.up).addScaledVector(tmp.x, -tmp.x.dot(tmp.up)).normalize()
      tmp.y.crossVectors(tmp.z, tmp.x)
      const settling = f.state === 'settled' ? Math.max(0, 1 - (f.age - f.settledAt) / FADE_OUT) : 1
      // Coming to rest it lies flat.
      // (M3S: carried, it turns over more, a thin film tumbling in the air, so
      // from eye height it shows its face now and then rather than its edge.)
      // (39b, `filmTrack`: a gentler turn, so it is followed as one thing rather than flickering edge-on.)
      const turn = passage
        ? PASSAGE.tumble * (filmTrack ? 0.55 : 1) * Math.sin(0.5 * t + f.seed) * (f.state === 'flight' ? 1 : 1 - smoothstep(0, 1.5, f.age - f.settledAt))
        : 0.35 * Math.sin(0.4 * t + f.seed)
      const roll = (0.9 * Math.sin(f.seed) + turn) * settling
      tmp.z.multiplyScalar(Math.cos(roll)).addScaledVector(tmp.y, Math.sin(roll))
      tmp.y.crossVectors(tmp.z, tmp.x)
      tmp.q.setFromRotationMatrix(tmp.m.makeBasis(tmp.x, tmp.y, tmp.z))
      // (M3E, `kinFilms`: as large as the matter it carries, about a quarter of
      // its resident's sheet for its quarter of the shed matter; the
      // simulation's own `size` drew each as large as the resident.)
      let length = (kinFilms ? 0.11 + 0.07 * Math.sqrt(Math.min(1, f.matter / FULL_LOAD)) : f.size) * (0.6 + 0.4 * smoothstep(0, 3, f.age))
      // M3S: settling, it spreads as it clears into the residue.
      if (passage && f.state === 'settled') length *= 1 + (PASSAGE.land.spread - 1) * smoothstep(0, PASSAGE.land.time, f.age - f.settledAt)
      // Where it is now: the simulation moves it a whole step (0.1 s) at a time; it is drawn between the step
      // before and the last, as the residents are (Study 39), so it moves continuously.
      filmAt(f, lifecycle.between, tmp.p)
      if (f.state === 'settled') tmp.p.y += DEPOSIT_LIFT
      const dist = tmp.p.distanceTo(camera.position)
      const [near0, near1] = carriers ? NEAR.carriers : NEAR.overview
      const fade = smoothstep(0, 1, f.age) * settling * smoothstep(near0, near1, dist) * (1 - smoothstep(18, 30, dist))
      seeds.setX(i, f.seed)
      fades.setX(i, fade)
      softs.setX(i, smoothstep(0.05, 0.12, length / Math.max(dist, 1e-3)))
      ages.setX(i, Math.min(1, f.age / 20))
      // Warm just after it leaves its resident, and just after it settles
      // where the record keeps it (with feedback off, nothing is kept).
      // (Study 32: warm for its whole flight, as it is matter carried; eased in as it parts.)
      const released = f.state === 'flight' ? (W?.flight ? smoothstep(0, 0.6, f.age) : recency(f.age, WARM.fade.release)) : 0
      const landed = f.state === 'settled' && lifecycle.feedback ? recency(f.age - f.settledAt, WARM.fade.land) : 0
      warms.setX(i, W ? W.film * Math.max(released, landed) : 0)
      loads?.setX(i, Math.min(1, f.matter / FULL_LOAD))
      films.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s.setScalar(length)))
    }
    films.instanceMatrix.needsUpdate = true
    seeds.needsUpdate = true
    fades.needsUpdate = true
    softs.needsUpdate = true
    ages.needsUpdate = true
    warms.needsUpdate = true
    if (loads) loads.needsUpdate = true
    if (passes) passes.needsUpdate = true

    // M3S: each film's path, from where it came away to where it settled.
    if (trace) {
      const T = PASSAGE.trace
      const now = lifecycle.t
      const traced = lifecycle.films.filter((f) => f.state === 'flight' || (f.state === 'settled' && f.age - f.settledAt < T.life))
      const byId = new Map(traced.map((f) => [f.id, f]))
      for (const slot of trace.slots) if (slot.id >= 0 && !byId.has(slot.id)) slot.id = -1
      for (const f of traced.slice(-FILMS)) {
        let slot = trace.slots.find((x) => x.id === f.id)
        if (!slot) {
          slot = trace.slots.find((x) => x.id < 0)
          if (!slot) break
          slot.id = f.id
          slot.points = [[f.p[0], f.p[1], f.p[2], now]]
          slot.flying = f.state === 'flight'
          continue
        }
        const last = slot.points[slot.points.length - 1]
        if (f.state === 'flight' && now - last[3] >= T.every) slot.points.push([f.p[0], f.p[1], f.p[2], now])
        else if (f.state === 'settled' && slot.flying) slot.points.push([f.p[0], f.p[1] + DEPOSIT_LIFT, f.p[2], now])
        slot.flying = f.state === 'flight'
        if (slot.points.length > T.points) slot.points.shift()
      }
      for (const [id] of trace.phase) if (!byId.has(id) && !shown.some((f) => f.id === id)) trace.phase.delete(id)

      const pos = trace.mesh.geometry.attributes.position
      const alpha = trace.mesh.geometry.attributes.aAlpha
      const per = T.points + 1
      const cam = camera.position
      const pts = []
      trace.slots.forEach((slot, si) => {
        pts.length = 0
        if (slot.id >= 0) {
          pts.push(...slot.points)
          // On to the film where it is drawn now (between steps, as the film itself is).
          const f = byId.get(slot.id)
          if (f && f.state === 'flight') {
            filmAt(f, lifecycle.between, tmp.v)
            pts.push([tmp.v.x, tmp.v.y, tmp.v.z, now])
          }
        }
        for (let k = 0; k < per; k++) {
          const v = (si * per + k) * 2
          const q = pts[Math.min(k, pts.length - 1)]
          if (!q || k >= pts.length) {
            if (q) {
              pos.setXYZ(v, q[0], q[1], q[2])
              pos.setXYZ(v + 1, q[0], q[1], q[2])
            }
            alpha.setX(v, 0)
            alpha.setX(v + 1, 0)
            continue
          }
          const a = pts[Math.max(0, k - 1)]
          const b = pts[Math.min(pts.length - 1, k + 1)]
          tmp.x.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
          tmp.y.set(cam.x - q[0], cam.y - q[1], cam.z - q[2])
          const dist = tmp.y.length()
          tmp.z.crossVectors(tmp.x, tmp.y)
          if (tmp.z.lengthSq() < 1e-12) tmp.z.set(0, 1, 0)
          const age = Math.min(1, (now - q[3]) / T.life)
          // (Spreading a little as it fades, as disturbed air does.)
          tmp.z.normalize().multiplyScalar(T.width * (0.6 + 0.6 * age))
          pos.setXYZ(v, q[0] - tmp.z.x, q[1] - tmp.z.y, q[2] - tmp.z.z)
          pos.setXYZ(v + 1, q[0] + tmp.z.x, q[1] + tmp.z.y, q[2] + tmp.z.z)
          // Faint where it is oldest; clear right at the eye.
          const fade = T.alpha * (1 - age) ** 2 * smoothstep(T.near[0], T.near[1], dist) * (1 - smoothstep(18, 30, dist)) * (pts.length > 1 ? 1 : 0)
          alpha.setX(v, fade)
          alpha.setX(v + 1, fade)
        }
      })
      pos.needsUpdate = true
      alpha.needsUpdate = true
    }

    // The carriers' wakes: a mote of each one's matter left where it is, now
    // and then, while it flies (on the simulation's clock, so a paused or
    // faster lifecycle leaves them as it moves).
    if (wake) {
      const pos = wake.points.geometry.attributes.position
      const age = wake.points.geometry.attributes.aAge
      const load = wake.points.geometry.attributes.aLoad
      const dt = Math.min(delta, 0.1) * (lifecycle.paused ? 0 : lifecycle.speed)
      const n = age.count
      for (let k = 0; k < n; k++) {
        const a = age.getX(k) + dt
        age.setX(k, a)
        if (a < WAKE.life) pos.setY(k, pos.getY(k) - WAKE.sink * dt)
      }
      for (const f of lifecycle.films) {
        if (f.state !== 'flight') continue
        const due = wake.next.get(f.id) ?? f.age
        if (f.age < due) continue
        wake.next.set(f.id, f.age + WAKE.every)
        const k = wake.cursor
        wake.cursor = (wake.cursor + 1) % n
        pos.setXYZ(k, f.p[0] + (Math.sin(f.seed + f.age * 7.1) * 0.03), f.p[1] - 0.02, f.p[2] + (Math.cos(f.seed * 1.3 + f.age * 5.3) * 0.03))
        age.setX(k, 0)
        load.setX(k, Math.min(1, f.matter / FULL_LOAD))
      }
      pos.needsUpdate = true
      age.needsUpdate = true
      load.needsUpdate = true
      // Pixels per unit at unit distance, so a mote is its size in the world.
      wake.points.material.uniforms.uScale.value = (size.height * 0.5 * state.viewport.dpr) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
    }
  })

  const residents = lifecycle.residents.slice(0, count)
  return (
    <group>
      {/* (A02: the ground's matter drawn once for every colony instead, SharedResidue.) */}
      {deposit && <Deposit lifecycle={lifecycle} world={world} waterLine={waterLine} accumulation={accumulation} visible={visible} cull={cull} light={light} legible={legible} age={age} cycle={cycle} handoff={filmTrack === 'floc'} groundFirst={groundFirst} />}
      {lifecycle.conduit && <ConduitLayer lifecycle={lifecycle} world={world} visible={visible} />}
      {lifecycle.greybox && <ConduitGreybox lifecycle={lifecycle} world={world} visible={visible} />}
      {lifecycle.foldStudy && !lifecycle.greybox && (
        <ConduitFold
          lifecycle={lifecycle}
          world={world}
          meshes={meshes}
          waterLine={waterLine}
          openness={openness}
          accumulation={accumulation}
          visible={visible}
        />
      )}
      {residents.map((r) => (
        <Resident
          key={r.id}
          resident={r}
          lifecycle={lifecycle}
          world={world}
          meshes={meshes}
          growth={growth}
          waterLine={waterLine}
          openness={openness}
          accumulation={accumulation}
          visible={visible}
          legible={legible}
          age={age}
          closeRange={closeRange}
          encounter={encounter}
          notice={notice}
          living={living}
          passage={passage}
          cueLegible={cueLegible}
          cycle={cycle}
          acknowledging={acknowledging}
          states={states}
          bow={bow}
          receive={receive}
          sense={sense}
          crestBead={crestBead}
          matterLook={matterLook}
          circulation={circulation}
          weathered={weatherLook && lifecycle.colony?.index === weatherLook.colony && r.id === weatherLook.id ? weatherLook : farewell}
        />
      ))}
      {/* (Study 42, `filmTrack: 'snow'`: the films as marine snow, in place of their leaves and traced paths.) */}
      <primitive object={films} renderOrder={6} visible={filmTrack !== 'snow' && filmTrack !== 'drift' && filmTrack !== 'floc'} />
      {wake && <primitive object={wake.points} renderOrder={6} />}
      {trace && filmTrack !== 'snow' && filmTrack !== 'drift' && filmTrack !== 'floc' && <primitive object={trace.mesh} renderOrder={6} />}
      {filmTrack === 'snow' && <SnowFilms lifecycle={lifecycle} films={FILMS} />}
      {/* (Study 42b, `filmTrack: 'drift'`: marine snow as a dispersing scatter, DriftSnow.) */}
      {filmTrack === 'drift' && <DriftSnow lifecycle={lifecycle} films={FILMS} />}
      {/* (A01, `filmTrack: 'floc'`: marine snow as aggregates coming apart, landing without a jump, FlocSnow.) */}
      {filmTrack === 'floc' && <FlocSnow lifecycle={lifecycle} films={FILMS} ledgerCap={flocCap} />}
    </group>
  )
}
