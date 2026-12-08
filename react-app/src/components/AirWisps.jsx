import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js'
import { AIR_GLSL } from '../lib/air'
import { SOURCE_GRAINS, WISP_CUE, WISPS, WISPS_GLSL } from '../lib/wisps'
import { colonyAirUniforms, setColonyAir } from '../lib/airColony'
import { mulberry32 } from '../lib/noise'
import { WORLD_ZONE } from '../lib/worldZone'

/*
 * Wisps — rework, phase 2.5: residue carried by moving air (lib/wisps.js).
 *
 * Simulated on the GPU, like the dust. Each grain belongs to a release point
 * and is released again whenever its own period comes round, so each point
 * lets out a steady trickle; the drawing then decides how much of it is seen.
 *
 * Drawn as soft quads, each stretched a little along its own motion on
 * screen (never more than the motion shows: a grain moving toward the camera
 * is round). Two kinds:
 *   grains  fine, faint; together they make traces, frayed with age
 *   mist    broad, very faint, growing as it ages; together soft patches
 *
 * What is seen of a grain: nothing near its release (no source is ever
 * visible): it fades in only once it has travelled and spread, and out at
 * the end; the puff it
 * was released in; the visibility field travelling with the air; its
 * point's intensity. Its colour is the local stain of the air (most of it
 * near silver), shifting slightly with the angle it is seen at.
 *
 * Drawn into its own buffer at half resolution and laid over the scene
 * through a soft ceiling (see RESOLUTION), with screen blending, so no amount
 * of stacking can glow and it never clips a bright surface. That buffer has no depth: residue fades as a whole where land
 * stands between it and the camera (hiddenBy), which also keeps it from
 * being cut along the ground in hard lines.
 */

const X = WISPS.sizeX
const Y = WISPS.sizeY
const COUNT = X * Y

/** Fog for the residue: a little lighter than the scene's (0.026). */
const FOG = 0.02

/** The density map: cells over ±DENSITY_EXTENT, and the density of a loose trace. */
const DENSITY_RES = 64
const DENSITY_EXTENT = 17
/** (E01, medium: its points are over the whole world, so the map is over all of it, ±25.) */
const DENSITY_EXTENT_MEDIUM = 25
const DENSITY_REF = 8

/**
 * The residue is drawn into its own buffer at RESOLUTION of the screen and
 * laid over the scene through a soft ceiling: faint residue passes almost
 * unchanged, but however much stacks up on screen (along a line of sight,
 * in an eddy, where traces cross), no pixel exceeds CEILING.
 */
const RESOLUTION = 0.5
const CEILING = '0.36'

const COMPOSITE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const COMPOSITE_FRAGMENT = /* glsl */ `
  uniform sampler2D uLight;
  varying vec2 vUv;
  void main() {
    vec3 L = texture2D(uLight, vUv).rgb;
    float lum = dot(L, vec3(0.3, 0.5, 0.2));
    float kept = lum > 1e-5 ? ${CEILING} * (1.0 - exp(-lum / ${CEILING})) / lum : 1.0;
    gl_FragColor = vec4(L * kept, 1.0);
  }
`

/**
 * The Habitat's M2 (`cue`): the buffer's alpha holds how much of each pixel's
 * residue is the cue's. That part is laid over the scene as tinted air, at a
 * set brightness a step above D's ground (at the ground's own brightness its
 * lilac and ice did not show at all), capped so it never reaches white; the
 * rest is screened as before. `CUE_OVER`: its most opacity, how
 * fast it reaches it, and its brightness.
 *
 * (Study 39b, `front`: the cue's front (`cueFront`) grows with its traces, about as they are, and fills only where
 * very many overlap, so it reads as streaks. M2's own reaches its most almost at once, which makes a tinted patch
 * of a few grains: it is kept as it was, and only what jittered in it was fixed (its puffs, release points and
 * grains now move between the commons' steps, and its grains no longer step with the ground).)
 */
const CUE_OVER = { most: 0.6, rate: 0.05, value: '0.86', front: { most: 0.34, rate: 0.24 }, color: { most: 0.5, rate: 0.16 }, flow: { most: 0.55, rate: 0.1 } }

/**
 * Study 39b (`cueFront`, M5R2S): the cue drawn as a front in the air's own traces (lib/wisps.js `cueFrontAt`),
 * not as a colour. `ref`: the puff strength at which its front shows about two-thirds (above the cue's own
 * 0.0015, so it is clear in its first tens of seconds and gone as it spreads thin); `heading`: the steps over
 * which a puff's heading is taken.
 */
const CUE_FRONT = { ref: 0.004, heading: 10, rise: 2 }

/**
 * Study 42 (`cueFront: 'flow'`, M5M): the cue drawn as a coloured flow of the air, from where something that
 * matters happened, all along the way the air takes it: a need breathed out (rose lilac) or a resident's films
 * coming away (lilac to ice), rising from about where it left to a little over a metre as it goes, as smoke from a
 * source does. How much shows is what the event is (`show`: a need by how deep it is, `release` for a release),
 * fading over `hold` s (need, release) after the last breath or film, not how much matter a film carried. The
 * front (39b) stays, at half its threshold (`ref`); the overlay is a little brighter (CUE_OVER.flow); and the
 * cue's own traces are not let go where they run along the line of sight. `recent`: how far back events are read
 * (s); a slot keeps its place `cool` s after its event has faded, so the air it let out is gone before it is
 * given to another.
 */
const CUE_FLOW = { ref: 0.002, show: { release: 0.7 }, hold: [20, 40], recent: { release: 30, need: 90 }, cool: 32 }

/**
 * Study 42d (`cueFront: 'reveal'`, M5M4): the cue shown only in the air's own residue, as the simulation has it. It
 * has no release point of its own and nothing is drawn for it. Residue passing where the simulated cue is (cueAt, at
 * its simulated strength) is fuller there (`fuller`), takes the cue's colours (a release's lilac to ice, a need's
 * rose) and may come nearer, as in M2. Its puffs are read anywhere in sight (M3's reach), never by where the
 * visitor looks.
 */
const CUE_REVEAL = { fuller: '0.8' }

/**
 * Study 42d (AirWisps `over`): the residue laid over the scene as pale air instead of screened. Screened, as in
 * Explore over its dark ground, it hardly shows over the Habitat's pale one; laid over at a set brightness
 * (`value`, its brightest channel) a step above that ground, the same light reads there as it does in Explore.
 * `most`, `rate`: its most opacity, and how fast the residue's light reaches it. Its own colour is kept at `own`
 * over a pearl lilac (its stains are Explore's, some of them warm, and in the Habitat warmth is the exchange's
 * accent); the cue's part keeps most of its colours (`cue`). `sky`: how much of the air's residue shows above the
 * horizon with only sky behind it (Explore's 0.25). Laid over the pale sky, the residue Explore dims there still
 * showed as scattered pale points, stars, where a colony's air rose over its forms. Low air far off against the
 * horizon (its haze) and air the cue is in keep Explore's.
 */
const OVER = { most: '0.6', rate: '0.16', value: '0.95', pearl: '0.9, 0.89, 0.97', own: '0.25', cue: '0.75', sky: '0.06' }

/**
 * E01 (`medium`, docs/Working_Checklist E01): the air as a medium the visitor is in, not residue seen from outside
 * (lib/wisps.js mediumPlace: release points about the visitor, held in the world, at heights from the ground to about
 * 4 m). `split`: the distances over which the near layer gives way to the far (m); the far is laid under the forms,
 * the near over them, so the air passes behind a colony's membranes and in front of them as it is. `mist`: the share
 * of the residue that is broad mist, the medium's body. `own`: how much of its own colour it keeps over pearl.
 */
const MEDIUM = { split: [3.5, 6.5], mist: 0.15, own: '0.8' }

/**
 * E01 iteration 2 (`medium: 'fine'`, docs/Working_Checklist E01): the same medium, finely organised. `split`: the near
 * layer only within about two to three metres (nearer air was laid over membranes it was behind); `mist`: a little
 * mist only; `chroma`: how much its own colour is drawn out in the composite (1.5 made broad washes).
 */
const FINE = { split: [1.8, 3.2], mist: 0.06, chroma: '1.15' }
// (107L, docs/107L) Flourishing's air morphology, opt-in for review (window.__flourishReview.airShape = 1 restrained,
// 2 expressive; unset or 0: as drawn). Each level at the record's real Flourishing (0.55) and above; scaled down below
// it, nothing at zero, so the ordinary world is unchanged. [length − 1, diffusion, thinning, shared colour], lift (m).
const AIR_SHAPE = { value: new THREE.Vector4() }
const AIR_LIFT = { value: 0 }
const AIR_SHAPE_LEVELS = [null, { s: [1, 0.5, 0.25, 0.6], lift: 0 }, { s: [3, 1, 0.45, 1], lift: 1.2 }]

/**
 * E01 iteration 3 (`cueGrains`): the cue's own air. Each of the real puffs passed to the wisps (the strongest in sight)
 * carries its own grains, drawn in the medium's language (fine strands with gaps, streaked along the way the puff is
 * going) and laid over the scene with the rest; where they are and how much of them shows is the puff's own field (a
 * gaussian of its radius at its strength, as lib/morph.js has it), so they are wherever the cue is, whether or not the
 * medium's own strands pass there, and nowhere it is not. `perPuff`: grains each; `alpha`: their light; `stretch`:
 * how long each streak is; `most`: the composite's most opacity where the air is a cue's (0.6 elsewhere).
 */
const CUE_GRAIN = { perPuff: 192, alpha: '1.4', stretch: '11.0', most: '0.78' }

const overOf = (front) => {
  // (Study 40b, `'color'`: a little more of it shows, so its colours carry.)
  const o = front === 'flow' ? CUE_OVER.flow : front === 'color' ? CUE_OVER.color : front && front !== 'reveal' ? CUE_OVER.front : CUE_OVER
  return new THREE.Vector2(o.most, o.rate)
}

/** How much of a puff's front is drawn: rising over its first seconds, and gone as it falls to `cut`. */
function frontShare(age, s, cut) {
  const rise = Math.min(1, age / CUE_FRONT.rise)
  const k = cut > 0 ? Math.min(1, Math.max(0, (s - cut) / cut)) : 1
  return rise * rise * (3 - 2 * rise) * k * k * (3 - 2 * k)
}

const COMPOSITE_CUE_FRAGMENT = /* glsl */ `
  uniform sampler2D uLight;
  uniform float uPart; // 0: the rest, screened; 1: the cue's part, laid over
  uniform vec2 uOver; // its most opacity, and how fast it reaches it
  varying vec2 vUv;
  void main() {
    vec4 B = texture2D(uLight, vUv);
    vec3 L = B.rgb;
    float lum = dot(L, vec3(0.3, 0.5, 0.2));
    float share = clamp(B.a * 0.8 / max(lum, 1e-5), 0.0, 1.0);
    if (uPart < 0.5) {
      vec3 R = L * (1.0 - share);
      float l = lum * (1.0 - share);
      float kept = l > 1e-5 ? ${CEILING} * (1.0 - exp(-l / ${CEILING})) / l : 1.0;
      gl_FragColor = vec4(R * kept, 1.0);
    } else {
      float a = uOver.x * (1.0 - exp(-B.a / uOver.y));
      vec3 hue = L / max(lum, 1e-5) * ${CUE_OVER.value};
      gl_FragColor = vec4(hue * a, a);
    }
  }
`

/** (Study 42d, `over`) All of it laid over the scene as pale air, the cue's part in its own colours (OVER). */
const COMPOSITE_OVER_FRAGMENT = /* glsl */ `
  uniform sampler2D uLight;
  varying vec2 vUv;
  void main() {
    vec4 B = texture2D(uLight, vUv);
    vec3 L = B.rgb;
    float lum = dot(L, vec3(0.3, 0.5, 0.2));
    if (lum < 1e-5) discard;
    #ifdef CUE
    float share = clamp(B.a * 0.8 / lum, 0.0, 1.0);
    #else
    float share = 0.0;
    #endif
    #ifdef CUEGRAIN
    // (E01 iteration 3: where the air is a cue's, more of it is seen.)
    float a = mix(${OVER.most}, ${CUE_GRAIN.most}, share) * (1.0 - exp(-lum / ${OVER.rate}));
    #else
    float a = ${OVER.most} * (1.0 - exp(-lum / ${OVER.rate}));
    #endif
    // Its colour at a set brightness by its brightest channel (by its luminance, a lilac and a rose both went to
    // the same magenta where they passed 1).
    vec3 own = L / max(max(L.r, L.g), max(L.b, 1e-5)) * ${OVER.value};
    #ifdef MEDIUM
    // (E01: its own iridescent colour, little pearl over it, a step less bright and its colour fuller, so it is
    // colour in the air rather than a pale haze over it.)
    own = L / max(max(L.r, L.g), max(L.b, 1e-5)) * 0.9;
    float ol = dot(own, vec3(0.3, 0.5, 0.2));
    #if defined(CUEGRAIN)
    // (Iteration 3: a cue's colour fuller and lighter than ordinary air's, so a release's lilac, near the ground's own
    // hue, still stands out from it.)
    own = L / max(max(L.r, L.g), max(L.b, 1e-5)) * mix(0.9, 0.98, share);
    ol = dot(own, vec3(0.3, 0.5, 0.2));
    own = clamp(ol + (own - ol) * mix(${FINE.chroma}, 1.25, share), 0.0, 1.0);
    #elif defined(FINE)
    own = clamp(ol + (own - ol) * ${FINE.chroma}, 0.0, 1.0);
    #else
    own = clamp(ol + (own - ol) * 1.5, 0.0, 1.0);
    #endif
    vec3 hue = mix(mix(vec3(${OVER.pearl}), own, ${MEDIUM.own}), own, ${OVER.cue} * share);
    #else
    vec3 hue = mix(mix(vec3(${OVER.pearl}), own, ${OVER.own}), own, ${OVER.cue} * share);
    #endif
    gl_FragColor = vec4(hue * a, a);
  }
`

/** How fast the rising third of the residue lifts among a colony's forms (units/s). */
const COLONY_LIFT = '0.055'

/** The most a colony slows the residue arriving at it (a share of its speed). */
const COLONY_SLOWING = '0.6'

/** How much denser than a loose trace a colony's filaments may be before they dim. */
const COLONY_DENSITY = '3.0'

/** The most light overlapping mist puffs may give together (summed opacity). */
const MIST_CEILING = '0.3'

/** Peak opacity per grain and per mist puff at Wisp strength 0.5. */
const ALPHA = { grain: 0.75, mist: 0.24 }

const SIMULATE = /* glsl */ `
  uniform float uDelta;
  uniform sampler2D uTraitsA; // source, phase, kind, tone
  uniform sampler2D uTraitsB; // release offset x, z, height, wander angle
  ${AIR_GLSL}
  ${WISPS_GLSL}

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec4 s = texture2D(texturePosition, uv);
    vec4 a = texture2D(uTraitsA, uv);
    vec4 b = texture2D(uTraitsB, uv);
    float src = a.x;
    float period = sourcePeriod(src) * (0.9 + 0.2 * fract(a.w * 7.7));
    float age = fract(uTime / period + a.y);
    float born = uTime - age * period;
    vec3 place = sourcePlace(src, born);
    float pref = place.y + 0.3 * b.z * spread(src, born);
    #ifdef FINE
    // (E01 iteration 2: each of the medium's points lets its residue out along five fine threads, each at its own
    // height a little above or below the point's.)
    float threadS = floor(fract(a.w * 5.31) * 5.0);
    if (!colonySource(src)) pref += (wHash(threadS * 7.13 + src * 0.71) - 0.5) * 0.35;
    #endif
    vec3 p = s.xyz;
    // Released before its colony existed (parked outside the world): join it now.
    bool stranded = colonySource(src) && p.x > 500.0 && sourceColony(src).x < 500.0;
    if (age < s.w || stranded) {
      // Released again: at its point, spread as the point is spreading now.
      vec2 xz = place.xz + b.xy * spread(src, born);
      #if defined(FINE)
      // (Iteration 2: along its five threads, a little apart across the air, each fine: they fray and part as they age
      // into strands with gaps between, where a broad release made a band.)
      if (!colonySource(src)) xz = place.xz + (vec2(wHash(threadS * 3.71 + src * 1.31), wHash(threadS * 5.17 + src * 2.07)) - 0.5) * 1.6 + b.xy * 0.05;
      #elif defined(MEDIUM)
      // (E01: the medium's points let their residue out across a metre or two, so it flows in broad bands.)
      if (!colonySource(src)) xz = place.xz + b.xy * spread(src, born) * 2.6;
      #endif
      p = vec3(xz.x, airFloor(xz) + pref, xz.y);
      #ifdef CUE_FLOW
      // (Study 42, 'flow', after the M5 direction board: the cue's own air as a few loose threads, not one body.
      // Each grain belongs to one of its source's six threads (by its tone), which leaves from its own point near
      // the source, at its own height.)
      if (cueSource(src)) {
        float th = floor(fract(a.w * 5.31) * 6.0);
        vec2 q = place.xz + (vec2(wHash(th * 3.71 + src * 1.31), wHash(th * 5.17 + src * 2.07)) - 0.5) * 0.9 + b.xy * 0.025;
        p = vec3(q.x, airFloor(q) + 0.3 + 1.3 * wHash(th * 7.13 + src * 0.71), q.y);
      }
      #endif
    }
    #ifdef CUE
    else if (cueSource(src)) {
      // M2: the cue's own air is carried as the commons carries the cue (its
      // open waves, at the cue's share of their speed, at the cue's height,
      // on the commons' clock), so what is drawn goes where the simulated cue
      // goes; colony air does not hold it, as it does not hold the cue. A
      // little fraying with age, for the drawing only.
      vec2 w = airWaves(vec3(p.x, airFloor(p.xz) + uCueHeight, p.z), uCueTime).xy * uCueCarry;
      #ifdef CUE_FLOW
      // (Study 42) Winding a little as it goes, on the air's own small eddies, and not fraying: grains let out one
      // after another from a thread's point follow one another, so the thread is one winding line. (Eddies twice
      // as fast as the air itself scattered each thread into a spray of dashes.)
      p.xz += (w + eddies(p.xz, uTime) * 0.025) * uDelta;
      #else
      p.xz += (w + eddies(p.xz, uTime) * 0.04 * age) * uDelta;
      #endif
      // Drawn opening upward as it goes, as smoke leaving a source does: thin
      // where it left the sheet, rising and fraying downwind. (The cue itself
      // is a field over the ground; its height here is the drawing's.)
      // (Study 39: eased toward that height, not set to it each frame: set, a grain stepped with every ripple
      // and shoreline under it, and its streak, drawn from its motion since the last frame, flashed long.)
      float hy = airFloor(p.xz) + 0.22 + 0.12 * b.z + (0.15 + 0.95 * fract(a.w * 3.3)) * age;
      #ifdef CUE_FLOW
      // (Study 42) Each thread at its own height (0.3 to 1.6 m), rising and falling gently along its way. The
      // waves stand in the air and drift slowly, so a thread drawn through them is wavy, rather than each grain
      // bobbing. (Carried level at fixed heights, they made straight parallel lines: a sheet.)
      {
        float th = floor(fract(a.w * 5.31) * 6.0);
        float h0 = 0.3 + 1.3 * wHash(th * 7.13 + src * 0.71);
        float amp = 0.08 + 0.2 * wHash(th * 2.93 + src * 1.7);
        float ph = 6.2832 * wHash(th * 4.1 + src * 0.37);
        hy = airFloor(p.xz) + h0 + amp * (sin(2.1 * (0.8 * p.x + 0.6 * p.z) + ph + 0.25 * uTime) + 0.5 * sin(3.7 * (0.6 * p.z - 0.8 * p.x) + 1.7 * ph - 0.17 * uTime));
      }
      #endif
      p.y += (hy - p.y) * min(1.0, uDelta / 0.6);
    }
    #endif
    else {
      // About a third of the residue rises among a colony's forms (it flows
      // between the membranes, where their own lift is slight, so this lift
      // follows the colony itself), drifting up and over before it falls back.
      bool riser = fract(a.w * 5.7) < 0.33;
      airRiseGain = riser ? 4.0 : 0.6;
      vec3 v = airVelocity(p, pref);
      float among = smoothstep(0.08, 0.42, colonyNear(p));
      if (riser) v.y += ${COLONY_LIFT} * among - (pref - (p.y - airFloor(p.xz))) * 0.024 * among;
      // Older residue folds in small eddies and wanders off on its own.
      v.xz += eddies(p.xz, uTime) * 0.08 * age;
      v.xz += vec2(cos(b.w), sin(b.w)) * 0.045 * (0.4 + fract(a.w * 3.1)) * age;
      // Near a colony all of its motion is held back, easing in from about
      // 1.6 colony radii out: it slows as it arrives and lingers. (This is
      // the one place matter may crowd, by at most about 2.5×; each grain
      // dims as it slows, so it reads as fuller air, never a glow.)
      v.xz *= 1.0 - ${COLONY_SLOWING} * smoothstep(0.02, 0.42, colonyNear(p));
      p += v * uDelta;
      p.y = max(p.y, airFloor(p.xz) + 0.05);
    }
    gl_FragColor = vec4(p, age);
  }
`

const LOOK_GLSL = /* glsl */ `
  ${AIR_GLSL}
  ${WISPS_GLSL}
  #ifdef MEDIUM
  #define DENS_EXT ${DENSITY_EXTENT_MEDIUM.toFixed(1)}
  #else
  #define DENS_EXT ${DENSITY_EXTENT.toFixed(1)}
  #endif
  uniform sampler2D uPositions;
  uniform sampler2D uPrevious;
  uniform sampler2D uTraitsA;
  uniform sampler2D uTraitsB;
  uniform float uAspect;
  uniform float uActive; // regions shown
  uniform float uStrength;
  uniform float uDelta;
  uniform sampler2D uDensity; // grains per cell over the land, this frame
  uniform float uDensityRef;
  uniform float uDebug;
  uniform float uViewH; // the buffer's height in pixels

  // Whether release point s is in use: a region shown at this Wisps amount,
  // or an existing colony while Colony air is on.
  float sourceShown(float s) {
    #ifdef CUE
    if (cueSource(s)) return step(0.001, cueSlot(s).w);
    #endif
    if (!colonySource(s)) return step(floor(s / SOURCES_PER_REGION) + 0.5, uActive);
    float ci = floor((s - REGION_SOURCES) / PER_COLONY);
    return step(ci + 0.5, float(uColonyCount)) * step(0.001, uColonyAir) * step(0.5, uActive);
  }

  // Seen only once it has travelled and spread, never near where it was
  // released. A colony's incoming air is released well upwind, so it may
  // show sooner: it is seen arriving.
  float ageFade(float s, float age) {
    #ifdef CUE
    // The cue's air is seen leaving the sheet it left.
    if (cueSource(s)) return smoothstep(0.015, 0.08, age) * (1.0 - smoothstep(0.7, 1.0, age));
    #endif
    float rise = colonySource(s) ? smoothstep(0.03, 0.15, age) : smoothstep(0.12, 0.42, age);
    return rise * (1.0 - smoothstep(colonySource(s) ? 0.78 : 0.7, 1.0, age));
  }

  // How much a grain counts toward the density map: what is released and
  // shown, before the camera has a say.
  float presence(float src, float age, float born) {
    return sourceShown(src) * release(src, born) * ageFade(src, age);
  }

  const vec3 SILVER = vec3(0.8, 0.82, 0.92);
  // Mint only as a narrow, pale accent: as a broad band it stained the
  // whole scene teal.
  const vec3 MINT = vec3(0.62, 0.93, 0.88);
  const vec3 ICE = vec3(0.6, 0.8, 1.0);
  const vec3 LILAC = vec3(0.9, 0.64, 1.0);
  const vec3 PEARL = vec3(1.0, 0.86, 0.66);

  vec3 palette(float h) {
    if (h < 0.12) return mix(MINT, ICE, h / 0.12);
    if (h < 0.75) return mix(ICE, LILAC, (h - 0.12) / 0.63);
    return mix(LILAC, PEARL, smoothstep(0.85, 1.0, h));
  }

  #ifdef MEDIUM
  // E01: a cycle of pale colour as in a cloud's iridescence: silver-blue, lavender, rose, pearl, mint, pale cyan.
  // Silver-blue to lavender is most of it; mint is a narrow passage (as a broad band it stains a scene teal).
  // (Iteration 2, FINE: a quieter cycle, mostly silver-blue, lavender and cool pearl, with a narrow muted rose and
  // pale cyan; no mint.)
  vec3 iridescentFine(float h) {
    h = fract(h);
    vec3 c = vec3(0.72, 0.82, 0.99);
    c = mix(c, vec3(0.82, 0.76, 0.99), smoothstep(0.0, 0.35, h));
    c = mix(c, vec3(0.93, 0.8, 0.95), smoothstep(0.35, 0.5, h));
    c = mix(c, vec3(0.94, 0.93, 0.97), smoothstep(0.5, 0.66, h));
    c = mix(c, vec3(0.7, 0.9, 0.98), smoothstep(0.66, 0.82, h));
    c = mix(c, vec3(0.72, 0.82, 0.99), smoothstep(0.82, 1.0, h));
    return c;
  }
  vec3 iridescent(float h) {
    h = fract(h);
    vec3 c = vec3(0.68, 0.8, 0.99);
    c = mix(c, vec3(0.8, 0.72, 0.99), smoothstep(0.0, 0.3, h));
    c = mix(c, vec3(0.98, 0.74, 0.9), smoothstep(0.3, 0.5, h));
    c = mix(c, vec3(0.98, 0.93, 0.92), smoothstep(0.5, 0.64, h));
    c = mix(c, vec3(0.74, 0.97, 0.88), smoothstep(0.64, 0.74, h));
    c = mix(c, vec3(0.64, 0.92, 0.99), smoothstep(0.74, 0.84, h));
    c = mix(c, vec3(0.68, 0.8, 0.99), smoothstep(0.84, 1.0, h));
    return c;
  }
  #endif

  // Land between p and the camera: 0 clear, 1 hidden.
  float hiddenBy(vec3 p) {
    float h = 0.0;
    for (int k = 1; k < 8; k++) {
      vec3 q = mix(p, cameraPosition, float(k) / 8.0);
      h = max(h, smoothstep(0.15, -0.45, q.y - airFloor(q.xz)));
    }
    return h;
  }

  // Only sky behind p: 1, else 0.
  float skyBehind(vec3 p) {
    vec3 dir = normalize(p - cameraPosition);
    float clear = 1e3;
    for (int k = 1; k <= 6; k++) {
      vec3 q = p + dir * (float(k) * 3.0);
      clear = min(clear, q.y - airFloor(q.xz));
    }
    return smoothstep(-0.3, 0.6, clear);
  }
`

/**
 * E01 iteration 4 (`cueVeil`): the cue as a continuous optical medium, not particles. One pass over the screen (into the
 * medium's near and far buffers) follows each pixel's ray through the air of every real puff given to the wisps: a
 * column about its own half metre, as wide as its field reaches. Inside it the air holds folds (thin, curved,
 * overlapping sheets in the puff's own frame, warped and slowly turning, thicker and thinner, with gaps between), as
 * much of them as its field there (the puff's gaussian at its strength), in its kind's pearlescent colours. It drifts
 * with its puff and evolves smoothly; each puff keeps its slot and its own seed (its id), so nothing jumps when another
 * puff appears. `sigma`: how dense its folds are; `gain`: their light; `steps`: samples along each ray.
 */
const CUE_VEIL = { sigma: '2.2', gain: '0.42', steps: 10 }

const CUE_VEIL_FRAGMENT = /* glsl */ `
  ${AIR_GLSL}
  ${WISPS_GLSL}
  uniform float uCueId[${WISP_CUE.puffs}];
  uniform vec3 uLayer;
  uniform mat4 uProjInv;
  uniform mat4 uCamWorld;
  varying vec2 vUv;

  float h31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float vn3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = h31(i);
    float b = h31(i + vec3(1.0, 0.0, 0.0));
    float c = h31(i + vec3(0.0, 1.0, 0.0));
    float d = h31(i + vec3(1.0, 1.0, 0.0));
    float e = h31(i + vec3(0.0, 0.0, 1.0));
    float g = h31(i + vec3(1.0, 0.0, 1.0));
    float h = h31(i + vec3(0.0, 1.0, 1.0));
    float k = h31(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
  }

  void main() {
    vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    vp /= vp.w;
    vec3 ro = cameraPosition;
    vec3 rd = normalize((uCamWorld * vec4(vp.xyz, 1.0)).xyz - ro);
    vec3 light = vec3(0.0);
    float cover = 0.0;
    // A fixed offset per pixel, so samples do not band (it does not change from frame to frame).
    float dith = 0.35 + 0.3 * h31(vec3(gl_FragCoord.xy, 7.0));
    for (int k = 0; k < ${WISP_CUE.puffs}; k++) {
      vec4 q = uCuePuff[k];
      // (A puff faded to nothing is passed over: it would show at most a twentieth.)
      if (q.w <= 0.05 * uCueRef) continue;
      float R = 2.0 * q.z;
      vec2 oc = ro.xz - q.xy;
      float a = dot(rd.xz, rd.xz);
      if (a < 1e-6) continue;
      float b = dot(oc, rd.xz);
      float c = dot(oc, oc) - R * R;
      float disc = b * b - a * c;
      if (disc <= 0.0) continue;
      float sq = sqrt(disc);
      float t0 = max((-b - sq) / a, 0.15);
      float t1 = (-b + sq) / a;
      float fy = airFloor(q.xy);
      if (abs(rd.y) > 1e-4) {
        float ta = (fy - 0.05 - ro.y) / rd.y;
        float tb = (fy + 1.6 - ro.y) / rd.y;
        t0 = max(t0, min(ta, tb));
        t1 = min(t1, max(ta, tb));
      }
      // Only this layer's part of the way (each pass integrated the whole ray before).
      if (uLayer.x < 0.5) t1 = min(t1, uLayer.z);
      else t0 = max(t0, uLayer.y);
      if (t1 <= t0) continue;
      float seed = fract(uCueId[k] * 0.6180339) * 97.0;
      float kind = uCueKind[k];
      float tr = uCueTravelled[k];
      float dt = (t1 - t0) / ${CUE_VEIL.steps}.0;
      float trans = 1.0;
      vec3 col = vec3(0.0);
      for (int i = 0; i < ${CUE_VEIL.steps}; i++) {
        float t = t0 + (float(i) + dith) * dt;
        vec3 s = ro + rd * t;
        float h = s.y - airFloor(s.xz);
        if (h < 0.0) break;
        float far = smoothstep(uLayer.y, uLayer.z, t);
        float mine = uLayer.x > 0.5 ? far : 1.0 - far;
        vec2 dd = (s.xz - q.xy) / q.z;
        // (Faded to nothing at the column's edge: cut there, it drew an arc.)
        float k1 = (1.0 - exp(-q.w * exp(-dot(dd, dd)) / uCueRef)) * (1.0 - smoothstep(0.6, 1.0, length(s.xz - q.xy) / R));
        float prof = smoothstep(0.0, 0.3, h) * (1.0 - smoothstep(0.85, 1.55, h));
        // (Where the field or the height leaves nothing, no folds are worked out.)
        if (k1 * prof * mine < 0.005) continue;
        vec3 lp = vec3(s.x - q.x, h, s.z - q.y);
        vec2 w = vec2(vn3(lp * 0.8 + seed + uTime * 0.04), vn3(lp * 0.8 + seed + 17.0 - uTime * 0.03)) - 0.5;
        // Open folds: layers lying roughly level (the air's own), warped and slowly turning (iso-surfaces of noise
        // closed into rings and bubbles).
        // (Few, and warped well out of level: many even layers seen at a low angle drew together into fine stripes.)
        float n = h * 1.4 + 0.3 * (lp.x * 0.6 + lp.z * 0.8) + w.x * 2.0 + w.y * 1.2 * sin(lp.x * 0.7 + lp.z * 0.5 + seed) + uTime * 0.015;
        float folds = pow(1.0 - abs(sin(n * 3.1416)), 4.0 + 5.0 * (w.y + 0.5));
        float gaps = smoothstep(0.3, 0.65, vn3(lp * 0.7 + seed + 9.0 + uTime * 0.025));
        // (Near the eye it thins away, so a visitor standing in a cue is not wrapped in it.)
        float dens = k1 * prof * folds * gaps * mine * exp(-${FOG} * ${FOG} * t * t) * smoothstep(0.8, 2.6, t);
        float aStep = 1.0 - exp(-dens * dt * ${CUE_VEIL.sigma});
        // Pearlescent: its colour turns across the folds and a little with the view, within its kind's own colours
        // (a need warm, rose to pearl; a release cool, lilac and ice to pearl, toward silver as it travels and fades).
        float hue = fract(n * 1.5 + 0.12 * dot(rd, vec3(0.6, -0.42, 0.55)) + 0.2 * h);
        vec3 needC = mix(mix(vec3(0.98, 0.68, 0.85), vec3(0.97, 0.86, 0.92), smoothstep(0.2, 0.6, hue)), vec3(0.93, 0.74, 0.92), smoothstep(0.65, 0.95, hue));
        vec3 relC = mix(mix(vec3(0.76, 0.72, 1.0), vec3(0.64, 0.86, 1.0), smoothstep(0.2, 0.6, hue)), vec3(0.86, 0.88, 0.99), 0.5 * smoothstep(0.7, 0.95, hue));
        relC = mix(relC, vec3(0.84, 0.87, 0.95), 0.6 * smoothstep(0.4, 1.0, tr));
        col += trans * aStep * mix(relC, needC, step(0.5, kind));
        trans *= 1.0 - aStep;
        if (trans < 0.02) break;
      }
      light += col;
      cover = 1.0 - (1.0 - cover) * trans;
    }
    if (cover < 0.002) discard;
    // As the wisps' grains: light in rgb, and how much of it is a cue's in alpha.
    vec3 L = light * ${CUE_VEIL.gain};
    gl_FragColor = vec4(L, dot(L, vec3(0.3, 0.5, 0.2)) * 1.25);
  }
`

/**
 * E01 iteration 5 (`cueVeil: 'refined'`, e01e): e01d's folds, refined as rendering. Its grain was thin folds sampled
 * at ten points along each ray: with a fixed offset per pixel they fell between samples as speckle that changed
 * whenever the camera moved, and without it as rings. Here each step's share of the folds is integrated exactly
 * from its two ends, so the folds are smooth and hold still under a moving eye, with no offset at all.
 *
 * One set of folds runs through the whole medium, carried with the cue's own drift (`uFoldShift`), and each puff's
 * field shows it where it is: where cues overlap the same folds are fuller, never a second set across the first;
 * and the light of many overlapping is held below `knee`. The folds are thin (a few centimetres, thicker and thinner
 * along their length) with a faint soft edge about them, so they show mostly where they are seen along their length,
 * as fine bright folds, and only softly where seen across (as when walking among them); fewer than e01d's (about one
 * in 0.8 m of height), fuller only in places, with open air between, never wholly gone where a cue is. Their colour turns smoothly (a hue that wrapped jumped from one colour
 * to another).
 * A stronger field shows its folds thicker and with fewer gaps (a fresh puff, small as it is, reads as strong). Where
 * puffs overlap they fill the air more than one alone, but far less than they add up (`uCueCrowd`, from their summed
 * cue saturated once, at each puff's centre; 1 for a puff alone): saturated one by one and summed, as in e01d, an
 * old release's many faded puffs outshone a fresh need; saturated wholly as one, a release (several films' puffs
 * together) read weaker than it is. The folds stop at the nearest solid form along each ray (`uDepth`, the scene's depth
 * as drawn so far), so none behind a form is laid over it. The palette, the fields and each puff's place are e01d's.
 *
 * E01 iteration 6 (`cueVeil: 'lifted'`, define FOLD_LIFT, e01f): the same folds, suspended. In e01e they lay in a
 * band from the ground to about 1.5 m, fullest at 0.3–0.85 m, as layers that followed the terrain, so they read as
 * low and on the ground; and they sank: the folds' phase fell about 1.4 cm/s, and their warp's noise was carried
 * down about 10 cm/s. Here the layers are mostly level (a third following the ground) and undulate gently over some
 * metres (level, a layer seen along its edge near the eye's height drew a long straight line across the view). Each
 * puff shows them in its own band, which leaves its resident low (0.05–1.15 m) and rises as the puff spreads, by its
 * radius, to about 0.5–2 m, fullest at 0.75–1.3 m and fading softly above (raised above the eye, its folds seen from
 * below drew long lines against the sky), with open air beneath (a clearance from the ground rising from 0.08 to
 * 0.45 m) and a gentle, slow variation in height (and a little between puffs). As it spreads its band thickens and
 * its folds thin and open out (density diluted, thinner folds, more gaps); nothing moves down: the noise turns over
 * sideways and rises a little. Drawing only: the cue a resident senses has no height (lib/morph.js `cueAt`, by place;
 * its puffs carried by the air at 0.5 m over the ground).
 *
 * (Iteration 6b, `cueVeil: 'stretched'`, define FOLD_WIND, e01g: e01f's folds drawn out along the air's prevailing
 * current, the mean heading of lib/air.js's slow drift, about twice as long that way as across it, and less
 * bulging (their warp three-quarters as deep). A fixed heading: following the turning current, the whole fold field
 * would swing about its origin. The bands, fields, colours and walk are e01f's.)
 */
const CUE_FOLD = { sigma: '8.0', gain: '0.42', steps: 8, knee: '0.7' }

const CUE_FOLD_FRAGMENT = /* glsl */ `
  ${AIR_GLSL}
  ${WISPS_GLSL}
  uniform vec3 uLayer;
  uniform mat4 uProjInv;
  uniform mat4 uCamWorld;
  uniform sampler2D uDepth;
  uniform vec2 uDepthTexel;
  uniform float uDepthOn;
  uniform vec2 uFoldShift;
  uniform float uCueCrowd[${WISP_CUE.puffs}];
  #ifdef FOLD_LIFT
  uniform float uCueId[${WISP_CUE.puffs}];
  #endif
  varying vec2 vUv;

  float h31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float vn3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = h31(i);
    float b = h31(i + vec3(1.0, 0.0, 0.0));
    float c = h31(i + vec3(0.0, 1.0, 0.0));
    float d = h31(i + vec3(1.0, 1.0, 0.0));
    float e = h31(i + vec3(0.0, 0.0, 1.0));
    float g = h31(i + vec3(1.0, 0.0, 1.0));
    float h = h31(i + vec3(0.0, 1.0, 1.0));
    float k = h31(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
  }

  // The folds lie where n is whole: rising with height (about one in 0.8 m), warped and slowly turning, with a finer
  // ripple, in the medium's own frame (carried with the cue). The warp changes slowly with height, so a fold does not
  // turn back over itself into a ring.
  float foldN(vec3 s, out float h, out vec2 w) {
    h = s.y - airFloor(s.xz);
    #ifdef FOLD_LIFT
    // (Iteration 6) Layers of air mostly level, a third following the ground, so they do not mirror the terrain;
    // their noise turns over sideways and rises a little (about 1.4 cm/s), never down; no fall of the phase.
    float v = s.y - 0.3 * (s.y - h);
    vec3 lp = vec3(s.x - uFoldShift.x, v, s.z - uFoldShift.y);
    #ifdef FOLD_WIND
    // (6b) Along and across the prevailing current.
    vec2 ac = vec2(dot(lp.xz, vec2(0.9801, -0.1987)), dot(lp.xz, vec2(0.1987, 0.9801)));
    vec3 lw = vec3(ac.x * 0.38, v * 0.28, ac.y * 0.7);
    w = vec2(vn3(lw + uTime * vec3(0.015, -0.004, 0.02)), vn3(lw + 17.0 + uTime * vec3(-0.012, -0.003, 0.022))) - 0.5;
    float ripple = sin(ac.x * 0.9 - ac.y * 1.3 + w.x * 4.0 + uTime * 0.05) * sin(ac.y * 1.5 + ac.x * 0.3 + w.y * 3.5);
    float und = 0.45 * sin(ac.x * 0.17 + 1.3 * sin(ac.y * 0.23)) + 0.32 * sin(ac.y * 0.33 - 0.9 * sin(ac.x * 0.11 + 2.1));
    return (v + und) * 1.2 + 0.22 * (lp.x * 0.6 + lp.z * 0.8) + w.x * 1.6 + w.y * 0.85 * sin(ac.x * 0.25 + ac.y * 0.35 + 1.7) + ripple * 0.18;
    #else
    vec3 lw = vec3(lp.x * 0.7, v * 0.28, lp.z * 0.7);
    w = vec2(vn3(lw + uTime * vec3(0.03, -0.004, 0.02)), vn3(lw + 17.0 + uTime * vec3(-0.025, -0.003, 0.022))) - 0.5;
    float ripple = sin(lp.x * 1.7 - lp.z * 1.3 + w.x * 5.0 + uTime * 0.05) * sin(lp.z * 1.5 + lp.x * 0.6 + w.y * 4.0);
    float und = 0.55 * sin(lp.x * 0.31 + 1.3 * sin(lp.z * 0.23)) + 0.4 * sin(lp.z * 0.37 - 0.9 * sin(lp.x * 0.19 + 2.1));
    return (v + und) * 1.2 + 0.22 * (lp.x * 0.6 + lp.z * 0.8) + w.x * 2.0 + w.y * sin(lp.x * 0.45 + lp.z * 0.35 + 1.7) + ripple * 0.2;
    #endif
    #else
    vec3 lp = vec3(s.x - uFoldShift.x, h, s.z - uFoldShift.y);
    vec3 lw = vec3(lp.x * 0.7, h * 0.28, lp.z * 0.7);
    w = vec2(vn3(lw + uTime * 0.03), vn3(lw + 17.0 - uTime * 0.025)) - 0.5;
    // (The ripple is a wave bent by the warp: as a third noise it cost a sixth of the pass.)
    float ripple = sin(lp.x * 1.7 - lp.z * 1.3 + w.x * 5.0 + uTime * 0.05) * sin(lp.z * 1.5 + lp.x * 0.6 + w.y * 4.0);
    return h * 1.2 + 0.22 * (lp.x * 0.6 + lp.z * 0.8) + w.x * 2.0 + w.y * sin(lp.x * 0.45 + lp.z * 0.35 + 1.7) + ripple * 0.2 + uTime * 0.012;
    #endif
  }
  // The folds' profile (a gaussian of width sd about each whole n) integrated along n, and its mean over a step whose
  // n runs straight from na to nb.
  float foldCdf(float n, float sd) {
    float k = floor(n + 0.5);
    float z = (n - k) / sd;
    z = 0.7978846 * (z + 0.044715 * z * z * z);
    return sd * (k + 1.0 / (1.0 + exp(-2.0 * clamp(z, -9.0, 9.0))) - 0.5);
  }
  float foldMean(float na, float nb, float sd) {
    float base = floor(min(na, nb));
    na -= base;
    nb -= base;
    float d = nb - na;
    if (abs(d) < 0.002) {
      float x = 0.5 * (na + nb);
      x -= floor(x + 0.5);
      return exp(-0.5 * x * x / (sd * sd));
    }
    return 2.5066283 * (foldCdf(nb, sd) - foldCdf(na, sd)) / d;
  }

  void main() {
    vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    vp /= vp.w;
    vec3 ro = cameraPosition;
    vec3 rd = normalize((uCamWorld * vec4(vp.xyz, 1.0)).xyz - ro);
    // The nearest solid form along this ray (the nearest of the screen pixels this one covers).
    float tS = 1e5;
    if (uDepthOn > 0.5) {
      vec2 e = 0.5 * uDepthTexel;
      float d = min(min(texture2D(uDepth, vUv - e).x, texture2D(uDepth, vUv + e).x), min(texture2D(uDepth, vUv + vec2(e.x, -e.y)).x, texture2D(uDepth, vUv + vec2(-e.x, e.y)).x));
      if (d < 0.99999) {
        vec4 sp = uProjInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        tS = length(sp.xyz / sp.w);
      }
    }
    vec3 light = vec3(0.0);
    for (int k = 0; k < ${WISP_CUE.puffs}; k++) {
      vec4 q = uCuePuff[k];
      if (q.w <= 0.05 * uCueRef) continue;
      float R = 2.0 * q.z;
      vec2 oc = ro.xz - q.xy;
      float a = dot(rd.xz, rd.xz);
      if (a < 1e-6) continue;
      float b = dot(oc, rd.xz);
      float c = dot(oc, oc) - R * R;
      float disc = b * b - a * c;
      if (disc <= 0.0) continue;
      float sq = sqrt(disc);
      float t0 = max((-b - sq) / a, 0.15);
      float t1 = min((-b + sq) / a, tS);
      float fy = airFloor(q.xy);
      #ifdef FOLD_LIFT
      // (Iteration 6) Its band: low at its resident, rising and thickening as it spreads (by its radius), with a
      // clearance from the ground, a little higher or lower for each puff.
      float lift = smoothstep(0.5, 1.7, q.z);
      float bandC = mix(0.6, 1.25, lift) + lift * 0.25 * (fract(uCueId[k] * 0.6180339) - 0.5);
      float bandW = mix(0.55, 0.75, lift);
      float clear = mix(0.08, 0.45, lift);
      float slabLo = -0.6;
      float slabHi = bandC + bandW + 1.2;
      #else
      float slabLo = -0.05;
      float slabHi = 1.6;
      #endif
      if (abs(rd.y) > 1e-4) {
        float ta = (fy + slabLo - ro.y) / rd.y;
        float tb = (fy + slabHi - ro.y) / rd.y;
        t0 = max(t0, min(ta, tb));
        t1 = min(t1, max(ta, tb));
      }
      if (uLayer.x < 0.5) t1 = min(t1, uLayer.z);
      else t0 = max(t0, uLayer.y);
      if (t1 <= t0) continue;
      float kind = uCueKind[k];
      float tr = uCueTravelled[k];
      float crowd = uCueCrowd[k];
      float dt = (t1 - t0) / ${CUE_FOLD.steps}.0;
      float trans = 1.0;
      vec3 col = vec3(0.0);
      bool have = false;
      float na = 0.0;
      float ha = 0.0;
      vec2 wa = vec2(0.0);
      for (int i = 0; i < ${CUE_FOLD.steps}; i++) {
        float ta = t0 + float(i) * dt;
        float tm = ta + 0.5 * dt;
        vec3 sm = ro + rd * tm;
        vec2 dd = (sm.xz - q.xy) / q.z;
        float k1 = (1.0 - exp(-q.w * exp(-dot(dd, dd)) / uCueRef)) * (1.0 - smoothstep(0.6, 1.0, length(sm.xz - q.xy) / R)) * crowd;
        float far = smoothstep(uLayer.y, uLayer.z, tm);
        float mine = uLayer.x > 0.5 ? far : 1.0 - far;
        // (Near the eye it thins away, so a visitor in a cue is not wrapped in it; from 2 m it is whole.)
        float base = k1 * mine * exp(-${FOG} * ${FOG} * tm * tm) * smoothstep(0.5, 2.0, tm);
        if (base < 0.004) {
          have = false;
          continue;
        }
        #ifdef FOLD_LIFT
        // Its band about a ground half its own floor and half the floor here (smoother than the terrain), varying
        // gently and slowly in height; thinned as it thickens; and never nearer the ground here than its clearance.
        // (Worked out before the folds: outside its band a step costs nothing more; the taller band cost a third.)
        float floorHere = airFloor(sm.xz);
        float h = sm.y - floorHere;
        if (h < 0.0) break;
        vec3 lp = vec3(sm.x - uFoldShift.x, sm.y - 0.3 * floorHere, sm.z - uFoldShift.y);
        float hr = sm.y - mix(floorHere, fy, 0.5);
        float c = bandC + lift * 0.28 * sin(lp.x * 0.23 + lp.z * 0.17 + uTime * 0.05) * sin(lp.z * 0.19 - lp.x * 0.11 + 1.3);
        float prof = smoothstep(c - bandW, c - 0.35 * bandW, hr) * (1.0 - smoothstep(c + 0.1 * bandW, c + bandW, hr)) * smoothstep(clear, clear + 0.3, h) * sqrt(0.55 / bandW);
        if (base * prof < 0.004) {
          have = false;
          continue;
        }
        if (!have) na = foldN(ro + rd * ta, ha, wa);
        float hb;
        vec2 wb;
        float nb = foldN(ro + rd * (ta + dt), hb, wb);
        float thick = smoothstep(0.15, 0.85, wb.y + 0.5);
        float sd = mix(0.006, 0.03, thick) * (0.7 + 0.9 * k1) * (1.0 - 0.3 * lift);
        float m = foldMean(na, nb, sd) + 0.08 * foldMean(na, nb, sd * 3.0);
        float lo = 0.15 + 0.35 * k1;
        #ifdef FOLD_WIND
        vec3 lg = vec3(dot(lp.xz, vec2(0.9801, -0.1987)) * 0.5, lp.y * 0.8, dot(lp.xz, vec2(0.1987, 0.9801)) * 0.9);
        #else
        vec3 lg = lp * vec3(0.9, 0.8, 0.9);
        #endif
        float present = lo + (1.0 - lo) * smoothstep(0.35 + 0.08 * lift, 0.7 + 0.08 * lift, vn3(lg + 9.0 + uTime * vec3(0.02, -0.006, 0.015)));
        #else
        if (!have) na = foldN(ro + rd * ta, ha, wa);
        float hb;
        vec2 wb;
        float nb = foldN(ro + rd * (ta + dt), hb, wb);
        float h = 0.5 * (ha + hb);
        if (h < 0.0) break;
        float prof = smoothstep(0.0, 0.3, h) * (1.0 - smoothstep(0.85, 1.55, h));
        vec3 lp = vec3(sm.x - uFoldShift.x, h, sm.z - uFoldShift.y);
        float thick = smoothstep(0.15, 0.85, wb.y + 0.5);
        float sd = mix(0.006, 0.03, thick) * (0.7 + 0.9 * k1);
        float m = foldMean(na, nb, sd) + 0.08 * foldMean(na, nb, sd * 3.0);
        float lo = 0.15 + 0.35 * k1;
        float present = lo + (1.0 - lo) * smoothstep(0.35, 0.7, vn3(lp * vec3(0.9, 0.8, 0.9) + 9.0 + uTime * 0.02));
        #endif
        float dens = base * prof * present * m;
        float aStep = 1.0 - exp(-dens * dt * ${CUE_FOLD.sigma});
        // e01d's colours (a need warm, rose to pearl; a release cool, lilac and ice to pearl, toward silver as it
        // travels and fades), turning along and across the folds and a little with the view; thick, a little more
        // pearl. Spread over the whole palette, as e01d's wrapped hue was (gathered about its middle, it was pearl,
        // and a need read lavender).
        float hue = clamp(0.5 + 2.0 * (1.2 * (wb.x * 0.7 + wb.y * 0.5) + 0.22 * sin(h * 2.4 + lp.x * 0.13 - lp.z * 0.1) + 0.12 * dot(rd, vec3(0.6, -0.42, 0.55))), 0.0, 1.0);
        vec3 needC = mix(mix(vec3(0.98, 0.68, 0.85), vec3(0.97, 0.86, 0.92), smoothstep(0.2, 0.6, hue)), vec3(0.93, 0.74, 0.92), smoothstep(0.65, 0.95, hue));
        vec3 relC = mix(mix(vec3(0.76, 0.72, 1.0), vec3(0.64, 0.86, 1.0), smoothstep(0.2, 0.6, hue)), vec3(0.86, 0.88, 0.99), 0.5 * smoothstep(0.7, 0.95, hue));
        relC = mix(relC, vec3(0.84, 0.87, 0.95), 0.6 * smoothstep(0.4, 1.0, tr));
        vec3 cc = mix(relC, needC, step(0.5, kind));
        cc = mix(cc, mix(vec3(0.86, 0.88, 0.99), vec3(0.97, 0.86, 0.92), step(0.5, kind)), 0.2 * thick);
        col += trans * aStep * cc;
        trans *= 1.0 - aStep;
        na = nb;
        ha = hb;
        wa = wb;
        have = true;
        if (trans < 0.02) break;
      }
      light += col;
    }
    float lum = dot(light, vec3(0.3, 0.5, 0.2));
    if (lum < 0.0005) discard;
    light *= ${CUE_FOLD.knee} * (1.0 - exp(-lum / ${CUE_FOLD.knee})) / lum;
    // As the wisps' grains: light in rgb, and how much of it is a cue's in alpha.
    vec3 L = light * ${CUE_FOLD.gain};
    gl_FragColor = vec4(L, dot(L, vec3(0.3, 0.5, 0.2)) * 1.25);
  }
`

/**
 * (E01 iteration 5) Copies the depth the scene has drawn so far into `copy.target` (the drawing buffer's size), for
 * the folds to stop at the nearest form. Only while the scene is drawn to the screen. The drawing buffer's depth is
 * 24-bit with stencil here even without a stencil asked for, so that is tried first, then plain 24-bit; if neither
 * copies, the folds go without (as e01d's).
 */
function copyDepth(renderer, copy) {
  if (copy.failed || renderer.getRenderTarget() !== null) return false
  const g = renderer.getContext()
  const w = g.drawingBufferWidth
  const h = g.drawingBufferHeight
  if (!copy.target || copy.target.width !== w || copy.target.height !== h) {
    copy.target?.dispose()
    const depth = new THREE.DepthTexture(w, h, copy.stencil ? THREE.UnsignedInt248Type : THREE.UnsignedIntType)
    if (copy.stencil) depth.format = THREE.DepthStencilFormat
    copy.target = new THREE.WebGLRenderTarget(w, h, { depthTexture: depth, depthBuffer: true, stencilBuffer: copy.stencil })
    renderer.initRenderTarget(copy.target)
    copy.checked = false
  }
  const state = renderer.state
  state.bindFramebuffer(g.READ_FRAMEBUFFER, null)
  state.bindFramebuffer(g.DRAW_FRAMEBUFFER, renderer.properties.get(copy.target).__webglFramebuffer)
  if (!copy.checked) g.getError()
  g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.DEPTH_BUFFER_BIT, g.NEAREST)
  let ok = true
  if (!copy.checked) {
    ok = g.getError() === g.NO_ERROR
    copy.checked = true
    if (!ok) {
      if (copy.stencil) copy.stencil = false
      else copy.failed = true
      copy.target.dispose()
      copy.target = null
    }
  }
  state.bindFramebuffer(g.READ_FRAMEBUFFER, null)
  state.bindFramebuffer(g.DRAW_FRAMEBUFFER, null)
  return ok
}

// E01 iteration 3 (CUE_GRAIN): the cue's own grains, placed by its puffs (see CUE_GRAIN).
const CUE_GRAIN_VERTEX = /* glsl */ `
  ${LOOK_GLSL}
  attribute vec4 aSeed; // its puff (slot), where along its strand, which strand, its own tone
  uniform vec2 uCueHead[${WISP_CUE.puffs}];
  uniform vec3 uLayer;
  uniform float uProj;
  varying vec2 vQ;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSeed;
  varying float vCue;
  void main() {
    int k = int(aSeed.x + 0.5);
    vec4 q = vec4(0.0);
    vec2 hd = vec2(1.0, 0.0);
    float tr = 0.0;
    float kind = 0.0;
    for (int i = 0; i < ${WISP_CUE.puffs}; i++) {
      if (i == k) {
        q = uCuePuff[i];
        hd = uCueHead[i];
        tr = uCueTravelled[i];
        kind = uCueKind[i];
      }
    }
    if (q.w <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    // The way the air is going at the puff (the field the commons carries it on, at its height and on its clock), so
    // its strands lie with the flow; a fresh puff's own heading is not yet known.
    vec2 aw = airWaves(vec3(q.x, airFloor(q.xy) + uCueHeight, q.y), uCueTime).xy;
    hd = dot(aw, aw) > 1e-10 ? normalize(aw) : (dot(hd, hd) > 1e-8 ? normalize(hd) : vec2(1.0, 0.0));
    vec2 nd = vec2(-hd.y, hd.x);
    float r = max(q.z, 0.2);
    // Seven strands across the puff, each at its own height (0.15 to 0.85 m, about the cue's own half metre), lying
    // the way the air is going and flowing along it, gently curving.
    float strand = floor(aSeed.z * 7.0);
    float sh = fract(sin(strand * 12.9898 + float(k) * 4.1414) * 43758.5453);
    float L = 1.8 * r;
    float u = fract(aSeed.y + uTime * (0.05 + 0.04 * fract(aSeed.w * 5.3)) / L);
    float along = (u - 0.5) * 2.0 * L;
    float across = (strand / 6.0 - 0.5) * 1.8 * r + (fract(aSeed.w * 13.7) - 0.5) * 0.05 * r;
    across += 0.22 * r * sin(along / r * 1.6 + strand * 1.3 + uTime * 0.25);
    vec2 xz = q.xy + hd * along + nd * across;
    vec3 p = vec3(xz.x, airFloor(xz) + 0.15 + 0.7 * sh + 0.06 * sin(along * 2.1 + uTime * 0.4 + strand), xz.y);
    // The field here, as the simulation has it: nothing is drawn where the cue is not.
    vec2 dd = (xz - q.xy) / q.z;
    float k1 = 1.0 - exp(-q.w * exp(-dot(dd, dd)) / uCueRef);
    vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.0);
    float dist = c0.w;
    float farK = smoothstep(uLayer.y, uLayer.z, dist);
    float mine = uLayer.x > 0.5 ? farK : 1.0 - farK;
    if (mine < 0.002 || k1 < 0.01) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float alpha = ${CUE_GRAIN.alpha} * k1 * mine;
    // Gaps: breaks along each strand that move with it, and some grains left out.
    alpha *= smoothstep(0.1, 0.45, 0.5 + 0.5 * sin(along * 1.7 / max(r, 0.4) + strand * 2.1 + aSeed.y * 6.0));
    alpha *= step(fract(aSeed.w * 17.3), 0.9);
    alpha *= 0.6 + 0.4 * fract(aSeed.w * 7.7);
    alpha *= exp(-${FOG} * ${FOG} * dist * dist);
    alpha *= smoothstep(0.6, 1.6, dist) * (1.0 - smoothstep(30.0, 45.0, dist));
    alpha *= 1.0 - hiddenBy(p);
    // Its kind's colours, by its own progression, with fine passages along the strands: a need's rose to pink-violet;
    // a release's lilac, ice-blue, then silver as it travels and fades.
    vec3 view = normalize(cameraPosition - p);
    vec3 dir3 = vec3(hd.x, 0.0, hd.y);
    float band = fract(0.23 * strand + 0.55 * u + 0.15 * dot(view, dir3) + 0.3 * sh);
    // (Kept apart: a need warm, rose to a muted pink, red above blue; a release cool, lilac toward ice, blue above red.
    // A need's pink-violet and a release's lilac had met in the same colour.)
    vec3 needC = mix(vec3(0.97, 0.63, 0.82), vec3(0.93, 0.66, 0.88), 0.5 + 0.5 * sin(6.2832 * band));
    // (A release's ice comes early in its progression: its lilac alone sat in the ground's own hue.)
    vec3 relC = mix(vec3(0.74, 0.7, 1.0), vec3(0.6, 0.84, 1.0), smoothstep(0.0, 0.3, tr));
    relC = mix(relC, vec3(0.8, 0.83, 0.94), smoothstep(0.55, 1.0, tr));
    relC = mix(relC, vec3(0.9, 0.88, 1.0), 0.18 * (0.5 + 0.5 * sin(6.2832 * band)));
    vColor = mix(relC, needC, step(0.5, kind));
    vCue = 1.0;
    // (A release's cool colours are near the ordinary air's: it is drawn fuller to stand apart.)
    alpha *= mix(1.4, 1.0, step(0.5, kind));
    // Strands lying along the line of sight drew together in perspective into a burst about where they go: there they
    // are drawn short and a little fainter (let go, a cue carried toward the visitor was hardly seen).
    float aligned = smoothstep(0.55, 0.9, abs(dot(view, dir3)));
    alpha *= 1.0 - 0.35 * aligned;
    // A streak along its strand on screen; seen end-on it would be a point, so it goes.
    vec4 c1 = projectionMatrix * viewMatrix * vec4(p + dir3 * 0.2, 1.0);
    vec2 sd = (c1.xy / c1.w - c0.xy / c0.w) * vec2(uAspect, 1.0);
    float shown = clamp(length(sd) / (0.2 * uProj / max(dist, 0.1)), 0.0, 1.0);
    sd = length(sd) > 1e-6 ? normalize(sd) : vec2(1.0, 0.0);
    alpha *= smoothstep(0.15, 0.45, shown);
    float width = mix(0.02, 0.04, fract(aSeed.w * 3.7));
    float px = 3.0 * dist / (uProj * uViewH);
    if (width < px) {
      alpha *= width / px;
      width = px;
    }
    float halfLen = width * mix(1.0, ${CUE_GRAIN.stretch} * (1.0 - 0.7 * aligned), shown);
    vec2 nn = vec2(-sd.y, sd.x);
    vec2 offset = (sd * position.x * halfLen + nn * position.y * width) * uProj;
    offset.x /= uAspect;
    gl_Position = c0 + vec4(offset, 0.0, 0.0);
    vAlpha = alpha / mix(1.0, halfLen / width, 0.6);
    vQ = position.xy;
    vSeed = aSeed.w;
  }
`

const VERTEX = /* glsl */ `
  ${LOOK_GLSL}
  attribute vec2 aRef;
  uniform float uMist; // 1 for the mist mesh
  uniform float uProj; // projectionMatrix[1][1]
  #ifdef MEDIUM
  uniform vec3 uLayer; // E01: which layer is drawn (0 near, 1 far), and where one gives way to the other (m)
  uniform float uCueOnly; // E01 diagnostic: 1 draws only the cue's part of the medium (never set in the experience)
  #endif
  varying vec2 vQ;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSeed;
  #ifdef CUE
  varying float vCue;
  #endif
  float vAlphaScale;

  void main() {
    vec4 s = texture2D(uPositions, aRef);
    vec4 prev = texture2D(uPrevious, aRef);
    vec4 a = texture2D(uTraitsA, aRef);
    vec3 p = s.xyz;
    float age = s.w;
    float src = a.x;
    float tone = a.w;
    float period = sourcePeriod(src) * (0.9 + 0.2 * fract(tone * 7.7));
    float born = uTime - age * period;
    #ifdef MEDIUM
    // E01: drawn in two layers by distance; a grain does its work only in its own (in both across the crossfade).
    float layerDist = -(viewMatrix * vec4(p, 1.0)).z;
    float farK = smoothstep(uLayer.y, uLayer.z, layerDist);
    float mine = uLayer.x > 0.5 ? farK : 1.0 - farK;
    if (mine < 0.002) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    #endif
    float nearColony = colonyNear(p);
    float inColony = smoothstep(0.05, 0.35, nearColony);
    // M2: how much of the simulated cue is where this grain is (0..1), and
    // whether it was let out with the cue itself.
    float cueK = 0.0;
    float cueT = 0.0;
    bool fromCue = false;
    #if defined(CUE_REVEAL)
    // (Study 42d) The simulated cue where this grain is, and how much of it is a need's.
    vec3 cr = cueRevealAt(p.xz);
    cueK = 1.0 - exp(-cr.x / uCueRef);
    cueT = cr.y;
    float cueNeed = cr.z;
    #if defined(MEDIUM) && defined(FINE)
    // (Iteration 2: the cue lies about half a metre over the ground, lib/morph.js; shown around that height, fading by
    // two metres, as the field is, not up to the forms' height.)
    cueK *= 1.0 - smoothstep(1.1, 2.0, p.y - airFloor(p.xz));
    #elif defined(MEDIUM)
    // E01: the cue lies about half a metre over the ground (lib/morph.js); the medium shows it up to about the
    // height of the forms, so a visitor sees it at the eye, and not above.
    cueK *= 1.0 - smoothstep(2.4, 4.0, p.y - airFloor(p.xz));
    #endif
    #elif defined(CUE) && !defined(CUE_FRONT)
    vec2 cc = cueAt(p.xz);
    cueK = (1.0 - exp(-cc.x / uCueRef)) * (colonySource(src) ? uCueFilaments : 1.0);
    cueT = cc.y;
    #endif
    #ifdef CUE
    fromCue = cueSource(src);
    #endif
    // Study 39b (cueFront): the cue as a passing change in the flow, not a colour laid over it. Where a puff's
    // leading edge is, the air's traces show (as where the cue is, in M2), comb along its heading, lengthen and
    // brighten a little; behind it they settle back. The mist does not take it (it would make a fog of it).
    float front = 0.0;
    vec3 heading = vec3(1.0, 0.0, 0.0);
    #ifdef CUE_FRONT
    vec3 fr = cueFrontAt(p.xz);
    front = uMist > 0.5 ? 0.0 : fr.x;
    heading = vec3(fr.y, 0.0, fr.z);
    cueK = front;
    #endif
    // Study 42 (cueFront 'flow'): the cue's own air all along its way, from where it left (as its slot's event
    // still matters: release()), in by its first tenth and out over its last half.
    float flow = 0.0;
    float soft = 0.0;
    #ifdef CUE_FLOW
    // (Study 42, after the M5 direction board: the threads alone carry it. The front combed the air's own traces
    // straight, which with the threads read as one striped sheet.)
    front = 0.0;
    cueK = 0.0;
    if (fromCue && uMist < 0.5) {
      // Some threads soft and wide, some fine and sharp; denser and thinner stretches along each.
      float th = floor(fract(tone * 5.31) * 6.0);
      soft = wHash(th * 9.77 + src * 0.53);
      float along = 0.35 + 0.65 * (0.5 + 0.5 * sin(6.2832 * (2.3 * age + wHash(th * 1.9 + src * 0.29))));
      flow = smoothstep(0.0, 0.1, age) * (1.0 - smoothstep(0.5, 1.0, age)) * along;
      cueK = flow;
    }
    #endif

    // How much of it is seen.
    float alpha = (uMist > 0.5 ? ${ALPHA.mist} : ${ALPHA.grain}) * 2.0 * uStrength;
    alpha *= sourceShown(src);
    alpha *= ageFade(src, age);
    alpha *= release(src, born) * sourceIntensity(src);
    // A colony's incoming air comes and goes less, so it reads as one flow,
    // and is mostly fine grains: its streaks show the air, a mist would hide it.
    float vis = colonySource(src) ? mix(visibility(p, uTime), 1.0, 0.6) : visibility(p, uTime);
    #ifdef MEDIUM
    // (E01: less of the medium is hidden by it: it comes and goes, but there is more of it.)
    vis = 0.3 + 0.7 * vis;
    #endif
    float mistShare = colonySource(src) && uMist > 0.5 ? 0.3 : 1.0;
    // M2: air the cue is in shows wherever it is (the visibility field does
    // not hide it); the cue's own air shows only where the cue is. Without
    // the cue both are as before.
    alpha *= (fromCue ? 1.0 : mix(vis, 1.0, cueK)) * mistShare;
    if (fromCue) alpha *= cueK;
    #ifdef CUE_REVEAL
    // (Study 42d) Where the cue is, more of the air's own residue is seen: fuller, not another thing.
    #ifdef FINE
    // (Iteration 2: the cue is read by its colour's coherence and its strands' continuity (the visibility field gives
    // way to it above), with a little more light and a plume's breaks along it; not by a fuller glow.)
    float plumeF = 0.5 + 0.5 * sin(5.1 * p.x + 1.3 * sin(3.7 * p.z + 1.9 * uTime) - 1.7 * uTime) * sin(4.3 * p.z - 1.1 * p.x + 1.3 * uTime);
    alpha *= 1.0 + cueK * (0.4 + 0.6 * (plumeF - 0.5)) * (uMist > 0.5 ? 0.3 : 1.0);
    #else
    alpha *= 1.0 + ${CUE_REVEAL.fuller} * cueK;
    #endif
    #if defined(MEDIUM) && !defined(FINE)
    // E01: where the cue is, the medium is fuller still and broken as a plume is, in patches of about half a metre
    // passing with the air: the patches move, how much cue there is does not.
    float plume = 0.5 + 0.5 * sin(5.1 * p.x + 1.3 * sin(3.7 * p.z + 1.9 * uTime) - 1.7 * uTime) * sin(4.3 * p.z - 1.1 * p.x + 1.3 * uTime);
    // (Its fine traces carry it; its mist only a little, as a round puff of mist made fuller read as a glowing puff.)
    alpha *= 1.0 + cueK * (0.9 + 1.1 * (plume - 0.5)) * (uMist > 0.5 ? 0.3 : 1.0);
    #endif
    #endif
    // The cue is shown by fine grains only, streaked along their motion: mist
    // drawn with it made one soft blob of the whole cue. Its own release
    // points let out no mist.
    if (fromCue && uMist > 0.5) alpha = 0.0;
    // Fewer of them, each longer, so they read as filaments, not a mass.
    // (39b: fewer still at a front, so its traces are seen one by one, not as a glow.)
    #ifdef CUE_FRONT
    #if defined(CUE_FLOW)
    if (fromCue && fract(tone * 17.3) > 0.55) alpha = 0.0;
    #elif defined(CUE_FRONT_COLOR)
    if (fromCue && fract(tone * 17.3) > 0.3) alpha = 0.0;
    #else
    if (fromCue && fract(tone * 17.3) > 0.18) alpha = 0.0;
    #endif
    #else
    if (fromCue && fract(tone * 17.3) > 0.4) alpha = 0.0;
    #endif
    alpha *= 0.55 + 0.45 * fract(tone * 13.1);

    #ifdef FINE
    // (107L) A few of the ordinary air's passages drawn higher (the same air, lifted in the drawing only).
    if (uAirLift > 0.0 && uMist < 0.5 && !fromCue && fract(tone * 5.7) < 0.12) p.y += (0.6 + 0.8 * fract(tone * 3.1)) * uAirLift;
    #endif
    vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.0);
    float dist = c0.w;
    alpha *= exp(-${FOG} * ${FOG} * dist * dist);
    // Residue is seen in the middle distance; close to the camera it would
    // be large on screen and read as light streaks, so it goes.
    // (In a colony, where it moves slowly and its streaks are short, it may
    // come nearer.)
    // (M2: air the cue is in may come nearer, to a little over a unit.)
    #ifdef MEDIUM
    // E01: the medium is around the visitor: its fine traces, the medium's structure, come to within a metre or two;
    // its broad mist is its body only near and in the middle distance (far off, along the line of sight, it gathered
    // into a pale band at the horizon), and held above the eye it is lighter still (it veiled the sky).
    alpha *= uMist > 0.5
      ? smoothstep(0.8, 2.6, dist) * (1.0 - smoothstep(18.0, 32.0, dist)) * mix(1.0, 0.4, smoothstep(0.9, 1.4, p.y - airFloor(p.xz)))
      : smoothstep(1.2, 3.2, dist) * (1.0 - smoothstep(24.0, 40.0, dist));
    #else
    float nearIn = mix(inColony, 1.0, cueK);
    alpha *= uMist > 0.5
      ? smoothstep(mix(5.0, mix(3.0, 1.2, cueK), nearIn), mix(10.0, mix(6.5, 3.0, cueK), nearIn), dist) * (1.0 - smoothstep(30.0, 46.0, dist))
      : smoothstep(mix(4.0, mix(2.0, 0.8, cueK), nearIn), mix(9.0, mix(5.0, 2.2, cueK), nearIn), dist) * (1.0 - smoothstep(26.0, 42.0, dist));
    #endif
    #ifdef CUE_FLOW
    // (Study 42) Its threads come no nearer than about a metre and a half, and in fully only from three and a
    // half: nearer, a few of them crossed the whole view as long bars.
    if (fromCue) alpha *= smoothstep(1.4, 3.4, dist);
    #endif
    // (Study 42, 'flow': the cue's threads keep more of themselves against the sky, where the board shows them.)
    #ifdef CUE_FLOW
    alpha *= mix(1.0, fromCue ? 0.6 : 0.25, skyBehind(p));
    #elif defined(MEDIUM)
    // (E01: air held above the eye is part of the medium: its mist shows against the sky, where it is most
    // iridescent; its fine grains hardly, as against the pale sky they read as stars.)
    #ifdef FINE
    // (Iteration 2: against the sky its grains read as blurred points, coloured where a cue is: hardly any; mist a little.)
    alpha *= mix(1.0, uMist > 0.5 ? 0.25 : 0.06, skyBehind(p));
    #else
    alpha *= mix(1.0, uMist > 0.5 ? 0.35 : 0.3, skyBehind(p));
    #endif
    #elif defined(OVER)
    // (Study 42d, \`over\`: the sky kept nearly empty, as Explore means it: seen above the horizon with only sky
    // behind it, the air's residue as OVER.sky. Low air far off against the horizon, and the cue's air, as Explore's.)
    float above = smoothstep(0.02, 0.12, (p.y - cameraPosition.y) / max(dist, 0.1));
    alpha *= mix(1.0, mix(0.25, mix(${OVER.sky}, 0.25, cueK), above), skyBehind(p));
    #else
    alpha *= mix(1.0, 0.25, skyBehind(p));
    #endif
    // Drawn off screen without the scene's depth: the land hides residue here.
    alpha *= 1.0 - hiddenBy(p);
    // Released this frame: no motion to read yet.
    if (prev.w > age) alpha = 0.0;

    // Residue shows where the air runs. In slow air it lingers and would
    // pile up into a glow; there it fades (its density grows as its speed
    // falls, so this keeps the light even).
    vec3 vel = s.xyz - prev.xyz;
    float speed = length(vel) / max(uDelta, 1e-4);
    // In a colony slowing is the point, so there it fades only as the square
    // root of its speed: where the air slows the residue crowds, and the
    // slowed core is only a little denser than the air arriving, while its
    // streaks shorten into grains.
    float moving = max(clamp(speed / 0.08, 0.0, 1.0), max(front, flow));
    alpha *= mix(moving, sqrt(moving), inColony);
    // Residue caught circling in an eddy stays near where it was released.
    vec3 origin = sourcePlace(src, born);
    float carried = length(p.xz - origin.xz) / max(age * period * 0.075, 0.4);
    #ifndef MEDIUM
    if (!fromCue) alpha *= smoothstep(0.25, 0.6, carried);
    #endif
    // Wherever residue gathers more densely than a loose trace (an eddy, slow
    // air, overlapping traces), each grain gives less light, so no place can
    // glow beyond what a loose trace gives.
    float dens = texture2D(uDensity, p.xz / (2.0 * DENS_EXT) + 0.5).r;
    // (The ceiling does not rise with Wisp strength: dense places give the
    // same light at any strength; the slider only brightens loose residue.)
    // (A colony's filaments are dense by design: thin lines of many grains.
    // They may be denser before dimming; the on-screen ceiling still holds.)
    #ifdef FINE
    // (E01 iteration 2: the medium's threads, like a colony's filaments, are thin lines of many grains by design.)
    float ref = uDensityRef * ${COLONY_DENSITY};
    if (uMist < 0.5) alpha *= 1.5;
    #else
    float ref = uDensityRef * (colonySource(src) ? ${COLONY_DENSITY} : 1.0);
    #endif
    float capped = min(1.0, ref / (2.0 * uStrength) / max(dens, 1e-3));
    #ifdef CUE_FRONT
    // (39b: the cue's own air is one dense stream from where the film left, which this cap dimmed to almost
    // nothing; only its front shows, so it is not capped, and cannot pile up into a glow where it leaves.)
    if (fromCue) capped = 1.0;
    #endif
    alpha *= capped;

    // Its colour: the local stain of the air, shifting a little with the
    // angle it is seen at, like a thin film.
    vec3 dir = length(vel) > 1e-7 ? normalize(vel) : vec3(1.0, 0.0, 0.0);
    // (39b: combed along the front's heading as it passes.)
    dir = normalize(mix(dir, heading, front) + heading * 1e-3);
    vec3 view = normalize(cameraPosition - p);
    // Residue moving toward or away from the camera stacks along the line of
    // sight into a glow: let it go.
    // (Study 42, 'flow': not the cue's own, which is a few fine filaments: let go, a cue coming toward the visitor
    // was not seen at all.)
    #ifdef CUE_FLOW
    if (!fromCue)
    #endif
    alpha *= 1.0 - smoothstep(0.4, 0.75, abs(dot(view, dir)));
    float hue = fract(stainHue(p, uTime) + 0.12 * dot(view, dir) + 0.05 * fract(tone * 5.3));
    #if defined(MEDIUM) && defined(FINE)
    // E01 iteration 2: restrained in ordinary air (silver-blue, lavender, cool pearl, varying from strand to strand and
    // along each); its iridescence sparse and fine: narrow passages of colour along and across the strands (by thread
    // and age, turning with the view and toward the sun), only where the air's own stain rises.
    float sunwardF = max(0.0, dot(-view, normalize(vec3(-0.6, 0.42, -0.55))));
    float threadF = floor(fract(tone * 5.31) * 5.0);
    float bandF = fract(0.23 * threadF + 0.8 * age + 0.15 * dot(view, dir) + 0.1 * sunwardF);
    vec3 coolF = mix(vec3(0.76, 0.84, 0.99), vec3(0.84, 0.8, 0.99), 0.5 + 0.5 * sin(6.2832 * (0.37 * threadF + 0.5 * age)));
    coolF = mix(coolF, vec3(0.93, 0.93, 0.98), 0.3 * fract(tone * 3.3));
    float sparseF = smoothstep(0.55, 0.9, stain(p, uTime)) * smoothstep(0.2, 0.6, age);
    // (107J) Under Flourishing (uFlourAir) its own iridescent passages a little fuller and a little more frequent where
    // its stain rises: the same strands, more of their colour; never more air. Zero: as drawn.
    float flourA = pow(uFlourAir, 0.75);
    float sparseFF = clamp(sparseF + flourA * 0.5 * smoothstep(0.35, 0.8, stain(p, uTime)) * smoothstep(0.2, 0.6, age), 0.0, 1.0);
    vColor = mix(coolF, iridescentFine(bandF), 0.55 * sparseFF);
    vColor = mix(vec3(dot(vColor, vec3(0.2126, 0.7152, 0.0722))), vColor, 1.0 + 0.35 * flourA);
    // (107L) Neighbouring wisps sharing one slowly changing colour field (the air's own stain, drifting over the world).
    if (uAirShape.w > 0.0) vColor = mix(vColor, iridescentFine(0.5 * stain(p, uTime) + 0.03 * (p.x * 0.8 + p.z * 0.6) - 0.01 * uTime), 0.6 * uAirShape.w);
    #elif defined(MEDIUM)
    // E01: cloud iridescence, inherent to the medium: quiet almost everywhere (silver-blue, lavender, pearl); where
    // the air's own stain rises, soft passages through rose, pearl, mint and pale cyan; a little more colour and a
    // turn of hue toward the sun, as iridescence has.
    float sunward = max(0.0, dot(-view, normalize(vec3(-0.6, 0.42, -0.55))));
    vColor = mix(vec3(0.78, 0.83, 0.99), iridescent(hue + 0.1 * sunward), clamp(0.35 + 0.5 * stain(p, uTime) + 0.15 * sunward, 0.0, 1.0));
    // (107J) Under Flourishing its colour a little fuller.
    vColor = mix(vec3(dot(vColor, vec3(0.2126, 0.7152, 0.0722))), vColor, 1.0 + 0.35 * pow(uFlourAir, 0.75));
    #else
    vColor = mix(SILVER, palette(hue), 0.75 * stain(p, uTime));
    #endif
    // Near a colony, a passing tint of its own colours.
    vColor = mix(vColor, colonyHue(p, uTime), 0.6 * colonyTint(p, uTime));
    #ifdef CUE
    // The cue's own colour, by how far it has travelled: a pinker lilac as it
    // leaves, ice, then silver as it fades (MorphAir's, M1).
    vec3 cueCol = mix(vec3(0.765, 0.608, 0.875), vec3(0.565, 0.714, 0.925), smoothstep(0.0, 0.45, cueT));
    cueCol = mix(cueCol, vec3(0.70, 0.73, 0.85), smoothstep(0.45, 1.0, cueT));
    #ifdef CUE_FRONT
    // (39b: a pale, cool lift of the air's own colour, laid over the scene as the cue's part was (screened over
    // the pale ground the air's traces barely show), only as much as the front is there: streaks, not a colour.)
    #ifdef CUE_FRONT_COLOR
    // (Study 40b, cueFront 'color': the cue's own colours where it passes, by how far it has travelled (a
    // pinker lilac as it leaves, ice, silver as it fades: MorphAir's and M2's), turning with the angle each trace
    // is seen at, as a thin film's do, between rose and aqua.)
    float tv = cueFrontTravelled(p.xz);
    #ifdef CUE_FLOW
    // (Study 42: its own air by how far along it is; a need's warmer, rose lilac to lilac.)
    if (flow > front) tv = age;
    float needK = fromCue ? cueKind(src) : 0.0;
    vec3 cc = mix(mix(vec3(0.84, 0.62, 0.96), vec3(0.93, 0.64, 0.88), needK), mix(vec3(0.55, 0.8, 0.99), vec3(0.8, 0.68, 0.97), needK), smoothstep(0.0, 0.5, tv));
    #else
    vec3 cc = mix(vec3(0.84, 0.62, 0.96), vec3(0.55, 0.8, 0.99), smoothstep(0.0, 0.5, tv));
    #endif
    cc = mix(cc, vec3(0.78, 0.8, 0.93), smoothstep(0.5, 1.0, tv));
    float ir = 0.5 + 0.5 * sin(5.0 * dot(view, dir) + 6.2832 * fract(tone * 7.1));
    #ifdef CUE_FLOW
    // (Study 42: held back, on a pearl ground, so it is a tint and not a rainbow.)
    cc = mix(cc, vec3(0.9, 0.88, 0.97), 0.3);
    cc = mix(cc, mix(vec3(0.96, 0.7, 0.9), vec3(0.66, 0.9, 0.96), ir), 0.28);
    vColor = mix(vColor, cc, 0.75 * step(0.001, flow));
    #else
    cc = mix(cc, mix(vec3(0.96, 0.66, 0.9), vec3(0.6, 0.93, 0.96), ir), 0.4);
    vColor = mix(vColor, cc, 0.9 * max(front, flow));
    #endif
    #else
    vColor = mix(vColor, vec3(0.9, 0.93, 1.0), 0.5 * front);
    #endif
    vCue = max(front, flow);
    #else
    #ifdef CUE_REVEAL
    // (Study 42d) A release's colours as M2's (a pinker lilac as it leaves, ice, then silver as it fades); a need's
    // rose, to a rose lilac; turning a little with the angle each trace is seen at, as a thin film's do.
    vec3 relCol = mix(vec3(0.84, 0.62, 0.96), vec3(0.6, 0.8, 0.99), smoothstep(0.0, 0.5, cueT));
    vec3 needCol = mix(vec3(0.96, 0.62, 0.84), vec3(0.88, 0.64, 0.95), smoothstep(0.0, 0.5, cueT));
    cueCol = mix(mix(relCol, needCol, cueNeed), vec3(0.78, 0.8, 0.93), smoothstep(0.5, 1.0, cueT));
    float film = 0.5 + 0.5 * sin(5.0 * dot(view, dir) + 6.2832 * fract(tone * 7.1));
    cueCol = mix(cueCol, mix(vec3(0.96, 0.7, 0.9), vec3(0.66, 0.9, 0.96), film), 0.2);
    #if defined(MEDIUM) && defined(FINE)
    // E01 iteration 2: one coherent colour where the cue is, by its kind and its own progression (a need's rose to a
    // muted pink-violet; a release's lilac, ice-blue, then silver as it travels and fades), with fine passages through
    // it along the strands. Where cues overlap the stronger kind's colours hold (averaged, a rose and an ice went grey).
    float bandC = fract(0.23 * floor(fract(tone * 5.31) * 5.0) + 0.8 * age + 0.15 * dot(view, dir));
    vec3 needC = mix(vec3(0.95, 0.66, 0.84), vec3(0.84, 0.68, 0.94), 0.5 + 0.5 * sin(6.2832 * bandC));
    vec3 relC = mix(vec3(0.82, 0.7, 0.98), vec3(0.64, 0.84, 0.99), smoothstep(0.05, 0.5, cueT));
    relC = mix(relC, vec3(0.8, 0.83, 0.93), smoothstep(0.5, 1.0, cueT));
    relC = mix(relC, vec3(0.9, 0.9, 0.99), 0.15 * (0.5 + 0.5 * sin(6.2832 * bandC)));
    cueCol = mix(relC, needC, smoothstep(0.35, 0.65, cueNeed));
    #elif defined(MEDIUM)
    // E01: concentrated in the medium, with its own iridescent passages through it (a need's rose toward lavender, a
    // release's lilac toward ice and pale cyan): never one flat tint.
    float pass = 0.5 + 0.5 * sin(2.3 * dot(p.xz, vec2(0.8, 0.6)) + 1.7 * p.y + 0.6 * uTime + 6.2832 * fract(tone * 7.1));
    cueCol = mix(cueCol, mix(mix(vec3(0.84, 0.7, 0.99), vec3(0.66, 0.9, 0.99), pass), mix(vec3(0.98, 0.72, 0.88), vec3(0.86, 0.76, 0.99), pass), cueNeed), 0.55);
    #endif
    #endif
    vColor = mix(vColor, cueCol, 0.9 * cueK);
    // (Mist keeps the cue's colour, screened as the rest; only grains lay it over the scene.)
    vCue = uMist > 0.5 ? 0.0 : cueK;
    #ifdef CUE_REVEAL
    // (Study 42d: laid over with the rest, the mist's light where the cue is is the cue's part too, so its colours
    // show in the air's own mist, not only in a few grains.)
    vCue = cueK;
    #endif
    #endif
    #endif
    if (uDebug > 0.5) {
      // Only the colonies' incoming air, in mint: slowed grains brighter.
      alpha *= colonySource(src) ? 1.5 : 0.0;
      vColor = mix(vec3(0.5, 0.6, 0.75), vec3(0.45, 1.0, 0.8), 1.0 - moving);
    }

    // Size: fine grains, broad mist that grows as it ages. (M2: the cue's own
    // grains twice as wide, so they read at a middle distance.)
    float width = uMist > 0.5
      ? mix(0.3, 0.7, fract(tone * 3.7)) * (0.7 + 1.6 * age)
      : mix(0.035, 0.075, fract(tone * 3.7)) * (fromCue ? 2.0 : 1.0);
    #ifdef MEDIUM
    // (E01: the medium's fine traces a little wider, soft threads at the middle distance. Iteration 2: finer.)
    #ifdef FINE
    if (uMist < 0.5) width *= 0.85;
    #else
    if (uMist < 0.5) width *= 1.4;
    #endif
    #endif
    if (uMist > 0.5) {
      // A mist puff spans many cells of the density map, so the cap above
      // does not bound it: count the puffs overlapping this one (the mist's
      // share of the residue over its own footprint) and share a fixed
      // ceiling of light between them.
      vec2 uvc = p.xz / (2.0 * DENS_EXT) + 0.5;
      float o = 0.6 * width / (2.0 * DENS_EXT);
      float around = 0.2 * (texture2D(uDensity, uvc).r + texture2D(uDensity, uvc + vec2(o, 0.0)).r + texture2D(uDensity, uvc - vec2(o, 0.0)).r
        + texture2D(uDensity, uvc + vec2(0.0, o)).r + texture2D(uDensity, uvc - vec2(0.0, o)).r);
      float cells = 3.14159 * pow(width / (2.0 * DENS_EXT / ${DENSITY_RES}.0), 2.0) * 0.5;
      #if defined(FINE)
      float overlapping = ${FINE.mist} * around * cells;
      #elif defined(MEDIUM)
      float overlapping = ${MEDIUM.mist} * around * cells;
      #else
      float overlapping = ${WISPS.mist} * around * cells;
      #endif
      alpha = min(alpha, ${MIST_CEILING} / max(overlapping, 1.0));
    }
    // Grains streak along their motion, as in a long exposure.
    float stretch = uMist > 0.5
      #ifdef MEDIUM
      // (E01: drawn out along the air where the cue is, so its mist is a soft stream rather than round puffs.)
      ? mix(1.3, 2.0, fract(tone * 9.1)) * (1.0 + 1.4 * cueK)
      #else
      ? mix(1.3, 2.0, fract(tone * 9.1))
      #endif
      : 1.0 + (speed * mix(2.5, 5.0, fract(tone * 9.1)) * (fromCue ? 2.2 : 1.0)) / width;

    // Stretched along its motion on screen, as far as the motion shows.
    vec4 c1 = projectionMatrix * viewMatrix * vec4(p + dir * 0.2, 1.0);
    vec2 d = (c1.xy / c1.w - c0.xy / c0.w) * vec2(uAspect, 1.0);
    float shown = clamp(length(d) / (0.2 * uProj / max(dist, 0.1)), 0.0, 1.0);
    d = length(d) > 1e-6 ? normalize(d) : vec2(1.0, 0.0);
    // Steep on screen would read as rain: there it stays round.
    float steep = abs(d.y);
    shown *= 1.0 - smoothstep(0.55, 0.85, steep);
    #ifdef FINE
    // (Iteration 2: a grain moving steeply on screen was drawn round, so rising air showed as blurred points; it goes.)
    if (uMist < 0.5) alpha *= 1.0 - smoothstep(0.5, 0.8, steep);
    #endif
    float halfLen = width * mix(1.0, stretch, shown);
    // A streak spreads the same light over its length, never more.
    vAlphaScale = 1.0 / mix(1.0, halfLen / width, 0.7);
    #ifdef CUE_FRONT
    // (39b) At the front, fine short traces along its heading: combed air, not a haze of long streaks. Never
    // under about a pixel and a half of the buffer (fainter instead), so they do not shimmer as they move.
    if (front > 0.0) {
      float fw = mix(0.010, 0.016, fract(tone * 3.7));
      float fwd = max(fw, 3.0 * dist / (uProj * uViewH));
      width = mix(width, fwd, front);
      halfLen = mix(halfLen, max(mix(0.09, 0.18, fract(tone * 9.1)) * shown, fwd), front);
      vAlphaScale = mix(vAlphaScale, 0.9 * fw / fwd, front);
    }
    #endif
    #ifdef CUE_FLOW
    // (Study 42) Its own air as fine, long filaments drawn out along the way it goes, as smoke in a long exposure:
    // drawn as wide as the air's grains (twice, for the cue's), its slow air made short soft marks that ran together
    // into a haze near the ground. Never under about a pixel and a half of the buffer; long even end-on, a little.
    // (After the M5 direction board: short marks, many along each thread, so a thread is a winding line made of
    // them, not a few long straight ones; soft threads wider and fainter.)
    if (fromCue && flow > 0.0) {
      float fw = mix(0.007, 0.012, fract(tone * 3.7)) * mix(1.0, 2.4, soft);
      float fwd = max(fw, 3.0 * dist / (uProj * uViewH));
      width = fwd;
      halfLen = max(mix(0.07, 0.16, fract(tone * 9.1)) * max(shown, 0.4), fwd);
      vAlphaScale = mix(1.7, 0.75, soft) * fw / fwd;
    }
    #endif
    #ifdef FINE
    // (107L) Ordinary air drawn out along its own motion and wider (its light spread over its area, so the longer the
    // fainter: diluted, not brighter), and thinned for spaciousness. Mist and the cue's own air are left as they are.
    if (uMist < 0.5 && !fromCue && uAirShape.x + uAirShape.y + uAirShape.z > 0.0) {
      if (fract(tone * 13.37) < uAirShape.z) alpha = 0.0;
      halfLen *= 1.0 + uAirShape.x * shown;
      width *= 1.0 + 1.2 * uAirShape.y;
      vAlphaScale = (1.0 - 0.25 * uAirShape.y) / mix(1.0, halfLen / width, 0.7);
    }
    #endif
    vec2 n = vec2(-d.y, d.x);
    vec2 offset = (d * position.x * halfLen + n * position.y * width) * uProj;
    offset.x /= uAspect;
    gl_Position = c0 + vec4(offset, 0.0, 0.0);

    #ifdef MEDIUM
    alpha *= mine;
    #ifdef CUE_REVEAL
    if (uCueOnly > 0.5) alpha *= cueK;
    #endif
    #endif
    vAlpha = alpha * vAlphaScale * (1.0 + 0.8 * front);
    vQ = position.xy;
    vSeed = tone;
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uMist;
  uniform vec4 uAirShape;
  varying vec2 vQ;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSeed;
  #ifdef CUE
  varying float vCue;
  #endif
  void main() {
    if (vAlpha <= 0.001) discard;
    float r = length(vQ);
    // Mist has a soft, unsettled edge.
    float th = atan(vQ.y, vQ.x);
    float edge = 1.0 - uMist * 0.22 * (0.5 + 0.5 * sin(3.0 * th + vSeed * 40.0)) * (0.6 + 0.4 * sin(5.0 * th + vSeed * 17.0));
    float d = r / edge;
    if (d > 1.0) discard;
    // (107L: under the diffusion asked for in review, a gentler falloff to its edges.)
    float shape = exp(-d * d * mix(mix(3.0, 1.4, clamp(uAirShape.y, 0.0, 1.0)), 2.2, uMist)) * (1.0 - d * d);
    #ifdef CUE
    // The cue's part of this light, kept in alpha for the composite.
    gl_FragColor = vec4(vColor * vAlpha * shape, vCue * vAlpha * shape);
    #else
    gl_FragColor = vec4(vColor * vAlpha * shape, 1.0);
    #endif
  }
`

/**
 * Counts each grain into the density map, additively. (Study 39: shared between the four texels around it by
 * how near it is to each, as the map is read. Counted whole into the one texel it was in, a cell's count jumped
 * whenever a grain crossed into the next, and every grain dimmed by that count flickered with it.)
 */
const SPLAT_VERTEX = /* glsl */ `
  ${LOOK_GLSL}
  attribute vec2 aRef;
  varying float vWeight;
  void main() {
    vec4 s = texture2D(uPositions, aRef);
    vec4 a = texture2D(uTraitsA, aRef);
    float src = a.x;
    float period = sourcePeriod(src) * (0.9 + 0.2 * fract(a.w * 7.7));
    float born = uTime - s.w * period;
    vWeight = presence(src, s.w, born);
    gl_Position = vec4(s.xz / DENS_EXT, 0.0, 1.0);
    gl_PointSize = 2.0;
  }
`

const SPLAT_FRAGMENT = /* glsl */ `
  varying float vWeight;
  void main() {
    // This texel's share: by how far its centre is from the grain (in texels, under 1 across the two covered).
    vec2 o = abs(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vWeight * max(0.0, 1.0 - o.x) * max(0.0, 1.0 - o.y), 0.0, 0.0, 1.0);
  }
`

function airUniforms() {
  return {
    uTime: { value: 0 },
    uDrift: { value: 0.5 },
    uFlourAir: { value: 0 },
    uAirShape: AIR_SHAPE,
    uAirLift: AIR_LIFT,
    uCurl: { value: 0.5 },
    uFloor: { value: null },
    uFloorMin: { value: 0 },
    uFloorSpan: { value: 1 },
    uFieldSize: { value: 26 },
    uWaterY: { value: 0 },
    ...colonyAirUniforms(),
  }
}

function setAir(u, { t, drift, curl, floor, floorTexture, colonyData, colony }) {
  u.uTime.value = t
  // (107J) Flourishing's strength in the air's colour. Disabled by default (in review it did not visibly improve the
  // experience); on for review with window.__flourishReview.wind = true.
  if (u.uFlourAir) u.uFlourAir.value = window.__flourishReview?.wind === true ? WORLD_ZONE.uWZe.value.x : 0
  // (107L) The air's morphology under Flourishing, if a level is asked for in review.
  const shapeLv = AIR_SHAPE_LEVELS[window.__flourishReview?.airShape ?? 0]
  const sk = shapeLv ? Math.min(1, (WORLD_ZONE.uWZe.value.x / 0.55) ** 0.75) : 0
  if (shapeLv) AIR_SHAPE.value.set(...shapeLv.s.map((v) => v * sk))
  else AIR_SHAPE.value.set(0, 0, 0, 0)
  AIR_LIFT.value = shapeLv ? shapeLv.lift * sk : 0
  if (u.uAirShape && u.uAirShape !== AIR_SHAPE) u.uAirShape.value.copy(AIR_SHAPE.value)
  if (u.uAirLift && u.uAirLift !== AIR_LIFT) u.uAirLift.value = AIR_LIFT.value
  u.uDrift.value = drift
  u.uCurl.value = curl
  u.uFloor.value = floorTexture
  u.uFloorMin.value = floor.min
  u.uFloorSpan.value = floor.max - floor.min
  u.uWaterY.value = floor.waterY
  // The floor's own extent: 26 units, or a wider world's (the Habitat's D).
  u.uFieldSize.value = floor.size ?? 26
  setColonyAir(u, colonyData, colony)
}

const clearColor = new THREE.Color()

/** The cue's uniforms (M2), on each of the wisps' materials. */
function cueUniforms() {
  return {
    uCueSlot: { value: Array.from({ length: WISP_CUE.slots }, () => new THREE.Vector4()) },
    // (Study 42, 'flow': what each slot's event is.)
    uCueSlotKind: { value: new Float32Array(WISP_CUE.slots) },
    uCuePuff: { value: Array.from({ length: WISP_CUE.puffs }, () => new THREE.Vector4()) },
    uCueTravelled: { value: new Float32Array(WISP_CUE.puffs) },
    uCueRef: { value: WISP_CUE.ref },
    // The commons' clock and carriage (lib/morph.js MORPH), for the cue's own air.
    uCueTime: { value: 0 },
    uCueCarry: { value: 0.9 },
    uCueHeight: { value: 0.5 },
    // Whether the colonies' incoming filaments take the cue's colour (M2: 1).
    // They follow the visitor's nearest colonies, so in M3 (0) they do not:
    // the cue's colour is then the same wherever the visitor stands.
    uCueFilaments: { value: 1 },
  }
}

/**
 * The cue near the visitor, for the wisps (M2): its strongest puffs within
 * `near`, and the places films came away from within the last `recent` s,
 * one slot per resident, kept while the cue is still leaving there (how
 * much: the simulated cue at that place now). Read from the commons; it
 * changes nothing there.
 */
function cueNear(commons, at, slots, global = false, phi = 1) {
  const K = commons.K
  // (Study 39b) How much cue is leaving a place, between the commons' last two steps (`phi`), as its puffs are
  // drawn: taken at each step only, every grain of a release point brightened or dimmed ten times a second.
  const leaving = (x, z) => Math.min(1, (commons.cueAt(x, z, commons.n - 1) * (1 - phi) + commons.cueAt(x, z, commons.n) * phi) / 0.003)
  // M3 (`global`): what is drawn does not depend on where the visitor stands,
  // only on what the cue is doing: the strongest puffs and the most active
  // release sites anywhere in sight (WISP_CUE.visible), not the nearest. (In
  // M2, choosing the nearest made colour appear as the visitor approached,
  // which could read as the visitor's own doing.)
  const reach = global ? WISP_CUE.visible : WISP_CUE.near
  const puffs = []
  for (const q of commons.drawn(phi)) {
    const d = Math.hypot(q.x - at[0], q.z - at[1])
    if (d < reach + q.r) puffs.push(q)
  }
  puffs.sort((a, b) => b.s - a.s)
  puffs.length = Math.min(puffs.length, WISP_CUE.puffs)
  // (Study 42, 'flow': its slots are kept by cueFlowSlots.)
  if (!slots) return puffs
  const since = commons.n - WISP_CUE.recent / K.step
  const latest = new Map()
  for (let i = commons.releases.length - 1; i >= 0; i--) {
    const e = commons.releases[i]
    if (e.n < since) break
    const key = e.colony + ':' + e.resident
    if (!latest.has(key) && Math.hypot(e.x - at[0], e.z - at[1]) < reach) latest.set(key, e)
  }
  // Keep each slot with its resident while it is still letting cue out; fill free ones nearest first.
  const now = commons.n
  for (const slot of slots) {
    if (!slot.key) continue
    const e = latest.get(slot.key)
    if (e) {
      slot.x = e.x
      slot.z = e.z
      latest.delete(slot.key)
    }
    slot.w = leaving(slot.x, slot.z)
    if (slot.w < 0.01) slot.key = null
  }
  const free = slots.filter((s) => !s.key)
  // Nearest first (M2), or (M3) most cue leaving there now first.
  const strength = (e) => commons.cueAt(e.x, e.z, now)
  const waiting = [...latest.entries()].sort(global ? (a, b) => strength(b[1]) - strength(a[1]) : (a, b) => Math.hypot(a[1].x - at[0], a[1].z - at[1]) - Math.hypot(b[1].x - at[0], b[1].z - at[1]))
  for (const slot of free) {
    const next = waiting.shift()
    if (!next) {
      slot.w = 0
      continue
    }
    const [key, e] = next
    slot.key = key
    slot.x = e.x
    slot.z = e.z
    slot.w = leaving(e.x, e.z)
  }
  return puffs
}

/**
 * Study 42 (`cueFront: 'flow'`): the slots go to the events that matter most in sight now, needs and releases
 * alike, each kept with its resident while it goes on (a need's next breath, a release's next film), as much as
 * its event's `show`, fading over CUE_FLOW.hold after the last; a slot whose event has faded keeps its place
 * CUE_FLOW.cool s more. Between the commons' steps (`phi`), so nothing steps ten times a second.
 */
function cueFlowSlots(commons, at, slots, phi = 1) {
  const K = commons.K
  const now = commons.n - 1 + phi
  const latest = new Map()
  const read = (list, kind, recent, show) => {
    const since = commons.n - recent / K.step
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i]
      if (e.n < since) break
      const key = kind + ':' + e.colony + ':' + e.resident
      if (!latest.has(key) && Math.hypot(e.x - at[0], e.z - at[1]) < WISP_CUE.visible) latest.set(key, { key, kind, x: e.x, z: e.z, n: e.n, show: show ?? e.show ?? 0.6 })
    }
  }
  read(commons.releases, 0, CUE_FLOW.recent.release, CUE_FLOW.show.release)
  read(commons.needs ?? [], 1, CUE_FLOW.recent.need, null)
  // (A need's later calls are fainter in the commons, but still a need: drawn at least about half as strongly.)
  const weight = (e) => (e.kind === 1 ? 0.45 + 0.55 * e.show : e.show) * Math.exp(-Math.max(0, now - e.n) * K.step / CUE_FLOW.hold[e.kind])
  for (const slot of slots) {
    if (!slot.key) continue
    const e = latest.get(slot.key)
    if (e) {
      slot.x = e.x
      slot.z = e.z
      slot.kind = e.kind
      slot.w = weight(e)
      slot.until = now + CUE_FLOW.cool / K.step
      latest.delete(slot.key)
    } else slot.w *= 0.97
    if (slot.w < 0.02 && now >= (slot.until ?? 0)) {
      slot.key = null
      slot.w = 0
    }
  }
  const waiting = [...latest.values()].sort((a, b) => weight(b) - weight(a))
  for (const slot of slots) {
    if (slot.key || now < (slot.until ?? 0)) continue
    const e = waiting.shift()
    if (!e) break
    slot.key = e.key
    slot.x = e.x
    slot.z = e.z
    slot.kind = e.kind
    slot.w = weight(e)
    slot.until = now + CUE_FLOW.cool / K.step
  }
}

/** The regions shown at a Wisps amount (0..1): none at 0, 4 at 0.5, all 5 at 1. */
const regionsShown = (amount) => (amount <= 0 ? 0 : Math.min(WISPS.regions, Math.round(2 + amount * 3)))

/**
 * The wisps: residue carried by the air in a few loose regions, from the
 * same field as the dust. `time` is the air's own clock and `floor` its floor
 * (AmbientAir).
 */
export default function AirWisps({ floor, floorTexture, time, drift, curl, amount, strength, colonyData, colony, debug, cue = null, colonyRef = null, cueGlobal = false, cueFront = false, over = false, medium = false, cueGrains = false, cueVeil = false }) {
  // M2 (`cue`, the commons): the cue drawn in the wisps; `colonyRef`, the
  // visitor's nearest colonies (AmbientAir's, following), so the colonies'
  // incoming air is drawn where the visitor is.
  const cueOn = !!cue
  // E01 iterations 5 and 6 (`cueVeil` 'refined', e01e; 'lifted', e01f, suspended; 'stretched', e01g, drawn out along
  // the wind): the folds of CUE_FOLD.
  const folded = cueVeil === 'refined' || cueVeil === 'lifted' || cueVeil === 'stretched'
  // (Study 42d: 'reveal' is not a front: the cue only in the residue there is, CUE_REVEAL.)
  const reveal = cueOn && cueFront === 'reveal'
  const fronted = !!cueFront && !reveal
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  // Each grain's constants: its release point, phase, kind and tone; and
  // its release offset and wander.
  const traits = useMemo(() => {
    const random = mulberry32(7307)
    const A = new Float32Array(COUNT * 4)
    const B = new Float32Array(COUNT * 4)
    const mist = []
    const grains = []
    let src = 0
    for (let i = 0; i < COUNT; i++) {
      // Grains are dealt to release points in blocks (a colony's are larger);
      // the few left over belong to none and are never shown.
      while (src < SOURCE_GRAINS.length && i >= SOURCE_GRAINS[src][0] + SOURCE_GRAINS[src][1]) src++
      const [first, count] = SOURCE_GRAINS[Math.min(src, SOURCE_GRAINS.length - 1)]
      const isMist = random() < (medium === 'fine' ? FINE.mist : medium ? MEDIUM.mist : WISPS.mist)
      A[i * 4] = src < SOURCE_GRAINS.length ? src : 999
      A[i * 4 + 1] = (i - first + random()) / count
      A[i * 4 + 2] = isMist ? 1 : 0
      A[i * 4 + 3] = random()
      // A release offset within a disc, denser toward its middle.
      const ang = random() * Math.PI * 2
      const rad = Math.sqrt(random()) * (0.4 + 0.6 * random())
      B[i * 4] = Math.cos(ang) * rad
      B[i * 4 + 1] = Math.sin(ang) * rad
      B[i * 4 + 2] = random() - 0.5
      B[i * 4 + 3] = random() * Math.PI * 2
      ;(isMist ? mist : grains).push(i)
    }
    const texture = (data) => {
      const t = new THREE.DataTexture(data, X, Y, THREE.RGBAFormat, THREE.FloatType)
      t.needsUpdate = true
      return t
    }
    return { A: texture(A), B: texture(B), mist, grains }
  }, [medium])

  // The simulation, warmed up so the air is already moving on the first
  // frame. Rebuilt for a new landform only; the controls are uniforms.
  const sim = useMemo(() => {
    const gpu = new GPUComputationRenderer(X, Y, gl)
    const start = gpu.createTexture()
    const d = start.image.data
    for (let i = 0; i < COUNT; i++) {
      d[i * 4 + 1] = -100 // out of sight until its first release
      d[i * 4 + 3] = 1
    }
    const variable = gpu.addVariable('texturePosition', SIMULATE, start)
    gpu.setVariableDependencies(variable, [variable])
    if (cueOn) variable.material.defines = { ...variable.material.defines, CUE: '', ...(cueFront === 'flow' ? { CUE_FLOW: '' } : {}) }
    if (medium) variable.material.defines = { ...variable.material.defines, MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}) }
    variable.material.uniforms = {
      ...variable.material.uniforms,
      ...airUniforms(),
      ...(cueOn ? cueUniforms() : {}),
      // Residue bends round and slows among a colony's forms; only some of it
      // rises (airRiseGain): a little, so it does not pool at their tops.
      uColonyRise: { value: 0.25 },
      uDelta: { value: 0 },
      uTraitsA: { value: traits.A },
      uTraitsB: { value: traits.B },
    }
    const error = gpu.init()
    if (error) {
      console.warn('Wisps disabled:', error)
      return null
    }
    const u = variable.material.uniforms
    for (let t = -WISPS.warmup; t < 0; t += WISPS.warmupStep) {
      setAir(u, { t, drift: 0.5, curl: 0.5, floor, floorTexture, colonyData: null, colony: 0 })
      u.uDelta.value = WISPS.warmupStep
      gpu.compute()
    }
    return { gpu, variable }
  }, [gl, traits, floor, floorTexture, cueOn, cueFront, medium])
  useEffect(() => () => sim?.gpu.dispose(), [sim])
  const meshes = useMemo(() => {
    const quad = new THREE.PlaneGeometry(2, 2)
    const make = (list, mist) => {
      const ref = new Float32Array(list.length * 2)
      list.forEach((i, k) => {
        ref[k * 2] = ((i % X) + 0.5) / X
        ref[k * 2 + 1] = (Math.floor(i / X) + 0.5) / Y
      })
      const geo = new THREE.InstancedBufferGeometry()
      geo.index = quad.index
      geo.setAttribute('position', quad.attributes.position)
      geo.setAttribute('aRef', new THREE.InstancedBufferAttribute(ref, 2))
      geo.instanceCount = list.length
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 40)
      const material = new THREE.ShaderMaterial({
        defines: {
          ...(cueOn ? { CUE: '', ...(fronted ? { CUE_FRONT: '' } : {}), ...(reveal ? { CUE_REVEAL: '' } : {}), ...(cueFront === 'color' || cueFront === 'flow' ? { CUE_FRONT_COLOR: '' } : {}), ...(cueFront === 'flow' ? { CUE_FLOW: '' } : {}) } : {}),
          // (Study 42d: laid over the scene, the residue's dimming against the sky is its own.)
          ...(over ? { OVER: '' } : {}),
          ...(medium ? { MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}) } : {}),
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        // (M2: the cue's part is summed in alpha too.)
        blending: cueOn ? THREE.CustomBlending : THREE.AdditiveBlending,
        ...(cueOn ? { blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } : {}),
        uniforms: {
          ...airUniforms(),
          ...(cueOn ? cueUniforms() : {}),
          ...(cueOn && fronted ? { uCueDir: { value: Array.from({ length: WISP_CUE.puffs }, () => new THREE.Vector3(1, 0, 0)) }, uCueFrontRef: { value: cueFront === 'flow' ? CUE_FLOW.ref : CUE_FRONT.ref } } : {}),
          ...(reveal ? { uCueKind: { value: new Float32Array(WISP_CUE.puffs) } } : {}),
          uPositions: { value: null },
          uPrevious: { value: null },
          uTraitsA: { value: traits.A },
          uTraitsB: { value: traits.B },
          uAspect: { value: 1 },
          uActive: { value: 3 },
          uStrength: { value: 0.5 },
          uMist: { value: mist ? 1 : 0 },
          uProj: { value: 1 },
          uDelta: { value: 1 / 60 },
          uDensity: { value: null },
          uDensityRef: { value: DENSITY_REF },
          uDebug: { value: debug ? 1 : 0 },
          uViewH: { value: 540 },
          uLayer: { value: new THREE.Vector3(0, ...(medium === 'fine' ? FINE.split : MEDIUM.split)) },
          uCueOnly: { value: 0 },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      })
      return new THREE.Mesh(geo, material)
    }
    return [make(traits.mist, true), make(traits.grains, false)]
  }, [traits, debug, cueOn, cueFront, fronted, reveal, over, medium])

  // The residue's own buffer, and the quad that lays it over the scene.
  const layer = useMemo(() => {
    const scene = new THREE.Scene()
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        // Screen, not add: over dark air the same, over a bright membrane
        // less and less, so the residue never clips what it lies over.
        // (Study 42d, `over`: all of it laid over as pale air instead, premultiplied: OVER.)
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: over ? THREE.OneFactor : THREE.OneMinusDstColorFactor,
        blendDst: over ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
        defines: { ...(over && cueOn ? { CUE: '' } : {}), ...(medium ? { MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}) } : {}), ...(cueGrains || cueVeil ? { CUEGRAIN: '' } : {}) },
        uniforms: { uLight: { value: target.texture }, uPart: { value: 0 }, uOver: { value: overOf(cueFront) } },
        vertexShader: COMPOSITE_VERTEX,
        fragmentShader: over ? COMPOSITE_OVER_FRAGMENT : cueOn ? COMPOSITE_CUE_FRAGMENT : COMPOSITE_FRAGMENT,
      }),
    )
    quad.frustumCulled = false
    // M2: the cue's part, laid over the scene (premultiplied) after the rest is screened. (`over`: in the one.)
    const laid = cueOn && !over
      ? new THREE.Mesh(
          quad.geometry,
          new THREE.ShaderMaterial({
            transparent: true,
            depthTest: false,
            depthWrite: false,
            blending: THREE.CustomBlending,
            blendEquation: THREE.AddEquation,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: { uLight: { value: target.texture }, uPart: { value: 1 }, uOver: { value: overOf(cueFront) } },
            vertexShader: COMPOSITE_VERTEX,
            fragmentShader: COMPOSITE_CUE_FRAGMENT,
          }),
        )
      : null
    if (laid) laid.frustumCulled = false
    // E01 (medium): the far layer's own buffer, laid under the forms by its own quad (the near one is laid over them).
    const farTarget = medium ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }) : null
    const farQuad = medium ? new THREE.Mesh(quad.geometry, quad.material.clone()) : null
    if (farQuad) {
      farQuad.material.uniforms.uLight = { value: farTarget.texture }
      farQuad.frustumCulled = false
    }
    return { scene, target, quad, over: laid, farTarget, farQuad }
  }, [cueOn, cueFront, over, medium, cueGrains, cueVeil])
  // E01 iteration 4 (`cueVeil`): the cue as folds in a continuous medium (CUE_VEIL), one pass over the screen into the
  // medium's buffers.
  const veilMesh = useMemo(() => {
    if (!cueVeil || !reveal || !medium) return null
    const material = new THREE.ShaderMaterial({
      defines: { CUE: '', CUE_REVEAL: '', MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}), ...(cueVeil === 'lifted' || cueVeil === 'stretched' ? { FOLD_LIFT: '' } : {}), ...(cueVeil === 'stretched' ? { FOLD_WIND: '' } : {}) },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      uniforms: {
        ...airUniforms(),
        ...cueUniforms(),
        uCueKind: { value: new Float32Array(WISP_CUE.puffs) },
        uCueId: { value: new Float32Array(WISP_CUE.puffs) },
        uLayer: { value: new THREE.Vector3(0, ...(medium === 'fine' ? FINE.split : MEDIUM.split)) },
        uProjInv: { value: new THREE.Matrix4() },
        uCamWorld: { value: new THREE.Matrix4() },
        // (Iteration 5, 'refined': the scene's depth, and where the medium's folds have been carried.)
        ...(folded ? { uDepth: { value: null }, uDepthTexel: { value: new THREE.Vector2(1, 1) }, uDepthOn: { value: 0 }, uFoldShift: { value: new THREE.Vector2() }, uCueCrowd: { value: new Float32Array(WISP_CUE.puffs).fill(1) } } : {}),
      },
      vertexShader: COMPOSITE_VERTEX,
      fragmentShader: folded ? CUE_FOLD_FRAGMENT : CUE_VEIL_FRAGMENT,
    })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    mesh.frustumCulled = false
    return mesh
  }, [cueVeil, reveal, medium])
  useEffect(() => {
    if (!veilMesh) return
    layer.scene.add(veilMesh)
    return () => {
      layer.scene.remove(veilMesh)
      veilMesh.geometry.dispose()
      veilMesh.material.dispose()
    }
  }, [layer, veilMesh])
  // (Iteration 4) Each puff keeps its slot while it is among those given (by id); a new one takes a free slot. Sorted
  // afresh each frame, every puff moved a slot whenever a stronger one appeared, and all that was drawn by slot jumped.
  const slotIds = useMemo(() => new Array(WISP_CUE.puffs).fill(null), [])
  // (Iteration 5, 'refined') Where the medium's folds have been carried (the cue's own drift), and the puffs' places
  // last frame, to measure it by.
  const fold = useMemo(() => ({ shift: new THREE.Vector2(), was: new Map() }), [])
  // (Iteration 5, 'refined') The layer is drawn where the scene's solid forms have been drawn and their depth is
  // known: from a hook drawn just before the far layer is laid under the membranes. Its folds then stop at the
  // nearest form along each ray, instead of being laid over a form in front of them.
  const depthCopy = useMemo(() => {
    if (!veilMesh || !folded) return null
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
    const hook = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }))
    hook.frustumCulled = false
    return { hook, target: null, stencil: true, checked: false, failed: false, draw: null }
  }, [veilMesh, cueVeil])
  useEffect(() => {
    if (!depthCopy) return
    const vm = veilMesh.material.uniforms
    depthCopy.hook.onBeforeRender = (renderer, scene, cam) => {
      const draw = depthCopy.draw
      if (!draw || cam !== camera) return
      depthCopy.draw = null
      vm.uDepthOn.value = copyDepth(renderer, depthCopy) ? 1 : 0
      vm.uDepth.value = depthCopy.target ? depthCopy.target.depthTexture : null
      if (depthCopy.target) vm.uDepthTexel.value.set(1 / depthCopy.target.width, 1 / depthCopy.target.height)
      draw()
    }
    return () => {
      depthCopy.hook.onBeforeRender = () => {}
      depthCopy.hook.geometry.dispose()
      depthCopy.hook.material.dispose()
      depthCopy.target?.dispose()
    }
  }, [depthCopy, veilMesh, camera])
  // E01 iteration 3 (`cueGrains`): the cue's own air, placed by its puffs (CUE_GRAIN). Drawn into the same buffers as
  // the medium, so it is laid over the scene with it.
  const cueMesh = useMemo(() => {
    if (!cueGrains || !reveal || !medium) return null
    const quad = new THREE.PlaneGeometry(2, 2)
    const n = WISP_CUE.puffs * CUE_GRAIN.perPuff
    const random = mulberry32(9311)
    const seed = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      seed[i * 4] = i % WISP_CUE.puffs
      seed[i * 4 + 1] = random()
      seed[i * 4 + 2] = random()
      seed[i * 4 + 3] = random()
    }
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = quad.index
    geo.setAttribute('position', quad.attributes.position)
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4))
    geo.instanceCount = n
    const material = new THREE.ShaderMaterial({
      defines: { CUE: '', CUE_REVEAL: '', OVER: '', MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}) },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      uniforms: {
        ...airUniforms(),
        ...cueUniforms(),
        uCueKind: { value: new Float32Array(WISP_CUE.puffs) },
        uCueHead: { value: Array.from({ length: WISP_CUE.puffs }, () => new THREE.Vector2(1, 0)) },
        uLayer: { value: new THREE.Vector3(0, ...(medium === 'fine' ? FINE.split : MEDIUM.split)) },
        uAspect: { value: 1 },
        uProj: { value: 1 },
        uViewH: { value: 540 },
        uMist: { value: 0 },
      },
      vertexShader: CUE_GRAIN_VERTEX,
      fragmentShader: FRAGMENT,
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    return mesh
  }, [cueGrains, reveal, medium])
  useEffect(() => {
    if (!cueMesh) return
    layer.scene.add(cueMesh)
    return () => {
      layer.scene.remove(cueMesh)
      cueMesh.geometry.dispose()
      cueMesh.material.dispose()
    }
  }, [layer, cueMesh])
  // The meshes join the residue's own scene here, not in the memo above: a
  // memo may run twice, and moving them twice leaves the kept scene empty.
  useEffect(() => {
    for (const m of meshes) {
      m.frustumCulled = false
      layer.scene.add(m)
    }
    return () => {
      for (const m of meshes) layer.scene.remove(m)
    }
  }, [layer, meshes])
  useEffect(
    () => () => {
      layer.target.dispose()
      layer.quad.geometry.dispose()
      layer.quad.material.dispose()
      layer.over?.material.dispose()
      layer.farTarget?.dispose()
      layer.farQuad?.material.dispose()
    },
    [layer],
  )

  const density = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(DENSITY_RES, DENSITY_RES, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    })
    const ref = new Float32Array(COUNT * 2)
    for (let i = 0; i < COUNT; i++) {
      ref[i * 2] = ((i % X) + 0.5) / X
      ref[i * 2 + 1] = (Math.floor(i / X) + 0.5) / Y
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('aRef', new THREE.BufferAttribute(ref, 2))
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
    const material = new THREE.ShaderMaterial({
      defines: { ...(cueOn ? { CUE: '', ...(cueFront === 'flow' ? { CUE_FLOW: '' } : {}) } : {}), ...(medium ? { MEDIUM: '', ...(medium === 'fine' ? { FINE: '' } : {}) } : {}) },
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        ...airUniforms(),
        ...(cueOn ? cueUniforms() : {}),
        uPositions: { value: null },
        uPrevious: { value: null },
        uTraitsA: { value: traits.A },
        uTraitsB: { value: traits.B },
        uAspect: { value: 1 },
        uActive: { value: 3 },
        uStrength: { value: 0.5 },
        uDelta: { value: 1 / 60 },
        uDensity: { value: null },
        uDensityRef: { value: DENSITY_REF },
      },
      vertexShader: SPLAT_VERTEX,
      fragmentShader: SPLAT_FRAGMENT,
    })
    const points = new THREE.Points(geo, material)
    points.frustumCulled = false
    const scene = new THREE.Scene()
    scene.add(points)
    return { target, scene, points, camera: new THREE.Camera() }
  }, [traits, cueOn, cueFront, medium])
  useEffect(
    () => () => {
      density.target.dispose()
      density.points.geometry.dispose()
      density.points.material.dispose()
    },
    [density],
  )
  useEffect(
    () => () => {
      for (const m of meshes) {
        m.geometry.dispose()
        m.material.dispose()
      }
    },
    [meshes],
  )

  // M2: the slots' places and how much cue leaves there, kept between frames.
  const slots = useMemo(() => Array.from({ length: WISP_CUE.slots }, () => ({ key: null, x: 0, z: 0, w: 0 })), [])
  useFrame((_, delta) => {
    if (!sim) return
    const dt = Math.min(delta, 0.05)
    const state = { t: time.current, drift, curl, floor, floorTexture, colonyData: colonyRef?.current?.data ?? colonyData, colony }
    const u = sim.variable.material.uniforms
    setAir(u, state)
    const active = medium ? WISPS.regions : regionsShown(amount)
    if (cueOn) {
      // (Study 39) Its puffs drawn between their last two steps, by how far the world is toward its next (the
      // lifecycles that step it set it), as the residents and films are: drawn at each step only (0.1 s apart),
      // the cue's air moved on in ten jumps a second.
      const phi = cue.frac ?? 0
      const flowing = cueFront === 'flow'
      const puffs = cueNear(cue, [camera.position.x, camera.position.z], flowing || reveal ? null : slots, cueGlobal || reveal, phi)
      if (flowing) cueFlowSlots(cue, [camera.position.x, camera.position.z], slots, phi)
      const K = cue.K
      const k1 = (cue.n % K.ring + K.ring) % K.ring
      // (Iteration 4: in stable slots, by id.)
      if (cueVeil) {
        const byId = new Map(puffs.map((q) => [q.p.id, q]))
        for (let k = 0; k < slotIds.length; k++) if (slotIds[k] !== null && !byId.has(slotIds[k])) slotIds[k] = null
        const held = new Set(slotIds)
        for (const q of puffs) {
          if (held.has(q.p.id)) continue
          const free = slotIds.indexOf(null)
          if (free < 0) break
          slotIds[free] = q.p.id
        }
        puffs.length = 0
        for (let k = 0; k < slotIds.length; k++) puffs.push(slotIds[k] === null ? null : byId.get(slotIds[k]))
      }
      // (Iteration 5, 'refined') The folds move as the cue near the visitor moves: its puffs' steps since the last
      // frame, by strength and nearness. (A jump, as when the world is stepped at once, is not a drift.)
      if (veilMesh && folded) {
        let sx = 0
        let sz = 0
        let sw = 0
        const ex = camera.position.x
        const ez = camera.position.z
        for (const q of puffs) {
          const was = q && fold.was.get(q.p.id)
          if (!was) continue
          const dx = q.x - was[0]
          const dz = q.z - was[1]
          if (dx * dx + dz * dz > 0.25) continue
          const wt = q.s * Math.exp(-((q.x - ex) ** 2 + (q.z - ez) ** 2) / 400)
          sx += dx * wt
          sz += dz * wt
          sw += wt
        }
        fold.was.clear()
        for (const q of puffs) if (q) fold.was.set(q.p.id, [q.x, q.z])
        if (sw > 0) fold.shift.set(fold.shift.x + sx / sw, fold.shift.y + sz / sw)
        veilMesh.material.uniforms.uFoldShift.value.copy(fold.shift)
      }
      // (Iteration 5, 'refined') A new puff is drawn rising over its first second and a half, and with all the puffs
      // given, the weakest at nothing: born at full strength, or put out by a stronger one, a puff appeared or went at
      // once, and its neighbours' crowding with it (the whole cue there brightened or dimmed in a frame).
      const given = puffs.filter(Boolean)
      const floorS = folded && given.length >= WISP_CUE.puffs ? Math.min(...given.map((q) => q.s)) : 0
      const drawn = puffs.map((q) => {
        if (!q) return null
        // (Already between its last two steps: commons.drawn.) (39b) Its heading: where the air has taken it over
        // its last second (or since it left).
        const p = q.p
        const kb = ((Math.max(p.born, cue.n - 1 - CUE_FRONT.heading) % K.ring) + K.ring) % K.ring
        const hx = p.xs[k1] - p.xs[kb]
        const hz = p.zs[k1] - p.zs[kb]
        const hl = Math.hypot(hx, hz)
        const rise = Math.min(1, q.age / 1.5)
        const s = folded ? Math.max(0, q.s - floorS) * rise * rise * (3 - 2 * rise) : q.s
        return [q.x, q.z, q.r, s, q.age, hl > 1e-6 ? hx / hl : 1, hl > 1e-6 ? hz / hl : 0, p.kind === 'need' ? 1 : 0, p.id]
      })
      // (Iteration 5, 'refined') Overlapping puffs scaled toward their summed cue saturated once, as at each one's centre
      // (halfway, on a log scale: the square root of the share).
      if (veilMesh && folded) {
        const crowd = veilMesh.material.uniforms.uCueCrowd.value
        for (let k = 0; k < drawn.length; k++) {
          const a = drawn[k]
          crowd[k] = 1
          if (!a) continue
          let sum = 0
          let each = 0
          for (const b of drawn) {
            if (!b) continue
            const g = Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (b[2] * b[2]))
            sum += b[3] * g
            each += 1 - Math.exp((-b[3] * g) / WISP_CUE.ref)
          }
          if (each > 1e-6) crowd[k] = Math.sqrt(Math.min(1, (1 - Math.exp(-sum / WISP_CUE.ref)) / each))
        }
      }
      // (39b) The weakest puff passed: a front fades out as its puff falls to it, so none goes at once.
      const cut = !cueVeil && puffs.length >= WISP_CUE.puffs ? drawn[WISP_CUE.puffs - 1][3] : 0
      const apply = (cu) => {
        cu.uCueTime.value = (cue.n - 1 + phi) * K.step
        // (Study 42d, 'reveal': the colonies' filaments are the air the cue leaves in, and take it.)
        cu.uCueFilaments.value = cueGlobal && !reveal ? 0 : 1
        cu.uCueCarry.value = K.carry
        cu.uCueHeight.value = K.height
        slots.forEach((sl, k) => cu.uCueSlot.value[k].set(sl.x, 0.35, sl.z, sl.w))
        if (cu.uCueSlotKind) slots.forEach((sl, k) => (cu.uCueSlotKind.value[k] = sl.kind ?? 0))
        for (let i = 0; i < WISP_CUE.puffs; i++) {
          const d = drawn[i]
          if (d) {
            cu.uCuePuff.value[i].set(d[0], d[1], d[2], d[3])
            cu.uCueTravelled.value[i] = Math.min(1, d[4] / (K.fade * 1.6))
            if (cu.uCueDir) cu.uCueDir.value[i].set(d[5] ?? 1, d[6] ?? 0, frontShare(d[4], d[3], cut))
            if (cu.uCueKind) cu.uCueKind.value[i] = d[7]
            if (cu.uCueHead) cu.uCueHead.value[i].set(d[5] ?? 1, d[6] ?? 0)
            if (cu.uCueId) cu.uCueId.value[i] = d[8] ?? 0
          } else cu.uCuePuff.value[i].set(0, 0, 1, 0)
        }
      }
      apply(u)
      apply(density.points.material.uniforms)
      for (const m of meshes) apply(m.material.uniforms)
      if (cueMesh) apply(cueMesh.material.uniforms)
      if (veilMesh) apply(veilMesh.material.uniforms)
    }
    u.uDelta.value = dt
    sim.gpu.compute()
    const current = sim.gpu.getCurrentRenderTarget(sim.variable).texture
    const previous = sim.gpu.getAlternateRenderTarget(sim.variable).texture

    // Count this frame's residue into the density map.
    const du = density.points.material.uniforms
    setAir(du, state)
    du.uPositions.value = current
    du.uActive.value = active
    const target = gl.getRenderTarget()
    const autoClear = gl.autoClear
    gl.getClearColor(clearColor)
    const clearAlpha = gl.getClearAlpha()
    gl.setRenderTarget(density.target)
    gl.setClearColor(0x000000, 0)
    gl.clear(true, false, false)
    gl.autoClear = false
    gl.render(density.scene, density.camera)
    gl.autoClear = autoClear
    gl.setClearColor(clearColor, clearAlpha)
    gl.setRenderTarget(target)

    for (const m of meshes) {
      const mu = m.material.uniforms
      setAir(mu, state)
      mu.uPositions.value = current
      mu.uPrevious.value = previous
      mu.uAspect.value = size.width / size.height
      mu.uActive.value = active
      mu.uStrength.value = strength
      mu.uProj.value = camera.projectionMatrix.elements[5]
      mu.uDelta.value = dt
      mu.uDensity.value = density.target.texture
    }
    if (veilMesh) {
      const vm = veilMesh.material.uniforms
      setAir(vm, state)
      vm.uProjInv.value.copy(camera.projectionMatrixInverse)
      vm.uCamWorld.value.copy(camera.matrixWorld)
    }
    if (cueMesh) {
      const cm = cueMesh.material.uniforms
      setAir(cm, state)
      cm.uAspect.value = size.width / size.height
      cm.uProj.value = camera.projectionMatrix.elements[5]
    }

    // Draw the residue into its own buffer; the quad lays it over the scene.
    const dpr = gl.getPixelRatio()
    const w = Math.max(1, Math.round(size.width * dpr * RESOLUTION))
    const h = Math.max(1, Math.round(size.height * dpr * RESOLUTION))
    if (layer.target.width !== w || layer.target.height !== h) layer.target.setSize(w, h)
    if (layer.farTarget && (layer.farTarget.width !== w || layer.farTarget.height !== h)) layer.farTarget.setSize(w, h)
    for (const m of meshes) m.material.uniforms.uViewH.value = h
    if (cueMesh) cueMesh.material.uniforms.uViewH.value = h
    const draw = () => {
      const before = gl.getRenderTarget()
      const clearBefore = gl.autoClear
      gl.getClearColor(clearColor)
      const alphaBefore = gl.getClearAlpha()
      gl.setClearColor(0x000000, 0)
      gl.autoClear = false
      // (E01, medium: the near layer, then the far.)
      const passes = layer.farTarget ? [[layer.target, 0], [layer.farTarget, 1]] : [[layer.target, 0]]
      for (const [target, which] of passes) {
        if (layer.farTarget) for (const m of meshes) m.material.uniforms.uLayer.value.x = which
        if (cueMesh) cueMesh.material.uniforms.uLayer.value.x = which
        if (veilMesh) veilMesh.material.uniforms.uLayer.value.x = which
        gl.setRenderTarget(target)
        gl.clear(true, false, false)
        gl.render(layer.scene, camera)
      }
      gl.autoClear = clearBefore
      gl.setClearColor(clearColor, alphaBefore)
      gl.setRenderTarget(before)
    }
    // (Iteration 5, 'refined': drawn by the hook, once the scene's forms and their depth are drawn: depthCopy.)
    if (depthCopy) depthCopy.draw = draw
    else draw()
  })

  if (!sim) return null
  return (
    <>
      <primitive object={layer.quad} renderOrder={7} />
      {layer.over && <primitive object={layer.over} renderOrder={8} />}
      {/* E01 (medium): the far layer under the forms: after the ground, its skin and residue, before the membranes. */}
      {layer.farQuad && <primitive object={layer.farQuad} renderOrder={-0.5} />}
      {/* (Iteration 5: just before it, where the layer is drawn with the forms' depth.) */}
      {depthCopy && <primitive object={depthCopy.hook} renderOrder={-0.6} />}
    </>
  )
}
