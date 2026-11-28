// Representative ordinary groups that the c. 1200 and c. 1346 block groups replace.
// Their records stay readable by ID. The scene and the feature list no longer draw them.
// Giudecca keeps its groups: the 1808 register has no Giudecca parcels to carry back.
const areas = ['rialto-market', 'san-polo', 'san-marco-mercatoria', 'santa-croce', 'cannaregio', 'castello', 'dorsoduro']

/** @type {Record<string, string[]>} */
export const absorbedBlockIds = {
  c1200: areas.map(area => `medieval-${area}-early`),
  c1346: areas.map(area => `medieval-${area}-late`),
}

/** @param {string} eraId @param {string} id */
export function absorbedBlock(eraId, id) {
  return Object.hasOwn(absorbedBlockIds, eraId) && absorbedBlockIds[eraId].includes(id)
}
