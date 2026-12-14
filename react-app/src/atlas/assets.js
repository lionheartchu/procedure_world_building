/**
 * Every image the Atlas shows, with what it is and where it comes from.
 *
 * The chapters' images are plates (./plates): web-sized crops and frames of the project's own captures, made from the
 * files and footage listed in docs/atlas-content.md, and resized only. `prov` says quietly what each one is (which
 * world, live or staged, a debug view, a headless run); AI-generated studies say so. The landing's image and the
 * portal's five illustrations are as they were.
 */

import firstWalk from '../../../docs/images/11-views.png'
import construction from '../../../docs/images/28b-forms-clay.jpg'
import filmTest from '../../../docs/images/39-matter-vs-cue.jpg'
import growth from '../../../docs/images/28k-g5-growth.jpg'
import { SIZES } from './plateSizes'
// The landing: Explore's default overview (study 07).
import overview from '../../../docs/images/07-p6-default.png'
// The portal's five chapter illustrations: tightly cropped, web-sized copies of the originals in
// docs/references/atlas-layout (kept unchanged there).
import worldIllustration from './portal/world.webp'
import lifeIllustration from './portal/life-cycles.webp'
import exchangeIllustration from './portal/matter-exchange.webp'
import notesIllustration from './portal/field-notes.webp'
import fragmentsIllustration from './portal/fragments.webp'

const PLATES = import.meta.glob('./plates/*.webp', { eager: true, import: 'default' })

/** One plate: its file, its size, what it is, its caption, its description and its source document. */
const p = (id, prov, caption, alt, doc) => ({ src: PLATES[`./plates/${id}.webp`], size: SIZES[id], prov, caption, alt, doc })

const AI_CONCEPT = 'AI-generated concept study'
const AI_DESIGN = 'AI-generated design study'

export const ASSETS = {
  overview: {
    src: overview,
    size: [1600, 1000],
    prov: 'Explore',
    doc: 'study07',
    alt: 'The default overview: one atmosphere over the habitat, soft residue bands across the middle ground, mist low in the basins',
    caption: 'One atmosphere over the habitat: residue bands carried by moving air, mist low in the basins.',
  },

  // 01 · World
  'world-hero': p('world-hero', 'ahab9 · live', 'Ten metres above the western side of the island, at 41:50.', 'From ten metres above the island: violet ground cut by water channels, pale translucent formations at the colonies, layered ridges on the horizon', 'study74'),
  'world-build-1': p('world-build-1', 'b03final · live', 'Ground and sediment.', 'The island seen low and far: bare violet ground under a pale sky', 'architecture'),
  'world-build-2': p('world-build-2', 'b03final · live', 'Water fills the channels.', 'The same view, with water in the channels and basins', 'architecture'),
  'world-build-3': p('world-build-3', 'b03final · live', 'Colonies rise along the banks.', 'The same view, with colonies and their residents', 'architecture'),
  'world-build-4': p('world-build-4', 'b03final · live', 'Haze softens the ridges.', 'The same view, with haze and drifting air', 'architecture'),
  'world-terrain': p('world-terrain', 'Explore', 'A continuous field of heights rises into ridges.', 'A dark lavender landform under haze', 'study01'),
  'world-water': p('world-water', 'Explore', 'A vein follows the downhill path carved into the ground.', 'A broad translucent stream widening toward a basin, pale forms on its bank', 'study06'),
  'world-air': p('world-air', 'Explore', 'Dust and wisps drift on the same current.', 'Wisps drifting round a colony in a dark lavender world', 'study07'),
  'world-membranes': p('world-membranes', 'Explore', 'Thin sheets fold into lobes around a common base.', 'Translucent lobed sheets of a colony', 'study05'),
  'world-branching': p('world-branching', 'Explore', 'Fine forks of tissue trace the matter in the ground.', "Fine pale micro-branching lying in a colony's ground, partly beneath its surface", 'study08'),
  'world-residue': p('world-residue', 'M3S · live', 'Pale deposits settle beneath the residents that released them.', 'Pale deposit on the ground beside a colony', 'study43'),
  'world-light': p('world-light', 'Explore', 'A glow gathers where colonies have left matter behind.', 'Colonies glowing softly from the matter beneath them', 'study09'),
  'world-colonies': p('world-colonies', 'M3S · live', 'Groups of residents follow patches of sediment into the distance.', 'Pale colonies spread across a wide horizon', 'study05'),
  'world-explore': p('world-explore', 'Explore', 'The island from above, with its generation controls.', 'The world in Explore: a lavender landscape under haze, translucent colonies, the parameter panel on the right', 'readme'),
  'world-habitat': p('world-habitat', 'ahab9 · live', 'The Habitat at walking height, entering colony 1.', 'Walking into a colony: a tendril arcing overhead, translucent membranes and glass formations around it', 'study74'),
  'atmo-neutral': p('atmo-neutral', 'ahab12 · staged', 'Neutral: the world as drawn.', 'The Habitat in its own glacial violet: a pale sky over violet ground and membranes', 'study107d'),
  'atmo-emergence': p('atmo-emergence', 'ahab12 · staged', 'Emergence: a periwinkle sky, a pearl horizon.', 'The same view under a clear periwinkle sky with a pearl-white horizon', 'study107d'),
  'atmo-afterglow': p('atmo-afterglow', 'ahab12 · staged', 'Afterglow: a dusk after abundance.', 'The same view at dusk: a peach horizon under a deepening violet sky', 'study107d'),
  'atmo-quiet': p('atmo-quiet', 'ahab12 · staged', 'Quiet: a violet night.', 'The same view in violet-black night, the membranes faintly lit', 'study107d'),
  'atmo-flourishing': p('atmo-flourishing', 'ahab12 · replayed', 'At 15:17, Flourishing reaches its strongest recorded expression within Emergence.', 'A wide view of the world with membranes holding pearlescent colour and glints on the water', 'study107j'),

  // 02 · Life Cycles
  'life-growth': {
    src: growth,
    size: [1500, 500],
    caption: 'Seed 7, from bud to open wing.',
    prov: 'G5 · shader growth clock',
    alt: 'Six stages in reading order. A small white bud rises, cups inward and unfurls a long tail against pale lavender.',
    doc: 'study28k',
  },
  'life-hero': p('life-hero', 'ahab9 · live', 'Approaching colony 12, forty-one minutes after arrival.', "At walking height: a tendril arcing overhead, a tall translucent resident's veil, glass formations among the residents", 'study74'),
  'life-whorl': p('life-whorl', 'wireframe · Study 28E', "Whorl · Lobes fan out from a single foot.", 'A wireframe of a fanned, many-lobed membrane rising from one foot', 'study28e'),
  'life-04c': p('life-04c', 'wireframe · Study 28H', 'Porous shell · Joined spans leave openings between the bodies.', 'A wireframe of a porous, swollen shell with rounded openings', 'study28h'),
  'life-g5-28': p('life-g5-28', 'clay · Study 28K', 'Seed 28.', 'A clay render of a long, bowed ply', 'study28k'),
  'life-g5-7': p('life-g5-7', 'clay · Study 28K', 'Seed 7.', 'The same rule with another seed: a shorter, curling ply', 'study28k'),
  'life-g5-101': p('life-g5-101', 'clay · Study 28K', 'Seed 101.', 'The same rule with a third seed: a ply curled back on itself', 'study28k'),
  'life-g5-close': p('life-g5-close', 'clay · Study 28K', 'Clay reveals the ridges.', 'A close clay view of a ply curling over', 'study28k'),
  'life-g5-material': p('life-g5-material', 'Study 28K', 'Light gathers along the overlap.', 'The same curl in translucent lavender material', 'study28k'),
  'life-hold': p('life-hold', 'M5A2 · colony 8', 'Standing, still holding its reserve.', 'Two residents seen from above: one upright and full, one slender', 'study43'),
  'life-release': p('life-release', 'M5A2 · colony 8', 'The crest bows as films detach.', 'The left resident bowed over, films leaving it', 'study43'),
  'life-relax': p('life-relax', 'M5A2 · colony 8', 'Upright again as its neighbour gives.', 'The left resident upright again; films leave the right one', 'study43'),
  'life-dormant': p('life-dormant', 'M5A2 · colony 0, resident 2', 'The crest folds close to the ground.', 'A resident folded low and quiet', 'study43'),
  'life-sense-rest': p('life-sense-rest', 'M3S · live', 'At rest, the visitor at a distance.', 'A resident standing open', 'study24'),
  'life-sense-gather': p('life-sense-gather', 'M3S · live', 'Gathered into itself as the visitor comes close.', 'The same resident gathered and narrowed', 'study24'),
  'life-sense-return': p('life-sense-return', 'M3S · live', 'Open again once they step back.', 'The same resident open again', 'study24'),
  'life-taut-after': p('life-taut-after', 'Study 24 · paused', 'Taut · a narrow, frosted sail.', 'The same resident closed into a narrow, densely frosted sail', 'study24'),
  'life-slack-after': p('life-slack-after', 'Study 24 · paused', 'Slack · a slight recoil and haze.', 'The same resident with its crest drawn back, faintly hazed', 'study24'),
  'life-tendril-attend': p('life-tendril-attend', 'Study 26', 'The tip lifts and pauses.', 'A tendril lifted and still above a colony', 'study26'),
  'life-tendril-return': p('life-tendril-return', 'Study 26', 'A few seconds later, adrift again.', 'The same tendril lowered again', 'study26'),
  'life-farewell-1': p('life-farewell-1', 'ahab12 · study clock', 'A living arch spans the ground.', "A resident standing as an arch over the colony's ground", 'study84'),
  'life-farewell-2': p('life-farewell-2', 'ahab12 · study clock', 'Light drains from the crest, leaving clear glass.', 'The arch turned to clear, pale glass', 'study84'),
  'life-farewell-3': p('life-farewell-3', 'ahab12 · study clock', 'The arch folds towards its foot.', 'The glass arch curling and thinning', 'study84'),
  'life-farewell-4': p('life-farewell-4', 'ahab12 · study clock', 'A faint trace settles into the residue.', 'Only a faint trace where the arch stood', 'study84'),

  // 03 · Matter Exchange
  'matter-hero': p('matter-hero', 'ahab9 · live', 'Across the water to colony 1, forty minutes after arrival.', 'Deep violet water in the foreground, glass formations along the far shore, pale residue on the ground to the right', 'study74'),
  'matter-a-4': p('matter-a-4', 'Study 43 · colony 6', 'A newborn forming on it.', 'A new resident rising where the matter settled', 'study43'),
  'matter-b-gift': p('matter-b-gift', 'b03final · live', 'A gift in transit inside a vein, from a fuller resident to one in need.', 'A warm, pale parcel of matter moving through a translucent vein in the ground between residents', 'study49'),
  'matter-record': p('matter-record', 'ahab9 · debug view', 'The record: matter multiplied by the time it has lain.', 'The island with the record overlaid: blue where it is young, violet rising, orange where it is oldest', 'study65'),
  'matter-formed': p('matter-formed', 'ahab9 · live', 'The formation grown from it, at the same moment.', 'The same view with the accreted formations: mineral skin, glass and crystals where the record is oldest', 'study65'),
  'matter-time-16': p('matter-time-16', 'ahab9 · live, accelerated ×120', 'The first frills rise between the residents.', "Colony 1's formation early: a few small glass bodies among the residents", 'study74'),
  'matter-time-40': p('matter-time-40', 'ahab9 · live, accelerated ×120', 'Glass bodies crowd the ground.', 'The same formation fuller, glass bodies crowding the ground', 'study74'),
  'matter-time-80': p('matter-time-80', 'ahab9 · live, accelerated ×120', 'Gaps open where residents have drawn down the deposit.', 'The same formation thinner where bodies have receded', 'study74'),
  'matter-time-115': p('matter-time-115', 'ahab9 · live, accelerated ×120', 'The formation begins to fill again.', 'The same formation growing again', 'study74'),
  'matter-tissue-1': p('matter-tissue-1', 'ahab12 · live, accelerated', 'A low network spreads as matter enters the store.', "A pale tissue spreading low across colony 9's ground", 'study104'),
  'matter-tissue-2': p('matter-tissue-2', 'ahab12 · live, accelerated', 'The store holds its matter as the ground around it empties.', 'The tissue full and still', 'study104'),
  'matter-tissue-3': p('matter-tissue-3', 'ahab12 · live, accelerated', 'A gift seeds a pioneer. The outer lobes begin to withdraw.', 'The tissue thinning from its far edge', 'study104'),
  'matter-tissue-4': p('matter-tissue-4', 'ahab12 · live, accelerated', 'Withdrawn to a remnant at its root.', 'Only a small remnant of tissue at its root', 'study104'),
  'matter-recovery': p('matter-recovery', 'ahab12 · live, accelerated', 'Colony 9, during the return of the first pair.', "A new resident beside colony 9's arch, the tissue low on the ground", 'study106'),
  'matter-persistent': p('matter-persistent', 'ahab11 · live', 'Colony 1 stays occupied through sixteen endings.', 'Colony 1 from above, still occupied', 'study77'),
  'matter-recolonised': p('matter-recolonised', 'ahab11 · live', 'Colony 8 fills again five times, one resident at a time.', 'Colony 8 from above with new residents', 'study77'),
  'matter-abandoned': p('matter-abandoned', 'ahab11 · live', 'Colony 11 empties after 25 minutes and stays empty.', 'Colony 11 from above, its formations without residents', 'study77'),

  // 04 · Field Notes
  'notes-walk': {
    src: firstWalk, size: [1138, 1074], prov: 'Study 11 · prototype', doc: 'study11',
    caption: 'First walks. At the lower right, the view beyond the edge of the slab.',
    alt: 'Six early camera tests, from a bright membrane overhead to an empty horizon beyond the terrain.',
  },
  'notes-construction': {
    src: construction, size: [1920, 1472], prov: 'Clay · seed 28', doc: 'study28b',
    caption: 'Studies 28, 28A and 28B. Three detached fans appear in the middle of the second row.',
    alt: 'Four rows of white clay forms comparing three successive constructions at a fixed seed.',
  },
  'notes-film-test': {
    src: filmTest, size: [2028, 734], prov: 'Study 39 · diagnostic comparison', doc: 'study39',
    caption: 'Film 16 with the air visible, with the motes hidden, and with the signal marked.',
    alt: 'Two moments in the drift of a film, each repeated with different layers isolated.',
  },
  'notes-hero': p('notes-hero', 'Habitat D · live', 'Arrival in Habitat D, looking across the shallows.', 'A pale, open landscape with a colony of translucent forms and a tendril at its centre, low ridges on the horizon', 'study17'),
  'notes-history': p('notes-history', 'Explore', 'History at 120 s: colonies established on their record.', 'Colonies standing on a dark landform', 'study05'),
  'notes-volume': p('notes-volume', 'Explore · Study 03', 'A volume pushed to porosity 0.95: flakes with no parent mass.', 'Disconnected violet flakes against a dark ground', 'study03'),
  'notes-m3s': p('notes-m3s', 'M3S · live', 'A later walk through M3S, beneath the sheathed tendrils.', 'A pale world with a resident, its tendril and a colony across a shallow', 'study27'),
  'notes-noticing': p('notes-noticing', 'Study 24', "Approach, retreat and return, traced over one walk.", 'A chart of response against time, rising, falling and rising again', 'study24'),
  'notes-core': p('notes-core', 'Study 36', 'The mature Core, generated from a synthetic history.', 'A large faceted mass of mineral glass in the Habitat', 'study36'),
  'notes-accumulation': p('notes-accumulation', 'headless · Study 64', 'Where matter actually lies, and for how long.', 'Maps of residue over the island, brightest where it has lain longest', 'study64'),
  'notes-rundown': p('notes-rundown', 'headless · Study 75', 'ahab9 over eight hours: the last resident ends at 3:59.', 'A chart of residents by state, all ended within four hours', 'study75'),
  'notes-renewal': p('notes-renewal', 'headless · Study 76', 'Residents alive, with and without renewal.', 'A chart: without renewal the population falls to none; with it, it holds', 'study76'),
  'notes-atmo-2130': p('notes-atmo-2130', 'ahab12 · live', '21 h 30 · Afterglow.', 'The same view under a peach dusk', 'study107'),

  // 05 · Fragments
  'frag-hero': p('frag-hero', 'ahab9 · live', 'Colony 1 from a low angle.', 'Translucent membranes and an arching tendril against a deep violet sky, bright where light passes through them', 'study74'),
  'world-channel': {
    src: PLATES['./plates/world-channel.webp'], size: [1376, 768],
    prov: 'AI-generated concept study · Gemini', caption: 'A last thread of light in the valley.',
    alt: 'A bright channel winds through a shadowed valley beneath translucent arches', doc: 'register',
  },
  'world-basin': {
    src: PLATES['./plates/world-basin.webp'], size: [1376, 768],
    prov: 'AI-generated concept study · Gemini', caption: 'The Silent Basin.',
    alt: 'A silver channel winds towards translucent arches beneath layers of mist and distant hills', doc: 'register',
  },
  'world-dusk': {
    src: PLATES['./plates/world-dusk.webp'], size: [1672, 941],
    prov: 'AI-generated concept study · ChatGPT', caption: 'A colony dissolving into dusk.',
    alt: 'Overlapping translucent membranes recede into deep rose and violet mist', doc: 'register',
  },
  'frag-dream': p('frag-dream', AI_CONCEPT, 'Dream Organism: growth as trace, gather, accrete, wrap.', 'A concept board of a luminous, coral-like colony with detail panels', 'references'),
  'frag-body': p('frag-body', AI_DESIGN, 'The ground has a body: residents emerge on a body that outlasts them.', 'A design board of membranes rising from a continuous body in the ground', 'references'),
  'frag-ahab6': p('frag-ahab6', 'Study 71', "Bodies built from the residents' own membranes, read as fans.", 'Formations of fanned membrane bodies over a colony', 'study71'),
  'frag-library': p('frag-library', 'staged · Study 100', "An authored mantle on colony 9's arch.", 'A smooth lavender mantle lifted on one side beside a ghosted arch, on a pale grid', 'study100'),

  // Archives (closed by default)
  'arch-morph-board': p('arch-morph-board', 'Study 28', 'Four tendencies grown by one generator.', 'Four colonies of different membrane tendencies side by side', 'study28'),
  'arch-farewell-board': p('arch-farewell-board', 'ahab12 · live', 'The farewell in ecological time: three residents after their end events.', 'Three rows of frames of three residents fading after they end', 'study85'),
  'arch-layers-1': p('arch-layers-1', 'ahab9 · live', 'The same moment without the formations.', 'The island without its formations', 'study65'),
  'arch-layers-3': p('arch-layers-3', 'ahab9 · live', 'With the skin only.', 'The island with only its mineral skin', 'study65'),
  'arch-layers-4': p('arch-layers-4', 'ahab9 · live', 'With the skin and glass.', 'The island with skin and glass bodies', 'study65'),
  'arch-recovery-chart': p('arch-recovery-chart', 'headless · Study 107', "Colony 9 over 48 hours: its residents, its tissue's store, the conditions the observer reads.", 'Charts of colony 9 recovering twice and of the observed conditions', 'study107'),
  'arch-signal-debug': p('arch-signal-debug', 'debug view · Study 39', 'One real signal, followed.', 'A signal debug panel beside a colony', 'study39'),
  'arch-caustics': p('arch-caustics', 'ahab12 · replayed', 'Study 107H. Light patterns on water and ground, set aside.', 'Views with light patterns on the ground and water', 'checklist'),
  'arch-tidal': p('arch-tidal', 'b03tide · live', 'Tidal lamination: rejected as unfinished geometry (B03b-2).', 'Views of stacked laminae on the ground', 'study49'),
  'arch-ahab3': p('arch-ahab3', 'ahab3 · live', 'One accumulated material from the ground up (ahab3): less convincing.', 'Views of formations as continuous mineral crust', 'study64'),
  'ai-membrane-bloom': p('ai-membrane-bloom', AI_CONCEPT, 'Membrane Bloom: translucent skins, folded blooms, apertures.', 'A concept board of translucent folded blooms', 'references'),
  'ai-bridgework': p('ai-bridgework', AI_CONCEPT, 'Bridgework: spans, tensile connections.', 'A concept board of luminous spans and tensile connections', 'references'),
  'ai-branching': p('ai-branching', AI_CONCEPT, 'Branching at a colony: beaded roots, veins rising into membranes.', 'A concept image of beaded roots spreading from a colony', 'references'),
  'ai-vox': p('ai-vox', AI_CONCEPT, 'A cohesive substrate: a lobed mass with few large openings.', 'A concept board of a lobed mass', 'references'),
  'ai-habitat': p('ai-habitat', AI_DESIGN, 'One shared habitat: local endings change distant beginnings.', 'A design board of membranes across a shared ground', 'references'),
  'ai-remains': p('ai-remains', AI_DESIGN, 'What remains becomes a condition: one place, six moments.', 'A design board of one place at six moments', 'references'),
  'ai-readings': p('ai-readings', AI_DESIGN, 'Three readings of time: age, present state, the history of a place.', 'A design board of three readings of time', 'references'),
  'ai-generations': p('ai-generations', AI_DESIGN, 'One body, many generations.', 'A design board of generations on one body', 'references'),
  'ai-conduit': p('ai-conduit', AI_DESIGN, 'A shared conduit: local release supporting distant emergence.', 'A design board of a conduit between colonies', 'references'),
}

/**
 * The portal's five chapter illustrations. AI-generated conceptual images that give each chapter an identity; they
 * are not screenshots of the app nor evidence from its simulation (disclosed in the asset register).
 * `size` is the cropped copy's pixels (its visible content, with a little margin).
 */
export const PORTAL = {
  world: {
    src: worldIllustration,
    size: [960, 582],
    alt: 'Conceptual illustration for World: a softly layered, translucent island',
  },
  'life-cycles': {
    src: lifeIllustration,
    size: [896, 960],
    alt: 'Conceptual illustration for Life Cycles: a translucent lavender form like a sail, rising from a small base',
  },
  'matter-exchange': {
    src: exchangeIllustration,
    size: [960, 591],
    alt: 'Conceptual illustration for Matter Exchange: a strip of ground with a pale conduit running through it, carrying points of champagne light',
  },
  'field-notes': {
    src: notesIllustration,
    size: [935, 811],
    alt: 'Conceptual illustration for Field Notes: sheets of sketches and material observations, with a small pinned print',
  },
  fragments: {
    src: fragmentsIllustration,
    size: [960, 778],
    alt: 'Conceptual illustration for Fragments: a small collection of prints and translucent material pieces',
  },
}
