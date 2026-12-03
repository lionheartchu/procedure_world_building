# 89. World chromatic exploration: four directions (C06-A)

> **Status: exploratory study, kept as a research checkpoint (2026-12-03).** Your review: productive, and the world
> keeps its identity across palettes, but the four directions still feel monochromatic (an ice world, a romantic pink
> world, a sage world, a night world). Study 90 develops Opalescent Dusk, Nocturnal Bloom and Glacial Reverie's
> elevated relationship as richer colour distributions; Celadon Silence is set aside.
>
> Originally: An art-direction study of the whole world's colour. It is not
> bound to persistent, renewed or abandoned places, and it implements no ecological interpolation. C05's visual
> development is paused. This is an experimental look; nothing changes without it, and ahab9 is untouched.

*2026-12-03 · Phase II, C06-A, research branch, uncommitted. One snapshot (ahab12, world 6 h, seed 0) and one primary
visitor camera (eye 1.25 m, colony 4) for all four directions. W2, C04's farewell and Study 87's history signals are
unchanged.*

## How a direction is made

Each direction sets the world's own colour sources, element by element, with designed relationships:
- the sky, the fog and haze, exposure and the scene's lights;
- the terrain's height ramp, its light, ambient and shadow;
- the water and streams;
- the membranes' and tissue's ramps, rims and light;
- the formations' glass;
- the ground skins;
- the deposits;
- the substrate veins.

The shaders, their lighting and their optics are untouched, so this is not a filter over the frame. A colour an element
holds that a direction doesn't name is mapped, by its own lightness, onto that element's ramp. Event colours are left as
they are: E01's cue veil, signals, and the warm accents of real matter exchange.

## The Habitat as drawn (reference)

![The reference: the Habitat as drawn, world 6 h](images/c06a-study89-reference.jpg)

## A · Glacial Reverie

![A · Glacial Reverie](images/c06b-study89-glacial-reverie.jpg)

- **Palette:** glacial blue and muted cyan in the depths, basins and water; periwinkle and lavender in the middle
  tones; pale lavender-ice crests.
- **Light:** a pale warm-white key against a cool blue sky ambient (the warm–cool relationship). Pink appears only
  where light reflects: water glints, membrane rims, the sky's glow.
- **Materials:**
  - the membranes are clear icy glass with cyan-blue edges;
  - the formations run from ice through periwinkle to lavender opal, with a little rose;
  - the veins are icy pearl.

![A, from above](images/c06h-study89-glacial-reverie-elevated.jpg)

![A, its membranes close](images/c06i-study89-glacial-reverie-close.jpg)

## B · Opalescent Dusk

![B · Opalescent Dusk](images/c06c-study89-opalescent-dusk.jpg)

- **Palette:** dusty lavender and mauve ground; slate-blue shadows, water and basins; pearl-rose crests. The sky moves
  from a champagne-rose horizon through dusty lavender to a slate-blue zenith.
- **Light:** a champagne key with a lavender ambient, so the rose lives in the light and the depth, not on every surface.
- **Materials:**
  - pearl membranes with champagne rims;
  - formations of pearl, rose, champagne and lavender opal over a blue undertone;
  - pearl veins.

![B, from above](images/c06f-study89-opalescent-dusk-elevated.jpg)

![B, its membranes close](images/c06g-study89-opalescent-dusk-close.jpg)

## C · Celadon Silence

![C · Celadon Silence](images/c06d-study89-celadon-silence.jpg)

- **Palette:** muted celadon flats, pale mineral-green to pearl crests, grey-teal depths, jade water. Misty lavender
  holds the green: in the shadows, the sky's zenith, the membranes' rims and the veins' core.
- **Light:** a pearl key with a grey-celadon ambient.
- **Materials:** pale jade-pearl membranes; formations of celadon ice, misty lavender opal and pearl.

## D · Nocturnal Bloom

![D · Nocturnal Bloom](images/c06e-study89-nocturnal-bloom.jpg)

- **Palette:** deep indigo-violet ground and air, with dark basins. A dark indigo fog carries the depth.
- **Light:** a silver moonlight key. Icy rims catch the light on the membranes and crests; a restrained rose sits inside
  the membranes.

## Assessment

**B, Opalescent Dusk, is the strongest.**
- **Strengths:** it is the most emotionally coherent. A warm champagne light falls over slate-blue shadow, and the pearl
  membranes and rose-mauve ground belong to the same evening. From above, the lit ground and blue shadows keep their
  depth.
- **Weak:**
  - the near ground is fairly even mauve;
  - it stays closest to today's lavender family.

**A, Glacial Reverie, is the cleanest departure.**
- **Strengths:** hydrated and cool. Its membranes read as clear ice, and from above its dark teal basins under a pale
  ice horizon give the strongest depth.
- **Weak:**
  - the ground is a little flat blue-grey;
  - its pink reflections are sparse.

**C, Celadon Silence, is the most unfamiliar.**
- **Strengths:** quiet, and held between celadon and lavender.
- **Weak:**
  - large areas of ground lean grey-sage;
  - the sky is pale grey-celadon;
  - it has the least depth.

**D, Nocturnal Bloom, is beautiful close up.** Its membranes catch light against the dark, but at landscape scale the
darkness flattens the ground. Some deposits keep a saturated blue.

**Common to all four:**
- **E01's pink cue veil is unchanged.** It is an ecological signal; in A and C it reads as an off-palette accent.
- **The look sets colours, not optics.** D's darkness comes from palette and exposure, not from new lighting.

## Next (approval needed)

1. **Choose a direction to develop, or two to carry forward.** Recommended: B, with A as the alternative.
2. **One refinement pass on the chosen direction:**
   - the ground's variation and depth;
   - the place of the cue's colour within it;
   - the membranes' material at close range.
3. **Only afterwards,** return to C05's historical differentiation within the chosen world.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/worldLook.js`: the four directions and their applier;
  - `react-app/src/components/WorldLook.jsx`: the live switch;
  - `Habitat.jsx`: `?world=`, and the ground descriptor registered so the terrain and water copy the look each frame.
- **To view:** add `?world=A`, `B`, `C`, `D` or `ref` to a Habitat route, for example `/habitat/ahab12?at=21600&world=B`.
  `window.__worldLook.apply(...)` switches live. Materials made later take the look within two seconds.
- **Images:** `images/c06a-study89-reference.jpg`; the directions `c06b`–`c06e`; elevated and close views for B (`c06f`,
  `c06g`) and A (`c06h`, `c06i`).
- **Captures:** `research/c04/capture/study81-83/farewell.mjs`, mode `c89` (with `EXTRA='&world=ref'`).
- **Compute:** about 14.5 minutes of rendering, one headless page at a time (five loads at world 6 h). No simulation
  batches.
