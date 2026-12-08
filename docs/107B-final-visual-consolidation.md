# 107B. Final visual consolidation before submission (C06)

> **Status: checkpointed (2026-12-07).**
> - **Review:** its atmospheres were judged too similar: Emergence lacks richness, Flourishing is almost Neutral, and
>   Quiet's darks lack variation; Afterglow remains the strongest. The atmospheres continue in Study 107C.
> - **Tissue:** Study 107's form stays the default.
> - Study 107 was checkpointed first (`7ccecbc`) as the integrated ecological research endpoint; FREEZE-B is complete.
> - **Scope:** no new simulation, sweep or ecological redesign. The observer and its actual readings are unchanged.
> - **Route:** `/habitat/ahab12?eco=1`, as before.
> - **Staging a condition:** `&atmo=EM|FL|AG|QU`.
> - **New in the console:** `__ecoAtmosphere.stage({ EM: 0.62, FL: 0.38 })` stages a mixture at given weights, for
>   review only.

## Atmospheres

The Habitat as drawn (Glacial Violet) stays the world's ordinary condition. The ecological atmospheres appear only
as the observer reads the world's actual history, and they come and go gradually.

![The five appearances, staged at full strength from one camera (top: Study 107B; bottom: Study 107)](images/c06-s107b-atmospheres.jpg)

| Condition | What changed |
|---|---|
| **Neutral** | Unchanged |
| **Afterglow** | Unchanged: Study 107's preset, verified identical in code |
| **Emergence** | Refined: a pearl horizon under a deeper silver-blue upper sky, muted cyan in the water, a silver-blue distance. Exposure brought back to the Habitat's own (1.12 → 0.98), so the ground keeps its material depth and the world no longer reads washed out |
| **Flourishing** | Reinterpreted: no longer a saturated violet ("stage lighting"). It is the Habitat as drawn, fuller: its own violet family with more optical depth (denser air and mist), a warm pearl-lavender horizon and glow, a warmer key light, and a deeper ground light so lit surfaces separate from the darker ground. Deliberately close to Neutral: abundance, not neon |
| **Quiet** | Refined: indigo upper sky, slate-blue middle, a silver-lilac horizon, a muted-violet sky light over a deep indigo ground. The distance is a slate haze lighter than the near ground, so near and far dark tones separate, and a few stars remain |

**At the strengths the observer actually read.** In the recorded 48 h only emergence, flourishing and afterglow
occur. Quiet and sustained decline never did, and they are not claimed.

![The observer's actual weights, replayed on one scene](images/c06-s107b-atmospheres-real.jpg)

**How these were made.** The two mixtures are the weights the observer read at 14:30 and 21:30 of the 48 h run,
applied to the scene at 1 min. They show the atmosphere at its real strength, not those moments' worlds; nothing was
fast-forwarded for this pass.

## The gathering tissue: one attempt, not adopted

**What was tried** (`ORGS.lobedEco107B`, mode `107B`), on the recorded episodes of colonies 9 and 11 at their
mature moments:
- the trunk as a broad attachment band (lamina half-width 0.26 m against 0.03 m), as the architecture's dense
  attachments are;
- neighbouring laminae merged into larger surfaces (blend 0.42 against 0.2);
- the veins that are not its structure as quieter tubes (0.35 of their radius) and a lighter canal membrane.

Nothing implies transport: the veins remain a drawing of the gathering, not channels.

![Study 107's tissue and the 107B attempt: colonies 9 and 11, clay and native film](images/c06-s107b-tissue.jpg)

**Result.**
- In clay, colony 9's attachment now merges into its body rather than leaving the arch's foot as a stalk.
- In the native film the difference is slight, and colony 11's long extension, the most visible stalk, is unchanged:
  it is a collecting lobe, and the attachment band does not touch it.

It is not clearly better, so **Study 107's form stays the default**. The attempt is kept only as a switchable
comparison (`__anatomy.world.mode('107B')`). There is no motion preview.

## Experience checks

- **An ordinary visit works.** The page was loaded the way a visitor's is: the capture tool did not set its own
  `window.__lives`. The anatomy found the Habitat's 13 lifecycles; tissues were drawn at four colonies by 11 min; the
  observer, C2 and the live atmosphere (neutral then, during the arrival) were all running.
- **Transitions are continuous.**
  - No world weight changes by more than 0.019 in a simulated minute over the 48 h run (emergence at most 0.0185,
    flourishing 0.0131, afterglow 0.0137).
  - The drawn atmosphere eases toward those weights over 20 s, so even at `?speed=60` there is no step.
- **Arriving mid-episode:** the tissue grows toward its whole episode's field (Study 107's fix), seen in the
  second-recovery clip, which arrives at 30:14.
- **ahab9 and approved routes are unchanged.** `/habitat/ahab9?eco=1` was loaded with the flag present. There is no
  observer, ecological atmosphere, tissue or C2; the sky's stars are 0, its mid colour `9b94cf` and exposure 0.92, as
  drawn.
  - **Shared code is inert unless asked:** the sky's stars default to 0, the basin mist's scale to 1, and the sheet
    solver's ceiling to none.
  - The approved release lives on its own branch, untouched.
- **Lint and build pass.**

## Remaining limitations (for the submission's documentation)

- The tissue is calmer than Study 106's, but not Study 103's bell. Colony 9's leans ribbon-like and colony 11 keeps
  one prominent extension.
- Flourishing is intentionally subtle.
- Quiet and sustained decline appear only staged.
- One seed; recurrence local (one colony recovering twice in 48 h); usable matter slowly declining.
