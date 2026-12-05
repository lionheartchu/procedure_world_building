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

## Study 98B: growth and giving (2026-12-05; checkpointed as an exploratory prototype, not an approved visual direction)

**Review of Study 98.** The layers were perceptible and at home in the Habitat, but they read as ghost images or a
more complex material, not as accumulated matter. Study 98B asks for four things:
- new tissue more distinct from the sheet it grows on;
- growth spreading from particular places;
- giving that visibly relates the arch's loss to the newcomer;
- one continuous video of the whole process.

### Construction (`?anatomy=b`, the same module)

- **Growth from places.** Five places along the arch's foot, nearest the emergence site (0.9–1.8 m from it), begin in
  turn. From each, a patch spreads over the arch to 1.2–1.7 m, its front lobed. Partly accumulated, there are two or
  three young, flat patches; fully accumulated, five mature ones.
- **Its own morphology.** Each patch is pleated from where it began, with nine folds deepening toward its rim. Its
  rim lifts up to 0.2 m from the arch as it matures. Its normals are its own, so the folds shade as folds.
- **Milk and bands.**
  - Lobed fronts replace the horizontal bands.
  - The layers' rooted milkiness is cut to 30% and their folded fullness to 45%.
  - Their rims are lit as the native petals' are (edge light 0.32, against the arch's 0.1).
  - They have at least the arch's typical body, since they were cut from its near-bare foot.
- **Giving.** The other patches recede toward where they began, and flatten. The patch nearest the newcomer leaves the
  arch and folds over the emergence site as a pleated hood: a dome 0.75 m in radius, open at the front. Its parts
  nearest the arch move first.
- **The newcomer is the simulation's.** During giving the world steps from 6:30:50 to 6:35. Pioneer #7 forms under
  the hood: born at 6:31:17, standing by 6:34:30.

**Found on the way, and fixed:**
- **A buried dome.** The dome first stood on the arch's foot, 0.18 m below the ground at the site.
- **A collapsed dome.** Where the arch's band lies on the ground its normal is vertical, so the nursery's frame
  vanished and the dome collapsed to an arc.
- **A half-risen newcomer.** The newcomer's own rise follows the drawing clock, so at half speed it was still half
  risen at the end. The clock now returns to real speed when giving begins.
- **The pale petals at the site.** Before 6:31 they are lifecycle drawing (probably earlier remains), not
  architecture, and the newcomer replaces them.

### The video

- Clean: `docs/presentation/previews/s98b_technical_colony9-tissue-growth-and-giving_staged-36s.mp4`
- Labelled: `docs/presentation/previews/s98b_technical_colony9-tissue-growth-and-giving_staged-36s_labelled.mp4`
- Study 98's clip, now alongside: `docs/presentation/previews/s98_technical_colony9-arch-giving_staged-13s.mp4`

| s | | world |
|---|---|---|
| 0–3.5 | depleted | 6:30, held |
| 3.5–16 | accumulation | held |
| 16–20 | accumulated | held |
| 20–30 | giving; the newcomer forms under the hood | simulated, 6:30:50–6:35 |
| 30–36 | nursery | 6:35–6:35:20 |

- **Camera:** one, fixed, 2.9 m out on the emergence site's side of the arch (Study 98's mid direction), eye 0.95 m.
- **Ambient motion:** sway and breathing run at half speed until 19 s, reaching real speed by 21 s.

![The video at 2, 10, 18, 24, 28 and 36 s](images/c06-s98b-sequence.jpg)

### Assessment

**Strengths:**
- **Growth reads in motion.** Lobed, lit fronts appear at the foot and spread up the band. Full accumulation is
  visibly more tissue, folded, not a copy of the sheet.
- **Giving reads as loss.** The patches draw back to where they began, and the arch returns to one sheet.
- **The relationship is spatial and continuous.** The same tissue leaves the arch and stands over the newcomer.

**Weaknesses:**
- **Smoke at the fullest base.** Where the folds overlap, the base still forms smoky whorls.
- **A faint hood.** It is a translucent veil: it reads at 3 m, probably only faintly at visitor height (not checked
  in this version). Its pleated crest can look jelly-like.
- **A small newcomer.** It still resembles its predecessor's remains, and is marked mainly by the hood.
- **Narrow scope.** One camera and one structure.

**Process:**
- **Captures:**
  - three still tests, about 210 s each;
  - four isolated tests, about 15 s each;
  - two video renders of 1,080 frames, about 275 s each.
- **Wall clock:** about 40 minutes.
