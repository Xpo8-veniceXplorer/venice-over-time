import assert from 'node:assert/strict'
import test from 'node:test'
import { detailedSiteIds } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandmarkHistory, earlyLandmarksForEra } from '../src/early-landmark-history.js'

test('each early edition has one bilingual, sourced state for each original detailed landmark', () => {
  assert.equal(earlyLandmarkHistory.length, 80)
  assert.ok(Object.isFrozen(earlyLandmarkHistory))
  for (const eraId of earlyEditionIds) {
    const rows = earlyLandmarksForEra(eraId)
    assert.deepEqual(rows.map(({ siteId }) => siteId), detailedSiteIds)
    assert.ok(Object.isFrozen(rows))
    for (const { state, label, note, sources, ...identity } of rows) {
      assert.deepEqual(Object.keys(identity).sort(), ['eraId', 'siteId'])
      assert.ok(['absent', 'present', 'unresolved'].includes(state))
      assert.ok(sources.length)
      const translated = [label, note, ...sources.map(({ title }) => title)]
      for (const text of translated) {
        assert.ok(text.en.trim() && text.it.trim())
        assert.notEqual(text.en, text.it)
      }
      for (const { url } of sources) assert.equal(new URL(url).protocol, 'https:')
    }
    assert.ok(rows.every(Object.isFrozen))
  }
  assert.deepEqual(earlyLandmarksForEra('1500'), [])
  assert.deepEqual(earlyLandmarksForEra('today'), [])
})

test('dated transitions distinguish known absences from undocumented site conditions', () => {
  const earlier = earlyEditionIds.slice(0, 4)
  const stateOf = (era, siteId) => earlyLandmarksForEra(era).find(row => row.siteId === siteId).state
  for (const era of earlier) {
    assert.ok(earlyLandmarksForEra(era).every(row => row.state === 'absent'), era)
  }
  for (const siteId of ['ponte-di-rialto', 'campanile-di-san-marco', 'san-stae', 'arsenale']) {
    assert.equal(stateOf('c1200', siteId), 'present')
    assert.equal(stateOf('c1346', siteId), 'present')
  }
  // By c. 1000 the campanile shaft stands without a modelled height; there is no Rialto bridge and no Arsenale yet.
  assert.equal(stateOf('c1000', 'campanile-di-san-marco'), 'present')
  assert.match(earlyLandmarksForEra('c1000').find(row => row.siteId === 'campanile-di-san-marco').note.en, /No height is modelled/)
  for (const siteId of ['ponte-di-rialto', 'san-stae', 'ponte-delle-guglie', 'arsenale']) assert.equal(stateOf('c1000', siteId), 'absent', siteId)
  assert.equal(stateOf('c1200', 'ponte-delle-guglie'), 'absent')
  assert.equal(stateOf('c1346', 'ponte-delle-guglie'), 'present')
  for (const siteId of ['ponte-dell-accademia', 'santa-maria-della-salute', 'il-redentore']) {
    assert.ok(earlyEditionIds.every(era => stateOf(era, siteId) === 'absent'))
  }
  const rialto = era => earlyLandmarksForEra(era).find(row => row.siteId === 'ponte-di-rialto')
  assert.match(rialto('c1200').label.en, /on boats/)
  assert.match(rialto('c1346').label.en, /on piles/)
  assert.notEqual(rialto('c1200').note.it, rialto('c1346').note.it)
})
