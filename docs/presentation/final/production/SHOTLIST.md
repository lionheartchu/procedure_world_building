# Final video: shot list and production handoff

> **Media files are not in the repository.** The recordings listed here (about 5.7 GB) are archived locally with the
> project; this page documents what was captured and how. The submitted 3:30 video is the public record of them.


*2026-12-01. For the 3 min 30 s reel (1920 × 1080, MOV or MP4, due 1 December, 5 PM ET). Footage only: no montage,
narration or subtitles.*

**Source files.** Every file here is one of:
- a clone (`cp -c -n`) of an original in [`../media/`](../media/README.md) or `docs/images/`;
- a 16:9 conversion of such an original.

Nothing was overwritten or deleted. Each original's full row is in the media README.

## How to read this

**Folders.** One per section of the timeline (`01_concept` … `07_experience`), plus `stills/`. A clip used in two
sections is cloned into both, at no extra disk space.

**File names.**
- `CLEAN`: the canvas only.
- `DEBUG`: the app's own debug layer (`?cycledebug`, `?supportdebug`), drawn in the scene.
- `ALT`: an alternative.
- `ACCEL-xN`: accelerated.
- `REPLACEABLE`: waits for the Accreted Habitat decision.

**Provenance.** The current world is **`/habitat/b03final`**, the cumulative baseline.
- **Ancestor:** an accepted step it inherits. Same look unless noted; event times can differ.
- **Earlier:** a superseded look.

**Kinds of evidence** (say which one in the edit):

| Kind | Meaning |
|---|---|
| **Seeded regeneration** | Explore: a parameter change rebuilds the world from seeds and rules (landform, water veins, sediment history, colonies, forms) |
| **View only** | Explore's *Grow* replays when forms appear; camera moves. Nothing is recomputed |
| **Live simulation, real time** | The Habitat's lifecycles on their fixed 0.1 s step. Frame-stepped capture: 1 s of world per 1 s of video at 30 fps, independent of the machine's frame rate |
| **Accelerated ×N** | The same simulation, N world seconds per video second. Mark it on screen |
| **Stills** | The simulation held |

**Format.**
- 1920 × 1080, H.264, 30 fps, no audio, unless noted.
- `16x9` in a name: a centre crop of the ~2:1 canvas (2268 × 1144), scaled.
- Captured in the dev build (`local-experiments`, uncommitted).

**In → out.** Seconds into the file. Event times are world seconds after arrival, from the baseline's headless run
(media index, "Baseline event times"), which matches these clips.

## Suggested allocation (to refine together)

| Time | Section | Lead shots (below) |
|---|---|---|
| 0:00–0:30 | Concept | 1.1 overview and arrival flight; 1.3 aerial drift; a few seconds of 7.2 |
| 0:30–0:55 | Geography and generation | 2.1 Explore regeneration (world seed, elevation, streams, history); 2.3 layer peel |
| 0:55–1:20 | Morphology and distribution | 2.1 continued (colony seed, membrane amount, Grow); 3.2 wireframe pair; 3.3 aerial |
| 1:20–1:35 | Environmental fields | 4.1 need cue in the air; 4.2 isolated optical field |
| 1:35–2:15 | Lifecycle and exchange | A: 5.1 → 5.2 → 5.3 (release → paths and landings → newborn). B: 5.8 → 5.9 → 5.11 / 5.12 (gift → route → network) |
| 2:15–2:30 | Residual accumulation (**replaceable**) | 6.1 ×120 development; 6.2 field-to-geometry |
| 2:30–3:30 | Completed experience | 7.1 arrival; 7.2 colony 6 walk; 7.3 cord 4 → 5; 7.4 hub and foot; 1.3 aerial to close |

Possible re-use clashes:
- The arrival flight and the aerial drift are proposed for both the concept and the experience. Use the overview
  hold (0–6 s) in one and the flight in the other.
- 5.8 and 7.2 are the same walk.

## 01 · Concept and intro (0:00–0:30)

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 1.1 | `01_concept/01_overview-and-arrival-flight__b03final_realtime.mp4` | b03final; frame-stepped replica of PresenceCamera's own entering flight (same curve, easing, gaze, fov 40 → 56) | The overview held (0–6 s); the automatic flight down to the arrival before colony 8 (6.0–11.6 s); standing under Bridgework as colony 8 #1 releases | 0 → 20 | live sim, real time (world 24 → 44 s) | smooth, good | **USE** |
| 1.2 | `01_concept/01_entrance-overview-flight-arrival__b03final_realtime-live_16x9.mp4` | b03final; the actual page load, recorded live from the canvas | Load → automatic flight (0.1–6.4 s) → inside | 0 → 9 | real time, live | **six 0.15–0.31 s hitches during the flight** (dev build) | ALT (proof of the real load only) |
| 1.3 | `01_concept/01_aerial-drift-over-colonies__b03final_realtime.mp4` | b03final, frame-stepped | An elevated drift, eye 9 → 8.5 m above the ground, from (25, 4) to (19, 16), looking toward the island's centre: colonies spread over the landform, the far range | 0 → 20 | live sim, real time (world 164 → 184 s) | good; dark foreground | **USE** |
| 1.4 | `01_concept/01_ALT-overview-arrival-flight__x01c-ancestor_realtime_16x9.mp4` | x01c (ancestor: before A02f's residue, E01's air, B) | As 1.1 | 0 → 20 | real time | good | superseded by 1.1 |

## 02 · Geography and generation (0:30–0:55)

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 2.1 | `02_geography/02_explore-parameters-regenerate-world__explore_realtime_1080p_CAPTIONED.mp4` and `…_clean.mp4` | Explore `/`; original `media/explore_technical_parameter-regeneration_ui-driven_realtime.mp4` (2560 × 1440) and its change log | The world rebuilt after each real change made through the panel's own controls (see the log below) | geography: **3.5 → 45.8**; morphology: **45.8 → 69.4** | seeded regeneration, real time; Grow (58.4) view only | slab legible; **the panel is not in frame** (canvas-only capture); captions written from the log; Explore's orbit view | **USE** |
| 2.2 | `02_geography/02_explore-plan-view-same-changes__explore_realtime_1080sq.mp4`; `stills/explore-plan-map/plan_redraw-01…09.png` | Explore's plan map (a 256² canvas) from the same run | The plan after each redraw: land, water, colonies and their links | 9 redraws in 48.5 s, not time-aligned with 2.1 | seeded regeneration | low resolution (nearest neighbour); picture-in-picture | ALT |
| 2.3 | `stills/layer-peel/viewL_1…4`, `viewC_1…4` | b03final, held at world 81 s, layers hidden at capture | **1** terrain (the ground, shaded by its sediment record); **2** + water; **3** + forms and life (residents, residue, Bridgework, veins, scatter); **4** + atmosphere (dust, haze, wisps, cue folds) = the full frame | stills | stills | 2 → 3 strong; 1 → 2 and 3 → 4 subtle at these distances | **USE** (2–3 s) |
| 2.4 | `docs/images/05-history.png` (not copied) | Explore, October | History at 0, 40 and 120 s: the record colonies read | still | earlier (dark palette) | — | ALT |

**2.1 change log** (seconds into the clip, from `02_explore-parameters__change-log.json`):

| s | Change |
|---|---|
| 0 | Default world: world seed 42, history 40, colony seed 7 |
| 4.07 | World seed 42 → 17 |
| 10.15 | World seed 17 → 63 |
| 16.22 | World seed 63 → 42 |
| 22.6 | Elevation 2.7 → 4 |
| 29.6 | Streams 2 → 0 |
| 34.68 | Streams 0 → 3 |
| 40.26 | History 40 → 110 |
| 46.34 | Colony seed 7 → 21 |
| 52.42 | Membrane amount 0.5 → 0.85 |
| 58.42 | Grow (view only) |

## 03 · Morphology and distribution (0:55–1:20)

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 3.1 | 2.1 | Explore | Colony seed 7 → 21: another gathering on the same world, by the same rules. Membrane amount 0.5 → 0.85. Grow: the emergence replayed | 45.8 → 69.4 | seeded regeneration; Grow view only | as 2.1 | **USE** |
| 3.2 | `stills/geometry/viewC_1-shaded.jpg` → `viewC_2-wireframe.jpg`; `viewW_1` → `viewW_2` | b03final, held at world 134 s | The scene's own meshes as wireframe (switched at capture, atmosphere hidden): membranes' parametric surfaces, tubes (Bridgework, tendrils), the terrain grid, the far-field range | stills | stills | strong. The water mesh aliases into a dark band at the horizon; the ground still reads partly solid under its grid | **USE** |
| 3.3 | `03_morphology/03_aerial-drift-colony-distribution__b03final_realtime.mp4` | = 1.3 | The colonies' distribution over the landform | 0 → 20 | live sim, real time | good | **USE** |
| 3.4 | `stills/morphology-seeds-28k-earlier/*.jpg` | `/study/28k` (doc 28k, the "02, Grown" generators; the baseline's two 02 landmarks are its G5) | One generator at seeds 7, 28 and 101, in clay and in material (`28k-g23-s*`); a grid of seeds (`28k-e-seeds`); variants E, F, G (`28k-efg-clay`) | stills, not 16:9 | stills | earlier study look | ALT (seed → form) |
| 3.5 | `03_morphology/03_ALT-walk-into-colony8-residents-bridgework__x01c-ancestor_realtime_16x9.mp4` | x01c (ancestor) | Residents, Bridgework and floc at walking height | 0 → 20 | real time | good | ALT |

## 04 · Environmental fields (1:20–1:35)

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 4.1 | `04_fields/04_need-cue-in-the-air-colony6_CLEAN__b03final_realtime.mp4` (= 5.8) | b03final, world 134 → 164 s | Colony 6 #3 (dormant and calling since 132.1 s): its need cue as a rose tint in the air about the colony | 0 → 8 | live sim, real time | good | **USE** |
| 4.2 | `04_fields/04_isolated-optical-field-need-cue__e01f_realtime_16x9.mp4` | e01f (ancestor of the baseline's medium), world 128 → 148 s | The need cue's own light over black: an enhanced, isolated view | 0 → 20 | real time | strong; label it an isolated field | **USE** |
| 4.3 | `04_fields/04_ALT-air-and-release-cue-over-bare-terrain_forms-hidden__b03final_realtime.mp4` | b03final, world 40 → 52 s, forms hidden at capture (display only) | The air (haze, dust, wisps) and colony 6 #1's release cue as a pale cyan veil over the bare ground | 0 → 12 | live sim, real time | **weak**: the wind's wisps barely read | ALT |
| 4.4 | `04_fields/04_perception-in-membrane__e01g-vs-e01s_realtime_stacked.mp4` | compare with a state strip, 1134 × 1384 | e01s (below, accepted): #2's sheen as #1's release cue arrives (46–54 s) | 4 → 12 | real time | not 16:9: take one half | ALT |

## 05 · Lifecycle and material exchange (1:35–2:15)

**A, the material cycle: phenomenon → mechanism → consequence.** 5.1–5.4 share one elevated camera: eye 4.2 m above the ground,
about 6.4 m from colony 6, drifting slightly.

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 5.1 | `05_lifecycle-exchange/05_A-release-drift-landing-colony6_CLEAN__b03final_realtime.mp4` | b03final, world 30 → 75 s | #1 recedes and releases (from 34.1 s, first film 37.1 s = 7.1 s in the clip); the films drift and land (about 59.5 s = 29.5 s) | 3 → 32 | live sim, real time | legible; dark frame (looking down onto deep ground) | **USE** (phenomenon) |
| 5.2 | `…_DEBUG-cycledebug__b03final_realtime.mp4` | same camera and seconds, `?cycledebug` | Release posts, the films' paths, their landing rings | 26 → 45 | real time | thin lines, legible at 1080p | **USE** (mechanism) |
| 5.3 | `05_A-release-to-newborn-colony6_DEBUG-cycledebug__b03final_ACCEL-x4.mp4` | same camera, world 30 → 134 s | The whole chain: #1's release (about 2 s in), landings (about 7 s), #2's release (about 11 s). Then **#3 forms on the deposit, 106 → 132 s (19 → 25.5 s)**, its inherited lean drawn | 0 → 26 | **ACCEL ×4** | strong | **USE** (mechanism → consequence) |
| 5.4 | `05_A-release-to-newborn-colony6_CLEAN__b03final_ACCEL-x4.mp4` | same, clean | The newborn, small at this distance | 18 → 26 | ACCEL ×4 | moderate | USE / ALT |
| 5.5 | `05_A-release-drift-landing-colony6__a01-ancestor_realtime.mp4` | a01 (ancestor), world 35.5 → 71.5 s | Following one film from 1.3 m: it leaves #1 at 37.1 s and settles at 59.5 s | 0 → 36 | real time | strong close-up; before A02f's residue | ALT (close) |
| 5.6 | `05_A-residue-deposit-accumulate-uptake__a02f-ancestor_ACCEL-x4_16x9.mp4` | a02f (ancestor), world 44 → 128 s | Films landing, matter gathering, a dormant resident taking it up (104–114 s) | 0 → 21 | ACCEL ×4 | good | ALT (residue) |
| 5.7 | `05_A-newborn-on-deposit__m5a-EARLIER-LOOK_ACCEL-x4.mp4`, `05_DEBUG-A-cycle-release-deposit-newborn__m5a-EARLIER_ACCEL-x4.mp4` | M5A (earlier look) | The same chain, closer | — | ACCEL ×4 | superseded by 5.3–5.4 | fallback |

**B, mutual support.** 5.8 and 5.9 share one camera: a walk from 5.6 m to 3.2 m toward colony 6, eye 1.45–1.5 m.

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 5.8 | `05_B-gift-colony6-walk_CLEAN__b03final_realtime.mp4` | b03final, world 134 → 164 s | #2's gift to dormant #3: sent at 141.0 s (7.0 s), the matter along the vein, arriving at 151.3 s (17.3 s) | 4 → 24 | live sim, real time | good | **USE** (phenomenon) |
| 5.9 | `05_B-gift-colony6-walk_DEBUG-supportdebug__b03final_realtime.mp4` | same camera and seconds, `?supportdebug` | Need rings, the route, the parcel | 4 → 24 | real time | thin, legible | **USE** (mechanism) |
| 5.10 | `05_B-gift-colony6-rest-gift-settle__b03final_realtime_16x9.mp4` | b03final, world 128 → 166 s, fixed | Joins at rest, the gift (141 s → about 151 s), settling | 10 → 30 | real time | good | ALT |
| 5.11 | `05_B-gift-across-cord-4to5_elevated__b03final_realtime_16x9.mp4` | b03final, world 245 → 290 s, 3 m up | Gift #71 crossing the established cord between colonies 4 and 5 (about 250.7–282.5 s) | 5 → 38 | real time | good | **USE** (network scale) |
| 5.12 | `05_B-hub-and-foot-colony5__b03final_realtime_16x9.mp4` | b03final, world 270 → 300 s | The gift crossing colony 5's hub (282.5 s) and #3's foot (289.6 s) | 10 → 22 | real time | good | **USE** (consequence) |
| 5.13 | `05_B-network-aerial_CLEAN__…` / `…_DEBUG-supportdebug__…` | b03final, world 164 → 184 s, as 1.3 | The network from above | 0 → 20 | real time | **weak**: debug marks thin at 8.5 m | ALT |
| 5.14 | `05_lifecycle-asleep-receive-wake-give-colony1__b02f-ancestor_realtime_16x9.mp4` | b02f (ancestor), world 116 → 161 s | Asleep (121.5 s), gifts, fuller, **wakes** at its threshold (139.6 s, fill 0.55), gives on (149.5 s) | 5 → 35 | real time | good; these times differ in the baseline | ALT (waking) |
| 5.15 | `05_DEBUG-B-donor-depletion-state-strip__b02_ACCEL-x8.mp4` | b02 (ancestor), world 135 → 431 s, canvas and state strip, 2268 × 1736 | Donors declining into sleep while #3 fills: the simulation's values in the strip | — | ACCEL ×8 | not 16:9 | ALT (data) |
| 5.16 | `05_DEBUG-signal-need-heard-given-received__e01g-top_ACCEL-x2.5_stacked.mp4` | compare (top: e01g), with a state strip | A need called (132.1 s), heard, given (140.5 s), received (172.3 s) | — | ACCEL ×2.5 | stacked: crop the top | ALT (signal → response) |

## 06 · Residual accumulation (2:15–2:30): REPLACEABLE

**Replacement footage (2026-12-01):** N1–N3 are refreshed on `ahab9` (doc 74): ahab8's approved geometry and optics
(doc 73) with its colour harmony. Each uses the same cameras, simulation timings, durations and frame counts as its
ahab8 version (N1-8 to N3-8, kept below), so the edit relinks with the same in/out points. All supersede 6.1–6.4b.

| # | File (`06_residual-accumulation_REPLACEABLE/`) | Source | Shows | Recommended in → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| **N1** | `06_NEW-ahab9-development-recession-regrowth__ACCEL-x120.mp4`; `…_punch-in1.5x.mp4` (the same, cropped 1.5× on the formation) | `/habitat/ahab9`, world 0:12 → 2:00:12; the same fixed camera east-south-east of colony 1's formation as 6.1 | Almost bare to about 5 min (0–2.5 s); the first frills, about 16 min (7–9 s); the collective filling, 30–50 min (15–25 s); **recession** as colony 1's residents take up the deposit, about 70–90 min (35–45 s); **regrowth**, about 100–120 min (48–60 s) | **5 → 26, then 33 → 60** (cut at 26 s), or 0 → 60 whole | **ACCEL ×120**: mark it | good. In the full frame the residents' veils lead the left; the punch-in shows the formation | **USE** |
| **N2** | `06_NEW-ahab9-record-to-geometry__TECHNICAL-stills.mp4` (raw stills in `stills/ahab9-record-to-geometry/`) | ahab9, held at 40:30; labelled stills, 2.5 s each | Two cameras (colony 1's formation; the west of the island from above). Each shows: the world without the formations → the live consolidation record as maturity (debug overlay: skin blue, rising violet, collective orange) → the skin → the glass bodies → the crystals | **0 → 12.5** (colony 1), **12.5 → 25** (the island) | stills | strong: the record visibly becomes geometry | **USE** |
| **N3** | `06_NEW-ahab9-walk-rising-to-mature__realtime.mp4` | ahab9 `?at=2400`, world 40:32 → 40:56, eye 1.5 m | From the young frills of the rising site (pearly rose), west and turning to colony 1's mature formation (leaders and families; lilac at the foot, lavender-ice above); the path ends at 18.8 s and holds | **1 → 22** | real time | good, clean canvas | **USE** (also for 07) |

Earlier footage, kept as alternates:

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| N1-8 | `06_NEW-ahab8-development-recession-regrowth__ACCEL-x120.mp4` (+ punch-in) | `/habitat/ahab8` (approved foundation; a colour family per body) | as N1, frame for frame | as N1 | **ACCEL ×120** | good | superseded by ahab9 (approved 12-01); kept |
| N2-8 | `06_NEW-ahab8-record-to-geometry__TECHNICAL-stills.mp4` | ahab8, held at 40:30 | as N2 | as N2 | stills | strong | superseded by ahab9 (approved 12-01); kept |
| N3-8 | `06_NEW-ahab8-walk-rising-to-mature__realtime.mp4` | ahab8 `?at=2400` | as N3, frame for frame | as N3 | real time | good | superseded by ahab9 (approved 12-01); kept |
| 6.1 | `06_…/06_ahab-development-recession-regrowth__ACCEL-x120_16x9.mp4` | `/habitat/ahab`, world 0:12 → 2:00:12, fixed camera | Skin from about 5 min (2.4 s in); glass rising, 10–20 min (5–10 s); the collective, 30–60 min (15–30 s); **recession**, 70–90 min (35–45 s); partial regrowth, 110–120 min (55–60 s) | e.g. 2 → 32, then 35 → 45 | **ACCEL ×120** | good | superseded by N1 |
| 6.2 | `06_ahab-field-to-geometry__TECHNICAL-stills_16x9.mp4` | ahab, held at 40:31, labelled stills | The record → maturity → skin → glass → crystals, at two cameras | 0 → 25 | stills | good | superseded by N2 |
| 6.3 | `06_ahab-formation-walk__realtime_16x9.mp4` | ahab `?at=2400` | A walk along colony 1's formation, 40 min on | 0 → 30 | real time | good | superseded by N3 |
| 6.4 | `06_ahab4-formation-walk__REVIEW-candidate_realtime_16x9.mp4` | ahab4 (doc 69) | Review clip | 0 → 14 | real time | review only | superseded |
| 6.4b | (in `media/`) `ahab5_experience_rising-to-mature-walk-review_colony1_realtime.mp4` | ahab5 (doc 70, final polish) | Review walk: a rising site, then colony 1's formation | 0 → 20 | real time | review only | superseded |
| 6.5 | `06_ALT-research-C01-*` | the monumental Core studies (archived design development) | — | — | — | — | not for the reel unless chosen |

## 07 · Completed experience (2:30–3:30)

**Section 07 · Inhabiting the World: the 60 s shortlist (2026-12-01).** In this order. Clips 1–4 are early-world
b03final takes (world under 5 min); ahab9 looks the same then, since its formations begin about 5 min after arrival.
Clips 5–6 are new on the approved ahab9, 40 min on.

| # | File (`production/`) | In → out | Duration | Role |
|---|---|---|---|---|
| S1 | `07_experience/07_overview-and-arrival-flight__b03final_realtime.mp4` | **6.5 → 12.5** | 6 s | arrival: from the overview down into the world, at visitor scale by 10 s |
| S2 | `07_experience/07_landmark-02G5-pass__b03final_realtime.mp4` | **6.0 → 14.0** | 8 s | membrane close-up: the 02 G5 sleeve opening into its arch |
| S3 | `07_experience/07_landmark-whorl-pass__b03final_realtime.mp4` | **3.0 → 11.0** | 8 s | membrane close-up: the crested whorl at colony 0 |
| S4 | `07_experience/07_colony6-walk-with-gift__b03final_realtime.mp4` | **8.0 → 17.0** | 9 s | exchange: walking into colony 6's rose need air as the gift arrives (the warm line) |
| S5 | `07_experience/07_NEW-ahab9-visitor-approach-colony12__realtime.mp4` | **3.5 → 17.5** | 14 s | visitor movement among the mature ahab9 formations: toward colony 12's resident, a pause, a turn to colony 9's formation |
| S6 | `07_experience/07_NEW-ahab9-closing-rise-over-island__realtime.mp4` | **1.0 → 16.0** | 15 s | closing: a slow rise over the mature island to the mountains; the end holds |

**Alternates:**
- `06_…/06_NEW-ahab9-walk-rising-to-mature__realtime.mp4`, 13.0 → 22.0: the turn to colony 1's mature formation. Use
  it here only if Section 06 does not.
- `05_lifecycle-exchange/05_B-hub-and-foot-colony5__b03final_realtime_16x9.mp4`, 6.0 → 16.0: static; matter arriving
  at a resident's foot.
- `07_experience/07_landmark-04Cp-pass__b03final_realtime.mp4`, 0 → 14: the porous chambers.

The rows below are the earlier candidates, kept.

| # | File | Source | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| 7.1 | `07_experience/07_overview-and-arrival-flight__b03final_realtime.mp4` | = 1.1 | The overview and arrival | 0 → 20 | real time | smooth | **USE** |
| 7.2 | `07_colony6-walk-with-gift__b03final_realtime.mp4` | = 5.8 | Approaching colony 6 in its rose need air; the gift | 0 → 30 | real time | good | **USE** |
| 7.3 | `07_cord-4to5-elevated__b03final_realtime_16x9.mp4` | = 5.11 | The island's ground and shore from above; a gift crossing | 5 → 38 | real time | good | **USE** |
| 7.4 | `05_…/05_B-hub-and-foot-colony5__b03final_realtime_16x9.mp4` | = 5.12 | A colony at standing distance as matter arrives | 0 → 30 | real time | good | USE |
| 7.5 | `07_colony6-rest-gift-settle__b03final_realtime_16x9.mp4` | = 5.10 | Fixed view, the gift and settling | 0 → 38 | real time | good | ALT |
| 7.6 | `07_entrance-overview-flight-arrival__b03final_realtime-live_16x9.mp4` | = 1.2 | The live page load | 0 → 9 | real time, live | hitches | ALT |

## Replace after the Habitat candidate is approved

*Done (2026-12-01): N1–N3 above, on `ahab8`. Kept for the record:*

1. **All of `06_residual-accumulation_REPLACEABLE`.** Re-run the same three captures on the approved route, with the
   same cameras and seed:
   - the ×120 development (colony 1's formation, fixed camera east-south-east, eye 1.35 m, world 0:12 → 2:00:12);
   - the labelled field-to-geometry stills (two cameras, held at 40:31);
   - the formation walk (`?at=2400`, eye 1.5–1.75 m).
2. **The experience and concept clips, if the reel shows the world with its formations.** Formations start only
   about 5 min after arrival, so the b03final clips here (world 24–300 s) would look the same on the approved route
   at those times. If the experience should show a mature world (`?at=2400`), re-record 1.1/7.1, 1.3/3.3 and 7.2 on
   the approved route.

## Gaps and limitations

1. **Explore's controls are not visible.** The recorder sees only the canvas. Claude does not screen-record (it would
   capture the whole screen). The captioned version states each change from the log. To show the real panel, see
   "Screen-recording the panel" below.
2. **Not captured:**
   - the interactive visitor (WASD drift, collision cushioning, the air's carry, the encounter dent): every camera is
     scripted, except the live load in 1.2;
   - the optional Atlas overview: a page, not a canvas.

   Both need your own screen recording, or the live demo.
3. **Missing in the current look:**
   - ~~close passes at the landmarks~~: filled by the supplement (L1–L3);
   - an isolated view of the sediment record in the current look: no such view exists. 2.1's History change and the
     supplement's existing stills (F2) stand in. Water-vein generation is F2's `06-steps.png`.
4. **Weak legibility:** the wind's wisps (4.3; the supplement's F1 shows the field itself); `?supportdebug` from 8.5 m (5.13); the layer peel's steps 1 → 2 and
   3 → 4.
5. **Wireframe stills:** the ground keeps some solid shading under its grid, and the water aliases at the horizon.
6. **Live load (1.2):** six 0.15–0.31 s hitches during the flight (dev build). 1.1 is the same flight, frame-stepped.
7. **Ancestors and earlier looks:** colony times in 5.14 differ from the baseline's; 1.4, 5.5 and 5.6 predate
   E01's air and B; 5.7 and 3.4 are earlier looks.
8. **No sound** (SND01 is suspended).

## Supplement (2026-12-01): targeted captures

This section fills the remaining procedural-morphology, landmark, lifecycle and field gaps. Nothing above was
re-recorded.

**Kinds of evidence in this section:**
- **Actual generation:** a study page regrows its forms from a new seed in a Web Worker; the generator runs again. Its
  canvas is empty until the result arrives, so cut the wait in the edit.
- **Wireframe inspection:** the same geometry drawn as its mesh (`material.wireframe` switched on at capture).
- **Growth replay:** the shader's growth clock replays a form's recorded growth order. It is not a solver running.
  Only the existing still `28k-g5-growth.jpg` shows it; no new clip uses it.

**Study captures.**
- Recorded live from the study canvas at 2560 × 1440, then scaled to 1920 × 1080. Real time.
- Every action is timestamped in the original's `.log.json` in `media/`. The times below are seconds into the file.

### P0 · Procedural morphology: the generators (`03_morphology/`)

| # | File | Generator | Shows | In → out | Kind | Quality | Status |
|---|---|---|---|---|---|---|---|
| S1 | `03_P0-parametric-membranes_seeds-clay-wireframe__study28_realtime.mp4` | `/study/28`: `lib/morphology.js` on `traceForms.buildBlooms`, **the residents' membrane builder** | Four colonies from one generator; only their genomes differ. Seed 28 → 7 (2.5 s, grown 3.2) → 101 (5.7, grown 6.4). Clay at 8.9; Material at 11.9. **Wireframe 13.1–17.1:** the parametric surfaces' regular u–v grids | 0 → 18.6 | generation, then wireframe | forms smallish (board camera); S5 is clearer | **USE** |
| S2 | `03_P0-04Cp-SDF-surface-nets_seeds-clay-wireframe__study28h_realtime.mp4` | `/study/28h`, 04C′: `lib/morphologyMembrane.js`. One signed distance field joined by smooth-min, meshed by surface nets (`lib/isosurface.js`) | Seed 28 → 7 (2.5 s; empty until 18.8) → 101 (21.3; grown 34.1): three different bodies. Clay at 36.6. **Wireframe 40.8–44.8:** the fine triangulated isosurface | 0 → 2.5, 18.5 → 21.3, 34 → 46 | generation (13–16 s per seed in the worker), then wireframe | good | **USE** |
| S3 | `03_P0-02G5-swept-sleeve_seed-clay-wireframe__study28k_realtime.mp4` | `/study/28k`, 02 G5: `lib/morphologyGrown.js`. A sleeve swept along a course with rotation-minimising frames, on the sheet solver | Seed 28, a long low sweep → seed 7 (2.5 s, grown 3.7), a curled sleeve with a cup. Clay at 6.2. **Wireframe 10.4–14.4:** a very dense regular grid | 0 → 15.9 | generation, then wireframe | the seed-7 form sits right of centre; the wireframe reads best zoomed (S5) | **USE** |
| S4 | `03_P0-whorl-member-PBD-sheets_seeds-clay-wireframe__study28e_realtime.mp4` | `/study/28e`, 01: `lib/morphologyAiry.js`, genome `folded`, which the Habitat's whorls take their members from (`habitatComposition.js`). Layers solved together for contact by position-based dynamics (`lib/sheetSolver.js`) | Seed 28 → 7 (2.5 s, grown 4.3) → 101 (6.8, grown 8.4). Clay at 10.9. **Wireframe 15.1–19.1:** each solved sheet's triangle mesh | 0 → 20.6 | generation, then wireframe | good | **USE** |
| S5 | `stills/geometry-studies-wireframe-zoom/*_zoom2x.jpg` (4) | from S1–S4 | Each wireframe at 2× digital zoom of the 2560 × 1440 capture | stills | wireframe | strong | **USE** |
| S6 | `stills/geometry-studies-existing/` | earlier study boards (`docs/images`) | `28h-seeds-clay` / `-material`: 04C′ at seeds 28, 7, 101, four views. `28e-01-seeds`: 01 at the same seeds. `28k-g5-s28/s7/s101-clay`: G2, G4 and G5 at each seed. `28b-seeds`. `28k-g5-growth`: **growth replay** (the clock at 0.15–1), not generation | stills | seed variation | good | ALT |
| S7 | `stills/geometry-studies-existing/20-field-vs-record.jpg`, `30-aim.jpg` | M2/M4 (earlier) | **02's history-dependent orientation.** The cue's passage record summed since arrival (the history); 02 aimed toward the next colony (before) against along the cue's path (after), from the same places. b03final keeps `aim02` and `aim02Clear` (`lib/habitat.js:698`, `:849`), so its two G5s are aimed along the pre-arrival record | stills | earlier, documented | good | ALT |

**Not captured** (each would need new development):
- **Solver progression** (the position-based iterations; the isosurface meshing step by step): the generators return
  finished geometry, and showing intermediate states would mean instrumenting them.
- **G5 under a second history in the current world:** no route parameter changes the pre-arrival history; S7's M4
  board stands in.

### P0 · The same landmarks in the current Habitat (`03_morphology/`, also in `07_experience/`)

`/habitat/b03final`, clean, frame-stepped at 30 fps, real time. Eased arcs at visitor height with 0.8 s holds at
both ends; arcs chosen from six test angles for the clearest silhouettes.

| # | File | Landmark | Camera | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|---|
| L1 | `03_P0-landmark-02G5-pass__b03final_realtime.mp4` | the first 02 G5 (silk 3 → 4), centre about (−7.7, 5.7), 3 m tall | a 90° arc at 5.2 m, eye 1.5–1.65 m | 0 → 14 | world 9 → 23 s | strong silhouette; the sleeve opens into its arch | **USE** |
| L2 | `03_P0-landmark-04Cp-pass__b03final_realtime.mp4` | 04C′ at colony 9, centre about (−3.2, −17.0), 3.1 m tall | a 120° arc at 5 m, eye 1.5–1.65 m | 0 → 14 | world 24 → 38 s | porous chambers and the broad span | **USE** |
| L3 | `03_P0-landmark-whorl-pass__b03final_realtime.mp4` | the whorl at colony 0 (11 members), centre about (15.5, −8.3), 1.7 m | a 120° arc at 4 m, eye 1.35–1.5 m | 0 → 14 | world 39 → 53 s | the spiral of crested members; Bridgework arcs cross it | **USE** |

Not filmed (busier foregrounds in the tests): the whorls at colonies 1 and 4, the second G5 (silk 5 → 8) and the
04C′ at colony 10.

### P1 · An individual lifecycle (`05_lifecycle-exchange/`)

| # | File | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|
| R1 | `05_P1-resident-dormancy-to-waking-colony2-r2__b03final_ACCEL-x6.mp4` | Colony 2 resident #2 (0.56 m tall) from 1.45 m, eye 0.8 m, an almost fixed camera. Its stage, logged in the page during the capture: holding → **dormant at 141.6 s** (3.6 s into the clip) → **holding again, woken, at 268.9 s** (24.8 s). The baseline's figures are 141.2 and 268.8 s. Visible: its crest lowers into dormancy and rises after waking; matter moves along its root about 280 s (direction not verified) | 0 → 30 | **ACCEL ×6**, world 120 → 300 s | moderate: a small form and a gradual change | **USE** (mark ×6) |

The existing alternative is 5.14: b02f, colony 1 #2 asleep, receiving, fuller, waking and giving, in real time.

### P1 · Environmental fields (`04_fields/`, `stills/fields-existing/`)

| # | File | Shows | In → out | Time | Quality | Status |
|---|---|---|---|---|---|---|
| F1 | `04_P1-wind-velocity-field_DEBUG-colonyair__b03final_realtime.mp4` | `/habitat/b03final?debug=colonyair`, AmbientAir's own internal check. Over each colony, a grid of arrows from `airVelocity`, the field the dust, films and cue move in: grey unchanged, mint slowed, pearl rising. Recomputed once a second; the dust shows only air the colonies touch. Elevated drift (eye 5.5 m) over colonies 4 and 5 | 0 → 12 | real time, world 11 → 23 s | legible as a field at 1080p; thin arrows | **USE** |
| F2 | `stills/fields-existing/` | `06-steps.png`, **water-vein generation**: 1 the 2D splines in plan, widening to the mouth; 2 one projected onto the mesh; 3 the carved channel and its water. `06-flow.png`: Streams 0, Flow 0, Flow 1, same camera. `06-stream.png`. `05-history.png`: **the sediment history** at 0, 40 and 120 s, which colonies read. `08-plan.png`: a debug plot of water, the thicker sediment record and the roots. `07-p3r-debug.png`: F1's debug in Explore | stills | Studies 05–08 (Explore's earlier dark palette); the generators are the current ones (procedural audit §1–2) | good | **USE** (label them as studies) |

**Suggested use:**
- **0:55–1:20.** The generation sequence S1 → S2 / S3 / S4 (cut the waits), with S5's zoomed wireframes. Then L1–L3: the
  same generators' forms in the world.
- **1:20–1:35.** F1, then F2's `06-steps` and `05-history`.
- **Experience section.** L1–L3.

## Cover (2026-12-01, `cover/`)

All three are clean canvas captures of `/habitat/ahab9?at=2400`, the world held at 40:30, 1920 × 1080:

| File | Status | Shows |
|---|---|---|
| `cover_ahab9_long-view-colony1_1920.jpg` | **recommended (the long view)** | colony 1's formation from about 22 m: eye 2.2 m at (−3, 26), looking at (−11, 5), field of view 24°; a band of glass and residents with one tall translucent veil against layered mountains; the upper 40 % pale sky for the title |
| `cover-ALT_ahab9_long-view-colony1-wider_1920.jpg` | alternate (the long view, a little closer) | the same from (−1.5, 25), field of view 25° |
| `cover_ahab9_colony1-low-angle_1920.jpg` | alternate (close) | low under colony 1's formation: glass frills along the bottom, the residents' arches across the middle, the upper half lavender sky (room for the title) |
| `cover-ALT_ahab9_resident-veil-colony9_1920.jpg` | alternate, quieter | one tall resident veil, colony 9's formation and the horizon behind it |
| `cover-ALT_ahab9_colony1-light-shaft_1920.jpg` | alternate, busier | colony 1 crossed by the pink light shaft |

## Supplement (2026-12-01): the Atlas (optional, `atlas_SUPPLEMENT/`)

The pages as they are, with their typography, layout and navigation, at 1920 × 1080. Rendered in a separate headless
Chrome (no desktop capture), real time, eased movement. High-resolution stills of the four pages are alongside.

| # | File | In → out | Shows |
|---|---|---|---|
| A1 | `ATLAS-landing-entrance__realtime.mp4` | **1.0 → 9.5** | the landing; "Enter the Atlas" at 5.6 s dissolves into Five chapters |
| A2 | `ATLAS-five-chapters-to-life-cycles__realtime.mp4` | **0.5 → 9.0** | Five chapters; at 6 s the Life Cycles specimen opens into its chapter |
| A3 | `ATLAS-life-cycles-scroll__realtime.mp4` | **1.0 → 12.5** | Life Cycles, scrolling gently to "A resident's cycle" |
| A4 | `ATLAS-matter-exchange-scroll__realtime.mp4` | **1.0 → 12.5**, or **9.0 → 21.0** | Matter Exchange, to "The exchange" cycle; then on to "Arrival" |

Coherent with the final Habitat in palette, membrane language and type. Its images predate the Accreted Habitat
formations: an archive of the earlier stages, not the mature world.

## Historical media (not for the reel)

- **M3-era walks and gifs:** `docs/images/25-living-membrane-walk.mp4`, `26-colony-motion-walk.mp4`,
  `27-passage.mp4`, `27-sheath-walk.mp4`, and the gifs `10-*`, `11-drift`, `20-motion`, `28j-transmission`,
  `40-wake`.
- **M3E:** `docs/presentation/media/m3e-*`.
- **Process:** the comparison and review clips in `media/`.
- **External references (not ours; never in the reel):** `docs/references/Magic Carpet.mov` and
  `Visual_Research_Archive_v1/shylight-motion.mov`.

## Screen-recording the panel (optional, about 5 min)

1. Open `http://localhost:5173/` in a Chrome window, at the default world.
2. Press ⌘⇧5, then choose **Record Selected Portion**. Frame the window's canvas and panel. No microphone.
3. Repeat 2.1's changes in order, about 6 s apart: World seed 42 → 17 → 63 → 42; Elevation 2.7 → 4; Streams 2 → 0
   → 3; History 40 → 110; Colony seed 7 → 21; Membrane amount 0.5 → 0.85; Grow. Release each slider and let
   "Regenerating the world…" clear.
4. Save the recording under `docs/presentation/final/media/` as
   `explore_technical_parameter-regeneration_with-panel_screen_realtime.mov`.
