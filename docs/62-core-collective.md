# 62. C01 collective morphology: the body made by its own accumulation

*2026-11-30 · a SPECULATIVE study, after the review of doc 61. Not accepted; C01 stays open. **c01accr remains the working visual baseline** (unchanged route; c01vol and c01volh kept as research).*

**Routes.** All new. c01accr, c01accrh, c01vol, c01volh and c01grow build identically (checked).
- `/habitat/c01col`: the candidate. c01accr's courses, accumulation field and generations, with the construction hierarchy reversed.
- `/habitat/c01colh`, `/habitat/c01colh1800`: the same rules, maturity from the pre-arrival record (900 s, 1800 s). An investigation, not a candidate.

**Code.** All opt-in; earlier routes untouched.
- `lib/armatureGrown.js`:
  - `collective`: bodies of intermediate sheets, and clear extensions where a course leaves a body;
  - per generation: `align` (grows along its host, so along the flow), `cover` (only between layers of the body), `minH`.
- Configuration in `lib/habitat.js`.

## 1. The assumption, inspected

![Who makes the outline](images/c01col-hierarchy.jpg)

- **c01accr.** Its primaries alone already draw the whole outline (left), and the generations fill it. Each course is one sheet 12–21 m long passing over the mature crown, with large curl-under layers (1.6–2.6 m) and a second skin.
- **Why c01acc reads richer despite its coarse units.**
  - About 1,100 small fans, at every depth and orientation. Each is a separate rim and facet, so light and edge vary everywhere.
  - Its milky film is a mid-tone, deeper than the sky, so where its fans overlap it gets denser: the mass shades like a volume. Its outline is the distribution's, porous.
- **Why c01accr's sheets read as paper or fabric.**
  - Its primaries are drawn with the residents' bloom film unchanged (gain 1.5, the palest tint), made for 1–2 m forms. Over 3 m × 15 m it is one even, bright surface.
  - The film adds light where layers overlap, so the overlaps go paler rather than denser.

## 2. Construction: the hierarchy reversed

1. **Bodies.** Where a course is mature (≥ 0.85) and aloft, it is not one sheet but intermediate sheets, about 4.5–6.5 m long and 2–3 m wide.
   - Each grows out of the one before it, offset in depth, so neighbours overlap and continue one another.
   - How each lies across the course turns slowly along it, so neighbours are related, and each has its own buckle and free end.
   - Two strands on the two main courses (W, M), at different depths; W's second strand rises 0.5 m where it is most mature.
   - Where mature, a sheet's margin rolls under (a quarter of them).

   The four courses' bodies cross in the crown: its outline is theirs.
2. **Extensions.** Where a course leaves its body (its young reaches; down to the south-east land), one broad, clear sheet goes on, grown as c01accr's primaries were (with shorter curl-under layers).
   - It emerges from inside the body: narrow, held there, 3.5 m deep.
   - It is clear (alpha ×0.6); the body is deeper in tint.
3. **Generations.** Grown along their host (`align`), only between layers of the body (`cover`), never below 2.5 m: what accumulates is held inside the formation and seen through its clearer layers.

| | Body | Extensions | Secondary | Fine |
|---|---|---|---|---|
| c01col | 12 sheets + 4 rolls | 6 (6 curl-under layers) | 45 | 170 |
| c01accr | (4 primaries, 8 layers, 4 skins, 6 bridges) | — | 95 | 320 |

## 3. Iterations (judged on renders)

![Passes](images/c01col-passes.jpg)

| Pass | What changed | What it read as |
|---|---|---|
| 1 | 55 intermediate sheets along every course | A heap; a floral cluster beneath (the generations the same size as the sheets) |
| 3 | Larger sheets; generations along the flow | A stream; still a petal foam beneath |
| 4 | A lifted second layer; generations only between layers | A tower |
| 5–7 | Orientation related along the course; fewer, larger pieces | Scarves; a spike |
| 8 | Broad plates | Legible plates, still a heap |
| 9 | Body only at the crown; c01accr-like extensions | A cabbage (random lifts and turns) |
| 10 | The crown ordered by its crossing courses, no random lift | Calm, layered, one entity |
| 11–15 | A modest raised strand; clearer extensions; fewer rolls; deeper transitions; shorter curl-unders | Final |

**Lessons:**
- Many intermediate sheets of one size read as scarves or a heap. The forms need a size hierarchy, and an order from the courses.
- Lifting layers for height makes towers or drums.
- Generations hanging beneath read as flowers; held between layers, they read as the formation's density.

## 4. Review

![c01acc | c01accr | c01col](images/c01col-compare.jpg)

**Clips** (`presentation/final/media/`, the same walk path as c01acc, c01accr and c01vol):
- `c01col_experience_beneath-collective-morphology_realtime`
- `c01col_compare_c01accr-same-walk_realtime`

![The same walk](images/c01col-walk-frames.jpg)

**Better than c01accr:**
- The crown's outline and volume are made by its accumulated sheets (§1 board); the broad sheets emerge from it rather than covering it.
- From beneath, broad surfaces cross overhead at staggered depths, converging into a denser middle, with open intervals: closer to references 02 and 03.
- More open and less pale; the residents read more clearly.
- Lighter: 83k vertices live against 136k; 16.4 / 17.3 ms (median / 90th percentile) against 16.6 / 24.9.

**Weak (honest):**
- **Vertical differentiation is no better than c01accr's** (crown about 5.3 m). Every way of lifting tried made a tower, a drum or a cabbage; the raised strand kept is modest.
- **Less abundant than c01accr up close.** Calmer, it can read as layered chiffon rather than developed tissue; the fine accumulation is quieter.
- **The south-east arch can read as a curtain** when you walk beneath it (frames at 18–23 s).
- **The material hierarchy is modest:** clear extensions, a deeper body. No other change to the film.

## 5. History (`c01colh`): an investigation

| Category | In c01colh |
|---|---|
| Authored | The courses; the thresholds |
| Simulation data (read only) | Every film settled before arrival: where, how much, how long it has lain |
| Procedural interpretation | Maturity by how long matter has lain against a fixed calibration (as c01volh); each course splits into separate bodies where it is mature, and clear extensions between and beyond them; fixed opportunities for each later generation |
| Extrapolation | ×4, declared |
| Material accounting | None. Read only |

![The same rules, two records](images/c01col-history-plan.png)

**The record gives two bodies**, by colonies 4 and 5 and over colony 7's south-east fan, joined by clear sheets, with the middle open. A longer history develops further:

| Declared extrapolation | 900 s | 1800 s |
|---|---|---|
| ×4 (the routes) | 10 body sheets, 4 extensions | 15 body sheets, 5 extensions |
| ×2 | 3 (one small body) | 10 (two bodies) |

![c01col | c01colh | c01colh1800](images/c01col-histories.jpg)

**Visually unresolved:**
- From beneath by colony 7, the east body hangs as vertical sheets.
- Little accumulates between layers (about 20 + 20), because the bodies are thinner.

## 6. Checked

- **Headless:** no film below 1.2 m within 0.7 m of a foot, none low over a join; nothing non-finite.
- **Lint:** `armatureGrown.js`, `habitat.js` clean. **Production build** passes.
- **Build at load:** 1.6 s headless, 3.1 s live in development, on the main thread (c01accr 4.6 s). It must still be precomputed or moved to a worker before integration.
