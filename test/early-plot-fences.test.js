import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { earlyBlockCard } from '../src/early-reader.js'

const blocks = prepareEarlyBlocks(JSON.parse(readFileSync(new URL('../research/data/early-settlement-c840.geojson', import.meta.url))))
const garden = wet => blocks.parts.find(({ properties: p }) => p.use === 'garden' && !!p.marsh_at_high === wet)
const parts = [garden(true), garden(false), ...['timber', 'reed-thatch', 'reused-roman-brick'].map(wall =>
  blocks.parts.find(({ properties: p }) => ['open-plot', 'fence'].includes(p.kind) && p.wall === wall))]
const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const draw = (grade = '', water = 'working') => earlyBlockRoofGroup({ ...blocks, parts }, origin, origin.meterInMercatorCoordinateUnits(),
  grade, { water, ground: ([lng, lat]) => Math.sin(lng * 30000) * 0.3 + Math.cos(lat * 20000) * 0.2 }).children

test('wattle and stakes follow the ground and turn corners on the same pickable fence', () => {
  const fences = draw()
  assert.equal(fences.length, 4)
  const textured = fences.filter(f => f.material.map)
  assert.equal(textured.length, 2)
  assert.notDeepEqual(textured[0].material.map.image.data, textured[1].material.map.image.data)
  for (const { geometry, material } of textured) {
    assert.match(material.name, /-fence-conjectural-(timber|woven-branches)$/)
    assert.ok(material.map.generateMipmaps)
    const { position, uv } = geometry.attributes
    const { ids, faces } = geometry.userData.faceRecords
    assert.equal(position.count, uv.count)
    assert.equal(position.count, faces.length * 3)
    let end = 0
    for (let i = 0; i < uv.count; i += 6) {
      const owner = faces[i / 3]
      assert.equal(faces[i / 3 + 1], owner)
      assert.ok(parts.some(({ properties: p }) => p.id === ids[owner] && material.name.endsWith(p.wall)))
      const length = Math.hypot(position.getX(i + 1) - position.getX(i), position.getY(i + 1) - position.getY(i))
      const start = uv.getX(i) * material.map.repeat.x
      assert.equal(start, faces[i / 3 - 1] === owner ? end % 1 : 0)
      end = uv.getX(i + 1) * material.map.repeat.x
      assert.ok(Math.abs(2 * (end - start) - length) < 0.003)
      assert.deepEqual(Array.from({ length: 6 }, (_, j) => uv.getY(i + j)), [0, 0, 1, 0, 1, 1])
    }
  }
})

test('a dry garden retains its weave at high water and evidence colours stay plain', () => {
  const woven = meshes => meshes.find(f => f.material.name.endsWith('woven-branches'))
  const normal = woven(draw())
  const high = woven(draw('', 'high'))
  assert.deepEqual(normal.material.map.image.data, high.material.map.image.data)
  assert.deepEqual(high.geometry.userData.faceRecords.ids.filter(id => id.includes('-garden-')), [garden(false).properties.id])
  assert.deepEqual(normal.geometry.attributes.uv.array.slice(-high.geometry.attributes.uv.array.length), high.geometry.attributes.uv.array)
  for (const fence of draw('appearance')) {
    assert.ok(!fence.material.map && !fence.geometry.attributes.uv)
  }
})

test('the two records flag the illustrative fence details in both languages', () => {
  for (const [part, en, it] of [[garden(false), /weave.*illustrative/, /intreccio.*indicativo/],
    [parts[2], /spacing of the stakes.*illustrative/, /distanza fra i pali.*indicativa/]]) {
    assert.match(earlyBlockCard(part.properties.id, { id: 'c840' }, 'en'), en)
    assert.match(earlyBlockCard(part.properties.id, { id: 'c840' }, 'it'), it)
  }
})
