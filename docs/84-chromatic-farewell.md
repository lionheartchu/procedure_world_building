# 84. The farewell's material, reset to the approved optics (C04)

> **Status: approved (2026-12-03).** Glacial violet is the working visual direction for individual weathering. The
> visual study's approval is not validation of a live implementation; that is doc 85.

*2026-12-03 · Phase II, C04, research branch. After Study 83 was not approved (muddy, yellowish, aged plastic; kept as
the rejected checkpoint `2857e96`), the dying membrane's material is reset to the approved world's own optics. Study
82's quiet motion and Study 83's longer presence are kept. W2 is unchanged, the labelled visual study clock is used,
and nothing is applied across the world. This study is uncommitted; Studies 82–83 still work as before.*

![Study 82 and three treatments on two residents, close and at visitor distance](images/c04g-chromatic-farewell-board.jpg)

**Selected preview:** `presentation/final/media/ahab12_technical_farewell-glacial-violet_colony12-resident2_visualclock.mp4`
(19.8 s, with a `_labelled` copy).
- 1.2 s of the world's own time (×1.5) while it lives.
- Then the visual study clock (not the simulation) from the simulation's own end event: weakening, surrender,
  dissolution, its last pulse in the residue, rest.

## What changed

**From ahab9's glass (`accretedMaterialV8`, harmony),** the dying membrane now takes:
- **Optical depth from its path:** clear where it is thin and face-on, denser at its folds and turns
  (1 − exp(−path × density)), not a tint.
- **One continuous colour ramp,** graded through it: deeper toward its foot and turns, lighter toward its crest and
  face-on, moving deeper as it weakens.
- **Angle-dependent colour:** cool and clear facing you, its deeper colour turned away.
- **Light through it coloured by its depth,** a broad, low nacre luster, a pale sky in its curves, and a clear,
  delicate edge.

Its body is lit as the approved glass is. Its own glow (held and emitted light) diminishes, so the loss of vitality is in
its light, movement and tension, not in muddying its colour. Champagne, browns and greys are gone. The final pulse in
the residue is a lilac rose-opal.

**The three palettes:**
- **A · glacial violet:** ice blue, periwinkle, a richer violet, deep violet; a pale ice-lilac edge.
- **B · rose opal:** lavender, dusty orchid, a translucent rose-purple; a pale lilac edge.
- **C · deep chromatic tissue:** periwinkle-blue, a richer violet-blue body, mauve in places; a clear edge.

**Subjects:**
- 12:2, for comparison.
- 5:3, the largest resident that ends within reach (0.68 m tall, 0.58 m wide, about 1.7 × 12:2's area). It ends at
  35:39.
- Every lifecycle resident is the same single-crest sheet family. The Habitat's larger sculptural membranes are placed
  forms and formations, which never end.

## Visual assessment

- **Glacial violet is the strongest,** and the only one I recorded. It is a pale, clear ice-to-periwinkle glass with
  depth at its turns, the approved formations' own colours, so the dying body seems to pass into the world's material.
  It is harmonious, not muddy, never brighter than the living; its loss of vitality reads through its fading glow and
  motion. Its colour is visible but gentle: it reads as cooling into glass rather than as a strong colour.
- **Rose opal** carries the most visible colour and is the only one still readable at 3 m. Its rose sits fairly evenly
  across the body, though, and it is the nearest to tinted pink plastic. It also stands apart from the Habitat's
  register.
- **Deep chromatic tissue** is harmonious, but too close to the living film to show a change.
- **At visitor distance** (3 m), these small residents show little of any material. The farewell reads there mainly
  through its motion and the final pulse. 5:3's visitor view is dominated by large glass formations.
- **Remaining weaknesses:**
  - glacial violet's edges catch a faint icy cyan on 5:3;
  - its colour is gentle rather than rich;
  - one seed, two residents of one family, a visual study clock; not yet tied to ecological time.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/formMaterial.js`: the quiet branch's Study 84 optics (`uWm.x` 4–6), and a denser alpha cap for
    it;
  - `react-app/src/components/LifecycleLayer.jsx`: `QUIET_MATERIALS` (glacial, roseopal, deeptissue), the body density
    against the resident's presence, and the lilac pulse tint.
- **To view:** `/habitat/ahab12?weatherLook=12:2&weatherStyle=quiet` (or `weatherLook=5:3`), then
  `window.__weatherLook.material = 'glacial' | 'roseopal' | 'deeptissue'` and `window.__weatherLook.clock = 0..4`.
- **Images:** `images/c04g-chromatic-farewell-board.jpg`.
- **Media:** the preview above, with rows in the media README.
- **Capture scripts:** `research/c04/capture/study81-83/farewell.mjs`, with the modes `list` (residents' forms) and
  `sprobe` (static material probes), plus `encode_glacial.py`.
