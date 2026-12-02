# 49 · B03: the tissue, the network and the substrate. Audit and design proposal

*2026-11-28, for design review. Nothing here is implemented.*

B03 builds on these accepted baselines:
- B01: `/habitat/b01i`, F″ matter.
- B02: `/habitat/b02f`, closed in doc 48 §12.
- A02: the a02f ground.
- E01: e01t.
- X01: x01c.

Evidence:
- `images/b03-network-map-1200s.png`: the network as simulated over 20 minutes.
- `images/b03-network-at-rest-views.jpg`: what a visitor sees when nothing is passing.
- `images/b03-transit-views.jpg`: a gift turning through a hub, a trickle on a strand from 4 m and 1.5 m, and colony 6's gift passing its hub.

## 1. The question

From the checklist (B03): the outer transmission sheath reads as a broad, relatively featureless transparent ribbon. It should be redesigned together with the network's morphology, its routing and its integration with the substrate, so that it feels like ecological tissue, not a drawing of a transport path. Three things need clarifying:
- Are the shared pool and non-exclusive uptake desirable?
- Is root → hub → root acceptable?
- How should cross-colony support read?

Acceptance: a documented decision. Any simulation change is audited separately for routing, timeline and conservation.

## 2. What exists

### 2.1 The simulation

Sources: `lib/support.js`, `lib/lifecycle.js`.

**One network for the whole Habitat.**
- **Hubs.** There are 13, one at each colony's centre, exactly at the base of the colony's anchor membrane.
- **Strands.** Hubs closer than 9 m are joined by strands: a spanning forest, plus up to three links per hub. That gives 8 strands, 4.2–9.2 m long and 48 m in all.
- **Five separate trees:** {4, 5, 7}, {1, 2, 3}, {0, 6, 8}, {9, 12}, {10, 11}.
- **Roots.** Each resident's foot is joined to its hub by a root, built the first time the resident gives or receives. Roots are 1.1–4.1 m long and straight; there were 16 at arrival and 35 after 20 minutes.
- **Fixed geometry.** It is seeded and fixed. "Grown before arrival" is narrative only.

**Routing.**
- Parcels take the shortest path over the network, at a fixed 0.16 m/s, with no capacity, queueing or loss.
- Within a colony a route is always root → hub → root. Across colonies it is root → strand → root; no multi-strand route occurred.
- Each strand and root keeps `use`, `carried` and `lastAt`, but nothing in b02f reads them.

**Need and supply.**
- Below 0.42 of its need, a resident breathes a need cue into the air: at most seven calls, then again after 300 s.
- A standing resident that hears it gives one of two things:
  - its surplus above a reserve of 0.48, as one gift of 0.004–0.05, then rests 60 s;
  - or, from 0.42, its diverted upkeep, in trickles of 0.005.

**Arrival.**
- The parcel comes out into the receiving colony's ground within 0.22 m of the addressee's foot, as residue keyed by the source colony. The addressee keeps only a record of it.
- Anyone in reach can take it up: standing residents within 0.8 m, dormant ones up to 1.6 m, the donor included, and a neighbouring colony across the border.

**Conservation** is exact: given = received + in transit, and imports = exports.

### 2.2 The drawing (b02f)

**No network at rest.** The permanent ribbons along strands and roots are hidden (`SupportLayer.jsx`) and nothing marks a hub. With no transfer under way, a visitor sees no B tissue at all.

**The sheath is a sleeve that travels with the matter.** `SupportSubstrateFlow` draws the four transfers nearest the camera.
- **Extent.** Around each parcel it draws 3.3–3.9 m of its route, a little ahead and mostly behind.
- **Shape.** A half-sunk dome 18–32 cm wide and 2–3 cm high.
- **Skin.** Visible only around the matter's body. Its highlights move in the matter's frame; only its width and how deep it sinks stay fixed on the route. This is the "broad, featureless transparent ribbon". Up close it is a faint glassy band around a slim glossy sliver; from 4 m it is a small warm streak (`images/b03-transit-views.jpg`).
- **Inside:** b01i's F″ mineral (accepted).

**Arrival and response.**
- A fixed 3 s pool widens and fades at the foot.
- The ground deposit sits where the residue lies (b02c, A02).
- The receiver's permeation and fullness (b02f) come from its own uptake, and the donor's gathering from B02.

**Static structures converge on the hubs and imply conduction.**
- Every colony's Bridgework reach starts 0.27–0.34 m from its hub.
- The colony tissue skin has 39 static veins (52 m) radiating from the hubs to the colony's forms. A "slow light" pulses across them in a wave with a 15.7 s period (`formMaterial.js`, "Veins carry a slow light between the colony's parts").
- The anchors and whorls stand on the hubs.
- None of these carries matter. B's real roots diverge from the veins by 0–166°.

## 3. What 20 minutes of simulation shows

Headless replays of b02f cover all colonies; the first is from arrival and the second, from about 10 s after, gives the map. Each runs 1200 s and conserves matter.

- **Parcels.** About 160 in all. 76% stay within a colony (about 4 m, about 25 s each). 24% cross between colonies (8–14 m, 49–87 s), carrying 20% of the matter.
- **The detour.** Within a colony the route is 3.2 times the direct distance (median; up to 6 times). In 92% of transfers it turns back by more than 90° at the hub, so the matter first travels away from the one it is for. Colony 6's gift: the two feet are 1.6 m apart, the matter travels 5.1 m and takes 32 s.
- **Idle strands.** Share of time with at least one parcel:
  - 4–5: 38%
  - 5–7: 16%
  - 1–2: 13%
  - all others: 0–10%; 0–6 was never used.

  Roots have a median of 8% (at most 33%).
- **Silent failures.** 24% of attempts to give fail unseen. Cues cross between the five trees but the tissue does not, so the donor keeps its matter and listens again 20 s later.
- **Who takes a gift.** The addressee takes 89%. The other 11% goes to its neighbours, including 2.6% back to the donor itself. 43% of parcels lose more than 5% to someone else. Residue lies a median of 0.5 s (90th percentile 30 s).
- **Reach.** Of 50 need episodes, 26 were reached within 5 minutes, a median of 53 s from first call to first arrival. Of 15 wakings, 8 came within two minutes of a delivery.
- **Trickles.** They make up 86% of parcels and 57% of matter, and keep the busiest trees almost continuously active. The four-transfer drawing cap hides some: tree {1, 2, 3} has more than four at once 11% of the time.

## 4. Where the ecology and the drawing disagree

1. **The detour.** Most of B is root → hub → root. The matter goes to the colony's centre and back out, away from the one it is for, through a hub that does nothing in the simulation and is not drawn.
2. **The visible network is the wrong one.** What a visitor always sees carries nothing: pulsing veins, Bridgework and anchors converging on the hubs. The real network of roots and strands is invisible except for 3–4 m around moving matter. That is implied conduction twice over.
3. **A sleeve, not tissue.** The sheath travels with the matter, so it reads as an object moving along a track. Tissue would stay where it is and be changed by what passes through it.
4. **Addressed in the picture, shared in the ground.** The sheath delivers to one foot. The ground then shares the gift, sometimes with the donor itself, and the B02 response appears on whoever took it.
5. **Arrival time.** The drawn pool lasts a fixed 3 s, but the matter is taken in a median of 0.5 s or lies for 30 s.
6. **Cross-colony support has no form.** A one-minute journey over 8–14 m is seen at most 4 m at a time. The cords between colonies are invisible, although one carries matter more than a third of the time and another never does.
7. **Listening without reach.** A quarter of giving fails silently between trees.
8. **Traffic, not events.** Trickles are most of B's traffic, yet they are drawn like gifts.

## 5. Recommendations on the four questions

### 5.1 The shared pool and non-exclusive uptake

**Recommended: addressed arrival, within the one substrate.**

How it would work:
- The parcel still comes out into the shared ground at the addressee's foot, so the one substrate and B's accepted deposit stay.
- For a while, roughly up to 60 s, only the addressee takes it up: the matter carries an address. This is not a second pool.
- The donor never takes back its own gift.
- Whatever is left after that time becomes common residue: the addressee may have ended, be full, or have moved out of reach.

Why:
- B is already 89% addressed. The 11% leak adds no ecology, only confusion, because the wrong resident responds.
- B's story (need → answer → recovery) is itself addressed.

What it changes in the simulation: `receiveSupport` and `takeUp`, with the residue's source keyed by addressee. To audit:
- conservation: unchanged by construction;
- deliveries and their timeline: the needy receive about 11% more, so check recoveries and wakings;
- uptake across colony borders.

### 5.2 Root → hub → root

There are two coherent answers. **Recommended: (a).**

**(a) Roots join roots within a colony; hubs remain only where cords enter a colony.**
- Within a colony, each root joins its nearest neighbours' roots, like a root graft, and a gift takes the shortest way between the feet. At colony 6 that is about 1.6–2 m instead of 5.1 m.
- Hubs stay as the junctions where a colony's roots meet a cord to another colony, so cross-colony routes keep their form.
- It removes the turn-back and the implied conduction at the colony's centre without inventing a new organ.
- Cost: within a colony, deliveries arrive two to three times sooner. Colony 6's gift would arrive at about 150 s instead of 172 s. B02's reviewed sequences and clean footage, and B01's "passes the hub" footage, would then show the old routing. They stay as records of their stage and would be re-shot after B03.

**(b) The hub as the colony's heart.**
- The routes stay as they are. The hub gets a real role as the colony's shared plexus: matter pools there briefly and is passed on (Study 33's conduit pockets are the precedent).
- The hub is drawn as the place where the colony's roots meet.
- It gives more conceptual weight, each colony as one body. But the detour stays three times the direct distance, and the heart needs a role in the simulation to be truthful.

### 5.3 Cross-colony support

**Cords, not ribbons.**
- A strand is drawn as a cord in the ground only as far as it has been used. How settled and deep it looks comes from its own record (`use`, `carried`, `lastAt`), fading over about 15 minutes unused (the simulation's `thin`, 900 s). So 4–5 would be a visible, settled cord and 0–6 nothing.
- When matter passes, the cord swells and clears locally around it, as roots do.
- The journey is read at its ends (the donor's gathering, the receiver's response) and in the cord between them. A visitor near the cord sees the pulse pass.

**Listening.** Recommended: donors answer only needs their tissue reaches. The cue is still heard, but no gift is attempted across a gap. This changes `hearNeed`; audit giving counts and the timeline.

**Later, optional (B03c).** Tissue could grow toward needs that recur across a gap, so a cord forms where it is needed and the network's morphology becomes emergent. That is a study of its own.

### 5.4 The sheath as tissue (drawing)

- **Stationary tissue, revealed by use.** Roots and cords are drawn as half-sunk, translucent tissue in the shared ground, in route coordinates. At rest it is faint, and only where it has been used, by its record. The visitor sees the real network only as far as its history reaches, and nothing where nothing has passed. Precedent: M5B7's spline domes, which are part of the ground, and the hidden use-driven ribbons, which are reused rather than invented.
- **Matter passes through it.** The tissue does not move. As matter passes, it swells, tautens and clears locally around it, in the residents' own physiological language (tension, curvature, transparency, fullness, as in B02). Afterwards it relaxes, a little more established than before. The b01i matter inside stays.
- **Trickles as a seep, gifts as pulses.** Trickles are drawn as a slow, continuous seep in a root that is already active, its own warmth and opacity rising a little, rather than as separate objects. Surplus gifts are distinct pulses. This is drawing only, by the parcel's kind.
- **Arrival from the uptake.** The matter leaves the tissue as the receiver takes it in, instead of a fixed 3 s.
- **Retire the decorative conduction.** The colony skin's static veins either become the real roots or lose their travelling pulse, so that light in the ground means matter really moving. To be coordinated with E03 (Bridgework and the static forms near hubs).
- **Draw by what is seen.** Choose transfers by what a visitor can see (nearest and newest). Drawing trickles as a seep makes most of them cheap, so more transfers can be drawn.

## 6. Proposed order (each step reviewable on its own)

1. **B03a: simulation decisions, if accepted.** Addressed arrival, reachable listening, and routing within colonies.
   - The audit is a headless 20-minute comparison on the same seed, before and after.
   - It compares deliveries, recoveries, wakings, conservation and travel times.
   - Done before anything is drawn.
2. **B03b: the tissue drawing on the decided routes.**
   - What it draws: stationary roots and cords revealed by use, their local response to passing matter, seep versus pulse, arrival from uptake, and the decorative vein pulse retired.
   - Evidence: views at walking distance (4–5 m) and up close (1–1.5 m) of a within-colony gift and a cross-colony trickle, and a wide view of a used tree, b02f against b03.
3. **B03c (later, optional): growth.** Cords form where needs recur across a gap.

Preserved in every option:
- b01i's matter, b02f's receiving, A02's ground, E01 and X01;
- no pipes, cables, beads, crawling forms or glowing lines;
- the warm accent only where matter really changes hands.

## 7. Decisions for you

1. Arrival: addressed (recommended), or the shared pool as now?
2. Within colonies: roots join roots (recommended), or the hub as the colony's heart?
3. Listening: donors answer only needs their tissue reaches (recommended), with growth across gaps as a later study?
4. Use-revealed tissue: how long does unused tissue stay visible? The simulation's 15 minutes, or shorter?
5. Trickles: drawn as a seep rather than as parcels?

## 8. B03a: the ecological and routing decisions (2026-11-28, implemented; `/habitat/b03a`)

These are the decisions you approved in the B03 brief. Each is a `SUPPORT` rule that is off unless a space asks for it (lib/support.js, lib/lifecycle.js, lib/morph.js), so b02f and every earlier space are unchanged. A same-seed rerun of b02f matched the earlier run exactly.

- **Arrival and redistribution** (`keepFor: 60`).
  - The gift still comes out into the one ground at its addressee's foot, so its accepted deposit, the residue and the ledger stay as they are.
  - For 60 s only the addressee can take it up. For anyone else it is blocked: the donor, its neighbours, and a neighbouring colony across the border (`Lifecycle.keptFor`, `useKept`). The addressee's uptake draws its reservation down first.
  - After that, whatever is left belongs to the ground. A reservation also ends early if its addressee has ended.
  - Why 60 s: kept gifts were taken up in a median 1.5 s, 90% within 36 s, and the slowest in 59 s (mixed ground, slow dormant uptake). In 20 minutes one trickle (0.005) expired unclaimed.
- **Topology** (`direct`).
  - Within a colony, its living residents' feet and its hub are joined as a Gabriel graph: a pair is joined unless another lies between them.
  - The joins are short and never cross, the colony is one piece, and a route around another resident never turns back by more than a right angle.
  - The graph is rebuilt about once a second as residents come and end. A join no longer needed is kept, latent, with its record.
  - Within a colony a gift takes the shortest way through its own tissue. Between colonies it goes to its hub, along the unchanged strands, and out from the other hub. The hub is a junction, not a node or an organ, and nothing is drawn there.
  - I tried the relative-neighbourhood graph first. It drops every triangle's longest side, so 32% of routes went round a third resident and turned back.
- **Perception and ability to respond** (`reachable`).
  - Perception is unchanged: every need's cue and dose, as E01 draws them, including adaptation.
  - Giving, and sending diverted upkeep, answer only needs the tissue reaches: a separate dose of reachable needs, and the strongest reachable need as `heard`. Nothing gathers toward a need that cannot be answered.
  - There are no new events, readiness states or gestures. (In b02f's soft perception, readiness to give is not drawn.)
- **Connection history.** Each join and strand keeps four records: what it has carried (`carried`), how often (`count`), since when and how lately (`firstAt`, `lastAt`), and its use thinning over 15 minutes (`use`). Only the drawing reads them (§9).

**Same-seed audit.** Headless, from arrival, using the app's own modules:

| | b02f | b03a |
|---|---|---|
| world matter, drift over 20 min | 1.5e-6 | 3.6e-6 (float rounding) |
| parcels sent (gifts + trickles) | 161 (23 + 138) | 167 (21 + 146) |
| attempts that failed for want of a route | 51 | 0 |
| a resident perceiving a need it cannot reach (resident-seconds) | n/a | 244 |
| within a colony: route, ratio to the direct way, turning back, time | 4.04 m, 3.2×, 92%, 25 s | 1.66 m, 1.01×, 0%, 10 s |
| across colonies: route, time | 9.7 m, 61 s | 9.7 m, 61 s |
| B matter taken up by its addressee | 89% | 100% (one 0.005 trickle unclaimed) |
| need episodes reached within 5 min (20 min) | 26 of 50 | 24 of 51 |
| first call to first arrival, median (20 / 40 min) | 53 / 55 s | 34 / 55 s |
| wakings (20 / 40 min) | 15 / 24 | 10 / 21 |
| dormancies, endings (20 min) | 37, 3 | 36, 3 |

- **Within colonies:** 93 gifts take a single direct join; 28 bend once (at most 1.21×).
- **Wakings:** the 20-minute difference is within run-to-run variation (b02f 15 then 9, b03a 10 then 11). Over 40 minutes the needs reached (36 each) and the median delay (55 s each) are the same.
- **For S01:** B03a does not change the overall balance. Both worlds drift toward dormancy: after 40 minutes, 23 of 37 residents are dormant and 11–13 have ended. Not tuned.
- **A bug found and fixed.** `SUPPORT.reserve` is a giver's reserve (0.48). The new rule, first named `reserve`, overrode it through a duplicate key, so b02f's donors gave everything above zero. It is renamed `keepFor`, and b02f's run checked identical to the earlier one.

## 9. B03b-1: living tissue, three morphologies (2026-11-28, for design review)

The routes are `/habitat/b03fold` (A), `/habitat/b03lam` (B) and `/habitat/b03grow` (C). All three share the B03a simulation and one material vocabulary, but each has its own geometry (components/LivingTissue.jsx).

What is common to all three:
- **Where the tissue is.** It is drawn along every join of the network (the colonies' joins and the 8 strands), anchored in the world and built once per change of the network. It never travels with a parcel.
  - Its presence follows its record. A join that has carried nothing lies latent, low and faint. An established one is risen and fuller, and recent use raises it a little more.
  - Presence changes over minutes (eased 12 s). A join no longer needed fades into the ground.
- **Material.** A frosted sheet whose depth is its optical thickness (Mørch): clear seen face on, a saturated lilac to violet seen edge on, where it folds and where layers overlap.
  - Luminous rims run along free edges and lips, with a faint thin-film sheen where it turns, the residents' own pearl. There is no emission.
  - Into the ground it takes the ground's colour, with a soft imprint in the substrate beneath it.
  - Against lavender its legibility comes from chroma. A deep hyacinth, seen edge on from walking height, read as stains, so the depth colour is never darker than the ground.
- **Resting motion.** A slow, delayed undulation along each join (periods about 12–20 s): free edges move 1.5–4 cm, anchored edges stay still, and each section has its own phase. A slower change of how far it rises gives it tension.
- **Matter through it.** b01i's matter (F″, emerging) is drawn without its sleeve (`OPTIC_MINERAL_R2_TISSUE`: skin off, highlights quieter).
  - Where a real parcel is, by its position, extent and amount, the tissue is fuller, risen, calmer and clearer.
  - It settles behind the parcel, and across the junction it has just left, within about 0.4 m for a gift and 0.7 m for a trickle (2.6 s and 4.5 s at the parcel's speed). It settles at the foot after arrival.
  - A trickle is a gentler, longer seep; a gift a distinct passage.
- **Decorative conduction.** In these studies the colony skin's vein light is still and dimmed (`veinPulse: false`). Archived spaces are unchanged.

The three studies:
- **A · folded tissue.** The residents' membrane laid along the join.
  - A broad sheet (0.4–0.9 m) draped over the ground and following it across its width. It swells into low domes (up to about 25 cm) and sinks elsewhere.
  - Uneven, slanting folds and a wandering crease. In places one edge lifts and curls (up to about 40 cm).
  - A second, overlapping sheet here and there. It narrows and lies down at hubs.
- **B · embedded lamination.** Overlapping rounded plates, mostly in the ground. Their leading edges emerge (up to about 16 cm) with a lip that shows their thickness. Two layers; along cords, fewer and further apart.
- **C · membranous outgrowth.** A low band with sparse, small asymmetric fins (up to about 24 cm) in the tissue's own violet.

What the render shows, judged in the Habitat (board `images/b03b-living-tissue-studies.jpg`):
- **A.** Up close and at walking distance, violet folded membranes join the feet, and the gift's matter visibly travels inside the tissue. It is busy where several joins meet at the anchor's base. From a distance it reads partly as lines, because its edge-on folds carry it.
- **B.** The most legible at walking distance: violet scales along the joins. Up close they are lenses with lips. Where the plates lie flat they risk reading as scattered petals or decals.
- **C.** The weakest. The base band is faint, and the small violet fins carry it only up close. At walking distance it nearly disappears.
- **All three.** Around colony centres the tissue overlaps the residents' pale membranes. Between colonies the cords are latent and mostly embedded, so the negative space is kept.

Checks:
- Builds; lint has no errors; no shader errors.
- GPU at 146 s, median, walk / close: b02f 12.9 / 9.9 ms; A 8.2 / 9.5; B 8.3 / 9.3; C 8.1 / 9.0. With the tissue hidden it is 8.4 / 9.6.
  - A texture re-sent every frame for the fullness profiles cost the GPU 6–7.5 ms, as floats or as bytes. The profiles are now uniforms.
  - The scenes without b02f's sleeve are cheaper than b02f.
- The tissue's geometry is about 50–130k vertices in one draw.

Limits:
- **Reference.** The ice-sheet reference did not come through, so B follows the description.
- **Motion.** It cannot be seen in stills; judge the previews.
- **Not yet done:**
  - the final morphology and its integration;
  - the junction's form where several joins meet at a hub;
  - the transition of the matter out of the tissue into the foot (it still comes out as residue, as before);
  - the hierarchy between local tissue and the cords between colonies, which needs its own review once a morphology is chosen.

Media (canvas only, real time, not final footage): `b03fold_experience_living-tissue-preview_colony6_realtime.mp4`, `b03lam_…` and `b03grow_…`. Each covers world 136 → 158 s at colony 6 from walking distance: resting tissue, then #2's 0.026 gift through its direct join into #3 (141 → 151 s), then settling.

## 10. For the design review

1. Which direction, or which combination? For example A's folded membrane for local tissue with B's lamination for cords. And how present should the tissue be at walking distance?
2. Junctions: how several joins should meet at an anchor's base without a node.
3. Cords between colonies: how much a latent cord should show, and how an established one should look.
4. C: develop it further, or drop it?

**B04 (adaptive connectivity) is a future, optional study.** Persistent unmet needs across a gap (244 resident-seconds of perceiving needs that cannot be reached, in 20 minutes) could, over time, grow tissue and so make new connections. Nothing of it is implemented.

## 11. B03b-2: Tidal Lamination (2026-11-28, for visual review; `/habitat/b03tide`)

**Review of B03b-1.**
- B03a is accepted.
- **A (fold):** has potential, but its saturated purple, frequent folds and overlapping joins read as purple cabbage or fabric laid on the landscape.
- **B (lamination):** rejected. Its separate polygonal sheets read as petals or stepping stones.
- **C (grow):** the most promising, for its gradual, almost tidal emergence from the substrate and recession into it, though too weak.

B03b-2 is one direction developed from C, with A's curvature used sparingly (components/TidalTissue.jsx). The references are layered and hummocked ice (`references/session-pastes/2026-11-28_b03-*`), Karin Mørch's *Amorphous*, and a tidal swash.

**How C's emergence worked.**
- Its band lay 1.6 cm below the ground, barely tilted.
- Its resting flutter (±4 cm along its normal) moved its free edges across the ground surface, so they were cut by the terrain, and a fade by height softened the cut.
- So it was mostly terrain clipping plus opacity; only its fins were geometry.
- In B03b-2 every surface has a low-tide and a high-tide pose and genuinely deforms between them (`aTide`). Its edges meet the ground by thinning (optical thickness going to nothing), not by being cut.

**One continuous tissue, three layers of it:**
- **Body, embedded.** Along every join, two or three thin layers are stacked as layered ice lies.
  - Each is narrower than the one under it, follows the ground across its width, and has a soft raised lip at its edge.
  - Where they overlap the tissue is deeper; their edges are its layered contour lines.
  - Each layer's edges spread and recede slowly at its own phase, as swash lines do. A single layer thinning evenly to its edges read as a wash with no form.
  - It is thinner along its middle, where the matter passes, so the matter reads through it.
  - At either end it thins to nothing into its junction's pool. Cut square across, its ends read as plates.
- **Laminae, emergent.** Some sections have stacks of thin sheets: three on a colony's own joins, two on cords.
  - They peel off the body, tilt 17–37° and lift a little at their free edge, which has a bright lip showing the thickness.
  - Each has a lobed outline: the free edge rounds into the body at both ends, is fullest off-centre, and has one slow swell along it.
  - Each thins into the body at its base and toward its ends, so it grows out of the body rather than lying on it.
  - Flat ends cut square across read as stacked cellophane plates; pointed ends read as shards (both seen and fixed before review).
  - Standing at 50–75° they read as more residents; low and stacked they read as the ground's own formation.
  - A short join (most within a colony are 1–2 m) has one long section about its middle; a longer join has several.
- **Junctions.** At a resident's foot or a hub, the joins widen and thin and merge into one shared, thin embedded pool. No ribbons cross at a point, and nothing marks the hub.
- **As the network changes** (a resident ends or begins, and its colony's graph with it):
  - a join that has left the network recedes into the ground over about 12 s, and a new one grows in;
  - a pool stays while any join meeting there is drawn, and recedes with the last of them;
  - nothing appears or disappears at once;
  - presence eases in the simulation's own time, so a seek (as the review recorder makes) lands in the state the simulation reached rather than easing there on camera, and a paused simulation holds.
- **The tide.**
  - Each lamina, and each body layer's edges, moves between its poses over about 36 s, each section at its own phase. The phase varies along a join without travelling one way, so it implies no flow.
  - **A colony's own joins** hold their form at rest whatever their history: density and opacity stay at least 80%. They unfold largely regardless of history (a latent one a little lower). Dimmed by history, as all joins first were, colony 4's joins were almost invisible at walking distance.
  - **A cord's body and laminae** are drawn, and unfold, only as far as the cord is established. Latent cords stay embedded and understated; an established one (4–5) shows a lifted section.
- **Material.** No purple.
  - Thin: pearl and pale lavender.
  - Deep, where layers overlap or turn edge on: smoky violet and a lavender grey-blue, with more chroma than the ground at about its lightness. With less, risen sheets seen edge on read as grey film; a greener grey-blue went teal over the violet ground.
  - A restrained opalescence in patches at grazing angles, limited to lilac, rose and pale blue.
  - A soft satin sheen and bright lips. No emission.
  - Its least optical thickness exists only where there is tissue. As a constant, it drew every sheet's outline at grazing angles, where the sheet's thickness had gone to nothing.
- **Transmission.**
  - Driven by the real parcels, as in B03b-1 (`driveTissue`).
  - Where matter is, the tissue is fuller, its laminae a little more risen and open, calmer and optically richer (deeper, more opalescent). It settles behind.
  - b01i's matter travels through it without a sleeve.

**What the render shows** (board `images/b03b2-tidal-lamination-compare.jpg`, against b03fold and b03grow at the same views; footage in `presentation/final/media/`, `b03tide_*`):
- **Where it reads.**
  - Around colony 1, at about 1.5 m, there are pale layered sheets and swash lines lying low among the residents' feet.
  - At walking distance, colony 4's joins are one continuous pale, layered band linking the residents and running into the cord.
  - At colony 1's junction the joins merge into one layer with curved outlines.
  - The established cord 4–5 shows a lifted layered section between two pools.
  - At colony 6 during the gift (established joins), the stacked laminae unfold and the matter glows pearl and rose inside the layered body. This is its strongest view.
  - From above the network stays light, and the negative space between colonies is kept.
  - It is not purple and not crumpled.
- **Weak.**
  - It is still restrained at walking distance: a band and lines, not a sculptural presence. Its sculpture shows within about 2 m and where joins are established.
  - The smoky-violet and grey-blue depth is faint. Sheets seen edge on are near the ground's chroma (S 0.29–0.30 against 0.33), partly from the rim whitening at grazing angles; the overall read is pale lavender.
  - Where many laminae overlap (colony 6) it can still tip toward stacked translucent sheets.
  - The tide is slow (36 s): in stills low and high tide differ little; the footage shows it.
- **GPU** (on/off at the same frame):
  - At 146 s, reached by a seek, walk / close: 9.0 / 10.9 ms, the tissue's own share 0.6 / 1.5 ms.
  - At 151 s, during the arrival close to it: about +0.7 / +2.0 ms (overdraw of stacked layers near the camera).
  - About 206k vertices in one draw; no shader errors.
- **Review aid.** `uTideForce` (−1 lets the tide run; 0..1 holds it) shows low and high tide in stills.

## 12. B03b-3: Substrate Veins, a local study on one join (2026-11-29, for art-direction review)

**B03b-2 rejected (archived; `/habitat/b03tide` kept).** The review:
- its wide flat surfaces read as unfinished geometry or holes in the terrain;
- its layered sheets and leaf-like protrusions read as vegetables;
- the material was grey and flat;
- it was nearly static in ordinary exploration;
- it competed with b01i's matter.

It is a morphology problem, not a parameter one.

**Direction.**
- **Form:** Substrate Veins: slender, directional living mineral tissue, attached to the ground, rising locally into relaxed curved surfaces.
- **References** (the user's board):
  - banded agate (the material);
  - sand rill marks (a slender, directional form in the substrate);
  - a clear acrylic ribbon turning on itself (the local rise).
- **Approach:** one join first (colony 6, #2 to #3, which a real gift takes at 141 s), before any network. The other joins carry only b01i's matter.

**Approaches tried** (components/VeinStudy.jsx):
1. **A rounder agate body** (an elliptical section 9 × 6 cm, swells rising to 12 cm). Rejected on render: it read as a milky white worm, its dense bands hid the matter, and it ended in a needle above ground.
2. **A, the agate ribbon** (`/habitat/b03vein`), the strongest:
   - **Form:** a thick clear ribbon with a lens section (about 12 × 3 cm) along the matter's own path, a gentle twist along it. At two swells it turns up onto its edge, one each way, and settles back. It dives into the ground at both feet at some width (never a needle).
   - **Material:** each pixel follows the view ray through its real section (to where it leaves it or meets the ground) and gathers agate laminations:
     - lavender, grey-blue and smoky bands with milky lines between them, following its outline;
     - a clear core;
     - a glassy skin with a fine highlight;
     - restrained lilac, rose and pale-blue colour on the lines at grazing angles.
   - **Motion:** without transmission, its swells rise and turn (9.5 and 13.5 s), its twist breathes (12 s), its width breathes (11 s), and a 47 s swell modulates the whole. The phases vary along it without running one way, and its ends are grounded.
   - **Transmission:** where the real parcel is, it lies down over the matter, drawn taut (part of its twist kept), a little wider. Its core clears and its bands deepen, and its surface quietens, so the matter's own colour is what shows.
3. **B, braided strands** (`/habitat/b03veinb`): two clear strands winding loosely round the path, drawn together where matter passes. On render they read as thin glass threads, with too little material presence at walking distance.

**Found on render and fixed in A:**
- **Hid the matter:** dense bands, made denser by matter, hid it; matter now clears the core instead.
- **Featureless:** milky lines thinner than a pixel left clear glass with no interior.
- **Pale:** laminations too thin in the ray to show colour; now dense enough to be seen from above.
- **White bullet over the matter:** pulled flat under tension, its smooth top caught one long highlight.
- **Glossy tip:** its end entering the ground caught the light; the surface now quietens there.

**Seen:**
- A slender, coherent, twisting band of clear agate with visible laminations.
- Its swells turn visibly within a few seconds at close range.
- The matter reads inside it during the gift.

**Weak:**
- At walking distance (about 4.5 m) it is a fine bright line; its laminations show only within about 2 m.
- Its colour is still mostly pale; the grey-blue and smoky bands are restrained.
- Junctions, cords and the network are not addressed (by design, until this form is approved).

Review media: `images/b03b3-substrate-vein-study.jpg` and `presentation/final/media/b03vein_*` (real-time previews, not final footage).

## 13. B03b-4: the refined substrate vein (2026-11-29, for visual review; `/habitat/b03veinr`)

**Review.** A (`/habitat/b03vein`) is accepted as the morphological direction: its continuous silhouette, gentle twisting and distributed living motion. It is not yet accepted as the material or the transmission integration. A stays as the fallback.
- **Material:** it read as a narrow extension of the residents' white membrane.
- **Transmission:** B01i looked flattened inside it.

**Why B01i flattened** (the compositing, measured):
- Neither the matter nor the vein writes depth, so draw order alone decides what lies in front. A was drawn after the matter (render order 3.5 against 3), so it lay over the matter everywhere on screen, even where the matter's dome rose in front of the thin ribbon.
- A's own layer then multiplied the matter's light by (1 − α) and added its pale laminations, sky reflection and highlight.
- A's laminations also deepened where matter passed (a choice of B03b-3), and its optical path ran through the volume the matter occupies.
- **Measured** in the matter's own pixels at 149 s against the matter alone: structure correlation 0.68 in A, 0.997 in the refined tissue; mean change 0.032 against 0.002; chroma 0.205 and 0.210 (0.210 alone).

**The refined tissue** (`VEIN.mineral`; the same form and motion):
- **Drawn before the matter.** B01i composites intact over it; no added glow.
- **Where matter passes:**
  - fuller (wider, thicker, risen round it) and drawn taut (most of its twist and meander let go);
  - clearer: its laminations, base density and core give way by 70–80%, and its reflection and highlight by 85%;
  - it returns as the matter's settling (behind it, and after it arrives) fades.
- **Its material:**
  - a soft mineral body of its own: a base density in all its laminations and a fuller core, so it is deeper where thick and thinner at its edges;
  - laminations apart by hue (a cooler grey-blue, a warmer muted violet, smoky lavender, a soft pearl) near the ground's lightness;
  - faint milky lines;
  - a faint pearl play at grazing angles;
  - a satin surface (a quiet reflection, a soft broad highlight), quieter where it enters the ground: no white rim, no bright ends.
- **Seen at normal scale:**
  - a muted, grounded lavender-grey ribbon, distinct from the residents' white membranes, its laminations faint lines;
  - at walking distance a soft line, restrained (by design, not raised by brightness);
  - in the gift, the matter's warm iridescent structure shows fully inside its swollen envelope.
- **Weak:**
  - at walking distance it is quiet;
  - its laminations show only within about 2 m.

Media:
- `images/b03b4-refined-vein-compare.jpg`;
- `presentation/final/media/b03veinr_*` (real-time previews, not final footage).

## 14. B03b-5: the vein carrying its matter (2026-11-29, for visual approval; `/habitat/b03veinc`)

**Review.** b03veinr is directionally accepted (its muted material, form and resting motion), and kept as the fallback. Its transmission still had unnatural moments:
- breaks in the travelling matter at 149.5 s and 151.6 s, some also in the matter alone;
- the tissue and matter read as two objects.

**The breaks, diagnosed:**
- **Not separate parcels:** one parcel (#45, the gift) is on the join at 149.5 s; at 151.6 s it has arrived and is draining.
- **Not terrain or depth:** drawing the matter with its depth test off changes nothing.
- **Not its geometry:** along its strip, width, height and its matter-frame coordinate are continuous.
- **The cause is B01i's own structure:** its body is lit by "veil" sheets wherever its internal field is in a middle band, clear glass below it, smoky pockets above it. Its lit core is about one field cell across, so a clear region can span the whole lit middle and sever the streak. The edges of such regions are the field's sharp iso-lines: blunt ends, notches, a hook, straight cuts. The pattern travels with the matter, so a break persists as it moves.

**The fix at its source** (`coreContinuity`, `OPTIC_MINERAL_R2_VEIN`; used only by this study, so b01i, b02f and the other routes are unchanged):
- Along the body's core, its lit sheets never fall below half. Its field, smoky pockets, flashes and dissolution are as they were.
- A first version held the core's field wholly in its lit band instead. It was continuous, but its core went an even champagne (rejected).

**The tissue carrying the matter** (`VEIN.carry`):
- **Two passes on the same geometry:** its body (the view ray's samples beyond its near wall) is drawn before the matter; its near wall (the samples before the ray's middle, outside 0.78 of its radius) and its surface are drawn after it. The matter is seen inside a thin wall, not laid onto the tissue.
- **At rest:** the same as b03veinr.
- **Where matter is:**
  - fuller, a bolus round the matter's lit core (+4 cm half-width, +1.8 cm thickness, risen to hold it);
  - taut;
  - clearer only in part: its laminations by 45%, its reflection 50%, its highlight 60%, its core 50%, so its wall and outline stay recognisable.
- **Settling:** about 5 s, as a resident's fullness settles (B02f), through a settle scale passed to the shared parcel driver (other tissues unchanged).

**Seen:**
- **The breaks:** the matter is continuous at 149.5 and 151.6 s, with its variation kept.
- **Close:** the matter reads inside a translucent sheath whose outline continues round it.
- **At walking distance:** a warm band within the soft ribbon.
- **At rest:** unchanged.

**Weak:**
- At walking distance the wall is quiet, and the "inside" reading is clearest within about 3 m.
- At 151.6 s a mild step remains on one edge of the streak.

Media: `images/b03b5-carry-stills.jpg`, `presentation/final/media/b03veinc_*`.

## 15. B03b-6: the substrate vein across the network (2026-11-29, for final B03 approval; `/habitat/b03net`)

**Accepted.** B03b-5 (`/habitat/b03veinc`) is accepted as the basis for network-wide integration and kept as the local fallback: the matter's continuity, the tissue–matter relationship, the material and the form.

**Motion hierarchy.** At rest the study's tissue moved enough to be taken for an approaching transmission.
- **Resting motion** is now 38% of the study's (`NET.rest`): its swells' lift, emergence and turn onto their edges, and its breathing. Its static twist and a gentle continuous breathing remain; it is never still.
- **Carrying** is unchanged: the bolus, tension, partial clearing and the about 5 s settling.
- **No anticipation:** its fullness ahead of the matter's middle falls away sooner (`NET.ahead` 0.55 of the study's spread), so the larger fullness belongs to the matter.

**The network** (components/VeinNetwork.jsx; the study's material and shader, one geometry over every join and cord, two passes):
- **A colony's own joins:** fine and grounded, subordinate to the residents. Their width is 0.62–0.87 of the study's as they are used, and a latent one is more sunk.
- **Cords between colonies:**
  - as they are established: broader (up to about 20 cm), thicker, denser, with more laminations;
  - while latent: sunk in the substrate and at 35% presence.
  - Their presence comes from the approved history logic (carried, use), eased in simulation time.
  - Joins that leave the network recede; new ones grow in.
- **Junctions:** every end dives into the ground as a root into a resident's foot or a hub (from 0.36 m at feet, 0.5 m at hubs). There are no hub objects, pools or nodes.
- **Its swells:** spaced along long cords (about one per 1.1 m), each row at its own phase and turn, so the network never swells in unison.
- **Matter:** b01i's matter with the lit-core floor (`OPTIC_MINERAL_R2_VEIN`), carried on every join and cord.
- **Parcels:** the tissue follows up to 16 at once, the strongest kept (at most 13 move at once in 8–420 s). The shared driver's default is unchanged for the other tissues.

**A real inter-colony transmission:** #71 at 237.5 s, 0.0235 from colony 4 #4 to colony 5 #1, across the established cord S2 (5.09 m, carried 0.099) about 250.7–282.5 s. In 8–420 s, 32 transmissions cross a cord.

**GPU:** 156k vertices in one geometry (two draws). The walking view costs about +0.4 ms at 266 s (7.85 against 7.48 ms with the network hidden); no shader errors.

**Seen** (board `images/b03b6-vein-network-board.jpg`; footage `presentation/final/media/b03net_*`):
- **Colonies:** a colony's joins are fine quiet threads among its residents, subordinate to them.
- **Resting vs carrying:** at rest the tissue breathes gently; a transmission (a warm band in a fuller vein) stands apart from it.
- **The cord:** S2 reads as a pale line between colonies 4 and 5, and the 4 → 5 gift travels along it inside the tissue.
- **Junctions:** joins converge into feet like roots, with no nodes.
- **From above:** the colonies stay islands, and the space between them stays open; it does not read as a network diagram.

**Weak:**
- From elevated views even established cords are fine threads. Broader still, they would begin to read as paths.
- At hubs the matter passes briefly over the ground between the diving ends.
- The difference between a colony's own joins and a cord shows mostly at walking distance.

## 16. B03b-7: grounding and continuity (2026-11-29, final candidate; `/habitat/b03final`)

**Approval.** b03net is directionally approved (its composition, density, motion hierarchy, transmission and material) and kept as the fallback. One finishing pass: in the actual Habitat some veins read as strips or appendages sticking out of the ground, some long sections as wire, and some ends as sharp.

**Inspected** at walking height round colonies 1, 2, 5, 7, 8, 10–11 and 12, a low view at colony 5's hub, and the 4 → 5 gift crossing colony 5's hub (282 s) and #3's foot (289 s):
- the ends thinned to a point before each foot or hub, reading as cut-off strips;
- at the hub the matter surfaced from bare ground as a cut blob between the diving ends;
- long joins were of even, narrow width (wire);
- laid flat across a crest, a vein's sides could stand off the ground.

The upright pieces at colonies 5 and 7 are veins (some carrying trickles) running up steep slopes toward the camera.

**Refined** (`VeinNetwork` `refine`, define `REFINE`; b03net unchanged):
- **Across its width** it follows the ground's curvature as well as its slope.
- **Its ends** go into the ground as a root: flatter and up to 35% wider, its top at the surface, reaching the foot or hub itself. They are at 40% at rest and fully present where matter passes, lifting and holding it.
- **No wire:** its least width is 0.72 of the study's (0.8 on cords), and its width varies slowly along it (±22%; ±32% on an established cord).
- **Softer edges:** its section is 15% thicker and its static twist 0.15 (from 0.22).
- **Unchanged:** the topology, simulation, density, material, motion hierarchy, local and cord hierarchy, and history behaviour.

**Seen:**
- at the hub and at #3's foot the matter now emerges inside a continuous envelope, not as a cut blob;
- ends enter feet with width, as roots;
- long veins vary in width.
- The difference is modest by design (a finishing pass).

**Remaining (minor):**
- on steep slopes seen head-on a vein still reads as a strip, as any ground-hugging form does;
- B01i's mottled texture is busy there.

Board `images/b03b7-grounding-compare.jpg`; footage `presentation/final/media/b03final_*`.

## 17. B03 closed (2026-11-29)

**Accepted.** `/habitat/b03final` is the cumulative baseline; `/habitat/b03net` is the archived fallback. The local studies (b03veinc, b03veinr, b03vein) and the earlier tissue studies (b03fold, b03lam, b03grow, b03tide) are kept as archived routes.

**What B03 established:**
- B03a's direct colony routing, reserved arrival and reachable giving (simulation);
- one living substrate tissue on every join and cord: a colony's own joins fine and subordinate; cords broader and more layered as established; latent ones embedded; ends going into feet and hubs as roots;
- b01i's matter carried within it (the tissue's body drawn before the matter, its near wall after), its lit core continuous;
- fullness where matter passes, settling as a resident's fullness does;
- quiet resting motion.

**Deferred to the final global art-direction pass:**
- some exposed tissue sections occasionally look oily and layered;
- some established veins and junctions look slightly like translucent plastic strips.

**Clean presentation footage:** `presentation/final/media/b03final_*` (see its README).
