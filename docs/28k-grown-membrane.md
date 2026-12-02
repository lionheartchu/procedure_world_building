# 28K · 02, Grown

*02 rebuilt as a membrane grown from a source along the current, in two
directions for comparison: B, growth alone; D, growth with tension and
support. 28E's silk beside them.*

> **Status, 16 November 2026: G5, G4's final refinement, proposed as 02's
> form.** In the study, and M3Z's 02 preview now opens on it. Not in M3S or
> M3T; not committed or deployed. Every earlier study and version is
> unchanged and kept for comparison.

| | |
|---|---|
| **Study** | `/study/28k` (`?seed=`): 28E's 02, B, D, E, F, G, G2, G3, G4 and G5 side by side (G at x 44, G2 at 55, G3 at 66, G4 at 77, G5 at 88). **View** isolates one; **Angle → Ref** frames one low and to one side |
| **Habitat preview** | `/habitat/m3z`: M3T with its two 02 places (downwind from colonies 3 and 5). The **02** toggle switches 28E, B, D, E, F, G, G2, G4 and G5 (G5 first) |
| **Construction** | `lib/morphologyGrown.js`, on `lib/sheetSolver.js` (three new opt-in options: `lift`, `pressure`, `stiffOf`) |
| **Formal reference** | a suspended translucent wave-like membrane installation (the brief's image), for its continuous volume, large-scale tension and sweep only; not copied (saved since, 2026-11-28: `references/session-pastes/2026-11-15_28k-wave-membrane-installation.png`) |

![28E, B and D at seed 28 from the Ref camera: Material, then Clay](images/28k-ref.jpg)

![The three side by side, the same camera: Material, Clay, Silhouette](images/28k-row.jpg)

![B (top two rows) and D: three-quarter, side, above, in Material and Clay](images/28k-views.jpg)

![Growing, B (top) and D: the growth clock at 0.2, 0.4, 0.55, 0.7, 0.85, 1](images/28k-growth.jpg)

![In the Habitat (M3Z): 28E, B, D (columns), at about 6, 10 and 15 m from 02's first place, and 10 m from its second](images/28k-habitat.jpg)

## G5: G4's final refinement (after review of G4)

**The review:** G4 is the direction, but it still sometimes reads as a large, elegant, thin sheet. The
brief asked for three targeted improvements, with no new concepts and no change of proportion:
- **fuller enclosed regions,** especially on weak seeds such as 28, swelling asymmetrically where matter
  gathers, without more height or uniform inflation;
- **subtle structural thickness:** fuller where layers join, gather or carry tension, with thin free
  edges, and actual thickness kept distinct from perceived volume;
- **G2's fine detail recovered:** restrained flutes and folds where it is taut, its filled regions
  smooth.

G5 is G4 with the same rules. Its random draws come in the same order, so G5 at a seed is G4's individual
at that seed, refined.

### 1. Fuller

Seed 28 was weak because of where its draws fell, not because of its structure: its wing grew only 87°
(the others 108–110°) and it widened least (0.25). G5 narrows and raises those ranges:
- wing 100–125° (was 80–120°), opening 0.7–0.9 (was 0.6–0.9);
- widening 0.3–0.38 (was 0.25–0.35);
- its cup's lean to one side 0.3–0.42 (was 0.2–0.32);
- its chambers' depth 0.55–0.68 (was 0.45–0.6).

Its tops rise only 0.1–0.17 m: 2.57, 3.31 and 3.74 m at seeds 28, 7 and 101, against G4's 2.46, 3.14
and 3.65 m.

### 2. Thickness: perceived rather than built

A real shell of a few centimetres would not show at exploration distance. 28J showed what a shell that
thin does: its triangles flip into flecks. So G5's thickness is two things:
- **A real double layer where its plies join.** Its inner ply peels from its back ply gradually (its
  parting rises as a power of 1.6, not 0.85). Along each join the two plies run close for a band before
  parting, so the join reads as a fuller seam. That band is geometry, not a shell.
- **Density.** The film's alpha follows what the tissue does:
  - along its joins' bands: +0.08;
  - where it is drawn between filled and taut: +0.05;
  - toward its free edges, which stay lit: −0.05;
  - across its arching margin: −0.03;
  - its broad filled surfaces keep G4's clarity.

### 3. Fine detail

Fine flutes (7–10 threads, 1.8–3 cm deep) lie where it is drawn between filled and taut, following the
same tension field as its folds. There are none across a filled chamber. Its inner ply follows them near
its joins: without that, they pressed the back ply into it at seed 7. The back ply has 300 columns
(G4's has 140), so the flutes are drawn rather than aliased. That is 66,000 vertices, twice G4's.

![G2, G4, G5 (rows) at seed 28: front, side, three-quarter, top. Clay](images/28k-g5-s28-clay.jpg)

![The same in Material](images/28k-g5-s28-material.jpg)

![Seed 7, Clay](images/28k-g5-s7-clay.jpg)

![Seed 7, Material](images/28k-g5-s7-material.jpg)

![Seed 101, Clay](images/28k-g5-s101-clay.jpg)

![Seed 101, Material](images/28k-g5-s101-material.jpg)

![Seed 101, Silhouette](images/28k-g5-s101-silhouette.jpg)

![Close, seed 28: G4 Clay, G5 Clay, G4 Material, G5 Material (rows); three-quarter, the other side, from downstream](images/28k-g5-close.jpg)

![Growing, seed 7: the growth clock at 0.15, 0.3, 0.45, 0.6, 0.75, 1](images/28k-g5-growth.jpg)

![In the Habitat (M3Z): 02's first place from one side at 10 m, the other at 14 m, at 15 m, obliquely, from upstream, from downstream; its second place from one side, the other, obliquely](images/28k-g5-habitat.jpg)

![G4 (left) and G5 (right) in the Habitat, the same views](images/28k-g5-habitat-vs-g4.jpg)

### Checked

- **Comparison.** G2, G4 and G5 at seeds 28, 7 and 101, from the same four cameras (front from
  upstream, side, three-quarter, top), in Material, Clay and Silhouette.
- **Self-intersection.** Section by section, for G4 and G5 at all three seeds: no two non-adjacent
  segments of its back ply come within 4 mm (its arching margin included), and none of its inner ply
  and back ply. The inner ply stays 1.0–1.2 cm inside, as built. Checked short of its oblique tail
  (u < 0.64), where each row is not one section.
- **Growth.** It grows from its foot along the current: a bud, then the cup and its chamber, the
  margin arching, and the tail last. It is the shader's growth clock, as for every grown 02.
- **Performance.** In M3Z with G5 at both places: median frame 8.3 ms, 95th percentile 8.5 ms, as with
  G4.
- **Build and lint:** no new warnings.

### Assessment

- **Presence without weight.** Fuller than G4 in Clay and in the Habitat (its silhouette nearly the
  same), its joins and inner chamber more legible in Material. Not heavier.
- **Silhouette.** G4's, kept. Across seeds it varies as G4's does and keeps its identity.
- **Hierarchy and depth.** The main hollow under the arching margin, its chamber, the lesser
  gathering's cup and chamber, and the tail blade read at seeds 7 and 101. Seed 28 is fuller than G4's
  but still the plainest: its arch shows best from downstream.
- **Fine detail.** The flutes show close up at the taut waist and tail. At 10 m and beyond they are
  barely seen; the density bands carry further.
- **In the Habitat.**
  - It sits among 04's membranes in the same film and light.
  - From the near side and obliquely at 10–15 m it is a broad, layered, swollen canopy.
  - From the far side at 13–14 m, and at the second place, it is faint: one or two clear layers in fog
    against a bright ground. This is perception, not geometry; Clay shows its volume from those sides.
    If it matters it belongs to integration's material and light tuning, not to its shape.
- **Recommendation:** freeze G5's morphology. Remaining work belongs to integration:
  - its placement and scale at the 02 places;
  - its density and edge light in fog;
  - growth on the lifecycle;
  - possibly fewer columns, if its vertex count matters.


## G4: G2 refined toward enclosed space (after review of G2 and G3)

**The review:** G2 is the direction: layered, overlapping, directional. G3 has the better sense of depth:
its outer membrane holds a larger, more continuous space. G4 is one focused refinement of G2 that aims
for space organised by thin surfaces, not thicker film or more layers:
- some regions expand generously; transitions between them are narrow and tensioned;
- secondary membranes help make the space;
- irregular at every scale;
- not a flat sheet, a fabric canopy, a flower, an inflated tube or a tent.

### The rule: growth follows matter

Matter gathers along it: a main gathering along its middle, a lesser one downstream, little between, at
its foot and at its tail. Each part's growth follows it.

- **Back ply.** Its length across, against its margins' span, sets how far it bows. That length runs
  from 1.03 times the span where little matter comes (drawn taut and narrow) to 1.38–1.52 times where
  most gathers (a deep cup, short of a half circle). There it is also wider, swells more to one side
  (a side that turns slowly along it), and twists.
- **Inner ply.** A chamber in each gathering: a wall within the cup, joined along two lines that draw
  together at its ends.
- **Wing.** Where most has gathered (the main gathering only), one margin grows on round over the
  cup's open side, by an angle that follows matter smoothly (80–120°). It opens wider as it goes, so it
  arches over the space above the cup and leaves it open between its edge and the other margin.
- **Folds.** They gather between filled and taut; none across a filled chamber.

G4 has one more ply than G2's chamber (a chamber per gathering) but drops G2's small outer plies.

### Passes

1. **The cup grown past a half circle into a hollow (Ω), with an outer ply over its back.**
   - Seen from upstream, a hollow ring with its wall: real depth.
   - From most other sides, a smooth, closed, swollen body (a bean or a seal). Its space was unseen.
2. **The cup tempered; the twist restored; the outer ply moved to a hood.** It still read as a closed
   body.
3. **The cup kept open, and its margin arching over it, widening (as G3's outer turn does); the outer
   ply dropped.**
   - The space under the arch reads from three-quarter and from downstream, like a breaking wave.
   - *Saw-tooth line.* G4's folds, as narrow as G2's, spanned about one column of its finer grid and
     aliased into a saw-tooth. They are now twice as broad, for G4 only.
   - *Inner ply.* It lay nearly on the back ply between the gatherings. It now has a chamber per
     gathering, and is held 1.2 cm inside its back ply along its joins.
4. **The wing's growth as an angle following matter.** It had been a share of the cup's arc, capped,
   and opened by the cup's radius, which is very large where the cup is shallow. At the lesser
   gathering it shot up into a thin horn; elsewhere it closed the cup into a cylinder seen end-on.
   Now it grows from the main gathering only, by an angle of 80–120°, opening by a share of its half
   width.

![G2, G3, G4 (rows) at seed 28: front (from upstream), side, three-quarter, top. Clay](images/28k-g4-s28-clay.jpg)

![The same in Material](images/28k-g4-s28-material.jpg)

![The same in Silhouette](images/28k-g4-s28-silhouette.jpg)

![Seed 7, Clay](images/28k-g4-s7-clay.jpg)

![Seed 7, Material](images/28k-g4-s7-material.jpg)

![Seed 101, Clay](images/28k-g4-s101-clay.jpg)

![Seed 101, Material](images/28k-g4-s101-material.jpg)

![In the Habitat (M3Z), G, G2, G4 (columns): 02's first place from its side at about 10 m, obliquely, its second place at 10 m, the first at 15 m](images/28k-g4-habitat.jpg)

![G2 (left) and G4 (right), closer: the first place obliquely, the second from its side, the first from its source](images/28k-g4-habitat-close.jpg)

### Assessment, before review

- **Depth.**
  - *Seeds 7 and 101:* readable from three-quarter, front and downstream: an open, curling hollow
    under the arching margin, with the chamber within the cup.
  - *Seed 28:* only from downstream. Its main gathering is short, its arch small, and from the side
    it reads as a smooth cushion.
  - *Top view:* gives little at any seed.
- **One primary body with secondary growth.** Legible at seeds 7 and 101: the main hollow, the lesser
  gathering's smaller cup and chamber, and the tail blade.
- **What it avoids, and where it slips.** It is not a flat sheet or a tent: no straight tension lines.
  - *Seeds 7 and 101:* from three-quarter the hollow can read as a large open curl or scroll, close to
    a rolled sheet.
  - *Seed 28:* reads as a cushion.
  - *G2 at seed 28* is still the more expressive form.
- **Surface.** Smoother than G2: its folds are broader, so they no longer alias, and lie only between
  filled and taut.
- **In the Habitat at 10–15 m.** G4 reads with more depth than G2:
  - *First place:* a broad, layered canopy with its inner ply visible, where G2 is a bright dome with
    a ribbon.
  - *Second place:* an inflated wave with a tail, where G2 is a flat streamer.

  The two places grow from their own seeds, not 28, 7 or 101.
- **Frame time.** M3Z's median is 8.3 ms with G, G2 or G4.
- **Not examined:** growth over time; lifecycle events; self-intersection between its arching margin
  and its inner ply (the inner ply bows into the cup, the margin arches outside the cup's circle, so
  they should not meet, but this is not checked).

## G2 and G3: G developed (after review of G)

**The review:** G is closer: soft, elegant, inflated. But it is too minimal; it reads as two thin sheets
joined, and has lost the overlapping, flowing tissue of earlier 02s. The review asked for G developed,
not redesigned:
- richer layering grown from one body;
- volume from enclosed space and tension, not uniform inflation;
- more generous transitions: no narrow openings, pinched ends, sausages or buds;
- some of E's and F's longitudinal folds and nested tissue, without tubes, regular flutes or tight rolls;
- asymmetry and variation across scales;
- the same film and palette.

**What G actually is.** G is two nested, cupped sheets (see the correction above), so the volume review
liked is the space between two cups. Both developments make those two sheets one tissue. Their
secondary structure comes from surplus growth:
- where matter gathers, tissue grows more than the body needs;
- the surplus parts into plies (G2), wraps on round (G3), outgrows a margin (G2), or gathers in folds
  where the tissue is slack (both).

**Shared with G.** Both use G's course, turn, twist and seam pull, and are seated the same way:
- **Foot.** Rather than G's pinched point, it rises from a line in the ground about 1.2–1.5 m wide, as
  B's and D's do.
- **Tail.** It flattens into a broad blade, not a point. Its trailing edge runs obliquely: each column
  ends at its own length, one side trailing about 1.5 m further than the other.
- **Folds.** Five to eight threads run along it. Each wanders a little across the body, then appears
  and fades. They are only as deep as the tissue is slack, so they lie where it is not filled and the
  filled body stays taut.
- **Construction.** Analytic; about 20–60 ms.

### G2 · Plies

G's outer cup is the back ply, as a true arc reaching both margins.
- **Main body.** Along its middle, where matter gathers, the plies part:
  - the inner ply bows into the cup, and the back ply swells out a little over it;
  - so a filled body is held between them;
  - the two plies stay joined along two lines that wander across it;
  - toward the foot and tail they lie together again, thin and clear.
- **Margins.** One margin outgrows the cup and grows on round its curve, wrapping over, for a long
  stretch partway along. The other margin does the same a little, elsewhere.
- **Smaller plies.** One or two smaller plies part outside, each filling, its downstream end lifting
  free as a lip.

Where the inner ply ends still parted, inside an oblique trailing edge, the body opens there.

### G3 · Wrapped

One sheet is wound loosely round the space it holds.
- **Section.** Its section is a flattened body that swells different ways: two or three slow lobes
  round it, turning along it. The sheet winds from an outer edge to an inner one, each turn about 40%
  further inside than the last.
- **How far it wraps.** Wrapping follows how full it is:
  - about half a turn (an open sail) where it rises and where it trails;
  - up to 0.95–1.25 turns along its middle, so it overlaps itself in places.
- **Edges.** Its outer edge lifts off the turn beneath as a lip. Its edges wander along it, so the
  openings between them are long and wide.

![G, G2, G3 (rows) at seed 28: close three-quarter, side, top. Material](images/28k-g23-s28-material.jpg)

![The same in Clay](images/28k-g23-s28-clay.jpg)

![Seed 7, Material](images/28k-g23-s7-material.jpg)

![Seed 7, Clay](images/28k-g23-s7-clay.jpg)

![Seed 101, Material](images/28k-g23-s101-material.jpg)

![Seed 101, Clay](images/28k-g23-s101-clay.jpg)

(The top views of seeds 7 and 101 crop part of each form; the camera is centred on its board place, not
on its turned course.)

### Passes

1. **First build.**
   - *G2:* a draped sheet over a pillow, with good folds, but a downward fin under it and a square-cut
     tail.
   - *G3:* 1.3–1.6 turns; read in Clay as a twisted loaf with an open cuff at its tail.
2. **Trailing edges oblique; G3 opened.** G3 wraps 0.95–1.25 turns and only half a turn at its tail.
   G2's smaller plies stay joined, instead of trailing as ribbons.
3. **Layering legible from outside.**
   - *G2:* its margins' outgrowth is long and broad-topped (the fin was a short one).
   - *G3:* its turns are further apart, with its outer edge lifted as a lip.

### Assessment, before review

- **Does it still read as one sheet?**
  - *G2:* not at seeds 7 and 101. There it reads as several layers of one body: its main body, a margin
    wrapped over, smaller plies, folds. At seed 28 it reads from outside as one draped sheet over a
    filled body; its layers show in Material.
  - *G3:* is one sheet by construction. It reads as layered where it wraps past itself and at its lip,
    but at seed 28 it is closest to a single wavy sail.
- **Is its volume readable?**
  - *G2:* yes, in Material and Clay: a filled body between plies, wrapped at a margin.
  - *G3:* its volume is the space its wrap holds. It is flatter than G2's, more expansive than full.
- **Its family.**
  - Same film, palette and lit free edges.
  - Folds along it, as E's and F's flutes, but irregular.
  - It rises from a line in the ground, as B's and D's do.
  - Not yet tested in the Habitat (the brief asked for the study only).
- **Limits.**
  - *G2's size and brightness.* G2 is taller than G (top 3.5–3.9 m against 2.8–3.4 m). Where several
    plies overlap (seed 101) it turns bright and nearly opaque.
  - *G2's smaller plies* are small and hard to pick out at these distances.
  - *Self-intersection* between G2's wrapped margin and its inner ply is avoided by construction (its
    wrap is capped at 290° of arc), but not checked.
  - *G3's folds* are subtle.
  - *Not examined:* growth over time, the Habitat, frame rate.

## G: an inflated sleeve (after review of F)

**The review:** F reads as sausages and an artichoke. 02 should be inflated: pushed out in different
directions, then pulled taut, unfurling. The user supplied a generated image as the direction:
- thin, taut membranes between smooth rims;
- lens-shaped openings through the body;
- saddle-like curvature, with layers overlapping;
- its ends drawn to points;
- one long wave.

**Why F failed:** F gave volume to the *tissue*. Swollen tissue reads as tubes (its channels) and lumps
(its cushions). In the reference the tissue stays thin, and the volume is what the membrane *holds*.

### The construction

G is one thin membrane grown from a foot in the ground along the current as a sleeve, filled by the
current like a windsock. It has no thickness of its own and no solver; `sleeve()` in
`lib/morphologyGrown.js` builds it analytically in a few milliseconds.

- **Seams and lobes.** Two seams hold it, as the frills' ribs hold theirs. Between them the membrane
  was meant to bow out in two circular-arc lobes, making each section a lens drawn to a point at each
  seam. Each lobe swells by its own amount, and that amount changes along the sleeve: nearly flat
  (stretched) in places, full (filled) in others.

  *Correction, found while developing G2 and G3:* the code does not build that. Both lobes bow to the
  same side, so each section is two nested, cupped sheets, not a lens. Each sheet spans only about half
  its arc, so they never reach the seams or each other: their edges stay about 0.4 m apart. Where their
  swells cross, they pass through one another. G is the geometry review saw and liked; it is kept as it
  is, but the description above was wrong. This is why it reads as "two thin sheets joined together".
- **Pulled.**
  - The seams draw out and in along it, as a wing's corners are pulled.
  - The seams twist 200–300° along it, so the lobes wind round one another and their layers overlap.
  - Partway along, the seams stand up and down, so from the side the body is seen broad, as a sail.
- **Along it.** It is pinched at its foot, swells, draws in at a waist, swells again, and is drawn out
  downwind into a lifted point.
- **Openings.** Where it is stretched thinnest, the membrane has opened through both lobes, so the
  current passes through. Each opening is an eye-shaped tunnel 1.5–2.3 m long. The mesh's columns
  either side of a lobe's middle follow its rim, so the rim is smooth rather than cut out of the grid.
- **Its course.** Its height follows its lowest point, so the sleeve rides clear of the ground. That
  height is held and smoothed along the sleeve, so the course does not jump as the lobes turn.
  (Without the smoothing, an earlier pass creased and crumpled.)
- **Its film.**
  - Thinner and clearer where a lobe is stretched; denser at its seams and its foot, where it is oldest.
  - Opening rims are free edges, and lit; seams are lit a little, as held lines.
  - Each lobe is its own grid, so its normals part at the seams and the seams read as crease lines.

![E, F and G at seed 28 in Clay: side, then three-quarter](images/28k-efg-clay.jpg)

![G at seeds 28, 7 and 101 (rows): three-quarter, side, low, other three-quarter, Material](images/28k-g-material.jpg)

![The same in Clay](images/28k-g-clay.jpg)

![The same in Silhouette](images/28k-g-silhouette.jpg)

![In the Habitat (M3Z) at about 10 m: E (left) and G (right); 02's first place from its side, obliquely, and its second place](images/28k-g-habitat.jpg)

### Its passes

1. **Three lobes round a sleeve, an open mouth upwind on the ground.** It read as a lumpy duct: a
   blunt, boxy box-section with a cut end.
2. **Two lobes (a lens).** Stronger contrast of swell, with its seams pulled. Better, but low and flat
   on the ground.
3. **Held clear of the ground.** It now flies, but it creased and crumpled. Its centre jumped with each
   lobe's lowest point as the lens turned.
4. **Its height smoothed, its foot pinched, both ends drawn to points.** The creases went.
5. **Openings.** First as a lobe parting from its seam: it could not be seen, because through it you see
   the other lobe's inside. Then as tunnels through both lobes, which read in Clay and Silhouette.
6. **For the Habitat.** Lower (top about 2.8–3.4 m in the study, ×0.8 in the Habitat) and a little
   denser. At first it flew above the colonies, a pale streamer.

### Assessment

- **Closer to the reference than any earlier 02.**
  - Taut, filled lobes with crease seams; ends drawn to points; one long wave.
  - Openings you can see through, in Clay and Silhouette from the side.
  - Nothing reads as a tube or a cushion.
  - From some angles (seed 7 side, seed 28 three-quarter) it reads as one inflated body pulled at its
    corners, which is what the review asked for.
- **At 10 m in the Habitat** it reads as a swollen, translucent billow at the colonies' height, softer
  than E.
- **Limits:**
  - **Openings.** In Material they show mainly as faint lit rims; at 10–15 m they do not read.
  - **Second place.** In the Habitat it is faint, closer to a streamer than a body.
  - **End-on.** Seen end-on (the "low" column) the overlapping lobes gather into a knot.
  - **Section.** It is two lobes only. The reference's several stacked sleeves would need a third seam,
    or a second, smaller sleeve beside the first.
- **Not examined:** growth over time (the growth clock acts on G as on its film, but not on its
  construction); lifecycle events on G; the frame rate in the Habitat with G (G has fewer vertices than
  E or F).

## F: differential inflation (after review of E)

**The review:** E's gesture is right, but it is still a thin sheet folding through space. Its spiral holds
empty space; its tissue has no volume of its own.

### The construction

E's surface becomes the middle of a tissue with two skins. The skins part where the tissue is swollen and
meet where it is thin. The spiral generator is unchanged: it gives only where the tissue's middle lies, and
the swelling is built on it.

**Where it swells follows its matter:**
- **Channels of flow:**
  - its matter enters at its foot and moves along three or four channels;
  - the channels wander along its course and merge and part;
  - where matter flows the skins part, as a slime mould's tubes thicken where the most flows.
- **Cushions:** where matter pools, the tissue swells broadly: where it begins to unroll, and along its
  roll's outer turn.
- **Between:** the tissue is stretched thin, nearly one skin.
- **Its matter along its course:**
  - building from its foot;
  - most where it unrolls;
  - thinning toward its young tip.
- **At its edges and its tip:** one skin. The thin film is kept, and the inner skin fades where the two
  meet, so it is never two films lying together.
- **The current:** it presses its windward face toward its middle, so its lee side swells more.
- **Only into the room there is:**
  - between the turns of its roll, and across its roll, at most 0.85 of the gap;
  - on the inside of a curl, at most 1.6 of its radius;
  - so its turns never pass through each other.
- **Swelling makes room:** F's roll is looser than E's where it is oldest (1.2–1.5 turns rather than
  1.7–2.1), and a little wider. The same draws are used, so its course, turn and twist are E's; its
  section differs.

**Measured:** thickest 0.46–0.63 m at seeds 28, 7 and 101. About 50,000 vertices with its shoot, 50–80 ms.

**What failed first:**
- The first room measure counted the next points along the same curve as "another turn". It held the
  swelling to 0.3 m, and F looked like E.
- Room is now measured by arc length, beyond a metre.

![E (rows 1 and 3) and F (rows 2 and 4) at seed 28, the same cameras: Material, then Clay](images/28k-f-28.jpg)

![Seed 7: E (left three) and F (right three), three-quarter, from behind, side; Material, Clay, Silhouette](images/28k-f-7.jpg)

![Seed 101: the same](images/28k-f-101.jpg)

![In the Habitat (M3Z): E (left) and F (right) at 02's first place: its side at 10 and 15 m; obliquely; along it from its young end; from its source; the second place from its side and obliquely](images/28k-f-habitat.jpg)

### F against the review's priorities

1. **Volume from several angles:**
   - The body is a substantial, cushioned form, readable from every side in the study.
   - In the Habitat at eye level, clearest obliquely and from its ends (6–12 m): its curl is a full,
     padded hood and its body has weight.
   - Square from its side at 15 m the gain over E is small.
2. **Thin film at the edges:** kept. Its edges and tip are single, and the inner skin fades out as the
   swelling does.
3. **One tissue:** channels and cushions merge into the stretched regions through the thickness alone. No
   part is separate and there are no chambers.
4. **The Habitat's language:** the same film, flutes and growth bands. Swollen, it reads denser and more
   bodily than the frills, as an older, fuller organism might.
5. **Oriented by its conditions:**
   - It still grows along the current from its place downwind, and swells to its lee.
   - Nothing turns it toward the visitor.

**Weaknesses:**
- **Its channels:** from some angles, close, they read as a bundle of parallel glass tubes. Fewer, broader
  ones, or ones that merge more, would read as one tissue more easily.
- **Clay:** in places it reads soft and melted. The swelling has no crispness of its own.
- **Its gesture:** its looser roll changes it a little from E at the same seed (seed 7's blade is larger).
- **Square-on and far:** from the side at 15 m it is still mostly its arch.
- **Doubled cost:** two skins double the geometry, though frame time in M3Z is unchanged (8.3 ms median).

**Next, if F holds:** the channel layout as the main lever (fewer, merging, following the curl more), then
its unrolling on the growth clock.

## E: convolute growth (after review)

**The review:** D was closer, but read as one thin sheet of paper bent into an arch. Its visible tendons
explained its shape rather than making it.

**What changed was the construction, not its tuning.** A single grown sheet, however it is held, stays a
sheet. E grows tissue that holds itself up and holds space by how it grows: it rolls.

### What the Habitat's own membranes do

Read from `buildBlooms`:
- columns grow from a foot in the ground, run along it, and rise;
- the curl is concentrated in their youngest part, the crest, which climbs slowly, falls steeply and hooks
  like a wave's lip;
- several crests share one skin.

Their character is growth that curls as it goes.

### E's rule

**Its course:**
- it rises from a source in the ground, arches, and runs on along the current, turning;
- its young end comes lower.

**Its section** is a spiral at every point along the course:
- curvature falls off outward from the rolled inner edge, so the turns nest inside one another and never
  cross (Tait–Kneser: a curve whose curvature only falls winds outward);
- where it is oldest it is rolled nearly twice round: a body, a rolled sheet that holds itself up, with no
  other structure;
- along its course it unrolls, wider and more open, to about two-thirds of a turn at its young end;
- there it narrows to a rounded tip, its lip hooked as the frills' crests hook;
- its section turns about its course as it grows, so the blade wraps the body.

**A younger shoot** grows from the same foot:
- smaller;
- turning the other way;
- unrolled only a third to a half as far.

The organism shows two stages of its own development at once.

**From the family:**
- **Flutes** run along it (M3L's, at a larger scale).
- **Growth bands:** faint bands where earlier flushes ended.
- **Old to young:** dense and doubled at its buried foot, thin and open where young.
- **Unfurling:** it unfurls on the growth clock.

Analytic: about 15 ms a body, about 25,000 vertices with its shoot. No physical solve was needed.

![E at seeds 28, 7 and 101 (rows): Material (three-quarter, from behind, side), then Clay](images/28k-e-seeds.jpg)

![E at seed 28 from six sides: Material, then Clay](images/28k-e-views.jpg)

![E in the Habitat (M3Z), 02's first place: about 6, 10 and 15 m from its side; 10 m from its young end's side; the second place at 10 and 14 m](images/28k-e-habitat.jpg)

![E in the Habitat, along it: from beyond its young end (first place), obliquely, from its source; the second place from its end and obliquely; and 6 m from the side](images/28k-e-habitat-oblique.jpg)

### Its passes

![E's passes: columns curling (a curtain from behind), the first convolute body (too tall, its end cut square), its end rounded and its foot buried, rolled further at its young end](images/28k-e-passes.jpg)

| Pass | Construction | What was wrong |
|---|---|---|
| **1** | **Circinate columns:** the frills' columns, each curling more as it grows, two crests rolled into scrolls | From the side a curling wave; from behind a two-humped curtain; beads in its scroll read as eyes |
| **2** | **Convolute:** the curl moved from along its columns into its section | 3.8 m tall; its young end cut square; its rolled foot showing at the ground |
| **3** | End rounded, foot buried, lower; a younger shoot | In the Habitat its open blade dominated: a sheet again |
| **4** | Rolled further at its young end (two-thirds of a turn), its blade narrower | — |

### Against the review's questions

- **Gesture, and detail up close:**
  - **The gesture:** one body rising, arching, turning, and opening into a hooked, fluted curl.
  - **Up close:** the nested turns of its roll seen through one another, the flutes, and the younger
    shoot still rolled.
- **Continuity, asymmetry, depth:**
  - **One tissue throughout:** no part attached to another; the shoot shares its foot.
  - **Asymmetric:** in handedness, turn and twist.
  - **Depth:** the roll's turns are real layers.
- **A logic that makes the form:** the rolling is both its structure (a rolled sheet stands) and its
  volume. The unrolling is its growth, and the shoot is an earlier stage of the same process.
- **Unfamiliarity:** by angle it suggests a conch, a crozier, a spathe, or a wave's barrel, and is none
  of them.
- **At Habitat distance:**
  - **Along it or obliquely:** its curl and rolled body read at 6–14 m (the second set).
  - **Square from its side:** it reads as a long fluted arch, its roll less evident. That is its weakest
    view, and the Habitat places it so it is often seen that way.

**Weaknesses:**
- **Its side view:** above.
- **Seed 101:** from one side its long body reads as a ribbon.
- **Its flutes:** evenly spaced, a little regular.
- **Height:** it stands 2.6–2.8 m in the study, about 2.1–2.2 m at the Habitat's 0.8: at the anchors'
  height, not above them.
- **Growth clock:** it unfurls on the clock by scaling, as the frills do, not by unrolling.
- **Its shoot:** where its course crosses the first's, the two pass through each other near their foot.

**Next, if E holds:**
- place it so its curl faces the visitor's usual approach (the frills' own rule: turned along the shore so
  their curl shows);
- let flutes vary in spacing;
- unroll it on the growth clock as it grows.

## What it inherits from the family

Read from the code, traits the Habitat's membranes, its residents, 01
and 04 already share, and which 02 now takes:

- **A source in the ground.** It grows from a line in the colony's
  ground, running along it before it rises, as the frills do
  (`buildBlooms`' peel).
- **An age gradient.**
  - Old tissue is dense and doubled: a second skin at its foot, as the
    frills are denser where they fuse with the tissue.
  - Young tissue is thin, wide and open: lace opening toward its end, as
    04's young bodies open most.
- **Free edges lit** (`aEdge`); sway growing toward its young end.
- **Growth over time.** Each part is born after the one behind it
  (`aAnchor`, `aBirth`), so it unfurls from its source as a frill does up
  its columns. 28E's silk and 04 appeared whole.
- **The current.** It is placed downwind as 28E's was, and now its form
  answers too: it grows along the current, and D is lifted by it.
- **Structure in the tissue.** Veins or tendons run from its source, as
  ribs run up the anchors and spans and webs carry 04C′.

Its construction is its own: a grown sheet, not the frills' columns or
04's implicit field.

## The two directions

Both start from the same plan: a source on the ground, 7.5–8.5 m along a
turning course, widening from about 1 m to 2.6–4.4 m. Both are grown by
position-based dynamics: growth lengthens the rest lengths of a sheet's
constraints. The grid is coarse (30 × 11, about 0.3 m a cell), so only
folds of a metre and more can form; it is then smoothed and refined four
times.

### B: growth alone

- **Different rates in different regions:**
  - three veins grow slowly;
  - the tissue between them grows 34–42% more along its course;
  - one side grows more than the other, so it turns over;
  - its young end grows widest;
  - two or three growth centres swell out of the body.
- **Held only at its source.** The veins are stiffer, and there is a
  little weight.

### D: growth with tension and support

- **The same sheet:**
  - its veins are tendons, growing at about half the rate of the tissue
    between them;
  - it roots where its middle tendon touches the ground (a node partway
    along, and its end), as a runner does;
  - its sides are free.
- **The current lifts it** more than its weight, most where it is young
  and on its middle, so it rises between its nodes and each rise is
  higher than the last.
- **The tissue swells** between its tendons (pressure along its normal).
- **A secondary layer:**
  - a smaller, younger sheet grows from its outer tendon;
  - its source is that tendon, so the two are one tissue along it;
  - it grows out, down and back under the primary, by the same rules.
- **Drawn:** its tendons as ribs, a few roots at each node.

![D's passes: legs (first), a tunnel (third), a ribbon wave (fourth), layered (last)](images/28k-passes.jpg)

**D's passes:**

| Pass | What was wrong | Change |
|---|---|---|
| **1** | Many small wrinkles; held up on stalks it read as a table or a tent | A coarse grid; nodes in the ground instead of stalks |
| **3** | Its tendons had no length to spare, so it could not rise; then two regular tunnel arches | The tendons grow; only the middle tendon roots |
| **4** | A clean ribbon wave, flat in section | Wider; sides hang and are lifted less; it swells more |
| **5** | A wide band, still one layer | The secondary layer |

![Seeds 7 and 101, in Clay: B (three-quarter, side), D (three-quarter, side)](images/28k-seeds.jpg)

## Review

| | B, growth alone | D, growth, tension, support |
|---|---|---|
| **Grown, not shaped?** | Yes: its form comes from the growth field; unfurls from its source | Yes, and the logic is legible: tendons, nodes, lift and the young end's rise read as causes |
| **Volume?** | The most: one large billowing body | Real volume under its arches and between its two layers; less mass than B |
| **Hierarchy?** | Weak: veins barely read, its lobes read as lumps | Clear: tendons, then the primary, then the secondary layer; old to young arches |
| **Old to young?** | In density and width; not in form | In density, width, openness and height: each arch higher and wider than the last |
| **Family?** | In material and source; its form reads as cloth | Closer: tendons as ribs, rooting in the ground, a frill-like rising young end |
| **At Habitat distance?** | Reads strongly, as one billowing cloud: taller than the anchors, heavy | Reads at 6–15 m as a wave rising, landing and rising again, its young end a sail; at the anchors' scale |
| **Elegant?** | From some angles a clean single arch; from others an amorphous drape; seeds 7 and 101 read as a handkerchief | Mostly. From some angles compact; seed 101 lower and flatter; seed 7 a twisted loop that verges on tangled |

**D is the stronger direction.** Its form has causes you can see: what
holds it (tendons, nodes), what lifts it (the current), what it grows
toward (its young end). That gives it hierarchy and an old-to-young
sequence B lacks.

B shows what growth alone does: it gives volume but not organisation. At
every seed it settles into a drape.

D is in effect the hybrid: B's growth field, organised by tension and
rooting.

**D's weaknesses:**
- Its read depends on the angle: from the side of its turn it folds
  compact.
- It varies widely by seed (101 low, 7 tangled).
- Its tendons are drawn from the start of growth rather than growing with
  the tissue.
- Its secondary layer is one sheet; a second could grow from its other
  tendon.
- Its arches were tunnels until its sides were freed. That edge is close.

**B's weaknesses:**
- It reads as cloth (ghost, handkerchief).
- Its growth centres read as lumps.
- It stands taller and heavier than the anchors in the Habitat.

**Into Habitat integration?** D, after one more pass:
- steady its variation by seed;
- let its tendons grow with it;
- keep its height to the anchors'.

B is a reference, not a candidate.

## Checked

- **Generation, in node, seeds 28, 7 and 101:** no NaN. About 0.2 s each
  for B and D (the secondary layer adds a little); about 4,100 vertices a
  sheet.
- **The study:**
  - the three side by side at seed 28 in Material, Clay and Silhouette;
  - B and D three-quarter, side and above;
  - seeds 7 and 101 in Clay;
  - growth at six points on the clock.
- **M3Z:**
  - 28E, B and D at both 02 places, at about 6, 10 and 15 m;
  - grown by the grow worker, each shown as it arrives.
- **Lint and build:** no new warnings; the build passes.
- **Unchanged:**
  - **`sheetSolver.js`:** its new options are off unless given, so 28B
    to 28E's sheets solve as before.
  - **M3T:** its silks are built as before; M3Z's 02 places come from
    the same rule.
- **Not checked:**
  - **Frame time in M3Z.** Each 02 is about 10k triangles.
  - **Walking under D's arches.** The presence meets its films, not its
    structure.
  - **More seeds than three.**
