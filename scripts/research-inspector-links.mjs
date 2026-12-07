// The catalogue links the map's inspector shows, rendered for every place at every date. Code assembles some
// sources at run time, such as WMS requests and pinned OpenStreetMap versions, so the text scan of src/ cannot
// see them, yet each one opens its catalogue entry.
import { editions, places } from '../src/catalog.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { earlyReview } from '../src/early-reader.js'
import { URLSearchParams } from 'node:url'
import { reviewPanel } from '../src/review-reader.js'

const catalogueLinks = html => [...html.matchAll(/href="research\/\?source=([^"]+)"/g)]
  .map(match => new URLSearchParams('source=' + match[1].replace(/&amp;/g, '&')).get('source'))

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
  return links
}
