# 60. C01 multiscale accretion: generations grown out of c01grow

*2026-11-30 · a SPECULATIVE study, after the review of doc 59. Not accepted; C01 stays open; c01acc remains the working baseline.*

**Routes.** All new; earlier routes are unchanged (c01acc, c01grow and c01growh build identically, checked).
- `/habitat/c01accr`: c01grow's primaries, plus two generations of accretion.
- `/habitat/c01accrh`: the same construction, its maturity read from the pre-arrival record.

**Code:**
- `lib/armatureGrown.js`, `coreArmature.accrete`. It reuses `sheetSolver` unchanged.
- Drawn in the residents' film, one merged mesh per generation (`Formation`).

## 1. The problem: one scale each

- **c01grow:** nearly all of its visual information is in a few oversized sheets, so from beneath it reads as fabric.
- **c01acc:** its richness comes from about 1,100 small fans, with nothing resolved in between (doc 59 §1).

What is missing is a hierarchy of related growth.

## 2. Construction: generations grown out of older tissue

![The generations, one by one](images/c01accr-generations.jpg)

*Primaries (with their curl-under layers, skins and bridges), then the intermediate generation, then the fine generation.*

**The accumulation field** says where the formation is mature.
- In `c01accr` it comes from c01acc's volumes (authored), as before. Points are sampled within them by their density, more toward their undersides.
- In `c01accrh` it comes from the record (§4).

**Each generation grows a set number of units.** A unit is grown as follows:
1. Sample a point in the field. Accept it as often as the field is mature there (`maturity^power`, and not below `from`).
2. Find the nearest tissue already grown, of any older generation or its own: this is its host. So growth gathers where growth already is: accretion.
3. Grow a small sheet by the residents' grammar:
   - a source held in the host, at its own angle;
   - widening toward a young free end, whose margins grow more than its middle, so it buckles into a saddle;
   - its own length, width, curl (it may roll back round its host), twist, lean along the flow, and reach toward the field point.

**Constraints**, each learned from a render:
- **Beneath and between the primaries:** units grow below their hosts 80–85% of the time and rise at most 0.3–0.5 m above them, so the primaries' upper silhouette stays clear.
- **No hanging:** a unit never leans steeply down, and is rejected if, as grown, any part hangs more than 0.6–1.1 m below its host. Otherwise units read as curtains.
- **Clearances:** none comes low near a foot or a join.

| Generation | Units | Size | Where |
|---|---|---|---|
| Intermediate | 95 | 1.2–2.4 m long | Where maturity is above 0.35, spaced at least 0.65 m apart |
| Fine | 320 | 0.3–0.9 m long | Only where maturity is above 0.62, accepted as maturity³ |

**Material.** Each younger generation is a little deeper in tint, with stronger lips and denser where mature. The primaries keep c01grow's film.

## 3. Iterations (judged on renders)

![Passes, identical views](images/c01accr-passes.jpg)

| Pass | What changed | What it read as | Verdict |
|---|---|---|---|
| 1 | Broad units everywhere | Flaring petals, dangling curtains | Rejected |
| 2–3 | Narrower strips grown beneath; a denser fine generation | Three scales appear | Kept |
| 4 | Primaries narrower and quieter | The gesture lost; a uniform haze | Rejected |
| 5–6 | Hanging limited (as laid and as grown) | — | **Final** |
| 7 | The primaries' own curl-under layers shrunk to the intermediate scale | The crown crumpled; the long arcs gone | Rejected |

The lesson of pass 7: those large curl-under layers belong to the primary gesture. The accretion must be added beneath them, not replace them.

## 4. History (`c01accrh`)

| Category | In c01accrh |
|---|---|
| Authored | The courses, and the volumes' outer extent: where tissue may grow at all |
| Simulation data (read only) | Every film that settled before arrival: where, how much, when |
| Procedural interpretation | Maturity at a point: matter that settled within 2.6 m, weighted by age. Within the authored extent, units are sampled evenly by volume (`HM`), so the record alone decides where each generation is accepted, how large it grows, where the primaries buckle and double, and where newer layers form |
| Extrapolation | ×4, declared |
| Material accounting | None. Nothing is moved or added |

![Where the generations grow, for three inputs](images/c01accr-history-plan.png)

*Headless, the app's own modules. Left: c01acc's volumes (one central mass). Middle: the record of b03final's 900 s, two accumulations along the actual flights, one by colonies 4 and 5 and one along colony 7's south-east fan, with an open stretch between. Right: the same world with 1800 s of history, both reaching further.*

## 5. Review

![c01acc | c01grow | c01accr | c01accrh](images/c01accr-compare.jpg)

**Clips** (`presentation/final/media/`, c01acc's walk path):
- `c01accr_experience_beneath-accretion-generations_realtime`
- `c01accr_compare_c01acc-c01grow-same-walk_realtime` (three side by side)

**Better:**
- Partly beneath and by colony 7, there is now a hierarchy: broad primaries above, intermediate curved strips beneath and between them, and dense fine growth gathered where the formation is oldest. Up close (close, oblique), the fine growth is seen through the primary's glass.
- Richer than c01grow, with c01grow's gestures and film kept.
- Abundance returns where it belongs, not everywhere: the edges stay open.
- `c01accrh` has two uneven accumulations with gradual transitions, from the record.

**Weak (honest):**
- At landscape scale the primaries still dominate, and the crown's figure readings remain (ghost from the south-west, bird from the east). The accretion is mostly seen from beneath.
- The fine generation can read as foam, smoke or curled petals rather than as distinct forms. At a distance it becomes texture.
- Where the main course comes down by colony 7, it still hangs as a pale drape.
- The material is still uniformly pale on the primaries. The generations differ only a little in tint and density.
- `c01min` (organic topology) is kept as research, not integrated this round. It could serve as junction tissue where generations meet.

## 6. Checked

- **Headless:** no film below 1.2 m within 0.7 m of a foot, none low over a join.
- **Frame time,** development build, arrival view: 16.6 ms median, 24.5 ms at the 90th percentile. c01grow measured 16.5 / 17.1 and c01acc 16.0 / 17.0 in comparable sessions.
- **Build at load:** about 2 s headless, 3.6–4.6 s live in development, on the main thread. It should be precomputed or moved to a worker before integration.

## Limitations
- One seed. Static. The courses are authored.
- The live build differs slightly from the headless one: 84 intermediate units live, against 95 headless, because the residents' feet and joins at load differ from the export.
