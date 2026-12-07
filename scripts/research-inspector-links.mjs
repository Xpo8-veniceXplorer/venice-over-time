// The catalogue links the map's inspector shows, rendered for every place at every date and every sampled feature
// and ordinary building in public/reviews/building-draws.json. Code assembles some
// sources at run time, such as WMS requests and pinned OpenStreetMap versions, so the text scan of src/ cannot
// see them, yet each one opens its catalogue entry.
import { editions, places } from '../src/catalog.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { earlyReview } from '../src/early-reader.js'
import { URLSearchParams } from 'node:url'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import draws from '../public/reviews/building-draws.json' with { type: 'json' }

const catalogueLinks = html => [...html.matchAll(/href="research\/\?source=([^"]+)"/g)]
  .map(match => new URLSearchParams('source=' + match[1].replace(/&amp;/g, '&')).get('source'))

const surfaces = [{}, { tier: 'wall', base: 0, height: 10, wall_height: 10 }, { tier: 'roof' }, { tier: 'ridge' }]

/** @returns {Map<string, string[]>} each linked source with the module that renders the link */
export function inspectorLinks() {
  const links = new Map()
  const add = (html, file) => {
    for (const url of catalogueLinks(html)) if (!links.has(url)) links.set(url, [file])
  }
  for (const era of editions('en')) {
    if (evidenceEditionIds.includes(era.id)) for (const place of places) add(reviewPanel(era, place, places, '', 'en'), 'src/review-reader.js')
    else add(earlyReview(era, { water: 'working', reading: 'forlati', inspection: '' }, 'en'), 'src/early-reader.js')
  }
  for (const packet of draws.packets) {
    for (const id of packet.mandatory) add(featureCard(packet.eraId, id, 'en'), 'src/review-reader.js')
    // A sampled building opens as a wall, a roof or a ridge, and some cards show their evidence only on one of them.
    for (const [id] of packet.ordinary) for (const part of surfaces)
      add(featureCard(packet.eraId, 'ordinary-building', 'en', { building_id: id, id, ...part }), 'src/review-reader.js')
  }
  return links
}
