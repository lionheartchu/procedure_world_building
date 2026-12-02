# Procedural systems audit: the final Habitat

*2026-11-30. A code-grounded inventory for the final README and presentation. Paths are under `react-app/src/`
unless they begin with `docs/`; line numbers are as of this date.*

**Baseline:** `/habitat/b03final`, that is `SPACES.b03final` (`lib/habitat.js:1758`) with its look `LOOKS.x01c`
(`:1403`). `/habitat` without a key opens `FEATURED = 'm3s'` (`:365`), not the baseline.

**Not repeated here:** `docs/presentation/README.md` (M3E presentation notes, 10 November),
`docs/presentation/final/media/README.md` (the clip log), `docs/architecture.md` (notes per study). Media for each
system: [`media-index.md`](media-index.md).

**Labels.** *Seeded*: once at load, from fixed seeds. *History*: before the visitor arrives. *Live*: during the
visit, on a fixed 0.1 s step. *Visual*: drawing that reads state and writes nothing. *Authored*: hand-set.
*Speculative*.

## The baseline as built

`SPACES.b03final` is a chain of object spreads (b03a ← b02f ← … ← e01t ← … ← a02f ← x01c ← … ← m5a ← … ← d). `Habitat.jsx` builds once, in order (`:1141–1178`): world, pockets, composition,
accumulation light, stray residue, far field, then the lifecycles with their shared commons, exchange and support
(`buildLifecycles`, `:1067`). The rest is drawing.

A headless Node run of this configuration (same modules; its event times match the b03final clips):
- world in 0.6 s, pre-arrival history in 3.1 s;
- 13 colonies (11 moved into authored pockets), 13 lifecycles aged 0–900 s;
- at arrival: 36 residents (30 holding, 2 receding, 4 dormant) after 233 films, 25 gifts and 6 births; 9.47 units
  of matter (6.52 in bodies, 2.82 in the ground, the rest in flight); 13 hubs, 8 cords, 50 joins;
- first five minutes: 49 films, 64 gifts, 7 cue responses, one birth (colony 6 #3, 106 s), one waking (colony 2
  #2, 269 s); 10 residents dormant at 300 s.

## Summary

| # | System | Main methods | Kind |
|---|---|---|---|
| 1 | Terrain, water | simplex fBm, Catmull–Rom relief; downhill-walk streams on Catmull–Rom splines; cellular sediment rule; chamfer distance; Fresnel water | Seeded |
| 2 | Sky, atmosphere, wind | gradient dome; divergence-free curl of plane waves; GPU particles; streaklines; ray-marched haze and cue folds | Live, Visual |
| 3 | Colonies, placement | smooth-step rule products; greedy selection with Gaussian pull on flood-filled land; disc sampling | Seeded; Authored pockets |
| 4 | Morphology | merged parametric surfaces, tubes; Worley apertures; SDF smooth-min + surface nets; swept sleeve; position-based dynamics | Seeded; Visual motion |
| 5 | Lifecycle | fill-driven state machine | History, Live |
| 6 | Material cycle A | film advection; splat + sediment-rule consolidation; summed-area pruning, grid search; inherited lean | History, Live |
| 7 | Mutual support B | need cue; union–find, Gabriel graph, Dijkstra; vein tubes, ray-marched matter | History, Live; Visual |
| 8 | Residue, A02 | summed grids → cell texture; bicubic; multiply + screen | Visual |
| 9 | Cue, noticing, perception, encounter | Lagrangian Gaussian puffs, forgetting doses; damped-spring dent | Live (cue); Visual |
| 10 | Camera, visitor | Bézier flight; critically damped motion; gridded collision proxy | Live, read-only |
| 11 | Layers, light | merged meshes; L-system + turtle; diffused light | Seeded, Visual |
| 12 | Soundscape | offline additive synthesis | Suspended |
| 13 | C01 Core | authored volumes (c01acc) or courses read from the pre-arrival record (c01hist); Catmull–Rom, parallel transport, braided films | Speculative, under review |

## Data flow

```mermaid
flowchart TD
  subgraph SEED["Seeded once at load"]
    CFG["SPACES.b03final + LOOKS.x01c"]
    LAND["Landform and relief<br/>field.js"]
    STR["Water veins<br/>streams.js"]
    HIST["History: sediment rule, 40 s<br/>sediment.js"]
    WD["World data channels<br/>worldData.js"]
    SCAT["Colonies and members<br/>scatter.js"]
    POCK["Pockets, authored<br/>habitatPockets.js"]
    COMP["Composition: lifecycles, ages,<br/>landmarks, arrival"]
    GEO["Form geometry, branching,<br/>accumulation light"]
  end
  AIR["Wind field, analytic<br/>air.js"]
  subgraph SIM["History 0–900 s, then live on a 0.1 s step"]
    LIFE["Lifecycles and material cycle A<br/>lifecycle.js"]
    CUE["Commons: cue puffs<br/>morph.js"]
    SUP["Support B: network, parcels<br/>support.js"]
  end
  subgraph DRAW["Visual: reads, never writes"]
    TER["Terrain, water, sky, far field"]
    ATM["Dust, wisps, haze, cue folds"]
    RES["Residents and floc films<br/>LifecycleLayer"]
    A02["Ground residue, A02<br/>SharedResidue"]
    VEIN["Veins and moving matter, B03"]
    RESP["Noticing, dent, tendrils,<br/>distance quieting"]
  end
  VIS["Visitor<br/>PresenceCamera, presence.js"]
  C01["C01 Core, speculative<br/>useArmature"]

  CFG --> LAND --> STR --> HIST --> WD --> SCAT --> POCK --> COMP
  COMP --> GEO
  WD --> GEO
  COMP --> LIFE
  WD --> LIFE
  HIST --> LIFE
  AIR --> LIFE
  AIR --> CUE
  LIFE <-->|"release and need puffs, doses"| CUE
  LIFE <-->|"gifts, arrivals as residue"| SUP
  CUE -->|"passage record aims 02"| GEO
  WD --> TER
  AIR --> ATM
  CUE -.-> ATM
  LIFE -.-> RES
  CUE -.-> RES
  SUP -.-> RES
  LIFE -.-> A02
  SUP -.-> VEIN
  AIR --> VIS
  GEO -->|"collision proxy"| VIS
  VIS -.-> RESP
  LIFE -.-> RESP
  RESP -->|"dent bounds movement"| VIS
  LIFE -.->|"read at arrival"| C01
  SUP -.-> C01
  WD --> C01
```

Solid: computed from. Dotted: read-only drawing. The soundscape is not connected.

## Systems

### 1. Terrain, geography and water (Seeded)
- **Landform** (`lib/field.js:84`): two seeded 2D simplex fBm layers (4 octaves, `lib/noise.js:51`, `:107`), a
  broad one stretched along one direction (ratio 0.55) and a round detail one. D's "Shallows" op raises the bed
  under the water toward the waterline (`lib/habitatWorld.js:21`). Seed 12, a 48 m slab, a 416-segment mesh.
- **Relief** (`lib/field.js:161`): lift, shoulder and deepening from a blurred 48² copy read back by Catmull–Rom
  interpolation (`:202`); the shoreline stays put.
- **Water veins** (`lib/streams.js`): 3 streams, each a downhill walk drawn into hollows, with momentum and meander
  (`:188`), resampled as a Catmull–Rom spline (`:260`) and carved as a parabolic valley with levees (`:501`).
- **History** (`lib/sediment.js:59`, `lib/worldData.js:48`): a cellular sediment rule (supply, transport to lower
  neighbours eased by slope, blur, settle), 400 steps on a 256² grid. Its sediment is the *record*; its late activity
  is *flow*.
- **World data** (`lib/worldData.js:94`): the channels rules read: trace, flow, signed shore distance (chamfer
  transform, `:282`), slope, hollow (rank-scaled Laplacian), a noise field for colonies.
- **Rendering** (`components/Terrain.jsx`): the ground's "dormant/residual" shader; water with exact depth and a
  Schlick-Fresnel sky reflection, no reflection pass (`:721`); light patches of domain-warped value noise (`:48`).
  The far field continues the landform, with fBm hills and a ridged-noise range (`lib/farField.js:83`, `:279`).

### 2. Sky, atmosphere and wind (Live, Visual)
- **Sky** (`components/Atmosphere.jsx:69`): a dome coloured by view direction, with a side glow; exp² fog.
- **Wind** (`lib/air.js:47`): the curl of a stream function of 9 drifting plane waves, plus a drift. It is
  divergence-free (nothing collects); colonies bend and slow it. It carries dust, films, cue puffs and the visitor
  (`airWaves` `:201`, `airVelocity` `:256`).
- **Dust** (`components/AmbientAir.jsx`): 16,384 GPU particles, born by rejection sampling of a density map.
- **Wisps** (`components/AirWisps.jsx`, `lib/wisps.js`): 65,536 GPU grains drawing streaklines. Here they are E01's
  medium (`airMedium: 'fine'`). The cue shows only in them (`cueFront: 'reveal'`) and as **folds**: a screen-space
  ray-march through each puff's Gaussian field, the fold profile integrated analytically so folds hold still as the
  eye moves, laid along the wind (`CUE_FOLD`, `:649`).
- **Haze** (`components/AirHaze.jsx`): a 36-step ray-march through 3D gradient-noise fBm.
- **Not in the baseline:** `MorphAir` (only when `cueAir` is not `'wisps'`, `Habitat.jsx:1486`); `AirFragments`
  (`air.fragments: false`; its film mesh is built but hidden under `filmTrack: 'floc'`).
- The GPU air is frame-timed; the simulation reads the analytic field on its own clock.

### 3. Colonies and resident placement (Seeded; pockets Authored)
- **Rules** (`lib/scatter.js:120`): each layer multiplies smooth-step gradients over world channels (shore, slope,
  trace, flow, depth).
- **Colonies** (`findColonies`, `:354`): the best place in a blurred site potential first; then potential × a
  Gaussian pull toward colonies on the same land body (flood-fill labels), with depletion and spacing. 13 found;
  maturity from the record.
- **Members** (`growColony`, `:599`): anchor, veils by disc sampling, Bridgework, residue and beads: 58 membranes, 21
  Bridgework, 98 shards, 26 beads.
- **Pockets** (`lib/habitatPockets.js:38`): 11 colonies moved whole to authored places (`SPACES.m5r`), nudged onto
  clear land. History's record stays where it was.
- **Ages and first residents** (`lib/habitatWorld.js:44`): age = maturity rank × 900 s; first residents are the
  three tallest veils no strand reaches (`lib/lifecycle.js:302`). The arrival, before colony 8, is authored.

### 4. Resident morphology (Seeded geometry; Visual motion)
- **Writer** (`lib/traceForms.js:59`): one merged geometry per layer and material; growth and drift run in the
  vertex shader from per-vertex anchors and birth windows (`lib/formMaterial.js`).
- **Membranes** (`buildBlooms`, `:783`): a parametric surface with one or two crests, curl, twist and pleats from
  each seed; film with Worley-cell apertures and a thin-film tint by angle (`lib/formMaterial.js:620`, `:820`);
  living folds move in the shader.
- **Tendrils** (`lib/traceForms.js:508`, `:636`, `:690`): tubes framed by cross products, sheathed, ending in
  teardrop bulbs. Attention to the visitor is a timer per tip with a damped-spring bulb, calm here
  (`lib/tendrils.js:68`).
- **Landmarks** (`lib/habitatComposition.js`, grown in a worker):
  - **04C′** (3): one signed distance field joined by polynomial smooth-min, meshed by surface nets
    (`lib/morphologyMembrane.js`, `lib/isosurface.js:19`); no transmission in the baseline.
  - **02 G5** (2): a sleeve swept along a course with propagated, rotation-minimising frames
    (`lib/morphologyGrown.js:1748`, `:1309`), aimed along the cue's pre-arrival record (`:537`), so it depends on
    history.
  - **01 whorls** (3): a loosening spiral, contact resolved by position-based dynamics (`lib/sheetSolver.js:96`).

### 5. Lifecycle (History, then Live)
- **Clock**: a fixed 0.1 s step, seeded (`lib/lifecycle.js:565`). Before arrival all lifecycles run together on one
  world clock from their own ages (`prerunTogether`, `lib/morph.js:316`); then each frame advances them
  (`components/LifecycleLayer.jsx:2317`), drawn between steps. Support arrivals can differ in the last decimals
  between live and headless runs (`lib/support.js:24–26`).
- **States** follow fill = body / need, not timers (`DORMANCY` `:168`, `liveStates` `:731`). It forms (26 s), then
  holds (a seeded 80–140 s), paying upkeep that is laid round its foot. Below 0.40 it goes dormant; at 0.55 it wakes;
  below 0.12 it ends as a contour keeping half its matter. After its hold, at fill ≥ 0.70, it recedes (20 s) and
  releases (28 s), then stands again if fill ≥ 0.40.
- **Drawn** (Visual): posture from fill, a continuous release bow, breathing, and a breath of fullness after uptake
  (`components/LifecycleLayer.jsx:718`).

### 6. Material cycle A (History, then Live)
- **Release** (`lib/lifecycle.js:1040`): the surplus above 0.6 of need, as up to 10 films of about 0.012
  (`EXCHANGE`, `:209`), each breathing a cue puff.
- **Flight** (`:1094`): advected at 0.9 of the wind, losing lift and sinking (lighter films go further); settles
  near ground or water, or after 90 s.
- **Deposit** (`:1128`): a bilinear splat into a 256² residual grid, settled by 5 steps of History's transport rule
  (`:1203`). Cells keep arrival time, sources and the films' directions of travel.
- **Uptake** (`:1379`): from any colony's residue within reach (0.6–1.6 m by state), never its own.
- **Birth** (`:1905–2063`): every 2 s, a summed-area table prunes and a 0.15 m grid search finds 0.05 of matter rested
  22 s, where the membrane rules allow and there is room. The lean runs down the deposit, turned up to 0.85 toward
  the way its matter came when coherent (`INHERIT`, `:227`, `:1280`).
- **Conservation:** `ledger()` totals every place matter can be (`:2074`).
- **Drawn** (Visual): each film a floc of about 420 grains coming apart, landing part by part
  (`components/FlocSnow.jsx:34`).

### 7. Mutual support B: B01–B03 (History, then Live; drawing Visual)
- **Need** (`lib/lifecycle.js:827`): below 0.42 of need, a resident breathes need puffs (no matter), ever fainter.
- **Giving** (`:859`): a holding resident at ≥ 0.52 that gathers enough of a need its tissue reaches gives what is
  above 0.48 (at most 0.05), then rests 60 s; a hearing resident sends its upkeep in trickles (`:900`).
- **Network** (`lib/support.js`): cords between hubs within 9 m, a spanning set by sorted pairs and union–find, then
  each hub's nearest (`:140`), laid as bowed quadratics round water (`:309`). In a colony, a Gabriel graph of living
  residents' feet and the hub (`:214`), routed by Dijkstra (`:272`). Parcels move at 0.16 m/s and arrive as residue
  at the receiver's foot, reserved for it 60 s (`:931`).
- **Drawn:** the tissue (B03, `components/VeinNetwork.jsx:363`), a tube on every join and cord along
  Catmull–Rom-resampled lines (`components/LivingTissue.jsx:71`), with Gaussian swells, sum-of-sines variation and
  root-like ends; present by its use record, fuller where parcels pass. The matter (B01 F″,
  `components/SupportSubstrateFlow.jsx`), a volume ray-marched in a dome along its route. In bodies (B02f),
  warmth drawn to the donor's foot, and permeation and one breath of fullness in the receiver.

### 8. Residue and ground infusion: A02 (Visual)
`SharedResidue` sums every lifecycle's residual grid into a cell texture (amount, arrival, age, recently taken;
`lib/residueField.js:27`), on tiles where matter is or was. `patch-ground` (`lib/residuePatch.js`) is bicubic,
relative to the local peak, torn by ground noise, and drawn in two passes: a multiplied depth (deeper violet) and a
screened satin (silver-lavender). It shows the live residual, not History's record.

### 9. Cue, noticing, perception and encounter
- **Cue** (Live; `lib/morph.js:86–270`): Lagrangian Gaussian puffs, radius 0.45 + 0.22√age, strength
  e^(−age/70)·(r₀/r)², life 220 s (needs 320 s), carried by the wind at 0.5 m. A ring of positions and a 3-step
  reading lag make it independent of stepping order. Residents gather every 0.5 s and forget over 25 s
  (`lib/lifecycle.js:604`): a full resident past the threshold recedes early; one still taking up turns toward the
  release.
- **Perception** (Visual; `components/LifecycleLayer.jsx:394`): part of the membrane turns pearlescent and fuller
  while it reads a cue (cool and high for a release, warm and low for a need), adapting over 16 s.
- **Noticing** (Visual, visitor's clock; `lib/notice.js:27`): the two nearest residents within 3.2 m frost by the
  matter they hold and lean away by their tension, then grow used to the visitor.
- **Encounter** (`lib/encounter.js:278`): the nearest standing resident takes one dent, a damped spring (0.6 Hz,
  damping ratio 0.32) stiffening with depth. The same weight bounds the visitor, so it is felt. Nothing reaches the
  lifecycle.

### 10. Camera and visitor (Live, read-only)
- **Arrival** (`components/PresenceCamera.jsx`): from the overview camera along a cubic Bézier (`:63`) with quintic
  easing (`:44`), fov 40 → 56, 3.4–5.6 s.
- **Presence** (`lib/presence.js`): eye 0.5 m (0.3–3.2); WASD, Q/E, drag. Speed follows a critically damped spring
  (`:70`); the ground is followed a little ahead; forms are met at velocity level against a vertex proxy on a 0.5 m
  grid (`:115`); the wind carries it at 12%.
- Only drawing reads the visitor: noticing, tendrils, the dent, distance quieting (`farQuiet`).

### 11. Scatter layers and light (Seeded, Visual)
- **Materials** (`components/ScatterLayers.jsx`): membrane film, Bridgework, residue, beads, over the colony's tissue
  skin (veins still). E03 sorts membranes one by one and clears or dissolves strands near the eye.
- **Branching** (`lib/branching.js:708`): a parametric, stochastic L-system read by a turtle that steers by the world
  and stops at water or thin accumulation; painted into the tissue map.
- **Accumulation light** (`lib/accumulation.js:61`): matter diffused through the record, held back by slope, leaning
  downhill; read as light held in matter. Static.

### 12. Soundscape (Suspended)
Not in the app. `soundscape/generate.py` renders offline two seeded 80 s seamless loops with numpy (frequencies
quantised to whole cycles, circular-convolution reverb). Both were rejected on 2026-11-27 (SND01).

### 13. C01, the Core (Speculative, in progress)
- `/habitat/c01*` is b03final plus one formation that nothing in the simulation makes or reads
  (`hooks/useArmature.js:14`).
- **Working baseline `c01acc`** (`lib/habitat.js:1929`, `lib/armatureAccreted.js:98`): authored volumes braided over
  the central island, filled by local density with membranes, laminae, pendants, threads and ground domes; centripetal
  Catmull–Rom curves with parallel-transport frames (`lib/armature.js:74`, `:113`). It reads, once at arrival, the
  ground, residents' feet, B's paths and the residue.
- **Candidates for review (doc 57), none accepted:**
  - `c01acc4` (`lib/armatureWoven.js`): c01acc's composition refined. Authored courses cross at different depths. Each is drawn as two or three braided films: Catmull–Rom spines, banked frames, cambered sections. Soft layers lie within where it is mature, and a few branches grow off it. Films are sorted per mesh. Its optics are the residents' premultiplied membrane optics (`armatureMaterial.js` `WOVEN`). Seeded (seed 7); static.
  - `c01hist`, `c01hist1800` (`lib/coreHistory.js`): the same construction, its courses read once at arrival from the pre-arrival record:
    - each colony's settled films, grouped by period, give one course each: their matter-weighted direction, their extent and a damped quadratic bend;
    - arches run along the B03 cords;
    - where courses cross, they are separated by age;
    - maturity comes from age and from histories meeting;
    - `years` is a declared extrapolation.
  - **History-dependent and read-only:** no matter is moved or added.
  - `c01grow`, `c01growh` (doc 59), `c01accr`, `c01accrh` (doc 60, the current candidate) (`lib/armatureGrown.js`):
    - courses grown as sheets by the Habitat's own membrane solver (`sheetSolver`, position-based dynamics with growth as rest lengths) and drawn in the residents' film;
    - generations of smaller grown sheets accrete out of older tissue toward an accumulation field (authored, or the pre-arrival record).
- `c01acc3`, one section refined, also awaits review.
- **Archived:** c01acc2, c01field, c01s, c01r, c01f.

## Contradictions between docs and code (code followed)

1. **`README.md`** describes the M3E/M3S Habitat: a resident "lies down and lets its matter go". In the baseline it
   bows, gives only its surplus above 0.6 of need, and stands again or sleeps (`lib/lifecycle.js:786–815`). Its next
   step, "a transfer through the tendril sheath", was built as ground tissue instead (`lib/support.js`). Its footer
   says "Studies 01–27"; the index reaches 56.
2. **`PROJECT_DIRECTION.md`** (November): its stages omit dormancy and waking (`lib/lifecycle.js:168`). It lists
   inheritance as a direction; a limited, non-evolutionary one is on, a newborn's lean from its matter's travel
   (`INHERIT`, `:227`).
3. **`docs/presentation/README.md` §4** (M3E): "4 films … 60% of its body", "a 128² grid", "at least 0.1 of
   matter". The baseline: up to 10 surplus films, a 256² grid (`lib/lifecycle.js:382`), START 0.05, and parcels and
   gifts in the ledger.
4. **`docs/architecture.md:273–274`** lists the spaces as `v0`, `a` … `m3s`; the code's spaces run to `c01hist1800`.

**Also note** (not contradictions): `README.md` and `docs/architecture.md` rightly say `/habitat` opens M3S, so the
accepted baseline is reachable only at `/habitat/b03final`.
