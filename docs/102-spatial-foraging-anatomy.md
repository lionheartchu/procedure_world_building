# 102. Spatial foraging anatomy (C06)

> **Status: checkpointed as the preferred exploratory direction for spatial foraging anatomy (2026-12-06).** This
> approves the direction for further development, not live integration. A and B are both preserved; B is the priority.
> - **Review:**
>   - a subtle marine or unfamiliar biological character is welcome, short of an identifiable animal (head, tail,
>     symmetrical wings);
>   - the record's long, low body is meaningful ecological diversity, not a failure;
>   - the relationship between distribution, topology, structure and membrane is to be preserved.
> - Continued in Study 103 (the body's life).
> - Isolated clay studies and one contextual preview, behind `?anatomy=F`. The geometry is in
>   `react-app/src/lib/foragingBody.js`; the staging is in `tissueAnatomy.js`.
> - Study 101 was checkpointed first (`217d417`) as an exploratory design study, not approved.

Study 101's foraging veil grew a branching network toward where matter lay, so the matter's distribution set the
network's topology, but the tissue stayed flat. This study makes that network the structure of a three-dimensional
body. The veins hold, lift and constrain the tissue in the native growth solver, and the membrane between them grows,
holds air and is drawn taut.

**In brief:**
- **Two organizations, from one method.**
  - **A, ribbed hood:** ribs raise a held-air body over the ground, open between its feet.
  - **B, lobed body:** the same body, with lobes flowing out of it toward the matter.
- **Each body is open toward its parent.** The network grows from the colony's edge, so its branches never surround
  it on that side.
- **The actual record gives a long, low, exploratory body.** Colony 9's matter lay in one strip, so the record grows
  a trunk and a comb. Different distributions give genuinely different bodies.
- **Staged distributions** (labelled throughout) show what richer distributions give.

## The method

![The network as laid, its structure solved first, and the body](images/c06-s102-network-body.jpg)

**1. The network** (Study 101's, revised).
- **Growth:** grown on the ground toward the points where matter lay (space colonization).
- **Strength:** each vein's strength follows the matter it carries, as Physarum's tubes thicken with their flow (the
  pipe model: section in proportion to flow). Study 101 counted the tips a vein served instead.
- **Roles, by strength:**
  - the **trunk**, before the network first divides;
  - its **branches**;
  - its **twigs**, the newest of which are its collecting **front**.
- **Hub:** where the network first divides into major branches.

**2. A ring canal** (anastomosis).
- **Where:** the branches are joined where the network's front stood halfway from the hub's age to the newest tip. It
  is a growth line, like the anastomoses Physarum forms behind its front.
- **What it encloses:** the mature core, which becomes the body.
- **Open toward the parent:** where the branches leave a gap wider than 2.4 rad, the ring stays open. This happened
  in every case.

**3. The structure, solved first.** The network is solved as elastic rods, by position-based dynamics as the native
sheet solver is.
- **Length:** each link keeps its length times the vein's growth.
- **Bending:** links to ancestors 2, 4 and 8 back resist it, so a vein bends as a whole (over 0.16–0.64 m) rather than
  wrinkling.
- **Holds:**
  - at the root;
  - where the newest branches reached matter;
  - in A and B, where the ribs meet the ring (the body's feet).
- **Lift:** canals that are lighter than air.

A rib that lengthens between two holds must arch, so the ribs raise the hub as legs raise a tripod's head.

**4. The membrane, solved second.** It is a sheet over the lamina, grown by the native solver (`solveSheet`).
- **The lamina:**
  - everything the ring encloses;
  - narrow bands along the veins beyond it, or lobes in B.
- **Held:** its particles on strong veins are held to where the structure carries them.
- **Growth:**
  - along a vein, as far as the vein lengthened;
  - across, as its role says.
- **Air:** inside the ring it holds air (pressure).
- **Finish:** smoothed, refined five times finer (B-spline), and cut smoothly at the lamina's outline.

**5. The shell.** It is drawn as a thin two-faced shell:
- panels about 1 cm thick;
- the canals as round tubes within the tissue (radius 0.8–2.8 cm, by strength);
- a rounded rim with a soft bead.

For the native film it is a little denser along its canals.

## Two organizations

### A. Ribbed hood

![A: ribbed hood from several angles; and on three staged patches](images/c06-s102-hood.jpg)

- **Ribs.** Within the ring the ribs lengthen (×1.4), stay stiff and continuous through the hub, and are lifted by
  their canals. So they raise the hub as the body's apex, 0.9 m up on the staged cluster.
- **Feet and openings.**
  - The body stands on its feet, held on the ground where the ribs meet the ring.
  - Between the feet, the ring's own canal lengthens a little and lifts, so the margin arches 0.3–0.5 m off the ground.
  - These arches are its openings, into the space under it.
- **Membrane.** It holds air and grows a little more across the ribs than they allow. So it swells between them and
  they stand as ridges.
- **Beyond the ring:** runners over the ground to where the matter lies, held there by the collecting fronts.
- **Trunk:** a taut tendon from the arch's foot that never lengthens. Inside the body it is a stalk to the apex, not
  part of the wall.

### B. Lobed body

![B: lobed body from several angles; and with one patch already gathered, its lobe receding](images/c06-s102-lobed.jpg)

The same body, with each branch beyond the ring a lobe, as a ctenophore's lobes flow out of its body.
- **Shape:** each lobe arches out from the body's foot and down to where it collects.
- **Lamina:** broad where it leaves the body, narrowing to its tip.
- **Margins:** they grow more than its middle and lift, so they curl.
- **Clefts:** they stay open between the lobes, up to the body's arched margin.

**Receding** (staged: one patch taken as already gathered). A lobe whose matter has been gathered loses its lamina,
its growth and its lift, and lies back on the ground as little more than its vein. So one body shows three regions:
- advancing fronts;
- a mature, held-air body;
- a receding branch.

### How the regions relate

| Region | Age | What it does | How it is made |
|---|---|---|---|
| Trunk | Oldest | Ties the body to the arch's foot | A tendon that never lengthens; a stalk inside the body |
| Body | Mature (within the ring) | Holds; raised over the ground it collects from | Ribs that lengthen and lift; a membrane holding air |
| Feet and openings | Mature (the ring) | Stand on the ground; open into the body between | Held where the ribs meet the ring; the ring arches between |
| Runners (A), lobes (B) | Younger | Reach toward the matter | Veins beyond the ring: low runners, or lobes that arch and curl |
| Fronts | Newest | Collect where the matter lies | Held on the ground |
| Receding branch | Spent | Withdraws once its matter is gathered | Lamina, growth and lift scaled by the share still lying there |

## The actual record, and staged distributions

![The actual record: the network, its structure, and both organizations](images/c06-s102-record.jpg)

| Source | What it is | Network | Bodies |
|---|---|---|---|
| **Actual record** | Colony 9's gathering band at 0 h in C2's nurse run (seed 0). Of its 91 cells holding matter, the 58 holding at least 2×10⁻⁴ (99% of it), one point each, carrying its matter. They form one strip, 3.0 × 1.1 m, 2.9–5.1 m from the arch's foot. | A trunk of about 2.8 m, then a comb along the strip | A: a low hood along the strip, 0.40 m. B: low lobes along it, 0.39 m. |
| Staged cluster | Four patches around a place 2 m out in the open ground (0.35, 0.25, 0.25, 0.15) | A short trunk; a hub with four branches | A 0.93 m; B 0.88 m. The receding variant takes the smallest patch as gathered. |
| Staged three patches | Three patches at 1.9–2.9 m (0.5, 0.3, 0.2), new in this study | A short trunk; a Y that divides again | A: an open hood, a rolling arch, 0.66 m |

- **Why the record's body is long and low.** Its matter lay in one strip beyond nearly 3 m of bare ground. The
  network reaches it with one trunk and divides only along the strip, so its ring is a small half-ring and its ribs
  are short. That is what this record supports, not a fault of the method.
- **No receding from the record.** By 6 h the nurse run had gathered 56–88% of every cell (12–44% remained). No
  branch's matter was exhausted, so the receding lobe is staged.

## How it was developed

![What each step produced, and why it was changed](images/c06-s102-development.jpg)

- **Veins as tendons on a 0.1 m lattice, one stage:** blisters. The membrane acts as an elastic bed under each vein,
  so it buckles in short waves.
- **Two stages, with ribs that lengthen:** one clean arch of the trunk, but the fan stays flat. That is Study 101's
  course with a veil on its end, which you ruled out.
- **Webbing only between veins:** fragmented, with jagged edges.
- **A lamina carried by the veins:** coherent, but a sheet draped over a tripod.
- **Margins lifting between tendons:** lettuce. **Lobes alone from a low hub:** leaves on a stem. **A vessel:** did
  not rise.
- **The ring, placed at half the network's total age:** too near the hub, because the trunk had used most of that
  time. So a small cap stood on legs with paddle feet. Its age is now measured from the hub's.
- **Two causes found on the way:**
  - The trunk climbing to the apex pulled a tent peak. It is now a stalk inside the body.
  - The open ring closed straight across, leaving a hole. It now closes along the ribs.

## Against the native forms

![Colony 9 in clay, with A and B](images/c06-s102-native-compare.jpg)

- **Closer to the grown membranes than to the cellular shells.** Beside the arch's fused chambers, inner walls and
  rolled openings, both bodies are smooth, single-surfaced and broad. They share the 02 blades' and Study 101's
  course's language more than the arch's.
- **More organized than the course,** but not richer in surface.
  - What they have:
    - a structure;
    - a body enclosing space;
    - openings with a cause;
    - differentiated regions.
  - What they lack:
    - chambers;
    - layering (the course's second layer);
    - the arch's thickness.
- **Smaller and lower than the arch.** At 0.9 m they sit under its span, a ground-level presence.

## In the Habitat at 6:30

![6:30, native and with A and B in the arch's own film; tinted](images/c06-s102-context.jpg)

- **In the arch's own film** (at 6:30, held), B reads as a translucent body. Its rims sweep over the dark ground, most
  clearly from low (0.55 m) and at a visitor's eye (1.6 m, 5 m away). It is faint, like every smooth sheet in this
  film; the tint shows its extent. A reads as one sweeping translucent edge.
- **The record's body** is hidden behind residents' films from the cameras chosen at 6:30. It is not shown here.
- **Its density along the canals** (fuller where the veins are) does not register at these distances. Inside the body,
  the structure shows mainly through its rims.
- **No video.** The static morphology is not yet convincing enough.

## Self-critique

- **Spatial depth: yes.**
  - The bodies rise to about 0.9 m.
  - They enclose a space you can see into through their arched openings.
  - Their lobes curl.
  - None of this is a drawn height: it comes from ribs that lengthen between holds, and from a membrane holding air.
- **Structure and tissue: legible in the structure view, subtle in the body.** In clay the canals are soft ridges; in
  the film the rims carry the form.
- **Beautiful: partly.**
  - **Low and from beyond:** the bodies have sweep and coherence.
  - **Three-quarter:** A reads as a tent, and B as a manta with fins. That is an animal or architectural reading to
    avoid.
- **Organized complexity: moderate.** A few clear regions, but smooth surfaces with little of the native forms' depth
  of detail.
- **Authored constants:**
  - growth ×1.4;
  - lift;
  - the ring's age (0.45);
  - lamina widths;
  - the staged distributions.

  The topology is resource-directed; the proportions are chosen.

## Next (your call)

1. **If B is the direction:**
   - give the body a second layer, as the course's, curling under its margin;
   - let the lobes' margins saddle in a few broad waves;
   - so it gains the native forms' layered depth without more parts.
2. **The combined organism** (the course leaving the arch and opening into this body) was **not attempted.** It
   should wait until the foraging body convinces on its own.
3. **Motion,** if a static form is accepted: growth along the network's own age (fronts first, the ring closing, the
   body rising), and receding branch by branch as matter is gathered.

## Process

- **Captures:**
  - about twenty isolated still runs at an early world time (17–24 s each);
  - one Habitat run at 6:30 (207 s).
- **No simulation runs and no video.**
- **Diagnostics added (review only):**
  - **A neutral backdrop around the camera in isolation:** on some frames the Habitat set its background again after
    isolation's own, so some stills came out lavender. The same tone returned in Studies 99B–101's isolated clips;
    whether the backdrop also holds it in motion was not checked.
  - **Closer cameras.**
  - **Colony 9's native forms in clay** (`native`).
