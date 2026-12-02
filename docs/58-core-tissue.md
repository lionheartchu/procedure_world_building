# 58. C01 tissue: why the woven Core looked thin, and two constructions for a material body

*2026-11-30 · a SPECULATIVE study, after the user's review of doc 57. Not accepted; C01 stays open; c01acc remains the working baseline.*

**Routes**, all new and all speculative. Earlier routes are unchanged (their builds are identical, checked).
- `/habitat/c01tis`: one section. c01acc4 exactly, except over the crown, where mature courses become a volumetric body of tissue.
- `/habitat/c01tis2`: the volumetric body over the whole formation, with courses braided along the island and maturity from the history.
- `/habitat/c01tis3`: the same composition and history. The tissue's thickness is held in the optics, not modelled.

**Code:**
- `lib/coreTissue.js`: a field of flattened kernels, a separable blur, surface nets, small-part removal, chunks, clusters, and the field texture.
- `lib/coreTissueMaterial.js`: the march through the body.
- `lib/armatureWoven.js` (`coreArmature.tissue`, `historyMaturity`).
- `armatureMaterial.js` `WOVEN` with `RESIDENT_OPTICS` and `THICK_OPTICS`.
- `components/Armature.jsx`.

## 1. Why the residents' membranes read better than the Core in the same frame

From `formMaterial.js` and `traceForms.js`, not from intent:

| | Residents' films | c01acc4 / c01hist (`WOVEN`) |
|---|---|---|
| Face-on opacity | 0.26 to 0.86, denser at the base, clearer toward the top | 0.03 to 0.25, nearly even, so 5 to 10 times more transparent |
| Light | Over-colour weighted by alpha; hemispheric ambient (sky above, ground below); a wet highlight (pow 28); folds from curvature | Mostly light added at the edges; little ambient or highlight |
| Result | Curvature, presence and a gradient that reads as thickness | Every edge equally bright through every other: an X-ray. Even faces read as film or plastic. |
| Geometry | A few large, strongly curved surfaces | Many overlapping thin films |

So the problem was not one number. A thin film tinted over a lavender sky cannot carry a body.

## 2. Two constructions tried, each judged on renders

![The tissue study](images/c01tis-study.jpg)

**A. A volumetric body (`c01tis`, `c01tis2`).**
- **How it is built:**
  - Where a course is mature, its tissue is a field of flattened kernels along it. Where they overlap they add, so overlapping growth becomes one shared, thicker body. Bridges form where two courses pass close.
  - Its surface is extracted with surface nets.
  - The material marches the view ray through the field, held in a 3D texture: thicker means denser, and its strata follow the field's nested levels, with soft clouds of held matter.
- **What worked:**
  - The material finally had a body: glossy, translucent lilac, with a highlight and a rim (`images/c01tis-material-glossy-bands.jpg`).
  - Strands draw together into a sheet, and the sheet thickens into a plate: one family in three stages (`images/c01tis-sheet-to-plate.jpg`).
- **What failed:**
  - Anything with a rounded, thickened section reads as a cushion, a sausage or a limb from the side or obliquely. This is the "inflation is held air, never thickened tissue" lesson again.
  - Thin plates broke into flakes at the grid's resolution.
  - Clouds read as camouflage.
  - Propagated with history-led maturity (`c01tis2`), the plates became isolated pink pads, and their openings read as eyes.
- **Cost:** 1–1.6 s to build, 3–5 million voxels.

**B. Optical thickness (`c01tis3`).**
- **How it is built:**
  - The geometry stays a crisp sheet. The shader computes the view's path through a virtual thickness (grown with maturity), with matter held at four depths along it.
  - Young parts are braided strands. Developing and mature parts are each course's own broad sheet. Its films use the residents' optics (`RESIDENT_OPTICS`).
- **What worked:** no cushions. Clean, coherent, more present than c01acc4.
- **What failed:**
  - It reads as silk or chiffon ribbons, close to the "wind" reading.
  - It has lost c01acc's abundance: the c01acc2 critique again.
  - Its clouds read as a printed pattern, so they were removed.

![Identical viewpoints: c01acc, c01acc4, c01tis3](images/c01tis-compare.jpg)

## 3. The history's part (c01tis2, c01tis3)

The categories, kept apart:

| Category | What it covers |
|---|---|
| Authored constraint | The courses: four, braided along the island at different heights, crossing at shallow angles more than once, with no single central crossing. |
| Simulation data | Every film that settled before arrival: where, how much and when (world time); and the B03 cords. |
| Procedural interpretation | Maturity along each course from the matter that settled within 2.4 m, weighted by age and smoothed along it (±2.5 m). Growth layers: as many as the separate periods of colonies' histories that left matter there. |
| Extrapolation | `years: 4`, declared. |
| Accounting | None. It reads only; nothing is moved or added. |

**What the record says:** the island's accumulation peaks near colony 4 (the oldest on the island) and along colony 7's fan, not at c01acc's crown.

## 4. Assessment

**Neither construction is ready for review as a final Core.**

**What this round established:**
- The cause of the thin, X-ray look (§1), and that matching the residents' optics fixes the X-ray but not, by itself, the accumulation.
- That modelled thickness gives a material body but reads as cushions unless its silhouette stays thin.
- That optical thickness keeps the silhouette but loses abundance.
- A working pipeline for both, and for history-led maturity and layering.

**Suggested next step (a choice of direction):** keep c01acc's abundance and cohesion as the base again, with its elements remade in the residents' optics. Concentrate optical thickness and growth layers where the record says accumulation lies. Use volumes only for small fused junctions, never as bodies seen in silhouette.

## Limitations
- `c01tis2` and `c01tis` cost 1–1.6 s to build and 3–5 million voxels of texture. Not measured for frame time.
- One seed. Static.
