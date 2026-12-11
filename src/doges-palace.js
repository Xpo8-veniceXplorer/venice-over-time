import palace from '../research/data/period-city/doges-palace.json' with { type: 'json' }
import { periodMaterials } from './period-materials.js'

// The three wings of the Doge's Palace keep their tile roofs in lead. Their walls are drawn by the palace model
// (src/landmark-doges-palace.js), which hides the tile walls (research/data/period-city/doges-palace.json,
// san-marco-doges-palace-review.json).
export const dogesPalaceWingIds = Object.entries(palace.pieces)
  .filter(([, piece]) => 'roof' in piece && piece.roof === 'lead').map(([id]) => id)
const wings = new Set(dogesPalaceWingIds)
export const dogesPalaceStone = periodMaterials['istrian-stone'].baseColor
// OpenStreetMap tags the wings' roof:colour #D8D5D8 today. Other editions take the colour of the material.
const leadColour = /** @param {string} eraId */ eraId => eraId === 'today' ? '#d8d5d8' : periodMaterials.lead.baseColor

/** The lead roof colour of a palace wing, if the batch or wall is one. @param {string} eraId @param {string} id */
export function dogesPalaceRoofColour(eraId, id) {
  return wings.has(id) ? leadColour(eraId) : undefined
}

/**
 * Paint the palace wings over an ordinary wall or roof colour.
 * @param {string} eraId @param {'wall' | 'roof'} part
 * @param {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} fallback
 * @returns {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>}
 */
export function dogesPalacePaint(eraId, part, fallback) {
  return /** @type {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} */ (['match', ['get', 'building_id'],
    dogesPalaceWingIds, part === 'wall' ? dogesPalaceStone : leadColour(eraId), fallback])
}
