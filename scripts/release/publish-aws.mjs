// Publish a verified build to the atlas on AWS and make it current, or make an
// earlier release current again by its manifest version, as stage.mjs does
// locally. Each release keeps its own directory, releases/<manifest-version>/,
// so open tabs and shared links keep working after a switch. The large data
// folders are also stored at addresses named by their contents, which the plain
// pages load them from (stableFolders in serve.mjs). Needs the AWS CLI signed
// in to the account that holds the stack from infra/aws/atlas.yml.
import { execFileSync } from 'node:child_process'
import { constants } from 'node:fs'
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { argv, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'
import { origin } from '../../src/seo.js'
import { verifyCollection } from './collection.mjs'
import { documentPage, pageCache, pageFolders, publicPage } from './pages.mjs'
import { lagoon, objectHeaders, stableFolders, types } from './serve.mjs'

const stack = 'vx-old-map'
const region = 'us-east-1'
const manifestName = 'collection-manifest.json'

function aws(...args) {
  return execFileSync('aws', [...args, '--region', region], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

// One upload per set of headers, from a directory holding only those files.
async function upload(copy, scratch, paths, prefix) {
  const groups = new Map()
  for (const path of paths) {
    const headers = objectHeaders(path, paths)
    const key = JSON.stringify(headers)
    if (!groups.has(key)) groups.set(key, { headers, directory: join(scratch, String(groups.size)) })
    const target = join(groups.get(key).directory, path)
    await mkdir(dirname(target), { recursive: true })
    const source = '/' + path === lagoon && headers.encoding ? path + '.gz' : path
    await copyFile(join(copy, source), target, constants.COPYFILE_FICLONE)
  }
  for (const { headers, directory } of groups.values())
    aws('s3', 'cp', directory, prefix, '--recursive', '--only-show-errors',
      '--content-type', headers.type, '--cache-control', headers.cache,
      ...(headers.encoding ? ['--content-encoding', headers.encoding] : []))
}

/** The files among a release's paths that are its pages. */
export const pagePaths = paths => paths.filter(path => path.endsWith('index.html') && documentPage('/' + path))

/** Write the pages at their plain addresses, or none for a release from before them. */
export async function writePages(copy, directory, version, paths, folders = {}) {
  const written = []
  for (const path of pagePaths(paths)) {
    const html = publicPage(await readFile(join(copy, path), 'utf8'), version, documentPage('/' + path), folders)
    if (!html) return []
    await mkdir(dirname(join(directory, path)), { recursive: true })
    await writeFile(join(directory, path), html)
    written.push(path)
  }
  return written
}

function list(bucket, prefix) {
  return new Set(JSON.parse(aws('s3api', 'list-objects-v2', '--bucket', bucket,
    '--prefix', prefix, '--query', 'Contents[].Key', '--output', 'json')) || [])
}

export async function publish(input, site = origin) {
  const outputs = JSON.parse(aws('cloudformation', 'describe-stacks', '--stack-name', stack,
    '--query', 'Stacks[0].Outputs', '--output', 'json'))
  const output = name => outputs.find(entry => entry.OutputKey === name).OutputValue
  const bucket = output('Bucket')
  const store = output('Store')

  // Publish from a verified copy of the build, as stage.mjs installs one.
  const scratch = await mkdtemp(join(tmpdir(), 'atlas-publish-'))
  try {
    const restoring = /^[a-f0-9]{64}$/.test(input)
    const copy = join(scratch, 'build')
    if (!restoring) await cp(input, copy, { recursive: true, mode: constants.COPYFILE_FICLONE })
    const version = restoring ? input : await verifyCollection(copy)
    const prefix = `s3://${bucket}/releases/${version}/`
    const manifest = JSON.parse(restoring
      ? aws('s3', 'cp', prefix + manifestName, '-')
      : await readFile(join(copy, manifestName), 'utf8'))
    if (manifest.version !== version) throw new Error('Manifest does not name release ' + version)
    const paths = [...manifest.files.map(([path]) => path), manifestName]
    // A version names its files' contents, so a release that is already stored, such as after a
    // change to the guides alone, needs no second upload.
    const uploaded = list(bucket, `releases/${version}/`)
    if (!restoring && !paths.every(path => uploaded.has(`releases/${version}/${path}`)))
      await upload(copy, scratch, paths, prefix)
    // The folders come before the pages that name them. A restored release has those its pages name already.
    const entry = `pages/${version}/index.html`
    const folders = !restoring ? stableFolders(manifest.files)
      : list(bucket, entry).has(entry) ? pageFolders(aws('s3', 'cp', `s3://${bucket}/${entry}`, '-')) : {}
    for (const [folder, id] of Object.entries(folders)) {
      const held = paths.filter(path => path.startsWith(folder + '/'))
      const lacking = () => {
        const there = list(bucket, `releases/${id}/`)
        return held.filter(path => !there.has(`releases/${id}/${path}`))
      }
      if (!restoring && lacking().length) await upload(copy, join(scratch, id), held, `s3://${bucket}/releases/${id}/`)
      const absent = lacking()
      if (absent.length) throw new Error(`releases/${id}/ lacks ${absent.length} files, such as ${absent[0]}`)
      if (restoring) continue
      // The live site has to answer for one file of each kind before a page sends visitors there. 401 is the preview password.
      const kinds = new Map(held.map(path => [JSON.stringify(objectHeaders(path, held)), path]))
      for (const path of kinds.values()) {
        const { status } = await globalThis.fetch(`${site}/releases/${id}/${path}`, { method: 'HEAD' })
        if (![200, 401].includes(status)) throw new Error(`${site}/releases/${id}/${path} answers ${status}`)
      }
    }
    if (!restoring) {
      const plain = join(scratch, 'pages')
      const written = await writePages(copy, plain, version, paths, folders)
      if (written.length)
        aws('s3', 'cp', plain, `s3://${bucket}/pages/${version}/`, '--recursive', '--only-show-errors',
          '--content-type', types['.html'], '--cache-control', pageCache)
      const storedPages = list(bucket, `pages/${version}/`)
      const absent = written.filter(path => !storedPages.has(`pages/${version}/${path}`))
      if (absent.length) throw new Error(`pages/${version}/ lacks ${absent.join(', ')}`)
    }

    const stored = list(bucket, `releases/${version}/`)
    const missing = paths.filter(path => !stored.has(`releases/${version}/${path}`))
    if (missing.length) throw new Error(`releases/${version}/ lacks ${missing.length} files, such as ${missing[0]}`)

    const { ETag } = JSON.parse(aws('cloudfront-keyvaluestore', 'describe-key-value-store',
      '--kvs-arn', store, '--output', 'json'))
    // "pages" names the release whose pages answer at their plain addresses. While it differs
    // from "current", as for a release from before them, the function redirects to the release.
    const puts = [{ Key: 'current', Value: version }]
    const plainPages = list(bucket, `pages/${version}/`)
    if (pagePaths(paths).every(path => plainPages.has(`pages/${version}/${path}`))) puts.push({ Key: 'pages', Value: version })
    aws('cloudfront-keyvaluestore', 'update-keys', '--kvs-arn', store,
      '--puts', JSON.stringify(puts), '--if-match', ETag)
    return version
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  if (argv.length !== 3) throw new Error('Usage: node scripts/release/publish-aws.mjs <build-dir|version>')
  stdout.write(await publish(argv[2]) + '\n')
}
