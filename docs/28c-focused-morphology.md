# 28C · Focused Morphology (phase 1: 01 and 02)

*Two genuinely different constructions each for 01 and 02, to choose
between before anything is consolidated.*

> **Status, 13 November 2026: phase 1, for visual selection.** Local; not
> committed or deployed. 28, 28A, 28B, the Habitat and the lifecycle are
> unchanged. 03 and 04 are 28B's, not rebuilt here.

| | |
|---|---|
| **Route** | `/study/28c` (`?seed=`). **Version** switches 28B and 28C; **Angle** shows one from the front, side, ¾ and above |
| **Board** | 1A and 1B stand where 01 and 04 stood, 2A and 2B where 02 and 03 did, all at the same scale |
| **Grammar** | `lib/morphologyFocused.js`, on 28B's sheet solver (`lib/sheetSolver.js`, extended) |

![01: 28B, then 1A Gathered at seeds 28, 7 and 101 (¾ above, top below), then 1B Creased the same, in clay](images/28c-01.jpg)

![02: 28B, then 2A Fronts at seeds 28, 7 and 101 (¾ above, top below), then 2B Lamina the same, in clay](images/28c-02.jpg)

![Each in Material, ¾: 1A, 1B / 2A, 2B](images/28c-material.jpg)

![The 28C board at seed 28: Material, Clay, Silhouette](images/28c-board.jpg)

![The row seen level: clay, silhouette (1A, 2A, 2B, 1B)](images/28c-row.jpg)

## What made 28B read as a flower and a fan

The same rule in both: **one centre**.
- **01** was a sheet turned about a vertical axis and grown evenly round
  its rim. It buckled at one wavelength all the way round, so from above
  it was a rosette.
- **02**'s fibres all left one point. Its spans were lobes placed by angle
  round that point: petals.

Everything here drops it:
- no form is turned about an axis
- no fold or lobe is placed by angle
- folds come from where the sheet is compressed, creased or grown, and
  lobes from where fronts run long

**A second limit was the mesh, not the form.** On a fine lattice, the
solver's bending is weak beside its stretching, so growth or folding
buckles at the shortest wavelength the mesh allows. That shows as
washboards and crumple. 1A, 1B and 2B are now solved on a coarse lattice
(about 10–15 cm), where only long waves can form. Each is then refined
three times finer by smooth (Catmull-Rom) interpolation and clipped to
its true outline.

## The alternatives

**1A Gathered:** an open cup on an elongated, uneven base (an arc of
200–290° of a blob, not a circle).
- **Gather sites:** 3–5 of them draw it in.
  - Each sits at its own place on the sheet, mid-sheet or at the rim.
  - Each draws in across its own fold axis (mostly up the sheet, leaning
    up to 50°), by 38–62%, and a little along it.
- **Growth:** where nothing gathers, the rim grows a little.
- **Settling:** the foot is held; self-contact keeps folds apart.
- **Source:** the Habitat's M3L membrane gathers the same way when it
  notices a visitor. The length it loses buckles into flutes.
- **Result:** folds where the gathers are, bundled toward them, deep or
  shallow, crossing where two meet.

**1B Creased:** a wall standing along an open, irregular arc, folded along
3–4 long curved creases.
- Each crease runs from the foot or a side to the rim or the other side,
  at its own angle and bow.
- They alternate mountain and valley, folding 100–160°.
- A curved crease forces the panels on either side to bend, so the wall
  turns and cups as a whole. The folding is prescribed, not buckled.

**2A Fronts:** one sheet grown out from both sides of a long meandering
seam (4.2–5.6 m).
- **Fronts:** each stretch of each side advances its own distance.
  - A little everywhere; 1.6–3.2 m in 2–3 stretches per side, placed
    unlike the other side's.
  - Each sweeps aside its own way, arches, and rolls its leading edge
    over where it runs long.
- **Turn-over:** the whole cross-section turns over along the seam, so
  one side is higher here and the other there.
- **Settling:** held along the seam, lightly weighted against a memory
  of its arches, with self-contact.

**2B Lamina:** a flat sheet whose outline is 3–4 fused growth fronts.
- **Fronts:** capsules from centres along a turning chain, each its own
  way.
- **Arches:** it is laid over a low arch along each front.
- **Growth:** its margin grows 8–15% faster than its body, so it buckles
  into broad waves.
- **Settling:** held at its first centre, lightly weighted, gripping the
  ground.

## Tradeoffs and recommendation

| | Strength | Weakness |
|---|---|---|
| **1A** | One coherent body at every seed. No ring, petal or column, from any side or above. Several fold regions of different depth and direction, interacting | Where it gathers hard, a few straight ridges can read as paper |
| **1B** | The most sculptural fold at its best (seed 28: one scroll folding over itself) | Its character depends on where the creases fall. At seeds 7 and 101 it rumples like cloth |
| **2A** | Continuous, expansive and airy at every seed, extending several ways with no radial order; rolling and layered | It can pinch thin along its seam, where it is held |
| **2B** | Robust, one continuous ground-hugging body, smooth outline | Reads as soft dunes or a range, not airy spans |

**Recommendation: 1A and 2A.**
- **1B** is worth keeping as a rule to borrow later: one or two curved
  creases inside a gathered body, rather than a form of its own.
- **2B** suits a low body that should merge with the ground. That may
  matter for 03's transitions or 04's base in phase 2.

## Checked

- **Seeds 28, 7 and 101:** each alternative grows without NaN; winding
  agrees with normals on at least 99.7% of triangles.
- **Generation:**

  | Alternative | Time a colony |
  |---|---|
  | 1A | 0.16–0.18 s |
  | 1B | 0.2 s |
  | 2A | 0.8 s |
  | 2B | 0.1–0.2 s |

- **Study 28 and the scatter's blooms:** unchanged (0 differences in 6.8
  million values).
- **28A and 28B:** 28A untouched. 28B's module only gained `export` on
  four helpers 28C reuses.
- **The page:** its View buttons now take their numbers from the version
  shown (the same 01–04 for 28, 28A and 28B).
- **Lint and build:** no new warnings; the build passes.
- **Not measured:** frame time.

## Phase 2 (not started)

- **03:** stronger large-scale undulation, asymmetric sagging, organic
  spatial variation.
- **04:** bolder multiscale complexity after the black-and-white
  reference: nested cavities, local fusion, curved connections, rich
  internal structure. Keep what works now.
