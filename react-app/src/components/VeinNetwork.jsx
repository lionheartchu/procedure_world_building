import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../lib/noise'
import { TISSUE, driveTissue, hashOf, lineOf, smooth } from './LivingTissue'
import { VEIN } from './VeinStudy'

/**
 * B03b-6: the substrate vein across the network (the cumulative candidate), from the accepted local study (VeinStudy
 * `carry`, /habitat/b03veinc): the same material, carrying and settling, drawn on every join and cord of the support's
 * network as one tissue.
 * - A colony's own joins: fine, grounded, subordinate to the residents; finer and more sunk while latent.
 * - Cords between colonies: broader, thicker, denser and more layered as they are established; embedded and quiet while
 *   latent.
 * - Junctions: each end dives into the ground, as a root into a resident's foot or a hub; no object, pool or node.
 * - Its presence from its record (carried, use), eased in the simulation's time: a join that leaves the network
 *   recedes, a new one grows in.
 * - Its resting motion is less than the study's (uRest), so its ordinary breathing is not taken for a transmission; its
 *   fullness where matter passes is the study's, and no longer runs ahead of the matter (uAhead).
 *
 * B03b-7 (`refine`, the final candidate; b03net is drawn without it): grounding and continuity.
 * - It follows the ground's curvature across its width, not only its slope (laid flat across a crest, its sides stood off
 *   the ground).
 * - Its ends go into the ground as a root does: flatter and a little wider, its top at the surface, reaching the foot or
 *   hub itself (they had thinned to a point before it, as strips cut off, and the matter crossed bare ground between
 *   them); quiet at rest, present where matter passes, which they lift and hold.
 * - No wire: its least width a little more, its width its own along it (more on an established cord), its section a
 *   little thicker and less turned, so its edges are not blades.
 */

// (The support's world step, s: lib/support.js STEP.)
const SIM_STEP = 0.1

export const NET = {
  ds: 0.025,
  around: 28,
  // Where an end dives into the ground: at a resident's foot, at a hub (gone within [0] of it, full from [1]; m).
  footEnds: [0.05, 0.36],
  hubEnds: [0.06, 0.5],
  // Its swells: about one per this length of it (m), each about this wide (m).
  swellEvery: 1.1,
  swellWidth: 0.22,
  // Its resting motion against the study's: its swells' lift, emergence and turn, its breathing.
  rest: 0.38,
  // Its fullness ahead of the matter's middle, against the study's spread.
  ahead: 0.55,
  // The parcels it follows at once, the strongest kept (a whole network's: more than a study's twelve).
  parcels: 16,
}

const VERTEX = /* glsl */ `
  attribute float aU;
  attribute vec2 aRing;
  attribute vec3 aSpine;
  attribute vec3 aFrame;
  attribute vec4 aShape;
  attribute vec4 aVary;
  attribute float aLink;
  // Its phase offset, cord (1) or a colony's own join (0), the sign of its turn, its length.
  attribute vec4 aRow;
  #ifdef REFINE
    // Its width's own variation along it; its ends (0 at a foot or hub, 1 from 0.45 m); the ground's curvature across.
    attribute vec4 aForm;
  #endif
  uniform float uTime;
  uniform vec4 uGeo;
  uniform vec4 uGeo2;
  uniform vec4 uPer;
  uniform vec4 uPh;
  uniform vec2 uSign;
  uniform vec4 uTx;
  uniform vec4 uTx2;
  uniform vec4 uParcels[32];
  uniform vec4 uPresence[32];
  uniform float uRest;
  uniform float uAhead;
  varying vec3 vW;
  varying vec3 vN;
  varying vec3 vAx;
  varying vec3 vAy;
  varying vec3 vTan;
  varying vec2 vAB;
  varying vec2 vQ;
  varying float vU;
  varying float vGround;
  varying float vF;
  varying float vE;
  varying float vP;
  varying float vCord;
  varying float vEst;
  #include <fog_pars_vertex>
  float wave(float per, float ph) {
    return sin(6.2831853 * uTime / per + ph);
  }
  float presenceOf(float row) {
    int r = int(row + 0.5);
    if (r >= 128) return 1.0;
    vec4 v = uPresence[r / 4];
    int c = r - (r / 4) * 4;
    return c == 0 ? v.x : c == 1 ? v.y : c == 2 ? v.z : v.w;
  }
  void main() {
    float P = presenceOf(aLink);
    float est = smoothstep(0.25, 0.85, P);
    float cordK = aRow.y;
    // Matter in it, on its own join or cord.
    float F = 0.0;
    float S = 0.0;
    for (int i = 0; i < 16; i++) {
      vec4 a = uParcels[2 * i];
      vec4 b = uParcels[2 * i + 1];
      if (a.w <= 0.0 || abs(a.x - aLink) > 0.5) continue;
      float db = (a.y - aU) * b.y;
      if (db < -0.25) continue;
      float body = a.z;
      float sig = b.x < 0.5 ? 0.25 + 0.45 * body : 0.6 + 0.5 * body;
      float d0 = db - 0.35 * body;
      // (Ahead of the matter's middle its fullness falls away sooner: it is the matter's, not an anticipation of it.)
      float sd = d0 < 0.0 ? sig * uAhead : sig;
      float w = exp(-(d0 / sd) * (d0 / sd));
      if (d0 > 0.0) w = max(w, exp(-d0 / b.z));
      w *= a.w;
      if (b.x < 0.5) F = max(F, w);
      else S = max(S, w);
    }
    float M = clamp(F + 0.5 * S, 0.0, 1.2);
    float Mt = min(M, 1.0);
    float e = aShape.x;
    #ifdef REFINE
      e = aForm.y;
    #endif
    float ph0 = aRow.x;
    // Its swells rise and settle, each at its own pace, under a slower swell of the whole; its resting motion is
    // uRest of the study's (its swells' lift, emergence and turn; its breathing), never still.
    float slow = 0.82 + 0.18 * wave(47.0, uPh.x * 1.7 + 0.4 + ph0);
    float r1 = (0.5 + 0.5 * wave(uPer.x, uPh.x + ph0 + 0.6 * aVary.z)) * slow;
    float r2 = (0.5 + 0.5 * wave(uPer.y, uPh.y + ph0 + 0.6 * aVary.z)) * slow;
    float Hn = clamp(aShape.y * r1 + aShape.z * r2, 0.0, 1.0) * uRest;
    float H = uGeo.z * Hn;
    float breathe = 1.0 + uGeo2.w * uRest * aVary.x * wave(uPer.w, uPh.w + ph0 + 2.0 * aVary.z);
    float tw = uSign.x * aShape.y * (0.45 + 0.55 * r1) + uSign.y * aShape.z * (0.45 + 0.55 * r2);
    float twist0 = 0.22;
    #ifdef REFINE
      // (Less turned along it: turned, its thin edges read as blades.)
      twist0 = 0.15;
    #endif
    tw = aRow.z * uGeo2.x * uRest * tw + twist0 * aVary.w + 0.1 * uRest * aVary.w * wave(uPer.z, uPh.z + ph0 + aVary.z);
    tw *= 1.0 - uTx.z * Mt;
    float lat = uGeo.w * aShape.w * (1.0 - 0.3 * uRest + 0.3 * uRest * wave(uPer.w * 1.27, uPh.w + ph0 + 1.3)) * (1.0 - uTx.w * Mt);
    // Its standing in the network: a colony's own join fine and subordinate, fuller as it is used; a cord broader,
    // thicker and more layered as it is established, and embedded while latent.
    // (An established cord up to about 20 cm across: no broader than a colony's own joins, from above it was a hairline
    // between the colonies.)
    float wide = mix(0.62 + 0.25 * est, 0.7 + 1.0 * est, cordK);
    float flare = 1.0;
    float thick = 1.0;
    float endIn = 1.25;
    float holdAt = e;
    #ifdef REFINE
      // (No wire: its least width a little more; its width its own along it, more on an established cord.)
      wide = max(wide, mix(0.72, 0.8, cordK)) * (1.0 + mix(0.22, 0.32, cordK * est) * aForm.x);
      thick = 1.15;
      // (Into the ground at its ends as a root: flatter and a little wider, its top at the surface, never a point; and
      // where matter passes there, it holds it.)
      flare = 1.0 + 0.35 * (1.0 - e);
      endIn = 0.86;
      holdAt = 0.45 + 0.55 * e;
    #endif
    float a = uGeo.x * (0.45 + 0.55 * e) * breathe * wide * flare + uTx.x * Mt * holdAt;
    float b = uGeo.y * (0.6 + 0.4 * e) * (1.0 + 0.2 * aVary.y) * mix(1.0, 0.9 + 0.5 * est, cordK) * thick + uTx.y * Mt * holdAt;
    float sinkF = mix(uGeo2.y, uGeo2.z, Hn * (1.0 - Mt)) + (1.0 - est) * mix(0.12, 0.3, cordK) * (1.0 - Mt);
    sinkF = mix(endIn, sinkF, smoothstep(0.0, 0.7, e)) - uTx2.x * Mt * holdAt;
    float ext = sqrt(a * a * sin(tw) * sin(tw) + b * b * cos(tw) * cos(tw));
    float yc = ext * (1.0 - 2.0 * sinkF) + H * e * (1.0 - Mt);
    float phi = aRing.x;
    float cp = cos(phi);
    float sp = sin(phi);
    vec2 el = vec2(a * cp, b * sp);
    float ct = cos(tw);
    float st = sin(tw);
    vec2 er = vec2(el.x * ct - el.y * st, el.x * st + el.y * ct);
    vec3 T = vec3(aFrame.x, 0.0, aFrame.y);
    vec3 Sd = vec3(-aFrame.y, 0.0, aFrame.x);
    vec3 Up = vec3(0.0, 1.0, 0.0);
    float x = lat + er.x;
    float across = aFrame.z * x;
    #ifdef REFINE
      // (The ground's curvature across it, so it lies on a crest or in a hollow rather than standing off it.)
      across += aForm.z * x * x;
    #endif
    vec3 p = aSpine + Sd * x + Up * (yc + er.y + across);
    vec2 n2 = normalize(vec2(cp / max(a, 1e-4), sp / max(b, 1e-4)));
    vec2 nr = vec2(n2.x * ct - n2.y * st, n2.x * st + n2.y * ct);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vW = world.xyz;
    vN = normalize(mat3(modelMatrix) * (Sd * nr.x + Up * nr.y));
    vAx = normalize(mat3(modelMatrix) * (Sd * ct + Up * st));
    vAy = normalize(mat3(modelMatrix) * (-Sd * st + Up * ct));
    vTan = normalize(mat3(modelMatrix) * T);
    vAB = vec2(max(a, 1e-4), max(b, 1e-4));
    vQ = vec2(cp, sp);
    vU = aU;
    vGround = (modelMatrix * vec4(aSpine + Up * across, 1.0)).y;
    vF = M;
    vE = e;
    vP = P;
    vCord = cordK;
    vEst = est;
    vec4 mv = viewMatrix * world;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uLightDir;
  uniform vec3 uSky;
  uniform vec3 uPearl;
  uniform vec3 uLav;
  uniform vec3 uBlue;
  uniform vec3 uSmoky;
  uniform vec3 uCore;
  uniform vec4 uOptic;
  uniform vec4 uDens;
  uniform vec4 uDens2;
  uniform vec4 uSurf;
  uniform vec4 uSurf2;
  uniform vec4 uMat;
  uniform vec4 uTx2;
  uniform float uPass;
  uniform float uWall;
  varying vec3 vW;
  varying vec3 vN;
  varying vec3 vAx;
  varying vec3 vAy;
  varying vec3 vTan;
  varying vec2 vAB;
  varying vec2 vQ;
  varying float vU;
  varying float vGround;
  varying float vF;
  varying float vE;
  varying float vP;
  varying float vCord;
  varying float vEst;
  #include <fog_pars_fragment>
  float hash1(float n) {
    return fract(sin(n * 91.3458) * 47453.5453);
  }
  // (A restrained play of colour: lilac, rose, a pale blue; never through green.)
  vec3 pearlFilm(float hf) {
    return hf < 0.333 ? mix(vec3(0.93, 0.87, 1.0), vec3(1.0, 0.88, 0.95), hf * 3.0) : hf < 0.667 ? mix(vec3(1.0, 0.88, 0.95), vec3(0.85, 0.91, 1.0), (hf - 0.333) * 3.0) : mix(vec3(0.85, 0.91, 1.0), vec3(0.93, 0.87, 1.0), (hf - 0.667) * 3.0);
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
    float nv = dot(N, V);
    // (Its far side: what lies behind is in the chord through it.)
    if (nv <= 0.0) discard;
    // The view ray through its cross-section: from here to where it leaves the body, or meets the ground.
    vec3 rd = -V;
    vec2 q0 = vQ / max(length(vQ), 1e-4);
    vec2 dq = vec2(dot(rd, vAx) / vAB.x, dot(rd, vAy) / vAB.y);
    float dd = dot(dq, dq);
    float tExit = dd > 1e-8 ? max(0.0, -2.0 * dot(q0, dq) / dd) : 0.0;
    float tG = rd.y < -1e-3 ? max(0.0, (vW.y - vGround) / (-rd.y)) : 1e3;
    float tMax = min(min(tExit, tG), 0.45);
    float along = dot(rd, vTan);
    // (Two passes: its body behind the matter, its near wall and surface in front of it.)
    float tMid = 0.5 * tExit;
    // A cord, as it is established, is more layered and denser.
    float bandsN = uOptic.y * mix(1.0, 1.35, vCord);
    float densK = uOptic.x * mix(1.0, 0.9 + 0.5 * vEst, vCord);
    vec3 C = vec3(0.0);
    float Tr = 1.0;
    float dt = tMax / 6.0;
    for (int k = 0; k < 6; k++) {
      float t = (float(k) + 0.5) * dt;
      vec2 q = q0 + dq * t;
      float rho = min(length(q), 1.0);
      float nearWall = (t < tMid && rho > uWall) ? 1.0 : 0.0;
      float take = uPass < -0.5 ? 1.0 : uPass < 0.5 ? 1.0 - nearWall : nearWall;
      float u = vU + along * t;
      float beta = (1.0 - rho) + 0.05 * sin(u * 7.3 + 1.7) + 0.03 * sin(u * 19.1 + 0.4);
      float nb = beta * bandsN;
      float bi = floor(nb);
      float bf = fract(nb);
      float h = hash1(bi + 7.0);
      vec3 c;
      float sig;
      float mq0 = min(vF, 1.0);
      float core = step(uOptic.z, beta);
      if (core > 0.5) {
        c = uCore;
        sig = uDens2.y * (1.0 - uMat.w * mq0);
      } else if (h < 0.3) {
        c = uPearl;
        sig = uDens.x;
      } else if (h < 0.55) {
        c = uLav;
        sig = uDens.y;
      } else if (h < 0.8) {
        c = uBlue;
        sig = uDens.z;
      } else {
        c = uSmoky;
        sig = uDens.w;
      }
      float line = (1.0 - smoothstep(0.0, 0.12, bf)) * (1.0 - core);
      vec3 film = pearlFilm(fract(2.0 * beta + 0.8 * nv));
      c = mix(c, mix(vec3(1.0), film, uSurf2.z * (1.0 - nv)), uDens2.w * line);
      float lineSig = uDens2.z * (1.0 + min(uMat.x, 0.0) * mq0);
      sig = mix((sig + uDens2.x * (1.0 - core)) * (1.0 + uMat.x * mq0 * (1.0 - core)), lineSig, line) * densK;
      float ak = (1.0 - exp(-sig * dt)) * take;
      C += Tr * ak * c;
      Tr *= 1.0 - ak;
    }
    vec3 L = normalize(uLightDir);
    float back = pow(max(dot(rd, L), 0.0), 3.0);
    C *= 0.84 + 0.32 * back + 0.12 * max(dot(N, L), 0.0);
    C *= mix(vec3(1.0), pearlFilm(fract(0.45 * vU + 0.9 * nv)) * 1.06, uTx2.y * (1.0 - nv));
    float a = 1.0 - Tr;
    float Fr = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    vec3 Hh = normalize(L + V);
    float nh = max(dot(N, Hh), 0.0);
    float spec = pow(nh, uSurf.w) * uSurf.z + pow(nh, uSurf2.y) * uSurf2.x;
    float mq = min(vF, 1.0);
    spec *= 1.0 - uMat.z * mq;
    Fr *= 1.0 - uMat.y * mq;
    float enter = mix(uSurf2.w, 1.0, smoothstep(0.15, 0.75, vE));
    float skin = uPass > -0.5 && uPass < 0.5 ? 0.0 : 1.0;
    spec *= enter * skin;
    Fr *= enter * skin;
    vec3 col = C + Fr * uSky * uSurf.x + spec * vec3(1.0, 0.98, 1.0);
    a = clamp(a + Fr * uSurf.y + spec * 0.5, 0.0, 0.96);
    float contact = smoothstep(0.0, 0.01, vW.y - vGround);
    // How present it is: a colony's own join always, more as it is used; a cord as it is established; gone with a join
    // no longer in the network.
    float seen = mix(mix(0.8, 1.0, vEst), mix(0.35, 1.0, vEst), vCord) * smoothstep(0.0, 0.18, vP);
    #ifdef REFINE
      // (Its ends quiet at rest, going into the ground; present where matter passes through them.)
      seen *= mix(mix(0.4, 1.0, smoothstep(0.0, 0.55, vE)), 1.0, mq);
    #endif
    col *= contact * seen;
    a *= contact * seen;
    gl_FragColor = vec4(fogged(col, a), a);
  }
`

/** Its rows (a colony's own joins and the cords) as one geometry, each from its own route. */
function buildNetwork(rows, groundAt) {
  const J = NET.around
  const at = { aU: [], aRing: [], aSpine: [], aFrame: [], aShape: [], aVary: [], aLink: [], aRow: [], aForm: [] }
  const pos = []
  const idx = []
  rows.forEach(({ g, cord }, row) => {
    const line = lineOf(g, groundAt, NET.ds)
    if (!line) return
    const { count, xs, zs, us, gs, tx, tz, L } = line
    const rnd = mulberry32(hashOf((g.key ?? 'strand' + g.id) + 'vein-net'))
    const sd = Array.from({ length: 10 }, () => rnd() * 6.2832)
    const rowPhase = rnd() * 6.2832
    const rowSign = rnd() < 0.5 ? -1 : 1
    // Its ends: into a resident's foot or a hub.
    const endA = cord || g.a === 'h' ? NET.hubEnds : NET.footEnds
    const endB = cord || g.b === 'h' ? NET.hubEnds : NET.footEnds
    // Its swells, spaced along it, alternating between its two paces.
    const n = Math.max(1, Math.round(L / NET.swellEvery))
    const sw = Math.min(NET.swellWidth, (0.35 * L) / n)
    const swells = Array.from({ length: n }, (_, k) => [((k + 0.5 + 0.3 * (rnd() - 0.5)) * L) / n, k % 2])
    const base = pos.length / 3
    for (let i = 0; i <= count; i++) {
      const u = us[i]
      const f = u / L
      const e = smooth(endA[0], endA[1], u) * smooth(endB[0], endB[1], L - u)
      let g1 = 0
      let g2 = 0
      for (const [c, k] of swells) {
        const v = Math.exp(-(((u - c) / sw) ** 2))
        if (k === 0) g1 += v
        else g2 += v
      }
      // (Its variations per metre of it, as the study's on its 1.65 m join.)
      const m = (0.6 * Math.sin(6.2832 * 0.48 * u + sd[0]) + 0.4 * Math.sin(6.2832 * 1.03 * u + sd[1])) * Math.sin(Math.PI * f)
      const nw = 0.6 * Math.sin(6.2832 * 1.4 * u + sd[2]) + 0.4 * Math.sin(6.2832 * 2.5 * u + sd[3])
      const nh = 0.6 * Math.sin(6.2832 * 1.15 * u + sd[4]) + 0.4 * Math.sin(6.2832 * 2.2 * u + sd[5])
      const ph = 0.8 * Math.sin(6.2832 * 0.8 * u + sd[6])
      const tb = Math.sin(6.2832 * 0.36 * u + sd[7]) * Math.sin(Math.PI * f)
      const sx = -tz[i]
      const sz = tx[i]
      const slope = (groundAt(xs[i] + sx * 0.06, zs[i] + sz * 0.06) - groundAt(xs[i] - sx * 0.06, zs[i] - sz * 0.06)) / 0.12
      // (B03b-7: the ground's curvature across it; its ends reaching the node; its width's own variation along it.)
      const gL = groundAt(xs[i] - sx * 0.08, zs[i] - sz * 0.08)
      const gR = groundAt(xs[i] + sx * 0.08, zs[i] + sz * 0.08)
      const curv = Math.max(-6, Math.min(6, (gL + gR - 2 * gs[i]) / (2 * 0.08 * 0.08)))
      const eR = smooth(0, 0.45, u) * smooth(0, 0.45, L - u)
      const wS = 0.6 * Math.sin(6.2832 * 0.42 * u + sd[8]) + 0.4 * Math.sin(6.2832 * 0.95 * u + sd[9])
      for (let j = 0; j <= J; j++) {
        pos.push(xs[i], gs[i], zs[i])
        at.aU.push(u)
        at.aRing.push((j / J) * Math.PI * 2, 0)
        at.aSpine.push(xs[i], gs[i], zs[i])
        at.aFrame.push(tx[i], tz[i], slope)
        at.aShape.push(e, Math.min(1, g1), Math.min(1, g2), m)
        at.aVary.push(nw, nh, ph, tb)
        at.aLink.push(row)
        at.aRow.push(rowPhase, cord ? 1 : 0, rowSign, L)
        at.aForm.push(wS, eR, curv, 0)
      }
    }
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < J; j++) {
        const a = base + i * (J + 1) + j
        const b = a + J + 1
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const sizes = { aU: 1, aRing: 2, aSpine: 3, aFrame: 3, aShape: 4, aVary: 4, aLink: 1, aRow: 4, aForm: 4 }
  for (const [name, k] of Object.entries(sizes)) geo.setAttribute(name, new THREE.Float32BufferAttribute(at[name], k))
  geo.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1))
  return geo
}

/** B03b-6: the substrate vein on every join and cord of the support's network; `refine`, B03b-7's final candidate. */
export default function VeinNetwork({ support, refine = false, visible = true }) {
  const V = VEIN.carry
  // Two materials (its body, its near wall) sharing their uniforms but for which pass they draw.
  const materials = useMemo(() => {
    const C = V.colours
    const K = V.look
    const rnd = mulberry32(hashOf('vein-net-phase'))
    const shared = {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uPresence: { value: Array.from({ length: TISSUE.rows / 4 }, () => new THREE.Vector4(1, 1, 1, 1)) },
      uParcels: { value: Array.from({ length: NET.parcels * 2 }, () => new THREE.Vector4()) },
      uTime: { value: 0 },
      uRest: { value: NET.rest },
      uAhead: { value: NET.ahead },
      uGeo: { value: new THREE.Vector4(...V.geo) },
      uGeo2: { value: new THREE.Vector4(...V.geo2) },
      uPer: { value: new THREE.Vector4(...V.per) },
      uPh: { value: new THREE.Vector4(rnd() * 6.2832, rnd() * 6.2832, rnd() * 6.2832, rnd() * 6.2832) },
      uSign: { value: new THREE.Vector2(...(V.sign ?? [1, -1])) },
      uDens: { value: new THREE.Vector4(...K.dens) },
      uDens2: { value: new THREE.Vector4(...K.dens2) },
      uSurf: { value: new THREE.Vector4(...K.surf) },
      uSurf2: { value: new THREE.Vector4(...K.surf2) },
      uMat: { value: new THREE.Vector4(...K.mat) },
      uTx: { value: new THREE.Vector4(...K.tx) },
      uTx2: { value: new THREE.Vector4(...K.tx2) },
      uOptic: { value: new THREE.Vector4(...V.optic) },
      uPearl: { value: new THREE.Color(C.pearl) },
      uLav: { value: new THREE.Color(C.lavender) },
      uBlue: { value: new THREE.Color(C.blue) },
      uSmoky: { value: new THREE.Color(C.smoky) },
      uCore: { value: new THREE.Color(C.core) },
      uSky: { value: new THREE.Color(C.sky) },
      uLightDir: { value: new THREE.Vector3(...TISSUE.light).normalize() },
      uWall: { value: K.wall },
    }
    const make = (pass) =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        fog: true,
        defines: refine ? { REFINE: '' } : {},
        uniforms: { ...shared, uPass: { value: pass } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
    return [make(0), make(1)]
  }, [V, refine])
  const material = materials[0]
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])
  const net = useRef({ version: -1, keys: '', rows: [], meshes: null, presence: null, moving: new Map(), arrived: [], lastN: null })
  const group = useRef(null)

  // Its presence from its record (as the tidal tissue's).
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
    const rows = [...joins.map((g) => ({ g, cord: false })), ...strands.map((g) => ({ g, cord: true }))].filter(
      ({ g }) => g.live !== false || (before.get(g.key ?? 's' + g.id) ?? 0) > 0.02,
    )
    const keys = rows.map((x) => x.g.key ?? 's' + x.g.id).join('|')
    if (keys === N.keys && N.meshes) return
    const geo = buildNetwork(rows, (x, z) => S.groundAt(x, z))
    if (N.meshes) {
      const old = N.meshes[0].geometry
      N.meshes.forEach((m) => (m.geometry = geo))
      old.dispose()
    } else {
      // (Its body before b01i's matter (3), its near wall after it: the matter lies within it.)
      N.meshes = materials.map((m, k) => {
        const mesh = new THREE.Mesh(geo, m)
        mesh.frustumCulled = false
        mesh.renderOrder = k === 0 ? V.look.order : V.look.wallOrder
        group.current?.add(mesh)
        return mesh
      })
    }
    const presence = new Float32Array(Math.max(1, rows.length))
    // (A join new to the network grows in from nothing; at the first build, each is as its record has it.)
    const first = N.rows.length === 0
    rows.forEach((r, k) => {
      const was = before.get(r.g.key ?? 's' + r.g.id)
      presence[k] = was ?? (first ? target(r) : 0)
    })
    Object.assign(N, { keys, rows, presence })
  }

  useEffect(
    () => () => {
      const N = net.current
      if (N.meshes) {
        N.meshes.forEach((m) => group.current?.remove(m))
        N.meshes[0].geometry.dispose()
      }
      N.meshes = null
      N.keys = ''
      N.rows = []
    },
    [support, materials],
  )

  useFrame((state) => {
    const S = support
    const N = net.current
    if (!S) return
    if (!N.meshes || (S.netVersion ?? 0) !== N.version) {
      N.version = S.netVersion ?? 0
      rebuild()
    }
    material.uniforms.uTime.value = state.clock.elapsedTime
    // (Its presence eases in the simulation's own time; its settling is the study's, about five seconds.)
    const n = S.n ?? 0
    const dt = N.lastN == null ? 0 : Math.max(0, n - N.lastN) * SIM_STEP
    N.lastN = n
    driveTissue(S, N, material, dt, target, V.look.settle ?? 1, NET.parcels)
  })

  return <group ref={group} visible={visible} />
}
