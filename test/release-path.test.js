import test from 'node:test'
import assert from 'node:assert/strict'
import { pagePath, pageRoot, releasePath } from '../src/release-path.js'

const release = '/releases/' + 'a'.repeat(64)

function at(pathname, served, run, folders) {
  const saved = { location: globalThis.location, document: globalThis.document }
  globalThis.location = { pathname }
  globalThis.document = { documentElement: { dataset: { release: served, folders } } }
  try { run() } finally { Object.assign(globalThis, saved) }
}

test('a plain address loads its release files and links plain pages', () => at('/it/', release, () => {
  assert.equal(releasePath('/city/a.json'), release + '/city/a.json')
  assert.equal(pagePath('/it/'), '/it/')
  assert.equal(pageRoot(release), '')
}))

test('a page loads the folders it names from their own addresses and the rest from its release', () => at('/', release, () => {
  assert.equal(releasePath('/city/tiles/{z}/{x}/{y}.pbf'), '/releases/' + 'c'.repeat(64) + '/city/tiles/{z}/{x}/{y}.pbf')
  assert.equal(releasePath('/maps/a.webp'), release + '/maps/a.webp')
  assert.equal(releasePath(''), release)
}, JSON.stringify({ city: 'c'.repeat(64) })))

test('a pinned address keeps files and pages on its release', () => at(release + '/it/', '', () => {
  assert.equal(releasePath('/city/a.json'), release + '/city/a.json')
  assert.equal(pagePath('/it/'), release + '/it/')
  assert.equal(pageRoot('..'), '..')
}))

test('development serves files and pages from the root', () => at('/', '', () => {
  assert.equal(releasePath('/city/a.json'), '/city/a.json')
  assert.equal(pagePath('/it/'), '/it/')
}))
