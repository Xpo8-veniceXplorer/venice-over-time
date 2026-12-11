// Publish a verified build to the atlas on AWS and make it current, or make an
// earlier release current again by its manifest version, as stage.mjs does
// locally. Each release keeps its own directory, releases/<manifest-version>/,
// so open tabs and shared links keep working after a switch. Needs the AWS CLI
// signed in to the account that holds the stack from infra/aws/atlas.yml.
import { execFileSync } from 'node:child_process'
import { constants } from 'node:fs'
import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { argv, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'
import { verifyCollection } from './collection.mjs'
import { immutable, lagoon, types } from './serve.mjs'

const stack = 'vx-old-map'
const region = 'us-east-1'
const manifestName = 'collection-manifest.json'

// The headers serve.mjs sends for each file to a browser that accepts gzip.
// CloudFront cannot negotiate the lagoon context's sidecar, so where the build
// has one, its gzipped bytes are stored in the context's place.
export function objectHeaders(path, paths) {
  if ('/' + path === lagoon && paths.includes(path + '.gz')) return { type: types['.geojson'], encoding: 'gzip' }
  if (path.endsWith('.json.gz')) return { type: types['.json'], encoding: 'gzip' }
  return { type: types[extname(path)] || 'application/octet-stream' }
}

function aws(...args) {
  return execFileSync('aws', [...args, '--region', region], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

// Upload from a verified copy of the build, as stage.mjs installs one: one
// upload per set of headers, from a directory holding only those files.
async function upload(build, version, paths, prefix) {
  const scratch = await mkdtemp(join(tmpdir(), 'atlas-publish-'))
  try {
    const copy = join(scratch, 'build')
    await cp(build, copy, { recursive: true, mode: constants.COPYFILE_FICLONE })
    if (await verifyCollection(copy) !== version) throw new Error('Build changed during copy')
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
        '--content-type', headers.type, '--cache-control', immutable,
        ...(headers.encoding ? ['--content-encoding', headers.encoding] : []))
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

export async function publish(input) {
  const outputs = JSON.parse(aws('cloudformation', 'describe-stacks', '--stack-name', stack,
    '--query', 'Stacks[0].Outputs', '--output', 'json'))
  const output = name => outputs.find(entry => entry.OutputKey === name).OutputValue
  const bucket = output('Bucket')
  const store = output('Store')

  const restoring = /^[a-f0-9]{64}$/.test(input)
  const version = restoring ? input : await verifyCollection(input)
  const prefix = `s3://${bucket}/releases/${version}/`
  const manifest = JSON.parse(restoring
    ? aws('s3', 'cp', prefix + manifestName, '-')
    : await readFile(join(input, manifestName), 'utf8'))
  if (manifest.version !== version) throw new Error('Manifest does not name release ' + version)
  const paths = [...manifest.files.map(([path]) => path), manifestName]
  if (!restoring) await upload(input, version, paths, prefix)

  const stored = new Set(JSON.parse(aws('s3api', 'list-objects-v2', '--bucket', bucket,
    '--prefix', `releases/${version}/`, '--query', 'Contents[].Key', '--output', 'json')) || [])
  const missing = paths.filter(path => !stored.has(`releases/${version}/${path}`))
  if (missing.length) throw new Error(`releases/${version}/ lacks ${missing.length} files, such as ${missing[0]}`)

  const { ETag } = JSON.parse(aws('cloudfront-keyvaluestore', 'describe-key-value-store',
    '--kvs-arn', store, '--output', 'json'))
  aws('cloudfront-keyvaluestore', 'put-key', '--kvs-arn', store,
    '--key', 'current', '--value', version, '--if-match', ETag)
  return version
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  if (argv.length !== 3) throw new Error('Usage: node scripts/release/publish-aws.mjs <build-dir|version>')
  stdout.write(await publish(argv[2]) + '\n')
}
