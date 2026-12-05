# 95. Functional collective bodies: C1, the body as a store (C06)

> **Status: checkpointed as a negative result (2026-12-05); C1 is not adopted. Study 96 tests C2.** An isolated,
> headless functional experiment behind a research
> flag (`C1` in `research/c06/collective.mjs`). The Habitat, its simulation, the matter ledger as the app keeps it, W2,
> the farewell, the Accreted Habitat, Afterglow, Study 94 and the approved release are untouched. Nothing is adopted.
> Study 94 was checkpointed first (`e7cd830`) as an exploratory visual prototype.

*2026-12-05 · Phase II, C06, research branch. ahab12, the page's world (seed 0) and two more seeds, against Study 92's
baseline runs.*

## 1. What happened, in plain language

We gave each colony's architecture a real store of matter and let it take part in the world's circulation for a
simulated day. There were ten versions, each in three worlds, against the same three worlds without it.

- **The world has no surplus to store.** Most residents are dormant, a quarter are starving, and none ever has more
  than it needs. What residents spend to stay alive is exactly what their neighbours live on.
- **A store that gives back when someone is in trouble stays nearly empty.** Someone is always in trouble, so matter
  went in and straight out again to a resident about to die. It moved food from the moderately fed to the dying: a
  detour, not a reserve. Residents were a little hungrier, births a little fewer.
- **A store that keeps its matter starves the colony that fills it.** Holding back 13–22% of the world's matter left
  20–40% fewer residents, and even the strongest colonies began to empty from time to time.
- **Neither brought an abandoned place back to life.** The places that need renewal never had a community long enough
  to fill a store. Their pioneers still lived alone and died within about half an hour, as before.
- **One colony did come back,** in one world. A strong colony whose store had held back matter emptied for 40
  minutes. Its tissue fed the first newcomer for nearly two hours, until a second formed beside it, and the colony
  lived again for over three hours. But that colony never empties without the store: the store had made it fragile,
  then repaired it.
- **Holding part of the founders' matter in the tissue at arrival helped a little.** About a third more residents
  came through the world's one collective decline (the first four hours), and slightly more lived afterwards, at
  almost no cost to residents' fill.

**In short:** a store filled from the colony's own circulation can only move matter the colony already has. The places
that need renewal have none. C1 cannot revive them; reaching matter the world cannot otherwise use (C2) is the next
question.


## 2. What the residents live on now (before C1)

From the code (`lib/lifecycle.js`) and Study 92's records:

- **Upkeep is the colony's circulation, not a surplus.** Every standing or dormant resident spends about 1.2–1.4 of its
  need per hour just to stay as it is. That matter is laid in a ring 0.65–1.3 m around its foot. A resident never takes
  up what it spent itself, so **residents live on each other's upkeep**: 55–59% of all uptake is the living's shed,
  31–35% the dead's remains, and 8% gifts through the support tissue.
- **A lone resident cannot live.** Alone, it can only take what already lies in reach. Dormant, it falls from 0.6 of
  its need to the 0.12 ending threshold in about 25 minutes. Its own shed ring would need about 40 minutes to hold a
  second newborn's share, so the pioneer dies first. A colony lives if it reaches a pair, and Study 92's pioneers never
  did.
- **Births follow C03's establishment rule:**
  - a place must hold 0.6 of a newborn's need (a need of about 0.36 or more) within 1.6 m;
  - at most one establishment every 4 minutes, at fewer than four standing;
  - the seedling must gather 0.6 of its need within 5 minutes.

  In the core, births are limited by these rules, not by matter. At the margins, the ground never gathers a share.
- **There is no surplus season.** 82% of the living are dormant, about a quarter are starving, and no resident born
  after arrival ever reaches the release threshold. Matter is short everywhere, all the time.

**So diverting upkeep is not free.** It is the matter neighbours live on. A store that takes it either gives it back
(and is a detour) or keeps it (and starves its own residents). The experiments measure which.

## 3. C1 as tested (`research/c06/c1store.mjs`)

Each colony's collective tissue holds one store. **Nothing is made or lost:** the store is one more place in the
ledger. Every amount entering it leaves a resident's spending; every amount leaving it lies in that colony's ground as
residue, tagged `store`, which any resident (its own colony's, or a neighbour's across the shared ground) takes up by
the existing uptake.

- **Source.** A fraction (`divert`) of the upkeep a resident would lay around its foot, taken after the support tissue
  has routed what goes to a calling need, so gifts are untouched. Either always, or only in good times (the colony's
  living average at least 0.45 of their need and none is below 0.22). Never beyond a finite capacity (`cap`).
- **Endowment** (a separate variant, a changed starting condition). At arrival, 30% of each living resident's body is
  held by its colony's tissue instead: the same matter, conserved.
- **Releases,** each justified by a flow or timescale above:
  - *rescue:* a resident below 0.22 of its need is given, at its foot, 1.5 × its upkeep until it is back at 0.3.
    Study 92: dormant at 0.2 or below and losing, 96–98% end within 20 minutes.
  - *lone:* a colony's only resident is given its upkeep. Alone it cannot take what it spends, and it dies before its
    own shed could hold a second newborn's share; this buys that time.
  - *seed:* a colony with no one living raises its best establishment place (C03's own criterion) toward 1.15 × a
    newborn's share, and keeps the rest of its store for a pioneer. **Correction (Study 96):** this release read the
    space's renewal settings instead of C03's establishment rule, so it could never fire in any Study 95 run. Its
    effect was therefore untested here; see §4.3.
  - *trickle* (a comparison): 1/2 h of the store a second into the ground near its living, whatever their state. A
    plain delay buffer.
- **Accounting.** The runner checks the world's total every simulated minute and stops on any error beyond Float32
  drift (0.003). All 30 C1 runs held: the largest drift was 0.0007 by 24 h, against 0.0011 in Study 92's baseline.
- **Isolation.** Without `C1` the runner is Study 92's exactly; a 31-minute regression matched the stored run minute
  for minute. C1 starts at arrival: stores are empty unless endowed.

**Variants:** ten, each on seeds 0, 1 and 2 for 24 h (30 runs); the baseline is Study 92's stored runs for the same
seeds. Every store reached its level within about 4 hours and then held (§4.6), so 24 h was enough; nothing slower
emerged to justify longer runs.

| Variant | Source | Capacity | Releases |
|---|---|---|---|
| u10 | 10% of ground-bound upkeep, always | 0.4 | rescue, lone, seed |
| u25 | 25%, always | 0.4 | rescue, lone, seed |
| u10good | 10%, only in good times | 0.4 | rescue, lone, seed |
| u10trickle | 10%, always | 0.4 | trickle only |
| u10cap1 | 10%, always | 1.0 | rescue, lone, seed |
| e30u10 | 30% endowment + 10%, always | 0.4 | rescue, lone, seed |
| e30only | 30% endowment, no ongoing source | 0.4 | rescue, lone, seed |
| legacy | 10%, only while two or more live | 0.3 | seed, and lone for pioneers only (no rescue) |
| legacycap1 | as legacy | 1.0 | as legacy |
| legacye30 | 30% endowment + as legacy | 0.3 | as legacy |

The last three were added after the first findings (§4.1, §4.3), as one principled revision, not tuning. Holding the
store through a colony's decline, and filling it only from a living community, is the one version that could carry
matter across an absence.

## 4. Findings

![C1 against the baseline: residents, colonies and matter, per seed](images/c06-s95-comparison.png)

![The store's matter over a day: what went in, what was given back, what was still held](images/c06-s95-store-flows.png)

### 4.1 A store that gives back on demand stays empty: a detour, not a reserve

- **What happened.** Stores filled from 10% or 25% of ground-bound upkeep, giving back to near-starving and lone
  residents.
  - They held only 0.3–1.4% of the world's matter on average.
  - About 19 units a day passed through them at 10%, and 51 at 25%: twice to five times all the matter in the world.
  - Nearly all of it went straight back out as rescues and was taken up at once (100%).
  - Residents' mean fill fell from 0.374 to 0.335 (10%) and 0.311 (25%), and births from 14.5 to 13.0 and 10.3 an
    hour.
  - Lives lengthened a little: median 43.5 minutes, against 44.4 and 47.9.
  - A store filled only in good times hardly filled at all, because good times are rare.
- **Why.** About a quarter of the living are starving at any moment, so the demand that empties the store never
  stops. Diverted upkeep is food taken from neighbours and handed to the dying, at their feet. Capacity never
  mattered: the 1.0 store behaved exactly as the 0.4.
- **What a visitor would experience.** Nothing that reads as storage. The tissue would be nearly empty everywhere,
  always. At most, a dying resident might linger a few minutes longer.
- **Implication.** On-demand release cannot carry a store of the colony's own circulation; fullness tied to it would
  mean nothing.

### 4.2 A store that keeps its matter takes it from the living

- **What happened.** Stores that release slowly (trickle) or only for renewal (legacy) did hold matter.
  - They held 13–22% of the world's matter, concentrated in the strongest colonies.
  - The living fell by 20–40% (19.1 to 15.4, 14.4, 11.4 and 13.5).
  - Starvation rose (26% to 32–43% in the legacy variants).
  - Core colonies began to empty. Colony 10, continuous in the baseline, emptied five times in a day.
  - Total uptake fell (9.2 to 7.4 an hour with trickle): circulation slowed.
- **Why.** The world's matter is finite and already short. A store that keeps a fifth of it keeps it from the
  residents who maintain it. Here the store does become another sink, in the core, where it is least needed.
- **What a visitor would experience.** Fuller tissue around thinner, hungrier residents. The strongest colonies would
  flicker. A fullness that meant scarcity would read backwards.
- **Implication.** Accumulation in this world costs the living directly. Any material fullness must come from matter
  the living cannot use, not from what they share.

### 4.3 Abandoned and marginal places are not revived

- **What happened.** Across all 30 C1 runs:
  - **Pioneers still lived alone.** Every recolonisation of an abandoned or marginal colony (0, 2, 3, 5, 6, 9) was one
    pioneer living alone. Lone residents' median life moved from the baseline's 27.5 minutes to 26.5–34.6 (−1 to +7).
  - **Nearly always an empty store.** In every variant, the store was empty, or held a few hundredths, at the start of
    nearly every absence.
  - **Seeding never fired,** because of a configuration bug found in Study 96 (§3). That doesn't change the
    outcomes, since the stores at the abandoned places were empty anyway.
- **Why.** Three reasons:
  - The places that need renewal never had a community long enough to fill a store. Early-abandoned colonies emptied
    in the first hours. Marginal colony 6 lives one resident at a time, so the legacy store (filled only by two or
    more) never filled there.
  - On-demand stores were spent on the colony's last starving residents before it emptied.
  - Where pioneers do form (colonies 0, 2, 3, 5, 6), the bottleneck is survival: a lone pioneer cannot live on its
    own spending, and its first 25 minutes are too short for a second resident to form beside it (§2).
  - **Correction (Study 96):** an earlier version said establishment was never the problem. That inference rested on
    the seed release never firing, which was a bug. Colonies 7, 9 and 11 get no pioneers at all after the first hours,
    because their best places hold only 78–91% of a newborn's share. There, establishment is the bottleneck.
- **What a visitor would experience.** Nothing new. Abandoned places stay abandoned, with occasional brief lives
  (Study 94's previews showed these as small residents appearing and disappearing).
- **Implication.** C1 cannot reach the places that most need renewal. They have no circulation to store from.

### 4.4 The one recovery

![Colony 10 in the legacy variant, seed 0: what its tissue held and gave, and its residents](images/c06-s95-episode-colony10.png)

**What happened.** Legacy variant, seed 0, colony 10:
- **10:00–11:35:** with two or three living, the store fills from their upkeep to 0.22.
- **11:41:** the last resident ends. The colony is empty for 42 minutes, and the store holds its 0.22.
- **12:22:** a pioneer (#30) forms on the dead's remains. The tissue pays its upkeep (0.5 an hour), and its fill holds
  flat at 0.6 for about 25 minutes instead of falling.
- **12:46:** a second resident (#31) forms beside it while it still lives. Support stops; the pair live on each
  other's spending.
- **13:19 and 13:43:** #32 and #33 form, and the colony reaches three living. The pioneer lives 116 minutes, against
  about 25 alone.
- **12:23–15:59:** the colony stays occupied for 3.6 hours across eight residents. The store, refilled by the new
  community, reaches 0.25 and bridges another single-resident gap at 16:00.

**Why.** Here the store did what C1 hoped. It held matter through an absence and fed a pioneer long enough for a pair,
after which mutual exchange carries the colony.

**But:**
- **The store caused the fragility.** In the baseline, colony 10 never empties (occupancy 1.0 in every seed). With the
  legacy store's lock-up it emptied five times in a day, and the store refounded it.
- **Once in nine runs.** It happened in one seed; the identical episode appears in the capacity-1.0 variant, since
  the store never exceeded 0.3 there.

**What a visitor would experience.** A legible, moving sequence:
- an empty place whose tissue is still full;
- a newcomer that stands unusually full while the tissue around it thins;
- a second resident appearing beside it;
- the tissue filling again as the community returns.

This is the relationship the brief hoped for, but here it is bought by making the strongest colonies fragile.

**Implication.** The mechanism of renewal works when matter is there to carry: support a pioneer long enough to reach
a pair. The question is where that matter can come from without being taken from the living.

### 4.5 A shock absorber at the founding

- **What happened.** In the world's one collective decline (the arrival's adjustment, 0–4 h), every on-demand store
  softened the fall.
  - At 4 h, 19.0–20.3 lived (upkeep stores) against the baseline's 16.7.
  - With 30% of the founders' bodies held by the tissue at arrival, 22.3–22.7 lived, a third more.
  - Afterwards, the endowed worlds kept slightly more living (20.5 and 21.1 against 19.1).
  - Endowed-only cost almost nothing: fill 0.368 against 0.374, births 14.6 against 14.5.
- **Why.** The arrival endowment is more than the world can keep. Held in the tissue and released as residents
  struggle, it reaches those who would otherwise have died in the first hours. It is spent by then: in every endowed
  run the store was empty long before any later renewal.
- **What a visitor would experience.** Nothing directly. It happens in the first hours of a world. Its trace is a
  slightly fuller equilibrium.
- **Implication.** A conserved founding allocation, released through hardship, is the one C1 form that helps without
  harm. It is a different idea from storage: the tissue as the founders' shared reserve, not a bank for the future.

### 4.6 No new slow ecological time

- **What happened.** Every store reached its level within about 4 hours and then held. Upkeep stores fluctuated near
  empty; trickle and legacy stores sat at 1.2–2.2. The kinds of colony history barely changed:
  - continuous: 5.0–6.0 colonies against 5.7;
  - intermittent: 0.3–4.3 against 2.0 (trickle made some abandoned colonies flicker with repeated single pioneers);
  - abandoned: 3.7–7.0 against 5.3.
- **Why.** A store fed and drained by the living's own fast circulation inherits its timescale.
- **Implication.** C1 does not give the world a slower rhythm. That would need a source or sink on a slower clock.

### 4.7 Matter beyond reach

The pool beyond every colony's reach ended the day at 1.26–2.14 against the baseline's 1.83. There is no consistent
effect: seed-to-seed spread is ±0.3. Where it fell (the legacy variants), matter was locked in stores rather than
reclaimed.

## 5. The world as it is, for contrast

![Colony 6 in the baseline, day 2: one life at a time](images/c06-s95-baseline-colony6.png)

Colony 6, seed 0, the second day, without any store:
- A pioneer forms on the dead's remains, stands full (0.6), and falls dormant within 8 minutes. It ends about 25
  minutes after its birth.
- Its spending and its remains lie where it was. About 40 minutes later they hold enough for the next pioneer.
- The colony lives one life at a time, every 64 minutes, never two at once.

This is the rhythm a visitor sees as "small residents appearing and disappearing": a place that can make a life but
cannot keep one.

![Colony occupancy over the day, seed 0: the baseline and three C1 variants](images/c06-s95-occupancy.png)

## 6. The research questions

1. **Can a collective body accumulate enough matter to affect subsequent generations?** Only by withholding it from
   the living. On-demand stores stay below 1.5% of the world's matter. Stores that hold 13–22% cost 20–40% of the
   residents.
2. **Does storage help or harm the residents that maintain it?**
   - Upkeep stores mildly harm: fill and births fall, lives lengthen slightly.
   - Holding stores harm strongly.
   - A founding endowment helps a little, at almost no cost.
3. **Can the reserve support a pioneer long enough for a sustained recovery?** Mechanically yes: once, a supported
   pioneer lived 116 minutes and its colony reached three. But only where a community had just filled the store. No
   abandoned or marginal place recovered.
4. **Can the collective body carry ecological memory across generations?** For a short gap in a colony that just
   lived, yes. Across a long absence, no: there is nothing to remember with.
5. **Does it introduce different timescales?** No. Stores settle within 4 hours and follow the living's fast
   circulation.
6. **Is there a credible link between its material behaviour and morphology?** Yes, for the episode in §4.4 (a full
   tissue thinning as it feeds a newcomer, refilling as a community returns). Not for a store's steady level, which
   either means nothing (near empty) or reads backwards (full while residents starve).

## 7. Why C1 cannot solve the limitation, and what C2 should test

**The limitation is not where matter is stored but where it is.** C1 is zero-sum within a colony: it can only move
matter that colony already circulates. The places that need renewal have no circulation. What they lack is matter they
can use while a pioneer lives.

The world has one pool no one can use:
- **The stock beyond reach:** about 1.8 by 24 h. 0.7 of it lies in water; 1.1 on dry ground, of which nearly all lies
  within 3 m of some colony (0.4 within 1 m).
- **Most of it laid down at once:** it grew from 1.0 at arrival to 1.6 by 6 h, during the arrival collapse, and has
  grown only about 0.01–0.02 an hour since.
- **Unevenly spread:** within 3 m of colony 9 about 0.28 (a newborn's share is about 0.22); of colony 11 about 0.18,
  2 and 7 about 0.12–0.15; of colony 0 little (0.07), of colony 5 almost nothing.

**A C2 experiment should test, separately from C1:**
1. **Reach.** Each colony's tissue reclaims, slowly, residue lying beyond every resident's reach and within a few
   metres of it, including an abandoned colony's remains. The pool is finite and stock-like, so start from the 1.1 on
   dry ground (about five newborns' worth) and measure the inflow that follows.
2. **Delivery.** C1's one working lever: hold the reclaimed matter and support a pioneer until a second forms (the
   legacy release). Also seed where needed: colonies 7, 9 and 11 make no pioneers at all (corrected in Study 96).
3. **Measures:**
   - Study 92's baselines, over 48–72 h, because the pool is stock-like and the question is what follows its use;
   - whether abandoned colonies reach a pair and stay;
   - whether core colonies are untouched (C2 takes nothing the living could use);
   - the pool beyond reach, and the ledger every minute.
4. **Risks to watch:**
   - a one-time revival that fades once the stock is spent;
   - "rich get richer" if reach follows occupancy (give every colony's tissue the same reach, remains included);
   - the inter-colony ground losing its residue, which the Accreted Habitat's formations grow from.

## 8. For future visual development

What the experiments suggest is worth drawing, and what is not:

- **Worth pursuing: material passing between the old tissue and a newcomer** (§4.4). A full tissue thins as it feeds a
  pioneer, a second resident forms beside it, and the tissue refills as a community returns. This is a real exchange,
  local, with a beginning and an end, and selected structures change while others stay. It needs matter to exist
  (C2), and it should be drawn only where it happens.
- **Worth pursuing: inherited remains alongside new tissue.** Places that never renew keep their remains; places that
  renew show new life against old tissue (Study 94's glass remains, now with a material cause).
- **Not worth pursuing: a store's steady level as fullness.** On-demand stores are always near empty. Holding stores
  are fullest where residents are hungriest, so fullness would read backwards.
- **Not worth pursuing: uniform growth or shrinkage of a colony's architecture by one value.** The material processes
  here are local (one pioneer, one gap) and brief.
- **Possibly: the founding.** In the first hours, tissue holding the founders' reserve and thinning as it carries them
  through the decline. It is a one-time event, early in a world's life.

## 9. Judgment

**C1, the colony's own circulation as a store, should not be pursued as the mechanism of renewal.** In this world it
is either a detour or a burden, and it cannot reach the places that need renewal. That is a structural result, not a
parameter one: they have nothing to store.

**Two pieces of it are worth keeping:**
- **The release that works:** support a lone pioneer until a second forms. It turned a 25-minute life into a
  3.6-hour recovery the one time matter was there.
- **The founding reserve:** a conserved part of the arrival endowment held by the tissue. It softens the world's one
  collective decline at almost no cost, but it is a different, modest idea.

**C2 should come next,** tested on its own, with the legacy release as its delivery and the pool beyond reach as its
source.

## 10. Reproducibility and process

**Code** (research only; the app is unchanged):
- `research/c06/c1store.mjs`: the store.
- `research/c06/collective.mjs`: an opt-in `C1` hook, the store in the ledger, a conservation check every minute, and
  uptake from the store as its own source. Without `C1` it is Study 92's runner exactly; a regression matched the
  stored run.

**Configurations and running:**
- `research/c06/c1_variants.json` holds the configurations.
- `research/c06/c1_run.sh` runs a bounded queue: at most N at once (`xargs -P`), each run under an alarm, its PID
  recorded.
- `c1_job.sh` runs one.

**Analysis:**
- `c1_analyse.py`: the comparison; Study 92's definitions plus recolonisation.
- `c1_episodes.py`: episodes in sequence.
- `c1_figures.py` and `c1_episode_fig.py`: the figures.

**Outputs:** `research/c06/runs/c1/` (gitignored, about 30 runs). The baselines are Study 92's stored runs, unchanged
since the simulation code has not changed since.

**Reproduce one run:**

    cd research/c06 && ./c1_run.sh 1440 1 legacy:0

**Process:**
- **One error, caught early.** A first queue started all 21 runs at once: job control is off in non-interactive zsh,
  so the concurrency check counted nothing. All were stopped by their recorded PIDs within two minutes and relaunched
  with `xargs -P 5`.
- **Concurrency held:** at most five at once thereafter.
- **Ledger:** checked every simulated minute in every run, with no failure.
- **At the end:** no study-owned process remains (the report gives the status).
- **Untouched:** the scratchpad cleanup list stands, and nothing was deleted or changed in Spotlight.

