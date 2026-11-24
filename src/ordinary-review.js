import castello from '../data/district-work/castello-1913-ordinary-review.json' with { type: 'json' }
import dorsoduro from '../data/district-work/dorsoduro-1997-ordinary-review.json' with { type: 'json' }

const reviews = Object.fromEntries([castello, dorsoduro].map(packet => [packet.edition, {
  packet,
  byId: new Map(Object.values(packet.profiles).flatMap(group => group.ids.map(id => [id, group.attributes]))),
}]))

export function ordinaryReviewRecord(eraId, id) {
  const review = reviews[eraId]
  const attributes = review?.byId.get(id)
  if (!attributes) return undefined
  const { area, label: form, note } = review.packet
  const sourceIds = [...new Set(Object.values(attributes).flatMap(row => row.sourceIds))]
  return { id, area, state: 'proxy', form, note, attributes, sourceIds, events: [], ordinaryReview: true }
}

export function ordinaryReviewSource(eraId, id) {
  return reviews[eraId]?.packet.sources[id]
}

export function ordinaryReviewDownload(eraId) {
  const review = reviews[eraId]
  if (review) return '/reviews/ordinary/' + review.packet.area + '-' + eraId + '.json'
}
