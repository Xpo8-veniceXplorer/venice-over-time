import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

// After a lost WebGL context MapLibre reloads the style and keeps its terrain meanwhile. Terrain
// cannot come off a style that is still loading, so the next edition replaces it as it is.
test('an edition switch while a restored style loads still replaces it', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=c840&view=3d&cam=12.3395,45.4335,16,58,20&water=working')
  await waitFor(() => app.maps.length > 0)
  const map = app.maps.at(-1)
  map.setTerrain({ source: 'early-relief', exaggeration: 1 })
  map.getStyle = () => undefined
  map.setTerrain = () => { throw new Error('Style is not done loading.') }
  const loads = map.styleLoads
  await app.open('/?era=c1200&view=3d&cam=12.3395,45.4335,16,58,20&water=working')
  await waitFor(() => map.styleLoads > loads)
})
