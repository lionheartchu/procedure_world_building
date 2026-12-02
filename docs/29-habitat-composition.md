# 29 · 28E in the Habitat: a Composition Study (M3T)

*28E's 01, 02 and 04 introduced into M3S as tendencies some colonies take,
seen from the ground, from medium distance and from above.*

> **Status, 14 November 2026: first visual composition test, for
> feedback.** Local; not committed or deployed. M3S (`/habitat`, the
> featured space) and every earlier study are unchanged; M3T is a separate
> space.

| | |
|---|---|
| **Route** | `/habitat/m3t` |
| **Space** | `SPACES.m3t` in `lib/habitat.js`: M3S with `tendencies: true` |
| **Composition** | `lib/habitatComposition.js` (`composeTendencies`, called by `composeSpace` for D-type spaces) |
| **Simulation** | M3S's exactly: the same world, colonies, residents, lifecycles, ages, air and arrival |

Each image pairs M3S (left) with M3T (right) from the same camera.

![Ground level, eye height 0.5: the arrival; colony 0; beside a silk; colony 9's heap](images/29-ground.jpg)

![Medium distance, about 2.4 m up: over the arrival's shallows; colony 8 toward colony 0](images/29-medium.jpg)

![Elevated: 7 m over the arrival; 8 m over colony 0; 14 m over the slab](images/29-elevated.jpg)

## What joins the lifecycle, and what does not

| | Takes part now | Needs more work to take part |
|---|---|---|
| **01: membrane scale** | A whorl colony's own membranes, its residents among them, take the whorl members' frill shape (broad rounded crests, one hand of twist, flared). They are the lifecycle's residents as before: they live, notice, gather, release films, lie down and leave contours, with the M3L/M3C living folds. New residents copy the first one's description, so they inherit the shape too. The simulation reads no shape | — |
| **01: the whorl** | The anchor stays the colony's anchor (its tissue, sheathed tendril, air and place in the lifecycle). It is drawn as the whorl's first layer: rounder, two crests, narrower | **The members are static.** They are placed once, their living folds baked in, and solved for contact. They do not breathe, notice or gather, hold no matter, and release nothing. **The lifecycle does not know they are there:** a new resident can form among them, since its claims know only the scatter's membranes. Successors also form where the matter is, not along the scroll, so over a long visit a colony's living layer drifts off the whorl's order. To change that: claims for the members, a placement rule in `form()` that continues the scroll, and per-member living uniforms for the static layer |
| **02: silk** | — | **Placement only.** Flung downwind (the air's mean current) from a colony toward the next one that way, over open ground or shallows. It holds no matter, carries nothing and does not move. To take part, it would need a role: a path the films' passage follows, or matter it gathers. Its wave could also be animated in the vertex shader, but that would be visual animation, not ecology |
| **04: accreted cells** | — | **Placed from the record at arrival:** an old colony's heap, read as the place where its matter has settled thickest. Static after that. To take part, it would need re-meshing as residue accrues (the surface nets are about 0.7 s a body, too slow to run each step) |

## The composition, by rule

- **01:** colonies at least 0.73 mature: 0 (the oldest), 1 and 4 (the
  colony met on arrival).
  - **The scroll:** the members follow one logarithmic scroll of about 1–1.35
    turns out from the anchor, opening on the side the colony leans. They
    are evenly spaced along it, so they crowd and overlap near the anchor
    and loosen outward.
  - **Size:** 8–16 members by maturity, fewer where the colony's own
    membranes stand (11, 5 and 4 kept). None stands taller than the anchor.
  - **Gathering:** members facing into the prevailing current are drawn
    down and in.
  - **Contact:** the members are solved against each other and the anchor,
    which is held still. Contact moves them very little: a mean of 3 mm, at
    most 12 cm.
- **02:** at most two silks.
  - **Between:** pairs of colonies 7–14 m apart, the second within 43° of
    downwind of the first, with no other colony near the course. A whorl
    colony does not fling one.
  - **This world:** 3→4 and 5→8.
  - **Shape:** each roots at its colony's edge and reaches 70% of the way.
    It is lower and narrower than 28E's: it peaks at 2.0–2.2 m, below the
    anchors' crests.
- **04:** colonies at least 300 s old that are not whorls, with a heap; the
  two largest heaps, at colonies 9 and 10. Each is 28B's porous shell at 0.6
  scale, drawn over the heap.
- **Looks:** all three are drawn in the residents' membrane film.
  - The whorls are in C's quieter canopy look: at full gain their
    overlapping layers stacked to white.
  - The cells are quieter still: at full gain they read as foam.

## Passes during the test

- **The anchor narrowed to one crest** stood up as a sharp fin. It is now
  two rounded crests at 0.8 of its height across.
- **Members evenly spaced by angle** over two or more turns stood in rings:
  a crown from the side, a starburst from above. They now follow one scroll,
  spaced along its length.
- **The whorl at full gain, scaled from colony 0's tall anchor** (members
  to about 3.4 m) read as a white burst, the most monumental thing in the
  world. It is now capped at the anchor's height and drawn quieter.

## Checked

- **Composition:** no NaN. It adds about 3.8 s to loading: the whorls about
  2.2 s, the cells about 0.7 s each, the silks about 20 ms each.
- **Frame time, the same poses as M3S** (on this machine, capped at 120
  Hz):

  | | M3T | M3S |
  |---|---|---|
  | **Arrival** | 8.3 ms mean (p95 8.7) | 8.4 ms (p95 9.2) |
  | **Elevated** | 9.7 ms (p95 16.7) | 9.2 ms (p95 16.5) |

  M3T draws about 0.3 M more triangles (2.73 M against 2.43 M), two thirds
  of them the cells.
- **28E unchanged:** `lib/morphologyAiry.js` only gained exports and
  opt-in silk options (lift, end lift, root at origin). 28E's outputs are
  unchanged at seeds 28, 7 and 101: 6.7 million values, the same hash.
- **Lint and build:** no new warnings; the build passes.
- **Not checked:**
  - **The residents' behaviour over a long visit:** whether the kin shape
    reads well while they gather and lie down.
  - **The encounter and noticing with shaped residents:** not exercised.
  - **Walking into a whorl or a silk:** whether the visitor meets them as
    forms. They are passed to the presence, but this was not walked.

## For feedback

- **01:**
  - At ground level the whorl now reads as layers turning out of the
    colony.
  - From above it is still spiky, as 28E's own whorl is.
  - Colony 4's is slight (4 members); colony 0's is the strongest.
- **02:**
  - From the side and from above, the silks give the world one direction:
    both are flung the same way, by the current, linking colonies over the
    shallows.
  - Close by, a lane lifting overhead is large in view: 3→4 at the arrival,
    5→8 from beside it.
- **04:**
  - From above the cells read as porous, holding the heap.
  - From the ground they are close to soap bubbles.
