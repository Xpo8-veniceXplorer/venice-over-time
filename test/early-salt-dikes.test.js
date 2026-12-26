import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyStyle } from '../src/early-style.js'

const rivoalto = 'rivoalto-salt-pans'
const murano = 'murano-salt-pans'
const castello = 'castello-salt-pans'
// Luprio's pans are gone soon after 1107. Castello's complex was built in 1106 and worked until 1181 at the latest.
const expected = {
  c1000: [murano, rivoalto], c1050: [murano, rivoalto], c1100: [murano, rivoalto],
  c1120: [castello, murano], c1160: [castello, murano],
}
const waters = ['low', 'working', 'high']

/** The dike layer of a style and the landscape features its filter draws. */
function dikesOf(style) {
  const layer = style.layers.find(({ id }) => id === 'early-salt-pan-dikes')
  const { filter } = featureFilter(layer.filter)
  const features = style.sources['early-landscape'].data.features
    .filter(({ properties }) => filter({ zoom: 15 }, { type: 3, properties }))
  return { layer, features }
}

test('every salt-pan zone an edition draws has a dike, at each water level, flat, in 3D and by grade', () => {
  for (const era of earlyEditionIds) for (const water of waters) for (const flat of [false, true]) for (const grade of ['', 'position']) {
    const label = `${era} ${water} ${flat ? 'flat' : '3D'} ${grade}`
    const style = earlyStyle(era, { water, flat, grade })
    const { layer, features } = dikesOf(style)
    const zones = features.map(({ properties }) => properties.zone).toSorted()
    assert.deepEqual(zones, expected[era] ?? [], label)
    // A salt-pan zone added to the terrain must gain a dike too.
    const pans = style.sources['early-landscape'].data.features.map(({ properties }) => properties.zone)
      .filter(zone => zone.endsWith('-salt-pans')).toSorted()
    assert.deepEqual(zones, pans, label)
    for (const { properties } of features) {
      assert.match(properties.note.en, /\bdikes?\b/, properties.zone)
      assert.match(properties.note.it, /\bargin[ei]\b/i, properties.zone)
    }
    const ids = style.layers.map(({ id }) => id)
    assert.equal(layer.type, 'line', label)
    for (const below of ['early-landscape', 'early-landscape-ink']) {
      assert.ok(ids.indexOf(layer.id) > ids.indexOf(below), `${label} over ${below}`)
    }
  }
})

test('the dikes follow the basins at the centres and sizes the terrain sources record', () => {
  const recorded = edition => JSON.parse(readFileSync(
    new URL(`../research/data/early-lagoon/rivoalto-archipelago-${edition}.json`, import.meta.url), 'utf8')).method.saltPans
  const c1000 = recorded('c1000')
  const basins = { [rivoalto]: c1000.rivoalto, [murano]: c1000.murano, [castello]: recorded('c1120').castello }
  const [perLongitude, perLatitude] = [78100, 111200]
  for (const era of Object.keys(expected)) for (const { geometry, properties } of dikesOf(earlyStyle(era)).features) {
    const outlines = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(([outer]) => {
      const middle = [0, 1].map(axis => {
        const values = outer.map(point => point[axis])
        return (Math.min(...values) + Math.max(...values)) / 2
      })
      const points = outer.map(([lon, lat]) => [(lon - middle[0]) * perLongitude, (lat - middle[1]) * perLatitude])
      const area = Math.abs(points.slice(1).reduce((sum, [x, y], i) => sum + points[i][0] * y - x * points[i][1], 0)) / 2
      return { middle, area }
    })
    assert.equal(outlines.length, basins[properties.zone].length, `${era} ${properties.zone}`)
    for (const [name, centre, length, width] of basins[properties.zone]) {
      const outline = outlines.find(({ middle }) =>
        Math.hypot((middle[0] - centre[0]) * perLongitude, (middle[1] - centre[1]) * perLatitude) < 3)
      assert.ok(outline, `${era} ${name} centre`)
      assert.ok(Math.abs(outline.area / (length * width) - 1) < 0.02, `${era} ${name} area ${outline.area}`)
    }
  }
})
