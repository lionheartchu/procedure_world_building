# 65. Accreted Habitat: a procedural prototype

*2026-11-30 · a first prototype, after the decision to leave the monumental Core (doc 64). Not frozen, not integrated; the morphology waits for the new visual references. The C01 studies (docs 51–63) stay archived as the project's design development.*

**Routes.** All new; b03final and every earlier route build identically (checked).

| Route | What it is | Status |
|---|---|---|
| `/habitat/acchab3` | The mechanism, with laminae laid along the deposit | Prototype |
| `/habitat/acchab`, `/habitat/acchab2` | The same mechanism, earlier morphologies | Kept as evidence |

**Code.** All opt-in.
- `lib/lifecycle.js`: `consolidate`, a record only.
- `lib/armatureGrown.js`: `habitat`, `revealAccreted`; `edgeGen`, `minBody` and `minSeg`.
- `hooks/useArmature.js`: `accretedGrids`.
- `Habitat.jsx`: the space's `consolidate` passed to the lifecycles; `AccretionDriver`.

## 1. Mechanism

1. **Consolidation (a record in the simulation, opt-in; the simulation never reads it).**
   - Each lifecycle keeps, per residue cell, the matter-time its matter has lain: every second it adds *matter × 1 s*.
   - It is capped at *present matter × hold* (1800 s), so when a resident takes the matter, the consolidation recedes with it.
   - It runs from each colony's first step, so it holds the pre-arrival history.
   - Checked: the simulation is identical with and without it (every resident's body, to the last digit, at 20 minutes).
2. **Live maturity.** The matter-time within 0.5 m of a point, summed over all colonies, over `cref` (200).
3. **Potential (what the structure is grown for, once, at arrival):**
   - what the present deposit would come to if it lay `hold` seconds;
   - plus a share (`ring`, authored) of the ring each living resident is still laying its upkeep in.
4. **Growth: one grammar, three developmental states.** Sheets grown by the Habitat's sheet solver in the residents' film:
   - **Residual skin:** plates on the deposit.
   - **Rising tissue:** laminae laid along the deposit, rising and stacked where consolidated (in prototype 3), and tissue continuing their margins.
   - **Collective formation:** tiers from the rising tissue's margins, and spans between neighbouring growths.

   Each sheet grows from older tissue (c01accr's hosts), with c01colf's optics and rhythm by maturity.
5. **Live response.**
   - Each sheet has a threshold: its generation's, after the sheet it grew from (c01colxg's development order).
   - Every half second, and whenever the simulation moves, each sheet is shown as far as the live maturity at its source passes its threshold, unfolding from its source to its free end. It **recedes** if the maturity falls.
   - The structure is grown once at arrival; nothing is re-solved.

**When a resident takes the matter.** The residue stays the simulation's own: the structure neither holds nor removes it, and uptake works exactly as before. What changes is the record, and with it the structure: its sheets fold back toward their sources.

The prototype shows this happening. At 60 minutes a newborn resident of colony 10 takes the deposit beside it, and that part of the structure recedes. When the newborn ends, its matter lies in the ground again, and the structure grows back by two hours (§3).

| Category | In the prototype |
|---|---|
| Simulated data | Residue per cell, how long it has lain (the record, including pre-arrival history), residents' feet and stages |
| Authored parameters | `cref`, `hold`, `near`, the anticipated ring, the sites, the drift direction, each generation's thresholds, sizes and counts |
| Procedural interpretation | Maturity = matter-time / `cref`; growth where it is mature, on older tissue, appearing and receding with the live field |
| Visual extrapolation | The potential: growth built for what the deposit and the rings are expected to become. A `rate` (×1 here) is available to make development legible at arrival |
| Material accounting | None: the structure holds no matter and moves none |

## 2. Two colonies, chosen from the simulation

Consolidation (matter × seconds, the whole colony; headless, the same seed):

| Colony (pre-arrival age) | At arrival | 20 min | 2 h |
|---|---|---|---|
| 10 (340 s) | **99**, the most | 778 | **1741**, the most |
| 11 (103 s) | 0.8 | 416 | 915 |
| 5 (120 s) | 1.5 | 162 | 668 |

Colony 11 lies 5 m from colony 10, so one camera sees both. It starts almost empty and develops during the visit.

## 3. The developmental states

![The same cameras, arrival to two hours](images/ah-developmental-states.jpg)

*Prototype 3. The simulation is stepped in the page; every state is the same structure, as developed as the live field says.*

![The live field and where each sheet has grown](images/ah-live-field.png)

*Headless, the same seed and rules. Bright: live maturity. Dots: each sheet's source, coloured when grown. ▲ residents, × ended.*

**What the record shows:**
- At arrival nothing has passed a threshold: the pre-arrival deposits are young.
- From about 10 minutes, the most consolidated place grows first.
- The residents' upkeep rings consolidate as they live, and fastest when they end.
- At 60 minutes, part of the structure recedes (a newborn takes the deposit); it is back by two hours.

## 4. Morphological passes

![Three passes at 40 minutes](images/ah-passes.jpg)

| Pass | Construction | What it read as |
|---|---|---|
| 1 `acchab` | Many small sheets from points on the deposit | A wreath of crumpled flakes round the colony (the deposit's rings), petals |
| 2 `acchab2` | Fewer, larger, calmer sheets, oriented together; growth gathered where deposits overlap | A rosette: one cluster of leaves radiating from a point |
| 3 `acchab3` | Laminae laid along courses traced through the deposit (the drift, toward richer deposit), stacked where consolidated | Stacked shelves; still one compact cluster |

**Findings:**
- **Growth from points radiates.** Sheets grown from single points read as petals or rosettes; laminae laid along a line read as strata.
- **Following the deposit literally draws rings.** The residents' deposits are rings, so a field that is followed too faithfully draws rings.
- **Concentration.** Consolidation here is concentrated: at colony 10 one place dominates (an early drift deposit at its western edge), so every pass formed one cluster there. A collective reading needs several developed places, which the world has later in a visit and across colonies (doc 64).
- **A scaffold grown once at arrival fixes where growth can happen.** Where the record develops later (the rings of the ended, the most consolidated places at two hours), it has few sheets. The structure has to be regrown as the field develops (periodically, in the grow worker), not only at arrival.
- **Arrival.** It is empty at a true rate. Making the deposits legible at arrival needs the declared `rate`.

## 5. Checked

- **Headless:**
  - the simulation is identical with and without the record;
  - no film below 1.2 m within 0.7 m of a foot;
  - nothing non-finite.
- **Lint and build:** clean (two older warnings in `Habitat.jsx`, not from this change); the production build passes.
- **Earlier routes:** b03final runs as before (no record, no driver). c01accr, c01col, c01colf and c01colxg build identically.
- **Build at load:** about 2 s headless (prototype 3), on the main thread. It must move to the grow worker with regrowth.
