# 57. C01 woven: the accreted canopy as interwoven membranes, and from the pre-arrival history

*2026-11-30 · a SPECULATIVE morphological study, for design review. Not accepted; C01 stays open.*

**Routes:**
- `/habitat/c01acc4`: `/habitat/b03final` plus the woven canopy, c01acc's composition refined. **The visual candidate.**
- `/habitat/c01hist`: the same construction, its courses read from the pre-arrival history (×4, a declared extrapolation). **The procedural candidate.**
- `/habitat/c01hist1800`: as c01hist, the same world with an 1800 s history before arrival (a different history, for comparison).
- `/habitat/c01acc` (doc 55) stays the working baseline and fallback; c01acc3, c01acc2, c01arm2 and c01arm are unchanged.

**Scope:** nothing in the simulation makes or reads the Core. The simulation, S01, B03, the residents, the visitor and the ledger are unchanged. c01hist only *reads* the record the pre-arrival simulation leaves; it moves and adds no matter.

**Code:**
- `lib/armatureWoven.js` (`coreArmature.kind: 'woven'`), built at load in about 0.1 s (c01hist about 0.2 s).
- `lib/coreHistory.js` (`readRecord`, `coursesFromRecord`), used when `coreArmature.fromHistory` is set; `hooks/useArmature.js` passes the record.
- `armatureMaterial.js` `WOVEN` (premultiplied); `components/Armature.jsx` draws the films one mesh each.
- `dome` is now exported from `armatureAccreted.js` (no change to c01acc).

**References:** the C01 reference package (2026-11-30): concept art 01 (composition), 02 (from beneath), 03 (local crossings); Chihuly's overhead installation (organised abundance, not motifs).

## 1. What limited c01acc (inspection)

c01acc's composition worked: volumes of accumulation braided along the island, its extent, its foundations, an overhead canopy. Its fill did not. The cause was in the construction:
- **No surface large enough to carry a gesture.** About 1,100 fans of similar size (0.3–0.8 m) and ten broad membranes buried among them.
- **One direction.** Every volume runs along the island, so everything inside reads as streaks.
- **One mesh, unsorted.** All laminae are drawn in one mesh in the order they were made, without depth writes. Every overlap averages into the same milky haze. Mature and young look the same except by count.
- **Ornament on top:** straight pendants and threads read as rain; white domes read as mushrooms.

So the problem was not the count of laminae alone. It was the scale of the parts, their single direction, and the compositing.

## 2. The woven construction (c01acc4)

**Courses.** A few trajectories at their own heights, crossing at about 30°, within c01acc's extent:
- **A**, the long sweep, from the south-east land over the 4–5–7 cords (the crown, about 4 m) to a free end over colony 4;
- **B**, rising from the south-west shore (its last metres low along the shore) across A, about 0.9 m above it, on toward the arrival, its end lifting;
- **C**, lower along the north side, under B;
- **D**, from B low along the south side, growing into A.

**Strands.** Each course is two or three films braided round its axis, turning slowly, all one way:
- apart where it is young (independent clear spans, sky between them);
- drawn together where it is mature, where they fuse;
- each starting and ending at its own place;
- where a course lands, one broad strand comes down.

Each film's section is cambered, with an S-curl. Its rims roll. It banks into turns. Its edges are lobed. Its free ends are rounded with a finite slope, so there are no corners.

**Bodies.** Where a course is mature (c01acc's dense volumes, and where courses meet), soft layers lie conformal to it inside its body. Each layer is smaller and lobed, at its own depth, and has **no lip**: it adds depth, not outlines.

**Branches.** A few smaller films grow off mature stretches at their own angles: the intermediate scale.

**Ground.** No deposits are added. It lands in the ground's own residue, which A02 draws.

**Compositing.** Each film is cut into meshes of about 3.4 m, so three.js sorts them back to front and the layering reads.

**Optics (`WOVEN`).** The residents' membrane optics, as in `formMaterial`'s films:
- Little of what lies behind is hidden: the body is a faint tint.
- Part of its light is added rather than blended over, so overlaps build up light, as layered tissue does. This is premultiplied: ONE, ONE_MINUS_SRC_ALPHA, with the added light tone-mapped and fogged on its own.
- Its light sits at its lips, at grazing angles and at folds (curvature from `fwidth` of the normal), and within it where mature (held matter, in soft clouds).
- Its lip is never thinner than about two pixels, so its outline holds at a distance.

![Construction stages, fixed views](images/c01acc4-construction-stages.jpg)

*Fixed views: strands only, then with the layers within bodies, then with branches, then complete.*

## 3. Iterations (judged on renders, the same view)

![How the construction developed](images/c01acc4-iterations.jpg)

1. **Films winding round c01acc's volumes:** parallel streaks along the island, jagged holes, contour-like growth lines.
2. **Four crossing courses, broad films:** the composition was right, the rendering wrong. It read as a flat bedsheet ceiling with faint thin edges, and its branches as jellyfish.
3. **Bodies with outlined inner layers:** plastic bags.
4. **Soft inner layers:** the right material idea, but a pale veil ceiling, the c01acc2 risk.
5. **Braided strands:** richness and interweaving returned. It was still milky, and its foot read as a broom.
6. **Held matter as Worley cells:** it read as bubble wrap, and was removed.
7. **The residents' premultiplied optics:** the right model, but five times too much added light, so it blew out.
8. **Added light at the residents' level:** luminous and legible.
9. **Flatter braids, one broad landing, smooth tips, no fabricated domes.** This is the state reviewed.

## 4. Review (identical viewpoints, the same seed and time)

![Landscape scale](images/c01acc4-compare-landscape.jpg)

![Visitor scale](images/c01acc4-compare-experience.jpg)

![Local morphology](images/c01acc4-compare-close.jpg)

*Columns: c01acc | c01acc4 | c01hist.*

**Clips** (`presentation/final/media/`):
- `c01acc4_experience_woven-canopy-walk_realtime` and `c01acc4_compare_c01acc-same-walk_realtime`: c01acc's walk path, side by side.
- `c01acc4_experience_elevated-drift-northeast_realtime`
- `c01acc4_technical_construction-stages_stills`

## 5. From the pre-arrival history (c01hist)

**What is read** (`readRecord`, at arrival, copied). Everything is deterministic: b03final has no RNG in its history.
- Every film that settled: where it came away, how high, where it settled, its matter, and when (world time). b03final has 223 films over 900 s.
- The B03 cords between colonies' hubs, and what they carried.
- Each colony's age.

The residue is used only as cause: where matter went, which way, how much, how long ago. It is never used as the Core's own mass. A02 draws the residue and the ledger holds it; the Core adds nothing to either.

**Streams → courses** (`coursesFromRecord`):
- **A stream per colony and period.** A colony's films are grouped by when they settled: one group for a young colony, up to three for an old one. Each stream's course follows the matter-weighted direction of its flights, through where they went, as far as they went, bending as the fan bends (a damped quadratic fit).
  - It stands high over where films came away, and comes down where they settled (if enough did, on land clear of feet and joins).
  - Older periods stand higher and broader.
- **An arch along each B03 cord** between colonies with a history, higher the more it carried.
- **Crossings:** where courses cross, the older (or more used) passes above, at least 0.9 m.
- **Maturity:** the stream's age, plus where another colony's stream passes near (histories meeting).
- The woven builder then draws them as in §2.
- **`years`** (here 4) continues the record's pattern for that many spans. It is a *declared* extrapolation: streams reach further and stand higher, broader and more mature. Where they are, which way they go and in what proportion stay the record's.

![Record → streams → courses → formation, two histories](images/c01hist-pipeline.png)

![Three histories: b03final, other colony seeds, 1800 s](images/c01hist-three-histories.png)

![The extrapolation, x1, x3, x6](images/c01hist-extrapolation.png)

![The same construction, two histories](images/c01hist-two-histories.jpg)

**What the history says:**
- The formation is distributed and directional: each colony's matter left downwind in a fan.
- By age and amount, the most developed place is the west (colonies 1, 2, 3, with the 1–2 cord), then the north-west (9, 12), then the central island (4, 5, 7, with the 4–5 cord).
- On the central island, the streams reproduce c01acc's authored placement remarkably closely: colony 4 east, the 4–5 cord, colony 7 south-east down to the land.
- Other colony seeds change the details, not the pattern.
- An 1800 s history gives 34 streams against 23: the west and the centre are more developed and more interwoven.

**Clips:**
- `c01hist_experience_history-veils-walk_realtime`: the same path as the c01acc and c01acc4 walks.
- `c01hist_technical_record-to-formation_stills`

## 6. Checked

**Headless, against the actual island** (`scratchpad c01arm2/testwov.mjs`):
- no drawn film below 1.2 m within 0.7 m of a foot, and none low over a join (c01acc4, c01hist, c01hist1800);
- rejected films are reported.
- c01arm's build is byte-identical: bands 85021, films 47467, fine 16429, laminae 424. Its config was briefly damaged by an edit during this study and restored from the session record, verified line by line.

**Live in development, at the arrival view:**

| Route | Median frame | 90th percentile | Draw calls |
|---|---|---|---|
| c01acc4 | 8.5 ms | 16.7 ms | 197 (c01acc measured 8.4 / 16.7) |
| c01hist | 16.9 ms | 25.3 ms | 253; 457 meshes, translucent overdraw |

**Size:**
- c01acc4: about 42k vertices in 107 meshes, against c01acc's 215k;
- c01hist: about 179k in 459.

## 7. Assessment

**c01acc4, better than c01acc:**
- Larger gestures that cross at different depths, with sky between them.
- From the north-east and the east, one coherent asymmetric formation along the island, with a luminous mature crown and clear young extensions.
- From beneath, interwoven sweeping membranes instead of one milky texture.
- The residents stay readable.
- Kin to the residents in its optics.
- Far lighter to draw.

**c01acc4, weak:**
- From the south-west, B's rise toward the viewer reads as a tall standing figure.
- Beneath, by colony 7, the descending ends hang like curtains.
- More saturated violet than c01acc's pale lavender.
- Close up, the lens-shaped soft layers can read as bags.
- The fine scale is soft clouds, not a structure: less granular richness than c01acc up close.

**c01hist:**
- Strong as procedure, since every course is a real stream of matter.
- Visually more dispersed: "a field of wind-borne veils" rather than one landmark.
- It risks reading as wind (the Habitat's AirWisps language).
- Heavier to draw.

**Open (for discussion):**
- c01acc4 as the visual direction, with its courses replaced by c01hist's for the central island (they already agree there)?
- Or c01hist's distributed reading, with the west as its mature place?

## Limitations
- **Static:** built once at load; no motion yet.
- **Rendering:** transparent, without depth writes. Films are sorted by mesh (about 3.4 m), not per pixel.
- **c01hist** reads the record at arrival only. The formation does not change during a visit.
- **One seed** for the woven geometry.
