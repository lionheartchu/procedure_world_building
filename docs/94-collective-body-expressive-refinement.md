# 94. Collective body: expressive refinement (C06)

> **Status: checkpointed as an exploratory visual prototype (2026-12-05); its expressive behaviour is not approved.**
> Your review: the structures visibly move, but what they are doing is still hard to read; renewal shows mostly
> through residents appearing and disappearing. Study 95 turns to functional participation (C1). It refines Study 93 (`5b2392b`, the initial collective-body
> prototype, whose direction you approved) on the same switch, `?collective=live`. It is representational: the
> simulation, the matter ledger, W2 weathering, the farewell, the Accreted Habitat's mechanisms, Study 91's Afterglow and
> the approved release are untouched. C1 and C2 (functional participation) are kept for the next stage, not
> implemented.

*2026-12-04 · Phase II, C06, research branch. ahab12, seed 0, the page's world.*

## 1. What changed from Study 93

Study 93's vitality was largely an occupancy signal, and its differences were too subtle. Study 94 separates the body's
condition into three aspects, each from the simulation's own record, and gives each its own visible channel.

| Aspect | What it follows | Time scale | What it shows |
|---|---|---|---|
| **Maintenance** | sustained living presence: living residents, dormant ones counting fully (2 or more = fully maintained) | about 40 min; landmarks about 2 h | integrity: whether the body keeps its form |
| **Activity** | what its inhabitants are doing now, in their own terms (LifecycleLayer's awake and asleep fills): awake by fill; dormant, resting; losing ground (Study 92's starving), lower; filling, higher | about 6 min | how it moves (active, resting) and its own light |
| **History** | weathering: accumulates while the body is not maintained, mends slower still while it is well maintained. Renewal: carried by each pioneer, a resident born into a weathered or unmaintained body | weathering 3 h (mending 8 h; landmarks 6 h and 16 h); renewal rises over a pioneer's first quarter hour and fades 30 min after its end | glass remains and worn edges; a local return |

**Dormancy is not decline.** Seed 0's 24 h record (§3) puts inhabited colonies' activity at 0.28–0.53 (10th to 90th
percentile) after the first hours. That is Study 92's dormant equilibrium. A resting body (about 0.4) is therefore drawn
close to as placed, about 92% of its held light. An active one is fuller, a quiet one quieter. Its form stays intact
either way, because form follows maintenance, not activity.

## 2. The expressive range

### A. Tension, posture, silhouette

Study 93 lowered every structure alike. Its report gave the cap inconsistently, as "an eighth" in its table and "a
fifth" in its text. The code capped the settling term at 0.2 of a structure's height, and added a droop of its upper
part (up to about another 5% of a 1.5 m structure) and a small lean. Study 94 replaces the uniform lowering with
differentiated loss of tension:

- **Each structure declines in its own way,** by its own hash:
  - **upright remains** (about 30%): barely bend, as long-lived architecture;
  - **softening** (about 40%): fold from low on, up to about 30°;
  - **folding** (about 30%): fold from higher up, up to about 55°.
- **Only the length above its fold bends,** about the fold, so the part below it stands on.
  - Bending grows toward the top and varies along the sheet's width, so a rim wavers as a wilting leaf's does instead
    of the sheet leaning as one flat pane.
  - Parts that spread low stay where they lie, and nothing passes below its foot.
  - Two earlier drafts failed. Rotating whole offsets drove low, spreading sheets into the ground as spikes. Bending
    whole heights about the foot swung tall sheets out like levers.
- **Structures open outward,** away from their colony's centre with their own variation, like a loosening bloom. Their
  sheets do not cross into a tangle.
- **Decline saturates gradually:** 0.8 × weathering + 0.25 × lack of maintenance, so parts of one abandoned body
  differ.
- **Settling is small,** at most 6% of height. The silhouette changes by bending, not by sinking.

### B. Active breathing versus passive movement

The difference is in the character of the movement, not only its amplitude:

- **Active (living tissue)** moves itself. It gathers (draws itself up and a little in, its held air fuller), holds,
  then unfolds again:
  - each structure on its own period and phase, so none move in step;
  - the motion travels from its foot up, showing that it originates inside the tissue;
  - awake, quicker and deeper (about 20 s); resting, slower and shallower (about 33 s at the equilibrium's usual
    activity, up to about 40 s when quiet), as the residents breathe;
  - living tissue also resists the existing drift (its sway reduced by up to 45%).
- **Passive (weathered remains)** is moved only by the air:
  - gusts cross the colony, reaching neighbouring remains in turn along the wind;
  - the existing drift is amplified (up to 1.6 times);
  - loosened free edges flutter.

  A first pass let remains move about three times as far as resting tissue at their tips, and they risked reading
  livelier than the living. Tamed, they move about twice as far: loose, given to gusts and flutter, never gathering.
  Whether that still reads too lively is for your eye in the previews.

### C. Local renewal

- **Renewal belongs to each pioneer.** It reaches 0.8 m around a newborn and grows to 2.5 m as the pioneer holds on.
  Within that reach, structures regain tension, optical depth, held light and active movement.
- **The worn edges stay,** inherited.
- **Weathering mends only under sustained maintenance,** over hours.

So a short-lived newborn lights a small area that fades again after its end, while the rest of the body stays visibly
old. A sustained recovery instead raises maintenance and slowly mends the whole body.

### D. Optics

Study 93's glass remains are kept and strengthened against living tissue:

- **Living tissue:** intrinsic light (held light that rises with activity and a little with each gathering), full
  optical depth.
- **Remains:**
  - reflected light only (the pale sky in their curves, a clear delicate edge);
  - clear faces, denser and a muted cool violet along long paths;
  - held light turned to a cool pearl.
- **Worn edges** are antialiased by their screen width. A far sheet's edge is soft, never serrated.

### Landmarks and ground tissue

- **Landmarks stay in the body as long-lived components:**
  - they read slower terms (maintenance over 2 h, weathering over 6 h, mending over 16 h);
  - their silhouette is kept: about a third of the bending;
  - their movement is about 60%.

  Their cue (02), transmission and visitor response are separate channels and unchanged.
- **The ground tissue is not changed in this iteration.** A colony-wide ground response risks the uniformly tinted
  region the brief warns against. It is the next representational candidate (§8).

## 3. The conditions through seed 0's day

![Every colony's maintenance, activity and weathering over 24 h, with pioneers; and six colonies' traces](images/c06-s94-conditions.png)

*From a headless run of the same observer (`research/c06/s94_states.mjs`), installed before the world is built, as the
page installs it.*

- **Colony 4 (continuous):**
  - maintenance stays at 1;
  - activity moves between about 0.3 and 0.6, typically about 0.4, with 0.42 at Study 92's 9:18 decline peak;
  - its body keeps its form and rests, as you asked.
- **Colony 7 (abandoned from about 1 h):**
  - maintenance falls within about an hour;
  - weathering reaches 0.65 by 5:00 and 0.99 by 16:00;
  - its landmark terms lag (0.56 at 9:00, 0.86 at 16:00).
- **Colony 5 (renewal attempts):** three pioneers, at about 5:47, 6:33 and 12:38. Each lives about half an hour or
  less; renewal rises around it and fades. Maintenance never passes about 0.2, and weathering stays about 0.96.
- **Colony 0** (pioneers at 4:18, 4:45, 5:17) is the clearest example of repeated attempts. Renewal reaches 1 and
  maintenance 0.36, while weathering stays near 0.7 and keeps climbing once they are gone.
- **Colony 6 (marginal):** one resident at a time keeps maintenance just under half. Its weathering creeps upward
  through the gaps between generations (0.23 by 17:20).

## 4. Evidence in the Habitat

### 4.1 Against Study 93, same camera

![Four colonies at visitor height: as drawn today, Study 93, Study 94](images/c06-s94-same-camera.jpg)

- **Abandoned colonies 7 and 5 now change silhouette at visitor height:**
  - their tall sheets fold over, outward;
  - their films are clear glass with delicate edges;
  - colony 5's large 02 landmark keeps its silhouette, slower and long-lived.
- **Colony 4 (continuous, resting) is drawn as placed.**
- **Colony 6 (marginal) is barely different;** it is honestly the least legible case.

### 4.2 Close: material and morphology

![Colony 4 at 9:18: as drawn, resting, staged active, staged abandoned; colony 7 at 16:00, as drawn and with the collective body](images/c06-s94-close.jpg)

- **Colony 7's tall sheet** folds at mid-height into clear glass with a clean crease. Its lower part stands on.
- **At colony 4,** resting and staged-active stills are nearly alike: their difference is in motion (§4.4). The staged
  abandonment opens its sheets outward.

### 4.3 Renewal within an older body

![Colony 5's 12:38 attempt, close: as drawn, then 12:45, 12:55, 13:05 (the pioneer gone), 13:25](images/c06-s94-renewal-colony5.jpg)

![Colony 0's run of pioneers, visitor height: 4:30 as drawn, then 4:30, 5:00, 5:25, 6:30](images/c06-s94-renewal-colony0.jpg)

- **The tall sheet beside colony 5's newborn stands full and lit while the pioneer lives,** while the films around it
  stay glass remains.
- **Half an hour after its end, it folds back over.** One short-lived newborn lights a small area and does not restore
  the body.

### 4.4 Motion

![The labelled real-time review copy, one frame: colony 4 resting, colony 7 passive remains, colony 5 a pioneer among remains](images/c06-s94-motion-grid.jpg)

**Real-time previews** (`docs/presentation/final/media/`, seed 0, live history, 40 s each, fixed camera at eye height):
- **Colony 4 resting** (9:18): `ahab12-collective94_technical_s94-colony4-continuous-resting-0918_realtime.mp4`
- **Colony 7, passive remains** (9:00): `…colony7-passive-remains-0900_realtime.mp4`
- **Colony 5, a pioneer among remains** (12:48): `…colony5-pioneer-renewal-1248_realtime.mp4`
- **The labelled 2 × 2 review copy:** `ahab12-collective94_compare_s94-resting-passive-renewal_realtime.mp4`

**Accelerated history preview, labelled: 120 × simulation time, the drawing in real time.** Colony 5, 12:20 → 13:50 in
45 s (`…colony5-renewal-attempt-1220-1350_speed120x.mp4`, with a labelled, clocked copy):
- abandoned;
- the pioneer born 12:38;
- its surroundings re-tensioned and lit (renewal 0.92–0.98 at 12:50–13:00);
- the pioneer gone by 13:00;
- the structures folding back by 13:30;
- weathering 0.96 throughout.

**The character of the movement** (supporting measurement only: motion energy in the structures' band, same region of
each fixed-camera clip):

| Clip | Slow (< 0.05 Hz: the gathering) | Gusts (0.05–0.15 Hz) | Fast (0.15–0.6 Hz: flutter) |
|---|---|---|---|
| Colony 4, resting | 67% | 27% | 5% |
| Colony 7, passive remains | 47% | 31% | 18% (+4% above 0.6 Hz) |

**Not yet watched by you;** I could only measure them. Your eye should judge:
- whether the remains' sway reads as passive or too lively;
- whether the resting gathering reads as alive but quiet.

### 4.5 Unlabelled, visitor height

![Four colonies, unlabelled](images/c06-s94-unlabelled.jpg)

*Key at the end of §7.*

## 5. Performance

**The walk.** A visitor at eye height crosses into colony 4's overlapping membranes and on toward colony 5, over 240
frames. Each render is synchronised with a 1-pixel read, so its time includes the GPU's. The render loop's own frames
were then timed with the world running. Setup: headless Chrome (Metal through ANGLE) on this MacBook, 1920 × 1080,
world minute 1. The scene has 2.82 million triangles and 116 draw calls; the collective body runs on 298,327
architecture vertices.

| Run | Synced render, mean | p90 | p99 | Render loop |
|---|---|---|---|---|
| As drawn today, 1 | 11.45 ms | 17.0 ms | 20.5 ms | 16.66 ms (60 fps) |
| Collective body, 1 | 12.47 ms | 17.7 ms | 22.5 ms | 16.65 ms (60 fps) |
| As drawn today, 2 | 11.36 ms | 16.3 ms | 20.8 ms | 16.67 ms (60 fps) |
| Collective body, 2 | 11.21 ms | 15.3 ms | 19.3 ms | 16.67 ms (60 fps) |

**About 0–1 ms a frame, within run-to-run noise** (pairs averaged: +0.4 ms, about 4%). Both hold 60 fps.

The vertex stage loops over 16 colonies and 32 residents per vertex, but only on the architecture, and the work
vanishes against the fill of overlapping translucent films. No optimisation is needed now. If one became necessary, the
first steps would be:
- baking each structure's colony weights into an attribute (two lookups instead of 16);
- skipping the resident loop for structures beyond any resident's reach.

Not measured: a real windowed browser with vsync, other machines, and the development server, which is known to stall
on hot reload.

## 6. Process and resources

**Process.** Every capture ran one at a time, through the hardened harness (one reused profile, PIDs, signal and crash
handling, a hard time limit). The headless state runs were bounded by an alarm.

Two runs needed a second attempt:
- a capture chain stopped on purpose, to refine the folding;
- two captures that outlasted the old 5-minute load wait (fast-forwarding to about 12:30 takes about 12 minutes).

The wait is now 15 minutes, with a clean failure if the page never arrives. The end-of-study process status is in the
report.

**The scratchpad: a categorised cleanup list.** It is at `CLEANUP_LIST.md` in the scratchpad, about 300 lines, every
item by explicit path. **Nothing was deleted.**

| Category | Size | Proposed |
|---|---|---|
| Per-run browser profiles (60; the old harness made one per capture) | 9.07 GB | remove (cache only) |
| Videos byte-identical to files in the media folder (75, matched by MD5) | 2.17 GB | remove (duplicates) |
| Raw `.h264` streams with their `.mp4` beside them (38) | 1.80 GB | remove (same stream) |
| In-page recorder chunks (`.partN`) whose assembled `.mp4` exists (43 sets) | 2.13 GB | remove (assembled) |
| Frame sequences of the encoded and filed Study 91–93 previews (11 folders) | about 1.0 GB | remove (encoded) |
| **Redundant in all** | **about 16.2 GB** | |
| Videos found only in the scratchpad (44, among them unpresented and superseded walks), unassembled chunks (7 sets), one frame folder of unclear origin | about 1.8 GB | **review**: possibly the only copy |
| Research stills and figures, data and logs, scripts, the harness's one profile | about 2.5 GB | keep (raw evidence and tooling) |

**Spotlight, without elevated privileges.**
- **The load is in the index store itself.** `mds_stores` (root) has run at about 98% CPU for nearly nine days.
- **Not importing our files:** the user-side import workers (`mdworker_shared`) were idle and held none of the
  project's files across six samples.
- **What its log shows** (5 minutes): mostly query handling, plus flushes of macOS's semantic vector index. Few clients
  checked in (three short-lived processes in 10 minutes).
- **The scratchpad is not indexed:** Study 93 found no indexed images in it.

So the constant load is not research files being imported, as far as can be seen without root. More would need
`sudo fs_usage -w -f filesys mds_stores`, run by you.

**Within the indexed project,** the folders this research writes most often are:
- `react-app/dist` (rewritten by every build);
- `research/*/runs` (bulk JSON);
- `docs/presentation/final/media` (large videos);
- `docs/images`;
- `.git`.

**If you want to reduce indexing work (your decision; nothing changed):**
- add `react-app/node_modules`, `react-app/dist`, `research` and `docs/presentation/final/media` under System Settings
  → Spotlight → Search Privacy;
- or let future research runs write into folders named `*.noindex`, which Spotlight skips.

If the index store stays pinned after that, rebuilding the index (`sudo mdutil -E /`) is the usual remedy. That is also
yours to run.

## 7. Assessment

**Most successful:**
- **Long absence now changes the silhouette at visitor height.** Abandoned colonies' tall sheets fold over, outward,
  above a fold line; their lower parts stand on; their films become glass remains. In same-camera comparisons this is
  plain. Unlabelled, an abandoned colony stands apart from a resting core colony: its forms are folded and clear, where
  the core's are dense and luminous.
- **Dormancy is no longer decline.** A continuously occupied colony keeps its morphology through the 9:18 low (activity
  0.42, maintenance 1). Study 92's ordinary equilibrium is drawn as resting, close to as placed.
- **Movement differs in character.**
  - Living tissue gathers and unfolds itself, slowly and coherently: two-thirds of its motion energy sits below 0.05 Hz
    in the resting clip.
  - Remains are moved by the air: more of their energy is in gusts and flutter.
- **Renewal is local and does not restore.** A pioneer lights the structures near it, and they fold back after it is
  gone. Maintenance never rises, so the body stays visibly inherited.
- **Landmarks keep their silhouettes** and change slowly.

**Still difficult:**
- **Renewal and marginal conditions in a single frame.** A renewing colony seen once reads as an ordinary colony: the
  return of life is only legible against the colony's own weathered past (in sequence, or in motion as active tissue
  beside passive remains). Colony 6's marginal condition is barely visible.
- **Resting against active** shows mostly in motion. Seed 0's equilibrium is almost never active after the first hour,
  so the active state is rarely seen live.
- **Strands** change only optically; their geometry (anchored along their own centre lines) carries no posture.

**Convincing enough to proceed toward functional participation?** Visually, the collective body now carries
continuous, abandoned and long-abandoned conditions perceptibly. Renewal reads in sequence and in motion. Representation
alone has nearly reached its useful range here, because the remaining ambiguity is ecological. Pioneers live about
half an hour or less, and nothing in the world lets an abandoned body recover.

That is exactly what C1 (the body as a store) and C2 (the body as a reach) would address. If either let a pioneer
persist, maintenance would rise and weathering would mend, and the body would show a true recovery, which this
iteration can only promise.

**My recommendation: proceed to a headless C1 test,** with the visual layer as it stands.

## 8. Next (kept, not started)

**C1 (the body as a store)** and **C2 (the body as a reach)**, as proposed in doc 93 §5, with their ledger accounting:
- test headlessly against Study 92's baselines before any adoption;
- the collective body's appearance would then follow the matter it really holds, alongside maintenance and activity.

**A restrained ground-tissue response** beneath the structures is the next candidate on the representational side.

*Key to §4.5: A, colony 5 at 12:55, renewing (a pioneer among old remains); B, colony 7 at 16:00, abandoned for about
15 hours; C, colony 6 at 17:20, marginal; D, colony 4 at 9:18, continuous, its residents dormant (resting).*

