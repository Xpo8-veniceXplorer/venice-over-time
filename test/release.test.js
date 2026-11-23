import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { writeManifest } from '../scripts/release/collection.mjs'
import { stageCollection } from '../scripts/release/stage.mjs'

test('publish two collections, reject damaged assets and restore both language pages together', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  try {
    await mkdir(join(build, 'it'), { recursive: true })
    const versions = []
    for (const edition of ['first', 'second']) {
      for (const page of ['index.html', 'it/index.html']) await writeFile(join(build, page), edition)
      const version = await writeManifest(build)
      versions.push(version)
      assert.equal(await stageCollection(build, stage), version)
    }
    await writeFile(join(build, 'index.html'), 'damaged')
    await assert.rejects(stageCollection(build, stage), /differ/)
    assert.equal(await readFile(join(stage, 'current/index.html'), 'utf8'), 'second')
    await stageCollection(versions[0], stage)
    for (const page of ['index.html', 'it/index.html'])
      assert.equal(await readFile(join(stage, 'current', page), 'utf8'), 'first')
  } finally { await rm(root, { recursive: true, force: true }) }
})
