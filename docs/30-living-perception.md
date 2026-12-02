# 30 · Habitat integration and living perception

*G5 integrated into the Habitat with what the studies settled on (M4), and a first prototype of making
the world's own processes perceptible (M4L): 02 registering the shared cue as it passes through it.*

> **Status, 16 November 2026: first prototype, for visual review.** Local; not committed or deployed.
> M3S (featured), M3T and every preview are unchanged.

| | |
|---|---|
| **M4** | `/habitat/m4`: M3T's world, simulation and look, with 01 as M3T's whorls, 04 as Study 28J's 04C′ (`c4`), and 02 as Study 28K's G5, aimed along where the cue has actually passed (`aim02`) |
| **M4L** | `/habitat/m4l`: M4 with 02 registering the commons' cue (`cue02`, `CueDriver` in `Habitat.jsx`, `cue` in `lib/formMaterial.js`) |
| **Simulation** | unchanged. M3T's and M4L's event records to 40 s after arrival are identical: 592 events, same hash |

## What the simulation does

The Habitat runs one lifecycle per colony (`lib/lifecycle.js`), sharing a commons (`lib/morph.js`).
The shared tissue (`conduit`) is not on in the Habitat.

**Autonomous, with real consequences:**
- **A resident's life:** forming (taking up residue), holding (its own seeded time), receding,
  releasing, ended (an old contour).
- **Films:** a releasing resident lets go films. The air carries them; they sink and settle, and their
  matter joins a live residue grid.
- **New residents:** they form only where residue has gathered and rested, on ground the membrane rules
  accept, with room. Where nothing qualifies, nothing forms.
- **The commons (the shared cue):** a release breathes a puff of cue into the air. The air carries it
  downwind, spreading and fading.
  - A resident that is full and has stood a while gathers it past a threshold and lets go early. It
    recedes and releases, which emits again: a cascade across colonies, delayed by the air.
  - A resident still taking up matter turns toward the release instead.
- **The passage record:** the commons sums where the cue has passed on a coarse grid. Nothing reads it
  but the display.
- **Bookkeeping:** matter is conserved; the ledger holds.

**Already visible, and how:**

| Process | How it shows now | At 10 m and beyond |
|---|---|---|
| Release | thin-film colours round the opening (M3S `passage`) | close only |
| Film in flight, settling | bands of the same colours, a fading trace, spreading into residue | moderate |
| The cue in the air | the air's wisps take its tint (M2 `cueAir: 'wisps'`) | faint; a careful eye |
| A resident's gathered cue | a pale stain (`uStain`, from `dose`) | barely |
| A resident turning toward a release | its posture (`reach`) | slow; easy to miss |
| A response (letting go early) | it lies down sooner than it would have | not readable as caused |
| A settle or form near 04C′ | carried through its tissue (28J, M3Y `c4`) | yes, as an event |
| New forms, old contours, residue age | drawn by how long they have lain (`residueAge`) | slowly |

**The forms, against the simulation:**
- **01 (whorls)** and **02** are placed once and drawn; nothing in them changed with the world until this
  study.
- **04C′** is placed once. It responds to the logs (read only): settles and forms near it.
- **Residents** are the simulation.

**The shared vocabulary:**
- one translucent film material;
- thin-film colour for something passing or exchanged (release, 28I, 28J);
- density and tension for holding (`living`, noticing);
- champagne only for matter crossing (28I/28J's entry).

**Where perception would reveal real causation.** The commons' cascade is the one process that
crosses organisms and regions on its own: release, then cue through the air, then another colony's
response. Its middle is the least visible. 02 is placed on exactly that corridor, downwind from one
colony toward the next, yet registered nothing.

## Part 1 · Integration (M4)

M4 brings the studies' choices together in one place:
- 01 as M3T's whorls (colonies 0, 1 and 4);
- 04 as 04C′ with 28J's transmission (colonies 9, 10 and 12);
- 02 as G5 at M3T's two places (from colony 3 toward 4, and from 5 toward 8), at `GROWN02.scale` 0.8.

![M3T (left) and M4 (right): overview, 02's first place, its second, 04 at colony 10](images/30-m3t-vs-m4.jpg)

![M3T (left) and M4 (right): colony 4 (01, and 02's end), 02 obliquely, 04 at colony 12](images/30-m3t-vs-m4-colonies.jpg)

**What it looks like:**
- G5 and 04C′ read as one family with the residents: the same film, light and translucency. Neither
  reads as a separate sculpture.
- G5 is the largest and, backlit, the brightest form at its first place. 04C′'s arch is a much larger
  presence than M3T's 04 heap.
- At colony 4, 02's tail sweeps into the colony from upwind, and reads as joining the two.

**One change, from the simulation.** M3T's 02 places point at the next colony, along a fixed `CURRENT`
heading. The commons' record shows the cue does not go that way: the air's waves bend it.
- At the first place, the cue runs along 02 near its foot. By mid-length its band is about 4 m to one
  side.
- At the second place, the cue barely leaves the foot toward colony 8.

M4 now aims 02 from its colony along the heading (within 70° of the next colony's) along which most cue
has passed before arrival (`aimAlongPassage`). It is composition, read once at load from a real
record: it adds no causation.
- The first 02 now leans away from colony 4.
- Its relationship to the colonies still reads, seen from its own side.
- With it, the cue reaches the first 02's body (mid-length), not just its foot. In 120 s of the world
  it carried a cue 28% of the time, strongly 5%.

![Before (left: toward the next colony) and after (right: along the cue's path), from the same places; bottom, the new 02s from their own sides](images/30-aim.jpg)

## Part 2 · The prototype: the cue's passage through 02 (M4L)

**What it reads (read only).** Each frame `CueDriver` samples the cue along each 02 at 32 places,
using the commons' own puffs (`now()`), the same field a resident gathers:
- at its tissue's centre and two thirds of the way out either side, at each share along (from its
  `aBirth`);
- it does not use `cueAt`, which records who gave most, for the lifecycles.

It also takes how fast the cue there is rising (its front), and the passage record there against the
most anywhere (history).

**What it shows.** `cue`, a film material option for 02 only:
- **The cue now:** the tissue fills a little (alpha +0.08, slightly brighter) and swells up to 6 cm
  along its normal, not at its free edges.
  - It takes an opal's soft colours: 28I's resting pearl, lilac and aqua, not 28J's saturated film.
  - The colours are strongest at grazing angles and flow along it downwind.
  - The front adds a little.
- **History:** where much has passed over the world's life, a faint pearl at grazing angles, present
  in quiet periods too.
- **No warm accent:** the cue is not matter.

**The chain a visitor can follow.** All of it is real; only step 3 is new.
1. A release (thin-film colours at the opening).
2. The cue in the air (wisps' tint).
3. **The cue filling 02's tissue where it passes.**
4. Reaching the next colony's residents (their stain). Sometimes a response, and its own release.
5. A settle near 04C′ (its tissue carrying it).

### Passes

1. **Calibrated against measured cue, then shown in a real event.**
   - The cue saturated the reading at the second place, and its front almost never showed: the cue
     drifts in over seconds rather than arriving at once. Ranges were set from the measured values:
     0.002–0.02, a front at 0.4/s.
   - Then the first real event (two releases at colony 5, right at the second 02's foot): calm, during
     and after were indistinguishable. The cue sat at 02's foot (its first share) and was carried off
     sideways, never through its body.
2. **Made legible.**
   - A forced diagnostic (not an event) with saturated thin-film colour blew out to white rainbow, as
     28J's first pass did.
   - Reset to the opal palette and kept quiet.
3. **The aim (above), and the sides sampled.** A real event through the first 02's body: three pulses,
   0.35, 0.45 and 0.73, over about six of its 32 shares at mid-length, from releases at colonies 2 and
   6 upwind.
   - The difference from calm was measurable close up: 8% of pixels changed, against 5% between two
     calm frames, the rest being residents' and wisps' motion.
   - At 11 m it was close to the threshold.
4. **About half as strong again,** the version shown below in the diagnostic.

![A real event, the first 02 (captured at the previous, two-thirds strength): before, at its peak (0.73), fading (0.35), after; at 5 m (top) and 11 m (bottom)](images/30-event-body.jpg)

![A real event at the second 02's foot (the same earlier strength): before, peak (0.98), fading, after. The cue stayed at the foot, near the ground](images/30-event-foot.jpg)

![Diagnostic, final strength: the same view with no cue, and with the measured event's shape (0.73 over a sixth of its length) written in for one frame; 5 m (top), 11 m (bottom). Not an event](images/30-reading.jpg)

### Calm, event, distances

- **Calm.** 02 as in M4, with a faint pearl at grazing angles where the cue habitually passes. The
  first 02's history is about 0.45, the second's about 0.2. It is subtle; a quiet record rather than a
  signal.
- **An event, close up (5 m).** A region of the body fills and takes a soft pearl–rose sheen while the
  cue is there (tens of seconds), then clears. Readable if one is looking at it.
- **At exploration distance (10–12 m).** A slight fill and sheen in that region; easily missed. That
  may be right for a quiet world, or too quiet. This is the main judgement for review.
- **At landscape scale:** not readable. The air's wisps and 04C′'s transmissions carry further.

## Found on the way: the world winds down

Counting the residents alive since arrival (from the lifecycles' own logs):

| Time since arrival (s) | 0 | 60 | 120 | 180 | 240 | 300 | 360 | 420 |
|---|---|---|---|---|---|---|---|---|
| Residents alive | 17 | 13 | 10 | 7 | 5 | 4 | 1 | 1 |

In 473 s, 8 new residents formed and 24 ended. Within about six minutes nearly every colony is still:
- no resident holding or forming;
- releases end, and with them the cue.

This is M3T's (and M3S's) simulation, unchanged here. It matters more than any perceptual layer:
- a visitor who stays longer than a few minutes meets a world that has stopped;
- every event-driven expression (this one, 28J's, the passage colours) falls silent with it.

The quiet-state history (the pearl, residue age) is what remains. Not changed in this study.

## Checked

- **Simulation unchanged.** M3T's and M4L's event records to 40 s after arrival are identical: 592
  events, the same hash. Every lifecycle's matter ledger equals its initial total.
- **Performance.** M4L at the first 02, 11 m: median frame 8.3 ms, 95th percentile 9.3 ms (M4 and M3Z
  8.3 ms).
- **Rendering.** No NaN or flicker seen.
  - The early saturated version blew out; it was replaced.
  - In long development sessions with many hot reloads, React's dev-only performance logging
    occasionally failed to clone large props ("out of memory"). M3T, M4 and M4L each loaded fresh
    without errors.
- **Lint and build:** no new warnings.
- **Not examined:** the cue's effect on 04 and the residents (unchanged); a full cascade (release, cue
  through 02, response, settle near 04C′) as one captured sequence; long sessions beyond the decline.

## Next, for review

1. **The world's decline** comes first if the world is to stay alive without the visitor. It needs a
   look at why new residents form so rarely:
   - the residue thresholds, rest and room;
   - matter dispersing past the field;
   - possibly turning on the shared tissue, which carries matter to colonies with room.

   That is a change to the ecology, not to its expression, so it is for a decision.
2. **The prototype's strength at 10 m:** quieter or a little stronger, and whether the history pearl
   should read more.
3. **The same cue on other organisms,** so the cascade is legible end to end:
   - the receiving residents (their stain is barely visible);
   - 04C′, when a cue rather than a film reaches it.
