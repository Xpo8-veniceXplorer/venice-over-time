import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { bundledPackages, compiledPackages, licenceText, noticesText, recordFile } from '../scripts/third-party-notices.mjs'

const root = process.cwd()
const modules = join(root, 'node_modules')
const maplibre = join(modules, 'maplibre-gl/dist/maplibre-gl.js')
const record = JSON.parse(readFileSync(recordFile('maplibre-gl'), 'utf8'))

test('the MapLibre licence record matches the installed version and what its prebuilt file compiles in', () => {
  assert.equal(record.version, JSON.parse(readFileSync(join(modules, 'maplibre-gl/package.json'), 'utf8')).version)
  assert.equal(join(modules, 'maplibre-gl', record.file), maplibre)
  const direct = record.packages.filter(({ via }) => via === 'maplibre-gl ' + record.version).map(({ path }) => path).sort()
  assert.deepEqual(direct, compiledPackages(maplibre))
  for (const { text } of record.packages) assert.ok(text.trim() && !text.includes(root))
})

test('the notices give the installed packages and, at their compiled versions, the packages MapLibre compiles in', () => {
  const packages = bundledPackages([
    '\0' + maplibre + '?commonjs-es-import',
    '\0' + join(modules, 'openseadragon/build/openseadragon/openseadragon.js') + '?commonjs-module',
    join(modules, '@fontsource-variable/roboto/index.css'),
    join(root, 'src/app.js'),
  ], root)
  const listed = new Set(packages.map(({ name, version }) => name + '@' + version))
  for (const name of ['maplibre-gl', 'openseadragon', '@fontsource-variable/roboto'])
    assert.ok(packages.some(entry => entry.name === name && !entry.via), name)
  for (const { name, version } of record.packages) assert.ok(listed.has(name + '@' + version), name + '@' + version)
  assert.ok(listed.has('tslib@' + record.packages.find(({ name }) => name === 'tslib').version), 'TypeScript helpers')
  // MapLibre declares minimist but compiles none of it in.
  assert.ok(!packages.some(({ name }) => name === 'minimist'))
  assert.deepEqual([...listed], [...listed].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })))

  const notices = noticesText(packages)
  assert.match(notices, /Copyright 2011 The Roboto Project Authors/)
  assert.match(notices, /SIL OPEN FONT LICENSE Version 1\.1/)
  assert.match(notices, /Copyright \(c\) 2023, MapLibre contributors/)
  assert.match(notices, new RegExp(`^kdbush ${record.packages.find(({ name }) => name === 'kdbush').version} \\(ISC\\), compiled into maplibre-gl ${record.version}$`, 'm'))
  assert.ok(!notices.includes(root), 'no local paths')
})

test('a prebuilt file without a matching licence record stops the build', t => {
  const project = mkdtempSync(join(tmpdir(), 'notices-'))
  t.after(() => rmSync(project, { recursive: true }))
  const directory = join(project, 'node_modules', 'fake-prebuilt')
  mkdirSync(join(directory, 'dist'), { recursive: true })
  writeFileSync(join(directory, 'package.json'), JSON.stringify({ name: 'fake-prebuilt', version: '1.0.0', license: 'MIT' }))
  writeFileSync(join(directory, 'LICENSE'), 'MIT License')
  writeFileSync(join(directory, 'dist/index.js'), '')
  writeFileSync(join(directory, 'dist/index.js.map'), JSON.stringify({ sources: ['../node_modules/left-pad/index.js', '../src/index.js'] }))
  assert.deepEqual(compiledPackages(join(directory, 'dist/index.js')), ['node_modules/left-pad'])
  assert.throws(() => bundledPackages([join(directory, 'dist/index.js')], project), /fake-prebuilt 1\.0\.0 is missing or stale/)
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

test('the Amplify packages that ship no licence file give the amplify-js licence that aws-amplify ships', t => {
  const amplify = licenceText(join(modules, 'aws-amplify'))
  assert.match(amplify, /^Apache License\s+Version 2\.0/)
  for (const name of ['@aws-amplify/auth', '@aws-amplify/core']) assert.equal(licenceText(join(modules, name)), amplify, name)
  // Another package of the same scope is not covered.
  const other = mkdtempSync(join(tmpdir(), 'notices-'))
  t.after(() => rmSync(other, { recursive: true }))
  writeFileSync(join(other, 'package.json'), JSON.stringify({ name: '@aws-amplify/data-schema' }))
  assert.throws(() => licenceText(other), /No licence text/)
})
