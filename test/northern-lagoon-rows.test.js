import assert from 'node:assert/strict'
import test from 'node:test'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyCoverageRows } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'
import { placesForEra } from '../src/catalog.js'

const eras = ['421', 'c540', 'c700', 'c840']
const ones = {
  en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  it: ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici',
    'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'],
}
function numberWord(n, locale) {
  const unit = ones[locale][n % 10]
  const word = n < 20 ? ones[locale][n]
    : locale === 'en' ? ['twenty', 'thirty'][Math.floor(n / 10) - 2] + (unit ? '-' + unit : '')
    : ['venti', 'trenta'][Math.floor(n / 10) - 2].slice(0, ['uno', 'otto'].includes(unit) ? -1 : undefined) + (unit === 'tre' ? 'tré' : unit)
  return word[0].toUpperCase() + word.slice(1)
}

test('each northern row from 421 to c. 840 states its water-sensitive cells and area from the audit', () => {
  assert.deepEqual([18, 20, 21, 34].map(n => numberWord(n, 'it')), ['Diciotto', 'Venti', 'Ventuno', 'Trentaquattro'])
  const audit = auditEarlyPolygons()
  for (const eraId of eras) {
    const terrain = audit.editions.find(edition => edition.eraId === eraId).terrain
      .filter(record => record.areaIds.includes('northern-lagoon'))
    const sensitive = terrain.filter(record => record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    const row = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === 'northern-lagoon')
    for (const locale of ['en', 'it']) {
      const text = [...row.gaps, ...(row.releaseNotes ?? [])].map(note => note[locale]).join(' ')
      const count = numberWord(sensitive.length, locale)
      const area = locale === 'it' ? km2.replace('.', ',') : km2
      const expected = eraId === '421'
        ? (locale === 'en' ? `${count} cells covering about ${area} km²` : `${count} unità, per circa ${area} km²`)
        : (locale === 'en' ? `${count} of the ${terrain.length} terrain cells, covering about ${area} km²`
          : `${count} delle ${terrain.length} unità di terreno, per circa ${area} km²`)
      assert.ok(text.includes(expected), `${eraId} ${locale}: ${expected}`)
    }
  }
})

test('northern terrain and roofless sites before 900 grade the roof not applicable', () => {
  for (const eraId of eras) {
    for (const { properties } of earlyLandscape(eraId).features) assert.equal(properties.grades.roof, 'N', properties.id)
  }
  const roofless = {
    '421': ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-amphitheatre', 'altinum-canal-alignment',
      'torcello-late-roman-occupation', 'san-francesco-north-bank-palisades'],
    c540: ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-amphitheatre', 'altinum-canal-alignment',
      'altinum-campo-rialto-late', 'torcello-port-bank', 'lio-piccolo-brick-courtyard', 'ammiana-reclamation',
      'san-francesco-north-bank-palisades-uncertain'],
    c700: ['altinum-episcopal-spoliation', 'torcello-port-bank-evidence', 'ammiana-cemetery'],
  }
  for (const [eraId, ids] of Object.entries(roofless)) {
    for (const id of ids) assert.equal(earlySiteRecord(id, eraId).properties.grades.roof, 'N', `${eraId}/${id}`)
  }
  // Buildings whose roof form is unknown keep D.
  for (const [eraId, id] of [['421', 'altinum-odeon'], ['421', 'lio-piccolo-timber-building'], ['c540', 'torcello-port-warehouse'],
    ['c700', 'torcello-canal-housing-evidence'], ['c840', 'torcello-cathedral-first']]) {
    assert.equal(earlySiteRecord(id, eraId).properties.grades.roof, 'D', `${eraId}/${id}`)
  }
})

test('the two 421 timber tints carry the appearance grade of their surface record', () => {
  for (const id of ['lio-piccolo-timber-building', 'san-francesco-north-bank-palisades']) {
    const { surface } = appearanceFor('421', id)
    assert.equal(surface.value, 'timber', id)
    assert.equal(earlySiteRecord(id, '421').properties.grades.appearance, surface.grade, id)
  }
})

test('San Francesco del Deserto dates the revetments by phase and the adjoining boat by AMS', () => {
  for (const [id, eraId] of [['san-francesco-north-bank-palisades', '421'], ['san-francesco-north-bank-palisades-uncertain', 'c540']]) {
    const { note } = earlySiteRecord(id, eraId).properties
    assert.match(note.en, /investigators date from the late fourth to the early sixth century.*1993 trench, AMS dates on the pegs of a boat.*AD 425 and 550/)
    assert.match(note.it, /scavatori datano tra la fine del IV e l’inizio del VI secolo.*saggio adiacente del 1993.*tra il 425 e il 550 d\.C\./)
    assert.doesNotMatch(`${note.en} ${note.it}`, /Radiocarbon dates support|radiocarbonio sostengono/)
  }
  for (const locale of ['en', 'it']) {
    const place = placesForEra('c540', locale).find(place => place.id === 'early-san-francesco-del-deserto')
    assert.doesNotMatch(JSON.stringify(place), /Radiocarbon dating places|datazioni al radiocarbonio collocano/)
  }
})

test('the Equilo label cites the pages that describe the fifth-century structures at Le Mure', () => {
  const place = placesForEra('421', 'en').find(place => place.id === 'early-equilo')
  assert.match(JSON.stringify(place), /pp\. 160 and 181/)
})
