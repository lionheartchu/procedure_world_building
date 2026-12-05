# 98. Material anatomy of living tissue (C06)

> **Status: checkpointed as an exploratory visual prototype, staged (2026-12-05).** Reviewed: the layers are perceptible
> and compatible with the native aesthetic, but they read as ghost images more than as accumulated matter. Study 98B
> develops the direction.
> - A research flag stages a material anatomy for one structure: colony 9's great arch, beside Study 97's emergence
>   site (`?anatomy=1`; `react-app/src/lib/tissueAnatomy.js`, `window.__anatomy`).
> - No ecology was run or changed. C2 stays an exploratory functional mechanism.
> - Without the flag, the page is exactly as before.
> - Study 97 was checkpointed first (`3c2d9bb`).

## The idea

In Studies 93–97 the large tissue changed only its posture and light: it folded, swayed, breathed, and held air. Here
it changes its material. Where matter has gathered, it grows layers of its own film. Where a newcomer forms, it gives
those layers up. One layer stays beside the newcomer.

## Construction (procedural, staged)

- **One structure.** Colony 9's great arch: 3 m tall and 6 m across, with 56,000 vertices. Its foot stands 0.34 m
  from where pioneer #7 rose at 6:31 in Study 97's live run.
- **The layers are the arch's own film.** Each layer is built from the arch's own triangles:
  - clipped smoothly along a scalar field, with the cut vertices interpolated in every attribute;
  - displaced;
  - drawn in the arch's own material, so it sways and shines exactly as the arch does.

  Each layer's fronts and openings are marked as film edges (`aEdge`), so the material's own edge light outlines them.
  The arch's cores and cell rims stay on the arch alone, and each layer's surface pattern is shifted.
- **Depleted.** The native arch: one sheet.
- **Accumulated (`acc`).** Three layers, on both faces, part from the sheet:
  - widest at the foot, 11–22 cm out;
  - closing back into the single sheet at about half its height;
  - their fronts scalloped and frilled, the outer layers lower.

  The layers rise from the foot because matter enters the tissue from the ground.
- **Giving (`give`).** Strongest near the emergence site:
  - the layers open in long tears, recede and lean toward the site, by at most 0.3 m;
  - away from the site they only lower.
- **Nursery (`nurse`).** One layer at the foot beside the site stays. It is drawn out over the ground toward the
  newcomer (at most 0.45 m), on the arch's side facing the site.

## Data and interpretation

- **Real (Study 97's live run, `?reach=nurse`):**
  - the world, the arch and the time;
  - the emergence site, its timing (6:31) and the newcomer.
- **Staged:**
  - the anatomy's states and their pace;
  - the claim that layers stand for C2's store;
  - the store's spatial distribution in the arch (rising from the foot, leaving near the site).

  This distribution is a proposal, not simulation: C2 holds one number per colony. The clip's 13 seconds compress
  about 15 minutes of the episode (6:31 to about 6:45).

## Review (Habitat, `world=ref`, the native architecture: no collective body)

![Same cameras, 6:25: depleted against accumulated, mid and visitor height](images/c06-s98-arch-compare.jpg)

![Close: the layers' morphology](images/c06-s98-arch-close.jpg)

![Staged giving, 6:45, held world, 13 s at a readable pace (frames 0, 5, 8 and 13 s)](images/c06-s98-arch-giving.jpg)

## Assessment

**Strengths:**
- **Accumulation is a different tissue, not a different posture.** The arch visibly holds material: stacked
  translucent veils with luminous, scalloped fronts, thick at the foot and thinning upward. It reads without
  explanation at 3.6 m and still at visitor height (5.2 m).
- **Beautiful on its own.** It extends the native layered optical depth rather than adding an effect, and it uses
  nothing but the arch's own film.
- **Giving reads as material leaving the body,** from the band nearest the site first, over a readable 8 seconds.
  It is distinct from weathering (nothing yellows or erodes) and from breathing (nothing returns).

**Weaknesses:**
- **The lowest band is milky.** There the overlapping layers read as smoke or cloud more than as sheets. The arch's
  own dense-body pattern repeats in each copy.
- **Giving does not yet read as giving *to* the newcomer.** The nursery layer is too small to be seen. At these
  distances the newcomer is hard to tell from the native petals at the foot. Nothing connects what leaves the arch
  with where the newcomer stands.
- **The fronts' edge light forms horizontal bands on the left leg.** They are close to the "luminous rows" to avoid.
- **One structure only.** The selection (which tissues develop an anatomy and which stay landmarks or remains) is not
  designed yet.

## The foreground "rod"

Study 97 called a pale, rod-like shape in the foreground a folded sheet of the collective body. Here it appears in the
native Habitat, without the collective body and without any anatomy layer:
- in the same place (east of colony 9, toward the camera);
- in the same window (between 6:35 and 6:45);
- static throughout the clip.

No resident stands there; pioneer #7 is the only one within 6 m. It is most likely the native drawing of the matter
the pioneer sheds around its foot (its upkeep is laid 0.65–1.3 m around it). This is unverified. Study 97's
attribution of the rod to the collective body's folding was a guess.

The comparison stills (6:25) don't contain it, and the clip is cropped to exclude it.

## Next (your call)

If the direction holds, one pass on the nursery relationship. One possibility: a single layer grows over the
newcomer as a low hood from the arch's foot, and its edge thins as the newcomer fills.

Separately: the milky base, and a choice of which other tissues get an anatomy. Integration with the live store
should wait until the states are approved.

## Process

- **Staged captures, one process at a time:**
  - two still runs: 213 s and 214 s;
  - the clip: 230 s, 390 frames.

  Each run includes about 3.5 minutes loading the world at 6:20 or 6:45.
- **Study wall clock:** about 25 minutes, including Study 97's checkpoint. The captures ran while the code and the doc
  were written.
- **Checks:** build and lint passed, and no shader or console errors appeared in any capture.
- **Cleanup:** the preview server and headless browsers were stopped and verified gone. The development server was
  left as it was.
