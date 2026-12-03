# 82. The farewell refined: a quiet loss of light (C04)

*2026-12-02 · Phase II, C04, research branch. A refinement of doc 81's expressive farewell on the same resident (12:2),
after your review: its emotional direction was wrong, since it gained energy as it died, and its rib skeleton read as a
comb. Docs 80–81 are committed as a checkpoint (`d20b46c`); this study is uncommitted. Doc 81's directions remain
selectable. W2 and its rate are unchanged, the labelled visual study clock is used, and nothing is applied across the
world.*

![Study 81 and Study 82, stage by stage, one camera](images/c04q-quiet-farewell-board.jpg)

**Previews** (`presentation/final/media/`, 19.8 s each, with `_labelled` copies):
- `ahab12_technical_farewell-quiet_colony12-resident2_visualclock.mp4`: from its side, 1.6 m away, 26° lens.
- `ahab12_technical_farewell-quiet_colony12-resident2_visitor-distance_visualclock.mp4`: eye 1.15 m, 3 m away.

Each runs 1.2 s of the world's own time (×1.5) while it lives. From the simulation's own end event, the world is held
and the visual study clock (not the simulation) carries it, eased into small pauses between stages:
1. weakening, 3.5 s;
2. surrender, 4.5 s;
3. dissolution, 4 s;
4. settling into the pulse, 2.5 s;
5. rest, 3.5 s.

## What changed from Study 81

- **No rise and no glow.** The last breath is gone. Instead its breath slows and grows shallow until it stops, and it
  droops a little. It is never brighter than it was alive.
- **Its light withdraws, from its crest down,** as it loses tension. Its held light and sheen dim, and it reads by its
  body instead: a smoky, muted translucency, darker than the lavender around it.
  - The tones run from smoky lavender, to grey rose and dusty mauve, to muted violet and a translucent mineral.
  - They follow its turns, so the folds keep a little more.
- **Doc 81's surrender is kept:** it sags from its foot and its crest curls inward, its folds softening.
- **No skeleton, combs, strips or holes.** It thins, then recedes softly and unevenly: from its thin edges and one side
  first, with its folds a little longer, all as one material. The marks where its films were released stay closed.
- **One final gesture.** When the body has nearly gone, one slow, small pearl lift of the existing residue's satin
  where it lay. It is the ground infusion's own light, weighted by the matter already in each cell, so nothing is added
  and there is no ring. Then rest.

## Assessment

- **The emotional direction is reversed.** It reads as something delicate losing its light and letting go. It is quiet,
  subdued and continuous, from close up and from walking height.
- **The disappearance is now quick.** The body is nearly gone by φ 2.85, so the stretch where you watch it thin away is
  short. The next small step would hold its presence longer through dissolution and let the soft recession carry the
  disappearance.
- **The pulse is deliberately small.** In motion at visitor distance it reads as the ground where it lay lifting softly
  and settling; in a still frame it is hard to see.
- **Colour is subtle:** smoky and muted rather than distinctly rose. A little more grey rose in the surrender is possible.

## Files

- **Code (uncommitted):**
  - `react-app/src/lib/formMaterial.js`: the quiet branch (`uWq`);
  - `react-app/src/components/LifecycleLayer.jsx`: `quietLook`, the breath slowing on its own phase, and the pulse's
    place;
  - `react-app/src/lib/residuePatch.js`: `RESIDUE_PULSE`, the satin's one pearl lift, otherwise 0.
- **To view:** `/habitat/ahab12?weatherLook=12:2&weatherStyle=quiet`. `window.__weatherLook.clock = 0..4` sets the
  study clock.
- **Images:** `images/c04q-quiet-farewell-board.jpg`.
- **Media:** the two previews above, with rows in the media README.
