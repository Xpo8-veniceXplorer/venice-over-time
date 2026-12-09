import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { Box3, Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { cityStyle } from '../src/city-style.js'
import { featureCard } from '../src/review-reader.js'
import { sanGiorgioCrossingId } from '../src/san-giorgio-1913.js'

globalThis.location ??= new URL('https://example.com')
const readAsset = path => readFileSync(new URL('../public/' + path, import.meta.url))
const tower = 'osm-3978244592-6130e9187370a4aa'

function stockAt(tile, era, grade = '') {
  const { buildings } = new VectorTile(new Pbf(readAsset('city/tiles/' + tile + '.pbf'))).layers
  const crossing = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
    .filter(({ properties }) => properties.building_id === sanGiorgioCrossingId)
  const matching = cityStyle(era, { grade }).layers
    .filter(layer => layer.id === 'city-buildings' || layer.id === 'city-roofs')
    .flatMap(layer => crossing.filter(feature => featureFilter(layer.filter).filter({ zoom: 16 }, feature)))
  return matching.map(({ properties: p }) => [p.tier, p.base, p.height, p.height_source])
}

test('the 1913 map retains the crossing footprint below the drum and removes the stock cap at every tile zoom', () => {
  for (const tile of ['12/2188/1466', '13/4376/2932', '14/8753/5865', '15/17507/11731', '16/35015/23463']) {
    for (const grade of ['', 'height']) {
      assert.deepEqual(stockAt(tile, '1913', grade), [['wall', 0, 24, 'san-giorgio-1913-crossing']])
    }
    // Outside the 1808 cadastre the church components keep their Today height before 1997. The landmark
    // silhouette keeps its tagged 40 m massing in 1997 and Today, no longer capped at 38 m, with the pipeline evidence.
    for (const edition of ['1500', 'c1886']) {
      assert.deepEqual(stockAt(tile, edition), [['wall', 0, 40, 'period-city-typology'], ['roof', 40, 40.95, undefined]])
    }
    for (const [edition, source] of [['1997', 'period-city-1997'], ['today', 'period-city-today']]) {
      assert.deepEqual(stockAt(tile, edition), [['wall', 0, 40, source], ['roof', 40, 40.95, undefined]])
    }
  }
})

test('the detailed roof layer omits the dome proxy and draws the campanile taper in 1913', () => {
  const groups = JSON.parse(gunzipSync(readAsset('roofscape/540_-1080.json.gz')))
  function nearbyTriangles(slot, x, y, radius) {
    let count = 0
    for (const [first, last, , faces] of groups) {
      if (slot < first || slot > last) continue
      for (let i = 0; i < faces.length; i += 9) {
        if (faces[i + 2] >= 606 && Math.hypot(faces[i] - x, faces[i + 1] - y) < radius) count++
      }
    }
    return count
  }
  assert.deepEqual([4, 5, 6, 7].map(slot => nearbyTriangles(slot, 1605, 7335, 144)), [81, 0, 81, 81])
  // The 1970 model's taper stands from 1846, as in 1997 and Today.
  assert.deepEqual([2, 5, 6].map(slot => nearbyTriangles(slot, 2363, 7467, 90) > 0), [true, true, true])
})

test('both detail levels share a drum, curved shell and separate lantern over the mapped crossing', () => {
  const landmark = era => landmarkDefinitions(era).find(({ id }) => id === sanGiorgioCrossingId)
  for (const era of ['1500', 'c1886', '1997', 'today']) assert.equal(landmark(era), undefined)
  const definition = landmark('1913')
  assert.deepEqual(definition.coordinate, [12.343206, 45.429410])
  assert.ok(definition.checkExtrusions)
  const counts = []
  for (const overview of [true, false]) {
    const model = definition.build(overview)
    const bounds = new Box3().setFromObject(model)
    assert.ok(bounds.min.z < 24 && bounds.min.z > 23.9)
    assert.equal(bounds.max.z, 41)
    const ray = z => new Raycaster(new Vector3(0, 10, z), new Vector3(0, -1, 0)).intersectObject(model, true)[0]
    assert.ok(ray(28.1).point.y > 7)
    assert.ok(ray(32).point.y < ray(30).point.y)
    assert.ok(ray(35.5).point.y < 2)
    assert.ok(ray(36.5).point.y < 1.9)
    assert.ok(ray(40.5).point.y < 1)
    assert.equal(ray(41.2), undefined)
    counts.push(model.children.reduce((total, mesh) => total + mesh.geometry.attributes.position.count / 3, 0))
  }
  assert.ok(counts[0] < counts[1] && counts[1] < 1800)
})

test('both card entry points explain the measurements, uncertainty and 1913 applicability in English and Italian', () => {
  for (const [locale, expected] of [
    ['en', ['crossing dome and lantern', '35–36 m', '40–42 m', 'approximate local exterior grade', '1783 section',
      '28.2, 35.8 and 41.2 m', '1970 south elevation', 'pre-1900 photograph', '1918', 'absolute height', 'breakwater alignment']],
    ['it', ['Cupola della crociera e lanterna', '35–36 m', '40–42 m', 'piano di campagna locale approssimativo',
      'sezione del 1783', '28,2, 35,8 e 41,2 m', 'prospetto sud del 1970', 'anteriore al 1900', '1918',
      'altezza assoluta', 'tracciato occidentale del frangiflutti']],
  ]) {
    const card = featureCard('1913', sanGiorgioCrossingId, locale, { id: sanGiorgioCrossingId })
    for (const value of [...expected, sanGiorgioCrossingId, '8557', 'RP-F-F02135', 'IF56504']) assert.ok(card.includes(value), value)
    const wall = featureCard('1913', 'ordinary-building', locale, { building_id: sanGiorgioCrossingId, height_grade: 'C' })
    for (const value of expected) assert.ok(wall.includes(value), value)
    assert.ok(!featureCard('1997', 'ordinary-building', locale, { building_id: sanGiorgioCrossingId }).includes('8557'))
    assert.ok(!featureCard('1913', 'ordinary-building', locale, { building_id: tower }).includes('8557'))
  }

  const { packets } = JSON.parse(readAsset('reviews/building-draws.json'))
  const { ordinary } = packets.find(({ eraId, area }) => eraId === '1913' && area === 'san-marco')
  assert.equal(ordinary.length, 41)
  assert.deepEqual([6, 11, 13, 16, 25, 39].map(n => ordinary[n - 1]), [
    ['osm-8136074620-37c1bc75d17e1206', 12.343806, 45.42928],
    ['osm-21069800-f3b950f125753f8f', 12.343755, 45.42944],
    ['osm-21069800-e734193749586f27', 12.343227, 45.429144],
    ['osm-1187146480-1320550f31cff16c', 12.345708, 45.428606],
    ['osm-19269730-a5cefa7aa6d2f708', 12.344009, 45.429594],
    ['osm-19270040-af8ec0097bbbd802', 12.342965, 45.429758],
  ])
})

test('the 1846–1913 tower card carries the 1970 survey back with Levi’s date and report', () => {
  // The tower completed in 1791 stands from 1846 (san-marco-1846-independent-final.json, san-giorgio-tower).
  for (const id of [tower, 'osm-7772233822-b93d68e722cba9d2']) {
    for (const [locale, expected] of [
      ['en', ['24 December 1791', 'about 63 m', 'without naming the measurement endpoints', '56–57 m', '69–70.5 m', 'ZMPS',
        '5.8 m above Levi', 'height and roof are both grade D', 'appearance stays D']],
      ['it', ['24 dicembre 1791', 'circa 63 m', 'senza specificare i punti di riferimento', '56–57 m', '69–70,5 m', 'ZMPS',
        '5,8 m sopra la misura di Levi', 'entrambe grado D', 'l’aspetto resta D']],
    ]) {
      const model = { building_id: id, height_source: 'san-giorgio-1970-local-model', height_grade: 'D', roof_grade: 'D' }
      for (const era of ['1846', 'c1863', 'c1886', '1913']) {
        const card = featureCard(era, 'ordinary-building', locale, model)
        for (const text of [...expected, 'Cesare Augusto Levi', 'icampanilidivene00levi/page/n43', 'R0000084',
          'immagine.php?id=8550', 'R0000083', 'immagine.php?id=8547', id]) assert.ok(card.includes(text), `${era} ${text}`)
      }
      // 1997 and Today keep their own card. Before 1791, and on the stock walls, no tower card applies.
      for (const era of ['1997', 'today']) assert.ok(!featureCard(era, 'ordinary-building', locale, model).includes(expected[0]), era)
      for (const era of ['1500', 'c1729']) assert.ok(!featureCard(era, 'ordinary-building', locale, model).includes('ZMPS'), era)
      const stock = { building_id: id, height_source: 'atlas-modern-massing', height_grade: 'D' }
      assert.ok(!featureCard('1913', 'ordinary-building', locale, stock).includes('icampanilidivene00levi/page/n43'))
      assert.ok(!featureCard('1913', 'ordinary-building', locale, { building_id: sanGiorgioCrossingId }).includes('icampanilidivene00levi/page/n43'))
    }
  }
})
