// The rigs of the conjectural ships, c. 700 to c. 1160 (src/early-boats.js): in every edition a lateen's yard as long
// as the hull, raked fore and aft.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { editions as timeline } from '../src/catalog.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { rigTriangles, steeringTriangles } from '../src/early-boats.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { hullOutline } from '../src/early-settlement-water.js'
import { evidenceAttributes } from '../src/evidence-editions.js'

const pointsOf = values => Array.from({ length: values.length / 3 }, (_, i) => [...values.slice(i * 3, i * 3 + 3)])
const mean = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
/** The two ends of a spar's axis. Each of its four sides is two triangles: from, from, to, from, to, to. */
const endsOf = points => [[0, 1, 3], [2, 4, 5]].map(end => mean(points.filter((_, i) => end.includes(i % 6))))
const near = (actual, expected, tolerance, message) => actual.forEach((value, axis) =>
  assert.ok(Math.abs(value - expected[axis]) <= tolerance, `${message}: ${actual} is not ${expected}`))
const editions = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
// A rig is a mast and a yard, each a spar of 24 points.
const sparPoints = 24

test('a lateen yard lies in line with the keel, low forward and high aft, on the unchanged mast', () => {
  // The bow points east. The mast stands on the outline's centroid, a thirtieth of the half-length forward of the middle.
  const ships = [
    { name: 'merchant ship', shape: [7.5, 2.5, 1.3, 10.5], fore: [5.553, -0.2, 3.622], aft: [-5.053, -0.2, 14.228], length: 15, top: 14.281 },
    { name: 'coaster', shape: [5.5, 1.8, 1, 8], fore: [4.072, -0.2, 2.911], aft: [-3.706, -0.2, 10.689], length: 11, top: 10.742 },
  ]
  for (const { name, shape: [halfLength, halfWidth, freeboard, mast], fore, aft, length, top } of ships) {
    const outline = hullOutline({ centre: [0, 0], u: [1, 0], halfLength, halfWidth, fullBow: true })
    const rig = pointsOf(rigTriangles(outline, freeboard, mast))
    assert.equal(rig.length, 2 * sparPoints, name)
    const ends = endsOf(rig.slice(sparPoints))
    near(ends[0], fore, 1e-3, `${name}, fore end`)
    near(ends[1], aft, 1e-3, `${name}, peak`)
    assert.ok(Math.abs(Math.hypot(...ends[0].map((value, axis) => value - ends[1][axis])) - length) < 1e-9, name)
    assert.ok(Math.abs(Math.max(...rig.map(([, , z]) => z)) - top) < 1e-3, name)
    assert.equal(Math.max(...rig.slice(0, sparPoints).map(([, , z]) => z)), mast, name)
    // `base` lifts the whole rig.
    pointsOf(rigTriangles(outline, freeboard, mast, 2)).forEach((point, i) =>
      near(point, [rig[i][0], rig[i][1], rig[i][2] + 2], 1e-9, `${name}, lifted`))
  }
})

test('at every heading a lateen yard touches its mast on the starboard side and stays inside the hull, above the gunwale and the rudders', () => {
  for (let degrees = 0; degrees < 360; degrees += 15) {
    const [ux, uy] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)]
    const outline = hullOutline({ centre: [30, -20], u: [ux, uy], halfLength: 7.5, halfWidth: 2.5, fullBow: true })
    const rig = pointsOf(rigTriangles(outline, 1.3, 10.5))
    const along = ([x, y]) => (x - 30) * ux + (y + 20) * uy
    const starboard = ([x, y]) => (x - 30) * uy - (y + 20) * ux
    const [mast, yard] = [rig.slice(0, sparPoints), rig.slice(sparPoints)]
    const gap = Math.min(...yard.map(starboard)) - Math.max(...mast.map(starboard))
    assert.ok(gap <= 1e-9 && gap > -0.06, `${degrees}°: ${gap} m between yard and mast`)
    // The hull keeps its full half-beam of 2.5 m from 3 m aft of its middle to 3.75 m forward, and narrows evenly to its ends.
    const halfBeam = at => 2.5 * Math.min(1, (7.5 - at) / 3.75, (7.5 + at) / 4.5)
    assert.ok(yard.every(point => Math.abs(starboard(point)) < halfBeam(along(point))), `${degrees}°`)
    assert.ok(Math.min(...yard.map(([, , z]) => z)) > 1.3 + 2, `${degrees}°`)
    // The peak passes over the rudders, well clear: the yard is one straight spar, so its height at each rudder is known.
    const [fore, aft] = endsOf(yard)
    for (const point of pointsOf(steeringTriangles(outline, 1.3))) {
      const share = (along(point) - along(fore)) / (along(aft) - along(fore))
      assert.ok(fore[2] + (aft[2] - fore[2]) * share > point[2] + 5, `${degrees}°: above the rudders`)
    }
  }
})

test('in every edition the ships are fuller at the bow, and the boats keep their finer one', () => {
  for (const edition of editions) {
    const craft = generated(edition).features.filter(({ properties }) => ['boat', 'ship'].includes(properties.kind))
    assert.deepEqual([...new Set(craft.map(({ properties }) => properties.kind))].sort(), ['boat', 'ship'], edition)
    for (const { geometry, properties: { id, kind, length } } of craft) {
      const [lng, lat] = geometry.coordinates[0][0]
      const outline = geometry.coordinates[0].slice(0, -1)
        .map(([x, y]) => [(x - lng) * 111320 * Math.cos(lat * Math.PI / 180), (y - lat) * 111320])
      const [bow, , , stern] = outline
      const keel = [bow[0] - stern[0], bow[1] - stern[1]]
      const span = Math.hypot(...keel)
      // Metres forward of the middle.
      const along = ([x, y]) => ((x - stern[0]) * keel[0] + (y - stern[1]) * keel[1]) / span - span / 2
      const [fore, aft] = kind === 'ship' ? [0.5, -0.4] : [0.4, -0.5]
      for (const [corner, share] of [[1, fore], [5, fore], [2, aft], [4, aft]]) {
        assert.ok(Math.abs(along(outline[corner]) - share * length / 2) < 0.05, `${edition} ${id}: corner ${corner}`)
      }
    }
  }
})

test('the 3D scene gives the ships of every edition from c. 700 to c. 1160 a lateen yard as long as the hull', () => {
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  // From one end of the yard to the other: metres along the keel, across it and up.
  const yards = { coaster: [7.778, 0, 7.778], 'merchant-ship': [10.607, 0, 10.607] }
  for (const edition of editions) {
    const collection = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8'))
    const ships = collection.features.filter(({ properties }) => properties.kind === 'ship')
    assert.deepEqual([...new Set(ships.map(({ properties }) => properties.boat))].sort(), ['coaster', 'merchant-ship'], edition)
    const group = earlyBlockRoofGroup(prepareEarlyBlocks({ ...collection, features: ships }), origin, scale)
    const { geometry } = group.children.find(({ material }) => material.name.startsWith('early-block-craft-'))
    const { ids, faces } = geometry.userData.faceRecords
    const positions = geometry.getAttribute('position').array
    for (const { properties: { id, boat } } of ships) {
      const drawn = pointsOf([...faces].flatMap((face, i) => ids[face] === id ? [...positions.slice(i * 9, i * 9 + 9)] : []))
      // The hull is 28 triangles; corner i of its gunwale is point 12i + 5, the bow first and the stern fourth.
      assert.equal(drawn.length, 28 * 3 + 60 + 2 * sparPoints, id)
      const [bow, stern] = [drawn[5], drawn[41]]
      const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
      const [ux, uy] = [(bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length]
      const [from, to] = endsOf(drawn.slice(-sparPoints))
      const [dx, dy, rise] = to.map((value, axis) => value - from[axis])
      const [along, across] = [dx * ux + dy * uy, dy * ux - dx * uy]
      near([Math.abs(along), Math.abs(across), Math.abs(rise)], yards[boat], 0.05, id)
      assert.ok(along * rise < 0, `${id}: the yard rises aft`)
    }
  }
})

// Metres, the same in every edition. These come from the evidence, not from the packet the records are built from.
const sizes = {
  coaster: { length: 11, beam: 3.6, height: 1, mast: 8 },
  'merchant-ship': { length: 15, beam: 5, height: 1.3, mast: 10.5 },
}
const generated = edition => JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8'))
const shipsOf = collection => collection.features.filter(({ properties }) => properties.kind === 'ship')
const sized = (length, beam, locale) => {
  const n = new Intl.NumberFormat(locale).format
  return new RegExp(`(?<![\\d.,])${n(length)}\\s*×\\s*${n(beam)}\\s*m`.replaceAll('.', '\\.'))
}

for (const edition of editions) {
  test(`the ${edition} ship cards give each hull’s size, its mast, rig and rudders, and the evidence for them in both languages`, () => {
    const collection = generated(edition)
    prepareEarlyBlocks(collection)
    const ships = shipsOf(collection)
    for (const [boat, size] of Object.entries(sizes)) {
      const ship = ships.find(({ properties }) => properties.boat === boat)?.properties
      assert.ok(ship, `${edition} has a ${boat}`)
      const { length, beam, height, mast } = ship
      assert.deepEqual({ length, beam, height, mast }, size, ship.id)
      const words = {
        en: { name: boat === 'coaster' ? /coaster/i : /merchant/i, mast: /\bmast\b/, across: /across/, raked: /lateen/, yard: /yard[^.]*as long as the hull[^.]*\(C/, level: /level across/,
          rudders: /two quarter rudders[^.]*Byzantine[^.]*\(C\)[^.]*size and position[^.]*\(D\)/ },
        it: { name: boat === 'coaster' ? /cabotaggio/i : /mercantile/i, mast: /albero/, across: /traverso/, raked: /antenna/, yard: /antenna[^.]*lunga quanto lo scafo[^.]*\(C/, level: /orizzontale/,
          rudders: /due timoni laterali[^.]*bizantine[^.]*\(C\)[^.]*dimensioni e la posizione[^.]*\(D\)/ },
      }
      for (const [locale, word] of Object.entries(words)) {
        const label = `${ship.id}, ${locale}`
        const n = new Intl.NumberFormat(locale).format
        const card = earlyBlockCard(ship.id, timeline(locale).find(({ id }) => id === edition), locale)
        const description = [...card.matchAll(/<p>([^<]*)<\/p>/g)].map(([, text]) => text).find(text => text.includes('×')) ?? ''
        assert.match(description, sized(size.length, size.beam, locale), label)
        assert.match(description, word.name, label)
        assert.match(description, word.mast, label)
        assert.ok(description.includes(`${n(size.mast)} m`), `${label}: the mast’s height`)
        assert.match(description, word.raked, label)
        assert.doesNotMatch(description, word.across, label)
        assert.match(description, word.rudders, label)

        // Each attribute's grade and reasoning, in the reader's order.
        const evidence = Object.fromEntries([...card.matchAll(/<dd><b>([^<]*)<\/b>([^<]*)<\/dd>/g)]
          .map(([, grade, text], i) => [evidenceAttributes[i], { grade, text }]))
        assert.equal(evidence.footprint.grade, 'C', label)
        assert.equal(evidence.height.grade, 'D', label)
        // The reasoning, shared by the dates, gives both hulls, the merchant ship's one beam and their wrecks, then the lateen and its yard's length.
        assert.match(evidence.footprint.text, sized(11, 3.6, locale), label)
        assert.match(evidence.footprint.text, /(?<![\d.,])5\s*m(?!\p{L})/u, `${label}: 5 m`)
        assert.doesNotMatch(evidence.footprint.text, /4[.,]4\s*m/, `${label}: no narrower merchant ship`)
        for (const wreck of [/Yenikapı/, /Serçe Limanı/]) assert.match(evidence.footprint.text, wreck, label)
        assert.match(evidence.height.text, word.yard, label)
        assert.doesNotMatch(evidence.height.text, word.level, label)
        // The wrecks of Yenikapı, the sail plan of Serçe Limanı and the length of late-antique lateen yards.
        for (const doi of ['10.1111/1095-9270.12083', '10.3390/jmse12060937', '10.1111/j.1095-9270.2008.00213.x']) assert.ok(card.includes(`https://doi.org/${doi}`), `${label}: ${doi}`)
      }
    }
  })

  test(`the ${edition} ships are drawn in 3D at the length, beam and mast height of their type`, () => {
    const collection = generated(edition)
    const ships = shipsOf(collection)
    assert.deepEqual([...new Set(ships.map(({ properties }) => properties.boat))].sort(), Object.keys(sizes).sort())
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const group = earlyBlockRoofGroup(prepareEarlyBlocks({ ...collection, features: ships }), origin, origin.meterInMercatorCoordinateUnits())
    const { geometry } = group.children.find(({ material }) => material.name.startsWith('early-block-craft-'))
    const { ids, faces } = geometry.userData.faceRecords
    const positions = geometry.getAttribute('position').array
    for (const { properties: { id, boat } } of ships) {
      const drawn = pointsOf([...faces].flatMap((face, i) => ids[face] === id ? [...positions.slice(i * 9, i * 9 + 9)] : []))
      // Corner i of the gunwale is point 12i + 5: the bow is 0 and the stern 3, and 1 and 5 face each other at the full beam.
      const [bow, port, , stern, , starboard] = Array.from({ length: 6 }, (_, i) => drawn[12 * i + 5])
      const hull = drawn.slice(0, -2 * sparPoints)
      const mast = drawn.slice(-2 * sparPoints, -sparPoints)
      const across = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
      const waterline = Math.min(...hull.map(([, , z]) => z))
      const size = sizes[boat]
      // The coordinates' seven decimals and the map's scale at Torcello move a hull by up to a few centimetres.
      near([across(bow, stern), across(port, starboard), bow[2] - waterline, Math.max(...mast.map(([, , z]) => z)) - waterline],
        [size.length, size.beam, size.height, size.mast], 0.05, `${id}: length, beam, freeboard and mast`)
    }
  })
}
