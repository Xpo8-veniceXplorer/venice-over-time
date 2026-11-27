import { caDaMosto, mostoSources } from './ca-da-mosto.js'
import { wallTone } from './city-tones.js'
import giudeccaEarlyFrontages from '../data/giudecca-early-frontages.json' with { type: 'json' }
import { earlyDomesticSources } from './early-domestic-facades.js'
import domesticSources from '../data/domestic-facade-sources.json' with { type: 'json' }
import { cannaregioAppearanceSources } from './cannaregio-c1863-facade.js'
import { ordinaryEarlyAppearance } from './early-appearance.js'
import { palmieriHouse, palmieriTowers } from './early-palmieri-evidence.js'
import { sanNicoloAppearance, sanNicoloEras, sanNicoloId, sanNicoloSurvey } from './early-san-nicolo.js'
import { donatoBlocksId, donatoBrickColour, donatoId, donatoPacket } from './murano-donato.js'
import { arcadeRecord, timberHouse } from './grand-canal-arcades.js'
import data from '../data/period-appearance.json' with { type: 'json' }
import facadeTypes from '../data/facade-types.json' with { type: 'json' }
import { rialtoFacadeEditions, rialtoWallFinish, rialtoWallPaint } from './rialto-ordinary-finishes.js'

export const periodMaterials = data.materials
export const periodAppearanceSources = {
  ...data.sources, ...domesticSources, ...cannaregioAppearanceSources, ...earlyDomesticSources, ...mostoSources,
  ...giudeccaEarlyFrontages.sources, ...facadeTypes.sources,
  'san-nicolo-survey': sanNicoloSurvey,
  'murano-donato-ruskin': {
    ...donatoPacket.sources.ruskin,
    kind: 'survey',
    scope: { buildingId: donatoId, eraIds: ['c1200'], fields: ['wall', 'trim', 'colour'] },
  },
}

/** @typedef {keyof typeof periodMaterials} MaterialId */
/** @typedef {keyof typeof periodAppearanceSources} SourceId */
/** @typedef {'none' | 'lagoon-house' | 'romanesque-house' | 'gothic-house' |
 * 'veneto-byzantine-arcade' | 'early-modern-house' | 'modern-house' | 'rialto-timber-bridge' | 'rialto-stone-bridge' |
 * 'fregnan-lot-1-panels' | 'sacca-fisola-housing' | 'nineteenth-century-domestic-frontage' |
 * 'historic-domestic-frontage' | 'residential-block' | 'residential-frontage' | 'recessed-campanile-face' | 'palladian-temple-front' |
 * import('./facade-types.js').FacadeType} Facade */
/** @template T @typedef {{value: T, grade: 'A' | 'B' | 'C' | 'D', sourceIds: SourceId[], illustrative?: boolean,
 * note?: {en: string, it: string}}} AppearanceField */
/** @typedef {{
 *   wall: AppearanceField<MaterialId>,
 *   trim: AppearanceField<MaterialId>,
 *   roof: AppearanceField<MaterialId>,
 *   colour: AppearanceField<string>,
 *   facade: AppearanceField<Facade>,
 *   foundation?: AppearanceField<MaterialId>,
 *   foundationColour?: AppearanceField<string>,
 *   floor?: AppearanceField<MaterialId>,
 *   upperWall?: AppearanceField<MaterialId>,
 *   surface?: AppearanceField<MaterialId>,
 * }} Appearance */
/** @typedef {{eraIds: string[]} & Partial<Appearance>} AppearanceOverride */

const overrides = /** @type {Record<string, AppearanceOverride[]>} */ (data.overrides)
/** @type {(keyof Appearance)[]} */
const fields = ['wall', 'trim', 'roof', 'colour', 'facade', 'foundation', 'foundationColour', 'floor', 'upperWall', 'surface']

const dorigoBuildings = /** @type {SourceId[]} */ (['dorigo-buildings'])
/** @type {Partial<Appearance>} */
const palaceArcadeAppearance = {
  wall: { value: 'altinella-brick', grade: 'C', sourceIds: dorigoBuildings },
  trim: { value: 'marble', grade: 'C', sourceIds: dorigoBuildings },
  roof: { value: 'unspecified', grade: 'D', sourceIds: dorigoBuildings, note: {
    en: 'The palace’s covering is unknown. The plain roof cap has an illustrative profile and colour.',
    it: 'La copertura del palazzo è ignota. Il volume del tetto ha profilo e tinta indicativi.',
  } },
  facade: { value: 'veneto-byzantine-arcade', grade: 'C', sourceIds: dorigoBuildings },
}
/** @type {Partial<Appearance>} */
const palmieriAppearance = {
  ...palaceArcadeAppearance,
  /** @type {Appearance['trim']} */
  trim: {
    ...palaceArcadeAppearance.trim,
    note: {
      en: 'Pale marble is a period analogy for the modeled arcade trim. Dorigo’s reconstruction supports the two tiers. The material and finish of individual arches and columns remain uncertain.',
      it: 'Il marmo chiaro è un’analogia d’epoca per le cornici delle arcate. La ricostruzione di Dorigo sostiene la lettura dei due ordini. Restano incerti il materiale e la finitura dei singoli archi e delle colonne.',
    },
  },
}
/** @type {Partial<Appearance>} */
const palmieriTowerAppearance = {
  wall: palaceArcadeAppearance.wall,
  roof: {
    ...palaceArcadeAppearance.roof,
    note: {
      en: 'The neutral tops close the schematic tower volumes. The medieval crowns and coverings are unknown.',
      it: 'Le sommità di tinta neutra chiudono i volumi schematici delle torri. Restano ignoti i coronamenti e le coperture medievali.',
    },
  },
}
const mostoNote = (en, it) => ({ en, it })
/** @type {Partial<Appearance>} */
const mostoAppearance = {
  wall: { value: 'altinella-brick', grade: 'C', sourceIds: dorigoBuildings, note: mostoNote(
    'Small medieval brick is a period analogy for the mid-thirteenth-century core. Brick sizes, exposed finish and colour at Ca’ da Mosto in c. 1346 are uncertain.',
    'Il piccolo mattone medievale è un’analogia d’epoca per il nucleo di metà Duecento. Misure dei mattoni, finitura a vista e tinta di Ca’ da Mosto intorno al 1346 restano incerte.',
  ) },
  trim: { value: 'marble', grade: 'C', sourceIds: ['mosto-malgarotto'], note: mostoNote(
    'Malgarotto records surviving marble facing. Pale marble is an approximation for the reconstructed canal-front arcades. The stone of each arch and capital and its c. 1346 finish are uncertain.',
    'Malgarotto registra rivestimenti marmorei conservati. Il marmo chiaro è indicativo per le arcate ricostruite sul canale. Restano incerti il materiale dei singoli archi e capitelli e la loro finitura intorno al 1346.',
  ) },
  roof: { value: 'unspecified', grade: 'D', sourceIds: dorigoBuildings, note: mostoNote(
    'The plain cap closes the modeled volume. The c. 1346 roof profile and covering are unknown.',
    'La sommità piana chiude il volume indicativo. Profilo e manto del tetto intorno al 1346 sono ignoti.',
  ) },
  facade: { value: 'veneto-byzantine-arcade', grade: 'C', sourceIds: dorigoBuildings },
}

/** @type {Partial<Appearance>} */
const timberArcadeAppearance = {
  wall: { value: 'timber', grade: 'C', sourceIds: dorigoBuildings },
  roof: { value: 'shingle', grade: 'C', sourceIds: dorigoBuildings, note: {
    en: 'Documented as a period type. The covering and gable on this example are illustrative.',
    it: 'Attestata come tipologia dell’epoca. Copertura e falde di questo esempio sono indicative.',
  } },
}

/** @type {Partial<Appearance>} */
const donatoApseAppearance = {
  wall: { value: 'masonry', grade: 'B', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'Ruskin records yellow structural brick and red decorative brick on the apse. The modeled nave walls are schematic.',
    it: 'Ruskin documenta laterizi gialli strutturali e laterizi rossi decorativi nell’abside. I muri della navata nel modello sono schematici.',
  } },
  trim: { value: 'marble', grade: 'B', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'The apse has marble shafts and inlay. The model simplifies their colours and carving.',
    it: 'L’abside presenta fusti e intarsi in marmo. Il modello ne semplifica tinte e intagli.',
  } },
  colour: { value: donatoBrickColour, grade: 'C', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'The ochre, red and pale tones are approximate display colours for the apse.',
    it: 'I toni ocra, rossi e chiari sono tinte indicative per rappresentare l’abside.',
  } },
  roof: { value: 'unspecified', grade: 'D', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'The modeled roof is schematic. The covering and its colour around 1200 are unknown.',
    it: 'Il tetto nel modello è schematico. Il manto e la sua tinta intorno al 1200 sono ignoti.',
  } },
  facade: { value: 'none', grade: 'D', sourceIds: ['murano-donato-ruskin'] },
}

/** @type {Partial<Appearance>} */
const donatoBlocksDetails = {
  trim: { value: 'unspecified', grade: 'D', sourceIds: ['medieval-murano-appearance'] },
  facade: { value: 'none', grade: 'D', sourceIds: ['medieval-murano-appearance'], note: {
    en: 'The blank faces represent volumes with unknown doors and windows.',
    it: 'Le facce lisce rappresentano volumi di cui restano ignote porte e finestre.',
  } },
}

/** @param {string} eraId @param {string} [buildingId] */
function overrideFor(eraId, buildingId) {
  if (buildingId === sanNicoloId && sanNicoloEras.includes(eraId)) return sanNicoloAppearance
  if (eraId === 'c1346' && buildingId === caDaMosto) return mostoAppearance
  if (eraId === 'c1346' && buildingId === palmieriHouse) return palmieriAppearance
  if (eraId === 'c1346' && buildingId === palmieriTowers) return palmieriTowerAppearance
  if (eraId === 'c1200' && arcadeRecord(buildingId, eraId))
    return buildingId === timberHouse ? timberArcadeAppearance : palaceArcadeAppearance
  if (eraId === 'c1200' && buildingId === donatoId) return donatoApseAppearance
  const observed = buildingId && Object.hasOwn(overrides, buildingId)
    ? overrides[buildingId].find(record => record.eraIds.includes(eraId))
    : undefined
  if (eraId === 'c1200' && buildingId === donatoBlocksId) return { ...observed, ...donatoBlocksDetails }
  return observed ?? ordinaryEarlyAppearance(eraId, buildingId)
}

/**
 * Fields assigned to a specific feature, including inferred wall colour when the
 * source records a wall material. Readers can omit the ordinary house defaults.
 *
 * @param {string} eraId
 * @param {string} buildingId
 * @returns {(keyof Appearance)[]}
 */
export function appearanceFieldsFor(eraId, buildingId) {
  const record = overrideFor(eraId, buildingId)
  return fields.filter(field => record?.[field] || (field === 'colour' && record?.wall))
}

/**
 * Ordinary house types are inferred for an edition. An exact feature and edition
 * can replace individual fields. A wall material observation leaves the wall colour
 * at grade C unless there is separate colour evidence.
 *
 * @param {string} eraId
 * @param {string} [buildingId]
 * @param {Record<string, unknown>} [properties] Original wall attributes, when available.
 * @returns {Appearance}
 */
export function appearanceFor(eraId, buildingId, properties) {
  if (!Object.hasOwn(data.editions, eraId)) throw new RangeError('Unknown appearance edition: ' + eraId)

  const profile = data.editions[eraId]
  const type = data.profiles[profile]
  const cityPalette = ['renaissance', 'early-modern', 'modern'].includes(profile)
  const observed = overrideFor(eraId, buildingId)
  const finish = observed ? undefined : rialtoWallFinish(eraId, buildingId, properties)
  const wall = observed?.wall ?? finish?.wall ?? { value: type.wall, grade: 'C', sourceIds: [type.wallSource] }
  const baseColour = periodMaterials[wall.value].baseColor
  const variedWall = cityPalette && !observed?.wall

  return {
    wall,
    trim: observed?.trim ?? { value: type.trim, grade: 'C', sourceIds: [type.trimSource] },
    roof: observed?.roof ?? { value: type.roof, grade: 'C', sourceIds: [type.roofSource], ...(cityPalette && { note: {
      en: 'The edition palette illustrates clay tiles with varying tones and weathering. This roof’s covering and exact shade remain unverified.',
      it: 'La tavolozza dell’edizione rappresenta i coppi con tonalità e patine diverse. Restano da verificare il manto e la tinta esatta di questa copertura.',
    } }) },
    colour: observed?.colour ?? finish?.colour ?? {
      value: variedWall && properties ? wallTone(baseColour, buildingId) : baseColour,
      grade: 'C', sourceIds: [type.colourSource],
      ...(variedWall && { note: {
        en: 'The period finishes inform the illustrative palette. The model varies the tone by building ID. This wall’s historical colour remains unverified.',
        it: 'Le finiture dell’epoca orientano la tavolozza indicativa. Il modello varia la tonalità in base all’identificativo dell’edificio. La tinta storica di questo muro resta da verificare.',
      } }),
    },
    facade: observed?.facade ?? { value: type.facade, grade: 'C', sourceIds: [type.facadeSource] },
    ...(observed?.foundation && { foundation: observed.foundation }),
    ...(observed?.foundationColour && { foundationColour: observed.foundationColour }),
    ...(observed?.floor && { floor: observed.floor }),
    ...(observed?.upperWall && { upperWall: observed.upperWall }),
    ...(observed?.surface && { surface: observed.surface }),
  }
}

/** @param {string} eraId @param {string} fallback */
export function ordinaryWallColour(eraId, fallback) {
  if (!Object.hasOwn(rialtoFacadeEditions, eraId)) return fallback
  const exactIds = Object.keys(overrides).filter(id => overrideFor(eraId, id))
  return rialtoWallPaint(eraId, fallback, exactIds)
}
