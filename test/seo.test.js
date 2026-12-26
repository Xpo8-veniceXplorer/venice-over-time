import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { placeDocuments } from '../scripts/place-pages.mjs'
import { documentPage } from '../scripts/release/pages.mjs'
import { partLimit, researchAssets } from '../scripts/research-page.mjs'
import { rowsFor } from '../scripts/rights-check.mjs'
import { sitemapFile } from '../scripts/sitemap.mjs'
import { canonicalQuery, excerpt } from '../src/research/model.js'
import { escape } from '../src/markup.js'
import { origin, seoTags } from '../src/seo.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
/** @type {[string, import('../src/seo.js').Page, string, string][]} */
const pages = [
  ['index.html', '', 'en', '/'], ['it/index.html', '', 'it', '/it/'],
  ['about/index.html', 'about/', 'en', '/about/'], ['it/about/index.html', 'about/', 'it', '/it/about/'],
  ['research/index.html', 'research/', 'en', '/research/'], ['it/research/index.html', 'research/', 'it', '/it/research/'],
  ['places/index.html', 'places/', 'en', '/places/'],
]

test('each entry page has its own title and description and names its lasting address', () => {
  const texts = []
  for (const [file, page, locale, path] of pages) {
    const html = read(file)
    assert.ok(html.includes('<!--seo-->'), file)
    const tags = seoTags(html, page, locale)
    const og = name => tags.match(new RegExp(`property="og:${name}" content="([^"]+)"`))?.[1]
    texts.push(og('title'), og('description'))
    assert.ok(og('description').length <= 170, `${file}: ${og('description').length}`)
    assert.equal(og('image'), origin + '/social-card.jpg')
    // The research page's address depends on the entry it shows, so its script adds it.
    const canonical = tags.match(/rel="canonical" href="([^"]+)"/)?.[1]
    assert.equal(canonical, page === 'research/' ? undefined : origin + path, file)
    if (page !== 'research/') assert.deepEqual([...tags.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(match => match.slice(1)),
      [['en', origin + '/' + page], ['it', origin + '/it/' + page], ['x-default', origin + '/' + page]], file)
    const data = tags.match(/<script type="application\/ld\+json">(.+)<\/script>/)?.[1]
    assert.equal(data ? JSON.parse(data).url : undefined, page ? undefined : origin + path, file)
  }
  assert.equal(new Set(texts).size, texts.length)
})

test('robots.txt, the sitemap and the host share one address', () => {
  assert.match(read('public/robots.txt'), new RegExp(`^Sitemap: ${origin}/${sitemapFile}$`, 'm'))
  assert.match(read('infra/aws/atlas.yml'), new RegExp(`Default: ${new URL(origin).hostname}\n`))
  for (const file of ['robots.txt', sitemapFile, 'social-card.jpg', 'favicon.png']) assert.equal(rowsFor(file).length, 1, file)
})

test('the sitemap lists each page once at the address the page itself names', () => {
  const assets = researchAssets()
  const index = JSON.parse(assets.get('research/directory.json'))
  const listed = [...assets.get(sitemapFile).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replace(/&apos;/g, "'").replace(/&amp;/g, '&'))
  assert.equal(new Set(listed).size, listed.length)
  const documents = placeDocuments(index)
  const built = new Set([...pages.map(page => page[3]), ...[...documents.keys()].map(file => documentPage('/' + file))])
  for (const path of built) assert.ok(listed.includes(origin + path), path)
  for (const url of listed) {
    const { pathname, search } = new URL(url)
    if (search) assert.equal(canonicalQuery(index, search), search, url)
    else assert.ok(built.has(pathname), url)
  }
  const notes = index.notes.filter(note => note.rendered)
  assert.equal(listed.length, built.size + 2 * notes.length)
  for (const note of index.notes.filter(entry => entry.public === false)) assert.ok(!listed.some(url => url.includes(encodeURIComponent(note.path))), note.path)
})

test('views of one research entry share an address, and a missing entry has none', () => {
  const index = { places: [{ id: 'arsenale' }], notes: [{ path: 'research/notes/a.md' }], datasets: [], sources: [{ url: 'https://a.org/x?y=1' }], areaEditions: [{ key: 'giudecca/1846' }] }
  for (const [search, expected] of [
    ['', ''], ['?show=2', ''],
    ['?place=arsenale&view=trail&era=1500&attr=roof', '?place=arsenale'],
    ['?tab=sources&q=rialto&source=https%3A%2F%2Fa.org%2Fx%3Fy%3D1', '?source=https%3A%2F%2Fa.org%2Fx%3Fy%3D1'],
    ['?ae=giudecca/1846', '?ae=giudecca%2F1846'],
    ['?tab=places&district=castello', '?tab=places'], ['?q=rialto', '?tab=sources'],
    ['?place=atlantis', null], ['?dataset=research/data/none.json', null],
  ]) assert.equal(canonicalQuery(index, search), expected, search)
})

test('a description is cut between words', () => {
  assert.equal(excerpt('Short.'), 'Short.')
  assert.equal(excerpt('One two, three four', 11), 'One two…')
})

test('each part of the research index is small enough for Googlebot, and together they are the index', () => {
  const assets = researchAssets()
  const parts = [...assets].filter(([path]) => path.startsWith('research/directory/')).map(([, text]) => text)
  for (const text of parts) assert.ok(Buffer.byteLength(text) <= partLimit, String(Buffer.byteLength(text)))
  /** @type {Record<string, any>} */
  const joined = {}
  for (const part of parts) for (const [key, value] of Object.entries(JSON.parse(part))) joined[key] = Array.isArray(value) ? [...joined[key] ?? [], ...value] : value
  assert.deepEqual(joined, JSON.parse(assets.get('research/directory.json')))
})

test('each place and date has its own page in both languages, with its history, sources and links that resolve', () => {
  const index = JSON.parse(researchAssets().get('research/directory.json'))
  const documents = placeDocuments(index)
  assert.equal(documents.size, 2 * (2 + index.places.length + index.editions.length))
  const heads = new Set()
  for (const [file, html] of documents) {
    const page = documentPage('/' + file)
    const locale = file.startsWith('it/') ? 'it' : 'en'
    assert.ok(html.includes(`<html lang="${locale}"`) && html.includes(`<link rel="canonical" href="${origin}${page}" />`), file)
    assert.equal(html.match(/<h1/g).length, 1, file)
    assert.doesNotMatch(html, /undefined|\[object|"~\/|<!--(?:seo|places)-->/, file)
    const [title, description] = [/<title>([^<]+)/, /name="description" content="([^"]+)"/].map(pattern => html.match(pattern)[1])
    assert.ok(description.length > 50 && description.length <= 200, file)
    for (const text of [title, description]) { assert.ok(!heads.has(text), `${file}: ${text}`); heads.add(text) }
    const trail = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]).itemListElement
    assert.equal(trail.at(-1).item, origin + page, file)
    for (const [, href] of html.slice(html.indexOf('<body')).matchAll(/<a [^>]*href="(\.[^"]*)"/g)) {
      const { pathname } = new URL(href.replaceAll('&amp;', '&'), origin + page)
      const target = pathname.slice(1) + 'index.html'
      assert.ok(documents.has(target) || pages.some(entry => entry[3] === pathname) || pathname === '/third-party-notices.txt', `${file}: ${href}`)
    }
  }
  const murano = documents.get('it/places/early-murano/index.html')
  assert.match(murano, /540 circa.*La prima sponda alle ex Conterie.*Lo scavo delle Conterie/s)
  assert.match(murano, /1000 circa.*La promessa di Michele al vescovo Valerio/s)
  assert.doesNotMatch(murano, /The Conterie excavation|Michael’s promise to Bishop Valerius/)
  assert.match(documents.get('places/early-murano/index.html'), /c\. 540.*The Conterie excavation/s)
  const ilario = index.places.find(place => place.id === 'early-sant-ilario')
  assert.equal(ilario.era, 'c840')
  assert.deepEqual(ilario.observations.filter(item => [819, 840].includes(item.year)).map(item => item.year), [819, 840])
  for (const place of index.places) for (const event of place.observations) for (const [locale, prefix] of [['en', ''], ['it', 'it/']])
    assert.ok(documents.get(`${prefix}places/${place.id}/index.html`).includes(escape(event.text[locale] ?? event.text)), place.id)
})
