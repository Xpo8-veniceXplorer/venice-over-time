import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { copy } from '../src/copy.js'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlySiteRecord } from '../src/early-sites.js'
import { churchReadings, readState } from '../src/state.js'
import { escape } from '../src/template.js'

test('the reading selector shows each first church interpretation and its citations', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c840')
    for (const reading of churchReadings) {
      const state = readState(`?era=c840&place=basilica-di-san-marco&reading=${reading}`, eras, allPlaces)
      const place = placeForEra(era, state.place, locale)
      const markup = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/?era=c840')
      const { properties, sources } = earlySiteRecord(`ducal-first-${reading}`, era.id, reading)
      assert.ok(markup.includes('aria-describedby="early-reading-note"'))
      assert.ok(markup.includes(`value="${reading}" selected`))
      assert.ok(markup.includes(`<p id="early-reading-note">${escape(properties.note[locale])}</p>`))
      for (const id of properties.sourceIds) assert.ok(markup.includes(`href="${escape(sources[id].url)}"`))
    }
  }
})

test('sensitive terrain cards show the mapped class, uncertainty and localized datum', () => {
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(item => item.id === '421')
    const t = copy[locale].early
    for (const terrainReference of [false, true]) {
      const terrainId = terrainReference ? '1500' : era.id
      for (const water of ['low', 'working', 'high']) {
        const feature = earlyLandscape(terrainId, water).features.find(({ properties }) => properties.uncertain)
        assert.ok(feature)
        const markup = earlyLandscapeCard(feature.properties.id, era, { water, terrainReference }, locale)
        const description = t.landscapeKinds[feature.properties.classification] + ' · ' + t.landscapeKinds.uncertain
        assert.ok(markup.includes(`<p>${escape(description)}</p>`))
        assert.ok(markup.includes(`<p>${escape(t.waterDatum)}</p>`))
      }
    }
  }
})

test('terrain sources show the translated notes with their original citations', () => {
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(item => item.id === 'c840')
    const reference = { water: 'working', terrainReference: true }
    const panels = [
      [earlyLandscapeCard('', era, reference, locale), [
        'woodcut1500', 'sabbadino1546', 'sabbadino1556', 'sabbadino1557', ...earlySeaLevels['1500'].sourceIds,
      ]],
      [earlyEditionNotes(era, locale), earlySeaLevels[era.id].sourceIds],
    ]
    for (const [markup, sourceIds] of panels) {
      for (const id of sourceIds) {
        const { title, url, note } = earlyLandscapeSources[id]
        assert.ok(note[locale]?.trim(), `${id} is missing its ${locale} note`)
        assert.notEqual(note.en, note.it, id)
        assert.ok(markup.includes(`href="${escape(url)}" target="_blank" rel="noopener">${escape(title)}</a><p>${escape(note[locale])}</p>`), id)
      }
    }
  }
})

test('source notes link the license beside localized rights when available', () => {
  const citation = {
    title: 'Terrain source',
    url: 'https://example.org/terrain',
    rights: { en: 'Attribution required', it: 'Attribuzione richiesta' },
    licenseUrl: 'https://example.org/license?version=1&region=it',
  }
  for (const [locale, licenseLabel] of [['en', 'License'], ['it', 'Licenza']]) {
    const era = editions(locale).find(item => item.id === 'c540')
    const markup = earlyEditionNotes({ ...era, citations: [citation] }, locale)
    assert.ok(markup.includes(`<small>${citation.rights[locale]} · <a href="${escape(citation.licenseUrl)}" target="_blank" rel="noopener">${licenseLabel}</a></small>`))
  }
})
