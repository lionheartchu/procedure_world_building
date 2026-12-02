# 39 · One real signal, followed

*One existing simulated event made followable at walking height: a resident lets a film go, the cue its release
breathes into the air drifts on the existing wind to a neighbour, and the neighbour registers it. It shows
where the chain reads and where it does not. It keeps information (the cue), behaviour (what a resident does)
and matter (films, deposits, uptake) apart.*

> **Status, 19 November 2026: prototype and diagnosis, for review.** Local; not committed or deployed. No lifecycle
> or exchange rule is added. One opt-in fix to the commons (§6) is on in M5R2S only. A rendering fix (§8) applies
> to every space: what is drawn of the simulation now moves between its steps. M5R2S's drawing was revised after
> review (§9); its first drawing is kept behind `?strand`.

| | |
|---|---|
| **M5R2S** | `/habitat/m5r2s`: M5R2's world, simulation, composition and look. The visitor arrives at the north pocket, beside colony 12, where the event below happens in the first minute |
| **Compare** | `/habitat/m5r2`, the same world and seconds |
| **Debug** | `?signaldebug`: paths, puffs, releases, arrivals, films, named, with times and a panel. Not for a visitor |
| **Checking** | `?quietair` hides the air's decoration. `?at=8` begins just before the event. `?ackgather` adds the review-only gathering (§3). `?strand` shows the first drawing (§3, §5) |
| **Code** | `lib/signal.js`, `components/CueStrand.jsx`, `components/SignalDebug.jsx`, the film option `ack` (`CUE_ACK`), `SPACES.m5r2s`; the commons' opt-in `ownByColony` (`lib/morph.js`). §8: `Lifecycle.between`, `drawnT` and `was` (`lib/lifecycle.js`), `Commons.drawn` and `frac` (`lib/morph.js`). §9: `airSoft` (AmbientAir `soft`), `cueFront` (AirWisps, `cueFrontAt` in `lib/wisps.js`), `filmTrack` (film define `TRACK`) |

## 1 · The real rules

What the simulation does (`lib/morph.js`, `lib/lifecycle.js`). Nothing here was invented for the display.

- **A cue is breathed with each film.** When a film leaves a resident, a puff of cue starts where it left.
  - Its strength is the film's matter. The puff carries none: the film carries that.
  - At release it is 0.45 m across. It spreads by 0.22 m per √s and fades by e^(−t/70 s), thinning as it spreads. It lives 220 s.
- **The air carries it.** Each 0.1 s the puff moves with the air's waves (`airWaves`), 0.5 m over its floor, at 0.9 of the air's speed: about 0.08 m/s here. Its path is smooth: it turns a few degrees a second and never doubles back.
- **Residents gather it.** Every 0.5 s each living resident reads the cue at its foot.
  - The reading is the sum over puffs, excluding its own. It is taken as the commons was 0.3 s before.
  - The resident's dose decays over 25 s.
  - A puff whose share reaches 0.0012 there has **arrived**: the level its gathering registers.
- **Two behaviours, and only these.**
  - **Letting go early.** A full resident (≥ 98% of its need) that has stood 20 s and gathered a dose of 0.004 lets go now. It lies down and releases.
  - **Turning.** A resident still taking up matter turns toward the release. It turns by up to 0.3 of its height at the crest, and holds that over 150 s; its later films leave from the turned sheet.
- **Matter moves only as films.**
  - A film is released, rides the air, settles, and rests 22 s.
  - It can then be taken up by a resident of its own colony, or found a new one.
  - Each colony has its own residue grid and ledger. **No matter crosses between colonies:** a film landing in another colony's ground stays in its source's account, and only its source colony can use it.

## 2 · The event (colony 12, seconds after arrival)

The same in M5R2 and M5R2S: colony 12's record is identical with and without the fix below.

| s | what happens | channel |
|---|---|---|
| 10.4 | #5 begins to lie down and release | behaviour (its own hold had ended) |
| 13.3, 21.0, 26.5, 32.1 | films 16–19 leave #5, 0.036 each; with each, a puff of cue (147, 151, 153, 156) | matter; information |
| 34.7–35.8 | films 19, 17, 18 settle within 0.9 m of #5 | matter |
| 46.2, 47.2, 47.7, 51.2 | the four puffs reach #6, 3 m downwind. #6's reading rises from 0.0012 to 0.0056 at 55 s | information, received |
| 49.6 | film 16, after 36 s in the same air, settles 1.1 m short of #6 | matter, not transferred |
| – | #6 is 59% full, so it cannot let go. Its turn was already at its limit from earlier releases, and moves a few degrees. It takes up nothing (59% at 600 s) and holds until 105 s | no behaviour; no matter |

So the message arrives, and the matter almost does: it rides the same air at the same speed, inside the cue it
released, and lands short. The receiver registers the message and does nothing with it, by its own rules.

## 3 · What is drawn (M5R2S's first drawing, now `?strand`)

| channel | the simulation's | drawn as |
|---|---|---|
| **cue** | each puff's place, strength and path | a pulse along its actual path: a soft core and three fine streaks, the head where it is now, the tail thinning back about 1 m; breaks of light drifting at its own speed; cool, lilac → ice → silver by age; only puffs above 0.0005 |
| **received** | a puff's share at a resident reaching 0.0012 (`Acknowledging`, reading the commons as the gathering does) | a held breath on the resident's film: a little denser, an opal's colours (02's own, where the cue passes through it), spreading from the side it came from, gone in about 6 s. No posture, nothing warm |
| **behaviour** | letting go; turning | the resident's own posture, as before: lying down; bending toward the release |
| **matter** | films in flight, deposits, uptake | as M4M's revised cycle: warm films, a warm wet fresh deposit, uptake at the foot |

`?ackgather` adds a slight gathering of the arrival side: brief, fully undone, a third of the visitor's
noticing. It is what the design notes first described. It is off because it reads as an act.

## 4 · Observations

![M5R2 and M5R2S, same simulation, cameras and seconds: near (4 m) and far (10.6 m, cropped and enlarged)](images/39-compare.jpg)

- **Near (4 m).**
  - At the release, M5R2's veil and M5R2S's pulse are about equally present: a lilac breath at #5.
  - While the cue travels, the veil pales into the ground. The pulse stays a coherent line that points from #5 to #6, with its colour turning to ice.
  - At the arrival and after, the pulse is still legible as a line at #6; the veil is gone.
  - Direction reads best in motion. It is slow (8 cm/s): standing 10 s shows it.
- **Far (10.6 m, across open water).**
  - Both are faint. The pulse is a thin line, the veil a small tint.
  - The source's lying down and the forms carry the scene; the cue adds little.
  - The receiver's response is not visible at all at this distance.
- **Terrain hides it.** From the north-east, the event was behind a low ridge even with the eye raised to 2 m. At walking height, a pocket's ground events are often simply out of sight 10–15 m away.

![The receiver, #6, from beyond its noticing of the visitor](images/39-receiver.jpg)

- **The receiver.**
  - The held breath is truthful but faint: pale on a pale sheet. It is hard to see without knowing where to look.
  - Within 3.2 m, the visitor's own noticing (frost, gathering) takes the resident over and masks it entirely. Our first close-ups were of that, not of the cue.
  - The clearest thing in this view is film 16, a pale leaf drifting past #6's foot and settling.

![Film 16 inside the cue it released: as seen, with the air's decoration hidden, and marked](images/39-matter-vs-cue.jpg)

![The debug view: release, cue and films named](images/39-debug.jpg)

- **Why the film is hard to find.**
  - It is small and pale.
  - It flies inside its own cue's corridor, at the same speed and about the same height.
  - It is the size of the air's decorative grains.
  - From 3–4 m it is a sliver. From about 1.5 m, or low and side-on as it lands, it reads as a leaf.
- **What is decoration (not simulated):**
  - the air's dust (grains, specks, soft out-of-focus motes);
  - the colonies' lingering grains;
  - the wisps (traces carried by the air; they take the cue's tint where the cue really is, `cueAir`);
  - the basin haze;
  - M5R2's small stray residue on the ground (plates and grains in the tide band and around colonies).

  None of these is matter in any ledger. `?quietair` hides the air's share of them.

## 5 · Why the first strands tangled, and what changed

The puffs' paths were measured. Colony 12's four, over 48–67 s: sinuosity 1.00–1.01, no backward step, the
heading turning smoothly from 50° to 20°, at most 0.17 m from a straight line. The zigzags were the drawing's:

- each streak's height followed the ground under it, so it stepped at every ripple and at the shoreline;
- each streak wandered on its own, sideways and up and down;
- successive puffs from one release share a corridor, but each was given its own random lanes, so their streaks crossed;
- far off, sub-pixel lines broken by the breaks of light became stipple.

Now each pulse:
- keeps one height over the floor under its path, eased along it;
- keeps fixed lanes the same for every puff, so successive puffs become a train along one corridor;
- has a shorter tail;
- drops its breaks of light beyond 10 m;
- is never drawn under about a pixel wide. A thinner streak fades instead.

## 6 · Propagation limits (M5R2, measured headless over 30 minutes after arrival)

- **Releases:** 80, all in the first 6 minutes: 23, 17, 16, 10, 9 and 5 per minute, then none. By 30 minutes no colony has a standing resident. Readable events exist only in the first minutes.
- **Arrivals:** 14 (≥ 0.0012 at a living resident), all within a colony, 0.35–3.1 m from the release. Responses: 2, both within a colony (8: #1 → #2 at 34 s; 6: #1 → #2 at 48 s).
- **Across colonies:** nothing reaches 0.0006 at another colony's living resident. Cue does drift between pockets: a puff lives 220 s and goes up to about 17 m. But it arrives at about a twentieth of what registers. Pockets are 10–15 m apart and colonies within a pocket 3–6 m, while a puff falls below 0.0012 within 25–35 s and 2–3 m.

### The resident-number exclusion

A resident's own puffs were excluded by its number alone. Numbers restart in every colony, so a resident also
ignored the puffs of every same-numbered resident elsewhere. `ownByColony` (opt-in, `lib/morph.js`) compares
the colony too. M5R2S uses it; every earlier space is as it was.

- **What it excluded, over 10 minutes after arrival:** at most 6.4 × 10⁻⁵ at a living resident, 19 times below what registers.
- **What fixing it changes:**
  - colonies 0, 1, 6, 9, 10, 11 and 12 have identical records with and without it;
  - in 2, 3, 4, 5, 7 and 8, doses differ, one response comes 0.5 s earlier (colony 3, before arrival), and film positions shift by millimetres;
  - the counts of releases, settles, new residents and responses are the same;
  - it adds no cross-colony response.

The limit is the cue's reach, not this bug.

## 7 · What remains

- At pocket distance the event does not read: the cue is faint, the receiver's registering is invisible, and terrain often hides the ground. The bodies (lying down, rising) carry more than the air can, as the design notes expected.
- How to show "received" truthfully and still visibly is undecided. Surface only is faint; a gathering is visible but reads as an act.
- The world goes quiet within 6 minutes, so an observable signal needs the visitor at the right pocket in the first minutes.
- Cross-colony information exists only far below what registers, and cross-colony matter does not exist. Any inter-colony story needs a rule first; it should not be drawn before it exists.

## 8 · The jitter: drawn in steps

A pink patch at #5 shook; then, looking around, so did everything else.

- **Cause.** The simulation moves in whole steps of 0.1 s (each lifecycle, and the commons). Everything drawn from
  its state was drawn as the last step left it. On this 120 Hz display that is 12 frames still, then a jump:
  - every resident that was growing, lying down or filling (its sheet's height, recline, fill, posture);
  - films in flight;
  - the cue's puffs, wherever they are drawn (the veils, the wisps' cue and its release points, the strand);
  - the receivers' stain, and the warm accents' and marks' fades.
- **Measured** (consecutive frames read back, the camera still).
  - Before: the residents' outlines changed almost only on step frames. The strand's points jumped 19 mm at each
    step and did not move between steps.
  - M2's patch in M5R2, with the residents already fixed but not yet its veils and release points: mean change
    0.165 on step frames, 0.101 on the others.
  - After: the same on step frames and the others, over the whole frame (0.044, 0.044; M5R2S, 31 s) and in M2's
    patch (0.127, 0.126). The residents' uniforms change by the same amount on both. The strand moves about
    1.3 mm every frame.
- **Fix, in every space.** What is drawn now runs a step (0.1 s) behind the simulation, between its last two steps.
  - The lifecycle keeps each resident's changing quantities and each film's place as they were before each step
    (`was`), and how far it is toward the next (`between`).
  - The commons does the same for its puffs (`Commons.drawn`, `frac`). The veils, M1's MorphAir, the wisps' cue and
    its release points, and the strand all use it.
  - Fades on the residents (marks, warm accents, stain) run on the simulation's time as drawn (`drawnT`).
  - The simulation is unchanged: the same steps, the same records.
- **Two more, in the wisps (every space that has them).**
  - The density map counted each grain whole into one cell. A cell's count jumped whenever a grain crossed into the
    next, and every grain dimmed by that count flickered with it. Each grain is now shared among the four cells
    around it, as the map is read.
  - The cue's own grains were set to their height over the ground each frame. They stepped with every ripple and
    the shoreline, and their streaks (drawn from the motion since the last frame) flashed. They now ease toward it.
  - Neither was measured on its own.
- **M2's tint is otherwise as it was.** It reaches its full opacity at a fifth of a grain's share, which is what
  makes it a patch rather than streaks. What made it shake is fixed; its look is not changed.

## 9 · Three kinds of thing, told apart (39b)

![M5R2S's first drawing and now, same simulation, cameras and seconds](images/39b-languages.jpg)

After the review, three things had to be told apart:
- **the air's flow:** soft, low in contrast, in the background;
- **the cue:** a brief, directional change in that same flow when a signal passes;
- **a film:** the carrier of matter, an independent, continuous form that can be followed.

In the first drawing they were not. The pulse was a separate line. The wisps' tint was a patch. The films were
pale chips among the air's chips and the shards on the ground.

M5R2S now draws them this way (M5R2S only):
- **Air (`airSoft`).** Decoration that looked like matter is soft.
  - The colonies' lingering "fragments" (lobed, turning, a film's size) and the lobed specks become soft motes.
  - Specks are at 0.35 of their light, lingering matter 0.45 and grains 0.55. The wisps and mist are as before.
- **Cue (`cueFront`, in place of the strand and the wisps' tint).** Only a band at each puff's leading edge is
  drawn, in the air's own traces.
  - The band is 0.75 of the puff's radius ahead, about a third of its width deep.
  - There the traces show, comb along the puff's heading (its last second of travel), shorten into fine traces of
    0.2–0.4 m, lift a little and cool. Behind the band they settle back.
  - It rises over a puff's first 2 s, and fades as the puff thins (1 − e^(−s/0.004)). It is clear for about the
    first 30 s and gone by about 50 s; at any one place, it lasts a few seconds.
  - It fades out as its puff falls to the weakest of the 32 puffs passed to the wisps, so none goes at once.
  - The cue's own grains (let out where the film left) are not dimmed by the density cap, which held them at about
    a twentieth. They show only at a front.
  - Across film 19's release (32.1 s), the front's region changed smoothly from frame to frame, from 0.11 to 0.22
    and back. Before the fade-in, a puff's front appeared at once, in a single frame of 1.32.
- **Films (`filmTrack`).** While it carries matter, a film holds a pale warm light, even through its body and
  brightest at its margin (opacity up to 0.72), and turns over less.
  - It is the one crisp, lit thing moving through the air. It is warm against the cue's cool, and it moves where
    the shards lie still.
  - It moves between steps like everything else (§8).

What is seen:
- **At 4–6 m.** The front reads as a soft, cool combing moving from #5 toward #6, from about 20 s to 40 s. The films
  read as small warm leaves.
- **Still soft.** At a glance the front can read as a breath of light rather than as traces; the direction shows
  best in motion.
- **At about 11 m across the water.** The front is not visible: its band is about half a metre deep. The forms carry
  the scene, as before.
- **Shards.** The shards on the ground (the scatter's history, not matter in any ledger) still share a film's shape.
  The films' warmth and motion now separate them.
- **Frame time** is unchanged: 8.3 ms median at 120 Hz.

