import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import places from '../research/data/places.json' with { type: 'json' }
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'

// The accuracy standard grades N the roof of open ground, water, paving and roofless
// structures (docs/citywide-3d-delivery-plan.md). Revisions are flat bake surfaces.
const openKinds = new Set(['water', 'land', 'reclaimed', 'garden', 'deck', 'rail', 'track', 'road', 'street', 'street-fill',
  'giudecca-1846-garden', 'giudecca-c1863-shore', 'giudecca-c1863-water'])
// Ground revisions whose label and note describe the buildings standing on them.
const describesBuildings = new Set(['early-rail-yard', 'giardini-first-pavilions'])
const openBridges = ['ponte-dell-accademia', 'ponte-delle-guglie', 'ponte-della-costituzione', 'ponte-degli-scalzi']
const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))

test('no open surface revision carries a C or D roof', () => {
  const checked = new Set()
  for (const { properties: { id, kind, first, last } } of features) {
    if (!openKinds.has(kind) || describesBuildings.has(id)) continue
    for (const era of evidenceEditionIds.slice(first, last + 1)) {
      const { roof } = featureEvidence(era, id).attributes
      assert.equal(roof.grade, 'N', `${era} ${id}`)
      assert.ok(roof.note.en && roof.note.it, `${era} ${id}`)
      checked.add(id)
    }
  }
  for (const id of ['rome-causeway', 'railway-track-0', 'via-eugenia', 'arsenale-before-dry-docks', 'san-stae-landing-deck-1997']) {
    assert.ok(checked.has(id), id)
  }
})

test('the 1913 exhibition buildings keep their untraced forms at D', () => {
  // Castello 1913 final review: no dated plan locates or traces the individual pavilions.
  const { attributes } = featureEvidence('1913', 'giardini-first-pavilions')
  for (const attribute of ['footprint', 'height', 'roof', 'appearance']) assert.equal(attributes[attribute].grade, 'D', attribute)
  assert.equal(attributes.position.grade, 'C')
  assert.equal(attributes.date.grade, 'C')
  // The two schematic exhibition volumes have representative, untraced footprints.
  for (const id of ['atlas-transport-4', 'atlas-transport-5']) {
    assert.equal(featureEvidence('1913', id).attributes.footprint.grade, 'D', id)
  }
})

test('open bridges have no roof, and the open channel before a bridge has no height or roof', () => {
  for (const era of evidenceEditionIds) {
    for (const id of openBridges) {
      const { state, attributes } = featureEvidence(era, id)
      assert.equal(attributes.roof.grade, 'N', `${era} ${id}`)
      assert.match(attributes.height.grade, state === 'absent' ? /^N$/ : /^[ABC]$/, `${era} ${id}`)
      for (const attribute of ['height', 'roof']) {
        if (attributes[attribute].grade !== 'N') continue
        assert.ok(attributes[attribute].sourceIds.length, `${era} ${id} ${attribute}`)
        assert.match(attributes[attribute].note.en, /no (height or )?roof/)
      }
    }
    // The Rialto shop rows have roofs.
    assert.match(featureEvidence(era, 'ponte-di-rialto').attributes.roof.grade, /^[BC]$/, era)
  }
})

test('the stone Rialto cites its span readings and dated roof depictions', () => {
  const timber = featureEvidence('1500', 'ponte-di-rialto')
  assert.match(timber.note.en, /timber supports/)
  for (const era of evidenceEditionIds.slice(1)) {
    const { note, attributes } = featureEvidence(era, 'ponte-di-rialto')
    assert.doesNotMatch(note.en, /timber/, era)
    assert.match(note.en, /Rondelet.*28\.83 m.*38\.44 m/, era)
    assert.ok(attributes.footprint.sourceIds.includes('rialto-rondelet-1841'), era)
    // Between the end piers the bridge matches Rondelet, but its end flights descend 1.9 m further than
    // Tav. IV's and its San Marco approaches miss Tav. III, so footprint and height stay C in every edition.
    assert.equal(attributes.footprint.grade, 'C', era)
    assert.equal(attributes.height.grade, 'C', era)
    if (era !== '1846') assert.ok(attributes.footprint.sourceIds.includes('rialto-span-itwiki'), era)
  }
  assert.deepEqual(featureEvidence('1846', 'ponte-di-rialto').attributes.footprint.sourceIds, ['rialto-rondelet-1841'])
  assert.deepEqual(featureEvidence('1846', 'ponte-di-rialto').attributes.height.sourceIds, ['rialto-rondelet-1841'])
  assert.deepEqual(featureEvidence('1997', 'ponte-di-rialto').attributes.roof.sourceIds,
    ['rialto-orthophoto-1996', 'rialto-orthophoto-1998', 'rialto-roof-photo-2024'])
  assert.deepEqual(featureEvidence('today', 'ponte-di-rialto').attributes.roof.sourceIds, ['rialto-roof-photo-2024'])
  // San Polo final reviews: the 1590 event is the closed arch, which Petrecca and Malgarotto date separately, and the
  // completion is 1591 on Morosini's history, Stringa's eyewitness account and the inscription. No event rests on one account.
  // The completion keeps the ID the review records list.
  const rialtoEvents = featureEvidence('c1729', 'ponte-di-rialto').events
  assert.ok(!rialtoEvents.some(({ earliest }) => earliest === 1592))
  for (const [year, id, status, sourceIds] of [
    [1590, 'ponte-di-rialto-1590', 'corroborated', ['ponte-di-rialto-1590', 'rialto-dbi-da-ponte']],
    [1591, 'ponte-di-rialto-1592', 'contemporary-record',
      ['ponte-di-rialto-1591', 'rialto-stringa-1604', 'rialto-inscription-1591', 'rialto-malgarotto-1592',
        // The dated event list's own source for the same change (test/place-event-sources.test.js).
        'period-city-event-rialto-stone-bridge-source-2']],
  ]) {
    const event = rialtoEvents.find(({ earliest }) => earliest === year)
    assert.deepEqual([event.id, event.latest, event.status, event.sourceIds], [id, year, status, sourceIds], String(year))
  }
  // Every stone edition cites a dated depiction of the roofs, not only the published dimensions.
  for (const era of evidenceEditionIds.slice(1)) {
    const { roof } = featureEvidence(era, 'ponte-di-rialto').attributes
    assert.equal(roof.grade, 'C', era)
    assert.ok(roof.sourceIds.some(id => /canaletto|photochrom|orthophoto|photo-2024|arzenti/.test(id)), era)
    assert.ok(!roof.sourceIds.includes('rialto-size'), era)
    assert.match(roof.note.en, /roof/, era)
    assert.match(roof.note.it, /tett|copertur/, era)
  }
})

test('dated events cite the primary or second sources the district audits found', () => {
  const events = (era, id) => new Map(featureEvidence(era, id).events.map(event => [event.id, event]))
  const campanile = events('today', 'campanile-di-san-marco')
  for (const id of ['campanile-di-san-marco-1902', 'campanile-di-san-marco-1912']) {
    assert.ok(campanile.get(id).sourceIds.includes('campanile-donghi-1913-statistics'), id)
    assert.equal(campanile.get(id).status, 'contemporary-record', id)
  }
  assert.match(evidenceSources['campanile-donghi-1913-statistics'].limits.en, /14 luglio 1902.*25 aprile 1912/)
  const fondaco = events('1500', 'fondaco-dei-tedeschi').get('fondaco-1505-fire')
  assert.deepEqual([fondaco.status, fondaco.sourceIds], ['contemporary-record', ['fondaco-fire', 'fondaco-sanudo-1505']])
  const giorgio = events('today', 'san-giorgio-maggiore')
  assert.equal(giorgio.get('san-giorgio-maggiore-1791').status, 'corroborated')
  assert.equal(giorgio.get('san-giorgio-maggiore-1951').status, 'corroborated')
  assert.ok(giorgio.get('giorgio-teatro-verde-1954').sourceIds.includes('giorgio-cini-census'))
  const lucia = events('1846', 'santa-lucia-before-rail-yards')
  assert.equal(lucia.get('santa-lucia-1861').status, 'corroborated')
  // The jury's report of 6 July 1935 decided the 1934 competition.
  assert.deepEqual([lucia.get('santa-lucia-1934').status, lucia.get('santa-lucia-1934').latest], ['contemporary-record', 1935])
})

test('the place story cites the same added sources as the evidence records', () => {
  const byId = new Map(places.map(place => [place.id, place]))
  for (const [place, year, sourceId] of [
    ['campanile-di-san-marco', 1902, 'campanile-donghi-1913-statistics'], ['campanile-di-san-marco', 1912, 'campanile-donghi-1913-statistics'],
    ['san-giorgio-maggiore', 1791, 'san-giorgio-levi-1890'], ['san-giorgio-maggiore', 1951, 'giorgio-cini-census'],
    ['santa-lucia', 1861, 'santa-lucia-tassini'], ['santa-lucia', 1934, 'santa-lucia-vallot-jury-1935'],
    ['ponte-di-rialto', 1590, 'rialto-dbi-da-ponte'], ['ponte-di-rialto', 1591, 'rialto-stringa-1604'],
    ['ponte-di-rialto', 1591, 'rialto-inscription-1591'], ['ponte-di-rialto', 1591, 'rialto-malgarotto-1592'],
  ]) {
    const observation = byId.get(place).observations.find(entry => entry.year === year)
    const urls = (observation.citations ?? []).map(({ url }) => url)
    assert.ok(urls.includes(evidenceSources[sourceId].url), `${place} ${year}`)
    for (const { title } of observation.citations) assert.ok(title.en && title.it, `${place} ${year}`)
  }
})

test('San Giorgio Maggiore has its own graded 1997 and Today forms', () => {
  const grades = era => Object.values(featureEvidence(era, 'san-giorgio-maggiore').attributes).map(({ grade }) => grade).join('')
  assert.equal(grades('1997'), 'CCCCCC')
  // The Today bake draws the bell tower from the same 1970 survey model as 1997.
  assert.equal(grades('today'), 'CCCCCC')
  const proxy = featureEvidence('1913', 'san-giorgio-maggiore').note.en
  for (const era of ['1997', 'today']) {
    const { note, attributes } = featureEvidence(era, 'san-giorgio-maggiore')
    assert.notEqual(note.en, proxy)
    assert.match(note.en, /69 m/)
    assert.match(note.it, /69 m/)
    assert.match(attributes.height.note.en, /Mazzoleni/)
    assert.doesNotMatch(`${note.en} ${attributes.height.note.en} ${attributes.roof.note.en}`, /38 m|capped/)
  }
})

test('San Giorgio Maggiore describes the c. 1729 to 1913 scenes, not the 1500 proxy', () => {
  const proxy = featureEvidence('1500', 'san-giorgio-maggiore').note
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913']) {
    const { note } = featureEvidence(era, 'san-giorgio-maggiore')
    assert.notEqual(note.en, proxy.en, era)
    assert.notEqual(note.it, proxy.it, era)
    assert.match(note.en, /1774.*1791/, era)
    assert.match(note.it, /1774.*1791/, era)
  }
})
