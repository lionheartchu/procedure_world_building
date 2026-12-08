# 107F. Flourishing material refinement (C06)

> **Status: checkpointed as a rejected exploratory study (2026-12-07).** Design review: it overcorrected 107E,
> removing almost all of the visible chromatic richness; the review of 107E asked for less pink and less plastic, not a
> nearly colourless iridescence. Not developed further. Study 107G returns to 107E's implementation and adjusts only its
> colour. (Study 107E was checkpointed first, `7d7c65f`.)
> - **Unchanged:** the approved identities, the ecology and observer, the gathering tissue and morphology, and 107E's
>   asynchronous motion. ahab9 and the approved release are untouched.
> - **Route:** `/habitat/ahab12?eco=1`.
> - **Staging for review:**
>   - `&atmo=FL`: Neutral with Flourishing;
>   - `__ecoAtmosphere.stage({ replay: { emergence: 0.60, flourishing: 0.40 } })`: the record's strongest moment.

**The review of 107E:** its movement, asynchrony and environmental resonance were directionally approved. Its
material read as slightly artificial, pink, iridescent plastic, the broad coloured regions like a coating.

**The aim:** keep the Habitat's delicate, almost colourless translucent material, and express abundance through
optical activity rather than colour.

## What changed

**Colour: mother-of-pearl, nearly colourless** (`wzPearl`, `lib/worldZone.js`).
- Silver-pearl, ice-periwinkle and pale lavender carry it.
- Rose and champagne are only brief, faint accents in two narrow parts of the pearl (accent 0.25).
- **Where the colour lives:** at folds, curves and grazing angles, `0.04 + 0.8·path²` of its strength, where path is
  the viewing-angle term. Face-on, the film keeps its own colour and transparency.

**Activity: optical events, not coloured regions** (`lib/formMaterial.js`).
- **Each event is a swell travelling through the tissue along its own length:**
  - it develops, travels and dissipates;
  - each starts somewhere new (a golden-ratio sequence), on its own interval;
  - each body runs on its own phase, so bodies stay asynchronous (as in 107E).
- **Where a swell passes:**
  - the film turns a little from the eye, so its own edge light and its pearl come to it;
  - its face clears a little and fills with a little light;
  - **refraction-like:** its leading flank catches more light and its trailing flank less, like a lens of fluid in
    the tissue, so it reads as light travelling through the matter, without colour.
- **More events as the world flourishes:** four may run at once. Each switches on as the reading rises (from 0, 0.1,
  0.2 and 0.3 of the strength curve), so a low reading shows occasional activity and a high one many independent
  events.
- **The event's profile is a smooth bump that is exactly zero beyond its breadth,** spaced at least twice its breadth
  apart. A first version used a Gaussian that had not decayed where neighbouring events wrapped, which drew a line
  across the film.

**Environment.** 107E's patches in the water and wet ground remain, spatially varied. Through the new pearl they are
silver, ice and lavender rather than pink.

**Unchanged:**
- living films answer fully, dormant 0.6, remains 0.15;
- the strength curve (`strength^0.75`, a visual mapping only);
- the observer and `ecoDrawn` (0.55 at the record's strongest flourishing);
- the knee that keeps films below white.

**Parameters:** `FL = FLf`: colour 1.0, activity 2.0, environment 1.0, accents 0.25, interval 9 s, breadth 0.7 m.
107E's FLr, FLe and FLb remain stageable, now drawn in this material.

## Neutral, 107E and 107F, at the recorded strength

![Neutral, Emergence alone, 107E and 107F at 15:17](images/c06-s107f-comparison.jpg)

**How the figure was made.** Same camera. The two Flourishing panels replay the record's strongest moment, 15:17
(emergence 0.60 and flourishing 0.40, drawn as Emergence 0.77 with optics 0.55). Emergence alone is included to show
what Flourishing adds.

**What 107F does at this strength:**
- The pink coating is gone. The bodies keep their glass, with silver light at their rims and folds.
- In a still, 107F looks close to Emergence alone: its abundance is in the motion.

## At recorded strength and staged full strength

![107F: Neutral, recorded strength, staged full strength, two viewpoints](images/c06-s107f-strength.jpg)

**What full strength adds:** more silver at the rims and more events at once. The material stays transparent tissue.

## In motion

`docs/presentation/previews/s107f_technical_flourishing-tissue-recorded-strength-visitor_realtime-22s.mp4`, and a
`_labelled` copy:
- 22 s in real time from a visitor's viewpoint beyond colony 9, at the recorded 15:17 combination (replayed);
- several bodies, the terrain and the water.

Soft swells of light pass through the bodies, brightening, clearing and settling, each body on its own time. The
film's colour barely changes.

**A supporting measure.** The mean change between frames a third of a second apart, in the bell's region, is a rough
measure of visible activity:

| | Mean change |
|---|---|
| Emergence alone | 0.21 |
| 107E | 0.51 |
| 107F | 0.67 |

So 107F is more optically active than 107E while far less coloured. The judgement remains the video.

## Checks

- **Explore:** unchanged. Flourishing's uniforms are zero, and its water measures as the release's.
- **ahab9:** `/habitat/ahab9?eco=1` has no eco atmosphere; the optics uniform is zero; its sky is as drawn.
- **Approved identities:** their presets are unchanged.
- **Lint and build:** lint adds no warnings, and the build passes.
- **No simulations.** Stills and the video are at world 0:01, with the recorded weights replayed.

## Limitations

- **Stills under-represent it:** its abundance is in motion.
- **The lens edge:** where a swell passes over a bright crown, its leading edge can read as a soft curved edge. Its
  strength is one parameter (0.32).
- **The environment** is quieter than the films at these distances.
- **Full strength is only staged;** the record peaks at 0.55.

## Next

If this is approved, the final visual freeze, then public documentation and submission preparation.
