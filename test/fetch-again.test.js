import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import test from 'node:test'

/** A real server whose answer to the nth request for a path is `answers[path]`, and the number of requests so far. */
async function serve(t, answers) {
  const asked = {}
  const server = createServer((request, response) => {
    asked[request.url] = (asked[request.url] ?? 0) + 1
    answers[request.url](response, asked[request.url])
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.closeAllConnections(); server.close() })
  return { url: 'http://127.0.0.1:' + server.address().port, asked }
}
const drop = response => response.destroy()
const body = Buffer.from('{"roofs":3}')
const send = response => response.writeHead(200, { 'content-type': 'application/json', 'content-length': body.length }).end(body)
/** The headers and half of the body arrive, then the connection goes. */
const cut = response => {
  response.writeHead(200, { 'content-length': body.length }).write(body.subarray(0, 5))
  setTimeout(() => response.destroy(), 20)
}
const refuse = status => response => response.writeHead(status).end()

// MapLibre's own worker code, run on this thread. It draws nothing, but it loads, reads and returns the data as a page's
// workers do, so these tests fail if an upgrade stops sending its requests through the function fetch-again.js hands it.
const scripts = new Map()
const { createObjectURL } = URL
URL.createObjectURL = blob => {
  const url = createObjectURL(blob)
  scripts.set(url, blob.text())
  return url
}
class Worker extends EventTarget {
  constructor(url) {
    super()
    const page = this
    const deliver = (target, data) => setTimeout(() => target.dispatchEvent(Object.assign(new Event('message'), { data })))
    const scope = Object.assign(new EventTarget(), { fetch, WorkerGlobalScope: EventTarget,
      postMessage: message => deliver(page, structuredClone(message)) })
    scope.self = scope
    // `with` gives the script a worker's own globals, so it finds the fetch that an imported script leaves there.
    const run = code => new Function('self', 'with (self) {' + code + '}').call(scope, scope)
    const loaded = Promise.all([...scripts].map(async ([address, text]) => [address, await text])).then(all => {
      const texts = new Map(all)
      scope.importScripts = address => run(texts.get(address))
      run(texts.get(url))
    })
    this.postMessage = message => {
      const copy = structuredClone(message)
      loaded.then(() => deliver(scope, copy))
    }
  }
}
Object.assign(globalThis, {
  window: globalThis, self: globalThis, location: new URL('https://atlas.test/'), Worker, ImageData: class {},
  document: { documentElement: { style: {} }, createElement: () => ({}) },
  requestAnimationFrame: draw => setTimeout(draw),
  // Node's own would keep the test from ending.
  MessageChannel: class {
    port1 = { postMessage: data => setTimeout(() => this.port2.onmessage({ data })) }
    port2 = {}
  },
})
const { default: maplibregl } = await import('maplibre-gl')
const { fetchAgain } = await import('../src/fetch-again.js')
test('a request that gets no answer, or only part of one, is asked for again', async t => {
  const { url, asked } = await serve(t, {
    '/dropped': (response, n) => n < 3 ? drop(response) : send(response),
    '/cut': (response, n) => n < 2 ? cut(response) : send(response),
  })
  for (const path of ['/dropped', '/cut']) {
    const response = await fetchAgain(url + path)
    assert.equal(response.ok, true)
    assert.equal(response.headers.get('content-type'), 'application/json')
    assert.deepEqual(await response.json(), { roofs: 3 })
  }
  assert.deepEqual(asked, { '/dropped': 3, '/cut': 2 })
})

test('an error answer is passed on at once', async t => {
  const { url, asked } = await serve(t, { '/404': refuse(404), '/503': refuse(503) })
  for (const status of [404, 503]) {
    const response = await fetchAgain(url + '/' + status)
    assert.equal(response.ok, false)
    assert.equal(response.status, status)
  }
  assert.deepEqual(asked, { '/404': 1, '/503': 1 })
})

test('a request that never gets an answer fails after four attempts', async t => {
  const { url, asked } = await serve(t, { '/never': drop })
  await assert.rejects(fetchAgain(url + '/never'), TypeError)
  assert.equal(asked['/never'], 4)
})

test('a cancelled request is not asked for again', async t => {
  const controller = new AbortController()
  const { url, asked } = await serve(t, { '/left': response => {
    drop(response)
    setTimeout(() => controller.abort(), 50)
  } })
  await assert.rejects(fetchAgain(url + '/left', { signal: controller.signal }), { name: 'AbortError' })
  assert.equal(asked['/left'], 1)
})

test('MapLibre loads a map tile and a GeoJSON file whose first requests were dropped', async t => {
  const pbf = readFileSync(new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url))
  const { url, asked } = await serve(t, {
    '/16/35013/23461.pbf': (response, n) => n < 3 ? drop(response) : response.end(pbf),
    '/revisions.geojson': (response, n) => n < 2 ? drop(response) : response.end('{"type":"FeatureCollection","features":[]}'),
  })
  const map = Object.assign(new maplibregl.Evented(), {
    _getMapId: () => 1, getPixelRatio: () => 1, _requestManager: { transformRequest: url => ({ url }) },
  })
  const style = new maplibregl.Style(map)
  map.style = style
  const ready = new Promise((resolve, reject) => {
    style.on('error', event => reject(event.error))
    style.on('data', event => { if (event.sourceId === 'revisions' && event.sourceDataType === 'content') resolve() })
  })
  style.loadJSON({
    version: 8,
    sources: {
      buildings: { type: 'vector', tiles: [url + '/{z}/{x}/{y}.pbf'] },
      revisions: { type: 'geojson', data: url + '/revisions.geojson' },
    },
    layers: [{ id: 'walls', type: 'line', source: 'buildings', 'source-layer': 'buildings' }],
  }, { validate: false })
  await ready
  assert.equal(asked['/revisions.geojson'], 2)

  let data
  const tileID = { overscaledZ: 16, canonical: { z: 16, x: 35013, y: 23461 } }
  // Methods stay behind when the tile's address goes to the worker.
  Object.defineProperty(tileID, 'overscaleFactor', { value: () => 1 })
  Object.defineProperty(tileID.canonical, 'url', { value: ([tile]) => tile.replace('{z}/{x}/{y}', '16/35013/23461') })
  await style.tileManagers.buildings.getSource().loadTile({ uid: 1, tileID, setExpiryData() {}, loadVectorData: loaded => { data = loaded } })
  assert.equal(data.rawTileData.byteLength, pbf.length)
  assert.equal(asked['/16/35013/23461.pbf'], 3)
})
