# 67. Accreted Habitat: refined candidate (`ahab2`)

*2026-12-01 · after review of doc 66. A focused refinement of morphology and material on the same mechanism. A candidate for review, not approved; `ahab` and `b03final` are kept unchanged as checkpoints. SPECULATIVE as a form; read only.*

**Routes:**
- `/habitat/ahab2` (the candidate);
- `/habitat/ahab` (doc 66, unchanged: same code path, its kit untouched);
- `/habitat/b03final` (the baseline, no formations).

**Review controls:**
- `?at=2400` arrives 40 minutes on;
- `?speed=20` runs the simulation faster.

**Kept unchanged:**
- the A/B ecology and the lifecycles' consolidation record;
- the field (maturity, calibration, thresholds) and the tiles grown when each place reaches a state;
- live growth, warmth, and recession and regrowth.

**What changed** (`accreted.kit: 2` → `lib/accretionV2.js`, `lib/accretedMaterialV2.js`):

| | `ahab` (doc 66) | `ahab2` |
|---|---|---|
| Sheet construction | Sails on a straight base; a single bump profile; independent bodies | **Each base traced along the deposit's actual ridge**: it curves as the deposit does, and its height along the base follows the record there (taller where more consolidated). The curl is strongest where it is tallest; one or two soft folds within the sheet |
| Mature sites | More separate bodies (waves, scoops, sprouts) | **Organised round older sheets**: a larger sheet behind or before the oldest; one or two **layers nested before its face**, each lower and sharing its curve; one continuing along the ridge; smaller folds peeling from its face. A site is one family (they may stand close and layered; others may not) |
| Scale | ≤ about 1 m | Proportionate to the site's record: at the most consolidated (colony 1, colony 12) a sheet of 1.5–1.9 m. Crests never fold flat (no slugs), and no sheet is taller than its base allows (no tents) |
| Glass | A custom shader: saturated blue-violet, plastic | **Physical transmission**: it bends and tints what is actually behind it. It is thin and clear through the middle, denser and a little milky in its lip, which carries a soft line of light. The palette is pale pearl, ice blue, lavender and pale pink. A faint thin-film pearl; reflections of a soft lavender sky. Champagne is held live in a mature body's lower part |
| Skin | A smooth crust; saturated violet; outlined edge | **A low-chroma mineral crust**: grain (small-scale relief and speckle), swellings where most consolidated, fine strata only on its flanks, a restrained nacre and glints. It takes the ground's tone where thin, and its edge resolves by coverage (multisampled), with no outline |

## Comparison (same seed, simulation held at 40:30, same cameras at eye height)

![ahab and ahab2](images/ahab2-vs-ahab-same-camera.jpg)

- **Rising site and colony 1's mature formation (two views):** the formation reads as one layered body of clear glass rising from a crust, not as scattered blue tongues on a purple coat.
- **Colony 9:** sparser than in `ahab`.

## Checked

- **Headless (the same seed and rules):**
  - finite;
  - no shown body within 0.55 m of a living resident below 1.2 m;
  - recession and regrowth kept: colony 1's formation 18 bodies shown at 50–70 min, 9 at 80–100 min (its residents take the deposit), 14 by 2 h;
  - whole world 172 at 40 min, 221 at 60, 218 at 2 h.
- **Live page (`ahab2`, 40 min, colony 1's view):** median frame 13.4 ms, p90 14.7, max 16.1. The transmission pass adds about 4 ms over `ahab`. Measured with the simulation paused.
- **Lint:** no errors (the component's warnings are the existing immutability pattern).
- **Production build:** passes.

## Limitations

- Close to the camera, a few sheets still read as soft rounded petals or bowls.
- The crust's grain can read as terrazzo up close.
- The `ahab2` grammar shows less at colony 9.
- The resident veils and the glass share a transparent language at a distance.
- Not recorded: no new footage until the direction is approved; the clips of doc 66 show `ahab`.
