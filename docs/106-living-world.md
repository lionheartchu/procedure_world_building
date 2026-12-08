# 106. From local lifecycles to a living world (C06)

> **Status: accepted as a successful exploratory ecological direction (2026-12-07), checkpointed. The integrated
> ecology freeze (FREEZE-B) is not yet approved.**
> - **Accepted:** the recovery mechanism, the dependence between neighbouring residents, and the colonies' different
>   histories.
> - **Weaker:** the mature tissue (aesthetically, against Studies 102–103's preferred forms) and the four
>   atmospheres (not distinct enough). Study 107 continues with recurrence, the tissue's coherence and the
>   atmospheres.
> - **Scope:** an opt-in route on ahab12 only; ahab9, the approved release and every earlier route are unchanged.
>   Study 105 was checkpointed first (`edd095e`).
> - **Route:** `/habitat/ahab12?eco=1`. Add `&at=27000` to arrive at 7:30, just before colony 9's recovery (the page
>   steps the world there first, a few minutes), and `&speed=60` to watch it.
> - **Switches** (each part separately):
>   - `&circ=nurse` (Study 97's ecology) or `&circ=0` (none);
>   - `&tissue=0` (no gathering tissue);
>   - `&atmo=0` (no atmosphere), or `&atmo=EM|FL|AG|QU` to hold one condition (a staged preview).
> - **In the console:**
>   - `__ecology.state()`: the observer's readings;
>   - `__anatomy.world.state()` and `__anatomy.world.tint()`: each colony's tissue, and a tint as a review aid;
>   - `__ecoAtmosphere.stage('AG')` to stage a condition, `.stage(null)` to give it back to the ecology.

## In short

**What was incomplete.**
- After the arrival, the world settles into a fixed core of 5–7 living colonies (Study 92). The others stay empty
  for good.
- Yet the grounds of those empty colonies hold **about a quarter of the world's matter** (2.2–2.6 of 9.47): the
  remains of the arrival's dead. It is spread too thinly for any place to found a newborn: in 96% of long absences,
  the best place holds 0.79–0.92 of what a newborn needs.
- Lone pioneers die within half an hour. A resident can never take up its own spending, so residents live on each
  other's; one alone only drains.
- Gathering tissues of colonies that never empty held what they gathered for good.

**What changed.** Two rules, reversible and conserving, plus one correction. Both rules are on the gathering tissue;
the residents' own rules are untouched.
- **Reclaiming an empty colony's ground.** Once a colony has stood empty for 30 minutes, its tissue also gathers its
  own ground's thin residue. It seeds only once its store holds enough (0.3), so it concentrates what was spread
  where a newborn can begin.
- **A companion for a lone founder.** While a founder stands alone, the tissue seeds a second place beside it,
  1.5–2.1 m away: beyond the founder's reach, close enough for the two to live on each other's spending.
- **The correction:** a living colony's own edge is left to it. Its tissue no longer gathers within 1.6 m of the
  colony's ground, which a newborn's place there still counts. This answers the colony 0/6 anomaly left open in
  Study 97.

**What happens now** (seed 0, 24 h, against the same world before):
- **Five colonies recolonise** (9, 11, 7, 5, 2) between 7:39 and 16:07. None did in Study 92's world or Study 97's
  nurse run. The only earlier case was one colony in a Study 95 store variant (colony 10, 3.6 h).
- **A recovered colony holds life for hours**, through successive, overlapping generations. Colony 9 is occupied
  from 7:39 to 18:55.
- **The world as a whole:** occupancy rises from 7 colonies to 11, and living matter to 3.3–3.6, against the old
  equilibrium of 2.2–2.7. Then the wave contracts (18:30–19:30) as the reclaimed matter is spent. By 24 h all five
  recovered colonies are empty again, and their tissues are already reclaiming their grounds: the stores grow from
  0.29 to 1.01 between 19 and 24 h. That is a second cycle beginning, not yet seen to complete.
- **Inequality remains.** Colony 0 stays absent: too little lies on its ground. The colonies that never emptied live
  as before.

**At world scale.**
- **The observer:** across all five seeds of the old world, it reads neutral throughout: no invented seasons. In the
  revised world, it reads the recovery wave as **emergence** and **flourishing**, from simulated quantities only.
- **The atmosphere** is drawn from those readings, live, with four conditions. Staged previews are provided for
  review.

**The gathering tissue across the world.** Every colony's own tissue, episode by episode, grows from what lies where
it gathers. Colony 12's upright blade was an artifact: a constant lift on a ring that does not close. Its height is
now bounded by what the tissue holds.

## Evidence

![How matter moves](images/c06-s106-system.png)

![Before and after, the same world](images/c06-s106-compare.png)

![Colony histories](images/c06-s106-histories.png)

![World conditions read by the observer](images/c06-s106-world.png)

![The gathering tissue at the actual episodes, clean and tinted (review aid)](images/c06-s106-tissues.jpg)

![Atmospheres from one camera: as observed, and the four conditions staged](images/c06-s106-atmospheres.jpg)

**Clip** (`docs/presentation/previews/`, clean and labelled):
- `s106_technical_colony9-recovery-habitat_accelerated-24s.mp4`
- `…_labelled.mp4`

It shows colony 9 from beyond its edge, 7:20–8:00 at ×100 (ambient motion in real time):
- its tissue draped over the colony's own ground;
- the seed gift and the founder (7:39);
- the companion's place (7:43) and the companion (7:45);
- the tissue withdrawing to a remnant vein as its store is given.

In the clean film the withdrawal reads over about 4 s. The two newcomers are hard to pick out among the arch's own
films without the labels.

## What happened, colony by colony (seed 0, 24 h)

| Colonies | Before (Study 92's world) | Revised |
|---|---|---|
| 9, 11, 7, 5, 2 | empty within the first hours, for good; at most a lone pioneer for half an hour | **recover.** Each tissue reclaims its ground (0.3–0.5), seeds a founder and a companion; generations follow for 2.4–11.3 hours (colony 9 from 7:39 to 18:55; 11 for 7.8 h; 5 for 6.1 h; 7 for 4.0 h; 2 for 2.4 h). Then they **empty again** and their tissues gather once more |
| 0 | empty after the first minutes | **stays absent.** Its tissue gathers about 0.15, never the 0.3 it needs to seed. The three brief natural pioneers of the old world do not occur: the thin matter is now held, not left for chance |
| 6, 8 | marginal: lone pioneers again and again | **as before.** Their absences are shorter than 30 min, so their tissues never reclaim; lone pioneers (8 and 3), never joined |
| 1, 3, 4, 10, 12 | never or rarely empty | **as before.** Their tissues no longer take their edge, so they hold nothing |

**Totals, 4–24 h:**

| | Before | Revised |
|---|---|---|
| Colonies occupied, mean (most) | 6.7 (9) | 8.5 (11) |
| Living | 18.2 | 20.4 |
| Living matter, mean (most) | 2.45 (3.12) | 2.71 (3.62) |
| Births an hour | 14.2 | 17.7 |

## Do recovery, overlapping generations and repeated gathering occur?

- **Recovery: yes, locally.** Five absent colonies are recolonised, each by a founder and a companion followed by
  successive births. No colony is held there: each recovery lasts 2.4–11.3 hours, then fails when the reclaimed matter is
  spent.
- **Overlapping generations: yes, in recovered colonies.** Colony 9 has 277 minutes with two or more post-arrival
  lives at once, colony 11 has 164 and colony 7 has 49. Before, none had any.
- **Repeated gathering: it begins.** Each recovered colony, once empty again, reclaims its ground again from 19 h.
  Colony 9's store is back at 0.30 at 24 h, its seeding minimum. A second recovery in the same colony was not reached
  within 24 h, so it is not established.
- **Unfavourable stays unfavourable:** colony 0, and the marginal colonies 6 and 8.

## The atmosphere: what the ecology supports

- **The old world** (five seeds) reads neutral throughout. Its atmosphere would never change, which is honest: it has
  no collective condition.
- **The revised world** reads **emergence** from 9 h (up to 0.96) and **flourishing** from 13 h (up to 0.40), fading
  through 19–23 h.
  - **No decline is read.** The contraction returns the world to its old equilibrium rather than below it: births stay
    level with endings, and living matter falls 12% against its 6-h mean.
  - **No quiet is read.**
- **So in 24 h, only emergence and flourishing are simulated conditions.** Afterglow and Quiet are, for now, staged
  previews only.
- **The live atmosphere at 14:30** (emergence 0.62, flourishing 0.38, read identically by the page and the headless
  observer) is shown in the atmosphere figure beside the Habitat as drawn at the same moment. It is a gentle cool
  brightening (a paler, bluer sky, a lighter ground) that reads in comparison rather than on its own.
- **Legibility of the staged conditions:**
  - Emergence (silver-blue, clearer) reads clearly.
  - Afterglow (a warm horizon over a deeper violet) and Quiet (cooler, flatter) read moderately.
  - Flourishing is barely distinct from the Habitat as drawn.

## Freeze assessment (FREEZE-B, the integrated ecology research freeze)

| Condition | Met? |
|---|---|
| A coherent experimental world | **Yes.** One opt-in route with every part switchable, on the Habitat's own world. The page reproduces the headless run (colony 9's store at 7:30 and 7:50, colony 11's at 11:00 and 11:20) |
| Meaningful material circulation | **Yes, within limits.** The dead's thin remains are reclaimed, concentrated, and turned into new lives, and come back to the ground at their ending. Nothing is made, and the ledger holds (largest drift 0.00016). Matter beyond reach and in water still accumulates |
| Local ecological histories | **Yes.** Recovery and loss, persistent absence, marginal attempts and steady presence, all from the same rules |
| Collective conditions, where supported | **Partly.** Emergence and flourishing are simulated and read; decline and quiet have not occurred. Recurrence is unverified beyond 24 h |

**Assessment:** close to the endpoint. **The smallest remaining step:**
1. **A 2–3 day run of this world** (one seed), to see whether recovery waves recur, and whether a decline below the
   old equilibrium ever follows.
2. **Bound the open ring's held air by the same ceiling** (colony 11).
3. **Your review of the four atmospheres,** Flourishing in particular.

Then FREEZE-B could be declared, with these limitations recorded.

## Weaknesses

- **One seed, 24 h.** Recurrence is not established.
- **The thresholds are tuned to this world.** The observer's thresholds are anchored to Study 92's equilibrium.
- **Colony 11's tissue still stands about 1 m tall.** The ceiling bounds the lift, but the membrane of a ring that
  never closes still holds it up.
- **The tissue is quiet in the film.** It is clear in the tint; in the clean film it shows best when large (colony 11
  at 11:00).
- **Colony 0's 0.15 is held indefinitely.** Its store never reaches the seeding minimum.
- **Matter beyond reach and in water is untouched.** It keeps growing slowly (about 0.02 an hour). Remobilising it,
  for example along the water, is the obvious second mechanism if the world must run for days.

## Simulated, procedural, representational, staged, unverified

- **Simulated:**
  - the residents' lives, as before;
  - C2's gathering, store and gifts, including the two new rules;
  - every matter transfer, with the ledger checked each minute;
  - the observer's inputs (living, dormant, bodies, births, endings, stores).
- **Procedurally generated:** each tissue's network, ring and body (Studies 102–105's grammar), from the matter lying
  where its colony gathers when an episode begins.
- **Representational:**
  - the observer's thresholds and smoothing;
  - the mapping from its four world weights to atmospheres;
  - each tissue's drivers (development from intake, fullness from the store, dissolution from giving);
  - the root at the colony's edge;
  - the lift's ceiling.
- **Staged:** `&atmo=EM|FL|AG|QU` and `__ecoAtmosphere.stage(...)` only. They are labelled as such in every figure.
- **Unverified:**
  - whether the recovery wave recurs (24 h shows one wave and the start of a second gathering);
  - other seeds;
  - how the atmosphere reads over a long visit.

## Technical detail

### 1. Why the cycles were incomplete (from existing records: Study 92's ahab12, seed 0; Study 97's nurse run)

**Where the matter lies after the arrival (Study 92, world total 9.47, conserved to float drift):**

| Pool | Amount | Over time |
|---|---|---|
| Living bodies | 2.2–2.9 | |
| Residue on colony grounds | 4.0–4.5 | |
| Residue beyond every colony's ground | 1.0–1.7 | growing about 0.02 an hour: films that settle out of reach |
| Residue in water | 1.0–1.5 | |
| Stable remnants of contours | 0.4–0.5 | |

**Inaccessible, by cause.**
- **Spread too thin (the largest).** At 4–48 h, 2.2–2.6 lies on the grounds of empty colonies. Colony 9's ground
  alone holds about 0.6, roughly three newborns' worth, yet it stays empty for 44 h. Establishment needs 0.6 of a
  newborn's need within 1.6 m of one place, counted from the colony's own ground only.
- **Unreachable:** beyond reach, and in water.
- **Held:** in Study 97's nurse run, the stores of the five colonies that never empty (1, 3, 4, 10, 12) held about
  0.59 at 12 h and gave none of it.

**What prevented recovery after emergence.**
- A resident's upkeep (its need/2500 a second standing) is laid in a ring 0.65–1.3 m around its foot, and it can never
  take up its own. A lone pioneer only drains: it lived 21–49 min in every earlier run (median about 26–31).
- Of 46 pioneers in the nurse run, 3 were ever joined, and none of them recolonised a colony.
- The core colonies persist precisely because neighbours take up each other's spending, mostly dormant (81–84%).

**Reversible and irreversible.**
- **Reversible:** dormancy, uptake and weathering of contours.
- **Accumulating:** residue beyond reach and in water (films), and thin spreads below the founding density on empty
  grounds. Nothing moved them back.
- **Longer timescales already present:** the remnant's slow weathering (19 200 s), and C2's store (tau 3 h, cap 0.5).
  The store was the one place where matter could be concentrated over hours. It was only gathering a thin band beyond
  the colony.

### 2. The revised circulation (C2 options, `research/c06/c2reach.mjs`; config `renew` in `lib/c2page.js`)

All options are off by default: every earlier configuration runs exactly as before. Study 97's nurse configuration
reproduces its record minute by minute (0–60 min: pools, living, stores, births).

| Option | Rule | Why |
|---|---|---|
| `own: { after: 1800 }` | once its colony has had no one living for 30 min, its tissue also gathers the colony's own dry ground (same rate: tau 3 h, cap 0.5) | concentrates the thin spreads that no place could found from |
| `seed.min: 0.3` | it seeds only from a store holding at least 0.3 | one better-supported attempt, not a series of short ones |
| `companion: { min: 1.5, max: 2.1, radius: 0.6 }` | while a founder stands alone, it seeds the cheapest place 1.5–2.1 m from it, up to a newborn's share | beyond the founder's standing reach (0.8 m), so it is not eaten; within the ring the founder spends into, so the two can take up each other's spending |
| `edge: 1.6` | while its colony has someone living, it leaves band cells within 1.6 m of the colony's ground | a newborn's place there counts that ground (the colony 0/6 anomaly in Study 97) |

- **Founders:** the lives begun from its gifts after an absence, until two or more have stood for an hour. A founder
  standing alone still has its upkeep given, as before.
- **Not added:** any new matter, a population target, any rescue of the living, any equalisation between colonies, or
  any scheduled birth or death. Births still happen only by the residents' own establishment rule, where the
  residue allows.

### 3. The observer (`react-app/src/lib/ecologyObserver.js`; headless `research/c06/s106_observe.mjs`)

- **Read-only.** It is fed once a simulated minute: in the page by wrapping `stepOnce` (so `?at=` stepping is
  observed too), and headless from a record. Both read the same quantities.
- **Colony conditions:** absence, emergence, renewal, decline, growth, dormancy (maintenance), sustained. Each is
  smoothed over a 30-min and a 6-h mean and held only once it persists.
  - **Renewal** means a colony never empty again for 90 min after an emergence, with three or more lives born since.
    It is not a single 60-minute pair: lives here are 30–60 min, so pairs turn over.
- **World conditions**, each 0–1, held after 45 min of persistence, then eased over 45 min:
  - **emergence:** confirmed emergences and renewals in the last 3 h, with occupancy not falling;
  - **flourishing:** living matter above 2.9–3.8, or life in more than 9–12 colonies, with births keeping pace;
  - **decline:** living matter 6–20% below its 6-h mean, with endings above births;
  - **quiet:** 5–3 colonies occupied, or fewer than 9–4 births and endings an hour.
- **The arrival's first 4 h** are marked `arrival`, never read as decline. The slow means begin after it.
- **Calibration.** Two first readings were wrong and corrected:
  - every failed lone pioneer counted as an emergence, which put the old world in "emergence" 52% of the time;
  - the arrival lingered in the slow mean as a decline.

  After the corrections, all five of Study 92's seeds read neutral throughout.

### 4. The ecological atmosphere (`lib/worldLook.js` `ECO_ATMOSPHERES`, `applyEcoAtmosphere`; `components/EcoAtmosphere.jsx`)

**What a condition changes.** Only the atmosphere: sky, background, haze and fog, exposure, the light's height and
colour, the sky and ground light every material is lit by, and the water and what it reflects. Each material's light
is tinted relatively, so its own differences are kept. No body's own colours change, and nothing of Study 91's
per-body decline (`zone.decline`) is used.

**Blend.** Conditions blend by weight from the Habitat as drawn: v = v₀ + Σ w (target − v₀). The drawn weights ease
toward the observer's over 20 s; nothing comes from elapsed time.

| Condition | Atmosphere |
|---|---|
| Emergence | silver horizon, soft blue sky, clearer air, a higher silver-white light |
| Flourishing | the Habitat's violet-blue, fuller and brighter |
| Afterglow (decline) | Study 91's AG atmosphere |
| Quiet | deeper and cooler, a low silver-lilac horizon kept as a possible beginning |

**A correction.** The terrain copies its own light from the ground descriptor every frame, so the first version
changed almost nothing on the ground. The descriptor's own light and haze are now blended as well.

### 5. The gathering tissue across the world (`lib/tissueAnatomy.js`, version `world`)

**Episodes.** C2 now keeps an episode: from an empty store's first intake until it has stood empty for 30 min. A
store that gives as fast as it gathers stays in one episode (without this, colony 6 began 78 799).

**At each episode, the tissue:**
- grows a new network toward the matter lying where it gathers then (at most 90 places, chosen by matter), from the
  colony's edge facing it;
- develops by the episode's intake over that matter;
- is full by the store;
- dissolves by the episode's giving;
- shapes its lobes by the residue left at each place.

**Re-solving.** A colony is re-solved only when its drivers move. At most one colony a second is re-solved, the one
that moved most; an explicit `stage()` solves them all.

**The blade (Study 105's colony 12).**
- **Test:** on the same recorded inputs, the top was 1.68 m as before, 0.55 m with the lift off, and 1.64 m with the
  ribs lengthened 1.15× instead of 1.4×.
- **Cause:** the constant lift on the ring and ribs, set on colony 9, whose ring closes and holds them. Colony 12's
  ring does not close, so its lifted chain stands up as far as its length allows. That is an unstable consequence of
  a constant, not of its geometry.
- **Fix** (`skel.ceiling`): the lift fades over the last quarter below a ceiling of 0.25 + 0.45 × fullness m (0.7 m
  when full). Colony 12's tissue now reaches 0.69 m; below the ceiling, the lift is as before.

**A route fix.** Studies 104–105's live tissue read `window.__lives`, which only capture scripts set, so an ordinary
visit never formed it. The anatomy now falls back to the Habitat's own lifecycles.

### 6. Process and checks

- **Headless runs** (`research/c06/collective.mjs`, seed 0):
  - a nurse regression (60 min, exact against its record);
  - a 40-min smoke test of `renew`;
  - the 24 h `renew` run (`runs/c2/c2_renew_s0.json.gz`, 1265 s).

  No sweeps, and no second seed.
- **The ledger:** the world's total is 9.47342 → 9.47351, the largest drift 0.00016 (the runner stops at 0.003).
- **Page against headless:** with `?eco=1`, the page reproduces the run. Colony 9's store is 0.4892 at 7:30 and
  0.1115 at 7:50; colony 11's is 0.4993 at 11:00 and 0.1182 at 11:20.
- **The observer** was read over Study 92's five seeds, Study 97's nurse run and this run (`s106_observe.mjs`). The
  figures come from `s106_figures.py`, the colony stories from `s106_diagnose.py`.
- **Captures** (headless Chrome, at most two workers at once): the world at 6 h; colony 12's blade tests; colonies 9
  and 11 at their episodes; the staged atmospheres at 7:50; the live atmosphere at 14:30; one clip.
- **Lint and build:** clean for the changed files; three earlier warnings in `Habitat.jsx` are unchanged.
