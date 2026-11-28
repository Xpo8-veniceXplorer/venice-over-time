import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySiteRecord } from '../src/early-sites.js'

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
