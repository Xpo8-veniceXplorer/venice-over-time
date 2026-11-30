import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

test('a stale block request neither clears the busy state nor fills the current edition, and a failure offers retry', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const read = globalThis.fetch
  /** @type {Map<string, {resolve: () => void, reject: (error: Error) => void}>} */
  const pending = new Map()
  globalThis.fetch = path => path instanceof URL && /blocks-c1\d{3}\.geojson\.gz$/.test(path.pathname)
    ? new Promise((resolve, reject) => pending.set(path.pathname.match(/blocks-(c1\d{3})\.geojson\.gz$/)[1], {
      resolve: () => resolve(read(path)), reject,
    }))
    : read(path)
  const host = app.get('geography')
  const busy = () => host.getAttribute('aria-busy')

  await app.open('/?era=c1200&view=flat&cam=12.3359,45.438,15,0,0&water=working')
  await waitFor(() => pending.has('c1200'))
  const map = app.maps.at(-1)
  const loads = map.styleLoads
  await app.open('/?era=c1346&view=flat&cam=12.3359,45.438,15,0,0&water=working')
  await waitFor(() => map.styleLoads > loads && pending.has('c1346'))
  pending.get('c1200').resolve()
  await setTimeout(50)
  map.fire('idle')
  assert.equal(busy(), 'true', 'c. 1346 is still loading')
  assert.deepEqual(map.getSource('early-blocks').data.features, [])

  pending.get('c1346').reject(new Error('offline'))
  await waitFor(() => busy() === 'false')
  assert.equal(app.get('map-status').hidden, false)
  assert.match(app.get('map-status').innerHTML, /data-retry/)
})
