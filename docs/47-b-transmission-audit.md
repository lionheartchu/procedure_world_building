# B: material transmission, audit and directions (B01/B02)

*2026-11-26. This is a read-only audit: nothing in B was changed.*

- **Baseline:** `/habitat/e01t`. B is drawn as in m5b8 (`supportLook: 'substrate8'`, `components/SupportSubstrateFlow.jsx`).
- **Evidence:**
  - `images/b01-current-sequence.jpg`: colony 6, seed 12. #2 gives to #3, and #1 gives later, from walking distance.
  - `images/b01-current-parcel-views.jpg`: the parcel low, from above, and at walking height.
  - A code read, with file:line references below: LC `lib/lifecycle.js`, SP `lib/support.js`, SSF `components/SupportSubstrateFlow.jsx`, LL `components/LifecycleLayer.jsx`.

The concern: B can feel as though energy is being drawn out of a resident. The bright amber is more active than the residents, and the causal chain of giving, passage and receiving is hard to read. The audit agrees, and finds specific causes in the drawing.

## 1. What the simulation does

**The donor's matter.**
- **Upkeep:** a standing resident spends need/2500 per second, laid once a second in a ring round its foot (LC:169, 581–584, 753–755).
- **When it gives:** a gift goes when all of these hold:
  - it is holding;
  - fill ≥ 0.52;
  - it is rested;
  - its gathered need ≥ 0.0015;
  - it has heard a caller (LC:859).
- **How much:** min(0.05, body − 0.48·need). Nothing is given below 0.004 (LC:860–861).
- **At the send, all in one step:** the body loses the amount, it rests 60 s, and its need dose resets (LC:869–874). It then stands at 0.48 and keeps paying upkeep.
- **The trickle:** while it hears a need, its upkeep is gathered into `toGive` instead of the ground, and sent at 0.005 (LC:884–908). In practice that is about every 40 s.

**Preparation.**
- **Gift:** no commit state. It goes in the same step that crosses the threshold.
- **Trickle:** `toGive` is a real accumulation of matter. It is counted in the body's ledger (LC:1990).

**Route and tissue.**
- **Hubs** are colony centres. Strands join hubs under 9 m apart, and roots run from each foot to its hub (SP:129–237). The tissue is built when first used; "grown before arrival" (SP:14–15) is narrative.
- **Routing** is the shortest path (SP:240–264). Within one colony every route is root → hub → root. Colony 6's #2 → #3 runs 1.88 + 3.20 = 5.08 m, turning 156° at the hub, for residents 1.6 m apart.
- **What the network does in the simulation:** only connectivity (no route, no gift) and delay (length / 0.16 m/s).
  - It has no capacity, congestion or loss.
  - Nothing depends on the amount.
- **Drawn:** only around a moving parcel, 4 m behind and 1.2 m ahead of it (SSF:44–45).

**The parcel.**
- **Simulated:** a point with an amount, at a fixed 0.16 m/s for every amount (SP:317).
- **Drawn as an amber stream:**
  - its density follows the amount, capped at 1.6× #2's 0.026;
  - its girth follows the cube root of the amount;
  - its length, its 1.9 m trail, an inner pattern flowing 0.2 m/s ahead of the front, and its 2.2 s gather and 3.2 s absorb are all fixed (SSF:90–92, 220–231, 585–640);
  - it is pure emission, unfogged, and only the 4 nearest transfers are drawn (SSF:106, 368, 478–499).

**Arrival.**
- The parcel ends at the receiver's foot. It is laid there as ordinary residue within 0.22 m (LC:914–946).
- **No addressee is kept:** its source is "support from colony n". The addressee only gets records (`supportIn`, `supportedAt`); nothing enters its body directly.
- **Uptake** is the ordinary take-up. A dormant resident takes up at most about 0.01 of matter per second (LC:1297ff, 731, 745).

**Interception and waking.**
- **Who can take it:** any resident whose reach covers those cells shares it: holding residents within 0.8 m, dormant ones within 0.8 → 1.6 m.
  - The donor itself could take it back if it is near enough.
  - Neighbouring colonies may take it as foreign residue.
  - Left 22 s, it may help a new resident form (LC:236, 251–256, 1302–1376).
- **Waking:** a receiver wakes as soon as its fill reaches 0.55. It then stands with at least half a hold before it may release, and it stops calling at 0.56 (LC:172, 767–776). From #3's 0.28 that takes at least two full gifts.

**Above and below the terrain.**
- **The band is drawn entirely above the ground.** It is built only above the local ground plane, and its ray-march stops at the ground (SSF:57–58, 283, 641–708).
  - It stands 1.6–3.2 cm (plus its swell) above the ground and is about 10–14 cm wide.
  - Simulated parcel points sit 1.2 cm above the ground (SP:90).
- **Colours:** amber in transit (champagne #E9C07E, honey #D99A3E, deep #A8581A, inclusion #5A3018), with a honey halo on the ground beside it.
- **Uptake glow:** a warm glow (#EBDBB6) on the receiver from its foot up, from any uptake, not only support (LL:1511–1518).

**Ledger.**
- Matter is conserved by construction: given = received + in transit.
- The B03 issues are confirmed in code:
  - `heard` sticks, so gifts can follow a receiver that has woken;
  - delivered matter is shared residue;
  - `responses[].from` is miscredited;
  - a parcel arriving after its addressee has ended is still laid as residue.

## 2. What is drawn, and where it misleads

1. **The matter changes identity in transit.** The same matter is pale films and snow in A, violet-silver residue in the ground (A02), and self-lit amber only while it travels. Its colour flips on arrival.
2. **It reads as energy, not an amount.** A point carried at 0.16 m/s is drawn as a stream metres long whose inside flows faster than its front, on the render clock. It is the most active thing in view (`images/b01-current-parcel-views.jpg`).
3. **Giving is not on the donor.** Its body loses the matter at once and shows nothing. The matter appears later in the ground at its root. The only consequence on its body is a slow recline over the next 10–20 s, as its fill falls from above 0.52 to 0.48, and nothing links that recline to the gift.
4. **Arrival reads as a private injection,** a fixed 3.2 s absorb and a glow on the addressee. The simulation lays unaddressed, shared, rate-limited residue at its foot.
5. **The uptake glow is not B's.** It shows any uptake.
6. **Partial recovery is invisible.** The recline target is saturated below 0.35 fill: 0.28 → 0.36 moves it 0.500 → 0.498. Waking has no moment of its own; dormant and holding share one fill-driven posture.
7. **The tissue said to be "in the ground" lies on it,** and shows 1.2 m ahead of the matter, a route before anything travels it.
8. **The route within a colony is a detour.** Root → hub → root, turning back 156°, is drawn faithfully, and reads as a strange errand (B03).

## 3. What can be drawn truthfully

- **Gathering:**
  - *Gifts:* the simulation has no preparation, so none is drawn. What is real:
    - the need being heard (the e01s/e01t warm sheen, already drawn);
    - at the send, the body losing the amount at once, which can show as matter leaving its lower membrane into its foot as the parcel sets out;
    - afterwards, the slow recline it already shows.
  - *Trickles:* `toGive` is a true gathering. The lower membrane can fill with it and empty when it is sent.
- **Transmission:**
  - a body of matter whose size is its amount, moving at the simulation's speed with nothing faster inside it;
  - lit and fogged like the rest of the world;
  - not shown ahead of where the matter is.
- **Assimilation:**
  - arrival as matter laid into the shared ground at the receiver's foot, in A02's material, the same as any residue;
  - uptake thinning that patch, whoever takes it;
  - the receiver's body fuller as its fill rises; partial recovery stays partial;
  - waking drawn only when the stage changes.

## 4. Two directions

Both remove amber entirely. Both draw the matter as one pearlescent substance, liquid nacre: silver, lavender and deep violet undertones; cohesive and slightly viscous; thin-film colour at grazing angles; no emission.

### A. A body of nacre in passage

Matter as one cohesive, slightly viscous body moving inside the root tissue.

- **Gathering:**
  - *At a gift:* a pearlescent fullness low in the donor's membrane drains into its foot as the body sets out, over the time it spends in the first half metre of root (about 3–4 s).
  - *At a trickle:* the same fullness gathers with `toGive` and drains when it is sent.
- **Transmission:**
  - its volume is the amount, so 0.005 and 0.05 differ visibly;
  - its front is a soft rounded meniscus; there is no trail and no inner flow;
  - the tissue swells round it and relaxes behind it.
- **Assimilation:** at the foot the body slumps into a small pool of the same nacre, which soaks into A02's ground deposit. The pool thins as residue is taken up, and the receiver's lower body grows fuller with its fill.
- **Reads as:** a definite thing carried, easy to follow.
- **Risk:** an object crawling over the ground for 30 s. M5B3's "crawling blob" was rejected, and M5B5's band drifted "milky → crawling".

### B. The tissue carries it

No separate object. Where the matter is, the root tissue changes state.

- **Gathering:** at a gift, the donor's foot and the start of its root cloud with nacre, continuous with its lower membrane. The trickle is as in A.
- **Transmission:**
  - a length of tissue proportional to the amount fills with nacre (swelling slightly, translucent, clouded) and advances at 0.16 m/s;
  - behind it the tissue clears slowly, leaving a faint trace of passage (what disappears still participates);
  - ahead of it, nothing.
- **Assimilation:** at the receiver the filled length empties into the ground as a shared patch in A02's language; uptake thins it; the receiver grows fuller, as in A.
- **Reads as:** sap or lymph moving through a living network, mycelial redistribution rather than a parcel.
- **Risks:**
  - the direction of travel needs a readable front;
  - a trickle's filled length is short (about 1/5 of a gift's) and may vanish at distance;
  - drawing more of the path exposes the hub detour.

## 5. Recommendation

**B, with A's front.** The tissue carries the matter as a filled length, and its leading end is a slightly denser, rounded meniscus, so the direction of travel reads without becoming a creature.

- **Aesthetic:** restrained and integrated. Nothing glows. The matter keeps one identity from donor to ground (nacre → A02's silver-violet), distinct from the air's iridescent folds by its density, its place in the ground and its slowness.
- **Ecological:** truthful to the simulation:
  - the network shows connectivity and delay and nothing more;
  - the amount sets the filled length and density;
  - arrival is shared ground matter;
  - recovery stays partial.
- **Cost to the donor:** shown by its own body (fullness leaving, then its recline), not by an effect leaving it.
- **Technical:** moderate, and contained to drawing.
  - *SSF:* replace the emissive amber with an absorbing and scattering nacre model under the scene's fog, drive the filled length from the amount, remove the 1.2 m lead and the faster inner flow, and let the band settle partly below the surface where the ray-march allows.
  - *Donor and receiver:* fullness through the film material, the way the e01s sheen works (alpha and pearl, low in the body).
  - *Arrival:* A02's residue already draws the delivered matter. B adds only the moment the tissue empties into it.
  - *Waking:* a small posture change when the stage changes.
  - *Unchanged:* the simulation, routing and accounts. Performance should be similar, since the band is already ray-marched.

## 6. Decisions before implementation

1. Direction B (with A's front), or A?
2. **The hub detour.** Draw the full root → hub → root path, or let the filled length fade out under the hub and in again, so the eye follows donor to receiver? Changing the routing itself is a simulation question (B03).
3. **Arrival as shared ground.** Is it right to show B's delivery as matter laid into the shared ground near the addressee, which the addressee is usually first to take, rather than delivered into it? This is what the simulation does.
4. **Waking.** Should waking (fill ≥ 0.55) get a distinct, slow change of its own, such as the dormant fold opening, so that it is legible when it comes?
5. **Colour.** Amber is removed from B's first study entirely, and the warm uptake glow is replaced with pearl fullness. Gold is kept provisionally for mineralised death traces.

## 7. First material study: `/habitat/b01` (2026-11-26, rejected)

The user chose direction B, with reference images: mother-of-pearl for its angle-dependent silver-lavender sheen, chalcedony for its translucent depth and cohesion, and an advancing-saturation diagram for a localized fullness with a coherent front and gradual clearing behind.

b01 = e01t + `supportLook: 'nacre'` + `matterLook: 'nacre'`. It changes drawing only: the simulation, routing and accounts are unchanged. Evidence:
- `images/b01-nacre-first-study.jpg`;
- the clip `compare_e01t-vs-b01_nacre-transmission_colony6_speed2x.mp4` (2×, frame-stepped, with a state strip).

**In passage** (`SupportSubstrateFlow` NACRE):
- **Material:** liquid nacre within the root's tissue. No emission: it gives back the sky's light, milky pearl where thin and lavender to violet in its depth. It is absorbed as it thickens and fogged like everything else.
- **Sheen:** a nacre sheen at grazing angles only (silver-lavender, a faint blush, a faint green), never a rainbow.
- **Filled length:** 1 m for #2's 0.026, by amount^0.6, so a 0.005 trickle fills 0.37 m.
- **Shape:** a coherent rounded leading edge, nothing drawn ahead of it, and the tissue clearing over about 1.4 m behind. Its inner clouding is broad and travels with it, with nothing moving faster than the matter.
- **Placement:** the band lies lower and further into the ground than M5B8's.

**Leaving and arriving** (LifecycleLayer `matterLook`, through the membrane's existing uptake channel):
- **Donor:** at a send, a milky nacre fullness low in its sheet drains into its foot while the parcel is in its first 0.8 m of root, and the matter is seen leaving the foot. The spending it gathers for a trickle (`toGive`) fills it as it gathers. Nothing is drawn before a gift.
- **Receiver:** the matter arrives into the shared ground at its foot, pools briefly and is taken up (A02 draws the residue). Its foot fills from below with the same nacre while it takes it up, instead of the warm glow.
- **Accents:** A's warm accents (films leaving, old contours) are unchanged.

**Checked:**
- Colony 6's #2 → #3 at walking distance (4–5 m) and close (1–1.5 m).
- The parcel low and from above.
- No shader errors; lint and build pass.
- GPU time at the same moment with 10 transfers moving: b01 12.0 ms, e01t 14.6 ms (median).

**Seen:**
- It is quiet at walking distance: pale matter in the ground at about the brightness of the residents' own membranes, so it no longer outshines them.
- Its front and its arrival read clearly near; its departure from the donor's foot reads within about 2 m.

**Not yet:**
- **Waking:** no moment of its own (#3 does not wake in this window; it needs two more gifts).
- **The hub detour:** drawn faithfully, root → hub → root.
- **Partial recovery:** still only the body's presence (+0.07); posture is saturated below 0.35 fill.
- **Arrival pool:** at #3's foot it reads a little like a soft bloom.
- **Core tint:** the core leans slightly blue in some light.

**Rejected (2026-11-26, after the user's walkthrough).**
- The transmission read as a thick, milky, crawling mass. Its rounded volume called up mucus and worms.
- It was hard to tell apart from membranes, residue and ground.
- The amber it replaced, though too saturated and heavy, was clearer in direction and easier to recognise.
- `/habitat/b01` is kept as a record. Its liquid-nacre geometry is not continued.

## 8. Revised direction: the champagne filament, `/habitat/b01b` (2026-11-26, rejected)

The visible transmission is an optical manifestation of matter moving through the tissue, not a literal body of liquid.

b01b = e01t + `supportLook: 'filament'`: e01t's own renderer (M5B8), kept for its route, its elongated directional flow and its event bindings, with new constants (`SupportSubstrateFlow` FILAMENT). Drawing only. Donor and receiver are as in e01t; their body responses are deferred.

**Form:**
- Slender and close to the route: about 7.5 cm across, against M5B8's 12.
- No swelling at its head and no tube.
- A soft leading edge that tapers over 0.35 m.
- An even body that is longer for more matter rather than thicker: 0.9 m for #2's 0.026, 0.4 m for a 0.005 trickle.
- A trail that resolves gradually over about 1.6 m.

**Colour:**
- Warm pearl where thin, champagne, and a deeper champagne where dense, a step warmer than the references, which read white at its brightness.
- Its veil is pearlescent mauve (#BDA6BC); its few inclusions and its settling are dusty violet (#82729F).
- No orange, a much smaller halo, quieter strands and glints.

**Light:**
- It is mostly its own restrained light, and absorbs only lightly.
- The first pass, drawn with M5B8's balance, read as a dark olive streak: its light was too weak for how much it absorbed.

**Motion:** nothing runs ahead of the matter. Its inner pattern drifts at 0.02 m/s instead of M5B8's 0.2 m/s faster than its front, and the tissue shows only 0.25 m ahead of its tip.

**Arrival:** the matter draws to the receiver's foot, as the simulation delivers it, and settles there wider and flatter in the residue's dusty violet as it fades, matter laid there rather than injected.
- The receiver's own warm uptake glow (B02, e01t's) is unchanged. Without the amber it now shows as a soft pale cloud at the foot. It belongs to the deferred receiver work.

**Checked:**
- A matched board against e01t and b01 (`images/b01b-champagne-filament-board.jpg`) at 4–5 m and 1–1.5 m, low and from above, over pale crust and dark ground, leaving the donor and arriving.
- One continuous 1× clip of a visitor approaching and passing the transfer (`compare_e01t-vs-b01b_champagne-filament_approach-and-pass_colony6_realtime.mp4`).
- GPU time at the same moment: b01b 9.27 ms, e01t 9.42 ms. No shader errors; lint and build pass.
- The board's b01b column predates a last small adjustment (about 15% more light, and a darker arrival); the clip shows the final.

**Seen:**
- It is noticeable at walking distance as a slender pale-champagne streak leaving the donor and running along the route, less saturated than the amber but readable.
- Its direction is clear from the tapered tip and resolving trail.
- Up close it is delicate and lies in the tissue.
- It is told apart from the air's folds by place (in the ground) and form (a line, not a fold); from membranes by its warmth and line; from residue by its motion.

**Open:**
- The receiver's warm glow reads as a bloom without the amber (deferred).
- Visibility at more than 6 m is unchecked.
- The hub detour is drawn faithfully (B03).

**Rejected (2026-11-26, the user's review).** It read as a small, blurred white light travelling across the ground, with almost no internal structure, optical depth or distinctive material character. Restraint is not a requirement for every material to be pale, blurred or low-contrast. b01b is kept as a record.

## 9. Optical material exploration: `/habitat/b01c`, `b01d`, `b01e` (2026-11-26, reviewed)

B as **optically active matter**: the most concentrated of the world's material states. E01 is dispersed atmospheric signal; A, discrete airborne material; A02, settled ground matter; B, concentrated matter passing through the tissue. It should be noticeable at ordinary walking distance and reveal more up close. The references (refractive glass, dichroic glass, thin-film interference, precious opal) were used for their optical qualities only.

Each candidate is e01t + one `supportLook`. Drawing only: the route, the amount, the timing, the departure and the arrival are the simulation's, unchanged. Donor and receiver are as in e01t; their choreography is B02's, and the routing B03's. e01t, b01 and b01b are kept.

### One layered shader, three materials

`SupportSubstrateFlow` gains `look: 'optic'` (`opticFragmentFor`), on the same geometry, event bindings and arrival as the filament. Through each pixel of the dome it ray-marches the matter:
- **Body by thickness.** The matter absorbs per channel (`sigma`), so a thin edge passes more light, and other colours, than a thick core, as glass and amber do. Its light is its thin colour; the absorption sets the colour it deepens to. Where a colour was both in the light and in the absorption, it doubled: the first amber went orange-red, the first opal blue.
- **Structure inside, carried with the matter.** It is drawn in the matter's own frame (`u` from its front), so it moves only with the parcel and never runs ahead of it. Its only change in place is a very slow evolution, with no direction along the route. It is about as fine along the flow as across it, warped; stretched along the flow, it read as stripes. In it: fine continuous highlight lines (the bright iso-lines of a warped field, as caustics), and per material darker chromatic regions, a core of another glass, or flakes.
- **Surface.** A glass's Fresnel reflection, sharp concentrated highlights (with folds that also go with the matter), and a reflected colour of its own.
- **What lies behind, through it.** The blend has a single alpha, so a coloured transmission cannot filter the frame. The shader gives what lies behind its colour against the ground the matter lies on (`uGround`); over darker ground that tint is a little lighter than true.
- **Weight and shape.** It is as heavy as M5B8, about 11 cm wide. It has a tapered tip (0.3 m), a body as long as the matter is large (1 m for #2's 0.026), and a trail of about 1.3 m. On arrival it settles into the ground in the residue's dusty violet, as the filament did.
- **Cost.** About 22 steps, with one or two noise lookups per step per feature.

### A, Chromatic Amber (`/habitat/b01c`, OPTIC_AMBER)

e01t's amber recovered and deepened, not diluted:
- champagne (#F7E2CC) where thin, peach, an apricot-amber in its core;
- garnet shadows (#74365A) as darker regions inside;
- honey-white caustic lines;
- a violet undertone at its thin edges;
- white highlights.

Its absorption is flatter than a true amber's (0.75, 0.92, 1.15), so it deepens only to apricot. The first pass, with amber's own steep absorption over an already peach light, read orange-red, heavier than e01t. A darker second pass read as copper.

### B, Spectral Glass (`/habitat/b01d`, OPTIC_GLASS): the preferred direction

- **Two glasses, one inside the other** (layered transmission). An outer rose glass passes red, then blue. A core of blue-violet glass varies in extent along the matter. Its edges are rose, and violet deepens through its core: the darker chromatic regions.
- **Clearer than the others.** Its density is lower (12 against 24): its trail and thin parts let the ground through, tinted. Its own light is faint (lavender to rose).
- **A dichroic thin film on its surface.** It reflects colours the body does not pass, turning organically across it and with the angle seen: lavender, rose, warm gold, blue-violet, mauve. At grazing angles it is warm gold. The selective warm highlights are here, not in the body.
  - The same film first sat inside the body. There its colours were filtered back to rose and violet by the absorption, and never showed. Thin film is a surface effect, and so is a dichroic coating.
- Sharp white highlights, and a stronger Fresnel rim.

### C, Violet Opal (`/habitat/b01e`, OPTIC_OPAL)

- **A deep body.** It is indigo to violet (#3F2A92 → #6446C4) with nearly grey absorption, so it stays violet in its depth. A coloured absorption turned it blue. It has enough light in its depth not to go to mud.
- **Its play of colour.** Irregular patches inside, from a warped lattice: none round, no two alike. Each has its own orientation and is lit only when the angle comes right; its colour turns with that angle (blue-violet, cyan, a soft green, warm gold, rose).
  - The first patches were round and read as polka dots.
  - Outlined, they read as cracked mosaic, even snake skin.
  - Too few, they read as plain violet glass.
  - Now about half the patches can light, each soft at its edges, with no seams between them.
- A glossy surface with a bright rim.

### Checked

- One matched board (`images/b01-optical-materials-board.jpg`): e01t and the three candidates on colony 6's #2 → #3 gift (parcel 52), with the same camera and simulated second per row. Rows:
  - walking distance at 150 and 166 s;
  - close and low (1.3 m);
  - close from above (0.9 m);
  - from above over the pale crust at the hub (156 s) and over darker ground (163 s);
  - leaving the donor (143 s);
  - arriving (172.6 s).
- One 1× preview of the four in a 2 × 2 grid (`compare_e01t-vs-b01c-b01d-b01e_optical-materials_approach-to-hub_colony6_realtime.mp4`): a visitor approaching from about 3.5 m toward the hub as the gift passes, world 150 → 162 s.
- No shader errors; lint and build pass.
- GPU time on the same views (dev server, one 60-frame run each, median):

| view | e01t | A | B | C |
|---|---|---|---|---|
| walking distance | 9.5 ms | 10.0 ms | 11.1 ms | 10.2 ms |
| close from above | 8.9 ms | 8.3 ms | 9.0 ms | 8.4 ms |

B costs the most: its lower density lets more rays run all their steps, and it has the surface film. All three fit well inside a frame.

### Seen

- **A** is the clearest at walking distance: a luminous champagne-peach streak with white highlights. Up close it has translucent depth, garnet shadows and caustic lines, lighter and more structured than e01t's amber.
- **B** is vivid at walking distance (rose-violet against the lavender ground, with white highlights). Up close it is a layered glass, rose at its edges and violet in its core, with warm gold at grazing angles and a clearer trail.
- **C** is precious up close: a deep indigo body with cyan, blue and rose flashes. At walking distance it is the most restrained, a deeper violet streak with brief flashes.
- **All three:**
  - their structure travels with the matter;
  - nothing runs ahead of it;
  - the trail resolves behind;
  - on arrival it settles into the residue's violet.
- **Told apart from the rest of the world:**
  - from the air (E01) by place, in the ground, and by being a concentrated line;
  - from membranes by depth and colour;
  - from residue (A02) by motion and concentration.

### Open

- B's thin film shows mostly at grazing angles. From above, B is rose-violet glass with highlights, and its colour variation is subtle.
- C is the least visible at walking distance over pale crust.
- B and C share violet, so their difference lies in the rose and gold (B) against indigo and spectral flashes (C).
- More than 6 m is unchecked.
- Unchanged from e01t:
  - the receiver's pale uptake cloud (B02);
  - the hub detour (B03);
  - the donor's body.

**The user's review (2026-11-26).**
- A has the strongest readability and an appealing warm optical presence.
- B's layered glass is interesting, but its pink-magenta palette feels somewhat artificial.
- C's internal depth and angle-dependent colour are interesting, especially in motion. Its dark indigo body and strong spectral colours are excessive in this environment.

## 10. Final combined candidate: Mineral Iridescence, `/habitat/b01f` (2026-11-26, reviewed)

The brief asked for A's readability with C's internal optical complexity and something of B's layering: a flowing, translucent mineral medium, between smoky quartz, layered optical glass and precious opal. It should be naturally occurring, quietly luminous, unfamiliar and precious, with its colour emerging from internal structure rather than a designed gradient. The references (layered Murano glass, Samantha Donaldson's *Oro Vug*, rutilated smoky quartz, crystal opal) were used for their optical qualities only. If the candidate is not a meaningful improvement, the brief's fallback is to keep b01c and close B01.

b01f = e01t + `supportLook: 'opticMineral'`: `OPTIC_MINERAL`, `optic: 'mineral'` in §9's shader, as heavy as A. Drawing only; A, B and C are kept.

### The material

- **A clear, smoky-violet glass** (its absorption passes blue, then red). Its warmth is the light held inside it, not its own colour.
- **One warped field in three phases.**
  - The field is about two and a half times as long along the flow as across it (fluid layers, not stripes).
  - Where the field is low, there is clear glass.
  - Through its middle there are flowing sheets of muted champagne and ivory light, most of the body.
  - Where it is high, there are soft smoky-violet regions deep inside.
  - Every dark region is therefore held in a lit shell, as inclusions sit in a mineral. The core never glows evenly.
  - All of it lies inside a clear skin (Oro Vug's clear outer glass).
- **Warm threads.** A few short curved threads of warm champagne light suspended in it: bright iso-lines of the same field, sparse, never needles.
- **Its play of colour (after C).** Soft, sparse patches of lavender, ice blue, muted rose or champagne, each lit only from its own angle. A lit patch takes the place of the sheet's light where it is.
- **Surface.** A clear skin reflecting a smoky pearl sky, weakly. Its folds are long along the flow, so its sharp ivory highlights run with it, as a worked glass's do.

### Iterated in the Habitat (9 passes)

- **The first pass** clipped its champagne to near-white and read as silver, even chrome. Its sharp dark pockets read as holes.
- **Dark regions under warm sheets read as brown stains.** Now they are soft, deep, lit faintly smoky violet, and the sheets' light gives way over them.
- **Flashes laid over the sheets were washed out by the champagne.** Replacing the sheets' light made them read. But many lit at once, seen along it from walking distance, turned the whole streak lavender, so they are now few and each bright.
- **Brighter sheets clip to a white, evenly glowing core.** Below that, muted champagne has less colour against the lavender ground than A's peach.

### Checked

- Matched views against A and C (`images/b01f-mineral-iridescence-compare.jpg`): walking distance at 150 and 166 s, close and low, close from above, and over darker ground.
- One 1× matched-motion preview (`compare_b01c-vs-b01f-vs-b01e_mineral-iridescence_approach-to-hub_colony6_realtime.mp4`): an approach from about 3.5 m toward the hub as the gift passes, world 150 → 162 s.
- Lint and build pass; no shader errors.
- GPU time in the same session (dev server, 60-frame median): F 10.75 ms at walking distance and 8.84 ms close; A 10.60 and 8.45 ms.
- **Walking-distance legibility.** This is the mean CIELAB contrast of the matter's pixels against the ground just around them, on the same views. The matter is found where the variants differ, inside a box around it:

| view | A | F | C | e01t |
|---|---|---|---|---|
| walking distance, 150 s | 25.4 | 15.8 | 11.0 | 22.8 |
| walking distance, 166 s | 19.1 | 13.8 | 13.8 | 13.9 |

### Assessment

- **Up close and in motion**, F is what the brief describes: a smoky glass holding champagne and ivory light, smoky-violet depth, ivory highlights along the flow, no peach. It is natural, mineral and quietly luminous.
- **Its flashes are quiet in ordinary viewing.** C's are much stronger.
- **At walking distance** it is a pale champagne streak with darker flecks. It is about 62–72% of A's contrast: at e01t's level at 166 s, below it at 150 s, and clearly less striking than A.
- **The gap is chroma.** A's peach is close to the complement of the lavender ground. A muted mineral palette has to make its contrast with light, and above a point that light clips to white.

### Recommendation

Keep b01c (Chromatic Amber) as B's material and close B01.
- F's gains are mostly up close.
- The brief puts the Habitat experience and A's readability first, and F does not keep A's visibility.
- F stays available (`/habitat/b01f`) if its mineral palette is judged worth about a third of A's walking-distance contrast.
- One or two of its ingredients could later be carried into A as a small refinement, if wanted: the smoky-violet depth in place of A's garnet shadows, and highlights that run along the flow.

**The user's review in the Habitat (2026-11-27).**
- A is readable, but its warm amber and glossy highlights make it feel excessively oily and visually heavy.
- F has a more refined palette and a graceful dissolution, but its bright highlights and dark enclosed inclusions read as holes or missing material. At walking distance it loses too much chromatic definition.
- The user did not want to revert to A, and asked for one focused synthesis.

## 11. Final synthesis: Opalescent Mineral Flow, `/habitat/b01g` (2026-11-27, rejected)

*A continuous, translucent material with soft internal luminosity, restrained mineral iridescence and a perceptible warm-cool contrast.* The user's notes on the references:
- **body:** pale opal, keeping some warmth but moving from A's orange amber toward grey peach and pale lotus, with continuous depth and no holes;
- **sheen:** moonstone, a soft light emerging from within, optical depth with no liquid-metal or oily wetness (the primary reference);
- **detail:** C's angle-dependent colour only as local detail: occasional cool blue, pale rose and lavender as a reward for looking closely.

b01g = e01t + `supportLook: 'opticOpalescent'`: `OPTIC_OPALESCENT`, `optic: 'opalescent'` in §9's shader, as heavy as A, with the same body, trail and arrival. Drawing only; A, B, C and F are kept.

### The material

- **A continuous body.** Its colour drifts through champagne (#E8CDB4), muted peach (#E0AA94) and pale lotus (#B8A0B7), warmer toward its core and pearl (#F0E7EB) toward its skin. The drift comes from a low-frequency warped field carried with the matter. Its densest depths lean a little smoky mauve (#91839F).
- **Depth.** Only a gentle change of density (0.7–1.3) and colour; there are no cavities, so depth reads as more or less colour and light, never as a hole. Its body is more luminous toward its core than at its skin, so the light seems to come from within.
- **Balance.** It absorbs red a little more than blue (0.9, 0.86, 0.8), so where it is thick it deepens to a light pink-peach rather than clipping.
  - Brighter, its core clipped to a featureless white rod.
  - Dimmer, its muted peach went tan.
  - Peach reads as peach only when light.
- **Moonstone's sheen.** Thin, roughly level internal layers are stacked through its height. Their orientation drifts slowly and is carried with the matter. Where they turn the sky's light toward the eye, a soft blue-white light floats below its skin and moves as the visitor moves. It is faint from walking distance and fuller from above and close by.
- **Local iridescence.** Small, sparse, soft-edged flecks of cool blue, pale rose or lavender, only in its core, each lit from its own angle. A lit fleck takes the place of the body's light where it is.
  - Drawn to their cells' edges, they first showed as small pale rectangles.
  - Added to the warm body, their blue went white.
- **A restrained surface.** A calm skin with few folds, a weak pearl-blue sky reflection (0.03–0.33), faint pearl highlights, and a soft rim. Strong, glossy highlights on a warm body read as oil (A).

### Checked

- The matched board (`images/b01g-opalescent-mineral-flow-compare.jpg`), A, F and G on the same seconds and cameras:
  - departure;
  - walking distance over the pale crust (150 s) and over darker ground (166 s);
  - from above over darker ground;
  - close and low while moving past;
  - close from above;
  - arrival.
- One 1× matched-motion preview (`compare_b01c-vs-b01f-vs-b01g_opalescent-mineral-flow_approach-to-hub_colony6_realtime.mp4`), world 150 → 162 s.
- Lint and build pass; no shader errors.
- GPU time: 10.70 ms at walking distance, 8.75 ms close; A 10.60 and 8.45 ms.
- Walking-distance legibility (mean local CIELAB contrast, the same views):

| view | A | F | G | e01t |
|---|---|---|---|---|
| walking distance, 150 s | 25.9 | 16.0 | 15.2 | 23.5 |
| walking distance, 166 s | 33.7 | 22.1 | 17.8 | 20.9 |

### Assessment

- **G is the most continuous and integrated of the three.** It is a calm, warm, translucent body, with no holes, no oily gloss and no white rod. It leaves the donor as a soft warm light, travels as one body, and dissolves gracefully into the receiver's ground.
- **At walking distance** it is a clear, warm, peach streak against the lavender: its contrast is colour more than light. It measures at or below F and well below A, whose saturated amber remains the most striking.
- **Up close it is soft.** Its moonstone sheen and flecks are quiet rewards rather than features. Its optical richness is gentle.
- **If G is chosen and judged too quiet,** two small moves are known: a little more chroma in its peach (walking distance), and a stronger sheen on its layers (close). Both are left for the user's review rather than tuned further here.

**Rejected (2026-11-27, the user's review).** A significant visual regression.
- The palette is reasonable, but the material lost almost all of its optical character: a blurry, translucent streak rather than a rich, layered material, b01b's problem again.
- The comparison board already showed it. The assessment above describes the intended shader properties as if they had been achieved, and reads reduced contrast, detail and softness as elegance. It should have said that G's close-ups are a featureless soft streak.
- **Lessons:**
  - Judge the rendered result, not the shader's intent.
  - Subtlety is not visual quality.

## 12. F′: F with its holes and overexposure corrected, `/habitat/b01h` (2026-11-27, accepted as the provisional baseline)

F (`b01f`) is the direct baseline, and it stays unchanged as the fallback. F′ = e01t + `supportLook: 'opticMineralR'`: `OPTIC_MINERAL_R` is `OPTIC_MINERAL` with four parameters (`inclusions`, `inclusionSigma`, `inclusionGlow`, `specGain`, plus a `shoulder`). F's own render path is unchanged. Only the two defects the user named are addressed.

### Diagnosis (from F's shader)

- **Holes.** F's dark regions absorbed about (1.65, 1.83, 1.28) per unit (its medium plus its pockets) against a faint smoky-violet light (#5A5070 × 0.51). So their own colour settled near black (about 0.1). They blocked both the veils behind them and the ground. And they sat inside the bright shells of the veil band just below their threshold, with the edge contrast at its maximum.
- **Overexposure.** Two sources:
  - the main specular lobe, at a gain of 1.7, clipped to white;
  - the ivory veils (1.38× light over an absorption of about 0.9–1.1) went above 1 where thick, R and G clipping to a near-white blowout.

### The two corrections

1. **Inclusions, not holes.**
   - The dark regions keep their field, thresholds and edges (where they are and how sharply).
   - They absorb much less, tinted to pass blue-violet: (0.3, 0.45, 0.12) instead of (1.05, 1.15, 0.8).
   - They glow smoky violet to mauve of their own (#8A74B0–#A47C9E, by the same tone field).
   - They are translucent coloured inclusions, still clearly darker than the champagne veils (the local contrast is kept).
   - A first, darker setting (0.42, 0.62, 0.18 and 0.7) still left dark-violet "eyes" where a grazing ray crossed an inclusion's length.
2. **Highlights, not blowouts.**
   - The main specular lobe goes from 1.7 to 0.8. Its exponent (220) and the surface normals are unchanged, so its shape, sharpness, variation and movement are F's.
   - The brightest light is compressed above a knee (0.78), instead of clipping to white: half per channel, half keeping its hue, so a warm ivory rather than a coloured or a blown peak. Nothing below the knee changes, so no internal contrast is lowered.

### Checked

- The board (`images/b01h-f-corrected-compare.jpg`), F and F′ on the same seconds and cameras:
  - walking distance at 150 and 166 s;
  - from above over darker ground;
  - close from above and close and low, cropped at full resolution;
  - arrival.
- One 1× F | F′ preview on the same path (`compare_b01f-vs-b01h_inclusions-and-highlights_approach-to-hub_colony6_realtime.mp4`, world 150 → 162 s).
- Lint and build pass; no shader errors.
- Measured against F on the same views:

| | close from above | close and low | from above, 163 s | walking distance, 166 s |
|---|---|---|---|---|
| clipped white matter pixels, F → F′ | 23,872 → 8,875 | 20,899 → 9,499 | 4,347 → 2,281 | 650 → 19 |

  Walking-distance local contrast: F′ 16.3 against F's 16.2 (150 s), and 20.6 against 22.4 (166 s).

### Seen

- **Holes.** F's hole-like grey-black ovals are translucent violet to mauve inclusions, with their rims and edges intact. This holds from above, close and low, and in motion: F's black "eyes" in the preview at 9 s and 11.7 s are gone.
- **Blowouts.** The blown-white areas of the close-ups now show the champagne, pink and ivory veil structure underneath them.
- **Highlights.** The streaks keep their shape, sharpness and flow along the matter.
- **Walking distance.** The read is essentially F's.
- **Not fixed or new:**
  - In the low close view, the near end of the band is still close to white.
  - The largest inclusion there reads a fairly saturated pinkish-purple, which may feel artificial (one colour to change, greyer violet).
  - Not checked: more than 6 m, and other colonies' events.

### Recommendation

F′ over F: both defects are clearly reduced, and F's internal structure, layers, highlights and walking-distance read are kept. If its inclusions or its remaining white do not convince, F stays.

**Accepted as the provisional baseline (2026-11-27, the user's review inside Habitat).** It is substantially better, and the material direction works; its trailing and dissolution animation is particularly successful. The remaining issue is the scale and distribution of the internal optical structures, not the palette.

## 13. F″: a final refinement of scale and broad light, `/habitat/b01i` (2026-11-27, accepted: B01 closed)

F′ is the baseline, kept unchanged as the fallback. F″ = e01t + `supportLook: 'opticMineralR2'`: `OPTIC_MINERAL_R2` is `OPTIC_MINERAL_R` with three parameters (`structureScale`, `bodyShoulder`, `broadSpec`). F′'s own render path is unchanged. Palette, transparency, dimensions, architecture, movement, trailing and dissolution are F′'s.

- **Smaller, slimmer structures.**
  - The field that shapes the veils, inclusions and threads has its frequencies raised by (1.12, 1.38, 1.33) along the flow, across it and in height, so its structures are about a fifth smaller.
  - Its inclusions are elongated along the flow (along/across about 3.2 against 2.6) rather than large, eye-like ovals.
  - The angle-lit flashes keep their scale and number (their cells are divided back to F′'s); made finer, they would glitter.
- **Broad light below white.**
  - The body's light (the thick veils, the broadest bright areas) is compressed above 0.66 toward a ceiling of 0.88, half keeping its hue.
  - The broad specular lobe is halved (0.1 → 0.05).
  - The small, sharp highlights (the 220-exponent lobe at 0.8) are added after, through F′'s own shoulder, so they stay brighter than the body around them.

### Checked

- The board (`images/b01i-f-refined-compare.jpg`), F′ and F″ on the same seconds and cameras:
  - walking distance at 150 and 166 s, enlarged;
  - from above over darker ground;
  - close from above, and close and low, cropped at full resolution;
  - arrival.
- One 1× F′ | F″ preview (`compare_b01h-vs-b01i_scale-and-highlights_approach-to-hub_colony6_realtime.mp4`).
- Lint and build pass; no shader errors.
- Measured against F′:

| | close from above | close and low | from above, 163 s | walking distance, 166 s |
|---|---|---|---|---|
| largest near-white area (px) | 26,029 → 1,813 | 9,787 → 5,823 | 2,695 → 628 | 352 → 76 |
| clipped pixels | 8,875 → 81 | 9,499 → 2,478 | 2,281 → 388 | 19 → 9 |

  Walking-distance local contrast: 10.3 against 12.4 at 150 s (−17%; F′'s blown white spot there is gone), and 13.5 against 14.2 at 166 s (−5%).

### Seen

- **Close up.** F′'s broad white centre now shows its champagne, pink and lavender layers. Its large mauve "eye" is several smaller, slimmer violet inclusions along the flow. The fine highlight lines remain.
- **In motion.** No glitter or striping. The trailing and dissolution are F′'s.
- **At walking distance.** The streak is still clearly a warm, luminous band, without F′'s white attention point.
- **Remains:**
  - In the low close view, the near end is still bright, though no longer clipped over a broad area.
  - The ray-march's fine grain is visible very close up, as it was in F′.

### Recommendation

Accept F″ and close B01. Keep b01h if its white peak at walking distance matters more than the close-up gain.

**Accepted (2026-11-27): b01i is the new cumulative baseline, and B01 is closed.** b01h is kept as an archived fallback. No further B01 material iteration. Two observations are left for later:
- **The final global art-direction pass:** the internal material could take slightly richer chromatic variation.
- **B03:** the outer transmission sheath reads as a broad, relatively featureless transparent ribbon. Its redesign belongs there, with the network morphology, routing and integration with the substrate. It should eventually feel like ecological tissue, not a graphical representation of a transport path.
