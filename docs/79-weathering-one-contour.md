# 79. Weathering in the drawing: one contour (C04)

*2026-12-02 · Phase II, C04, on the research branch. Doc 78's recommended rule in the Habitat, as the opt-in route
`/habitat/ahab12`, and a bounded visual study of one contour (`?weatherLook=12:4`). ahab9, ahab11 and the release are
unchanged; nothing is deployed. The decay rate is provisional.*

**Short answer.**
- **ahab12 is ahab11 with W2 at eight lifespans.** The remnant weathers with a time constant of 19 200 s (5.3 h). Its
  matter falls into the residue under the contour, wherever the contour lies, and nothing redistributes it. The page
  reproduces the headless W2 · 8 L run (seed 0) for the contour studied.
- **One contour is drawn by what it still holds.** Two quantities from the simulation drive the drawing:
  - its labile share (gone within about ten minutes) drives *consolidated*: milky, denser, holding its light;
  - its remnant share (gone over hours) drives *weathered*: matte and pale, the sheet withdrawing along its own growth
    toward its foot, its edges softening, its colour going toward the deposits'.
- **The visibility floor is replaced by the record.** The drawing's permanent floor (0.2) made a contour holding all
  its matter look like one holding none. It is replaced by a trace that lasts only while the contour's matter is still
  in it or in the ground where it lies. The history of where matter lay is kept elsewhere, in the record the Accreted
  Habitat already grows from.
- **It reads clearly for the first hours, then converges.**
  - At 1 m, consolidation and early weathering read clearly.
  - By about 8 h the study is as faint as today's drawing.
  - By 16 h it has nearly gone, where today's contour stays forever.
  - From walking height, only the consolidated state reads. The weathered contour merges into the deposit it lies on
    and is hardly told apart from today's.
- **Bounded.** One contour, one camera, one seed. Nothing is applied across the world yet.

## 1. ahab12: W2 in the Habitat

`SPACES.ahab12` is ahab11 with `renew.weather = { slow: 19200 }` (`lib/habitat.js`). Under `lib/lifecycle.js`
`weatherContours`, as doc 78 set it out:

- **The labile part** is everything above the remnant. It weathers from 30 s after the end, with τ = 150 s.
- **The remnant** is 15 % of the contour at its end. It now weathers at its own rate, τ = 19 200 s (eight median
  lifespans), and its amount is kept as `r.stable`.
- **Both go to the same place:** the residue in the contour's footprint (0.45 m reach), inside or outside its colony.
  The living take it up from there, or it stays.

Only the decay of a quantity that was already tracked changes, so the cost is one more multiply per contour per step.
The rate is provisional: in doc 78, every rate from 2 to 8 lifespans held the population alike.

## 2. The contour studied

Colony 12 (persistent), resident 4. It ended at world 30 min 39 s, 0.60 tall, holding 12 % of a full body (0.0432).
Two newborns formed within 1 m of it, at 33 min and 70 min.

| After its end | 35 s | 2.5 min | 15 min | 1.5 h | 4 h | 8 h | 16 h |
|---|---|---|---|---|---|---|---|
| labile left (*l*) | 96 % | 40 % | 0 % | 0 | 0 | 0 | 0 |
| remnant left (*s*) | 100 % | 99 % | 96 % | 76 % | 47 % | 22 % | 5 % |

The page's values agree with the headless run to three figures (contour share 0.113 at 2 h, 0.071 at 4.5 h, 0.034 at
8.5 h).

## 3. The visual mapping

Each property is one the membrane already has. *l* and *s* are read from the simulation each frame.

| State | Driven by | Property | Mapping |
|---|---|---|---|
| consolidated | *l* | milkiness (pale pearl `#ECE5F3`) | weight 0.55 × (0.55 + 0.3 *l*) |
| | *l* | density: the presence of its matter | × (1 + 3.5 *l*) |
| | *l* | held light (emission), rim glow | × (1 − 0.7 × (0.3 + 0.6 (1 − *l*))); rim 0.06 *l* |
| weathered | *s* | silhouette: the sheet withdraws along its own growth front toward its foot | growth × (0.22 + 0.78 *s*) |
| | *s* | edge: opacity falls toward the free edge, over a band up to 0.78 of the sheet | weight 0.2 + 0.8 (1 − *s*) |
| | *s* | colour toward the deposits' tint (the ground's residue) | weight 0.55 (1 − *s*) |
| trace | max(*s*, ψ) | presence, in place of the 0.2 floor | 0.42 × √trace (× the existing age fade, 0.7) |

ψ is the share of the contour's matter still here: in the contour, or as its own residue in its footprint. It is read
by provenance (`bySource`) once a second.

**Implementation.**
- `lib/formMaterial.js`: one opt-in define (`WEATHERING`, four uniforms).
- `components/LifecycleLayer.jsx` (`weatherLookOf`): the mapping for the one contour, threaded from
  `?weatherLook=<colony>:<resident>`. It works on ahab12 only.
- `window.__weatherLook.on = false` shows the same contour as drawn today, for comparison.

There is no new geometry, texture, noise, grain or effect.

## 4. The visibility floor

Today an ended contour is drawn at 0.2 plus its matter, faded to 70 % with age. Every contour therefore shows at about
0.14 forever, whatever it holds. Once the labile part has gone, its matter is at most 6 % of its presence (0.3 % by
16 h), so the drawing cannot show weathering at all.

| After its end | 35 s | 15 min | 1.5 h | 4 h | 8 h | 16 h |
|---|---|---|---|---|---|---|
| presence, as drawn now | 0.29 | 0.15 | 0.15 | 0.14 | 0.14 | 0.14 (forever) |
| presence, study | 0.80 | 0.30 | 0.26 | 0.21 | 0.14 | 0.07 |
| sheet grown, study (now 0.75) | 0.75 | 0.73 | 0.61 | 0.44 | 0.30 | 0.19 |

*Computed from the mapping. The page's uniforms matched an earlier pass at four stages. That pass had a linear
trace and less milk; only the constants have changed since, in the same code path.*

**Physical and historical traces separate.**
- **The physical trace.** The contour stays only as long as its matter is in it or under it. When that is gone, so is
  the trace; nothing permanent is added.
- **The historical trace.** Where matter has lain stays in the lifecycles' record (`lain`, matter × seconds per cell).
  The Accreted Habitat grows its formations from that record, and the ground's infusion draws the residue by amount.
  The memory of this death outlasts its contour without being a decoration.

## 5. Evidence

Method:
- One headless Chrome on the production build, one simulation at a time.
- Every colony stepped together from an exact `?at=` arrival, as the page steps them.
- A fixed camera, with the visitor held. The drawing's clock is held for stills, and advanced 1/30 s a frame for the
  recording.
- Both looks rendered at the same simulated moment.

Checks:
- While the resident lives, the two looks are pixel-identical.
- Afterwards they differ only within the contour's bounds.
- Repeated renders are identical.

**Same-camera comparison.** Six moments, as drawn now (top) and the study (bottom), from 1 m away at 0.5 m.

![Contour 12:4 at six moments, as drawn now and with the study's look](images/c04-weathering-stages.jpg)

**Accelerated recording.**
`presentation/final/media/ahab12_technical_contour-weathering_colony12_accelerated120x-7200x.mp4` (17.4 s, 1920 × 1080),
with a `_labelled` copy giving each frame's world time, multiplier and shares.
- **×120 for 9.6 s** (world 0:26:34 → 0:45:38): the living resident, its end at frame 62, and the labile phase.
- **×7200 for 7.9 s** (0:49:38 → 16:29:38): the remnant weathering.
- The air runs at 1×. At ×120, the existing 6 s blend at a resident's end takes under two frames, so the change into
  the consolidated contour is abrupt in the clip, not in the world.

**Context.** The contour 1.5 h after its end, from walking height (eye 1.15 m, 2.4 m beyond it, looking back toward
colony 12). A clean frame is also in the media folder (`…_context-1h30_still.jpg`).

![Contour 12:4 in colony 12 at 1.5 h, from walking height, with close crops](images/c04-weathering-context.jpg)

From there, the weathered contour lies as a faint frosted sheet in the pale deposit in front of the living residents.
It integrates with the ground. At this distance, however, it is hardly told apart from today's drawing: the
difference is plain only within about a metre. The consolidated contour (35 s) does read from walking height.

## 6. Limitations

- **One contour, one camera, one seed.** Not tried:
  - other membrane families;
  - other distances, or the phone;
  - the whole world at once. With W2, remains last hours rather than forever, so the number of visible remains is
    bounded. That number is not measured.
- **Consolidation is louder than life.** The consolidated contour is drawn denser than the living resident was just
  before its end (0.80 against 0.40). Consolidation reads as a gain in body for about ten minutes. If that reads wrong
  across the world, lower the density factor (3.5).
- **The fold at its foot goes last.** The softening acts on the sheet's free edge. The fold at its foot is a grazing
  silhouette, so it stays as a thin line until the sheet has nearly withdrawn (visible at 4 h).
- **It withdraws; it does not settle.** The withdrawal follows the membrane's own growth front back to its foot. A
  flatter lie (doc 78's `recline` option) was not tried.
- **Faint for a long time, and from afar.** From 4 h, the study converges with today's faint contour. It differs
  mainly by fading out where today's does not. From walking height, even at 1.5 h, the weathered contour is hardly
  told apart from today's; only the consolidated state reads at that distance.
- **Not yet decided:**
  - the decay rate (provisional);
  - the look's constants (one pass, not tuned);
  - performance across the world (one footprint read per contour per second, not measured).

## 7. Next (each needs your approval)

1. Choose the look (or adjust its constants), then apply it to every contour in ahab12 behind one flag.
2. Check it on a walk through two or three colonies at 1, 4 and 8 h.
3. C05 (local historical identity) is not started.

## Files

- **Code:**
  - `react-app/src/lib/habitat.js` (`SPACES.ahab12`);
  - `react-app/src/lib/formMaterial.js` (`WEATHERING`);
  - `react-app/src/components/LifecycleLayer.jsx` (`WEATHER_LOOK`, `weatherLookOf`);
  - `ScatterLayers.jsx` and `Habitat.jsx` (the `weatherLook` parameter).
- **Images:** `images/c04-weathering-stages.jpg`, `images/c04-weathering-context.jpg`.
- **Media:**
  - `presentation/final/media/ahab12_technical_contour-weathering_colony12_accelerated120x-7200x{,_labelled}.mp4`;
  - `…_context-1h30_still.jpg` (rows in the media README).
- **Capture harness:** a headless Chrome script (scratch, not kept). It pauses the lifecycles on mount, steps every
  colony in lockstep, holds the visitor and the drawing's clock, and renders the scene directly.
