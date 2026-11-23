import assert from 'node:assert/strict'
import test from 'node:test'
import { appearanceSection } from '../src/appearance-reader.js'
import { editions, places } from '../src/catalog.js'
import { evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { featureCard, reviewPanel, traceCard } from '../src/review-reader.js'
import { escape } from '../src/template.js'

const wall = { tier: 'wall', height: 10, building_id: 'osm-ordinary-sample' }
const section = /<details data-appearance-evidence>([\s\S]+)<\/dl><\/details>/
const row = (markup, label) => markup.split(`<dt>${label}</dt>`)[1]?.split('</dd>')[0]

test('ordinary building picks show localised materials, a swatch, façade and independent grades', () => {
  const appearance = appearanceFor('today', wall.building_id)
  for (const [locale, labels, descriptions] of [
    ['en', ['Wall material', 'Trim material', 'Roof material', 'Wall colour', 'Façade type'],
      ['Lime plaster', 'Istrian stone', 'Clay roof tiles', 'Illustrative colour inferred', 'Modern house']],
    ['it', ['Materiale dei muri', 'Materiale delle cornici', 'Materiale della copertura', 'Colore dei muri', 'Tipo di facciata'],
      ['Intonaco a calce', 'Pietra d’Istria', 'Coppi in cotto', 'Tinta indicativa dedotta', 'Casa contemporanea']],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, wall)
    const markup = card.match(section)?.[1]
    assert.ok(markup)
    assert.equal((card.split('<details data-appearance-evidence>')[0].match(/<dt>/g) ?? []).length, 6)
    assert.equal((markup.match(/<dt>/g) ?? []).length, 5)
    for (const [index, field] of Object.keys(appearance).entries()) {
      const fieldRow = row(markup, labels[index])
      assert.ok(fieldRow?.includes(descriptions[index]), labels[index])
      assert.match(fieldRow, /C · (Inferred|Inferito)/)
      for (const sourceId of appearance[field].sourceIds) {
        const { title, url } = periodAppearanceSources[sourceId]
        assert.ok(url.startsWith('https://'))
        assert.ok(fieldRow.includes(`href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(title[locale])}</a>`))
      }
    }
    assert.ok(row(markup, labels[3]).includes(`style="background:${appearance.colour.value}"`))
  }
})

test('the campanile pick shows its timber roof evidence and omits ordinary house fields', () => {
  const id = 'campanile-di-san-marco'
  for (const [locale, material, label] of [
    ['en', 'Timber · B · Depicted', 'Roof material'],
    ['it', 'Legno · B · Raffigurato', 'Materiale della copertura'],
  ]) {
    const markup = featureCard('1500', id, locale, { id }).match(section)?.[1]
    assert.ok(markup)
    assert.ok(row(markup, label).includes(material))
    assert.ok(row(markup, label).includes(escape(periodAppearanceSources['woodcut-1500'].url)))
    assert.doesNotMatch(markup, /Gothic house|Casa gotica|Wall colour|Colore dei muri/)
  }
})

test('measured brick and an inferred colour have their own grades and sources', () => {
  const appearance = appearanceFor('c540', 'torcello-port-warehouse-footing')
  const markup = appearanceSection(appearance, 'it', ['wall', 'colour'])
  assert.match(row(markup, 'Materiale dei muri'), /Laterizi romani di reimpiego · A · Misurato/)
  assert.match(row(markup, 'Colore dei muri'), /C · Inferito/)
  assert.ok(row(markup, 'Colore dei muri').includes(`style="background:${appearance.colour.value}"`))
})

test('the selected landmark in the review panel shows its own dated appearance evidence', () => {
  for (const locale of ['en', 'it']) {
    const id = 'campanile-di-san-marco'
    const era = editions(locale).find(era => era.id === '1500')
    const place = places.find(place => place.id === id)
    const trace = {
      id,
      label: { en: 'Published tracing', it: 'Tracciato pubblicato' },
      note: { en: 'A traced outline', it: 'Una sagoma tracciata' },
      grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, 'C'])),
      sourceIds: [],
    }
    assert.match(reviewPanel(era, place, places, 'appearance', locale), section)
    const excluded = [
      traceCard('1500', trace, {}, locale),
      featureCard('1500', 'modern-water', locale, { id: 'modern-water' }),
      featureCard('1500', 'rio-de-san-leonardo', locale, { id: 'rio-de-san-leonardo' }),
      featureCard('1500', 'santa-maria-della-salute', locale, { id: 'santa-maria-della-salute' }),
      featureCard('1500', 'ordinary-building', locale, { building_id: wall.building_id, appearance_grade: 'C' }),
      featureCard('1846', 'ordinary-building', locale, { ...wall, building_id: 'atlas-transport-1' }),
      featureCard('today', 'ordinary-building', locale, { ...wall, building_id: 'osm-813451654' }),
      featureCard('1997', 'ordinary-building', locale, { ...wall, building_id: 'osm-1388002230-a86c8f2c25ac6043' }),
    ]
    assert.equal(featureEvidence('1500', 'santa-maria-della-salute').state, 'absent')
    for (const card of excluded) {
      assert.ok(card.length)
      assert.doesNotMatch(card, section)
    }
  }
})

import { earlyFeatureCard } from '../src/early-reader.js'
test('the Altinum roof label and site record identify the illustration in both languages', () => {
  const id = 'altinum-episcopal-church'
  const appearance = appearanceFor('c540', id)
  const { url } = periodAppearanceSources['altinum-survey-flanged-tiles'] ?? {}
  for (const [locale, label, illustration] of [
    ['en', 'Roman flanged roof tiles (tegulae) · C · Inferred', /published excavation account leaves the hall’s exterior covering unresolved.*illustrates/],
    ['it', 'Tegole romane ad alette (tegulae) · C · Inferito', /resoconto di scavo lascia incerto il manto di copertura.*ricostruzione illustrativa/],
  ]) {
    const material = appearanceSection(appearance, locale, ['roof'])
    const record = earlyFeatureCard(id, 'c540', 'forlati', locale)
    assert.ok(material.includes(label), locale)
    assert.match(record, illustration)
    assert.match(record, /Greta Minato/)
    for (const card of [material, record]) assert.ok(card.includes(`href="${url}"`), locale)
  }
})
