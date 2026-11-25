import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { santaLuciaFrontageEvidence, santaLuciaFrontageId } from '../src/santa-lucia-frontage-evidence.js'

const terminus = 'atlas-transport-2'
const singley = 'santa-lucia-singley-1896'
const postcard = 'santa-lucia-postcard-1909'
const photoplan = 'santa-lucia-photoplan-1911'
const bertoja = 'santa-lucia-bertoja-1866'

test('the modeled canal elevation has its own c. 1886 evidence card', () => {
  const record = featureEvidence('c1886', santaLuciaFrontageId)
  assert.equal(record.state, 'present')
  assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['C', 'D', 'D', 'D', 'C', 'C'])
  assert.deepEqual(record.attributes.appearance.sourceIds, [bertoja, singley])
  assert.ok(record.attributes.position.sourceIds.includes('c1886'))
  for (const edition of ['1846', 'c1863', '1913', '1997', 'today']) {
    assert.equal(featureEvidence(edition, santaLuciaFrontageId), undefined)
  }
  const en = featureCard('c1886', santaLuciaFrontageId, 'en')
  const it = featureCard('c1886', santaLuciaFrontageId, 'it')
  assert.match(en, /Grand Canal frontage/)
  assert.match(en, /seven wide round-headed openings/)
  assert.match(it, /Fronte sul Canal Grande/)
  assert.match(it, /sette ampie aperture a tutto sesto/)
})

test('Santa Lucia uses independent source chains for the c. 1886 and 1913 inferences', () => {
  for (const [edition, photos] of [['c1886', [bertoja, singley]], ['1913', [singley, postcard]]]) {
    const record = featureEvidence(edition, terminus)
    assert.equal(record.state, 'present')
    const plans = edition === '1913' ? [edition, photoplan] : [edition]
    assert.deepEqual(record.attributes.appearance.sourceIds, photos)
    assert.deepEqual(record.attributes.date.sourceIds, [...plans, ...photos])
    assert.deepEqual(record.attributes.position.sourceIds, plans)
    assert.deepEqual(record.attributes.footprint.sourceIds, plans)
    assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['C', 'D', 'D', 'D', 'D', 'C'])
  }
  assert.match(evidenceSources[singley].publication.en, /Copyright 1896/)
  assert.match(evidenceSources[singley].depiction.en, /day of exposure is unknown/)
  assert.match(evidenceSources[postcard].publication.en, /6 October 1909/)
  assert.match(evidenceSources[postcard].depiction.it, /termine ultimo/)
  assert.match(evidenceSources[photoplan].depiction.en, /1911/)
  assert.match(evidenceSources[photoplan].rights.it, /CC BY-NC-SA 4.0/)
})

test('the existing terminus feature card gives the local scope and roof limit in both languages', () => {
  for (const edition of ['c1886', '1913']) {
    const properties = { building_id: terminus, tier: 'wall', height_grade: 'D' }
    const en = featureCard(edition, terminus, 'en', properties)
    const it = featureCard(edition, terminus, 'it', properties)
    assert.match(en, /inland block/)
    assert.match(en, /shape of the central roof/)
    assert.match(en, /elevations and the quay level remain unmeasured/)
    assert.match(it, /volume interno/)
    assert.match(it, /forma della copertura centrale/)
    assert.match(it, /quote e quella della riva restano da misurare/)
    assert.match(en, /2020684170/)
    assert.match(it, /2020684170/)
    assert.equal(en.includes('2677200584'), edition === '1913')
    assert.equal(it.includes('2677200584'), edition === '1913')
    assert.equal(en.includes('about 100 m'), edition === '1913')
    assert.equal(it.includes('circa 100 m'), edition === '1913')
    assert.equal(en.includes('https://www.conoscerevenezia.it/?p=123301'), edition === '1913')
    assert.equal(it.includes('https://www.conoscerevenezia.it/?p=123301'), edition === '1913')
  }
})

test('nearby transport proxies and adjacent editions keep their evidence records', () => {
  for (const edition of ['1846', 'c1863', '1997', 'today']) {
    assert.equal(santaLuciaFrontageEvidence(edition, terminus), undefined)
    const record = featureEvidence(edition, terminus)
    assert.equal(record.state, 'outside-edition')
    assert.equal(record.sourceIds.includes(singley), false)
  }
  for (const edition of ['c1886', '1913']) {
    assert.equal(santaLuciaFrontageEvidence(edition, 'atlas-transport-3'), undefined)
    assert.equal(featureEvidence(edition, 'atlas-transport-3').sourceIds.includes(singley), false)
  }
})
