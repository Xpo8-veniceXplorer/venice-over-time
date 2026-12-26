// What search engines and link previews read in each page's head, and the public addresses it names. vite.config.js
// writes these tags into the entry pages, scripts/sitemap.mjs lists the addresses, and the research page renews its
// own as the reader moves between entries.
import { escape as h } from './markup.js'

// Each release also keeps pinned copies of its pages (scripts/release/), and the tags in every copy name the page's one
// public address.
export const origin = 'https://venicethroughtime.venicexplorer.com'

/** @typedef {'' | 'research/' | 'about/'} Page */

/** The public address of a page. @param {Page} page @param {string} locale */
export const pageURL = (page, locale, query = '') => origin + (locale === 'it' ? '/it/' : '/') + page + query

/** The same page in each language, and the one for readers of neither. @param {Page} page */
export const alternates = (page, query = '') => [
  ['en', pageURL(page, 'en', query)], ['it', pageURL(page, 'it', query)], ['x-default', pageURL(page, 'en', query)],
]

/** @param {Page} page @param {string} locale */
export const addressTags = (page, locale, query = '') => [
  `<link rel="canonical" href="${h(pageURL(page, locale, query))}" />`,
  ...alternates(page, query).map(([lang, url]) => `<link rel="alternate" hreflang="${lang}" href="${h(url)}" />`),
].join('\n    ')

const site = { en: 'Venice Over Time', it: 'Venezia nel tempo' }
const cardAlt = {
  en: 'Venice from above in Jacopo de’ Barbari’s woodcut of 1500',
  it: 'Venezia dall’alto nella xilografia di Jacopo de’ Barbari del 1500',
}

/** The entry page's own title and description, already escaped. @param {string} html */
function written(html) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1]
  if (!title || !description) throw new Error('An entry page needs a title and a description')
  return { title, description }
}

/** The tags for an entry page. @param {string} html @param {Page} page @param {string} locale */
export function seoTags(html, page, locale) {
  const { title, description } = written(html)
  const other = locale === 'it' ? 'en' : 'it'
  const territory = { en: 'en_GB', it: 'it_IT' }
  const og = {
    type: 'website', site_name: site[locale], title, description,
    locale: territory[locale], 'locale:alternate': territory[other],
    image: origin + '/social-card.jpg', 'image:width': 1200, 'image:height': 630, 'image:alt': cardAlt[locale],
  }
  const tags = Object.entries(og).map(([name, value]) => `<meta property="og:${name}" content="${value}" />`)
  tags.push('<meta name="twitter:card" content="summary_large_image" />')
  // One research document serves every entry, so src/research/app.js adds the address of the one it shows. A fixed
  // address here would tell search engines that they are all the front page.
  if (page !== 'research/') tags.unshift(addressTags(page, locale), `<meta property="og:url" content="${pageURL(page, locale)}" />`)
  if (!page) {
    const website = {
      '@context': 'https://schema.org', '@type': 'WebSite', name: site[locale], alternateName: site[other],
      url: pageURL('', locale), inLanguage: locale,
      publisher: { '@type': 'Organization', name: 'VeniceXplorer', url: 'https://venicexplorer.com/' },
    }
    tags.push(`<script type="application/ld+json">${JSON.stringify(website)}</script>`)
  }
  return tags.join('\n    ')
}
