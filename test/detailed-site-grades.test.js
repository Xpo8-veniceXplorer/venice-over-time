import assert from 'node:assert/strict'
import test from 'node:test'
import { detailedSiteIds, evidenceAttributes, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { earlyEditionIds, earlyEditions } from '../src/early-editions.js'
import { earlyPiazzaId } from '../src/early-piazza.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { rooflessEarly } from '../src/early-roof-forms.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { appearanceFieldsFor, appearanceFor } from '../src/period-materials.js'
import { churchReadings } from '../src/state.js'

// Owner rule (27 Nov): in a detailed site, grade D is allowed only for the height and roof
// of a feature dated before 900, because no excavation preserves them. See the plan's
// accuracy standard in docs/citywide-3d-delivery-plan.md.
const before900 = new Set(earlyEditions('en').filter(({ year }) => year < 900).map(({ id }) => id))

// The plan's three early detailed sites and their editions. c. 1000 joins the checks below once the app registers it;
// until then the test of c. 1000 at the end reads its sites directly.
const earlySites = { altinum: ['421', 'c540'], torcello: earlyEditionIds, 'ducal-centre': ['c840', 'c1000', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346'] }

// Early features that carry a city detailed site before 1500. Accademia, the Salute and the
// Redentore are absent in every early edition.
const cityFeatures = {
  'ponte-di-rialto': ({ id }) => id === 'medieval-rialto-boats' || id.startsWith('medieval-rialto-timber-'),
  'campanile-di-san-marco': ({ id }) => id === 'ducal-campanile' || id === 'ducal-campanile-base',
  'san-stae': ({ id }) => id === 'medieval-san-stae',
  'ponte-delle-guglie': ({ id }) => id === 'medieval-guglie-timber',
  arsenale: ({ site }) => site === 'medieval-arsenale',
}

// Grade D attributes that other agents are fixing. Remove an entry when its grade changes.
/** @type {{ owner: string, reason: string, keys: string[] }[]} */
const pending = []

// Grade N marks an attribute the feature does not have. A label draws no form, the Piazza
// paving patch is a material sample whose edges claim no extent, and open ground, water,
// paving and roofless structures have no roof.
const openBridges = new Set(['ponte-dell-accademia', 'ponte-delle-guglie'])
const roofless = new Set(['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-amphitheatre',
  'altinum-canal-alignment', 'altinum-campo-rialto-late', 'torcello-late-roman-occupation', 'torcello-port-bank',
  'torcello-port-bank-evidence'])
function notApplicable({ id, era, kind, attribute }) {
  const base = attribute.split('.')[0]
  if (kind === 'locator') return !['position', 'date'].includes(base)
  if (base === 'roof') return ['land', 'water', 'marsh', 'surface', 'bridge'].includes(kind) || roofless.has(id) ||
    rooflessEarly(era, id)
  if (base === 'height') return ['land', 'surface', 'water'].includes(kind)
  return base === 'footprint' && id === earlyPiazzaId
}

const allowsD = ({ era, attribute }) => before900.has(era) && ['height', 'roof'].includes(attribute.split('.')[0])
const violations = rows => rows.filter(row => row.grade === 'D' && !allowsD(row)).map(row => row.key)

function earlyFeatures(era) {
  const features = new Map()
  for (const reading of churchReadings) {
    for (const { properties } of earlySiteFeatures(era, reading).features) features.set(properties.id, properties)
  }
  return [...features.values()]
}

function sitesOf(era, properties) {
  return [
    ...Object.entries(earlySites).filter(([site, eras]) => properties.site === site && eras.includes(era)).map(([site]) => site),
    ...Object.entries(cityFeatures).filter(([, member]) => member(properties)).map(([site]) => site),
  ]
}

// Every attribute grade of every feature in the eight city and three early detailed sites.
// Appearance fields such as wall or colour count as appearance. The roof covering counts as roof.
function gradeRows() {
  const rows = []
  const add = (sites, era, id, attribute, grade, kind = undefined) =>
    rows.push({ sites, era, id, kind, attribute, grade, key: `${era}/${id}/${attribute}` })
  const addFields = (sites, era, id, kind = undefined) => {
    const appearance = appearanceFor(era, id)
    for (const field of appearanceFieldsFor(era, id)) {
      add(sites, era, id, field === 'roof' ? 'roof.material' : 'appearance.' + field, appearance[field].grade, kind)
    }
  }
  for (const era of evidenceEditionIds) {
    for (const id of detailedSiteIds) {
      const { attributes, state } = featureEvidence(era, id)
      // A bridge without shops has an open deck, and before it opens the site is open water.
      const kind = state === 'absent' ? 'water' : openBridges.has(id) ? 'bridge' : undefined
      for (const attribute of evidenceAttributes) add([id], era, id, attribute, attributes[attribute].grade, kind)
      addFields([id], era, id)
    }
  }
  for (const era of earlyEditionIds) {
    for (const properties of earlyFeatures(era)) {
      const sites = sitesOf(era, properties)
      if (!sites.length) continue
      const { id, kind } = properties
      for (const attribute of evidenceAttributes) add(sites, era, id, attribute, properties.grades[attribute], kind)
      addFields(sites, era, id, kind)
      for (const [key, grade] of Object.entries(properties)) {
        const field = key.match(/^(.+)_grade$/)?.[1]
        if (field && !evidenceAttributes.includes(field)) add(sites, era, id, 'appearance.' + field, grade, kind)
      }
    }
  }
  return rows
}

test('the rule allows grade D only for height and roof before 900, and N only where an attribute does not apply', () => {
  assert.deepEqual([...before900], ['421', 'c540', 'c700', 'c840'])
  const row = (era, attribute) => ({ era, attribute, grade: 'D', key: `${era}/${attribute}` })
  assert.deepEqual(violations([
    row('421', 'height'), row('c840', 'roof'), row('c840', 'roof.material'),
    row('c840', 'appearance'), row('c840', 'appearance.colour'), row('c700', 'footprint'), row('c540', 'date'),
    row('c1200', 'height'), row('c1346', 'roof'), row('c1346', 'roof.material'), row('1500', 'height'),
  ]), ['c840/appearance', 'c840/appearance.colour', 'c700/footprint', 'c540/date',
    'c1200/height', 'c1346/roof', 'c1346/roof.material', '1500/height'])
  assert.ok(notApplicable({ id: 'medieval-san-stae', kind: 'locator', attribute: 'footprint' }))
  assert.ok(!notApplicable({ id: 'medieval-san-stae', kind: 'locator', attribute: 'date' }))
  assert.ok(!notApplicable({ id: 'ducal-castrum', kind: 'building', attribute: 'footprint' }))
  assert.ok(!notApplicable({ id: 'ducal-castrum', kind: 'building', attribute: 'roof' }))
  const rows = gradeRows()
  const clean = rows.find(({ key, grade }) => key === 'c1346/ducal-basilica/appearance' && grade === 'C')
  assert.ok(clean)
  assert.deepEqual(violations([{ ...clean, grade: 'D' }]), [clean.key])
})

test('the eleven detailed sites have grades in all twenty editions', () => {
  assert.equal(detailedSiteIds.length, 8)
  assert.equal(new Set([...evidenceEditionIds, ...earlyEditionIds]).size, 20)
  const rows = gradeRows()
  const covered = new Set(rows.flatMap(({ sites, era }) => sites.map(site => `${site}/${era}`)))
  for (const era of evidenceEditionIds) for (const site of detailedSiteIds) assert.ok(covered.has(`${site}/${era}`), `${site}/${era}`)
  for (const [site, eras] of Object.entries(earlySites)) {
    for (const era of eras.filter(id => earlyEditionIds.includes(id))) assert.ok(covered.has(`${site}/${era}`), `${site}/${era}`)
  }
  for (const pair of ['ponte-di-rialto/c1200', 'ponte-di-rialto/c1346', 'campanile-di-san-marco/c1200', 'campanile-di-san-marco/c1346',
    'san-stae/c1346', 'ponte-delle-guglie/c1346', 'arsenale/c1200', 'arsenale/c1346']) assert.ok(covered.has(pair), pair)
  for (const row of rows) {
    assert.match(row.grade, /^[ABCDN]$/, row.key)
    if (row.grade === 'N') assert.ok(notApplicable(row), `${row.key} is graded N but the attribute applies`)
  }
})

test('no detailed site carries grade D outside height and roof before 900', () => {
  const found = violations(gradeRows())
  const listed = pending.flatMap(({ keys }) => keys)
  assert.equal(new Set(listed).size, listed.length)
  for (const { owner, reason } of pending) assert.ok(['L2', 'unassigned'].includes(owner) && reason)
  assert.deepEqual(found.filter(key => !listed.includes(key)), [],
    'Grade D in a detailed site is allowed only for height and roof before 900')
  assert.deepEqual(listed.filter(key => !found.includes(key)), [],
    'These pending entries are no longer grade D. Remove them from test/detailed-site-grades.test.js')
})

test('San Stae in c. 1346 is a label without a drawn form in either language', () => {
  const [{ properties }] = earlySiteFeatures('c1346').features.filter(({ properties }) => properties.id === 'medieval-san-stae')
  assert.equal(properties.kind, 'locator')
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' })
  for (const [locale, label] of [['en', /marks the site with a label and draws no building/], ['it', /segnala il sito con un’etichetta e non disegna alcun edificio/]]) {
    assert.match(earlyFeatureCard('medieval-san-stae', 'c1346', undefined, locale), label)
  }
})

test('at c. 1000 the ducal centre and Torcello mark sites without height, and take no grade D', () => {
  const era = 'c1000'
  const seen = new Set()
  for (const reading of churchReadings) {
    for (const { properties } of earlySiteFeatures(era, reading).features) {
      const sites = [...Object.keys(earlySites).filter(site => properties.site === site),
        ...Object.entries(cityFeatures).filter(([, member]) => member(properties)).map(([site]) => site)]
      if (!sites.length) continue
      seen.add(properties.site)
      const { id, kind, grades, height } = properties
      // Only the position of the baptistery is known. The other sites have plans on the ground.
      assert.deepEqual([kind, height], [id === 'torcello-baptistery' ? 'locator' : 'surface', 0], id)
      for (const attribute of evidenceAttributes) {
        const grade = grades[attribute]
        assert.match(grade, /^[ABCN]$/, `${era}/${id}/${attribute}`)
        if (grade === 'N') assert.ok(notApplicable({ id, era, kind, attribute }), `${era}/${id}/${attribute}`)
        assert.equal(properties[attribute + '_grade'], grade, id)
      }
      assert.deepEqual([grades.height, grades.roof], ['N', 'N'], id)
    }
  }
  assert.deepEqual([...seen].sort(), ['ducal-centre', 'torcello'])
  const ids = earlySiteFeatures(era, 'dorigo').features.filter(({ properties }) => properties.site === 'ducal-centre').map(({ properties }) => properties.id)
  assert.deepEqual(ids.sort(), ['ducal-campanile-base', 'ducal-castrum', 'ducal-castrum-hall', 'ducal-castrum-towers', 'ducal-first-dorigo',
    'ducal-first-dorigo-atrium'])
})
