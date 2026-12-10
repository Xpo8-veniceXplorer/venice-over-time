import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { installSceneDoubles } from './support/scene-entry.js'

test('place cards end with Suggest an edit, and an early area card without a place still renders', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const rejections = []
  const record = reason => rejections.push(reason)
  process.on('unhandledRejection', record)
  t.after(() => process.off('unhandledRejection', record))
  const story = app.get('story')
  const settled = async marker => {
    for (let i = 0; i < 300 && !story.innerHTML.includes(marker) && !rejections.length; i++) await setTimeout(10)
    assert.deepEqual(rejections, [])
  }

  await app.open('/?era=c840&place=ponte-di-rialto&view=3d')
  await settled('class="fix"')
  assert.match(story.innerHTML, /<section class="fix">[\s\S]*href="https:\/\/github\.com\/[^"]+\/issues\/new\?template=correction\.yml&amp;title=Correction/)

  await app.open('/?era=421&area=lido-mainland-edge')
  await settled('data-early-reference')
  assert.match(story.innerHTML, /<h2>[^<]*Lido[^<]*<\/h2>[\s\S]*data-early-reference/)
  assert.ok(!story.innerHTML.includes('class="fix"'), 'an area has no single place to correct')
})
