import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeBounds, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { reliefCells, reliefExaggeration, reliefHeight } from '../src/early-relief.js'
import { earlySiteFeatures } from '../src/early-sites.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const read = path => JSON.parse(readFileSync(new URL(`../research/data/early-lagoon/${path}`, import.meta.url), 'utf8'))
const model = read('geometry.json')
const archipelago = read('rivoalto-archipelago-c1000.json')
const seaLevels = read('sea-levels.json')
const scenarios = ['low', 'working', 'high']
const before = ['421', 'c540', 'c700', 'c840']
const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(45.445 * Math.PI / 180)
const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : [coordinates]
const cell = (era, zone) => earlyLandscape(era).features.find(({ properties }) => properties.zone === zone)

/** A ring clipped to a box (Sutherland–Hodgman); the box is convex, so the area of the clip is exact. */
function clip(ring, [west, south, east, north]) {
  let points = ring.slice(0, -1)
  for (const [axis, limit, keep] of [[0, west, 1], [0, east, -1], [1, south, 1], [1, north, -1]]) {
    const inside = point => (point[axis] - limit) * keep >= 0
    const out = []
    for (const [i, point] of points.entries()) {
      const previous = points.at(i - 1)
      const cross = () => {
        const t = (limit - previous[axis]) / (point[axis] - previous[axis])
        return [previous[0] + t * (point[0] - previous[0]), previous[1] + t * (point[1] - previous[1])]
      }
      if (inside(point)) {
        if (!inside(previous)) out.push(cross())
        out.push(point)
      } else if (inside(previous)) out.push(cross())
    }
    points = out
  }
  return points
}
const ringArea = points => Math.abs(points.reduce((sum, [x1, y1], i) => {
  const [x2, y2] = points[(i + 1) % points.length]
  return sum + x1 * y2 - x2 * y1
}, 0)) / 2 * metresPerLongitude * metresPerDegree
const world = [-180, -90, 180, 90]
const hectares = (geometry, box = world) => polygonsOf(geometry).reduce((sum, [outer, ...holes]) =>
  sum + ringArea(clip(outer, box)) - holes.reduce((cut, hole) => cut + ringArea(clip(hole, box)), 0), 0) / 10_000

/** Whether a point lies in a geometry, by the even-odd rule over all its rings. */
function includesPoint(geometry, [x, y]) {
  let result = false
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) result = !result
    }
  }
  return result
}

/** The distance in metres from a point to a geometry, 0 inside it. */
function distance(geometry, [lon, lat]) {
  if (includesPoint(geometry, [lon, lat])) return 0
  const local = ([x, y]) => [(x - lon) * metresPerLongitude, (y - lat) * metresPerDegree]
  let nearest = Infinity
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = local(ring[i - 1])
      const [bx, by] = local(ring[i])
      const t = Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
      nearest = Math.min(nearest, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)))
    }
  }
  return nearest
}

/** The shortest chord through the water at a point, in metres: the canal's width there. */
function chord(geometry, [lon, lat]) {
  const at = (bearing, length) => [lon + Math.cos(bearing) * length / metresPerLongitude, lat + Math.sin(bearing) * length / metresPerDegree]
  const reach = bearing => {
    let inside = 0
    while (includesPoint(geometry, at(bearing, inside + 2))) inside += 2
    let outside = inside + 2
    while (outside - inside > 0.01) {
      const middle = (inside + outside) / 2
      if (includesPoint(geometry, at(bearing, middle))) inside = middle
      else outside = middle
    }
    return inside
  }
  let shortest = Infinity
  for (let degree = 0; degree < 180; degree += 2) {
    const bearing = degree * Math.PI / 180
    shortest = Math.min(shortest, reach(bearing) + reach(bearing + Math.PI))
  }
  return shortest
}

// The Rialto group in the bands of island-geography.md (section 4), with the band south of 45.4292° N down to the
// Giudecca canal, where eastern Dorsoduro's made ground lies at c. 1000.
const bands = {
  west: [12.2, 45.4292, 12.325, 45.47],
  bend: [12.325, 45.4292, 12.335, 45.47],
  left: [12.335, 45.4292, 12.345, 45.47],
  east: [12.345, 45.4292, 12.4, 45.47],
  south: [12.2, 45.427, 12.4, 45.4292],
}
const kinds = {
  firm: new Set(['rivoalto-north', 'rivoalto-south', 'olivolo']),
  made: new Set(['rivoalto-made-ground', 'san-marco-settlement-ground', 'early-church-ground']),
  marsh: new Set(['rivoalto-marsh-islands', 'san-gregorio-marsh']),
}
function groundByBand(era) {
  const ground = Object.fromEntries(Object.keys(bands).map(band => [band, { firm: 0, made: 0, marsh: 0 }]))
  for (const { geometry, properties: { zone } } of earlyLandscape(era, 'working').features) {
    const kind = Object.keys(kinds).find(name => kinds[name].has(zone))
    if (kind) for (const [band, box] of Object.entries(bands)) ground[band][kind] += hectares(geometry, box)
  }
  return ground
}
const total = (ground, kind) => Object.values(ground).reduce((sum, band) => sum + band[kind], 0)

test('c. 1000 has a water level between c. 840 and c. 1200, fitted to index points dated to the year 1000', () => {
  const levels = seaLevels.editions.c1000
  assert.equal(levels.year, 1000)
  assert.ok(levels.indexPointIds.length >= 1)
  for (const water of scenarios) {
    assert.equal(earlySeaLevels.c1000[water], levels[water])
    assert.ok(seaLevels.editions.c840[water] < levels[water] && levels[water] < seaLevels.editions.c1200[water], water)
  }
  assert.ok(earlySeaLevels.c1000.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the Rialto group at c. 1000 keeps the natural firm ground of c. 840 and adds 25–50 ha of made ground', () => {
  const [c840, c1000] = [groundByBand('c840'), groundByBand('c1000')]
  for (const band of Object.keys(bands)) {
    assert.ok(Math.abs(c1000[band].firm - c840[band].firm) < 0.1, `${band} firm ground ${c840[band].firm.toFixed(2)} → ${c1000[band].firm.toFixed(2)} ha`)
  }
  const made = hectares(cell('c1000', 'rivoalto-made-ground').geometry)
  assert.ok(made >= 25 && made <= 50, `made ground ${made.toFixed(1)} ha`)
  const dry = total(c1000, 'firm') + total(c1000, 'made')
  assert.ok(dry >= 90 && dry <= 140, `firm and made ground ${dry.toFixed(1)} ha`)
  const marsh = total(c1000, 'marsh')
  assert.ok(marsh >= 60 && marsh <= 90, `marsh ${marsh.toFixed(1)} ha`)
  assert.ok(marsh < total(c840, 'marsh'), 'fill, lakes and ponds take marsh')
  assert.ok(cell('c1000', 'rivoalto-made-ground').properties.note.en.includes(`about ${Math.round(dry)} ha of firm and made ground`))
})

test('the made ground stands 0.3–0.6 m above working water and stays out of the zones without houses before 1000', () => {
  const { geometry, properties } = cell('c1000', 'rivoalto-made-ground')
  const height = properties.surfaceM - earlySeaLevels.c1000.working
  assert.ok(height >= 0.3 && height <= 0.6, `made ground ${height.toFixed(2)} m above working water`)
  assert.equal(properties.classification, 'land')
  for (const [place, lonlat, radius] of archipelago.neverBefore1000) {
    assert.ok(distance(geometry, lonlat) >= radius - 2, `made ground in ${place}`)
  }
  for (const era of [...before, 'c1200', 'c1346', '1500']) assert.equal(cell(era, 'rivoalto-made-ground'), undefined, era)
})

// The measuring points of island-geography.md (section 5) on the canal's centre line, with the c. 1000 ranges.
const measuringPoints = [
  ['San Marcuola', [12.328582, 45.442259], 50, 90],
  ['San Stae', [12.330935, 45.441743], 50, 90],
  ['Ca’ d’Oro', [12.333591, 45.440539], 50, 90],
  ['Rialto bridge', [12.335909, 45.43805], 50, 90],
  ['Sant’Angelo', [12.332037, 45.436278], 90, 130],
  ['Ca’ Foscari bend', [12.327295, 45.434359], 90, 130],
  ['Accademia', [12.328962, 45.431723], 90, 130],
]

test('the Grand Canal at c. 1000 is 50–90 m wide north of Rialto and 90–130 m to the south, narrower than at c. 840', () => {
  const [c840, c1000] = ['c840', 'c1000'].map(era => cell(era, 'rivoalto-channel'))
  assert.equal(c1000.properties.classification, 'channel')
  const widths = []
  for (const [name, point, least, most] of measuringPoints) {
    assert.ok(includesPoint(c1000.geometry, point), name)
    const width = chord(c1000.geometry, point)
    widths.push(width)
    assert.ok(width >= least && width <= most, `${name} ${width.toFixed(1)} m`)
    assert.ok(width < chord(c840.geometry, point), `${name} narrower than at c. 840`)
  }
  // The reader's note gives the ranges it draws.
  const [north, south] = [widths.slice(0, 4), widths.slice(4)].map(reach => `${Math.round(Math.min(...reach))}–${Math.round(Math.max(...reach))}`)
  assert.ok(c1000.properties.note.en.includes(`about ${north} m wide north of Rialto and ${south} m to the south`), `${north} / ${south}`)
})

test('lakes, ponds, salt pans and the San Giorgio mill lake are closed water at c. 1000 only', () => {
  const area = zone => hectares(cell('c1000', zone).geometry)
  const lakes = area('rivoalto-lakes')
  assert.ok(lakes >= 10 && lakes <= 20, `lakes and ponds ${lakes.toFixed(1)} ha`)
  const complexes = zone => cell('c1000', zone).geometry.coordinates.map(polygon => hectares({ type: 'Polygon', coordinates: polygon }))
  // One complex of 10–15 ha at the edge of the Rialto group, 3–5 at Murano (land-and-water-use.md).
  const rialto = complexes('rivoalto-salt-pans')
  assert.equal(rialto.length, 1)
  assert.ok(rialto[0] >= 10 && rialto[0] <= 15, `Rialto salt pans ${rialto[0].toFixed(1)} ha`)
  const murano = complexes('murano-salt-pans')
  assert.ok(murano.length >= 3 && murano.length <= 5)
  for (const complex of murano) assert.ok(complex >= 9.5 && complex <= 15, `Murano salt pans ${complex.toFixed(1)} ha`)
  const mill = area('san-giorgio-mill-lake')
  assert.ok(mill >= 1 && mill <= 5, `mill lake ${mill.toFixed(1)} ha`)
  for (const zone of ['rivoalto-lakes', 'rivoalto-salt-pans', 'murano-salt-pans', 'san-giorgio-mill-lake']) {
    for (const water of scenarios) assert.equal(earlyLandscape('c1000', water).features.find(({ properties }) => properties.zone === zone).properties.classification, 'channel', `${zone} ${water}`)
    for (const era of [...before, 'c1200', 'c1346', '1500']) assert.equal(cell(era, zone), undefined, `${zone} ${era}`)
  }
  // The salt pans lie on flats, not on the channels of the 2002 survey as c. 840 draws them.
  const channels = cell('c840', 'lagoon-channels').geometry
  for (const zone of ['rivoalto-salt-pans', 'murano-salt-pans']) {
    for (const polygon of cell('c1000', zone).geometry.coordinates) {
      for (const corner of polygon[0]) assert.ok(!includesPoint(channels, corner), `${zone} corner ${corner} on a channel`)
    }
  }
  // The reader's notes give the areas drawn.
  assert.ok(cell('c1000', 'rivoalto-lakes').properties.note.en.startsWith(`About ${Math.round(lakes)} ha of lakes and ponds`))
  assert.ok(cell('c1000', 'rivoalto-salt-pans').properties.note.en.includes(`about ${Math.round(rialto[0])} ha`))
  assert.ok(cell('c1000', 'rivoalto-made-ground').properties.note.en.includes(`about ${Math.round(area('rivoalto-made-ground'))} ha`))
  assert.ok(cell('c1000', 'rivoalto-marsh-islands').properties.note.en.includes(`about ${Math.round(area('rivoalto-marsh-islands'))} ha`))
})

// The c. 1000 church models need dry ground. San Paternian is a locator only on its later parcel in the marsh.
const churches = {
  'San Marco': [12.340105, 45.434588], 'San Teodoro': [12.339776, 45.434887], 'San Zaccaria': [12.34357, 45.43471],
  'San Lorenzo': [12.34547, 45.43729], 'San Severo': [12.34357, 45.43619], 'San Pietro di Olivolo': [12.35982, 45.43454],
  'San Moisè': [12.33617, 45.43309], 'San Gregorio': [12.33396, 45.43067], 'San Zulian': [12.33864, 45.43581],
  'San Silvestro': [12.3334, 45.43743], 'Santa Maria Zobenigo': [12.3328, 45.43262], 'San Servolo': [12.3563, 45.4199],
  'San Giorgio Maggiore': [12.34328, 45.42939], 'Santi Apostoli': [12.33675, 45.44049], 'San Bartolomeo': [12.33646, 45.43755],
  'Santa Maria Formosa': [12.34104, 45.43703], 'San Zan Degolà': [12.3279, 45.4416], 'San Samuele': [12.32829, 45.43362],
}

test('every located church of c. 1000 stands on land at working water', () => {
  const features = earlyLandscape('c1000', 'working').features
  for (const [name, point] of Object.entries(churches)) {
    const [here] = features.filter(({ geometry }) => includesPoint(geometry, point))
    assert.equal(here.properties.classification, 'land', `${name} on ${here.properties.zone}`)
  }
})

test('c. 1000 keeps the regional landforms of c. 840 and changes only the Rialto group, the Olivolo channel, the salt-pan edges and San Giorgio', () => {
  const working = era => earlySeaLevels[era].working
  const [c840, c1000] = ['c840', 'c1000'].map(era => new Map(earlyLandscape(era).features.map(feature => [feature.properties.zone, feature])))
  const changed = new Set(['rivoalto-flats', 'dorsoduro-flats', 'western-flats', 'murano-flats', 'rivoalto-marsh-islands', 'rivoalto-creeks',
    'rivoalto-channel', 'rivoalto-north', 'rivoalto-south', 'san-marco-tidal-basin', 'san-marco-settlement-ground', 'early-church-ground',
    // The redrawn Olivolo channel trades ground with these two; the next test accounts for it.
    'olivolo-channel', 'lagoon', 'lagoon-channels'])
  for (const [zone, feature] of c840) {
    // The brushwood of c. 840 lies under the bank of c. 1000, tested below.
    if (zone === 'priuli-manfrin-marsh') continue
    const later = c1000.get(zone)
    assert.ok(later, zone)
    assert.equal(Math.round((later.properties.surfaceM - working('c1000')) * 100), Math.round((feature.properties.surfaceM - working('c840')) * 100), zone)
    // Noding against the new cells can add a vertex to a neighbour's outline, but not move its ground.
    if (!changed.has(zone)) assert.ok(Math.abs(hectares(later.geometry) - hectares(feature.geometry)) < 0.01, zone)
  }
  // The San Nicolò monastery dates from 1053, and the Brenta reaches the lagoon only after 1143.
  // The Piave Vecchia’s direct inflow is disputed and its main course lies east of the frame (CARG sheet 128, pp. 88–89, 102–103).
  assert.equal(c1000.get('san-nicolo-shore'), undefined)
  assert.equal(c1000.get('brenta-sant-ilario'), undefined)
  assert.equal(c1000.get('piave-vecchia'), undefined)
})

test('the Olivolo channel narrows to about 70 m by Santa Ternita from c. 1000, and the lagoon changes only where it moved', () => {
  const [c840, c1000] = ['c840', 'c1000'].map(era => zone => cell(era, zone).geometry)
  // The 1130 deed places a house at Santa Ternita, so the 215 m channel of c. 840 narrows beside it (archipelago_c1000.py).
  assert.ok(Math.abs(hectares(c840('olivolo-channel')) - 97.76) < 0.1)
  assert.ok(Math.abs(hectares(c1000('olivolo-channel')) - 85.25) < 0.1)
  for (const [point, least, most] of [[[12.346, 45.443], 210, 220], [[12.35035, 45.4375], 65, 80], [[12.3507, 45.4365], 65, 80],
    [[12.359, 45.431], 210, 220], [[12.374, 45.4385], 210, 220]]) {
    assert.ok(includesPoint(c1000('olivolo-channel'), point), `${point} in the channel`)
    const width = chord(c1000('olivolo-channel'), point)
    assert.ok(width >= least && width <= most, `${point} ${width.toFixed(1)} m`)
  }
  const corridor = [12.34, 45.428, 12.378, 45.4511]
  const [west, south, east, north] = corridor
  for (const [zone, gain] of [['lagoon', 11.54], ['lagoon-channels', 1.89]]) {
    const [before, after] = [c840(zone), c1000(zone)]
    const inside = hectares(after, corridor) - hectares(before, corridor)
    assert.ok(Math.abs(inside - gain) < 0.05, `${zone} ${inside.toFixed(2)} ha`)
    assert.ok(Math.abs(hectares(after) - hectares(before) - inside) < 0.01, `${zone} outside the corridor`)
    // Every 20 m: ground enters the zone only from the old channel and leaves it only for the new one. Noding moves an edge under 1 m.
    let moved = 0
    for (let lon = west; lon < east; lon += 20 / metresPerLongitude) {
      for (let lat = south; lat < north; lat += 20 / metresPerDegree) {
        const point = [lon, lat]
        const [was, is] = [includesPoint(before, point), includesPoint(after, point)]
        if (was === is) continue
        moved++
        const channel = is ? c840('olivolo-channel') : c1000('olivolo-channel')
        assert.ok(includesPoint(channel, point) || distance(is ? before : after, point) < 1, `${zone} ${point}`)
      }
    }
    assert.ok(moved > 100, `${zone} ${moved} points`)
  }
})

test('Palazzo Priuli Manfrin is a patch of wet marsh at c. 840 and a low bank over it from c. 1000', () => {
  const [marsh, bank] = [cell('c840', 'priuli-manfrin-marsh'), cell('c1000', 'priuli-manfrin-bank')]
  // Rossi et al. 2023: a brushwood surface of 772–977, then the emerged plot of a reed mat of 893–1155 and a stake pen.
  assert.ok(Math.abs(hectares(marsh.geometry) - 0.025) < 0.002)
  assert.ok(Math.abs(hectares(bank.geometry) - 0.25) < 0.01)
  for (const corner of marsh.geometry.coordinates.flat(2)) assert.ok(includesPoint(bank.geometry, corner), `${corner} under the bank`)
  assert.equal(Math.round((marsh.properties.surfaceM - earlySeaLevels.c840.working) * 100), 8)
  assert.equal(Math.round((bank.properties.surfaceM - earlySeaLevels.c1000.working) * 100), 35)
  const classes = (era, zone) => scenarios.map(water => earlyLandscape(era, water).features.find(({ properties }) => properties.zone === zone).properties.classification)
  assert.equal(classes('c840', 'priuli-manfrin-marsh')[1], 'marsh')
  assert.deepEqual(classes('c1000', 'priuli-manfrin-bank'), ['land', 'land', 'marsh'])
  for (const era of [...before, 'c1200', 'c1346', '1500']) {
    assert.equal(cell(era, 'priuli-manfrin-bank'), undefined, era)
    if (era !== 'c840') assert.equal(cell(era, 'priuli-manfrin-marsh'), undefined, era)
  }
  assert.equal(cell('c1000', 'priuli-manfrin-marsh'), undefined)
})

test('c. 1000 partitions the map at every water level, with sources and grades for each cell, and stands on the relief', () => {
  const [west, south, east, north] = earlyLandscapeBounds
  const extent = hectares({ type: 'Polygon', coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] })
  const [low, working, high] = scenarios.map(water => earlyLandscape('c1000', water))
  assert.equal(new Set(working.features.map(({ id }) => id)).size, working.features.length)
  assert.ok(Math.abs(working.features.reduce((sum, { geometry }) => sum + hectares(geometry), 0) - extent) < 0.01)
  const cells = new Map(reliefCells('c1000', 'working').map(({ id, height }) => [id, height]))
  for (const [index, { id, geometry, properties }] of working.features.entries()) {
    assert.equal(geometry.type, 'MultiPolygon', id)
    assert.deepEqual(low.features[index].geometry, geometry)
    assert.deepEqual(high.features[index].geometry, geometry)
    assert.ok(properties.label.en && properties.label.it, id)
    assert.ok(properties.sourceIds.length && properties.sourceIds.every(source => earlyLandscapeSources[source]), id)
    assert.deepEqual(Object.keys(properties.grades), ['position', 'footprint', 'height', 'roof', 'appearance', 'date'])
    assert.equal(properties.grades.roof, 'N', id)
    assert.ok(!properties.note || (properties.note.en && properties.note.it), id)
    assert.equal(cells.get(id), Math.max(0, properties.surfaceM - earlySeaLevels.c1000.working) * reliefExaggeration, id)
  }
  assert.ok(reliefHeight('c1000', 'working', churches['Santa Maria Zobenigo']) > 0)
})

test('the San Marco campanile base of 888–912 stands on ground at every water level, and the square before San Marco is not Ziani’s', () => {
  const base = earlySiteFeatures('c1000').features.find(({ properties }) => properties.id === 'ducal-campanile-base')
  const corners = base.geometry.coordinates[0].slice(0, -1)
  const middle = [0, 1].map(axis => corners.reduce((sum, point) => sum + point[axis], 0) / corners.length)
  // The corners a twentieth of the way in, and the middle.
  const points = [...corners.map(point => point.map((value, axis) => value + (middle[axis] - value) * 0.05)), middle]
  for (const water of scenarios) {
    const features = earlyLandscape('c1000', water).features
    for (const point of points) {
      const here = features.filter(({ geometry }) => includesPoint(geometry, point))
      assert.deepEqual(here.map(({ properties }) => [properties.zone, properties.classification]), [['san-marco-campanile-ground', 'land']], `${water} ${point}`)
    }
  }
  const ground = cell('c1000', 'san-marco-campanile-ground')
  assert.ok(ground.properties.sourceIds.includes('procuratoria-campanile'))
  assert.ok(ground.properties.sourceIds.includes('lorenzoni'))
  assert.ok(Math.abs(hectares(ground.geometry) - 0.38) < 0.01, 'small pre-Ziani square')
  for (const era of [...before, 'c1200', 'c1346', '1500']) assert.equal(cell(era, 'san-marco-campanile-ground'), undefined, era)
  assert.doesNotMatch(base.properties.note.en, /water’s edge/)
  // The square in front of San Marco was small and ended by the campanile; Ziani filled the rio Batario and enlarged it.
  const { note } = cell('c1000', 'san-marco-settlement-ground').properties
  assert.match(note.en, /smaller square already ended just west of the campanile/)
  assert.match(note.en, /Ziani more than doubled the square in 1172–1178/)
  assert.match(note.it, /piazza più piccola finiva già appena a ovest del campanile/)
  assert.doesNotMatch(note.en, /open Piazza stays water/)
  assert.doesNotMatch(note.it, /Piazza aperta resta acqua/)
})

// The records of every other edition as they were before c. 1000 was added. A deliberate change to one of them
// updates its hash here.
const records = {
  '421': 'dc4dcea61a50583fb8f741bd89e05dbf7f832c055442d22e558024c1a48ab50c',
  c540: '07f0d52b0501cb4090194387e9e536efe9a8c460ec856c11e141d91db049bd47',
  c700: '2f3009f4fa3c758964e01346fc1298d4e44a5835b06d16f01ee4d8136171800d',
  c840: '1573b2f2f67c7881b282fed34cf0ef484861378dd8545584b98f564df5d46798',
  c1200: '351c07b65290dd9c4bc0b99b0abb91ef3aa25d517aeafd96ed0d24f2ca38e2ce',
  c1346: 'fb230cbc07fb6d6b87b8beaa13dd0991d39caf9cb544077988c24169b458f2a7',
  '1500': 'ae518434a70b4d32fee52aa34a293fb2dc0fd5f301349cfeb02c42591d18b55a',
}

test('adding c. 1000 leaves every other edition of the terrain as it was', () => {
  assert.deepEqual(Object.keys(model.editions).sort(), [...Object.keys(records), 'c1000'].sort())
  for (const [era, hash] of Object.entries(records)) {
    assert.equal(createHash('sha256').update(JSON.stringify(model.editions[era])).digest('hex'), hash, era)
  }
})

// The Rio Batario's study axis, read from di Lenardo et al. (2025, fig. 1) registered on nine control points. It runs from
// the mouth to the water of the Rio del Cappello, whose two points are on its bed in the 1808 register (way/5911).
const batarioAxis = [[12.338707, 45.4339], [12.338287, 45.434739]]
const batarioStudies = [[12.338597, 45.434118], [12.338529, 45.434268], [12.338426, 45.434508]]
const rioDelCappello = [[12.33816, 45.434915], [12.33817, 45.43508]]
const batarioEras = ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']

/** A point moved a distance in metres square to the axis, east of it when positive. */
function besideAxis([lon, lat], metres) {
  const [[x1, y1], [x2, y2]] = batarioAxis
  const [dx, dy] = [(x2 - x1) * metresPerLongitude, (y2 - y1) * metresPerDegree]
  const length = Math.hypot(dx, dy)
  return [lon + metres * dy / length / metresPerLongitude, lat - metres * dx / length / metresPerDegree]
}
/** The classes of the terrain cells at a point. Each point lies in exactly one cell. */
const classesAt = (features, point) => features.filter(({ geometry }) => includesPoint(geometry, point)).map(({ properties }) => properties.classification)
/** Whether a point is open. Tidal flats count as marsh at low water, so marsh closes the rio only at the higher levels. */
const isOpen = (features, water, point) => {
  const classes = classesAt(features, point)
  return classes.length === 1 && classes[0] !== 'land' && (water === 'low' || classes[0] !== 'marsh')
}

test('the study points of the Batario lie on its registered axis', () => {
  const axis = { type: 'Polygon', coordinates: [[...batarioAxis, batarioAxis[0]]] }
  for (const point of batarioStudies) assert.ok(distance(axis, point) < 2, String(point))
})

test('the Batario is open along its study axis into the Rio del Cappello from c. 1000 to c. 1160', () => {
  const course = [...batarioAxis, ...rioDelCappello]
  for (const era of batarioEras) {
    for (const water of scenarios) {
      const { features } = earlyLandscape(era, water)
      for (const point of batarioStudies) {
        // The narrowest secondary rio is 8 m wide (land-and-water-use.md); half a metre a side is left for drawing.
        for (const metres of [-3.5, 0, 3.5]) {
          assert.ok(isOpen(features, water, besideAxis(point, metres)), `${era} ${water} ${point} at ${metres} m`)
        }
      }
      // No ground closes the rio between the study points: a sample at least every 3 m from the mouth to the Cappello.
      for (const [i, to] of course.slice(1).entries()) {
        const from = course[i]
        const steps = Math.ceil(Math.hypot((to[0] - from[0]) * metresPerLongitude, (to[1] - from[1]) * metresPerDegree) / 3)
        for (let step = 0; step <= steps; step++) {
          const point = from.map((value, axis) => value + (to[axis] - value) * step / steps)
          assert.ok(isOpen(features, water, point), `${era} ${water} course ${point}`)
        }
      }
    }
  }
})

test('the banks of the Batario stay ground: San Geminiano to the west, the small square and San Marco to the east', () => {
  for (const era of batarioEras) {
    for (const water of scenarios) {
      const { features } = earlyLandscape(era, water)
      const ground = features.find(({ properties }) => properties.zone === 'san-marco-campanile-ground')
      assert.equal(ground.properties.classification, 'land')
      for (const point of [[12.33905, 45.43404], [12.33905, 45.43424], [12.33912, 45.43442]]) {
        assert.ok(includesPoint(ground.geometry, point), `${era} ${point}`)
      }
      // A 20 m rio, the widest the note allows, ends 10 m from its axis. The square starts further off, and north of it
      // the east side is not all ground at c. 1000.
      const west = batarioStudies.map(point => besideAxis(point, -14))
      const east = batarioStudies.slice(0, 2).map(point => besideAxis(point, 27))
      for (const point of [...west, ...east, [12.3378, 45.4342], churches['San Marco']]) {
        assert.deepEqual(classesAt(features, point), ['land'], `${era} ${water} ${point}`)
      }
    }
  }
})
