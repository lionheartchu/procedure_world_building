# 91. Residual Afterglow: global ecological decline (C06)

> **Status: exploratory checkpoint; the preferred Afterglow visual direction (2026-12-04).** Your review: a promising
> direction, for its twilight atmosphere, its nuanced colour relationships and its preservation of the native Habitat.
> Kept as a visual checkpoint; no further major colour pass for now.
> - **Not approved live behaviour.** Its one staged value drives every layer at once, global and individual alike. In a
>   live system a resident's own light and movement would follow its own condition, and the atmosphere the collective
>   condition (Study 92 investigates the latter).
> - The endpoint is staged for a visual study (`decline`: 0 the Habitat as drawn, 1 the endpoint), not a simulated
>   condition. It is not integrated into the live ecology.
> - The Global Vitality Index and any live mapping are not part of this study. The approved release is untouched.

*2026-12-04 · Phase II, C06, research branch, uncommitted.*
- **Snapshot and cameras:** ahab12 at world 6 h, seed 0, with Study 89–90's cameras plus a close view of colony 12's
  awake resident.
- **Unchanged:** the simulation, matter conservation, W2 weathering, the resident state machine, the approved farewell
  and the exchange mechanisms. Event colours are unchanged too: the cue's veil, signals and the warm accents of real
  matter exchange.
- **Reference:** the palette and light follow `docs/dust_ref1.jpeg`.

## The three scales, and what this study covers

The decline has three scales:
- **Individual vitality:** each resident's own state, drawn by its fill.
- **Local history:** each place's past (C05).
- **Global condition:** the whole world's state.

This study covers only the global condition, and only its endpoint.

The decline acts on every layer through one value:
- At 1, every element takes the endpoint's materials and light. In between, each one interpolates from the Habitat as
  drawn.
- Living residents are weakened in how they are drawn. Their stage, matter, timing and ending remain the simulation's.
- Ended contours, and the farewell they play when the simulation ends a resident, are left out.

## What changes, layer by layer

### Atmosphere and light

**Sky.** A twilight gradient runs from a warm peach horizon through rose and mauve to a dusky blue-violet above. The
warm glow lies along the horizon, toward the light.

**Key light.**
- It falls lower, at the same bearing: its elevation drops from 27° to 14°.
- Its colour is a pale warm peach, against a cool blue-violet sky light.
- On the ground, this low light is held to the faces turned toward it, and the rest is left to the sky's cool light.
  This is the twilight's warm–cool relationship. Because it follows the relief's own normals, the colour belongs to the
  landscape.

**Haze and motes.** A dusty violet haze fills the air, and the suspended motes are faintly warm.

### Terrain, water and deposits

**Relief and depth.**
- Basins and water deepen to indigo, and the land is lilac-violet.
- Exposed slopes catch the warm light, shadowed ground turns cool blue-violet, and crests are pale peach-lilac.
- Accumulated matter is a pale lilac-pearl, and the deposits are weathered pale mineral layers.

**Water.** Deep water reflects the warm horizon.

**Fine dust.**
- Sparse dark specks lie on the ground, most of them very fine.
- They gather in slow drifts and where matter has accumulated. None lie on steep faces or under the water.
- They fade out where a speck would be finer than a pixel, so they never shimmer. As a result they show only within a
  few metres.

### Colony structures and formations

**Structures** are less vital and more fragile, with their translucency kept.

| Element | Change at the endpoint |
|---|---|
| Membranes | Held light 35% lower, glow 40% lower; thinner (30% less body away from the edges), so clearer rather than milky; edges and folds keep their light |
| Solids | Glassy light 45% lower; a fine pale dust settled on upward faces |
| Tissue and halos | Quieter |

**Formations** are thinner, quieter and dusted.

| Element | Change at the endpoint |
|---|---|
| Body | 20% thinner where clear |
| Light passing through | 45% lower |
| Luster | 50% lower |
| Glints | 35% lower |
| Surface | Fine pale dust in slow patches on upward faces |

### Living residents

Living residents are weakened, not dying.

**Light.**
- Held light is 35% lower, glow 40% lower and rim 35% lower.
- The body is 12% thinner.
- They are never milky or frosted, which is how an ended contour looks.

**Movement and tension** (drawing only):
- Tension is 30% softer, so the residents gather more slowly and draw down a little further.
- Breath is 35% shallower and its period 1.5× longer.
- They answer the air more slowly: half the speed and 20% less.
- They bow a little more: 0.08 rad more at the foot and 0.12 rad more at the crest.

**Measured on colony 12's awake resident (#23), over 12 s of the drawing clock:**

| Measure | Habitat as drawn | Endpoint |
|---|---|---|
| Gathering range (breath included) | 0.055 | 0.031 |
| Bend at the foot (rad) | 0.75 | 0.83 |
| Crest fold (rad) | 0.67 | 0.79 |
| Rim | 0.30 | 0.195 |

Across the scene, all 113 ended contours carry a decline share of 0.

## The Habitat as drawn and the endpoint, at visitor height

![The Habitat as drawn, world 6 h, colony 4](images/c06s-study91-native.jpg)

![Residual Afterglow, the endpoint (decline 1.0)](images/c06t-study91-afterglow.jpg)

![Halfway (decline 0.5)](images/c06u-study91-afterglow-stage-half.jpg)

## From above (several colonies)

![The Habitat as drawn, from above](images/c06v-study91-native-elevated.jpg)

![Residual Afterglow, from above](images/c06w-study91-afterglow-elevated.jpg)

## Close: residents and the larger membranes (colony 12)

Colony 12 is shown here because at world 6 h almost every resident is dormant; its #23 is the one awake (holding).

![The Habitat as drawn, colony 12 close](images/c06x-study91-native-close.jpg)

![Residual Afterglow, colony 12 close](images/c06y-study91-afterglow-close.jpg)

## Preview (motion)

Both clips cover 10 s in real time at colony 12 (world 6:00:00 → 6:00:10), from a visitor's slow sideways drift. They
are in `docs/presentation/final/media/`:
- `ahab12-afterglow_experience_colony12-residents-twilight_realtime.mp4`: the endpoint, canvas only.
- `ahab12-afterglow_compare_native-vs-afterglow_colony12-residents_realtime.mp4`: side by side and labelled, with the
  same camera and the same world seconds.

## Assessment

**What works.**
- **The twilight relationship.** Sky, ground, water and membranes share one twilight. The warm horizon and the warm
  light held inside the large membranes sit against cool violet ground. Of the four views, the close view at colony 12
  comes nearest to the reference.
- **From above.** The relief and the basins' depth are kept. Warm-lit slopes stand against cool shadow and deep indigo
  water, and the whole reads as ancient and melancholic, not dead.
- **Distinct, yet the same world.** It is not a grey overlay. Measured against the Habitat as drawn:
  - mean luminance is about 10% lower;
  - mean saturation is 12–16% lower;
  - the share of deep shadow is unchanged.
- **Residents.** They read as weakened but alive. Ended contours and the farewell are untouched.
- **Staging.** It is continuous: at 0.5 the scene reads as evening approaching.

**Weak (honest).**
1. **Visitor height.** At visitor height the near ground is a fairly even lilac-violet. The warmth sits mostly in the
   sky and the membranes, and is "confined to the horizon" more than the brief wants. In these cameras the light falls
   from behind and to the side, so flat near ground faces it only weakly.
2. **Colony 4's architecture.** Against the paler twilight ground, its membranes read paler and a little milkier than
   in the Habitat as drawn.
3. **Residents in stills.** Their weakening is subtle in stills. It is legible mainly in motion, and side by side.
   Only one resident is awake in these views.
4. **Large architecture.** It still holds strong light where many films overlap.
5. **Dust.** It is visible only within a few metres, by design. At visitor distance the ground's dust hardly reads, and
   the formations' dust is barely visible.

## Refinements (deferred)

No major colour pass for now (your review). Kept here as notes:

1. **Warmth at visitor height.** Let exposed near ground catch the low light; try a low-angle sheen on light-facing
   relief, or a view with the light ahead, so membranes are backlit as in the reference.
2. **Membranes at close range.** Clearer interiors against the twilight ground. Cap the held light where structure
   films overlap.
3. **Residents.** A stronger weakened cue that reads in stills without resembling a contour, for example a slightly
   lower crest and fuller, slower folds. Judge it with a walk past several awake residents (another snapshot time has
   more of them).
4. **Dust.** Somewhat larger, sparser specks in the mid-distance, keeping the no-shimmer limit.

## Capture note: the wind medium in frame-stepped clips

The AirWisps (the wind medium) are drawn from their own motion, so a frame drawn with no time advanced loses them.

**The first takes.** The harness's manual render after the loop's frame sometimes followed an extra zero-delta frame.
The wisps then dropped out of single frames, in the Habitat as drawn as well.

**The fix.** The clips keep the render loop's own frame, the one that consumed each tick (a `gl.render` wrapper). The
haze band held steady over all 300 frames.

This is a property of the capture method, not of the Habitat, whose frames always advance.

## Files

**Code (uncommitted):**
- `lib/worldZone.js`:
  - the staged decline values `uWZd`;
  - the twilight light `uWZq.w`;
  - the ground's dust `wzDust`;
  - `setWorldZone(z, t)`.
- `lib/worldLook.js`:
  - the Residual Afterglow look `AG`;
  - staged application `applyWorldLook(scene, gl, name, t)`;
  - a look's own light direction.
- `components/WorldLook.jsx`: `stage`, and `apply(name, stage)` live.
- `Habitat.jsx`: `?decline=`.
- `components/Terrain.jsx`: the twilight light and the dust.
- `lib/formMaterial.js`:
  - structures (solid, film, tissue, halo);
  - residents (`uDeclineR`, compiled with `WEATHERING`, 0 once ended).
- `lib/accretedMaterialV8.js`: formations.
- `components/LifecycleLayer.jsx`: the residents' drawing.

Without `?world=`, or with any other look, nothing changes.

**To view:**
- `/habitat/ahab12?at=21600&world=AG` (the endpoint);
- add `&decline=0.5` for halfway;
- `window.__worldLook.apply('AG', 0.3)` live.

**Images:** `images/c06s`–`c06y`.

**Captures:** `research/c04/capture/study81-83/farewell.mjs`:
- `c91`: stills (`STAGES=ref,AG@0.5,AG`, `RID=12:23`);
- `c91tune`: variants applied live;
- `c91probe`: the residents' drawing and every resident's share;
- `c91clip`: the preview.

**Compute:** about 20 page loads at world 6 h, each about 3 minutes, one at a time: about 65 minutes of rendering.
- About 25 minutes of that went to finding the capture artefact.
- There were no simulation batches. The world ran for at most 10 s.
