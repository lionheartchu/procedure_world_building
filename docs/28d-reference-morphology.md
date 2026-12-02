# 28D · Reference-Directed Morphology

*01 and 02 brought back to the Morphology Range Study board's panels, each
as a colony of several membrane bodies.*

> **Status, 13 November 2026: one candidate each for 01 and 02, for
> visual review.** Local; not committed or deployed. 03 and 04 are 28B's,
> unchanged. Earlier studies, the Habitat and the lifecycle are unchanged.
> No material change.

| | |
|---|---|
| **Route** | `/study/28d` (`?seed=`). **Version** switches 28B, 28C and 28D; **Angle → Ref** frames one colony low and a little to one side, as the board's panels are drawn |
| **Grammar** | `lib/morphologyReference.js` (on `lib/sheetSolver.js` and 28B's film and tendril helpers) |

![The board's panels 01 and 02 beside 28D's candidates at seed 28 from the Ref camera: Material, Clay, Silhouette](images/28d-reference.jpg)

![01 at seeds 28, 7 and 101: Ref in Material, then front, side and top in clay](images/28d-01-seeds.jpg)

![02 at seeds 28, 7 and 101: Ref in Material, then front, side and top in clay](images/28d-02-seeds.jpg)

![The 28D board at seed 28 (03 and 04 as 28B's): Material, Clay, Silhouette](images/28d-board.jpg)

## 01 Folded / Flared: gathered, creased blades

4–6 blades rising from one narrow foot, layered at different depths. Most
face the front, each yawed a little.
- **The flame:**
  - The middle blades are tallest and nearly upright.
  - The outer ones are shorter and lean further out to their own side,
    from low down (55–85° by their tops).
  - Together they rise as a flame.
- **The tallest** leans to one side and arches over it, carrying the
  long tendril.
- **Each blade:**
  - Narrow at the foot (0.3–0.5 m), broadest two thirds up (1.1–1.8 m),
    tapering to a point.
  - Its tip curls out of its plane, toward or away.
  - It twists a little and cups.
- **From 28C:**
  - **1A's gathering:** each blade's foot is drawn in across itself by
    25–45%, so it pleats where it leaves the ground.
  - **1B's curved creases:** 2–3 per blade run up it, mountain and valley
    in turn, folding most at mid-height.
- **The ground:** low curling sheets lie beside the foot.
- **Settling:** the blades are solved together, so where they overlap
  they press on one another rather than passing through. They are solved
  on a coarse lattice and drawn three times finer.

## 02 Unfurled / Open: swept ribbons

3–5 long ribbons sweeping one way across the ground (the longest 6.2–7.2
m), some back against the flow, crossing.
- **Each ribbon:**
  - It rises from where it is rooted, over a first crest (1.1–2.0 m),
    down to a dip.
  - It ends either in a raised curl that turns back on itself or in a
    light landing.
  - It is pointed at both ends and broadest before its middle, like a
    long leaf (1.0–1.9 m).
  - It rolls a little about its length, the way its free edge lifts.
  - That edge rolls up and over (100–180°), round a true arc.
- **Settling:** the ribbons are solved together, lightly weighted against
  a memory of their sweep. They press where they cross; the ground stays
  open beneath.
- **The rest:** a long arching tendril from the main ribbon's curl, low
  curling sheets at the colony's edges, and a root upstream.

## Bodies, not one sheet

Each colony's bodies are laid out as one lattice: each a block of rows,
with ghost rows between that hold nothing. The solver's self-contact then
works across bodies as within one. Overlapping blades and crossing
ribbons are kept a thickness apart, so no surfaces intersect.

## How it compares (from the board, by eye)

| | Close to the panel | Still apart from it |
|---|---|---|
| **01** | Layered, translucent blades rising from one narrow foot; a flame silhouette; folds running up them; the tallest arching over with its tendril | **Width:** narrower than the panel; its blades lean out less widely. **Ground sheets:** read as separate pieces from above. **Upper blades:** can mass into one broad shape at some seeds |
| **02** | Long elevated sweeps crossing one another; edges rolled; space beneath; a long tendril from a high curl; one flow | **Sweep:** less dramatic than the panel's. **Edges:** the rolled edges read heavier in clay than the panel's thin bright lines. **From above:** separate strips |

## Checked

- **Seeds 28, 7 and 101:**
  - no NaN
  - winding agrees with normals on at least 99.6% of triangles
  - 01 in 0.5–0.7 s, 02 in about 0.4 s
- **Study 28 and the scatter's blooms:** unchanged (0 differences in 6.8
  million values).
- **The page:** the Ref angle is added to the study page's Angle row, on
  the 28A–28D pages only.
- **Lint and build:** no new warnings; the build passes.
- **Not measured:** frame time.
