import domesticSources from '../data/domestic-facade-sources.json' with { type: 'json' }
import data from '../data/period-appearance.json' with { type: 'json' }
import { rialtoFacadeEditions, rialtoWallFinish, rialtoWallPaint } from './rialto-ordinary-finishes.js'

export const periodMaterials = data.materials
export const periodAppearanceSources = { ...data.sources, ...domesticSources }

/** @typedef {keyof typeof periodMaterials} MaterialId */
/** @typedef {keyof typeof periodAppearanceSources} SourceId */
/** @typedef {'none' | 'lagoon-house' | 'romanesque-house' | 'gothic-house' |
 * 'early-modern-house' | 'modern-house' | 'rialto-timber-bridge' | 'rialto-stone-bridge' |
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
 * }} Appearance */
/** @typedef {{eraIds: string[]} & Partial<Appearance>} AppearanceOverride */

const overrides = /** @type {Record<string, AppearanceOverride[]>} */ (data.overrides)
/** @type {(keyof Appearance)[]} */
const fields = ['wall', 'trim', 'roof', 'colour', 'facade']

/** @param {string} eraId @param {string} [buildingId] */
function overrideFor(eraId, buildingId) {
  return buildingId && Object.hasOwn(overrides, buildingId)
    ? overrides[buildingId].find(record => record.eraIds.includes(eraId))
    : undefined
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
  }
}

/** @param {string} eraId @param {string} fallback */
export function ordinaryWallColour(eraId, fallback) {
  if (!Object.hasOwn(rialtoFacadeEditions, eraId)) return fallback
  const exactIds = Object.keys(overrides).filter(id => overrideFor(eraId, id))
  return rialtoWallPaint(eraId, fallback, exactIds)
}
