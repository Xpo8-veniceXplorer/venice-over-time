/** @typedef {Partial<import('./period-materials.js').Appearance>} Evidence */

export const giudeccaFacadeBounds = { west: 12.3152, south: 45.4265, east: 12.31695, north: 45.4283 }

export const fregnanWallId = 'osm-20804210-d6f167d0264d1558'
const fregnanTraceId = 'giudecca-ex-fregnan-lot-1-ctrn-2826081-1997'
const estateWalls = new Set([
  'osm-490573610-cb093ed2024a5ba9', // OSM way 138841111
  'osm-490573610-5e96c721866bda42', // OSM way 138841433
])

/** @type {Evidence} */
const fregnan = {
  wall: {
    value: 'prefabricated-reinforced-concrete', grade: 'B', sourceIds: ['fregnan-wall-panels'],
    note: {
      en: 'The project specifies reinforced-concrete façade panels with a pastellone finish.',
      it: 'Il progetto prevede pannelli di facciata in calcestruzzo armato con finitura in pastellone.',
    },
  },
  facade: {
    value: 'fregnan-lot-1-panels', grade: 'B', sourceIds: ['fregnan-facade-drawing', 'fregnan-wall-panels'],
    note: {
      en: 'Alternating solid and perforated panels are documented for Lot 1. On the southwest range in Today, the courtyard façade uses this pattern with approximate dimensions.',
      it: 'Per il lotto 1 è documentata l’alternanza di pannelli pieni e forati. Nella veduta odierna, la facciata sulla corte del corpo sud-occidentale riprende questo schema con dimensioni indicative.',
    },
  },
}

/** @type {Evidence} */
const estate = {
  facade: {
    value: 'sacca-fisola-housing', grade: 'C', sourceIds: ['sacca-fisola-housing-photos'],
    note: {
      en: 'Estate photographs support the type. The regular openings are indicative and the original IACP or municipal lot assignment remains open.',
      it: 'Le fotografie del quartiere documentano il tipo edilizio. Le aperture regolari sono indicative e l’attribuzione del lotto originario allo IACP o al Comune resta da verificare.',
    },
  },
}

/** @param {string} eraId @param {string} id @returns {Evidence | undefined} */
export function giudeccaFacadeEvidence(eraId, id) {
  if (eraId === '1997' && id === fregnanTraceId) return fregnan
  if (eraId !== 'today') return
  if (id === fregnanWallId) return fregnan
  if (estateWalls.has(id)) return estate
}

/** @param {Record<string, unknown>} properties */
export function giudeccaFacadeWall(properties) {
  const { building_id: id, tier, base, height, first, last, height_source: source } = properties
  return tier === 'wall' && base === 0 && typeof id === 'string' &&
    typeof height === 'number' && height >= 5.5 && height <= 16 &&
    typeof first === 'number' && Number.isInteger(first) && first <= 7 &&
    typeof last === 'number' && Number.isInteger(last) && last >= 7 &&
    source === 'atlas-modern-massing' ? giudeccaFacadeEvidence('today', id) : undefined
}
