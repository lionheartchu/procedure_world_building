# 66. Accreted Habitat: a candidate from the reference pack

*2026-12-01 · built from `Accreted_Habitat_Reference_Pack/` (README, IMPLEMENTATION_BRIEF.md, four concept studies) on the mechanism of doc 65. A candidate for review, **not approved**. SPECULATIVE as a form; read only: it holds and moves no matter, and nothing in the simulation reads it.*

## Review

| Route | What it is | Status |
|---|---|---|
| `/habitat/ahab` | The candidate: b03final, its lifecycles keeping the consolidation record, and the formations grown from it everywhere it matures | Candidate |
| `/habitat/b03final` | The baseline, unchanged: no record, no formations | Fallback |
| `/habitat/acchab3` | Doc 65's prototype (colonies 10 and 11, the residents' film) | Kept as evidence |

**Time controls.** None of these appear in an ordinary visit.

| Control | What it does |
|---|---|
| `?at=2400` | Arrives 40 minutes on. The real simulation is stepped before arrival (2 h: `?at=7200`; it loads slowly, about 1–3 min). |
| `?speed=20` | Runs the simulation 20 times faster after arrival. |

With either control, a small clock (top right, a page element, not in the canvas) shows the simulation's time since arrival and the speed. The simulation's clock, the visual follow rate and an accelerated demonstration stay separate:
- the simulation steps at 0.1 s (×speed);
- each body follows its target at 0.3 per second, times the speed;
- footage marks its speed.

Good starting points:
- `/habitat/ahab?at=2400`: colony 1's formation is north-east of its residents, about (−10, 5); colony 12's at (−1.6, −4.1); colony 9's at (−3.7, −13).
- `/habitat/ahab?speed=20`: the development from arrival.

## 1. What it is

![The three states](images/ahab-three-states.jpg)

*Top: one camera at colony 1, frames of the accelerated clip at 5, 20 and 40 min. Bottom: close views at 40 min; right, the skin isolated (technical).*

One grammar in three states, which coexist and recede:

- **Residual skin.** A mineral crust on the deposit, following the ground, thicker as it consolidates.
  - It has one lip at its edge and a second stratum where it is most consolidated.
  - It is lavender to mist-blue, paler upward, with a restrained nacre and sparse microcrystal glints where it is most consolidated.
  - The ground stays visible between patches.
- **Rising tissue.** Glass sails rising from the most consolidated places.
  - Each sail has a base line laid along its deposit's ridge, and a crest that curls into a rolled lip and returns to the ground at both ends. Kinds: waves and cupped scoops.
  - Each stands on a mineral collar (the skin's strata mounded along its base) with druzy crystals.
  - The glass is ice blue, periwinkle and pink-lilac: an optical depth sets how dense and coloured it is, and it shows curved reflections of a structured sky and a sharp highlight.
- **Collective formation.** Where a tile matures further, later generations grow, warm (champagne to honey) at their bases:
  - larger waves at the most mature free places beside the older ones;
  - nested sails before older faces;
  - others on the shared ground, turned from them;
  - smaller sails from older crests and faces;
  - rarely, a long gesture or a low sail joining a neighbouring mature place where matter lies between.

## 2. Mechanism: what the history controls

![Field to geometry](images/ahab-field-to-geometry.jpg)

*Technical, two cameras at 40 min. Left to right: no formations; the live record as maturity (blue skin, violet rising, amber collective); skin; with glass; with crystals.*

1. **The record (doc 65, unchanged).**
   - Each lifecycle keeps per residue cell the matter-time its matter has lain, capped at present matter × 1800 s.
   - It recedes when a resident takes the matter. It runs from each colony's first step, so it holds the pre-arrival history.
2. **Maturity.**
   - The bodies' maturity: the matter-time within 0.5 m, smoothed (box ∘ box), on a log scale: log(1 + M/10) / log(31).
   - The skin's: the same at 0.25 m, as a density.
   - The thresholds:

     | State | Threshold | Matter·s |
     |---|---|---|
     | Skin | 0.24 | ≈ 10 |
     | Rising | 0.35 | ≈ 23 |
     | Collective | 0.70 | ≈ 100 |
     | Late collective | 0.88 | ≈ 190 |
3. **Tiles (1.5 m, the whole world).**
   - A tile's skin is built when its record first reaches the skin threshold.
   - Its bodies are grown the first time it reaches each state, from its record at that moment (local maxima, ridge directions), deterministically: the tile's seed.
   - So places that mature later grow later; doc 65's scaffold fixed at arrival is gone.
   - One state is grown per frame (about 1–4 ms each).
4. **Live response (every 0.5 s and whenever the simulation moves).**
   - Each body's target growth comes from its place's maturity (the most within 0.35 m of its root, or of its source body's root for a later member), across 0.12 above its threshold.
   - A body never grows beyond its source.
   - It is zero where a living resident now stands within 0.75 m below 2.2 m (a newborn there takes the matter).
   - Warmth follows maturity too, so a receding body cools.
   - Growth rises from the ground (scale and sink), at most 0.3 per second of simulated time: no popping.
   - The skin's strata and collars follow the field continuously.

| Category | In the candidate |
|---|---|
| History (simulated) | Where (tiles, roots, base directions), when (each state's crossing), how large (maturity at growth), how many (peaks, maturity), warmth, the skin's relief, crystals' growth, recession and regrowth |
| Authored | The calibration and thresholds, the grammar (sail kinds and their ranges), the palette and shading, clearances, the drift prior, the tile size, the follow rate |
| Seeded | Variation within the authored ranges, per tile |
| Not modelled | No energy, no conversion, no feedback into the simulation; no material accounting (nothing is held or moved) |

## 3. Development

![Development](images/ahab-development-diagram.png)

![Same camera](images/ahab-development-same-camera.jpg)

**At colony 1's formation (headless; the same seed and rules as the page):**
- 5 bodies shown at 10 min, 25 at 40, 29 at 70;
- then **10 at 80 min**: its residents take up the deposit, and the record falls from about 0.85 to 0.6;
- 18 by 2 h: partial regrowth.

**Whole world:**
- bodies shown: 35 at 10 min, 173 at 40, 195 at 70, a dip to 175 at 80, 197 at 2 h;
- tiles in the collective states: 0 at arrival, 33 at 20 min, 79 at 40, about 125 from 60 min.

**At arrival** the pre-arrival history gives:
- 24 skin tiles and 18 rising;
- about a dozen bodies, which rise within the first minutes.

The collective needs 15–30 minutes of real time, or `?at=` / `?speed=`.

## 4. Iterations and what failed

![Iterations](images/ahab-iterations.jpg)

| Pass | Built | Read as | Lesson |
|---|---|---|---|
| v1 | Lens-section blades from points; flat stratified skin | Fins and teeth; flat pale decals | Thin small forms vanish; the skin needs relief and less coverage |
| v2 | Swept bodies with beaded edges; strata with lip lines | Petals, cups, spoons in rosettes; a contour map | Bodies from points radiate (doc 65's lesson again); per-stratum colour bands and maturity-keyed nacre draw contours |
| v3 | **Sails**: base line along the deposit's ridge, curling crest, rolled lip | Glass waves, but horns and whips side-on; still striped skin | A base line, not a point, is the right topology |
| v4 | Wider calmer waves, smooth crust skin, translucent amber, thicker glass | Plastic tongues (body as thick as the lip); salmon warmth | Glass needs a thin body and a thick lip |
| final | Body density restored and the lip toned down; box ∘ box field | Shells and scoops at the formations; smooth skin edges | Side-on, a near-invisible body leaves only its lip, which reads as a tube |

## 5. Verification

- **Headless (the same seed and rules), arrival to 2 h:**
  - all geometry finite;
  - no shown body vertex within 0.55 m of a living resident below 1.2 m;
  - tallest body 0.92 m;
  - about 450 bodies grown by 2 h, about 200 shown.
- **Live page (40 min, everything grown; measured just before the last field-smoothing change, similar counts):**
  - median frame 9.5 ms, p90 11 ms, max 12.6 ms;
  - 136 draw calls, 1.28 M triangles;
  - 359 bodies (about 0.22 M vertices), about 4.6 k crystals in one instanced mesh;
  - the record adds about 1–3 ms per update every 0.5 s.
- **Lint:** no errors. The new component has 7 warnings, the same React-immutability rule the existing layers trigger.
- **Production build:** passes.
- **Earlier routes:**
  - b03final checked in the page: no record, no formations, no clock, speed 1;
  - acchab3 and earlier routes are untouched (the candidate mounts only where a space sets `accreted`).
- **Not checked:**
  - a long interactive visit at `?at=7200` in the page;
  - a GPU-profiled frame budget on other machines.

## 6. Media

| Clip | What |
|---|---|
| `ahab_experience_formation-walk_colony1_realtime.mp4` | Real time, 30 s, 40 min |
| `ahab_experience_development-recession-regrowth_colony1_accelerated120x.mp4` | ×120, arrival → 2 h, same camera |
| `ahab_experience_landscape-drift_west-formations_realtime.mp4` | Real time, 24 s, elevated |
| `ahab_technical_field-to-geometry_stills.mp4` | Stills, labelled |

Rows are in the media README.

## 7. Limitations (honest)

- **Against the references, the glass is still plainer.** There is no true refraction, and the whole Habitat is low in contrast (lavender sky over lavender ground), so reflections read soft. Close up, the forms read as smooth translucent shells; they lack the references' crisp internal highlights and caustics.
- **Formations at their scale.** At the residents' scale (tall veils), the formations are low (below 1 m) and partly under the veils at colony 1. They read as clusters beside the residents, not as rich assemblies like reference 03. The richest are at colonies 1, 12 and 9, not 10.
- **The skin.** It still shows some zig-zag lip lines along noise-warped edges close up, and its patches can look like flat lavender decals from above.
- **Low sails.** A few small or low sails still read as tubes or lens shapes lying on the skin.
- **Recession.** Recession is real but sudden at colony 1 (70–80 min, about two thirds of its bodies). Regrowth is partial by 2 h.
- **Accelerated footage.** At ×120 the residents' motion is fast too; the clip is a demonstration, labelled.
- **Not done:** a worker for growth (it runs on the main thread, one tile state per frame, 1–4 ms; fine here), the B03 cord's grey tube (deferred), and a side-by-side against acchab3.
