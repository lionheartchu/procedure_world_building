# 31 · Ecological legibility, the airborne cue, G5's material, and the slowdown

*After review of M4L. M4C makes the commons' cue visible in the air where it actually is. It gives 02
(G5) a structurally differentiated density, and makes residents' gathering of the cue a little more
legible. It also diagnoses why the world's residents stop regenerating.*

> **Status, 16 November 2026: prototype and diagnosis, for review.** Local; not committed or deployed.
> M4, M4L and every earlier checkpoint are unchanged, apart from one layout fix (the 02 and 04 toggle
> rows no longer overlap). The simulation is not changed.

| | |
|---|---|
| **M4C** | `/habitat/m4c`: M4L with `cueVeil`, `cueLegible` and `grown02Look: 'legible'` |
| **Verification overlay** | `?cuedebug`, or `window.__cueDebug = true`. Apart from what a visitor sees. |
| **Simulation** | unchanged. M3T's, M4L's and M4C's event records to 40 s after arrival are identical (592 events, the same hash); every ledger equals its initial total |

## 1 · What a visitor can perceive now

**The airborne cue (the commons, `lib/morph.js`).**
- **What it is.** A release breathes a puff into the air: strength = the film's matter, radius 0.45 m.
  The air's waves carry it at 0.9 of their speed, 0.5 m above the floor. As it spreads its radius grows
  with √age and its strength falls with the square of its radius, fading over 70 s.
- **How long it lasts.** A typical puff holds about 0.04 at release, 0.005 after 10 s and 0.002 after
  30 s.
- **Who reads it.** Residents gather it every 0.5 s. A full resident that has stood 20 s and gathered
  past 0.004 lets go early (`respond`). One still taking up matter turns toward the release instead.

**Why its propagation is practically invisible.** The cue field is never drawn. M2's `AirWisps`
(`cueAir: 'wisps'`) draws only fine grains:
- they come from at most 7 release points, moved to recent release sites;
- they take the cue's tint as they pass through it;
- they fade near their release ("no source is ever visible") and with distance;
- they are composited at half resolution under a brightness ceiling.

At 10–20 m those grains are a sparse trickle of sub-pixel points, tinted close to the ambient lilac.
What a visitor might follow (the puff itself, a few metres wide and drifting) has no form of its own.

**Airborne cue against 28J's tissue transmission:**

| | Airborne cue | 28J's transmission |
|---|---|---|
| **What it is** | a signal in the air, simulated: the commons | a display of matter crossing into a form, read from the logs |
| **How it travels** | with the air, downwind, at the air's speed | through 04C′'s tissue, along its paths: in from the young body nearest a settling film, to the core, out again |
| **Where it is** | anywhere | inside one form |
| **What it does** | it is the cause of residents' early letting go (the commons' one new rule) | it is a consequence, shown, of a settle or a form nearby. Nothing in the simulation reads it |

One is a world-scale signal; the other is a local reading of an exchange.

## 2 · Cross-colony events: what the simulation actually produces

The brief's sequence (a colony releases, the air carries the cue, another colony receives it and
perhaps responds) was measured, not assumed.

**Responses are almost all within a colony.** Over about 1,300 s of the world (the 900 s run before
arrival, then 400 s):
- 16 residents let go at the cue, 2 of them after arrival;
- 14 of the 16 were set off by a neighbour in the same colony, 0.5–2 m away;
- only 2 crossed between colonies (1→2 and 10→11, each about 4 m apart), both before arrival.

A visitor will almost never see a cross-colony response.

**Reception does cross colonies, but weakly.** Between 190 and 320 s, puffs from one colony passed
over another's ground 54 times. The strongest was colony 5's puff over colony 4, reaching 0.0014 about
31 s after its release. Living residents of another colony received at most 0.00003: few are alive by
then, and the cue rarely passes where they stand.

So the honest cross-colony event is a breath leaving one colony and drifting over open ground (often
through 02) to another, there being little to receive it. A response at the other end is real but rare.

## 3 · The prototype (M4C)

### The cue in the air (`cueVeil`, `CueVeil` in `Habitat.jsx`)

Each puff the commons holds (`now()`: position, radius, strength, age) is drawn as seven soft, pale
veils:
- placed within it, turning slowly, 0.2–1.3 m above its floor;
- each as wide as the puff, and as strong as its cue on a log scale (0.0012–0.012, at most 0.14
  opacity each);
- fading in over 1.5 s;
- drawn with the scene's depth and fog;
- a puff weaker than what a resident's gathering registers does not show.

What a visitor sees:
- a release appears as a small, brighter breath at the colony;
- over a few tens of seconds it widens, pales and drifts downwind;
- it fades before it reaches far.

It is temporary, and it is never there without real cue.

### The receiver (`cueLegible`, `LifecycleLayer`)

A resident's existing cool stain (from its gathered `dose`) is a little stronger. While its dose is
rising (it is gathering now), it is stronger still. When it lets go at the cue (`respondedAt`), it
flashes a little more, fading over 5 s. All of this is read from the resident.

### The source

A release's existing thin-film colours (M3S's `passage`), and the veil's birth at that place.

### Verification overlay (`CueDebug`, not visitor-facing)

- each puff as a ring on the ground (its radius, brighter as it is stronger);
- each release in the last minute as a post;
- each response as a line to the release that gave it most (`responses[].from`).

### The event, at three distances

The world is deterministic, so the same moments were captured in M4L and M4C. Calm is at world time
140 s (cue at colonies 5 and 4 at most 0.0007). The event is at 162 s:
- colonies 5 and 4 have just released;
- the cue at colony 5 peaks at 0.0019 at 156 s;
- the cue at colony 4 rises to 0.0065 by 180 s, most of it colony 4's own, with colony 5's reaching it
  at about 0.0014.

![10 m: M4L (top), M4C (middle), M4C's verification overlay (bottom); calm (left), event (right)](images/31-cue-10m.jpg)

![20 m, raised 4 m: the same](images/31-cue-20m.jpg)

![5 m: M4L (top), M4C (bottom); calm, event](images/31-cue-5m.jpg)

![M4C through the event: 10 m (top) and 5 m (bottom), at 155, 170, 183 and 214 s](images/31-event-sequence.jpg)

**What it shows:**
- **10–20 m:** in M4L, calm and event are indistinguishable. In M4C a soft, pale lilac mist lies
  between the two colonies during the event and is gone in calm. It can draw the eye without becoming
  a spectacle. It does not glow, nothing points, and it is never continuous.
- **5 m:** a low lilac mist among the residents at the release, thinning as it drifts.
- **The receiver's response** was not seen in these captures: by 160–180 s colony 4 has few living
  residents. The stain change is designed but unverified in a real response.
- **Landscape scale:** the veil shows at 20 m. Beyond about 30 m, fog takes it.

## 4 · G5's material

**Why it disappears** (traced through the film shader):
- **Opacity.** A film's opacity is its density (`aLook.z`) × (0.45 face-on … 1.2 at grazing). G5's
  densities are 0.12–0.3, so face-on it is about 0.06–0.13: nearly clear.
- **Its look.** 02's look (`GROWN02.look`) has gain 1.0 and edge 0.18, where the residents' film has
  1.5 and 0.3: set in 28K for B and D, and kept.
- **Contrast against the sky.** The film's colour is the pale lavender tint lit by the sky's ambient,
  close to the sky behind it. Backlit, its body vanishes into it.
- **Not the cause:**
  - fog (exp² 0.026: 14% at 15 m);
  - backfaces (double-sided, normals flipped);
  - sorting (one mesh, no depth written; at these opacities order barely matters).

**What M4C does** (`GROWN02.legible`, film option `structure`):
- G5 gets the residents' light (gain 1.3, edge 0.26, specular 0.1).
- **Structurally differentiated density.** Where its own density is high, it is fuller: up to +0.2
  opacity, and holding a little light. That is its joins and gathered connections, tension
  transitions and foot (`aLook.z` 0.17–0.3).
- Its broad free surfaces (0.12) and its free edges (lower still) are unchanged: delicate.
- No change to its geometry or palette.

![10 and 15 m: M4L (left), M4C (right). The first 02 from its side at 10 m, the other at 15 m; the second 02 from its side at 10 m](images/31-g5-10-15m.jpg)

![The first 02 from its side at 5, 10, 15 m, and from its other side and foot: M4L (rows 1, 3), M4C (rows 2, 4)](images/31-g5-directions.jpg)

**At 10 m** its body now reads as a filled, pale volume, its structure within it, still clear.
At 15 m and backlit the gain is smaller. Pushing further would start to make it opaque or white; that
is a judgement for review.

## 5 · The slowdown: diagnosis

Residents alive since arrival: 17 → 10 (120 s) → 5 (240 s) → 1 (360 s), and 1 at 450 and 600 s.

**Where the matter is.** None is lost (`out` 0 throughout):

| World time (s) | Bodies | Residue | Of which within colonies' reach | Contours |
|---|---|---|---|---|
| 16 | 3.47 | 2.51 | 2.43 | 3.31 |
| 120 | 2.01 | 3.33 | 3.23 | 4.14 |
| 241 | 1.02 | 3.80 | 3.65 | 4.59 |
| 600 | 0.19 | 4.27 | | 5.02 |

**What a new resident needs** (`lookAt`):
- 0.1 of residue within its 0.6 m footprint, within its colony's radius + 1.2 m;
- the place has lain 22 s since anything arrived;
- ground the membrane rules accept;
- clear of others;
- fewer than 4 standing in the colony, and none forming.

**What the ground offers.** At 450 s, at full search resolution, 10 places in the whole world reach
0.1. All are at colony 10, at the world's edge (outside the allowed bounds) and not clear: none can
form. Each colony's best footprint holds 0.066–0.118, and its mean 0.001–0.007, against 0.1 needed.
Yet each colony's reach holds 0.07–0.53 of residue in all, enough for several residents if gathered.

**Why it fails:**
1. **Dispersal without re-gathering.** Films settle spread over the colonies' ground. A fresh deposit
   settles once by the sediment rule. Nothing gathers residue again once it lies, so it is thin
   everywhere, just under the threshold.
2. **Matter locked in contours.** An ended resident keeps half its contour as a permanent trace
   (`keeps` 0.5): 0.15–0.42 per colony, about a third of all matter. Contours do not count toward the
   start threshold. Their spare half is taken only by a resident already forming on them.
3. **One-way flow.** Bodies shed 60% as films, which disperse; the rest becomes contour. Each
   generation replaces fewer than itself.

**Which it is.** It is not a quiet phase: nothing it waits for (rest, room) is binding. It is a
genuine collapse into an effectively inactive state. With almost no residents, nothing releases, so
there is no cue and no films; the ground no longer changes, so nothing new qualifies. It is absorbing.
From then on the visitor meets only air, residue and contours.

### Recommendations (not implemented)

1. **Old contours weather back into the ground they lie on.** This is the most minimal fix.
   - An ended resident's contour returns its matter, slowly, trace included, apart from a small visible
     remnant, to the residue under its own footprint. For example, half over three to five minutes.
   - It re-concentrates matter exactly where a resident stood, so the start threshold is met there
     again. New residents rise from the remains of old ones, after a delay set by the weathering rate.
   - No spawning; no change to any threshold; local; the ledger is unchanged. Its rhythm is ecological:
     succession on remains.
2. **The shared tissue (`conduit`), already in `lib/lifecycle.js`, turned on in the Habitat.**
   - Contours and residue sink into a tissue that carries matter along its paths to colonies with
     room. There it gathers in pockets, which count toward forming.
   - It addresses dispersal across the whole world, and adds a slow cross-colony process a visitor
     could perceive.
   - It is a larger change: compute, display, and tuning in the multi-colony Habitat.
3. **Not recommended:** lowering the start threshold or widening the footprint. That makes many tiny
   residents rather than a cycle, and the dispersal remains.

Either 1 or 2 should also make cross-colony reception and response more frequent, because there will
be living receivers. Today's near-absence of responses follows partly from the collapse.

## Checked

- **Simulation unchanged:** identical event records (592, same hash) and conserved ledgers in M3T,
  M4L and M4C.
- **Performance:** M4C at 10 m, median frame 8.3 ms, 95th percentile 9.0 ms.
- **Lint and build:** no new warnings in the files touched. The veil and overlay write their buffers
  in module functions, as `setAccumulation` does.
- **Not examined:**
  - the receiver's flash in a real response (none happened in view);
  - the veil over water and at night looks;
  - many puffs at once beyond the 48-puff cap (early in the world about 90 puffs are alive, mostly
    weak; the strongest 48 show).
