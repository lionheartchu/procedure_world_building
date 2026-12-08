# 85. The farewell in ecological time (C04)

> **Status: implemented, awaiting review (2026-12-03).** Doc 84's visual study was approved; this is its live
> implementation, checked in context on three natural endings. That approval is not validation of this
> implementation.

*2026-12-03 · Phase II, C04, research branch, ahab12 only. The approved farewell (glacial violet on doc 82's quiet
motion) now plays for every resident that ends. Its stages are driven by the simulation, with no study clock. W2 is
unchanged (the remnant at eight lifespans). ahab9, ahab11 and the release are unchanged. This work is uncommitted.*

![The live farewell on three residents, close, from their end events to two hours later](images/c04l-live-farewell-board.jpg)

## How the world phases it

Each stage is derived from the resident's own end event and its own matter. Doc 82's phase φ (0–3.6) is now set by
these.

| φ | Stage | Driven by |
|---|---|---|
| 0 → 1 | weakening | the first 25 s after its end event |
| 1 → 2 | surrender | the next 120 s |
| 2 → 3 | dissolution | its labile matter leaving: the share gone, from 45 % to 97 %, counted from where it stood when surrender finished |
| 3 → 3.6 | the last pulse, then rest | 90 s after dissolution completes: one pulse of the residue where it lay, then rest |
| rest | its trace | its remnant's share (0.5 · √share): it fades as W2 weathers the remnant over hours |

**Details:**
- **Residents first seen after their surrender would have finished** (for example, arriving with `?at=`) start where
  their matter stands. No farewell or pulse is replayed.
- **Pulses:** up to four play at once (residue slots). A fifth simultaneous ending gets no pulse.
- **To compare:** `?farewell=0` draws endings as before. The single-resident study views (`?weatherLook=…`) are
  unchanged and use the visual study clock when `window.__weatherLook.clock` is set.

## What the check showed

Seed 0, arriving at 35:28. Residents 5:3, 12:2 and 3:4 end naturally at 35:39, 35:41 and 35:55. The world was stepped
and held for each still.

- **Weakening and surrender read clearly** at the close camera. At about +20 s its light is withdrawing; by +90 s it is
  bowed and translucent.
- **Dissolution follows the real labile loss, and it is quick:**
  - 5:3 and 3:4 are gone by +5 min;
  - 12:2 is still dissolving at +5 min;
  - by +10 min about 1 % of the labile matter is left.
  - The pace differs by resident, because each holds a different labile share when it dies.
- **The last pulse (about +10 min) is not evident in stills.** It lights only residue already there, and it is small.
- **Its trace persists over ecological time, faintly.** The remnant still holds 87 % at +44 min and 69 % at +2 h. 12:2's
  trace is visible at +44 min, but only close.
- **The world goes on around it:**
  - by +2 h a newborn stands at 12:2's place (renewal);
  - a ground skin has grown near 5:3.

## Limitations

- **Coverage:** one seed, three residents, close stills. No recording in motion, and no walk past endings at visitor
  distance.
- **Within a normal visit,** the visible farewell lasts from about 2.5 min (weakening and surrender) to about 10 min
  (dissolution, the pulse). A visitor nearby then sees it; arriving later, only the faint trace is left.
- **The pulse** is not confirmed visible in this check.
- **Not measured:**
  - many simultaneous endings;
  - the cost of many farewells at once;
  - ahab9 and ahab11, which are unchanged by design and were not re-rendered.

## Files

- **Code (uncommitted):**
  - `react-app/src/components/LifecycleLayer.jsx`: `liveFarewellPhase`, the farewell for every ending resident, and its
    held trace;
  - `react-app/src/lib/residuePatch.js`: `setResiduePulse`, four pulse slots;
  - `react-app/src/lib/habitat.js`: `SPACES.ahab12.farewell`;
  - `react-app/src/Habitat.jsx` and `components/ScatterLayers.jsx`: passing it through, and `?farewell=0`.
- **To view:** `/habitat/ahab12?at=2128`. Residents 5:3, 12:2 and 3:4 end within the first half minute.
- **Images:** `images/c04l-live-farewell-board.jpg`.
- **Capture:** `research/c04/capture/study81-83/farewell.mjs`, mode `live` (`AT=2128`, `TIMES=…`).
