# 73. Accreted Habitat: the final material (`ahab8`)

*2026-12-01 · after approval of ahab7's morphology direction (doc 72). Material and colour only; ahab7's geometry,
proportions, distribution, scale and hierarchy are unchanged. The final visual refinement: visual development stops
here. Checkpoints kept unchanged: `ahab7` and every earlier route.*

**Route:** `/habitat/ahab8` (`?at=2400` for 40 minutes on). The comparison routes `ahab8a`, `ahab8b` and `ahab8c`
render with the final shader.

**Code:**
- `lib/accretedMaterialV8.js`: a copy of kit 7's material file with a new glass. Mineral and crystal are as kit 7.
- **Selection:** by the route (`accreted.mat: 8`, `look8`, `floor8`). The generator is kit 7's with the same
  parameters, so the bodies are ahab7's.
- **Reference:** the review's three references (glacial depth, opalescence, nacre) and its palette (lavender,
  periwinkle, ice blue, pearl, opal, rose, champagne).

## The glass

| Quality | How |
|---|---|
| **Colour within a surface** | Slow fields in the body's own coordinates move its colour between its family and others across the families, cool to warm (ice → opal → rose): an opal's colour. The fields stay on the body as it grows. No grain at any distance |
| **View-dependent colour** | Facing, cool and clear (ice, periwinkle); turned away, warmer (rose to champagne, more where mature) |
| **Glacial depth** | Where thick, a deeper, cooler colour within it. Light through it is coloured by its depth: pale where thin, its deep colour where thick |
| **Clear, with localized density** | Clear where thin (alpha floor 0.14). Dense only at its root (the crust's tone toward pearl and champagne, live), along its thicker crests, and in a few mineral patches (pearl). Milkiness with maturity reduced to a trace |
| **Nacre** | A soft, broad luster whose colour shifts with the angle (pearl to rose to ice), low in saturation |
| **Softer edges and highlights** | A pale, weak Fresnel edge (the dark band at grazing angles, which drew outlines, removed); a broad, low highlight; no bright sky band |
| **Palette** | The review's hues, with a little more chroma than the swatches: seen through, over the pale world, the swatches themselves whitened |

**Not used:** grain, stripes, refraction, iridescent rainbows.

**Treatments compared** at the same cameras before tuning: glacial-led, opal-led, nacre-led (`ahab8a`–`ahab8c`).
- All three removed the dark outlines and the plastic glints.
- All three read too pale and white: light pastels and too much pale edge reflection.
- The final balances the three, with more chroma, a weaker edge, cool-leaning faces, and colour fields that cross
  families.

## Comparison (same seed, simulation held at 40:30, same cameras, the geometry identical)

![ahab7 and ahab8](images/ahab8-vs-ahab7-same-camera.jpg)

**A clear improvement in the material:**
- **No dark outlines.**
- **Highlights:** soft, not plastic glints.
- **Translucency:** clearer, dense only at roots, crests and a few patches.
- **Colour:** restrained cool-to-warm shifts within single sheets (ice, lavender, rose, pearl) instead of a uniform
  glossy blue-lavender.

**Its limit:** colour stays restrained at a distance (pale lavender and ice), as the brief asked.

**Not changed (morphology approved as it is):** a large body near the rising-site viewpoint.

## Section 06 footage (final video)

All on `/habitat/ahab8`, canvas only, frame-stepped at 30 fps, 1920 × 1080. Rows are in the media README and the
shot list.

| Footage | What it shows | File |
|---|---|---|
| **Development, recession and regrowth, ×120** | The real simulation from arrival (0:12) to two hours, from the same fixed camera east-south-east of colony 1's formation as the ahab clip (doc 66) | `presentation/final/media/ahab8_experience_development-recession-regrowth_colony1_accelerated120x.mp4` |
| **Record to geometry** (technical, labelled stills) | Held at 40:30, two cameras (colony 1's formation; the west of the island from above), five stills each: the world without the formations; the live consolidation record as maturity (debug); the skin; the glass bodies; the crystals | `…/ahab8_technical_record-to-geometry_stills.mp4`; the raw stills are in `production/stills/ahab8-record-to-geometry/` |
| **Walkthrough** (clean, real time) | From the rising site west to colony 1's formation, world 40:32 → 40:56, eye 1.5 m | `…/ahab8_experience_rising-to-mature-walk_colony1_realtime.mp4` |

## Checked

| Check | Result |
|---|---|
| Entering `?at=2400` | as ahab7: pre-arrival run about 11 s (every route), scene mount about 1.7 s, arrival about 62 s; the page answered throughout |
| First 6 s inside | median 10.4 ms, p95 12.7 ms, max 16.1 ms (dev build). Within this session's load-to-load range; the frame cost was not isolated |
| Simulation | unchanged: at 40:30, 37 residents, Σneed 12.04322; Σuptake and Σtile maxima equal to ahab's and ahab7's (within the 1e-5 load-to-load noise) |
| Lint | no errors |
| Build | passes |
