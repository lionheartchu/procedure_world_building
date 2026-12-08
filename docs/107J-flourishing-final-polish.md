# 107J. Flourishing: final atmospheric polish (C06)

> **Status: checkpointed (2026-12-07), VISUALLY ACCEPTED.** Its membrane correction, atmospheric enrichment and
> environment are kept. Study 107K is a last optional experiment with iridescent air. (Study 107I was checkpointed first,
> `792f0e9`.)
> - **Unchanged:** 107G's palette, chromatic richness, transparency, motion and asynchrony; 107I's environment; the four
>   identities; the ecology and observer. Explore, ahab9 and the approved release are untouched.
> - **Review switches:** `window.__flourishReview = { membrane, atmo, wind }`. The membrane correction and atmospheric
>   enrichment are on unless `false`; `membrane: 'phase'` gives the minimal correction. The airflow enrichment is off
>   unless `true`.

## A. The membrane stripes: found and corrected

**The symptom:** vertical rainbow stripes on some bodies' blades (clearest on colony 12's fans), only under Flourishing.

**Checked and ruled out:**

| Suspect | How it was tested | Result |
|---|---|---|
| The viewing-angle gain of the colour phase | Lowered | Stripes stayed |
| The texture coordinates | Their range on the films' meshes is 0–2 | Too low a frequency to stripe |
| The formations' glass lustre boost | Turned off | Stripes stayed |

**The cause:** the per-body phase 107E added for asynchrony (`seedE`). It was computed from each vertex's own anchor,
which on a fan differs blade by blade. Each blade therefore sat at a different point of the colour cycle: one stripe per
blade, along the mesh's blades.

**The correction** (`lib/formMaterial.js`, `uWZn.z`):
- **The cause removed:** each body takes one phase, from its base. Bodies stay asynchronous with one another; a body's
  blades no longer disagree.
- **The colour field:** the colour's phase is led a little more by a broad, irregular thickness field over the film's
  surface, with the viewing angle a gentler shift (0.95 → 0.5), as natural thin-film interference is.
- **Unchanged:** the palette, colour strength, regions, timing and asynchrony between bodies.

![Colony 12's blades, 107I and 107J](images/c06-s107j-stripes.jpg)

The stripes are gone, and the blades carry continuous regions of pearl colour (lavender, ice-blue, rose).
`membrane: 'phase'` (the body phase alone) also removes them. The fuller correction was kept because it is closer to
the thin-film reference.

## B. Atmospheric enrichment (on)

**An optical modifier over whichever identity is drawn, not a palette** (`lib/worldLook.js`). Under Flourishing, by
`strength^0.75`:
- **The sky's gradient:** its middle's chroma ×(1 + 0.35k), nudged toward periwinkle (10%); its zenith's chroma
  ×(1 + 0.25k); its horizon 15% toward pearl-lavender.
- **The glow:** a warm opalescent undertone (30%), its gain +0.12.
- **The distance:** a little clearer (fog −15%) and pearl-lavender (15%), so the mountains separate.

**What it preserves:** Neutral's violet and the approved presets underneath, and the terrain's depth. The sky is not
pink, orange or purple, and stays distinct from Afterglow. With Emergence (the recorded combination) it reads as a
richer periwinkle morning.

**The judgement:** a mild but real improvement; the landscape is less grey. Kept on.

## C. The coloured wind: inspected, tried, not kept

**What exists.** The Habitat's air is E01's iridescent medium (`components/AirWisps.jsx`, `airMedium: 'fine'`,
inherited through B03 by the Accreted Habitat). It is the existing coloured-wind language: pale strands whose sparse
iridescent passages (silver-blue, lavender, pale rose, pearl) appear where the air's own stain rises. It is
representational air, not simulated matter; the cue's own colour is a separate, simulated signal.

**What was tried.** Under Flourishing, those existing passages a little fuller and more frequent where the stain
rises, and their colour drawn out. The strands drawn and the amount of air are unchanged (`uFlourAir`).

**Result:** the frames change by 0.14–0.43 grey levels on average, which is not perceptible at these distances (the
wisps are faint in the pale world). **Left disabled,** as the brief asked; `wind: true` shows it.

## Comparison (one page session per view)

![Wide view: 107I, membrane only, atmosphere only, airflow only, combined](images/c06-s107j-wide.jpg)
![Visitor view: the same five](images/c06-s107j-visitor.jpg)

**How it was made:**
- All five configurations are rendered in one page session, the same world state, with the drawing clock reset to the
  same time for each. Separate page loads had shown different growth of colony 9's bell, which differs with arrival
  timing.
- Strength: the record's strongest moment replayed (15:17: Emergence 0.77 with optics 0.55).
- "Combined" includes the airflow; the kept default (membrane + atmosphere) looks the same, since the airflow is
  imperceptible.

**In motion:**
- `docs/presentation/previews/s107j_technical_flourishing-final-polish-wide-recorded-strength_realtime-16s.mp4`, and a
  `_labelled` copy;
- 16 s in real time from the wide view at the recorded strength, with the default (membrane correction and atmospheric
  enrichment).

## Checks

- **Lint and build:** lint adds no warnings, and the build passes.
- **Explore and ahab9:** never draw Flourishing (every part is gated on its strength), so they are unaffected.
- **No simulations.**

## Next

If approved, the final visual freeze, then public documentation and submission preparation.
