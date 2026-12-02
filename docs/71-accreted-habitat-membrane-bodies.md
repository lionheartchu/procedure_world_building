# 71. Accreted Habitat: bodies from the residents' membranes (`ahab6`, an experiment, stopped)

*2026-12-01 · a focused visual experiment on ahab5 (doc 70). Its accreted bodies use the original Habitat's membrane
generator instead of the sail generator. Tested at two sites, judged not convincing, and stopped before being applied
across the world. ahab5 and all earlier checkpoints are unchanged.*

**Route:** `/habitat/ahab6`, with `?at=2400`. The membrane bodies grow only at its two trial sites (`accreted.trial`):
- colony 1's formation, within 4.5 m of (−10.4, 5.0);
- the rising site east of it, within 2.6 m of (−2.3, 6.8).

Everywhere else it is ahab5.

**Code:** `accreted.kit: 6` → `lib/accretionV6.js` and `lib/accretedMaterialV6.js`, copies of kit 5's files.
- **`bloomMesh`:** calls the residents' own builder unchanged (`buildBlooms`, `lib/traceForms.js`), with a sail's
  place, facing, height and seed in a local frame. It reads back the membrane surface (`bloomSurfaces`: crests merged
  into one frill, pleats, curl by maturity, twist, cup). It builds that surface as a shell of glass in the sails' own
  layout:
  - thick at its root, thinner toward its crest;
  - a rounded lip;
  - closing to nothing at both ends.
- **What stays:** probes, hosts' crests, collars, growth, recession and regrowth work on it unchanged. Its extra draws
  come from their own stream, so every placement is ahab5's.
- **Material:** ahab5's, with its root mineral over its lowest fifth and a little denser.

## Two passes at the trial sites (same seed, simulation held at 40:30, same cameras as doc 70)

![ahab5 and the two ahab6 trial passes](images/ahab6-trial-vs-ahab5-same-camera.jpg)

1. **The deposit's length as the membrane's width:** frills far wider and lower than any resident's. The results read
   as cushion-like shells, ice-blue leaves, and at the close-up a long low frill with a thick lip that reads as a
   slug.
2. **A resident's proportions** (width 0.85–1.1 × height, at most the deposit's length; one crest, two where wide;
   shells 1.5–4 cm):
   - **Better:**
     - the bodies carry the residents' crests, curl and asymmetry;
     - the mature identity finally reads: champagne to honey held in mature bodies' cores, rose and ice tints.
   - **Not better:**
     - the formation reads as fanned clusters of leaves and petals (ESE), with small triangular fins (NE foreground);
     - close up, low wide bodies read as thick boat- or cushion-shaped lumps.

**Verdict.** Not convincing, so not applied across the world: no comparison footage, no walkthrough (as the brief
asked). It replaces ahab5's problems with others rather than resolving them.

The residents' membranes are beautiful because of things a thick accreted shell does not keep:
- their scale and height;
- their thin film, its apertures and tint;
- their living motion.

Taken as geometry alone and thickened, they read as petals and lumps.

## Checked

| Check | Result |
|---|---|
| Entering `?at=2400` | as ahab5: pre-arrival run 10.5–10.6 s, scene mount about 1.6 s, arrival about 61 s |
| First 6 s inside (pass 2) | median 9.6 ms, p95 12.2 ms, max 21 ms (the membrane bodies growing) |
| Simulation | unchanged: the fingerprint at 40:30 equals ahab's and ahab5's (37 residents, Σneed 12.04322, Σuptake 18.238207, Σtile maxima 150.659658) |
| Lint | no errors |
| Build | passes |
