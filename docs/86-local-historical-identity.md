# 86. Local historical identity: an art-direction study (C05)

> **Status: exploratory prototype; visual direction not approved (2026-12-03).** Its technical foundation, the shared
> history field, is kept. Your review:
> - too saturated, especially in abandoned places: the vivid purple ground and pink glass made decline look more
>   energetic and spectacular than living activity;
> - from above it reads as a coloured ecological heatmap, not a naturally evolved landscape;
> - the one-hour recolonization rule loses a place's history.
>
> Study 87 (doc 87) revises it. Nothing here is implemented globally; at its default the landscape is unchanged.

*2026-12-03 · Phase II, C05, research branch, ahab12 only, uncommitted. No new simulation runs: the histories come
from the stored C04 run (W2 · 8 lifespans, seed 0), and the landscape was rendered at world 5 h. C04's live farewell is
separate (doc 85).*

![Three histories, as the landscape is now and in the recommended direction](images/c05b-three-histories-board.jpg)

## 1. The landscape as it is

![The current landscape from above, at visitor height, and its ground skins](images/c05a-landscape-audit.jpg)

- **One register everywhere.** Every place has the same lavender ground, pale residue clouds, ice-and-opal glass and
  pale films, whatever happened there. Colony 3 has been alive for five hours; colony 11 has been empty for four and a
  half (since minute 25). They differ in quantity, not in character.
- **The deposits are the landscape's real record of its history,** but they read as one pale pearl cloud. From above,
  residents' matter shows as faint grey rings.
- **The ground skins are the hardest things on the ground.** These are the Accreted Habitat's mineral crust:
  - flat, pale lilac plates with jagged outlines;
  - close up, a regular stipple: the dither of alpha-to-coverage on a 4× MSAA canvas.
  - At 5 h the largest pale clouds are the residue infusion, not skins.
- **The formations' glass looks the same in every place.** Its colour is in its edges, its foot and the light inside
  it, not its body.
- **Light and air are global.** One light and one haze cover the island; no place has its own.

## 2. The prototype

**One shared field** (`lib/historyField.js`) gives every point of the ground three weights: persistent, recolonized,
abandoned.
- **Readers:** six materials:
  - the terrain;
  - the residue infusion's depth pass;
  - the residue infusion's satin pass;
  - the ground skins;
  - the formations' glass;
  - the living membranes.
- **Strengths:** set per carrier (deposits; formations and membranes; light and air; skin softening).
- **At zero,** the default, nothing changes anywhere.

**Its places are readings of the population record, not designations.** Each colony at minute 300, from
`research/c05/classify_histories.py`:
- **Abandoned, empty now:** colonies 11, 7, 5, 2 and 9, empty since minutes 25, 49, 105, 156 and 218.
- **Recolonized, settled again within the last hour:** colony 0, empty from minute 12 to 285.
- **Persistent:**
  - alive throughout: 1, 3, 4, 10 and 12;
  - 6 and 8, which I first described as re-established after about two empty hours. **Correction (doc 87):** that
    was a misreading. Their gaps were one-to-two-minute handovers between residents, 3 and 5 minutes empty in all;
    they are continuously inhabited places.

The field is a soft partition. Each place belongs mostly to its own colony, eases into its neighbour across a wandering
band, and fades where no colony has been.

## 3. Three treatments

![As it is, the three treatments and the recommended direction, from above and in the three places](images/c05c-approaches-board.jpg)

**A · Deposits (mineral memory).** History lies in the matter left on the ground; the ground itself leans a little with
its deposits.
- **Persistent:** a cool, icy-silver satin; a clear glacial glaze on its skins.
- **Recolonized:** rose opal and fresh ice lying side by side.
- **Abandoned:** a fossil opal. Its satin turns from lilac to rose toward grazing, with ice in places; its skins are a
  deep amethyst holding light.
- **How it reads:** the most grounded, with history where the matter is.
  - It is strongest in the abandoned place, around its lilac fossil-opal sheet, and subtle elsewhere.
  - A first pass also tinted the residue's depth, which drew residents' rings as coloured rings from above. Its depth
    now only leans.

**B · Formations and membranes (living glass).** History is in the glass and the films.
- **Persistent:** clearer glass with icy edges; a lively periwinkle opal in its films.
- **Recolonized:** older bodies in rose opal and orchid, young ones in ice; fresh ice in its films.
- **Abandoned:** denser amethyst glass with light held deep in it, and a fossil opal's play at its edges.
- **How it reads:**
  - amethyst sails in the abandoned place;
  - a rose glow in older formations;
  - barely elsewhere: the glass is mostly clear and the films are faint.

**C · Local light and air.** Each place has its own light, and a faint luminous air that gathers with distance.
- **Persistent:** clear and cool.
- **Recolonized:** a rose dawn.
- **Abandoned:** a violet dusk that glows rather than darkens.
- **How it reads:** the most legible, from both heights. From above, though, the places become broad rose, cyan and
  violet regions. That is the map-like reading the brief warns against, and C is the least tied to matter.

**Measured colour change against the landscape as it is** (mean ΔE over each frame; about 2 is just noticeable):

| Treatment | Mean ΔE |
|---|---|
| A · Deposits | 0.9–4.0 |
| B · Formations and membranes | 0.1–1.3 |
| C · Local light and air | 2.5–7.2 |
| Recommended | 2.1–7.4 (most in the abandoned place) |

## 4. Recommended direction

**Integrated and led by matter.** Deposits, formations and membranes carry a place's history; its light only gathers
it. The skins are softened. `?history=R` sets this: deposits 1.1, formations and membranes 1.0, light and air 0.85.

**Strengths:**
- **History sits where matter is.** Deposits, glass and films change; it is not a tint laid over the ground.
- **The abandoned place becomes the richest:** deep amethyst ground, amethyst glass with held light, and a lilac
  fossil-opal sheet. It is deep but still luminous, never only darker.
- **It stays in the world's violet register,** with no browns, greys or neon.
- **One field, six materials, no new geometry.** At zero it is the landscape as it is.

**Weaknesses (honest):**
- **Recolonized is weak.** Only a rose glow in older formations reads. Its coexistence of old and young does not yet
  read at visitor height:
  - the one recolonized place, colony 0, was alive only for its first 12 minutes, so little old matter lies there for
    young life to stand on;
  - colonies 6 and 8 would not show it better either: their absences were one-to-two-minute handovers (see §2's
    correction). Doc 87 stages the renewed place at world 6 h, at colony 5, renewed after four hours.
- **Persistent reads mostly as bluer ground,** not yet as clearer, more active matter. The blue also moves away from the
  world's lavender.
- **The abandoned sails' rose interior** edges toward pink plastic.
- **From above,** the light still forms soft regions.
- **The living membranes** change only slightly.

**The ground skins: softened, with no new geometry.**
- **Outline:** the thickness at which a skin covers the ground wanders across it at two scales.
- **Edge:** its coverage and colour ease into the ground over a wider band.
- **Body:** a little lighter.
- **At doc 80's view,** the jagged plates become soft mineral clouds settling into the ground (below).

Two caveats:
- **A first version vanished thin skins.** It began covering only at 5–12 cm. The 5 h approach frames above carry that
  version. The difference there is only in small skin areas.
- **The close stipple remains.** A blended skin would remove it, but would change its draw order against the residue
  infusion.

![The ground skins at doc 80's view, as drawn and softened, at world 2 h](images/c05d-ground-skins-board.jpg)

## 5. Proposed mapping: ecological information to material

A live version would replace the regions with continuous per-place signals the simulation already records. They would
be held as each place's own legacy, because the residue record cannot carry hours of history: it is capped at 30
minutes and erased on uptake (the C05 note from C04). They would also change slowly. Colony 0 was empty for four and a
half hours, settled again, and was empty again within the hour.

| Signal (already recorded) | Reading | What it drives |
|---|---|---|
| Continuity of life: minutes alive since the place was last empty (per colony, `alive`) | persistent | clear glacial and periwinkle tones; clearer glass; lively opal in films and satin; a cool clear light |
| Youth of current life on older ground: time since resettlement × deposits laid before the gap (`born`, `lain`, `residual`) | recolonized | rose opal on the older deposits, fresh ice on the new; old glass rose, young glass ice; fading toward persistent over about two hours of renewed life |
| Absence: time since its last resident ended (`ended`, `alive` = 0) | abandoned | rising over one to two hours: amethyst depth in ground and deposits, fossil-opal play, denser glass with held light, a violet dusk air |
| Turnover: matter arriving and leaving (`arrived`, `free`, labile flux) | all | the satin's liveliness; the films' activity |
| Consolidation: remnant and lain matter, deposit age (`stable`, `lain`) | all | mineral density; how much fossil opal a deposit holds |
| Formation maturity (`uBody.w`, maturity) | all | old against young within a place |

- **The weathering membranes** keep doc 84's glacial violet. In an abandoned place they would lean amethyst
  (proposed, not prototyped).
- **How:** per-place weights in the field's uniform arrays, as in the prototype.
  - Updated every few seconds from the signals above, with time constants of minutes to hours.
  - Finer detail from the residue grids already on the GPU.
  - No per-frame texture uploads: they cost 6–7.5 ms here.

## 6. Limitations

- **Regions fixed at one moment:** an art-direction prototype set by a stated rule (recolonized means settled again
  within the last hour), from 5 h of one seed. It does not change as the world does.
- **The rule groups re-established places** (6 and 8) with persistent ones.
- **Stills only:** two elevated views and three visitor views, plus the skins at 2 h. No walk and no recording.
- **Performance not measured.** The field's arrays are in every film material (shared values, compiled branches).
- **The skins' close stipple remains.**
- **Compute:** about 20 minutes of rendering, one headless page at a time: seven loads at world 5 h, one at 2 h and
  three short checks. No simulation batches.

## 7. Next (approval needed)

1. Choose the direction (recommended: integrated, matter-led), and what to change in it:
   - recolonized's coexistence, for example more rose opal on older deposits around young life;
   - persistent's activity beyond blue;
   - the abandoned sails' rose.
2. One refinement pass, then a walk through the three places.
3. Then the live mapping (§5), behind a flag on ahab12.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/historyField.js` (new): the field, the prototype's places, the approaches;
  - the field is read in `components/Terrain.jsx`, `lib/residuePatch.js`, `lib/accretedMaterialV7.js` (skins),
    `lib/accretedMaterialV8.js` (glass) and `lib/formMaterial.js` (films);
  - `Habitat.jsx`: `?history=`, ahab12 only.
- **To view:** `/habitat/ahab12?at=18000&history=R`, or `A`, `B`, `C`, `skins` in place of `R`.
  `window.__history.mode` sets the strengths live.
- **Images:** `images/c05a-landscape-audit.jpg`, `c05b-three-histories-board.jpg`, `c05c-approaches-board.jpg`,
  `c05d-ground-skins-board.jpg`.
- **Research:** `research/c05/` (the classification and its output). Captures:
  `research/c04/capture/study81-83/farewell.mjs`, modes `c05` and `c05skins`.
