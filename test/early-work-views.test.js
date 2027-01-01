import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyStory, earlyWorkPeople, earlyWorkRecord } from '../src/early-reader.js'
import { earlyWorkView } from '../src/early-work-views.js'
import { isComparisonCamera, reviewCamera } from '../src/review-cameras.js'
import { readState, stateURL } from '../src/state.js'

const targets = [
  ['c700', 'early-torcello', [12.4177287, 45.4971123]],
  ['c700', 'early-olivolo', [12.3598942, 45.433729]],
  ['c840', 'early-murano', [12.3571072, 45.4575567]],
  ['c840', 'palazzo-ducale', [12.3422852, 45.435231]],
  ['c1000', 'early-torcello', [12.4172763, 45.4976726]],
  ['c1050', 'ponte-di-rialto', [12.3351812, 45.4392061]],
  ['c1100', 'ponte-di-rialto', [12.33524, 45.43863]],
  ['c1100', 'early-san-nicolo-al-lido', [12.3802262, 45.4277734]],
  ['c1120', 'ponte-di-rialto', [12.33471135, 45.43857685]],
  ['c1160', 'ponte-di-rialto', [12.33505, 45.43888]],
  ['c1200', 'ponte-di-rialto', [12.33462, 45.43755]],
  ['c1346', 'ponte-di-rialto', [12.335733, 45.4388423]],
  ['c1346', 'basilica-dei-frari', [12.3257736, 45.4366094]],
  ['c1346', 'palazzo-ducale', [12.3403015, 45.433534]],
]

test('only the fourteen dated place cards have a work view', () => {
  for (const { id: era } of editions('en')) {
    for (const place of allPlaces) {
      if (targets.some(([date, id]) => date === era && id === place.id)) continue
      assert.equal(earlyWorkView(era, place.id), undefined)
      assert.deepEqual(reviewCamera(place, 'early-work', era), reviewCamera(place, '', era))
    }
  }
  assert.equal(earlyWorkView('c840', 'palazzo-ducale').label.en, 'See the garden at San Zaccaria')
})

test('the 1345 basket grant does not locate the fish market at Rialto', () => {
  const baked = JSON.parse(readFileSync(new URL('../public/city/people/c1346.json', import.meta.url), 'utf8'))
  const [seller] = earlyWorkPeople(baked, 'fish')
  assert.match(seller.description.en, /1345.*does not name Rialto/)
  assert.match(seller.description.it, /1345.*non nomina Rialto/)
  assert.match(seller.attributes.date.reason.en, /1227.*Rialto.*1322.*1345.*does not specify Rialto/)
  assert.match(seller.attributes.date.reason.it, /1227.*Rialto.*1322.*1345.*senza precisare/)
})

test('the c. 1346 sites keep their familiar names and give the limits of the building dates', () => {
  for (const locale of ['en', 'it']) {
    for (const id of ['basilica-dei-frari', 'palazzo-ducale']) {
      const card = placeForEra('c1346', id, locale)
      const original = allPlaces.find(place => place.id === id)
      assert.equal(card.name, original.name)
      assert.deepEqual(card.aliases, original.aliases)
      assert.deepEqual(card.coordinate, original.coordinate)
      const [note] = card.observations
      assert.equal(note.year, 1346)
      assert.ok(note.citations.length)
      if (id === 'basilica-dei-frari') {
        assert.match(note.text[locale], /1330.*1340.*1407/)
        assert.match(note.text[locale], locale === 'en' ? /no date.*pause/ : /Non precisano.*pausa/)
      } else assert.match(note.text[locale], /1340.*Piazzetta.*1424/)
    }
  }
})

for (const [era, place, center] of targets) {
  test(`${era} ${place} opens on the workers after shared link rounding in both languages`, () => {
    const { label, camera, action } = earlyWorkView(era, place)
    const baked = JSON.parse(readFileSync(new URL(`../public/city/people/${era}.json`, import.meta.url), 'utf8'))
    const participants = earlyWorkPeople(baked, action)
    const [person] = participants
    const { actors } = baked.record.encounters.find(scene => scene.action === action)
    assert.deepEqual(participants.map(p => p.id), actors.map(a => a.id))
    assert.deepEqual(person.work, { action, index: 0 })
    const [lng, lat] = person.coordinate
    assert.ok(Math.hypot((lng - center[0]) * 78000, (lat - center[1]) * 111000) < 5, person.id)
    assert.deepEqual(camera.center, center)
    assert.ok(camera.zoom >= 20.5 && camera.zoom <= 21)
    assert.ok(camera.pitch > 0 && camera.pitch <= 60)
    for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
      const card = placeForEra(era, place, locale)
      assert.ok(card)
      assert.ok(label[locale].trim())
      assert.deepEqual(reviewCamera(card, 'early-work', era), camera)
      const link = stateURL({ era, place, view: '3d', camera }, 'https://example.org' + path)
      const reopened = readState(link.search, editions(locale), allPlaces)
      const edition = editions(locale).find(item => item.id === era)
      const story = earlyStory(edition, card, nearestObservation(card, edition.year), reopened, locale, path)
      assert.equal(story.match(/data-approach="early-work"/g)?.length, 1)
      assert.ok(story.split('</section>')[0].includes(`data-approach="early-work">${label[locale]}</button>`))
      assert.ok(story.includes(`data-work-record="${action}">${locale === 'it' ? 'Scheda della scena' : 'Work scene record'}</button>`))
      const record = earlyWorkRecord(baked, action, locale)
      assert.ok(record.includes(`<h2>${locale === 'it' ? 'Scheda della scena' : 'Work scene record'}</h2>`))
      assert.equal(record.includes('data-work-person'), actors.length > 1)
      assert.equal(record.match(/data-person-record/g)?.length, actors.length)
      for (const [i, participant] of participants.entries()) {
        assert.ok(record.includes(`${era} / ${participant.id}`))
        if (actors.length > 1) assert.ok(record.includes(`${i + 1} · ${participant.name[locale]}`))
      }
      assert.equal(link.pathname, path)
      assert.equal(reopened.era, era)
      assert.equal(reopened.place, place)
      assert.equal(reopened.view, '3d')
      assert.deepEqual(reopened.camera.center, center.map(value => Number(value.toFixed(5))))
      assert.ok(isComparisonCamera(reopened.camera, camera))
    }
  })
}
