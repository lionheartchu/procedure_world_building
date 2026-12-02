# 54. C01 refined: c01arm with new ground connections

*2026-11-29 · a SPECULATIVE morphological study, for visual review.*

**Routes:**
- `/habitat/c01arm2`: `/habitat/b03final` plus the refined armature.
- `/habitat/c01arm` (doc 52) is the working baseline again and stays unchanged as the fallback; its build is identical, checked by counts.
- `/habitat/c01field` (doc 53) is archived.

**Scope:** nothing in the simulation makes or reads it. b03final, the simulation, S01, B03, the residents and the visitor's interaction are unchanged.

**Code:**
- `lib/armature.js` gains opt-in options; c01arm passes none:
  - `follow`: heights eased along each band above the ground or water beneath, so what lies on the ground lies on it all along;
  - `waterBase`;
  - `lyingRib`: lying parts rounded like a root or vein;
  - given `roots` and `sideRoots`: lying roots narrowing into long tails, kept clear of feet and joins by their width.
- `lib/armatureMaterial.js` gains a `glow` colour for lips, nodes and veins. It is the pearl in c01arm, so c01arm is unchanged.

## 1. Why: the correction

c01field (doc 53) solved c01arm's centralised footprint by dismantling its composition. It lost the beauty, richness, spatial coherence and overhead experience of c01arm; its isolated forms read as squid or floating membrane fragments.

The review of c01arm was meant as a refinement, so this study keeps what works and changes only three things.

**Kept as in c01arm:**
- the intertwined overhead structure: the crossing bands, their nodes and branches;
- the laminae, pendants, threads and granules gathered at the nodes;
- the reach toward the arrival;
- the young expressions elsewhere.

**Compared before changing:** the strongest c01arm views, especially from beneath (`images/c01arm-alongside-beneath.jpg`).

## 2. What changed

### 1. Ground connections

**Before:** six similar ramps descended to six points spread evenly round the island (west, south-west, south, east, north-east, and north in the shallows). From above, that read as a spider or a pavilion.

**Now:** three foundations of different kinds. Each lies on the ground for metres, rises gradually, and branches into roots and tributaries that merge into the bands.

| Foundation | Lies on the ground | Rises | Branching |
|---|---|---|---|
| West (north band) | about 3 m along the north-west shore from the west tip | at about 30° past colonies 4 and 5 into the canopy | two narrower tributaries rise beside it and merge into it about 1 m up; roots into the shallows |
| South-west (south band) | briefly on the south-west shore | diagonally into the canopy, now at about 31° | a tributary from the south shore merges into it |
| South-east, the longest | the weaving band comes down and lies about 6 m east along the south-east shore, merging into the south band's own lying end | the south band comes down gradually from the canopy to it | a tributary rises into the south band's descent; roots and side roots toward the shore |

**What lies on the ground:**
- rounded over a rib, like a root or vein, and settled slightly into the ground;
- roots narrow quickly into long thin tails, not shards;
- no reeds at the foundations (they read as sticks there).

### 2. Composition

**Free extensions where the north and north-east legs stood,** overlapping the surrounding water at different scales:
- the weaving band continues over colony 5 and the north channel, its end free, curling west;
- the north band continues past the island's north-east tip over the bay, its end free, curling south (its longest reach);
- the reach toward the arrival, as before.

**Lower, more gradual west halves** for the north and south bands.

**The result:** the canopy is grounded along the west and south shores and reaches out north and east over the water. It is asymmetric and extended, while the central crossing stays intertwined.

### 3. Material

**Measured on c01arm's renders:**
- Its canopy had lightness about 60–76 but chroma only about 20–28 (CIELAB). The residents at that lightness have about 33, the sky 33–42, at the same hue (about 300).
- The yellow-grey came from that lost chroma: pearl lips, pearl node glow, near-white sunlight through the tissue, and a peach tint in its thin-film colour. Desaturated among the violet surroundings, it read as grey and faintly yellow.

**c01arm2's look:**
- lavender, lilac and misty blue at about the residents' chroma;
- pearl tinted lavender, never white;
- no warm component (its film colours are lilac);
- lips, nodes and veins lit by a lilac glow;
- light through it lavender.

**Measured on the final renders, against the same views of c01arm:**

| View | c01arm C | c01arm2 C | L (c01arm → c01arm2) | hue |
|---|---|---|---|---|
| beneath, by colony 5 | 27.5 | 33.1 | 60 → 59 | 298 → 299 |
| beneath, looking west | 22.9 | 31.2 | 68 → 64 | 300 → 299 |
| alongside | 22.5 | 26.6 | 73 → 73 | 300 → 301 |
| residents and canopy | 19.6 | 28.6 | 76 → 73 | 300 → 301 |
| from the channel | 20.7 | 23.6 | 74 → 74 | 300 → 299 |

It is no darker and no bluer, and keeps its translucency, layering and variation (inclusions, film colours at grazing angles, misty-blue stretches).

## 3. Checked

**Headless, against the actual island:**
- no surface below 1.2 m within 0.7 m of any resident's foot;
- no low part within 0.3 m of a join;
- the lowest hanging point is 1.29 m above the ground;
- the north and south bands clear each other by more than 0.5 m.

The weaving band touches the north and south bands where it weaves through them, fused at the nodes, exactly as in c01arm.

## 4. Review

![c01arm against c01arm2](images/c01arm2-compare-c01arm.jpg)

*Identical viewpoints: elevated from the north-east (the arrival side) and the south-west; from the channel; alongside; beneath.*

![c01arm2: other sides, foundations, residents](images/c01arm2-sides-foundations.jpg)

*Elevated from the east and the west; the west and south-east foundations at walking height; alongside from colony 7; the north shore.*

**Walkthrough** (real time, canvas only, the visitor's eye about 0.5): `presentation/final/media/c01arm2_experience_foundation-to-canopy_realtime`, 30 s.
- From beside the west foundation, along the north shore under the north band's gradual rise and the weaving band's reach.
- Between colony 5's residents, beneath the central crossing.
- East toward the south-east foundation.

**Iterations (judged on renders):**
1. **Six legs became three lying foundations and three free reaches; cooler palette:**
   - from the north-east the spider was gone and the overhead kept its richness;
   - each foundation still arrived as one broad band, a leg with toes.
2. **Flared bases with merging tributaries:**
   - the west became a root system;
   - at walking height, lying parts looked like flat plastic strips, root tips like shards, reeds like sticks.
3. **A rib on what lies, settled into the ground; roots narrowing into tails; no reeds.**
4. **The south band's west rise lowered to about 31°.**

   This is the state shown.

## 5. Assessment

**Better than c01arm:**
- From the arrival side and the channel, no legs stand round the canopy: it spans the sky and reaches out over the water.
- From above it is asymmetric: grounded long and low on the west and south, extended toward the north and east.
- The overhead experience is kept: alongside and beneath it is as intertwined and detailed as c01arm.
- The colour is cooler and more luminous, close to the residents' chroma.

**Weak:**
- From the south-west and the east above, two foundations still come toward the viewer as long bands from a central canopy: less even, but still limbs.
- At walking height, the lying parts still read partly as pale strips laid on the ground.
- The central crossing remains a hub, by design.
- Laminae near the ground (on the tributaries) add some clutter at the foundations.

**Open (for discussion):**
- Should the foundations be denser and more mineral where they lie, closer to the ground's own tissue?
- Should a free reach go further, touching down on the arrival's land as a long low tail?

## Limitations
- **Static:** built once at load; only what hangs sways, as in c01arm.
- **Rendering:** about 81k band, 51k film and 16k fine vertices of transparent geometry, without depth writes.
- **The visitor:** its drift does not climb the armature.
- **Seed and placements:** one seed. The live build differs slightly from the headless one (the young expressions' placements depend on the live state at load).
