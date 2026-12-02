# 59. C01 grown: the Core in the residents' own membrane grammar and film

*2026-11-30 · a SPECULATIVE study after the review of docs 57–58. Not accepted; C01 stays open; c01acc remains the working baseline.*

**Routes.** All new; earlier routes are unchanged (their builds are identical, checked).

| Route | What it is | Status |
|---|---|---|
| `/habitat/c01grow` | The candidate: courses grown as sheets by the Habitat's membrane solver, drawn in the residents' film. Maturity from c01acc's volumes. | Candidate |
| `/habitat/c01growh` | The same, its maturity read from the pre-arrival record. | Procedural variant |
| `/habitat/c01web`, `/habitat/c01fib`, `/habitat/c01min` | The other constructions tried this round. | Research, not candidates |

**Code:**
- `lib/armatureGrown.js` (`kind: 'grown'`): built at load in about 0.25 s.
- It reuses `lib/sheetSolver.js` (Study 28B–28K) unchanged.
- `Habitat.jsx` draws its sheets with the existing `Formation` component: the residents' film (`formMaterial`), as the Habitat's grown 02 landmarks are drawn.
- Research builders: `lib/armatureSails.js`, `lib/armatureMinimal.js`.
- `armatureMaterial.js`: an optional `aCurv` attribute, the curvature computed per vertex. Without it, nothing changes.

## 1. Retrospective (from the source and isolated renders)

![c01acc, its parts isolated](images/c01acc-components.jpg)

*c01acc with all its parts, then only its membranes and domes, only its laminae, only its pendants and threads.*

**What makes c01acc full.** Its laminae: about 1,100 translucent fans distributed through its volumes at every depth, so the eye sees into an accumulation.
- Its membranes alone are thin parallel strips.
- Its pendants alone read as rain.

**What makes it low-fidelity.** All of its richness comes from one small, repeated unit, drawn as one milky film. There is nothing at the intermediate scale.

**What made the later candidates thin:**
- **c01acc4, c01hist, c01tis.** Each historical or authored course became one visible ribbon or plate. The hypothesis in the brief is confirmed: the trajectory constrained the morphology.
- **The material.** The residents' films are 5–10 times more opaque face on, with a gradient, hemispheric light and a wet highlight (doc 58 §1). My approximations of their optics never reached their quality.

**What c01arm had.** Broad, banked, lipped bands with real thickness cues, crossing at different heights: sculptural, but limbs.

**The decisive finding.** The Habitat already contains a membrane-growth system (`sheetSolver`: position-based dynamics, growth as rest lengths lengthening, pins, lift, self-contact) and a film material. Together they make its best forms (the 02 landmarks, the residents). Neither had been used for the Core.

## 2. Constructions tried this round

![Approaches, identical views](images/c01grow-approaches.jpg)

1. **Webs** (`c01web`). c01acc's volumes filled at every depth with saddle-shaped webs spanning between two curved edges. Fullness returns, but it reads as broken glass and shards.
2. **Tissue between fibres** (`c01fib`). Long fibres in each volume, with tissue spanning between neighbouring ones. The fibres run close everywhere, so each volume became one long tube.
3. **A minimal surface** (`c01min`). A gyroid's zero set in each volume's own coordinates, flattened and warped: the bicontinuous phase concentrated lipid membranes take. It is continuous and interwoven, with openings, but reads as lace or Swiss cheese.
4. **Grown** (`c01grow`, chosen). Each course is a sheet grown by `sheetSolver` and drawn in the residents' film. This was the first result whose material and sculpture belong to the Habitat.

## 3. The grown construction

1. **Courses.** Four sheets braided along the island at different heights (about 2.5–4.4 m). They cross at shallow angles more than once, with no single central crossing.
   - Each is laid out cambered and banked, broader where mature.
   - Where one meets the ground, its source lies along the ground before it rises, as the residents' frills do.
2. **Held and grown.**
   - **Holds:** pinned at its source and at a few points along its middle, where older tissue carries it. It is nearly weightless (the air holds it), and its course is remembered along its middle.
   - **Growth (where mature only):** its tissue lengthens, and its margins widen more than its middle, so it buckles into broad saddles and folds. A growth centre swells it where it is most mature.
   - **Self-contact:** its folds lie over one another instead of passing through.
3. **Generations, where mature.** Newer tissue grows out of a margin and curls back under it (the 02 landmark's second layer). Old parts are doubled (a second skin). Where two courses' margins pass close, a bridge spans between them (held at both, slack, so it sags into a saddle).
4. **Film.** As the residents':
   - dense where old (alpha 0.13 → 0.47 with maturity), clear and open where young;
   - free edges lit, uv in metres;
   - drawn by the residents' own shader: rim light, folds holding light, layered additive light.

![How the grown construction developed](images/c01grow-passes.jpg)

| Pass | What changed | What it read as |
|---|---|---|
| 1 | First growth | It billowed up: a ghost |
| 3 | Calmer, larger folds | Elegant, but scarves |
| 4 | Plus generations and bridges | Crumpled cellophane |
| 5 | Very broad | Flat dull bedsheets |
| 7 | Buckling only where mature | Still a heap at the crown |
| Final (9) | Coarser solve, calmer buckles, larger newer layers curling under, a lower crown | See §5 |

## 4. History: what is genuine, interpreted, authored or extrapolated (`c01growh`)

| Category | In c01growh |
|---|---|
| Simulation data (read only) | Every film that settled before arrival: where, how much, when (`readRecord`, doc 57) |
| Procedural interpretation | Maturity along each course: matter that settled within 2.6 m, weighted by age, normalised, smoothed ±2.5 m. It decides where the sheet grows (buckles, swells), where it is doubled, and where newer layers and bridges form |
| Authored | The courses (their plan, heights and crossings), as c01acc's volumes were |
| Extrapolation | ×4 (`years`), declared |
| Material accounting | None. Nothing is moved or added; A02 draws the residue, the ledger holds it |

**The record moves the formation's maturity away from c01acc's crown:**
- most toward colony 4 and colony 7's south-east fan;
- the middle more open, with two accumulations joined by sweeping surfaces.

## 5. Review (identical viewpoints, the same seed and time)

![c01acc | c01grow | c01growh](images/c01grow-compare.jpg)

**Clips** (`presentation/final/media/`, c01acc's walk path):
- `c01grow_experience_beneath-grown-canopy_realtime`
- `c01grow_compare_c01acc-same-walk_realtime`

**Better than c01acc and the later candidates:**
- The material is the Habitat's own: luminous, glassy, with rims and folds holding light. It is no longer an X-ray, plastic or milky.
- The forms are large, continuous and sculptural, with saddles, crossings at different depths, and newer tissue curling under older.
- From beneath (partly beneath, south) it is the closest yet to reference 03.
- From high above it relates to the island and colonies as one formation.

**Weak (honest):**
- It has lost c01acc's fine-grained abundance: few small elements, so close up it is broad glass folds, not accumulated texture.
- From some sides the crown reads as a figure: a billowing ghost (south-west) or a bird-like head (east).
- Where a course comes down (by colony 7), it can hang like a drape or curtain.
- Fabric-like at times (silk, drapery) rather than grown tissue.
- `c01growh` is more open and more distributed (two accumulations), with less of a single landmark.

**Frame time:** 16.5 ms median (c01acc 16.0, the same session, 60 Hz capped).

## Limitations
- One seed. The courses are authored. Static, built once at load.
- The residents' film is drawn per sheet (22 meshes), unsorted within a sheet; the film's additive light makes order matter little.
