// The roof form over each c. 1200 and c. 1346 site volume that has one. Shared with the early map
// style without loading Three.js. A flat extrusion top with no entry here is a placeholder: ordinary
// fabric grades its roof D, and a detailed site may not keep one after 900.
//
// Forms that early-roof-meshes.js draws over the feature's own outline:
// - gable: a gable over each part, its ridge along the part's long axis, or across it for 'across'.
// - pyramid: a pyramid rising to the centre of the plan, for a tower or a centrally planned church.
// - basilica: a nave gable above lean-to aisle roofs. It replaces the volume's flat extrusion.
// Forms drawn elsewhere:
// - mesh: the feature's own model draws its roof (domes, spire, sheds, gables).
// - terrace: the flat top is the documented form, such as the terrace over the San Marco narthex.
// - none: an open crossing or a building site has no roof, so its roof grade is N.

/** @typedef {{form: 'gable' | 'pyramid' | 'basilica' | 'mesh' | 'terrace' | 'none', ridge?: 'long' | 'across'}} RoofForm */

const torcello = /** @type {Record<string, RoofForm>} */ ({
  'torcello-cathedral-orseolo': { form: 'basilica' },
  'torcello-campanile': { form: 'pyramid' },
  'torcello-santa-fosca': { form: 'pyramid' },
})
const ducal = /** @type {Record<string, RoofForm>} */ ({
  'ducal-basilica': { form: 'mesh' },
  'ducal-campanile': { form: 'mesh' },
  'ducal-ziani-piazzetta': { form: 'mesh' },
  'ducal-ziani-towers': { form: 'terrace' },
})
const arsenale = /** @type {Record<string, RoofForm>} */ ({
  'medieval-arsenale-old-sheds': { form: 'mesh' },
  'medieval-arsenale-walls': { form: 'mesh' },
  'medieval-arsenale-corner-towers': { form: 'mesh' },
  'medieval-arsenale-water-gate': { form: 'mesh' },
})

/** @type {Record<string, Record<string, RoofForm>>} */
export const earlyRoofForms = {
  c1200: {
    ...torcello,
    ...ducal,
    ...arsenale,
    'ducal-ziani-basin': { form: 'mesh' },
    'ducal-basilica-west': { form: 'terrace' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
    'medieval-riva-del-carbon-timber': { form: 'mesh' },
    'medieval-san-silvestro-palace': { form: 'gable', ridge: 'long' },
    'medieval-rialto-boats': { form: 'none' },
  },
  c1346: {
    ...torcello,
    ...ducal,
    ...arsenale,
    'ducal-basilica-west-marble': { form: 'terrace' },
    'ducal-basilica-narthex-turns': { form: 'terrace' },
    'ducal-baptistery-works': { form: 'terrace' },
    'ducal-gothic-basin-works': { form: 'none' },
    'medieval-rialto-timber-decks': { form: 'none' },
    'medieval-rialto-timber-leaves': { form: 'none' },
    'medieval-rialto-timber-piles': { form: 'none' },
    'medieval-guglie-timber': { form: 'none' },
    'medieval-arsenale-new-yards': { form: 'mesh' },
    'medieval-arsenale-gorne-wall': { form: 'mesh' },
    'medieval-arsenale-north-wall': { form: 'mesh' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
    'medieval-san-gregorio-canal-house': { form: 'mesh' },
    'medieval-san-gregorio-low-house': { form: 'mesh' },
    'medieval-san-silvestro-palace': { form: 'gable', ridge: 'long' },
    // As on the c. 1200 arcade models, the ridge runs parallel to the canal front, across the plan.
    'medieval-ca-farsetti': { form: 'gable', ridge: 'across' },
    'medieval-ca-loredan': { form: 'gable', ridge: 'across' },
    'medieval-fondaco-tedeschi': { form: 'gable', ridge: 'long' },
    'medieval-frari-older-church': { form: 'gable', ridge: 'long' },
    'medieval-frari-gothic-works': { form: 'gable', ridge: 'long' },
    'medieval-punta-trinita-warehouses': { form: 'gable', ridge: 'long' },
    'medieval-giudecca-west-convent': { form: 'gable', ridge: 'long' },
  },
}

/** @param {string} eraId @param {string} id @returns {RoofForm | undefined} */
export function earlyRoofForm(eraId, id) {
  return Object.hasOwn(earlyRoofForms, eraId) && Object.hasOwn(earlyRoofForms[eraId], id) ? earlyRoofForms[eraId][id] : undefined
}

/** True where the volume has no roof in any of its editions. @param {{id: string, eras: string[]}} properties */
export function rooflessEarlyVolume({ id, eras }) {
  return eras.every(eraId => earlyRoofForm(eraId, id)?.form === 'none')
}

/** True where early-roof-meshes.js draws the roof. @param {string} eraId @param {string} id */
export function drawsEarlyRoof(eraId, id) {
  return ['gable', 'pyramid', 'basilica'].includes(earlyRoofForm(eraId, id)?.form ?? '')
}

// The basilica draws its own walls, so the map style leaves these volumes out of its extrusions.
export const roofMeshVolumes = Object.keys(torcello).filter(id => torcello[id].form === 'basilica')
