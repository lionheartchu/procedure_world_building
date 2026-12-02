# 28B · Expressive Morphology

*The four colonies grown by one grammar of membranes, each built by the
construction its body needs rather than by one builder for all.*

> **Status, 13 November 2026: geometry exploration, for visual review.**
> Local; not committed or deployed. Study 28, 28A, the Habitat, M3S, the
> lifecycle and the ledger are unchanged. No material experiment.

| | |
|---|---|
| **Route** | `/study/28b` (`?seed=`). **Version** switches 28 / 28A / 28B on the same seed and camera; **Angle** shows one colony from the front, side, ¾ and above |
| **Grammar** | `lib/morphologyExpressive.js` |
| **New construction** | `lib/sheetSolver.js` (a sheet grown, tensioned and settled by position-based dynamics), `lib/isosurface.js` (surface nets) |

![Each colony up close in clay at seed 28, from the same camera: Study 28, 28A, 28B left to right; rows 01–04](images/28b-forms-clay.jpg)

![The same in Material](images/28b-forms-material.jpg)

![28B on the board at seed 28: Material, Clay, Silhouette](images/28b-board.jpg)

![The row seen level, as silhouettes: 28, 28A, 28B top to bottom](images/28b-silhouettes.jpg)

![28B in clay from the front, side, ¾ and above (rows 01–04)](images/28b-angles.jpg)

![28B at seeds 28, 7 and 101: Clay above, Material below](images/28b-seeds.jpg)

## Why 28 and 28A reached a limit

The limits were in the constructions, not their parameters.

- **The frill builder.** A frill is a row of independent columns rising
  from a line on the ground, each a planar curve bent once.
  - Its folds can only come from that line meandering, so they are
    always vertical.
  - It cannot start in the air, branch, join another frill or fold over
    itself.
  - So every colony was frills placed side by side, and 28A's 02 became
    three disconnected fans. Smoothing them (28A) removed the collisions
    that had given 28 its irregularity, without adding anything.
- **The connective membrane** was a heightfield: one height over each
  point of ground.
  - It cannot overhang, have an underside, twist, layer or fold back.
  - Its free edges can only drop toward the ground, which made skirts,
    curtains and hills (03 in both).
- **Openings** were a shader mask (28) or a clip of that grid (28A): cuts
  through a sheet of no thickness.
  - Their rims were polygonal at grid resolution, with no thickness and
    no turn of the surface.
  - In an opaque sheet they read as eyes.

## The constructions

**The grammar:** a colony is a membrane body, built in five steps.

1. **Laid out** by a starting form: a fan, a spiral, a strip, or a cluster of cells.
2. **Grown or tensioned:** rest lengths lengthen where a growth field says, or shorten, so it pulls taut.
3. **Settled** under its weight, its holds, the ground it grips, and its own thickness.
4. **Opened**, where the body is an implicit shell.
5. **Carrying tendrils** that leave its tips and rims.

**Position-based sheet** (`sheetSolver.js`): a particle grid with
constraints along its length and width, on its diagonals, and between
particles two apart (bending).
- **Growth:** per-particle rates along u and v.
- **Pre-stress:** rest lengths shortened, so the sheet pulls taut.
- **Weight, holds and ground:** gravity, pinned particles, and friction where it rests on the ground.
- **Self-contact:** a spatial hash keeps folds a thickness apart, so they never pass through each other.
- **Colliders:** capsules (stems) it rests against.
- **Smoothing:** a final Taubin pass removes the solver's small crinkles without shrinking the sheet.

**Implicit shell** (`isosurface.js`): surface nets over a sampled field.
- Each vertex is projected onto the zero set (two Newton steps).
- Normals come from the field's gradient.
- Quads are split along the shorter diagonal.
- Any topology the field describes comes out as one closed, smoothly lit
  mesh: fused lobes, walls inside, openings with rolled rims.

## By colony

**02 Unfurled / Open: one continuous fan** (first priority)
- **Body:** a single sheet of fibres fanning 230–290° from one holdfast.
  - **Spans:** where fibres run long (2.6–4.6 m) and arch (0.75–1.45 m).
  - **Troughs between spans:** short (14–26%), so the spans part near the
    holdfast.
  - **Across each span:** the edges cup up and it rolls, one edge higher.
    Only its midline lands; its edges end in the air, with space beneath.
  - **Sweep:** the whole fan sweeps one way (0.3–0.6 rad).
- **Settling:** lightly, under weight against a memory of its arches,
  landing where it reaches the ground.
- **Tendrils:** curl from the longest spans' tips.
- **Tried first:** every fibre landing at its tip. That closed each span
  over the ground like a dune.

**04 Porous / Accreted: cells as one implicit shell**
- **Cells:** 7–9 ellipsoids of their own size, bearing and lean, about
  half of them raised.
  - Each is a shell kept above a tilted plane through it, so it is a
    hood with a free, rounded rim, not a closed dome.
  - Shells fuse smoothly where they press together, and leave walls
    inside where they overlap.
- **Openings:** subtracted smoothly, so every rim rolls.
  - Some cells stay closed; others are mostly open.
  - Each cell's first opening is its largest. The rest are smaller and
    well apart, so no two alike sit side by side and read as a face.
  - Sizes are log-normal, elongated down the cell, with some running
    together.
- **Pockets:** shallow dents pressed into the cells.
- **Ground:** the cut sits just below the ground plane. At the ground
  itself, the grid cut its edge into a visible serration.
- **Tendrils:** leave the rims of the most open cells.
- **Tried first:** closed shells with small holes. They read as a puffy
  cloud, with eye-like pairs of holes.

**03 Draped / Bridging: a strip in tension**
- **Path:** a strip laid along a meandering path, ending on the ground
  at both ends.
  - At each of four anchors it is held high at one edge (one peak
    2.3–2.9 m, the rest 40–80% of it).
  - Its other edge is held low there: on the ground (60%) or 0.25–0.6 m up.
  - High and low swap sides from anchor to anchor.
- **Tension:** taut along its length (rest 0.88–0.94), so it twists into
  saddles between its holds.
  - Across its width it has give (1.05–1.1), so its edges fall softly.
  - One or two stretches of edge are given slack and hang in layers.
- **Stems:** lean in under the high holds.
- **Tried and dropped, in order:**
  - Weight from narrow holds read as laundry.
  - Full-width held lines read as a towel on drying bars.
  - A stiff, light ribbon with slack buckled into a washboard.
  - Weight with dips read as sheets over posts.
  - Pure tension from point holds made tent peaks.

**01 Folded / Flared: one spiral sheet, grown**
- **Body:** a single sheet wound 1.25–1.55 turns round its centre, so
  its layers nest.
  - Tall and upright inside (2.6–3.0 m), flaring outside (1.2–1.55 m).
  - It twists as it rises (0.4–0.8 rad), one way.
- **Growth:** its rim grows 24–36% faster along its length than the body
  it is attached to, unevenly round the spiral. It buckles into folds of
  its own choosing, its layers kept apart by self-contact.
- **Settling:** weightless, its body held by a memory of its laid form.
- **Tried first:** with weight, it collapsed.

## Geometry, or the shader?

- **Geometry (judge in Clay and Silhouette):** these are opaque and
  depth-tested, so they show the forms as they are. Problems found there:
  - in 28 and 28A: disconnected sheets, intersecting frills, curtains
    from the heightfield, polygonal rims
  - in 28B: the ground cut's serration, now hidden
- **Transparency (Material only):** films are transparent, double-sided
  and write no depth. Layers overlapping inside one mesh blend in
  triangle order, not by depth, so some layering looks wrong from some
  views. This is not the geometry.
- **Normals:**
  - Sheets get area-weighted vertex normals; the shell gets its field's
    gradient.
  - Triangle winding agrees with the normals on at least 99.8% of
    triangles (measured), so Clay's facing is right.
- **Shader:**
  - The film's edge glow follows `aEdge`.
  - Its fold light uses screen-space curvature, which can sparkle on
    coarse meshes.
  - On 04's shells (two faces each), alpha is lowered and rim glow kept
    mild. Otherwise the rims overexposed into bright rings.

## Checked

- **Seeds 28, 7 and 101:**
  - no NaN; 0.4–1.7 s a colony
  - each keeps its tendency, within Study 28's placements
- **Frame time, the board in Material:** 8.3 ms mean, p95 9.1 ms
  (207,000 triangles, 15 draw calls).
- **Study 28 and the scatter's blooms:** unchanged (0 differences in
  6.8 million values). `traceForms.js`, `formMaterial.js` and 28A's
  `morphologyRefined.js` were not edited in this pass.
- **Pages:**
  - `/study/28`: the same panel, its openings still cut by the material.
  - `/study/28a`: offers 28 and 28A.
  - No console errors on either.
- **Lint and build:** no new warnings; the build passes.

## For review

- **01:** its inner surface keeps a faint lumpiness from the seeded
  perturbation, and its ruffles are still fairly even in number.
- **02:** from above, it can read as a bow or clover.
- **03:** its high holds come to points, and in tension it can read as
  tensile architecture. Its slack stretches are subtle.
- **04:** bulkier than the reference's thin lattice; the hoods' rims
  are rounded only slightly.
- **Generation:** growing all four takes about 4 s on the main thread,
  so the page pauses on a new seed or version.
