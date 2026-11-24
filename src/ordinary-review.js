import castello from '../data/district-work/castello-1913-ordinary-review.json' with { type: 'json' }
import dorsoduro from '../data/district-work/dorsoduro-1997-ordinary-review.json' with { type: 'json' }
import santaCroce from '../data/district-work/santa-croce-1997-ordinary-review.json' with { type: 'json' }

const packets = [castello, dorsoduro, santaCroce]
const records = new Map()
for (const packet of packets) {
  for (const group of Object.values(packet.profiles)) {
    const { attributes } = group
    const form = 'label' in group ? group.label : packet.label
    const note = 'note' in group ? group.note : packet.note
    const sourceIds = [...new Set(Object.values(attributes).flatMap(row => row.sourceIds))]
    for (const id of group.ids) {
      const key = packet.edition + '/' + id
      if (records.has(key)) throw new Error('Duplicate ordinary review membership: ' + key)
      records.set(key, { id, area: packet.area, state: 'proxy', form, note, attributes, sourceIds,
        events: [], ordinaryReview: true })
    }
  }
}

export function ordinaryReviewRecord(eraId, id) {
  return records.get(eraId + '/' + id)
}

export function ordinaryReviewSource(eraId, id, area) {
  return packets.find(packet => packet.edition === eraId &&
    (area === undefined || packet.area === area))?.sources[id]
}

export function ordinaryReviewDownload(eraId, area) {
  const packet = packets.find(packet => packet.edition === eraId && (area === undefined || packet.area === area))
  if (packet) return '/reviews/ordinary/' + packet.area + '-' + eraId + '.json'
}

export function ordinaryReviewAreas(eraId) {
  return packets.filter(packet => packet.edition === eraId).map(packet => packet.area)
}
