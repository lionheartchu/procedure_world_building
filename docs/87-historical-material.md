# 87. Historical material, not regional tinting (C05)

> **Status: research checkpoint; neither A nor B visually approved (2026-12-03).** Your review: conceptually better
> than Study 86, but the visual differences are almost imperceptible. Study 88 (doc 88) changes the strategy: bold,
> staged endpoints first. This is an art-direction prototype, not implemented globally; at its default the landscape
> is unchanged. Study 86 (`20c52e8`) stays as an exploratory checkpoint whose visual
> direction was not approved. Its shared history field is kept as the foundation.

*2026-12-03 · Phase II, C05, research branch, ahab12 only, uncommitted.*
- No new simulation runs: each place's signals come from the stored C04 run (seed 0) at world 6 h.
- Ecological rules unchanged; ahab9 and the other routes unchanged.
- Local atmospheric tinting is off (left for C06).

![The renewed place: as it is, A and B](images/c05g-study87-renewed.jpg)

## What changed from Study 86

**Two kinds of value, kept apart.** For each place, the field now carries:
- **current vitality:** recent living activity and the living matter there now;
- **historical memory:**
  - absence remembered, which does not fade when life returns, so a renewed place is never historically the same as
    a continuously inhabited one;
  - silence now: how long it has been empty.

**Read as material conditions, not colours.**
- **Circulation (vitality):**
  - deposits hydrated: a wet highlight laid on their satin, with a delicate drift of colour within it;
  - glass clearer and crisper, its luster livelier;
  - ground skins with a wet sheen.
- **Weathering (absence remembered):**
  - old deposits frosted: an even, matte pearl, paler and less violet. The ground under them is muted toward a pale
    mineral lavender, while thick deposits keep a deeper, muted violet.
  - glass frosted: a little more body, faded colour, quieter highlights and sky.
  - skins frosted to a pale mineral lavender, their glints gone, their thin crust nearly clear.
- **Silence (empty now):** the formations' light quietens: their luster, the light through them, the sky in their
  curves.
- **It follows the matter.** It shows only where deposits, formations and films are. Freshly arrived matter resists
  weathering a little; used as a hard mask, its cells drew islands.

**Removed:** the terrain tint, the local light and air, the opal play, the pink glass and the amethyst ground.

**The two directions:**
- **A · Weathered continuity:** the conditions alone, with restrained colour.
- **B · Generational layering:** A plus the contrast between generations.
  - Old deposits and old formations weather more.
  - Young growth (living films, young formations) stays a little clearer and richer in its own colour, but only where
    something lives now. A farewell's trace in an abandoned place is not new growth.

## The history, read again (a correction)

**Colonies 6 and 8 are not recolonized places.** Their "gaps" were one-to-two-minute handovers between residents (3
and 5 minutes empty in all). Doc 86 said they were re-established after about two empty hours. That was my misreading;
it is corrected there.

**The stored run has three renewals after a long absence:**

| Colony | Absence | Renewed at minute | Old matter waiting (free / lain) |
|---|---|---|---|
| 0 | 246 min | 258 | 0.14 / 254 |
| 5 | 242 min | 347 | 0.26 / 473 (the most) |
| 2 | 220 min | 376 | 0.24 / 411 |

So this study is staged at world 6 h. There, colony 5 is 13 minutes into new life on four hours of deposits. It sits
between colony 4, alive throughout, and colony 7, silent for over five hours.

**The signals** (`research/c05/history_signals.py`, computed from the record, not assigned):

| Place | Vitality | Absence remembered | Silent now |
|---|---|---|---|
| colony 12, alive throughout | 1.0 | 0 | 0 |
| colony 5, renewed | 0.32 | 0.94 | 0 |
| colony 7, abandoned | 0 | 0.97 | 0.99 (5 h 12 min) |
| colony 0, empty again for 18 min after about an hour of renewed life | 0.02 | 0.95 | 0.26 |

The lain record is not used. It is highest in busy, long-lived colonies (1, 4, 10), so it measures matter laid, not
its age.

## The landscape

![The abandoned place: as it is, A and B](images/c05h-study87-abandoned.jpg)

![The persistent place: as it is, A and B](images/c05i-study87-persistent.jpg)

![From above: colonies 7, 5, 4 and 8](images/c05j-study87-elevated.jpg)

## Assessment

**B, generational layering, is the stronger direction.** It carries the history's meaning where it matters most: in
the renewed place, the faded, frosted deposits of a long absence lie around a young membrane that stays clear and a
little richer. It is restrained and coherent, and from above it reads as a weathered landscape, not a heatmap. The
abandoned place is now the least saturated, not the most.

**A reads as the same landscape, slightly weathered.** It is honest and coherent, but the history is only in the
deposits.

**Weak (honest):**
- **The abandoned place reads only subtly.** Its formations frost and quieten, but bare ground fills most of the view,
  and its deposits lie mostly under the formation. The beauty of stillness is not yet there at landscape scale.
- **The persistent place barely changes.** Its living residents take up matter, so few deposits carry the hydrated
  sheen. Its clearer glass reads mostly as slightly darker.
- **Frosted deposits show their outlines more** where they are pale and flat (centre right in the renewed view).
- **This is the direction's principle and its limit:** only places with visible matter can carry their history this
  way.

**Reference figures** (mean ΔE against the landscape as it is; not used to choose):

| View | A | B |
|---|---|---|
| renewed | 0.8 (paler and less chromatic where it changes) | 2.2 (most in the young membrane) |
| abandoned | 0.35 (it loses chroma, ΔC −4.6) | 0.3 |
| persistent | about 0.4 | about 0.3 |
| elevated | about 0.3 | about 0.4 |

## The ground skins

![The ground skins at world 2 h: as drawn, softened as approved, and blended](images/c05k-study87-skins.jpg)

- **Kept:** Study 86's softened skins, as approved.
- **The regular dot pattern** is alpha-to-coverage's dither on the 4× MSAA canvas.
  - Blending the skins instead removes it (fine-scale texture energy 3.6 → 1.3 at this view).
  - But it draws their inner thickness contours more crisply, because the dither had been softening them.
  - **Not adopted.** It stays as a switch to inspect: `window.__history.blend(true)`.
  - A real fix needs softer alpha at those inner contours, a separate task.
- **Old skins:** their thin crust frosts nearly clear, so a faded skin settles further into the ground.

## Next (approval needed)

1. **The direction:** B (recommended) or A.
2. **The abandoned place:** let its own old matter show its real extent. Where a place has lain still for hours, the
   residue it holds could read as a thin frosted film over more of the ground. Stillness would then show as settled
   matter, not bare ground. This lever follows the matter and needs approval.
3. **The persistent place:** judge circulation in motion (a walk), where the wet highlights move, rather than in stills.
4. **Then the live signals:** vitality, absence remembered and silence, computed per colony as the world runs, behind
   a flag on ahab12.

## Limitations

- One moment (world 6 h) of one seed; stills only, with no walk and no recording.
- Signals per colony, interpolated by Study 86's soft partition; per-cell freshness only in the deposits.
- Performance not measured.
- Compute: about 13 minutes of rendering, one headless page at a time (four loads at world 6 h, one at 2 h). No
  simulation batches.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/historyField.js`: the signals (vitality, absence remembered, silence), the world 6 h table, the
    skins' blend switch;
  - the conditions in `lib/residuePatch.js`, `lib/accretedMaterialV7.js` (skins), `lib/accretedMaterialV8.js` (glass)
    and `lib/formMaterial.js` (films);
  - `components/AccretedHabitat.jsx`: skin meshes registered for the blend switch;
  - `components/Terrain.jsx`: Study 86's ground tint removed;
  - `Habitat.jsx`: `?history=A|B|skins`.
- **To view:** `/habitat/ahab12?at=21600&history=B` (or `A`, `skins`). `window.__history.apply('A' | 'B' | 'now')`
  switches live.
- **Research:**
  - `research/c05/history_signals.py`, `signals_6h_s0.json`;
  - `classify_histories.py` (Study 86's rule; its notes now give each absence's length).
- **Images:** `images/c05g-study87-renewed.jpg`, `c05h-study87-abandoned.jpg`, `c05i-study87-persistent.jpg`,
  `c05j-study87-elevated.jpg`, `c05k-study87-skins.jpg`.
- **Captures:** `research/c04/capture/study81-83/farewell.mjs`, modes `c87` and `c87skins`.
