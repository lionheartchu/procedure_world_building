# 107C. Sharpening the chromatic identity of the Habitat (C06)

> **Status: checkpointed as an exploratory palette study (2026-12-07), not the final approved palette.** Study 107D
> revises the architecture: four identities (Neutral, Emergence, Afterglow, Quiet), with Flourishing as optical
> richness rather than a palette. This checkpoint also carries the fix for the white-water bug (`worldZone.js`).
> - **Unchanged:** the ecology stays frozen; Study 107's gathering tissue stays the default.
> - Study 107B was checkpointed first (`87a460d`).
> - **Route:** `/habitat/ahab12?eco=1`.
> - **Staging:**
>   - a condition: `&atmo=EM|FL|AG|QU`;
>   - any candidate by name: `__ecoAtmosphere.stage('FL2')`;
>   - Study 107B's: `'EM0' | 'FL0' | 'QU0'`.

**The principle:** subtle transitions, not subtle endpoints. The Habitat as drawn (Glacial Violet) remains the world's
ordinary condition. When the world's history calls for it, each ecological atmosphere becomes a distinct optical
condition of the same world: its sky, the colour and depth of its air, its distance, water, light and shadow, and
mist. Not a colour filter. The bodies' own colours are untouched.

## Exploration

Three candidates per condition, at least one bolder, compared from one camera in one world state. Study 107B's and
Neutral are included for reference.

![Palette exploration](images/c06-s107c-explore.jpg)

## The selection

![The five appearances at full strength, staged, from one camera](images/c06-s107c-five.jpg)

| Condition | Selected | Colour relationships |
|---|---|---|
| **Neutral** | as drawn | Unchanged |
| **Emergence: Opalescent Dawn** | EM1 | A deep glacial-blue upper sky over a muted ocean-blue middle to a glacial-pearl horizon, with a pink-lavender pearl glow on the light's side (the opalescence). Pale-cyan air, so the distant mountains turn cyan-silver. Cyan water. Pink-pearl light against deep glacial-blue shadow, so the ground keeps its violet depth. Cyan-silver, not a paler violet |
| **Flourishing: Amethyst Bloom** | FL1 | An amethyst upper sky over orchid lavender to a rose-pearl horizon and warm pearl glow. Orchid air with more mist (optical depth). Warm pearl light on the translucent forms against deep-plum ground light and cooler violet shadow. Its own identity: luminous and warm, not neon, and not a near-Neutral |
| **Afterglow: Residual Dusk** | unchanged | The benchmark: a warm residual horizon under a deep violet sky, low warm light, cool violet foreground, first stars |
| **Quiet: Nocturnal Indigo** | QU2, adjusted | A midnight-indigo zenith, deep slate in the middle sky, a silver-violet moonlit horizon band and pale moonlit-lavender glow. Violet-slate air, so the distance separates from the near ground. Moonlit light over midnight shadow, and more stars. Darkness that holds colour |

**Kept for review:**
- **Emergence:** EM2 (Glacial Cyan, a full teal; bolder) and EM3 (Pearl Opal, paler and more opalescent).
- **Flourishing:** FL2 (Orchid Iridescence, the bolder and more luminous orchid) and FL3 (Plum Abundance, which
  drifts toward Afterglow's dusk).
- **Quiet:** QU1 (Nocturnal Indigo, close behind) and QU3 (Slate Latency, flatter).

## At the observer's real strengths

![The observer's actual weights replayed on one scene, and intermediate strengths](images/c06-s107c-strengths.jpg)

**What these frames are.** They replay the weights the observer read at 14:30 and 21:30 of the recorded 48 h,
applied to one scene at 1 min. They are not those moments' worlds. Quiet and sustained decline never occurred in the
record; their frames are staged.

**Mixtures cancel.** At 14:30 the observer read emergence 0.62 and flourishing 0.38. Blended plainly, Emergence's
cyan and Flourishing's amethyst cancel toward a muted grey-blue that is neither.

**So the atmosphere now answers the weights through a perceptual response** (`ecoResponse` in `lib/worldLook.js`):
- **The leading condition keeps its identity:** shares are sharpened, w² over their sum.
- **A partial strength reads sooner:** overall strength is 1 − (1 − Σw)^1.6.

The observer's weights, thresholds and the simulation are unchanged.
- **The function is continuous:** zero stays zero and full stays full, and the drawn atmosphere still eases over 20 s.
- **14:30** now reads as Emergence: a cyan-silver sky over a pearl horizon.
- **21:30** (afterglow 0.48) reads as a clearer dusk.
- **Single conditions:** they read clearly at 0.5; at 0.25 they stay faint, though the response lifts them.

## Other viewpoints

![Colony 11 and colony 4, the five appearances](images/c06-s107c-views.jpg)

**Does the colour hold?** Yes, from two raised landscape views with more ground than sky:
- Emergence keeps its cyan distance.
- Flourishing keeps an orchid horizon over a warmer amethyst ground.
- Afterglow keeps a warm horizon over plum ground.

**One adjustment came from this.** Quiet's distant mountains first came out slate-teal, close to Emergence's cyan. A
violet-slate haze and a little less exposure (0.86 → 0.8) now separate them.

## A water bug, found and fixed (Explore, and the Habitat's research routes)

**Symptom.** Explore's lakes were flat pale-grey sheets. The same white-grey water appeared on every research-branch
Habitat route that applies no world look, including `?eco=1`.

**Found by bisecting builds of the commits since the release:** the first bad commit is Study 90 (`9fa28f4`,
2026-12-04).

**Cause.** `worldZone.js` created the zone strengths with `new THREE.Vector4()`, whose w defaults to 1, not 0. That
left fully on wherever no look had reset them:
- the water's zone colour (`uWZo.w`), which mixed every lake toward the zone's default-white colours;
- the ground's deposit strength (`uWZ.w`);
- its dust (`uWZd.w`).

**Fix.** The three strengths start at zero explicitly. Explore's water measures and looks as in the approved release
again.

**Consequences:**
- The approved release (`main`) never had this code.
- Studies 90–107B's Habitat stills on routes without `?world=` show this white water: the pale "pond" in the
  foreground of many of them.
- This study's figures were re-rendered after the fix, so its palettes now show their water too: cyan under
  Emergence, orchid-violet under Flourishing, deep violet under the dusk, slate under Quiet.

## Checks

- **Afterglow:** its preset is unchanged.
- **Live drawing:** still continuous.
- **ahab9 and the approved release:** untouched. The changed code is limited to the ecological atmosphere's own
  presets and response; nothing in ahab9 loads it.
- **Lint and build:** pass.
- **No simulation, morphology or long capture:** this pass used only still renders early in the world.
