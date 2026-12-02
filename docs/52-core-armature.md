# 52. C01 revised: the Core as a distributed armature (spatial study)

*2026-11-29 · a SPECULATIVE historical formation, for design review. Route: `/habitat/c01arm`, which is `/habitat/b03final` plus the armature. Nothing in the simulation makes it or reads it; B03 and every accepted system are unchanged.*

**The first three studies are archived** (doc 51, routes kept):
- A, exposed strata, read as imported terrain;
- B, the sanctuary, as an enclosure built round the colonies;
- C, the accretion field, as thick purple terraces.

Their geometry is not reused.

**Code:**
- `lib/armature.js`: the grammar, built from the actual Habitat at load, in about 0.1 s.
- `lib/armatureMaterial.js`.
- `hooks/useArmature.js`.
- `components/Armature.jsx`.
- The space field is `coreArmature`.

## 1. References (`references/core-armature/`, with notes)

| Reference | Taken | Not taken |
|---|---|---|
| Chihuly, *Glasshouse* | an elongated overhead composition, with sky around it | its flowers and colour |
| Fornes, *Form of Wander* | several ground origins; branching and recombining overhead; a silhouette from afar, an interior beneath | its panels and construction |
| Beesley, *Grove* and *Meander* | a hierarchy from structural gesture to fine suspended detail; matter gathering at nodes | — |
| Chihuly, *Mille Fiori* and the garden installations | families of form at different scales (bands, reeds, clusters) interwoven with what is already there, without enclosing it | — |

## 2. The grammar, at three scales

### Macro: bands
**What they are.** The connecting tissue's own optics, lifted into the air:
- wide, thin, slowly turning bands of mineralised tissue, each with a lip at its edges;
- clear face on, a saturated lilac edge on;
- their history in irregular inclusions of gathered pearl matter, never stripes;
- dense and old near the ground, clear and young overhead.

**The central island (the most mature).**
- Three long bands run along the island over the line of the 4–5–7 cords. Each rises out of the ground as a ramp at one edge, travels the island overhead (2.6–4.3), and settles at another edge.
- They cross over and under one another at three places spread along it.
- A fourth band leaves the north strand as a reach toward the arrival, its end free over the channel.
- Overhead they branch: ten branches leave them along their width. Each either joins another band, closing irregular loops, or ends free, curling down.

### Meso: clusters and reeds
- **Laminae:** fan-like sheets with lipped edges, in tiers (matter laid on matter), lilac and misty blue.
- **Pendants:** stems hanging from the bands with laminae and beads gathered along their lower parts. They form elongated hanging clusters, gathered where bands divide and join.
- **Reeds:** groups of slender upright stalks of the same tissue, round the ground origins and at the edges.

### Micro: fine detail
- Threads with beads.
- Granules where bands meet.
- Inclusions and uneven luminous lips in the tissue.

### The gradient
- **Elsewhere:** the other landmasses carry younger expressions of the same grammar, early accretion: one or two low ribbons rising out of the ground and ending free, with reeds round them.
- **Their maturity** (0.3–0.5, against the centre's 1) comes from how much actual residue lies round their colonies, against the central island's.

### Motion
- What hangs sways slowly from where it hangs, over two long periods so it never repeats exactly. It leans a little downwind.
- Free edges and reed tips flutter slightly.
- The bands are still.

## 3. What is actual, what is speculative

| | Actual (gathered from the page at load) | Speculative (invented) |
|---|---|---|
| Central island | its ground; every resident's foot and every join kept clear (checked: no band surface below 1.2 within 0.7 of a foot, none near a join below 0.4); the bands along the line of the actual 4–5–7 cords; ground origins at the island's edges and the east-tip deposit | the bands' paths, heights, widths and turns; their crossings and branches; all clusters |
| Other land | each young expression rooted at its colonies' edges where the actual residue at arrival is strongest (rings, downwind deposits), toward its neighbours; its maturity from how much residue lies round its colonies | its form |
| Material | — | the layers, inclusions and age gradient: a history not recorded anywhere |

## 4. Iterations (judged on renders)

1. **Round limbs:** a spine with four legs read as bleached driftwood and as a spider; the clusters read as icicles.
2. **Bands with the tissue's optics:** airy and of this ecology, but regular laminations read as striped tape or plastic ribbon.
3. **Inclusions and an age gradient:** no stripes, and denser low; still faint from afar, and arch-like.
4. **Wider, with a crest loop:** still a creature from above.
5. **A braid of long bands:** still a body (the crossing) with legs.
6. **Crossings spread, ends as ramps, reeds:** still legs. Four clean unbranched bands each read as a limb.
7. **Branching overhead:** the canopy now dominates, reading as one ecology; but the clusters, piled at every node, turned to moss and white.
8. **Clusters tight at the nodes, about half as many, more lilac and misty blue:**
   - the reach lowered toward the arrival;
   - young expressions as early accretion rather than arcs.

   This is the state shown.

## 5. Review

![arrival and landscape](images/c01arm-arrival-landscape.jpg)
![alongside and beneath](images/c01arm-alongside-beneath.jpg)
![residents and transitions](images/c01arm-residents-transitions.jpg)

Real-time walkthroughs (canvas only, the visitor's eye about 0.5) in `presentation/final/media/`:
- `c01arm_experience_arrival-to-canopy_realtime`: from the arrival, past colony 8, across the channel, under the reach;
- `c01arm_experience_along-beneath_realtime`: along the island beneath the canopy, past colonies 4, 5 and 7, looking up at the crossings;
- `c01arm_experience_young-to-mature_realtime`: from the young expression by colonies 1 and 2, across the channel to the canopy's west end.

## 6. Assessment

**Works:**
- At walking height and beneath it, a light canopy of crossing tissue with sky between, its detail gathered at its nodes.
- Residents, their Bridgework and the B03 tissue stay legible under it.
- From the channel (the approach from the arrival), it reads as one landmark over the island, its reach meeting the visitor.
- The gradient reads: young ribbons and reeds in the foreground, the mature canopy beyond.

**Weak:**
- From the high landscape views (about 16 m up), it still reads as a many-legged canopy: the bands touching down at the island's edges read as legs round an overhead mass.
- In the arrival frame itself, colony 8 dominates and the canopy is only its upper edge.
- Overlapping translucent laminae still build toward white in places.
- The young expressions are subtle.
- Only what hangs moves.

**Open (for discussion, not done):**
- Whether its maturity should follow the actual accumulation over time (it would then grow during a visit).
- Its warmth: only a faint film sheen now. Warm light belongs to real exchange.

## Limitations
- **Static:** built once at load; nothing in it follows the simulation.
- **The visitor:** its drift does not climb it; it meets the bands' lower parts (every fourth vertex below 2.4).
- **Rendering:** about 150k vertices of transparent geometry, drawn after the residents and the tissue without writing depth. Where a resident stands in front of a lamina, the lamina can be drawn over it. Frame time is not measured in production.
- **One seed.**
