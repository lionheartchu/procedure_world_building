# 48 · B02: giving, arrival, uptake, partial recovery and waking (review and proposal)

*2026-11-27. The proposal (§1–5) was approved with refinements and is implemented as `/habitat/b02` (§6), awaiting design review. The baseline is `/habitat/b01i` (B01 closed). Nothing in the simulation changes: every visual below reads a state the simulation already has.*

## 1. What the simulation does

Measured by running the world from 120 to 700 s, logging every resident's stage, fill (body ÷ need), recline and uptake, and every give, arrive and wake event.

**Thresholds** (`DORMANCY`):
- A standing resident goes dormant below fill **0.40**.
- A dormant resident wakes at **0.55**.
- It ends at **0.12**.
- A dormant resident takes matter up at 0.35 of the forming rate, from a reach that grows to 1.6 m.

**Giving.** A donor gives the moment its need dose crosses the threshold, with no commit state. Its body drops at once to its reserve: colony 6 #2 goes from 0.584 to 0.480 at 140.5 s. Over the next 30 s its recline rises (0.06 → 0.29), so it lowers.
- Donors keep giving: #2 at 140.5, 193, 243 and 293 s, and #1 at 189.5, 237, 280 and 323 s.
- They slowly empty themselves until both go dormant (#1 at 390 s, #2 at 418 s).
- Support has a real cost to the giver.

**Arrival.**
- The parcel's amount is written into the receiving colony's residue cells around the receiver's foot (`residual`, and per source, `bySource('support from colony N')`), each cell's `arrived` set to now.
- It is ordinary shared ground matter: any resident within reach may take it, the donor included.
- The receiver's `supportedAt` and `supportIn` record the arrival.

**Uptake.** The receiver draws residue from the cells in its reach, recorded as `inflow` / `inflowAt`. Colony 6 #3 (dormant at 0.286 since 133 s) took the whole 0.026 within about 3 s: fill 0.283 at the arrival (172.2 s), 0.303 at 173 s, 0.355 by 175 s.

**Partial recovery.** #3 stays dormant.
- Six more arrivals over the next 150 s (218.7–324.7 s) bring it to a peak of **0.466**.
- It never reaches 0.55, and declines again (0.392 by 700 s).
- The simulation's recline is `0.5 · smoothstep(0.65, 0.35, fill)`: saturated below 0.35, then easing up as fill rises (0.50 → 0.34 by 400 s).

**Waking.** It happens, but not in this event. In 700 s, five dormant residents woke. The clearest case:
- **colony 1 #2** goes dormant at 122 s (fill 0.40);
- it receives at 124 s (→ 0.423) and 132 s (→ 0.537);
- it **wakes at 140 s** (0.55);
- it **gives on** at 150 s (→ 0.48).

The whole chain (dormancy, arrival, uptake, recovery, waking, giving on) runs within about 30 s. Others: colony 9 #2 woke at 659 s after five arrivals; colony 4 #1 at 688 s, tipped over by two arrivals within 3 s.

## 2. What is drawn now (b01i)

Board: `images/b02-current-sequence-review.jpg` (the simulation's own moments, each annotated with its state).

| phase | the simulation | what is drawn | what reads |
|---|---|---|---|
| giving | the donor's fill drops 0.58 → 0.48 at once; it lowers over 30 s | nothing at the donor at the moment (e01r's giving gestures were rejected and are off); the matter leaves its foot (B01) | the departing matter only: 139.8 s and 141.5 s look the same |
| arrival | the amount goes into the residue cells at the receiver's foot | the matter settles at the foot and fades over a fixed 3 s (`absorb`) | a short settling, then a pale glow |
| uptake | about 3 s for a 0.026 gift | the generic warm accent: a warm glow rising in the lower body, and warmth at the foot, for any uptake (A's films too), not B's matter | a pale cloud at the foot, not the matter that came |
| partial recovery | fill 0.28 → 0.355 (first gift), later 0.46 | posture from the simulation's recline, saturated below 0.35 | nothing for the first gift (180 s looks like 171 s); later a slowly more upright sheet (300–400 s) |
| waking | stage dormant → holding at 0.55 | by 0.55 the posture has already risen (recline ≈ 0.13), so the stage change has no moment | nothing distinguishes 138.5 s from 142.5 s at colony 1 #2 (a dense colony, #2 hard to isolate from that view) |

Two gaps cut across all of it:
- **The matter's identity is lost at the receiver's foot.** It arrives in B01's colours, then becomes a generic warm glow that A's films also produce.
- **The body only answers in the middle of the range.** The first gift changes nothing, and waking does not read as an event.

## 3. Proposal: one continuous chain of the same matter

Principles:
- **Causality:** each visual reads one simulation state, and nothing comes before its event.
- **Continuity:** the same matter is seen leaving a body, crossing, lying in the ground, entering a body and becoming part of it.
- **Perceptibility:** each step should read at walking distance, proportionally to the amount.
- **No independent effects:** no halos, rings, sparks, symbols or gestures.
- **Residents remain living material:** they answer through fullness, tension, curvature and fold, never through gestures.

**1. Giving (the donor).**
- *Departure from within.* While the parcel is within its first ~0.8 m, the donor's lower membrane holds the matter's own light (b01i's champagne-violet), draining down into its foot as the parcel sets out, by the gift's amount. The simulation's cause is the parcel's distance along its root and its amount. The mechanism already exists from b01 (`NACRE_HELD` drain), recoloured.
- *The loss persists.* The donor's membrane holds a little less (inflation is held air): its fullness eases down by the gift's share of its fill, over the departure, and stays down. Its existing lowering (recline) follows over ~30 s. Repeated gifts visibly deplete it, truthfully, until it folds into dormancy.
- *Not:* a pulse, squeeze, lean or breath (e01r).

**2. Transmission.** B01, unchanged.

**3. Arrival (shared ground).**
- The matter's body settles into the ground at the receiver's foot: first in its own colours, then in the residue's dusty violet.
- It stays visible as long as the simulation holds that support there: the `bySource('support from colony N')` cells near the foot. This replaces the fixed 3 s absorb.
- It is drawn as ground matter that anyone in reach may take (the shared pool's meaning is B03's), not as a private delivery.

**4. Uptake (into the body).**
- As the receiver draws it up (`inflow`), the deposit thins at the same rate.
- The same mineral light rises into its foot and lower membrane by how much it took.
- Then it settles into the body over ~8 s: the matter becoming its own.
- This replaces the generic warm glow for B's matter (A's accents stay as they are).

**5. Partial recovery (by its share).**
- A dormant resident's fold becomes continuous over the whole dormant range, drawing-only, from its fill, with the simulation's recline left as it is: from about 0.2 (folded lowest) to 0.55 (just before waking).
- #3's first gift (0.28 → 0.355) unfolds it by about a fifth of the way, slowly over the uptake, and its membrane regains a little tension and fullness.
- Never restored by a small gift: the B02 acceptance asks that 0.27 → 0.36 must not look like recovery.
- The six later gifts accumulate visibly. #3's decline afterwards folds it back.

**6. Waking (its own moment).**
- Until the threshold, the dormant fold keeps a clear gap below standing, even at 0.54.
- At the stage change (`wokeAt`) it rises from its fold to standing over about 5 s, a slow unrolling (the inverse of going dormant), its membrane taut again.
- Its perception (E01's soft sheen) resumes.
- Only on the simulation's event, never anticipated.

**7. Giving on.** A woken resident may give soon after (colony 1 #2 at 150 s). It is drawn as in step 1, so the chain continues.

Taken together, a visitor can follow one parcel from a donor that visibly holds less, across the tissue, into the ground, into a receiver that visibly holds more. On a good day, they see the receiver stand.

## 4. Decisions for you

1. **Uptake afterglow:** is ~8 s of the matter's light settling into the receiver's body (after the simulation has already counted it) acceptable as continuity? The alternative is to draw only while `inflow` is fresh (~3 s), which is truer to the clock but easy to miss.
2. **Dormant fold remap:** draw dormancy as a continuous fold over its whole range (drawing-only; the simulation's recline also sets where A's films leave and stays unchanged). This is what makes the first gift's small recovery visible at all.
3. **Waking:** about 5 s, as an unrolling toward standing. Is that the right character, or should it be slower?
4. **Donor depletion:** draw each gift's loss truthfully and persistently, so a generous donor visibly empties toward dormancy? It is an ecological cost the simulation already has; the balance itself is S01's.
5. **Review events:** colony 1 #2 (the full chain in ~30 s, from 118 s), colony 6 #2 → #3 (a gift and a partial recovery without waking), and colony 6's donors emptying over minutes (accelerated, marked).

## 5. Implementation (after approval)

- One space, `b02` = b01i plus three drawing flags (the donor's departure and persistent loss; the receiver's deposit, uptake light and continuous fold; the waking rise). No new rendering system, and no simulation change.
- Mainly in `LifecycleLayer` (uGrow colours and drain, inflation, the dormant posture mapping, the waking transition), and `SupportSubstrateFlow` or the residue drawing (the deposit read from the support cells).
- **Review:**
  - matched views and one real-time preview of colony 1 #2's chain and colony 6's gift;
  - walking distance and close;
  - each visual checked against the simulation's own record of that moment;
  - critically, at full resolution, against b01i.

## 6. Implementation and review (`/habitat/b02`, 2026-11-27, awaiting design review)

`b02` is b01i plus `circulation: true`, which is drawing only. The simulation and its accounting are unchanged, and so are b01i's material, E01, A01/A02 and the visitor's interaction. Everything runs through existing channels:
- the film's grow accent (`uGrow`), with a B-matter colour (`uCirc`, define `CIRCULATION` in `formMaterial`);
- the life states' rest (tension and breathing);
- the posture's fold.

The constants are `CIRCULATION` in `LifecycleLayer`.

**The approved refinements, as built:**
- **Giving.**
  - The moment the donor's own parcel sets out, B's colour (champagne, violet inclusions, toward pearl) comes into its lower membrane within about 0.5 s.
  - Its strength follows the gift (√(amount ÷ 0.026)).
  - It drains toward the foot as the parcel covers its first 0.8 m (about 5 s).
  - Nothing is drawn before the send: the simulation has no commit.
  - Nothing is drawn while a trickle gathers: in the first take that held the colour in donors for tens of seconds, so it was removed.
  - The cost is its fill's own loss, settling over about 5 s, then the simulation's lowering over about 30 s, as in b01i. There is no deflation, darkening or gesture.
- **Arrival.** B01's arrival and dissolution are unchanged, and A02 draws the residue at the foot.
- **Uptake and assimilation.**
  - It is read from what the resident itself takes up of B's matter (its own `takenFrom`, support's share): the actual absorber and amount, not the parcel's addressee.
  - While it takes up (about 3 s for 0.026), the same colour rises from the foot into the lower body by the amount taken (`rise`).
  - Afterwards it reaches a little further, thins, and turns toward pearl as it fades (`settle`, about 8 s).
  - The membrane keeps its own brightness (a luminance-preserving recolour). It is fuller where the matter is (density 0.4) and has a little light of its own (glow 0.1).
  - A's uptake keeps the warm accent, in proportion.
- **Partial recovery.**
  - A dormant resident's rest (tension, breathing) and fold (posture) are drawn by its share of the way from its lowest fill in this dormancy to waking. The mapping is linear, so a gift's share is drawn as that share.
  - It never goes past a gap short of standing (rest 0.6, fold 0.65), and never lower than the simulation has laid it.
  - Small gifts give small changes that persist, repeated gifts accumulate, and a later decline folds it back.
- **Waking.** Only at the simulation's stage change: over 6.5 s, rest, tension, breathing and posture go together from how it lay to how the simulation stands it.

**Two causes fixed during the review** (both drawing-only):
- **The recovery's anchor was the first frame the page saw a resident dormant.** A visitor who had watched colony 6 #3 fall asleep would have seen nothing of its first gift. The anchor is now its lowest fill in this dormancy, the same for every visitor. The exception is a visitor who arrives after a gift has already been taken; they see the resident from there.
- **The gap was a floor on the fold's depth.** A resident falling asleep from forming (colony 6 #3 at 133 s, the simulation's posture still about 0.05) snapped to the gap's fold within a frame. It now folds as the simulation lays it.

**What is visible.** This was judged from frame-stepped real-time recordings at full resolution, crops at 1:1, and each frame's drawn values against the simulation's record:
- **Colony 1 #2, about 1.6 m (world 117 → 159 s).**
  - It falls asleep at 121.5 s without a jump.
  - From the arrival at 123.0 s, the champagne-peach colour rises into its foot-side lower membrane.
  - It visibly unfolds while taking up (fold 0.92 → 0.70 by 129 s; second arrivals at 131.2 and 131.9 s) and holds short of standing (0.60 / 0.65).
  - At 139.6 s it wakes, and over about 6.5 s rises taller and fuller (rest 0.60 → 0.27).
  - At 149.5 s it gives on: the colour shows briefly in its lower membrane as the matter leaves its foot, then it lowers gently.
- **Colony 6, walking distance (137 → 183 s).**
  - #2's gift (140.5 s, fill 0.585 → 0.480) shows as a pale warm haze in its lower membrane about 1–2 s after the send, then as the departing matter at its foot. Its loss settles over about 30 s.
  - #3: the matter reaches its foot (172.2 s), and its foot end turns visibly peach while it takes up (about 174 s), fading to a faint rose-violet by about 177 s.
  - #3's partial recovery (0.288 → 0.355: fold 0.99 → 0.90) is very slight at this distance.
- **Over minutes (135 → 431 s, 8×).**
  - #1 gives at 189.6, 237.1, 280.0 and 323.0 s; #2 at 140.6, 193.1, 243.0 and 293.1 s. Each gift is only a brief mark.
  - Both visibly diminish, curling lower and smaller, until they fall asleep (389.9 s and 417.4 s).
  - #3, after seven arrivals (0.288 → 0.474), is visibly fuller and less folded (fold 0.99 → 0.77). It never wakes.

**Against b01i** (board `images/b02-implementation-review-b01i-vs-b02.jpg`: the same simulation, cameras and seconds; b01i recorded for it):
- **Clear differences:**
  - **The gap before waking.** At 138 s b01i's colony 1 #2 has already risen almost to standing: its posture followed the simulation's recline, which eases as fill rises. b02's #2 stays folded short of standing until it wakes at 139.6 s, then rises. Both stand by 146.5 s.
  - **B's colour** in the receiver's foot during uptake (#2 at 125.5 s, #3 at 174.2 s).
- **Smaller differences:**
  - the donor's lower membrane at the send (#2 at 141.8 s);
  - #3's first small gift: at 182.5 s it is slightly lifted in b02, still fully folded in b01i.
- **No difference over minutes.** The donors' depletion and #3's accumulation were already drawn from fill in b01i and look the same at 1:1 (#3 at 430 s: fold 0.77 in b02, 0.71 in b01i). Over minutes b02 adds only the brief colour at each gift and uptake.
- **The cost of keeping waking distinct.** In the middle of the dormant range, b02 holds a resident slightly more folded than b01i did.

**Limitations:**
- In a body the matter reads as a colour (champagne-peach, then pearl as it settles), not as B01's mineral structure. The veins and inclusions in the shader are not legible at walking distance and barely at 1.6 m.
- The donor's moment is faint at walking distance; the departing matter carries it.
- A small gift's partial recovery is truthful but nearly invisible at walking distance (#3's first gift). The accumulation over several gifts does read.
- After arrival, the residue at the foot (A02's ground matter) still reads up close as a soft pale patch.
- Cost: none measurable. GPU at 138 s, walk 11.58 / 12.26 ms (median / p90) against b01i's 11.5 / 12.36, and close 9.19 / 9.79 against 9.14 / 9.71. No shader errors.

**Review route.** Open `/habitat/b02`, with `/habitat/b01i` for comparison:
1. colony 1 #2 from about 117 s, the full chain in about 35 s;
2. colony 6 from about 137 s: #2's gift (140.5 s), its passage, and #3's arrival and uptake (172.2 s);
3. colony 6 over minutes (to about 430 s): the donors depleting and #3 accumulating.

**Board:** `images/b02-implementation-review-b01i-vs-b02.jpg`. For each of the three sequences, b01i above and b02 below at six moments, labelled with the simulation's state.

**Diagnostic footage** (frame-stepped, canvas above and a state strip below; not presentation footage):
- `technical_b02_asleep-receive-recover-wake-give_colony1-resident2_realtime.mp4`;
- `technical_b02_gift-uptake-partial-recovery_colony6_realtime.mp4`;
- `technical_b02_donor-depletion-and-accumulation_colony6_speed8x.mp4`.

Each strip shows the simulation's fill against the dormancy and waking thresholds, its events, the drawn tension (1 − rest) and uprightness (1 − fold), and B's matter in the body.

## 7. B02b: legibility through the membrane's own optics (`/habitat/b02b`, 2026-11-27, awaiting design review)

The lifecycle logic and the continuous recovery were broadly accepted, but b02's choreography was too understated. `b02b` = b02 plus two changes, with b02 kept as the fallback:
- `circulation: 'bloom'`: the events as an **optical bloom** of the membrane's own material (LifecycleLayer `BLOOM`; the film's `CIRC_BLOOM`), replacing b02's tint for B's matter;
- `supportLook: 'opticMineralR2Emerge'`: b01i's material, born differently.

Simulation, routing, accounting, B01's transit material, E01 and the visitor are unchanged.

**The departure, diagnosed** (frames 149.25–153 s at 0.25 s steps, zoomed). For about 1–2 s the departing matter was a pale, structureless smear. Two causes:
- its matter share rose from nothing over its first second (`gather`);
- leaving the root, only its **lead taper** had come out: the first 0.3 m of the body, where density ramps from zero (about 2 s of travel). That tip is thin and soft by design.

It was neither its geometry nor its position: the route starts exactly at the membrane's foot (−10.854, 0.186, 4.096), hidden from that camera behind the sheet's lower part.

Fix, for the emerging birth only:
- full density from the root;
- the lead drawn short while it comes out (15% of its length), lengthening to F″'s over its first 0.6 m (`aBirth`).

What comes out is b01i's dense body, with its violet inclusions and layered veils, from about 0.8 s after the send. Its transit, trail and dissolution are F″'s.

**One vocabulary, three distributions.** Moonstone's light from within, and a jellyfish's bell lit from inside, are references for light in translucent tissue, not for forms.
- **The material response:**
  - the sheet grows fuller (light scattered within it, the lavender behind held back so the colour holds);
  - it takes a warm colour in a few soft, uneven layers: amber within, champagne further out, b01i's violet between them, pearl as it settles;
  - each layer is brighter and the space between deeper, at about the sheet's own brightness;
  - a moonstone sheen turns with the angle.
- **Giving, gathering light.** At the send, a faint warm light across the lower body draws in to the foot within about 1.2 s. It is handed on as the parcel's body leaves the root, so it drains as the matter appears outside.
- **Assimilation, spreading light.** It rises at the foot while the resident itself takes B's matter up (the actual absorber and amount). It spreads up and out through the lower body over about 7 s, then settles to pearl.
- **Waking, returning luminosity.** A dormant sheet is held a little quieter: its own light about 35% lower, less so by its share of recovery. At the real stage change its translucency returns up the sheet from the foot as it unfolds, over about 4.5 s, then the sheet lives:
  - the body clears, as a bell's does;
  - the rims hold the light;
  - a pearlescence turns with the angle (rose pearl, lilac, moonstone blue).

**What did not work on the way:**
- **Brightness.** A sheet's light is added over what lies behind it, and these membranes are already pale. A first pass raised the bloom's brightness by 40–50%: uptake read as milky white, and waking turned the whole sheet white. Measured on one frozen frame, waking had 9,107 near-white pixels against 219.
- **Clearing a body.** Lowering opacity alone only lets more background through while the sheet's own light stays, so the sheet got brighter, not clearer. Both its light and its cover have to drop.
- **What fixed it:**
  - colour and the contrast between layers;
  - a soft, hue-keeping cap in the events' region;
  - a clearing that lowers both the sheet's light and its cover.
- **Measured on one frozen frame** (the clock stopped, each state forced on the same frame):
  - uptake: ΔE 16.6 against no bloom;
  - giving's gathered light: ΔE 15;
  - waking: ΔE 16.7 from dormancy's quiet to its peak;
  - the near-white it adds is mostly thin rim lines: of 1,958 pixels at waking's peak close up, 269 survive a 5-pixel erosion.

**What is visible** (matched recordings, b02 against b02b; the same simulation, cameras and seconds):
- **Colony 1 #2, about 1.6 m:**
  - from 124.5 s its foot side turns warm apricot-pink, the layers visible up close; it spreads through its left half (126–129 s) and settles to a pink pearl (133 s);
  - at waking (139.6 s) a pink-lilac pearlescence comes up the sheet with its unfolding (142.5–144 s), then fades back to its living sheen (147 s);
  - at giving on (149.5 s) its lower membrane warms beside the root, and the matter comes out dense and structured from about 150.3 s (b02: nothing until about 150.6 s, then a faint smear).
- **Colony 6, walking distance:**
  - #2's lower membrane holds a warm orange-peach concentration as the matter leaves it (141.3–143 s);
  - #3's foot end turns visibly peach as it takes the gift up (174–177 s), then settles toward pearl;
  - in a whole-frame view at 42% scale both still show as small warm points in the right places. They draw the eye where nothing did in b02.

**Limitations:**
- Waking's optical change is about as large as uptake's. It is the strongest moment only together with its unfolding.
- Its pearlescence reads mostly rose and lilac; the moonstone blue is weaker.
- The layers inside the warm region read up close. At walking distance it reads as a warm, fuller region.
- A dormant sheet's quiet is modest (L −5).
- A single small gift's recovery stays proportional, and so nearly invisible in its geometry at walking distance; its bloom now marks the event.
- Cost: none measurable. GPU at 138 s, walk 13.19 ms against b02's 13.15 ms, close 10.32 against 10.34. No shader errors.

**Review route.** `/habitat/b02b`, with `/habitat/b02` as the fallback:
- colony 1 #2 from about 117 s (asleep 121.5 s, receiving 123 s, waking 139.6 s, giving on 149.5 s);
- colony 6 from about 137 s (#2 gives at 140.5 s, #3 takes it up at 172.2 s).

**Media:**
- board: `images/b02b-optical-bloom-review.jpg`;
- comparisons: `compare_b02-vs-b02b_optical-bloom_colony1-resident2_realtime.mp4` and `compare_b02-vs-b02b_optical-bloom_colony6_realtime.mp4`;
- continuous real-time review clip, canvas only: `b02b_experience_lifecycle-review_colony1-resident2_realtime.mp4`.

## 8. B02c: diffusion and convergence, the deposit integrated (`/habitat/b02c`, 2026-11-27, for final B02 review)

B02b was broadly accepted as the direction, including its palette, uptake luminosity, waking and recovery. `b02c` = b02b (kept as the fallback) with three focused changes. Simulation, accounting, routing, B01's transit material, E01 and the accepted morphology are unchanged.

**1. The polygonal halo, diagnosed.** Board: `images/b02c-halo-diagnosis.jpg`. The source was isolated layer by layer on one frozen frame (124.5 s), with each layer hidden in turn and the canvas read back:
- it is not B01's band, its sheath, the air, the terrain or the membranes;
- it is A02's residue layer (`residuePatch`, the ground material's **satin pass**), drawing B's gift as the ground holds it.

So it is **real deposited matter**, drawn wrongly:
- **The matter.** The simulation lays the gift in a **2×2 block of 18.75 cm cells** at the receiver's foot, 6–11 thousandths each. That is denser than any of A's cells, and the cells round it are empty.
- **The polygon.** A02's log levels start at about 25 millionths, set to show A's faint traces. They read the cubic filter's **tails** as matter: a rounded square some 0.9 m across for 0.375 m of matter, seen in perspective as a polygon.
- **The brightness.** The deposit saturated, so the satin lit it as a **plate**, and a remaining "arrival flash" (the code's "pale island") added to it.
- **The fix** (`residueDense`, the patch material's `DENSE`; nothing else changes):
  - a point counts as matter only as far as it holds a share of the local peak, its margin torn by the ground's own noise;
  - the deposit is fullest at its core and thins toward that margin;
  - dense matter reads deeper and less silvered;
  - no arrival flash.
- **The result.** The deposit lies at its own extent as a soaked-in, slightly deeper violet, and by 124.5 s the ground beneath the receiver looks as it does without the layer. A first version took the local peak from the cubic filter's own taps, which jump a cell at each cell edge and drew the grid as a straight line in the ground; the peak is now sampled at fixed offsets round the point.
- **Not replaced** by any glow; nothing blurred. The membrane's bloom remains the expression of assimilation.

**2. Giving and assimilation, told apart by their movement** (`circulation: 'bloomFront'`, the film's `BLOOM_FRONT`, LifecycleLayer `BLOOM_FRONT`):
- **Assimilation diffuses.** As the resident takes B's matter up (the actual absorber and amount), its richness travels out from the foot at an uneven margin, quickly then slowing (by the square root of time, over about 9 s). What it has reached takes it in, turning to the sheet's own pearl, a little fuller and glossier where light grazes it (hydrated, nourished), then fading into the ordinary material.
- **Giving converges.** From the real send (no preparation state), its richness is drawn in from about 0.6 of the sheet's length to its foot over 2 s and gathers there. It is handed on as the parcel's body leaves the root (the parcel born dense, as in b02b), and what is left settles back into the sheet's pearl over about 2.5 s. The donor shares part of its material; its depletion is the simulation's own, unexaggerated.
- **One material.** The layers move with the margin: out as it diffuses, in as it converges.

**3. A little more optical depth.** Two layers at two depths:
- an outer, finer, warmer one with the margin;
- an inner, broader, cooler one beneath, slowly drifting.

Between them lie a softer smoky violet and mauve inclusions (b01i's matter, softened), with moonstone's sheen only in places, turning with the angle. The palette, waking and brightness hierarchy are b02b's.

**What is visible** (matched recordings, b02b against b02c):
- **Colony 1 #2, about 1.6 m.**
  - At 124.5–125.5 s b02b's pale plate under the sheet is gone in b02c.
  - Its uptake moves: a warm margin travels from the foot toward the crest (124.4–128.6 s), leaving pearl behind, where b02b's warmth grew in place.
  - At giving on (149.5 s) the warmth appears mid-sheet and moves down to the foot (150.0–151.6 s) as the matter comes out of it; b02b's contracted in place.
- **Colony 6, walking distance.**
  - #3's pale glow at the foot (172–173 s) is gone. Its warmth travels from the foot end along its body (175–177 s).
  - #2's warmth moves down into its foot as the matter leaves (141–143.5 s).

**Limitations:**
- Convergence is quick (about 2 s) and, at walking distance, subtle. Its direction reads best in motion.
- The two depth layers read up close; at walking distance they are a warmer, fuller region.
- The deposit itself is now quiet: from the close camera it lies mostly under the receiver's sheet, so the ground's evidence of the gift is slight before it is taken up (2–5 s).
- The dense-deposit drawing also applies, in b02c, to A's densest residue: less silvered, at its own extent.
- Cost: none measurable. GPU at 138 s, walk 11.92 ms against b02b's 11.56 ms, close 9.48 against 10.29. No shader errors.

**Review:** `/habitat/b02c`, with `/habitat/b02b` as the fallback: colony 1 #2 from about 117 s, colony 6 from about 137 s.

**Media:**
- `images/b02c-halo-diagnosis.jpg`;
- `compare_b02b-vs-b02c_diffusion-convergence_colony1-resident2_realtime.mp4`;
- `compare_b02b-vs-b02c_diffusion-convergence_colony6_realtime.mp4`.

## 9. B02d: the natural membrane restored, assimilation as permeation (`/habitat/b02d`, 2026-11-28, for final B02 review)

B02c's ground correction was accepted, but its receiver regressed from b02b. Around 124–130 s at colony 1 #2, b02c's moving layers read as tiger stripes:
- its fine layers tied to the travelling margin (about 7 cm apart);
- its inner cool layer;
- its mauve inclusions.

`b02d` = b02c's ground, with b02b's membrane material restored. b02b and b02c are kept as fallbacks; simulation, B01, recovery, waking, E01, the visitor and routing are unchanged.

**A02, checked.** B02c's dense-deposit drawing applies to every deposit. Colony 6's ground was compared at walking distance (150 and 165 s):
- A's accepted deposits look the same: 2% of ground pixels differ slightly, 0.02–0.33% noticeably;
- the only change is one denser spot of A's, about 1.3% less silvered nearest the camera.

**The material (`circulation: 'bloomSoft'`, the film's `BLOOM_SOFT`).**
- B02b's treatment: its warmth carried at the sheet's own brightness (amber nearer the source, champagne further, pearl toward the rims), its fullness, and its moonstone sheen, restrained.
- No pattern of its own: no layers, bands, inclusions or moving texture.
- Its depth is the membrane's: warmer and fuller where the sheet is seen through its thickness, pearl toward its rims, deeper where it folds. The sheen turns only with the sheet's angle.

**Assimilation as cumulative permeation.**
- From where the resident itself takes the matter up (its foot), the change spreads through the sheet: from about 0.12 to 0.7 of its length, quickly then slowing (3.5 s scale), with a broad soft edge.
- Its warmth, strongest near the source, rises while it takes the matter in, then passes into its pearl (4.5 s).
- What it has reached stays fuller for about 3 s, then settles gently (10 s).
- No front travels across it: the region grows, and its properties change.

**Giving.** The convergence is kept, in the same material:
- from the real send, a broad soft region of warmth draws in to the foot over 2 s;
- it is handed on to the departing matter (born dense, as in b02b);
- a little fullness settles back at the foot and fades (3 s).

There are no bands and no reverse scanning; the donor's light is its own, and its depletion is the simulation's.

**What is visible** (b02b, b02c and b02d on the same frames; board `images/b02d-assimilation-compare.jpg`):
- **Colony 1 #2, 1:1.** b02c's banded pink-lilac patches are gone. b02d is a smooth peach-pink that begins at the foot (125.5 s) and permeates most of the sheet (127–128.5 s), with the ground beneath clean. It is as soft as b02b, whose warmth stays in the sheet's left half, over b02b's pale halo.
- **Colony 6 at walking distance.**
  - #3's foot shows no glow at the arrival (172.4 s). Its warmth spreads softly from its foot end toward its middle (174.5–178 s) and settles to a faint pink pearl (182 s).
  - #2's warmth gathers at its lower body as the matter leaves it (141.2–143.5 s), a little softer than b02b's orange concentration there.

**Limitations:**
- The giving at walking distance is slightly softer than b02b's.
- Without pattern, the material's interest comes from the sheet's own geometry: rich where it curves and folds, plainer where it is flat.
- Cost: none measurable. GPU at 138 s, walk 11.85 ms, close 9.43 ms; b02c 11.92 / 9.48, b02b 11.56 / 10.29. No shader errors.

**Media:**
- `images/b02d-assimilation-compare.jpg`;
- `compare_b02b-vs-b02d_natural-permeation_colony1-resident2_realtime.mp4`;
- `compare_b02b-vs-b02d_natural-permeation_colony6_realtime.mp4`.

## 10. B02e: assimilation as restoration of tissue tension (`/habitat/b02e`, 2026-11-28, for final B02 review)

B02d's permeation, natural membrane material, palette and integrated ground deposits were accepted. A viewer new to the simulation, though, read the lifecycle as activation and deactivation rather than nourishment. `b02e` = b02d (the fallback), with assimilation given a physical expression. b02d's optics, ground, giving and waking are unchanged, as are the simulation, accounting, routing, B01, E01 and the visitor.

**The response** (`circulation: 'nourish'`, LifecycleLayer `NOURISH`):
- It is driven by what the resident itself takes up of B's matter in the episode (its `takenFrom` support share), scaled by the amount (√ of the share of a full gift). It is not driven by the parcel's arrival.
- It acts through the membrane's existing living channels; nothing is scaled:
  - **Rest:** it rests a little less (−0.24 at full): tauter, less gathered, breathing as one rested less.
  - **Curl:** its curled sides unroll a little (−0.28).
  - **Folds and lobes:** a little fuller (+0.1).
  - **Posture:** its crest stands 8% more. The posture bends from the foot, so **the foot stays where it is**.
- **Timing:** the envelope rises as the matter comes in (over about 2.5 s, and as the amount accumulates). It holds softly for 1.5 s after the uptake ends, then lets go. Two followers in series (0.9 s rising, 2.2 s falling) give it a soft start and end. It then settles into the state its matter holds (B02's continuous recovery). A second gift during the settling lifts it again, without a jump.
- **A first pass at about half these amounts** read as 2–4% of the sheet's height, within its own slow breathing (8–23 s periods, about 5%), so it would have been lost in motion.

**What is visible** (b02d against b02e on the same frames: outlines of each overlaid, board `images/b02e-tissue-tension-overlay.jpg`):
- **Colony 1 #2.**
  - During its uptake the whole arch rises and opens (129.5–133.5 s: its lower rim about 10–20 px higher at this 1.6 m view, its end reaching further), with its foot fixed and its shape its own: no pinching, bulges or new corners.
  - By 137 s it is settling, and by 141 s it coincides with b02d.
  - Waking (from 139.6 s) is the same larger unfolding in both.
- **Colony 6 #3, dormant, at walking distance.**
  - After its uptake (174.5–178.5 s) its lower rim and foot end reach a little further.
  - By 181 s it has settled into its partial recovery. It does not wake.

**Limitations:**
- At walking distance, #3's response is a few pixels: present and proportionate to one small gift, easy to miss.
- At colony 1 #2 it coincides with the dormant fold's own continuous recovery, so it reads as that recovery briefly exceeding itself, then settling.
- In motion it may also read partly as a deeper breath; whether it reads as nourishment is the review's question.
- Cost: none measurable (GPU at 138 s: walk 12.05 ms, close 9.4 ms). No shader errors.

**Media:**
- `images/b02e-tissue-tension-overlay.jpg`;
- `compare_b02d-vs-b02e_tissue-tension_colony1-resident2_realtime.mp4`;
- `compare_b02d-vs-b02e_tissue-tension_colony6_realtime.mp4`.

## 11. B02f: a moment of fullness after nourishment (`/habitat/b02f`, 2026-11-28, for review)

B02e's response was too subtle: barely perceptible even side by side. B02f gives nourishment its own temporal and morphological moment; b02d and b02e are kept. b02d's material, optical permeation, ground and palette are unchanged, as are the simulation, accounting, routing, B01, E01, giving and waking.

**The moment** (`circulation: 'fullness'`, LifecycleLayer `FULLNESS`; the film's `LIVING_SWELL`):
- **Trigger.** When a bout of the resident's own actual uptake of B's matter is complete (no uptake for 0.4 s, at least 0.004 taken).
- **Shape in time:**
  - it breathes in over 2.5 s, eased;
  - holds 1 s;
  - settles over 5 s, eased, into the posture its matter holds.
  - A second bout during it rises again from where it is.
- **Size.** Nonlinear in what it took (√ of the share of a full gift, from 0.55), so a small gift is still a clear moment.
- **Form:**
  - the membrane's **middle swells** along its own normal: 9% of its length at most, mid-sheet, none at its foot, crest or edges, its light following the slopes;
  - its curled sides **unroll from above** (80% at its top, growing with the square of its height, so its foot is as it was);
  - it is **tauter** (its rest −0.3: less gathered, breathing as one rested less);
  - its folds firm and fill;
  - its crest stands 10% more.
- **No scaling, no new effect.**

**On the way:**
- The curl turned past flat to open outward made the sheet look thinner from the review camera, a flat blade, and exposed a sharp corner at its foot. Hence the middle swell instead, and the curl's change growing from above.
- Held at full, a crest standing 18% read as rising toward standing and the whole as a dome; reduced to 10%.

**What is visible** (standalone real-time recordings; board `images/b02f-fullness-strips.jpg`, b02d above b02f):
- **Colony 1 #2, up close.** After its uptake (about 128 s), its membrane visibly fills from about 129.5 s, a rounder, more voluminous shell, fullest at 131–134 s. Its second gift (131.2 s) keeps it full to about 137 s; it settles back by 140 s, with its foot fixed throughout. Then waking unfolds as before.
- **Colony 6 #3, dormant, at walking distance** (one gift, the canonical shape). From about 176 s its body deepens and rounds, fullest at 177.5–180.5 s, settling by about 184 s. Measured on its silhouette, its height goes from 111 px to 122 px (+10%; its lower body, the part that changes, about +17%) and back to 111 px. It stays dormant and lying.
- **Against ordinary breathing.**
  - In b02d over the same seconds, breathing moves #3's silhouette by about ±1 px.
  - Up close, #2's arc rises from about 190 px to at least 240 px (128 → 133 s, at least +26%), and its body visibly thickens.
  - At both distances the moment is a distinct swell and release, not a deeper breath.

**Limitations:**
- With two gifts close together (colony 1 #2), the fullness lasts about 9 s rather than one short breath, and its settling runs into waking (139.6 s).
- The middle's swell reads best when the sheet is seen from its face or side; seen nearly edge-on, mostly its opening and its crest show.
- At walking distance the moment is real but small on screen: about 11 px in a 2268-px frame. It reads when one's eye is on the resident, which the gift's arrival tends to draw. More swell would help there, but would push the close-up toward a balloon.
- The encounter's copy of the sheet (`livingAt`) carries the swell. Like the curl, the unrolling is not mirrored there.
- Cost: none measurable. GPU at 138 s: walk 11.52 ms, close 9.28 ms; b02e 12.05 / 9.4, b02d 11.85 / 9.43. No shader errors.

**Media** (standalone, canvas only, real time; review clips, not final footage):
- `b02f_experience_fullness-review_colony1-resident2_realtime.mp4` (117 → 159 s);
- `b02f_experience_fullness-review_colony6-resident3_realtime.mp4` (164 → 190 s, walking distance, a static view);
- the board `images/b02f-fullness-strips.jpg`.

## 12. B02 closed (2026-11-28): b02f the cumulative baseline

The user accepted b02f as the final B02 direction: the fullness is "slightly exaggerated in isolated close-ups, but feels appropriate within the actual Habitat experience". Its amplitude is kept as it is.
- `/habitat/b02f` is the cumulative baseline.
- `/habitat/b02d` is the archived fallback, without the moment of fullness.
- b02, b02b, b02c and b02e are kept as archived iterations.

**Accepted design decisions**
- **Truth.** B02 draws; it does not simulate. Stages, thresholds, routing and accounting are the simulation's (B01's). What is drawn follows each resident's own record: its uptake of B's matter by source, its stage and its fill. The only simulation addition is a record for the drawing (below).
- **Giving** (b02b → b02d). The donor gathers toward its foot as its own parcel sets out. The matter emerges from the root rather than appearing whole (the `emerge` birth).
- **Assimilation** (b02d). The receiver's membrane is permeated cumulatively as it takes the matter up: a natural membrane material, the violet, lilac and pearl palette, and champagne only where matter really changes hands.
- **Ground** (b02c). B's dense deposit is drawn at its own extent (no satin halo, no arrival flash). A's accepted deposits are unchanged.
- **Nourishment** (b02f). A moment of its own when a bout of actual uptake completes:
  - it rises over 2.5 s, holds 1 s and settles over 5 s;
  - its middle swells, its curl unrolls from above, it grows tauter, its folds firm and its crest stands 10% more;
  - its foot stays fixed;
  - it is nonlinear in amount, so a small gift is still a clear moment.
- **Partial recovery and waking.**
  - Dormant, a resident unfolds only by its share of the way from its lowest to waking, short of standing.
  - It wakes only when the simulation crosses 0.55, and the waking is drawn as a distinct unfolding.

**Coverage audit before closing**

*Code.* Every resident of every active lifecycle is drawn from load, or from its birth, and updated every frame, whatever the camera:
- all 13 colonies have a lifecycle, and all are in the B network;
- residents are not culled; only deposits are;
- the simulation advances in each lifecycle's own frame loop.

Nothing in B02 reads the visitor, the camera, a colony index or a recording. Each response is triggered by the resident's own record: its uptake of matter whose source is `support from colony N` (from its own ground, a neighbour's deposit or across a colony border), its stage and its fill. Every resident film carries the same materials, including residents formed during the session.

*Two genuine gaps, fixed* (drawing, plus a record for it):
1. **Small gifts made no moment.**
   - A bout counted only from 0.004, a value tuned on the reviewed 0.026 gifts.
   - A standing resident takes about 0.0036 of the common 0.005 trickle in one bout, so colony 3's 13 trickles showed none.
   - The minimum is now 30% of the simulation's trickle (`FULLNESS.least` × `support.S.trickle`, 0.0015).
2. **Partial recovery depended on when the drawing began.**
   - A resident already dormant, and partly recovered, when first drawn was anchored at its fill at that moment.
   - Colony 3 #4 at 0.468 was drawn 45% of the way to waking instead of 70%, and how far depended on `?at=`.
   - The simulation now records each dormancy's lowest fill and deepest lie (`r.lowFill` and `r.deepest`, lib/lifecycle.js `to()` and the dormant step); nothing in the simulation reads them.
   - The drawing anchors there. A resident watched falling asleep is drawn as before.

*Run.* b02f, world 8 → 300 s, the camera parked at colony 1, every resident of every colony logged:
- **Gifts:** 58 (18 across colonies), into colonies 1, 3, 4, 5 and 6; the others received none in this window.
- **Moments:** 53, in 13 residents of those five colonies.
  - Up to five ran at once.
  - Consecutive bouts rise again continuously; colony 5 #3 had 10 moments.
  - Before the first fix, colony 3 had none; it now has 21, in all four residents.
- **Gift coverage:** 55 gifts were followed within 20 s by a moment in their receiver. The other three went to colony 1 #4:
  - one was taken up by its neighbour #1, which had the moment;
  - the rest were taken in one continuous bout from mixed ground, whose single moment came when that uptake completed (66 s, 12 s after the last of them).
- **Dormancy:** 26 moments while dormant.
  - 25 ended still dormant.
  - The one waking during a moment (colony 1 #2, 139.6 s) and the only other waking (colony 2 #2, 271.1 s, without B) were both at the simulation's 0.55.
  - The lowest drawn fold during a dormant moment was 0.68 (standing is 0).
- **Newborn:** colony 6 #3 formed during the session; it has the same materials and had four moments.

| | B-specific (`circulation`, B02) | Shared with the lifecycle |
|---|---|---|
| What triggers it | uptake of B's matter (`support from colony N`), a parcel setting out from its root | stages and thresholds (dormant below 0.40, waking at 0.55, ending), uptake of any residue, the posture's recline |
| What is drawn | the moment of fullness, the permeation, the donor's gathering, the emerge birth, B's dense ground deposit, the dormant posture's partial-recovery mapping and the drawn waking | the living membrane (breath, flutes, gathering), posture, curl states, E01's perception |

Partial recovery and waking answer fill, whatever its source: the simulation does not tell matter apart. The moment of fullness and the permeation answer B's matter only.

**Limits**
- **Uptake is non-exclusive.** A neighbour in reach shares a gift addressed to another resident and has the moment; colony 1 #1 took 0.039 addressed to its neighbours. This is B03's question.
- **Mixed ground.** In mixed ground a standing resident may take gifts up over about 30 s; its moment comes when that completes.
- **Load.** A bout under way at load counts from load.
- **Late start.** Partial recovery checked against a late start: at world 160 s, every dormant resident is drawn the same whether the session began at `?at=1` or `?at=140` (fill0 identical; rest and fold within 0.004). The exception is colony 6 #3, newly formed, whose fold differs by 0.026: the dormant fold's anchor still includes how it was drawn as it fell asleep.

**Clean presentation footage** (canvas only, the real simulation, real time, fixed views, frame-stepped at 30 fps, remuxed without re-encoding):
- `b02f_experience_receiving-assimilation-waking-giving_colony1-resident2_realtime.mp4` (colony 1 #2 from about 1.6 m, world 116 → 161 s);
- `b02f_experience_gift-uptake-fullness-partial-recovery_colony6_realtime.mp4` (colony 6 from walking distance, 136 → 190 s).
