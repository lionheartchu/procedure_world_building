# 42 · Mutual support: a need answered

*M5X let matter cross between colonies only where the air happened to take it. Here a resident running low makes its
need known, and those who can spare something send it through the ground to that resident, which takes it up.
Information, transport and what is drawn are kept apart. The visual direction changes too: the cue is drawn as a
coloured flow of the air, released matter as marine snow, and 04C′ carries nothing.*

> **Status, 20 November 2026: prototype, for review.** Local; not committed or deployed. M5M (`/habitat/m5m`) is
> M5X with support and the new drawing; M5M2 (`/habitat/m5m2`) is M5M with its air and snow redrawn (§3c); M5M3
> (`/habitat/m5m3`) is M5M2 with the standing air lines removed and the cue revealing the air as it passes (§3d);
> M5M4 (`/habitat/m5m4`) is M5M2 with Explore's air laid over the pale world and the cue shown in it (§3e). M5X,
> M5L2 and M5L are unchanged.

| | |
|---|---|
| **M5M** | `/habitat/m5m`. `?at=N` begins N s after arrival; `?signaldebug` draws puffs and films |
| **Code** | `lib/support.js` (`SUPPORT`, `Support`); `Lifecycle` `callForNeed`, `hearNeed`, `spendToNeed`, `receiveSupport` (`lib/lifecycle.js`); `Commons.emit` `kind`/`show`/`fade`/`life`, `cueAt` `kind` (`lib/morph.js`); `components/SupportLayer.jsx`; `components/CueThreads.jsx` (`cueAir: 'threads'`); `components/SnowFilms.jsx`; `SPACES.m5m`. Tried and kept as a variant: AirWisps `cueFront: 'flow'` (`CUE_FLOW`, `cueFlowSlots`; `lib/wisps.js`) |
| **Video** | [`docs/presentation/final/media`](presentation/final/media/README.md) |

## 1 · The mechanism

Three things, each with its own carrier.

**Information: a need, breathed into the air.**
- A resident standing or dormant below 0.42 of its need calls. That is the edge of dormancy (0.40), or dormancy itself.
  - Its call is a puff in the commons (kind `need`), carrying no matter. Its strength is set by how deep the need is.
  - It calls at once, then less often (×1.5 each time) and more faintly (×0.8), at most seven times. After five
    minutes of silence, still in need, it may begin again.
  - Its calling ends when it has woken (0.56).
- A need's puff lasts longer than a release's: it fades over 140 s against 70 s, and is gone at 320 s against 220 s.
  The air here is slow (about 6 cm a second), so 5 m takes a puff well over a minute.
- The air carries it downwind, as it carries everything. Only a release sets off what a release does (M1's
  responses): `cueAt` reads one kind at a time.

**Transport: a tissue in the ground.**
- Strands join the colonies whose hubs lie within 9 m of each other over land. They are grown before arrival, a
  precomputed history.
  - There are eight strands, in five groups: {0, 6, 8}, {1, 2, 3}, {4, 5, 7}, {9, 12} and {10, 11}. These are Study
    33's pockets. Between pockets lie water or more than 9 m.
- Each resident has a root to its colony's hub. A root goes round water when it can, and under its bed when it
  cannot, so it always reaches the hub.
- What is given moves along this tissue at 0.16 m/s, as a parcel, to the resident whose need it was. It can go
  upwind, where the air could not take it. The median journey is 28 s.

**Giving: only what can be spared.**
- *Surplus.* A standing resident with at least 0.52 of its need, having gathered enough need, gives what it holds
  above 0.48 (at most 0.05), then rests 60 s. Its reserve is never given.
- *Spending.* A standing resident still hearing a need, and not calling itself, sends what it spends to stay as it
  is to that need. This is its upkeep, which otherwise goes into the ground around it. It sends it 0.005 at a time,
  so it gives nothing it would not have spent.

**Uptake.** What arrives comes out at the needy resident's foot as residue. The resident takes it up as it takes up
any residue, and may wake.

**Ledger.** What a giver gives leaves its account (`given`). It is in the receiving colony's residue when it arrives
(`received`). The world's matter holds: initial 9.4734, and after 20 and 40 minutes still 9.4734.

## 2 · Measured

All 13 colonies, from arrival, headless. Same seeds; the runs repeat exactly.

| | M5X (passive) | M5M (support) |
|---|---|---|
| wakes, 20 min | 12 | **16** (7 within 2 min of a delivery to that resident) |
| standing / dormant / ended, 20 min | 7 / 24 / 1 | 10 / 21 / 1 |
| wakes, 40 min | 17 | 21 |
| ended, 40 min | 12 | 11 |
| matter through the tissue, 20 min | – | 1.02, of which 0.165 between colonies (139 parcels) |
| between colonies, 20 min | 0.0128 (residue taken up from another colony's ground) | 0.165 through the tissue, besides |
| colony pairs | 3 | 9 directed; 2 both ways (1↔2, 1↔3) |
| residents that gave and also received | – | 14 of 23 receivers |
| fill after a surplus gift | – | never under 0.48 |

What it shows:
- **A need is answered, physically.** The call is information in the air; the parcel is matter in the ground. A
  giver downwind can answer a need upwind of it, through the tissue.
- **It is mutual within a pocket.** Residents give and later receive. Some pairs of colonies send both ways as the
  wind and the needs change.
- **It redistributes; it does not create.** Support keeps a few more residents standing and wakes a few more, but
  the population's course is the same. Both versions run down: no resident forms after arrival in either. M5X's
  thin films scatter matter too widely for anywhere to gather the 0.1 a new resident needs. So *where supply comes
  from* is the next ecological problem, not how it is routed.

### How the rules were found

| tried | what happened |
|---|---|
| givers at 0.72, need's cue as a release's | no gift in 20 minutes: standing residents hold 0.40–0.60, and the need's cue was a ten-thousandth of the threshold at the givers |
| everyone below 0.5 calling | chains of small gifts, from a resident at 0.56 to one at 0.51 to one at 0.49 |
| surplus only, givers at 0.50 | more gifts, more wakes, and more dormant residents at 20 minutes: givers gave themselves into dormancy |
| the tissue gathering residue along it | only 0.15 lies on it; most lies within 1.6 m of a resident |
| spending sent by residents calling themselves | two residents sent each other what they spent |
| roots stopped by water | what was sent to such a resident came out at its colony's hub, out of its reach (0 since the fix) |
| spending sent 0.0015 at a time | the strands so full of parcels that they read as warm lines |

## 3 · What is seen

![The tissue: pearl threads on the ground, a parcel a pale bead moving in one](images/42-tissue.jpg)

**The tissue** (`SupportLayer`).
- Faint pearl threads lie on the ground, a little fuller where they have carried more. The fuller part thins again
  over minutes.
- Only where matter is moving is anything warm. A parcel is a bead, a soft swelling of the thread toward champagne,
  moving with it and gone when it comes out at a resident's foot. Nothing in the tissue glows or moves otherwise.

![A need breathed into the air: a coloured flow carried level downwind](images/42-cue-flow.jpg)

**The cue as a flow of the air** (AirWisps `cueFront: 'flow'`).
- Each event that matters lets out fine, long filaments of coloured air: a need (rose lilac) or a release (lilac to
  ice).
  - They start at its source, each at its own height from 0.2 m to 1.1 m, and are carried level downwind for about
    a minute: a body of coloured air a few metres long, not a glow on the ground.
  - Their colour turns with the angle they are seen at (rose, aqua).
- How strongly they show is what the event is, not a film's matter. A need's show is set by how deep it is, a
  release's is 0.7, and each fades over 40 s or 20 s after the last call or film.
- The three adjustments are in: the front's threshold is halved, the overlay is a little brighter, and the cue's own
  traces are no longer let go where they run along the line of sight.
- Before, these were drawn as wide as the air's grains and rose like smoke from the source. In air this slow they
  made short soft marks that ran together into a haze near the ground. That haze was the faint glow.

![One film as marine snow, at 1.2, 2.6 and 4 m](images/42-marine-snow.jpg)

**Matter as marine snow** (`SnowFilms`).
- One simulated film is five flocs of irregular, translucent tissue. They are of unlike sizes and loosely strung
  along an axis of their own.
  - In the air they drift a little apart and wander a little each.
  - Settling, they come down, spread and clear into the residue.
- Nothing more is made than the film's matter.
- No outline is lit and nothing rises or glows. A floc is lighter where it is thicker and fades at a ragged edge.
- A few carry a faint beige core while the matter is passing.
- They read from about 1 to 3 m, as marine snow does. From further they are hard to see.

![M5X and M5M, colony 8 from 2.4 m, the same films leaving](images/42-compare-m5x-m5m.jpg)

**Side by side** (M5X left, M5M right, the same view and nearly the same second).
- The films go from lit leaves with luminous outlines to marine snow.
- A release's cue goes from a pale front to a coloured flow. Within 1–2 m it is strong: long, iridescent
  filaments. It is left so for review, since the cue had been too faint to find.

**04C′.** No transmission front: no matter passes through 04C′ (`transmitWakes` off, as in M4M's revised view).

**Membranes.**
- Study 40b's fix for the folds that seemed to pass through one another holds here (`docs/40-lifecycle-states.md`
  §8, `images/40b-notice-ring.jpg`). In the rolled variant, a resident noticing the visitor gathers 0.3 as far.
- The underlying limit remains: a translucent sheet's folds are not drawn in order of depth. With gentle folds it
  rarely shows.

## 3b · Refined after the M5 direction board

The first pass's wind read as a striped sheet of straight horizontal lines across the view. This pass follows
`docs/references/M5 Habitat Direction Board.png`: natural, layered wind first, then organic marine snow, then soft
deposition. It stays within the habitat's own language.

![The wind-borne signal: loose winding threads, near and far, fine and soft](images/42b-threads.jpg)

**Wind-borne signal** (`components/CueThreads.jsx`, `cueAir: 'threads'`; AirWisps draws no cue in M5M).
- Each event that matters lets out three to six threads from about where it happened. An event is a need's breath,
  or a resident's films coming away.
  - Each thread leaves from its own point, at its own height (0.3–1.6 m).
  - Each is traced along the air the commons carries the cue in, winding a little on small eddies and rising and
    falling gently along its way.
- A thread grows from its source as the air carries it, so its head is where the cue has got to. A faint
  brightening runs along it the way it goes.
- Some threads are fine and clear, some softer and wider; some near, some further off. Their density varies along
  each.
- The tint is held back: pearl, lilac, ice, and a little rose for a need. Threads fade within 1.2–3 m of the eye.
- Strength is what the event is (a need at least about half, a release 0.7). It fades after the last breath or film.
- **Why AirWisps' own grains were left.**
  - Carried level, they made the sheet.
  - Wound more strongly than the air moves, they scattered into dashes.
  - They are let out too sparsely along a thread to draw a line.
  - The `cueFront: 'flow'` variant remains in the code as tried (and in the earlier comparison clip).

![One film as a loose cluster of marine snow, at 1.3 and 2.5 m](images/42b-snow-flight.jpg)

**Marine snow** (`SnowFilms`).
- One film is two fuller flocs and five small fragments, scattered through a little volume of their own (16 × 9 ×
  7 cm). They are no longer strung along a line.
- The grains inside are round and soft; square ones could read as little crosses from afar. No stars, no glitter,
  no outlines.
- The fuller flocs of about half the films hold a faint warm core while the matter is passing.

![Deposition: 1.5, 5, 9 and 12.5 s after a film settles](images/42b-deposition.jpg)

**Deposition.** Settling, each floc comes down and turns to lie in the ground over 1.6 s. It spreads, and is taken
in: its thinner parts go first, until nothing is left on top after 14 s. What remains is the residue it became, in
the ground's own pale patch. There is no outline and no landing flash.

**Membrane flakes.** None added. The films' leaves are gone in M5M; the air's own fragments are as they were.

## 3c · M5M2: the air and the snow, refined after a walk through M5M

After a walk through M5M, the threads could not be found in ordinary exploration. They faded near the eye and were
too faint far off, and they appeared only where and when an event was. Each film's snow was still a rigid group of
round objects moving together. M5M2 (`/habitat/m5m2`) is M5M with both redrawn, after the M5 direction board. Its
simulation is M5M's, and M5M is kept as the baseline.

![M5M and M5M2: the same walk at the same seconds (20, 40, 60 s)](presentation/final/media/compare_m5m-vs-m5m2_visitor-walk_20-40-60s.jpg)

**The air, always there** (`components/AirThreads.jsx`, `cueAir: 'airthreads'`).
- The air itself is drawn as about 140 flow lines.
  - Each is traced along the wind where it is (`airWaves`, the field the films and the cue ride).
  - They lie 3–18 m out, from 0.3 to 2.2 m up.
  - Each lives half a minute and is born again elsewhere, so density and curvature keep changing.
  - A faint brightening runs along each at the air's speed.
- Three in four are born within the visitor's view, so the air is there wherever they look and however they walk.
  As the visitor turns, lines left behind are born again in view.
- They are a pixel or a few wide near and far, quietening only with distance. There is no window of distance in
  which they show.
- **The cue changes the air it is in.** Where the commons' puffs actually are, as wide as they have spread:
  - the lines there take the cue's colours (rose lilac for a need, lilac to ice for a release, toward silver as it
    travels), and grow fuller and clearer;
  - nearly half the lines born while it lasts are born in it, so the air there gathers into a coloured current.
- A puff's strength is what its event is, fading with its age.

![One film as a dispersing scatter of fine specks with a remnant or two, at 1.4 and 2.8 m](images/42c-drift-snow.jpg)

**Marine snow as a changing scatter** (`components/DriftSnow.jsx`, `filmTrack: 'drift'`).
- One film is 56 fine specks (a soft speck each, a pixel or a few across, of unlike sizes) and two larger remnants
  of tissue. All of it is the film's own matter, centred where the simulated film is.
- It moves through five phases:
  - *Detachment:* it leaves its resident as one small tight scatter.
  - *Dispersion:* it spreads as four clumps drifting apart and loosening, growing with the square root of its time
    aloft, so its shape keeps changing.
  - *Drift:* each speck takes its own share of the wind, so the scatter is drawn out along the way it goes, and
    each sinks at its own pace.
  - *Settling:* once the film has come down, specks still aloft come down one by one, at their own speeds.
  - *Incorporation:* a landed speck takes on the ground's colour, softens and is gone into it over 12–22 s. A
    remnant lies flat and is taken in from its thin parts.
- No outline is lit, and nothing glows, sparkles or rises. A few specks, and the remnants faintly, keep a little
  beige while the matter is passing.

## 3d · M5M3: a cue passing reveals the air

M5M2's standing flow lines did not work in a walk-through. The world was full of long, persistent curves, like
floating guide wires; their depth could not be read; nothing told where an event began or ended. And they were born
where the visitor looked, so what was there depended on the visitor. M5M3 (`/habitat/m5m3`) removes them. M5M2,
with its marine snow, is kept as the baseline, and M5M3 keeps that snow.

**The air at rest** is its own faint wisps (AirWisps), as in M5M. The wind's simulation is unchanged.

**A cue passing** (`components/CueGusts.jsx`, `cueAir: 'gusts'`).
- Where a puff of the commons' cue actually is, short traces of air emerge at its leading edge, from near the
  ground to about the eye. Their number follows how much the event matters (a need by its show, a release) and
  falls as the puff ages.
- Each moves with the air the cue is carried in, leaving a fading tail of where it has just been (about 7 s, 0.4–0.8
  m), so the way the air goes can be read. It lives 6–10 s and dissolves as the puff's edge moves on past it.
- What appears, and where, depends only on the cue: on any side of the visitor, within 36 m, never on where they
  look.
- **Depth.** Traces are drawn at their width in the world (2–5 cm across), so nearer ones are fuller and further ones
  finer. They soften and quieten into the haze with distance. A trace running toward or away from the eye, only a
  point, is let go.
- Soft and translucent, gently iridescent: a need's air rose, a release's lilac and ice, so what is passing can be
  told. They keep their tint: held back to pearl, they were lost against the colonies' white sheets and the snow.
- The air here moves 5–10 cm a second. With a 3.6 s tail, a trace was a 0.2 m dash and read as nothing; these are
  short and slow, and read best looking toward where the cue is.
- An earlier pass gave each trace a gentle bob. Seen end-on where the air ran toward the visitor, it was drawn as a
  short upright dash, like rain; traces now keep their height.

**What was seen, and what is not yet.**
- The standing lines are gone.
- At a need, the traces show a few short tinted currents drifting from the resident, readable when looking toward
  it.
- At a release they share their place with the marine snow, and are harder to tell from it.
- Whether a visitor perceives *an event passing through the air* in ordinary walking is still not established. The
  traces are subtle, and the habitat's air is slow.

*M5M2 and M5M3 at the arrival, the same seconds, as colony 8's resident #1 lets its films go* (recording `compare_m5m2-vs-m5m3_cue-passing-at-arrival_realtime.mp4`, in the local media archive)

## 3e · M5M4: the cue in Explore's own air

M5M3's traces read as repeated rectangular light bars floating in the sky, apart from everything soft in the
Habitat. Why:
- Each trace was a flat strip facing the camera, of constant width (2–5 cm), flat-topped across and cut square at
  its head at full opacity.
- The air here moves 5–10 cm a second, so a 7 s tail was 0.35–0.7 m: a bar 10–20 times as long as wide.
- All of them rode the same smooth field at fixed heights: parallel, repeated bars.
- They were drawn over everything at 0.5–0.8 opacity, at full resolution, with no relation to the air already
  there.

**Explore's air.** The Explore tab already has an air that works: AmbientAir with AirWisps (lib/air.js,
lib/wisps.js).
- It is residue carried by moving air, like dye in water: 65,536 grains on the GPU, let out in puffs from
  invisible release points in a few drifting regions and from five points upwind of each colony, all carried by
  one field and fraying with age in small eddies, with some broad mist.
- They are drawn as soft marks, stretched only as far as their motion shows, into a half-resolution buffer.
- A travelling visibility field lets sections come and go, and a stain field colours them. A density cap and a
  soft ceiling keep anything from glowing.

**Why it barely showed here.** The Habitat has always run this air, the same simulation, but it is laid over the
scene by screen blending, chosen for Explore's dark indigo ground. There, the residue's light shows nearly in full.
Over the Habitat's pale lilac ground it keeps only what is left above the ground's brightness, about a third,
against a much brighter field. At the arrival it changed the frame by about half a level in 255. So every cue
drawn in the wisps since M2 was hard to see, and the later attempts drew something of their own on top.

**Reused, unchanged:**
- the wisps' simulation (release points, colony filaments, eddies, fraying, puffs);
- their drawing (soft stretched marks, mist, visibility, staining, the density cap and the fades);
- M2's hook for the cue: the commons' puffs, read at their simulated strength.

The screen composite is not reused.

**M5M4** (`/habitat/m5m4`): M5M2, with its marine snow kept.
- **Wind:** the wisps laid over the pale world as pale air (`airOver`; AirWisps `over`). It is the same light,
  laid over at a set brightness a step above the ground, its own colour held toward a pearl lilac, since its stains
  are Explore's and some are warm.
- **Cue:** where the simulated cue is (`cueAt`, at its strength), the wind's own residue and mist are fuller and
  take the cue's colours: a release's lilac turning to ice as it travels, a need's rose (AirWisps
  `cueFront: 'reveal'`). Puffs are read anywhere within 46 m, never by where the visitor looks. The cue has no
  release point of its own, and nothing is drawn for it.
- **Matter:** unchanged: the films as marine snow, the parcels in the ground's tissue.
- **The sky:** laid over the pale sky, the residue Explore dims there (to 0.25) still showed as scattered white
  points, like stars, where a colony's air rose over its forms. Seen above the horizon with only sky behind it,
  the air's residue now shows at 0.06 (`OVER.sky`). Low air far off against the horizon (its haze) and air the
  cue is in keep Explore's 0.25.

![Looking up over colony 8, and level at the horizon, before and after the sky correction](images/42d-sky-wisps.jpg)

A cue is small. A fresh release is about 0.7 m across and strong for its first 10–20 s, then spreads thin. What a
visitor sees is a soft, tinted fullness in the air near a resident that has just let its films go or breathed out
a need, drifting with the wind and fading.

**Checked:**
- the cue switched off and on at a fresh release of colony 8, from 4.5 m;
- M5M3 and M5M4 at the arrival, recorded over the same seconds;
- a short visitor walk.

**Not settled:** whether that tinted fullness reads as an event from an ordinary walk, and whether the pale wind,
when nearly still, reads as wind or as haze.

**Where this stops (20 Nov).** The wind's look is paused at M5M4, which is closer to the intended direction. The
main remaining problem is ecological legibility. A visitor can see the air move without understanding where a cue
came from, who receives it, or what follows from it. That is to be discussed as a design problem before anything
more is changed.

## 4 · Checks

- Lint: no errors. The build succeeds.
- Headless runs repeat exactly with the same seeds. The ledger holds.
- In the browser, at 1–9 m:
  - the threads and beads;
  - the need flow, from the side at 3 and 6 m;
  - the flocs, at 1.2, 2.6 and 4 m.
- **Development only.** With the dev server, a hot reload can stop the Habitat. React's performance tracks copy a
  re-rendered component's props, and the lifecycles' props are large ("DataCloneError … out of memory"). A full
  reload clears it. A production build does not log them.

## 5 · Next

- **Supply, not routing.** M5X's thin films scatter matter too widely for any resident to form after arrival, so the
  world runs down whatever is shared. Something has to gather matter again: contours weathering where residents can
  reach them, or films that settle together.
- **Calling further.** Most answers come from within the same colony or pocket, because the need is carried only
  downwind. A need could also travel through the tissue, as a signal and not as matter.
- **Seeing a whole exchange.** A call, a reply and a wake take two to three minutes, a few metres apart. A visitor
  standing at a pocket sees them; one walking past mostly does not.
