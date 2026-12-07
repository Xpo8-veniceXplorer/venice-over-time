import packet from '../research/data/district-work/cannaregio-today-capuzzine.json' with { type: 'json' }

const records = new Map(packet.features.map(({ properties }) => [properties.id, properties]))
export const cannaregioTodayFeatureIds = [...records.keys()]
export const cannaregioTodaySources = packet.sources
/** Surveyed walls whose record infers the façade from the building type, so they draw the type façade. */
export const cannaregioTypeFacadeIds = new Set(packet.features.filter(({ properties }) => properties.facadeType)
  .map(({ properties }) => properties.id))

export function cannaregioTodayEvidence(id) {
  const record = records.get(id)
  if (!record) return undefined
  const { label: form, note, attributes, sourceIds } = record
  return { id, area: 'cannaregio', state: 'present', form, note, attributes, sourceIds, events: [] }
}
