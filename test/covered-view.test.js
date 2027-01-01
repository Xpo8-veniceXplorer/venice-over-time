// The 3D city behind a survey view of its edition: outside the page, silent, and back without a new map.
import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

test('a survey view keeps the finished city out of the page and hands it back', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  // The boats sail once their record loads.
  Object.assign(globalThis, { requestAnimationFrame: () => 0, cancelAnimationFrame() {} })
  const host = app.get('geography'), status = app.get('map-status')
  const show = (view, era = '1846') => app.open(`/?era=${era}&view=${view}&cam=12.3359,45.438,14.8,40,0`)
  const finish = map => waitFor(() => {
    map.fire('idle')
    return host.getAttribute('aria-busy') === 'false'
  })
  /** Open 3D, let it finish, then open the survey. */
  const cover = async () => {
    await show('3d')
    const shown = () => app.maps.findLast(map => !map.removed)
    await waitFor(() => shown()?.getLayer('period-scene'))
    const city = shown()
    await finish(city)
    const page = host.children, count = app.maps.length
    await show('historic')
    await waitFor(() => app.maps.length > count)
    return { city, page, survey: app.maps.at(-1) }
  }

  const { city, page, survey } = await cover()
  assert.equal(city.removed, undefined)
  const shown = host.children
  assert.ok(shown.length && !shown.some(element => page.includes(element)), 'only the survey is in the page')
  city.fire('idle')
  assert.equal(host.getAttribute('aria-busy'), undefined, 'the city reports nothing while covered')
  await show('3d')
  assert.equal(survey.removed, true)
  assert.equal(app.maps.length, 2, 'no new map')
  assert.deepEqual(host.children, page)
  await finish(city)

  // The covered city fails, then another edition opens: it goes, and the survey in the page notices nothing.
  for (const leave of [
    map => map.fire('error', { error: new Error('offline'), sourceId: 'buildings' }),
    map => map.fire('webglcontextlost'),
    () => show('historic', 'c1886'),
  ]) {
    const kept = await cover()
    const before = host.children
    host.setAttribute('aria-busy', 'survey')
    await leave(kept.city)
    await waitFor(() => kept.city.removed)
    assert.equal(kept.survey.removed, undefined)
    assert.deepEqual(host.children, before)
    assert.equal(host.getAttribute('aria-busy'), leave.length ? 'survey' : undefined)
    assert.equal(status.hidden, true)
    const count = app.maps.length
    await show('3d')
    await waitFor(() => app.maps.length > count)
  }

  // An early map is not kept.
  await show('3d', 'c1200')
  const early = app.maps.at(-1)
  await waitFor(() => early.getLayer('period-scene'))
  await finish(early)
  await show('flat', 'c1200')
  assert.equal(early.removed, true)
})
