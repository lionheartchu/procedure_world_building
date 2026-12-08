# Asset and reference register

> **Draft for the author's review (2026-12-08, revised with the booklet's final edit), uncommitted.**
>
> **Sources:**
> - the repository, on `main` and on the research branch;
> - the reference record, [`docs/references/README.md`](../references/README.md);
> - `docs/atlas-content.md` and the Atlas source;
> - the installed packages;
> - metadata embedded in the images;
> - the licence pages of the original sources, checked on 2026-12-08.
>
> Where something was not recorded, this says so; nothing is inferred. Embedded metadata is evidence for the author to
> confirm, never proof of authorship.

## How to read it

- **Purpose:**
  - research reference;
  - concept exploration;
  - art direction;
  - supplementary illustration;
  - runtime asset;
  - presentation material;
  - dependency.
- **Redistribution status:**
  - **Permitted:** the licence (verified) allows public redistribution under the stated conditions.
  - **Not redistributed:** used or loaded, but not copied into this repository or site.
  - **Citation only:** a link or title; no copy kept.
  - **Public, permission unverified:** currently published here, with no recorded permission. A recommendation follows.
  - **Private:** kept locally. It stays out of the repository and the booklet unless the author approves.
  - **Unconfirmed:** the creator or generating tool has not been confirmed by the author.
- **Use and redistribution are different.** Permission to use an asset is not permission to publish it again, and
  attribution alone does not grant that right.

## 1. What the project itself produces

| Category | What it is | Where |
|---|---|---|
| **Procedural content** | Explore's world (terrain, water, sediment record, colonies, branching), the Habitat's membranes, formations and gathering tissue, generated at run time by the project's algorithms from seeds and parameters | `react-app/src/lib/`, `react-app/src/components/` |
| **Simulation-driven content and recorded behaviour** | Lifecycles, the material cycle, mutual support, renewal, weathering, the gathering tissue; headless runs and their figures | `react-app/src/lib/lifecycle.js` and others; `research/`; figures in `docs/images/` |
| **Authored parameters and representational mappings** | Seeds and colony sites, constants, palettes, shader mappings (for example the atmosphere's mapping from the observer's weights) | `react-app/src/lib/habitat.js`, `lib/worldLook.js` and others |
| **Made within the project** | The Atlas specimen drawings (SVG drawn in code, commit `53bb1c5`); the favicon; the README's SVG labels and dividers | `react-app/src/atlas/specimens/`, `react-app/public/favicon.svg`, `docs/images/readme/*.svg` |
| **AI-assisted code and documentation** | Much of the code and documentation was generated or modified with Claude Code (Anthropic) under the author's direction and review. ChatGPT (OpenAI) assisted the documentation. The code is not all hand-written | across the repository |
| **The project's own captures and presentation material** | Screenshots, clips, figures, the Final Review video | `docs/images/`, `docs/presentation/` (local), YouTube |

## 2. Assets shipped in the app or the live site

| Asset | Creator and source | Where it appears | Purpose | Licence or permission | Attribution | Redistribution |
|---|---|---|---|---|---|---|
| **Figtree** | The Figtree Project Authors (github.com/erikdkennedy/figtree) | Interface type; loaded from Google Fonts in `react-app/index.html` | Runtime asset | SIL Open Font License 1.1 (verified: google/fonts `ofl/figtree/OFL.txt`) | None required to use it | **Not redistributed:** fetched from Google's servers; no font files in the repository |
| **Syne** | The Syne Project Authors (gitlab.com/bonjour-monde/fonderie/syne-typeface) | Display type; the same link | Runtime asset | OFL 1.1 (verified) | None required to use it | **Not redistributed** |
| **Cormorant Garamond** | Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) | Named in `react-app/src/MorphologyStudy.css` only | — | OFL 1.1 (verified) | — | **Not loaded.** No stylesheet loads it, so browsers fall back to installed serifs. The README's "Fonts from Google Fonts (Figtree, Syne, Cormorant Garamond)" overstates |
| **Atlas portal illustrations** (5 WebP copies) | Not recorded: `docs/atlas-content.md` says "How they were made is not recorded". The originals (`docs/references/atlas-layout/`) contain C2PA metadata with OpenAI and ChatGPT entries and the source type `trainedAlgorithmicMedia`; the WebP copies carry none | The Atlas portal on the live site; `react-app/src/atlas/portal/` | Supplementary illustration | AI-generated according to their content credentials; the generating service's terms apply. Tool and authorship unconfirmed; no exclusive ownership claimed | No visible credit on the page (a code comment in `Portal.jsx`: "conceptual illustrations, shown as supplied"). A label is prepared in §11 | **Public; AI-generated, tool unconfirmed** |
| **Six external reference images** | Credited by artist in the Atlas (`content.js`): Ratté (two), Steensen, thatgamecompany, Giant Squid, Beesley. Details in §5 | The Atlas (`react-app/src/atlas/assets.js`) | Research reference | No permission recorded | Artist named | **Removed from the Atlas in the working tree (§11)**, replaced by links. The live site serves them until the next deploy |
| **Eleven AI-generated concept and design studies** | See §6 | The Atlas | Concept exploration | Not verified. The generating service's terms apply; no exclusive ownership claimed | Labelled "AI-generated concept study" or "AI-generated design study · proposed behaviour". A note calls them "not renders of the app, and not evidence that anything they show exists" | **Public**; tool unconfirmed |
| **Twenty-one of the project's own captures and figures** | The project | The Atlas | Documentation | The project's own | — | **Permitted** (the project's own) |

## 3. Software dependencies

Verified from the installed packages' metadata (`react-app/node_modules/*/package.json`).

| Package | Version | Licence | Used |
|---|---|---|---|
| react, react-dom | 19.2.8 | MIT | Runtime |
| three | 0.185.1 | MIT | Runtime |
| @react-three/fiber | 9.7.0 | MIT | Runtime |
| @react-three/drei | 10.7.8 | MIT | Runtime |
| firebase | 12.19.0 | Apache-2.0 | Runtime (the Library, hosting) |
| vite | 8.2.2 | MIT | Build |
| @vitejs/plugin-react | 6.1.1 | MIT | Build |
| oxlint | 1.81.0 | MIT | Lint |
| @types/react, @types/react-dom | 19.2.18, 19.2.5 | MIT | Types |

- **Permitted.** MIT and Apache-2.0 allow redistribution of the built site.
- **Notices.** Both licences ask for their notices to accompany redistributed copies, and the deployed build carried
  none.
  - **Added:** `react-app/public/third-party-notices.txt`. It is served at `/third-party-notices.txt` from the next
    deploy.
  - **What it lists:** the 24 packages a production build actually bundles (recorded by a build of the research branch,
    2026-12-08). Each comes with the licence text it ships. For packages that ship none, it gives their repository's
    LICENSE: firebase-js-sdk (Apache-2.0, with BSD-3-Clause for its protobuf code) and react-three-fiber (MIT).
  - **Coverage:** the firebase packages are Apache-2.0; `idb` is ISC; everything else is MIT.
  - **Upkeep:** regenerate it when dependencies change.

## 4. Audio and video

| Asset | Creator and source | Where | Licence | Required attribution | Status |
|---|---|---|---|---|---|
| **'Meanwhile'** | Scott Buckley, [scottbuckley.com.au/library/meanwhile](https://www.scottbuckley.com.au/library/meanwhile/) | The Final Review video only; not in the app or the repository | CC BY 4.0 (verified on the source page, 2026-12-08) | "'Meanwhile' by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au". On YouTube the credit must be in the video description | **Verified 2026-12-08:** the description credits the title, creator, licence (with link) and source. Two small additions are proposed in §11 |
| **The Final Review video** | The author, on YouTube | Linked from the README and the booklet | The author's | — | Presentation material |

## 5. External references (others' work)

- **Coverage:** recorded sources come from the reference record and the studies.
- **The booklet** embeds none of these; it cites them as text.

**Images kept in the public repository or the live Atlas**

| Reference | Creator | Source recorded | Where it appears | Purpose (as recorded) | Redistribution |
|---|---|---|---|---|---|
| ***Plane of Incidence*** (2024) | Sabrina Ratté | Work page [sabrinaratte.com/PLANE-OF-INCIDENCE-2024](https://sabrinaratte.com/PLANE-OF-INCIDENCE-2024); the images' own sources not recorded | `docs/references/Plane of Incidence1.jpg`, `…2.png`, `…3.png`; `library/plane-of-incidence-still.jpg`; `docs/images/readme/ref-plane-of-incidence.jpg` (tracked, referenced nowhere); the Atlas (two) | The primary visual inspiration | **Public, permission unverified** |
| ***The Ephemeral Lake*** (2024) | Jakob Kudsk Steensen | Not recorded | `The Ephemeral Lake.webp`; `docs/images/readme/ref-ephemeral-lake.jpg` (tracked, referenced nowhere); the Atlas | Secondary conceptual and spatial reference | **Public, permission unverified** |
| ***Hylozoic Ground*** (2010) | Philip Beesley | Canada Pavilion, Venice Architecture Biennale. Image supplied by the author on 2026-10-28; its source not recorded | `Hylozoic Ground.png`; the Atlas | A responsive environment, for Study 11, phase B | **Public, permission unverified** |
| ***Journey*** (2012) | thatgamecompany | Not recorded | `journey.jpg`; the Atlas | Atmosphere only | **Public, permission unverified** |
| ***ABZÛ*** (2016) | Giant Squid | Not recorded | `abzu1.jpeg`, `abzu2.webp` (the Atlas shows `abzu2`) | Atmosphere; later, moving through a place (Study 11) | **Public, permission unverified** |
| ***XenoCells*** | Alisa Andrasek / Wonderlab | Project page [alisaandrasek.com/projects/xenocells](https://www.alisaandrasek.com/projects/xenocells) | `library/xenocells.jpg` | Membrane language (Study 25) | **Public, permission unverified** |
| ***Floraform*** | Nervous System | [n-e-r-v-o-u-s.com/projects/floraform](https://n-e-r-v-o-u-s.com/projects/floraform/); a blog post cited in Study 101 | `library/floraform.jpg` | Growth (studies 25, 100, 101) | **Public, permission unverified** |
| **Three images with unrecorded sources, removed on `main`** | Unknown | — | `fragment-material-ref.jpeg` (commit `c923a84`); `library/geode.jpg`, `library/lacquer-gold.jpg` (`687a7a0`) | — | No longer tracked, but **still in the public history on `origin/main`**. Removing them would need a history rewrite, which is not proposed |

**Links and titles only (citation only)**
- **Studio DRIFT, *Shylight*:** [studiodrift.com/work/shylight](https://studiodrift.com/work/shylight/). Opening and
  cupping; staggered folds (Study 25).
- **Ernesto Neto, *Navedenga* (1998):**
  [Tanya Bonakdar Gallery](https://www.tanyabonakdargallery.com/exhibitions/27-ernesto-neto-navedenga-and-the-ovaloids-tanya-bonakdar-gallery-new-york/)
  (Study 28G).
- **Ruth Asawa, *Continuous Form within a Form*:** [ruthasawa.com](https://ruthasawa.com/art/sculpture/) (Study 28G).
- **Neri Oxman, *Aguahoja*:** [oxman.com/projects/aguahoja](https://www.oxman.com/projects/aguahoja). Skin to support
  (tendril and sheath); one continuous material (B03).
- **Mycelium and *Physarum*:** articles, and a Commons photograph (Tim Tim, CC BY-SA 4.0), linked in the reference
  record and Study 10. No image kept.
- ***Annihilation*:** conceptual inspiration only. No image kept, by intent (`docs/project-status-2026-10.md`).
- **Karin Mørch, *Amorphous***, and other B03 links: in the reference record.

**Kept locally (private)**
- **Comb jelly photograph** (`comb-jelly-iridescence.png`): studies 28F, 28I and 28J. It appears to be Kong of Lasers'
  Wikimedia photograph (CC BY 3.0); not confirmed.
- **Two photographs of Chiharu Shiota's work:** titles and sources not recorded (Study 28F).
- **Daniel Wurtzel, *Magic Carpet*** (`docs/references/Magic Carpet.mov`): 02's reference in Study 28E, in concept
  only. Its source is not recorded.
- **Session pastes:** reference images shared in chat (`docs/references/session-pastes/`, git-ignored). Listed by
  file in the reference record; most sources are not recorded.
- **The Core studies' packs** (`Core_Reference_Pack/`, `core-armature/`): studies 52–58.

**Cleanup:** applied in the working tree; see §11. The images are replaced by citations and links. The repository
copies are untracked at the integration commit, and the Atlas change goes live with the next deploy.

## 6. AI-generated images

Metadata was checked on 2026-12-08. It is evidence for the author to confirm.

| Images | Embedded metadata | Where | Purpose | Status |
|---|---|---|---|---|
| **Concept studies** (12): `vox-ref1`–`4`, `base-rev1`, Dream Organism, Bridgework, Membrane Bloom, Shard : residue language, Ambient Particles, `branching1`–`2` | C2PA with OpenAI and ChatGPT entries, `trainedAlgorithmicMedia` | `docs/references/concept-studies/`; five in the Atlas | Concept exploration (studies 03, 05, 07, 08) | Public, labelled "AI-generated concept studies" in the reference record and the Atlas. **Tool unconfirmed.** No exclusive ownership claimed |
| **Design studies** (6): `01-habitat`, `02`, `03`, `04-body1`, `05-body2`, `conduit-01` | The same | `docs/references/`; all six in the Atlas | Concept exploration (Study 10) | As above |
| **Boards** (3): Colony Encounter Study, Morphology Range Study, tendril morphology | The same | `docs/references/`. A crop of the tendril board, `docs/images/readme/ref-tendril-study.jpg`, illustrates the reference record ("AI-assisted") | Concept exploration (Study 28D; tendril and sheath) | As above |
| **Atlas layouts** (3): Atlas Portal-1, `ChatGPT Image Oct 21, 2026, 12_40_34 PM`, `page-ref1` | The same | `docs/references/atlas-layout/` | Art direction (typography, composition) | As above |
| **Atlas portal originals** (5) | The same | `docs/references/atlas-layout/`; WebP copies at run time (§2) | Supplementary illustration | **Provenance unconfirmed** |
| **Composites containing AI board panels** | — | `docs/images/28d-reference.jpg`; `docs/images/08-compare-ref1.png` | Documentation | Label them as containing AI concept panels |
| **Collective-morphogenesis pack** (5 PNG and a README) | None found. Its README calls it a "Design Reference Pack" of "process/morphology diagrams" and names no maker | `docs/references/collective-morphogenesis/` | Concept exploration | **Unconfirmed** |
| `emergence_ref1.jpeg` | C2PA with Google SynthID markers, consistent with `PROJECT_DIRECTION.md` (Gemini) | `docs/`, untracked | Atmospheric design reference (107D, Emergence) | **Private** |
| `quiet_ref1.png` | C2PA with OpenAI and ChatGPT entries. **This conflicts with** `PROJECT_DIRECTION.md`, which says Gemini for both 107D references | `docs/`, untracked | Atmospheric design reference (107D, Quiet) | **Private; tool to confirm** |
| `dust_ref1.jpeg` | C2PA with Google SynthID markers | `docs/`, untracked | Palette reference (Study 91) | **Private; provenance unconfirmed** |

## 7. Private reference packs (local only)

These are not published without approval:
- `Study90_References/`
- `docs/references/session-pastes/` (git-ignored)
- `docs/references/Core_Reference_Pack/`
- `docs/references/core-armature/`
- `docs/references/habitat-direction/`
- `docs/references/M5-transmission/`
- the Shiota photographs and the comb jelly photograph
- `Magic Carpet.mov`
- `emergence_ref1.jpeg`, `quiet_ref1.png`, `dust_ref1.jpeg`

Their contents were not audited for redistribution, because they are not to be published.

## 8. Influences

A small selection of references recorded at the time as shaping a design decision.

| Reference | What was learned or adapted | Level | Where it shows |
|---|---|---|---|
| Sabrina Ratté, *Plane of Incidence* | Translucent, ambiguous materiality; one continuous world rather than objects placed on terrain | Visual language | The overall visual direction; tendril and sheath |
| Philip Beesley, *Hylozoic Ground* | An environment that senses visitors through many small, distributed elements, and notices without centring on them | Behaviour | Study 11, phase B: a membrane yielding to a visitor while its own cycle continues |
| Studio DRIFT, *Shylight* | Opening and cupping; staggered folds | Behaviour | Study 25's living membrane |
| Nervous System, *Floraform* | Global form from local differences in growth (a longer edge ruffles) | Generation method | Study 25's rim; the morphology studies 100–101 |
| Ernesto Neto, *Navedenga*; Ruth Asawa, *Continuous Form within a Form* | Membrane tension, continuous transitions, interior and exterior space | Structure | The 04C porous membrane (28G) |
| Mycelial networks; *Physarum* | Exploration and redistribution; veins that thicken with what flows | Behaviour, structure | The conduit revised by mycelium's growth logic (10); transmission read as redistribution (47); the gathering tissue's vein strength (102) |
| *Journey*, *ABZÛ* | Luminous air and water (not their palette); moving through a place at its own scale | Atmosphere, presence | First-person presence (Study 11) |

**Methods named in the studies** (no publication is cited for them):
- seeded noise (01);
- a sediment simulation (02);
- a density field meshed with marching tetrahedra, compared with surface nets (03);
- L-systems (07, 08);
- surface nets (28B, 28F, 28G, 36);
- position-based sheet growth (28B, 28K);
- space colonization (101–103, and the live tissue's network);
- the Gabriel graph (49).

**The author's background:** earlier work in Rhino and Grasshopper informed the exploration of generative morphology
(the author's statement).

**Also consulted** (recorded in the studies, not cited in the booklet):
- XenoCells (25);
- the comb jelly (28F, 28I, 28J);
- Chiharu Shiota (28F);
- *Magic Carpet* (28E);
- *The Ephemeral Lake* (traces of time);
- *Annihilation* (concept only);
- *Turritopsis dohrnii* (10);
- Chihuly (52, 55–57), Fornes, and Beesley's *Grove* and *Meander* (52) for the archived Core;
- the material references pasted for 28C–B03 and E01.

## 9. Corrections to existing public text

- **README credits:**
  - Cormorant Garamond is named but not loaded, and the fonts are fetched from Google, not redistributed;
  - update the AI roles to the author's current description.
- **`PROJECT_DIRECTION.md`, line 280:** it says both 107D references were made with Gemini, but `quiet_ref1.png`'s
  metadata names OpenAI and ChatGPT. Correct it once confirmed.
- **Two unreferenced copies** of external images in `docs/images/readme/`: see §5.
- **External images in the repository and the live Atlas:** see §5.
- **Third-party notices for the deployed site:** see §3.

## 10. Open questions for the author

1. **The portal illustrations' wording:**
   - your 2 December Atlas review recorded them as made with ChatGPT on 22 October (the deferred README in the release
     worktree says so);
   - your 8 December note says their provenance is unconfirmed;
   - the booklet and `main`'s public README say "tool unconfirmed".

   Which should stand?
2. **The YouTube description:** add the two small changes in §11?
3. **Confirmations only you can give** (nothing in the booklet depends on them):
   - the tool behind `quiet_ref1.png`;
   - the origin of `dust_ref1.jpeg`;
   - who made the collective-morphogenesis pack.

## 11. External images: cleanup (applied in the research working tree, 2026-12-08; not committed or deployed)

**Applied**
- **The Atlas** (`react-app/src/atlas/`):
  - the six external images are no longer imported or bundled (`assets.js`);
  - each precedent shows "Image not reproduced here" and a link to the work's own page (`content.js`, `Chapter.jsx`);
  - the Fragments chapter's hero is the labelled concept study *Dream Organism* in place of Ratté's image.
  - Following your 2 December decision, the portal carries no provenance line.
- **The reference library** (`docs/references/README.md`): every external image is replaced by a link to the work.
  A dry-run three-way merge with `main`'s version of the file gives no conflict.

**Links used,** all checked on 2026-12-08:

| Work | Link |
|---|---|
| Sabrina Ratté, *Plane of Incidence* (2024) | https://sabrinaratte.com/PLANE-OF-INCIDENCE-2024 |
| Jakob Kudsk Steensen, *The Ephemeral Lake* (2024) | https://www.jakobsteensen.com/theephemerallake |
| Philip Beesley, *Hylozoic Ground* (2010) | https://en.wikipedia.org/wiki/Hylozoic_Ground · https://www.philipbeesleystudio.com |
| thatgamecompany, *Journey* (2012) | https://thatgamecompany.com/journey/ |
| Giant Squid, *ABZÛ* (2016) | https://abzugame.com/ |
| Alisa Andrasek / Wonderlab, *XenoCells* | https://www.alisaandrasek.com/projects/xenocells |
| Nervous System, *Floraform* | https://n-e-r-v-o-u-s.com/projects/floraform/ |

**At the integration commit** (explicit paths, local copies kept), untrack with `git rm --cached`:
- `docs/references/Plane of Incidence1.jpg`, `Plane of Incidence2.png`, `Plane of Incidence3.png`;
- `docs/references/library/plane-of-incidence-still.jpg`;
- `docs/references/journey.jpg`, `abzu1.jpeg`, `abzu2.webp`;
- `docs/references/The Ephemeral Lake.webp`, `Hylozoic Ground.png`;
- `docs/references/library/xenocells.jpg`, `library/floraform.jpg`;
- `docs/images/readme/ref-plane-of-incidence.jpg`, `ref-ephemeral-lake.jpg`.

They stay in the public history; no rewrite is proposed.

**README credits, on the integration branch** (`main` rewrote this region, so editing it here would conflict):
- **Fonts:** "Figtree and Syne, loaded from Google Fonts (SIL Open Font License 1.1)". Cormorant Garamond is never
  loaded.
- **Notices:** a link to `/third-party-notices.txt`.
- **The Atlas's concept studies and boards:** "AI-generated and labelled as such".
- **External references:** linked, "not their images".
- **The portal illustrations:** "AI-generated conceptual illustrations (tool unconfirmed)", unless question 1 is
  settled otherwise.
- **AI roles:** your confirmed roles for ChatGPT, Claude Code and Gemini, with your sentence on intentions and
  approvals.
- **The register:** a link to it.

**YouTube description ('Meanwhile').** It already credits the title, creator, licence and source. Two additions are
proposed:
- **A space:** "Scott Buckley (released under CC BY 4.0)" in place of "Buckley(released".
- **"Edited for this video":** CC BY 4.0 treats music synchronised with moving images as adapted material (§1(a)), and
  adapted material must be marked as modified (§3(a)(1)(B)).
