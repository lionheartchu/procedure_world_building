import { DEFAULT_PARAMS, DEFAULT_SCATTER, DEFAULT_SIM, SCATTER_GROUND } from '../worldDefaults'
import { START, chooseResidents } from './lifecycle'
import { FOLD } from './habitatSpaces'
import { shallows } from './habitatWorld'

/**
 * The Habitat, v0 (docs/12-habitat-v0.md): a curated world to be in, in
 * first person. It is Explore's own world, derived by the same code, with
 * what it depends on pinned here, so a change to Explore's defaults never
 * moves it.
 *
 * The world: seed 42, colony seed 7, 40 s of History. Four colonies: three
 * gathered in the south (0–2, one place), one alone on the northern bank
 * (3), with a shallow basin, an islet and a peninsula between.
 */
export const HABITAT = {
  params: { ...DEFAULT_PARAMS, seed: 42, elevation: 2.7, waterLevel: 0.5, resolution: 224 },
  simParams: { ...DEFAULT_SIM },
  scatter: { ...DEFAULT_SCATTER, view: 'all', seed: 7, history: 40, growth: 1, streams: 2 },
  ground: { ...SCATTER_GROUND, underwater: 0 },
  /** The air: Explore's defaults, without the air's own skins (only the lifecycle's films fly). */
  air: { density: 0.6, drift: 0.5, curl: 0.5, wisps: 0.5, wispStrength: 0.5, colony: 0.6, haze: 0.5, fragments: false },
  /**
   * Two lifecycle patches, each its own simulation with its own residual
   * grid: matter in one never reaches the other (their colonies are 17
   * units apart, and neither patch reads the other's ground).
   *   - colony 0: study 10's patch as it is (its first holds 14, 110, 210 s)
   *   - colony 3: its one free veil, first holding 90 s, so the two are out of
   *     step from the start: a starting state of its own, not a delay
   */
  patches: [
    { colony: 0, seed: 7 },
    { colony: 3, seed: 10, holds: [90] },
  ],
  /** The warm accent on real exchanges (LifecycleLayer WARM): 1, at the edge. */
  warm: 1,
  /** The encounter: on the northern colony, its tallest veil that no patch takes. */
  encounter: { colony: 3 },
  /** Where the visitor arrives: on the islet, between the two places, looking south at the gathered colonies. */
  arrival: { p: [4.4, 0, 1.4], look: [0.4, 0.55, 7.6] },
  /** Rendering: first person needs no thumbnail buffer and no orbit; the pixel ratio is capped. */
  render: { dpr: [1, 1.5], preserve: false, orbit: false, fog: 0.03 },
  /** Films: the back-lit rim and fold light fade within these distances of the camera (units). */
  nearFade: [0.8, 4.0],
}

/** The encounter's membrane: the colony's tallest secondary veil that no lifecycle patch takes as a resident. */
export function chooseEncounter(scatter, colony) {
  const residents = new Set(chooseResidents(scatter, colony))
  return (
    scatter.layers.bloom.instances
      .filter((b) => b.colony === colony && b.role === 'secondary' && !residents.has(b))
      .sort((a, b) => b.height - a.height)[0] ?? null
  )
}

/* --- spatial studies (docs/13-habitat-spaces.md) -------------------------- */

/**
 * The Habitat's spaces: v0 (the baseline above) and two spatial studies.
 * Each study is a world configuration plus one organising rule; its
 * patches, encounter and arrival are chosen by rule from whatever world
 * that configuration makes (lib/habitatSpaces.js), not from colony indices.
 *
 * Everything not listed here (air, rendering, controls, body) is the same
 * for all three, so they compare as spaces.
 */
const STUDY = {
  simParams: HABITAT.simParams,
  scatter: HABITAT.scatter,
  ground: HABITAT.ground,
  air: HABITAT.air,
  warm: HABITAT.warm,
  render: HABITAT.render,
  nearFade: HABITAT.nearFade,
  waterCue: true,
}

export const SPACES = {
  v0: { ...HABITAT, key: 'v0', organise: null, waterCue: false },
  /**
   * A, terrain-led: the landform folded at its midline (the `ridge` shaping)
   * into long low banks around shallow pockets, the water raised to meet
   * them. Chosen by a search for 40–70% land, at least three enclosed
   * pockets, little open water at the edge and at least three colonies:
   * seed 3 gave 65% land, five pockets, five colonies. Its vertical scale
   * is lowered (2.7 → 1.8) so the banks stand about twice eye height (90th
   * percentile 0.9 above the water) at a median slope of 28° rather than
   * 39°: banks to be among, not mountains. The fold's crest is rounded
   * (FOLD), which removes the ridge's saw-tooth crests and widens the banks,
   * so the water is raised a little (0.6 → 0.64): 72% land, five colonies,
   * five necks, two separate patches. Thresholds (pairs of veils) stand
   * at the necks between pockets.
   */
  a: {
    ...STUDY,
    key: 'a',
    title: 'A · terrain-led',
    params: { ...DEFAULT_PARAMS, seed: 3, shaping: 'ridge', shapingOp: FOLD, shapingAmount: 1.8, waterLevel: 0.64, landformScale: 1.8, elevation: 1.8, resolution: 224 },
    organise: 'thresholds',
  },
  /**
   * B, tissue-led: an open landform (the default `power` shaping, broad and
   * unfolded, the water a little lower), with three vessels across its
   * shores. Chosen by a search for 45–72% land where three vessels that
   * lead to land across the water, and two separate patches, fit: seed 3
   * gave 64% land and five colonies. (A shares the seed, not the landform:
   * its scale and shaping differ.)
   */
  b: {
    ...STUDY,
    key: 'b',
    title: 'B · tissue-led',
    params: { ...DEFAULT_PARAMS, seed: 3, shaping: 'power', shapingAmount: 1.2, waterLevel: 0.42, elevation: 2.7, resolution: 224 },
    organise: 'vessels',
  },
  /**
   * C, soft basin and emergent canopy (docs/14-habitat-c.md): a gently
   * varied landform with shallow pockets, and one large asymmetric membrane
   * rooted into a bank and opening over the shallows. Chosen by a search for
   * a median slope ≤ 12° (90th percentile ≤ 22°), 50–82% land, enclosed
   * shallow water, little open water at the edge, two separate patches and a
   * place for the canopy: seed 11 gave 80% land, four pockets (90% of the
   * water within 0.31 of the surface), slopes 10° (median) and 20° (90th
   * percentile), five colonies. Moves smoothly (presence.js SMOOTH).
   */
  c: {
    ...STUDY,
    key: 'c',
    title: 'C · soft basin, emergent canopy',
    params: { ...DEFAULT_PARAMS, seed: 11, shaping: 'power', shapingAmount: 1.0, waterLevel: 0.44, landformScale: 1.8, elevation: 1.9, resolution: 224 },
    organise: 'canopy',
    motion: 'smooth',
  },
  /**
   * C1, the working foundation (docs/16-habitat-foundation.md): C's world
   * and ecology, moving smoothly, in the foundation look, with the giant
   * canopy retired (still composed, so the arrival and the comparison
   * viewpoints are C's, but neither drawn nor met), and the far field drawn
   * in the slab ground's own material (Terrain `farGround`).
   */
  c1: {
    ...STUDY,
    key: 'c1',
    title: 'C1 · foundation (working)',
    params: { ...DEFAULT_PARAMS, seed: 11, shaping: 'power', shapingAmount: 1.0, waterLevel: 0.44, landformScale: 1.8, elevation: 1.9, resolution: 224 },
    organise: 'canopy',
    motion: 'smooth',
    lookKey: 'foundation',
    hideCanopy: true,
    farTerrain: true,
  },
  /**
   * D, a distributed living world (docs/17-habitat-d.md): 48 units of rises
   * and connected shallows instead of 26, colonies across them in groups and
   * alone, each begun at its own age, and a horizon of low hills and a far
   * range. Chosen by a search (seeds 1–16, water 0.53/0.56, the landform
   * drawn out, with the shallows) for 35–60% water mostly in one connected body, 90% of it
   * under 0.5 deep, gentle land, colonies on three or more rises in all four
   * quarters with some alone and some grouped (unevenly spaced), and five
   * or more lifecycles: seed 12 gave 45% water (85% of it connected, 90% of
   * it within 0.2 of the surface), slopes 5° (median) and 13° (90th
   * percentile), and thirteen colonies.
   */
  d: {
    ...STUDY,
    key: 'd',
    title: 'D · distributed (first playable)',
    size: 48,
    bound: 22.6,
    params: {
      ...DEFAULT_PARAMS,
      seed: 12,
      shaping: 'power',
      shapingAmount: 1.0,
      shapingOp: shallows({ level: 0.56, keep: 0.4 }),
      stretch: { ratio: 0.55, angle: 0.4 },
      relief: { deepen: 0.05, shelf: 0.004 },
      waterLevel: 0.56,
      landformScale: (1.8 * 48) / 26,
      detailScale: (6.4 * 48) / 26,
      elevation: 1.9,
      resolution: 416,
      historyRes: 256,
    },
    // More membranes to a colony than elsewhere (bloomAmount 0.85, not 0.5):
    // D's colonies are many and small, and at 0.5 each had one veil free
    // to live a lifecycle; at 0.85, two or three.
    scatter: { ...STUDY.scatter, streams: 3, streamFlow: 0.6, bloomAmount: 0.85, colonyMax: 16, gatherBy: 'land', deplete: 0.75 },
    organise: 'distributed',
    motion: 'smooth',
    lookKey: 'open',
    farTerrain: true,
    /** The oldest colony has lived this long (simulated seconds) when the visitor arrives; see colonyAges. */
    age: { span: 900 },
    /** Residue no colony holds: up to this many places (strayResidue's own rule). */
    residue: { most: 14 },
    /** The land past the slab (lib/farField.js horizonRise). */
    horizon: {
      seed: 12,
      reach: 46,
      widest: 6,
      sinkFrom: 28,
      sinkTo: 60,
      sink: 0.25,
      flatten: 0.3,
      ring: { inner: 44, outer: 250, segments: 360, rings: 40 },
      hills: { from: 40, to: 75, height: 4, scale: 0.03 },
      range: { from: 95, to: 150, height: 15, scale: 0.012, fall: [200, 240] },
    },
  },
}

/**
 * D1 (docs/18-habitat-d1.md): D's world exactly — the same landform,
 * colonies, ages, lifecycles and rules — seen in a look with more depth
 * (`open1`), and with the lifecycles' passage drawn to be read from eye
 * height (`legible`: a film laid over the scene rather than screened, the
 * mark it leaves on its resident, a resident bent by the air its films
 * ride, and the warm accent's whole passage, variant 6). Nothing in the
 * ecology differs from D.
 */
SPACES.d1 = {
  ...SPACES.d,
  key: 'd1',
  title: 'D1 · hierarchy, one legible passage',
  lookKey: 'open1',
  legible: true,
  warm: 6,
}

/* --- visual comparisons (docs/15-habitat-c-visual.md) ---------------------- */

/**
 * Looks to compare on any Habitat page (`?look=soft`); none by default, so
 * every space looks as it did. Each changes only existing values:
 *
 *   - openness: the scene's membrane openness (bloomOpenness), below the
 *     point where the film shader cuts lace (open × 1.6 < 0.35), so no
 *     membrane is perforated; the closed sheet's light thin spots fainter
 *   - films a little quieter (their gain), so they are not near white
 *   - ground: untouched ground in the Dormant reading less dark (0.38 of the
 *     ramp → 0.62), the shadow grading's navy push eased, the water's veil
 *     thinned toward violet (Explore's own Underwater visibility)
 *   - sky, fog and background from near-black navy toward violet, the water
 *     reflecting the same horizon, the far field in the same tones; the sky
 *     dome written in the output colour space (Atmosphere `encode`), which
 *     in Explore it is not, so it shows about three times darker than its
 *     authored colours
 */
export const LOOKS = {
  soft: {
    openness: 0.2,
    form: { filmGain: 0.72, spots: 0.35 },
    ground: { dormant: 0.56, grade: 0.5, underwater: 0.3, water: 0.82, skyHorizon: '#4E4A82' },
    render: { background: '#141228', haze: '#35325F', sky: { horizon: '#4E4A82', zenith: '#110F25', encode: true } },
    far: { low: '#5A5690', high: '#7671A8', submerged: '#3A3766', sink: 0.5, flatten: 0.45 },
  },
  /**
   * The working foundation's look (docs/16-habitat-foundation.md): soft's
   * corrections kept (the sky written in the output colour space and moved
   * to violet, the ground lifted, perforation reduced), with tonal depth
   * given back — a darker zenith, more of the shadow grading, deeper water,
   * a little less mist and fog — and openness only just under the lace
   * threshold, so the few most open veils (the ones farthest up from the
   * water, where placement meant lace) keep a few small openings.
   */
  foundation: {
    openness: 0.3,
    form: { filmGain: 0.8, spots: 0.4 },
    ground: { dormant: 0.5, grade: 0.65, underwater: 0.22, water: 0.85, skyHorizon: '#4A4680', edgeQuiet: 1 },
    render: { background: '#100E22', haze: '#2D2A54', fog: 0.026, sky: { horizon: '#4A4680', zenith: '#0C0A1D', encode: true } },
    air: { haze: 0.35 },
    far: { sink: 0.5, flatten: 0.45 },
  },
}

/**
 * D's look: open. The sky light at the horizon and deepening upward (three
 * stops, as the earlier Trace Habitat's), a pearl glow low on the side the
 * light comes from, pale violet haze so distance lightens rather than
 * darkens, thinner fog so the far colonies and the range read, the ground
 * lifted to sit under that sky, the water reflecting it, and no drawn
 * waterline (the visitor's ring stays).
 */
LOOKS.open = {
  openness: 0.3,
  form: { filmGain: 0.8, spots: 0.4 },
  ground: {
    dormant: 0.85,
    grade: 0.35,
    underwater: 0.3,
    water: 0.8,
    skyHorizon: '#D6CFEA',
    skyZenith: '#8A84C0',
    waterShallow: '#6A64A6',
    waterDeep: '#4D4890',
    // The ramp lifted (D's water is shallow, so its bed lies in what was the
    // dark submerged band; here it is a violet a step below the wet margin),
    // and the ground's own light paler and less blue: the dim blue light the
    // other looks use multiplied with the violet ramp into deep indigo.
    colours: {
      uDeepBasin: '#4A4682',
      uSubmerged: '#6E68A6',
      // Wet ground a little darker than dry, never a pale band at the shore.
      uWetMargin: '#7A74AF',
      uFlats: '#8A84BA',
      uMidLavender: '#A39CCD',
      uCrest: '#D2CBEE',
      uSkyAmbient: '#AFA9D6',
      uGroundAmbient: '#5A5590',
      uLightColor: '#E2DBF1',
    },
    edgeQuiet: 1,
    cueLine: 0,
    farDissolve: [215, 248],
  },
  render: {
    background: '#D6CFEA',
    haze: '#C3BCE0',
    fog: 0.0105,
    far: 420,
    sky: { horizon: '#DAD3EC', mid: '#B2AAD9', zenith: '#827CBB', glow: '#EEEAF6', glowDir: [-0.6, 0, -0.55], encode: true },
  },
  air: { haze: 0.35 },
}

/**
 * M1 (docs/19-collective-morphogenesis.md): an exploration, not a world. D1
 * exactly, with one addition: the lifecycles share a commons (lib/morph.js),
 * a cue breathed into the air where a film comes away and carried downwind,
 * which residents gather and answer by their own state. Two new rules,
 * here only; matter, its accounting and every other rule as in D1. The cue
 * is drawn as tinted air (components/MorphAir.jsx).
 */
SPACES.m1 = {
  ...SPACES.d1,
  key: 'm1',
  title: 'M1 · a shared cue in the air (exploration)',
  morph: true,
}

/**
 * M2 (docs/20-cue-flow.md): M1's simulation exactly, drawn differently. The
 * cue is not drawn as puffs (MorphAir) but in the air's own wisps
 * (AirWisps `cue`): their idle release points let out the cue's air where
 * films have lately come away, and every wisp grain passing through the
 * simulated cue takes its colour; the wisps' colony air follows the
 * visitor's nearest colonies. A visual exploration; nothing simulated
 * differs from M1.
 */
SPACES.m2 = {
  ...SPACES.m1,
  key: 'm2',
  title: 'M2 · the cue in the moving air (visual exploration)',
  cueAir: 'wisps',
}

/**
 * The Habitat that `/habitat` opens: the site's own, where its Habitat tab
 * leads. Featuring another space means changing only this; every space
 * keeps its own route, `/habitat/<key>`, as well.
 */
// M3S (docs/27-sheath-and-passage.md), the latest checkpoint; M2 until then.
// (Final Review, 2026-12-02: the approved Accreted Habitat, ahab9 (docs 66–74). M3S stays at /habitat/m3s.)
export const FEATURED = 'ahab9'

/**
 * M3 (docs/21-habitat-m3.md): M2 with three changes, none to the ecology:
 *   - the thin white line where the slab meets the far ground sealed (a
 *     skirt hung from the far ground's inner edge: `seal`, buildFarField)
 *   - calmer water (`open2`): D1's swell and bed darkening made broad
 *     blotches and far bands; both eased, the depth kept
 *   - the cue drawn the same wherever the visitor stands (`cueGlobal`: the
 *     most active, not the nearest), and the residue and old contours drawn
 *     by how long they have lain (`residueAge`), so the ecology's recent
 *     past reads at any moment
 */
SPACES.m3 = {
  ...SPACES.m2,
  key: 'm3',
  title: 'M3 · coherent ground, readable time (exploration)',
  lookKey: 'open2',
  seal: 0.6,
  cueGlobal: true,
  residueAge: true,
}

/**
 * D1's look: open, given depth. The same sky, a step less white at the
 * horizon, its glow no longer clipping on the light's side; a thicker haze a
 * shade deeper than the horizon, so distance lightens into layered
 * silhouettes instead of white; the ground lit on its smooth normal with its
 * relief read more steeply, damp near the water and deeper under it, the
 * record paler where it lies; water reflecting a little less sky; and the
 * forms that lie on the ground (residue, footings, the colonies' skin) lit
 * by the ground's own light, not the darker light the other looks use.
 */
const OPEN1_LIGHT = { sky: '#A29CCE', ground: '#5A5590', color: '#E2DBF1' }
LOOKS.open1 = {
  ...LOOKS.open,
  form: {
    ...LOOKS.open.form,
    light: {
      // Plates and grains part of the way: fully lit they read as pale glass among the veils.
      sediment: { sky: '#8C86C0', ground: '#4D497A', color: '#CDC6E8' },
      solid: OPEN1_LIGHT,
      // The colonies' ground skin part of the way (fully lit it read as a white disc); the residue fully.
      tissue: { sky: '#837DB8', ground: '#47436F', color: '#C6BFE4' },
      deposit: OPEN1_LIGHT,
      // Strands lifted only part of the way: they stay the darkest line in a colony, its structure.
      tension: { sky: '#77729F', ground: '#3B3866', color: '#B6AFD8' },
    },
  },
  ground: {
    ...LOOKS.open.ground,
    smoothLight: 1,
    reliefLight: 1.6,
    // Damp band (units above the water), how much darker, its sheen, the bed's depth scale.
    wet: [0.15, 0.3, 0.3, 0.08],
    dryTint: [1.05, 1.0, 0.99],
    recordGain: 0.35,
    colours: { ...LOOKS.open.ground.colours, uSkyAmbient: '#A29CCE', uSedimentTint: '#CEC6EA' },
    skyHorizon: '#CFC7E6',
    reflect: 0.9,
    skyLift: 0.06,
    // The water a deeper violet than the ground beside it, and more of a
    // veil, so near water lies over the bed as a surface of its own and far
    // water turns to the sky it reflects.
    waterShallow: '#544E98',
    waterDeep: '#463F88',
    veil: [0.38, 0.58],
    swell: 2.2,
  },
  render: {
    ...LOOKS.open.render,
    haze: '#BCB4DC',
    fog: 0.019,
    sky: { horizon: '#D3CBE8', mid: '#B0A8D8', zenith: '#827CBB', glow: '#EDE6F3', glowDir: [-0.6, 0, -0.55], glowGain: 0.45, encode: true },
  },
}

/**
 * M3's look: D1's, with the water calmer. D1's swell (2.2) laid the sky's
 * gradient over the shallows in broad light and dark blotches, and its bed
 * darkened over 0.08 units of depth, so every ripple of the shallow bed
 * showed as a band. The swell is D's again (0.9) and the bed deepens over
 * 0.2 units: the water stays deeper than the ground beside it.
 */
LOOKS.open2 = {
  ...LOOKS.open1,
  ground: {
    ...LOOKS.open1.ground,
    swell: 0.9,
    wet: [0.15, 0.3, 0.3, 0.2],
  },
}

/**
 * M3R (docs/21-habitat-m3.md, "M3R"): M3 at close range. Its world,
 * simulation, palette and light exactly; what changes is how they read from
 * a visitor's eye height:
 *   - the shoreline: the water's depth from the ground exactly as the
 *     terrain draws it (`exactDepth`; the simulation's 8-bit, coarser copy
 *     cut its edge into steps), and the damp ground running on under the
 *     water (`wetJoin`; D1's damp band stopped at the line, a hard edge)
 *   - the water: as opaque as the eye's path through it (`clear`: shallows
 *     seen from above clear to their bed, water at a slant dense), with a
 *     fine ripple near the eye; the ground a fine grain there (`nearGrain`)
 *   - a sheet near the eye thinning (`nearAlpha`), so passing one does not
 *     fill the view with a pale wall
 *   - the lifecycle residents drawn for close range (`closeRange`,
 *     LifecycleLayer): their posture rising and opening, sagging, lying
 *     down onto the ground under them, as one bend that keeps the sheet's
 *     length; their sheet closed but where their films left
 */
LOOKS.open3 = {
  ...LOOKS.open2,
  form: { ...LOOKS.open2.form, nearAlpha: [0.35, 1.3, 0.3] },
  ground: {
    ...LOOKS.open2.ground,
    exactDepth: true,
    wetJoin: 1,
    clear: [0.22, 0.35, 1.2, 5],
    nearGrain: [0.3, 1.5, 5],
  },
}

SPACES.m3r = {
  ...SPACES.m3,
  key: 'm3r',
  title: 'M3R · close range (refinement of M3)',
  lookKey: 'open3',
  closeRange: true,
}

/**
 * M3E (docs/22-habitat-m3e.md): M3R with one encounter, a prototype. Its
 * world, simulation and look are M3R's, with:
 *   - `encounter`: whichever standing resident the visitor comes near yields
 *     to them, as its own tension (its matter, its stage) has it
 *     (ResidentEncounter, lib/encounter.js); nothing it does reaches the
 *     lifecycle
 *   - `kinFilms`: the films a resident releases drawn as pieces of its own
 *     sheet, as large as the matter they carry (the air's opal skins read as
 *     soap bubbles)
 *   - `unstick`: walking along or under a form no longer braked by the body's
 *     height spring pressing into it (lib/presence.js)
 *   - `live` (look): a live site's light in the membranes' own pale tone, not
 *     mint, which on these pale skies read as the cue's ice blue
 */
LOOKS.open3e = {
  ...LOOKS.open3,
  form: { ...LOOKS.open3.form, live: '#DCD5F2' },
}

SPACES.m3e = {
  ...SPACES.m3r,
  key: 'm3e',
  title: 'M3E · an encounter (prototype)',
  lookKey: 'open3e',
  encounter: true,
  kinFilms: true,
  unstick: true,
}

/**
 * M3N (docs/24-noticing.md): M3E, with residents noticing the visitor before
 * any touch (`notice`, lib/notice.js). The nearest one or two frost on the
 * visitor's side, as densely as the matter they hold, and draw back as
 * their tension has it; old contours frost faintly as they are passed.
 * Presentation only: the simulation is M3E's exactly.
 */
SPACES.m3n = {
  ...SPACES.m3e,
  key: 'm3n',
  title: 'M3N · noticed (prototype)',
  notice: true,
}

/**
 * M3L (docs/25-living-membrane.md): M3N with its residents drawn as living
 * membranes (`living`, LifecycleLayer): fluted and ruffled as deep as the
 * matter they hold, gathering when noticed and opening again after. And an
 * arrival that looks along a short walk past two standing residents
 * (`arriveAt`: where, and what it looks at). Presentation only: the
 * simulation is M3N's (and M3E's) exactly.
 */
SPACES.m3l = {
  ...SPACES.m3n,
  key: 'm3l',
  title: 'M3L · living membrane (prototype)',
  living: true,
  // On open ground between colonies 2 and 4, looking along a short walk to
  // colony 4's #7 (about five units ahead) and colony 5's #3 beyond it.
  arriveAt: { at: [-6.2, 3.4], look: [-0.5, 0.6, 4.7] },
}

/**
 * M3C (docs/26-colony-motion.md): M3L refined toward the colony encounter
 * study, a prototype. The membranes' folds broader and turning across them,
 * gathering into a cupped shell (`living: 'fan'`); and the colony's strands
 * that end in the air drawn as tendrils, each drifting on its own and
 * briefly registering a stranger before it returns to its drift
 * (`tendrils`, lib/tendrils.js). Presentation only: the simulation is
 * M3N's exactly.
 */
SPACES.m3c = {
  ...SPACES.m3l,
  key: 'm3c',
  title: 'M3C · colony motion (prototype)',
  living: 'fan',
  tendrils: true,
}

/**
 * M3S (docs/27-sheath-and-passage.md): M3C with its tendrils grown out of
 * the colony rather than set on it, and its films' real passage drawn to be
 * followed, a prototype. Presentation only: the simulation is M3N's
 * exactly, and nothing travels along a tendril.
 *   - `tendrils: 'sheath'`: a ribbon of membrane at a reach's root, an
 *     anchor's crest carried on past its lip as a blade, one continuous
 *     taper to a teardrop bulb grown from the tip, no branchlets, and a
 *     gentler registering (no periscope lift)
 *   - `passage`: a film as it comes away (a thin film's colours round the
 *     opening it leaves), in flight (bands of the same colours crossing it
 *     as far as it actually travels, and a fine fading trace of the path
 *     it took), and as it settles (it spreads and clears into the residue)
 */
SPACES.m3s = {
  ...SPACES.m3c,
  key: 'm3s',
  title: 'M3S · sheathed tendrils, a visible passage (prototype)',
  tendrils: 'sheath',
  passage: true,
}

/**
 * M3T (docs/29-habitat-composition.md): M3S with Study 28E's forms as
 * tendencies some colonies take, a composition study
 * (lib/habitatComposition.js): a whorl round the most mature colonies'
 * anchors, their membranes (residents too) in its members' shape; silk flung
 * downwind between colonies; an old colony's heap fused into porous cells.
 * The simulation is M3S's exactly; the forms are placed once and drawn.
 */
SPACES.m3t = {
  ...SPACES.m3s,
  key: 'm3t',
  title: 'M3T · 28E as tendencies (composition study)',
  tendencies: true,
}

/**
 * M3U (docs/28f-cellular-accretion.md): M3T with 04 at three of the old colonies' heaps, not two, and what
 * grows there chosen in the page: 28B's porous cells, 04A (a fused cellular body) or 04B (an accreted
 * cellular colony), and the core's material on or off. A preview for Study 28F; M3T is unchanged.
 */
SPACES.m3u = {
  ...SPACES.m3t,
  key: 'm3u',
  title: 'M3U · 04 as cellular accretion (preview)',
  tendencies: { cells: { most: 3 } },
}

/**
 * M3V (docs/28g-porous-accretive-membrane.md): M3U's places for 04, with Study 28G's 04C (a porous accretive
 * membrane) first and 28B's 04, 04A and 04B a toggle away. A preview; M3U and M3T are unchanged.
 */
SPACES.m3v = {
  ...SPACES.m3t,
  key: 'm3v',
  title: 'M3V · 04C porous accretive membrane (preview)',
  tendencies: { cells: { most: 3, variants: ['28b', 'a', 'b', 'c'], initial: 'c' } },
}

/**
 * M3W (docs/28h-membrane-hierarchy.md): M3U's places for 04, with Study 28H's 04C′ first, and 28G's 04C and
 * 28B's 04 a toggle away. A preview; M3V, M3U and M3T are unchanged.
 */
SPACES.m3w = {
  ...SPACES.m3t,
  key: 'm3w',
  title: 'M3W · 04C′ membrane hierarchy (preview)',
  tendencies: { cells: { most: 3, variants: ['28b', 'c', 'c2'], initial: 'c2' } },
}

/**
 * M3X (docs/28i-membrane-signal.md): M3W's places for 04, with Study 28I's 04C′, whose membrane signals the
 * Habitat's own exchanges near it (a film settling: inward from where it landed; a resident taking matter up:
 * outward from its core), read from the lifecycles' logs; 28H's 04C′ a toggle away. A preview; M3W and the
 * rest are unchanged, and nothing here reaches the simulation.
 */
SPACES.m3x = {
  ...SPACES.m3t,
  key: 'm3x',
  title: 'M3X · 04C′ membrane signal (preview)',
  tendencies: { cells: { most: 3, variants: ['c2', 'c3'], initial: 'c3' } },
}

/**
 * M3Y (docs/28j-tissue-transmission.md): M3X's places, with Study 28J's 04C′, whose exchanges are carried
 * through its tissue (a film settling: in at the young body nearest where it landed, along its path to the
 * core, gathered, and out again; a resident forming: gathered in the core, sent out most toward the young body
 * nearest it); 28I's a toggle away. A preview; M3X and the rest are unchanged.
 */
SPACES.m3y = {
  ...SPACES.m3t,
  key: 'm3y',
  title: 'M3Y · 04C′ tissue transmission (preview)',
  tendencies: { cells: { most: 3, variants: ['c3', 'c4'], initial: 'c4' } },
}

/**
 * M3Z (docs/28k-grown-membrane.md): M3T's places for 02 (downwind from a colony toward the next), with Study
 * 28K's grown membranes: B (growth alone), D (growth with tension and nodes), E (convolute: rolled, unrolling) and F
 * (E swollen where its matter flows), 28E's silk a toggle away. A
 * preview; M3T and the rest are unchanged.
 */
SPACES.m3z = {
  ...SPACES.m3t,
  key: 'm3z',
  title: 'M3Z · 02 grown (preview)',
  tendencies: { silks: { variants: ['28e', 'b', 'd', 'e', 'f', 'g', 'g2', 'g4', 'g5'], initial: 'g5' } },
}

/**
 * M4 (docs/30-living-perception.md): the integrated composition. M3T's world, simulation and look, with what the
 * studies settled on at their places: 01 as M3T's whorls; 04 as Study 28J's 04C′ (its tissue carrying the
 * exchanges near it, M3Y's `c4`); 02 as Study 28K's G5 (M3Z's `g5`), aimed from its colony along where the
 * commons' cue has actually passed before arrival (`aim02`: the air's waves bend that path away from the straight
 * line to the next colony, which M3T's places follow). No toggles: one of each. M3T and the previews are unchanged.
 */
SPACES.m4 = {
  ...SPACES.m3t,
  key: 'm4',
  title: 'M4 · integrated composition',
  tendencies: { cells: { most: 3, variants: ['c4'], initial: 'c4' }, silks: { variants: ['g5'], initial: 'g5' } },
  // 02 aimed from its colony along where the cue has actually passed (the commons' record before arrival).
  aim02: true,
}

/**
 * M4L (docs/30-living-perception.md): M4 with a first prototype of living perception. 02 registers the commons'
 * cue (lib/morph.js) as it passes through it along the air (`cue02`, CueDriver): the tissue fills a little where
 * the cue is, a thin film's colours where it is arriving, and a faint pearl where much has passed over the
 * world's life. Read only: the simulation is M4's (M3T's) exactly.
 */
SPACES.m4l = {
  ...SPACES.m4,
  key: 'm4l',
  title: 'M4L · living perception: the cue’s passage (prototype)',
  cue02: true,
}

/**
 * M4C (docs/31-ecological-legibility.md): M4L made legible, a prototype. The commons' cue drawn in the air for a
 * visitor (`cueVeil`: each puff it carries a few soft veils where it is, as wide and strong as it is); a resident's
 * stain as a receiver's response (`cueLegible`: a little more while it gathers the cue, more as it lets go at it);
 * 02 (G5) in the residents' light and fuller where it carries (`grown02Look: 'legible'`). Read only: the
 * simulation is M4's (M3T's) exactly. A verification overlay of the commons, apart from what a visitor sees:
 * `?cuedebug`, or `window.__cueDebug = true`.
 */
SPACES.m4c = {
  ...SPACES.m4l,
  key: 'm4c',
  title: 'M4C · the cue made legible (prototype)',
  cueVeil: true,
  cueLegible: true,
  grown02Look: 'legible',
}

/**
 * M4M (docs/32-material-cycle.md): M4C with the material cycle drawn as revised (`cycle`, to compare in place
 * with M4C's own presentation): matter alone warm, and only while it crosses or newly lies; the cue's veils
 * quieter; 04C′ carrying no exchange from the lifecycles (they move no matter through it). The same world,
 * simulation and arrival (looking at colony 4's #7, whose films become #8: from about 147 s after arrival).
 * Presentation only.
 */
SPACES.m4m = {
  ...SPACES.m4c,
  key: 'm4m',
  title: 'M4M · the material cycle (prototype)',
  cycle: true,
}

/**
 * M5's look (docs/33-pockets.md): M3E's (`open3e`), a step deeper. The pale lavender range was compressed near
 * the top: sky and haze at 0.78–0.86 lightness, the membranes at about 0.9, the ground's middle tones at
 * 0.6–0.7, so light-borne cues and edges had little to read against. The same hues, lower:
 *   - sky, background and haze about 0.08 to 0.09 lower in lightness (the zenith 0.07); the glow a little
 *   - the ground's ramp 0.05 to 0.07 lower, its ambient light a little lower, the water with it
 *   - the haze's density a little lower (0.019 → 0.016), so the next pocket, 10–15 m off, keeps its edges; and
 *     the air's low haze thinner (0.35 → 0.25)
 *   - the membranes, films, accents and cue untouched: they now stand above the field instead of in it
 */
LOOKS.open5 = {
  ...LOOKS.open3e,
  ground: {
    ...LOOKS.open3e.ground,
    skyHorizon: '#B7ABD9',
    skyZenith: '#746CB4',
    waterShallow: '#4B4587',
    waterDeep: '#3D3777',
    colours: {
      ...LOOKS.open3e.ground.colours,
      uDeepBasin: '#413D71',
      uSubmerged: '#5F5997',
      uWetMargin: '#6761A4',
      uFlats: '#746DAD',
      uMidLavender: '#8D84C1',
      uCrest: '#BEB4E6',
      uSkyAmbient: '#8F88C4',
      uGroundAmbient: '#504C80',
      uLightColor: '#DCD4EE',
      uSedimentTint: '#C1B7E5',
    },
  },
  render: {
    ...LOOKS.open3e.render,
    background: '#BBAFDC',
    haze: '#A095CD',
    fog: 0.016,
    sky: { ...LOOKS.open3e.render.sky, horizon: '#BBAFDB', mid: '#968CCB', zenith: '#6C64AF', glow: '#E3D8EC' },
  },
  air: { ...LOOKS.open3e.air, haze: 0.25 },
}

/**
 * M5 (docs/33-pockets.md): M4M's world, simulation rules and presentation, composed in pockets. D's colonies
 * lay about evenly over the slab, their groups 20–27 m apart; here ten of the thirteen are moved, each as a
 * whole, so they stand in five pockets 10–15 m apart, with the central shallows and the far ring left quiet
 * (`pockets`, lib/habitatPockets.js, in order):
 *   - A, the first: the peninsula's 4 (a whorl) and 5 where they were, and 7, from the far east, beyond them
 *   - B, north-east: 8, 0 (a whorl) and 6, each a few metres in toward A, across the shallows
 *   - C, west: 1 (a whorl), 2 and 3, drawn a little closer together and toward A
 *   - N, north: 9 (04C′) brought down beside 12 (04C′), two arches over the shallows' far side
 *   - D, south-east: 11 and 10, in toward the middle
 * The forms (whorls, 02, 04C′) are chosen by their own rules from where the colonies now are. The arrival
 * (`arriveAt`) is A's west shore, looking along A toward B. The look is `open5`. The simulation's rules are
 * M4M's; its events differ, since its colonies stand elsewhere.
 */
SPACES.m5 = {
  ...SPACES.m4m,
  key: 'm5',
  title: 'M5 · pockets (composition)',
  lookKey: 'open5',
  pockets: {
    places: [
      [7, 9.5, 4.5],
      [8, 11.5, -4.5],
      [0, 15.8, -8.4],
      [6, 18.4, -12.4],
      [1, -11.5, 5.5],
      [2, -9.5, 0.5],
      [3, -8.2, 10.5],
      [9, -5.5, -14.5],
      [11, 15.5, 15.5],
      [10, 13.5, 19.5],
    ],
  },
  // On the peninsula's west shore, in the shallows' edge: 4's whorl about 4 m ahead, 5 and 7 beyond it along
  // the pocket, B across the shallows to the left and D far off to the right.
  arriveAt: { at: [-3.0, 4.6], look: [5.0, 0.46, 4.88] },
}

/**
 * M5R's look (docs/34-hierarchy.md): `open5`'s palette exactly, with distance quieting the membranes
 * (`farQuiet`, films only): from 7 m to 22 m their bright lines (free edges, lips, glints, folds) fall away by
 * three quarters and their broad rim by half that, the light they add where they overlap by half that, their
 * tones draw a quarter of the way together, and their body fills a little (0.12) so they keep their volume.
 */
LOOKS.open5r = {
  ...LOOKS.open5,
  form: { ...LOOKS.open5.form, farQuiet: [7, 22, 0.75, 0.12] },
}

/**
 * M5R (docs/34-hierarchy.md): M5, refined for hierarchy. Its scale, pockets and palette are M5's; within the
 * first pocket 5 steps a little away from 4's whorl and 7 further along, and 02 is aimed along the cue's passage
 * but not across another colony (`aim02Clear`), so the larger bodies have room between them; distant membranes
 * are quieter (`open5r`); and the visitor arrives outside a colony, beyond its residents' noticing (3.2 m),
 * seeing it obliquely (`arriveAt`).
 */
SPACES.m5r = {
  ...SPACES.m5,
  key: 'm5r',
  title: 'M5R · hierarchy (refinement of M5)',
  lookKey: 'open5r',
  // 02 aimed along the cue's passage as before, but not across another colony's body.
  aim02Clear: true,
  pockets: {
    places: [
      [5, 5.2, 1.9],
      [7, 11.5, 7.2],
      ...SPACES.m5.pockets.places.filter(([index]) => index !== 7),
    ],
  },
  // East of the first pocket, beyond 7's residents' noticing (about 4 m from them), looking west: 7 to the left,
  // three-quarter on; open ground; then the pocket's 4, 5 and 02 in the middle distance, and the far range.
  arriveAt: { at: [16.5, 2.0], look: [8.65, 0.46, 3.53] },
}

/**
 * M5R2's look (docs/35-embodied-hierarchy.md): `open5`'s palette exactly. Distance quiets the membranes later
 * and less (`farQuiet` from 14 m to 34 m, lines by 0.65, body +0.1; M5R's began at 7 m, so the first pocket
 * read as background), and each membrane carries its own presence where it is held (`embody`): fuller and a
 * little denser in tone within 0.22 units of its root, where it folds, and where the form made it thick.
 */
LOOKS.open5r2 = {
  ...LOOKS.open5,
  form: { ...LOOKS.open5.form, farQuiet: [14, 34, 0.65, 0.1], embody: [0.22, 0.14, 0.16, 0.06] },
}

/**
 * M5R2 (docs/35-embodied-hierarchy.md): M5R, with its composition, scale and arrival as they are, and:
 *   - the quieting of distance later and selective: the pocket the visitor is in or nearest is spared it
 *     (`focus`: pockets are colonies within `link` m of one another; FocusDriver), and the large forms
 *     (whorls, 02, 04C′) quiet only at `landmarkFar` times the distance
 *   - presence from the membranes' own structure (`open5r2`'s `embody`), not from opacity or brightness
 *   - the walking range a little richer at ground level: the small stray residue (strands of plates and
 *     grains) the world leaves in its tide band where its record is thick, up to 20 (D's 14), and now also on
 *     the dry ground around each colony as far as its films settle (`residue.outskirts`: 1.2–6 m beyond its edge,
 *     up to 32, at most 3 around any one colony, 1.6 m apart, a little larger); no new large forms
 */
SPACES.m5r2 = {
  ...SPACES.m5r,
  key: 'm5r2',
  title: 'M5R2 · embodied hierarchy (refinement of M5R)',
  lookKey: 'open5r2',
  focus: { link: 8.5, margin: 2, spare: 0.85, ease: 1.2 },
  landmarkFar: 1.3,
  residue: { most: 20, outskirts: { ring: [1.2, 6], most: 32, each: 3, apart: 1.6, share: 0.1, size: 1.0 } },
}

/**
 * M5R2C (docs/36-core-mature.md): M5R2 exactly, with one mature Core placed for review (`corePreview`, Study 36,
 * lib/core.js). Its history is SYNTHETIC and its place a TEST: chosen where the ground's own record of laid
 * matter is thick, on flat land with room round it, but nothing in the simulation formed it, feeds it or reads
 * it. Every other thing (pockets, forms, lifecycles, look, arrival) is M5R2's.
 */
SPACES.m5r2c = {
  ...SPACES.m5r2,
  key: 'm5r2c',
  title: 'M5R2C · Core preview (synthetic history, test placement)',
  // On the north shore across the shallows from the first pocket, where the ground's record of laid matter is
  // thickest with room round it (3.7 m from any colony's edge), its synthetic history arriving from the
  // pocket's side, so it leans and turns toward where the visitor comes from.
  corePreview: {
    at: [0.5, -12],
    yaw: 0,
    scale: 1.3,
    build: { seed: 23, construction: 'folded', matter: 1, bias: 1.26, focus: 0.6, warmth: 0.45 },
  },
}

/**
 * M5R2G (docs/36-core-mature.md, 36B): as M5R2C, its Core grown instead (lib/coreGrown.js): a mass with sheets.
 * Same place, scale and synthetic history; M5R2C is kept for comparison.
 */
SPACES.m5r2g = {
  ...SPACES.m5r2c,
  key: 'm5r2g',
  title: 'M5R2G · Core preview, grown (synthetic history, test placement)',
  corePreview: {
    ...SPACES.m5r2c.corePreview,
    build: { kind: 'grown', seed: 23, construction: 'open', matter: 1, bias: 1.26, focus: 0.6, warmth: 0.55 },
  },
}

/**
 * M5R2S (Study 39): M5R2 exactly (its world, simulation, composition and look), with one real signal made
 * followable: the commons' cue (lib/morph.js), which a release breathes into the air and the air carries, drawn
 * as a strand of moving air where it actually is, its front where the puff is now and its trail thinning back
 * along the way it came (`cueStrand`, components/CueStrand.jsx), in place of M4C's veils (`cueVeil: false`); and
 * each resident it actually reaches registering it, from the side it arrived on (`cueAck`, lib/signal.js): its
 * membrane gathers a little that side first and a front of the cue's colour crosses it. Information only: no
 * matter moves with it, and nothing here is read by the simulation. The visitor arrives at the north pocket,
 * beside colony 12, where in the first minute #5 lies down and releases and its cue drifts about 3 m on the air to
 * #6, which registers it (and, being only part full, does not let go). `?signaldebug`: names, times and paths.
 */
SPACES.m5r2s = {
  ...SPACES.m5r2,
  key: 'm5r2s',
  title: 'M5R2S · a signal followed (prototype)',
  cueVeil: false,
  // Study 39b: three kinds of thing kept apart (docs/39-signal.md §8). The air's flow and decoration soft and low
  // (`airSoft`); the cue as a brief, directional change in that same flow where its front passes (`cueFront`:
  // in place of the strand and the wisps' colour); the films, the only matter carried, holding their own warm
  // light while they carry it (`filmTrack`). `?strand` draws the first prototype's way instead (`cueStrand`).
  cueStrand: false,
  airSoft: true,
  cueFront: true,
  filmTrack: true,
  cueAck: true,
  // A resident's own puffs are its own colony's (lib/morph.js `ownByColony`); see docs/39-signal.md for its effect.
  cueOwnColony: true,
  arriveAt: { at: [-8.3, -2.75], look: [-5.28, 0.4, -6.7] },
}

/**
 * Study 40 (docs/40-lifecycle-states.md): M5R2S with its residents' lifecycle states (lib/lifecycle.js DORMANCY).
 * A standing resident spends matter to stay standing; finding less than it spends it declines and goes dormant
 * (low, gathered, breathing slowly); finding matter again it wakes; running out it ends. Its films go only from
 * plenty and leave it dormant rather than ended. Each is drawn by what it holds and how that is changing
 * (LifecycleLayer `states`). M5R2 and M5R2S are unchanged. It arrives at colony 8, which in its first three
 * minutes lets its films go, rests, grows a new resident and wakes one.
 */
SPACES.m5l = {
  ...SPACES.m5r2s,
  key: 'm5l',
  title: 'M5L · lifecycle states (prototype)',
  dormancy: true,
  lifeStates: true,
  // (Its residents are small, 0.35–0.6 m: from the colony's far side, behind an arch, nothing of them read.)
  arriveAt: { at: [9.3, -7.4], look: [9.95, 0.45, -5.4] },
}

/**
 * Study 40b (docs/40-lifecycle-states.md §8): M5L refined after a walkthrough; M5L is kept as the baseline. At rest
 * a resident rolls its sides in smoothly instead of gathering into folds (`lifeStates: 'curl'`); its released
 * films are curved, translucent pieces of tissue with their warmth held back (`filmTrack: 'tissue'`); the cue's
 * front carries the cue's own colours, iridescent, where it passes (`cueFront: 'color'`); and a resident waking
 * sets off the landmark forms' transmission as a resident forming does (`transmitWakes`).
 */
SPACES.m5l2 = {
  ...SPACES.m5l,
  key: 'm5l2',
  title: 'M5L2 · lifecycle states, refined (prototype)',
  lifeStates: 'curl',
  filmTrack: 'tissue',
  cueFront: 'color',
  transmitWakes: true,
}

/**
 * Study 41 (docs/41-exchange.md): M5L2 with matter passing between colonies (lib/lifecycle.js EXCHANGE). A
 * resident gives only its surplus above a reserve, as thin films; thin films ride the air further; one settling on
 * another colony's ground is that colony's to take up; and matter arriving from another colony sets off the
 * landmarks' transmission (`imports`). M5L and M5L2 are unchanged.
 */
SPACES.m5x = {
  ...SPACES.m5l2,
  key: 'm5x',
  title: 'M5X · exchange between colonies (prototype)',
  exchange: true,
}

/**
 * Study 42 (docs/42-mutual-support.md): M5X with mutual support (lib/support.js). A resident running low breathes
 * its need into the air; a resident with plenty that gathers it gives what it holds above its reserve, through a
 * tissue in the ground, to the one whose need it was, which takes it up; and one still hearing a need sends it what
 * it spends. The landmarks carry nothing: no matter passes through 04C′ (`transmitWakes` off, as in M4M's revised
 * view). The cue is drawn as a coloured flow of the air from the event that made it, and the films as marine snow.
 * M5X is unchanged.
 */
SPACES.m5m = {
  ...SPACES.m5x,
  key: 'm5m',
  title: 'M5M · mutual support (prototype)',
  support: true,
  transmitWakes: false,
  // The cue as loose winding threads of air from what happened (CueThreads; after the M5 direction board); the films
  // as marine snow (SnowFilms). (AirWisps' own `cueFront: 'flow'` was tried first: see docs/42-mutual-support.md.)
  cueAir: 'threads',
  cueFront: false,
  filmTrack: 'snow',
}

/**
 * Study 42b (docs/42-mutual-support.md §5): M5M with its air and its marine snow refined after a walk through it.
 * The air itself is drawn as a loose layered field of flow lines around the visitor, near and far, and a cue is a
 * passing change in it (AirThreads, `cueAir: 'airthreads'`); a film is a dispersing scatter of fine specks and a
 * remnant or two, landing one by one and taken into the ground (DriftSnow, `filmTrack: 'drift'`). The simulation is
 * M5M's; M5M is unchanged, as the baseline.
 */
SPACES.m5m2 = {
  ...SPACES.m5m,
  key: 'm5m2',
  title: 'M5M2 · mutual support, air and snow refined (prototype)',
  cueAir: 'airthreads',
  filmTrack: 'drift',
}

/**
 * Study 42c (docs/42-mutual-support.md §3d): M5M2 without the air drawn as standing flow lines. The air is its own
 * faint wisps, as in M5M; a real cue passing reveals the air it is in, there and for a while, as short traces that
 * emerge at its leading edge, move with the air and dissolve (CueGusts, `cueAir: 'gusts'`). M5M2's marine snow is
 * kept. M5M2 is unchanged, as the baseline.
 */
SPACES.m5m3 = {
  ...SPACES.m5m2,
  key: 'm5m3',
  title: 'M5M3 · mutual support, the cue revealing the air (prototype)',
  cueAir: 'gusts',
}

/**
 * Study 42d (docs/42-mutual-support.md §3e): M5M2, its marine snow kept, with the air Explore already has and the cue
 * shown in it, instead of anything drawn for either. The air is AmbientAir's wisps as in Explore, the same residue
 * carried by the same field, laid over the pale world as pale air instead of screened (`airOver`). The cue is that
 * residue, where the simulated cue is, fuller and in the cue's colours: a release's lilac to ice, a need's rose
 * (AirWisps `cueFront: 'reveal'`). It has no release point of its own. M5M, M5M2 and M5M3 are unchanged.
 */
SPACES.m5m4 = {
  ...SPACES.m5m2,
  key: 'm5m4',
  title: 'M5M4 · mutual support, the cue in Explore\'s air (prototype)',
  cueAir: 'wisps',
  cueFront: 'reveal',
  airOver: true,
}

/**
 * Study 43 (docs/43-material-cycle.md): M5M4 with inheritance (lib/lifecycle.js INHERIT). A new resident leans the way
 * the matter it forms from came on the air, as far as that matter agrees; the rest of the cycle (release from plenty,
 * films on the air, deposit, uptake, forming where matter has rested) is M5M4's own. `?inherit=0`: the same world
 * without it, for comparison (the same seed). M5M4 is unchanged.
 */
SPACES.m5a = {
  ...SPACES.m5m4,
  key: 'm5a',
  title: 'M5A · the cross-life material cycle (prototype)',
  inherit: true,
  // (Thin films since Study 41: a place may start a resident from about one release's films, lib/lifecycle.js START.)
  start: START,
}

/**
 * Study 44: M5A with its residents' body language revised (LifecycleLayer `bow`, drawn only). Releasing its surplus a
 * resident bows, as far as the share of itself it gives, and relaxes back; it no longer lies down and rises as if it
 * had died. Dormant, it folds lower than any release; ended, it lies as before. The simulation is M5A's: its states,
 * thresholds, timing, matter, `respond`, A and B. M5A is unchanged.
 */
SPACES.m5a2 = {
  ...SPACES.m5a,
  key: 'm5a2',
  title: 'M5A2 · the material cycle, body language (prototype)',
  releaseBow: true,
}

/**
 * Study 45 (docs/45-demand-supply-recovery.md): M5A2 with B drawn as what it does. Its mechanism is Study 42's,
 * unchanged. Each parcel moving through the ground's tissue is a small bundle of matter, and the tissue shows and
 * narrows around it only as it passes (SupportLayer `look: 'bundle'`). The receiver's response is the existing one,
 * from its real uptake. `?supportdebug`: B drawn and listed with the ledger. M5A2 is unchanged.
 */
SPACES.m5b = {
  ...SPACES.m5a2,
  key: 'm5b',
  title: 'M5B · demand–supply recovery (prototype)',
  supportLook: 'bundle',
}

/**
 * Study 45b (docs/45-demand-supply-recovery.md §7): M5B with the matter B moves drawn as matter. Each parcel is a lump
 * of amber-like matter (components/SupportAmber.jsx): a lavender skin over a honey body that deepens with its
 * thickness, holding flecks and glints, in a cradle of the ground's tissue that rises around it as it passes. It
 * gathers as it leaves, is squeezed along the way, and settles into the receiver's foot as it arrives. Its size is
 * its matter; its route, timing and recovery are the simulation's. M5B is unchanged.
 */
SPACES.m5b2 = {
  ...SPACES.m5b,
  key: 'm5b2',
  title: 'M5B2 · demand–supply recovery, amber (prototype)',
  supportLook: 'amber',
}

/**
 * Study 45c (docs/45-demand-supply-recovery.md §8): M5B2 rethought. The matter B moves is held in the ground's own
 * tissue as it is carried (components/SupportTissue.jsx): where a parcel is, the tissue rises into a translucent
 * swelling holding clots of amber-rich matter that draw together and apart as it squeezes and releases, and closes
 * behind it. It opens at the receiver's foot as the matter goes into the ground. No route is drawn, only the tissue
 * near the matter. Its size is its matter; its route, timing and recovery are the simulation's. M5B2 is unchanged.
 */
SPACES.m5b3 = {
  ...SPACES.m5b2,
  key: 'm5b3',
  title: 'M5B3 · demand–supply recovery, matter held in tissue (prototype)',
  supportLook: 'tissue',
}

/**
 * Study 45d (docs/45-demand-supply-recovery.md §9): B as matter flowing through the ground's tissue. The tissue stays
 * part of the ground; during a transfer, the stretch of the real route the matter is passing through shows as a
 * translucent vein half sunk in the ground, stretched where the matter is and relaxing behind it, and the matter
 * flows through it with a clear front, warm strata and an uneven body (components/SupportVein.jsx). No other route
 * is drawn. Its size is its matter; its route, timing and recovery are the simulation's. M5B3 is unchanged.
 */
SPACES.m5b4 = {
  ...SPACES.m5b3,
  key: 'm5b4',
  title: 'M5B4 · demand–supply recovery, matter through tissue (prototype)',
  supportLook: 'vein',
}

/**
 * Study 45e (docs/45-demand-supply-recovery.md §11; docs/references/M5-transmission/M5B4_ Matter Through Tissue.png):
 * B as amber-rich matter flowing within the ground's own tissue. During a transfer, around its matter, the tissue along
 * the real route shows as a broad, low, translucent band half sunk in the ground, drawn as a volume: layered tissue,
 * and in it marbled amber densest at its front, fading behind (components/SupportInfusion.jsx). Its route, timing and
 * size are the simulation's. M5B4 is unchanged.
 */
SPACES.m5b5 = {
  ...SPACES.m5b4,
  key: 'm5b5',
  title: 'M5B5 · demand–supply recovery, matter infused in tissue (prototype)',
  supportLook: 'infused',
}

/**
 * Study 45f (docs/45-demand-supply-recovery.md §12): M5B5's direction with the matter first. The tissue is a clear
 * membrane in the ground along the real route, shown faintly a long way round a transfer and stretched where the
 * matter is; the matter flows in it in two layers (a honey-gold body with dark inclusions, champagne veils above),
 * with a ragged leading edge (components/SupportAmberFlow.jsx). Its route, timing and size are the simulation's.
 * M5B5 is unchanged.
 */
SPACES.m5b6 = {
  ...SPACES.m5b5,
  key: 'm5b6',
  title: 'M5B6 · demand–supply recovery, amber flowing through tissue (prototype)',
  supportLook: 'flow',
}

/**
 * Study 45g (docs/45-demand-supply-recovery.md §13): M5B6's direction, with the tissue's geometry rebuilt and the matter
 * given structure that holds at a visitor's distance. Each segment of the route is drawn on its own smooth curve; at a
 * hub the segments close in rounded ends and the tissue is fuller there (a node); across, it lies on the ground's own
 * slope, sunk by a depth that changes along it. The matter flows in two wandering streams with pockets, spreading
 * wider and thinner behind its front (components/SupportSubstrateFlow.jsx). The simulation is unchanged; M5B6 too.
 */
SPACES.m5b7 = {
  ...SPACES.m5b6,
  key: 'm5b7',
  title: 'M5B7 · demand–supply recovery, amber flowing in the substrate (prototype)',
  supportLook: 'substrate',
}

/**
 * Study 45h (docs/45-demand-supply-recovery.md §14): M5B7 refined (SupportSubstrateFlow with SUBSTRATE8). At a hub the
 * tissue does not swell: segments sink into the ground past it and count half near it, so the matter passes through.
 * The matter's concentrations have clear intervals between them, its core and veil lie apart in its height, and its
 * skin's light is quieter. The simulation is unchanged; M5B7 too.
 */
SPACES.m5b8 = {
  ...SPACES.m5b7,
  key: 'm5b8',
  title: 'M5B8 · demand–supply recovery, amber flowing in the substrate, refined (prototype)',
  supportLook: 'substrate8',
}

/**
 * A01 (docs/Working_Checklist_2026-11-23.md): M5B8 with its marine snow redrawn. Each film is one small aggregate of
 * fine grains in lumps, with rarely a membrane cell or a fibre, coming apart as it drifts; it comes down the last of
 * its way and slows to rest instead of dropping to the ground, and passes into the ground part by part while the
 * residue shows its matter arriving (FlocSnow; lib/flocLanding.js). The simulation is unchanged; M5B8 too.
 */
SPACES.a01 = {
  ...SPACES.m5b8,
  key: 'a01',
  title: 'A01 · marine snow coming apart (prototype)',
  filmTrack: 'floc',
  // (A01 review) Its bow drawn continuously: no jump as a release begins or as each film leaves (LifecycleLayer).
  releaseBow: 'continuous',
  // (A01 review) The ground's translucent layers (its skin, the residue) drawn before what stands on them, which they
  // sometimes covered (ScatterLayers).
  groundFirst: true,
}

/**
 * E03 (docs/Working_Checklist_2026-11-23.md): A01 with what a visitor sees made legible where static forms met and
 * hid one another (ScatterLayers `readability`). The geometry, the ecology and B are unchanged; A01 too.
 *   - the colonies' membranes drawn one by one, so residents sort with them (they were drawn over membranes in front
 *     of them)
 *   - a membrane opens round a Bridgework strand passing through it
 *   - a Bridgework strand very near the eye dissolves rather than walling off the view
 *   - the ground's skin gives way seen nearly edge on (its far fringe and veins drew a dark rod across the view)
 */
SPACES.e03 = {
  ...SPACES.a01,
  key: 'e03',
  title: 'E03 · spatial readability (prototype)',
  readability: { sort: true, clear: [0.035, 0.12], near: [0.25, 0.7], graze: [0.04, 0.16] },
}

/**
 * A02 (docs/Working_Checklist_2026-11-23.md): E03 with the ground's shared matter drawn once, every colony's,
 * wherever it lies, as a mineral–organic sediment skin (ScatterLayers `sediment`: SharedResidue, lib/residueField.js,
 * lib/sedimentMaterial.js, components/ResidueAccretions.jsx) instead of each colony's own Deposit, drawn as organic
 * mineral accretion: a thin layer of sheets with real, slight thickness, and small accretions where the matter is
 * dense; the colony skin's decorative crust is off. (The first review's organic-bound variant, a02b, was retired;
 * the second pass, lamination, is a02l.) The
 * simulation, its ledger, A's landing, B's arrivals and uptake are unchanged; A01's flocs pass into the ground no
 * later than the ground holds their matter.
 */
SPACES.a02 = {
  ...SPACES.e03,
  key: 'a02',
  title: 'A02 · shared ground residue: organic mineral accretion (prototype)',
  sediment: 'accretion',
}
// A02's second pass (soft lamination), kept for comparison.
SPACES.a02l = { ...SPACES.a02, key: 'a02l', title: 'A02 · previous lamination pass (comparison)', sediment: 'lamination' }
// A02 material study (lib/residueStudy.js): the residue as settled biological matter, continuous with A01's marine
// snow. Lightweight settings of one shader on the same infrastructure, for review before any full redesign.
SPACES.a02s1 = { ...SPACES.a02, key: 'a02s1', title: 'A02 study · settled floc', sediment: 'study-floc' }
SPACES.a02s2 = { ...SPACES.a02, key: 'a02s2', title: 'A02 study · bound residual film', sediment: 'study-film' }
SPACES.a02s3 = { ...SPACES.a02, key: 'a02s3', title: 'A02 study · hybrid', sediment: 'study-hybrid' }
// A02 after the study (S1 first, S2 as local binding): the ground's matter as marine snow come to rest, in the
// floc's own parts (components/SettledFloc.jsx): loose grains and fibres in small groups, partly bound where dense.
SPACES.a02h = { ...SPACES.a02, key: 'a02h', title: 'A02 · settled floc (prototype)', sediment: 'settled' }
// A02 after the walk through a02h: the old ground's richness recovered and refined. The colony skin's decorative
// crust back, refined (static: its outline broken, its specks fewer and quieter); the shared matter as soft patches
// with the old Deposit's presence (lib/residuePatch.js), lobed rather than round.
SPACES.a02p = { ...SPACES.a02, key: 'a02p', title: 'A02 · recovered patches (prototype)', sediment: 'patch', crust: 'refined' }
// The user's test of design study 01's gold-traced deposits (docs/references/01-habitat.png): a02p with fine pale-gold
// lines along the real residue's outline and inner layers. A test against the warm-accent rule (warm marks only real
// exchange), so kept apart.
SPACES.a02g = { ...SPACES.a02p, key: 'a02g', title: 'A02 · patches with gold traces (test)', sediment: 'patch-gold' }

/**
 * X01 (docs/Working_Checklist_2026-11-23.md): the Habitat's art direction, two looks on a02p's world (its terrain,
 * composition, ecology and A01/A02/E03 as they are). Each sets the whole hierarchy, not a filter: the sky's gradient,
 * the fog's colour and depth, the ground's light against its shade (`dormant`, `grade`, `reliefLight`, ambient
 * against key), the water, each kind of form's light, the membranes' own light (`form.light.film`, which had none,
 * so kept Explore's dim one), how milky they fill (`embody`, `filmGain`), the air's lift, and the exposure of what is
 * tone-mapped (`render.exposure`) against the sky, which is not.
 *
 * x01a, luminous twilight: open and light. A luminous pearl horizon under a deeper blue-violet zenith; the distance
 * fades toward that horizon in layers; the ground's shade a deeper blue-violet against a brighter silver key, so
 * the land is modelled; membranes clearer and less milky, their highlights held to their edges.
 */
LOOKS.x01a = {
  ...LOOKS.open5r2,
  form: {
    ...LOOKS.open5r2.form,
    filmGain: 0.44,
    embody: [0.22, 0.04, 0.06, 0],
    light: {
      ...LOOKS.open5r2.form.light,
      film: { sky: '#6C669A', ground: '#2E2A5C', color: '#CDC6EA' },
      solid: { sky: '#8580BE', ground: '#3E3A72', color: '#E4DFF5' },
      tissue: { sky: '#706AA8', ground: '#36326A', color: '#CBC4E8' },
    },
  },
  ground: {
    ...LOOKS.open5r2.ground,
    dormant: 0.64,
    grade: 0.6,
    reliefLight: 2.4,
    skyHorizon: '#ECE6F4',
    skyZenith: '#5E5BAA',
    waterShallow: '#4A4690',
    waterDeep: '#37337A',
    colours: {
      ...LOOKS.open5r2.ground.colours,
      uDeepBasin: '#38346E',
      uSubmerged: '#524D8E',
      uWetMargin: '#5C5698',
      uFlats: '#6C66A7',
      uMidLavender: '#8981BF',
      uCrest: '#CDC5EC',
      uSkyAmbient: '#6E68AA',
      uGroundAmbient: '#322E62',
      uLightColor: '#F2EEFA',
    },
  },
  render: {
    ...LOOKS.open5r2.render,
    background: '#E2DCEE',
    haze: '#D5CEE9',
    fog: 0.02,
    exposure: 1,
    sky: { ...LOOKS.open5r2.render.sky, horizon: '#EBE5F3', mid: '#ABA4D9', zenith: '#5D5AA9', glow: '#F6F2F8', glowGain: 0.6 },
  },
  air: { ...LOOKS.open5r2.air, haze: 0.16 },
}

/**
 * x01b, silver indigo: deeper and more mysterious. A deep indigo zenith over a narrow silver-violet horizon; cool
 * grey-violet fog with more depth; the ground in richer indigo and cool grey mid-tones, its crests silver; the
 * membranes most transparent, so their rims and folds carry the light where they stand (as in Explore); the air
 * screened rather than laid over in pearl (`airOver` off), so it lights rather than whitens; a soft vignette.
 */
LOOKS.x01b = {
  ...LOOKS.open5r2,
  form: {
    ...LOOKS.open5r2.form,
    filmGain: 0.62,
    embody: [0.22, 0.03, 0.08, 0],
    light: {
      ...LOOKS.open5r2.form.light,
      film: { sky: '#58549A', ground: '#24214E', color: '#C9C5EC' },
      solid: { sky: '#67629A', ground: '#2C295E', color: '#C9C4E8' },
      tissue: { sky: '#5A559A', ground: '#26234F', color: '#ACA6D8' },
      sediment: { sky: '#67629A', ground: '#2F2C5E', color: '#BBB5E0' },
    },
  },
  ground: {
    ...LOOKS.open5r2.ground,
    dormant: 0.48,
    grade: 1,
    reliefLight: 2.4,
    skyHorizon: '#9894CC',
    skyZenith: '#2E2B6A',
    waterShallow: '#38347E',
    waterDeep: '#272465',
    reflect: 1,
    colours: {
      ...LOOKS.open5r2.ground.colours,
      uDeepBasin: '#221F52',
      uSubmerged: '#332F6E',
      uWetMargin: '#3C3780',
      uFlats: '#4A4590',
      uMidLavender: '#625CA4',
      uCrest: '#A6A0D6',
      uSkyAmbient: '#5A5698',
      uGroundAmbient: '#252250',
      uLightColor: '#D4D2F0',
      uSedimentTint: '#B3ADD9',
    },
  },
  render: {
    ...LOOKS.open5r2.render,
    background: '#8A85C0',
    haze: '#6A66A6',
    fog: 0.024,
    exposure: 0.82,
    vignette: 0.45,
    sky: { ...LOOKS.open5r2.render.sky, horizon: '#9C98CF', mid: '#57529C', zenith: '#2E2B6A', glow: '#DEDCF2', glowGain: 0.7 },
  },
  air: { ...LOOKS.open5r2.air, haze: 0.4 },
}

/**
 * x01c (after the user's walk through both): A's openness, aerial perspective and breathing room, with B's richer
 * blue-violet and silver mid-tones in the sky and land, and B's membranes. Chosen part by part, not averaged:
 *   - the horizon less pale than A's (its membranes vanished into it), the zenith between A's and B's
 *   - the ground's darkest raised well above B's (open ground went nearly black) with its local contrast kept, and
 *     the colonies' own skin a little quieter, so a colony is lit without the open ground around it looking dead
 *   - the water's broad silvery bands (A's water mirrored its luminous horizon at 0.9) reduced: a mid-tone sky in
 *     the water and less of it, its fluid quality kept
 *   - B's membranes (transparent, carried by their rims); no vignette; exposure between the two
 */
LOOKS.x01c = {
  ...LOOKS.open5r2,
  form: {
    ...LOOKS.open5r2.form,
    filmGain: 0.58,
    embody: [0.22, 0.03, 0.08, 0],
    light: {
      ...LOOKS.open5r2.form.light,
      film: { sky: '#5E5AA0', ground: '#27244F', color: '#CBC7EC' },
      solid: { sky: '#706BA6', ground: '#322F64', color: '#D0CBEA' },
      tissue: { sky: '#625D9F', ground: '#2B2855', color: '#B4AEDA' },
      sediment: { sky: '#6E69A4', ground: '#34315F', color: '#C0BAE2' },
    },
  },
  ground: {
    ...LOOKS.open5r2.ground,
    dormant: 0.62,
    grade: 0.65,
    reliefLight: 2.1,
    skyHorizon: '#B7B0D8',
    skyZenith: '#4E4A9C',
    reflect: 0.6,
    waterShallow: '#3F3A86',
    waterDeep: '#2F2B70',
    colours: {
      ...LOOKS.open5r2.ground.colours,
      uDeepBasin: '#322E68',
      uSubmerged: '#47428B',
      uWetMargin: '#514C94',
      uFlats: '#615BA3',
      uMidLavender: '#7D76BB',
      uCrest: '#BFB8E4',
      uSkyAmbient: '#6E69AC',
      uGroundAmbient: '#3B3769',
      uLightColor: '#E2DEF4',
      uSedimentTint: '#B7B1DC',
    },
  },
  render: {
    ...LOOKS.open5r2.render,
    background: '#C9C2E4',
    haze: '#B4ADD9',
    fog: 0.018,
    exposure: 0.92,
    sky: { ...LOOKS.open5r2.render.sky, horizon: '#D6CFEA', mid: '#9B94CF', zenith: '#4E4A9C', glow: '#EAE5F4', glowGain: 0.45 },
  },
  air: { ...LOOKS.open5r2.air, haze: 0.28 },
}

SPACES.x01a = { ...SPACES.a02p, key: 'x01a', title: 'X01 A · luminous twilight (art direction)', lookKey: 'x01a' }
SPACES.x01b = { ...SPACES.a02p, key: 'x01b', title: 'X01 B · silver indigo (art direction)', lookKey: 'x01b', airOver: false }
// (Its air laid over as a02p's: B's screened air took a need's rose cue through M2's composite, which saturates it
// to magenta and lifts the cue's mist into a pink haze; the cue's own design is E01's.)
SPACES.x01c = { ...SPACES.a02p, key: 'x01c', title: 'X01 C · combined (art direction)', lookKey: 'x01c' }

/**
 * A02's final material study (first of at most two iterations), on x01c (the accepted art direction). The same
 * shared field, coverage, spread and lobed outline as a02p; only the material differs (lib/residuePatch.js
 * `uMaterial`). Both carry internal structure seen from walking distance (streaks laid one way here and another
 * there) and an edge that seeps along it, with no outline, band or bright fill. The static crust stays.
 *   - a02v, violet infusion: the ground deepened toward a muted violet as matter seeps in, darker fibres within, a
 *     little silver-violet rising from its brighter streaks with the view
 *   - a02s, silver accumulation: a thin silver-lavender film in low contrast, satin along its layering, a nacre's
 *     quiet turn of tone with the view
 */
SPACES.a02v = { ...SPACES.x01c, key: 'a02v', title: 'A02 · violet infusion (material study)', sediment: 'patch-violet' }
SPACES.a02s = { ...SPACES.x01c, key: 'a02s', title: 'A02 · silver accumulation (material study)', sediment: 'patch-silver' }

/**
 * A02's final refinement (the last planned visual iteration), after the user's walk through a02v and a02s: their
 * directional structure read as messy, icy and scratched. One candidate, a02f: a02p's softer patch distribution on
 * x01c, as a change of the ground itself rather than a patterned object on it. It is blended into the ground as drawn,
 * so the terrain's own texture, relief and light hold; where the terrain's shading keeps its hue and saturation, the
 * matter mutes them: a deeper, quieter violet with density, a silver-lavender satin toward the light and at low
 * angles, fuller where thick and while fresh. Its variation is the terrain's own noise; nothing directional, no
 * particles, no outline (lib/residuePatch.js `uMaterial` 3).
 */
SPACES.a02f = { ...SPACES.x01c, key: 'a02f', title: 'A02 · ground infusion (final refinement)', sediment: 'patch-ground' }

/**
 * E01, iteration 1 (docs/Working_Checklist_2026-11-23.md E01): the air as an iridescent medium the visitor is in, on
 * a02f (the cumulative baseline). The same air and the same wisps (AirWisps `medium`): its release points about the
 * visitor and held in the world, from the ground to about 4 m; drawn near and far, the far under the membranes; mist
 * the medium's body; cloud-iridescent colour, quiet almost everywhere. A real cue (the commons' puffs, as M5M4 reveals
 * them) is where the medium is fuller, broken as a plume and in the cue's own colours, up to the forms' height. Wind,
 * cue emission, sensing and the A/B mechanisms are unchanged.
 */
SPACES.e01 = { ...SPACES.a02f, key: 'e01', title: 'E01 · iridescent atmosphere (prototype)', airMedium: true }

/**
 * E01, iteration 2 (docs/Working_Checklist_2026-11-23.md E01): e01's medium finely organised (AirWisps `medium: 'fine'`).
 * Its points let their residue out along fine threads that fray and part (strands, wisps and gaps, where e01 had broad
 * bands); little mist; ordinary air restrained (silver-blue, lavender, cool pearl), with sparse, fine iridescence along
 * the strands; a cue read at its own radius and height, by one coherent colour of its kind and its own progression (a
 * need's rose to pink-violet; a release's lilac, ice, silver); grains moving steeply on screen and against the sky let
 * go (they read as blurred points); the near layer within about three metres. e01 is kept.
 */
SPACES.e01b = { ...SPACES.e01, key: 'e01b', title: 'E01 · iteration 2, refined atmosphere (prototype)', airMedium: 'fine' }

/**
 * E01, iteration 3 (docs/Working_Checklist_2026-11-23.md E01): e01b with the cue's own air (AirWisps `cueGrains`). Each
 * real puff the wisps are given carries its own fine strands, placed and shown by its own field (centre, radius,
 * strength, heading), so a need or a release is seen wherever it is, whether or not the medium's strands pass there,
 * and nowhere it is not; in the medium's language (strands with gaps), more fully than ordinary air (stronger colour
 * and opacity where the air is a cue's). e01b is kept for comparison.
 */
SPACES.e01c = { ...SPACES.e01b, key: 'e01c', title: 'E01 · iteration 3, the cue\'s own air (prototype)', cueGrains: true }

/**
 * E01, iteration 4 (docs/Working_Checklist_2026-11-23.md E01): e01b with the cue as folds in a continuous medium
 * (AirWisps `cueVeil`) instead of e01c's strands of grains. Each real puff's air is a column about its half metre, as
 * wide as its field reaches, holding thin, curved, overlapping translucent folds with gaps, in its kind's pearlescent
 * colours, as much as its field there; it drifts with its puff and evolves smoothly. Puffs keep stable slots and their
 * own seeds, so nothing jumps when another appears. e01b and e01c are kept.
 */
SPACES.e01d = { ...SPACES.e01b, key: 'e01d', title: 'E01 · iteration 4, the cue as folds of the medium (prototype)', cueVeil: true }

/**
 * E01, iteration 5 (docs/Working_Checklist_2026-11-23.md E01): e01d's folds refined as rendering (AirWisps
 * `cueVeil: 'refined'`, CUE_FOLD), its own flag `airFolds`. Each step's share of the folds is integrated exactly
 * (point samples with a per-pixel offset were e01d's grain, changing as the camera moved); one set of folds through
 * the medium, carried with the cue's drift, shown by each puff's field (overlaps fuller, not a second set); fewer
 * folds, thicker and thinner, with open air between; the folds stop at the nearest solid form. Without M4C's veils
 * (CueVeil), which e01d's `cueVeil` flag also brought. The fields, palette and puffs are e01d's; e01d is kept.
 */
SPACES.e01e = { ...SPACES.e01b, key: 'e01e', title: 'E01 · iteration 5, the cue\'s folds refined (prototype)', airFolds: true }

/**
 * E01, iteration 6: e01e's folds suspended (AirWisps `cueVeil: 'lifted'`, FOLD_LIFT in CUE_FOLD). Each puff's band
 * leaves its resident low and rises as it spreads, with open air beneath and a gentle variation in height; the folds
 * are mostly level layers of air, not the terrain's, and as a cue disperses they thin and open out instead of
 * sinking. Drawing only: the cue a resident senses has no height. e01e is kept as the fallback baseline.
 */
SPACES.e01f = { ...SPACES.e01e, key: 'e01f', title: 'E01 · iteration 6, the cue\'s folds suspended (prototype)', airFolds: 'lifted' }

/**
 * E01, iteration 6b: e01f's folds drawn out along the air's prevailing current and less bulging (AirWisps
 * `cueVeil: 'stretched'`, FOLD_WIND). The same bands, fields, colours and walk; e01f is kept.
 */
SPACES.e01g = { ...SPACES.e01f, key: 'e01g', title: 'E01 · iteration 6b, the suspended folds drawn out along the wind (prototype)', airFolds: 'stretched' }

/**
 * E01, part 2 (docs/46-perception-response-audit.md; LifecycleLayer SENSE): the residents perceive and respond, on
 * their own bodies, as the simulation has them. Perception as a comb jelly's shimmer in part of the membrane (a
 * release's high and cool, toward the cue; a need's low and warm, toward the one calling), as far as the
 * simulation's own gathering has come; A's commitment (its receding) as its crown gathering, then opening as its
 * films leave; B's readiness as a turn toward the caller, a drawn-in lower body and a held breath, its gift as its
 * foot contracting; uptake as the foot opening, and a dormant resident unrolling only by its share of the way back to
 * waking; each call one breath out. Study 39's opal acknowledgement (`cueAck`) and M4C's stain are replaced by it.
 * Read only: the simulation, its thresholds and its accounts are unchanged. e01g is kept.
 */
SPACES.e01r = { ...SPACES.e01g, key: 'e01r', title: 'E01 · part 2, residents perceive and respond (prototype)', residentSense: true, cueAck: false }

/**
 * E01, part 2 refined (after the user's walkthrough of e01r, 2026-11-26): e01r's reading of the simulation kept,
 * its body language and its rows not. Perception is a quality of the membrane: where a resident reads a cue, part of
 * its sheet turns faintly pearlescent, its colour turning with the angle it is seen at, a little fuller there; cool
 * and high toward a release, warm and low toward a need; slow to come, adapting while the cue holds, gone as it
 * passes (LifecycleLayer SENSE `soft`, the film's SENSE_SOFT). The body is e01g's: A01's release, nothing added. B's
 * states are read and logged but not drawn; its donor and receiver are redesigned with B01/B02. Read only: the
 * simulation is unchanged. e01r and e01g are kept.
 */
SPACES.e01s = { ...SPACES.e01g, key: 'e01s', title: 'E01 · part 2 refined, perception in the membrane (prototype)', residentSense: 'soft', cueAck: false }

/**
 * E01 closed (2026-11-26): e01s, accepted as the cumulative baseline, with its morphology cleaned. No crest bead on
 * any bloom (traceForms `bead`): it read as an organ of its own or a drop of matter, and was neither. The Bridgework's
 * tendrils calm (lib/tendrils.js TENDRIL_CALM): they still fall still and lean toward a visitor, but no longer reach
 * along their tips (hanging to the ground, the reach read as a bird pecking, again each time a visitor came back),
 * tremble now and then, or swing their bead. Their slow drift, the residents' own posture (reclining as matter runs
 * low) and breathing are kept. e01s is kept.
 */
SPACES.e01t = { ...SPACES.e01s, key: 'e01t', title: 'E01 · closed, perception in the membrane (baseline)', crestBead: false, tendrilCalm: true }

/**
 * B01/B02, a first material study (docs/47-b-transmission-audit.md; after mother-of-pearl and chalcedony): the matter
 * given as liquid nacre within living tissue, with no amber. The root's tissue carries it: a length of it fills with
 * the matter as long as the gift is large, with a rounded leading edge and nothing ahead of it, clearing slowly behind
 * (SupportSubstrateFlow NACRE). It leaves the donor as nacre low in its body draining into its foot, and the spending
 * it gathers to send fills it as it gathers; it arrives as shared residue in the ground (A02's), and a resident taking
 * it up fills from its foot with the same nacre (LifecycleLayer `matterLook`). Its route, speed, arrival and every
 * account are the simulation's; nothing is drawn before a gift (the simulation has no such state). e01t is kept.
 */
SPACES.b01 = { ...SPACES.e01t, key: 'b01', title: 'B01/B02 · liquid nacre within the tissue (rejected study)', supportLook: 'nacre', matterLook: 'nacre' }

/**
 * B01/B02 revised (2026-11-26, after b01's nacre was rejected as a milky, crawling mass that merged with membranes,
 * residue and ground): the champagne filament (SupportSubstrateFlow FILAMENT). e01t's own amber transmission, kept for
 * its directional clarity and elongated flow, redrawn as a slender optical passage of matter through the tissue: a
 * tapered tip, a body as long as the matter is large, a trail resolving behind; champagne-pearl at its centre and
 * mauve to dusty violet at its edges, without the orange, glow and broad halo; nothing moving ahead of it; arriving, it
 * settles into the ground in the residue's colours. Donor and receiver are as in e01t (their body responses are
 * deferred). Drawing only; e01t and b01 are kept.
 */
SPACES.b01b = { ...SPACES.e01t, key: 'b01b', title: 'B01/B02 · champagne filament (rejected study)', supportLook: 'filament' }

/**
 * B01 optical exploration (2026-11-26, after b01b's filament was rejected as weak and indistinct, a blurred white light
 * on the ground): B as optically active matter, the most concentrated of the world's material states, with internal
 * optical depth (SupportSubstrateFlow OPTIC_*, one layered shader: absorption by thickness, structure carried with the
 * matter, a glass's reflection and highlights). Three materials on e01t's transmission; its route, amount, timing and
 * arrival are the simulation's. e01t, b01 and b01b are kept.
 *   - b01c, Chromatic Amber: the amber recovered and deepened (champagne, peach, a restrained amber, garnet shadows,
 *     honey caustics, violet at its rim);
 *   - b01d, Spectral Glass (preferred): a dichroic glass, lavender to rose to blue-violet by thickness, warm reflections at
 *     grazing angles, thin-film marbling and reflection lines within;
 *   - b01e, Violet Opal: a deep indigo-violet body with spectral flakes inside it, catching as the angle comes right.
 */
SPACES.b01c = { ...SPACES.e01t, key: 'b01c', title: 'B01 · A, chromatic amber (exploration)', supportLook: 'opticAmber' }
SPACES.b01d = { ...SPACES.e01t, key: 'b01d', title: 'B01 · B, spectral glass (exploration)', supportLook: 'opticGlass' }
SPACES.b01e = { ...SPACES.e01t, key: 'b01e', title: 'B01 · C, violet opal (exploration)', supportLook: 'opticOpal' }

/**
 * B01's final candidate, Mineral Iridescence (2026-11-26, after the review of A, B and C): b01c's readability with
 * b01e's internal optical complexity, and something of b01d's layering. A flowing translucent mineral medium (smoky
 * quartz, layered glass, crystal opal): a clear smoky-violet glass holding sheets of muted champagne and ivory light,
 * dark smoky pockets, a few warm threads, and soft flashes with the angle (SupportSubstrateFlow OPTIC_MINERAL). The
 * simulation is e01t's; A, B and C are kept for comparison.
 */
SPACES.b01f = { ...SPACES.e01t, key: 'b01f', title: 'B01 · mineral iridescence (final candidate)', supportLook: 'opticMineral' }

/**
 * B01's final synthesis, Opalescent Mineral Flow (2026-11-27, after A and F were reviewed in the Habitat). A's
 * cohesive, readable body; F's refined palette and graceful dissolution, without its hole-like inclusions; C's
 * angle-dependent colour only as sparse detail. Moonstone's light from within is the primary reference
 * (SupportSubstrateFlow OPTIC_OPALESCENT). The simulation is e01t's; A, B, C and F are kept.
 */
SPACES.b01g = { ...SPACES.e01t, key: 'b01g', title: 'B01 · opalescent mineral flow (rejected)', supportLook: 'opticOpalescent' }

/**
 * F′ (2026-11-27, after b01g was rejected as a blurry, translucent streak that had lost F's optical character): b01f
 * with two corrections only (SupportSubstrateFlow OPTIC_MINERAL_R). Its dark regions are translucent coloured
 * inclusions instead of holes, and its overexposed highlights are compressed, keeping their shape. b01f is kept as the
 * fallback.
 */
SPACES.b01h = { ...SPACES.e01t, key: 'b01h', title: 'B01 · F′, mineral iridescence corrected (archived fallback)', supportLook: 'opticMineralR' }

/**
 * F″ (2026-11-27, after F′ was accepted as the provisional baseline): b01h with a final, minor refinement (SupportSubstrateFlow
 * OPTIC_MINERAL_R2). Its internal structures are about a fifth smaller and slimmer along the flow (no large eye-like ovals),
 * and its broadest light is held below white, its small sharp highlights kept. b01h is the fallback.
 */
SPACES.b01i = { ...SPACES.e01t, key: 'b01i', title: 'B01 · F″, mineral iridescence (accepted, cumulative baseline)', supportLook: 'opticMineralR2' }

/**
 * B02 (2026-11-27; docs/48-b02-receiving-recovery-waking.md): giving, assimilation, recovery and waking as one
 * continuous process in residents' bodies, on b01i (LifecycleLayer `circulation`, CIRCULATION). A donor's lower
 * membrane briefly holds the mineral as its parcel sets out, and its loss settles gently. A resident that takes B's
 * matter up (the actual absorber) takes the mineral into its membrane from the foot, then assimilates it. A dormant
 * resident recovers by its share of the way from where it fell asleep to waking, and wakes only at the simulation's
 * stage change, over 6.5 s. Drawing only: the simulation, its rules and accounting are unchanged.
 */
SPACES.b02 = { ...SPACES.b01i, key: 'b02', title: 'B02 · giving, assimilation, recovery and waking (archived)', circulation: true }

/**
 * B02b (2026-11-27; docs/48 §7): b02 refined for legibility through the membrane's own optics (b02 kept as the
 * fallback). The circulation's events as an optical bloom in the sheet (LifecycleLayer BLOOM, the film's CIRC_BLOOM):
 * giving gathers a warm light in to the donor's foot and hands it on to the departing matter; uptake spreads it from
 * the receiver's foot and settles it to pearl; waking returns translucency and sheen up the whole sheet. The parcel is
 * born at its full density (`opticMineralR2Emerge`), so it leaves the foot as b01i's material rather than a pale patch.
 * Drawing only: the simulation, its rules and accounting are unchanged.
 */
SPACES.b02b = { ...SPACES.b02, key: 'b02b', title: 'B02b · optical bloom: giving, assimilation, waking (archived)', circulation: 'bloom', supportLook: 'opticMineralR2Emerge' }

/**
 * B02c (2026-11-27; docs/48 §8): b02b (kept as the fallback) with giving and assimilation told apart by their
 * movement in one material, and the pale polygon under a receiver diagnosed and fixed at its source. Assimilation
 * diffuses: its richness moves out from where it came in, at an uneven margin, and what it reaches takes it in, turning
 * to the sheet's own pearl (`circulation: 'bloomFront'`). Giving converges: its richness is drawn in to the foot,
 * handed on to the departing matter, and what is left settles back. The material is a little deeper (two layers at two
 * depths, smoky violet and mauve between them, moonstone in places). The deposit at a receiver's foot, B's gift as the
 * ground holds it, is drawn by A02 at its own extent, deeper and less silvered (`residueDense`): the polygon was A02's
 * log levels reaching into the reconstruction tails of a dense 2x2-cell deposit, lit by its satin and an arrival flash.
 * Drawing only: the simulation, its rules and accounting are unchanged.
 */
SPACES.b02c = { ...SPACES.b02b, key: 'b02c', title: 'B02c · diffusion and convergence, the deposit integrated (archived)', circulation: 'bloomFront', residueDense: true }

/**
 * B02d (2026-11-28; docs/48 §9): b02c's ground (its deposit at its own extent, the polygon gone) with B02b's natural
 * membrane material restored; b02b and b02c kept as fallbacks. b02c's moving layers read as tiger stripes. Here the
 * exchanges change the membrane's own optics, with no pattern of their own (`circulation: 'bloomSoft'`): assimilation
 * permeates from the foot, reached tissue staying fuller while its warmth passes into its pearl; giving draws its warmth
 * in to the foot and into the departing matter. Drawing only: the simulation, its rules and accounting are unchanged.
 */
SPACES.b02d = { ...SPACES.b02c, key: 'b02d', title: 'B02d · natural membrane, permeation and gathering (archived fallback)', circulation: 'bloomSoft' }

/**
 * B02e (2026-11-28; docs/48 §10): b02d (kept as the fallback; its permeation, material, palette and ground accepted),
 * with assimilation as restoration of tissue tension. As a resident actually takes B's matter up, its membrane becomes
 * a little fuller and more open by its own living channels (tauter, its curled sides unrolling a little, its folds and
 * lobes a little fuller, its crest standing a few percent more, its foot where it was), by the amount taken: rising as
 * it comes in, held softly, settling into the state its matter holds (LifecycleLayer NOURISH). Its optics are b02d's.
 * Waking stays its own, larger unfolding. Drawing only: the simulation, its rules and accounting are unchanged.
 */
SPACES.b02e = { ...SPACES.b02d, key: 'b02e', title: 'B02e · assimilation restoring tissue tension (archived)', circulation: 'nourish' }

/**
 * B02f (2026-11-28; docs/48 §11–12; accepted and closed 2026-11-28, the cumulative baseline; b02d the fallback
 * without the moment, b02, b02b, b02c and b02e archived): b02d's material, permeation, ground and palette, with nourishment as its own moment
 * (b02e was too subtle; b02d and b02e kept). When a bout of actual uptake is complete, the membrane breathes in once,
 * deeply: its curled sides open out past flat (fuller through its middle), tauter, its folds firm, its crest standing
 * a little, its foot fixed; a brief fullness, then a slow settling into the posture its matter holds (LifecycleLayer
 * FULLNESS). Dormant, it stays far from standing: waking is the simulation's. Drawing only.
 */
SPACES.b02f = { ...SPACES.b02d, key: 'b02f', title: 'B02 · a moment of fullness after nourishment (accepted, cumulative baseline)', circulation: 'fullness' }

/**
 * B03a (2026-11-28; docs/49): b02f as it is drawn, with B's ecological and routing decisions (lib/support.js SUPPORT
 * `direct`, `keepFor`, `reachable`). Within a colony the tissue joins residents' feet directly (the hub stays a
 * junction for the strands between colonies); what arrives is its addressee's alone for `keepFor` s, then the
 * ground's; a resident perceives every need but gives only where its tissue reaches. The simulation the B03b tissue
 * studies share.
 */
SPACES.b03a = { ...SPACES.b02f, key: 'b03a', title: 'B03a · direct colony tissue, reserved arrival, reachable giving (simulation)', support: { direct: true, keepFor: 60, reachable: true } }

/**
 * B03b (2026-11-28; docs/49 §9): the living tissue, three morphologies on b03a's simulation (components/LivingTissue.jsx).
 * The tissue is drawn along every join of the network, world-anchored, its presence from its record; b01i's matter
 * travels through it without the sleeve that went with it (OPTIC_MINERAL_R2_TISSUE); the colony skin's veins still and
 * quieter (`veinPulse`).
 *   - b03fold  A, folded tissue: a broad, low band whose rise and roll turn along it, curling over itself in places.
 *   - b03lam   B, embedded lamination: overlapping plates mostly in the ground, their leading edges emerging.
 *   - b03grow  C, membranous outgrowth: a low band with small asymmetric membranous fins.
 */
SPACES.b03fold = { ...SPACES.b03a, key: 'b03fold', title: 'B03b · A, folded tissue (study)', supportLook: 'tissueFolded', veinPulse: false }
SPACES.b03lam = { ...SPACES.b03a, key: 'b03lam', title: 'B03b · B, embedded lamination (study)', supportLook: 'tissueLaminated', veinPulse: false }
SPACES.b03grow = { ...SPACES.b03a, key: 'b03grow', title: 'B03b · C, membranous outgrowth (study)', supportLook: 'tissueOutgrowth', veinPulse: false }

/**
 * B03b-2 (2026-11-28; docs/49 §11): Tidal Lamination, one direction developed from C (its tidal emergence) with A's
 * curvature, used sparingly (components/TidalTissue.jsx). One continuous tissue: an embedded body along every join,
 * thinning to nothing at its edges, merging into shared pools at feet and hubs; long asymmetric laminae peeling off it,
 * rising and sinking back slowly (a tide, each section at its own phase); pearl and lavender where thin, smoky violet
 * and grey-blue where deep. On b03a's simulation.
 */
SPACES.b03tide = { ...SPACES.b03a, key: 'b03tide', title: 'B03b-2 · tidal lamination (archived study, rejected 2026-11-28)', supportLook: 'tissueTidal', veinPulse: false }
// B03b-3, Substrate Veins: a local art-direction study on one join (colony 6, #2 to #3) before any network; the other
// joins carry only b01i's matter. A, an agate ridge; B, braided strands.
SPACES.b03vein = { ...SPACES.b03a, key: 'b03vein', title: 'B03b-3 · substrate vein A, agate ribbon (local study, colony 6 #2–#3)', supportLook: 'veinAgate', veinPulse: false }
SPACES.b03veinb = { ...SPACES.b03a, key: 'b03veinb', title: 'B03b-3 · substrate vein B, braided strands (local study, colony 6 #2–#3)', supportLook: 'veinBraid', veinPulse: false }
// B03b-4: the refined tissue on the same join (A's form and motion, a mineral material of its own, drawn before the
// matter); and b01i's matter alone there, without tissue, for comparison. b03vein (A) is the fallback.
SPACES.b03veinr = { ...SPACES.b03a, key: 'b03veinr', title: 'B03b-4 · substrate vein, refined tissue (local study, colony 6 #2–#3)', supportLook: 'veinMineral', veinPulse: false }
SPACES.b03veinx = { ...SPACES.b03a, key: 'b03veinx', title: 'B03b-4 · b01i matter without tissue (comparison, colony 6 #2–#3)', supportLook: 'veinNone', veinPulse: false }
// B03b-5: the refined tissue carrying the matter within it (its body behind the matter, its near wall in front; fuller,
// taut, clearer in part; settling as B02f does), the matter's lit core continuous; b03veinr is its fallback. And that
// matter alone, for comparison.
SPACES.b03veinc = { ...SPACES.b03a, key: 'b03veinc', title: 'B03b-5 · substrate vein carrying matter (local study, colony 6 #2–#3)', supportLook: 'veinCarry', veinPulse: false }
SPACES.b03veincx = { ...SPACES.b03a, key: 'b03veincx', title: 'B03b-5 · its matter without tissue (comparison, colony 6 #2–#3)', supportLook: 'veinCarryNone', veinPulse: false }
// B03b-6: the cumulative network-wide candidate: b03veinc's tissue on every join and cord (a colony's own joins fine and
// subordinate; cords broader and more layered as established; latent ones embedded; ends diving into feet and hubs), its
// resting motion quieter so a transmission stands out; b03veinc is the accepted local fallback.
SPACES.b03net = { ...SPACES.b03a, key: 'b03net', title: 'B03b-6 · substrate vein network (archived fallback)', supportLook: 'veinNet', veinPulse: false }
// B03b-7: the final candidate, b03net grounded and continuous (it follows the ground across; its ends go into feet and
// hubs as roots, holding matter there; no wire, no blades); b03net is its fallback.
SPACES.b03final = { ...SPACES.b03a, key: 'b03final', title: 'B03 · substrate vein network (accepted, cumulative baseline)', supportLook: 'veinNetFinal', veinPulse: false }

/**
 * C01 (docs/51-core-spatial-morphology.md): the Core as an accumulated place, three spatial studies on B03's
 * cumulative baseline, each on the central island (colonies 4, 5 and 7). Each formation is HYPOTHETICAL: where it
 * stands, what it keeps clear and what it follows come from the actual island (its ground, residents' feet, joins
 * and cords, residue at arrival); its heights, layers and erosion are invented (lib/coreSite.js). Nothing in the
 * simulation makes it or reads it.
 */
SPACES.c01s = {
  ...SPACES.b03final,
  key: 'c01s',
  title: 'C01 · Core study A: exposed strata (archived study, 2026-11-29)',
  // A ridge across the island downwind of colonies 4 and 5, cut where the 5–7 cord crosses it.
  coreSite: { kind: 'strata', seed: 41, region: [2.0, -5.5, 14.5, 12.6], spine: [[10.9, -1.7], [10.1, 0.7], [9.3, 3.0], [8.6, 4.5], [7.95, 6.4], [7.05, 8.25], [6.35, 10.05]], cord: [5, 7], height: 2.3, dip: 0.2, base: 0.1, arch: 0.17 },
}
SPACES.c01r = {
  ...SPACES.b03final,
  key: 'c01r',
  title: 'C01 · Core study B: residual sanctuary (archived study, 2026-11-29)',
  // Colonies 4 and 5 ringed by a low rampart that rises to corbelled cornices in some sectors ([angle, width, rise]),
  // closing as a vault where the courts meet; open toward the shore (the way in), west and south, and wherever an
  // actual cord leaves.
  coreSite: {
    kind: 'sanctuary',
    seed: 23,
    region: [-4.6, -2.6, 10.6, 11.2],
    colonies: [4, 5],
    grow: [0.75, 0.7],
    low: 0.6,
    top: 1.75,
    sectors: {
      4: [[-1.55, 0.55, 1.6], [-3.0, 0.5, 1.3], [0.55, 0.45, 1.05], [2.3, 0.5, 0.5]],
      5: [[-1.65, 0.65, 1.75], [0.5, 0.4, 1.15], [2.9, 0.5, 1.0]],
    },
    eave: 0.95,
    wall: 0.45,
    corbel: 0.09,
    nave: 1.4,
    base: 0.2,
    openings: [
      { colony: 5, angle: -1.75, halfWidth: 0.95, top: 1.8, sill: 0 },
      { colony: 4, angle: -3.05, halfWidth: 0.8, top: 1.45, sill: 0 },
      { colony: 4, angle: 1.31, halfWidth: 1.15, top: 99, sill: 0 },
    ],
  },
}
SPACES.c01f = {
  ...SPACES.b03final,
  key: 'c01f',
  title: 'C01 · Core study C: accretion field (archived study, 2026-11-29)',
  // Terraces over the island from its residue at arrival and its joins' use, rising to shingled plates.
  coreSite: { kind: 'terraces', seed: 17, region: [-4.6, -1.2, 17.8, 12.2], amp: 1.75, from: 0.34, step: 0.13, rim: 0.09, plateFrom: 0.5, cell: 0.045 },
}

/**
 * C01, revised (docs/52-core-armature.md): the Core as a distributed armature, a SPECULATIVE historical formation
 * over the whole Habitat (lib/armature.js). The central island holds its most mature expression: limbs rising from
 * six ground origins (at real deposits, clear of feet and joins) and meeting overhead at four nodes ([x, height
 * above the ground, z]); elsewhere, younger expressions of the same grammar root at the strongest actual residue
 * round their colonies, their maturity from how much there is. Nothing in the simulation makes it or reads it.
 */
SPACES.c01arm = {
  ...SPACES.b03final,
  key: 'c01arm',
  title: 'C01 · Core study: distributed armature (speculative; a fallback of c01acc)',
  coreArmature: {
    seed: 11,
    central: {
      // Where its bands cross, spread along the island (no single knot): [x, height above the ground, z].
      nodes: { X1: [2.9, 3.2, 3.8], X2: [6.6, 3.7, 4.2], X3: [10.6, 2.9, 5.0] },
      // Three long bands along the island, over the line of the 4–5–7 cords, each rising out of the ground as a ramp
      // at one edge and settling into it at another, crossing over and under one another at three places; a fourth
      // leaves the north strand as a reach toward the arrival. Each control point: [x, height above the ground (below
      // 0: rooted), z, half width, turn in degrees].
      bands: [
        // North strand: out of the ground west of colony 4, east along the island's north side, settling on the
        // north-east shore.
        { id: 'A', pts: [[-3.0, -0.35, 3.4, 0.62, 5], [-1.8, 0.5, 3.1, 0.6, 15], [-0.2, 1.9, 3.0, 0.54, 40], [2.0, 3.0, 3.5, 0.5, 75], [4.4, 3.4, 3.7, 0.5, 105], [6.6, 3.45, 3.6, 0.5, 130], [8.8, 3.3, 3.3, 0.5, 160], [10.8, 2.6, 3.4, 0.5, 190], [12.4, 1.5, 3.1, 0.54, 215], [13.6, 0.5, 2.7, 0.6, 235], [14.6, -0.35, 2.6, 0.64, 245]] },
        // South strand: out of the ground south of colony 4, north-east over the 4–5 cord, rising highest over the
        // island's middle, east above colony 7 to the deposit at the island's east tip.
        { id: 'B', pts: [[0.6, -0.35, 9.6, 0.62, -5], [1.0, 0.6, 8.7, 0.6, -20], [1.9, 2.0, 7.2, 0.54, -45], [3.0, 3.35, 5.0, 0.5, -80], [5.0, 4.0, 4.5, 0.52, -110], [7.2, 4.15, 4.7, 0.5, -140], [9.4, 3.6, 5.4, 0.5, -170], [11.4, 2.8, 6.3, 0.5, -200], [13.4, 1.6, 7.6, 0.54, -225], [14.6, 0.5, 8.2, 0.6, -240], [15.5, -0.35, 8.5, 0.64, -250]] },
        // The weaving strand: out of the shallows by colony 5 (facing the arrival), south under the north strand and
        // over the south strand, settling on the south shore.
        { id: 'C', pts: [[5.6, -0.35, -1.2, 0.62, 0], [5.6, 0.6, -0.2, 0.6, 15], [5.8, 2.1, 1.4, 0.52, 40], [6.3, 3.2, 3.0, 0.48, 70], [6.9, 4.3, 4.6, 0.46, 100], [7.6, 3.4, 6.4, 0.5, 135], [8.0, 1.8, 7.9, 0.56, 165], [8.2, 0.6, 8.8, 0.6, 185], [8.3, -0.35, 9.6, 0.64, 195]] },
        // Its reach toward the arrival, leaving the north strand, its end free and curling down.
        { id: 'D', pts: [[8.9, 3.3, 3.25, 0.34, 160], [9.7, 3.45, 2.1, 0.34, 130], [10.4, 3.0, 0.8, 0.3, 100], [10.8, 2.4, -0.3, 0.2, 70], [10.95, 1.95, -0.9, 0.1, 50], [11.0, 1.8, -1.15, 0.04, 40]], tip: true },
      ],
      // Reeds (a family of slender upright stalks of the same tissue) round its ground origins and at its edges:
      // [x, z, how many, tallest].
      reeds: [[-2.6, 2.2, 6, 2.2], [0.2, 9.9, 5, 2.0], [6.4, -1.6, 7, 2.6], [8.9, 9.9, 5, 1.9], [15.2, 2.0, 6, 2.1], [16.0, 9.1, 5, 1.8], [3.2, 8.9, 4, 1.6], [12.8, 9.0, 4, 1.6]],
    },
    regions: [
      { name: 'west', colonies: [1, 2, 3], toward: [1.1, 5.6] },
      { name: 'northeast', colonies: [8, 0, 6], toward: [8.0, 2.0], avoid: [9.3, -7.4, 5.0] },
      { name: 'northwest', colonies: [12, 9], toward: [3.0, -2.0] },
      { name: 'southeast', colonies: [10, 11], toward: [12.0, 8.0] },
    ],
  },
}

/**
 * C01, refined (docs/54-core-armature-refined.md): c01arm with its overhead composition (its crossing bands, nodes,
 * branches and what hangs from them) kept, and its relationship with the ground reworked. SPECULATIVE; nothing in the
 * simulation makes it or reads it.
 *   - Three foundations of different kinds instead of six similar legs: a long one lying along the north-west shore from
 *     the west tip, rising gradually; a short broad one on the south-west shore; and the longest, along the south-east
 *     shore, where the weaving band comes down and merges into the south band's end. Each lies on the ground for metres
 *     (`follow`) and splays into roots of different lengths.
 *   - Where there were legs to the north and north-east, the canopy now reaches out over the water instead, at
 *     different scales: the weaving band over the north channel, curling west; the north band past the island's
 *     north-east tip over the bay, curling south; the reach toward the arrival as before.
 *   - Its look cooler and more luminous: lavender, lilac and misty blue of the residents' chroma, no warm cast, its
 *     lips and nodes lit lilac rather than white.
 */
SPACES.c01arm2 = {
  ...SPACES.b03final,
  key: 'c01arm2',
  title: 'C01 · Core study: distributed armature, refined (speculative; a fallback of c01acc)',
  coreArmature: {
    seed: 11,
    follow: true,
    waterBase: true,
    lyingRib: 0.07,
    look: { pearl: '#DCD4FA', glow: '#CDBEFB', lavender: '#AA9CEA', lilac: '#B998EE', mist: '#97AEF0', violet: '#8470D6', warm: '#C2ADF7', sun: '#CCC3F8' },
    central: {
      nodes: { X1: [5.0, 3.1, 3.7], X2: [6.6, 3.7, 4.2], X3: [10.6, 2.9, 5.0] },
      bands: [
        // North band: lying along the north-west shore from the west tip, rising gradually past colonies 4 and 5 into
        // the canopy, east along the island and on past its north-east tip over the bay, its end free, curling south.
        { id: 'A', pts: [[-3.1, -0.25, 2.4, 0.56, 0], [-2.0, 0.03, 2.15, 0.72, 0], [-0.8, 0.05, 2.05, 0.72, 2], [0.5, 0.45, 2.0, 0.64, 8], [1.8, 1.25, 2.3, 0.58, 22], [3.1, 2.15, 2.9, 0.54, 45], [4.6, 2.95, 3.45, 0.5, 80], [6.6, 3.45, 3.6, 0.5, 130], [8.8, 3.3, 3.3, 0.5, 160], [10.8, 3.0, 3.1, 0.48, 190], [12.6, 2.75, 2.5, 0.44, 210], [14.3, 2.5, 2.2, 0.38, 222], [15.8, 2.3, 2.7, 0.3, 232], [17.0, 2.05, 3.7, 0.2, 242], [17.6, 1.85, 4.8, 0.09, 252]], tip: true, roots: { start: [[-25, 2.0, 0.4], [40, 1.1, 0.3]] }, sideRoots: [[1.4, 75, 1.3, 0.3], [2.4, -80, 0.9, 0.25]] },
        // South band: lying briefly on the south-west shore, sweeping diagonally up into the canopy, highest over the
        // island's middle, then down gradually to lie along the south-east land, rooted there.
        { id: 'B', pts: [[0.2, -0.25, 8.2, 0.56, 0], [1.3, 0.03, 8.55, 0.72, 0], [2.4, 0.12, 8.35, 0.7, -8], [3.2, 0.5, 7.7, 0.62, -25], [4.0, 1.2, 6.7, 0.56, -50], [4.7, 2.0, 5.7, 0.52, -75], [5.6, 2.9, 4.95, 0.52, -105], [7.2, 4.0, 4.7, 0.5, -140], [9.4, 3.6, 5.4, 0.5, -170], [11.4, 2.75, 6.3, 0.52, -195], [12.9, 1.7, 7.3, 0.56, -212], [14.1, 0.75, 8.1, 0.6, -224], [15.2, 0.12, 8.75, 0.66, -230], [16.5, 0.03, 9.5, 0.72, -232], [17.6, -0.25, 10.4, 0.56, -232]], roots: { start: [[-25, 1.8, 0.4], [30, 1.0, 0.3]], end: [[-20, 2.4, 0.4], [35, 1.3, 0.3]] }, sideRoots: [[20.6, 70, 1.4, 0.3], [21.6, -65, 1.1, 0.25]] },
        // The weaving band: out of the south band's foundation on the south-east land, lying west along the shore,
        // rising north under the south band and over the north one, and on over colony 5 and the north channel, its end
        // free, curling west.
        { id: 'C', pts: [[15.9, 0.02, 9.2, 0.1, 180], [14.8, 0.03, 9.2, 0.4, 180], [13.4, 0.03, 9.05, 0.52, 180], [12.2, 0.03, 8.6, 0.58, 180], [11.0, 0.08, 7.85, 0.6, 180], [9.8, 0.25, 7.7, 0.62, 176], [8.6, 0.75, 7.6, 0.58, 168], [7.9, 1.8, 7.15, 0.54, 155], [7.6, 3.0, 6.4, 0.5, 135], [6.9, 4.3, 4.6, 0.46, 100], [6.3, 3.6, 3.0, 0.48, 70], [5.8, 3.05, 1.5, 0.48, 45], [5.2, 2.65, 0.2, 0.42, 30], [4.4, 2.35, -0.8, 0.32, 20], [3.4, 2.1, -1.4, 0.2, 12], [2.5, 1.95, -1.6, 0.08, 5]], tip: true, sideRoots: [[1.6, -70, 1.2, 0.3], [3.9, -60, 1.5, 0.3]] },
        // Tributaries: narrower bands rising from the ground beside a foundation and merging into its band (their ends
        // within it), so a foundation is a root system rather than one leg.
        { id: 'Aw', pts: [[-2.5, -0.2, 3.35, 0.3, 0], [-1.4, 0.05, 2.95, 0.36, 0], [-0.2, 0.3, 2.55, 0.34, 6], [1.0, 0.8, 2.25, 0.26, 14], [1.7, 1.15, 2.25, 0.12, 20]], roots: { start: [[-15, 1.3, 0.5]] } },
        { id: 'An', pts: [[-1.2, -0.2, 1.3, 0.26, 0], [-0.3, 0.06, 1.45, 0.3, 0], [0.7, 0.4, 1.7, 0.26, 4], [1.5, 0.95, 2.1, 0.12, 12]], roots: { start: [[20, 0.9, 0.5]] } },
        { id: 'Bs', pts: [[5.0, -0.2, 8.85, 0.3, 0], [4.2, 0.03, 8.55, 0.34, 0], [3.7, 0.3, 8.0, 0.3, -10], [3.55, 0.6, 7.55, 0.22, -20], [3.6, 0.85, 7.25, 0.1, -28]], roots: { start: [[25, 1.2, 0.5]] } },
        { id: 'Be', pts: [[13.0, -0.2, 9.75, 0.28, 0], [13.2, 0.05, 9.05, 0.34, 0], [13.15, 0.5, 8.25, 0.3, -12], [12.95, 1.1, 7.6, 0.22, -20], [12.8, 1.5, 7.3, 0.1, -26]], roots: { start: [[-30, 1.0, 0.5]] } },
        // Its reach toward the arrival, leaving the north band, its end free and curling down (as c01arm's).
        { id: 'D', pts: [[8.9, 3.3, 3.25, 0.34, 160], [9.7, 3.45, 2.1, 0.34, 130], [10.4, 3.0, 0.8, 0.3, 100], [10.8, 2.4, -0.3, 0.2, 70], [10.95, 1.95, -0.9, 0.1, 50], [11.0, 1.8, -1.15, 0.04, 40]], tip: true },
      ],
      // No reeds at its foundations (they read as sticks there).
      reeds: [],
    },
    regions: [
      { name: 'west', colonies: [1, 2, 3], toward: [1.1, 5.6] },
      { name: 'northeast', colonies: [8, 0, 6], toward: [8.0, 2.0], avoid: [9.3, -7.4, 5.0] },
      { name: 'northwest', colonies: [12, 9], toward: [3.0, -2.0] },
      { name: 'southeast', colonies: [10, 11], toward: [12.0, 8.0] },
    ],
  },
}

/**
 * C01, accreted canopy (docs/55-core-accreted.md): the Core as a formation accumulated from smaller structures
 * (lib/armatureAccreted.js), SPECULATIVE; nothing in the simulation makes it or reads it. c01arm and c01arm2 are its
 * fallbacks. Its volumes are braided along the island at different heights ([x, height above the ground or water, z,
 * half across, half up, density]); what fills them is many membranes, laminae and fine tissue as dense as they are.
 *   - middle: the highest and densest, over the 4–5–7 cords; to the east it comes down gradually (about 20 degrees)
 *     onto the south-east land, where it meets the ground as deposits
 *   - north: lower, along the island's north side, dissolving at both ends (over colony 4; toward the bay)
 *   - south: rising from deposits on the south-west shore (about 30 degrees), lower, a concentration of its own
 *     south of the crown, merging into the middle one
 *   - reach: a smaller accumulation leaving the north one toward the arrival, thinning out
 */
SPACES.c01acc = {
  ...SPACES.b03final,
  key: 'c01acc',
  title: 'C01 · Core study: accreted canopy (speculative; the working baseline)',
  coreArmature: {
    kind: 'accreted',
    seed: 3,
    look: { pearl: '#DCD4FA', glow: '#CDBEFB', lavender: '#AA9CEA', lilac: '#B998EE', mist: '#97AEF0', violet: '#8470D6', warm: '#C2ADF7', sun: '#CCC3F8' },
    membraneRate: 0.6,
    sag: 1,
    membraneFloor: 0.9,
    laminaRate: 0.06,
    undersideRate: 0.6,
    hangRate: 1.4,
    volumes: [
      { id: 'middle', broad: 4, pts: [[1.2, 3.0, 4.6, 0.9, 0.5, 0.45], [3.6, 3.7, 4.8, 1.5, 0.8, 0.85], [6.2, 4.1, 4.9, 1.85, 0.95, 1.0], [8.6, 3.9, 5.2, 1.7, 0.9, 0.9], [10.8, 3.2, 5.8, 1.3, 0.75, 0.8], [12.6, 2.2, 6.8, 1.0, 0.6, 0.75], [14.4, 1.1, 7.9, 0.9, 0.5, 0.8], [16.0, 0.3, 9.2, 1.1, 0.25, 0.75], [17.3, 0.0, 10.4, 1.3, 0.12, 0.6]] },
      { id: 'north', broad: 3, pts: [[-0.4, 2.8, 2.8, 0.6, 0.35, 0.35], [2.0, 3.2, 2.7, 1.0, 0.55, 0.6], [4.6, 3.6, 2.9, 1.15, 0.7, 0.8], [7.0, 3.7, 3.0, 1.2, 0.75, 0.85], [9.4, 3.4, 3.1, 1.2, 0.7, 0.95], [11.4, 3.0, 2.8, 0.95, 0.6, 0.8], [12.8, 2.7, 2.0, 0.65, 0.45, 0.55], [13.6, 2.5, 1.1, 0.38, 0.25, 0.3]] },
      { id: 'south', broad: 2, pts: [[1.4, 0.0, 8.6, 1.0, 0.12, 0.6], [2.8, 0.8, 7.7, 0.85, 0.4, 0.8], [4.4, 1.9, 7.0, 0.9, 0.55, 0.85], [6.2, 2.6, 6.8, 0.95, 0.6, 0.95], [8.2, 2.7, 6.9, 0.95, 0.6, 1.0], [10.0, 2.9, 6.6, 0.85, 0.55, 0.85], [11.4, 3.0, 6.2, 0.75, 0.5, 0.6]] },
      { id: 'reach', broad: 1, pts: [[9.6, 3.4, 3.5, 0.9, 0.55, 0.7], [10.3, 3.0, 1.7, 0.7, 0.45, 0.55], [10.8, 2.6, 0.1, 0.5, 0.3, 0.4], [11.1, 2.3, -1.2, 0.25, 0.15, 0.2]] },
    ],
    regions: [
      { name: 'west', colonies: [1, 2, 3], toward: [1.1, 5.6] },
      { name: 'northeast', colonies: [8, 0, 6], toward: [8.0, 2.0], avoid: [9.3, -7.4, 5.0] },
      { name: 'northwest', colonies: [12, 9], toward: [3.0, -2.0] },
      { name: 'southeast', colonies: [10, 11], toward: [12.0, 8.0] },
    ],
  },
}

/**
 * C01, c01acc refined one section first (after review): c01acc exactly, except over the crown (refine.box, [x0, z0,
 * x1, z1]), where its fans become units of layered shells (overlapping, interlocking, granules caught between their
 * layers) and its stems and threads curve. For comparison with c01acc at identical viewpoints, before propagating.
 */
SPACES.c01acc3 = {
  ...SPACES.c01acc,
  key: 'c01acc3',
  title: 'C01 · Core study: accreted canopy, one section refined (speculative)',
  coreArmature: { ...SPACES.c01acc.coreArmature, refine: { box: [4.4, 2.0, 8.6, 6.6] } },
}

/**
 * C01, woven canopy (docs/57-core-woven.md): c01acc refined (lib/armatureWoven.js), SPECULATIVE; nothing in the
 * simulation makes it or reads it. c01acc's composition as it is (its volumes, their heights and reach, its deposits,
 * its younger accretions); what fills the volumes is rebuilt as continuous films winding through them and across one
 * another, nesting where they are densest. c01acc is its fallback.
 */
SPACES.c01acc4 = {
  ...SPACES.c01acc,
  key: 'c01acc4',
  title: 'C01 · Core study: woven canopy (speculative; refines c01acc)',
  coreArmature: {
    ...SPACES.c01acc.coreArmature,
    kind: 'woven',
    seed: 7,
    deposits: false,
    branchRate: 0.35,
    layerRate: 1,
    bodyThick: 0.8,
    // Its courses ([x, height above the ground or water, z, half width, bank]): A, the long sweep, from the south-east
    // land up over the 4–5–7 cords (the crown) to a free end over colony 4; B from the south-west shore, rising
    // across A (over it, at about 30 degrees) and on toward the arrival, its end lifting; C lower along the north
    // side, under B, ending near colony 7; D from B low along the south side, growing into A.
    courses: [
      { id: 'A', pts: [[17.6, 0.0, 10.6, 0.6, 0.35], [16.5, 0.45, 9.7, 0.35, 0.35], [15.1, 1.3, 8.7, 0.6, 0.3], [13.5, 2.3, 7.6, 0.9, 0.2], [12.0, 3.0, 6.6, 1.05, 0.1], [9.8, 3.7, 5.6, 1.2, -0.05], [7.4, 4.0, 5.0, 1.3, -0.25], [5.0, 4.0, 4.9, 1.2, -0.45], [2.8, 3.8, 4.8, 1.0, -0.7], [0.8, 3.4, 4.3, 0.7, -0.95], [-0.8, 3.1, 3.6, 0.3, -1.1]] },
      { id: 'B', pts: [[1.0, 0.0, 9.0, 0.6, 0.3], [2.4, 0.45, 8.85, 0.35, 0.35], [3.8, 1.3, 8.2, 0.55, 0.4], [5.0, 2.6, 7.2, 0.85, 0.35], [6.3, 4.0, 5.9, 1.0, 0.2], [7.7, 4.75, 4.9, 1.1, 0.0], [9.4, 4.6, 3.6, 1.1, -0.25], [11.0, 4.2, 2.0, 0.95, -0.55], [12.4, 3.9, 0.2, 0.7, -0.8], [13.4, 4.2, -1.4, 0.35, -1.0], [13.9, 4.6, -2.4, 0.12, -1.1]] },
      { id: 'C', pts: [[-1.2, 2.6, 1.6, 0.25, 0.8], [1.2, 3.1, 1.8, 0.65, 0.5], [3.8, 3.2, 2.2, 0.9, 0.2], [6.6, 3.0, 2.6, 0.95, -0.15], [9.0, 2.8, 3.0, 0.9, -0.45], [11.0, 2.6, 3.6, 0.65, -0.75], [12.6, 2.4, 4.6, 0.35, -0.95], [13.4, 2.4, 5.4, 0.12, -1.0]] },
      { id: 'D', pts: [[3.6, 2.0, 7.5, 0.3, 0.6], [5.6, 2.5, 7.4, 0.65, 0.3], [7.8, 2.7, 7.2, 0.8, 0.05], [10.0, 2.9, 6.9, 0.8, -0.2], [11.8, 3.0, 6.7, 0.55, -0.1], [12.8, 2.9, 6.9, 0.25, 0.1]] },
    ],
  },
}

/**
 * C01 tissue, one representative section first (docs/58-core-tissue.md): c01acc4 exactly, except over the crown
 * (tissue.box, [x0, z0, x1, z1]), where its mature courses become a body of tissue: a volume, one shared body where
 * they overlap (a bridge where two pass close), seen through its own thickness and strata; its strands grow out of it.
 */
SPACES.c01tis = {
  ...SPACES.c01acc4,
  key: 'c01tis',
  title: 'C01 · Core study: tissue, one section (speculative)',
  coreArmature: { ...SPACES.c01acc4.coreArmature, tissue: { box: [4.0, 2.2, 10.2, 7.8], layers: 5, tLayer: 0.055, layerGap: 0.03, cell: 0.04, iso: 0.42, density: 2.2, strata: 2.5 } },
}

/**
 * C01 tissue, the whole formation (docs/58-core-tissue.md): courses braided along the island at different heights,
 * crossing at shallow angles more than once (an authored site, as c01acc's volumes were), no single crossing at a
 * centre; their maturity read from the pre-arrival record (what settled near each point, how long ago, and how many
 * separate periods of colonies' histories; ×4 a declared extrapolation). Where mature: plates of growth layers (one
 * per period of history), fused where they overlap; developing: a broad sheet; young: braided strands.
 */
SPACES.c01tis2 = {
  ...SPACES.c01acc4,
  key: 'c01tis2',
  title: 'C01 · Core study: tissue, braided along the island, maturity from history (speculative)',
  coreArmature: {
    ...SPACES.c01acc4.coreArmature,
    regions: SPACES.c01acc4.coreArmature.regions,
    historyMaturity: { radius: 2.4, years: 4 },
    tissue: { box: 'auto', layers: 4, tLayer: 0.045, layerGap: 0.024, cell: 0.05, iso: 0.42, density: 2.2, strata: 2.5, ageFrom: 0.5 },
    courses: [
      { id: 'M', pts: [[17.6, 0.0, 10.6, 0.6, 0.35], [16.4, 0.5, 9.6, 0.35, 0.35], [14.6, 1.6, 8.3, 0.7, 0.3], [12.4, 2.9, 6.8, 1.0, 0.15], [9.8, 3.6, 5.5, 1.2, 0.0], [7.2, 3.9, 4.9, 1.3, -0.2], [4.8, 3.9, 4.6, 1.2, -0.35], [2.4, 3.6, 4.4, 1.0, -0.5], [0.4, 3.2, 3.9, 0.7, -0.7], [-1.2, 2.9, 3.3, 0.3, -0.85]] },
      { id: 'N', pts: [[-1.0, 2.7, 2.2, 0.25, 0.6], [1.6, 3.1, 2.4, 0.7, 0.4], [4.2, 3.3, 3.1, 1.0, 0.15], [6.8, 3.2, 3.9, 1.05, -0.1], [9.2, 3.1, 3.7, 1.0, -0.3], [11.4, 3.3, 2.7, 0.85, -0.5], [12.8, 3.7, 1.0, 0.55, -0.7], [13.5, 4.1, -0.7, 0.2, -0.8]] },
      { id: 'S', pts: [[1.0, 0.0, 9.0, 0.6, 0.3], [2.4, 0.45, 8.85, 0.35, 0.35], [3.9, 1.4, 8.0, 0.6, 0.35], [5.8, 2.5, 6.9, 0.9, 0.25], [8.0, 3.0, 6.1, 1.0, 0.1], [10.2, 3.05, 6.0, 0.95, -0.05], [12.0, 2.8, 6.6, 0.7, 0.1], [13.2, 2.4, 7.4, 0.3, 0.2]] },
      { id: 'W', pts: [[1.4, 4.3, 6.8, 0.3, 0.5], [3.6, 4.5, 6.2, 0.8, 0.35], [6.0, 4.75, 5.1, 1.0, 0.1], [8.4, 4.75, 4.0, 1.05, -0.15], [10.8, 4.5, 3.7, 0.95, -0.35], [13.0, 4.2, 4.6, 0.8, -0.5], [14.8, 3.9, 5.9, 0.5, -0.6], [15.9, 3.8, 6.8, 0.18, -0.65]] },
    ],
  },
}

/**
 * C01 tissue, optical (docs/58-core-tissue.md): c01tis2's braided courses and history maturity, its tissue's
 * thickness held in the optics rather than modelled: young, braided strands; developing and mature, each course's own
 * broad sheet, its optical thickness grown with its maturity (clouds of held matter at four depths, seen through one
 * another with parallax). No volumes.
 */
SPACES.c01tis3 = {
  ...SPACES.c01tis2,
  key: 'c01tis3',
  title: 'C01 · Core study: tissue, optical thickness, braided, maturity from history (speculative)',
  coreArmature: { ...SPACES.c01tis2.coreArmature, tissue: { box: 'auto', mode: 'optical', tv0: 0.015, tv1: 0.16, sheetFrom: 0.24 } },
}

/**
 * C01 webs (docs/59-core-webs.md): c01acc's accumulation (its volumes, its spatial distribution: authored), its units
 * remade as the references' morphology: webs spanning between two curved edges from different directions and heights
 * (twisting, bowing, their free ends drawn in), at every depth of a volume: a few long primary webs along each
 * volume's gesture, most of it intermediate (1-4 m), small ones only where it is most mature. The residents' optics.
 */
SPACES.c01web = {
  ...SPACES.c01acc,
  key: 'c01web',
  title: 'C01 · Core study: webs, c01acc refined (speculative)',
  coreArmature: { ...SPACES.c01acc.coreArmature, kind: 'sails', seed: 5, webRate: 12, primaryRate: 0.3, vt0: 0.01, vt1: 0.08, fineFrom: 0.85, fineRate: 0.3 },
}

/**
 * C01 webs between fibres (docs/59-core-webs.md): c01acc's volumes again (authored distribution); in each, long
 * fibres along its flow, wandering across its section and over and under one another; the tissue spans between
 * neighbouring fibres where they run close, and leaves openings where they part. The residents' optics.
 */
SPACES.c01fib = {
  ...SPACES.c01web,
  key: 'c01fib',
  title: 'C01 · Core study: tissue between fibres, c01acc refined (speculative)',
  coreArmature: { ...SPACES.c01web.coreArmature, mode: 'fibres', fibreRate: 1.1, reach: 0.75, webChance: 0.55 },
}

/**
 * C01 minimal-surface tissue (docs/59-core-minimal.md): c01acc's volumes (authored: where it is, how mature), filled
 * with one continuous membrane folded as a minimal surface (a gyroid's zero set in each volume's own coordinates,
 * flattened, elongated along its flow, warped): large cells where young, smaller where mature, interfering where
 * volumes overlap. The residents' optics.
 */
SPACES.c01min = {
  ...SPACES.c01acc,
  key: 'c01min',
  title: 'C01 · Core study: minimal-surface tissue, c01acc refined (speculative)',
  coreArmature: { ...SPACES.c01acc.coreArmature, kind: 'minimal', seed: 9, cell: 0.12, young: [14, 4.0, 8.0], mature: [7.0, 2.2, 4.4], warp: [1.6, 0.45, 1.0], warpFreq: 0.15, edgeNoise: 0.22, vt0: 0.01, vt1: 0.08 },
}

/**
 * C01 grown (docs/59-core-grown.md): the Core grown by the Habitat's own membrane grammar (Study 28K's grown sheet,
 * lib/sheetSolver.js) at the scale of a long history, drawn in the residents' own film. Courses braided along the
 * island (authored, as c01tis2's); maturity from c01acc's volumes (authored); each a broad sheet held where it rises
 * and along its middle, grown as much as it is mature (saddles, folds, lobes, self-contact), doubled where old, newer
 * tissue curling out of its margin where mature.
 */
SPACES.c01grow = {
  ...SPACES.c01acc,
  key: 'c01grow',
  title: 'C01 · Core study: grown, in the membrane grammar of the residents (speculative)',
  coreArmature: { ...SPACES.c01acc.coreArmature, kind: 'grown', seed: 13, courses: SPACES.c01tis2.coreArmature.courses.map((c) => (c.id === 'S' ? { ...c, pts: [[2.0, 1.7, 8.9, 0.3, 0.3], [3.4, 2.0, 8.3, 0.6, 0.35], ...c.pts.slice(3)] } : c.id === 'W' ? { ...c, pts: c.pts.map((q) => [q[0], q[1] * 0.92, ...q.slice(2)]) } : c)), ds: 0.8, nv: 8, refine: 5, widen: 1.3, droop: 0.2, support: 4.5, along: 0.16, across: 0.18, lobe: 0.14, gravity: 0.0009, carry: 0.55, memory: 0.004, bend: 0.45, thickness: 0.25, layerFrom: 0.68, layerChance: 0.6, layerLen: [4.0, 3.0], layerReach: [1.6, 1.0], layerCurl: [110, 60], layerGap: 6, thirdFrom: 1.1, peel: 2.2, sourceW: 0.95, bridgeFrom: 0.7, bridgeReach: 1.9, bridgesPer: 1, matureWide: 0.5, growFrom: 0.55, underShare: 1 },
}

/**
 * C01 grown from the record (docs/59-core-grown.md): c01grow's construction and courses (authored), its maturity read
 * from the pre-arrival record instead of c01acc's volumes (what settled near each point of a course and how long ago,
 * ×4 a declared extrapolation): where it buckles, swells, doubles and grows newer layers follows where matter
 * actually accumulated. Read only.
 */
SPACES.c01growh = {
  ...SPACES.c01grow,
  key: 'c01growh',
  title: 'C01 · Core study: grown, maturity from the pre-arrival record (speculative)',
  coreArmature: { ...SPACES.c01grow.coreArmature, historyMaturity: { radius: 2.6, years: 4, smooth: 2.5 } },
}

/**
 * C01 multiscale accretion (docs/60-core-accretion.md): c01grow's primary formations (a little narrower), and
 * successive generations of the same grammar grown out of older tissue toward where the formation is mature
 * (c01acc's volumes, authored, as its accumulation field): an intermediate generation (1.4–4 m) that curls, leans and
 * overlaps between and around the primaries, and a fine generation (0.4–1 m) gathered only where it is oldest.
 */
SPACES.c01accr = {
  ...SPACES.c01grow,
  key: 'c01accr',
  title: 'C01 · Core study: multiscale accretion from c01grow (speculative)',
  coreArmature: {
    ...SPACES.c01grow.coreArmature,
    widen: 1.1,
    accrete: {
      densityPower: 2,
      spread: 1.4,
      gens: [
        { count: 95, length: [1.7, 2.0], src: [0.45, 0.45], maxDown: 0.45, maxDrop: 1.1, flare: [1.0, 0.7], curl: [0.4, 1.1], twist: 0.8, ds: 0.26, nv: 7, ga: 0.12, gc: 0.36, from: 0.35, power: 2, reach: 2.4, space: 0.65, refine: 3, alpha: 1.15, dense: 1.0, under: 0.85, away: 0.35, toward: 0.5, lean: 0.45, maxRise: 0.5, look: { tint: '#C0BCEE', gain: 0.95, edgeGlow: 0.18, specular: 0.09 } },
        { count: 320, length: [0.45, 0.6], src: [0.18, 0.22], maxDown: 0.6, maxDrop: 0.6, flare: [1.0, 0.8], curl: [0.8, 1.8], twist: 1.4, ds: 0.11, nv: 5, ga: 0.15, gc: 0.5, from: 0.62, power: 3, reach: 1.4, space: 0.2, refine: 2, alpha: 1.2, under: 0.8, away: 0.5, toward: 0.35, lean: 0.25, maxRise: 0.3, look: { tint: '#B9B3EC', gain: 0.92, edgeGlow: 0.22, specular: 0.1 } },
      ],
    },
  },
}

/**
 * C01 multiscale accretion from the record (docs/60-core-accretion.md): c01accr's construction (courses and the
 * volumes' extent authored), its maturity read from the pre-arrival record (×4, declared): where the primaries buckle
 * and double, and where each later generation is accepted and gathers, follow where matter actually accumulated.
 */
SPACES.c01accrh = {
  ...SPACES.c01accr,
  key: 'c01accrh',
  title: 'C01 · Core study: multiscale accretion, maturity from the pre-arrival record (speculative)',
  coreArmature: { ...SPACES.c01accr.coreArmature, historyMaturity: { radius: 2.6, years: 4, smooth: 2.5 } },
}

/**
 * C01 structural volume (docs/61-core-volume.md): c01accr developed, not replaced (c01accr is its fallback).
 *   - Elevation: the courses differentiated in height and reach: a high sweep rising out of the south-west shore to
 *     about 6 m and on east, free; the main course as before, coming down on the south-east land; the south course
 *     mid-height; the north course low (about 2.6 m) and reaching out over the north shore toward the arrival.
 *   - Support: where the formation meets the ground (the high sweep's source, the main course's landing) and beneath its
 *     most mature accumulation, twisted sheets rise from a shared foundation into the tissue above (`accrete.rise`).
 *   - The intermediate generation shapes the outline too: some grows on beyond older margins (`edge`), some spans
 *     between neighbouring sheets (`bridge`), some develops earlier units further (`chain`).
 *   - Rims in metres (`edgeW`), so the small generations read as edged forms rather than a haze.
 */
const VOL_COURSES = [
  { id: 'W', kMin: 0.45, pts: [[1.2, 0.0, 9.0, 0.95, 0.45], [2.6, 0.7, 8.5, 0.9, 0.5], [4.4, 1.9, 7.7, 0.95, 0.4], [6.4, 3.3, 6.7, 1.05, 0.15], [8.6, 4.5, 5.6, 1.2, 0.0], [10.8, 5.2, 4.6, 1.25, -0.15], [12.4, 5.3, 4.1, 0.95, -0.28], [13.6, 5.2, 4.2, 0.5, -0.34], [14.6, 5.05, 4.4, 0.12, -0.38]] },
  SPACES.c01tis2.coreArmature.courses.find((c) => c.id === 'M'),
  { id: 'N', pts: [[-1.0, 2.6, 2.2, 0.25, 0.6], [1.6, 2.9, 2.4, 0.7, 0.4], [4.2, 3.0, 3.0, 1.0, 0.15], [6.8, 3.0, 3.5, 1.0, -0.1], [9.2, 2.9, 3.2, 0.95, -0.3], [11.2, 2.9, 1.9, 0.85, -0.5], [12.6, 3.0, 0.2, 0.6, -0.7], [13.8, 3.2, -1.6, 0.35, -0.8], [14.8, 3.4, -3.0, 0.15, -0.85]] },
  SPACES.c01grow.coreArmature.courses.find((c) => c.id === 'S'),
]
const VOL_GENS = SPACES.c01accr.coreArmature.accrete.gens
SPACES.c01vol = {
  ...SPACES.c01accr,
  key: 'c01vol',
  title: 'C01 · Core study: structural volume, develops c01accr (speculative)',
  coreArmature: {
    ...SPACES.c01accr.coreArmature,
    courses: VOL_COURSES,
    edgeW: 0.35,
    peel: 1.4,
    sourceW: 0.75,
    accrete: {
      ...SPACES.c01accr.coreArmature.accrete,
      edgeHosts: true,
      // (Leaning: from clear ground beyond the residents into the accumulation they carry, broad where they spread on
      // the ground, drawn in, spreading again into the tissue; at the main course's source and round the mature mass.)
      rise: { at: ['M'], per: [2, 2], spread: 1.4, clear: 2.0, reach: 4.8, minLean: 2.6, minTop: 1.8, maxTop: 3.6, apart: 0.9, base: [0.7, 0.35], waist: [0.3, 0.12], top: [0.45, 0.3], twist: [0.35, 0.4], ga: 0.05, gc: 0.32, bend: 0.45, steps: 160, refine: 3, beneath: 2, spacing: 5.5, from: 0.5, samples: 600, edgeW: 0.22, alpha: 1.0 },
      gens: [
        { ...VOL_GENS[0], count: 110, edge: 0.3, bridge: 0.06, chain: 0.2, edgeRise: 1.3, edgeReach: 2.8, edgeCurl: [0.2, 0.6], edgeLong: 1.2, edgeW: 0.16 },
        { ...VOL_GENS[1], edgeW: 0.06, alpha: 0.95, look: { tint: '#B9B3EC', gain: 0.92, edgeGlow: 0.28, specular: 0.1 } },
      ],
    },
  },
}

/**
 * C01 structural volume from the record (docs/61-core-volume.md): c01vol's construction (its courses and the volumes'
 * extent authored), its maturity from the pre-arrival record by how long matter has lain (fully developed after 900 s,
 * `abs`) against a fixed calibration (`ref`: what b03final's 900 s record gives), and each generation given a fixed
 * number of opportunities (`samples`): how many units grow, how large, and how often they span to neighbours or develop
 * earlier units further all follow the record. Read only.
 */
SPACES.c01volh = {
  ...SPACES.c01vol,
  key: 'c01volh',
  title: 'C01 · Core study: structural volume, developed from the pre-arrival record (speculative)',
  coreArmature: {
    ...SPACES.c01vol.coreArmature,
    historyMaturity: { radius: 2.6, years: 4, smooth: 2.5, abs: true, matureAge: 900, ref: 0.0599 },
    accrete: {
      ...SPACES.c01vol.coreArmature.accrete,
      gens: [
        { ...SPACES.c01vol.coreArmature.accrete.gens[0], samples: 1300, bridge: 0.1, chain: 0.35 },
        { ...SPACES.c01vol.coreArmature.accrete.gens[1], samples: 1500 },
      ],
    },
  },
}

/** The same rules, a longer history: the same world with 1800 s before arrival. */
SPACES.c01volh1800 = {
  ...SPACES.c01volh,
  key: 'c01volh1800',
  title: 'C01 · Core study: structural volume from a longer pre-arrival history, 1800 s (speculative)',
  age: { ...(SPACES.c01volh.age ?? {}), span: 1800 },
}

/**
 * C01 collective morphology (docs/62-core-collective.md): c01accr (the working visual baseline: its courses,
 * accumulation field and generations), its construction hierarchy reversed. A course's body is no longer one broad sheet
 * that the generations fill, but many intermediate sheets grown one out of another along it, in strands (more where it
 * is more mature) that part and rejoin, the upper ones lifted as it matures: the outline and volume are theirs. Broad,
 * clear sheets go on only where a course leaves the body: down to the south-east land, out east, out north-east.
 */
SPACES.c01col = {
  ...SPACES.c01accr,
  key: 'c01col',
  title: 'C01 · Core study: collective morphology, from c01accr (speculative)',
  coreArmature: {
    ...SPACES.c01accr.coreArmature,
    // (Its courses c01accr's, but where M comes down to the south-east land it arches (out, then down to a small foot), and
    // N reaches a little further toward the arrival.)
    courses: SPACES.c01accr.coreArmature.courses.map((c) =>
      c.id === 'M'
        ? { ...c, pts: [[17.9, 0.0, 10.9, 0.4, 0.3], [17.3, 0.9, 10.2, 0.5, 0.35], [16.3, 2.3, 9.2, 0.7, 0.35], [14.8, 3.3, 8.0, 0.9, 0.3], [12.8, 3.7, 6.8, 1.0, 0.15], ...c.pts.slice(4)] }
        : c.id === 'N'
          ? { ...c, pts: [...c.pts, [14.4, 4.5, -2.4, 0.12, -0.85]] }
          : c.id === 'S'
            ? { ...c, minH: 1.9 }
            : c.id === 'W'
              ? { ...c, strands: 2, rise: 0.5 }
              : c.id === 'M'
                ? { ...c, strands: 2 }
                : c,
    ),
    // (The extensions' curl-under layers shorter than the primaries' were, so they roll rather than hang.)
    layerReach: [1.0, 0.7],
    layerCurl: [100, 50],
    collective: {
      from: 0.85,
      minH: 3.0,
      source: 0.6,
      strands: 1,
      wave: [9, 3],
      apart: [0.4, 0.2],
      apartUp: [0.7, 0.2],
      strandStep: 0.06,
      radius: 0.6,
      rise: 0,
      long: [6.5, 5.0],
      overlap: [0.3, 0.4],
      width: [[1.4, 1.2], 0.25],
      bankScale: 0.45,
      bankDev: 0.2,
      bankWave: [12, 5],
      bankJit: 0.08,
      twist: 0.15,
      bow: 0.15,
      endLift: 0.25,
      endYaw: 0.15,
      shingle: 0.25,
      cup: 0.12,
      ds: 0.35,
      nv: 9,
      edgeW: 0.35,
      inset: 3.5,
      taper: 3.0,
      extAlpha: 0.6,
      extHW: 'course',
      extMin: 2.5,
      extLayers: true,
      extLayerMin: 6,
      gc: 0.22,
      ga: 0.06,
      memory: 0.004,
      refine: 4,
      roll: { chance: 0.25, from: [0.3, 0.2], span: [0.5, 0.25], reach: [0.8, 0.5], curl: [110, 40], under: 1 },
      look: { tint: '#BBB3EE', gain: 0.95, edgeGlow: 0.16, specular: 0.1 },
      extLook: { tint: '#CDD1F5', gain: 1.25, edgeGlow: 0.24, specular: 0.11 },
    },
    // (The generations a level below the body's sheets: a secondary one, 1–2.5 m, fewer; and the fine one.)
    accrete: {
      ...SPACES.c01accr.coreArmature.accrete,
      gens: [
        { ...SPACES.c01accr.coreArmature.accrete.gens[0], count: 45, minH: 2.5, length: [1.3, 1.2], src: [0.3, 0.25], flare: [0.9, 0.5], align: 0.8, curl: [0.1, 0.4], twist: 0.5, under: 0.5, away: 0.2, toward: 0.25, lean: 0.6, maxRise: 0.8, maxDrop: 0.7, cover: [0.9, 2.0], edgeW: 0.12 },
        { ...SPACES.c01accr.coreArmature.accrete.gens[1], count: 170, from: 0.85, minH: 2.6, align: 0.6, curl: [0.3, 0.7], under: 0.55, lean: 0.5, maxDrop: 0.45, cover: [0.9, 2.0], edgeW: 0.05 },
      ],
    },
  },
}

/**
 * C01 collective morphology from the record (docs/62-core-collective.md): c01col's construction, its maturity read
 * from the pre-arrival record as c01volh reads it (how long matter has lain, fully developed after 900 s, against a fixed
 * calibration; ×4 declared), and each later generation given a fixed number of opportunities: where the collective
 * body forms, how far the clear extensions reach, and how much accumulates between the layers follow the record.
 * Read only.
 */
SPACES.c01colh = {
  ...SPACES.c01col,
  key: 'c01colh',
  title: 'C01 · Core study: collective morphology, developed from the pre-arrival record (speculative)',
  coreArmature: {
    ...SPACES.c01col.coreArmature,
    historyMaturity: { radius: 2.6, years: 4, smooth: 2.5, abs: true, matureAge: 900, ref: 0.0599 },
    accrete: {
      ...SPACES.c01col.coreArmature.accrete,
      gens: [
        { ...SPACES.c01col.coreArmature.accrete.gens[0], samples: 900 },
        { ...SPACES.c01col.coreArmature.accrete.gens[1], samples: 1400 },
      ],
    },
  },
}

/**
 * C01 collective morphology, readable (docs/63-core-extended.md): c01col exactly (the same sheets, the same seed), drawn
 * so its hierarchy reads: each body sheet its own mesh, so the translucent sheets are composited far to near (`split`);
 * the film denser and deeper where the formation is mature, clear where young (`optics`), against c01col's paler
 * mature sheets; a lit rim on young sheets, only a fine lip on mature ones (`rim`), so the layers inside a developed
 * region are not each outlined; the clear extensions clearer, with a broad rim.
 */
SPACES.c01colr = {
  ...SPACES.c01col,
  key: 'c01colr',
  title: 'C01 · Core study: collective morphology, drawn for its hierarchy (speculative; c01col’s geometry)',
  coreArmature: {
    ...SPACES.c01col.coreArmature,
    collective: {
      ...SPACES.c01col.coreArmature.collective,
      split: true,
      optics: { a: [0.24, 0.62], t: [0.62, 0.26] },
      rim: [0.42, 0.1],
      extOptics: { a: [0.22, 0.4], t: [0.66, 0.5] },
      extRim: 0.45,
    },
    accrete: {
      ...SPACES.c01col.coreArmature.accrete,
      gens: SPACES.c01col.coreArmature.accrete.gens.map((G) => ({ ...G, optics: { a: [0.2, 0.55], t: [0.5, 0.22] } })),
    },
  },
}

/**
 * C01 collective morphology, refined (docs/63-core-extended.md): c01colr's optics and c01col's composition, its sheets
 * given a rhythm by how developed they are: where young, long, broad and calm (the course's own lie); where mature,
 * smaller (about 3 × 2 m), turning further from the course and twisting, so a developed region holds differently
 * oriented surfaces at different depths, and more of their margins roll under. Half the secondary generation grows on
 * from a sheet's margin, continuing it as a smaller shingle; the fine one stays between the layers.
 */
SPACES.c01colf = {
  ...SPACES.c01colr,
  key: 'c01colf',
  title: 'C01 · Core study: collective morphology, a rhythm of development (speculative)',
  coreArmature: {
    ...SPACES.c01colr.coreArmature,
    collective: {
      ...SPACES.c01colr.coreArmature.collective,
      long: [5.6, 2.8],
      width: [[1.9, 1.05], 0.3],
      overlap: [0.25, 0.45],
      bankMature: 2.6,
      twistMature: 2.2,
      roll: { ...SPACES.c01col.coreArmature.collective.roll, chance: 0.6 },
    },
    accrete: {
      ...SPACES.c01colr.coreArmature.accrete,
      gens: [
        { ...SPACES.c01colr.coreArmature.accrete.gens[0], edge: 0.5, edgeReach: 1.6, edgeRise: 0.4, edgeCurl: [0.08, 0.25], edgeLong: 1.0 },
        { ...SPACES.c01colr.coreArmature.accrete.gens[1], count: 130 },
      ],
    },
  },
}

/**
 * C01 collective morphology, extended (docs/63-core-extended.md): c01col's construction over the record's own
 * distribution (as c01colh reads it): where matter accumulated apart (by colonies 4 and 5; over colony 7 and its
 * south-east fan), separate bodies grow from where each is most mature outward, in smaller related sheets; young reaches
 * go at most 4 m beyond a body; two bodies are joined by one clear sheet only where they are within 8 m, so the island's
 * middle, where nothing settled, stays a quiet interval crossed by a few. A development order from the record (`develop`):
 * one build, revealed in the order its places became mature. Read only.
 */
SPACES.c01colx = {
  ...SPACES.c01colh,
  key: 'c01colx',
  title: 'C01 · Core study: collective morphology extended over the record’s two accumulations (speculative)',
  coreArmature: {
    ...SPACES.c01colh.coreArmature,
    // (c01col's courses, and one crossing course at each of the record's accumulations, so each develops where
    // gestures cross, as reference 01's mature region does: authored.)
    courses: [
      // (Only the two main gestures, M and W, grow on across the middle; N does not.)
      // (Where four courses meet by colonies 4 and 5, fewer strands each, so they cross rather than pile up.)
      ...SPACES.c01col.coreArmature.courses.map((c) => (c.id === 'W' ? { ...c, strands: 3, rise: 0.5 } : c.id === 'S' ? { ...c, strands: 2 } : c.id === 'N' ? { ...c, strands: 2, spread: 0 } : { ...c, strands: 3 })),
      { id: 'X1', strands: 2, pts: [[-2.5, 2.4, 8.0, 0.4, 0.4], [0.0, 3.3, 5.6, 0.9, 0.3], [1.8, 3.8, 3.6, 1.1, 0.15], [3.4, 4.0, 1.8, 1.1, -0.1], [5.0, 3.7, 0.0, 0.8, -0.3], [6.2, 3.3, -1.2, 0.3, -0.45]] },
      { id: 'X2', strands: 3, pts: [[10.0, 2.8, 9.5, 0.4, 0.45], [11.2, 3.4, 7.5, 0.9, 0.3], [12.4, 3.9, 5.5, 1.1, 0.1], [13.4, 4.2, 3.4, 1.0, -0.15], [14.2, 4.0, 1.4, 0.7, -0.35], [14.8, 3.6, -0.2, 0.25, -0.5]] },
    ],
    // (c01colf's sheets and optics: the same rhythm of development, the same drawing.)
    collective: {
      ...SPACES.c01colf.coreArmature.collective,
      from: 0.5,
      spread: 5,
      strandStep: 0.12,
      radius: 1.0,
      apart: [0.9, 0.4],
      apartUp: [0.4, 0.2],
      fromSeed: true,
      develop: { steps: 18, step: 0.03, unfold: 0.05, dur: 0.06 },
      reach: 4.0,
      spanMax: 8.0,
      extTip: true,
      roll: { ...SPACES.c01colf.coreArmature.collective.roll, chance: 0.35 },
    },
    accrete: {
      ...SPACES.c01colh.coreArmature.accrete,
      gens: [
        { ...SPACES.c01colf.coreArmature.accrete.gens[0], samples: 2400, from: 0.45 },
        { ...SPACES.c01colf.coreArmature.accrete.gens[1], samples: 3200, from: 0.6 },
      ],
    },
  },
}

/**
 * C01 collective morphology, extended, with long clear gestures (docs/63-core-extended.md): c01colx, its bodies spread
 * less far from where matter accumulated (2.5 m against 5), and its young reaches and the joins between bodies long
 * (8 m, across up to 10 m), so the main courses cross the island as broad, clear sheets that emerge from the two
 * developed regions and join them, at different depths, instead of more body.
 */
SPACES.c01colxg = {
  ...SPACES.c01colx,
  key: 'c01colxg',
  title: 'C01 · Core study: collective morphology extended over the record, with long clear gestures (speculative)',
  coreArmature: {
    ...SPACES.c01colx.coreArmature,
    collective: { ...SPACES.c01colx.coreArmature.collective, spread: 2.5, reach: 8, spanMax: 10 },
  },
}

/** The same rules, a longer history: the same world with 1800 s before arrival. */
SPACES.c01colh1800 = {
  ...SPACES.c01colh,
  key: 'c01colh1800',
  title: 'C01 · Core study: collective morphology from a longer pre-arrival history, 1800 s (speculative)',
  age: { ...(SPACES.c01colh.age ?? {}), span: 1800 },
}

/**
 * Accumulation sketch (docs/64-accumulation-directions.md, NOT a candidate): what a resident's own upkeep ring could
 * become as it consolidates (rings into rims). Colony 10's three residents; their rings at 1.05 m (where upkeep is laid,
 * 0.65–1.3 m), their maturity the ring's amount two hours after arrival in the headless run of the same seed (a
 * projection, not this visit's state). c01colf's sheets, low and banked, two laminae, rolled lips. Speculative.
 */
SPACES.accring = {
  ...SPACES.c01colf,
  key: 'accring',
  title: 'Accumulation sketch: rings into rims, colony 10 (speculative; projected maturity)',
  coreArmature: {
    ...SPACES.c01colf.coreArmature,
    courses: [
      { id: 'R02', strands: 2, minH: 0.1, pts: [[12.559,0.22,20.389,0.24,0.9],[12.436,0.22,20.711,0.24,0.9],[12.215,0.22,20.976,0.24,0.9],[11.92,0.22,21.155,0.24,0.9],[11.583,0.22,21.229,0.24,0.9],[11.241,0.22,21.189,0.24,0.9]] },
      { id: 'R023', strands: 2, minH: 0.1, pts: [[10.83,0.22,20.963,0.24,0.9],[10.614,0.22,20.694,0.24,0.9],[10.497,0.22,20.37,0.24,0.9],[10.492,0.22,20.025,0.24,0.9],[10.598,0.22,19.697,0.24,0.9],[10.805,0.22,19.421,0.24,0.9]] },
      { id: 'R044', strands: 2, minH: 0.1, pts: [[11.207,0.22,19.181,0.24,0.9],[11.548,0.22,19.13,0.24,0.9],[11.888,0.22,19.193,0.24,0.9],[12.188,0.22,19.362,0.24,0.9],[12.418,0.22,19.619,0.24,0.9],[12.552,0.22,19.937,0.24,0.9]] },
      { id: 'R12', strands: 2, minH: 0.1, pts: [[13.229,0.22,21.819,0.24,0.9],[13.106,0.22,22.141,0.24,0.9],[12.885,0.22,22.406,0.24,0.9],[12.59,0.22,22.585,0.24,0.9],[12.253,0.22,22.659,0.24,0.9],[11.911,0.22,22.619,0.24,0.9]] },
      { id: 'R123', strands: 2, minH: 0.1, pts: [[11.5,0.22,22.393,0.24,0.9],[11.284,0.22,22.124,0.24,0.9],[11.167,0.22,21.8,0.24,0.9],[11.162,0.22,21.455,0.24,0.9],[11.268,0.22,21.127,0.24,0.9],[11.475,0.22,20.851,0.24,0.9]] },
      { id: 'R144', strands: 2, minH: 0.1, pts: [[11.877,0.22,20.611,0.24,0.9],[12.218,0.22,20.56,0.24,0.9],[12.558,0.22,20.623,0.24,0.9],[12.858,0.22,20.792,0.24,0.9],[13.088,0.22,21.049,0.24,0.9],[13.222,0.22,21.367,0.24,0.9]] },
      { id: 'R22', strands: 2, minH: 0.1, pts: [[13.089,0.22,18.969,0.24,0.9],[12.966,0.22,19.291,0.24,0.9],[12.745,0.22,19.556,0.24,0.9],[12.45,0.22,19.735,0.24,0.9],[12.113,0.22,19.809,0.24,0.9],[11.771,0.22,19.769,0.24,0.9]] },
      { id: 'R223', strands: 2, minH: 0.1, pts: [[11.36,0.22,19.543,0.24,0.9],[11.144,0.22,19.274,0.24,0.9],[11.027,0.22,18.95,0.24,0.9],[11.022,0.22,18.605,0.24,0.9],[11.128,0.22,18.277,0.24,0.9],[11.335,0.22,18.001,0.24,0.9]] },
      { id: 'R244', strands: 2, minH: 0.1, pts: [[11.737,0.22,17.761,0.24,0.9],[12.078,0.22,17.71,0.24,0.9],[12.418,0.22,17.773,0.24,0.9],[12.718,0.22,17.942,0.24,0.9],[12.948,0.22,18.199,0.24,0.9],[13.082,0.22,18.517,0.24,0.9]] },
    ],
    volumes: [{ id: 'ring0', pts: [[11.48, 0.25, 20.18, 1.5, 0.6, 0.58], [11.58, 0.25, 20.18, 1.5, 0.6, 0.58]] }, { id: 'ring1', pts: [[12.15, 0.25, 21.61, 1.5, 0.6, 0.99], [12.25, 0.25, 21.61, 1.5, 0.6, 0.99]] }, { id: 'ring2', pts: [[12.01, 0.25, 18.76, 1.5, 0.6, 1.00], [12.11, 0.25, 18.76, 1.5, 0.6, 1.00]] }],
    collective: {
      ...SPACES.c01colf.coreArmature.collective,
      from: 0.45,
      minH: 0.1,
      minBody: 0.8,
      minSeg: 0.4,
      reach: 0.01,
      long: [1.1, 0.7],
      width: [[0.28, 0.22], 0.3],
      overlap: [0.2, 0.35],
      radius: 0.12,
      apart: [0.6, 0.3],
      apartUp: [0.9, 0.3],
      rise: 0.12,
      shingle: 0.06,
      endLift: 0.12,
      endYaw: 0.1,
      bow: 0.05,
      ds: 0.12,
      nv: 6,
      edgeW: 0.06,
      rim: [0.08, 0.03],
      roll: { ...SPACES.c01colf.coreArmature.collective.roll, chance: 0.5, reach: [0.18, 0.12] },
    },
    accrete: {
      ...SPACES.c01colf.coreArmature.accrete,
      gens: [
        { ...SPACES.c01colf.coreArmature.accrete.gens[1], count: 40, minH: 0.12, length: [0.18, 0.14], src: [0.06, 0.05], ds: 0.05, cover: null, maxDrop: 0.2, maxDown: 0.3, reach: 0.5 },
      ],
    },
  },
}

/**
 * Accreted Habitat, prototype (docs/65-accreted-habitat.md): b03final, its lifecycles recording how long each cell's
 * matter has lain (`consolidate`, a record only), and at two colonies, the most consolidated (10) and a young one beside
 * it (11), a structure grown from their deposits in three generations of one grammar: plates laid on the deposit
 * (residual skin), tissue rising and curling from them (rising tissue), and tiers, spans and continuations where it is
 * most mature (collective). Each sheet appears as the live matter-time at its source passes its threshold, and recedes if
 * the matter is taken. SPECULATIVE: the structure holds no matter and the simulation does not read it.
 */
const AH_LOOK = { tint: '#BDB6EE', gain: 0.95, edgeGlow: 0.2, specular: 0.1 }
SPACES.acchab = {
  ...SPACES.b03final,
  key: 'acchab',
  title: 'Accreted Habitat · prototype at colonies 10 and 11 (speculative)',
  consolidate: { hold: 1800 },
  coreArmature: {
    kind: 'grown',
    seed: 21,
    courses: [],
    volumes: [],
    look: AH_LOOK,
    habitat: {
      sites: [
        { x: 11.9, z: 20.2, r: 3.0 },
        { x: 15.1, z: 16.1, r: 2.6 },
      ],
      cref: 200,
      hold: 1800,
      near: 0.5,
      ring: 0.5,
      ringAt: [0.7, 1.25],
      potMin: 0.08,
      potPower: 2,
      flow: [0.6, 0.8],
      wFlow: 0.5,
      wGrad: 0.7,
      wAway: 0.4,
      clear: 0.8,
      clearH: 2.4,
      lift: 1.2,
      hostEvery: 2,
      groundFrom: 0.12,
      step: 0.03,
      w: 0.25,
      unfold: 0.6,
    },
    accrete: {
      gens: [
        // Residual skin: plates laid on the deposit, nearly flat, shingled along the way growth takes there.
        { count: 220, length: [0.3, 0.35], src: [0.16, 0.12], flare: [1.3, 0.6], curl: [0.05, 0.3], twist: 0.4, ds: 0.07, nv: 5, ga: 0.1, gc: 0.4, from: 0.12, power: 1, reach: 0.35, space: 0.16, refine: 2, alpha: 1.0, dense: 1.0, under: 0, away: 0.08, toward: 0.05, lean: 0.9, maxRise: 0.12, maxDown: 0.05, maxDrop: 0.06, edgeW: 0.04, thr: 0.06, thrJit: 0.12, optics: { a: [0.28, 0.62], t: [0.5, 0.22] }, look: AH_LOOK },
        // Rising tissue: from the plates and their margins, up, out and curling.
        { count: 90, length: [0.55, 0.6], src: [0.2, 0.18], flare: [1.1, 0.6], curl: [0.5, 0.8], twist: 0.7, ds: 0.1, nv: 6, ga: 0.12, gc: 0.38, from: 0.3, power: 2, reach: 0.5, space: 0.3, refine: 3, under: 0, away: 0.7, toward: 0.3, lean: 0.35, maxRise: 1.0, maxDown: 0.1, maxDrop: 0.15, edge: 0.4, edgeGen: 1, edgeFrom: 1, edgeReach: 0.5, edgeRise: 0.6, edgeCurl: [0.4, 0.8], edgeLong: 1.0, edgeW: 0.06, thr: 0.3, thrJit: 0.15, optics: { a: [0.22, 0.58], t: [0.6, 0.28] }, look: AH_LOOK },
        // Collective: tiers from the rising tissue's margins, spans between neighbouring growths, continuations.
        { count: 90, length: [0.6, 0.7], src: [0.22, 0.2], flare: [1.0, 0.7], curl: [0.4, 1.0], twist: 0.8, ds: 0.11, nv: 6, ga: 0.12, gc: 0.38, from: 0.55, power: 3, reach: 0.7, space: 0.3, refine: 3, under: 0.15, away: 0.55, toward: 0.4, lean: 0.35, maxRise: 0.9, maxDown: 0.2, maxDrop: 0.3, edge: 0.35, edgeGen: 2, edgeFrom: 2, edgeReach: 0.6, edgeRise: 0.8, edgeCurl: [0.3, 0.8], edgeLong: 1.1, bridge: 0.3, bridgeReach: 1.4, chain: 0.25, edgeW: 0.06, thr: 0.6, thrJit: 0.2, optics: { a: [0.22, 0.55], t: [0.62, 0.3] }, look: AH_LOOK },
      ],
    },
  },
}

/**
 * Accreted Habitat, prototype 2 (docs/65): acchab's mechanism and sites; its sheets fewer, larger and calmer, oriented
 * together (the way growth takes there: mostly the drift and toward richer deposit, little away from the residents, so
 * not radial), the rising tissue continuing the skin's margins, and growth gathered where neighbouring deposits overlap
 * (`potPower` 3, less of the anticipated ring), so it does not follow the rings round.
 */
SPACES.acchab2 = {
  ...SPACES.acchab,
  key: 'acchab2',
  title: 'Accreted Habitat · prototype 2: fewer, larger, related laminae (speculative)',
  coreArmature: {
    ...SPACES.acchab.coreArmature,
    seed: 23,
    habitat: { ...SPACES.acchab.coreArmature.habitat, ring: 0.3, potPower: 3, wFlow: 0.8, wGrad: 0.8, wAway: 0.15, hostEvery: 3, groundFrom: 0.2 },
    accrete: {
      gens: [
        { ...SPACES.acchab.coreArmature.accrete.gens[0], count: 45, length: [0.6, 0.4], src: [0.3, 0.2], flare: [1.2, 0.5], curl: [0.05, 0.12], twist: 0.15, ds: 0.1, nv: 6, reach: 0.5, space: 0.35, lean: 1.0, away: 0.05, maxRise: 0.15, edgeW: 0.05, refine: 3 },
        { ...SPACES.acchab.coreArmature.accrete.gens[1], count: 28, length: [1.0, 0.5], src: [0.32, 0.2], flare: [1.15, 0.4], curl: [0.4, 0.25], twist: 0.2, ds: 0.12, nv: 7, edge: 0.75, edgeReach: 0.8, edgeRise: 0.9, edgeCurl: [0.35, 0.3], edgeLong: 1.0, away: 0.55, toward: 0.25, lean: 0.55, maxRise: 1.1, reach: 0.8, space: 0.45 },
        { ...SPACES.acchab.coreArmature.accrete.gens[2], count: 30, length: [0.9, 0.5], src: [0.3, 0.2], flare: [1.1, 0.5], curl: [0.35, 0.35], twist: 0.25, ds: 0.12, nv: 7, edge: 0.45, edgeReach: 0.9, edgeRise: 0.9, edgeCurl: [0.3, 0.4], edgeLong: 1.0, bridge: 0.35, bridgeReach: 1.6, chain: 0.15, away: 0.5, toward: 0.35, lean: 0.5, reach: 0.9, space: 0.4 },
      ],
    },
  },
}

/**
 * Accreted Habitat, prototype 3 (docs/65): the same mechanism; the deposit grows as laminae laid along it rather than
 * from points. Through each site's most consolidated places, courses are traced the way the deposit lies (the drift,
 * bent toward richer deposit); along them, c01colf's collective sheets: on the ground where young, rising and stacked
 * (two strands, strata) where consolidated, margins rolling; smaller growth continues their margins, spans between
 * neighbouring laminae and stays between them. Each sheet appears and recedes with the live matter-time at its source.
 */
SPACES.acchab3 = {
  ...SPACES.acchab2,
  key: 'acchab3',
  title: 'Accreted Habitat · prototype 3: laminae along the deposit (speculative)',
  coreArmature: {
    ...SPACES.acchab2.coreArmature,
    seed: 25,
    habitat: {
      ...SPACES.acchab2.coreArmature.habitat,
      groundFrom: 0.3,
      streams: { from: 0.35, perSite: 5, spacing: 0.9, clear: 0.85, steps: 22, end: 0.15, lift: 1.1, liftPow: 2, hw: 0.42, bank: 0.6, strands: 2, wFlow: 1, wGrad: 0.4 },
    },
    collective: {
      ...SPACES.c01colf.coreArmature.collective,
      split: true,
      from: 0.2,
      minH: 0,
      minBody: 0.6,
      minSeg: 0.35,
      reach: 0.01,
      fromSeed: true,
      long: [1.3, 0.8],
      width: [[0.42, 0.3], 0.3],
      overlap: [0.2, 0.35],
      radius: 0.15,
      apart: [0.4, 0.2],
      apartUp: [0.5, 0.2],
      strandStep: 0.15,
      rise: 0.25,
      shingle: 0.06,
      endLift: 0.2,
      endYaw: 0.15,
      bow: 0.06,
      ds: 0.12,
      nv: 6,
      cup: 0.1,
      edgeW: 0.06,
      rim: [0.1, 0.03],
      bankScale: 1,
      bankDev: 0.25,
      bankWave: [3, 1.5],
      bankJit: 0.1,
      twist: 0.2,
      bankMature: 1.8,
      twistMature: 1.6,
      roll: { chance: 0.5, from: [0.3, 0.2], span: [0.5, 0.25], reach: [0.2, 0.15], curl: [110, 40], under: 1 },
      thr: 0.12,
      thrStrand: 0.2,
      thrJit: 0.08,
      rollThr: 0.15,
      optics: { a: [0.26, 0.62], t: [0.58, 0.26] },
      look: AH_LOOK,
    },
    accrete: {
      gens: [
        { ...SPACES.acchab2.coreArmature.accrete.gens[0], count: 30, thr: 0.06 },
        { ...SPACES.acchab2.coreArmature.accrete.gens[1], count: 24, edge: 0.7, edgeGen: 1, edgeFrom: 0, thr: 0.3 },
        { ...SPACES.acchab2.coreArmature.accrete.gens[2], count: 26, edge: 0.4, edgeGen: 2, edgeFrom: 2, bridge: 0.4, bridgeReach: 1.4, thr: 0.55 },
      ],
    },
  },
}

/**
 * Accreted Habitat, candidate (docs/66-accreted-habitat-candidate.md): b03final, its lifecycles recording how long
 * each cell's matter has lain (`consolidate`, a record only: the simulation is identical with it), and where that record
 * says matter has accumulated, the three states of one grammar (lib/accretion.js): residual skin (mineral strata on the
 * deposit), rising tissue (glass bodies from the most consolidated places) and collective formation (larger, nested and
 * surface-grown bodies, bridges between neighbouring mature places, crystals at the base). Grown tile by tile the first
 * time each reaches a state; each body rises and sinks back with the live maturity at its root. Read only.
 * Review: `?at=` arrives that many seconds on in the same simulation; `?speed=` runs it faster after arrival.
 */
SPACES.ahab = {
  ...SPACES.b03final,
  key: 'ahab',
  title: 'Accreted Habitat · candidate (speculative)',
  consolidate: { hold: 1800 },
  accreted: { drift: [0.6, 0.8] },
}

/**
 * Accreted Habitat, refined candidate (docs/67-accreted-habitat-refined.md): ahab's record, field, tiles and live
 * response, with the revised grammar (sheets traced along the deposit's ridge, their height and curl from the record
 * along them, folds; later generations organised round older sheets), the mineral crust and physical glass
 * (`kit: 2`). ahab is kept unchanged for comparison.
 */
SPACES.ahab2 = {
  ...SPACES.ahab,
  key: 'ahab2',
  title: 'Accreted Habitat · refined candidate (speculative)',
  accreted: { drift: [0.6, 0.8], kit: 2, maxTop2: 2.5 },
}

/**
 * Accreted Habitat, surface to structure (docs/68-accreted-habitat-surface-structure.md): ahab's record, field, tiles and
 * live response; doc 67's ridge-traced sheets and site families; one accumulated material from the ground up (flowstone
 * crust, its strata mounded into collars, thin sheets rising from them, mineral at their base and thin glass above with
 * growth lines and a defined edge) and long low sweeps at mature sites (`kit: 3`). ahab and ahab2 kept unchanged.
 */
SPACES.ahab3 = {
  ...SPACES.ahab,
  key: 'ahab3',
  title: 'Accreted Habitat · surface to structure (speculative)',
  accreted: { drift: [0.6, 0.8], kit: 3, maxTop2: 2.5 },
}

/**
 * Accreted Habitat, ahab refined (docs/69-accreted-habitat-ahab-refined.md): doc 66's mechanism, grammar and materials,
 * refined as copies (`kit: 4`): a calmer arrangement along the deposit, softer and less plastic glass rising out of the
 * crust, a crust nearer the ground's tone with no outline. ahab, ahab2 and ahab3 kept unchanged.
 */
SPACES.ahab4 = {
  ...SPACES.ahab,
  key: 'ahab4',
  title: 'Accreted Habitat · ahab refined (speculative)',
  accreted: { drift: [0.6, 0.8], kit: 4 },
}

/**
 * Accreted Habitat, final polish (docs/70-accreted-habitat-final-polish.md): ahab4's mechanism and grammar, its copies
 * refined once more (`kit: 5`): asymmetric, tapering crests curling over at their peak and far fewer broad scoops;
 * glass in colour families of its own with a mature identity, softer highlights; a crust lower in chroma. ahab,
 * ahab2, ahab3 and ahab4 kept unchanged.
 */
SPACES.ahab5 = {
  ...SPACES.ahab4,
  key: 'ahab5',
  title: 'Accreted Habitat · final polish (speculative)',
  accreted: { drift: [0.6, 0.8], kit: 5 },
}

/**
 * Accreted Habitat, membrane-derived bodies (docs/71-accreted-habitat-membrane-bodies.md): ahab5 with its waves, scoops
 * and long sails taking the residents' own membrane surface (`buildBlooms`) as thick mineral-glass shells (`kit: 6`).
 * An experiment, first at two sites (`trial`: colony 1's formation and the rising site east of it). ahab5 kept.
 */
SPACES.ahab6 = {
  ...SPACES.ahab5,
  key: 'ahab6',
  title: 'Accreted Habitat · membrane-derived bodies (experiment)',
  accreted: { drift: [0.6, 0.8], kit: 6, trial: [[-10.4, 5.0, 4.5], [-2.3, 6.8, 2.6]] },
}

/**
 * Accreted Habitat, free membranes (docs/72-accreted-habitat-free-membranes.md): ahab6's direction continued (`kit: 7`):
 * the residents' membranes grown freely in their own proportions, scale and facing, delicate film above dense mineral
 * roots, thicker along their crests. Three arrangements, first at the two trial sites only (elsewhere ahab5):
 * `ahab7a` veils (singles and groups), `ahab7b` laminae (layers of one body), `ahab7c` a whorl round the most mature
 * place. ahab, ahab4, ahab5 and ahab6 kept.
 */
const TRIAL7 = [[-10.4, 5.0, 4.5], [-2.3, 6.8, 2.6]]
SPACES.ahab7a = { ...SPACES.ahab5, key: 'ahab7a', title: 'Accreted Habitat · free membranes: veils (experiment)', accreted: { drift: [0.6, 0.8], kit: 7, mv: 'veil', maxTopM: 2.3, trial: TRIAL7 } }
SPACES.ahab7b = { ...SPACES.ahab5, key: 'ahab7b', title: 'Accreted Habitat · free membranes: laminae (experiment)', accreted: { drift: [0.6, 0.8], kit: 7, mv: 'layer', maxTopM: 2.3, trial: TRIAL7 } }
// (ahab7d: the veils, iterated toward an accreted identity: a mineral root band of a set height, glass a few
// millimetres thick through the body, thicker crests, crests turning over, no low wide bodies, more colour.)
SPACES.ahab7d = { ...SPACES.ahab5, key: 'ahab7d', title: 'Accreted Habitat · free membranes: veils, iterated (experiment)', accreted: { drift: [0.6, 0.8], kit: 7, mv: 'veil', maxTopM: 2.3, trial: TRIAL7, mvRoot: [0.18, 0.3], mvTf: [0.004, 0.008], mvVeins: [0.008, 0.016], mvCurlMin: 0.5, mvNarrowLow: true, floor: 0.2 } }
// (ahab7e: ahab7d as a resident colony is composed: one larger membrane leading each mature place with a family at its
// foot; milky opal glass.)
SPACES.ahab7e = { ...SPACES.ahab7d, key: 'ahab7e', title: 'Accreted Habitat · free membranes: led families, opal (experiment)', accreted: { ...SPACES.ahab7d.accreted, mvFamily: true, opal: 0.6 } }
// (ahab7f: ahab7e with single crests unrounded and leaders only where most mature.)
SPACES.ahab7f = { ...SPACES.ahab7e, key: 'ahab7f', title: 'Accreted Habitat · free membranes: led families, opal, iterated (experiment)', accreted: { ...SPACES.ahab7e.accreted, mvNoRound: true, mvLeadAt: 0.85 } }
// (ahab7g: ahab7f with young bodies as low two-crested frills.)
SPACES.ahab7g = { ...SPACES.ahab7f, key: 'ahab7g', title: 'Accreted Habitat · free membranes: led families, opal, emerging frills (experiment)', accreted: { ...SPACES.ahab7f.accreted, mvRiseFrill: true } }
// (ahab7h: ahab7g with young tissue peeling from the crust and frills tapering into the ground.)
SPACES.ahab7h = { ...SPACES.ahab7g, key: 'ahab7h', title: 'Accreted Habitat · free membranes: led families, opal, peeling young tissue (experiment)', accreted: { ...SPACES.ahab7g.accreted, mvRiseFrill: 'peel', mvFrillRound: true } }
// (ahab7i: ahab7g with its frills tapering into the ground, young tissue clear with a thin root, milky only as it matures.)
SPACES.ahab7i = { ...SPACES.ahab7g, key: 'ahab7i', title: 'Accreted Habitat · free membranes: clear young tissue, opal mature (experiment)', accreted: { ...SPACES.ahab7g.accreted, mvFrillRound: true, mvRootYoung: 0.45 } }
// (ahab7j: ahab7i with clearly taller leaders over their families, one medium membrane elsewhere, a softer root.)
SPACES.ahab7j = { ...SPACES.ahab7i, key: 'ahab7j', title: 'Accreted Habitat · free membranes: led, clear to opal (experiment)', accreted: { ...SPACES.ahab7i.accreted, mvLeadH: [1.3, 2.0], mvOneMid: true, rootLook: [0.6, 0.45] } }
// (ahab7: ahab7j across the world: its membranes wherever the record grows a body, not only at the two trial sites.)
SPACES.ahab7 = { ...SPACES.ahab7j, key: 'ahab7', title: 'Accreted Habitat · free membranes (candidate)', accreted: { ...SPACES.ahab7j.accreted, trial: undefined, mvMaxW: 1.05, mvCup: [0.55, 0.9] } }
// (ahab8, docs/73: ahab7's geometry unchanged, a new glass (lib/accretedMaterialV8.js), three treatments compared:
// `look8` = [glacial depth, opal fields, nacre luster, milk].)
SPACES.ahab8a = { ...SPACES.ahab7, key: 'ahab8a', title: 'Accreted Habitat · final material: glacial (comparison)', accreted: { ...SPACES.ahab7.accreted, mat: 8, floor8: 0.11, look8: [1.0, 0.45, 0.35, 0.1] } }
SPACES.ahab8b = { ...SPACES.ahab7, key: 'ahab8b', title: 'Accreted Habitat · final material: opal (comparison)', accreted: { ...SPACES.ahab7.accreted, mat: 8, floor8: 0.11, look8: [0.6, 1.0, 0.45, 0.14] } }
SPACES.ahab8c = { ...SPACES.ahab7, key: 'ahab8c', title: 'Accreted Habitat · final material: nacre (comparison)', accreted: { ...SPACES.ahab7.accreted, mat: 8, floor8: 0.11, look8: [0.6, 0.6, 1.0, 0.12] } }
// (ahab8: the final material, docs/73: ahab7's geometry, the tuned glass with the three treatments balanced.)
SPACES.ahab8 = { ...SPACES.ahab7, key: 'ahab8', title: 'Accreted Habitat · final material (candidate)', accreted: { ...SPACES.ahab7.accreted, mat: 8, floor8: 0.14, look8: [0.8, 1.0, 0.55, 0.1] } }
// (ahab9, docs/74: ahab8 with its colour as one substance's, graded by height and drifting slowly across the island,
// instead of a family per body; everything else ahab8's.)
SPACES.ahab9 = { ...SPACES.ahab8, key: 'ahab9', title: 'Accreted Habitat · final material, colour harmony (approved)', accreted: { ...SPACES.ahab8.accreted, harmony: 1 } }
// (ahab10, docs/75: a research extension on ahab9, which stays the final version. Kit 8: ahab9's membranes, material
// and record, with a hierarchy across tiles read from the history's structure: each mature core's primaries (its
// peaks, once per `spacing` m, taller with its extent, along its axis), secondaries subordinate to them, rising
// frills only along the halos' ridges.)
// (ahab11, docs/77: C03's renewal on ahab9, an experiment; ahab9 stays the final version. From arrival on, establishment
// and seedlings in place of the birth rule (lib/lifecycle.js RENEW), with Study 32's contour weathering. The world
// before arrival, morphology, material and record are ahab9's.)
SPACES.ahab11 = { ...SPACES.ahab9, key: 'ahab11', title: 'Accreted Habitat · renewal (experiment)', renew: { weather: true } }
// (ahab12, docs/78-79: C04 on ahab11, an experiment; ahab9 stays the final version. W2: a contour's labile matter returns as
// in Study 32 (150 s), and its remnant too, at its own time constant: eight lifespans (19 200 s, about 5.3 h; a
// provisional design parameter). Weathered matter stays where it falls, inside a colony's ground or not.)
SPACES.ahab12 = { ...SPACES.ahab11, key: 'ahab12', title: 'Accreted Habitat · renewal, the remnant weathering (experiment)', renew: { ...SPACES.ahab11.renew, weather: { slow: 19200 } } }
// (docs/84-85: the approved farewell, glacial violet in the quiet motion of docs/82, for every resident that ends,
// phased by the world: its end event, its labile matter leaving, its remnant weathering.)
SPACES.ahab12.farewell = { style: 'quiet', material: 'glacial', on: true, clock: null, live: true }
SPACES.ahab10 = { ...SPACES.ahab9, key: 'ahab10', title: 'Accreted Habitat · long-term hierarchy (experiment)', accreted: { ...SPACES.ahab9.accreted, kit: 8, hier: { primaryH: [1.3, 2.25], extent: [3, 18], spacing: 3.6, perPrimary: 6, maxPrimaries: 4, grade: [0.55, 0.22], secondarySpace: 0.9, lean: 0.4 } } }
SPACES.ahab7c = { ...SPACES.ahab5, key: 'ahab7c', title: 'Accreted Habitat · free membranes: whorl (experiment)', accreted: { drift: [0.6, 0.8], kit: 7, mv: 'whorl', maxTopM: 2.3, trial: TRIAL7 } }

/**
 * C01 from the Habitat's own history (docs/57-core-woven.md §History): c01acc4's construction, its courses no longer
 * placed but read from the pre-arrival record (lib/coreHistory.js): a stream for each colony and period of its
 * films (the way they travelled, as far as they went, older periods higher), and an arch along each B03 cord between
 * colonies with a history. SPECULATIVE as a form; it moves and adds no matter.
 */
SPACES.c01hist = {
  ...SPACES.c01acc4,
  key: 'c01hist',
  title: 'C01 · Core study: woven from the pre-arrival history (speculative)',
  // (years: the record's pattern continued four times its span, a declared extrapolation: lib/coreHistory.js.)
  coreArmature: { ...SPACES.c01acc4.coreArmature, courses: undefined, volumes: undefined, regions: undefined, fromHistory: { years: 4 }, layerRate: 0.5, branchRate: 0.25 },
}

/** C01 from history, a different history: the same world with twice the span before arrival (1800 s). */
SPACES.c01hist1800 = {
  ...SPACES.c01hist,
  key: 'c01hist1800',
  title: 'C01 · Core study: woven from a longer pre-arrival history, 1800 s (speculative)',
  age: { ...(SPACES.c01hist.age ?? {}), span: 1800 },
}

/**
 * C01, grown sheets (docs/56-core-grown-sheets.md): the accreted canopy refined in the Habitat's own language
 * (lib/armatureSheets.js), SPECULATIVE; nothing in the simulation makes it or reads it. c01acc and c01arm2 are its
 * fallbacks. One element, the grown sheet (as the residents' membranes grow: from a source, old and layered there,
 * young and open at its end; veins; rolled rims; an outline broken as a flake's), at every scale. Its composition is
 * c01acc's: two long formations grow from its foundations (the south-east land, the south-west shore), rising
 * gradually and crossing at its crown; one descends to walking height (an encounter); two smaller ones are fused onto
 * them; flakes lie round its foundations; small curled flakes gather only at three junctions.
 * Sheet points: [x, height above the ground or water, z].
 */
SPACES.c01acc2 = {
  ...SPACES.b03final,
  key: 'c01acc2',
  title: 'C01 · Core study: grown sheets (archived study, 2026-11-30)',
  coreArmature: {
    kind: 'sheets',
    seed: 5,
    look: { pearl: '#DCD4FA', glow: '#CDBEFB', lavender: '#AA9CEA', lilac: '#B998EE', mist: '#97AEF0', violet: '#8470D6', warm: '#C2ADF7', sun: '#CCC3F8' },
    sheets: [
      // From the south-east land (out of its deposits), rising gradually north-west over the crown; its free end
      // opens wide over colony 4.
      { id: 'crown', rooted: true, path: [[16.0, -0.12, 9.6], [15.3, 0.45, 9.1], [14.2, 1.05, 8.3], [12.8, 1.7, 7.3], [11.2, 2.7, 6.4], [9.4, 3.6, 5.6], [7.4, 4.05, 5.0], [5.4, 3.95, 4.7], [3.4, 3.5, 4.6], [1.4, 3.05, 4.8], [-0.4, 2.75, 5.1]], w: [0.75, 0.62, 0.75, 0.95, 1.2, 1.5, 1.7, 1.8, 1.85, 1.9, 1.8], twist: [0, 3, 6, 10, 14, 10, 0, -8, -14, -18, -22], cup: [0.2, 0, -0.15, -0.25, -0.35, -0.4, -0.42, -0.4, -0.36, -0.3, -0.25], roll: [0.7, 0.75], veins: 3, ruffle: 0.22, waveLen: 2.0, folds: [[0.55, 0.85, 35, 0.45]], holes: 0.35, skin: 0.35, age: [0.95, 0.12], matter: 0.7 },
      // From the south-west shore (out of its deposits), rising north-east under the crown, on along the island's
      // north side; its free end toward the arrival.
      { id: 'north', rooted: true, path: [[1.9, -0.12, 8.5], [2.6, 0.45, 7.95], [3.5, 1.1, 7.1], [4.2, 1.8, 6.1], [5.0, 2.6, 4.9], [6.1, 2.85, 3.6], [7.8, 2.95, 2.7], [9.6, 2.9, 2.3], [11.2, 2.7, 1.9], [12.4, 2.6, 1.0], [13.1, 2.5, 0.1]], w: [0.7, 0.55, 0.68, 0.85, 1.05, 1.25, 1.4, 1.5, 1.55, 1.5, 1.4], twist: [0, 4, 10, 18, 22, 16, 6, -4, -12, -18, -22], cup: [0.2, 0, -0.15, -0.25, -0.32, -0.38, -0.4, -0.38, -0.34, -0.3, -0.25], roll: [0.7, 0.65], veins: 3, ruffle: 0.22, waveLen: 1.7, folds: [[0.6, 0.9, -30, -0.5]], holes: 0.35, skin: 0.3, age: [0.95, 0.12], matter: 0.7 },
      // Fused under the crown's south side, descending south and curling down to walking height: an encounter.
      { id: 'encounter', from: ['crown', 0.45, -0.4], path: [[9.6, 2.5, 7.2], [8.6, 2.0, 7.7], [7.6, 1.75, 8.0], [6.6, 1.8, 8.0]], w: [0.5, 0.8, 1.05, 1.2, 1.25], twist: [0, 25, 45, 60, 70], cup: [-0.25, -0.35, -0.45, -0.5, -0.5], roll: [0.85, 0.85], veins: 2, ruffle: 0.3, waveLen: 1.4, lobes: 0.36, holes: 0.25, age: [0.9, 0.2], matter: 0.8 },
      // Fused under the crown's south side, a lower layer reaching south-west.
      { id: 'south', from: ['crown', 0.62, -0.55], path: [[6.2, 3.1, 6.6], [4.8, 2.7, 7.0], [3.4, 2.55, 7.0]], w: [0.4, 0.75, 1.0, 1.05], twist: [0, -15, -25, -30], cup: [-0.3, -0.35, -0.35, -0.3], roll: [0.75, 0.7], veins: 2, ruffle: 0.25, holes: 0.3, age: [0.85, 0.15] },
      // Layered tissue: fused under the crown's open west end, a second, lower layer reaching west over colony 4.
      { id: 'layerW', from: ['crown', 0.78, 0.45], path: [[2.4, 2.75, 3.9], [1.0, 2.55, 3.6], [-0.4, 2.4, 3.6]], w: [0.4, 0.85, 1.1, 1.0], twist: [0, 12, 20, 24], cup: [-0.3, -0.36, -0.36, -0.3], roll: [0.75, 0.7], veins: 2, ruffle: 0.26, waveLen: 1.6, holes: 0.3, skin: 0.25, age: [0.85, 0.15] },
      // Layered tissue: fused under the north one's south side, a lower layer reaching south-east toward colony 7.
      { id: 'layerE', from: ['north', 0.74, 0.5], path: [[11.0, 2.65, 3.4], [12.2, 2.5, 3.6], [13.4, 2.35, 3.4]], w: [0.4, 0.8, 1.0, 0.95], twist: [0, -10, -18, -24], cup: [-0.3, -0.36, -0.36, -0.3], roll: [0.7, 0.75], veins: 2, ruffle: 0.26, waveLen: 1.5, holes: 0.3, age: [0.85, 0.15] },
      // Fused on the north one, reaching north-west over colony 5 toward the channel.
      { id: 'west', from: ['north', 0.5, -0.5], path: [[4.9, 2.75, 2.4], [3.8, 2.6, 1.3], [2.8, 2.45, 0.3]], w: [0.35, 0.65, 0.85, 0.8], twist: [0, 10, 20, 25], cup: [-0.3, -0.32, -0.32, -0.28], roll: [0.7, 0.7], veins: 2, ruffle: 0.25, holes: 0.3, age: [0.85, 0.15] },
    ],
    // A patina of laid matter on the old tissue at a few junctions, on its underside: [on sheet, u, v, size, layers].
    crusts: [['crown', 0.42, -0.15, 0.7, 2], ['crown', 0.13, 0.1, 0.6, 2], ['north', 0.48, 0.2, 0.65, 2], ['crown', 0.62, 0.3, 0.5, 1]],
    // Laminated crusts on the ground round its foundations, out of which it rises: [x, z, size, layers].
    // Buds fused onto old tissue at a few junctions, its fine detail: [on sheet, u, v, how many, size].
    buds: [['crown', 0.44, -0.2, 9, 0.6], ['north', 0.5, 0.15, 7, 0.55], ['crown', 0.2, 0.05, 5, 0.5]],
    deposits: [[16.4, 9.9, 0.7, 3], [15.5, 9.4, 0.55, 2], [16.9, 10.5, 0.5, 2], [15.0, 9.9, 0.4, 2], [1.7, 8.6, 0.6, 3], [2.5, 8.4, 0.45, 2], [1.2, 8.1, 0.4, 2]],
  },
}

/**
 * C01, spatial field (docs/53-core-field.md): the Core as a distributed field of formations, SPECULATIVE
 * (lib/armatureField.js); c01arm kept as its fallback. No centre, apex or legs: each formation is born lying in the
 * ground at a deposit, crawls, and lifts gradually into a free end; they differ in direction, height and extent,
 * overlap without joining, and their complexity is the tissue's own (eyes, a fork, folds, swellings, fine extensions).
 * Points: [x, height above the ground, z, half width, turn in degrees]; parts at s (metres along it).
 */
SPACES.c01field = {
  ...SPACES.b03final,
  key: 'c01field',
  title: 'C01 · Core study: spatial field (archived study, 2026-11-29)',
  coreArmature: {
    kind: 'field',
    seed: 5,
    formations: [
      // On the arrival's landmass: from colony 8's southern deposit along the shore, lifting over the channel toward
      // the island (it does not reach it).
      { id: 'shore', pts: [[11.9, 0.0, -2.7, 0.62, 0], [12.9, 0.0, -2.3, 0.66, 3], [13.7, 0.15, -1.6, 0.62, 8], [14.0, 0.9, -0.6, 0.56, 20], [13.7, 1.8, 0.3, 0.5, 34], [13.1, 2.3, 0.9, 0.4, 46]], folds: [[4.3, 1.0]], ext: 1 },
      // The island's north-east shore: crawling west along it, an eye in the ground, then lifting north-west over the
      // channel toward the arrival.
      { id: 'north', pts: [[13.2, 0.0, 2.7, 0.72, 0], [11.6, 0.0, 2.0, 0.8, -5], [10.0, 0.0, 1.75, 0.74, 0], [8.9, 0.3, 1.4, 0.68, 10], [8.2, 1.4, 0.3, 0.62, 25], [7.7, 2.6, -0.8, 0.56, 40], [7.4, 3.3, -1.8, 0.48, 55], [7.3, 3.5, -2.8, 0.34, 65]], splits: [[1.0, 3.2, 0.3, 0.14], [5.6, 8.4, 0.42, 0.5]], folds: [[7.4, 1.1]], ext: 2 },
      // The longest: from colony 4's southern deposit along the island's south, lying for metres, then rising slowly
      // east over colony 7 toward the island's east tip.
      { id: 'south', pts: [[1.0, 0.0, 7.9, 0.82, 0], [2.4, 0.0, 8.3, 0.9, 4], [4.0, 0.05, 8.5, 0.86, 8], [5.6, 0.55, 8.2, 0.78, 16], [7.3, 1.5, 7.9, 0.72, 26], [9.2, 2.6, 7.5, 0.66, 38], [11.2, 3.4, 7.0, 0.6, 50], [13.0, 3.85, 6.4, 0.52, 60], [14.4, 3.9, 5.7, 0.38, 68]], splits: [[5.8, 8.4, 0.4, 0.34], [10.2, 13.2, 0.5, 0.55]], folds: [[11.0, 1.3]], swells: [[1.6, 1.4, 1.0], [9.0, 1.2, 0.7]], ext: 2 },
      // From colony 4's western deposit, crawling north-east along its north, lifting between colonies 4 and 5 over the
      // 4–5 cord, forking.
      { id: 'west', pts: [[-2.0, 0.0, 3.6, 0.68, 0], [-1.0, 0.0, 2.6, 0.72, 0], [0.4, 0.05, 2.0, 0.66, 6], [1.7, 0.8, 2.1, 0.6, 18], [2.3, 2.0, 3.4, 0.56, 30], [3.0, 2.9, 4.5, 0.5, 42], [3.8, 3.3, 5.4, 0.42, 52]], fork: [6.6, 0.7, 0.7], swells: [[1.2, 1.2, 0.9]] },
      // From between colonies 5 and 7: lying west along the island's south, rising gradually and curling north between
      // colonies 4 and 5, beside the west one's fork (overlapping it in depth, not touching it).
      { id: 'middle', pts: [[9.6, 0.0, 7.0, 0.58, 0], [8.5, 0.0, 6.55, 0.6, 4], [7.4, 0.15, 6.35, 0.62, 10], [6.3, 0.6, 6.45, 0.58, 20], [5.3, 1.3, 6.35, 0.54, 32], [4.75, 2.0, 5.95, 0.5, 44], [4.85, 2.6, 5.2, 0.44, 54], [5.1, 3.0, 4.4, 0.36, 62], [5.5, 3.1, 3.7, 0.22, 66]], splits: [[3.0, 5.4, 0.34, 0.32]], folds: [[6.6, 0.9]], swells: [[1.0, 1.0, 0.8]], ext: 1 },
      // Low, from the deposit at the island's east tip, a short lift under the south one.
      { id: 'east', pts: [[15.3, 0.0, 8.3, 0.62, 0], [14.4, 0.0, 7.7, 0.66, 0], [13.6, 0.35, 7.0, 0.58, 12], [13.0, 1.1, 6.4, 0.5, 26], [12.7, 1.7, 5.9, 0.34, 40]], swells: [[0.6, 0.9, 0.9]], ext: 1 },
    ],
    regions: [
      { name: 'west', colonies: [1, 2, 3], toward: [-3.5, 5.0] },
      { name: 'northwest', colonies: [12, 9], toward: [-1.0, 1.5] },
      { name: 'southeast', colonies: [10, 11], toward: [13.0, 9.5] },
      { name: 'northeast', colonies: [0, 6], toward: [14.0, -2.0], avoid: [9.3, -7.4, 5.0] },
    ],
  },
}

/** A space with a look applied (or as it is). */
export function withLook(space, look) {
  if (!look) return space
  return {
    ...space,
    scatter: { ...space.scatter, bloomOpenness: look.openness ?? space.scatter.bloomOpenness },
    ground: { ...space.ground, ...look.ground },
    render: { ...space.render, ...look.render },
    air: { ...space.air, ...look.air },
    look,
  }
}
