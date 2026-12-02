# 45 · Demand–supply recovery (B), made visible

*B was already working: a resident in need calls through the air, a resident with something to spare sends matter
through the ground, and the one in need takes it up. A visitor could not see any of it happen. This study keeps the
mechanism and makes the matter travelling legible: each parcel drawn as a small bundle moving through the tissue,
the tissue giving way around it, and the receiver taking it in at its foot.*

> **Status, 21 November 2026: prototype, for review.** Local; not committed or deployed. M5B (`/habitat/m5b`) is
> M5A2 with B drawn this way; M5B2 (`/habitat/m5b2`) draws its matter as amber (§7); M5B3 (`/habitat/m5b3`) as
> matter held in the ground's tissue (§8); M5B4 (`/habitat/m5b4`) as matter flowing through it (§9); M5B5
> (`/habitat/m5b5`) as amber-rich matter infused in it, drawn as a volume (§11); M5B6 (`/habitat/m5b6`) the same
> direction with the matter first and the tissue clear (§12); M5B7 (`/habitat/m5b7`) the same, with its geometry
> rebuilt and its matter given structure at a distance (§13); M5B8 (`/habitat/m5b8`) M5B7 refined (§14). Their
> simulation is M5A2's, step for step. M5A2 and the earlier spaces are unchanged. §10 sorts the pale dots around
> these scenes by layer.

| | |
|---|---|
| **M5B** | `/habitat/m5b`. `?supportdebug`: B drawn and listed with the ledger. `?at=N` begins N s after arrival |
| **Code** | `components/SupportLayer.jsx` (`look: 'bundle'`, SUPPORT_LOOK.bundle); `components/LifecycleLayer.jsx` (`receive`); `Habitat.jsx` (`SupportDebug`); mechanism unchanged in `lib/support.js` and `lib/lifecycle.js` (Study 42) |
| **References** | `docs/references/B1_Corrected_Logic.png` (the logic), `B2_Visualization_Grammar_Draft.png` (its look) |

## 1 · What already existed (Study 42), and was kept

| Step in B1 | In the code |
|---|---|
| **Need emerges** | Below 0.42 of its need, a standing or dormant resident calls (`callForNeed`). |
| **The cue** | Each call is a puff of kind `need` in the commons. It is information only: no matter. It calls at once, then less often and more faintly; it stops above 0.56. |
| **Cue travels** | The puffs are carried by the air and thin as they spread. A resident reads the cue where it stands, as it was a moment ago, and forgets it slowly. Receiving it is not guaranteed. |
| **Donor evaluates** | Only a standing resident, with at least 0.52 of its need, having gathered enough of the cue, and not resting from its last gift (`hearNeed`). |
| **Available supply** | What it holds above its reserve (0.48 of its need): at most 0.05, at least 0.004. Also, a resident that hears a need sends its own upkeep there, 0.005 at a time, instead of into the ground (`spendToNeed`). The reserve is never given. |
| **No transfer** | With no route through the tissue, it keeps its matter and listens again later. |
| **Moving packets** | Parcels move at a fixed speed along the tissue (`lib/support.js`): from the donor's root to its colony's hub, across strands to the receiver's hub, along its root. |
| **Deposit** | At the receiver's foot the matter is laid as residue, credited to the colony that gave it (`receiveSupport`). |
| **Uptake** | It takes it up as it takes up any residue, at the rate its state allows. |
| **Outcome** | It wakes only if its body reaches 0.55 of its need. Otherwise it stays low and may call again. |
| **Ledger** | Each colony counts `given` and `received`; parcels in transit are counted too. The world's matter stays what it began as. |

The need cue is drawn as it is in M5M4: the air's own residue, tinted rose and a little fuller where the cue is.
The receiver's posture already follows its real fill (M5A2).

## 2 · What was missing

- **The parcels could not be seen.** Each one was only a swelling, 2.6 times as wide, of a pearl thread 4 cm wide at
  16% opacity. From where a visitor stands, it showed as a faint warm glint.
- **The tissue did not respond.** Nothing else changed around a passing parcel. On arrival the parcel was gone at
  once, and a pale patch appeared at the receiver's foot a moment later.
- **The receiver's response was too faint.** Its warm glow at the foot as it takes matter in (the material cycle's
  `grow`) was scaled against a forming resident's full uptake. A dormant receiver takes up at about a third of that
  rate, so it showed about a third of the glow.
- **There was no debug view for B.**

## 3 · What M5B changes (drawing only)

- **Packets as bundles** (SupportLayer `look: 'bundle'`). Each moving parcel is drawn at its real position.
  - Its body is a soft, translucent pod lying along its route, with a defined skin and a few faint lobes.
  - It has a small, restrained warm core that shifts a little as it is pushed along.
  - Its size grows with the root of its matter: 22 cm long for a trickle of 0.005, 34 cm for a gift of 0.026.
  - It is hidden by whatever stands in front of it.
- **The tissue around it.**
  - The thread shows a little more within 0.8 m of a parcel.
  - It narrows by up to 45% just behind the parcel, as if passing it on, and relaxes once the parcel has gone.
  - Where nothing moves, nothing shows: no new pipeline is drawn.
- **Arrival.** When the simulation's parcel arrives, its bundle draws down into the ground at the receiver's foot
  over 1.6 s, where its matter now lies as residue.
- **The receiver.** The existing glow at its foot is scaled against what that resident can take in now (dormant: a
  third of a forming resident's rate; standing: half). Nothing new is added. Its posture is still its fill.
- **`?supportdebug`.**
  - Drawn: strands (blue), roots (grey), each moving parcel (an amber post with a line to its receiver), arrivals in
    the last 30 s (green rings), and need puffs in the air (rose rings).
  - Listed: B's events near the eye, the receivers, and the world's ledger: all matter, given, received and in
    transit.

## 4 · One real event (colony 6, M5B)

| World s | What happened |
|---|---|
| 132.1 | #3 is dormant at 0.27 of its need. It formed from #1's films (Study 43), and it calls. |
| 140.5 | #2 has heard the call and is above 0.52. It gives 0.0264, everything above its reserve, and is left at 0.48. Parcel 52 leaves. |
| 140.5–172.2 | The parcel travels 5.08 m: along #2's root to colony 6's hub, then along #3's root. |
| 172.2 | It arrives and is laid at #3's foot. |
| 172–175 | #3 takes all of it up, from 0.28 to 0.36 of its need. |
| after | #3 is still dormant: it wakes only at 0.55. This is a partial recovery, not a waking. |

Matter is conserved throughout. The world total is unchanged, and given equals received plus what is in transit
(listed in the debug panel, below).

![M5A2 (above) and M5B (below), the same event and seconds, from a visitor's place](images/45-support-before-after.jpg)

![`?supportdebug` at 158 s, parcel 52 on its way (its post, and a line to #3; the rose rings are need puffs): the events in world seconds, the receivers, and the ledger (all matter 9.47342 as it began; given 0.7149 = received 0.5825 + in transit 0.1324)](images/45-support-debug.jpg)

**A case with no support.** The same panel shows colony 0's #1: dormant at 0.25 of its need, it called at 82.6 s,
and nothing has reached it. No resident that heard it had enough above its reserve, or no route reached it. It stays
low, and may call again.

## 5 · Limitations

- **The receiving response is subtle and short.** A dormant receiver takes up a parcel this size in about three
  seconds. What shows is the bundle drawing into its foot and a brief warm glow at its base. Its posture does not
  change, because it is still below waking; that is its true state.
- **The parcel doubles back.** A parcel follows the tissue as laid: root, hub, root. Here it first goes 2.4 m away
  from the receiver toward the hub and then 2.6 m back. That is true to the route, but it can read as a detour.
- **The tissue's response is small.** The thread is thin, so its narrowing is slight. The bundle carries most of
  what is seen.
- **The deposit's look is unchanged.** The residue at the foot is still drawn as the pale patch.
- Only this event was examined closely. No long runs were made.

## 7 · M5B2: the matter drawn as matter (amber)

M5B's parcels could be seen, but they read as a faint disturbance of the tissue, not as a quantity of matter on its
way. M5B2 (`/habitat/m5b2`, `supportLook: 'amber'`, `components/SupportAmber.jsx`) draws the same parcels with a
richer material language taken from amber, and from the mature Core, whose amber interiors it shares. M5B is
unchanged.

**The body.**
- It is an irregular lump: a sphere moved by two scales of slowly changing noise, lying low, a little fuller toward
  its front.
- Its size is its matter: the radius goes with the cube root of the amount. A gift of 0.026 is about 12 cm across in
  radius; a trickle of 0.005, about 7 cm.

**The material.** It uses the Core's own colours and absorption (`coreGrownMaterial.js`).
- A lavender skin shows at its rim.
- Inside is honey that deepens with the thickness the eye looks through: champagne where it is thin, a luminous
  middle honey, and deep honey only at its heart.
- Flow lines run through it, as in resin set in layers. It holds sparse dark flecks and fine glints at three depths,
  and a fine crackle.
- It has a soft glow of its own toward its middle, a crisp highlight, and a little of the pale sky at its rim.
- It is not a small Core: it is one soft mass, not layered sheets, and it changes as it goes.

**Its passage.**
- **Gathering.** When the simulation sends it, it gathers at the donor's root over 1.8 s, from a loose, uneven mass
  into one body.
- **Travelling.** The ground's tissue rises around it into a low translucent cradle, open in its middle, narrower
  behind it, with ripples running back along it, and lit by what it holds. The thread's narrowing and showing from
  M5B remain. The body is squeezed in slow pulses as the tissue moves it, longer and narrower, then fuller, and what
  it holds drifts within it.
- **Arriving.** At the simulation's arrival it settles into the receiver's foot over 3.2 s: it sinks, flattens and
  spreads as a warm seep, and is gone. A dormant receiver takes up a gift this size in about 3 s.
- The receiver's posture is unchanged and still follows its fill: #3 stays dormant at 0.36.

![M5B and M5B2 at the same seconds of the same event, from a visitor's place; below, nearer: gathering, arriving, settling, seeping in](images/45b-amber-vs-bundle.jpg)

**Limitations.**
- **It is conspicuous by design.** While it lasts, a small transfer is the brightest thing nearby. Whether that is
  right in a walk, rather than in a still, is still to be judged.
- **The settling time is fixed.** It always takes 3.2 s, not the receiver's actual uptake time. Those agree for this
  parcel at a dormant rate; a standing receiver takes matter in faster.
- **Trickles were not checked.** A busy pocket's trickles (0.005 each, about every 30 s per giver) would each be a
  small lump; that was not looked at.
- **The doubling back still shows.** The route still runs root, hub, root.

## 8 · M5B3: matter held in the ground's tissue

M5B2 was seen in the habitat. Its amber read as polished, nearly spherical beads with bright highlights, objects set
down on the landscape rather than matter moving through something living. Its white route read as drawn curves.
M5B3 (`/habitat/m5b3`, `supportLook: 'tissue'`, `components/SupportTissue.jsx`) starts again from a different
idea: amber-rich matter held within living translucent tissue, not an amber stone moving along a line. M5B2 is
unchanged.

**No route is drawn.** The ground's tissue is not shown where nothing moves. Around matter moving through it, a
short stretch shows as a soft, wide, pale lilac vein, fading out within about a metre ahead and behind.

**The tissue carries the matter.** Where a parcel is, the tissue rises into a translucent swelling.
- **Its skin.** It is thin, with fibres running unevenly along the way. It is brighter where the eye looks along it,
  as a membrane is, and is warmed from inside.
- **Its shape.** It is higher and rounder at its front, lower toward the back, uneven and creased. Behind it is a
  narrower swelling, the tissue closing on what it has passed on.
- **Its squeeze.** It contracts and releases in slow pulses: longer and lower, then fuller.

**The matter in it.** It is drawn as a volume: amber-rich, absorbing as the Core's amber does.
- It is one mass with places where it gathers: three uneven, overlapping concentrations, denser and thinner within,
  with a few dark flecks.
- It is golden where it is thin, and deep honey only where it is densest, which is also where its light is warmest.
- As the tissue squeezes, the concentrations draw together; as it releases, they come apart. A thin trail of the
  matter is drawn back into the closing tissue.
- There is no hard silhouette and no specular highlight.

**Its passage.**
- **Leaving.** When the simulation sends it, the swelling rises at the donor's root, and the matter draws together
  inside it over 2.2 s.
- **Arriving.** At the simulation's arrival, the swelling opens at the receiver's foot: it flattens and spreads, and
  the matter comes apart and goes down into the ground over 3.2 s.
- What it shows is the parcel's: its size by the cube root of its matter, its route, its timing. The receiver
  stays dormant at 0.36.

![M5B2 and M5B3 at the same seconds of the same event, from a visitor's place; nearer: leaving, arriving, opening, gone; and close, from beside and from above](images/45c-tissue-vs-amber.jpg)

**Limitations.**
- **Seen from above it can read as a cell or an egg:** a translucent oval with a golden middle. From a visitor's
  height and slant this is much less so.
- **It is noticeable, not loud.** At 3–4 m it reads as a warm swelling in the ground: more present than M5B, much
  less than M5B2's bead. Whether it is enough in a walk is still to be judged.
- **It is drawn as a volume.** Each parcel's box is ray-marched in 32 steps. That is cheap for the few parcels near
  the eye, but its cost grows with how much of the screen a swelling covers.
- **The vein follows the route.** It still runs root, hub, root, so the swelling first goes away from the receiver.
- **It only shows above the ground.** The swelling is cut where the ground is, so on a slope its base meets the
  ground unevenly.

## 9 · M5B4: matter flowing through the ground's tissue

M5B3 was seen in the habitat. Its moving oval, amber middle and squeezing read as a small creature crawling over
the ground, an egg or an insect, not as matter carried by a living network. M5B4 (`/habitat/m5b4`,
`supportLook: 'vein'`, `components/SupportVein.jsx`) changes the idea, not the shape: the tissue stays part of the
ground, and the matter flows through it. M5B3 is unchanged.

**The channel is the route, and it stays where it is.** Where a parcel is, the stretch of its real route (the
donor's root, the strands, the receiver's root; `lib/support.js`) shows as a vein half sunk in the ground. The
stretch runs about 1.9 m behind the matter and 0.55 m ahead of it, fading at both ends. Nothing else of the route
is drawn, and nothing at all where no matter moves.
- **Its wall.** Translucent tissue, a little wider than high, thinning into the ground. It is pearl-lilac at its
  edges, with uneven fibres along it.
- **Fixed to the ground.** Its fibres, and its thicker and thinner places, are fixed to where they lie on the
  route. The tissue does not travel; only the matter moves through it.
- **Stretched where the matter is.** The vein swells most just behind the front, by the cube root of the matter,
  and relaxes behind it.

**The matter flows through it.**
- **Its shape.** A clear front, and a longer, uneven body behind it that thins and breaks into runs.
- **Its motion.** Warm strata in it move forward a little faster than the front. The way it goes, and that it flows,
  read even though the front moves slowly (0.16 m/s).
- **Its colour.** The Core's amber, absorbed through as much of the channel's middle as the eye looks through:
  golden where thin, honey and deeper where densest.
- **No edge of its own.** No highlight, and no silhouette: the channel's wall is its edge.

**Its passage.**
- **Leaving.** As the simulation sends it, the matter fills the channel from the donor's root over 2.2 s.
- **Arriving.** At the simulation's arrival its front stays at the receiver's foot. What is behind it draws
  together there, denser, and is taken over 3.2 s (about as long as the dormant receiver takes to take it up).
- **Unchanged.** Its route, timing and size are the simulation's: parcel 52, 0.0264, 140.5 → 172.3 s. #3 stays
  dormant at 0.36.

**Does it read as matter flowing inside tissue?** It was checked at three distances, at departure, in transit and
at arrival: close (1.3 m), low from the side, and at walking distance (3 m). It was also checked in a live
recording that follows it.
- **Close and from the side: yes.** A translucent vein lies in the ground, and amber moves inside it in uneven runs.
  The vein stays and the matter goes. There is no oval body and no yolk.
- **At walking distance.** A short warm streak in the ground, with a pointed front, along a faint channel. It reads
  as something flowing, not something crawling. But it is small: noticeable when looked toward, easy to miss
  otherwise.
- **Problems seen on the way, and fixed.**
  - Even bands of matter read as a striped caterpillar.
  - The tissue's fibres were reckoned from the matter's front, so the channel itself seemed to travel. They are now
    fixed to the ground.
  - A seam ran along one side of the tube.

![M5B3 and M5B4, the same event at the same seconds: close, low from the side, at walking distance, and at #3's foot](images/45d-vein-vs-tissue.jpg)

**Limitations.**
- **The shown stretch moves with the matter.** The channel stays where it is, but how much of it shows is reckoned
  from the front. At a distance, the lit stretch itself can be read as moving.
- **Small at a distance.** Its departure is also quiet: the matter thickens at the donor's foot over 2.2 s.
- **The route still runs root → hub → root.** The matter first flows away from the receiver.
- **The receiver's own response is faint.** The vein ends at the foot, and the arrival pools and fades there. Beyond
  that, the receiver shows only the existing `receive` glow, which is faint for a dormant receiver.

## 10 · The pale dots around these scenes

Each kind of dot was assigned to its layer by hiding one layer at a time.
- **Where and when.** The same camera place and simulated time: 142 s, the parcel just leaving #2, with #3's need
  cue about. The views were walking distance and nearer, toward #3.
- **Nothing else changed between captures.** The drawn clock was frozen and the camera re-placed every frame, so two
  captures with every layer shown differ by nothing.
- **Wind and cue.** The wind's wisps, and the need cue's tint in them, are drawn from their motion and vanish when
  the clock stops. They were compared with the clock running, in consecutive frames, against two consecutive frames
  with nothing changed.

| What | Layer | Count in view (walking / nearer) | Reads as |
|---|---|---|---|
| Ambient dust | AmbientAir | about 450 / 500 | the white specks in the air, everywhere |
| Glass shards | ScatterLayers `shard` | about 170 / 250, mostly in the sediment patches | small pale pieces on the ground |
| Trace beads | ScatterLayers `bead` | a few clusters | pale lilac spheres, some beside the route |
| A's residue | LifecycleLayer `Deposit` | patches | a pale film on the ground, not dots |
| Marine snow (A's films in the air) | DriftSnow | about 12 / none at this moment | pale specks, like the dust |
| Need cue (information) | AirWisps, its cue tint | no dots | a soft, pale haze where its puff is |
| Wind | AirWisps | no dots | soft and faint |
| B | SupportVein | the vein only, during a transfer | |

**No layer draws pink dots in these views.** Measured, every kind of dot is a pale lilac: hue 249–253°, saturation
0.20–0.33. The ground around them is a more saturated blue-violet (hue 247°, 0.39), and beside it they look
pinkish white. If there are truly pink dots somewhere else, they were not in these views.

**Flagged, not changed.**
- **Ambient dust and marine snow look alike.** This is the main confusion, and the main noise. Hundreds of ambient
  specks are the same kind of mark as A's films in the air, which are the only airborne dots that are matter. A
  visitor cannot tell which specks are real.
- **Trace beads beside the route.** Glowing spheres, some lying next to the route at #2's foot, read as droplets of
  matter. They may be taken for B's matter or A's deposits, though they are static.
- **Glass shards.** Many small pale pieces, part of the ground's texture. Little confusion; some noise around the
  sediment patches.
- **A's residue.** It makes no dots. Where it is concentrated it is still the hard-edged pale oval of Study 43 §4.
- **No dots from the rest.** The need cue and B make none, and the Bridgework arches are not involved.

![Each kind of dot outlined by the layer it belongs to, at 142 s, from walking distance and nearer. The outline colours, and the pink and blue tints marking the need cue and the wind, are markers, not the scene's colours](images/45d-dots-by-layer.jpg)

## 11 · M5B5: matter infused in the ground's tissue

After M5B4, `docs/references/M5-transmission/M5B4_ Matter Through Tissue.png` was given as the direction for the
next iteration: a translucent, material-infused tissue embedded in the Habitat, with rich amber matter flowing within
it. M5B5 (`/habitat/m5b5`, `supportLook: 'infused'`, `components/SupportInfusion.jsx`) draws it a new way rather than
adjusting M5B4's tube. M5B4 is unchanged.

**The tissue: a broad, low band, drawn as a volume.**
- **Its shape.** Around the matter, and only there, the tissue along the real route shows as a band half sunk in
  the ground: a flattened dome across. Relaxed it is about 13 cm wide; where the matter is, up to about 33 cm wide
  and 5 cm high. It thins into the ground at its sides, and the ground just beside it is a little shaded.
- **Fixed to the ground.** Its unevenness, fibres, folds and two inner layers belong to where they lie on the route,
  so the tissue stays where it is.
- **Real thickness.** Each fragment of its skin marches the eye's ray through it (22 steps, in the route's frame
  there) until the ray leaves the band or meets the ground. Its inner layers show where the eye looks along them;
  its skin is folded so the sky's light lies on it in streaks; round the matter it is a little milky.
- **Local.** It is most roused round the matter, shows a little ahead of it (0.3 m) and fades over metres behind.
  The whole route never shows at once.

**The matter: amber-rich, flowing within it.**
- **Its shape.** Densest at its front, an uneven body behind, a long thin trail.
- **Its texture.** An amber haze in uneven patches with fine strands through it, drawn out along the way and
  curling. Clear gaps between them show the tissue's lilac. The stream wanders a little across the band.
- **Its motion.** It moves through the band a little faster than its front and changes slowly, so it reads as
  flowing even at the front's 0.16 m/s.
- **Its light.** Absorbed per channel, as the Core's amber is, so it is deeper where the eye looks through more of
  it. It gives back only its own colour: amber deepening to honey, gold in its strands' cores, never more than it
  absorbs.
- **Close detail.** Fine grains in it, seen within about 2 m. Round its front, the ground takes a little of its
  warmth.

**Its passage.**
- **Leaving.** At #2's foot the matter gathers over 2.2 s and leaves.
- **Arriving.** Its front stays at #3's foot. What is behind draws together there, its marbling keeping its scale,
  the band widening a little round the foot, and it is taken over 3.2 s.
- **No recovery shown.** #3 stays dormant: 0.35 of its need just after, 0.36 once it is taken up. Recovery is shown
  only by the receiver's own `receive` glow, from its real uptake.

**Checked** at ordinary visitor places, and in a live recording walking alongside:
- **Places.** 1.9 m from #2 as the matter leaves; 2 m and 3 m from the route in transit; close (1.1 m) and low from
  the side; at #3's foot as it arrives.
- **Close and from the side.** A translucent, layered band with amber marbled through it, densest at its front. No
  capsule, no bead, no line.
- **At 2–3 m.** A tapered warm stream with a bright front, in a faint band, clearly going one way. Its strands are
  only a few pixels wide here, so it reads as an unevenly textured stream rather than as strands.
- **Cost.** 8.3 ms a frame, close to it and with it hidden alike (the display's 120 Hz): no measurable cost on this
  machine.
- **How it got here.**
  - The first band was too milky and read as a pale path on the ground.
  - Then the matter read as a glowing orange rod. It was too dense: a ray crossing many strands became opaque, and
    the strands averaged out.
  - Then it was too faint, then blotchy, because the noise was too coarse.
  - Fine ridged strands in a semi-transparent haze fixed it.
  - Its arrival at first burst into a star, because its marbling was squeezed with its body. Now only its body
    draws together.

![M5B4 and M5B5, the same event at the same seconds, from the same places: leaving #2, a visitor 2 m away, close, low from the side, at walking distance, and at #3's foot](images/45e-infused-vs-vein.jpg)

![M5B5 close: amber haze and fine strands in the band, its skin and inner layers; and reaching #3's foot](images/45e-infused-close.jpg)

**Limitations.**
- **Richness is a close-range quality.** At 3 m and beyond it is a warm stream rather than a layered tissue, and the
  band itself is faint.
- **The route still runs root → hub → root.** Here the hub lies at the Bridgework's base, so the matter is seen
  flowing under that structure's skirt and back. It is the support network's route, not the arches'.
- **The band is a sunk dome.** On a cross slope one side sinks into the ground more than the other.
- **Cost on other machines.** It is a ray march over the band's area on screen (22 steps, about six noise lookups
  each), unmeasured on weaker GPUs. At most 6 transfers are drawn, the nearest first.
- **Tuned on one event (parcel 52).** Smaller gifts are drawn thinner, by their matter, but were not checked
  separately.

## 12 · M5B6: amber flowing through clear tissue, the matter first

M5B5 was reviewed. Its tissue was too milky and foggy. Close up, its pale ribbon and fairly even beige interior could
read as a soft organism crawling, not as matter carried by tissue. M5B6 (`/habitat/m5b6`, `supportLook: 'flow'`,
`components/SupportAmberFlow.jsx`) keeps M5B5's direction and reverses its order: the matter first, the tissue clear.
M5B5 is unchanged.

**Why M5B5 read as a body.** Two things together:
- **It was milky and pale.** Its tissue was a milky volume with a pale skin, enveloping the matter.
- **It travelled with the matter.** How much of the tissue showed, and how wide and full it was, followed the matter:
  it rose just ahead of it, was widest round it and faded behind. The visible thing, a pale swelling with a warm
  middle, moved as one.

**The tissue: clear, continuous, staying where it is.**
- **No milk.** There is no milky volume. The tissue shows only as a clear membrane does: a thin rim where the eye
  looks along it, the sky's light in a few streaks on its folds, and a little shade where it lies in the ground. One
  clear inner membrane shows only where the eye looks along it.
- **Shown a long way round the matter, faintly.** About 1.2 m ahead and 4 m behind, so the matter is always seen
  inside a continuous tissue, not as a thing with an edge.
- **Its outline stays.** The band's width barely changes with the matter (+3.5 cm half width at most); its outline on
  the ground, its folds and its inner membrane are fixed to the route.
- **Stretched where the matter passes.** It is a little thicker there (up to 3 cm), its folds deepen, and on its
  crest a few fine highlights show the volume beneath, then relax.

**The matter: layered amber, moving.**
- **Two layers at different speeds.** Below, its body: honey-gold, denser, slower. Above, veils: champagne, thinner,
  with fine strands, faster. They slide over each other, which gives it depth and shows it flowing.
- **Its tones.** They run along the flow from champagne through honey-gold to a deeper amber.
- **Inclusions.** A few small dark inclusions, and faint dark flow lines.
- **Light.** It gives back only its own colour, never more than it absorbs: thin, nearly all, lit through; thick,
  less, so it is deep as honey is. It absorbs more gently than the Core's amber, whose ratio turned all its depth
  orange.
- **Its front.** Its leading edge is ragged and layered: broad fingers, the veils a little ahead of the body. It is
  fullest a little behind the edge and thins to a long trail. There is no rounded head and no cut edge.

**Its passage** is M5B5's.
- **Leaving.** It gathers at #2's foot over 2.2 s.
- **Arriving.** It draws together at #3's foot and is taken over 3.2 s.
- **#3.** It stays dormant at 0.35 of its need.

**Checked.**
- **Places.** The same places and seconds as M5B5, side by side, and two moving sequences, also side by side: walking
  alongside at about 2.5 m for the whole event, and following close (about 1 m) for 14 s in transit.
- **Close.** Translucent champagne and honey-gold matter with fine veils, a few dark inclusions, inside a clear
  membrane. In motion its veils slide over its body and its strands draw out along the way. It reads as matter
  flowing in tissue. M5B5 beside it reads as a glowing orange cushion.
- **At 2–4 m.** A slender golden stream with a ragged front, quieter than M5B5's and still directional. The tissue is
  hardly seen there, by intent.
- **How it got here.**
  - The first M5B6 was a saturated glowing yellow: everything returned all it absorbed.
  - Then it was muddy. Its dark lines grew into cracks where the matter drew together at #3's foot.
  - Then its front was a straight cut across the band.
  - Lower albedo where it is thick, gentler absorption, fewer dark marks, brighter veils and a layered, fingered
    front fixed these.

![M5B5 and M5B6, the same event at the same seconds, from the same places](images/45f-flow-vs-infused.jpg)

![M5B6 close: champagne and honey-gold matter, finer veils above, a few dark inclusions, in clear tissue; and reaching #3's foot](images/45f-flow-close.jpg)

**Limitations.**
- **Quieter at a distance.** At 3–4 m it is a slender golden stream: more elegant than M5B5's, but less loud.
  Whether it holds a passing visitor's eye is still to be judged.
- **Its strands can read as light.** Close, their bright curling lines are a little like caustics, light more than
  substance. The dark inclusions and honey depth hold them to matter, just.
- **The lit stretch still moves.** The tissue is clear and shown over a long stretch, but that stretch is still
  reckoned from the matter: far behind it, the tissue's faint rim fades out as the matter goes.
- **Unchanged from M5B5.** The route (root → hub → root, under the Bridgework's skirt), the sunk dome on cross slopes,
  and the cost (a 22-step ray march, unmeasured on weaker GPUs) are as before.
- **Tuned on one event (parcel 52).**

## 13 · M5B7: amber flowing in the substrate

M5B6 was reviewed from a visitor's place, and three things were still wrong:
- **A light strip at a distance.** From 2–4 m, its matter collapsed into a fairly uniform, bright, narrow streak.
- **A geometric path, worst at bends.** The way it went looked too geometric, especially round the bend beneath the
  Bridgework.
- **A strip lying on the terrain.** Its tissue sometimes looked like a translucent strip lying on the ground.

M5B7 (`/habitat/m5b7`, `supportLook: 'substrate'`, `components/SupportSubstrateFlow.jsx`) keeps M5B6's direction and
answers each. M5B6 is unchanged.

**The bend, inspected.** The rendered geometry was read back from the mesh and drawn from above over the route's own
samples (below). Six things were found:
- **The route itself (topology; the simulation's).**
  - The route runs root → hub → root. Parcel 52 goes from #2's foot 1.88 m to colony 6's hub, then 3.20 m back
    along #3's root.
  - At the hub it turns back 156°.
  - Near the hub the two roots run about 24° apart, so over about 0.5 m they overlap.
  - The hub (18.4, −12.4) lies under the Bridgework's skirt.
  - This is `lib/support.js`'s routing: every root goes to its colony's hub. It is real, and M5B7 does not hide it
    (see below).
- **Segment interpolation (drawing).** The roots are smooth curves sampled every 0.19 m, turning up to 15° at each
  sample. M5B6 placed its rings by straight interpolation between samples, so its edges kinked at every sample.
- **Local orientation (drawing).** Each cross-section was set square to the way found ±4 cm about it, within one
  segment. At the hub it turned 156° from one ring to the next: the strip folded into a wedge with a straight, cut
  end. This is the "box" seen there.
- **Width (drawing).** The width was the same all along, a ribbon.
- **Transparency (drawing).** Where the two roots overlap, two layers of tissue are seen through each other.
- **Terrain (drawing).** Each cross-section was level, so on a cross slope one side floated and the other sank.

![The band's rings and edges round the hub at 153.6 s, read from the mesh, over the two roots' samples: M5B6 above, M5B7 below](images/45g-bend-geometry.jpg)

**The tissue's geometry.**
- **Each segment on its own smooth curve.** Each segment (a root, a strand) is drawn as its own strip, along a
  Catmull-Rom spline through its samples. Its way turns continuously, and it stays within millimetres of the route.
  The matter's place on it is its place on the route.
- **A node at a hub.** Where segments meet, each runs 0.14 m past the hub and closes in a rounded end, and the tissue
  is fuller round the hub (up to +45%). The branches join in a node, as roots in a knot, where the matter gathers and
  turns. No detour is drawn, nothing is moved off the route, and the overlapping ends count half.
- **On the ground's own slope.** Across, it is a dome on the ground's slope there, found either side. Only its part
  above the ground is built.
- **Varying in depth.** Its base lies 1.8–5.2 cm below the ground, varying along it: in places only a low, wide arc
  shows, in others it stands fuller.
- **Varying in width and height.** Both change along it, in places that stay where they are.
- **Embedded.** Near the ground its skin takes the ground's tint and grain. Beside it, the ground is lit a little on
  the side toward the sky's light and shaded on the other, as ground is that rises over something in it.
- **As before.** The tissue is otherwise M5B6's: clear, shown faintly a long way round the matter, stretched where it
  passes (now up to 4.2 cm higher).

**The matter, with structure at more than one scale.**
- **A leading mass, whole.** Its front is a little wider and dense, and darker where it is densest: honey to deep
  amber, giving back less. Its edge is ragged and layered.
- **Concentrations behind it.** Behind the mass the matter comes apart into concentrations of different sizes, wider
  and denser places joined by thinner, narrower ones, carried with the flow. The trail beyond breaks into patches
  and wisps, never a line.
- **Two streams.** A deep core and a pale champagne veil, mostly to either side of each other, so they read apart
  even at a few metres. They wander, cross and part, at different speeds.
- **Its colour is its depth.** Champagne where it is thin, honey, deep amber where it is densest. Where it is thick
  it gives back less, so the dense matter leads and the thin trails, by tone as by light.
- **Strands only where they can be seen.** Its veil's fine strands are drawn as strands only close up. Further off
  they are its haze, so they no longer add up to bright lines.

**Its passage** is M5B6's. The same event: #3 stays dormant at 0.35 of its need.

**Compared** with M5B6 at the same seconds and places: a visitor 3 m away, close and low from the side, from above
(a camera of its own, the colony's films hidden for it), and the bend beneath the Bridgework. The bend was also
recorded moving, both side by side.
- **The bend.**
  - M5B6: a bright strip runs into the hub, folds into a box and leaves.
  - M5B7: the matter runs into a rounded node, gathers there, and leaves along the other root.
  - Both tissues curve continuously.
- **From above.** M5B7 is a rounded knot of tissue with an amber mass in it. M5B6 is a strip with a cut end.
- **Low, from the side.** M5B6 is a white-gold strip of light. M5B7 is an amber band, mottled and darker where it is
  dense.
- **At 3 m.** M5B7 is a slender stream still, but of substance: a deeper, uneven mass leading thinner matter. It is
  not a bright, even line, and it is quieter than M5B6.
- **Close (1 m).** Marbled honey and champagne, a few dark inclusions, inside clear tissue lying in the ground.
- **Cost.** 1.3 ms a frame close to it on this machine (9.7 ms against 8.4 ms with it hidden). It was 4.4 ms until
  the matter's slowly changing terms were found once per fragment, not at each step.

![M5B6 and M5B7 at the same seconds and places: 3 m, 3 m toward the hub, low from the side, from above, the bend beneath the Bridgework, close](images/45g-substrate-vs-flow.jpg)

**The route, reported separately (not changed).** Within a colony, B always goes through the colony's hub. For
#2 → #3 the matter goes 1.88 m away from #3 to the hub, beneath the Bridgework, and 3.20 m back: 5.08 m for two
residents 1.6 m apart, a 156° turn at the hub. M5B7 draws this honestly, as a junction where the matter turns. Only
a change to `lib/support.js` would make it reach #3 more directly, for example a root joining roots, or a hub
between residents. That would change the simulation's travel times and the timing of arrivals, so it is left as a
decision to take.

**Limitations.**
- **Still a stream at 3–4 m.** It is a slender stream of substance rather than a strip of light. Its two streams and
  concentrations are only partly legible there, since the eye looks along a band a few centimetres high. Close up
  they read fully.
- **Quieter at the node.** Its matter is quieter than M5B6's; in the shade beneath the Bridgework, on its way into
  the node, little more than its trail shows for a moment.
- **The node is a drawing of a junction.** Where both segments' ends overlap, the tissue is seen twice; the overlapping
  ends count half, but the overlap of the two roots near the hub is real and is drawn so.
- **Only above the ground.** Its depth is a drawing of depth: nothing beneath the ground's surface is seen.
- **The shown stretch is still reckoned from the matter**, as M5B6's.

## 14 · M5B8: M5B7 refined

M5B8 (`/habitat/m5b8`) is M5B7's component (`components/SupportSubstrateFlow.jsx`) drawn with `SUBSTRATE8`. M5B7 is
unchanged.

**What was wrong, and why.**
- **An amber egg at the hub.** At the hub the tissue swelled into a node and each segment closed in a rounded end.
  Where the two roots lie over each other near the hub, the matter and the tissue were drawn twice. The matter
  gathered into an oval there.
- **A narrow streak at 2–4 m.** The matter was a short dense head with only faint trailing matter behind it, so its
  concentrations varied matter too thin to be seen from there.
- **Glassy highlights and angular shapes.** These were isolated layer by layer at the same camera and simulated time,
  the clock frozen and the camera held: near the ground at 150 s, the hub from above at 153.6 s, 3 m away at
  162 s.
  - **Mostly not B.** Nearly all the glassy highlights (about 23–25 thousand pixels in each view) are the bright rims
    of the large translucent forms over the hub: the scatter's `bloom` layer. Next come the residents' rims (3–5
    thousand) and the Bridgework and glass shards (under 2.3 thousand). The angular pieces beside the route are the
    scatter's glass shards.
  - **B's own share was small.** About 0.6–1.4 thousand pixels: its skin's sheen and rim, and the cut, tongue-like end
    of a segment at the hub. Only B's were changed.

![Glassy highlights by layer, the same camera and simulated time: near the ground, the hub from above, 3 m away (bright: the highlights a layer makes; faint: all it draws)](images/45h-highlights-by-layer.jpg)

**What M5B8 changes.**
- **At a hub.**
  - No swelling.
  - Past the hub, each segment's end sinks into the ground rather than narrowing to a rounded end.
  - Near the hub each segment's tissue counts half, since both lie there. Its matter, drawn by one segment only,
    counts full, except past the hub, where both ends hold it.
  - So the matter passes through the junction and does not gather there.
- **The matter.**
  - Its body is longer behind the leading mass, and comes apart into concentrations of different sizes with clear
    intervals between them.
  - Its deep core and pale veil lie apart in its height. The veil is a little fuller and runs on through the
    intervals.
- **The skin.** Its sheen and rim are about a third of M5B7's.
- **Small transfers.** The tissue shows as much as the matter passing rouses it: by the square root of its share, at
  least 0.35. A small gift no longer shows a tube that is mostly empty.

**Compared** with M5B7 at the same seconds and places: parcel 52 at 3 m, near the ground, close, and the hub from
above and from 2.3 m; and a fifth-sized transfer, parcel 51 (0.005, colony 5).

![M5B7 and M5B8: parcel 52 at 3 m, near the ground, close, the hub from above and from 2.3 m; parcel 51, a fifth of 52](images/45h-b8-vs-b7.jpg)

**Limitations.**
- **At 3–4 m it is still a slender stream.** Its concentrations and intervals now read there. Its two layers mostly do
  not, since the eye looks along a band a few centimetres high.
- **Small transfers are faint.** At 0.005, a parcel is a faint amber passage at walking distance: true to its
  matter, easy to miss.
- **The environment's highlights are as they were.** The forms over the hub and the glass shards beside the route
  are unchanged; whether to quieten them is a separate choice.

## 6 · Media

In `docs/presentation/final/media/`:
- `m5b_experience_need-donor-packet-uptake_colony6_speed2x.mp4`: the event from a visitor's height, world 134 → 186
  s at 2×.
- `technical_m5b_supportdebug_packet-route-ledger_colony6_speed2x.mp4`: the same with `?supportdebug`, from above. The
  panel is not in the video; it is in the still above.
- `m5b2_experience_amber-transfer-and-uptake_colony6_speed1.2x.mp4`: M5B2, the same event recorded live from a
  visitor's place following it with the eye, world 140 → 185 s in 37 s (about 1.2×: the simulation was set a little
  faster to make up what recording costs it). The amber gathers at #2's root, is carried through the tissue, and
  settles into #3's foot.
- `m5b3_experience_matter-held-in-tissue_colony6_speed1.2x.mp4`: M5B3, the same event recorded live the same way as
  M5B2's. The tissue rises around the matter at #2's root, carries it, and opens at #3's foot.
- `m5b4_experience_matter-through-tissue_colony6_speed1.4x.mp4`: M5B4, the same event recorded live from a visitor
  walking alongside it, about 2.5 m away. World time runs 139.0 → 190.6 s in 38 s, about 1.36×. The matter leaves
  #2's root, flows through the channel to the hub and back toward #3, draws together at #3's foot and is taken
  up.
- `m5b5_experience_matter-infused-in-tissue_colony6_speed1.4x.mp4`: M5B5, recorded the same way as M5B4's. World
  time runs 139.0 → 190.8 s in 38 s, about 1.36×. The matter gathers at #2's foot, flows marbled through the band to
  the hub and back toward #3, draws together at #3's foot and is taken up.
- `m5b6_experience_amber-flowing-through-tissue_colony6_speed1.4x.mp4`: M5B6, recorded the same way. World time runs
  139.0 → 190.3 s in 38 s, about 1.35×.
- `compare_m5b5-vs-m5b6_walking-alongside_colony6_speed1.4x.mp4`: M5B5 (left) and M5B6 (right), each walking
  alongside the whole event at about 2.5 m, side by side; world 139 → 190 s in 38 s, about 1.35×.
- `compare_m5b5-vs-m5b6_close-follow_colony6_speed1.07x.mp4`: the same two, following the matter close (about 1 m)
  in transit; world 147 → 162 s in 14 s, about 1.07×.
- `compare_m5b6-vs-m5b7_bend-under-bridgework_colony6_speed1.07x.mp4`: M5B6 (left) and M5B7 (right), the bend
  beneath the Bridgework from one fixed visitor's place 2.3 m off, as the matter comes in to the hub, turns and goes
  out along #3's root; world 148 → 162 s in 13 s, about 1.07×.
