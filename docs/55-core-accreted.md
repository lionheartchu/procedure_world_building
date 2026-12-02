# 55. C01 accreted canopy: the Core accumulated from smaller structures

*2026-11-29 · a SPECULATIVE morphological study, for design review.*

**Routes:**
- `/habitat/c01acc`: `/habitat/b03final` plus the accreted canopy.
- `/habitat/c01arm2` (doc 54) and `/habitat/c01arm` (doc 52) are its fallbacks, unchanged.

**Scope:** nothing in the simulation makes or reads it. The simulation, S01, B03 and the residents are unchanged.

**Code:**
- `lib/armatureAccreted.js` (`coreArmature.kind: 'accreted'`), built at load in about 0.1 s.
- It reuses `band`, `lamina`, `strand` and `bead` from `lib/armature.js` (now exported, unchanged) and c01arm2's cool `look`.

**References:** Tara Donovan's accumulated cloud (`references/core-armature/07_…`, with notes), glass sponge skeletons and layered frost, for the morphological logic; Chihuly still for composition.

## 1. What made c01arm read as a constructed sculpture (and a spider)

From the generator (`lib/armature.js`):

1. **A few long members, end to end.** The canopy is three or four spline ribbons, 15–25 m long and of constant section, drawn across the island. They read as limbs, and their ends, coming down to the ground, as legs. c01arm2's foundations are still band ends.
2. **One crossing zone.** The members cross in one central zone, and clusters are boosted only near three placed nodes: a body or crown with limbs round it.
3. **Two levels: armature, then ornament.** Laminae, pendants and threads are scattered afterwards onto the finished ribbons' surfaces, so they read as attached decoration. Its overhead branches are more ribbons.
4. **The ground transition is a ribbon's end:** lying on the ground, ending in tapered strips.

## 2. The new construction

The order is reversed: first a volume of accumulation, then what fills it, sized by local density.

**Volumes:** tubes braided along the island at different heights, each with its own thickness and density along it.
- The middle one is highest and densest (to about 4.1 m), over the 4–5–7 cords. To the east it comes down gradually (about 20°) onto the south-east land.
- The north one is lower and dissolves at both ends.
- The south one rises from the south-west shore (about 30°) and is lower: a concentration of its own south of the crown.
- A small reach leaves the north one toward the arrival.

**What fills them:**

| Part | How it is made | How many |
|---|---|---|
| Underside | Frilled laminae (the lamina c01arm's clusters were made of) layered on the volumes' lower surfaces: 1–3 deep and larger where dense, turned every way. It sags into bellies where noise lumps it, with occasional holes. Its top stays open. | about 1,100 |
| Broad membranes | A few, 4–7.5 m long, arching along its top and sides: the sculptural curvature, not end to end | 10 |
| Narrow membranes | Connecting it, emerging and dissolving (tapered at both ends), ending about 0.9 m above the ground | about 16 |
| Laminae on the membranes | Accreted in tiers, as frost does | about 360 |
| Fine tissue | Pendants and threads where its underside is dense, so they are spread along it, not gathered at a crown; granules | 28 pendants, 10 threads |
| Foundations | Toward the ground the accumulation thickens and its laminae lie flatter, so the canopy settles into its own deposits: embedded domes and low layered plates | about 55 domes |

Elsewhere, younger, smaller accretions grow at the actual residue round other colonies, their maturity from how much lies there.

## 3. Iterations (judged on renders)

1. **About 190 narrow membranes filling the volumes:** accumulated, but streaky. It read as straw or hair, exactly the "thin wires" to avoid, and lost c01arm's broad surfaces.
2. **Concentrations as lobes of small cupped cells:**
   - each lobe read as a separate object (a basket, a cabbage, a geodesic ball strung along membranes), the "wrapped bulk" read noted before;
   - abandoned: concentrations must not be shells round a centre.
3. **The underside instead:** frilled laminae layered on the volumes' lower surfaces. For the first time it read as accumulated, without objects or legs, but streaky, with buried broad surfaces and little sky.
4. **Bellies, holes, laminae turned every way, broad membranes at the top and sides, volumes spread apart:** overcorrected. The underside thinned into scattered laminae floating in the sky.
5. **Pass three's density with larger overlapping laminae and the bellies:** continuous again. Accumulation thickens toward the ground, and fewer membranes start low.
6. **Membranes end above the ground.** The foundations are laminae and deposits only.
7. **Laminae continue down to 0.1 m, lying flatter there;** sag only where it is high. This closed the gap between canopy and deposits. No laminae where it thins below 0.3 density. This is the state shown.

## 4. Review

![c01arm2 against c01acc](images/c01acc-compare-c01arm2.jpg)

*Identical viewpoints: elevated from the north-east (the arrival side) and the south-west; from the channel; alongside; beneath.*

![c01acc: other sides, foundations, residents](images/c01acc-sides-foundations.jpg)

*Elevated from the east and the west; the south-west and south-east foundations at walking height; alongside from colony 7; the north shore.*

**Walkthrough** (real time, canvas only, the visitor's eye about 0.5): `presentation/final/media/c01acc_experience_beneath-accretion_realtime`, 30 s.
- From the south shore beside the south-west foundation, rising into and beneath the accumulation and the crown.
- East beneath it past colony 7.
- Its last seconds are dominated by colony 7's Bridgework near the south-east shore.

## 5. Checked

**Headless, against the actual island:**
- no membrane, dome or lamina below 1.2 m within 0.7 m of any resident's foot;
- nothing low over a join;
- the lowest hanging point is 1.45 m above the ground.

**Live in development, beneath the crown:** frame time 8.4 ms median, 16.7 ms at the 90th percentile.

**Size:** about 215k vertices (films 180k), against c01arm's 150k.

## 6. Assessment

**Better than c01arm and c01arm2:**
- From every elevated side it is one elongated accumulated mass: no limbs, no legs, no crown, no spider.
- Its foundations are trails of accumulation settling into deposits, not ribbons.
- From the channel it hovers as a layered bank; beneath, it is a continuous ceiling of overlapping translucent laminae crossed by broad membranes.
- What hangs is spread along its dense underside.
- It reads as accumulated rather than assembled.

**Weak:**
- It is busier and more directional than c01arm. From above and alongside, the flow along the island still shows as streaks.
- It has less of c01arm's elegant sculptural curvature and open sky.
- At the south-east foundation, the low laminae and domes can read as scattered plates on the ground.
- A few laminae at its fringes still sit alone.
- The walkthrough's ending shows the foundation poorly.

**Open (for discussion):**
- Should it keep more of c01arm's open, curving structure? For example, fewer underside laminae with more sky between bellies, and broader arching membranes.
- Should the concentrations differ more in height, with one low belly hanging toward walking height?

## Limitations
- **Static:** built once at load; only what hangs sways and lamina rims flutter, as in c01arm.
- **Rendering:** transparent geometry without depth writes. Laminae are drawn over membranes regardless of depth.
- **Seed and placements:** one seed. The live build differs slightly from the headless one (the young accretions depend on the live state at load).

## 7. After review (2026-11-30): the working baseline again; one section refined first

c01acc2 (doc 56) was archived: it removed too much. The critique concerned the **quality and organisation** of c01acc's details, not their existence. c01acc is the baseline; it is refined **one section first**, for visual review before propagating.

**Route:** `/habitat/c01acc3`, c01acc with `refine: { box }` over the crown (x 4.4–8.6, z 2.0–6.6, its edge broken).

**Everything outside the section is c01acc exactly.** Its random sequence is used as before (headless: identical counts and identical membranes, underside count, pendants, deposits and young accretions); the refinement draws from its own seed.

**In the section:**
- **The fans become units.** The fans that fell there are gathered where they were densest into units of lamellae, 54 units of 460 lamellae.
- **The lamella:** elongated and curved, narrow where it grows, each side lobed. Its rim is rolled back and ruffled. Growth lines run parallel to its rim, never radially.
- **The units:** one large lamella and smaller ones fanning at their own angles, a little apart, so neighbouring units overlap and interlock. Granules are caught along some rims.
- **Quieter stretches:** a slow field leaves them where it says so.
- **Hanging parts:** stems sway out and back as they fall, with lamellae rather than fans; threads sag sideways rather than hanging straight.

**First try, rejected on render:** units of stacked oval shells read as milky pebbles or lily pads.

![c01acc against c01acc3, the section](images/c01acc3-section-compare.jpg)

**Open for review:**
- Up close the frills are more varied and three-dimensional, but they could read as flower-like clusters at some angles.
- The material is still the fans' film (little added depth).
- From afar the section is indistinguishable.

