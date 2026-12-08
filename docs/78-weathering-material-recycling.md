# 78. Weathering and material recycling (C04)

*2026-12-02 · Phase II, C04. Headless research on ahab11 (doc 77), on the research branch. ahab9 stays the release. No
route, visual or deployment changed; the one code change is an opt-in option that nothing uses yet.*

**Question.** How can the world recycle its matter without losing its memory? The aim is not perpetual survival, the
largest population, or simply removing Study 32's 15 % remnant. It is to understand how turnover rates change ecological
continuity, spatial differentiation and accumulated history.

**Short answer.**
- **The decline is the remnant.** Over 24 h, ahab11's decline (about 18 residents at 8 h, 10–11 at 24 h) is almost
  entirely the permanent remnant. Let it weather at any rate up to about eight lifespans and the population holds at
  16–23 through 24 h. A remnant at about a day (32 lifespans) is still too slow: 15 at 24 h.
- **The memory was never in the remnant.**
  - The remnant is 1.8 % of a full body per death. No rule reads it, and it is drawn like an empty contour.
  - What carries the world's history is kept under every rate tested: which places persist or are abandoned,
    newborns rising on the ground the dead left, and where matter has lain. The record's differences between places
    grow.
- **Recycling has costs:**
  - It displaces matter just beyond the colonies, into ground only edge residents reach, more the faster it recycles.
  - The record map is a little less persistent.
- **Recommendation: W2, the remnant weathering at about eight lifespans (5.3 h).**
  - It holds the population as well as faster rules.
  - It keeps each death's material trace for several generations.
  - It displaces the least of the rules that hold.
- **Not proven:** stability past 24 h. Three seeds, one world. The extension (5 seeds, 48 h) was stopped at 16 h by
  choice, and none of its results are used here.

## 1. The mechanism, as the code has it

**Where the matter is.** Each colony's `Lifecycle` keeps its matter in a few places and only moves it between them;
`ledger()` totals it (`lib/lifecycle.js`). The world holds 9.4734 matter.

| Pool | What it is | Leaves how |
|---|---|---|
| Living bodies | each resident's body, with upkeep owed and a gift being given | upkeep into a ring at its foot; films; a contour at death |
| In flight | films on the air | settle as residue wherever the air takes them |
| Residue | a 128² grid per colony (a cell ≈ 0.2 m) | taken up by residents within reach; founds newborns (establishment) |
| Contours | what an ended resident still holds, where it lay | taken up directly above 50 % of what it held at ending; weathered back above 15 % |
| In transit | exchange B's parcels (exchange A is a hand-over) | delivered as residue at the receiver |

The C04 harness splits two of these further:
- **Contours:** labile (above the remnant) and stable (the remnant).
- **Residue, by what can reach it:**
  - a colony's ground (within its radius + 1.2 m, where newborns can form);
  - the band 1.6 m further, which only a dormant resident at the edge reaches;
  - beyond any resident's reach.

**How weathering returns matter** (Study 32: `WEATHER = { after: 30, tau: 150, keeps: 0.15, reach: 0.45 }`, turned on at
arrival in ahab11).
- **Timing.** Every 2 s, a contour that has lain 30 s returns (1 − e^(−2/150)) of what it holds above 15 % of its matter
  at ending.
- **Where it goes.** Into the residue under it: a footprint 0.45 × its height along its lean from its foot. It is
  recorded as its own, so newborns know whose remains they rise on.
- **Not an arrival.** It does not reset the ground's rest, so establishment can use it at once.
- **Direct uptake comes first.** A neighbour can take a fresh contour down to half its matter.

**The permanent remnant.** No rule takes a contour below 15 % of what it held at ending: weathering stops there and
uptake at 50 %. Measured:
- **Every death leaves 12 % of a full body** (residents end at 12 % of their need, which is their full body;
  364 of 364 contours at 24 h).
- **So each remnant is 1.8 % of a full body.** In W0 the remnants grow to 2.22–2.34 matter by 24 h, about 0.1 an hour,
  while living bodies fall from about 2.7 to 1.24–1.43.

**Is the decline fully explained by locked matter? Over 24 h, nearly.**
- Every rule that lets the remnant weather at eight lifespans or faster holds the population flat (section 4), with the
  same establishment, film and exchange rules.
- The other sinks are small or numerical:
  - Residue beyond any resident's reach is 0.06–0.08 at arrival and 0.26–0.29 at 24 h, the same in every mode.
  - Matter drifts by float32 rounding in the residue grids: up to 1.2 × 10⁻⁴ in W0, up to 1.1 × 10⁻³ (0.012 %) in the
    variants. It grows with activity; no rule adds matter.
- **One effect remains, growing with turnover: displacement.** Contours lean outward, and weathered matter falls in
  the edge band:
  - 0.90–0.96 there at arrival in every mode;
  - at 24 h, 1.15–1.52 in W0 against 1.48–2.25 in the variants.
  - Edge residents can take it up; no newborn can form on it. Whether it pulls the population down past a day is not
    tested.

**Weathering with consolidation and establishment.**
- **The record** (`lain`, what the Accreted Habitat grows from) is laid on the residue only:
  `C ← min(C + r·dt, r·1800 s)`. It is matter-time, capped by the matter lying there now.
  - Weathered matter becomes residue, so the record can grow over the remains.
  - Contours, remnant included, are never in it.
  - Uptake cuts it at once to the new cap, so memory is erased in proportion to what is taken.
  - Age counts to 30 min at most (doc 75).
- **Establishment** counts raw residue within 1.6 m on a colony's own land, rested 22 s since the last arrival,
  preferring older deposits.
  - Weathered matter counts, and counts as rested.
  - So the dead's ground is where newborns rise: 60–70 % of the residue under a newborn's place came from dead residents,
    in every mode.

**What history persists when matter is consumed or removed.**

| Record | Bound to matter? | When matter is taken |
|---|---|---|
| The record (`lain`) | yes, capped by the matter there now | cut in proportion, at once |
| Provenance (`bySource`, by resident) | yes | taken in share |
| Inherited ways (`travel`, Study 43) | yes | forgotten in share |
| Last arrival per cell (`arrived`) | no | kept until the next arrival |
| Each contour: place, lean, height, what it held, its age | no: ended residents are never removed | kept forever, even empty |
| How a contour is drawn | partly: (0.2 + 0.75 × held / full) × age (`LifecycleLayer.jsx`) | never below the floor |
| The event log | no | grows without end |

## 2. References: the concepts used, and what they do not give

The references are conceptual and computational, not models or visual templates.
- Four were read in full; of Barton et al. only the abstract (its full text was blocked).
- **None gives a stable fraction, a half-life or a decay rate for anything like this world.** The rates below are design
  choices, set against a resident's lifespan and tested for sensitivity.

| Reference | The concept | What it informs here |
|---|---|---|
| Nurse logs (NPS, Mount Rainier) | A fallen log holds water and nutrients; seedlings establish on it while it "slowly deteriorates" until nothing remains | Remains are the ground new life rises from, releasing to zero. ahab11 has the first part already (measured above); the second argues against a permanent remnant |
| Reef accretion and bioerosion (de Bakker, Perry & Webb 2025) | Net accretion is construction plus re-incorporation, minus erosion and displacement. Reworking blurs the record | Each place as a budget: deaths add remains, weathering returns them, some is displaced. The edge band is that displacement term |
| Ecological memory (Johnstone et al. 2016) | Material legacies (dead wood, organic layers) are local and short; information legacies are longer, and material legacies are their "conduit". Memory shows at the next disturbance | Separate matter (contours, residue) from information (which places persist, the record, the drawn contour). Test "does regrowth re-form the earlier pattern?" (section 5) |
| Necromass dynamics (Barton et al. 2024; abstract only) | Kinds of necromass differ in the timing and size of their inputs, and in their spatial configuration | Two pools that differ in timing (W2): a frequent, fast labile return and a slow remnant |
| Weathered stone (Dorsey et al. 1999) | Weathering lives in a surface skin, localized by exposure, and appears as rounding, lost detail, roughness and dulling | The visual reading (section 6): softer and duller (frosted), not new shapes. A rate that varies with exposure would be better grounded than one constant: proposed, not tested |

## 3. The rules compared (authored)

**One new option, nothing else changed.**
- `WEATHER.slow` (`lib/lifecycle.js`, opt-in) lets the remnant weather at its own rate: two pools, the labile part at
  `tau`, the stable remnant at `slow`, by the same way to the same ground.
- Without it, the code path is Study 32's. W0 is verified identical to C03's ahab11 runs every minute: 24 h for seed 0,
  16 h for seeds 1 and 2 (the length of those runs). The comparison: residents per colony, collective tiles, the ledger,
  what weathered.
- Establishment, seedlings, exchanges A and B, and film release are ahab11's in every mode.

**Rates, against a lifespan.**
- L = 2400 s, the median newborn lifespan in C03's ahab11 runs (37–42 min over five seeds).
- Study 32's labile time constant (150 s) is L/16.

| Mode | Rule | Reading |
|---|---|---|
| **W0** | labile above 15 % at 150 s; the remnant kept | ahab11 unchanged |
| **W1 · 150 s** | one pool, all at 150 s | everything back within minutes of a death |
| **W1 · 1 L** | one pool, all at 2400 s | everything back over about a lifespan |
| **W2 · 2 L** | labile at 150 s; the remnant at 4800 s (80 min) | the remnant lasts about two lifespans |
| **W2 · 8 L** | the remnant at 19 200 s (5.3 h) | about eight lifespans: several generations at a place |
| **W2 · 32 L** | the remnant at 76 800 s (21.3 h) | about a day: nearly permanent within one run |

## 4. Results (matched seeds 0–2, 24 h each)

![Residents alive](images/c04-population.png)

| (range over 3 seeds) | W0 | W2 · 32 L | W2 · 8 L | W2 · 2 L | W1 · 1 L | W1 · 150 s |
|---|---|---|---|---|---|---|
| Alive at 8 / 16 / 24 h | 17–18 / 14–15 / 10–11 | 17–19 / 15–18 / 15 | 19–20 / 17–19 / 17–21 | 20–22 / 17–19 / 16–20 | 19–21 / 17–20 / 18–20 | 20–22 / 19–20 / 17–23 |
| Colonies with residents at 24 h | 4–5 | 5–7 | 5–6 | 5–6 | 6 | 6 |
| Births / deaths | 318–339 / 344–364 | 318–353 / 339–374 | 345–359 / 363–374 | 338–344 / 358–361 | 338–354 / 355–370 | 329–348 / 348–363 |
| Generations (most) | 31–35 | 26–36 | 28–35 | 27–29 | 27–29 | 28–35 |
| Living bodies at 24 h | 1.24–1.43 | 1.67–1.75 | 2.13–2.91 | 1.92–2.79 | 2.36–2.66 | 1.88–3.14 |
| Remnant (stable contours) at 24 h | 2.22–2.34 | 1.25–1.40 | 0.42–0.52 | 0.10–0.11 | 0 (labile 0.20–0.21) | 0 |
| Weathered back (of it, from the remnant) | 6.99–7.96 (0) | 7.81–9.15 (0.93–1.01) | 9.60–9.82 (1.89–1.92) | 9.58–9.76 (2.20–2.22) | 8.44–8.85 | 9.73–10.16 |
| Residue in the edge band at 24 h | 1.15–1.52 | 1.54–1.78 | 1.48–1.67 | 1.71–2.25 | 1.87–2.07 | 1.64–1.97 |
| Collective tiles at 24 h; receding / regrowing | 65–74; 750–895 / 661–796 | 70–82; 857–912 / 762–809 | 73–87; 987–1017 / 888–921 | 81–93; 995–1070 / 903–968 | 78–86; 1026–1084 / 921–981 | 85–96; 921–1053 / 826–964 |
| Formation bodies shown at 24 h | 148–168 | 143–161 | 151–161 | 163–175 | 151–160 | 164–170 |
| Largest drift of the total | 1.2 × 10⁻⁴ | 4.7 × 10⁻⁴ | 1.1 × 10⁻³ | 5.3 × 10⁻⁴ | 1.5 × 10⁻⁴ | 7.4 × 10⁻⁴ |

![Where the matter is](images/c04-pools.png)

- **Births are about the same in every mode;** what differs is how full the living are.
  - In W0 the remnant takes about 0.1 matter an hour out of circulation, and living bodies thin as it grows.
  - In W2 · 8 L the remnant settles at a steady 0.42–0.52: what deaths lock each hour balances what weathers.
- **Sensitivity.** Populations at 24 h:
  - W2 at 2 and 8 L and both W1 rules all hold 16–23, the same within seed noise.
  - Only "kept" and "a day" (32 L) still decline.
  - The faster the turnover, the more matter sits in the edge band. No rate is chosen for its population.

![Sensitivity](images/c04-sensitivity.png)

## 5. Memory: what survives recycling

**Places keep their histories.**
- In every mode, colonies 1, 4 and 12 stay persistent and 7 and 11 are abandoned.
- Colony by colony, the class agrees with W0's on the same seed 72–87 % of the time. Where it changes, recycling keeps
  a recolonized colony going (3, 8 and 10 become persistent in some runs) or founds an abandoned one again (0).
- The same colonies keep regenerating: births per colony in hours 0–8 against 16–24 correlate 0.72–0.95, against
  0.81–0.87 in W0.

![Colony histories](images/c04-histories.png)

*Seed 0: residents alive per colony (shade, none to four), per mode.*

**Newborns rise on the dead.**
- 60–70 % of the residue under a newborn's place came from dead residents in every mode, W0 included: its labile part
  weathers too.
- Births after 16 h lie a median 0.3–0.4 m from the nearest contour lying at 8 h (0.85 m in one run), against
  1.8–1.9 m for random places on colony land.
- The exact spots do not repeat: on a 1 m grid, early and late births are uncorrelated (−0.38 to 0.23). The pattern
  re-forms by colony and by remains, not cell by cell.

**The record changes, and differs more between places.**
- **Persistence.** The record map at 8 h against 24 h correlates 0.64–0.68 in W0 and 0.51–0.69 in the variants. More
  turnover reworks it locally (the reef "blurring").
- **Differences between colonies grow:** their record's spread (coefficient of variation) at 24 h is 0.28–0.34 in W0
  against 0.35–0.68 in the variants.
  - Persistent ground gains the most: 486 matter·s per colony in W0, 683 in W2 · 8 L.
  - Abandoned ground also rises (640 → 790); recolonized ground falls (528 → 394).
- **Rank.** A colony's record rank keeps W0's at 0.51–0.88 (rank correlation, same seed).

![The record at 8 h and 24 h](images/c04-record-maps.png)

*Seed 0. The record on the ground (the formations grow from it) and every contour, its ring sized by what it still
holds of a full body (a fresh one holds 12 %).*

**The material trace is what changes, and it is invisible.**
- W0 keeps every death's remnant forever; W2 keeps it for its time constant; W1 not at all.
- The drawing cannot tell them apart. Presence settles to 0.14–0.15 within minutes, the floor (0.2) times the age
  factor (0.7), whatever the contour holds: 0.214 against 0.200 at 24 h.
- **So the visible memory of a death today is information (the drawing's floor), not matter.**

![One contour under each rule](images/c04-contour-diagnostic.png)

## 6. What weathering could look like (no visual change made)

Your board names one material in three states: **living** (soft, translucent, continuous, moving), **consolidated**
(mineralized, inner layers, a steadier outline) and **weathered** (locally worn, softened edges, frosted translucency).
For the weathered state the reference is sea glass's optics only, not its pebble shapes. Dorsey et al. agree:
weathering reads as rounding, roughness and dulling in a surface skin, not as new forms.

**What the world draws now.**
- An ended resident lies as a low contour of its membrane and keeps 15 % of its folds (`LIVING.contour`).
- Its presence follows what it holds, against a floor of 0.2, fading 30 % with age (`AGE.contour`).
- So, as section 5 shows, weathering is invisible on the contour itself. Weathered matter does appear on the ground:
  it becomes residue under the contour, which the ground's infusion (A02, a02f) draws by amount.

**Properties that could carry the three states, all in ahab9's language (none changed here).** *w* is the share of a
contour's matter at ending that has weathered.

| Quality | Existing property | Could follow |
|---|---|---|
| Structural integrity | the folds an old contour keeps (`LIVING.contour`, 15 %), how far it lies (`recline`) | *w*: folds relaxing toward none, lying flatter, the outline becoming a trace on the ground |
| Translucency | presence (opacity by matter); the membrane's milky clouding (`formMaterial` NOTICE `milk`, used for noticing) | *w*: frosted (diffuse) rather than fainter, the milky term only. The frost's flecks (`fleck`) are granular, so not those |
| Mineral density | the formations' root density, milk and maturity (`accretedMaterialV8` `look`, `uBody.x`); the residue's infusion depth | what lies under the contour, as now |
| Surface coherence | the membrane's soft rim and highlight; the frost's low-frequency front (`worley` cells) | *w*: a softer rim and highlight; a broken, local front rather than an even fade |
| Contour to residue | the real transfer, into the footprint under the contour | already drawn by the residue; the contour's presence would fall as the ground under it fills |

**Not proposed:** new shapes, opaque crusts, grain or speckle, rounded pebble forms.

**A diagnostic, if wanted next.** One contour in an isolated study, its *w* stepped through 0, 0.5, 0.85 (W0's remnant)
and 1. It would show the milky term, the folds and the rim, alone and together, at walking height and at 1 m, beside
the current drawing. Nothing would be applied across the world before review.

## 7. Performance and integrity

- **Contours are never removed.** Every mode holds 354–395 contour objects per world at 24 h, about 15 an hour. Each
  is iterated every step, drawn as a mesh in the page, and given a 64 KB provenance grid once it holds residue (at most
  about 25 MB a day per world; estimated, not measured).
  - Retiring an empty contour while keeping its drawn trace as information would bound this. Not done.
- **Cost follows the living.** Stepping took 2400–2600 s per day in W0 against 3850–4200 s in the variants, which keep
  more residents alive. These are contended measurements (18 processes on 14 cores), so per-resident costs are not
  comparable; a clean benchmark was prepared and not run. Node heap at 24 h was 93–197 MB.
- **Float32 drift** (section 1) grows with activity. Before multi-day runs (C07), test 64-bit residue grids, or move
  matter by what the grid actually received.

## 8. Authored and emergent

| | |
|---|---|
| **Authored** | Study 32's constants (after 30 s, labile at 150 s, remnant 15 %, footprint along the lean); the new `slow` option and the tested rates (2, 8, 32 L); W1's single-pool rates; L itself (2400 s, measured from C03); every other ahab11 rule, unchanged |
| **Emergent** | the population's level and trend; which colonies persist, recolonize or are abandoned; newborns rising on the dead's ground; the displacement into the edge band; the steady remnant (deaths balancing weathering); the record's differentiation; how often collective tiles recede and regrow |

## 9. Recommendation, unsuccessful variants and trade-offs

**Recommended: W2 · 8 L (the remnant at 19 200 s).**
- It holds the population (17–21 at 24 h) as well as the faster rules.
- It keeps a material legacy: each death's remnant lasts several generations at its place, a steady 0.4–0.5 matter
  world-wide.
- It displaces the least among the rules that hold (edge band 1.48–1.67).
- Johnstone's material legacies, short-lived and local, are its reading: remains that persist across a few generations,
  then return. Nothing is permanent; nothing vanishes at once.

**Less suitable, and why:**
- **W2 · 32 L:** too slow. The remnant still accumulates within a day (1.25–1.40), and the decline continues (15 at 24 h).
- **W1 · 150 s:** holds as well, but a death's material legacy is gone within minutes. Memory is left only to the
  drawing and the record, and the edge band is larger (1.64–1.97).
- **W1 · 1 L:** one slow pool for everything. It delays the labile return that seeds newborns, and leaves the largest
  edge band (1.87–2.07).
- **W2 · 2 L:** close to W1 in effect, and it displaces more than W2 · 8 L (edge band 1.71–2.25).

**Trade-offs that remain:** more turnover means more displacement and a record that is reworked faster; less turnover
means a remnant that grows. **Stability past a day is unproven.**

## 10. Uncertainties

- **Small sample:** three seeds, 24 h, one world (ahab9's composition). The stopped extension (5 seeds; 48 h for W0,
  W2 · 8 L and W1 · 150 s) is the missing check for the trend past a day.
- **Displacement may decide the long run.** It grows with turnover, and its effect past 24 h is not measured.
- **The rates are design choices.** None of the references gives a stable fraction or a half-life.
- **The visual consequences are analysed, not rendered.** The diagnostic is proposed.

## 11. Next (each needs your approval)

1. **Choose the rule.** If W2 · 8 L, a separate route (`/habitat/ahab12` = ahab11 with `weather: { slow: 19200 }`),
   verified as in doc 77. Not created.
2. **The long run.** The stopped extension, run lightly (four processes at a time, overnight): 5 seeds, and 48 h for
   three modes.
3. **Displacement.** Keep it as a real budget term, or keep weathered matter where its contour lies on colony ground.
   A rule choice, not tested.
4. **Memory beyond matter (C05).** The record's 30-minute cap and its erasure on uptake are the real limits on a place's
   memory. An information legacy per place (how long life persisted there, deaths, births) that drawing and later rules
   can read, separate from matter, would let a place's identity outlive its matter.
5. **The weathering diagnostic** (section 6), after the rule is chosen.
6. **Before multi-day runs:** 64-bit residue (drift); retiring empty contours; a clean performance benchmark.

## Files

- **Code:** `react-app/src/lib/lifecycle.js`: `WEATHER`'s opt-in `slow` (the remnant's own rate), in `weatherContours`.
  Without it, unchanged.
- **Research:** `research/c04/`: `weathering.mjs` (the harness: modes, measures, maps), `c04_analyse.py` (tables,
  figures, the W0 check against C03), `c04_digest.json` (every number above, per run), `README.md`; the loader copied
  from `research/post-review/`.
- **Figures:** `images/c04-population.png`, `c04-pools.png`, `c04-sensitivity.png`, `c04-histories.png`,
  `c04-record-maps.png`, `c04-contour-diagnostic.png`.
- **Run outputs** (about 10 MB each) stay out of the repository.
