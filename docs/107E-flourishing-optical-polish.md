# 107E. Flourishing optical polish (C06)

> **Status: checkpointed as an exploratory optical prototype, not visually approved (2026-12-07).** Design review:
> - **Directionally approved:** the optical movement, asynchronous behaviour and environmental resonance.
> - **Not approved:** the material reads as slightly artificial, pink, iridescent plastic, its broad coloured regions
>   like a pearlescent coating. It is refined in Study 107F.
> - Study 107D was checkpointed first (`3327440`).
> - **Unchanged:** Neutral, Emergence, Afterglow and Quiet, as approved; the ecology, the observer and its thresholds.
>   Study 107's tissue stays the default. ahab9 and the approved release are untouched.
> - **Route:** `/habitat/ahab12?eco=1`.
> - **Staging for review:**
>   - `&atmo=FL`: Neutral with Flourishing;
>   - `__ecoAtmosphere.stage({ FLr | FLe | FLb: amount })`: a candidate at an amount;
>   - `stage({ replay: { emergence: 0.60, flourishing: 0.40 } })`: the record's strongest moment.

**The review's diagnosis:** 107D's Flourishing read as brighter glass and stronger highlights, not as abundance.

**The aim:** light moving through living matter, through three qualities:
- pearlescent colour;
- living optical movement;
- resonance in the water and wet ground.

## What it does now

**In the films** (residents and the gathering tissue; `lib/formMaterial.js`):

| Quality | How |
|---|---|
| **Pearlescent colour** | A pearl's colours: lavender, rose-pearl, a little champagne, silver (`wzPearl`, `lib/worldZone.js`). They turn strongly with the viewing angle and with the film's slowly flowing thickness, so colour separates across curves and folds and differs in each layer seen through. Deeper in chroma as Flourishing strengthens. Always at the film's own brightness: a coloured filter over what lies behind it, never added white |
| **Living movement** | Broad regions of iridescence develop, travel up the film along its own length (arc length) and dissipate. Two run at a time on different intervals (9 s and 12.3 s), each starting somewhere new, so the movement never repeats as a pulse. On long films they are spaced 2.2 m apart, uneven across the film. Each body runs on its own phase, so bodies answer asynchronously. Within a region the film's own light takes the colour and the film is a little denser |
| **Folds and highlights** | Long paths a little fuller; highlights small and coloured. Above a knee (luminance 0.6) the film's light is drawn in softly with its hue kept, which also holds down crossings |
| **Living versus remains** | Unchanged: living 1, dormant 0.6, an ended contour's remains 0.15 (`uEcoLive`) |

**In the environment** (`components/Terrain.jsx`). Soft pearlescent patches, a few metres across, drift over the water
in the sky it reflects. The streams' bands of light take the pearl's colours. The wet ground's sheen, and a little of
the damp ground, takes them in drifting patches. These are spatially varying patches, never one tint over the world.

**Strength curve:** the shaders read Flourishing through `strength^0.75`, so the record's real readings carry it.
- At 0.55 the effect is at 64% of its full-strength look, against 55% before.
- This is a **visual mapping only**. The observer and its weights are unchanged, and so is the live mapping:
  `ecoDrawn` still gives 0.55 at the record's strongest flourishing.

## Three strengths

![The three candidates at full strength, staged, same camera](images/c06-s107e-candidates.jpg)

| | Colour | Movement | Environment | Champagne | Interval | Region breadth |
|---|---|---|---|---|---|---|
| Restrained (`FLr`) | 0.65 | 0.6 | 0.45 | 0.35 | 10 s | 0.45 m |
| Expressive (`FLe`) | 1.0 | 1.0 | 0.8 | 0.5 | 10 s | 0.55 m |
| **Bold (`FLb`, selected)** | 1.5 | 1.6 | 1.3 | 0.65 | 9 s | 0.7 m |

**Bold is selected.** At the record's real strength (0.55, with Emergence 0.77) it reads about as expressive does at
full strength:
- colour clearly separating across the bodies, carried by moving regions;
- translucent depth kept;
- no neon: saturation within the bell stays under 0.6 at the 99th percentile, within the violet family.

At staged full strength it is the upper limit: rich, but still glass rather than paint.

## At the observer's recorded strength

![Optics 0, 0.55 and 1.0, and the recorded 15:17 combination](images/c06-s107e-strength.jpg)

**What the figure shows:**
- **Top row:** the atmosphere camera.
- **Bottom row:** colony 4 from beyond its edge (more terrain and water).
- **Columns:** Neutral with optics 0, 0.55 and 1.0 (staged), then the record's strongest moment replayed through the
  live mapping. That moment, 15:17 (emergence 0.60, flourishing 0.40), draws Emergence 0.77 with optics 0.55.

**The result:** at 0.55 the films' pearl iridescence reads at visitor distance, and with Emergence it coexists with
the periwinkle sky rather than competing with it.

**In motion:**
- `docs/presentation/previews/s107e_technical_flourishing-recorded-strength-visitor_realtime-22s.mp4`, and a
  `_labelled` copy;
- 22 s in real time from a visitor's viewpoint beyond colony 9, at the recorded 15:17 combination (replayed);
- several bodies, the terrain and the water;
- pearl colour regions develop, travel and fade every few seconds, asynchronously across the bodies.

No separate close-up is needed: the bell is large enough in this view to show the material behaviour.

## What went wrong on the way, and was fixed

- **White patches.** The first version carried the regions as added light. Against Emergence's bright pearl horizon,
  the bell's crown burned to white:
  - Emergence alone: 1,182 pixels above 245 in the crown region;
  - added light: 12,691;
  - the colour filter: 2,648 (and 1,684 five seconds later).

  The same cure answers 107D's bright crossing spot: less light added through stacked films (×0.055 → ×0.012),
  coloured highlights at a third of their strength, and the knee.
- **Speckle.** Per-pixel salt-and-pepper dots on some fans. A hash of the body's interpolated phase amplified its
  interpolation error between pixels. Each body's phase is now a smooth function, and each cycle's start a golden-ratio
  sequence: no hash.

## Checks

- **Explore:** unchanged. Flourishing's uniforms are zero, and its water measures as the release's.
- **ahab9:** `/habitat/ahab9?eco=1` has no eco atmosphere; the optics uniform is zero; its sky is as drawn.
- **Approved identities:** their settings are unchanged; only Flourishing's code and presets changed.
- **Lint and build:** lint adds no warnings, and the build passes.
- **No new simulations.** Stills and the video are at world 0:01, with the recorded weights replayed.

## Limitations

- **Stills:** they catch one moment of a moving effect, so the video is the evidence.
- **Short films:** regions travel along each film's own length, so on very short films a region passes in a moment.
- **Environment:** the water and wet-ground resonance is quieter than the films at these distances; it shows most on
  nearby water and in motion.
- **Champagne:** kept to a small part of the pearl, since a warm accent elsewhere means matter changing hands.
- **Full strength:** only staged; the record peaks at 0.55.

## Next

If this is approved, the final visual freeze (the checklist item recorded in 107D), then public documentation and
submission preparation.
