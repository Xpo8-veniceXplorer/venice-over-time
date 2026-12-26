import assert from 'node:assert/strict'
import test from 'node:test'
import packet1160 from '../research/data/early-1160.json' with { type: 'json' }
import sites1160 from '../research/data/early-c1160-sites.json' with { type: 'json' }
import { allPlaces } from '../src/catalog.js'
import { detailedSiteIds } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandmarkHistory, earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyLandscape } from '../src/early-landscape.js'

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
  for (const siteId of ['campanile-di-san-marco', 'san-stae', 'arsenale']) {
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
})

test('the Rialto rows record an absent bridge without denying the crossing, until the timber bridge of c. 1346', () => {
  const row = era => earlyLandmarksForEra(era).find(({ siteId }) => siteId === 'ponte-di-rialto')
  for (const era of earlyEditionIds) {
    assert.equal(row(era).state, era === 'c1346' ? 'present' : 'absent', era)
    // Dandolo, Agazzi, Malgarotto and Dorigo are each linked directly.
    for (const part of ['rerumitalicarums121card/page/313', '978-88-6969-670-1-ch-02', 'conoscerevenezia.it/?p=22584', 'le-espressioni-d-arte-gli-edifici']) {
      assert.ok(row(era).sources.some(({ url }) => url.includes(part)), `${era} ${part}`)
    }
  }
  for (const era of ['421', 'c540', 'c700', 'c840']) {
    assert.match(row(era).note.en, /do not describe how people crossed/, era)
    assert.match(row(era).note.it, /non descrivono come lo si attraversasse/, era)
  }
  for (const era of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
    assert.match(row(era).note.en, /No bridge is recorded.*people did cross.*paid boatmen.*1264–1265.*draws no ferry/s, era)
    assert.match(row(era).note.it, /non è attestato alcun ponte.*si attraversava.*pagavano i barcaioli.*1264–1265.*non disegna il traghetto/s, era)
  }
  assert.match(row('c1200').label.en, /Paid crossing.*no bridge by default/)
  assert.match(row('c1200').label.it, /a pagamento.*nessun ponte per impostazione/)
  assert.match(row('c1200').note.en, /bridge is absent but the crossing is not.*quartarolo.*1264–1265.*neither a bridge nor a ferry.*optional reading.*bridge on boats.*contested.*1173.*1180/s)
  assert.match(row('c1200').note.it, /manca il ponte ma non l’attraversamento.*quartarolo.*1264–1265.*né un ponte né un traghetto.*lettura facoltativa.*ponte schematico su barche.*discussa.*1173.*1180/s)
  assert.match(row('c1346').label.en, /Timber bridge on piles/)
  assert.match(row('c1346').label.it, /Ponte di legno su pali/)
  assert.ok(row('c1346').sources.some(({ url }) => url.includes('icapitolaridelle01veni/page/313/')))
  assert.match(row('c1346').note.en, /1264–1265.*before 1264.*1255.*1310.*raised the bridge/s)
  assert.match(row('c1346').note.it, /1264–1265.*prima del 1264.*1255.*1310.*alzarono il ponte/s)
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

test('the San Stae notes before 1127 match the terrain at the place pin and the church at each water level', () => {
  const row = era => earlyLandmarksForEra(era).find(({ siteId }) => siteId === 'san-stae')
  const inside = ({ type, coordinates }, [x, y]) => (type === 'MultiPolygon' ? coordinates : [coordinates]).flat().reduce((hit, ring) => {
    let crossing = hit
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) crossing = !crossing
    }
    return crossing
  }, false)
  const pin = allPlaces.find(({ id }) => id === 'san-stae').coordinate
  const corners = sites1160.features.find(({ properties }) => properties.id === 'san-stae-early-church').geometry.coordinates[0].slice(1)
  const church = [0, 1].map(axis => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length)
  const everyLevel = [/as mudflat at every water level/, /come velma a ogni livello d(?:’|ell’)acqua/]
  const expected = {
    '421': [['mudflat', 'mudflat', 'mudflat'], ...everyLevel],
    c540: [['marsh', 'mudflat', 'mudflat'], /as marsh at low water and mudflat at working and high water/, /come barena con acqua bassa e velma con acqua di riferimento e alta/],
    c700: [['marsh', 'marsh', 'mudflat'], /as marsh at low and working water and mudflat at high water/, /come barena con acqua bassa e di riferimento e velma con acqua alta/],
    c840: [['mudflat', 'mudflat', 'mudflat'], ...everyLevel],
    c1000: [['mudflat', 'mudflat', 'mudflat'], ...everyLevel],
    c1050: [['mudflat', 'mudflat', 'mudflat'], ...everyLevel],
    c1100: [['mudflat', 'mudflat', 'channel'], /as mudflat at low and working water and open water at high water/, /come velma con acqua bassa e di riferimento e acqua aperta con acqua alta/],
    c1120: [['marsh', 'mudflat', 'channel'], /as marsh at low water, mudflat at working water and open water at high water/, /come barena con acqua bassa, velma con acqua di riferimento e acqua aperta con acqua alta/],
  }
  for (const [era, [classes, en, it]] of Object.entries(expected)) {
    for (const [i, water] of ['low', 'working', 'high'].entries()) {
      const { features } = earlyLandscape(era, water)
      for (const point of [pin, church]) {
        const cells = features.filter(({ geometry }) => inside(geometry, point))
        assert.deepEqual(cells.map(({ properties }) => [properties.zone, properties.classification]), [['rivoalto-flats', classes[i]]], `${era} ${water}`)
      }
    }
    assert.match(row(era).note.en, /on the Rivoalto tidal flats/, era)
    assert.match(row(era).note.it, /sulle piane di marea di Rivoalto/, era)
    assert.match(row(era).note.en, en, era)
    assert.match(row(era).note.it, it, era)
  }
})

test('the c. 1160 San Stae note takes the place from the 1808 parcel and the axis from the church before 1678', () => {
  const { note, sources } = earlyLandmarksForEra('c1160').find(({ siteId }) => siteId === 'san-stae')
  assert.match(note.en, /located by its 1808 parcel.*rebuilt from 1678.*turned 90°.*west-north-west to east-south-east.*inference/s)
  assert.match(note.it, /localizzato dalla particella del 1808.*ricostruita dal 1678.*ruotata di 90°.*ovest-nord-ovest a est-sud-est.*inferenza/s)
  assert.ok(sources.some(({ url }) => url.includes('chorusvenezia.org/visita/facciata-4')))
})
