# 70. Accreted Habitat: final polish (`ahab5`)

*2026-12-01 · one bounded pass on `ahab4` (doc 69): morphology, material and colour, residual skin. A candidate for
review, not approved. Checkpoints kept unchanged: `ahab`, `ahab2`, `ahab3`, `ahab4`, `b03final`.*

**Route and controls:** `/habitat/ahab5`, with `?at=2400` (40 minutes on) or `?speed=20`.

**Code:** `accreted.kit: 5` → `lib/accretionV5.js` and `lib/accretedMaterialV5.js`. Both are copies of kit 4's files,
which are untouched. `AccretedHabitat.jsx` builds kit 5 as it builds kit 4, including the queued crust. For kit 5 only,
it also passes each body's generation to the glass (`uBody.w`).

**Unchanged:**
- the simulation and the consolidation record;
- the field, tiles and thresholds;
- the live rise, recession and regrowth;
- the `?at=` slicing.

**The review's screenshots** (#244–#247) were visible:
- two of `/habitat/ahab4?at=2400` (40:21, 40:41);
- two frames of the review walks.

They show crowds of half-disc sails, glossy rounded covers, low sails reading as tubes, and broad, dark, opaque crust
patches.

## What changed

**Morphology.** The same sail generator (`sailMesh`, `makeSail`, `growTile`), with different proportions and draws:
- Crest profiles are asymmetric. The peak sits toward one end (0.6–0.8 of the base), rising gradually and falling with a
  rounded shoulder. Before, scoops and long sails were symmetric arcs: half-discs seen face-on.
- The curl is concentrated at the peak (height to the power 2.2–3.4, not 1.4), so a crest turns over where it is
  highest instead of rolling along its whole edge.
- No sail is taller than 0.6 × its base length (hooks aside); taller ones stood up as feathers or fins.
- Inclination varies more (60–86°), as does the twist along the length (lean ±0.75).
- The root is thicker (1.8–2.4 × the body's thickness) and the lip thinner, thinning faster away from the peak. Low
  sails no longer carry a rolled tube.
- Far fewer broad scoops:
  - the first generation is waves 80 %, scoops 6 %, long sails 14 % (was 72 / 16 / 12);
  - companions are 8 % scoops (was 25 %);
  - nested sails never copy a scoop.
  - At 40:30, scoops number 5 of 188 bodies (ahab4: 23 of 197; ahab: 80 of 333).
- Long sails stand a little taller and more upright.

**Material and colour** (the glass):
- Each body has a colour family of its own (its existing `hue`): ice blue, glacial pearl, lavender or a subtle rose.
  It is cooler and clearer toward the free edge.
- A mature body (generation 2 or later, or warm with its place's record now) is pearl-milky and slightly denser. Its
  thicker, older lower part holds champagne to honey, live: it cools again as the record recedes. The warmth stays in
  the body's depth, not on lines or edges.
- The scene's ambient and light reach the glass less saturated, so the body's own colour reads rather than the
  world's blue-purple. A faint scattered glow of its own colour shows where it is thin.
- The highlights are broad and soft (was a sharp highlight and a bright sky band); the edges are quieter. The lip is
  no denser than the body.
- No refraction, no thin striped surfaces.

**Residual skin** (modest):
- The crust is lower in chroma.
- Where it is only moderately thick it lets the ground through (coverage alpha 0.6 → 0.96 with thickness); mounds
  and collars stay nearly opaque.
- The edge ramp is wider and softer.
- The even plate is thinner, its relief now in local lumps where the crust is most consolidated (the existing noise
  field, no new pattern).
- No speckle, no outline, no new ground system.

## Comparison (same seed, simulation held at 40:30, same cameras)

![ahab, ahab4, ahab5](images/ahab5-vs-ahab4-vs-ahab-same-camera.jpg)

The cameras are the doc 69 board's:
- rising site;
- colony 1's formation from the NE and from the ESE;
- the ground-to-tissue close-up;
- a full-resolution crop.

All three were captured in this session from the same 1920 × 1080 canvas.

Review walk:
- File: `presentation/final/media/ahab5_experience_rising-to-mature-walk-review_colony1_realtime.mp4`.
- From the rising site west along the north side of colony 1's formation, turning to it.
- Real time, world 40:09 → 40:29, eye 1.5 m; frame-stepped at 30 fps, 1920 × 1080.
- A review clip, not production footage.

## Honest assessment: a partial improvement, not a clear one

**Better than ahab4:**
- **The mature formation (colony 1, both views):** ahab4's large rounded dome and its glossy blue lobes are gone. The
  crests are more differentiated, and the highlights are soft.
- **Colour:** visible at walking distance (pearl, ice blue, a rose long sail) where ahab4 was uniformly blue-lavender.
- **Crust:** quieter. Less broad opaque purple, with the ground's grain showing through and softer edges.
- **Low sails:** no longer rolled tubes at the close-up.

**Not better, or worse:**
- **Rising site:** its bodies now read as curled leaves or feathers, mostly sails seen end-on (their curved section).
  ahab4's were pointed petals. The proportion cap does not change that read.
- **Near-camera sails:** a large sail close to the camera, against the light, reads milkier and paler than in ahab4
  (the close-up's upper left).
- **At a distance:** the palette is still mostly lavender. The colour families show only within a few metres.
- **A few rounded bodies remain:** waves seen face-on with a rounded top.

**Recommendation:**
- If a single candidate is needed now, ahab5 is marginally preferable for the mature formation and the crust, and
  ahab4 for the rising sites.
- Neither is a decisive step. Given the deadline, presenting Accreted Habitat as a research prototype (the mechanism,
  the record-driven growth, recession and regrowth) is the honest framing.

## Verification

**Entering** (`?at=2400`, measured in the page with a long-task observer):

| Route | Pre-arrival run | Other blocks | Arrival |
|---|---|---|---|
| ahab5 (three loads) | 9.7–10.6 s, as on every Habitat route | scene mount ~1.55 s; pauses 0.5–1.0 s | about 60 s |
| ahab4 | 10.8 s | the same pattern | 59.9 s |
| ahab | 10.4 s | the same pattern | 45.1 s |

The page answered throughout.

**Running** (the first 6 s inside):

| Route | Median frame | p95 | Max |
|---|---|---|---|
| ahab5 | 8.8–9.1 ms | 11.1–11.2 ms | 15.9–16.7 ms |
| ahab4 | 8.3 ms | 10.9 ms | 16.1 ms |
| ahab | 8.4 ms | 11.0 ms | 14.8 ms |

**The simulation is unchanged.** At 40:30, every route has 37 residents, with Σneed 12.04322 and the same two
fingerprint pairs:

| Fingerprint (Σuptake / Σtile maxima) | Loads |
|---|---|
| 18.238043 / 150.655012 | ahab4; ahab5's third load |
| 18.238207 / 150.659658 | ahab; ahab5's second load |

Two page loads of the same code differ by about 1e-5 (as found since E03). Within that, the record and field are the
same whichever kit draws them.

**Lint:** no errors. The warnings in `AccretedHabitat.jsx` are the existing immutability warnings.

**Production build:** passes.

## Limitations

- **End-on sails** read as leaves; a sheet grammar viewed along its base always will.
- **Colour** variety holds at walking distance, not across the island.
- **Backlit sails** near the camera whiten.
- **Champagne:** used only in mature bodies' depth. The project reserves warm accents for real exchange; this warmth
  is a body's age, live with its place's record, not transported matter.
