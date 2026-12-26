import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { lagoonModel } from '../src/early-lagoon-model.js'

const script = fileURLToPath(new URL('../scripts/period_city/early_sites.mjs', import.meta.url))

// The script reads the model from geometry.json. This hook swaps in a c. 1200 whose basin 1 is split as build.py splits it.
const run = editions => {
  const hook = `import { registerHooks } from 'node:module'; import { readFileSync } from 'node:fs'
const source = readFileSync(0, 'utf8')
registerHooks({ load: (url, context, next) => url.endsWith('/early-lagoon/geometry.json')
  ? { format: 'json', source, shortCircuit: true } : next(url, context) })`
  return JSON.parse(execFileSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(hook)}`, script],
    { input: JSON.stringify({ bounds: lagoonModel.bounds, editions }), encoding: 'utf8', maxBuffer: 2 ** 26 }))
}

test('the block groups keep clear of the lagoon flats as well as its channels, and of no other flats', () => {
  const { features, ...c1200 } = lagoonModel.editions.c1200
  const basin = features.find(({ id }) => id === 'c1200-lagoon-1')
  const split = [
    { ...basin, classes: ['mudflat', 'mudflat', 'channel'], surfaceM: c1200.levels.working - 0.25 },
    { ...basin, id: 'c1200-lagoon-channels-1', zone: 'lagoon-channels', classes: ['channel', 'channel', 'channel'],
      surfaceM: c1200.levels.working - 1.6 },
  ]
  const others = features.filter(({ zone }) => !zone.startsWith('lagoon'))
  const { c1200: { channels } } = run({ ...lagoonModel.editions, c1200: { ...c1200, features: [...others, ...split] } })
  const expected = [...others.filter(({ classes }) => classes[1] === 'channel'), ...split]
  assert.deepEqual(channels.map(({ id }) => id).sort(), expected.map(({ id }) => id).sort())
  for (const { id, geometry } of expected) assert.deepEqual(channels.find(channel => channel.id === id).geometry, geometry, id)
})
