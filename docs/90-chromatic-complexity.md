# 90. Chromatic complexity and otherworldly atmosphere (C06-A)

> **Status: exploratory checkpoint (2026-12-04).** Art direction only. No direction is chosen as the world's palette,
> none is bound to persistent, renewed or abandoned places, and there are no new ecological rules. Study 89 is kept as
> a checkpoint (`3625733`). Study 91 (Residual Afterglow) followed; these three directions are not carried further for
> now.

*2026-12-03 · Phase II, C06-A, research branch, uncommitted. The same snapshot (ahab12, world 6 h, seed 0) and
cameras as Study 89. W2, the approved farewell and C05's signals are unchanged. Event colours are unchanged: the need
cue's veil, signals and the warm accents of matter exchange. Your reference pack guided the palettes and optics; per
its README it stays private, uncommitted and outside this doc.*

## What changed: how colour is distributed

Study 89 changed each element's colours; Study 90 also changes where colours sit. A shared, switchable distribution
(`lib/worldZone.js`) is read from each element's own fields:

- **The ground** is zoned by:
  - its height over the water (wet shallows and shorelines);
  - its slope (steep faces);
  - its sediment record (deposited matter);
  - slow, warped flow fields, so zones meet along meandering boundaries.

  It keeps its own relief and shading. In a dark world a faint rim of light on its relief recovers its form without
  raising the exposure.
- **The water** follows its depth and flow, with sediment-laden streaks in the shallows.
- **A membrane's colour** follows its optics:
  - a clear interior, with zones across it;
  - folds and thick paths absorbing deeper (curvature, grazing);
  - thin edges carrying their own light;
  - a restrained warm reflection where light catches it.

  A clearer body lowers its interior's light, so colour gathers at its edges and folds.
- **The formations' glass** has zones through each body, and aged bodies are clouded. Its own lightness is kept.
- **Deposits** take mineral layers.
- **Suspended motes** can take a direction's colour.

## The Habitat as drawn (reference)

![The reference, same camera and snapshot](images/c06r-study90-reference.jpg)

## A · Fading Opal

![Fading Opal](images/c06j-study90-fading-opal.jpg)

![Fading Opal, from above](images/c06k-study90-fading-opal-elevated.jpg)

- **Palette:** deep slate-blue and violet foundations in the basins, steep faces and water, beneath dusty lilac and
  rose land.
- **Atmosphere:** a rose horizon over a slate-blue zenith, with a cool grey haze.
- **Materials:**
  - deposits as weathered pearl in nacre layers (rose, lilac-blue, mineral green);
  - membranes cool blue-lavender inside, violet in their folds, with faded warm edges;
  - formations zoned nacre rose, lilac and mineral green, with clouded pearl for the aged.

## B · Astral Abyss

![Astral Abyss](images/c06l-study90-astral-abyss.jpg)

![Astral Abyss, from above](images/c06m-study90-astral-abyss-elevated.jpg)

![Astral Abyss, its bodies close](images/c06n-study90-astral-abyss-close.jpg)

- **Palette:** a dark world of near-black water and indigo ground, holding large deep-teal concentrations, with
  blue-violet steep faces.
- **Form:** the relief is recovered by a faint teal rim light, not by exposure.
- **Bodies:** mostly transparent, their interiors at about 40% light. Their colour sits at icy-cyan edges, teal folds,
  lilac zones and a little rose.
- **Formations:** dark opal, with teal, blue-violet and violet in their depth.
- **Air:** motes icy.

## C · Chromatic Estuary

![Chromatic Estuary](images/c06o-study90-chromatic-estuary.jpg)

![Chromatic Estuary, from above](images/c06p-study90-chromatic-estuary-elevated.jpg)

![Chromatic Estuary, its membranes close](images/c06q-study90-chromatic-estuary-close.jpg)

Its colours belong to different materials and conditions:
- **Water:** turquoise mineral shallows and channels, with pale mineral-cyan sediment.
- **Land:** lavender and rose-lilac, meeting along flowing boundaries; pearl crests; blue steep faces.
- **Formations:** fluorite zoning of teal, violet, rose-lilac and clear pearl.
- **Membranes:** clear and cool, with selective warm reflections at their edges.

## Assessment

**Astral Abyss is the strongest new world.**
- **Strengths:** a distinct, mysterious atmosphere, deep sea and night sky at once. Its material depth sits in the
  bodies, clear inside and coloured at their edges and folds. The terrain's form is recovered while the world stays
  dark.
- **Weak:**
  - the icy-cyan edges are near the limit of glow;
  - the bodies dominate;
  - the teal concentrations in the ground read mainly from above.

**Chromatic Estuary is the richest chromatic system.**
- **Strengths:** distinct hues coexist because they belong to different materials (water, sediment, land, crests,
  glass). From above it is a braided estuary.
- **Weak:**
  - at visitor height it reads mostly as lavender land with icy membranes;
  - its largest membrane still runs bright;
  - some rose patches from above lean saturated.

**Fading Opal is soft and melancholic.**
- **Strengths:** from above, its slate foundations and nacre layers give it an accumulated, historical feel.
- **Weak:** at visitor height it stays close to Study 89's Opalescent Dusk. Its fragility and age are not yet legible
  in its materials there.

## Next (approval needed)

1. **Which to carry forward.** Recommended: Astral Abyss and Chromatic Estuary.
2. **One refinement pass each:**
   - Astral Abyss's edge light and the ground's teal at visitor height;
   - Chromatic Estuary's estuary at visitor height, and its brightest membrane.
3. **Fading Opal:** develop its aged materials (clouded, worn) before any further colour work, or fold its slate and
   nacre ideas into the others.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/worldZone.js` (new): the distribution;
  - read in `components/Terrain.jsx` (ground, water, streams), `lib/formMaterial.js` (membranes),
    `lib/accretedMaterialV8.js` (glass) and `lib/residuePatch.js` (deposits);
  - `lib/historyField.js`: it carries the distribution's uniforms;
  - `lib/worldLook.js`: the three directions `FO`, `AA`, `CE`, and motes.
- **To view:** `/habitat/ahab12?at=21600&world=AA` (or `FO`, `CE`; `ref` as drawn). Study 89's `A`–`D` still work.
- **Images:**
  - `images/c06r-study90-reference.jpg`;
  - Fading Opal `c06j`, `c06k`;
  - Astral Abyss `c06l`–`c06n`;
  - Chromatic Estuary `c06o`–`c06q`.
- **Captures:** `research/c04/capture/study81-83/farewell.mjs`, mode `c89` with `LOOKS=ref,FO,AA,CE`.
- **Compute:** about 12 minutes of rendering, one headless page at a time (four loads at world 6 h). No simulation
  batches.
