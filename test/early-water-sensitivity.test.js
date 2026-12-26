import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { earlyCoverageRows } from '../src/early-editions.js'
import { lagoonModel } from '../src/early-lagoon-model.js'

// Recomputes the reader's water-sensitive counts and areas from the terrain polygons, their
// surface heights and the fitted sea levels. The stored classes and the polygon audit are not used.
const seaLevels = JSON.parse(readFileSync(new URL('../research/data/early-lagoon/sea-levels.json', import.meta.url), 'utf8')).editions
const eras = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const districts = ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']
// These Rivoalto rows quote no figure, and the 421 row quotes an area without a count.
const unquoted = ['c540/rivoalto', 'c700/rivoalto', 'c840/rivoalto']
const areaOnly = ['421/rivoalto']

// The method in research/data/early-lagoon/README.md: a plane scaled at the map's centre latitude.
const [west, south, east, north] = lagoonModel.bounds
const metresPerDegree = 6371008.8 * Math.PI / 180
const km2PerSquareDegree = metresPerDegree ** 2 * Math.cos((south + north) / 2 * Math.PI / 180) / 1e6
const midLongitude = (west + east) / 2
function ringArea(ring) {
  let twice = 0
  for (let i = 1; i < ring.length; i++) {
    twice += (ring[i - 1][0] - midLongitude) * (ring[i][1] - south) - (ring[i][0] - midLongitude) * (ring[i - 1][1] - south)
  }
  return Math.abs(twice) / 2
}
const areaKm2 = ({ type, coordinates }) => (type === 'Polygon' ? [coordinates] : coordinates)
  .reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((cut, hole) => cut + ringArea(hole), 0), 0) * km2PerSquareDegree

function classAt(surfaceM, waterM) {
  const cm = Math.round((surfaceM - waterM) * 10000) / 100
  return cm >= 30 ? 'land' : cm >= 0 ? 'marsh' : cm >= -50 ? 'mudflat' : 'channel'
}

const inventory = earlyInventory().rows
function terrain(eraId, areaId) {
  const ids = inventory.find(row => row.eraId === eraId && row.areaId === areaId).landscapeFeatureIds
  const cells = lagoonModel.editions[eraId].features.filter(({ id }) => ids.includes(id))
  assert.equal(cells.length, ids.length)
  const { low, high } = seaLevels[eraId]
  return cells.map(({ zone, surfaceM, geometry }) => ({ zone, geometry, low: classAt(surfaceM, low), high: classAt(surfaceM, high) }))
}

const words = {
  en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '),
  it: 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti'.split(' '),
}
const number = (word, locale) => /^\d+$/.test(word) ? Number(word) : words[locale].indexOf(word.toLowerCase())
const totals = {
  en: /(\S+) (?:schematic )?terrain (?:cells|polygons)/g,
  it: /(\S+) (?:unità di terreno|poligoni schematici)/g,
}
const readerText = (row, locale) => [...row.gaps, ...(row.releaseNotes ?? [])].map(note => note[locale]).join(' ')
const coverage = (eraId, areaId) => earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === areaId)

for (const areaId of districts) {
  for (const eraId of eras) {
    const key = `${eraId}/${areaId}`
    test(`${key}: the reader quotes the water-sensitive terrain`, () => {
      const cells = terrain(eraId, areaId)
      const changing = cells.filter(cell => cell.low !== cell.high)
      const area = changing.reduce((sum, { geometry }) => sum + areaKm2(geometry), 0)
      const quoted = {}
      const expected = {}
      for (const locale of ['en', 'it']) {
        const text = readerText(coverage(eraId, areaId), locale)
        const areas = [...text.matchAll(/([\d.,]+) km²/g)].map(match => match[1].replace(',', '.'))
        if (unquoted.includes(key)) {
          assert.deepEqual(areas, [], `${locale}: check the newly quoted area`)
          continue
        }
        const decimals = areas[0]?.split('.')[1]?.length ?? 0
        quoted[locale] = { areas }
        expected[locale] = { areas: [area.toFixed(decimals)] }
        if (areaOnly.includes(key)) continue
        // The sentence that quotes the area opens with the number of changing cells.
        const count = text.match(/(?:^|\. )(\S+)[^.]*? (?:about|circa) [\d.,]+ km²/)?.[1] ?? ''
        quoted[locale].changing = number(count, locale)
        quoted[locale].cells = [...text.matchAll(totals[locale])].map(match => number(match[1], locale)).find(n => n >= 0)
        Object.assign(expected[locale], { changing: changing.length, cells: cells.length })
      }
      assert.deepEqual(quoted, expected)
    })
  }
}

test('the class the reader names for the open flats and lagoon at an extreme level is the modelled one', () => {
  const wrong = []
  let claims = 0
  for (const eraId of eras) {
    for (const areaId of districts) {
      const cells = terrain(eraId, areaId)
      for (const [locale, pattern] of [
        ['en', /at the (low|high) level [^.:]*?open (flats|lagoon) reads? as (marsh|channel)/g],
        ['it', /al livello (basso|alto) [^.:]*?(velme|laguna) apert[ae] [^.:]*?come (barena|canale)/g],
      ]) {
        for (const [, level, place, name] of readerText(coverage(eraId, areaId), locale).matchAll(pattern)) {
          claims++
          const water = ['low', 'basso'].includes(level) ? 'low' : 'high'
          const zone = ['lagoon', 'laguna'].includes(place) ? 'lagoon' : 'rivoalto-flats'
          const claimed = ['marsh', 'barena'].includes(name) ? 'marsh' : 'channel'
          const modelled = cells.find(cell => cell.zone === zone)?.[water]
          if (modelled !== claimed) wrong.push(`${eraId}/${areaId} ${locale}: ${zone} at ${water} water is ${modelled}, not ${claimed}`)
        }
      }
    }
  }
  assert.ok(claims > 0)
  assert.deepEqual(wrong, [])
})
