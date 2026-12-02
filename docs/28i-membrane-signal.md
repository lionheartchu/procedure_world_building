# 28I · Membrane Signal (04C′)

*28H's 04C′ as the geometry, lightly polished; the work is in its material:
a membrane body at rest, and a thin-film signal that travels through it when
matter is exchanged near it.*

> **Status, 15 November 2026: a material iteration, for visual review.**
> Local; not committed or deployed. 28H's 04C′, M3W and every earlier study
> are unchanged.

| | |
|---|---|
| **Study** | `/study/28i` (`?seed=`): 28H's 04C′ beside 28I's. **Signal** switches between Calm and Exchange (Material only) |
| **Habitat preview** | `/habitat/m3x`: 28I's 04C′ at colonies 9, 10 and 12's heaps, signalling the Habitat's own exchanges. **04** switches to 28H's 04C′; **Exchange (preview)** sends one by hand |
| **Geometry** | `SIGNAL` (its `polish`) and `spanBody` in `lib/morphologyMembrane.js` |
| **Material** | the `SIGNAL` define in `lib/formMaterial.js`; per-vertex data from `cellFilm` (`lib/morphologyCellular.js`) |
| **Event pathway** | `SignalDriver` in `Habitat.jsx` (the Habitat); the study's own stand-in in `MorphologyStudy.jsx` |
| **Reference** | the comb jelly ([references](references/README.md)) and M3S's membrane |

## The two states

| | Calm (default) | Exchange (active) |
|---|---|---|
| **When** | always, unless something is exchanged near it | when matter arrives at or is taken up near the form; about 4–5 s, then gone |
| **Body** | denser than 28H: its outer face carries the body, its inner face quieter | the same body |
| **Thin film** | faint, only at grazing angles: a pearly shift at the silhouette's edges | a soft front of opal colour travelling through the membrane (1.3 m/s, about 0.45 m wide), deepening its colours as it passes |
| **Where** | everywhere, evenly | strongest on rims, openings, stretched spans and webs; least on the core's own body |
| **Afterwards** | — | a short afterglow behind the front, gone in about 1.4 s |
| **Warm** | none | a pale champagne at the front's leading edge only, where matter is crossing; gone as it passes |

The colours are M3S's passage opal (`#F3EEF2`, `#E6B4E2`, `#A9DDE6`), held
at the sheet's own brightness, so the signal never brightens the membrane;
it colours it. No glow was added to make it read.

## The event pathway

What the signal means, in the Habitat (M3X):

- **Matter arrives:** a lifecycle logs `settle`, a film released by a
  colony's resident landing near the form. A front starts **inward** from
  the form's point nearest where the film landed (a young body, usually)
  and travels toward the old core.
- **Matter is taken up:** a lifecycle logs `form`, a resident forming
  near the form. A front starts **outward** from the old core, through the
  spans to the young growth.
- **Rest period:** while a front is still crossing the form (6.5 s), what
  else arrives is absorbed into it.
  - In a colony's release phase a film lands every 2–4 s, and a front
    restarted at each one never finished: it read as constant shimmer.
  - Now a release phase reads as a slow rhythm of discrete signals, with
    long silences between phases.
- **Read only:** the driver reads the lifecycles' logs and sets two
  uniforms. Nothing reaches the simulation.

**What is faked:**
- **In the study:** Exchange alternates an inward and an outward front
  every 6.5 s, as a stand-in.
- **In the Habitat:** **Exchange (preview)** sends inward and outward in
  turn.

Everything else in M3X is the Habitat's own events: in a 20 s window
during a release phase, colonies 10 and 12 each set off signals at their
04C′.

## Why 04C′ looked more transparent than the Habitat's membranes

It was not the shader's transmission. Three opacity choices made for the
shell form, compounding:

1. **Low per-face opacity.** `cellFilm` gives a shell's skin 0.10–0.17 and
   its webs 0.12, low because a shell shows two faces. The regular
   membranes' films carry roughly 0.3–0.56.
2. **A fainter inner face.** 28H cut the inner face to 45% to quiet its
   bright grazing edges. That left one thin face carrying the body.
3. **Less held light in the Habitat.** The preview's look lowers the gain
   (0.62) and damps the light a film's folds hold (`dense`). That held
   light is what gives the regular membranes their body.

**What 28I does:**
- **Outer face:** carries the body (×1.8).
- **Inner face:** quieter still (×0.32, against 28H's 0.45), so the denser
  body doesn't bring the bright inner edges back.
- **Rims and edges:** lit less (`rimEdge` 0.88, `edgeGlow` 0.10).
- **Habitat:** a little more gain (0.72).

Mean film opacity rises from 0.092 to 0.137 at every seed. Nothing is
brighter; it reads as a membrane body rather than an empty shell (the
calm comparisons below).

## True geometry versus shader behaviour

| | What | Where |
|---|---|---|
| **Geometry** (the mesh itself) | The spans' light polish. Their edges lobe less evenly (a second, quicker undulation, 0.13 and 0.06 against 28H's single 0.12). They are thicker where they hold to the core and the young growth, thinner where stretched (±45% about 28H's). They join with a fuller fillet (0.32 against 0.26). | `spanBody`, gated by `genome.polish`: without it, 28H's code path exactly |
| **Same as 28H** | The structure: bodies, spans, crest heights and openings are identical at seeds 28, 7 and 101 (the same seeded salt) | |
| **Per-vertex data** (baked at growth, never animated) | Each face's opacity: outer denser, inner quieter (`aLook`). Where a signal shows most, `aRim`: 1 at an opening's rim, 0.75 on a span, 0.5 on a web, 0.12 on the core's body. | `cellFilm`'s opt-in `outerAlpha`, `rimOf` |
| **Shader** (per pixel, per frame) | The calm thin film at grazing angles. The front: its travel from the origin, its width, colour shift, saturation, champagne leading edge and afterglow. | the `SIGNAL` define |
| **Driver** (per frame, in JS) | Which event, where it starts and when; the rest period | `SignalDriver`; the study page's timer |

The front is a distance in space from the origin, not along the surface.
It reaches nearby parts at the same moment even where the membrane between
them is long. At these sizes it reads as travelling through the body; a
true path along the tissue would need distances computed over the mesh.

## Isolated views

![Calm, seed 28: 28H's 04C′ (left) and 28I's (right), three-quarter and side](images/28i-calm.jpg)

![Clay, seed 28: 28H (top) and 28I (bottom), three-quarter, side, above. The polish is in the spans' edges and their joins](images/28i-clay.jpg)

![Exchange, inward (matter arriving at the young end): calm, then 0.6, 1.5, 2.6, 3.8 and 5.5 s](images/28i-inward.jpg)

![Exchange, outward (matter taken up at the core): calm, then 0.6, 1.5, 2.6, 3.8 and 5.5 s](images/28i-outward.jpg)

![Seeds 28, 7 and 101 (rows): calm three-quarter, calm side, inward at 1.6 s, outward at 1.6 s](images/28i-seeds.jpg)

## In the Habitat (M3X)

Colony 12's 04C′, at eye level about 10 m away, at about 14 m, and from
medium height (about 12 m, 2.4 m up).

![Calm at about 10 m: 28H's 04C′ (left) and 28I's (right)](images/28i-habitat-calm.jpg)

![Calm from medium height: 28H's (left) and 28I's (right)](images/28i-habitat-medium.jpg)

![At about 10 m: calm; inward at 0.7, 1.6, 2.7 s; outward at 0.7, 1.6 s (preview button)](images/28i-habitat-exchange.jpg)

![A real exchange: calm, then 1.0 and 2.2 s after a film from colony 12 settled near it](images/28i-habitat-live.jpg)

![At about 14 m: calm; inward at 0.7, 1.6, 2.7 s; outward at 0.7, 1.6 s](images/28i-habitat-far.jpg)

- **At about 10 m:** the signal reads clearly as an event.
  - Inward, a soft opal front crosses the span from the young end to the
    core.
  - Outward, the core colours first and the front climbs the span.
  - Each is localized and gone in about 4 s.
- **At about 14 m:** it is faint, a passing tint, still readable as
  something happening.
- **Calm:** the difference from 28H is quiet. The body is fuller, most of
  all in the core; the thin film shows only at grazing edges.

## Also changed: the Habitat previews no longer freeze

- **What happened before:** the Habitat built its 04C and 04C′ previews on
  the page's thread (about 12–13 s a colony at its mesh), freezing M3V,
  M3W and M3X for 35–40 s on load and on every toggle.
- **Now:** they grow in the study's grow worker (`lib/growWorker.js`,
  `colonies` jobs from `cellularJobs`). Each form appears as it arrives;
  each arrival costs 0.3–0.6 s on the page.
- **Shared code:** geometry crosses the worker boundary through
  `lib/grownGeometry.js` (`pack`, `unpack`), now shared with the study
  page.
- **Not changed:** M3T's own composition still blocks for about 12 s on
  load (M3S about 6 s). That predates this study.

## Checked

- **Geometry, in node at the study's mesh:**
  - **28H's 04C′:** its documented stats are unchanged at seeds 28, 7 and
    101 (bodies, webs, spans, crests 2.35 / 2.48 / 1.92 m, openings).
  - **28I:** the same structure at each seed, triangle counts within 0.4%.
- **The study:** 28H and 28I side by side at seeds 28, 7 and 101, in
  Material and Clay; both fronts at all three seeds.
- **M3X:**
  - all three forms arrive while the page stays responsive (timers at most
    4 ms late during growth);
  - preview and live signals, at 10 and 14 m and medium height;
  - the driver fired on live `settle` events at colonies 10 and 12.
- **Lint and build:** no new warnings; the build passes.
- **Not checked:**
  - **A live `form` (outward) event:** none happened near the forms while
    watching. Outward is shown with the preview.
  - **Frame time with signals running.**
  - **M3V and M3W looked at again** since their growth moved to the
    worker. They take the same path as M3X's toggle, which was checked.
  - **Walking through or under a span.**

## For review

- **Calm:** is the body dense enough, or should the outer face carry more?
  The change from 28H is deliberately small at a distance.
- **Exchange:**
  - Is about 10 m the right distance for it to be clear, and 14 m for it to
    be faint?
  - The front's width and speed are uniforms (`uSignalB`), easy to tune.
- **The champagne leading edge:** brief and pale, at the moment of
  crossing only. Flagged here as warm used for an exchange; it could go.
- **Next, if the direction holds:**
  - the front travelling along the tissue rather than through space;
  - an outward front following the spans' own direction;
  - signals between neighbouring forms (one form's exchange answered by
    another).
