/**
 * Materials for the scattered forms: one vertex stage (growth and drift) and
 * two fragment stages, solid and film. Kept apart from the component so a
 * form can be looked at on its own, outside the scene.
 */

import * as THREE from 'three'
import { PALETTE } from './palette'
import { HISTORY_GLSL, attachHistory } from './historyField'
import { CB_GLSL, attachCollective } from './collectiveBody'

const hexUniform = (hex) => ({ value: new THREE.Color(hex) })

/**
 * Study 35 (M5R2): where the visitor's attention is, shared by every material with `farQuiet` (one object, so
 * one write reaches them all): the pocket they are in or nearest, its centre (x, z) and reach (z, units), and
 * how far it is spared the quieting (w: 0, none). Written each frame by the Habitat's FocusDriver, and returned
 * to w = 0 when it unmounts, so a space without one quiets by distance alone.
 */
export const FAR_FOCUS = { value: new THREE.Vector4(0, 0, 0, 0) }

/**
 * The accumulation light (accumulation.js), shared by the ground, the colony
 * tissue and the forms, so all of them read one light held in the matter the
 * colonies laid down. R light, G density, B tone (pearl, icy lavender,
 * silver-blue); uAccumOn is 0 outside the Scatter view and rises with growth.
 */
export const ACCUMULATION_GLSL = /* glsl */ `
  uniform sampler2D uAccum;
  uniform float uAccumOn;
  uniform float uAccumSize;
  uniform vec3 uAccPearl;
  uniform vec3 uAccIcy;
  uniform vec3 uAccSilver;

  vec4 accumAt(vec2 xz) {
    if (uAccumOn <= 0.0) return vec4(0.0, 0.0, 0.5, 0.0);
    vec4 a = texture2D(uAccum, clamp(xz / uAccumSize + 0.5, 0.0, 1.0));
    return vec4(a.rg * uAccumOn, a.ba);
  }

  vec3 accumTone(float t) {
    return t < 0.5 ? mix(uAccPearl, uAccIcy, t * 2.0) : mix(uAccIcy, uAccSilver, t * 2.0 - 1.0);
  }
`

const BLANK_ACCUMULATION = new THREE.DataTexture(new Uint8Array([0, 0, 128, 255]), 1, 1)
BLANK_ACCUMULATION.needsUpdate = true

/**
 * Study 10's warm accent (dev A/B, LifecycleLayer): compiled only into the
 * lifecycle's own materials, and only while a variant is chosen (the WARM
 * define). Matter crossing from one state to another is shifted toward a
 * pale champagne at the brightness it already had: a change of state, not
 * more light, and not a line of its own. Only where the surface is lit:
 * beige on a dim surface reads as brown, so shadow keeps its violet.
 */
export const WARM_GLSL = /* glsl */ `
  #ifdef WARM
  uniform vec3 uWarmTint;
  float warmLuma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }
  // How much of a cue a surface this bright can carry.
  float warmGate(vec3 c) {
    return smoothstep(0.1, 0.32, warmLuma(c));
  }
  vec3 warmed(vec3 c, float w) {
    return mix(c, uWarmTint * (warmLuma(c) / warmLuma(uWarmTint)), clamp(w, 0.0, 1.0));
  }
  #endif
`

/** Uniforms for ACCUMULATION_GLSL; `size` is the world's width. */
export function accumulationUniforms(size = 26) {
  return {
    uAccum: { value: BLANK_ACCUMULATION },
    uAccumOn: { value: 0 },
    uAccumSize: { value: size },
    uAccPearl: hexUniform('#EEE7F4'),
    uAccIcy: hexUniform('#C9C3F0'),
    uAccSilver: hexUniform('#AEBFEC'),
  }
}

/**
 * The accumulation grid as a texture, with the value the materials read for
 * how far it has come up (driven by the growth clock in ScatterLayers).
 */
export function createAccumulationTexture(acc) {
  const texture = new THREE.DataTexture(acc.data, acc.res, acc.res)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearFilter
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return { texture, size: acc.size, rise: { value: 1 }, stats: acc.stats }
}

/**
 * Point every accumulation uniform of a material at the current light (or
 * at nothing).
 */
export function setAccumulation(uniforms, accumulation) {
  if (!uniforms.uAccum) return
  uniforms.uAccum.value = accumulation?.texture ?? BLANK_ACCUMULATION
  uniforms.uAccumOn.value = accumulation ? accumulation.rise.value : 0
  if (accumulation) uniforms.uAccumSize.value = accumulation.size
}

/**
 * Shared vertex stage. A part scales about its anchor as the growth clock
 * passes its birth window, then drifts very slowly — one phase per form, taken
 * from its anchor, so a form sways as a whole instead of shimmering.
 */
const VERTEX = /* glsl */ `
  attribute vec3 aAnchor;
  attribute vec2 aBirth;
  attribute vec4 aLook;
  attribute float aEdge;
  attribute float aSway;
  #ifdef CLEARANCE
  // E03: how far the nearest Bridgework passes from this point of the sheet (units).
  attribute float aClear;
  varying float vClear;
  #endif
  #ifdef CORE
  // Study 28F: where matter has gathered or thickened in the form (0 .. 1).
  attribute float aCore;
  varying float vCore;
  #endif
  #if defined(SIGNAL) || defined(TRANSMIT)
  // Study 28I: where a signal shows most (rims, openings, stretched spans and webs: 0 .. 1).
  attribute float aRim;
  varying float vRim;
  #endif
  #ifdef TRANSMIT
  // Study 28J: an exchange carried through the tissue. Per vertex, where it lies on the tissue's paths
  // (morphologyMembrane's tissuePaths): how far from the core through the tissue (x), which entries' paths pass
  // here (y, a bit each), where across its part (z: rows at whole numbers), how near a junction (w); how much of
  // the core it is, and its kind (aPathB). The event (set by whoever drives it): when it began, the entry it came
  // in at (-1: at the core) and that entry's distance, the entry it is sent back toward (-1: all) (uTxA);
  // strength, speed in, how long the core gathers, speed out (uTxB); afterglow, the front's width, how far the
  // tissue swells, the furthest distance out (uTxC).
  attribute vec4 aPath;
  attribute vec2 aPathB;
  uniform vec4 uTxA;
  uniform vec4 uTxB;
  uniform vec4 uTxC;
  // The front (in or out), what it has passed (glowing a moment), the core gathering, and where this point
  // is from the front (in widths); and the path data the fragment needs: row, junction, core, distance.
  varying vec4 vTx;
  varying vec4 vPath;
  varying float vEntry;
  varying float vKind;
  bool onRoute(float routes, float bit) {
    return bit >= 0.0 && mod(floor(routes / exp2(bit) + 0.001), 2.0) > 0.5;
  }
  #endif

  uniform float uGrowth;
  uniform float uTime;
  // Study 10 (lifecycle, dev flag only): a resident lying down. 0 leaves
  // every form exactly as it was.
  uniform float uRecline;
  uniform vec3 uBase;
  uniform vec2 uLean;
  #ifdef WIND
  // The Habitat's D1 (lifecycle residents): bent by the air their films
  // ride (its displacement at the crest, units), from the foot up.
  uniform vec4 uWind;
  #endif
  #ifdef RELEASE
  // D1: where this resident's films came away, as it stood before it lay
  // down (so the marks lie with it).
  varying vec3 vRest;
  #endif
  #ifdef PASSAGE
  // M3S: the marks again (as the film stage has them), and the seconds
  // since each film came away: where one tears free the sheet springs back
  // a little and settles, as tension let go would.
  uniform vec4 uLeft[4];
  uniform vec2 uAcross;
  uniform vec4 uLeftSince;
  #endif
  #ifdef POSTURE
  // The Habitat's M3R (lifecycle residents): its posture as one bend from
  // its foot toward its lean, which keeps the sheet's length (the shear it
  // replaces shortened a sheet by a third halfway down). The bend at the
  // foot (radians) and how far up it builds (a share of the height: wide,
  // the whole sheet sags; narrow, it hinges at its foot and lies flat), the
  // crest's own fold (radians), and the sheet's height now. uTilt: the
  // ground under it (its slope along x and z, and its height at the foot
  // against uBase), so what lies down lies on that ground.
  uniform vec4 uPosture;
  uniform vec3 uTilt;
  float postureAngle(float u) {
    float H = max(uPosture.w, 0.05);
    return uPosture.x * (1.0 - exp(-u / max(uPosture.y * H, 1e-3))) + uPosture.z * smoothstep(0.25 * H, H, u);
  }
  #endif
  #ifdef ENCOUNTER
  // The Habitat's encounter (lib/encounter.js): one membrane's dent. Its
  // displacement at the centre, the centre and radius, and the foot it is
  // held at (height, span), its height and how far it leans with the dent.
  // The weight is Membrane.weightAt's.
  uniform vec3 uDent;
  uniform vec4 uDentAt;
  uniform vec4 uDentFoot;
  // How stretched the sheet is here (0..1): pressed in, it thins.
  varying float vStretch;
  #endif
  #ifdef NOTICE
  // The Habitat's M3N (lib/notice.js): a resident noticing the visitor
  // closes, cupping its sheet away from them about its spine (curvature,
  // signed toward its lean; and the sheet's height, held at its foot).
  uniform vec4 uNoticeCup;
  #endif
  #ifdef LIVING
  // The Habitat's M3L (docs/25-living-membrane.md): the membrane as living
  // tissue. Its folds: flutes across it and a ruffle at its rim (how many
  // across, each; how deep, each, in units). How it is gathered now (-0.3
  // opened past rest .. 1), how far it draws down (a share of its length up
  // the sheet; it draws in across a third as much), from which side (-1..1
  // across it), and where across it its crest stands (uv.x), which it
  // closes around. Its half width, its height now, how far its lobes stand
  // above its bays, and its own phase. (The rim's ruffle drifts with uTime.)
  uniform vec4 uLivingShape;
  uniform vec4 uLivingMove;
  uniform vec4 uLivingSize;
  // M3C's refinement (M3L: 0, 0, -0.85, 1, and a twist of 0.7): how far it
  // cups as it gathers and toward which side (-1..1), how its lobes change
  // as it gathers, how round their tops are; how far its folds turn.
  uniform vec4 uLivingForm;
  uniform float uLivingTwist;
  #ifdef LIVING_SWELL
  // B02f: nourished, fuller through its middle: how far its middle swells out along its own normal (units), none at
  // its foot, its crest or its edges.
  uniform float uLivingSwell;
  #endif
  #endif
  #ifdef TENDRIL
  // The Habitat's M3C (lib/tendrils.js): the colony's tendrils. Per vertex,
  // which one, how far out along it (0 its root .. 1 its tip), its seed and
  // its part (0 stalk, 1 bulb, 2 branchlet; M3S: 0.5..1 a bulb's neck, 3 a
  // sheath of membrane, on the films, moving as its stalk does). For the few nearest the
  // visitor: which (x), how still it holds (y) and how far it reaches (z,
  // along its tip, uTendrilC); where its tip leans (uTendrilB) and how far
  // its bulb lags (uTendrilD).
  attribute vec4 aStrand;
  uniform vec4 uTendrilA[8];
  uniform vec4 uTendrilB[8];
  uniform vec4 uTendrilC[8];
  uniform vec4 uTendrilD[8];
  #endif
  #ifdef LIVING_TIP
  // M3L: the bead at a crest goes where the crest's rim goes.
  uniform vec3 uLivingTip;
  #endif
  #ifdef SENSE
  // E01 part 2 (LifecycleLayer SENSE): its foot and the sheet's length up its columns (uSenseAt; the sheet's uv.y is
  // the arc length from its foot), and how far its lower body is drawn in (giving, uSenseF.w > 0) or opened (taking
  // up, < 0).
  uniform vec4 uSenseAt;
  uniform vec4 uSenseF;
  #endif
  #ifdef HOLES
  // Study 28 (docs/28-morphology-range.md): how far inside the membrane this
  // point lies from an opening's rim or its outline (units; below 0, cut).
  attribute float aHole;
  varying float vHole;
  #endif

  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec4 vLook;
  varying float vEdge;
  varying float vPhase;
  varying float vAbove;
  #ifdef COLLECTIVE
  // Studies 93–94 (docs/93, docs/94): the colony's collective body (lib/collectiveBody.js): this structure's condition
  // (integrity, activity, weathering, renewal), its own hashes, and how gathered it is now.
  ${CB_GLSL}
  varying vec4 vCB;
  varying vec4 vCBh;
  varying float vCBg;
  #endif
  #ifdef WARM
  // Study 10's warm accent (approach B): how far along its own surface this
  // point lies from its foot, as far as it has grown (the veil's uv.y is the
  // arc length up its column).
  varying float vAlong;
  #endif
  #ifdef CONDUIT_FOLD
  // Study 10's fold (dev flag only): where on the fold this point lies (along
  // it, across it, both in units), whether on its inner skin, and how much
  // of the matter in the tissue there shows as specks.
  attribute vec4 aFold;
  varying vec4 vFold;
  #endif

  #ifdef CUE
  // The Habitat's M4L: the commons' cue (lib/morph.js) as it passes through a form along the air, read where it
  // lies along the form's course (its share along, from its aBirth): how much is here now (uCue), how fast it is
  // arriving (uCueRise, its front), and how much has passed here over the world's life (uCueHist), each at 32
  // places along it (CueDriver). uCueShape.x: how far the tissue swells where the cue is (m).
  uniform float uCue[32];
  uniform float uCueRise[32];
  uniform float uCueHist[32];
  uniform vec4 uCueShape;
  varying vec4 vCue;
  #endif

  #ifdef WEATHERING
  // C04 (docs/80): a contour settling as it weathers: how far toward the ground under it (x), how unevenly across it
  // (y), how far it spreads as it slumps (z); and its height over that ground, as drawn.
  uniform vec4 uWx;
  varying float vGroundH;
  // C04 (docs/81), the farewell: the last breath's wave up the sheet (x where it is, along the sheet from its foot;
  // y how far it lifts the sheet), and where each point lies along it and on its folds.
  uniform vec4 uWb;
  varying float vSN;
  varying float vRidge;
  #endif

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    float g = smoothstep(aBirth.x, aBirth.x + max(aBirth.y, 1e-3), uGrowth);
    vec3 p = aAnchor + (position - aAnchor) * g;
    #ifdef CLEARANCE
    vClear = aClear;
    #endif
    #ifdef WARM
    vAlong = uv.y * g;
    #endif
    #ifdef CONDUIT_FOLD
    vFold = aFold;
    #endif
    #ifdef HOLES
    vHole = aHole;
    #endif
    vec3 nrm = normal;
    #ifdef RELEASE
    vRest = p;
    #endif
    #ifdef PASSAGE
    for (int k = 0; k < 4; k++) {
      vec4 L = uLeft[k];
      float s = uLeftSince[k];
      if (L.z <= 0.0 || s < 0.0 || s > 4.0) continue;
      vec2 d = vec2(dot(p.xz - uBase.xz, uAcross) - L.x, p.y - uBase.y - L.y) / L.z;
      float recoil = sin(6.2832 * 1.3 * s) * exp(-s / 0.7) * smoothstep(0.0, 0.06, s);
      p += nrm * 0.28 * L.z * exp(-dot(d, d) * 0.7) * recoil;
    }
    #endif
    #ifdef LIVING
    {
      // In the sheet's own frame: across it, up it, out of it. As built,
      // before its posture bends it (LifecycleLayer livingAt is the same,
      // for the encounter).
      vec3 acrossV = vec3(-uLean.y, 0.0, uLean.x);
      vec3 tU = normalize(acrossV - nrm * dot(acrossV, nrm) + vec3(1e-5));
      // Up the sheet along its own columns (its normal is across × up as
      // built), so a crest curling over runs on down its lip.
      vec3 tV = normalize(cross(nrm, tU));
      float s = sqrt(max(aSway, 0.0));
      float halfW = max(uLivingSize.x, 0.05);
      float u = clamp(uv.x / halfW, -1.0, 1.0);
      // Gathered: the rim and the side the visitor is on first, the foot and
      // the far side last; opening past rest, all of it at once.
      float lag = 0.35 * (1.0 - s) + 0.45 * (0.5 - 0.5 * u * uLivingMove.z);
      float G = uLivingMove.x;
      float gc = G >= 0.0 ? smoothstep(0.0, 1.0, (G * 1.8 - lag) / 0.8) : G;
      // Flutes unevenly spaced and turning a little up the sheet, as grown
      // tissue is, not pleated.
      float th1 = 6.2832 * uLivingShape.x * (0.5 + 0.5 * u) + uLivingSize.w + 0.9 * sin(3.1 * u + 1.3 * uLivingSize.w) + uLivingTwist * s;
      float th2 = 6.2832 * uLivingShape.y * (0.5 + 0.5 * u) + 1.7 * uLivingSize.w + 0.12 * uTime;
      // It draws down and a little in; the length it loses buckles into
      // deeper flutes, and its rim crumples.
      float a1 = uLivingShape.z * pow(s, 1.2) * (1.0 + 0.9 * gc);
      float a2 = uLivingShape.w * s * s * s * (1.0 + 1.6 * gc);
      float D = a1 * sin(th1) + a2 * sin(th2);
      #ifdef LIVING_SWELL
      float swellU = 1.0 - u * u;
      float swellS = sin(3.1416 * s);
      D += uLivingSwell * swellS * swellU;
      #endif
      float lobe = uLivingSize.z * s * s * s * pow(0.5 + 0.5 * cos(th1), uLivingForm.w) * (1.0 + uLivingForm.z * max(gc, 0.0));
      // (M3C: it cups, the sides coming forward away from the visitor, a shell.)
      float cup = uLivingForm.x * max(gc, 0.0) * uLivingForm.y * (u * u - 0.33) * s * halfW;
      p += nrm * (D + cup) + tV * (lobe - uLivingMove.y * gc * uv.y) - tU * (0.35 * uLivingMove.y * gc * (uv.x - uLivingMove.w));
      float dDdu = (a1 * cos(th1) * (3.1416 * uLivingShape.x + 2.79 * cos(3.1 * u + 1.3 * uLivingSize.w)) + a2 * cos(th2) * 3.1416 * uLivingShape.y) / halfW;
      float dDdv = (1.2 * a1 * sin(th1) + 3.0 * a2 * sin(th2)) / max(s, 0.05) / max(uLivingSize.y, 0.05);
      #ifdef LIVING_SWELL
      // (Its slopes, so its light follows the swell.)
      dDdu += uLivingSwell * swellS * (-2.0 * u) / halfW;
      dDdv += uLivingSwell * 3.1416 * cos(3.1416 * s) * swellU / max(uLivingSize.y, 0.05);
      #endif
      nrm = normalize(nrm - tU * dDdu - tV * dDdv);
    }
    #endif
    #ifdef LIVING_TIP
    p += uLivingTip;
    #endif
    #if defined(SENSE) && !defined(SENSE_SOFT)
    if (uSenseF.w != 0.0) {
      // (E01 part 2) Its lower body drawn in across it (giving) or opened (taking up), most a little above its
      // foot (a quarter of the way up the sheet, along it), the foot itself held where it is rooted; as built,
      // before its posture bends it.
      vec3 q = p - uBase;
      vec2 across = vec2(-uLean.y, uLean.x);
      float c = dot(q.xz, across);
      float h = max(uv.y, 0.0) / max(uSenseAt.w, 0.05);
      float wl = (h / 0.24) * exp(1.0 - h / 0.24);
      p.xz -= across * c * uSenseF.w * wl;
      p.y -= 0.06 * uSenseAt.w * max(uSenseF.w, 0.0) * wl;
    }
    #endif
    #ifdef POSTURE
    if (uPosture.x != 0.0 || uPosture.z != 0.0) {
      // The sheet as it stands, in its own frame: along its lean (a), across
      // it (c), and its height above the foot (h). Each point goes to where
      // the bent spine is at its height, its offset from the spine turned
      // with it; its normal turns the same way.
      vec3 q = p - uBase;
      vec2 across = vec2(-uLean.y, uLean.x);
      float a = dot(q.xz, uLean);
      float c = dot(q.xz, across);
      float h = max(q.y, 0.0);
      float X = 0.0;
      float Y = 0.0;
      float du = h / 10.0;
      for (int k = 0; k < 10; k++) {
        float th = postureAngle((float(k) + 0.5) * du);
        X += sin(th) * du;
        Y += cos(th) * du;
      }
      float th = postureAngle(h);
      float ct = cos(th);
      float st = sin(th);
      float A = X + a * ct;
      vec3 r = vec3(uLean.x * A + across.x * c, Y - a * st + min(q.y, 0.0), uLean.y * A + across.y * c);
      // Never into the ground it bends over (a plane at the ground's slope
      // there), a little above the residue skin; what stood below the ground
      // at rest (the foot's own seam) stays as deep as it was.
      float groundRest = uTilt.z + dot(q.xz, uTilt.xy);
      float groundNow = uTilt.z + dot(r.xz, uTilt.xy);
      r.y = max(r.y, groundNow + min(0.03, q.y - groundRest));
      p = uBase + r;
      float na = dot(nrm.xz, uLean);
      float nc = dot(nrm.xz, across);
      float nA = na * ct + nrm.y * st;
      nrm = normalize(vec3(uLean.x * nA + across.x * nc, -na * st + nrm.y * ct, uLean.y * nA + across.y * nc));
    }
    #else
    if (uRecline > 0.0) {
      // It folds over toward its lean about its base: its height goes into
      // its length, until it lies low on the ground as its own outline.
      vec3 q = p - uBase;
      float h = max(q.y, 0.0);
      q.xz += uLean * h * 0.9 * uRecline;
      q.y = mix(q.y, q.y * 0.02 + 0.01, uRecline);
      p = uBase + q;
      nrm = normalize(mix(normal, vec3(0.0, 1.0, 0.0), 0.8 * uRecline));
    }
    #endif
    #ifdef WEATHERING
    {
      // C04 (docs/80): settling. Each point toward the ground under it (the posture's plane, uTilt about uBase; without
      // a posture the foot's own level), by a share that varies slowly over the sheet's own surface, so it slumps
      // unevenly rather than sinking flat, and a little above that ground; spreading a little from its foot as it
      // slumps. Its light turns toward the ground's, keeping some of its folds'.
      vec3 q = p - uBase;
      #ifdef POSTURE
      float gnd = uTilt.z + dot(q.xz, uTilt.xy);
      vec3 gn = normalize(vec3(-uTilt.x, 1.0, -uTilt.y));
      #else
      float gnd = 0.0;
      vec3 gn = vec3(0.0, 1.0, 0.0);
      #endif
      float un = 0.5 + 0.3 * sin(uv.x * 9.0 + 1.3) * sin(uv.y * 7.0 + 0.4) + 0.2 * sin(uv.x * 3.7 - uv.y * 5.3 + 2.2);
      float k = clamp(uWx.x * (1.0 + uWx.y * (un - 0.5) * 1.6), 0.0, 1.0);
      float h = mix(q.y - gnd, 0.012 + 0.01 * un, k);
      q.xz += q.xz * uWx.z * k * (0.6 + 0.8 * un) * 0.25;
      q.y = gnd + h;
      p = uBase + q;
      nrm = normalize(mix(nrm, gn, 0.45 * k));
      vGroundH = h;
      // (docs/81) Where it lies along its own length (0 its foot, 1 its crest) and on its folds (1 at a flute's turn,
      // 0 between: the living fold's own phase); the last breath, a soft wave travelling up it from its foot.
      #ifdef LIVING
      float sN = clamp(uv.y / max(uLivingSize.y, 0.05), 0.0, 1.2);
      float uF = clamp(uv.x / max(uLivingSize.x, 0.05), -1.0, 1.0);
      vRidge = abs(sin(6.2832 * uLivingShape.x * (0.5 + 0.5 * uF) + uLivingSize.w + 0.9 * sin(3.1 * uF + 1.3 * uLivingSize.w)));
      #else
      float sN = clamp(uv.y / 0.6, 0.0, 1.2);
      vRidge = 0.5;
      #endif
      float wv = (sN - uWb.x) / 0.22;
      p += nrm * uWb.y * exp(-wv * wv);
      vSN = sN;
    }
    #endif
    #ifdef NOTICE
    if (uNoticeCup.x != 0.0 || uNoticeCup.z != 0.0) {
      // Each point's place across the sheet becomes an arc (LifecycleLayer
      // poseFilm is the same, for the encounter), less at the foot.
      vec3 q = p - uBase;
      vec2 across = vec2(-uLean.y, uLean.x);
      float a = dot(q.xz, uLean);
      float c = dot(q.xz, across);
      float hq = clamp(q.y / max(uNoticeCup.y, 0.05), 0.0, 1.0);
      // (B02f: z, a change of it from above, growing with the square of its height: its foot as it was.)
      float kk = uNoticeCup.x * (0.35 + 0.65 * hq) + uNoticeCup.z * hq * hq;
      kk = abs(kk) < 1e-4 ? (kk < 0.0 ? -1e-4 : 1e-4) : kk;
      float th = c * kk;
      float A = a + (1.0 - cos(th)) / kk;
      float C = sin(th) / kk;
      q.xz = uLean * A + across * C;
      p = uBase + q;
      float na = dot(nrm.xz, uLean);
      float nc = dot(nrm.xz, across);
      float nA = na * cos(th) + nc * sin(th);
      float nC = -na * sin(th) + nc * cos(th);
      nrm = normalize(vec3(uLean.x * nA + across.x * nC, nrm.y, uLean.y * nA + across.y * nC));
    }
    #endif
    #ifdef ENCOUNTER
    {
      // Measured on the sheet as it stands now: as built (the placed veil),
      // or as a resident's growth and posture have shaped it (M3E), which is
      // the surface the visitor meets (lib/encounter.js).
      vec3 q0 = p;
      vec3 dd = q0 - uDentAt.xyz;
      float R2 = uDentAt.w * uDentAt.w;
      float local = exp(-dot(dd, dd) / R2);
      float lean = uDentFoot.w * smoothstep(uDentFoot.x, uDentFoot.x + uDentFoot.z, q0.y);
      float wd = min(1.0, local + lean) * smoothstep(uDentFoot.x, uDentFoot.x + uDentFoot.y, q0.y);
      p += uDent * wd;
      vStretch = local * clamp(length(uDent) / 0.2, 0.0, 1.0);
      // The surface's normal tilts with the dent's slope, so its light follows.
      vec3 grad = -2.0 * dd / R2 * local * smoothstep(uDentFoot.x, uDentFoot.x + uDentFoot.y, q0.y);
      vec3 along = grad - nrm * dot(grad, nrm);
      nrm = normalize(nrm - dot(uDent, nrm) * along);
    }
    #endif
    #ifdef TENDRIL
    if (aStrand.x >= 0.0) {
      float u = aStrand.y;
      float seed = aStrand.z;
      float part = aStrand.w;
      // Its own slow drift, and now and then a brief tremble at its tip: its
      // own frequencies and phases, so no two move together. The root holds.
      float f1 = 0.09 + 0.08 * fract(seed * 7.13);
      float f2 = 0.21 + 0.11 * fract(seed * 3.71);
      vec3 drift = vec3(sin(6.2832 * f1 * uTime + seed * 40.0), 0.35 * sin(6.2832 * f2 * uTime + seed * 17.0), cos(6.2832 * f1 * 0.83 * uTime + seed * 23.0));
      #ifdef TENDRIL_CALM
      // (E01's close: no tremble; the slow drift is its own.)
      float shiver = 0.0;
      #else
      float shiver = smoothstep(0.86, 1.0, sin(uTime * 0.21 + seed * 31.0)) * sin(uTime * 9.0 + seed * 13.0);
      #endif
      vec3 ambient = drift * 0.065 * u * u + vec3(0.0, 0.01 * shiver * smoothstep(0.6, 1.0, u), 0.0);
      // Registering a stranger: it falls still, its outer part leans toward
      // them, and it reaches a little along its tip; its bulb lags.
      float still = 0.0;
      vec3 move = vec3(0.0);
      float wo = smoothstep(0.25, 1.0, u);
      wo *= wo;
      for (int k = 0; k < 8; k++) {
        if (abs(uTendrilA[k].x - aStrand.x) < 0.5) {
          still = uTendrilA[k].y;
          // (Its bulb's lag eases in along an M3S bulb's neck, 0.5 .. 1.)
          move = (uTendrilB[k].xyz + uTendrilC[k].xyz * uTendrilA[k].z) * wo + uTendrilD[k].xyz * smoothstep(0.5, 1.0, part) * step(part, 1.5);
        }
      }
      p += ambient * (1.0 - 0.85 * still) + move;
    }
    #endif
    // Height above the part's foot: how far light from the ground reaches.
    vAbove = p.y - aAnchor.y;

    vPhase = aAnchor.x * 0.23 + aAnchor.z * 0.17;
    #ifdef COLLECTIVE
    // (docs/94) Its condition, read before the drift: living tissue holds its own shape against the air, weathered
    // remains are given to it.
    vec4 cbH = vec4(0.5);
    vec4 cb = vec4(1.0, 0.5, 0.0, 0.0);
    vec2 cbAway = vec2(1.0, 0.0);
    if (uCBo.x > 0.0) cb = cbStructure(aAnchor.xz, cbH, cbAway);
    float cbPassive = cb.z * (1.0 - cb.y);
    float cbDrift = uCBo.x > 0.0 ? mix(1.0, 0.55, cb.y) * (1.0 + 0.6 * cbPassive) : 1.0;
    #endif
    #ifdef WIND
    {
      // A sheet bends from its foot: the displacement grows with the square
      // of the height above it, to the crest (uWind.w, its height).
      float hb = clamp((p.y - uBase.y) / max(uWind.w, 0.05), 0.0, 1.4);
      p += uWind.xyz * hb * hb;
    }
    #else
    #ifdef COLLECTIVE
    p += vec3(0.6, 0.1, 0.45) * sin(uTime * 0.19 + vPhase) * aSway * 0.045 * cbDrift;
    #else
    p += vec3(0.6, 0.1, 0.45) * sin(uTime * 0.19 + vPhase) * aSway * 0.045;
    #endif
    #endif
    #ifdef COLLECTIVE
    vCB = cb;
    vCBh = cbH;
    vCBg = 0.0;
    if (uCBo.x > 0.0) {
      // (docs/93–94) The colony's collective body, read where this structure stands (its anchor), so a whole structure
      // moves as one and its neighbours differently. Everything is in proportion to the structure itself: rel is how
      // far up its own height a vertex is (aSway: 0 at its foot, 1 at its top).
      float rel = sqrt(max(aSway, 0.0));
      vec3 o = p - aAnchor;
      float ang = 6.2832 * cbH.z;
      // (Away from its colony's centre, each its own way: a loosening body opens outward, its parts not across one
      // another.)
      vec2 dir = normalize(normalize(cbAway + 1e-4) * 0.85 + 0.5 * vec2(cos(ang), sin(ang)));
      #ifdef CB_LANDMARK
      // (A landmark is long-lived: its silhouette and place kept, it answers less and more slowly.)
      float formK = 0.3;
      float moveK = 0.6;
      #else
      float formK = 1.0;
      float moveK = 1.0;
      #endif
      // Decline, each its own way (by its hash): some stand on as upright remains, some soften from low on, some fold
      // over from higher up. Only its height bends over (into reach, its length kept), so what spreads low stays where
      // it lies and nothing passes below its foot; and the whole settles a little.
      float D = (1.0 - cb.x) * formK;
      float cls = cbH.y;
      float maxA = cls < 0.3 ? 0.12 : (cls < 0.7 ? 0.55 : 0.95);
      float hfr = cls < 0.3 ? 0.5 : (cls < 0.7 ? 0.15 + 0.2 * cbH.w : 0.35 + 0.25 * cbH.w);
      // (Most toward its top, as a softening sheet droops; unevenly along its width, its rim wavering as a wilting
      // leaf's does, so it never leans as one flat pane.)
      float lat = dot(o.xz, vec2(-dir.y, dir.x));
      float uneven = 0.75 + 0.5 * (0.5 + 0.5 * sin(lat * 4.3 + 6.2832 * cbH.w));
      float curl = D * maxA * pow(smoothstep(hfr, 1.0, rel), 1.3) * uneven;
      // Active: it gathers (draws itself up and a little in, its held air fuller) and unfolds again, from its foot up,
      // on its own period: quicker and deeper awake, slower and shallower resting (as the residents breathe).
      float A = cb.y;
      float per = mix(42.0, 20.0, A) * (0.85 + 0.3 * cbH.w) / mix(1.0, 0.75, 1.0 - moveK);
      float ph = fract(uTime / per + 3.7 * cbH.z - 0.05 * rel);
      float gat = smoothstep(0.0, 0.42, ph) * (1.0 - smoothstep(0.55, 1.0, ph));
      float amp = smoothstep(0.1, 0.85, A) * (1.0 - 0.7 * cb.z * (1.0 - cb.w)) * moveK;
      vCBg = gat * amp;
      curl -= 0.06 * gat * amp * rel;
      vec3 ax = vec3(dir.y, 0.0, -dir.x);
      float cs = cos(curl);
      float sn = sin(curl);
      // (Only the length above its fold bends, about the fold: what stands below it stands on.)
      float up = max(o.y, 0.0);
      float above = max(up - up * hfr / max(rel, hfr), 0.0);
      o.xz += dir * above * sn;
      o.y -= above * (1.0 - cs);
      nrm = nrm * cs + cross(ax, nrm) * sn + ax * dot(ax, nrm) * (1.0 - cs);
      o.y -= 0.06 * D * max(o.y, 0.0);
      o.xz *= 1.0 - 0.035 * gat * amp * (1.0 - 0.5 * aEdge);
      p = aAnchor + o;
      // (Study 97, provisional: a tissue holding matter it gathered (C2) is full: each sheet bellies out from its
      // colony, across itself, most at mid-height and less at its rims, as a membrane holding air; as the tissue gives
      // the matter away it slackens again. Nothing without C2.)
      float bel = cbFill * formK * 0.12 * (up / max(rel, 0.2)) * sin(3.1416 * clamp(rel, 0.0, 1.0)) * (1.0 - 0.5 * aEdge);
      p += nrm * dot(nrm, vec3(dir.x, 0.0, dir.y)) * bel;
      #ifdef CB_FILM
      p += nrm * (gat - 0.35) * 0.06 * amp * smoothstep(0.1, 0.5, rel) * (0.35 + 0.65 * aEdge);
      #endif
      // Passive: weathered remains are moved only by the air, a gust crossing the colony (neighbours in turn, along
      // its way) and their loosened edges fluttering.
      vec3 wd = vec3(0.79, 0.13, 0.59);
      float gust = sin(dot(aAnchor.xz, wd.xz) * 0.9 - uTime * 0.5) * (0.6 + 0.4 * sin(uTime * 0.11 + aAnchor.x * 0.05));
      float flut = sin(uTime * 1.9 + dot(p.xz, vec2(3.1, 2.3)) + 6.0 * cbH.w) * (1.0 - aEdge);
      // (Given to the air, not dancing in it: a loose sheet yields and flutters, no more than living tissue moves.)
      p += wd * (gust * 0.03 + flut * 0.008) * cbPassive * moveK * aSway;
    }
    #endif

    #ifdef TRANSMIT
    {
      // Seen from further, a wider front, so it still reads as an event at 10-16 m.
      float far = smoothstep(5.0, 15.0, length(cameraPosition - (modelMatrix * vec4(p, 1.0)).xyz));
      // (Along a span its distances are conduction distances, half its length: its front as wide as elsewhere.)
      float wdt = uTxC.y * (1.0 + 0.9 * far) * (aPathB.y > 1.5 ? 0.5 : 1.0);
      float since = uTime - uTxA.x;
      float dist = aPath.x;
      float inT = uTxA.y >= 0.0 ? uTxA.z / uTxB.y : 0.0;
      // In: from where it entered, along that entry's own path, toward the core.
      float onIn = onRoute(aPath.y, uTxA.y) ? 1.0 : 0.0;
      float rIn = uTxA.z - since * uTxB.y;
      float xin = (dist - rIn) / wdt;
      float fin = onIn * exp(-xin * xin) * step(0.0, since) * (1.0 - smoothstep(inT, inT + 0.35, since));
      // What it has passed glows a moment behind it.
      float tin = onIn * step(rIn, dist) * step(dist, uTxA.z + 0.4) * exp(-max(since - (uTxA.z - dist) / uTxB.y, 0.0) / uTxC.x);
      // Gathered: the core fills, holds, and lets it go.
      float tg = since - inT;
      float gather = smoothstep(-0.35, 0.45, tg) * (1.0 - smoothstep(uTxB.z, uTxB.z + 1.3, tg));
      float cg = gather * aPathB.x * (0.35 + 0.65 * exp(-dist / 0.8));
      // Out: from the core along every path (redistributed), most toward the entry it is sent to, if any;
      // weaker the further it has come, gone past the furthest growth.
      float tout = tg - uTxB.z;
      float rOut = tout * uTxB.w;
      float xo = (dist - rOut) / (wdt * 1.3);
      float toward = uTxA.w < 0.0 ? 1.0 : (onRoute(aPath.y, uTxA.w) ? 1.0 : 0.3);
      float spent = (1.0 - 0.45 * clamp(dist / max(uTxC.w, 0.5), 0.0, 1.0)) * (1.0 - smoothstep(uTxC.w, uTxC.w + 1.0, rOut));
      float fout = step(0.0, tout) * exp(-xo * xo) * toward * spent;
      float tout2 = step(0.0, tout) * step(dist, rOut) * toward * spent * exp(-max(tout - dist / uTxB.w, 0.0) / uTxC.x);
      float st = uTxB.x * step(0.0, since);
      float front = st * max(fin, 0.8 * fout);
      float trail = st * max(0.55 * tin, 0.28 * tout2);
      float core = st * cg;
      vTx = vec4(front, trail, core, tout > 0.0 ? xo : xin);
      vPath = vec4(aPath.z, aPath.w, aPathB.x, dist);
      vKind = aPathB.y;
      // Where it entered, the moment it entered.
      // (Squared by hand: pow() of a negative number is undefined, NaN on some GPUs.)
      float de = (dist - uTxA.z) / 0.5;
      vEntry = st * onIn * exp(-de * de) * exp(-since / 0.7);
      // The tissue swells a little as it passes, more at junctions, and where it gathers.
      p += nrm * uTxC.z * (front * (0.6 + 0.4 * aPath.w) + 0.8 * core);
    }
    #endif
    #ifdef CUE
    {
      float f = clamp((aBirth.x - 0.04) / 0.62, 0.0, 1.0) * 31.0;
      int i0 = int(floor(f));
      int i1 = min(i0 + 1, 31);
      float m = f - float(i0);
      vCue = vec4(mix(uCue[i0], uCue[i1], m), mix(uCueRise[i0], uCueRise[i1], m), mix(uCueHist[i0], uCueHist[i1], m), f / 31.0);
      // Drawn taut where the cue is: it fills a little along its normal, not at its free edges (they stay delicate).
      p += nrm * uCueShape.x * vCue.x * (0.3 + 0.7 * aEdge);
    }
    #endif
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * nrm);
    vUv = uv;
    vLook = aLook;
    vEdge = aEdge;
    #ifdef CORE
    vCore = aCore;
    #endif
    #if defined(SIGNAL) || defined(TRANSMIT)
    vRim = aRim;
    #endif

    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

/** Cellular noise: distance to the nearest feature point, and its cell hash. */
const WORLEY = /* glsl */ `
  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  vec2 worley(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float best = 8.0;
    float id = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 h = hash22(i + o);
        vec2 r = o + h - f;
        float d = dot(r, r);
        if (d < best) {
          best = d;
          id = h.x;
        }
      }
    }
    return vec2(sqrt(best), id);
  }
`

const SHARED_UNIFORMS = /* glsl */ `
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uPale;
  uniform vec3 uBright;
  uniform vec3 uRim;
  uniform vec3 uMint;
  uniform float uTime;
  uniform float uGlow;
  uniform float uWaterY;
  uniform vec3 uTint;
  uniform float uGain;
  uniform float uEdgeGlow;
  #ifdef SIGNAL
  // Study 28I: a membrane that signals. At rest a thin film's colours only at grazing angles (uFilmBase);
  // in an exchange a soft front travelling through the membrane from where it happened (uSignalA: origin,
  // start time; uSignalB: strength, speed m/s, front width m, afterglow s), most at its rims, openings and
  // stretched spans (vRim), then fading.
  uniform vec4 uSignalA;
  uniform vec4 uSignalB;
  #endif
  #if defined(SIGNAL) || defined(TRANSMIT)
  varying float vRim;
  uniform float uFilmBase;
  uniform vec3 uSigOpalA;
  uniform vec3 uSigOpalB;
  uniform vec3 uSigOpalC;
  uniform vec3 uSigWarm;
  #endif
  #ifdef TRANSMIT
  // Study 28J (see the vertex shader): the front, what it passed, the core gathering, where from the front;
  // row, junction, core, distance through the tissue; where it entered. uTxGain: how bright an exchange is.
  varying vec4 vTx;
  varying vec4 vPath;
  varying float vEntry;
  varying float vKind;
  uniform float uTxGain;
  // A thin film's colour (interference at three wavelengths) for its thickness in nm, seen at cosT inside it:
  // gold, magenta, blue, turquoise, mint, yellow-green, pink, by thickness, as a soap film's or a comb jelly's.
  vec3 thinFilm(float nm, float cosT) {
    float opd = 2.0 * 1.36 * nm * cosT;
    vec3 c = 0.5 + 0.5 * cos(6.28318 * opd / vec3(640.0, 540.0, 460.0) + vec3(0.0, 0.35, 0.7));
    // Each colour at its full value, a little of white in it: luminous, never neon.
    return mix(vec3(0.92), c / max(max(c.r, c.g), max(c.b, 0.2)), 0.8);
  }
  #endif
  #ifdef CUE
  // The Habitat's M4L (see the vertex shader): the cue here now, its front, and how much has passed here.
  // uCueLook: how much denser it fills where the cue is, how bright its front's colours, how pearly where much
  // has passed. Its colours an opal's (uCueOpalA–C, 28I's at rest).
  varying vec4 vCue;
  uniform vec4 uCueLook;
  uniform vec3 uCueOpalA;
  uniform vec3 uCueOpalB;
  uniform vec3 uCueOpalC;
  #endif
  #ifdef CORE
  // Study 28F: the form's core, lit from within (uCore: how much, 0 leaves it as without), in a thin film's
  // colours at its edges (M3S's passage palette).
  varying float vCore;
  uniform float uCore;
  uniform vec3 uCoreGlow;
  uniform vec3 uCoreOpalA;
  uniform vec3 uCoreOpalB;
  uniform vec3 uCoreOpalC;
  #endif

  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec4 vLook;
  varying float vEdge;
  varying float vPhase;
  varying float vAbove;

  ${ACCUMULATION_GLSL}
`

/**
 * Solid: struts, footings, beads. Opaque, because structure should read
 * clearly, but lit to look translucent — grazing parts glow as if thin, most
 * of all looking toward the light, which the default camera does.
 */
const SOLID_FRAGMENT = /* glsl */ `
  ${SHARED_UNIFORMS}
  ${HISTORY_GLSL}
  #ifdef COLLECTIVE
  uniform vec4 uCBo;
  varying vec4 vCB;
  varying vec4 vCBh;
  varying float vCBg;
  #endif
  uniform float uPores;
  uniform float uFibre;
  uniform float uGrain;
  uniform float uBody;
  #ifdef NEAR_DITHER
  // E03: very near the eye (from x, gone, to y units, whole) it gives way as a fine dissolve fixed to the screen,
  // rather than standing as a wall across the view.
  uniform vec2 uNearDither;
  #endif

  #include <common>
  #include <fog_pars_fragment>

  ${WORLEY}

  void main() {
    #ifdef NEAR_DITHER
    float keep = smoothstep(uNearDither.x, uNearDither.y, length(cameraPosition - vWorld));
    if (keep < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > keep) discard;
    #endif
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float wrap = dot(n, uLightDir) * 0.5 + 0.5;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);

    // Pores: small pits over part of the surface, in world units so they are
    // the same size on a strut and on a footing.
    vec2 w = worley(vUv * 9.0);
    float pore = (1.0 - smoothstep(0.1, 0.19, w.x)) * step(0.5, w.y) * uPores;

    vec3 body = mix(uMid, uPale, 0.4 + 0.45 * vLook.x) * uBody;
    body *= 1.0 - pore * 0.4;

    // Tension: fine fibres running the length of a strand (vUv.y goes round
    // it), so it reads as drawn taut rather than as a smooth glass tube.
    body *= 1.0 - uFibre * 0.2 * (0.5 + 0.5 * sin(vUv.y * 70.0));

    // Sediment: granular and matte, tinted toward the record's own colour,
    // lighter on faces turned to the sky, as settled material is.
    vec2 g = worley(vWorld.xz * 26.0 + vWorld.y * 9.0);
    body = mix(body, mix(body, uTint, 0.55) * (0.78 + 0.34 * g.x) * (0.85 + 0.2 * max(n.y, 0.0)), uGrain);

    vec3 lit = body * (ambient * 0.9 + uLightColor * wrap * 0.8);

    // Glass-like light — thin edges glowing, held light — belongs to
    // membrane and strand, much less to deposited material.
    float glassy = 1.0 - 0.8 * uGrain;
    float thin = pow(1.0 - facing, 1.8);
    float toward = pow(clamp(dot(v, -uLightDir), 0.0, 1.0), 1.5);
    vec3 emit = uBright * thin * (0.14 + 0.45 * toward) * glassy;
    emit += uRim * pow(1.0 - facing, 3.0) * 0.2 * glassy;
    // A faint light held inside, and a sheen on whatever faces the sky.
    emit += uPale * 0.07 * facing * glassy;
    emit += uBright * 0.05 * max(n.y, 0.0);
    // Settled material holds a little light of its own, so plates read as
    // pale deposit rather than as dark debris.
    emit += uTint * 0.12 * uGrain;
    // A strand under tension catches one crisp line of light.
    emit += uBright * pow(max(dot(n, normalize(uLightDir + v)), 0.0), 60.0) * uFibre * 0.9;

    emit *= uGain;

    // Light held in the matter at the foot rises a little way into whatever
    // stands in it, most where it is thin.
    vec4 acc = accumAt(vWorld.xz);
    emit += accumTone(acc.b) * acc.r * exp(-max(vAbove, 0.0) / 0.5) * (0.05 + 0.22 * thin) * glassy;

    // Mint only where the site is live — the scarcity rule, carried by data.
    float breath = 0.7 + 0.3 * sin(uTime * 0.45 + vPhase * 6.0);
    emit += uMint * vLook.y * uGlow * breath * 0.9;

    // Under water the forms read denser, so the waterline crosses them too.
    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - under * 0.5;
    emit *= 1.0 - under * 0.6;

    #if defined(COLLECTIVE) && !defined(WEATHERING)
    if (uCBo.x > 0.0) {
      // (docs/93–94) A strand of the collective body: active, its glassy light; resting, quieter; long abandoned,
      // frosted: its own colour a little lighter, its glassy rim softened (never whitened, never grey); near a renewing
      // newborn, its glass given back first.
      float frs = smoothstep(0.05, 0.8, vCB.z * (1.0 - 0.7 * vCB.w));
      emit *= (0.9 + 0.35 * (vCB.y - 0.4)) * (1.0 - 0.45 * frs);
      vec3 W3s = vec3(0.299, 0.587, 0.114);
      lit = mix(lit, vec3(dot(lit, W3s)) * vec3(0.98, 0.97, 1.04), 0.25 * frs) * (1.0 + 0.2 * frs);
    }
    #endif
    #ifndef WEATHERING
    if (uWZd.x > 0.0) {
      // (docs/91, staged) The global decline: a colony's structure less vital (its glassy light and the light held in
      // it quieter) and gently weathered, a fine pale dust settled on its upward faces.
      float settleS = uWZd.x * smoothstep(0.25, 0.95, n.y) * (0.55 + 0.45 * wzNoise(vWorld.xz * 9.0 + vWorld.y * 3.0));
      lit = mix(lit, wzHueAt(uWZt[5], wzLum(lit) * 1.1, 0.0), 0.35 * settleS);
      emit *= 1.0 - 0.45 * uWZd.x;
    }
    if (uHistStage.w > 0.0) {
      // (docs/88, staged) A colony's structure where its life has gone: a silent ruin's material, its own light gone.
      float fadeS = historyFaded(historyAt(vWorld.xz));
      lit = historyRuin(lit, fadeS);
      emit *= 1.0 - 0.85 * fadeS;
    }
    #endif
    gl_FragColor = vec4(lit + emit, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

/**
 * Film: membranes and shards. Transparent, thicker-looking at grazing angles
 * like a soap film, brighter toward free edges and around apertures, as if
 * held in tension there.
 *
 * Apertures are cells of a Worley pattern in the surface's own world-unit
 * coordinates. Below an openness of about a third nothing opens: the pores
 * are thin spots, *lighter* than the skin around them. Above it, most cells
 * open at once and openness decides how far, so an open membrane is lace.
 *
 * Both earlier passes let a nearly closed sheet show a few isolated holes.
 * Against the dark ground a hole is a dark dot, and two dark dots on a pale
 * rounded sheet are a face — first pupils, then a sheet-ghost's eyes. Pores
 * that are light, or holes that are many, never read that way. None open
 * near a free edge, so a sheet is perforated, not eaten.
 * Colour drifts from pale lavender toward blue-white with the angle — a
 * thin-film shift kept inside the palette, never a rainbow.
 */
const FILM_FRAGMENT = /* glsl */ `
  ${SHARED_UNIFORMS}
  ${HISTORY_GLSL}
  // (107D) How fully this film answers Flourishing's optics (uWZe.x): a living film 1, an ended contour's remains less.
  uniform float uEcoLive;
  #ifdef COLLECTIVE
  uniform vec4 uCBo;
  varying vec4 vCB;
  varying vec4 vCBh;
  varying float vCBg;
  #endif
  uniform float uOpenness;
  #ifdef CLEARANCE
  // E03: where a Bridgework strand passes through the sheet it opens round it (from x to y units), so the strand
  // reads as passing through an opening, not as cutting the sheet.
  varying float vClear;
  uniform vec2 uClear;
  #endif
  // Study 10 (lifecycle, dev flag only): an old contour fading. 1 everywhere else.
  uniform float uFade;
  #ifdef WEATHERING
  // C04's study: x milk (consolidated), y matte (its held light and rim dulled), z its edges softened, w the ground's
  // tone; each from what the contour still holds (LifecycleLayer).
  uniform vec4 uWeather;
  // (docs/91) A living resident's share of the staged global decline (LifecycleLayer: 0 once it has ended).
  uniform float uDeclineR;
  uniform vec3 uWeatherTint;
  uniform vec3 uGroundTint;
  // C04 (docs/80), three approaches on one contour: x its nacre (a pearly sheen in growth bands), y its lace (the
  // membrane's own openings, reaching its edge), z its edge dissolving, w the ground's tone where it lies on it; and
  // x matte (its held light dulled), y clarity (ice: clearer, a sharper glint), z its openings' lips catching the
  // light, w how soft its dissolving edge is. Its height over the ground (vertex).
  uniform vec4 uWf;
  uniform vec4 uWg;
  uniform vec4 uWx;
  varying float vGroundH;
  // C04 (docs/81), the farewell: x the flush travelling with the last breath, y consolidated (rose pearl, marbled), z
  // weathering (dusty lilac, frost), w at rest (pearl warmth); and its dissolving (x how far, y how soft its edge, z
  // the frost on that edge, w the one slow pulse at rest). The breath's wave and where each point lies.
  uniform vec4 uWc;
  uniform vec4 uWd;
  uniform vec4 uWb;
  // C04 (docs/82), the quiet farewell: x how far its light has gone, y where along it the light has drained to (from its
  // crest down), z how far it has thinned and receded, w the last small pulse of what remains.
  uniform vec4 uWq;
  // C04 (docs/83), its material as it goes: x which (0 as docs/82, 1 dark nacre, 2 smoky opal, 3 weathered tissue), y how
  // dense its body is, z the ground's residue tone its last colour goes to, w its edge's unevenness.
  uniform vec4 uWm;
  varying float vSN;
  varying float vRidge;
  #endif
  uniform float uSpecular;
  uniform float uFlow;
  // How strongly the closed sheet's thin spots show (1 everywhere but the
  // Habitat's look=soft comparison, docs/15-habitat-c-visual.md).
  uniform float uSpots;
  #ifdef ENCOUNTER
  varying float vStretch;
  #endif
  #ifdef STRUCTURE
  // M4C: where its density shows fully (from, to), how much fuller, how much light it holds there.
  uniform vec4 uStructure;
  #endif
  #ifdef STAIN
  // The Habitat's M1: the cue a resident has gathered from the air (a
  // signal, not matter), as a cool stain in its film: colour, and how much.
  uniform vec4 uStain;
  #endif
  #ifdef RELEASE
  // D1: where each of its films came away (across its width from the foot,
  // height above the foot, radius, how far it has come away: 0..1), and
  // the direction across it. The sheet is thinner there, opening where
  // most has gone: that much of its body has left.
  uniform vec4 uLeft[4];
  uniform vec2 uAcross;
  uniform vec3 uBase;
  varying vec3 vRest;
  #endif
  #ifdef PASSAGE
  // The Habitat's M3S (docs/27-sheath-and-passage.md): for each film that
  // came away, how freshly (1 as it parts .. 0 a few seconds on). Where the
  // sheet has just thinned, round the edge of the mark, it shows a thin
  // film's colours, as a soap film does as it thins: only there, only then.
  uniform vec4 uLeftFresh;
  uniform vec3 uOpalA;
  uniform vec3 uOpalB;
  uniform vec3 uOpalC;
  #endif
  #ifdef HOLES
  varying float vHole;
  #endif
  #ifdef NEAR_FADE
  // The Habitat (first person): the back-lit rim light and the fold light
  // fade near the camera (from x to y units), where a curving sheet would
  // flare white and show its facets (docs/11-presence-study.md).
  uniform vec2 uNearFade;
  #endif
  #ifdef FAR_QUIET
  // Study 34 (M5R): a sheet further off is quieter, as distance quiets a thing seen through air. From x to y
  // units: its bright lines (free edges, lips, glints, folds, pulses) fall away by z, its broad rim light by
  // half as much, the light it adds where sheets overlap by half as much; its tones draw together toward its own
  // even body colour (a third of z); and its body fills by w, so it keeps its volume rather than thinning.
  uniform vec4 uFarQuiet;
  // Study 35: the pocket attended to (FAR_FOCUS) is spared it: centre, reach, how much.
  uniform vec4 uFarFocus;
  #endif
  #ifdef EMBODY
  // Study 35 (M5R2): a sheet's material presence from its own structure, not its overall opacity: fuller and a
  // little milkier near its root (within x units of its foot, by y), where it folds (z, as a doubled sheet),
  // and where the form made it thick (w).
  uniform vec4 uEmbody;
  #endif
  #ifdef NEAR_ALPHA
  // The Habitat's M3R: a sheet close to the eye thins (to z of its opacity
  // nearer than x units, fully itself beyond y), so passing by a membrane
  // shows it as a film in front of the world, not a pale wall over it.
  uniform vec3 uNearAlpha;
  #endif
  #ifdef NOTICE
  // The Habitat's M3N (lib/notice.js): a resident noticing the visitor
  // frosts, from the side they come from. The side (xz, unit, toward the
  // visitor), how dense, how far across the sheet it has spread (0..);
  // its foot and height; and its colour.
  uniform vec4 uNotice;
  uniform vec4 uNoticeAt;
  uniform vec3 uNoticeTint;
  #endif
  #ifdef SENSE
  // E01 part 2 (LifecycleLayer SENSE): what this resident perceives, as the simulation gathers it. A release's:
  // toward where the cue is (xz), how far its dose has come toward letting go (0..1), its commitment (receding,
  // then releasing: 0..1). A need's: toward the one calling, how far its need dose has come toward giving, how
  // ready it is (standing with plenty and rested). Its foot and height. How the shimmers run (the release's up
  // toward its crest, the need's down into its foot), the pulse of a gift, its lower body's draw.
  uniform vec4 uSenseR;
  uniform vec4 uSenseN;
  uniform vec4 uSenseAt;
  uniform vec4 uSenseF;
  #endif
  #ifdef CUE_ACK
  // Study 39 (M5R2S, lib/signal.js): the cue's arrival at this resident, read
  // from the commons. The side it arrived on (xz, unit, toward where the cue
  // is), how much (0..1), how far across the sheet it has spread (0 at that
  // side .. 1 at the far side); its foot and height; an opal's colours (the
  // same as 02's where the cue passes through it, M4L's CUE).
  uniform vec4 uAck;
  uniform vec4 uAckAt;
  uniform vec3 uAckOpalA;
  uniform vec3 uAckOpalB;
  uniform vec3 uAckOpalC;
  #endif

  #include <common>
  #include <fog_pars_fragment>

  ${WORLEY}
  ${WARM_GLSL}
  #ifdef WARM
  // Where matter is crossing into or out of this body (xyz), how far the
  // cue reaches (w), how strongly now, and the little light it adds.
  uniform vec4 uWarmAt;
  uniform float uWarmIn;
  uniform float uWarmGlow;
  // Approach B: matter taken in lately at the foot (0..1), how far along the
  // surface it has come, its light, and how much denser it makes the sheet.
  uniform vec4 uGrow;
  varying float vAlong;
  #ifdef CIRCULATION
  // B02: the circulation's own matter in the body (b01i's mineral): how much of what is drawn is B's matter rather than
  // A's (x), how settled it is (y, 0 taking it in .. 1 assimilated), its pearlescence (z), its own phase (w); and its
  // colours: champagne veils, violet inclusions, an ivory pearl.
  uniform vec4 uCirc;
  uniform vec3 uCircA;
  uniform vec3 uCircB;
  uniform vec3 uCircC;
  #ifdef CIRC_BLOOM
  // B02b: an exchange's bloom (how strong, its centre and radius along the sheet from the foot in m, how warm: 1 the
  // matter's own, 0 settled to pearl); its layers' drift, the sheet's length (m), how quiet it is held (dormant);
  // waking's (how strong, its front and edge along the sheet, m). Its colours: a warm core, a lilac and a moonstone
  // sheen.
  uniform vec4 uBloom;
  uniform vec4 uBloomS;
  uniform vec4 uWake;
  uniform vec3 uBloomCore;
  uniform vec3 uBloomLilac;
  uniform vec3 uBloomSheen;
  #if defined(BLOOM_FRONT) || defined(BLOOM_SOFT)
  // B02c: assimilation diffusing (how strong, its margin and width along the sheet from the foot in m, how far taken
  // in: 0 its richness .. 1 the sheet's own); giving converging (how strong, its margin, how gathered at the foot, how
  // far settled back). B02d: assimilation permeating (its warmth, how far it has reached and its edge's width in m, the
  // fullness it leaves); giving gathering (its warmth, how far the region still reaches, how gathered at the foot, the
  // fullness settling back).
  uniform vec4 uDiff;
  uniform vec4 uConv;
  #endif
  #ifdef BLOOM_FRONT
  // (B02c's softer violet and mauve between its layers.)
  uniform vec3 uBloomVio;
  uniform vec3 uBloomMauve;
  // Its material at a point: amber in its layers, champagne between; the inner layer's smoky violet beneath; mauve
  // inclusions (the transmission's matter, softened).
  vec3 bloomColour(float layer, float inner, float incl) {
    vec3 c = mix(uCircA, uBloomCore, layer);
    c = mix(c, uBloomVio, 0.45 * (1.0 - inner) * (1.0 - 0.6 * layer));
    return mix(c, uBloomMauve, 0.55 * incl * (1.0 - layer));
  }
  #endif
  #endif
  #endif
  #endif
  #ifdef CONDUIT_FOLD
  // The fold's matter: its colour, and how far it has moved along the fold.
  uniform vec3 uFoldWarm;
  uniform float uFoldPhase;
  varying vec4 vFold;
  #endif

  void main() {
    float open = clamp(vLook.w * uOpenness, 0.0, 1.0);
    // Stretched along the surface's length, so openings are ovals that follow
    // the growth rather than round punched holes.
    // Small and many, so an open surface reads as lace — never as a pair
    // of holes, which is a face.
    vec2 w = worley(vec2(vUv.x, vUv.y * 0.62) * 5.2);
    float margin = smoothstep(0.2, 0.55, vEdge);
    float lace = smoothstep(0.35, 1.0, open);
    // About half the cells open, more as the sheet opens toward lace: on the
    // large anchor sheets every cell open read as dense dark spotting.
    float opens = step(w.y, 0.5 + 0.4 * lace) * step(0.001, lace);
    float r = mix(0.12, 0.42, lace) * (0.55 + 0.45 * fract(w.y * 7.31)) * opens * margin;
    #ifdef RELEASE
    float gone = 0.0;
    #ifdef PASSAGE
    float thinning = 0.0;
    #endif
    for (int k = 0; k < 4; k++) {
      vec4 L = uLeft[k];
      if (L.w <= 0.0) continue;
      vec2 d = vec2(dot(vRest.xz - uBase.xz, uAcross) - L.x, vRest.y - uBase.y - L.y) / L.z;
      float gk = exp(-dot(d, d));
      gone = max(gone, L.w * gk);
      #ifdef PASSAGE
      // A ring a little wider than the mark, where the sheet is thinning.
      float e = exp(-dot(d, d) * 0.5);
      thinning = max(thinning, uLeftFresh[k] * e * (1.0 - 0.7 * gk));
      #endif
    }
    #ifdef WEATHERING
    // (docs/81: in its farewell the body is whole; it dissolves from its edges and between its folds instead.)
    gone *= 1.0 - step(0.001, uWc.x + uWc.y + uWc.z + uWc.w + uWd.x + uWd.w + uWq.x + abs(uWq.y) + uWq.z + uWq.w);
    #endif
    // Where it left, the sheet opens into fine lace (small, many, uneven:
    // never one hole, which reads as an eye), most at the mark's middle.
    vec2 wl = worley(vec2(vUv.x, vUv.y * 0.62) * 17.0);
    if (wl.x < 0.3 * smoothstep(0.45, 1.0, gone) * step(wl.y, 0.6) * (0.5 + 0.5 * fract(wl.y * 5.17)) * margin) discard;
    #endif
    if (w.x < r) discard;
    #ifdef HOLES
    // Study 28: an opening or the outline cuts the sheet, and its rim holds
    // light as a free edge does.
    if (vHole < 0.0) discard;
    float holeLip = 1.0 - smoothstep(0.0, 0.07, vHole);
    #endif
    float lip = r > 0.0 ? (1.0 - smoothstep(r, r + 0.05, w.x)) * smoothstep(0.12, 0.3, r) : 0.0;
    // Thin spots: the closed membrane's pores, lighter rather than dark.
    float thinSpot = (1.0 - smoothstep(0.08, 0.16, w.x)) * step(w.y, 0.7) * (1.0 - lace) * step(0.001, vLook.w) * margin * uSpots;

    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = abs(dot(n, v));
    float fres = pow(1.0 - facing, 1.5);
    float wrap = dot(n, uLightDir) * 0.5 + 0.5;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);

    vec3 tint = mix(uTint, uRim, fres * 0.6);
    tint = mix(uMid, tint, 0.55 + 0.35 * vLook.x);
    vec3 lit = tint * (ambient * 0.8 + uLightColor * wrap * 0.6);

    float toward = pow(clamp(dot(v, -uLightDir), 0.0, 1.0), 1.5);
    #ifdef NEAR_FADE
    float nearK = smoothstep(uNearFade.x, uNearFade.y, length(cameraPosition - vWorld));
    toward *= nearK;
    #endif
    float edge = 1.0 - smoothstep(0.0, 0.35, vEdge);
    // (Study 34: none nearby; more further off, with farQuiet.)
    float quiet = 0.0;
    float qk = 0.0;
    #ifdef FAR_QUIET
    quiet = smoothstep(uFarQuiet.x, uFarQuiet.y, length(cameraPosition - vWorld));
    quiet *= 1.0 - uFarFocus.w * (1.0 - smoothstep(uFarFocus.z, uFarFocus.z + 4.0, length(vWorld.xz - uFarFocus.xy)));
    qk = uFarQuiet.z * quiet;
    #endif
    float lines = 1.0 - qk;
    float rimK = 1.0 - 0.5 * qk;
    vec3 emit = uBright * (fres * (0.14 + 0.36 * toward) * rimK + (lip * 0.16 + edge * uEdgeGlow + thinSpot * 0.05) * lines);
    // Light held inside the sheet, strongest face-on, so a membrane glows
    // as a surface rather than only at its outline.
    emit += uTint * 0.11 * (1.0 - 0.5 * fres);
    // Light travelling slowly along the surface's length (vUv.y): sparse
    // soft pulses, two speeds, so a film can carry movement without blinking.
    float flow = uFlow * max(
      pow(0.5 + 0.5 * sin(vUv.y * 1.3 - uTime * 0.45), 14.0),
      0.8 * pow(0.5 + 0.5 * sin(vUv.y * 0.47 + uTime * 0.21 + 1.7), 20.0)
    );
    flow *= lines;
    emit += uBright * flow * 0.55;
    emit *= uGain;
    // Wet highlight on membranes; a sharper glint on the shards.
    float spec = pow(max(dot(n, normalize(uLightDir + v)), 0.0), 28.0) * lines;
    emit += uBright * spec * uSpecular;
    float breath = 0.7 + 0.3 * sin(uTime * 0.45 + vPhase * 6.0);
    emit += uMint * vLook.y * uGlow * breath * 0.6 * (0.4 + 0.6 * fres);
    #ifdef FAR_QUIET
    // Its tones drawn together toward the sheet's own even colour, lit and glowing as on average.
    {
      float even = qk / 3.0;
      lit = mix(lit, mix(uMid, uTint, 0.75) * (ambient * 0.8 + uLightColor * 0.3), even);
      emit = mix(emit, (uTint * 0.11 + uBright * 0.1) * uGain, even);
    }
    #endif

    // Lips and glints only where the film is present at all, so a skirt
    // fading into the ground does not leave its rim drawn in highlights.
    float presence = smoothstep(0.0, 0.08, vLook.z);

    // Light from the accumulated matter at the sheet's foot rises into it:
    // strongest at the base and where the sheet is seen thin, fading with
    // height. Folds (where the surface turns sharply: curvature from the
    // normal's change per unit of surface) hold more of it, as a doubled
    // sheet does.
    vec4 acc = accumAt(vWorld.xz);
    vec3 tone = accumTone(acc.b);
    float rise = acc.r * exp(-max(vAbove, 0.0) / 0.6);
    float curve = length(fwidth(n)) / max(length(fwidth(vWorld)), 1e-4);
    float fold = smoothstep(2.5, 8.0, curve) * presence;
    #ifdef NEAR_FADE
    fold *= nearK;
    #endif
    fold *= lines;
    #ifdef CONDUIT_FOLD
    // The fold's lofted mesh shows this per-triangle measure as facets; its
    // roll is lit along its lip instead (aEdge).
    fold = 0.0;
    #endif
    #ifdef TRANSMIT
    // (Study 28J: so does a thin shell's tight crest: triangular flecks.)
    fold = 0.0;
    #endif
    #if defined(CORE) || defined(DENSE)
    // Study 28F and 28G: a body of chambers (or a porous membrane) has many surfaces, one behind another,
    // and its mesh's facets read as folds: there the ground's light, risen into every one, sparkled white.
    // Each holds less of it.
    fold *= 0.15;
    rise *= 0.45;
    #endif
    vec3 held = tone * (rise * (0.03 + 0.13 * fres) + fold * (0.02 + 0.08 * acc.r));
    #ifdef CONDUIT_FOLD
    // The matter carried through the fold: small champagne specks in its
    // inner skin, as many as there is matter, moving at the matter's own
    // speed (they stand still where it does not move).
    // (They carry their own alpha: the inner skin itself is faint.)
    vec2 sp = worley(vec2(vFold.x - uFoldPhase, vFold.y) * 12.0);
    float speck = (1.0 - smoothstep(0.05, 0.11, sp.x)) * step(sp.y, vFold.w) * vFold.z * smoothstep(0.0, 0.03, vLook.z);
    // Its own colour at a moderate brightness, so it stays champagne rather than white.
    lit = mix(lit, uFoldWarm * 0.65, speck * 0.9);
    emit = mix(emit, uFoldWarm * 0.2, speck * 0.9);
    #endif
    #ifdef WARM
    float wd = length(vWorld - uWarmAt.xyz) / uWarmAt.w;
    float wa = uWarmIn * exp(-wd * wd) * presence * warmGate(lit + emit);
    lit = warmed(lit, wa);
    emit = warmed(emit, wa) + uWarmTint * wa * uWarmGlow;
    // B: from the foot up into the sheet along its own columns, unevenly
    // across them, as far as the recent uptake reaches.
    // Fuller low down, with a soft front a little brighter where it has got to.
    float reach = uGrow.y * (0.8 + 0.25 * sin(vUv.x * 11.0 + 1.3) + 0.15 * sin(vUv.x * 27.0 + 0.4));
    float along = vAlong / max(reach, 1e-3);
    float front = exp(-pow((along - 0.78) / 0.2, 2.0));
    #ifdef CIRCULATION
    // B02: B's matter embedded in the membrane, not lit on it: champagne veils and violet inclusions varying along and
    // across the sheet (as in the transmission), a faint pearlescence turning with the angle, and the sheet a little
    // fuller where it is. Its front stays soft (no band climbing the sheet), and as it is assimilated it spreads thinner
    // and turns pearl. A's matter keeps the warm accent, in proportion.
    float gb = uGrow.x * (0.75 * (1.0 - smoothstep(0.5, 1.0, along)) + mix(0.3, 0.08, uCirc.x) * front) * presence;
    float gbm = gb * uCirc.x;
    float gbw = gb - gbm;
    lit = warmed(lit, gbw);
    emit = warmed(emit, gbw) + uWarmTint * gbw * uGrow.z;
    float vein = 0.5 + 0.5 * sin(vUv.x * 17.0 + vAlong * 9.0 + 1.7 * sin(vUv.x * 5.0 + vAlong * 3.0 + uCirc.w));
    float incl = smoothstep(0.6, 0.92, 0.5 + 0.5 * sin(vUv.x * 23.0 - vAlong * 13.0 + 2.0 * sin(vAlong * 4.0 + vUv.x * 7.0 + 1.3 * uCirc.w)));
    float pearl = uCirc.z * (0.5 + 0.5 * sin(fres * 9.0 + vUv.x * 6.0 + vAlong * 4.0 + uCirc.w));
    vec3 mineral = mix(mix(uCircA, uCircC, 0.4 * vein + 0.45 * uCirc.y), uCircB, 0.75 * incl * (1.0 - 0.5 * uCirc.y));
    mineral = mix(mineral, uCircC, 0.3 * pearl);
    // (Carried at the body's own brightness, so only its hue can show it: given more weight than the warm accent's, or
    // on the pale membrane it hardly read.)
    float mw = clamp(1.5 * gbm, 0.0, 0.92);
    // (Its colour carried at the body's own brightness, a little deeper where an inclusion is: embedded, not glowing.)
    lit = mix(lit, mineral * (warmLuma(lit) / warmLuma(mineral)) * (1.0 - 0.22 * incl), mw);
    emit = mix(emit, mineral * (warmLuma(emit) / warmLuma(mineral)), mw) + mineral * gbm * uGrow.z;
    #else
    float gb = uGrow.x * (0.75 * (1.0 - smoothstep(0.5, 1.0, along)) + 0.3 * front) * presence;
    lit = warmed(lit, gb);
    emit = warmed(emit, gb) + uWarmTint * gb * uGrow.z;
    #endif
    #endif
    float alpha = vLook.z * (0.45 + 0.75 * fres) + (lip * 0.2 * lines + spec * uSpecular * 0.5) * presence + edge * uEdgeGlow * 1.3 * lines + flow * 0.35;
    #ifdef FAR_QUIET
    // (Its body fuller as its lines fall away: it keeps its volume.)
    alpha += uFarQuiet.w * quiet * vLook.z;
    #endif
    #ifdef EMBODY
    {
      // Rooted: fuller where it leaves the ground; folded: a doubled sheet is denser; thick: as the form made it.
      // Denser reads as more of the sheet's own pale, milky tint, less of what lies behind it: not darker (a
      // darker, dimmer sheet read as thinner against the pale ground), and its own light kept.
      float root = exp(-max(vAbove, 0.0) / uEmbody.x) * presence;
      float folded = smoothstep(2.5, 8.0, curve) * presence;
      #if defined(CORE) || defined(DENSE)
      folded *= 0.3;
      #endif
      #if defined(TRANSMIT) || defined(CONDUIT_FOLD)
      folded = 0.0;
      #endif
      float thick = smoothstep(0.3, 1.0, vLook.x) * presence;
      float dense = uEmbody.y * root + uEmbody.z * folded + uEmbody.w * thick;
      alpha += dense;
      lit = mix(lit, uTint * 0.92, clamp(1.2 * dense, 0.0, 0.4));
    }
    #endif
    #ifdef STRUCTURE
    // M4C: fuller where its tissue carries (where the form made it denser: its joins, gathered connections and
    // tension, its foot), and holding a little light there; its free surfaces as they were.
    {
      float carry = smoothstep(uStructure.x, uStructure.y, vLook.z) * presence;
      alpha += uStructure.z * carry * (0.55 + 0.45 * fres);
      emit += uTint * uStructure.w * carry;
    }
    #endif
    #ifdef RELEASE
    // Thinner where its films have come away.
    alpha *= 1.0 - 0.55 * gone;
    #endif
    #ifdef HOLES
    alpha += 0.24 * holeLip;
    emit += uBright * 0.16 * holeLip;
    #endif
    #ifdef SIGNAL
    {
      // The thin film, in M3S's passage colours, at the sheet's own brightness (never brighter than it).
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      // The front: how far it has spread from where the exchange happened, and where this point is from it.
      float since = uTime - uSignalA.w;
      float d = length(vWorld - uSignalA.xyz);
      float front = since * uSignalB.y;
      float x = (d - front) / uSignalB.z;
      float at = exp(-x * x);
      // Behind the front, a short afterglow, gone in a second or two.
      float after = d < front ? exp(-max(since - d / uSignalB.y, 0.0) / uSignalB.w) : 0.0;
      float act = uSignalB.x * step(0.0, since) * (at + 0.4 * after) * (0.3 + 0.7 * vRim) * presence;
      // Its colours shift as it passes (the phase carried by the front), and a little with the angle.
      float ph = fract(0.85 * (1.0 - facing) + 0.25 * vUv.y + 0.015 * uTime + 0.35 * clamp(x, -2.0, 2.0) * act);
      vec3 opal = ph < 0.5 ? mix(uSigOpalA, uSigOpalB, smoothstep(0.0, 0.5, ph)) : mix(uSigOpalB, uSigOpalC, smoothstep(0.5, 1.0, ph));
      // In an exchange the colours deepen (more saturated, never brighter: held at the sheet's brightness).
      float ol = dot(opal, vec3(0.3, 0.5, 0.2));
      opal = mix(opal, clamp(mix(vec3(ol), opal, 1.9), 0.0, 1.0), clamp(act, 0.0, 1.0));
      vec3 hue = opal * (lum / max(dot(opal, vec3(0.3, 0.5, 0.2)), 1e-3));
      // Where matter is actually crossing (the front's leading edge only), a pale champagne, gone as it passes.
      float xl = (x - 0.25) / 0.35;
      float lead = exp(-xl * xl) * act;
      vec3 warm = uSigWarm * (lum / max(dot(uSigWarm, vec3(0.3, 0.5, 0.2)), 1e-3));
      float base = uFilmBase * pow(fres, 1.6) * presence;
      float k = clamp(base + act * (0.7 + 0.3 * fres), 0.0, 0.9);
      lit = mix(lit, hue, 0.8 * k);
      lit = mix(lit, warm, 0.3 * lead);
      emit = mix(emit, hue * 0.35, 0.45 * k) + opal * 0.08 * act;
      alpha += 0.07 * act;
    }
    #endif
    #ifdef TRANSMIT
    vec3 txAdd = vec3(0.0);
    {
      // At rest, as 28I's: a thin film's colours only at grazing angles, at the sheet's own brightness.
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      float ph0 = fract(0.85 * (1.0 - facing) + 0.25 * vUv.y + 0.015 * uTime);
      vec3 opal = ph0 < 0.5 ? mix(uSigOpalA, uSigOpalB, smoothstep(0.0, 0.5, ph0)) : mix(uSigOpalB, uSigOpalC, smoothstep(0.5, 1.0, ph0));
      vec3 hue0 = opal * (lum / max(dot(opal, vec3(0.3, 0.5, 0.2)), 1e-3));
      float base = uFilmBase * pow(fres, 1.6) * presence;
      lit = mix(lit, hue0, 0.8 * base);
      emit = mix(emit, hue0 * 0.35, 0.45 * base);

      // An exchange: light carried in the tissue, its own (added, not hidden by the sheet's transparency).
      float front = vTx.x;
      float trail = vTx.y;
      float gath = vTx.z;
      float A = (front + 0.6 * trail) * (0.55 + 0.6 * vRim) * presence;
      float C = gath * presence;
      if (A + C > 0.003) {
        float far = smoothstep(5.0, 15.0, length(cameraPosition - vWorld));
        float cosT = sqrt(1.0 - (1.0 - facing * facing) / (1.36 * 1.36));
        // Rows along the tissue (across a web or span; a body's meridians): soft, and wavering a little as they
        // go, so they read as filaments of light in a liquid rather than ruled lines. Wider with distance, by the
        // pixel's own distance (smooth: a screen derivative of the per-triangle path data showed as triangular
        // flecks). At junctions, where two parts' rows meet without matching, they give way to the glow.
        float row = vPath.x + 0.22 * sin(vPath.w * 2.1 + uTime * 0.55) + 0.12 * sin(vPath.w * 4.7 - uTime * 0.8 + vPath.x * 1.3);
        float rd = abs(row - floor(row + 0.5));
        float sN = 0.12 * (1.0 + 1.3 * far);
        // (A span's rows keep to fractions of its width, so where it narrows into the core they gather to a point:
        // there they give way too.)
        float foot = vKind > 1.5 ? smoothstep(0.45, 1.1, vPath.w) : 1.0;
        // (So do a body's meridians where they meet, at its poles.)
        foot *= vKind < 0.95 ? smoothstep(0.3, 0.75, vKind / 0.9) : 1.0;
        float narrow = exp(-(rd * rd) / (sN * sN)) * (0.12 / sN) * (1.0 - 0.85 * vPath.y) * foot;
        float sB = 0.32 * (1.0 + 0.6 * far);
        float broad = exp(-(rd * rd) / (sB * sB)) * (1.0 - 0.5 * vPath.y);
        // Along each row the light flows in soft swells (the comb's beating, as a travelling wave), not in plates:
        // plates, all one size and evenly spaced across evenly spaced rows, read as a grid of pixels.
        float wave = vPath.w * 4.6 - uTime * 3.2 + row * 0.5;
        float sw = 0.5 + 0.5 * sin(wave);
        float beat = sw * sw * (3.0 - 2.0 * sw);
        // A wet surface: slow ripples moving over it tilt the light into small bright highlights.
        vec3 q = vWorld * 9.0;
        vec3 rip = vec3(sin(q.x * 1.3 + q.z * 0.7 + uTime * 1.9), sin(q.y * 1.7 - q.x * 0.6 + uTime * 1.3), sin(q.z * 1.1 + q.y * 0.9 - uTime * 2.3));
        rip += 0.6 * vec3(sin(q.z * 3.1 - q.y * 1.9 + uTime * 3.1), sin(q.x * 2.7 + q.z * 2.2 - uTime * 2.6), sin(q.y * 3.3 - q.x * 1.4 + uTime * 2.9));
        vec3 n2 = normalize(n + 0.16 * (A + C) * rip);
        vec3 rf = reflect(-v, n2);
        float glint = pow(max(dot(rf, uLightDir), 0.0), 140.0) * 2.6 + pow(max(rf.y, 0.0), 40.0) * 0.05;
        // The film's thickness: the beating, where the front is (it thickens as it passes), and a slow drift in
        // space itself (continuous across the tissue, so the colours flow rather than sit in rows); a second,
        // deeper layer thicker, its colours different (depth within the tissue).
        float nm = 330.0 + 120.0 * sin(wave * 0.5) + 110.0 * clamp(vTx.w, -2.0, 2.0) + 70.0 * sin(dot(vWorld, vec3(2.3, 1.1, 1.7)) + uTime * 0.5) + 45.0 * sin(dot(vWorld, vec3(-1.3, 2.9, 0.8)) * 1.6 - uTime * 0.8);
        vec3 film1 = thinFilm(nm, cosT);
        vec3 film2 = thinFilm(nm * 1.45 + 80.0, mix(cosT, 1.0, 0.5));
        float J = vPath.y;
        // Up close, the rows and highlights (bright, and thin); from further, the glow they make (wider,
        // a little brighter). Light over whole areas is kept low: it adds up through every layer of the tissue.
        vec3 light = film1 * (narrow * (0.3 + 1.0 * beat) * 0.9 + broad * 0.14) * A;
        light += film2 * (0.08 + 0.24 * far) * (front * (1.0 + 1.2 * J) + 0.35 * trail) * (0.55 + 0.6 * vRim) * presence;
        light += mix(vec3(1.0), film1, 0.75) * glint * (A + 0.6 * C);
        // Gathered in the core: its meridians lit, and a fuller light in it, warm at its heart.
        light += (film1 * (narrow * 1.1 + broad * 0.12) * (0.5 + 0.8 * beat) + mix(film2, uSigWarm, 0.45) * 0.1) * C;
        // Where matter crossed in: champagne, a moment.
        light += uSigWarm * vEntry * 0.35 * presence;
        txAdd = light * uTxGain * (1.0 + 1.0 * far);
        // The tissue itself takes the colour, and fills (denser where the light is).
        vec3 hue = film1 * max(lum, 0.35);
        lit = mix(lit, hue, clamp(0.25 * A + 0.2 * C, 0.0, 0.45));
        alpha += 0.12 * front * presence + 0.05 * trail * presence + 0.1 * C + 0.15 * vEntry * presence;
      }
    }
    #endif
    #ifdef CUE
    vec3 cueAdd = vec3(0.0);
    {
      float k = vCue.x;
      float front = vCue.y;
      float hist = vCue.z;
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      // Where much has passed over the world's life: a pearl at grazing angles, at the sheet's own brightness
      // (a quiet record, there whether or not the cue is passing now).
      float ph = fract(0.85 * (1.0 - facing) + 0.02 * uTime);
      vec3 opal = ph < 0.5 ? mix(uCueOpalA, uCueOpalB, ph * 2.0) : mix(uCueOpalB, uCueOpalC, ph * 2.0 - 1.0);
      vec3 pearlHue = opal * (lum / max(dot(opal, vec3(0.3, 0.5, 0.2)), 1e-3));
      lit = mix(lit, pearlHue, uCueLook.z * hist * pow(fres, 1.4) * presence);
      // Where the cue is now: the tissue fills a little (denser, a little brighter), as a held breath, and takes
      // an opal's soft colours (28I's at rest: pearl, lilac, a cool aqua), most at grazing angles, flowing along
      // it downwind as the air carries the cue through it; where it is arriving (its front), a little more. Kept
      // quiet: its light adds up through every layer of the tissue.
      float sig = clamp(k + 0.5 * front, 0.0, 1.0);
      alpha += uCueLook.x * k * presence;
      emit += lit * 0.1 * k * presence;
      if (sig > 0.003) {
        float far = smoothstep(5.0, 15.0, length(cameraPosition - vWorld));
        float graze = 0.3 + 0.7 * fres;
        float flow = fract(vCue.w * 3.2 - uTime * 0.07 + 0.55 * (1.0 - facing) + 0.08 * sin(dot(vWorld, vec3(1.3, 0.7, 1.1)) + uTime * 0.3));
        vec3 op = flow < 0.5 ? mix(uCueOpalA, uCueOpalB, flow * 2.0) : mix(uCueOpalB, uCueOpalC, flow * 2.0 - 1.0);
        vec3 hue = op * (max(lum, 0.3) / max(dot(op, vec3(0.3, 0.5, 0.2)), 1e-3));
        lit = mix(lit, hue, clamp(0.55 * sig * graze, 0.0, 0.5) * presence);
        cueAdd = op * sig * graze * presence * uCueLook.y * (1.0 + 0.6 * far);
      }
    }
    #endif
    #ifdef CORE
    // Study 28F: a living core where matter has gathered. Denser, and lit from within most where it is
    // seen face-on (depth, not rim), breathing slowly; at its edges a thin film's colours, at the sheet's own
    // brightness, a share of it. Elsewhere (vCore 0) the film is as it was.
    {
      float c = vCore * uCore * presence;
      float pulse = 0.82 + 0.18 * sin(uTime * 0.55 + vWorld.x * 0.8 + vWorld.z * 0.6);
      float inner = c * (0.5 + 0.5 * facing);
      emit += uCoreGlow * inner * 0.08 * pulse;
      alpha += inner * 0.05;
      float ph = fract(0.9 * (1.0 - facing) + 0.3 * vUv.y + 0.012 * uTime);
      vec3 opal = ph < 0.5 ? mix(uCoreOpalA, uCoreOpalB, smoothstep(0.0, 0.5, ph)) : mix(uCoreOpalB, uCoreOpalC, smoothstep(0.5, 1.0, ph));
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      vec3 hue = opal * (lum / max(dot(opal, vec3(0.3, 0.5, 0.2)), 1e-3));
      float k = c * (0.2 + 0.6 * fres) * 0.45;
      lit = mix(lit, hue, k);
      emit = mix(emit, hue * 0.35, k * 0.5);
    }
    #endif
    #ifdef PASSAGE
    // The thin film's colours: pearl through rose-lilac to a pale aqua, by
    // how thin it is there and the angle it is seen at; at the sheet's own
    // brightness, a share of it, never a rainbow.
    {
      float ph = fract(1.4 * thinning + 0.9 * (1.0 - facing) + 0.35 * vUv.y);
      vec3 opal = ph < 0.5 ? mix(uOpalA, uOpalB, smoothstep(0.0, 0.5, ph)) : mix(uOpalB, uOpalC, smoothstep(0.5, 1.0, ph));
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      vec3 hue = opal * (lum / max(dot(opal, vec3(0.3, 0.5, 0.2)), 1e-3));
      float k = smoothstep(0.08, 0.45, thinning) * presence;
      lit = mix(lit, hue, 0.75 * k);
      emit = mix(emit, hue * 0.35, 0.4 * k) + opal * 0.07 * k;
      alpha += 0.08 * k;
    }
    #endif
    #ifdef WARM
    alpha += gb * uGrow.w;
    #endif
    #ifdef CONDUIT_FOLD
    alpha += speck * 0.7;
    #endif
    #ifdef ENCOUNTER
    // Pressed, the sheet stretches thin: clearer, and a little lighter in its own colour.
    alpha *= 1.0 - 0.45 * vStretch;
    emit += uTint * 0.22 * vStretch;
    #endif

    #ifdef STAIN
    // Toward the cue's own colour at the sheet's brightness, strongest low
    // down where the air reaches it first.
    {
      float k = uStain.w * (0.55 + 0.45 * exp(-max(vAbove, 0.0) / 0.5)) * presence;
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      vec3 hue = uStain.rgb * (lum / max(dot(uStain.rgb, vec3(0.3, 0.5, 0.2)), 1e-3));
      lit = mix(lit, hue * 0.8, k);
      emit = mix(emit, hue * 0.2, k * 0.6);
    }
    #endif
    #ifdef CUE_ACK
    // The cue's arrival, registered: information, not an act. As 02 holds the
    // cue passing through it (M4L's CUE), the film holds a breath where the
    // cue has reached it: a little denser, an opal's soft colours most at
    // grazing angles, spreading from the side it came on across the sheet,
    // and let go. No change of posture (that is only ever the simulation's:
    // letting go, turning), and nothing warm (that is only matter).
    if (uAck.z > 0.0) {
      vec2 off = vWorld.xz - uAckAt.xz;
      float side = dot(off, uAck.xy) / (length(off) + 0.12);
      float up = clamp((vWorld.y - uAckAt.y) / max(uAckAt.w, 0.05), 0.0, 1.0);
      float across = 0.5 - 0.5 * side + 0.15 * up;
      float reached = 1.0 - smoothstep(uAck.w - 0.12, uAck.w + 0.04, across);
      float band = exp(-pow((across - uAck.w) / 0.16, 2.0));
      float k = uAck.z * presence * (0.55 * reached + 0.45 * band);
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      float ph = fract(0.85 * (1.0 - facing) + 0.6 * across + 0.05 * uTime);
      vec3 op = ph < 0.5 ? mix(uAckOpalA, uAckOpalB, ph * 2.0) : mix(uAckOpalB, uAckOpalC, ph * 2.0 - 1.0);
      vec3 hue = op * (max(lum, 0.3) / max(dot(op, vec3(0.3, 0.5, 0.2)), 1e-3));
      float graze = 0.45 + 0.55 * fres;
      lit = mix(lit, hue, clamp(0.95 * k * graze, 0.0, 0.7));
      alpha += 0.16 * k;
      emit += op * 0.1 * band * uAck.z * graze * presence;
    }
    #endif
    #if defined(SENSE) && !defined(SENSE_SOFT)
    // (E01 part 2) Perception: as a comb jelly's rows, a fine chromatic shimmer in a part of the membrane, the rest
    // its own material (Study 28J's rows and beating, here on a resident's sheet: rows up it, from its foot to its
    // crest, about 7 cm apart). As 28J's, the light is the tissue's own, added rather than blended (so the sheet's
    // transparency does not swallow it), and its colour turns with the angle it is seen at, as an iridescence does;
    // the tissue itself only takes a little of the colour. A release's in its upper body toward the cue, cool
    // (lilac, ice, silver), its beating running up toward the crest and the air; a need's in its lower body toward
    // the one calling, warm (rose, mauve, pearl), running down into its foot. Each spreads with its commitment or
    // readiness, and rises and fades as the simulation's gathering does: never a flash.
    vec3 senseAdd = vec3(0.0);
    if (uSenseR.z + uSenseN.z > 0.002) {
      vec2 off = vWorld.xz - uSenseAt.xz;
      // (How far up the sheet, along it: its upper body stays its upper body as it curls and bows.)
      float up = clamp(vUv.y / max(uSenseAt.w, 0.05), 0.0, 1.0);
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      float farS = smoothstep(4.0, 14.0, length(cameraPosition - vWorld));
      // Rows up the sheet, wavering a little as they go; wider with distance, as 28J's.
      float row = vUv.x / 0.07 + 0.25 * sin(vUv.y * 9.0 + uTime * 0.6) + 0.12 * sin(vUv.y * 21.0 - uTime * 0.9 + vUv.x * 13.0);
      float rd = abs(row - floor(row + 0.5));
      float sN = 0.12 * (1.0 + 1.3 * farS);
      float narrow = exp(-(rd * rd) / (sN * sN)) * (0.12 / sN);
      float sB = 0.32 * (1.0 + 0.6 * farS);
      float broad = exp(-(rd * rd) / (sB * sB));
      float graze = 0.55 + 0.45 * fres;
      float turn = 2.6 * (1.0 - facing);
      if (uSenseR.z > 0.002) {
        float side = dot(off, uSenseR.xy) / (length(off) + 0.12);
        float spread = mix(0.2, 0.48, uSenseR.w);
        float centre = mix(0.74, 0.62, uSenseR.w);
        float reg = (1.0 - smoothstep(0.45 * spread, spread, abs(up - centre))) * smoothstep(-0.25 - 1.2 * uSenseR.w, 0.55 - 0.4 * uSenseR.w, side);
        // (Each row beating in its own time, as a comb jelly's rows do: one wave across the rows read as stripes.)
        float wave = vUv.y * 14.0 - uTime * (2.4 + 1.4 * uSenseF.x) + floor(row + 0.5) * 2.3 + row * 0.4;
        float sw = 0.5 + 0.5 * sin(wave);
        float beat = sw * sw * (3.0 - 2.0 * sw);
        float k = uSenseR.z * reg * presence;
        float ph = 0.5 + 0.5 * sin(wave * 0.5 + row * 1.3 + up * 4.0 + turn);
        // (Mostly ice between lilac and silver: on a pale lavender sheet with white rims, silver alone reads only as
        // brighter.)
        ph = 0.12 + 0.72 * ph;
        vec3 pal = ph < 0.5 ? mix(vec3(0.7, 0.62, 1.0), vec3(0.48, 0.8, 1.0), ph * 2.0) : mix(vec3(0.48, 0.8, 1.0), vec3(0.84, 0.92, 1.0), ph * 2.0 - 1.0);
        senseAdd += pal * (narrow * (0.22 + 0.95 * beat) * 0.9 + broad * (0.1 + 0.16 * farS)) * k * graze;
        lit = mix(lit, pal * max(lum, 0.32), clamp(0.22 * k * broad, 0.0, 0.3));
        alpha += 0.04 * k * broad;
      }
      if (uSenseN.z > 0.002) {
        float side = dot(off, uSenseN.xy) / (length(off) + 0.12);
        float spread = mix(0.17, 0.34, uSenseN.w);
        float centre = mix(0.26, 0.2, uSenseN.w);
        float reg = (1.0 - smoothstep(0.45 * spread, spread, abs(up - centre))) * smoothstep(-0.25 - 1.0 * uSenseN.w, 0.55 - 0.35 * uSenseN.w, side);
        float wave = vUv.y * 14.0 + uTime * (2.0 + 2.2 * uSenseF.y) + floor(row + 0.5) * 2.3 + row * 0.4;
        float sw = 0.5 + 0.5 * sin(wave);
        float beat = sw * sw * (3.0 - 2.0 * sw);
        float k = uSenseN.z * reg * presence;
        float ph = 0.5 + 0.5 * sin(wave * 0.5 + row * 1.3 + up * 4.0 + turn);
        vec3 pal = ph < 0.5 ? mix(vec3(1.0, 0.64, 0.8), vec3(0.84, 0.6, 0.96), ph * 2.0) : mix(vec3(0.84, 0.6, 0.96), vec3(1.0, 0.93, 0.96), ph * 2.0 - 1.0);
        senseAdd += pal * (narrow * (0.22 + 0.95 * beat) * 0.75 + broad * (0.08 + 0.14 * farS)) * k * graze;
        lit = mix(lit, pal * max(lum, 0.32), clamp(0.22 * k * broad, 0.0, 0.3));
        alpha += 0.04 * k * broad;
      }
    }
    #endif
    #ifdef SENSE_SOFT
    // (E01 part 2, refined) Perception as a quality of the membrane itself. Where the simulation has a resident
    // reading a cue, part of its sheet turns faintly pearlescent, its colour shifting with the angle it is seen at, as
    // a comb jelly's does (its optics, not its rows), and is a little fuller there, as tissue that has taken something
    // in. A release's in its upper body toward the cue, cool (lilac, ice, silver); a need's in its lower body toward
    // the one calling, warm (rose, mauve, pearl). No pattern of its own: its edge is uneven and slow, nothing scans or
    // repeats, and the rest of the sheet is its own material. (LifecycleLayer SENSE, its soft sense.)
    vec3 senseAdd = vec3(0.0);
    if (uSenseR.z + uSenseN.z > 0.002) {
      vec2 off = vWorld.xz - uSenseAt.xz;
      // (How far up the sheet, along it: its upper body stays its upper body as it curls and bows.)
      float up = clamp(vUv.y / max(uSenseAt.w, 0.05), 0.0, 1.0);
      float lum = dot(lit + emit, vec3(0.3, 0.5, 0.2));
      // Broad and slow, in the sheet's own metres: an uneven edge, never bars.
      float wob = 0.5 * sin(vUv.x * 5.3 + vUv.y * 3.1 + uTime * 0.09) + 0.35 * sin(vUv.x * -2.9 + vUv.y * 6.7 - uTime * 0.06 + 1.7);
      float graze = 0.3 + 0.7 * fres;
      float turn = 1.0 - facing;
      if (uSenseR.z > 0.002) {
        float side = dot(off, uSenseR.xy) / (length(off) + 0.12);
        float dd = abs(up - 0.68) / mix(0.2, 0.36, uSenseR.w) + 0.3 * wob;
        float reg = (1.0 - smoothstep(0.2, 1.0, dd)) * smoothstep(-0.45, 0.55, side + 0.2 * wob);
        float k = uSenseR.z * reg * presence;
        float ph = clamp(0.5 + 0.42 * sin(2.4 * turn + 2.2 * up + 0.9 * wob + 0.05 * uTime), 0.0, 1.0);
        vec3 pal = ph < 0.5 ? mix(vec3(0.76, 0.67, 1.0), vec3(0.58, 0.84, 1.0), smoothstep(0.0, 0.5, ph)) : mix(vec3(0.58, 0.84, 1.0), vec3(0.9, 0.94, 1.0), smoothstep(0.5, 1.0, ph));
        vec3 hue = pal * (max(lum, 0.32) / max(dot(pal, vec3(0.3, 0.5, 0.2)), 1e-3));
        lit = mix(lit, hue, clamp(0.75 * k * graze, 0.0, 0.7));
        alpha += 0.14 * k * (0.5 + 0.5 * graze);
        // (Its own light a little more coloured than the tissue's tint: a pearl's sheen, not a whitening.)
        senseAdd += mix(vec3(dot(pal, vec3(0.3, 0.5, 0.2))), pal, 1.6) * 0.16 * k * graze;
      }
      if (uSenseN.z > 0.002) {
        float side = dot(off, uSenseN.xy) / (length(off) + 0.12);
        float dd = abs(up - 0.26) / mix(0.19, 0.32, uSenseN.w) + 0.3 * wob;
        float reg = (1.0 - smoothstep(0.2, 1.0, dd)) * smoothstep(-0.45, 0.55, side + 0.2 * wob);
        float k = uSenseN.z * reg * presence;
        float ph = clamp(0.5 + 0.42 * sin(2.4 * turn + 2.2 * up + 0.9 * wob + 0.05 * uTime + 1.1), 0.0, 1.0);
        vec3 pal = ph < 0.5 ? mix(vec3(1.0, 0.7, 0.84), vec3(0.86, 0.68, 0.98), smoothstep(0.0, 0.5, ph)) : mix(vec3(0.86, 0.68, 0.98), vec3(1.0, 0.94, 0.95), smoothstep(0.5, 1.0, ph));
        vec3 hue = pal * (max(lum, 0.32) / max(dot(pal, vec3(0.3, 0.5, 0.2)), 1e-3));
        lit = mix(lit, hue, clamp(0.75 * k * graze, 0.0, 0.7));
        alpha += 0.14 * k * (0.5 + 0.5 * graze);
        // (Its own light a little more coloured than the tissue's tint: a pearl's sheen, not a whitening.)
        senseAdd += mix(vec3(dot(pal, vec3(0.3, 0.5, 0.2))), pal, 1.6) * 0.16 * k * graze;
      }
    }
    #endif
    #if defined(CIRC_BLOOM) && defined(WARM)
    // B02b: the circulation's events as an optical bloom of the membrane's own material (moonstone's light from within,
    // a jellyfish's bell lit from inside: light and translucent tissue, not their forms). Where an exchange happens
    // the sheet grows fuller (light scattered within it, the lavender behind held back so its colour holds) and takes
    // a warm colour in a few soft, uneven layers: amber within, champagne further out, b01i's violet between them,
    // pearl as it settles (uBloom.w); brighter where its layers are and deeper between, at about the sheet's own
    // brightness (a sheet blends its own light over what lies behind: brightening it whitens it). Its layers drift in
    // as it gathers toward the foot to give, out as uptake spreads from there. Waking returns its translucency (the
    // body clearer, its rims holding light) and a pearlescence turning with the angle, up the whole sheet from its
    // foot (uWake), out of a dormancy held a little quieter (uBloomS.w). All within the sheet: no halo, band or spark.
    vec3 bloomAdd = vec3(0.0);
    {
      vec3 lw = vec3(0.3, 0.5, 0.2);
      float graze = 0.35 + 0.65 * fres;
      float turn = 1.0 - facing;
      float wob = 0.5 * sin(vUv.x * 6.1 + vAlong * 4.3 + uTime * 0.11) + 0.35 * sin(vUv.x * -3.7 + vAlong * 7.9 - uTime * 0.08 + 1.3);
      // Waking: below its front the sheet has its light back (an uneven edge, nothing drawn at it).
      float back = uWake.x > 0.002 ? 1.0 - smoothstep(uWake.y - uWake.z, uWake.y, vAlong + 0.3 * uWake.z * wob) : 0.0;
      // Dormant: its own light held lower; returned by its share of recovery, and where waking has reached.
      emit *= 1.0 - 0.38 * uBloomS.w * (1.0 - back);
      // (How much of this point the events hold, for the cap below.)
      float bloomK = 0.0;
      #ifdef BLOOM_FRONT
      // B02c: the exchanges told apart by their movement, in one material. Assimilation diffuses: its richness travels
      // out from where it came in, at an uneven margin, and what it has reached takes it in (the sheet's own pearl, a
      // little fuller, glossier where light grazes it: hydrated, nourished). Giving converges: its richness is drawn
      // in to the foot at a margin moving inward, gathers there, is handed on as the matter leaves, and what is left
      // settles back into the sheet. Its layers move with its margin (out as it diffuses, in as it converges). Two
      // layers at two depths: an outer, finer, warmer one with the margin, an inner, broader, cooler one beneath.
      {
        float L = max(uBloomS.z, 0.2);
        float lobe = L * (0.07 * wob + 0.04 * sin(vUv.x * 9.0 + 1.3 * wob + 0.6));
        float x = max(vAlong + lobe, 0.0);
        float inner = 0.5 + 0.5 * cos(6.2832 * x / (0.24 * L) - 0.05 * uTime + 1.2 * wob);
        float incl = smoothstep(0.5, 0.88, 0.5 + 0.5 * sin(vUv.x * 19.0 - vAlong * 11.0 + 2.0 * sin(vAlong * 3.0 + vUv.x * 6.0) + 0.04 * uTime));
        float patchS = smoothstep(0.5, 0.85, 0.5 + 0.5 * sin(vUv.x * 5.3 + vAlong * 6.1 + 1.7 * wob));
        float warmK = 0.0;
        float layer = 0.5;
        float pearlK = 0.0;
        if (uDiff.x > 0.002) {
          float R = uDiff.y;
          float w = max(uDiff.z, 0.02);
          float margin = exp(-pow((x - R) / w, 2.0));
          float reached = 1.0 - smoothstep(R - 0.7 * w, R + 0.15 * w, x);
          float lay = 0.5 + 0.5 * cos(6.2832 * (x - R) / (0.62 * w) + 1.4 * wob);
          float kw = uDiff.x * margin * (1.0 - 0.45 * uDiff.w);
          if (kw > warmK) {
            warmK = kw;
            layer = lay;
          }
          pearlK = max(pearlK, uDiff.x * reached * (1.0 - margin) * (1.0 - 0.75 * uDiff.w));
        }
        if (uConv.x > 0.002) {
          float R = uConv.y;
          float w = 0.12 * L;
          float margin = exp(-pow((x - R) / w, 2.0));
          float conc = uConv.z * exp(-pow(x / (0.13 * L), 2.0));
          float lay = 0.5 + 0.5 * cos(6.2832 * (x - R) / (0.62 * w) + 1.4 * wob);
          float kw = uConv.x * max(margin * (1.0 - 0.6 * uConv.z), conc) * (1.0 - 0.7 * uConv.w);
          if (kw > warmK) {
            warmK = kw;
            layer = mix(lay, 0.8, 0.5 * conc / max(uConv.z, 1e-3));
          }
          pearlK = max(pearlK, uConv.x * uConv.w * exp(-pow(x / (0.32 * L), 2.0)) * 0.7);
        }
        warmK = clamp(warmK * presence, 0.0, 1.0);
        pearlK = clamp(pearlK * presence, 0.0, 1.0);
        if (warmK > 0.002) {
          vec3 col = bloomColour(layer, inner, incl);
          float cl = max(dot(col, lw), 1e-3);
          float tl = dot(lit, lw) * mix(0.66, 1.12, layer) * mix(0.94, 1.04, inner) + 0.09 * warmK * (0.5 + 0.5 * layer);
          lit = mix(lit, col * (tl / cl), clamp(1.1 * warmK, 0.0, 0.92));
          emit = mix(emit, col * (dot(emit, lw) / cl) * mix(0.75, 1.1, layer), clamp(warmK, 0.0, 0.9));
          alpha += 0.5 * warmK * (0.7 + 0.3 * layer);
          bloomK = max(bloomK, warmK);
        }
        if (pearlK > 0.002) {
          // Taken in: its own pearl, a little fuller, glossier where the light grazes it (hydrated).
          float pl = max(dot(uCircC, lw), 1e-3);
          lit = mix(lit, uCircC * (dot(lit, lw) * 1.04 / pl), clamp(0.55 * pearlK, 0.0, 0.6));
          emit += uCircC * pearlK * 0.06 * fres;
          alpha += 0.14 * pearlK;
          bloomK = max(bloomK, 0.6 * pearlK);
        }
        // Moonstone in places, turning with the angle.
        float sk = max(warmK, pearlK) * patchS;
        float sph = clamp(0.5 + 0.45 * sin(2.7 * turn + 3.0 * x / L - 0.07 * uTime + 0.8 * wob), 0.0, 1.0);
        vec3 sheenF = sph < 0.5 ? mix(uCircC, uBloomLilac, sph * 2.0) : mix(uBloomLilac, uBloomSheen, sph * 2.0 - 1.0);
        bloomAdd += sheenF * sk * 0.1 * graze;
      }
      #elif defined(BLOOM_SOFT)
      // B02d: the exchanges as a change in the membrane's own optics, with no pattern of its own: B02b's material (its
      // warmth at the sheet's own brightness, its fullness, its pearl), its depth the sheet's own: warmer and fuller
      // where the sheet is seen through its thickness, pearl toward its rims, deeper where it folds. Assimilation
      // permeates: from where it takes the matter up, the change spreads through the sheet; what it has reached keeps
      // some fullness while its warmth passes into the sheet's own pearl and settles. Giving gathers: its warmth draws
      // in to the foot and passes into the departing matter, and what is left settles back.
      {
        float L = max(uBloomS.z, 0.2);
        float x = max(vAlong + L * 0.05 * wob, 0.0);
        float warmK = 0.0;
        float fullK = 0.0;
        float near = 0.0;
        if (uDiff.x + uDiff.w > 0.002) {
          float reach = 1.0 - smoothstep(uDiff.y - uDiff.z, uDiff.y + 0.25 * uDiff.z, x);
          float toward = 1.0 - smoothstep(0.0, max(uDiff.y + 0.5 * uDiff.z, 0.05), x);
          warmK = max(warmK, uDiff.x * reach * (0.4 + 0.6 * toward));
          fullK = max(fullK, uDiff.w * reach);
          near = max(near, toward * reach);
        }
        if (uConv.x + uConv.w > 0.002) {
          float soft = 0.3 * L;
          float reach = 1.0 - smoothstep(uConv.y - soft, uConv.y + 0.25 * soft, x);
          float toward = 1.0 - smoothstep(0.0, max(uConv.y + 0.5 * soft, 0.05), x);
          float conc = uConv.z * exp(-pow(x / (0.15 * L), 2.0));
          warmK = max(warmK, uConv.x * max(reach * (0.3 + 0.7 * toward), conc));
          fullK = max(fullK, uConv.w * exp(-pow(x / (0.4 * L), 2.0)));
          near = max(near, max(toward * reach, conc));
        }
        warmK = clamp(warmK * presence, 0.0, 1.0);
        fullK = clamp(fullK * presence, 0.0, 1.0);
        if (warmK > 0.002) {
          // B02b's warm colour: amber nearer its source, champagne further, pearl toward the rims.
          vec3 col = mix(uCircA, uBloomCore, near);
          col = mix(col, uCircC, 0.35 * fres);
          float cl = max(dot(col, lw), 1e-3);
          float tl = dot(lit, lw) * mix(0.9, 1.06, 1.0 - fres) * (1.0 - 0.12 * fold) + 0.09 * warmK;
          lit = mix(lit, col * (tl / cl), clamp(1.05 * warmK, 0.0, 0.9));
          emit = mix(emit, col * (dot(emit, lw) / cl), clamp(warmK, 0.0, 0.88));
          alpha += 0.45 * warmK * (0.75 + 0.25 * (1.0 - fres)) + 0.12 * warmK * fold;
          bloomK = max(bloomK, warmK);
        }
        if (fullK > 0.002) {
          // What it has reached keeps a fuller pearl, glossier where the light grazes it (hydrated).
          float pl = max(dot(uCircC, lw), 1e-3);
          lit = mix(lit, uCircC * (dot(lit, lw) * 1.03 / pl), clamp(0.45 * fullK, 0.0, 0.5));
          emit += uCircC * fullK * 0.05 * fres;
          alpha += 0.12 * fullK;
          bloomK = max(bloomK, 0.5 * fullK);
        }
        // Moonstone's sheen, restrained, turning only with the sheet's own angle.
        float sph = clamp(0.5 + 0.45 * sin(2.7 * turn + 0.6), 0.0, 1.0);
        vec3 sheenS = sph < 0.5 ? mix(uCircC, uBloomLilac, sph * 2.0) : mix(uBloomLilac, uBloomSheen, sph * 2.0 - 1.0);
        bloomAdd += sheenS * max(warmK, 0.6 * fullK) * 0.06 * graze;
      }
      #else
      if (uBloom.x > 0.002) {
        float d = abs(vAlong - uBloom.y) / max(uBloom.z, 0.02) + 0.2 * wob;
        float core = exp(-d * d * 1.7);
        // A few nested layers, drifting (in as it gathers, out as it spreads), uneven: never rings drawn on it.
        float shell = 0.5 + 0.5 * cos(6.2832 * (d * 1.7 - uBloomS.x) + 1.6 * wob + 2.0 * sin(vUv.x * 4.0 + uBloomS.x));
        float k = clamp(uBloom.x * core * presence, 0.0, 1.0);
        float incl = smoothstep(0.5, 0.88, 0.5 + 0.5 * sin(vUv.x * 19.0 - vAlong * 11.0 + 2.0 * sin(vAlong * 3.0 + vUv.x * 6.0 + uBloomS.x)));
        vec3 col = mix(uBloomCore, uCircA, clamp(0.55 * d, 0.0, 1.0));
        col = mix(col, uCircB, 0.95 * incl * uBloom.w * (1.0 - shell));
        col = mix(col, uCircC, (1.0 - uBloom.w) * clamp(0.45 + 0.55 * d, 0.0, 1.0));
        float cl = max(dot(col, lw), 1e-3);
        // At the sheet's own brightness, its layers brighter and deeper; what the fuller sheet hides behind it given back.
        // (Gathered tight, at the foot as it gives, its core a little brighter still: a point of it, warm, not white.)
        float tight = 1.0 - smoothstep(0.1, 0.3, uBloom.z);
        float tl = dot(lit, lw) * mix(0.62, 1.12, shell) + 0.09 * k * (0.5 + 0.5 * shell) + 0.07 * k * core * tight;
        lit = mix(lit, col * (tl / cl), clamp(1.1 * k, 0.0, 0.92));
        emit = mix(emit, col * (dot(emit, lw) / cl) * mix(0.75, 1.1, shell), clamp(k, 0.0, 0.9));
        bloomK = max(bloomK, k);
        alpha += 0.5 * k * (0.7 + 0.3 * shell);
        // Moonstone's floating sheen, turning with the angle, passing through stacked films.
        float ph = clamp(0.5 + 0.45 * sin(2.7 * turn + 2.2 * d - 0.07 * uTime + 0.8 * wob), 0.0, 1.0);
        vec3 sheen = ph < 0.5 ? mix(uCircC, uBloomLilac, ph * 2.0) : mix(uBloomLilac, uBloomSheen, ph * 2.0 - 1.0);
        bloomAdd += sheen * k * 0.07 * graze;
      }
      #endif
      if (uWake.x > 0.002) {
        // Translucency returned: its body clearer face-on, its rims holding light; a pearlescence turning with the
        // angle across the sheet (warm pearl, lilac, moonstone), at its own brightness: colour, not white.
        float kw = uWake.x * back * presence;
        float rimW = smoothstep(0.1, 0.8, fres);
        float ph = fract(0.55 * turn + 0.45 * vAlong + 0.15 * wob + 0.02 * uTime);
        vec3 c0 = vec3(1.0, 0.68, 0.72);
        vec3 c1 = vec3(0.7, 0.55, 1.0);
        vec3 c2 = vec3(0.5, 0.7, 1.0);
        vec3 sheen = ph < 0.33 ? mix(c0, c1, ph / 0.33) : ph < 0.66 ? mix(c1, c2, (ph - 0.33) / 0.33) : mix(c2, c0, (ph - 0.66) / 0.34);
        float sl = max(dot(sheen, lw), 1e-3);
        // (A sheet's light is added over what lies behind it: clearer means less of its own light as well as less
        // cover, so its body clears as a bell's does while its rims hold the light and the colour.)
        float clearK = kw * (1.0 - rimW);
        float rimK = kw * rimW;
        lit = mix(lit, sheen * (dot(lit, lw) / sl), clamp(0.65 * kw + 0.3 * rimK, 0.0, 0.88));
        emit = mix(emit, sheen * (dot(emit, lw) / sl), clamp(0.8 * kw, 0.0, 0.85)) + sheen * rimK * 0.08;
        lit *= 1.0 - 0.5 * clearK;
        emit *= 1.0 - 0.35 * clearK;
        alpha = alpha * (1.0 - 0.5 * clearK) + 0.08 * rimK;
        bloomAdd += sheen * kw * 0.04 * graze;
        bloomK = max(bloomK, kw);
      }
      // Held below white where the events are (a pale sheet brightened only whitens): its hue kept, its light
      // drawn in softly above a knee.
      if (bloomK > 0.0) {
        float sum = dot(lit + 0.8 * emit, lw);
        float capped = sum < 0.55 ? sum : 0.55 + (sum - 0.55) / (1.0 + (sum - 0.55) * 8.0);
        float f = mix(1.0, capped / max(sum, 1e-4), clamp(1.5 * bloomK, 0.0, 1.0));
        lit *= f;
        emit *= f;
      }
    }
    #endif
    #ifdef NOTICE
    // Frost: the film clouds to a milky pearl, from the side the visitor is
    // on across the sheet, as far as uNotice.w has spread (its front broken
    // unevenly, lower down first); in fine flecks that thicken and close up
    // as it deepens, so the sheet's glass turns to hoarfrost.
    if (uNotice.z > 0.0) {
      vec2 off = vWorld.xz - uNoticeAt.xz;
      float facing = dot(off, uNotice.xy) / (length(off) + 0.12);
      float up = clamp((vWorld.y - uNoticeAt.y) / max(uNoticeAt.w, 0.05), 0.0, 1.0);
      vec2 fg = worley(vec2(vUv.x, vUv.y * 0.62) * 11.0);
      float across = 0.5 - 0.5 * facing + 0.25 * up + 0.22 * (fg.x - 0.35);
      float cover = 1.0 - smoothstep(uNotice.w - 0.18, uNotice.w + 0.06, across);
      float wf = uNotice.z * cover * presence;
      // The grain at two scales, so it never reads as a pattern of dots;
      // evened out where it would be finer than a pixel (it would shimmer).
      vec2 sc = vec2(vUv.x, vUv.y * 0.62) * 80.0;
      float d = min(worley(sc).x, 1.2 * worley(sc * 0.62 + 7.1).x);
      float fleck = 1.0 - smoothstep(0.12 + 0.2 * wf, 0.34 + 0.2 * wf, d);
      fleck = mix(0.5, fleck, 1.0 - smoothstep(0.3, 0.8, length(fwidth(sc))));
      float milk = wf * (0.75 + 0.25 * fleck);
      lit = mix(lit, uNoticeTint, milk * 0.6);
      emit += uNoticeTint * 0.05 * fleck * wf;
      alpha = mix(alpha, 0.8, milk * 0.7);
    }
    #endif

    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - under * 0.45;
    emit *= 1.0 - under * 0.6;

    // Part of the sheet's light passes through stacked films instead of
    // being blended over what lies behind, so where membranes overlap the
    // light in them builds up, as in layered tissue. (Premultiplied: the
    // material blends ONE, ONE_MINUS_SRC_ALPHA.)
    vec3 layered = (emit * 0.2 + held) * (1.0 - 0.5 * qk);
    #ifdef TRANSMIT
    layered += txAdd;
    #endif
    #ifdef CUE
    layered += cueAdd;
    #endif
    #ifdef SENSE
    layered += senseAdd;
    #endif
    #if defined(CIRC_BLOOM) && defined(WARM)
    layered += bloomAdd;
    #endif
    float nearA = 1.0;
    #ifdef NEAR_ALPHA
    nearA = mix(uNearAlpha.z, 1.0, smoothstep(uNearAlpha.x, uNearAlpha.y, length(cameraPosition - vWorld)));
    #endif
    #ifdef CLEARANCE
    nearA *= smoothstep(uClear.x, uClear.y, vClear);
    #endif
    // (docs/84 may let a dying membrane's body be denser than a living one's cap.)
    float alphaCap = 0.92;
    #ifdef WEATHERING
    // A contour weathering: consolidated (milky, denser), then frosted (its held light and rim dulled), its edges
    // softening toward the sheet's border, and its colour toward the ground's. No new shape: the same sheet, recessed
    // along its own growth (uGrowth) as its remnant goes.
    lit = mix(lit, uWeatherTint * (0.82 + 0.18 * wrap), 0.55 * uWeather.x);
    emit *= 1.0 - 0.7 * uWeather.y;
    alpha *= mix(1.0, smoothstep(0.0, 0.18 + 0.6 * uWeather.z, vEdge), uWeather.z);
    lit = mix(lit, uGroundTint * (0.85 + 0.15 * wrap), uWeather.w);
    {
      // C04 (docs/80). Nacre: its held light turned to a pearly sheen in soft growth bands along its own length (its
      // arc length, broken by its cells), by angle between lilac, a pale pink and a pale champagne; fuller toward
      // grazing, where its folds turn.
      // (Its lines fine and wavering, warped by its cells, and only in places: a shell's growth, not stripes.)
      float nb = smoothstep(0.3, 0.95, 0.5 + 0.5 * sin(vUv.y * 52.0 + 2.4 * w.x + 1.1 * sin(vUv.x * 11.0 + vUv.y * 5.0)));
      nb *= smoothstep(0.15, 0.75, 0.5 + 0.5 * sin(vUv.x * 4.3 - vUv.y * 6.1 + 1.0));
      vec3 pearlC = mix(vec3(0.88, 0.87, 0.98), mix(vec3(0.98, 0.88, 0.92), vec3(0.98, 0.93, 0.86), smoothstep(0.4, 0.9, facing)), nb);
      float sh = uWf.x * (0.3 + 0.7 * nb) * (0.55 + 0.45 * fres);
      lit = mix(lit, pearlC * uWeatherTint * (0.85 + 0.25 * wrap), 0.85 * sh);
      emit = mix(emit, emit * 0.6, uWf.x) + pearlC * 0.12 * sh;
      alpha += 0.18 * sh;
      // Ice: clearer face-on, the grazing turns of its folds holding; a sharper glint.
      float glint = pow(max(dot(n, normalize(uLightDir + v)), 0.0), 24.0);
      lit = mix(lit, vec3(0.80, 0.84, 0.95) * (0.75 + 0.25 * wrap), 0.55 * fres * uWg.y);
      emit += uBright * (0.6 * glint + 0.3 * fres) * uWg.y;
      alpha = mix(alpha, alpha * 0.7 + 0.45 * fres, 0.7 * uWg.y);
      // Lace: openings where a slow cellular field over its own surface (two scales, stretched along its growth) is
      // lowest, from its edge inward, growing and joining as it weathers; their lips thick and glassy, as ice's are.
      if (uWf.y > 0.0) {
        vec2 lu = vec2(vUv.x, vUv.y * 0.62);
        float q = 0.62 * worley(lu * 8.0 + 1.3).x + 0.38 * worley(lu * 19.0 + 4.1).x;
        float thr = uWf.y * (0.62 - 0.32 * smoothstep(0.0, 0.9, vEdge));
        if (q < thr) discard;
        float lipL = 1.0 - smoothstep(thr, thr + 0.07, q);
        emit += uBright * lipL * 0.35 * uWg.z;
        alpha += 0.3 * lipL * uWg.z;
      }
      // Matte: its held light dulled.
      emit *= 1.0 - 0.65 * uWg.x;
      // Its free edge dissolving inward, unevenly (a slow cellular field over its own surface), softly.
      if (uWf.z > 0.0) {
        float we = worley(vec2(vUv.x, vUv.y * 0.62) * 2.4 + 3.7).x;
        float front = uWf.z * 1.15 - 0.06;
        alpha *= smoothstep(front - uWg.w, front + uWg.w, vEdge + 0.35 * (we - 0.4));
      }
      // (docs/81) The farewell's colours, flowing through the material rather than laid on it: its light (lit, held,
      // emitted) turned toward each stage's hue at its own brightness, so the change is in its colour, not in a coat.
      if (uWc.x + uWc.y + uWc.z + uWc.w + uWd.x + uWd.w > 0.0) {
        vec3 rose = vec3(1.0, 0.64, 0.80);
        vec3 champ = vec3(1.0, 0.86, 0.72);
        vec3 frostC = vec3(0.82, 0.88, 1.0);
        vec3 lilacD = vec3(0.70, 0.60, 0.88);
        vec3 nacreM = vec3(0.94, 0.86, 0.95);
        vec3 warmP = vec3(1.0, 0.82, 0.78);
        // The flush that travels with the last breath, along its folds, fuller at their turns; champagne face-on.
        float fw = (vSN - uWb.x) / 0.32;
        float flowK = clamp(exp(-fw * fw) * uWc.x * (0.75 + 0.25 * vRidge), 0.0, 1.0);
        vec3 farewell = mix(rose, champ, smoothstep(0.75, 1.0, facing) * vRidge * 0.6);
        // Consolidated: rose pearl settled into it, marbled softly (slow warped swirls, as in frosted glass).
        float sw = 0.5 + 0.5 * sin(vUv.x * 9.0 + 2.2 * sin(vUv.y * 6.0 + vUv.x * 3.0) + vUv.y * 4.0);
        vec3 mineral = mix(nacreM, rose, 0.25 + 0.5 * sw * (0.4 + 0.6 * vRidge));
        // Weathering: dusty lilac, frost at its turns. At rest: pearl warmth, low in the ground.
        vec3 weath = mix(lilacD, frostC, 0.25 + 0.45 * fres);
        float lowG = 1.0 - smoothstep(0.0, 0.06, vGroundH);
        // The stage's hue and how far it holds (the stages overlap as they pass one into another).
        vec3 hue = farewell;
        float hk = 0.85 * flowK;
        hue = mix(hue, mineral, uWc.y / max(hk + uWc.y, 1e-3)); hk = max(hk, 0.7 * uWc.y);
        hue = mix(hue, weath, uWc.z / max(hk + uWc.z, 1e-3)); hk = max(hk, 0.7 * uWc.z);
        hue = mix(hue, warmP, uWc.w * (0.5 + 0.5 * lowG) / max(hk + uWc.w, 1e-3)); hk = max(hk, 0.75 * uWc.w);
        float lum = 1.0 / dot(hue, vec3(0.299, 0.587, 0.114));
        // (Its light is mostly what it holds and passes on, laid over what is behind it (layered). That light turns
        // too, and the flush and its consolidated folds glow in it, as the membrane's own light does.)
        lit = mix(lit, hue * dot(lit, vec3(0.299, 0.587, 0.114)) * lum, hk);
        emit = mix(emit, hue * dot(emit, vec3(0.299, 0.587, 0.114)) * lum, hk);
        layered = mix(layered, hue * dot(layered, vec3(0.299, 0.587, 0.114)) * lum, hk);
        layered += hue * (uWb.z * flowK + 0.4 * uWb.z * uWc.y) * (0.4 + 0.6 * fres);
        alpha += 0.12 * uWc.y * (0.5 + 0.5 * sw) + 0.08 * flowK;
        // Dissolving from its thin edges and flat parts inward; its folds hold longest; a glassy frost on the
        // receding edge.
        if (uWd.x > 0.0) {
          float hold = (0.92 - uWb.w) * smoothstep(0.0, 0.8, vEdge) + uWb.w * vRidge + 0.12 * (0.5 + 0.5 * sin(vUv.x * 5.0 - vUv.y * 7.0));
          float fr = uWd.x * 1.05;
          float keep = smoothstep(fr - uWd.y, fr + uWd.y, hold);
          if (keep < 0.02) discard;
          float rimF = (1.0 - smoothstep(fr, fr + 0.09, hold)) * keep;
          alpha = alpha * keep + 0.3 * rimF * uWd.z;
          layered = layered * keep + frostC * rimF * 0.16 * uWd.z;
          lit = mix(lit, frostC * 0.9, 0.5 * rimF * uWd.z);
        }
        // At rest: one slow pulse of its pearl warmth, low in the ground, then quiet.
        layered += warmP * 0.22 * uWd.w * (0.3 + 0.7 * lowG);
      }
      // (docs/82) The quiet farewell: its light withdrawing, from its crest down, as it loses tension; its tone going
      // to smoky lavender, grey rose and dusty mauve, then muted violet and a translucent mineral, following its turns;
      // its held light and sheen dimming (it keeps its depth: its own colour dims less than its light). Then it thins
      // and recedes, softly and unevenly, from its thin edges and one side first, its folds a little longer, as part
      // of the same material. At the very end one small slow pulse in what remains, low in the ground.
      if (uWq.x + abs(uWq.y) + uWq.z + uWq.w > 0.0) {
        vec3 W3 = vec3(0.299, 0.587, 0.114);
        vec3 smoky = vec3(0.60, 0.56, 0.76);
        vec3 greyRose = vec3(0.70, 0.56, 0.64);
        vec3 mauve = vec3(0.64, 0.54, 0.70);
        vec3 mutedV = vec3(0.50, 0.45, 0.70);
        vec3 mineralT = vec3(0.62, 0.62, 0.74);
        float drain = smoothstep(uWq.y - 0.35, uWq.y + 0.35, vSN);
        float dq = clamp(uWq.x * (0.55 + 0.45 * drain), 0.0, 1.0);
        vec3 hueQ = mix(smoky, mix(greyRose, mauve, 0.5 + 0.5 * vRidge), smoothstep(0.2, 0.6, dq));
        hueQ = mix(hueQ, mix(mutedV, mineralT, 0.3 + 0.4 * fres), smoothstep(0.55, 0.95, dq));
        if (uWm.x < 0.5) {
          float hq = 0.75 * smoothstep(0.0, 0.35, dq);
          float lq = 1.0 / dot(hueQ, W3);
          emit = mix(emit, hueQ * dot(emit, W3) * lq, hq);
          layered = mix(layered, hueQ * dot(layered, W3) * lq, hq);
          // Its own light withdrawing; it reads by its body instead: a smoky, muted translucency, a little denser and
          // darker than the lavender around it (subdued, never brighter than it was), fuller at its turns (its depth).
          emit *= 1.0 - 0.6 * dq;
          layered *= 1.0 - 0.55 * dq;
          lit = mix(lit, hueQ * (0.5 + 0.28 * wrap), 0.72 * smoothstep(0.0, 0.4, dq));
          alpha += 0.22 * dq * (0.6 + 0.4 * fres);
        } else if (uWm.x > 3.5) {
          // (docs/84) The approved world's own optics on a dying membrane (accretedMaterialV8's language): clear where
          // thin and face-on, denser where its path through it is long (its folds, its turns); its colour continuous
          // along one ramp, moving deeper as it weakens; facing cool and clear, turned away its deeper colour; light
          // through it coloured by its depth; a broad, low nacre luster; a pale soft sky in its curves; a clear,
          // delicate edge. Its own light (held, emitted) diminishing. No browns, no greys, no champagne.
          vec3 LUMq = vec3(0.3, 0.59, 0.11);
          float ndv = clamp(facing, 0.0, 1.0);
          float fA = 0.5 + 0.5 * sin(vUv.x * 4.1 + 1.3 * sin(vUv.y * 3.3) + 0.4);
          float fB = 0.5 + 0.5 * sin(vUv.y * 5.7 - 1.1 * sin(vUv.x * 4.6) + 1.9);
          float pathQ = (0.007 + 0.022 * vRidge + 0.008 * fA) / max(0.18, ndv);
          float thickQ = smoothstep(0.006, 0.04, pathQ);
          float Aq = clamp(1.0 - exp(-pathQ * 40.0), 0.12, 0.78);
          vec3 r0; vec3 r1; vec3 r2; vec3 r3; vec3 edgeC;
          if (uWm.x < 4.5) {
            // A, glacial violet: ice blue, periwinkle, a richer violet, a deep violet; a pale ice-lilac edge.
            r0 = vec3(0.397, 0.597, 0.791); r1 = vec3(0.342, 0.392, 0.687); r2 = vec3(0.275, 0.202, 0.644); r3 = vec3(0.175, 0.127, 0.515); edgeC = vec3(0.672, 0.723, 0.905);
          } else if (uWm.x < 5.5) {
            // B, rose opal: lavender, a dusty orchid, a translucent rose-purple, deeper; a pale lilac edge.
            r0 = vec3(0.456, 0.423, 0.745); r1 = vec3(0.546, 0.332, 0.597); r2 = vec3(0.474, 0.238, 0.539); r3 = vec3(0.332, 0.188, 0.503); edgeC = vec3(0.761, 0.672, 0.888);
          } else {
            // C, deep chromatic tissue: a periwinkle-blue, a richer violet-blue body, mauve in places, deep; a clear edge.
            r0 = vec3(0.262, 0.287, 0.687); r1 = vec3(0.156, 0.144, 0.565); r2 = vec3(0.371, 0.238, 0.552); r3 = vec3(0.102, 0.089, 0.423); edgeC = vec3(0.604, 0.644, 0.922);
          }
          // (Its colour graded through it: deeper toward its foot and turns, lighter toward its crest and face-on.)
          float tq = 0.02 + 0.38 * dq + 0.28 * thickQ + 0.2 * (0.5 - clamp(vSN, 0.0, 1.0)) + 0.1 * (fA - 0.5) + 0.08 * (fB - 0.5);
          vec3 tintQ = mix(r0, r1, smoothstep(0.0, 0.35, tq));
          tintQ = mix(tintQ, r2, smoothstep(0.3, 0.65, tq));
          tintQ = mix(tintQ, r3, smoothstep(0.62, 1.0, tq));
          float vdq = smoothstep(0.12, 0.92, ndv);
          tintQ = mix(tintQ, mix(mix(r2, r3, 0.4), mix(r0, edgeC, 0.35), vdq), 0.4);
          vec3 deepQ = mix(r3, r2, 0.3);
          vec3 ambQ = mix(vec3(dot(ambient, LUMq)), ambient, 0.45);
          vec3 lightQ = mix(vec3(dot(uLightColor, LUMq)), uLightColor, 0.6);
          // (Lit as the approved glass is, a little fuller: the dying body keeps its optical beauty; its own light goes.)
          vec3 bodyQ = tintQ * (0.22 + ambQ * 0.75 + lightQ * wrap * 0.3);
          float backQ = pow(max(dot(-v, uLightDir), 0.0), 2.0);
          bodyQ += mix(tintQ, deepQ, 0.6 * thickQ) * lightQ * backQ * 0.42;
          float lustQ = pow(clamp(dot(n, normalize(uLightDir + v)), 0.0, 1.0), 6.0) * (0.55 + 0.45 * fB);
          vec3 nacreQ = mix(edgeC, mix(r2, r0, 0.5 + 0.5 * sin(6.2832 * (ndv * 0.8 + 0.3))), 0.4);
          float Fq = 0.03 + 0.32 * pow(1.0 - ndv, 4.0);
          vec3 envQ = mix(edgeC, uSkyAmbient, 0.4);
          float edgeQ = (1.0 - smoothstep(0.0, 0.1, vEdge)) * (0.6 + 0.4 * fA);
          float aQ = clamp(Aq * (1.0 - Fq) + Fq * 0.4 + 0.08 * edgeQ, 0.0, 1.0);
          vec3 colQ = bodyQ * Aq * (1.0 - Fq) + envQ * Fq * 0.5 + nacreQ * lustQ * 0.3 * (1.0 - 0.4 * dq) + tintQ * 0.08 * (1.0 - Aq) * (1.0 - Fq) + edgeC * 0.06 * edgeQ;
          float k84 = smoothstep(0.0, 0.4, dq);
          lit = mix(lit, colQ / max(aQ, 0.05), k84);
          alpha = mix(alpha, aQ * uWm.y, k84);
          alphaCap = mix(0.92, 0.92 * uWm.y, k84);
          emit *= 1.0 - 0.8 * k84;
          layered = mix(layered, tintQ * dot(layered, W3) / max(dot(tintQ, W3), 1e-3), 0.7 * k84) * (1.0 - 0.5 * dq);
        } else {
          // (docs/83) Its colour carried by its body, not its light: a darker, absorbing, chromatic material whose
          // optical density varies over its surface (denser in its folds, its clouding and toward its foot; thin at its
          // free edges), so the dimming of its light no longer takes its colour with it. Fields over its own surface,
          // slow and warped: clouding, not noise.
          vec2 qv = vec2(vUv.x, vUv.y * 0.8);
          float cloud = 0.6 * (0.5 + 0.5 * sin(qv.x * 5.3 + 1.7 * sin(qv.y * 4.1 + qv.x * 2.3) + 0.6)) + 0.4 * (0.5 + 0.5 * sin(qv.y * 7.7 - 1.3 * sin(qv.x * 6.1) + 2.1));
          float thick = clamp(0.35 * vRidge + 0.4 * cloud + 0.25 * smoothstep(0.0, 0.6, vEdge), 0.0, 1.0);
          vec3 smokyL = vec3(0.36, 0.32, 0.52);
          vec3 mutedV = vec3(0.28, 0.22, 0.48);
          vec3 dustyRose = vec3(0.52, 0.32, 0.40);
          vec3 mauve = vec3(0.44, 0.30, 0.48);
          vec3 greyGreen = vec3(0.30, 0.40, 0.38);
          vec3 blueGreen = vec3(0.26, 0.38, 0.44);
          vec3 champ = vec3(0.62, 0.50, 0.36);
          vec3 mineralW = vec3(0.50, 0.40, 0.32);
          vec3 pearlN = vec3(0.66, 0.62, 0.72);
          vec3 albedo;
          float dens;
          if (uWm.x < 1.5) {
            // Dark nacre: smoky lavender into dusty rose where it is thicker; its turns cooling toward a grey-green and
            // blue-green undertone; a restrained champagne in its folds face-on; a nacre's soft clouding.
            albedo = mix(smokyL, mix(mauve, dustyRose, 0.5 + 0.5 * cloud), smoothstep(0.3, 0.9, thick));
            albedo = mix(albedo, mix(greyGreen, blueGreen, 0.5 + 0.5 * vRidge), 0.45 * fres);
            albedo = mix(albedo, champ, 0.15 * vRidge * smoothstep(0.5, 0.9, facing) * (1.0 - 0.5 * dq));
            albedo = mix(albedo, pearlN, 0.35 * smoothstep(0.55, 0.9, cloud));
            dens = 0.35 + 0.55 * thick;
          } else if (uWm.x < 2.5) {
            // Smoky opal: a deep smoky violet body holding soft pockets of colour within (dusty rose, a blue-green, a
            // little champagne face-on), turning with the view; grey-green at its turns.
            float pocket = smoothstep(0.55, 0.85, cloud) * (0.5 + 0.5 * vRidge);
            vec3 fire = mix(mix(dustyRose, blueGreen, smoothstep(0.3, 0.8, facing)), champ, smoothstep(0.75, 1.0, facing) * 0.6);
            albedo = mix(mix(mutedV, smokyL, 0.3 * cloud), fire, 0.75 * pocket);
            albedo = mix(albedo, greyGreen, 0.3 * fres);
            dens = 0.3 + 0.35 * cloud + 0.3 * vRidge;
          } else {
            // Weathered tissue: mauve into dusty rose, its thin places withering toward grey-green, its edges drying to
            // a mineral warmth; matte, its density uneven.
            albedo = mix(mauve, dustyRose, smoothstep(0.35, 0.8, cloud));
            albedo = mix(albedo, greyGreen, 0.5 * (1.0 - smoothstep(0.1, 0.6, thick)));
            albedo = mix(albedo, mineralW, 0.55 * (1.0 - smoothstep(0.0, 0.3, vEdge)));
            dens = 0.3 + 0.5 * thick + 0.15 * cloud;
          }
          float k83 = smoothstep(0.0, 0.5, dq);
          lit = mix(lit, albedo * (0.5 + 0.35 * wrap) * (1.0 - 0.25 * dq), k83);
          alpha = mix(alpha, dens * uWm.y, k83);
          emit *= 1.0 - 0.75 * dq;
          layered = mix(layered, albedo * dot(layered, W3) / max(dot(albedo, W3), 1e-3), 0.6 * k83) * (1.0 - 0.6 * dq);
          // Its edge delicate and uneven, in its own colour (not an even pale line).
          float rimIrr = 0.45 + 0.55 * smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(vUv.x * 13.0 + 2.0 * sin(vUv.y * 9.0) + 1.1));
          float edgeBand = (1.0 - smoothstep(0.0, 0.25, vEdge)) * uWm.w * k83;
          alpha *= mix(1.0, rimIrr, edgeBand);
          layered *= mix(1.0, rimIrr, edgeBand);
          lit = mix(lit, mix(champ, pearlN, rimIrr) * (0.55 + 0.3 * wrap), 0.25 * edgeBand * rimIrr);
        }
        if (uWq.z > 0.0) {
          float side = 0.5 + 0.5 * sin(vUv.x * 2.2 + 0.6);
          float rw = uWm.x < 0.5 ? 0.12 : 0.2;
          float holdQ = (0.67 - rw) * smoothstep(0.0, 0.9, vEdge) + 0.25 * side + rw * vRidge + 0.08 * (1.0 - clamp(vSN, 0.0, 1.0));
          float keepQ = smoothstep(uWq.z - 0.22, uWq.z + 0.22, holdQ);
          // (docs/83) As it goes, the colour left in it (longest along its folds) becomes the ground's residue's own.
          lit = mix(lit, vec3(0.40, 0.36, 0.60) * (0.55 + 0.3 * wrap), uWm.z * smoothstep(0.35, 0.9, uWq.z) * (1.0 - 0.5 * vRidge));
          alpha *= keepQ;
          layered *= keepQ;
          if (alpha < 0.004) discard;
        }
        float lowQ = 1.0 - smoothstep(0.0, 0.08, vGroundH);
        layered += vec3(0.92, 0.88, 0.96) * 0.16 * uWq.w * (0.3 + 0.7 * lowQ);
      }
      // Thinning in places as it passes into the ground (a slow field over its own surface), not evenly.
      if (uWx.w > 0.0) {
        float pt = 0.5 + 0.5 * sin(vUv.x * 5.7 + 0.8) * sin(vUv.y * 4.1 - 0.6) + 0.3 * (worley(vec2(vUv.x, vUv.y * 0.62) * 3.0).x - 0.35);
        alpha *= 1.0 - uWx.w * smoothstep(0.25, 0.75, pt);
      }
      // Where it lies on the ground, the ground's tone; it thins into it.
      float nearG = 1.0 - smoothstep(0.0, 0.07, vGroundH);
      lit = mix(lit, uGroundTint * (0.85 + 0.15 * wrap), uWf.w * (0.35 + 0.65 * nearG));
      alpha *= 1.0 - 0.45 * uWf.w * nearG;
    }
    #endif
    if (uHistMode.z > 0.0) {
      // (docs/87, the generational contrast) A living film on old ground (its place's absence remembered): new growth
      // kept a little clearer and richer in its own colour against the faded matter around it; its luminance kept.
      vec3 hm = historyAt(vWorld.xz);
      // (Only where something lives now: a farewell's trace in an abandoned place is not new growth.)
      float young = clamp(hm.y * smoothstep(0.05, 0.3, hm.x) * uHistMode.z * uHistAmp.z, 0.0, 1.0);
      vec3 W3h = vec3(0.299, 0.587, 0.114);
      layered = mix(layered, vec3(dot(layered, W3h)) + (layered - vec3(dot(layered, W3h))) * 1.6, young);
      lit = mix(lit, vec3(dot(lit, W3h)) + (lit - vec3(dot(lit, W3h))) * 1.4, young);
      alpha *= 1.0 - 0.12 * young;
    }
    if (uWZo.x > 0.0) {
      // (docs/90) A membrane's colour by its optics: a clear interior with zones across it, its folds and thick paths
      // absorbing deeper (curvature, grazing), its thin edges their own light, and a restrained warm reflection where
      // the light catches it. Its luminance kept.
      float curvF = clamp(length(fwidth(n)) * 6.0, 0.0, 1.0);
      float zoneF = wzFlow(vWorld.xz * 0.9 + vUv * 2.0);
      vec3 hueF = mix(uWZf[1], uWZf[3], smoothstep(0.45, 0.75, zoneF));
      hueF = mix(hueF, uWZf[2], clamp(curvF + 0.5 * fres * fres, 0.0, 1.0) * 0.8);
      float lumL = wzLum(layered);
      vec3 layF = mix(wzHueAt(hueF, lumL, 0.0), wzHueAt(uWZf[0], lumL, 0.0), smoothstep(0.35, 0.9, fres));
      layered = mix(layered, layF, uWZo.x) * mix(1.0, uWZq.x, uWZo.x);
      // (A clearer body: its interior's light lower than its edges', so its colour gathers at its edges and folds.)
      layered *= mix(1.0, mix(uWZq.z, 1.0, clamp(smoothstep(0.3, 0.9, fres) + curvF, 0.0, 1.0)), uWZo.x);
      lit = mix(lit, wzHueAt(hueF, wzLum(lit), 0.0), uWZo.x * 0.8) * mix(1.0, uWZq.x, uWZo.x);
      lit += uWZf[4] * pow(max(dot(reflect(-v, n), uLightDir), 0.0), 12.0) * 0.08 * uWZo.x;
    }
    if (uWZe.x + uWZe.y + uWZe.z > 0.0) {
      // (107D, docs/107D) The ecological atmosphere's optics in a film: light in the material, never laid over the world
      // (no even glow, no lines, no bloom). Off (uWZe zero) everywhere but the ecological atmosphere.
      vec3 W3e = vec3(0.299, 0.587, 0.114);
      // (Its folds read by the angle it is seen at, a long path through it, smooth across the film: a screen derivative
      // of the normal showed the mesh's rows as fine bright striations.)
      float pathE = smoothstep(0.15, 0.85, fres);
      float nhE = max(dot(n, normalize(uLightDir + v)), 0.0);
      // Flourishing (107F): light travelling through living matter. Its colour (uWZp.x) lives at folds, curves and grazing
      // angles; its activity (uWZp.y) is optical events moving through the tissue; across most of its face the film keeps
      // its own colour and clarity. A living film fully, a dormant one partly, an ended contour's remains only faintly
      // (uEcoLive).
      float rkE = clamp(uWZe.x * uEcoLive, 0.0, 1.0) * presence;
      if (rkE > 0.0) {
        // (Read on a gentle curve, so the world's real readings, 0.55 at most, carry it: a visual mapping only.)
        float kE = pow(rkE, 0.75);
        // (Each body its own phase, a smooth function of it: bodies answer asynchronously.)
        float seedE = fract(vPhase * 2.9 + 0.37);
        // (A slow field over the film, continuous in space and time: what it carries flows rather than sits.)
        float flE = sin(dot(vWorld, vec3(1.7, 0.9, 1.3)) + 2.3 * vUv.y - 0.23 * uTime) + 0.6 * sin(dot(vWorld, vec3(-1.1, 2.1, 0.7)) * 1.4 + 3.1 * vUv.x + 0.17 * uTime);
        // Optical events: swells moving through the tissue along its own length (arc length, vUv.y), each developing,
        // travelling and dissipating on its own interval, starting somewhere new each time (a golden-ratio sequence),
        // spaced along a long film, uneven across it. More of them as the world flourishes: occasional at a low reading,
        // many and independent at a high one.
        float evE = 0.0;
        // (And the strongest event's slope along the film, signed, -1 to 1: its leading and trailing flanks.)
        float slE = 0.0;
        for (int k = 0; k < 4; k++) {
          float fk = float(k);
          float onK = smoothstep(0.1 * fk, 0.1 * fk + 0.3, kE);
          float TE = uTime / (uWZn.x * (0.8 + 0.23 * fk)) + seedE * 5.3 + 0.43 * fk;
          float cycE = fract(TE);
          float hidE = fract(0.618034 * floor(TE) + 1.7 * seedE + 0.31 * fk);
          // (A smooth bump, exactly zero beyond its breadth, and spaced at least twice its breadth apart: a gaussian
          // wrapped between neighbours left a step in the swell and its slope, drawn as a line across the film.)
          float bE = max(uWZn.y * (0.6 + 0.4 * hidE), 0.05);
          float spE = max(1.5 + 0.7 * hidE, 2.2 * bE);
          float yyE = vUv.y / spE - 0.8 * cycE - hidE;
          float dyE = (fract(yyE + 0.5) - 0.5) * spE / bE;
          float qE = max(1.0 - dyE * dyE, 0.0);
          float acrossE = 0.5 + 0.5 * sin(vUv.x * 2.4 + hidE * 6.2832 + 0.6 * flE);
          float aE = onK * pow(sin(3.14159 * cycE), 2.0) * (0.3 + 0.7 * acrossE);
          float eK = aE * qE * qE;
          if (eK > evE) {
            evE = eK;
            slE = clamp(-4.0 * dyE * qE * aE / 1.54, -1.0, 1.0);
          }
        }
        // An event is a swell bending the light: where it passes the film turns a little from the eye, so its own edge
        // light and its colour come to it and its face clears, then settles as it goes.
        float swE = evE * kE * uWZp.y;
        float fresS = clamp(fres + 0.5 * swE * (1.0 - fres), 0.0, 1.0);
        float pathS = smoothstep(0.2, 0.9, fresS);
        // Its colour: mother-of-pearl's, by the angle it is seen at, its flowing thickness, its length and its phase,
        // sweeping as a swell passes; at the film's own brightness. Concentrated at folds, curves and grazing angles
        // (and where a swell turns it); face-on, the film's own colour and transparency remain.
        float phE = 0.9 * (1.0 - facing) + 0.16 * flE + 0.2 * vUv.y + seedE + 0.9 * swE - 0.012 * uTime;
        vec3 pcE = wzPearl(phE, uWZp.w);
        // (Where an event passes, its changing thickness carries the pearl across the face too: a cool shimmer moving
        // through the tissue, silver to ice to lavender, never a broad coloured patch.)
        float irE = clamp(kE * uWZp.x * (0.04 + 0.8 * pathS * pathS) + 0.5 * swE * (0.4 + 0.6 * pathS), 0.0, 0.9);
        lit = mix(lit, pcE * dot(lit, W3e), irE);
        layered = mix(layered, pcE * dot(layered, W3e), irE * 0.8);
        // The swell's light: the film's own edge light, fuller where it turns, a little luminous within, its face
        // clearer: depth through the layers kept.
        emit += uBright * ((fresS - fres) * 0.55 * kE + 0.05 * swE * (0.5 + 0.5 * pathS));
        lit *= 1.0 + 0.25 * swE;
        alpha *= 1.0 - 0.22 * swE * (1.0 - pathS);
        // Refraction-like: the swell is a lens of fluid in the tissue, its leading flank catching more light and its
        // trailing flank less, so a passing event reads as light travelling through the matter, without colour.
        float lensE = slE * kE * uWZp.y;
        lit *= 1.0 + 0.32 * lensE;
        layered *= 1.0 + 0.24 * lensE;
        emit += uBright * max(lensE, 0.0) * 0.06;
        // Its folds and thin faces a little further apart in light.
        lit *= 1.0 + kE * uWZp.x * (0.1 * pathS - 0.04);
        // Its highlights small, in its pearl.
        emit += wzPearl(0.2 + 0.1 * sin(0.7 * flE), 0.0) * pow(nhE, 40.0) * 0.05 * kE;
        // Held below white: above a knee its light is drawn in softly, its hue kept (also where films cross).
        float lE = dot(lit + 0.8 * emit, W3e);
        if (lE > 0.6) {
          float sE = (0.6 + (lE - 0.6) / (1.0 + 4.0 * (lE - 0.6))) / lE;
          lit *= sE;
          emit *= sE;
        }
      }
      // Emergence: crisper, cooler highlights, its edges clean: a young, crystalline film.
      float ekE = uWZe.y * presence;
      if (ekE > 0.0) emit += vec3(0.88, 0.92, 1.0) * (pow(nhE, 90.0) * 0.35 + pow(fres, 3.0) * 0.05) * ekE;
      // Quiet: glass in moonlight. Its body clearer in the dark, its own light kept at its rim, as Explore's films keep
      // theirs at night: delicate, never milky.
      float qkE = uWZe.z * presence;
      if (qkE > 0.0) {
        float bodyQ = 1.0 - smoothstep(0.25, 0.9, fres);
        lit *= 1.0 - 0.3 * qkE * bodyQ;
        layered *= 1.0 - 0.35 * qkE * bodyQ;
        emit = emit * (1.0 - 0.25 * qkE * bodyQ) + vec3(0.80, 0.76, 1.0) * pow(fres, 2.2) * 0.1 * qkE;
      }
    }
    #ifdef WEATHERING
    if (uDeclineR > 0.0) {
      // (docs/91, staged) A living resident under the global decline: weakened, not dying. Its held light and glow
      // lower, its body a little thinner; its colour, the light at its edges and folds and its fullness kept, never
      // milky or frosted (an ended contour's).
      layered *= 1.0 - 0.35 * uDeclineR;
      emit *= 1.0 - 0.4 * uDeclineR;
      alpha *= 1.0 - 0.12 * uDeclineR;
    }
    #else
    if (uWZd.x > 0.0) {
      // (docs/91, staged) A colony's own membranes under the global decline: their held light and glow quieter,
      // thinner (fragile), so clearer rather than milky; their edges and folds keep their light.
      layered *= 1.0 - 0.35 * uWZd.x;
      emit *= 1.0 - 0.4 * uWZd.x;
      lit *= 1.0 - 0.15 * uWZd.x;
      alpha *= 1.0 - 0.3 * uWZd.x * (1.0 - smoothstep(0.4, 0.9, fres));
    }
    #endif
    #if defined(COLLECTIVE) && !defined(WEATHERING)
    if (uCBo.x > 0.0) {
      // (docs/93–94) The collective body in a membrane. Active: its own light full, a little fuller as it gathers (light
      // held inside it, internally at work). Resting: quieter and steady, its form intact. Long abandoned (C04's docs/84
      // optics, muted: glass remains): its own light given over to reflection, clear face-on, denser along long paths
      // (its folds and turns) and a muted cool violet there, the pale sky in its curves and a clear, delicate edge
      // (never glowing, never darker than what lies behind it), its held light gone to a cool pearl; its free edge worn
      // back, unevenly, to a clean lip. Near a renewing newborn its optics and its light come back first; its worn
      // edge stays, inherited.
      float A = vCB.y;
      float rn = vCB.w;
      float Wi = vCB.z;
      float Wo = Wi * (1.0 - 0.7 * rn);
      float frC = smoothstep(0.05, 0.75, Wo);
      vec3 W3c = vec3(0.299, 0.587, 0.114);
      float ndvC = clamp(facing, 0.0, 1.0);
      // (Its path through it: longer where it turns from the eye, its folds and edges.)
      float denseC = smoothstep(0.012, 0.05, 0.016 / max(0.2, ndvC));
      // (Resting, the equilibrium's usual activity of about 0.4, close to as placed; active fuller; quiet quieter.)
      vec3 livingC = layered * (0.92 + 0.45 * (A - 0.4)) * (1.0 + 0.12 * vCBg);
      vec3 pearlC = vec3(0.93, 0.93, 1.0) / dot(vec3(0.93, 0.93, 1.0), W3c) * dot(layered, W3c) * 0.4;
      float FqC = 0.03 + 0.32 * pow(1.0 - ndvC, 4.0);
      vec3 envC = mix(vec3(0.672, 0.723, 0.905), uSkyAmbient, 0.4);
      float edgeC = 1.0 - smoothstep(0.0, 0.1, vEdge);
      float erC = smoothstep(0.2, 0.95, Wi);
      float lipC = 0.0;
      if (erC > 0.0) {
        float weC = worley(vec2(vUv.x, vUv.y * 0.62) * 1.8 + 3.7 + 5.3 * vCBh.x).x;
        float eC = vEdge + 0.2 * (weC - 0.4) - 0.28 * erC;
        // (Its lip as wide as the screen needs, so a far sheet's worn edge is soft, never serrated.)
        float aaC = max(0.03, 1.5 * fwidth(eC));
        alpha *= smoothstep(-aaC, aaC, eC);
        lipC = (1.0 - smoothstep(0.0, max(0.07, 2.0 * aaC), eC)) * step(0.0, eC) * erC;
      }
      layered = mix(livingC, pearlC + envC * (FqC * 0.6 + 0.08 * edgeC + 0.12 * lipC), frC);
      emit *= (0.9 + 0.35 * (A - 0.4)) * (1.0 - 0.45 * frC);
      alpha *= (0.97 + 0.12 * (A - 0.4)) * mix(1.0, 0.5 + 0.75 * denseC, frC);
      float lC = dot(lit, W3c);
      vec3 coolC = vec3(0.70, 0.66, 0.95) / dot(vec3(0.70, 0.66, 0.95), W3c);
      lit = mix(lit, coolC * lC * (0.95 + 0.25 * denseC), frC * (0.15 + 0.3 * denseC));
    }
    #endif
    if (uHistStage.y + uHistStage.w > 0.0) {
      vec3 hh = historyAt(vWorld.xz);
      #ifdef WEATHERING
      // (docs/88, staged) Young growth on renewed ground: clearer, more delicate, richer in its own colour, its held
      // light a little fuller.
      // (A clear glacial blue-violet, as clear crystal in a frosted crust: richer, never neon.)
      float youngF = historyEnds(hh).y * uHistStage.y;
      vec3 W3f = vec3(0.299, 0.587, 0.114);
      vec3 clearC = vec3(0.62, 0.78, 1.0) / dot(vec3(0.62, 0.78, 1.0), W3f);
      float lL = dot(layered, W3f);
      layered = mix(layered, mix(vec3(lL) + (layered - vec3(lL)) * 1.8, lL * clearC, 0.75) * 1.2, youngF);
      float lT = dot(lit, W3f);
      lit = mix(lit, mix(vec3(lT) + (lit - vec3(lT)) * 1.6, lT * clearC, 0.6), youngF);
      alpha *= 1.0 - 0.15 * youngF;
      #else
      // (docs/88, staged) A colony's own membranes where its life has gone: frosted and cloudy, their held light gone.
      float fadeF = historyFaded(hh);
      // (Its alpha kept: raised, a thin film's own light grew with it and it read as bright white.)
      layered = historyRuin(layered, fadeF) * (1.0 - 0.65 * fadeF);
      emit *= 1.0 - 0.8 * fadeF;
      lit = historyRuin(lit, fadeF) * (1.0 - 0.25 * fadeF);
      #endif
    }
    // (uFade over 1, a D1 resident fuller than a placed veil, is capped short of opaque.)
    gl_FragColor = vec4(lit + emit * 0.8, min(clamp(alpha, 0.0, alphaCap) * uFade, 0.95) * nearA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    vec3 add = layered * smoothstep(0.0, 0.15, alpha) * uFade * nearA;
    #ifdef TONE_MAPPING
      add = toneMapping(add);
    #endif
    add = linearToOutputTexel(vec4(add, 1.0)).rgb;
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        add *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      #else
        add *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
      #endif
    #endif
    gl_FragColor.rgb = gl_FragColor.rgb * gl_FragColor.a + add;
  }
`

/**
 * Three material kinds. Film writes no depth and draws after the water, so
 * overlapping sheets stay see-through; glass (the shards) writes depth and
 * draws *before* the water, because shards lie in the shallows and the water
 * veil has to fall over them rather than under.
 */
/**
 * Material kinds, so the three languages stop reading as one glass:
 *
 *   film      membrane — transparent, luminous, soft (blooms, webs)
 *   solid     opaque but lit as if thin (beads)
 *   tension   solid with fibres and a crisp highlight (strands, ribs)
 *   sediment  solid, matte and granular (plates, grains)
 *   tissue    the colony's ground skin
 *   halo      additive light on the terrain (now only the debug splines:
 *             the colony's light comes from accumulation.js instead)
 */
export function createFormMaterial({ kind, tint = PALETTE.paleLavender, gain = 1, edgeGlow = 0.12, specular, body = 1, flow = 0, nearFade = null, clearance = null, nearDither = null, encounter = false, filmGain = 1, spots = 1, light = null, wind = false, release = false, stain = false, age = false, posture = false, nearAlpha = null, farQuiet = null, embody = null, live = null, notice = null, living = false, tendril = false, passage = false, holes = false, core = false, dense = false, signal = false, transmit = false, cue = false, structure = null, ack = false, sense = false, circulation = false, weathering = null, collective = false }) {
  if (kind === 'halo') return createHaloMaterial(tint)
  if (kind === 'tissue') return withLight(createTissueMaterial(tint, { age }), light?.tissue)
  const film = kind === 'film'
  // The Habitat's options (off everywhere else, and then not compiled):
  // `nearFade` [from, to] units, films only; `encounter`, the dent.
  const defines = {}
  const extra = {}
  if (nearFade && film) {
    defines.NEAR_FADE = ''
    extra.uNearFade = { value: new THREE.Vector2(...nearFade) }
  }
  // E03: `clearance` [from, to] (films with an `aClear` attribute) and `nearDither` [from, to] (solids).
  if (clearance && film) {
    defines.CLEARANCE = ''
    extra.uClear = { value: new THREE.Vector2(...clearance) }
  }
  if (nearDither && !film) {
    defines.NEAR_DITHER = ''
    extra.uNearDither = { value: new THREE.Vector2(...nearDither) }
  }
  // The Habitat's D1: `wind` (a resident bent by its own air) and
  // `release` (where its films came away), both lifecycle residents only.
  if (wind) {
    defines.WIND = ''
    extra.uWind = { value: new THREE.Vector4(0, 0, 0, 1) }
  }
  if (stain && film) {
    defines.STAIN = ''
    extra.uStain = { value: new THREE.Vector4(0.6, 0.8, 1.0, 0) }
  }
  if (release && film) {
    defines.RELEASE = ''
    extra.uLeft = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }
    extra.uAcross = { value: new THREE.Vector2(1, 0) }
    // The Habitat's M3S: `passage`, a fresh mark's thin-film colours.
    if (passage) {
      defines.PASSAGE = ''
      extra.uLeftFresh = { value: new THREE.Vector4() }
      extra.uLeftSince = { value: new THREE.Vector4(-1, -1, -1, -1) }
      extra.uOpalA = hexUniform('#F3EEF2')
      extra.uOpalB = hexUniform('#E6B4E2')
      extra.uOpalC = hexUniform('#A9DDE6')
    }
  }
  // The Habitat's M3R: `posture` (a lifecycle resident's bend from its foot,
  // replacing the recline's shear) and `nearAlpha` [from, to, least], films
  // only (a sheet near the eye thins).
  if (posture) {
    defines.POSTURE = ''
    extra.uPosture = { value: new THREE.Vector4(0, 0.5, 0, 1) }
    extra.uTilt = { value: new THREE.Vector3() }
  }
  // Study 34 (M5R): `farQuiet` [from, to, how much its lines fall away, how much its body fills], films only.
  if (farQuiet && film) {
    defines.FAR_QUIET = ''
    extra.uFarQuiet = { value: new THREE.Vector4(...farQuiet) }
    extra.uFarFocus = FAR_FOCUS
  }
  // Study 35 (M5R2): `embody` [root height, root fill, fold fill, thick fill], films only.
  if (embody && film) {
    defines.EMBODY = ''
    extra.uEmbody = { value: new THREE.Vector4(...embody) }
  }
  if (nearAlpha && film) {
    defines.NEAR_ALPHA = ''
    extra.uNearAlpha = { value: new THREE.Vector3(...nearAlpha) }
  }
  if (encounter) {
    defines.ENCOUNTER = ''
    extra.uDent = { value: new THREE.Vector3() }
    extra.uDentAt = { value: new THREE.Vector4(0, 0, 0, 0.2) }
    extra.uDentFoot = { value: new THREE.Vector4(0, 0.1, 1, 0) }
  }
  // Study 39 (M5R2S): `ack`, the cue's arrival at a resident registered
  // (lib/signal.js), in the opal 02 holds the cue in (M4L's CUE); films only.
  if (ack && film) {
    defines.CUE_ACK = ''
    extra.uAck = { value: new THREE.Vector4() }
    extra.uAckAt = { value: new THREE.Vector4(0, 0, 0, 1) }
    extra.uAckOpalA = hexUniform('#F3EEF2')
    extra.uAckOpalB = hexUniform('#E6B4E2')
    extra.uAckOpalC = hexUniform('#A9DDE6')
  }
  // E01 part 2: `sense`, what a resident perceives and does about it, on its own body (LifecycleLayer SENSE);
  // films only.
  // B02: `circulation`, the circulation's own matter in a resident's membrane (b01i's mineral) where the warm accent
  // drew B's uptake (LifecycleLayer CIRCULATION); films only, with the accent.
  if (circulation && film) {
    defines.CIRCULATION = ''
    extra.uCirc = { value: new THREE.Vector4() }
    extra.uCircA = hexUniform('#E8B48A')
    extra.uCircB = hexUniform('#8A70B6')
    extra.uCircC = hexUniform('#F3EDE6')
    // B02b (`circulation: 'bloom'`): the events' optical bloom (LifecycleLayer BLOOM).
    if (circulation === 'bloom' || circulation === 'bloomFront' || circulation === 'bloomSoft' || circulation === 'nourish' || circulation === 'fullness') {
      defines.CIRC_BLOOM = ''
      // (B02e, 'nourish': B02d's optics; its tissue's tension is LifecycleLayer's.)
      if (circulation === 'fullness') {
        defines.LIVING_SWELL = ''
        extra.uLivingSwell = { value: 0 }
      }
      if (circulation === 'bloomSoft' || circulation === 'nourish' || circulation === 'fullness') {
        defines.BLOOM_SOFT = ''
        extra.uDiff = { value: new THREE.Vector4() }
        extra.uConv = { value: new THREE.Vector4() }
      }
      if (circulation === 'bloomFront') {
        defines.BLOOM_FRONT = ''
        extra.uDiff = { value: new THREE.Vector4() }
        extra.uConv = { value: new THREE.Vector4() }
        extra.uBloomVio = hexUniform('#B4AADA')
        extra.uBloomMauve = hexUniform('#A47C9E')
      }
      extra.uBloom = { value: new THREE.Vector4() }
      extra.uBloomS = { value: new THREE.Vector4(0, 0, 1, 0) }
      extra.uWake = { value: new THREE.Vector4() }
      extra.uBloomCore = hexUniform('#F0A06A')
      extra.uBloomLilac = hexUniform('#DCCBF6')
      extra.uBloomSheen = hexUniform('#C9D2FF')
    }
  }
  if (sense && film) {
    defines.SENSE = ''
    if (sense === 'soft') defines.SENSE_SOFT = ''
    extra.uSenseR = { value: new THREE.Vector4() }
    extra.uSenseN = { value: new THREE.Vector4() }
    extra.uSenseAt = { value: new THREE.Vector4(0, 0, 0, 1) }
    extra.uSenseF = { value: new THREE.Vector4() }
  }
  // C04's study (docs/79): `weathering`, one contour's material as its matter goes ({ tint, ground }: the milky
  // pearl it turns to, and the ground's tone it ends in). Off everywhere else, and then not compiled.
  // Study 93 (docs/93): `collective`, the colony's own architecture taking its collective body's condition.
  if (collective) defines.COLLECTIVE = ''
  if (collective && film) defines.CB_FILM = ''
  // (docs/94: a landmark, long-lived: slower, its silhouette kept.)
  if (collective === 'landmark') defines.CB_LANDMARK = ''
  if (weathering) {
    defines.WEATHERING = ''
    extra.uWeather = { value: new THREE.Vector4() }
    extra.uWeatherTint = hexUniform(weathering.tint)
    extra.uGroundTint = hexUniform(weathering.ground)
    extra.uWx = { value: new THREE.Vector4() }
    extra.uWf = { value: new THREE.Vector4() }
    extra.uWg = { value: new THREE.Vector4() }
    extra.uWb = { value: new THREE.Vector4() }
    extra.uWc = { value: new THREE.Vector4() }
    extra.uWd = { value: new THREE.Vector4() }
    extra.uWq = { value: new THREE.Vector4() }
    extra.uWm = { value: new THREE.Vector4() }
    extra.uDeclineR = { value: 0 }
  }
  // The Habitat's M3N: `notice`, the frost's colour (a resident noticing
  // the visitor, lib/notice.js), films only.
  if (notice && film) {
    defines.NOTICE = ''
    extra.uNotice = { value: new THREE.Vector4() }
    extra.uNoticeAt = { value: new THREE.Vector4(0, 0, 0, 1) }
    extra.uNoticeCup = { value: new THREE.Vector4(0, 1, 0, 0) }
    extra.uNoticeTint = hexUniform(notice)
  }
  // The Habitat's M3L: `living`, the membrane's folds and gathering (films),
  // and its bead following the rim (the solid parts).
  if (living && film) {
    defines.LIVING = ''
    extra.uLivingShape = { value: new THREE.Vector4() }
    extra.uLivingMove = { value: new THREE.Vector4() }
    extra.uLivingSize = { value: new THREE.Vector4(0.3, 1, 0, 0) }
    extra.uLivingForm = { value: new THREE.Vector4(0, 0, -0.85, 1) }
    extra.uLivingTwist = { value: 0.7 }
  } else if (living) {
    defines.LIVING_TIP = ''
    extra.uLivingTip = { value: new THREE.Vector3() }
  }
  // Study 28: `holes`, openings and outlines cut by the geometry's own
  // signed distance (aHole), films only.
  if (holes && film) defines.HOLES = ''
  // Study 28I: `signal`, a membrane whose thin-film colours carry an exchange (its aRim; uSignalA, uSignalB
  // set by whoever drives it); films only. With no event (uSignalB.x 0), only the faint film at grazing angles.
  if (signal && film) {
    defines.SIGNAL = ''
    extra.uSignalA = { value: new THREE.Vector4(0, -100, 0, -1e3) }
    extra.uSignalB = { value: new THREE.Vector4(0, 1.3, 0.45, 1.4) }
    extra.uFilmBase = { value: 0.12 }
    extra.uSigOpalA = hexUniform('#F3EEF2')
    extra.uSigOpalB = hexUniform('#E6B4E2')
    extra.uSigOpalC = hexUniform('#A9DDE6')
    extra.uSigWarm = hexUniform('#F1E2C6')
  }
  // Study 28J: `transmit`, an exchange carried through the tissue (its aPath, aPathB, aRim; uTxA set by whoever
  // drives it); films only. With no event (uTxB.x 0), as 28I's at rest.
  if (transmit && film) {
    defines.TRANSMIT = ''
    extra.uTxA = { value: new THREE.Vector4(-1e3, -1, 0, -1) }
    extra.uTxB = { value: new THREE.Vector4(0, 1.5, 0.9, 1.7) }
    extra.uTxC = { value: new THREE.Vector4(1.5, 0.42, 0.028, 5) }
    // (Its light is linear and added through every layer of the tissue, a body's two faces and what lies
    // behind: a little goes a long way once encoded for the screen.)
    extra.uTxGain = { value: 0.12 }
    extra.uFilmBase = { value: 0.12 }
    extra.uSigOpalA = hexUniform('#F3EEF2')
    extra.uSigOpalB = hexUniform('#E6B4E2')
    extra.uSigOpalC = hexUniform('#A9DDE6')
    extra.uSigWarm = hexUniform('#F1E2C6')
  }
  // The Habitat's M4L: `cue`, a form that registers the commons' cue passing through it along its course (its
  // aBirth; uCue, uCueRise, uCueHist set by CueDriver); films only. With no cue (all 0), as without.
  if (cue && film) {
    defines.CUE = ''
    extra.uCue = { value: new Array(32).fill(0) }
    extra.uCueRise = { value: new Array(32).fill(0) }
    extra.uCueHist = { value: new Array(32).fill(0) }
    extra.uCueShape = { value: new THREE.Vector4(0.06, 0, 0, 0) }
    // (Its light is added through every layer of the tissue, as 28J's: kept low.)
    extra.uCueLook = { value: new THREE.Vector4(0.08, 0.045, 0.5, 0) }
    extra.uCueOpalA = hexUniform('#F3EEF2')
    extra.uCueOpalB = hexUniform('#E6B4E2')
    extra.uCueOpalC = hexUniform('#A9DDE6')
  }
  // M4C: `structure` [from, to, fuller, held], a form fuller where its own density (aLook.z) is high; films only.
  if (structure && film) {
    defines.STRUCTURE = ''
    extra.uStructure = { value: new THREE.Vector4(...structure) }
  }
  // Study 28G: `dense`, many surfaces one behind another (the fold and ground light each holds damped, as
  // with `core`, without its glow); films only.
  if (dense && film) defines.DENSE = ''
  // Study 28F: `core`, a form's core (its aCore) lit from within, in a thin film's colours; films only.
  if (core && film) {
    defines.CORE = ''
    extra.uCore = { value: 1 }
    extra.uCoreGlow = hexUniform('#E9E2FB')
    extra.uCoreOpalA = hexUniform('#F3EEF2')
    extra.uCoreOpalB = hexUniform('#E6B4E2')
    extra.uCoreOpalC = hexUniform('#A9DDE6')
  }
  // The Habitat's M3C: `tendril`, the colony's tendrils moving (lib/tendrils.js), on its structure
  // (M3S: on its films too, which sheathe them).
  if (tendril) {
    defines.TENDRIL = ''
    if (tendril === 'calm') defines.TENDRIL_CALM = ''
    const slots = (w = 0) => ({ value: Array.from({ length: 8 }, () => new THREE.Vector4(-1, 0, 0, w)) })
    extra.uTendrilA = slots()
    extra.uTendrilB = slots()
    extra.uTendrilC = slots()
    extra.uTendrilD = slots()
  }
  const material = new THREE.ShaderMaterial({
    defines,
    fog: true,
    transparent: film,
    premultipliedAlpha: film,
    depthWrite: kind !== 'film',
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uGrowth: { value: 1 },
        uTime: { value: 0 },
        uGlow: { value: 0.5 },
        uWaterY: { value: 0 },
        uPores: { value: kind === 'tension' ? 0 : kind === 'sediment' ? 0.6 : 0.8 },
        uFibre: { value: kind === 'tension' ? 1 : 0 },
        uGrain: { value: kind === 'sediment' ? 1 : 0 },
        uBody: { value: body },
        uFlow: { value: flow },
        uOpenness: { value: 0 },
        uRecline: { value: 0 },
        uFade: { value: 1 },
        uBase: { value: new THREE.Vector3() },
        uLean: { value: new THREE.Vector2(1, 0) },
        uSpecular: { value: specular ?? (kind === 'glass' ? 0.45 : 0.3) },
        uTint: hexUniform(tint),
        // `filmGain`: the Habitat's `look=soft` comparison quietens films only.
        uGain: { value: film ? gain * filmGain : gain },
        uSpots: { value: spots },
        uEdgeGlow: { value: edgeGlow },
        // The terrain's own light, so ground and forms share one scene.
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: hexUniform('#8E88C0'),
        uSkyAmbient: hexUniform('#4C4A7E'),
        uGroundAmbient: hexUniform('#22243F'),
        uDeep: hexUniform(PALETTE.greyViolet),
        uMid: hexUniform(PALETTE.fadedLavender),
        uPale: hexUniform(PALETTE.paleLavender),
        uBright: hexUniform('#E2DEF6'),
        uRim: hexUniform('#A9B0E8'),
        // The light of a live site (vLook.y, History's flow there): mint, or
        // (M3E's `live`) the membranes' own pale tone.
        uMint: hexUniform(live ?? PALETTE.moonlitMint),
        // (107D) How fully it answers Flourishing's optics (only drawn where uWZe.x is set: the ecological atmosphere).
        uEcoLive: { value: 1 },
        ...accumulationUniforms(),
        ...extra,
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: film ? FILM_FRAGMENT : SOLID_FRAGMENT,
  })
  attachHistory(material)
  if (collective) attachCollective(material)
  return withLight(material, light?.[kind])
}

/**
 * `light` (the Habitat's D1): the scene's own light for one kind of form,
 * { sky, ground, color }, where the look lifts the ground's light, so forms
 * are lit as the ground they stand on is. None: as authored.
 */
function withLight(material, L) {
  if (!L) return material
  const u = material.uniforms
  if (L.sky && u.uSkyAmbient) u.uSkyAmbient.value.set(L.sky)
  if (L.ground && u.uGroundAmbient) u.uGroundAmbient.value.set(L.ground)
  if (L.color && u.uLightColor) u.uLightColor.value.set(L.color)
  return material
}

/**
 * The colony's ground glow: additive light on the terrain under a colony,
 * coming up with its growth, breathing slowly, broken by a drifting noise so
 * it reads as a stain in the ground and not as a disc. Additive light must
 * fade into fog rather than toward the fog colour, so fog is applied by hand.
 */
const HALO_VERTEX = /* glsl */ `
  attribute vec2 aBirth;
  attribute vec4 aLook;

  uniform float uGrowth;

  varying float vIntensity;
  varying vec2 vUv;
  varying vec3 vWorld;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vIntensity = aLook.x * smoothstep(aBirth.x, aBirth.x + aBirth.y, uGrowth);
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const HALO_FRAGMENT = /* glsl */ `
  ${HISTORY_GLSL}
  uniform vec3 uTint;
  uniform float uTime;
  uniform float uWaterY;

  varying float vIntensity;
  varying vec2 vUv;
  varying vec3 vWorld;

  #include <common>
  #include <fog_pars_fragment>

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    float n = valueNoise(vUv * 0.9 + vec2(uTime * 0.01, -uTime * 0.008)) * 0.6
            + valueNoise(vUv * 2.3 - uTime * 0.012) * 0.4;
    float breath = 0.78 + 0.22 * sin(uTime * 0.3 + vUv.x * 0.2 + vUv.y * 0.15);
    float under = smoothstep(0.0, 0.3, uWaterY - vWorld.y);
    vec3 col = uTint * vIntensity * (0.35 + 0.65 * n) * breath * 0.3 * (1.0 - 0.5 * under);

    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      #else
        float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      col *= 1.0 - fogFactor;
    #endif

    // (docs/91, staged) The global decline: its light quieter.
    col *= 1.0 - 0.4 * uWZd.x;
    if (uHistStage.w > 0.0) {
      // (docs/88, staged) Its light, where the colony's life has gone, faded and halved.
      float fadeH = historyFaded(historyAt(vWorld.xz));
      col = historyRuin(col, fadeH) * (1.0 - 0.5 * fadeH);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function createHaloMaterial(tint) {
  return attachHistory(new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uGrowth: { value: 1 },
        uTime: { value: 0 },
        uWaterY: { value: 0 },
        uTint: hexUniform(tint),
      },
    ]),
    vertexShader: HALO_VERTEX,
    fragmentShader: HALO_FRAGMENT,
  }))
}

/**
 * The colony tissue: a milky skin over the ground that thickens into mounds
 * around every base, carries a slow light along its veins, and turns
 * granular where residue settled. It fades in rather than scaling — it
 * spreads — and while it is spreading its growing front glows faintly.
 */
const TISSUE_VERTEX = /* glsl */ `
  attribute vec2 aBirth;
  attribute vec4 aLook;

  uniform float uGrowth;

  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  #ifdef WARM
  // Study 10's warm accent: how recently matter arrived here (x) and was
  // taken up from here (y), 1 now, 0 once it has faded.
  attribute vec2 aWarm;
  varying vec2 vWarm;
  #endif
  #ifdef AGE
  // The Habitat's M3: how long the matter here has lain (0 just arrived,
  // 1 several minutes), from the lifecycle's own record of arrivals.
  attribute float aAge;
  varying float vAge;
  #endif

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vGrow = smoothstep(aBirth.x, aBirth.x + aBirth.y, uGrowth);
    vLook = aLook;
    #ifdef AGE
    vAge = aAge;
    #endif
    #ifdef WARM
    vWarm = aWarm;
    #endif
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const TISSUE_FRAGMENT = /* glsl */ `
  ${HISTORY_GLSL}
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uTint;
  uniform vec3 uSediment;
  uniform vec2 uGraze;
  uniform vec2 uVeinPulse;
  uniform float uCrust;
  uniform float uTime;
  uniform float uWaterY;

  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec2 vUv;
  #ifdef AGE
  varying float vAge;
  #endif

  #include <common>
  #include <fog_pars_fragment>

  ${ACCUMULATION_GLSL}
  ${WARM_GLSL}
  #ifdef WARM
  // A fresh deposit's thin edge (x), its body (y), where it is being taken
  // up (z), and the little light the cue adds (w).
  uniform vec4 uWarm;
  // Approach A: how strongly matter being taken up from here shows (its
  // amount arrives as vWarm.y), its light, how much denser it makes the
  // skin, and how far the skin's own grain breaks it up.
  uniform vec4 uAbsorb;
  // Study 32 (M4M): a fresh deposit's sheen at grazing angles (0: none).
  uniform float uWarmSheen;
  varying vec2 vWarm;
  #endif

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    if (vGrow <= 0.001) discard;
    float thick = vLook.x;
    float vein = vLook.y;
    float presence = vLook.z;
    float crust = vLook.w;

    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float wrap = dot(n, uLightDir) * 0.5 + 0.5;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);

    // Milky, faintly mottled, paler where it is thicker.
    float mottle = valueNoise(vUv * 3.0) * 0.6 + valueNoise(vUv * 9.0) * 0.4;
    vec3 col = mix(uMid * 0.85, uTint, 0.3 + 0.45 * thick + 0.15 * mottle);
    // Crust: granular sediment where residue settled — paler than the
    // tissue, coarse, with a scatter of bright grains in it.
    float grain = valueNoise(vUv * 38.0) * 0.6 + valueNoise(vUv * 95.0) * 0.4;
    float specks = step(mix(0.82, 0.9, step(1.5, uCrust)), valueNoise(vUv * 140.0));
    // (A02, uCrust: 0 the colony skin's decorative crust off; 1 as it was; 2 refined: its outline broken by two scales
    // of the place, so it is not a disc round each plate, and its bright specks fewer and nearer the ground's tone.)
    float crusted = smoothstep(0.02, 0.7, crust) * min(uCrust, 1.0);
    float refined = step(1.5, uCrust);
    float breakup = valueNoise(vWorld.xz * 2.2 + 3.1) * 0.6 + valueNoise(vWorld.xz * 6.0 + 7.7) * 0.4;
    crusted *= mix(1.0, smoothstep(0.25, 0.7, crusted * 0.75 + 0.55 * breakup), refined);
    #ifdef AGE
    // M3: its age, read from how it lies. Just arrived (the lifecycle's rest:
    // still settling, nothing may rise from it yet) it is fine and smooth,
    // a little paler; once it has lain a while it is the granular deposit;
    // long lain, it is coarser and sinks toward the ground's own tone.
    float settling = 1.0 - smoothstep(0.04, 0.12, vAge);
    float aged = smoothstep(0.3, 1.0, vAge);
    crusted *= mix(1.0, 0.15, settling);
    crusted = mix(crusted, min(1.0, crusted * 1.4 + 0.15 * presence), aged);
    col = mix(col, uBright * 0.95, 0.35 * settling * presence);
    #endif
    col = mix(col, uSediment * (0.55 + 0.7 * grain) + uBright * specks * mix(0.25, 0.04, refined), crusted);
    vec3 lit = col * (ambient * 0.9 + uLightColor * wrap * 0.75);
    #ifdef AGE
    lit *= mix(1.0, 0.8, aged);
    #endif

    // The light held in what the colony gathered (accumulation.js): the
    // skin takes its tone, and the thicker and denser it is, the more light
    // it holds — mounds and crust over a dense core glow, a thin skin far out
    // barely does.
    vec4 acc = accumAt(vWorld.xz);
    vec3 tone = accumTone(acc.b);
    col = mix(col, tone, 0.3 * acc.r);

    // Veins carry a slow light between the colony's parts. (B03b, uVeinPulse: still, and less of it, where the living
    // tissue shows where matter really moves.)
    float pulse = mix(1.0, 0.72 + 0.28 * sin(uTime * 0.4 + vUv.x * 0.7 + vUv.y * 0.55), uVeinPulse.x);
    vec3 emit = uBright * vein * 0.55 * pulse * (0.7 + 0.5 * acc.r) * uVeinPulse.y;
    emit += uTint * thick * 0.07;
    emit += tone * acc.r * (0.03 + 0.1 * acc.g + 0.08 * thick + 0.06 * crusted) * (0.85 + 0.3 * mottle);
    // The growing front glows as the tissue spreads, then settles.
    float front = smoothstep(0.0, 0.35, vGrow) * (1.0 - smoothstep(0.35, 1.0, vGrow));
    emit += uBright * front * 0.4 * presence;
    #ifdef WARM
    // The deposit's fold light (vein) marks where it thins out: its edge.
    // Its body carries the cue as far as the deposit itself is there.
    float body = smoothstep(0.2, 0.8, presence);
    float wa = vWarm.x * (uWarm.x * clamp(vein / 0.35, 0.0, 1.0) + uWarm.y * body) + vWarm.y * uWarm.z * body;
    wa = clamp(wa, 0.0, 1.0) * smoothstep(0.0, 0.3, presence) * warmGate(lit + emit);
    lit = warmed(lit, wa);
    emit = warmed(emit, wa) + uWarmTint * wa * uWarm.w;
    // Study 32: matter just come to ground is still wet: it gives back the pale sky, seen low across it (a
    // reflection's own Fresnel, so little from close by and above), for as long as it has not yet rested (its
    // arrival's recency) and as much as it lies there. From walking height a deposit is a sliver; this is what of
    // it reaches the eye from a distance. Broken by the deposit's own grain, so it is wet matter, not a pool.
    float wet = 0.45 + 0.55 * smoothstep(0.3, 0.7, valueNoise(vUv * 11.0 + 3.7) * 0.6 + mottle * 0.4);
    float sheen = uWarmSheen * vWarm.x * pow(1.0 - facing, 5.0) * smoothstep(0.1, 0.6, presence) * wet;
    // (The pale sky: the skin's own brightest pearl, a little of the sky's hue; never a deeper blue.)
    vec3 sky = mix(uBright, uSkyAmbient / max(max(uSkyAmbient.r, uSkyAmbient.g), max(uSkyAmbient.b, 1e-3)), 0.2) * 0.95;
    lit = mix(lit, sky, clamp(0.6 * sheen, 0.0, 0.55));
    // A: matter being drawn out of the skin, unevenly: a slow, broad
    // variation (the skin's grain is too fine to see from any distance, and
    // its mottling too fine and too regular).
    float seep = valueNoise(vUv * 2.1 + 7.3) * 0.65 + valueNoise(vUv * 4.7 + 2.9) * 0.35;
    float grainy = mix(1.0, 0.35 + 1.3 * smoothstep(0.3, 0.75, seep), uAbsorb.w);
    float ab = clamp(vWarm.y * uAbsorb.x * grainy, 0.0, 1.0) * smoothstep(0.0, 0.25, presence);
    // Where the skin is dim it shows as a little light rather than a hue,
    // which there would turn olive.
    float abHue = ab * mix(0.35, 1.0, warmGate(lit + emit));
    lit = warmed(lit, abHue);
    emit = warmed(emit, abHue) + uWarmTint * ab * uAbsorb.y;
    #endif

    float under = smoothstep(0.0, 0.25, uWaterY - vWorld.y);
    lit *= 1.0 - under * 0.5;
    emit *= 1.0 - under * 0.6;

    float alpha = presence * (0.5 + 0.3 * (1.0 - facing)) + vein * 0.2 + crusted * 0.4;
    #ifdef WARM
    alpha += ab * uAbsorb.z + 0.2 * sheen;
    #endif
    alpha = clamp(alpha, 0.0, 0.88) * vGrow;
    // (E03, uGraze: seen nearly edge on, from a sight line rising x to y off the ground, the skin gives way. There it
    // is thickest to the eye and darker than the ground under it, so its far fringe and veins drew a dark rod
    // across the view.)
    if (uGraze.y > 0.0) alpha *= smoothstep(uGraze.x, uGraze.y, v.y);

    if (uWZd.x > 0.0) {
      // (docs/91, staged) The global decline: the ground tissue's light quieter, the tissue a little thinner.
      emit *= 1.0 - 0.45 * uWZd.x;
      lit *= 1.0 - 0.1 * uWZd.x;
      alpha *= 1.0 - 0.12 * uWZd.x;
    }
    if (uHistStage.w > 0.0) {
      // (docs/88, staged) A colony's ground tissue where its life has gone: a silent ruin's, its veins' light gone.
      float fadeT = historyFaded(historyAt(vWorld.xz));
      lit = historyRuin(lit, fadeT);
      emit *= 1.0 - 0.9 * fadeT;
    }
    gl_FragColor = vec4(lit + emit, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

function createTissueMaterial(tint, { age = false } = {}) {
  return attachHistory(new THREE.ShaderMaterial({
    // `age` (the Habitat's M3, the lifecycle's residue): drawn by how long it has lain.
    defines: age ? { AGE: '' } : {},
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uGrowth: { value: 1 },
        uTime: { value: 0 },
        uWaterY: { value: 0 },
        uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
        uLightColor: hexUniform('#8E88C0'),
        uSkyAmbient: hexUniform('#4C4A7E'),
        uGroundAmbient: hexUniform('#22243F'),
        uMid: hexUniform(PALETTE.fadedLavender),
        uBright: hexUniform('#E2DEF6'),
        uTint: hexUniform(tint),
        uSediment: hexUniform('#CEC8E6'),
        // E03: seen nearly edge on it gives way (0, 0: as before).
        uGraze: { value: new THREE.Vector2(0, 0) },
        // A02: its crust off (0), as it was (1), refined (2).
        uCrust: { value: 1 },
        // B03b: its veins' slow light travelling (x: 1) or still (0), and how much of it there is (y).
        uVeinPulse: { value: new THREE.Vector2(1, 1) },
        ...accumulationUniforms(),
      },
    ]),
    vertexShader: TISSUE_VERTEX,
    fragmentShader: TISSUE_FRAGMENT,
  }))
}

/**
 * The branching network (branching.js), in two materials.
 *
 * The tissue on the ground is a draped surface showing the network's tissue
 * map (R coverage, G core, B fineness, A surfaced). It is shaded as part of
 * the ground, not as light over it: lit by the scene's own light, raised a
 * little (the coverage bumps the normal), translucent, paler at the cores
 * and on the finest growth. Where a branch runs beneath the surface it is
 * diffuse and faint (a blurred read of the map); where it has come through,
 * defined. Blended, never added; a very little local light at the cores.
 * It spreads out from the anchor with the growth clock.
 *
 * The veins in the membranes are faint translucent ribbons in the sheet,
 * rounded across, thinning to nothing at their tips.
 */
const SCENE_LIGHT = {
  uLightDir: { value: new THREE.Vector3(-0.6, 0.42, -0.55).normalize() },
  uLightColor: hexUniform('#8E88C0'),
  uSkyAmbient: hexUniform('#4C4A7E'),
  uGroundAmbient: hexUniform('#22243F'),
}

const TISSUE_MAP_VERTEX = /* glsl */ `
  attribute vec2 aBirth;

  uniform float uGrowth;

  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vGrow;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vGrow = smoothstep(aBirth.x, aBirth.x + aBirth.y, uGrowth);
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const TISSUE_MAP_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uTissue;
  uniform vec3 uPearl;
  uniform vec3 uSilver;
  uniform float uWaterY;
  uniform float uBump;
  uniform float uOpacity;
  uniform float uMapSize;

  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vGrow;

  #include <common>
  #include <fog_pars_fragment>

  void main() {
    vec4 t = texture2D(uMap, vUv);
    // Beneath the surface the tissue spreads and blurs: a coarser read.
    vec4 under = texture2D(uMap, vUv, 2.5);
    float surfaced = smoothstep(0.3, 0.75, t.a);
    // A branch is present at full strength well before full coverage: the
    // map gives thin branches only a share of a texel.
    // Further away the mipmapped map averages fine branches into their
    // surroundings; hold them up by how many texels fall in a pixel, so the
    // growth stays a lacy texture instead of vanishing.
    float texPerPx = length(fwidth(vUv)) * uMapSize;
    float hold = clamp(texPerPx, 1.0, 5.0);
    float sharp = smoothstep(0.0, 0.45 / hold, t.r);
    float soft = smoothstep(0.0, 0.3, under.r);
    // Beneath the surface a branch is still there, softer and fainter, so
    // it does not break into dashes.
    float body = mix(max(soft * 0.7, sharp * 0.45), sharp, surfaced);
    // Where growth is dense the tissue between the branches thickens too:
    // a faint pale spread under the mat.
    float presence = max(body, soft * 0.42) * vGrow;
    if (presence < 0.004) discard;

    // Raised a little: the coverage, slightly softened, as a height.
    float h = texture2D(uMap, vUv, 0.7).r * uBump;
    vec3 sx = dFdx(vWorld);
    vec3 sy = dFdy(vWorld);
    vec3 n0 = normalize(vNormal);
    vec3 r1 = cross(sy, n0);
    vec3 r2 = cross(n0, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    vec3 n = normalize(abs(det) * n0 - grad);

    vec3 v = normalize(cameraPosition - vWorld);
    float wrap = dot(n, uLightDir) * 0.5 + 0.5;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    float spec = pow(max(dot(n, normalize(uLightDir + v)), 0.0), 24.0);

    // Pale tissue, paler at the cores and on the finest growth; what lies
    // beneath is cooler.
    vec3 colour = mix(uTissue, uPearl, clamp(t.g * 0.7 + t.b * 0.35, 0.0, 1.0));
    colour = mix(uSilver, colour, 0.35 + 0.65 * surfaced);
    // Lit as part of the ground, and paler than it: a little light held in
    // the tissue itself (more at the cores, where it is densest), so it
    // reads as pale matter in the surface, as in the reference, rather than
    // as a stain of the ground's own colour.
    vec3 col = colour * (ambient * 1.25 + uLightColor * wrap * 1.1)
             + colour * (0.22 + 0.25 * t.g) * (0.5 + 0.5 * surfaced)
             + uPearl * 0.12 * spec * body;

    float alpha = presence * mix(0.45, 0.95, surfaced) * uOpacity;
    float underWater = smoothstep(-0.02, 0.2, uWaterY - vWorld.y);
    alpha *= 1.0 - 0.6 * underWater;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function createTissueMapMaterial(map) {
  const material = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uMap: { value: null },
        uGrowth: { value: 1 },
        uWaterY: { value: 0 },
        uBump: { value: 0.006 },
        uOpacity: { value: 1 },
        uMapSize: { value: 2048 },
        uTissue: hexUniform('#CFC6EC'),
        uPearl: hexUniform('#F2ECF4'),
        uSilver: hexUniform('#AFBDEB'),
        ...SCENE_LIGHT,
      },
    ]),
    vertexShader: TISSUE_MAP_VERTEX,
    fragmentShader: TISSUE_MAP_FRAGMENT,
  })
  // Set after the merge, which would otherwise copy the texture.
  material.uniforms.uMap.value = map
  return material
}

const VEIN_VERTEX = /* glsl */ `
  attribute vec2 aBirth;
  attribute vec4 aLook;

  uniform float uGrowth;

  varying vec2 vUv;
  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vGrow = smoothstep(aBirth.x, aBirth.x + aBirth.y, uGrowth);
    vLook = aLook;
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const VEIN_FRAGMENT = /* glsl */ `
  uniform vec3 uTissue;
  uniform vec3 uPearl;
  uniform vec3 uSilver;

  varying vec2 vUv;
  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;

  #include <common>
  #include <fog_pars_fragment>

  void main() {
    float across = clamp(abs(vUv.x), 0.0, 1.0);
    float body = pow(1.0 - across * across, 2.0);
    // Stretches of the vein sink into the sheet.
    float surfaced = 0.35 + 0.65 * smoothstep(0.25, 0.75, fract(sin(floor(vUv.y * 6.0 + vLook.y * 17.0) * 43.1) * 917.3) * 0.5 + 0.5 * sin(vUv.y * 5.0 + vLook.y * 9.0));
    vec3 col = mix(uSilver, mix(uTissue, uPearl, 0.5), surfaced) * 0.85;
    float alpha = body * vLook.x * surfaced * vGrow * 0.6;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function createVeinMaterial() {
  return new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uGrowth: { value: 1 },
        uTissue: hexUniform('#CFC6EC'),
        uPearl: hexUniform('#F2ECF4'),
        uSilver: hexUniform('#AFBDEB'),
      },
    ]),
    vertexShader: VEIN_VERTEX,
    fragmentShader: VEIN_FRAGMENT,
  })
}

/**
 * The transition strands (branching.js): fibres of the membranes' own
 * substance drawn out thin. Translucent like the film, thicker-looking where
 * the surface turns away (so a fibre reads as a fine hollow filament, not a
 * line), faintly striated along its length, lit by the scene's light.
 * Pale lilac to silver-blue; no glow. Blended, never added.
 */
const TENDRIL_VERTEX = /* glsl */ `
  attribute vec2 aBirth;
  attribute vec4 aLook;

  uniform float uGrowth;

  varying vec2 vUv;
  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;
  varying vec3 vNormal;

  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vGrow = smoothstep(aBirth.x, aBirth.x + aBirth.y, uGrowth);
    vLook = aLook;
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const TENDRIL_FRAGMENT = /* glsl */ `
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uSkyAmbient;
  uniform vec3 uGroundAmbient;
  uniform vec3 uTissue;
  uniform vec3 uPearl;
  uniform vec3 uSilver;
  uniform float uWaterY;

  varying vec2 vUv;
  varying vec4 vLook;
  varying float vGrow;
  varying vec3 vWorld;
  varying vec3 vNormal;

  #include <common>
  #include <fog_pars_fragment>

  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = abs(dot(n, v));
    float fres = pow(1.0 - facing, 1.5);
    float wrap = dot(n, uLightDir) * 0.5 + 0.5;
    vec3 ambient = mix(uGroundAmbient, uSkyAmbient, n.y * 0.5 + 0.5);
    float spec = pow(max(dot(n, normalize(uLightDir + v)), 0.0), 30.0);
    // Faint fibres along the strand.
    float fibre = 0.85 + 0.15 * sin(vUv.y * 6.2832 * 3.0 + vLook.y * 5.0 + sin(vUv.x * 9.0) * 1.5);
    vec3 colour = mix(uTissue, uSilver, 0.35 + 0.4 * fres);
    // Some light held in it, as in the membranes, so it does not go dark
    // against the ground.
    vec3 col = colour * (ambient * 0.9 + uLightColor * wrap * 0.7) * fibre + colour * 0.16;
    // Brighter toward its outline, as a membrane is: a strand is all edge.
    col += uPearl * ((0.07 + 0.2 * fres) * fibre + 0.18 * spec);
    float alpha = (0.45 + 0.4 * fres) * vLook.z * vGrow * fibre;
    float under = smoothstep(-0.02, 0.2, uWaterY - vWorld.y);
    alpha *= 1.0 - 0.6 * under;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function createTendrilMaterial() {
  return new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uGrowth: { value: 1 },
        uWaterY: { value: 0 },
        uTissue: hexUniform('#CFC6EC'),
        uPearl: hexUniform('#F2ECF4'),
        uSilver: hexUniform('#AFBDEB'),
        ...SCENE_LIGHT,
      },
    ]),
    vertexShader: TENDRIL_VERTEX,
    fragmentShader: TENDRIL_FRAGMENT,
  })
}
