import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { bundledPackages, licenceText, noticesText } from '../scripts/third-party-notices.mjs'

const root = process.cwd()
const modules = join(root, 'node_modules')

test('the notices cover each bundled package and the dependencies its prebuilt file compiles in', () => {
  const packages = bundledPackages([
    join(modules, 'maplibre-gl/dist/maplibre-gl.js'),
    '\0' + join(modules, 'openseadragon/build/openseadragon/openseadragon.js') + '?commonjs-module',
    join(modules, '@fontsource-variable/plus-jakarta-sans/index.css'),
    join(root, 'src/app.js'),
  ], root)
  const names = packages.map(({ name, version }) => name + '@' + version)
  for (const name of ['maplibre-gl', 'openseadragon', '@fontsource-variable/plus-jakarta-sans', 'earcut', 'kdbush', '@maplibre/mlt'])
    assert.ok(packages.some(entry => entry.name === name), name)
  // Two copies of pbf are installed: maplibre-gl's and the one nested under @maplibre/vt-pbf.
  assert.equal(packages.filter(({ name }) => name === 'pbf').length, 2)
  assert.ok(!names.some(name => name.startsWith('@types/')))
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })))

  const notices = noticesText(packages)
  assert.match(notices, /Copyright 2020 The Plus Jakarta Sans Project Authors/)
  assert.match(notices, /SIL OPEN FONT LICENSE Version 1\.1/)
  assert.match(notices, /Copyright \(c\) 2023, MapLibre contributors/)
  assert.ok(!notices.includes(root), 'no local paths')
})

test('Vite helpers bring in Vite’s licence file but not its own dependencies', () => {
  const names = bundledPackages(['\0vite/preload-helper.js', '\0commonjsHelpers.js'], root).map(({ name }) => name)
  assert.deepEqual(names, ['vite'])
})

test('a package without a licence file gives the licence section of its README, or stops the build', t => {
  assert.match(licenceText(join(modules, 'murmurhash-js')), /^Copyright \(c\) 2011 Gary Court\n\nPermission is hereby granted/)
  const empty = mkdtempSync(join(tmpdir(), 'notices-'))
  t.after(() => rmSync(empty, { recursive: true }))
  writeFileSync(join(empty, 'README.md'), '# Example\n\nNo terms here.\n')
  assert.throws(() => licenceText(empty), /No licence text/)
})
