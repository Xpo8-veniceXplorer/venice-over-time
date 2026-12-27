import assert from 'node:assert/strict'
import test from 'node:test'
import { mapEvents, reports } from '../src/analytics.js'

const view = { era: '1500', place: 'ponte-di-rialto', view: '3d', todaySplit: false }

test('only the live atlas reports, so local work, previews and forks send nothing', () => {
  assert.ok(reports('venicethroughtime.venicexplorer.com'))
  for (const host of ['127.0.0.1', 'localhost', 'venicexplorer.com', 'someone.github.io', undefined]) assert.ok(!reports(host), host)
})

test('the opening view and a moved camera are not events', () => {
  assert.deepEqual(mapEvents(undefined, view), [])
  assert.deepEqual(mapEvents(view, { ...view, camera: { zoom: 18 } }), [])
})

test('a new date is one event, though it can bring its own place and view', () => {
  assert.deepEqual(mapEvents(view, { era: '1846', place: 'arsenale', view: 'historic', todaySplit: false }),
    [['atlas_date_changed', { era: '1846', place: 'arsenale', view: 'historic', from_era: '1500' }]])
})

test('a new place and a new view are separate events', () => {
  assert.deepEqual(mapEvents(view, { ...view, place: 'arsenale' }),
    [['atlas_place_opened', { era: '1500', place: 'arsenale', view: '3d' }]])
  assert.deepEqual(mapEvents(view, { ...view, place: 'arsenale', view: 'print' }).map(([name]) => name),
    ['atlas_place_opened', 'atlas_view_changed'])
  assert.deepEqual(mapEvents(view, { ...view, place: '' }), [], 'an area view has no place')
})

test('the 3D city split with today is a view of its own', () => {
  assert.deepEqual(mapEvents(view, { ...view, todaySplit: true }),
    [['atlas_view_changed', { era: '1500', place: 'ponte-di-rialto', view: '3d-split', from_view: '3d' }]])
})
