# 28F · Cellular Accretion (04)

*04 rethought as a growing organism of translucent chambers. Two
candidates, a localised "living core" material, and a Habitat preview.*

> **Status, 14 November 2026: first pass, a reviewable prototype.** Local;
> not committed or deployed. The featured Habitat (M3S), M3T and every
> earlier study are unchanged.

| | |
|---|---|
| **Study** | `/study/28f` (`?seed=`). 28B's 04, 04A and 04B side by side; **Core** compares the current material with the living core; **Version** switches to 28E |
| **Habitat preview** | `/habitat/m3u`: M3T with 04 at three old colonies' heaps. Toggles under the title: **04** (28B / 04A / 04B) and **Core** (Current / Living) |
| **Grammar** | `lib/morphologyCellular.js` |
| **Material** | `createFormMaterial({ core: true })` in `lib/formMaterial.js` (a `CORE` define; nothing else uses it) |
| **References** | Chiharu Shiota (`references/shiota-*`); a comb jelly (`references/comb-jelly-iridescence.png`) with the Habitat's own membrane (`references/library/m3l-membrane.jpg`), in concept only |

![The board at seed 28: 28B's 04, 04A, 04B, in Material and Clay](images/28f-board.jpg)

![Seeds 28, 7 and 101 (rows): 04, 04A, 04B in Material](images/28f-seeds-material.jpg)

![The same, from above in Clay](images/28f-seeds-top.jpg)

![The core, close, at seed 28: 04A then 04B; the current material left, the living core right](images/28f-core.jpg)

![The Habitat (M3U): 28B's 04, 04A, 04B (columns) at colony 12's heap, from the ground, medium height, the arrival (about 14 m) and above](images/28f-habitat.jpg)

![In the Habitat, close: the current material left, the living core right (04A, then 04B)](images/28f-habitat-core.jpg)

## The existing 04 (28B)

- **What it is:** 7–9 hooded cells fused into one thick shell, with openings
  cut in it.
- **Why it falls short of this direction:** it reads as one lobed hood. There
  are no chambers inside, nothing held within, and no relation of parts
  through contact or tension.
- **In M3T:** at the study's gain it read as foam.

## 04A Fused Cellular Body

One organism grown from an old core, filled with chambers.
- **Body plan:**
  - An old core, high and broad.
  - Two or three lobes it has grown out to one side since: lower,
    narrower, turning a little.
  - Together, an asymmetric envelope.
- **Chambers:** packed into the plan in the order it grew.
  - The core's are large (to 0.5 m radius); the growing end's are small.
  - Each is a flattened, uneven ellipsoid, pressed into its neighbours by
    about a fifth. A chamber may bulge past the plan, so the skin is
    lobed.
- **Inside:**
  - The body is wholly partitioned by thin curved walls, bulging into the
    smaller chamber as in a foam.
  - A few old neighbours have grown into one chamber: no wall between
    them.
  - The large chambers hold small chambers settled on their floors.
- **Openings:** one to three young chambers open to the air at the top,
  with rolled rims.
- **Construction:** one implicit field (skin, walls, held chambers,
  openings), meshed by surface nets as a thin glassy shell.

## 04B Accreted Cellular Colony

Groups of separate chambers, each group grown from below.
- **Groups:** two to four along a gently turning way, the oldest largest,
  2–2.8 m apart.
- **Growth from below:**
  - Each group has one dominant chamber.
  - New chambers form at the ground beneath and beside it, where matter
    arrives. Each lifts the older chambers it presses into, and they
    settle back onto it.
  - So the oldest volumes are held up by the young ones under them:
    mutual support.
- **Pressed:**
  - Touching chambers are flattened where they meet.
  - The two skins make one thick wall, but each chamber stays its own.
- **Tension, as membrane:**
  - **Webs:** stretched straps with drawn-in, sagging edges, between
    groups and between near neighbours, with at most ten.
  - **Tethers:** one to three from lifted chambers to the ground.
  - **Bands:** soft bands pinch the larger chambers, after the second
    reference's straps.
- **Young growth:** small cups at the base, some open.
- **Held inside:** small chambers settle in the largest.

## Passes during this study

| Pass | Failure | Cause | Now |
|---|---|---|---|
| **1** | A was a potato with a chain of buds; B a molecule model (spheres on sticks, a long stem) | Each chamber placed from its parent, its size a share of the parent's | — |
| **2** | A a heap or chain of bubbles; B a tower of spheres | Packing accretion, but no body plan | — |
| **3** | A read well (one body, inner walls). B was frogspawn, low | B's growth had no rule of its own | A kept; B grown from below, then webs and bands |

## The living core

- **The weight:** each vertex carries a core weight (`aCore`) for where
  matter has gathered or thickened.
  - **Held chambers:** about 0.9.
  - **Walls:** by the square of their chamber's age.
  - **Outer skin:** at most a trace, on the oldest chambers.
  - **Webs:** none.
- **The shader** (the `CORE` define), only where the weight is high:
  - **Denser, lit from within:** most where it is seen face-on, so it reads
    as depth rather than rim, breathing slowly.
  - **Colour at its edges:** a thin film's colours, the same pearl, rose-
    lilac and pale aqua as M3S's passage, at the sheet's own brightness.
  - **Elsewhere:** the film is as it was.
- **Tuning:**
  - The first setting blew 04A's centre out to white, because it has a
    dozen stacked walls. The glow and density per layer are now about a
    third, and the walls carry the core only where they are old.
  - **For these forms only:** folds hold less of the ground's light. On a
    heap the risen light sparkled white over every layer.

**Does it help?**
- **Close up** (the core image): yes, quietly.
  - The held chambers read as a denser, softly lit inner body inside a
    clear outer skin. That gives a focus, a sense of something kept
    inside, and more depth.
  - The outer membranes stay as the Habitat's.
  - It never reads as neon.
- **At Habitat distance:** it is nearly invisible. 04A's middle is a shade
  brighter, and its colour shift is too faint to see.
  - If the core should read at exploration distance, the next pass could
    give the core's glow a gentle reach through the skin (seen from
    further). It should not become brighter or more coloured.

## In the Habitat (M3U)

- **Placement:** M3T's rule for 04 (old non-whorl colonies with a heap),
  three places instead of two: colonies 9, 10 and 12.
- **Scale:**
  - 04A at 0.72: about 2.5 m across, 1.1 m high.
  - 04B at 0.68.
  - Both are below the anchors.
- **Look:** quieter than in the study.
  - The gain is 0.62, with no lace openness: their openings are their own.
  - At the study's gain, 04A on its heap read as a white cloud.
- **Mesh:** coarser (5 cm), about 50–58k triangles a body. At the study's
  resolution one body in view cost about 5 ms a frame, even when tiny and
  far away.
- **Reading:**
  - **04A:** reads as a distinct rounded body at the colony's foot, behind
    and below the anchor. It is clearly a different silhouette from the
    frills, and neither dominates nor disappears at ground, medium or
    arrival distance.
  - **04B:** sits low and partly hidden. It has little presence at this
    scale.
  - **28B's 04:** a pale pillow.

## Assessment

**04A is the stronger direction.**
- **Belonging:** it is one coherent organism, legibly grown, and it
  belongs to the Habitat's material language.
- **The references:** its inner walls and held chambers give the multiple
  scales the glass reference has.
- **Silhouette:** asymmetric, tall at its old end, tapering toward its
  growing end. It reads differently from the folded and unfurled
  membranes from the side and from above.
- **Where it still falls short:**
  - The chambers are still rounder and more evenly inflated than they
    should be. Close up, its Y-junctions read partly as foam.
  - It needs more variety of chamber shape: flattened, pressed, a few
    long.

**04B is weaker.**
- **What works:**
  - Growth from below is a real, distinct logic.
  - Its top view is distinct: a distributed chain of groups.
- **What doesn't:**
  - From the side it still reads as a cluster of bubbles.
  - Its webs and bands are too subtle to carry the tension the second
    reference has.
- **What it would need:** more lift and broader webs that clearly hold
  chambers apart. Or a merger with A: groups of fused bodies joined by
  webs.

**Ecology:**
- **Placement:** both stand where matter has settled thickest (a heap), as
  their growth logic says they should.
- **The lifecycle:** neither takes part yet. Both are placed once at
  arrival, from the record.
- **Next, without inventing a transfer:** grow chambers from the residue a
  lifecycle actually deposits, and weight the core by the matter held
  there (accumulation), re-meshing slowly.

## Checked

- **Seeds 28, 7 and 101:** no NaN.

  | | 04A | 04B |
  |---|---|---|
  | **Time** (study's 2.6 cm mesh, node) | 1.4–5 s | 3.6–4.8 s |
  | **Triangles** | 190–270k | 190–250k |
  | **Size** | 3.2–4.1 × 2.6–3 m, 1.5–1.6 m high | up to 6 m long, 1.0–1.7 m high |

- **Frame time, the same session, the same poses:**

  | | M3T | M3U (04A) |
  |---|---|---|
  | **At arrival** | 9.3 ms mean, p95 16.7 | 11.5 ms, p95 17.0 |
  | **By colony 12** | 8.3 ms | 8.8 ms |

- **Toggling 04 in M3U:** it builds as chosen. That takes several seconds
  on the main thread, about 20 s at the old finer mesh, so it is less now
  but not measured again.
- **Lint and build:** no new warnings; the build passes.
- **Unchanged:**
  - **M3T and M3S:** the composition path is as it was, and
    `createFormMaterial` without `core` compiles the same shader.
  - **28E:** this study's only change to the study page is its own
    version, a core toggle shown when a genome asks for it, and a
    genome's own film options.
- **Not checked:**
  - Walking into the new forms.
  - Switching from 28F's page to the 28E version.
  - M3T inspected again visually (it loaded and ran).
