import * as THREE from 'three'

/**
 * C01, revised (docs/52-core-armature.md): the armature's materials (lib/armature.js), three families in one
 * language, the Habitat's (AESTHETIC_LANGUAGE.md): lavender, lilac, misty blue and pearl, a restrained warm
 * iridescence only at grazing angles, frosted rather than glossy, no white highlight.
 *   - bands: the connecting tissue's optics lifted into the air. Clear face on in their thin middles, a saturated
 *     lilac edge on and at their lipped edges, luminous lips, laminations along them (the layers they were laid in),
 *     faint misty-blue growth bands across them, a soft light from within where matter gathered (their nodes), the
 *     sun through them from behind
 *   - films (frills): a thin sheet, mostly clear, its optical thickness and rim at grazing angles, a thin film's
 *     colours there, and faint veins running out from where it grows
 *   - fine (threads, sprigs, beads): pearl, beads lit from within as moonstone is
 * Motion: what hangs sways slowly from where it hangs (two slow periods, so it never repeats exactly), free edges
 * flutter a little, leaning downwind; the bands are still.
 */
export const ARMATURE_LOOK = {
  pearl: '#EEEAF8',
  lavender: '#B3A9E0',
  lilac: '#C5A2E6',
  mist: '#A6BBE6',
  violet: '#8E7CCB',
  warm: '#F1D6CC',
  sun: '#E8E0F4',
  sky: '#9A92CB',
  glow: '#EEEAF8',
  lightDir: [-0.6, 0.42, -0.55],
  wind: [1, 0, 0.18],
  hangAmp: 0.05,
  flutter: 0.018,
  bend: 0.07,
}

/** The field's palette (c01field): cooler, no warmth (the Habitat's lavender, misty blue, lilac and pearl). */
export const FIELD_LOOK = {
  pearl: '#E4E6FA',
  lavender: '#ADA6E2',
  lilac: '#BBA0E6',
  mist: '#A3B8E8',
  violet: '#8676CC',
  bend: 0.16,
}

const VERTEX = /* glsl */ `
  attribute float aAlong;
  attribute float aSide;
  attribute float aThick;
  attribute float aAccum;
  attribute float aHang;
  attribute float aSway;
  attribute float aPhase;
  attribute float aAge;
  attribute float aCurv;
  varying float vCurv;
  uniform float uTime;
  uniform vec3 uWind;
  uniform float uHangAmp;
  uniform float uFlutter;
  uniform float uBend;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vAlong;
  varying float vSide;
  varying float vThick;
  varying float vAccum;
  varying float vSway;
  varying float vAge;
  varying float vHang;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    vec3 wind = normalize(uWind);
    vec3 side = normalize(cross(wind, vec3(0.0, 1.0, 0.0)));
  #if defined(SHEET) || defined(WOVEN)
    // A grown sheet is still, as old tissue is.
  #elif defined(FIELD)
    // The field moves as something old: only its free parts, bending slowly (over a minute or two), never the same
    // twice; what lies in the ground is still.
    // The phase drifts along it, so a stretch bends rather than the whole end swinging.
    float bend = aSway * aSway * uBend;
    float ph = aPhase + aAlong * 0.25;
    p.y += bend * (0.6 * sin(uTime * 0.09 + ph) + 0.4 * sin(uTime * 0.047 + ph * 1.7));
    p += wind * bend * 0.5 * sin(uTime * 0.071 + ph * 0.6) + side * bend * 0.25 * sin(uTime * 0.053 + ph * 2.1);
  #else
    float sw = 0.7 * sin(uTime * 0.55 + aPhase) + 0.3 * sin(uTime * 0.23 + aPhase * 1.7);
    float sw2 = sin(uTime * 0.37 + aPhase * 2.3);
    float hang = aHang * aHang * uHangAmp;
    p += wind * hang * (0.55 + 0.45 * sw) + side * hang * 0.45 * sw2;
    p += (wind * sw + side * 0.6 * sw2) * aSway * uFlutter;
  #endif
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vAlong = aAlong;
    vSide = aSide;
    vThick = aThick;
    vAccum = aAccum;
    vSway = aSway;
    vAge = aAge;
    vHang = aHang;
    vCurv = aCurv;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uPearl;
  uniform vec3 uLavender;
  uniform vec3 uLilac;
  uniform vec3 uMist;
  uniform vec3 uViolet;
  uniform vec3 uWarm;
  uniform vec3 uSun;
  uniform vec3 uSky;
  uniform vec3 uGlow;
  uniform vec3 uLightDir;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vAlong;
  varying float vSide;
  varying float vThick;
  varying float vAccum;
  varying float vSway;
  varying float vAge;
  varying float vHang;
  varying float vCurv;
  #include <common>
  #include <fog_pars_fragment>

  float hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm2(vec2 p) {
    return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.13 + 7.1) + 0.15 * vnoise(p * 4.37 + 2.9);
  }

  // A 3D value noise (for matter held within a film's optical thickness).
  float hash3(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
               mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), u.x), u.y), u.z);
  }

  // Cells (Worley: nearest and second nearest), for the woven films' held matter.
  vec2 cells2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float b1 = 8.0;
    float b2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 r = o + vec2(hash2(i + o), hash2(i + o + 17.31)) - f;
        float d = dot(r, r);
        if (d < b1) {
          b2 = b1;
          b1 = d;
        } else if (d < b2) {
          b2 = d;
        }
      }
    }
    return vec2(sqrt(b1), sqrt(b2));
  }

  // A thin film's colours: lilac, misty blue and a little warmth, by angle.
  vec3 film(float x) {
    vec3 a = mix(uLilac, uMist, 0.5 + 0.5 * sin(x * 6.0));
    return mix(a, uWarm, 0.2 + 0.2 * sin(x * 9.0 + 1.7));
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    if (!gl_FrontFacing) N = -N;
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float rim = 1.0 - ndv;
    vec3 L = normalize(uLightDir);
    float wrap = 0.5 + 0.5 * dot(N, L);
    float back = pow(max(dot(-V, L), 0.0), 3.0);
    vec3 H = normalize(L + V);
    float sheen = pow(max(dot(N, H), 0.0), 40.0);
    vec3 col;
    float alpha;
    vec3 wAdd = vec3(0.0);
  #if defined(BAND)
    // A band: old (low) parts dense, a lilac mineral; young (high) parts thin and nearly clear face on. Its optical
    // thickness shows edge on and at its lips as a saturated lilac. Its history is in what it gathered: irregular
    // inclusions of pearl matter in the tissue (with a faint warm sheen), not stripes.
    float lipE = smoothstep(0.7, 0.98, abs(vSide));
    vec2 q = vec2(vAlong * 1.25, vSide * 0.55 + vAlong * 0.18);
    float inc = smoothstep(0.52, 0.78, fbm2(q * 1.6));
    float dens = mix(0.6, 0.1, vAge);
    float edge = clamp(max(pow(rim, 1.6), lipE * 0.85), 0.0, 1.0);
    float optic = clamp(edge + dens * 0.45 + inc * (0.3 + 0.25 * (1.0 - vAge)), 0.0, 1.0);
    vec3 body = mix(mix(uLavender, uLilac, 0.25), mix(uLilac, uViolet, 0.35), clamp(edge + dens * 0.5, 0.0, 1.0));
    body = mix(body, uMist, 0.3 * vnoise(vec2(vAlong * 0.7, 3.0)) * (1.0 - edge));
    body = mix(body, mix(uPearl, uWarm, 0.18), inc * 0.5);
    col = body * (0.66 + 0.34 * wrap);
    // Its lips lit, unevenly along it; light from within where matter gathered; the sun through its thin parts.
    col += uGlow * lipE * (0.08 + 0.16 * vnoise(vec2(vAlong * 2.2, vSide * 3.0)));
    col += uGlow * vAccum * 0.14;
    col += uSun * back * 0.3 * (1.0 - optic * 0.6);
    col = mix(col, film(rim + vAlong * 0.1), pow(rim, 3.0) * 0.3);
    col += uSun * sheen * 0.04;
    alpha = 0.12 + 0.72 * optic;
  #elif defined(FIELD)
    // The field's tissue, cool: old (lying) parts dense, a lilac-lavender mineral; young (lifted) parts clear, misty
    // blue face on; a saturated lilac to violet edge on and at its lips; pearl only where matter gathered (swellings,
    // fusions) and in irregular inclusions. No warmth, nothing white.
    float lipE = smoothstep(0.7, 0.98, abs(vSide));
    float ribE = exp(-vSide * vSide / 0.018);
    float edge = clamp(max(pow(rim, 1.5), lipE * 0.9), 0.0, 1.0);
    // Its mineral density changes along it (denser and clearer stretches), never even.
    float dens = mix(0.72, 0.24, vAge) * (0.65 + 0.7 * fbm2(vec2(vAlong * 0.45, 4.0 + vSide * 0.3)));
    vec2 q = vec2(vAlong * 1.1, vSide * 0.5 + vAlong * 0.15);
    float inc = smoothstep(0.52, 0.78, fbm2(q * 1.5)) * (0.4 + 0.6 * (1.0 - vAge));
    float grain = smoothstep(0.6, 0.85, fbm2(q * 3.7 + 9.0)) * 0.6;
    vec3 face = mix(uLavender, uMist, 0.3 + 0.4 * vnoise(vec2(vAlong * 0.5, 2.0)));
    vec3 rimc = mix(uLilac, uViolet, 0.35 + 0.35 * lipE);
    // Its rib and edges are where its optical thickness shows: a lilac line along it, lilac to violet at its lips.
    vec3 body = mix(face, rimc, clamp(edge + dens * 0.35 + ribE * 0.35, 0.0, 1.0));
    body = mix(body, uPearl, clamp(inc * 0.38 + grain * 0.15 + vAccum * 0.3, 0.0, 0.65) * (1.0 - 0.5 * edge));
    col = body * (0.58 + 0.42 * wrap);
    col += uPearl * lipE * 0.1 * (0.5 + 0.5 * vnoise(vec2(vAlong * 2.0, vSide * 3.0)));
    col += uMist * back * 0.2 * (1.0 - edge);
    col = mix(col, mix(uLilac, uMist, 0.5 + 0.5 * sin((rim + vAlong * 0.1) * 6.0)), pow(rim, 3.0) * 0.25);
    col += uSun * sheen * 0.025;
    // Clear between its rib and lips; its density is where its structure and its inclusions are, not an even cloud.
    alpha = 0.13 + 0.72 * clamp(edge * 0.95 + ribE * 0.32 + dens * 0.42 + inc * 0.38 + grain * 0.12 + vAccum * 0.25, 0.0, 1.0);
  #elif defined(SHEET)
    // A grown sheet: one continuous tissue. Its outline (vSway, a field on its vertices: below 0 outside) is broken
    // as a flake's edge is and opened unevenly, cut here smoothly, every edge with a lip catching the light just
    // inside it. Old where it began (dense, a mineral lilac), young toward its free end (thin, nearly clear, misty
    // blue face on); its veins (vThick) denser tissue; matter embedded where it is old; a few growth lines only near
    // its edges, uneven, as in nacre; its optical thickness at grazing angles.
    float e = vSway;
    if (e < 0.0) discard;
    // (A crust, vThick below 0: a patina laid on old tissue or the ground, quieter than the tissue it lies on.)
    float crust = step(vThick, -0.5);
    float lipE = (1.0 - smoothstep(0.0, 0.13, e)) * (1.0 - 0.6 * crust);
    float shade = smoothstep(0.13, 0.22, e) * (1.0 - smoothstep(0.22, 0.34, e));
    float vein = max(vThick, 0.0);
    float dens = clamp(0.08 + 0.8 * vAge * vAge + 0.7 * vein, 0.0, 1.0);
    float grow = smoothstep(0.42, 0.5, fract(e * 6.5 + 0.8 * vnoise(vec2(vAlong * 0.6, vSide * 1.7)))) * (1.0 - smoothstep(0.12, 0.45, e)) * (0.3 + 0.7 * vAge);
    float inc = smoothstep(0.58, 0.82, fbm2(vec2(vAlong * 1.2, vSide * 1.9))) * vAccum * (0.35 + 0.65 * vAge);
    vec3 face = mix(uLavender, uMist, 0.3 + 0.4 * vnoise(vec2(vAlong * 0.35, vSide * 0.8)));
    vec3 deep = mix(uLilac, uViolet, 0.45 + 0.35 * vein + 0.2 * crust);
    vec3 body = mix(face, deep, clamp(dens * 0.85 + pow(rim, 1.5) * 0.45, 0.0, 1.0));
    body = mix(body, uPearl, clamp(inc * 0.45 + grow * 0.2, 0.0, 0.5) * (1.0 - 0.6 * crust));
    col = body * (0.56 + 0.44 * wrap);
    col += uGlow * (lipE * 0.16 + vein * 0.04);
    col *= 1.0 - 0.12 * shade;
    col += uSun * back * 0.28 * (1.0 - dens * 0.55);
    col = mix(col, film(rim + vAlong * 0.04), pow(rim, 3.0) * 0.28);
    col += uSun * sheen * 0.03;
    alpha = (0.14 + 0.7 * clamp(dens * 0.62 + pow(rim, 1.6) * 0.5 + lipE * 0.65 + inc * 0.3 + grow * 0.12, 0.0, 1.0)) * (1.0 - 0.55 * crust);
  #elif defined(WOVEN)
    // A woven film (docs/57-core-woven.md), in the residents' membrane optics (formMaterial's films): little of what
    // lies behind it is hidden (its body a faint tint), and part of its light is added rather than blended over, so
    // where films overlap their light builds up as in layered tissue (premultiplied: ONE, ONE_MINUS_SRC_ALPHA). Its
    // light: at its edges (its outline, vSway, distance to its edge over its rim width, cut here; a lip never thinner
    // than about two pixels, uneven along it, falling off inward as a rolled rim does), at grazing angles and folds,
    // and within it where it is mature: matter held in it in soft clouds. Young (vAge low): nearly clear, misty
    // lavender. A layer within a body (vThick 3) has no lip and fades toward its edges: depth, not an outline.
    float e = vSway;
    if (e < 0.0) discard;
    float age = clamp(vAge, 0.0, 1.0);
    float soft = step(2.5, vThick);
    float lipW = max(0.06, 2.0 * fwidth(e));
    float lip = (1.0 - smoothstep(0.0, lipW, e)) * (1.0 - soft);
    float rolled = (1.0 - smoothstep(lipW, lipW + 0.7, e)) * (1.0 - soft);
    float lipVar = 0.5 + 0.5 * vnoise(vec2(vAlong * 1.7, vSide * 0.9 + 3.0));
    float fres = pow(rim, 2.2);
    float curve = length(fwidth(N)) / max(length(fwidth(vWorld)), 1e-4);
    // (Its curvature from the mesh where it is given (vCurv > 0), else estimated per pixel.)
    float fold = (vCurv > 0.0 ? vCurv : smoothstep(2.0, 7.0, curve)) * (1.0 - soft);
    vec2 q = vec2(vAlong * 0.55, vSide * 0.9);
    float cloud = fbm2(q + 3.7);
    float cloud2 = fbm2(q * 2.6 + 11.0);
    float held = clamp(smoothstep(0.45, 0.85, cloud) * vAccum * (0.6 + 0.6 * cloud2), 0.0, 1.0);
    float depth = clamp(age * age * (0.3 + 0.8 * cloud) + 0.1 * step(0.5, vThick) * age, 0.0, 1.0);
    float fadeIn = mix(1.0, smoothstep(0.0, 1.2, e), soft);
    vec3 face = mix(mix(uLavender, uMist, 0.35 + 0.3 * vnoise(q * 0.5 + 9.0)), uPearl, 0.2);
    vec3 deep = mix(uLilac, uViolet, 0.25 + 0.4 * depth);
    vec3 body = mix(face, deep, clamp(depth + fres * 0.3, 0.0, 1.0));
    col = body * (0.62 + 0.38 * wrap);
    col = mix(col, film(rim + vAlong * 0.05), pow(rim, 3.0) * 0.2);
    alpha = clamp(0.025 + 0.2 * depth + 0.16 * fres + 0.3 * lip * lipVar + 0.12 * fold, 0.0, 0.85) * fadeIn;
  #ifdef RESIDENT_OPTICS
    // (C01 tissue, docs/58: the residents' film optics more closely: a membrane present face on, denser where it is
    // older (toward the body it grows from), clearer toward its free ends; lit from the sky above and the ground
    // below; a wet highlight. Less of its light added, so overlaps read as layers, not as an X-ray.)
    float hemi = 0.5 + 0.5 * N.y;
    col = body * mix(0.72, 1.06, hemi) * (0.8 + 0.2 * wrap);
    float wet = pow(max(dot(N, H), 0.0), 28.0);
    col += uPearl * wet * 0.35;
    alpha = clamp((0.1 + 0.26 * age) * (0.55 + 0.75 * fres) + 0.32 * lip * lipVar + 0.1 * fold + wet * 0.2, 0.0, 0.9) * fadeIn;
  #endif
  #ifdef THICK_OPTICS
    // (C01 tissue, docs/58: its thickness optical, not modelled: vHang, metres, grown with its maturity. The view's
    // path through it (longer at grazing angles), and the matter held in it at four depths along that path (clouds,
    // seen through one another, moving against one another as the visitor moves); its rim the brighter the thicker.)
    float tv = max(vHang, 0.0);
    if (tv > 0.003) {
      float ndv2 = max(abs(dot(N, V)), 0.2);
      float path = tv / ndv2;
      float Tr = 1.0;
      vec3 Ls = vec3(0.0);
      for (int k = 0; k < 4; k++) {
        float d = (float(k) + 0.5) * 0.25 * tv;
        vec3 pk = vWorld - V * (d / ndv2);
        // (Held matter varies only slowly and gently within it: a body, not a pattern.)
        float nz = vnoise3(pk * 0.55 + 3.0);
        float cloud = smoothstep(0.25, 0.85, nz) * 0.35;
        float sig = (5.0 + 5.0 * cloud) * (0.35 + 0.65 * age);
        float a = 1.0 - exp(-sig * path * 0.25);
        vec3 cc = mix(mix(uLilac, uLavender, 0.45), mix(uLilac, uViolet, 0.25), float(k) / 3.0 * age);
        cc = mix(cc, mix(uPearl, uLilac, 0.4), cloud);
        Ls += Tr * a * cc;
        Tr *= 1.0 - a;
      }
      float thick = smoothstep(0.01, 0.1, tv);
      vec3 slab = Ls / max(1.0 - Tr, 1e-3);
      col = mix(col, slab * (0.8 + 0.25 * hemi) + uPearl * wet * 0.3, thick * 0.85);
      alpha = mix(alpha, clamp(1.0 - Tr + 0.3 * fres + 0.35 * lip * lipVar + wet * 0.2, 0.0, 0.92), thick);
      wAdd += uGlow * fres * thick * 0.015;
    }
  #endif
    // (Linear, and small: it is added after the output encoding, layer on layer.)
    wAdd = mix(uLavender, uLilac, age) * (0.004 + 0.011 * age) * fadeIn;
  #ifdef RESIDENT_OPTICS
    wAdd *= 0.5;
  #endif
    wAdd += mix(uMist, uPearl, 0.5) * fres * (0.018 + 0.045 * back) * (0.6 + 0.4 * age);
  #ifdef RESIDENT_OPTICS
    wAdd += uGlow * ((lip * 0.035 + rolled * 0.004) * lipVar + fold * 0.01);
  #else
    wAdd += uGlow * ((lip * 0.065 + rolled * 0.01) * lipVar + fold * 0.018);
  #endif
    wAdd += mix(uLilac, uPearl, 0.45) * held * 0.02 * fadeIn;
    wAdd += uSun * sheen * 0.004;
  #elif defined(FILM)
    // A thin sheet: clear face on; its thickness, a thin film's colours and its rim at grazing angles.
    // A lamina: lilac and misty blue in its sheet, pearl only at its lipped edge and in its fine veins.
    float veins = smoothstep(0.86, 1.0, abs(sin(vAlong * 38.0))) * 0.25;
    float lipL = smoothstep(0.84, 1.0, vSway);
    col = mix(mix(uLavender, uLilac, 0.55), uMist, 0.4 * (0.5 + 0.5 * sin(vAlong * 3.0 + vSway * 2.0)));
    col = mix(col, film(rim * 1.6 + vAlong * 2.0), 0.2 + 0.3 * rim);
    col *= 0.7 + 0.3 * wrap;
    col += uSun * back * 0.18;
    col += uGlow * (veins * (0.4 + 0.4 * vAccum) + lipL * 0.16);
    col += uSun * sheen * 0.03;
    // (A refined shell's inner layers carry more density, vThick above 0.05; the fans' is 0.004.)
    float dense = smoothstep(0.05, 0.4, vThick);
    col = mix(col, mix(uLilac, uViolet, 0.35), dense * 0.35);
    alpha = 0.1 + 0.3 * rim + 0.16 * lipL + veins * 0.1 + dense * 0.22;
  #else
    // Threads, sprigs and beads: pearl, beads lit from within.
    col = mix(mix(uPearl, uLilac, 0.45), uMist, 0.2 + 0.3 * rim);
    col *= 0.75 + 0.25 * wrap;
    col += uGlow * vAccum * 0.14 * ndv;
    col = mix(col, film(rim * 2.0 + vAlong), pow(rim, 2.0) * 0.3);
    col += uSun * back * 0.18;
    alpha = 0.42 + 0.3 * rim;
  #endif
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  #if defined(WOVEN)
    // (Premultiplied: what it blends over, and its added light, tone-mapped and fading with the fog on its own.)
    vec3 add = wAdd;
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
  #endif
  }
`

const color = (hex) => ({ value: new THREE.Color(hex) })

/** One family's material: `kind` is 'band', 'field', 'film' or 'fine'. */
export function createArmatureMaterial(kind, look = {}, { residentOptics = false, thickOptics = false } = {}) {
  const Lk = { ...ARMATURE_LOOK, ...(kind === 'field' ? FIELD_LOOK : {}) }
  for (const [k, v] of Object.entries(look ?? {})) if (v !== undefined && v !== null) Lk[k] = v
  return new THREE.ShaderMaterial({
    defines: kind === 'band' ? { BAND: '' } : kind === 'field' ? { FIELD: '' } : kind === 'film' ? { FILM: '' } : kind === 'sheet' ? { SHEET: '' } : kind === 'woven' ? { WOVEN: '', ...(residentOptics || thickOptics ? { RESIDENT_OPTICS: '' } : {}), ...(thickOptics ? { THICK_OPTICS: '' } : {}) } : {},
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector3(...Lk.wind) },
      uHangAmp: { value: Lk.hangAmp },
      uFlutter: { value: Lk.flutter },
      uBend: { value: Lk.bend },
      uPearl: color(Lk.pearl),
      uLavender: color(Lk.lavender),
      uLilac: color(Lk.lilac),
      uMist: color(Lk.mist),
      uViolet: color(Lk.violet),
      uWarm: color(Lk.warm),
      uSun: color(Lk.sun),
      uSky: color(Lk.sky),
      uGlow: color(Lk.glow),
      uLightDir: { value: new THREE.Vector3(...Lk.lightDir).normalize() },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    fog: true,
    transparent: true,
    premultipliedAlpha: kind === 'woven',
    depthWrite: false,
    side: kind === 'band' || kind === 'field' ? THREE.FrontSide : THREE.DoubleSide,
  })
}
