import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { setImmediate, setTimeout } from 'node:timers/promises'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { loadEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup, earlyBlockRoofs } from '../src/early-block-roofs.js'

// The roofs build in slices, so the page answers meanwhile. c. 840 stands in for every edition here, on a slope.
const origin = maplibregl.MercatorCoordinate.fromLngLat([12.3358, 45.4381])
const scale = origin.meterInMercatorCoordinateUnits()
const ground = ([lng]) => (lng - 12.3) * 50
globalThis.fetch = async url => new Response(await readFile(url))
const blocks = await loadEarlyBlocks('c840')

const map = { getZoom: () => 16, on() {}, off() {}, triggerRepaint() {} }
/** Attach the roofs to an empty scene, noting each busy state. */
function attach(options = {}) {
  const scene = new Scene()
  const busy = []
  const remove = earlyBlockRoofs({ eraId: 'c840', ground, onBusy: state => busy.push(state), ...options })(map, scene, origin, scale)
  return { scene, busy, remove }
}
/** A clock that gains a millisecond at each reading, so the slices do not depend on this machine's speed. */
const steadyClock = t => {
  let now = 0
  t.mock.method(performance, 'now', () => ++now)
}
async function settled({ busy }) {
  while (busy.at(-1)) await setTimeout(5)
}
const positions = group => group.children.map(part => [part.name, part.material.name, part.geometry.getAttribute('position').array])

test('the page takes turns while the roofs build, and they come out as in one go', async t => {
  steadyClock(t)
  const roofs = attach()
  let turns = 0
  while (roofs.busy.at(-1)) {
    assert.equal(roofs.scene.children.length, 0, 'no roofs show before they are whole')
    turns++
    await setTimeout(1)
  }
  // A build in one go leaves a turn or two, before and after it.
  assert.ok(turns > 5, `${turns} turns`)
  assert.deepEqual(roofs.busy, [true, false])
  assert.equal(roofs.scene.children.length, 1)
  assert.deepEqual(positions(roofs.scene.children[0]), positions(earlyBlockRoofGroup(blocks, origin, scale, '', { ground })))
})

test('a scene removed while its roofs build stops the work and leaves the busy state to the next scene', async t => {
  steadyClock(t)
  let reads = 0
  const roofs = attach({ ground: point => { reads++; return ground(point) } })
  while (!reads) await setImmediate()
  roofs.remove()
  const before = reads
  await setTimeout(200)
  assert.equal(reads, before)
  assert.equal(roofs.scene.children.length, 0)
  assert.deepEqual(roofs.busy, [true])
})

test('an error midway through the build clears the busy state', async t => {
  t.mock.method(console, 'error', () => {})
  let reads = 0
  const roofs = attach({ ground: point => { if (++reads > 100000) throw new Error('no ground'); return ground(point) } })
  await settled(roofs)
  assert.ok(reads > 100000)
  assert.deepEqual(roofs.busy, [true, false])
  assert.equal(roofs.scene.children.length, 0)
})

test('a hidden page, whose timers are slowed, builds the roofs without a pause', async t => {
  globalThis.document = /** @type {any} */ ({ hidden: true })
  t.after(() => { delete globalThis.document })
  let reads = 0
  const roofs = attach({ ground: point => { reads++; return ground(point) } })
  while (!reads) await setImmediate()
  await setImmediate()
  assert.deepEqual(roofs.busy, [true, false])
})
