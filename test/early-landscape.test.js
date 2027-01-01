import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeBounds, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'

const editions = {
  '421': [-1.19, -0.99, -0.81],
  c540: [-1.15, -0.94, -0.75],
  c700: [-1.09, -0.87, -0.67],
  c840: [-1.04, -0.81, -0.6],
  c1200: [-0.92, -0.65, -0.39],
  c1346: [-0.88, -0.59, -0.3],
  '1500': [-0.8, -0.65, -0.45],
}
const scenarios = ['low', 'working', 'high']
const gradeKeys = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
const kinds = ['channel', 'mudflat', 'marsh', 'land']
const riverEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']

function area(polygon) {
  const [longitude, latitude] = earlyLandscapeBounds
  const metresPerDegree = Math.PI * 6371008.8 / 180
  const midpoint = (latitude + earlyLandscapeBounds[3]) / 2
  const degreesSquared = polygon.reduce((sum, ring) => sum + ring.slice(1).reduce((cross, point, index) => {
    const previous = ring[index]
    return cross + (previous[0] - longitude) * (point[1] - latitude)
      - (point[0] - longitude) * (previous[1] - latitude)
  }, 0) / 2, 0)
  return degreesSquared * metresPerDegree ** 2 * Math.cos(midpoint * Math.PI / 180)
}

// Before 900 each zone is one record, drawn as a multipolygon.
const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : [coordinates]

function includesPoint(geometry, point) {
  const [x, y] = point
  const inside = ring => ring.slice(1).reduce((crosses, [x2, y2], index) => {
    const [x1, y1] = ring[index]
    return ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) ? !crosses : crosses
  }, false)
  return polygonsOf(geometry).some(rings => inside(rings[0]) && !rings.slice(1).some(inside))
}

test('the later dry-dock sector is water-sensitive while the episcopal locality remains dry', () => {
  const docks = [[12.361859, 45.439156], [12.359992, 45.437856], [12.359267, 45.437100]]
  const precinct = [12.35986, 45.43454]
  for (const [i, water] of scenarios.entries()) {
    const at = point => earlyLandscape('c1346', water).features.find(({ geometry }) => includesPoint(geometry, point)).properties
    for (const dock of docks) {
      const terrain = at(dock)
      assert.equal(terrain.id, 'c1346-olivolo-east-flats-1')
      assert.equal(terrain.classification, ['marsh', 'mudflat', 'channel'][i])
      assert.equal(terrain.uncertain, true)
      assert.equal(terrain.grades.date, 'D')
      assert.ok(terrain.note.en && terrain.note.it)
    }
    assert.equal(at(precinct).classification, 'land')
  }
  for (const era of ['c1200', '1500']) {
    assert.ok(!earlyLandscape(era).features.some(({ properties }) => properties.id.includes('olivolo-east-flats')))
  }
})

test('the medieval San Marco basin reaches the 1500 waterfront while the Molo, Dogana and Zattere stay dry', () => {
  // Ground and flats seaward of the dated edges, which follow the 1500 shore.
  const basin = [[12.3370, 45.4320], [12.3390, 45.4312], [12.3385, 45.4300], [12.3345, 45.4282], [12.3445, 45.4334],
    // Off the Dogana and along the Zattere, where the ring follows the shore.
    [12.33526, 45.4297], [12.3280, 45.4290], [12.32299, 45.42961]]
  const shore = [[12.3402, 45.4337], [12.3360, 45.4307], [12.3300, 45.4290]]
  for (const era of ['c1200', 'c1346']) {
    for (const water of scenarios) {
      const at = point => earlyLandscape(era, water).features.find(({ geometry }) => includesPoint(geometry, point)).properties
      for (const point of basin) {
        assert.equal(at(point).zone, 'san-marco-basin', `${era} ${water} ${point}`)
        assert.equal(at(point).classification, 'channel', `${era} ${water} ${point}`)
      }
      for (const point of shore) assert.equal(at(point).classification === 'channel', false, `${era} ${water} ${point}`)
    }
  }
})

test('Giudecca keeps both church localities dry and uses the three water scenarios behind the ridge', () => {
  const eufemia = [12.323656, 45.426874]
  const biagio = [12.3194, 45.4279]
  const canal = [12.32453, 45.428576]
  const garden = [12.327, 45.4255]
  const westernApproach = [12.3159, 45.4309]
  for (const [index, water] of scenarios.entries()) {
    for (const era of ['c1200', 'c1346']) {
      const { features } = earlyLandscape(era, water)
      const at = point => {
        const cells = features.filter(({ geometry }) => includesPoint(geometry, point))
        assert.equal(cells.length, 1)
        assert.ok(cells[0].properties.note?.en && cells[0].properties.note?.it)
        return cells[0].properties
      }
      assert.equal(at(eufemia).zone, 'giudecca-settled-core')
      assert.equal(at(eufemia).classification, 'land')
      assert.equal(at(biagio).zone, era === 'c1200' ? 'giudecca-west-church' : 'giudecca-west-convent')
      assert.equal(at(biagio).classification, 'land')
      assert.equal(at(canal).zone, 'giudecca-channel')
      assert.equal(at(canal).classification, 'channel')
      assert.equal(at(westernApproach).zone, 'giudecca-shoals')
      // At high water the c. 1200 shoals lie exactly 0.5 m down, the limit of mudflat, and those of c. 1346 0.55 m down.
      assert.equal(at(westernApproach).classification,
        ['marsh', 'mudflat', era === 'c1200' ? 'mudflat' : 'channel'][index])
      assert.equal(at(garden).zone, era === 'c1200' ? 'giudecca-back-marsh' : 'giudecca-back-fill')
      assert.equal(at(garden).classification, era === 'c1200' ? ['land', 'marsh', 'mudflat'][index] : 'land')
    }
  }
  for (const era of ['421', 'c540', 'c700', 'c840', '1500']) {
    assert.ok(!earlyLandscape(era).features.some(({ properties }) => properties.zone.startsWith('giudecca-') && properties.zone !== 'giudecca-channel-1500'))
  }
})

for (const [era, levels] of Object.entries(editions)) {
  test(`${era} preserves a consistent partition across three water levels`, () => {
    const water = earlySeaLevels[era]
    assert.deepEqual(scenarios.map(scenario => water[scenario]), levels)
    assert.match(water.datum, /1897.*ZMPS/)
    assert.ok(water.sourceIds.every(id => earlyLandscapeSources[id]))
    const [low, working, high] = scenarios.map(scenario => earlyLandscape(era, scenario))
    assert.equal(working.type, 'FeatureCollection')
    assert.equal(new Set(working.features.map(feature => feature.id)).size, working.features.length)
    assert.deepEqual(earlyLandscape(era), working)
    let unstableArea = 0
    let mappedArea = 0
    const [west, south, east, north] = earlyLandscapeBounds
    for (const [index, feature] of working.features.entries()) {
      const { geometry, properties } = feature
      const lower = low.features[index]
      const higher = high.features[index]
      assert.equal(lower.id, feature.id)
      assert.equal(higher.id, feature.id)
      assert.deepEqual(lower.geometry, geometry)
      assert.deepEqual(higher.geometry, geometry)
      // The patches of the open basin split along the 2002 channels from c. 1200 through 1500 can have several pieces.
      const splitBasin = ['c1200', 'c1346', '1500'].includes(era) && ['lagoon', 'lagoon-channels'].includes(properties.zone)
      if (splitBasin) assert.ok(['Polygon', 'MultiPolygon'].includes(geometry.type))
      else assert.equal(geometry.type, ['421', 'c540', 'c700', 'c840'].includes(era) ? 'MultiPolygon' : 'Polygon')
      for (const ring of polygonsOf(geometry).flat()) {
        assert.deepEqual(ring[0], ring.at(-1))
        for (const [longitude, latitude] of ring) {
          assert.ok(longitude >= west && longitude <= east)
          assert.ok(latitude >= south && latitude <= north)
        }
      }
      assert.ok(properties.label.en && properties.label.it)
      assert.ok(properties.sourceIds.length && properties.sourceIds.every(id => earlyLandscapeSources[id]))
      assert.deepEqual(Object.keys(properties.grades), gradeKeys)
      // The Torcello cathedral ground, a detailed site, takes a cited footprint at c. 840 since corrections B.
      assert.equal(properties.grades.footprint, era === 'c840' && properties.zone === 'torcello-cathedral-ground' ? 'C' : 'D')
      assert.equal(properties.basis, 'schematic')
      assert.ok(Number.isFinite(properties.surfaceM))
      assert.ok(kinds.includes(lower.properties.kind) && kinds.includes(higher.properties.kind))
      assert.ok(kinds.indexOf(lower.properties.kind) >= kinds.indexOf(higher.properties.kind))
      assert.equal(properties.uncertain, lower.properties.kind !== higher.properties.kind)
      assert.equal(properties.kind, properties.uncertain ? 'uncertain' : properties.classification)
      const polygonArea = polygonsOf(geometry).reduce((sum, rings) => sum + area(rings), 0)
      assert.ok(polygonArea > 0)
      mappedArea += polygonArea
      if (properties.uncertain) unstableArea += polygonArea
    }
    const extent = [[[west, south], [east, south], [east, north], [west, north], [west, south]]]
    assert.ok(Math.abs(mappedArea - area(extent)) < 1)
    assert.ok(unstableArea > 0 && unstableArea < mappedArea)
    assert.ok(Math.abs(unstableArea - water.uncertaintyAreaM2) < 1)
  })
}

for (const era of ['c1200', 'c1346']) {
  test(`${era} splits the open basin into shallow flats and undated channels credited to the 2002 survey`, () => {
    const { features } = earlyLandscape(era)
    const depth = ({ properties }) => Math.round(100 * (earlySeaLevels[era].working - properties.surfaceM)) / 100
    const channels = features.filter(({ properties }) => properties.zone === 'lagoon-channels')
    // A patch whose flats are too narrow to draw keeps the depth of the basin.
    const flats = features.filter(({ properties }) => properties.zone === 'lagoon' && properties.classification !== 'channel')
    assert.ok(channels.length, 'channels')
    assert.ok(flats.length, 'flats')
    for (const cell of channels) {
      assert.equal(depth(cell), 1.6, cell.id)
      assert.equal(cell.properties.classification, 'channel', cell.id)
      assert.equal(cell.properties.grades.position, 'D', cell.id)
      assert.equal(cell.properties.grades.date, 'D', cell.id)
    }
    for (const cell of flats) {
      assert.equal(depth(cell), 0.25, cell.id)
      assert.equal(cell.properties.classification, 'mudflat', cell.id)
    }
    // The survey draws the line between the two, so both cite it.
    for (const { id, properties } of [...channels, ...flats]) {
      assert.ok(properties.sourceIds.includes('bathymetry2002'), id)
      assert.ok(properties.note?.en && properties.note.it, id)
    }
  })
}

test('early Rivoalto lies in a tidal channel and Dorsoduro remains low until after c. 840', () => {
  for (const era of ['421', 'c540']) {
    const atRialto = earlyLandscape(era).features.filter(({ geometry }) => includesPoint(geometry, [12.33594, 45.43805]))
    assert.equal(atRialto.length, 1)
    assert.equal(atRialto[0].properties.kind, 'channel')
  }
  const shore = era => earlyLandscape(era).features.find(({ properties }) => properties.zone === 'dorsoduro-flats')
  assert.equal(shore('c840').properties.classification, 'mudflat')
  assert.equal(shore('c1200').properties.classification, 'land')
})

test('the Brenta corridors reflect the diversions of the 1140s and 1324', () => {
  const hasZone = (era, zone) => earlyLandscape(era).features.some(({ properties }) => properties.zone === zone)
  assert.ok(hasZone('c1200', 'brenta-sant-ilario'))
  assert.equal(hasZone('c1346', 'brenta-sant-ilario'), false)
  assert.ok(hasZone('c1346', 'brenta-southern'))
})

test('the made-ground notes give the areas, additions and church counts of the archipelago files', () => {
  const read = era => JSON.parse(readFileSync(new URL(`../research/data/early-lagoon/rivoalto-archipelago-${era}.json`, import.meta.url), 'utf8'))
  const cells = (era, zone) => earlyLandscape(era).features.filter(({ properties }) => properties.zone === zone)
  const hectares = (era, zone) => cells(era, zone).reduce((sum, { geometry }) => sum
    + polygonsOf(geometry).reduce((part, rings) => part + area(rings), 0), 0) / 10_000
  const made = era => hectares(era, 'rivoalto-made-ground')
  const says = (era, zone, en, it) => {
    const { note } = cells(era, zone)[0].properties
    for (const text of en) assert.ok(note.en.includes(text), `${era} ${zone} en: ${text}`)
    for (const text of it) assert.ok(note.it.includes(text), `${era} ${zone} it: ${text}`)
  }
  const fresh = era => read(era).method.discs.filter(([, , , , isNew]) => isNew).length

  for (const era of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
    const total = Math.round(made(era))
    says(era, 'rivoalto-made-ground', [`about ${total} ha`], [`circa ${total} ha`])
    const ducal = hectares(era, 'san-marco-settlement-ground').toFixed(1)
    says(era, 'san-marco-settlement-ground', [`about ${ducal} ha`], [`circa ${ducal.replace('.', ',')} ha`])
  }

  const added1050 = (made('c1050') - made('c1000')).toFixed(1)
  const churches1050 = read('c1050').method.discs.length
  says('c1050', 'rivoalto-made-ground', [`adds about ${added1050} ha`, `${churches1050} churches`],
    [`circa ${added1050.replace('.', ',')} ha di barene`, `${churches1050} chiese`])

  // The discs of c. 1100 fill marsh. The flats become ground round twelve churches of the 1106 fire.
  const { discs, preFireLocators } = read('c1100').method
  const added1100 = Math.round(made('c1100') - made('c1000'))
  const marsh1100 = Math.round(hectares('c1000', 'rivoalto-marsh-islands') - hectares('c1100', 'rivoalto-marsh-islands'))
  const flats1100 = Math.round(['dorsoduro-flats', 'rivoalto-flats']
    .reduce((sum, zone) => sum + hectares('c1000', zone) - hectares('c1100', zone), 0))
  assert.equal(Object.keys(preFireLocators).length, 12)
  for (const [id, point] of Object.entries(preFireLocators)) {
    const ground = earlyLandscape('c1100').features.filter(({ geometry }) => includesPoint(geometry, point))
    assert.deepEqual(ground.map(({ properties }) => properties.classification), ['land'], id)
  }
  says('c1100', 'rivoalto-made-ground',
    [`about ${added1100} ha more`, `About ${marsh1100} ha of that is marsh`, `${discs.length} churches`, `adds about ${flats1100} ha there`, 'around twelve of them', 'San Nicolò dei Mendicoli', 'no evidence'],
    [`circa ${added1100} ha in più`, `circa ${marsh1100} ha sono barene`, `${discs.length} chiese`, `aggiunge circa ${flats1100} ha`, 'dodici di esse', 'San Nicolò dei Mendicoli', 'non prova'])

  const packet = JSON.parse(readFileSync(new URL('../research/data/early-1120.json', import.meta.url), 'utf8'))
  const { carriedToC1100 } = packet.builtGround.c1120.parts.find(({ id }) => id === 'church-discs')
  const added1120 = Math.round(made('c1120') - made('c1100'))
  const discs1120 = read('c1120').method.discs.length
  assert.deepEqual([discs1120, fresh('c1120'), carriedToC1100.length], [52, 5, 20])
  says('c1120', 'rivoalto-made-ground', [`add about ${added1120} ha`, `${discs1120} churches`, '25 churches', 'Five', 'other twenty'],
    [`aggiungono circa ${added1120} ha`, `${discs1120} chiese`, '25 chiese', 'Cinque', 'altre venti'])

  const added1160 = Math.round(made('c1160') - made('c1120'))
  assert.equal(fresh('c1160'), 9)
  says('c1160', 'rivoalto-made-ground', [`about ${added1160} ha more`, 'nine churches', 'no source dates the reclamation'],
    [`circa ${added1160} ha in più`, 'nove chiese', 'nessuna fonte data la bonifica'])
})

test('no edition maps a direct Piave inlet, since the Piave Vecchia lies beyond the east edge', () => {
  // The centre line of the withdrawn inflow and the ground it crossed, from the mainland to the open flats.
  const withdrawn = [
    [[12.504, 45.545], 'mainland'], [[12.494, 45.534], 'landward-marsh'], [[12.489, 45.515], 'northern-margin'],
    [[12.474, 45.509], 'northern-margin'], [[12.463, 45.507], 'northern-margin'], [[12.454, 45.502], 'western-flats'],
  ]
  for (const era of Object.keys(earlySeaLevels)) {
    const { features } = earlyLandscape(era)
    assert.deepEqual(features.filter(({ properties: p }) => /piave/i.test(`${p.zone} ${p.label.en} ${p.label.it}`)).map(({ id }) => id), [], era)
    if (!riverEditions.includes(era)) continue
    for (const [point, zone] of withdrawn) {
      const cells = features.filter(({ geometry }) => includesPoint(geometry, point))
      assert.deepEqual(cells.map(({ properties }) => properties.zone), [zone], `${era} ${point}`)
      assert.notEqual(cells[0].properties.classification, 'channel', `${era} ${point}`)
    }
  }
})

test('a plausible Sile stays a channel between wet or low banks from 421 to c. 1160, with its course and date at grade D', () => {
  const course = [[12.418, 45.531], [12.417, 45.520], [12.423, 45.512], [12.429, 45.503], [12.436, 45.491]]
  const banks = [[12.4115, 45.531], [12.425, 45.531], [12.4105, 45.520], [12.4225, 45.520]]
  assert.equal(earlyLandscapeSources.rivers.url, 'https://doi.org/10.4000/geomorphologie.9815')
  for (const era of riverEditions) {
    for (const water of scenarios) {
      const { features } = earlyLandscape(era, water)
      const at = point => {
        const cells = features.filter(({ geometry }) => includesPoint(geometry, point))
        assert.equal(cells.length, 1, `${era} ${water} ${point}`)
        return cells[0].properties
      }
      for (const point of course) {
        assert.equal(at(point).zone, 'sile-inflow', `${era} ${water} ${point}`)
        assert.equal(at(point).classification, 'channel', `${era} ${water} ${point}`)
      }
      for (const point of banks) {
        assert.ok(['landward-marsh', 'torcello-delta'].includes(at(point).zone), `${era} ${water} ${point}`)
        assert.notEqual(at(point).classification, 'channel', `${era} ${water} ${point}`)
      }
    }
    const [sile, ...others] = earlyLandscape(era).features.filter(({ properties }) => properties.zone === 'sile-inflow')
    assert.equal(others.length, 0, era)
    assert.deepEqual([sile.properties.grades.position, sile.properties.grades.date], ['D', 'D'], era)
    assert.ok(sile.properties.sourceIds.includes('rivers'), era)
    assert.ok(sile.properties.sourceIds.every(id => earlyLandscapeSources[id]), era)
  }
})

test('the Vignole inlet and the conjectural northeastern break have separate dates and evidence', () => {
  for (const era of Object.keys(earlySeaLevels)) {
    const { features } = earlyLandscape(era)
    const breaks = features.filter(f => f.properties.zone === 'sant-erasmo-inlet')
    assert.ok(breaks.length, era)
    for (const { properties: p } of breaks) {
      assert.match(p.label.en, /Conjectural opening/)
      assert.match(p.label.it, /Bocca ipotetica/)
      assert.equal(p.grades.position, 'D')
      assert.equal(p.grades.date, 'D')
      assert.ok(!p.sourceIds.includes('zendrini-ports'))
    }
    const ports = features.filter(f => f.properties.zone === 'sant-erasmo-port')
    const dated = era === 'c1346' || era === '1500'
    assert.equal(ports.length, dated ? 1 : 0, era)
    if (!dated) continue
    const nicolo = features.find(f => f.properties.zone === (era === 'c1346' ? 'san-nicolo-inlet' : 'san-nicolo-southern-bend'))
    for (const { properties: p } of [ports[0], nicolo]) {
      assert.deepEqual([p.grades.position, p.grades.date, p.grades.footprint, p.grades.height, p.grades.roof], ['C', 'C', 'D', 'D', 'N'])
      assert.ok(p.sourceIds.includes('zendrini-ports'), p.id)
      assert.ok(p.note.en && p.note.it)
    }
    for (const lang of ['en', 'it']) {
      const { note } = ports[0].properties
      assert.match(note[lang], era === 'c1346' ? /1349.+Vignole.+1350.+1351/ : /1360.+1362.+Garzina.+1500/)
      assert.match(nicolo.properties.note[lang], /Fuosa/)
      assert.match(earlyLandscapeSources['zendrini-ports'].note[lang], /1350.+1410/)
    }
  }
})

test('unknown water scenarios reproduce the working classifications and styling', () => {
  const working = earlyLandscape('421')
  for (const unknown of ['unrecognized', 'constructor', '__proto__']) {
    assert.deepEqual(earlyLandscape('421', unknown), working)
  }
  assert.deepEqual(earlyLandscape('__proto__').features, [])
})

test('northern occupation anchors have local surfaces independently of the surrounding wet ground', () => {
  const anchors = [
    ['421', [12.3989, 45.5464], 'altinum', ['land', 'land', 'land']],
    ['421', [12.41927, 45.49854], 'torcello-occupation', ['land', 'land', 'marsh']],
    ['c540', [12.418953, 45.498454], 'torcello-port', ['land', 'land', 'land']],
    ['c540', [12.41924, 45.49862], 'torcello-port', ['land', 'land', 'land']],
    ['c700', [12.4193, 45.4982], 'torcello-cathedral-ground', ['land', 'land', 'land']],
    // The early-8th-century houses of Areas 5000 and 6000 put people across the low island, dry at working water.
    ['c700', [12.4173, 45.4966], 'torcello-shore', ['land', 'land', 'marsh']],
    ['421', [12.417115, 45.47384], 'san-francesco-bank', ['land', 'land', 'marsh']],
    ['421', [12.4169, 45.4731], 'san-francesco-marsh', ['land', 'marsh', 'mudflat']],
    ['c1346', [12.41717, 45.47359], 'san-francesco-monastery-ground', ['land', 'land', 'land']],
    ['421', [12.4613508, 45.5033053], 'ammiana-motta', ['land', 'land', 'land']],
    ['c540', [12.4613508, 45.5033053], 'ammiana-motta', ['land', 'marsh', 'marsh']],
    ['c840', [12.4613508, 45.5033053], 'ammiana-motta', ['land', 'land', 'land']],
    ['c700', [12.454, 45.5088], 'ammiana', ['land', 'marsh', 'mudflat']],
    ['c700', [12.4553, 45.5131], 'ammiana', ['land', 'marsh', 'mudflat']],
    // The open flats of c. 1000 lie exactly at low water, the lower limit of marsh.
    ['c1000', [12.317, 45.414], 'lagoon', ['marsh', 'mudflat', 'mudflat']],
    ['c1200', [12.3, 45.436], 'western-flats', ['marsh', 'mudflat', 'mudflat']],
    ['c1346', [12.3, 45.436], 'western-flats', ['marsh', 'mudflat', 'channel']],
    ['c1200', [12.4375, 45.503056], 'costanziaco', ['land', 'land', 'land']],
    ['c1200', [12.442, 45.5069], 'costanziaco-la-cura', ['land', 'land', 'land']],
    ['c540', [12.48277, 45.49303], 'lio-piccolo-bank', ['land', 'land', 'land']],
    ['c700', [12.48277, 45.49303], 'treporti-flats', ['mudflat', 'mudflat', 'mudflat']],
    ['421', [12.50, 45.37], 'adriatic', ['channel', 'channel', 'channel']],
  ]
  for (const [era, point, zone, expected] of anchors) {
    const classifications = scenarios.map(scenario => {
      const match = earlyLandscape(era, scenario).features.filter(({ geometry }) => includesPoint(geometry, point))
      assert.equal(match.length, 1, zone)
      assert.equal(match[0].properties.zone, zone)
      return match[0].properties.classification
    })
    assert.deepEqual(classifications, expected, zone)
  }
})

test('Ammiana’s Santa Cristina and Cunicci grounds stay apart from Costanziaco and San Lorenzo, with their dates at grade D', () => {
  const santaCristina = [12.454, 45.5088]
  const cunicci = [12.4553, 45.5131]
  const others = [[[12.4375, 45.503056], 'costanziaco'], [[12.442, 45.5069], 'costanziaco-la-cura'], [[12.4613508, 45.5033053], 'ammiana-motta']]
  for (const era of Object.keys(earlySeaLevels)) {
    const { features } = earlyLandscape(era)
    const at = point => {
      const cells = features.filter(({ geometry }) => includesPoint(geometry, point))
      assert.equal(cells.length, 1, `${era} ${point}`)
      return cells[0]
    }
    for (const point of [santaCristina, cunicci]) {
      const { geometry, properties } = at(point)
      assert.equal(properties.zone, 'ammiana', `${era} ${point}`)
      assert.equal(properties.grades.date, 'D', `${era} ${point}`)
      // One record can hold both grounds, but no single polygon does.
      const ground = polygonsOf(geometry).filter(coordinates => includesPoint({ type: 'Polygon', coordinates }, point))
      const other = point === santaCristina ? cunicci : santaCristina
      assert.ok(ground.every(coordinates => !includesPoint({ type: 'Polygon', coordinates }, other)), era)
    }
    for (const [point, zone] of others) assert.equal(at(point).properties.zone, zone, `${era} ${zone}`)
    // The withdrawn outline lay here, north of La Cura.
    assert.notEqual(at([12.44, 45.514]).properties.zone, 'ammiana', era)
  }
})

test('Sparesera’s 421 marker and former bank location show regional terrain in every scenario', () => {
  for (const scenario of scenarios) {
    const { features } = earlyLandscape('421', scenario)
    assert.ok(features.every(f => f.properties.zone !== 'lio-piccolo-bank'))
    for (const point of [[12.48309, 45.49354], [12.48277, 45.49303]]) {
      const [terrain] = features.filter(({ geometry }) => includesPoint(geometry, point))
      assert.equal(terrain.properties.zone, 'treporti-flats')
      assert.equal(terrain.properties.classification, 'mudflat')
    }
  }
})


test('the 1500 landscape reference joins its dated channels in the shared lagoon extent', () => {
  const previous = earlyLandscape('c1346')
  const reference = earlyLandscape('1500')
  const zones = landscape => new Set(landscape.features.map(({ properties }) => properties.zone))
  const previousZones = zones(previous)
  const referenceZones = zones(reference)
  for (const name of ['grand-canal-1500', 'san-nicolo-southern-bend', 'brenta-corbola-1500', 'fossetta-1500']) {
    assert.ok(referenceZones.has(name), name)
    assert.ok(!previousZones.has(name), name)
  }
  for (const name of ['medieval-grand-canal', 'san-nicolo-inlet', 'brenta-southern']) {
    assert.ok(previousZones.has(name), name)
    assert.ok(!referenceZones.has(name), name)
  }
  assert.ok(referenceZones.has('sant-erasmo-inlet'))
  assert.ok(!referenceZones.has('brenta-sant-ilario'))

  const shore = (point, name) => {
    const match = reference.features.filter(({ geometry }) => includesPoint(geometry, point))
    assert.equal(match.length, 1, name)
    assert.equal(match[0].properties.zone, name)
    return match[0].properties
  }
  const grandCanal = shore([12.33594, 45.43805], 'grand-canal-1500')
  assert.equal(grandCanal.classification, 'channel')
  assert.equal(grandCanal.grades.date, 'B')
  assert.equal(grandCanal.grades.footprint, 'D')
  assert.ok(grandCanal.sourceIds.includes('woodcut1500'))
  assert.equal(shore([12.3245, 45.4236], 'woodcut-giudecca').classification, 'land')
  assert.equal(shore([12.300, 45.436], 'western-flats').classification, 'mudflat')
  assert.equal(shore([12.317, 45.414], 'lagoon').classification, 'mudflat')

  const edges = name => reference.features
    .filter(({ properties }) => properties.zone === name)
    .flatMap(({ geometry }) => geometry.coordinates.flatMap(ring => ring
      .slice(1).map((point, i) => [String(point), String(ring[i])].sort().join('/'))))
  for (const [a, b] of [
    ['grand-canal-1500', 'giudecca-channel-1500'],
    ['arsenale-entrance-1500', 'woodcut-arsenale'],
    ['fossetta-1500', 'sile-inflow'],
    ['san-nicolo-southern-bend', 'adriatic'],
  ]) {
    const incoming = new Set(edges(a))
    assert.ok(edges(b).some(edge => incoming.has(edge)), `${a} meets ${b}`)
  }
})
