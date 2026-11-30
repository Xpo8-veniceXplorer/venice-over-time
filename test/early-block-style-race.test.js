import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

test('a block request that settles after its style is replaced, before the next style loads, is ignored', async t => {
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
  const status = app.get('map-status')

  await app.open('/?era=c1200&view=flat&cam=12.3359,45.438,15,0,0&water=working')
  await waitFor(() => pending.has('c1200'))
  const map = app.maps.at(-1)
  // Hold the next style.load so the old request can settle in between.
  let release
  map.setStyle = style => {
    map.style = style
    map.styleLoads++
    release = () => map.fire('style.load')
  }
  await app.open('/?era=c1346&view=flat&cam=12.3359,45.438,15,0,0&water=working')
  await waitFor(() => release)
  pending.get('c1200').reject(new Error('offline'))
  await setTimeout(50)
  assert.equal(status.hidden, true, 'no retry for the replaced edition')
  assert.equal(host.getAttribute('aria-busy'), 'true')

  release()
  await waitFor(() => pending.has('c1346'))
  pending.get('c1346').resolve()
  await waitFor(() => map.getSource('early-blocks').data.features.length > 0)
  map.fire('idle')
  assert.equal(host.getAttribute('aria-busy'), 'false')
  assert.equal(status.hidden, true)
})
