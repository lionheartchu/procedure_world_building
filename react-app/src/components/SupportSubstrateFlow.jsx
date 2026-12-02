import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Study 45g (`look: 'substrate'`, M5B7; docs/45-demand-supply-recovery.md §13): M5B6's amber flowing through clear
 * tissue, with the tissue's geometry rebuilt so it lies in the ground and runs on as tissue does, and the matter given
 * structure that holds at a visitor's distance.
 *
 * Geometry. M5B6 drew one strip along the whole route, its cross-sections set square to the direction found ±4 cm
 * about each point of the route's polylines (lib/support.js: samples about 0.2 m apart, turning up to 15° at each),
 * so its edges kinked at every sample, and at a hub, where a root meets a strand or another root, it turned on the
 * spot: for colony 6's #2 → #3 the route turns back 156° there, and the strip folded into a wedge with a cut end.
 * Here:
 *   - each segment of the route (a root, a strand) is drawn on its own, along a smooth curve through its samples (a
 *     Catmull-Rom spline, within millimetres of the route; the matter's place on it is its place on the route);
 *   - where segments meet at a hub, each runs a little past it and closes there in a rounded end, and the tissue is
 *     fuller round the hub: the branches join in a node, as roots in a knot, and the matter goes in by one and out
 *     by the other. No detour is drawn and nothing is moved off the route;
 *   - across, it is a dome on the ground's own slope there (found either side), sunk by a depth that changes along
 *     it, so in places only a low, wide arc shows and in others it stands a little fuller;
 *   - its width and its height change along it, in places that stay where they are.
 *
 * The tissue is clear, as M5B6's (a thin rim where the eye looks along it, the sky's light in a few streaks on its
 * folds, one clear inner membrane), shown faintly a long way round a transfer and stretched where the matter is. Near
 * the ground its skin takes the ground's tint and grain, and the ground beside it is shaded on the side away from the
 * light and lit on the side toward it, as ground is that rises a little over something lying in it.
 *
 * The matter, drawn as a volume in it (each fragment of the skin marches the eye's ray to the dome or the ground):
 *   - two streams that wander differently, crossing and parting: a narrower, denser core, honey-gold to deep amber,
 *     low in the band, and a wider, lighter veil, champagne, above it, faster;
 *   - pockets along it, carried with the flow: denser places joined by thinner ones;
 *   - densest and narrowest just behind its ragged, layered front, spreading wider and thinner behind into a long
 *     trail;
 *   - fine marbling and strands in each, and a few dark inclusions in the core;
 *   - light as M5B6's: absorbed per channel (gently), given back as its own colour, less where it is thick.
 *
 * It leaves the donor's root as the simulation sends it, and at the simulation's arrival its front stays at the
 * receiver's foot, what is behind drawing together there and being taken over `absorb` s. How much shows is the
 * parcel's matter. Nothing here is read by the simulation, and nothing here says the receiver has recovered.
 */
export const SUBSTRATE = {
  /** The stretch shown (m): behind the matter's front, and ahead of it. */
  back: 4.0,
  ahead: 1.2,
  /** Up to this many segments of a route drawn at once (each its own strip), each in `rings` rings and `across` across. */
  pieces: 3,
  rings: 60,
  across: 22,
  /** Its half width where relaxed and how much the matter widens it (m, for `ref`, by the cube root). */
  wide: 0.12,
  wideSwell: 0.035,
  /** How far it stands above the ground (m): relaxed, and how much the matter raises it; how deep it lies below. */
  crest: 0.016,
  crestVary: 0.016,
  crestSwell: 0.042,
  sink: 0.018,
  sinkVary: 0.034,
  /** At a hub: how much fuller it is there, how far round that reaches, and how far each segment runs past it (m). */
  node: 0.45,
  nodeReach: 0.28,
  cap: 0.14,
  /** Beside it, the ground it lies in (m). */
  skirt: 0.14,
  /**
   * Where segments meet (M5B8): how far either side of a hub each counts half, so where they lie over each other the
   * tissue and the matter are seen once (0: not); and whether a segment's end past the hub sinks into the ground
   * (rather than narrowing to a rounded end).
   */
  junctionReach: 0,
  capSink: false,
  /** Its skin's light: the sky's in streaks on its folds (relaxed, stretched), and its rim. */
  spec: [0.04, 0.22],
  rim: 0.28,
  /** The matter's concentrations behind its front: how thin between them, and how sharply they are bounded; how much wider they are. */
  pocketFloor: 0.18,
  pocketEdges: [0.38, 0.68],
  lobes: 0.5,
  /** Where in its height its core and its veil lie (fractions of its crest: the core up to [a, b]; the veil from [a, b] to [c, d]). */
  coreBand: [0.5, 0.72],
  veilBand: [0.28, 0.45, 0.8, 0.97],
  /** Its body's length behind its front (m, e-folding); a finer octave in its concentrations; its veil's least, and its weight. */
  bodyLength: 0.5,
  pocketDetail: 0,
  veilFloor: 0.3,
  veilWeight: 1,
  /** How much the tissue shows by how much matter passes (0: not; 1: by the square root of its share, at least `rouseLeast`). */
  rouseByMatter: 0,
  rouseLeast: 0.35,
  ref: 0.026,
  /** How fast its pattern moves through it, faster than its front (m/s). */
  flow: 0.2,
  gather: 2.2,
  absorb: 3.2,
  steps: 22,
  absorption: [0.85, 1.35, 2.6],
  density: 28,
  tissue: 18,
  champagne: '#E9C07E',
  honey: '#D99A3E',
  deep: '#A8581A',
  inclusion: '#5A3018',
  pearl: '#EEE8FA',
  lilac: '#C8B8E8',
  ground: '#A79DD6',
  most: 4,
}

/**
 * Study 45h (M5B8; docs/45-demand-supply-recovery.md §14): M5B7 refined. At a hub the tissue no longer swells into a
 * node: each segment's end sinks into the ground past it, and near it each counts half, so where the two lie over each
 * other the tissue and the matter are seen once and the matter passes through rather than gathering. Behind its leading
 * mass the matter's concentrations have clear intervals between them; its deep core and its pale veil lie apart in its
 * height; its skin's light is quieter.
 */
export const SUBSTRATE8 = {
  ...SUBSTRATE,
  node: 0,
  cap: 0.07,
  capSink: true,
  junctionReach: 0.45,
  spec: [0.015, 0.08],
  rim: 0.12,
  crestSwell: 0.05,
  pocketFloor: 0.04,
  pocketEdges: [0.42, 0.62],
  lobes: 0.8,
  coreBand: [0.4, 0.56],
  veilBand: [0.42, 0.56, 0.86, 0.99],
  bodyLength: 0.85,
  pocketDetail: 0.35,
  veilFloor: 0.6,
  veilWeight: 1.5,
  rouseByMatter: 1,
}

/**
 * B01/B02 revised (`look: 'filament'`, /habitat/b01b; docs/47-b-transmission-audit.md §8): the champagne filament.
 * M5B8's renderer kept (its route, its elongated, directional flow, its event bindings) and redrawn as an optical
 * passage of matter through the tissue rather than a body of liquid (b01's nacre read as a milky crawling mass):
 *   - slender and close to the route: no swelling at its head, no tube; a soft tapered leading edge (`leadTaper`, m), an
 *     even body as long as the matter is large (`bodyRef` m for the reference gift, by `bodyExp`: longer, not
 *     thicker), and a trail that resolves gradually behind it (`trail`, m);
 *   - a restrained champagne-pearl at its centre, its outer parts mauve and dusty violet: a small warm accent in the
 *     cool world, without M5B6–8's orange, glow and broad halo; its fine strands and glints quieter (no speed lines);
 *   - nothing moves ahead of the matter: its inner pattern drifts with it (`flow`), and the tissue shows only a little
 *     way ahead of its tip (`ahead`);
 *   - arriving, it settles and spreads into the ground at the receiver's foot in the residue's own colours, as matter
 *     laid there (shared residue, A02's), not drawn into the receiver.
 */
export const FILAMENT = {
  ...SUBSTRATE8,
  look: 'filament',
  ahead: 0.25,
  back: 4.0,
  leadTaper: 0.35,
  bodyRef: 0.9,
  bodyExp: 0.5,
  trail: 1.6,
  flow: 0.02,
  wide: 0.075,
  wideSwell: 0.012,
  crest: 0.013,
  crestVary: 0.01,
  crestSwell: 0.016,
  headWide: 0,
  trailSpread: 0.3,
  strandBase: 0.42,
  strandGain: 0.38,
  glints: 0.3,
  /**
   * Its own light against how much it darkens what lies behind it. (Pale colours drawn with M5B8's balance read as a
   * dark olive streak: its light too weak for how much it absorbed. A filament is mostly its light.)
   */
  glow: 1.5,
  opacity: 0.45,
  veins: 0.35,
  halo: 0.02,
  absorb: 3.0,
  poolWide: 1.1,
  poolFlat: 0.6,
  absorption: [0.95, 1.05, 1.3],
  // Warm pearl where thin, champagne, a deeper champagne where densest (a step warmer than the references' #E8DCC9 and
  // #D8C1B0, which at its brightness read white; far from M5B8's honey); its veil pearlescent mauve (#BDA6BC); its
  // inclusions and its settling dusty violet (#82729F).
  champagne: '#EAD5BD',
  honey: '#DDB89C',
  deep: '#C79C88',
  inclusion: '#82729F',
  pearl: '#EADFCC',
  lilac: '#BDA6BC',
}

/**
 * B01 optical exploration (2026-11-26; docs/47-b-transmission-audit.md §9): B as optically active matter, the most
 * concentrated of the world's material states, travelling through the tissue with its own optical life. Three
 * materials, one layered shader (opticFragmentFor), on e01t's transmission (its route, amount, timing, departure and
 * arrival):
 *   - its body absorbs by thickness, per channel (`sigma`): thin edges pass more light and other colours than its
 *     thick core, as glass and amber do;
 *   - inside it, structure carried with the matter (never running ahead of it): fine continuous highlights (caustic
 *     lines, the bright iso-lines of a warped field), and per material darker chromatic regions, thin-film marbling or
 *     opal flakes;
 *   - its surface: a glass's Fresnel reflection of the sky, sharp concentrated highlights, and a reflected colour of its
 *     own that turns with the angle it is seen at (dichroic);
 *   - as heavy as M5B8's (no thinned filament), with a tapered tip, a body as long as the matter is large, and a trail;
 *     arriving, it settles into the ground in the residue's colours, as the filament.
 */
const OPTIC_BASE = {
  ...SUBSTRATE8,
  ahead: 0.25,
  leadTaper: 0.3,
  bodyRef: 1.0,
  bodyExp: 0.5,
  trail: 1.3,
  wide: 0.11,
  wideSwell: 0.02,
  crest: 0.02,
  crestVary: 0.012,
  crestSwell: 0.03,
  poolWide: 1.0,
  poolFlat: 0.6,
  absorb: 3.0,
  steps: 22,
  density: 24,
  inclusion: '#82729F',
}

/** A, Chromatic Amber: M5B6–8's amber recovered and deepened: champagne to peach to a restrained amber by thickness, garnet shadows, honey caustics, violet at its rim. */
export const OPTIC_AMBER = {
  ...OPTIC_BASE,
  look: 'optic',
  optic: 'amber',
  c1: '#F7E2CC',
  c2: '#F6C2A2',
  c3: '#E8A46C',
  c4: '#74365A',
  c5: '#A890E8',
  hi: '#FFF4E4',
  // (Its light is its thin colour; its absorption, flatter than a true amber's, warms it with depth only to apricot:
  // a light champagne body that deepens, never orange-red.)
  sigma: [0.75, 0.92, 1.15],
  emit: 1.1,
  caustics: 1.0,
  tint: 0.35,
  shadow: 0.55,
}

/** B, Spectral Glass (the preferred direction): a dichroic glass, lavender to rose to blue-violet as it thickens, warm reflections at grazing angles, organic thin-film marbling and internal reflection lines within. */
export const OPTIC_GLASS = {
  ...OPTIC_BASE,
  look: 'optic',
  optic: 'glass',
  c1: '#CDBEF7',
  c2: '#C98AD0',
  c3: '#F391B6',
  c4: '#6A66EE',
  c5: '#FFC994',
  hi: '#FFF6FF',
  // Two glasses, one inside the other: an outer rose glass (passes red, then blue) and a blue-violet core.
  sigma: [0.3, 1.2, 0.75],
  sigmaCore: [1.5, 1.0, 0.15],
  density: 12,
  emit: 1.0,
  caustics: 1.3,
  film: 1.35,
  tint: 1.0,
}

/** C, Violet Opal: a deep indigo-violet body with spectral flakes inside it that light as the angle comes right, a glossy surface and a bright rim. */
export const OPTIC_OPAL = {
  ...OPTIC_BASE,
  look: 'optic',
  optic: 'opal',
  c1: '#3F2A92',
  c2: '#6446C4',
  c3: '#A994F2',
  c4: '#241A5E',
  c5: '#ECE6FF',
  hi: '#FFFFFF',
  // (Nearly grey absorption: its depth stays violet; a coloured one turned it blue.)
  sigma: [1.1, 1.2, 0.95],
  emit: 1.0,
  caustics: 0.35,
  flakes: 1.0,
  tint: 0.5,
}

/**
 * B01's final candidate, Mineral Iridescence (2026-11-26, after the review of A, B and C): A's readability with C's
 * internal optical complexity, and B's layering in part. A flowing, translucent mineral medium, between smoky quartz,
 * layered glass and crystal opal. A clear smoky-violet glass holds flowing sheets of muted champagne and ivory light,
 * with dark smoky pockets in its depth, a few warm threads suspended in it, and soft flashes of lavender, ice blue,
 * rose or champagne that come with the angle. Its colour comes from that structure, not from a gradient of its depth.
 */
export const OPTIC_MINERAL = {
  ...OPTIC_BASE,
  look: 'optic',
  optic: 'mineral',
  c1: '#D9B07A',
  c2: '#EDD7B0',
  c3: '#B9B0D6',
  c4: '#5A5070',
  c5: '#F3D6A2',
  hi: '#FFF8EC',
  // (A clear glass, smoky violet: it passes blue, then red. Its warmth is the light held inside it, not its own colour.)
  sigma: [0.6, 0.68, 0.48],
  density: 24,
  emit: 1.0,
  caustics: 1.0,
  flakes: 1.0,
  tint: 0.6,
}

/**
 * F′ (2026-11-27, after b01g was rejected): F (OPTIC_MINERAL) with two corrections only, everything else as F.
 *   - Its dark regions, unchanged in where and how sharply they lie, are translucent coloured inclusions (smoky violet
 *     to mauve, lit a little from within, passing blue-violet) instead of near-black: absorbing about twice their
 *     emission's worth and unlit, under bright shells, they read as holes.
 *   - Its highlights keep their shape, sharpness and movement but not their overexposure: the main specular lobe at
 *     less than half (1.7 → 0.8), and the brightest light compressed above a knee, keeping its hue, instead of
 *     clipping to white (its veils clipped there too). Nothing below the knee changes.
 */
export const OPTIC_MINERAL_R = {
  ...OPTIC_MINERAL,
  inclusions: ['#8A74B0', '#A47C9E'],
  // (Lighter still than the first correction: seen along it, where a ray crosses an inclusion's length, it still
  // settled dark enough to read as an eye.)
  inclusionSigma: [0.3, 0.45, 0.12],
  inclusionGlow: 1.0,
  specGain: 0.8,
  shoulder: 0.78,
}

/**
 * F″ (2026-11-27, after F′ was accepted as the provisional baseline): F′ (OPTIC_MINERAL_R) with a final refinement of
 * its scale and its broadest light, everything else as F′.
 *   - Its internal structures are about a fifth smaller, and slimmer: its field's frequencies are raised 12% along the
 *     flow, 38% across it and 33% in height. So its inclusions are elongated along the flow (along/across about 3.2
 *     against 2.6) rather than large ovals, eye-like. Its angle-lit flashes keep their scale and number (made finer,
 *     they would glitter).
 *   - Its broadest light, its body's (thick veils), is compressed toward a ceiling below white (0.66 → 0.88), and its
 *     broad specular lobe is halved. Its small, sharp highlights are added on top as in F′, so they stay brighter than
 *     the body around them.
 */
export const OPTIC_MINERAL_R2 = {
  ...OPTIC_MINERAL_R,
  structureScale: [1.12, 1.38, 1.33],
  bodyShoulder: [0.66, 0.88],
  broadSpec: 0.05,
}

/**
 * B02b: F″ (b01i) born at its full density. Its matter's share no longer rises from nothing over its first second
 * (`gather`), which drew it leaving the foot as a pale, structureless patch; only its width still grows as it comes
 * out of the root. Its material, structure and the rest of its way are F″'s.
 */
export const OPTIC_MINERAL_R2_EMERGE = { ...OPTIC_MINERAL_R2, birth: 'emerge', emergeLen: 0.6, emergeMin: 0.15 }

/**
 * B03b: b02f's matter (F″, born at full density) without the skin that travelled with it: the matter alone, inside the
 * living tissue that carries it (LivingTissue). Its small highlights kept, quieter.
 */
export const OPTIC_MINERAL_R2_TISSUE = { ...OPTIC_MINERAL_R2_EMERGE, skinScale: 0, specScale: 0.55 }
/** B03b-5: b01i's matter carried in the substrate vein, its lit core continuous (see `coreContinuity` in the mineral
 * structure); otherwise as OPTIC_MINERAL_R2_TISSUE. */
export const OPTIC_MINERAL_R2_VEIN = { ...OPTIC_MINERAL_R2_TISSUE, coreContinuity: 1 }

/**
 * B01's final synthesis, Opalescent Mineral Flow (2026-11-27, after A and F were reviewed in the Habitat: A readable
 * but oily and heavy, F refined but with hole-like inclusions and too little colour at walking distance). A continuous,
 * translucent body with soft light from within: its colour drifts through muted peach, champagne and pale lotus,
 * warmer toward its core and pearl toward its skin, its depth only a gentle change of density and colour (no cavities).
 * Moonstone's sheen floats inside it, from internal layers that turn the sky's light toward the eye. A few small
 * spectral accents (cool blue, pale rose, lavender) come with the angle, and its surface is restrained.
 */
export const OPTIC_OPALESCENT = {
  ...OPTIC_BASE,
  look: 'optic',
  optic: 'opalescent',
  c1: '#E8CDB4',
  c2: '#E0AA94',
  c3: '#B8A0B7',
  c4: '#91839F',
  c5: '#C5CBE8',
  hi: '#F0E7EB',
  // (A little more absorbing in red: its depth turns a light pink-peach rather than clipping to orange or white.)
  sigma: [0.9, 0.86, 0.8],
  density: 20,
  emit: 1.0,
  caustics: 1.0,
  flakes: 1.0,
  tint: 0.3,
}

/**
 * B01/B02 (`look: 'nacre'`, /habitat/b01; docs/47-b-transmission-audit.md): the matter as liquid nacre within living
 * tissue, after mother-of-pearl (a restrained, angle-dependent silver-lavender sheen and soft optical transitions) and
 * chalcedony (translucent depth, density, cohesion). Not a light of its own: the sky's light scattered in it, pale where
 * it is thin and violet in its depth, absorbed as it thickens, fogged as everything else is. No amber.
 *   - The tissue carries it: a length of the root's tissue fills with it, as long as it has matter (`fill`, m for the
 *     reference gift, by `fillExp`), with a coherent, rounded leading edge and nothing drawn ahead of it; behind it the
 *     tissue clears slowly (`clear`, m).
 *   - Its inner clouding goes with it (nothing in it moves faster than it does), and is broad: no fibres, no bars.
 *   - The tissue lies lower and further in the ground than M5B8's: a lens just under the ground's skin.
 * Its route, its speed and its arrival are the simulation's, as M5B8's.
 */
export const NACRE = {
  ...SUBSTRATE8,
  look: 'nacre',
  ahead: 0.16,
  fill: 1.0,
  fillExp: 0.6,
  clear: 1.4,
  wide: 0.11,
  wideSwell: 0.03,
  crest: 0.01,
  crestVary: 0.01,
  crestSwell: 0.045,
  sink: 0.03,
  sinkVary: 0.03,
  gather: 1.0,
  absorb: 2.6,
  steps: 20,
  spec: [0.02, 0.07],
  rim: 0.1,
  density: 22,
  /** Per channel: red and green a little more than blue, so its depth reads violet. */
  absorption: [1.2, 1.08, 0.72],
  /**
   * How much of the sky's light it gives back (of its body colour), and its sheen at grazing angles. (At the ground's
   * own lavender it vanished into the ground: it is milkier and paler than the ground, as nacre is, and violet only in
   * its depth.)
   */
  scatter: 0.9,
  sheen: 0.34,
  /** How much of it stays in the tissue behind it as it clears. */
  trace: 0.07,
  pearl: '#ECE8F6',
  lilac: '#C9BFE8',
  violet: '#7E73B6',
  blush: '#F0DCE8',
  mint: '#DDEDEA',
}

const seen = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)
const f = (x) => x.toFixed(4)
const v3 = (h) => `vec3(${[1, 3, 5].map((i) => f(parseInt(h.slice(i, i + 2), 16) / 255)).join(', ')})`

const NOISE = /* glsl */ `
  float sq(float x) {
    return x * x;
  }
  float h3(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 q = fract(x);
    q = q * q * (3.0 - 2.0 * q);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), q.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), q.x), q.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), q.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), q.x), q.y), q.z);
  }
`

const VERTEX = /* glsl */ `
  attribute float aS;    // along the route from its start (m): where on the ground this is
  attribute float aU;    // from the matter's front (m; ahead positive; drawn together at an arrival)
  attribute vec2 aCross; // across (m, toward its side) and up (m, above the ground there)
  attribute vec3 aSize;  // its dome's half width and full height, and how deep its base lies (m)
  attribute vec3 aDir;   // the route's way here (x, z), and the ground's slope across it
  attribute vec4 aLook;  // seed, matter (its share of the reference), shown, drawn together (1 none)
  attribute vec4 aMeta;  // 1 on the ground beside it; its weight where two segments overlap at a hub: all of it, its tissue, its matter
  attribute vec2 aFill;  // (B01's nacre) its filled length (m), and nothing yet
  attribute float aBirth; // (B02b) how far it has come out of its root (0 leaving .. 1 out: its lead its full length)
  varying vec2 vFill;
  varying float vBirth;
  #include <fog_pars_vertex>
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec3 vSize;
  varying vec3 vDir;
  varying vec4 vLook;
  varying vec4 vMeta;
  void main() {
    vN = normal;
    vW = position;
    vS = aS;
    vU = aU;
    vCross = aCross;
    vSize = aSize;
    vDir = aDir;
    vLook = aLook;
    vMeta = aMeta;
    vFill = aFill;
    vBirth = aBirth;
    #ifdef USE_FOG
    vFogDepth = -(viewMatrix * vec4(position, 1.0)).z;
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`

const fragmentFor = (A) => /* glsl */ `
  ${NOISE}
  uniform float uTime;
  uniform vec3 uChampagne;
  uniform vec3 uHoney;
  uniform vec3 uDeep;
  uniform vec3 uInclusion;
  uniform vec3 uPearl;
  uniform vec3 uLilac;
  uniform vec3 uGround;
  uniform vec3 uAbsorb;
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec3 vSize;
  varying vec3 vDir;
  varying vec4 vLook;
  varying vec4 vMeta;
  varying vec2 vFill;

  // The tissue shown: faintly, a long way round the matter. (The filament: hardly ahead of its tip.)
  float present(float u) {
    return u > 0.0 ? exp(-sq(u / ${A.look === 'filament' ? '0.2' : '0.9'})) : 0.3 + 0.7 * exp(-sq(u / 1.6));
  }
  // How stretched it is: where the matter is.
  float stretched(float u) {
    return u > 0.0 ? exp(-sq(u / 0.3)) : exp(-sq(u / 0.9));
  }
  // The matter along it: a ragged leading edge, fullest a little behind it, thinning behind (its body); and a long
  // trail beyond, given apart (its trail, broken into patches where it is drawn).
  ${A.look === 'filament' ? `
  // (The filament: a soft tapered tip, an even body as long as its matter, a trail resolving behind it.)
  float body(float u) {
    float lead = smoothstep(0.06, -${f(A.leadTaper)}, u);
    float d = min(u + ${f(A.leadTaper)}, 0.0);
    return lead * exp(-sq(d / max(vFill.x, 0.2)));
  }
  float trail(float u) {
    float d = min(u + ${f(A.leadTaper)} + max(vFill.x, 0.2), 0.0);
    return smoothstep(0.06, -${f(A.leadTaper)}, u) * exp(-sq(d / ${f(A.trail)}));
  }` : `
  float body(float u) {
    float lead = smoothstep(0.22, -0.1, u);
    float d = min(u + 0.25, 0.0);
    return lead * exp(-sq(d / ${f(A.bodyLength)}));
  }
  float trail(float u) {
    float d = min(u + 0.3, 0.0);
    return smoothstep(0.22, -0.1, u) * exp(-sq(d / 1.9));
  }`}
  float along(float u) {
    return 0.8 * body(u) + 0.2 * trail(u);
  }

  void main() {
    float shown = vLook.z * vMeta.y;
    vec3 T = normalize(vec3(vDir.x, 0.0, vDir.y));
    vec3 S = vec3(T.z, 0.0, -T.x);
    vec3 L = normalize(vec3(0.35, 1.0, 0.25));
    // Beside it, on the ground: the ground rising a little over it, lit on the side toward the light and shaded on
    // the other, and a little of the matter's warmth round it.
    if (vMeta.x > 0.5) {
      float e = clamp((abs(vCross.x) - vSize.x) / ${f(A.skirt)}, 0.0, 1.0);
      float k = sq(1.0 - e);
      float toward = sign(vCross.x) * dot(S, L);
      float pr = present(vU);
      float lit = max(0.0, toward) * k * 0.07 * pr;
      float shade = max(0.0, -toward) * k * 0.12 * pr + sq(1.0 - clamp(e * 3.0, 0.0, 1.0)) * 0.05 * pr;
      float warm = along(vU) * min(vLook.y, 1.2) * k * ${f(A.halo ?? 0.06)} * vMeta.w;
      lit *= vMeta.z;
      shade *= vMeta.z;
      vec3 col = uPearl * lit + uLilac * 0.3 * shade + ${A.look === 'filament' ? 'uInclusion' : 'uHoney'} * warm;
      gl_FragColor = vec4(col * shown, (lit * 0.6 + shade + warm * 0.5) * shown);
      return;
    }
    vec3 N = normalize(vN);
    vec3 toEye = normalize(cameraPosition - vW);
    float facing = dot(N, toEye);
    // (Its skin toward the eye only: the volume behind is reckoned from there.)
    if (facing <= 0.0) discard;
    float seed = vLook.x;
    float matter = vLook.y;
    float squeeze = vLook.w;
    float W = vSize.x;
    float H = vSize.y;
    float sink = vSize.z;
    float slope = vDir.z;
    float crest = max(H - sink, 0.006);

    // The eye's ray in the route's frame here, measured from the ground (which slopes across the route).
    vec3 ray = -toEye;
    float da = dot(ray, T);
    float dw = dot(ray, S);
    float dy = ray.y - slope * dw;
    float w0 = vCross.x;
    float y0 = vCross.y;

    // Where the ray leaves it: its dome (an ellipse across, centred \`sink\` below the ground), or the ground.
    float yc = y0 + sink;
    float qa = (dw * dw) / (W * W) + (dy * dy) / (H * H);
    float qb = 2.0 * (w0 * dw / (W * W) + yc * dy / (H * H));
    float qc = (w0 * w0) / (W * W) + (yc * yc) / (H * H) - 1.0;
    float disc = qb * qb - 4.0 * qa * qc;
    float tEnd = disc > 0.0 ? (-qb + sqrt(disc)) / (2.0 * qa) : 0.0;
    if (dy < 0.0) tEnd = min(tEnd, y0 / -dy);
    tEnd = clamp(tEnd, 0.0, 0.6);

    float uRaw = vU < 0.0 ? vU * squeeze : vU;
    // (The tissue shows as much as it is roused by what passes: a small gift rouses it a little.)
    float tisW = vMeta.z * mix(1.0, clamp(sqrt(matter), ${f(A.rouseLeast)}, 1.0), ${f(A.rouseByMatter)});
    float l1 = crest * (0.72 + 0.16 * (vnoise(vec3(vS * 2.4, w0 * 6.0, 1.3)) - 0.5));
    float near = 1.0 - smoothstep(1.2, 2.4, length(cameraPosition - vW));
    float k = (uAbsorb.x + uAbsorb.y + uAbsorb.z) / 3.0 * ${f(A.density)};

    // What changes along the matter but hardly over the few centimetres one ray crosses: found once, here.
    float fl0 = uRaw - uTime * ${f(A.flow)};
    float fingers = 0.3 * (vnoise(vec3(w0 * 7.0, uRaw * 1.2 - uTime * 0.2, seed * 4.0)) - 0.5);
    // (Its trail comes apart into patches and wisps that go with the flow: never a continuous line.)
    float patches = smoothstep(0.38, 0.72, vnoise(vec3(fl0 * 2.2, w0 * 9.0, seed * 6.0 + 2.0)));
    // Two streams, wandering differently, crossing and parting: a narrower, deep core and a pale veil, mostly to
    // either side of each other, so they read apart even from a few metres.
    float c1 = 0.5 * W * (2.0 * vnoise(vec3(fl0 * 0.7, seed * 3.0, 4.0)) - 1.0);
    float c2 = -0.6 * c1 + 0.25 * W * (2.0 * vnoise(vec3(fl0 * 1.1 + 13.0, seed * 5.0, 2.0)) - 1.0);
    // Concentrations along it, carried with the flow, of different sizes (the veil's out of step with the core's);
    // its leading mass is whole, and a little wider, and only behind it does it come apart.
    float pn = ${f(1 - A.pocketDetail)} * vnoise(vec3(fl0 * 2.6, seed * 7.0, 1.0)) + ${f(A.pocketDetail)} * vnoise(vec3(fl0 * 6.5, seed * 9.0, 3.0));
    float pocketsAt = ${f(A.pocketFloor)} + ${f(1 - A.pocketFloor)} * smoothstep(${f(A.pocketEdges[0])}, ${f(A.pocketEdges[1])}, pn);
    float pocketsVAt = ${f(A.veilFloor)} + ${f(1 - A.veilFloor)} * smoothstep(0.35, 0.7, vnoise(vec3(fl0 * 2.1 + 5.0, seed * 3.0, 6.0)));

    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    const int STEPS = ${A.steps};
    float ds = tEnd / float(STEPS);
    vec3 Tr = vec3(1.0);
    vec3 C = vec3(0.0);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) * ds;
      float y = y0 + dy * t;
      float w = w0 + dw * t;
      float u = vU + da * t / squeeze;
      float ur = uRaw + da * t;
      float hb = clamp(y / crest, 0.0, 1.0);
      // The tissue: one clear inner membrane, seen where the eye looks along it.
      float tis = present(u) * 0.22 * exp(-sq((y - l1) / (0.07 * crest))) * ${f(A.tissue)} * tisW;
      vec3 sig = vec3(tis);
      vec3 em = mix(uLilac, uPearl, 0.4) * tis * 0.8;
      // The matter: a ragged, layered front; behind it, spreading wider and thinner.
      float fl = ur - uTime * ${f(A.flow)};
      float env = (0.8 * body(u + fingers) + 0.18 * trail(u + fingers) * patches) * matter;
      float envV = (0.8 * body(u - 0.12 + 1.3 * fingers) + 0.22 * trail(u - 0.12 + 1.3 * fingers) * patches) * matter;
      float spread = 1.0 + ${f(A.trailSpread ?? 0.6)} * smoothstep(-0.15, -1.6, u);
      float behind = smoothstep(-0.1, -0.5, u);
      float pockets = mix(1.0, pocketsAt, behind);
      float pocketsV = mix(1.0, pocketsVAt, behind);
      float head = exp(-sq((u + 0.15) / 0.3));
      float lat1 = exp(-sq((w - c1) / (0.36 * W * spread * (${f(1 - A.lobes / 2)} + ${f(A.lobes)} * pockets) * (1.0 + ${f(A.headWide ?? 0.35)} * head))));
      float lat2 = exp(-sq((w - c2) / (0.36 * W * spread)));
      if (max(env * lat1, envV * lat2) > 0.004) {
        float baseW = smoothstep(-0.05, 0.12, hb) * (1.0 - smoothstep(${f(A.coreBand[0])}, ${f(A.coreBand[1])}, hb));
        float veilW = smoothstep(${f(A.veilBand[0])}, ${f(A.veilBand[1])}, hb) * (1.0 - smoothstep(${f(A.veilBand[2])}, ${f(A.veilBand[3])}, hb));
        // Its core: slower, honey-gold to deep amber, marbled, with dark flow lines and a few inclusions.
        float fb = ur - uTime * ${f(A.flow * 0.85)};
        vec3 qb3 = vec3(fb * 3.2, w * 11.0, hb * 1.5 + uTime * 0.07) + seed * vec3(3.1, 7.3, 1.7);
        vec2 wb = vec2(vnoise(qb3 * 0.6 + 1.3), vnoise(qb3 * 0.6 + 8.1)) - 0.5;
        float nb = vnoise(qb3 + vec3(2.4 * wb.x, 2.0 * wb.y, 0.0));
        float tone = vnoise(vec3(fb * 1.4 + 2.0 * wb.y, w * 6.5 + 1.5 * wb.x, seed * 2.0 + 0.3));
        tone = mix(tone, 1.0, 0.3 * pockets);
        float rb = env * lat1 * baseW * pockets * (0.25 + 1.2 * smoothstep(0.3, 0.75, nb)) * (0.6 + 0.8 * tone) / spread;
        float vein = pow(1.0 - abs(2.0 * vnoise(qb3 * 1.7 + 5.0) - 1.0), 14.0) * 0.12;
        vec3 ip = vec3(fb * 45.0, w * 45.0, hb * 6.0) + seed * 13.0;
        vec3 ic = fract(ip) - 0.5;
        float incl = step(0.991, h3(floor(ip))) * exp(-dot(ic, ic) * 14.0);
        float dark = (vein + 1.6 * incl) * baseW * env * lat1;
        // Its veil: faster, champagne, fine strands drawn out along the way.
        float fv = ur - uTime * ${f(A.flow * 1.3)};
        vec3 qv = vec3(fv * 7.0, w * 24.0, hb * 2.5 + uTime * 0.15) + seed * vec3(5.3, 2.9, 8.1);
        float nv = vnoise(qv + vec3(2.6 * wb.x, 2.2 * wb.y, 0.0));
        // (Its strands are drawn only where they can be seen as strands; further off they are the veil's haze.)
        float strand = pow(1.0 - abs(2.0 * nv - 1.0), 8.0) * (1.0 - 0.75 * smoothstep(1.6, 3.6, length(cameraPosition - vW)));
        float rv = envV * lat2 * veilW * pocketsV * (${f(A.strandBase ?? 0.18)} + ${f(A.strandGain ?? 1.1)} * strand) * (0.6 + 0.6 * nb) / sqrt(spread);
        // Its colour is its depth: champagne where it is thin, honey, a deep amber where it is densest; and denser,
        // it gives back less (deep, as honey is), so the dense matter leads and the thin trails, by tone as by light.
        vec3 cb = mix(uChampagne, uHoney, smoothstep(0.12, 0.55, rb));
        cb = mix(cb, uDeep, smoothstep(0.75, 1.5, rb) * (0.5 + 0.5 * tone));
        vec3 cv = ${A.look === 'filament' ? 'mix(uLilac, uPearl, 0.35)' : 'mix(uChampagne, uPearl, 0.4)'};
        ${A.look === 'filament' ? `// (Arriving, it settles into the ground in the residue's colours.)
        cb = mix(cb, uInclusion * 1.1, 0.85 * vFill.y);
        cv = mix(cv, uInclusion * 1.1, 0.85 * vFill.y);` : ''}
        float albedo = mix(0.88, 0.48, smoothstep(0.35, 1.3, rb));
        rb *= vMeta.w;
        rv *= vMeta.w * ${f(A.veilWeight)};
        dark *= vMeta.w;
        sig += uAbsorb * (rb + 0.5 * rv) * ${f(A.density * (A.opacity ?? 1))} + vec3(dark * ${f(A.density * 2.5 * (A.veins ?? 1))});
        em += (cb * rb * albedo + cv * rv * 0.7) * k * ${f(A.glow ?? 1)}${A.look === 'filament' ? ' * (1.0 - 0.75 * vFill.y)' : ''} + uInclusion * dark * ${f(A.density * 2.5 * 0.15)};
        if (near > 0.0) {
          vec3 gp = vec3(fv * 90.0, w * 90.0, hb * 4.0) + seed * 17.0;
          vec3 gc = fract(gp) - 0.5;
          float g = step(0.988, h3(floor(gp))) * exp(-dot(gc, gc) * 30.0);
          em += mix(uChampagne, uPearl, 0.5) * g * near * envV * lat2 * veilW * ${f(2 * (A.glints ?? 1))} * ${f(A.density)};
        }
      }
      C += Tr * em * ds;
      Tr *= exp(-sig * ds);
      if (max(Tr.x, max(Tr.y, Tr.z)) < 0.02) break;
    }
    float aVol = 1.0 - (Tr.x + Tr.y + Tr.z) / 3.0;

    // Its skin: clear; a thin rim, the sky's light in a few streaks on its folds (deeper where the matter stretches it);
    // near the ground it takes the ground's tint and grain, as if the ground lay over its edges.
    float st = stretched(vU);
    float pr = present(vU);
    float fz = vnoise(vec3(vS * 6.0, w0 * 18.0, 3.3));
    float fa = vnoise(vec3(vS * 6.0 + 0.5, w0 * 18.0, 3.3));
    float fw = vnoise(vec3(vS * 6.0, w0 * 18.0 + 0.5, 3.3));
    vec3 Nf = normalize(N + (0.5 + 1.4 * st) * ((fa - fz) * T + (fw - fz) * S));
    float graze = 1.0 - max(0.0, dot(Nf, toEye));
    float base = smoothstep(0.0, 0.35 * crest, y0);
    pr *= tisW;
    float skinA = pr * (0.012 + 0.2 * pow(graze, 3.0)) * base;
    float rim = smoothstep(0.86, 0.98, graze) * ${f(A.rim)} * pr * base;
    float spec = pow(max(0.0, dot(Nf, normalize(L + toEye))), 90.0) * (${f(A.spec[0])} + ${f(A.spec[1])} * st) * pr * base;
    float grain = 0.6 + 0.8 * vnoise(vec3(vW.x * 70.0, vW.z * 70.0, 1.7));
    float earth = (1.0 - smoothstep(0.05 * crest, 0.5 * crest, y0)) * 0.3 * grain * pr;
    vec3 col = mix(uPearl, uLilac, 0.4) * (skinA + rim) + mix(uPearl, uChampagne, 0.5 * st) * spec + (1.0 - skinA - rim) * C;
    float a = skinA + rim + (1.0 - skinA - rim) * aVol;
    col = uGround * earth + (1.0 - earth) * col;
    a = earth + (1.0 - earth) * a;
    gl_FragColor = vec4(col * shown, clamp(a, 0.0, 1.0) * shown);
  }
`
const opticFragmentFor = (A) => {
  const M = A.optic
  // (B02b, birth 'emerge': leaving its root, its lead is short, so what comes out is its dense body, not only the
  // thin, soft tip; the lead lengthens to F″'s as it comes out.)
  const LEAD = A.birth === 'emerge' ? `(${f(A.leadTaper)} * mix(${f(A.emergeMin)}, 1.0, vBirth))` : f(A.leadTaper)
  return /* glsl */ `
  ${NOISE}
  uniform float uTime;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;
  uniform vec3 uC4;
  uniform vec3 uC5;
  uniform vec3 uHi;
  uniform vec3 uInclusion;
  uniform vec3 uGround;
  uniform vec3 uSigma;
  #include <fog_pars_fragment>
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec3 vSize;
  varying vec3 vDir;
  varying vec4 vLook;
  varying vec4 vMeta;
  varying vec2 vFill;
  varying float vBirth;

  // Along the matter (u from its front, ahead positive; L its body's length): a tapered tip, an even body, a trail.
  float bodyOf(float u, float L) {
    float lead = smoothstep(0.05, -${LEAD}, u);
    float d = min(u + ${LEAD}, 0.0);
    return lead * exp(-sq(d / L));
  }
  float trailOf(float u, float L) {
    float d = min(u + ${LEAD} + L, 0.0);
    return smoothstep(0.05, -${LEAD}, u) * exp(-sq(d / ${f(A.trail)}));
  }
  // A smooth cyclic palette through five colours (no bands of its own): a thin film's interference colours kept to
  // this world's, or an opal's play of colour.
  vec3 pal5(float x, vec3 P0, vec3 P1, vec3 P2, vec3 P3, vec3 P4) {
    float y = fract(x) * 5.0;
    float t = smoothstep(0.0, 1.0, fract(y));
    vec3 a = y < 1.0 ? P0 : y < 2.0 ? P1 : y < 3.0 ? P2 : y < 4.0 ? P3 : P4;
    vec3 b = y < 1.0 ? P1 : y < 2.0 ? P2 : y < 3.0 ? P3 : y < 4.0 ? P4 : P0;
    return mix(a, b, t);
  }
  // Fine continuous highlights: the bright iso-lines of a warped field (caustics), organic, never a stripe.
  float causticOf(vec3 q, float sharp) {
    vec3 wv = vec3(vnoise(q * 0.6 + 1.3), vnoise(q * 0.6 + 7.1), vnoise(q * 0.6 + 3.7)) - 0.5;
    float n = vnoise(q + 2.4 * wv);
    return pow(1.0 - abs(2.0 * n - 1.0), sharp);
  }
  vec3 hash3(vec3 p) {
    return vec3(h3(p), h3(p + 17.3), h3(p + 41.7));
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
    float shown = vLook.z * vMeta.y;
    float Lb = max(vFill.x, 0.25);
    float pool = vFill.y;
    vec3 T = normalize(vec3(vDir.x, 0.0, vDir.y));
    vec3 S = vec3(T.z, 0.0, -T.x);
    vec3 Lt = normalize(vec3(0.35, 1.0, 0.25));
    float pr0 = clamp(bodyOf(vU, Lb) + 0.5 * trailOf(vU, Lb), 0.0, 1.0);
    // Beside it, on the ground: the ground rising a little over what lies in it, and a faint coloured light thrown
    // close beside the matter (no broad halo).
    if (vMeta.x > 0.5) {
      float e = clamp((abs(vCross.x) - vSize.x) / ${f(A.skirt)}, 0.0, 1.0);
      float k = sq(1.0 - e);
      float toward = sign(vCross.x) * dot(S, Lt);
      float lit = max(0.0, toward) * k * 0.06 * pr0 * vMeta.z;
      float shade = (max(0.0, -toward) * k * 0.12 + sq(1.0 - clamp(e * 3.0, 0.0, 1.0)) * 0.05) * pr0 * vMeta.z;
      float throw0 = sq(1.0 - clamp(e * 2.2, 0.0, 1.0)) * bodyOf(vU, Lb) * min(vLook.y, 1.3) * 0.07 * vMeta.w;
      float aS = (lit * 0.6 + shade + throw0 * 0.4) * shown;
      vec3 col = (uHi * lit + uC4 * 0.3 * shade + ${M === 'opal' ? 'uC2' : M === 'glass' ? 'uC3' : M === 'mineral' ? 'uC1' : M === 'opalescent' ? 'uC2' : 'uC2'} * throw0) * shown;
      gl_FragColor = vec4(fogged(col, aS), aS);
      return;
    }
    vec3 N = normalize(vN);
    vec3 toEye = normalize(cameraPosition - vW);
    float facing = dot(N, toEye);
    if (facing <= 0.0) discard;
    float seed = vLook.x;
    float matter = vLook.y;
    float squeeze = vLook.w;
    float W = vSize.x;
    float H = vSize.y;
    float sink = vSize.z;
    float slope = vDir.z;
    float crest = max(H - sink, 0.006);

    vec3 ray = -toEye;
    float da = dot(ray, T);
    float dw = dot(ray, S);
    float dy = ray.y - slope * dw;
    float w0 = vCross.x;
    float y0 = vCross.y;
    float yc = y0 + sink;
    float qa = (dw * dw) / (W * W) + (dy * dy) / (H * H);
    float qb = 2.0 * (w0 * dw / (W * W) + yc * dy / (H * H));
    float qc = (w0 * w0) / (W * W) + (yc * yc) / (H * H) - 1.0;
    float disc = qb * qb - 4.0 * qa * qc;
    float tEnd = disc > 0.0 ? (-qb + sqrt(disc)) / (2.0 * qa) : 0.0;
    if (dy < 0.0) tEnd = min(tEnd, y0 / -dy);
    tEnd = clamp(tEnd, 0.0, 0.6);

    float cosT = clamp(facing, 0.05, 1.0);
    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    const int STEPS = ${A.steps};
    float ds = tEnd / float(STEPS);
    vec3 Tr = vec3(1.0);
    vec3 C = vec3(0.0);
    float kD = ${f(A.density)};
    float slow = uTime * 0.04;
    vec3 Hs = normalize(Lt + toEye);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) * ds;
      float y = y0 + dy * t;
      float w = w0 + dw * t;
      float u = vU + da * t / squeeze;
      float hb = clamp(y / crest, 0.0, 1.0);
      float lat = exp(-sq(w / (0.5 * W)));
      float vert = smoothstep(-0.05, 0.12, hb) * (1.0 - smoothstep(0.7, 1.0, hb));
      // (Its trail comes apart a little, carried with it.)
      float patches = 0.55 + 0.45 * vnoise(vec3(u * 2.0, w * 9.0, seed * 6.0 + 2.0));
      float d = (0.9 * bodyOf(u, Lb) + 0.3 * trailOf(u, Lb) * patches) * matter * lat * vert * vMeta.w;
      if (d < 0.002) continue;
      // In the matter's own frame: its structure goes with it.
      // (Nearly as fine along it as across it: stretched along the flow, its structure read as stripes.)
      vec3 q = vec3(u * 8.5, w * 16.0, hb * 2.2) + seed * vec3(3.1, 7.3, 1.7) + vec3(0.0, 0.0, slow);
      vec3 wq = vec3(vnoise(q * 0.45 + 11.0), vnoise(q * 0.45 + 23.0), 0.0) - 0.5;
      q += vec3(1.8 * wq.x, 1.4 * wq.y, 0.0);
      float tone = vnoise(q * 0.8 + 4.0);
      vec3 sig = uSigma * d * kD;
      vec3 em = vec3(0.0);
      ${M === 'amber' ? `
      // Its light by its depth: champagne where thin, peach, a restrained amber where densest; garnet shadows inside.
      vec3 body = mix(uC1, uC2, smoothstep(0.3, 0.9, d));
      body = mix(body, uC3, smoothstep(0.8, 1.4, d) * (0.4 + 0.6 * tone));
      // (Its thin edges take the sky's violet: its undertone.)
      body = mix(body, uC5, 0.4 * (1.0 - smoothstep(0.08, 0.45, d)));
      float shadow = smoothstep(0.66, 0.84, vnoise(q * 1.3 + 9.0));
      sig += vec3(0.6, 1.4, 1.6) * shadow * d * kD * ${f(0.9 * (A.shadow ?? 1))};
      em += body * d * kD * 0.8 * (1.0 - 0.6 * shadow) + uC4 * shadow * d * kD * 0.25;
      float cl = causticOf(q * vec3(1.0, 1.4, 1.0), 10.0);
      em += mix(uHi, uC1, 0.3) * cl * d * kD * ${f(1.1 * A.caustics)};` : M === 'glass' ? `
      // A clear glass in two layers: an outer rose glass, and inside it a core of blue-violet glass whose extent varies
      // along it (layered transmission: rose at its edges, violet deepening through its core). Its own light is faint.
      float core = smoothstep(0.3, 0.75, lat) * smoothstep(0.12, 0.4, hb) * (1.0 - smoothstep(0.7, 0.95, hb)) * (0.35 + 0.9 * tone);
      sig += vec3(${A.sigmaCore ? A.sigmaCore.map(f).join(', ') : '0.0, 0.0, 0.0'}) * core * d * kD;
      // A film's colour through it, turning continuously with its thickness and the angle seen (lavender, rose, warm
      // gold, blue-violet, mauve): the body takes it softly, and it gathers bright in veils in the outer glass.
      vec3 wv = vec3(vnoise(q * 0.5 + 2.1), vnoise(q * 0.5 + 5.3), 0.0) - 0.5;
      float film = vnoise(vec3(q.x * 0.8 + 2.8 * wv.x, q.y * 0.55 + 2.8 * wv.y, q.z));
      vec3 tf = pal5(1.7 * film + 0.45 * cosT, vec3(0.80, 0.74, 0.98), vec3(0.98, 0.50, 0.72), vec3(1.0, 0.78, 0.50), vec3(0.40, 0.42, 0.98), vec3(0.78, 0.50, 0.86));
      vec3 body = mix(uC1, uC3, smoothstep(0.25, 0.9, d));
      body = mix(mix(body, tf, 0.45), uC4, 0.45 * core);
      em += body * d * kD * 0.45;
      float veil = smoothstep(0.5, 0.78, vnoise(q * vec3(0.55, 0.85, 0.8) + 6.0)) * (1.0 - 0.6 * core);
      em += tf * veil * d * kD * ${f(0.95 * (A.film ?? 1))};
      // Internal reflection lines: fine, sparse, bright.
      float cl = causticOf(q * vec3(0.8, 1.15, 1.0) + 3.0, 20.0) * smoothstep(0.38, 0.62, vnoise(q * 0.35 + 8.0));
      em += mix(uHi, uC5, 0.25 + 0.45 * tone) * cl * d * kD * ${f(2.0 * A.caustics)};` : M === 'mineral' ? `
      // A flowing mineral medium: a clear, smoky-violet glass (its absorption) holding the matter's structure, its colour
      // from that structure, not from a gradient of its depth. One warped field, about two and a half times as long
      // along the flow as across it (fluid layers, not stripes), in three phases: clear glass where it is low, sheets of
      // muted champagne and ivory light through its middle, dark smoky pockets where it is high, so that each dark
      // pocket is held in a lit shell. All of it lies inside a clear skin.
      vec3 lq = vec3(u * ${f(5.0 * (A.structureScale?.[0] ?? 1))}, w * ${f(13.0 * (A.structureScale?.[1] ?? 1))}, hb * ${f(2.4 * (A.structureScale?.[2] ?? 1))}) + seed * vec3(1.7, 5.3, 2.9) + vec3(0.0, 0.0, slow);
      vec3 lw = vec3(vnoise(lq * 0.55 + 13.0), vnoise(lq * 0.55 + 29.0), vnoise(lq * 0.55 + 47.0)) - 0.5;
      float lf = vnoise(lq + 2.2 * lw);
      float inner = smoothstep(0.25, 0.6, lat) * (1.0 - smoothstep(0.6, 0.85, hb));
      // (Its lit sheets are most of it: with less than half of it lit, it had half A's contrast at walking distance.)
      float veil = smoothstep(0.36, 0.46, lf) * (1.0 - smoothstep(0.64, 0.72, lf)) * inner;${A.coreContinuity ? `
      // (Along its core its lit sheets never fall below half: its clear phase, spanning the lit middle of it, severed
      // the streak into pieces, with blunt ends, notches and straight cuts. Its field, its smoky pockets and its flashes
      // are as they were; held wholly in its lit phase instead, its core went an even champagne.)
      float spine = smoothstep(0.45, 0.85, lat) * smoothstep(0.08, 0.3, hb) * (1.0 - smoothstep(0.62, 0.85, hb));
      veil = mix(veil, max(veil, 0.5 * inner), ${f(A.coreContinuity)} * spine);` : ''}
      // (Its dark is smoke deep in it, soft-edged, lit faintly smoky violet, never black: drawn sharp and near its skin,
      // the pockets read as holes; dark under its warm veils, as brown stains.)
      float dark = smoothstep(0.64, 0.88, lf) * smoothstep(0.45, 0.85, lat) * smoothstep(0.12, 0.45, hb) * (1.0 - smoothstep(0.65, 0.85, hb));
      sig += (vec3(0.3, 0.4, 0.62) * veil + vec3(${A.inclusionSigma ? A.inclusionSigma.map(f).join(', ') : '1.05, 1.15, 0.8'}) * dark) * d * kD;
      // Its play of colour, after the opal's: soft irregular patches, each lit only from its own angle, in lavender,
      // ice blue, a muted rose or champagne; a lit patch takes the place of the veil's light where it is (laid over
      // it, its colour was washed out by the champagne), and none in its dark.
      vec3 pq = lq * vec3(${f(1.3 / (A.structureScale?.[0] ?? 1))}, ${f(0.75 / (A.structureScale?.[1] ?? 1))}, ${f(1.2 / (A.structureScale?.[2] ?? 1))}) + 1.8 * lw;
      vec3 hh = hash3(floor(pq) + seed * 13.0);
      vec3 fr = fract(pq);
      vec3 eg = min(fr, 1.0 - fr);
      float ang = dot(normalize(hh - 0.5 + vec3(0.0, 0.35, 0.0)), toEye);
      // (Few, and each bright: many at a time, seen along it from walking distance, they turned the whole streak
      // lavender and halved its contrast.)
      float flash = smoothstep(0.0, 0.32, min(eg.x, min(eg.y, eg.z))) * step(0.62, hh.z) * smoothstep(0.5, 0.92, ang) * (1.0 - dark) * inner;
      vec3 pc = pal5(hh.y + 0.35 * ang, vec3(0.72, 0.62, 1.0), vec3(0.62, 0.86, 1.0), vec3(0.98, 0.62, 0.80), vec3(1.0, 0.85, 0.60), vec3(0.84, 0.82, 1.0));
      // (Its contrast at walking distance is in its light: muted champagne has less colour against the lavender ground
      // than A's peach. Much brighter, it clips to a white, evenly glowing core.)
      em += mix(uC1, uC2, smoothstep(0.3, 0.75, tone)) * veil * d * kD * 1.38 * (1.0 - 0.75 * dark) * (1.0 - 0.6 * flash);
      ${A.inclusions ? `// (Its inclusions: translucent smoky violet to mauve, lit a little from within.)
      em += (uC3 * 0.36 * (1.0 - dark) + mix(${v3(A.inclusions[0])}, ${v3(A.inclusions[1])}, smoothstep(0.3, 0.7, tone)) * ${f(A.inclusionGlow)} * dark) * d * kD;` : `em += (mix(uC3, uC4, dark) * 0.36 + uC4 * 0.15 * dark) * d * kD;`}
      em += pc * flash * d * kD * ${f(3.4 * (A.flakes ?? 1))};
      // Warm threads suspended in it, never needles: a few short curved lines of warm champagne light (bright iso-lines
      // of the same warped field at a finer scale), kept sparse.
      float th = pow(1.0 - abs(2.0 * vnoise(lq * 2.1 + 3.1 * lw + 5.0) - 1.0), 22.0) * smoothstep(0.55, 0.75, vnoise(lq * 0.35 + 8.0)) * inner;
      em += uC5 * th * d * kD * ${f(2.4 * A.caustics)};
` : M === 'opalescent' ? `
      // A continuous, translucent body with its light from within (pale opal, moonstone). Its colour drifts continuously
      // through champagne, muted peach and pale lotus, warmer toward its core and pearl toward its skin. Its density
      // varies only gently (no cavities), so its depth reads as more or less colour and light, never as a hole. It is
      // more luminous toward its core, so the light seems to come from inside it.
      vec3 mq = vec3(u * 2.8, w * 10.0, hb * 1.8) + seed * vec3(2.3, 4.1, 1.3) + vec3(0.0, 0.0, slow);
      vec3 mw = vec3(vnoise(mq * 0.6 + 7.0), vnoise(mq * 0.6 + 19.0), vnoise(mq * 0.6 + 31.0)) - 0.5;
      float hueF = vnoise(mq + 1.7 * mw);
      float dens = 0.7 + 0.6 * vnoise(mq * 1.3 + 1.4 * mw + 11.0);
      float core = smoothstep(0.2, 0.8, lat) * smoothstep(0.08, 0.45, hb) * (1.0 - smoothstep(0.75, 0.98, hb));
      // (Its light is as strong as its absorption lets it be without clipping: brighter, its core clipped to a white rod;
      // dimmer, its muted peach went tan.)
      vec3 warm = mix(uC1, uC2, smoothstep(0.35, 0.6, hueF));
      vec3 cool = mix(uHi, uC3, smoothstep(0.4, 0.65, hueF));
      vec3 bodyC = mix(cool, warm, smoothstep(0.2, 0.7, core + 0.6 * (hueF - 0.5)));
      bodyC = mix(bodyC, uC4, 0.3 * smoothstep(1.05, 1.3, dens) * core);
      sig *= dens;
      em += bodyC * d * kD * dens * (0.55 + 0.45 * core);
      // Thin internal layers, roughly level and stacked through its height (a moonstone's planes), where its sheen
      // gathers.
      float lam = smoothstep(0.55, 0.85, vnoise(vec3(u * 6.0, w * 4.0, hb * 7.0) + 2.0 * mw + seed * 3.0));
      // Moonstone's sheen: a soft blue-white light floating inside it, below its skin. It comes from internal layers
      // whose orientation drifts slowly (carried with it), lit where they turn the sky's light toward the eye, so it
      // moves as the visitor does.
      vec3 lamN = normalize(vec3(1.2 * (vnoise(mq * 0.45 + 41.0) - 0.5), 1.0, 1.2 * (vnoise(mq * 0.45 + 53.0) - 0.5)));
      float sheen = pow(max(0.0, dot(lamN, Hs)), 10.0) * smoothstep(0.15, 0.45, hb) * (1.0 - smoothstep(0.65, 0.9, hb)) * smoothstep(0.25, 0.6, lat);
      em += mix(uC5, uHi, 0.3) * sheen * (0.25 + 1.2 * lam) * d * kD * 1.4;
      // Local mineral iridescence, after C but only as detail: small, sparse patches of cool blue, pale rose or
      // lavender, each lit only from its own angle, a reward for looking closely.
      // (Soft, irregular flecks, each its own shape: drawn to their cells' edges they showed as small pale rectangles.
      // A lit fleck takes the place of the body's light where it is: added to the warm body, its blue went white.)
      vec3 pq = mq * vec3(3.0, 1.4, 2.2) + 2.2 * mw;
      vec3 hh = hash3(floor(pq) + seed * 13.0);
      vec3 lc = fract(pq) - 0.5 - 0.3 * (hh - 0.5);
      float fleck = 1.0 - smoothstep(0.12, 0.34, length(lc * vec3(1.0 + hh.y, 1.6 - hh.x, 1.0)));
      float ang = dot(normalize(hh - 0.5 + vec3(0.0, 0.4, 0.0)), toEye);
      float acc = fleck * step(0.74, hh.z) * smoothstep(0.6, 0.95, ang) * core;
      vec3 pc = pal5(hh.y + 0.3 * ang, vec3(0.55, 0.72, 1.0), vec3(0.98, 0.70, 0.80), vec3(0.75, 0.65, 1.0), vec3(0.80, 0.88, 1.0), vec3(1.0, 0.78, 0.74));
      em = em * (1.0 - 0.55 * acc) + pc * acc * d * kD * ${f(3.0 * (A.flakes ?? 1))};
` : `
      // A deep body (indigo to violet), light enough in its depth not to go to mud, with spectral flakes inside it that
      // light when the angle comes right: each its own orientation, its colour from that angle.
      vec3 body = mix(uC2, uC1, smoothstep(0.3, 1.1, d));
      // (Light in its depth, a violet glow, so the dark body never goes to mud.)
      em += body * d * kD * 0.5;
      // Its play of colour: irregular patches (a warped lattice: no two alike, none round), each with its own
      // orientation, lit only when the angle comes right, its colour turning with that angle.
      vec3 pq = q * vec3(0.5, 0.42, 0.65) + 2.3 * vec3(vnoise(q * 0.5 + 31.0), vnoise(q * 0.5 + 37.0), vnoise(q * 0.5 + 41.0));
      vec3 hh = hash3(floor(pq) + seed * 13.0);
      vec3 fr = fract(pq);
      vec3 eg = min(fr, 1.0 - fr);
      // (Soft inside each patch: lit patches fade into the body, with no seams drawn between them.)
      float inside = smoothstep(0.0, 0.3, min(eg.x, min(eg.y, eg.z)));
      vec3 nrmF = normalize(hh - 0.5 + vec3(0.0, 0.35, 0.0));
      float ang = dot(nrmF, toEye);
      float catchL = smoothstep(0.4, 0.9, ang);
      vec3 pc = pal5(hh.y + 0.4 * ang, vec3(0.46, 0.40, 1.0), vec3(0.30, 0.80, 0.96), vec3(0.50, 0.90, 0.68), vec3(1.0, 0.74, 0.38), vec3(1.0, 0.42, 0.74));
      em += pc * inside * step(0.3, hh.z) * catchL * d * kD * ${f(2.5 * (A.flakes ?? 1))};
      float cl = causticOf(q * 1.2 + 5.0, 14.0);
      em += uC3 * cl * d * kD * ${f(0.6 * A.caustics)};`}
      // (Arriving, it settles into the ground in the residue's colours.)
      em = mix(em, uInclusion * d * kD * 0.5, 0.75 * pool);
      em *= ${f(A.emit)};
      C += Tr * em * ds;
      Tr *= exp(-sig * ds);
      if (max(Tr.x, max(Tr.y, Tr.z)) < 0.02) break;
    }
    float aVol = 1.0 - (Tr.x + Tr.y + Tr.z) / 3.0;

    // Its surface: a glass's reflection of the sky (Fresnel), sharp concentrated highlights where the light catches its
    // folds, and a reflected colour of its own that turns with the angle (dichroic).
    float st = bodyOf(vU, Lb);
    float pr = pr0 * vMeta.z;
    // (Its surface's folds go with it, as its inside does.)
    // (The mineral's folds are long along its flow, so its highlights run with it, as a worked glass's do.)
    float fz = vnoise(vec3(vU * ${M === 'mineral' ? '2.2' : M === 'opalescent' ? '1.6' : '7.0'} + seed * 3.0, w0 * ${M === 'opalescent' ? '14.0' : '20.0'}, 3.3));
    float fa = vnoise(vec3(vU * ${M === 'mineral' ? '2.2' : M === 'opalescent' ? '1.6' : '7.0'} + seed * 3.0 + 0.4, w0 * ${M === 'opalescent' ? '14.0' : '20.0'}, 3.3));
    float fw = vnoise(vec3(vU * ${M === 'mineral' ? '2.2' : M === 'opalescent' ? '1.6' : '7.0'} + seed * 3.0, w0 * ${M === 'opalescent' ? '14.0' : '20.0'} + 0.4, 3.3));
    // (The opalescent skin is calm: few folds, so it does not glint.)
    vec3 Nf = normalize(N + (${M === 'opalescent' ? '0.3 + 0.6' : '0.5 + 1.0'} * st) * ((fa - fz) * T + (fw - fz) * S));
    float fres = pow(1.0 - max(0.0, dot(Nf, toEye)), 4.0);
    float base = smoothstep(0.0, 0.3 * crest, y0);
    vec3 Hv = normalize(Lt + toEye);
    float specK = ${M === 'opalescent' ? 'pow(max(0.0, dot(Nf, Hv)), 160.0) * 0.45 + pow(max(0.0, dot(Nf, Hv)), 18.0) * 0.04' : M === 'mineral' ? `pow(max(0.0, dot(Nf, Hv)), 220.0) * ${f(A.specGain ?? 1.7)} + pow(max(0.0, dot(Nf, Hv)), 30.0) * ${f(A.broadSpec ?? 0.1)}` : 'pow(max(0.0, dot(Nf, Hv)), 140.0) * 1.6 + pow(max(0.0, dot(Nf, Hv)), 24.0) * 0.12'};
    ${M === 'amber' ? `
    vec3 refl = mix(uC5, uHi, 0.25);
    vec3 hiC = uHi;` : M === 'glass' ? `
    // Dichroic: a thin film on its surface reflects colours its body does not pass (its body filters any colour inside
    // it back to rose and violet), turning organically across it and with the angle seen; carried with the matter.
    vec3 fu = vec3(vU * 3.2 + seed * 3.0, w0 * 14.0, 0.0);
    float sf = vnoise(fu + 2.6 * (vec3(vnoise(fu * 0.6 + 4.0), vnoise(fu * 0.6 + 9.0), 0.0) - 0.5));
    vec3 refl = pal5(1.6 * sf + 0.7 * max(0.0, dot(Nf, toEye)), vec3(0.80, 0.74, 0.98), vec3(0.98, 0.50, 0.72), vec3(1.0, 0.78, 0.50), vec3(0.40, 0.42, 0.98), vec3(0.78, 0.50, 0.86));
    refl = mix(refl, uC5, 0.35 * smoothstep(0.5, 0.9, 1.0 - max(0.0, dot(Nf, toEye))));
    vec3 hiC = mix(uHi, uC5, 0.2);` : M === 'opalescent' ? `
    // A restrained surface: a pale pearl-blue sky in it, weakly, and faint pearl highlights (strong, glossy highlights on
    // a warm body read as oil).
    vec3 refl = mix(uC5, uHi, 0.5);
    vec3 hiC = uHi;` : M === 'mineral' ? `
    // A clear skin: the sky's smoky pearl in it, ivory where it catches the light (weakly: strong, on a pale body, it read
    // as metal).
    vec3 refl = mix(uC3, uHi, 0.25);
    vec3 hiC = uHi;` : `
    vec3 refl = mix(uC3, uC5, 0.5);
    vec3 hiC = uHi;`}
    // (B03b, \`skinScale\`, \`specScale\`: its skin, the sleeve that went with it, gone or quieter where the tissue it passes
    // through is drawn instead (LivingTissue); its volume, the matter itself, as it was.)
    float reflA = (${M === 'glass' ? '0.16 + 0.75' : M === 'mineral' ? '0.04 + 0.45' : M === 'opalescent' ? '0.03 + 0.3' : '0.05 + 0.5'} * fres) * st * base * ${f(A.skinScale ?? 1)};
    float specA = specK * st * base * ${M === 'glass' ? '1.3' : '1.0'} * ${f(A.specScale ?? 1)};
    float rim = smoothstep(${M === 'mineral' ? '0.82' : '0.86'}, 0.99, 1.0 - max(0.0, dot(Nf, toEye))) * ${M === 'opal' ? '0.55' : M === 'glass' ? '0.35' : M === 'mineral' ? '0.22' : M === 'opalescent' ? '0.12' : '0.22'} * st * base * ${f(A.skinScale ?? 1)};
    float grain = 0.6 + 0.8 * vnoise(vec3(vW.x * 70.0, vW.z * 70.0, 1.7));
    float earth = (1.0 - smoothstep(0.05 * crest, 0.45 * crest, y0)) * 0.28 * grain * pr * ${f(A.skinScale ?? 1)};
    // What lies behind it, seen through it, takes its colour (the blend has one alpha, so its colour is given against
    // the ground it lies on).
    vec3 tintT = (Tr - vec3(1.0 - aVol)) * uGround * ${f(A.tint ?? 0)};
    ${A.bodyShoulder ? `// Its body's broadest light held below white: compressed above a knee toward a ceiling under its highlights', half
    // keeping its hue, so its small, sharp highlights (added after) stay brighter than the body around them.
    {
      float kn = ${f(A.bodyShoulder[0])};
      float top = ${f(A.bodyShoulder[1])};
      float pk = max(C.r, max(C.g, C.b));
      if (pk > kn) {
        vec3 perCh = mix(C, kn + (top - kn) * (1.0 - exp(-max(C - kn, 0.0) / (top - kn))), step(vec3(kn), C));
        vec3 hueKept = C * ((kn + (top - kn) * (1.0 - exp(-(pk - kn) / (top - kn)))) / pk);
        C = mix(perCh, hueKept, 0.5);
      }
    }` : ''}
    vec3 col = (1.0 - reflA) * (C + tintT) + refl * reflA + hiC * specA + refl * rim;
    col = max(col, 0.0);
    float a = reflA + rim * 0.6 + specA * 0.3 + (1.0 - reflA) * aVol;
    col = uGround * earth + (1.0 - earth) * col;
    a = clamp(earth + (1.0 - earth) * a, 0.0, 1.0);
    ${A.shoulder ? `// Its brightest light compressed above a knee instead of clipping to white: half keeping its hue, half per channel
    // (a warm ivory, not a coloured or a blown peak). Below the knee nothing changes.
    {
      float kn = ${f(A.shoulder)};
      float pk = max(col.r, max(col.g, col.b));
      if (pk > kn) {
        vec3 perCh = mix(col, kn + (1.0 - kn) * (1.0 - exp(-max(col - kn, 0.0) / (1.0 - kn))), step(vec3(kn), col));
        vec3 hueKept = col * ((kn + (1.0 - kn) * (1.0 - exp(-(pk - kn) / (1.0 - kn)))) / pk);
        col = mix(perCh, hueKept, 0.5);
      }
    }` : ''}
    col *= shown;
    a *= shown;
    gl_FragColor = vec4(fogged(col, a), a);
  }
`
}

const nacreFragmentFor = (A) => /* glsl */ `
  ${NOISE}
  uniform float uTime;
  uniform vec3 uPearl;
  uniform vec3 uLilac;
  uniform vec3 uViolet;
  uniform vec3 uBlush;
  uniform vec3 uMint;
  uniform vec3 uGround;
  uniform vec3 uAbsorb;
  #include <fog_pars_fragment>
  varying vec3 vN;
  varying vec3 vW;
  varying float vS;
  varying float vU;
  varying vec2 vCross;
  varying vec3 vSize;
  varying vec3 vDir;
  varying vec4 vLook;
  varying vec4 vMeta;
  varying vec2 vFill;

  // The matter along its way (u from its front, ahead positive; L its filled length): a coherent, rounded leading
  // edge, a body of nearly even fullness a little fuller just behind its edge, and a soft tail.
  float fullness(float u, float L) {
    float lead = smoothstep(0.07, -0.05, u);
    float tail = 1.0 - smoothstep(-0.8 * L, -1.15 * L, u);
    return lead * tail * (1.0 + 0.22 * exp(-sq((u + 0.1) / 0.14)));
  }
  // Behind it the tissue clears slowly.
  float traceOf(float u, float L) {
    float d = -u - L;
    return d > 0.0 ? ${f(A.trace)} * exp(-d / ${f(A.clear * 0.45)}) : 0.0;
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
    float shown = vLook.z * vMeta.y;
    float Lf = max(vFill.x, 0.1);
    vec3 T = normalize(vec3(vDir.x, 0.0, vDir.y));
    vec3 S = vec3(T.z, 0.0, -T.x);
    vec3 L = normalize(vec3(0.35, 1.0, 0.25));
    float pr0 = clamp(fullness(vU, Lf) + ${f(0.4 / A.trace)} * traceOf(vU, Lf), 0.0, 1.0);
    // Beside it, on the ground: the ground rising a little over what lies in it, lit on the side toward the light
    // and shaded on the other. Nothing glows.
    if (vMeta.x > 0.5) {
      float e = clamp((abs(vCross.x) - vSize.x) / ${f(A.skirt)}, 0.0, 1.0);
      float k = sq(1.0 - e);
      float toward = sign(vCross.x) * dot(S, L);
      float lit = max(0.0, toward) * k * 0.06 * pr0;
      float shade = max(0.0, -toward) * k * 0.12 * pr0 + sq(1.0 - clamp(e * 3.0, 0.0, 1.0)) * 0.06 * pr0;
      lit *= vMeta.z;
      shade *= vMeta.z;
      float aS = (lit * 0.6 + shade) * shown;
      vec3 col = (uPearl * lit + uViolet * 0.35 * shade) * shown;
      gl_FragColor = vec4(fogged(col, aS), aS);
      return;
    }
    vec3 N = normalize(vN);
    vec3 toEye = normalize(cameraPosition - vW);
    float facing = dot(N, toEye);
    if (facing <= 0.0) discard;
    float seed = vLook.x;
    float matter = vLook.y;
    float squeeze = vLook.w;
    float W = vSize.x;
    float H = vSize.y;
    float sink = vSize.z;
    float slope = vDir.z;
    float crest = max(H - sink, 0.006);

    vec3 ray = -toEye;
    float da = dot(ray, T);
    float dw = dot(ray, S);
    float dy = ray.y - slope * dw;
    float w0 = vCross.x;
    float y0 = vCross.y;
    float yc = y0 + sink;
    float qa = (dw * dw) / (W * W) + (dy * dy) / (H * H);
    float qb = 2.0 * (w0 * dw / (W * W) + yc * dy / (H * H));
    float qc = (w0 * w0) / (W * W) + (yc * yc) / (H * H) - 1.0;
    float disc = qb * qb - 4.0 * qa * qc;
    float tEnd = disc > 0.0 ? (-qb + sqrt(disc)) / (2.0 * qa) : 0.0;
    if (dy < 0.0) tEnd = min(tEnd, y0 / -dy);
    tEnd = clamp(tEnd, 0.0, 0.6);

    float tisW = vMeta.z * clamp(sqrt(matter), 0.35, 1.0);
    float jitter = h3(vec3(gl_FragCoord.xy, seed * 31.0));
    const int STEPS = ${A.steps};
    float ds = tEnd / float(STEPS);
    vec3 Tr = vec3(1.0);
    vec3 C = vec3(0.0);
    float kD = ${f(A.density)};
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + jitter) * ds;
      float y = y0 + dy * t;
      float w = w0 + dw * t;
      float u = vU + da * t / squeeze;
      float hb = clamp(y / crest, 0.0, 1.0);
      // It lies in the lower part of the tissue, as a lens; its inner clouding (chalcedony's milky depth) is broad and
      // goes with it, drifting only slowly.
      float lat = exp(-sq(w / (0.62 * W)));
      float vert = smoothstep(-0.05, 0.15, hb) * (1.0 - smoothstep(0.62, 0.96, hb));
      float cloud = 0.72 + 0.56 * vnoise(vec3(u * 2.6, w * 8.0, hb * 1.6 + seed * 5.0 + uTime * 0.015));
      float dens = (fullness(u, Lf) * cloud * matter + traceOf(u, Lf) * tisW) * lat * vert * vMeta.w;
      if (dens > 0.001) {
        // Milky pearl where thin, lavender, then violet in its depth; the sky's light given back, never its own.
        vec3 body = mix(uPearl, uLilac, smoothstep(0.15, 0.8, dens));
        body = mix(body, uViolet, 0.6 * smoothstep(0.9, 1.8, dens));
        vec3 sig = uAbsorb * dens * kD;
        vec3 em = body * dens * kD * ${f(A.scatter)};
        C += Tr * em * ds;
        Tr *= exp(-sig * ds);
        if (max(Tr.x, max(Tr.y, Tr.z)) < 0.02) break;
      }
    }
    float aVol = 1.0 - (Tr.x + Tr.y + Tr.z) / 3.0;

    // Its skin: clear, its light quiet; where the matter fills it, a nacre's sheen at grazing angles, its colour turning
    // a little with the angle (silver-lavender, a faint blush, a faint green), never a rainbow.
    float st = fullness(vU, Lf);
    float pr = pr0 * tisW;
    float fz = vnoise(vec3(vS * 6.0, w0 * 18.0, 3.3));
    float fa = vnoise(vec3(vS * 6.0 + 0.5, w0 * 18.0, 3.3));
    float fw = vnoise(vec3(vS * 6.0, w0 * 18.0 + 0.5, 3.3));
    vec3 Nf = normalize(N + (0.4 + 0.8 * st) * ((fa - fz) * T + (fw - fz) * S));
    float graze = 1.0 - max(0.0, dot(Nf, toEye));
    float base = smoothstep(0.0, 0.35 * crest, y0);
    float skinA = pr * (0.01 + 0.16 * pow(graze, 3.0)) * base;
    float rim = smoothstep(0.86, 0.98, graze) * ${f(A.rim)} * pr * base;
    float spec = pow(max(0.0, dot(Nf, normalize(L + toEye))), 60.0) * (${f(A.spec[0])} + ${f(A.spec[1])} * st) * pr * base;
    float ph = fract(0.9 * graze + 0.12 * vS + 0.25 * vnoise(vec3(vS * 1.5, w0 * 4.0, seed * 3.0)));
    vec3 nacre = ph < 0.5 ? mix(uPearl, uBlush, smoothstep(0.0, 0.5, ph)) : mix(uBlush, uMint, smoothstep(0.5, 1.0, ph));
    nacre = mix(uPearl, nacre, 0.55);
    float sheen = ${f(A.sheen)} * pow(graze, 2.0) * st * base * (1.0 - aVol * 0.4);
    float grain = 0.6 + 0.8 * vnoise(vec3(vW.x * 70.0, vW.z * 70.0, 1.7));
    float earth = (1.0 - smoothstep(0.05 * crest, 0.5 * crest, y0)) * 0.3 * grain * pr;
    vec3 col = mix(uPearl, uLilac, 0.4) * (skinA + rim) + nacre * (spec + sheen) + (1.0 - skinA - rim) * C;
    float a = skinA + rim + sheen * 0.5 + (1.0 - skinA - rim) * aVol;
    col = uGround * earth + (1.0 - earth) * col;
    a = clamp(earth + (1.0 - earth) * a, 0.0, 1.0);
    col *= shown;
    a *= shown;
    gl_FragColor = vec4(fogged(col, a), a);
  }
`

/**
 * A point on one segment of a route, `s` m along it in its direction, on a smooth curve through its samples (a
 * Catmull-Rom spline, so its way turns continuously rather than at each sample), and its level way there.
 */
function curveAt(seg, s, out, dir) {
  const { pts, along, len } = seg.part
  const n = along.length
  const d = Math.min(len, Math.max(0, seg.forward ? s : len - s))
  let k = 0
  while (k < n - 2 && along[k + 1] < d) k++
  const span = Math.max(1e-6, along[k + 1] - along[k])
  const t = Math.min(1, Math.max(0, (d - along[k]) / span))
  const i0 = Math.max(0, k - 1)
  const i2 = Math.min(n - 1, k + 1)
  const i3 = Math.min(n - 1, k + 2)
  const t2 = t * t
  const t3 = t2 * t
  for (let c = 0; c < 3; c++) {
    const p0 = pts[3 * i0 + c]
    const p1 = pts[3 * k + c]
    const p2 = pts[3 * i2 + c]
    const p3 = pts[3 * i3 + c]
    out[c] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    dir[c] = 0.5 * (-p0 + p2 + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2)
  }
  if (!seg.forward) {
    dir[0] = -dir[0]
    dir[2] = -dir[2]
  }
  const l = Math.hypot(dir[0], dir[2]) || 1
  dir[0] /= l
  dir[1] = 0
  dir[2] /= l
}

export default function SupportSubstrateFlow({ support, rules = SUBSTRATE }) {
  const A = rules
  const camera = useThree((s) => s.camera)
  const parts = useMemo(() => {
    const R = A.rings
    const M = A.across
    // Each ring: its dome across (M + 1), then the ground beside it, two on each side.
    const K = M + 5
    const strips = A.most * A.pieces
    const V = strips * R * K
    const geo = new THREE.BufferGeometry()
    const attr = (k, n) => {
      const a = new THREE.BufferAttribute(new Float32Array(V * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, a)
    }
    attr('position', 3)
    attr('normal', 3)
    attr('aS', 1)
    attr('aU', 1)
    attr('aCross', 2)
    attr('aSize', 3)
    attr('aDir', 3)
    attr('aLook', 4)
    attr('aMeta', 4)
    attr('aFill', 2)
    attr('aBirth', 1)
    const index = []
    const quad = (a, b) => index.push(a, a + K, b, b, a + K, b + K)
    for (let p = 0; p < strips; p++) {
      const base = p * R * K
      for (let i = 0; i < R - 1; i++) {
        const a = base + i * K
        for (let j = 0; j < M; j++) quad(a + j, a + j + 1)
        quad(a + M + 1, a + M + 2)
        quad(a + M + 3, a + M + 4)
      }
    }
    geo.setIndex(index)
    geo.setDrawRange(0, strips * (R - 1) * (M + 2) * 6)
    const nacre = A.look === 'nacre'
    const optic = A.look === 'optic'
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: optic ? opticFragmentFor(A) : nacre ? nacreFragmentFor(A) : fragmentFor(A),
      fog: nacre || optic,
      uniforms: {
        ...(nacre || optic ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog) : {}),
        ...(optic ? { uC1: { value: seen(A.c1) }, uC2: { value: seen(A.c2) }, uC3: { value: seen(A.c3) }, uC4: { value: seen(A.c4) }, uC5: { value: seen(A.c5) }, uHi: { value: seen(A.hi) }, uSigma: { value: new THREE.Vector3(...A.sigma) } } : {}),
        ...(nacre ? { uViolet: { value: seen(A.violet) }, uBlush: { value: seen(A.blush) }, uMint: { value: seen(A.mint) } } : {}),
        uTime: { value: 0 },
        uChampagne: { value: seen(A.champagne) },
        uHoney: { value: seen(A.honey) },
        uDeep: { value: seen(A.deep) },
        uInclusion: { value: seen(A.inclusion) },
        uPearl: { value: seen(A.pearl) },
        uLilac: { value: seen(A.lilac) },
        uGround: { value: seen(A.ground) },
        uAbsorb: { value: new THREE.Vector3(...A.absorption) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    // Each moving parcel's route, kept so its last stretch can still be drawn as it arrives; which strips were drawn.
    return { mesh, routes: new Map(), used: new Uint8Array(strips) }
  }, [A])
  useEffect(
    () => () => {
      parts.mesh.geometry.dispose()
      parts.mesh.material.dispose()
    },
    [parts],
  )

  useFrame((state) => {
    const Sp = support
    const fr = Sp.frac ?? 1
    const now = (Sp.n ?? 0) + fr
    const { mesh, routes, used } = parts
    mesh.material.uniforms.uTime.value = state.clock.elapsedTime
    const R = A.rings
    const M = A.across
    const K = M + 5
    const at = mesh.geometry.attributes
    const P = at.position.array
    const Nn = at.normal.array
    const AS = at.aS.array
    const AU = at.aU.array
    const CR = at.aCross.array
    const SZ = at.aSize.array
    const DR = at.aDir.array
    const LK = at.aLook.array
    const MT = at.aMeta.array
    const FL = at.aFill.array
    const BI = at.aBirth.array
    const nacre = A.look === 'nacre'
    // The transfers to draw: moving parcels, and those arrived within `absorb` s; nearest the eye first.
    const list = []
    const kept = new Set()
    for (const q of Sp.parcels) {
      if (q.state !== 'moving') continue
      let route = routes.get(q.id)
      if (!route) {
        route = { segs: q.segs, total: q.segs.reduce((s, g) => s + g.part.len, 0) }
        routes.set(q.id, route)
      }
      kept.add(q.id)
      let done = 0
      for (let i = 0; i < q.seg; i++) done += q.segs[i].part.len
      const g = done + q.s + (fr - 1) * Sp.S.speed * 0.1
      const age = (now - q.born) * 0.1
      list.push({ route, g, matter: q.amount, seed: (q.id * 0.6180339) % 1, gathered: smooth(clamp01(age / A.gather)), drained: 0, at: q.p, birth: A.birth === 'emerge' ? smooth(clamp01(g / A.emergeLen)) : 1 })
    }
    for (let i = Sp.arrivals.length - 1; i >= 0; i--) {
      const a = Sp.arrivals[i]
      const age = (now - a.n) * 0.1
      if (age > A.absorb) break
      const route = routes.get(a.id)
      if (!route || age < 0) continue
      kept.add(a.id)
      // Its front has reached the receiver's foot and stays there: what is behind it draws together there, and is taken.
      list.push({ route, g: route.total, matter: a.amount, seed: (a.id * 0.6180339) % 1, gathered: 1, drained: age / A.absorb, at: [a.at[0], 0, a.at[1]], birth: 1 })
    }
    if (routes.size > 64) for (const id of [...routes.keys()]) if (!kept.has(id)) routes.delete(id)
    const cam = camera.position
    list.sort((p, q) => Math.hypot(p.at[0] - cam.x, p.at[2] - cam.z) - Math.hypot(q.at[0] - cam.x, q.at[2] - cam.z))
    const n = Math.min(list.length, A.most)
    const c = [0, 0, 0]
    const d = [0, 0, 0]
    const hide = (strip) => {
      if (!used[strip]) return
      used[strip] = 0
      const v0 = strip * R * K
      P.fill(0, 3 * v0, 3 * (v0 + R * K))
      for (let vi = v0; vi < v0 + R * K; vi++) LK[4 * vi + 2] = 0
    }
    for (let v = 0; v < A.most; v++) {
      if (v >= n) {
        for (let p = 0; p < A.pieces; p++) hide(v * A.pieces + p)
        continue
      }
      const T = list[v]
      const total = T.route.total
      // (B01's nacre: as long as it has matter, and the tissue clearing behind it.)
      const filament = A.look === 'filament' || A.look === 'optic'
      const fillLen = nacre ? A.fill * Math.pow(T.matter / A.ref, A.fillExp) : filament ? A.bodyRef * Math.pow(T.matter / A.ref, A.bodyExp) : 0
      const g0 = Math.max(0, T.g - (nacre ? Math.min(A.back + 1, fillLen * 1.2 + A.clear) : filament ? Math.min(A.back, A.leadTaper + fillLen + 2 * A.trail) : A.back))
      const g1 = Math.min(total, T.g + A.ahead)
      const pool = smooth(clamp01(T.drained / 0.45))
      const taken = smooth(clamp01((T.drained - 0.3) / 0.7))
      const squeeze = 1 - 0.75 * pool
      const swell = Math.cbrt(T.matter / A.ref) * T.gathered * (1 + 0.4 * pool) * (1 - 0.8 * taken)
      // (B02b, `birth: 'emerge'`: at its full density from the root, only its width growing as it comes out.)
      const share = Math.min(1.6, T.matter / A.ref) * (A.birth === 'emerge' ? 1 : T.gathered) * (1 + 0.6 * pool) * (1 - taken)
      const fade = 1 - smooth(clamp01((T.drained - 0.6) / 0.4))
      const footEnd = g1 >= total - 1e-6
      // The segments of its route within the stretch shown (a root, strands, a root), each drawn on its own.
      const segs = T.route.segs
      let pieces = []
      let acc = 0
      for (let i = 0; i < segs.length; i++) {
        const a = acc
        const b = acc + segs[i].part.len
        acc = b
        const lo = Math.max(g0, a)
        const hi = Math.min(g1, b)
        if (hi - lo < 1e-3) continue
        pieces.push({ seg: segs[i], a, b, lo, hi, startJ: i > 0 && lo <= a + 1e-6, endJ: i < segs.length - 1 && hi >= b - 1e-6, last: i === segs.length - 1 })
      }
      if (pieces.length > A.pieces) {
        const off = (Q) => (T.g < Q.lo ? Q.lo - T.g : T.g > Q.hi ? T.g - Q.hi : 0)
        pieces = pieces.sort((x, y) => off(x) - off(y)).slice(0, A.pieces)
      }
      for (let p = 0; p < A.pieces; p++) {
        const strip = v * A.pieces + p
        const Q = pieces[p]
        if (!Q) {
          hide(strip)
          continue
        }
        used[strip] = 1
        const len = Q.b - Q.a
        // Past a hub, each segment runs on a little and closes in a rounded end; the other segment's end lies there too.
        const e0 = Q.startJ ? Q.lo - A.cap : Q.lo
        const e1 = Q.endJ ? Q.hi + A.cap : Q.hi
        for (let i = 0; i < R; i++) {
          const gi = e0 + ((e1 - e0) * i) / (R - 1)
          const s = gi - Q.a
          if (s < 0) {
            curveAt(Q.seg, 0, c, d)
            c[0] += d[0] * s
            c[2] += d[2] * s
          } else if (s > len) {
            curveAt(Q.seg, len, c, d)
            c[0] += d[0] * (s - len)
            c[2] += d[2] * (s - len)
          } else curveAt(Q.seg, s, c, d)
          const uu = gi - T.g
          const us = uu < 0 ? uu / squeeze : uu
          // Fuller where the matter is (more in height than in width); fuller round a hub; rounded past it.
          const bump = us > 0 ? Math.exp(-((us / 0.3) ** 2)) : Math.exp(-((us / 0.8) ** 2))
          const dj = Math.min(Q.startJ ? Math.abs(s) : Infinity, Q.endJ ? Math.abs(s - len) : Infinity)
          const nodeF = Number.isFinite(dj) ? Math.exp(-((dj / A.nodeReach) ** 2)) : 0
          const x = s < 0 ? -s / A.cap : s > len ? (s - len) / A.cap : 0
          const taper = Math.sqrt(Math.max(0, 1 - x * x))
          let W = (A.wide + A.wideSwell * swell * bump) * (0.8 + 0.4 * wobble(gi * 1.3)) * (1 + A.node * nodeF) * (A.capSink ? 1 : Math.max(taper, 0.05))
          const nearFoot = footEnd && Q.last && T.drained > 0 ? pool * smooth(clamp01(1 - (Q.b - gi) / 0.6)) : 0
          W *= 1 + (A.poolWide ?? 0.3) * nearFoot
          const crest = Math.max(0.002, (A.crest + A.crestVary * wobble(gi * 1.1 + 2) + A.crestSwell * swell * bump) * (1 + A.node * nodeF) * taper * (1 - (A.poolFlat ?? 0) * nearFoot))
          const sink = A.sink + A.sinkVary * wobble(gi * 0.8 + 5)
          const H = crest + sink
          // Only its part above the ground is built: from where its dome meets the ground, over its crest.
          const th0 = Math.asin(Math.min(0.999, sink / H))
          const wg = W * Math.cos(th0)
          const sx = d[2]
          const sz = -d[0]
          // The ground's own slope across it, found either side.
          const gL = Sp.groundAt(c[0] - sx * wg, c[2] - sz * wg)
          const gR = Sp.groundAt(c[0] + sx * wg, c[2] + sz * wg)
          const slope = (gR - gL) / Math.max(2 * wg, 1e-4)
          const gC = 0.5 * (gL + gR)
          // Its ends fade where it only stops being shown (not at a hub, nor at a resident's foot).
          const gc = Math.min(Q.hi, Math.max(Q.lo, gi))
          const edge = Math.max(0, Math.min(1, (gc - g0) / (g0 <= 1e-6 ? 0.05 : 0.5), (g1 - gc) / (footEnd ? 0.05 : 0.5)))
          // Past a hub, where another segment's end lies too: half.
          // Where segments meet: M5B7 weighs all of it (past the hub, half); M5B8 its tissue and its matter apart. Near a
          // hub both segments' tissue lies there, so each counts half; its matter is drawn by one segment only, but past
          // the hub both segments' ends hold it, so there each counts half.
          const inCap = s < 0 || s > len
          let weight = 1 - 0.5 * smooth(clamp01(x * 1.5))
          let tisW = 1
          let matW = 1
          if (A.junctionReach > 0) {
            const meet = Number.isFinite(dj) ? 0.5 + 0.5 * smooth(clamp01(dj / A.junctionReach)) : 1
            const capFade = A.capSink ? 1 - smooth(clamp01(x)) : weight
            weight = 1
            tisW = capFade * (inCap ? Math.min(meet, 0.5) : meet)
            matW = capFade * (inCap ? 0.5 : 1)
          }
          const shown = fade * edge
          const fill = (vi, w, y, nx, ny, nz, ww, skirt) => {
            P[3 * vi] = c[0] + sx * w
            P[3 * vi + 1] = gC + slope * w + y
            P[3 * vi + 2] = c[2] + sz * w
            Nn[3 * vi] = nx
            Nn[3 * vi + 1] = ny
            Nn[3 * vi + 2] = nz
            AS[vi] = gi
            AU[vi] = us
            CR[2 * vi] = w
            CR[2 * vi + 1] = y
            SZ[3 * vi] = ww
            SZ[3 * vi + 1] = H
            SZ[3 * vi + 2] = sink
            DR[3 * vi] = d[0]
            DR[3 * vi + 1] = d[2]
            DR[3 * vi + 2] = slope
            LK[4 * vi] = T.seed
            LK[4 * vi + 1] = share
            LK[4 * vi + 2] = shown
            LK[4 * vi + 3] = squeeze
            MT[4 * vi] = skirt
            MT[4 * vi + 1] = weight
            MT[4 * vi + 2] = tisW
            MT[4 * vi + 3] = matW
            FL[2 * vi] = fillLen
            FL[2 * vi + 1] = filament ? pool : 0
            BI[vi] = T.birth
          }
          const base = (strip * R + i) * K
          for (let j = 0; j <= M; j++) {
            const th = th0 + ((Math.PI - 2 * th0) * j) / M
            const ca = Math.cos(th)
            const sa = Math.sin(th)
            // (The normal of the dome on the sloping ground.)
            const a = H * ca - slope * W * sa
            const b = W * sa
            const l = Math.hypot(a, b) || 1
            fill(base + j, W * ca, H * sa - sink, (sx * a) / l, b / l, (sz * a) / l, W, 0)
          }
          // The ground beside it, just above the ground.
          const ws = [-(wg + A.skirt), -wg, wg, wg + A.skirt]
          for (let j = 0; j < 4; j++) fill(base + M + 1 + j, ws[j], 0.004, 0, 1, 0, wg, 1)
        }
      }
    }
    for (const k of ['position', 'normal', 'aS', 'aU', 'aCross', 'aSize', 'aDir', 'aLook', 'aMeta', 'aFill', 'aBirth']) at[k].needsUpdate = true
  })

  return <primitive object={parts.mesh} />
}

/** A smooth, uneven value along a route (0..1), the same wherever on the ground it is read. */
function wobble(x) {
  const i = Math.floor(x)
  const t = smooth(x - i)
  const h = (k) => {
    const s = Math.sin(k * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  return h(i) * (1 - t) + h(i + 1) * t
}

function clamp01(x) {
  return Math.min(1, Math.max(0, x))
}

function smooth(x) {
  return x * x * (3 - 2 * x)
}
