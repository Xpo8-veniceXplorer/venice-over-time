import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { featureCard } from '../src/review-reader.js'

const id = 'osm-20901570-76246bef9cc7a54f'
const marker = /data-ponte-renier-frontage/
const draws = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
const tile = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/city/tiles/16/35011/23462.pbf', import.meta.url)))))
const layer = tile.layers.buildings
const features = Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
const wall = features.find(p => p.building_id === id && p.tier === 'wall' && p.first <= 3 && p.last >= 3)

test('Ponte Renier chooser draw resolves to the released base wall and bilingual reader', () => {
  const packet = draws.packets.find(p => p.eraId === 'c1863' && p.area === 'dorsoduro')
  assert.deepEqual(packet.ordinary[2], [id, 12.323393, 45.435149])
  assert.equal(wall.base, 0)
  for (const [locale, text] of [
    ['en', 'The Austrian cadastre shows a building fronting the canal on lot 941, just north of Ponte Renier. Its correspondence with this frontage around 1863 is inferred. The exact wall line, height and appearance at that date remain uncertain. The 2008 and 2015 photographs show the façade on those dates.'],
    ['it', 'Il catasto austriaco mostra un edificio affacciato sul rio nella particella 941, subito a nord del ponte Renier. La corrispondenza con questo fronte intorno al 1863 è dedotta. Restano incerti l’allineamento esatto del muro, l’altezza e l’aspetto a quella data. Le fotografie del 2008 e del 2015 documentano la facciata a quelle date.'],
  ]) {
    const card = featureCard('c1863', 'ordinary-building', locale, wall)
    assert.match(card, marker)
    assert.ok(card.includes(text))
    const section = card.split('<details data-ponte-renier-frontage>')[1].split('</details>')[0]
    assert.match(section, /C ·/)
    assert.match(section, /D ·/)
    assert.equal((section.match(/target="_blank"/g) ?? []).length, 3)
    assert.equal((section.match(/class="research-link" href="research\/\?source=/g) ?? []).length, 3)
  }
})

test('Ponte Renier evidence excludes other editions, neighboring proxy and non-base surfaces', () => {
  for (const locale of ['en', 'it']) {
    for (const era of ['1846', 'c1886', '1913', '1997', 'today']) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), marker)
    }
    for (const properties of [
      { ...wall, building_id: 'osm-20901570-a1c8e94ca43109b5' },
      { ...wall, tier: 'roof' }, { ...wall, tier: 'ridge' }, { ...wall, base: 4 },
      { ...wall, first: 4 }, { ...wall, last: 2 },
    ]) assert.doesNotMatch(featureCard('c1863', 'ordinary-building', locale, properties), marker)
  }
})
