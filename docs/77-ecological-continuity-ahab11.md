# 77. Ecological continuity: renewal in the Habitat (C03, `ahab11`)

*2026-12-02 · after doc 76's findings were approved as a research direction. An experimental, explorable Habitat on its own
route, `/habitat/ahab11`. `/habitat/ahab9` stays the approved Final Review release: its simulation and rendering are
unchanged (checked below), and the release, its deployment and the submitted video were not touched.*

**Question.** Can residual matter support successive generations through the existing matter economy, and does a
multi-generational ecology make the world spatially richer, not only a better population graph?

**Route:** `/habitat/ahab11` (ahab9 with renewal and weathering from arrival on; `?at=` and `?speed=` as in ahab9).

## 1. The mechanism in the app

doc 76's V2W, moved from the experiment script into `lib/lifecycle.js` as opt-in rules. Off by default: every existing
route runs exactly as before.

| | |
|---|---|
| **`RENEW`** (constants) | `p` 0.05 per look, `cool` 240 s, `share` 0.6 of need within `reach` 1.6 m, `stand` 0.6, `time` 300 s, `space` 1.2 m, `ageFull` 1800 s: doc 76's values |
| **`renewFrom({ rules, weather })`** | turns renewal on from now; `weather` also turns on Study 32's contour weathering (`WEATHER`, unchanged) |
| **`establish(site)`** | replaces the birth rule (`lookAt`) while renewal is on: occasional establishment where enough residue and suitable ground coexist |
| **`gatherSeedling(r, dt)`** | a seedling's forming: the existing uptake (`takeUp`, given the widening reach), never its own matter |
| **`takeUp(r, amount, reach)`** | the only change to existing code: an optional reach (the seedling's); otherwise as before |
| **`SPACES.ahab11`** | `{ ...ahab9, renew: { weather: true } }` |
| **The Habitat** | `buildLifecycles` calls `renewFrom` after the pre-arrival history, before any `?at=` steps |

**Before arrival (question 1):** unchanged. The colonies' pre-arrival history is ahab9's, and renewal and weathering
begin at arrival, so ahab11 and ahab9 arrive identical and every difference comes after.

**What is kept:**
- **Conservation:** nothing is made. A seedling's body is residue it took up, and weathered matter returns to the
  residue where the contour lies, as the ended resident's own deposit, available to any resident through the existing
  uptake.
- **The environment and exchange:** the air, films, exchange A (between neighbouring colonies) and exchange B (the
  tissue) are unchanged, and newborns join them as any resident does.
- **Morphology, materials, accumulation:** unchanged. The consolidation record keeps its 1800 s cap; the formations
  grow, recede and regrow from it as in ahab9.
- **No respawning, no population target.** A colony tries to establish only when it has room (fewer than four standing,
  none forming) and only where its own ground holds enough residue. Nothing guarantees survival.

## 2. Verification

| Check | Result |
|---|---|
| **doc 76 reproduced** | `research/post-review/renewal.mjs` runs the app's own rules as the page does. Its V2 and V2W equal doc 76's script runs exactly, for three seeds each: every simulated minute for 8 h (residents alive, collective tiles, the ledger to four decimals) and every birth (the same 85–88 and 118–127). `doc76_reference.json` keeps doc 76's runs for the check |
| **ahab9 unchanged, headless** | The unchanged ecology (`base`) equals doc 76's base runs minute by minute; at 40 min 37 residents (23 dormant, 13 ended, 1 holding), bodies 2.9248, residue 6.1589, contours 0.3898 |
| **ahab9 unchanged, in the page** | `/habitat/ahab9`, the page's own modules (`__habitat.remake({ ahead: 2400 })`): the same 37 residents and ledger, Σneed 12.04322 as doc 74 recorded; renewal and weathering off |
| **ahab11 in the page** | The page's lifecycles at 10 min (`remake({ ahead: 600 })`) equal the headless V2W exactly; on the live page renewal and weathering begin at arrival (world time 900 s, the pre-arrival history's end) |
| **Matter** | 9.4734 in every run (to four decimals). At nine decimals the total wanders within about 5×10⁻⁵ over 8 h (V2W 4.8×10⁻⁵, the variant 6.5×10⁻⁵), and the unchanged ecology shows the same (3.9×10⁻⁵): single-precision rounding in the residue grids, not a leak |
| **In the browser** | Production preview, `?at=2400`, 60 s from 2 s after arrival, ahab9 then ahab11 under the same conditions (another app running). Median frame 16.9 → 20.3 ms, p95 34.5 → 41.5 ms, frames over 50 ms 40 → 50, the longest task 137 → 453 ms. An establishment scan costs 2–3 ms; one simulation step of 387 ms was seen in 90 s (cause not isolated: no birth, no scan). During `?at=` the page answered throughout (longest timer gap about 0.9 s, as ahab9). Memory: 63 per-source residue grids at 40 min (16 MB of a 384 MB heap), growing with the residents; not measured at 8 h |
| **Lint, build** | no errors (the same 187 warnings as before); build passes |

## 3. What renewal does (V2W, five seeds; 16 h, seed 0 to 24 h)

![Population](images/c03-ahab11-population.png)

| | ahab9 (no renewal) | V2 (no weathering) | **V2W (ahab11)** |
|---|---|---|---|
| Alive at 2 h / 4 h / 8 h | 11–13 / 0–2 / 0 | 19–24 / 12–15 / 5–8 | **22–25 / 19–21 / 15–18** |
| Alive at 16 h / 24 h | – | – | **13–15 / 11 (seed 0)** |
| Births after arrival | 10–14 (8 h) | 85–88 (8 h) | **207–232 (16 h); 339 (24 h)** |
| Generations (most) | 2 | 10–11 | **19–26 (16 h); 34 (24 h)** |
| Weathered back into the residue | – | – | **5.0–5.4 (16 h); 8.0 (24 h)** |
| Locked in contours at the end | 1.32–1.41 | 2.75–2.87 | 1.46–1.69 (16 h); 2.35 (24 h) |
| Collective tiles at 8 h | 106–115 | 36–48 | 67–73 |
| Collective tiles receding / regrowing (16 h) | 37–44 / 29–32 (8 h) | 201–206 / 104–122 (8 h) | **547–666 / 456–573** |

*Generations are counted by what a newborn's body was taken from (at least a quarter from one source: residue, a
ring, a weathered contour, across colonies). doc 76 counted the residue under its place; by that count V2W reaches 14–23.*

**It is a cycling ecology, slowly running down.**
- Births roughly balance deaths for many hours, but the population drifts down: 15–18 alive at 8 h, 13–15 at 16 h,
  11 at 24 h (seed 0).
- **The cause is in the rules:** weathering returns a dead body's contour to the residue only down to 15 % of what it
  held at ending (Study 32's remnant, `WEATHER.keeps`). That remnant stays locked: about 0.1 matter an hour, the
  contours growing from 0.5 at 4 h to 1.5–1.7 at 16 h and 2.35 at 24 h, while living bodies fall from about 2.7 to 1.3–2.0.
- So **this is not a self-sustaining ecology**. Over 24 h it is a long, slow decline. If the present rate held, the
  locked remnants would hold half the world's matter after about two days; fewer deaths would slow it, but nothing here
  shows stability.

**Later generations take part in the exchanges:**
- **Exchange B (the tissue):** in 16 h, 147–200 newborns gave to a resident in need (7.7–9.6 matter in all) and 94–148
  received.
  Each colony's tissue is rebuilt from its living residents, so newborns join it as founders do.
- **Exchange A (between neighbours):** 5–17 newborns took up matter another colony's films had left.
- **Releases:** none. Seedlings stand at 60 % of their need and never reach the 70 % a release needs (question 2, below).

**Weathering (question 3):**
- Locked matter does become available again: 5.0–5.4 matter in 16 h returned from contours to the residue, as the
  ended resident's own deposit, taken up by others through the existing uptake.
- It is what sustains V2W: without it (V2) contours hold 2.8 matter by 8 h and only 5–8 residents are alive.
- What stays locked is the 15 % remnant (above).

## 4. Release by later generations (question 2): a variant

**Why V2W's newborns never release.** A release needs the resident's hold to be over and its body at 70 % of its need
or more (`DORMANCY.release`), and it gives only what lies above a 60 % reserve (`EXCHANGE.reserve`). A seedling stands
at 60 %, spends its upkeep from then on, and finds little more within its standing reach.

**The variant (`rules: { stand: 1 }`):** a seedling gathers toward its whole need, as the founders began, standing when
full or, when its 300 s are up, with what it has (at least 40 %). Nothing else changes: releases follow the existing rule
and draw the films' matter from the resident's own body, and no matter is given to a newborn. Five seeds, 16 h.

| | V2W | Variant (gather to full) |
|---|---|---|
| Newborns that release (16 h) | 0 | 21–46, 1.4–2.7 matter in films |
| Where newborns' films came down (8 h, three seeds) | – | own colony's ground 43–70 %, water 14–42 %, open ground 5–9 %, a neighbouring colony's ground 3–10 % |
| Alive at 8 h / 16 h | 15–18 / 13–15 | 12–18 / 10–14 |
| Births (16 h) | 207–232 | 193–221 |
| Newborns whose body came at least 5 % from another colony | 0–1 | 2–5 |
| Colonies founded from another colony's films | none (establishment counts only a colony's own residue) | none |
| Matter lost off the world's edge | 0 | 0–0.09 |

**Result: no meaningful redistribution or colonization.**
- **Releases do happen,** so later generations can have the founders' capability, given the matter.
- **But the films are thin** (about 0.012–0.015 each) and come down close: mostly back on their own colony's ground or
  on water. A neighbour's residents can take up what lands on their ground (exchange A), but establishment counts only a
  colony's own residue, so no colony is founded from another's films.
- **The population is smaller,** since each newborn takes more matter, and a little matter leaves the world off its edge.

**Not adopted:** ahab11 keeps V2W, and the variant has no route. If redistribution is wanted, the next lever is a single
rule (proposed, not tested): let establishment count residue other colonies' films left on a colony's ground, as uptake
already does (Study 41). It would make films founding new life possible within the existing colonies' ground.

## 5. Differentiated histories, from the simulation

Each colony's history is read from the runs, never assigned:
- **persistent:** never without a resident after arrival;
- **recolonized:** without residents at some point, then founded again from what lay on its ground;
- **abandoned:** without residents, and never founded again.

![Colony histories, seed 0](images/c03-ahab11-colonies-v2w.png)

*Seed 0 (the page's) over 24 h: residents alive per colony (shade, from none to four) and births (ticks).*

**The same places tend to take the same history** across five seeds (V2W, to 16 h): colonies 1, 4 and 12 are always
persistent, often 3 and 10; 2, 6 and 8 always recolonized; 7 and 11 always abandoned, often 0, 5 and 9. What decides it
is the ground: how much residue a colony's place keeps within a seedling's reach, and whether its rings and contours stay
there. Without renewal (ahab9) every colony ends abandoned.

| V2W, to 16 h (5 seeds, 65 colony histories) | Persistent (21) | Recolonized (26) | Abandoned (18) | *ahab9: all (65)* |
|---|---|---|---|---|
| Residents alive (mean) | 3.3 | 0.8 | 0.15 | *0.5 (8 h)* |
| Births / most generations at the colony | 36 / 16 | 14 / 12 | 0.3 / 0 | *1 / 1* |
| Free residue on its ground (mean matter) | 0.50 | 0.31 | 0.39 | *0.49* |
| Locked in contours (mean / at 16 h) | 0.12 / 0.24 | 0.07 / 0.12 | 0.013 / 0.014 | *0.10 / 0.12* |
| The record at 16 h (matter·s) | 653 | 524 | 722 | *953 (8 h)* |
| Its variation after the first hour (cv) | 0.26 | 0.24 | 0.04 | *0.07* |
| Collective tiles at 16 h | 4.5 | 3.7 | 6.4 | *8.0 (8 h)* |
| Collective tiles receding / regrowing | 118 / 103 | 29 / 24 | 1.5 / 0.7 | *3 / 2* |
| Formation bodies shown at 4 h / 8 h / 16 h | 15.6 / 15.0 / 12.2 | 7.2 / 8.3 / 9.0 | 16.3 / 16.3 / 16.3 | *17.9 / 17.9 / –* |

![By history](images/c03-ahab11-histories.png)

**Three kinds of ground:**
- **Persistent:** living colonies keep their matter circulating. The most free residue and the most locked (the
  contours of recent deaths, weathering), a record that rises and falls (about a quarter of its mean), collective tiles
  receding and regrowing over a hundred times, and formation bodies thinning over the hours (15.6 → 12.2) as residents
  take matter up from under them.
- **Recolonized:** the thinnest ground. Little free residue, which is why a colony there keeps dying out and is founded
  again; the lowest record and the fewest bodies (7–9), slowly gaining.
- **Abandoned:** the remains. Almost nothing locked (weathering has returned the contours), the highest record, the
  most collective tiles and bodies, and stillness: no receding or regrowth to speak of.

**So the accumulation reflects the histories**, measurably. Persistent and abandoned ground hold about as many bodies;
they differ in change, not amount. Recolonized ground differs in amount.

## 6. In the world

Same cameras at arrival, 40 min, 2 h, 4 h and 8 h, and the same cameras on ahab9 at 8 h (no renewal). Seed 0, the page's
own: every `?at=` arrival steps the colonies together, so these are the states the headless runs describe (each still a
few seconds past its mark). The three sites were chosen from that run:
- **colony 1** (persistent: four alive throughout, sixteen ended by 8 h);
- **colony 8** (recolonized five times by 8 h, one resident at a time);
- **colony 11** (abandoned at 25 min, never founded again; persistent colony 10 lies beside it).

![Elevated](images/c03-ahab11-elevated-sheet.jpg)

![Visitor height](images/c03-ahab11-visitor-sheet.jpg)

![Colony 1 at 8 h](images/c03-colony1-8h-ahab11-vs-ahab9.jpg)

**What shows through ahab9's accumulation language:**
- **Change, more than appearance.** At one moment the three kinds of ground look alike: the same colonies' whorls,
  veils, arches and formations dominate every frame. They differ over time. At colony 1 the formations burst at 2 h
  and recede by 4 h as residents take the matter from under them; colony 11's formations are set by 40 min and do not
  change; colony 8 changes little.
- **The dead lie differently.** In ahab9 at 8 h the dead lie as large pale contours (colony 1's foreground, under
  colony 8's arches). In ahab11 weathering has returned most of them to the residue, so fewer remains lie on the ground.
- **The living are small.** At 8 h, 15 of the 18 residents are dormant and lying low, and newborns form at the smallest
  size (about 0.6 tall), so life reads quietly beside the formations. A visitor sees few standing residents.
- **Abandoned ground is the same in both worlds.** Colony 11 at 8 h is identical with and without renewal.

**So the world is richer in kind, but not yet legibly so.** The simulation now holds three distinct kinds of ground
where ahab9 holds one, and the record and formations follow them (section 5). The existing language shows that mainly
as change over time; a single view does not yet tell a living site from abandoned remains. That is the design question
this leaves, not one to answer here.

## 7. Simulation-driven and authored

| | |
|---|---|
| **Simulation-driven** | where and when a colony establishes (actual residue, ground, rest, room); how much a seedling gathers and from whom (the existing uptake, across colonies); who stands, sleeps, wakes and ends; what weathers back and when; generations (by whose matter a body is made); which places persist, flicker or are abandoned; the record and the formations grown from it; every matter flow, conserved |
| **Authored** | `RENEW` (doc 76's values: probability, cool-down, share, reach, time, spacing, age preference); turning on Study 32's weathering (its constants); starting both at arrival; the variant's `stand` |
| **Unchanged** | every other rule; the world before arrival; the record's 1800 s cap; morphology, materials, terrain, the Core |

## 8. Uncertainties and unsuccessful results

- **Not stable.** Five seeds over 16 h and one over 24 h show a slow decline, with a mechanism (the 15 % remnant) that
  should continue. Longer runs, more seeds and other worlds are not tested.
- **The release variant failed** to redistribute matter or found new colonies (section 4).
- **Life is visually quiet.** Most living residents are small and dormant; the histories show mainly as change over
  time, and a still does not tell a living site from abandoned remains.
- **The page after arrival is not exactly the headless run.** Each colony steps on its own frames there, so a live
  visit drifts from the headless history over time (as in ahab9). `?at=` arrivals and the frame-stepped captures here
  step every colony together, as the headless runs do.
- **Generations** are an attribution (a quarter of a body from one source), not an inheritance of form.
- **One world** (ahab9's composition, seed 12) and its colonies' places; another island may hold different proportions
  of the three histories.

## 9. Next (each needs your approval)

1. **Weathering's remnant.** Let the 15 % remnant weather too, slowly (or after a long time), and test whether the
   decline stops. It is the one cause of the drift found here.
2. **Shared ground for establishment.** Let a colony count residue other colonies' films left on its ground (as uptake
   already does), with the variant's full seedlings, and test whether films then found new life.
3. **Legibility of the histories** (a design study, after the mechanism): whether living, recolonized and abandoned
   ground should read differently in a single view, within the existing language.

## Files

- **Code:** `react-app/src/lib/lifecycle.js` (`RENEW`, `renewFrom`, `establish`, `rawWithin`, `gatherSeedling`, `takeUp`'s
  optional reach), `react-app/src/lib/habitat.js` (`SPACES.ahab11`), `react-app/src/Habitat.jsx` (`buildLifecycles`).
- **Research:** `research/post-review/renewal.mjs`, `c03_renewal_analyse.py`, `doc76_reference.json`; README updated.
  `c03_analyse.py` (doc 76's) replaced: it had been a copy of `c02_analyse.py`.
- **Figures:** `images/c03-ahab11-population.png`, `c03-ahab11-colonies-v2w.png` (also `-v2wf`, `-base`),
  `c03-ahab11-histories.png`, `c03-ahab11-elevated-sheet.jpg`, `c03-ahab11-visitor-sheet.jpg`,
  `c03-colony1-8h-ahab11-vs-ahab9.jpg`.
- **Review footage** (`presentation/final/media/`, local, research only):
  - `ahab11_experience_colony1-arc-at-8h_realtime.mp4`: real time at 8 h, an arc round colony 1;
  - `ahab11_experience_colony1-walk-through-at-8h_realtime.mp4`: an alternate walk;
  - `ahab11_technical_recolonization_colony8_accelerated60x.mp4` (and `_labelled`): **×60**, 5:15 → 5:45 at colony 8.
    Generation 7 ends at 5:20:39, and generation 8 forms beside it at 5:23:00, stands at 5:25:18, sleeps and wakes, as in
    the headless run.
- **Raw stills** (36): `presentation/final/production/stills/ahab11-c03/`.
