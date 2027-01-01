import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

const rialto = { camera: '12.33593,45.43804', chunk: '0_0' }
const tronchetto = { camera: '12.30712,45.43752', chunk: '-2700_0' }

test('the 3D scene recovers from roofs that failed', async t => {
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
    // Real files are read and unpacked on other threads, so no number of turns is enough on a busy computer.
    const start = performance.now()
    while (!predicate()) {
      assert.ok(performance.now() - start < 30_000, message)
      await setImmediate()
      app.maps.at(-1).fire('idle')
    }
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

  for (const [era, code] of [['1846', 404], ['c1729', 503]]) {
    await t.test(`a roof the server refuses (${code}) is reported at once and not asked for again`, async () => {
      await openFailing(era, rialto, refuse(code))
      await reported()
      await pass(60_000)
      assert.equal(asked, 1)
      assert.equal(status.hidden, false)
    })
  }

  await t.test('a failure on the previous date leaves the next one alone', async () => {
    await openFailing('1500', rialto, offline)
    await open('1846', tronchetto)
    await pass(250)
    await pass(1000)
    await pass(4000)
    await complete()
    await pass(60_000)
    assert.equal(asked, 4)
    assert.equal(status.hidden, true)
  })

  await t.test('a lasting failure shows the message after four requests and loads again when the browser is back online', async () => {
    await openFailing('1500', rialto, offline)
    await pass(250)
    await pass(1000)
    assert.equal(asked, 3)
    assert.equal(status.hidden, true)
    await pass(4000)
    await reported()
    assert.match(status.innerHTML, /data-retry/)
    await pass(60_000)
    assert.equal(asked, 4)
    assert.equal(status.hidden, false)

    answer = () => undefined
    const failed = app.maps.at(-1)
    window.dispatchEvent(new Event('online'))
    await until(() => failed.removed && app.maps.at(-1) !== failed, 'the scene loads again')
    await complete()
    assert.equal(asked, 5)
    const loaded = app.maps.at(-1)
    window.dispatchEvent(new Event('online'))
    await settle()
    assert.equal(app.maps.at(-1), loaded, 'a complete scene is left alone')
  })
})
