# 28 · Morphology Range

*Four colony tendencies grown by one generator, side by side. After the
[Morphology Range Study](references/Residual%20Ecology_%20Morphology%20Range%20Study.png)
reference board.*

> **Status, 11 November 2026: exploration, for visual review.** Local; not
> committed or deployed. The Habitat, M3S, the lifecycle and the ledger
> are unchanged.

| | |
|---|---|
| **Route** | `/study/28` (`?seed=` sets the shared seed) |
| **Generator** | `lib/morphology.js` |
| **Page** | `MorphologyStudy.jsx` |

![The four colonies on the board, in the Habitat's materials: 01 folded and flared, 02 unfurled and open, 03 draped between stalks, 04 a fused porous body](images/28-morphology-board.jpg)

![The four in a row, seen level: clay at seed 28, then silhouettes at seeds 28, 7 and 101](images/28-morphology-silhouettes.jpg)

## One grammar

A colony is grown from the organs the scatter already grows, described
by a genome instead of by the terrain:

1. **Growth centres:** how many, how far apart, and in what arrangement
   (point, line, arc, cluster).
2. **Frills from each centre:** the existing membrane builder
   (`buildBlooms`). Each frill is a meandering base line with columns
   rising from it. The genome sets:
   - the angle its columns rise at, and their length and width
   - how far the base line folds, and how often
   - how far the rim curls
   - whether the base cups toward or away from its centre
   - how much it fans
3. **Tendrils:** M3S's tendrils, unchanged: ribs up the tallest frills and
   past their lips, and reaches from the outermost centres.
4. **A connective membrane (the one new organ):** attached over a small
   area at each support and otherwise free.
   - It settles under its own weight against its tension (a membrane
     relaxed by successive over-relaxation), resting on the ground where it
     reaches it.
   - Afterwards its edge may hang, gathers may radiate from the
     attachments, or the edge may come down to the ground at a few feet.
5. **Cavities:** rounded openings where the fused membrane is stretched
   most. They are cut as spheres, so one opening passes through every
   sheet it meets.

**One rule decides draped or fused.** Where the attachments are small
beside the distance between centres, the membrane sags between them and
hangs: draped. Where they overlap, it holds up between them and fuses into
one body: accreted.

## What differs

The study's **Genome** table shows every parameter; these are the ones
that make the difference.

| | 01 Folded / Flared | 02 Unfurled / Open | 03 Draped / Bridging | 04 Porous / Accreted |
|---|---|---|---|---|
| **Centres** | 1 | 3 in a line, 1.5 apart | 4 on an arc, 1.95 apart | 7 clustered, 1.0 apart |
| **Frills** | 7, in two nested rings | 6 broad sheets | 4 narrow stalks | 3 hoods at the rim |
| **Rise** | 80–88° | 42–56° | 80–86° | 62–72° |
| **Length × width** | 1.9–3.3 × 1.0–1.8 | 2.8–3.6 × 2.3–3.0 | 1.9–2.5 × 0.65–0.9 | 0.9–1.25 × 0.9–1.2 |
| **Fold amplitude · frequency** | ×2.2 · ×2.2 | ×0.45 · ×0.6 | ×0.9 · ×1.4 | ×0.9 · ×1.7 |
| **Curl at the rim** | 60–95° | 60–85° | 10–24° | 95–125° |
| **Base cup** | −0.9 (wraps the centre) | +0.12 | +0.85 | +0.3 |
| **Connective membrane** | none | none | hanging: attachment 0.26, sag 0.55, edge 0.4 | fused: attachment 0.5, sag 0.45, 6 feet |
| **Cavities** | — | — | — | porosity 0.9 |

Fold amplitude and frequency are relative to the scatter's own frills
(×1).

## How it relates to the colony system

- **The same builders and materials:**
  - frills from `buildBlooms`
  - tendrils with their sheaths and teardrop bulbs from M3S
  - films and structure in the Habitat's materials and M3S's look
- **Shared code, opt-in only:**
  - `buildBlooms` takes an optional per-instance `shape` (plus `fold` and
    `pleat`). Without it, output is identical: the same blooms built with
    the committed and the current builder matched on all 38,886 vertex
    values, with M3S's sheaths and without.
  - `buildBridgework` is exported.
  - The form material has an opt-in `holes`: openings and outlines cut by
    the geometry's own signed distance, with a lit rim.
- **The connective membrane is new,** and only here. It is a candidate for
  the colonies' shared tissue later; nothing in the Habitat grows one.
- **Static colonies.** Nothing from the lifecycle runs. The only motion is
  the membranes' ambient sway and the tendrils' drift.

## The page

- **Layouts:** the **board** (as the reference's 2 × 2, from above at an
  angle) and the **row** (side by side, seen level through a long lens, for
  silhouettes).
- **Render:** **Material** (the Habitat's), **Clay**, **Silhouette**.
- **Views:** all four, or one up close; drag to orbit, scroll to zoom.
- **Seed:** shared by all four (**New seed** for a random one).
- **Genome:** the table of every parameter, and what this seed grew.

## Checked

- **Seeds 28, 7 and 101:** each colony keeps its tendency; no NaN
  positions.
- **Placements:** set from the colonies' measured extents over ten seeds,
  so none overlaps in either layout.
- **Frame time, the board in Material:** 8.3 ms mean, p95 9.9 ms
  (133,000 triangles, 16 draw calls).
- **Generation:** 10–90 ms a colony.
- **`/habitat` (M3S) unchanged:** no `HOLES` compiled, no console errors.
- **Lint and build:** no errors; the build passes.

## For review

- **03's stalks:** in clay they still read a little like posts.
- **04's openings:** they lie mostly on its upper surfaces, so its level
  silhouette is low hummocks and arches, not holes.
- **02's sheets:** their ends still come to points (frills taper there),
  less smooth than the reference's spans.
- **Seeds:** varying the seed varies the detail; the number of centres and
  frills is fixed by each genome.
