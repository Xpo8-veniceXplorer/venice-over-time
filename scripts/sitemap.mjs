// The sitemap: the entry pages, every place and every public research note, each in both languages. The page's other
// entries, such as single sources, mostly point elsewhere, so search engines find them by link.
import { routeHref } from '../src/research/model.js'
import { alternates } from '../src/seo.js'

export const sitemapFile = 'sitemap.xml'
const xml = text => text.replace(/&/g, '&amp;').replace(/'/g, '&apos;')

/** @param {{ places: { id: string }[], notes: Record<string, any>[] }} index from scripts/research-page.mjs */
export function sitemap({ places, notes }) {
  /** @type {[import('../src/seo.js').Page, string?][]} */
  const pages = [
    [''], ['about/'], ['research/'],
    ...places.map(place => /** @type {['research/', string]} */ (['research/', routeHref({ place: place.id })])),
    ...notes.filter(note => note.rendered).map(note => /** @type {['research/', string]} */ (['research/', routeHref({ note: note.path })])),
  ]
  const urls = pages.flatMap(([page, query]) => {
    const versions = alternates(page, query)
    const links = versions.map(([lang, url]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${xml(url)}"/>`).join('')
    return versions.filter(([lang]) => lang !== 'x-default').map(([, url]) => `<url><loc>${xml(url)}</loc>${links}</url>`)
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}
