# 53. C01 spatial field: the Core as a distributed field of formations

*2026-11-29 · a SPECULATIVE morphological study.*

**ARCHIVED (2026-11-29) on the user's review: a substantial visual regression.** It solved c01arm's centralised footprint by dismantling its composition, losing c01arm's beauty, richness, spatial coherence and overhead experience; its isolated suspended forms read as squid or floating membrane fragments. The review of c01arm had been meant as a refinement. c01arm is the working baseline again; the refinement is doc 54 (`/habitat/c01arm2`).

**Routes:**
- `/habitat/c01field`: `/habitat/b03final` plus the field.
- `/habitat/c01arm` (doc 52) is kept unchanged as the fallback.

**Scope:**
- Nothing in the simulation makes or reads it.
- b03final, the simulation, the B03 tissue, the residents and the visitor's interaction are unchanged.
- No ecological mechanism and no S01 balancing.

**Code:**
- `lib/armatureField.js`, built from the actual Habitat at load (about 50 ms).
- Its material is the `FIELD` branch of `lib/armatureMaterial.js`.
- It shares `band()` with `lib/armature.js`, which gained an optional central rib and cupped section; c01arm passes neither and is unchanged.
- `hooks/useArmature.js` picks the builder by `coreArmature.kind`.

## 1. What changed, and why (the review of c01arm)

**Seen in c01arm:**
- From a distance: a spider, a pavilion or a standalone installation.
- Ribbons converging on a central elevated mass, with similar legs returning to the ground.
- Laminae, strands and beads read as ornament.
- Yellower, greyer and muddier than the Habitat.
- At once too centralised and too busy.

**The cause was its organisation, not too little irregularity.** So:

**No centre, apex or legs.**
- Each formation is born lying in the ground at a deposit, old and dense, continuous with the veins.
- It crawls for metres, and only then lifts gradually into a free, asymmetric, cantilevered end.
- Nothing returns to the ground.

**A field, not a structure.**
- Six formations over the central island and its shore, of different direction, height (1.7–3.9 m) and extent (4–15 m).
- They overlap in depth without touching: no two come within 0.5 m (checked).
- Generous gaps separate them.
- One rises on the arrival's landmass and reaches over the channel toward the island without touching it, so the island's edge is not abrupt.
- Four younger, lower formations on the other land turn toward the island, rooted where the actual residue lies.

**No ornaments.** Laminae, pendants, threads, beads and reeds are gone. Complexity comes from the tissue itself:
- **Eyes:** a band parting along its width into two strands that turn and lift differently and rejoin. Where an eye passes through a fold, the strands cross over each other.
- **Concentrations:** where the north and south formations lift, an eye runs through a fold. These are the field's two concentrations, with the west formation's fork beside the middle one's free end as a third.
- **A fork** into two free ends.
- **Quarter-turn folds.**
- **Swellings** where matter gathered.
- **A central rib and a section that cups** gently as it lifts: a curved lamina, not a flat sheet.
- **Width and thickness changing gradually**, and a few fine extensions as the youngest growth.

**Cooler material** (the accepted b03final render and AESTHETIC_LANGUAGE.md as reference):
- Lavender to misty blue face on, lilac to violet at the lips and along the rib.
- Pearl only in inclusions and where matter gathered; no warm component.
- Clear between rib and lips. Its density sits in its structure and inclusions, and varies along each formation: denser where old and lying, clearer where lifted.

**Motion:**
- Only the free parts bend, slowly: periods of about 70–130 s, up to about 16 cm at a free end.
- The phase drifts along each formation, so a stretch bends rather than an end swinging.
- What lies in the ground is still: older and slower than the residents and the tissue.

## 2. The field

| Formation | Born at | Lies, then lifts | Its parts |
|---|---|---|---|
| shore | colony 8's southern deposit (the arrival's landmass) | along the shore, then over the channel toward the island (to 2.3), not touching it | a fold, an extension |
| north | the island's north-east shore | west along the shore, then north-west over the channel toward the arrival (to 3.5) | an eye lying, an eye through its fold as it lifts, extensions |
| south | colony 4's southern deposit | about 5 m along the island's south, then slowly east past colony 7 toward the east tip (to 3.9; the longest, 15 m) | an eye on the rise, an eye through its fold high up, two swellings |
| west | colony 4's western deposit | north-east along colony 4's north, then over the 4–5 cord (to 3.3) | a fork, a swelling |
| middle | south of the 5–7 cord, near colony 7 | about 2 m west along the island's south, rising at about 30° and curling north between colonies 4 and 5, beside the west one's fork (to 3.1) | an eye, a fold, a swelling |
| east | the deposit at the island's east tip | briefly, then under the south one (to 1.7) | a swelling |
| young (west, north-west, south-east, north-east) | the strongest actual residue at their colonies' edges | a little, toward the island or turned along the shore (to about 0.9) | an eye where more mature |

**Kept clear (checked headless):**
- no surface below 1.2 within 0.7 of any resident's foot;
- no lying part over any join or cord;
- no lying part in the water;
- no two crossing formations within 0.5 m.

**Actual and speculative:**
- *From the actual Habitat:*
  - ground, feet, joins and cords (kept clear, passed over);
  - where the young formations root, and their maturity (residue round their colonies at arrival).
- *Speculative:* the formations' paths, heights, widths, turns and parts; the history in their layers.

## 3. Review

![c01arm against c01field](images/c01field-compare-c01arm.jpg)

*c01arm (left) against c01field (right), from identical viewpoints: the arrival; the channel; elevated from the north-east and the south-west; alongside; beneath where c01arm's canopy was.*

![c01field from every side and at walking height](images/c01field-sides-walking.jpg)

*Elevated from the east and the west; alongside; beneath its free ends; the young western formation.*

**Walkthrough** (real time, canvas only, the visitor's eye about 0.5): `presentation/final/media/c01field_experience_arrival-across-field_realtime`, 30 s.
- From the arrival, across the channel beneath the north formation's free end.
- Onto the island past colony 5, through the middle formation's eye.
- East along the island's south, where the middle and south formations lie before rising.

**Iterations (judged on renders):**
1. **The first field:** distributed from every side, but faint and thin at distance; beneath, almost empty.
2. **Wider and denser:** present at distance, but the lifted parts read as large flat cloudy sheets at walking height.
3. **Gentler turns, thicker ribbed tissue, eyes and forks growing out of the band rather than cut:**
   - without the cut, the transverse seams went;
   - still sheet-like close up.
4. **Second eyes through the north and south folds, a gently cupped section, a clearer face:**
   - the large sheets became parting strands at walking height;
   - two young formations had to turn along their shores to keep their lying parts out of the water.
5. **The middle formation re-routed:**
   - it had risen almost vertically, reading as a column, and its end touched the west one's fork;
   - eye junctions shortened;
   - cup halved after free ends read as pods from beneath.

   This is the state shown.

## 4. Assessment

**Better than c01arm:**
- From every side and from above, it never resolves into one sculpture, pavilion or canopy: separate formations, open gaps, no footprint.
- The ground connection is gradual: the formations lie before they rise.
- There is no ornament, residents stay legible, and the palette is cooler and consistent with the Habitat.

**Weak:**
- **From beneath:**
  - some free ends, tapering between curled lips with their strands, read as pods, or once as a jellyfish (walkthrough, about 11 s);
  - strands seen edge-on read as thin threads (walking through the middle formation's eye, about 23 s).
- **From above:** the formations can read as separate strips laid on the island rather than one landscape. It may now be too fragmented.
- **The arrival frame:** colony 8 dominates; the field shows as reaching strands beyond it.
- **Overhead:** partial and local by design: beneath the north formation over the channel, the middle and west ones between colonies 4 and 5, and the south one's high free end. Where c01arm's canopy was, there is now open sky.
- **The young formations** are slight.
- **The bending** barely shows within a 30 s walk.

**Open (for discussion):**
- Should the formations be fewer and fuller, or more and smaller?
- Should the strands stay closer to the band's plane, so an eye reads as a slit in one lamina rather than two ribbons?
- Should the field reach further over the other land?

## Limitations
- **Static except the slow bending:** built once at load; nothing in it follows the simulation.
- **Rendering:** about 47k vertices of transparent geometry, drawn after the residents and the tissue without writing depth.
- **The visitor:** its drift does not climb the field; it meets the formations' lower parts.
- **One seed.**
