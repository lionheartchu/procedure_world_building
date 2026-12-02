import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { drawnAge, glided, LANDING, landHeight, partsClock, passed, sinceSettled } from '../lib/flocLanding'
import { groundClock } from '../lib/residueField'
import { LIFECYCLE } from '../lib/lifecycle'

/**
 * A01 (`filmTrack: 'floc'`; docs/Working_Checklist_2026-11-23.md): a lifecycle's films drawn as marine snow coming
 * apart. Each simulated film is one small aggregate of fine matter (after micrographs of marine snow, for how it is
 * put together), not a few sheets. All of it is the film's own: where the film is, it is; nothing is drawn that no
 * film carries, and once its film has passed into the ground it is gone.
 *
 *   - habit      each film is put together in its own way (`habits`): a compact, gapped mass, a loose strand, or a
 *                branched one, and of its own size, so the films of one release do not repeat one another
 *   - grains     most of it: fine and firm, of unlike sizes, held in lumps that are never round (each two or three
 *                clumps run together, each drawn out along its own axis), with a few loose about it; lit a little
 *                from above, so a lump has a lighter top and a lilac underside; the fuller grains toward a lump's middle
 *                hold a lilac-grey body, so the denser parts read by their depth, not by more light
 *   - binding    a fine net of tissue about each clump, its walls uneven and broken, its cells open (small negative
 *                spaces), filled only faintly; where its cells are finer than a few pixels it is drawn as the
 *                translucent body they make. It thins as the aggregate comes apart
 *   - remnants   delicate fibres (fine continuous strands; some run from one lump to another and part as it loosens)
 *                and rarely a small elongated cell (a translucent membrane, its rim fuller); a fibre is not drawn from
 *                afar
 *   - coming apart  in the air it loosens: its lumps draw apart, the tail sooner than the head, a few small fragments
 *                come away, and the air draws it out (its lighter parts ahead); it turns over slowly
 *   - landing    it comes down the rest of the way and slows to rest (lib/flocLanding.js), its lower parts reaching
 *                the ground first; then its parts pass into the ground in order, the fibre and the loose grains first
 *                and each lump from its edge to its middle, while the residue shows that matter arriving
 *                (LifecycleLayer's Deposit, `handoff`)
 * Nothing glows or sparkles: a few grains hold a small brighter centre, as a frustule does, and that is all.
 */
export const FLOC = {
  /** Its habit, by its seed: compact below the first, a strand below the second, else branched. */
  habits: [0.34, 0.64],
  /** Lumps per film by habit, and their radius (m), by the square of a hash (few are large); fuller toward the head; a
   * share of them small fragments (half as large). Each film is scaled by its own size. */
  lumps: { compact: [5, 9], strand: [5, 8], branched: [7, 12] },
  lump: [0.012, 0.036],
  fragments: 0.2,
  size: [0.75, 1.25],
  /** Lumps' spacing (share of their two radii, with how much it varies by habit), how much a strand turns at each, how
   * often a branched one branches off an earlier lump, and how flat it is. */
  chain: 0.68,
  spacing: { strand: [0.5, 1.5], branched: [0.75, 1.2] },
  branch: { strand: 0.08, branched: 0.55 },
  turn: 0.75,
  flat: 0.5,
  /** Grains per film; the share loose about it; their radius (m): most fine, some fuller, a few larger; the share of
   * fuller grains (most toward a lump's middle). */
  grains: 420,
  loose: 0.08,
  /** (A01 polish) A loose periphery about its denser core: this share of its grains, out to these multiples of its
   * extent (most near it, a few far: by a power of a hash), drawn out along the air ahead or behind by up to this much
   * of its way; each film dispersed by its own amount, so the films of one release fray unlike one another. */
  periphery: 0.22,
  reach: [0.6, 2.8],
  trail: 0.07,
  disperse: [0.6, 1.4],
  /** (A01 polish) Flecks of its tissue among the periphery (per film), and their radius (m). */
  flecks: [8, 16],
  fleck: [0.004, 0.009],
  grain: [0.0012, 0.0048],
  dense: 0.3,
  /** Fine grains bridging one lump to the next (each), the first to give way as it comes apart. */
  bridge: [4, 9],
  /** Small fragments apart from it (and grains each). */
  satellites: [3, 7],
  satelliteGrains: [3, 8],
  /** Membrane remnants per film (at most), their half-length (m) and aspect. */
  cells: 2,
  cell: [0.0024, 0.0048],
  cellAspect: [2.2, 3.4],
  /** Share of films with a fibre (a quarter of those have two); its beads, length (m), their radius (m); the share
   * that run from one lump to another. */
  fiber: 0.75,
  beads: 56,
  fiberLength: [0.05, 0.11],
  bead: [0.0003, 0.00055],
  span: 0.5,
  /** Its binding: cells across a clump's net, and the net's share of the clump. */
  net: 7,
  /** Coming apart: its lumps draw apart by 1 + loosen·√(s/10) of their own share; its binding thins over `binding` s. */
  loosen: 0.34,
  binding: 40,
  /** Drawn out along the air (m per m of its way, lightest to heaviest, at most 4 m of way), and sinking apart (m/√s). */
  wind: 0.03,
  sinkApart: 0.008,
  /** How fast it turns over (rad/s). */
  turnRate: [0.1, 0.26],
  /** From afar its binding stands for the grains too fine to be drawn, as their body: fuller by up to this, between
   * these (m). */
  farBinding: [1.0, 3, 12],
  /** Near and far fades (m), a fibre's own far fade, and the least size drawn (px, times the pixel ratio). */
  near: [0.25, 0.6],
  far: [24, 38],
  fiberFar: [3, 6],
  least: 1.1,
  /** The light it is lit by (from above, a little aside). */
  light: [0.35, 0.86, 0.25],
  pale: [0.97, 0.96, 1.0],
  lilac: [0.88, 0.86, 0.97],
  shadow: [0.84, 0.82, 0.94],
  body: [0.92, 0.91, 0.97],
  dense3: [0.64, 0.61, 0.83],
  cream: [0.97, 0.93, 0.86],
  ground: [0.82, 0.79, 0.92],
}

const FLOC_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute vec4 aLook; // opacity, kind (0 grain, 1 binding, 2 cell, 3 bead), passed into the ground (0..1), grain: fuller (0..1) / binding: seed
  attribute vec4 aTone; // lit (0..1), cream, a brighter centre, softness
  attribute vec4 aAxis; // a cell's long axis (world) and its aspect; the binding: how far it lies on the ground (w)
  uniform float uScale;
  uniform float uLeast;
  uniform vec2 uNear;
  uniform vec2 uFar;
  uniform vec2 uFiberFar;
  uniform vec3 uFarBinding;
  varying vec4 vLook;
  varying vec4 vTone;
  varying vec3 vEll; // a cell's axis on screen and its aspect as seen; the binding's, foreshortened as it lies
  varying vec2 vPx; // its size as drawn (px), and how far off it is (0 near .. 1 afar)
  #include <fog_pars_vertex>
  void main() {
    float kind = aLook.y;
    bool cell = kind > 1.5 && kind < 2.5;
    bool binding = kind > 0.5 && kind < 1.5;
    // A part passing into the ground spreads a little as it goes.
    float r = aSize * (1.0 + 0.5 * aLook.z);
    vec3 toEye = normalize(cameraPosition - position);
    float dist = -(viewMatrix * vec4(position, 1.0)).z;
    // Drawn at the depth of its nearest part, so the ground it lies on does not cut it.
    vec4 mvPosition = viewMatrix * vec4(position + toEye * min(r, 0.5 * dist), 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float aspect = 1.0;
    vEll = vec3(1.0, 0.0, 1.0);
    // The binding, lying on the ground, is a film there: seen foreshortened, as the ground is.
    if (binding) vEll.z = 1.0 / mix(1.0, max(abs(toEye.y), 0.22), aAxis.w);
    if (cell) {
      vec3 ax = normalize(aAxis.xyz);
      aspect = 1.0 + (aAxis.w - 1.0) * length(cross(ax, toEye));
      vec2 d = (mat3(viewMatrix) * ax).xy;
      float l = length(d);
      vEll = vec3(l > 1e-5 ? d / l : vec2(1.0, 0.0), aspect);
    }
    float px = 2.0 * r * uScale / max(dist, 1e-3);
    gl_PointSize = clamp(px, uLeast, 256.0);
    // Under its least size it is drawn fainter instead, so a far grain does not grow.
    float a = aLook.x * (1.0 - aLook.z) * min(1.0, (px / uLeast) * (px / uLeast));
    a *= smoothstep(uNear.x, uNear.y, dist) * (1.0 - smoothstep(uFar.x, uFar.y, dist));
    if (kind > 2.5) a *= 1.0 - smoothstep(uFiberFar.x, uFiberFar.y, dist);
    // From afar the binding stands for the grains too fine to be drawn, as their body, so it holds together as one
    // thing (fuller, not brighter).
    float far = smoothstep(uFarBinding.y, uFarBinding.z, dist);
    if (binding) a = min(0.8, a * (1.0 + uFarBinding.x * far));
    vLook = vec4(a, kind, aLook.z, aLook.w);
    vTone = aTone;
    vPx = vec2(px, far);
    #include <fog_vertex>
  }
`

const FLOC_FRAGMENT = /* glsl */ `
  uniform vec3 uPale;
  uniform vec3 uLilac;
  uniform vec3 uShadow;
  uniform vec3 uBody;
  uniform vec3 uDense;
  uniform vec3 uCream;
  uniform vec3 uGround;
  uniform float uNet;
  varying vec4 vLook;
  varying vec4 vTone;
  varying vec3 vEll;
  varying vec2 vPx;
  #include <fog_pars_fragment>
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  vec2 hash2(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // The nearest two cell centres' distances (cellular noise): their difference is small along a cell's wall.
  vec2 cellular(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = g + hash2(i + g) - f;
        float d = dot(o, o);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    return sqrt(vec2(d1, d2));
  }
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    q.y = -q.y;
    float kind = vLook.y;
    float passedIn = vLook.z;
    float r2 = dot(q, q);
    float a;
    vec3 col;
    if (kind < 0.5) {
      // A grain: firm, with little halo (softer as it passes into the ground); a fuller one holds a lilac-grey body;
      // a few with a small brighter centre.
      if (r2 > 1.0) discard;
      float fuller = vLook.w;
      float soft = mix(mix(5.5, 3.4, vTone.w), 2.0, passedIn);
      a = exp(-r2 * soft) * (1.0 - r2);
      float centre = vTone.z * exp(-r2 * 20.0) * (1.0 - passedIn);
      col = mix(uShadow, uPale, vTone.x);
      col = mix(col, uCream, vTone.y);
      col = mix(col, uDense, 0.7 * fuller);
      col = mix(col, uPale, centre);
      a = min(1.0, a * (1.0 + 0.3 * fuller) + 0.15 * centre);
    } else if (kind < 1.5) {
      // The binding: a fine net of tissue, its walls uneven and broken and its cells open, filled only faintly; its
      // edge uneven, never a disc. Where its cells are finer than a few pixels it is drawn as the body they make.
      vec2 e = vec2(q.x, q.y * vEll.z);
      float s = vLook.w * 17.0;
      float t = vLook.w * 6.2832;
      vec2 p = mat2(cos(t), -sin(t), sin(t), cos(t)) * e;
      float edge = 0.62 + 0.38 * noise(vec2(atan(p.y, p.x) * 1.3 + s, s * 0.7));
      float re = length(e) / edge;
      if (re > 1.0) discard;
      // A firm, uneven edge (not a glow's falloff), and open places through it, large enough to read from a few
      // metres (its negative spaces).
      float env = 1.0 - smoothstep(0.55, 1.0, re);
      // (Its open places only where they are large enough to be seen: a small far clump is whole.)
      float holds = mix(1.0, smoothstep(0.32, 0.52, noise(p * 1.8 + s * 1.3)), smoothstep(6.0, 14.0, vPx.x));
      // Close to, a net of tissue: its cells warped, so they are irregular, never polygons; its walls thin and uneven
      // in strength, with a faint tissue between them.
      vec2 wp = p * uNet * 0.5 + s;
      wp += 0.9 * (vec2(noise(wp * 0.9 + 3.1), noise(wp * 0.9 - 1.7)) - 0.5);
      vec2 c = cellular(wp);
      float thick = 0.02 + 0.05 * noise(p * 2.7 - s);
      float wall = (1.0 - smoothstep(thick, thick + 0.08, c.y - c.x)) * (0.5 + 0.5 * noise(p * 3.3 + s));
      float net = smoothstep(4.0, 9.0, vPx.x / uNet);
      a = env * holds * mix(0.65, 0.3 + 0.45 * wall, net);
      // Lit a little from above: its top paler, its underside the lilac of what it holds.
      float up = 0.5 + 0.45 * e.y;
      col = mix(uDense, uBody, up);
      col = mix(col, uPale, 0.6 * wall * net);
    } else if (kind < 2.5) {
      // A membrane remnant: an elongated translucent cell, fuller at its rim.
      vec2 e = vec2(dot(q, vEll.xy), dot(q, vec2(-vEll.y, vEll.x)) * vEll.z);
      float r = length(e);
      if (r > 1.0) discard;
      float rim = smoothstep(0.55, 0.88, r) * (1.0 - smoothstep(0.88, 1.0, r));
      a = 0.1 + 0.7 * rim;
      col = mix(uLilac, uPale, 0.3 + 0.7 * rim);
    } else {
      // A bead of a fibre.
      if (r2 > 1.0) discard;
      a = exp(-r2 * 4.0) * (1.0 - r2);
      col = mix(uShadow, uPale, 0.5);
    }
    col = mix(col, uGround, 0.7 * passedIn);
    a *= vLook.x;
    if (a < 0.003) discard;
    // (Fogged before it is premultiplied, as the snow's remnants are.)
    gl_FragColor = vec4(col, 1.0);
    #include <fog_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a);
  }
`

const TAU = Math.PI * 2
const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}
const lerp = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** The larger of two, smoothly (within `k`). */
const softMax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + k * k))

/** Most parts one film is drawn with. */
const PER_FILM = 752

/**
 * One film's aggregate, as it left (m, about its own middle): its lumps (a compact mass, a strand or a branched one)
 * and its fragments apart, and its parts, each in its lump. Made once from the film's seed.
 */
function makeFloc(f) {
  const F = FLOC
  const h = (k) => hash(f.seed, k)
  const onSphere = (k, flat) => {
    const u = 2 * h(k) - 1
    const a = h(k + 0.5) * TAU
    const s = Math.sqrt(1 - u * u)
    return [s * Math.cos(a), u * flat, s * Math.sin(a)]
  }
  const unit = (v) => {
    const l = Math.hypot(...v) || 1
    return v.map((x) => x / l)
  }
  // Its habit and its own size.
  const habit = h(9) < F.habits[0] ? 'compact' : h(9) < F.habits[1] ? 'strand' : 'branched'
  const scale = lerp(F.size[0], F.size[1], h(8))
  const [n0, n1] = F.lumps[habit]
  const nL = n0 + Math.floor(h(1) * (n1 - n0 + 1))
  const radius = (k, head) => scale * lerp(F.lump[0], F.lump[1], h(10 + k) ** 2 * (0.4 + 0.6 * head)) * (h(15 + k) < F.fragments ? 0.5 : 1)
  const lumps = []
  if (habit === 'compact') {
    // Lumps packed about one another, an irregular mass with gaps in it: fuller toward its middle; each held to the
    // nearest before it.
    const R0 = scale * F.lump[1] * 0.85 * Math.cbrt(nL)
    for (let k = 0; k < nL; k++) {
      const d = onSphere(700 + k * 3, 0.7)
      const at = R0 * Math.cbrt(h(701 + k * 3)) * (k === 0 ? 0 : 1)
      const c = d.map((v) => v * at)
      const head = 1 - at / R0
      let parent = -1
      let best = 1e9
      for (let j = 0; j < k; j++) {
        const dd = Math.hypot(c[0] - lumps[j].c[0], c[1] - lumps[j].c[1], c[2] - lumps[j].c[2])
        if (dd < best) {
          best = dd
          parent = j
        }
      }
      lumps.push({ c, r: radius(k, head), head, sat: false, parent })
    }
  } else {
    // Lumps grown one from another: mostly from the last, its way turning as it goes; sometimes (a branched one, more
    // often) off an earlier one; at uneven spacing. Fuller toward its head.
    const [s0, s1] = F.spacing[habit]
    for (let k = 0; k < nL; k++) {
      const head = 1 - k / (nL - 1)
      const r = radius(k, head)
      if (k === 0) {
        lumps.push({ c: [0, 0, 0], r, head, sat: false, parent: -1, yaw: h(2) * TAU, pitch: 0 })
        continue
      }
      const parent = k === 1 || h(45 + k) >= F.branch[habit] ? k - 1 : Math.floor(h(46 + k) * (k - 1))
      const P = lumps[parent]
      const step = (P.r + r) * F.chain * lerp(s0, s1, h(20 + k))
      const yaw = P.yaw + (h(30 + k) - 0.5) * 2 * F.turn + (parent === k - 1 ? 0 : (h(47 + k) < 0.5 ? 1 : -1) * 1.3)
      const pitch = 0.5 * P.pitch + (h(40 + k) - 0.5) * 1.2
      const c = [P.c[0] + Math.cos(yaw) * Math.cos(pitch) * step, P.c[1] + Math.sin(pitch) * step * F.flat, P.c[2] + Math.sin(yaw) * Math.cos(pitch) * step]
      lumps.push({ c, r, head, sat: false, parent, yaw, pitch })
    }
  }
  // About its own middle (by matter).
  let m = 0
  const mid = [0, 0, 0]
  for (const L of lumps) {
    const w = L.r * L.r
    m += w
    for (let i = 0; i < 3; i++) mid[i] += L.c[i] * w
  }
  let extent = 0
  for (const L of lumps) {
    for (let i = 0; i < 3; i++) L.c[i] -= mid[i] / m
    extent = Math.max(extent, Math.hypot(...L.c) + L.r)
  }
  // How dispersed this one is (its own).
  const disperse = lerp(F.disperse[0], F.disperse[1], h(13))
  // Fragments apart from it, near and further off.
  const nS = F.satellites[0] + Math.floor(h(3) * (F.satellites[1] - F.satellites[0] + 1))
  for (let k = 0; k < nS; k++) {
    const a = h(50 + k) * TAU
    const d = extent * disperse * (1.1 + 1.9 * h(60 + k))
    lumps.push({ c: [Math.cos(a) * d, (h(70 + k) - 0.5) * extent * 0.5, Math.sin(a) * d], r: lerp(0.002, 0.0045, h(80 + k)), head: 0, sat: true, parent: -1 })
  }
  for (const [k, L] of lumps.entries()) {
    // How much it draws apart as it loosens (the tail sooner; a fragment most), how light it is (lighter runs ahead
    // on the air and sinks less), and how it wanders.
    L.loose = L.sat ? 1.8 + 0.6 * h(90 + k) : 0.45 + 0.85 * (1 - L.head) + 0.15 * h(90 + k)
    L.light = L.sat ? 0.85 + 0.15 * h(100 + k) : Math.min(1, Math.max(0, 1 - (L.r / scale - F.lump[0]) / (F.lump[1] - F.lump[0]) + 0.2 * (h(100 + k) - 0.5)))
    L.wander = [0.002 + 0.2 * L.r, 0.25 + 0.35 * h(110 + k), 0.25 + 0.35 * h(120 + k), 0.25 + 0.35 * h(130 + k), h(140 + k) * TAU, h(150 + k) * TAU, h(160 + k) * TAU]
  }

  // Its parts.
  const parts = []
  const add = (p) => parts.push(p)
  const body = lumps.filter((L) => !L.sat)
  let weight = 0
  for (const L of body) weight += L.r ** 2.2
  const inLumps = Math.round(F.grains * (1 - F.loose - F.periphery))
  const nLoose = Math.round(F.grains * F.loose)
  // A normal deviate (clipped), for grains thickest at a clump's middle.
  const gauss = (k) => Math.max(-2.4, Math.min(2.4, Math.sqrt(-2 * Math.log(Math.max(1e-6, h(k)))) * Math.cos(TAU * h(k + 0.37))))
  // A grain's radius: most fine, some fuller, a few larger.
  const grainSize = (z) => (z < 0.7 ? lerp(F.grain[0], F.grain[0] * 1.8, z / 0.7) : z < 0.95 ? lerp(F.grain[0] * 1.8, F.grain[1] * 0.7, (z - 0.7) / 0.25) : lerp(F.grain[1] * 0.7, F.grain[1], (z - 0.95) / 0.05))
  const lumpShare = (L) => (L.r / scale - F.lump[0]) / (F.lump[1] - F.lump[0])
  let g = 0
  for (const [k, L] of lumps.entries()) {
    // Each lump two or three clumps run together, each drawn out along its own axis, so it is never round.
    const nSub = L.sat ? 1 : 1 + Math.floor(h(175 + k) * 3)
    L.subs = []
    for (let c = 0; c < nSub; c++) {
      L.subs.push({
        c: c === 0 ? [0, 0, 0] : onSphere(176 + k * 5 + c, 0.7).map((v) => v * L.r * 0.55),
        r: L.r * (c === 0 ? 0.75 : 0.45 + 0.25 * h(177 + k * 5 + c)),
        axis: unit(onSphere(178 + k * 5 + c, 0.8)),
        stretch: 0.55 + 1.0 * h(179 + k * 5 + c),
      })
    }
    const n = L.sat ? F.satelliteGrains[0] + Math.floor(h(170 + k) * (F.satelliteGrains[1] - F.satelliteGrains[0] + 1)) : Math.max(4, Math.round((inLumps * L.r ** 2.2) / weight))
    for (let j = 0; j < n; j++, g++) {
      const s = 1000 + g * 13
      const sub = L.subs[Math.floor(h(s + 1) * L.subs.length)]
      const o = [0, 1, 2].map((i) => gauss(s + 2 + i * 0.13) * sub.r * 0.5 * (i === 1 ? 0.8 : 1))
      const along = o[0] * sub.axis[0] + o[1] * sub.axis[1] + o[2] * sub.axis[2]
      for (let i = 0; i < 3; i++) o[i] += sub.c[i] + sub.axis[i] * along * (sub.stretch - 1)
      const rr = Math.hypot(...o)
      const inner = Math.max(0, 1 - rr / L.r)
      const fuller = !L.sat && h(s + 11) < F.dense * (0.3 + 1.2 * inner) ? 1 : 0
      add({
        kind: 0,
        lump: k,
        o,
        // Which way it lies from its lump's middle (for how it is lit).
        dir: o.map((v) => v / (rr || 1)),
        size: grainSize(h(s + 3)) * (L.sat ? 0.85 : 1),
        alpha: (0.24 + 0.26 * h(s + 4)) * (L.sat ? 0.85 : 1),
        lit: 0.75,
        cream: L.sat ? 0 : 0.3 * L.head ** 2 * inner,
        centre: h(s + 5) < 0.03 ? 0.4 : 0,
        soft: L.sat ? 0.3 : 0.15 * h(s + 6),
        fuller,
        // Into the ground: a fragment early; a lump from its edge in, the small ones before the full.
        order: L.sat ? 0.15 + 0.3 * h(s + 7) : 0.25 + 0.45 * lumpShare(L) + 0.3 * inner,
        rest: 0.004 + 0.3 * L.r * inner,
        spreads: 0.1 + 0.35 * (1 - L.head),
      })
    }
  }
  // Between a lump and the one it grew from (or lies nearest), a thin bridge of fine grains.
  for (let k = 1; k < body.length; k++) {
    const from = lumps[k].parent
    if (from < 0) continue
    const n = F.bridge[0] + Math.floor(h(185 + k) * (F.bridge[1] - F.bridge[0] + 1))
    const w = 0.12 * (lumps[from].r + lumps[k].r)
    for (let j = 0; j < n; j++, g++) {
      const s = 1000 + g * 13
      add({ kind: 0, lump: k, from, t: (j + 0.2 + 0.6 * h(s + 1)) / n, o: [gauss(s + 2) * w, gauss(s + 2.13) * w * 0.7, gauss(s + 2.26) * w], size: grainSize(h(s + 3) * 0.75), alpha: 0.2 + 0.2 * h(s + 4), lit: 0.8, cream: 0, centre: 0, soft: 0.3, fuller: 0, order: 0.08 + 0.3 * h(s + 7), rest: 0.004, spreads: 0, bridge: true })
    }
  }
  // Loose grains about it.
  for (let j = 0; j < nLoose; j++, g++) {
    const s = 1000 + g * 13
    const d = onSphere(s, 0.6)
    const rr = extent * (0.5 + 0.8 * h(s + 2))
    add({ kind: 0, lump: -1, o: [d[0] * rr, d[1] * rr, d[2] * rr], size: lerp(F.grain[0], F.grain[1] * 0.7, h(s + 3) ** 3), alpha: 0.2 + 0.2 * h(s + 4), lit: 0.75, cream: 0, centre: 0, soft: 0.4, fuller: 0, order: 0.05 + 0.35 * h(s + 7), rest: 0.004, spreads: 1.3, wander: [0.004, 0.3 + 0.4 * h(s + 8), h(s + 9) * TAU] })
  }
  // (A01 polish) Its periphery: fine grains loose about its core, most near it and a few far out, drawn out along the
  // air (some ahead, some behind), so its edge frays into the air rather than ending at a clump.
  for (let j = 0; j < F.grains - inLumps - nLoose; j++, g++) {
    const s = 1000 + g * 13
    const d = onSphere(s, 0.55)
    const rr = extent * disperse * lerp(F.reach[0], F.reach[1], h(s + 2) ** 2.2)
    add({ kind: 0, lump: -1, o: [d[0] * rr, d[1] * rr, d[2] * rr], size: lerp(F.grain[0], F.grain[1] * 0.6, h(s + 3) ** 3), alpha: 0.14 + 0.16 * h(s + 4), lit: 0.75, cream: 0, centre: 0, soft: 0.45, fuller: 0, order: 0.02 + 0.3 * h(s + 7), rest: 0.004, spreads: 1.6, trail: (h(s + 10) - 0.4) * 2 * F.trail * disperse, wander: [0.006, 0.25 + 0.4 * h(s + 8), h(s + 9) * TAU] })
  }
  // ... and a few flecks of its tissue among them, so the periphery reads from a few metres as loose matter, not only
  // as grains too fine to see there.
  const nFl = F.flecks[0] + Math.floor(h(14) * (F.flecks[1] - F.flecks[0] + 1))
  for (let j = 0; j < nFl; j++) {
    const s = 5000 + j * 17
    const d = onSphere(s, 0.55)
    const rr = extent * disperse * lerp(0.8, F.reach[1], h(s + 2) ** 1.6)
    add({ kind: 1, lump: -1, o: [d[0] * rr, d[1] * rr, d[2] * rr], size: lerp(F.fleck[0], F.fleck[1], h(s + 3)), alpha: 0.28 + 0.16 * h(s + 4), lit: 1, cream: 0, centre: 0, soft: 1, order: 0.05 + 0.3 * h(s + 7), rest: 0.004, spreads: 1.5, binding: true, seed: h(s + 5), trail: (h(s + 10) - 0.4) * 2 * F.trail * disperse, wander: [0.008, 0.2 + 0.4 * h(s + 8), h(s + 9) * TAU] })
  }
  // Its binding: a net of tissue about each clump of each lump (fuller about the full ones).
  for (const [k, L] of lumps.entries()) {
    if (L.sat) continue
    for (const [c, sub] of L.subs.entries()) add({ kind: 1, lump: k, o: sub.c, size: sub.r * (2.0 + 0.5 * sub.stretch), alpha: 0.46 + 0.24 * L.head, lit: 1, cream: 0, centre: 0, soft: 1, order: 0.3 + 0.6 * lumpShare(L), rest: 0.004 + 0.3 * L.r, spreads: 0.3, binding: true, seed: h(180 + k * 3 + c) })
  }
  // Rarely, a membrane remnant or two.
  const nC = Math.floor(h(4) * (FLOC.cells + 1) * 0.8)
  for (let j = 0; j < nC; j++) {
    const k = Math.floor(h(200 + j) * body.length)
    const L = lumps[k]
    const d = onSphere(210 + j * 7, 0.8)
    const ax = onSphere(220 + j * 7, 1)
    add({ kind: 2, lump: k, o: [d[0] * L.r * 0.7, d[1] * L.r * 0.7, d[2] * L.r * 0.7], size: lerp(F.cell[0], F.cell[1], h(230 + j)), alpha: 0.55, lit: 1, cream: 0, centre: 0, soft: 0, order: 0.4 + 0.2 * h(240 + j), rest: 0.005, spreads: 0.2, axis: [...ax, lerp(F.cellAspect[0], F.cellAspect[1], h(250 + j))] })
  }
  // Delicate fibres: fine continuous strands. Some run from one lump to another (and part as it loosens); the others
  // leave a lump, curving a little.
  const nF = h(5) < F.fiber ? (h(6) < 0.25 ? 2 : 1) : 0
  for (let q = 0; q < nF && body.length > 1; q++) {
    const z = 260 + q * 50
    const a = Math.floor(h(z) * body.length)
    const len = scale * lerp(F.fiberLength[0], F.fiberLength[1], h(z + 1))
    const bend = onSphere(z + 2, 0.6)
    if (h(z + 3) < F.span) {
      // From one lump to another, a little past each.
      const b = (a + 1 + Math.floor(h(z + 4) * (body.length - 1))) % body.length
      for (let j = 0; j < F.beads; j++) {
        const t = -0.15 + (1.3 * j) / (F.beads - 1)
        const sway = 0.12 * len * Math.sin(Math.PI * t) + 0.02 * len * Math.sin(9 * t + h(z + 5) * TAU)
        add({ kind: 3, lump: b, from: a, t, o: bend.map((v) => v * sway), size: lerp(F.bead[0], F.bead[1], h(z + 6 + j * 0.1)), alpha: 0.3 + 0.18 * h(z + 7 + j * 0.1), lit: 0.7, cream: 0, centre: 0, soft: 0.5, order: 0.02 + 0.12 * h(z + 8 + j * 0.1), rest: 0.003, spreads: 0, fiber: true, bridge: true })
      }
    } else {
      // Leaving a lump.
      const L = lumps[a]
      const l0 = Math.hypot(...L.c) || 1
      const dir = unit(onSphere(z + 9, 0.6).map((v, i) => v + (L.c[i] / l0) * 0.8))
      for (let j = 0; j < F.beads; j++) {
        const u = j / (F.beads - 1) - 0.3
        const b = 0.22 * len * (u * u - 0.09) + 0.02 * len * Math.sin(11 * u + h(z + 5) * TAU)
        const o = [0, 1, 2].map((i) => dir[i] * len * u + bend[i] * b)
        add({ kind: 3, lump: a, o, size: lerp(F.bead[0], F.bead[1], h(z + 6 + j * 0.1)), alpha: 0.3 + 0.18 * h(z + 7 + j * 0.1), lit: 0.7, cream: 0, centre: 0, soft: 0.5, order: 0.02 + 0.12 * h(z + 8 + j * 0.1), rest: 0.003, spreads: 0, fiber: true })
      }
    }
  }
  // Their order into the ground, by rank, so a film's parts pass in evenly through it (lib/flocLanding.js passedShare).
  const drawn = parts.slice(0, PER_FILM)
  const rank = drawn.map((p, i) => [p.order, i]).sort((a, b) => a[0] - b[0])
  for (const [n, [, i]] of rank.entries()) drawn[i].q = (n + 0.5) / drawn.length
  // It turns over about an axis of its own.
  const axis = onSphere(600, 1)
  const turn = { axis: axis.map((v) => v / Math.hypot(...axis)), rate: lerp(F.turnRate[0], F.turnRate[1], h(610)) * (h(620) < 0.5 ? -1 : 1), phase: h(630) * TAU, wobble: h(640) * TAU }
  return { lumps, parts: drawn, turn, extent, habit }
}

/** A rotation (row-major 3×3) by `a` about the unit axis `u`. */
function rotation(u, a, out) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const t = 1 - c
  const [x, y, z] = u
  out[0] = t * x * x + c
  out[1] = t * x * y - s * z
  out[2] = t * x * z + s * y
  out[3] = t * x * y + s * z
  out[4] = t * y * y + c
  out[5] = t * y * z - s * x
  out[6] = t * x * z - s * y
  out[7] = t * y * z + s * x
  out[8] = t * z * z + c
  return out
}

/** The marine snow of a lifecycle's films (LifecycleLayer `filmTrack: 'floc'`), at most `films` films at once. */
/** The floc's parts' material (also drawn on the ground, as the settled residue: SettledFloc). */
export function createFlocMaterial(F = FLOC) {
  const v3 = (c) => new THREE.Vector3(...c)
  return new THREE.ShaderMaterial({
    vertexShader: FLOC_VERTEX,
    fragmentShader: FLOC_FRAGMENT,
    transparent: true,
    depthWrite: false,
    fog: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uScale: { value: 1000 },
        uLeast: { value: F.least },
        uNear: { value: new THREE.Vector2(...F.near) },
        uFar: { value: new THREE.Vector2(...F.far) },
        uFiberFar: { value: new THREE.Vector2(...F.fiberFar) },
        uFarBinding: { value: new THREE.Vector3(...F.farBinding) },
        uPale: { value: v3(F.pale) },
        uBody: { value: v3(F.body) },
        uDense: { value: v3(F.dense3) },
        uNet: { value: F.net },
        uLilac: { value: v3(F.lilac) },
        uShadow: { value: v3(F.shadow) },
        uCream: { value: v3(F.cream) },
        uGround: { value: v3(F.ground) },
      },
    ]),
  })
}

// A02 (`ledgerCap`): a settled floc passes into the ground no later than the ground holds its matter (lib/residueField.js).
export default function FlocSnow({ lifecycle, films = 16, ledgerCap = false }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const F = FLOC
  const made = useMemo(() => {
    const n = films * PER_FILM
    const geometry = new THREE.BufferGeometry()
    for (const [k, w] of [['position', 3], ['aSize', 1], ['aLook', 4], ['aTone', 4], ['aAxis', 4]]) {
      const a = new THREE.BufferAttribute(new Float32Array(n * w), w)
      a.setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute(k, a)
    }
    geometry.setDrawRange(0, 0)
    const material = createFlocMaterial(F)
    const points = new THREE.Points(geometry, material)
    points.frustumCulled = false
    points.name = 'lifecycle-floc-snow'
    return { points, flocs: new Map(), drawn: 0 }
  }, [films, F])
  useEffect(
    () => () => {
      made.points.geometry.dispose()
      made.points.material.dispose()
    },
    [made],
  )
  const scratch = useMemo(() => ({ R: new Array(9).fill(0), lumps: new Float32Array(64 * 3) }), [])

  useFrame(() => {
    const k = lifecycle.between
    const gone = LANDING.land * LANDING.from + LANDING.spread + LANDING.merge + 0.5
    const intoClock = ledgerCap ? groundClock : sinceSettled
    const shown = lifecycle.films.filter((f) => f.state === 'flight' || (f.state === 'settled' && intoClock(f, k) < gone)).slice(-films)
    const A = made.points.geometry.attributes
    const waterY = lifecycle.world.waterY
    const surface = (x, z) => Math.max(lifecycle.groundAt(x, z), waterY)
    const { R, lumps: LC } = scratch
    let i = 0
    for (const f of shown) {
      let floc = made.flocs.get(f)
      if (!floc) made.flocs.set(f, (floc = makeFloc(f)))
      const settled = f.state === 'settled'
      const s = settled ? sinceSettled(f, k) : 0
      const sIn = settled ? intoClock(f, k) : 0
      const m = partsClock(f, k)
      const age = drawnAge(f, k)
      // Where it is: between its last two steps in the air; settled, coming down the rest of the way and going on a
      // little across (lib/flocLanding.js).
      const w = f.was
      let cx = w ? w[0] + (f.p[0] - w[0]) * k : f.p[0]
      let cz = w ? w[2] + (f.p[2] - w[2]) * k : f.p[2]
      let cy = w ? w[1] + (f.p[1] - w[1]) * k : f.p[1]
      let u = 0
      if (settled) {
        if (s > 0) {
          cx = f.p[0] + f.v[0] * glided(s)
          cz = f.p[2] + f.v[2] * glided(s)
        }
        const h0 = LIFECYCLE.settle + Math.max(0, -f.v[1]) * LIFECYCLE.step
        cy = surface(cx, cz) + landHeight(s, h0, Math.max(0, -f.v[1]))
        u = Math.min(1, Math.max(0, (s + LIFECYCLE.step) / LANDING.land))
      }
      const squash = (1 - u) * (1 - u)
      const spreadOn = 1 + 0.25 * smooth(0.3, 1, u)
      // The air's way (its last, once settled), and how far it has come.
      const vm = Math.hypot(f.v[0], f.v[2])
      const wx = vm > 1e-5 ? f.v[0] / vm : 1
      const wz = vm > 1e-5 ? f.v[2] / vm : 0
      const way = Math.min(4, Math.hypot(cx - f.from0[0], cz - f.from0[1]))
      const loosen = F.loosen * Math.sqrt(m / 10)
      const binding = Math.max(0.35, Math.exp(-m / F.binding))
      const leaving = smooth(0, 1, age)
      const T = floc.turn
      rotation(T.axis, T.phase + T.rate * m + 0.3 * Math.sin(0.23 * m + T.wobble), R)
      // Its lumps, where they are now (about its middle, before it is turned; then turned, drawn out and sunk apart).
      const nL = floc.lumps.length
      for (let j = 0; j < nL; j++) {
        const L = floc.lumps[j]
        const grow = 1 + loosen * L.loose
        const W = L.wander
        const lx = L.c[0] * grow + W[0] * Math.sin(W[1] * m + W[4])
        const ly = L.c[1] * grow + 0.6 * W[0] * Math.sin(W[2] * m + W[5])
        const lz = L.c[2] * grow + W[0] * Math.sin(W[3] * m + W[6])
        const along = (L.light - 0.5) * 2 * F.wind * way
        LC[j * 3] = R[0] * lx + R[1] * ly + R[2] * lz + wx * along
        LC[j * 3 + 1] = R[3] * lx + R[4] * ly + R[5] * lz - (0.5 - L.light) * 2 * F.sinkApart * Math.sqrt(m)
        LC[j * 3 + 2] = R[6] * lx + R[7] * ly + R[8] * lz + wz * along
      }
      // Near the ground (or on it), its parts are kept above it, each at its own height.
      // (Its periphery reaches a few times its extent.)
      const low = settled || cy - surface(cx, cz) < floc.extent * (3 + loosen * 2) + 0.05
      for (const p of floc.parts) {
        if (i >= PER_FILM * films) break
        let ox = p.o[0]
        let oy = p.o[1]
        let oz = p.o[2]
        const own = 1 + loosen * p.spreads
        ox *= own
        oy *= own
        oz *= own
        if (p.wander) {
          ox += p.wander[0] * Math.sin(p.wander[1] * m + p.wander[2])
          oz += p.wander[0] * Math.cos(p.wander[1] * 0.8 * m + p.wander[2])
        }
        let dx = R[0] * ox + R[1] * oy + R[2] * oz
        let dy = R[3] * ox + R[4] * oy + R[5] * oz
        let dz = R[6] * ox + R[7] * oy + R[8] * oz
        if (p.bridge) {
          // A bridge's grain: along the way from one lump to the next, wherever they now are.
          const a = p.from * 3
          const b = p.lump * 3
          dx += LC[a] + (LC[b] - LC[a]) * p.t
          dy += LC[a + 1] + (LC[b + 1] - LC[a + 1]) * p.t
          dz += LC[a + 2] + (LC[b + 2] - LC[a + 2]) * p.t
        } else if (p.lump >= 0) {
          dx += LC[p.lump * 3]
          dy += LC[p.lump * 3 + 1]
          dz += LC[p.lump * 3 + 2]
        } else if (p.kind === 0 || p.trail !== undefined) {
          // A loose grain is light: it runs ahead on the air (and the periphery's, ahead or behind).
          const along = (F.wind * 0.8 + (p.trail ?? 0)) * way
          dx += wx * along
          dz += wz * along
        }
        let X = cx + dx * spreadOn
        let Z = cz + dz * spreadOn
        let Y = cy + dy * squash
        const into = settled ? passed(sIn, p.q) : 0
        if (low) {
          const g = surface(X, Z)
          Y = g + softMax(Y - g, p.rest * (1 - 0.8 * into), 0.012)
        }
        A.position.setXYZ(i, X, Y, Z)
        A.aSize.setX(i, p.binding ? p.size * own * (1 + 0.4 * u) : p.size)
        const alpha = p.alpha * leaving * (p.binding ? binding : p.bridge ? Math.max(0, 1 - 0.7 * loosen) : 1)
        A.aLook.setXYZW(i, alpha, p.kind, into, p.binding ? p.seed : (p.fuller ?? 0))
        // A lump's grain lit from above as the lump is turned now: its top lighter, its underside lilac.
        let lit = p.lit
        if (p.dir) {
          const [ux, uy, uz] = p.dir
          const L = F.light
          lit = 0.5 + 0.45 * (L[0] * (R[0] * ux + R[1] * uy + R[2] * uz) + L[1] * (R[3] * ux + R[4] * uy + R[5] * uz) + L[2] * (R[6] * ux + R[7] * uy + R[8] * uz))
        }
        A.aTone.setXYZW(i, lit, p.cream, p.centre, p.soft)
        if (p.binding) A.aAxis.setXYZW(i, 0, 1, 0, u)
        else if (p.axis) {
          const a = p.axis
          A.aAxis.setXYZW(i, R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2], a[3])
        }
        i++
      }
    }
    made.points.geometry.setDrawRange(0, i)
    // Only what is drawn is sent (and nothing while nothing is).
    if (i > 0 || made.drawn > 0)
      for (const a of [A.position, A.aSize, A.aLook, A.aTone, A.aAxis]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, Math.max(1, i) * a.itemSize)
        a.needsUpdate = true
      }
    made.drawn = i
    const U = made.points.material.uniforms
    U.uScale.value = camera.projectionMatrix.elements[5] * size.height * 0.5 * dpr
    U.uLeast.value = F.least * dpr
    // Forget the aggregates of films no longer drawn.
    if (made.flocs.size > films * 2) for (const key of made.flocs.keys()) if (!shown.includes(key)) made.flocs.delete(key)
  })

  return <primitive object={made.points} renderOrder={6} />
}
