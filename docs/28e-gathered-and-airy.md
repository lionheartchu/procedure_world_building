# 28E · Gathered and Airy

*The range simplified to three: 01, 02 and 04. 03 is set aside; it kept
drifting toward tents and tensile architecture.*

> **Status, 14 November 2026: third pass, for visual review.** Local;
> not committed or deployed. 04 is 28B's, unchanged. Earlier studies, the
> Habitat and the lifecycle are unchanged.

| | |
|---|---|
| **Route** | `/study/28e` (`?seed=`). **Version** switches 28C, 28D and 28E; **Angle → Ref** frames one colony low and to one side |
| **Grammar** | `lib/morphologyAiry.js` |
| **02's reference** | Daniel Wurtzel's *Magic Carpet* (`docs/references/Magic Carpet.mov`), in concept only |
| **Placement** | 28E's colonies stand in places of their own: 02 in the middle, with room |

![01 and 02 at seed 28 from the Ref camera, Material and Clay](images/28e-ref.jpg)

![01 at seeds 28, 7 and 101: Ref in Material, then front, side, ¾ and top in clay](images/28e-01-seeds.jpg)

![02 at seeds 28, 7 and 101: Ref in Material, then front, side, ¾ and top in clay](images/28e-02-seeds.jpg)

![The board at seed 28: Material, Clay, Silhouette](images/28e-board.jpg)

## The passes so far

**First pass: regular and smooth.**
- **Few bodies:** 01 had 3 layers; 02 had one sheet and 2–3 branches.
- **Variation at one or two scales:** each body was driven by a few
  low-frequency controls.
- **Small scales smoothed away:** on purpose, to get rid of crumpling.
  This also removed what makes the Habitat's membranes rich: the M3L
  flutes, ruffled rim and gathering.

**Second pass** (below): richer, with two new problems.
- **01 radiated:** members stood in rings, each facing straight out, so
  from above it read as a starburst.
- **02 broke up:** its branches were separate sheets attached at an
  edge, with high-frequency ruffles. From above it read as fragments.

![The second pass, for comparison](images/28e-before.jpg)

## 01 Folded / Flared: a whorl of the Habitat's membranes

- **Members:** 18–28, each grown by the Habitat's own frill builder
  (`buildBlooms`) with rounded, broad crests.
- **Living folds:** each member carries the M3L living membrane's folds,
  baked into its geometry (the same rule as formMaterial's `LIVING`
  block):
  - flutes up the sheet, unevenly spaced, turning as they rise
  - a ruffled rim with lobes over the flutes
  - gathering
- **The whorl:** the members follow one loosening spiral.
  - Each is a little further round, by an uneven step (38–62°), and a
    little further out, from 0.15 m to 1.6 m.
  - Each faces partly along the spiral rather than straight out:
    15–30° inside, 45–70° outside.
  - Every member twists the same way.
  - The result is layer over layer, turning as it opens out: irregular,
    not radial.
- **Gathering by side:** how far each is gathered depends on the side it
  faces, as if a visitor stood there.
- **Contact:** the members are solved together for contact.

## 02 Unfurled / Open: one length of silk, flung, parting into lanes

After *Magic Carpet* and a dancer's long silk sleeves, in concept only.
- **One continuous cloth:** 11–14 m along a large spiral arc (turning
  130–210°), rising from its root, rising and falling, lifting at its end.
- **Its motion is in its shape:**
  - It twists gently and continuously (1–2 turns over its length), not
    in a few hard flips.
  - Its cross-section curls round a part tube that opens and closes
    again (30°–240°): it holds air, so it has volume, not a flat slice.
  - A wave runs along it, growing toward its end, its crests closer
    there, as a flicked cloth's are.
  - Its edges vary through the large motion, not through small wobbles.
- **Branches are the same cloth:** it parts lengthwise into 3–4 lanes.
  - The widest runs on to the end; the others part from it, and one may
    part again from its neighbour.
  - Until a lane parts it is the cloth itself, the same surface. After,
    it drifts away (0.8–2.2 m), turns its own way about its length, and
    thins to its tip.
  - So every branch grows out of the central piece, with no seam and no
    break. A lane's sides are edges only where it has parted.
- **Construction:** purely constructed, no settling (about 10 ms a
  colony).

## Checked

- **Seeds 28, 7 and 101:**
  - no NaN
  - 01 in 0.8–1.0 s, 02 in about 10 ms
  - each keeps its character
- **Frame time, the board in Material:** 8.3 ms mean, p95 9.1 ms
  (215,000 triangles).
- **Study 28 and the scatter's blooms:** unchanged (0 differences in 6.8
  million values).
- **Lint and build:** no new warnings; the build passes.

## For review

- **01:** the tallest member or two can stand up as a single fin above
  the whorl.
- **02:**
  - At some seeds a narrow lane thins to a sharp sliver as it parts.
  - It reaches 3–4 m high where a lane lifts.
