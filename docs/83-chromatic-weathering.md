# 83. Chromatic weathering: the quiet farewell's material (C04)

> **Status: not approved (2026-12-02).** You found the result muddy, yellowish and like aged plastic, a particular risk
> across the whole Habitat. Kept as a rejected experimental checkpoint. The finding below (colour carried by the
> membrane's held light) stands; the absorptive dark-nacre direction is not to be developed further (doc 84).

*2026-12-02 · Phase II, C04, research branch. Polish of Study 82 on resident 12:2. Study 82 is committed as a
checkpoint (`427ecb8`) and stays as it was: `weatherStyle=quiet` with no material set. W2 is unchanged, the labelled
visual study clock is used, and nothing is applied across the world. This study is uncommitted.*

![Study 82 and the three materials on its motion](images/c04m-chromatic-weathering-board.jpg)

**Previews of the chosen treatment, dark nacre** (`presentation/final/media/`, 19.8 s each, with `_labelled` copies):
- `ahab12_technical_farewell-dark-nacre_colony12-resident2_visualclock.mp4`: from its side.
- `ahab12_technical_farewell-dark-nacre_colony12-resident2_visitor-distance_visualclock.mp4`: eye 1.15 m, 3 m away.

## Why Study 82 lost its colour

A thin membrane is drawn premultiplied. Its surface colour covers what is behind it only by its alpha (here about
0.06–0.14). What you see of it is mostly its held light, added on top.

Study 82 put its colour into that held light and then dimmed it, so the darker it became, the less colour reached the
screen: the violet ground showed through about 90 % of every pixel. Its thin, even alpha and its even pale fresnel rim
are also what read as adhesive tape.

## What changed

**Colour is carried by its body, not its light.** As its light withdraws, it becomes a darker, absorbing, chromatic
material, so dimming it no longer takes its colour away. It is still never brighter than it was alive, and its emission
is not raised. Its optical density varies over its surface: denser in its folds, in a slow nacre-like clouding and
toward its foot, thinner at its free edges.

**The three treatments**, the same palette weighted differently:
- **Dark nacre:** smoky lavender into mauve and dusty rose where it is thicker. Its turns cool toward a grey-green and
  blue-green undertone, with a restrained champagne in its folds face-on and a soft pearly clouding.
- **Smoky opal:** a deep smoky violet holding soft pockets of colour that turn with the view.
- **Weathered tissue:** mauve into dusty rose. Its thin places wither toward grey-green and its edges dry to a mineral
  warmth.

**Its edge** is delicate and uneven, in its own colour, not an even pale line.

**Dissolution:** its body is held longer and the uneven recession starts earlier, so the softening and thinning are seen
before it fades. The colour left in it lingers along its folds, then turns to the ground residue's own tone.

**The final gesture:** a slightly stronger, slower pearl lift of the existing residue where it lay, with a little rose
and champagne warmth that cools toward opal with the view. It widens softly as it fades (a Gaussian, never a ring), then
returns to the ground's colour. It sits only within matter already there.

## Assessment

- **Dark nacre is the strongest.** It has the whole palette in one continuous material, depth from its uneven density
  and clouding, and it stays in the Habitat's violet register.
  - The weathered tissue is the most colourful but leans pink-brown.
  - The smoky opal is the most restrained but stays close to the ground's own colour.
- **Remaining weaknesses:**
  - At walking distance it reads mostly as a darker, tinted veil; the nacre clouding is subtle except close up.
  - The warm tones could drift toward brown under other light.
  - The pulse now reads at visitor distance but is subtle from the side.
  - One resident, one seed, a visual study clock; not yet tied to ecological time.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/formMaterial.js`: the quiet branch's materials (`uWm`);
  - `react-app/src/components/LifecycleLayer.jsx`: `QUIET_MATERIALS`, the held presence and pulse;
  - `react-app/src/lib/residuePatch.js`: `RESIDUE_PULSE_TINT`.
- **To view:** `/habitat/ahab12?weatherLook=12:2&weatherStyle=quiet`, then `window.__weatherLook.material` set to
  `'nacre' | 'opal' | 'tissue'` and `window.__weatherLook.clock = 0..4`.
- **Images:** `images/c04m-chromatic-weathering-board.jpg`.
- **Media:** the two previews above, with rows in the media README.
- **Capture scripts:** `research/c04/capture/`.
