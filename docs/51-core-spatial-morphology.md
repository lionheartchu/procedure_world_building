# 51. C01: the Core as an accumulated place (spatial morphology study)

*2026-11-29 · a study for design review, not a mechanism.*

**What this is.**
- Three formations, each **hypothetical**, on the central island, each on its own route:
  - `/habitat/c01s` (A);
  - `/habitat/c01r` (B);
  - `/habitat/c01f` (C).
- Each route is `/habitat/b03final` exactly, plus one formation.

**What it is not.**
- Nothing in the simulation makes or reads them.
- B03 and every accepted system are unchanged.
- S01's resource balance and the accumulation mechanism are deferred.

**Code.**
- `lib/coreSite.js`: the three distance fields, the mesh and the volume, built in a worker.
- `lib/coreSiteMaterial.js`: the Core's glass, turned to layered ice and mineral.
- `components/CoreSite.jsx`.

---

## 1. Where matter actually is (before prototyping)

![spatial analysis](images/c01-spatial-analysis.png)

*Top row, at arrival:*
- terrain and water;
- the sediment history (precomputed, seed 12);
- the simulated residue;
- the B03 network.

*Bottom row:*
- the simulated residue at 10, 40 and 120 minutes (same seed; pink rings are dead residents);
- the combined actual field: residue at 2 h, plus the dead, plus the network.

**Observed.**
- **Terrain.** Five landmasses divided by shallow channels.
  - The central island (colonies 4, 5, 7) is a low dome, about 0.7 high between 4 and 5.
  - It lies about 13 from the arrival and faces it across the channel.
- **Sediment history.** Broad over all land: it does not single out a place.
- **Simulated residue.**
  - It stays at the colonies: rings round residents' feet (their upkeep), and deposits downwind.
  - Over two hours it thickens where it is. It never spreads between colonies.
  - A real deposit lies downwind (east) of colony 7, at the island's tip.
- **Network.** The joins that have carried are in the west (1–3) and on the central island (4–5); 5–7 has not carried yet.
- **Combined field.** Peaks at colony 1, colony 10, the 4–5 pair, 12, 3 and 9.

**Plausible regions.**
1. The western cluster (1–3): most accumulation and transmission, but about 23 from the arrival.
2. The central island (4–5–7).
3. 12/9 in the north-west, by the old Core site.

All three studies use **(2)**, so they can be compared directly and walked from the arrival.

## 2. What is actual and what is hypothetical

| | Actual (gathered from the page at arrival) | Hypothetical (invented for the study) |
|---|---|---|
| **A** strata | terrain; the 5–7 cord (the cleft follows it); every join and resident's foot kept clear; the air moving mostly toward +x (why the ridge is downwind of 4 and 5) | the ridge's line, height (up to 2.6), folds and dip, erosion, the arch, the fallen slabs, the sediment skirt |
| **B** sanctuary | colonies 4 and 5 (centres, radii); where an actual cord leaves (the 5–7 opening); the 4–5 cord (the vault is over it); feet kept clear | the rampart, cornice sectors, a corbel step per layer, the designed openings (north arch, west arch, south gap), all heights |
| **C** field | the residue at arrival (blurred) plus the joins' use give its pattern; feet become pools; joins stay open channels | its amplitude, threshold, terrace steps and rims, the shards |

**The layers.**
- In all three, the layers are an invented band sequence (clear, milky, lilac mineral, dust lines).
- They are not a record of real epochs.

## 3. The prototypes

All boards show two landscape views (about 16 up), two walking-height approaches (the visitor's eye, 0.5) and two views from within.

### A · Exposed strata: a drift ridge (`/habitat/c01s`)
![A](images/c01-a-exposed-strata.jpg)

**Form.** A 12.6-long ridge of tilted, folded layers across the island, between colonies 5 and 7:
- a stepped back toward colony 5;
- a steep scarp, cut across the layers, toward colony 7;
- a headland in the north channel, with fallen slabs;
- a low reef running into the water at the south.

**Experience.**
- A landform to walk along and through.
- The cleft along the 5–7 cord: layered walls at arm's length, the vein on its floor.
- An arch at the north end.
- From colony 7, the scarp shows its cut layers.

**Works.**
- The cleft is the strongest enclosure of the three: the vein, the cleft and the cord read together as one relation.
- The scarp reads as history in layers.

**Weak.**
- From the landscape it is still a single block-like mass rather than ground rising: the sediment skirt helps only a little.
- The fallen slabs are generic.

### B · Residual sanctuary: corbelled courts (`/habitat/c01r`)
![B](images/c01-b-residual-sanctuary.jpg)

**Form.**
- A low rampart round colonies 4 and 5.
- It rises in some sectors to cornices whose layers step inward (corbelled).
- Where the two courts meet, they close as a vault over the 4–5 cord.
- Each court stays open to the sky.

**Openings.**
- A north arch toward the shore: the way in.
- A west arch and a south gap.
- An arch where the actual 5–7 cord leaves.

**Experience.**
- From the water, a layered arch over the entrance: the most memorable silhouette of the three.
- Inside: the residents in their courts under eaves.
- A passage under the vault along the cord.
- The vein visibly enters through its own opening.

**Weak.**
- From above it reads as a cluster: closer to an object than A or C.
- Its foot in the shallows makes a flat skirt.
- The eaves look a little glassy close up.

### C · Accretion field: terraces (`/habitat/c01f`)
![C](images/c01-c-accretion-field.jpg)

**Form.**
- Rimstone terraces where the field is thick enough: they cover 41% of the island's land; the rest stays ordinary ground.
- Residents stand in shallow pools; joins run in open channels.
- Two plateaus: round colony 4, and at the island's east tip, downwind of colony 7, where the residue really lies.
- The east plateau rises to a crown of upright shards (up to about 1.5).

**Experience.**
- A ground that thickens as you cross it.
- Rising over terraces toward the crown: the eye has to rise (the visitor's own range reaches 3.2).

**Works.**
- At walking scale, the terraces and the crown read as accumulation: hummocked shore ice.
- Its pattern is the most data-grounded of the three.

**Weak.**
- From the landscape, the plateaus read as violet patches with lobed outlines.
- There is no single memorable place.
- Thin edges and rims shimmer close up.

## 4. Shared material

**What it is.** The Core's volumetric glass (refraction of what is behind, colour from absorption by thickness, glints at inner faces), changed:
- no amber;
- a band table instead of synthetic epochs: clear bands violet and see-through; milky bands pearl; lilac mineral bands deeper; thin dust lines;
- a frosted rather than glassy surface;
- the foot clouded with sediment.

**Iterations.**
1. The first pass was uniformly milky: wax or soap.
2. The second was uniformly deep violet: amethyst, heavier than the identity.
3. The final is pearl with violet depth. Its layers read in all three, most clearly on B's and A's cut faces.
4. The study shards were thickened to at least two voxels, so the material no longer misses them.

## 5. Assessment (for discussion)

**Ranking.**
- **B** gives the landmark and the walking-scale sequence: arch, courts, vault.
- **A** gives the clearest geological reading and the strongest single enclosure (the cleft).
- **C** gives the best integration and data grounding, but no memorable place.

**Recommended direction: A and B combined, edged by C.**
- A sanctuary whose walls are A's exposed strata: cut faces and clefts where cords pass, cornices and a vault where the courts meet.
- C's terraces as its transition into ordinary ground, so it rises from the ground rather than standing on it.
- At its strongest, it would sit where the actual network converges and the residue thickens.

**For the mechanism, when chosen.**
- The rings round feet, the downwind deposits, the cords' openings and the dead's sites are the real relations these forms already follow.
- Their amount is what is invented here.

## Limitations

**Static.**
- Built once at arrival, then static: no growth over the visit, no time.
- Heights are invented (the simulation's whole world holds 9.47 units of matter).

**One site and seed.** The central island only, one seed.

**Visitor.**
- The visitor's own drift does not climb formations: it is stopped at their surfaces, and must rise to cross C.
- The walkthroughs place the camera.

**Rendering.**
- The glass re-draws the scene behind it each frame.
- In the dev build, a formation filling the view costs frame time. Prod not measured.

**Clips.** Real time, canvas only, scripted camera at the visitor's eye height (0.5); C's rises over the terraces. In `presentation/final/media/`:
- `c01s_experience_strata-cleft-walkthrough_realtime`;
- `c01r_experience_sanctuary-arch-courts-walkthrough_realtime`;
- `c01f_experience_terraces-crown-walkthrough_realtime`.
