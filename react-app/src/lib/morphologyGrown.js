import * as THREE from 'three'
import { mulberry32 } from './noise'
import { GROUND } from './morphology'
import { GENOMES as AIRY, growMorphologyAiry } from './morphologyAiry'
import { tube } from './morphologyExpressive'
import { FormWriter } from './traceForms'
import { createSheet, pin, refineSheet, sheetNormals, smoothSheet, solveSheet } from './sheetSolver'

/**
 * Study 28K (docs/28k-grown-membrane.md): 02 rebuilt as a grown membrane, two directions side by side, both by
 * the growth grammar the Habitat's membranes, 01 and 04 already share:
 *
 *   - a source: it grows from a line in the ground (its tissue), running along the ground before it rises, as
 *     the Habitat's frills do
 *   - a direction: it grows on along the current, so the further along it, the younger
 *   - an age gradient: old tissue dense, layered (a second skin) and anchored; young tissue thin, wide, open
 *   - folds from growth: where tissue grows more than its neighbours it buckles, at the large scale only
 *   - structure in the tissue: lines that grow less (veins) carry it
 *
 *   B, growth alone. One sheet whose regions grow at different rates: its veins slowly, the tissue between
 *     them faster (it bows into long channels between them), one side faster than the other (its course turns
 *     over), its young end widest (it opens out), and two growth centres (lobes swell out of the body, of it).
 *     Held only at its source; it stands as its tissue holds it.
 *   D, growth with tension and support. The same sheet, its veins tendons that barely grow (taut, drawn as
 *     ribs); it is held up at a few points by stalks rising from the ground; its young tissue is lifted by the
 *     current, the tissue between its tendons swells (pressure), and between its supports it hangs (weight).
 *
 * Both are grown by position-based dynamics (sheetSolver: growth as rest lengths lengthening), at a coarse
 * grid so only the large folds can form, then smoothed and refined. 28E's 02 is grown beside them for
 * comparison. Seeded throughout.
 */

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const deg = (v) => (v * Math.PI) / 180
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const norm = (a) => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))
const UP = [0, 1, 0]

/* --- genomes ----------------------------------------------------------------- */

// Its plan, shared by B and D: where it grows from, along what, how far, how wide, how high.
const PLAN = {
  // Along its course (m), the width of its source on the ground, and of its young end.
  length: [7.5, 8.5],
  source: [0.9, 1.2],
  width: [2.6, 3.2],
  // The height its body rises to, after running along the ground this share of its length.
  rise: [1.6, 1.9],
  peel: 0.08,
  // How far its course turns (degrees), and how far its section banks into the turn.
  turn: [35, 60],
  bank: [12, 24],
  // Its section's sides hanging below its middle (a share of its half width).
  droop: [0.18, 0.3],
  // Veins: where across it (−1 .. 1) its structural lines run, from its source.
  veins: [-0.6, 0, 0.6],
  // The grid it grows on (coarse: only the large folds can form, about a metre and more), and how finely it is
  // drawn.
  grid: [30, 11],
  refine: 4,
}

// 28E's 02, at about B's and D's length, for comparison.
const silk = AIRY.find((g) => g.key === 'open')

export const GENOMES = [
  { ...silk, number: '02 · 28E', title: 'Unfurled / Open (28E)', silk: { ...silk.silk, length: [8.5, 9.5] }, board: [-11, 0], row: -11, frame: 1.5, refFrame: 1.5 },
  {
    key: 'grownB',
    number: '02 · B',
    title: 'Grown sheet',
    note: 'One sheet grown at different rates: veins slow, the tissue between them faster, one side faster, its young end widest',
    construction: 'differential growth',
    plan: PLAN,
    growth: {
      // How much more the tissue between veins grows along its course than the veins (at its young end).
      along: [0.34, 0.42],
      // How much more one side grows than the other (its course turns over).
      asym: [0.16, 0.24],
      // How much wider its young end grows (more toward its edges).
      across: [0.55, 0.7],
      // Growth centres: how many, how much more they grow, and their reach (along, across).
      lobes: [2, 3],
      lobe: [0.34, 0.44],
      lobeSize: [0.15, 0.38],
      // Its plan's own section: hanging further at its sides, banked further into its turn, rising higher.
      section: { droop: [0.3, 0.42], bank: [28, 42], rise: [1.9, 2.3] },
      // Stiffness: the veins' bending, and the rest's.
      veinBend: 1,
      bend: 0.8,
      // A little weight.
      gravity: 0.0001,
    },
    tint: '#CFD3F6',
    board: [0, 0],
    row: 0,
    frame: 1.5,
    refFrame: 1.5,
  },
  {
    key: 'grownD',
    number: '02 · D',
    title: 'Grown, tensioned, held',
    note: 'The same sheet: its veins taut tendons; rooted where it touches down, lifted by the current between, swelling between its tendons',
    construction: 'differential growth, tension and support',
    plan: PLAN,
    growth: {
      along: [0.36, 0.44],
      asym: [0.1, 0.15],
      across: [0.85, 1.0],
      lobes: [0, 0],
      lobe: [0, 0],
      lobeSize: [0.1, 0.3],
      // The tendons grow, but much less than the tissue between them: taut, and with room to arch.
      tendon: 0.45,
      veinBend: 1,
      bend: 0.5,
      // Weight, the current's lift on young tissue (more than its weight: it rises), and the swelling between its
      // tendons.
      gravity: 0.0006,
      lift: [1.15, 2.2],
      pressure: 0.0022,
      // Nodes: where along it (share of its length) its middle tendon touches down and roots, as a runner does;
      // its young end lands there too. Its outer tendons are free: its sides hang and curl.
      nodes: [[0.42, 0.5]],
      // Its plan's own course: turning further.
      course: { turn: [60, 95], rise: [0.5, 0.6], width: [3.6, 4.4], droop: [0.38, 0.5] },
      // A secondary layer grown from its outer tendon (where along it, share of its length), as far out (m), curling
      // under the primary.
      second: { from: [0.22, 0.32], to: [0.72, 0.84], reach: [1.4, 1.9], curl: [140, 190] },
    },
    tint: '#CFD3F6',
    board: [11, 0],
    row: 11,
    frame: 1.5,
    refFrame: 1.5,
  },
  {
    key: 'grownE',
    number: '02 · E',
    title: 'Convolute',
    note: 'Its oldest tissue rolled into a body that holds itself up, unrolling as it grows along the current into a broad blade, its lip hooked',
    construction: 'convolute growth',
    convolute: {
      // Its course (m): how long, how high it rises, how low its young end comes, how far it turns (degrees).
      length: [7.6, 8.8],
      height: [1.6, 1.9],
      end: [0.7, 1.0],
      turn: [50, 85],
      // Its section's width (m) where it is oldest and at its broadest, and how many turns it is rolled there.
      width: [[2.2, 2.6], [3.0, 3.5]],
      turns: [[1.7, 2.1], [0.55, 0.7]],
      // How its curl falls off outward across its section (a share of its width: smaller, rolled tighter inside).
      fall: [0.36, 0.44],
      // Its section turning about its course as it grows (degrees over its length): the blade wraps it.
      twist: [70, 130],
      // The hook of its young lip (radians over its last half metre).
      hook: [0.9, 1.4],
      // Flutes along it (across its section, how many; how deep, m) and its growth bands.
      flutes: [5, 7],
      flute: [0.025, 0.04],
      bands: [4, 6],
      // A younger shoot from the same foot: how large (a share of the first), how far it has unrolled (0 still
      // rolled as the first's foot, 1 as open as the first's end), and how far it turns away (degrees).
      shoot: { scale: [0.5, 0.62], unroll: [0.35, 0.5], away: [45, 75] },
    },
    tint: '#CFD3F6',
    board: [22, 0],
    row: 22,
    frame: 1.5,
    refFrame: 1.5,
  },
]
// (F: E's body, seed for seed, its tissue two-skinned and swollen where its matter flows: below.)
GENOMES.push({
  ...GENOMES[GENOMES.length - 1],
  key: 'grownF',
  number: '02 · F',
  title: 'Convolute, swollen',
  note: 'E’s body, its tissue two skins that part where matter flows through it: swollen channels and cushions, stretched thin between, single at its edges',
  construction: 'convolute growth, differential inflation',
  // Its swelling pushes the turns of its roll apart: rolled less tightly where it is oldest, a little wider (the
  // same draws as E's, so the same course, turn and twist).
  convolute: {
    ...GENOMES[GENOMES.length - 1].convolute,
    width: [[2.6, 3.0], [3.2, 3.7]],
    turns: [[1.2, 1.5], [0.5, 0.65]],
  },
  inflate: {
    // How thick its swelling may grow (m), and its shoot's share of that.
    thick: [0.55, 0.7],
    shoot: 0.65,
    // Channels of flow through it: how many, how wide (a share of its width), how far they wander.
    channels: [3, 4],
    width: [0.12, 0.2],
    wander: [0.06, 0.12],
    // Cushions where its matter pools: where it begins to unroll, and along its roll's outer turn.
    cushions: [1, 2],
    // Between them, how much it keeps (a share of the most), and how far in from its edges it stays single (m).
    floor: 0.1,
    edge: 0.35,
    // How much more its lee side swells than its windward (pressed by the current).
    lee: 0.3,
  },
  board: [33, 0],
  row: 33,
})
// (G: a sleeve of membrane filled by the current: its volume the air it holds, not its tissue's thickness.)
GENOMES.push({
  key: 'grownG',
  number: '02 · G',
  title: 'Sleeve',
  note: 'One thin membrane grown from a foot along the current as a sleeve, filled by it: two lobes swelling different ways between twisting seams, opened through where stretched thinnest, its tail drawn out to a point',
  construction: 'an inflated sleeve: lobes between seams',
  sleeve: {
    // Along its course (m); how far its course turns (degrees); its course's rise and fall (m); its tail's lift.
    length: [8.4, 9.6],
    turn: [40, 70],
    wave: [0.5, 0.8],
    tailLift: [0.6, 0.9],
    // Its fullest half width (m: its seams' distance from its middle), where along it its waist is and how much
    // it draws in there.
    full: [1.55, 1.85],
    waist: [0.48, 0.6],
    pinch: [0.3, 0.42],
    // Its two seams: how unevenly spaced round it (a lens in section, drawn to a point at each), how far they
    // twist along it (degrees), how far they draw out and in (a share of its half width), as wings' corners are pulled.
    spacing: 0.12,
    twist: [200, 300],
    pull: [0.18, 0.3],
    // How far each lobe swells between its seams (a share of a half circle), how unevenly along it: nearly flat
    // in places (stretched), full in others (filled).
    bulge: [0.5, 0.68],
    swell: 0.55,
    // How high its lowest point rides along its middle (m).
    clear: [0.45, 0.75],
    // Openings through it: how many, how long (a share of its length), how wide (a share across each lobe).
    openings: [1, 2],
    opening: [[0.17, 0.25], [0.42, 0.58]],
  },
  tint: '#D2D4F7',
  board: [44, 0],
  row: 44,
  frame: 1.5,
  refFrame: 1.5,
})
// (G2 and G3: G developed, its surplus tissue layered. G itself is two nested, cupped sheets; these make them one tissue.)
GENOMES.push({
  key: 'grownG2',
  number: '02 · G2',
  title: 'Plies',
  note: 'G as one laminate: where matter gathers its plies part, holding a filled body between them; a margin outgrows it and wraps on round; a smaller ply parts outside and is released downstream as a trailing layer',
  construction: 'G developed: plies parting',
  plies: {
    // (G's course and twist; its proportions as G's sheets have them, which span only part of G's seams.)
    length: [8.4, 9.6],
    turn: [40, 70],
    wave: [0.5, 0.8],
    tailLift: [0.6, 0.9],
    clear: [0.45, 0.75],
    full: [1.1, 1.3],
    waist: [0.48, 0.6],
    pinch: [0.16, 0.26],
    spacing: 0.12,
    twist: [200, 300],
    pull: [0.18, 0.3],
    // Its foot and tail, a share of its fullest: it rises from a line in the ground, and ends in a broad, flattened blade.
    foot: 0.55,
    tail: 0.5,
    // Folds along it where its tissue is slack: how many, how deep (m).
    folds: [5, 8],
    fold: [0.05, 0.085],
    // Its cup: how far it bows (a share of a half circle), how unevenly along it.
    cup: [0.5, 0.68],
    swell: 0.3,
    // Its main body: how far its plies part (a share of its half width), and where across it they stay joined.
    chamber: [0.34, 0.46],
    joined: [[0.06, 0.24], [0.76, 0.96]],
    // A margin outgrowing it (a share of its width beyond the margin), the other a little.
    wing: [0.5, 0.8],
    // Smaller plies parting outside: how many; how far they part and how wide (shares), how far released.
    secondary: [1, 2],
    second: { part: [0.22, 0.32], width: [0.22, 0.32], release: [0.08, 0.14] },
  },
  tint: '#D2D4F7',
  board: [55, 0],
  row: 55,
  frame: 1.5,
  refFrame: 1.5,
})
GENOMES.push({
  key: 'grownG3',
  number: '02 · G3',
  title: 'Wrapped',
  note: 'G as one sheet wound loosely round the space it holds: open as a sail at its foot and tail, wrapped more than once along its middle, its edges wandering, its body swelling different ways',
  construction: 'G developed: one sheet wrapping',
  wrap: {
    // (G's course and twist; its proportions as G's sheets have them, which span only part of G's seams.)
    length: [8.4, 9.6],
    turn: [40, 70],
    wave: [0.5, 0.8],
    tailLift: [0.6, 0.9],
    clear: [0.45, 0.75],
    full: [1.25, 1.45],
    waist: [0.48, 0.6],
    pinch: [0.16, 0.26],
    spacing: 0.12,
    twist: [200, 300],
    pull: [0.18, 0.3],
    // Its foot and tail, a share of its fullest: it rises from a line in the ground, and ends in a broad, flattened blade.
    foot: 0.55,
    tail: 0.5,
    // Folds along it where its tissue is slack: how many, how deep (m).
    folds: [5, 8],
    fold: [0.05, 0.085],
    // Its section: how flat (its minor axis a share of its major) where it is open and where it is full.
    flat: [0.16, 0.24],
    round: [0.44, 0.56],
    // How it swells different ways round its section: how many, how much (a share of its radius).
    lobes: [2, 3],
    lobe: [0.08, 0.16],
    // How far it wraps round (turns) where open and where full, and how far inside each turn lies (a share).
    open: [0.45, 0.6],
    turns: [0.95, 1.25],
    drop: [0.36, 0.46],
    // Its outer edge lifting away from the turn beneath it, as a lip (a share of its radius).
    flare: [0.12, 0.2],
  },
  tint: '#D2D4F7',
  board: [66, 0],
  row: 66,
  frame: 1.5,
  refFrame: 1.5,
})
// (G4: G2 refined toward enclosed space: the same plies, their growth following where matter gathers.)
GENOMES.push({
  key: 'grownG4',
  number: '02 · G4',
  title: 'Plies, enclosing',
  note: 'G2 refined: where matter gathers its cup deepens, its inner ply a wall within it, and a margin grows on over the cup’s open side, widening as it goes, so the space between is held; where little comes, drawn taut and narrow',
  construction: 'G2 refined: growth enclosing space',
  enclose: {
    // (G's course and twist.)
    length: [8.4, 9.6],
    turn: [40, 70],
    wave: [0.5, 0.8],
    tailLift: [0.6, 0.9],
    clear: [0.4, 0.65],
    full: [1.05, 1.2],
    spacing: 0.12,
    twist: [200, 300],
    pull: [0.14, 0.24],
    foot: 0.55,
    tail: 0.5,
    folds: [5, 8],
    fold: [0.05, 0.085],
    // Where matter gathers along it: a main gathering (where, how long), a lesser one downstream (where, how
    // long, how much); little elsewhere.
    gather: { main: [0.3, 0.42], mainW: [0.13, 0.17], second: [0.64, 0.74], secondW: [0.07, 0.1], secondAmt: [0.5, 0.7], floor: 0.06 },
    // How much wider it grows where matter gathers (a share of its half width).
    widen: [0.25, 0.35],
    // Its back ply's length across, against its margins' span: where little matter comes (drawn taut), and
    // where most gathers (a deep cup, short of a half circle).
    tension: 1.03,
    growth: [1.38, 1.52],
    // Its cup swelling more to one side (a share of its half width).
    lopsided: [0.2, 0.32],
    // Its inner ply: how far it parts into the cup (a share of its half width), where it stays joined.
    chamber: [0.45, 0.6],
    joined: [[0.14, 0.26], [0.62, 0.82]],
    // One margin growing on over the cup's open side where most matter gathers (its main gathering): how far
    // round past the margin (degrees), and how much wider it opens as it goes (a share of its half width, over
    // a half turn).
    wing: [80, 120],
    flare: [0.6, 0.9],
  },
  tint: '#D2D4F7',
  board: [77, 0],
  row: 77,
  frame: 1.5,
  refFrame: 1.5,
})
// (G5: G4's final refinement, its rules unchanged: fuller where matter gathers, denser where it carries, finer where taut.)
GENOMES.push({
  key: 'grownG5',
  number: '02 · G5',
  title: 'Plies, enclosing (final)',
  note: 'G4 refined: its hollows fuller and more surely grown on every seed; its plies peeling from one another gradually, denser where they join and where it is drawn taut, thinner at its free edges; fine flutes where it is drawn between filled and taut',
  construction: 'G4 refined: fuller, denser where it carries, finer where taut',
  enclose: {
    // (G's course and twist.)
    length: [8.4, 9.6],
    turn: [40, 70],
    wave: [0.5, 0.8],
    tailLift: [0.6, 0.9],
    clear: [0.4, 0.65],
    full: [1.05, 1.2],
    spacing: 0.12,
    twist: [200, 300],
    pull: [0.14, 0.24],
    foot: 0.55,
    tail: 0.5,
    folds: [5, 8],
    fold: [0.05, 0.085],
    // Where matter gathers along it: a main gathering (where, how long), a lesser one downstream (where, how
    // long, how much); little elsewhere.
    gather: { main: [0.3, 0.42], mainW: [0.13, 0.17], second: [0.64, 0.74], secondW: [0.07, 0.1], secondAmt: [0.5, 0.7], floor: 0.06 },
    // How much wider it grows where matter gathers (a share of its half width).
    widen: [0.3, 0.38],
    // Its back ply's length across, against its margins' span: where little matter comes (drawn taut), and
    // where most gathers (a deep cup, short of a half circle).
    tension: 1.03,
    growth: [1.38, 1.52],
    // Its cup swelling more to one side (a share of its half width).
    lopsided: [0.3, 0.42],
    // Its inner ply: how far it parts into the cup (a share of its half width), where it stays joined.
    chamber: [0.55, 0.68],
    joined: [[0.14, 0.26], [0.62, 0.82]],
    // One margin growing on over the cup's open side where most matter gathers (its main gathering): how far
    // round past the margin (degrees), and how much wider it opens as it goes (a share of its half width, over
    // a half turn).
    wing: [100, 125],
    flare: [0.7, 0.9],
    // Its inner ply peeling from its back ply gradually, so they run close along their joins (a double band).
    peel: 1.6,
    // Fine flutes where it is drawn between filled and taut: how many, how deep (m), how broad (against its folds').
    fine: { folds: [7, 10], fold: [0.018, 0.03], widen: 0.75 },
    // Its film's density (alpha): more where its plies join and where it is drawn taut; less at its free edges
    // and across its arching margin; how broad a join's band is (a share across).
    density: { join: 0.08, tension: 0.05, edge: 0.05, wing: 0.03, band: 0.05 },
    // (Columns enough across its back ply to draw its fine flutes.)
    columns: 300,
  },
  tint: '#D2D4F7',
  board: [88, 0],
  row: 88,
  frame: 1.5,
  refFrame: 1.5,
})

export const GRAMMAR = [
  { label: 'Construction', value: (g) => g.construction ?? 'flung silk, forking' },
  { label: 'Grows from', value: (g) => (g.plan ? 'a source line in the ground, along the current' : 'one root point') },
  { label: 'Structure', value: (g) => (g.key === 'grownD' ? 'tendons, nodes, lift, pressure' : g.key === 'grownB' ? 'veins in its tissue' : g.key === 'grownE' ? 'its own rolled tissue; flutes' : g.key === 'grownF' ? 'rolled tissue, swollen where matter flows' : g.key === 'grownG' ? 'seams; the air it holds' : g.key === 'grownG2' ? 'plies parting; a margin wrapping; folds where slack' : g.key === 'grownG3' ? 'one sheet wound round what it holds; folds where slack' : g.key === 'grownG4' ? 'plies; a cup and a margin arching over it where matter gathers, taut between' : g.key === 'grownG5' ? 'G4’s, peeling gradually; denser where it carries; fine flutes where taut' : '—') },
]

/* --- the grown sheet ----------------------------------------------------------------- */

/**
 * Its plan as a grid (nu × nv): a centre line from its source on the ground, along the ground for a little,
 * then rising and turning; a section widening from the source to its young end, its sides hanging a little
 * and banked into the turn. Returns the starting positions and, per particle, its age (u) and place across (v).
 */
function plan(P, random, pick) {
  const [nu, nv] = P.grid
  const L = pick(P.length)
  const W0 = pick(P.source)
  const W1 = pick(P.width)
  const H = pick(P.rise)
  const turn = deg(pick(P.turn)) * (random() < 0.5 ? -1 : 1)
  const bank = deg(pick(P.bank)) * Math.sign(turn)
  const droop = pick(P.droop)
  // The centre line: heading turning as it goes; height rising after the peel, easing toward its end.
  const C = []
  const T = []
  let c = [0, 0.03, 0]
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    const h = turn * smoothstep(0.05, 1, u)
    if (i) c = add(c, [Math.cos(h) * (L / (nu - 1)), 0, Math.sin(h) * (L / (nu - 1))])
    const y = 0.03 + H * smoothstep(P.peel, 0.4, u) * (1 - 0.12 * smoothstep(0.7, 1, u))
    C.push([c[0], y, c[2]])
    T.push([Math.cos(h), 0, Math.sin(h)])
  }
  const at = (i, j) => {
    const u = i / (nu - 1)
    const v = (j / (nv - 1)) * 2 - 1
    const w = lerp(W0, W1, smoothstep(0, 0.65, u)) / 2
    const side = [-T[i][2], 0, T[i][0]]
    const b = bank * smoothstep(0.15, 0.7, u)
    const lifted = smoothstep(P.peel * 0.5, P.peel * 2.5, u)
    // Across: banked into the turn, its sides hanging below its middle once it has risen.
    const across = add(scale(side, v * w * Math.cos(b)), scale(UP, v * w * Math.sin(b) - droop * w * v * v * lifted))
    const p = add(C[i], across)
    return [p[0], Math.max(0.03, p[1]), p[2]]
  }
  return { nu, nv, L, W0, W1, H, at, C, turn }
}

/** Grow B or D: plan, grow (and hold, for D), settle, refine. */
function grownSheet(genome, random, pick) {
  const P = genome.plan
  const G = genome.growth
  const D = genome.key === 'grownD'
  // (D starts low, its course along the ground: what lifts it is the current, between its nodes.)
  const pl = plan({ ...P, ...(G.section ?? {}), ...(G.course ?? {}) }, random, pick)
  const { nu, nv } = pl
  const sheet = createSheet(nu, nv, pl.at)
  // The source holds: its first two rows in the ground.
  for (let i = 0; i < 2; i++) for (let j = 0; j < nv; j++) pin(sheet, j * nu + i, pl.at(i, j))

  const veinRows = P.veins.map((v) => Math.round(((v + 1) / 2) * (nv - 1)))
  const veinOf = (j) => veinRows.reduce((m, r) => Math.max(m, Math.exp(-(((j - r) / 1.1) ** 2))), 0)
  const onVein = (j) => veinRows.includes(j)
  const along = pick(G.along)
  const asym = pick(G.asym) * (random() < 0.5 ? -1 : 1) * Math.sign(pl.turn || 1)
  const acrossG = pick(G.across)
  const lobes = Array.from({ length: Math.round(pick(G.lobes)) }, (_, k) => ({
    u: lerp(0.38, 0.8, (k + random()) / Math.max(1, Math.round(pick(G.lobes)))),
    v: (random() < 0.5 ? -1 : 1) * lerp(0.25, 0.55, random()),
    a: pick(G.lobe),
    su: G.lobeSize[0],
    sv: G.lobeSize[1],
  }))
  const growth = (i, j, t) => {
    const u = i / (nu - 1)
    const v = (j / (nv - 1)) * 2 - 1
    const young = smoothstep(0.1, 0.9, u)
    const vw = veinOf(j)
    let lobe = 0
    for (const L of lobes) lobe += L.a * Math.exp(-(((u - L.u) / L.su) ** 2) - ((v - L.v) / L.sv) ** 2)
    const tendon = D ? G.tendon : along * 0.15
    const gu = 1 + t * young * (lerp(along, tendon, vw) + asym * v) + t * lobe
    const gv = 1 + t * young * acrossG * (0.4 + 0.6 * v * v) * (1 - 0.6 * vw) + t * lobe
    return [gu, gv]
  }
  // The veins stiffer: their own length (D: taut) and their bending.
  const stiffOf = (p, q, kind) => {
    const jp = Math.floor(p / nu)
    const jq = Math.floor(q / nu)
    if (jp === jq && onVein(jp) && (kind === 0 || kind === 3)) return kind === 3 ? G.veinBend : 1
    return kind >= 3 ? G.bend : undefined
  }
  const N = nu * nv
  let lift = null
  let pressure = null
  if (D) {
    // Rooted where it touches down (its tendons' points there held in the ground), and where its young end lands.
    const holds = []
    for (const nd of G.nodes) holds.push({ i: Math.round(pick(nd) * (nu - 1)), j: veinRows[1] })
    holds.push({ i: nu - 1, j: veinRows[1] })
    for (const hd of holds) {
      const p0 = pl.at(hd.i, hd.j)
      hd.at = [p0[0], GROUND(p0[0], p0[2]) + 0.04, p0[2]]
      pin(sheet, hd.j * nu + hd.i, hd.at)
    }
    sheet.holds = holds
    // Lift where it is young and between its tendons; swelling there too, outward (up) from its body.
    lift = new Float32Array(N)
    pressure = new Float32Array(N)
    const n0 = sheetNormals(sheet.x, sheet.tri)
    const mid0 = Math.floor(nv / 2) * nu + Math.floor(nu / 2)
    const sign = n0[mid0 * 3 + 1] >= 0 ? 1 : -1
    for (let n = 0; n < N; n++) {
      const u = (n % nu) / (nu - 1)
      const j = Math.floor(n / nu)
      const young = smoothstep(0.15, 0.85, u)
      const free = 1 - veinOf(j)
      // (Most on its middle: its sides are lifted less, and hang.)
      const v = (j / (nv - 1)) * 2 - 1
      lift[n] = G.gravity * lerp(G.lift[0], G.lift[1], young) * (1 - 0.6 * v * v)
      pressure[n] = sign * G.pressure * young * free
    }
  }
  solveSheet(sheet, {
    steps: 320,
    iterations: 6,
    gravity: G.gravity,
    damping: 0.9,
    stretch: 1,
    bend: G.bend,
    growth,
    growEvery: 8,
    ground: GROUND,
    friction: 0.9,
    thickness: 0.07,
    selfEvery: 2,
    stiffOf,
    lift,
    pressure,
  })
  smoothSheet(sheet, { passes: 3, ground: GROUND })
  const fine = refineSheet(sheet, P.refine)
  fine.holds = sheet.holds ?? null
  const second = G.second ? secondLayer(sheet, veinRows, pl, G, random, pick) : null
  return { coarse: sheet, fine, pl, veinRows, nu, nv, second }
}

/**
 * D's secondary layer: a smaller, younger sheet grown from the primary's outer tendon (its source the tendon
 * itself, so the two are one tissue along it), out from the primary's side, down, and curling back under it:
 * a second layer, and the volume between the two. Grown by the same rules: its margin grows more than its base,
 * so it opens into a few broad lobes; held only along its source; a little weight.
 */
function secondLayer(primary, veinRows, pl, G, random, pick) {
  const { nu, x } = primary
  const S = G.second
  // The outer side: the tendon on the outside of the primary's turn.
  const j = pl.turn > 0 ? veinRows[0] : veinRows[2]
  const jIn = veinRows[1]
  const i0 = Math.round(pick(S.from) * (nu - 1))
  const i1 = Math.round(pick(S.to) * (nu - 1))
  const reach = pick(S.reach)
  const curl = deg(pick(S.curl))
  const P = (i, jj) => [x[(jj * nu + i) * 3], x[(jj * nu + i) * 3 + 1], x[(jj * nu + i) * 3 + 2]]
  const n2u = i1 - i0 + 1
  const n2v = 7
  // Each column: out from the tendon, away from the primary's middle, turning down and back under it.
  const at = (i, jj) => {
    const base = P(i0 + i, j)
    const out = norm(sub(base, P(i0 + i, jIn)))
    const s = jj / (n2v - 1)
    const a = curl * s
    const r = reach / curl
    // A circle's arc in the plane of `out` and down: out, then down, then back in.
    const along = add(scale(out, r * Math.sin(a)), scale(UP, -r * (1 - Math.cos(a))))
    const p = add(base, along)
    return [p[0], Math.max(0.05, p[1]), p[2]]
  }
  const sheet = createSheet(n2u, n2v, at)
  for (let i = 0; i < n2u; i++) pin(sheet, i, at(i, 0))
  const growth = (i, jj, t) => {
    const s = jj / (n2v - 1)
    const mid = 1 - Math.abs((i / (n2u - 1)) * 2 - 1)
    return [1 + t * 0.55 * s * (0.6 + 0.4 * mid), 1 + t * 0.25 * s]
  }
  solveSheet(sheet, { steps: 200, iterations: 6, gravity: 0.0003, damping: 0.9, bend: 0.6, growth, growEvery: 8, ground: GROUND, friction: 0.9, thickness: 0.07, selfEvery: 2 })
  smoothSheet(sheet, { passes: 2, ground: GROUND })
  return refineSheet(sheet, 4)
}

/**
 * The grown sheet as the Habitat's film: dense and anchored where it is old, thin and open where it is
 * young; its free edges (sides and tip) lit thin; its veins a little denser (B); each column grows from its
 * source outward on the growth clock (aAnchor, aBirth), so it unfurls along its course as a frill does up its.
 * And (`skin`) the second skin of its old part: the tissue doubled where it is oldest, fading out along it.
 */
function grownFilm(sheet, veinRows, coarseNv, origin, { veins = true, skin = false, layer = false, bands = null, alphaScale = null } = {}) {
  const { nu, nv, x, tri } = sheet
  const N = nu * nv
  const normal = sheetNormals(x, tri)
  const factor = layer ? 4 : (nv - 1) / (coarseNv - 1)
  const veinOf = (j) => veinRows.reduce((m, r) => Math.max(m, Math.exp(-(((j / factor - r) / 0.9) ** 2))), 0)
  const keep = []
  const positions = []
  const normals = []
  const uv = []
  const anchor = []
  const birth = []
  const look = []
  const edge = []
  const sway = []
  const idx = new Int32Array(N).fill(-1)
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const n = j * nu + i
      const u = i / (nu - 1)
      if (skin && u > 0.32) continue
      const nn = [normal[n * 3], normal[n * 3 + 1], normal[n * 3 + 2]]
      // (The second skin lies just inside the first, closest where it is oldest.)
      const off = skin ? -0.05 * (1 - u / 0.32) - 0.012 : 0
      const p = [x[n * 3] + nn[0] * off + origin[0], x[n * 3 + 1] + nn[1] * off, x[n * 3 + 2] + nn[2] * off + origin[2]]
      idx[n] = keep.length
      keep.push(n)
      positions.push(...p)
      normals.push(...nn)
      uv.push(u * 8, (j / (nv - 1)) * 3)
      // (A secondary layer grows out from its own source, the primary's tendon, after the primary.)
      const src = layer ? i : j * nu
      anchor.push(x[src * 3] + origin[0], x[src * 3 + 1], x[src * 3 + 2] + origin[2])
      // Its course grows out from the source: each part after the one behind it.
      birth.push(layer ? 0.5 + 0.3 * (j / (nv - 1)) : 0.04 + 0.62 * u, 0.3)
      const vw = veins ? veinOf(j) : 0
      const old = 1 - smoothstep(0, 0.7, u)
      // (A secondary layer is young throughout: its age across its own grid runs from its source, j.)
      const lv = layer ? j / (nv - 1) : 0
      // (E: where an earlier flush of growth ended, a faint band.)
      let band = 0
      if (bands) for (const bu of bands) band = Math.max(band, Math.exp(-(((u - bu) / 0.012) ** 2)))
      const alpha = ((skin ? 0.2 * (1 - u / 0.32) : layer ? 0.2 - 0.06 * lv : 0.15 + 0.3 * Math.pow(old, 1.5) + 0.1 * vw) + 0.06 * band) * (alphaScale ? alphaScale[n] : 1)
      look.push(0.45 + 0.18 * old, 0, alpha, layer ? 0.3 + 0.4 * lv : smoothstep(0.55, 1, u) * 0.8)
      const fromEdge = layer ? Math.min(nv - 1 - j, i * 0.6, (nu - 1 - i) * 0.6) : Math.min(j, nv - 1 - j, (nu - 1 - i) * 0.6)
      edge.push(skin ? 1 : clamp(fromEdge / (2.5 * factor), 0, 1))
      sway.push(0.3 * u * u)
    }
  }
  const index = []
  for (let k = 0; k < tri.length; k += 3) {
    const a = idx[tri[k]]
    const b = idx[tri[k + 1]]
    const c = idx[tri[k + 2]]
    if (a < 0 || b < 0 || c < 0) continue
    index.push(a, b, c)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2))
  geo.setAttribute('aAnchor', new THREE.BufferAttribute(new Float32Array(anchor), 3))
  geo.setAttribute('aBirth', new THREE.BufferAttribute(new Float32Array(birth), 2))
  geo.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(look), 4))
  geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(edge), 1))
  geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(sway), 1))
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/**
 * D's structure, in the colony's tension material: its tendons as ribs lying just off the membrane, thinning
 * to their ends; and the stalks that hold it, rising from the ground to their holds, a little bowed.
 */
function grownStructure(grown, origin) {
  const { coarse, veinRows, nu } = grown
  const w = new FormWriter()
  const x = coarse.x
  const nrm = sheetNormals(x, coarse.tri)
  const o = [origin[0], 0, origin[2]]
  for (const j of veinRows) {
    const pts = []
    for (let i = 1; i < nu; i += 2) {
      const n = j * nu + i
      pts.push(add(add([x[n * 3], x[n * 3 + 1], x[n * 3 + 2]], scale([nrm[n * 3], nrm[n * 3 + 1], nrm[n * 3 + 2]], 0.012)), o))
    }
    tube(w, pts, (t) => 0.014 * (1 - 0.6 * t), { tone: 0.62, segments: 90, radial: 6 })
  }
  // Where it roots: a few short roots spreading from each tendon's node into the ground.
  for (const hd of coarse.holds ?? []) {
    const at = add(hd.at, o)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + hd.i * 0.7 + hd.j
      const end = [at[0] + Math.cos(a) * 0.32, GROUND(at[0], at[2]) - 0.02, at[2] + Math.sin(a) * 0.32]
      const mid = [at[0] + Math.cos(a) * 0.14, at[1] - 0.01, at[2] + Math.sin(a) * 0.14]
      tube(w, [at, mid, end], (t) => 0.012 * (1 - 0.7 * t), { tone: 0.6, segments: 12, radial: 6 })
    }
  }
  return w.toGeometry()
}

/* --- E: convolute growth -------------------------------------------------------- */

/**
 * E: its oldest tissue rolled, as a young leaf or a spathe is rolled in its sheath, and unrolling as it grows.
 *
 * Its course rises from its source in the ground, arches, and runs on along the current, turning; its young end
 * comes lower. Across it, each section is a spiral: curvature falling off outward from its rolled inner edge,
 * so its turns nest inside one another and never cross (a curve whose curvature only falls winds outward).
 * Where it is oldest it is rolled nearly twice round, a body (a rolled sheet holds itself up: no other
 * structure); along its course it unrolls, wider and more open, until at its young end it is a broad blade
 * only a third rolled, its outer lip hooked back as the frills' crests hook. Its section turns about its
 * course as it grows, so the blade wraps the body. Flutes run along it (M3L's, larger); faint growth bands
 * where earlier flushes ended; dense where it is old, thin and open where it is young.
 */
function convolute(genome, random, pick, { size = 1, unroll = 1, heading = 0 } = {}) {
  const K = genome.convolute
  const L = pick(K.length) * size
  const H = pick(K.height) * Math.sqrt(size)
  const He = pick(K.end) * Math.sqrt(size)
  const hand = random() < 0.5 ? -1 : 1
  const turn = deg(pick(K.turn)) * hand
  const W0 = pick(K.width[0]) * size
  const W1 = pick(K.width[1]) * size
  const N0 = pick(K.turns[0])
  // (A younger shoot has unrolled only so far.)
  const N1 = lerp(N0, pick(K.turns[1]), unroll)
  const fall = pick(K.fall)
  const twist = deg(pick(K.twist)) * (random() < 0.5 ? -1 : 1)
  const hook = pick(K.hook)
  const nFlutes = Math.round(pick(K.flutes))
  const flute = pick(K.flute)
  const fluteShift = random()
  const nBands = Math.round(pick(K.bands))
  const bands = Array.from({ length: nBands }, (_, k) => 0.12 + 0.78 * Math.pow((k + 0.5 + 0.3 * (random() - 0.5)) / nBands, 0.85))
  const roll0 = random() * Math.PI * 2
  const nu = 130
  const nv = 96
  // Its course, its frame carried along it (no twist of its own), and its section's turn about it.
  const C = []
  let c = [0, 0, 0]
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    const h = heading + turn * smoothstep(0, 1, u) + 0.25 * turn * Math.sin(Math.PI * u)
    if (i) c = add(c, [Math.cos(h) * (L / (nu - 1)), 0, Math.sin(h) * (L / (nu - 1))])
    // (It begins below the ground: its rolled end is buried, the tissue spreading on the ground there.)
    const y = -0.35 + (H + 0.35) * smoothstep(0, 0.34, u) - (H - He) * smoothstep(0.38, 1, u)
    C.push([c[0], y, c[2]])
  }
  const T = C.map((_, i) => norm(sub(C[Math.min(nu - 1, i + 1)], C[Math.max(0, i - 1)])))
  const Nf = []
  let n0 = norm([-T[0][2], 0, T[0][0]])
  for (let i = 0; i < nu; i++) {
    const t = T[i]
    n0 = norm(sub(n0, scale(t, n0[0] * t[0] + n0[1] * t[1] + n0[2] * t[2])))
    Nf.push(n0)
  }
  const Bf = T.map((t, i) => {
    const n = Nf[i]
    return [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]
  })
  // A section: a spiral from its inner edge outward, curvature falling off with distance (nested turns).
  const section = (u) => {
    // Broadest toward its young end, narrowing into a rounded tip at the very end (no cut edge).
    const W = lerp(W0, W1, smoothstep(0, 0.7, u)) * (1 - 0.7 * Math.pow(smoothstep(0.8, 1, u), 1.6))
    const turns = lerp(N0, N1, smoothstep(0.08, 0.92, u))
    const lam = fall * W
    const a = (2 * Math.PI * turns) / (lam * (1 - Math.exp(-W / lam)))
    const hk = hook * smoothstep(0.45, 1, u)
    const pts = []
    let q = [0, 0]
    let phi = 0
    const ds = W / (nv - 1)
    for (let j = 0; j < nv; j++) {
      const sj = j * ds
      pts.push(q)
      // (Its lip hooks back the way it rolls, over its last half metre, where it is young.)
      const k = a * Math.exp(-sj / lam) + (hk / 0.5) * smoothstep(W - 0.5, W, sj)
      phi += k * ds
      q = [q[0] + Math.cos(phi) * ds, q[1] + Math.sin(phi) * ds]
    }
    // Centred on its innermost turn (the roll's axis on its course).
    const inner = Math.max(2, Math.round((((2 * Math.PI) / a) / ds) * 1.0))
    let mx = 0
    let my = 0
    for (let j = 0; j < Math.min(nv, inner); j++) {
      mx += pts[j][0]
      my += pts[j][1]
    }
    const m = Math.min(nv, inner)
    return pts.map(([x, y]) => [x - mx / m, y - my / m])
  }
  const x = new Float32Array(nu * nv * 3)
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    const sec = section(u)
    const rho = roll0 + twist * u
    const cr = Math.cos(rho)
    const sr = Math.sin(rho)
    for (let j = 0; j < nv; j++) {
      const [qx, qy] = sec[j]
      const ax = qx * cr - qy * sr
      const ay = qx * sr + qy * cr
      // Flutes along it, across its section, deepening as it opens.
      const f = flute * smoothstep(0.15, 0.8, u) * Math.sin(Math.PI * 2 * nFlutes * (j / (nv - 1) + fluteShift))
      const p = add(add(C[i], scale(Nf[i], ax)), scale(Bf[i], ay))
      const k = (j * nu + i) * 3
      x[k] = p[0]
      x[k + 1] = Math.max(0.02, p[1])
      x[k + 2] = p[2]
      // (The flutes, out of the sheet: across the section's own normal.)
      if (f !== 0 && j > 0 && j < nv - 1) {
        const [q0x, q0y] = sec[j - 1]
        const [q1x, q1y] = sec[j + 1]
        let tx = q1x - q0x
        let ty = q1y - q0y
        const tl = Math.hypot(tx, ty) || 1
        tx /= tl
        ty /= tl
        // The section's normal (rotated as the section is), into the world.
        const nx = -ty * cr - tx * sr
        const ny = -ty * sr + tx * cr
        const off = add(scale(Nf[i], nx * f), scale(Bf[i], ny * f))
        x[k] += off[0]
        x[k + 1] = Math.max(0.02, x[k + 1] + off[1])
        x[k + 2] += off[2]
      }
    }
  }
  const tri = []
  for (let j = 0; j + 1 < nv; j++) {
    for (let i = 0; i + 1 < nu; i++) {
      const q = j * nu + i
      if ((i + j) % 2) tri.push(q, q + 1, q + nu, q + 1, q + nu + 1, q + nu)
      else tri.push(q, q + 1, q + nu + 1, q, q + nu + 1, q + nu)
    }
  }
  return { sheet: { nu, nv, N: nu * nv, x, tri: new Uint32Array(tri) }, bands, L1: L, end: C[nu - 1], turn }
}

/**
 * F: E's body as two skins of one tissue, parted where matter flows through it.
 *
 * Its matter enters at its foot and moves through its tissue along a few channels that wander and merge and
 * part along its course; where it flows the tissue's two skins swell apart (channels and cushions, as a
 * slime mould's tubes thicken where most flows), and between the channels it is stretched thin, nearly one
 * skin. How much it holds follows its matter: building from its foot, most where it unrolls, thinning toward
 * its young tip. At its edges and its tip it is one skin: thin film. Its lee side swells more than its
 * windward, which the current presses. Nowhere thicker than its own geometry allows: between the turns of its
 * roll, and on the inside of its curl, it swells only into the room there is.
 *
 * Returns its outer and inner skins as films; the inner one fades where the two are one.
 */
function inflated(E, I, T, random, pick, origin) {
  const { nu, nv, x, tri } = E.sheet
  const N = nu * nv
  const nrm = sheetNormals(x, tri)
  // Its channels, in its own coordinates (u along its course, σ across it).
  const K = Math.round(pick(I.channels))
  const channels = Array.from({ length: K }, (_, k) => ({
    c: (k + 0.5 + 0.5 * (random() - 0.5)) / K,
    d: (random() - 0.5) * 0.3,
    a: pick(I.wander),
    f: lerp(0.6, 1.4, random()),
    ph: random() * 6.28,
    w: pick(I.width),
    s: lerp(0.65, 1, random()),
    g: lerp(0.8, 1.8, random()),
    ps: random() * 6.28,
  }))
  // Cushions where its matter pools: where it begins to unroll, and on its roll's outer turn (σ high).
  const cushions = Array.from({ length: Math.round(pick(I.cushions)) }, (_, k) => ({
    u: k ? lerp(0.2, 0.32, random()) : lerp(0.42, 0.58, random()),
    g: k ? lerp(0.62, 0.78, random()) : lerp(0.35, 0.65, random()),
    su: lerp(0.1, 0.16, random()),
    sg: lerp(0.16, 0.24, random()),
    s: lerp(0.85, 1.1, random()),
  }))
  // Its width at each section (arc length across it), for its edges' distance in metres.
  const widthAt = new Float32Array(nu)
  for (let i = 0; i < nu; i++) {
    let w = 0
    for (let j = 1; j < nv; j++) {
      const p = (j * nu + i) * 3
      const q = ((j - 1) * nu + i) * 3
      w += Math.hypot(x[p] - x[q], x[p + 1] - x[q + 1], x[p + 2] - x[q + 2])
    }
    widthAt[i] = w
  }
  // Room: per point, the nearest other part of its own section (not its neighbours), and its curvature there.
  const room = new Float32Array(N).fill(1)
  for (let i = 0; i < nu; i++) {
    // (Other parts of its section: more than a metre away along it, so another turn, or across its roll.)
    const skip = Math.max(10, Math.round(1.0 / (widthAt[i] / (nv - 1))))
    for (let j = 0; j < nv; j++) {
      const p = (j * nu + i) * 3
      let near = 9
      for (let k = 0; k < nv; k++) {
        if (Math.abs(k - j) < skip) continue
        const q = (k * nu + i) * 3
        near = Math.min(near, Math.hypot(x[p] - x[q], x[p + 1] - x[q + 1], x[p + 2] - x[q + 2]))
      }
      let r = 9
      if (j > 0 && j < nv - 1) {
        const a = ((j - 1) * nu + i) * 3
        const c = ((j + 1) * nu + i) * 3
        const ab = Math.hypot(x[p] - x[a], x[p + 1] - x[a + 1], x[p + 2] - x[a + 2])
        const bc = Math.hypot(x[c] - x[p], x[c + 1] - x[p + 1], x[c + 2] - x[p + 2])
        const ac = Math.hypot(x[c] - x[a], x[c + 1] - x[a + 1], x[c + 2] - x[a + 2])
        const s2 = (ab + bc + ac) / 2
        const area = Math.sqrt(Math.max(1e-12, s2 * (s2 - ab) * (s2 - bc) * (s2 - ac)))
        r = (ab * bc * ac) / (4 * area)
      }
      room[j * nu + i] = Math.min(0.85 * near, 1.6 * r)
    }
  }
  const t = new Float32Array(N)
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    // Its matter: building from its foot, most where it unrolls, less toward its young tip.
    const M = 0.35 + 0.65 * smoothstep(0.04, 0.4, u) * (1 - 0.65 * smoothstep(0.55, 1, u))
    const tip = 1 - smoothstep(0.86, 1, u)
    for (let j = 0; j < nv; j++) {
      const sg = j / (nv - 1)
      let sum = 0
      for (const ch of channels) {
        const cs = ch.c + ch.d * (u - 0.5) + ch.a * Math.sin(Math.PI * 2 * ch.f * u + ch.ph)
        const st = ch.s * (0.7 + 0.3 * Math.sin(Math.PI * 2 * ch.g * u + ch.ps))
        sum += (st * Math.exp(-(((sg - cs) / ch.w) ** 2))) ** 4
      }
      for (const cu of cushions) sum += (cu.s * Math.exp(-(((u - cu.u) / cu.su) ** 2) - ((sg - cu.g) / cu.sg) ** 2)) ** 4
      const C = Math.max(I.floor, Math.pow(sum, 0.25))
      const fromEdge = Math.min(sg, 1 - sg) * widthAt[i]
      const edge = smoothstep(0, I.edge, fromEdge)
      t[j * nu + i] = T * M * tip * edge * C
    }
  }
  // Within its room, then eased (a few passes), and within its room again.
  for (let n = 0; n < N; n++) t[n] = Math.min(t[n], room[n])
  for (let pass = 0; pass < 2; pass++) {
    const prev = Float32Array.from(t)
    for (let i = 1; i < nu - 1; i++) {
      for (let j = 1; j < nv - 1; j++) {
        const n = j * nu + i
        t[n] = Math.min(room[n], 0.4 * prev[n] + 0.15 * (prev[n - 1] + prev[n + 1] + prev[n - nu] + prev[n + nu]))
      }
    }
  }
  // Two skins: apart along its normal, its lee side (facing down the current, +x) swelling more.
  const outer = new Float32Array(N * 3)
  const inner = new Float32Array(N * 3)
  const fade = new Float32Array(N)
  for (let n = 0; n < N; n++) {
    const nx = nrm[n * 3]
    const ny = nrm[n * 3 + 1]
    const nz = nrm[n * 3 + 2]
    const lee = I.lee * nx
    const a = t[n] * (0.5 + lee * 0.5)
    const b = t[n] * (0.5 - lee * 0.5)
    outer[n * 3] = x[n * 3] + nx * a
    outer[n * 3 + 1] = Math.max(0.02, x[n * 3 + 1] + ny * a)
    outer[n * 3 + 2] = x[n * 3 + 2] + nz * a
    inner[n * 3] = x[n * 3] - nx * b
    inner[n * 3 + 1] = Math.max(0.02, x[n * 3 + 1] - ny * b)
    inner[n * 3 + 2] = x[n * 3 + 2] - nz * b
    // Where it is one skin, the inner fades out (one thin film, not two lying together).
    fade[n] = smoothstep(0.012, 0.06, t[n])
  }
  // (The outer skin, a little quieter where the two are far apart: two layers there already.)
  const quiet = new Float32Array(N)
  for (let n = 0; n < N; n++) quiet[n] = 1 - 0.25 * smoothstep(0.05, 0.3, t[n])
  const outerFilm = grownFilm({ nu, nv, x: outer, tri }, [], nv, origin, { veins: false, bands: E.bands, alphaScale: quiet })
  const innerFilm = grownFilm({ nu, nv, x: inner, tri }, [], nv, origin, { veins: false, bands: E.bands, alphaScale: fade })
  return { outer: outerFilm, inner: innerFilm, thickest: t.reduce((m, v) => Math.max(m, v), 0) }
}

/** E's films: as the grown sheet's (age along its course), with its growth bands faintly denser. */
function circinateFilms(E, origin) {
  const veinsNone = []
  const membrane = grownFilm(E.sheet, veinsNone, E.sheet.nv, origin, { veins: false, bands: E.bands })
  const skin = grownFilm(E.sheet, veinsNone, E.sheet.nv, origin, { veins: false, skin: true })
  // (Beads held in its scroll read as eyes: none drawn.)
  return { membrane, skin, beads: null }
}

/* --- G: an inflated sleeve ------------------------------------------------------------- */

/**
 * G: one thin membrane grown from a foot in the ground along the current as a sleeve, and filled by it. Its
 * volume is the water it holds, not its tissue's thickness. Two seams hold it (where its tissue is held, as
 * the frills' ribs hold theirs); between them the membrane bows out in two lobes, each swelling its own way
 * and more or less as it goes, so it expands in different directions and is pulled tight between. Its seams
 * twist along it, so its lobes wind round one another and its layers overlap; they draw out and in, as a
 * wing's corners are pulled. Pinched at its foot, it swells, draws in at a waist, swells again, and is drawn
 * out downwind into a lifted point. Where it is stretched thinnest it has opened through both its lobes, the
 * openings' rims taut: the current passes through it there. Thin throughout: the more a lobe is stretched the clearer it
 * is; denser at its seams and its foot, where it is oldest.
 */
// (As built, its two lobes both bow to the same side and each spans only part of its arc, so each section is
// two nested, cupped sheets rather than the lens described above: kept as reviewed. G2 and G3 develop it.)
function sleeve(genome, random, pick) {
  const K = genome.sleeve
  const L = pick(K.length)
  const hand = random() < 0.5 ? -1 : 1
  const turn = deg(pick(K.turn)) * hand
  const wave = pick(K.wave)
  const wavePh = random() * 6.28
  const tailLift = pick(K.tailLift)
  const clear = pick(K.clear)
  const Rf = pick(K.full)
  const uw = pick(K.waist)
  const pinch = pick(K.pinch)
  const k = 2
  const twist = deg(pick(K.twist)) * (random() < 0.5 ? -1 : 1)
  // (Its seams up and down partway along: there it stands as a tall sail, seen broad from its side.)
  const theta0 = Math.PI / 2 - twist * smoothstep(0, 1, 0.4) + (random() - 0.5) * 0.7
  const at = [0, Math.PI * (1 + K.spacing * (random() * 2 - 1))]
  const reach = Array.from({ length: k }, () => lerp(0.85, 1.12, random()))
  const pull = pick(K.pull)
  const pulls = Array.from({ length: k }, () => ({ f: lerp(0.8, 1.6, random()), ph: random() * 6.28 }))
  // Each lobe's swelling, and how it changes along the sleeve.
  const lobes = Array.from({ length: k }, () => ({ b: pick(K.bulge), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }))
  const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2))
  // Its radius along it: pinched at its foot, full, drawn in at its waist, full again, drawn to a point.
  const radius = (u) =>
    Math.max(0.03, Rf * Math.pow(smoothstep(0, 0.24, u), 0.6) * (1 - pinch * bump(u, uw, 0.09)) * (1 + 0.08 * bump(u, uw + 0.17, 0.1)) * Math.pow(1 - smoothstep(0.62, 1, u), 0.75))
  // Openings: where it is stretched thinnest its membrane has opened, through both its lobes, so the current
  // passes through it (each lobe's opening a little along from the other's, a little to one side).
  const nOpen = Math.round(pick(K.openings))
  const opens = []
  for (let w = 0; w < nOpen; w++) {
    const c = lerp(0.26, 0.58, (w + 0.25 + 0.5 * random()) / Math.max(1, nOpen))
    const len = pick(K.opening[0])
    const d = pick(K.opening[1])
    for (let m = 0; m < k; m++) {
      const cm = c + (random() - 0.5) * 0.04
      opens.push({ m, u0: cm - len / 2, u1: cm + len / 2, d: d * lerp(0.85, 1.1, random()), at: 0.5 + (random() - 0.5) * 0.16 })
    }
  }
  // (How wide a lobe is open here, a share across it, and where across it.)
  const openAt = (m, u) => {
    for (const o of opens) if (o.m === m && u > o.u0 && u < o.u1) return { w: o.d * Math.pow(Math.sin((Math.PI * (u - o.u0)) / (o.u1 - o.u0)), 0.7), at: o.at }
    return { w: 0, at: 0.5 }
  }
  const nu = 160
  const per = 40
  const cols = per + 1
  const half = per / 2
  const nv = k * cols
  // Its course: along the current, turning a little; its height is set below.
  const C = []
  let c = [0, 0, 0]
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    const h = turn * smoothstep(0, 1, u) + 0.3 * turn * Math.sin(Math.PI * 2 * u)
    if (i) c = add(c, [Math.cos(h) * (L / (nu - 1)), 0, Math.sin(h) * (L / (nu - 1))])
    C.push([c[0], 0, c[2]])
  }
  const framesOf = () => {
    const T = C.map((_, i) => norm(sub(C[Math.min(nu - 1, i + 1)], C[Math.max(0, i - 1)])))
    const Nf = []
    let n0 = norm([-T[0][2], 0, T[0][0]])
    for (let i = 0; i < nu; i++) {
      const t = T[i]
      n0 = norm(sub(n0, scale(t, n0[0] * t[0] + n0[1] * t[1] + n0[2] * t[2])))
      Nf.push(n0)
    }
    const Bf = T.map((t, i) => {
      const n = Nf[i]
      return [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]
    })
    return { Nf, Bf }
  }
  // Each section in its own plane: two lobes bowed out between its seams, each from where it leaves one seam
  // to where it meets the other (its columns either side of its middle following an opening's rims).
  const sectionAt = (i) => {
    const u = i / (nu - 1)
    const R = radius(u)
    const tw = theta0 + twist * smoothstep(0, 1, u)
    const seams = at.map((a0, m) => {
      const ang = a0 + tw
      const rr = R * reach[m] * (1 + pull * Math.sin(Math.PI * 2 * pulls[m].f * u + pulls[m].ph))
      return [Math.cos(ang) * rr, Math.sin(ang) * rr]
    })
    const pts = []
    for (let m = 0; m < k; m++) {
      const A = seams[m]
      const B = seams[(m + 1) % k]
      const mx = (A[0] + B[0]) / 2
      const my = (A[1] + B[1]) / 2
      let dx = B[0] - A[0]
      let dy = B[1] - A[1]
      const cl = Math.hypot(dx, dy) || 1e-6
      dx /= cl
      dy /= cl
      // Outward: each lobe to its own side.
      const sgn = m === 1 ? -1 : 1
      const ox = -dy * sgn
      const oy = dx * sgn
      const L0 = lobes[m]
      const bulge = Math.max(0.04, L0.b * (1 + K.swell * Math.sin(Math.PI * 2 * L0.f * u + L0.ph)) * (1 - 0.6 * smoothstep(0.6, 1, u)))
      const h = Math.max(1e-4, bulge * cl * 0.5)
      const rho = (cl * cl * 0.25 + h * h) / (2 * h)
      const alpha = 2 * Math.atan2(2 * h, cl)
      // (Its columns either side of its middle follow its opening's rims; closed, they are one column apart.)
      const o = openAt(m, u)
      const gap = 0.5 / per
      const ta = o.at - o.w / 2 - gap
      const tb = o.at + o.w / 2 + gap
      for (let q = 0; q < cols; q++) {
        const t = q <= half ? ta * (q / half) : tb + (1 - tb) * ((q - half - 1) / (per - half - 1))
        const ang = alpha * (2 * t - 1) * 0.5
        const off = rho * Math.cos(ang) - (rho - h)
        const along = rho * Math.sin(ang)
        pts.push({ p: [mx + ox * off + dx * along, my + oy * off + dy * along], t, bulge, open: o.w > 0.002, rim: o.w > 0.002 && (q === half || q === half + 1) })
      }
    }
    return pts
  }
  // Its height: its foot in the ground; held clear along its middle, rising and falling a little, its tail
  // higher. (Its lowest point is followed smoothly, so its course does not jump as its lobes turn.)
  let fr = framesOf()
  const ys = new Float32Array(nu)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < nu; i++) {
      const u = i / (nu - 1)
      let low = 0
      for (const q of sectionAt(i)) low = Math.min(low, fr.Nf[i][1] * q.p[0] + fr.Bf[i][1] * q.p[1])
      const lift = clear * smoothstep(0, 0.3, u) + wave * Math.sin(Math.PI * 2 * u + wavePh) * smoothstep(0.15, 0.45, u) * 0.5 + tailLift * smoothstep(0.65, 1, u)
      ys[i] = 0.04 + Math.max(0, lift) - low
    }
    const held = ys.map((_, i) => {
      let y = 0
      for (let j = Math.max(0, i - 10); j <= Math.min(nu - 1, i + 10); j++) y = Math.max(y, ys[j])
      return y
    })
    for (let s = 0; s < 4; s++) {
      const prev = held.slice()
      for (let i = 1; i + 1 < nu; i++) {
        let sum = 0
        let n = 0
        for (let j = Math.max(0, i - 5); j <= Math.min(nu - 1, i + 5); j++) {
          sum += prev[j]
          n++
        }
        held[i] = sum / n
      }
    }
    held[0] = 0.04
    for (let i = 0; i < nu; i++) C[i] = [C[i][0], held[i] * smoothstep(0, 0.08, i / (nu - 1)) + 0.04 * (1 - smoothstep(0, 0.08, i / (nu - 1))), C[i][2]]
    fr = framesOf()
  }
  const { Nf, Bf } = fr
  const x = new Float32Array(nu * nv * 3)
  const seamNear = new Float32Array(nu * nv)
  const stretch = new Float32Array(nu * nv)
  const rimOf = new Float32Array(nu * nv).fill(1)
  const open = new Uint8Array(nu * nv)
  for (let i = 0; i < nu; i++) {
    sectionAt(i).forEach(({ p: [px, py], t, bulge, rim, open: isOpen }, j) => {
      const p = add(add(C[i], scale(Nf[i], px)), scale(Bf[i], py))
      const n = j * nu + i
      x[n * 3] = p[0]
      x[n * 3 + 1] = Math.max(0.02, p[1])
      x[n * 3 + 2] = p[2]
      seamNear[n] = 1 - smoothstep(0, 0.1, Math.min(t, 1 - t))
      stretch[n] = (1 - smoothstep(0.15, 0.45, bulge)) * (1 - seamNear[n])
      if (rim) rimOf[n] = 0
      if (isOpen) open[n] = 1
    })
  }
  return { nu, nv, k, cols, half, x, seamNear, stretch, rimOf, open, C, L }
}

/** G's film: thin; clearer where it is stretched, denser at its seams and foot; its openings' rims lit. */
function sleeveFilm(G, origin) {
  const { nu, nv, k, cols, half, x, seamNear, stretch, rimOf, open } = G
  const N = nu * nv
  const tri = []
  for (let m = 0; m < k; m++) {
    for (let q = 0; q + 1 < cols; q++) {
      const j = m * cols + q
      for (let i = 0; i + 1 < nu; i++) {
        const a = j * nu + i
        // (Across its opening, nothing: where both its rows are open.)
        if (q === half && open[a] && open[a + 1]) continue
        if ((i + q) % 2) tri.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu)
        else tri.push(a, a + 1, a + nu + 1, a, a + nu + 1, a + nu)
      }
    }
  }
  const index = new Uint32Array(tri)
  const normal = sheetNormals(x, index)
  const positions = new Float32Array(N * 3)
  const uv = new Float32Array(N * 2)
  const anchor = new Float32Array(N * 3)
  const birth = new Float32Array(N * 2)
  const look = new Float32Array(N * 4)
  const edge = new Float32Array(N)
  const sway = new Float32Array(N)
  const foot = G.C[0]
  for (let j = 0; j < nv; j++) {
    const q = j % cols
    for (let i = 0; i < nu; i++) {
      const n = j * nu + i
      const u = i / (nu - 1)
      positions[n * 3] = x[n * 3] + origin[0]
      positions[n * 3 + 1] = x[n * 3 + 1]
      positions[n * 3 + 2] = x[n * 3 + 2] + origin[2]
      uv[n * 2] = u * G.L
      uv[n * 2 + 1] = (j / (nv - 1)) * 6
      anchor[n * 3] = foot[0] + origin[0]
      anchor[n * 3 + 1] = 0
      anchor[n * 3 + 2] = foot[2] + origin[2]
      birth[n * 2] = 0.04 + 0.62 * u
      birth[n * 2 + 1] = 0.3
      const old = 1 - smoothstep(0, 0.4, u)
      look[n * 4] = 0.5 + 0.15 * old
      look[n * 4 + 2] = 0.17 + 0.14 * old + 0.14 * seamNear[n] - 0.05 * stretch[n]
      // Free edges: its openings' rims (and the columns beside them); its seams lit a little, as held lines.
      const nearRim = Math.min(rimOf[n], q > 0 ? rimOf[n - nu] + 0.5 : 1, q + 1 < cols ? rimOf[n + nu] + 0.5 : 1)
      edge[n] = Math.min(nearRim, 1 - 0.6 * seamNear[n])
      sway[n] = 0.3 * u * u
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('aAnchor', new THREE.BufferAttribute(anchor, 3))
  geo.setAttribute('aBirth', new THREE.BufferAttribute(birth, 2))
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1))
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1))
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/* --- G2 and G3: G developed ------------------------------------------------------------ */

// (G's course, frames and seating, shared by its developments.)
function sleeveCourse(K, random, pick, nu) {
  const L = pick(K.length)
  const turn = deg(pick(K.turn)) * (random() < 0.5 ? -1 : 1)
  const wave = pick(K.wave)
  const wavePh = random() * 6.28
  const tailLift = pick(K.tailLift)
  const clear = pick(K.clear)
  const C = []
  let c = [0, 0, 0]
  for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1)
    const h = turn * smoothstep(0, 1, u) + 0.3 * turn * Math.sin(Math.PI * 2 * u)
    if (i) c = add(c, [Math.cos(h) * (L / (nu - 1)), 0, Math.sin(h) * (L / (nu - 1))])
    C.push([c[0], 0, c[2]])
  }
  const lift = (u) => clear * smoothstep(0, 0.3, u) + wave * Math.sin(Math.PI * 2 * u + wavePh) * smoothstep(0.15, 0.45, u) * 0.5 + tailLift * smoothstep(0.65, 1, u)
  return { L, C, lift }
}

function courseFrames(C) {
  const nu = C.length
  const T = C.map((_, i) => norm(sub(C[Math.min(nu - 1, i + 1)], C[Math.max(0, i - 1)])))
  const Nf = []
  let n0 = norm([-T[0][2], 0, T[0][0]])
  for (let i = 0; i < nu; i++) {
    const t = T[i]
    n0 = norm(sub(n0, scale(t, n0[0] * t[0] + n0[1] * t[1] + n0[2] * t[2])))
    Nf.push(n0)
  }
  const Bf = T.map((t, i) => {
    const n = Nf[i]
    return [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]
  })
  return { Nf, Bf }
}

/** Its course's height from each section's lowest point (sections as 2D points, given its frames), held and smoothed. */
function seatCourse(C, lift, sectionOf) {
  const nu = C.length
  let fr = courseFrames(C)
  for (let pass = 0; pass < 2; pass++) {
    const ys = new Float32Array(nu)
    for (let i = 0; i < nu; i++) {
      let low = 0
      for (const q of sectionOf(i)) low = Math.min(low, fr.Nf[i][1] * q[0] + fr.Bf[i][1] * q[1])
      ys[i] = 0.04 + Math.max(0, lift(i / (nu - 1))) - low
    }
    const held = Array.from(ys, (_, i) => {
      let y = 0
      for (let j = Math.max(0, i - 10); j <= Math.min(nu - 1, i + 10); j++) y = Math.max(y, ys[j])
      return y
    })
    for (let k = 0; k < 4; k++) {
      const prev = held.slice()
      for (let i = 1; i + 1 < nu; i++) {
        let sum = 0
        let n = 0
        for (let j = Math.max(0, i - 5); j <= Math.min(nu - 1, i + 5); j++) {
          sum += prev[j]
          n++
        }
        held[i] = sum / n
      }
    }
    // (Near its foot, its lowest point on the ground: it rises from it.)
    for (let i = 0; i < nu; i++) {
      const u = i / (nu - 1)
      C[i] = [C[i][0], lerp(ys[i] - Math.max(0, lift(u)) - 0.02, held[i], smoothstep(0, 0.14, u)), C[i][2]]
    }
    fr = courseFrames(C)
  }
  return fr
}

// (How full it is along it: flat where it rises from the ground and where it trails, full along its middle.)
const sleeveFull = (u) => smoothstep(0.03, 0.26, u) * (1 - 0.72 * smoothstep(0.64, 1, u))
const sleeveBump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2))
// (Its trailing edge: not cut square, one side trailing further than the other, curved between. A row's share
// along, from 0.65 on, reaches only as far as its column's end.)
const TRAIL = 0.65
function sleeveTrail(random) {
  const E = lerp(0.12, 0.18, random())
  const hand = random() < 0.5
  return (s) => {
    const k = clamp(hand ? s : 1 - s, 0, 1)
    return 1 - E * (0.12 + 0.88 * k * k)
  }
}
const trailU = (t, end) => (t < TRAIL ? t : TRAIL + ((t - TRAIL) * (end - TRAIL)) / (1 - TRAIL))
/** Its course at a share along it, between its rows. */
function courseAt(C, fr, u) {
  const f = u * (C.length - 1)
  const i = Math.min(C.length - 2, Math.floor(f))
  const t = f - i
  const mix = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
  return { c: mix(C[i], C[i + 1]), n: mix(fr.Nf[i], fr.Nf[i + 1]), b: mix(fr.Bf[i], fr.Bf[i + 1]) }
}
function sleeveRadius(K, Rf, uw, pinch) {
  return (u) => Rf * lerp(K.foot, 1, smoothstep(0, 0.22, u)) * (1 - pinch * sleeveBump(u, uw, 0.09)) * (1 + 0.08 * sleeveBump(u, uw + 0.17, 0.1)) * lerp(1, K.tail, smoothstep(0.66, 1, u))
}

/** Folds along it, where its tissue is slack: threads that wander a little across it, appear and fade (shares across it). */
function sleeveFolds(K, random, pick, widen = 1) {
  const n = Math.round(pick(K.folds))
  const amp = pick(K.fold)
  const threads = Array.from({ length: n }, (_, k) => ({
    s: lerp(-0.05, 1.05, (k + random()) / n),
    f: lerp(0.5, 1.5, random()),
    ph: random() * 6.28,
    w: lerp(0.02, 0.045, random()) * widen,
    a: lerp(0.5, 1, random()) * (k % 2 ? -1 : 1),
    u0: lerp(0, 0.4, random()),
    u1: lerp(0.6, 1.05, random()),
  }))
  return (u, s) => {
    let f = 0
    for (const t of threads) {
      const sc = t.s + 0.05 * Math.sin(Math.PI * 2 * t.f * u + t.ph)
      f += t.a * Math.exp(-(((s - sc) / t.w) ** 2)) * smoothstep(t.u0, t.u0 + 0.12, u) * (1 - smoothstep(t.u1 - 0.12, t.u1, u))
    }
    return amp * f
  }
}

/** A circle's arc through A and B bowed out on its left by b (a share of a half circle); s from 0 at A to 1 at B, beyond continuing round. */
function arcAt(A, B, b, s) {
  const mx = (A[0] + B[0]) / 2
  const my = (A[1] + B[1]) / 2
  let dx = B[0] - A[0]
  let dy = B[1] - A[1]
  const cl = Math.hypot(dx, dy) || 1e-6
  dx /= cl
  dy /= cl
  const ox = -dy
  const oy = dx
  const h = Math.max(1e-4, b * cl * 0.5)
  const rho = (cl * cl * 0.25 + h * h) / (2 * h)
  const span = 4 * Math.atan2(2 * h, cl)
  const ang = span * (s - 0.5)
  const nx = ox * Math.cos(ang) + dx * Math.sin(ang)
  const ny = oy * Math.cos(ang) + dy * Math.sin(ang)
  return { p: [mx - ox * (rho - h) + nx * rho, my - oy * (rho - h) + ny * rho], n: [nx, ny], span, rho }
}

/**
 * G2: G's two nested, cupped sheets made one laminate. Its cup (G's outer sheet) is its back ply; where matter
 * gathers along its middle its plies part, the inner ply bowing into the cup and the back ply swelling out a
 * little, so a filled body is held between them, joined along two lines that wander across it; where little
 * matter comes they lie together, thin and clear, and where its tissue is slack it gathers in folds along it.
 * Where one margin grows more than its cup needs it grows on round its curve, wrapping over (the other margin a
 * little); a smaller ply or two parts outside, filling, its downstream end lifting free. Its foot rises from
 * a line in the ground; its tail, its plies together again, is a broad, flattened blade, its trailing edge
 * running obliquely across it.
 */
function plies(genome, random, pick) {
  const K = genome.plies
  const nu = 170
  const { L, C, lift } = sleeveCourse(K, random, pick, nu)
  const Rf = pick(K.full)
  const radius = sleeveRadius(K, Rf, pick(K.waist), pick(K.pinch))
  const twist = deg(pick(K.twist)) * (random() < 0.5 ? -1 : 1)
  const theta0 = Math.PI / 2 - twist * smoothstep(0, 1, 0.4) + (random() - 0.5) * 0.7
  const at = [0, Math.PI * (1 + K.spacing * (random() * 2 - 1))]
  const reach = [lerp(0.85, 1.12, random()), lerp(0.85, 1.12, random())]
  const pull = pick(K.pull)
  const pulls = [0, 1].map(() => ({ f: lerp(0.8, 1.6, random()), ph: random() * 6.28 }))
  const cup = { b: pick(K.cup), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const margins = (u) => {
    const R = radius(u)
    const tw = theta0 + twist * smoothstep(0, 1, u)
    return at.map((a0, m) => {
      const rr = R * reach[m] * (1 + pull * Math.sin(Math.PI * 2 * pulls[m].f * u + pulls[m].ph))
      return [Math.cos(a0 + tw) * rr, Math.sin(a0 + tw) * rr]
    })
  }
  const cupAt = (u) => Math.max(0.16, cup.b * (1 + K.swell * Math.sin(Math.PI * 2 * cup.f * u + cup.ph)) * (0.55 + 0.45 * sleeveFull(u)))
  // Its main body: how far its plies part along it, and the two lines along which they stay joined.
  const Hc = pick(K.chamber)
  const ch = { f: lerp(0.7, 1.5, random()), ph: random() * 6.28 }
  const ja = { c: pick(K.joined[0]), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const jb = { c: pick(K.joined[1]), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const parted = (u) => Hc * radius(u) * sleeveFull(u) * (0.7 + 0.3 * Math.sin(Math.PI * 2 * ch.f * u + ch.ph)) * (1 - smoothstep(0.72, 0.94, u))
  const joinA = (u) => clamp(ja.c + 0.08 * Math.sin(Math.PI * 2 * ja.f * u + ja.ph), 0.02, 0.4)
  const joinB = (u) => clamp(jb.c + 0.08 * Math.sin(Math.PI * 2 * jb.f * u + jb.ph), 0.6, 0.98)
  const bodyShape = (u, s) => {
    const a = joinA(u)
    const b = joinB(u)
    return s <= a || s >= b ? 0 : Math.pow(Math.max(0, Math.sin((Math.PI * (s - a)) / (b - a))), 0.85)
  }
  // Its margins outgrowing it: one much, partway along; the other a little, elsewhere.
  const wingHand = random() < 0.5 ? 0 : 1
  const wings = [pick(K.wing), pick(K.wing) * 0.4].map((W, k) => ({ W, c: lerp(0.32, 0.58, random()), w: lerp(0.24, 0.34, random()) * (k ? 0.8 : 1) }))
  const beyond = (u) => {
    // (Long along it and broad-topped: a margin grown on round, not a fin.)
    const e = wings.map((g) => g.W * Math.pow(sleeveBump(u, g.c, g.w), 0.6) * smoothstep(0.08, 0.25, u) * (1 - smoothstep(0.82, 0.97, u)))
    const span = arcAt([0, 0], [1, 0], cupAt(u), 0).span
    const cap = Math.max(0, (Math.PI * 1.6) / span - 1)
    const k = e[0] + e[1] > cap ? cap / (e[0] + e[1]) : 1
    return wingHand ? [e[1] * k, e[0] * k] : [e[0] * k, e[1] * k]
  }
  const folds = sleeveFolds(K, random, pick)
  const slack = (u, s) => 1 - bodyShape(u, s) * smoothstep(0, 0.25, parted(u))
  // Where its back ply lies, at a share across it (and its outward normal): its cup, swollen over its body, folded where slack.
  const backAt = (u, s, A, B) => {
    const { p, n } = arcAt(A, B, cupAt(u), s)
    const off = 0.35 * parted(u) * bodyShape(u, s) + folds(u, s) * slack(u, s)
    return { p: [p[0] + n[0] * off, p[1] + n[1] * off], n, off, p0: p }
  }
  // Smaller plies parting outside.
  const nSec = Math.round(pick(K.secondary))
  const secs = Array.from({ length: nSec }, (_, k) => {
    const size = k ? 0.6 : 1
    const a = lerp(0.22, 0.48, random())
    const len = lerp(0.32, 0.45, random()) * size
    const b = Math.min(0.96, a + len)
    return {
      a,
      b,
      r: a + (b - a) * lerp(0.45, 0.6, random()),
      c: k ? (random() < 0.5 ? 0.2 : 0.8) : lerp(0.35, 0.65, random()),
      drift: lerp(-0.12, 0.12, random()),
      w: pick(K.second.width) * size,
      H: pick(K.second.part) * size,
      rel: pick(K.second.release) * size,
    }
  })
  // (Each smaller ply ends within its back ply.)
  // Seat its course: from its back ply's sections.
  const fr = seatCourse(C, lift, (i) => {
    const u = i / (nu - 1)
    const [A, B] = margins(u)
    const [e0, e1] = beyond(u)
    const pts = []
    for (let q = 0; q <= 24; q++) pts.push(backAt(u, -e0 + (1 + e0 + e1) * (q / 24), A, B).p)
    return pts
  })
  const world = (u, q) => {
    const f = courseAt(C, fr, u)
    return add(add(f.c, scale(f.n, q[0])), scale(f.b, q[1]))
  }
  const trail = sleeveTrail(random)
  const parts = []
  // Its back ply.
  {
    const nc = 96
    const P = { nu, nc, x: new Float32Array(nu * nc * 3), alpha: new Float32Array(nu * nc), edge: new Float32Array(nu * nc).fill(1), u: new Float32Array(nu * nc) }
    for (let i = 0; i < nu; i++) {
      const t = i / (nu - 1)
      for (let j = 0; j < nc; j++) {
        // (Its share across at this row's start, for where its column ends.)
        const e = beyond(t)
        const u = trailU(t, trail(-e[0] + (1 + e[0] + e[1]) * (j / (nc - 1))))
        const [A, B] = margins(u)
        const [e0, e1] = beyond(u)
        const s = -e0 + (1 + e0 + e1) * (j / (nc - 1))
        const q = backAt(u, s, A, B)
        const w = world(u, q.p)
        const n = j * nu + i
        P.x.set([w[0], Math.max(0.02, w[1]), w[2]], n * 3)
        P.u[n] = u
        P.alpha[n] = 0.16 + 0.13 * (1 - smoothstep(0, 0.4, u)) - 0.04 * sleeveFull(u)
        P.edge[n] = j === 0 || j === nc - 1 || i === nu - 1 ? 0 : j === 1 || j === nc - 2 || i === nu - 2 ? 0.5 : 1
      }
    }
    parts.push(P)
  }
  // Its inner ply: joined to the back ply along its two lines, bowed into the cup between them.
  {
    const i0 = Math.round(0.03 * (nu - 1))
    const i1 = Math.round(0.95 * (nu - 1))
    const pu = i1 - i0 + 1
    const nc = 60
    const P = { nu: pu, nc, x: new Float32Array(pu * nc * 3), alpha: new Float32Array(pu * nc), edge: new Float32Array(pu * nc).fill(1), u: new Float32Array(pu * nc) }
    for (let ii = 0; ii < pu; ii++) {
      const t = (i0 + ii) / (nu - 1)
      for (let j = 0; j < nc; j++) {
        // (Ending within its back ply: where it ends still parted, its body opens there.)
        const s0 = joinA(t) + (joinB(t) - joinA(t)) * (j / (nc - 1))
        const u = Math.min(t, trailU(t, trail(s0) - 0.02))
        const [A, B] = margins(u)
        const a = joinA(u)
        const b = joinB(u)
        const s = a + (b - a) * (j / (nc - 1))
        const { p, n } = arcAt(A, B, cupAt(u), s)
        const off = folds(u, s) * slack(u, s) - parted(u) * bodyShape(u, s)
        const w = world(u, [p[0] + n[0] * off, p[1] + n[1] * off])
        const k = j * pu + ii
        P.x.set([w[0], Math.max(0.02, w[1]), w[2]], k * 3)
        P.u[k] = u
        P.alpha[k] = 0.85 * (0.16 + 0.13 * (1 - smoothstep(0, 0.4, u)) - 0.04 * sleeveFull(u))
        if (ii === pu - 1 && parted(u) > 0.03) P.edge[k] = 0
      }
    }
    parts.push(P)
  }
  // Its smaller plies: parting outside, then released, trailing.
  for (const sc of secs) {
    const i0 = Math.round(sc.a * (nu - 1))
    const i1 = Math.round(sc.b * (nu - 1))
    const pu = i1 - i0 + 1
    const nc = 24
    const P = { nu: pu, nc, x: new Float32Array(pu * nc * 3), alpha: new Float32Array(pu * nc), edge: new Float32Array(pu * nc).fill(1), u: new Float32Array(pu * nc) }
    for (let ii = 0; ii < pu; ii++) {
      const i = i0 + ii
      const u = i / (nu - 1)
      const [A, B] = margins(u)
      const R = radius(u)
      const rel = sc.rel * R * Math.pow(smoothstep(lerp(sc.r, sc.b, 0.6), sc.b, u), 1.3)
      const H = sc.H * R * smoothstep(sc.a, sc.a + 0.1, u) * (1 - 0.3 * smoothstep(sc.r, sc.b, u))
      const c = sc.c + sc.drift * ((u - sc.a) / (sc.b - sc.a))
      const wd = sc.w * (1 + 0.25 * smoothstep(sc.r, sc.b, u))
      for (let j = 0; j < nc; j++) {
        const t = j / (nc - 1)
        const s = c + (t - 0.5) * wd
        const q = backAt(u, s, A, B)
        const off = H * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.8) + rel
        const w = world(u, [q.p[0] + q.n[0] * off, q.p[1] + q.n[1] * off])
        const k = j * pu + ii
        P.x.set([w[0], Math.max(0.02, w[1]), w[2]], k * 3)
        P.u[k] = u
        P.alpha[k] = 0.9 * (0.16 + 0.13 * (1 - smoothstep(0, 0.4, u)))
        const free = 1 - smoothstep(0.01, 0.12, rel)
        P.edge[k] = ii === pu - 1 ? 0 : j === 0 || j === nc - 1 ? free : 1
      }
    }
    parts.push(P)
  }
  return { parts, C, L }
}

/**
 * G3: G's two nested sheets as one sheet wound loosely round the space it holds. Its section is a flattened
 * body swelling different ways (a few slow lobes round it, turning along it); its sheet wraps round it from an
 * outer edge to an inner, each turn a little inside the last, so where it wraps more than once it holds a layer
 * within a layer. How far it wraps follows how full it is: open, a sail, where it rises from the ground and
 * where it trails; wrapped more than once along its middle. Its outer edge lifts off the turn beneath as a lip.
 * Its edges wander along it, so its openings are wide and long; where its tissue is slack it gathers in folds.
 */
function wrapped(genome, random, pick) {
  const K = genome.wrap
  const nu = 170
  const nc = 150
  const { L, C, lift } = sleeveCourse(K, random, pick, nu)
  const Rf = pick(K.full)
  const radius = sleeveRadius(K, Rf, pick(K.waist), pick(K.pinch))
  const twist = deg(pick(K.twist)) * (random() < 0.5 ? -1 : 1)
  const theta0 = Math.PI / 2 - twist * smoothstep(0, 1, 0.4) + (random() - 0.5) * 0.7
  const flat = pick(K.flat)
  const round = pick(K.round)
  const fa = { f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const asp = (u) => lerp(flat, round, sleeveFull(u)) * (1 + 0.12 * Math.sin(Math.PI * 2 * fa.f * u + fa.ph))
  const harm = Array.from({ length: Math.round(pick(K.lobes)) }, (_, k) => ({ k: k + 1, a: pick(K.lobe), ph: random() * 6.28, dr: lerp(-3, 3, random()) }))
  const open = pick(K.open)
  const turns = pick(K.turns)
  const drop = pick(K.drop)
  const flare = pick(K.flare)
  const wr = { f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const ed = { at: random() * 6.28, f: lerp(0.5, 1.2, random()), ph: random() * 6.28 }
  const hand = random() < 0.5 ? -1 : 1
  const folds = sleeveFolds(K, random, pick)
  // Its section at u: its wound sheet resampled evenly along its length (2D points, and each one's turn inward).
  const sectionAt = (u) => {
    const R = radius(u)
    const th = theta0 + twist * smoothstep(0, 1, u)
    const a = asp(u)
    // (How far it wraps: open where it rises and where it trails, varying along its middle.)
    const wrapAt = smoothstep(0.03, 0.26, u) * (1 - smoothstep(0.58, 0.92, u)) * (0.7 + 0.3 * Math.sin(Math.PI * 2 * wr.f * u + wr.ph))
    const sweep = Math.PI * 2 * lerp(open, turns, wrapAt)
    const phi0 = th + ed.at + 0.5 * Math.sin(Math.PI * 2 * ed.f * u + ed.ph)
    const M = 900
    const dense = []
    for (let k = 0; k <= M; k++) {
      const d = (sweep * k) / M
      const phi = phi0 + hand * d
      const psi = phi - th
      let m = 1
      for (const h of harm) m += h.a * Math.cos(h.k * psi - h.ph - h.dr * u)
      // (Each turn inside the last; its outer edge lifted off as a lip.)
      const rho = 1 - (drop * d) / (Math.PI * 2) + flare * (1 - smoothstep(0, 1.1, d))
      const r = (R * m * rho) / Math.sqrt(Math.cos(psi) ** 2 + (Math.sin(psi) / a) ** 2)
      dense.push([r * Math.cos(phi), r * Math.sin(phi), d / sweep])
    }
    const acc = [0]
    for (let k = 1; k <= M; k++) acc.push(acc[k - 1] + Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]))
    const out = []
    let k = 0
    for (let j = 0; j < nc; j++) {
      const target = (acc[M] * j) / (nc - 1)
      while (k < M - 1 && acc[k + 1] < target) k++
      const f = (target - acc[k]) / Math.max(1e-9, acc[k + 1] - acc[k])
      out.push([lerp(dense[k][0], dense[k + 1][0], f), lerp(dense[k][1], dense[k + 1][1], f), lerp(dense[k][2], dense[k + 1][2], f)])
    }
    // Folds along it: across its in-plane normal, more on its outer turn, less where it is full.
    const slackU = 1 - 0.6 * sleeveFull(u)
    return out.map((q, j) => {
      const a0 = out[Math.max(0, j - 1)]
      const a1 = out[Math.min(nc - 1, j + 1)]
      let nx = -(a1[1] - a0[1])
      let ny = a1[0] - a0[0]
      const nl = Math.hypot(nx, ny) || 1
      nx /= nl
      ny /= nl
      if (nx * q[0] + ny * q[1] < 0) {
        nx = -nx
        ny = -ny
      }
      const s = j / (nc - 1)
      const off = folds(u, s) * slackU * (1 - 0.5 * q[2])
      return [q[0] + nx * off, q[1] + ny * off, q[2]]
    })
  }
  const sections = Array.from({ length: nu }, (_, i) => sectionAt(i / (nu - 1)))
  const fr = seatCourse(C, lift, (i) => sections[i].filter((_, j) => j % 4 === 0))
  // Its tail: each column reaching its own end (sections sampled finely along it, between which its columns lie).
  const trail = sleeveTrail(random)
  const NT = 240
  const tailSec = Array.from({ length: NT }, (_, k) => sectionAt(TRAIL + ((1 - TRAIL) * k) / (NT - 1)))
  const pointAt = (t, j) => {
    if (t < TRAIL) return { u: t, q: sections[Math.round(t * (nu - 1))][j] }
    const u = trailU(t, trail(j / (nc - 1)))
    const f = ((u - TRAIL) / (1 - TRAIL)) * (NT - 1)
    const k = Math.min(NT - 2, Math.floor(f))
    const a = tailSec[k][j]
    const b = tailSec[k + 1][j]
    const m = f - k
    return { u, q: [lerp(a[0], b[0], m), lerp(a[1], b[1], m), lerp(a[2], b[2], m)] }
  }
  const P = { nu, nc, x: new Float32Array(nu * nc * 3), alpha: new Float32Array(nu * nc), edge: new Float32Array(nu * nc).fill(1), u: new Float32Array(nu * nc) }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nc; j++) {
      const { u, q } = pointAt(i / (nu - 1), j)
      const f = courseAt(C, fr, u)
      const w = add(add(f.c, scale(f.n, q[0])), scale(f.b, q[1]))
      const n = j * nu + i
      P.x.set([w[0], Math.max(0.02, w[1]), w[2]], n * 3)
      P.u[n] = u
      // (Its inner turns a little denser, as the layers within read through the outer.)
      P.alpha[n] = 0.15 + 0.13 * (1 - smoothstep(0, 0.4, u)) - 0.04 * sleeveFull(u) + 0.04 * q[2]
      P.edge[n] = j === 0 || j === nc - 1 || i === nu - 1 ? 0 : j === 1 || j === nc - 2 || i === nu - 2 ? 0.5 : 1
    }
  }
  return { parts: [P], C, L }
}

/**
 * G4: G2 refined toward enclosed space, by the same rules. Matter gathers along it: a main gathering along its
 * middle, a lesser one downstream, little between, at its foot and at its tail. Each ply's growth follows it:
 * - its back ply grows across only as far as its margins' span where little matter comes, so there it is drawn
 *   taut and narrow; where most gathers it grows further and deepens into a cup, swelling more to one side
 *   (that side turning slowly along it), and wider;
 * - its inner ply parts within the cup as a wall, holding a closed chamber against the back ply;
 * - where most has gathered, one margin grows on over the cup's open side, opening wider as it goes, so it
 *   arches over the space above the cup without closing it: open between its edge and the other margin.
 *   (Grown further round, it closed the cup into a cylinder seen end-on; from the lesser gathering, a fin.)
 * (A first pass grew the cup past a half circle into a hollow: from most sides it read as a closed, swollen
 * body, its space unseen.) Folds gather where it is between filled and taut. Its foot rises from a line in the ground; its tail is a
 * broad, flattened blade, its trailing edge oblique.
 */
function enclosing(genome, random, pick) {
  const K = genome.enclose
  const nu = 180
  const { L, C, lift } = sleeveCourse(K, random, pick, nu)
  const Rf = pick(K.full)
  const G = K.gather
  const gm = { c: pick(G.main), w: pick(G.mainW) }
  const gs = { c: pick(G.second), w: pick(G.secondW), a: pick(G.secondAmt) }
  // How much matter has gathered here (0–1): broad-topped gatherings, little between.
  const matter = (u) =>
    (G.floor + (1 - G.floor) * Math.max(Math.pow(sleeveBump(u, gm.c, gm.w), 0.6), gs.a * Math.pow(sleeveBump(u, gs.c, gs.w), 0.6))) *
    smoothstep(0, 0.16, u) *
    (1 - 0.6 * smoothstep(0.84, 1, u))
  const widen = pick(K.widen)
  const radius = (u) => Rf * lerp(K.foot, 1, smoothstep(0, 0.22, u)) * lerp(1, K.tail, smoothstep(0.66, 1, u)) * (0.75 + widen * matter(u))
  const twist = deg(pick(K.twist)) * (random() < 0.5 ? -1 : 1)
  const theta0 = Math.PI / 2 - twist * smoothstep(0, 1, gm.c) + (random() - 0.5) * 0.7
  const at = [0, Math.PI * (1 + K.spacing * (random() * 2 - 1))]
  const reach = [lerp(0.9, 1.1, random()), lerp(0.9, 1.1, random())]
  const pull = pick(K.pull)
  const pulls = [0, 1].map(() => ({ f: lerp(0.8, 1.6, random()), ph: random() * 6.28 }))
  const margins = (u) => {
    const R = radius(u)
    const tw = theta0 + twist * smoothstep(0, 1, u)
    return at.map((a0, m) => {
      const rr = R * reach[m] * (1 + pull * Math.sin(Math.PI * 2 * pulls[m].f * u + pulls[m].ph))
      return [Math.cos(a0 + tw) * rr, Math.sin(a0 + tw) * rr]
    })
  }
  // Its back ply's bow, from its length across against its margins' span (an arc's length over its chord).
  const growth = pick(K.growth)
  const bulgeFor = (r) => {
    let lo = 1e-4
    let hi = Math.PI - 1e-4
    for (let k = 0; k < 36; k++) {
      const x = (lo + hi) / 2
      if (x / Math.sin(x) < r) lo = x
      else hi = x
    }
    return Math.tan((lo + hi) / 4)
  }
  const cupAt = (u) => bulgeFor(lerp(K.tension, growth, matter(u)))
  const lop = { a: pick(K.lopsided), at: lerp(0.3, 0.7, random()), f: lerp(0.5, 1.2, random()), ph: random() * 6.28 }
  const lopAt = (u, s) => {
    const tl = lop.at + 0.15 * Math.sin(Math.PI * 2 * lop.f * u + lop.ph)
    return lop.a * radius(u) * matter(u) * Math.exp(-(((s - tl) / 0.24) ** 2)) * Math.max(0, Math.sin(Math.PI * clamp(s, 0, 1)))
  }
  // Its inner ply: a wall across the hollow.
  const Hc = pick(K.chamber)
  const ja = { c: pick(K.joined[0]), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const jb = { c: pick(K.joined[1]), f: lerp(0.6, 1.4, random()), ph: random() * 6.28 }
  const parted = (u) => Hc * radius(u) * matter(u) * smoothstep(0.15, 0.45, matter(u)) * (1 - smoothstep(0.8, 0.94, u))
  // (Its joins drawing together where little matter comes, so each gathering holds a chamber of its own.)
  const joins = (u) => {
    const a = clamp(ja.c + 0.06 * Math.sin(Math.PI * 2 * ja.f * u + ja.ph), 0.1, 0.4)
    const b = clamp(jb.c + 0.06 * Math.sin(Math.PI * 2 * jb.f * u + jb.ph), 0.55, 0.9)
    const g = smoothstep(0.12, 0.4, matter(u))
    return [lerp((a + b) / 2, a, g), lerp((a + b) / 2, b, g)]
  }
  const joinA = (u) => joins(u)[0]
  const joinB = (u) => joins(u)[1]
  const bodyShape = (u, s) => {
    const a = joinA(u)
    const b = joinB(u)
    return s <= a || s >= b ? 0 : Math.pow(Math.max(0, Math.sin((Math.PI * (s - a)) / (b - a))), K.peel ?? 0.85)
  }
  // One margin growing on over the cup's open side, as far as matter allows, opening wider as it goes.
  const wingW = deg(pick(K.wing))
  const flare = pick(K.flare)
  // (How far round it grows, as an angle following matter smoothly; as a share of the cup's arc, for its columns.)
  // (Coming on gently and over a long stretch, so its leading edge sweeps back obliquely rather than turning a corner.)
  // (From its main gathering only: where little has gathered it would be a short fin.)
  const mainMatter = (u) => Math.pow(sleeveBump(u, gm.c, gm.w), 0.6) * smoothstep(0, 0.16, u)
  const lipAt = (u) => (wingW * Math.pow(smoothstep(0.12, 0.95, mainMatter(u)), 1.6)) / (4 * Math.atan(cupAt(u)))
  // (Its folds broad enough across to be drawn by its columns, not aliased into a saw-tooth.)
  const folds = sleeveFolds(K, random, pick, 2)
  // (Slack between filled and taut: most where it is half gathered, none across its filled body.)
  const slack = (u, s) => (1 - bodyShape(u, s) * smoothstep(0, 0.25, parted(u))) * (0.6 + 1.6 * matter(u) * (1 - matter(u)))
  // (G5: fine flutes, most where it is drawn between filled and taut, none across a filled chamber; picked last.)
  let fine = null
  const fineAt = (u, s) => Math.pow(4 * matter(u) * (1 - matter(u)), 1.5) * (1 - bodyShape(u, s) * smoothstep(0, 0.25, parted(u)))
  // Its back ply at a share across (beyond 1, its lip), and its outward normal.
  const backAt = (u, s, A, B) => {
    const arc = arcAt(A, B, cupAt(u), s)
    let p = arc.p
    if (s > 1) {
      // (Opening by a share of its half width, not of the cup's radius, which is very large where it is shallow.)
      const k = flare * radius(u) * Math.pow(((s - 1) * arc.span) / Math.PI, 1.3)
      p = [p[0] + arc.n[0] * k, p[1] + arc.n[1] * k]
    }
    const off = lopAt(u, s) + 0.3 * parted(u) * bodyShape(u, s) + folds(u, s) * slack(u, s) + (fine ? fine(u, s) * fineAt(u, s) : 0)
    return { p: [p[0] + arc.n[0] * off, p[1] + arc.n[1] * off], n: arc.n, base: p, lop: lopAt(u, s) }
  }
  const fr = seatCourse(C, lift, (i) => {
    const u = i / (nu - 1)
    const [A, B] = margins(u)
    const e = lipAt(u)
    const pts = []
    for (let q = 0; q <= 32; q++) pts.push(backAt(u, (1 + e) * (q / 32), A, B).p)
    return pts
  })
  const world = (u, q) => {
    const f = courseAt(C, fr, u)
    return add(add(f.c, scale(f.n, q[0])), scale(f.b, q[1]))
  }
  const trail = sleeveTrail(random)
  if (K.fine) fine = sleeveFolds(K.fine, random, pick, K.fine.widen)
  const alphaAt = (u) => 0.16 + 0.13 * (1 - smoothstep(0, 0.4, u)) - 0.04 * matter(u)
  // (G5: denser along its plies' joins and where drawn taut; thinner toward its free edges and across its wing.)
  const D = K.density
  const filled = (u) => smoothstep(0, 0.25, parted(u) / Math.max(0.3, radius(u)))
  const joinBand = (u, s) => {
    const [a, b] = joins(u)
    return filled(u) * Math.max(Math.exp(-(((s - a) / D.band) ** 2)), Math.exp(-(((s - b) / D.band) ** 2)))
  }
  const parts = []
  // Its back ply, with its lip.
  {
    const nc = K.columns ?? 140
    const P = { nu, nc, x: new Float32Array(nu * nc * 3), alpha: new Float32Array(nu * nc), edge: new Float32Array(nu * nc).fill(1), u: new Float32Array(nu * nc) }
    for (let i = 0; i < nu; i++) {
      const t = i / (nu - 1)
      for (let j = 0; j < nc; j++) {
        const u = trailU(t, trail((1 + lipAt(t)) * (j / (nc - 1))))
        const [A, B] = margins(u)
        const s = (1 + lipAt(u)) * (j / (nc - 1))
        const w = world(u, backAt(u, s, A, B).p)
        const n = j * nu + i
        P.x.set([w[0], Math.max(0.02, w[1]), w[2]], n * 3)
        P.u[n] = u
        P.alpha[n] = alphaAt(u)
        if (D) {
          const m = matter(u)
          const fromEdge = Math.min(j, nc - 1 - j) / (nc - 1)
          P.alpha[n] +=
            D.join * joinBand(u, s) +
            D.tension * 4 * m * (1 - m) * (1 - bodyShape(u, s) * filled(u)) -
            D.edge * (1 - smoothstep(0, 0.06, fromEdge)) -
            D.wing * smoothstep(1, 1.3, s)
        }
        P.edge[n] = j === 0 || j === nc - 1 || i === nu - 1 ? 0 : j === 1 || j === nc - 2 || i === nu - 2 ? 0.5 : 1
      }
    }
    parts.push(P)
  }
  // Its inner ply: a chamber in each gathering, joined to the back ply along two lines that meet at its ends.
  for (const [c0, c1] of [[gm.c - 2.4 * gm.w, gm.c + 2.4 * gm.w], [gs.c - 2.2 * gs.w, gs.c + 2.2 * gs.w]]) {
    const i0 = Math.round(clamp(c0, 0.04, 0.9) * (nu - 1))
    const i1 = Math.round(clamp(c1, 0.1, 0.95) * (nu - 1))
    const pu = i1 - i0 + 1
    const nc = 64
    const P = { nu: pu, nc, x: new Float32Array(pu * nc * 3), alpha: new Float32Array(pu * nc), edge: new Float32Array(pu * nc).fill(1), u: new Float32Array(pu * nc) }
    for (let ii = 0; ii < pu; ii++) {
      const t = (i0 + ii) / (nu - 1)
      for (let j = 0; j < nc; j++) {
        const s0 = joinA(t) + (joinB(t) - joinA(t)) * (j / (nc - 1))
        const u = Math.min(t, trailU(t, trail(s0 / (1 + lipAt(t))) - 0.02))
        const [A, B] = margins(u)
        const s = joinA(u) + (joinB(u) - joinA(u)) * (j / (nc - 1))
        const q = backAt(u, s, A, B)
        // (From its cup, not its swollen back: its own way inward.)
        // (Held just inside the back ply along its joins, so its edge does not weave through the back ply's facets.)
        const off = lopAt(u, s) + folds(u, s) * slack(u, s) + (fine ? fine(u, s) * fineAt(u, s) : 0) - parted(u) * bodyShape(u, s) - 0.012
        const w = world(u, [q.base[0] + q.n[0] * off, q.base[1] + q.n[1] * off])
        const k = j * pu + ii
        P.x.set([w[0], Math.max(0.02, w[1]), w[2]], k * 3)
        P.u[k] = u
        P.alpha[k] = 0.85 * alphaAt(u) + (D ? D.join * joinBand(u, s) : 0)
        if (ii === pu - 1 && parted(u) > 0.03) P.edge[k] = 0
      }
    }
    parts.push(P)
  }
  return { parts, C, L }
}

/** Parts of one tissue (grids, column by column) as one film. */
function partsFilm(G, origin) {
  let N = 0
  for (const p of G.parts) N += p.nu * p.nc
  const x = new Float32Array(N * 3)
  const tri = []
  let base = 0
  for (const p of G.parts) {
    x.set(p.x, base * 3)
    for (let j = 0; j + 1 < p.nc; j++) {
      for (let i = 0; i + 1 < p.nu; i++) {
        const a = base + j * p.nu + i
        const b = a + p.nu
        if ((i + j) % 2) tri.push(a, a + 1, b, a + 1, b + 1, b)
        else tri.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
    base += p.nu * p.nc
  }
  const index = new Uint32Array(tri)
  const normal = sheetNormals(x, index)
  const positions = new Float32Array(N * 3)
  const uv = new Float32Array(N * 2)
  const anchor = new Float32Array(N * 3)
  const birth = new Float32Array(N * 2)
  const look = new Float32Array(N * 4)
  const edge = new Float32Array(N)
  const sway = new Float32Array(N)
  const foot = G.C[0]
  base = 0
  for (const p of G.parts) {
    for (let j = 0; j < p.nc; j++) {
      for (let i = 0; i < p.nu; i++) {
        const k = j * p.nu + i
        const n = base + k
        const u = p.u[k]
        positions[n * 3] = x[n * 3] + origin[0]
        positions[n * 3 + 1] = x[n * 3 + 1]
        positions[n * 3 + 2] = x[n * 3 + 2] + origin[2]
        uv[n * 2] = u * G.L
        uv[n * 2 + 1] = (j / (p.nc - 1)) * 6
        anchor[n * 3] = foot[0] + origin[0]
        anchor[n * 3 + 2] = foot[2] + origin[2]
        birth[n * 2] = 0.04 + 0.62 * u
        birth[n * 2 + 1] = 0.3
        look[n * 4] = 0.5 + 0.15 * (1 - smoothstep(0, 0.4, u))
        look[n * 4 + 2] = p.alpha[k]
        edge[n] = p.edge[k]
        sway[n] = 0.3 * u * u
      }
    }
    base += p.nu * p.nc
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setAttribute('aAnchor', new THREE.BufferAttribute(anchor, 3))
  geo.setAttribute('aBirth', new THREE.BufferAttribute(birth, 2))
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4))
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1))
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1))
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/** Two films as one geometry (their attributes in the same order). */
function mergeGeometries(a, b) {
  const geo = new THREE.BufferGeometry()
  for (const name of Object.keys(a.attributes)) {
    const A = a.attributes[name]
    const B = b.attributes[name]
    const out = new Float32Array(A.array.length + B.array.length)
    out.set(A.array)
    out.set(B.array, A.array.length)
    geo.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize))
  }
  const na = a.attributes.position.count
  const ia = a.index.array
  const ib = b.index.array
  const index = new Uint32Array(ia.length + ib.length)
  index.set(ia)
  for (let k = 0; k < ib.length; k++) index[ia.length + k] = ib[k] + na
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.computeBoundingSphere()
  geo.computeBoundingBox()
  return geo
}

/**
 * Grow one of Study 28K's: 28E's 02, or B or D. (The Habitat's preview: `length`, its course this long; and
 * `centred: false`, its source at the origin, with where its course ends (`tip`) to turn it by.)
 */
export function growMorphologyGrown(genome, seed, origin = [0, 0, 0], { length = null, centred = true } = {}) {
  if (genome.key === 'open') return growMorphologyAiry(genome, seed, origin)
  const random = mulberry32(((seed * 2654435761) ^ 0x28b02) >>> 0)
  const pick = ([a, b]) => lerp(a, b, random())
  if (genome.key === 'grownG') {
    const g = length ? { ...genome, sleeve: { ...genome.sleeve, length: [length, length] } } : genome
    const G = sleeve(g, random, pick)
    let gx0 = Infinity
    let gx1 = -Infinity
    let gz0 = Infinity
    let gz1 = -Infinity
    let gtop = 0
    for (let n = 0; n < G.nu * G.nv; n++) {
      gx0 = Math.min(gx0, G.x[n * 3])
      gx1 = Math.max(gx1, G.x[n * 3])
      gz0 = Math.min(gz0, G.x[n * 3 + 2])
      gz1 = Math.max(gz1, G.x[n * 3 + 2])
      gtop = Math.max(gtop, G.x[n * 3 + 1])
    }
    const gshift = centred ? [origin[0] - (gx0 + gx1) / 2, 0, origin[2] - (gz0 + gz1) / 2] : [origin[0], 0, origin[2]]
    const end = G.C[G.C.length - 1]
    return {
      frills: null,
      membrane: sleeveFilm(G, gshift),
      structure: null,
      sheath: null,
      grown: { length: +G.L.toFixed(2), top: +gtop.toFixed(2), span: +Math.hypot(gx1 - gx0, gz1 - gz0).toFixed(2), tip: [end[0] + gshift[0], 0, end[2] + gshift[2]] },
    }
  }
  if (['grownG2', 'grownG3', 'grownG4', 'grownG5'].includes(genome.key)) {
    const field = { grownG2: 'plies', grownG3: 'wrap', grownG4: 'enclose', grownG5: 'enclose' }[genome.key]
    const g = length ? { ...genome, [field]: { ...genome[field], length: [length, length] } } : genome
    const G = { grownG2: plies, grownG3: wrapped, grownG4: enclosing, grownG5: enclosing }[genome.key](g, random, pick)
    let gx0 = Infinity
    let gx1 = -Infinity
    let gz0 = Infinity
    let gz1 = -Infinity
    let gtop = 0
    for (const p of G.parts) {
      for (let n = 0; n < p.nu * p.nc; n++) {
        gx0 = Math.min(gx0, p.x[n * 3])
        gx1 = Math.max(gx1, p.x[n * 3])
        gz0 = Math.min(gz0, p.x[n * 3 + 2])
        gz1 = Math.max(gz1, p.x[n * 3 + 2])
        gtop = Math.max(gtop, p.x[n * 3 + 1])
      }
    }
    const gshift = centred ? [origin[0] - (gx0 + gx1) / 2, 0, origin[2] - (gz0 + gz1) / 2] : [origin[0], 0, origin[2]]
    const end = G.C[G.C.length - 1]
    return {
      frills: null,
      membrane: partsFilm(G, gshift),
      structure: null,
      sheath: null,
      grown: { length: +G.L.toFixed(2), top: +gtop.toFixed(2), span: +Math.hypot(gx1 - gx0, gz1 - gz0).toFixed(2), tip: [end[0] + gshift[0], 0, end[2] + gshift[2]] },
    }
  }
  if (genome.key === 'grownE' || genome.key === 'grownF') {
    const g = length ? { ...genome, convolute: { ...genome.convolute, length: [length, length] } } : genome
    const E = convolute(g, random, pick)
    // Its younger shoot, from the same foot, turning away the other way, still mostly rolled.
    const S = g.convolute.shoot
    const away = deg(pick(S.away)) * -Math.sign(E.turn || 1)
    const shootRandom = mulberry32(((seed * 2654435761) ^ 0x28e5) >>> 0)
    const shoot = convolute(g, shootRandom, ([a, b]) => lerp(a, b, shootRandom()), { size: pick(S.scale), unroll: pick(S.unroll), heading: away })
    let ex0 = Infinity
    let ex1 = -Infinity
    let ez0 = Infinity
    let ez1 = -Infinity
    let etop = 0
    for (const sh of [E.sheet, shoot.sheet]) {
      for (let n = 0; n < sh.N; n++) {
        ex0 = Math.min(ex0, sh.x[n * 3])
        ex1 = Math.max(ex1, sh.x[n * 3])
        ez0 = Math.min(ez0, sh.x[n * 3 + 2])
        ez1 = Math.max(ez1, sh.x[n * 3 + 2])
        etop = Math.max(etop, sh.x[n * 3 + 1])
      }
    }
    const eshift = centred ? [origin[0] - (ex0 + ex1) / 2, 0, origin[2] - (ez0 + ez1) / 2] : [origin[0], 0, origin[2]]
    let f
    if (g.inflate) {
      // F: its own stream for its swelling, so its body is E's exactly.
      const irand = mulberry32(((seed * 2654435761) ^ 0x28f02) >>> 0)
      const ipick = ([a, b]) => lerp(a, b, irand())
      const T = ipick(g.inflate.thick)
      const a = inflated(E, g.inflate, T, irand, ipick, eshift)
      const b = inflated(shoot, g.inflate, T * g.inflate.shoot, irand, ipick, eshift)
      const s0 = circinateFilms(E, eshift)
      const s1 = circinateFilms(shoot, eshift)
      f = { skin: mergeGeometries(s0.skin, s1.skin), membrane: mergeGeometries(mergeGeometries(a.outer, a.inner), mergeGeometries(b.outer, b.inner)), beads: null, thickest: +a.thickest.toFixed(2) }
    } else {
      const f0 = circinateFilms(E, eshift)
      const f1 = circinateFilms(shoot, eshift)
      f = { skin: mergeGeometries(f0.skin, f1.skin), membrane: mergeGeometries(f0.membrane, f1.membrane), beads: null }
    }
    return {
      frills: f.skin,
      membrane: f.membrane,
      structure: f.beads,
      sheath: null,
      // (Its course runs along +x, its source at the origin.)
      grown: { length: +E.L1.toFixed(2), top: +etop.toFixed(2), span: +Math.hypot(ex1 - ex0, ez1 - ez0).toFixed(2), tip: [E.end[0] + eshift[0], 0, E.end[2] + eshift[2]], ...(f.thickest ? { thickest: f.thickest } : {}) },
    }
  }
  const g = length ? { ...genome, plan: { ...genome.plan, length: [length, length] } } : genome
  const grown = grownSheet(g, random, pick)
  const { fine, pl } = grown
  // Centred on where it reaches.
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  let top = 0
  for (let n = 0; n < fine.N; n++) {
    x0 = Math.min(x0, fine.x[n * 3])
    x1 = Math.max(x1, fine.x[n * 3])
    z0 = Math.min(z0, fine.x[n * 3 + 2])
    z1 = Math.max(z1, fine.x[n * 3 + 2])
    top = Math.max(top, fine.x[n * 3 + 1])
  }
  const shift = centred ? [origin[0] - (x0 + x1) / 2, 0, origin[2] - (z0 + z1) / 2] : [origin[0], 0, origin[2]]
  // Where its course ends: its middle at its young end.
  const tn = (Math.floor(fine.nv / 2) * fine.nu + fine.nu - 1) * 3
  const tip = [fine.x[tn] + shift[0], fine.x[tn + 1], fine.x[tn + 2] + shift[2]]
  const D = genome.key === 'grownD'
  const membrane = grownFilm(fine, grown.veinRows, grown.nv, shift, { veins: !D })
  const skin = grownFilm(fine, grown.veinRows, grown.nv, shift, { veins: false, skin: true })
  const structure = D ? grownStructure(grown, shift) : null
  // (D's secondary layer: drawn with the membrane, as young tissue of it.)
  const layer = grown.second ? grownFilm(grown.second, [], 2, shift, { veins: false, layer: true }) : null
  return {
    frills: layer ? mergeGeometries(skin, layer) : skin,
    membrane,
    structure,
    sheath: null,
    grown: { length: +pl.L.toFixed(2), top: +top.toFixed(2), span: +Math.hypot(x1 - x0, z1 - z0).toFixed(2), tip },
  }
}
