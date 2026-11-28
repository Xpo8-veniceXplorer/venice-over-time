import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

test('a click that meets only a pitched roof opens that house', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const dialog = app.get('dialog-content')
  await app.open('/?era=c1200&view=3d&cam=12.3359,45.438,17,0,0&water=working')
  await waitFor(() => app.maps.at(-1)?.getSource('early-blocks')?.data.features.length > 0)
  const map = app.maps.at(-1)
  await waitFor(() => app.draw().scene.getObjectByName('early-block-roofs'))
  const inside = ([x, y], ring) => {
    let result = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j]
      if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) result = !result
    }
    return result
  }
  const houses = map.getSource('early-blocks').data.features.filter(({ properties }) =>
    properties.kind === 'roof-unit' && properties.area === 'san-polo')
  let target
  for (const house of houses) {
    const ring = house.geometry.coordinates[0]
    const centre = [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
    if (inside(centre, ring)) {
      target = { house, centre }
      break
    }
  }
  assert.ok(target)
  // A vertical ray onto the middle of the roof. MapLibre reports no wall extrusion under the pointer.
  app.draw(target.centre)
  map.foreground = []
  dialog.innerHTML = ''
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  await waitFor(() => dialog.innerHTML.includes('c1200 / ' + target.house.properties.id))
  assert.ok(dialog.innerHTML.includes('House in a block group'))
})
