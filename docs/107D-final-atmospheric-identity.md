# 107D. Final atmospheric identity and visual consolidation (C06)

> **Status: checkpointed (2026-12-07).** Design review:
> - **Approved:** Neutral, Emergence, Afterglow and Quiet, and the four-identity architecture with Flourishing drawn as
>   optical richness rather than a palette.
> - **Too restrained:** Flourishing reads mainly as brighter glass. It is refined in Study 107E.
> - Study 107C was checkpointed first (`a7f7129`) as an exploratory palette study.
> - **Scope:** a visual consolidation pass. The ecological simulation, matter circulation, the observer's thresholds and
>   the meaning of its measurements are unchanged. Study 107's gathering tissue stays the default. ahab9 and the
>   approved release are untouched.
> - **Route:** `/habitat/ahab12?eco=1`.
> - **Staging for review:**
>   - `&atmo=EM|AG|QU`: an identity; `&atmo=FL`: Neutral with Flourishing's optics;
>   - `__ecoAtmosphere.stage({ EM: 0.8, FL: 0.5 })`: values as drawn;
>   - `__ecoAtmosphere.stage({ replay: { emergence: 0.6, flourishing: 0.4 } })`: a recorded moment drawn through
>     exactly the live mapping.
> - **Recommendation:** the final visual freeze, subject to this review (see the end).

## The architecture: four identities, and Flourishing as optics

| | What it is |
|---|---|
| **Neutral** | Glacial Violet, the Habitat as drawn. Unchanged |
| **Emergence** | A young, crystalline world: a periwinkle sky over an opalescent pearl horizon, silver-lavender distance, the ground's tones changing with the sky |
| **Afterglow** | Study 107's residual dusk. Only its distant mountains' separation changed |
| **Quiet** | A dormant, spacious night: violet-black and dark amethyst, a restrained silver-lilac horizon, layered lilac mountains, glassy films |
| **Flourishing** | No palette. The optical richness of living material: the films' iridescence, a slowly travelling pearl sheen, fuller highlights on water and glass. It coexists with whichever identity is drawn |

![The identities, same camera](images/c06-s107d-identities.jpg)

*Top: the atmosphere camera, at a visitor's height beyond colony 9, toward the light. Bottom: colony 4 from beyond its
edge, raised (more terrain, less sky). The scene is at world 0:01; everything but Neutral is staged at full strength.*

## Design references (course disclosure)

Two **AI-generated images (Gemini)**, supplied by the designer, were the atmospheric references:
- `docs/emergence_ref1.jpeg` for Emergence;
- `docs/quiet_ref1.png` for Quiet.

**How they were used.** Only as references for colour relationships, read by eye and measured: sky bands, horizon,
mountain band, and the ground's percentiles, hue and saturation.

**They are not part of the procedural world.** Nothing from them is a texture, background, composite or sampled
asset. Every colour in the world is a shader parameter (below). They are local files, not committed, like the earlier
references.

## Emergence

**Mechanism.** Emergence now also changes the ground's own tones by height (`terrain`, deepest to highest):
- deep blue-violet hollows;
- cool periwinkle between;
- silver-lavender raised surfaces.

Light and colour temperature:
- a warm ivory-pearl key light against a periwinkle sky light, so lit slopes and shade differ in temperature;
- crisper, cooler highlights on the films (`crisp`).

**Measured against the reference and the earlier candidates** (atmosphere camera; the ground is everything below the
horizon, residents included):

| | Frame top | Mid sky | Just above the mountains | Mountains | Ground hue / sat / value |
|---|---|---|---|---|---|
| Reference (AI image) | `#7E92CB` | `#AFB7DE` | `#E3E0E6` | `#BABBE1` | 235° / 0.37 / 0.68 |
| **107D Emergence** | `#7F91C9` | `#A1AEDC` | `#E9E4F2` | `#BBBBE2` | 240° / 0.40 / 0.68 (C4) |
| 107C EM1 (cyan) | `#567B99` | `#7396AF` | `#CFE3EC` | `#9AB2CE` | |
| Neutral | `#857FBE` | `#A199D2` | `#DAD3F6` | `#AFA8D8` | 244° / 0.49 / 0.59 (C4) |

The hue sits between Neutral's violet and the reference's periwinkle, so the Habitat stays violet.

**Two lessons from the calibration:**
- **The sky dome mixes in linear light,** so its deep zenith colour barely reaches the visible frame; the frame's top
  is set mainly by the mid colour.
- **A uniformly blue ground was the earlier failure.** It is avoided by lighter, less saturated mid and high tones,
  not by exposure (which washed the ground out in 107B).

## Flourishing: light moving through living material

![Flourishing in the films](images/c06-s107d-flourishing.jpg)

**Mechanism: one shared uniform** (`WORLD_ZONE.uWZe.x`, `lib/worldZone.js`) read by the films (residents and the
gathering tissue, `lib/formMaterial.js`), the formations' glass (`lib/accretedMaterialV8.js`), and the lakes and
streams (`components/Terrain.jsx`). It is zero everywhere but the ecological atmosphere.

**In a film** (F = Flourishing × the film's own `uEcoLive`):

| Effect | How |
|---|---|
| Iridescence | A pearl's colours (lavender, rose-pearl, silver), turning with the viewing angle and drifting with a slow field over the film, at the film's own brightness. Amount F·(0.28 + 0.6·fresnel); ×0.8 through stacked films |
| Travelling sheen | A broad, uneven band moving up the film's length (its arc length). About 1.25 m between bands, moving about 5.6 cm/s (a band every ~22 s). Held to curved and grazing parts. Own light ×0.26, through stacked films ×0.055 |
| Folds and layers | Long paths (grazing) fuller, faces clearer: surface ×(1 + F(0.26·path − 0.08)), through films ×(1 + F(0.34·path − 0.1)), alpha ×(1 + F(0.1·path − 0.04)) |
| Highlights | The light's own, rose-pearl to lavender: (n·h)^40 × 0.18 + (n·h)^9 × 0.04 |

**Elsewhere:**
- **Glass:** its glints ×(1 + 0.9F), its nacre lustre ×(1 + 0.7F).
- **Water:** a sharper glint ((n·h)^260 × 0.9), the light below 10% fuller, and at grazing angles a drifting
  rose-pearl to silver tint in the sky it reflects.

**Living tissues respond more than remains.** Each resident's films carry `uEcoLive`, eased about 2.5 s:
- living 1;
- dormant 0.6;
- an ended contour's remains 0.15.

The gathering tissue answers fully. Checked at world 0:25 (5 ended, 29 dormant, 3 holding): films sat at 0.20–0.25,
0.60–0.65 and 1.0 respectively.

**Not done:**
- no emission over whole areas, no lines, no bloom pass, no particles, no geometry;
- the colonies' landmark films and the formations' glass answer the world's Flourishing evenly (their shared
  materials have no per-colony vitality).

**One fix along the way.** A first version used curvature from the screen derivative of the normal; it drew the mesh's
rows as fine bright striations, which would have read as scanning lines. It was replaced by the viewing angle (smooth
across the film).

**In motion:**
- `docs/presentation/previews/s107d_technical_flourishing-optics-colony9-arch_staged-realtime-16s.mp4`: colony 9's
  arch at about 4 m, Flourishing staged at 1.0, real time;
- `…/s107d_technical_neutral-vs-flourishing-colony9-arch_staged-realtime-16s_labelled.mp4`: the same camera and frame
  clock, side by side with Neutral.

## Quiet

**Mechanism.** Explore's night principle, reused: the haze is lighter than the near ground, so distance separates in
lilac layers instead of sinking into black, and the films keep their own light at their rims (`rim`: a clearer body,
a moonlit lilac rim).

**Shadow detail recovered selectively, not by brightening:**
- **Hollows:** the darkest areas were terrain hollows, taken to near-black by the terrain's tone toe (written to keep
  a bright world's darks from greying). Under Quiet the toe eases (×0.55 → ×0.85 at the darkest, only below linear
  luminance 0.07). The ground's darkest 1% rises from 13 to 16 of 255; its median is unchanged.
- **Lakes:** they reflect the sky as seen (`#3A3466`), not its near-black zenith.
- **Light:** the crests hold a little moonlight (`#8E86BC`), and the bounce light is a dark amethyst.

| | Frame top | Mid sky | Low sky | Mountains | Ground p05 / p40 / p80 |
|---|---|---|---|---|---|
| Reference (AI image) | `#19143B` | `#393363` | `#8176A7` | `#887FB2` | `#1A1740` / `#352E5D` / `#645B90` |
| **107D Quiet** | `#231E48` | `#3A3461` | `#8C80B0` | `#8378B0` | `#1A1841` / `#403972` / `#6B5F9F` |
| 107C QU2 (navy) | `#253255` | `#444F70` | `#A8AED0` | `#68719E` | `#1C214D` / `#464B7F` / `#7373AC` |

Quiet is violet-black and dark amethyst rather than navy, a little less heavy than the reference at the top and in
the mid-tones, with its deepest tones level with the reference's.

## Afterglow

![Afterglow's distant mountains](images/c06-s107d-afterglow.jpg)

**The question:** could the distant mountains keep more tonal separation? At fog 0.030 every ridge beyond about 60 m
was fully fogged into one silhouette band.

**Three candidates, compared from the same camera:**

| | Fog | Basin mist | Edge energy in the mountain band |
|---|---|---|---|
| Study 107 | 0.030 | 1.5 | 1.82 |
| AG1 | 0.024 | 1.6 | 2.04 |
| **AG2 (adopted)** | 0.021 | 1.7 | 2.20 |

**What AG2 changes:** the nearer ridges stand darker before the paler far ones. The basin mist is raised to keep the
dusk's density near the ground. Its palette, warmth, light and stars are unchanged. Study 107's version stays stageable
as `AG0`.

## Live integration

**The mapping** (`ecoDrawn` in `lib/worldLook.js`) turns the observer's world weights into what is drawn:
- **The identities:** Emergence, Afterglow (afterglow + decline) and Quiet go through 107C's perceptual response,
  among themselves only. Shares are sharpened (w² over their sum), and overall strength is 1 − (1 − Σw)^1.6.
- **Flourishing:** its weight becomes the optics, read sooner by the same curve: 1 − (1 − f)^1.6.
- **Continuity:** the response is continuous, and what is drawn still eases over 20 s.

**Emergence and Flourishing together cannot cancel.** Flourishing no longer competes for colour: at the record's
strongest flourishing (15:17, emergence 0.60 and flourishing 0.40), the world draws Emergence 0.77 with Flourishing's
optics 0.55.

**Most of the history stays Neutral.** In the recorded 48 h (seed 0), after the 4 h arrival:
- the identities are below 0.25 strength for 62% of the time, and below 0.5 for 69%;
- Flourishing's optics are below 0.1 for 84%.

**Staged, not observed.** Quiet and sustained decline never occurred in the record; they appear here only staged.

![The observer's recorded weights replayed](images/c06-s107d-recorded.jpg)

**How the stills were made.** They replay the observer's recorded weights at five moments, applied to the scene at
world 0:01. They are not those moments' worlds.

**The transition video:**
- `docs/presentation/previews/s107d_technical_atmosphere-replay-8h-26h_accelerated-45s.mp4`, and a `_labelled` copy;
- it replays the record's 8:00–26:00 weights at ×1440, at the atmosphere camera, with the drawing clock in real time;
- it runs Neutral → Emergence → Emergence with Flourishing → Afterglow → Neutral, continuously.

## Parameters

**Neutral** (the Habitat as drawn, live) is the reference for every condition. The light colours below are tints
relative to the Habitat's terrain light (`#E2DEF4`, `#6E69AC`, `#3B3769`), so each material keeps its own differences.

| | Emergence | Afterglow | Quiet |
|---|---|---|---|
| Sky: horizon, mid, zenith | `#E4DCE0`, `#9AAADA`, `#3052A8` | `#E8A07C`, `#4C3E72`, `#14163E` | `#8C80B0`, `#2C2758`, `#04021A` |
| Sky glow, gain | `#F0E0D8`, 0.55 | `#F4A878`, 0.85 | `#B4A8D4`, 0.4 |
| Air: haze, fog, basin mist | `#BEC2E6`, 0.014, 0.75 | `#7E6684`, 0.021, 1.7 | `#9086BA`, 0.018, 0.9 |
| Background, exposure | `#C6CAE8`, 1.0 | `#76627E`, 0.76 | `#2A2452`, 0.86 |
| Light height | 0.5 | 0.12 | 0.3 |
| Light: key, sky, ground (tints) | `#F6EEE8`, `#7E86C4`, `#3A4488` | `#FFC09A`, `#384088`, `#121644` | `#CCBEE4`, `#584A8C`, `#3A3266` |
| Ground tones, deepest → highest | `#2E387C` `#424F96` `#525EA0` `#7680BA` `#9EA6D6` `#D6D8F0` | as drawn | `#2C2656` `#302A5C` `#342D60` `#3A3462` `#4C4578` `#8E86BC` |
| Water: shallow, deep, horizon, glint | `#6676B6`, `#34428A`, `#DEDEEA`, `#F8F2EE` | `#2C2E62`, `#0E1236`, `#E8A88A`, `#FFCCA8` | `#40387A`, `#2E2860`, `#8A80B2`, `#D6CEF0` |
| Sky the water reflects | `#8696CE` | `#1C1E4C` | `#3A3466` |
| Films | crisp highlights (`uWZe.y`) | as drawn | moonlit rim, clearer body (`uWZe.z`); terrain toe eased |
| Stars | 0 | 0.9 | 0.6 |

**Other uniforms:**
- `uWZe` (x Flourishing, y Emergence, z Quiet) follows the drawn weights.
- `uEcoLive` is per film.
- The 107C candidates stay stageable by name (`EM1`, `FL1`, `QU2`, …), as does Study 107's Afterglow (`AG0`).

## Checks

- **ahab9:** `/habitat/ahab9?eco=1` has no eco atmosphere, observer or anatomy; the optics uniform is zero; sky mid
  `9b94cf`, no stars, exposure 0.92, as drawn.
- **Explore:** unchanged. The optics uniform is zero, and its water measures as the release's (probe 12, against 12).
- **Live:** at arrival the live drawing is Neutral with the optics at zero.
- **Lint and build:** lint adds no warnings; the build passes.
- **No new simulations.** Stills are at world 0:01. The in-page world was stepped once to 0:25 for the living-factor
  check. The replays use the existing 48 h observer record.

## Limitations

- **Flourishing:** at its strongest in the record it draws 0.55, always alongside Emergence; full strength is only
  staged. In stills it is restrained; it reads clearly in motion and in close views.
- **A bright spot where films cross.** The sheen and highlights can add up to a bright spot where films cross (visible
  at colony 9's arch's fold). This is the first thing to judge in motion; the strengths above are the parameters to
  tune.
- **Living versus remains** is expressed for residents and the tissue, not for the colonies' landmark films or the
  formations' glass.
- **Quiet and decline** are staged demonstrations only.
- **The references are AI-generated;** the identities approximate their colour relationships, measured, and are not
  copies.

## Recommendation: the final visual freeze

The four identities are distinct from both viewpoints and at the observer's real strengths. Flourishing reads as
optics rather than colour. The live mapping is continuous, and Neutral remains the world's ordinary condition.

**If this review accepts them, I recommend declaring the final visual freeze.** That would end atmospheric and
material development for this semester. Public documentation and submission cleanup would follow separately.

**Open tuning points (parameters only):**
- Flourishing's overall strength, and the crossing spot;
- how silvery Emergence's ground should be;
- Quiet's toe easing.
