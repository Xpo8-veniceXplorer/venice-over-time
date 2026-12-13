// The period boat records: one file per edition in research/data/boats/, each naming the vessel types the edition
// shows, how densely they moor along each class of water, how many are under way, and the vessels placed one by one.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { cityModelBounds } from '../src/lagoon-coverage.js'

const folder = new URL('../research/data/boats/', import.meta.url)
const editionYears = {
  '421': 421, c540: 540, c700: 700, c840: 840, c1200: 1200, c1346: 1346, '1500': 1500, c1600: 1600,
  c1729: 1729, '1846': 1846, c1863: 1863, c1886: 1886, '1913': 1913, '1997': 1997, today: 2026,
}
const hulls = ['flat', 'gondola', 'round', 'galley', 'ship']
const rigs = ['lateen', 'square', 'lug', 'pole']
const classes = ['rio', 'canal', 'open']
const typeAttributes = ['footprint', 'height', 'appearance', 'date']
const poses = ['oar', 'oar-seated', 'stand', 'sit', 'helm']
const files = readdirSync(folder).filter(name => name.endsWith('.json')).sort()
const records = files.map(name => ({ name, record: JSON.parse(readFileSync(new URL(name, folder), 'utf8')) }))

const bilingual = value => typeof value?.en === 'string' && value.en.trim() && typeof value?.it === 'string' && value.it.trim()
const colour = value => /^#[0-9a-f]{6}$/i.test(value ?? '')

function checkGrade(record, graded, where) {
  assert.ok(['A', 'B', 'C', 'D'].includes(graded?.grade), where + ': grade must be A, B, C or D')
  assert.ok(bilingual(graded.reason), where + ': reason needs en and it')
  assert.ok(Array.isArray(graded.sourceIds) && graded.sourceIds.length, where + ': needs sourceIds')
  for (const id of graded.sourceIds) assert.ok(record.sources[id], where + ': unknown source ' + id)
}

/**
 * A zone of water a record keeps some types under way to: the types, each its own and under way; a name; and an area, a
 * closed ring of [lng, lat] inside the model that does not cross itself and encloses some water: a ring of no area
 * would keep every boat of its types out.
 */
function checkZone(record, { types, name, area, ...rest }, where) {
  assert.deepEqual(Object.keys(rest), [], where + ': unknown keys')
  assert.ok(Array.isArray(types) && types.length, where + ': names no type')
  const underWay = classes.flatMap(kind => Object.keys(record.underWay[kind]?.mix ?? {}))
  for (const type of types) assert.ok(underWay.includes(type), where + ': ' + type + ' is not under way')
  assert.ok(bilingual(name), where + ': name needs en and it')
  assert.ok(Array.isArray(area) && area.length >= 4, where + ': area needs a ring of at least three corners')
  const [west, south, east, north] = cityModelBounds
  for (const point of area) {
    const [lng, lat] = point
    assert.ok(point.length === 2 && lng > west && lng < east && lat > south && lat < north, where + ': ' + point)
  }
  assert.deepEqual(area.at(-1), area[0], where + ': area is not closed')
  // Its area in square metres, by the shoelace formula on metres east and north of its first corner.
  const metres = area.map(([lng, lat]) => [(lng - area[0][0]) * 78050, (lat - area[0][1]) * 111195])
  const enclosed = Math.abs(metres.slice(1).reduce((sum, [x, y], i) => sum + metres[i][0] * y - x * metres[i][1], 0)) / 2
  assert.ok(enclosed >= 1, `${where}: area encloses ${enclosed.toFixed(2)} m²`)
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  for (let i = 1; i < area.length; i++) {
    for (let j = i + 2; j < area.length; j++) {
      if (i === 1 && j === area.length - 1) continue
      const [a, b, c, d] = [area[i - 1], area[i], area[j - 1], area[j]]
      const crosses = cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
      assert.ok(!crosses, `${where}: area crosses itself between corners ${i} and ${j}`)
    }
  }
}

function checkRange(range, where) {
  assert.ok(Array.isArray(range) && range.length === 3 && range.every(Number.isFinite), where + ': needs [low, value, high]')
  assert.ok(range[0] >= 0 && range[0] <= range[1] && range[1] <= range[2], where + ': needs low <= value <= high')
}

function checkMix(record, mix, where) {
  const shares = Object.entries(mix ?? {})
  assert.ok(shares.length, where + ': mix is empty')
  for (const [type, share] of shares) {
    assert.ok(record.types[type], where + ': unknown type ' + type)
    assert.ok(share > 0, where + ': share of ' + type + ' must be positive')
  }
  assert.ok(Math.abs(shares.reduce((sum, [, share]) => sum + share, 0) - 1) < 0.011, where + ': shares must sum to 1')
}

test('every boat file names a known edition and its sources', () => {
  assert.ok(records.length, 'no boat records')
  for (const { name, record } of records) {
    assert.equal(name, record.edition + '.json')
    assert.ok(record.edition in editionYears, name + ': unknown edition')
    assert.ok(Object.keys(record.sources).length, name + ': no sources')
    for (const [id, source] of Object.entries(record.sources)) {
      assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, name + ': source id ' + id)
      assert.ok(bilingual(source.title), name + ': source ' + id + ' needs a title in en and it')
      assert.match(source.url ?? '', /^https:\/\//, name + ': source ' + id + ' needs an https url')
    }
  }
})

test('every vessel type has a drawable form, a supported date range and graded attributes', () => {
  for (const { name, record } of records) {
    const year = editionYears[record.edition]
    assert.ok(Object.keys(record.types).length, name + ': no types')
    for (const [id, type] of Object.entries(record.types)) {
      const where = name + ' ' + id
      assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, where + ': id')
      assert.ok(bilingual(type.name) && bilingual(type.description), where + ': name and description need en and it')
      const [first, last] = type.years
      // Nothing appears before its date.
      assert.ok(first <= year && year <= last, where + ': the edition year falls outside the type’s supported years')
      const { form } = type
      assert.ok(hulls.includes(form.hull), where + ': hull must be one of ' + hulls.join(', '))
      assert.ok(form.lengthM > 0 && form.beamM > 0 && form.beamM < form.lengthM, where + ': length and beam')
      assert.ok(form.freeboardM > 0 && form.freeboardM < form.lengthM, where + ': freeboard')
      for (const rise of ['bowRiseM', 'sternRiseM']) assert.ok((form[rise] ?? 0) >= 0, where + ': ' + rise)
      assert.ok(colour(form.colours?.hull), where + ': hull colour')
      for (const house of form.deckhouses ?? []) {
        assert.ok(house.from >= 0 && house.from < house.to && house.to <= 1, where + ': deckhouse span')
        assert.ok(house.widthShare > 0 && house.widthShare <= 1 && house.heightM > 0, where + ': deckhouse size')
        assert.ok(colour(house.colour), where + ': deckhouse colour')
      }
      for (const mast of form.masts ?? []) {
        assert.ok(mast.at >= 0 && mast.at <= 1 && mast.heightM > form.freeboardM, where + ': mast')
        assert.ok(rigs.includes(mast.rig), where + ': rig must be one of ' + rigs.join(', '))
        if (mast.rig !== 'pole') assert.ok(mast.yardM > 0, where + ': yard length')
      }
      if (form.masts?.length) assert.ok(colour(form.colours.rig), where + ': rig colour')
      for (const funnel of form.funnels ?? []) {
        assert.ok(funnel.at >= 0 && funnel.at <= 1 && funnel.heightM > 0 && funnel.diameterM > 0, where + ': funnel')
        assert.ok(colour(funnel.colour), where + ': funnel colour')
      }
      for (const attribute of typeAttributes) checkGrade(record, type.grades?.[attribute], where + ' ' + attribute)
      for (const key of ['sail', 'crew', 'cap', 'sash', 'trim']) {
        if (form.colours[key] !== undefined) assert.ok(colour(form.colours[key]), where + ': ' + key + ' colour')
      }
      if (form.asymmetryM !== undefined) assert.ok(form.asymmetryM > 0 && form.asymmetryM < form.beamM / 2, where + ': asymmetry')
      if (form.bowIron !== undefined) assert.ok(form.bowIron.heightM > 0 && form.bowIron.heightM < 3, where + ': bow iron')
      if (form.paddleBoxes !== undefined) {
        const { at, radiusM, widthM } = form.paddleBoxes
        assert.ok(at > 0 && at < 1 && radiusM > 0 && radiusM < form.freeboardM * 3 && widthM > 0, where + ': paddle boxes')
      }
      // What a boat under way does: its speed and its crew, graded together as its motion.
      if (form.speedKmh !== undefined) assert.ok(form.speedKmh > 0 && form.speedKmh <= 60, where + ': speed')
      for (const person of form.crew ?? []) {
        assert.ok(person.at >= 0 && person.at <= 1 && Math.abs(person.side) <= 1, where + ': crew place')
        assert.ok(poses.includes(person.pose), where + ': pose must be one of ' + poses.join(', '))
        if (person.oarSide !== undefined) assert.ok([1, -1].includes(person.oarSide), where + ': oar side')
      }
      const moves = form.speedKmh !== undefined || form.crew !== undefined
      assert.equal(moves, type.grades.motion !== undefined, where + ': a speed or crew needs a motion grade, and a motion grade a speed')
      if (moves) {
        assert.ok(form.speedKmh !== undefined, where + ': a crew needs a speed')
        checkGrade(record, type.grades.motion, where + ' motion')
      }
    }
  }
})

test('a zone whose area encloses nothing is refused', () => {
  const { record } = records.find(({ record }) => record.underWay?.zones?.length)
  const zone = record.underWay.zones[0]
  const [a, b] = zone.area
  assert.throws(() => checkZone(record, { ...zone, area: [a, b, a] }, 'flat'), /area needs a ring/)
  assert.throws(() => checkZone(record, { ...zone, area: [a, b, [2 * b[0] - a[0], 2 * b[1] - a[1]], a] }, 'flat'), /encloses 0/)
})

test('mooring densities, boats under way and placed vessels refer to the edition’s own types', () => {
  for (const { name, record } of records) {
    for (const rule of ['moored', 'underWay']) {
      const placement = record[rule]
      if (!placement) continue
      checkGrade(record, placement, name + ' ' + rule)
      const used = Object.keys(placement).filter(key => classes.includes(key))
      assert.ok(used.length, name + ' ' + rule + ': names no class of water')
      for (const key of Object.keys(placement)) {
        const keys = [...classes, 'grade', 'reason', 'sourceIds', ...rule === 'underWay' ? ['zones'] : []]
        assert.ok(keys.includes(key), name + ' ' + rule + ': unknown key ' + key)
      }
      for (const key of used) {
        checkRange(placement[key][rule === 'moored' ? 'per100m' : 'count'], name + ' ' + rule + ' ' + key)
        checkMix(record, placement[key].mix, name + ' ' + rule + ' ' + key)
      }
    }
    assert.ok(record.underWay?.zones === undefined || Array.isArray(record.underWay.zones), name + ': zones is a list')
    record.underWay?.zones?.forEach((zone, i) => checkZone(record, zone, `${name} underWay zone ${i}`))
    const ids = new Set()
    const [west, south, east, north] = cityModelBounds
    for (const berth of record.berths ?? []) {
      const where = name + ' berth ' + berth.id
      assert.ok(berth.id.startsWith(record.edition + '-'), where + ': id starts with the edition')
      assert.ok(!ids.has(berth.id), where + ': listed twice')
      ids.add(berth.id)
      assert.ok(record.types[berth.type], where + ': unknown type')
      const [lng, lat] = berth.coordinate
      assert.ok(lng > west && lng < east && lat > south && lat < north, where + ': outside the model')
      assert.ok(berth.bearing >= 0 && berth.bearing < 360, where + ': bearing')
      checkGrade(record, berth.position, where + ' position')
    }
    for (const exclusion of record.exclusions ?? []) assert.ok(bilingual(exclusion.reason), name + ': exclusion reason')
  }
})
