# Architecture and interface

How Residual Ecology is put together: its views, where state lives, how the world is derived, how the Habitat runs and
draws its simulation, and which spatial issues are known. The sections grew study by study; this overview is the map.
The learning journey is told in the [course booklet](booklet/layout/residual-ecology-booklet.pdf), and every study is
listed in the [study archive](studies.md).

## Overview

Explore and the Habitat are one world entered two ways. Both derive it with the same code from parameters and seeds;
the Habitat pins those, runs a live simulation on the world, and draws what the simulation does.

| Part | What it does | Code |
|---|---|---|
| **World generation** | Base field, relief, water veins traced and carved in, sediment history, world data, then colony placement and forms, in that order; deterministic for given parameters and seeds | `lib/deriveWorld.js` (the whole chain as one pure call), `lib/field.js`, `lib/streams.js`, `lib/worldData.js` (with the sediment model, `lib/sediment.js`), `lib/scatter.js` |
| **Explore** (`/`) | The whole world as a design tool: change a parameter or a seed and the chain runs again | `App.jsx`, `components/Scene.jsx` and the panels; from [Views](#views-explore-then-the-studies) to [Explore's panel](#explores-panel) |
| **The Habitat** (`/habitat/<key>`) | The world in first person. Each space in `SPACES` pins the world and chooses which rules and layers run; `/habitat` opens `FEATURED` | `Habitat.jsx`, `lib/habitat.js`; [The Habitat](#the-habitat-habitat-v0-at-habitatv0) |
| **Procedural generators** | Membrane and tissue form: blooms, sheets grown and tensioned by a solver, surface nets over implicit fields, grown membranes | `lib/morphology*.js`, `lib/sheetSolver.js`, `lib/isosurface.js`; the [procedural generators guide](guide/procedural-generators.md) and [Membrane morphology](#membrane-morphology-studies-2828k) |
| **Live simulation** | Lifecycles on a fixed 0.1 s step (release, drift, deposition, uptake, dormancy, waking, birth), cues in the air, exchange B through the tissue, a conserved matter ledger and the consolidation record | `lib/lifecycle.js`, `lib/morph.js`, `lib/support.js` |
| **Rendering** | Draws the simulation's state each frame: membranes and films, the air, the tissue, the accreted formations, materials and optics. The formations and the residents' response to a visitor are drawn only; the simulation reads neither | `components/ScatterLayers.jsx`, `LifecycleLayer.jsx`, `AirWisps.jsx`, `SupportLayer.jsx`, `AccretedHabitat.jsx`; `lib/accretion*.js` |
| **Headless research** | The same modules run in Node, without drawing, for long and exact runs | [`research/`](../research/README.md) |

**The course final.** `/habitat` opens ahab9 ([Study 74](74-accreted-habitat-colour-harmony.md)): the Accreted
Habitat in its final material, with lifecycle A and its material cycle (studies 40–45), exchange B through the tissue
(B01–B03), and the accreted formations grown from the consolidation record (studies 64–74). Its parts are documented
below, in the order they were built.

**The extended research.** After the Final Review, on their own routes and never featured. Their mechanisms are
documented in their studies rather than here.

| Space | Adds | Code | Studies |
|---|---|---|---|
| ahab10 | A long-term hierarchy of formations | `accreted.kit: 8`, `lib/accretionV8.js` | [75](75-accreted-habitat-long-term.md) |
| ahab11 | Renewal: new residents from what earlier lives left | `RENEW` in `lib/lifecycle.js` | [76](76-ecological-continuity-renewal.md), [77](77-ecological-continuity-ahab11.md) |
| ahab12 | Renewal, with the remains of ended lives weathering back into the ground | `renew.weather`, `WEATHER` in `lib/lifecycle.js` | [78](78-weathering-material-recycling.md)–[85](85-farewell-in-ecological-time.md) |
| ahab12 `?eco=1` | The living world: an empty colony reclaims its ground and seeds a founder and a companion; the gathering tissue across the world; an observer of the ecology's condition, and the atmosphere drawn from it | `lib/c2page.js` with `research/c06/c2reach.mjs`; `lib/tissueAnatomy.js`, `lib/foragingBody.js`; `lib/ecologyObserver.js`; `lib/worldLook.js` | [95](95-functional-collective-body-store.md)–[97](97-nurturing-tissue.md), [102](102-spatial-foraging-anatomy.md)–[106](106-living-world.md), [107](107-recurrence-coherence-atmosphere.md)–[107L](107L-air-morphology.md) |

Other research views are off unless asked: `?world=` (world looks, studies 89–91), `?collective=live` (studies 93–94)
and `?anatomy=` (Study 98).

**Contents**
- [Views: Explore, then the studies](#views-explore-then-the-studies)
- [State](#state)
- [The world, derived](#the-world-derived) · [What each Explore control does](#what-each-explore-control-does)
- [Three processes that are easy to confuse](#three-processes-that-are-easy-to-confuse)
- [Explore: consistent while it changes](#explore-consistent-while-it-changes) · [Explore's panel](#explores-panel)
- [Study 10: the lifecycle demo](#study-10-the-lifecycle-demo-dev-flag) · [Study 11: first-person presence](#study-11-first-person-presence-dev-flag)
- [The Habitat](#the-habitat-habitat-v0-at-habitatv0): routes and parts
  - [Spatial studies and the M series (studies 13–27)](#spatial-studies-and-the-m-series-studies-1327)
  - [Membrane morphology (studies 28–28K)](#membrane-morphology-studies-2828k)
  - [Integration, legibility and hierarchy (studies 30–36)](#integration-legibility-and-hierarchy-studies-3036)
  - [One real signal, E01 and B01–B03 (Study 39 on)](#one-real-signal-e01-and-b01b03-study-39-on)
  - [The Core studies and the Accreted Habitat (studies 51–75)](#the-core-studies-and-the-accreted-habitat-studies-5175)
  - [Lifecycle states, exchange and mutual support (studies 40–42)](#lifecycle-states-exchange-and-mutual-support-studies-4042)
  - [The material cycle and demand–supply recovery (studies 43–45)](#the-material-cycle-and-demandsupply-recovery-studies-4345)
  - [A01, E03 and A02](#a01-e03-and-a02)
  - [Study 29: 28E in the Habitat](#study-29-28e-in-the-habitat)
- [Saved configurations](#saved-configurations)
- [Known limitations, deferred](#known-limitations-deferred) (Explore, measured in October 2026)
- [How changes are verified](#how-changes-are-verified)

## Views: Explore, then the studies

The app opens on **Explore**: the complete world as one place. The studies
it grew from are behind a quiet **Studies** menu under the title, each still
its own view with its own panel, unchanged.

| View | What it shows | Panel |
|---|---|---|
| **Explore** (default) | The complete world: terrain, water, streams, colonies with every form, tissue, branching, accumulated light, the air. The same scene and world as the Scatter study with all languages shown | `ExplorePanel` |
| Field (studies 01–02) | The terrain and the **live** sediment simulation (Run / Reset) | `SidePanel` |
| Volume (study 03) | The volume study: its own suspended mass, its own seed. Not part of the world | `VolumePanel` |
| Shaders (study 04) | Three material readings of the same terrain | `ShaderPanel` |
| Scatter (study 05) | The complete world with the study's tools: one language at a time, its rules and its suitability map | `ScatterPanel` |

Explore is not a second world. It is the same `Scene`, the same state and the
same derivation as the Scatter study (`scattering` is true for both), with
the colony always shown whole.

The **Library**, saved configurations, is secondary: its toggle appears
with the Studies menu or in any study, not in Explore's exhibition view.

**The Atlas** (`/atlas`, local first pass, 21 October 2026). An editorial
archive on pages of its own: a landing, a portal of five chapters, and the
chapters.
- **Entry:** the Atlas tab beside Explore, or the title.
- **Routing:** `Root.jsx` chooses the Atlas or the app by the URL's path
  (`lib/route.js`). Both load lazily, so the Atlas loads no 3D scene and the
  app's own state is untouched.
- **Content:** in `src/atlas/content.js`, from the project's documents and
  images. What it uses, and what is missing, is in
  [`atlas-content.md`](atlas-content.md).

## State

All of it lives in `App.jsx`, one group per concern. Explore writes the same
groups the studies do; nothing is copied.

| State | Contents | Written by |
|---|---|---|
| `params` | World seed, landform scale, detail scale and amount, shaping and amount, elevation, water level, grid resolution | Field panel; Explore (all but detail scale and amount, and grid resolution) |
| `simParams` | Flow, deposition, supply | Field panel; Explore ("Record process") |
| `scatterParams` | History, colony seed, language amounts, streams, air, growth, solo view | Scatter panel; Explore (all but structure reach, air curl, wisp strength and the solo view) |
| `shaderParams` | Material mode and its controls, water | Shaders panel |
| `volumeParams` | The volume study | Volume panel |
| `view`, `running`, `growing`, `wireframe` | The current view, the live simulation, Grow, W | Menu, panels, keyboard |

## The world, derived

Verified from the code (October 2026). Capitals are controls; arrows are
direct dependencies.

```
WORLD SEED ──┐  (also seeds the relief and the streams)
LANDFORM ────┼─► base field ─► relief (built around WATER LEVEL) ─► streams (ELEVATION, WATER LEVEL, VEINS) ─► carved FIELD
WATER LEVEL ─┘                                                                                                    │
     ┌───────────────────────────────┬──────────────────────────────┬──────────────────────────────────────┤
     ▼                               ▼                              ▼                                      ▼
terrain mesh · water plane     live Field simulation (reset)  HISTORY: the sediment model run headless   air floor (this field, no sediment lift)
                                                               ◄ History seconds · RECORD PROCESS · water level
                                                                    │ sediment
                                                                    ▼
                                         world data: shore · slope · record · flow · colony field ◄ COLONY SEED, ELEVATION
                                                                    ▼
                                         colony sites → members · residue ◄ LANGUAGES (members only), streams as no-go zones
                                                                    ▼
                                 forms and tissue · branching (the first colony) · accumulation light · colony air
GROWTH / Grow ─► when forms, tissue, branching and the ground light appear (nothing is rebuilt)
AIR, HAZE ─► dust, wisps, haze and colony-air settings, in every view (nothing is rebuilt)
UNDERWATER VISIBILITY ─► how the ground below the water line and the water's veils are drawn, Explore only (nothing is rebuilt)
?lifecycle=1 (dev flag, Explore only) ─► staggered residents of colony 0 lie down and release films; settled matter goes to a live residual
                                         beside History (never into it), and new residents form where History + that residual allow, taking it up
```

Volume has its own density field and its own scene; it shares only the
palette and the atmosphere's look.

### What each Explore control does

"Rebuilds the world" means the terrain, a reset of the Field study's live
simulation, History, world data, placement, forms, branching, accumulation
light, and the air's particles (which respawn).

| Control | Directly changes | Downstream | When | Same state as |
|---|---|---|---|---|
| World seed | the base field, relief and streams | rebuilds the world | on release | Field: Seed |
| Elevation | the vertical scale | **also the carved field** (streams are traced and carved in world units), so it rebuilds the world; slopes in degrees change, so colonies can move | on release | Field |
| Water level | the water line | **reshapes the land itself** (relief is built around it), so it rebuilds the world; the water plane moves | on release | Field |
| Landform scale, operation and amount | the base field | rebuilds the world | on release (operation: on choice) | Field |
| Streams, stream flow | the carved channels | rebuilds the world, in every view; colonies keep clear of streams | on release | Scatter study |
| History | the seconds of the headless record | recomputed **from nothing**: the visible sediment lift, world data, placement onward. Not the live simulation, not the air floor | on release | Scatter study |
| Flow, deposition, supply | the sediment model's rules | History onward; also the rules of the Field study's live simulation from then on (without resetting it) | on release | Field: Simulation |
| Colony seed | the colony field and placement | colony sites, members, branching. The terrain and History are kept | on release | Scatter: Scatter seed |
| Structure, membrane and residue amounts; residue accumulation | placement | members, residue, light, branching (structure amount and residue accumulation also feed it), colony air. **Colony sites unchanged** | on release | Scatter study |
| Membrane openness | a shader value | nothing rebuilt | live | Scatter study |
| Growth, Grow | the emergence clock | forms, tissue, branching and the ground light appear over 42 s. Nothing placed differently | live / on action | Scatter study |
| Air density | how many dust grains are drawn | nothing rebuilt | live, every view | Scatter study |
| Haze, drift, wisps, colony air | the air's settings | nothing rebuilt | live, every view | Scatter study |
| Underwater visibility | three shader values: the ground below the water line, the basin water's veil, the stream water's veil | nothing rebuilt; nothing above the water line changes | live, **Explore only** | Explore's own (`scatterParams.underwater`); the studies never receive it |

Interactions worth knowing:
- **Elevation and water level are not visual scales.** Both move streams and
  colonies.
- **Water veins are a world control.** Changing them resets the Field study's
  live simulation.
- **The live simulation and History are separate.** Running the live one never
  changes Explore; they share only their rules.
- **Only the colony seed, History, the landform and the water move colony
  sites.** The languages change what each colony grows.
- **The air does not follow Growth.** Colony air bends around colonies that
  have not emerged yet.
- **Controls left to the studies keep working on the same state.** Detail
  scale and amount (Field), structure reach (Scatter, under Bridgework), and
  air curl and wisp strength (Scatter) still shape Explore's world when set
  there.

## Three processes that are easy to confuse

| | What it is | Where |
|---|---|---|
| **Live simulation** (Run, Pause, Reset) | The sediment model stepping in real time | Field and Shaders. Paused while Explore or Scatter is shown, resumed on return |
| **History** | The same model run headless and deterministically for N seconds from nothing: the record the colonies are placed on | Explore and Scatter. Running the live simulation never changes it; changing Flow, Deposition or Supply does |
| **Growth / Grow** | An animation of emergence over the forms already placed: when they appear, never where | Explore and Scatter |

## Explore: consistent while it changes

The world is rebuilt from scratch when anything that shapes it changes:
field, streams, History, placement, accumulation, branching. That takes
roughly 0.2 s in the pipeline, plus about 0.3 s of branching and the
geometry, and it runs on the main thread.

Explore therefore applies those controls **on release, all at once**:
- **Regenerating controls.** Anything in `params` or `simParams`, and the
  scatter keys in `RECOMPUTE_KEYS`: while a hand is on one, its value is
  staged (the panel shows it, the world keeps the last applied state). When
  it lets go, everything staged is applied in one state update; the panel
  reads "Regenerating the world…" first.
- **Live controls.** Growth, membrane openness, the air and Underwater
  visibility move uniforms only, and act at once.
- **Every stage comes from one applied state.** All stages of the world are
  memoised from the applied state and derived in the same render. Changes
  to scatter keys still pass through `useDeferredValue`, as in the studies.
- **Branching follows the placement.** The colony's branching is built from
  the same deferred values as the placement (`layerParams`), not from the
  newest slider value. Before, for one render it grew on the old colonies
  with the new seed. This also applies in the Scatter study, where it
  removes that transient and the wasted rebuild; the final state is
  unchanged.
- **Explore draws the terrain at the default grid resolution.** The colonies
  sit on the exact field, so the Field study's coarser grids would leave
  them floating or sunk. The grid control stays in the Field study.

The scene can therefore show the old world or the new one, never a
mixture. The studies keep their own behaviour: their panels write directly,
live, as before.

## Explore's panel

Five sections in the order the world is made: three that make it, then two
that change how it is seen. The panel is a list of controls, not of notes:
one word beside each section's title says what kind of change it holds, and
what follows from what is in tooltips (on the section title, on each
collapsed group and on each control).

| Kind (the word shown) | Meaning (its tooltip, shortened) | Sections |
|---|---|---|
| **regenerates** | Applies on release; the world is built again from it | World, Life |
| **rewrites record** | Applies on release; the record is laid down again and the colonies placed on it; the ground stays | Record |
| **view only** | Acts at once; how the world is seen, never what it is | Emergence, Atmosphere; World's Water appearance group |

| Section | Shown | Collapsed |
|---|---|---|
| World | World seed | **Landform:** elevation, water level, landform scale, operation and amount (the operation's note is its tooltip here). **Water veins:** streams, stream flow. **Water appearance** (view only): Underwater visibility |
| Record | History | **Record process:** flow, deposition, supply (the tooltip says the Field study's live simulation is separate) |
| Life | Colony seed | **Languages:** structure, membrane and residue amounts, membrane openness (its tooltip says it acts at once), residue accumulation |
| Emergence | Growth and Grow | n/a |
| Atmosphere | Air density, haze | **Air detail:** drift, wisps, colony air |
| (Plan) | n/a | The plan of the world (the Scatter study's map) |

Explore's labels are a little brighter than the studies' (section titles,
control labels, group names and the hint line); the studies' panels are
unchanged.

![Explore's panel: one word per section, World ▸ Water appearance open](images/09w-panel.png)

- **World seed and Colony seed are separate:** the first is the landform, the
  second the gathering of colonies on it.
- **History and Growth are separate:** History changes what the world is;
  Growth only when its forms appear.
- **The most technical controls stay in their studies,** on the same state:
  detail scale and amount, structure reach, air curl, wisp strength.
- **Water appearance is Explore's own.** Its one control, Underwater
  visibility, is presentation only and is not in any study. App adds it to
  Explore's ground descriptor (`exploreGround`: Scatter's ground plus
  `underwater`), so the Scatter study, Field and Shaders always draw the
  water as before. At 0 (the default) Explore draws it as before too; see
  [09](09-composition-and-light.md#water-pass-the-stream-artifact-and-underwater-visibility).

## Study 10: the lifecycle demo (dev flag)

Off unless the URL has `?lifecycle=1`; Explore only. Stages 0–2 are a
bounded demo. The shared tissue, with its fold and greybox studies, is
unfinished and paused (24 October 2026); its code is kept as it stands.
Options:
- `&feedback=0`: the counterfactual
- `&lifespeed=N`: starts it faster
- `&warm=1|2|3`: a warm accent on exchanges (A/B); `&warm=a|b`: the uptake study's two approaches
- `&conduit=1`: a shared tissue that grows between the colonies on the same land, which matter moves through
- `&fold=1` (with `&conduit=1`): one stretch of that tissue drawn as a 3D fold of the ground (`&foldlift=0.35` tries another height)
- `&greybox=1|shaded` (with `&conduit=1`): the same stretch as a greybox of emerging tissue, geometry only

Details and validation are in
[study 10](10-lifecycle-concept.md#stages-02-demo-17-october-2026) (stages
0–2 of the [demo plan](03-DEMO-EXECUTION-PLAN.md)).

| Part | Where | What it does |
|---|---|---|
| Simulation | `lib/lifecycle.js` (`Lifecycle`) | Pure data, a fixed 0.1 s step, seeded. Several residents, each with its own stages (forming, holding, lying down, releasing, contour); films carried by `airVelocity` plus a sink speed; a **live residual** grid (History's grid and units) with per-source records and arrival times; formation from History + residual by the membrane rules, taking matter up; a matter ledger. `setPaused`, `setSpeed` |
| Drawing | `components/LifecycleLayer.jsx`, inside `ScatterLayers` | Each resident in the bloom layer's own materials (`buildBlooms`), lying down through `uRecline`/`uBase`/`uLean` in the form vertex shader and fading through `uFade` (`formMaterial.js`); the films in the air fragments' mesh (`createFilmMesh`, exported from `AirFragments`); the deposit as a ground skin in the tissue material. Frames the patch once, through the default controls. Steps the simulation each frame |
| Inspector | `components/LifecycleInspector.jsx` | Flag only: pause, ×1/×4/×8, reset, the warm accent's variant; residents, ledger, recent events, a map of the residual |
| Shared tissue (paused) | `lib/conduit.js` (`TissueNet`, `tissueColonies`), `Lifecycle.circulate` (sinking in, growth, diffusion by thickness, pockets, thickening and thinning), `components/ConduitLayer.jsx` | `&conduit=1`. A tissue that grows from where residents let matter into the ground, by a mycelium-like logic: tips grow on the matter they hold toward colonies with room to grow, fuse where they meet, used paths thicken and unused ones thin to dormant traces; colonies' pockets fill through it and residents form from them. Drawn as soft pearl bands just over the ground, as wide as they are used, champagne where matter is, with pulses moving at the matter's velocity. Off: not built, frames identical |
| Conduit fold (paused) | `Lifecycle.chooseFold` and the `passed` record (`lib/lifecycle.js`, `CONDUIT.fold`), `components/ConduitFold.jsx`, a `CONDUIT_FOLD` block in `formMaterial.js`'s film shader | `&fold=1` with the tissue. The simulation chooses one stretch into another colony once it has carried enough, and keeps it. It is drawn as two lofted skins in the bloom film: an asymmetric section that lifts in places and stays in the ground in others. Its width and the height it can reach come from the matter that has passed through it; its height now from its thickness. Its inner skin carries specks of the matter moving at its velocity. Display only: the simulation's hash is unchanged |
| Tissue greybox (paused) | `lib/tissueGreybox.js`, `components/ConduitGreybox.jsx` | `&greybox=1\|shaded` with the tissue. At knots of the fold study's stretch (junctions, and one near the hub), each path peels up out of the ground as a membrane leaf: its size from what has passed there, its lift from that path's thickness, a little more while matter flows. Opaque grey, unlit (upper and under sides in two greys) or with one plain light. Rebuilt when the state changes (5–10 ms). Display only |
| Warm accent (A/B) | `LifecycleLayer.jsx` (`WARM`), `WARM_GLSL` in `formMaterial.js`, a `WARM` block in `AirFragments`' film shader | `&warm=1\|2\|3\|a\|b` or the inspector. A `WARM` define compiled only into the lifecycle's own materials while a variant is chosen; reads the simulation's records of release, settling and uptake (when, and for a and b how much). Off: not compiled, frames identical |
| Wiring | `App.jsx` | `LIFE` from the URL; `lifecycle` memoised on world, History, colonies, streams, the record's rules and a reset counter; the air settings by ref; `window.__lifecycle` for scripted checks |

How it sits in the architecture:
- **History is never written to,** and the terrain still draws History
  alone. The residual is held as data.
- **The residents leave the colony's merged geometry.** They are drawn by
  `LifecycleLayer` instead; everything else is placed and drawn as before.
- **It is begun afresh** whenever the world, History or the colonies are
  rebuilt, on leaving Explore, and by the inspector's reset. View-only
  controls do not reset it.
- **No state is added,** so saved configurations are unaffected.
- **With the flag off, nothing it adds runs.** The residents stay in the
  merged geometry, and no simulation, inspector or global exists. The two
  shared changes are inert: the shader's lying-down branch is skipped at
  `uRecline` 0 and `uFade` is 1, and the orbit controls are registered as
  the default (`makeDefault`) so the layer can frame the patch. Frames are
  pixel-identical.

## Study 11: first-person presence (dev flag)

Off unless the URL has `?presence=1`; Explore only, and it combines with
study 10's flags. One control enters the world and returns to the overview
([study 11](11-presence-study.md)).

| Part | Where | What it does |
|---|---|---|
| Presence | `lib/presence.js` (`Presence`, `formProxy`, `chooseEntry`) | Pure data, stepped per frame. A drifting body that follows the floor at a chosen height, keeps 0.3 from the forms' built vertices, stays on the slab, and is carried a little by `airVelocity` |
| Camera | `components/PresenceCamera.jsx`, inside `Scene` | Takes the camera from the orbit controls (disabled while inside), flies in and out, reads keys, drags and the wheel. Builds the forms' proxy once per world with `buildScatterGeometry` (residents of the lifecycle left out). `window.__presence` for scripted checks |
| Control | `components/PresenceControl.jsx` and `.css` | The one button and a line of keys. Explore's panel and title step back while inside, by rules that need a class only the presence sets |
| Wiring | `App.jsx` | `PRESENCE` from the URL; `inside` (reset on changing views); the air's settings |

It moves only the camera. It writes no state, saves nothing, and nothing in
the world depends on it. With the flag off, nothing it adds is mounted.

## The Habitat (`/habitat`; v0 at `/habitat/v0`)

Its own page, chosen in `Root.jsx` like the Atlas (`lib/route.js`
`isHabitat`), lazily loaded ([study 12](12-habitat-v0.md)). It shares the
generation and ecological code and keeps its own state:

- **Routes:** `/habitat` opens the featured space, `FEATURED` in
  `lib/habitat.js` (ahab9 since the Final Review release; M3S from study 27;
  M2 before); featuring another changes only that. Every space keeps its own
  route, `/habitat/<key>` (`v0`, `a` … `ahab9`).
- **Entry:** the Habitat tab beside Explore, and in the Atlas's header
  (`HABITAT_PATH` in `lib/route.js`).
- **Inside:** only a small arrow back to Explore in the corner, labelled on
  hover (`HabitatCorner` in `Habitat.jsx`), in a dark ink under a pale sky.
  A study's own route shows its title beneath, and its study controls (04,
  02, Core, Cycle) where it has them. The featured space shows neither, at
  `/habitat` or `/habitat/ahab9`: `?controls=1` shows its controls (and, at
  `/habitat/ahab9`, its title; `CONTROLS_ASKED`). The controls' defaults are
  the same either way.
- **Switching:** each Habitat path mounts afresh. `Root.jsx` clears the
  previous page (and its canvas) for a frame before the new world is built,
  so only one scene ever exists.

| Part | Where |
|---|---|
| Configuration | `lib/habitat.js` (`HABITAT`): Explore's defaults (`worldDefaults.js`, shared with `App.jsx`) with the world pinned |
| World | `lib/deriveWorld.js`: the same chain App memoises, as one pure call |
| Page | `Habitat.jsx`: `Scene` with a render `profile` (pixel-ratio cap, no orbit), `ScatterLayers` with several `lifecycles`, `withhold`, `residue`, `formOptions` and `carriers`, `PresenceCamera` with a fixed `arrival`, `withhold` and `contacts` |
| Encounter | `lib/encounter.js` (`Membrane`), `components/EncounterVeil.jsx`, `ENCOUNTER` in the form vertex shader |
| Far field | `lib/farField.js`, `components/FarField.jsx`, Terrain's `far` prop (`FAR` in the water shader) |

All the shared components' new props are off by default, and each new
shader block sits behind a define, so Explore and the studies compile and
draw as before.

### Spatial studies and the M series (studies 13–27)

**Spatial studies** (`/habitat/a`, `/habitat/b`; [study 13](13-habitat-spaces.md)).
`SPACES` in `lib/habitat.js` holds v0 and the two studies; `composeSpace`
(`lib/habitatCompose.js`) applies a study's rule, thresholds or vessels
(`lib/habitatSpaces.js`), and chooses its patches, encounter and arrival.
C (`/habitat/c`, [study 14](14-habitat-c.md)) adds the canopy
(`placeCanopy`, `buildCanopy`) and smooth motion (`SMOOTH` in
`lib/presence.js`). It is on in C only; any Habitat page can switch it
with `?motion=smooth|classic`. The shared code gained these optional
inputs, unused elsewhere:
- `smooth` on Presence and PresenceCamera;
- `plane` (a smoothed distance) from the forms' proxy.

Visual comparisons ([study 15](15-habitat-c-visual.md)) use `?look=soft`
(LOOKS in `lib/habitat.js`) and `?canopy=0` on any Habitat page. They are
carried by more optional inputs, all at their old values unless a look sets
them:
- `filmGain` and `spots` on createFormMaterial (the film's new `uSpots`);
- `dormant` and `skyHorizon` on Terrain's shader descriptor (its new
  `uDormant`);
- `background`, `haze` and `sky` in Scene's profile (the sky's opt-in
  `encode`);
- `palette` on FarField, and `sink` and `flatten` on buildFarField.

C1 (`/habitat/c1`, [study 16](16-habitat-foundation.md)) is the working
foundation: C with `LOOKS.foundation`, the canopy hidden, and the far ground
drawn by the terrain's own shader. It uses:
- `farGround` on Terrain and Scene: a `FAR` define in the terrain material,
  whose uniforms it shares;
- `uEdgeQuiet` on the terrain;
- `fine` and `field` on buildFarField.

All are off elsewhere.

D (`/habitat/d`, [study 17](17-habitat-d.md)) is a wider world (48 units)
with colonies across it, each lifecycle begun at its colony's age, and a
horizon. Its own rules are in `lib/habitatWorld.js` (`shallows`,
`colonyAges`, `prerun`, `composeDistributed`). It uses:
- `size` on Scene and Terrain, `fieldSize` and `follow` on AmbientAir,
  `bound` and `nearAir` on PresenceCamera and Presence, `profile.far`;
- `historyRes`, `stretch` and `relief` in deriveWorld's params
  (`runHistory`'s `res`, createField's `stretch`, withRelief's `shape`);
- `colonyMax`, `gatherBy: 'land'` and `deplete` in the scatter design
  (`findColonies`);
- `airNear` on Lifecycle (`colonyAirData`'s `all` and `near`);
- `horizon` on buildFarField;
- `colours`, `farDissolve`, `cueLine`, `skyZenith`, `waterShallow` and
  `waterDeep` on Terrain's shader descriptor;
- `mid`, `glow` and `glowDir` in the sky (its `THREE_STOP` define);
- `cullLives` on ScatterLayers (`cull` on LifecycleLayer).

The air's density reach and the haze and wisp layers now read the floor's
own size, which on the 26-unit slab is the value they had.

D1 (`/habitat/d1`, [study 18](18-habitat-d1.md)) is D's world and ecology
exactly, in `LOOKS.open1`, with the lifecycles drawn to be read from eye
height (`legible`). It uses:
- `smoothLight`, `reliefLight`, `wet`, `dryTint`, `recordGain`, `reflect`,
  `skyLift`, `veil` and `swell` on Terrain's shader descriptor (the terrain's
  `uSmoothLight`, `uReliefLight`, `uWet`, `uWetSky`, `uDryTint`,
  `uRecordGain`; the water's `uSkyLift`, `uReflect`, `uVeil`, `uSwell`);
- `glowGain` in the sky;
- `light` on createFormMaterial (a light per kind of form);
- `legible` on ScatterLayers and LifecycleLayer: `over` on createFilmMesh,
  `wind` and `release` on createFormMaterial (its `WIND` and `RELEASE`
  defines), the residue's `DEPOSIT_LEGIBLE`, density from a resident's body,
  and the warm accent's variant 6.

All are off elsewhere. The lifecycle keeps one more display record (a
resident's `left`: where each film came away), and its working grids are now
shared by all lifecycles (`WORKING`); neither changes any outcome.

M1 (`/habitat/m1`, [study 19](19-collective-morphogenesis.md)) is D1 with a
commons: `lib/morph.js` (`Commons`, `MORPH`, `prerunTogether`), a cue carried
on the air (`airWaves`, now exported) on one world clock. It uses:
- `commons` and `worldOffset` on Lifecycle: `release` emits a puff, and
  `gather` (every `MORPH.every` steps) lets residents answer by state; the
  lifecycle counts its `steps`;
- `stain` on createFormMaterial (a `STAIN` define);
- `components/MorphAir.jsx`, the cue drawn as tinted air.

Without a commons, none of it runs.

M2 (`/habitat/m2`, [study 20](20-cue-flow.md)) is M1 drawn differently: the
cue in the wisps rather than as puffs. It uses:
- `cue` and `wispFollow` on AmbientAir (passed through Scene's `air`), and
  `cue` and `colonyRef` on AirWisps: a `CUE` define in `WISPS_GLSL` and the
  wisps' shaders (the last region's release points follow recent release
  sites; grains in the cue take its colour; its part is laid over the scene
  by a second composite pass), `WISP_CUE` in `lib/wisps.js`.

Without `cue`, the wisps are as before.

M3 (`/habitat/m3`, [study 21](21-habitat-m3.md)) is M2 with `seal` on
buildFarField (a skirt from the far ground's inner edge), `LOOKS.open2`
(the water's `swell` and the bed's depth in `wet`), `cueGlobal` (AmbientAir
and AirWisps: the cue drawn by strength, not nearness; `uCueFilaments`), and
`residueAge` (ScatterLayers `ageLook`, LifecycleLayer `age`: the residue's
`aAge` and an `AGE` define in the tissue material, old contours settling).
All are off elsewhere.

M3R (`/habitat/m3r`, study 21's last section) is M3 with `LOOKS.open3`:
- **Terrain:** `exactDepth` (the water reads a half-float copy of the
  mesh's own heights, `uGround`), `clear` (opacity by the eye's path
  through the water, with a near-eye ripple; on the far water too),
  `wetJoin` and `nearGrain`.
- **The form material:** `nearAlpha` (films thin near the eye).
- **The lifecycle:** `closeRange` on ScatterLayers and LifecycleLayer. A
  resident's material compiles `POSTURE` (a length-keeping bend from the
  foot, set from `postureOf`, in place of `uRecline`'s shear); the sheet
  stays closed, the bead shrinks with the last films, and the ended
  presence eases.

Each is compiled or set only when asked for.

M3E (`/habitat/m3e`, [study 22](22-habitat-m3e.md)) is M3R with:
- **`encounter`:** `ResidentEncounter` (`lib/encounter.js`), a `Membrane`
  whose surface is the nearest standing resident as drawn now
  (LifecycleLayer `poseFilm`). Its response is set by `tensionOf` (the
  resident's body against a full one, by stage). It is a contact of the
  presence; the resident's materials compile `ENCOUNTER`.
- **`kinFilms`:** `createFilmMesh`'s `KIN`, with films sized by their
  matter.
- **`unstick`:** the presence's cushion as a rate (`SMOOTH.cushionRate`).
- **`live`:** the form material's live-site colour (`uMint`).

`Membrane`'s constants are now per instance (`E`); the placed veil keeps
`ENCOUNTER`. The `ENCOUNTER` vertex block measures the dent on the sheet as
it stands, which for the veil is its rest shape, as before.

Study 23 ([distributed perception](23-distributed-perception.md)) adds two
development flags, read from any Habitat's query and off otherwise:
- **`?perceive=1`:** `PerceptionProbe` (in the scene) samples
  `perceive()` (`lib/perception.js`) for one resident and surveys them
  all. `PerceptionInspector` (the panel) shows it, with its store as
  `window.__perception`. Both only read.
- **`?respond=matter`:** Lifecycle's `respond` option (`'full'` by
  default). The cue may set off a holding resident by its gathered cue ×
  its fullness, not only a full one. No new state; the ledger is
  unchanged.

M3N (`/habitat/m3n`, [study 24](24-noticing.md)) is M3E with `notice`:
- **`Noticing` (`lib/notice.js`):** updated each frame from the camera, on
  the visitor's clock. It keeps a response level, the side approached from
  and a habituation for the one or two nearest residents.
- **The resident's materials compile `NOTICE`:**
  - the frost in the film fragment shader
  - the cup in the vertex shader, between the posture and the encounter
- **Through existing channels:** LifecycleLayer adds the lean to `uWind`
  and the crest's fold to `uPosture`.
- **`poseFilm`** applies the same cup, so M3E's encounter meets the sheet as
  drawn.

Nothing in the lifecycle reads it.

M3L (`/habitat/m3l`, [study 25](25-living-membrane.md)) is M3N with
`living`:
- **Resident membranes** are built denser (`buildBlooms` `detail`).
- **They compile `LIVING`:** flutes, rim ruffle and lobes, and a staggered
  gather, in the vertex shader before the posture. The bead compiles
  `LIVING_TIP`.
- **A per-resident spring** (LifecycleLayer) drives the gather from
  `Noticing`'s target.
- **`poseFilm`** applies the same deformation for the encounter.
- **`Noticing`** takes `{ frost, cup, curl }` options.
- **A space may set its arrival** (`arriveAt`).

M3C (`/habitat/m3c`, [study 26](26-colony-motion.md)) is M3L with:
- **`tendrils`:**
  - `buildScatterGeometry` draws free strands and ribs past the lip as
    tendrils, tagging each vertex (`aStrand`) and recording them on the
    structure geometry's `userData.tendrils`.
  - `Tendrils` (`lib/tendrils.js`, run by ScatterLayers) feeds the
    structure material's `TENDRIL` block.
- **`living: 'fan'`:** LifecycleLayer's `LIVING_FAN` preset.

Without them the geometry and materials are as before.

M3S (`/habitat/m3s`, [study 27](27-sheath-and-passage.md)) is M3C with:
- **`tendrils: 'sheath'`:**
  - `buildScatterGeometry` takes the soft branch of `tendrilise`.
  - It adds membrane sheaths (`sheathe`) to the structure's films, tagged
    like their stalks, and grows teardrop bulbs (`teardrop`).
  - The bridgework film material compiles `TENDRIL` too.
  - `Tendrils` takes `TENDRIL_SOFT` (less lift, a draw inward).
- **`passage`:** read-only from the lifecycle.
  - LifecycleLayer's films take `createFilmMesh({ passage })`, with comb
    rows by distance travelled and the membrane's light.
  - A wake strip (`createTrace`) replaces the motes.
  - Resident films compile the form shader's `PASSAGE`: the sheet's spring
    back and thin-film colour at a fresh release mark.

### Membrane morphology (studies 28–28K)

Study 28 (`/study/28`, [Morphology Range](28-morphology-range.md)) is its
own page (`MorphologyStudy.jsx`, `isMorphologyStudy` in `lib/route.js`). It
shares no state with the Habitat. It adds three opt-ins to shared code,
none of them used elsewhere:
- **`buildBlooms`:** an optional per-instance `shape`, with `fold` and
  `pleat`.
- **`buildBridgework`:** now exported.
- **`createFormMaterial({ holes })`:** a film's openings and outline cut by
  an `aHole` attribute.

Its generator (`lib/morphology.js`) grows colonies from genomes with
those builders and adds a connective membrane between growth centres.

Study 28A (`/study/28a`, [Morphology Refinement](28a-morphology-refinement.md))
is the same page growing a refined grammar (`lib/morphologyRefined.js`),
with Study 28 a toggle away (`morphologyVariant` in `lib/route.js`). It adds more
`buildBlooms` shape opt-ins (`lobe`, `round`, `blend`, `warp`, `arc`,
`valleys`, `hand`, `endRound`), again unused elsewhere. It cuts outlines and
openings in the geometry, so it does not use `holes`.

Study 28B (`/study/28b`, [Expressive Morphology](28b-expressive-morphology.md))
is the same page again (`lib/morphologyExpressive.js`). It builds its
membranes with two new constructions, used only there:
- **`lib/sheetSolver.js`:** a particle sheet grown, tensioned and settled
  by position-based dynamics, with self-contact.
- **`lib/isosurface.js`:** surface nets over an implicit field.

From the shared builders it uses only `buildBridgework`, `FormWriter` and `sphere`.

Study 28C (`/study/28c`, [Focused Morphology](28c-focused-morphology.md))
shows two alternatives each for 01 and 02 (`lib/morphologyFocused.js`). It
extends the sheet solver with three things:
- per-constraint target lengths, so a sheet can be compressed or creased
  along any direction
- masked (non-rectangular) sheets
- smooth refinement of a coarsely solved sheet

Study 28D (`/study/28d`, [Reference-Directed Morphology](28d-reference-morphology.md))
builds 01 and 02 as several bodies solved as one lattice
(`lib/morphologyReference.js`). Each body is a block of rows, with ghost
rows between, so self-contact works across bodies. 03 and 04 are 28B's.

Study 28E (`/study/28e`, [Gathered and Airy](28e-gathered-and-airy.md))
drops 03 and builds 01 and 02 anew (`lib/morphologyAiry.js`):
- **01:** grows its members with `buildBlooms` and bakes in the M3L
  living folds on the CPU (the same rule as the `LIVING` vertex block).
- **02:** is one constructed surface carried by a rotation-minimising
  frame and parted lengthwise into lanes.
- **Placement:** the study page places and frames each colony by its own
  version's genomes.
- **`refineSheet`** gains an opt-in B-spline basis (unused by 28E now).
- **04:** 28B's.

Study 28F (`/study/28f`, [Cellular Accretion](28f-cellular-accretion.md))
builds 04 anew (`lib/morphologyCellular.js`).
- **Construction:** chambers accreted by rule, one implicit field meshed by
  surface nets (`lib/isosurface.js`) as a thin shell.
- **The film:** carries `aCore`, a per-vertex weight for where matter has
  gathered, read by a new opt-in material, `createFormMaterial({ core })`
  (the `CORE` define, with `uCore` 0..1). Every other material compiles as
  before.
- **Its Habitat preview, M3U:** `tendencies.cells` makes `composeTendencies`
  return 04's places (`sites`) rather than its forms. The page builds what
  grows there with `cellularForms` (`lib/habitatComposition.js`), and draws
  it with `Formation`'s `core` and `cull`.

Study 28G (`/study/28g`, [Porous Accretive Membrane](28g-porous-accretive-membrane.md))
builds 04C (`lib/morphologyMembrane.js`).
- **Construction:** bodies and broad webs united in one field and shelled
  once, on 28F's helpers (exported from `lib/morphologyCellular.js`).
- **`createFormMaterial({ dense })`:** a new opt-in define that damps the
  ground light a film's folds hold, as `core` does, without its glow.
- **Its preview, M3V:** M3U's places, with `tendencies.cells` naming the
  variants offered (`variants`, `initial`).

Study 28H (`/study/28h`, [Membrane Hierarchy](28h-membrane-hierarchy.md))
adds 04C′ (`spanBody`, `SPAN` in `lib/morphologyMembrane.js`).
- **Spans:** swept along a sampled centre line.
- **The film:** `cellFilm` gains opt-in `faceOf` / `innerAlpha` / `rimEdge`,
  for a fainter inner face and quieter rims. Without them, as before.
- **Its preview:** M3W, with the variant `c2`.

Study 28I (`/study/28i`, [Membrane Signal](28i-membrane-signal.md)) adds a
signalling 04C′ (`SIGNAL` in `lib/morphologyMembrane.js`).
- **Geometry:** a light polish of the spans, gated by `genome.polish`;
  without it, `spanBody` is 28H's.
- **The film:** `cellFilm` gains opt-in `outerAlpha` (a denser outer face)
  and `rimOf` (a per-vertex `aRim`, where a signal shows most).
- **`createFormMaterial({ signal })`:** a new opt-in define. A faint thin
  film at grazing angles, and a front set by `uSignalA` (origin, start
  time) and `uSignalB` (strength, speed, width, afterglow).
- **Its preview, M3X:** the variant `c3`. `SignalDriver` (Habitat.jsx)
  reads the lifecycles' logs, read only, and starts a form's front on a
  `settle` (inward) or a `form` (outward) near it.
- **The grow worker** (`lib/growWorker.js`, added when `/study/28h` froze
  the page): grows the morphology studies' colonies off the page's thread,
  and now the Habitat's membrane previews (`cellularJobs`, for M3V, M3W
  and M3X). Geometry crosses it through `lib/grownGeometry.js`.

Study 28J (`/study/28j`, [Tissue Transmission](28j-tissue-transmission.md))
adds `TRANSMIT` (`lib/morphologyMembrane.js`, the same geometry as 28I's).
- **Path network:** `tissuePaths` builds a graph of the grown structure
  (body centres, web and span ends; spans at half cost) and gives each
  vertex its distance through the tissue to the core, the ports whose paths
  pass it, rows, junction and core (`cellFilm`'s opt-in `pathOf`: `aPath`,
  `aPathB`).
- **`createFormMaterial({ transmit })`:** a new opt-in define. At rest as
  28I's; an event (`uTxA`, `uTxB`, `uTxC`) runs in, gathers and runs out
  along those paths. Its light is spectral thin film, soft rows and
  highlights, added in the film's additive channel.
- **`shellLocal`** (`spanBody`, opt-in, 28J only): the shell thickens near
  webs and spans and their junctions, and a band too thin to keep a hollow
  is closed (`solid` also returns the nearest band and its half thickness).
- **Its preview, M3Y:** the variant `c4`. `SignalDriver` gives these forms
  an entry port (`settle`) or a port to send to (`form`).

Study 28K (`/study/28k`, [02, Grown](28k-grown-membrane.md)) adds
`lib/morphologyGrown.js`: 02 as a grown sheet, B and D; and E, convolute
(`convolute`: an analytic course and spiral sections, no solve); and F, E's surface
as the middle of a two-skinned tissue swollen by a thickness field (`inflated`).
G and its developments are analytic too:
- **G:** `sleeve`.
- **G2:** plies, `plies`.
- **G3:** one wound sheet, `wrapped`.
- **G4 and G5:** plies whose growth follows where matter gathers, `enclosing`.
  G5, the proposed form, adds opt-in `peel`, `fine`, `density` and `columns`.

They share `sleeveCourse`, `seatCourse` and `sleeveFolds`, and are assembled
by `partsFilm`.
- **The sheet solver:** `solveSheet` gains three opt-in options: `lift`,
  `pressure` (along the normal) and `stiffOf` (per constraint). Off unless
  given.
- **Its preview, M3Z:** `tendencies.silks` has M3T's 02 places returned
  as `silkSites`, without silks. `grown02Jobs` and `grown02Forms` grow
  them by variant: 28E's here; B, D, E, F, G, G2, G4 and G5 in the grow
  worker (`grown02` jobs). M3Z opens on G5. The Habitat's `Formation` gains `kind: 'tension'` for D's
  structure.

### Integration, legibility and hierarchy (studies 30–36)

Study 30 ([Habitat integration and living perception](30-living-perception.md)) adds M4 and M4L.
- **M4:** `tendencies` with both `cells` (04C′, `c4`) and `silks` (G5). `aim02` aims each 02 from its
  colony along where the commons' cue has passed before arrival (`aimAlongPassage` in
  `lib/habitatComposition.js`, read once from `commons.passage`).
- **M4L:** `cue02`. `CueDriver` (`Habitat.jsx`) reads the commons' puffs (`now()`, not `cueAt`) and its
  passage record along each 02 each frame, into the film material's opt-in `cue` (`uCue`, `uCueRise`,
  `uCueHist`, indexed by each vertex's share along its course from `aBirth`). Read only: the
  simulation is M3T's.

Study 31 ([Ecological legibility](31-ecological-legibility.md)) adds M4C.
- **The cue in the air:** `cueVeil`, `CueVeil` in `Habitat.jsx`, instanced soft billboards per commons
  puff (`now()`). (E01's `/habitat/e01d` also sets `cueVeil: true` for AirWisps' fold pass, so it shows these
  veils too, faintly; `/habitat/e01e` uses its own flag `airFolds` for AirWisps `cueVeil: 'refined'`, CUE_FOLD,
  which draws the layer from a hook after the scene's solid forms, with their depth copied for the folds;
  `/habitat/e01f` sets `airFolds: 'lifted'`, the same folds suspended in a band per puff that rises as it spreads,
  FOLD_LIFT; `/habitat/e01g`, `airFolds: 'stretched'`, draws those folds out along the air's prevailing current,
  FOLD_WIND. The band is drawing only: the sensed cue has no height, `cueAt(x, z)` in `lib/morph.js`.)
- **The receiver:** `cueLegible`, `ScatterLayers` to `LifecycleLayer`'s stain, from `dose` and
  `respondedAt`.
- **G5 fuller where it carries:** `grown02Look: 'legible'`, `GROWN02.legible` and the film option
  `structure`.
- **A verification overlay:** `CueDebug`, `?cuedebug`.

All read only.

Study 32 ([The material cycle](32-material-cycle.md)) adds M4M and an opt-in lifecycle rule.
- **M4M:** `cycle`. A Cycle row in `Habitat.jsx` switches in place between M4C's presentation and the
  revised one: `LifecycleLayer`'s `cycle` (`CYCLE`, `warmOf`), the tissue material's `uWarmSheen`,
  `AmbientAir`'s `lingering`, the cue veil's gain, and no `SignalDriver` for 04C′.
- **Reproducing a sequence:** `?at=` steps every lifecycle together past arrival (`buildLifecycles`,
  `ahead`). `CycleDebug` (`?cycledebug`) draws and lists the lifecycles' own records.
- **`buildLifecycles`:** the Habitat's lifecycle construction, moved out of the component. With it,
  `window.__habitat.remake(options)` builds the same lifecycles again, unrendered, for long
  comparisons.
- **`weather`** (`WEATHER`, `weatherContours` in `lib/lifecycle.js`; `?weather`): old contours return
  matter above a remnant to the residue where they lie. Off by default, and the lifecycle is then
  exactly as before.
- **The cue veil** fades within about its own size of the eye, in every space that has it.

Study 33 ([Pockets](33-pockets.md)) adds M5.
- **`pockets`:** `gatherPockets` (`lib/habitatPockets.js`) moves listed colonies, each as a whole (every
  scatter instance with that colony index, each point keeping its height over the ground), and nudges
  them onto land clear of streams and of each other. `Habitat.jsx` applies it to the derived scatter
  before `composeSpace`, so the lifecycles, accumulation, residue and tendencies all read the moved one.
  The ground's record is not moved.
- **`LOOKS.open5`:** `open3e` with the sky, haze, ground ramp and water lower in lightness, the same hues.

Study 34 ([Hierarchy](34-hierarchy.md)) adds M5R.
- **`farQuiet`** (look `form`, film materials only; `FAR_QUIET` in `lib/formMaterial.js`): with distance, a
  sheet's bright lines, rim light and overlap light recede, its tones draw together, and its body fills a
  little. It reaches every membrane through `formOptions`.
- **`aim02Clear`:** `aimAlongPassage`'s `avoid` skips headings that cross or graze another colony.
- **`arriveAt`** takes the space's bound (`H.bound`) instead of PRESENCE's, so an authored arrival in D's
  wider world is not clamped.

Study 35 ([Embodied hierarchy](35-embodied-hierarchy.md)) adds M5R2.
- **`focus`:** `FocusDriver` (`Habitat.jsx`) groups colonies into pockets and writes the attended pocket into
  `FAR_FOCUS` (`lib/formMaterial.js`), one uniform object shared by every `farQuiet` material, which spares
  it. **`landmarkFar`:** the Formation forms get a farther band.
- **`embody`** (look `form`, films only; `EMBODY`): alpha and a milkier tint at a sheet's root (`vAbove`),
  folds (curvature) and thickness (`vLook.x`).
- **`strayResidue`'s `outskirts`** (`lib/scatter.js`): a second, separately budgeted placement on the dry
  ground 1.2–6 m around each colony.

Study 36 ([The Core, mature](36-core-mature.md)) adds the Core study and M5R2C.
- **`lib/core.js`:** `syntheticHistory` (flagged synthetic), `coreForm` (bulk masses on a leaning spine, a
  stratum per epoch, fused or free), `buildCore` (surface-nets mesh and an RGBA history volume). Off the page's
  thread in `lib/coreWorker.js`.
- **`lib/coreMaterial.js`:** an opaque ShaderMaterial that refracts the view ray into the volume (a
  Data3DTexture) and marches it through. At its exit it refracts what is behind or reflects internally.
- **`components/CoreGlass.jsx`:** draws the scene without the Core into a half-size target before each frame,
  while the Core is in view (`createCoreTransmission`), for the material to look through.
- **`CoreStudy.jsx`** at `/study/core` (`isCoreStudy` in `lib/route.js`).
- **`corePreview`:** `useCorePreview` and `CorePreview` in `Habitat.jsx` place one, its vertices added to the
  presence's forms. Not read by the simulation.

### One real signal, E01 and B01–B03 (Study 39 on)

Study 39 ([One real signal, followed](39-signal.md)) adds M5R2S. The simulation's rules are unchanged, apart from
one opt-in rule.
- **Drawn between steps (every space).** The simulation moves in steps of 0.1 s; what is drawn of it runs a step
  behind, between its last two. `Lifecycle` keeps each resident's changing quantities and each film's place as they
  were before each step (`was`, `DRAWN`), and gives `between` (0..1) and `drawnT`. `LifecycleLayer` draws residents
  (`drawnOf`) and films (`filmAt`) from them. `Commons.drawn` gives the puffs the same way (`frac`, set by the
  lifecycles): the veils, MorphAir, the wisps' cue and its release points, and the strand use it.
- **`lib/signal.js`:** `puffPath` (a commons puff's whole path, carried again exactly as `Commons.carryOne` does),
  `cueTerms` (`cueAt`'s terms, puff by puff), and `Acknowledging` (which residents a puff has reached, at the
  level a resident's gathering registers, from which side; `window.__signal`).
- **`cueStrand`:** `components/CueStrand.jsx`, in place of the veils (`cueVeil: false`). Each puff is drawn as a
  pulse along its own path: one eased height, fixed lanes, a least width of about a pixel. M5R2S's first drawing,
  now behind `?strand`.
- **39b, three kinds of thing (M5R2S).**
  - `airSoft`: AmbientAir `soft`, the decoration's chips and bright points soft.
  - `cueFront`: AirWisps `cueFront`, define `CUE_FRONT`, `cueFrontAt` in `lib/wisps.js`. The cue is drawn as the
    leading band of each puff in the air's own traces, combed along its heading, in place of the strand and the tint.
  - `filmTrack`: LifecycleLayer `filmTrack`, the film define `TRACK`. Films carrying matter hold a warm light.
- **`cueAck`:** `acknowledging` through `ScatterLayers` to `LifecycleLayer`'s `Resident`, and the film option `ack`
  (define `CUE_ACK`): the arrival registered on the film in 02's opal, surface only. `?ackgather` adds a slight,
  brief gathering (opt-in).
- **`residentSense`** (E01 part 2, `/habitat/e01r`): `ScatterLayers` to `LifecycleLayer`'s `Resident` (`sense`,
  constants `SENSE`), and the film option `sense` (define `SENSE`). Read only: each frame it reads the simulation's
  own fields (`cue`, `dose`, `needCue`, `needDose`, `heard`, the stage and its time, `sentAt`/`gave`, `toGive`,
  `inflow`, `calling.last`) and draws perception as a comb-jelly shimmer in part of the membrane (its light added
  through the film's `layered` path, as Study 28J's, its rows and region measured along the sheet by `uv.y`), and
  commitment, readiness, a gift, uptake and calling through the existing gathering spring, crest lean (`uWind`),
  breath, posture and a lower-body squeeze. `cueAck` and the stain are off there. `window.__senseLog`, when set, is
  filled with what each resident's drawing reads (diagnostics). `residentSense: 'soft'` (`/habitat/e01s`, after e01r
  was rejected) keeps the reading and draws only perception, with the film's `SENSE_SOFT` (a soft pearlescent region,
  fuller and turning colour with the viewing angle, no rows) and an adaptation on the world's clock; the body is
  untouched (no squeeze, gathering, lean, breath or unrolling).
- **`crestBead: false`** (`/habitat/e01t`, E01's close): `buildBlooms` / `buildScatterGeometry` option `bead` (traceForms),
  through `ScatterLayers` and `LifecycleLayer`: no sphere under the tallest crest, its random draws kept so nothing else
  moves. **`tendrilCalm`**: the `Tendrils` driver's `calm` (lib/tendrils.js `TENDRIL_CALM`: no reaches, the bulb's lag
  damped) and the material option `tendril: 'calm'` (define `TENDRIL_CALM`: no tremble); drift and attention kept.
- **`supportLook: 'nacre'`** (`/habitat/b01`, B01/B02's first study): `SupportLayer` → `SupportSubstrateFlow` with
  `NACRE` (its own fragment shader: liquid nacre, absorbed and scattering, no emission, fogged through three's fog
  uniforms; a filled length by amount in the attribute `aFill`; nothing ahead; the tissue clearing behind).
  **`matterLook: 'nacre'`**: through `ScatterLayers` to `LifecycleLayer`'s `Resident`; the warm accent's uptake channel
  (`uGrow`) recoloured to nacre fullness for standing, dormant and forming residents (`NACRE_HELD`), and driven also by
  a sent parcel's first 0.8 m of root (the donor draining) and by `toGive` (a trickle gathering). (b01: rejected,
  kept.)
- **`supportLook: 'filament'`** (`/habitat/b01b`, B01/B02 revised): `SupportSubstrateFlow` with `FILAMENT`, M5B8's own
  renderer and shader with new constants and a few template-time branches (`look === 'filament'`): a tapered tip and a
  body length by amount (the attribute `aFill`: its length, and its settling at arrival), less absorption than light
  (`opacity`, `veins`), a slower inner drift, the arrival settling wider and flatter in the residue's colours.
- **`supportLook: 'opticAmber' | 'opticGlass' | 'opticOpal' | 'opticMineral' | 'opticMineralR' | 'opticMineralR2' |
  'opticOpalescent'`** (`/habitat/b01c`, `b01d`, `b01e`, `b01f`, `b01h`, `b01i`, `b01g`; B01 optical exploration, F,
  F′, F″ and the rejected synthesis, docs/47 §9–13). `OPTIC_MINERAL_R` adds `inclusions`, `inclusionSigma`,
  `inclusionGlow`, `specGain` and a hue-keeping `shoulder` to F. `OPTIC_MINERAL_R2` adds `structureScale`,
  `bodyShoulder` and `broadSpec` to F′. Each earlier path is unchanged: `SupportSubstrateFlow` with `OPTIC_AMBER`, `OPTIC_GLASS` or `OPTIC_OPAL` (`look: 'optic'`,
  the `optic` key choosing the material). It has its own layered fragment shader (`opticFragmentFor`), fogged through
  three's fog, on the filament's geometry, body length and arrival:
  - per-channel absorption by thickness (`sigma`, and for the glass a core of another glass, `sigmaCore`);
  - structure drawn in the matter's frame (`u` from its front), so it never runs ahead of the parcel: caustic lines,
    darker regions, opal patches from a warped lattice;
  - a glass surface: Fresnel, sharp highlights, a reflected colour of its own, and for the glass a thin film;
  - what lies behind tinted through it, given against `uGround`, since the blend has one alpha (`tint`).
- **`circulation`** (B02, `/habitat/b02` = b01i + this flag; docs/48 §6): `ScatterLayers` to `LifecycleLayer`'s `Resident`
  (constants `CIRCULATION`), and the film option `circulation` (define `CIRCULATION`, uniforms `uCirc`, `uCircA–C`), drawing only.
  Each frame it reads:
  - the resident's own uptake of B's matter (`takenFrom` keys of support);
  - its own moving parcels (distance along the root, amount);
  - its stage, fill and `wokeAt`.
  
  It drives:
  - the grow accent's B share (luminance-preserving recolour toward B's champagne, violet and pearl, plus density and a little glow);
  - the dormant rest and fold by the share of the way from its lowest fill to waking, short of `gap`;
  - waking over `wake` seconds.
  
  The simulation's recline (where films leave) is unchanged. `window.__circLog`, when set, is filled with each resident's drawn values (diagnostics).
- **`circulation: 'bloom'`** (B02b, `/habitat/b02b`; docs/48 §7): as `circulation`, with B's matter drawn as the film's
  `CIRC_BLOOM` instead of b02's tint (A's warm accent kept). Uniforms:
  - `uBloom`: strength, centre and radius along the sheet (m), warmth;
  - `uBloomS`: the layers' drift, the sheet's length, the dormant quiet;
  - `uWake`: strength, front and edge (m).

  The colours are `uBloomCore`, `uBloomLilac` and `uBloomSheen` (with `uCircA–C`). `LifecycleLayer` `BLOOM` drives them from:
  - giving: its own moving parcel's distance and amount;
  - uptake: its own `takenFrom` support share;
  - waking: `wokeAt`;
  - quiet: its dormancy and recovered share.

  **`circulation: 'bloomFront'`** (B02c, `/habitat/b02c`; docs/48 §8): the film's `BLOOM_FRONT`, with uniforms:
  - `uDiff`: assimilation (strength, its margin and width along the sheet in m, how far taken in);
  - `uConv`: giving (strength, its margin, how gathered at the foot, how far settled back);
  - colours `uBloomVio` and `uBloomMauve`;
  - its helper `bloomColour`.

  `LifecycleLayer` `BLOOM_FRONT` drives them from its own uptake and its own parcels. **`circulation: 'bloomSoft'`** (B02d, `/habitat/b02d`; docs/48 §9): the film's `BLOOM_SOFT`, with the same `uDiff` / `uConv` read as permeation (warmth, reach, soft edge, retained fullness) and gathering. It has no pattern of its own: B02b's colour treatment, with the sheet's `fres` and `fold` for depth, driven by `LifecycleLayer` `BLOOM_SOFT`. **`circulation: 'nourish'`** (B02e, `/habitat/b02e`; docs/48 §10): `BLOOM_SOFT`'s optics, and `LifecycleLayer` `NOURISH`, an envelope (`C.n1` → `C.n2`, two followers) from its own uptake of B's matter. It lowers the rest and curl the living shape reads (tension, gathering, breath, roll), adds to its folds' and lobes' fullness, and opens the posture's fold a little (`restK`); the foot stays. `window.__bloomLog` holds its `nour`. **`circulation: 'fullness'`** (B02f, `/habitat/b02f`; docs/48 §11): `BLOOM_SOFT`'s optics, and `LifecycleLayer` `FULLNESS`, an event `C.ev` (rise, hold, settle) on each completed bout of its own uptake (`C.bout`). It lowers the living shape's rest and adds fold fullness; the film's `LIVING_SWELL` (uniform `uLivingSwell`) swells its middle along its own normal; `uNoticeCup.z` unrolls its curl from above (the cup's curvature plus z·h²); and it opens the posture's fold a little. `livingAt` (the encounter's copy) carries the swell (`liv.swell`); `poseFilm` already leaves out the curl, so the unrolling is not mirrored. A bout counts from 30% of the simulation's smallest gift (`FULLNESS.least` × `support.S.trickle`). The dormant posture's anchors (its lowest fill and deepest lie in this dormancy) come from the simulation's records `r.lowFill` and `r.deepest` (lib/lifecycle.js `to()` and the dormant step; nothing in the simulation reads them), so a resident first drawn mid-dormancy is drawn as one watched since it fell asleep. B02 closed 2026-11-28 with `b02f` as the cumulative baseline (docs/48 §12).
- **B03a** (`/habitat/b03a`; docs/49 §8): `lib/support.js` SUPPORT rules, off unless a space's `support` asks for them (Habitat passes an object over SUPPORT).
  - `direct`: `Support.graphOf(life)` is a colony's Gabriel graph of its living residents' feet and its hub, rebuilt as residents come and end. `linkOf` lays each join once and keeps it (`live` false when no longer joined), in `Support.links`. `pathIn` is the shortest way within a colony; `send` routes within a colony through it, and between colonies from it to the hub, then along the strands.
  - `keepFor` (s): `Lifecycle.receiveSupport` records a reservation (cells, amounts, addressee, time). `Lifecycle.keptFor(r)` blocks it in `takeUp` for anyone else, foreign uptake included; `useKept` draws the addressee's down. `claimed` and `unclaimed` are records.
  - `reachable`: `Support.reachable(life, to)` is the hub components (`comp`). `Commons.cueAt(…, reach)` also returns `cReach` and `topReach`. `hearNeed` gathers `reachDose` and gives only to reachable needs; `spendToNeed` likewise.
  - Records per join and strand: `carried`, `count`, `firstAt`, `lastAt`, `use`.
- **B03b** (`/habitat/b03fold`, `b03lam`, `b03grow`; docs/49 §9): `supportLook: 'tissueFolded' | 'tissueLaminated' | 'tissueOutgrowth'`. SupportLayer draws `components/LivingTissue.jsx` with b01i's matter (`SupportSubstrateFlow` with `OPTIC_MINERAL_R2_TISSUE`: rules `skinScale` 0 and `specScale`, the sleeve off).
  - LivingTissue merges one mesh for every join and strand (geometry per morphology, plus an imprint). It is rebuilt when the joins change (`netVersion`, keys).
  - Each join's eased presence (from its record) and up to 12 parcel entries (join, front, body, strength, kind, direction, settle length; parcels in flight, the segment just left, recent arrivals) reach the vertex shader as uniform arrays. A per-frame texture had cost the GPU 6–7.5 ms.
  - `veinPulse: false` (ScatterLayers → the tissue material's `uVeinPulse`) stills and dims the colony skin's vein light.
- **B03b-2** (`/habitat/b03tide`; docs/49 §11): `supportLook: 'tissueTidal'`. SupportLayer draws `components/TidalTissue.jsx` and the same sleeveless matter.
  - LivingTissue now exports `smooth`, `wobble`, `lineOf`, `hashOf` and `driveTissue` (the presence and parcel uniform driver it uses itself), so both tissues share them.
  - TidalTissue merges one mesh:
    - the stacked body layers per join (`aKind` 0, or 4 on a cord; a lipped thickness profile, thinning into the pools at its ends);
    - the laminae (`aKind` 1, or 3 on a cord);
    - the junction pools (`aKind` 2, one per foot or hub, on its most established join's row and at its end of it).
  - Each vertex has a low-tide position and `aTide` toward its high-tide pose; the shader moves between them with a per-section phase (`aPhase`, period `uPeriod`) and by how established the join is.
  - A colony's own joins (kinds 0–2) keep at least 80% of their density and opacity at rest; a cord's (kinds 3 and 4) are drawn and unfold as far as it is established.
  - Presence eases in simulation time (the support's step count `n` × 0.1 s), so a seek lands in its state and a pause holds.
  - On a network change, a join that has left the network is kept until its presence has receded (below 0.02) and its pool with it; a new join grows in from 0.
- **B03b-3** (2026-11-29; docs/49 §12): b03tide archived.
  - `supportLook: 'veinAgate' | 'veinBraid'` (`/habitat/b03vein`, `b03veinb`) draws `components/VeinStudy.jsx` on one join only (`VEIN.join`, `'6:2-3'`), with b01i's matter as in B03b.
  - The tube's form is placed in the vertex shader from per-ring spine frames (`aSpine`, `aFrame`, `aShape`, `aVary`).
  - The fragment shader gathers agate laminations along the view ray's chord through the elliptical section, clipped by the ground.
  - Parcels come through `driveTissue` (one row), eased in simulation time.
- **B03b-4** (`/habitat/b03veinr`, look `veinMineral`; `/habitat/b03veinx`, look `veinNone`, the matter alone for comparison).
  - Each VeinStudy variant carries a `look`: lamination densities, base and core density, lines, surface, its response to matter, how much fuller, and its render order.
  - A keeps `LOOK_A` (exactly as reviewed, drawn after the matter at 3.5).
  - The refined tissue is drawn at 2.95, before the matter. Neither writes depth, so the order decides which lies in front.
- **B03b-5** (`/habitat/b03veinc`, look `veinCarry`; `b03veincx` its matter alone).
  - `VEIN.carry` draws two meshes on one geometry, its materials sharing their uniforms but `uPass`: 0 is its body (2.95, before the matter), 1 is its near wall and surface (3.05, after it).
  - `driveTissue(…, settleScale)` (default 1) lengthens its settling.
  - The matter uses `OPTIC_MINERAL_R2_VEIN` (`coreContinuity`: in the mineral structure, the lit sheets' floor along its core).
- **B03b-6** (`/habitat/b03net`, look `veinNet`): `components/VeinNetwork.jsx`.
  - VeinStudy `carry`'s material and two-pass shader over every join and cord as one geometry: rows with `aLink` (presence, parcels) and `aRow` (phase offset, cord or join, turn sign, length).
  - Presence is from records, eased in simulation time, with the rebuild logic of the tidal tissue.
  - `uRest` scales its resting motion; `uAhead` its fullness ahead of matter.
  - `driveTissue(…, settleScale, maxEntries)`: with `maxEntries` it keeps the strongest entries (16 for the network).
- **B03b-7** (`/habitat/b03final`, look `veinNetFinal`): `VeinNetwork refine` (define `REFINE`).
  - `aForm`: its width's own variation, its root-like end envelope reaching the node, and the ground's curvature across.
  - It follows the ground's curvature; its ends go in flatter and wider, quiet at rest and present with matter.
  - It has a width floor and organic variation, a thicker section and less twist.
  - `uTideForce` (review only) holds the tide. **`residueDense`** (B02c): `ScatterLayers` to `SharedResidue` `dense` to `createPatchMaterial({ dense })` (define `DENSE`): a deposit counts only as far as it holds a share of its local peak (`peakAround`, filtered samples at fixed offsets: continuous). Its margin is torn by the ground's noise, it is fullest at its core, deeper and less silvered when dense, with no arrival flash.
- **`cueOwnColony`:** the commons' opt-in `ownByColony` (`lib/morph.js`). A resident's own puffs are its own
  colony's; `Lifecycle.gather` passes its colony to `cueAt`. Off everywhere else.
- **`?signaldebug`:** `components/SignalDebug.jsx`. Paths, puffs, releases, arrivals and films are drawn and named,
  each arrival given as received / behaviour / matter, with a panel.
- **`?quietair`:** the air's decoration hidden, for checking (`Habitat.jsx`).

### The Core studies and the Accreted Habitat (studies 51–75)

- **C01** (`/habitat/c01s`, `c01r`, `c01f`; space field `coreSite`): HYPOTHETICAL Core formations, studies only (doc 51).
  - `hooks/useCoreSite.js` gathers the actual island from the page (ground on a 0.1 grid, residents' feet, colonies, joins and cords, residue at arrival) and builds in `lib/coreSiteWorker.js`.
  - `lib/coreSite.js`: kinds `strata`, `sanctuary`, `terraces`, each a distance field, sampled once on the mesh's grid, meshed by `surfaceNets`, and a volume (RGBA half floats: age, layer coordinate, height above ground, inside) with its band table (96 bands).
  - `components/CoreSite.jsx` draws it with `lib/coreSiteMaterial.js` (the Core's glass as layered ice: bands from the table, no amber) and `createCoreTransmission` (the scene behind, re-drawn each frame); every sixth vertex is met by the visitor. Exposed as `window.__habitat.coreSite`.
- **C01 revised** (`/habitat/c01arm`; space field `coreArmature`): a SPECULATIVE distributed armature (doc 52).
  - `hooks/useArmature.js` gathers the actual Habitat (ground, feet, colonies, joins and cords, residue at arrival) and builds it on the page's thread (about 0.1 s).
  - `lib/armature.js`: bands (rings across a lipped band, per-point half width and turn, `aSide`, `aAge`), roots, overhead branches, laminae, pendants, threads, beads and reeds, in three families. Attributes per vertex: `aAlong`, `aSide`, `aThick`, `aAccum`, `aHang`, `aSway`, `aPhase` and `aAge`.
  - `components/Armature.jsx` draws them with `lib/armatureMaterial.js` (defines `BAND`, `FILM`, fine; slow sway of what hangs). None writes depth: drawn after the residents and the tissue (3.5, 3.6, 3.7). The bands' lower vertices are met by the visitor. Exposed as `window.__habitat.armature`.
- **C01 spatial field** (`/habitat/c01field`; `coreArmature.kind: 'field'`): a SPECULATIVE distributed field of formations (doc 53). ARCHIVED 2026-11-29 (route kept).
  - `lib/armatureField.js` `buildField`: formations from control points `[x, height above ground, z, half width, turn]` (lying, then lifting), with eyes, a fork, folds, swellings and fine extensions; young formations rooted from the actual residue, their lying parts kept on land and clear of feet and joins. Bands only (films and fine empty); `aSway` is how free a part is.
  - `band()` in `lib/armature.js` takes optional `rib` and `cup` (per point); c01arm passes neither.
  - `lib/armatureMaterial.js` define `FIELD` with `FIELD_LOOK` (cooler, no warmth): clear between rib and lips, density in structure and inclusions; only free parts bend (`uBend`, periods of 70–130 s, the phase drifting along). `useArmature` picks the builder by kind.
- **C01 refined** (`/habitat/c01arm2`; `coreArmature` as c01arm's, with opt-in options): c01arm with new ground connections and a cooler material (doc 54); `/habitat/c01arm` is its fallback (unchanged).
  - `buildArmature` options: `follow` (heights eased along a band above the ground beneath, so lying parts follow it), `waterBase` (heights over water from its surface), `lyingRib` (lying parts rounded over a rib); per band, `roots: { start, end }` and `sideRoots` (lying roots narrowing into long tails via `groundRoot`, kept clear of feet and joins by their width; in `follow` mode random roots use it too).
  - `band()` takes `rib` per point. `lib/armatureMaterial.js` adds `uGlow` (lips, nodes, veins; `ARMATURE_LOOK.glow` is its pearl, so c01arm is unchanged); c01arm2's colours come from its config's `look`.
- **C01 accreted canopy** (`/habitat/c01acc`; `coreArmature.kind: 'accreted'`): the Core accumulated from smaller structures (doc 55); c01arm2 and c01arm are its fallbacks.
  - `lib/armatureAccreted.js` `buildAccreted`: `volumes` (tubes along paths `[x, height, z, half across, half up, density]`, a frame along each), filled by local density:
    - `underside`: `lamina` fans layered on the lower surface, with bellies, holes, and flatter low down;
    - `membrane`: lipped strands tapered at both ends, a few broad ones at the top and sides, ending at `membraneFloor`;
    - `accrete`: laminae on membranes;
    - `hangAt`: pendants and threads;
    - `deposit`: embedded `dome`s.
  - Young accretions come from the actual residue. Every unit is kept clear of feet and joins by its size.
  - `lib/armature.js` exports `lamina`, `strand` and `bead` for it (unchanged); `useArmature` picks the builder by `kind`. Rendered with the armature's families (bands: membranes and domes; films: laminae; fine).
- **C01 grown sheets** (`/habitat/c01acc2`; `coreArmature.kind: 'sheets'`): the accreted canopy in the Habitat's own language (doc 56); c01acc and c01arm2 are its fallbacks.
  - `lib/armatureSheets.js` `buildSheets`: one element, `sheet(spec)`. A surface along a course, from its source or `from` a host sheet: section cupped, rims rolled, young edges ruffled, folds, wandering veins, a second skin where old.
  - **Its outline:** a field on its vertices (`aSway`, below 0 outside), from its sides, its source (none where `from` or `rooted`) and its convex free end, joined by a smooth minimum, broken by lobes, erosion and holes.
  - **At every scale:** `sheets` (primary, fused secondaries), `buds` (small sheets fused at junctions), `crusts` (patina layers conforming to a host's underside) and `deposits` (the same on the ground).
  - Every drawn surface is kept clear of feet and joins (the sheet is rejected otherwise).
  - **Material:** `armatureMaterial.js` `SHEET` (two-sided, still). It discards outside the outline, draws a lip inside every edge, density by age and veins, embedded matter and a few growth lines near edges; a crust (`aThick` −1) is quieter.
  - **Rendering:** `components/Armature.jsx` draws a `sheets` family when present (renderOrder 3.45) and skips empty bands. `useArmature` maps `kind` to builders.
- **C01 woven** (`/habitat/c01acc4`; `coreArmature.kind: 'woven'`): c01acc's composition refined (doc 57); c01acc is its fallback.
  - `lib/armatureWoven.js` `buildWoven`: `courses` (`[x, height, z, half width, bank, maturity?]`), each drawn as 2–3 braided `strands` (films round its axis; apart where young, drawn together where mature), soft `layers` within its body where mature (no lip), and a few `branches`. Maturity from c01acc's `volumes` (the envelope) and where courses meet, or given per point. `deposits: false` adds nothing on the ground.
  - A film: rows along a spine with a cambered, S-curled section conformal to its course, rolled rims, lobed edges, rounded ends; its outline a field (`aSway`) cut in the shader; normals from the surface; cut into meshes of 34 rows so they sort. Rejected if it comes low near a foot or a join.
  - **Material:** `armatureMaterial.js` `WOVEN`, premultiplied (the residents' film optics): a faint tint blended over, light added (lips at least two pixels, grazing, folds from curvature, held matter where mature), tone-mapped and fogged on its own. `Armature.jsx` draws `filmList` one mesh each (`armature-woven-<layer>`, renderOrder 3.45).
- **C01 grown and accreted** (`/habitat/c01grow`, `c01growh`, `c01accr`, `c01accrh`; `coreArmature.kind: 'grown'`): docs 59–60; c01acc is their fallback.
- **Accreted Habitat** (`/habitat/acchab3`, doc 65; `/habitat/ahab`, doc 66, the candidate). Both rest on the lifecycles' opt-in consolidation record (`lib/lifecycle.js` `consolidate` → `lain`: matter × s lain per residue cell, capped by the present matter × `hold`; read by nothing in the simulation).
  - **The candidate:**
    - `components/AccretedHabitat.jsx`, mounted when a space sets `accreted`.
    - `lib/accretion.js`: `AccretionField` (record → maturity, box ∘ box, log calibration; tiles); `buildSkin` / `updateSkin` (mineral crust and collars); `sailMesh` (glass sails); `growTile` (the grammar per state, deterministic per tile).
    - `lib/accretedMaterial.js`: mineral, glass and crystal shaders.
  - **Live:** tiles are grown one state per frame; bodies follow the live maturity (per-mesh transforms, per-body uniforms on one material); crystals are one instanced mesh.
  - **Review:** `?speed=K` (lifecycles' `setSpeed`) and a small clock in `Habitat.jsx` (`SimClock`), shown only with `?speed` or `?at` on such a space.
  - **Refined candidate** (`/habitat/ahab2`, doc 67; `accreted.kit: 2`). The same component and runtime (field, tiles, follow, recession), with `lib/accretionV2.js` (ridge-traced sheets, families, crust and curved collars) and `lib/accretedMaterialV2.js` (`MeshPhysicalMaterial` transmission per body with injected per-vertex thickness and live warmth, a procedural PMREM sky; the crust shader with alpha-to-coverage edges). `ahab` takes the original kit unchanged.
  - **Surface to structure** (`/habitat/ahab3`, doc 68; `accreted.kit: 3`): `lib/accretionV3.js` (flowstone crust, continuous collar ridges, one-surface sheets with growth coordinates, lateral sweeps) and `lib/accretedMaterialV3.js` (premultiplied sheet shader with growth lines, bands, two-toned faces and a mineral base; flowstone crust shader). Kits 1 and 2 unchanged.
  - **ahab refined** (`/habitat/ahab4`, doc 69; `accreted.kit: 4`): `lib/accretionV4.js` and `lib/accretedMaterialV4.js`, copies of doc 66's files with a modest arrangement, crust and glass refinement; its crust tiles queued and built within about 3 ms a frame. **`?at=` on Accreted spaces** (`Habitat.jsx`): the ahead steps run in slices of about 40 ms after the lifecycles are built, the scene mounted only when they are done (elsewhere `?at=` is synchronous as before).
  - **final polish** (`/habitat/ahab5`, doc 70; `accreted.kit: 5`): `lib/accretionV5.js` and `lib/accretedMaterialV5.js`, copies of kit 4's files: asymmetric crest profiles with the curl at the peak, wave proportions (height ≤ 0.6 × base), thicker roots and thinner lips, few scoops; glass colour families per body with a live mature identity (`uBody.w` = generation, kit 5 only), softer highlights, a desaturated light on the glass; a crust lower in chroma, partly transparent where moderately thick. Built as kit 4 (queued crust).
  - **membrane-derived bodies** (`/habitat/ahab6`, doc 71; `accreted.kit: 6`, an experiment, stopped): `lib/accretionV6.js` `bloomMesh` calls `buildBlooms` (unchanged) for a sail's place, facing and size and builds the surface as a thick shell in the sails' layout; only in `accreted.trial` tiles; `lib/accretedMaterialV6.js` as kit 5's, denser, its root mineral further up.
  - **free membranes** (`/habitat/ahab7`, doc 72; `accreted.kit: 7`; exploration routes `ahab7a`–`ahab7j`): `lib/accretionV7.js` grows, in trial tiles (or everywhere without `trial`) with a membrane variant `mv`, the residents' `buildBlooms` surfaces freely (leaders with families where most mature, young frills, widths capped) as variable-thickness shells (`tf`, root band `rootFrac`, crest veins; `aRoot` attribute); `lib/accretedMaterialV7.js` colour families, a thin-film shift, mineral roots, opal by maturity (`uOpal`, `uFloor`, `uRootMix`, `uRootA`).
  - **final material** (`/habitat/ahab8`, doc 73): kit 7's geometry with `accreted.mat: 8` → `lib/accretedMaterialV8.js` glass (`look8` = glacial depth, opal fields, nacre luster, milk; `floor8`); object-space colour fields (`vL`), no grazing darkening; mineral and crystal as kit 7.
  - **colour harmony** (`/habitat/ahab9`, doc 74): ahab8 with `accreted.harmony: 1` → the glass's tint from one continuous `ramp()` (ice → lavender-opal → pearly opal → rose) by the height above the body's root (`vHt`, world, live with growth) and a slow place field (`vW.xz`), instead of a family per body; everything else ahab8's.
  - **long-term hierarchy** (`/habitat/ahab10`, doc 75, a research extension): `accreted.kit: 8` → `lib/accretionV8.js` (kit 7's copy) with `hier`: `coreContext` (a tile's core: connected collective tiles, extent, axis, peaks, primaries; or its halo's relative maturity), `coreSizes` and `extentCap` (a primary's live height by its core's extent, applied in `AccretedHabitat.jsx`'s targets); material and everything else ahab9's.
  - `lib/armatureGrown.js` `buildGrown`: each authored course is a sheet grown by `lib/sheetSolver.js` (unchanged; Study 28K's grammar): pinned at its source and along its middle, nearly weightless, growing only where mature (margins more than middle), self-contact; newer layers curl out of its margins, skins double its old parts, bridges span between close margins. Output `forms` (geometries in the film layout), drawn by `Habitat.jsx`'s `Formation` with the residents' film material.
  - `accrete` (doc 60): generations of small grown sheets, each held in older tissue (any older generation or its own: accretion), reaching toward points of an accumulation field (c01acc's volumes, or the record); kept beneath and between the primaries, never hanging. One merged mesh per generation (`geometry.userData.part`).
  - `historyMaturity`: maturity along courses and in the field from the pre-arrival record (`lib/coreHistory.js` `readRecord`), read only.
  - Structural volume (doc 61; `/habitat/c01vol`, `c01volh`, `c01volh1800`), all opt-in:
    - `accrete.rise`: leaning sheets from shared ground foundations into the tissue above, held at both ends;
    - generation modes `edge` (beyond older margins), `bridge` (spans to a neighbouring sheet) and `chain` (develops earlier units), with `edgeHosts`;
    - per-course `kMin`;
    - `edgeW` (rims in metres);
    - `historyMaturity.abs`/`ref` (how long matter has lain, a fixed calibration);
    - per-generation `samples` (fixed opportunities instead of a target count).
  - Collective morphology (doc 62; `/habitat/c01col`, `c01colh`, `c01colh1800`), all opt-in:
    - `collective`: each course is split into bodies (mature, aloft stretches: intermediate sheets grown one out of another in strands, their orientation related along the course, rolled margins where mature; one merged mesh, `part: 'body'`) and clear extensions where it leaves them (sub-courses grown as primaries, narrow and held where they emerge: `inner` start, end or both; `part: 'ext'`);
    - per generation `align` (grows along its host), `cover` (only between layers of other sheets) and `minH`.
  - Readability and extension (doc 63; `/habitat/c01colr`, `c01colf`, `c01colx`, `c01colxg`), all opt-in:
    - `collective.split` (each body sheet its own mesh, so three.js sorts them far to near); `optics` { a, t } and `rim` [young, mature] (film alpha, tone and rim width by maturity; also `extOptics`, `extRim`, and per generation `optics`);
    - `bankMature`, `twistMature` (mature sheets turn and twist further); `spread` (maturity spread along a course, so bodies grow on from mature places; per course too);
    - `fromSeed` (bodies grow both ways from where they matured first), `reach` and `spanMax` (young reaches beyond a body; clear joins between bodies), `extTip`;
    - `develop`: births from the record (when each place became mature, `aBirth`, grown from `aAnchor`), ordered after their hosts, rescaled so all has grown by arrival (`stats.devScale`); revealed by the film's uGrowth (Formation holds it at 1).
- **C01 from history** (`/habitat/c01hist`, `/habitat/c01hist1800`; `coreArmature.fromHistory`): the woven construction with its courses read from the pre-arrival record (doc 57 §5).
  - `lib/coreHistory.js`: `readRecord(lives, support)` copies at arrival each colony's settled films (from `films` and `log`: where each came away, its lift, where it settled, matter, world time), the B03 strands (pts, carried) and colony ages. `coursesFromRecord` makes a stream per colony and period (matter-weighted flight direction, extent, a damped quadratic bend, spread, age) and an arch per cord between colonies with a history; crossings separated (older above); maturity from age and meeting; `years` a declared extrapolation. Read only: no matter is moved or added.
  `window.__bloomLog` (with `__circLog`) holds the drawn values. **`supportLook: 'opticMineralR2Emerge'`**: F″ with `birth: 'emerge'`, born at full density, its lead taper scaled by the new attribute `aBirth` (0 leaving the root, 1 once `emergeLen` m out; `emergeMin` of its length at first). Every other look's shader ignores `aBirth`.

### Lifecycle states, exchange and mutual support (studies 40–42)

Study 40 ([Lifecycle states](40-lifecycle-states.md)) adds M5L (`/habitat/m5l`): M5R2S with lifecycle states.
Both parts are opt-in; M5R2 and M5R2S are unchanged.
- **`dormancy` (`lib/lifecycle.js` `DORMANCY`):** `Lifecycle.liveStates` in place of `live`.
  - A standing resident spends matter (`upkeep`). `layShed` lays what it spent in a ring around its foot, once a
    second.
  - It takes up matter within its reach (`takeUp`, by stage; `reachOf` for a dormant one, growing while it
    rests). It never takes up its own `bySource` matter.
  - Stage `'dormant'`: entered below `enter`, left at `leave`, ended at `spent`. A resident whose films have gone
    rests instead of ending.
  - `flow` is a record for the display.
- **`states` (`LifecycleLayer`, through `ScatterLayers`):** a resident drawn by its fill and flow (`LIFE_STATES`).
  These drive its gathering's target and spring, its breath (phase carried on), and the air's bend. Its posture
  follows the simulation's recline (`postureOf(r, states)`, `POSTURE.rest`). Noticing and the encounter take
  `'dormant'` residents.

Study 40b ([§8](40-lifecycle-states.md)) adds M5L2 (`/habitat/m5l2`). M5L is unchanged.
- **`lifeStates: 'curl'`:** at rest a resident rolls its sides in through the noticing's cup (`uNoticeCup`, now also
  set when it is not noticed) and relaxes its folds, instead of gathering. Its edges lead and lag
  (`LIFE_STATES.curl`). Its crest uses a gentler posture (`POSTURE.restCurl`).
- **`filmTrack: 'tissue'`:** the film define `TISSUE`, for curved, translucent films with warmth at the edge
  (`components/AirFragments.jsx`).
- **`cueFront: 'color'`:** AirWisps define `CUE_FRONT_COLOR`: the cue's colours by how far it has travelled
  (`cueFrontTravelled`, `lib/wisps.js`), turning with the view, at the `CUE_OVER.color` strength.
- **`transmitWakes`:** the SignalDriver runs in the revised view too, and a resident waking (`wake`, a log record
  only) sets off a front as a resident forming does.

Study 41 ([Exchange between colonies](41-exchange.md)) adds M5X (`/habitat/m5x`). M5L and M5L2 are unchanged.
- **`exchange` (`lib/lifecycle.js` `EXCHANGE`, `Exchange`):** one `Exchange` is shared by the Habitat's lifecycles
  (`buildLifecycles`).
  - `takeUp` also reads nearby colonies' residue within a resident's reach. What is taken is that colony's
    `exported` and this one's `imported`; the ledger counts both.
  - A giver releases only its surplus above `reserve`, as several thinner films, and stands again.
  - `carry` lets thinner films sink more slowly and hold their height longer.
  - The SignalDriver's `imports` set off a landmark front at an `import` record.

Study 42 ([Mutual support](42-mutual-support.md)) adds M5M (`/habitat/m5m`), M5M2 (`/habitat/m5m2`), M5M3
(`/habitat/m5m3`) and M5M4 (`/habitat/m5m4`). The four share the simulation and differ only in how the cue's air
and the films are drawn.
M5X, M5L2 and M5L are unchanged.
- **`support` (`lib/support.js` `SUPPORT`, `Support`):** one `Support` is shared by the Habitat's lifecycles
  (`buildLifecycles`, with the exchange and the commons). `remake({ support: { … } })` takes rules over `SUPPORT`.
  - The tissue: strands between colonies within 9 m over land (a spanning set, then each colony's nearest), and a
    root per resident to its colony's hub. Parcels move along it on the world clock (`reach`).
  - `Lifecycle.callForNeed` breathes a need into the commons; `hearNeed` gives surplus above a reserve to the need
    gathered; `spendToNeed` sends a hearing resident's upkeep there instead of the ground; `receiveSupport` lays
    what arrives at the needy resident's foot as residue (source `support from colony N`). The ledger counts
    `given` and `received`.
- **The commons (`lib/morph.js`):** puffs have a `kind` ('release' or 'need'), a display `show`, and their own
  `fade` and `life`. `cueAt` reads one kind (releases unless asked), so needs set off nothing a release does.
- **`components/SupportLayer.jsx`:** the tissue as faint pearl threads, fuller with use; a moving parcel is a pale
  champagne bead in its thread.
- **`cueAir` (`Habitat.jsx`):** the layer that draws the cue in the air, in place of MorphAir; each sets AirWisps'
  `wispFollow`.
  - `'threads'` (M5M, `components/CueThreads.jsx`): ribbon threads for each event.
  - `'airthreads'` (M5M2, `components/AirThreads.jsx`): a standing field of flow lines along the wind, tinted where
    the cue is.
  - `'gusts'` (M5M3, `components/CueGusts.jsx`): no standing lines. Short traces are born at a cue puff's leading
    edge, wherever it is relative to the visitor, ride the air and dissolve; they are drawn at world width, a need's
    rose, a release's lilac and ice.
  - `'wisps'` with `cueFront: 'reveal'` (M5M4, AirWisps `CUE_REVEAL`): nothing is drawn for the cue. Where the
    simulated cue is (`cueAt`), the wisps' own residue and mist are fuller and take its colours (a release's lilac
    to ice, a need's rose); M2's release points at events are not used.
- **AirWisps `over` (`airOver`, M5M4):** the residue laid over the scene as pale air (premultiplied, `OVER`)
  instead of screened. Screened, as Explore's dark ground wants, it hardly shows over the Habitat's pale one.
- **`components/DriftSnow.jsx` (`filmTrack: 'drift'`, M5M2 and M5M3):** each film as a dispersing scatter of fine
  specks and a remnant or two. It drifts, lands one piece at a time and is taken into the ground. It replaces
  SnowFilms' flocs.
- **AirWisps `cueFront: 'flow'` (`CUE_FLOW`), tried and not used (the spaces set `cueFront: false`):** slots go to
  recent needs and releases by their `show`
  (`cueFlowSlots`); the cue's own air lives a minute, is carried level at its own height and drawn as fine long
  filaments. The front stays at half its threshold, the overlay is brighter, and the cue's traces are not let go
  along the line of sight.
- **`components/SnowFilms.jsx` (`filmTrack: 'snow'`):** each lifecycle film drawn as a few flocs of irregular
  translucent tissue, in place of the instanced film and its traced path.
- The new layers write their colours as seen (`setStyle(hex, LinearSRGBColorSpace)`), as AirWisps' literals are.

### The material cycle and demand–supply recovery (studies 43–45)

Study 43 ([The cross-life material cycle](43-material-cycle.md)) adds M5A (`/habitat/m5a`): M5M4 with two opt-in
rules on the Lifecycle. Off, as before.
- **`inherit` (INHERIT):** two `travel` grids keep, per cell, the matter-weighted way its films came (from release
  point to settling). They are reduced in share as matter is taken up or seeps (`forgetWay`). `form` turns the
  deposit's lean toward that way by its agreement (`inheritedLean`) and records it (`r.lineage`, the `form` event's
  `inherited`). `?inherit=0` turns it off for a same-seed comparison.
- **`start` (START, 0.05):** the least matter a place must hold to start a resident, as a per-lifecycle value
  (`this.start`; LIFECYCLE.start, 0.1, by default).
- `CycleDebug` draws, at a new resident, the way its matter came (blue), the deposit's lean (grey) and its lean
  (green).
- M5A2 (`/habitat/m5a2`, `releaseBow`): LifecycleLayer `bow`, drawn only. `postureOf` bows a releasing resident by the
  share of its need it gives (POSTURE.bow, from `shedTotal` and its films still to go), relaxes it from that bow
  after a release, and folds a dormant one lower (POSTURE.dome). The simulation's recline, and where films leave,
  are unchanged.

Study 45 ([Demand–supply recovery, made visible](45-demand-supply-recovery.md)) adds M5B (`/habitat/m5b`): M5A2 with B
drawn, the simulation unchanged.
- **SupportLayer `look: 'bundle'` (`supportLook`):** each moving parcel drawn as an instanced bundle at its real
  position, along its heading (SUPPORT_LOOK.bundle). The thread shows near a parcel and narrows just behind it
  (`BUNDLE`). An arrival (`support.arrivals`) is drawn into the receiver's foot over `sink` s.
- **LifecycleLayer `receive`:** the cycle's `grow` glow scaled by what the resident can take in now.
- **`SupportDebug` (`?supportdebug`):** strands, roots, parcels, arrivals and need puffs drawn; events in world
  seconds, receivers and the world ledger listed.
- **M5B2, `supportLook: 'amber'` (`components/SupportAmber.jsx`, AMBER):** each parcel drawn as an instanced,
  noise-displaced amber body (the Core's colours and absorption; flecks, glints and flow lines; a lavender rim) in an
  instanced cradle of tissue. It gathers over `gather` s after `born`, is squeezed in pulses, and settles into the
  receiver's foot over `absorb` s after its arrival. The thread's response is M5B's.
- **M5B3, `supportLook: 'tissue'` (`components/SupportTissue.jsx`, TISSUE):** each parcel a ray-marched volume in an
  instanced box. It holds a tissue swelling (skin, fibres, a closing tail) and amber-rich matter (three
  concentrations and a trail, the Core's absorption). It gathers after `born` and opens after the arrival. The thread
  (`TISSUE` define) is drawn only near moving parcels, as a soft vein.
- **M5B4, `supportLook: 'vein'` (`components/SupportVein.jsx`, VEIN):** no thread. For each moving or just-arrived
  parcel, the stretch of its route around the matter (`back` behind, `ahead` ahead) is rebuilt every frame as a
  tube on the route's curve (`support.pointOn`). Its radius is stretched near the matter and made uneven by the
  route's distance. In the shader, the matter's concentration runs along it from the front (`aU`), with strata that
  move at `flow`. Its amber is absorbed through the channel's middle, and the tissue's fibres are fixed to the route
  (`aG`). At an arrival the front stays at the foot and the body draws together there over `absorb` s.
- **M5B5, `supportLook: 'infused'` (`components/SupportInfusion.jsx`, INFUSION):** no thread.
  - **The band.** For each moving or just-arrived parcel (at most `most`, the nearest first), the stretch round its
    matter is rebuilt every frame. It is a flattened dome across (`across`), with a flat strip of ground beside it
    (`skirt`), along the route's curve.
  - **Its size.** The dome's half width and height (`aSize`) swell near the matter and are made uneven by the
    route's distance.
  - **The volume.** Each dome fragment marches the eye's ray in the route's frame (`aDir`, `aCross`) to the dome's
    far side or the ground (`steps`). Along the way it gathers tissue (two inner layers fixed to `aS`) and matter.
  - **The matter.** Its envelope runs along from the front (`aU`, drawn together at an arrival). Inside it, a haze
    and ridged strands of warped noise move at `flow`. It is absorbed per channel (`absorption`, `density`), with
    emission equal to what it absorbs.
  - **The rest.** The skin's sheen comes from fixed folds; the strip beside it carries a little warmth and shade.
- **M5B6, `supportLook: 'flow'` (`components/SupportAmberFlow.jsx`, FLOW):** SupportInfusion's band and march,
  with these changes.
  - **The tissue.** No milky volume: one clear inner membrane. The skin shows as rim, fold highlights and shade, and
    is shown over `back` and `ahead` (4 m and 1.2 m), with `present` and `stretched` reckoned in the shader from
    `aU`. The swell is mostly in height.
  - **The matter, two layers.** Below, a body: honey-gold tones, dark flow lines and sparse inclusions, moving at
    0.85 × `flow`. Above, veils: ridged champagne strands, moving at 1.3 × `flow`.
  - **Its front.** Fingered: the veils' envelope is offset ahead.
  - **Its light.** Albedo below 1 where it is thick, and a gentler `absorption`.
- **M5B7, `supportLook: 'substrate'` (`components/SupportSubstrateFlow.jsx`, SUBSTRATE):** M5B6's shading with the
  geometry rebuilt.
  - **Strips.** Each route segment within the shown stretch is its own strip (`pieces`, `rings`), its centre on a
    Catmull-Rom spline through the segment's samples (`curveAt`).
  - **Hubs.** Segments that meet at a hub run `cap` past it, with a rounded taper, and swell there (`node`,
    `nodeReach`). The overlapping ends count half (`aMeta.y`).
  - **Across.** A dome on the ground's slope (`aDir.z`, from `support.groundAt` either side), built only above the
    ground. Its base sinks by `sink` + `sinkVary` and its crest stands by `crest` + `crestVary` + `crestSwell`. The
    shader marches in coordinates measured from that sloping ground.
  - **The matter.** A leading mass (`head`), concentrations behind it (`pockets`), two streams (`c1`, `c2`), and a
    trail in patches. Their slowly varying terms are found once per fragment.
- **M5B8, `supportLook: 'substrate8'`:** the same component with `SUBSTRATE8`.
  - **At hubs.** `junctionReach` and `capSink`, with tissue and matter weighed apart (`aMeta.zw`).
  - **The matter.** `bodyLength`, `pocketFloor`, `pocketDetail`, `veilFloor` and `veilWeight`.
  - **The skin.** Quieter, by `spec` and `rim`.
  - **The tissue.** Roused by the matter passing (`rouseByMatter`).

### A01, E03 and A02

A01 (`/habitat/a01`, [working checklist](Working_Checklist_2026-11-23.md)) is M5B8 with its films redrawn
(`filmTrack: 'floc'`). The simulation's behaviour is unchanged; M5B8 and DriftSnow are kept.
- **`components/FlocSnow.jsx`:** each film is one aggregate of fine grains with its own habit and size: a compact
  mass with gaps, a loose strand or a branched one (`habits`). Its lumps are never round (two or three clumps run
  together, each drawn out along its own axis) and are bridged by finer grains. Fuller grains toward a lump's middle
  hold a lilac-grey body. Each clump is wrapped in a binding drawn as a fine net of tissue: warped open cells, thin
  uneven walls, broken places. Where its cells would be finer than a few pixels it becomes a firm, holed, top-lit
  body instead. Most films carry delicate fibres (fine continuous strands, some spanning two lumps); a fibre is not
  drawn beyond a few metres. Rarely a film carries a membrane cell. In the air it loosens (the tail sooner, a few
  fragments apart), is drawn out along the air and turns over. From afar the binding stands in for grains too fine to
  draw (`farBinding`). Sprites are drawn at the depth of their nearest part, so the ground does not cut them.
  Round each aggregate a loose periphery (A01 polish): a share of its grains, loose about the core, and a few small
  flecks of binding, further out the looser the film (`periphery`, `reach`, `disperse`, `flecks`), drawn out
  downwind (`trail`); its satellite clumps lie further out. For contrast against the pale ground the fuller grains
  are more (`dense`), the lumps' lilac-grey depth deeper (`dense3`) and the binding a little firmer; nothing is
  brighter. The grains are as many as before; the flecks and satellites add about 7% to a film's sprites
  (`PER_FILM` 752). The film's path and landing are the simulation's, as before.
- **Release posture (`releaseBow: 'continuous'`, LifecycleLayer `postureOf`):** the bow is drawn without the
  stepwise jumps M5B8 shows. While it lies down, the bow takes the share it is about to give by the simulation's own
  rule (the record is set only as the release begins). It starts from the posture it stood in. Between films it
  deepens by the simulation's own release times rather than a notch a film. The posture is drawn only;
  `releaseBow: true` (M5B8) is unchanged.
- **Stalls as grown forms arrive (every Habitat space; nothing drawn changes):** as each grown 02/04 form came from its
  worker, three things stalled the walk for a fraction of a second up to about a second:
  - the presence's body was built again whole, with every colony's geometry, and the visitor stopped where it was;
  - every earlier 04 form was placed and uploaded anew (`cellularForms`);
  - in development, the camera's props were cloned by React's performance tracks.
  Now the colonies' part of what the visitor meets is built once. Each form's part is built once and joined to it
  (`unionProxy`), with the forms read by reference (`formsRef`). A 04 form, once placed, is kept (`PLACED_CELLS`).
  What is left at an arrival is the new form's own placing and upload, about 0.1–0.17 s.
- **Ground layers drawn first (`groundFirst`, A01 only):** the colony's ground skin and the residue are translucent and
  sorted by their middles. Seen from places nearer the colony's middle than a resident, they were drawn after it,
  over it, and a small resident seen close and face on all but vanished under the ground's texture. With
  `groundFirst` they are drawn before everything else translucent (`renderOrder` −2). Nothing above the ground can be
  behind them, so this is right from every place. M5B8 is unchanged.
- **Landing (`lib/flocLanding.js`):** the simulation settles a film 0.1 above the ground and puts it there in one step.
  The drawing comes down the rest of the way over `LANDING.land` s at its own sinking speed, goes on a little across
  (`glide`), and its parts' drift slows to rest. Its parts then pass into the ground in order, fine and loose ones
  first and each lump from its edge in (`passed`, `passedShare`).
- **Handoff (the Deposit's `handoff`):** `settle` records where each film's matter went (`f.laid`; nothing in the
  simulation reads it). The Deposit draws the residual less each settled film's share still to pass in, so a film's
  matter is drawn once, and its fresh-deposit warmth follows the same share per film. Arrivals by support are drawn
  as before. Once every film has passed in, the residue is drawn exactly as in M5B8.

E03 (`/habitat/e03`, [working checklist](Working_Checklist_2026-11-23.md)) is A01 with what a visitor sees made
legible where static forms meet and hide one another (ScatterLayers `readability`). The geometry, the simulation and
B are unchanged; A01 is unchanged.
- **Membranes drawn one by one (`sort`):** the colonies' static membranes were one mesh for the whole world, sorted at
  its middle, so a resident behind a membrane was drawn over it. Each is now its own mesh (built again apart from its
  own seed: the same geometry), sorted with the residents.
- **Opening round a strand (`clear`):** where a Bridgework strand passes through a membrane, the membrane opens round
  it, by how far the nearest strand passes each of its points (`aClear`, `CLEARANCE`). The strand no longer seems
  cut where it enters the sheet.
- **A strand at the eye (`near`, Bridgework solids, `NEAR_DITHER`):** within 0.7 of the eye a strand gives way as a
  fine dissolve fixed to the screen, gone within 0.25, rather than walling off the view. It is opaque, so it is
  dissolved rather than faded, which keeps it out of the translucent sort.
- **The ground skin seen edge on (`graze`, `uGraze`):** the colony's ground skin is darker than the ground under it
  and was most opaque seen edge on, so from a low eye its far fringe and veins drew a dark rod across the arrival.
  It now gives way as the sight line flattens (a rise of 0.16 to 0.04). Seen from above or close by it is as
  before. (Shading the veins as level ground further off did not remove the rod.)
- Not changed: strands still pass through membranes and near residents, and shards still sink into the terrain.

A02 (`/habitat/a02`; [working checklist](Working_Checklist_2026-11-23.md)) is E03 with the ground's shared matter
drawn once, wherever it lies, as organic mineral accretion (ScatterLayers `sediment`). Each colony's Deposit
is off there (LifecycleLayer `deposit`), and so is the colony skin's decorative crust (`uCrust`), so that only the
residue reads as sediment; every other space keeps both.
- **Source of truth (`lib/residueField.js`, read only):** the residual of every colony's lifecycle, summed per cell
  (A's films, B's `receiveSupport` and `layShed` put matter there; `takeUp` and the tissue's seep take it out). Per
  cell it draws the amount, how recently matter arrived, how long it has lain and how recently matter was taken, as
  a 256² RGBA8 texture (amount sqrt-encoded). It is read again when a colony's `version` or its films passing in
  change (about 1.8 ms with every colony changed).
- **Coverage (`components/SharedResidue.jsx`):** tiles of 16 × 16 cells laid over the terrain wherever matter has
  come within two cells, lit with the ground's slope. Before, each colony drew only its own grid inside a square
  about itself, and about a fifth of the matter lay outside it.
- **Surface (organic mineral accretion; the second pass, lamination, is `lib/sedimentLamination.js`, `/habitat/a02l`):**
  two scales from the same field.
  - A thin layer (`lib/sedimentMaterial.js`): a few sheets, each where the matter is enough for it (its log), each
    a real slight thickness (a lip inside its edge, a crease of shadow outside), its edge broken finely and offset
    from the others, so the sheets overlap partly rather than nesting; within, fine grain and nacre-like growth lines
    running one way in a region and another in the next; warm grey, pearl, blush and a cooler pearl; a restrained
    nacre and satin sheen; read through a cubic B-spline and a slow warp of the place.
  - Where it is dense, small solid accretions standing in the layer (`components/ResidueAccretions.jsx`, geometry
    `lib/accretionGeometry.js`, material `lib/accretionMaterial.js`): botryoidal aggregates (fused lobes of two
    sizes, gathered in a cell about a point of their own), coralloid knobbled tufts, and nacreous chips where it
    thins; milky, chalcedony-like (soft wrap, cooler translucent rims, light through the rim, fine growth layers).
    Each cell holding matter has a few candidates fixed to its place; each appears once the cell's amount passes its
    own threshold, grows with it and shrinks away as it is taken, so they represent the matter, never add to it.
    Regions lean to lumps or tufts. Drawn instanced within 13 units of the visitor, re-read as the matter changes
    (at most every 0.25 s) or the visitor moves 0.8.
  Drawn after the colony's ground skin and before what stands on the ground (`renderOrder` −1). (The first pass,
  an order of binding threads, cells and pores, read as noise and honeycomb; the second, soft terraces, as flat
  discoloration with contour-like edges.)
- **Patches (`lib/residuePatch.js`, `/habitat/a02p` and the spaces built on it):** soft lobed patches from the same
  field, with no accretions; the colony skin's crust comes back, refined (`crust: 'refined'`). `uMaterial` carries
  A02's final material study on x01c (`/habitat/a02v` violet infusion, `/habitat/a02s` silver accumulation): the
  same spread and outline, each with its own colour, sheen and inner structure at walking scale (streaks in three
  fixed directions, one mostly holding each region, fading out with distance). Both were rejected; `uMaterial` 3
  (`/habitat/a02f`, the final refinement) has no pattern of its own: two passes over the ground as drawn, on the
  same tiles (SharedResidue's second mesh), its depth multiplied and its satin screened (custom blending), varying
  with the terrain's own value noise at the terrain's own scales.
- **A01's landing:** a settled film's share still passing in is left out, as the Deposit's handoff did. If the ground
  loses that matter first (uptake, seep, transport), the film's floc passes in sooner by as much (`FLOC_AHEAD`,
  FlocSnow `ledgerCap`), so a floc is never drawn for matter the ground no longer holds.

### Study 29: 28E in the Habitat

Study 29 (`/habitat/m3t`, [28E in the Habitat](29-habitat-composition.md))
places 28E's forms in M3S (`lib/habitatComposition.js`).
- **Composition:** `composeSpace` calls `composeTendencies` for a D-type
  space with `tendencies`. It returns D's composition, plus a drawn
  scatter (`drawn`) and the forms (`tendencies`).
- **Two scatters:** the lifecycles live in the scatter as placed, where
  whorl colonies' membranes carry a `shape` the simulation never reads.
  ScatterLayers and the presence get the drawn one, in which those
  colonies' anchors are reshaped.
- **The forms:** static films drawn by the Habitat's `Formation`, each with
  its own look, and met by the presence through `forms`.
- **`lib/morphologyAiry.js`:** gains exports (`bakeLiving`, `silk`) and
  opt-in silk options. 28E's output is unchanged.

The earlier studies added four more:
- `shapingOp` on `createField`;
- `cue` on Terrain (`waterCue` on Scene);
- `forms` on PresenceCamera;
- the Habitat path's suffix in `lib/route.js`.

## Saved configurations

`lib/savedState.js`:
- **Saving** stores the view and every state group, now including
  `shaderParams`, which earlier builds left out.
- **Reading back** merges each stored group over the current defaults, so a
  save from before a control existed still loads. Underwater visibility
  (`scatterParams.underwater`) is stored with the rest; older saves read 0,
  the water as it was.
- **Unknown views are ignored.** Saves made before Explore open their study,
  with the Studies menu open.

## Known limitations, deferred

Measured on the default world (October 2026). Recorded here, not fixed: each
changes what the scene shows and needs its own review.

**Consistent.**
- **Colonies, tissue, branching and ground light.** Colonies, membrane bases,
  tissue, the branching drape and its fibres, and the ground light all use
  the exact ground heights. The terrain mesh (224 grid) matches those to a
  median of 1.3 mm, a 95th percentile of 5 mm and at most 7 cm (at sharp
  stream banks).
- **World data at cell centres.** World data agrees with the ground exactly at
  cell centres.
- **After a landform change.** Every system is rebuilt from one field in one
  render.

**Mismatched.**

| Issue | Cause → what it shows | Risk to fix |
|---|---|---|
| **Air floor** (haze, dust, wisps, fragments) | 96-cell, 8-bit floor of the carved field (relief and streams), without the sediment lift: a median 7–9 cm below the drawn ground, up to about 0.25. Mist lies inside the ground and, composited without a depth test, is painted onto it; dust sits inside it. In the Field study it never follows the live simulation. See [09](09-composition-and-light.md#layering-and-boundary-diagnosis) | Medium: changes the atmosphere |
| **Base edge** (the mist under the rim) | Hangs from the field without the lift: a median 10 cm and up to 22 cm below the visible rim, because sediment piles against the world's closed boundary. A gap under the edge, which adds to the slab look | Low code risk; changes rendering |
| **Water depth** | Read from an 8-bit, 128-cell height: shore steps of 2 cm at the default elevation, 7 cm at the maximum | Low–medium |
| **Grid resolution** (Field study only) | The mesh follows the study's grid; forms use the exact field (errors of 1–3 cm median at grids 64–32). Explore locks the grid, and the study shows no colonies | n/a |
| **Water seen edge-on** | One flat veil: from low angles a horizontal band ending at a long straight waterline | Design question |
| **The air ignores Growth** | Colony air and haze do not follow the emergence clock | Low |

**Water appearance.**
- **About 70% of the default world lies below the water line,** so the
  water veil covers about 41–44% of each frame and renders at about half the
  land's brightness.
- **The veil itself lightens what is under it.** The sky reflection makes no
  measurable difference.
- **The darkness is the submerged floor.** Several darkenings stack there:
  - the Dormant ground reading (38% of the height colours, already darkest
    under water)
  - the palette pass's shadow deepening (about 20%)
  - the record's glow held down away from colonies
  - glow dimmed again under water
- **The haze then lifts that area by about 35%.**
- **The smooth veil over textured land is intended material.** Its stacking
  on a 70% basin is not. Any change should lift toward violet, not darken (see
  [09](09-composition-and-light.md)).
- **Explore can now lift it, as presentation.** Underwater visibility
  (World ▸ Water appearance) lightens the submerged ground in its own colour
  and thins the veils toward violet. The default leaves everything above
  unchanged.

**The striped region under the water (world 188).** Diagnosed and fixed in
the stream water shader (2026-10-14; details and figures in
[09](09-composition-and-light.md#water-pass-the-stream-artifact-and-underwater-visibility)):
- **The stripes were the stream's ripples, sheared by time.** They drifted
  at time × a speed that varies along the stream, so they turned into bands
  that grew finer the longer the scene ran. Worst on the flat pool of a
  sediment fan.
- **The stream's last stretch floated.** It stood a full sediment lift
  (17 cm) above the basin water, past its mouth.
- **Still there, documented:**
  - a dark faceted ledge at the fan's front, which is the ground itself:
    the sediment lift steps down where the deposit ends
  - the level stream ribbon's jagged outline against faceted ground

**The world's square boundary.** The recorded direction (October 2026) is
to move away from a square slab toward an organically gathered landform,
with edges that pass into the surrounding atmosphere. It is a direction,
not a design: no geometry solution is prescribed and nothing is scheduled.
Restricting the camera is not considered a fix.

## How changes are verified

A Node fingerprint of the generated world, plus deterministic captures, the
latter run in the browser through the capture harness.

| Check | What it covers |
|---|---|
| Fingerprint (Node) | Field samples, streams, History sediment, world channels, colonies, every placed instance and the accumulation grid, for eight worlds. Compared bit for bit |
| Deterministic captures | Explore and every study from fixed cameras. The render clock is frozen at one instant and the stateful air (dust, wisps, haze, fragments) is hidden, so old and new code render the same frame. Compared pixel by pixel |

Results for the Explore + Studies pass (2026-10-13):

**Generated world**
- The fingerprints for all eight worlds are bit-identical before and after.
  No procedural module changed; the only new library file is
  `savedState.js`.

**Explore against the old Scatter tab (All)**
- Pixel-identical in all 16 frames: four worlds from four cameras, with the
  world seed, colony seed and History set through Explore's own controls.

**Studies through the new menu against the old tabs**
- Pixel-identical for Field, the three Shaders modes and the four Scatter
  views.
- Volume varies by about 3% of its pixels between two runs of the *old*
  code itself, and by the same amount here.

**The live simulation**
- Running the Field simulation leaves Explore pixel-identical.
- While Explore is shown the simulation does not step: 6 s and 20 s away
  give the same sediment, as in the old Scatter tab.
- On return it resumes.

**Atomic updates**
- Holding a regenerating slider leaves the world pixel-identical.
- After release, each of 24 captured frames is entirely the old world or
  entirely the new one, never a mixture. Tested for world seed (immediate),
  and for colony seed and History (deferred).

**Saved configurations**
- Field, Scatter, Volume and Shaders saves in the old shapes read back
  correctly.
- Unknown views and empty saves are ignored.
- A new save round-trips, Explore and shader settings included.

Results for the panel refinement (2026-10-13; layout, notes and which
controls Explore shows; no procedural change):

| Check | Result |
|---|---|
| World fingerprints | Bit-identical for all eight worlds |
| Explore, 16 frames | Pixel-identical to the previous pass |
| Studies | Field, Shaders and Scatter pixel-identical; Volume within its own run-to-run variation |
| Shared state | History, colony seed and wisps set in Explore read the same in the Scatter study; detail amount set in Field and curl set in Scatter persist, and still shape Explore's world |
| Saved configurations | The same checks pass |
| Atomic updates | Held sliders leave the world unchanged; after release every frame is entirely the old or the new world (History, and elevation from the collapsed Landform group) |

Results for the final UI and water pass (2026-10-14; the panel's text,
the stream water fix, Underwater visibility; no procedural change). The
before frames are the previous code, with the same seeds, cameras and
frozen clock (t = 50 s), on five worlds:
- the default world
- world 188 at elevation 2.1, water level 0.355, History 80
- elevation 1.2
- world 123 at elevation 5.5, water level 0.45, History 60
- world 7 at water level 0.62

| Check | Result |
|---|---|
| World fingerprints | Bit-identical for all eight worlds; no library file changed |
| Everything but the stream water, at the default | With the stream water hidden, the previous and the new code render the same frames: 19 of 19.2 million pixels differ, by one level of 255 at most (12 frames, five worlds) |
| The stream water, at the default | Changes only where the stream water is: its ripples (no longer sheared by time), and the faded end past the mouth where the sediment lifts it |
| Underwater visibility at 0.5 and 1 | Changes only the water surfaces and the ground below the water line; the land is pixel-identical at every value. At 1 the submerged ground rises from 0.38–0.73 to 0.61–0.92 of the land's mean luminance, its shading order kept (rank correlation 0.88–0.97), with no seam at the shore and no shift toward cyan or teal |
| Studies | Field, Shaders and Scatter are pixel-identical with Underwater visibility at 0 and at 1 (set in Explore); Volume is within its own run-to-run variation (1.1%) |
| Build | `vite build` passes (built into a scratch folder) |
| Saved configurations | An old save without the new key reads Underwater visibility 0 and keeps its own values; a save with it round-trips; unknown views are ignored |
| Lint | No errors; the warnings are the existing kinds, none in the changed panel or App code |

Results for the lifecycle prototype (2026-10-15; study 10, behind a dev
flag):

| Check | Result |
|---|---|
| Flag off: Explore | Pixel-identical to the committed code in 12 frames on five worlds, checked twice (after the first build and after the final changes) |
| Flag off: generated world | Fingerprints bit-identical for all eight worlds. The library changes are new exports only (`bloomFits`, `SLOPE_REFERENCE`, `buildBlooms`) plus the new `lifecycle.js` |
| Causal loop | Feedback on: each successor's site, size and shape follow the deposited matter (three worlds, three generations each). Feedback off: identical generations. Record erased before reading: same as off |
| Determinism | Bit-identical across runs; Node and the browser give the same decisions |
| Reset | A new colony seed or History starts it afresh; air density does not; the studies run none |
| Cost and errors | 60 simulated seconds in 3.5 ms (worst step 1.8 ms); no console errors over a ×8 run to generation 2 |
| Build and lint | Build passes. Lint: no errors; three new warnings of existing kinds (two per-frame updates, one fast-refresh notice) |

Results for the lifecycle demo, stages 0–2 (2026-10-17; study 10, behind a
dev flag):

| Check | Result |
|---|---|
| Flag off: Explore | Pixel-identical to the committed code in 12 frames on five worlds, with the shader and controls changes in place |
| Flag off: generated world | Fingerprints bit-identical to the commit for all eight worlds; the generation libraries are unchanged |
| Causal loop | Default world, 600 s. Feedback on: #4 forms at 80 s on #1's residue and takes it up; #5 and #6 follow, #6 on #4's residue. Feedback off: the same films, nothing recorded, nothing forms. Only #1's residue erased: nothing forms there |
| Matter | The ledger drifts at most 2 × 10⁻⁸ |
| Determinism | Identical across runs; the browser's timeline matches Node's |
| Cost | Node: 600 simulated seconds in 0.54 s, slowest step 6 ms. Browser frame rate not measured |
| Build and lint | Build passes. Lint: no errors; 43 warnings (38 at the commit), the five new ones of existing kinds (four per-frame updates, one fast-refresh notice) |
