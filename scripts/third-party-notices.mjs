// Writes third-party-notices.txt into the build: the licence text of every installed package whose
// code or font reaches the bundle, and of the packages that their prebuilt files compile in.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { URL, fileURLToPath } from 'node:url'
import { noticesFile } from '../src/map-credits.js'

const licenceFile = /^(licen[cs]e|copying|notice)([-_.].*)?$/i
// Vite inlines its preload helpers and the CommonJS helpers it bundles from @rollup/plugin-commonjs.
const bundlerHelper = /^\0(vite\/|commonjsHelpers\.js)/
const records = new URL('./prebuilt-licences/', import.meta.url)

/** The package directory that holds a file, or undefined outside node_modules. */
function packageRoot(file) {
  const match = [...file.matchAll(/\/node_modules\/(?:@[^/]+\/)?[^/]+/g)].at(-1)
  return match ? file.slice(0, match.index + match[0].length) : undefined
}

/** Node's lookup: the nearest node_modules/<name> from the given directory upwards. */
function resolvePackage(name, from) {
  for (let directory = from; ; directory = dirname(directory)) {
    const candidate = join(directory, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dirname(directory) === directory) throw new Error(`Cannot find ${name} from ${from}`)
  }
}

// Packages that ship neither a licence file nor a README licence section, and the package from the same
// repository whose licence file covers them: amplify-js publishes its Apache-2.0 LICENSE only in aws-amplify.
const sharedLicence = { '@aws-amplify/auth': 'aws-amplify', '@aws-amplify/core': 'aws-amplify' }

/** The licence files of a package, the licence section of its README when it ships none, or the licence file
 * of the package in `sharedLicence` that covers it. */
export function licenceText(directory) {
  const files = readdirSync(directory).filter(name => licenceFile.test(name)).sort()
  if (files.length) return files.map(name => readFileSync(join(directory, name), 'utf8').trim()).join('\n\n')
  const readme = readdirSync(directory).find(name => /^readme(\.|$)/i.test(name))
  const section = readme && readFileSync(join(directory, readme), 'utf8').match(/^(#+)\s*licen[cs]e\b.*\n([\s\S]*?)(?=^#{1,6}\s|(?![\s\S]))/im)
  if (section?.[2].trim()) return section[2].trim()
  const manifest = join(directory, 'package.json')
  const covering = existsSync(manifest) && sharedLicence[JSON.parse(readFileSync(manifest, 'utf8')).name]
  if (covering) return licenceText(resolvePackage(covering, directory))
  throw new Error('No licence text in ' + directory)
}

/** The packages that a prebuilt file compiles in, as `node_modules/...` lockfile paths, read from its source map.
 * pnpm keeps a package in a store under `node_modules/.bin`, which is no package itself.
 * @param {string} file @returns {string[]} */
export function compiledPackages(file) {
  if (!existsSync(file + '.map')) return []
  const { sources } = JSON.parse(readFileSync(file + '.map', 'utf8'))
  const paths = sources.flatMap(source =>
    source.match(/(?:^|\/)(node_modules\/(?:(?:@[^/]+\/)?[^/]+\/node_modules\/)*(?!\.)(?:@[^/]+\/)?[^/]+)\//)?.[1] ?? [])
  return [...new Set(paths)].sort()
}

export const recordFile = name => fileURLToPath(new URL(name.replace('/', '__') + '.json', records))

/** The recorded licences of what a prebuilt package compiles in. The record must match the installed version and source map. */
function prebuiltLicences(name, version, compiled) {
  const record = existsSync(recordFile(name)) ? JSON.parse(readFileSync(recordFile(name), 'utf8')) : undefined
  const recorded = record?.packages.filter(({ via }) => via === `${name} ${version}`).map(({ path }) => path).sort()
  if (record?.version !== version || JSON.stringify(recorded) !== JSON.stringify(compiled))
    throw new Error(`The licence record of the packages compiled into ${name} ${version} is missing or stale. Run: node scripts/prebuilt-licences.mjs ${name}`)
  return record.packages
}

/** Every package that reaches the bundle, with its licence text, sorted by name and version.
 * @param {Iterable<string>} moduleIds @param {string} projectRoot */
export function bundledPackages(moduleIds, projectRoot) {
  const packages = new Map()
  const add = entry => {
    const key = entry.name + '@' + entry.version
    const listed = packages.get(key)
    if (!listed) packages.set(key, entry)
    // The same version compiled into two prebuilt files names both.
    else if (listed.via && entry.via && !listed.via.split(' and ').includes(entry.via)) listed.via += ' and ' + entry.via
  }
  const installed = directory => {
    const { name, version, license } = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
    add({ name, version, license, text: licenceText(directory) })
    return { name, version }
  }
  const files = new Set()
  for (const id of moduleIds) {
    const file = id.replace(/^\0/, '').replace(/\?.*$/, '')
    const directory = packageRoot(file)
    // Vite's own licence file also covers the code it bundles.
    if (!directory) {
      if (bundlerHelper.test(id)) installed(resolvePackage('vite', projectRoot))
      continue
    }
    const { name, version } = installed(directory)
    if (files.has(file)) continue
    files.add(file)
    const compiled = compiledPackages(file)
    if (compiled.length) for (const entry of prebuiltLicences(name, version, compiled)) add({ ...entry })
  }
  return [...packages.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, undefined, { numeric: true }))
}

/** @param {ReturnType<typeof bundledPackages>} packages */
export function noticesText(packages) {
  const rule = '='.repeat(72)
  return [
    'Venice Over Time: third-party notices',
    '',
    'The atlas build includes code, styles or fonts from the packages below. Each entry gives the',
    'package, its version and declared licence, then the licence text that the package ships.',
    'Packages compiled into another package\'s prebuilt file name it and appear at the version it compiled.',
    ...packages.flatMap(({ name, version, license, via, text }) =>
      ['', rule, `${name} ${version} (${license ?? 'no licence declared'})${via ? ', compiled into ' + via : ''}`, rule, '', text]),
    '',
  ].join('\n')
}

export function thirdPartyNoticesPlugin() {
  let projectRoot = ''
  return {
    name: 'third-party-notices',
    configResolved(config) {
      projectRoot = config.root
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: noticesFile, source: noticesText(bundledPackages(this.getModuleIds(), projectRoot)) })
    },
  }
}
