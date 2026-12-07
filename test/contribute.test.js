import test from 'node:test'
import assert from 'node:assert/strict'
import { repository, suggestEditURL } from '../src/contribute.js'

test('a suggested edit opens a new issue that names the place, the edition and the view', () => {
  const link = 'https://example.org/it/?era=c1729&place=le-zitelle&view=3d'
  const url = new URL(suggestEditURL({
    place: { id: 'le-zitelle', name: 'Le Zitelle & co' },
    edition: { label: 'c. 1729', title: 'Ughi' },
    link,
  }))
  assert.equal(url.origin + url.pathname, repository + '/issues/new')
  assert.equal(url.searchParams.get('title'), 'Correction: Le Zitelle & co · c. 1729')
  const body = url.searchParams.get('body')
  assert.match(body, /^\*\*Place:\*\* Le Zitelle & co \(`le-zitelle`\)$/m)
  assert.match(body, /^\*\*Edition:\*\* c\. 1729 · Ughi$/m)
  assert.ok(body.includes('**View:** ' + link + '\n'), 'the view link survives whole, with its own query')
  assert.deepEqual([...url.searchParams.keys()], ['title', 'body'])
})
