# 32 · Making the material cycle perceptible

*One real cycle followed from start to finish: colony 4's #7 lets go, its films settle, the deposit rests,
and #8 grows from it. A revised presentation of that cycle is compared in place with M4C's. A separate,
opt-in proposal for the world's decline is compared with the original rules over an hour of world
time.*

> **Status, 16 November 2026: prototype and experiment, for visual review.** Local; not committed or
> deployed. M3S (featured), M3T, M4, M4L and M4C are unchanged, apart from one M4C bug fix (the cue
> veil near the eye, below).

| | |
|---|---|
| **M4M** | `/habitat/m4m`: M4C's world, simulation and arrival. A **Cycle** row switches between M4C's presentation (**As M4C**) and the revised one (**Revised**, the default), in place |
| **The case** | `?at=140`: the page begins 140 s after arrival, with every lifecycle run there together first. The same world steps a visitor would have waited through |
| **Debug** | `?cycledebug` (or `window.__cycleDebug = true`). Releases, flight paths, settles, waiting places and new residents are drawn over the world, with a panel of the colony being looked at. Not for a visitor |
| **Longevity** | `?weather` on any Habitat page (opt-in): old contours weather back into the residue. Off by default; nothing changes without it |
| **Simulation** | Unchanged in M4M. Events to 40 s after arrival: 592, hash 669215851 (as M3T, M4L, M4C). The matter ledger holds |

## The real sequence

Colony 4, seconds since arrival. Every number is the lifecycle's own record, as the debug panel lists it.

| s | event | where (x, z) | matter |
|---|---|---|---|
| 123.3 | #7 begins to recede | #7 stands at −0.52, 4.73 (0.6 tall, leaning −x) | body 0.286 |
| 143.3 | #7 lies down, releasing | | |
| 146.7 · 154.3 · 159.3 · 165.7 | films 24–27 come away from #7 | −0.70, 4.91 · −0.71, 4.88 · −0.82, 4.84 · −0.72, 4.87 | 0.0429 each |
| 157.6 · 162.8 · 164.7 · 168.0 | films 24–27 settle, after 11, 8.6, 5.5 and 2.4 s in the air | −1.13, 4.47 · −0.98, 4.56 · −0.97, 4.62 · −0.77, 4.79 | 0.0429 each |
| 171.3 | #7 ends: its contour lies where it stood | | contour 0.114 |
| 173.2 · 183.2 | a place is waiting for its matter to rest | −0.97, 4.58 | 0.128, lain 5 s, then 15 s |
| **191.2** | **#8 forms** at the tip of where #7 lies | −1.12, 4.73 | 0.117 in its footprint: #7 0.113, others 0.004 |
| 191–217 | #8 takes up the deposit, and the spare part of #7's contour | | #8 takes 0.231; #7's contour gives 0.057 and keeps 0.057 |
| 217.2 | #8 holds | | |

So #8 is made of #7, twice over: its films, landed at its tip, and part of its contour. It stands 0.6 m
from where #7 stood, about where #7's crest came to lie.

![The debug view at 262 s: the colony's record, and its releases, settles and new resident drawn over the world](images/32-debug.jpg)

## What changed (Revised)

Every change is presentation only. Each is tied to where and when the simulation has matter crossing or
newly lying, and no motion is added.

**Matter, warm and wet; signals, cool and thin-film.**
- **Films** are warm (champagne) for their whole flight, since they are matter carried, not only for
  their first seconds. Each holds a little light of its own, so it can be told from the air's grains.
  The thin-film comb rows are gone, because those colours are the cue's (28I, 28J, M4L).
- **Where a film comes away,** the sheet's thinning is a warm pearl, not a thin film's opal.
- **A fresh deposit** is warm over its body as well as its edge.
  - It is also **wet**: seen low across it, it gives back the pale sky, broken by its own grain. The
    sheen is a reflection's Fresnel: little from close by or above, a bright sliver from further off.
  - Warmth and sheen both fade over the lifecycle's own **rest** (22 s), the time its matter must lie
    before anything can take it up. A deposit that has dulled can be drawn on.
- **The residue** is drawn against what a resident needs to start (`full` 0.006 per cell, about
  `start` spread over a footprint). A deposit that could carry a resident stands apart from the thin
  spread.
- **Uptake:** D1's absorb (the skin drawn out) and growth (the new resident's foot) are a little
  stronger.

**Competing signals, quieter.**
- **The cue's veils** are at 60% (`CYCLE_VIEW.veil`). The near-eye fog is fixed for every space that
  has veils (below).
- **The colonies' lingering grains** (AmbientAir's "resident" class) are at 35%. They are decoration
  the simulation does not carry, and they are the same size as its films (0.07–0.15). They read as
  matter floating around colonies.
- **04C′** keeps its geometry (c4) and resting material, but carries **no exchange** from the
  lifecycles' settles and forms. Its transmission showed matter entering its tissue, gathering at its
  core and being sent back out, a pathway the simulation does not have. A way for it to register a
  nearby event without implying transport (in place, not travelling) is left for review rather than
  invented here. The 04 row's Exchange preview acts only As M4C.

**The near-eye fog (fixed, all spaces with veils).** A veil is the size of its puff, metres across. With
the eye inside or beside one, it filled the view. Each veil now shows only from beyond about its own
size. With the eye inside the strongest puff, the view is clear.

## At walking height: close, medium, landscape

The visitor's eye is 0.5 units over the ground; #7 and #8 are 0.6 tall. Seven moments of the case,
each frame paused. The comparison was taken from the south-west at 5 m (near), 11 m (medium) and 24 m
(landscape), each pair from the same pose (left: as M4C, right: revised).

![Near (5 m): calm, two landed, all four landed, resting, #8 forming (twice), #8 holding](images/32-near.jpg)

![Medium (11 m, enlarged): the same moments](images/32-mid.jpg)

![Landscape (24 m, enlarged): the same moments](images/32-landscape.jpg)

**What reads, honestly:**

- **Close (under 3 m) and near (5 m).**
  - **Release:** #7's lying down reads clearly.
  - **Settle:** the deposit beside it as films arrive. Revised, it is glossier and warmer while fresh,
    and visibly dulls over its rest; as M4C, a fainter pale patch.
  - **Regrow:** #8 rises from that same patch, which is then drawn in.
  - **Drift: films in flight are not visible** in either version, even at 3–5 m. They are 0.11–0.18
    across, translucent, and in this case they travel only 0.2–0.6 m, from #7 to its own tip, through
    its own lying sheet. They were not made larger: their size is their matter.
- **Medium (11 m).**
  - The old one lying down and the new one rising at the same place read in both versions. They are
    the simulation's own postures.
  - Revised adds a faint sliver of sheen where the films landed, from the first landing until rest,
    and less of the thin-film tint at the release.
  - From walking height a deposit is about a degree tall at 5 m and a fraction of one at 11 m. Ground
    alone cannot carry much further than this.
- **Landscape (24 m).**
  - Only posture registers: a resident gone, a new one standing.
  - The revised presentation adds nothing visible here, and **does not meet the brief's landscape
    level**. Whether to add something with height for it (for instance light held above a fresh
    deposit) is a judgement for review. It risks becoming the exaggerated glow the brief excludes.

**The three channels now separate** wherever the cycle is seen at all:
- matter is warm, wet and on the ground or in a film;
- the cue is cool and in the air or on 02;
- 04C′ no longer suggests either.

The revised view adds little beyond the near range.

## Longevity: old contours weathering (opt-in, separate)

**The proposal (`WEATHER` in `lib/lifecycle.js`, the Lifecycle option `weather`, `?weather`).**
- An old contour weathers once it has lain `after` 30 s.
- At each look (every 2 s), it returns a share (time constant `tau` 150 s) of what it holds above a
  remnant (`keeps` 0.15 of its matter at ending) to the residue where it lies. That is a footprint
  over its lying length, recorded as its own (`bySource`).
- Nothing is made or moved further.
- It is not an arrival, so it does not reset the ground's rest.
- Only the existing rules can form from it.
- It logs one `weather` event per contour.

Off, the lifecycle is exactly as before (the same 592 events and hash).

**The experiment.** `window.__habitat.remake(options)` builds the Habitat's lifecycles again from the
same inputs, unrendered. Each was stepped together for an hour of world time after arrival. The
variants:
- **original**;
- **weather 15%**, the proposal, as if it had always applied (its prerun differs, so arrival
  differs);
- **from arrival**, the same rule switched on at arrival, so it starts from the original's state;
- **weather 50%**, contours weathering only down to the 50% they already keep.

Two further runs changed `tau` to 60 and 400 s, from arrival.

| s after arrival | 0 | 300 | 600 | 900 | 1200 | 1800 | 2400 | 3600 |
|---|---|---|---|---|---|---|---|---|
| original: alive | 17 | 4 | 1 | 0 | 0 | 0 | 0 | 0 |
| from arrival: alive | 17 | 17 | 8 | 8 | 5 | 1 | 0 | 0 |
| weather 15%: alive | 23 | 20 | 12 | 8 | 6 | 3 | 2 | 0 |
| weather 50%: alive | 19 | 10 | 2 | 2 | 2 | 0 | 0 | 0 |

| over the hour | new residents | ended | releases | residue at the end | in contours at the end |
|---|---|---|---|---|---|
| original | 9 | 26 | 100 | 4.38 | 5.09 |
| from arrival | 94 | 111 | 440 | 7.43 | 1.99 |
| weather 15% | 113 | 136 | 539 | 7.12 | 2.35 |
| weather 50% | 28 | 47 | 184 | 5.35 | 4.12 |

**What it shows:**
- **Regeneration becomes possible, without spawning or new matter.**
  - Ledger drift stays below 1e-7.
  - New residents rise about tenfold, and the world lives three to four times as long.
  - The activity is not excessive: from arrival, 28 new residents in the first five minutes across 13
    colonies, about one per colony every two to three minutes.
- **It makes succession in place.** 85–90% of the new residents form within half a metre of a
  weathering contour: old and new in the same place, as in the case above.
- **It does not make the world self-sustaining.** Every hour-long variant runs down within the hour.
  The 60 s and 400 s runs (30 minutes only) were declining the same way: 2 and 4 alive at 1800 s.
  - Matter does not leave: almost all residue stays within the colonies' reach.
  - It ends as a thin spread under the start threshold. The best footprint per colony is mostly
    0.07–0.10 against `start` 0.1.
  - Each release spreads its films; each cycle concentrates less than it spreads; nothing gathers the
    thin spread again.
- **Weathering to 50% is too little.** The 50% remnant already locked most of the matter; returning
  only the part above it barely helps.

**For a decision, not implemented:**
1. Adopt weathering (15% remnant, 150 s) as a rule. It is small, conserves matter, and its main
   visible effect is succession in place, which is also what the cycle prototype is about.
2. If the world should stay alive indefinitely, it needs a slow process that gathers the thin spread,
   since only concentration is missing. Two candidates, each a change to the ecology:
   - the record's own sediment rules acting slowly on the live residue, so it collects in hollows;
   - the shared tissue (`conduit`), already in the code but off in the Habitat.

## Checked

- **Simulation unchanged** in M4M and with `weather` off: 592 events, hash 669215851, headless and in
  the page. The ledger holds in every run, weathering included.
- **The case** reproduces with `?at=128` to `?at=140` and the debug panel. Its numbers match the
  previous diagnosis.
- **Performance.** M4M near colony 4: median frame 8.4 ms in both presentations; 95th percentile 9.2
  ms as M4C, 10.2 ms revised (measured just after switching).
- **Lint:** no new warnings.
- **Hot reloads during development** twice left the page without its diagnostics (React's dev-only
  performance logging, out of memory, as noted in Study 30). A fresh load was clean each time.
- **Not examined:**
  - another cycle than colony 4's;
  - 04C′ in the revised presentation during a real nearby settle;
  - the veil fix for a large, old puff (only the strongest puff at one moment);
  - weathering seen in the Habitat. It was only measured unrendered; `?weather` shows it but was not
    reviewed visually.

## Next, for review

1. **Is the near range enough?** At walking height the material cycle reads up close and in posture.
   The ground carries little past 10 m, and nothing at landscape scale. Adding something with height
   for it is the main judgement.
2. **The drift stage** is the least visible. This case's films travel less than a metre through their
   own resident.
3. **04C′'s interpretation** without a pathway: in place, or none.
4. **Longevity:** whether to adopt weathering, and whether to go on to a gathering process.
