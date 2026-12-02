# 41 · Exchange between colonies: a first step

*Can matter physically pass from one colony to another, with the giver keeping what it needs and the receiver taking
it up? This study starts on the real exchange the lifecycle states (Study 40) were built for: protected reserves,
transport by the air alone, residue reachable whoever left it, and uptake by residents that need it.*

> **Status, 19 November 2026: prototype, for review.** Local; not committed or deployed. M5X (`/habitat/m5x`) is
> M5L2 with the exchange on; M5L and M5L2 are unchanged. No demand signal and no Core yet.

| | |
|---|---|
| **M5X** | `/habitat/m5x`. `?at=N` begins N s after arrival; `?signaldebug` draws films and the cue |
| **Code** | `EXCHANGE`, `Exchange` and the `exchange` option (`lib/lifecycle.js`): `takeUp` (others' residue), `carry` (lighter films), the release of surplus; `SPACES.m5x`; the landmarks' `imports` (`Habitat.jsx` SignalDriver) |
| **Video** | [`technical_m5x_exchange-colonies10-11_signaldebug_speed8x.mp4`](presentation/final/media/README.md) |

## 1 · Before (M5L)

- **Colonies never share.** Each colony's lifecycle has its own residue grid, residents and ledger. A film landing
  on another colony's ground stays in its own colony's grid, where no resident of the other can take it up.
- **Films do not travel far.** They lose their lift over 4 s and sink at 0.04 m/s: they land 2–3 m from where
  they left.
- **The distances.** The nearest colonies stand 4–6 m apart, centre to centre: 10 and 11 at 4.1 m, 0 and 6 at
  4.8 m, 4 and 5 at 5.1 m, 1 and 2 at 5.3 m, 0 and 8 at 5.8 m.
- **No demand reaches a giver.** A full resident lets its films go when its hold ends, whatever its neighbours
  need.

## 2 · What M5X adds (`EXCHANGE`, opt-in, with the lifecycle states)

- **Protected reserve.** A resident gives only what it holds above 0.6 of its need, and stands again after.
  - Measured: the least fill of any giver right after giving, over 20 minutes, was 0.600.
- **Lighter films travel further.** A film holds its height and sinks more slowly the less it carries (up to 4×
  for a film of 0.009). A giver splits its surplus into films of about 0.012 (at most 10).
  - Measured: films now land a median 2.4 m away, 5 m at the 90th percentile and 7.3 m at most (the 90 s
    flight limit).
- **Shared residue.** Residue lies where the air left it, whichever colony it came from. A resident takes up what
  lies within its reach (0.8 m standing, up to 1.6 m dormant) from its own colony's residue and from nearby
  colonies' alike. It never takes back what it gave itself.
  - What it takes from another colony leaves that colony's account (an export) and is an import here.
  - The world's matter holds: initial 9.4734, and over 20 minutes the sum of every colony's account less what was
    imported is 9.4734.
- **Transport is only the air.** Where the wind does not carry a colony's films within reach of another's
  residents, nothing crosses.
- **The landmarks** carry an import as they carry a film settling (`imports`): the one front that is genuinely an
  exchange between colonies.

A first version handed a film to whichever colony's ground it settled on, "nearer its centre". It moved nothing:
the films that reached colony 11's ground from 10 landed nearer 10's centre. Sharing what lies within reach
replaced it.

## 3 · Measured (all 13 colonies, 20 minutes from arrival, headless)

| | |
|---|---|
| matter crossing colonies | **0.0128** (0.1% of the world's 9.47) |
| pairs | 10 → 11: 0.0054; 11 → 10: 0.0051; 4 → 5: 0.0022 |
| receivers | three dormant residents, one in each of colonies 10, 11 and 5 |
| when | the first at 8 minutes after arrival (487 s); 0.001 by 520 s, 0.005 by 623 s, 0.01 by 812 s |
| wakes it caused | none: a dormant resident needs 0.06–0.1 more to wake |
| releases | 50 films, from residents giving only their surplus |
| state mix | at arrival 14 active, 15 declining, 2 dormant; after 20 minutes 4 active, 3 declining, 23 dormant, 1 waking |
| reserve | never given (least fill after giving 0.600) |

In the M5X video's four minutes (×8), colonies 10 and 11 took 0.0009 and 0.0008 from each other. One landmark
front, from a real import, is the only thing a visitor could see of it.

## 4 · What it shows

- **The mechanism is real and the transport is the limit.** Matter does cross, conserved, from givers that keep
  their reserves to receivers that take it up. But the air delivers almost nothing: the thin films land within
  7 m, and only three pairs of colonies are that close, when the wind blows the right way.
- **Supply is blind to demand.** A giver releases when its hold ends. Nothing about its neighbours' need changes
  when or where its matter goes.
- **The reserve rule changes the population.** Givers stay standing, so at arrival there are fewer dormant
  residents than in M5L (2 against 16). Matter is then spread over more standing bodies, and by 20 minutes most
  are dormant again.

## 5 · Next (proposals; not built)

- **Demand reaching supply, through the cue.** A dormant resident could breathe a weak cue of need. A giver whose
  hold is over could let its surplus go when that cue reaches it, or when the air at its crest runs toward the
  need. This is still transport by the air, but timed by real demand.
- **A ground route.** The shared tissue of Study 10 (`conduit`: matter diffusing along a grown network toward
  colonies with room) is the existing mechanism for transport that does not depend on the wind. It would need
  bringing into the Habitat's one-lifecycle-per-colony arrangement, and drawing only where matter really moves
  (R06).
- **Founding on others' residue.** New residents should form where enough residue lies, whichever colony left it.
  Founding still reads only its own colony's grid.
- **What a visitor sees of an exchange.** For now: tissue films drifting across, a landmark front at an import,
  and a receiver's uptake (warm at its foot, above 0.006/s). At 0.0009 over four minutes, the uptake does not
  show.
