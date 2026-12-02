import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mulberry32 } from '../lib/noise'
import { TISSUE, driveTissue, hashOf, lineOf, smooth } from './LivingTissue'

/**
 * B03b-3, Substrate Veins: a local art-direction study on one join (colony 6, #2 to #3, the join a real gift takes at
 * 141 s), before any network. A: a thick, clear ribbon (a lens in section) along the matter's own path, attached to the
 * ground with a gentle twist along it; at its swells it turns up onto its edge, one way or the other, and settles back;
 * it dives into the ground at both feet. Its interior is clear, laminated as agate along its outline, seen through its
 * real thickness: each pixel follows the view ray through its section (to where it leaves it, or meets the ground) and
 * gathers the layers it crosses, so its bands show most where it turns edge on. Its surface is glassy. It breathes on
 * its own; where matter passes it lies down over it, drawn taut, wider round it, its core clearer and its bands deeper.
 * (A first, rounder body read as a milky white worm and hid the matter.) B: two braided strands of the same material.
 *
 * B03b-4, the refined tissue (`mineral`): A's form and motion, a soft mineral body of its own (smoky lavender, grey-blue,
 * muted violet, a faint pearl play), denser through its thickness, its surface satin, no white rim or bright ends. It
 * is drawn before b01i's matter: drawn after it, as A is, it lay over the matter everywhere on screen (neither writes
 * depth), and its veil (its laminations, its reflection, its highlight) dulled the matter's structure and colour.
 * Where matter passes it is fuller, drawn taut and clearer, its own reflection and laminations giving way.
 */

/**
 * A variant's material: its laminations' densities (pearl, lavender, grey-blue, violet, per m); [a base density in
 * all of them, its core's, its milky lines', how white those lines are]; its surface [reflection, the reflection's
 * opacity, highlight, its sharpness], [sheen, its breadth, colour on its lines, quiet where it enters the ground]; with
 * matter [its laminations' density (+ denser, − clearer), reflection cleared, highlight cleared, core cleared]; fuller
 * [width, thickness (m), turn let go, meander let go], [risen round it, a pearl play over its body]; and where it is
 * drawn: after b01i's matter (3) or before it.
 */
const LOOK_A = {
  dens: [12, 24, 26, 30],
  dens2: [0, 0.35, 30, 0.75],
  surf: [0.85, 0.5, 1.2, 120],
  surf2: [0.1, 18, 0.6, 0.3],
  mat: [0.3, 0.4, 0.65, 0.6],
  tx: [0.016, 0.004, 0.55, 0.85],
  tx2: [0, 0, 0, 0],
  order: 3.5,
}

// (The support's world step, s: lib/support.js STEP.)
const SIM_STEP = 0.1

export const VEIN = {
  join: '6:2-3',
  ds: 0.02,
  around: 32,
  /** Where it dives into the ground at either foot: gone within [0] of it, its full size from [1] (m). */
  ends: [0.05, 0.36],
  /** A, an agate ribbon: one body. */
  agate: {
    strands: 1,
    // Half width, half thickness (m); how far a swell lifts (m); how far it meanders aside (m).
    geo: [0.058, 0.016, 0.022, 0.03],
    // How far a swell turns onto its edge (rad); how much of it is sunk, lying and in a swell (fraction of its height);
    // width breathing.
    geo2: [1.2, 0.42, 0.12, 0.12],
    // Periods (s): swell 1, swell 2, lean, breathing.
    per: [9.5, 13.5, 12.0, 11.0],
    // Its swells: centre (fraction of the join), width (m).
    humps: [
      [0.3, 0.22],
      [0.68, 0.2],
    ],
    // Which way each swell turns.
    sign: [1, -1],
    // Density, bands across its depth, where its clear core begins (fraction of its depth from the skin).
    optic: [1.0, 4.5, 0.62, 0],
    look: LOOK_A,
  },
  /** B, braided strands: two, winding loosely round the path, drawn together where matter passes. */
  braid: {
    strands: 2,
    geo: [0, 0.02, 0.04, 0.025],
    geo2: [0, 0.5, 0.3, 0.12],
    per: [10.5, 14.0, 12.5, 9.5],
    humps: [
      [0.35, 0.25],
      [0.72, 0.2],
    ],
    // Turns over the join, orbit radius (m), strand radius (m), the second strand's radius (fraction).
    braid: [1.6, 0.03, 0.02, 0.8],
    sign: [1, -1],
    optic: [1.0, 3.5, 0.55, 0],
    look: LOOK_A,
  },
  // (Its laminations' colour by chroma, not darkness: paler, they all read as one pale lavender-white.)
  colours: { pearl: '#F6F3FC', lavender: '#C6B8EE', blue: '#9AAEE6', smoky: '#8877CC', core: '#E4E0F6', sky: '#ECE8F8' },
}

// B03b-4: the refined tissue, A's form and motion with a material of its own. (A read as a narrow extension of the
// residents' white membranes.)
VEIN.mineral = {
  ...VEIN.agate,
  look: {
    // Denser through its thickness (a base in all its laminations, a fuller core), so its depth is in its body: thin
    // at its edges, deeper where thick; its laminations tonal, its milky lines faint.
    dens: [4, 10, 12, 14],
    dens2: [12, 5, 12, 0.25],
    // Satin: a quiet reflection, a soft broad highlight, quieter still where it enters the ground.
    surf: [0.35, 0.2, 0.35, 48],
    surf2: [0.1, 10, 0.3, 0.15],
    // With matter: clearer (its laminations and base give way), its reflection and highlight quiet.
    mat: [-0.8, 0.85, 0.85, 0.7],
    // Fuller round it and risen to hold it, drawn taut.
    tx: [0.022, 0.012, 0.7, 0.9],
    tx2: [0.25, 0.15, 0, 0],
    order: 2.95,
  },
  // (Its laminations apart by hue, a cooler grey-blue and a warmer muted violet, near the ground's lightness: all
  // lighter than the ground, it read pale and milky.)
  colours: { pearl: '#D2CBE6', lavender: '#A094CB', blue: '#8798C8', smoky: '#8673B6', core: '#B0A7D2', sky: '#CFCAE4' },
}

// B03b-5: the refined tissue carrying the matter within it. Drawn in two passes, its body behind the matter and its
// near wall and surface in front of it, so the matter is seen inside a thin wall rather than laid on the tissue. Where
// matter is, it is fuller (a bolus round the matter's lit core), taut, and clearer only in part, its wall and outline
// kept; it settles over about five seconds, as a resident's fullness does (B02f). (Clearing it by 70–85%, the tissue all
// but vanished round the matter and the two read as separate objects.)
VEIN.carry = {
  ...VEIN.mineral,
  look: {
    ...VEIN.mineral.look,
    mat: [-0.45, 0.5, 0.6, 0.5],
    tx: [0.04, 0.018, 0.7, 0.9],
    // Its near wall: the samples of the view ray before its middle and outside this depth (of its radius), drawn after
    // the matter (wallOrder); the rest before it (order).
    wall: 0.78,
    wallOrder: 3.05,
    settle: 1.8,
  },
}

const VERTEX = /* glsl */ `
  attribute float aU;
  attribute vec2 aRing;
  attribute vec3 aSpine;
  attribute vec3 aFrame;
  attribute vec4 aShape;
  attribute vec4 aVary;
  uniform float uTime;
  uniform float uLen;
  uniform vec4 uGeo;
  uniform vec4 uGeo2;
  uniform vec4 uPer;
  uniform vec4 uPh;
  uniform vec4 uBraid;
  uniform vec2 uSign;
  uniform vec4 uTx;
  uniform vec4 uTx2;
  uniform vec4 uParcels[24];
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
  #include <fog_pars_vertex>
  float wave(float per, float ph) {
    return sin(6.2831853 * uTime / per + ph);
  }
  void main() {
    // Matter in it (this join is row 0), as the other tissues read it.
    float F = 0.0;
    float S = 0.0;
    for (int i = 0; i < 12; i++) {
      vec4 a = uParcels[2 * i];
      vec4 b = uParcels[2 * i + 1];
      if (a.w <= 0.0 || abs(a.x) > 0.5) continue;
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
    float M = clamp(F + 0.5 * S, 0.0, 1.2);
    float Mt = min(M, 1.0);
    float e = aShape.x;
    // Its swells rise and settle, each at its own pace, under a slower swell of the whole; the phase varies along it
    // without running one way.
    float slow = 0.82 + 0.18 * wave(47.0, uPh.x * 1.7 + 0.4);
    float r1 = (0.5 + 0.5 * wave(uPer.x, uPh.x + 0.6 * aVary.z)) * slow;
    float r2 = (0.5 + 0.5 * wave(uPer.y, uPh.y + 0.6 * aVary.z)) * slow;
    float Hn = clamp(aShape.y * r1 + aShape.z * r2, 0.0, 1.0);
    float H = uGeo.z * Hn;
    float breathe = 1.0 + uGeo2.w * aVary.x * wave(uPer.w, uPh.w + 2.0 * aVary.z);
    // Its turn: a gentle twist along it, breathing; at a swell, onto its edge (each its own way) as it rises. Where
    // matter passes it lies down over it, drawn taut (its turn and meander let go), wider round it.
    float tw = uSign.x * aShape.y * (0.45 + 0.55 * r1) + uSign.y * aShape.z * (0.45 + 0.55 * r2);
    tw = uGeo2.x * tw + 0.22 * aVary.w + 0.1 * aVary.w * wave(uPer.z, uPh.z + aVary.z);
    // (Drawn taut it keeps part of its turn: pulled quite flat, its smooth top caught one long highlight, a white
    // bullet over the matter.)
    tw *= 1.0 - uTx.z * Mt;
    float lat = uGeo.w * aShape.w * (0.7 + 0.3 * wave(uPer.w * 1.27, uPh.w + 1.3)) * (1.0 - uTx.w * Mt);
    // (At its feet it keeps some width and goes under: tapering to nothing above ground it ended in a needle.)
    // (Fuller round it by a little: fuller still, its end at the receiver swelled into a bright pearl sausage.)
    float a = uGeo.x * (0.45 + 0.55 * e) * breathe + uTx.x * Mt * e;
    float b = uGeo.y * (0.6 + 0.4 * e) * (1.0 + 0.2 * aVary.y) + uTx.y * Mt * e;
    float sinkF = mix(uGeo2.y, uGeo2.z, Hn * (1.0 - Mt));
    sinkF = mix(1.25, sinkF, smoothstep(0.0, 0.7, e)) - uTx2.x * Mt * e;
    float ext = sqrt(a * a * sin(tw) * sin(tw) + b * b * cos(tw) * cos(tw));
    float yc = ext * (1.0 - 2.0 * sinkF) + H * e * (1.0 - Mt);
    #ifdef BRAID
      float k = aRing.y;
      float psi = 6.2831853 * uBraid.x * aU / uLen + k * 3.1415927 + 0.8 * (aShape.y * wave(uPer.z, uPh.z + k) + aShape.z * wave(uPer.z * 1.3, uPh.z + 2.0 + k));
      float Rb = uBraid.y * e * (0.8 + 0.2 * aVary.x) * (1.0 - 0.8 * Mt);
      float rk = uBraid.z * (k > 0.5 ? uBraid.w : 1.0) * e * breathe + 0.014 * Mt * e;
      a = rk;
      b = rk;
      tw = 0.0;
      lat += Rb * cos(psi);
      float sinkB = mix(1.25, mix(uGeo2.y, uGeo2.z, Hn), smoothstep(0.0, 0.7, e));
      yc = rk * (1.0 - 2.0 * sinkB) + Rb * 0.6 * sin(psi) + 0.5 * H * e;
    #endif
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
    vec3 p = aSpine + Sd * x + Up * (yc + er.y + aFrame.z * x);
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
    vGround = (modelMatrix * vec4(aSpine + Up * (aFrame.z * x), 1.0)).y;
    vF = M;
    vE = e;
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
    // (Drawn in two passes, its near wall (outside uWall, before the ray's middle) is apart from the rest: one pass
    // gathers its body behind the matter, the other its wall and surface in front of it; uPass −1, all of it at once.)
    float tMid = 0.5 * tExit;
    // Its bands, as agate's: concentric with its skin, wavering along it; a clearer core within.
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
      float nb = beta * uOptic.y;
      float bi = floor(nb);
      float bf = fract(nb);
      float h = hash1(bi + 7.0);
      vec3 c;
      float sig;
      // (Clear, with coloured laminations and fine milky lines between them: dense throughout, it was a milky worm
      // that hid the matter.)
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
      // (Its laminations' milky edges wide enough to be seen, a millimetre or two: thinner, it was clear glass.)
      // (Its coloured laminations dense enough to be seen from above, a few millimetres each in the ray; its milky
      // lines accents between them.)
      float line = (1.0 - smoothstep(0.0, 0.12, bf)) * (1.0 - core);
      // (Its milky lines, a play of colour on them edge on.)
      vec3 film = pearlFilm(fract(2.0 * beta + 0.8 * nv));
      c = mix(c, mix(vec3(1.0), film, uSurf2.z * (1.0 - nv)), uDens2.w * line);
      float lineSig = uDens2.z * (1.0 + min(uMat.x, 0.0) * mq0);
      sig = mix((sig + uDens2.x * (1.0 - core)) * (1.0 + uMat.x * mq0 * (1.0 - core)), lineSig, line) * uOptic.x;
      float ak = (1.0 - exp(-sig * dt)) * take;
      C += Tr * ak * c;
      Tr *= 1.0 - ak;
    }
    vec3 L = normalize(uLightDir);
    float back = pow(max(dot(rd, L), 0.0), 3.0);
    C *= 0.84 + 0.32 * back + 0.12 * max(dot(N, L), 0.0);
    // (A faint pearl play over its body, at grazing angles.)
    C *= mix(vec3(1.0), pearlFilm(fract(0.45 * vU + 0.9 * nv)) * 1.06, uTx2.y * (1.0 - nv));
    float a = 1.0 - Tr;
    // Its surface: a glassy skin, its rim bright edge on, a fine highlight along its curve.
    float Fr = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    vec3 Hh = normalize(L + V);
    float nh = max(dot(N, Hh), 0.0);
    float spec = pow(nh, uSurf.w) * uSurf.z + pow(nh, uSurf2.y) * uSurf2.x;
    // (Where matter is, its surface quieter, so the matter's own colour is what shows.)
    float mq = min(vF, 1.0);
    spec *= 1.0 - uMat.z * mq;
    Fr *= 1.0 - uMat.y * mq;
    // (Entering the substrate at its feet its surface quietens: smooth and lit there, its end read as a glossy tip.)
    float enter = mix(uSurf2.w, 1.0, smoothstep(0.15, 0.75, vE));
    // (Its surface is its near wall's: in the body's pass, none.)
    float skin = uPass > -0.5 && uPass < 0.5 ? 0.0 : 1.0;
    spec *= enter * skin;
    Fr *= enter * skin;
    vec3 col = C + Fr * uSky * uSurf.x + spec * vec3(1.0, 0.98, 1.0);
    a = clamp(a + Fr * uSurf.y + spec * 0.5, 0.0, 0.96);
    // Where it meets the substrate, it goes into it rather than being cut by it.
    float contact = smoothstep(0.0, 0.01, vW.y - vGround);
    col *= contact;
    a *= contact;
    gl_FragColor = vec4(fogged(col, a), a);
  }
`

function buildVein(link, groundAt, V, rnd) {
  const line = lineOf(link, groundAt, VEIN.ds)
  if (!line) return null
  const { count, xs, zs, us, gs, tx, tz, L } = line
  const J = VEIN.around
  const sd = Array.from({ length: 8 }, () => rnd() * 6.2832)
  const humps = V.humps.map(([c, w]) => [L * (c + 0.08 * (rnd() - 0.5)), w])
  const at = { aU: [], aRing: [], aSpine: [], aFrame: [], aShape: [], aVary: [] }
  const pos = []
  const idx = []
  for (let k = 0; k < V.strands; k++) {
    const base = pos.length / 3
    for (let i = 0; i <= count; i++) {
      const u = us[i]
      const f = u / L
      const e = smooth(VEIN.ends[0], VEIN.ends[1], u) * smooth(VEIN.ends[0], VEIN.ends[1], L - u)
      const g = humps.map(([c, w]) => Math.exp(-(((u - c) / w) ** 2)))
      const m = (0.6 * Math.sin(6.2832 * 0.8 * f + sd[0]) + 0.4 * Math.sin(6.2832 * 1.7 * f + sd[1])) * Math.sin(Math.PI * f)
      const nw = 0.6 * Math.sin(6.2832 * 2.3 * f + sd[2]) + 0.4 * Math.sin(6.2832 * 4.1 * f + sd[3])
      const nh = 0.6 * Math.sin(6.2832 * 1.9 * f + sd[4]) + 0.4 * Math.sin(6.2832 * 3.7 * f + sd[5])
      const ph = 0.8 * Math.sin(6.2832 * 1.3 * f + sd[6])
      const tb = Math.sin(6.2832 * 0.6 * f + sd[7]) * Math.sin(Math.PI * f)
      const sx = -tz[i]
      const sz = tx[i]
      const slope = (groundAt(xs[i] + sx * 0.06, zs[i] + sz * 0.06) - groundAt(xs[i] - sx * 0.06, zs[i] - sz * 0.06)) / 0.12
      for (let j = 0; j <= J; j++) {
        pos.push(xs[i], gs[i], zs[i])
        at.aU.push(u)
        at.aRing.push((j / J) * Math.PI * 2, k)
        at.aSpine.push(xs[i], gs[i], zs[i])
        at.aFrame.push(tx[i], tz[i], slope)
        at.aShape.push(e, g[0] ?? 0, g[1] ?? 0, m)
        at.aVary.push(nw, nh, ph, tb)
      }
    }
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < J; j++) {
        const a = base + i * (J + 1) + j
        const b = a + J + 1
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const sizes = { aU: 1, aRing: 2, aSpine: 3, aFrame: 3, aShape: 4, aVary: 4 }
  for (const [name, n] of Object.entries(sizes)) geo.setAttribute(name, new THREE.Float32BufferAttribute(at[name], n))
  geo.setIndex(idx)
  return { geo, L }
}

/** B03b-3: the substrate vein study on one join, variant `variant` ('agate', 'braid', 'mineral' or 'carry'). */
export default function VeinStudy({ support, variant = 'agate', visible = true }) {
  const V = VEIN[variant] ?? VEIN.agate
  // One material, or two (its body, its near wall) sharing their uniforms but for which pass they draw.
  const materials = useMemo(() => {
    const C = V.colours ?? VEIN.colours
    const K = V.look ?? LOOK_A
    const rnd = mulberry32(hashOf(VEIN.join + 'vein-phase'))
    const shared = {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uPresence: { value: Array.from({ length: TISSUE.rows / 4 }, () => new THREE.Vector4(1, 1, 1, 1)) },
        uParcels: { value: Array.from({ length: TISSUE.parcels * 2 }, () => new THREE.Vector4()) },
        uTime: { value: 0 },
        uLen: { value: 1 },
        uGeo: { value: new THREE.Vector4(...V.geo) },
        uGeo2: { value: new THREE.Vector4(...V.geo2) },
        uPer: { value: new THREE.Vector4(...V.per) },
        uPh: { value: new THREE.Vector4(rnd() * 6.2832, rnd() * 6.2832, rnd() * 6.2832, rnd() * 6.2832) },
        uBraid: { value: new THREE.Vector4(...(V.braid ?? [0, 0, 0, 1])) },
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
        uWall: { value: K.wall ?? 0.78 },
    }
    const make = (pass) =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        fog: true,
        defines: V.strands > 1 ? { BRAID: '' } : {},
        uniforms: { ...shared, uPass: { value: pass } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
    return K.wall ? [make(0), make(1)] : [make(-1)]
  }, [V])
  const material = materials[0]
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])
  const net = useRef({ rows: [], presence: new Float32Array(1), moving: new Map(), arrived: [], lastN: null, meshes: null })
  const group = useRef(null)

  useEffect(
    () => () => {
      const N = net.current
      if (N.meshes) {
        N.meshes.forEach((m) => group.current?.remove(m))
        N.meshes[0].geometry.dispose()
      }
      N.meshes = null
    },
    [support, materials],
  )

  useFrame((state) => {
    const S = support
    const N = net.current
    if (!S) return
    const K = V.look ?? LOOK_A
    if (!N.meshes) {
      const link = S.links?.get(VEIN.join)
      if (!link) return
      const built = buildVein(link, (x, z) => S.groundAt(x, z), V, mulberry32(hashOf(VEIN.join + 'vein')))
      if (!built) return
      // (A after b01i's matter (3); the refined tissue before it, so the matter keeps its own structure; the carrying
      // tissue's body before it and its near wall after it, so the matter lies within it.)
      N.meshes = materials.map((m, k) => {
        const mesh = new THREE.Mesh(built.geo, m)
        mesh.frustumCulled = false
        mesh.renderOrder = k === 0 ? K.order : K.wallOrder
        group.current?.add(mesh)
        return mesh
      })
      material.uniforms.uLen.value = built.L
      N.rows = [{ g: link, cord: false }]
    }
    material.uniforms.uTime.value = state.clock.elapsedTime
    const n = S.n ?? 0
    const dt = N.lastN == null ? 0 : Math.max(0, n - N.lastN) * SIM_STEP
    N.lastN = n
    driveTissue(S, N, material, dt, () => 1, K.settle ?? 1)
  })

  return <group ref={group} visible={visible} />
}
