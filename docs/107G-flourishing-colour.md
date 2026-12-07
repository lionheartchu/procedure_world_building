# 107G. Flourishing colour balance (C06)

> **Status: checkpointed (2026-12-07). Its membrane colour balance is APPROVED.** Study 107H extends Flourishing into
> the environment; the membranes stay as here. (Study 107F was checkpointed first, `50733f7`, rejected.)

**The baseline:** Study 107E (`7d7c65f`), restored exactly. Its three files (`lib/formMaterial.js`, `lib/worldLook.js`,
`lib/worldZone.js`) were returned to 107E, which reverted only 107F's changes.

**The one change:** the colour of Flourishing's pearl (`wzPearl` in `lib/worldZone.js`).

**Everything else is 107E's:**
- the moving colour regions, their timing, breadth, coverage and asynchrony;
- the translucency and layered depth;
- the water and wet-ground resonance;
- the strength mapping (`strength^0.75`, a visual mapping only).

## The references

**Optical references (inspected as images):** three photographs of soap-film interference (the transparent bubble, the
thin-film close-up, the pale bubble). What was taken from them:
- transparent material carrying visible multicoloured light, mostly at its rims and curvature;
- smooth transitions between hues;
- several hues coexisting.

Their bubble geometry, dense rainbow bands, high saturation and photographic lighting were not taken. The moving-colour
video reference could not be viewed here.

**The project's own references:** 107E's figures and video.

## The colour

The review's reference hues are used as directions, not literal opaque colours:

| Ice periwinkle | Pale cyan-blue | Amethyst lavender | Orchid pearl | Rose pearl | Pale champagne |
|---|---|---|---|---|---|
| `#A8BCEB` | `#B2D9E8` | `#BBA9E5` | `#D9C6EF` | `#E3BBD2` | `#F0DFB9` |

**Their chroma is raised to 107E's,** since they are light in a transparent film, so the effect is not desaturated.

**The cycle**, by phase: ice periwinkle → pale cyan-blue → ice periwinkle → amethyst lavender → orchid pearl → rose
pearl → pale champagne → back toward ice.

**Measured over the pearl's cycle:**

| | Mean chroma | Pink / rose | Lavender | Ice and cyan-blue | Champagne |
|---|---|---|---|---|---|
| 107E | 0.342 | 41% | 34% | 26% | 0% |
| **107G** | 0.344 | 27% | 32% | 38% | 3% |

So pink is reduced by about a third and stays visible; the rest goes to ice, cyan and lavender, with a touch of
champagne. Overall chroma equals 107E's.

## Comparison at the recorded strength

![Emergence alone, 107E, 107F and 107G at 15:17, matched phase](images/c06-s107g-comparison.jpg)

**How it was made:**
- All four use the same camera and world state (world 0:01).
- The drawing clock is set to the same time before each capture, so the colour regions are in the same phase.
- The Flourishing panels replay the record's strongest moment, 15:17 (Emergence 0.77 with optics 0.55).
- Bottom row: the bell enlarged.

**What it shows:**
- 107G keeps 107E's regions and transparency.
- The bell carries several colours at once: ice-blue and pale cyan across its crown, lavender through its body,
  rose-orchid lower down.
- 107E's pink dominance is gone, and it is clearly distinct from Emergence alone.
- Over the video the colours rotate through rose and champagne as well.

**In motion:**
- `docs/presentation/previews/s107g_technical_flourishing-colour-recorded-strength-visitor_realtime-22s.mp4`, and a
  `_labelled` copy;
- 22 s in real time from a visitor's viewpoint, at the recorded combination (replayed).

## Checks

- **The diff against 107E** is `wzPearl` alone.
- **Lint and build:** both pass.
- **Explore and ahab9:** never draw Flourishing (its strength is zero there), so they are unaffected.
- **No simulations.**
