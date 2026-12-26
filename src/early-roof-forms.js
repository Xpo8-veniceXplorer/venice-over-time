// The roof form over each c. 1050, c. 1100, c. 1120, c. 1160, c. 1200 and c. 1346 site volume that has one. Shared with the early map
// style without loading Three.js. A flat extrusion top with no entry here is a placeholder: ordinary
// fabric grades its roof D, and a detailed site may not keep one after 900.
//
// Forms that early-roof-meshes.js draws over the feature's own outline:
// - gable: a gable over each part, its ridge along the part's long axis, or across it for 'across'.
// - pyramid: a pavilion roof rising to the centre of a tower's square plan.
// - drum: a gable over the plan with a central drum and conical roof, for a centrally planned church.
// - basilica: a nave gable above lean-to aisle roofs. It replaces the volume's flat extrusion.
// - walls: an unroofed building site drawn as walls open above. It replaces the extrusion and its roof is N.
// Forms drawn elsewhere:
// - mesh: the feature's own model draws its roof (domes, spire, sheds, gables).
// - crenellated: merlons crown a flat wall-walk or tower top, drawn by the feature's own model.
// - terrace: the flat top is the documented form, such as the terrace over the San Marco narthex.
// - none: an open crossing or a building site has no roof, so its roof grade is N.

/** @typedef {{form: 'gable' | 'pyramid' | 'drum' | 'basilica' | 'walls' | 'mesh' | 'crenellated' | 'terrace' | 'none',
 *   ridge?: 'long' | 'across'}} RoofForm */

const torcello = /** @type {Record<string, RoofForm>} */ ({
  'torcello-cathedral-orseolo': { form: 'basilica' },
  'torcello-campanile': { form: 'pyramid' },
  'torcello-santa-fosca': { form: 'drum' },
})
const ducal = /** @type {Record<string, RoofForm>} */ ({
  'ducal-basilica': { form: 'mesh' },
  'ducal-campanile': { form: 'mesh' },
  'ducal-ziani-piazzetta': { form: 'mesh' },
  'ducal-ziani-towers': { form: 'crenellated' },
})
const arsenale = /** @type {Record<string, RoofForm>} */ ({
  'medieval-arsenale-old-sheds': { form: 'mesh' },
  'medieval-arsenale-walls': { form: 'crenellated' },
  'medieval-arsenale-corner-towers': { form: 'crenellated' },
  'medieval-arsenale-water-gate': { form: 'crenellated' },
})

/** @type {Record<string, Record<string, RoofForm>>} */
export const earlyRoofForms = {
  // c. 1050 draws the raised Orseolo cathedral in the form of c. 1100; San Marco and the castle are plans on the ground.
  c1050: {
    'torcello-cathedral-orseolo': torcello['torcello-cathedral-orseolo'],
  },
  // c. 1100 draws the Torcello cathedral, campanile and Santa Fosca, the Contarini church with its west narthex and
  // San Nicolò in the forms of c. 1200.
  c1100: {
    ...torcello,
    'ducal-basilica': ducal['ducal-basilica'],
    'ducal-basilica-west': { form: 'terrace' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
  },
  // c. 1120 keeps the forms of c. 1100.
  c1120: {
    ...torcello,
    'ducal-basilica': ducal['ducal-basilica'],
    'ducal-basilica-west': { form: 'terrace' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
  },
  // c. 1160 keeps the forms of c. 1120 and adds the campanile's finished shaft, flat-topped, with no belfry or spire.
  c1160: {
    ...torcello,
    'ducal-basilica': ducal['ducal-basilica'],
    'ducal-basilica-west': { form: 'terrace' },
    'ducal-campanile': { form: 'none' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
    // Santi Maria e Donato's model draws the apse cone, the nave, choir and transept gables and the aisle lean-tos.
    'medieval-murano-donato-apse': { form: 'mesh' },
  },
  c1200: {
    ...torcello,
    ...ducal,
    ...arsenale,
    'ducal-ziani-basin': { form: 'mesh' },
    'ducal-basilica-west': { form: 'terrace' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
    // As at c. 1160: the apse cone, the nave, choir and transept gables and the aisle lean-tos.
    'medieval-murano-donato-apse': { form: 'mesh' },
    'medieval-riva-del-carbon-timber': { form: 'mesh' },
    'medieval-san-silvestro-palace': { form: 'gable', ridge: 'long' },
    'san-matteo-di-rialto-church': { form: 'gable', ridge: 'long' },
    'medieval-rialto-boats': { form: 'none' },
  },
  c1346: {
    ...torcello,
    ...ducal,
    ...arsenale,
    'ducal-basilica-west-marble': { form: 'terrace' },
    'ducal-basilica-narthex-turns': { form: 'terrace' },
    'ducal-baptistery-works': { form: 'walls' },
    'ducal-gothic-basin-works': { form: 'none' },
    'medieval-rialto-timber-decks': { form: 'none' },
    'medieval-rialto-timber-leaves': { form: 'none' },
    'medieval-rialto-timber-piles': { form: 'none' },
    'medieval-guglie-timber': { form: 'none' },
    'medieval-arsenale-new-yards': { form: 'mesh' },
    'medieval-arsenale-gorne-wall': { form: 'crenellated' },
    'medieval-arsenale-north-wall': { form: 'crenellated' },
    'medieval-lido-san-nicolo-church': { form: 'mesh' },
    'medieval-murano-donato-apse': { form: 'mesh' },
    'medieval-san-gregorio-canal-house': { form: 'mesh' },
    'medieval-san-gregorio-low-house': { form: 'mesh' },
    'medieval-san-silvestro-palace': { form: 'gable', ridge: 'long' },
    'san-matteo-di-rialto-church': { form: 'gable', ridge: 'long' },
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

/** True where the volume has no roof. @param {string} eraId @param {string} id */
export function rooflessEarly(eraId, id) {
  return ['none', 'walls'].includes(earlyRoofForm(eraId, id)?.form ?? '')
}

/** True where the volume has no roof in any of its editions. @param {{id: string, eras: string[]}} properties */
export function rooflessEarlyVolume({ id, eras }) {
  return eras.every(eraId => rooflessEarly(eraId, id))
}

/** True where early-roof-meshes.js draws the roof, or the open walls. @param {string} eraId @param {string} id */
export function drawsEarlyRoof(eraId, id) {
  return ['gable', 'pyramid', 'drum', 'basilica', 'walls'].includes(earlyRoofForm(eraId, id)?.form ?? '')
}

// The basilica and open walls draw their own walls, so the map style leaves them out of its extrusions.
export const roofMeshVolumes = [...new Set(Object.values(earlyRoofForms).flatMap(forms => Object.entries(forms)
  .filter(([, { form }]) => form === 'basilica' || form === 'walls').map(([id]) => id)))]

// Where the relief is drawn, MapLibre would stand a tower's extruded shaft on each zoom's relief and its roof mesh stands
// on zoom 14's (early-relief.js), so the mesh draws the walls too, and shaft and roof share one ground at every zoom.
// c. 1100, c. 1120 and c. 1160 are the editions with the relief and a tower under a pyramid or drum roof.
const towerMeshEditions = ['c1100', 'c1120', 'c1160']

/** The towers of an edition whose mesh draws their walls under the roof. @param {string} eraId */
export const towerMeshVolumes = eraId => towerMeshEditions.includes(eraId) ? Object.entries(earlyRoofForms[eraId])
  .filter(([, { form }]) => form === 'pyramid' || form === 'drum').map(([id]) => id) : []
