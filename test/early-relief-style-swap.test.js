import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

// MapLibre keeps a style's terrain until the next style loads and draws it against the unloaded
// style, which throws. The map takes the relief off before it replaces a style.
test('the early relief comes off before the next edition replaces its style', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=c840&view=3d&cam=12.3395,45.4335,16,58,20&water=working')
  await waitFor(() => app.maps.length > 0)
  const map = app.maps.at(-1)
  // The browser builds the relief; Node has no image decoder, so stand the loaded style on it here.
  map.setTerrain({ source: 'early-relief', exaggeration: 1 })
  const loads = map.styleLoads
  /** @type {unknown[]} */
  const terrainAtSwap = []
  const setStyle = map.setStyle.bind(map)
  map.setStyle = style => {
    terrainAtSwap.push(map.getTerrain())
    setStyle(style)
  }
  await app.open('/?era=c1200&view=3d&cam=12.3395,45.4335,16,58,20&water=working')
  await waitFor(() => map.styleLoads > loads)
  assert.deepEqual(terrainAtSwap, [null])
})
