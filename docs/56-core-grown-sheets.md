# 56. C01 grown sheets: the accreted canopy in the Habitat's own language

*2026-11-30 · a SPECULATIVE morphological study.*

**ARCHIVED (2026-11-30) on the user's review:** it removed far too much. c01acc's layered richness, volumetric coherence, accumulated character and spatial beauty were essential; c01acc2 reads as several independent translucent sheets. The critique concerned the quality and organisation of c01acc's details, not their existence. c01acc is the working baseline again.

**Routes:**
- `/habitat/c01acc2`: `/habitat/b03final` plus the grown sheets.
- `/habitat/c01acc` (doc 55) and `/habitat/c01arm2` (doc 54) are its fallbacks, unchanged.

**Scope:** nothing in the simulation makes or reads it. No accumulation mechanics; S01, B03, the residents and the visitor's interaction are unchanged.

**Code:**
- `lib/armatureSheets.js` (`coreArmature.kind: 'sheets'`).
- `armatureMaterial.js`'s `SHEET` material.
- A `sheets` family in `components/Armature.jsx`.

## 1. What the review asked, and what was wrong in c01acc

c01acc's spatial organisation worked: elongated, asymmetric, foundations accumulated, no spider. But:
- it was too dense, fragmented and ornamental; from beneath, one continuous layer of complexity;
- its components were low-fidelity: repeated fan laminae, segmented membranes, straight hanging elements;
- it still read as Chihuly.

The cause: its complexity came from **object count**. About 1,100 identical fans, plus the same lamina for every frill, made the underside one texture.

## 2. One resolved element, from the Habitat's own vocabulary

**The sources:**
- **The residents' membranes (28G, 28K):** one continuous tissue, every rim rolled, opened unevenly. It grows from a source (old, dense, layered there; young, thin, wide at its end), buckles where it grows more, and is carried by veins with the tissue bowing between them.
- **A02:** sheets laid on sheets, edges broken like a flake's, a lip inside the edge.
- **B03:** mineral veins converging.

**The grown sheet** is built from these:
- **Continuous surface:** one smooth surface along a course and section. Its section cups, its rims roll over (more where young), and it folds where it buckles. Its young edges ruffle in long slow waves, because they grow faster than its middle.
- **Veins:** two or three, wandering, drawn together toward its source, with only slight relief. An earlier, deeper channelling read as corrugated sheeting.
- **Outline:**
  - a field carried on its vertices and cut smoothly in the shader, so nothing is cut in the mesh: no seams, blunt ends or fans;
  - lobes and bays along its sides, openings in its tissue, and a lip at every edge;
  - its free end convex, receding toward its corners, as a grown tip is.
- **Age:** a second skin is laid on its old part, partial and broken-edged. Its tissue is dense (mineral lilac) where old and nearly clear (misty blue) where young. Matter is embedded where it is old, and a few uneven growth lines run only near its edges.

**The same element at every scale:**

| Scale | What | Where |
|---|---|---|
| Primary | two long sheets, each rooted at a foundation (rising out of its deposits), lifting gradually and crossing at the crown with a metre between them | along the island, as c01acc |
| Medium | four sheets fused onto them (fused at their source, so no rim there): a lower layer under each open end, a lower layer south of the crown, and the **encounter** | under and beside the primaries |
| The encounter | descends from under the crown's south side and curls down to about 1.7 m, ruffled | south of the crown |
| Fine (concentrated) | **buds**: small sheets (0.35–0.7 m) fused onto old tissue and growing out of its underside, curling | gathered at three junctions only (21 buds) |
| Historical | **patina**: thin broken-edged layers of matter laid on old tissue, quieter than the tissue | four junctions |
| Foundations | **crusts**: the same laid layers on the ground, subtle, out of which the primaries rise steeply and wide (no ribbon lying on the ground) | south-east land, south-west shore |

No fans, repeated laminae, hanging stems, beads or threads.

## 3. Iterations (judged close up first, then in place)

1. **The first element:**
   - deep vein channels read as corrugated sheeting;
   - free ends cut straight;
   - small curled flakes read as debris;
   - sources lying on the ground, and flakes laid round them, read as pale slabs.
2. **Ruffled young edges, lobed outlines, wandering shallow veins; layered crusts instead of flakes:**
   - the element became a grown membrane;
   - but crusts on tissue read as rosette stamps, and on the ground as bright ice floes.
3. **Crusts as a quiet patina, more depth in old tissue:**
   - the crusts settled;
   - but the fine detail was too little, and the sources still lay as ribbons.
4. **Buds gathered at junctions; rooted sources emerging steeply from the crusts:** the hierarchy now read (sheets, buds, sky).
5. **The second skin's end broken, not cut across:**
   - two layered sheets added;
   - a little more body: it had read as faint veils, short of the intended share of form.
6. **Rounded junctions in the outline** (a smooth minimum: a plain minimum made corners) **and convex free ends:** fewer squared tabs. This is the state shown.

## 4. Review

![c01acc against c01acc2](images/c01acc2-compare-c01acc.jpg)

*Identical viewpoints: elevated from the north-east (the arrival side) and the south-west; from the channel; alongside; beneath the crown; from the north shore.*

![close-ups](images/c01acc2-closeups.jpg)

*Close up: the encounter's free end; buds gathered on old tissue; both foundations rising out of their crusts.*

![the encounter, other sides, foundations](images/c01acc2-encounter-sides.jpg)

**Walkthrough** (real time, canvas only, the visitor's eye about 0.5): `presentation/final/media/c01acc2_experience_grown-sheets-walk_realtime`, 30 s.
- From beside the south-east foundation, under the crown rising, through and beneath the encounter.
- Beneath the crossing and the buds.
- West toward the crown's open end.

## 5. Checked

**Headless, against the actual island:** no drawn surface below 1.2 m within 0.7 m of any resident's foot, and nothing low over a join.

**Size:** about 69k vertices, against c01acc's 215k and c01arm's 150k.

## 6. Assessment

**Better than c01acc:**
- Close up, the components are resolved, continuous membranes in the Habitat's language: rolled ruffled rims, broken outlines, layered old tissue. No repeated fans or hanging ornaments; it no longer reads as Chihuly.
- Beneath, there is a hierarchy: broad sheets, a few gathered concentrations, open sky.
- It has one memorable encounter at walking height.
- The foundations rise out of quiet crusts.

**Weak:**
- It is lighter than the intended half of primary form: from a distance and from the channel it reads as faint veils, and its accumulated history reads mainly up close.
- Seen steeply from beneath, the wide free ends can still read as squared tabs.
- From above, the two long primaries still show as a long crossing.
- The rooted sources, seen along their rise, still read partly as a band.

**Open (for discussion):**
- Should the primaries be fewer and broader (one large formation with layered skins), rather than two crossing?
- Should old tissue carry visibly more density and matter, at the risk of losing translucency?

## Limitations
- Static, built once at load.
- Transparent, without depth writes: drawn before the bands and laminae of other studies (not present here) and after the residents.
- One seed.
