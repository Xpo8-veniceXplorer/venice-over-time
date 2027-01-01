// The 3D city kept under another view: which map comes back, and when its memory is released instead.
import assert from 'node:assert/strict'
import test from 'node:test'
import { coveredMap, keepMs } from '../src/covered-map.js'

const era = { id: '1500' }

function setup(t, { finished = true, touch = false, view = 'historic' } = {}) {
  const page = Object.assign(new EventTarget(), { hidden: false })
  globalThis.document = /** @type {any} */ (page)
  globalThis.matchMedia = /** @type {any} */ (query => ({ matches: query === '(pointer: coarse)' && touch }))
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, 'matchMedia')
  })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const map = {
    destroyed: 0, loseContext: () => {},
    cover(_, onContextLost) {
      map.loseContext = onContextLost
      return finished
    },
    destroy() { map.destroyed++ },
  }
  const covered = coveredMap()
  covered.cover(map, era, view)
  const hide = () => {
    page.hidden = true
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return { covered, map, hide }
}

test('a finished city comes back once, and nothing releases it after that', t => {
  const { covered, map, hide } = setup(t)
  t.mock.timers.tick(keepMs - 1)
  assert.equal(covered.take(era, true), map)
  assert.equal(covered.take(era, true), undefined)
  t.mock.timers.tick(keepMs)
  hide()
  map.loseContext()
  assert.equal(map.destroyed, 0)
})

test('the kept city stays while its edition shows other views', t => {
  const { covered, map } = setup(t)
  assert.equal(covered.take(era, false), undefined)
  assert.equal(covered.take(era, false), undefined)
  assert.equal(map.destroyed, 0)
  assert.equal(covered.take(era, true), map)
})

test('a map that cannot be kept is destroyed', t => {
  const { covered, map } = setup(t, { finished: false })
  assert.equal(map.destroyed, 1)
  assert.equal(covered.take(era, true), undefined)
  t.mock.timers.tick(keepMs)
  assert.equal(map.destroyed, 1)
})

for (const [name, leave] of /** @type {[string, (kept: ReturnType<typeof setup>, t: import('node:test').TestContext) => void][]} */ ([
  ['its time is up', (_, t) => t.mock.timers.tick(keepMs)],
  ['the page is hidden', ({ hide }) => hide()],
  ['the browser takes its context', ({ map }) => map.loseContext()],
  ['another edition opens', ({ covered }) => covered.take({ id: 'c1600' }, true)],
  ['another edition opens in another view', ({ covered }) => covered.take({ id: '1846' }, false)],
])) test(`the kept city is destroyed once when ${name}`, t => {
  const kept = setup(t)
  leave(kept, t)
  assert.equal(kept.map.destroyed, 1)
  assert.equal(kept.covered.take(era, true), undefined)
  t.mock.timers.tick(keepMs)
  kept.hide()
  assert.equal(kept.map.destroyed, 1)
})

test('a phone or tablet keeps the city behind the woodcut', t => {
  const { covered, map } = setup(t, { touch: true, view: 'print' })
  assert.equal(covered.take(era, true), map)
})

for (const view of ['historic', 'split', 'today']) {
  test('a phone or tablet destroys the city when ' + view + ' opens', t => {
    assert.equal(setup(t, { touch: true, view }).map.destroyed, 1)
  })
}
