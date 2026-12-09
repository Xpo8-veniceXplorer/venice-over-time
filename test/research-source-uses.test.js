import assert from 'node:assert/strict'
import test from 'node:test'
import { buildIndex } from '../scripts/research-page.mjs'
import { filterSources, parseRoute } from '../src/research/model.js'

const index = buildIndex()
const search = (q, district, era) => filterSources(index, { ...parseRoute(''), q, district, era }).map(({ source }) => source)

test('the Mendicanti plate is discoverable from the 1913 record on either bank', () => {
  const [plate] = search('IF56348', 'cannaregio', '1913')
  assert.ok(plate)
  assert.deepEqual(search('IF56348', 'castello', '1913'), [plate])
  assert.deepEqual(search('IF56348', 'cannaregio', '1846'), [])
  assert.ok(plate.citedBy.some(ref => ref.startsWith('d')))
  assert.deepEqual(plate.uses.map(use => use.feature).sort(), ['cannaregio-mendicanti-house-1913', 'castello-rio-mendicanti-zanipolo-1913'])
  const house = plate.uses.find(use => use.area === 'cannaregio')
  assert.match(house.locator.en, /A 4 021/)
  assert.deepEqual(house.findings.map(item => [item.label.en, item.grade]), [['Date', 'B'], ['Visible form and appearance', 'B']])
  assert.match(house.findings[1].note.en, /arched water door.*crops the upper façade and roof/)
  assert.ok(search('tinte indicative IF56348', 'cannaregio', '1913').includes(plate))
  assert.deepEqual(search('tinte indicative IF56348', 'castello', '1913'), [])
  const repeatView = index.sources.find(s => s.url.endsWith('Rio-dei-Mendicanti/DSC_0577.jpg'))
  assert.deepEqual(repeatView.uses.find(use => use.feature === house.feature).findings, [])
})

test('a later painting is discoverable for a held 1500 façade without attributing that façade to the painting', () => {
  const [painting] = search('Streit.3', 'cannaregio', '1500')
  assert.ok(painting)
  assert.equal(painting.date, 'c. 1758–59')
  assert.ok(painting.uses.some(use => use.feature.startsWith('cannaregio-santa-sofia-1500-') && !use.findings.length))
})

test('a landmark source carries the specifically attributed observation and its locator', () => {
  const sources = search('P511', 'san-polo', 'c1729')
  const findings = sources.flatMap(s => s.uses?.filter(use => use.feature === 'ponte-di-rialto' && use.editions.includes('c1729')) ?? [])
  assert.ok(findings.some(use => use.locator === 'P511' && use.findings.some(item => item.attribute === 'appearance' && item.grade === 'B' && item.note.it)))
})

test('a restricted archive reference exposes neither its card locator nor a reading from the sheet', () => {
  const uses = index.sources.filter(s => s.rights === 'restricted').flatMap(s => s.uses ?? [])
  assert.ok(uses.length)
  assert.ok(uses.every(use => !use.locator && !use.findings.length))
})
