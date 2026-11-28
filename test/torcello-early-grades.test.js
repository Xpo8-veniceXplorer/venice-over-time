import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'

test('the first church and baptistery at Torcello have inferred footprints and placeholder elevations only', () => {
  for (const era of ['c700', 'c840']) {
    for (const id of ['torcello-cathedral-first', 'torcello-baptistery-first']) {
      const { grades } = earlySiteRecord(id, era).properties
      assert.equal(grades.footprint, 'C', `${era}/${id}`)
      assert.equal(grades.position, 'C', `${era}/${id}`)
      assert.deepEqual([grades.height, grades.roof], ['D', 'D'], `${era}/${id}`)
    }
    for (const [locale, church, baptistery] of [
      ['en', /inside the later cathedral, on its axis \(C\).*could not be consulted online/, /simplified envelope centred on and sized to the mapped remains, and an octagonal exterior is one proposed form \(C\)/],
      ['it', /interno alla cattedrale successiva e allineato al suo asse \(C\).*consultare online/, /ingombro semplificato.*commisurato a essi; un perimetro esterno ottagonale è una delle forme proposte \(C\)/],
    ]) {
      assert.match(earlyFeatureCard('torcello-cathedral-first', era, undefined, locale), church)
      assert.match(earlyFeatureCard('torcello-baptistery-first', era, undefined, locale), baptistery)
    }
  }
})

test('the Torcello warehouse is dated to a possible sixth-century start in the reader and the plan', () => {
  const { properties, sources } = earlySiteRecord('torcello-port-warehouse', 'c540')
  assert.match(properties.note.en, /possible sixth-century start/)
  assert.match(properties.note.it, /possibile impianto nel VI secolo/)
  assert.ok(properties.sourceIds.includes('torcello-port-2018'))
  assert.match(sources['torcello-port-2018'].rights.en, /AD 500 to 600/)
  const plan = readFileSync(new URL('../docs/citywide-3d-delivery-plan.md', import.meta.url), 'utf8')
  assert.doesNotMatch(plan, /late 5th-century plinth warehouse/)
  assert.match(plan, /plinth warehouse, possibly begun in the 6th century/)
})

test('Torcello’s c. 700 evidence reuses the c. 540 plans, and the later complex has no placeholder grade', () => {
  const geometry = (id, era) => earlySiteFeatures(era).features.find(({ properties }) => properties.id === id).geometry
  assert.deepEqual(geometry('torcello-port-bank-evidence', 'c700'), geometry('torcello-port-bank', 'c540'))
  assert.deepEqual(geometry('torcello-canal-housing-evidence', 'c700'), geometry('torcello-port-warehouse', 'c540'))
  for (const id of ['torcello-port-bank-evidence', 'torcello-canal-housing-evidence']) {
    const { grades } = earlySiteRecord(id, 'c700').properties
    assert.deepEqual([grades.footprint, grades.date], ['C', 'C'], id)
  }
  for (const era of ['c1200', 'c1346']) {
    const { properties } = earlySiteRecord('torcello-baptistery', era)
    assert.equal(properties.kind, 'locator')
    assert.equal(geometry('torcello-baptistery', era).type, 'Point')
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' })
    for (const id of ['torcello-cathedral-orseolo', 'torcello-campanile', 'torcello-santa-fosca']) {
      const { roof } = appearanceFor(era, id)
      assert.deepEqual([roof.value, roof.grade], ['clay-roof-tile', 'C'], `${era}/${id}`)
      assert.ok(roof.sourceIds.some(key => key.endsWith('-iccd') && periodAppearanceSources[key].url), `${era}/${id}`)
    }
  }
  for (const [locale, label] of [['en', /state then is uncertain.*marks the known site with a label and draws no building/], ['it', /stato in quegli anni resta incerto.*segnala il sito con un’etichetta e non disegna alcun edificio/]]) {
    assert.match(earlyFeatureCard('torcello-baptistery', 'c1200', undefined, locale), label)
  }
})
