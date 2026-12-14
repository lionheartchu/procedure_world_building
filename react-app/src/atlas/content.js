/**
 * The Atlas's chapters, as data: one place for all of its words. Every
 * statement comes from the project's own documents (cited in each chapter's
 * sources). What runs only behind a development flag, and what is only
 * proposed, is said so where it appears.
 *
 * A chapter: a head (number, title, a short introduction, one annotated
 * image); its blocks; two observations and two open questions; its sources;
 * and an archive, closed by default, for the material that is not needed
 * on the page.
 *
 * Blocks:
 *   chain       linked steps in one direction (a mechanism)
 *   cycle       steps that close into a loop (a mechanism), with a status
 *   stages      a resident's stages as a timeline, with a few frames
 *   evidence    two or three chosen images
 *   status      what is built, and what is proposed
 *   studies     the studies, one line each
 *   collection  labelled items of one kind (Fragments)
 *   list        short items
 */

export const CHAPTERS = [
  {
    id: 'world',
    number: '01',
    title: 'World',
    kicker: 'Ground · Water · Life · Air',
    teaser: 'A ground that carries a history.',
    intro:
      'Before the first colony takes root, water has already crossed the island. The sediment it leaves behind helps decide where life can begin.',
    hero: {
      asset: 'world-hero',
      notes: [
        { x: 0.76, y: 0.13, title: 'Far ridges', text: 'Successive folds of ground fade into the air.' },
        { x: 0.2, y: 0.5, title: 'Colonies', text: 'Pale forms gather in patches of sediment.' },
        { x: 0.38, y: 0.33, title: 'Water veins', text: 'Channels follow the fall of the land.' },
      ],
    },
    blocks: [
      {
        title: 'How the island takes shape',
        type: 'sequence',
        enlarge: true,
        text: 'A single view, assembled in layers. Channels cut into the terrain. The ground keeps a record of what moved through them, and colonies grow where that record meets a suitable slope.',
        frames: ['world-build-1', 'world-build-2', 'world-build-3', 'world-build-4'],
        prov: 'b03final · live view with layers isolated',
      },
      {
        title: 'Eight elements',
        type: 'mosaic',
        items: [
          { asset: 'world-water', name: 'Water', span: 7 },
          { asset: 'world-terrain', name: 'Terrain', span: 5, lift: 5 },
          { asset: 'world-air', name: 'Air', span: 4 },
          { asset: 'world-membranes', name: 'Membranes', span: 4, lift: 3 },
          { asset: 'world-residue', name: 'Residue', span: 4 },
          { asset: 'world-branching', name: 'Branching', span: 4, lift: 3 },
          { asset: 'world-light', name: 'Light', span: 5 },
          { asset: 'world-colonies', name: 'Colonies', span: 3, lift: 5 },
        ],
      },
      {
        title: 'One world, two ways in',
        type: 'pair',
        items: [
          {
            asset: 'world-explore',
            title: 'Explore',
            text: 'Move the waterline and the island is generated again. Watch where the channels turn and which banks can still hold a colony.',
          },
          {
            asset: 'world-habitat',
            title: 'Habitat',
            text: 'In the course final, ahab9, you arrive on foot. Stay beside a colony long enough to see a resident fold, release matter and leave a trace.',
          },
        ],
      },
      {
        title: 'Four atmospheres',
        extended: true,
        text: 'In the extended research, the air carries a longer memory. Seen from the same bank, shifts in sky and haze make the changing condition of the island visible.',
        parts: [
          {
            type: 'sequence',
            layout: 'atmospheres',
            frames: ['atmo-neutral', 'atmo-emergence', 'atmo-afterglow', 'atmo-quiet'],
            prov: 'ahab12 · staged comparison',
          },
          {
            type: 'feature',
            label: 'Flourishing',
            text: 'Look closer, at the edges of the membranes and the sheen on wet ground. As the ecology flourishes, these surfaces catch more light. This optical response can pass through the existing atmosphere.',
            asset: 'atmo-flourishing',
          },
        ],
      },
    ],
    observations: [
      'A channel seen from above becomes a bank underfoot. Its sediment predates the colony. The pale residue came later.',
    ],
    questions: [
      'How much of a vanished colony could you read in the ground?',
    ],
    sources: ['study01', 'study02', 'study06', 'study74', 'study107d', 'study107j'],
  },
  {
    id: 'life-cycles',
    number: '02',
    title: 'Life Cycles',
    kicker: 'Colonies · residents · release · renewal',
    teaser: 'Colonies are places; residents live through them.',
    intro:
      'A colony stays in place. Its residents come and go. Walk closer and a fold turns away from you.',
    hero: {
      asset: 'life-hero',
      notes: [
        { x: 0.2, y: 0.47, title: 'Tendril', text: 'A fine arc reaches out over the path.' },
        { x: 0.66, y: 0.34, title: 'Membrane', text: 'Overlapping folds deepen the violet along the crest.' },
      ],
    },
    blocks: [
      {
        type: 'specimens',
        title: 'Kinship in the folds',
        text: 'Follow the wireframe as a sheet gathers around one foot or stretches between bodies.',
        families: ['life-whorl', 'life-04c'],
        seeds: {
          title: 'Three lives of one rule',
          items: ['life-g5-28', 'life-g5-7', 'life-g5-101'],
          note: 'Change only the seed. The cup leans, the wing opens wider, the tail curls back.',
        },
        detail: ['life-g5-close', 'life-g5-material'],
        detailNote: 'The same curl in clay and translucent material.',
        doc: 'study28k',
      },
      {
        type: 'lifeline',
        title: 'The span of a life',
        text: 'A life traced across several residents and studies, from the ground back into it.',
        items: [
          { asset: 'matter-a-4', title: 'Emerge', text: 'Enough matter settles in one place for a resident to form.' },
          { asset: 'life-g5-material', title: 'Unfold', text: 'A membrane opens from its foot, taking on the shape of its family.' },
          { asset: 'life-sense-rest', title: 'Live', text: 'The body spends and replenishes its matter. It may rest, give and recover many times.' },
          { asset: 'life-farewell-3', title: 'End', text: 'The arch loses its tension and folds back to the ground.' },
          { asset: 'life-farewell-4', title: 'Leave a trace', text: 'Matter lingers where the body stood. Some of it may feed another life.' },
        ],
      },
      {
        title: 'From the foot outward',
        text: 'A growth shader opens the bud into a cup. The rim arches, then the tail unfurls.',
        type: 'growth',
      },
      {
        title: 'While a resident lives',
        text: 'A crest can lower for many reasons. Giving, resting and responding to a visitor can recur in any order.',
        parts: [
          {
            type: 'sequence',
            label: 'A bow, then a return',
            text: 'Watch the resident on the left. It releases surplus matter as thin films and keeps a reserve.',
            frames: ['life-hold', 'life-release', 'life-relax'],
            steps: ['20 s', '45 s', '70 s'],
            prov: 'M5A2 · colony 8 · simulated release, drawn posture',
          },
          {
            type: 'feature',
            label: 'A deeper fold',
            text: 'Elsewhere, a dormant resident folds even lower. It spends less and reaches farther for matter. With enough, it can rise again.',
            asset: 'life-dormant',
          },
        ],
      },
      {
        title: 'Before you touch it',
        text: 'Step closer. A taut membrane closes and clouds to pearl. A slack one barely draws back.',
        parts: [
          {
            type: 'sequence',
            enlarge: true,
            frames: ['life-sense-rest', 'life-sense-gather', 'life-sense-return'],
            prov: 'M3S · live visitor response',
          },
          {
            type: 'sequence',
            label: 'The visitor stays',
            text: 'Stay still. The tendril resumes its drift before you leave. This gesture costs the resident no matter.',
            enlarge: true,
            frames: ['life-tendril-attend', 'life-tendril-return'],
            prov: 'M3C · visitor study',
          },
        ],
      },
      {
        title: 'What remains',
        extended: true,
        text: 'As the membrane dissolves, the ground briefly holds its outline.',
        parts: [
          {
            type: 'moments',
            steps: ['Living', 'Weakening', 'Surrender', 'Trace'],
            frames: ['life-farewell-1', 'life-farewell-2', 'life-farewell-3', 'life-farewell-4'],
            prov: 'ahab12 · visual study clock · colony 12, resident 2',
            doc: 'study84',
          },
          {
            type: 'links',
            label: 'In ecological time',
            text: 'In the Habitat, the loss of matter sets the pace of dissolution. A final pulse passes through the residue. The remnant weathers over hours.',
            items: ['study85'],
          },
        ],
      },
    ],
    observations: ['A bow leaves a living body behind. A farewell leaves matter in the ground.'],
    questions: ['Where will that matter surface next?'],
    archive: ['arch-farewell-board', 'arch-morph-board'],
    sources: ['study28k', 'study43', 'study24', 'study26', 'study85', 'studies'],
  },
  {
    id: 'matter-exchange',
    number: '03',
    title: 'Matter Exchange',
    kicker: 'Release · deposition · transport · uptake',
    teaser: 'What one form lets go of becomes a condition elsewhere.',
    intro:
      'A resident can feed a neighbour it has never touched. What passes between them might spend seconds in the air or hours beneath their feet.',
    hero: {
      asset: 'matter-hero',
      notes: [
        { x: 0.28, y: 0.35, title: 'Formation', text: 'Glass gathers above a long history of deposits.' },
        { x: 0.77, y: 0.62, title: 'Residue', text: 'Pale matter lies within reach of living roots.' },
      ],
    },
    blocks: [
      {
        title: 'Two journeys between lives',
        text: 'Two moments in colony 6, drawn together. Resident 1 releases matter that helps resident 3 form. Later, it answers the newborn’s call.',
        parts: [
          {
            type: 'exchange',
            air: 'Films drift east and settle 2.4–3.1 metres away. The deposit rests for 22 seconds. At 1:46 a new resident forms there.',
            ground: 'At 2:12 the newborn is dormant. Several neighbours help, including the original donor. The later capture below shows how a gift travels through a vein.',
          },
          {
            type: 'links',
            label: 'One balance',
            text: 'The ledger follows the same matter through bodies, airborne films, deposits and gifts in transit. When a resident takes up a deposit, the ground loses exactly what the body gains.',
            items: ['study43', 'study45'],
          },
        ],
      },
      {
        title: 'Where time becomes visible',
        text: 'The ground records how much matter lies in each patch and how long it stays. A procedural scaffold translates that record into mineral skin, glass and fine crystals. The deposit stays available to living bodies.',
        parts: [
          {
            type: 'compare',
            before: 'matter-record',
            after: 'matter-formed',
            labels: ['Residue record', 'Formation'],
            caption: 'Slide across the same instant at 40:30. The colour field is a debug view of accumulated matter and time.',
          },
          {
            type: 'moments',
            label: 'One formation, nearly two hours',
            text: 'Watch the spaces between the folds at colony 1. Where residents draw matter out, the sheets recede. Fresh deposits slowly fill the gaps.',
            frames: ['matter-time-16', 'matter-time-40', 'matter-time-80', 'matter-time-115'],
            steps: ['16 min', '40 min', '80 min', '115 min'],
            initial: 1,
            prov: 'ahab9 · live capture ×120 · elapsed world time',
          },
        ],
      },
      {
        title: 'Three fortunes of a colony',
        extended: 'ahab11',
        text: 'Eight hours into the renewal study, glass still stands at all three sites. Look beneath it for the difference. This earlier experiment in ahab11 allowed new residents to form on vacated ground.',
        type: 'sequence',
        frames: ['matter-persistent', 'matter-recolonised', 'matter-abandoned'],
        steps: ['Persistent', 'Recolonised', 'Abandoned'],
        prov: 'ahab11 · live · eight hours',
        enlarge: true,
      },
      {
        title: 'A body that gathers',
        extended: true,
        text: 'As remnants weather, matter returns to the ground. In ahab12, a colony can gather scattered deposits into a shared store even after its last resident has gone.',
        parts: [
          {
            type: 'moments',
            frames: ['matter-tissue-1', 'matter-tissue-2', 'matter-tissue-3', 'matter-tissue-4'],
            steps: ['Gather', 'Hold', 'Give', 'Withdraw'],
            initial: 1,
            prov: 'ahab12 · colony 9 · accelerated live study',
          },
          {
            type: 'links',
            label: 'Reading the tissue',
            text: 'Intake drives growth. As the store pays for a new resident and its upkeep, the lobes draw back towards the root. Their retreat gives a visible shape to the balance of the store. The simulation pools matter across the whole gathering area.',
            items: ['study104', 'study105'],
          },
          {
            type: 'feature',
            label: 'A second arrival',
            text: 'In a later run at colony 9, a founder appears at 7:39. Six minutes later a companion rises just far enough away for each to live on what the other spends. Generations follow. At 18:55 the colony falls empty again.',
            asset: 'matter-recovery',
          },
        ],
      },
    ],
    observations: ['Recovery depends on what lies within reach. Matter stranded in water or beyond the gathering area can stay there as a colony empties.'],
    questions: ['How close must two new lives begin for each to sustain the other?'],
    sources: ['study43', 'study49', 'study65', 'study77', 'study78', 'study106', 'study107', 'studies'],
    archiveTitle: 'Formation layers at 40:30 and the 48-hour recovery record',
    archive: ['arch-layers-1', 'arch-layers-3', 'arch-layers-4', 'arch-recovery-chart'],
  },
  {
    id: 'field-notes',
    number: '04',
    title: 'Field Notes',
    kicker: 'Experiments · reversals · discoveries',
    teaser: 'Eight discoveries that changed the world.',
    intro:
      'A broken surface, a missed encounter, a signal mistaken for a touch. Eight experiments that changed how I looked at the island.',
    hero: {
      asset: 'notes-hero',
      notes: [
        { x: 0.48, y: 0.54, title: 'Near', text: 'A young colony at the point of arrival.' },
        { x: 0.79, y: 0.51, title: 'Far', text: 'Across the shallows, an older colony is already standing.' },
      ],
    },
    blocks: [
      {
        type: 'notes',
        title: 'Turning points',
        items: [
          {
            title: 'A Ground with a History',
            text: 'I wanted a cut through the island to expose its past. I gave the bed thickness. At high porosity, the mass broke into 245 disconnected flakes.',
            decision: 'I set the volume aside and let sediment accumulate. Now the surface itself could remember where water had been.',
            assets: ['notes-volume', 'notes-history'],
            docs: ['study01', 'study02', 'study03', 'study05'],
          },
          {
            title: 'From Landscape to Inhabitation',
            text: 'The first walk exposed the limits of a composition made for one camera. A luminous rim became a wall of white. A few steps beyond the last colony, the island simply stopped.',
            decision: 'I began testing the journey between colonies. In Habitat D I looked for stretches of empty water, separate rises and a distant horizon.',
            assets: ['notes-walk', 'notes-m3s'],
            docs: ['study11', 'study17', 'study27'],
          },
          {
            title: 'Forms from Rules',
            text: 'I smoothed the collisions between frills, expecting a continuous body. Three detached fans appeared. Each column could bend once. No amount of tuning could make it fold back on itself.',
            decision: 'I fixed the seed and camera, stripped away colour and began comparing different ways of constructing a sheet.',
            assets: ['notes-construction'],
            docs: ['study28', 'study28b', 'study28k'],
          },
          {
            title: 'A World That Notices',
            text: 'Visitors had to brush a membrane precisely to see a response. It was easy to walk past a whole colony and take it for sculpture.',
            decision: 'I moved the encounter ahead of contact. With the ecology paused, the same approach drew two different folds.',
            assets: ['life-taut-after', 'life-slack-after', 'notes-noticing'],
            docs: ['study24', 'study26'],
          },
          {
            title: 'Making the Invisible Visible',
            text: 'My first close-up caught the receiver reacting to me. I stepped back and followed film 16. The signal reached its neighbour. The film landed 1.1 metres short.',
            decision: 'I softened the background motes, drew the signal as a passing front and gave the film an edge the eye could follow.',
            assets: ['notes-film-test', 'arch-signal-debug'],
            docs: ['study31', 'study39'],
          },
          {
            title: 'From Monument to Accumulation',
            text: 'I kept placing a great glass Core at the centre of the island. Then I mapped where residue had actually lingered. The richest deposits lay elsewhere, at the colonies.',
            decision: 'I gave up the centre. In the course final, ahab9, the deposits decide where the glass can rise.',
            assets: ['notes-core', 'notes-accumulation'],
            docs: ['study36', 'study64', 'study65'],
          },
          {
            title: 'The Possibility of Renewal',
            extended: true,
            text: 'By 3 hours 59 minutes, every resident in the course-final run had ended. I counted what was left. The ground held enough for many lives, scattered beyond the reach of a newborn.',
            decision: 'I widened the seedling’s reach and ran the comparison again. Some empty colonies returned.',
            assets: ['notes-rundown', 'notes-renewal'],
            docs: ['study75', 'study76', 'study77'],
          },
          {
            title: 'An Ecology That Can Be Felt',
            extended: true,
            text: 'How could a brief visit convey a change that took hours? I tried casting rings and caustics across the ground. They drew my eye to the effect itself.',
            decision: 'I removed the patterns and let the existing water and wet ground catch more light. In ahab12 even the warmth of the horizon can linger after abundance passes.',
            assets: ['arch-caustics', 'notes-atmo-2130'],
            docs: ['study107', 'study107i', 'study107j'],
          },
        ],
      },
    ],
    observations: ['Changing the camera changed what I thought I had measured. So did waiting another hour.'],
    questions: ['Which events still go unseen because of where I chose to stand?'],
    sources: ['studies', 'guide', 'booklet'],
  },
  {
    id: 'fragments',
    number: '05',
    title: 'Fragments',
    kicker: 'A reference archive',
    teaser: 'Images, influences and other possible bodies.',
    intro:
      'What makes a room feel alive? I kept a collection of possible answers, from a lake that comes and goes to a network finding its way between scattered meals.',
    hero: {
      asset: 'frag-hero',
      notes: [],
    },
    blocks: [
      {
        type: 'threads',
        title: 'Artistic and experiential lineages',
        items: [
          {
            title: 'Distance in colour',
            works: [
              { title: 'ABZÛ', by: 'Giant Squid · 2016', href: 'https://abzugame.com/' },
              { title: 'Journey', by: 'thatgamecompany · 2012', href: 'https://thatgamecompany.com/journey/' },
            ],
            video: 'https://www.youtube-nocookie.com/embed/qopIFtn0vBo',
            credit: 'ABZÛ · E3 trailer · 505 Games',
            note: 'Sand and water measure distance in colour. In Explore, the far islands lose their edges before they disappear.',
          },
          {
            title: 'An uncertain boundary',
            plates: 'stills',
            supplement: { label: 'Exhibition film · Hamburger Kunsthalle', href: 'https://www.youtube.com/watch?v=bQO-yWJD_zc' },
            works: [
              {
                title: 'Plane of Incidence', by: 'Sabrina Ratté', href: 'https://sabrinaratte.com/PLANE-OF-INCIDENCE-2024',
                plate: 'incidence.jpg', source: 'October Atlas · video still',
                alt: 'Delicate branches rise through pools of iridescent matter.',
              },
              {
                title: 'The Ephemeral Lake', by: 'Jakob Kudsk Steensen', href: 'https://www.jakobsteensen.com/theephemerallake',
                plate: 'ephemeral.webp', source: 'October Atlas · artwork still',
                alt: 'A translucent, weathered arch catches the light above a rocky lake bed.',
              },
            ],
            note: 'In Ratté’s work, an object seems to sprout a landscape. In Steensen’s, the landscape takes on a skin. I wanted that uncertainty where a body rises from the ground.',
          },
          {
            title: 'A room that notices',
            works: [
              { title: 'Shylight', by: 'DRIFT', href: 'https://studiodrift.com/work/shylight/' },
              { title: 'Hylozoic Ground', by: 'Philip Beesley · Venice, 2010 · Portfolio, p. 12', href: 'https://livingarchitecturesystems.com/wp-content/uploads/PB-Portfolio_web-2026.pdf#page=12' },
            ],
            video: 'https://videopress.com/embed/grs1tqKE?cover=1',
            credit: 'Shylight · Studio DRIFT',
            note: 'The silk opens in its own time. Beesley’s room stirs as someone passes. Both rhythms meet in a resident’s pulse.',
          },
          {
            title: 'Light held inside',
            plates: 'glass',
            works: [
              {
                title: 'Big Amorphous Peridot', by: 'Karin Mørch', href: 'https://www.vesselgallery.com/object-details/888402/18958/karin-m%C3%B8rch-big-amorphous-peridot',
                plate: 'peridot.jpg', source: 'Vessel Gallery · catalogue crop',
                alt: 'A green glass fold curls back around a single opening.',
              },
              {
                title: 'Seaforms', by: 'Michael Behrens', href: 'https://www.michael-behrens.com/en/seaforms/',
                plate: 'seaforms.jpg', source: 'Core Reference Pack · gallery crop MB01',
                alt: 'A violet glass teardrop with a deep blue internal seam.',
              },
            ],
            note: 'Mørch’s returning folds and Behrens’s inner seams led me to look inside the Core. Its colour deepens where the glass thickens.',
          },
        ],
      },
      {
        type: 'threads',
        title: 'Morphogenesis and living systems',
        items: [
          {
            title: 'More edge than surface',
            plates: 'growth',
            works: [
              {
                title: 'Floraform', by: 'Nervous System', href: 'https://n-e-r-v-o-u-s.com/projects/floraform/',
                plate: 'floraform.webp', source: 'Visual Research Archive · growth sequence U04',
                alt: 'Successive rows of pale forms develop increasingly ruffled edges.',
              },
              {
                title: 'XenoCells', by: 'Alisa Andrasek · Wonderlab', href: 'https://www.alisaandrasek.com/projects/xenocells',
                plate: 'xenocells.webp', source: 'Visual Research Archive · photograph U01',
                alt: 'A translucent column opens into uneven, closely packed flutes.',
              },
              {
                title: 'Aguahoja', by: 'Neri Oxman · Mediated Matter Group', href: 'https://www.oxman.com/projects/aguahoja',
                plate: 'aguahoja.webp', source: 'OXMAN · material study U05',
                alt: 'A sequence maps material distribution onto a tall, thin structural panel.',
              },
            ],
            note: 'The rim borrows its ruffle from Floraform, the sheet its uneven flutes from XenoCells. Aguahoja raised a further question. Where does a skin become a support?',
          },
          {
            title: 'The almost invisible body',
            image: '/atlas-references/Comb_Jelly.jpg',
            alt: 'A pair of transparent comb jellies traced by slender lines of light against blue water.',
            credit: 'Comb Jelly · Photograph by Kong of Lasers',
            source: 'https://commons.wikimedia.org/wiki/File:Comb_Jelly.jpg',
            license: 'CC BY 3.0',
            terms: 'https://creativecommons.org/licenses/by/3.0/',
            works: [
              { title: 'Comb Jelly', by: 'Kong of Lasers · 2016', href: 'https://commons.wikimedia.org/wiki/File:Comb_Jelly.jpg' },
              { title: 'Looped wire sculptures', by: 'Ruth Asawa', href: 'https://ruthasawa.com/art/sculpture/' },
            ],
            note: 'A few bright ribs reveal a whole volume. Asawa’s nested surfaces suggested how to leave a resident’s centre open.',
            doc: 'study28h',
          },
          {
            title: 'A route between meals',
            image: '/atlas-references/Physarum_polycephalum_network.jpg',
            alt: 'Six stages over 26 hours show a yellow network spreading between points and thinning to a few routes.',
            credit: 'Physarum polycephalum network · Illustration by Tim Tim (VD fr)',
            source: 'https://commons.wikimedia.org/wiki/File:Physarum_polycephalum_network.jpg',
            license: 'CC BY-SA 4.0',
            terms: 'https://creativecommons.org/licenses/by-sa/4.0/',
            works: [
              { title: 'Flow in Physarum', by: 'Alim et al.', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3746869/' },
              { title: 'The Mycelium as a Network', by: 'Fricker et al.', href: 'https://journals.asm.org/doi/10.1128/microbiolspec.funk-0033-2017' },
            ],
            note: 'Slime mould redraws its routes. Fungi redistribute resources. In the Habitat, warmth traces a parcel’s passage along a vein.',
            doc: 'study43',
          },
          {
            title: 'Where a deposit leads',
            image: '/atlas-references/canary-spring.jpg',
            alt: 'Pale travertine terraces at Canary Spring, each ledge projecting over the last.',
            credit: 'Canary Spring, Mammoth Hot Springs · Photograph by Diane Renkin, NPS',
            source: 'https://npgallery.nps.gov/AssetDetail/719a2bae-39ab-4ccd-9806-db07094bc755',
            license: 'Public domain',
            works: [
              { title: 'Canary Spring', by: 'Yellowstone National Park · 2021', href: 'https://npgallery.nps.gov/AssetDetail/719a2bae-39ab-4ccd-9806-db07094bc755' },
              { title: 'Modeling Trees with a Space Colonization Algorithm', by: 'Runions, Lane and Prusinkiewicz · PDF', href: 'https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf' },
            ],
            note: 'The terraces remember where water passed. In a staged study, deposits guide the next growth, drawing branches towards them.',
            doc: 'study102',
          },
          {
            title: 'A life in reverse',
            image: '/atlas-references/dohrnii.jpg',
            alt: 'A transparent medusa viewed from above, its pale yellow centre visible through the bell.',
            credit: 'Turritopsis dohrnii · Dr. Karen J. Osborn, Smithsonian',
            source: 'https://commons.wikimedia.org/wiki/File:Turritopsisdohrnii.jpeg',
            license: 'CC0',
            terms: 'https://creativecommons.org/publicdomain/zero/1.0/',
            detail: 'Detail',
            supplement: { label: 'Life cycle · Matsumoto et al., fig. 1 (2019) · CC BY 4.0', href: '/atlas-references/medusa.jpg' },
            works: [
              { title: 'Reverse development in Turritopsis dohrnii', by: 'Matsumoto et al.', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6893190/' },
            ],
            note: 'A jellyfish can return to an earlier stage. Here only matter returns, sometimes feeding another life.',
          },
        ],
      },
      {
        type: 'collection',
        title: 'Imagined worlds',
        text: 'How little light could remain before the colony disappeared into its surroundings?',
        items: ['world-channel', 'world-basin', 'world-dusk'],
      },
      {
        type: 'setAside',
        title: 'Still possible',
        items: [
          {
            asset: 'frag-library',
            text: 'What if the mantle’s edge could follow a moving deposit?',
          },
          {
            asset: 'frag-ahab6',
            text: 'Could the ground briefly take the shape of the lives it held?',
          },
        ],
      },
    ],
    observations: ['The glass and the jelly share a trick of light. A bright edge makes the space inside it visible.'],
    questions: ['If a landscape could remember only one gesture, which would you leave it?'],
    archiveTitle: 'Other concept studies and alternate materials',
    archive: ['frag-dream', 'ai-conduit', 'frag-body', 'ai-membrane-bloom', 'ai-bridgework', 'ai-branching', 'ai-vox', 'ai-habitat', 'ai-remains', 'ai-readings', 'ai-generations', 'arch-tidal', 'arch-ahab3'],
    sources: ['references', 'register', 'study100', 'study102'],
  },
]

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id)
