import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../lib/noise'
import { TISSUE, driveTissue, hashOf, lineOf, smooth, wobble } from './LivingTissue'

/**
 * B03b-2 (docs/49 §11; 2026-11-28): Tidal Lamination. One continuous tissue, a living extension of the substrate and
 * the residents, between a flexible membrane and a translucent geological formation (layered and hummocked ice,
 * Mørch's turning surfaces, a tidal swash), along the simulation's own joins (B03a).
 *
 *   - Its body, embedded: along every join a thin layer lying on the ground and following it across, its thickness
 *     going to nothing at its edges (so it meets the substrate by thinning, not by being cut off by the ground), a
 *     little thinner along its middle where matter passes (so the matter reads through it). Into a resident's foot or
 *     a hub its joins widen, thin and merge into one shared embedded pool: no ribbons crossing at a point.
 *   - Its laminae, emergent: here and there a long, asymmetric layer peels off the body, rises and curls gently over,
 *     and sinks back into it along its length; two overlapping on a colony's own joins, one on a cord between colonies
 *     (and as many as the join is established: a latent one keeps them low).
 *   - Its tide: each lamina, and the body's edges, between a low pose (lying on the body) and a high one (risen,
 *     spread), slowly (a period of about half a minute), each section at its own phase and no wave along the join (no
 *     direction: it implies no flow). The actual surface deforms; nothing is clipped or faded in.
 *   - Its material: pearl and pale lavender where thin; smoky violet and a mineral grey-blue where deep, where layers
 *     overlap or are seen edge on; a restrained opalescence here and there at grazing angles; a soft satin sheen; its
 *     free edges bright (their thickness seen edge on). No emission.
 *   - Matter through it (LivingTissue's `driveTissue`: the real parcels' place, extent and amount): fuller, its
 *     laminae a little more risen and open, calmer, optically richer; settling behind.
 */
export const TIDAL = {
  ds: 0.045,
  body: { local: 0.62, cord: 0.26, relief: 0.012, swash: 0.14 },
  // (Low, stacked sheets, as layered and hummocked ice: tilted 17–37°, not standing. Standing at 50–75° they read as
  // more residents.)
  lamina: { every: [0.9, 1.7], cordEvery: [2.6, 4.6], length: [0.85, 1.7], cordLength: [0.6, 1.2], width: [0.3, 0.55], height: [0.3, 0.65], curl: [0.12, 0.4], keepOff: 0.55, low: 0.1, stack: [3, 2] },
  pool: { foot: 0.4, hub: 0.46 },
  /** The tide: its period (s); slow flutter of free edges: amplitude (m), speed, wave number along. */
  tide: 36,
  motion: [0.013, 0.42, 1.0, 0],
  thick: 0.42,
  // (Its deep tones luminous: over the lavender ground a darker smoky violet and grey-blue went dull grey-green, as
  // stains. Depth is where layers overlap or turn edge on, not the body's; there it has more chroma than the ground, at
  // its lightness: with less, risen sheets seen edge on read as grey film.)
  colours: { pearl: '#F2EEFB', lavender: '#DCD5F3', smoky: '#8B7DCC', mineral: '#9EA4DC', rim: '#FFFFFF' },
}

// (The support's world step, s: lib/support.js STEP.)
const SIM_STEP = 0.1

class Builder {
  constructor() {
    this.pos = []
    this.cen = []
    this.tid = []
    this.bul = []
    this.att = [] // link, u, len, flex, den, seed, kind, edge, phase
    this.idx = []
  }
  grid(rows, cols, at, link, len, seed) {
    const base = this.pos.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const v = at(i, j)
        this.pos.push(...v.p)
        this.cen.push(...v.c)
        this.tid.push(...(v.t ?? [0, 0, 0]))
        this.bul.push(...v.b)
        this.att.push(link, v.u, len, v.flex, v.den, seed, v.kind, v.edge ?? 0, v.phase ?? 0)
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = base + i * (cols + 1) + j
        const b = a + cols + 1
        this.idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    const n = this.pos.length / 3
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('aCenter', new THREE.Float32BufferAttribute(this.cen, 3))
    g.setAttribute('aTide', new THREE.Float32BufferAttribute(this.tid, 3))
    g.setAttribute('aBulge', new THREE.Float32BufferAttribute(this.bul, 3))
    const names = ['aLink', 'aU', 'aLen', 'aFlex', 'aDen', 'aSeed', 'aKind', 'aEdge', 'aPhase']
    names.forEach((name, k) => {
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) out[i] = this.att[names.length * i + k]
      g.setAttribute(name, new THREE.BufferAttribute(out, 1))
    })
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1))
    g.computeVertexNormals()
    return g
  }
}

const between = (rnd, [a, b]) => a + (b - a) * rnd()

/** Its tide's phase along a join: slowly varying, not monotonic (no wave travelling one way). */
function phaseAlong(rnd) {
  const p0 = rnd()
  const s1 = rnd() * 6.283
  const s2 = rnd() * 6.283
  return (u) => p0 + 0.22 * Math.sin(0.7 * u + s1) + 0.14 * Math.sin(1.9 * u + s2)
}

/**
 * The body: thin layers stacked along the join, on the ground across their width, as layered ice lies: three, each
 * narrower than the one under it, each with a soft raised lip at its edge (its thickness seen there), their thickness
 * going to nothing just beyond it. Where they overlap it is deeper; their edges are its layered lines. Each layer's
 * edges spread and recede slowly, at its own phase, as a swash's lines do on a shore. (A single layer thinning evenly
 * to its edges read as a wash on the ground, with no form.)
 */
function buildBody(B, row, link, line, ends, cord, groundAt, rnd, phaseOf) {
  const nW = wobble(rnd, 1.3)
  const nT = wobble(rnd, 0.9)
  const nH = wobble(rnd, 1.1)
  const nS = wobble(rnd, 1.7)
  const { count, xs, zs, us, gs, tx, tz, L } = line
  const W0 = cord ? TIDAL.body.cord : TIDAL.body.local
  const cols = 18
  const layers = cord ? 2 : 3
  for (let k = 0; k < layers; k++) {
    const wf = [1, 0.7, 0.44][k]
    const sk = (rnd() - 0.5) * 0.18
    const nK = wobble(rnd, 1.2)
    const lag = 0.17 * k
    B.grid(count, cols, (i, j) => {
      const u = us[i]
      const e0 = smooth(0, 0.7, u)
      const e1 = smooth(0, 0.7, L - u)
      const near = Math.max(1 - e0, 1 - e1)
      // (Each layer's width its own, wandering: so their edges are not parallel lines.)
      const W = W0 * wf * (0.78 + 0.26 * nW(u) + 0.12 * nK(u)) * (1 + 0.3 * near)
      const v = j / cols
      const x = (v - 0.5 + sk + 0.1 * nS(u)) * W
      const sx = -tz[i]
      const sz = tx[i]
      const px = xs[i] + sx * x
      const pz = zs[i] + sz * x
      const gv = groundAt(px, pz)
      const r = Math.abs(2 * v - 1)
      // Thin within, a soft lip toward the edge, nothing beyond it.
      const lip = Math.exp(-(((r - 0.84) / 0.1) ** 2))
      const fade = 1 - smooth(0.9, 1, r)
      const channel = k === layers - 1 ? 1 - 0.45 * Math.exp(-(((v - 0.5) / 0.12) ** 2)) : 1
      // (Into its junction's pool at either end, thinning to nothing there: cut square across, its ends read as plates.)
      const into = smooth(0.02, 0.34, u) * smooth(0.02, 0.34, L - u)
      const thick = (0.13 + 0.42 * lip) * fade * channel * (0.75 + 0.25 * (0.5 + 0.5 * nT(u))) * (cord ? 0.8 : 1) * (1 - 0.45 * near) * into
      const y = gv + 0.004 + 0.003 * k + (0.006 + TIDAL.body.relief * (1 - r * r)) * (0.5 + 0.5 * nH(u)) + 0.008 * lip
      const out = Math.sign(v - 0.5) * Math.pow(r, 2.5) * TIDAL.body.swash * W
      return {
        p: [px, y, pz],
        c: [xs[i], gs[i], zs[i]],
        t: [sx * out, 0.004 * lip, sz * out],
        b: [sx * Math.sign(v - 0.5) * 0.03 * r, 0.018 * (1 - r * r) + 0.01 * lip, sz * Math.sign(v - 0.5) * 0.03 * r],
        u,
        flex: 0.15 * r,
        den: thick,
        // (A cord's body 4: with its laminae (3), drawn as far as the cord is established.)
        kind: cord ? 4 : 0,
        edge: 0.55 * lip * fade * into,
        phase: phaseOf(u) + lag,
      }
    }, row, L, rnd())
  }
}

/**
 * Its laminae: long layers peeling off the body to one side, rising and curling gently over, sinking back along their
 * length; a low pose lying on the body, a high one risen (`aTide` between them).
 */
function buildLaminae(B, row, link, line, ends, cord, groundAt, rnd, phaseOf) {
  const { count, xs, zs, tx, tz, L } = line
  const T = TIDAL.lamina
  const W0 = cord ? TIDAL.body.cord : TIDAL.body.local
  const at = (u) => Math.max(0, Math.min(count, Math.round((u / L) * count)))
  // (Where its sections are: on a short join, as a colony's mostly are (about 1–2 m), one, long, about its middle; on a
  // longer one, several, spaced; never into its junctions.)
  const short = L < 2.4
  const keep = short ? 0.14 * L : T.keepOff
  let uc = short ? L * (0.5 + 0.12 * (rnd() - 0.5)) : T.keepOff + between(rnd, cord ? T.cordEvery : T.every) * 0.5
  while (uc < L - keep) {
    if (short || rnd() < (cord ? 0.75 : 0.85)) {
      const len = short ? L * between(rnd, [0.55, 0.72]) : between(rnd, cord ? T.cordLength : T.length)
      const side = rnd() < 0.5 ? -1 : 1
      const layers = cord ? T.stack[1] : T.stack[0]
      const shift = rnd() < 0.5 ? -1 : 1
      for (let k = 0; k < layers; k++) {
        // (Stacked: each a little shorter and narrower, offset along, across toward its lift and up, so its edges show.)
        const lk = len * (1 - 0.18 * k)
        const u0 = Math.max(keep * 0.6, Math.min(L - keep * 0.6 - lk, uc - lk / 2 + k * 0.14 * len * shift))
        const wk = between(rnd, T.width) * (1 - 0.15 * k) * (cord ? 0.6 : 1)
        const xin = side * (0.02 + 0.07 * k + 0.03 * rnd()) * W0
        // How far it rises (rad) and lifts at its free edge, high and low.
        const th = between(rnd, T.height) * (1 - 0.1 * k) * (cord ? 0.8 : 1)
        const cu = between(rnd, T.curl)
        const sd = rnd()
        const rows = Math.max(8, Math.round(lk / 0.04))
        const cols = 10
        // (Its outline a long lobe: its free edge rounds into the body at both ends, the fullest of it off-centre, one
        // slow swell along it. With flat ends cut square across, stacked, they read as plates; pointed, as shards.)
        const skew = between(rnd, [0.75, 1.35])
        const sw = rnd() * 6.283
        const span = (a) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(a, skew))), 0.5) * (1 + 0.12 * Math.sin(1.5 * Math.PI * a + sw))
        const pose = (a, b, theta, curl) => {
          const u = u0 + a * lk
          const i = at(u)
          const sx = -tz[i]
          const sz = tx[i]
          const env = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(a, skew))), 1.5)
          const w = (wk * span(a)) / cols
          let px = xs[i] + sx * xin
          let pz = zs[i] + sz * xin
          const g0 = groundAt(px, pz)
          let py = g0 + 0.006 + 0.012 * k
          const steps = Math.round(b * cols)
          for (let s = 0; s < steps; s++) {
            const t = (s + 0.5) / cols
            // (Rising at its tilt, its free edge lifting a little further, as a layer pushed up.)
            const ang = theta * env + curl * env * t * t
            px += sx * side * Math.cos(ang) * w
            pz += sz * side * Math.cos(ang) * w
            py += Math.sin(ang) * w
          }
          // (Never into the ground beneath it: lying low it rests on the body.)
          py = Math.max(py, groundAt(px, pz) + 0.005)
          return { px, py, pz, env, i, u, sx, sz, sp: span(a) }
        }
        B.grid(rows, cols, (ia, jb) => {
          const a = ia / rows
          const b = jb / cols
          const lo = pose(a, b, th * T.low, cu * 0.2)
          const hi = pose(a, b, th, cu)
          return {
            p: [lo.px, lo.py, lo.pz],
            c: [xs[lo.i], groundAt(xs[lo.i], zs[lo.i]), zs[lo.i]],
            t: [hi.px - lo.px, hi.py - lo.py, hi.pz - lo.pz],
            b: [lo.sx * side * 0.02 * b * lo.env, 0.035 * lo.env * b, lo.sz * side * 0.02 * b * lo.env],
            u: lo.u,
            flex: Math.pow(b, 1.3) * lo.env,
            // (Thicker toward its free edge, its lip: the layer's thickness seen there. Thinning into the body at its base,
            // and toward its ends, so it grows out of the body rather than lying on it.)
            den: (0.38 + 0.2 * lo.env + 0.3 * smooth(0.8, 1, b) * lo.env) * smooth(0, 0.35, b) * smooth(0.04, 0.5, lo.sp),
            kind: cord ? 3 : 1,
            edge: 0.8 * smooth(0.85, 1, b) * lo.env,
            phase: phaseOf(lo.u),
          }
        }, row, L, sd)
      }
    }
    if (short) break
    uc += between(rnd, cord ? T.cordEvery : T.every)
  }
}

/** A junction: the joins meeting at a resident's foot or a hub, merged into one shared embedded pool. */
function buildPool(B, row, x0, z0, R, groundAt, len, phase, u0) {
  const rings = 7
  const segs = 30
  B.grid(rings, segs, (ir, js) => {
    const r = (ir / rings) * R
    const a = (js / segs) * Math.PI * 2
    const px = x0 + Math.cos(a) * r
    const pz = z0 + Math.sin(a) * r
    const q = r / R
    const thick = Math.pow(Math.max(0, 1 - q * q), 1.6) * 0.32
    const out = 0.1 * R * q * q * q
    return {
      p: [px, groundAt(px, pz) + 0.0035 + 0.008 * (1 - q), pz],
      c: [px, groundAt(px, pz), pz],
      t: [Math.cos(a) * out, 0, Math.sin(a) * out],
      b: [0, 0.01 * (1 - q), 0],
      // (Where along its join it is: so it fills with matter arriving at, or leaving, this end.)
      u: u0,
      flex: 0,
      den: thick,
      kind: 2,
      phase,
    }
  }, row, len, 0.5)
}

const VERTEX = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aTide;
  attribute vec3 aBulge;
  attribute float aLink;
  attribute float aU;
  attribute float aLen;
  attribute float aFlex;
  attribute float aDen;
  attribute float aSeed;
  attribute float aKind;
  attribute float aEdge;
  attribute float aPhase;
  uniform vec4 uPresence[32];
  uniform vec4 uParcels[24];
  uniform float uTime;
  uniform float uPeriod;
  uniform float uTideForce;
  uniform vec4 uMotion;
  varying vec3 vW;
  varying vec3 vN;
  varying float vDen;
  varying float vF;
  varying float vP;
  varying float vEdge;
  varying float vKind;
  #include <fog_pars_vertex>
  float presenceOf(float row) {
    int r = int(row + 0.5);
    if (r >= 128) return 1.0;
    vec4 v = uPresence[r / 4];
    int c = r - (r / 4) * 4;
    return c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w;
  }
  void main() {
    float P = presenceOf(aLink);
    float F = 0.0;
    float S = 0.0;
    for (int i = 0; i < 12; i++) {
      vec4 a = uParcels[2 * i];
      vec4 b = uParcels[2 * i + 1];
      if (a.w <= 0.0 || abs(a.x - aLink) > 0.5) continue;
      float db = (a.y - aU) * b.y;
      if (db < -0.25) continue;
      float body = a.z;
      float sig = b.x < 0.5 ? 0.25 + 0.45 * body : 0.6 + 0.5 * body;
      float d0 = db - 0.35 * body;
      float w = exp(-(d0 / sig) * (d0 / sig));
      if (d0 > 0.0) w = max(w, exp(-d0 / b.z));
      w *= a.w;
      if (b.x < 0.5) F = max(F, w);
      else S = max(S, w);
    }
    F = clamp(F, 0.0, 1.4);
    S = clamp(S, 0.0, 1.0);
    // Its tide: slowly between its low pose and its high one, each section at its own phase; as far as the join is
    // established (a latent one keeps its laminae low); a little higher where matter is.
    float tide = uTideForce >= 0.0 ? uTideForce : 0.5 - 0.5 * cos(6.2831 * (uTime / uPeriod + aPhase));
    // (How far it unfolds by its history: a cord's laminae only as it is established; a colony's own joins mostly
    // regardless, a latent one a little lower.)
    float est = smoothstep(0.25, 0.85, P);
    float cordK = aKind > 2.5 ? 1.0 : 0.0;
    float reach = mix(mix(0.65, 1.0, est), mix(0.25, 1.0, est), cordK);
    vec3 p = position + aTide * clamp(tide * reach + 0.25 * F, 0.0, 1.2);
    vec3 off = p - aCenter;
    p = aCenter + vec3(off.x, off.y * mix(mix(0.8, 1.0, est), mix(0.45, 1.0, est), cordK), off.z);
    // Its free edges' slow movement, calmer where matter passes.
    float ph = aSeed * 6.2831;
    float wv = 0.65 * sin(uTime * uMotion.y - aU * uMotion.z + ph) + 0.35 * sin(uTime * uMotion.y * 0.61 + aU * 0.47 + ph * 1.7);
    p += normal * wv * uMotion.x * aFlex * (1.0 - 0.75 * clamp(F + 0.5 * S, 0.0, 1.0));
    // Matter in it: fuller.
    p += aBulge * (F + 0.45 * S);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vW = world.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    // (A colony's own joins hold their form at rest, whatever their history; a cord's is as established as it is.)
    vDen = aDen * mix(mix(0.82, 1.0, P), mix(0.55, 1.0, P), cordK);
    vF = F + 0.4 * S;
    vP = P;
    vEdge = aEdge;
    vKind = cordK;
    vec4 mv = viewMatrix * world;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uPearl;
  uniform vec3 uLavender;
  uniform vec3 uSmoky;
  uniform vec3 uMineral;
  uniform vec3 uRim;
  uniform vec3 uLightDir;
  uniform float uThick;
  varying vec3 vW;
  varying vec3 vN;
  varying float vDen;
  varying float vF;
  varying float vP;
  varying float vEdge;
  varying float vKind;
  #include <fog_pars_fragment>
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  vec3 fogged(vec3 c, float a) {
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      #else
        float fogF = smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      return mix(c, fogColor * a, fogF);
    #else
      return c;
    #endif
  }
  void main() {
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN);
    float nv = abs(dot(N, V));
    // Its depth is its thickness: thin, pearl and pale lavender; thick, overlapping or seen edge on, smoky violet and a
    // mineral grey-blue; which, here or there, as minerals vary.
    float m1 = vnoise(vW.xz * 0.8 + 3.1);
    float m2 = vnoise(vW.xz * 1.9 + 11.7);
    // (Its least thickness only where there is tissue: as a constant it drew every sheet's outline at grazing angles,
    // where its thickness had gone to nothing.)
    float path = uThick * (0.22 * smoothstep(0.0, 0.08, vDen) + 1.5 * vDen) / pow(max(nv, 0.1), 1.3);
    float a = 1.0 - exp(-path);
    vec3 thin = mix(uPearl, uLavender, smoothstep(0.3, 0.75, m1));
    vec3 deep = mix(uSmoky, uMineral, smoothstep(0.35, 0.7, m2));
    float f = clamp(vF, 0.0, 1.0);
    vec3 body = mix(thin, deep, clamp(smoothstep(0.22, 0.92, a) * (0.85 + 0.35 * f), 0.0, 1.0));
    // Soft light from either face and a broad satin sheen: its surface, not a glow.
    vec3 L = normalize(vec3(-0.6, 0.42, -0.55));
    float lam = 0.74 + 0.3 * abs(dot(N, L));
    vec3 H = normalize(L + V);
    float sheen = pow(abs(dot(N, H)), 18.0) * 0.16;
    vec3 col = body * lam + sheen;
    // Where it turns away a pale rim; a lamina's free edge, its thickness edge on, bright.
    float turn = pow(1.0 - nv, 2.6);
    col = mix(col, uRim, clamp(0.3 * turn + 0.5 * vEdge, 0.0, 1.0));
    // A restrained opalescence: in patches, at grazing angles; richer where matter is.
    float opal = clamp(smoothstep(0.58, 0.84, vnoise(vW.xz * 1.2 + 7.0)) * (0.3 + 0.7 * turn) + 0.45 * f * (0.3 + 0.7 * turn), 0.0, 1.0);
    // (Its play of colour lilac, rose and a pale blue only: a full hue cycle passed through green, teal over violet.)
    float h = fract(1.2 * nv + 0.3 * m2);
    vec3 lil = vec3(0.92, 0.86, 1.0);
    vec3 ros = vec3(0.99, 0.87, 0.94);
    vec3 blu = vec3(0.84, 0.9, 1.0);
    vec3 film = h < 0.333 ? mix(lil, ros, h * 3.0) : h < 0.667 ? mix(ros, blu, (h - 0.333) * 3.0) : mix(blu, lil, (h - 0.667) * 3.0);
    col = mix(col, film, 0.24 * opal);
    a = max(a, 0.42 * vEdge);
    // (Its form at rest, by kind and history; and gone with a join no longer in the network, whose presence eases to 0.)
    a *= mix(mix(0.8, 1.0, vP), mix(0.4, 1.0, vP), vKind) * smoothstep(0.0, 0.18, vP);
    a = clamp(a + 0.06 * f, 0.0, 0.78);
    vec3 c = col * a;
    gl_FragColor = vec4(fogged(c, a), a);
  }
`

/** B03b-2: the tidal lamination along every join of the support's network. */
export default function TidalTissue({ support, visible = true }) {
  const material = useMemo(() => {
    const C = TIDAL.colours
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uPresence: { value: Array.from({ length: TISSUE.rows / 4 }, () => new THREE.Vector4(1, 1, 1, 1)) },
        uParcels: { value: Array.from({ length: TISSUE.parcels * 2 }, () => new THREE.Vector4()) },
        uTime: { value: 0 },
        uPeriod: { value: TIDAL.tide },
        // (For review only: the tide held at a value, 0..1; −1 lets it run.)
        uTideForce: { value: -1 },
        uMotion: { value: new THREE.Vector4(...TIDAL.motion) },
        uThick: { value: TIDAL.thick },
        uPearl: { value: new THREE.Color(C.pearl) },
        uLavender: { value: new THREE.Color(C.lavender) },
        uSmoky: { value: new THREE.Color(C.smoky) },
        uMineral: { value: new THREE.Color(C.mineral) },
        uRim: { value: new THREE.Color(C.rim) },
        uLightDir: { value: new THREE.Vector3(...TISSUE.light).normalize() },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
  }, [])
  useEffect(() => () => material.dispose(), [material])
  const net = useRef({ version: -1, keys: '', rows: [], mesh: null, presence: null, moving: new Map(), arrived: [], lastN: null })
  const group = useRef(null)

  // Its presence from its record (as LivingTissue's).
  const target = (r) => {
    const g = r.g
    if (g.live === false) return 0
    const M = 1 - Math.exp(-(g.carried ?? 0) / TISSUE.carried)
    const A = 1 - Math.exp(-(g.use ?? 0) / TISSUE.use)
    return r.cord ? 0.2 + 0.52 * M + 0.28 * A : 0.32 + 0.46 * M + 0.22 * A
  }

  const rebuild = () => {
    const S = support
    const N = net.current
    const before = new Map(N.rows.map((r, k) => [r.g.key ?? 's' + r.g.id, N.presence?.[k] ?? null]))
    const joins = [...(S.links?.values() ?? [])]
    const strands = S.strands ?? []
    // (A join that has left the network is kept until it has receded into the ground, never removed at once.)
    const all = [...joins.map((g) => ({ g, cord: false })), ...strands.map((g) => ({ g, cord: true }))].filter(
      ({ g }) => g.live !== false || (before.get(g.key ?? 's' + g.id) ?? 0) > 0.02,
    )
    const keys = all.map((x) => x.g.key ?? 's' + x.g.id).join('|')
    if (keys === N.keys && N.mesh) return
    const B = new Builder()
    const ground = (x, z) => S.groundAt(x, z)
    const rows = []
    // The junctions: each node (a resident's foot, a hub) and the joins meeting there.
    const nodes = new Map()
    const meet = (key, x, z, row, g, hub, at) => {
      let n = nodes.get(key)
      if (!n) nodes.set(key, (n = { x, z, hub, joins: [] }))
      n.joins.push({ row, g, at })
    }
    all.forEach(({ g, cord }, row) => {
      rows.push({ g, cord })
      const line = lineOf(g, ground, TIDAL.ds)
      if (!line) return
      const rnd = mulberry32(hashOf((g.key ?? 'strand' + g.id) + 'tidal'))
      const phaseOf = phaseAlong(rnd)
      const ends = cord ? ['hub', 'hub'] : [g.a === 'h' ? 'hub' : 'foot', g.b === 'h' ? 'hub' : 'foot']
      buildBody(B, row, g, line, ends, cord, ground, rnd, phaseOf)
      buildLaminae(B, row, g, line, ends, cord, ground, rnd, phaseOf)
      const P = g.pts
      const n = P.length / 3
      const colony = cord ? null : g.colony
      const keyA = cord ? 'H' + S.hubs[g.a].colony : colony + ':' + g.a
      const keyB = cord ? 'H' + S.hubs[g.b].colony : colony + ':' + g.b
      // (A hub is one node whether a strand or a colony's join reaches it.)
      const norm = (k) => (k.endsWith(':h') ? 'H' + k.split(':')[0] : k)
      meet(norm(keyA), P[0], P[2], row, g, ends[0] === 'hub', 0)
      meet(norm(keyB), P[3 * (n - 1)], P[3 * (n - 1) + 2], row, g, ends[1] === 'hub', g.len ?? 0)
    })
    for (const n of nodes.values()) {
      // (Its pool's presence is its most established live join's; with none, it recedes with the last of them.)
      const live = n.joins.filter((j) => j.g.live !== false)
      const best = (live.length ? live : n.joins).reduce((a, b) => ((b.g.carried ?? 0) > (a.g.carried ?? 0) ? b : a))
      const R = n.hub ? TIDAL.pool.hub : TIDAL.pool.foot
      buildPool(B, best.row, n.x, n.z, R, ground, best.g.len ?? 1, mulberry32(hashOf(n.x.toFixed(2) + n.z.toFixed(2)))(), best.at)
    }
    const geo = B.geometry()
    const old = N.mesh
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3.5
    if (old) {
      group.current?.remove(old)
      old.geometry.dispose()
    }
    group.current?.add(mesh)
    const presence = new Float32Array(Math.max(1, rows.length))
    // (A join new to the network grows in from nothing; at the first build, each is as its record has it.)
    const first = N.rows.length === 0
    rows.forEach((r, k) => {
      const was = before.get(r.g.key ?? 's' + r.g.id)
      presence[k] = was ?? (first ? target(r) : 0)
    })
    Object.assign(N, { keys, rows, mesh, presence })
  }

  useEffect(() => {
    rebuild()
    return () => {
      const N = net.current
      if (N.mesh) N.mesh.geometry.dispose()
      N.mesh = null
      N.keys = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [support, material])

  useFrame((state) => {
    const S = support
    const N = net.current
    if (!S || !N.mesh) return
    if ((S.netVersion ?? 0) !== N.version) {
      N.version = S.netVersion ?? 0
      rebuild()
    }
    material.uniforms.uTime.value = state.clock.elapsedTime
    // (Its presence eases in the simulation's own time: a seek in it lands in the state it reaches, rather than easing
    // there on camera, and a paused simulation holds.)
    const n = S.n ?? 0
    const dt = N.lastN == null ? 0 : Math.max(0, n - N.lastN) * SIM_STEP
    N.lastN = n
    driveTissue(S, N, material, dt, target)
  })

  return <group ref={group} visible={visible} />
}
