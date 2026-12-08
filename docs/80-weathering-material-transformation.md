# 80. Weathering as material transformation: three approaches on one contour (C04)

*2026-12-02 · Phase II, C04, on the research branch. A visual design study on ahab12's contour 12:4, after doc 79's
look was not approved. W2 (provisional) and its rate are unchanged. The doc 79 checkpoint is committed (`3938cd7`).
This study is uncommitted and reverts with its own files. ahab9, ahab11 and the release are unchanged.*

**Short answer.**
- **Three approaches** on the same contour, all driven by one continuous phase φ: 0 just ended, 1 consolidated,
  2 weathering, 3 incorporated. The figures and previews use a labelled visual study clock, not the simulation.
- **B · ice lace reads best.** Its outline breaks and the sheet opens. This reads at 1 m and from walking height, and
  it is the only approach where weathering looks like the body losing its integrity rather than fading.
  - Its openings, however, are hard-cut.
  - Its last state is a flat patch with holes.
- **A · pearl settling belongs best.** It uses the Habitat's own pearl, settles, and keeps its folds. After
  consolidation, though, it still reads mostly as softening and fading.
- **C · drape into the ground is weakest.** Ended contours already lie low, so draping barely shows, and it ends as a
  plain flat sheet.
- **Recommended direction, not built yet:** B's opening as the weathering, refined, with A's pearl consolidation before
  it and A's settled, ground-toned trace after it (§3).
- **Perceptual time without changing the rate.** Weathering should follow the contour's *labile* matter: 85 % of the
  contour, gone within about 15 min. Incorporation should follow its remnant (hours). A visitor then sees the change
  within minutes (§4).
- **The ground's flat, hard-edged patches are the Accreted Habitat's ground skins.** The approved release has them too.
  They come neither from the contour treatment nor from the residue skin (§5).

## 1. The approaches

All three are new terms in the existing membrane material, under its existing `WEATHERING` define, and apply to this
one contour only. There is no new geometry or layer. The settling reuses the posture's own ground plane; the lace
reuses the membrane's cellular field and the idea of a lip.
- **Settling:** each point moves toward the ground plane the posture already uses (`uTilt`). The amount varies slowly
  over the sheet's own surface, so it slumps rather than sinks, keeping some of its folds' shading.
- **Nacre:** a pearly sheen in fine, wavering growth lines along its own length, warped by its cells and present only
  in places. Its colour shifts by angle between lilac, a pale pink and a pale champagne.
- **Ice:** clearer face-on, with cool, brighter grazing turns and a glint.
- **Lace:** openings where a slow cellular field over its surface is lowest (two scales, stretched along its growth).
  They start at the edge, grow inward and join, and their lips catch light.
- **Dissolving edge:** a soft, uneven front moving inward from the free edge.
- **Patchy thinning and the ground's tone:** applied where the sheet lies on the ground.
- **Presence:** starts from the living resident's own presence at its end. The contour no longer drops to a ghost the
  moment it dies.

| | consolidated (φ 1) | weathering (φ 2) | incorporated (φ 3) |
|---|---|---|---|
| **A · pearl settling** | pearl sheen in its growth lines, lighter, a little fuller | slumps unevenly; sheen and light dull; its edge dissolves | low, a faint trace in the ground's tone |
| **B · ice lace** | clearer and glassier at its turns | opens into lace from its edge inward; lips catch light; settles a little | broken fragments, lower, in the ground's tone |
| **C · drape** | loses tension, sags, a touch of sheen | drapes onto the ground and spreads; the ground's tone | thins in patches into the ground |

## 2. Evidence

**Four states, one camera** (1 m away, 0.5 m up). The world is held 8 s after the contour's end, and the contour is
drawn at each φ by the study clock.

![Three approaches in four states](images/c04v-approaches-states.jpg)

**Visitor distance** (eye 1.15 m, 2.4 m beyond the contour): the whole frame at weathering, and the contour's spot in
four states.

![Three approaches at visitor distance](images/c04v-approaches-visitor.jpg)

**Previews** (`presentation/final/media/ahab12_technical_weathering-{a-pearl-settling,b-ice-lace,c-drape}_colony12_visualclock.mp4`):
12 s each, labelled throughout.
- **0–3 s:** the world's own time at ×3, as the resident ends.
- **3–12 s:** the world held and the contour advanced by the visual study clock (φ 0 → 3), easing into each state.

## 3. Assessment

| | at 1 m | from walking height | belongs in the Habitat | risk |
|---|---|---|---|---|
| **A** | consolidation reads; later states are mostly softening and fading | a pale sheet, softer, then faint | best: its own pearl and folds, no new forms | fading still carries most of the change |
| **B** | the clearest change, a real loss of integrity | the broken outline reads | good: the membrane already opens into lace | hard-cut openings; a flat holed patch at the end; across the world it could read as damage |
| **C** | sag barely visible (it already lies low) | like A | fair | ends as a flat sheet, close to the patches you flagged |

**Recommendation.** Take B's opening as the weathering and refine it in one pass:
- glassy, partly translucent lips that thin before an opening cuts through, not hard cuts;
- finer openings near the edge;
- openings following the folds.

Precede it with A's pearl consolidation, and end with A's settled, ground-toned trace rather than a holed patch.

## 4. Ecological time and perceptual time

**The matter is already fast.** Of a contour's matter, 85 % (its labile part) leaves within about 15 min of its end
(Study 32: from 30 s, τ 150 s). Only the remnant takes hours (W2: τ 19 200 s). Doc 79 tied the visible weathering to
the remnant, so the change waited hours.

**Proposed coupling:** φ = min(1, t / 90 s) + (1 − labile share) + (1 − remnant share²). The rate is unchanged. Each
stage follows a real quantity:
- consolidation follows time since the end;
- weathering follows the labile matter leaving;
- incorporation follows the remnant going, its visible part front-loaded.

| After its end | 1.5 min | 15 min | 1.5 h | 4 h | 8 h |
|---|---|---|---|---|---|
| φ, contour 12:4 | 1 | 2.1 | 2.4 | 2.8 | 2.95 |

**What this means for a visitor:**
- Consolidation and weathering happen within a visit.
- The incorporated trace lasts as long as its remnant does.
- Across the world, contours at every stage stand side by side, so the sequence can be read in space without waiting.

This coupling is implemented as a style's default when no clock is set. It is **not yet reviewed in the running
world**, and the figures above do not show it.

## 5. The ground's flat patches

All renders are at world 2 h with the study off, from the visitor camera (`images/c04v-ground-patches.jpg`).

**What each layer draws:**
- **Hiding A02's residue skin** (`patch-ground`) removes only the soft, cloudy infusion.
- **Hiding the Accreted Habitat** removes the flat, hard-edged pale patches.
- **ahab9 (the release)**, from the same camera at the same time, shows the same kind of patches.
- **The contour treatment** only ever changes pixels within the contour's bounds (doc 79).

**A wrong first hypothesis.** My first guess was weathering footprints saturating the residue skin. It was wrong: around
this contour the residue is lighter in ahab12 than in ahab9 (max 0.0021 against 0.0031), because its newborns took
some up.

The patches are the approved Accreted Habitat's ground skins. **Not measured:** whether renewal and W2 grow more of them
over hours.

**Possible follow-ups (approval needed):**
- soften the skins' outlines;
- look at how they grow in ahab12 over 4–8 h.

## 6. Limitations

- **Scope:** one contour, one seed, two cameras, three tuning passes. The constants are a first pass.
- **The states shown come from the study clock**, not the simulation. The proposed coupling has not been seen running.
- **Weak points:** B's hard cuts; fading still dominates A and C.
- **Compute:** about 10 minutes of rendering, one page at a time. No new simulation runs.

## 7. Next (approval needed)

1. Choose the direction. Recommended: B refined, with A's consolidation and end.
2. One refinement pass on it.
3. The coupling of §4 in the running world, on this contour.
4. A walk check.
5. C05 is not started.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/formMaterial.js`: the `WEATHERING` terms (settling, nacre, ice, lace, dissolving edge, thinning,
    the ground's tone; `uWx`, `uWf`, `uWg`);
  - `components/LifecycleLayer.jsx`: `WEATHER_STYLES` and the phase;
  - `Habitat.jsx`: `weatherStyle`.
- **To view:**
  - `/habitat/ahab12?weatherLook=12:4&weatherStyle=nacre|lace|drape` uses the simulation's phase (§4);
  - `window.__weatherLook.clock = 0..3` sets the study clock instead.
- **Images:** `images/c04v-approaches-states.jpg`, `images/c04v-approaches-visitor.jpg`,
  `images/c04v-ground-patches.jpg`.
- **Media:** three previews, listed in the media README.
