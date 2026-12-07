# 104. From form to ecology: a live foraging body (C06)

> **Status: checkpointed as the successful exploratory proof of concept for live ecological morphogenesis (2026-12-06).**
> Not integrated: an opt-in route only, the approved release unchanged.
> - **Review:** the morphology and its organic development are accepted, and so is its unfamiliar, marine character.
>   Gathering, tissue development, storage, giving and new life are now connected through the running ecology.
> - **Continued in Study 105:** the gathering tissue's presence, and other colonies.
> - **Route:** `/habitat/ahab12?world=ref&reach=nurse&anatomy=live`
>   - add `&at=22800` to start at 6:20, just before its giving;
>   - add `&speed=60` to watch it gather.
> - **Code:** `applyEco`, `ECO` and `ORGS.lobedEco` in `react-app/src/lib/foragingBody.js`; `stageLive` in
>   `tissueAnatomy.js`.
> - Study 103 was checkpointed first (`147e16f`) as the preferred exploratory lifecycle and morphology prototype.

Study 103's lobed body, no longer on a staged time. It lives by C2's actual process for colony 9 (seed 0, the nurse
configuration), run live in the Habitat. Every driver is a quantity of the running simulation.

## The actual episode

| World time | C2, colony 9 | The body |
|---|---|---|
| 0:00–2:00 | gathers from its band: intake 0 → 0.062 of the band's 0.134 | develops: its network, ring and body form; its store fills it |
| 2:00–6:30 | intake → 0.117; the band empties to 0.017 | holds, full; its collecting lobes thin as the band's residue falls |
| 6:31 | a seed gift of 0.028 (24% of its store) at the release site; pioneer #7 born 6:31:17 | its furthest quarter withdraws |
| 6:35–6:47 | covers the lone pioneer's upkeep: its store → 0 (given in all 0.119) | withdraws toward its root, beside the pioneer, to a remnant there |
| after | intake continues slowly, and is given at once | a remnant at its root |

## What drives it

Each quantity is the live simulation's. Each mapping onto the anatomy is representational, kept as small as it can be.

| Quantity (simulated) | Read as | Drives |
|---|---|---|
| **Gathered:** C2's cumulative intake from colony 9's band, over the band's matter at 0 h (0.134) | development: growth from intake, which does not undo | Study 103's development: the network in its growth order, maturing, the ring, the body filling between its veins. Complete when 55% of the band has been taken in |
| **Held:** C2's store now, over half the band's matter | fullness | the body's held air, and the rise of its ribs and ring: it slackens as it empties |
| **Given:** C2's cumulative giving (seed and upkeep), over its cumulative intake | material loss | dissolution, the furthest tissue first, back toward its root (the release site lies beside it). Its outline is cut there, 0.9 × that share of its radius. Once it gives, its held air goes (an opened body cannot hold it) |
| **Available:** the live residue at each cell the network grew toward, over what lay there at 0 h | local availability | each part's remaining matter, so its collecting lobes' breadth and lift |

**By kind:**
- **Simulated:**
  - C2's gathering, store and giving (seed and upkeep);
  - the band's residue;
  - pioneer #7's emergence;
  - the whole world.
- **Procedurally generated:**
  - the network, grown toward the record's 0 h matter in colony 9's band;
  - its growth order, ring, structure and membrane (Studies 102–103);
  - on the Habitat's own terrain.
- **Representational:**
  - the four mappings above, with their constants (55%, half the band's matter, 0.9 of the radius);
  - the order of dissolution, furthest first.
- **Staged:** nothing in its timing. The camera and the clip's speeds are presentation.
- **Not claimed:**
  - The veins and lobes do not carry matter.
  - C2 gathers from every band cell at once, so the network's growth order is not a record of where it gathered first.
  - The dissolution's order is not a record of where the given matter came from.

## What the actual ecology made of it

![Keyframes: the same camera through the actual episode](images/c06-s104-keyframes.jpg)

- **A long, low body.** Colony 9's matter lay in one strip. The trunk runs from the arch's foot up the rising ground
  (the strip lies 0.34 m higher) to a low body on the strip.
- **It develops early, then holds.** Most of the band is gathered in the first two hours, so it develops then. Then it
  holds, full, for four hours while its band empties.
- **Its lobes thin almost evenly.** The record's drawdown is nearly uniform (12–44% of each cell remained at 6 h), so
  there is little asynchrony from availability.
- **It gives in two steps.** The seed gift withdraws its furthest quarter while pioneer #7 forms at its root. Over the
  next 16 minutes the pioneer's upkeep empties its store, and it withdraws to a remnant beside the pioneer.
- **Its clearest asynchrony is the withdrawal front:** tissue far from the root dissolves while tissue near it is still
  whole.

## Evidence

- **Clips** in `docs/presentation/previews/`:
  - `s104_technical_colony9-live-foraging-body-habitat_accelerated-36s.mp4`;
  - its labelled copy (world time, speed, and colony 9's store, intake, giving and band).
- **Regression.** The live page's C2 numbers for colony 9 match the nurse record exactly at 4:00, 6:30, 6:33, 6:40 and
  7:00 (store, intake, giving). Pioneer #7 forms as recorded.
- **Matter conservation.** The simulation is unchanged. The anatomy only reads C2's store and the ground's residue, and
  C2's own account (store = intake − giving) holds at every check.

## Weaknesses and open questions

- **The body is quiet in the film,** as every low, smooth sheet is in it. The tint shows its extent.
- **The young network is invisible in the film.** It is thin, and on the far side of a rise from this camera early on.
- **The time-lapse runs ×725 while it gathers, ×1785 while it holds, and ×83 while it gives.** Other residents change
  fast, and the body's own development is brief.
- **No motion of its own.** It does not breathe. A re-solve takes 0.2–0.3 s, so a restrained motion would have to be a
  drawn deformation; that was not straightforward and is left open.
- **On the live route, each re-solve is a brief hitch.** It re-solves only when C2's quantities move: during gathering
  at 1×, about once a minute.
- **Open questions:**
  - whether giving should dissolve the furthest tissue first (now), or the tissue nearest the release site;
  - whether fullness should be measured against the band's matter (now) or the store's cap.

## Process

- **Still runs:** six. Five ran from an early world time stepped to the episode (211–222 s each); one was loaded at 6:25.
  They were needed for three reasons:
  - the first cameras were framed on the network's extent;
  - the body was first solved on a flat ground, so most of it lay under the rising terrain (it now stands on the
    Habitat's own terrain);
  - the route's once-a-second timer had reset one tinted still to the native film between staging and capture. Fixed:
    the timer keeps the appearance last asked for. The 6:32 tinted keyframe was taken again, from a run loaded at 6:25.
- **Video:** one render (359 s), camera EcoV chosen at the episode time (2.3 m above the body's ground, north-east of
  its strip).
- **Simulation:** no new runs, no simulation changes, one seed.
