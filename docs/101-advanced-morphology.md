# 101. Advanced morphological exploration (C06)

> **Status: checkpointed as an exploratory design study (2026-12-06), not a finalized or approved implementation.**
> - **Reviewed:** the grown course is a meaningful improvement, to be preserved as a promising morphology.
> - **Of most interest:** the foraging veil's generative principle (Study 102).
> - Isolated clay studies and one contextual preview, behind `?anatomy=M` (`react-app/src/lib/tissueAnatomy.js`,
>   `tissueMorph.js`).
> - Study 100 was checkpointed first (`9cc7ba3`) as a preliminary geometry exploration, not visually approved.

Visual simplicity does not mean geometric simplicity.

## What the native forms do that ours did not

A survey of the 28-series and C01 code and documents found that the native forms get their richness from how they
are made, not from added detail.

**Grown sheets** (`sheetSolver.js`: position-based dynamics):
- Growth varies across the sheet: margins grow faster than the middle, veins barely grow, and lobes form where the
  tissue is most mature. The sheet folds of itself.
- It is solved on a coarse lattice of about 0.3 m, so only large folds can form, then refined and drawn four times
  finer.
- It is held where it rises, and at nodes and midline supports.
- It has self-contact, second skins, and second layers that curl under from a margin.

**Implicit cellular shells** (`morphologyCellular.js`, `isosurface.js`):
- Chambers fused into one body by a smooth union.
- A thin two-faced shell, with walls between chambers and chambers held inside.
- Openings whose rims are rolled by the blend.

**Arrangements:**
- Whorls: frill members in a loosening spiral, kept apart by contact.
- Grown courses: banked sheets laid along a course.

**Studies 99 and 100 used none of this.** They were swept or radial parametric surfaces: one sheet, one outline, one
fold.

## References and principles

These references were read for their structure, not their surface:

- **Floraform, Nervous System** ([blog](https://n-e-r-v-o-u-s.com/blog/?p=6721)): a triangle mesh grown by distance
  from an edge or growing zone, held by springs, bending and collision, its edges split as it grows. Global form comes
  from where it grows.
- **Saccharina latissima, Annals of Botany** ([paper](https://academic.oup.com/aob/article/133/1/183/7477476)):
  - growth from a basal meristem;
  - holdfast, stipe and blade;
  - the oldest tissue at the tip, eroding there;
  - wavy rims and a blistered surface that vary with exposure.
- **Foliose lichens, ANBG** ([page](https://www.anbg.gov.au/lichen/what-is-lichen.html)): a layered thallus, held by
  scattered rhizines or only at its centre, its margins free and both surfaces visible.
- **Cestum veneris, Scripps zooplankton guide**
  ([page](https://sio-legacy.ucsd.edu/zooplanktonguide/species/cestum-veneris)): an extremely flattened band, about
  0.8–1.5 m long, with its comb rows along one side and its mouth on the other.
- **Radiolarians** (UCMP Berkeley, [morphology](https://ucmp.berkeley.edu/protista/radiolaria/radmm.html), via search):
  - one to three concentric latticed shells;
  - joined by radial beams, which may carry on outward as spines;
  - smaller spines growing from the nodes between pores.
- **Hexabranchus (Spanish dancer)** (Plazi treatment, via search): the mantle margin is rolled at rest and flared when
  it moves. As it grows, the mantle expands sideways and rolls.
- **Lobate ctenophores, Mnemiopsis** (Naturalis and other summaries, via search): a body compressed in one plane,
  expanded into two large oral lobes around a funnel, with small flaps (auricles) that draw water through the space
  between the lobes. The negative space is functional.

The paper and the pages were reachable. The search-result summaries are secondary.

## Four methods, developed

![Development: what each method produced, and why it was kept or dropped](images/c06-s101-development.jpg)

- **A. Outgrowth from the arch's skin** (the native solver).
  - **Method:** a region of the arch's own outer surface, laid on it by projection along its normal. It is held across
    part of the region, remembers the parent near that hold, and grows by a field.
  - **Variants:** two growth centres with a vein, a growing margin, or a basal meristem.
  - **Result:** a crumpled cloth, an awning, and a clean bracket shelf.
  - **A variant with holds and pressure:** the arch's skin lifting between rhizine-like holds, opening in windows. It
    barely lifted, and the arch's surface beside the site is only a narrow leg.
  - **Kept as a lesson.** On this cellular parent, a region of skin can make a bracket but not an organism.
- **B. Foraging veil** (space colonization and a smooth union in 2D).
  - **Method:** a branching skeleton grown toward real residue cells. The union's radius depends on age, so young
    branches web into a fan, and older ones open into veins with windows.
  - **Result:** a genuinely new topology that answers the matter's distribution (a stalk to one fan, a delta, a Y), but
    it is flat and reads as a 2D dendrite.
  - **Proposed:** solve it with the native grower, veins as tendons and the web rising between them. Not built.
- **C. Budding chain** (the native cellular grammar: chambers, shell, walls, rolled mouths).
  - **Result:** too close and too fused, so it became a worm. The thin shell was finer than the mesh, which speckled.
  - **Dropped.**
- **D. Grown course** (the native grown-course grammar, Study 28K and C01): **the strongest.**

## The grown course

![The grown course: low and raised views, the free-tongue variant, and its growth and giving](images/c06-s101-course.jpg)

**Construction:**
- **Laid:** a 9 × 16 lattice of about 0.1–0.17 m, along a course from a seam on the arch's skin (beside the site,
  0.8–1.0 m up). The course leaves along the arch's own outward direction and arches out over the release site:
  - **Bridge:** it comes down to root in the ground beyond the site.
  - **Free tongue:** it reaches out and curls up.
- **Held:** at its seam, and at its rooted end in the bridge.
- **Grown:**
  - its margins grow more than its middle, so it saddles;
  - its midline is a vein that barely grows and stays stiff;
  - a lobe swells where it is most mature (62–70% along);
  - its young tissue is slightly lighter than air.
- **Solved:** 260 steps, then smoothed and refined five times finer with a B-spline.
- **Second layer:** laid as an arc from one margin, held along it, its free edge grown so it curls under. This is
  C01's and 28K's own `secondLayer`.
- **Growth and giving:** growth extends it along its course from the seam. Giving withdraws the youngest first (the
  second layer, then the far end), back toward the arch.
- **Openings: none.**
  - Punched windows read as a face (the native film's own rule: never a pair of holes).
  - Small openings stretched along the growth at its tip read, at this scale, as a torn fringe.

### Against the native forms (the same clay)

![Colony 9's native architecture in clay, with and without the course](images/c06-s101-native-compare.jpg)

### In the Habitat at 6:30 (the arch's own film)

![Native, with the course, tinted; side and raised; isolated](images/c06-s101-context.jpg)

## Self-critique

- **As sophisticated as the native Habitat?** Partly.
  - It is built by the same grammar as the native grown membranes, and stands beside the 02 blade without looking
    elementary.
  - It is nowhere near the cellular arch, whose fused chambers, inner walls and rolled openings remain the richest
    form here.
- **Internal morphological relationships?**
  - Some: a held seam, saddled margins, a vein, a lobe, a curled second layer, a rooted end.
  - The second layer barely reads, and the lobe is soft.
- **Developing tissue, or modelled object?** Developing. Its form comes from where it is held and where it grows, and
  the sequence shows it leaving the arch and reaching the ground.
- **Organized complexity?** Yes, a few elements, each with a reason. But from above or close in, it can read as a
  twisted band or a draped cloth.
- **Compelling without explanation?** Its gesture is, from low and side views. In the Habitat's film it is quiet,
  like every smooth sheet of this material; the tint is what shows its form.
- **Meaningfully different from 99 and 100?** Yes: it is grown rather than swept, continuous with its parent, and
  rooted where it gives.
- **Still missing:** cavities and openings that read as anatomy rather than holes, and a second region of a different
  kind.

## Next (your call)

1. **Join D and B into one organism.** The course comes down from the arch and, where it roots, opens into the
   foraging veil toward where the matter lay, solved with veins as tendons so its web stands between them. That is one
   body with differentiated regions:
   - held on the arch;
   - arching course;
   - ground network;
   - advancing fan.
2. **Openings as anatomy:** a mouth or a funnel between two lobes of the course (the ctenophore's principle), not
   holes cut in a sheet.
3. **If the cellular grammar is tried again:** fewer, larger and unequal chambers, a finer mesh for the shell, and real
   mouths.

## Process

- **Captures:** about twelve isolated still runs at an early world time (15–18 s each), one 6:30 still run (208 s),
  and no video.
- **Native survey:** delegated to a code-reading agent; its findings were checked against the code here.
