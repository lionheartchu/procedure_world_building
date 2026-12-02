# 33 · Pockets: composition and tonal range

*One pass on the Habitat's spatial composition and perceptual clarity. Colonies are gathered into pockets
with quiet ground between, a first view is composed, and the tonal range is deepened. Lifecycle and Core
are untouched.*

> **Status, 17 November 2026: composition pass, for review.** Local; not committed or deployed. M4M and
> every earlier space are unchanged.

| | |
|---|---|
| **M5** | `/habitat/m5`: M4M's world, rules and presentation, with ten colonies moved into five pockets (`pockets`), a new arrival (`arriveAt`) and a deeper look (`open5`) |
| **Compare** | `/habitat/m4m?look=open5` (the old composition, new tone), `/habitat/m5?look=open3e` (new composition, old tone) |
| **Code** | `lib/habitatPockets.js` (`gatherPockets`); `SPACES.m5` and `LOOKS.open5` in `lib/habitat.js`; one step in `Habitat.jsx` before the space is composed |

## What was diffuse

D's colonies are placed by the scatter's rule, where the record gathered matter. They came to lie about
evenly over the 48 m slab:
- groups of two or three, 20–27 m apart;
- the arrival's nearest colony 7 m off, the next group 22 m, softened by haze;
- half the first view empty ground.

![M4M's first view (top); M5's, in the old tone (middle) and in its own (bottom)](images/33-first.jpg)

## 1 · The composition

**Pockets.** Ten of the thirteen colonies are moved, each as a whole: its membranes, strands, plates,
beads and heap, everything placed for it. Each is set down so every point keeps its height over the
ground, and nudged (at most 2.25 m here) onto land, clear of streams and of the colonies already standing.

![The world from above: grey, where colonies were; coloured, the pockets; white and yellow, M4M's and M5's arrivals](images/33-map.png)

| pocket | colonies | what it holds |
|---|---|---|
| **A**, the first | 4 (whorl) and 5 where they were; 7 brought from the far east | three in a row along the peninsula, with 02's foot |
| **B**, north-east | 8, 0 (whorl), 6, each 2–3 m in toward A | a whorl and two, across the shallows from A |
| **C**, west | 1 (whorl), 2, 3, a little closer together and toward A | a whorl and two, across a narrow shallow from A |
| **N**, north | 9 (04C′) brought down beside 12 (04C′) | the two arches together, over the shallows' far side |
| **D**, south-east | 11, 10 (04C′), in toward the middle | the far pocket |

- **Distances.** Pockets are now 10–15 m apart (A–B 10, A–C 13, A–D 13.5, A–N 14.5), where groups were
  20–27 m apart.
- **Quiet ground.** The central shallows, the north-west and the southern band are left open, and so is
  the far ring.
- **Forms.** Whorls, 02 and 04C′ are chosen by their own rules from the moved colonies. They fell to the
  same colonies as before: whorls at 0, 1, 4; 02 from 3 to 4 and from 5 to 8; 04C′ at 9, 10, 12.
- **Routes.** The two 02s now run C → A → B: from each pocket, the next one's direction.

**Arrival.** The arrival was chosen by a search over the whole slab, scored on:
- a pocket-A colony 3.5–6.5 m ahead;
- others of A behind it;
- other pockets beyond;
- 02 and 04C′ in view.

The best spots were then compared by eye. The chosen one is on A's west shore, at the shallows' edge:
- 4's whorl stands about 4 m ahead, its residents and ground skin in the foreground;
- 5 and 7 stand beyond it along the pocket;
- B lies across the shallows to the left, D far off to the right.

**Walking.** All views are at walking height (eye 0.5), in M5:
- from A toward B, 02's arch frames B;
- toward the north, N's two arches stand on the horizon;
- toward D, the open shallows with D small and far;
- from C, A is across the water.

![From A toward B; toward N; toward D; at 7 in its new place; from C toward A](images/33-walk.jpg)

## 2 · The tonal range (`open5`)

M3E's look (`open3e`) had its range compressed near the top: sky and haze at 0.78–0.86 lightness, the
membranes at about 0.9, the ground's middle at 0.6–0.7. M5 keeps every hue and lowers the field:
- **Sky, background and haze:** about 0.08–0.09 lower in lightness, the zenith 0.07, the glow a
  little.
- **The ground's ramp:** 0.05–0.07 lower; its ambient light and the water with it.
- **Haze density:** 0.019 → 0.016, so the next pocket keeps its edges; the air's low haze thinner (0.35
  → 0.25).
- **Membranes, films, accents and the cue:** untouched.

**Measured on the first view, M5 old tone → new tone** (relative luminance, 0–1):

| | old tone | new tone |
|---|---|---|
| sky band, mean | 0.67 | 0.57 |
| middle band, mean | 0.72 | 0.66 |
| ground band, mean | 0.54 | 0.49 |
| brightest membranes (middle band, 95th percentile) | 0.85 | 0.81 |
| **brightest membranes over the sky** | **0.18** | **0.25** |

So the scene is about 8–15% darker on average, and the brightest membranes stand about 40% further
above the sky. Hues are unchanged (246–257°). By eye it is still a pale, airy violet, a step deeper.

## Checked

- **Composition.** Every move was placed: nothing kept back, ten moves, nudged 0–2.25 m. The moved
  colonies sit on the ground, as at 7, shown above.
- **Simulation.** It runs with the moved colonies: 13 lifecycles, ledgers hold.
  - Its rules are unchanged, but its events differ: colonies stand elsewhere, and their ages were run
    from there.
  - **It winds down a little faster than M4M:** 15 alive at arrival, 2 at five minutes, 0 at ten,
    against M4M's 17, 4 and 1. That is 5 new residents in ten minutes against about 9.
  - Cross-colony responses are as rare as before: 3 of 16.
  - The decline itself (Studies 30–32) is unchanged and is for the lifecycle phase.
- **Performance.** Median frame at the arrival 9.9 ms (95th percentile 12.5), with more forms in the
  first view. M4M measured 8.4 ms near colony 4.
- **Lint and build:** no new warnings.
- **Not examined:**
  - the deeper tone on the Core and 04C′ close up;
  - a full walk of every pocket;
  - the ground's own record, which stays where the history laid it. The colonies' old places keep a
    faint trace, and the new places have none under their skins. Not looked at closely.

## Still open, for the lifecycle and Core phase

1. **The world still stops within minutes,** a little sooner here. Pockets make activity easier to find
   but cannot supply it; the cycle needs to keep going (Study 32's weathering, and a gathering process).
2. **Pockets do not yet share an ecology.** The commons' cue now crosses 10–15 m between pockets, but
   responses across colonies stay rare, so pockets are still mostly neighbours, not a network.
3. **02 is the strongest pull** between pockets, and is a fixed form; what moves between pockets (matter,
   cue) is still hard to see beyond 10 m (Study 32).
4. **The Core** and 04C′'s response to nearby events (Study 32) are untouched.
5. **Terrain** was not used to guide movement; only placement and the arrival were.
