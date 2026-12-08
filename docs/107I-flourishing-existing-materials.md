# 107I. Flourishing through existing materials only (C06)

> **Status: checkpointed (2026-12-07), ACCEPTED as the current environmental baseline.** Continued in Study 107J (a
> final atmospheric polish). (Study 107H was checkpointed first, `2f9bd66`, rejected.)
> - **A strictly subtractive correction.** Everything 107H added to the environment is removed: the caustic fields,
>   filaments and rings, the colony-centred ground light and its plumbing (`wzFlourish`, `uWZc`), and its mist change.
>   `lib/worldZone.js`, `components/EcoAtmosphere.jsx` and `components/AirHaze.jsx` are 107G's again.
> - **Unchanged:** 107G's membranes (approved) and the four identities, exactly.
> - **Route:** `/habitat/ahab12?eco=1`.

## What remains (`components/Terrain.jsx`, the only difference from 107G)

Flourishing now changes only how strongly the existing water and wet ground respond. Each change scales with the
Flourishing reading (`strength^0.75`), is zero outside the ecological atmosphere, and adds no pattern and no spatial
modulation around colonies:

| Material | Existing response | Under Flourishing |
|---|---|---|
| Water | Its slow swell (the broad tilt that moves its reflections) | Up to 60% livelier |
| Water | Its own broad glint | Brighter (+0.35 of itself) |
| Water | Its reflection of the sky at grazing angles | Up to 30% more |
| Wet ground | Its sheen at grazing angles | Up to 90% fuller |

107E's own environmental resonance (pearl patches in the water and wet ground, approved with 107G) is unchanged.

## The mist: not kept

**107H's mist adjustment was compared directly:** 107I with and without it, same camera, frame clock and strength.

**The result:** the frames differ by 0.45 grey levels on average, and the difference isn't visible, so it is not kept,
as the review asked.

## Comparison

![107G, 107H and 107I, wide view, recorded strength, matched phase](images/c06-s107i-comparison.jpg)

**How it was made:**
- The wide view from 5 m over the central colonies.
- Each capture is at world 0:01 with the drawing clock set to the same time, so every pattern is in the same phase.
- All three replay the record's strongest moment, 15:17 (Emergence 0.77 with optics 0.55).
- Bottom row: the water at full resolution.

**What it shows:**
- 107H's rings and filaments are gone.
- 107I's water carries brighter, more silvery reflections of the sky than 107G's, and its reflections move a little
  more.
- The ground keeps its violet depth.

**My judgement: a modest but clear improvement,** so it is kept. Reverting it is one file (`Terrain.jsx`, back to
`885e7d5`).

**In motion:**
- `docs/presentation/previews/s107i_technical_flourishing-existing-materials-wide-recorded-strength_realtime-15s.mp4`,
  and a `_labelled` copy;
- 15 s in real time from the wide view at the recorded strength.

## Checks

- **107G:** the diff against it is `Terrain.jsx` only. The membranes are untouched.
- **Explore and ahab9:** never draw Flourishing (its strength is zero there), so they are unaffected.
- **Lint and build:** lint adds no warnings, and the build passes.
- **No simulations.**

## Limitation

The environment's response to Flourishing is now deliberately modest. Most of Flourishing's visibility stays in 107G's
membranes, with the water a little richer.
