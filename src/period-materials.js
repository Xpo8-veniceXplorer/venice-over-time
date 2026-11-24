import { earlyDomesticSources } from './early-domestic-facades.js'
import domesticSources from '../data/domestic-facade-sources.json' with { type: 'json' }
import { cannaregioAppearanceSources } from './cannaregio-c1863-facade.js'
import { ordinaryEarlyAppearance } from './early-appearance.js'
import { arcadeRecord, timberHouse } from './grand-canal-arcades.js'
import data from '../data/period-appearance.json' with { type: 'json' }
import { rialtoFacadeEditions, rialtoWallFinish, rialtoWallPaint } from './rialto-ordinary-finishes.js'

export const periodMaterials = data.materials
export const periodAppearanceSources = { ...data.sources, ...domesticSources, ...cannaregioAppearanceSources, ...earlyDomesticSources }

/** @typedef {keyof typeof periodMaterials} MaterialId */
/** @typedef {keyof typeof periodAppearanceSources} SourceId */
/** @typedef {'none' | 'lagoon-house' | 'romanesque-house' | 'gothic-house' |
 * 'veneto-byzantine-arcade' | 'early-modern-house' | 'modern-house' | 'rialto-timber-bridge' | 'rialto-stone-bridge' |
 * 'fregnan-lot-1-panels' | 'sacca-fisola-housing' | 'nineteenth-century-domestic-frontage' |
 * 'historic-domestic-frontage' | 'residential-block' | 'residential-frontage'} Facade */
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
const timberArcadeAppearance = {
  wall: { value: 'timber', grade: 'C', sourceIds: dorigoBuildings },
  roof: { value: 'shingle', grade: 'C', sourceIds: dorigoBuildings, note: {
    en: 'Documented as a period type. The covering and gable on this example are illustrative.',
    it: 'Attestata come tipologia dell’epoca. Copertura e falde di questo esempio sono indicative.',
  } },
}

/** @param {string} eraId @param {string} [buildingId] */
function overrideFor(eraId, buildingId) {
  if (eraId === 'c1200' && arcadeRecord(buildingId))
    return buildingId === timberHouse ? timberArcadeAppearance : palaceArcadeAppearance
  const observed = buildingId && Object.hasOwn(overrides, buildingId)
    ? overrides[buildingId].find(record => record.eraIds.includes(eraId))
    : undefined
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

  const type = data.profiles[data.editions[eraId]]
  const observed = overrideFor(eraId, buildingId)
  const finish = observed ? undefined : rialtoWallFinish(eraId, buildingId, properties)
  const wall = observed?.wall ?? finish?.wall ?? { value: type.wall, grade: 'C', sourceIds: [type.wallSource] }

  return {
    wall,
    trim: observed?.trim ?? { value: type.trim, grade: 'C', sourceIds: [type.trimSource] },
    roof: observed?.roof ?? { value: type.roof, grade: 'C', sourceIds: [type.roofSource] },
    colour: observed?.colour ?? finish?.colour ?? {
      value: periodMaterials[wall.value].baseColor, grade: 'C', sourceIds: [type.colourSource],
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
