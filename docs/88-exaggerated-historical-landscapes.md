# 88. Exaggerated historical landscapes: the endpoints (C05)

> **Status: exploratory study; visual direction not approved (2026-12-03).** Your review: it reads as a grey overlay
> on the purple landscape. The faded ground loses depth, the frosted membranes turn too white, and the renewed area
> lacks chromatic richness. The audit and the separation of current vitality from historical memory are kept. C05's
> visual development is paused for a world-wide chromatic exploration (Study 89, C06-A).
>
> These are staged art-direction prototypes, not a procedural mapping. Each place's endpoint comes from its history signals in the stored run, deliberately exaggerated. The
> ecological rules and W2 are unchanged. The sky and global atmosphere are unchanged. Study 87 is kept as a checkpoint
> (`cdb7673`), not approved.

*2026-12-03 · Phase II, C05, research branch, ahab12 only, uncommitted. The current-vitality and historical-memory
signals and the approved ground-skin softening are kept.*

## Persistent

![Persistent: colony 3, alive throughout, world 6 h](images/c05l-study88-persistent.jpg)

The Habitat as it is: the living reference. It is clear, translucent, fluid and gently chromatic. Nothing here is
modified.

## Renewed

![Renewed: colony 2, settled again after 220 minutes empty, world 6:20:30](images/c05m-study88-renewed.jpg)

The colony's own structures have stood through a long absence. They are faded and frosted: pale, matte, their held
light gone, the ground under them weathered. Its new life is a single young membrane, which stays clear, delicate and
a little richer, a glacial blue-violet. Its warm stalk is its own exchange accent, kept.

## Abandoned

![Abandoned: colony 7, silent for 5 h 12 min, world 6 h](images/c05n-study88-abandoned.jpg)

A once-living place become a silent ruin:
- its ground and deposits faded to pale lavender, cool grey-blue and weathered pearl;
- its arches, beads and tissue pale and still;
- its formations frosted and cloudy, their inner light and glints gone.

The living violet world goes on beyond it.

## From above

![From above: colony 7 (abandoned, left), 5 (renewed at 6 h, centre), 4 (persistent, right), world 6 h](images/c05o-study88-elevated.jpg)

The faded places sit among the living ones as pale, quiet ground with frosted structures. Their edges are soft, and
it is a loss of colour, not a colour code.

## The audit: what dominates a view

How much of each visitor view each kind of element draws (the share of pixels that change when it is hidden; they
overlap, so they don't sum to 100). The views are those of Studies 87–88 at world 6 h.

| Element | What it is | Share of a visitor view | Read history before Study 88 |
|---|---|---|---|
| Terrain | generated landform, permanent | 61–67% | no (Study 86 tinted it) |
| Water, sky and air | global | about 30% | no; kept consistent (C06) |
| Each colony's own architecture: bloom films, bridgework sheets | generated per colony at world creation, permanent, not living (never ends) | 7–33% | no (Study 87's young-film boost reached them by mistake; now limited to residents) |
| ... its tissue (ground skin with veins), arch and bloom solids, beads | the same | 4–11% | no; only the solids' mint glow already follows whether a site is live |
| Deposits: residue infusion, ground skins | matter's record | 3–10% | yes (Studies 86–87) |
| Accreted formations | grown from accumulated matter, permanent | 1–3% | yes |
| Residents | living | 0.5% or less | yes |

**So in a place empty for five hours, over 90% of the frame looked as alive as a living place.** The terrain, the
colony's architecture and the water stayed the same. Study 87 changed only the elements that together draw about a
tenth of a view, which is why it was nearly imperceptible.

**The architecture can carry a place's history without becoming something else.** It is the colony's permanent
body, so when the colony has gone its structures stay, as a ruin. Only their material state follows the colony's
life. Nothing about what they are or how they behave changes.

## How the endpoints are staged

**The signals** come from the stored run at world 6 h (doc 87): vitality, absence remembered and silence. Two
endpoints derive from them:
- **abandoned:** absence remembered, nothing living now;
- **renewed:** life back on remembered ground.

**Applied, exaggerated, to:**
- **the ground:** faded, a slow frost variation within it;
- **deposits:** weathered pearl;
- **ground skins:** pale mineral;
- **formations:**
  - abandoned, every body: frosted, cloudy, mineral, its light gone;
  - renewed, its old bodies the same; its young bodies clearer and richer;
- **the colony's architecture:** a ruin's material, its held light gone, its alpha unchanged;
- **residents in a renewed place:** young growth, clear glacial blue-violet.

**Persistent places have no remembered absence, so nothing changes there.**

**The renewed image is staged at colony 2, at world 6:20:30.**
- At 6 h, colony 5's only young resident was dormant until it ended, so no young growth was visible there.
- Colony 2 is settled again at minute 376, after 220 minutes empty. Its signals were set to renewed for this image
  (vitality 0.35, absence remembered 0.90, silence 0).
- The world itself is the stored run's world. The page's living counts match the run at 6 h for every colony.

## Assessment

**The three places are now distinguishable at visitor height without labels.** Abandoned is faded, pale and silent.
Renewed sets clear young growth against frosted old structures. Persistent is the living Habitat. None is more
saturated than life.

**Weak (honest):**
- **The frosted formations and old sails read quite white.** The large old sails in the renewed image look like smooth
  frosted acrylic. To read as weathered mineral, not plastic, they need surface (frost grain, worn edges).
- **The residents that died in the abandoned place keep their violet** (lower right of its image). The endpoint does
  not touch residents.
- **The ground fades by region** (the soft partition around each colony), not yet by its matter.
- **The young growth is small:** a single resident. Its clear colour reads mostly close up.
- **Stills only.** Stillness versus activity is untested in motion; the water is unchanged.
- **Performance is not measured.** The field is now in every film, solid, tissue and halo material.

## Next (approval needed)

1. **The targets:** keep, push further, or pull back. Then refine the old structures' surface (frost grain, worn
   edges) and decide whether the dead residents' traces fade with their place.
2. **The procedural mapping:** interpolate between the endpoints from vitality, absence remembered and silence. Let
   the ground follow its matter rather than a region.
3. **A walk** through the three places.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/historyField.js`: the endpoints (`historyEnds`), the ruin material (`historyRuin`), how faded a
    colony's structures are (`historyFaded`), and the `S88` look;
  - the endpoints in `lib/formMaterial.js` (architecture films, solids, tissue, halos; residents' young growth),
    `lib/accretedMaterialV8.js`, `lib/accretedMaterialV7.js`, `lib/residuePatch.js` and `components/Terrain.jsx`;
  - `Habitat.jsx`: `?history=S88`.
- **To view:** `/habitat/ahab12?at=21600&history=S88`. `window.__history.apply('S88' | 'now')` switches live.
- **Images:**
  - `images/c05l-study88-persistent.jpg`, `c05m-study88-renewed.jpg`, `c05n-study88-abandoned.jpg`,
    `c05o-study88-elevated.jpg`;
  - `c05p-study88-as-it-is.jpg`: the same views today, for reference.
- **Captures:** `research/c04/capture/study81-83/farewell.mjs`, modes `c88` (the audit and endpoints) and
  `c88renewed`.
- **Compute:** about 18 minutes of rendering, one headless page at a time: six loads at world 6 h, three of them
  stepped on to 6:12 or 6:20. No simulation batches.

![The same four views as the Habitat draws them today](images/c05p-study88-as-it-is.jpg)
