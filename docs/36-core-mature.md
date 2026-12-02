# 36 · The Core, mature

*A first procedural study of the mature Core: a generator, its own cast-glass material, a standalone study page,
and one representative Core placed in a preview of M5R2. Visual and generative only. Its history is synthetic
and its placement a test.*

> **Status, 18 November 2026: study, for review.** Local; not committed or deployed. M5R2, every earlier
> space and the approved 01, 02 G5 and 04C′ forms are unchanged.

| | |
|---|---|
| **Study** | `/study/core`: one Core in the Habitat's open5 light, or as clay or a silhouette. Two constructions, seven angles (including **Walk**, from eye height). Sliders: matter, the direction history came from, how closely it kept to it, warm arrivals. Seeds |
| **Habitat** | `/habitat/m5r2c`: M5R2 with one mature Core placed for review |
| **Code** | `lib/core.js` (history, form, field, volume), `lib/coreMaterial.js`, `lib/coreWorker.js`, `CoreStudy.jsx`; in `Habitat.jsx`, `useCorePreview` and `CorePreview`, and `SPACES.m5r2c` |
| **Input** | **Synthetic**: a seeded list of arrivals (`syntheticHistory`, flagged `synthetic: true` in every result). Nothing in the simulation feeds it, and it feeds nothing |

## 36B · Grown (a second construction, in progress)

The first construction read as a compact, wrapped, heart-like lump, and the reason was its rules:
- its strata were laid on the body's surface by rule, and any stratum with nothing to hold it was lowered or
  dropped, so none could stand away;
- everything was one smoothly joined field, so strata fused along their length;
- every stratum used one template round one axis.

`lib/coreGrown.js` builds the same synthetic history differently.

**Its form:**
- a grounded, leaning **mass** (the oldest epochs, consolidated);
- the later epochs laid, in order, as continuous **ribbons** of thick glass (swept surfaces, not a field). Each
  winds round the mass on an envelope that leans with it and draws in toward the crest. Each epoch is a stretch of
  its ribbon:
  - drawn toward where that epoch's matter came from;
  - broader, rising and falling more, where more matter arrived;
  - lying on the mass where it is oldest, standing further off the younger it is.

  Matter from either side of the main direction lays its own ribbon. The larger one rises to the crest; the
  smaller is lower and more open;
- two small **laps**, half attached.

**Its material (`lib/coreGrownMaterial.js`) has three registers:**
- **ribbons:** lavender glass, nearly clear face on and saturated edge on, drawn in two commuting passes;
- **mass:** honey and champagne light, deeper layers brighter, a clear lavender skin, soft fusion traces and a
  few local inclusions;
- **surfaces:** smooth, with soft highlights.

**Where to see it:**
- `/study/core` now opens on **Held** (36G, `lib/coreLayered.js`): the older epochs layered into one grounded
  body, the newest few as thick shells lying on it and rising into the crest, free only along their upper
  edges; one glass, amber as concentrated matter within the strata. The intermediate studies (Coated, Layered,
  Unified, Swirled, Ribbons, Grown) and the first construction are kept for comparison.
- `/habitat/m5r2g` places a grown Core where M5R2C placed the first.

## Construction

The Core is built from its history, epoch by epoch, as one signed distance field. The field is meshed by the
repo's surface nets (`lib/isosurface.js`) into one closed, smooth body.

1. **History** (synthetic). Ten epochs, oldest first. Each has a time, an amount, the direction its matter
   came from, and a warmth (how much honey-toned matter it carried). The direction drifts slowly over the life.
   - `bias` sets where most of it came from;
   - `focus` sets how closely it kept to that;
   - `warmth` sets how often it came warm.
2. **How much has arrived** (`matter`, 0.3–1). A *prefix* of the same history: an earlier Core is the same
   history cut short, about 12% shorter at 0.4 (six of ten epochs). So one seed grows one family across
   stages.
3. **The bulk.** The oldest epochs (half of them in the folded construction) consolidate into three fused
   masses: a broad foot, the body and an upper body. They lie along a spine that leans toward where their
   matter came from, on a flat foot set into the ground.
4. **Every epoch lays a stratum.** Each is a broad, thick curved band (a rounded-rectangle slab, about
   4–5 times as wide as thick, its edges rounded by half its thickness). It wraps the body from the side its
   matter arrived on:
   - **Inclination:** each crosses the body on its own diagonal, within one common inclination, as layers
     laid down over one history lie roughly together. This avoids both petals and a uniform helix.
   - **Lie:** it hugs the outer surface of what is already there (probed along its sweep), lying along that
     surface's own slope (from the field's gradient). So on a dome it lies over it, not as a wall round it.
     It turns by its own slant and twist.
   - **Ends:** its older end is fused into the body; its newer end is freer, lifting and flaring a little.
     Both ends are rounded.
   - **Age:** fused strata (the bulk's own epochs) lie deep, as broad soft ridges; younger ones lie over them,
     joined less widely the newer they are.
   - **No rims:** a younger stratum is laid only as far as something holds it, and a little beyond, free. One
     with nothing to lie on at its height is lowered until it is held; failing that it is not laid.
5. **Two constructions**, the same language:
   - **Folded:** a compact folded mass, more consolidated, strata close.
   - **Sweeping:** more directional, leaning further, younger strata lifting more on the history's side.

**Sizes.** The mature Core is 2.3 m tall in the study. Mesh grid 3.2 cm: 34–45 thousand vertices. The mesh
takes about 1.1–1.6 s and the volume about 0.7 s, off the page's thread.

## Material: cast glass with its history inside

The construction also writes a history **volume** (a 3D texture, up to 96 voxels along its longest side,
bounded by the body), per voxel:
- **Age:** when the matter there formed. In the bulk, older deeper in; in a stratum, its epoch's time.
- **Domain:** irregular, never cells (no Voronoi).
  - Domain-warped noise, drawn out along each part's own growth: along the bulk's lean, along a stratum's
    sweep.
  - In the bulk it is stepped every ~17 cm of depth, its **growth shells**. In a stratum it is stepped into
    three **laminae** parallel to its faces.
  - It is shifted from part to part, so domains break where parts meet.
- **Warm matter:** honey and amber along a stratum's middle where its epoch came warm, and in a broken band and
  some deep domains of the bulk.
- **Inside.**

The material (`lib/coreMaterial.js`, drawn by `components/CoreGlass.jsx`) treats the Core as clear cast glass.
What makes glass and gems clear and brilliant is optical, not colour, so the material works from optics. From
the Core's nearest surface the view ray bends into the glass (index 1.5) and is followed through the *whole*
volume.

- **Seen through, bent.** Each frame, while the Core is in view, the scene behind it is drawn without it into a
  half-size target. Where the ray leaves the Core it bends again at the exit surface (its normal from the volume),
  and what lies that way is looked up there:
  - horizon, ground and membranes behind are seen through the Core, shifted and magnified;
  - its colours split a little at the strongest bends (dispersion, a glass's fire).
- **Turned back inside.** Past the critical angle the ray cannot leave (total internal reflection). There it
  shows the sky and the sun it meets on the way back, deepened by the glass. This is a gem's brilliance: bright
  and dark zones that move as one walks round.
- **Coloured by absorption.** Colour comes from what the glass absorbs, channel by channel (Beer–Lambert), so it
  deepens and turns with thickness, as a gem's does:
  - lavender glass absorbs red and green a little: almost clear where thin, violet where thick;
  - the old body absorbs more;
  - amber absorbs blue: champagne where thin, honey where thick.
- **Clear glass, glowing amber.** The lavender glass barely scatters. Amber scatters the sun that reaches it
  through the matter toward the sun, so it glows honey from inside, most when backlit.
- **Inner faces.** Where domains, growth shells, laminae and parts meet, the ray crosses an inner face (counted
  per crossing, not sampled). Each holds back a little, and where one faces between the sun and the eye it
  glints.
- **Surface.**
  - The sky by Fresnel, and the sun as sharp glints.
  - Polished where new; satin where old, where what is behind is seen softened (the target's mips), as in
    Mørch's acid-etched glass.

Its own light is energy-bounded and eased toward a knee. Nothing emits or moves; there is no signal and no flow.

**Two earlier materials were replaced** after review:
1. The first painted colour by age and mixed in a milky satin layer, with broad highlights. It read as lilac
   plastic: "like a big plastic heart".
2. The second was coloured by absorption and lit by scattering, but drawn by blending over the frame, so
   nothing behind it was bent. It read as soft jelly or wax rather than glass.

What made it read as glass was seeing through it with refraction, total internal reflection, and clear rather
than hazy matter.

![Material, close: three-quarter from the front, and a young stratum over the old body](images/36-glass.jpg)

**Needed for the domain value:** the history volume now stores it unwrapped, at a quarter scale. A wrapped value
made false inner faces, read as white smoke. The inside mask is now a smooth ramp (two voxels each way), so a
ray's exit normal is smooth.

## In the Habitat (M5R2C)

![The Core in M5R2: from about 5 m on the pocket's side; from about 7.5 m, toward the light; from the west (about 5.5 m); close, at about 3 m](images/36-habitat.jpg)

- **Placement (a test):** on the north shore across the shallows from the first pocket, at (0.5, −12).
  - It was chosen by sampling the slab for flat land, the ground's record of laid matter at its thickest, at
    least 3 m from any colony's edge, clear of streams, and within reach of the walk.
  - Its synthetic history comes from the pocket's side, so it leans and turns toward where the visitor comes
    from.
  - It is not on the arrival's line of sight; a turn to the right from the first pocket finds it.
- **Scale:** 1.3× (about 3 m tall), judged against the whorls' anchors and 02.
- **Grounding:** set into the ground by the lowest point under its foot.
- **Collision:** its vertices are what the visitor meets.
- **Simulation:** nothing in it reads or writes the Core.
- **What reads:** clear violet glass, refracting the shore and sky behind it, with honey amber in the old body.
  The young strata at its top are the clearest.
- **Performance:** the scene is drawn a second time, at half size, while the Core is in view. Median frame
  11.9 ms at about 5 m and 10.9 ms from the arrival, against 8.4 ms with the first material.

## Study views

![Folded (top) and Sweeping (bottom), seeds 1, 7, 23: clay and material, three-quarter (the first material)](images/36-constructions.jpg)

![Folded, seed 23, material and clay: three-quarter, front, side, back](images/36-angles.jpg)

![One seed, three stages (matter 0.4, 0.7, 1.0), and the full history arriving from 200° instead of 35° (the first material)](images/36-stages.jpg)

## Against the approved image (C01)

**Kept:**
- one asymmetric, grounded mass with a broad stable foot;
- broad thick strata on diagonals of their own, turning and overlapping;
- lavender to violet with honey and amber inside;
- clear young strata over a denser, warmer body.

**Different:**
- **Massing:** more compact and folded. The strata lie closer to the body, like wrapped cloth in some seeds,
  with fewer gaps and freer sweeps than C01's.
- **Light:** clear glass with brilliance, less backlit glow than C01, and no crystalline microtexture; inner
  faces glint as small flakes.
- **Close up:** the interior's domains and seams read softly. Its history reads best through the young
  strata, less where one looks straight into a thick stratum.

**Weaker:**
- Sweeping reads less well than Folded: a stratum lifted at mid-height can still make a rim (seed 23) or a
  cup-like opening.
- A newest stratum's free end sometimes ends in a small crest with a serrated edge (seeds 1 and 7). It is
  where surface nets meet a thin, flared end; finer cells or a thicker minimum would remove it.

## For earlier and depleted states

The same generator already makes earlier Cores: `matter` is a prefix of one history, so strata appear in
order and the oldest consolidate as more arrives. For later work:
- **Real arrivals:** they would replace the synthetic list unchanged (their times, amounts, directions and
  warmth).
- **Mass and history apart:** a stratum's thickness and fullness (`W`, `T`) can follow stored matter, while the
  volume keeps what was laid. So a release could thin or empty strata without erasing the record.
- **Out of scope here:** depletion, dormancy, birth thresholds and any coupling to the simulation or exchange.
