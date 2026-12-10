import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contact, repository, suggestEditMail, suggestEditURL } from '../src/contribute.js'
import { shell } from '../src/template.js'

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

test('a suggested edit by email carries the same place, edition and view, readable in a mail client', () => {
  const link = 'https://example.org/it/?era=c1729&place=le-zitelle&view=3d'
  const href = suggestEditMail({ place: { id: 'le-zitelle', name: 'Le Zitelle & co' }, edition: { label: 'c. 1729', title: 'Ughi' }, link })
  assert.ok(href.startsWith('mailto:' + contact + '?'))
  assert.ok(!href.includes('+'), 'spaces are %20, never +, which mail clients show literally')
  const query = new URLSearchParams(href.slice(href.indexOf('?') + 1))
  assert.deepEqual([...query.keys()], ['subject', 'body'])
  assert.equal(query.get('subject'), 'Correction: Le Zitelle & co · c. 1729')
  const body = query.get('body').split('\r\n')
  assert.equal(body[0], 'Place · Luogo: Le Zitelle & co (le-zitelle)')
  assert.equal(body[1], 'Edition · Edizione: c. 1729 · Ughi')
  assert.equal(body[2], 'View · Vista: ' + link, 'the view link survives whole, with its own query')
})

test('the header links to the contributing guide in the reader’s language', () => {
  for (const [locale, guide] of [['en', 'CONTRIBUTING.md'], ['it', 'CONTRIBUTING.it.md']]) {
    const html = shell(locale)
    const guides = [...html.matchAll(/href="([^"]*CONTRIBUTING[^"]*)"/g)].map(([, href]) => href)
    assert.ok(guides.length > 0, locale)
    for (const href of guides) assert.equal(href, repository + '/blob/main/' + guide, locale)
  }
})
