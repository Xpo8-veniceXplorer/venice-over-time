import packet from '../public/reviews/district-audits/dorsoduro-1913-five-sites.json' with { type: 'json' }

export const dorsoduro1913Sources = packet.sources
export const dorsoduro1913EvidencePath = '/reviews/district-audits/dorsoduro-1913-five-sites.json'

export function dorsoduro1913Disposition(eraId, id) {
  if (eraId === packet.edition && Object.hasOwn(packet.sites, id)) return packet.sites[id]
}
