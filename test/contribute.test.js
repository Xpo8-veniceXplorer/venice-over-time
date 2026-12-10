import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { repository, suggestEditURL } from '../src/contribute.js'

test('a suggested edit opens the correction form filled with the place, the edition and the view', () => {
  const link = 'https://example.org/it/?era=c1729&place=le-zitelle&view=3d'
  const url = new URL(suggestEditURL({
    place: { id: 'le-zitelle', name: 'Le Zitelle & co' },
    edition: { label: 'c. 1729', title: 'Ughi' },
    link,
  }))
  assert.equal(url.origin + url.pathname, repository + '/issues/new')
  assert.equal(url.searchParams.get('template'), 'correction.yml')
  assert.equal(url.searchParams.get('title'), 'Correction: Le Zitelle & co · c. 1729')
  assert.equal(url.searchParams.get('place'), 'Le Zitelle & co (le-zitelle)')
  assert.equal(url.searchParams.get('edition'), 'c. 1729 · Ughi')
  assert.equal(url.searchParams.get('view'), link, 'the view link survives whole, with its own query')
  assert.deepEqual([...url.searchParams.keys()], ['template', 'title', 'place', 'edition', 'view'])
})

test('each field the correction link fills is a field of the correction form', () => {
  const form = readFileSync(new URL('../.github/ISSUE_TEMPLATE/correction.yml', import.meta.url), 'utf8')
  const ids = new Set([...form.matchAll(/^\s+id: (\S+)$/gm)].map(([, id]) => id))
  const url = new URL(suggestEditURL({ place: { id: 'x', name: 'X' }, edition: { label: '1500', title: 'De’ Barbari' }, link: 'https://example.org/' }))
  for (const key of url.searchParams.keys()) if (key !== 'template' && key !== 'title') assert.ok(ids.has(key), key)
})
