import castello from '../research/data/district-work/castello-1913-ordinary-review.json' with { type: 'json' }
import dorsoduro from '../research/data/district-work/dorsoduro-1997-ordinary-review.json' with { type: 'json' }
import santaCroce from '../research/data/district-work/santa-croce-1997-ordinary-review.json' with { type: 'json' }

import { dorsoduro1846Disposition, dorsoduro1846Ordinary } from './dorsoduro-1846-ordinary.js'

const packets = [dorsoduro1846Ordinary, castello, dorsoduro, santaCroce]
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
      const disposition = dorsoduro1846Disposition(packet.edition, id)
      records.set(key, { id, area: packet.area, state: disposition ? 'absent' : 'proxy',
        form: disposition?.title ?? form, note: disposition?.note ?? note, attributes,
        sourceIds: disposition ? [...new Set([...sourceIds, ...disposition.sourceIds])] : sourceIds,
        events: [], ordinaryReview: true })
    }
  }
}

export function ordinaryReviewRecord(eraId, id) {
  return records.get(eraId + '/' + id)
}

export function ordinaryReviewIds(eraId) {
  return packets.filter(packet => packet.edition === eraId)
    .flatMap(packet => Object.values(packet.profiles).flatMap(group => group.ids))
}

export function ordinaryReviewSource(eraId, id, area) {
  return packets.find(packet => packet.edition === eraId &&
    (area === undefined || packet.area === area))?.sources[id]
}

export function dorsoduroLaterPhoto(id) {
  const disposition = dorsoduro.wallDispositions[id]
  return disposition && 'laterPhoto' in disposition ? disposition.laterPhoto : undefined
}

const condulmerBuildingId = 'osm-20804300-d46b7fcfd1c8b99a'
export const condulmer1997 = {
  buildingId: condulmerBuildingId,
  edition: santaCroce.edition,
  editionIndex: santaCroce.editionIndex,
  ...santaCroce.wallDispositions[condulmerBuildingId],
}

export function ordinaryReviewDownload(eraId, area) {
  const packet = packets.find(packet => packet.edition === eraId && (area === undefined || packet.area === area))
  if (packet) return '/reviews/ordinary/' + packet.area + '-' + eraId + '.json'
}

export function ordinaryReviewAreas(eraId) {
  return packets.filter(packet => packet.edition === eraId).map(packet => packet.area)
}
