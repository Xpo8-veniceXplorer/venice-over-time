import assert from 'node:assert/strict'
import test from 'node:test'
import packet1160 from '../research/data/early-1160.json' with { type: 'json' }
import { detailedSiteIds } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandmarkHistory, earlyLandmarksForEra } from '../src/early-landmark-history.js'

test('each early edition has one bilingual, sourced state for each original detailed landmark', () => {
  assert.equal(earlyLandmarkHistory.length, 88)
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
  // By c. 1000 the campanile is begun, with no modelled height; there is no Rialto bridge and no Arsenale yet.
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

test('the campanile notes keep the shaft’s disputed date and the records between 991 and 1148', () => {
  const charter = packet1160.anchors.find(anchor => anchor.id === 'campanile-charter-1152')
  assert.deepEqual([charter.earliest, charter.latest, charter.grade], [1152, 1152, 'B'])
  assert.match(charter.primaryRecord, /January 1151 more veneto, indiction XV/)
  assert.ok(charter.sourceIds.includes('monticolo-basilio'))
  const row = era => earlyLandmarksForEra(era).find(({ siteId }) => siteId === 'campanile-di-san-marco')
  const cites = (era, part) => row(era).sources.some(({ url }) => url.includes(part))
  for (const era of ['c1000', 'c1050', 'c1100', 'c1120']) {
    for (const language of ['en', 'it']) {
      assert.match(row(era).note[language], /Procuratoria.*939–991/s, `${era} ${language}`)
      assert.match(row(era).note[language], /Dorigo.*1152/s, `${era} ${language}`)
      assert.doesNotMatch(row(era).note[language], /no source mentions|nessuna fonte nomina|still the shaft|ancora la canna/i)
    }
    assert.ok(cites(era, 'basilicasanmarco.it') && cites(era, 'treccani.it'), era)
  }
  for (const language of ['en', 'it']) {
    assert.match(row('c1000').note[language], /910–912/)
    assert.match(row('c1100').note[language], /Selvo.*1070/s)
    // The charter's January 1151 is more veneto (15th indiction), so 1152; its 2,000 lire came from the Opera and carry no date.
    assert.match(row('c1120').note[language], /1133 \(Levi\).*1134 \(Cadorin\).*(?:probably|probabilmente).*1152/s)
    assert.doesNotMatch(row('c1120').note[language], /so it was still unfinished|quindi ancora incompiuto/)
    assert.match(row('c1160').note[language], /(?:January|gennaio) 1152 \(1151 .*(?:2,000|2\.000) lire.*(?:building fund|fondi dell’Opera).*1133.*(?:probably|probabilmente).*1156–1172.*1178/s)
    assert.doesNotMatch(row('c1160').note[language], /(?:January|gennaio) 1151/)
  }
  for (const era of ['c1050', 'c1120', 'c1160']) assert.ok(cites(era, 'icampanilidivene00levi'), era)
  assert.ok(cites('c1100', 'gri_33125014620641/page/n45') && ['c1120', 'c1160'].every(era => cites(era, 'p4arerumitalicarums22card/page/n251') && cites(era, 'pareridixvarchi00cadogoog/page/n132')))
})
