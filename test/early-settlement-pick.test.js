import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

const app = installSceneDoubles()
after(() => app.hooks.deregister())
const dialog = app.get('dialog-content')
async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}
const blocks = async () => {
  await waitFor(() => app.maps.at(-1)?.getSource('early-blocks')?.data.features.length > 0)
  return app.maps.at(-1)
}

test('on the flat map a click on a fish fence opens its record', async () => {
  await app.open('/?era=c840&view=flat&cam=12.3599,45.4345,17,0,0&water=working')
  const map = await blocks()
  const fence = map.getSource('early-blocks').data.features.find(({ properties }) => properties.kind === 'fence')
  // A fish fence draws only its dashed line.
  map.foreground = [{ ...fence, source: 'early-blocks', layer: map.getLayer('early-block-conjectural-edge') }]
  dialog.innerHTML = ''
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  await waitFor(() => dialog.innerHTML.includes('c840 / ' + fence.properties.id))
  assert.match(dialog.innerHTML, /Conjectural reed fish fence/)
  map.foreground = []
})

test('on the relief a site volume raised by the ground in front of a conjectural roof keeps the click', async t => {
  // The relief needs a browser that builds images from pixels.
  const saved = { createImageBitmap: globalThis.createImageBitmap, ImageData: globalThis.ImageData }
  Object.assign(globalThis, { createImageBitmap: () => {}, ImageData: class {} })
  t.after(() => Object.assign(globalThis, saved))
  await app.open('/?era=c840&view=3d&cam=12.3368,45.4337,17,0,0&water=working')
  await waitFor(() => app.maps.at(-1)?.layers.has('period-scene'))
  const map = await blocks()
  await waitFor(() => app.draw()?.scene.getObjectByName('early-block-roofs'))
  const shed = map.getSource('early-blocks').data.features.find(({ properties }) => properties.id === 'c840-ducal-centre-houses-shed-057')
  const ring = shed.geometry.coordinates[0].slice(0, 4)
  const centre = [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / 4)
  app.draw(centre)
  // The shed stands on ground 18 m up. MapLibre stands a 10 m site volume on the same ground, so its top, 28 m up,
  // lies above the shed's roof and in front of it along the vertical click.
  const [lng, lat] = centre
  const square = [[lng - 1e-4, lat - 1e-4], [lng + 1e-4, lat - 1e-4], [lng + 1e-4, lat + 1e-4], [lng - 1e-4, lat + 1e-4], [lng - 1e-4, lat - 1e-4]]
  const volume = { id: 'early-site-volume', type: 'fill-extrusion', paint: { 'fill-extrusion-height': 10, 'fill-extrusion-base': 0 } }
  const site = 'san-zaccaria-early-church'
  map.foreground = [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [square] }, properties: { id: site }, source: 'early-sites', layer: volume }]
  dialog.innerHTML = ''
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  await waitFor(() => dialog.innerHTML.includes('c840 / ' + site))
  assert.ok(!dialog.innerHTML.includes(shed.properties.id))
  // Without it, the click opens the shed through its roof.
  map.foreground = []
  dialog.innerHTML = ''
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  await waitFor(() => dialog.innerHTML.includes('c840 / ' + shed.properties.id))
})
