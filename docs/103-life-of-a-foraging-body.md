# 103. The life of a foraging body (C06)

> **Status: checkpointed as the preferred exploratory lifecycle and morphology prototype (2026-12-06).** It is not an
> approved live ecological system.
> - **Review:** the lobed body's direction is accepted for further development; its slightly strange, marine character
>   is welcome; the asynchronous behaviour within one body is the most valuable part.
> - **Next:** morphology is developed enough for now. Study 104 connects the body to C2's actual ecology.
> - Behind `?anatomy=F`. In `react-app/src/lib/foragingBody.js`:
>   - the life: `LIFE`, `applyLife`, `lifeOf`;
>   - the refined body: `ORGS.lobedR`;
>   - its life: `ORGS.lobedLife`.
>
>   It is drawn by `stageLife` in `tissueAnatomy.js`.
> - Study 102 was checkpointed first (`6e34865`) as the preferred exploratory direction for spatial foraging anatomy.

Study 102's lobed body (B), given a life:
- it grows toward its matter;
- it forms its ring and its body;
- it lives on in some parts while one part withdraws;
- it bows toward its root, where a newcomer forms.

## 1. One refinement of B

![Before and after: the lobes' margins saddled, the ribs and ring fuller; its arched opening kept](images/c06-s103-refinement.jpg)

**Adopted:**
- **The lobes' margins saddle in a few broad waves.**
  - **How:** near its outline a lobe's membrane also grows along its margin, so the margin is longer than its middle.
  - **Where:** only on the lobes, clearly beyond the body (0.15–0.5 m past its ring). Applied to the body's own margin
    as well (my first version), it sagged into the arched openings.
- **The body's own ribs and ring canal are a little fuller** (+0.8 cm in radius), so its structure reads a little more
  through the tissue. No line is added or lit.

**Tried, not adopted: an inner lip (a velum).**
- **What:** a second membrane hanging inward from the ring canal under the arched margin between the feet, its free
  edge grown so it curls.
- **Result:** in clay it hangs inside the body and is barely seen from outside. It might matter as a second layer in
  the translucent film, which was not tried.

![The lip, tried](images/c06-s103-lip.jpg)

## 2. The body's life

**How it is made.** The life is solved at 56 moments, each a full two-stage solve (Study 102's method). Each moment
starts from where the last left the body, both its structure and its membrane. So the body develops continuously;
nothing is a finished mesh scaled up or faded out. The frames are drawn between moments by interpolation.

**Life time L.** The life runs on its own normalized time L (0–1). Every phase follows from the network's own growth
order and ages.

| Phase (L) | Region | What changes | What drives it |
|---|---|---|---|
| 0–0.52 | The collecting network | Extends toward the matter, each new branch growing out from its parent | The network's own growth order (space colonization's steps), eased |
| from birth | Every vein | Matures: thickens its role, lengthens if it is a rib, lifts if its canals do | Its own age, over 0.4 of the network's growth: older parts first |
| 0.29–0.33 | The ring canal | Forms behind the front, along each arc from one foot to the next | The front passing the ring's age (Study 102's anastomosis), plus a delay |
| 0.33–0.48 | The body | Fills between its ribs and ring, inward from them, and rises as it fills; its margin arches between its feet | The ring closing; its ribs lengthen with their maturity; its membrane holds air |
| 0.45–0.8 | The lobes | Broaden, each in turn, late in its own maturing; their margins saddle | Each lobe's own maturity |
| 0.64–0.83 | One lobe (staged) | Narrows, lowers and dissolves from its tip back to the body's foot, youngest first (as Study 98C's organ) | Its patch's matter staged as gathered |
| throughout | The rest | Lives on, unchanged by that lobe's withdrawal | Untouched by the depletion |
| 0.87–1 | The whole body (staged) | Bows toward its root: its trunk draws in (−16%), its held air eases (−60%) | Staged giving |

**Recorded, procedural, staged, proposed:**
- **Recorded:**
  - the Habitat at 6:30 in C2's live nurse run;
  - the newcomer (pioneer #7), born at 6:31:17 at the release site, beside the body's root.
- **Procedural:** the network, its order of growth, the ring, the structure and the membrane. They come from the
  matter's distribution and Study 102's rules.
- **Staged:**
  - the distribution (Study 102's four patches around a place 2 m out);
  - the life's pace;
  - the depletion of one patch (the 0.15 patch, 300°);
  - the giving.
- **Proposed, not implemented:**
  - pacing the life by C2's own store (what the tissue has gathered);
  - receding where C2's band is really exhausted;
  - giving as C2's release.
  - **Not claimed:** the veins or lobes do not carry matter. This geometry represents a collecting anatomy, not a
    transport mechanism.
- **Not from the actual record:** colony 9's record has no exhausted region (12–44% remained in every cell at 6 h). Its
  life would extend along the strip and form a long, low body, with no recession.

## 3. Motion

Previews, in `docs/presentation/previews/`:
- **`s103_technical_lobed-body-life-habitat_staged-32s.mp4` (the preview):**
  - **Where:** in the Habitat, in the arch's own film, from a camera chosen at 6:30 (FvidA: 0.9 m up, about 4 m
    from the body's centre). No native structure is in front of it.
  - **World:** held at 6:30 for the life, then run 6:30:20–6:34 while it gives, as the newcomer forms.
  - **Ambient motion:** at three-quarters speed.
  - **Cut:** it starts 4 s into the render, where the young network first shows.
- **`…_labelled.mp4`:** the same, with the phase named and its staging stated.
- **`s103_technical_lobed-body-life-isolated_staged-36s.mp4`:** the same life in clay, isolated, from the same camera.
  It is a diagnostic: in the film, the young network and the ring are faint.

![Keyframes: the same eight moments, in the arch's film and in clay](images/c06-s103-keyframes.jpg)

## 4. Assessment

**What works:**
- **Asynchronous life is legible in one body,** in both versions. From about 15 s to 21 s of the Habitat clip, one
  lobe withdraws from its tip while the body stands and the other lobes stay full.
- **Growth reads as development,** not scaling. The network extends; the ring closes behind it; the body fills from
  its veins and rises.
- **The withdrawal keeps the 98C dissolution:** youngest first, back to the body's foot. The foot remains.

**Weaknesses:**
- **The young network is all but invisible in the film,** for the first ~5 s of the clip. Thin bands on the ground,
  seen from 4–5 m, are below what this film shows. The clay version carries that phase.
- **The giving is subtle.** The bow (the apex lowering by about 0.1 m as the trunk draws in) is hard to see in the
  film. The newcomer is visible but modest among the arch's own films at its foot.
- **One camera, fixed.** The body's front lobe faces it, so its withdrawal reads well. Another lobe's would not.
- **The interpolation between moments is linear.** Where a moment changes the body's shape most (the ring closing, the
  lobe's last stretch), its motion is a little even.
- **The living body does not breathe or sway of its own.** Ambient motion is the Habitat's, not the body's.

**Unresolved:**
- **Pacing by recorded state.** Should a life be paced by recorded C2 state (the store's growth, the band's depletion)
  rather than staged? The record supports growth and holding, not recession.
- **Giving.** Is it better expressed by bowing, by withdrawing toward the root, or by dissolving near the newcomer?
- **The inner lip:** whether it reads in the translucent film.

## Process

- **Captures:**
  - isolated still runs at an early world time (16–29 s each);
  - three Habitat still runs at 6:30 (216–218 s each), to choose the camera at the episode time;
  - two motion renders each in the Habitat (279 s each) and in clay (78 s each), the second of each after the margin
    correction below.
- **No simulation runs** beyond the Habitat's own run from 6:30:20 to 6:34 during the clip.
- **A correction:** the first renders used the saddled margins on the body's margin too. They were replaced before
  review, and the superseded encodes were removed by name.
- **The life's solve:** 56 moments, about 10 s in Node, once per page.
