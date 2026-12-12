import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { wallAt } from './support/tile-walls.js'
import { editionSlot } from '../src/evidence-editions.js'

const wallId = 'osm-19269730-b2739173ca103e06'
const inlandId = 'osm-19269730-3da0fd2de4db98aa'
const edition = '1913'
const editionIndex = editionSlot(edition)
const active = (part, index) => part.first <= index && part.last >= index
const section = /<details data-barbarigo-1913-evidence>[\s\S]*?<\/details>/
const tile = new URL('../public/city/tiles/16/35012/23462.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const parts = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).properties)
const palace = parts.filter(part => part.building_id === wallId)
const dated = palace.filter(part => active(part, editionIndex))
const walls = dated.filter(part => part.tier === 'wall')
const [wall] = walls

test('the 1913 Barbarigo card confines the depicted evidence to the lower Rio di San Polo façade', () => {
  assert.equal(walls.length, 1)
  assert.equal(wall.base, 0)
  assert.equal(wall.height, 12.4)
  assert.equal(wall.height_grade, 'C')
  assert.equal(wall.height_source, 'period-city-kept')
  for (const [locale, scope, depicted, unresolved, palette, record] of [
    ['en', /October 1912 autochrome shows the lower main façade.*comparison for the 1913 edition/,
      /B · Depicted<\/strong> · .*arched water portal, flanking oval openings, bracketed balcony, pale trim, muted grey-brown wall finish and dark grilles\.<\/p>/,
      /D · Unresolved<\/strong> · Exact colours, material composition, height and appearance in 1913 remain unresolved\. The upper façade, the roof and the Grand Canal wing are outside the frame\./,
      /Illustrative edition palette\. The materials and colour of this building remain unverified/,
      /second record of the same exposure/],
    ['it', /ottobre 1912 mostra la parte bassa del prospetto principale.*confronto per l’edizione del 1913/,
      /B · Raffigurato<\/strong> · .*portale ad arco sull’acqua, le aperture ovali ai lati, il balcone su mensole, le cornici chiare, la finitura grigio-bruna smorzata e le grate scure\.<\/p>/,
      /D · Da verificare<\/strong> · Restano da verificare le tinte esatte, la composizione dei materiali, l’altezza e l’aspetto nel 1913\. La parte alta del prospetto, la copertura e l’ala sul Canal Grande sono fuori campo\./,
      /Tavolozza indicativa dell’edizione\. Restano da verificare i materiali e il colore di questo edificio/,
      /seconda scheda della stessa ripresa/],
  ]) {
    const card = featureCard(edition, 'ordinary-building', locale, wall)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const pattern of [scope, depicted, unresolved, record]) assert.match(evidence, pattern)
    for (const phrase of ['Palazzo Barbarigo della Terrazza', 'Rio di San Polo', locale === 'en' ? '12.4 m' : '12,4 m',
      'A 4 020 S (IF56347)', 'A 71 252 XS (IF59412)', 'Musée départemental Albert-Kahn · CC0',
      '617a7a43cf8b8968b337e72a', '617a7a43cf8b8968b337f6e3', 'Didier Descouens',
      'Palazzo_Barbarigo_della_Terrazza_(Venice)_rio_san_Polo.jpg']) {
      assert.ok(evidence.includes(phrase), phrase)
    }
    assert.equal(evidence.match(/<strong>B · /g)?.length, 1)
    assert.doesNotMatch(evidence, /<strong>C · |style=/)
    assert.match(card.replace(section, ''), palette)
  }
})

test('the Barbarigo note stays off nearby walls, roof and ridge picks, inactive picks and other editions', () => {
  // The CTRN eaves now measure the inland stock wall below 20 m, so from 1846 its 1808 parcel stands there.
  const stock = parts.find(part => part.building_id === inlandId && part.tier === 'wall')
  const inland = wallAt([stock.building_lon, stock.building_lat], editionIndex)?.properties
  assert.match(inland.building_id, /^epfl1808-/)
  const upper = dated.filter(part => part.tier !== 'wall')
  const inactive = palace.filter(part => !active(part, editionIndex))
  assert.ok(inland)
  assert.deepEqual(upper.map(part => part.tier).sort(), ['ridge', 'roof'])
  assert.ok(inactive.some(part => part.tier === 'wall'))
  for (const locale of ['en', 'it']) {
    for (const pick of [inland, ...upper, ...inactive, { ...wall, base: 1 }, { ...wall, last: editionIndex - 1 }]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, pick), section)
    }
    assert.doesNotMatch(featureCard(edition, 'modern-water', locale, wall), section)
    for (const [index, era] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
      if (era === edition) continue
      // In 1846–c. 1886 the 1808 parcel at the palace anchor replaces the stock wall.
      const eraWall = palace.find(part => part.tier === 'wall' && active(part, index)) ??
        wallAt([wall.building_lon, wall.building_lat], index)?.properties
      assert.ok(eraWall, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, eraWall), section, era)
    }
  }
})
