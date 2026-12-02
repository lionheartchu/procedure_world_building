# Resident perception and response: audit (E01, with B01 and B02)

*2026-11-25. Read-only: nothing in the simulation or the drawing was changed. Baseline `/habitat/e01g`, which runs
the same simulation as `/habitat/m5a` and `/habitat/m5b` (seed 12; everything after m5a is drawing). Evidence:
`images/e01-perception-audit-colony6-sequence.jpg` (one camera at walking height, colony 6, 30 → 190 s), a logged
run of every resident's state from 0 to 220 s, and code reading (file:line in the Working Checklist entry).*

The concern: events read as effects happening around residents, not as processes that involve their bodies. The
audit agrees. The simulation has a clear chain from sensing to action, and almost none of it reaches the body.

## 1. What the simulation does

| Stage | Release cue (A) | Need cue (B) |
|---|---|---|
| **Emit** | Each film breathes a puff where it leaves (strength = the film's matter, about 0.012). | A holding or dormant resident below 0.42 of its need calls from its crest at 0, 15, 37.5, 71, 122, 198 and 312 s, each call weaker. It stops at 0.56. |
| **Sense** | Every 0.5 s, at its foot, by place (the cue has no height), excluding its own colony. `cue`, and `dose`, a sum forgetting over 25 s. Every resident that has not ended reads it, dormant ones too. | Only holding residents read it: `needCue`, `needDose` (forgetting over 30 s), and `heard`, the strongest caller. |
| **Eligible** | Holding, standing ≥ 20 s, `taken` ≥ 0.98 of need. `taken` is cumulative, so this always passes once placed. To actually recede it also needs fill ≥ 0.7. | Fill ≥ 0.52 and rested (a gift), or fill ≥ 0.42 (its upkeep as a trickle). |
| **Decide** | `dose` ≥ 0.004, giving `respondedAt`. | `needDose` ≥ 0.0015 (gift) or ≥ 0.00075 (trickle). |
| **Act** | Recedes for 20 s, lets its films go over about 28 s, stands again with a new hold. | Sends min(0.05, body − 0.48·need) down its root, along strands between hubs, up the receiver's root at 0.16 m/s, then rests 60 s. |
| **Consequence** | Films drift 22–30 s, settle and become residue; a newborn may form from it. | The parcel arrives as residue at the receiver's foot and is taken up over about 3 s. The receiver wakes only at ≥ 0.55; otherwise it keeps calling. |

There is also a turn: a resident still filling (`taken` < 0.98·need, in practice mostly newborns) turns its crest
toward where a release came from (`reach`).

## 2. What is visible now

- **In the air:** the cue's folds (E01).
- **On a receiver's film:**
  - `cueAck`: an opal front from the arrival side, for about 6 s, when one puff's term reaches 0.0012. That is a visual threshold, not the simulation's. It ignores the cue's kind, and the visitor's noticing frost masks it within about 3 m.
  - `cueLegible`: an ice-lilac stain from `dose`, and a 5 s flash at `respondedAt`.
- **Release:** the bow (by the share given) and its relaxing back; films leaving, and the sheet's recoil where one tore free.
- **Dormancy:** the low fold and roll.
- **B:** an amber parcel in the ground tissue (B01), and a warm glow at the receiver's foot while it takes matter up (B02).

**Drawn by nothing:**
- calling (the caller's body does nothing);
- hearing a need;
- eligibility;
- a donor deciding or giving (its body);
- being supported;
- the moment of waking.

The fields exist: `calling`, `calledAt`, `needCue`, `needDose`, `heard`, `toGive`, `restUntil`, `sentAt`, `supportedAt`, `wokeAt`.

## 3. Two real events (colony 6, reproduced in e01g)

**A, a release and what follows.**
- **What happens:**
  - #1 recedes from 14.5 s and releases from 34.5 s: 10 films and puffs between 37.1 and 58.1 s. It stands again at 62.5 s.
  - #2 reads #1's cue: dose 0.0043 at 51.5 s, so it responds, recedes at 52 s and releases between 72 and 100 s.
  - The films settle between 60 and 84 s. #3 forms from #1's residue at 106.5 s, leaning 21° toward where it came from.
- **What is visible at 6 m:**
  - The membranes barely change between 30 and 75 s.
  - The release reads as faint folds in the air and white specks near the ground.
  - #2 hearing and deciding (51.5 s), then waiting 20 s, shows nothing on its body.
  - #3's forming shows as a thin trail of specks rising into a small sheet.
- **Missing transitions:**
  - #1's 20 s of receding, which is the readiness before letting go;
  - #2 hearing → deciding → receding as one bodily sequence;
  - the link from the films' landing to the newborn.

**B, a need answered.**
- **What happens:**
  - #3 has taken up about a third of its need and goes dormant at 132.5 s. It calls at 132.1, 147.2, 169.8 and 203.6 s.
  - #2 (holding) hears it and gives 0.026 at 140.5 s, dropping to 0.48 of its need. The parcel travels 5.1 m in 32 s via the hub under the Bridgework and arrives at #3's foot at 172.2 s.
  - #3 takes it up, 0.28 → 0.36 of its need, and stays dormant (waking needs 0.55).
  - #1 gives at 189.5 s, arriving at 219 s.
- **What is visible:**
  - A small rolled sheet.
  - Rose folds rising near it.
  - A small amber body moving in the ground.
  - Amber at #3's foot.
  - No change at #2 or #1 when they give, and almost none at #3 when it receives.
- **Missing transitions:**
  - the call as an act of #3's body;
  - #2 and #1 hearing and deciding (25 s of `needDose` building at #1);
  - the giving leaving a donor's body;
  - the arrival entering the receiver's body;
  - partial recovery read as partial, so that waking is legible when it comes.

## 4. Mismatches between what is shown and what the simulation does

1. **Acknowledgement shows reception that is not perception.**
   - Any puff above 0.0012, need or release, draws the opal front on any living resident.
   - The simulation reads needs only in holding residents, and acts on releases only when eligible and fill ≥ 0.7.
   - Conversely, sub-threshold puffs can add up to a turn or a response with no acknowledgement.
   - It also faces the puff's current place, while the turn aims at where the release came from.
2. **Responses that do nothing still flash.** Observed: colony 8 #1 at 76.5 s, colony 8 #2 at 104.5 s and colony 6 #2 at 120.5 s all responded, could not recede (fill < 0.7), and flashed the stain.

Simulation matters, not drawing (for B03/S01; recorded only):
- eligibility reads cumulative `taken`;
- `heard` sticks, so gifts can follow a receiver that has woken while its puffs linger (risk, not seen in this window);
- delivered matter is ordinary residue, shared with any neighbour whose reach covers the foot;
- `responses[].from` is credited wrongly when support is on (records only).

## 5. Body vocabulary already in place (no new effect system)

- **Posture** (`uPosture`, `uTilt`, `uLean`): bow, relax, the dormant fold, lying down.
- **Crest sway and lean** (`uWind`, which already sums `reach`).
- **Gathering** (`uLivingMove`, with a side): the rim draws in and flutes deepen. A gathering toward the arrival side is written (`ACK_GATHER`) but off.
- **Breath:** depth and period, already from fill and inflow.
- **Cup and roll** (`uNoticeCup`); an unused crest-fold slot (`seen.curl`).
- **Recoil** where a film tore free; **growth and the crest bead.**
- **Colour channels:** the stain, the acknowledgement and the warm foot, which belongs to matter only.

## 6. A coherent sequence to design

This is a proposal, not built. Each resident's body carries each stage, from state the simulation already has.
(*2026-11-26:* built as drawing only in `/habitat/e01r`, then rejected for its visual and motion language and
refined as `/habitat/e01s`, perception only, in the membrane, with e01g's body; see the Working Checklist, E01 part 2.)

1. **Calling (E01 to body):** each call is one slow exhalation of the caller (crest lifts and falls, breath deepens). The rose fold in the air leaves from that crest, so the cue has a body.
2. **Hearing:** a resident that actually reads a cue turns its crest a little toward where it came from and gathers on that side. A need affects only holders. This replaces the kind-blind opal front, or keeps it only where the reading matters.
3. **Readiness:**
   - Release: as `dose` approaches 0.004 (and through the 20 s of receding), the body draws in and lowers before the bow.
   - Need: as `needDose` approaches its threshold, the donor leans toward the caller and its foot fills.
4. **Giving (B01 starts at the body):** the donor's foot contracts and its body lowers by what it gives. The parcel leaves from that contraction, not from the ground beside it.
5. **Receiving (B02):**
   - The receiver's foot opens as the parcel arrives, and the uptake fills it a little.
   - A dormant resident unrolls by its share of the way to waking (0.28 → 0.36 of 0.55).
   - Only crossing 0.55 is a waking: it stands, and its calling stops.

**Suggested order:**
- (a) Make acknowledgement honest: kind-aware, only residents that read the cue, and no flash for responses that cannot act. Small.
- (b) Calling as exhalation, and giving and receiving at the foot. This links E01, B01 and B02 on colony 6.
- (c) Readiness before a release.

**Questions before designing:**
- Should hearing show on every resident that reads a cue, or only on those for whom it matters?
- How much body motion is welcome?
- Should the opal acknowledgement stay in the grammar?
