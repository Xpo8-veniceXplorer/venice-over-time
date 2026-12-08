import data from '../research/data/giudecca-roof-colour.json' with { type: 'json' }

const paintedIds = new Set(data.paintedIds)

/** @param {string} edition @param {string} [buildingId] */
export function giudeccaRoofColour(edition, buildingId) {
  return edition === data.edition && paintedIds.has(buildingId) ? data.familyColour : undefined
}

/**
 * @param {string} edition
 * @param {string} fallback
 * @returns {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>}
 */
export function ordinaryRoofColour(edition, fallback) {
  return edition === data.edition
    ? ['match', ['get', 'building_id'], data.paintedIds, data.familyColour, fallback]
    : fallback
}

/** @param {string} edition @param {string} id */
export function giudeccaRoofColourEvidence(edition, id) {
  if (edition === data.edition && Object.hasOwn(data.evidence, id)) return data.evidence[id]
}
