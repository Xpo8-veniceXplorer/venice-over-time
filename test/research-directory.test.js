import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions } from '../src/catalog.js'
import {
  areaEditions, checkCompleteness, checkEntries, citations, cleanLink, editionIds, extractLinks, readDirectory, researchFiles,
} from '../scripts/research-directory.mjs'
import { inspectorLinks } from '../scripts/research-inspector-links.mjs'

const note = {
  path: 'research/notes/districts/giudecca.md',
  title: { en: 'Giudecca period GIS candidates', it: 'Candidati GIS della Giudecca' },
  summary: { en: 'Waterfront and reclamation traces.', it: 'Tracce del fronte d’acqua e delle bonifiche.' },
  editions: ['1500', '1846'], areas: ['giudecca'], places: ['redentore'], licence: 'CC-BY-4.0',
}
const source = {
  url: 'https://www.loc.gov/item/2006629148/', title: 'Iconografica rappresentatione della inclita città di Venezia',
  creator: 'Lodovico Ughi', date: 'c. 1729', holder: 'Library of Congress', type: 'map', rights: 'holder',
  note: { en: 'The plan registered for c. 1729.', it: 'La pianta registrata per il 1729 circa.' }, file: 'sources/libraries.json',
}
const gap = {
  id: 'giudecca-1839-plans', areaEditions: ['giudecca/1846'], status: 'source', notes: [note.path],
  text: { en: 'The 1839 and 1840 plans are unidentified.', it: 'Le piante del 1839 e del 1840 non sono identificate.' },
  settle: { en: 'Identify both sheets.', it: 'Identificare i due fogli.' },
}
const context = { areaEditionKeys: ['giudecca/1846', 'giudecca/1500'], placeIds: ['redentore'] }

test('the directory names the atlas editions in timeline order', () => {
  assert.deepEqual(editionIds, editions('en').map(era => era.id))
})

test('links lose trailing prose punctuation and unmatched brackets but keep their own', () => {
  assert.equal(cleanLink('https://example.org/a.'), 'https://example.org/a')
  assert.equal(cleanLink('https://it.wikipedia.org/wiki/Ponte_(Venezia))'), 'https://it.wikipedia.org/wiki/Ponte_(Venezia)')
  assert.equal(cleanLink('https://example.org/q?a=1&amp;b=2'), 'https://example.org/q?a=1&b=2')
  assert.deepEqual(extractLinks('See [Ughi](https://www.loc.gov/item/2006629148/) and https://doi.org/10.1/x, then <https://a.org/b>.'),
    ['https://www.loc.gov/item/2006629148/', 'https://doi.org/10.1/x', 'https://a.org/b'])
})

test('links that are not citations are not catalogued', () => {
  assert.deepEqual(extractLinks('`https://iiif.example.org/${id}/full` http://www.w3.org/2000/svg http://127.0.0.1:4188 https://ok.org'), ['https://ok.org'])
  assert.deepEqual(extractLinks('"https://a.org/x" "https://a.org/x"'), ['https://a.org/x'])
  assert.deepEqual(extractLinks("const href = 'https://www.openstreetmap.org/way/' + id, other = \"https://b.org/\"", { code: true }), ['https://b.org/'])
})

test('an apostrophe belongs to the link except where code quotes it', () => {
  assert.deepEqual(extractLinks("[Pietra](https://it.wikipedia.org/wiki/Pietra_d'Istria) and 'https://q.org/'"),
    ["https://it.wikipedia.org/wiki/Pietra_d'Istria", 'https://q.org/'])
  assert.deepEqual(extractLinks("source: 'https://it.wikipedia.org/wiki/Pietra_d', note", { code: true }), ['https://it.wikipedia.org/wiki/Pietra_d'])
})

test('a CSV field ends its link but a comma inside prose or a query does not', () => {
  const row = 'zattere,https://www.openstreetmap.org/way/171137028/history/12,0.9489,127160w,Bare\nASVE_MA_1,https://a.org/rec,https://b.org/manifest\n'
  assert.deepEqual(extractLinks(row, { csv: true }),
    ['https://www.openstreetmap.org/way/171137028/history/12', 'https://a.org/rec', 'https://b.org/manifest'])
  assert.deepEqual(extractLinks('https://wms.org/ogc?bbox=12.3,45.4,12.4,45.5&width=10, then'), ['https://wms.org/ogc?bbox=12.3,45.4,12.4,45.5&width=10'])
})

test('a complete entry set passes its field checks', () => {
  assert.deepEqual(checkEntries({ notes: [note], datasets: [], sources: [source], gaps: [gap] }, context), [])
})

test('a file and a source published with the holder’s permission pass without being withheld', () => {
  const directory = { notes: [{ ...note, licence: 'permission' }], datasets: [], sources: [{ ...source, rights: 'permission' }], gaps: [] }
  assert.deepEqual(checkEntries(directory, context), [])
})

test('unranked research can cite a registered source', () => {
  const work = { checked: '2026-12-11', result: gap.text, next: gap.settle, sources: [source.url] }
  const directory = { notes: [note], datasets: [], sources: [source], gaps: [{ ...gap, work }] }
  assert.deepEqual(checkEntries(directory, context), [])
  work.sources = ['https://example.org/unregistered']
  assert.ok(checkEntries(directory, context).some(problem => problem.includes('work sources')))
})

test('field checks name each bad entry', () => {
  const problems = checkEntries({
    notes: [{ ...note, title: { en: 'Only English' }, editions: ['1800'], licence: 'restricted' }, note],
    datasets: [],
    sources: [{ ...source, type: 'scroll', rights: 'maybe', note: { en: 'x', it: '' } }],
    gaps: [{ ...gap, id: 'Bad Id', status: 'later', areaEditions: ['giudecca/1800'], notes: ['research/notes/x.md'] }],
  }, context)
  for (const expected of ['title needs en and it', 'unknown edition 1800', 'restricted file needs public: false', 'listed twice',
    'type must be one of', 'rights must be one of', 'note needs en and it', 'id must be a lower-case slug',
    'status must be one of', 'unknown area–edition giudecca/1800', 'no note entry for research/notes/x.md'])
    assert.ok(problems.some(problem => problem.includes(expected)), expected + ' in ' + problems.join('\n'))
})

test('completeness names missing and stale entries in both directions', () => {
  const files = { notes: [note.path, 'research/notes/city/new.md'], datasets: ['research/data/places.json'] }
  const cited = new Map([[source.url, ['src/a.js']], ['https://new.org/', ['src/b.js']]])
  const stale = { ...source, url: 'https://gone.org/' }
  assert.deepEqual(checkCompleteness({ notes: [note], datasets: [], sources: [source, stale], gaps: [] }, { files, cited }), [
    'note has no entry: research/notes/city/new.md',
    'dataset has no entry: research/data/places.json',
    'source has no entry: https://new.org/',
    'source entry matches nothing: https://gone.org/',
  ])
})

test('the directory lists every research note, data file and cited link, and each entry is complete', () => {
  // Includes every source the map's inspector links to, since code assembles some of their URLs at run time.
  const directory = readDirectory()
  const problems = [
    ...checkEntries(directory, { areaEditionKeys: areaEditions(), placeIds: allPlaces.map(place => place.id) }),
    ...checkCompleteness(directory, { files: researchFiles(), cited: citations(undefined, undefined, inspectorLinks()) }),
  ]
  assert.deepEqual(problems, [], 'Add or correct the entries in research/directory/ (see AGENTS.md):\n' + problems.slice(0, 20).join('\n'))
})
