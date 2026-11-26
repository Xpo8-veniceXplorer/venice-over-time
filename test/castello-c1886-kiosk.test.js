import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import audit from '../public/reviews/district-audits/castello-c1886-kiosk.json' with { type: 'json' }
import draws from '../public/reviews/building-draws.json' with { type: 'json' }
import { castelloC1886KioskAudit, castelloC1886KioskOmission } from '../src/castello-c1886-kiosk.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const id = 'osm-1388002230-938f1cb6794c4f47'
const tiles = ['12/2188/1466', '13/4376/2932', '14/8753/5865', '15/17507/11730', '16/35014/23461']
const read = path => readFileSync(new URL('../public/' + path, import.meta.url))

test('Castello draw 32 retains its frozen anchor and opens a bilingual c. 1886 omission card', () => {
  const packet = draws.packets.find(packet => packet.area === 'castello' && packet.eraId === 'c1886')
  assert.equal(draws.run, 'source-verification-8058ed684a30-1')
  assert.deepEqual(packet.ordinary[31], [id, 12.341154, 45.437324])
  const site = audit.sites[id]
  for (const locale of ['en', 'it']) {
    const card = featureCard('c1886', id, locale)
    assert.equal(castelloC1886KioskOmission('c1886', id), site)
    assert.equal(featureCard('c1886', 'ordinary-building', locale, { building_id: id }), card)
    for (const field of ['title', 'observation', 'cadastres', 'inference', 'limits'])
      assert.ok(card.includes(site[field][locale]), field)
    assert.match(card, /<strong>C · [^<]+<\/strong>/)
    assert.ok(card.includes(`href="${castelloC1886KioskAudit.record}" download`))
    for (const source of audit.sources) assert.ok(card.includes(source.url))
  }
  for (const era of evidenceEditionIds.filter(era => era !== 'c1886'))
    assert.equal(castelloC1886KioskOmission(era, id), undefined)
})

test('Castello draw 32 wall, cap and detail roof are absent only in slot 4', () => {
  const slots = evidenceEditionIds.map((_, slot) => slot)
  for (const tile of tiles) {
    const layer = new VectorTile(new Pbf(read('city/tiles/' + tile + '.pbf'))).layers.buildings
    const target = Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
      .filter(properties => properties.building_id === id)
    for (const slot of slots) {
      const tiers = target.filter(({ first, last }) => first <= slot && slot <= last).map(({ tier }) => tier)
      assert.deepEqual(tiers, slot === 4 ? [] : ['wall', 'roof'], `${tile} slot ${slot}`)
    }
  }

  const batches = JSON.parse(gunzipSync(read('roofscape/0_0.json.gz')))
  const references = batch => Array.isArray(batch[5]) ? batch[5] : batch[6] ?? []
  const surveyed = batches.find(batch => batch[0] === 5 && references(batch).some(ref => ref[0] === id))
  const [, firstFace, faceCount, firstStroke, strokeCount, profile, eaves] =
    references(surveyed).find(ref => ref[0] === id)
  assert.deepEqual([faceCount, strokeCount, profile, eaves], [117, 18, 'unlocated', 7.2])
  const mesh = surveyed[3].slice(firstFace, firstFace + faceCount)
  const stroke = surveyed[4].slice(firstStroke, firstStroke + strokeCount)
  const contains = (array, sequence, stride) => array.some((value, index) =>
    index % stride === 0 && value === sequence[0] && sequence.every((part, offset) => array[index + offset] === part))
  for (const slot of slots) {
    const current = batches.filter(([first, last]) => first <= slot && slot <= last)
    assert.equal(current.some(batch => contains(batch[3], mesh, 9)), slot !== 4, `roof slot ${slot}`)
    assert.equal(current.some(batch => contains(batch[4], stroke, 6)), slot !== 4, `strokes slot ${slot}`)
  }
})
