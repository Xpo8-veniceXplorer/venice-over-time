import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { earlyWorkRecord } from '../src/early-reader.js'
import { packPeople, seededPersonId, unpackPeople } from '../src/people-packing.js'
import { attachPeople } from '../src/people.js'

const files = new URL('../public/city/people/', import.meta.url)
const readBaked = id => JSON.parse(readFileSync(new URL(id + '.json', files), 'utf8'))
// As the page receives them.
const sent = baked => JSON.parse(JSON.stringify(packPeople(baked)))
const baked = people => ({ edition: '1500', record: {}, people })

test('every edition unpacks to exactly the baked people, with only the placed figures’ ids kept', () => {
  const ids = readdirSync(files).map(name => name.replace(/\.json$/, ''))
  assert.equal(ids.length, 20)
  for (const id of ids) {
    const original = readBaked(id), packed = sent(original)
    assert.equal(JSON.stringify(unpackPeople(packed)), JSON.stringify(original), id)
    // Every other id comes from the bake's own number, so a change to either side shows here.
    assert.deepEqual(packed.people.id.filter(value => typeof value === 'string'),
      original.people.filter(row => row[5] === 'figure').map(row => row[0]), id)
  }
})

test('packing keeps an empty edition, odd ids and anchors, walks both ways, nudges and people far apart', () => {
  const people = [
    [seededPersonId('1500', 'wells', 'a', 0), 'porter', 12.3367088, 45.4347312, 0, 'wells', 'a', 0],
    // The number of another anchor's person, and an id of nobody.
    [seededPersonId('1500', 'wells', 'a', 1), 'porter', -179.9999999, -89.9999999, 360, 'wells', 'b', 0, -19],
    ['1500-wells-zzzzzz', 'mason', 179.9999999, 89.9999999, 12, 'wells', '', 1.5, 20],
    ['42', 'mason', 0, 0, 12.5, 'figure', 'w0é', -3],
    [seededPersonId('1500', 'ways', 'w1z', 900), 'porter', 12.3, 45.4, 7, 'ways', 'w1z', 2, 4],
  ]
  const packed = sent(baked(people))
  assert.deepEqual(packed.people.id, [0, people[1][0], '1500-wells-zzzzzz', '42', 900])
  assert.deepEqual(unpackPeople(packed), baked(people))
  assert.deepEqual(unpackPeople(sent(baked([]))), baked([]))
  assert.deepEqual(unpackPeople(baked(people)), baked(people))
})

test('the build stops at a row it cannot pack exactly', () => {
  const row = ['a', 'porter', 12.3, 45.4, 7, 'ways', 'w1', 0]
  for (const odd of [
    row.with(2, 12.30000001), row.with(2, null), [...row, 0], [...row, 4, 'more'], row.slice(0, 7),
  ]) assert.throws(() => packPeople(baked([row, odd])), /people of 1500 do not unpack/)
})

test('the scene stands packed people where it stands the baked ones', async context => {
  const { LngLat, MercatorCoordinate } = maplibregl
  const original = readBaked('c840')
  const origin = MercatorCoordinate.fromLngLat([12.3358, 45.4379])
  const map = {
    getZoom: () => 18, getCenter: () => new LngLat(12.3358, 45.4379), getPixelRatio: () => 1,
    on: () => {}, off: () => {}, triggerRepaint: () => {},
  }
  const mount = async file => {
    context.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(file)))
    const scene = new Scene()
    const dispose = attachPeople(map, scene, 'c840', origin, origin.meterInMercatorCoordinateUnits())
    for (let i = 0; i < 100 && !scene.children.length; i++) await new Promise(resolve => setImmediate(resolve))
    const drawn = scene.children.map(({ name, count, geometry, instanceMatrix, userData }) => ({
      name, count, ids: userData.people?.map(({ id }) => id), matrices: instanceMatrix?.array,
      dots: count === undefined ? geometry.getAttribute('position').array : undefined,
    }))
    dispose()
    return drawn
  }
  const plain = await mount(original)
  assert.ok(plain.some(({ count }) => count > 0) && plain.some(({ dots }) => dots?.length === original.people.length * 3))
  assert.deepEqual(await mount(packPeople(original)), plain)
})

test('the record of a work scene reads packed people', () => {
  const original = readBaked('c840')
  const [{ action }] = original.record.encounters
  assert.equal(earlyWorkRecord(packPeople(original), action, 'en'), earlyWorkRecord(original, action, 'en'))
})
