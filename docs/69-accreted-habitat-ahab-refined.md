# 69. Accreted Habitat: ahab refined (`ahab4`), and entering it reliably

*2026-12-01 · after review of docs 67–68: `ahab` (doc 66) chosen as the visual foundation. A modest refinement of ahab itself, not a new morphology system. A candidate for review, not approved. Checkpoints kept unchanged: `ahab`, `ahab2`, `ahab3`, `b03final`.*

**Route and controls:** `/habitat/ahab4`, with `?at=2400` (40 minutes on) or `?speed=20`.

**Code:** `accreted.kit: 4` → `lib/accretionV4.js` and `lib/accretedMaterialV4.js`, copies of doc 66's files (which are untouched). The record, field, tiles, live response, recession and regrowth are as doc 66.

## What changed (modest, all from ahab)

**Arrangement and proportion: fewer petal-like clusters.**
- Companions now continue along the deposit beyond an older sail's ends. Before, they turned 20–60° from it, fanning round a point.
- Nested copies are rarer (about one in three) and lower and longer.
- Small sails from older crests are rare.
- Scoops are less cupped.
- A long low sail (1.7–2.4 m along the deposit) gives lateral extension.
- Lips are thinner on low sails (no tubes lying on the ground).

**Glass: less plastic, softer.**
- The same volumetric bodies and shader, with a softer palette (ice, periwinkle, lavender, pink, all lower in chroma).
- Less light on its surface and more through it.
- A softer highlight; quieter reflections.
- Denser toward its base.
- Its lowest part takes the crust's tone and density, so it rises out of the ground.
- No refraction, no thin striped surfaces.

**Crust: integration with the terrain.**
- Lower in chroma and nearer the ground's own tone, which it takes where thin.
- Its edge is resolved by coverage: no outline, no hard cut.
- No raised lip at its outer edge.
- Its inner step is wide and soft: the narrow steps drew jagged contour lines on the mesh.
- A gentle swelling where most consolidated.
- Rarer glints.
- Collars are a smooth, wider ridge that lifts the crust into each sail. They add height without forcing strata, which on their narrow flanks stair-stepped.

## Comparison (same seed, simulation held at 40:30, same cameras)

![ahab and ahab4](images/ahab4-vs-ahab-same-camera.jpg)

Review walk:
- File: `presentation/final/media/ahab4_experience_formation-walk-review_colony1_realtime.mp4`.
- Real time, 14 s, colony 1's formation, eye about 1.5 m.
- A review clip, not production footage.

## Entering reliably: the bottleneck, measured

**Where the time goes** (headless, the same code; the page is slower):

| Stage | Cost |
|---|---|
| The pre-arrival run (every Habitat route) | 4.5–4.7 s |
| **`?at=2400`: 24 000 steps × 13 lifecycles, synchronous** | **≈ 23–24 s** (the consolidation record adds 1.4 s of it) |
| The formations' first build | 245 crust tiles at once, 0.4–0.5 s |
| Crust updates with doc 68's curved collars | 1.2 ms per tile, about 7 ms a frame (doc 66's straight collars: 0.17 ms) |

In Chrome, the `?at=2400` block lasted about 25–40 s on a single task. That is what raised "Page Unresponsive", on `ahab` as on `ahab3`.

**Fixes:**
- **`?at=` (Accreted spaces only):** the same world steps in slices of about 40 ms. A small "Arriving … %" line shows its progress, and the scene is mounted only when it has arrived. The simulation is identical, with the same steps in the same order; nothing reads the lifecycles before the scene for these spaces.
- **`ahab4`:** its crust tiles are built a few a frame, about 3 ms; it keeps doc 66's cheap straight collars.

**Measured in the page** (`/habitat/ahab4?at=2400`):
- the page answered throughout;
- the only blocks over 0.3 s were the existing pre-arrival run at load (about 11 s, on every Habitat route) and the scene's own mount (about 2.4 s), with occasional 0.6–1.2 s pauses;
- arrival after about 50 s;
- the first 6 s inside: median frame 9.4 ms, p95 11.1 ms, max 15.5 ms.

**Not changed:** the pre-arrival run at load. It is shared by every Habitat route and is about 11 s here.

## Checked

- **Headless (the same seed and rules), arrival to 2 h:** finite; no shown body within 0.55 m of a living resident below 1.2 m. The recession scan is in the report.
- **Lint:** no errors.
- **Production build:** passes.

## Limitations

- A few sails close to the camera still read as soft rounded lobes.
- A long low sail seen from above can still read as a tube lying down.
- The formations stay modest in scale beside the residents' veils.
