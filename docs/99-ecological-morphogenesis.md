# 99. Ecological morphogenesis: a grammar for temporary tissue (C06)

> **Status: checkpointed as an exploratory morphology grammar (2026-12-05).** The direction is welcome, but the generated tissue
> was hard to identify in the comparison images (Study 99B).
> - A small morphology grammar for temporary tissue, behind `?anatomy=g` (`react-app/src/lib/tissueAnatomy.js`).
> - Its real input is colony 9's gathering field, from C2's nurse run. Two further conditions are staged.
> - Nothing is simulated or integrated; without the flag, the page is as before.
> - Study 98C was checkpointed first (`293b8d1`) as the preferred exploratory aesthetic direction.

Ecological rules can be complex; visual expression can be simple.

## 1. How Study 98C's form was determined

| | |
|---|---|
| **Authored geometry** | Length 3 m, half-width 0.6 m, cupping 0.2, margin roll 0.2, twist 1 rad. The spine's angles (86° at the root, about −20° at the tip), the width profile, the body range, the 18% remnant, the softness of the dissolving front. |
| **Procedural construction** | A spine integrated from an angle profile, with a cross-section swept along it: width profile, cupping, rolled margins, twist. Growth as unfurling: length, then width, then cupping. Giving as bowing and thinning, with a receding front clipped smoothly. |
| **From the arch** | The root (the arch's point nearest the site), its material (shared), its body range, and the "open" direction (from the arch's centre through the site). |
| **From the ecological episode** | The release site and its time (pioneer #7, 6:31), and the newcomer. Nothing of how much the store held, or where it came from. |
| **For the camera** | Its sideways turn (−77°) into the arch's opening, its blade twisted toward the view, its rolled margins and fuller body. This film shows only where it grazes the eye. |

**In short:** 98C's form was authored and posed for one camera. The ecology gave it only a place and a time.

## 2. What the native morphology already says

The Habitat's membranes share a growth grammar (Study 28K; also Study 28B and C01's grown Core):
- **A source.** Tissue grows from a line in the ground, running along it before it rises, as the frills do.
- **A direction.** It grows along a current, so the further along it is, the younger.
- **An age gradient.** Old tissue is dense and anchored; young tissue is thin, wide and open.
- **Folds only from growth.** Where its margins grow more than its middle, the sheet buckles, at the large scale only.
- **Held and settled.** It is held where it rises from the ground, and settles by its weight and the ground it grips.

These are principles, not shapes. Temporary tissue can follow them without becoming another arch.

## 3. The grammar (`?anatomy=g`)

**Inputs:**
- **The attachment** (from the arch): the parent's point nearest the release site, and the direction of the
  parent's surface there.
- **The gathered matter** (ecological data for colony 9; staged otherwise):
  - its direction from the attachment;
  - its concentration κ, from 0 (dispersed) to 1 (concentrated);
  - its mean distance;
  - the amount held, M.
- **The release site** (from the episode).

**Rules:**
- **Heading.** It leaves square to its parent and turns toward its source over its first two-thirds, in proportion
  to how concentrated the source is.
- **Extent.**
  - Its area is 31 m² per unit held (authored).
  - Its elongation is 1 + 4κ: concentrated makes it long and narrow, dispersed short and broad.
  - It never reaches further than 0.9 of its source's distance.
- **Rise.** A concentrated source raises a blade (up to 77° at the root). A dispersed one keeps it low, running along
  the ground first (17°).
- **Outline.** A blade, widest at mid-length, when concentrated; a fan, widest toward its young end, when dispersed.
- **Age.** Dense at its attachment, thin at its tip, within the arch's own body range.
- **One fold.** Cupped with its margins rolled, as much as it holds.
- **Giving.**
  - It turns from its source toward the release site, and bows.
  - It dissolves youngest first, from its tip.
  - Its oldest part remains at its attachment, beside the release site.

**Not yet inputs:** terrain slope and the free space around it, beyond a ground clamp and the reach limit.

## 4. Three conditions, one grammar

| Condition | Source | κ | Held | Form |
|---|---|---|---|---|
| **A, real:** colony 9's band, gathered 0–6 h | 118° from the arch's foot, 3.7 m | 0.99 | 0.114 | A 3.3 m blade, rising toward its source |
| **B, staged:** dispersed | 200°, 3.7 m | 0.15 | 0.114 | A 2.4 × 1.5 m fan, spreading low along the ground |
| **C, staged:** scarce | 20°, 2.4 m | 0.75 | 0.045 | A small blade, 2.2 × 0.65 m |

**The real input** comes from the recorded residue maps of the nurse run:
- colony 9's band held 0.134 at 0 h and 0.020 at 6 h;
- the 0.114 taken matches C2's store at 6:25 (0.116);
- all of it lay in one direction from the arch's foot (κ 0.99);
- the release site lies 35° from that direction.

![The same grammar under three conditions, visitor height (eye 1.6 m, 5 m away), and A giving](images/c06-s99-grammar.jpg)

## 5. Assessment

**Meaningful diversity: yes, between A and B.**
- They are clearly different forms of one family: a rising blade toward a concentrated source, and a low fan where
  matter was dispersed.
- The difference comes from where the matter lay, not from a random shape.
- C shows that scarcity makes little tissue. That is honest, but small forms are hard to see.

**Visitor height.** A and B read from the side at 5 m. From 98C's low camera they don't, because their headings now
come from data, not from the camera. That is the point.

**Weaknesses:**
- **Only colony 9 is real.** B and C are staged.
- **The real data alone doesn't show the range.** Colony 9's matter lay in one place (κ 0.99).
- **Terrain and free space aren't inputs yet.**
- **The constants are authored:** area per unit, profiles and angles.
- **A crowds its neighbours.** It reaches toward its source close to colony 9's other films, so near its root the
  view is busier than in 98C.

## 6. Motion preview: attempted, not delivered

I rendered one 30 s preview of example A from its visitor-height view: the world held at 6:30, then simulated
6:30:20–6:34:30.

The camera had been chosen from stills at an early world time. At 6:30, residents' films stand right in front of it,
so the organ is lost in the foreground throughout. The clip stays in the scratchpad, not in the previews folder.

**Next time:** choose the camera from stills at the episode's own time.

## Process

- **Captures:**
  - two still runs at an early world time, about 16 s each;
  - one motion render, 900 frames, about 250 s (not delivered).

## Study 99B: morphology review and spatial clarity (2026-12-05; checkpointed as a successful diagnostic study)

The direction is welcome, but in Study 99's images the generated tissue was hard to find. This part shows what the
grammar, unchanged, actually generates.

### The generated forms

**Plan and side, at the same scale.** Exported from the page; the arrows are each source's direction times its
concentration.

![Plan and side views of A, B and C](images/c06-s99b-plan.png)

- **A, real source.** A 3.3 m blade, rising steeply from the attachment to 1.7 m and arching toward where its matter
  came from (118°).
- **B, staged, dispersed.** Its source direction barely counts (κ 0.15). It follows the arch's outward direction as a
  2.4 × 1.5 m fan, 0–0.5 m high, widest at its far end.
- **C, staged, scarce.** It leaves along the arch's outward direction and hooks toward its source (20°). It is small:
  2.2 m long, rising to 0.9 m.
- **The release site** lies 0.34 m from the attachment, inside A's and C's footprint at their root.

**Isolated: clay on a neutral ground** (review only). A 1 m grid, the attachment (dot), the source (arrow) and the
release site (ring); a high oblique and a lower view (m2), the same cameras for all three.

![The generated tissue alone](images/c06-s99b-isolated.jpg)

**In the Habitat at 6:30: native, with the tissue, and tinted** (the tint is a review aid only). Same camera, same
world state.

![Native, with, tinted](images/c06-s99b-compare.jpg)

**Why it was hard to see:** from this high view the arch's own film is all but invisible, and the tint is what shows
the forms. In lower views, against the dark distant band, A reads as a translucent arc.

### The ecological relationships

**What is ecological reasoning,** an analogy rather than a simulation:
- **Concentrated matter:** the source is one place worth reaching toward. Extending toward it shortens the way from
  where the matter lay to where it is held, so the organ's length points to its source.
- **Dispersed matter:** there is no single place. A broad surface near the attachment covers more of the ground
  around it: spread, not reach.
- **What this sets:** heading, elongation and outline (blade or fan). They are the plan form, set by the matter's
  distribution.

**What is authored:**
- **The height.** Concentrated forms rise steeply, up to 77° at the root; dispersed ones stay low. Nothing in the
  ecology asks for that. The residue lies on the ground, so reaching toward it argues for extending low, along the
  ground, not rising. The rise was chosen because a rising blade reads as reaching, and the rising 98C spathe was
  liked.
- **The constants:** area per unit of matter, the profiles, the single fold, the remnant.

**Height and spread could have separate functions** (a proposal, not implemented):
- **Spread** (plan: direction, length, breadth) follows where the matter lay. Concentrated makes a long, narrow runner
  toward it; dispersed makes a broad fan.
- **Height** (rise, fullness) follows how much it holds. A full organ stands; an emptying one lowers. This is the
  Habitat's existing body language: release bows, dormancy folds lower, only ending lies down. Giving already lowers
  the organ as it empties.
- **What this would give:** colony 9's real case (concentrated, much matter) stays a rising blade. A concentrated
  source with little matter becomes a low runner, and a dispersed one with much matter a broad, standing fan: four
  members of one family instead of two.

### Motion preview (example A)

The camera was chosen from stills at the episode's own time, 6:30. From the west-north-west, about 2.3 m above the
ground, A rises against the dark distant band, above the release site.

The clips are in `docs/presentation/previews/`:
- **`s99b_technical_colony9-grammar-A-habitat_staged-30s.mp4`** (clean): A grows, holds, turns and dissolves, and the
  newcomer forms. The world is held at 6:30, then simulated 6:30:20–6:34:30. The organ and its pace are staged.
  Ambient motion runs at half speed until 14 s.
  - **Not distinguishable throughout.** In the arch's own film the organ is faint. It reads where it arcs against the
    dark band, not near its root.
- **`s99b_technical_colony9-grammar-A-habitat-tinted_staged-30s.mp4`** (review aid): the same sequence with the
  generated tissue tinted, so it is distinguishable throughout.
- **`s99b_technical_colony9-grammar-A-isolated_staged-22s.mp4`** (review aid): the growth rule alone, in clay, from the
  same camera. A rising blade arches toward its source, then dissolves from its tip to a remnant at its attachment,
  beside the release site.
  - **Imperfect isolation.** After the first second, the Habitat's frame loop reapplies its fog and background tint and
    re-shows one native shape at the frame's edge.

### Assessment

- **The current family has two clear members,** a rising blade and a low fan, plus a small hook when matter is scarce.
  All are single, smooth surfaces with one fold. In plan they differ as the matter's distribution says. In height
  they differ by an authored rule.
- **The low fan is a different spatial character:** close to the ground, spreading rather than reaching.
- **Rendered in the arch's own film, any of these forms is faint.** From above it is all but invisible; it reads
  where it grazes the eye against a dark background. That is a property of this material, not of the grammar.
- **Not changed in this part:** the grammar, its inputs and its constants. Terrain and free space wait for your
  review of the family.

**Process:**
- **Captures:**
  - exports and isolated stills at an early world time, about 15 s each;
  - the Habitat comparison at 6:30, about 207 s;
  - two 30 s renders at 6:30, about 250 s each;
  - one isolated animation, 37 s.
- **Diagnostics added** (review only, `?anatomy=g`): `tint`, `isolate`, `exportForm`, and the fixed cameras `rv`, `m1`
  and `m2`.
