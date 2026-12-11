import assert from 'node:assert/strict'
import test from 'node:test'
import { frameCamera, lagoonBounds } from '../src/lagoon-coverage.js'

const desktop = { width: 1540, height: 700 }
const lagoon = [12.38, 45.445]
const fit = (center, zoom, bearing, size = desktop, pitch = 60) => frameCamera({ center, zoom, bearing, pitch, ...size }, lagoonBounds)

test('a view of most of the lagoon lies nearly flat, and the tilt returns as the view closes in', () => {
  const pitches = [12, 12.5, 13, 13.5, 14].map(zoom => fit(lagoon, zoom, 20).pitch)
  assert.ok(pitches[0] < 15, `zoom 12 allows ${pitches[0]}°`)
  assert.ok(pitches[1] > pitches[0] && pitches[1] < 60, `zoom 12.5 allows ${pitches[1]}°`)
  assert.deepEqual(pitches.slice(3), [60, 60])
  assert.deepEqual(pitches, pitches.toSorted((a, b) => a - b))
})

test('a camera that already fits is returned unchanged', () => {
  const opening = { center: [12.33593, 45.43804], zoom: 14.6, bearing: 45, pitch: 45, ...desktop }
  assert.deepEqual(frameCamera(opening, lagoonBounds), { center: opening.center, zoom: 14.6, pitch: 45 })
})

test('a view beside the frame may tilt away from its edge but not towards it', () => {
  const tablet = { width: 1280, height: 640 }
  const north = [12.4, 45.545]
  assert.ok(fit(north, 14.6, 0, tablet).pitch < 60)
  assert.equal(fit(north, 14.6, 180, tablet).pitch, 60)
  const east = [12.505, 45.44]
  assert.ok(fit(east, 14.6, 90, tablet).pitch < 60)
  assert.equal(fit(east, 14.6, 270, tablet).pitch, 60)
})

test('a turned view zoomed out as far as it goes keeps its level corners inside the frame', () => {
  const size = { width: 1050, height: 650 }
  const { center, zoom, pitch } = fit(lagoon, 11, 45, size)
  assert.equal(pitch, 0)
  const [west, south, east, north] = lagoonBounds
  const scale = 360 / (512 * 2 ** zoom)
  const turn = Math.PI / 4
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => [sx * size.width / 2, sy * size.height / 2])) {
    // Rotated by the bearing; screen y points down. Longitude and Mercator degrees share a scale.
    const lng = center[0] + (x * Math.cos(turn) - y * Math.sin(turn)) * scale
    const mercatorLat = Math.log(Math.tan(Math.PI / 4 + center[1] * Math.PI / 360)) * 180 / Math.PI -
      (x * Math.sin(turn) + y * Math.cos(turn)) * scale
    const lat = (2 * Math.atan(Math.exp(mercatorLat * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI
    assert.ok(lng >= west - 1e-9 && lng <= east + 1e-9, `corner longitude ${lng}`)
    assert.ok(lat >= south - 1e-9 && lat <= north + 1e-9, `corner latitude ${lat}`)
  }
})
