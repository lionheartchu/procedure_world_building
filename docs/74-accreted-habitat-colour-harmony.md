# 74. Accreted Habitat: colour harmony (`ahab9`)

**Approved 2026-12-01 as the final Accreted Habitat; C01 closed.**

*2026-12-01 · after ahab8 (doc 73) was approved as the visual foundation. The colour mapping only, so the bodies read
as one mineral-glass substance rather than individually coloured objects. ahab8 is kept unchanged. Visual development
stops here.*

**Route:** `/habitat/ahab9` (`?at=2400` for 40 minutes on).

**Code** (`lib/accretedMaterialV8.js`, the glass only):
- **Option:** `harmony` (`accreted.harmony: 1` on the route; ahab8 has 0 and is unchanged).
- **New inputs:** a varying `vHt`, the height above the body's own root as it stands now.
- **New function:** `ramp()`, the substance's colours as one continuous ramp.

## What changed

**ahab8** gave each body a colour family of its own:
- the families: ice, pearl, periwinkle, opal or rose, chosen by the body's hue;
- each crossed into two other families across slow fields in the body's own coordinates;
- so two neighbouring bodies could be as far apart as the whole palette: an ice-blue sheet beside a pink one.

**ahab9** reads one substance's colour from a continuous ramp: ice → light lavender-opal → pearly opal → rose. What
sets the colour:

| Cause | Effect |
|---|---|
| **Height above the body's own root** | Mineral settles low and the glass clears as it rises: pearly rose at the foot, then lavender-opal, then ice toward a tall crest. Neighbours at one height share a colour. The colour belongs to the height, not the body, so a growing crest clears as it rises and a receding one warms again |
| **The place** | A slow field across the island (about 15 m) gives related local palettes: colony 1's formation in the cool, glacial part; the rising site east of it in pearly rose; the formations at colonies 12 and 9 in opal |
| **The body's own fields and hue** | Only soften the result (about a tenth of the ramp), so there are no individually coloured objects |

**Palette choices:**
- **Periwinkle** appears only as a touch. It is the ground's own colour, and bodies tinted with it sank into the ground.
- **Champagne** stays with maturity, live with the record: the root, the faces turned away, the mineral patches. It
  is not given to a place, per the project's warm-accent rule.

**Unchanged:**
- geometry;
- transparency (alpha floor, density, root, crest and mineral density);
- glacial depth colouring;
- view-dependent colour (cool facing, warm turned away);
- the nacre luster, the soft Fresnel edge and the highlights;
- the crust, the crystals and the simulation.

## Variants compared (same seed, simulation held at 40:30, same cameras)

| Variant | Mapping | Read |
|---|---|---|
| 9b | one colour field over the ground, plus each body's fields | harmonious, but one uniform lavender. In its first form (pearl at the ramp's centre) it was also whiter |
| 9h | graded by height in the body's grown size, centred on lavender | the bodies sank into the ground: 17 % less visible at E1 |
| 9h2 | centred on opal | legible and harmonious, but warm lilac throughout; the ice was gone |
| 9h3 | graded by height above the root in the world, ice toward tall crests | almost no change: the crests are the clearest glass, so their ice hardly shows |
| **9h4 → ahab9** | 9h3, plus the place's phase (colony 1 glacial, the rising site pearly rose, colonies 12 and 9 opal) | **selected**: ice returns as a local palette, and the bodies grade within themselves |

![ahab8 and ahab9](images/ahab9-vs-ahab8-same-camera.jpg)

**Measured on the glass only**, against the same frames with the glass hidden (ahab8 → ahab9, six cameras):

| Measure | ahab9 vs ahab8 |
|---|---|
| Chroma | equal or higher (−1 % to +6 %) |
| Visibility over the ground (mean ΔE where the glass changes the view) | within 10 % (−9 % to +2 %; the close-up lowest) |
| Abruptness between neighbouring glass pixels | 0 to 8 % lower |

**Assessment:**
- **Not desaturated, not whitened.** The measured chroma confirms it.
- **The improvement is in how the colour is organised.** It runs by height and by place instead of by object. This
  shows in the views rather than in the pixel measures, which are dominated by highlights and overlaps:
  - **Colony 1, NE:** the ice-white bodies beside lilac ones have become lavender-ice bodies with lilac feet.
  - **ESE:** the lone ice-blue sheet now belongs to its group.
  - **Colonies 12 and 9:** the blue sheet beside the pink one has become one lavender formation, warmer low and icy at
    its tops.
- **Lost:** the few strongly ice-blue bodies were the most legible. At the close-up the glass stands out from the
  ground 9 % less, and at a distance the colour stays restrained.

## Section 06 footage, refreshed (N1–N3)

All on `/habitat/ahab9`, canvas only, frame-stepped at 30 fps, 1920 × 1080. Each uses the same cameras, paths,
simulation times, durations and frame counts as the ahab8 versions, so they relink in the edit with the same in/out
points. The ahab8 versions are kept.

| Footage | File (`presentation/final/media/`) | Frames |
|---|---|---|
| **N1** development, recession and regrowth, ×120 (world 0:12 → 2:00:12) | `ahab9_experience_development-recession-regrowth_colony1_accelerated120x.mp4` | 1800 |
| **N2** record to geometry, labelled stills (40:30) | `ahab9_technical_record-to-geometry_stills.mp4` (raw stills in `production/stills/ahab9-record-to-geometry/`) | 824 |
| **N3** walkthrough, real time (world 40:32 → 40:56) | `ahab9_experience_rising-to-mature-walk_colony1_realtime.mp4` | 720 |

## Checked

| Check | Result |
|---|---|
| Entering `?at=2400` | as ahab8: pre-arrival run about 11 s, arrival about 62 s; the page answered throughout |
| First 6 s inside | median 9.1 ms, p95 11.4 ms, max 16 ms (ahab8's load: 10.4 / 12.7 / 16.1) |
| Simulation | unchanged: at 40:30, 37 residents, Σneed 12.04322, Σuptake 18.238207, Σtile maxima 150.659658 (a known pair) |
| The final code against the selected trial | the same render as 9h4 at R1, TX and K2 (identical measures); W1a, E1 and W2 within load-to-load growth differences |
| ahab8 after the change | renders as before. At the close-up, 0.5 % of pixels differ from its earlier render (noise; ahab9's change is 1.9 %). The wider view differs only by load-to-load growth |
| N1–N3 against the ahab8 versions | the same frame counts (1800, 824, 720), durations, framing and phases, compared at the same moments |
| Lint | no errors |
| Build | passes |
