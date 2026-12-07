import assert from 'node:assert/strict'
import test from 'node:test'
import giudeccaModern from '../research/data/district-work/giudecca-modern.json' with { type: 'json' }
import { appearanceSection } from '../src/appearance-reader.js'
import { editions, places } from '../src/catalog.js'
import { wallTone } from '../src/city-tones.js'
import { evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { featureCard, reviewPanel, traceCard } from '../src/review-reader.js'
import { escape } from '../src/template.js'

const wall = { tier: 'wall', height: 10, building_id: 'osm-ordinary-sample' }
const section = /<details data-appearance-evidence>([\s\S]+)<\/dl><\/details>/
const row = (markup, label) => markup.split(`<dt>${label}</dt>`)[1]?.split('</dd>')[0]

test('ordinary building picks show localised materials, a swatch, façade and independent grades', () => {
  const rialto = { ...wall, building_id: 'osm-ordinary-sample-a', base: 0, first: 0, last: 7,
    building_lon: 12.3356, building_lat: 45.438, height_source: 'atlas-modern-massing' }
  const appearance = appearanceFor('today', rialto.building_id, rialto)
  for (const [locale, labels, descriptions] of [
    ['en', ['Wall material', 'Trim material', 'Roof material', 'Wall colour', 'Façade type'],
      ['Lime plaster', 'Istrian stone', 'Clay roof tiles', 'Illustrative finish inferred', 'Modern house']],
    ['it', ['Materiale dei muri', 'Materiale delle cornici', 'Materiale della copertura', 'Colore dei muri', 'Tipo di facciata'],
      ['Intonaco a calce', 'Pietra d’Istria', 'Coppi in cotto', 'Finitura indicativa dedotta', 'Casa contemporanea']],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, rialto)
    const markup = card.match(section)?.[1]
    assert.ok(markup)
    assert.equal((card.split('<details data-appearance-evidence>')[0].match(/<dt>/g) ?? []).length, 6)
    assert.equal((markup.match(/<dt>/g) ?? []).length, 5)
    for (const [index, field] of ['wall', 'trim', 'roof', 'colour', 'facade'].entries()) {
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

test('residential frontage and the edition palette disclose different evidence in both languages', () => {
  // The stock outline that carries CTRN 2842401's eaves in Today.
  const house = { ...wall, building_id: 'osm-18041640-9432c0d4688148a9', base: 0, first: 7, last: 7,
    height_source: 'period-city-today' }
  for (const [locale, type, analogy, date, palette] of [
    ['en', /Residential frontage · C · Inferred/, /The regular openings use Sacca Fisola as a comparison/,
      /construction date is unverified/, /Illustrative edition palette/],
    ['it', /Fronte residenziale · C · Inferito/, /prendono a confronto gli edifici di Sacca Fisola/,
      /La data di costruzione dell’edificio resta da verificare/, /Tavolozza indicativa dell’edizione/],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, house)
    assert.match(card, type)
    assert.match(card, analogy)
    assert.match(card, date)
    const buildingId = 'osm-unmatched-c8'
    const fallback = featureCard('today', 'ordinary-building', locale, { ...house, building_id: buildingId })
    assert.doesNotMatch(fallback, /Residential frontage|Fronte residenziale/)
    assert.match(fallback, /House \(casa\) · C · Inferred|Casa · C · Inferito/)
    assert.match(fallback, palette)
    const colourRow = row(fallback, locale === 'en' ? 'Wall colour' : 'Colore dei muri')
    const roofRow = row(fallback, locale === 'en' ? 'Roof material' : 'Materiale della copertura')
    const { colour, roof } = appearanceFor('today')
    const swatch = wallTone('today', buildingId).colour
    assert.notEqual(swatch, colour.value)
    assert.ok(colourRow.includes(`style="background:${swatch}"`))
    for (const [fieldRow, field] of [[colourRow, colour], [roofRow, roof]]) {
      assert.match(fieldRow, /C · (Inferred|Inferito)/)
      assert.ok(fieldRow.includes(escape(field.note[locale])))
      assert.ok(fieldRow.includes(escape(periodAppearanceSources[field.sourceIds[0]].url)))
    }
  }
})

test('the flat ex-Fregnan tracing discloses comparison colour and the unresolved 1997 shade', () => {
  const id = 'giudecca-ex-fregnan-lot-1-ctrn-2826073-1997'
  const trace = giudeccaModern.features.find(feature => feature.properties.id === id).properties
  for (const [locale, comparison, exact] of [
    ['en', /B · .*comparison image/, /D · .*17 September 1997/],
    ['it', /B · .*immagine di confronto/, /D · .*17 settembre 1997/],
  ]) {
    const card = traceCard('1997', trace, giudeccaModern.sources, locale)
    assert.match(card, /data-roof-colour-evidence/)
    assert.match(card, comparison)
    assert.match(card, exact)
    assert.doesNotMatch(card, /C · Inferred muted|C · Famiglia cromatica/)
    assert.doesNotMatch(traceCard('today', trace, giudeccaModern.sources, locale), /data-roof-colour-evidence/)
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
    assert.equal(featureEvidence('1500', 'santa-maria-della-salute').state, 'inferred')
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
    ['en', 'Roman flanged roof tiles (tegulae) · C · Inferred', /The exterior covering remains unresolved\. The illustrative terracotta finish .* without a demonstrated association with this hall\./],
    ['it', 'Tegole romane ad alette (tegulae) · C · Inferito', /Il manto di copertura esterno resta incerto\. La finitura illustrativa in terracotta .* senza un’associazione dimostrata con questa aula\./],
  ]) {
    const material = appearanceSection(appearance, locale, ['roof'])
    const record = earlyFeatureCard(id, 'c540', 'forlati', locale)
    assert.ok(material.includes(label), locale)
    assert.match(record, illustration)
    assert.match(record, /Greta Minato/)
    for (const card of [material, record]) assert.ok(card.includes(`href="${url}"`), locale)
  }
})

test('Accademia shows dated bridge materials and keeps the colour swatch inferred', () => {
  const id = 'ponte-dell-accademia'
  for (const [locale, material, colour, iron, timber, inferred, coating, atlas] of [
    ['en', 'Visible bridge material', 'Bridge colour', 'Iron · B · Depicted', 'Timber · B · Depicted', 'C · Inferred',
      'The atlas uses this dark colour for illustration. The historic coating colour is unknown.', 'Venice atlas display palette'],
    ['it', 'Materiale visibile del ponte', 'Colore del ponte', 'Ferro · B · Raffigurato', 'Legno · B · Raffigurato', 'C · Inferito',
      'L’atlante usa questa tinta scura a scopo illustrativo. Il colore della verniciatura d’epoca è ignoto.', 'Tavolozza dell’atlante di Venezia'],
  ]) {
    const timeline = editions(locale)
    const place = places.find(place => place.id === id)
    for (const era of ['1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
      const card = featureCard(era, id, locale, { id })
      const panel = reviewPanel(timeline.find(edition => edition.id === era), place, places, 'appearance', locale)
      assert.ok(panel.includes(card), era)
      if (era === '1846') {
        assert.doesNotMatch(card, section)
        assert.doesNotMatch(panel, section)
        continue
      }
      const markup = card.match(section)?.[1]
      assert.ok(markup, era)
      const ironPhase = ['c1863', 'c1886', '1913'].includes(era)
      assert.ok(row(markup, material)?.includes(ironPhase ? iron : timber), era)
      assert.ok(row(markup, material)?.includes(periodAppearanceSources['accademia-revellini'].url), era)
      const swatch = row(markup, colour)
      assert.ok(swatch?.includes(inferred), era)
      assert.ok(swatch.includes(ironPhase ? '#555b59' : '#8a684b'), era)
      if (ironPhase) {
        assert.ok(swatch.includes(`<ul><li>${atlas}</li></ul>`), era)
        assert.ok(swatch.includes(coating), era)
      } else {
        const source = era === '1997' ? 'accademia-revellini' : 'accademia-2015-photo'
        assert.ok(swatch.includes(`href="${escape(periodAppearanceSources[source].url)}"`), era)
      }
    }
  }
})

test('the Altinum card confines observed trachyte to the foundation and infers the floor and walls', () => {
  const id = 'altinum-episcopal-church'
  for (const [locale, foundation, colour, floor, wall, mosaic, masonry, observed, schematic] of [
    ['en', 'Southwest foundation material', 'Foundation display colour', 'Hall floor material', 'Wall material', 'Mosaic · C', 'Masonry · C', 'Observed', /4 m corner patch and 0\.45 m display band are schematic/],
    ['it', 'Materiale della fondazione sud-occidentale', 'Tinta illustrativa della fondazione', 'Materiale del pavimento dell’aula', 'Materiale dei muri', 'Mosaico · C', 'Muratura · C', 'Osservato', /riquadro di 4 m e la fascia di 0,45 m sono schematici/],
  ]) {
    const markup = earlyFeatureCard(id, 'c540', 'forlati', locale)
    assert.match(row(markup, foundation), /trachyt|trachit/)
    assert.ok(row(markup, foundation).includes(' · A · ' + observed))
    assert.match(row(markup, foundation), schematic)
    assert.equal((markup.match(/ · A · /g) ?? []).length, 1)
    assert.match(row(markup, colour), /#645f59.* · C · /)
    assert.ok(row(markup, wall).includes(masonry), row(markup, wall))
    assert.ok(row(markup, floor).includes(mosaic), row(markup, floor))
    assert.match(row(markup, floor), /3001060\.htm/)
    assert.match(row(markup, floor), /90695/)
  }
})

test('the Rialto civic roof card explains the two historical coppi finishes in both languages', () => {
  const civic = { ...wall, building_id: 'osm-20223010-54bfc881731a438c' }
  for (const locale of ['en', 'it']) {
    for (const era of ['1500', 'c1729']) {
      const roof = appearanceFor(era, civic.building_id).roof
      const markup = featureCard(era, 'ordinary-building', locale, civic).match(section)?.[1]
      assert.ok(markup)
      assert.equal((markup.match(/<dt>/g) ?? []).length, 1)
      assert.ok(markup.includes(locale === 'it' ? 'Coppi in cotto' : 'Clay roof tiles'))
      assert.match(markup, /C · (Inferred|Inferito)/)
      for (const id of roof.sourceIds) assert.ok(markup.includes(escape(periodAppearanceSources[id].url)))
    }
    assert.doesNotMatch(featureCard('1846', 'ordinary-building', locale, civic), section)
    const neighbor = { ...civic, building_id: 'osm-19269730-0e239830214b33d2' }
    assert.doesNotMatch(featureCard('1500', 'ordinary-building', locale, neighbor), section)
  }
})
