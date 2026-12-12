import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  coverageFor, coverageRows, detailedSiteIds, evidenceAttributes, evidenceEditionIds,
  evidenceGrade, evidenceSources, featureEvidence, revisionIds,
} from '../src/city-evidence.js'
import { featureCard, santaCroce1913SampleCard, santaCroce1913SamplePath } from '../src/review-reader.js'
import { reconstructionNotes } from '../src/reconstruction-notes.js'
import { auditPlan, auditResult, mandatoryAuditIds, sheetResiduals } from '../scripts/evidence-audit.mjs'
import { escape as h } from '../src/template.js'
import { islandAreas } from '../src/island-evidence.js'
import { editionAtSlot, editionSlot } from '../src/evidence-editions.js'

test('evidence inventory names 108 distinct area–editions and documents pending review', () => {
  // 63 city area–editions and 45 for the five island areas, c. 1600 included.
  assert.equal(coverageRows.length, 108)
  assert.equal(new Set(coverageRows.map((row) => `${row.areaId}/${row.eraId}`)).size, 108)
  assert.match(coverageFor('1846', 'San Marco').extent.en, /San Giorgio Maggiore/)
  assert.match(coverageFor('1997', 'giudecca').extent.it, /Sacca Fisola/)
  for (const row of coverageRows) {
    assert.ok(row.gaps.every(({ en, it }) => en && it && en !== it))
    for (const id of [...row.sourceIds, ...row.candidateSourceIds]) assert.ok(evidenceSources[id], id)
    for (const review of Object.values(row.review)) {
      if (review.status === 'pending') assert.equal(review.record, null)
      else assert.ok(review.reviewer && review.date && review.record)
    }
  }
})

test('the c. 1729 Fabbriche Nuove model is included in the San Polo audit draw', () => {
  const id = 'san-polo-c1729-fabbriche-bank-range'
  const { packets } = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url), 'utf8'))
  for (const era of evidenceEditionIds) {
    // The Fabbriche Nuove of 1554–1556 stand in c. 1600 too.
    const visible = era === 'c1600' || era === 'c1729'
    assert.equal(Boolean(featureEvidence(era, id)), visible)
    assert.equal(coverageFor(era, 'san-polo').featureIds.includes(id), visible)
    // c. 1600 takes its draws when its review is prepared.
    if (era !== 'c1600') assert.equal(packets.find(row => row.area === 'san-polo' && row.eraId === era).mandatory.includes(id), visible)
    assert.equal(mandatoryAuditIds(era, 'san-polo').includes(id), visible)
  }
})

test('the c. 1729 Fabbriche Nuove card distinguishes its placement from the pictured Vecchie', () => {
  const id = 'san-polo-c1729-fabbriche-bank-range'
  const { attributes, sourceIds } = featureEvidence('c1729', id)
  assert.deepEqual(attributes.position.sourceIds, ['sp1729-ughi', 'sp1729-epfl', 'sp1729-osm-fabbriche'])
  assert.equal(attributes.position.grade, 'C')
  assert.equal(attributes.date.grade, 'B')
  assert.deepEqual(attributes.date.sourceIds, ['sp1729-ughi', 'sp1729-canaletto-look-north'])
  assert.ok(sourceIds.includes('sp1729-canaletto-north'))
  // The range survives: CTRN gives its eaves, and Canaletto's view of about 1725 shows its arcade, storeys and roof.
  for (const attribute of ['height', 'roof', 'appearance']) {
    assert.equal(attributes[attribute].grade, 'C')
    assert.ok(attributes[attribute].sourceIds.includes('sp1729-canaletto-look-north'), attribute)
  }
  assert.ok(attributes.height.sourceIds.includes('arpav-ctrn-edifici'))
  assert.match(attributes.height.note.en, /15\.95 m/)
  assert.match(attributes.height.note.it, /15,95 m/)
  for (const [locale, length, limit] of [
    ['en', '84.09 m', /apron perimeter/],
    ['it', '84,09 m', /perimetro dello spazio aperto/],
  ]) {
    const card = featureCard('c1729', id, locale)
    assert.ok(card.includes(length))
    assert.match(card, /RCIN 400668.*Fabbriche Vecchie/)
    assert.match(card, limit)
    assert.ok(card.includes(evidenceSources['sp1729-canaletto-north'].url))
    assert.ok(coverageFor('c1729', 'san-polo').gaps.some(gap => limit.test(gap[locale])))
  }
})

test('the San Marco 1500 reader says the woodcut shows buildings on the ground the traced footprints leave open', () => {
  const { gaps } = coverageFor('1500', 'san-marco')
  for (const [locale, granaries, inns] of [['en', /Terranova granaries/, /inns/], ['it', /granai di Terranova/, /osterie/]]) {
    assert.ok(gaps.some(gap => granaries.test(gap[locale]) && inns.test(gap[locale])), locale)
  }
})

test('eight detailed sites trace all six attributes and their dated events', () => {
  assert.equal(detailedSiteIds.length, 8)
  for (const era of evidenceEditionIds) {
    for (const id of detailedSiteIds) {
      const record = featureEvidence(era, id)
      assert.ok(record.form.en && record.form.it && record.note.en && record.note.it)
      assert.deepEqual(Object.keys(record.attributes), evidenceAttributes)
      for (const attribute of evidenceAttributes) {
        const grade = evidenceGrade(era, id, attribute)
        // An open bridge deck has no roof, and an open channel no height or roof.
        if (grade === 'N') assert.ok(['height', 'roof'].includes(attribute) && record.attributes[attribute].note.en, `${era} ${id} ${attribute}`)
        else assert.match(grade, /^[ABC]$/)
        assert.ok(record.attributes[attribute].sourceIds.length)
      }
      for (const event of record.events) {
        assert.ok(event.earliest <= event.latest)
        assert.ok(event.sourceIds.length)
      }
      for (const sourceId of record.sourceIds) assert.ok(evidenceSources[sourceId]?.url, sourceId)
    }
  }
  assert.equal(featureEvidence('1846', 'ponte-dell-accademia').state, 'absent')
  assert.match(featureEvidence('c1863', 'ponte-dell-accademia').form.en, /iron/)
  assert.match(featureEvidence('1997', 'ponte-dell-accademia').form.en, /Wood-clad/)
  for (const [era, source] of [
    ['c1863', 'accademia-naya-panorama'],
    ['c1886', 'accademia-naya-panorama'],
    ['1913', 'accademia-rijks-photo'],
  ]) {
    const { appearance, height } = featureEvidence(era, 'ponte-dell-accademia').attributes
    assert.equal(appearance.grade, 'B')
    assert.deepEqual(appearance.sourceIds, [source])
    assert.equal(height.grade, 'C')
  }
  const observation = featureEvidence('1913', 'ponte-dell-accademia').events.find(({ earliest }) => earliest === 1913)
  assert.equal(observation.status, 'period-depiction')
  assert.deepEqual(observation.sourceIds, ['1913'])
  assert.match(featureEvidence('1913', 'campanile-di-san-marco').form.en, /1912/)
  const rialto = featureEvidence('c1729', 'ponte-di-rialto')
  assert.deepEqual(rialto.attributes.appearance.sourceIds, ['rialto-canaletto'])
  assert.equal(rialto.attributes.appearance.grade, 'B')
  assert.equal(rialto.attributes.height.grade, 'C')
  assert.ok(rialto.sourceIds.includes('rialto-iuav-survey'))
  assert.ok(featureEvidence('1997', 'ponte-dell-accademia').events.some(({ id }) => id === 'accademia-1986-structure'))
  assert.equal(featureEvidence('1500', 'san-stae').attributes.appearance.grade, 'C')
})

test('the c. 1886 Campanile height cites the 1852 guide’s total height', () => {
  const { height } = featureEvidence('c1886', 'campanile-di-san-marco').attributes
  const guide = 'campanile-selvatico-lazari-1852'
  assert.equal(height.grade, 'C')
  assert.deepEqual(height.sourceIds, [guide, 'campanile-hallwyl-107357'])
  assert.match(evidenceSources[guide].url, /archive\.org\/details\/guidaartisticae00selvgoog\/page\/n59\//)
  assert.match(height.note.en, /98\.6 m.*99\.2 m/)
  assert.match(height.note.it, /98,6 m.*99,2 m/)
  for (const locale of ['en', 'it']) assert.ok(featureCard('c1886', 'campanile-di-san-marco', locale).includes(evidenceSources[guide].url))
})

test('the rebuilt Campanile cites the west belfry photograph only for 1913', () => {
  const id = 'campanile-di-san-marco'
  const photo = 'campanile-loc-2002716890'
  const { height, appearance } = featureEvidence('1913', id).attributes
  assert.deepEqual(height.sourceIds, ['campanile-cap', 'campanile-donghi-1913'])
  assert.equal(appearance.grade, 'B')
  assert.deepEqual(appearance.sourceIds, [photo])
  assert.match(evidenceSources[photo].url, /loc\.gov\/item\/2002716890\/$/)
  for (const [locale, dimensions, bays] of [
    ['en', /53\.75 m.*98\.6 m.*schematic/, /four open round-headed bays.*other faces/],
    ['it', /53,75 m.*98,6 m.*schematiche/, /quattro campate aperte ad arco a tutto sesto.*altri lati/],
  ]) {
    assert.match(height.note[locale], dimensions)
    assert.match(appearance.note[locale], bays)
    const card = featureCard('1913', id, locale)
    assert.match(card, dimensions)
    assert.match(card, bays)
    assert.ok(card.includes(evidenceSources[photo].url))
    const notes = reconstructionNotes('1913', id, locale)
    assert.match(notes.place, dimensions)
    assert.match(notes.place, bays)
    assert.equal(notes.url, evidenceSources[photo].url)
    assert.equal(notes.credit, 'Library of Congress · LCCN 2002716890')
    for (const era of ['c1886', '1997', 'today']) {
      assert.ok(!featureEvidence(era, id).sourceIds.includes(photo))
      assert.doesNotMatch(reconstructionNotes(era, id, locale).place, bays)
    }
  }
})

test('Fondaco appearance applies dated evidence to the corresponding editions', () => {
  const fondaco = era => featureEvidence(era, 'fondaco-dei-tedeschi')
  const ughi = fondaco('c1729')
  assert.equal(ughi.attributes.appearance.grade, 'B')
  assert.ok(ughi.attributes.appearance.sourceIds.includes('fondaco-canaletto'))
  assert.equal(ughi.attributes.roof.grade, 'C')
  for (const era of ['1846', 'c1863', 'c1886', '1913', '1997']) {
    const { appearance } = fondaco(era).attributes
    assert.equal(appearance.grade, 'C')
    assert.ok(!appearance.sourceIds.includes('fondaco-oma'))
  }
  const aerial = fondaco('1997')
  assert.match(aerial.form.it, /copertura del cortile ipotizzata/)
  assert.deepEqual(aerial.attributes.roof.sourceIds, ['mase-orthophoto-1994-1998'])
  // Plans, views and the orthophoto cannot measure height; every edition of the standing building cites the CTRN eaves.
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    const { height } = fondaco(era).attributes
    assert.equal(height.grade, 'C', era)
    assert.equal(height.sourceIds[0], 'arpav-ctrn-edifici', era)
    assert.match(height.note.en, /record 2848228, wholly within the mapped outline, and record 2848960, about 87% within it/, era)
    assert.match(height.note.it, /scheda CTRN 2848228, interamente compresa .* scheda 2848960, compresa per circa l’87%/, era)
  }
  assert.deepEqual(fondaco('today').attributes.appearance.sourceIds, ['fondaco-oma'])

  const { height, appearance, roof } = fondaco('1913').attributes
  assert.deepEqual(height.sourceIds, ['arpav-ctrn-edifici', 'fondaco-1913-filippi'])
  assert.deepEqual([appearance.grade, roof.grade], ['C', 'C'])
  assert.deepEqual(appearance.sourceIds, ['fondaco-1913-filippi'])
  assert.deepEqual(roof.sourceIds, ['fondaco-1913-molteni'])
  for (const era of ['1500', 'c1729', '1846', 'c1863', 'c1886', '1997', 'today']) {
    assert.ok(fondaco(era).sourceIds.every(id => !id.startsWith('fondaco-1913-')), era)
  }
  const id = 'fondaco-dei-tedeschi'
  for (const [locale, cover, note] of [
    ['en', /iron-and-glass skylight/, /p\. 46 and note 92/],
    ['it', /lucernario in ferro e vetro/, /p\. 46 e nota 92/],
  ]) {
    const card = featureCard('1913', id, locale, { id })
    assert.match(card, /Tomaso Filippi.*p\. 45/)
    assert.match(card, /Elisabetta Molteni/)
    assert.match(card, note)
    assert.match(card, cover)
    assert.doesNotMatch(card, /modeled open|cortile scoperto|<img\b/)
  }
})

test('ordinary La Fenice cards link the exact footprint and ridge evidence in both languages', () => {
  const id = 'osm-813451654'
  const osm = 'fenice-osm-way'
  const agea = 'fenice-agea-2012'
  const record = featureEvidence('today', id)
  assert.equal(record?.state, 'present')
  assert.deepEqual(record.attributes.footprint.sourceIds, [osm])
  assert.deepEqual(record.attributes.height.sourceIds, [osm])
  // Explicit OpenStreetMap heights are C, and the theatre's chronology dates the rebuilt tower.
  assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['B', 'B', 'C', 'B', 'C', 'C'])
  assert.deepEqual(record.attributes.roof.sourceIds, [osm, agea])
  assert.deepEqual(record.attributes.date.sourceIds, ['fenice-reconstruction-chronology', agea])
  assert.match(evidenceSources['fenice-reconstruction-chronology'].limits.en, /8 May 2004/)
  for (const era of evidenceEditionIds.slice(0, -1)) assert.equal(featureEvidence(era, id), undefined)

  for (const locale of ['en', 'it']) {
    const card = featureCard('today', 'ordinary-building', locale, { building_id: id, height_grade: 'D' })
    assert.match(card, locale === 'en' ? /La Fenice stage house/ : /Torre scenica della Fenice/)
    assert.match(card, /813451654 v1.*ODbL 1\.0/)
    assert.match(card, /api\.openstreetmap\.org\/api\/0\.6\/way\/813451654\/1/)
    assert.match(card, /AGEA 2012/)
    assert.match(card, locale === 'en' ? /28\.0 m.*7\.6 m.*height tags/ : /28,0 m.*7,6 m.*tag di altezza/)
    assert.match(card, locale === 'en' ? /14 December 2003.*8 May 2004/ : /14 dicembre 2003.*8 maggio 2004/)
    assert.match(card, locale === 'en' ? /height datum.*independent measurements/ : /riferimento altimetrico.*misure indipendenti/)
    assert.match(card, locale === 'en' ? /acquisition day at La Fenice remains unverified/ : /giorno della ripresa alla Fenice resta da verificare/)
  }
})

test('the 1997 La Fenice footprint and place notes explain the fire damage in both languages', () => {
  const id = 'fenice-fire-footprint'
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const { geometry, properties } = features.find(feature => feature.properties.id === id)
  assert.equal(geometry.type, 'MultiPolygon')
  assert.equal(geometry.coordinates.length, 3)
  assert.deepEqual(properties, { id, kind: 'fire-damaged-footprint', first: 6, last: 6 })
  const record = featureEvidence('1997', id)
  assert.equal(record.state, 'present')
  assert.equal(record.attributes.height.grade, 'D')
  assert.equal(record.attributes.roof.grade, 'D')
  for (const locale of ['en', 'it']) {
    const card = featureCard('1997', id, locale)
    assert.match(card, locale === 'en' ? /Fire-damaged, awaiting reconstruction/ : /Danneggiata dal rogo, in attesa di ricostruzione/)
    assert.match(card, locale === 'en' ? /height of surviving masonry/ : /altezza delle murature superstiti/)
    assert.match(card, locale === 'en' ? /Apollinee range belongs to the later reconstruction/ : /Sale Apollinee risale alla successiva ricostruzione/)
    assert.match(card, locale === 'en' ? /possible construction cover/ : /possibile copertura di cantiere/)
    assert.match(card, /ODbL 1\.0/)
    assert.match(card, /https:\/\/www\.teatrolafenice\.it\/fondazione-teatro-la-fenice\/storia\//)
    for (const era of ['1913', '1997', 'today']) {
      assert.equal(reconstructionNotes(era, 'teatro-la-fenice', locale).place === record.note[locale], era === '1997')
    }
  }
})

test('the pre-theatre locator gives bilingual evidence only for the two early city editions', () => {
  const id = 'fenice-pre-theatre'
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const { geometry, properties } = features.find(feature => feature.properties.id === id)
  assert.equal(geometry.type, 'Polygon')
  assert.deepEqual(properties, { id, kind: 'site-locator', first: 0, last: 1 })
  for (const era of evidenceEditionIds) {
    const early = ['1500', 'c1600', 'c1729'].includes(era)
    assert.equal(featureEvidence(era, id).state, early ? 'present' : 'outside-edition')
    assert.equal(revisionIds(era).includes(id), early)
    if (!early) continue
    const en = featureCard(era, id, 'en')
    const it = featureCard(era, id, 'it')
    assert.match(en, /group of houses.*April 1790.*16 May 1792.*parcel boundaries/)
    assert.match(it, /gruppo di case.*aprile 1790.*16 maggio 1792.*confini/)
    for (const card of [en, it]) {
      assert.match(card, /813451645\/history\/3/)
      assert.match(card, /2006629148/)
      assert.match(card, /1949\.565/)
    }
  }
})

test('revision evidence matches the published geometry and period windows', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  for (const era of evidenceEditionIds) {
    const index = editionSlot(era)
    const expected = features.filter(({ properties }) => properties.first <= index && index <= properties.last)
    assert.deepEqual(revisionIds(era).sort(), expected.map(({ properties }) => properties.id).sort())
    for (const { properties: { id } } of expected) {
      const record = featureEvidence(era, id)
      assert.ok(record.sourceIds.every((sourceId) => evidenceSources[sourceId]), id)
      assert.ok(coverageFor(era, record.area).featureIds.includes(id))
    }
  }
})

test('Accademia platform decks are scoped and sourced as an approximate Today surface', () => {
  const id = 'accademia-platform-connections'
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const { geometry, properties } = features.find(feature => feature.properties.id === id)
  assert.equal(geometry.type, 'Polygon')
  assert.deepEqual(properties, { id, kind: 'deck', first: 7, last: 7 })
  for (const eraId of ['1913', '1997', 'today']) {
    const record = featureEvidence(eraId, id)
    const active = eraId === 'today'
    assert.equal(record.state, active ? 'present' : 'outside-edition')
    assert.equal(auditPlan({ eraId, area: 'dorsoduro', run: 'decks', ordinaryIds: [] }).mandatory.includes(id), active)
  }
  const evidence = featureEvidence('today', id)
  assert.deepEqual(Object.values(evidence.attributes).map(attribute => attribute.grade), ['C', 'C', 'D', 'N', 'C', 'C'])
  assert.deepEqual(evidence.sourceIds.map(sourceId => evidenceSources[sourceId].url), [
    'https://www.openstreetmap.org/way/136340702/history/5',
    'https://www.openstreetmap.org/way/352859826/history/4',
    'https://www.openstreetmap.org/way/352859828/history/4',
    'https://www.openstreetmap.org/way/1136290702/history/1',
  ])
})

test('each modeled fish-market feature keeps its dated trace grades and mandatory review', () => {
  const packet = JSON.parse(readFileSync(new URL('../research/data/district-work/san-polo-market-1886-1913.json', import.meta.url), 'utf8'))
  // The final reviews' corrections to the published records apply on top of the packet grades.
  const regrades = JSON.parse(readFileSync(new URL('../research/data/district-work/final-review-regrades.json', import.meta.url), 'utf8')).regrades
  for (const { properties: { id, first, grades: packetGrades, sourceIds, kind } } of packet.features) {
    const grades = Object.fromEntries(Object.entries(packetGrades).map(([attribute, grade]) =>
      [attribute, regrades.find(row => row.id === id && row.attribute === attribute)?.grade ?? grade]))
    for (const era of evidenceEditionIds) {
      const plan = auditPlan({ eraId: era, area: packet.area, run: 'market', ordinaryIds: [] })
      assert.equal(plan.mandatory.includes(id), editionSlot(era) === first, id)
    }
    const record = featureEvidence(/** @type {string} */ (editionAtSlot(first)), id)
    assert.deepEqual(record.sourceIds, sourceIds)
    // Open market ground has no building height or roof (grade N).
    for (const attribute of evidenceAttributes) {
      assert.equal(record.attributes[attribute].grade, ['height', 'roof'].includes(attribute) && kind === 'land' ? 'N' : grades[attribute])
    }
  }
})

test('audit draw is stable across inventory order, records required changes and samples afresh by run', () => {
  const ordinaryIds = Array.from({ length: 700 }, (_, index) => `building-${index}`)
  const settings = { area: 'Dorsoduro', eraId: '1846', run: 'candidate-1', ordinaryIds }
  const plan = auditPlan(settings)
  assert.equal(plan.ordinary.length, 35)
  assert.deepEqual(plan, auditPlan({ ...settings, ordinaryIds: [...ordinaryIds].reverse() }))
  assert.notDeepEqual(plan.ordinary, auditPlan({ ...settings, run: 'candidate-2' }).ordinary)
  assert.ok(plan.mandatory.includes('ponte-dell-accademia'))
  assert.ok(plan.mandatory.includes('ponte-dell-accademia-1854'))
  assert.equal(auditPlan({ ...settings, ordinaryIds: ordinaryIds.slice(0, 10) }).ordinary.length, 10)
  assert.equal(auditPlan({ ...settings, ordinaryIds: ordinaryIds.slice(0, 100) }).ordinary.length, 30)
})

test('audit status requires a complete inventory and traceable findings with at most 2% failures', () => {
  const plan = auditPlan({ area: 'San Polo', eraId: '1500', run: 'test', ordinaryIds: ['a', 'b', 'c'], inventoryComplete: true })
  const findings = [...plan.ordinary, ...plan.mandatory].flatMap((id) =>
    evidenceAttributes.map((attribute) => ({ id, attribute, supportsGrade: true, record: 'Synthetic test record' })),
  )
  assert.equal(auditResult(plan, []).status, 'pending')
  assert.equal(auditResult({ ...plan, inventoryComplete: false }, findings).status, 'pending')
  assert.equal(auditResult(plan, findings).status, 'passed')
  findings.slice(0, Math.floor(findings.length * 0.02) + 1).forEach((finding) => { finding.supportsGrade = false })
  assert.equal(auditResult(plan, findings).status, 'corrections-required')
  assert.throws(() => auditResult(plan, [findings[0], findings[0]]), /duplicate/)
})

test('sheet residuals use separate check points and report the nearest-rank p90 in metres', () => {
  const fitIds = ['fit-a']
  const checkPoints = Array.from({ length: 10 }, (_, index) => ({ id: `pt-${index}`, eastMeters: index, northMeters: 0 }))
  const result = sheetResiduals({ sheetId: 'synthetic test', fitIds, checkPoints })
  assert.equal(result.p90Meters, 8)
  assert.equal(result.status, 'outside-target')
  assert.throws(() => sheetResiduals({ sheetId: 'synthetic test', fitIds, checkPoints: [{ ...checkPoints[0], id: fitIds[0] }] }), /non-independent/)
})

test('the Riva shore approach and outer landing have separate Today cards and scoped sources', () => {
  for (const [id, way, anchor, en, it] of [
    ['osm-19269730-6e12ab3b56b3506c', '1561045445', '12.341484,45.433449', /shore approach/, /accesso dalla riva/],
    ['osm-19269730-c6487c1d589c225d', '1561045446', '12.341549,45.433276', /outer landing/, /approdo esterno/],
  ]) {
    for (const eraId of evidenceEditionIds.slice(0, -1)) {
      assert.equal(featureEvidence(eraId, id)?.state, 'outside-edition')
      assert.ok(!coverageFor(eraId, 'castello').featureIds.includes(id))
    }
    const record = featureEvidence('today', id)
    assert.equal(record.state, 'present')
    assert.ok(coverageFor('today', 'castello').featureIds.includes(id))
    const { position, footprint, height, roof, appearance, date } = record.attributes
    const [osm] = position.sourceIds
    assert.equal(position.sourceIds.length, 1)
    assert.equal(evidenceSources[osm].url, `https://www.openstreetmap.org/way/${way}/history/1`)
    assert.match(footprint.note.en, /mapped on 21 September 2026/)
    assert.match(footprint.note.it, /cartografata il 21 settembre 2026/)
    assert.ok(!date.sourceIds.includes(osm))
    const [satellite] = footprint.sourceIds.filter(key => key !== osm)
    assert.deepEqual(footprint.sourceIds, [osm, satellite])
    assert.ok(date.sourceIds.includes(satellite))
    assert.equal(evidenceSources[satellite].record, '2460883')
    const imagery = new URL(evidenceSources[satellite].url)
    assert.equal(imagery.pathname, '/ArcGIS/rest/services/World_Imagery/MapServer/identify')
    assert.equal(imagery.searchParams.get('geometry'), anchor)
    const mosaics = date.sourceIds.filter(key => key !== satellite).map(key => new URL(evidenceSources[key].url))
    assert.deepEqual(mosaics.map(url => url.searchParams.get('layers')),
      ['OI.ORTOIMMAGINI.1994.32', 'OI.ORTOIMMAGINI.2006.32', 'OI.ORTOIMMAGINI.2012.32'])
    for (const url of mosaics) {
      assert.equal(url.searchParams.get('request'), 'GetMap')
      assert.equal(url.searchParams.get('bbox'), '12.34108,45.43304,12.34245,45.43381')
    }
    for (const attribute of [height, roof, appearance]) {
      assert.equal(attribute.grade, 'D')
      assert.deepEqual(attribute.sourceIds, [])
    }
    for (const locale of ['en', 'it']) {
      const card = featureCard('today', 'ordinary-building', locale, { building_id: id, tier: 'wall', height: 5, height_grade: 'D' })
      assert.match(card, locale === 'en' ? en : it)
      assert.ok(card.includes(way))
      assert.match(card, /ODbL 1\.0/)
      assert.match(card, /AIMA.*1994–98/)
      assert.match(card, /MASE.*2006/)
      assert.match(card, /AGEA.*2012/)
      assert.match(card, /Vantor.*Esri World Imagery.*2460883/)
      assert.match(card, locale === 'en' ? /30 March 2025/ : /30 marzo 2025/)
      assert.match(card, locale === 'en' ? /installation date remains unknown/ : /data di posa resta sconosciuta/)
      assert.match(card, locale === 'en' ? /5 m.*schematic.*roof profile.*unverified/ : /5 m.*schematica.*profilo della copertura.*da verificare/)
      assert.doesNotMatch(card, /Ordinary buildings|Edifici ordinari|ARPAV|128130w|August 1996|agosto 1996|30 May 2012|30 maggio 2012/)
    }
  }
})

test('the Danieli and Jolanda cards keep their own mosaic crop and nearby flight dates', () => {
  for (const [id, distance] of [['osm-19269730-0d122d1c31d0507a', 78], ['osm-1388002230-a86c8f2c25ac6043', 10]]) {
    const pier = featureEvidence('1997', id)
    assert.ok(pier.note.en.includes(distance + ' m'))
    assert.ok(pier.note.it.includes(distance + ' m'))
    assert.match(pier.note.en, /frame at this pier is unverified/)
    assert.match(pier.note.it, /fotogramma in corrispondenza del pontile resta da verificare/)
    const urls = pier.attributes.date.sourceIds.map(key => new URL(evidenceSources[key].url))
    const crop = urls.find(url => url.searchParams.get('request') === 'GetMap')
    assert.equal(crop?.searchParams.get('layers'), 'OI.ORTOIMMAGINI.1994.32')
    assert.equal(crop.searchParams.get('bbox'), '12.3414978,45.4289550,12.3493127,45.4339905')
    assert.ok(urls.some(url => url.hostname === 'www.openstreetmap.org'))
    for (const locale of ['en', 'it']) {
      const card = featureCard('1997', 'ordinary-building', locale, { building_id: id })
      assert.ok(card.includes(distance + ' m'))
      assert.match(card, /128130w/)
      assert.doesNotMatch(card, /Vantor/)
    }
  }
})

test('the Scalzi ferry card keeps its own Today sources and unresolved 1997 layout', () => {
  const id = 'osm-918676790-688a86f8f30d2e0f'
  const record = featureEvidence('today', id)
  assert.equal(record.state, 'present')
  assert.equal(featureEvidence('1997', id).state, 'outside-edition')
  assert.deepEqual(record.sourceIds, ['osm-way-175849763', 'today'])
  for (const locale of ['en', 'it']) {
    const card = featureCard('today', 'ordinary-building', locale, { building_id: id })
    assert.match(card, /Ponte degli Scalzi/)
    assert.match(card, /175849763\/history\/1/)
    assert.match(card, locale === 'en' ? /configuration in 1997 remains unresolved/ : /configurazione nel 1997 resta incerta/)
    assert.doesNotMatch(card, /Vantor|128130w/)
  }
})

test('district release requires one final review by a reviewer independent of the producers', async () => {
  const { areaReview } = await import('../src/area-review.js')
  const passed = (reviewer) => ({ reviewer, status: 'passed', date: '2026-11-23', record: 'district report' })
  const batch = { research: passed('researcher'), artist: passed('artist'), editor: passed('editor') }
  assert.equal(areaReview('san-polo', '1846', batch).status, 'open')
  const independent = passed('other reviewer')
  const checked = areaReview('san-polo', '1846', { ...batch, independent })
  assert.equal(checked.status, 'reviewed')
  assert.equal(checked.review.italian.status, 'pending')
  assert.equal(checked.review.specialist.status, 'pending')
  assert.throws(() => areaReview('san-polo', '1846', { ...batch, independent: passed('Artist') }), /independent reviewer/)
  assert.equal(areaReview('san-polo', '1846', { independent }).status, 'reviewed')
  assert.equal(areaReview('san-polo', '1846', { independent: { ...independent, status: 'corrections-required' } }).status, 'open')
  assert.equal(areaReview('rivoalto', 'c700', { independent }, true).status, 'open')
  assert.equal(areaReview('rivoalto', 'c700', { independent, archaeology: independent }, true).status, 'reviewed')
})

test('the documented San Polo gable is a Today-only roof observation in the district record', () => {
  const id = 'osm-20223010-ab252193576053e7'
  const today = coverageFor('today', 'san-polo')
  assert.ok(today.featureIds.includes(id))
  assert.equal(evidenceGrade('today', id, 'height'), 'C')
  assert.equal(evidenceGrade('today', id, 'roof'), 'C')
  for (const sourceId of ['san-polo-roof-osm', 'san-polo-roof-agea']) {
    assert.ok(today.sourceIds.includes(sourceId))
    for (const locale of ['en', 'it']) {
      assert.ok(featureCard('today', id, locale, { id }).includes(evidenceSources[sourceId].title[locale]))
    }
  }
  for (const era of evidenceEditionIds.filter(era => era !== 'today')) {
    const row = coverageFor(era, 'san-polo')
    assert.ok(!row.featureIds.includes(id))
    assert.ok(!row.sourceIds.includes('san-polo-roof-agea'))
  }
})

test('the published building packets cover the current mandatory IDs', () => {
  const { inventoryComplete, packets } = JSON.parse(readFileSync(
    new URL('../public/reviews/building-draws.json', import.meta.url), 'utf8'))
  assert.equal(inventoryComplete, false)
  // The island area–editions take their draws when their reviews are prepared (research/notes/city/islands-bake.md), and
  // so do those of c. 1600 (research/notes/city/period-city-1600.md).
  assert.deepEqual(packets.map(({ eraId, area }) => [eraId, area]),
    coverageRows.filter(({ areaId, eraId }) => !Object.hasOwn(islandAreas, areaId) && eraId !== 'c1600')
      .map(({ eraId, areaId }) => [eraId, areaId]))
  for (const { eraId, area, mandatory, ordinary } of packets) {
    assert.deepEqual(mandatory, mandatoryAuditIds(eraId, area), eraId + '/' + area)
    assert.ok(ordinary.every(([id]) => !mandatory.includes(id)), eraId + '/' + area)
  }
})

test('the four Santa Croce 1913 sample cards match the downloadable audit', () => {
  const record = '/reviews/district-audits/santa-croce-1913.json'
  const audit = JSON.parse(readFileSync(new URL('../public' + record, import.meta.url), 'utf8'))
  const draws = [
    [4, 'osm-20901570-41c26caf054b131b'],
    [6, 'osm-20804300-5652869f1f7e461d'],
    [12, 'osm-8176808360-747f362c1293cebd'],
    [22, 'osm-18047380-410130edb3059d4f'],
  ]
  for (const [locale, label] of [['en', 'Draw'], ['it', 'Estrazione n.']]) {
    for (const [draw, id] of draws) {
      const row = audit.ordinary[draw - 1]
      assert.equal(row.id, id)
      assert.equal(santaCroce1913SamplePath('1913', id), record)
      const card = santaCroce1913SampleCard(audit, id, locale)
      assert.ok(card.includes(`1913 / ${id} / ${label} ${draw}`))
      assert.ok(card.includes(h(row.note[locale])))
      assert.equal((card.match(/<dd>D<\/dd>/g) ?? []).length, 6)
      assert.ok(card.includes(`${record}" download`))
      for (const sourceId of row.sourceIds) assert.ok(card.includes(audit.sources[sourceId].url))
      assert.equal(santaCroce1913SamplePath('1997', id), undefined)
    }
    assert.equal(santaCroce1913SamplePath('1913', audit.ordinary[0].id), undefined)
  }
})

test('the 1500 Redentore locator and place notes share bilingual evidence', () => {
  const id = 'redentore-pre-church-site'
  assert.deepEqual(evidenceEditionIds.filter(era => revisionIds(era).includes(id)), ['1500'])
  const record = featureEvidence('1500', id)
  // The dot draws no building at this detailed site, so the undrawn attributes are N rather than D.
  assert.deepEqual(Object.values(record.attributes).map(attr => attr.grade), ['B', 'N', 'N', 'N', 'N', 'B'])
  for (const attribute of ['footprint', 'height', 'roof', 'appearance']) {
    assert.match(record.attributes[attribute].note.en, /draws no building/)
    assert.match(record.attributes[attribute].note.it, /non disegna alcun edificio/)
  }
  for (const [locale, chronology] of [
    ['en', /Santa Maria degli Angeli.*1530s and 1540s.*1577.*entrance of the later church/],
    ['it', /Santa Maria degli Angeli.*anni Trenta e Quaranta.*1577.*ingresso della chiesa palladiana/],
  ]) {
    const card = featureCard('1500', id, locale)
    assert.match(card, chronology)
    assert.match(card, /1949\.565/)
    assert.match(card, /24543/)
    assert.match(card, /154856677\/history\/12/)
    assert.match(reconstructionNotes('1500', 'il-redentore', locale).place, chronology)
    assert.match(reconstructionNotes('c1729', 'il-redentore', locale).place, /1592/)
  }
})

test('Via Garibaldi is graded as paving, without a height or roof', () => {
  for (const eraId of ['c1886', '1913', '1997', 'today']) {
    const { attributes } = featureEvidence(eraId, 'via-garibaldi')
    assert.deepEqual(evidenceAttributes.map(attribute => attributes[attribute].grade), ['C', 'C', 'N', 'N', 'C', 'C'])
  }
})
