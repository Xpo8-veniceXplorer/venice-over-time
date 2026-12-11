import assert from 'node:assert/strict'
import test from 'node:test'
import { siteAtPoint } from '../src/relief-pick.js'

// A plain projection: one pixel per 0.001°, y down.
const project = ([lng, lat]) => ({ x: lng * 1000, y: -lat * 1000 })
const square = (id, west, south, size) => ({
  id, geometry: { type: 'Polygon', coordinates: [[[west, south], [west + size, south], [west + size, south + size], [west, south + size], [west, south]]] },
})

test('a site is picked where its projected outline holds the point or passes within reach', () => {
  // A one-pixel site, as a small building is at an overview zoom, and a large one beside it.
  const small = square('small', 0.0105, -0.0204, 0.001)
  const large = square('large', 0.02, -0.03, 0.02)
  assert.equal(siteAtPoint({ x: 11, y: 20 }, [large, small], project, 1)?.id, 'small')
  // Within a pixel of the outline, the nearest site.
  assert.equal(siteAtPoint({ x: 12.3, y: 20 }, [small, large], project, 1)?.id, 'small')
  assert.equal(siteAtPoint({ x: 19.5, y: 20 }, [small, large], project, 1)?.id, 'large')
  // Beyond reach of every outline, nothing.
  assert.equal(siteAtPoint({ x: 15, y: 20 }, [small, large], project, 1), undefined)
})

// At an overview a click on a sub-pixel church inside or beside a larger site, such as a
// vineyard or a castrum, means the church: the nearer outline wins.
test('of the sites within reach, the one whose outline passes nearest the point is picked', () => {
  const field = square('field', 0, -0.04, 0.04)
  const church = square('church', 0.0201, -0.0204, 0.0008)
  assert.equal(siteAtPoint({ x: 20.5, y: 20 }, [field, church], project, 1)?.id, 'church')
  assert.equal(siteAtPoint({ x: 21.4, y: 20 }, [field, church], project, 1)?.id, 'church')
  // Near the field's own edge and farther from the church, the field.
  assert.equal(siteAtPoint({ x: 0.3, y: 20 }, [church, field], project, 1)?.id, 'field')
})

test('a point in a site\'s hole or between a multipolygon\'s parts picks it only within reach', () => {
  const ring = (west, south, size) => [[west, south], [west + size, south], [west + size, south + size], [west, south + size], [west, south]]
  const walled = { id: 'walled', geometry: { type: 'Polygon', coordinates: [ring(0, -0.02, 0.02), ring(0.005, -0.015, 0.01)] } }
  assert.equal(siteAtPoint({ x: 10, y: 10 }, [walled], project, 1), undefined)
  assert.equal(siteAtPoint({ x: 2, y: 10 }, [walled], project, 1)?.id, 'walled')
  const parts = { id: 'parts', geometry: { type: 'MultiPolygon', coordinates: [[ring(0, -0.002, 0.002)], [ring(0.01, -0.002, 0.002)]] } }
  assert.equal(siteAtPoint({ x: 11, y: 1 }, [parts], project, 1)?.id, 'parts')
  assert.equal(siteAtPoint({ x: 6, y: 1 }, [parts], project, 1), undefined)
})
