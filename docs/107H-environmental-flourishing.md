# 107H. Environmental Flourishing (C06)

> **Status: checkpointed as a rejected exploratory study (2026-12-07).** Design review: the large luminous rings and
> caustic patterns on the terrain look like artificial game effects, not optical phenomena belonging to the Habitat.
> The problem is the presence of added patterns, not their scale or intensity. Study 107I removes them (subtractive
> correction). (Study 107G was checkpointed first, `885e7d5`, its membrane colour balance approved.)
> - **Unchanged:** 107G's membranes (palette, chromatic richness, movement, timing, transparency, asynchrony); the four
>   identities; the ecology, the observer, the tissue. Explore, ahab9 and the approved release are untouched.
> - **Route:** `/habitat/ahab12?eco=1`.

**The problem:** Flourishing was confined to the membranes, so at the Habitat's scale it read as a few organisms
changing colour rather than a period of abundance. 107H gives it two more scales. Flourishing stays an optical layer,
not a palette.

## Colony scale (the primary change)

**Around each living colony,** the ground and the water hold moving pearlescent light (`wzFlourish`,
`lib/worldZone.js`):
- **broad reflections:** a slowly drifting, current-like field several metres across, coloured by 107G's pearl;
- **soft caustic light** moving through them: filaments a metre or two apart where two slowly drifting fields
  coincide, never a fine grid.

**Where it is strongest:**
- **On the ground** (`components/Terrain.jsx`): most at the water's edge and in shallow beds, more on flat ground than
  on slopes, and some on all ground near the colony. It is light added in the pearl's colours, so the ground keeps its
  violet depth.
- **On the water:** the reflections take the moving pearl light, and the shallows show the caustics, on top of 107E's
  patches.

**The ecological mapping:**
- **Strength:** each colony's living matter, read from the simulation each second. It is the sum of its residents'
  bodies; a dormant resident counts half and an ended one not at all. This is divided by 0.8 (about the most a colony
  holds), capped at 1 and eased, so it never steps. EcoAtmosphere passes each colony's centre, radius and this value
  to the shaders (`WORLD_ZONE.uWZc`).
- **Falloff:** over about two and a half of the colony's radii.
- **Asynchrony:** each colony runs on its own time, so no two drift in step, and where colonies meet their light sums,
  with no seam.
- **Overall amount:** set by the Flourishing reading. The environment strength comes from 107E's bold expression
  (1.3), and the same visual curve (`strength^0.75`) applies.

At world 0:01 the colonies' living matter ranges from 0.20 to 0.76, so the more alive colonies carry visibly more light.

## World scale (secondary)

**The basin mist's scattered light is a little fuller (up to +30%) and pearlescent** (`components/AirHaze.jsx`):
- the tint varies across the view and drifts slowly;
- there is nothing where there is no mist;
- the sky and the atmosphere's palettes are untouched.

## Comparison

![Emergence alone, 107G, 107H at the recorded strength, and 107H staged at full strength; visitor and wide views](images/c06-s107h-comparison.jpg)

**How it was made:**
- **Rows:**
  - a visitor's view near colony 9's membranes;
  - a wide view from 5 m over the central colonies, with terrain, water and five colonies.
- **Same moment:** each capture is at world 0:01 with the drawing clock set to the same time, so every pattern is in
  the same phase.
- **Strength:** the recorded strongest moment replayed (15:17: Emergence 0.77 with optics 0.55); the last column is
  staged at full strength (Neutral + 1.0).

**What it shows:**
- In the wide view the ground and shallows around the colonies carry moving pearl light that 107G lacks: soft caustic
  filaments on the slopes and a pearl sheen in the mid-ground.
- In the visitor view the difference is quieter, since colony 9's ground is a small part of that frame.

**In motion:**
- `docs/presentation/previews/s107h_technical_environmental-flourishing-wide-recorded-strength_realtime-25s.mp4`, and
  a `_labelled` copy;
- 25 s in real time from the wide view at the recorded strength.

## Checks

- **Explore:** unchanged. Flourishing's uniforms are zero, and its water measures as the release's.
- **ahab9:** `/habitat/ahab9?eco=1` has no eco atmosphere; the optics uniform is zero; its sky is as drawn.
- **107G's membranes:** their code is untouched.
- **Lint and build:** lint adds no warnings, and the build passes.
- **No simulations.**

## Limitations

- **Rings:** some caustic filaments close into soft rings on the ground (contours of two drifting fields). They are
  low-frequency and moving, but the most artificial-looking element; a network-like caustic would be the next
  refinement if wanted.
- **The visitor view:** the colony light is quieter in a close view at eye height than in the wide view.
- **A resident grows into the wide view's right foreground** from about 10 s (the drawing clock runs; the world is
  held at 0:01).
- **Strength:** set boldly, as asked (ground ×0.42, shallows ×0.15, mist +30%); it can be reduced.
- **The recorded peak is still 0.55;** full strength is staged.
