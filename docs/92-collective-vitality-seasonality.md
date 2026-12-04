# 92. Collective vitality and emergent ecological seasonality (C06)

> **Status: observational research, checkpointed (2026-12-04).** Nothing in it is approved for live use. Study 93
> (living architecture and collective bodies) follows from its visual finding.
> - **Unchanged:** the simulation, matter conservation, the lifecycle, W2 weathering and the farewell.
> - **Not built:** no Global Vitality Index, no live seasonal mapping and no First Emergence palette.
> - **Separate from the live ecology:** the Afterglow views are staged, and the approved release is untouched.
>
> The study stops here, before any new ecological rule or seasonal integration.

*2026-12-04 · Phase II, C06, research branch. ahab12 as the Habitat builds it: C03's renewal with C04's W2 weathering,
the remnant returning over 19 200 s. Five seeds were run for 24 h of world time after arrival, and seed 0, the page's
own world, for 48 h. Studies 90 and 91 were checkpointed first (`9fa28f4`, `4c4faef`).*

## In brief

1. **No collective phases emerge in the current ecology, apart from one.** The world's single collective decline is
   its **adjustment from the arrival endowment**:
   - living residents fall from 35–36 to 16–22 within four hours;
   - living matter falls from 6.4 to 2.2–2.9;
   - colonies with life fall from 13 to 6–9, then 5–6.

   After that, the Habitat holds a **dynamic equilibrium** in every seed: 18–20 living, with births equal to endings at
   about 14.5 an hour. Across 20 hours × 5 seeds, it shows:
   - no distinct regimes;
   - no synchrony between colonies beyond chance;
   - no persistence beyond about 15 minutes;
   - no rhythm longer than a generation.

   Over days, seed 0's second day shows a **slow contraction** rather than a phase. Living fall from 18.2 to 16.7, one
   core colony is largely lost, and matter leaks beyond the colonies' reach.
2. **Individually, the native world is mostly asleep.** At any moment 81–84% of the living are dormant and about a
   quarter are declining toward their end. A typical life of about 43 minutes spends three quarters of its time dormant
   and almost never reaches the release gate.

   So "dormant" cannot stand for decline. What separates a resident that will end from one that will not is its fill
   (body/need) and the fill's 5-minute trend.
3. **Collective fluctuations are asynchronous local turnover.** Clusters of residents starving at once are as frequent
   and as large as independent colonies would produce. Each is followed by a pulse of endings and births, not by a
   decline of the whole.
4. **Space, not time, carries the world's condition.** After the adjustment a fixed core of six colonies (1, 3, 4, 8, 10
   and 12) holds nearly all life. Six others are abandoned: their ground never again gathers enough matter to take a
   newborn. One marginal colony (6) beats between presence and absence once a generation.
5. **In the Habitat, these conditions are barely visible.** The arrival (four residents standing) and a decline peak
   (four dormant, two starving) look nearly the same at visitor height. Colony architecture dominates the view, and an
   abandoned colony keeps its permanent structures. The one collective signal the atmosphere already carries is the
   need cue's veil (E01), where residents call.

## Method

- **Runs:** `research/c06/collective.mjs`.
  - The space is built as the Habitat builds ahab12 and every lifecycle is stepped together (0.1 s), as `?at=` does.
  - Each lifecycle's seed is offset by SEED·7919, so seed 0 is the page's world.
  - The script only records:
    - every living resident's stage, fill, need, calling and running totals, every 10 s;
    - every stage change, with its fill, and every birth;
    - the lifecycles' own events (wake, need, give, arrive, release, import, weather), on one clock;
    - per minute, the world's matter by pool, per-colony state and uptake by source;
    - establishment potential every 10 minutes.
- **Reproducibility:**
  - Seed 0 reproduces the stored C04 run (`research/c04/runs/c04_w2m_s0`) exactly: the same living per colony, bodies
    and total at minutes 0–3, and the same 18 living and total 9.4745 at 24 h.
  - The Habitat replay at six moments matched the record's per-resident fill to within 0.0005.
- **Analysis:** `research/c06/` (`s92.py`, `analyse.py`, `individual.py`, `colonies.py`, `phases.py`, `figures.py`,
  `episodes.py`, `annotate.py`).
- **Windows:** the first four hours are treated as the adjustment from arrival. Every cross-seed statistic is over 4–24
  h; seed 0's 24–48 h is read separately.

### What the simulation knows (states) and what this study adds (categories)

**The simulation's states and thresholds** (`lib/lifecycle.js`, DORMANCY and RENEW):

| State | Entered | Left |
|---|---|---|
| forming (a seedling) | born on residue ≥ 0.6 of its need within 1.6 m. The colony must have under 4 non-ended residents (the dormant count), none forming, and ≥ 240 s since its last birth | stands once it holds 0.6 (or 0.4 by 300 s); else it ends |
| holding | standing; spends 1/2500 of its need a second | dormant below fill 0.40; recedes and releases only at fill ≥ 0.70 after its hold |
| dormant | fill < 0.40; spends 1/3000 a second; its reach widens from 0.8 to 1.6 m | wakes at fill ≥ 0.55; **ends at fill ≤ 0.12** |
| receding, releasing | fill ≥ 0.70 after its hold | stands again with what it keeps |

**This study's analytical categories** are derived from the same thresholds. They are not simulation states.

| Category | Definition |
|---|---|
| newborn | forming |
| surplus | standing at ≥ 0.70, able to release |
| standing | holding at 0.40–0.70 and keeping up |
| weakening | holding and losing ground |
| resting | dormant and not losing ground: replenished at least half as fast as it spends |
| starving | dormant and losing ground |

"Losing ground" is a fall in fill of more than 0.05 over 5 minutes. That is half of what upkeep alone takes, about 0.10
over 5 minutes.

## 1. Individual vitality

**The living over 4–24 h, by seed:**

| Seed | Living (mean ± sd, range) | Dormant | Below 0.40 | Starving | Resting | Standing | Weakening | Newborn | Births/h | Endings/h | Dormancies/h | Wakes/h | Gifts/h |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 18.2 ± 1.6 (14–23) | 81% | 51% | 27% | 54% | 10% | 6% | 3% | 14.2 | 14.2 | 24.9 | 10.4 | 72 |
| 1 | 18.9 ± 1.2 (16–22) | 82% | 51% | 26% | 56% | 9% | 6% | 3% | 14.6 | 14.6 | 24.8 | 10.3 | 77 |
| 2 | 20.1 ± 1.2 (16–23) | 84% | 54% | 26% | 58% | 8% | 5% | 3% | 14.7 | 14.4 | 23.5 | 8.8 | 85 |
| 3 | 18.5 ± 1.3 (14–22) | 83% | 52% | 24% | 58% | 9% | 5% | 3% | 13.8 | 13.9 | 23.2 | 9.3 | 78 |
| 4 | 19.9 ± 1.2 (16–23) | 83% | 56% | 26% | 58% | 8% | 5% | 3% | 14.6 | 14.7 | 23.5 | 8.8 | 84 |

**Dormancy is the ordinary condition of life, entered through insufficiency.**
- A resident goes dormant only when its fill falls below 0.40. Dormancy then lowers its upkeep by a sixth and widens its
  reach, so it is both conservation and search.
- Of 2 398 dormancies over 4–24 h:
  - **58% ended in death.** Median 33 minutes, never under 14: upkeep alone takes 14 minutes to drain 0.40 to 0.12.
  - **39% woke.** Median 3 minutes; most are brief dips.
  - 3% were still open at the end.
- A gift reached 36% of the dormancies that woke but 53% of those that ended. Support does not decide the outcome.

**A life.** Lives that began and ended within 4–24 h:
- 1 377 lives, median **43 minutes** (10%: 30; 90%: 66);
- on average, 6% of a life forming, 13% standing, 6% weakening, 31% resting and **44% starving**;
- almost none reached the 0.70 release gate. Seedlings stand at 0.6, so post-arrival newborns never release (as C04
  found).

![Every resident's fill, seed 0, 6–9 h](images/c06-s92-lives.png)

**Which variables describe individual vitality.** Fill and its 5-minute trend decide a dormant resident's fate. The
table gives the probability that a dormant resident ends within the next 20 minutes (4–24 h, all seeds):

| Fill (dormant) | Losing fast (< −0.08 / 5 min) | Losing (−0.08 to −0.05) | Steady (−0.05 to 0) | Gaining a little (0 to 0.05) | Gaining (> 0.05) |
|---|---|---|---|---|---|
| ≤ 0.20 | 98% | 96% | 84% | 63% | (53%, n 62) |
| 0.20–0.30 | 93% | 83% | 45% | 28% | 41% |
| 0.30–0.40 | 34% | 35% | 10% | 7% | 8% |
| 0.40–0.55 | 20% | 3% | 1% | 2% | 2% |

- The stage adds the threshold-crossings (dormant, woken).
- The need cue (calling below 0.42) adds nothing beyond fill.
- There is no other per-resident reserve in the simulation.

## 2. The population over time

![Population timeline: five seeds](images/c06-s92-population.png)

**The adjustment (0–4 h) is real, and the world's only collective decline.** The arrival is the world's starting
endowment: 13 colonies, each grown for its own age (0–900 s) without renewal or weathering, with most of the world's
matter in living bodies.
- **The fall:**
  - living: from 35–36 to 25–28 at 1 h, 22–26 at 2 h, and 16–22 at 4 h;
  - living matter: from 6.35–6.52 to 2.19–2.87 at 4 h;
  - colonies with life: from 13 to 6–9.
- It does not reverse in any seed. The arrival state is therefore not a measure of health: it is a transient that no
  part of the ecology regenerates.
- A visitor arriving at ahab12 sees this endowment and the first minutes of its adjustment. The equilibrium is reached
  only with `?at=` or a long stay.

**After it, a stationary equilibrium.** In every seed over 4–24 h:
- 18–20 living, with a standard deviation of 1.2–1.6;
- births and endings equal, at about 14.5 an hour;
- the dormant share flat at 0.81–0.84 and the starving share flat at about 0.25.

Absolute counts and proportions tell the same story: the population does not shrink after the adjustment, so its shares
are not flattered by survivors.

![Seed 0 over 48 h](images/c06-s92-longrun.png)

**The second day: a slow contraction, not a season.** In seed 0's 24–48 h, the dormant and starving shares are unchanged
(0.82 and 0.25), but the world contracts:

| Seed 0 | 4–24 h | 24–48 h |
|---|---|---|
| Living (mean ± sd) | 18.2 ± 1.6 | 16.7 ± 1.0 |
| Colonies with life (mean) | 6.7 | 5.4 |
| Colony 3's occupancy | 97% | 16% |
| Births and endings per hour (in balance) | 14.2 | 12.1 |
| Living matter (mean) | 2.45 | 2.19 |
| Residue beyond any colony's reach (end of period) | 1.80 | 2.28 |

- Matter beyond any colony's reach rose by about 0.02 per hour in the second day. Across the five seeds over 4–24 h,
  that pool rose by 0–0.026 per hour.
- If this persists, the equilibrium is a very slow exhaustion: matter leaks out of the circulation, as C03's permanent
  remnant once locked it. It would be a trend, not a phase.
- This rests on one seed's second day; it is a lead for a longer study, not a finding.

## 3. Collective decline and recovery

![Collective decline: concurrency against the null, episodes, and what follows them](images/c06-s92-collective.png)

**Concurrent decline.**
- The number of residents starving at once and the number of colonies with a starving resident both match a time-shift
  null almost exactly. In that null, each colony keeps its own dynamics but colonies are shifted against one another in
  time.
- The variance of the world's totals relative to that null:

  | Measure | Variance ratio over seeds | Tests below p < 0.05 |
  |---|---|---|
  | Starving | 0.91–1.05 | 0 of 5 |
  | Dormant | 0.83–1.00 | 0 of 5 |
  | Living | 0.67–1.05 | 1 of 5 (p 0.03) |
  | Standing | 0.93–1.07 | 0 of 5 |

- Colony pairs are uncorrelated: the mean correlation of their starving counts is 0.004, and of their living counts
  −0.01.

Colonies neither decline together nor compensate one another. The world's collective condition is a sum of independent
local fluctuations.

**Episodes.**
- The top decile is 7 or more residents starving at once for 3 or more minutes. These episodes come about 1.4 times an
  hour, last 3–20 minutes and peak at 7–11.
- Around an episode's onset, endings and births dip, then both spike together. The living fall by about half a resident
  over the next hour.

An "episode" is a turnover pulse: the starving end, their remains and freed places take newborns. It is not a decline of
the whole.

**Persistence.**
- The living count decorrelates (to 1/e) in 12–16 minutes, living matter in 9–12 and the starving share in 5–6.
- Fluctuations are minutes long, not hours.

**Recovery** is local and immediate: births follow endings within minutes, in the same colonies. A sustained collective
decline followed by a collective recovery does not occur after the adjustment.

## 4. Colonies: core, margin and absence

![Colony histories, seed 0](images/c06-s92-colonies.png)

**Occupancy over 4–24 h** (mean of five seeds; occupancy range across seeds in brackets):

| Colony | Occupied | Mean living | Births per hour | Starving share of its living |
|---|---|---|---|---|
| 0 | 4% (0–9%) | 0.0 | 0.10 | 51% |
| 1 | 100% (100–100%) | 4.0 | 2.41 | 22% |
| 2 | 2% (0–9%) | 0.0 | 0.05 | 37% |
| 3 | 97% (86–100%) | 2.2 | 2.16 | 29% |
| 4 | 100% (100–100%) | 3.9 | 2.40 | 20% |
| 5 | 2% (0–6%) | 0.0 | 0.04 | 24% |
| 6 | 33% (4–72%) | 0.3 | 0.73 | 54% |
| 7 | 0% (0–0%) | 0.0 | 0.00 | 0% |
| 8 | 100% (100–100%) | 2.6 | 2.35 | 31% |
| 9 | 3% (0–13%) | 0.0 | 0.06 | 11% |
| 10 | 100% (100–100%) | 2.6 | 2.47 | 28% |
| 11 | 0% (0–0%) | 0.0 | 0.00 | 0% |
| 12 | 100% (100–100%) | 3.4 | 2.58 | 26% |

**The core** (1, 3, 4, 8, 10 and 12) holds nearly all life in every seed, each colony with about 2.4 births an hour.

**Abandonment is the ground's, not the season's.**
- Colonies 7 and 11 empty within the first hour in every seed and never take a newborn again.
- In 96% of long absences, no place on the colony's ground can take a newborn. The most matter within reach is 0.79–0.92
  of a newborn's share; weathered matter stays where it falls, and it falls in the core.
- The rare recolonisations are single newborns that do not last:
  - seed 0: colony 0 at 4:18 after 246 minutes empty;
  - colony 2 at 6:16 after 220 minutes;
  - colony 5 at 12:38 after 342 minutes.

**The margin.**
- Colony 6, and late in seed 0 colony 3, alternate between one resident and none.
- In seed 0 after 24 h, colony 6 beats with a period of 64 minutes: a newborn lives about 25 minutes, then the place
  stands empty for about 40.
- This is the generation-scale rhythm found in some seeds' spectra. It is local, not world-wide.

## 5. Matter circulation and regeneration

![Matter: pools, flows and regenerative capacity, seed 0](images/c06-s92-matter.png)

**Matter over 4–24 h, by seed:**

| | Seed 0 | Seed 1 | Seed 2 | Seed 3 | Seed 4 |
|---|---|---|---|---|---|
| Uptake per hour | 8.78 | 9.16 | 9.60 | 8.84 | 9.46 |
| … from the living's shed (upkeep, films) | 55% | 55% | 59% | 57% | 58% |
| … from the dead's remains | 35% | 34% | 31% | 32% | 32% |
| … gifts (support) | 7.5% | 7.5% | 8.2% | 8.2% | 7.9% |
| … contours directly, another colony | 2.5%, 0% | 2.6%, 0.1% | 2.5%, 0.1% | 2.5%, 0.1% | 2.5%, 0.1% |
| Living matter (mean) | 2.45 | 2.53 | 2.64 | 2.44 | 2.58 |
| Turnover of living matter | 16.8 min | 16.6 min | 16.5 min | 16.5 min | 16.4 min |
| Weathered back per hour | 0.39 | 0.39 | 0.38 | 0.37 | 0.40 |
| Newborn's ground that was the dead's | 63% | 63% | 65% | 64% | 65% |
| Residue beyond any colony (at 24 h) | 1.80 | 1.93 | 1.75 | 1.90 | 1.96 |
| Remnant (stable contours, at 24 h) | 0.42 | 0.49 | 0.52 | 0.44 | 0.48 |

The total is conserved at 9.4734, with Float32 drift of at most 0.0011 by 24 h.

**Circulation is fast and steady; regeneration is local and capped.**
- Living matter turns over every 16–17 minutes, mostly through neighbours' upkeep and the remains of the dead.
- Births are limited by the colony cap (four non-ended residents, the dormant included) and the cool-down, not by matter
  in the core.
- About a fifth of the world's matter lies beyond any colony's reach, a pool the ecology cannot use. It grows slowly in
  most seeds (§2).

**What precedes the hour ahead.** Each 30-minute window was classed by what followed it:
- 73% held steady;
- 14% declined by two or more living;
- 13% regenerated by two or more.

The present conditions that differ before decline and regeneration are turnover terms, not condition. The effect sizes
are the difference in medians from holding windows, in interquartile ranges:
- before decline: **births +0.5** (a cohort that will soon age out) and fewer empty colonies;
- before regeneration: **endings +0.5** and **contour matter +0.4** (remains about to weather);
- the starving and dormant shares, and mean fill: **0.2 or less**.

The strongest single predictor is the recent trend itself, at Spearman −0.38: a rise falls back. That is mean reversion,
the signature of a self-regulating equilibrium.

## 6. Do ecological seasons emerge?

The four dimensions of collective condition behave as follows:

| Dimension | Measure | Result |
|---|---|---|
| Prevalence | Starving share of the living | Flat at about 0.25 after the adjustment |
| Spatial extent | Colonies with a starving resident, and colonies with life | Matches independent colonies; occupancy set by the adjustment (the core); in seed 0's second day one more core colony is largely lost |
| Persistence | Decorrelation time | 5–16 minutes |
| Trajectory | Next-hour change | Mean-reverting over hours. Over days, a slow contraction in seed 0's second day (living 18.2 → 16.7, colonies with life 6.7 → 5.4, matter leaking out of reach) |

**Regimes.** A mixture model over the windowed condition first preferred two components. Those components separate
moments by how many colonies stand empty, which is the seeds' fixed geography. Standardised within each seed and without
that count, one component fits best (BIC 7050 against 7118 for two).

**Rhythm.**
- Against an AR(1) background, the strongest spectral peaks are at about 64 minutes in seeds 0 and 2 (p 0.003–0.01), and
  at 16 or 51 minutes in others.
- These are generation-scale beats from marginal colonies. They are small, inconsistent between seeds, and nothing longer
  appears.

**So the current ecology has no seasons.** It has one irreversible collective decline from its starting conditions, a
fixed spatial structure, and asynchronous turnover at the scale of a generation. That is valuable as a finding:
- a Global Vitality Index computed from it today would be constant after the fourth hour;
- Residual Afterglow would never arrive, or would arrive once, during the adjustment, and never leave.

## 7. The Habitat at these moments

**Six moments of seed 0**, visited in one session in lockstep with the record. They were chosen by
`research/c06/episodes.py` and the group searches in this study; the list is `research/c06/s92_capture_moments.json`.

| Moment | World time | Place | The record |
|---|---|---|---|
| Arrival | 0:00 | colony 4 | four standing (0.50–0.62) |
| Active | 6:48 | colony 4 | three standing, one dormant |
| Mixed | 8:52 | colony 4 | one standing (0.43); three dormant (0.24–0.40) |
| Decline | 9:18 | colony 4 | all four dormant, two starving; 10 of 19 starving world-wide, the peak of 6–13 h |
| Absence | 9:47 | colony 5 | empty for 342 minutes (6:56–12:38) |
| Renewal | 12:46 | colony 5 | one newborn, eight minutes after its birth, already dormant at 0.36 |

![The arrival and the decline peak, colony 4 at visitor height](images/c06-s92-ep-arrival-vs-decline.jpg)

![The decline peak, labelled from the record (technical copy)](images/c06-s92-ep-decline-labelled.jpg)

![Healthy and weakened together, 8:52, close (technical copy)](images/c06-s92-ep-mixed-close-labelled.jpg)

![An absence: colony 5 from above, 9:47 (technical copy)](images/c06-s92-ep-absence-elevated-labelled.jpg)

![A renewal: colony 5's newborn, 12:46 (technical copy)](images/c06-s92-ep-renewal-close-labelled.jpg)

![Staged: Residual Afterglow's atmosphere at the decline peak, the residents drawn as they are](images/c06-s92-ep-decline-staged-afterglow.jpg)

**What the views show.**
- **The arrival and the decline peak look nearly the same at visitor height.** The residents are sheets under a metre tall
  inside colony 4's much larger architecture of films, arches and bloom, which dominate the view (as Study 88's audit
  found: residents ≤ 0.5% of a visitor view). A standing resident and a dormant one differ in posture and gathering, but
  at 3.8 m and behind architecture the difference hardly registers.
- **Healthy and weakened residents coexist** in every group after the adjustment, across neighbouring colonies:
  standing, a newborn, resting and starving within a few metres. Nothing in the frame sorts them.
- **An absence does not read as absence.** Colony 5 at 9:47 keeps its architecture and formations; the old contours
  have weathered into the ground. Only the missing residents mark it, and they were barely visible before.
- **A renewal is a single newborn** on old ground. It rises among the remains and is dormant within minutes. Accumulated
  history (deposits, formations, the record's satin) stays recognisable around it; the newborn is the small change.
- **The atmosphere already carries one collective signal:** E01's need-cue veil, the pink arc. It appears at the decline
  peak, where residents call, and not at the arrival.
- **Staged Afterglow.** With the residents drawn as they are (their decline share 0), the twilight sits over an
  unchanged scene. It shows how much the atmosphere, not the residents, would have to carry.

**In motion.** Three 12-second previews, each a visitor's slow arc round colony 4 at 3.8 m on the same path, all in
`docs/presentation/final/media/`:
- `ahab12_technical_s92-colony4-arrival-group_realtime.mp4`: the arrival;
- `ahab12_technical_s92-colony4-equilibrium-0918-group_realtime.mp4`: the decline peak;
- `ahab12-afterglow_technical_s92-staged-atmosphere-colony4-0918-residents-own_realtime.mp4`: staged, with the residents
  drawn as they are;
- `ahab12_compare_s92-arrival-vs-equilibrium_colony4-group_realtime.mp4`: the first two side by side and labelled.

**What the drawing does.** Study 40's states draw a resident by its own fill, from fully awake at 0.66 to fully at rest
at 0.34. At rest:
- its breath is a fifth as deep and about three times slower (×1.5 → ×0.3 depth, ×0.85 → ×2.6 period of a 9-second
  breath);
- it gathers;
- it lies low.

Colony 4's group stood at 0.50–0.62 at arrival, so it was drawn mostly awake. At 9:18 it lay at 0.24–0.50, drawn
mostly at rest.

**In the frames,** sampled across each preview:
- the arrival's group stands, upright sheets among the architecture;
- the equilibrium's lies low and gathered. By the drawing's parameters, its breath is also shallower and slower.

The difference is real but small against the architecture's own films, which sway with the air but do not change with
the residents' condition. A group of residents reads as a few low shapes inside a large, unchanging colony.

*(These observations come from frames and the drawing's parameters. Judge the motion itself in the previews.)*

## Assessment

1. **Do meaningful collective phases emerge?** Not in the current ecology.
   - There is one collective decline, the adjustment from the arrival endowment, which is irreversible.
   - After it there is an equilibrium of asynchronous, generation-scale turnover on a fixed spatial core.
   - Local presence/absence beats exist at the margin, but no global equilibrium, decline, silence and renewal
     alternate.
   - Over days there may be a slow exhaustion, seen in one seed's second day: a trend without recovery, not a cycle.
2. **Which variables distinguish decline, equilibrium and regeneration?**
   - **Individually:** fill and its trend. The stage marks the thresholds, but dormancy alone is not decline.
   - **Collectively,** in the record, only the adjustment separates from the equilibrium. It does so by:
     - colonies with life;
     - living matter and the living count (absolute);
     - the matter on colony ground that can take a newborn (establishment potential);
     - the balance of births and endings over hours.
   - The starving share stays flat; it does not separate them.
3. **What evidence could justify seasonal transitions?** A sustained, synchronised departure from the equilibrium:
   - **Duration:** hours, not minutes, beyond the decorrelation time of about 15 minutes.
   - **Size:**
     - colonies with life outside the equilibrium's range (5–9 over 4–24 h);
     - living matter or the living count beyond two standard deviations of the equilibrium (about 15–23 living);
     - an imbalance of births and endings accumulating over an hour or more.
   - **Synchrony:** more than independent colonies produce, by the time-shift null.
   - **Recovery:** a measured return of occupancy and living matter after the departure.

   None of these occurs after the adjustment. Seasons would need a source of slow, world-wide variation that the
   ecology does not have now. This study introduces none; it is a design question for later.
4. **Does the resident and membrane behaviour express these conditions?**
   - **Individually, in principle:** the drawing follows fill (Study 40's states: dormant residents lie low and gather;
     breath and tension follow rest).
   - **In practice, at visitor scale, barely:**
     - residents are small and translucent inside the architecture;
     - a mostly standing group and an all-dormant one are hard to tell apart in stills;
     - permanent structures hide absence.
   - **Collective conditions** are expressed only by the need cue's veil, and by occupancy over hours, which the
     architecture masks.

   If the atmosphere is to express the collective condition, it would be the main carrier, as Study 91's staged
   twilight suggests. The residents' own drawing is already right in kind but too small to carry it.
5. **What remains uncertain.**
   - One world (ahab12's terrain, seed 0's world D). Five lifecycle seeds were run to 24 h; only one to 48 h.
   - The second day's contraction and the leak of matter out of reach need longer runs and more seeds before they count
     as findings.
   - The adjustment depends on the arrival endowment (each colony's pre-arrival age).
   - The categories' thresholds are this study's, derived from the simulation's own constants.
   - Float32 drift in the totals.
   - A live visit drifts from the headless record after arrival, because each colony advances on its own frames.
   - Behaviour beyond 48 h, and under other remnant time constants (19 200 s is provisional), is untested.

## Files

**Research** (`research/c06/`):
- `collective.mjs`: the instrumented runner.
- `s92.py`, `analyse.py`, `individual.py`, `colonies.py`, `phases.py`, `figures.py`, `episodes.py`, `annotate.py`: the
  analysis.
- `s92_summary.json`, `s92_individual.json`, `s92_colonies.json`, `s92_phases.json`, `s92_episodes.json`: the numbers.
- `s92_capture_moments.json`: the six moments as captured.
- Run outputs are kept locally in `research/c06/runs/` (gitignored, as C04's).

**To reproduce:** `node --import ./register.mjs collective.mjs` with `SEED=0..4 MIN=1440`, then the scripts with
`--burn 240`.

**Captures:**
- `research/c04/capture/study81-83/farewell.mjs`: modes `c92` (moments, cameras, residents on screen) and `c92clip`
  (previews, each the render loop's own frame).
- Annotated stills: `research/c06/annotate.py`.

**Images:** `docs/images/c06-s92-*`.

**Compute:**
- 5 runs in parallel: 23–25 minutes each for 24 h, and 57 minutes for the 48-h run.
- One Habitat session of about 7 minutes for the six moments, and about 11 minutes for the three previews.
