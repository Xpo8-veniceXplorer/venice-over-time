import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const manifestName = 'collection-manifest.json'

async function digest(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

async function inventory(root, directory = '') {
  const files = []
  const entries = (await readdir(join(root, directory), { withFileTypes: true })).sort((a,b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
  for (const entry of entries) {
    const path = directory ? directory + '/' + entry.name : entry.name
    if (path === manifestName) continue
    if (entry.isDirectory()) files.push(...await inventory(root, path))
    else if (entry.isFile()) files.push([path, await digest(join(root, path))])
    else throw new Error('Expected a regular release asset: ' + path)
  }
  return files
}

export async function createManifest(directory) {
  const files = await inventory(directory)
  if (!['index.html', 'it/index.html'].every(page => files.some(([path]) => path === page)))
    throw new Error('Both atlas entry points are required')
  const version = createHash('sha256').update(JSON.stringify(files)).digest('hex')
  return { format: 1, version, files }
}

export async function writeManifest(directory) {
  const manifest = await createManifest(directory)
  await writeFile(join(directory, manifestName), JSON.stringify(manifest) + '\n')
  return manifest.version
}

export async function verifyCollection(directory) {
  const file = join(directory, manifestName)
  if (!(await lstat(file)).isFile()) throw new Error('Expected a regular collection manifest')
  const declared = JSON.parse(await readFile(file, 'utf8'))
  const actual = await createManifest(directory)
  if (JSON.stringify(declared) !== JSON.stringify(actual))
    throw new Error('Collection contents differ from release manifest')
  return actual.version
}
