import model from '../data/early-lagoon/geometry.json' with { type: 'json' }
import sources from '../data/early-lagoon/sources.json' with { type: 'json' }

export const earlyLandscapeBounds = model.bounds
export const earlyLandscapeSources = {
  ...sources,
  fortiOlivolo: {
    title: 'Forti · Olivolo · pp. 88–89',
    url: 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf',
    note: {
      en: 'Forti reports a revised date from the mid-fifth to the mid-sixth century for the first phase at San Pietro di Castello. Ammerman et al. report a sixth-century or later date for the earliest levels. Both chronologies leave the presence of structures and the shape of the shore in 421 unresolved.',
      it: 'Forti riferisce una revisione che colloca la prima fase a San Pietro di Castello tra la metà del V e la metà del VI secolo. Ammerman et al. riportano per i livelli più antichi una datazione al VI secolo o successiva. Entrambe le cronologie lasciano incerti la presenza di strutture e l’andamento della riva nel 421.',
    },
  },
}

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

const rivoalto421Zones = new Set([
  'dorsoduro-flats', 'olivolo', 'olivolo-channel', 'rivoalto-channel',
  'rivoalto-flats', 'rivoalto-north', 'rivoalto-south',
])
const rivoalto421ChannelLabels = {
  'rivoalto-channel': { en: 'Illustrative Rivoalto tidal channel', it: 'Canale di marea schematico di Rivoalto' },
  'olivolo-channel': { en: 'Illustrative Olivolo tidal channel', it: 'Canale di marea schematico di Olivolo' },
}

export const isRivoalto421Terrain = (eraId, zone) => eraId === '421' && rivoalto421Zones.has(zone)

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
      const rivoalto421 = isRivoalto421Terrain(eraId, properties.zone)
      const channelLabel = rivoalto421 && rivoalto421ChannelLabels[properties.zone]
      const olivolo421 = rivoalto421 && properties.zone === 'olivolo'
      const featureGrades = rivoalto421 ? { ...grades, position: channelLabel ? 'D' : 'C', date: 'D' }
        : properties.sourceIds.includes('woodcut1500') ? { ...grades, date: 'B' } : grades
      return {
        type: 'Feature',
        id: properties.id,
        geometry: { type: 'Polygon', coordinates: geometry.coordinates },
        properties: {
          ...properties,
          label: channelLabel || properties.label,
          sourceIds: olivolo421 ? [...properties.sourceIds, 'fortiOlivolo'] : properties.sourceIds,
          classification,
          kind: scenario === 1 && uncertain ? 'uncertain' : classification,
          uncertain,
          grades: featureGrades,
          basis: 'schematic',
        },
      }
    }),
  }
}
