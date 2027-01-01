import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { Mesh, Scene } from 'three'
import { attachRoofscape, roofscapeBuffers } from '../src/roofscape.js'
import { hasRialtoCoppi, rialtoCoppiCoordinates } from '../src/rialto-coppi.js'
import panels from '../src/rialto-coppi-faces.json' with { type: 'json' }

const { LngLatBounds, MercatorCoordinate } = maplibregl
const directory = new URL('../public/roofscape/', import.meta.url)
const index = JSON.parse(await readFile(new URL('index.json', directory)))
const { quantization } = index
const batches = JSON.parse(gunzipSync(await readFile(new URL('0_0.json.gz', directory))))

test('edition faces share slope coordinates within each roof plane and require clay tile', () => {
  for (const [eraId, edition, groups] of [['1500', 0, panels['1500']], ['c1729', 1, panels.c1729], ['today', 7, panels.today]]) {
    assert.ok(hasRialtoCoppi(eraId))
    const { positions } = roofscapeBuffers(batches, edition, quantization)
    const coordinates = rialtoCoppiCoordinates(positions, batches, eraId, edition, quantization)
    assert.equal(coordinates.length, positions.length)

    const selected = new Map()
    for (let i = 0; i < positions.length; i += 9) {
      if (!coordinates[i + 2]) continue
      const vertices = positions.slice(i, i + 9).map(value => value * quantization)
      selected.set(vertices.join(','), Array.from(coordinates.slice(i, i + 9)))
    }
    assert.equal(selected.size, groups.flat().length)
    for (const group of groups) {
      const shared = new Map()
      for (const key of group) {
        const actual = selected.get(key)
        const vertices = key.split(',')
        assert.ok(actual, key)
        for (let i = 0; i < 9; i += 3) {
          const point = vertices.slice(i, i + 3).join(',')
          const uv = actual.slice(i, i + 3)
          assert.equal(uv[2], 1)
          if (shared.has(point)) assert.deepEqual(uv, shared.get(point))
          else shared.set(point, uv)
        }
      }
    }

    const otherCover = batches.map(batch => [...batch, 'ponte-di-rialto'])
    assert.equal(rialtoCoppiCoordinates(positions, otherCover, eraId, edition, quantization), undefined)
  }
  for (const eraId of ['c1200', '1846', '1913', '1997']) assert.equal(hasRialtoCoppi(eraId), false)
})

test('roof texture zoom switches within a batch and is recreated and disposed with the scene', async context => {
  context.mock.method(globalThis, 'fetch', async path => new Response(await readFile(new URL(path.replace('/roofscape/', ''), directory))))
  let zoom = 16
  let flush
  const listeners = new Map()
  const map = {
    getZoom: () => zoom,
    getCenter: () => ({ lng: 12.33605, lat: 45.43805 }),
    getBounds: () => new LngLatBounds([12.3357, 45.4378], [12.3364, 45.4383]),
    on: (event, callback) => { assert.equal(listeners.has(event), false); listeners.set(event, callback) },
    off: (event, callback) => { assert.equal(listeners.get(event), callback); listeners.delete(event) },
    triggerRepaint: () => {},
  }
  const scene = new Scene()
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const extentScale = origin.meterInMercatorCoordinateUnits()
  const mount = () => {
    const ready = new Promise(resolve => { flush = resolve })
    const dispose = attachRoofscape(map, scene, 'c1729', origin, extentScale, undefined, busy => {
      if (!busy) flush()
    })
    return { ready, dispose }
  }
  const surface = () => scene.children.flatMap(group => group.children)
    .find(part => part instanceof Mesh && part.geometry.hasAttribute('coppi'))

  const mounted = mount()
  await mounted.ready
  const first = surface()
  assert.ok(first)
  const baseline = first.material
  assert.ok(scene.children.every(group => group.children.length <= 2))
  const before = scene.children.map(group => [...group.children])

  const setZoom = value => { zoom = value; listeners.get('zoom')() }
  setZoom(17.2)
  const detail = first.material
  assert.notEqual(detail, baseline)
  assert.equal(detail.customProgramCacheKey(), 'rialto-coppi')
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>' }
  detail.onBeforeCompile(shader)
  assert.ok(Math.abs(shader.uniforms.coppiFade.value - 0.5) < 1e-10)
  assert.match(shader.fragmentShader, /dFdx\(courses\)/)
  assert.deepEqual(scene.children.map(group => [...group.children]), before)
  setZoom(16.5)
  assert.equal(first.material, baseline)
  assert.equal(shader.uniforms.coppiFade.value, 0)
  setZoom(18)

  const disposed = new Set()
  for (const resource of [first.geometry, baseline, detail]) resource.addEventListener('dispose', () => disposed.add(resource))
  mounted.dispose()
  assert.equal(disposed.size, 3)
  assert.equal(scene.children.length, 0)
  assert.equal(listeners.size, 0)

  const rebuilt = mount()
  await rebuilt.ready
  const second = surface()
  assert.notEqual(second.geometry, first.geometry)
  assert.notEqual(second.material, detail)
  assert.equal(second.material.customProgramCacheKey(), 'rialto-coppi')
  assert.deepEqual(second.geometry.getAttribute('coppi').array, first.geometry.getAttribute('coppi').array)
  rebuilt.dispose()
  assert.equal(listeners.size, 0)
})
