import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { researchAssets } from '../scripts/research-page.mjs'
import { rowsFor } from '../scripts/rights-check.mjs'
import { sitemapFile } from '../scripts/sitemap.mjs'
import { canonicalQuery, excerpt } from '../src/research/model.js'
import { origin, seoTags } from '../src/seo.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
/** @type {[string, import('../src/seo.js').Page, string, string][]} */
const pages = [
  ['index.html', '', 'en', '/'], ['it/index.html', '', 'it', '/it/'],
  ['about/index.html', 'about/', 'en', '/about/'], ['it/about/index.html', 'about/', 'it', '/it/about/'],
  ['research/index.html', 'research/', 'en', '/research/'], ['it/research/index.html', 'research/', 'it', '/it/research/'],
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
  for (const file of ['robots.txt', sitemapFile, 'social-card.jpg']) assert.equal(rowsFor(file).length, 1, file)
})

test('the sitemap lists each page once at the address the page itself names', () => {
  const assets = researchAssets()
  const index = JSON.parse(assets.get('research/directory.json'))
  const listed = [...assets.get(sitemapFile).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replace(/&apos;/g, "'").replace(/&amp;/g, '&'))
  assert.equal(new Set(listed).size, listed.length)
  for (const [, , , path] of pages) assert.ok(listed.includes(origin + path), path)
  for (const url of listed) {
    const { pathname, search } = new URL(url)
    if (search) assert.equal(canonicalQuery(index, search), search, url)
    else assert.ok(pages.some(page => page[3] === pathname), url)
  }
  const notes = index.notes.filter(note => note.rendered)
  assert.equal(listed.length, pages.length + 2 * (index.places.length + notes.length))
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
