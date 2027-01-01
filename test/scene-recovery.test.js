import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

const rialto = { camera: '12.33593,45.43804', chunk: '0_0' }
const tronchetto = { camera: '12.30712,45.43752', chunk: '-2700_0' }

test('the 3D scene asks again for roofs that failed', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const read = globalThis.fetch
  // The roof chunk that fails, how it answers and how often it was asked for.
  let failing = ''
  /** @type {() => Promise<Response> | undefined} */
  let answer = () => undefined
  let asked = 0
  globalThis.fetch = path => {
    if (path !== '/roofscape/' + failing + '.json.gz') return read(path)
    asked++
    return answer() ?? read(path)
  }
  const offline = () => Promise.reject(new TypeError('Failed to fetch'))
  const refuse = status => () => Promise.resolve(new Response('', { status }))
  const host = app.get('geography')
  const status = app.get('map-status')
  const busy = () => host.getAttribute('aria-busy')

  // MapLibre reports idle after each drawing once nothing is loading, so report it until the scene gets there.
  async function until(predicate, message) {
    for (let i = 0; i < 50_000 && !predicate(); i++) {
      await setImmediate()
      app.maps.at(-1).fire('idle')
    }
    assert.ok(predicate(), message)
  }
  // Long enough for a request that should not happen to show.
  async function settle() {
    let turns = 0
    await until(() => turns++ > 300)
  }
  async function open(era, place) {
    await app.open('/?era=' + era + '&view=3d&cam=' + place.camera + ',16.5,45,0')
    await settle()
  }
  // roofscape.js keeps the roofs it loaded, so a place's chunk can fail only until it loads.
  async function openFailing(era, place, reply) {
    failing = place.chunk
    answer = reply
    asked = 0
    await open(era, place)
    await until(() => asked > 0, 'the roofs are requested')
    await settle()
  }
  const complete = () => until(() => busy() === 'false' && status.hidden, 'the scene is complete without a message')
  const reported = () => until(() => busy() === 'false' && !status.hidden, 'the failure is reported')
  async function pass(ms) {
    t.mock.timers.tick(ms)
    await settle()
  }

  await t.test('one dropped roof comes back without a message', async () => {
    await openFailing('1500', tronchetto, () => asked === 1 ? offline() : undefined)
    assert.equal(status.hidden, true)
    assert.equal(busy(), 'true', 'the scene is still loading')
    await pass(250)
    await complete()
    await pass(60_000)
    assert.equal(asked, 2)
    assert.equal(status.hidden, true)
  })

  const fail = code => app.maps.at(-1).fire('error', {
    sourceId: 'buildings', tile: { tileID: { canonical: { z: 16, x: 35013, y: 23461, key: '35013/23461/16' } } },
    // MapLibre gives a request that got no answer the status 0.
    error: Object.assign(new Error('AJAXError'), { status: code }),
  })
  await t.test('a tile that never reached the server is asked for again, three times at most', async () => {
    const map = app.maps.at(-1)
    const source = map.getSource('buildings')
    source.fire = () => {}
    map.refreshTiles = () => {}
    map.fire('movestart')
    fail(0)
    await settle()
    assert.equal(status.hidden, true)
    assert.equal(busy(), 'true')
    await pass(250)
    await complete()

    // MapLibre asks for and reports an enlarged tile once for each of its copies. They count as one missing piece.
    let asks = 0
    map.refreshTiles = () => {
      asks++
      fail(0)
      fail(0)
    }
    fail(0)
    fail(0)
    for (let i = 0; i < 5; i++) await pass(60_000)
    assert.equal(asks, 3)
    await reported()
  })

  await t.test('a refused tile is reported at once', async () => {
    await open('1913', tronchetto)
    await complete()
    fail(403)
    await reported()
  })

  for (const [era, code] of [['1846', 404], ['c1729', 503]]) {
    await t.test(`a roof the server refuses (${code}) is reported at once and not asked for again`, async () => {
      await openFailing(era, rialto, refuse(code))
      await reported()
      await pass(60_000)
      assert.equal(asked, 1)
      assert.equal(status.hidden, false)
    })
  }

  await t.test('changing the date stops the retries', async () => {
    await openFailing('1500', rialto, offline)
    assert.equal(status.hidden, true)
    await open('1846', tronchetto)
    const before = asked
    await pass(60_000)
    assert.equal(asked, before)
    await complete()
  })

  await t.test('leaving the 3D scene stops the retries', async () => {
    await openFailing('1500', rialto, offline)
    const map = app.maps.at(-1)
    await app.open('/?era=1500&view=flat&cam=12.3200,45.4300,16.5,0,0')
    await until(() => map.removed, 'the 3D map goes')
    const before = asked
    await pass(60_000)
    window.dispatchEvent(new Event('online'))
    await settle()
    assert.equal(asked, before)
  })

  await t.test('a lasting failure shows the message after four requests and recovers when the browser is back online', async () => {
    await openFailing('1846', rialto, offline)
    assert.equal(status.hidden, true, 'one failure is not reported yet')
    assert.equal(busy(), 'true')
    await pass(250)
    await reported()
    assert.equal(asked, 2)
    assert.match(status.innerHTML, /data-retry/)
    await pass(1000)
    await pass(4000)
    assert.equal(asked, 4)
    for (let i = 0; i < 5; i++) await pass(60_000)
    assert.equal(asked, 4)
    assert.equal(status.hidden, false)
    assert.equal(busy(), 'false')

    answer = () => undefined
    window.dispatchEvent(new Event('online'))
    await complete()
    assert.equal(asked, 5)
    window.dispatchEvent(new Event('online'))
    await pass(60_000)
    assert.equal(asked, 5)
  })
})
