import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import { Box3, Raycaster, Vector3 } from 'three'
import { normalized, placeForEra } from '../src/catalog.js'
import { earlyEditions } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyFeatureCard, earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { sanNicoloGroundId, sanNicoloId } from '../src/early-san-nicolo.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'

const precinctId = 'medieval-lido-san-nicolo-precinct'
const placeId = 'early-san-nicolo-al-lido'

function inRing([x, y], ring) {
  return ring.slice(1).reduce((inside, [x2, y2], index) => {
    const [x1, y1] = ring[index]
    return (y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1) ? !inside : inside
  }, false)
}

test('the San Nicolò place opens the basilica record in each dated edition in both languages', () => {
  const evidence = {
    c1100: ['san-nicolo-history', /1053–1063.*service wing.*ashore.*boat channel.*hypothesis.*No source securely locates a landing/, /1053–1063.*ala di servizio.*a terra.*cavana.*ipotesi.*con certezza un approdo/],
    c1120: ['san-nicolo-history', /kitchens and refectory.*1496.*east wing.*extended southwards/, /cucine e il refettorio.*1496.*prolungare l’ala orientale verso sud/],
    c1160: ['san-nicolo-survey', /beam seats.*9 m.*6\.77 m.*no reference level/, /appoggi delle travi.*9 m.*6,77 m.*Non indica il livello di riferimento/],
    c1200: ['san-nicolo-survey', /north apse is a reconstruction/, /abside nord è ipotetica/],
    c1346: ['corner-1758-san-nicolo', /Great Council.*1316/, /1316.*Maggior Consiglio/],
  }
  for (const locale of ['en', 'it']) {
    for (const era of earlyEditions(locale)) {
      const place = placeForEra(era, placeId, locale)
      if (era.year < 1100) {
        assert.equal(place, undefined, era.id)
        continue
      }
      const [source, en, it] = evidence[era.id]
      const { sources } = earlySiteRecord(sanNicoloId, era.id)
      assert.equal(place.type, 'site')
      assert.equal(place.positionGrade, 'C')
      assert.equal(place.recordId, sanNicoloId)
      assert.equal(place.coordinateSource, sources['san-nicolo-survey'].url)
      const search = normalized([place.name, ...place.aliases].join(' '))
      assert.ok(search.includes('san nicolo al lido'))
      assert.ok(search.includes(locale === 'en' ? 'st nicholas on the lido' : 'basilica di san nicolo'))
      const [entry] = place.observations
      assert.equal(entry.year, era.year)
      assert.equal(entry.url, sources[source].url)
      assert.match(entry.text[locale], locale === 'en' ? en : it)
      const card = earlyStory(era, place, entry, { water: 'working' }, locale, '#')
      assert.ok(card.includes(entry.title[locale]))
      assert.ok(card.includes(entry.url))
      assert.ok(card.includes(`data-review-feature="${sanNicoloId}"`))
      if (era.id === 'c1100') assert.ok(card.includes(sources['san-nicolo-survey'].url))
    }
  }
})

test('the San Nicolò pin sits inside the basilica on dry Lido ground at every water level', () => {
  for (const era of ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    const { coordinate } = placeForEra(era, placeId)
    const basilica = earlySiteFeatures(era).features.find(({ properties }) => properties.id === sanNicoloId)
    assert.ok(inRing(coordinate, basilica.geometry.coordinates[0]), era)
    for (const water of ['low', 'working', 'high']) {
      const { geometry, properties } = earlyLandscape(era, water).features.find(({ properties }) => properties.zone === 'san-nicolo-shore')
      assert.equal(properties.classification, 'land')
      const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
      assert.ok(polygons.some(([ring, ...holes]) => inRing(coordinate, ring) && !holes.some(hole => inRing(coordinate, hole))), `${era} ${water}`)
    }
  }
})

test('San Nicolò is a selectable basilica on its own ground in both medieval scenes', () => {
  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle(era, { water })
      const site = id => style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
      const basilica = site(sanNicoloId)
      const ground = site(sanNicoloGroundId)
      const precinct = site(precinctId)
      assert.equal(precinct.properties.kind, 'land')
      assert.equal(ground.properties.kind, 'land')
      assert.equal(ground.properties.grades.footprint, 'D')
      assert.ok(basilica.geometry.coordinates[0].every(point => inRing(point, ground.geometry.coordinates[0])))
      assert.ok(basilica.geometry.coordinates[0].some(point => inRing(point, precinct.geometry.coordinates[0])))
      const inlet = style.sources['early-landscape'].data.features.find(feature => feature.properties.id === era + '-san-nicolo-inlet-1')
      assert.ok(ground.geometry.coordinates[0].every(point => !inRing(point, inlet.geometry.coordinates[0])))

      const polygon = { type: 3, properties: basilica.properties }
      const layer = id => style.layers.find(candidate => candidate.id === id)
      assert.ok(featureFilter(layer('early-site').filter).filter({ zoom: 17 }, polygon))
      assert.ok(!featureFilter(layer('early-site-volume').filter).filter({ zoom: 17 }, polygon))
    }
    for (const [locale, distinction] of [['en', 'present church'], ['it', 'chiesa attuale']]) {
      const card = earlyFeatureCard(sanNicoloId, era, undefined, locale)
      assert.ok(card.includes(distinction) && card.includes('1627–1628'))
      assert.ok(card.includes('https://doi.org/10.3280/oa-1430-c910'))
    }
  }
  for (const era of ['c840', '1500', 'today']) {
    assert.ok(!earlySiteFeatures(era).features.some(({ properties }) => [sanNicoloId, sanNicoloGroundId].includes(properties.id)))
  }
})

test('the c. 1120 card locates the probable kitchens and distinguishes the later extension', () => {
  for (const [locale, location] of [
    ['en', /South of the basilica.*east wing probably stood.*may have housed the kitchens.*1496.*east wing.*extended southwards.*garden from the north/],
    ['it', /A sud delle absidi è probabile.*ala orientale.*Forse ospitava le cucine.*1496.*prolungare l’ala orientale verso sud.*orto da nord/],
  ]) {
    const card = earlyFeatureCard(sanNicoloId, 'c1120', undefined, locale)
    assert.match(card, location)
    assert.ok(card.includes('1496') && card.includes('Bernardello'))
  }
})

test('the San Nicolò tower and repair evidence stays with its own date', () => {
  const evidence = {
    en: {
      shared: [/For c\. 1200, the only record of a tower.*after December 1100.*editors doubt/, /For c\. 1346, Fra Paolino.*separate tower.*not evidence for c\. 1200/, /repaired in 1316.*parts repaired are unknown/],
      scope: /Evidence for c\. 1346 only.*does not date a tower at c\. 1200 or earlier/, boats: /boat access then is a hypothesis/, symbol: /Paolino/,
    },
    it: {
      shared: [/Per il 1200 circa, l’unica notizia di una torre.*dopo il dicembre 1100.*curatori ne dubitano/, /Per il 1346 circa, la pianta di fra Paolino.*torre separata.*non vale come prova per il 1200/, /nel 1316.*Non si sa quali parti/],
      scope: /Vale solo per il 1346 circa.*Non data una torre al 1200 circa o prima/, boats: /accesso in barca a quella data resta un’ipotesi/, symbol: /Paolino/,
    },
  }
  for (const [locale, { shared, scope, boats, symbol }] of Object.entries(evidence)) {
    for (const era of ['c1200', 'c1346']) {
      const { note } = earlySiteRecord(sanNicoloId, era).properties
      for (const statement of shared) assert.match(note[locale], statement, era)
    }
    // Earlier cards may list the plan among the sources, but only with its c. 1346 scope, never as their own evidence.
    for (const era of ['c1100', 'c1120', 'c1160']) {
      const { properties, sources } = earlySiteRecord(sanNicoloId, era)
      assert.doesNotMatch(properties.note[locale], symbol, era)
      assert.match(sources['paolino-san-nicolo'].note[locale], scope, era)
      assert.match(earlyFeatureCard(sanNicoloId, era, undefined, locale), boats, era)
    }
  }
  for (const era of ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    const ids = earlySiteFeatures(era).features.map(({ properties }) => properties.id).filter(id => /lido-san-nicolo/.test(id))
    assert.ok(!ids.some(id => /tower|campanile/.test(id)), era)
  }
})

test('each San Nicolò witness keeps its own date in every edition', () => {
  const witnesses = {
    en: {
      relics: /after they arrived in December 1100.*editors doubt/,
      repairs: /repair decree of 1316.*finished before the relics were inspected on 3 May 1347.*decree itself has not been read/,
      channel: /infer a western service range.*boathouse channel.*No dated record places the channel at c\. 1100/,
    },
    it: {
      relics: /dopo il loro arrivo nel dicembre 1100.*curatori dubitano/,
      repairs: /decreto di riparazione del Maggior Consiglio del 1316.*conclusi prima della ricognizione delle reliquie del 3 maggio 1347.*decreto non è stato letto/,
      channel: /Ipotizzano un corpo occidentale.*cavana.*Nessun documento datato attesta la cavana intorno al 1100/,
    },
  }
  for (const era of ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    const { properties, sources } = earlySiteRecord(sanNicoloId, era)
    for (const [locale, { relics, repairs, channel }] of Object.entries(witnesses)) {
      const card = earlyFeatureCard(sanNicoloId, era, undefined, locale)
      for (const [id, statement] of [['translatio-nicolai-278', relics], ['corner-1758-san-nicolo', repairs], ['san-nicolo-history', channel]]) {
        assert.ok(properties.sourceIds.includes(id), `${era} ${id}`)
        assert.match(sources[id].note[locale], statement, `${era} ${locale} ${id}`)
        assert.ok(card.includes(sources[id].url), `${era} ${locale} ${id}`)
        assert.match(card, statement, `${era} ${locale} ${id}`)
      }
      // The fleet sailed in 1099 and the relics came on 6 December 1100, so 1099 dates neither the relics nor the tower.
      assert.doesNotMatch(sources['translatio-nicolai-278'].note[locale], /1099|1316|1347/, era)
      // The inspection of May 1347 dates no repair, and the works of 1316 belong to no edition before c. 1200's shared note.
      assert.doesNotMatch(properties.note[locale], /1099|1347/, era)
      if (['c1100', 'c1120', 'c1160'].includes(era)) assert.doesNotMatch(properties.note[locale], /1316/, era)
    }
  }
})

test('the San Nicolò model matches the surviving arcade line and has three separate east apses', () => {
  for (const era of ['c1200', 'c1346']) {
    const { features } = earlySiteFeatures(era)
    const landmark = earlySceneLandmarks(era, features).find(({ id }) => id === sanNicoloId)
    assert.equal(landmark.pickable, true)
    const front = maplibregl.MercatorCoordinate.fromLngLat(landmark.coordinate)
    const modernEastShoulder = maplibregl.MercatorCoordinate.fromLngLat([12.3817699, 45.4279001])
    const scale = front.meterInMercatorCoordinateUnits()
    const offset = new Vector3((modernEastShoulder.x - front.x) / scale, (front.y - modernEastShoulder.y) / scale, 0)
    offset.applyAxisAngle(new Vector3(0, 0, 1), landmark.bearing * Math.PI / 180)
    assert.ok(Math.abs(offset.x - 3.5) < 0.2)
    assert.ok(Math.abs(offset.y - 18.5) < 0.2)

    const ring = features.find(({ properties }) => properties.id === sanNicoloId).geometry.coordinates[0]
    assert.ok(!inRing([12.380852, 45.427925], ring))
    for (const overview of [true, false]) {
      const model = landmark.build(overview)
      const { min, max } = new Box3().setFromObject(model)
      assert.deepEqual(min.toArray(), [-7, 0, 0])
      assert.deepEqual(max.toArray(), [7, 21, 11])
      const topHit = (x, y) => new Raycaster(new Vector3(x, y, 15), new Vector3(0, 0, -1)).intersectObject(model)[0]?.point.z
      assert.equal(topHit(0, 12), 11)
      assert.ok(topHit(0, 20.9) > 9)
      assert.ok(topHit(5.25, 19.1) > 7 && topHit(-5.25, 19.1) > 7)
      assert.equal(topHit(-3.5, 18.8), undefined)
      assert.equal(topHit(3.5, 18.8), undefined)
      assert.equal(topHit(0, 21.1), undefined)
    }
  }
})
