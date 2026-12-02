# 28A · Morphology Refinement

*Study 28's four colonies, refined by changing the grammar's rules rather
than by placing anything by hand. One page shows both, from the same seed
and camera.*

> **Status, 13 November 2026: geometry pass, for visual review before
> materials.** Local; not committed or deployed. Study 28, the Habitat,
> M3S, the lifecycle and the ledger are unchanged. No material changed.

| | |
|---|---|
| **Route** | `/study/28a` (`?seed=` sets the shared seed) |
| **Generator** | `lib/morphologyRefined.js` (Study 28's `lib/morphology.js` untouched) |
| **Page** | `MorphologyStudy.jsx`, shared with Study 28. On `/study/28a` only: **Version** switches between 28 and 28A on the same seed and camera; **Angle** shows one colony from the front, side, ¾ and above |

![Each colony up close in clay at seed 28, Study 28 on the left and 28A on the right: 01 folded, 02 open, 03 draped, 04 porous](images/28a-before-after.jpg)

![The board at seed 28 from the same camera: Material above, Clay below; Study 28 on the left, 28A on the right](images/28a-board.jpg)

![The row seen level, as silhouettes: Study 28 above, 28A below](images/28a-silhouettes.jpg)

![28A in clay, each colony from the front, side, ¾ and above (rows 01–04)](images/28a-angles.jpg)

## Shared causes

Each fix is an opt-in to the frill builder (`buildBlooms`), off unless a
frill's `shape` asks for it.

| Seen in 28 | Cause in the grammar | 28A |
|---|---|---|
| Spiky lobes | Between several crests, each crest's profile reached only 0.3–0.62 of their spacing, and it met the low web between them at a corner (exponent 0.75) | `lobe`, `round`: broader profiles that meet their neighbours tangentially |
| Creases, abrupt intersections | Curl and twist came from whichever crest was highest at that column, so they jumped where one took over; each crest twisted a random way | `blend`: curl and twist weighted between crests as the soft maximum weighs them. `hand`: one twist direction per frill |
| Triangular tips | Ends tapered along a straight ramp to a quarter of the height | `endRound`: ends rounded down to the ground |
| Repetitive edge undulation | Pleats one sine; membrane outlines with a 5.3 / 4.1 m⁻¹ sine; hems scalloped by two sines | `warp`: pleats unevenly spaced and deep. Outlines get noise at two low frequencies (0.55, 1.3 m⁻¹). Scallops removed |

## By colony

**01 Folded / Flared**
- **Cause:**
  - Seven frills stood independently at evenly spaced outward bearings, a star from above.
  - The inner ring stood at r 0.1 and cupped toward the centre (cup −0.9). It closed into a narrow tube that, with two rib tendrils, read as an upright column.
- **Rule, `gathered`:** three frills nested round one centre (radii 0.3, 0.64, 0.96).
  - Each curves round the centre (`arc`: 235–275°, 205–240°, 170–205°), so its columns grow outward from it.
  - Each is turned 105–150° from the last, so the openings never line up.
  - The inner frill is tallest and most upright; the outer ones flare.
  - Pleats sit at shared bearings round the centre (`valleys`: 6–8, deepening outward), so the three layers fold together.
  - One rib runs up the inner frill.

**02 Unfurled / Open**
- **Cause:** six frills (two from each of three centres) leaned away at ±0.8–1.3 rad and crossed. Each had two or three narrow crests curling 60–85°.
- **Rule, `spine`:** three centres along a gently bending spine, one frill each on alternate sides, so none crosses.
  - Each frill has one broad crest off-centre, reaching most of the frill's width on both sides, with its ends rounded.
  - Each is wider than it is long (2.8–3.3 × 2.2–2.8 m) and rises at only 32–44°.
  - The curl is spread along the rim rather than gathered at the crest.
  - Its reaches continue the spine.

**03 Draped / Bridging** (the largest change)
- **Cause:**
  - Four narrow upright frills (posts) stood at near-equal heights on an even arc.
  - The membrane was pinned on a small disc at the top of each, giving mushroom caps.
  - A capsule outline made a rectangle, and a uniform scalloped skirt made a curtain.
- **Rule, `path`:** five anchors along a meandering path at unequal steps (1.35–2.15 m).
  - **Heights, one gesture:** up from the ground to an off-centre peak (2.1–2.55 m) and back down. The ends lie on the ground; sometimes one is held a little off it as a hanging lip.
  - **Attachments:** each raised anchor holds the membrane over a broad, tilted elliptical attachment.
  - **Stems:**
    - Each raised anchor stands on a stem of the same film.
    - The stem leans, its foot 14–38% of its height out to one side.
    - It is waisted, flaring into the ground and into the membrane's underside.
    - Sometimes a second, thinner stem joins it.
    - A vein runs up each stem, rooting at its foot and continuing under the attachment.
  - **The body:**
    - A tongue of membrane comes down to the ground off the path.
    - Spans differ in width and the weight is uneven (±45%).
    - The edge hangs in places and lifts in others, and hangs less where the body is high.
    - Gathers fall from every attachment, summed so there is no seam between them.
- **Tried and dropped:**
  - Ridges of membrane from each anchor to the ground read as a tent with guy-lines.
  - A wider body hung to the ground at its edges and read as hills.

**04 Porous / Accreted**
- **Cause:**
  - Openings were spheres drawn from one size range, cut by the material rather than the geometry.
  - Domes were pinned with hard rims.
  - The free edge, as heavy as the body, drooped into a rounded rim, which the openings' lit lip then traced thickly.
  - Hood lobes grew from the ground beside the body.
- **Rule, `cluster`:**
  - Soft elliptical domes: held fully over the middle and softly out past the rim.
  - The edge carries 35% of the body's weight and lifts into a thin lip between 4–7 feet of different widths.
  - **Openings cut in the geometry**, where the sheet is most stretched:
    - sizes log-normal (median 0.17 m, 0.08–0.5 m)
    - elongated along the stretch, up to about ×2
    - outlines lobed by two harmonics
    - merging where they meet (a smooth minimum), with slightly raised rims
  - Tissue an opening cuts loose falls away.
  - Hoods grow from the membrane's own surface, kept low (0.45–0.7 m), each with one small opening of its own.

## Shared code

- **`buildBlooms` opt-ins:** `lobe`, `round`, `blend`, `warp`, `arc`, `valleys`, `hand`, `endRound`.
  - Without them, output is identical.
  - Study 28's colonies were rebuilt at seeds 28, 7 and 101 with the Study 28 builder and the current one: 5,926,190 values matched.
  - Scatter blooms without a `shape` were rebuilt with the committed builder and the current one: 905,785 values matched.
- **Cutting (`clipByField`, `dropIslands`)** stays in `morphologyRefined.js`. A cut rim gets aEdge 0, so the film's existing edge glow lights it as a thin line.
- **Materials:** 28A uses the Habitat's M3S look, as Study 28 does, without `holes`.

## Checked

- **Seeds 28, 7 and 101:** no NaN positions, 2–150 ms a colony. Each colony keeps its tendency and stays within Study 28's placements.
- **`/study/28` unchanged:** the same panel, its openings still cut by the material.
- **`/habitat`:** arrives with no console errors.
- **Lint and build:** no errors, no new warnings; the build passes.
- **Not measured:** frame time.

## For review

- **01:** seen level, its rim is fairly even, so the silhouette is flat-topped. The rib up the inner frill shows as a thin vertical line in clay.
- **02:** from some angles, a frill's low end still narrows toward a soft point.
- **03 at seed 7:** the tallest part still hangs heavily on its far side, close to a cloth over a pole.
- **04:** the hoods are now small. The membrane's openings cut only the membrane, since through the hoods' rims they left bites.
