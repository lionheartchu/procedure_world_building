# 76. Ecological continuity: resident renewal (C03, headless)

*2026-12-01 · a separate experimental mechanism, investigated headlessly only. No app code, route or production
asset changed. ahab9 stays the approved final Habitat; ahab10 stays a spatial experiment.*

**Question.** Can residual matter support successive generations of life, producing differentiated ecological
histories across the landscape?

**Method.**
- **Ecology:** ahab9's own simulation modules, unchanged, stepped headlessly for 8 h from arrival. Seeds 0, 1 and 2
  (the lifecycles' random streams; the same landscape).
- **Experimental rules:** applied in the script only, by replacing the birth rule (`lookAt`) and a seedling's forming
  step. Both ecologies arrive identical; the rules act from arrival on.
- **Measured:**
  - generations, from whose matter each newborn formed (its site's provenance);
  - the matter ledger (exact);
  - residue within a living resident's reach;
  - the record's recession and regrowth.
- **Script:** `research/post-review/renew.mjs` (the rules patched in; stated below in full). Since doc 77 they are in
  the app (`lib/lifecycle.js` `RENEW`), and `research/post-review/renewal.mjs` reproduces this doc's V2 and V2W exactly.

## 1. Why the existing ecology ends

| Stage | Takes up | Spends | Changes |
|---|---|---|---|
| Forming (26 s) | 0.03/s within 0.6 m | – | then holding, with whatever it gathered |
| Holding | 0.015/s within 0.8 m, never from its own ring | need/2500 per s, laid as a ring 0.65–1.3 m round its foot | below 40 % of need: dormant. After its hold, at 70 % or more: releases films |
| Dormant | 0.0105/s within 1.6 m | need/3000 per s | at 55 %: wakes. At 12 % or less: ends; half its body stays locked in its contour |
| Birth | a place on the colony's ground with ≥ 0.05 matter within 0.6 m, lain ≥ 22 s, suitable ground; at most 4 standing per colony, one forming at a time | – | the newborn starts empty, its need ≥ 0.36 |

**What happens (baseline, three seeds):**
- 10–13 births after arrival.
- **Every newborn is born starving.** It forms where 0.05–0.11 matter lies, against a need of 0.36–0.47. After forming
  it is a median 22–30 % full, below the dormancy line, so it is dormant at once.
- Newborns live a median 30–36 minutes, and none ever releases films.
- At most two generations.
- Every colony dies out between about 4 and 6 h. None is recolonized.

**The causes, all authored rules:**
1. **The birth threshold is far below a newborn's need,** and a newborn cannot gather beyond 0.6 m.
2. **Upkeep moves bodies into rings their owners can never take back.** A full resident without uptake goes dormant in
   about 25 minutes and ends about 14 minutes later.
3. **Uptake is short-range.** Neighbours' rings rarely lie within reach: the residue a living resident could take
   (not its own) is at most 0.11 of the 2.8–7.2 on the ground, and nil after 2 h.
4. **Releases need 70 % after the hold.** Only the founders release, in the first 90 s; no newborn ever does. The
   air's long-range transport of matter stops early.
5. **Death locks half a body in its contour.** That is 1.3–1.4 of matter by 4 h. Contour weathering, which would
   return it, exists in the code (Study 32) but is off.

### Insufficient resources, or restrictive rules?

**Total matter:** sufficient.
- Matter is conserved exactly (9.4734). Nothing enters and nothing leaves.
- At the end, 8.1 lies on the ground: enough for 15–20 newborns' whole needs.

**Local density:** insufficient for the existing birth rule.
- The densest place on any colony's ground holds 0.07–0.10 within a newborn's 0.6 m footprint.
- Within 1.6 m it holds 0.30–0.42 (raw), roughly one small newborn's need.

**So:** the limit is how matter can be gathered and recovered (rules 1–5), not how much exists. Upkeep and releases
spread matter thinly, and nothing gathers it again.

## 2. Experimental mechanisms

All draw their bodies from existing residue through the existing uptake. Nothing is made, and survival is not
guaranteed. The age cap, accumulation, morphology and materials are unchanged.

| Variant | Establishment rule (replaces the birth rule) |
|---|---|
| **V1: establishment at the footprint** | **Eligible place:** at least 60 % of the would-be newborn's need lies within its 0.6 m footprint, at least 1.2 m from any standing resident, on suitable ground (the existing `bloomFits`, clearance and 22 s rest). **Occasional:** each look (every 2 s) tries with probability 0.05, and a colony waits 240 s after an establishment. Kept: 4 standing at most, one forming at a time. Deposits that have lain longer are preferred (up to ×2 at 30 min), not required. The newborn forms as before |
| **V2: seedling gathering** | As V1, but eligibility counts the matter within 1.6 m. The seedling gathers through the existing uptake, its reach widening as a dormant resident's does (0.8 → 1.6 m over 180 s), at the forming rate, for up to 300 s. It stands once it holds 60 % of its need (or at least 40 % when its time is up). Otherwise it ends, as any resident does |
| **V2W** | V2 plus the existing contour weathering (Study 32, `WEATHER`, off in ahab9): old contours return all but 15 % of themselves to the residue |

### Results (three seeds; ranges)

| | Base | V1 | V2 | V2W |
|---|---|---|---|---|
| Births after arrival (by 8 h) | 10–13 | **0** | 85–88 | 118–127 |
| Newborns' fill after forming (median) | 0.22–0.30 (all below dormancy) | – | 0.60 | 0.60 |
| Generations (most) | 2 | 0 | **9–12** | **8–12** |
| Alive at 40 min / 2 h / 4 h / 8 h | 24–30 / 13–15 / 0–2 / 0 | 23–25 / 3–5 / 0 / 0 | 26–28 / 19–24 / 12–15 / 5–8 | 28–30 / 22–25 / 19 / 17–18 |
| Active (not dormant) at 8 h | 0 | 0 | 0–2 | 3–4 |
| Colonies alive at 8 h | 0 / 13 | 0 / 13 | 2–3 / 13 | 6–7 / 13 |
| Recolonizations (a colony repopulated after dying out) | 0 | 0 | 5–9 | 7–16 |
| Matter at 8 h: bodies / ground / contours | 0 / 8.08–8.16 / 1.32–1.39 | 0 / 8.41 (9.26 with weathering) / 1.06 (0.21) | 0.72–0.82 / 5.89–5.90 / 2.75–2.87 | 2.09–2.28 / 6.27–6.47 / 0.90–0.92 |
| Total matter, inputs, losses | 9.4734; none; none | same | same | same (0.005 briefly in transit as a gift) |
| Collective record tiles at 8 h | 113–115 | 123–144 | 36–48 | 67–73 |
| Record recessions / regrowths by 8 h | 37–44 / 29–32 | 1–5 / 1–5 | 201–206 / 104–122 | 303–335 / 215–252 |

![Population](images/c03-population-base-vs-renewal.png)

![Colony histories](images/c03-colony-histories.png)

*Residents alive per colony (colour, 0–4) and births (ticks), seed 0: base, V2, V2W.*

## 3. Findings

**V1 never fires.**
- Nowhere does a newborn's footprint hold most of its need. Without the starving births, the colonies die out a little
  sooner, and more matter is left on the ground.
- This confirms that local density, not total matter, is what limits establishment.

**V2: multiple generations occur, then decline.**
- Seedlings that gather from 1.6 m stand at 60 % of their need. Lineages run to 9–12 generations in 8 h.
- But each death locks half a body. Contours grow to 2.8, and the population declines (about 27 → 6 alive). Over a
  longer run complete extinction is likely: a slow ending rather than a sudden one.

**V2W: a cycling ecology.**
- With the existing contour weathering, about 17–19 residents stay alive from 4 h to 8 h. Births roughly balance
  deaths, at 8–12 generations.
- Matter keeps cycling: about 2.2 in bodies, about 6.3 on the ground, about 0.9 in contours.

**The sites develop different histories,** consistently across seeds in kind, varying in timing:

| History | Colonies |
|---|---|
| Persistent lineages (2–4 residents throughout) | 1, 3, 4, 10, 12 |
| Flickering: repeated local extinction and recolonization from their own deposits (up to 5 times) | 6, 8, 9; 2 and 5 briefly |
| Never renewed (too little matter on their ground) | 0, 7, 11 |

**Accumulation, recession and regrowth change.**
- Living residents keep taking matter up, so the record stays lower (V2W: 67–73 collective tiles against 113–115) and
  recedes and regrows about eight times as often.
- The most consolidated ground at 8 h lies at extinct colonies: 36–40 collective tiles at 6–7 extinct colonies, against
  28–30 at 6–7 living ones.
- In Accreted Habitat terms, formations would mark where life ended, while living colonies keep their ground young and
  changing.

**Newborns never release films.**
- They stand at 60 % and never reach the 70 % a release needs after their hold. So after the founders, all cycling is
  local: rings, uptake, contours.
- No new places are colonized. Recolonization comes only from a colony's own deposits.

## 4. Simulation-driven and authored

| | |
|---|---|
| **Simulation-driven** | where establishment can happen (actual residue and ground); how much a seedling gathers (the existing uptake, from actual cells, never its own); who lives, wakes and ends; generations, by whose matter a newborn formed; every matter flow, exactly conserved |
| **Authored (the experimental rule)** | share 60 % of need; gathering radius 1.6 m and time 300 s; probability 0.05 per look; cooldown 240 s; spacing 1.2 m; the age preference (×1 → ×2 over 30 min); in V2W, turning on the existing weathering (its constants are Study 32's) |
| **Unchanged** | every existing rule other than the birth rule (and, in V2W, weathering); the 1800 s record cap; morphology and materials |

## 5. Recommendation and next step

**Recommendation:**
- V2W answers the question yes. Residual matter can support successive generations, with differentiated histories:
  persistent lineages, local extinctions and recolonizations, and colonies that never recover.
- It needs two understandable rules:
  - **gathering:** a seedling gathers before it stands;
  - **weathering:** contours return to the ground in time.
- V2 alone shows the same pattern, with a slow decline toward extinction.

**Next step (your decision; it touches the simulation file ahab9 also runs):**
- **Code:** add V2W to `lib/lifecycle.js` as an opt-in option (`renew`, off by default, beside the existing `weather`).
- **Route:** a separate route, `/habitat/ahab11`: ahab9 with renewal and weathering, its morphology and material
  unchanged.
- **Verification:** ahab9's simulation reproduces exactly (headless and its page fingerprint at 40:30); a short visual
  check at 4 h and 8 h.

**Open questions:**
1. Should renewal also act before arrival (the world's own past)? It would change the state on arrival.
2. Should newborns ever reach a release? Today none do, so the air no longer carries matter between places.
3. Is weathering part of the experiment, or should renewal stand without it?
