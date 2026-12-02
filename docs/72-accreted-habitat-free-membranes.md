# 72. Accreted Habitat: free membranes (`ahab7`)

*2026-12-01 · ahab6's direction (doc 71) continued, independent of the video edit. The residents' membranes are freed
from the sails' sizes, facings and uniform shells, then developed as accreted matter. Several arrangements were tried
at two representative sites, the most promising was iterated, and only then was it applied across the world. A
candidate for review, not approved. Checkpoints kept unchanged: `ahab`, `ahab4`, `ahab5`, `ahab6`, `b03final`.*

**Routes:**
- `/habitat/ahab7` (across the world), with `?at=2400`.
- The exploration routes stay available: `ahab7a`–`ahab7j`, at the two trial sites only, ahab5 elsewhere.

**Code:** `accreted.kit: 7` → `lib/accretionV7.js` and `lib/accretedMaterialV7.js`, copies of kit 6's files.
- The record, field, thresholds, tiles, growth, recession and regrowth are as before.
- Every new choice is a route parameter: `mv`, `trial`, `maxTopM` and the `mv*` / `floor` / `opal` / `rootLook`
  keys, documented in `lib/habitat.js` at `SPACES.ahab7a`–`ahab7j`.

## What a body is now

**Geometry.** The residents' own membrane surface (`buildBlooms`, unchanged), in its own proportions, at a size and
facing chosen freely from the record:
- **Young bodies** (rising): low frills of two crests, wider than tall.
- **Mature places** (collective): a leading membrane (1.3–2 m) only where the record is most mature (≥ 0.85).
  A family of two to four smaller ones stands at its foot, turned with it and growing with its place, as a resident
  colony's veils stand round its anchor. Elsewhere, one medium membrane per tile.
- **Proportions:** no body wider than a resident is for its height (×1.05). Broad faces are more cupped.
- **Crests:** single crests keep the residents' slow rise and steep fall (no rounded ends). Frills of several crests
  taper into the ground.

**Material thickness:**
- a dense mineral root band of a set height (18–30 cm; under half that when young);
- glass a few millimetres thick through the body;
- thicker along its crests (veins).

**Colour and optics:**
- **Family:** each body has its own (ice blue, glacial pearl, lavender, rose), turning toward the next at its free
  edge.
- **Thin parts:** a restrained shift between the two with the angle.
- **Root:** the crust's tone toward pearl, and champagne where mature (live).
- **Opal by maturity:** young tissue is clear glass; a mature body becomes milky opal with a soft inner scattering.

## The exploration (colony 1's formation, same camera, simulation held at 40:30)

![The exploration](images/ahab7-exploration-colony1.jpg)

| Pass | Change | Read |
|---|---|---|
| a | free veils | the residents' elegance, but simply more residents |
| b | laminae of one body | nested shields |
| c | a whorl round the most mature place | large arching veils, chaotic |
| d | the veils with roots of a set height, glass rather than film, crests turning over | little visible change |
| e | leaders with families; opal glass | more matter, still no hierarchy |
| f | no rounded single crests; leaders only where most mature | better at colony 1; fins at the rising site |
| g | young bodies as frills | cut ends |
| h | young tissue peeling from the ground | pillows; **rejected** |
| i | clear young tissue, opal as it matures; frills tapering into the ground | no fins or pillows |
| j | taller leaders over their families, softer roots | clear hierarchy at colony 1: **the one taken across the world** |

**Across the world:**
- **First pass:** broad faces seen front-on lay flat as plates, and a body near a viewpoint read as a glossy banana.
- **Second pass** (`ahab7`): widths capped at the residents' proportion and faces cupped. The plates are gone.

## Comparison (same seed, simulation held at 40:30, same cameras)

![ahab5 and ahab7](images/ahab7-vs-ahab5-same-camera.jpg)

**Review walk:**
- **File:** `presentation/final/media/ahab7_experience_rising-to-mature-walk-review_colony1_realtime.mp4`.
- **Path:** from the rising site to colony 1's formation, real time, world 40:31 → 40:51. A little north of ahab5's
  walk, clear of a body there.

## Honest assessment

**Better than ahab5:**
- **The close-up:** a large frill of several crests turning over like a breaking wave, the nearest any candidate has
  come to the reference boards' gesture.
- **Colony 1 (NE) and toward colonies 12 and 9:** tall arching sheets with a hierarchy; leaders over families instead
  of crowds of similar sails.
- **Colour and identity:** clear young tissue, pastel opal mature bodies (ice, rose, pearl), mineral roots.
- **No petals, scoops, semicircular shells, tubes or feathers** in the views compared.

**Not better, or worse:**
- **Rising site:** its young frills read as crumpled translucent tissue. Elegant they are not.
- **Bodies near the visitor:** a large body growing about a metre from the rising-site camera fills its foreground.
  As bodies are free in size, some will stand close to where visitors walk.
- **Colony 1 from the ESE:** still crowded, with milky sheets that read as shields.
- **At a distance:** the formations remain close to the residents' own language; colonies of veils, not a separate
  material.

**Recommendation:** ahab7 is the strongest result of this direction. It is a real local improvement at the mature
sites and close up, and roughly level elsewhere, but not a decisive step everywhere. Choose ahab7 or ahab5 per your
review of the board and the walk.

## Checked

| Check | Result |
|---|---|
| Entering `?at=2400` | as before: pre-arrival run 10.5 s (every route), scene mount about 1.6 s, arrival about 61 s |
| First 6 s inside | median 8.9 ms, p95 11.2 ms, max 15.1 ms (ahab5: 8.9 / 11.1 / 14.1) |
| Simulation | unchanged: at 40:30, 37 residents, Σneed 12.04322, Σuptake 18.238043, Σtile maxima 150.655012, equal to ahab4's and ahab5's |
| Lint | no errors |
| Build | passes |

**Caught along the way:** a backtick inside a GLSL comment closed the shader's template string. The dev server
refused the module; lint did not report it. The build is now checked after each change.
