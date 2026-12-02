# 40 · Lifecycle states: active, declining, dormant, waking

*The residents' lives made observable as continuous states driven by the matter each holds: a resident that finds
less than it spends declines and goes dormant; one that finds matter again wakes; one that runs out ends. Dormancy
is a state of the simulation, entered and left by what the body holds, not a renamed death or a timed animation.*

> **Status, 19 November 2026: prototype, for review.** Local; not committed or deployed. An isolated study: M5R2
> and M5R2S are unchanged (the rules and the drawing are opt-in). No cross-colony matter, no Core.

| | |
|---|---|
| **M5L** | `/habitat/m5l`: M5R2S (its air, cue and film languages, Study 39b) with the lifecycle states. The visitor arrives at colony 8, which in its first three minutes lets its films go, rests, grows a new resident and wakes one |
| **Compare** | `/habitat/m5r2` and `/habitat/m5r2s`, the same world and seconds. `?at=N` begins N s after arrival |
| **Code** | `DORMANCY`, `Lifecycle.liveStates`, `layShed`, `reachOf` and the `dormancy` option (`lib/lifecycle.js`); `LIFE_STATES`, `POSTURE.rest` and the `states` option (`components/LifecycleLayer.jsx`); `SPACES.m5l` |

## 1 · What a resident is now (audit)

`lib/lifecycle.js`, as M5R2 runs it:

- **Stages, one way:** forming (26 s) → holding (80–140 s, seeded) → receding (20 s) → releasing (28 s, four films
  carrying 60% of its body) → ended (a contour holding the rest). Every life ends at its hold's end.
- **What it holds:** `need` (0.6 × its height), `body` (the matter it holds), `taken` (all it has taken up),
  `unfold` (`taken / need`: how far its sheet stands), `recline` (how far it lies). It takes up matter only while
  `taken < need`, from 0.6 m around its foot. Nothing it holds is ever spent.
- **Measured, M5R2 from arrival (13 colonies, headless):** 11 standing, 4 releasing, 35 contours. At 30 s all six
  holding residents are half-formed (fill 0.52–0.79): they stand and end exactly as full ones would, only smaller.
  Six new residents form after arrival. Every standing resident has ended by 6 minutes, and nothing changes after
  that.
- **What the drawing can already move** (`LifecycleLayer`, `lib/formMaterial.js`):

| parameter | drives | reads today |
|---|---|---|
| `unfold` | how far the sheet has grown | `taken / need` |
| `recline`, `POSTURE` | lying down; the bend from its foot and its crest's fold (M3R) | its stage |
| presence | its density | its body against a full one |
| living membrane (`LIVING_FAN`) | flutes, ruffle and lobes; its gathering (a spring); its breath | its fill; the visitor's noticing; a constant breath (0.05, 9 s) |
| tension (`tensionOf`) | the gathering spring's stiffness; how it answers the visitor and a touch | fill × its stage |
| wind give (`WIND`) | how far the air bends it | its stage |
| warm accents | matter crossing: a film leaving, a deposit, uptake at its foot | the simulation's records |

- **What is missing:** a state between holding and ended. Nothing a resident does depends on whether it is
  finding matter, and nothing it holds is drawn as more or less alive. A half-formed resident and a full one
  differ only in size.

## 2 · The experiment

The smallest coherent change: give the body a cost, let the states follow from the body, and draw them with what
the living membrane already has.

- **Rules** (`DORMANCY`, opt-in):
  - *upkeep*: a standing resident spends matter to stay standing, 1/2500 of its need per second; dormant,
    1/3000. What it spends goes into the ground in a ring around its foot (0.65–1.3 m). Nothing is made or lost:
    the ledger holds to the fourth decimal over 20 minutes.
  - *uptake*: standing or dormant, it takes up what lies within its reach (0.8 m standing), up to its need, by its
    body now. Never matter it gave itself (what it spent or released): so its ring feeds its neighbours, not itself.
  - *dormant*: below 0.40 of its need it goes dormant. Its hold stops (the rest is kept), the simulation lays it
    low, and it spends less. Its reach grows from 0.8 to 1.6 m over its first 3 minutes of rest.
  - *waking*: a dormant resident whose body comes back to 0.55 stands again and goes on with its hold.
  - *spent*: below 0.12 it ends, as before: a contour holding what is left.
  - *films*: they go only from plenty (fill ≥ 0.7 when its hold is over). After they have gone, a resident with
    more than 0.12 left goes dormant instead of ending.
- **Drawing** (`states`, opt-in): read from its fill and how fast that is changing, never from its stage name, so
  nothing jumps when the stage changes (§4).
- **Not in it:** no new geometry, no new layer, no label. No cross-colony matter (resource exchange comes next).
  No Core.

### How the rules were found (headless, all 13 colonies, from arrival)

Each run is the whole world from arrival. A: active, D: declining, Z: dormant, E: ended.

| run | rules | at arrival | after 10 min | wakes in 20 min | what went wrong |
|---|---|---|---|---|---|
| M5R2 | as now | A11, 4 releasing, E35 | all ended (by 6 min) | – | nothing after 6 minutes |
| 1 | upkeep 1/400; reach 0.6 | A2 D6 Z27 | Z36 (by 4 min) | 0 | 5.8 of 9.5 matter on the ground, none within anyone's reach |
| 2 | + own matter excluded; reach 0.8 / 1.3 | A2 D11 Z18 | Z36 | 5 | everything within each one's reach was its own |
| 5 | dormant reach 1.6 at once | A11 D7 Z16 | A4 D6 Z25 | 48 | dormant a median **4 s**: it woke on matter its standing reach had not touched, then sank again |
| 6, 7 | reach 0.8 / 1.0 | A7–13 Z24–26 | A0–4 Z34–38 | 3–4 | honest (each after a film landed within 1.8 m), but rare |
| + catch | films drifting into a resident are caught at its foot | | | 0–3 catches | too few films pass close: removed |
| **chosen** | dormant reach grows 0.8 → 1.6 m over 180 s | A11 D8 Z16 | A4 D5 Z27 | **15** (12 residents) | – |

Chosen, over 20 minutes: active 2–11, declining 2–11, dormant 16–29, waking 0–4 at any time; dormant before waking
68–1360 s (median 118); 5 ended, 5 formed; 20 films released.

## 3 · Colony 8, followed

The arrival colony, at walking distance (2.3 m). M5R2 runs the same colony through the same first minutes:

| s | M5L | M5R2 |
|---|---|---|
| 8, 34 | #1 and #2 (full) lie down and let their films go | the same |
| 56, 82 | each, with 40% left, goes dormant: rises from lying into a low curl | each ends: a contour |
| 94 | #3 forms on the films' deposits, half-formed (0.45) | #3 forms |
| 120–148 | #1 draws in matter from the ground around it: 0.057 of #2's (its films and spending), 0.001 of #3's. 0.43 → 0.55 | – |
| 148 | #1 wakes: it stands again, half as full as before | – |
| 180 | #1 standing (0.54), #2 dormant (0.41), #3 standing low (0.50) | contours and #3 |

![Colony 8 at 2.3 m, M5R2 and M5L, the same simulation and seconds](images/40-colony8-compare.jpg)

![#1 waking, 100–172 s (time-lapse, 2.5 s a frame)](images/40-wake.gif)

![The same, as stills](images/40-wake-strip.jpg)

## 4 · How a state is drawn

Each resident is drawn from two of the simulation's numbers: its **fill** (body / need) and its **flow** (how fast
its fill is changing, eased over 6 s, a record). Its stage name is not read, so nothing jumps when it changes.

| | from | drawn by (existing means) |
|---|---|---|
| at rest, *d* | fill: 0 at ≥ 0.66, 1 at ≤ 0.34 | the gathering's target (0.85 *d*): it closes around its crest; its spring as slack as *d* |
| low | the simulation's recline (dormant: 0.5, eased over 8 s; standing: as low as it is empty) | its posture (M3R): from upright to a low curl, bent over from its foot with its crest turned down; coming up from lying after its films, from the ground into that curl |
| breath | *d*, and *filling* (flow 0.0008 → 0.006 /s) | its breath's depth (1.5 → 0.3 of LIVING's) and period (0.85 → 2.6 of 9 s), deeper and quicker while filling; its phase carried on, so a change never jumps |
| air | *d* | how far the air bends it (to 0.3 at rest) |
| density | its body | as before (a fuller body is denser) |
| matter crossing | the simulation's records | as before: the warm accents (a film leaving, a deposit, uptake above 0.006 /s at its foot) |

So: **active** is upright, open, dense, breathing; **declining** sinks and closes as it empties; **dormant** is low,
gathered and faint, breathing slowly, still answering the visitor (slackly: a dormant resident notices and can be
met, a contour only frosts); **waking** rises and opens as it fills. A forming resident, one letting its films go,
and a contour are drawn as before.

## 5 · What is seen

![At walking height, 150 s after arrival: M5R2 and M5L](images/40-normal-view.jpg)

- **At 2–3 m the states read without help.** Upright and dense against low and gathered against flat on the
  ground: colony 12 at 150 s has two residents standing half-full and one dormant between them, where M5R2 has six
  contours. Waking reads as a rise over about 30 s (colony 8, #1).
- **At 4 m behind structure they do not.** From colony 8's far side, behind an arch, its residents are hard to find
  in either space. M5L arrives on its open side, 2.5 m away.
- **Residents and structures.** The residents are small: 0.35–0.6 m, against the colonies' fixed forms of 2–3 m
  (arches, anchors, landmark membranes), and they are built by the same rules as the colony's small veils. What now
  tells them apart is only what they do over time: rise, sink, gather, breathe at their own pace. Nothing marks
  them, and a still frame from a distance does not separate them. This is the weakest part of the study.
- **Not together.** Of the 12–13 colonies with two or more residents, 7–10 hold residents in two or more different
  states at any moment in the first 10 minutes (5–6 in the last). Of 58 changes of state in 20 minutes, one pair in
  one colony made the same change within 10 s of each other.
- **Why one wakes shows only in part.** #1 woke on #2's films, which a visitor can see fly (warm) and land. But it
  drew them in at about 0.0007 per second, far below the warm uptake accent's threshold (0.006), so what it drew
  does not show: it is seen to rise, a minute after the films landed. Showing a trickle that faint would overstate
  it; this belongs with resource exchange.
- **The air, the cue and films** are M5R2S's (Study 39b): soft air, the cue as a brief front in the air's own
  traces, films carrying matter lit. Nothing was added to the air here.

## 6 · Checks

- **M5R2 unchanged:** from arrival, 11 standing, 4 releasing, 35 contours; all 56 ended by 6 minutes; 80 releases
  after arrival (as Study 39 measured); the ledger 9.4734 throughout.
- **M5L's ledger** holds to the fourth decimal over 20 minutes (what is spent is laid in the ground, counted with
  its body until then).
- `npm run lint` and `npm run build`.

## 7 · What remains

- **Resource exchange (the next study).** Matter here is scarce and scattered: over 20 minutes most residents rest,
  15 wake and 5 end. A dormant resident wakes on whatever reaches the ground near it (here #2's films); nothing is
  given to it. Waking that follows clearly from what another resident did needs that exchange designed.
- **Telling residents from structures** at a glance, without a marker, is still open.
- **A half-formed resident** (formed on too small a deposit) is drawn as low and part-gathered from the start: honest
  (it holds little), but it reads as declining, not young.
- **Releases still come at a seeded hold's end** (from plenty only). The parameters were chosen from 20-minute
  headless runs of this one world.

## 8 · 40b: refined after a walkthrough (M5L2)

The walkthrough showed a resident declining, releasing, its matter settling and a resident rising. Four things did
not hold:
- the declining and dormant membranes looked like crumpled plastic;
- the released films were unattractive;
- the colourful transmission and wind were gone;
- after the first event there was nothing else to find.

M5L2 (`/habitat/m5l2`) answers the first three. M5L is kept as the baseline. Video:
[`docs/presentation/final/media`](presentation/final/media/README.md).

![M5L and M5L2, the same simulation and seconds](images/40b-refinements.jpg)

- **Rest form, rolled (`lifeStates: 'curl'`).**
  - *Cause.* At rest M5L gathered the membrane to 0.85 of the noticing's gathering. That gathering deepens the
    flutes 1.9× and crumples the rim 2.6×, and with a crest fold of 66° the sheet could meet itself.
  - *Now.* The sides roll in toward the face in one smooth arc, the noticing's own cup: 0.95 rad at the edge,
    at the top. The folds relax (to 0.45 of their depth), it gathers only to 0.2, and its crest turns down
    0.4 rad instead of folding.
  - *Edge-lag* (the resurrection plant's curling, R08): the edges roll in 2.5 s and open over 7 s, so waking is a
    staged unfolding (R09).
- **Noticing, in the rolled variant (after review: the sheet seemed to pass through itself from some sides).**
  - *Cause.* A resident noticing a visitor close by still gathered fully, as M3L's does, with flutes 1.9× deeper
    and the rim's ruffle 2.6×. Its crest buckled into steep folds several layers deep. The membrane is translucent,
    and its triangles are not drawn in order of depth: three.js draws a double-sided sheet's back faces, then its
    front faces, each in mesh order. So, walking round it, a far fold showed over a near one.
  - *Now.* In M5L2 and M5X it gathers 0.3 as far when it notices (`LIFE_STATES.curl.notice`), and still turns
    away in its cup. From every side its crest stays a single smooth layer. Seen edge-on (45° below), its flutes
    still show as low points.
  - M5L, M5R2 and the other spaces keep the full gathering.

  ![Resident #1 noticing the visitor, walked round: as it was, and now](images/40b-notice-ring.jpg)
- **Films as tissue (`filmTrack: 'tissue'`).**
  - *Cause.* 39b's film was a lit plate (body opacity 0.48, up to 0.72).
  - *Now.* Each film is cupped along its length, a little twisted, its edge curling up. Its body is clear (0.2)
    with a lit edge. Its thin-film colours show at grazing angles, and the champagne is held to its edge.
  - At 2.6 m it reads as a curved, translucent sliver; M5L's is a flat yellow leaf.
- **Transmission: inherited, but off.**
  - The code is all inherited. But the landmarks' transmission (04C′, Studies 28I/J) only runs in the "As M4C"
    view: Study 32 turned it off in the revised view, the default since M4M, because no matter moves through
    04C′.
  - The wind's colours went in Study 39b, when the cue front replaced the wisps' tint.
  - M5L also has a quarter of M5R2's releases (films only from plenty), so fewer events set anything off.
- **Colour for genuine events (`cueFront: 'color'`, `transmitWakes`).**
  - The cue front carries the cue's own colours where it passes (lilac → ice → silver as it travels), turning
    between rose and aqua with the angle each trace is seen at, at a little more strength.
  - In the revised view the landmarks again carry the lifecycles' genuine events: a film settling and a resident
    forming, as before, and now a resident waking.
  - Over 20 minutes, 16 such events happen within reach of the three 04C′ (7 settling, 1 forming, 8 waking),
    most in the first two minutes. A diagnostic record proved the wiring.
- **Attention (open).**
  - The landmarks are the only part of an event seen from afar (they stand 2–3 m), so their fronts are what can
    draw a visitor. But events near them are few after the first minutes.
  - More of them needs more genuine activity, not a louder signal: this is where exchange (Study 41) comes in.

