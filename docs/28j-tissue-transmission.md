# 28J · Tissue Transmission (04C′)

*28I's 04C′, the same geometry seed for seed, its exchange carried through its
tissue: in at a young body, along the webs and spans, gathered in the core, and
sent out again, in a thin film's own spectral colours.*

> **Status, 15 November 2026: a material iteration, for visual review.**
> Local; not committed or deployed. 28I, M3X and every earlier study are
> kept for comparison.

| | |
|---|---|
| **Study** | `/study/28j` (`?seed=`): 28I's 04C′ beside 28J's. **Signal** switches between Calm and Exchange (Material only) |
| **Habitat preview** | `/habitat/m3y`: 28J's 04C′ at colonies 9, 10 and 12's heaps, carrying the Habitat's own exchanges. **04** switches to 28I's; **Exchange (preview)** sends one by hand |
| **Path network** | `tissuePaths` in `lib/morphologyMembrane.js`; per-vertex `aPath`, `aPathB` from `cellFilm` |
| **Material** | the `TRANSMIT` define in `lib/formMaterial.js` |
| **Event pathway** | `SignalDriver` in `Habitat.jsx` |

![An exchange close up, in real time: in along the low web from a young body, gathered in the core's meridians, out along the span, fading](images/28j-transmission.gif)

## Revision: no grid (after first review)

At first review the exchange read as "cell by cell", like a pixel game. Three causes, all in the shader; geometry, paths and
events are unchanged:

1. **Plates as tiles:** the comb plates were discrete windows of one size, evenly spaced along evenly spaced rows: a grid
   of little rectangles. Now gone: along each row the light flows in soft travelling swells.
2. **Triangular flecks:** the rows' and plates' anti-aliasing used screen derivatives (`fwidth`) of per-vertex path data,
   which is linear per triangle, so it jumped triangle to triangle. Now widened by the pixel's own distance (smooth).
   The film's fold light (curvature from `fwidth`, per triangle) is also off for 28J.
3. **Lines gathering to a point:** rows follow fractions of a span's width, so they converged where it narrows into the
   core, and a body's meridians met at its poles. Now rows waver a little, give way at junctions, at a span's foot and
   near a body's poles; the film's thickness also drifts continuously in space, so colour flows across rows.

![Before (left) and after (right), the same camera and moment, colony 9's 04C′ about 4.6 m away](images/28j-before-after.jpg)

**Still there after this revision:** small triangular flecks at the tightest crests in the Habitat, calm or not, in
28H and 28I too. They were geometry, and the next revision removes them.

## Revision: a locally thicker shell (after second review)

**The cause.** The membrane is a shell round the grown solid, 5.2 cm thick (half thickness `shell` 0.026 on each side
of the solid's surface). On the Habitat's 4.2 cm mesh that is about a cell. The mesh's normals are taken from the field
across half a cell (2.1 cm) on either side of each point. At a tight crest, that reach crossed the middle of the wall,
where the field folds, and the normal turned the wrong way. Those triangles caught the light as small bright facets.

Inside the webs and spans there was a second, smaller version of the same problem: the hollow between a band's two
walls was only about 5 cm, and its inner faces were as badly resolved.

**The change** (geometry, 28J only: 28H's and 28I's shells are as they were):

- **Thicker walls, locally:** within 25 cm of a web or span, so on the bands themselves and where they join the bodies,
  the shell fades from 5.2 cm to **7.6 cm**. Elsewhere, on the bodies, it is as it was.
- **Thin bands closed:** a band whose hollow would now be narrower than about two cells is closed. It becomes solid,
  with its two outer faces only, and no hollow too narrow to mesh. (Thickening alone made the bands' inner faces
  worse: the counts below.) This applies only within the band itself; a body keeps its hollow, so the junctions don't
  pinch.
- **Unchanged:**
  - **Outer surface:** it moves out by 1.2 cm on the bands. The silhouette, crest heights (2.29–2.49 m), structure,
    paths and every optical behaviour are the same.
  - **Mesh resolution:** the Habitat is still 4.2 cm, the study 3 cm. It now has 25–30% fewer triangles, because the
    bands' inner faces are gone.

**Measured** (node, the Habitat's 4.2 cm mesh). Vertices whose normal disagrees with the mesh's own surface by more
than 60°:

| Seed (colony) | | All | Outer faces | Webs | Spans | Bodies | Triangles |
|---|---|---|---|---|---|---|---|
| 947 (9) | before | 775 | 42 | 105 | 125 | 545 | 152k |
| | thicker only | 1475 | 10 | 272 | 651 | 552 | 153k |
| | **after** | **552** | **10** | **7** | **0** | 545 | 113k |
| 1040 (12) | before | 741 | 87 | 87 | 246 | 408 | 212k |
| | **after** | **385** | **4** | **3** | **3** | 379 | 145k |
| 978 (10) | before | 769 | 55 | 185 | 99 | 485 | 174k |
| | **after** | **482** | **14** | **1** | **13** | 468 | 132k |
| 28 (study) | before | 702 | 68 | 182 | 125 | 395 | 250k |
| | **after** | **420** | **17** | **3** | **17** | 400 | 177k |

- **Outer faces** (the bright facets): down 75–95%.
- **Webs and spans:** nearly none left.
- **Bodies:** their counts are unchanged. Those are on the bodies' own inner hollows, faint (the inner face is drawn at
  a third of the outer's opacity) and away from the spans and junctions; not touched here.

![Colony 9's crest at about 4.6 m, before (left) and after (right): calm (top), exchange (bottom)](images/28j-shell-crest.jpg)

![The same, the whole span: calm (top), exchange (bottom)](images/28j-shell-close.jpg)

![At about 10 m, before (top) and after (bottom): calm; 2.2, 4.4, 5.4 s](images/28j-shell-10m.jpg)

![At about 15 m, before (top) and after (bottom): the same moments](images/28j-shell-15m.jpg)

![In the study (its 3 cm mesh), close up in an exchange, before (left) and after (right): at about 3.0 s (top) and 5.4 s (bottom)](images/28j-shell-study.jpg)

- **Close up:**
  - The flecks at the crest and along the span's edges are gone, calm and in an exchange.
  - The surface reads continuous.
  - The rows and colours flow as before.
- **At 10 and 15 m:** before and after are nearly indistinguishable. The silhouette, translucency and the event's
  legibility are kept.
- **Images:**
  - **After both revisions:** the animation and the close-up sheet.
  - **Earlier, before the shell change:** the other study and Habitat sheets below. At their distances the comparison
    above shows no visible difference.

## Why 28I's signal was too quiet: the diagnosis

Measured in its shader and in the Habitat before anything was changed.

1. **The transparency hid it.**
   - 28I's colour change was written into the sheet's own colour, and the
     output multiplies that by the sheet's opacity.
   - 04C′'s outer face is about 0.14 opaque, its inner face about 0.04.
   - Only a fifth of the emitted light went through the additive channel,
     which opacity does not scale.
   - So the hue shift was about 3% of a pixel's colour.
2. **No brightness change.**
   - 28I matched the hue to the sheet's own brightness, by design.
   - Its contrast was all chromatic, and at distance the eye reads mostly
     brightness.
3. **A narrow, smooth palette.**
   - Three pastel stops (near white, pink, pale cyan), interpolated by a
     smooth function of the view angle.
   - That made broad even gradients: the plastic look.
   - There was no fine structure and no sharp highlight: its specular is a
     broad `pow(…, 28) × 0.07` on smooth normals.
4. **A front in space, not in the tissue.**
   - The front expanded through space from its origin, colouring whatever
     it crossed.
   - It knew nothing of how the membrane is joined.
5. **Not adapted to distance.** At 14 m its 0.45 m band was about 25 px of
   low-contrast hue.
6. **Minor:**
   - ACES tone mapping compresses highlights.
   - The Habitat's fog (0.0105) takes about 2% at 14 m.

## What 28J does

Four layers, each separate:

| | What | Where |
|---|---|---|
| **1. Body** | At rest, exactly 28I's: the denser outer face, the quiet inner face, the faint thin film at grazing angles | the film's own colour and opacity |
| **2. Paths** (baked once) | A small graph of the grown structure: each body's centre, and each web's or span's ends where it joins its bodies. From the core, the distance through the tissue to every point (Dijkstra), and each young body's (a port's) path to the core. | `tissuePaths`; per vertex `aPath` (distance, routes, row, junction), `aPathB` (core, kind) |
| **3. Event** (per frame) | When it began, the port it entered at and that port's distance from the core, the port it is sent back toward; strength, speeds, gather time, afterglow, width, swell | uniforms `uTxA`, `uTxB`, `uTxC`, set by the driver |
| **4. Optics** (per pixel) | The light it makes in the tissue: spectral thin film, soft flowing rows, wet highlights, depth | the fragment shader, in the additive channel (not hidden by the sheet's transparency) |

### The course of an exchange

1. **Entry:** a pale champagne flash where matter crosses in, gone in about
   0.7 s.
2. **Along the tissue:** a front travels from the entry along that port's own
   path to the core (1.5 m/s), only on that path.
   - What it has passed glows a moment behind it.
   - The tissue swells a few centimetres as it passes, more at junctions.
     This is a vertex displacement.
3. **Gathered:** the core fills over about 0.5 s and holds for 0.9 s.
   - Its eight meridian rows light, as a comb jelly's comb rows do.
   - It swells, and lets go.
4. **Out:** a front leaves the core along every path, through the spans to
   the young growth (1.7 m/s).
   - It weakens with distance and is gone past the furthest growth.
   - If the event was a resident forming, the front is strongest toward the
     port nearest that resident (30% elsewhere).
5. **Afterglow:** about 1.5 s behind each front.

A whole course runs 6–8 s. At rest there is no event light at all.

### The optics

- **Thin-film interference.** The colour comes from a film's thickness, by
  interference at 640, 540 and 460 nm, seen at the angle inside the film.
  - Gold, magenta, blue, turquoise, mint, yellow-green and pink appear as
    the thickness varies, as on a soap film.
  - No palette was picked by hand.
  - The thickness varies with a beating wave, with where the front is (it
    thickens as it passes) and with a slow drift in space itself,
    continuous across the tissue. So the colours move and flow across the
    rows rather than sit in them.
- **Rows.**
  - Soft streaks along the tissue: across each web and span (a span has
    five), and round each body as eight meridians, after a comb jelly's
    comb rows.
  - They waver a little as they go.
  - They give way at junctions, where two parts' rows do not match; at a
    span's foot, where they would gather to a point; and near a body's
    poles, where its meridians meet.
  - Along each row the light swells and travels: the comb's beating, as a
    wave.
  - With distance they widen, smoothly, by the pixel's own distance.
- **Wet highlights.**
  - Ripples moving over the surface tilt the normal only where the event
    is.
  - A sharp highlight (`pow(…, 140)`) takes the film's colour.
  - The result is small, bright, moving highlights.
- **Depth.**
  - A second, deeper film layer, thicker and in other colours, lies under
    the rows.
  - The shell's two faces carry the same pattern a few centimetres apart,
    so the light has real parallax.
- **Distance.** From 5 to 15 m:
  - the front widens (×1.9);
  - the broad light rises;
  - the whole event brightens (up to ×2);
  - fine detail gives way to the glow it makes.

  Up close: rows and highlights. At 10–16 m: a bright travelling band.
- **Brightness.** The event is allowed to brighten, briefly and only where
  it is.
  - Light over whole areas is kept low, because it adds up through every
    layer of the tissue.
  - Thin features (rows, highlights, junctions) carry the brightness.

## The event pathway (M3Y)

- **A film settles** near the form (a lifecycle's `settle`): matter
  arriving.
  - It enters at the port nearest where the film landed.
  - It travels that port's path to the core, is gathered, and is
    redistributed outward.
- **A resident forms** near it (`form`): matter taken up.
  - It is gathered in the core, then sent outward, most toward the port
    nearest that resident.
- **Rest:** while a course is running (9.5 s), further arrivals are absorbed
  into it.
- **Read only:** nothing reaches the simulation.
- **Preview button:**
  - Inward enters at the port furthest through the tissue.
  - Outward is gathered and sent out to all ports.
  - This is the only faked event.

**Note: the lifecycles end.** M3S's colonies run their course and stop (stage
`ended`). Near colonies 9, 10 and 12, real events come in the first two or
three minutes after the page loads, then cease.

## True geometry versus shader behaviour

| | |
|---|---|
| **Geometry** | 28I's 04C′: the same seed salt, the same bodies, spans, openings and crests. One difference, `shellLocal`: a thicker shell (7.6 cm) on the webs and spans and their junctions, thin bands closed (the revision above) |
| **Baked per vertex** (at growth, never animated) | the path data: distance to the core through the tissue, which ports' paths pass, rows, junctions, core, kind |
| **Graph rule** | A span conducts at half cost: stretched tissue carries a signal quickly. Measured as they stand, the spans' high arches were always the long way round: at seed 7, no path used them. Its distances are conduction distances. |
| **Vertex shader** | the event's timing at each point (front, trail, gather, entry) and the swelling (up to about 3 cm along the normal) |
| **Fragment shader** | all colour and light: thin film, rows, highlights, depth, distance compensation |
| **Driver** (JS) | which event, where it entered, which port it is sent to, when; the rest period |

The path is a simplified network, not a geodesic over the mesh:
- through a body, distances are straight-line from where its webs join;
- each part's points take its distances.

At junctions the handover is soft but not exact.

## Isolated views

![The same course at seed 28, three-quarter: calm; in (0.7, 1.5, 2.3 s); gathered (3.1, 3.9 s); out (4.7, 5.5 s); fading (6.4 s)](images/28j-sequence.jpg)

![Taken up at the core (a resident forming): calm; gathered (0.5, 1.2 s); out along the spans (2.0, 2.8 s)](images/28j-outward.jpg)

![Close up: in along the web; the core's meridians as it gathers; out along the span (about 1.0, 2.0, 3.0, 3.8, 4.6, 5.4 s)](images/28j-closeup.jpg)

![28I (left of each pair) and 28J (right), same camera, light and moment: calm; then 1.5, 3.0, 4.4, 5.6 s in; and out at 2.0 s](images/28j-compare-study.jpg)

![Seeds 7 (top) and 101: calm, then 1.5, 3.0, 4.5, 5.8 s](images/28j-seeds.jpg)

The animation above (`28j-transmission.gif`) is the close-up course in real
time, 10 fps.

## In the Habitat (M3Y)

Colony 12's 04C′: at eye level about 10 m away, and about 15 m away.

![About 10 m: calm; then 1.0, 2.2, 3.4 s; calm; 4.4, 5.4, 6.6 s (preview button)](images/28j-habitat-10m.jpg)

![About 15 m (colony 12's is the middle one; the large one at right is colony 9's, about 9 m away): the same moments](images/28j-habitat-15m.jpg)

![28I (top) and 28J (bottom) at about 10 m, same camera and moments: calm; 1.0, 2.2, 4.4, 5.4 s](images/28j-habitat-compare.jpg)

![A real exchange, about 10 m: calm; then 0.8, 2.0, 3.2, 4.4, 5.6 s after a film settled near colony 12's span. It entered at the span's young end, ran up the span into the core, and back out](images/28j-habitat-live.jpg)

- **At about 10 m:** an exchange is clearly an event.
  - The span carries bright spectral rows as the front passes.
  - The core gathers before it.
  - The rest of the scene is untouched.
- **At about 15 m:** it reads as a bright band moving along the span.
  - The entry and the gathering are low in the body, partly hidden by the
    terrain at eye height (known since 28H).
- **Against 28I:** 28I's is a pastel tint sweeping across; 28J's moves
  through the structure and brightens.
- **The real event:** its course followed the actual landing point. In at
  the span's young end, up the span to the core, out again.
  - A second real event, at colony 10, showed the same course, smaller in
    frame.
  - **Real events repeat:** the lifecycles are seeded, so each page load
    brings the same exchanges at the same moments. A film settles near
    colony 10's form at about 29 s and near colony 12's at about 136 s.

## Checked

- **Path network, in node, seeds 28, 7 and 101:**
  - no NaN; 4–5 ports, 2.5–5.9 m through the tissue to the core;
  - 87–90% of points on some port's path;
  - spans carry the furthest ports' paths at every seed.
- **The study:**
  - 28I and 28J side by side;
  - both courses at seed 28, three-quarter and close;
  - the inward course at seeds 7 and 101;
  - a real-time capture for the animation.
- **M3Y:**
  - preview courses at 10 and 15 m;
  - 28I under the same camera;
  - two real events (`settle`, colonies 12 and 10).
- **Frame time in M3Y, at 10 m:** unchanged with an event running
  (8.3 ms median, under 9 ms at the 95th percentile, on a 120 Hz display),
  before and after the revision.
- **Lint and build:** no new warnings; the build passes.
- **Two shader bugs found and fixed during the study:**
  - **`pow()` of a negative number** is undefined, and NaN on this GPU. In
    28J's vertex shader it turned the whole tissue behind the front white.
    The same pattern sat latent in 28I's shader; both now square by hand,
    with the same result wherever 28I had rendered correctly.
  - **`fwidth` inside a dynamic branch** is undefined; it is now taken
    outside.
- **Not checked:**
  - **A real `form` event** (outward toward a port) near a form. The
    outward course is shown with the preview.
  - **Seeds 7 and 101 in the Habitat.** The Habitat grows its own seeds
    per site.
  - **Walking into the core** during an event.

## For review

- **Brightness and colour:**
  - Is the brightness right: expressive for a moment, never glowing?
  - The thin film's colours are physical, not picked. Is the champagne
    entry flash too white?
  - The knobs: `uTxGain` (0.12), the front's width and speeds (`uTxB`,
    `uTxC`).
- **The rows:** soft and flowing now. A faint trace of their gathering
  remains where a span narrows at its crest (most at seed 7).
- **The triangular flecks** at the tightest crests in the Habitat are
  geometry, not the signal: a finer Habitat mesh or a slightly thicker
  shell would remove them, at about twice the triangles for the mesh.
- **Eye level:** the entry and the gathering are low. From eye level the
  span carries most of the event.
- **Next, if this holds:**
  - signals passing between neighbouring forms;
  - the core holding a little light after several exchanges (a memory of
    exchange);
  - a true surface path at junctions.
