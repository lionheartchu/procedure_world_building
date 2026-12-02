# 34 · Hierarchy: arrival, breathing room, quieter distance

*A restrained refinement of M5. Its density had made the view busy: many translucent membranes overlapped in
one field, every colony competed, and bright edges piled up. M5R keeps M5's scale, pockets and palette. It
separates the first pocket's larger bodies, arrives outside a colony and sees it obliquely, and lets distance
quiet the membranes without thinning them.*

> **Status, 17 November 2026: refinement, for review.** Local; not committed or deployed. M5 is unchanged,
> for comparison.

| | |
|---|---|
| **M5R** | `/habitat/m5r`: M5's world, pockets and `open5` palette, with the changes below |
| **Compare** | `/habitat/m5` (as before); `/habitat/m5r?look=open5` (M5R's composition without the quieter distance) |

## What changed

**Breathing room in the first pocket.**
- 5 steps about 1.1 m east, away from 4's whorl: 5.1 m apart now, where they had stood closer (4.2 m) than
  their radii (4.8).
- 7 moves about 3 m north-east, along the peninsula.
- 02 is still aimed along where the cue has passed before arrival, but not across another colony's body
  or within 1.5 m of its edge (`aim02Clear`, `aimAlongPassage`'s `avoid`).
  - In M5 the second 02 ran east from 5, arching over 7's residents.
  - It now reaches north from the pocket's shore, out over the shallows toward the northern arches.
  - The pocket's three larger bodies (4's whorl, 5 and 02, 7) stand apart.

**Arrival.** M5's arrival stood 2.5 m from 4's residents, inside their noticing (3.2 m), facing the whorl
head on. M5R's was chosen by a search over the slab, then by eye. The search required:
- at least 4 m from every standing resident and outside every colony;
- the nearest colony at 5–8.5 m, set 15–33° off the line of sight;
- its anchor seen three-quarter on;
- little else overlapping it on screen;
- another pocket beyond.

The chosen place is east of the first pocket, looking west:
- 7 to the left, three-quarter on, about 6.5 m;
- open ground in the middle;
- the pocket's 4, 5 and 02 in the middle distance (12–16 m), then the far range.

It is foreground, midground and background, with room between.

![M5's first view (top) and M5R's (bottom)](images/34-first.jpg)

**Quieter distance (`open5r`: `open5`'s palette, and `farQuiet` on every membrane).** From 7 m to 22 m, a
sheet's film shading changes, and nothing else does:
- **bright lines** (free edges, lips, glints, folds, pulses) fall away by three quarters;
- **broad rim light** by half that;
- **light added where sheets overlap** by half that;
- **tones** draw a quarter of the way together, toward the sheet's own even colour;
- **body** fills a little (alpha +0.12 × its presence).

So a distant membrane keeps its silhouette, its broad light-to-rim gradient and its fullness, while its
sparkle and outline recede. Nearby colonies are untouched, within 7 m. Opacity is not lowered: the body is a
little fuller where the lines fall away, so distant forms do not turn ghostly. Accents, cue and the warm
exchange are applied after this and are largely unchanged.

![The same views without (left) and with (right) the quieter distance: arrival; toward B; toward N; 4 from 5 m](images/34-quiet.jpg)

![The arrival's middle distance, without (top) and with (bottom)](images/34-quiet-zoom.jpg)

## Measured

**Bright edges:** the share of the frame (its middle band) that is both bright (lightness over 0.75) and on
a sharp edge.

| view | without | with |
|---|---|---|
| first view, M5 → M5R | 2.57% | 1.47% |
| M5R arrival, quieter distance off → on | 2.00% | 1.46% |
| toward B (all distant) | 0.83% | 0.60% |
| toward N | 1.56% | 1.44% |
| 4 from 5 m (mostly near) | 1.31% | 1.15% |

The first view has about 40% fewer bright edges than M5's. About half comes from the composition (the new
arrival, 2.57 → 2.00) and half from the quieter distance (2.00 → 1.46). Near views change little, as
intended.

## Checked

- **Composition.** Every move placed: 5 and 7 nudged 0.75 m each to fit their ground. The arrival lands
  where it was set.
  - Found on the way: `arriveAt` clamped every authored arrival to the first-person bound of the 26 m
    worlds (±11.0 m). It now takes the space's own bound when it has one.
  - Earlier arrivals all lie within ±11 m and are unchanged.
- **Simulation.** It runs with the moved colonies; ledgers hold. 15 alive at arrival, 2 at five minutes, 6
  new residents: as M5. Its rules are unchanged; the decline is for the lifecycle phase.
- **Performance.** Median frame at the arrival 9.4 ms (95th percentile 11.9); M5's was 9.9.
- **Lint and build:** no new warnings. The shading change is opt-in (`farQuiet`): without it the film
  material computes as before.
- **Not examined:**
  - every pocket on foot;
  - the quieter distance on 04C′'s transmission and the Core close up;
  - the strands (`tension`), which are not quieted with distance.

## Still open

- 02's new heading follows from avoiding the other colonies. It now leads toward the northern arches, not
  toward B. That is a different pull from M5's, and worth a look on foot.
- The whorls are the busiest bodies near or far (many overlapping members). Quieting them further would be a
  change to their look, left for review.
