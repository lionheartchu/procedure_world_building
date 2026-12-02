# 63. C01: readability, a rhythm of development, and an extended composition

*2026-11-30 · a SPECULATIVE study, after the review of doc 62. Not accepted; C01 stays open.*
- **c01col** is the provisional working visual baseline (the user's decision).
- **c01accr** is the benchmark for fullness and material presence.

**Routes.** All new. c01col, c01colh, c01accr, c01accrh, c01vol, c01volh and c01grow build identically (checked).

| Route | What it is | Status |
|---|---|---|
| `/habitat/c01colr` | c01col's geometry exactly, drawn for its hierarchy | Diagnostic |
| `/habitat/c01colf` | c01col refined: a rhythm of development, the same optics | Candidate |
| `/habitat/c01colx` | Extended over the record's two accumulations, bodies spread | Intermediate, kept |
| `/habitat/c01colxg` | The same, with long clear gestures between and beyond the regions | Candidate |

**Code.** All opt-in in `lib/armatureGrown.js` `collective`:
- `split`, `optics`, `rim`, `extOptics`, `extRim`;
- `bankMature`, `twistMature`;
- `spread`;
- `fromSeed`;
- `reach`, `spanMax`, `extTip`;
- `develop` (aBirth, aAnchor).

Generations take `optics` too.

## 1. Diagnosis: morphology or rendering?

![c01col, the same geometry in clay, a neutral translucent material and the current film](images/c01colr-three-materials.jpg)

**Clay (opaque, matte), morphology alone:**
- the body sheets are legible plates, but many are near-horizontal and of one size, stacked;
- from overhead and close, they overlap in projection;
- the small generations read as a cloud of chips around them.

**Neutral translucent (plain blending).** The stack fuses into one grey mass: equal-alpha surfaces lose their boundaries.

**The current film.** Three concrete optical causes, read from the code:
1. **Draw order.** The body was one merged mesh, so its sheets were composited in the order they grew, a far sheet over a near one as often as not.
2. **Uniform rims.** Every sheet had the same 0.35 m lit rim, so the layers inside a developed region were each outlined equally.
3. **Inverted density.** The residents' film made mature sheets paler, so the more developed a region, the whiter and flatter it read.

**Answer to the four questions in the brief.** The problem is mainly:
- similar orientations and sizes with heavy local overlap (morphology);
- compounded by draw order, uniform rims and inverted density (optics).

Neither alone.

![The same geometry: c01col's film (left), c01colr's (right)](images/c01colr-same-geometry-optics.jpg)

**c01colr changes only the optics:**
- each sheet is its own mesh (three.js sorts them far to near);
- dense and deep where mature (alpha 0.24 → 0.62, the tone toward the film's mid lavender), clear where young;
- a 0.42 m rim on young sheets, a 0.1 m lip on mature ones;
- the extensions clearer, with a broad rim.

Inner layers become distinguishable at depth (in the measured crop, contrast +8%, the mean 3% darker, no mud). A modest gain on its own: the rest is geometry.

## 2. A rhythm of development (`c01colf`)

![c01col | c01colf, in clay and in film](images/c01colf-clay-and-film.jpg)

On c01col's composition and courses:
- **Young sheets** stay long, broad and calm (5.6 m, the course's own lie).
- **Mature sheets** are smaller (2.8 × 2.1 m), turn up to 2.6× further from the course and twist more, so a developed region holds differently oriented surfaces at different depths.
- **Rolled margins:** up to 60% of the most mature sheets roll a margin under (10 rolls).
- **Secondary generation:** half grows on from a sheet's margin as a smaller, gently curving shingle.
- **Fine generation:** stays between the layers.

**Rejected on the way.** Fine growth along the margins read as a fringe of beads in clay: "clusters of small objects".

## 3. An extended composition from the record (`c01colx` → `c01colxg`)

![Plan and side: c01col | c01colx | c01colxg](images/c01colxg-plan.png)

**The record** (b03final's 900 s, read only) has two uneven accumulations:
- by colonies 4 and 5 (the strongest);
- over colony 7's south-east fan.

Nothing settled in the island's middle.

**Construction.** c01colf's sheets and optics on c01col's courses, plus one crossing course at each accumulation (authored), so each develops where gestures cross, as reference 01's mature region does.
- **Bodies:** each course forms bodies only where it is mature. Growth starts where a body matured first (`fromSeed`) and extends both ways. Growth spreads along the course from mature places (`spread`, decaying over 2.5 m), so a body grows on into young stretches.
- **Young reaches and joins:** a young reach goes up to 8 m beyond a body, and two bodies are joined by one clear sheet across up to 10 m.
- **The interval:** the middle stays quieter, crossed by a few clear sheets.

| Pass | What changed | What it read as |
|---|---|---|
| 1–2 | Bodies only where the record is mature | Sparse, fragmented, two clusters |
| 3–4 | A crossing course at each accumulation; growth spreads 5 m | Two fuller regions |
| 5–6 | c01colf's sheets and optics; fewer rolls | A layered extended body; the west a cushion from the south-west |
| 7 (`c01colx`) | Fewer strands where four courses meet | Crossing sheets, one extended body; but an elongated cloud bank from the south: lost c01col's long gestures |
| 8 (`c01colxg`) | Spread 2.5 m, reach 8 m, joins up to 10 m | Long clear sheets emerge from and join two developed regions at different depths |

![c01col | c01colx | c01colxg at the ground](images/c01colxg-extended-views.jpg)

## 4. Development order: one build, revealed in order

**Each sheet is born** when its place became mature enough in the record: the earliest moment at which the matter settled there by then (its age counted to then), spread as the construction spreads it, reached the threshold.
- Nothing is born before what it grew out of (ordered, +0.03 per sheet along a strand).
- The order is written into the existing film attributes (`aBirth`, `aAnchor`) and revealed by the film's own uGrowth.
- **The whole build is rescaled** so that everything has grown by arrival (`devScale`, 0.82). An earlier version left late sheets ungrown at arrival; fixed.

![c01colxg: one build revealed in its development order](images/c01colxg-development-stages.jpg)

**The order:**
1. growth begins by colonies 4 and 5 (about 570–660 s of 900);
2. it extends along the courses;
3. colony 7's fan matures later (about 810 s);
4. last, the clear sheets join and leave the two regions.

**What this is, and is not.** It is the order of one build: the same rules, the same seed, sheets appearing at their final form. It is not re-solved growth, and not a set of independent reconstructions.

**For contrast: an independent reconstruction.** The same rules applied to a separate 1800 s record (headless): 81 body sheets against 75, generations 43 / 76 against 35 / 65. That is a different world, not a later stage of this one.

| Category | In c01colx, c01colxg |
|---|---|
| Authored | The courses (c01col's and two crossings); thresholds, spread, reach |
| Simulation data (read only) | Every film settled before arrival: where, how much, when |
| Procedural interpretation | Maturity by how long matter has lain against a fixed calibration (as c01volh); bodies where mature, spreading along courses; the development order |
| Extrapolation | ×4, declared |
| Material accounting | None. Nothing is moved or added |

## 5. Review

![c01acc | c01accr | c01col | c01colf | c01colxg, identical viewpoints](images/c01colxg-compare.jpg)

**Clips** (`presentation/final/media/`, the same walk path and simulation time as the c01acc, c01accr and c01col walks):
- `c01colf_experience_beneath-rhythm-of-development_realtime`
- `c01colxg_experience_beneath-extended-gestures_realtime`
- `c01colxg_compare_c01col-c01colf-same-walk_realtime` (three side by side)
- `c01colxg_technical_development-order_stills` (TECHNICAL, the order of one build)

![The same walk](images/c01colxg-walk-frames.jpg)

**c01colf against c01col**
- *Better:*
  - From beneath and alongside, individual curved surfaces can be told apart at different depths.
  - The developed interior is deeper; fewer inner outlines; no fringe of small objects.
- *Weak:*
  - The same composition and the same compact silhouette.
  - The south-east descent still partly reads as a curtain from beneath (walk 18–23 s).

**c01colxg against c01col**
- *Better:*
  - A landscape-scale distribution: two unevenly developed regions where matter accumulated, a quieter interval, long clear sheets crossing at different depths.
  - Beneath the west region, broad curving surfaces overhead with accumulation between them (reference 02's experience).
- *Weak:*
  - Less of a single recognisable gesture than c01col's sweeping crown.
  - From the elevated east, a young reach comes close to the viewpoint.
  - The developed regions still read partly as layered clouds from a distance.
  - Still no gain in height (about 5.5 m).

## 6. Checked

- **Headless:** no film below 1.2 m within 0.7 m of a foot, none low over a join, nothing non-finite (all four routes).
- **Lint and build:** `armatureGrown.js` and `habitat.js` lint clean; the production build passes.
- **Frame time,** development build, arrival view, the same session:

  | Route | Median | p90 |
  |---|---|---|
  | c01col | 16.6 ms | 24.9 ms |
  | c01colf | 16.7 ms | 25.1 ms |
  | c01colxg | 16.7 ms | 25.0 ms |
  | c01colx | 8.9 ms | 16.9 ms |

  c01colx's lower figure was not investigated; probably less overdraw in that view.
- **Splitting into meshes:** the body as 30–100 meshes costs nothing measurable.
- **Build at load:** about 3 s live in development, on the main thread. It must still be precomputed or moved to a worker before integration.
