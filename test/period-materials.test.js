import assert from 'node:assert/strict'
import test from 'node:test'
import data from '../research/data/period-appearance.json' with { type: 'json' }
import { editions } from '../src/catalog.js'
import { donatoId } from '../src/murano-donato.js'
import { appearanceFieldsFor, appearanceFor, periodAppearanceSources, periodMaterials } from '../src/period-materials.js'

const timeline = editions('en')
const years = new Map(timeline.map(({ id, year }) => [id, year]))
const materials = ['wall', 'trim', 'roof']
const fields = [...materials, 'colour', 'facade']
const colourSources = new Set(['painting', 'mosaic', 'colour-photo'])
const hex = /^#[0-9a-f]{6}$/

test('the physical palette and bilingual source catalogue are usable without a renderer', () => {
  assert.ok(Object.hasOwn(periodMaterials, 'patinated-bronze'))
  for (const [id, material] of Object.entries(periodMaterials)) {
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/)
    assert.match(material.baseColor, hex)
    assert.ok(Number.isInteger(material.firstYear), id)
    for (const name of ['roughness', 'metalness']) {
      assert.equal(typeof material[name], 'number', id)
      assert.ok(material[name] >= 0 && material[name] <= 1, id)
    }
  }

  for (const [id, source] of Object.entries(periodAppearanceSources)) {
    if (source.kind !== 'reconstruction' || source.url !== '') {
      assert.equal(new URL(source.url).protocol, 'https:', id)
    }
    for (const field of ['title', 'note']) {
      for (const locale of ['en', 'it']) assert.ok(source[field][locale].trim(), id)
    }
  }
})

test('every catalogue edition has independently sourced grade-C house defaults', () => {
  assert.equal(timeline.length, 20)
  assert.deepEqual(Object.keys(data.editions).sort(), [...years.keys()].sort())

  for (const { id } of timeline) {
    const appearance = appearanceFor(id)
    assert.deepEqual(Object.keys(appearance), fields)
    assert.ok(Object.values(appearance).every(field => field.grade === 'C'), id)
    assert.match(appearance.facade.value, /-house$/)
    assert.deepEqual(appearance, appearanceFor(id, 'unregistered-house'))
    assert.deepEqual(appearance, appearanceFor(id, 'constructor'))
    assert.deepEqual(appearanceFieldsFor(id, 'unregistered-house'), [])
  }
  assert.throws(() => appearanceFor('c1300'), RangeError)
})

test('dates and source scope hold for every resolved feature and appearance field', () => {
  for (const [buildingId, records] of Object.entries(data.overrides)) {
    const editions = records.flatMap(record => record.eraIds)
    assert.equal(new Set(editions).size, editions.length, buildingId)
    for (const eraId of editions) assert.ok(years.has(eraId), eraId)
  }

  for (const { id, year } of timeline) {
    for (const buildingId of [undefined, donatoId, ...Object.keys(data.overrides)]) {
      const context = [id, buildingId].filter(Boolean).join(' / ')
      const appearance = appearanceFor(id, buildingId)
      for (const field of [...materials, 'foundation', 'floor'].filter(field => appearance[field])) {
        const material = periodMaterials[appearance[field].value]
        assert.ok(material && material.firstYear <= year, [context, field].join(' / '))
      }
      assert.match(appearance.colour.value, hex, context)
      if (year < 900) {
        const grade = appearance.roof.value === 'unspecified' ? 'D' : 'C'
        assert.equal(appearance.roof.grade, grade, context)
        assert.ok(['C', 'D'].includes(appearance.colour.grade), context)
        assert.notEqual(appearance.roof.value, 'clay-roof-tile', context)
      }
      if (year < 1250) assert.notEqual(appearance.facade.value, 'gothic-house', context)

      for (const [field, evidence] of Object.entries(appearance)) {
        assert.match(evidence.grade, /^[ABCD]$/, context)
        assert.ok(evidence.sourceIds.length, context)
        for (const sourceId of evidence.sourceIds) {
          const source = periodAppearanceSources[sourceId]
          assert.ok(source, sourceId)
          if (field === 'colour') assert.notEqual(source.kind, 'monochrome', context)
          if (evidence.grade === 'C' || evidence.grade === 'D') continue

          assert.equal(source.scope?.buildingId, buildingId, sourceId)
          assert.ok(source.scope?.eraIds.includes(id), sourceId)
          assert.ok(source.scope?.fields.includes(field), sourceId)
          if (field === 'colour') {
            assert.equal(evidence.grade, 'B', context)
            assert.ok(colourSources.has(source.kind), sourceId)
          }
          if (evidence.grade === 'A') {
            assert.equal(source.kind, 'excavation', sourceId)
            assert.ok(['wall', 'trim', 'foundation'].includes(field), sourceId)
          }
        }
      }
    }
  }
})

test('excavated material stays with the excavated part and leaves colour inferred', () => {
  const footing = appearanceFor('c700', 'torcello-port-warehouse-footing')
  const warehouse = appearanceFor('c700', 'torcello-port-warehouse')
  const courtyard = appearanceFor('c540', 'lio-piccolo-brick-courtyard')
  assert.deepEqual(footing.wall, {
    value: 'reused-roman-brick', grade: 'A', sourceIds: ['torcello-scavata-area-5000'],
  })
  assert.equal(warehouse.wall.value, footing.wall.value)
  assert.equal(warehouse.wall.grade, 'C')
  // The warehouse was built after 540, so that edition keeps no material record for it.
  for (const id of ['torcello-port-warehouse-footing', 'torcello-port-warehouse'])
    assert.deepEqual(appearanceFieldsFor('c540', id), [], id)
  assert.equal(courtyard.wall.value, 'unspecified')
  assert.equal(courtyard.wall.grade, 'D')
  assert.equal(courtyard.colour.grade, 'C')
  assert.equal(courtyard.colour.value, periodMaterials[courtyard.wall.value].baseColor)
  assert.equal(appearanceFor('c700', 'lio-piccolo-brick-courtyard').wall.grade, 'C')
  assert.deepEqual(appearanceFieldsFor('c540', 'lio-piccolo-brick-courtyard'), ['wall', 'colour', 'facade'])
  assert.deepEqual(appearanceFieldsFor('c700', 'lio-piccolo-brick-courtyard'), [])
})

test('only the c. 540 mainland episcopal hall uses illustrative Roman flanged tiles', () => {
  const id = 'altinum-episcopal-church'
  const tile = 'roman-flanged-roof-tile'
  const { note, ...material } = appearanceFor('c540', id).roof
  assert.deepEqual(material, {
    value: tile, grade: 'C', sourceIds: ['altinum-late-church', 'altinum-survey-flanged-tiles'],
  })
  assert.match(note.en, /original roof covering remains unknown/)
  assert.match(note.it, /manto originario dell’aula resta ignoto/)
  assert.ok(appearanceFieldsFor('c540', id).includes('roof'))
  for (const { id: eraId } of timeline.filter(era => era.id !== 'c540')) {
    assert.ok(!appearanceFieldsFor(eraId, id).includes('roof'), eraId)
    assert.notEqual(appearanceFor(eraId, id).roof.value, tile, eraId)
  }
  assert.equal(appearanceFor('c540').roof.value, 'reed-thatch')
  assert.equal(appearanceFor('c540', 'torcello-north-timber-houses').roof.value, 'reed-thatch')
  assert.equal(appearanceFor('today').roof.value, 'clay-roof-tile')
})

test('dated landmark choices keep brick domes, the provisional campanile cap and the earlier Fondaco', () => {
  assert.equal(appearanceFor('c1200', 'ducal-basilica').roof.value, 'altinella-brick')
  assert.equal(appearanceFor('c1346', 'ducal-basilica').roof.value, 'lead')
  assert.equal(appearanceFor('c1346', 'ducal-basilica-west-marble').colour.grade, 'B')
  assert.equal(appearanceFor('c1346', 'ducal-basilica').colour.grade, 'C')

  const campanile = appearanceFor('1500', 'campanile-di-san-marco')
  assert.equal(campanile.roof.value, 'timber')
  assert.equal(campanile.roof.grade, 'B')
  assert.ok(campanile.roof.sourceIds.includes('woodcut-1500'))
  assert.equal(campanile.colour.grade, 'C')

  assert.equal(appearanceFor('1500', 'fondaco-dei-tedeschi').facade.value, 'none')
})

test('Rialto uses three exact views with independent grade-C roof inferences', () => {
  const id = 'ponte-di-rialto'
  const timber = appearanceFor('1500', id)
  assert.equal(timber.wall.value, 'timber')
  assert.equal(timber.facade.value, 'rialto-timber-bridge')
  assert.equal(timber.trim.grade, 'B')
  assert.equal(timber.roof.value, 'shingle')
  assert.deepEqual(timber.colour.sourceIds, ['carpaccio-rialto'])

  const stone = appearanceFor('c1729', id)
  assert.equal(stone.wall.value, 'istrian-stone')
  assert.equal(stone.facade.value, 'rialto-stone-bridge')
  assert.deepEqual(stone.colour.sourceIds, ['rialto-canaletto-pma'])

  const today = appearanceFor('today', id)
  assert.equal(today.wall.value, 'istrian-stone')
  assert.equal(today.roof.value, 'sheet-metal')
  assert.deepEqual(today.roof.sourceIds, ['rialto-arendt-2024'])
  assert.deepEqual(today.colour.sourceIds, ['rialto-sirac-2024'])

  assert.equal(timber.wall.grade, 'B')
  assert.equal(stone.wall.grade, 'C')
  assert.equal(today.wall.grade, 'C')
  for (const appearance of [timber, stone, today]) {
    assert.equal(appearance.colour.grade, 'B')
    assert.equal(appearance.facade.grade, 'B')
    assert.equal(appearance.roof.grade, 'C')
  }
  assert.equal(appearanceFor('1846', id).colour.grade, 'C')
  assert.equal(appearanceFor('c1729', 'rialto-neighbour').colour.grade, 'C')
})
