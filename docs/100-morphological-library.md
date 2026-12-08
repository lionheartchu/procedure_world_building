# 100. Morphological library: growing continuous tissues (C06)

> **Status: checkpointed as a preliminary geometry exploration (2026-12-05). Not visually approved; not to be integrated.**
> Reviewed: understandable, but far too elementary (curved sheets, bowls, fins, twisted ribbons). Visual simplicity does
> not mean geometric simplicity (Study 101).
> - Three families of continuous temporary tissue, behind `?anatomy=L` (`react-app/src/lib/tissueAnatomy.js`).
> - Shown in neutral clay with colony 9's arch as a ghost, at one scale, from one three-quarter and one side camera.
> - Not integrated into the Habitat, and nothing simulated.
> - Study 99B was checkpointed first (`23aeb15`) as a successful diagnostic study.

Ecological rules can be complex; visual expression can be simple.

## What the references give (principles, not shapes)

- **Foliose lichens:** one continuous body, attached across part of a surface, whose free margins unfold and lift.
- **Kelp and sea lettuce:**
  - an anchored region and a free one;
  - asymmetric growth;
  - margins longer than the body, so they wave.
- **Venus' girdle:** a single transparent band given its whole form by its path, its torsion and its changing width.
- **Floraform:** global form from local differences in growth. Here only at the large scale: an excess of length along
  a margin becomes a few broad waves, never ruffles.

All four meet Study 28K's own grammar: a source (what is attached), an age gradient (attached and old to free and
young), and folds only from growth.

**The shared rule:** a margin that grows by a fraction e more than the line it borders must leave its plane. Kept to
n broad waves, their amplitude is (ℓ / πn)·√e. Growth runs from what is attached outward; dissolution takes the
youngest first, so the attachment remains last.

## Three families

### 1. Surface extension: weakest

![Surface extension: broad lip, long flange, separating lobe](images/c06-s100-extension.jpg)

- **Attachment:** a line across the parent's surface: the arch's leg beside the release site, 0.7–1.0 m up, length
  `att`.
- **Growth:**
  - it first continues the parent's own surface (`hug`);
  - then its free part peels away, by up to `peel`, more toward one end (`skew`);
  - its outline is longest toward that end;
  - its margin's excess `e` becomes `n` broad waves.
- **Variations:** broad lip, long flange, separating lobe.
- **Giving:** its margin recedes to the line and it lies back onto the parent: reabsorbed.
- **Assessment:** clean, but it reads as fins standing on the arch. The arch is a cellular shell, so a straight line
  and a lobe don't truly continue it. To do that, it must grow from the parent's own mesh (its boundary, or a region
  of its surface). Projecting every point onto the shell instead carried its facets into the tissue and crumpled it.

### 2. Ground mantle: strongest

![Ground mantle: one lifted side, two raised lobes, rolling saddle](images/c06-s100-mantle.jpg)

- **Attachment:** a core on the ground beside the arch's foot (`att` of each radius, varying around it).
- **Growth:**
  - it spreads radially in a lobed outline made of a few low harmonics, asymmetric (`asym`);
  - beyond the core, its free margins lift by `H` in one or two directions (`lift`);
  - its margin's excess becomes a few broad waves.
- **Variations:** one lifted side, two raised lobes, rolling saddle.
- **Giving:** the free margins recede toward the core and lower; the attached core remains last.
- **Assessment:** continuous, low, sculptural, and no longer a leaf. Its character is spreading, not reaching, which
  is close to the low fan you liked. The lift's direction and the spread's extent are natural places for Study 99's
  ecological inputs later: where the matter lay, and how much was held.

**Motion study:** `docs/presentation/previews/s100_technical_mantle-growth-dissolution_isolated-20s.mp4` (20 s).
- It spreads, lifts its side, holds, recedes to its core, and leaves a remnant at the arch's foot.
- After the first second the Habitat's lavender tone returns. It appears to be applied after the scene renders, so
  isolation can't hold it back.

### 3. Ribbon: elegant, distinct

![Ribbon: high loop, low S, flaring from the arch](images/c06-s100-ribbon.jpg)

- **Attachment:** two anchors, ground to ground, or from the arch's surface to the ground.
- **Growth:**
  - a band along a smooth path (rise `H`, sideways sway);
  - its frame carried along without spin, then turned by `twist` along its length;
  - its width varying (narrow at the anchors, broad mid-way, a third harmonic).
- **Variations:** high loop with a half twist, low S with a full twist, flaring from the arch.
- **Giving:** from its apex (its youngest part) outward, receding to its two anchors.
- **Assessment:**
  - **High loop:** echoes the arch.
  - **Low S and the flaring band:** more novel. They are single surfaces with a real three-dimensional silhouette
    and no layers.
  - **Later:** its two anchors could be the attachment and the release site, a band that ties the parent to where
    matter is given.

## Next (your call)

- Develop the mantle: one variation in the Habitat, in the arch's own film, from a camera chosen at the episode's
  time.
- Decide whether the extension is worth growing from the arch's own mesh.
- Map Study 99's inputs only where they mean something: for the mantle's lift and extent, and the ribbon's anchors.

## Process

- **Captures:** two isolated still runs (nine forms), one family reshoot, and one isolated animation; about 15–35 s
  each, at an early world time.
- **Diagnostics added:** the ghost parent, and isolation enforced before each render.
