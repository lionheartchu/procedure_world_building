# 68. Accreted Habitat: surface to structure (`ahab3`)

*2026-12-01 · after review of doc 67 (not an improvement over `ahab`: terrazzo crust, oily silicone-like glass, separate objects, a grey palette). A visual refinement on the same mechanism, toward "a surface becoming a spatial structure". A candidate for review, not approved. Checkpoints kept unchanged: `ahab` (doc 66), `ahab2` (doc 67), `b03final`.*

**Route and controls:** `/habitat/ahab3`, with `?at=2400` (40 minutes on) or `?speed=20`.

**Kept unchanged:**
- the simulation and the consolidation record;
- the field, tiles and live response (recession, regrowth);
- doc 67's ridge-traced asymmetric sheets and site families;
- doc 67's soft crust edge.

**Code:** `accreted.kit: 3` → `lib/accretionV3.js`, `lib/accretedMaterialV3.js`.

## What changed, from the references

**Flowstone and agate → the crust:**
- Strata as relief: soft steps with slight rims and a gentle swelling where most consolidated.
- Coloured by stratum, deeper lavender below and pearl-lavender above, drifting toward ice and rose, with faint bands in its thickness.
- No grain or speckle.

**The ground rising:**
- Each sheet's base sits on a continuous mineral ridge, the crust's strata mounded along it.
- The sheet's lowest ~20 cm is that same crust, its strata running up into it and thinning into glass.

**Layered ice → the edge:** thin glass (one surface, no milky rolled lip) with a thin, defined edge at its crest.

**Seaforms → the surface:**
- Fine growth lines running diagonally along each sheet; they fade where finer than the screen can hold, to avoid shimmer.
- Broad agate-like bands.
- Its two faces tinted differently (two layers of the same glass).
- A rim that undulates a little.
- No refraction, no concentrated highlight: a broad soft sheen, light through it when backlit, blended as the residents' membranes are.

**Tagliapietra → mature sites:**
- Long, low sweeps along the deposit, tapering at both ends, besides doc 67's larger sheets and nested layers.
- Sheets no taller than their base allows, with broader crests.

**Palette:** each sheet its own: ice blue, lavender, pearl or pale pink, with champagne held low in mature sheets.

## Comparison (same seed, simulation held at 40:30, same cameras)

![ahab, ahab2, ahab3](images/ahab3-vs-ahab-ahab2-same-camera.jpg)

Review walk:
- File: `presentation/final/media/ahab3_experience_formation-walk-review_colony1_realtime.mp4`.
- Real time, 14 s, colony 1's formation, eye about 1.5 m.
- A review clip, not production footage.

## Honest state

**Better than both checkpoints:**
- the ground-to-tissue transition (the close-up);
- the crust (relief and strata, no speckle);
- the glass reads thin and lined, not oily;
- a richer palette than `ahab2`.

**Not yet resolved:**
- Many sheets still read as translucent leaves or fins.
- Colony 1's formation is busier and less legibly organised than `ahab2`'s single large shell.
- The crust covers a lot of ground from a distance.
- At a distance the glass and the residents' veils still share a transparent lavender language.

**Checked:**
- Headless (the same seed and rules): finite; no shown body within 0.55 m of a living resident below 1.2 m. The recession scan is in the report.
- Lint: no errors.
- Production build: passes.
