// Writes third-party-notices.txt into the build: the licence text of every installed package whose
// code or font reaches the bundle, with the dependencies that their prebuilt files compile in.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { noticesFile } from '../src/map-credits.js'

const licenceFile = /^(licen[cs]e|copying|notice)([-_.].*)?$/i
// Vite inlines its preload helpers and the CommonJS helpers it bundles from @rollup/plugin-commonjs.
const bundlerHelper = /^\0(vite\/|commonjsHelpers\.js)/

/** The package directory that holds a module, or undefined outside node_modules. */
function packageRoot(id) {
  const match = [...id.matchAll(/\/node_modules\/(?:@[^/]+\/)?[^/]+/g)].at(-1)
  return match ? id.slice(0, match.index + match[0].length).replace(/^\0/, '') : undefined
}

/** Node's lookup: the nearest node_modules/<name> from the requiring package upwards. */
function resolvePackage(name, from) {
  for (let directory = from; ; directory = dirname(directory)) {
    const candidate = join(directory, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dirname(directory) === directory) throw new Error(`Cannot find ${name}, required by ${from}`)
  }
}

/** The licence files of a package, or the licence section of its README when it ships none. */
export function licenceText(directory) {
  const files = readdirSync(directory).filter(name => licenceFile.test(name)).sort()
  if (files.length) return files.map(name => readFileSync(join(directory, name), 'utf8').trim()).join('\n\n')
  const readme = readdirSync(directory).find(name => /^readme(\.|$)/i.test(name))
  const section = readme && readFileSync(join(directory, readme), 'utf8').match(/^(#+)\s*licen[cs]e\b.*\n([\s\S]*?)(?=^#{1,6}\s|(?![\s\S]))/im)
  if (section?.[2].trim()) return section[2].trim()
  throw new Error('No licence text in ' + directory)
}

/** The packages that the module IDs come from, with their dependencies, sorted by name and version.
 * @param {Iterable<string>} moduleIds @param {string} projectRoot */
export function bundledPackages(moduleIds, projectRoot) {
  const packages = new Map()
  const visit = (directory, dependencies = true) => {
    if (packages.has(directory)) return
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
    packages.set(directory, manifest)
    if (!dependencies) return
    // Type declarations hold no code that a bundle can include.
    for (const name of Object.keys(manifest.dependencies ?? {}))
      if (!name.startsWith('@types/')) visit(resolvePackage(name, directory))
  }
  for (const id of moduleIds) {
    const directory = packageRoot(id)
    if (directory) visit(directory)
    // Vite's own licence file also covers the code it bundles, so its dependencies are not added.
    else if (bundlerHelper.test(id)) visit(resolvePackage('vite', projectRoot), false)
  }
  return [...packages].map(([directory, { name, version, license }]) => ({ directory, name, version, license }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, undefined, { numeric: true }))
}

/** @param {ReturnType<typeof bundledPackages>} packages */
export function noticesText(packages) {
  const rule = '='.repeat(72)
  return [
    'Venice Over Time: third-party notices',
    '',
    'The atlas build includes code, styles or fonts from the packages below. Each entry gives the',
    'package, its version and declared licence, then the licence text from the installed package.',
    ...packages.flatMap(({ directory, name, version, license }) =>
      ['', rule, `${name} ${version} (${license ?? 'no licence declared'})`, rule, '', licenceText(directory)]),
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
