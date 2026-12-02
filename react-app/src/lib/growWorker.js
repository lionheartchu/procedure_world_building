import { GENOMES, growMorphology } from './morphology'
import { GENOMES as GENOMES_A, growMorphologyRefined } from './morphologyRefined'
import { GENOMES as GENOMES_B, growMorphologyExpressive } from './morphologyExpressive'
import { GENOMES as GENOMES_C, growMorphologyFocused } from './morphologyFocused'
import { GENOMES as GENOMES_D, growMorphologyReference } from './morphologyReference'
import { GENOMES as GENOMES_E, growMorphologyAiry } from './morphologyAiry'
import { GENOMES as GENOMES_F, growMorphologyCellular } from './morphologyCellular'
import { pack } from './grownGeometry'
import { GENOMES as GENOMES_K, growMorphologyGrown } from './morphologyGrown'
import { GENOMES as GENOMES_G, GENOMES_H, GENOMES_I, GENOMES_J, growMorphologyMembrane, SIGNAL, SPAN, TRANSMIT } from './morphologyMembrane'

/**
 * The morphology studies' colonies, grown off the page's thread (MorphologyStudy.jsx): the later ones take
 * seconds each (28G's 04C about five, 28H's 04C′ about ten), and grown on the page they froze it until Chrome
 * called it unresponsive. The same versions as the study page offers; each colony is sent back as
 * soon as it is grown, its geometry as plain arrays (transferred, not copied).
 *
 * Also the Habitat previews' membrane forms (`colonies`, from habitatComposition's cellularJobs), which as
 * long froze the Habitat: each its membrane only, at the mesh asked for.
 */
const VERSIONS = {
  28: [GENOMES, growMorphology],
  '28a': [GENOMES_A, growMorphologyRefined],
  '28b': [GENOMES_B, growMorphologyExpressive],
  '28c': [GENOMES_C, growMorphologyFocused],
  '28d': [GENOMES_D, growMorphologyReference],
  '28e': [GENOMES_E, growMorphologyAiry],
  '28f': [GENOMES_F, growMorphologyCellular],
  '28g': [GENOMES_G, growMorphologyMembrane],
  '28h': [GENOMES_H, growMorphologyMembrane],
  '28i': [GENOMES_I, growMorphologyMembrane],
  '28j': [GENOMES_J, growMorphologyMembrane],
  '28k': [GENOMES_K, growMorphologyGrown],
}

const PARTS = ['frills', 'membrane', 'structure', 'sheath']

// The Habitat's membrane forms, by genome key.
const HABITAT = { membrane: GENOMES_G.find((g) => g.key === 'membrane'), span: SPAN, signal: SIGNAL, transmit: TRANSMIT }

function growHabitat(id, colonies) {
  colonies.forEach(({ genome, seed, cell }, k) => {
    try {
      const colony = growMorphologyMembrane(HABITAT[genome], seed, [0, 0, 0], { cell })
      const transfer = new Set()
      self.postMessage({ id, k, parts: { membrane: pack(colony.membrane, transfer) }, grown: colony.grown }, [...transfer])
    } catch (err) {
      self.postMessage({ id, k, error: String(err?.stack ?? err) })
    }
  })
}

// The Habitat's preview of Study 28K's 02 (M3Z): B or D, grown at the length its place wants, from its source.
function growGrown02(id, jobs) {
  jobs.forEach(({ key, seed, length }, k) => {
    try {
      const colony = growMorphologyGrown(GENOMES_K.find((g) => g.key === key), seed, [0, 0, 0], { length, centred: false })
      const transfer = new Set()
      const parts = Object.fromEntries(['frills', 'membrane', 'structure'].map((name) => [name, pack(colony[name], transfer)]))
      self.postMessage({ id, k, parts, grown: colony.grown }, [...transfer])
    } catch (err) {
      self.postMessage({ id, k, error: String(err?.stack ?? err) })
    }
  })
}

self.onmessage = (e) => {
  const { id, version, seed, colonies, grown02 } = e.data
  if (colonies) return growHabitat(id, colonies)
  if (grown02) return growGrown02(id, grown02)
  const [genomes, grow] = VERSIONS[version] ?? VERSIONS[28]
  genomes.forEach((genome, k) => {
    try {
      const colony = grow(genome, seed, [0, 0, 0])
      const transfer = new Set()
      const parts = Object.fromEntries(PARTS.map((name) => [name, pack(colony[name], transfer)]))
      self.postMessage({ id, k, parts, grown: colony.grown }, [...transfer])
    } catch (err) {
      self.postMessage({ id, k, error: String(err?.stack ?? err) })
    }
  })
}
