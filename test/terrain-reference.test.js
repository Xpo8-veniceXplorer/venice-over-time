import assert from 'node:assert/strict'
import test from 'node:test'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { allPlaces, earlyEditionIds, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { copy } from '../src/copy.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlyStyle } from '../src/early-style.js'
import { readState, stateURL } from '../src/state.js'

test('all early editions share the terrain reference and can return to their dated state', () => {
  const eras = editions('en')
  for (const era of earlyEditionIds) {
    for (const view of ['flat', '3d']) {
      const cam = view === 'flat' ? '12.395,45.537,10.75,0,0' : '12.395,45.537,10.75,40,330'
      const origin = readState(`?era=${era}&view=${view}&cam=${cam}&water=high&reading=dorigo&inspect=date`, eras, allPlaces)
      const reference = { ...origin, terrainReference: true }
      const shared = stateURL(reference, 'https://example.org/it/')
      assert.equal(shared.searchParams.get('terrain'), '1500')
      assert.deepEqual(readState(shared.search, editions('it'), allPlaces), reference)

      const returned = stateURL({ ...reference, terrainReference: false }, shared.href)
      assert.equal(returned.searchParams.has('terrain'), false)
      assert.deepEqual(readState(returned.search, eras, allPlaces), origin)
    }
  }
  for (const query of ['?era=1500', '?era=1500&view=3d', '?era=today&from=c840', '?era=c840']) {
    const terrain = query === '?era=c840' ? 'invalid' : '1500'
    assert.deepEqual(readState(`${query}&terrain=${terrain}`, eras, allPlaces), readState(query, eras, allPlaces))
  }
})

test('both map views render the selected 1500 water scenario without dated site layers', () => {
  for (const flat of [false, true]) {
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle('c840', { flat, water, reading: 'dorigo', grade: 'date', terrainReference: true })
      const terrain = earlyLandscape('1500', water)
      assert.ok(terrain.features.length > 0)
      assert.deepEqual(validateStyleMin(style), [])
      assert.deepEqual(Object.keys(style.sources), ['early-landscape'])
      assert.deepEqual(style.sources['early-landscape'].data, terrain)
      assert.ok(style.layers.some(layer => layer.id === 'early-landscape-uncertainty'))
    }
  }
  assert.notDeepEqual(earlyLandscape('1500', 'low'), earlyLandscape('1500', 'high'))
  const restored = earlyStyle('c840', { reading: 'dorigo', water: 'high' })
  assert.ok(restored.sources['early-sites'].data.features.some(feature => feature.properties.id === 'ducal-first-dorigo'))
})

test('both readers identify the schematic reference, link to its sources and preserve the origin', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c840')
    const query = '?era=c840&view=flat&terrain=1500&water=high&reading=dorigo'
    const reference = readState(query, eras, allPlaces)
    const origin = { ...reference, terrainReference: false }
    const href = stateURL(origin, `https://example.org/${locale === 'it' ? 'it/' : ''}`).href
    const place = placeForEra(era, origin.place, locale)
    const observation = nearestObservation(place, era.year)
    const markup = earlyStory(era, place, observation, reference, locale, href)
    const t = copy[locale].early
    assert.ok(markup.includes(t.terrainNote))
    assert.ok(markup.includes(`${t.backFromTerrain} ${era.label}`))
    assert.ok(markup.includes(href.replaceAll('&', '&amp;')))
    assert.ok(markup.includes('value="high" selected'))
    assert.ok(!markup.includes('data-early-reading'))
    assert.ok(earlyStory(era, place, observation, origin, locale, href).includes('value="dorigo" selected'))

    const notes = earlyLandscapeCard('', era, reference, locale)
    assert.ok(notes.includes(t.terrainSources))
    assert.ok(notes.includes('https://www.clevelandart.org/art/1949.565'))
    assert.ok(notes.includes('https://doi.org/10.1007/s10584-017-1991-3'))
    const canal = earlyLandscape('1500', reference.water).features.find(feature => feature.properties.zone === 'grand-canal-1500')
    assert.ok(canal)
    const featureCard = earlyLandscapeCard(canal.properties.id, era, reference, locale)
    assert.ok(featureCard.includes(locale === 'it' ? 'Canal Grande' : 'Grand Canal'))
  }
})
