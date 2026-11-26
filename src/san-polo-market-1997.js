import packet from '../data/district-work/san-polo-market-1997.json' with { type: 'json' }

export const sanPoloMarket1997 = packet

export function marketRoof1997(edition, id) {
  if (edition === packet.edition && Object.hasOwn(packet.markets, id)) return packet.markets[id]
}
