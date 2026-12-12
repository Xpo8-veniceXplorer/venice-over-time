import assert from 'node:assert/strict'
import test from 'node:test'
import { editions } from '../src/catalog.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { reconstructionNotes } from '../src/reconstruction-notes.js'
import { featureCard } from '../src/review-reader.js'

const plate62 = 'https://archive.org/details/gri_33125008240109/page/n130/mode/1up'
const plate63 = 'https://www.metmuseum.org/art/collection/search/397540'
const paolettiPage = 'https://archive.org/download/ilfioredivenezia02paol_0/page/n276.jpg'
const photochrom = 'https://www.loc.gov/pictures/item/2001701052/'
const outerWay = 'https://www.openstreetmap.org/way/555838876'
const outerPhoto = 'https://commons.wikimedia.org/wiki/File:Arsenale_4154.JPG'
const innerPhoto = 'https://commons.wikimedia.org/wiki/File:Arsenale_IMG_4157.JPG'

const records = [
  ['1500', 'arsenale-early-gateway', [1500, 1500], 'period-depiction',
    [/twin water-gate towers.*Rigging.*omits both crossings/, /due torri della porta d’acqua.*sartiame.*omette entrambi i ponti/],
    ['https://www.clevelandart.org/art/1949.565']],
  ['c1600', 'arsenale-crossings-c1600', [1600, 1600], 'record-needed',
    [/No dated plan or view of about 1600.*Scolari.*1603–1655.*omits both crossings/, /1600.*Scolari.*1603–1655.*omette entrambi/],
    ['https://www.rijksmuseum.nl/en/collection/object/Plattegrond-van-Venetie--dd80e1521e14c3b3480a11d587384621']],
  ['c1729', 'arsenale-outer-timber', [1703, 1733], 'period-depiction',
    [/1703 plate 62.*1730–33.*timber.*bracing.*water gate.*omits an inner crossing.*Plate 63/, /tavola 62.*1703.*1730–33.*legno.*controventature.*porta d’acqua.*omette il ponte interno.*tavola 63/],
    [plate62, 'https://commons.wikimedia.org/wiki/File:Giovanni_Antonio_Canal,_il_Canaletto_-_The_Arsenal_-_the_Water_Entrance_-_WGA03979.jpg',
      'https://commons.wikimedia.org/wiki/File:View_of_the_entrance_to_the_Arsenal_by_Canaletto,_1732.jpg', plate63]],
  ['1846', 'arsenale-crossings-unresolved', [1846, 1846], 'record-needed',
    [/1846.*both water-gate crossings unresolved.*omits them.*1839.*land portal/, /1846.*incerti entrambi.*li omette.*1839.*portale di terra/],
    ['https://ark.digitalcommonwealth.org/ark:/50959/ht2509636', paolettiPage]],
  ['c1863', 'arsenale-inner-iron-ponti', [1860, 1870], 'period-depiction',
    [/1860–70.*open water.*iron span.*c\. 1863.*inner crossing/, /1860–70.*canale libero.*ponte ribassato in ferro.*1863.*ponte interno/],
    ['https://commons.wikimedia.org/wiki/File:Ponti,_Carlo_(ca._1823-1893)_-_Venezia_-_Portale_dell%27Arsenale.jpg']],
  ['c1886', 'arsenale-inner-iron-photochrom', [1890, 1900], 'period-depiction',
    [/by 1882.*1890–1900.*c\. 1886.*open water.*arched ironwork.*inner bridge/, /entro il 1882.*1890–1900.*1886.*canale libero.*arco.*interno in ferro/],
    [photochrom, 'https://commons.wikimedia.org/wiki/File:Naya,_Carlo_(1816-1882)_-_n._10_-_Venezia_-_Arsenale.jpg']],
  ['1913', 'arsenale-outer-iron-publication', [1919, 1919], 'record-needed',
    [/1913 model carries forward the inner iron crossing.*published in 1919.*exposure and installation dates are unknown.*omits the outer crossing/, /1913 mantiene il ponte interno in ferro.*pubblicata nel 1919.*scatto e quella di posa restano ignote.*omette il ponte esterno/],
    ['https://archive.org/details/italyfromdanteto1919cott/page/n407/mode/1up', photochrom, 'https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg']],
  ['1997', 'arsenale-both-crossings-aerial', [1996, 1996], 'period-depiction',
    [/August 1996.*128130w.*extent.*1997 model approximates.*modern photographs/, /agosto 1996.*128130w.*estensione.*1997 ne approssima.*fotografie recenti/],
    ['https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities', outerPhoto, innerPhoto]],
  ['today', 'arsenale-standing-crossings', [2026, 2026], 'contemporary-record',
    [/Ponte de l’Arsenal.*Ponte del Piazzale del Porto.*Miozzi in the 1930s.*installation date is unknown/, /ponte de l’Arsenal.*ponte del Piazzale del Porto.*Miozzi negli anni Trenta.*data di posa.*resta ignota/],
    [outerWay, 'https://www.openstreetmap.org/way/555839483', outerPhoto, innerPhoto,
      'https://commons.wikimedia.org/wiki/File:Venice_servitiu_91.jpg', 'https://www.conoscerevenezia.it/?p=36411']],
]

test('Arsenale notes and dated review records cite the crossing evidence for each legacy edition', () => {
  assert.deepEqual(records.map(([eraId]) => eraId), evidenceEditionIds)
  for (const [eraId, eventId, dates, status, patterns, urls] of records) {
    const evidence = featureEvidence(eraId, 'arsenale')
    const event = evidence.events.find(({ id }) => id === eventId)
    assert.ok(event, eraId)
    assert.deepEqual([event.earliest, event.latest], dates, eraId)
    assert.equal(event.status, status, eraId)
    assert.deepEqual(event.sourceIds.map(id => evidenceSources[id].url), urls, eraId)
    for (const sourceId of event.sourceIds) {
      assert.ok(evidence.attributes.date.sourceIds.includes(sourceId), sourceId)
    }
    for (const [index, locale] of ['en', 'it'].entries()) {
      const note = reconstructionNotes(eraId, 'arsenale', locale)
      assert.equal(note.url, urls[0], eraId)
      assert.equal(note.place, event.note[locale], eraId)
      assert.match(note.place, patterns[index], eraId)
      const card = featureCard(eraId, 'arsenale', locale)
      assert.ok(card.includes(event.title[locale]), eraId)
      for (const url of urls) assert.ok(card.includes(url.replaceAll('&', '&amp;')), url)
      if (eraId === '1846') assert.ok(card.includes('>Ermolao Paoletti · Il Fiore di Venezia, vol. II (1839), p. 193</a>'), locale)
    }
  }
})

test('Arsenale bridge records preserve gate chronology and attribute sources', () => {
  const dates = featureEvidence('1500', 'arsenale').events.map(({ earliest }) => earliest)
  assert.deepEqual(dates, dates.toSorted((a, b) => a - b))
  for (const eraId of evidenceEditionIds) {
    const evidence = featureEvidence(eraId, 'arsenale')
    const monuments = evidence.events.find(({ id }) => id === 'arsenale-later-monuments')
    assert.deepEqual([monuments.earliest, monuments.latest], [1571, 1688])
    assert.deepEqual(monuments.sourceIds, ['arsenale-gates', 'arsenale-lions'])
    assert.deepEqual(evidence.attributes.roof.sourceIds,
      eraId === '1500' ? ['1500', 'arsenale-gates'] : ['arsenale-gates'])
    const appearanceSources = {
      c1729: ['arsenale-canaletto'],
      '1913': ['arsenale-gates', 'arsenale-ponti', 'arsenale-naya', 'arsenale-cotterill'],
    }
    assert.deepEqual(evidence.attributes.appearance.sourceIds, appearanceSources[eraId] ?? evidence.attributes.roof.sourceIds)
  }
})

test('early editions use their own context for Arsenale', () => {
  for (const locale of ['en', 'it']) {
    for (const era of editions(locale).filter(({ mode }) => mode === 'early')) {
      assert.equal(featureEvidence(era.id, 'arsenale'), undefined)
      const note = reconstructionNotes(era.id, 'arsenale', locale)
      assert.equal(note.place, locale === 'it' ? era.depictionIt : era.depiction)
      assert.equal(note.url, era.url)
    }
  }
})

test('the 1913 clock note dates its photographs and retains the gate-wide limits', () => {
  const { grade, note } = featureEvidence('1913', 'arsenale').attributes.appearance
  assert.equal(grade, 'C')
  assert.match(note.en, /1860–70.*by 1882.*Brogi.*1919/)
  assert.match(note.it, /1860–70 circa.*entro il 1882.*Brogi.*1919/)
  assert.match(note.en, /installation date remain unknown.*tower heights/s)
  assert.match(note.it, /installazione dell’orologio.*altezze delle torri/s)
})
