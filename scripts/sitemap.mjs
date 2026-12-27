// The sitemap: the entry pages, every place, map date and public research note, each in both languages. The page's other
// entries, such as single sources, mostly point elsewhere, so search engines find them by link.
import { execFileSync } from 'node:child_process'
import { notePage } from '../src/research/model.js'
import { alternates } from '../src/seo.js'

export const sitemapFile = 'sitemap.xml'

/**
 * The day each research note last changed, by path. Search engines trust these dates only while they are right, and a
 * shallow clone gives every file its latest commit's date, so it gives none.
 * @param {string} root @returns {Map<string, string>}
 */
export function noteDates(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const dates = new Map()
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') return dates
    let day = ''
    for (const line of git('-c', 'core.quotePath=false', 'log', '--format=@%cs', '--name-only', '--relative', '--', 'research/notes').split('\n')) {
      if (line.startsWith('@')) day = line.slice(1)
      else if (line && !dates.has(line)) dates.set(line, day)
    }
  } catch { /* A copy of the files without their history has no dates to give. */ }
  return dates
}

/**
 * @param {{ places: { id: string }[], editions: { id: string }[], notes: Record<string, any>[] }} index from scripts/research-page.mjs
 * @param {Map<string, string>} changed the day each note last changed
 */
export function sitemap({ places, editions: dates, notes }, changed = new Map()) {
  /** @type {[import('../src/seo.js').Page, string?][]} */
  const pages = [
    [''], ['about/'], ['research/'], ['places/'], ['dates/'], ['notes/'],
    ...places.map(({ id }) => /** @type {[string]} */ ([`places/${id}/`])), ...dates.map(({ id }) => /** @type {[string]} */ ([`dates/${id}/`])),
    ...notes.filter(note => note.rendered).map(note => /** @type {[string, string?]} */ ([notePage(note.path), changed.get(note.path)])),
  ]
  const urls = pages.flatMap(([page, day]) => {
    const versions = alternates(page)
    const lastmod = day ? `<lastmod>${day}</lastmod>` : ''
    const links = versions.map(([lang, url]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${url}"/>`).join('')
    return versions.filter(([lang]) => lang !== 'x-default').map(([, url]) => `<url><loc>${url}</loc>${lastmod}${links}</url>`)
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}
