# 81. The farewell: the end of a resident's life, two directions (C04)

*2026-12-02 · Phase II, C04, research branch. An art-direction and motion study on ahab12's resident 12:2, a colony 12
founder that ends at world 35 min 41 s. The study builds on doc 80; nothing is applied across the world. The W2 rule and
its rate are unchanged. The ahab12 checkpoint (`3938cd7`) is untouched, as are ahab9, ahab11 and the release. This work
is uncommitted, beside doc 80's uncommitted study, whose styles still work.*

![Two directions, seven moments each](images/c04f-farewell-sequences.jpg)

**Previews** (`presentation/final/media/`, 17.8 s each, with `_labelled` copies):
- `ahab12_technical_farewell-expressive_colony12-resident2_visualclock.mp4`
- `ahab12_technical_farewell-mineral_colony12-resident2_visualclock.mp4`

Each preview runs in two parts:
1. **1.3 s of the world's own time** (×1.5), while it lives.
2. **From the moment the simulation ends it**, the world is held and the farewell is drawn by a **visual study clock**,
   not the simulation. The parts are its last breath (3.2 s), surrender (4 s), dissolution (4.3 s) and rest (4.5 s).

![At visitor distance](images/c04f-farewell-visitor.jpg)

## The two directions

**Expressive farewell** (presence → farewell → dissolution → quiet continuity):
- **Last breath:** the dormant hood rises into one tall, luminous arc. Its folds are restored and open, a soft wave
  travels up it, and a rose flush with a champagne glint flows along its folds. It is the climax, and at visitor
  distance it is the brightest form in the colony for a moment.
- **Surrender:** it loses tension. It sags from its foot and its crest curls inward into a hood. Rose pearl settles
  into the material in slow marbled swirls, like the frosted-glass ruffle.
- **Dissolution:** it recedes from its thin edges and the flat membrane between its folds. The folds hold longest, so
  for a while a delicate rib skeleton remains, with a glassy frost on the receding edge and the colour cooling to
  dusty lilac.
- **Resting trace:** what remains lies down and softens into a low, feather-like imprint of its folds. A pearl warmth
  gives one slow pulse, then fades into the violet ground.

**Restrained mineral:**
- A smaller last breath and a slower settling.
- Frosted blush pearl, with A's nacre sheen in its growth lines.
- It recedes softly and evenly from its edges as one body, with no skeleton.
- It settles into a low frosted shape, and that shape fades.

## Assessment

- **The expressive farewell is the stronger result.** It reads without labels, close up and from walking height. The
  sequence feels like one organism letting go rather than a material being switched. The rib skeleton is the most
  beautiful moment (the folds outlasting the membrane), and the last breath gives the event the weight the brief asks
  for.
  - **Risks:** the resting imprint can read as a feather or comb.
  - **Across the world**, many bright last breaths could become busy. Deaths are rare, and that should be checked on
    a walk.
- **The restrained mineral is elegant and calm** and fits the Habitat's quiet register, but its later stages again
  depend on fading, and at visitor distance it reads mostly as a pale settling hood.
- **Colour** now flows through the membrane's own light: lavender, then rose pearl and champagne, then dusty lilac and
  frost, then pearl warmth. Earlier passes changed only the sheet's surface colour, but almost all of a thin
  membrane's visible light is what it holds and passes on. That is why doc 79/80's milk and nacre read so weakly.
- **The ecological rule is unchanged.**
  - The last breath begins at the simulation's own end event, never before it.
  - The pulse is a drawing gesture; no matter moves.
  - During the farewell the body is drawn whole: the lace marks where its films came away (the release record) are
    not shown.

## Binding it to ecological time (proposed, not yet seen running)

Without the clock, its phase follows the world:
- the last breath over the first 20 s after its end;
- surrender over the next 2 minutes;
- dissolution as its labile matter leaves (about 15 min);
- rest as its remnant goes (hours).

So a visitor nearby sees the breath and the surrender at once, and the dissolution within a visit. The resting trace
lasts as long as its matter does.

## Next (each needs your approval)

1. Choose the direction (recommended: the expressive farewell). Refine it:
   - the resting imprint softer and less comb-like;
   - the last breath a little less bright if it reads as loud at world scale.
2. Bind it to ecological time on this resident in the running world, then a walk past two or three deaths.
3. Only then, every contour in ahab12 behind one flag. C05 is not started.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/formMaterial.js`: the `WEATHERING` farewell terms (the breath's wave, folds and ridges, the
    colour journey in the membrane's held light, dissolution following its folds, the resting pulse);
  - `react-app/src/components/LifecycleLayer.jsx`: `FAREWELLS` and `farewellLook` (posture, folds, breath, colour,
    dissolution and presence by phase; the farewell owns its presence and keeps its body whole).
- **To view:** `/habitat/ahab12?weatherLook=12:2&weatherStyle=farewell|mineral`. `window.__weatherLook.clock = 0..4`
  sets the study clock.
- **Images:** `images/c04f-farewell-sequences.jpg`, `images/c04f-farewell-visitor.jpg`.
- **Media:** the four previews above, with rows in the media README.
