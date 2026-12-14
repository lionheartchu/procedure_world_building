# Asset and reference register

What Residual Ecology publishes, where it comes from, and on what terms.
- **Sources:**
  - the repository and the live site;
  - the reference library ([`docs/references/README.md`](../references/README.md));
  - the installed packages;
  - metadata embedded in the images;
  - each source's licence page, checked on 8 December 2026.
- **Gaps:** where a source or maker was not recorded, this register says so rather than guessing.
- **Use and redistribution are different.** Permission to use something is not permission to publish it again, and
  attribution alone grants neither.

**Contents**
1. [What the project produces](#1-what-the-project-produces)
2. [Assets in the published site](#2-assets-in-the-published-site)
3. [Software dependencies](#3-software-dependencies)
4. [Audio and video](#4-audio-and-video)
5. [External references](#5-external-references)
6. [AI-generated images](#6-ai-generated-images)
7. [Material kept private](#7-material-kept-private)
8. [Influences](#8-influences)
9. [Provenance not confirmed](#9-provenance-not-confirmed)

**Status terms used below**
- **Redistributed under licence:** published here under a licence that allows it.
- **Loaded, not redistributed:** fetched from its provider at run time; no copy in the repository.
- **Cited by link:** credited with a link to the work; no copy published.
- **Published, own work:** the project's own captures, figures and code.
- **Published, AI-generated:** published and labelled as AI-generated; no exclusive rights claimed.
- **Private:** kept locally for study; not published.

## 1. What the project produces

| Category | What it is | Where |
|---|---|---|
| **Procedural content** | Explore's world (terrain, water, sediment record, colonies, branching) and the Habitat's membranes, formations and gathering tissue, generated at run time from seeds and parameters | `react-app/src/lib/`, `react-app/src/components/` |
| **Simulation-driven content** | Lifecycles, the material cycle, mutual support, renewal, weathering and the gathering tissue; headless runs and their figures | `react-app/src/lib/lifecycle.js` and others; [`research/`](../../research/README.md) |
| **Authored parameters and mappings** | Seeds, colony sites, constants, palettes and the shader mappings that draw the simulation | `react-app/src/lib/habitat.js`, `lib/worldLook.js` and others |
| **Made within the project** | The Atlas specimen drawings (SVG drawn in code), the site icon, the README's SVG labels and dividers | `react-app/src/atlas/specimens/`, `react-app/public/favicon.svg`, `docs/images/readme/*.svg` |
| **AI-assisted development** | Developed with AI tools under the author's direction. Each tool's role (ChatGPT, Claude Code, Gemini) is set out in one place: the README's [AI-assisted development](../../README.md#credits) credit | across the repository |
| **Captures and presentation material** | Screenshots, clips, figures, the course booklet and the Final Review video | `docs/images/`, [`docs/booklet/`](../booklet/layout/residual-ecology-booklet.pdf), YouTube |

## 2. Assets in the published site

| Asset | Source | Where it appears | Licence or terms | Status |
|---|---|---|---|---|
| **Figtree** | The Figtree Project Authors (github.com/erikdkennedy/figtree) | Interface type | SIL Open Font License 1.1 | Loaded, not redistributed (Google Fonts) |
| **Syne** | The Syne Project Authors (gitlab.com/bonjour-monde/fonderie/syne-typeface) | Display type | SIL Open Font License 1.1 | Loaded, not redistributed (Google Fonts) |
| **Cormorant Garamond** | [Christian Thalmann](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/METADATA.pb) · [Copyright 2015 The Cormorant Project Authors](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt) | The Atlas's serif | SIL Open Font License 1.1 | Loaded, not redistributed (Google Fonts, when the Atlas opens) |
| **Atlas portal illustrations** (5) | AI-generated; the originals' content credentials (C2PA) record OpenAI and ChatGPT. How they were made is not otherwise recorded | The Atlas portal | The generating service's terms | Published, AI-generated. Shown without a provenance line on the page, by design; disclosed here and in the README |
| **AI-generated concept and design studies** (11 submission originals plus 3 Phase II studies) | See §6 | The Atlas | The generating service's terms | Published, AI-generated; labelled "AI-generated concept study" or "AI-generated design study" on the page |
| **External references** | See §5 and §6 | Fragments | Terms recorded per source | Seven artwork images pending publication review, scientific plates, official players and links |
| **Captures and figures** | The project | The Atlas | — | Published, own work |
| **Third-party notices** | Generated from the production build | [`/third-party-notices.txt`](https://residual-ecology.web.app/third-party-notices.txt) | — | Published |

The morphology study pages also name Cormorant Garamond; it is loaded only when the Atlas opens.

## 3. Software dependencies

From the installed packages' metadata.

| Package | Version | Licence | Use |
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

**Notices file.** The site redistributes these packages in its JavaScript, under their licences.
[`react-app/public/third-party-notices.txt`](../../react-app/public/third-party-notices.txt) lists the 24 packages a
production build bundles, each with its licence text, and the site serves it at `/third-party-notices.txt`:
- the firebase packages are Apache-2.0, with BSD-3-Clause for their protobuf code;
- `idb` is ISC;
- everything else is MIT.

## 4. Audio and video

| Asset | Source | Where | Licence | Attribution |
|---|---|---|---|---|
| **'Meanwhile'** | Scott Buckley, [scottbuckley.com.au/library/meanwhile](https://www.scottbuckley.com.au/library/meanwhile/) | The Final Review video only; the application has no sound | CC BY 4.0 | Credited in the video description: title, creator, licence and source |
| **The Final Review video** | The author, [youtu.be/6wGCXQ0HwRg](https://youtu.be/6wGCXQ0HwRg) | Linked from the README and the booklet | The author's | — |

## 5. External references

Others' work, studied for one quality each and translated rather than copied. The December 8 submission links to these works. The Fragments release candidate below includes seven excerpts.

| Work | Creator | Link | Used for |
|---|---|---|---|
| *Plane of Incidence* (2024) | Sabrina Ratté | [sabrinaratte.com](https://sabrinaratte.com/PLANE-OF-INCIDENCE-2024) | The primary visual inspiration: translucent, ambiguous material; one continuous world |
| *The Ephemeral Lake* (2024) | Jakob Kudsk Steensen | [jakobsteensen.com](https://www.jakobsteensen.com/theephemerallake) | Traces of time; a form and its environment read together |
| *Hylozoic Ground* (2010) | Philip Beesley | [Wikipedia](https://en.wikipedia.org/wiki/Hylozoic_Ground) · [philipbeesleystudio.com](https://www.philipbeesleystudio.com) | A responsive environment (Study 11) |
| *Journey* (2012) | thatgamecompany | [thatgamecompany.com](https://thatgamecompany.com/journey/) | Atmosphere only |
| *ABZÛ* (2016) | Giant Squid | [abzugame.com](https://abzugame.com/) | Atmosphere; moving through a place (Study 11) |
| *XenoCells* | Alisa Andrasek / Wonderlab | [alisaandrasek.com](https://www.alisaandrasek.com/projects/xenocells) | Membrane language (Study 25) |
| *Floraform* | Nervous System | [n-e-r-v-o-u-s.com](https://n-e-r-v-o-u-s.com/projects/floraform/) | Growth (studies 25, 100, 101) |
| *Shylight* | Studio DRIFT | [studiodrift.com](https://studiodrift.com/work/shylight/) | Opening, cupping, staggered folds (Study 25) |
| *Navedenga* (1998) | Ernesto Neto | [Tanya Bonakdar Gallery](https://www.tanyabonakdargallery.com/exhibitions/27-ernesto-neto-navedenga-and-the-ovaloids-tanya-bonakdar-gallery-new-york/) | Membrane tension (Study 28G) |
| *Continuous Form within a Form* | Ruth Asawa | [ruthasawa.com](https://ruthasawa.com/art/sculpture/) | Interior and exterior space (Study 28G) |
| *Aguahoja* | Neri Oxman | [oxman.com](https://www.oxman.com/projects/aguahoja) | One continuous material (tendril and sheath; B03) |
| Mycelium and *Physarum* | Research articles; a Wikimedia Commons illustration (Tim Tim, CC BY-SA 4.0) | In the reference library and Study 10 | Mechanisms of redistribution (studies 10, 47, 102) |

**Earlier copies in the public history.** The repository published images of the works above until 8 December 2026,
and three images of unrecorded source until 2 December. The December 8 cleanup removed them from that release, but older
commits still contain them; removing them would mean rewriting the public history, which has not been done.

## 6. AI-generated images

None of these is procedural output or simulation evidence. The tool named is the one their embedded content
credentials record; no exclusive rights are claimed.

| Images | Content credentials | Where | Purpose | Status |
|---|---|---|---|---|
| **Concept studies** (12): `vox-ref1`–`4`, `base-rev1`, Dream Organism, Bridgework, Membrane Bloom, Shard : residue language, Ambient Particles, `branching1`–`2` | OpenAI, ChatGPT | `docs/references/concept-studies/`; five in the Atlas | Concept exploration (studies 03, 05, 07, 08) | Published, AI-generated |
| **Design studies** (6): `01-habitat`, `02`, `03`, `04-body1`, `05-body2`, `conduit-01` | OpenAI, ChatGPT | `docs/references/`; all six in the Atlas | Concept exploration (Study 10) | Published, AI-generated |
| **Boards** (3): Colony Encounter Study, Morphology Range Study, tendril morphology | OpenAI, ChatGPT | `docs/references/`; a crop of the tendril board illustrates the reference library | Concept exploration (Study 28D; tendril and sheath) | Published, AI-generated |
| **Atlas layouts** (3): Atlas Portal-1, `ChatGPT Image Oct 21, 2026, 12_40_34 PM`, `page-ref1` | OpenAI, ChatGPT | `docs/references/atlas-layout/` | Art direction | Published, AI-generated |
| **Atlas portal originals** (5) | OpenAI, ChatGPT | `docs/references/atlas-layout/`; copies in the Atlas portal | Supplementary illustration | Published, AI-generated |
| **Composites with AI board panels** | — | `docs/images/28d-reference.jpg`, `docs/images/08-compare-ref1.png` | Documentation | Published; contain AI concept panels |
| **Collective-morphogenesis pack** (5 diagrams) | None found | `docs/references/collective-morphogenesis/` | Process diagrams | Published; maker not recorded |
| **Atmosphere references** (`emergence_ref1`, `quiet_ref1`) | Emergence: Google SynthID; Quiet: OpenAI, ChatGPT | Local only | Atmospheric colour (Study 107D) | Private |
| **Palette reference** (`dust_ref1`) | Google SynthID | Local only | Palette (Study 91) | Private |

### Atlas revision · 14 December 2026 · local review

**Imagined worlds.** AI-generated atmosphere studies, separate from simulation evidence. Source names and tools follow the December 4 Phase II handoff, `visual/02_concept_exploration/`. No private reference boards included. Both Gemini WebPs are unchanged. The ChatGPT PNG was converted to WebP at native dimensions in `react-app/src/atlas/plates/`.

- `world-channel.webp` · Gemini · `Gemini_image(20261204-045532).webp`
- `world-basin.webp` · Gemini · The Silent Basin · `Gemini_image(20261204-045631).webp`
- `world-dusk.webp` · ChatGPT · `ChatGPT_dusk_over_the_translucent_alien_colony.png`

**Reference plates.** The December 8 inventory below describes the submission. The Atlas uses these separately sourced files in `react-app/public/atlas-references/`, with linked credits in Fragments.

- [Turritopsis dohrnii](https://commons.wikimedia.org/wiki/File:Turritopsisdohrnii.jpeg) · Dr. Karen J. Osborn, Smithsonian Open Access · [CC0](https://creativecommons.org/publicdomain/zero/1.0/). `dohrnii.jpg` is a 2040 × 1360 detail from the original photograph.
- [Matsumoto et al., 2019, figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC6893190/) · Turritopsis life cycle · PMC JPEG unchanged · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- See [Atlas image credits](../atlas-content.md#fragments-review--14-december-2026) for the other three licensed or public-domain plates and the official players.

### Fragments artwork images · release candidate

One reading-size image per work accompanies commentary on its influence. No open licence or express permission for redistribution was found for these seven files. Credits identify sources, without granting rights. The original reference packs stay private. Before publishing the page or repository, decide whether these specific excerpts are justified for criticism and study in the intended context or obtain permission. Under [US fair-use guidance](https://www.copyright.gov/fair-use/), educational purpose and limited size matter alongside the creative nature of the works, extent taken (including complete photographs) and market effect.

| Work and direct source | Image held in the project | Status and scope |
|---|---|---|
| Sabrina Ratté · [Plane of Incidence](https://sabrinaratte.com/PLANE-OF-INCIDENCE-2024) | `incidence.jpg` · October Atlas `ratte1`, `Plane of Incidence1.jpg` at 3ef8c41 | One 600 px still. Original acquisition page unrecorded. |
| Jakob Kudsk Steensen · [The Ephemeral Lake](https://www.jakobsteensen.com/theephemerallake) | `ephemeral.webp` · October Atlas `The Ephemeral Lake.webp` at 3ef8c41 | One 800 px still. No press reuse grant established. |
| Karin Mørch · [Big Amorphous Peridot](https://www.vesselgallery.com/object-details/888402/18958/karin-m%C3%B8rch-big-amorphous-peridot) | `peridot.jpg` · Core Reference Pack KM01 · Vessel Gallery | Existing 377 px screenshot crop. Gallery label verified, photographer unrecorded. |
| Michael Behrens · [Seaforms](https://www.michael-behrens.com/en/seaforms/) | `seaforms.jpg` · Core Reference Pack MB01 | Existing 449 px gallery screenshot crop. Series level attribution only. Exact catalogue number, gallery page and photographer unconfirmed. |
| Nervous System · [Floraform](https://n-e-r-v-o-u-s.com/projects/floraform/) | `floraform.webp` · Visual Research Archive v1 U04 | 640 px growth sequence. Project site carries Nervous System copyright. |
| Alisa Andrasek / Wonderlab · [XenoCells](https://www.alisaandrasek.com/projects/xenocells) | `xenocells.webp` · Visual Research Archive v1 U01 | 520 px photograph. Project attribution confirmed, photographer unrecorded. |
| Neri Oxman and The Mediated Matter Group · [Aguahoja](https://www.oxman.com/projects/aguahoja) | `aguahoja.webp` · Visual Research Archive v1 U05 | 720 px mapping plate matched to the OXMAN project page. Images courtesy of Neri Oxman and The Mediated Matter Group. |

## 7. Material kept private

Kept locally for study and not published:
- the reference packs: `Study90_References/`, `Core_Reference_Pack/`, `core-armature/`, `habitat-direction/`,
  `M5-transmission/`;
- the reference images pasted during development (`docs/references/session-pastes/`), listed by file in the reference
  library;
- the local copies of the external works in §5;
- the comb jelly photograph and two photographs of Chiharu Shiota's work;
- Daniel Wurtzel's *Magic Carpet* (a video, cited in Study 28E);
- the atmosphere and palette references in §6.

## 8. Influences

A small selection, recorded at the time as shaping a design decision. The [booklet](../booklet/layout/residual-ecology-booklet.pdf)
cites them where they apply.

| Reference | What was learned or adapted | Where it shows |
|---|---|---|
| Sabrina Ratté, *Plane of Incidence* | Translucent, ambiguous materiality; one continuous world rather than objects placed on terrain | The overall visual direction; tendril and sheath |
| Philip Beesley, *Hylozoic Ground* | An environment that notices visitors without centring on them | Study 11, phase B |
| Studio DRIFT, *Shylight* | Opening and cupping; staggered folds | Study 25's living membrane |
| Nervous System, *Floraform* | Global form from local differences in growth | Study 25's rim; studies 100–101 |
| Ernesto Neto, Ruth Asawa | Membrane tension, continuous transitions, interior and exterior space | The 04C porous membrane (28G) |
| Mycelial networks, *Physarum* | Exploration and redistribution; veins that thicken with what flows | Studies 10, 47 and 102 |
| *Journey*, *ABZÛ* | Luminous air and water (not their palette); moving through a place at its own scale | First-person presence (Study 11) |

**Methods named in the studies:**
- seeded noise (01);
- a sediment simulation (02);
- a density field meshed with marching tetrahedra and surface nets (03);
- L-systems (07, 08);
- surface nets (28B, 28F, 28G, 36);
- position-based sheet growth (28B, 28K);
- space colonization (101–103 and the live tissue);
- the Gabriel graph (49).

Their parameters are in the [procedural generators guide](procedural-generators.md). The author's earlier work in
Rhino and Grasshopper informed the exploration of generative morphology.

## 9. Provenance not confirmed

These remain as recorded; nothing has been inferred from metadata alone:
- **The Atlas portal illustrations, concept studies, design studies, boards and layouts:** AI-generated; the generating
  tool is the one their content credentials record, not otherwise confirmed.
- **`quiet_ref1`:** its metadata names OpenAI and ChatGPT, while the project direction notes recorded Gemini.
- **`dust_ref1`:** carries Google SynthID markers; its origin is not otherwise recorded.
- **The collective-morphogenesis pack:** its maker is not recorded.
- **The comb jelly photograph:** it appears to be Kong of Lasers' Wikimedia Commons photograph (CC BY 3.0); not
  confirmed.
- **The Shiota photographs and *Magic Carpet*:** sources not recorded.
