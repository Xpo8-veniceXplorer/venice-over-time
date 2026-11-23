import assert from 'node:assert/strict'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { traceAssets } from '../scripts/district-tracings.mjs'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces } from '../src/district-tracings.js'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'

test('tracings publish searchable date ranges, local polygons and clickable source records', () => {
  const lng = 12.33, lat = 45.44
  const shape = { type:'Feature', properties:{
    id:'san-polo-test',first:1,last:1,kind:'block',height:0,label:{en:'Sample',it:'Esempio'},
    note:{en:'Fixture',it:'Campione'}, grades:{position:'C',footprint:'B',height:'D',roof:'D',appearance:'D',date:'B'},
    sourceIds:['test'],
  }, geometry: { type:'Polygon', coordinates:[[[lng,lat],[lng+.001,lat],[lng+.001,lat+.001],[lng,lat]]]} }
  const sample = { area:'san-polo', sources:{test:{title:'Fixture',url:'https://example.org',rights:'Test'}}, features:[shape] }
  const assets = traceAssets([sample])
  const index = JSON.parse(assets.get('index.json'))
  const catalog = JSON.parse(assets.get('san-polo.json'))
  assert.deepEqual(index[0].bounds, [lng,lat,lng+.001,lat+.001])
  assert.equal(catalog.records[index[0].id].note.it, 'Campione')
  const tiles = [...assets].filter(([file]) => file.startsWith('tiles/15/'))
  assert.ok(tiles.some(([,bytes]) => new VectorTile(new Pbf(bytes)).layers.traces?.feature(0).properties.id === shape.properties.id))
  assert.throws(() => traceAssets([sample,sample]), /Invalid district trace/)
  globalThis.location ??= new URL('https://example.org')
  assert.deepEqual(validateStyleMin(addDistrictTraces(cityStyle('c1729'), 1)), [])
})
