# 35 · Embodied hierarchy

*A restrained refinement of M5R. Its quieting of distance began too close and applied to every membrane
alike, so the first readable pocket read as background and its bodies lost material presence (ghost-like,
jelly-like). Some of the walking range felt empty. M5R2 keeps M5R's composition, scale, arrival and palette.
It quiets later and selectively, gives membranes presence from their own structure, and adds small ground
cues, not forms.*

> **Status, 17 November 2026: refinement, for review.** Local; not committed or deployed. M5R is unchanged,
> for comparison. Lifecycle, exchange and Core are untouched.

| | |
|---|---|
| **M5R2** | `/habitat/m5r2`: M5R's world, pockets, arrival and `open5` palette, with the changes below |
| **Compare** | `/habitat/m5r` |

## 1 · Quieting: later and selective

**Later.** The band runs from 14 m to 34 m, not 7 m to 22 m, and is a little lighter: lines 0.65 (was
0.75), body +0.1. From the arrival the first pocket stands at 12–16 m, at the band's start.

**Selective.**
- **The pocket attended to is spared** (`focus`, `FocusDriver` in `Habitat.jsx`, the shared `FAR_FOCUS`
  uniform).
  - Pockets are the colonies within 8.5 m of one another.
  - The one attended to is the pocket whose nearest colony's edge is nearest the visitor.
  - Its members, out to its extent and 2 m beyond, are spared 85% of the quieting.
  - Walking from one pocket to the next hands the attention over in about a second.
- **The large forms are landmarks** (whorls, 02, 04C′, `landmarkFar`). They quiet only at 1.3 times the
  distance (18–44 m), so they keep presence across the pockets, as the pull between them.
- **Secondary and background membranes** (other pockets' blooms, residents and footings) quiet with
  distance as before, only later.

## 2 · Presence from structure, not opacity (`embody`)

Each membrane is fuller where it is held. No global opacity or brightness change.
- **At its root:** within about 0.22 units of its foot (alpha +0.14 there).
- **Where it folds:** a doubled sheet is denser (+0.16, by its own curvature).
- **Where the form made it thick:** +0.06 by its thickness.

Where it is denser, it shows more of its own pale, milky tint and less of what lies behind.

**The first attempt was wrong, and was corrected.** It also deepened the tone and lowered the sheet's own
light at roots and folds. Against the pale ground a dimmer sheet read as thinner: the near whorl looked more
ghostly, not less (top M5R, bottom the first attempt).

![The first attempt (bottom) beside M5R (top): dimmer read as thinner](images/35-first-attempt.jpg)

## 3 · Small ground cues (`residue.outskirts`)

The stray residue (small strands of plates and grains, in the residue layer's own grammar) is placed by its
own rule: in the tide band where the history's record is thick. In M5R that put its 14 strands mostly on far
shores and the colonies' old places.

M5R2 keeps that, at up to 20. It adds a second place for it:
- **Where:** the dry ground around each colony, 1.2–6 m beyond its edge, as far as its films reach when they
  settle. There the record need not be thick.
- **How many:** up to 32, at most 3 around any one colony, 1.6 m apart, a little larger than the shore's.

The world now has 52 strands: around every pocket, and five within 6 m of the arrival. All are low-lying;
no form was added.

## Seen and measured

![M5R (left) and M5R2 (right): arrival; inside the first pocket; the ground](images/35-compare.jpg)

![M5R (left) and M5R2 (right): 4 from 5 m; toward N; and in M5R2, walking north, and the ground near the arrival](images/35-compare-2.jpg)

- **The first pocket (arrival, 12–16 m):** its whorl, 02 and anchors have their body and edges back. They
  are fuller and milkier at their roots and folds, not just brighter.
- **Near bodies (4 from 5 m):** fuller at their roots, as present as in M5R or more; no longer dimmer.
- **Landmarks across pockets:** 04C′ toward N now reads as a body, not a ghost.
- **Ground:** strands of plates and grains lie around the pockets, a trail of remains toward a colony from
  inside the first pocket. Subtle: they enrich walking, they do not show from far off.

**Bright edges, and membrane coverage.** Bright edges are the share of the frame's middle band that is
bright and on a sharp edge; coverage is the share brighter than 0.68.

| view | M5R | M5R2 |
|---|---|---|
| arrival | 1.53%, 29.4% | 2.27%, 31.1% |
| inside the first pocket | 1.85%, 27.8% | 2.42%, 29.2% |
| toward B | 0.62%, 12.5% | 0.90%, 13.6% |
| toward N | 1.41%, 28.8% | 1.62%, 29.7% |
| 4 from 5 m | 1.20%, 18.8% | 1.53%, 17.7% |

Bright edges are up about half at the arrival, almost all of it in the first pocket, where they were asked
back. They remain below M5's first view (2.57%). The overlap M5R removed is not back: the composition is
unchanged.

## Checked

- **Unchanged elsewhere.** M5R and the other spaces draw as before.
  - The focus uniform reads 0 without a FocusDriver, and returns to 0 when one unmounts.
  - The stray residue without `outskirts` is placed exactly as before.
  - `embody` is opt-in.
- **Simulation:** unchanged rules; ledgers hold.
- **Performance:** median frame at the arrival 9.2 ms (95th percentile 10.9); M5R's was 9.4.
- **Lint and build:** no new warnings.
- **Not examined:**
  - the focus handing over while walking between pockets (only seen at fixed places);
  - 04C′'s transmission and the Core close up;
  - strands (`tension`), which are neither quieted nor embodied.

## Still open

- The whorls remain the busiest bodies when near: their many members each carry root and fold density.
- The ground cues are placed by rule, not by events: they are remains, not exchange. Real signs of exchange
  are still Study 32's, and still rare while the world winds down.
