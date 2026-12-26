// The northern islands take no homes, residents or masonry from a later date, 421 to c. 1160.
// Everything is found by position, so a renamed or newly added group is caught as well.
// Evidence: research/notes/early/pre1000/northern-lagoon.md, north.md and settlement-1000.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { outputPath, editions as settlementEditions } from '../scripts/early-settlement.mjs'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { personPlacement } from '../src/people-evidence.js'

const siteEditions = ['421', 'c540', ...settlementEditions]
const reachM = 300
const places = {
  ammiana: [12.46167, 45.50336],
  sparesera: [12.483, 45.4935],
  sanFrancesco: [12.4172, 45.4738],
  santAriano: [12.43675, 45.50299],
  laCura: [12.4425, 45.50555],
  mazzorbo: [12.40889, 45.48694],
  torcello: [12.41927, 45.49834],
}

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const points = coordinates => typeof coordinates[0] === 'number' ? [coordinates] : coordinates.flatMap(points)
const near = (coordinates, place) => {
  const [x, y] = toLocal(places[place])
  return points(coordinates).some(point => {
    const [px, py] = toLocal(point)
    return Math.hypot(px - x, py - y) <= reachM
  })
}

// Boats and fish fences may pass or stand off an island without homes. The rest belongs to a household.
const homeKinds = ['block-group', 'roof-unit', 'landing', 'open-plot']
const homeRules = ['houses', 'gardens', 'pens']
const drawn = Object.fromEntries(settlementEditions.map(era => [era, {
  homes: json(outputPath(era)).features.filter(({ properties }) => homeKinds.includes(properties.kind)),
  residents: json(`public/city/people/${era}.json`).people.map(personPlacement).filter(({ rule }) => homeRules.includes(rule)),
}]))
const homesAt = (place, era) => drawn[era].homes.filter(({ geometry }) => near(geometry.coordinates, place)).map(({ properties }) => properties.id)
const residentsAt = (place, era) => drawn[era].residents.filter(({ coordinate }) => near(coordinate, place)).map(({ id }) => id)
const sitesAt = (place, era) => earlySiteFeatures(era).features.filter(({ geometry }) => near(geometry.coordinates, place)).map(({ properties }) => properties)

for (const era of settlementEditions) {
  // The pact of 840, the tithe lists and the later leases name people of Ammiana, a group of islands. No source read
  // places a home on San Lorenzo.
  test(`${era}: no home or resident is drawn at San Lorenzo di Ammiana`, () => {
    assert.ok(homesAt('torcello', era).length && residentsAt('torcello', era).length, 'the search finds Torcello')
    assert.deepEqual(homesAt('ammiana', era), [], 'homes: re-run scripts/early-settlement.mjs')
    assert.deepEqual(residentsAt('ammiana', era), [], 'residents: re-run scripts/people.mjs after the homes')
  })
}

test('no settlement is drawn on a northern island while it is abandoned or before its first record', () => {
  const empty = {
    // Occupation ends in the seventh century. The friars come in 1233.
    sanFrancesco: settlementEditions,
    // The villa was stripped in the late sixth or seventh century. The litora are settled again from about 950.
    sparesera: ['c700', 'c840'],
    // Costanziaco is first named in the tithe list of 971–991.
    santAriano: ['c700', 'c840'],
    laCura: ['c700', 'c840'],
    // Mazzorbo is absent from the pact of 840. The Capello family appears in public acts from 960.
    mazzorbo: ['c700', 'c840'],
  }
  for (const [place, eras] of Object.entries(empty)) {
    for (const era of eras) assert.deepEqual([...homesAt(place, era), ...residentsAt(place, era)], [], `${place}, ${era}`)
  }
})

test('the convent of 1185 and the chapel of 1233 stay out of every edition to c. 1160', () => {
  for (const [place, id, first] of [
    ['ammiana', 'ammiana-benedictine-site', 'c1200'],
    ['sanFrancesco', 'san-francesco-minorite-site', 'c1346'],
  ]) {
    assert.ok(sitesAt(place, first).some(site => site.id === id), `${id}, ${first}`)
    for (const era of siteEditions) {
      const sites = sitesAt(place, era)
      assert.ok(!sites.some(site => site.id === id), `${id}, ${era}`)
      // The surviving walls have no dated plan or height before these foundations. A flat locator is allowed.
      assert.deepEqual(sites.filter(site => site.kind === 'building' || site.height > 0).map(site => site.id), [], `${place}, ${era}`)
    }
  }
})

test('the Roman and late antique works at Sparesera are not carried past c. 540', () => {
  for (const era of ['421', 'c540']) assert.ok(sitesAt('sparesera', era).length, era)
  for (const era of settlementEditions) {
    assert.deepEqual(sitesAt('sparesera', era).filter(site => site.site === 'lio-piccolo').map(site => site.id), [], era)
  }
})
