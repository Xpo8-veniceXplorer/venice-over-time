// Install immutable static builds in a staging directory. To restore an earlier
// release, supply its manifest version instead of a build directory.
import { cp, lstat, mkdir, mkdtemp, readFile, readlink, rename, rm, symlink } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { argv, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'
import { verifyCollection } from './collection.mjs'
import { stableFolders } from './serve.mjs'

export async function stageCollection(input, stage) {
  const versions = join(stage, 'releases')
  const restoring = /^[a-f0-9]{64}$/.test(input)
  if (!restoring) {
    const nested = relative(resolve(input), resolve(stage))
    if (!nested || (!isAbsolute(nested) && nested !== '..' && !nested.startsWith('..' + sep)))
      throw new Error('Staging directory must be outside the build')
  }
  const version = restoring ? input : await verifyCollection(input)
  const release = join(versions, version)
  await mkdir(versions, { recursive: true })
  const scratch = await mkdtemp(join(versions, '.install-'))
  try {
    if (!restoring) {
      const copy = join(scratch, 'build')
      await cp(input, copy, { recursive: true, verbatimSymlinks: true })
      if (await verifyCollection(copy) !== version) throw new Error('Build changed during copy')
      try { await rename(copy, release) }
      catch (error) { if (!['EEXIST', 'ENOTEMPTY'].includes(error.code)) throw error }
    }
    if (!(await lstat(release)).isDirectory() || await verifyCollection(release) !== version)
      throw new Error('Invalid staged collection')
    const { files } = JSON.parse(await readFile(join(release, 'collection-manifest.json'), 'utf8'))
    for (const [folder, id] of Object.entries(stableFolders(files))) {
      await symlink(join('..', version, folder), join(scratch, folder))
      await mkdir(join(versions, id), { recursive: true })
      await rename(join(scratch, folder), join(versions, id, folder))
    }
    const pointer = join(stage, 'current')
    try { await readlink(pointer) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
    const next = join(scratch, 'pointer')
    await symlink('releases/' + version, next)
    await rename(next, pointer)
    return version
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  if (argv.length !== 4) throw new Error('Usage: node scripts/release/stage.mjs <build-dir|version> <staging-dir>')
  stdout.write(await stageCollection(argv[2], argv[3]) + '\n')
}
