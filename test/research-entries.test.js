import assert from 'node:assert/strict'
import test from 'node:test'
import { isDeepStrictEqual } from 'node:util'
import { evidenceAttributes } from '../src/evidence-editions.js'
import { entryFile, routeHref, tabs } from '../src/research/model.js'
import { entriesFile, researchAssets } from '../scripts/research-page.mjs'
import { openResearch } from './support/research-app.js'

const assets = researchAssets()
const index = JSON.parse(assets.get('research/directory.json'))
const count = name => [...assets.keys()].filter(path => name.test(path)).length
const site = { parts: count(/^research\/directory\/\d/), entries: count(/^research\/entries\/\d/) }
const read = path => { if (!assets.has(path)) throw new Error('404 ' + path); return assets.get(path) }
const without = directory => path => { if (path.startsWith(directory)) throw new Error('offline'); return read(path) }
const place = '?place=ponte-di-rialto', list = '?tab=places', filtered = '?tab=sources&q=rialto'
const loading = '<p class="loading">Loading</p>'

const every = [
  '', ...tabs.map(tab => routeHref({ tab })), '?tab=notes&exact=1', '?place=nowhere', '?note=research/notes/none.md', '?source=https%3A%2F%2Fnowhere.org', '?source=nonsense',
  ...['note', 'dataset'].flatMap(kind => index[kind + 's'].flatMap(entry => [routeHref({ [kind]: entry.path }), routeHref({ tab: 'notes', q: 'x', show: 2, [kind]: entry.path })])),
  ...index.sources.map((entry, i) => routeHref({ source: entry.url, tab: i % 2 ? 'sources' : '' })),
  ...index.places.flatMap(({ id, forms }) => [routeHref({ place: id }), routeHref({ place: id, view: 'trail' }),
    ...forms.map((form, i) => routeHref({ place: id, view: 'trail', era: form.edition, attr: evidenceAttributes[i % evidenceAttributes.length] }))]),
]
for (const locale of ['en', 'it']) test(`every entry, every plain list and the front page look the same from their small file as from the whole index (${locale})`, async () => {
  const views = async directory => {
    const page = await openResearch({ ...site, search: every[0], locale, read: without(directory) })
    const seen = []
    for (const search of every) {
      await page.back(search)
      seen.push(page.shown())
    }
    return seen
  }
  const [small, whole] = [await views('research/directory/'), await views('research/entries/')]
  // A page is too long to compare in one assertion, which would print it all.
  every.forEach((search, i) => { for (const key of Object.keys(whole[i])) {
    const at = small[i][key] === whole[i][key] ? -1 : [...whole[i][key]].findIndex((letter, k) => letter !== small[i][key][k])
    assert.ok(small[i][key] === whole[i][key], `${search} ${key}: ${small[i][key].slice(Math.max(0, at - 80), at + 80)} | ${whole[i][key].slice(Math.max(0, at - 80), at + 80)}`)
  } })
  assert.ok(whole.every(view => view.html.includes('site-footer')))
})

test('a small file holds nothing of an entry that the whole index leaves out, so a withheld note stays out of both', () => {
  const entryId = entry => entry.path ?? entry.url ?? entry.id
  const known = new Map([...index.notes, ...index.datasets, ...index.sources, ...index.places, ...index.gaps].map(entry => [entryId(entry), entry]))
  const withheld = index.notes.filter(note => note.public === false)
  assert.ok(withheld.length)
  for (const [path, text] of assets) {
    if (!path.startsWith('research/entries/')) continue
    const { notes, datasets, sources, places, gaps, lists } = JSON.parse(text)
    const items = ['sources', 'notes', 'places', 'questions'].flatMap(name => lists?.[name].items ?? []).map(item => item.source ?? item.entry ?? item)
    for (const entry of [...notes, ...datasets, ...sources, ...places, ...items, ...gaps.filter(gap => gap.id)]) {
      const original = known.get(entryId(entry))
      for (const [key, value] of Object.entries(entry)) {
        // Positions in the lists differ from one file to the next.
        if (['at', 'sources', 'citedBy'].includes(key)) continue
        if (key === 'uses' || (lists && ['observations', 'forms'].includes(key))) assert.ok(value.length <= (original[key] ?? []).length, path + ' ' + key)
        else assert.ok(isDeepStrictEqual(value, original[key]), `${path} ${entryId(original)} ${key}`)
      }
    }
  }
  for (const note of withheld) {
    const file = JSON.parse(assets.get(entriesFile(entryFile(routeHref({ note: note.path }), site.entries))))
    const entry = file.notes.find(item => item.path === note.path)
    assert.deepEqual([entry.public, entry.rendered, entry.headings], [false, false, undefined])
  }
})

test('an entry and a plain list show before the whole index, which a search then waits for with a loading message', async () => {
  let release
  const held = new Promise(resolve => { release = resolve })
  const page = await openResearch({ ...site, search: place, read: async path => { if (path.startsWith('research/directory/')) await held; return read(path) } })
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
  await page.follow(list)
  assert.equal(page.shown().html.match(/<a class="card"/g)?.length, index.places.length)
  await page.follow(filtered)
  assert.ok(page.shown().html.includes(loading))
  // An entry's own file still opens it, and the way back needs no request.
  await page.back(place)
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
  await page.follow(filtered)
  release()
  await page.settled()
  await page.settled()
  assert.match(page.shown().html, /<a class="result"/)
})

test('a reader who moves on during a wait gets the page asked for last', async () => {
  let release
  const held = new Promise(resolve => { release = resolve })
  const slow = 'research/entries/' + entryFile('?place=arsenale', site.entries) + '.json'
  const page = await openResearch({ ...site, search: place, read: async path => {
    if (path.startsWith('research/directory/')) throw new Error('offline')
    if (path === slow) await held
    return read(path)
  } })
  await page.follow('?place=arsenale')
  assert.ok(page.shown().html.includes(loading))
  await page.back(place)
  release()
  await page.settled()
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
})

test('a filter takes the focus back after a wait, unless the reader has gone to the search box', async () => {
  for (const [during, focused] of [[() => {}, 'era'], [input => input.focus(), 'q']]) {
    let release
    const held = new Promise(resolve => { release = resolve })
    const page = await openResearch({ ...site, search: list, read: async path => { if (path.startsWith('research/directory/')) await held; return read(path) } })
    assert.equal(await page.filter('era', '1500', input => { during(input); release() }), focused)
  }
})

test('a small file that never answers gives way to the whole index', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const page = await openResearch({ ...site, search: place, read: path => path.startsWith('research/entries/') ? new Promise(() => {}) : read(path) })
  assert.ok(page.shown().html.includes(loading))
  t.mock.timers.tick(4000)
  await page.settled()
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
})

test('a small file that arrives after the whole index has failed still opens', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let release
  const held = new Promise(resolve => { release = resolve })
  const page = await openResearch({ ...site, search: place, read: async path => {
    if (path.startsWith('research/directory/')) throw new Error('offline')
    await held
    return read(path)
  } })
  t.mock.timers.tick(4000)
  await page.settled()
  release()
  await page.settled()
  await page.settled()
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
})

test('a failed request falls back to the whole index, or leaves the entry readable and is tried again', async () => {
  let online = false
  const page = await openResearch({ ...site, search: place, read: path => online ? read(path) : without('research/directory/')(path) })
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
  await page.follow(filtered)
  assert.match(page.shown().html, /could not load/)
  await page.back(place)
  assert.match(page.shown().html, /<h1 class="title">Ponte di Rialto/)
  online = true
  await page.follow(filtered)
  await page.settled()
  assert.match(page.shown().html, /<a class="result"/)

  const fallback = await openResearch({ ...site, search: place, read: without('research/entries/') })
  await fallback.settled()
  assert.match(fallback.shown().html, /<h1 class="title">Ponte di Rialto/)
})
