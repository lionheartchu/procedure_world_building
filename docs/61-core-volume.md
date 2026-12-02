# 61. C01 structural volume: c01accr developed

*2026-11-30 · a SPECULATIVE study, after the review of doc 60. Not accepted; C01 stays open. **c01accr is now the working visual baseline**, kept as its own unchanged route; c01acc remains its benchmark.*

**Routes.** All new. c01accr, c01accrh and c01grow build identically (checked).
- `/habitat/c01vol`: c01accr developed.
- `/habitat/c01volh`: the same, developed from the pre-arrival record.
- `/habitat/c01volh1800`: the same rules, the same world with 1800 s of history.

**Code.** All new behaviour is opt-in, so earlier routes are untouched.
- `lib/armatureGrown.js`:
  - `accrete.rise` (rising growth);
  - generation modes `edge`, `bridge`, `chain`;
  - `edgeHosts`;
  - per-course `kMin`;
  - rims in metres (`edgeW`);
  - `historyMaturity.abs` / `ref`;
  - per-generation `samples`.
- Configuration in `lib/habitat.js` (`VOL_COURSES`).

## 1. What limited c01accr (inspection)

- **The outline was the primaries' alone.** Its generations were made to grow beneath their hosts (85% below, rising at most 0.3–0.5 m), so they filled the inside of the large sheets.
- **Nothing carried the accumulation.** The ground was met only by course ends: the main course's long descent read as a curtain, and its source lay flat on the ground like a tile.
- **Every course was 2.9–4.4 m high,** so it read as compact and low, like a larger colony.
- **The 320 fine units:** a target count, reached within a budget of 14 tries per unit, for every input. A hard cap, not a developmental rule: history changed only where they went.

## 2. Construction

1. **Elevation and reach.** No uniform scaling; each course was redrawn:

   | Course | Change |
   |---|---|
   | High sweep | Rises broad out of the south-west shore to about 5.3 m, tapering to a free end over the east. It is above the accumulation field, so it is given its own small growth (`kMin`) and is never a flat band. |
   | Main course | As before, rising from the south-east land |
   | South course | Mid-height (≈ 3 m) |
   | North course | Low (≈ 3 m), reaching out over the north shore toward the arrival |

2. **Rising growth (`rise`).** At the main course's source, and beneath the two most mature places clear of residents (2 m) and joins, a few sheets grow from a shared foundation into the tissue above. Each:
   - is broad where it spreads on the ground, drawn in, and spreads again into what it reaches;
   - leans: its top is at least 2.6 m away across the ground;
   - turns a little, held at both ends and buckled by its margins.

   The generations then accrete on them too. Membrane, not columns.
3. **The intermediate generation shapes the form.** As well as growing beneath (as before):
   - **edge** (about 30%): it grows on beyond an older sheet's margin, rising up to 1.3 m, so it takes part in the outline;
   - **bridge**: it spans to a neighbouring sheet;
   - **chain**: it develops an earlier unit of its own generation further.
4. **Rims in metres.** A small unit has a thin lit rim and a clear body, so the accumulation reads as edged forms, not a haze.

## 3. History (`c01volh`)

| Category | In c01volh |
|---|---|
| Authored | The courses, and the volumes' outer extent (where tissue may grow) |
| Simulation data (read only) | Every film that settled before arrival: where, how much, how long ago |
| Procedural interpretation | Maturity: matter within 2.6 m, weighted by how long it has lain (fully developed after 900 s, `abs`), against a fixed calibration (`ref`, b03final's 900 s value) |
| | Each generation has a fixed number of opportunities (`samples`), so how many units grow is the record's outcome |
| | How large they grow, and how often they span or develop earlier units further (×maturity), follow the record |
| Extrapolation | ×4, declared |
| Material accounting | None. Nothing is moved or added; this is a read-only interpretation, not an accumulation mechanism |

**Two histories, the same rules.**

| | 900 s | 1800 s |
|---|---|---|
| Films (record) | 223 | 237 |
| Intermediate units | 47 | 64 |
| Of which developed further | 8 | 11 |
| Fine units | 160 | 209 |

The longer history barely adds matter; its matter is older. So it reads as more developed and more interconnected rather than as more of the same.

![Where each generation and the supports grow: authored, 900 s, 1800 s](images/c01vol-history-plan.png)

![The same rules, two histories](images/c01vol-two-histories.jpg)

## 4. Iterations

![Passes](images/c01vol-passes.jpg)

| Pass | What changed | What it read as | Fix |
|---|---|---|---|
| 1 | A sweep to 6 m; vertical supports; many bridges | The sweep a flat band (no growth above the field), its end a bent pipe; supports as ribbons or a waterfall; line clutter | — |
| 2 | Growth on the sweep (`kMin`); leaning, broad-skirted supports; fewer bridges; a shorter source on the ground | The south-east foundation converges convincingly | — |
| 3 | The sweep's tail tapered; the north course at 3 m | — | — |
| Late check | Two "legs" from the south-west, isolated by hiding parts (`images/c01vol-isolating-a-leg.jpg`) | They were the high sweep's own narrow source, seen end on, not supports | The source broadened to a skirt |

## 5. Review

![c01acc | c01accr | c01vol | c01volh](images/c01vol-compare.jpg)

**Clips** (`presentation/final/media/`, the same walk path):
- `c01vol_experience_beneath-structural-volume_realtime`
- `c01vol_compare_c01accr-same-walk_realtime`

**Better than c01accr:**
- A more expansive formation, with a varied vertical profile: the high sweep, the low north reach.
- Its smaller generations shape edges and bridges, not only the inside.
- Partly beneath, interwoven surfaces at different depths, the closest yet to reference 03.
- The south-east foundation is converging growth instead of a curtain.
- `c01volh` is the most open: its high sweep rising out of the south-west reads like reference 01's foreground surface.

**Weak (honest):**
- Busier than c01accr at walking height.
- The sweep's end is still a distinct hook from the elevated east view.
- From the south-west the centre is still a heap.
- Vertical sheets by colony 7 still partly read as drapes.
- The primaries are still pale and fabric-like.

## 6. Checked
- **Headless:** no film below 1.2 m within 0.7 m of a foot, none low over a join.
- **Frame time,** development build, arrival view (third pass): 16.7 ms median, 25.0 ms at the 90th percentile. c01accr: 16.6 / 24.5.
- **Build at load:** about 2.5 s headless, about 5 s live in development, on the main thread. It must be precomputed or moved to a worker before integration.
