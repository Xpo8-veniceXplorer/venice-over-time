import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { placeForEra, placesForEra } from '../src/catalog.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const packet = name => JSON.parse(readFileSync(new URL(`../research/data/early-${name}.json`, import.meta.url), 'utf8'))
const locales = /** @type {const} */ (['en', 'it'])
const words = {
  en: { people: /doge and (the )?people/i, row: /\brow\b/i, salt: /\bsalt\b/i },
  it: { people: /doge e al popolo/i, row: /\bfila\b/i, salt: /\bsalin[ae]\b/i },
}

test('the c. 1100 Rialto card reports the 1097 gift of an existing row of shops to the doge and people', () => {
  const { anchors, sources } = packet('1000-1100')
  const gift = anchors.find(({ id }) => id === 'aurio-1097')
  assert.deepEqual([gift.earliest, gift.latest, gift.grade], [1097, 1097, 'B'])
  assert.ok(gift.sourceIds.includes('romanin-aurio-1097'))
  for (const id of gift.sourceIds) assert.ok(sources[id]?.url, id)
  for (const locale of locales) {
    const [card] = placeForEra('c1100', 'ponte-di-rialto', locale).observations
    for (const text of [gift.label[locale], card.text[locale]]) {
      for (const pattern of [/Aurio/, words[locale].people, words[locale].row]) assert.match(text, pattern)
    }
    assert.match(card.text[locale], /1097/)
  }
})

test('the 1097 gift draws no building of its own', () => {
  for (const era of ['c1100', 'c1120']) {
    const cited = earlySiteFeatures(era).features.map(({ properties }) => properties)
      .filter(({ note }) => /Aurio/.test(note.en) && /1097/.test(note.en))
    assert.deepEqual(cited.map(({ id, kind, height }) => [id, kind, height]), [['rialto-market-block', 'land', 0]], era)
  }
})

test('the derelict salt works of 1105 belong to the see of Torcello, not to Bono Aurio, Lido Albo or Ammiana', () => {
  const { anchors, sources } = packet('1120')
  assert.ok(!anchors.some(({ id }) => id === 'ammiana-1105'))
  const lease = anchors.find(({ id }) => id === 'torcello-salt-1105')
  assert.ok(lease)
  assert.deepEqual([lease.earliest, lease.latest, lease.grade], [1105, 1105, 'C'])
  assert.ok(lease.sourceIds.includes('castagnetti-1992'))
  for (const id of lease.sourceIds) assert.ok(sources[id]?.url, id)
  assert.match(lease.note, /derelict/i)
  assert.match(lease.note, /\b(see|bishop|bishopric) of Torcello|Torcello’s (see|bishop)/i)
  assert.match(lease.note, /Lido Albo/)

  for (const locale of locales) {
    assert.match(lease.label[locale], words[locale].salt)
    assert.match(lease.label[locale], /Torcello/)
    const cards = placesForEra('c1120', locale)
      .flatMap(({ id, observations = [] }) => observations.map(({ text }) => ({ id, text: text?.[locale] ?? '' })))
      .filter(({ text }) => /1105/.test(text) && words[locale].salt.test(text))
    // Torcello’s salt works have no known site, and Ammiana’s own case is of 1116.
    assert.deepEqual(cards.map(({ id }) => id), ['early-torcello'], locale)
    for (const text of [lease.note, lease.label[locale], cards[0].text]) {
      assert.doesNotMatch(text, /Bono Aurio,? (of|from|di) Lido Albo/)
    }
  }
})
