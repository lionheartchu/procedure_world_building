# Residual Ecology — Working Checklist

## Current status (15 December 2026)

- **Atlas published.** [Five approved chapters](https://residual-ecology.web.app/atlas) on GitHub main and Firebase Hosting at `eb7fed0`. The publication decision leaves the [recorded artwork rights uncertainties](guide/asset-and-reference-register.md) open.

- **Published.** `main` and the [live site](https://residual-ecology.web.app) carry the Final Review release and the
  research that followed. The [course booklet](booklet/layout/residual-ecology-booklet.pdf) is final, dated 8 December
  2026, with its links verified in a logged-out browser.
- **The course final:** ahab9 (doc 74), featured at `/habitat`. The Final Review release is preserved by the tags
  `final-review-2026-12-02` and `final-review-2026-12-02-polish`.
- **The extended research:** ahab12 (`/habitat/ahab12?eco=1`), studies 75–107L. FREEZE-A (Study 105) and FREEZE-B
  (Study 107) are complete; the final visual freeze was declared on 7 December, with Study 107J as the visual
  baseline. No further studies are planned this semester.
- **Open:** FREEZE, the course submission (due 18 December 2026). C04–C09 stay open as research questions; SND01 is
  suspended.

Everything below is the working record, kept as it was written: each item's dated notes give its history.

**Version 2026-11-23; discussion status updated after G01 sign-off.** The full A+B audit is complete. G01 is signed off as a *design principle*, not a renderer change; all implementation items remain unaccepted. Mark implementation items `[x]` only after user review/acceptance, not just after Claude Code claims a build passed.

**Focus on 2026-12-01 (superseded by the current status above):** final video production (12-01): the media audit and production package (`docs/presentation/final/production/SHOTLIST.md`) await review; speculative morphology is paused. C01 as Accreted Habitat (decided 11-30): ahab (doc 66) chosen as the foundation; its refinement `/habitat/ahab4` (doc 69; 12-01) awaiting review, not approved; its final polish `/habitat/ahab5` (doc 70; 12-01) awaiting review, a partial improvement (mature formation, colour, crust) and not a clear one (rising sites read as leaves); an experiment with the residents' membrane surfaces as bodies (`/habitat/ahab6`, doc 71, two trial sites) judged not convincing and stopped; continued as free membranes (`/habitat/ahab7`, doc 72; 12-01), its morphology direction approved; its final material `/habitat/ahab8` (doc 73; 12-01) approved as the visual foundation; its colour harmony `/habitat/ahab9` (doc 74; 12-01) APPROVED, with Section 06's footage N1–N3 on it; C01 CLOSED (12-01); visual development stopped; Section 07's 60 s shortlist in the shot list; C02 long-term spatial evolution (doc 75, `/habitat/ahab10`, a research extension) awaiting review; C03 resident renewal (doc 76, headless) awaiting review; `/habitat/ahab2` and `/habitat/ahab3` (docs 67–68, reviewed: not improvements) kept as checkpoints; doc 65's prototype (`/habitat/acchab3`) kept as evidence; the monumental Core studies (docs 51–63) archived as design development; the large-Core candidates (doc 63: `/habitat/c01colf`, `/habitat/c01colxg`) kept; c01col (doc 62) the provisional working visual baseline; c01accr (doc 60) the fullness benchmark; structural volume (doc 61: `/habitat/c01vol`, `/habitat/c01volh`) not adopted, kept as research; the grown candidate (doc 59: `/habitat/c01grow`, `/habitat/c01growh`); earlier candidates (doc 57): `/habitat/c01acc4`, c01acc refined as a woven canopy (the visual candidate), and `/habitat/c01hist`, the same construction from the pre-arrival history (the procedural candidate; `/habitat/c01hist1800` a longer history). c01acc stays the working baseline and fallback. c01acc2 and c01field are archived. The first three Core studies (c01s, c01r, c01f) are archived. S01's balancing is deferred for the three-minute presentation. B03 is closed (`/habitat/b03final` the cumulative baseline).

**Progress reporting convention:** At the end of every Claude Code change report, include `Accepted / Implemented awaiting user review / In progress / Next / Deferred` and the relevant task IDs. Keep this checklist as the canonical source; do not silently mark any item complete or start the next one.

## Decision key

- **Matter:** physically accounted for, conserved, can move into/leave ledger locations.
- **Information:** cues with zero matter; may affect resident actions.
- **Atmosphere:** continuous environmental visuals that do not pretend to be matter.
- **Decoration:** static sculptural/scatter forms; not reliable evidence of a live ecological event.

## Immediate: align visual semantics before developing

- [x] **G01 — Matter / Information / Atmosphere / Decoration grammar.** Make a concise signed-off mapping of A, B, shared ground, wind cues, resident noticing, ambient particles, static forms. Include allowed overlaps and event provenance. **Acceptance:** every eye-catching visual can be identified as either a true ledger event, signal, environmental response, or static object; no false implication that a white speck is necessarily material.

## A: Cross-life material circulation

- [x] **A01 — Marine Snow visual redesign.** Current `DriftSnow.jsx` films read like low-poly floating sheet fragments and are confused with decorative dust. Explore **fine-grained, structured, material-looking particle groupings**, not new unaccounted matter. **Acceptance:** user can distinguish A materials from ambient white points during the *same real A release* at macro, 2–4 m, and wide world; flight/landing remains traceable without the camera chasing one giant shard; no increased world-wide thread clutter.
  - *Status 2026-11-23, implemented, awaiting user review:* `/habitat/a01` (M5B8 + `filmTrack: 'floc'`, `components/FlocSnow.jsx`, `lib/flocLanding.js`). Each real film is one aggregate of fine grains that loosens as it drifts; the landing is drawn continuously and the residue shows a film's matter only as it passes in (display handoff; the simulation's behaviour and ledger are unchanged, `settle` only records where the matter went). Evidence: `docs/images/a01-floc-before-after.jpg`, `a01-landing-before-after.jpg`, `docs/presentation/final/media/compare_m5b8-vs-a01_release-drift-landing_colony6_realtime.mp4`. Limits: at ~12 m the aggregates are small tufts; against the pale ground they are lower in contrast than against water.
  - *Status 2026-11-23, after the user's first review (not yet accepted):* landing kept as is. FlocSnow refined, not replaced: each film has its own habit and size (compact, strand, branched); its binding is a fine net with open cells (a firm, holed, top-lit body from a few metres); grains are firmer, fuller ones lilac-grey; most films carry delicate fibres. The resident stutter came from the drawn bow jumping as a release began and as each film left. It is drawn continuously in `/habitat/a01` only (`releaseBow: 'continuous'`); M5B8 is unchanged. Evidence: `docs/images/a01-refine-before-after.jpg`, `docs/presentation/final/media/compare_m5b8-vs-a01_resident-release-and-films_colony8_realtime.mp4`. The visual handoff of a film's matter to the residue still lags the ledger by up to ~14 s (display only, documented in `lib/flocLanding.js`). At ~12 m, legibility improved only a little. *Second report ("small residents vanish from some views"):* the residue and the colony's ground skin were sometimes drawn over residents standing on them (translucent layers sorted by their middles). In `/habitat/a01` they are drawn first (`groundFirst`); M5B8 is unchanged. Evidence: `docs/images/a01-review-ground-first.jpg`.
  - *Status 2026-11-23, third review (user: the refined A01 "looks much better overall", resident motion smoother, satisfied with the landing; not yet accepted):* minor optional polish only, in `/habitat/a01`. Each aggregate has a looser periphery about its denser core (a share of its grains and a few flecks of binding, further out the looser the film, drawn out downwind) and its satellite clumps lie further out, so the films of one release fray unlike one another. Local contrast: more fuller grains, a deeper lilac-grey depth, a slightly firmer binding. Not brighter; same grain count; flecks and satellites add ~7% sprites per film. Real film paths and landings unchanged; background palette unchanged. Evidence: `docs/images/a01-polish-before-after.jpg` (walking distance). Limit: the spacing of films within a release is the simulation's own (their real paths), so the polish loosens each film but cannot change how far apart the films travel.
  - *Accepted for now by the user (2026-11-23), when moving to A02.*
- [x] **A02 — Shared Residue / deposits redesign.** Current ground deposit is a bright, oval, hard-edged highlight; users cannot recognize residual matter. Reimagine accumulation, texture depth, edge transitions, settling and uptake, while keeping a shared ground pool. Check coverage outside colony-local render. **Acceptance:** residue looks like a local ground-held material layer, not an orange light decal; amount and state changes stay tied to data; side/oblique views retain materiality; no free material duplication.
  - *Status 2026-11-23, first pass, implemented (reviewed: data kept, look not accepted):* `/habitat/a02` (mineral sediment) and `/habitat/a02b` (organic-bound), both E03 + ScatterLayers `sediment`; earlier spaces keep their Deposit.
    - **One shared pool, drawn where it lies.** The ground's matter is the sum of every colony's residual (A's films, B's `receiveSupport`, `layShed`; less `takeUp` and seep), drawn once by `components/SharedResidue.jsx` from `lib/residueField.js` (read only). Each colony used to draw only its own grid inside a square about itself: 18.6% of the matter (per colony, sim 200 s) was not drawn. A02 draws every cell holding matter and nothing elsewhere. Evidence: `docs/images/a02-coverage-map.jpg`, `docs/images/a02-outside-before-after.jpg`.
    - **Material (`lib/sedimentMaterial.js`).** The amount (log) sets how far the ground has taken it up along an order fixed to the place (binding threads, then cells, pores last; denser clumps sooner; grains at the front). So accumulation changes continuity, density, micro-relief and optics, not only tone: trace = scattered grains, more = islands, then a holed skin, then continuous with dark micro-pores. Mineral grey where thin, muted pearl where thick and lain, soft blush in old dense clumps; a fresh arrival wet for a while and warm only as matter comes; matter just taken leaves the binding looser. Edges follow the matter (lobed, granular), and each scale fades to its mean below a few pixels. Evidence: `docs/images/a02-before-after.jpg` (E03 / A02 / A02b at macro, walking, ~12 m and low oblique, sim 100 s).
    - **Landing and uptake.** A01's handoff kept: a film's share still passing in is not drawn. New: if the ground loses that matter first, the floc passes in sooner by as much (`FLOC_AHEAD`), so no ghost floc and no double drawing. Evidence: `docs/presentation/final/media/compare_e03-vs-a02_shared-residue-accumulate-uptake_colony6_timelapse8x.mp4` (films land, then a dormant resident takes the matter up).
    - **Checks.** Display only, nothing written to the simulation. At sim 100 s, A02 vs E03: same films (282) and residents (36), per-colony ledger totals equal (one differs by 5e-12), residual sum 3.554113 vs 3.554099. Two E03 page loads differ by 3e-6 themselves (not bit-reproducible between loads). The field update costs ~1.8 ms when every colony changed; frame median 8.3 ms with the simulation running.
    - **Limits.** At walking distance a dense deposit still reads as a lighter, speckled patch (much less than E03's white oval). A02b's binding reads as cells at macro; at ~12 m both are faint; the low oblique view is quiet. Matter is drawn up to about a cell (~0.2 m) beyond the cells holding it (display smoothing and edge warp).
  - *Status 2026-11-23, after the user's review (not yet accepted): lamination pass, implemented, awaiting review.* The data mapping (shared grid, coverage, accumulation, uptake, landing handoff) is unchanged.
    - **Crust off.** In `/habitat/a02` the colony skin's decorative crust (its grains and white specks, laid under the static plates) is off (`uCrust`). The skin, its structure and the static shards and beads are unchanged.
    - **One treatment.** The A02 mineral treatment was refined as "organic mineral lamination" (`lib/sedimentMaterial.js`). The organic-bound variant (`/habitat/a02b`) is retired.
      - The amount (its log) is read as how many layers lie there. Each layer's edge is a line of equal matter, bent by a slow meander. It steps down softly toward the thinner side (a low terrace of laminae), with uneven finer laminae gathered at the steps.
      - The surface within a layer is smooth, with a fine sand grain and centimetre clods; grains are more marked where it thins, with a fringe of grains beyond the first layer.
      - Tone: warm grey where thin, muted pearl where thick, each layer slightly blush or cool, plus a restrained nacre and satin sheen.
      - No cells, network or holes. Taken up, the layers recede; arriving, they grow outward.
    - **Evidence.** `docs/images/a02-lamination-before-after.jpg`: first pass against lamination, at walking distance (~3 m) and close (~1 m), at colony 6's landing ground (sim 100 s) and on open ground outside the old squares (sim 200 s), crust off in both.
    - **Limits.**
      - At walking distance a dense deposit reads as a soft, slightly paler layered area; its concentric steps can look a little like contour lines on large deposits.
      - At ~12 m and from low angles it is quiet.
      - The time-lapse clip still shows the first-pass material (its data and timing are unchanged).
  - *Status 2026-11-23, after the user's second review ("soft, flat discoloration with contour-like edges"; not accepted): organic mineral accretion, implemented, awaiting review.* Data mapping, coverage, uptake and landing handoff unchanged; crust stays off.
    - **Two scales from the same field.**
      - A thin layer of a few sheets, each with a real slight thickness: a lip inside its edge, a crease of shadow outside. Each sheet's edge is broken finely and offset from the others, so the sheets overlap partly rather than nesting. The sheets carry fine grain and nacre-like growth lines (`lib/sedimentMaterial.js`).
      - Where the matter is dense, small solid accretions stand in that layer (`components/ResidueAccretions.jsx`, `lib/accretionGeometry.js`, `lib/accretionMaterial.js`): botryoidal aggregates of fused lobes in two sizes, gathered into clusters; coralloid knobbled tufts; nacreous chips where it thins. Their material is milky and chalcedony-like.
    - **Tied to real matter.** Each cell holding matter has a few fixed candidates. Each appears only once that cell's amount passes its own threshold, grows with the amount, and shrinks away as the matter is taken up. Regions lean to lumps or to tufts, so places differ. Nothing is added matter or growth.
    - **Kept for comparison.** The lamination pass is `lib/sedimentLamination.js` at `/habitat/a02l`.
    - **Evidence.**
      - `docs/images/a02-accretion-before-after.jpg`: lamination against accretion at walking height, close and low oblique, at two places, crust off in both.
      - `docs/images/a02-accretion-close-detail.jpg`.
    - **Cost.** About 390 lumps, 320 tufts and 1,570 chips drawn within 13 m of the visitor at colony 6 (sim 100 s); frame median 9.9 ms with the simulation running (dev).
    - **Limits.**
      - At walking height a deposit is more tangible but still reads as a paler island with layered edges.
      - The accretions are small (1–3 cm) and read as fine bright detail from 3 m.
      - The lumps' lobes show only from about 1 m.
      - Accretions are drawn only within 13 m (re-read as the visitor moves).
      - The underlying ground away from matter is plain (outside A02's scope; X01).
  - *Status 2026-11-23, after the user's third review (accretion "visually unsuccessful", lamination also unsatisfactory): reassessment and a small material study. A02's functional infrastructure is retained (shared field, coverage, accumulation/uptake, landing handoff, crust off); its visual design is still awaiting acceptance.*
    - **Why the earlier detail barely showed (measured in the Habitat).**
      - Fog is not the cause: exp2 0.016 gives 0.2% at 3 m and 3.6% at 12 m.
      - The light is soft and ambient-led with wrap: tilting a normal by ±0.25 changes brightness only ±10%, so shading-based micro-relief stays faint.
      - ACES tone mapping compresses pale highlights, so pale-on-pale contrast, sheen and nacre are mostly lost.
      - At walking height a pixel is about 3–6 mm on the ground, so millimetre structure is sub-pixel and only centimetre structure registers.
      - Design limits on top of these: every pass turned the amount into thresholds on a smooth field (hence contour bands, map-like outlines and flat fills), its tones sat too close to the ground's, and its forms owed nothing to A01.
    - **Material study (`lib/residueStudy.js`).** Residue as ground-held residual biological matter, continuous with A01. It is one shader with three settings on the same infrastructure: `/habitat/a02s1` settled floc (fibres and grains), `/habitat/a02s2` bound residual film (a translucent veil binding fibres, torn into fibrous remnants), `/habitat/a02s3` hybrid. The amount sets how many fibres and grains are present (each by its own chance) and where the veil binds, never an edge, so the matter thins out without an outline. Detail is carried by brightness and opacity rather than shading.
    - **Evidence.** `docs/images/a02-material-study.jpg`: three settings at ~1 m (full-resolution crop), walking height and low oblique, colony 6 landing ground at sim 95 s with A01 flocs still passing in.
    - **Assessment.**
      - None is yet convincing as material.
      - Shader-drawn fibres read as straight scratches at 1 m and as haze at 3 m, and shader grains read as speckle.
      - The bound veil sits best in this lighting (soft, frayed, dreamlike, no outline) but risks reading as mist.
      - Recommended next step, pending review: develop the hybrid with the veil as the base. Draw the fibres and grains with A01's own elements (FlocSnow's grain sprites and fine strands, instanced and laid on the ground, thinning with the amount) rather than shader lines, so the residue is recognisably the floc's remains.
  - *Status 2026-11-23, after the user's review of the study: settled floc prototype, implemented, awaiting review. The user preferred S1. They reversed the hierarchy: S1 as the primary material, S2 only as local binding in dense places.*
    - **`/habitat/a02h`** (`components/SettledFloc.jsx`). The shared pool (A's and B's alike) is drawn in the floc's own parts and material: FlocSnow's sprite shader, shared through `createFlocMaterial`, with A01 unchanged. No film is drawn.
    - **Organisation.**
      - The default is loose: sparse grains and a fibre or two (chains of fine beads) in small groups, with bare ground between.
      - Each group is laid its own way, and the direction changes from place to place; how thickly groups gather also varies by place.
      - More matter means more and larger groups, more fibres and more of the fuller lilac-grey grains.
      - Where it is dense, a cell's groups draw together and are partly bound by small pieces of the floc's binding tissue, lying flat.
    - **Grounded, not airborne.**
      - Each part is drawn partly passed into the ground, through FlocSnow's own `passed`: duller, sunk toward the ground's tone, slightly spread.
      - No part has the floc's bright centre.
    - **Tied to the field.** Every group stands for matter that is there: its place is fixed to its cell, it appears once the amount passes its own threshold, it is sized by the amount, and it goes as the matter is taken up. Shared field, coverage, uptake and the A01 landing handoff are unchanged; the decorative crust stays off.
    - **Evidence.** `docs/images/a02-settled-floc.jpg`: study S1 against settled floc at ~1 m and walking height, on colony 6's landing ground (sim 95 s) and on open ground (sim 200 s).
    - **Cost.** About 122,000 sprites within 12 m. Frame median 13.7 ms with the simulation running (dev), with one ~57 ms frame when the sprites are rebuilt.
    - **Limits and next.**
      - At walking height the groups read as a fine speckled field: organised, but faint.
      - The bound pieces are small; whether they should be larger or more continuous in the densest places is open.
      - Rebuilding all sprites at once causes a hitch; per-cell caching would remove it.
      - The material studies (`/habitat/a02s1`–`a02s3`) and earlier passes (`/habitat/a02`, `/habitat/a02l`) are kept for comparison.
  - *Status 2026-11-23, after the user's walk through a02h (too scattered and snow-like; the Habitat felt emptier; walking was slower): recovered patches, implemented, awaiting review.*
    - **`/habitat/a02p`.** This recovers the old ground's richness and refines it, rather than building a02h further.
      - **Static texture.** The colony skin's decorative crust is back, refined (`uCrust` 2, `crust: 'refined'`). Its outline is broken by two scales of the place, so it is no longer a disc round each plate, and its bright specks are fewer and closer to the ground's tone. It stays static and in the skin's own matte tone.
      - **Dynamic matter.** The shared matter is drawn as soft patches with the old Deposit's presence at walking distance (`lib/residuePatch.js`). The outline is lobed and torn, denser and sparser within, with a fine grain close by, a faint lighter fold where it thins, and no glow. A fresh arrival is wet, with a warm accent while it comes.
      - **Accents.** A few of the floc's parts (SettledFloc) lie on the patches only where the matter is dense and within 6 m.
      - **Unchanged.** Shared field, coverage, accumulation/uptake and the A01 handoff.
    - **Performance.** a02h drew every group within 12 m: up to ~122,000 sprites, rebuilt whenever the visitor moved about a metre. Each rebuild cost one long frame.
      - Same 4 s walk through colony 6's landing ground with the simulation running (dev, frame times):
        - E03: median 9.6 ms, p95 11.2 ms, max 16.6 ms.
        - a02h: median 10.2 ms, p95 14.0 ms, max 70.8 ms, 9 frames over 33 ms.
        - a02p: median 10.1 ms, p95 11.6 ms, max 13.1 ms, no frame over 33 ms.
      - a02p's accents are ~1,900 sprites, rebuilt at most once a second or every 2.5 m.
      - The dev-mode freezes noted earlier (React performance tracks during worker-driven re-renders) are separate and unchanged; judge smoothness in a production build.
    - **Evidence.** `docs/images/a02-recovered-patches.jpg`: E03, a02h and a02p at walking height in colony 8, at walking height and at ~1 m on colony 6's landing ground.
    - **Limits.**
      - The patches are close to E03's in spirit: softer, lobed and without glow, but still patches.
      - The floc accents are faint on the pale patches.
      - The crust and the residue are told apart by tone and by behaviour (the crust never changes); whether that is clear enough while walking is for review.
  - *Status 2026-11-23, after the user's walk through a02p: the user finds it "much more comfortable" (the patterns give a richer visual hierarchy), but notes that the crust can make the residue hard to tell apart, and that small white dots look strange. Implemented, awaiting review.*
    - **a02p.**
      - The floc accents are removed.
      - The refined crust's bright specks are quieter (`mix(0.25, 0.04, refined)`).
      - Otherwise unchanged.
    - **`/habitat/a02g`: gold-trace test, at the user's request.**
      - The user remembered "gold lines around the colonies' edges, drawing layers and outlines". That was never built in the Habitat. It comes from design study 01 (`docs/references/01-habitat.png`: pearly pools at the forms' feet traced in fine gold).
      - Study 10 kept the deposit lilac and pearl instead. The handoff (01 §7) warned against making the studies' gold markings permanent, and the brief of 2026-10-17 set warm accents to mark only real exchange, transiently.
      - The test is a02p plus fine, broken, wavering lines of pale champagne gold (`#E7C68A`, its own colour rather than tinted by the scene's light) along each patch's outline and three inner layers. They are drawn only where real matter lies (the shared field), brighter while matter is arriving, fainter where it has lain.
      - It is kept apart because it tests that warm-accent rule.
    - **Evidence.** `docs/images/a02-gold-traces-test.jpg` (a02p against a02g at walking height in colony 8, at walking height and at ~1 m on colony 6's landing ground) and `docs/images/a02-gold-traces-close.jpg`.
    - **Walk probe (a02g).** Median 10.2 ms, p95 11.1 ms, max 15.5 ms, no frame over 33 ms.
    - **Open.**
      - Whether the gold should stay persistent (as in study 01) or fade as an arrival's mark (the rule).
      - Whether small, low-amount regions should be traced at all: they draw small loops.
      - Static beads, the larger white dots, are an E03 item and unchanged.
  - *2026-11-24: a02g rejected by the user* ("not the contour treatment I remembered"). a02p stays as it is: recovered crust, no floc specks. The user was remembering an end-of-life trace (the death contour), not an outline of the dynamic residue.
    - **Historical lookup only; nothing implemented.**
      - Implemented: Study 10's contour; M3's aged contours (`/habitat/m3`, commit 0423401); M3R's ground-conforming contour (`/habitat/m3r`); Study 32's opt-in contour weathering (`?weather`).
      - Proposed only: the 2026-11-11 "afterlife / mineralized lacquer trace", A1–A3 (`Material_Languages_Archive_v2`, `docs/references/README.md` Residue / Trace). Archived only: the fibrous lattice from the same archive.
      - Not found in any record: "pressed veil", or "sediment fan" as a residue treatment.
  - *Status 2026-11-24: X01 accepted for now; A02's visual design (a02p) is not accepted, its infrastructure is kept. Final material study, the first of at most two further iterations: two materials on x01c, implemented, awaiting review.*
    - **The same ground for both.** The shared field, coverage, spread, lobed outline, accumulation and uptake are a02p's; only the material differs (`lib/residuePatch.js` `uMaterial`; SharedResidue `patch-violet`, `patch-silver`). The refined static crust, A01 and E03 are unchanged. No sprites; nothing is rebuilt as the camera moves.
    - **Structure at walking scale.** Streaks about 25 cm long and 2 cm across, broken along their length. One of three fixed directions mostly holds each region (summed evenly, they wove into a cloth). They fade out with distance (`fwidth`). The edge seeps along them: no outline, fold band or bright fill.
    - **`/habitat/a02v`, violet infusion** (labradorite: depth of colour from within, not hard geometry). Where matter lies, the ground deepens toward a muted violet (`#5A5096`–`#7C72B6` before the light), with darker fibres within and a little silver-violet (`#C4BDF0`) in its brighter streaks, turning with the view.
    - **`/habitat/a02s`, silver accumulation** (nacre: lustre and inner layering, not powder). A thin silver-lavender film (`#A9A8C6`–`#D2D0E4`), low contrast within, satin along its layering, with a quiet nacre-like turn of tone with the view (no rainbow).
    - **Evidence.** `docs/images/a02-final-material-study.jpg`: x01c's patch, violet and silver at the same cameras, inside colony 8 and on colony 6's landing ground at walking height and at ~1 m (sim 100 s), and on open ground outside the colony skin at walking height and at ~1 m (sim 200 s). Accumulation and uptake: `compare_a02v-vs-a02s_residue-accumulate-uptake_colony6_timelapse8x.mp4` (media; one fixed camera, sim 50 → 186 s at 8×).
    - **The filmed sequence** (the shared field within 3 m of colony 6's landing ground; all of it colony 6's matter). The first matter lands at ~56 s. It gathers, mostly within 1 m of a dormant resident's foot, to 0.124 at ~104 s. Between ~104 and ~114 s the resident takes up about nine-tenths of what lies at its foot (0.107 → 0.012). Matter that came down a little further off stays, thinner (~0.05), to 186 s.
    - **Reading** (my assessment, from the board and the clips).
      - *Violet* reads as its own material at walking height, on colony ground and on open ground: a change of hue and depth with structure inside it. It stays apart from the crust (pale, speckled), from terrain shading (no inner structure) and from water (no reflection), without outline or brightness. Its accumulation and uptake can be followed in the time-lapse. Up close, its streaks are too regular and too much on the surface (combed fibre), and the silver-violet from within hardly shows.
      - *Silver* is quiet and coherent but too near the terrain's own pale tones. At walking height it nearly disappears; up close it is a faint satin. In the time-lapse its accumulation and uptake are hard to follow. ACES flattens its sheen (X01's findings).
    - **Recommendation: violet infusion.** The most important remaining refinement: up close, turn its surface streaks into depth, as irregular inner lamellae seen through the infused layer and carrying the silver-violet from within, so it reads as colour inside matter rather than marks on it. The two are not combined; no further variants.
    - **Cost** (a walk through colony 8, dev, two runs each). Frame median and p95: x01c 9.0/9.9 and 8.6/9.5 ms; a02v 9.2/10.2 and 8.8/9.8 ms; a02s 9.6/10.8 and 9.1/10.2 ms. A single frame of ~110 ms in one run appears with x01c too (the dev build, not the material). The build passes; no shader errors.
    - **Footage.** See Footage for the final video, below. The older A02 clip shows an outdated material; it is replaced once A02's final material is accepted.
  - *2026-11-24: a02v and a02s rejected by the user after walking through both.* Not the palette: both carry the same directional structure, whose elongated strokes and crossing local directions read messy, icy and scratched (not to be developed into lamellae). The final iteration is to treat the material as a change of the terrain's surface rather than a patterned object on it: a02p's softer distribution on x01c; one violet–silver material inheriting the terrain's texture language; restrained, non-directional variation of density, colour depth and finish; integrated yet distinguishable from crust and terrain shading; accumulating and receding with the field. No directional pattern, fibres, lamellae, contours, cells, white particles or gold.
  - *Status 2026-11-24: final refinement, one candidate, implemented, awaiting review.* `/habitat/a02f` (`lib/residuePatch.js` `uMaterial` 3; SharedResidue `patch-ground`).
    - **A change of the ground, not a layer on it.** Two passes over the ground as already drawn, on the same tiles, with the terrain's own two kinds of change. The ground's texture, relief and light hold within the matter.
      - *Depth:* multiplied, in the ground's own colour (`0.93, 0.89, 1.0` where full): a deeper, cooler violet.
      - *Satin:* a screen's lift (`0.40, 0.39, 0.31` where full): toward silver-lavender, bounded, muting the ground's saturated blue-violet as it lightens it. It is fuller toward the sun, at low angles and on slopes facing the light, and slightly while matter is fresh.
    - **Its variation is the terrain's.** The terrain's own value noise at its own scales: the deposit record's grain (~15 cm), the accumulation light's carry (~40 cm), and ~60 cm for where depth and satin share the place. Nothing directional; no outline or fold band. a02p's distribution (edge, lobes, lean) is unchanged.
    - **On the way there** (pixel measurements, not shown): blending the ground toward the earlier palettes' tones read grey and then olive beside the saturated ground, because the x01c ground is already as deep as `#5E5A80`. A single scalar darkening pulled blue down most. Holding red in the depth made the pale crust pink. A full satin on fresh matter flashed a pale island at arrival, so it was cut to a hint.
    - **Evidence.** `docs/images/a02-final-refinement.jpg`: x01c's residue against a02f at the same cameras (inside colony 8 and on colony 6's landing ground at walking height, sim 100 s; open ground at walking height and ~1 m, sim 200 s). Below it, the accumulation-to-uptake sequence at colony 6 from one fixed camera at 64, 84, 104, 114, 130 and 186 s.
    - **Measured at walking height** (0–255, display; open ground beside the patch 84, 78, 151):
      - a02f: 110, 102, 164.
      - x01c: 132, 122, 183.
      - The sequence (colony 6, patch centre):
        - a02f: 88 → 124 (84 s) → 109 (104 s) → ground again at 114 s;
        - x01c: 89 → 131 → 133 → ground at 114 s.
      - The thinner matter further off stays in both.
    - **Reading** (my assessment).
      - At walking height a02f keeps x01c's comfortable presence and distribution but loses its flat milky island: the patch is broken and varied, the ground's texture continues into it, and it sits on the relief.
      - It accumulates and recedes with the field.
      - The violet depth is subtle on the mid ground (it shows most where matter lies on the pale crust), and overall it can read slightly grey-silver, like settled dust. The satin's turn with the view and the light is seen only in stills.
      - The improvement is real but moderate.
    - **Recommendation: adopt a02f as A02's final material**, if a walk confirms that it reads as the ground changed rather than haze or dust on it. If it does not, retain x01c's residue (a02p) and end the redesign there; no further variants.
    - **Cost** (a walk through colony 8, dev, two runs each). Frame median and p95: a02f 8.3/10.8 and 8.3/10.4 ms; x01c 8.3/10.5 and 8.4/10.6 ms. The build passes; no shader errors.
    - **Footage.** No clean video yet: a replacement accumulation-to-uptake clip is to be captured once the material is accepted (a02f, or x01c's residue).
  - *2026-11-24: a02f accepted for now by the user; this concludes A02 (no further sediment material iterations).* `/habitat/a02f` is the new cumulative baseline, with X01c's art direction. The studies, boards and clips before it are kept as process documentation.
    - **Remaining limitation (recorded).** The sediment is visually subtle: its ecological role reads more through change over time (deposition, accumulation, uptake) than through its static appearance.
    - **Footage.** The clean replacement clip: `a02f_experience_residue-deposition-accumulation-uptake_colony6_speed4x.mp4` (media; colony 6's landing ground from one fixed place at walking height, sim 44 → 128 s at 4×). It supersedes `compare_e03-vs-a02_shared-residue-accumulate-uptake_colony6_timelapse8x.mp4`, which is kept.
- [ ] **A03 — Inheritance / new-formation legibility.** Only orientation inheritance exists in current code; do not claim whole-genotype heredity. **Acceptance:** donor release → wind direction → residue → new resident relationship can be communicated without inventing new biological rules. Defer until A01/A02 work.

## B: Demand–supply recovery

- [x] **B01 — Refine M5B8 tissue + amber.** ***Accepted and closed 2026-11-27: `/habitat/b01i` (F″) is the cumulative baseline; `/habitat/b01h` (F′) is kept as an archived fallback.*** Fix far-field bright strip/independent sticker effect and uniform low-poly tube feel; refine layered amber, translucent enclosure, depth and terrain integration. Do not revert to egg / bead / grub or wave-shaped geological landscape. **Acceptance:** donor-to-receiver direction is perceivable but visual does not dominate the entire world; 1 m and 3–4 m views share optical logic; no square cutoff, thick white route, fake glow, over-regular geometry. Preserve existing B simulation until B03.
  - *2026-11-25:* to be designed with E01 part 2 as one sequence (`docs/46-perception-response-audit.md` §6): giving starts at the donor's body (its foot contracts and its body lowers), not in the ground beside it.
  - *2026-11-26: audited before redesign, nothing changed* (`docs/47-b-transmission-audit.md`; `docs/images/b01-current-sequence.jpg`, `b01-current-parcel-views.jpg`).
    - **The mechanism:**
      - the gift goes in the step its need dose crosses the threshold, with no commit state; only the trickle's `toGive` is a real gathering;
      - the donor's body drops at once;
      - the tissue is connectivity and delay only (0.16 m/s, no capacity or loss), and within a colony every route is root → hub → root (colony 6: 5.08 m with a 156° turn);
      - the parcel is a point with an amount, delivered as shared, unaddressed residue at the receiver's foot, which any resident in reach may take;
      - waking comes only at 0.55.
    - **What is drawn misleads:**
      - amber, self-lit and unfogged only in transit;
      - a metres-long stream whose inside flows faster than its front;
      - nothing on the donor;
      - a private-looking absorb and glow on arrival;
      - partial recovery invisible (posture saturated below 0.35 fill);
      - the band entirely above the ground, shown 1.2 m ahead of the matter.
    - **Directions:**
      - *A:* a cohesive body of liquid nacre carried in the root;
      - *B:* the tissue itself carries the matter as a filled length.
      - Both are without amber.
      - **Recommended: B with A's rounded front.** Its decisions are listed in the doc (§6): the direction, the hub detour, arrival as shared ground, waking's own moment, colour.
  - *2026-11-26: first material study implemented, awaiting review.* `/habitat/b01` = e01t + `supportLook: 'nacre'` + `matterLook: 'nacre'`. Built on the user's references (mother-of-pearl, chalcedony, an advancing-saturation diagram), as direction B. Drawing only. Details are in `docs/47-b-transmission-audit.md` §7.
    - **The material:** liquid nacre within the root's tissue.
      - No emission: milky pearl where thin, lavender to violet in depth, fogged, with a nacre sheen only at grazing angles.
      - A filled length by amount (1 m for 0.026, 0.37 m for a 0.005 trickle) and a coherent rounded front, with nothing ahead and the tissue clearing behind.
    - **At the donor:** a nacre fullness low in its sheet drains into its foot as the matter sets out; a trickle's `toGive` fills it as it gathers.
    - **Checked:**
      - colony 6 at walking distance and close;
      - lint and build;
      - GPU time b01 12.0 ms against e01t 14.6 ms with 10 transfers moving.
    - **Evidence:** `docs/images/b01-nacre-first-study.jpg`, and `compare_e01t-vs-b01_nacre-transmission_colony6_speed2x.mp4` (diagnostic, 2×).
    - **Open:**
      - waking has no moment of its own yet;
      - the hub detour is drawn faithfully;
      - the arrival pool reads a little as a bloom;
      - the core is slightly blue in some light.
  - ***b01 rejected 2026-11-26*** (the user's walkthrough).
    - It read as a thick, milky, crawling mass, with associations of mucus and worms, hard to tell from membranes, residue and ground.
    - The amber it replaced was clearer in direction and recognition.
    - b01 is kept as a record; its liquid nacre is not continued.
  - *2026-11-26: revised direction, the champagne filament, implemented, awaiting review.* `/habitat/b01b` = e01t + `supportLook: 'filament'`. It keeps e01t's own renderer (route, elongated directional flow, event bindings) with new constants (FILAMENT). Drawing only; the donor and receiver are as in e01t. Details are in `docs/47-b-transmission-audit.md` §8.
    - **Form:**
      - slender (about 7.5 cm), with no swollen head and no tube;
      - a soft tapered tip (0.35 m), an even body longer for more matter (0.9 m for 0.026, 0.4 m for a trickle), and a trail resolving behind.
    - **Colour:** a warm-pearl and champagne centre, pearlescent mauve at its edges, dusty violet settling. No orange, little halo, mostly its own restrained light.
    - **Motion:** nothing runs ahead of the matter (an inner drift of 0.02 m/s; tissue shown 0.25 m ahead).
    - **Arrival:** it settles wider and flatter into the ground in the residue's dusty violet.
    - **Checked:** a matched board against e01t and b01, and one 1× approach-and-pass clip. GPU time at the same moment: b01b 9.27 ms against e01t 9.42 ms. No shader errors; lint and build pass.
    - **Open:**
      - without the amber, the receiver's own warm uptake glow (e01t's B02) shows as a soft pale cloud (deferred with the receiver);
      - more than 6 m is unchecked;
      - the hub detour (B03).
  - ***b01b rejected 2026-11-26*** (the user's review). It read as a small, blurred white light travelling across the ground, with almost no internal structure, optical depth or character of its own. Restraint does not mean pale, blurred or low-contrast. b01b is kept as a record.
  - *2026-11-26: optical material exploration, three candidates implemented, awaiting review.* B as optically active matter: the most concentrated of the world's material states, noticeable at walking distance and richer up close. Each is e01t + one `supportLook`, drawn by one new layered shader in SupportSubstrateFlow (`look: 'optic'`, OPTIC_AMBER / OPTIC_GLASS / OPTIC_OPAL). Drawing only: the route, amount, timing, departure and arrival are the simulation's, and the donor and receiver are as in e01t. Details are in `docs/47-b-transmission-audit.md` §9.
    - **The shader:**
      - absorption by thickness, per channel (thin edges pass other colours than the core);
      - structure inside carried with the matter (never running ahead of it): fine caustic highlight lines and darker chromatic regions;
      - a glass surface (Fresnel reflection, sharp highlights, a reflected colour of its own), and what lies behind tinted through it;
      - as heavy as M5B8's (about 11 cm wide), with a tapered tip, a body as long as the amount (1 m for 0.026), a trail, and arrival into the residue's dusty violet.
    - **A, Chromatic Amber (`/habitat/b01c`):** e01t's amber recovered and deepened: champagne where thin, peach, apricot-amber in the core, garnet shadows, honey caustics, a violet undertone at its edges. The clearest at walking distance; lighter than e01t's, never orange-red.
    - **B, Spectral Glass (`/habitat/b01d`, the preferred direction):** two glasses, one inside the other: rose at its edges, a blue-violet core deepening through it (layered transmission). A dichroic thin film on its surface: warm gold and rose at grazing angles, a cool sheen facing. Sharp white highlights; a clearer, see-through trail. Vivid at walking distance.
    - **C, Violet Opal (`/habitat/b01e`):** a deep indigo-violet body with irregular play-of-colour patches inside (cyan, blue-violet, rose, a little gold), each lit only from its own angle, and a glossy rim. The most precious up close; at walking distance the most restrained (a deeper violet streak with brief flashes).
    - **Checked:**
      - one matched board (e01t and the three candidates; walking distance at 150 and 166 s, close and low, close from above, pale crust at the hub, dark ground, leaving the donor, arriving);
      - one 1× preview of the four on the same approach;
      - no shader errors; lint and build pass;
      - GPU time on the same views (dev server, one run each): at walking distance e01t 9.5 ms, A 10.0, B 11.1, C 10.2; close e01t 8.9, A 8.3, B 9.0, C 8.4.
    - **Open:**
      - B's thin film shows mostly at grazing angles; from above it is rose-violet glass with highlights;
      - C is the least visible at walking distance on pale crust;
      - more than 6 m is unchecked;
      - the receiver's pale uptake cloud (B02) and the hub detour (B03) are unchanged.
  - *2026-11-26, the user's review of A, B and C:*
    - A (b01c): the strongest readability, and an appealing warm optical presence.
    - B (b01d): interesting layered glass, but its pink-magenta palette feels somewhat artificial.
    - C (b01e): interesting internal depth and angle-dependent colour, especially in motion; its dark indigo body and strong spectral colours are excessive here.
    - Asked for: one final combined candidate with A's readability, C's internal optical complexity and something of B's layering, as a flowing, translucent mineral medium (smoky quartz, layered glass, crystal opal). If it is not a meaningful improvement, keep b01c and close B01.
  - *2026-11-26: final combined candidate, Mineral Iridescence, implemented, awaiting review.* `/habitat/b01f` = e01t + `supportLook: 'opticMineral'` (SupportSubstrateFlow OPTIC_MINERAL, `optic: 'mineral'` in the same layered shader). Drawing only; A, B and C are kept. Details are in `docs/47-b-transmission-audit.md` §10.
    - **The material:**
      - a clear, smoky-violet glass holding the matter's structure;
      - one warped field, longer along the flow than across it, in three phases: clear glass, flowing sheets of muted champagne and ivory light, and soft smoky-violet regions in its depth, each held in a lit shell;
      - a few warm champagne threads suspended in it (never needles);
      - soft, sparse patches of lavender, ice blue, muted rose or champagne, each lit only from its own angle;
      - a clear skin with highlights that run along the flow.
      - Its colour comes from that structure, not from a gradient of its depth.
    - **Iterated in the Habitat** (9 passes):
      - a first pass clipped to silver (read as metal) with dark pockets like holes;
      - dark regions under warm veils read as brown stains;
      - many flashes seen along it from afar turned it lavender;
      - brighter veils clip to a white, evenly glowing core.
    - **Checked:**
      - matched views against A and C (walking distance at 150 and 166 s, close and low, close from above, darker ground): `docs/images/b01f-mineral-iridescence-compare.jpg`;
      - one 1× matched-motion preview of A, F and C on the same approach;
      - lint and build pass; no shader errors;
      - GPU time in the same session: F 10.75 / 8.84 ms (walking / close), A 10.60 / 8.45 ms.
    - **Walking-distance legibility** (mean local CIELAB contrast of the matter against the ground just around it, the same views): F 15.8 and 13.8 against A 25.4 and 19.1, C 11.0 and 13.8, e01t 22.8 and 13.9. That is about 62–72% of A, at e01t's level at 166 s and below it at 150 s. Muted champagne has less colour against the lavender ground than A's peach; making up for it with light clips to white.
    - **Assessment:**
      - up close and in motion, F is what the brief describes: mineral, smoky, quietly luminous, no peach;
      - its flashes are quiet in ordinary viewing (C's are much stronger);
      - at walking distance it is a pale champagne streak, clearly less striking than A.
    - **Recommendation:** keep b01c and close B01. F's gains are mostly up close, the brief puts the Habitat experience and A's readability first, and F does not keep A's visibility. F stays available (`/habitat/b01f`) if the mineral palette is worth about a third of A's walking-distance contrast.
  - *2026-11-27, the user's review of A and F in the Habitat:*
    - A is readable, but its warm amber and glossy highlights feel excessively oily and visually heavy.
    - F has a more refined palette and a graceful dissolution, but its bright highlights and dark enclosed inclusions look like holes or missing material, and at walking distance it loses too much chromatic definition.
    - Asked for: one focused synthesis, not reverting to A. A's cohesive body, F's palette and dissolution, C's angle-dependent colour only as detail. Moonstone's light from within is the primary reference, with a muted peach, dusty mauve, pale champagne and smoky lavender palette. Restrained surface; no holes, oil or uniform milkiness.
  - *2026-11-27: final synthesis, Opalescent Mineral Flow, implemented, awaiting review.* `/habitat/b01g` = e01t + `supportLook: 'opticOpalescent'` (SupportSubstrateFlow OPTIC_OPALESCENT, `optic: 'opalescent'` in the same layered shader). Drawing only; A, B, C and F are kept. Details are in `docs/47-b-transmission-audit.md` §11.
    - **The material:**
      - a continuous, translucent body whose colour drifts through champagne, muted peach and pale lotus, warmer toward its core and pearl toward its skin;
      - depth only as a gentle change of density and colour (no cavities), more luminous toward its core, so the light seems to come from within;
      - moonstone's sheen: a soft blue-white light on thin internal layers, lit where they turn the sky's light toward the eye, moving with the visitor and carried with the matter;
      - small, sparse, soft flecks of cool blue, pale rose or lavender that come with the angle;
      - a restrained surface (weak pearl reflection, faint highlights, a calm skin).
    - **Passes (3, plus one defect fix):**
      - too bright, its core clipped to a white rod;
      - too dim, its muted peach went tan;
      - balanced by absorbing red a little more, so its depth turns light pink-peach rather than orange or white;
      - the flecks first showed as small pale rectangles, and were remade as soft irregular flecks that take the place of the body's light.
    - **Checked:**
      - the matched board `docs/images/b01g-opalescent-mineral-flow-compare.jpg` (A, F, G: departure, walking distance over pale crust and darker ground, from above over darker ground, close and low, close from above, arrival);
      - one 1× matched-motion preview of A, F and G;
      - lint and build pass; no shader errors;
      - GPU time 10.70 / 8.75 ms (walking / close) against A's 10.60 / 8.45 ms.
    - **Walking-distance legibility** (mean local CIELAB contrast, the same views): G 15.2 and 17.8, F 16.0 and 22.1, A 25.9 and 33.7, e01t 23.5 and 20.9. G reads warmer than F (its contrast is colour more than light) but measures at or below F, and well below A.
    - **Assessment:**
      - G is the most continuous and integrated of the three: a calm, warm, translucent body, with no holes and no oil, dissolving gracefully;
      - up close it is soft: its sheen and flecks are quiet rewards, not features;
      - at walking distance it is a clear warm streak, but not as striking as A.
    - **Open:** if G is chosen and judged too quiet, two small moves are known: a little more chroma in its peach (walking distance) and a stronger sheen on its layers (close).
  - ***b01g rejected 2026-11-27*** (the user's review): a significant visual regression.
    - The palette is reasonable, but the material lost almost all of its optical character: a blurry translucent streak rather than a rich, layered material, the problems of b01b again.
    - The board already showed it.
    - My assessment had described the intended shader properties as if they had been achieved, and had read reduced contrast, detail and softness as elegance.
    - b01g is kept as a record.
  - *2026-11-27: F′, implemented, awaiting review.* `/habitat/b01h` = e01t + `supportLook: 'opticMineralR'` (SupportSubstrateFlow OPTIC_MINERAL_R = F + four parameters). F (`/habitat/b01f`) is unchanged and is the fallback. Details are in `docs/47-b-transmission-audit.md` §12.
    - **Diagnosis:**
      - **Holes.** F's dark regions absorbed about (1.65, 1.83, 1.28) per unit against a faint smoky-violet light. Their colour settled near-black (about 0.1), they blocked the veils behind them, and they sat inside bright shells (maximal edge contrast).
      - **Overexposure.** F's main specular lobe at 1.7 clipped to white, and its ivory veils (1.38× light over their absorption) clipped where thick.
    - **Correction 1, inclusions.**
      - The same field, thresholds and edges (the spatial definition is unchanged).
      - The dark regions now absorb less, tinted to pass blue-violet: (0.3, 0.45, 0.12).
      - They glow smoky violet to mauve of their own: translucent coloured inclusions, still clearly darker than the champagne veils.
    - **Correction 2, highlights.**
      - The main specular lobe goes from 1.7 to 0.8, with the same exponent (220) and normals: shape, sharpness and movement unchanged.
      - The brightest light is compressed above a knee (0.78), half keeping its hue, instead of clipping to white. Nothing below the knee changes.
    - **One adjustment within correction 1:** a first, darker setting left grazing views with dark-violet "eyes" in motion.
    - **Checked:**
      - the board `docs/images/b01h-f-corrected-compare.jpg` (F and F′: walking distance at 150 and 166 s, from above over darker ground, close-ups cropped at full resolution, arrival);
      - one 1× F | F′ preview on the same path;
      - lint and build pass; no shader errors.
    - **Measured against F, the same views:**
      - clipped white matter pixels: −63% close from above, −55% close and low, −48% from above, −97% at walking distance;
      - walking-distance local contrast: 16.3 against 16.2 (150 s), 20.6 against 22.4 (166 s).
    - **Seen:**
      - F's hole-like grey-black ovals are translucent violet to mauve inclusions with their rims and edges intact, from above, close and low, and in motion (F's black "eyes" at 9 s and 11.7 s are gone);
      - the blown-white areas of the close-ups now show the champagne, pink and ivory structure underneath;
      - the highlight streaks keep their shape, sharpness and flow;
      - the walking-distance read is essentially F's.
    - **Not fixed or new:**
      - in the low close view, the near end of the band is still close to white;
      - the largest inclusion there reads a fairly saturated pinkish-purple and may feel artificial (one colour to change if so).
    - **Recommendation:** F′ over F, as both defects are clearly reduced and F's definition is kept. If its inclusions or remaining white do not convince, F stays.
  - ***b01h accepted as the provisional baseline 2026-11-27*** (the user's review inside Habitat). It is substantially better; the material direction works, and its trailing and dissolution animation is particularly successful. The remaining issue is the scale and distribution of the internal optical structures, not the palette.
  - *2026-11-27: final minor refinement, F″, implemented, awaiting review.* `/habitat/b01i` = e01t + `supportLook: 'opticMineralR2'` (SupportSubstrateFlow OPTIC_MINERAL_R2 = F′ + three parameters). b01h is unchanged and is the fallback. Details are in `docs/47-b-transmission-audit.md` §13.
    - **Scale and elongation:**
      - the field that shapes its veils, inclusions and threads has its frequencies raised 12% along the flow, 38% across it and 33% in height, so its structures are about a fifth smaller;
      - its inclusions are elongated along the flow (along/across about 3.2 against 2.6) rather than large eye-like ovals;
      - its angle-lit flashes keep their scale and number, so the finer field does not glitter.
    - **Broad highlights:** its body's light (the thick veils) is compressed toward a ceiling below white (0.66 → 0.88), and its broad specular lobe is halved. Its small, sharp highlights are added on top as in F′, so they stay brighter than the body around them.
    - **Checked:**
      - the board `docs/images/b01i-f-refined-compare.jpg` (F′ and F″: walking distance at 150 and 166 s enlarged, from above over darker ground, close-ups cropped at full resolution, arrival);
      - one 1× F′ | F″ preview on the same path;
      - lint and build pass; no shader errors.
    - **Measured against F′, the same views:**
      - largest near-white area: close from above 26,029 → 1,813 px, close and low 9,787 → 5,823, from above 2,695 → 628, walking distance 352 → 76;
      - clipped pixels: 8,875 → 81 (close from above), 9,499 → 2,478 (close and low);
      - walking-distance local contrast 10.3 against 12.4 at 150 s (−17%: F′'s blown white spot there is gone) and 13.5 against 14.2 at 166 s (−5%).
    - **Seen:**
      - close up, F′'s broad white centre shows its champagne, pink and lavender layers instead;
      - the large mauve "eye" is several smaller, slimmer violet inclusions along the flow;
      - the fine highlight lines remain;
      - in motion there is no glitter or striping, and the trailing and dissolution are F′'s;
      - at walking distance the streak is still clearly a warm, luminous band, without F′'s white attention point.
    - **Remains:**
      - the near end in the low close view is still bright, though no longer clipped over a broad area;
      - the fine grain of the ray-march is visible very close up, as in F′.
    - **Recommendation:** accept F″ and close B01. Keep b01h if its white peak at walking distance matters more than the close-up gain.
  - ***b01i accepted 2026-11-27 as the new cumulative baseline; B01 closed.*** b01h is archived as the fallback. No further B01 material iteration.
    - *For the final global art-direction pass:* the internal material could take slightly richer chromatic variation.
    - *For B03:* the outer transmission sheath reads as a broad, relatively featureless transparent ribbon (see B03).
- [x] **B02 — Uptake vs partial recovery vs waking.** ***Accepted and closed 2026-11-28: `/habitat/b02f` is the cumulative baseline; `/habitat/b02d` is kept as the archived fallback (without the moment of fullness), and b02, b02b, b02c and b02e as archived iterations.*** Existing receive glow is barely noticed and not B-exclusive. **Acceptance:** a true deposit is perceivable at the target ground, local uptake can be read, dormant resident does not suddenly appear restored when only moving from 0.27 to 0.36, actual waking only when state crosses threshold.
  - *2026-11-25:* audited with E01 part 2 (`docs/46-perception-response-audit.md`). Colony 6 #3 reproduces in e01g: arrival at 172.2 s, 0.28 → 0.36 and still dormant; #1's gift at 189.5 s. Proposed: the foot opens on arrival, the body unrolls only by its share of the way to waking, and waking (0.55) is a distinct event.
  - *2026-11-26:* audited with B01 (`docs/47-b-transmission-audit.md`).
    - **Arrival:** laid as ordinary residue within 0.22 m of the foot, keyed by source colony, not by addressee. Uptake is the ordinary take-up, at most about 0.01 of matter per second when dormant. Anyone in reach shares it, the donor included.
    - **Drawn now:** a fixed 3.2 s absorb, and a warm glow from any uptake, not only B's.
    - **Proposed:** the delivered matter as shared ground matter in A02's language, thinned by uptake; the receiver fuller as its fill rises; waking drawn only at the stage change.
  - *2026-11-26: first study in `/habitat/b01` (with B01), awaiting review.*
    - **Arrival:** the matter pools briefly into the shared ground at the receiver's foot (A02 draws the residue) and is taken up.
    - **The receiver:** fills from its foot with the same nacre instead of the warm glow, and stays dormant (colony 6 #3: 0.29 → 0.36).
    - **Not yet drawn:** partial recovery beyond the body's presence, and a moment of waking.
  - *2026-11-27: reviewed in b01i, proposal awaiting approval (not implemented).* `docs/48-b02-receiving-recovery-waking.md`; board `docs/images/b02-current-sequence-review.jpg`.
    - **Measured (120–700 s):**
      - colony 6 #2 gives 0.026 (fill 0.58 → 0.48) and lowers over 30 s; donors keep giving until they themselves go dormant (390 s, 418 s);
      - #3 takes the gift up within ~3 s (0.28 → 0.355), peaks at 0.466 after six more arrivals and never wakes;
      - five wakings in the world, the clearest colony 1 #2: dormant at 122 s, arrivals at 124 and 132 s, wakes at 140 s, gives on at 150 s.
    - **Drawn now:**
      - nothing at the donor's giving;
      - arrival fades over a fixed 3 s into a generic warm glow (not B's matter);
      - the first gift's recovery is invisible (recline saturated below 0.35);
      - waking has no moment (the posture has already risen by 0.55).
    - **Proposed:** one continuous chain of the same matter:
      - departure from within the donor, and its loss persisting;
      - arrival as shared ground matter read from the simulation's support cells;
      - uptake as the deposit thinning while the same mineral light rises into the receiver;
      - partial recovery as a continuous dormant fold by its share (drawing-only);
      - waking as its own ~5 s unrolling at the stage change.
      - No independent effects. Five decisions are listed in the doc (§4).
  - *2026-11-27: implemented as `/habitat/b02`, awaiting design review.* The proposal was approved with refinements (giving as participation, not sacrifice; receiving as assimilation, not charging). Details in doc 48 §6. b02 = b01i + `circulation`, drawing only, with no simulation change.
    - **Giving:** B's colour comes into the donor's lower membrane as its parcel sets out and drains toward its foot over about 5 s, by the gift's amount. The loss is its fill's own and settles gently.
    - **Uptake:** read from the resident's own uptake of B's matter (the actual absorber and amount). The same colour rises from its foot while it takes up (about 3 s), then thins toward pearl over about 8 s.
    - **Partial recovery:** a dormant resident's tension and fold follow its share of the way from its lowest fill to waking (linear), short of a gap below standing. It never folds lower than the simulation has laid it.
    - **Waking:** only at the stage change, over 6.5 s.
    - **Fixed in review:**
      - the recovery's anchor depended on when the page first saw the resident;
      - the gap acted as a floor, so a resident falling asleep from forming snapped to the gap's fold;
      - donors held the colour for tens of seconds while a trickle gathered.
    - **Seen at full resolution:**
      - colony 1 #2: asleep 121.5 s, receiving 123–132 s (visibly unfolding), waking 139.6 s (visibly rising over about 6.5 s), giving on 149.5 s;
      - colony 6 #3's foot turns peach during uptake (174 s);
      - over minutes, the donors visibly diminish until asleep (390 s and 417 s), and #3 visibly fills (fold 0.99 → 0.77).
    - **Against b01i** (same simulation, cameras and seconds):
      - clearly different: the gap before waking (b01i's #2 had already nearly stood at 138 s; b02's waits for 139.6 s, then rises) and B's colour at uptake;
      - slightly different: the donor's moment, and the first small gift;
      - the same over minutes: the depletion and #3's accumulation, already drawn from fill in b01i.
  - *2026-11-27: B02b, `/habitat/b02b`, awaiting design review* (b02 is the fallback; doc 48 §7). The lifecycle logic and recovery were accepted; the choreography was too understated.
    - **The departure:** the parcel's first 1–2 s were a pale smear, because its share rose from nothing and only its thin lead taper had left the root. It is now born dense, its lead short while it comes out (`aBirth`), and it shows b01i's structure from about 0.8 s.
    - **The optical bloom**, one material vocabulary:
      - fuller and warmer in soft layers (amber, champagne, violet between, pearl as it settles), with a moonstone sheen;
      - giving gathers it in to the foot and hands it on to the departing matter;
      - uptake spreads it from the foot over about 7 s and settles it to pearl;
      - waking returns translucency (a clearer body, lit rims) and pearlescence up the sheet, out of a dormancy held a little quieter.
    - **Seen:**
      - colony 1 #2's whole chain is clearly more legible than b02;
      - at walking distance, colony 6 #2's gathered light with the matter leaving it, and #3's foot turning peach as it takes up, both draw the eye.
    - **Lessons:**
      - brightening a pale, additively blended sheet only whitens it, so the bloom works through colour and layer contrast under a hue-keeping cap;
      - a clearer body needs less of its own light as well as less cover.
    - **Weak:**
      - waking's optics are about as strong as uptake's (the strongest moment together with its unfolding);
      - the moonstone blue is faint;
      - the layering reads up close only.
    - **Cost:** none measurable.
  - *2026-11-27: B02b broadly accepted as the provisional direction (kept as the fallback). B02c, `/habitat/b02c`, for the final B02 review* (doc 48 §8).
    - **The polygonal halo** (both b02 and b02b):
      - **Source:** isolated layer by layer: A02's residue satin pass drawing B's gift, a dense 2×2-cell deposit. Its log levels read the cubic filter's tails as matter (a rounded square about 0.9 m across for 0.375 m), and its satin and an arrival flash lit it as a plate.
      - **Fix** (`residueDense`): the deposit drawn at its own extent with a torn margin, fullest at its core, deeper and less silvered, no flash. No glow, no blur.
    - **Giving vs assimilation:**
      - assimilation diffuses: a warm margin travels out from the foot, slowing, and what it reaches turns to the sheet's own pearl (hydrated);
      - giving converges: from the real send its warmth is drawn in to the foot over 2 s, handed on to the departing matter, then settles back;
      - the layers move with the margin.
    - **Depth:** two layers at two depths, a softer smoky violet and mauve between, moonstone in places.
    - **Seen:**
      - the halo gone at colony 1 #2 and at colony 6 #3;
      - colony 1 #2's uptake moving outward and its giving inward;
      - colony 6's donor's warmth moving down into its foot, the receiver's travelling along its body.
    - **Weak:**
      - convergence is quick and, at walking distance, subtle;
      - the depth layers read up close;
      - the deposit is now quiet.
    - **Cost:** none measurable.
  - *2026-11-28: B02c's polygonal-halo correction accepted. Its receiver regressed from b02b: moving warm/cool layers read as tiger stripes at colony 1 #2, 124–130 s.*
    - *B02d, `/habitat/b02d`, for the final B02 review* (doc 48 §9): b02c's ground with b02b's natural membrane material; b02b and b02c are fallbacks.
    - **A02 checked:** accepted deposits are unchanged at walking distance; one denser spot of A's is about 1.3% less silvered.
    - **Membrane:** b02b's warmth, fullness and pearl, with no pattern of its own. Its depth comes from the sheet's thickness, rims and folds.
    - **Assimilation** permeates: from the foot the change spreads (quickly, then slowing) with a broad soft edge, and reached tissue stays fuller while its warmth passes into pearl and settles.
    - **Giving:** a broad warmth draws in to the foot (converging) and into the departing matter, then settles back.
    - **Seen:** no stripes. A smooth peach-pink permeating colony 1 #2 from its foot, and colony 6 #3 the same at walking distance, with no halo.
    - **Weak:** the donor's warmth at walking distance is a little softer than b02b's.
    - **Cost:** none measurable.
  - *2026-11-28: B02d's permeation, natural membrane material, palette and integrated ground deposits accepted.* Shown to someone new to it, the lifecycle read as activation and deactivation.
    - *B02e, `/habitat/b02e`, the final B02 refinement, for review* (doc 48 §10): assimilation as restoration of tissue tension, b02d its fallback.
    - **The response:** by what it actually takes up (scaled by amount, not by the parcel's arrival), the membrane becomes a little fuller and more open through its own living channels:
      - a little less at rest: tauter, less gathered;
      - its curl unrolling a little;
      - folds and lobes a little fuller;
      - its crest standing 8% more, its foot fixed.
    - **Timing:** rising as the matter comes in, held softly for 1.5 s, settling into the state its matter holds.
    - **Unchanged:** b02d's optics, ground, giving and waking.
    - **Seen:**
      - colony 1 #2's arch rises and opens during uptake with its shape its own, settled by 141 s; waking stays the larger unfolding;
      - colony 6 #3 is a little fuller after its uptake and settles without waking.
    - **Weak:**
      - #3's response at walking distance is a few pixels;
      - in motion it may read partly as a deeper breath.
    - **Cost:** none measurable.
  - *2026-11-28: B02e too subtle (barely perceptible even side by side).*
    - *B02f, `/habitat/b02f`, for review* (doc 48 §11): nourishment as its own moment.
    - **Trigger and timing:** when a bout of actual uptake completes, it breathes in over 2.5 s, holds 1 s, and settles over 5 s into its matter's posture. Its size is nonlinear in what it took (from 0.55).
    - **Form:**
      - its middle swells along its own normal (9% of its length);
      - its curl unrolls from above (its foot as it was);
      - tauter;
      - folds firm;
      - its crest stands 10% more.
    - **On the way:** opening its curl past flat thinned the sheet to a blade and gave its foot a sharp corner; an 18% crest read as standing.
    - **Seen**, in standalone real-time clips:
      - colony 1 #2 visibly fills to a rounder shell (its arc about 190 → 240+ px, at least +26%) and settles;
      - colony 6 #3 at walking distance swells (silhouette height 111 → 122 px, +10%; lower body about +17%) and settles, staying dormant;
      - breathing over the same seconds moves it about ±1 px.
    - **Weak:**
      - two close gifts make about 9 s of fullness running into waking;
      - edge-on, the swell shows less;
      - at walking distance it is about 11 px on a 2268-px frame: beyond breathing, but small on screen.
    - **Cost:** none measurable.
  - *2026-11-28: **accepted and closed**, b02f the cumulative baseline* (doc 48 §12). The user: the fullness is "slightly exaggerated in isolated close-ups, but feels appropriate within the actual Habitat experience"; its amplitude is kept.
    - **Accepted decisions:**
      - drawing only, from each resident's own record;
      - giving gathers at the donor's foot as its parcel emerges from the root;
      - assimilation as cumulative permeation in a natural membrane (violet, lilac, pearl; champagne only at real exchange);
      - B's dense deposit at its own extent;
      - nourishment as a moment of fullness after a completed bout (2.5 s rise, 1 s hold, 5 s settle; nonlinear);
      - dormant partial recovery short of standing;
      - waking only at the simulation's 0.55.
    - **Coverage audit:** every resident of every colony is drawn and updated whatever the camera; responses come from its own uptake record. Two gaps were fixed:
      - small trickle gifts made no moment; the minimum is now 30% of the trickle, and colony 3 went from 0 to 21 moments;
      - partial recovery was anchored where the drawing began; it now uses the simulation's dormancy record `lowFill` / `deepest`, which nothing in the simulation reads.
    - **Run** (world 8 → 300 s, camera at colony 1):
      - 58 gifts and 53 moments in 13 residents of 5 colonies, up to 5 at once;
      - 25 of 26 dormant moments ended dormant;
      - both wakings were at 0.55;
      - the lowest dormant fold during a moment was 0.68.
    - **Clean footage** captured (below).
    - **Weak:**
      - the matter in a body reads as colour, not as B01's mineral structure;
      - the donor's moment is faint at walking distance;
      - a single small gift's recovery is nearly invisible at walking distance.
    - **Cost:** none measurable.

- [x] **B03 — Target and route semantics decision.** ***Accepted and closed 2026-11-29: `/habitat/b03final` is the cumulative baseline; `/habitat/b03net` is kept as the archived fallback. Deferred to the final global art-direction pass: some exposed tissue sections occasionally look oily and layered; some established veins and junctions look slightly like translucent plastic strips.*** *2026-11-27 (from B01's close): the outer transmission sheath reads as a broad, relatively featureless transparent ribbon. Its redesign belongs here, together with the network morphology, routing and integration with the substrate; it should eventually feel like ecological tissue, not a graphical representation of a transport path.* Clarify whether the shared pool and non-exclusive receiver uptake are desirable, whether root→hub→root is conceptually acceptable, and how cross-colony support should read. **Acceptance:** design decision documented; any simulation changes audited separately for routing, timeline and material conservation. This is **not** a visual polishing quick fix.
  - *2026-11-28: audit and design proposal, for design review; nothing implemented* (`docs/49-b03-tissue-network-audit.md`; `docs/images/b03-network-map-1200s.png`, `b03-network-at-rest-views.jpg`, `b03-transit-views.jpg`).
    - **Network:** one seeded network: 13 hubs at the colonies' centres (the anchors' bases), 8 strands in five separate trees, roots built on first use.
    - **Routing:** within a colony root → hub → root, 3.2× the direct way and turning back at the hub in 92% of transfers.
    - **Sheath:** a sleeve that travels with the matter; no network is drawn at rest.
    - **Implied conduction:** the colony skin's 39 static veins pulse a "slow light" where nothing moves.
    - **Silent failures:** a quarter of giving fails unseen between trees.
    - **Shared pool:** the addressee takes 89% of a gift, its neighbours (and the donor) the rest.
    - **Recommended:**
      - addressed arrival in the one substrate;
      - roots joining roots within a colony (hubs only where cords enter);
      - donors answering only needs their tissue reaches;
      - cords between colonies, revealed by use;
      - stationary tissue that swells and clears as matter passes;
      - trickles as a seep, gifts as pulses;
      - the decorative vein pulse retired (with E03).
    - **Order:** the simulation decisions are audited first (B03a), then the drawing (B03b).
    - **Five decisions** are listed in doc 49 §7.
  - *2026-11-28: B03a implemented and audited; B03b-1 studies for design review* (doc 49 §8–10).
    - **B03a** (`/habitat/b03a`; `SUPPORT` rules, off elsewhere):
      - **Arrival:** kept for its addressee 60 s, the donor blocked, then the ground's.
      - **Within a colony:** a Gabriel graph of its residents' feet and hub, so gifts go the short way; hubs are junctions only.
      - **Giving:** only to needs the tissue reaches; perception unchanged.
      - **History:** per join and strand, `carried`, `count`, `firstAt`, `lastAt`, `use`.
    - **Same-seed audit** (1200 / 2400 s):
      - conservation holds; failed sends 51 → 0;
      - within a colony 4.04 → 1.66 m, 3.2× → 1.01×, turning back 92% → 0%, 25 → 10 s;
      - the addressee takes 100% (one trickle unclaimed);
      - wakings and needs reached are within run variance (40 min: 24 vs 21 wakings, 36 vs 36 needs reached);
      - the balance is unchanged and drifts toward dormancy (S01).
    - **Bug fixed:** a new rule named `reserve` had overridden the giver's reserve through a duplicate key; it is now `keepFor`, and b02f matches again.
    - **B03b-1, three studies on one simulation and one material** (components/LivingTissue.jsx):
      - A, folded tissue (`b03fold`);
      - B, embedded lamination (`b03lam`);
      - C, membranous outgrowth (`b03grow`).
    - **What the three share:**
      - world-anchored tissue on every join, its presence from its record;
      - optical thickness and lilac-violet chroma, with luminous rims and an imprint in the ground;
      - resting undulation;
      - real parcels making it fuller, risen, calmer and clearer, then settling;
      - b01i's matter without its sleeve;
      - the colony skin's vein pulse still (`veinPulse`).
    - **Seen:**
      - A: folded violet membranes joining feet; busy at hubs.
      - B: the most legible at walking distance; risks reading as petals.
      - C: the weakest; it reads only up close.
    - **GPU** (walk / close, ms): b02f 12.9 / 9.9; A 8.2 / 9.5; B 8.3 / 9.3; C 8.1 / 9.0. A per-frame texture upload had cost 6–7.5 ms; the profiles are now uniforms.
    - **Open:**
      - the direction, or a combination;
      - junctions;
      - cords;
      - C's future.
  - *2026-11-28: B03a **accepted** (its simulation the baseline for the next visual study); B03b-1 reviewed; B03b-2 for visual review* (doc 49 §11).
    - **B03b-1 verdicts:**
      - A has potential but reads as purple cabbage or fabric;
      - B is rejected (petals, stepping stones);
      - C is the direction (tidal emergence), too weak.
    - **B03b-2, Tidal Lamination** (`/habitat/b03tide`, components/TidalTissue.jsx): one continuous tissue.
      - **Body:** an embedded body of stacked thin layers with soft lips (swash edges).
      - **Laminae:** low stacked sheets with lobed outlines, peeling off it and sinking back, three on local joins, two on cords as established.
      - **Pools:** joins merge into shared pools at feet and hubs.
      - **Tide:** a slow tide (about 36 s), genuine deformation between low and high poses (C's had been terrain clipping).
      - **Palette:** pearl, lavender, smoky violet, grey-blue, restrained opalescence.
    - **Local vs cords:** a colony's own joins hold their form at rest; cords only as established.
    - **Fixed before review:**
      - square-cut lamina and body ends (cellophane plates);
      - pointed tips (shards);
      - local joins dimmed by history (invisible at walking distance);
      - a constant least opacity that drew every sheet's outline at grazing angles;
      - pools vanishing at once and joins that had left the network never receding;
      - presence eased in frame time (a seek eased on camera; now in simulation time).
    - **Seen:**
      - layered sheets and swash lines near feet;
      - a continuous band at walking distance;
      - junctions merge;
      - the established cord shows a lifted section;
      - full unfolding with the matter glowing inside at colony 6 during a gift.
    - **Weak:**
      - still restrained at walking distance (a band, not sculpture);
      - depth colour faint;
      - overlapping laminae can still read as translucent sheets.
    - **GPU:** 9.0 / 10.9 ms at 146 s (its own share 0.6 / 1.5 ms; up to +2 ms close during an arrival).
  - *2026-11-29: B03b-2 **rejected** (archived): unfinished geometry and holes, vegetable-like sheets, grey and flat, nearly static, competing with b01i.*
    - **B03b-3, Substrate Veins:** a local study on one join first (colony 6 #2–#3; doc 49 §12).
    - **A, agate ribbon** (`/habitat/b03vein`): the strongest. A clear twisting lens-section ribbon that turns onto its edge at two swells, with agate laminations seen through its real thickness. It breathes on its own (9.5–13.5 s); during a transfer it lies down over the matter.
    - **B, braided strands** (`/habitat/b03veinb`): weaker (thin glass threads).
    - **First rounder body:** rejected on render (milky worm).
    - **For art-direction review;** network, junctions and cords wait for approval.
  - *2026-11-29: A accepted as the morphological direction (not yet material or transmission).*
    - **B03b-4, the refined tissue** (`/habitat/b03veinr`; A `/habitat/b03vein` is the fallback; doc 49 §13).
    - **Material:** a soft mineral body of its own (laminations apart by hue near the ground's lightness, denser through its thickness, satin, no white rim or bright ends).
    - **Drawn before b01i's matter:** A lay over it, as neither writes depth. B01i's structure inside it: correlation 0.68 in A, 0.997 now.
    - **Where matter passes:** fuller, taut, clearer; then it returns.
    - **For visual review** before network-wide work.
  - *2026-11-29: b03veinr directionally accepted* (its material, form and resting motion; kept as the fallback).
    - **B03b-5, the vein carrying its matter** (`/habitat/b03veinc`; doc 49 §14).
    - **Breaks:** the breaks in the matter (also in the matter alone) were B01i's own field severing its narrow lit core; the core's lit sheets now never fall below half (study-only rule, `coreContinuity`).
    - **Two passes:** the tissue's body before the matter, its near wall after it.
    - **Where matter is:** a bolus, taut, partly clearer.
    - **Settling:** about 5 s (B02f's language).
    - **For visual approval** before network-wide integration.
  - *2026-11-29: B03b-5 **accepted** as the basis for the network (b03veinc kept as the local fallback).*
    - **B03b-6, the network-wide candidate** (`/habitat/b03net`; doc 49 §15).
    - **Motion:** resting motion at 38% of the study's; no fullness ahead of the matter; carrying unchanged.
    - **Joins:** a colony's own joins fine and subordinate.
    - **Cords:** broader, denser and more layered as established (S2 4–5, S3 1–2); latent ones embedded.
    - **Junctions:** ends diving into feet and hubs, no nodes.
    - **Parcels:** it follows up to 16, the strongest kept.
    - **Real inter-colony gift reviewed:** #71, 4 → 5 across S2, about 250–283 s.
    - **GPU:** about +0.4 ms walking.
    - **For final B03 approval.**
  - *2026-11-29: b03net directionally approved (fallback).*
    - **B03b-7, grounding and continuity:** the final candidate `/habitat/b03final` (doc 49 §16).
    - **Changes:** veins follow the ground's curvature; ends go into feet and hubs as roots, holding matter there (the hub crossing now continuous); no wire (width floor and organic variation); softer edges.
    - **Recommended:** close B03 with b03final.
  - *2026-11-29: **B03 closed** with b03final (doc 49 §17).*
    - **Clean presentation footage** (`docs/presentation/final/media/b03final_*`):
      - the inter-colony gift on the 4–5 cord, elevated;
      - colony 6 at rest, its gift and settling, at walking distance;
      - colony 5's hub and #3's foot crossed by the 4 → 5 gift.
    - **Deferred to the global art-direction pass:** an oily, layered look on some exposed tissue; some veins and junctions slightly like translucent plastic strips.

- [ ] **B04 — Adaptive Connectivity (future, optional study).** *Recorded 2026-11-28; not to be implemented in B03.* Persistent unmet needs across a gap in the tissue (B03a: in 20 minutes, 244 resident-seconds of a resident perceiving a need it cannot reach) could, over time, influence tissue development and establish new connections, so the network's morphology becomes emergent. **Acceptance:** to be set if it is opened; any growth audited for routing, timeline and conservation as B03a was.

## Environment / visual noise

- [x] **E01 — Ambient colorful wind vs real signals.** Colorful wind is welcome; weak rose/lilac cue currently blends into it. **Acceptance:** genuine need/release signals can be perceived as local informational change without pretending to carry matter; quiet ambient airflow remains beautiful.
  - *Status 2026-11-24: iteration 1, "Iridescent Atmosphere & Signal Modulation", implemented, awaiting review.* `/habitat/e01` = a02f + `airMedium` (AirWisps `medium`, lib/wisps.js). It reworks the existing air (AmbientAir's wisps, as in Explore) rather than adding a system. A/B, emission, sensing, the wind field, acknowledgement, Explore and Atlas are unchanged; every other space draws as before (all behind a `MEDIUM` define).
    - **Why it was surface-like (measured).**
      - The wisps were drawn into a buffer without depth and laid over everything, membranes included.
      - They were held off within 4–9 m of the eye.
      - They lived in a few drifting regions and the colonies' filaments, mostly near the ground.
      - At walking height they changed the picture very little: mean 1.5 (arrival), 0.9 (in colony 8) and 0.2 (open ground, 0% of pixels changed by more than 6), against 7.2 seen from above (20%). From above they lay on the ground as pale patches.
    - **Implementation.**
      - *A medium everywhere, held in the world.* The air's own release points sit one per cell of a 6 by 6 lattice over the world, drifting slowly downwind as the regions did. About two-thirds hug the ground (0.12–1 m: terrain-following); the rest are held at 1.2–3.8 m (air at and above the eye). They rise and fall gently over the land, release in broader bands, and flow more steadily (with gaps).
        - Points kept about the visitor were tried first. They showed the air where the visitor had been, because residue appears only tens of seconds after release.
      - *Depth.* Drawn in two layers by distance (crossfade 3.5–6.5 m). The far layer is laid under the forms (renderOrder −0.5), so it passes behind membranes; the near layer is laid over them. A grain does its work only in its own layer.
      - *Near and above.* Its fine traces come to within 1–3 m (Explore's air never came nearer than 4–9 m); its mist only near and in the middle distance. Air held above the eye shows against the sky at about a third.
      - *Colour.* Cloud iridescence, inherent to the medium (the air's own staining field). It is quiet almost everywhere (silver-blue, lavender, pearl), passes through rose, pearl, a narrow mint and pale cyan where the stain rises, and turns a little toward the sun. Little pearl wash over it, a step less bright, fuller in colour.
      - *Cue.* Only the commons' real puffs (M5M4's reveal: position, strength, age, kind). Where one is, the medium is fuller and broken as a plume is (patches that move; the amount does not). It takes the cue's own colours with iridescent passages: a need's rose toward lavender; a release's lilac toward ice and pale cyan, silver as it fades.
        - Shown up to about 4 m above the floor (the cue lies at 0.5 m), and read at 1.6 times the puff's radius (place and strength are the simulation's).
        - It is carried by the fine traces; its mist is drawn out along the air (fuller round mist read as glowing puffs).
    - **Evidence.**
      - `docs/images/e01-iridescent-atmosphere.jpg`: a02f against e01 on open ground, in colony 8, from the elevated overview, and during colony 8 #1's real release cue (44 s, 52 s), same cameras and seconds.
      - `compare_a02f-vs-e01_release-cue-in-the-medium_colony8_realtime.mp4` (media): the same cue in real time, world 30 → 56 s, from one standing place.
    - **Reading** (my assessment; not yet walked by the user).
      - The medium now exists around and above the visitor, passes behind membranes, and carries faint iridescent colour (cyan and lavender streams over open ground and from above).
      - The real release cue shows within it as lilac–rose that travels downwind with the puff.
      - At walking height it is still subtle in stills and reads mainly in motion.
      - The cue region is small (the simulated puff is about a metre across early on).
      - A few small round rose dots remain inside the cue (grains seen end-on).
      - The suspended layer adds little against the pale sky.
      - Opaque forms nearer than the far layer can still be overdrawn by far air.
      - Marine snow stays distinct: discrete floc versus a continuous, diffuse medium.
    - **Cost.** Walk through colony 8, dev, two runs each, same session: e01 frame median 12.9 and 13.5 ms (p95 14.3–14.5); a02f 12.4 and 13.0 ms (p95 13.3–15.1). About +0.5 ms. Build passes; no shader errors.
    - **Next (iteration 2, per the brief).** Refine the signal's readability and its relation to residents' perception and acknowledgement.
  - *2026-11-24, the user's walk through e01:* at times plasticky, too diffuse and hard to read. Broad cyan and pink washes overlapped membranes, terrain reflections and other air, ordinary air could not be told from real cues, and there were blurred pink and blue dots in the sky. The world-space architecture and the real cue bindings are kept.
  - *Status 2026-11-24: iteration 2, "Atmospheric Refinement & State Legibility", implemented, awaiting review.* `/habitat/e01b` = e01 + AirWisps `medium: 'fine'` (a `FINE` define on top of `MEDIUM`). e01 and a02f are unchanged. A/B, the wind field, cue emission and sensing, acknowledgement, A01/A02/X01c, B's material, Explore and Atlas are unchanged.
    - **Audit.**
      - *The sky dots* are E01's own wisps: hiding them removes the dots, while AmbientAir's dust adds a mean of 0.12. Iteration 1 let grains show against the sky at 0.3 (M5M4 had 0.06). Grains moving steeply on screen are drawn round (so they do not read as rain), so the colonies' rising air showed as blurred points, rose where a need had tinted them.
      - *The washes* came from:
        - the broad release (2.6×) and 15% mist;
        - the staining field's broad hue;
        - the composite's chroma ×1.5;
        - the cue read at 1.6× its radius and up to 4 m.
      - AmbientAir's own soft and resident motes are unchanged and remain E02's.
    - **Implementation.**
      - *Structure:* each of the medium's points lets its residue out along five fine threads, about 1.6 m apart and each at its own height, which fray and part as they age into strands, partly coherent wisps and gaps. Mist is down to 6% and grains are finer. The threads, like the colonies' filaments, are dense lines by design (density cap ×3), a little brighter.
      - *Ordinary air:* silver-blue, lavender and cool pearl, varying from strand to strand and along each. Iridescence is sparse and fine: narrow passages of colour along and across the strands (by thread and age, turning with the view and toward the sun), only where the air's own stain rises. Muted rose and pale cyan are narrow; there is no mint. The composite's chroma is ×1.15.
      - *Cues:* read at the puff's own radius and around its own height (full to 1.1 m, gone by 2 m). One coherent colour of its kind and its own progression, with fine passages through it: a need's rose to muted pink-violet; a release's lilac, ice-blue, then silver. Where cues overlap the stronger kind's colours hold (no muddy average). At most about ×1.4 more light, with a plume's breaks along it; mist barely.
      - *Dots:* grains moving steeply on screen fade instead of being drawn round; grains against the sky ×0.06, mist ×0.25.
      - *Compositing:* the near layer only within 1.8–3.2 m (was 3.5–6.5 m), so air behind a nearer membrane is laid under it.
      - *Diagnostic:* `uCueOnly` draws only the cue's part of the medium. It is set only from the console, never in the experience.
    - **Evidence.** `docs/images/e01-iteration2-states.jpg`: e01 against e01b, same cameras and seconds, at walking height:
      - ordinary air with no cue nearby, alone and composited (open ground, sim 20 s);
      - a real release cue (colony 8 #1, sim 40 s), composited and its modulation alone;
      - a real need cue (colony 2 #2, breathed at 84.9 s with show 0.6, seen at 88 s), composited and its modulation alone.
    - **Measured** (pixels lit over 12 on black).
      - The medium alone on open ground: 45% → 37.5% of the frame, mean 25.5 → 16.1.
      - The cue modulation alone: release 12.7% → 5.3%, need 19.2% → 6.1%.
      - No sky or cue dots in e01b's views.
    - **Dynamic check** (cue modulation alone, colony 8, sim 30 → 70 s at 4×, scratch only). The modulation stays with the puffs about colony 8 and drifts slowly with them; the air is slow. It is already there at 32 s (earlier puffs nearby), so the clip does not show its emergence cleanly, and its dissipation after 70 s was not covered.
    - **Reading** (my assessment).
      - The air's structure and restraint are clearly better: strands and gaps instead of washes, a calm cool palette, no dots, the cue concentrated where the real cue is.
      - But the cues are now faint in the composite at walking height (the need barely). A cue shows only where a strand happens to pass through its real-size puff; on colony 6's landing ground no strands passed at all in the review.
      - Signal readability is the open problem. It was not compensated with radius, opacity or saturation, per the brief.
    - **Recommended next (the main one).** Let the medium carry what it passes through. Grains that cross a cue would keep its tint for some seconds as they drift on, as dye in air does, so a cue reads as a coherent coloured stretch of strands travelling with it, without enlarging its footprint. This needs a small per-grain state in the wisps' simulation. Then the residents' perception and acknowledgement.
    - **Remaining limitations.**
      - Far air can still overdraw opaque near forms.
      - The colonies' filaments follow the visitor's nearest colonies and appear some tens of seconds after the visitor arrives.
      - AmbientAir's motes are E02's.
    - **Cost.** e01b walk through colony 8: median 12.6 ms, p95 13.6 ms (dev; e01 12.9–13.5 and a02f 12.4–13.0 in a comparable session). The build passes; no shader errors. No footage was added (comparison image only, per the brief).
  - *2026-11-24, the user on e01b:* better ambient structure, but a significant regression in signal legibility: "I have to actively strain to see whether any cue is present." The cause is architectural: a cue was visible only where the ambient wisps happened to pass through it. The user asked for real cue fields to drive the medium's manifestation directly, in the same visual language but not necessarily the same particles. Stronger local contrast, density and opacity are allowed. Delicate structure and gaps stay; no broad washes; no symbols. Retained colour must not run beyond the simulated field. Criterion: a visitor exploring casually notices an event without searching.
  - *Status 2026-11-24: iteration 3, the cue's own air, implemented, awaiting review.* `/habitat/e01c` = e01b + AirWisps `cueGrains` (CUE_GRAIN in components/AirWisps.jsx); e01b is kept. The mechanisms, cue data, wind, A01/A02/X01c, B, Explore and Atlas are unchanged.
    - **Architecture.** Each real puff the wisps are given (the 32 strongest in sight: centre, radius, strength, kind, progression) carries 192 grains of its own, placed procedurally in the vertex shader. There is no new simulation.
      - They lie in seven fine strands across the puff, at its own height (0.15–0.85 m about the cue's 0.5 m), along the way the air goes there (the field the commons carries the cue on, at its height and on its clock), flowing along their length, gently curving, with moving breaks and gaps.
      - How much shows is the puff's own field (a gaussian of its radius at its strength). So the cue is seen wherever it is, whether or not ambient strands pass there, and nowhere it is not. It spreads as the puff's radius grows and thins as its strength fades.
      - No colour is retained beyond the field, so nothing propagates past the simulated cue.
      - Drawn into the medium's own buffers (near and far layers), so it shares the composite. There, where the air is a cue's, it may reach 0.78 opacity (0.6 elsewhere) and is lighter and fuller in colour. The ambient strands' own cue tint (iteration 2) stays as a secondary effect.
    - **States.**
      - A need is warm: rose to a muted pink, red above blue.
      - A release is cool: lilac moving early toward ice-blue, then silver as it travels and fades, and it is drawn fuller. Its colours are close to the ordinary air's, and lilac alone sat in the ground's own hue.
      - The two were first allowed to meet (a need's pink-violet equalled a release's lilac) and are now kept apart. Ordinary air is e01b's.
    - **Line of sight.** Strands lying along the line of sight drew together in perspective into a burst. Fading them hid a release carried toward the visitor, so they are drawn short and a little fainter instead.
    - **Evidence.** `docs/images/e01-iteration3-cue-air.jpg`: e01b against e01c in the complete view, at walking height:
      - colony 8 #1's real release (from 34.1 s), standing at 1.3 m with the air coming toward the visitor, and from the side;
      - colony 6 #3's real need (from ~132 s) on its landing ground, where e01b showed nothing;
      - the need over time (131, 136, 150, 175 s).
    - **Dynamic check** (stills of the complete view while the simulation advances).
      - Nothing shows before each event (36 s, 131 s); the cue appears after it, is carried and spreads with its puff, and thins as it fades.
      - A pink trace near colony 8 at 90 s is another real need, there at that time.
    - **Reading** (my assessment).
      - A need is now plainly noticeable at walking height without searching: warm strands across the ground where the call is.
      - A release is clearly noticeable when its air comes toward the visitor (a cool ice-blue spray of strands from the colony), but faint seen across the air over a pale crust.
      - Later, strands lying along the view become short marks, which can read as specks.
    - **Remaining.**
      - The release's visibility depends on view and background.
      - End-on short marks can read as specks.
      - The cue strands' height is a drawing choice about the cue's simulated 0.5 m.
      - Far air can still overdraw opaque near forms.
      - AmbientAir's motes are E02's.
    - **Cost.** e01c walk through colony 8: median 10.5–13.2 ms, p95 13.1–15.1 ms across sessions (dev; e01b 12.6/13.6 in its own). The cue's grains are about 6,000 instances. The build passes; no shader errors.
    - **Next.** Refine the release's visibility across the air and over pale ground, and the end-on marks. Then resident perception and acknowledgement (the brief's later iteration).
  - *2026-11-24: e01c rejected by the user (the field-driven architecture kept).* Its parallel streaks read as sci-fi speed lines, conspicuous but disconnected from the world, and it stuttered ("一顿一顿的…像迪厅蹦迪"), to be treated as a bug. The user asked to diagnose continuity first, then change the primitive: a continuous optical medium of soft, overlapping, partly transparent folds with gaps and restrained pearlescent colour, drifting with the real cue. No streaks, particle showers, bubbles, membranes or uniform fog.
  - *Status 2026-11-24: iteration 4, implemented, awaiting review.* `/habitat/e01d` = e01b + AirWisps `cueVeil` (CUE_VEIL in components/AirWisps.jsx). e01, e01b and e01c are kept; mechanisms, cue data, wind, A01/A02/X01c, B, Explore and Atlas are unchanged.
    - **Continuity diagnosis** (e01c, 8 s real time during colony 8's release).
      - The whole scene was smooth: frame median 14 ms, p95 15 ms, one 115 ms frame (a dev-build hitch).
      - The puffs were smooth: the between-step fraction is continuous, and the strongest puff moved 1–2 mm a frame.
      - The stutter was identity. The grains belonged to slots, and the slots were re-sorted by strength every frame: 19 times in 8 s a new film's puff came in on top and up to all 32 slots changed puff at once, so every grain jumped.
      - Secondary: the strands' phase was divided by a radius that grows, so grains raced along as puffs spread.
      - Fixed in e01d: each puff keeps its slot while it is given (by id; a new one takes a free slot), and its look is seeded by its id. Measured in e01d: 1 slot change in 8 s, only as a puff entered and another left.
    - **Primitive.** One pass over the screen into the medium's near and far buffers follows each pixel's ray through each real puff's air: a column about its 0.5 m, as wide as twice its radius, faded to nothing at its edge.
      - Inside are open folds: thin layers lying roughly level, warped and slowly turning in the puff's own frame, thicker and thinner, with gaps. Closed noise surfaces were tried first and made rings and bubbles.
      - The amount is the puff's own field (its gaussian at its strength), so the folds drift with the puff, spread as its radius grows and thin as it fades. Nothing shows beyond the field, and nothing depends on ambient wisps.
      - It thins near the eye, so a visitor standing in a cue is not wrapped in it.
      - Colours are pearlescent and turn across the folds and a little with the view: a need warm (rose to pearl); a release cool (lilac and ice to pearl, toward silver as it travels and fades).
      - Same composite as e01c (the cue's part fuller).
    - **Cost.**
      - First version: frame median 44 ms in a dense view; that would itself stutter.
      - Reduced by:
        - integrating only the current layer's distance band (each pass had integrated the whole ray);
        - passing over faded puffs;
        - skipping samples where the field or height leaves nothing;
        - 10 samples per ray with a small fixed per-pixel offset.
      - Now: dense need view median 17.4 ms, p95 18.8, max 23 (no frame over 33 ms); walk through colony 8 median 10.9 ms, p95 13.8.
    - **Evidence.**
      - `docs/images/e01-iteration4-cue-folds.jpg`: e01c against e01d at the same simulated times and cameras (release front and side at 46 s; need at 136 s), plus e01d's need from the side.
      - `technical_e01d_cue-folds_release-and-need_realtime.mp4` (media, technical): continuous motion of both events. The need clip starts at 136 s, after its call (that page had already run on), so its appearance is not shown there; the release clip shows its appearance.
    - **Reading** (my assessment).
      - The cue now reads as soft, layered, pearlescent folds in the air, not lines: a release as cool ice-lilac veils about the colony, a need as warm rose folds over the ground. It moves smoothly with its puff.
      - Remaining:
        - The release is still faint seen from the side over the pale crust.
        - From some angles the need's folds form arcs close to rings.
        - Some fine sampling grain remains inside the folds.
        - The column's height is a drawing choice about the cue's 0.5 m.
        - Far air can still overdraw opaque near forms; AmbientAir's motes are E02's.
  - *2026-11-24: e01d reviewed by the user: a substantial improvement in direction, to be the baseline for refinement.* Its folds and restrained iridescence work well at medium and long distances. Seen while exploring:
    - fine, particle-like grain in the coloured medium, stronger approaching or moving through a cue;
    - the grain changes as the camera moves, so the medium feels unstable and noisy;
    - folds and overlapping cues sometimes crowd into a dense region;
    - in some views the coloured grain lies over foreground strands.
    The user asked for these to be investigated as rendering and compositing problems first, keeping the palette, the field-driven architecture and stable identities. No redesign, no particles, no streaks.
  - *Status 2026-11-25: iteration 5, implemented, awaiting review.* `/habitat/e01e` = e01b + AirWisps `cueVeil: 'refined'` (CUE_FOLD in components/AirWisps.jsx), set by its own space flag `airFolds`. e01d and all earlier versions are kept; the commons, cue data, wind, A01/A02/X01c, B, Explore and Atlas are unchanged.
    - **Diagnosis** (e01d, the cue alone, a close need view at 136 s; `docs/images/e01-iteration5-refinement.jpg`).
      - The grain was sampling: ten point samples per ray through folds a few centimetres thin. With e01d's fixed per-pixel offset they fell between samples as speckle; without it, as rings. With 80 samples the folds came out smooth.
      - The offset is fixed on the screen while the folds are fixed in the world, so every camera move re-dealt the speckle: a 3 cm step changed it everywhere. That is the instability seen in motion.
      - The folds' hue wrapped (`fract`), jumping from one colour to another, so the speckle was coloured.
      - Crowding: each puff carried its own folds, so overlapping puffs (a release is several films' puffs) laid several different sets across each other, and their light added.
      - Over foreground strands: the medium's far layer is laid after all solid forms and the near layer after everything, without depth, so folds behind a strand were drawn over it.
      - Also found: e01d's `cueVeil: true` is M4C's flag too, so e01d also showed M4C's faint billboard veils (`CueVeil`, about 6% each, only at fresh puffs). Not a source of the grain; e01e does not show them.
    - **Changes** (rendering and compositing; no change to the cue itself).
      - Each step's share of the folds is integrated exactly from its two ends, with no offset: smooth, and steady under a moving eye, without blurring the folds. Each pixel's ray still crosses each real puff's column (twice its radius, about its 0.5 m), in 8 steps.
      - One set of folds through the whole medium, carried with the cue's own drift (the near puffs' steps since the last frame), shown by each puff's field: overlapping puffs show the same folds more fully, not another set. Their crowding is held from each puff's summed cue, saturated once at its centre (square-rooted, so several puffs still read fuller than one), and the overall light is held below a knee.
      - Fewer, thinner folds: about one in 0.8 m of height, a few centimetres thick, thicker and thinner along their length, with a faint soft edge; fuller only in places, with open air between, never wholly gone where a cue is. A stronger field shows its folds thicker and with fewer gaps, so a fresh need, small as it is, reads as strong.
      - The colour turns smoothly over e01d's whole palette (no wrap); thick parts a little more pearl.
      - Depth: the scene's depth after its solid forms is copied each frame (the drawing buffer's 24-bit depth with stencil), and the medium's layer is drawn there, from a hook just before the far layer is laid; each ray's folds stop at the nearest solid form. The near/far split for the transparent membranes is unchanged.
      - Continuity: a new puff is drawn rising over its first 1.5 s, and with all 32 places given, the weakest is drawn at nothing. A puff born at full strength (sim 147.3 s, a new film's puff at about 7× the reference) had dimmed the need's crowding in one frame, a visible jump in the recorded walk; gone after this.
      - Near the eye the folds thin away from 0.5 to 2 m (e01d: 0.8 to 2.6 m).
    - **Continuity checks.**
      - Slots and identities are e01d's (stable). The folds no longer depend on slots or seeds at all.
      - Frame-to-frame change over the four recorded 20 s walks (frame-stepped): no jumps above twice the local level except at the encoder's keyframes, for e01d and e01e alike, after the rise above.
    - **Cost.**
      - Real-time walks, clean conditions (before the last colour, edge and rise changes; the pass itself unchanged).
        - Release: e01d median 13.6 ms, p95 19.2; e01e 13.8, 17.3.
        - Need: e01d 14.7, 17.1; e01e 14.1, 17.5.
        - Each has one or two isolated frames of 110–170 ms at different moments (dev-build hitches).
      - GPU time of the medium's pass at the dense release view (sim 49 s, standing at 1.3 m), final code, by timer queries.
        - e01d: 10.2 ms with its folds, 0.7 without.
        - e01e: 13.5 ms with, 3.3 without. The folds cost about the same as e01d's; drawing the layer mid-frame for the depth costs about 2.6 ms on this GPU.
      - Later real-time readings in the session were not usable: the browser had slowed to about 50 ms a frame for e01d as well.
    - **Evidence.**
      - `docs/images/e01-iteration5-refinement.jpg`.
        - The same walks at the same moments, e01d above e01e: a release walked into from about 12 m, and a need walked into past an old release.
        - The grain diagnosis. Its e01e panel is from an earlier tuning of the same integration.
        - The occlusion at the arch tube.
      - `compare_e01d-vs-e01e_cue-folds-walk-in_release-and-need_realtime.mp4` (media, comparison for review): both walks, e01d above e01e, the same seconds and camera, frame-stepped.
      - Static views at e01d's cameras and times (release front and side at 46 s, need side and front at 136 s) were compared during tuning (scratch only).
    - **Reading** (my assessment).
      - The cue is now a smooth, delicate, pearlescent medium: fine folds with open air between, steady under a moving camera, with no speckle approaching or walking through. Overlapping puffs no longer pile up separate fold sets. Folds behind a solid strand no longer lie over it.
      - The release reads about as present as e01d's at medium distance, and walking into it there is a soft ice-lilac veil.
      - Remaining:
        - The need is calmer than e01d's at about 4 m: soft rose-lavender folds rather than e01d's bright rose arcs. Part of that brightness was e01d's sampling and its near-rings, but it is a real loss of presence. One parameter (`sigma`) raises it if wanted.
        - The folds evolve with the air's own clock, so the same moment on two page loads shows different folds.
        - Translucent membranes are still ordered only by the near/far split.
        - Drawing the layer mid-frame costs a little GPU time; AmbientAir's motes are E02's.
  - *2026-11-25: e01e accepted by the user as the visual and rendering direction of the atmospheric medium* (smooth pearlescent folds, temporal stability, reduced overlap and depth-aware compositing work in exploration). One final spatial refinement before closing this part: the coloured currents often looked too low, attached to the terrain or emerging from beneath it, and some vertical movement read as sinking. To keep: the material, palette, analytic integration, depth handling and stable identities; the signal's propagation, sensing and behaviour unchanged.
  - *Status 2026-11-25: iteration 6, implemented, awaiting review.* `/habitat/e01f` = e01e + `airFolds: 'lifted'` (AirWisps `cueVeil: 'lifted'`, define FOLD_LIFT in CUE_FOLD). e01e is kept as the fallback baseline; nothing else changed.
    - **Found** (e01e).
      - The folds showed in a band from the ground to about 1.55 m, fullest at 0.3–0.85 m, and the folds themselves were layers of height over the ground, so they mirrored the terrain. They faded to nothing at the ground, so they seemed to come out of it.
      - Sinking: the folds' phase advanced with time, so each fold descended about 1.4 cm/s. The warp's noise was carried along its diagonal, so its undulations moved down about 10 cm/s, and the gaps about 2.5 cm/s.
    - **Changes** (drawing only).
      - Layers mostly level (a third following the ground), undulating gently over 15–20 m (about ±0.9 m).
      - Nothing moves down: the phase term is gone, and the noises turn sideways and rise about 1 cm/s.
      - Each puff shows the layers in its own band:
        - at emission 0.05–1.15 m, about its resident;
        - rising and thickening as the puff spreads (by its radius, over about its first 30 s) to about 0.5–2 m, fullest at 0.75–1.3 m and fading softly above;
        - with a clearance from the local ground rising from 0.08 to 0.45 m;
        - its height reckoned half from its own floor and half from the floor beneath, so it is smoother than the terrain;
        - with a gentle, slow variation (±0.28 m over about 25 m, about two minutes) and ±0.12 m between puffs.
      - As a cue spreads and fades it thins and opens rather than sinking: density diluted as its band thickens, folds thinner, more gaps.
      - Tried and corrected:
        - a band up to about 2.7 m: its folds, seen from below, drew long lines against the sky;
        - level layers without the undulation: long straight lines across the view at a distance.
    - **Sensing and drawing.** The cue a resident senses has no height: `cueAt(x, z)` sums its puffs by place (lib/morph.js), and its puffs are carried by the air at 0.5 m over the ground. The rising band is drawing only. Propagation, sensing and behaviour are unchanged.
    - **Continuity and cost.**
      - Frame-to-frame change over both recorded walks: no jumps apart from the encoder's keyframes.
      - The band is worked out before the folds, so a step outside it costs nothing more. At the dense release view (sim 49 s, 1.3 m), the folds' GPU time is 8.8 ms (e01e 10.2, e01d 9.4). Real time there: median 17.5 ms with them, 12.0 without (e01d 18.5 and 11.8).
      - That reordering came after the clips. It gives the same result, apart from steps too faint to count.
    - **Evidence.**
      - `docs/images/e01-iteration6-suspended.jpg`: static views at walking height (release front and side at 46 s, need front and side at 136 s, e01e above e01f), the release walked into, and the isolated optical field.
      - `compare_e01e-vs-e01f_suspended-folds_walk-in_release-and-need_realtime.mp4` (media): both walks, the same seconds and camera.
      - Distant views (about 12–15 m) were compared during tuning (scratch only).
    - **Isolated optical field, kept** as candidate study and final-video material, marked as enhanced diagnostic views, not the scene (media README). These are the black-background views:
      - the e01f need walk with only the cue's light over black (forms hidden, their depth kept);
      - E01's diagnosis stills: the cue alone ×4 and the change after a 3 cm step ×8 for e01d point-sampled, e01d with 80 samples and e01e.
    - **Reading** (my assessment).
      - The currents now leave their resident low, then hang in the air with open space beneath, undulate gently and thin as they go, without sinking or appearing from the ground.
      - Remaining:
        - From far away an old release at about eye height can still show as a faint short line near the horizon.
        - Walking through, the band is about the eye; the near fade (0.5–2 m) keeps it from wrapping the visitor.
        - Translucent membranes are still ordered only by the near/far split.
    - **Next, if accepted.** Close the atmospheric visual iteration with e01f (e01e as fallback), then E01's resident perception and response. First an audit at walking height: what a resident visibly does when the cue reaches it (Study 39's registration on the membrane, `cueAck`, is still on in this lineage), and what the simulation does with it (gathering, thresholds, responses).
  - *2026-11-25: e01f provisionally accepted by the user as the cumulative atmospheric baseline.* One last minor change was asked for: the folds a little more drawn out and relaxed along the wind, with less pronounced bulging (the user's note: a little too small and too curved, "the blue belly", dreamy though they like walking through it). Elevation, optics, palette and the walk are to be kept, without enlarging the signal field.
  - *Status 2026-11-25: iteration 6b, implemented; with it the atmospheric visual part of E01 is closed (as the user asked).* `/habitat/e01g` = e01f + `airFolds: 'stretched'` (FOLD_WIND).
    - The folds' warp, undulation, ripple and gaps are drawn out along the air's prevailing current (the mean heading of lib/air.js's slow drift, −0.2 rad), about twice as long that way as across it, and the warp is three-quarters as deep.
    - The heading is fixed: following the turning current, the whole fold field would swing about its origin.
    - Bands, fields, colours, depth and the walk are e01f's. e01f and e01e are kept.
    - Evidence: `docs/images/e01-iteration6b-along-the-wind.jpg` (e01f against e01g, the same frame of the simulation on one page). The long blue "belly" arc crossing the view on the way to colony 6 is gone, replaced by long, gentle bands. Seen front-on, the release is a little fainter.
    - **Remaining, in the user's words** (recorded, not acted on): the colourful air still feels slightly at odds with the world from afar, though right up close. It reads as occasional patches of colour, and people may still not know what the residents are doing. That is the next part's concern.
    - **Footage recommended for this milestone** (not captured yet): a clean real-time walk through e01g from open ground into colony 6 during its need (world about 128 → 150 s), and a standing view of colony 8's release (about 30 → 60 s), with handles.
  - *Part 2, resident perception and response: audit, 2026-11-25 (read-only; nothing changed).* `docs/46-perception-response-audit.md`. Evidence: `docs/images/e01-perception-audit-colony6-sequence.jpg` (colony 6 from one camera at walking height, 30 → 190 s, e01g), a logged run of every resident's state from 0 to 220 s, and code reading.
    - **The concern holds.** The simulation has a clear chain (emit → sense → eligible → decide → act → consequence) for both cue kinds. Almost none of it reaches the residents' bodies.
      - Drawn: the cue's folds in the air; a kind-blind opal acknowledgement on films; the release bow; the dormant fold; B's parcel in the ground; a warm glow at a receiver's foot.
      - Not drawn: calling, hearing a need, eligibility, a donor deciding or giving, being supported, waking. The fields exist (`calling`, `needDose`, `heard`, `toGive`, `sentAt`, `supportedAt`, `wokeAt`, lib/lifecycle.js 817–955).
    - **Colony 6 A** (reproducible in e01g):
      - #1 releases 34.5–62.5 s (10 films and puffs, 37.1–58.1 s).
      - #2 reads that cue (dose 0.0043 at 51.5 s), recedes at 52 s and releases 72–100 s.
      - #3 forms from #1's residue at 106.5 s.
      - At 6 m the membranes barely change. #2's hearing, deciding and 20 s of receding show nothing.
    - **Colony 6 B:**
      - #3 goes dormant at about a third of its need and calls at 132.1, 147.2, 169.8 and 203.6 s.
      - #2 gives 0.026 at 140.5 s. The parcel goes 5.1 m in 32 s via the hub under the Bridgework and arrives at #3's foot at 172.2 s.
      - #3 goes 0.28 → 0.36 and stays dormant (waking needs 0.55). #1 gives at 189.5 s.
      - Nothing changes on the givers' bodies, and almost nothing on the receiver's.
    - **Display mismatches** (drawing):
      - The acknowledgement (`cueAck`, lib/signal.js 77–174) shows any cue above a visual threshold of 0.0012, need or release, on any living resident. The simulation reads needs only in holding residents, and acts on releases only when eligible and fill ≥ 0.7.
      - Responses that cannot act still flash the stain. Observed: colony 8 #1 at 76.5 s, colony 8 #2 at 104.5 s, colony 6 #2 at 120.5 s.
    - **Simulation matters, recorded for B03/S01 only:**
      - eligibility reads cumulative `taken`;
      - `heard` sticks, so gifts can follow a receiver that has woken;
      - delivered matter is shared residue;
      - `responses[].from` is miscredited with support on.
    - **Body vocabulary to use** (no new effect system):
      - posture (bow, relax, fold, lie);
      - crest sway and lean (`uWind`, which already carries `reach`);
      - gathering with a side (an arrival gathering, `ACK_GATHER`, is written but off);
      - breath depth and period;
      - cup and roll; recoil; the crest bead;
      - the warm foot, for matter only.
    - **Proposed sequence** (for discussion, not built): calling as an exhalation of the caller's crest that the rose fold leaves from → hearing as a turn and gathering toward the source (kind-aware, only residents that read it) → readiness as drawing in and lowering before a release, or a donor leaning toward the caller as `needDose` builds → giving as the donor's foot contracting and its body lowering, the parcel leaving from there (B01) → receiving as the foot opening and a dormant resident unrolling only by its share of the way to waking (B02), with waking a distinct event.
      - Suggested order: (a) honest acknowledgement; (b) calling, giving and receiving at the body; (c) readiness before a release.
    - **Questions for the user:**
      - Hearing on every resident that reads a cue, or only where it matters?
      - How much body motion is welcome?
      - Keep the opal acknowledgement in the grammar?
  - *Part 2, implemented 2026-11-26, awaiting review.* `/habitat/e01r` = e01g + `residentSense`, with `cueAck` and M4C's stain off. Drawing only: the simulation, its thresholds and its accounts are unchanged, so there is no simulation change to document. Code: `LifecycleLayer` `SENSE` (through `ScatterLayers`), the film material's `SENSE`. e01g and every earlier space are kept.
    - **The four stages, as the simulation has them:**
      - **Exposure** (a cue at its foot that it does not read: a need at a resident not standing, its own puffs): nothing on its body. The air shows the cue.
      - **Perception** (what the simulation gathers): a comb jelly's shimmer in part of the membrane. A release's is cool rows (lilac, ice, silver) in the upper body on the side toward the cue, beating up toward the crest. A need's is warm rows (rose, mauve, pearl) in the lower body toward the one calling, beating down into the foot. Its strength is its reading now (`cue`, `needCue`), its extent how far its gathering has come toward the threshold (`dose`, `needDose`). It rises and fades with the reading, never a flash. Adapted from Study 28J: rows, a travelling beat, each row in its own time, light added through the film rather than blended into it, its hue turning with the angle it is seen at.
      - **Commitment and execution, A:** receding (the simulation's 20 s between deciding and letting go) gathers the crown, with A01's bow, and the shimmer spreads round it; releasing, it opens as its films leave and the beat runs up toward the crest.
      - **Readiness and execution, B:** a turn toward the caller, the lower body drawn in, the breath held. At the send (`sentAt`) its foot contracts and lets go, by how much it gave (a gift, or a trickle of its spending).
      - **Receiving:** the foot opens while it takes matter up (`inflow`). Dormant, it unrolls only by its share of the way back to waking (colony 6 #3: 0.28 → 0.36 of 0.55, about a third of the way, drawn as 0.55 of that toward upright). Waking stays the simulation's stage change. **Calling:** one slow breath out at each call (`calling.last`).
    - **Limitation, identified rather than invented around:** B has no commitment state apart from the send; a gift goes the moment `needDose` crosses the threshold. Readiness is drawn from the simulation's own arithmetic instead: eligible (standing, fill ≥ 0.52, rested), near the threshold, and its reading now would settle above it. A faint, far call that holds the gathering below the threshold for minutes (colony 2 #2, heard by colony 6 #1 and #2 at about 78%) shows as hearing only. Trickle readiness is its spending gathering toward a parcel (`toGive`). A release's exposure and perception are one quantity in the simulation; the shimmer shows only what it reads (every living resident for releases, standing ones for needs).
    - **The visitor and the residents:** the visitor's noticing is unchanged: frost, gathering away, the dent, immediate, within about 3 m (checked active at 1 m in e01r: level 0.63, frost 0.26). The residents' perception builds over tens of seconds as the simulation gathers and forgets, and its consequences are the simulation's (a release, a gift). The visitor changes nothing in the lifecycle.
    - **Evidence** (diagnostic, not presentation footage): three frame-stepped clips with sim time and a state strip (the simulation's states, the drawing's values, each transition), in the media README; `docs/images/e01-part2-perception-response.jpg`.
    - **What reads, and what does not:**
      - At walking distance (3–5 m): A's commitment (#2 lowering and curling 52–72 s, then thinning as its films leave). e01g already bows (A01), so e01r's difference there is the crown's gathering and the shimmer. B's hearing reads as rose rows low in #2 from about 138 s, and in #1 from about 180 s.
      - Weak: the release shimmer at 4–5 m (a cool brightening near the crest more than colour); the gift's contraction (clear only within about 2–3 m); #3's partial recovery (small, as its 0.36 of need is small; B02's warm foot carries the arrival).
      - Long hearing: #2 hears #3's need from about 140 to 200 s while it rests (it cannot give: resting until 200.5 s, fill 0.47 < 0.52), so its rose rows stay on for a minute. Honest, but it may read as a state.
    - **Questions for review:**
      - Is the shimmer's strength right (restrained vs legible), and should the release's be more chromatic?
      - Should hearing that cannot lead to action (a resting donor) fade sooner, or stay as honest hearing?
      - How much gift contraction is welcome before B01's material redesign?
  - *2026-11-26: e01r rejected after the user's walkthrough* (its simulation-linked state mapping valued; its visual and motion language not). Reported: antenna and crown movements jerky, artificial and disconnected from the release; strange pointed protrusions or nodules on some smaller residents; the bright, regularly spaced rows reading as energy stripes or sci-fi charging; residents reading as literal small animals. Principle from here: residents behave as living materials changing in tension, curvature, transparency and fullness, their responses coming from the forms' own physical and optical qualities. `/habitat/e01r` is kept as a record.
    - **Deformation diagnosis** (e01r with each of its body modifiers switched off in turn, at the same frozen moment, and e01g at the same moment; `docs/images/e01-part2-refined.jpg`):
      - *e01r's own, now removed:* the gift pulse squeezed the lower body by up to two-thirds within 0.3 s, so the sheet's lower corners stuck out as points (colony 1 #2 at 150 s, gone with the modifiers off). Its crown gathering during receding and its stronger breath at each call fed the living gathering signal (`uLivingMove.x`), which also draws the crest bead in (the "antenna"): the bead retracted and returned with it, and the rim's flutes deepened and eased with it.
      - *Pre-existing, unchanged:* a small resident reclining as it declines (colony 7 #1 at 150 s, fill 0.44, recline 0.38) drops its crest to the ground and reads end-on as a downward point. The same shape appears in e01g at the same moment, so it is the existing posture, not e01r; from the side it is an arch. Recorded, not changed.
  - *E01 part 2 refined, implemented 2026-11-26, awaiting review.* `/habitat/e01s` = e01g + `residentSense: 'soft'` (cueAck and the stain off). One refinement, drawing only; the simulation, its rules and accounts, the atmosphere (e01g) and the visitor's noticing are unchanged.
    - **Perception:** where the simulation has a resident reading a cue, part of its sheet turns faintly pearlescent: a little fuller and milkier there, its colour turning with the angle it is seen at (the comb jelly's optics, not its rows), its own light a little coloured. A release's is cool (lilac, ice, silver), high on the side toward the cue. A need's is warm (rose, mauve, pearl), low on the side toward the one calling. Its edge is uneven and slow, and nothing scans or repeats. Its strength is the reading now, its extent how far the gathering has come toward the threshold (as e01r).
    - **It comes and goes, and adapts:** it rises over a few seconds (2.4 s easing), and while a cue holds it settles toward about 0.4 of what it was as the cue arrived (on the world's clock: about 16 s to adapt, 24 s to recover). Colony 6 #2 rises 0.05 → 0.71 between 44 and 54 s, then settles to 0.48 by 77 s while still reading the release. Hearing #3 it rises to 0.74 at 146 s, then settles to 0.47 by 172 s instead of staying full for a minute.
    - **The body:** e01g's choreography (A01's bow and release) with nothing added: no crown gathering, lean, breath change, unrolling or contraction. Perception is optical; action is the simulation's release, so the two stay distinct.
    - **B deferred:** readiness, a gift, uptake, partial recovery and calling are still read from the simulation (e01r's mapping, with its limitation) and logged, not drawn. B's donor and receiver are to be designed with B01/B02, without exaggerating them to compensate for the current transmission material.
    - **Checked:**
      - Stills of colony 6 at 4.8 m, 3 m and 1.5 m: the release (#2, 44–84 s) and the need (#2, 133–172 s).
      - One continuous 1× take, frame-stepped, against e01g on the same path: the geometry matches e01g frame for frame, and the sheen comes and settles without flicker.
      - Real time, in the production build with the simulation running (same view, sim 49–57 s). Paired runs: e01g 25.8 fps and e01s 26.6 fps, then 21.1 and 20.4. A third e01s run gave 14.2. GPU time at the same moment: e01g 11.1 ms, e01s 9.8 ms (median). e01s adds no measurable cost. This automated browser sits at about 20–27 fps for both on the 2268 × 1144 canvas, varying between runs.
    - **Limitations:** at walking distance (3–5 m) the sheen is quiet: a cooler, pearlier upper body or a rosier lower body, readable when watched, easy to miss in passing. Near, it is clear. Its colour is soft and reads partly as fullness rather than hue.
  - ***Accepted 2026-11-26.*** The user accepted `/habitat/e01s` as the new cumulative baseline: the membrane perception is resolved for now (its subtlety at walking distance an accepted limitation), with A01's release choreography, e01g's atmospheric medium, and the visitor's noticing kept distinct from ecological perception. E01 is closed.
  - *E01 closed with a small morphology cleanup, 2026-11-26: `/habitat/e01t`, the cumulative baseline.* e01t = e01s + `crestBead: false` + `tendrilCalm: true`. Drawing only; e01s and every earlier space are kept.
    - **Crest bead removed.** The small opaque sphere under the tallest crest of 13 of the 37 residents (and of any placed bloom), from the original bloom forms (traceForms `buildBlooms`: "A bead gathers on the curled lip of the tallest crest"). It carried no simulation meaning and read as an organ of its own or a drop of matter. Its random draws are kept, so no other shape changes. The crest needs no taper: its curled lip already narrows smoothly to its tip (checked against e01s at the same moment, 1.5 m and 3 m).
    - **The "pecking", identified:** the Bridgework's tendrils (M3C's "quiet sensory appendages", the dark strands with a bulb, which hang from the larger forms near residents), not the residents.
      - *Visitor response:* within 3.4 m a tendril falls still, leans toward the visitor, and then reaches along its own tip 0–2 times (4–8 cm, 0.8 s each, 0.7 s apart), again each time the visitor returns after 2.5 s away. All 23 tendrils hang downward (tip direction y −0.74 to −0.93), so a reach is a stab toward the ground; 10 of the 23 reach twice. Its bulb then swings as a lightly damped pendulum (1.3 Hz, damping 0.22).
      - *Ambient:* the shader adds a 1.4 Hz tremble at the tip, about 5 s in every 30 s, the same on every tendril.
      - *Residents checked, and left as they are:* every channel of all 37 residents was logged over 37 s of a live run (posture, recline, gathering and breath, wind, noticing, fill and uptake). Their low postures follow the simulation's recline, smoothly, over 10–20 s after a gift (fill drops at once, e.g. colony 1 #2 0.55 → 0.48) or an arrival. Breathing is ±0.08 of gathering over about 16 s. Neither is abrupt or repetitive. Conflicting channels: none found in this window.
    - **Fixed (calm tendrils):** no reaches, no tremble, the bulb's lag damped (0.85) so it follows without swinging. Their slow drift (0.09–0.3 Hz) and their attention (falling still, leaning toward the visitor) are kept. Checked: walking up to tendril 3 (two reaches in e01s) and tendril 17, both attend with no reach, their bulbs lagging at most 0.5 and 1.1 cm.
    - **Checks:** lint and build; no shader errors; bead geometry gone (0 meshes); the frames match e01s apart from the bead. Strand materials, ground beads and weathered membrane fragments stay with E03.
- [ ] **E02 — Resident-class hovering particles and misleading ambiance.** Audit `AmbientAir` resident particles as visually separate from ordinary dust. They have no material sim source and are confused with A films. **Acceptance:** no ambient particle should appear to have a deterministic donor→receiver material relationship. Keep ordinary white atmosphere specks unless observation identifies a problem.
  - *Status 2026-11-23, limited check only (during A01):* in colony 6's release (sim 55 s, walking and wide views), the lingering resident grains at `lingering` 0.35 add a few faint single points, which do not read like A01's aggregates; nothing changed. See `docs/images/a01-e02-residents-vs-flocs.jpg`. The full audit remains open.
- [ ] **E03 — Bridgework / shards / beads / static translucent forms.** Handle the Bridgework visually implying a conduit near B hub, 52 fake `strayResidue` shards and static beads resembling matter droplets; evaluate aggressive static bloom/reflections, G5/04C′ preview semantics. **Acceptance:** main ecological events have clearer precedence while spatial richness remains. Do NOT blanket-remove all forms.
  - *Findings 2026-11-23 (during the A01 review; nothing changed):*
    - **The long dark "rod" through residents at the arrival.** It is a raised vein of the colony's ground tissue (scatter `tissue` skin, veins from the anchor to each member), seen at a grazing angle behind translucent membranes. It is not an intersection; see `docs/images/a01-review-clipping-layers.jpg`.
    - **Bridgework strands through static bloom films.** These are real intersections in every colony: anchor frills are pierced by their own reaches.
    - **Strands near residents.** Five lifecycle residents have strands within 0.3–0.6 m of their axis at membrane height, so their drawn bow or lie can meet one.
    - **Draw order.** The static bloom films of all colonies are one mesh sorted at the world's middle, so residents are always drawn over them, even when behind a frill.
    - **Shards.** Static shards partly sink into the terrain.
    - All of these are present in M5B8.
  - *Status 2026-11-23, targeted readability pass implemented, awaiting user review:* `/habitat/e03` = A01 + ScatterLayers `readability`, kept separate from A01 (A01 and M5B8 unchanged). Camera-level only; geometry, simulation and B unchanged.
    - **Draw order:** the static membranes are drawn one by one (each its own mesh, the same geometry), so a resident behind a membrane stays behind it.
    - **Strands through membranes:** a membrane opens softly round a Bridgework strand passing through it (`aClear`), so the strand no longer looks cut where it enters the sheet.
    - **A strand at the eye:** a Bridgework strand within 0.7 of the eye dissolves (gone within 0.25) instead of filling the view.
    - **The dark "rod":** the ground skin gives way where it is seen nearly edge on; it was darker than the ground and most opaque there. Shading the veins flat (tried first) did not remove it.
    - Evidence: `docs/images/e03-readability-before-after.jpg`; `docs/presentation/final/media/compare_a01-vs-e03_normal-walk_colony8_realtime.mp4` (the same 11 s normal walk, A01 above, E03 below).
    - Not addressed: strands near residents (a bowing resident can still meet one), shards sinking into the terrain, Bridgework conduit semantics, `strayResidue` shards, static beads, and the rest of this item's audit. The near dissolve is a fine screen-fixed pattern, visible as such up close.
  - *2026-11-23: the user asked to keep this readability pass as the starting point for A02 (not yet a final acceptance of E03).*
  - *Design note 2026-11-24 (recorded only; not implemented): Derived Morphology / Weathered Membrane Fragments.* Replace the angular decorative shards with thin, curved, weathered fragments derived from the membranes' own surface-generation language: surface extraction, fragmentation, deformation, and pearlescent continuity with the membranes. They are static environment forms; nothing should imply that the runtime simulation produces them.

## Simulation / verification

- [ ] **S01 — A/B resource balance / lifecycle persistence.** Audit's 1200s run: A releases stop ~95s, while B support continues; fullness fails release gate. **Acceptance:** choose and document ecological intention (finite-life world with stages vs repeatable circulation), test material conservation and the balance of A release, B redirect, maintenance and uptake. **Status:** known problem, deferred until primary semantic/visual issues are resolved.
  - *2026-11-29: inspected with the existing Core (doc 50). Inspection and design discussion only; nothing changed.*
    - **Observed** (b03final, two hours from arrival):
      - the world exhausts: A releases only in its first 90 s;
      - most residents dormant by the tenth minute (30 → 12 active), 0–3 active after about 40 minutes;
      - matter migrates from bodies (6.5 → 1.4) into ground residue (2.8 → 7.2), 87% of which is out of everyone's reach at two hours;
      - births rare and non-viable;
      - B delays deaths by 15–30 minutes but keeps no more residents active (without B the course is the same).
    - **Cause:** A's gate (0.7) above its reserve (0.6); B drains the fullest; dispersal with no gathering; no input; half of each dead body locked.
    - **The existing Core:**
      - not in the baseline; static, pre-generated from seed 23, hand-placed;
      - reads nothing and nothing reads it;
      - its strata grammar fits the per-cell deposition records the simulation already keeps.
    - **Proposed directions:**
      - A: accretion, the Core growing from gathered out-of-reach residue and the dead along established cords (recommended, with S01 decided as finite life with a record);
      - B: seasonal return;
      - C: distributed formation.
    - **Awaiting the user's direction.**
- [x] **C01 — Core spatial morphology (study).** *Closed 2026-12-01: `/habitat/ahab9` (doc 74) approved as the final Accreted Habitat; every earlier route, document and clip kept.* The Core reconsidered as a historically accumulated place in the Habitat: three spatially distinct, HYPOTHETICAL formations on the central island (colonies 4, 5, 7), shaped by the actual island, for design review before any mechanism is chosen. **Acceptance:** the user has reviewed the prototypes and chosen a direction. S01's balancing and the accumulation mechanism stay deferred.
  - *2026-11-29: three prototypes implemented, awaiting design review (doc 51).*
    - **Routes:**
      - `/habitat/c01s` A, exposed strata: a drift ridge with a cleft along the 5–7 cord;
      - `/habitat/c01r` B, residual sanctuary: corbelled courts round colonies 4 and 5, an entrance arch, a vault over the 4–5 cord;
      - `/habitat/c01f` C, accretion field: terraces from the residue at arrival, a crown of shards downwind of colony 7.
    - **Before prototyping:** maps of terrain, sediment history, simulated residue over 2 h, the network and the combined field (`images/c01-spatial-analysis.png`).
    - **Evidence:** boards `images/c01-a/b/c-*.jpg`; three real-time walkthroughs in `presentation/final/media/c01*_experience_*`.
    - **Assessment (for discussion):**
      - B has the landmark and the walking sequence;
      - A has the clearest geology and the strongest enclosure;
      - C has the best integration but no memorable place.
      - Suggested: A and B combined, edged by C.
  - *2026-11-29: A, B and C archived on the user's review.*
    - A read as excessively geological, imported terrain.
    - B's enclosure felt constructed round the colonies.
    - C's thick terraces, fragments and reflective purple were foreign to the Habitat.
    - Their geometry is not reused.
  - *2026-11-29, revised direction: a distributed spatial armature, implemented and awaiting design review (doc 52).*
    - **Route:** `/habitat/c01arm`.
    - **Form:** bands of mineralised tissue (the vein tissue's optics lifted into the air) braided along the central island over the 4–5–7 cords; ten overhead branches joining or ending free; a reach toward the arrival; laminae, pendants and threads gathered at the nodes; reeds at its edges.
    - **Elsewhere:** younger expressions, placed and sized from the actual residue at arrival.
    - **Speculative:** nothing in the simulation makes or reads it.
    - **References:** `references/core-armature/`.
    - **Evidence:** boards `images/c01arm-*.jpg`; three real-time walkthroughs `c01arm_experience_*`.
    - **Assessment:** strong at walking height and beneath; from the channel it reads as one landmark; the young-to-mature gradient reads. Still weak: from high above it still reads as a many-legged canopy, and in the arrival frame colony 8 dominates.
  - *2026-11-29: c01arm reviewed.* Closer to the intended experience, but a spider, pavilion or standalone installation from afar (ribbons converging on a raised mass, similar legs), its laminae, strands and beads ornamental, its material yellow-grey, too centralised and too busy. Kept as the fallback.
  - *2026-11-29, spatial field refinement: implemented, awaiting design review (doc 53).*
    - **Route:** `/habitat/c01field`.
    - **Form:** six formations over the island and its shore, each lying for metres from a deposit before lifting gradually into a free cantilevered end; no centre, apex or legs; overlapping in depth, never touching; four young formations elsewhere from the actual residue.
    - **Morphology:** no ornaments; eyes (two through folds, as concentrations), a fork, folds, swellings, a rib, a gently cupped section.
    - **Material and motion:** cooler lavender, misty blue, lilac and pearl, clear between rib and lips; free parts bending slowly (70–130 s).
    - **Evidence:** `images/c01field-compare-c01arm.jpg` (identical viewpoints), `images/c01field-sides-walking.jpg`, the walkthrough `c01field_experience_arrival-across-field_realtime`.
    - **Assessment:** never resolves into a central sculpture from any side; residents legible; cooler. Weak: from beneath, some free ends read as pods and edge-on strands as threads; from above it may be too fragmented; colony 8 still dominates the arrival frame; overhead moments are local.
  - *2026-11-29: c01field archived on the user's review* (a regression: the composition dismantled, the overhead experience lost, isolated forms reading as squid or membrane fragments; the c01arm review was meant as a refinement). c01arm is the working baseline again.
  - *2026-11-29, refinement of c01arm: implemented, awaiting visual review (doc 54).*
    - **Route:** `/habitat/c01arm2`; c01arm unchanged as the fallback.
    - **Kept:** the overhead composition: crossing bands, nodes, branches, laminae, pendants, threads.
    - **Ground:** six similar legs became three foundations of different kinds (the west and south-west shores, and the longest along the south-east shore). Each lies on the ground for metres, rises gradually, and branches into tributaries and roots.
    - **Composition:** the north and north-east legs became free reaches over the water.
    - **Material:** cooler, at the residents' chroma (measured: canopy C about 20–28 → 24–33 at the same lightness and hue).
    - **Evidence:** `images/c01arm2-compare-c01arm.jpg` (identical viewpoints), `images/c01arm2-sides-foundations.jpg`, the walkthrough `c01arm2_experience_foundation-to-canopy_realtime`.
    - **Weak:**
      - from the south-west and east above, two foundations still come toward the viewer as long limbs;
      - lying parts still read partly as pale strips at walking height.
  - *2026-11-29: c01arm2 reviewed.* An improvement on c01arm and on c01field, but it still reads as a constructed sculpture, sometimes a spider: the broad ribbons dominate, and the smaller details feel attached to a pre-existing armature. c01arm2 and c01arm are both kept as fallbacks.
  - *2026-11-29, accreted canopy (a morphological redesign): implemented, awaiting design review (doc 55).*
    - **Route:** `/habitat/c01acc`.
    - **Construction:**
      - The rules behind the spider read are identified: long members end to end, one crossing zone, ornaments added after.
      - Now volumes of accumulation braided along the island, filled by local density: a layered underside of frilled laminae sagging into bellies, a few broad arching membranes, laminae accreted on membranes, fine tissue where it is dense.
      - The foundations settle into deposits.
    - **References:** Donovan archived in `references/core-armature/`.
    - **Evidence:** `images/c01acc-compare-c01arm2.jpg`, `images/c01acc-sides-foundations.jpg`, the walkthrough `c01acc_experience_beneath-accretion_realtime`.
    - **Assessment:** no limbs, legs or crown from any side; it reads accumulated, not assembled. Weak: busier and more directional than c01arm, with less sculptural curvature and open sky; the south-east deposits can read as scattered plates.
  - *2026-11-30: c01acc reviewed.* Directionally successful (composition, foundations, no spider), but too dense, fragmented and ornamental, with low-fidelity components (repeated fans, segmented membranes, straight hanging elements), and still Chihuly-like. Kept as a fallback, with c01arm2.
  - *2026-11-30, grown sheets: implemented, awaiting design review (doc 56).*
    - **Route:** `/habitat/c01acc2`.
    - **Element:** one resolved element from the Habitat's own vocabulary, the grown sheet: rims rolled, young edges ruffled, veins, outline broken and opened by a shader-cut field, a second skin where old.
    - **At every scale:**
      - primaries rooted in ground crusts;
      - fused secondaries;
      - one encounter descending to about 1.7 m;
      - buds gathered at three junctions;
      - patina on old tissue.
    - **Evidence:** `images/c01acc2-closeups.jpg`, `images/c01acc2-compare-c01acc.jpg`, `images/c01acc2-encounter-sides.jpg`, the walkthrough `c01acc2_experience_grown-sheets-walk_realtime`.
    - **Assessment:** resolved, native components, a hierarchy, open sky, an encounter. Weak: lighter than intended (faint veils from afar); wide ends can read as tabs from beneath; the two primaries still cross from above.
  - *2026-11-30: c01acc2 archived on review* (it removed too much: independent sheets rather than one accumulated formation; the critique was of the details' quality and organisation, not their existence). c01acc is the working baseline again.
  - *2026-11-30, refining c01acc one section first (`/habitat/c01acc3`): implemented, awaiting visual review before propagating (doc 55, §7).*
    - **In the section (the crown):** fans became units of lobed, ruffled, rolled lamellae fanning at their own angles, with granules along their rims; stems and threads curve.
    - **Outside it:** c01acc exactly.
    - **Evidence:** `images/c01acc3-section-compare.jpg`, at identical viewpoints from close up to elevated.
  - *2026-11-30: the C01 reference package; two candidates implemented, awaiting review (doc 57).*
    - **Routes:** `/habitat/c01acc4` (woven: courses crossing at different depths, braided films, soft layers within where mature, the residents' membrane optics; no fabricated deposits); `/habitat/c01hist` (the same, its courses read from the pre-arrival record: each colony's films by period, the B03 cords; ×4 a declared extrapolation); `/habitat/c01hist1800` (a longer history).
    - **Evidence:** `images/c01acc4-compare-*.jpg` (identical views against c01acc), `c01acc4-iterations.jpg`, `c01acc4-construction-stages.jpg`, `c01hist-pipeline.png`, `c01hist-three-histories.png`, `c01hist-extrapolation.png`, `c01hist-two-histories.jpg`; clips `presentation/final/media/c01acc4_*`, `c01hist_*`.
    - **Weak (honest):** c01acc4 reads as a standing figure from the south-west and hangs like curtains by colony 7; it is more saturated than c01acc; c01hist is dispersed, can read as wind, and costs about 17 ms a frame in development.
  - *2026-11-30, after review (neither c01acc4 nor c01hist ready): material and accumulation studied (doc 58), not ready either.*
    - **Diagnosis:** the residents' films are 5–10× more opaque face on, with hemispheric light and a wet highlight; the Core's edge-added light read as an X-ray.
    - **Routes:** `/habitat/c01tis` (a volumetric tissue section), `/habitat/c01tis2` (volumetric, whole formation), `/habitat/c01tis3` (optical thickness); braided courses, maturity and growth layers from the pre-arrival record.
    - **Result:** volumes give a material body but read as cushions or limbs; optical thickness reads as silk ribbons and loses c01acc's abundance. A direction is to be chosen with the user (doc 58 §4).
  - *2026-11-30, reference-driven study (doc 59): a candidate awaiting review.*
    - **Construction:** courses grown by the Habitat's own sheet solver (Study 28K) and drawn in the residents' own film.
    - **Routes:**
      - `/habitat/c01grow` (maturity from c01acc's volumes);
      - `/habitat/c01growh` (maturity read from the pre-arrival record);
      - research: `c01web`, `c01fib`, `c01min`.
    - **Evidence:**
      - boards: `images/c01grow-compare.jpg`, `c01grow-approaches.jpg`, `c01grow-passes.jpg`, `c01acc-components.jpg`;
      - clips: `presentation/final/media/c01grow_*`.
    - **Weak (honest):**
      - c01acc's fine-grained abundance is lost;
      - the crown reads as a figure from some sides;
      - drapes where a course comes down;
      - fabric-like at times.
  - *2026-11-30, multiscale accretion (doc 60): a candidate awaiting review.*
    - **Construction:** c01grow's primaries plus two generations grown out of older tissue toward an accumulation field (intermediate 1.2–2.4 m strips beneath and between; fine 0.3–0.9 m only where oldest).
    - **Routes:** `/habitat/c01accr` (field from c01acc's volumes); `/habitat/c01accrh` (maturity and acceptance read from the pre-arrival record).
    - **Evidence:**
      - boards: `images/c01accr-compare.jpg`, `c01accr-generations.jpg`, `c01accr-passes.jpg`, `c01accr-history-plan.png`;
      - clips: `presentation/final/media/c01accr_*`.
    - **Weak (honest):**
      - at landscape scale the primaries still dominate, with the crown's figure readings;
      - the fine generation can read as foam or petals;
      - a drape by colony 7;
      - the primaries uniformly pale;
      - 3.6–4.6 s build at load in development.
  - *2026-11-30, review of doc 60: c01accr is the working visual baseline (kept as its own route). Structural volume (doc 61): candidates awaiting review.*
    - **Routes:** `/habitat/c01vol` (c01accr developed); `/habitat/c01volh` (from the record); `/habitat/c01volh1800` (a longer history).
    - **What changed:**
      - courses differentiated in height and reach;
      - rising growth from shared foundations;
      - the intermediate generation shapes edges, bridges and developments;
      - rims in metres;
      - history by how long matter has lain, against a fixed calibration, with fixed opportunities (the fixed 320 was a hard cap).
    - **Evidence:**
      - boards: `images/c01vol-compare.jpg`, `c01vol-two-histories.jpg`, `c01vol-history-plan.png`, `c01vol-passes.jpg`;
      - clips: `presentation/final/media/c01vol_*`.
    - **Weak (honest):**
      - busier at walking height;
      - the sweep's end a hook from the elevated east;
      - a south-west heap;
      - drapes by colony 7;
      - the primaries pale;
      - a 5 s build at load in development.
  - *2026-11-30, review of doc 61: c01vol/c01volh not adopted (less elegant: arbitrary upward curls, shells and curtains over the tissue); c01accr stays the working visual baseline; the history rules kept. Collective morphology (doc 62): a candidate awaiting review.*
    - **Routes:** `/habitat/c01col` (the candidate); `/habitat/c01colh`, `/habitat/c01colh1800` (from the record, an investigation).
    - **What changed:**
      - where a course is mature, a body of intermediate sheets grown one out of another (its outline and volume theirs, the four courses crossing in the crown);
      - broad, clear extensions only where a course leaves a body, emerging from it;
      - generations along the flow, held between the layers;
      - from the record: separate bodies where matter accumulated, clear sheets between.
    - **Evidence:**
      - boards: `images/c01col-hierarchy.jpg` (who makes the outline), `c01col-compare.jpg`, `c01col-passes.jpg`, `c01col-histories.jpg`, `c01col-history-plan.png`, `c01col-walk-frames.jpg`;
      - clips: `presentation/final/media/c01col_*`.
    - **Weak (honest):**
      - no gain in vertical differentiation (every lift tried made a tower, drum or cabbage);
      - calmer and less abundant than c01accr up close (layered chiffon at times);
      - the south-east arch can read as a curtain from beneath;
      - c01colh's east body hangs by colony 7;
      - 3.1 s build at load in development.
  - *2026-11-30, review of doc 62: c01col provisionally the working visual baseline; c01accr kept as the benchmark for fullness. Readability, rhythm and an extended composition (doc 63): candidates awaiting review.*
    - **Routes:** `/habitat/c01colf` (c01col refined); `/habitat/c01colxg` (extended over the record); `/habitat/c01colr` (diagnostic: optics only); `/habitat/c01colx` (intermediate).
    - **What changed:**
      - diagnosis in clay, neutral and film: similar orientations and overlap, compounded by draw order, uniform rims and inverted density;
      - per-sheet sorting; density and depth by maturity; rims by age;
      - sheets by development: young long and calm, mature smaller and turned; rolled margins; secondary growth continuing margins;
      - extended: bodies where the record accumulated, seeded and spreading along courses; long clear sheets joining and leaving them; a quiet interval;
      - a development order from the record (one build, revealed), rescaled so all has grown by arrival.
    - **Evidence:**
      - boards: `images/c01colr-three-materials.jpg`, `c01colr-same-geometry-optics.jpg`, `c01colf-clay-and-film.jpg`, `c01colxg-compare.jpg`, `c01colxg-extended-views.jpg`, `c01colxg-plan.png`, `c01colxg-development-stages.jpg`, `c01colxg-walk-frames.jpg`;
      - clips: `presentation/final/media/c01colf_*`, `c01colxg_*`.
    - **Weak (honest):**
      - c01colf keeps c01col's compact silhouette;
      - c01colxg has less of a single recognisable gesture, and its regions read partly as layered clouds from a distance;
      - no gain in height;
      - the south-east descent partly a curtain from beneath;
      - about 3 s build at load in development.
  - *2026-11-30, the large Core reconsidered: accumulation as a property of the world (doc 64). Investigation only; nothing changed in the simulation or baselines.*
    - **Findings:**
      - what accumulates is upkeep rings (continuous) and early drifts, thickening in place, distributed by each colony's history (most at colonies 10, 12, 9, 1), 68% beside the dead at two hours;
      - nothing consolidates or rises; the world shows it only as flat patches;
      - nothing has died at arrival.
    - **Directions:** A, grounds that consolidate (recommended, with B's remains as nuclei); B, formations at the remains; C, drifts and routes.
    - **Evidence:** `images/acc-where-matter-accumulates.png`, `acc-world-over-time.jpg`, `acc-sketch-rings-into-rims.jpg` (sketch `/habitat/accring`, not a candidate).
  - *2026-11-30, decided: Accreted Habitat (distributed, collective formations from the Habitat's material history). First procedural prototype (doc 65), not frozen.*
    - **Routes:** `/habitat/acchab3` (prototype); `/habitat/acchab`, `/habitat/acchab2` (earlier morphologies, kept as evidence).
    - **Mechanism:**
      - consolidation in the lifecycles (matter × time lain, capped by the present matter: it recedes when matter is taken; opt-in; the simulation is identical with it);
      - a structure grown once at arrival at colonies 10 (most consolidated) and 11 (young), in three states of one grammar;
      - each sheet appearing and receding with the live field.
    - **Evidence:** `images/ah-developmental-states.jpg` (same cameras, arrival to two hours), `ah-live-field.png`, `ah-passes.jpg`.
    - **Open:**
      - morphology (points made wreaths and rosettes; laminae along the deposit made stacked shelves, one cluster);
      - the scaffold must be regrown as the field develops, in the grow worker;
      - nothing at arrival at a true rate (a declared `rate` exists).
  - *2026-12-01, implemented, awaiting review: the Accreted Habitat candidate from the reference pack (doc 66). Not approved.*
    - **Routes:** `/habitat/ahab` (candidate); `/habitat/b03final` (fallback, unchanged); `/habitat/acchab3` (prototype, kept).
    - **Review controls:** `?at=N` arrives N s on in the same simulation; `?speed=K` runs it K times faster; a small clock shows them (page element).
    - **Mechanism:** doc 65's record → maturity (log calibration, declared) → 1.5 m tiles across the world, each grown the first time it reaches a state (so later-maturing places grow), each body rising and receding with its place's live maturity; no popping.
    - **Grammar:** mineral skin on the deposit; glass sails along the deposit's ridge (waves and scoops, rolled lips, mineral collars and druzy); later generations, warm at their bases.
    - **Evidence:** `images/ahab-three-states.jpg`, `ahab-field-to-geometry.jpg`, `ahab-development-same-camera.jpg`, `ahab-development-diagram.png`, `ahab-iterations.jpg`; clips `presentation/final/media/ahab_*` (walk, ×120 development with recession and regrowth, landscape, technical stills).
    - **Weak (honest):**
      - the glass is plainer than the references (no refraction, a low-contrast world);
      - formations stay low (under 1 m) beside tall veils, clusters rather than a rich assembly;
      - some skin edges zig-zag, some low sails read as tubes or lenses;
      - recession at colony 1 is sudden (70–80 min).
  - *2026-12-01, reviewed: ahab a promising foundation; mechanism kept. Implemented, awaiting review: the refined candidate (doc 67). Not approved.*
    - **Routes:** `/habitat/ahab2` (candidate); `/habitat/ahab` and `/habitat/b03final` kept unchanged as checkpoints.
    - **Changes:**
      - sheets traced along the deposit's ridge, height and curl from the record along them, folds;
      - mature sites organised round older sheets (larger, nested layers, continuation, peeling folds), 1.5–1.9 m where strongest;
      - physical transmissive glass in a pale palette with live champagne;
      - a low-chroma mineral crust with grain, flank strata and a coverage edge.
    - **Evidence:** `images/ahab2-vs-ahab-same-camera.jpg` (same seed, 40:30, same cameras: a rising site, colony 1's collective from two sides, colony 9). Recession and regrowth checked headless.
    - **Weak (honest):** some close sheets read as soft petals or bowls; the crust's grain can read as terrazzo up close; sparser at colony 9; transmission adds about 4 ms per frame.
    - **Media:** none recorded, by request, until the direction is approved.
  - *2026-12-01, reviewed: ahab2 not an overall improvement (terrazzo crust, oily silicone glass, separate objects, grey). Implemented, awaiting review: the surface-to-structure candidate (doc 68). Not approved.*
    - **Routes:** `/habitat/ahab3`; ahab, ahab2, b03final kept.
    - **Changes:** flowstone crust (relief, no grain); continuous mineral ridges along sheet bases, the crust running up into them; thin lined glass with a defined edge, two-toned faces, no refraction; long low sweeps at mature sites; a richer palette.
    - **Evidence:** `images/ahab3-vs-ahab-ahab2-same-camera.jpg` (rising site, colony 1 from two sides, ground-to-tissue close-up); `presentation/final/media/ahab3_experience_formation-walk-review_colony1_realtime.mp4` (14 s review walk).
    - **Weak (honest):** many sheets still read as leaves/fins; colony 1 busier and less legibly organised than ahab2's shell; large crust coverage from a distance; glass and resident veils share a transparent lavender language.
  - *2026-12-01, reviewed: ahab3 less convincing (broken fans, grid-like lines, saturated, too like the residents); ahab chosen as the foundation. Implemented, awaiting review: ahab refined (doc 69). Not approved.*
    - **Routes:** `/habitat/ahab4`; ahab, ahab2, ahab3, b03final kept.
    - **Changes (modest, from ahab):** companions along the deposit instead of fans; fewer nested copies and sprouts; flatter scoops; a long low sail; thinner lips on low sails; softer, less plastic glass rising out of the crust; a crust nearer the ground's tone with a coverage edge, no outline, smooth collars.
    - **Performance:** the `?at=` freeze measured (24 000 synchronous steps × 13 lifecycles, about 25–40 s in Chrome) and fixed for Accreted spaces (sliced stepping, scene entered on arrival); ahab4's crust built a few tiles a frame. Measured: the page answers throughout; the first 6 s inside at median 9.4 ms per frame.
    - **Evidence:** `images/ahab4-vs-ahab-same-camera.jpg`; `presentation/final/media/ahab4_experience_formation-walk-review_colony1_realtime.mp4` (14 s review walk). Recession and regrowth checked headless.
    - **Weak (honest):** a few close sails read as soft lobes; a long low sail from above can read as a tube; formations modest beside the veils.
  - *2026-12-01, reviewed: ahab5 a partial improvement (doc 70); ahab6 stopped (doc 71); ahab7's morphology direction approved (doc 72); ahab8 approved as the visual foundation (doc 73). Implemented: the colour harmony `/habitat/ahab9` (doc 74), APPROVED 2026-12-01; C01 closed.*
    - **Routes:** `/habitat/ahab9`; ahab8 and every earlier route kept unchanged.
    - **Change (colour mapping only):** one substance instead of a colour family per body. Graded by height above each body's root (pearly rose at the foot, lavender-opal, ice toward a tall crest; neighbours at one height share their colour) and drifting slowly across the island (colony 1 glacial, the rising site pearly rose, colonies 12 and 9 opal). Geometry, transparency, optics, highlights, crust and simulation unchanged.
    - **Evidence:** `images/ahab9-vs-ahab8-same-camera.jpg`; five variants compared (doc 74); chroma kept (−1 % to +6 %), visibility over the ground within 10 %.
    - **Footage:** Section 06's N1–N3 refreshed on ahab9 with the same cameras, timings and frame counts (`presentation/final/media/ahab9_*`); the ahab8 versions kept.
    - **Weak (honest):** the few strongly ice-blue bodies were the most legible; at the close-up the glass stands out 9 % less; colour restrained at a distance.
- [ ] **C02 — Long-term spatial evolution of Accreted Habitat (research extension).** How accumulated history transforms the Habitat's spatial character over generations; ahab9 stays the final version.
  - *2026-12-01, implemented, awaiting review (doc 75): the 8-hour headless investigation and one experiment, `/habitat/ahab10` (kit 8, a hierarchy across tiles from the history's structure).*
    - **Findings:** the colonies die out by about 4 h; the record's 1800 s cap stops age counting after 30 min; the spatial structure (14 cores, 5 regions) is set by 40 min; calibration and height limits do not bind; no cap would merge regions into carpets.
    - **Evidence:** `images/lt-simulation-8h-series.png`, `lt-maturity-maps-arrival-to-8h.png`, `lt-plan-ahab9-vs-ahab10.png`, `lt-ahab9-same-camera-over-time.jpg`, `lt-ahab10-vs-ahab9-same-camera.jpg`, `lt-overhead-ahab9-vs-ahab10-4h.jpg`; `presentation/final/media/ahab10_experience_walk-colony12-to-9-at-4h_realtime.mp4`.
    - **Weak (honest):** legible hierarchy per core but no distinct spatial conditions yet; identity by history thin (age invisible past 30 min); some primaries read as a crescent, hood or sail.
    - **Next (needs approval):** recruitment from long-lain deposits, an ecological mechanism, so that life and the record continue past 4 h.
- [ ] **C03 — Ecological continuity / resident renewal (experimental mechanism).** Can residual matter support successive generations, producing differentiated ecological histories? Headless first; ahab9 unchanged.
  - *2026-12-01, investigated, awaiting review (doc 76): causes of extinction (starving births, short-range uptake, own rings, no releases after the founders, contour lock); V1 (footprint establishment) never fires; V2 (seedling gathering) 9–12 generations, declining; V2W (+ existing weathering) a cycling ecology (about 17–19 alive at 4–8 h) with persistent, flickering and never-renewed colonies; matter conserved exactly.*
    - **Evidence:** `images/c03-population-base-vs-renewal.png`, `images/c03-colony-histories.png`; three seeds per variant.
    - **Next (needs approval):** V2W as an opt-in `renew` option in `lib/lifecycle.js` and a separate route `/habitat/ahab11`, verifying ahab9 reproduces exactly.
  - *2026-12-02, implemented, awaiting review (doc 77): V2W in the app, explorable at `/habitat/ahab11`.*
    - **Code:** `lib/lifecycle.js` `RENEW`, `renewFrom`, `establish`, `gatherSeedling` (opt-in, from arrival; off everywhere else); `SPACES.ahab11`; `research/post-review/renewal.mjs` and `c03_renewal_analyse.py`.
    - **Verified:** doc 76 reproduced exactly (V2, V2W, three seeds, every minute and birth); ahab9 unchanged headless and in the page (40 min: 37 residents, the same ledger, Σneed 12.04322); matter conserved (float noise only, as in ahab9); lint and build.
    - **Findings:** a cycling ecology over 16–24 h (13–15 alive at 16 h, 11 at 24 h; 19–34 generations; newborns active in exchange B), slowly declining because weathering keeps a 15 % remnant locked; three kinds of ground from the simulation (persistent, recolonized, abandoned), with distinct records, fluctuation and formations.
    - **Variant (seedlings gather to full):** newborns release, but the films land mostly on their own ground or water; no redistribution or new colonization; fewer residents. Not adopted.
    - **Evidence:** `images/c03-ahab11-population.png`, `c03-ahab11-colonies-v2w.png`, `c03-ahab11-histories.png`, `c03-ahab11-elevated-sheet.jpg`, `c03-ahab11-visitor-sheet.jpg`, `c03-colony1-8h-ahab11-vs-ahab9.jpg`; media `ahab11_*` (an 8 h walkthrough and a ×60 recolonization at colony 8).
    - **Weak (honest):** not stable; life is visually quiet (small, mostly dormant newborns); the histories read through change over time more than in a single view.
    - **Next (needs approval):** let the remnant weather; shared ground for establishment; then a legibility study.
- [ ] **SND01 — Habitat ambient soundscape (exploratory). *Suspended 2026-11-27*: both candidates rejected by the user; nothing integrated, no further audio for now.** An original, minimal background sound as an extension of the world's atmosphere: translucent, dreamlike, spacious, slightly unfamiliar, quietly alive; no beats, arpeggios, melodies, horror or cinematic scoring. **Acceptance:** the user has listened and chosen. Then a lightweight integration that starts through an existing interaction, fades in gently, has a discreet mute and stops on leaving Habitat, and a clean master kept for the final video.
  - *2026-11-27: two standalone candidates rendered, awaiting listening (not integrated).* `soundscape/generate.py` (numpy, scipy and ffmpeg; no new dependencies), notes in `soundscape/README.md`.
    - **The candidates:** A, harmonic atmosphere (three overlapping, cross-fading harmonic fields, pearlescent overtones, air); B, living atmosphere (breathing air, an open floor, sparse glass-like tones).
    - **Looping:** 80 s seamless loops; every component is periodic over the loop, and the reverb is circular.
    - **Files:** masters at 48 kHz / 24-bit WAV, −23 LUFS (true peak −12 / −10 dBTP), and two-loop AAC previews in `soundscape/out/`.
    - **Checked by measurement only** (spectrogram, band balance, beating, loop seam, transients): the first renders were bass-heavy (87–92% of energy in 60–250 Hz) and beat regularly; both were rebalanced. No one has listened to them yet.

- [ ] **Q01 — Integrated truthful visual verification.** In fixed seed, view synchronized A and B events at walking, macro and wide perspectives; compare before/after, check no visual double-counted material, enough clarity without labels, ledger conservation, build/lint, acceptable frame time, and no changes to Explore/Atlas/other variants. **Acceptance:** user walkthrough confirms, not just Claude rendered stills.
  - *Note 2026-11-23, updated after the user's second report ("still stutters"):* the stalls in the first minute came from grown 02/04 forms arriving from their workers. Each arrival rebuilt the visitor's whole collision body, which also stopped the visitor, and re-placed and re-uploaded every earlier 04 form. In development, React also cloned the camera's props. Fixed for every Habitat space without changing anything drawn: the colonies' collision part is built once, each form's part once, and placed 04 forms are kept. Measured in dev on `/habitat/a01`: each arrival now costs 0.10–0.17 s, down from 0.6–1.1 s, with no motion reset. Steady walking near colony 8 runs at about 72 fps (p99 17 ms). The 13 s initial load is unchanged.

## Phase II — Ecological & temporal evolution (from 2026-12-02)

*How does a living world develop its own history, spatial identity and atmosphere over time?*

There is no presentation deadline. ahab9 stays the public release, and experiments stay on the research branch.
Performance, reproducibility and simulation integrity are considered throughout. Order: C04 → C05 → C06 / C07 → C08 → C09.

- [x] **FREEZE-A — Local ecological morphology freeze** *(accepted 2026-12-06: Study 105, with its documented
  limitations).* The gathering tissue's morphology and its relationship to gathering, giving and new life.
- [x] **FREEZE-B — Integrated ecology research freeze** *(recorded 2026-12-06, Study 106; completed 2026-12-07 at Study
  107 as an exploratory research milestone, with its documented limitations: local recurrence, slowly declining usable
  matter, the tissue not Study 103's bell, decline and quiet not observed, one seed).* A coherent experimental world
  showing meaningful material circulation, local ecological histories and, where supported, collective ecological
  conditions. It needs neither a validated ecosystem nor perfectly recurring seasons. ahab9 stays the final
  presentation and video submission.
  - **Candidate:** Study 106's `/habitat/ahab12?eco=1`, awaiting review.
  - **Smallest remaining step:** whether its recovery waves recur over 2–3 days; the atmospheres' review.
- [ ] **FREEZE — Course submission freeze milestone** *(recorded 2026-12-06, Study 104).* A convincing, observable
  ecological relationship between material gathering, procedural tissue development, giving and new life.
  - **Scope:**
    - A successful global seasonal cycle is desirable, not a prerequisite.
    - The ahab9 Final Review release is preserved separately.
    - Post-review developments are documented as subsequent research, with completed experiments, current limitations
      and future directions kept distinct.
    - The README is not redesigned, and the final submission is not prepared, until asked.
  - **Current candidate:** Study 104's live foraging body (now the *gathering tissue*). Colony 9's actual C2 episode
    (seed 0, nurse) drives it, behind an opt-in route.
  - **Study 105's assessment (awaiting review):** the five conditions are substantially met; it recommends freezing
    local ecological morphology research at Study 105's checkpoint. Limitations: live for colony 9 only, the other
    colonies as recorded-input studies; representational constants; quiet in the film.
  - *2026-12-07: submission documentation (implemented, awaiting review).* The primary submission is an illustrated
    PDF booklet of about 16 pages; GitHub holds the depth.
    - **Content draft and evidence:** `docs/booklet/booklet-draft.md`, with its figures, five diagrams and a source
      manifest.
    - **New captures:** Explore's parameter comparisons and the cue overlay.
    - **Source document:** `docs/submission-booklet-plan-2026-12-07.md`.
    - **Not yet done:** nothing merged, pushed or deployed. The regression and integration review comes first.
  - *2026-12-08: booklet v2 (implemented, awaiting review).* Five diagrams redesigned in the author's editorial
    reference style, with real geometry, real screenshots and raw data. Evidence corrected on p2, p6, p9, p13 and p14.
    The six design turning points are woven into the draft (`docs/booklet/booklet-draft.md`). The first-round diagrams
    are kept in `docs/booklet/diagrams/v1-2026-12-07/`.
  - *2026-12-08: booklet v3, the author's personal input (implemented, awaiting review).*
    - **Draft:** the cover, the original intention, the three transitions (an editorial reading), the reflection, the
      influences and the AI disclosure, still 16 pages.
    - **Evidence:**
      - Study 03 for the thickened terrain;
      - two new plates: F07, the world noticing a visitor; F08, how matter passes between lives.
    - **GitHub:** `docs/guide/asset-and-reference-register.md` holds the asset and reference register, with licences
      verified. Provenance and licensing questions are open there (§10).
  - *2026-12-08: v3 approved as the basis; v4, the editorial revision for content freeze (implemented, awaiting
    review).*
    - **Pages:**
      - p6: an input → operation → output table, with parameters verified in the code;
      - the ecological claims corrected (formations, the tissue's store and its drawn geometry; Study 106's rules;
        conditional recovery; reading 0.40 against optics 0.55);
      - p9: the perception inspector added;
      - p7 and p16 trimmed;
      - p2: a contents line for each page.
    - **Plates:** layout-ready versions in `docs/booklet/diagrams/layout/`.
    - **Notices:** `react-app/public/third-party-notices.txt` lists the 24 bundled packages.
    - **YouTube:** the soundtrack credit verified.
    - **Register §11:** the replacements for external images are prepared, not applied.
  - *2026-12-08: v4 approved for content freeze. Final layout implemented, awaiting visual review.*
    - **The PDF:** `docs/booklet/layout/residual-ecology-booklet.pdf`, 16 pages, 13.33 × 7.5 in.
    - **Edits:** the five final edits (pp. 5, 6, 11, 13, 16); cuts on the dense pp. 6 and 13.
    - **Cleanup, applied uncommitted in the research tree:**
      - external images replaced by links in the Atlas and `docs/references/README.md`;
      - `PROJECT_DIRECTION.md`'s Gemini claim corrected;
      - full generator parameters in `docs/guide/procedural-generators.md`.
    - **Regression checks** (simulated integration via `git merge-tree`, no refs touched):
      - ahab9 60 min headless, byte-identical on `main` and the research code;
      - build and lint pass;
      - routes as planned;
      - ahab9 and Explore stills match the live site;
      - JavaScript +7%.
    - **Not done:** nothing merged, committed, pushed or deployed.
  - *2026-12-08: published (awaiting the course submission).*
    - **`main`:** the research merged into the Final Review release, with the README and the booklet. Tag
      `final-review-2026-12-02-polish` preserves the 2 December release.
    - **Production:** deployed after the preview's checks.
      - ahab9 60 min headless identical to the release;
      - routes;
      - stills against the live site.
    - **Booklet:** the 13 PDF links verified in a logged-out browser. The final PDF, dated 8 December, is
      `docs/booklet/layout/residual-ecology-booklet.pdf`.
    - **Fallback:** the preview channel stays until 2027-01-07, never as a submission link.
  - *2026-12-08: layout visually approved. Final editorial and readability pass implemented, awaiting review.*
    - **Prose:** about 21% shorter (2,929 → 2,299 words, captions included), mostly by removing repetition. P1, P10, P11,
      P15 and P16 are unchanged.
    - **Type:** body text 14.5 px (about 11 pt). Every diagram label prints at 8 pt or larger, measured per page by
      `layout/build.py`.
    - **Page edits:**
      - P3: the turning-point list is gone and the timeline larger.
      - P6: D3 has no duplicated numbers; 102 and 104 are marked "after the review"; the guide link is clickable.
      - P8: the 9.47 total is scoped to the seed-0 world.
      - P12: one chart, redrawn from the same runs.
      - P13: about 112 words.
    - **Still open:** the "after merge" and "after deploy" tags stay until the destinations are verified.
  - *2026-12-08: public documentation polish (implemented, awaiting review).* The README (an entrance to the project
    and its documentation; an Extended Research section; the limitations of ahab9 and ahab12 apart), the study archive
    by phase, an overview for `docs/architecture.md`, the asset register as a finished disclosure, and
    `research/README.md`. Documentation only: nothing in the application, the deployed site or the PDF changed.

- [ ] **C04 — Weathering & material recycling.** How can the world recycle its matter without losing its memory? Not
  perpetual survival, the largest population, or simply removing the 15 % remnant.
  - *2026-12-02, investigated, awaiting review (doc 78).* The C03 checkpoint was committed first (`c1989d3`). Headless on
    ahab11: W0 (unchanged), W1 (one pool: 150 s, 1 lifespan), W2 (the remnant at 2, 8, 32 lifespans), seeds 0–2, 24 h.
    - **Code:** `lib/lifecycle.js` `WEATHER.slow` (opt-in, the remnant's own rate; no route uses it); `research/c04/`
      (`weathering.mjs`, `c04_analyse.py`, `c04_digest.json`).
    - **Verified:** W0 identical to C03's ahab11 runs every minute (24 h for seed 0, 16 h for seeds 1–2); matter
      conserved to float32 drift (≤ 1.2 × 10⁻⁴ in W0, ≤ 1.1 × 10⁻³ in the variants); lint and build.
    - **Findings:**
      - Over 24 h the decline is the remnant: W0 falls to 10–11; every rule releasing it within 8 lifespans holds
        16–23; 32 lifespans still declines (15).
      - Memory survives recycling: the same places persist or are abandoned (class agreement with W0 72–87 %), and
        newborns rise on the dead's ground (60–70 % of the residue under them; 0.3–0.4 m from remains against 1.8 m at
        random). The record differs more between places (cv 0.35–0.68 against 0.28–0.34).
      - The remnant (1.8 % of a body) is invisible in the drawing: every contour shows at the 0.2 floor.
      - Recycling displaces matter into the band just beyond the colonies (1.5–2.3 against 1.2–1.5 in W0).
    - **Evidence:** `images/c04-population.png`, `c04-pools.png`, `c04-sensitivity.png`, `c04-histories.png`,
      `c04-record-maps.png`, `c04-contour-diagnostic.png`.
    - **Recommendation:** W2 · 8 L (remnant at 5.3 h): holds as well as faster rules, keeps each death's material trace
      for generations, and displaces least among the rules that hold.
    - **Weak (honest):** 3 seeds, 24 h, one world; the extension (5 seeds, 48 h) was stopped at 16 h by choice;
      stability past a day unproven; the visual consequences analysed, not rendered.
    - **Next (needs approval):** choose the rule (then `/habitat/ahab12`); the long-run check, run lightly; a
      displacement rule decision; a weathering diagnostic of one contour; 64-bit residue and contour retirement before
      multi-day runs.
  - *2026-12-02, later: W2 implemented and one contour studied, awaiting review (doc 79).* The C04 research was
    committed first (`1d7446a`).
    - **Code (uncommitted):** `SPACES.ahab12` = ahab11 + the remnant at 19 200 s (provisional); `formMaterial`
      `WEATHERING` (opt-in define); `LifecycleLayer` `weatherLookOf` for one contour, from `?weatherLook=12:4` (ahab12
      only; `window.__weatherLook.on` toggles today's drawing). ahab9, ahab11 and the release unchanged.
    - **Look:** labile share → consolidated (milky, denser, holding light); remnant share → weathered (matte, pale,
      withdrawing toward its foot, softer edges, toward the deposits' colour); the 0.2 floor replaced by a trace that
      lasts while its matter is in it or under it.
    - **Verified:** the page reproduces the headless W2 · 8 L contour (seed 0) to three figures; while alive the two
      looks are pixel-identical; afterwards they differ only within the contour's bounds; lint and build.
    - **Evidence:** `images/c04-weathering-stages.jpg` (six moments, one camera), `images/c04-weathering-context.jpg`,
      `presentation/final/media/ahab12_technical_contour-weathering_colony12_accelerated120x-7200x{,_labelled}.mp4`
      (×120 then ×7200), `…_context-1h30_still.jpg`.
    - **Weak (honest):**
      - one contour, camera and seed; not applied world-wide;
      - from 4 h it converges with today's faint contour;
      - from walking height only the consolidated state reads; the weathered one merges into its deposit;
      - the fold at its foot goes last;
      - consolidation is drawn denser than life (0.80 against 0.40).
    - **Next (needs approval):** the look's constants, then every contour in ahab12 behind one flag and a walk check.
  - *2026-12-02, later: the look not approved; three approaches studied, awaiting review (doc 80).* W2 provisionally
    accepted; the doc 79 checkpoint committed first (`3938cd7`); this study uncommitted.
    - **Approaches** (one contour, one phase φ: just ended → consolidated → weathering → incorporated, by a labelled visual
      study clock): A pearl settling, B ice lace, C drape into the ground.
    - **Findings:** B reads best (its outline breaks; legible at 1 m and from walking height) but its openings are hard-cut
      and it ends as a holed patch; A belongs best but still reads mostly as fading; C barely shows (contours already lie
      low). Recommended: B refined, with A's consolidation and end.
    - **Perceptual time (proposed, not seen running):** weathering follows the labile matter (85 %, gone in ~15 min),
      incorporation the remnant (hours); the rate unchanged.
    - **Ground patches:** the Accreted Habitat's ground skins (hiding it removes them; ahab9 has them); not the contour
      treatment or the residue skin. An earlier footprint hypothesis was wrong.
    - **Evidence:** `images/c04v-approaches-states.jpg`, `c04v-approaches-visitor.jpg`, `c04v-ground-patches.jpg`; three
      labelled previews in `presentation/final/media/` (`ahab12_technical_weathering-*_visualclock.mp4`).
    - **Next (needs approval):** the direction; one refinement pass; the coupling in the running world; a walk check.
  - *2026-12-02, later: the farewell, two directions, awaiting review (doc 81).* None of doc 80's approaches approved; a
    bolder art-direction and motion pass on resident 12:2 (a founder that ends at 35:41), by a labelled visual study clock.
    - **Directions:** the expressive farewell (last breath, surrender, a rib skeleton as it dissolves, a resting imprint
      with one pulse) and the restrained mineral (frosted blush pearl, receding as one body).
    - **Findings:** the expressive farewell reads without labels, close and from walking height; colour now flows through
      the membrane's held light (earlier passes changed only its surface, which is why doc 79/80 read so weakly).
    - **Evidence:** `images/c04f-farewell-sequences.jpg`, `c04f-farewell-visitor.jpg`; four previews (clean and labelled)
      in `presentation/final/media/` (`ahab12_technical_farewell-*`).
    - **Next (needs approval):** the direction; soften the resting imprint; bind it to ecological time on this resident;
      a walk past a few deaths.
  - *2026-12-02, later: the farewell refined as a quiet loss of light, awaiting review (doc 82).* Docs 80–81 committed
    first as a checkpoint (`d20b46c`); this study uncommitted.
    - **Changed:** no rise or glow (its breath slows to stillness); its light withdraws from its crest down, smoky and
      muted, darker than the living; the inward curl and settling kept; soft, uneven recession as one material (no ribs,
      combs or holes); one slow pearl lift of the existing residue where it lay (`RESIDUE_PULSE`, no matter added).
    - **Weak (honest):** its disappearance is now quick (nearly gone by φ 2.85); the colour is subtle; the pulse is small
      and reads in motion rather than in stills.
    - **Evidence:** `images/c04q-quiet-farewell-board.jpg` (Study 81 and 82, stage by stage); two previews, side and
      visitor distance, in `presentation/final/media/` (`ahab12_technical_farewell-quiet_*`).
  - *2026-12-02, later: chromatic weathering (doc 83): not approved (muddy, yellowish, aged plastic); a rejected checkpoint.* Study 82 committed first as a checkpoint (`427ecb8`);
    this study uncommitted.
    - **Cause found:** a thin membrane shows mostly its added held light; Study 82 put its colour there and dimmed it.
    - **Changed:** colour carried by its body (a darker, absorbing material of uneven density); three treatments (dark nacre,
      smoky opal, weathered tissue); dark nacre chosen and refined; held longer through dissolution; a warmer pulse in the
      residue (`RESIDUE_PULSE_TINT`).
    - **Weak (honest):** at walking distance it reads mostly as a darker tinted veil; warm tones could drift toward brown.
    - **Evidence:** `images/c04m-chromatic-weathering-board.jpg`; two dark-nacre previews (side, visitor distance) in
      `presentation/final/media/`. Capture scripts kept in `research/c04/capture/`; temporary frames and browser profiles
      removed from the scratch directory.
  - *2026-12-03: the farewell's material reset to the approved optics (doc 84): glacial violet approved as the working visual direction.* Study 83 committed as a
    rejected checkpoint (`2857e96`); this study uncommitted.
    - **Changed:** ahab9's glass optics on the dying membrane (path-based depth, one continuous ramp, angle colour, light
      through it, nacre luster), its own glow diminishing; no champagne, browns or greys; a lilac pulse.
    - **Treatments:** glacial violet (selected, one preview), rose opal, deep chromatic tissue; on 12:2 and 5:3, close
      and at visitor distance.
    - **Weak (honest):** glacial violet's colour is gentle (cooling into glass); at 3 m these small residents show little
      of any material; one resident family, a visual study clock.
    - **Evidence:** `images/c04g-chromatic-farewell-board.jpg`; `presentation/final/media/ahab12_technical_farewell-glacial-violet_*`.
  - *2026-12-03: the approved farewell in ecological time on ahab12 (doc 85), implemented, awaiting review.* Study 84
    committed as approved (`16b7e70`); this work uncommitted. The visual study's approval is not validation of it.
    - **Mapping:** every resident that ends: weakening (first 25 s after its end event), surrender (next 120 s),
      dissolution as its labile matter leaves, one residue pulse, then a trace held by its remnant as W2 weathers it
      (eight lifespans, unchanged); residents first seen later start where their matter stands; `?farewell=0` to compare.
    - **Code (uncommitted):** `LifecycleLayer` `liveFarewellPhase`; `residuePatch` `setResiduePulse` (four slots);
      `SPACES.ahab12.farewell`; `Habitat`/`ScatterLayers` pass-through. ahab9, ahab11 and the release unchanged.
    - **Checked:** three natural endings (5:3, 12:2, 3:4; seed 0), close stills from +5 s to +2 h: weakening and
      surrender read; dissolution quick (two gone by +5 min); the trace faint, close only; a newborn at 12:2's place by
      +2 h; lint and build.
    - **Weak (honest):** stills only, no walk; the pulse not evident in stills; the trace faint at visitor distance; many
      simultaneous endings and their cost not measured.
    - **Evidence:** `images/c04l-live-farewell-board.jpg`.
- [ ] **C05 — Local historical identity.** Places that become distinct through what happened there. From C04: the
  record's 30-minute cap and its erasure on uptake limit a place's memory; an information legacy per place, separate
  from matter, is the proposed lever.
  - *2026-12-03: art-direction study (doc 86): exploratory prototype, visual direction not approved.* Review: too
    saturated (abandoned's vivid purple ground and pink glass made decline more spectacular than life), a coloured
    heatmap from above, and the one-hour recolonization rule loses history; the shared field is kept as the technical
    foundation (doc 87). Committed as an exploratory checkpoint; no new simulation runs (the stored C04 run, seed 0,
    read at world 5 h).
    - **Prototype:** one shared history field (`lib/historyField.js`) read by six materials (terrain, residue depth and
      satin, ground skins, formation glass, living films); places read from each colony's population record
      (`research/c05/classify_histories.py`: abandoned, recolonized within the last hour, persistent); zero changes
      nothing; `?history=A|B|C|R|skins` with `&at=18000`.
    - **Audit:** one register everywhere (history shows only as quantity); deposits a uniform pearl cloud; the ground
      skins the hardest edges (jagged plates, a stipple close up); formations alike everywhere; one global light.
    - **Treatments:** A deposits (mineral memory), B formations and membranes (living glass), C local light and air.
      Recommended: integrated and matter-led (A + B, light gathering it), skins softened.
    - **Weak (honest):** recolonized reads weakly (colony 0 had little old matter); persistent mostly bluer; the abandoned
      sails' rose near pink plastic; C map-like from above; regions fixed at one moment; stills only.
    - **Proposed mapping:** continuous per-place signals (continuity of life, youth on older ground, absence, turnover,
      consolidation, maturity) held as a place's legacy with slow time constants (doc 86 §5).
    - **Evidence:** `images/c05a-landscape-audit.jpg`, `c05b-three-histories-board.jpg`, `c05c-approaches-board.jpg`,
      `c05d-ground-skins-board.jpg`.
    - **Next:** superseded by doc 87 (material conditions, not regional tinting).
  - *2026-12-03: Study 87, historical material (doc 87): research checkpoint, neither A nor B visually approved (the
    differences almost imperceptible).* C04's live farewell (`ea97cce`) and Study 86 (`20c52e8`) committed first,
    separately. No new runs (stored run, world 6 h).
    - **Signals:** current vitality and historical memory kept apart (absence remembered, not fading when life returns;
      silence now), per colony from the record (`research/c05/history_signals.py`); the renewed subject is colony 5
      (renewed after 242 min). Correction: colonies 6 and 8 had one-to-two-minute handovers, not long absences (doc 86
      corrected).
    - **Look:** conditions, not hues: hydrated deposits and clearer glass where life circulates; frosted, faded old
      deposits, glass and skins; quieter formations in silence; only where matter is; terrain tint and local air off.
      A weathered continuity, B generational layering (recommended).
    - **Weak (honest):** abandoned subtle (mostly bare ground); persistent barely changes; frosted deposits show their
      outlines more; one moment, stills only.
    - **Skins:** softened skins kept as approved; blending removes the dot pattern but sharpens inner contours (not
      adopted).
    - **Evidence:** `images/c05g-study87-renewed.jpg`, `c05h-study87-abandoned.jpg`, `c05i-study87-persistent.jpg`,
      `c05j-study87-elevated.jpg`, `c05k-study87-skins.jpg`.
    - **Next:** superseded by Study 88 (bold, staged endpoints first).
  - *2026-12-03: Study 88, exaggerated historical landscapes (doc 88): exploratory, visual direction not approved* (a
    grey overlay on the purple landscape; faded ground without depth, white membranes, no richness in the renewed
    area). The audit and the vitality and memory signals kept. C05's visual development paused for Study 89 (C06-A).
    Study 87 committed first as a checkpoint (`cdb7673`); ecological rules, W2 and the softened skins kept; no new runs.
    - **Audit:** terrain 61–67 % of a visitor view, water, sky and air about 30 %, each colony's own architecture (bloom
      films, bridgework, tissue, solids) 12–44 %; deposits, formations and residents together about a tenth, and only
      these had read history, so an abandoned place looked over 90 % alive.
    - **Endpoints (staged, exaggerated):** abandoned a silent ruin (ground, deposits, skins, formations and the
      colony's architecture faded to pale lavender, cool grey-blue and weathered pearl, frosted, their own light gone);
      renewed frosted old structures around clear glacial young growth (colony 2 at 6:20:30, its signals set);
      persistent unchanged. Three visitor-height images and an elevated view.
    - **Weak (honest):** frosted forms read quite white and the old sails like acrylic; the dead residents keep their
      violet; the ground fades by region; stills only.
    - **Evidence:** `images/c05l-study88-persistent.jpg`, `c05m-study88-renewed.jpg`, `c05n-study88-abandoned.jpg`,
      `c05o-study88-elevated.jpg` (and `c05p-study88-as-it-is.jpg` for reference).
    - **Next:** paused (after the world's chromatic exploration, Study 89).
- [ ] **C06 — Ecological atmosphere.** The air and light carrying the ecology's state (E01's medium, the cues) over long
  periods.
  - *2026-12-03: C06-A, Study 89, world chromatic exploration (doc 89): exploratory checkpoint* (each direction still
    too monochromatic; Opalescent Dusk, Nocturnal Bloom and Glacial Reverie's elevated view carried into Study 90;
    Celadon Silence set aside). Study 88 committed first as
    an exploratory checkpoint (`9e0fb0e`); C05's visual development paused; this study uncommitted. No new runs.
    - **Method:** an experimental look (`?world=A|B|C|D`, `lib/worldLook.js`) sets the world's own colour sources element
      by element (sky, fog, exposure, lights; terrain ramp and light; water and streams; membranes and tissue;
      formations; skins; deposits; veins); shaders and optics unchanged; event colours (cue veil, signals, exchange
      accents) kept. One snapshot (ahab12, world 6 h) and one primary camera for all four.
    - **Directions:** A Glacial Reverie, B Opalescent Dusk (strongest), C Celadon Silence (most unfamiliar), D Nocturnal
      Bloom.
    - **Weak (honest):** B's near ground fairly even mauve and closest to today's family; A's ground a little flat,
      sparse pink; C leans grey-sage; D flat at landscape scale, some saturated blue deposits; the pink cue veil
      unchanged in all.
    - **Evidence:** `images/c06a-study89-reference.jpg`, `c06b`–`c06e` (the four), `c06f`–`c06i` (B and A, from above and
      close).
    - **Next:** Study 90 (colour distribution, not dominant hues).
  - *2026-12-03: C06-A, Study 90, chromatic complexity (doc 90): exploratory checkpoint.* Study 89 committed first as a
    checkpoint (`3625733`); this study uncommitted; the private reference pack is not committed.
    - **Method:** a switchable colour distribution (`lib/worldZone.js`) read from each element's own fields: ground
      (height over the water, slope, sediment, warped flow; relief kept; a rim light in a dark world), water (depth,
      flow), membranes (clear interior, zones, folds and thick paths, edges, a warm reflection, clearer bodies), glass
      (zones, aged clouding), deposits (mineral layers); `?world=FO|AA|CE`.
    - **Directions:** Fading Opal, Astral Abyss (strongest new world), Chromatic Estuary (richest chromatic system).
    - **Weak (honest):** Astral Abyss's cyan edges near the limit of glow; Chromatic Estuary's estuary reads mostly from
      above, its largest membrane bright; Fading Opal close to Study 89 at visitor height.
    - **Evidence:** `images/c06r-study90-reference.jpg`, `c06j`–`c06q`.
    - **Next:** Study 91 (Residual Afterglow) followed; these directions are not carried further for now.
  - *2026-12-04: C06, Residual Afterglow, global ecological decline (doc 91): exploratory checkpoint, the preferred
    Afterglow visual direction.* Your review: a promising direction (its twilight atmosphere, nuanced colour
    relationships, the native Habitat preserved); no further major colour pass now. Its single staged decline across
    the global and individual layers is not approved live behaviour. Not integrated into the live ecology; the Global
    Vitality Index and live mapping not started.
    - **Method:** one staged value (`?world=AG&decline=0..1`, `lib/worldLook.js` + `lib/worldZone.js`), staged for a
      visual study, not simulated: a twilight sky and lower warm light held to the ground that faces it (cool sky light
      elsewhere); deep indigo basins and water, lilac land, peach crests, pale weathered deposits, fine dust; structures
      and formations less vital, thinner, dusted; living residents' light lower and their drawing quieter (softer
      tension, shallower and slower breath, slower answer to the air, a little more bow); ended contours (113 checked)
      and the farewell untouched; the simulation unchanged.
    - **Weak (honest):** at visitor height the near ground stays fairly even lilac and the warmth sits mostly in the sky
      and membranes; colony 4's architecture a little milky against the twilight ground; the residents' weakening
      subtle in stills (legible in motion; one awake resident at 6 h); strong held light where structure films overlap;
      dust visible only within a few metres.
    - **Evidence:** `images/c06s`–`c06y` (visitor, half stage, elevated, close); media
      `ahab12-afterglow_experience_colony12-residents-twilight_realtime.mp4` and its labelled side-by-side compare.
    - **Found in capture:** the AirWisps vanish from frames drawn with no time advanced; the clips keep the render loop's
      own frame (a capture fix, not a Habitat change).
    - **Next:** Study 92 (collective vitality and emergent ecological seasonality) investigates the actual ecology
      before any live mapping; the refinement notes in doc 91 are deferred.
  - *2026-12-04: C06, Study 92, collective vitality and emergent ecological seasonality (doc 92): observational
    research, checkpointed.* Observational only: no rules, no Global Vitality Index, no live mapping, no First Emergence palette.
    - **Method:** instrumented headless runs of ahab12 (`research/c06/collective.mjs`; 5 seeds × 24 h, seed 0 to 48 h),
      reproducing C04's stored run and the page exactly; analytical categories from the simulation's own thresholds;
      a time-shift null for synchrony; six moments of seed 0 seen in the Habitat (annotated from the record), three
      previews.
    - **Findings:** one collective decline (the adjustment from arrival, 0–4 h), then a stationary equilibrium: 81–84%
      of the living dormant, a quarter starving, births = endings; colonies independent; persistence ≤ 16 min; one
      regime; a fixed core of six colonies, six abandoned for lack of matter; fill and its trend decide individual
      fates. No seasons emerge. In the Habitat these conditions barely show at visitor height. Seed 0's second day:
      a slow contraction (16.7 living, one more core colony largely lost, matter leaking out of reach), a lead for a
      longer study.
    - **Evidence:** `images/c06-s92-*` (population, colonies, collective, matter, lives, long run, six moments).
    - **Next (needs your decision):** whether seasons should come from a new, slow source of world-wide variation (a
      design question), how the atmosphere would carry a collective condition the residents cannot, and whether the
      arrival's adjustment should be part of the experience.
  - *2026-12-04: C06, Study 93, living architecture and collective bodies (doc 93): the initial collective-body
    prototype, checkpointed. Its direction is approved for further development; the differences were judged still too
    subtle (Study 94 refines them).* Representational only: the simulation, the ledger, W2, the farewell, the approved
    release and Study 91's Afterglow are unchanged. No material-cycle mechanism (approach C is a proposal only).
    - **Audit:** the large membranes are colony architecture placed once from the 40 s sediment history, the residents'
      own form family frozen; only the Accreted Habitat (read-only from the matter record) and the vein network change
      with history; residents are ≤ 0.5% of a visitor's view.
    - **Prototype (B, collective body):** `?collective=live`. A read-only observer of each colony's steps (vitality fast
      and slow, weathering over hours, renewal after an absence) drives its architecture and landmarks:
      - posture and breath;
      - held light;
      - Study 84's optics, muted, for long absence (glass remains: reflection, a delicate edge, a cool pearl held
        light, an edge worn back to a clean lip).

      Each structure is its own, by position and by the living near it. Staged endpoints come through
      `window.__collective.stage`.
    - **Honest:**
      - legible in same-camera comparisons and up close;
      - modest across colonies in stills at visitor height;
      - a continuous colony keeps a full body even when its residents are all dormant;
      - colony 5's 12:38 renewal is a brief attempt.
    - **Evidence:** `images/c06-s93-*` (staged range, histories of colonies 4, 5, 6 and 7, unlabelled comparison);
      motion previews.
    - **Next (needs your decision):** whether dormancy should weaken the body, how far to push the silhouette, whether
      landmarks should respond, and whether to test approach C1 (the body as a store) headlessly.
  - *2026-12-04: C06, Study 94, the collective body's expressive refinement (doc 94): checkpointed as an exploratory
    visual prototype; its expressive behaviour is not approved (the movement is visible but hard to read, renewal barely
    apparent in the membranes).*
    Representational, on `?collective=live`; the simulation, ledger, W2, farewell, Accreted Habitat, Afterglow and
    release are unchanged; C1 and C2 kept for the next stage.
    - **Model:** maintenance (sustained presence; dormant residents count fully), activity (the residents' own terms;
      the dormant equilibrium reads as resting, close to as placed) and history (weathering only while unmaintained;
      renewal carried by each pioneer, local, fading after its end).
    - **Expression:**
      - posture: structures fold in three ways (upright, softening, folding), only above a fold, outward, unevenly
        along the rim;
      - movement: living tissue gathers and unfolds itself (from its foot up, on its own period, resisting the air);
        remains are moved only by the air (gusts across the colony, flutter);
      - local renewal; glass remains strengthened;
      - landmarks long-lived (slower terms, a third of the bending).
    - **Checked:**
      - same-camera against Study 93;
      - unlabelled, close, real-time and accelerated previews;
      - performance about 0–1 ms a frame (60 fps held);
      - the scratchpad cleanup list (about 16 GB redundant; nothing deleted);
      - Spotlight findings without root.
    - **Next (needs your decision):** whether this is convincing enough to proceed to C1/C2 (functional participation).
  - *2026-12-05: C06, Study 95, functional collective bodies: C1, the body as a store (doc 95). Checkpointed as a
    negative result; C1 not adopted.* An isolated headless experiment (`C1` in `research/c06/collective.mjs`); the app, ledger, W2,
    farewell, Accreted Habitat, Afterglow, Study 94 and the release are unchanged. Nothing adopted.
    - **Method:** ten store variants (upkeep diversion, good-times, trickle, capacity, a conserved arrival endowment, and
      a "legacy" store held through decline for pioneers), each on seeds 0–2 for 24 h against Study 92's runs. The
      ledger was checked every minute (largest drift 0.0007).
    - **Findings:**
      - stores that give back on demand stay nearly empty: a detour that slightly lowers fill and births;
      - stores that hold matter (13–22% of the world's) cost 20–40% of the living;
      - no abandoned or marginal colony recovered: their stores are empty, and pioneers die alone;
      - one recovery (legacy, seed 0, colony 10: a supported pioneer, then a pair, 3.6 h) came in a core colony the
        store itself had made fragile;
      - a founding endowment softens the arrival collapse (a third more living at 4 h) at almost no cost.
    - **Judgment:** C1 should give way to C2 (reclaiming the about 1.1 of dry matter beyond reach). Keep the release
      that works (support a lone pioneer until a pair forms) as C2's delivery.
  - *2026-12-05: C06, Study 96, the body as a reach (C2), an initial proof of concept (doc 96). Checkpointed as an
    exploratory functional prototype; the direction is promising (successive emergence, not yet coexistence).* Headless, seed 0, one configuration plus one targeted adjustment.
    - **Mechanism:** large tissues gather dry residue beyond reach (within 3 m, away from residents), hold it, and give
      it to seed an empty place and to carry a lone pioneer.
    - **Results:**
      - the pool beyond reach fell 43% at 24 h, with no harm to established colonies;
      - dead colonies 7, 9 and 11 came back in pulses of single lives (occupied 18–38% of 3–12 h, against 0–7%);
      - no pioneer reached a pair;
      - colony 5 was unchanged (nothing to gather).
    - **Found and fixed:** a rule-reading bug that also silenced Study 95's seed release (doc 95 corrected).
    - **Next (needs your decision):** fewer, stronger attempts (hold enough to also carry a pioneer); a Habitat
      visualization of gathering and giving; validation on more seeds.
    - *(Study 97: the corrected run also moved colonies 0 and 6, see doc 96's "Which run each finding comes from".)*
  - *2026-12-05: C06, Study 97, nurturing tissue: from emergence to coexistence (doc 97). Checkpointed as an
    exploratory functional and visual prototype. Its visual language is not approved (Study 98).* One targeted adjustment (seed 0, 12 h) and a live visual proof of concept (`?reach=nurse`).
    - **Adjustment:** fewer, better-supported attempts:
      - hold while the band yields;
      - seed the place that lacks least, only to a newborn's share;
      - give the rest as the pioneer's upkeep.
    - **Results:**
      - the tissue gathers enough to start a life (0.12–0.15 held), about a third of what carrying a pioneer to a
        second birth needs (about 0.3);
      - supported pioneers lived about 31 minutes against 26;
      - no coexistence at the revived places; attempts were later and fewer.
      - Coexistence appeared only at colony 0 (in both corrected C2 runs, not the tissue's own giving).
    - **Visual:** C2 runs live in the page, exact to the headless run. Under a provisional interpretation, the store
      fills the colony's remains (taut, bellied like a membrane holding air), and they slacken as the store is given.
    - **Next (needs your decision):**
      - accept successive emergence at abandoned places, or give the tissue a renewable source;
      - review the visual.
    - **Open, for future investigation (not pursued in Study 98):** under C2, in both corrected runs:
      - colony 0 rose from 14% to 74% occupied, with 205 minutes of two or more living, although its own tissue gave
        almost nothing;
      - colony 6 fell from 98% to 48–58%.

      The cause is unknown. One suspect: the establishment check counts matter up to 1.6 m from a rim place, inside
      the tissue's gathering band. Resolve this before any adoption of C2.
  - *2026-12-05: C06, Study 98, material anatomy of living tissue (doc 98). Checkpointed as an exploratory visual
    prototype, staged. Reviewed: perceptible, but reads as ghost images rather than accumulated matter (Study 98B).*
    - **Construction:** colony 9's great arch gets layers of its own film (`?anatomy=1`, `lib/tissueAnatomy.js`):
      - accumulated: layers part from the sheet where matter gathers;
      - giving: they open, recede and lean toward the emergence site;
      - nursery: one stays at the foot.
    - **Results:**
      - accumulation reads clearly at visitor height and is beautiful on its own; the lowest band is milky;
      - giving reads as material leaving the body, not yet as giving to the newcomer;
      - the nursery layer is too small to be seen.
    - **Finding:** Study 97's foreground "rod" also appears without the collective body. It is probably native drawing
      of the pioneer's shed (unverified).
    - **Next (needs your decision):** whether the direction holds; if so, one pass on the nursery relationship.
  - *2026-12-05: C06, Study 98B, growth and giving (doc 98, part B). Checkpointed as an exploratory prototype, not an
    approved visual direction. Reviewed: the dissolution is worth keeping, but the forms are too complicated
    (Study 98C).*
    - **Video:** one continuous 36 s video, clean and labelled, in `docs/presentation/previews/`.
    - **Construction:**
      - growth: lobed, pleated patches grow from five places at the arch's foot;
      - giving: they recede, and the patch nearest the newcomer folds over it as a hood;
      - the newcomer: simulated, forming during giving.
    - **Results:**
      - growth and loss read in motion, and the spatial relationship is continuous;
      - the base is still smoky where folds overlap;
      - the hood is faint beyond about 3 m.
  - *2026-12-05: C06, Study 98C, sculptural clarity and dissolution (doc 98, part C). Checkpointed as the preferred
    exploratory aesthetic direction, not an approved implementation. Reviewed: elegant, spacious and restrained; the
    open question is what determines its form (Study 99).*
    - **Principle (now in `PROJECT_DIRECTION.md`):** ecological rules can be complex; visual expression can be simple.
    - **Form:** one organ. A single spathe of the arch's own film grows into the arch's opening, then bows and dissolves
      toward its root, where the newcomer forms. No hood.
    - **Camera:** chosen from still previews.
    - **Video:** one clean 36 s video in `docs/presentation/previews/`.
  - *2026-12-05: C06, Study 99, ecological morphogenesis: a grammar for temporary tissue (doc 99). Checkpointed as an
    exploratory morphology grammar. Reviewed: the direction is welcome, the low fan is of interest, but the forms are
    hard to identify (Study 99B).*
    - **Audit:** 98C's form was authored and posed for its camera.
    - **Grammar (`?anatomy=g`), after Study 28K's growth grammar.** Inputs:
      - the attachment on the parent;
      - the gathered matter's direction, concentration, distance and amount;
      - the release site.
    - **Results:**
      - colony 9's real field produces a rising blade;
      - a staged dispersed field produces a low fan;
      - a staged scarce field produces a small blade.
    - **Motion preview:** attempted, not delivered. The visitor camera, chosen at an early world time, is crowded at
      6:30.
  - *2026-12-05: C06, Study 99B, morphology review and spatial clarity (doc 99, part B). Checkpointed as a successful
    diagnostic study. Reviewed: the forms are too elementary, swept leaves from a single point (Study 100).*
    - **Diagnostics:** the grammar is unchanged, shown by plan and side views, isolated clay, and the Habitat at 6:30,
      native, with and tinted.
    - **Explanation:** spread is ecological, height authored; a split is proposed (spread from distribution, height
      from the amount held).
    - **A's motion preview,** in `docs/presentation/previews/`:
      - clean: faint in the arch's own film;
      - tinted: distinguishable throughout;
      - isolated: the growth rule alone.
  - *2026-12-05: C06, Study 100, morphological library: growing continuous tissues (doc 100). Checkpointed as a
    preliminary geometry exploration; not visually approved, not to be integrated. Too elementary (Study 101).*
    - **Families (`?anatomy=L`, clay):**
      - surface extension: weakest, reads as fins;
      - ground mantle: strongest, with an isolated animation;
      - ribbon: elegant, distinct.
    - **Next (needs your decision):** develop the mantle in the Habitat, or grow the extension from the arch's own
      mesh.
  - *2026-12-05: C06, Study 101, advanced morphological exploration (doc 101). Checkpointed as an exploratory design
    study, not approved. The grown course is preserved as a promising morphology; the foraging veil's principle is of
    most interest (Study 102).*
    - **Native survey:** what makes the native forms rich (grown sheets, implicit shells).
    - **Methods:**
      - outgrowth: at best a bracket;
      - foraging veil: a new topology, but flat;
      - budding chain: failed;
      - grown course: strongest, on the native grammar, with a seam on the arch, saddles, a second layer and a rooted
        end.
    - **Next (needs your decision):** join the course and the veil into one organism, and make openings anatomical.
  - *2026-12-06: C06, Study 102, spatial foraging anatomy (doc 102). Checkpointed as the preferred exploratory
    direction for spatial foraging anatomy; not for live integration. A and B preserved, B prioritized; the record's
    long, low body counts as ecological diversity.*
    - **Method:**
      - the network's veins are solved first, as rods that lengthen, lift and are held;
      - then the membrane, held to them and grown, holding air;
      - a ring canal encloses the mature core as the body.
    - **Two organizations:**
      - A, ribbed hood: open between its feet;
      - B, lobed body: with a receding lobe.
    - **Actual record:** a low, elongated form, since its matter lay in one strip.
    - **Self-assessment:** spatial and coherent, but in three-quarter views tent-like (A) or manta-like (B).
    - **Next (needs your decision):** whether B is the direction, then layering; the combined organism waits.
  - *2026-12-06: C06, Study 103, the life of a foraging body (doc 103). Checkpointed as the preferred exploratory
    lifecycle and morphology prototype; not an approved live ecological system. The lobed body's direction is accepted;
    its asynchronous behaviour is the most valuable part.*
    - **Refinement of B:** saddled lobe margins and fuller structural canals; an inner lip tried, not adopted.
    - **Life:** each of 56 moments a solve from the last. Growth, the ring, the body filling and rising, and the lobes
      broadening are each driven by its own age. One lobe withdraws when its patch is gathered (staged); the body bows
      as it gives (staged); the newcomer is recorded.
    - **Clips:** a 32 s Habitat clip, its labelled copy, and a 36 s clay diagnostic (`presentation/previews/`).
    - **Weak:** the young network is faint in the film; the giving is subtle.
    - **Next (needs your decision):** pace a life by recorded C2 state where it can be; the form of giving.
  - *2026-12-06: C06, Study 104, from form to ecology: a live foraging body (doc 104). Checkpointed as the successful
    exploratory proof of concept for live ecological morphogenesis; opt-in route only.*
    - **Drivers** (simulated), each mapped (representationally) to one aspect:
      - C2 intake → development;
      - the store → fullness;
      - giving → dissolution toward the root;
      - live residue → each lobe.
    - **The actual episode:** colony 9, seed 0. A long, low body develops in 2 h and holds. It withdraws in two steps
      (the seed gift at 6:31, the upkeep to 6:47) as pioneer #7 forms at its root.
    - **Checks:** the live C2 matched the record exactly; there is no simulation change.
    - **Clips:** a 36 s Habitat clip and its labelled copy.
    - **Weak:** the body is quiet in the film; there is little asynchrony from the record's even drawdown.
    - **Next (needs your decision):** whether this is the freeze milestone's relationship, and what is still missing.
  - *2026-12-06: C06, Study 105, living gathering tissue: ecological presence (doc 105). Accepted as the freeze point
    for local morphological exploration (a freeze of the morphological direction, not of the ecology); Study 104
    checkpointed first (`12920b5`).*
    - **Identity:** "gathering tissue" in documentation (code and routes unchanged): a temporary functional extension of
      the colony's collective body, not a resident.
    - **Refinement (live route):** the membrane spreads from where the trunk meets the body as the ring forms; the ribs
      broaden into membrane as they mature; a slow drawn swell of its own (vertex stage, no re-solve), as full as the
      store. The growth rules and the dissolution by giving are unchanged.
    - **Colonies 0, 10, 12** from recorded inputs (geometry studies, not live): a speck given away by 0:30; two lobes
      and no body (no ring closes); an upright blade 1.7 m tall that never gives (not diagnosed).
    - **Checks:** lint, build, stills of colony 9's states and the colony studies, a real-time motion check.
    - **Weak:** its own motion (5 cm) reads as near-stillness at the visitor's distance, so no clip was made; colony
      12's blade is an undiagnosed outlier.
    - **Next (needs your decision):** whether to freeze local morphology research here; then world-scale ecological
      conditions (emergence, abundance, decline, absence, renewal) and their atmospheric expression.
  - *2026-12-06: C06, Study 106, from local lifecycles to a living world (doc 106). Accepted 2026-12-07 as a successful
    exploratory ecological direction: the recovery mechanism, neighbours' dependence and the colonies' different
    histories. The mature tissue's aesthetics and the atmospheres' distinctness are weaker; continued in Study 107.*
    - **Diagnosis:**
      - about a quarter of the world's matter lies on empty colonies' grounds, too thin to found a newborn;
      - lone pioneers cannot recycle their own spending;
      - stores of colonies that never empty held their matter for good.
    - **Changes** (C2 options, off by default; `renew` config):
      - an empty colony's tissue reclaims its own ground (seeding from 0.3);
      - a companion is seeded beside a lone founder;
      - a living colony's edge is left to it.
    - **Result** (seed 0, 24 h): five colonies recolonise; occupancy rises from 7 to 11 and living matter to 3.3, then
      the wave contracts. Colony 0 stays absent. The nurse configuration still matches its record exactly.
    - **Also:**
      - the observer (`lib/ecologyObserver.js`) reads Study 92's five seeds as neutral throughout;
      - the ecological atmosphere (four conditions; live and staged);
      - the gathering tissue at every colony, episode by episode;
      - colony 12's blade bounded (a lift ceiling, from what the tissue holds).
    - **Next (needs your decision):** the atmospheres; whether the waves recur (a 2–3 day run); FREEZE-B.
  - *2026-12-07: C06, Study 107, recurrence, morphological coherence and ecological atmosphere (doc 107). Accepted as
    the integrated ecological research endpoint; FREEZE-B complete. Study 106 checkpointed first (`19a1777`).*
    - **Long history:** the revised world rerun to 48 h (the brief allowed 48–72; the runner cannot resume; its first 24 h match Study 106's
      run exactly). Colony 9 recovers a second time from 30:29.
    - **Tissue:**
      - matter grouped into 1–3 regions;
      - margins half as saddled;
      - ribs and membrane bounded by what the tissue holds (colony 11: 1.31 m → 0.70 m).
      - Study 106's form kept for comparison.
    - **Observer:**
      - a post-flourishing afterglow (the world's memory of abundance), apart from a sustained decline below
        ordinary conditions;
      - Study 92's five seeds still neutral.
    - **Atmospheres:**
      - a blend bug fixed (`Color.sub` clamped, so darker conditions were lost);
      - distinct optics (fog, basin mist, light height, sky glow, first stars);
      - staged at full strength and live at real strength.
  - *2026-12-07: C06, Study 107B, final visual consolidation before submission (doc 107B). Checkpointed; its
    atmospheres judged too similar (continued in 107C); Study 107's tissue stays the default.*
    - **Atmospheres:**
      - Neutral and Afterglow unchanged;
      - Emergence refined (pearl horizon, deeper silver-blue sky, exposure back to the Habitat's);
      - Flourishing reinterpreted as a fuller Habitat, not saturated violet;
      - Quiet given an indigo/slate/silver-lilac hierarchy;
      - shown staged at full strength and at the observer's actual weights.
    - **Tissue:** one attempt (a broad attachment band, merged laminae, quieter veins) is not clearly better, so Study
      107's form is kept (`107B` switchable).
    - **Checks:** an ordinary visit works; transitions are continuous; ahab9 is unaffected even with `?eco=1`; lint
      and build pass.
    - **Next:** public documentation and submission preparation.
  - *2026-12-07: C06, Study 107C, sharpening the chromatic identity of the Habitat (doc 107C). Checkpointed as an
    exploratory palette study, not the final palette (continued in 107D); it also carries the fix for Study 90's
    white-water bug (`worldZone.js`: Vector4 strengths now start at zero).*
    - **Selected** (three candidates each; the alternatives kept, stageable by name):
      - Emergence: Opalescent Dawn (EM1);
      - Flourishing: Amethyst Bloom (FL1);
      - Quiet: Nocturnal Indigo (QU2, adjusted);
      - Neutral and Afterglow unchanged.
    - **Response:** live drawing goes through a perceptual response to the observer's weights (leading condition
      sharpened, partial strengths sooner) so mixtures do not cancel to grey; the observer is unchanged.
    - **Next:** your review of the palettes, then public documentation and submission preparation.
  - *2026-12-07: C06, Study 107D, final atmospheric identity and visual consolidation (doc 107D). Checkpointed.
    Design review: the four identities (Neutral, Emergence, Afterglow, Quiet) and the architecture (Flourishing as
    optics) approved; Flourishing too restrained, refined in Study 107E.*
    - **Four identities:**
      - Neutral unchanged;
      - Emergence rebuilt from the AI-generated reference (periwinkle sky, pearl horizon, silver-lavender distance,
        the ground's tones by height);
      - Afterglow kept, its distant ridges separated (fog 0.030 → 0.021, basin mist 1.7);
      - Quiet rebuilt (violet-black and dark amethyst, Explore's night principle, shadow detail recovered selectively).
    - **Flourishing as optics, not a palette:**
      - the films' pearl iridescence, a slowly travelling sheen, fuller folds and highlights;
      - fuller glints on the formations' glass and the water;
      - living films fully, dormant 0.6, remains 0.15.
    - **Live:** Flourishing never cancels Emergence (15:17: Emergence 0.77 + optics 0.55). Neutral holds most of the
      record (identities < 0.25 for 62% after arrival; optics < 0.1 for 84%). Quiet and decline staged only.
    - **Evidence:**
      - the five appearances from two viewpoints, and five replayed recorded moments;
      - a real-time Flourishing clip and its Neutral comparison;
      - a 45 s replay of 8:00–26:00 (previews).
    - **Checks:** ahab9 and Explore unchanged; live drawing at arrival is Neutral; lint and build pass.
    - **Next:** your design review; if accepted, the final visual freeze (below), then public documentation and
      submission cleanup.
  - *2026-12-07: C06, Study 107E, Flourishing optical polish (doc 107E). Checkpointed as an exploratory optical
    prototype, not visually approved: its movement, asynchrony and environmental resonance directionally approved; its
    material too pink and plastic (a coating), refined in Study 107F.*
    - **Flourishing as light moving through living matter:**
      - pearlescent colour (lavender, rose-pearl, a little champagne, silver) separating with the viewing angle and
        the films' flowing thickness, as a coloured filter rather than added light;
      - regions of iridescence that develop, travel and dissipate (9 s and 12.3 s intervals, each body on its own
        phase);
      - pearlescent patches in the water and wet ground.
    - **Candidates:** restrained, expressive, bold. **Bold selected:** at the record's real strength (0.55 with
      Emergence 0.77) it reads clearly, without white patches or neon.
    - **Mapping:** the shaders read strength^0.75 (a visual mapping only; the observer and `ecoDrawn` unchanged).
    - **Fixed on the way:** white patches from added light against bright skies (crown pixels above 245: 12,691 → 2,648;
      Emergence alone 1,182); per-pixel speckle from hashing an interpolated phase.
    - **Evidence:** the three candidates; optics 0 / 0.55 / 1.0 and the recorded 15:17 combination; a 22 s real-time
      visitor video at the recorded strength (previews).
    - **Checks:** the approved identities, Explore and ahab9 unchanged; living films still answer more than remains;
      lint and build pass.
    - **Next:** your design review; then the final visual freeze, and public documentation.
  - *2026-12-07: C06, Study 107F, Flourishing material refinement (doc 107F). Checkpointed as a REJECTED exploratory
    study: it overcorrected 107E into a nearly colourless material. Study 107G returns to 107E and adjusts its colour
    only.*
    - **Material:** mother-of-pearl, nearly colourless. Silver-pearl, ice-periwinkle and pale lavender; rose and
      champagne faint accents only; colour at folds, curves and grazing angles; face-on the film keeps its colour and
      transparency.
    - **Activity:** optical events (swells) travel through the tissue. They clear and brighten it, its edge light comes
      to them, and their flanks bend light like a lens. Up to four run at once, more as the reading rises, each body
      asynchronous; 107E's motion kept.
    - **Environment:** water and wet-ground patches kept, now silver, ice and lavender.
    - **At the recorded strength** (Emergence 0.77 + optics 0.55): the pink coating is gone. Activity is visible in
      motion, more than 107E's (mean frame change 0.67 against 0.51; Emergence alone 0.21).
    - **Fixed on the way:** a line across the film where wrapped Gaussian events met (now a compact bump).
    - **Evidence:** Neutral, 107E and 107F at the recorded strength; recorded and full strength from two viewpoints; a
      22 s real-time visitor video (previews).
    - **Checks:** the approved identities, Explore and ahab9 unchanged; lint and build pass.
    - **Next:** your design review; then the final visual freeze, and public documentation.
  - *2026-12-07: C06, Study 107G, Flourishing colour balance (doc 107G). Checkpointed; its membrane colour balance
    APPROVED. Continued at the colony and world scale in Study 107H.*
    - **Baseline:** 107E restored exactly (`7d7c65f`). The only change is the pearl's colour (`wzPearl`).
    - **The colour:** the review's reference hues (ice periwinkle, pale cyan-blue, amethyst lavender, orchid pearl, rose
      pearl, pale champagne) at 107E's chroma. Pink is about a third less of the cycle (41% → 27%), redistributed to
      ice and cyan (26% → 38%) and a touch of champagne; mean chroma 0.344 against 0.342.
    - **Unchanged from 107E:** the moving regions, their timing, coverage and asynchrony; the environment; the strength
      mapping.
    - **Evidence:** Emergence alone, 107E, 107F and 107G at the recorded strength, matched phase; a 22 s real-time
      visitor video (previews).
    - **Next:** your design review; then the final visual freeze, and public documentation.
  - *2026-12-07: C06, Study 107H, environmental Flourishing (doc 107H). Checkpointed as a REJECTED exploratory study:
    its rings and caustic patterns on the terrain read as artificial game effects. Study 107I removes them.*
    - **Colony scale:** around each living colony, broad pearlescent reflections and soft caustic light drift across the
      ground and the shallows. Strength is the colony's living matter from the simulation (dormant at half, ended
      none), with falloff over about 2.5 radii; each colony runs on its own time; colonies are summed without seams.
    - **World scale (secondary):** the basin mist's light is pearlescent and a little fuller. The sky is untouched.
    - **Unchanged:** 107G's membranes and the four identities.
    - **Evidence:** Emergence alone, 107G and 107H at the recorded strength, and 107H staged at full strength, from a
      visitor and a wide view (matched phase); a 25 s real-time wide-view video (previews).
    - **Checks:** Explore and ahab9 unchanged; lint and build pass.
    - **Known:** some caustic filaments close into soft rings; quieter in the close visitor view.
    - **Next:** your visual review; then the final visual freeze, and public documentation.
  - *2026-12-07: C06, Study 107I, Flourishing through existing materials only (doc 107I). Checkpointed; ACCEPTED as
    the current environmental baseline. Continued in Study 107J.*
    - **Subtractive:** 107H's caustics, filaments, rings, colony-centred ground light and mist change are removed. Only
      `Terrain.jsx` differs from 107G.
    - **Under Flourishing,** only existing responses strengthen: the water's swell (up to +60%), its glint, its grazing
      sky reflection (up to +30%), and the wet ground's sheen (up to +90%). No patterns, no spatial modulation.
    - **The mist change:** compared directly (0.45 grey levels, not visible), so not kept.
    - **Evidence:** 107G, 107H and 107I, wide view, matched phase, recorded strength; a 15 s real-time wide video
      (previews).
    - **Judgement:** a modest but clear improvement in the water; reverting is one file.
    - **Next:** your review; then the final visual freeze, and public documentation.
  - *2026-12-07: C06, Study 107J, Flourishing final atmospheric polish (doc 107J). Checkpointed; VISUALLY ACCEPTED
    (membrane correction, atmospheric enrichment, environment). Study 107K: a last optional iridescent-air experiment.*
    - **Membrane stripes:**
      - cause: the per-body phase was taken per vertex anchor, which differs blade by blade (not the viewing angle, the
        texture coordinates or the glass, each tested);
      - corrected: one phase per body, from its base, and a broader thickness-led colour field;
      - unchanged: palette, strength, motion and asynchrony.
    - **Atmospheric enrichment** (on): an optical modifier, not a palette. A slightly richer sky gradient, a warm
      opalescent glow undertone, a clearer pearl-lavender distance.
    - **Coloured wind** (E01's iridescent medium, existing): richer passages tried; imperceptible (0.14–0.43 grey
      levels); left disabled.
    - **Evidence:** five-way comparisons (wide and visitor; one page session each, matched state and phase), the stripes
      close up, a 16 s real-time wide video (previews).
    - **Next:** your review; then the final visual freeze and public documentation.
  - *2026-12-07: C06, Study 107K, iridescent air (doc 107K). Checkpointed as a documented exploratory study, NOT
    ADOPTED (a completed negative result; no code change).*
    - **Inspected:** E01's fine medium (the existing coloured wind), its history and limits.
    - **Isolated by subtraction:** the air adds 0.7 / 2.6 grey levels in the visitor / wide views.
    - **Tried within E01's language** (moderate, expressive): passages shared along a travelling field, more chroma,
      less pearl. No more or thicker wisps, no more opacity or matter.
    - **Result:** imperceptible at the recorded strength, even at an extreme ×8 (0.99 grey levels). Chromatic air would
      need more presence or a new system, both out of scope.
    - **Evidence:** the isolation figure; a real-time 107J against expressive comparison (visitor and wide, previews).
  - *2026-12-07: C06, Study 107L, air morphology (doc 107L). Checkpointed as a documented exploratory study, NOT
    ADOPTED: the elongated wisps read as blurred surface streaks, not a chromatic medium. Its code stays opt-in and
    inert; the experience is 107J's.*
    - **Candidates:** restrained (×2 length, softer, 25% thinned, a shared colour field) and expressive (×4, softest,
      45% thinned, a few higher passages). Ordinary air only; mist and cue signals untouched; scaled by Flourishing.
    - **Isolated:** longer, softer, more continuous wisps.
    - **In context:** faint in full frames. In motion, expressive replaces the near air's short white combs with long
      diffuse drifting bands, but the passages stay nearly colourless, and long low streaks can cross the ground like
      strokes.
    - **Assessment:** a meaningful change of form, but not the envisioned travelling colour. Closed by the user
      2026-12-07; 107J retained.
    - **Evidence:** the isolation and motion figure; a 3 × 2 real-time comparison (previews).
  - [x] **Final visual freeze** *(declared by the author 2026-12-07).* Study 107J is the final visual baseline:
    - the four identities (107D);
    - Flourishing as optics (107G's membranes, corrected in 107J);
    - 107I's environment and 107J's atmospheric enrichment;
    - Study 107's gathering tissue and ecology.

    Not adopted: 107K and 107L (documented; inert). No further visual, morphological or ecological experiments; next:
    public documentation and course-submission preparation.
    - **ahab9:** the original course-final experience (the Final Review release, `main`).
    - **ahab12** (`?eco=1`): the subsequent integrated ecological exploration.
  - [ ] **Future research (not begun): chromatic atmospheric media.** Travelling colour in the air as its own medium,
    separate from the existing wisp system (107K and 107L showed the wisps cannot carry it). The four
    atmospheric identities, Flourishing's optics and the live mapping, with Study 107's tissue as the default. It would
    end atmospheric and material development for this semester.
- [ ] **C07 — Long-term spatial evolution.** Continues C02 (doc 75): the Habitat's spatial character over many
  generations, once C04 and C05 keep life and history going. Needs multi-day runs (drift, contour retirement).
- [ ] **C08 — Historical visitor experience.** How a visitor reads a place's past in ordinary exploration, at walking
  height.
- [ ] **C09 — Atlas & world archive.** The world's history kept and presented: the Atlas, and a record a run leaves
  behind.
  - [x] 2026-12-14 · Five Atlas chapters approved, including the final Gemini selection in Fragments. Run archiving remains open. Preview verification and rights review are separate from production approval.
  - [x] 2026-12-15 · Editorial consolidation published at eb7fed0. C09 remains open only for the record left by a run.

## Cross-cutting art direction

- [x] **X01 — Palette, material hierarchy and spatial depth.** The Habitat reads as overly monochromatic and plain: sky, ground, water, atmosphere and translucent forms share too much of one purple/lavender range. Later, explore a more nuanced palette, material hierarchy and depth while keeping the soft, luminous, dreamlike identity. **Do not begin a global palette or lighting redesign** until it is discussed.
  - *Findings recorded during A02 (2026-11-23), measured in the Habitat; nothing changed.* These bear on any material's legibility here.
    - **ACES Filmic tone mapping** (exposure 1) compresses pale highlights. Pale-on-pale contrast, sheen and nacre-like shifts are mostly flattened.
    - **Light.** Forms are lit by a soft, ambient-led light with wrap, so tilting a normal by ±0.25 changes brightness only about ±10% before tone mapping. Shading-based micro-relief barely shows; detail has to be carried by brightness and opacity.
    - **Scale.** At walking height one pixel covers about 3–6 mm of ground. Millimetre structure is sub-pixel, and only centimetre structure registers.
    - **Fog** (exp2, density 0.016) is not a factor up to ~12 m: 0.2% at 3 m, 3.6% at 12 m.
  - *Status 2026-11-24: brought forward; two art-direction prototypes implemented, awaiting art-direction review.* Both are built on a02p's world: terrain, composition, ecology, and A01/A02/E03 as they are, with no a02g gold. Explore and Atlas are unchanged.
    - **What makes the views differ** (inspected).
      - Explore and the Habitat share one renderer: ACES Filmic, exposure 1, no post-processing.
      - The Atlas hero is a still capture of Explore graded with CSS (brightness, indigo vignette veils, a screened lavender bloom). It is not rendered.
      - The sky dome and fog are not tone-mapped. Explore's sky is unencoded, so it is darker than authored; the Habitat's is encoded and pale.
      - The Habitat lifts everything: terrain light 2.5–5× Explore's; untouched ground ×0.85 (Explore ×0.38); the navy `grade` at 0.35 (Explore 1); pale fog; the wisps laid over in pearl at up to 0.6α; the membranes' own film light never set.
      - The membranes read white because they are seen through against the pale sky, fog and ground; their rim emission is nearly colourless; `embody` and a resident's fade above 1 make them milky; and ACES lifts pale mid-tones. Their gain is not the cause.
      - The light direction is fixed in every view.
    - **New look knobs** (Habitat looks only; unset means unchanged):
      - `render.exposure` (Scene: tone-mapping exposure);
      - `render.vignette` (a CSS indigo falloff over the canvas, as the Atlas still has);
      - `form.light.film` (the membranes' own light).
    - **`/habitat/x01a` luminous twilight** (`LOOKS.x01a`).
      - A luminous pearl horizon under a clearly deeper blue-violet zenith; fog toward that horizon, so the distance layers into light.
      - The ground's shade deeper and its key brighter (`dormant` 0.64, `grade` 0.6, `reliefLight` 2.4), so the land is modelled.
      - Membranes clearer and less milky (`filmGain` 0.44, `embody` almost off, a cooler film light).
      - Air lift lower; exposure 1.
    - **`/habitat/x01b` silver indigo** (`LOOKS.x01b`).
      - A deep indigo zenith over a silver-violet horizon; cooler, denser grey-violet fog.
      - Indigo ground with silver crests (`dormant` 0.48, `grade` 1), so the colonies' own ground reads as local light.
      - The most transparent membranes, carried by their rims.
      - Wisps screened rather than laid over in pearl (`airOver` off); exposure 0.82; vignette 0.45.
    - **Evidence.** `docs/images/x01-art-direction.jpg`: current, A and B from walking height inside colony 8, an open landscape and a close membrane, at sim 100 s, same cameras. Both were also walked through colony 8 in real time (11 s path).
    - **Cost.** Frame median 9.3 ms (A) and 9.8 ms (B), max about 12 ms, as now (dev).
    - **Open.**
      - The colony's ground skin and crust stay the palest thing in both: the tissue material barely follows the look.
      - A's membranes still read pale against its bright horizon.
      - The light's direction cannot yet be set per look.
  - *Status 2026-11-24, after the user's walk through A and B: combined direction `/habitat/x01c` (`LOOKS.x01c`), implemented, awaiting art-direction review.* A and B are kept for comparison.
    - **User's verdict on A and B.** A is more comfortable and open, but its horizon is sometimes too pale (membranes vanish into it) and the ground carries large silvery reflective bands. B has better membrane transparency and beautiful local light round colonies, but its open ground goes nearly black and the vignette encloses it.
    - **C, chosen part by part rather than averaged.**
      - A's openness and aerial perspective, with a horizon less pale and a zenith between A's and B's.
      - B's blue-violet and silver mid-tones in the sky and land.
      - The ground's darks raised well above B's (`dormant` 0.62, ground ambient `#3B3769`) with local contrast kept.
      - The colony skin a little quieter (`light.tissue`), so colonies stay lit without the open ground looking dead.
      - B's membranes. No vignette. Exposure 0.92.
      - The air composited as a02p's (see below).
    - **The silvery bands were the water.** With the water mesh hidden they all but vanish. A's shallows mirrored its luminous horizon at `reflect` 0.9. Terrain crests add only small highlights, and the near-ground air plays no part. C gives the water a mid-tone sky (`skyHorizon #B7B0D8`) at `reflect` 0.6, which keeps some of its fluid quality.
    - **The pink arc (observation; not redesigned).** It is identified from the code; the walkthrough screenshot was not attached, so it was not matched visually.
      - Most likely it is AirWisps revealing a real need cue: a resident's need breathed into the air at once, then repeatedly at growing intervals (up to 7 calls), as rose puffs that drift downwind as a curved band and last minutes.
      - B amplifies it. With `airOver` off, the cue goes through M2's composite, which normalises its hue by luminance: the rose clips to magenta, opacity saturates almost at once, and the cue's mist becomes a diffuse pink haze. B's darker sky and fog, and exposure 0.82 (the air is not tone-mapped), make it stand out more.
      - C therefore keeps a02p's air compositing. The cue's own look belongs to E01.
      - To confirm: `?supportdebug` rings each need puff, and hiding the AirWisps quad with `uPart` 1 removes it.
    - **For the later B material study (recorded only):** the amber transmission (`SupportSubstrateFlow`, SUBSTRATE8; champagne `#E9C07E`, honey `#D99A3E`, deep `#A8581A`; premultiplied over, not tone-mapped) now reads especially bright and saturated against the revised environment.
    - **Evidence.** `docs/images/x01c-comparison.jpg`: A, B and C inside colony 8, in an open landscape, close to a membrane, and on open ground away from colonies (sim 100 s).
    - **Cost.** C's real-time walk through colony 8: frame median 9.1 ms, max 11.2 ms (dev).
    - **Not done.** No per-look light direction (not needed for C's result). The colony skin is tuned through its light only.
  - *2026-11-24: accepted for now by the user. `/habitat/x01c` is the visual baseline; x01a and x01b are kept for comparison.*

## Footage for the final video (standing convention, 2026-11-24)

Captured selectively at milestones, by the rules in `CLAUDE.md` (Footage for the final video). Assets and their README: `docs/presentation/final/media/`. At each milestone, recommend footage and report assets; the final video is not assembled yet.

- **Final video production (2026-12-01, implemented, awaiting review).** Media audit and production package in `docs/presentation/final/production/`: per-section folders of clones and 16:9 conversions (nothing overwritten), and `SHOTLIST.md`, which maps the shots to the 3:30 timeline (in/out, kind of time, quality, status), lists the gaps, and says what to replace after the Accreted Habitat decision. New baseline captures (rows in the media README):
  - the replicated overview and arrival flight, and the live page load;
  - an aerial drift;
  - colony 6's A (real time and ×4) and B, each with a `?cycledebug` or `?supportdebug` take at the same camera and seconds;
  - layer-peel and wireframe stills;
  - an air-only take (weak);
  - Explore's UI-driven parameter regeneration, clean and captioned from its change log.

  Section 06 (Accreted Habitat) stays replaceable. Open: Explore's panel on screen and the Atlas need the user's own screen recording; landmarks, the interactive visitor and the encounter are not captured.
  - *Supplement (2026-12-01, awaiting review):* targeted captures, in the shot list's Supplement section.
    - The four geometry generators in their studies, each regrown from new seeds in the page's worker, then shown in Clay and as wireframe (Study 28's parametric membranes, 28H's 04C′, 28K's G5, 28E's whorl member).
    - Eased passes round the actual 02 G5, 04C′ and whorl in b03final.
    - Colony 2 #2's dormancy (141.6 s) and waking (268.9 s) at ×6, with its stage logged during the capture.
    - The wind field's own arrows (`?debug=colonyair`).
    - Existing study stills for water-vein generation, sediment history and 02's history-aimed orientation.
    - Not captured: solver progression and G5 under a second history (each would need new development).
- **X01c, the accepted art direction (2026-11-24).** `x01c_experience_overview-arrival-flight_colony8_realtime.mp4`: the elevated overview and the Habitat's own arrival flight into the immersive view, with still handles before and after (20 s). `x01c_experience_walk-open-ground-into-colony8_realtime.mp4`: a 20 s walk from open ground into colony 8. Both real time.
- **A02's final material study (2026-11-24; a02v and a02s rejected).** The static board `compare_x01c-vs-a02v-vs-a02s_residue-material_five-views.jpg`; the clean source clips `a02v_experience_…` and `a02s_experience_residue-accumulate-uptake_colony6_timelapse8x.mp4`; and their labelled comparison `compare_a02v-vs-a02s_residue-accumulate-uptake_colony6_timelapse8x.mp4`.
- **A02's final refinement (2026-11-24, accepted).** The comparison image `docs/images/a02-final-refinement.jpg`, and the clean replacement clip `a02f_experience_residue-deposition-accumulation-uptake_colony6_speed4x.mp4` (4×), which supersedes the older A02 clip (kept).
- **E01 iteration 1 (2026-11-24, awaiting review).** The comparison image `docs/images/e01-iridescent-atmosphere.jpg` and one technical comparison clip, `compare_a02f-vs-e01_release-cue-in-the-medium_colony8_realtime.mp4` (real time). Polished footage waits for the accepted version.
- **E01 iteration 5 (2026-11-25, awaiting review).** The board `docs/images/e01-iteration5-refinement.jpg` and the comparison clip `compare_e01d-vs-e01e_cue-folds-walk-in_release-and-need_realtime.mp4` (walks into a release and a need, e01d above e01e; real time, frame-stepped). Not presentation footage.
- **E01 iteration 6 (2026-11-25, awaiting review).** The board `docs/images/e01-iteration6-suspended.jpg`, the comparison clip `compare_e01e-vs-e01f_suspended-folds_walk-in_release-and-need_realtime.mp4`, and the isolated optical field kept as candidate study and final-video material (enhanced diagnostic views, marked in the media README): `technical_e01f_isolated-optical-field_need-walk-in_realtime.mp4` and stills.
- **E01 part 2 (2026-11-26, awaiting review).** Three diagnostic clips, frame-stepped with a state strip (not presentation footage): `compare_e01g-vs-e01r_release-A-perceive-commit-release_colony6_speed3x.mp4`, `compare_e01g-vs-e01r_need-B-hear-give-receive_colony6_speed2.5x.mp4` and `technical_e01r_perceives-without-acting-and-visitor_colony6_realtime.mp4`; the board `docs/images/e01-part2-perception-response.jpg`. Recommended once accepted: clean real-time standing views at about 3 m of colony 6's #2 perceiving and committing (world about 44 → 100 s) and hearing and giving (about 132 → 145 s), and #3 receiving (about 168 → 180 s), with handles.
- **E01 part 2 refined (2026-11-26, awaiting review).** One continuous comparison, `compare_e01g-vs-e01s_perception-in-the-membrane_release-walk-in_colony6_realtime.mp4` (1×, frame-stepped, with a state strip; not presentation footage), and the board `docs/images/e01-part2-refined.jpg` (the deformation diagnosis, and e01s's release, need and continuous take). If accepted, clean footage: colony 6 #2 at about 2–3 m from 44 to 80 s (its sheen as the release reaches it, its bow and its release), real time, with handles.
- **B01/B02 first study (2026-11-26, awaiting review).** One diagnostic comparison, `compare_e01t-vs-b01_nacre-transmission_colony6_speed2x.mp4` (2×, frame-stepped, with a state strip; not presentation footage), and the board `docs/images/b01-nacre-first-study.jpg`. Clean footage of the whole ecological sequence waits for B01/B02's acceptance.
- **B01/B02 revised (2026-11-26, b01b rejected).** The matched board `docs/images/b01b-champagne-filament-board.jpg` (e01t, b01, b01b) and one diagnostic clip, `compare_e01t-vs-b01b_champagne-filament_approach-and-pass_colony6_realtime.mp4` (1×, frame-stepped, with a state strip; not presentation footage).
- **B01 optical exploration (2026-11-26, reviewed).** The matched board `docs/images/b01-optical-materials-board.jpg` (e01t and the three candidates) and one review preview, `compare_e01t-vs-b01c-b01d-b01e_optical-materials_approach-to-hub_colony6_realtime.mp4` (1×, frame-stepped, 2 × 2, labelled; not presentation footage). Clean footage waits for B01's choice.
- **B02 clean presentation footage (2026-11-28, B02 closed).** Both clips are canvas only, the real simulation, real time, fixed views, with handles before and after:
  - `b02f_experience_receiving-assimilation-waking-giving_colony1-resident2_realtime.mp4`: colony 1 #2 from about 1.6 m, world 116 → 161 s; asleep, three gifts, fullness, waking at 0.55, giving on.
  - `b02f_experience_gift-uptake-fullness-partial-recovery_colony6_realtime.mp4`: colony 6 from walking distance, 136 → 190 s; #2's gift through the hub into dormant #3, its fullness and its partial recovery.
- **B02f (2026-11-28, accepted).** Standalone real-time review clips, canvas only, not final footage:
  - `b02f_experience_fullness-review_colony1-resident2_realtime.mp4` (117 → 159 s);
  - `b02f_experience_fullness-review_colony6-resident3_realtime.mp4` (164 → 190 s, walking distance).

  The board `docs/images/b02f-fullness-strips.jpg` (b02d above b02f). The final B02 footage is above.
- **B02e (2026-11-28, the final B02 refinement, for review).**
  - The board `docs/images/b02e-tissue-tension-overlay.jpg` (outlines of b02d and b02e on the same frames).
  - Two continuous comparisons, frame-stepped, side by side and labelled, not presentation footage: `compare_b02d-vs-b02e_tissue-tension_colony1-resident2_realtime.mp4` and `compare_b02d-vs-b02e_tissue-tension_colony6_realtime.mp4`.
  - Final B02 presentation footage follows the review.
- **B02d (2026-11-28, for the final B02 review).**
  - The 1:1 board `docs/images/b02d-assimilation-compare.jpg` (b02b, b02c, b02d).
  - Two continuous comparisons, frame-stepped, side by side and labelled, not presentation footage: `compare_b02b-vs-b02d_natural-permeation_colony1-resident2_realtime.mp4` and `compare_b02b-vs-b02d_natural-permeation_colony6_realtime.mp4`.
  - Clean presentation footage of B02 follows its acceptance.
- **B02c (2026-11-27, for the final B02 review).**
  - The diagnosis `docs/images/b02c-halo-diagnosis.jpg`.
  - Two continuous comparisons, frame-stepped, side by side and labelled, not presentation footage: `compare_b02b-vs-b02c_diffusion-convergence_colony1-resident2_realtime.mp4` and `compare_b02b-vs-b02c_diffusion-convergence_colony6_realtime.mp4`.
  - Clean presentation footage of B02 follows its acceptance.
- **B02b (2026-11-27, awaiting design review).**
  - The board `docs/images/b02b-optical-bloom-review.jpg` (b02 above b02b, two sequences, six moments each).
  - Two comparisons, frame-stepped, side by side and labelled, not presentation footage: `compare_b02-vs-b02b_optical-bloom_colony1-resident2_realtime.mp4` and `compare_b02-vs-b02b_optical-bloom_colony6_realtime.mp4`.
  - One continuous real-time review clip, canvas only: `b02b_experience_lifecycle-review_colony1-resident2_realtime.mp4` (a prototype under review, not final footage).
- **B02 prototype (2026-11-27, awaiting design review).** The board `docs/images/b02-implementation-review-b01i-vs-b02.jpg` (b01i above b02, three sequences, six moments each) and three diagnostic clips, frame-stepped, canvas above and a state strip below (the simulation's fill, thresholds and events against the drawn tension, uprightness and B's matter); not presentation footage:
  - `technical_b02_asleep-receive-recover-wake-give_colony1-resident2_realtime.mp4` (world 117 → 159 s);
  - `technical_b02_gift-uptake-partial-recovery_colony6_realtime.mp4` (137 → 183 s);
  - `technical_b02_donor-depletion-and-accumulation_colony6_speed8x.mp4` (135 → 431 s, 8× accelerated).

  If accepted, the clean footage would be colony 1 #2's whole chain (about 117 → 160 s, real time, close) and colony 6's gift into #3 (about 137 → 183 s, walking distance). It is not recorded before review.
- **B01 clean presentation footage (2026-11-27, B01 closed).** `b01i_experience_transmission-walk-in_colony6_realtime.mp4` (a walk-in from about 7 m, world 136 → 178 s) and `b01i_experience_transmission-close-pass_colony6_realtime.mp4` (following the matter at about 1.9 m, world 139 → 177 s). Both are canvas only, the real simulation, real time, from departure to dissolution with handles before and after.
- **B01 F″ (2026-11-27, accepted).** The board `docs/images/b01i-f-refined-compare.jpg` (F′ and F″) and one preview, `compare_b01h-vs-b01i_scale-and-highlights_approach-to-hub_colony6_realtime.mp4` (1×, frame-stepped, two side by side, labelled; not presentation footage). Clean presentation footage of the transmission follows B01's acceptance: a walk-in at walking distance and a close pass, departure to dissolution.
- **B01 F′ (2026-11-27, accepted as the provisional baseline).** The board `docs/images/b01h-f-corrected-compare.jpg` (F and F′) and one preview, `compare_b01f-vs-b01h_inclusions-and-highlights_approach-to-hub_colony6_realtime.mp4` (1×, frame-stepped, two side by side, labelled; not presentation footage).
- **B01 final synthesis (2026-11-27, b01g rejected).** The matched board `docs/images/b01g-opalescent-mineral-flow-compare.jpg` (A, F, G) and one matched-motion preview, `compare_b01c-vs-b01f-vs-b01g_opalescent-mineral-flow_approach-to-hub_colony6_realtime.mp4` (1×, frame-stepped, three side by side, labelled; not presentation footage).
- **B01 final candidate (2026-11-26, reviewed).** The concise board `docs/images/b01f-mineral-iridescence-compare.jpg` (A, F, C) and one matched-motion preview, `compare_b01c-vs-b01f-vs-b01e_mineral-iridescence_approach-to-hub_colony6_realtime.mp4` (1×, frame-stepped, three side by side, labelled; not presentation footage). Once B01 is closed, the transmission's clean footage is one walk-in at walking distance and one close pass in the chosen material.
- **Recommended at the next milestone (E01 accepted):** a clean real-time walk through the medium from open ground into a colony at the visitor's own height, and one genuine need cue and one release cue from a standing place, with handles before and after.
- **Recommended at the earlier milestone (done 2026-11-24).** Once A02's material is accepted (a02f, or x01c's residue): its accumulation-to-uptake clip replaces `compare_e03-vs-a02_shared-residue-accumulate-uptake_colony6_timelapse8x.mp4`, and a short real-time walk across colony 6's landing ground while matter lies there.

## Recommended order / dependency (flexible)

`G01 → A01 (+ E02) → A02 → E01 → B01/B02 → E03/B03 → S01 when its conceptual goal is chosen → Q01 as ongoing acceptance`

*Revised 2026-11-24 (user):* X01 is brought forward. Many of A02's local material problems trace to the Habitat's overall environment: lighting, tonal hierarchy, terrain shading, transparency and how materials relate. So the art direction is set first, then the ecological elements return.

`G01 → A01 → X01 (art direction, now) → A02 (visual design, infrastructure kept) → E01 → B01/B02 → death trace → E03/B03 → S01 → Q01 ongoing`

*Progress 2026-11-25:* X01 and A02 accepted for now (`/habitat/a02f` is the cumulative baseline). E01's atmospheric visual part is closed (e01f provisionally accepted as the cumulative atmospheric baseline; e01g its final along-the-wind refinement). E01 accepted 2026-11-26 (e01s, closed with the morphology cleanup e01t, the cumulative baseline); B01/B02 audited; b01 (liquid nacre) and b01b (champagne filament) rejected; three optical materials reviewed (A b01c strongest readability); A and F reviewed in the Habitat (A oily and heavy, F hole-like inclusions and too little colour); the final synthesis b01g rejected (a blurry streak, b01b's problem again); F′ (`/habitat/b01h`, F with its holes and overexposure corrected) accepted as the provisional baseline. Its final refinement F″ (`/habitat/b01i`) was accepted 2026-11-27, closing B01, and its clean footage was captured. SND01's two candidates were rejected and SND01 is suspended. B02 (2026-11-27): reviewed, the proposal approved with refinements, and implemented as `/habitat/b02`. Its logic was accepted and its choreography found too understated; it was refined as `/habitat/b02b` (an optical bloom, the departure fixed), broadly accepted as the direction. B02c fixed the receiver's polygonal halo at its A02 source (accepted 2026-11-28), but its moving layers read as stripes. B02d (b02b's natural membrane, permeation, b02c's ground) accepted 2026-11-28. B02e (restoration of tissue tension) proved too subtle; B02f (`/habitat/b02f`: a moment of fullness after nourishment) was accepted 2026-11-28, and B02 closed with it as the cumulative baseline, after a coverage audit (two fixes) and with its clean footage. B03's audit and design proposal (docs/49) await review.

### Suggested first discussion: G01

A needs to stay visually distinguished from permanent air; B needs to stay visually distinguished from ground texture and Bridgework. The **shared ground after arrival** should be one materially plausible substrate; the visual can show different arrival histories without inventing two incompatible pools.

### Per-item work template for future chats

**Intent:** What ecological fact must be perceivable?  
**Keep invariant:** Which source-of-truth fields, ledgers, routes, timing, state changes remain unchanged?  
**Creative freedom:** Let Claude Code choose good shader/geometry/particle structures rather than mandate noise constants.  
**Evidence:** One user-scale 2–4 m view + one 0.8–1.5 m macro + one wide context view + a short event clip; same seed/event and a prior baseline.  
**Review:** Ask user to accept/reject; keep old variant; no implicit commit/deploy.  
**Documentation:** A brief paragraph of true changes and known limitations is enough; heavyweight repeated tests only when simulation rules change.
