// npm run test:quick: every test file except the eight that take 71% of the suite's time.
// CI always runs them all. Run one yourself (node --test test/<name>.test.js) when you change what it covers.
import { spawnSync } from 'node:child_process'
import { log } from 'node:console'
import { existsSync, readdirSync } from 'node:fs'
import { argv, execPath, exit } from 'node:process'
import { URL } from 'node:url'

/** The slow files and what each covers. Seconds are from CI on 14 December 2026, 4,890 in all. */
const slow = {
  'early-settlement-relief': 'conjectural houses, boats and fences on the early relief (646 s)',
  boats: 'boats under way and moored, every edition (612 s)',
  'early-relief-footprints': 'the early relief and its terraces (607 s)',
  'early-settlement-water': 'early landings, boats, fences and gardens (497 s)',
  'early-settlement': 'the early settlement generator and its stored outputs (477 s)',
  'people-streets': 'walkers on the streets, every edition (275 s)',
  'people-ground': 'people standing on open ground, every edition (268 s)',
  'boat-placement': 'where the boat generator places each type (106 s)',
}
const test = new URL('../test/', import.meta.url)
for (const name of Object.keys(slow)) {
  if (!existsSync(new URL(`${name}.test.js`, test))) throw new Error(`test/${name}.test.js is gone: update scripts/test-quick.mjs`)
}
const files = readdirSync(test).filter(file => file.endsWith('.test.js') && !(file.slice(0, -'.test.js'.length) in slow))
const { status } = spawnSync(execPath, ['--test', '--test-concurrency=4', ...argv.slice(2), ...files.map(file => `test/${file}`)],
  { cwd: new URL('..', import.meta.url), stdio: 'inherit' })
log('\nNot run here; CI runs them:')
for (const [name, covers] of Object.entries(slow)) log(`  test/${name}.test.js: ${covers}`)
exit(status ?? 1)
