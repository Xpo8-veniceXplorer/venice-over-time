import assert from 'node:assert/strict'
import test from 'node:test'
import { editions, nearestObservation, placesForEra } from '../src/catalog.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { earlyStory } from '../src/early-reader.js'
import { escape } from '../src/template.js'

const state = { water: 'working', reading: 'dorigo' }
// The card before Evidence and readings, and the disclosure itself.
const split = markup => {
  const at = markup.indexOf('<details class="readings">')
  assert.ok(at > 0, 'the card has Evidence and readings')
  return [markup.slice(0, at), markup.slice(at)]
}
const lead = card => card.slice(0, card.indexOf('<details class="read-more">'))

for (const locale of ['en', 'it']) {
  const eras = editions(locale)
  test(`the island cards open the record for the right pieve only after 1064 (${locale})`, () => {
    for (const [id, feature] of [['early-burano', 'medieval-burano-pievi'], ['early-mazzorbo', 'medieval-mazzorbo-pieve']]) {
      for (const era of eras.filter(era => era.year >= 1000 && era.year <= 1346)) {
        const place = placesForEra(era, locale).find(place => place.id === id)
        const [card, readings] = split(earlyStory(era, place, place.observations[0], state, locale, '#'))
        const links = [...card.matchAll(/data-review-feature="([^"]+)"/g)].map(match => match[1])
        assert.deepEqual(links, era.year >= 1064 ? [feature] : [], era.id + id)
        if (era.id === 'c1100') {
          assert.match(card, /nuovoarchiviovenetons27/)
          assert.match(readings, /wu\.89097237788/)
        }
      }
    }
  })

  const c700 = eras.find(era => era.id === 'c700')
  const olivolo = placesForEra(c700, locale).find(place => place.id === 'early-olivolo')
  const observation = nearestObservation(olivolo, c700.year)

  test(`a long dated observation leads with two sentences and keeps one source on the card (${locale})`, () => {
    const [card, readings] = split(earlyStory(c700, olivolo, observation, state, locale, '#'))
    const sentences = observation.text[locale].split(/(?<=\.) (?=\p{Lu})/u)
    assert.ok(sentences.length > 3)
    assert.ok(lead(card).includes(escape(sentences.slice(0, 2).join(' '))))
    assert.ok(!lead(card).includes(escape(sentences[2])))
    assert.ok(card.includes(escape(sentences.at(-1))), 'the rest waits behind Read more')
    assert.ok(card.indexOf('<details class="read-more">') < card.indexOf('story-actions'), 'the actions follow the lead')
    assert.ok(card.includes(`href="${escape(observation.url)}"`), 'the first source stays one click away')
    assert.ok(observation.citations.length)
    for (const source of observation.citations) {
      assert.ok(!card.includes(`href="${escape(source.url)}"`))
      assert.ok(readings.includes(`href="${escape(source.url)}"`))
    }
  })

  test(`a full stop after a lone capital does not end the lead (${locale})`, () => {
    const text = 'The campo of S. Marco was paved in brick. A second sentence follows. A third waits.'
    const [card] = split(earlyStory(c700, olivolo, { ...observation, text: { [locale]: text }, citations: [] }, state, locale, '#'))
    assert.ok(lead(card).includes('<p>The campo of S. Marco was paved in brick. A second sentence follows.</p>'))
    assert.ok(card.includes('<p>A third waits.</p>'))
  })

  test(`a short observation has no Read more (${locale})`, () => {
    const text = 'One sentence. Two sentences.'
    const [card] = split(earlyStory(c700, olivolo, { ...observation, text: { [locale]: text }, citations: [] }, state, locale, '#'))
    assert.ok(!card.includes('read-more'))
    assert.ok(card.includes(`<p>${text}</p>`))
  })

  test(`an area card keeps its source list in Evidence and readings (${locale})`, () => {
    const area = earlyCoverageRows.find(row => row.citations?.length && row.gaps?.length)
    const era = eras.find(item => item.id === area.eraId)
    const [card, readings] = split(earlyStory(era, undefined, undefined, state, locale, '#', area))
    for (const source of area.citations) {
      assert.ok(!card.includes(`href="${escape(source.url)}"`))
      assert.ok(readings.includes(`href="${escape(source.url)}"`))
    }
  })
}
