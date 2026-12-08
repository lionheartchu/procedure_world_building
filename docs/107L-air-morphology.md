# 107L. Air morphology (C06): a bounded experiment, opt-in only

> **Status: checkpointed as a documented exploratory study, not adopted (2026-12-07).** The review:
> - the air's morphology changed meaningfully;
> - but the elongated wisps read as blurred surface streaks rather than a chromatic atmospheric medium;
> - the intended travelling colour is not achieved.
>
> Study 107J is the final visual baseline (the final visual freeze, declared 2026-12-07). The candidates' code remains
> opt-in and inert (`window.__flourishReview.airShape`); the experience draws exactly as 107J. Chromatic atmospheric
> media are recorded as a possible future research direction, separate from the wisp system.

**The question:** was 107K's air colourless because of its form rather than its colour? The existing air is short,
fragmented and close to the ground.

**What was explored.** This study was explicitly allowed to change the existing wisps' length, spatial distribution,
opacity profile and vertical placement.

## What can be switched (`components/AirWisps.jsx`, `lib/air.js`)

**The switch:** `window.__flourishReview.airShape`: 1 restrained, 2 expressive; unset or 0 as drawn.
- Each level applies in full at the record's real Flourishing (0.55) and above, is scaled down below it, and does
  nothing at zero, so the ordinary world never changes.
- Only the ordinary air changes. Mist and the cues' own air (the real signals) are left as they are.

| | Restrained | Expressive |
|---|---|---|
| Length along its own motion | ×2 | ×4 |
| Width and edge softness | +60%, gentler falloff | +120%, gentlest falloff |
| Light per streak | Spread over its area (longer means fainter: diluted, not brighter) | Spread over its area |
| Thinning, for spaciousness | 25% of grains | 45% of grains |
| Shared colour | Neighbours share the air's own slowly drifting colour field (60%) | The same field (100%) |
| Higher passages | None | 12% of passages drawn 0.7–1.7 m higher |

**Unchanged:** the wind field and the air's movement logic. Lifting a few passages higher is done in the drawing only.

## Results

![The air alone (subtraction, ×5) for original, restrained and expressive; the wide view's foreground over 6 s, original against expressive](images/c06-s107l-air-morphology.jpg)

**Isolated by subtraction** (with and without the air, one session):
- the streaks lengthen and soften: restrained into longer wisps, expressive into long, diffuse passages;
- the air's share of the wide view rises from 2.5 to 3.8 grey levels, because longer streaks cover more area at lower
  intensity.

**In the Habitat at the recorded strength** (Emergence 0.77, Flourishing 0.55):
- **Full frames:** the three are hard to tell apart; the air remains faint in this pale world.
- **In motion** (wide view's foreground): the original's near air is short white "comb" strokes repeating across the
  ground. Expressive turns them into long, soft, diffuse bands that drift and fade, much less fragmented. Restrained
  lies between.
- **Colour:** the passages remain nearly colourless. The faint pale air still does not carry readable colour.
- **A hazard:** in some stills, expressive's long low streaks seen from above cross the ground diagonally, close to the
  stroke textures ruled out for ground materials.

**In motion:**
`docs/presentation/previews/s107l_technical_air-morphology-original-restrained-expressive-visitor-wide_realtime-6s_labelled.mp4`
(3 × 2, visitor and wide; each sequence from the same clock time in one session).

## Assessment

**Partly positive.** Expressive improves the air's form (continuity, no short white combs) but does not deliver the
envisioned passage of colour, and the overall experience changes little.
- **If that improvement in form is wanted,** expressive can be made the default under Flourishing in one line
  (`AIR_SHAPE_LEVELS` / `FLOUR_AIR`-style default).
- **Otherwise,** 107J is retained (as now) and the visual exploration closes.

No further iteration is planned.

## Checks

- **The candidates:** opt-in; nothing changes unless asked for; the default is 107J exactly.
- **Lint and build:** lint adds no warnings, and the build passes.
- **No simulations;** the ecology, membranes, identities, terrain and water are untouched.
