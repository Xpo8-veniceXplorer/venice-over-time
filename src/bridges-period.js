// The ordinary bridges of the editions from c. 1729 to 1997, read on the registered plans, the 1808 cadastre and
// dated records, one file per area. research/notes/city/bridges-1729-1997.md describes the fields.
import cannaregio from '../research/data/period-city/bridges-1729-1997/cannaregio.json' with { type: 'json' }
import castello from '../research/data/period-city/bridges-1729-1997/castello.json' with { type: 'json' }
import dorsoduro from '../research/data/period-city/bridges-1729-1997/dorsoduro.json' with { type: 'json' }
import giudecca from '../research/data/period-city/bridges-1729-1997/giudecca.json' with { type: 'json' }
import sanMarco from '../research/data/period-city/bridges-1729-1997/san-marco.json' with { type: 'json' }
import sanPolo from '../research/data/period-city/bridges-1729-1997/san-polo.json' with { type: 'json' }
import santaCroce from '../research/data/period-city/bridges-1729-1997/santa-croce.json' with { type: 'json' }

/** @typedef {{ material: 'timber' | 'stone' | 'iron', profile: 'flat' | 'ramped' | 'arched', parapets: 'walls' | 'rails' | 'none' }} PeriodBridgeForm */
/** @typedef {{ year: number, bound: 'in' | 'by', source: string, grade: string, reading: { en: string, it: string } }} PeriodBridgeDate */
/**
 * @typedef {{ id: string, name: string, features: number[], outline?: number[][], outlineSource?: string, lonLat: number[],
 *   first: PeriodBridgeDate, last: PeriodBridgeDate | null, forms: (PeriodBridgeForm & { from: number, to: number | null })[],
 *   area?: string, [field: string]: unknown }} PeriodBridge
 */
/** @typedef {{ area: string, bridges: PeriodBridge[], holds: { id: string, [field: string]: unknown }[] }} PeriodBridgeFile */
/** @typedef {import('maplibre-gl').ExpressionSpecification} Expression */

export const periodBridgeFiles = /** @type {PeriodBridgeFile[]} */ (/** @type {unknown} */ (
  [cannaregio, castello, dorsoduro, giudecca, sanMarco, sanPolo, santaCroce]))

/** The year each edition stands for. */
export const periodBridgeYears = /** @type {Record<string, number>} */ ({ c1729: 1729, 1846: 1846, c1863: 1863, c1886: 1886, 1913: 1913, 1997: 1997 })

/** Every bridge recorded from c. 1729 to 1997, with its area. */
export const periodBridges = periodBridgeFiles.flatMap(({ area, bridges }) => bridges.map(bridge => ({ ...bridge, area })))

/** The crossings the map does not draw, with the editions and the reason. */
export const periodBridgeHolds = periodBridgeFiles.flatMap(({ area, holds }) => holds.map(hold => ({ ...hold, area })))

/** Whether a bridge is drawn in a year: from its first year until, but not in, its last. */
export const standsIn = (/** @type {PeriodBridge} */ bridge, /** @type {number} */ year) =>
  bridge.first.year <= year && year < (bridge.last?.year ?? Infinity)

/** A bridge's form in a year, or undefined where its forms leave the year out. */
export const formIn = (/** @type {PeriodBridge} */ bridge, /** @type {number} */ year) =>
  bridge.forms.find(({ from, to }) => from <= year && year < (to ?? Infinity))

/**
 * One edition's bridges: those it draws, the form of each by basemap feature id (by bridge id for a period outline),
 * a filter that keeps the drawn basemap bridges, one for each material, and the period outlines as GeoJSON.
 * @param {string} edition A key of periodBridgeYears.
 * @param {PeriodBridge[]} [bridges]
 */
export function periodBridgeEdition(edition, bridges = periodBridges) {
  const year = periodBridgeYears[edition]
  const drawn = bridges.filter(bridge => standsIn(bridge, year))
  /** @type {Map<number | string, PeriodBridgeForm>} */
  const forms = new Map()
  for (const bridge of drawn) {
    const form = formIn(bridge, year)
    if (!form) throw new Error(`${bridge.id}: no form in ${year}`)
    const { material, profile, parapets } = form
    for (const key of bridge.features.length ? bridge.features : [bridge.id]) forms.set(key, { material, profile, parapets })
  }
  const keep = (/** @type {(form: PeriodBridgeForm) => boolean} */ test) => /** @type {Expression} */ (['in', ['id'], ['literal',
    [...forms].filter(([key, form]) => typeof key === 'number' && test(form)).map(([key]) => key)]])
  const material = (/** @type {string} */ name) => keep(form => form.material === name)
  /** @type {GeoJSON.FeatureCollection<GeoJSON.Polygon>} */
  const outlines = {
    type: 'FeatureCollection',
    features: drawn.filter(({ features }) => !features.length).map(({ id, outline }) => ({
      type: 'Feature',
      properties: { bridge: id, class: 'bridge', material: forms.get(id).material },
      geometry: { type: 'Polygon', coordinates: [outline] },
    })),
  }
  return { year, bridges: drawn, forms, filter: keep(() => true), stone: material('stone'), iron: material('iron'), outlines }
}

/** The bridges of each edition from c. 1729 to 1997, by edition id. */
export const periodBridgeEditions = Object.fromEntries(Object.keys(periodBridgeYears)
  .map(edition => [edition, periodBridgeEdition(edition)]))
