/* global fetch */
// Records the licences of the packages that an installed package's prebuilt file compiles in, at the
// versions of that package's own lockfile, or of the pnpm store its source map names, for scripts/third-party-notices.mjs. It follows the prebuilt
// files of those packages in turn. It needs the network. Run it after upgrading the package:
//   node scripts/prebuilt-licences.mjs maplibre-gl
//   node scripts/prebuilt-licences.mjs posthog-js dist/module.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import console from 'node:console'
import process from 'node:process'
import { compiledPackages, licenceText, recordFile } from './third-party-notices.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'prebuilt-licences-'))

/** The lockfile of a package's repository at the tag of its version. */
async function lockfile({ repository, version }) {
  const slug = (repository?.url ?? repository).match(/github\.com[/:]([^/]+\/[^/.]+)/)[1]
  const url = `https://raw.githubusercontent.com/${slug}/v${version}/package-lock.json`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return { url, packages: (await response.json()).packages }
}

const unpacked = new Map()
/** The published package at a version, unpacked into the scratch folder. */
function unpack(name, version) {
  const spec = `${name}@${version}`
  if (!unpacked.has(spec)) {
    const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', spec, '--json', '--pack-destination', scratch], { encoding: 'utf8' }))
    const target = join(scratch, filename.replace(/\.tgz$/, ''))
    mkdirSync(target)
    execFileSync('tar', ['-xzf', join(scratch, filename), '-C', target])
    unpacked.set(spec, join(target, 'package'))
  }
  return unpacked.get(spec)
}

/** @param {string} directory @param {string} file the prebuilt file, relative to the package */
async function compiledLicences(directory, file) {
  const paths = compiledPackages(join(directory, file))
  if (!paths.length) return []
  const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
  const { sources } = JSON.parse(readFileSync(join(directory, file + '.map'), 'utf8'))
  // pnpm's store path holds the version: links/@/<name>/<version>/<hash>/node_modules/<name>/.
  const stored = path => sources.map(source => source.match(/\/links\/(?:@\/)?((?:@[^/]+\/)?[^/]+)\/([^/]+)\/[^/]+\/(node_modules\/.+)/))
    .find(match => match && path === 'node_modules/' + match[1] && match[3].startsWith(path + '/'))?.[2]
  const lock = paths.every(stored) ? undefined : await lockfile(manifest)
  const entries = []
  for (const path of paths) {
    const version = stored(path) ?? lock.packages[path].version
    const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length)
    const published = unpack(name, version)
    const { license } = JSON.parse(readFileSync(join(published, 'package.json'), 'utf8'))
    entries.push({ name, version, license, via: `${manifest.name} ${manifest.version}`, path, lockfile: lock?.url, text: licenceText(published) })
    // The files of this package that the source map names may be prebuilt bundles themselves.
    const inner = new Set(sources.flatMap(source => source.split(path + '/')[1] ?? []))
    for (const nested of inner) if (existsSync(join(published, nested))) entries.push(...await compiledLicences(published, nested))
  }
  return entries
}

const name = process.argv[2]
const directory = join('node_modules', name)
const { version, main } = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
const file = process.argv[3] ?? main
const packages = await compiledLicences(directory, file)
writeFileSync(recordFile(name), JSON.stringify({ package: name, version, file, packages }, null, 2) + '\n')
console.log(`${recordFile(name)}: ${packages.length} packages`)
