# 107K. Iridescent air (C06): tried, not adopted

> **Status: checkpointed as a documented exploratory study, not adopted (2026-12-07).** A completed negative result:
> Study 107J is the final visual baseline (the final visual freeze, declared 2026-12-07). No code from 107K remains.

**The question:** could the air carry occasional passages of flowing iridescent colour during Flourishing, within the
existing E01 language, without more or thicker wisps and without more opacity?

## The existing air (inspected first)

The Habitat's air is E01's iridescent medium (`components/AirWisps.jsx`, `airMedium: 'fine'`, inherited through B03).
E01's record (`docs/Working_Checklist_2026-11-23.md`, E01) sets the constraints:
- **Iteration 1** had broad cyan and pink washes, from more mist and a composite chroma of ×1.5. You found it
  plasticky and hard to read, with blurred dots in the sky.
- **Iteration 2 (the accepted fine medium):**
  - fine threads, mist cut to 6%;
  - the composite's chroma ×1.15, with a 20% pearl wash;
  - iridescence only in sparse passages where the air's own stain rises (silver-blue, lavender, pale rose, pearl,
    pale cyan).

**Isolating it.** Hiding the rest of the scene breaks the air: it composites from depth-dependent and previous-frame
buffers. It was isolated instead by subtraction: each frame rendered with and without the air layer in one session, the
difference amplified ×5.

![What the air adds (×5): 107J, moderate and expressive, visitor and wide views](images/c06-s107k-air-isolated.jpg)

**What the isolation shows.** In the pale Habitat the air is sparse and faint:
- a few pale strand groups near the ground in the visitor view;
- pale streaks over the ground in the wide view.

On average it adds 0.7 grey levels to the visitor view and 2.6 to the wide view.

## What was tried (E01's language only)

**In the strands (the fine medium's colour):** under Flourishing, where the air's stain rises, colour came from a
slowly travelling field over the world rather than from each strand, so neighbouring strands shared one colour. The
aim was soft, elongated passages that emerge, travel and dissolve. The iridescent passages were also a little fuller
and more frequent.

**In the composite:** more of the air's own chroma (×1.15 up to ×1.8) and less pearl wash.

**Levels:** moderate and expressive.

**Unchanged:** the number and thickness of wisps, their opacity and brightness, and the airborne matter.

## Result

At the recorded strength (Emergence 0.77, Flourishing 0.55) neither level is perceptible.
- **At the same instant:** an extreme ×8 test changed the wide view by only 0.99 grey levels on average. The strength
  reached the shaders; the air simply carries too little light for its colour to read.
- **In real time:** the comparison video (107J against expressive, visitor and wide) shows no visible difference. Its
  sequences ran one after another in one session, so their small pixel differences are the world moving on.

**The conclusion:** chromatic richness in this air needs more presence (opacity, brightness, or more or thicker wisps),
which this brief rules out, or a new system, which is out of scope. Per the stopping rule, **107J is retained.**

**Review material:**
`docs/presentation/previews/s107k_technical_iridescent-air-107J-vs-expressive-visitor-wide_realtime-7s_labelled.mp4`.

## Next

**The final visual freeze, with 107J as the visual state.** Then public documentation and submission preparation.
