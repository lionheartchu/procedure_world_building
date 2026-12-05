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
