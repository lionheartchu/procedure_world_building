# 93. Living architecture and collective bodies (C06)

> **Status: checkpointed as the initial collective-body prototype; the direction is approved for further development
> (your review, 2026-12-04), refined in Study 94 (doc 94).** A visual prototype, isolated and reversible
> (`?collective=live|staged` on a Habitat route; off everywhere else). It is representational: nothing in the
> simulation, the matter ledger, the lifecycle, W2 weathering or the farewell changes. Approach C, functional
> participation, is a proposal awaiting your decision. The approved release and Study 91's Afterglow are untouched.

*2026-12-04 · Phase II, C06, research branch. Study 92 was checkpointed first (`6a19e16`). ahab12, seed 0, the page's
world.*

## Why

Study 92 found the ecology barely visible at visitor height. Your own review sharpened the finding: the large
translucent membranes you read as the living residents are mostly **colony architecture**. It does not take part in the
lifecycle, while the simulated residents fill under half a percent of a visitor's view.

## 1. What draws the Habitat, and what drives it (audit)

This is from the code (an audit of every layer mounted for ahab12); `Habitat.jsx`, `ScatterLayers.jsx`,
`AccretedHabitat.jsx` and others are cited in the research notes. Shares of a visitor's view are from Study 88's audit:
cameras 1.25 m over a colony's feet, 4.5–6 m away, each material class hidden in turn.

| What a visitor sees | Driven by | Changes after it is built | Share of a visitor view |
|---|---|---|---|
| **Residents** (forming, standing, dormant sheets; ended contours and their farewell) | the lifecycle, every step | yes: the simulation's own states | ≤ 0.5% |
| **Bloom films**: the colonies' large translucent membranes (anchor frills, secondaries, footings) | **placed once** from the world's 40-second sediment history, sized by each site's "maturity" | no: a slow sway and a static glow only | most of the 7–33% "architecture films" |
| **Bridgework**: strands and arches, crossing films, tendril sheaths | placed once (as bloom) | no: sway; the tendrils attend to the visitor, not to residents | in the films' share, plus solids |
| **Ground tissue** (the colonies' skins and veins), beads, shards | placed once | no | 4–11% (tissue, solids, beads) |
| **Landmarks**: whorls, the 02 grown membrane, 04C′, the encounter veil | placed once at mature colonies (02 aimed along the pre-arrival cue record) | 02's films follow the live cue; 04C′ is dormant in this view; the veil dents for the visitor | in the films' share |
| **Accreted Habitat**: formations, glass bodies, their ground skins, crystals | **grown read-only from the recorded matter (`lain`)**, every 0.5 s; tiles never un-grow; a body sinks back as the matter under it is taken up, and keeps clear of living feet | yes, slowly, from history | 1–3% (formations); skins in deposits |
| **Deposits** (residue infusion), films in flight, vein network, parcels in transit | live simulated matter; the veins rebuilt from living residents' feet | yes, live | 3–10% (deposits, skins) |
| **Terrain, water, sky, air** (wisps, haze, dust) | placed once (terrain), or visual (air reads the commons' cue) | the tide; air in motion | terrain 61–67%, water, sky and air about 30% |

**What this means.**
- **The architecture is the residents' own form family, frozen.** The first residents are the three tallest bloom
  secondaries of each site, withheld from the architecture, and later residents grow in the same language. So the
  architecture reads as more residents, and nothing in it answers to the life around it.
- **Only two systems carry ecological history.** The accreted formations grow from recorded matter, read-only. The vein
  network follows living feet. Neither is large at visitor height.
- **Colony architecture can respond without new geometry.** It is drawn by the shared form materials (films, strands,
  beads), one material per layer for all colonies, with no colony attribute. But every structure knows where it stands
  (its anchor), so a **position-keyed field of colony states** can reach it, as the history field already does for its
  staged studies.

**Respond or stay permanent:**
- **Should respond:** the bloom films (the largest presence and the most "alive" reading), Bridgework strands and films,
  beads.
- **Should stay as they are:** the landmarks, the formations (already history-driven) and the terrain. The ground tissue
  is a later candidate.

## 2. Three relationships between architecture and life

**A — Responsive architecture.** The structures mirror the living around them now. This is legible but shallow: a
colony would look as alive as its residents this minute, and one ending would ripple through it.

**B — Collective body** (the prototype). Each colony's architecture is its collective body, longer-lived than any of
its residents. Its condition follows the colony's sustained life and history, not its instantaneous count:
- **Vitality** is the living residents' presence (each weighted by its fill), eased twice: over about 8 minutes (fast)
  and 45 minutes (slow). One resident's end does not undo the colony.
- **Weathering** accumulates while the colony stands empty, over hours (time constant 3 h). It recovers more slowly
  still while the colony is inhabited (8 h), so history stays in the body.
- **Renewal** is raised when a resident is born after an absence, and fades over an hour and a half.
- **Each structure is its own:**
  - by a hash of where it stands, each takes its own mix of the fast and slow vitality;
  - each is weighted by the living within a couple of metres (the newborn's freshness among them);
  - life close by holds weathering back.

  So one colony holds taut living parts, slack parts and weathered remains at once, and renewal reactivates parts of an
  old body rather than resetting it.

The visual channels act on the structures' own form and material. There are no tints and no labels:

| Condition | Tension and posture | Motion | Material |
|---|---|---|---|
| Living | stands as placed | a slow breath, each structure its own period (21–36 s) and phase: never together | full held light and body |
| Life thinning | slackens from the top, each its own way | the breath fades | thinner, quieter light |
| Long absence | settles lower: a remains' posture, never flat | still (air only) | clear and still; its free edges weathered into lace along a pale mineral front |
| Renewal | parts near the newborn re-tension first | breath returns there | old tissue reactivated, clearer, beside weathered remains |

These states are **driven by recorded history** (`live`), or set by hand for **staged endpoints** (`staged`), which
were used to set the range first.

**C — Living formation** (a proposal, §5). Selected collective tissue would hold real matter: drawn from the colony's
circulation in good times, released in hard times. This is functional participation, with a ledger, and it needs your
decision before any rule changes.

## 3. The prototype (B, representational)

**Switch:** `?collective=live` on a Habitat route, used here on `/habitat/ahab12?world=ref&collective=live`. It is off
everywhere else, where nothing of it is compiled or runs.

**What it reads.** A read-only observer runs after each simulation step (`Lifecycle.prototype.stepOnce`), so the state
is exact under `?at=` fast-forward and identical to a headless run. Per colony it keeps vitality (fast and slow),
weathering and renewal (§2). Every frame it publishes these, with the living near the architecture, as shared uniforms.
It writes nothing back.

**What responds:**
- the colonies' bloom films;
- the Bridgework strands and films;
- beads;
- the landmarks (whorls, the 02 membranes, the transmit forms).

These are the large translucent membranes you read as alive. Residents are excluded by construction: they compile with
`WEATHERING`, and the block is `#ifndef WEATHERING`. Ground tissue, deposits, formations, terrain and air are
unchanged.

**Per structure:** read at the point it grows from (its anchor), so a whole sheet moves as one and its neighbour
differently.
- **Vitality:** the colony's, each part with its own mix of recent and long-term vitality, a little fuller where
  residents stand, and re-tensioned near a newborn.
- **Weathering:** the colony's, each part at its own pace, held back where life is close.

| Channel | Living | Thinning | Long absence | Renewal |
|---|---|---|---|---|
| Posture (in proportion to its height) | as placed | slackens, its upper part easing over in its own direction | settles lower, at most about an eighth | near the newborn, re-tensioned |
| Motion | breath: films billow (held air), strands re-tension; periods 21–36 s, never in phase | breath fades | still (air and tide only) | breath returns near the newborn |
| Held light (`layered`, `emit`) | as native | quieter | given over to its optics | fuller near the newborn |
| Optics (films) | as native | a little clearer | Study 84's approved optics, muted: clear face-on, denser along long paths (its folds and turns) and a muted cool violet there, a broad low luster | the weathered body around the reactivated parts |
| Strands | glassy, as native | quieter | frosted: their own colour a little lighter, the glassy rim softened | as their colony's |
| Integrity | whole | whole | its free edge dissolving inward, softly and unevenly, by at most about a third of its edge band | the frayed edges mend over hours, not at once |

**Files:**
- `react-app/src/lib/collectiveBody.js` (new): the observer, the state, the uniforms and the GLSL.
- `components/CollectiveDriver.jsx` (new): publishes the state, plus `window.__collective` for studies.
- `lib/formMaterial.js`: a `collective` option and its vertex, film and strand blocks.
- `ScatterLayers.jsx` and `Habitat.jsx` (`Formation`): the option on the colonies' own layers and landmarks.

Removing the query parameter removes it all.

## 4. What it looks like

### 4.1 The expressive range, staged first

![Colony 4's architecture under staged states, one camera; and colony 7 abandoned](images/c06-s93-staged-range.jpg)

*Staged visual prototypes, not simulated conditions. World minute 1, seed 0; one colony's state set by hand and the
rest of the world as recorded. Colony 4's own residents stand there throughout, and in the staged abandonment the life
near them is set aside.*

It took five rounds to get here. Each failed in an instructive way:
1. **Barely visible** (mean pixel change 0.2–0.5). The largest membranes at a colony are its landmarks (colony 4's
   whorl, the 02 membrane, the transmit arch at colony 11), which the first pass left out.
2. **Legible but destructive.** The weathered films were cut back from the edge until whole sheets vanished, and the
   strands went grey. That is mud.
3. **Bone.** The strands went chalk-white (an absolute pale target, far brighter than the strand), the brightest thing
   in view. The lace read as crackled cellophane, and the posture dropped by a third, so the structures wilted.
4. **Smoke.** With their held light removed, the weathered films came out darker than the sky behind them, as grey
   streaks.
5. **Glass remains** (kept). Study 84's approved optics, muted:
   - their light comes from reflection, not emission: the pale sky in their curves and a clear, delicate edge;
   - their held light turns to a cool pearl;
   - their free edge wears back unevenly to a clean lip.

   Additive throughout, so a weathered film can never darken what lies behind it.

### 4.2 Driven by recorded history (seed 0)

| Moment | Colony | Living | Vitality (fast/slow) | Weathering | Renewal | Reads as |
|---|---|---|---|---|---|---|
| 0:30 | 7 | 2 | 0.37 / 0.55 | 0 | 0 | weakening |
| 2:00 | 7 | 0 | 0 / 0.09 | 0.33 | 0 | newly empty |
| 5:00 | 7 | 0 | 0 / 0 | 0.75 | 0 | abandoned |
| 9:00, 16:00 | 7 | 0 | 0 / 0 | 0.94, 0.99 | 0 | long abandoned |
| 5:00–12:00 | 4 | 4 | 0.99–1.06 | 0 | 0 | continuous, through 9:18's decline peak |
| 10:00 | 5 | 0 | 0 / 0 | 0.89 | 0.10 | abandoned |
| 12:50 | 5 | 1 | 0.18 / 0.06 | 0.93 | 0.87 | **renewing**: a newborn among remains |
| 14:00 | 5 | 0 | 0 / 0.02 | 0.94 | 0.40 | the attempt over |
| 16:00 | 5 | 0 | 0 / 0 | 0.97 | 0.10 | abandoned again |
| 9:00, 12:00, 16:00 | 6 | 1 | 0.13–0.23 | 0.02–0.14 | 0.78–1.0 | marginal: weak, repeatedly renewing |

![Every colony's collective body over 24 h, and the four test colonies' states](images/c06-s93-states.png)

*From a headless run of the same observer (`research/c06/s93_states.mjs`), installed before the build as the page
installs it. It matches the page's own states at all 17 captured moments exactly.*

**What the record shows:**
- **Colony 5's 12:38 recolonisation was a brief attempt.** One newborn, gone by 14:00. The body shows it truly: the
  structures near the newborn regain held light and tension inside a body still weathered from five hours of absence.
  Then the colony returns to its remains. A continuous colony never looks like this.
- **Colony 4 reads as continuous even at 9:18,** when all four of its residents are dormant (Study 92's decline peak).
  Presence counts the living, weighted by fill, so dormancy barely registers. This is a design choice (see §6).
- **Weathering accumulates over hours** (colony 7: 0.33 at 2:00, 0.75 at 5:00, 0.94 at 9:00) and mends slower still.
  The lasting presence of history the brief asked for is there.
- **Colony 6's single resident keeps its body weak and renewal raised:** a colony struggling to hold on.
  - A newborn arrives about every hour, Study 92's generation beat.
  - The brief gaps between generations add weathering that mends more slowly than it came, so a marginal colony slowly
    accumulates absence (0.8 by 23 h).
- **Over 24 h the world holds three kinds of history.** Colonies 1, 4 and 12 hold continuously. Colonies 0, 2, 7, 9
  and 11 weather toward their ceiling. Colony 3 weakens between 6 and 13 h and renews, colony 5 makes three brief
  renewal attempts, and colony 8 renews after its early decline. The body makes these histories visible; it does not
  create them.

*Same camera per colony across time, visitor height. The first panel is the colony as drawn today; the others show the
collective body driven by the recorded history. The states are the observer's own at that moment.*

![Colony 7 over 16 hours: weakening, then weathering in absence](images/c06-s93-history-colony7.jpg)

![Colony 5: abandoned, the 12:38 renewal attempt, abandoned again](images/c06-s93-history-colony5.jpg)

![Colony 4: continuous, through the 9:18 decline peak](images/c06-s93-history-colony4.jpg)

![Colony 6: marginal, one resident](images/c06-s93-history-colony6.jpg)

- **Colony 7** lowers and clears gradually between 2:00 and 5:00, then holds: weathering is near its ceiling by 9:00.
- **Colony 5's renewal** shows in sequence: at 12:50 the sheet by the stem regains body, and the large 02 membrane is
  a little fuller. By 14:00 both have faded back. In a single frame, the newborn's effect is subtle.
- **Colony 4** stays as drawn throughout.

### 4.3 Motion

![What moves at colony 4 over 36 s of drawing time: as drawn today, thriving, abandoned](images/c06-s93-motion.jpg)

*Staged at colony 4, world minute 1, fixed camera, the world paused. 12 frames, 3 s of drawing time apart. The maps
show each pixel's standard deviation across them.*

**Motion is the strongest cue across colonies:**
- **The architecture already moves today** (13.8% of the view): a slow sway at its edges, the tide, the air.
- **The living body breathes:** whole film bodies billow, each on its own period and phase. Moving area rises to 18.9%,
  about a third more.
- **An abandoned body only sways** (15.2%), at its edges. It is not frozen; the air still moves it.

**Real-time previews** (`docs/presentation/final/media/`, seed 0, world 9:00:00–9:00:40, recorded history):
- `ahab12-collective_technical_s93-colony4-continuous-0900_realtime.mp4`
- `ahab12-collective_technical_s93-colony7-abandoned-0900_realtime.mp4`
- the side-by-side review copy
  `ahab12-collective_compare_s93-colony4-continuous-vs-colony7-abandoned-0900_realtime.mp4`

All three are 40 s, about one to two breaths. **Not yet watched by you.** I could only measure them, not view them.

### 4.4 Could an unfamiliar observer tell continuous, abandoned and renewing colonies apart?

![Three colonies at visitor height, unlabelled; top as drawn today, bottom with the collective body](images/c06-s93-unlabelled.jpg)

*Seed 0, live history, visitor height (eye 1.25 m, about 5–6 m from each colony's centre). The key is at the end of
this section.*

**Honestly: in stills, only partly.** Each colony's condition is clear against its own drawn self (top row against
bottom). Across colonies, a single frame differs more by composition than by condition:
- abandoned C sits lower and clearer, with glassy edges;
- renewing A shows a little more body near its stem;
- continuous B is as drawn.

An observer told what to look for would sort them. An unfamiliar one, from stills alone, probably would not.

**In motion, more likely:** a living colony breathes and an abandoned one only sways. The previews are the evidence
for this, and need your eye.

**What would make stills legible without breaking the principles:**
- more settling (the cap is a fifth of a structure's height; more approaches collapse);
- a fuller held light in living colonies than the drawn baseline (today ×1.15);
- extending the body to the ground tissue under each colony, so the place carries the condition too.

Each trades against "preserve the native Habitat"; see §6.

*Key: A colony 5 at 12:50, renewing (a newborn among five hours of remains); B colony 4 at 12:00, continuous; C colony
7 at 16:00, abandoned for about 15 hours.*

## 5. Approach C: what functional participation would mean (a proposal, nothing implemented)

Approach B above is **representational**: the architecture shows what the simulation already did. It holds no matter,
and removing it changes nothing in the ecology. Approach C would make the architecture **hold real matter**, and this
section accounts for that before any rule changes, as you asked.

**The ledger today.** Matter lives in five places: living bodies, films in flight, the residual on the ground, old
contours, and what left the field. It only moves between them, and the total stays 9.4734 (Study 92 §5). Study 92
measured the circulation:
- living matter turns over every 16–17 minutes, mostly through neighbours' upkeep and the remains of the dead;
- births in the core are limited by the colony cap and cool-down, **not by matter**;
- abandoned colonies stay empty because **their ground never gathers a newborn's share** (best 0.79–0.92 of it);
- **about a fifth of the world's matter lies beyond any colony's reach** and grows slowly: the one sign of long-run
  exhaustion.

So a functional collective body matters only where matter is the limit: at the margins and across the gap of reach.
Two candidate mechanisms follow, each with its full accounting.

**C1: the body as a store (the remains feed what comes next).**
- *Source:* a share of the living's upkeep, which today goes into a ring around each foot where neighbours take it up.
  A share of it would go into the colony's body instead.
- *Storage:* a new ledger place, `held` per colony, capped by the size of its architecture.
- *Release:* back into the residual within residents' reach. Slowly while the colony lives; faster when its living
  are starving (a buffer); steadily over a long absence (decay).
- *Consequences:*
  - In good times, neighbours get less upkeep to take up, so lives may shorten in the core.
  - In hard times, endings may be delayed.
  - After an abandonment, the remains release matter into the ground that could reach a newborn's share. Renewal
    would then come from the colony's own history, which is the brief's "what remains becomes a condition for what
    comes next".
  - Caveat: colonies 7 and 11 emptied in the first hour, so they would hold almost nothing unless the arrival's
    endowment were split between bodies and architecture. That is a change to the initial state, still conserved.

**C2: the body as a reach (reclaiming the unusable fifth).**
- *Source:* residue lying within the architecture's footprint but beyond every resident's reach, taken up slowly.
- *Storage:* `held` per colony, as in C1.
- *Release:* into the ground where newborns form.
- *Consequences:*
  - This moves matter from unusable to usable. It would counter the slow leak Study 92 found and raise the world's
    carrying capacity.
  - It is the larger ecological change: the equilibrium, the share of dormancy and the abandoned set would all shift,
    and the change could lead to renewal cycles or to crowding.

**Shared implications.**
- `ledger()` gains `held`. The total must stay exact (tested to Float32 drift, as in Study 92).
- C04's stored runs no longer reproduce, so a new baseline is needed.
- The Accreted Habitat's formations, grown from the matter record (`lain`), would grow elsewhere or less.
- The body's appearance would then follow the matter it really holds, plus vitality. That is honest fullness, not
  representation.
- The approved release stays untouched behind a flag.

**How it would be tested before any adoption:** headless, 5 seeds × 24 h with Study 92's tooling
(`research/c06/collective.mjs`), against Study 92's baselines. The measures:
- living count, births and endings;
- colonies with life, and renewals at abandoned colonies;
- matter beyond reach;
- the ledger's exactness.

**Recommendation.** Keep B as the representational layer, and if any C is pursued, test C1 first. It is smaller, it
directly expresses "the colony outlives its residents", and its matter accounting is local. C2 changes the world's
long-run trajectory and deserves its own study. **This needs your decision; nothing in the simulation has changed.**

## 6. Limitations and open questions

**Your decisions:**
1. **Should dormancy weaken the body?** Today a colony of dormant residents keeps a full body (colony 4 at 9:18). If
   vitality counted activity rather than presence, the 0–4 h decline and the dormant equilibrium (81–84% of the living)
   would show, and most colonies would look weakened most of the time.
2. **How far to push the silhouette.** Settling is capped at a fifth of a structure's height. More would read further
   away but approaches collapse, which your body-language rule reserves for endings.
3. **Approach C** (§5): stay representational, or test C1 headlessly?
4. **Landmarks.** The whorls, 02 membranes and transmit forms now take their colony's condition. Two of them carry other
   live channels: the 02's cue, and the transmit form's signal. Should landmarks stay permanent instead?

**Limitations:**
- **Representational only:** nothing in the ecology depends on it.
- **A colony's state reaches its structures by position,** a soft partition over the colonies' centres, so structures
  standing between colonies blend.
- **Only seed 0's world was evaluated,** to 16 h. The headless state trace covers 24 h.
- **Performance unmeasured.** The architecture's vertex stage now loops over 16 colonies and 32 residents.
- **The residents themselves are unchanged.** Their relation to the body is spatial (their presence and freshness near
  each structure).
- **Study 92's seasonality is not solved.** The collective body gives slow history a place to show, but in seed 0 the
  core and abandoned colonies are fixed, so it mostly shows that geography, plus rare renewal attempts.

## 7. Process and resources

**Before starting:** no study-owned runners, capture scripts, servers or headless browsers were left from Studies 91–92.

**The persistent CPU load is Spotlight, not a study process.**
- `mds_stores` was at about 100% (3,066 CPU-minutes since boot), with `mds` and `logd` below it.
- Its targets need administrator rights to see. To find them, run `sudo fs_usage -w -f filesys mds_stores` yourself.
- Spotlight Privacy exclusions, for example `react-app/node_modules`, `react-app/dist`, `research/*/runs` and the media
  folder, would be your call. I changed no system settings.

**The harness (`research/c04/capture/study81-83/farewell.mjs`, synced from the scratch copy).** Every run now:
- reuses one browser profile; it used to create a new one each run, which is how the scratchpad came to hold 60
  profiles;
- writes its own PIDs;
- closes its browser on exit, signals, uncaught errors, a renderer crash, and a hard time limit;
- logs load progress, so a stall shows itself.

**During the study:**
- **One heavy process at a time:** the captures ran in sequence, then the headless state trace. Encoding ran alongside
  only the single-threaded trace, at two threads.
- **One capture stalled while loading** and was closed by its 25-minute limit, browser included. Its cause is unknown,
  since crash detection was added only after it. The rerun succeeded.

**At the end:**
- No study-owned process remains: no headless browsers, capture harness, state runner, encoder or survey query.
- The study's preview server (port 4199) was stopped by its own PIDs.
- Your dev server (5173) and multiverse-canvas (4173) were left as they were.
- The scratchpad still holds about 20 GB, including the 60 per-run browser profiles from earlier studies. Study 93 added
  about 0.5 GB (preview frames and one shared profile). Nothing was deleted: cleanup awaits an explicit list from you.
