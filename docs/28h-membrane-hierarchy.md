# 28H · Membrane Hierarchy (04C′)

*28G's 04C refined, not rebuilt: fewer and larger parts in three tiers, and
the high-frequency overlap reduced.*

> **Status, 15 November 2026: an isolated iteration, for visual review.**
> Local; not committed or deployed. 28G's 04C and every earlier study, M3S
> and the other Habitat previews are unchanged.

| | |
|---|---|
| **Study** | `/study/28h` (`?seed=`): 28B's 04, 28G's 04C and 04C′. **Version** switches to 28G |
| **Habitat preview** | `/habitat/m3w`: 04C′ at the three old colonies' heaps (colonies 9, 10 and 12), at its own size. The **04** toggle switches to 04C and 28B's 04 |
| **Grammar** | `spanBody` and `SPAN` in `lib/morphologyMembrane.js` |

![28B's 04, 28G's 04C and 04C′ at seed 28, in Material](images/28h-three.jpg)

![The board at seed 28: Material, Clay, Silhouette](images/28h-board.jpg)

![04C′ at seeds 28, 7 and 101 (rows): near, three-quarter, side, top, in Clay](images/28h-seeds-clay.jpg)

![04C′ at seeds 28, 7 and 101: Material three-quarter, Material side, Silhouette](images/28h-seeds-material.jpg)

![In the Habitat (M3W), columns 04, 04C and 04C′ at colony 12's place. Rows: eye level at about 5, 10, 14 (the arrival) and 16 m; medium height; above](images/28h-habitat.jpg)

## From 04C to 04C′

| | 04C (28G) | 04C′ |
|---|---|---|
| **Bodies** | 15–20 | 9–10 |
| **Webs** | 26–29, about equal | 8–9 low, plus 1–2 dominant spans |
| **Openings** | 40–55, small ones everywhere | 9–11: generous ones in the young growth, a few small ones in the core, at most one window in a span |
| **Height** | about 1 m, a low band | spans crest at 1.9–2.5 m; the young growth near the ground |

### The three tiers

1. **The old core.** A founder and 3–4 bodies formed under it, lifting it
   (28G's rule: the older yields).
   - Its bodies are fused broadly into one smooth continuous mass, not
     separate eggs.
   - One body swells shut as a chamber; the others open little.
2. **The dominant spans.** One broad membrane from the core's highest body
   to the furthest young body; often (about 65% of seeds) a second, to the
   furthest young body on the other side.
   - **Asymmetric:** each arches high, its crest nearer the core (30–42% of
     the way), so it rises steeply from the core and runs long down to the
     young growth.
   - **Leaning and twisting:** it leans (25–50°) and twists along its
     length, so its surface reads from several sides. It fans wider toward
     the young end, its edges in broad lobes, its section cupped a little.
   - **Smooth:** at most one large window.
   - **The second span differs:** it rises from another core body, is
     lower (65–80% of the first) and narrower, so the two never stand as a
     pair.
3. **Transitional growth.** 4–6 young bodies at the ground, further out
   and wider apart the younger they are, to alternate sides.
   - Each is joined to its nearest elder by a short, broad, low web with no
     openings.
   - Each young body has one or two generous openings.

It is all still one solid shelled once, as 04C is: one continuous tissue.

## Geometry versus rendering

- **Geometry:**
  - Fewer, larger parts, and no small holes or redundant webs.
  - **Webs and spans are bands of even thickness with rounded edges.**
    04C's ellipse cross-section thinned its edges below the mesh, and that
    showed as serrated edges and pinholes.
  - **Spans are built along their true centre line**, a sampled curve with
    a cross-section at each point. Measured across the straight line
    between their ends, as the webs are, a steeply climbing span came out
    holed in steps.
- **Rendering:**
  - Much of the "bright internal edges" was a transparency effect, not
    geometry: a hollow membrane shows four surfaces, and the inner faces'
    grazing edges lit up through the outer ones.
  - **The inner face is drawn at 45% opacity** (`cellFilm`'s new opt-in
    `faceOf`, `innerAlpha`), and opening rims are lit less (`rimEdge`).
    Nothing was made brighter.

## Robustness: seeds 28, 7 and 101

| | 28 | 7 | 101 |
|---|---|---|---|
| **Spans** | 2, splaying from the core | 2, crossing at different heights | 1 |
| **Crest** | 2.35 m | 2.48 m | 1.92 m |
| **Silhouette** | a fanned vault over a low network | two spans crossing at different heights (from one side they still read as an A) | a vault from a compact core; the least distinctive silhouette |
| **Network from above** | the spans radiate from one core over a connected low network | as 28 | as 28 |

At every seed:
- **Height:** from the ground up to the crest.
- **Old core to young growth:** reads through the span that joins them.

All of this comes from the rules; nothing is placed for one seed.

## In the Habitat (M3W)

- **At eye level** (rows 1–4): the span is what reads.
  - At 10–16 m, 04C′ is a translucent membrane vault standing above the
    ground line, beside the colony anchors and as high as them.
  - Quieter than they are: it is distinct, not dominant.
  - At the 14 m arrival view it shows faintly behind colony 12's anchor.
- **Compared:** 04C at the same places is a low froth, and 28B's 04 a pale
  pillow.
- **What eye level does not show:** the low core and young network sink
  into the terrain at distance, so there the core-to-growth relation reads
  mainly through the span. From medium height and above, all of it shows.
- **The material language:** the same quieter cellular film as 28F and
  28G's previews (`dense`, no core glow). The colonies' simulation and
  lifecycles are M3S's.

## Checked

- **04C′, seeds 28, 7 and 101:** no NaN. 8–12 s a colony at the study's 3 cm
  mesh (node), 160–250k triangles. Slow, from the larger volume the spans
  open.
- **28G's 04C:** unchanged at the same seeds (bodies, webs, openings,
  triangles and bounds identical).
- **Lint and build:** no new warnings; the build passes.
- **Not checked:**
  - Frame time in M3W.
  - Walking into or under a span.
  - M3V looked at again.

## For review

- **The spans:** they still read somewhat as broad bands. Next might be
  more width variation along them, or a span that parts into two lobes
  toward its end.
- **Seed 7:** its two spans still read as an A from one side.
- **Seed 101:** its single-span silhouette is the plainest.
- **Speed:** generation is slow. (Since Study 28I the Habitat's previews grow
  in the grow worker, so the M3W toggle no longer blocks; each form appears
  as it is grown.)
