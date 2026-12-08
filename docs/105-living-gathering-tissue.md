# 105. Living gathering tissue: ecological presence (C06)

> **Status: accepted as the freeze point for local morphological exploration (2026-12-06), checkpointed.** The
> gathering tissue's morphology is acceptable, including its unfamiliar biological character; its motion stays subtle,
> and further isolated aesthetic refinement is not the priority. This freezes the morphological direction, not the
> ecology: Study 106 continues with the ecology as a whole. Opt-in route only, the approved release unchanged.
> - **Route** (as Study 104; the refinement is there): `/habitat/ahab12?world=ref&reach=nurse&anatomy=live`. Add
>   `&at=22800` to start at 6:20, before its giving.
> - **Recorded-input colony studies** (on the same route):
>   - `window.__anatomy.stage({ col: 0 | 10 | 12, minute })`;
>   - data in `react-app/src/lib/gatheringRecords.js`.
> - Study 104 was checkpointed first (`12920b5`) as the successful exploratory proof of concept for live ecological
>   morphogenesis.

## The gathering tissue

**The name.** "Gathering tissue" is the documentation's name for what the code still calls the foraging body
(`foragingBody.js`, `?anatomy=live`).

**What it is:** a temporary functional extension of a colony's collective body. It is the visible form of C2's reach
and store:
- it grows from the colony's edge beyond its ground;
- it gathers the residue lying there;
- it holds what it gathers;
- it gives it where a new life can begin.

**Its relationships:**
- **The colony's architecture** (colony 9's great arch) is the colony's lasting body. The tissue grows from its edge, at
  the arch's foot, and withdraws back to it.
- **The residents** are the colony's individual lives. The tissue is not one: it has no birth or death of its own in
  the simulation. Its giving supports theirs: a seed gift lets pioneer #7 begin, then its upkeep.

## How the ecology drives it

| The ecology (simulated) | The tissue (procedural, by representational mappings) |
|---|---|
| C2 gathers from the colony's band | Its network extends in its growth order and matures. Its ring forms. Its membrane spreads from where the trunk meets the body, out between its veins |
| C2 holds what it gathered | It is full: its held air, the rise of its ribs, and its own slow motion |
| The residue still lying where each part collects | Each collecting lobe's breadth and lift |
| C2 gives it (a seed gift, then a lone pioneer's upkeep) | It withdraws, its furthest tissue first, back to its root, in proportion to the share given. Its held air goes and its motion relaxes |

No timing is staged. The tissue never carries matter itself: C2's accounting does.

## One refinement

![Study 104 and 105 at 1:00, tinted (review aid)](images/c06-s105-continuity.jpg)

**Continuity.** The membrane no longer fills the body all at once after the ring closes.
- It spreads from where the trunk meets the body, outward, beginning as the ring forms.
- The body's own ribs broaden into membrane as they mature.

So the trunk passes into the network and the network into the body without a separate inflation. The structural
growth rules are unchanged: the growth order, maturing, the ring and the two-stage solve.

**Its own motion,** drawn and not solved: a slow expansion and relaxation along its surface.
- **Pattern:** the membrane between its veins moves most; the veins hold, under tension, as do its margins and where it
  meets the ground.
- **Wave:** a slow wave outward from its hub, period about 15.7 s.
- **Amplitude:** 5 cm when its store is full, relaxing as it empties or gives.
- **Cost:** it lives in a copy of the native film's vertex stage (its uniforms shared, the arch's own material
  untouched), so it adds nothing per frame on the processor.
- **Measured** from 6:00 at the visitor's distance (EcoV, 16 s at 1×):
  - at 2.2 cm (first tried), not discernible;
  - at 5 cm, over half a breath its veins' and rims' lines shift 1–3 px. Beside the residents' sway it reads as
    near-stillness, so there is no video.
- **Why it stays weak:** the swell is largest where the film shows least (the clear membrane between the veins, which
  has no edge to show it), and smallest where it shows (the veins and margins, held taut by design).
  - Making it legible would mean either moving the veins with it, which is closer to an animated balloon, or letting
    the film's density follow the swell: a little fuller and denser as it expands, as residents respond through
    fullness and transparency.
  - Neither is done; the second is the proposal.

## Same-camera states (colony 9, live)

![Colony 9's gathering tissue through its actual episode, clean and tinted (review aid)](images/c06-s105-states.jpg)

## Beyond colony 9: recorded inputs, not live

These are geometry studies. Each colony's network is grown toward its own band's matter at 0 h, from the colony's edge
facing it; this root is representational. Its drivers come from the nurse record's store and residue maps, at a
recorded minute, not from the running world. Extending the live tissue to other colonies needs per-colony roots,
frames and cameras in the page: moderate work, not done.

![Colonies 0, 10 and 12 from recorded inputs (tissue tinted; the colony's own architecture in clay; raised views and, where marked, from the side)](images/c06-s105-colonies.jpg)

| Colony | Its band's matter at 0 h | Its store (record) | Its giving (record) | The tissue |
|---|---|---|---|---|
| 9 (live) | 0.134, one strip 1.7 m beyond it | peaks 0.117 at 6:30 | seed gift 6:31, then upkeep to 6:47 | a long, low body that develops in about 2 h and withdraws in two steps |
| 12 | 0.115, compact (0.6 m), 1.7 m beyond | 0.146 at 12 h, still filling | never (its colony stays alive) | an upright blade, 1.7 m above its ground (colony 9's is 0.45 m), full from 2:00 and unchanged after. Why a compact distribution stands it upright is not diagnosed: the solve's constants were set on colony 9's long strip |
| 10 | 0.146, dispersed all round (3.6 m) | 0.128 at 12 h, still filling | small upkeep gifts from 2:52 (0.031 in all) | thin veins and two small lobes. Its branches never close a ring, so no body forms; its far lobe withdraws with its gifts |
| 0 | 0.004, in 5 cells | under 0.001 | a seed gift at 0:30 | a young speck at 0:20; given away by 0:30, a remnant after |

- **Six other colonies' bands held no matter at 0 h** (2, 3, 4, 5, 8, 11). Some gathered matter that arrived later: 11
  took in 0.111 by 6 h. Their tissue cannot be grown from the 0 h record; that would need the maps from when the matter
  came. Not done.

## Freeze assessment

| Condition | Established? |
|---|---|
| A large collective tissue has a meaningful ecological function | **Yes.** It is C2's gathering, store and giving to new life (Studies 96–97), seen live in the Habitat (104–105) |
| Its morphology responds to actual resource distribution and material exchange | **Yes.** Its network follows the record's matter, its fullness the store, its withdrawal the giving. Different colonies' distributions give different tissues |
| Its lifecycle is driven by the simulation | **Yes, for colony 9, live.** Other colonies by recorded inputs only |
| Its appearance belongs to the existing Habitat | **Largely.** Native film, translucent and quiet; it is faint when low, and its own motion is barely visible |
| It can be demonstrated and explained through a small set of evidence | **Yes.** Docs 104–105, Study 104's 36 s clip, the keyframes, and this comparison |

**Recommendation:** freeze the local ecological morphology research at this checkpoint, once you have reviewed it. The
documented limitations:
- live for colony 9 only;
- other colonies as recorded studies;
- the mappings' constants are representational;
- the tissue is quiet in the film.

**Next direction:** world-scale ecological conditions (emergence, abundance, decline, absence and renewal) and how they
might be expressed in the atmosphere. Global seasonality is not a requirement for this freeze.

## Process

- **Still runs:** one in the Habitat (216 s: colony 9's states, and the first colony studies), four isolated (16–20 s
  each).
  - **A bug, fixed:** the route's once-a-second timer re-staged colony 9's live tissue over a colony study between
    staging and capture, so some colony frames were blank. It now leaves a colony study in place until the live tissue
    is asked for again. The colony figure is from the runs after the fix.
  - One isolated run tried a view from behind each colony; it was occluded and dropped.
- **Motion checks:** two, from 6:00 at the visitor's distance (EcoV):
  - the first at 2.2 cm (208 s: 12 s, the world held at 6:00);
  - the second at 5 cm (215 s: 16 s at 1×, from 6:00:00 to 6:00:16).
  - Colony 9's state stills were taken at 2.2 cm, before the change. They differ from the current tissue by at most
    one swell.
- **No simulation changes or runs:** C2's gathering, birth rules, matter accounting and resources are untouched.
