# 75. Accreted Habitat: long-term spatial evolution (research extension)

*2026-12-01 · after the final video. `/habitat/ahab9` (doc 74) stays the approved, stable final version: its own files are
unchanged, it renders as approved (checked below), and no production asset was touched. One experiment on a separate route, `/habitat/ahab10`.*

**Question.** How does accumulated ecological history transform the Habitat's spatial character over multiple
generations? Can locally accumulated history produce richer, spatially differentiated formations?

## Phase 1: the simulation over eight hours

Headless, ahab9's own modules unchanged (the same seed and rules as the page). The record and field are read with the
app's own `AccretionField`, every simulated minute from arrival to 8 h. Script: `research/post-review/longrun.mjs`.

![Eight hours](images/lt-simulation-8h-series.png)

![Maturity maps](images/lt-maturity-maps-arrival-to-8h.png)

*Maturity as implemented (the app's field) at arrival, 40 min, 2 h, 4 h and 8 h. Bottom right: the counterfactual
without the cap (below). Dots: residents (green holding, blue dormant, grey ended).*

| | Arrival | 40 min | 2 h | 4 h | 8 h |
|---|---|---|---|---|---|
| Ground residue (matter) | 2.82 | 6.16 | 7.16 | 8.11 | 8.11 |
| Residents: holding / dormant / ended | 30 / 4 / 0 (2 receding) | 1 / 23 / 13 | 0 / 13 / 33 | 0 / 0 / 48 | 0 / 0 / 48 |
| Record (matter·s, capped) | 539 | 9,608 | 12,479 | 14,517 | 14,593 |
| Cells holding matter at the cap | 1 % | 56 % | 89 % | 98 % | 100 % |
| Tiles: skin / rising / collective / late | 24 / 9 / 0 / 0 | 245 / 219 / 61 / 13 | 259 / 227 / 98 / 9 | 270 / 237 / 114 / 10 | 270 / 237 / 114 / 10 |
| Collective groups (largest, tiles) | – | 14 (11) | 14 (16) | 14 (25) | 14 (25) |
| Rising-or-more regions (largest) | – | 5 (95) | 6 (95) | 5 (101) | 5 (101) |

### Findings

**The ecology ends at about four hours.**
- 12 residents are born after arrival; the last at 2:32.
- All 48 have ended by 3:59.
- From then on nothing moves: no uptake, no release, no deposition. This is a terminal state (the colonies die
  out), not an equilibrium in which life keeps cycling.

**The record saturates earlier, by design.**
- The record caps each cell's matter-time at its matter × 1800 s (doc 65). Age stops counting after 30 minutes: 56 % of
  cells are at the cap by 40 min, 89 % by 2 h.
- From then on a place's maturity is its amount of matter, not its age.
- The field changes after 2 h only because matter still arrives (the last releases and the dead's contours). After
  4 h it is frozen.

**The calibration and the geometry limits do not bind.**
- No tile reaches maturity 1.0 at any time. The late state (≥ 0.88) holds about ten tiles throughout.
- The tallest body stays under `maxTopM`.
- What stops the visual development is the record's cap and the grammar: three states, each grown once per tile.
  After a tile's last state nothing more develops, however long it persists.

**The spatial structure is set in the first forty minutes.**
- From 40 min to 8 h the collective tiles form 14 separate groups. They intensify and enlarge (61 → 114 tiles; the
  largest 11 → 25) but do not join.
- Their rising halos join them into 5–6 regions from 40 min on.
- Mature areas stay separate. Neighbouring ones are connected only by the less mature tissue between them.

**Persistence.**
- Once collective, a tile mostly stays so. 123 tiles were ever collective (at the checkpoints), and 114 are at the
  end.
- The one large loss (15 tiles, 60–80 min) is colony 1's: its newborns take up the deposit. Nothing is lost after 3 h.

**Colonies differ by how much matter they hold, not by age.**

| Colony | Pre-arrival age | Collective tiles at 4 h | Late tiles | Matter within 6 m |
|---|---|---|---|---|
| 1 | 406 s | 17 | 0 | 1.59 |
| 12 | 329 s | 15 | 4 | 1.16 |
| 10 | 340 s | 15 | 0 | 1.21 |
| 4, 9 | 377 s, 349 s | 11 each | 0, 3 | 1.05, 0.78 |
| 2 | 150 s | 10 | 1 | 1.38 |
| 0 (the oldest) | 900 s | 0 | 0 | 0.58 |

**Counterfactual: no cap.**
- Matter × its age (receding in proportion when matter is taken) grows to 14× the capped record by 8 h.
- Under the same calibration, the collective tiles would fill 290 tiles in 3 groups (the largest 235), and 245 tiles
  would exceed 1.0.
- So lifting the cap would merge the regions into near-saturated fields: the uniform carpet to avoid. The cap is not
  simply an obstacle. It keeps the record differentiated by amount.

### Equilibrium or saturation?

| Plateau | Cause | Kind |
|---|---|---|
| From about 2 h, the formations stop developing | the 1800 s cap; three states, each grown once per tile | **authored** (visualization) |
| From about 4 h, nothing changes at all | every resident has ended; no matter moves | **ecological**: a terminal state, not an equilibrium |
| Maturity calibration, maximum heights | not reached | not binding |

**What the record does carry that ahab9 does not show:**
- the history's structure above the tile: cores (connected collective tiles), their extent and axis, the regions of
  halos between them;
- the order in which places matured;
- where the dead lie.

ahab9 grows each 1.5 m tile on its own. A leader appears in any tile mature enough, and young frills on most rising
tiles. At the scale of a formation, it adds similar bodies evenly.

## Phase 2: `ahab10`, a hierarchy from the history's structure

**Route:** `/habitat/ahab10` (with `?at=` as before).
- **Kit 8:** `lib/accretionV8.js`, a copy of kit 7 with `P.hier`.
- **Component:** `AccretedHabitat.jsx` passes each tile its context (`coreContext`), and caps primaries live
  (`coreSizes`, `extentCap`).

**Read from the record (simulation-driven):**
- each tile's core: its connected collective tiles now, their extent and principal axis;
- each core's peaks, and which matured first;
- the halo's maturity around each rising tile;
- the core's extent as it changes (growth and recession).

**The rules (authored):**

| Level | Where | Form |
|---|---|---|
| **Primary** | At a core's peak tile, at most one per 3.6 m and one more per six tiles (at most four). The place that matured first keeps its lead | ahab9's leader proportions. Its sheet runs along the core's axis. Its live height is what the core's extent now allows: 1.3 m for a small core, 2.25 m from 18 tiles. It rises and falls with the core |
| **Family** | At the primary's foot, beyond its sheet's edge | ahab9's family |
| **Secondary** | Elsewhere in the core, one or two per tile | Graded from the nearest primary: about half its height beside it, a fifth at the core's edge. Turned by its own deposit's ridge, leaning 40 % toward its primary. Low ones are ahab9's two-crest frills |
| **Late** | At a primary's tile | One companion beside it, along the axis |
| **Rising** | Only tiles in the more mature half of their neighbourhood, and not already collective on arrival | ahab9's young frills. Elsewhere open ground |

**Unchanged:**
- the membranes (kit 7's builder and approved proportions);
- the glass (ahab9's material and colour harmony);
- the record, field and thresholds;
- live growth, recession and regrowth;
- the clearances, the skin and the crystals.
- **Read-only:** it holds and moves no matter, and nothing in the simulation reads it.

### Iterations

Worked out headlessly first (`research/post-review/grow.mjs`, the page's own growth order and live targets), then in the
page:

| Pass | Result | Lesson |
|---|---|---|
| 1 | Primaries in 5 of 14 cores, all under 1.5 m; halos bare | A core's first peak matures while the core is small. Fixed: built tall, capped live by the core's extent |
| 2 | Half the primaries blocked | They collided with their own tile's young frill. Fixed: no frill where a tile is already collective on arrival; candidate places round the peaks |
| 3 | Secondaries all turned with the primary: combed rows | Fixed: their own deposit's ridge, leaning toward the primary |
| 4 | Tall narrow primaries and single-crested secondaries read as blades and fins | Fixed: ahab9's proportions |
| 5 | The main core (colony 1, among its dead) had no primary | Fixed: a smaller primary where the tallest cannot stand; the cap aims at a height |

![Plans](images/lt-plan-ahab9-vs-ahab10.png)

*Headless plans, arriving at 40 min, 2 h and 4 h (top: ahab9; bottom: ahab10). Amber: primaries; lilac: secondaries;
blue: young frills; pink: families.*

## Comparisons (same seed, same cameras)

The boards are listed below.

**ahab9 across time.**

![ahab9 over time](images/lt-ahab9-same-camera-over-time.jpg)

- **The page agrees with the record.** Each column is a separate arrival, the formations grown from the record at
  that moment. From 40 min to 4 h the same cameras show nearly the same formations (about 200 bodies at 40 min, 245
  at 2 h, 261 at 4 h).
- **At arrival,** the glass forms in view are mostly the living residents' own membranes. Formations begin about
  5 minutes in.

**ahab9 and ahab10 at the same seed and time.** 40 min and 4 h: two standard cameras, then visitor height at three
cores.

![ahab10 and ahab9](images/lt-ahab10-vs-ahab9-same-camera.jpg)

**From above, at 4 h.**

![From above](images/lt-overhead-ahab9-vs-ahab10-4h.jpg)

- The record decides where formations stand, identically in both.
- The difference is vertical, and barely visible from 20 m. The harness's camera also cannot look straight down.
- So the plans above are the overhead comparison of roles.

**Walkthrough** (research, not production):
- **File:** `presentation/final/media/ahab10_experience_walk-colony12-to-9-at-4h_realtime.mp4`.
- **Route:** at 4 h, eye 1.5 m, from colony 12's primary across open ground to colony 9's formation.

## Assessment (honest)

**What the experiment shows:**
- **The structure becomes legible.**
  - Each mature core reads as one formation with a summit: a primary, graded secondaries, a family at its foot.
  - The halos between cores open up (about 10–30 young frills instead of about 110).
  - The primaries' heights differ by the core's real extent: 2.1 m at the largest cores, 1.2–1.5 m at small ones.
  - A core that recedes lowers its primary live.
- **Fewer bodies, not more:** at 4 h, 163 bodies against ahab9's 261. At 40 min the counts are 118 against about 200.
- **No cost:** frames are as ahab9's (median 8.6–9.4 ms), and growth per tile is cheaper.

**What it does not show:**
- **Few distinct spatial conditions.** The cores are still formations placed on the ground. They do not make rooms,
  passages or terraces. From above, ahab9 and ahab10 look nearly the same, because the record decides where the
  formations are.
- **Identity by local history stays thin.** Cores differ in extent, axis and summit, but share one grammar. Age cannot
  differentiate them: the record forgets age after 30 minutes, and by 4 h every core is equally old.
- **Weak forms remain.** Some primaries seen edge-on still read as a pale crescent or hood, and isolated small cores
  can read as single objects.
- **A judgement call.** Fewer bodies make the world quieter. Whether that is calmer or emptier needs your review at eye
  level.

**Recommendation.** Keep ahab9 as the final version. ahab10 shows what the history's structure can organize, a
hierarchy per core with open ground between, but not yet the distinct spatial conditions the question asks for.

## The limitation, and a grounded next step

**The simulation does not support accumulation beyond about four hours.** The colonies die out, so there are no
further generations to accumulate. Long-term spatial evolution over multiple generations needs life to continue.

**Next step (an ecological mechanism, for your approval):** recruitment from long-lain deposits.
- **The mechanism:** where matter has lain longest without being taken (the dead's complete rings, by the record), a
  new resident can found, at a low authored rate.
- **Why it fits:** it closes the loop doc 64 describes (life → remains → consolidation → new life). The record and the
  formations would then accumulate over generations, and the places of repeated activity would differ from those used
  once.
- **Scope:**
  - it changes the matter economy, so it needs your approval and its own verification (conservation, S01);
  - its rate and threshold would be declared constants.

**Within the current simulation (no ecological change):** two cues could differentiate places without more bodies.
- **Persistence:** keep the time each place first became collective. In a live visit this is real. On `?at=` it would
  need tracking during the pre-arrival run.
- **Where the dead lie:** the actual remains, as low remnant structures.

## Simulation-driven and authored

| | ahab10 |
|---|---|
| **Simulation-driven** | the record and its field (unchanged); where cores are, their extent, axis and peaks; which place matured first; the halos' relative maturity; live growth, recession and regrowth; primaries' live height by the core's extent |
| **Authored** | roles and their proportions; the extent → height mapping (1.3–2.25 m over 3–18 tiles); the spacing (3.6 m) and quota (one per six tiles, at most four); the grading (0.55 → 0.22); the lean (40 %); the thinning rule for young frills; everything inherited from ahab9 (calibration, thresholds, membranes, material) |
| **Seeded** | variation within the authored ranges, per tile |
| **Not modelled** | any feedback into the simulation; no matter is held or moved |

## Checked

| Check | Result |
|---|---|
| Simulation | Unchanged. At 40:30 ahab10's fingerprint equals ahab9's (37 residents, Σneed 12.04322, a known Σuptake / Σtile-maxima pair). Headless, the 8-hour run is ahab9's own modules |
| Entering at 4 h (`?at=14400`) | arrival in about 3.2–3.4 min (sliced pre-arrival run); the page answered throughout |
| Frames, first 6 s inside | ahab10: median 9.3 ms at 40 min (12.2 ms on a load with headless runs in the background), 8.7 ms at 4 h. ahab9: 9.1 and 8.7 ms |
| Growth per tile state (headless, at 4 h) | ahab10: p95 8–9 ms, at most 28–33 ms; ahab9: p95 about 10 ms, at most about 20–23 ms. One tile state per frame in the page |
| ahab9 | its own files unchanged (kit 7's geometry, the V8 material). The shared `AccretedHabitat.jsx` gained only kit-8 branches. Re-shot at 40:30 after all changes: 201 bodies, a known simulation fingerprint, and 0.3–1.4 % of pixels differing from its approved shots (load-to-load noise) |
| Lint | no errors |
| Build | passes |
