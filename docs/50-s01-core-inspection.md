# 50. S01 and the Core: ecological persistence and collective formation

*2026-11-29 · inspection and design discussion only. Nothing in the simulation, the Core, the resource balance or any material was changed.*

**Evidence:**
- headless runs of the baseline's simulation (`/habitat/b03final`, which is B03a's), same seed, two hours from arrival, with and without B (`images/s01-core-longrun-2h.png`; its "living" means active, not dormant);
- a code survey of the matter flows and of the Core;
- screenshots of the existing Core in the Habitat (`images/s01-core-existing-core.jpg`).

---

## 1. S01: where matter goes

### Implementation (code)
- **Stocks.**
  - Residents' bodies (with upkeep not yet laid, and the trickle buffer).
  - Airborne films.
  - One ground-residue grid per colony (0.19 m cells), recorded by source, arrival time and travel direction.
  - The contours of ended residents.
  - B parcels in transit.
- **Units.** A resident's need is 0.6 × its height; its fill is body / need.
- **Source.** Only the initial seeding: first residents placed at fill 1.0, 9.47 in all. There is no continuous input, and a newborn starts with nothing (`lifecycle.js` 487–498, 2044).
- **Flows.**
  - **Upkeep.** A resident spends need/2500 per second, laid in a ring 0.65–1.3 m round its own foot. It can never take that ring back.
  - **A release.** Only when holding at fill ≥ 0.7. The surplus above 0.6 is released as films, which settle as residue.
  - **Uptake.** Only from others' residue, within 0.8 m (1.6 m when dormant), and only while body < need.
  - **B.** Gifts from fill ≥ 0.52 down to 0.48; trickles of upkeep from fill ≥ 0.42.
  - **Birth.** Needs own-grid residue ≥ 0.05 within 0.6 m. The newborn's need is ≥ 0.36 and its body 0.
- **Sinks.** None: matter is conserved exactly; only films lost off the edge of the world leave it. It becomes *inaccessible*, though, in four ways:
  - residue beyond every living foot's reach;
  - each resident's own ring;
  - the half of a dead body that stays locked in its contour;
  - thin spreads below the formation threshold.
- **Present in the code, off in the baseline.**
  - The older conduit ("TissueNet"), with its pockets and stored "structure".
  - The weathering of contours. Doc 32 found weathering raised births about tenfold.

### Observed (2 h from arrival)

| minutes | active | dormant | ended | in bodies | ground residue | contours | out of reach (share of residue) | B sends / 5 min |
|---|---|---|---|---|---|---|---|---|
| 0 | 30 | 4 | 0 | 6.52 | 2.82 | 0 | – | – |
| 10 | 12 | 25 | 0 | 4.92 | 4.50 | 0 | 59% | 57 |
| 30 | 4 | 26 | 7 | 3.58 | 5.64 | 0.26 | 56% | 17 |
| 60 | 0 | 19 | 19 | 2.09 | 6.84 | 0.55 | 68% | 0 |
| 120 | 0 | 13 | 33 | 1.36 | 7.16 | 0.95 | **87% (6.3 of the world's 9.47)** | 0 |

- **Conservation.** Exact: 9.4734 throughout.
- **A.** Seven releases, all within the first 90 s; none after.
- **Pace.** Fast against a visit: most residents are dormant by the tenth minute (30 → 12 active). Dormant residents stay standing, folded lower.
- **Births.** Ten in two hours, nine of them after 49 minutes. A newborn starts with no body against a need of at least 0.36 (code). After 40 minutes, no more than three residents are ever active at once.
- **B.** 238 sends (1.83 of matter) in two hours; about 60 per 5 minutes at first, none after about 100 minutes.
- **Without B the course is the same.** B delays deaths: 25 ended at 75 minutes rather than 60, and 33 at two hours rather than about 92 minutes. It also keeps a little more in bodies late (1.36 against 0.92 at two hours). But it keeps no more residents active.

### Diagnosis
**What the world does.** It **exhausts.** It is neither a meaningful quietness nor a cycle. Within about 40 minutes of arrival its observable life is mostly over, and its matter has moved into the ground, increasingly out of everyone's reach. B redistributes what bodies still hold and delays deaths; it cannot recover matter from the ground.

**Why**, structurally:
1. **A's gate is above its own reserve** (0.7 against 0.6), and B drains the fullest residents first. A therefore fires only from the placement fill.
2. **Upkeep and A both disperse matter** (rings, films), and nothing gathers it again: residue never moves after it settles.
3. **No new matter enters,** and newborns have no endowment.
4. **Death locks half a body** in its contour.

**The choice S01 has always asked for:** a finite-life world (stages ending in quiet) or repeatable circulation. The world is already finite. What is missing is that its ending *means* anything: matter simply goes out of reach.

---

## 2. The existing Core

**What it is.**
- **Two things carry the name.**
  - The *mature Core* (Study 36): `/habitat/m5r2c` (Folded, `lib/core.js`) and `/habitat/m5r2g` (Grown, `lib/coreGrown.js`).
  - *Current/Living*: Study 28F's core material on the 04A/04B cellular forms. It is not used by the baseline's 04C′ form, so its buttons there do nothing.
- **Neither is in the baseline.** `b03final` has no Core.

**Implementation.**
- **Geometry.** It is built once, in a worker, from a *synthetic* history: seed 23, ten epochs of time, direction, amount and warmth.
  - A bulk of three fused ellipsoids.
  - One stratum per epoch, wrapping the body from its arrival side.
  - Meshed from a distance field, with an internal texture of age, material and warm matter.
  - About 3 m tall, its foot about 2.9 m across.
- **Placement.** Placed by hand at (0.5, −12) on the north shore, near colony 9, where the record of laid matter was thickest when it was placed.
- **Material.**
  - **Folded:** a refracting lavender glass whose depth is in its thickness, with an amber body that glows when lit from behind.
  - **Grown:** glass ribbons around a champagne-to-honey mass.
- **Motion.** None. (28F's Living material breathes on a timer.)
- **Relationships.** It reads nothing from the ecology and nothing reads it; there is only visitor collision. Its "history" records nothing that happened.

**Design history.**
- *17 Nov, agreed:* the Core emerges from residue, starts absent, has no immunity; not a landmark, brain or orb; no perpetual animation.
- *Study 36:* rejected as a plastic heart, as jelly or wax, and as a heart-like lump. Then hand composition. **No construction was ever accepted.**
- **29 Nov brief:** a Core that may become "a memorable spatial landmark". This revises the 17 Nov "not a landmark"; the latest direction is taken as current.

**Seen.**
- At encounter distance: a large glass mass with an amber body (Folded), or glass ribbons round a honey mass (Grown).
- From the landscape: a small amber knot beside a colony.
- Either way it reads as a placed object, not as part of the ecology.

**Worth keeping:**
- the **strata grammar** (one stratum per epoch, laid from its arrival direction with its amount and warmth): its form fits a real history exactly;
- the **interior record** of age and warm matter;
- the **site logic** (where matter has accumulated).

**Disconnected:**
- the synthetic history and fixed placement;
- the always-on amber (the warm accent is reserved for real exchange);
- the glass and honey materials, foreign to the accepted residue, tissue and matter;
- 28F's breathing.

---

## 3. What could drive a history-driven collective formation

**Already recorded in the running simulation:**
- **Deposition.** Every residue cell's matter by source, the time something last arrived there, and its travel direction (on since M5A). These are exactly the inputs the strata grammar was written for, but nothing connects them.
- **Accumulation.** A large and growing store that never decays (87% of the residue out of reach at two hours).
- **Connection history.** Each join and cord's carried matter, use, count, first and last use, and the hubs where routes converge.
- **Death.** Contours locking half a body; their weathering exists but is off.
- **Formation.** Births from residue, and inherited lean (A03's partial inheritance).

**Missing:**
- any process that moves matter after it has settled (gathering);
- any structure that grows from repeated activity at a place;
- any input or endowment that could start a new generation.

---

## 4. Directions

### A. Accretion: the Core as the world's slow record *(recommended)*
- **Ecological logic.** Matter that leaves circulation does not vanish; it gathers.
  - Out-of-reach residue and the locked half of the dead drift very slowly: downhill, and along established cords toward the confluence where most has settled and travelled.
  - There they accrete as one formation, absent at first. Each of its strata is a real epoch (arrival direction, amount, warmth from the cell records).
  - The world's exhaustion becomes its memory.
- **Spatial and experiential.**
  - A landmark that is not placed but *grows*, over the session, where the ecology concentrates. Its strata are legible history; it is larger in older, busier worlds.
  - Seen from the colonies, the cords lead to it.
- **Relation to A and B.**
  - A's dispersal and the dead feed it.
  - B's established cords are its tributaries.
  - It takes matter out of the residents' reach permanently (or very slowly), so it does not fight S01's finite life; it gives it meaning.
- **Dependencies.**
  - **New:** a slow gathering step on the residue grids (moderate) and an accretion stock with epochs.
  - **Reused:** the strata generator, fed real epochs.
  - **New:** incremental rebuilds of its form in the worker (moderate to high).
  - A material brought into the residue/tissue language (a design pass).
  - **Complexity:** medium to high.
- **S01.** Together. S01's decision becomes "finite life, with a record", and A's and B's rules need no change. Whether the fade's pace suits a visit is a separate question (below).

### B. Seasonal return: a store that fills and gives back
- **Ecological logic.** Quiet is a phase, not an end.
  - The same gathering fills a store (one Core or several reservoirs) during the long quiet.
  - When full, or on a long cycle, it releases a pulse that seeds an *endowed* new generation.
  - Seasons of activity and rest follow.
- **Spatial and experiential.**
  - The store visibly fills and empties.
  - A visitor meets the world in different seasons; revisiting means something.
- **Relation to A and B.** It closes A's loop. B carries the renewal outward.
- **Dependencies.** S01 balance work first:
  - gathering;
  - endowed births;
  - the gate/reserve relation;
  - release timing.

  Then the store's form follows its fill. **Complexity:** high (balance tuning, long runs).
- **S01.** First; the Core follows.

### C. Distributed formation: no single Core
- **Ecological logic.** Where flow repeatedly passes and matter repeatedly settles (well-used junctions, hubs, the sites of the dead), the substrate densifies into small mineral formations. The "Core" dissolves into many local records.
- **Spatial and experiential.** A constellation of quiet formations marking the network's history.
  - **Risk:** at hub and cord scale it may read as a network visualisation.
  - **Weakness:** it offers no single memorable place.
- **Relation to A and B.** Fed by B03's connection history and A's deposition.
- **Dependencies.**
  - **Exists:** the connection history and per-cell residue.
  - **Off:** contour weathering.
  - **New:** a local accretion form (moderate).
  - **Complexity:** medium.
- **S01.** Together.

### Recommendation
**Develop A, with S01 decided together** as a finite-life world whose ending becomes a record:
- It answers both questions with one mechanism: why the world falls quiet, and what the Core is.
- It reuses the Core's strongest idea (the strata grammar) with real data instead of seed 23.
- It turns the largest unexplained stock (out-of-reach residue) into the world's landmark.
- B can follow later if recurrence is wanted: the same gathering then also gives back.
- C's local formations could appear inside A as the accretion's tributaries, if the landmark alone feels too singular.

### Where the deferred items belong (no scope added)
- **Death trace.** Central to A and C: the dead's locked contours are the second-largest inaccessible stock (0.95 at two hours). Weathering them into the gathering is the natural death → structure link.
- **B04 (adaptive connectivity).** Later, and only if useful. Cords that grow toward unmet need could also become the routes by which matter reaches the accretion.
- **A03 (inheritance).** Relevant only if births become viable (direction B). Under A it can wait.

### For discussion
1. **Pace.** Is the current fade the intended finite life, or should S01 slow it? At present most residents are dormant by a visit's tenth minute, and active life is over in about 40 minutes.
2. **When the Core appears.** Present at arrival, grown from the 0–900 s of history each colony has before arrival, or emerging during the visit?
3. **One or many, kept or returned.** One landmark or several local formations (A against C)? Does gathered matter ever return to life (A against B)?

---

## Limitations of this inspection
- **One seed, two hours.** Longer runs and other seeds were not needed for the direction, but the time scales above are this seed's.
- **"Out of reach" is approximate:** 0.8 m of a standing foot, 1.6 m of a dormant one. It ignores uptake's own-ring rule and water.
- **The Core screenshots** come from older routes (m5r2c, m5r2g), before A01, A02, E01, X01 and B03's art direction.
