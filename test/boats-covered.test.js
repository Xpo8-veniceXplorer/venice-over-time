// Boats under the woodcut ask for no animation frames, and sail on when the city comes back.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { attachBoats } from '../src/boats.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.org'))

test('boats stop asking for frames while the map is covered', async t => {
  const frames = new Map()
  let id = 0
  const globals = {
    document: Object.assign(new EventTarget(), { hidden: false }),
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    requestAnimationFrame: frame => (frames.set(++id, frame), id),
    cancelAnimationFrame: key => frames.delete(key),
    // The record is a file here, and the shipped placements a path on the site.
    fetch: async url => Response.json(JSON.parse(readFileSync(url instanceof URL ? url : new URL('../public/city/boats/1500.json', import.meta.url), 'utf8'))),
  }
  for (const [name, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
    t.after(() => before ? Object.defineProperty(globalThis, name, before) : Reflect.deleteProperty(globalThis, name))
  }
  const center = new maplibregl.LngLat(12.3358, 45.438)
  const events = new maplibregl.Evented()
  const map = Object.assign(events, {
    getCenter: () => center, getZoom: () => 17, triggerRepaint() {},
    getBounds: () => new maplibregl.LngLatBounds([12.33, 45.435], [12.342, 45.441]),
  })
  const origin = maplibregl.MercatorCoordinate.fromLngLat(center)
  const scene = new Scene()
  const remove = attachBoats(/** @type {any} */ (map), scene, '1500', origin, origin.meterInMercatorCoordinateUnits())
  for (let i = 0; i < 200 && !scene.children.length; i++) await new Promise(resolve => setImmediate(resolve))
  assert.equal(frames.size, 1, 'the boats sail')
  map.fire('cover')
  assert.equal(frames.size, 0, 'at rest under the woodcut')
  document.dispatchEvent(new Event('visibilitychange'))
  map.fire('move')
  assert.equal(frames.size, 0, 'still at rest')
  map.fire('uncover')
  assert.equal(frames.size, 1, 'sailing again')
  map.fire('cover')
  remove()
  map.fire('uncover')
  assert.equal(frames.size, 0, 'gone')

  // Boats that arrive once another view has covered the map wait for it too.
  Object.assign(map, { covered: true })
  const late = new Scene()
  const removeLate = attachBoats(/** @type {any} */ (map), late, '1500', origin, origin.meterInMercatorCoordinateUnits())
  for (let i = 0; i < 200 && !late.children.length; i++) await new Promise(resolve => setImmediate(resolve))
  assert.equal(late.children.length > 0, true)
  assert.equal(frames.size, 0, 'late boats at rest')
  map.fire('uncover')
  assert.equal(frames.size, 1, 'late boats sail')
  removeLate()
})
