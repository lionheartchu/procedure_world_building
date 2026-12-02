# 43 · The cross-life material cycle (A)

*A resident releases matter; films carry it on the air; it settles into the ground; there it is taken up by a
resident, or rests until a new resident forms from it, or stays. Most of this already existed. This study checks it
end to end, makes it possible again for something to form from what the air brings, and adds the first inheritance:
a new resident leans the way the matter it forms from came.*

> **Status, 20 November 2026: prototype, for review.** Local; not committed or deployed. M5A (`/habitat/m5a`) is M5M4
> with inheritance and the forming threshold below; M5A2 (`/habitat/m5a2`) is M5A with its residents' body language
> redrawn (§4b). M5M4 and the earlier spaces are unchanged.

| | |
|---|---|
| **M5A** | `/habitat/m5a`. `?inherit=0`: the same world without inheritance (the same seed). `?cycledebug`: the cycle drawn and listed. `?at=N` begins N s after arrival |
| **Code** | `lib/lifecycle.js`: `INHERIT`, `START`; `Lifecycle` `inheritedLean`, `forgetWay`, the `travel` grids, and `settle`, `takeUp`, `form`. `Habitat.jsx`: `buildLifecycles` (`inherit`, `start`), `CycleDebug` (the arrows) |
| **References** | `docs/references/A1-Computational Loop.png` (the loop), `A2-Visualization Grammar.png` (its look) |

## 1 · The cycle as it is in the code

What A1 asks for was mostly there already (Studies 10, 40, 41). Read again for this study:

| Step | Carrier and rule | Where |
|---|---|---|
| **Release** | Only from plenty: its hold over, its body at least 0.7 of its need. It gives what it holds above its reserve (0.6 of its need), as thin films of about 0.012 each, then stands again. | `liveStates`, `release`; EXCHANGE |
| **Dormancy** | A different state. Below 0.4 of its need a resident lies low, spending less and reaching further; it wakes at 0.55. | DORMANCY |
| **Death** | A third state. Only below 0.12 does it end, as a contour holding what is left. | `endNow` |
| **Drift** | A film is matter in flight, carried by the same air field as everything else. A lighter film holds its height longer. | `carry` |
| **Deposit** | Where it comes down, its matter joins a 128² residual grid, kept by source. It settles for a moment by the sediment rule and then stays: no decay. | `settle`, `consolidate`, `bySource` |
| **Use** | A standing or dormant resident takes up what lies within its reach, never what it gave itself. A neighbouring colony's residue is taken as an import. | `takeUp` |
| **Forming** | Only where enough lies within 0.6 m, has rested 22 s, on ground the membrane rules accept, with room (at most 4 standing). Otherwise nothing forms, and the matter waits or is taken up. | `lookAt`, `form` |
| **Ledger** | Bodies, films in flight, residue and contours, plus what left. Matter only moves between them. | `ledger` |

A1 says "a resident enters decline / dormancy and sheds material". The rules here are the ecology's own: a resident
releases only from plenty, a dormant one releases nothing and may wake, and releasing is not dying.

Marine Snow (DriftSnow) only draws the films. It reads them and writes nothing: no matter is made or counted twice.

**What was missing.**
- *Inheritance.* A new resident took its place and lean from how the residue lies now. All its other traits were
  copied from the colony's first resident. Nothing came from the history of its matter.
- *Forming had stopped.* Since Study 41, films are thin (about 0.012) and spread over a few metres. Within any
  colony's reach, the most any place gathered was 0.035–0.09, under the threshold of 0.1. With that threshold (M5M4's)
  nothing formed in 400 s after arrival: the cycle closed at uptake.

## 2 · What M5A adds

**Inheritance: the way its matter came** (`inherit`, INHERIT).
- When a film settles, its matter keeps the way the air took it: from where its resident let it go to where it came
  down. Each cell sums those ways, weighted by matter (`travel`).
- When a cell's matter is taken up (or seeps into the tissue), its ways go with it, in proportion.
- Matter that came by no air (spending, support through the ground, a weathering contour) brings no way.
- When a resident forms, the ways within its footprint are summed. How much they agree (`coherence`, 1 when all came
  one way) turns its lean from the deposit's toward that way, by 0.85 at most. Below 0.2 agreement the lean is the
  deposit's, as before.
- It is read once, at forming. Nothing is made or moved.

**Forming from thinner deposits** (`start`, START = 0.05, was 0.1). That is about one release's films come down
together, as 0.1 was about one film when a resident shed most of its body as four. Everything else about forming
is unchanged: 22 s of rest, suitable ground, room.

## 3 · What was measured

Short runs only, stepped on the simulation's own clock (400 s after arrival; the world runs about 800 s before it).

**Matter is conserved.**
- Over the 13 colonies the world total stays 9.47342. The difference is about 1e-6, the precision of the Float32 grids.
- Each colony's total equals its start plus what it imported and received.
- Exported equals imported, and given equals received plus what is in transit.

**Forming happens again, conditionally.** With START there were 7 new residents up to 400 s after arrival: 6 before
arrival and 1 after it (colony 6, at 106 s). With the old threshold there were 2, both long before arrival.

**Same seed, with history and without** (`?inherit=0`). The same 7 residents form at the same places and times; only
their lean differs:

| new resident | lean without history | the way its matter came (agreement) | lean with history |
|---|---|---|---|
| colony 0 #2 (−804 s) | −39° | −117° (1.00) | −107° |
| colony 1 #4 (−320 s) | −97° | −121° (0.97) | −117° |
| colony 3 #3 (−175 s) | −109° | −68° (0.99) | −74° |
| colony 3 #4 (−149 s) | −109° | −56° (0.95) | −65° |
| colony 4 #4 (−261 s) | −129° | −19° (1.00) | −29° |
| colony 5 #3 (−36 s) | −32° | 8° (0.99) | 2° |
| colony 6 #3 (106 s) | 136° | 11° (1.00) | 21° |

The difference then carries on: a resident's lean moves where its films leave. By 400 s, B's record differs too:
87 gifts and 4 wakings without history, 79 and 2 with it.

![The same newborn, colony 0 #2, at 12 s, without and with history](images/43-inherit-same-seed.jpg)

![The same newborn, nearer](images/43-inherit-zoom.jpg)

**One path, end to end** (colony 6, M5A).
1. **Release.** Resident #1 (need 0.29) was full after its hold. From 34 s it let its surplus go: films of 0.0115
   each, from 37 to 48 s. At 62 s it stood again.
2. **Drift.** The films were in the air 22–30 s and travelled 2.4–3.1 m east (11°).
3. **Deposit.** They came down from 59 to 84 s at (21.4–21.9, −13.3 to −13.45), building up as the air brought them.
   `wait` records it at 0.061, then 0.078.
4. **Forming.** At 106 s, after 22 s of rest, #3 formed there from 0.070 of #1's matter. Its matter came 11° and
   agreed fully, so it leans 21°; from the deposit alone it would have leaned 136°.
5. **Use.**
   - #3 took up 0.118 of #1's residue, which includes #1's own spending around its foot, and 0.008 of #2's.
   - At 132 s it stood at about a third of its need. It went dormant at once and called (B).
   - Its support came through the ground from #1, among others (gifts at 189, 237, 280 and 323 s), 0.072 in all.
   - At 340 s, #1 was low itself, and it lay dormant at 390 s.
6. **What stays.** 0.023 of #1's matter is still in the ground; nobody has taken it up.

![colony 6 from a visitor's height: #1 releasing, the films drifting east, the deposit, #3 forming](images/43-path-colony6.jpg)

![?cycledebug at 110 s: #1's films (amber), where they settled (orange), #3 forming (green ring); the way its matter came (blue), the deposit's lean (grey) and its lean (green); the panel lists the same events and the colony's ledger](images/43-cycle-debug.jpg)

## 4 · Not done, and problems seen

- **Newborns are mostly half-formed.** A place with 0.05–0.1 starts a resident whose need is at least 0.36. Most
  stand at a third of it, go dormant at once and depend on support (B). At 400 s there were 18 dormant residents in
  M5A against 8 with the old threshold (M5M4's), with the same matter shared among more of them.
- **The history nearly always decides.** A deposit's matter almost always came one way (agreement 0.95–1.0), so a
  new resident's lean is about 85% the way its matter came. The turn was up to 115°. A weaker or conditional share
  is a choice still to make.
- **Only the lean is inherited.** Its place already followed the deposit. Inheriting its base, or traits from the
  residents whose matter it is made of (`bySource` holds them), is not done.
- **Deposition looks wrong.** A concentrated deposit is drawn as a bright, hard-edged white oval: the residue film
  saturates at 0.006 a cell. A2's deposition is diffuse and absorbed into the ground. Unchanged here.
- **The look of A2 is not done.** Not done:
  - Marine Snow as residual tissue in suspension, keeping something of its membrane;
  - a little colour in the wind at all times;
  - anything shown at a forming.
- No long runs were made.

## 4b · M5A2: a release drawn as what it is

In M5A, a healthy resident giving its surplus lay almost flat and then rose again: it read as death and
resurrection, though it keeps its reserve throughout. That posture dates from Study 10, when a release shed most of
a resident's body before it ended. M5A2 (`/habitat/m5a2`) changes only the drawing (LifecycleLayer `bow`,
`releaseBow`). The simulation is M5A's in every step: states, thresholds, timing, matter, `respond`, A and B.
Colony 8's two residents have the same stages and fills at the same seconds in both.

| State | M5A | M5A2 |
|---|---|---|
| Holding | upright, breathing | as before |
| Releasing | lies down from the foot, to almost flat | bows: the foot stays nearly upright and the upper part curls over, further the larger the share of its need it gives, and further as its films leave (POSTURE.bow, from `shedTotal` and the films still to go) |
| After a release | rises from flat, through the dormant curl | relaxes from its bow straight to its standing posture, as the simulation's recline eases |
| Dormant | a mild curl | lower and more folded than any release (POSTURE.dome) |
| Ended | lies flat, a fading contour | as before |

**Limitation.** Where a film leaves is still set by the simulation's recline: low, and further out late in a release.
In M5A2 the last films start a little below the bowed crest. Moving that point would move the matter, which the
brief excluded.

![Colony 8, residents #1 and #2, and a dormant resident; M5A above, M5A2 below, at the same seconds](images/44-release-bow.jpg)

## 5 · Media

In `docs/presentation/final/media/`:
- `m5a_experience_release-drift-deposit-newborn_colony6_speed4x.mp4`: the path above from a visitor's height, world
  30 → 134 s at 4×.
- `technical_m5a_cycledebug_release-deposit-newborn-inherited-lean_colony6_speed4x.mp4`: the same with `?cycledebug`,
  from above, world 30 → 110 s. The panel is not in the video; it is in the still above.
