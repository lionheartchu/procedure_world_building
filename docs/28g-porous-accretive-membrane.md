# 28G · Porous Accretive Membrane (04C)

*04 as one continuous porous membrane, grown from below and outward: the
original 04's language, 04B's growth and a little of 04A.*

> **Status, 15 November 2026: first pass, for visual review.** Local; not
> committed or deployed. M3S, M3T, M3U and every earlier study are
> unchanged.

| | |
|---|---|
| **Study** | `/study/28g` (`?seed=`): 28B's 04, 04A, 04B and 04C on the two-by-two board. **Version** switches to 28F |
| **Habitat preview** | `/habitat/m3v`: 04C at three old colonies' heaps (colonies 9, 10 and 12), at 1.2× its study size. The **04** toggle switches to 28B's 04, 04A or 04B |
| **Grammar** | `lib/morphologyMembrane.js` (on 28F's helpers, exported unchanged from `lib/morphologyCellular.js`) |
| **References** | the original 04; Chiharu Shiota; Ernesto Neto, *Navedenga*; Ruth Asawa, *Continuous Form within a Form* ([references](references/README.md)) |

![28B's 04, 04A / 04B, 04C at seed 28, three-quarter, in Material](images/28g-four.jpg)

![The board at seed 28: Material, Clay, Silhouette](images/28g-board.jpg)

![04C at seeds 28, 7 and 101 (rows): near, three-quarter, side and top, in Clay](images/28g-seeds-clay.jpg)

![04C at seeds 28, 7 and 101: Material and Silhouette, three-quarter](images/28g-seeds-material.jpg)

![In the Habitat (M3V), 28B's 04 left and 04C right: from the ground, medium height, the arrival (about 14 m) and above](images/28g-habitat.jpg)

## What it takes from each, and what is new

**Taken from the earlier constructions:**

| Source | What its construction is | What 04C keeps |
|---|---|---|
| **28B's 04** | One implicit field: hood-shells fused (smooth min), openings subtracted with rolled rims, meshed as one membrane by surface nets | The language and the pipeline: one field, one shell, rolled openings |
| **04B** | Chambers formed at the ground lift the ones above. Each chamber its own shell, with thin square-edged webs grafted on | The growth rule only. Its webs read as fins and its chambers as bubbles |
| **04A** | Chambers in one skin, parted inside by walls | One idea only: two closed swellings, walled off from the rest |

**New:**
- **Webs as tissue:**
  - Broad: wider than the bodies they join, a flattened ellipse across.
  - Drawn in at the middle (tension), thinner where stretched, and smoothly
    filleted into both bodies (saddles).
  - Long webs arch up off the ground at a steeper angle (vaults and
    sails, space beneath them); short ones sag.
- **One hollow tissue:** bodies and webs are united first and shelled
  once, so the whole thing is one continuous hollow membrane, not shells
  joined together.
- **Growth from below with the older yielding:** a body formed at the
  ground lifts what it presses into. Between two older bodies the older
  moves more, so each layer lifts the stack above it. What rests on
  another grips it, so the stack stands.
- **Openings by age and stretch:**
  - Every open body has one large opening (a hood, as 28B's cells), plus
    smaller ones, more and larger the younger it is.
  - Long webs open in pores drawn out along their stretch.

## Growth

1. **An old core:** one body.
2. **The first 45%:** formed at the ground under it, each lifting the stack
   above. A dense, higher, older area.
3. **The rest:** formed at the ground further out along one direction,
   spaced wider the younger they are (1.1× to 2.7× their radii). Extended.
4. **Joins:** each body is joined by a web to its nearest elder, and half
   the time to a second as well, so the network closes into loops.
5. **Chambers:** two mid-sized old bodies swell shut.
6. **Openings:** by age and stretch; then the whole is shelled and opened.

Seeded throughout; 15–20 bodies, 26–29 webs, 40–55 openings.

## Passes during this study

| Pass | What was wrong | Change |
|---|---|---|
| **1** | The old core was three smooth closed eggs; webs short; about 1.1 m high | — |
| **2** | 04B's lift moved the smaller of two bodies, so the core never rose; the bodies also slid apart | Its own lift (the older yields), with friction |
| **3** | The old core stayed closed bulbs | Every open body gets a large hood opening; smaller chambers; a denser core of smaller bodies |
| **4** | Pinholes where webs thinned below the mesh | Webs thin less |
| **5** | Flat: the network lay on the ground as a band | Long webs arch up and stand steeper |
| **6** | Webs as wide as the bodies read as ribbons | Webs wider than the bodies |
| **7** | In the Habitat, white froth | The ground's light damped in its folds (`dense`, as 28F's core has, without its glow); 1.2× |

## Assessment

**What works:**
- **Topology:** it is one connected membrane. The webs read as broad,
  stretched tissue, and the network closes into loops round open space.
- **Silhouette:** it is the only one of the four with holes through its
  silhouette.
- **Not a collection of chambers:** it reads clearly differently from 04A
  and 04B, not as bubbles or foam.
- **Direction:** the growth reads from the side and from above, a denser,
  higher old end extending into a wider, more porous young network.
- **Seeds:** all three keep this character.
- **Materials:** understated. No core glow, and the openness shows the
  structure.

**Not yet:**
- **Not at exploration distance.** From eye height, at the 14 m arrival
  view, it is low (about 1–1.3 m at 1.2×). It sits behind colony 12's
  anchor and reads as a translucent ridge.
  - The network and its direction read from above, from medium height and
    close by, but not from a normal walking distance.
  - That is the brief's main test, and it is not met yet.
- **Height varies by seed:** at seed 7 it is flatter than at 28.
- **Close up:** a few small pinholes remain where webs are thinnest.

**Next, by structure, not glow:**
- Lift the old core and some webs much higher: suspended loops and
  vaults a visitor could see through and under, after Asawa.
- Fewer, larger openings at the young front, so the porosity reads at a
  distance.
- Stand it where it can be seen, on its colony's open side or the shore
  rather than behind the anchor. This is a placement rule; nothing in the
  simulation changes.

## Checked

- **Seeds 28, 7 and 101:** no NaN. About 5–6 s a colony (node) and
  120–150k triangles.
- **In the Habitat:** 04C is built on a 4.2 cm mesh at 1.2×. The other
  04s are as in M3U.
- **Lint and build:** no new warnings; the build passes.
- **Unchanged:**
  - **28F's 04A and 04B:** `morphologyCellular.js` only gained exports.
    04C has its own lift.
  - **M3U:** its toggle still lists 28B, 04A and 04B, its own variants.
  - **The `dense` flag:** a new opt-in define. The `CORE` define compiles
    the same.
- **Not checked:**
  - Frame time in M3V.
  - Walking into 04C.
  - M3U looked at again.
