import model from '../data/early-lagoon/geometry.json' with { type: 'json' }
import sources from '../data/early-lagoon/sources.json' with { type: 'json' }

export const earlyLandscapeBounds = model.bounds
export const earlyLandscapeSources = sources

const waterDatum = 'm relative to 1897 Punta della Salute tide-gauge zero (ZMPS)'
const waterSources = {
  '421': ['datum', 'central1999', 'north2025', 'north1983'],
  c540: ['datum', 'central1999', 'north2017', 'north2025', 'north1983'],
  c700: ['datum', 'central2017', 'north2017', 'north1983'],
  c840: ['datum', 'central2017', 'north2017', 'north1983'],
  c1200: ['datum', 'central1999', 'north1983'],
  c1346: ['datum', 'central1999', 'north1983', 'stairs'],
  '1500': ['datum', 'stairs'],
}
export const earlySeaLevels = Object.fromEntries(Object.entries(model.editions).map(([eraId, { levels }]) => [
  eraId,
  {
    ...levels,
    datum: waterDatum,
    sourceIds: waterSources[eraId],
  },
]))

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
  const scenario = water === 'low' ? 0 : water === 'high' ? 2 : 1
  const edition = Object.hasOwn(model.editions, eraId) ? model.editions[eraId] : null
  return {
    type: 'FeatureCollection',
    features: (edition?.features ?? []).map(({ geometry, classes, ...properties }) => {
      const classification = classes[scenario]
      const uncertain = classes[0] !== classes[2]
      return {
        type: 'Feature',
        id: properties.id,
        geometry: { type: 'Polygon', coordinates: geometry.coordinates },
        properties: {
          ...properties,
          classification,
          kind: scenario === 1 && uncertain ? 'uncertain' : classification,
          uncertain,
          grades: properties.sourceIds.includes('woodcut1500') ? { ...grades, date: 'B' } : grades,
          basis: 'schematic',
        },
      }
    }),
  }
}
