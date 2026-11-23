import model from '../data/early-lagoon/geometry.json' with { type: 'json' }
import sources from '../data/early-lagoon/sources.json' with { type: 'json' }

export const earlyLandscapeBounds = model.bounds
export const earlyLandscapeSources = sources

const waterDatum = 'm relative to 1897 Punta della Salute tide-gauge zero (ZMPS)'
export const earlySeaLevels = Object.fromEntries(Object.entries(model.editions).map(([eraId, { levels }], index) => [
  eraId,
  {
    ...levels,
    datum: waterDatum,
    sourceIds: ['datum', 'central1999', 'central2017', 'north2025', ...(index >= 4 ? ['stairs'] : [])],
  },
]))

const scenarioIndex = { low: 0, working: 1, high: 2 }
const grades = {
  position: 'C',
  footprint: 'D',
  height: 'D',
  roof: 'D',
  appearance: 'D',
  date: 'C',
}

/**
 * @param {string} eraId
 * @param {'low' | 'working' | 'high'} [water]
 * @returns {import('geojson').FeatureCollection<import('geojson').Polygon, {
 *   id: string, zone: string, label: {en: string, it: string}, sourceIds: string[],
 *   surfaceM: number, kind: string, classification: string, uncertain: boolean,
 *   grades: typeof grades, basis: string
 * }>}
 */
export function earlyLandscape(eraId, water = 'working') {
  const edition = Object.hasOwn(model.editions, eraId) ? model.editions[eraId] : null
  return {
    type: 'FeatureCollection',
    features: (edition?.features ?? []).map(({ geometry, classes, ...properties }) => {
      const classification = classes[scenarioIndex[water] ?? scenarioIndex.working]
      const uncertain = classes[0] !== classes[2]
      return {
        type: 'Feature',
        id: properties.id,
        geometry: { type: 'Polygon', coordinates: geometry.coordinates },
        properties: {
          ...properties,
          classification,
          kind: water === 'working' && uncertain ? 'uncertain' : classification,
          uncertain,
          grades,
          basis: 'schematic',
        },
      }
    }),
  }
}
