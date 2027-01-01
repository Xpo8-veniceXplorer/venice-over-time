import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { torcelloInscription } from '../src/state.js'

const church = 'torcello-cathedral-first'

test('c. 540 locates occupation west of the later basilica without assigning a building plan', () => {
  const id = 'torcello-west-occupation'
  const { geometry, properties } = earlySiteFeatures('c540', undefined, '').features.find(f => f.properties.id === id)
  assert.deepEqual(properties.eras, ['c540'])
  assert.deepEqual(geometry, { type: 'Point', coordinates: [12.418953, 45.498454] })
  assert.equal(properties.kind, 'locator')
  assert.equal(properties.height, 0)
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' })
  assert.deepEqual(properties.sourceIds, ['torcello-gelichi-2017', 'osm-torcello-baptistery', 'torcello-house-reinterpretation-2014'])
  assert.match(properties.note.en, /De Min.*west and north.*later fifth to the late seventh.*approximate location.*Calaon.*reused-brick/)
  assert.match(properties.note.it, /De Min.*ovest e a nord.*seconda metà del V alla fine del VII.*approssimativamente.*Calaon.*laterizi di reimpiego/)
})

test('the first church at Torcello has an inferred footprint and placeholder elevation only', () => {
  for (const era of ['c700', 'c840']) {
    const { grades } = earlySiteRecord(church, era).properties
    assert.equal(grades.footprint, 'C', era)
    assert.equal(grades.position, 'C', era)
    assert.deepEqual([grades.height, grades.roof], ['D', 'D'], era)
    // The stored note describes the footprint in every inventory. The card's selectable notes replace it.
    const stored = earlySiteRecord(church, era).properties.note
    assert.match(stored.en, /inside the later cathedral, on its axis \(C\).*could not be consulted online/)
    assert.match(stored.it, /interno alla cattedrale successiva e allineato al suo asse \(C\).*consultare online/)
    for (const [locale, footprint] of [
      ['en', /either one nave or three aisles.*axis of the later cathedral.*31 × 17 m[^.]*\(C\)/],
      ['it', /navata unica o a tre navate.*asse con la cattedrale successiva.*31 × 17 m[^.]*\(C\)/],
    ]) {
      for (const reading of Object.keys(torcelloInscription.readings))
        assert.match(earlyFeatureCard(church, era, undefined, locale, '', reading), footprint, `${era}/${reading}/${locale}`)
    }
  }
})

test('Torcello marks the baptistery site without projecting the modern pond onto its walls', () => {
  for (const era of ['c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    const found = earlySiteFeatures(era).features.filter(f => f.properties.id.startsWith('torcello-baptistery'))
    assert.equal(found.length, era === 'c540' ? 0 : 1, era)
    if (era === 'c540') continue
    const [{ properties, geometry }] = found
    assert.equal(geometry.type, 'Point', era)
    assert.equal(properties.kind, 'locator', era)
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' })
    if (['c700', 'c840'].includes(era)) {
      assert.match(properties.note.en, /700.*tentative.*840.*pond.*original walls/)
      assert.match(properties.note.it, /700.*ipotetica.*840.*specchio d’acqua.*muri originari/)
    }
  }
})

test('every Torcello reading names the competing dates, their basis and the sources not read', () => {
  const evidence = {
    en: [
      ['Calaon', /Calaon[^.]*church[^.]*baptistery[^.]*late seventh or early eighth century[^.]*after 639/],
      ['Housley', /Housley[^.]*baptistery[^.]*end of the seventh century[^.]*coins and window glass[^.]*639 for the cathedral/],
      ['Gorini on the church and baptistery', /Gorini[^.]*639 for the church\.[^.]*baptistery[^.]*end of the seventh century[^.]*building type/],
      ['Gorini on the mosaic floor', /Gorini[^.]*mosaic floor[^.]*Deusdedit II \(864–867\)[^.]*style/],
      ['tentative c. 700 presence', /floor and baptistery[^.]*absent around 700/],
      ['access', /excavation plans[^.]*Venturi’s thesis[^.]*not been read/],
    ],
    it: [
      ['Calaon', /Calaon[^.]*chiesa[^.]*battistero[^.]*fine del VII e l’inizio dell’VIII secolo[^.]*dopo il 639/],
      ['Housley', /Housley[^.]*battistero[^.]*fine del VII secolo[^.]*monete e vetri da finestra[^.]*639 per la cattedrale/],
      ['Gorini on the church and baptistery', /Gorini[^.]*639 per la chiesa\.[^.]*battistero[^.]*fine del VII secolo[^.]*tipologia edilizia/],
      ['Gorini on the mosaic floor', /Gorini[^.]*pavimento a mosaico[^.]*Deusdedit II \(864–867\)[^.]*stile/],
      ['tentative c. 700 presence', /700 il pavimento e il battistero[^.]*mancare/],
      ['access', /piante di scavo[^.]*tesi di Venturi[^.]*non sono state lette/],
    ],
  }
  for (const era of ['c700', 'c840']) {
    for (const reading of Object.keys(torcelloInscription.readings)) {
      const { properties, sources } = earlySiteRecord(church, era, undefined, undefined, reading)
      assert.equal(properties.grades.date, 'C', `${era}/${reading}`)
      for (const [locale, claims] of Object.entries(evidence)) {
        const card = earlyFeatureCard(church, era, undefined, locale, '', reading)
        for (const [name, claim] of claims) assert.match(card, claim, `${era}/${reading}/${locale}: ${name}`)
        for (const id of ['torcello-scavata-church-sequence', 'torcello-housley-baptistery', 'torcello-gorini-phases', 'torcello-fabric-2020']) {
          assert.ok(properties.sourceIds.includes(id), `${era}/${reading}: ${id}`)
          assert.ok(card.includes(`href="${sources[id].url}"`), `${era}/${reading}/${locale}: ${id}`)
        }
      }
    }
    const { properties, sources } = earlySiteRecord('torcello-baptistery-first', era)
    assert.ok(properties.sourceIds.includes('housley-2004'))
    assert.equal(sources['housley-2004'].url, torcelloInscription.sources['torcello-housley-baptistery'].url)
    assert.match(properties.note.en, /Housley[^.]*end of the seventh century[^.]*coins and window glass/)
    assert.match(properties.note.it, /Housley[^.]*fine del VII secolo[^.]*monete e vetri da finestra/)
  }
})

test('the 2020 wall study stays provisional beside Gorini’s phases in the stored cathedral records', () => {
  for (const [id, era, en, it] of [
    [church, 'c700', /Gorini keeps 639.*2020 study[^.]*apse[^.]*seventh century/, /Gorini mantiene il 639.*2020[^.]*VII secolo[^.]*abside/],
    [church, 'c1000', /largely from its style.*2020 study[^.]*twice the size[^.]*may be too small/, /in base allo stile.*2020[^.]*doppio[^.]*potrebbe essere troppo piccolo/],
    ['torcello-cathedral-orseolo', 'c1200', /Gorini[^.]*from the foundations.*2020 study[^.]*ninth century.*radiocarbon dates were still awaited/, /Gorini[^.]*dalle fondamenta.*2020[^.]*IX secolo.*radiocarbonio erano ancora attese/],
  ]) {
    const { properties, sources } = earlySiteRecord(id, era)
    assert.match(properties.note.en, en, `${id}/${era}`)
    assert.match(properties.note.it, it, `${id}/${era}`)
    for (const source of ['torcello-gorini-phases', 'torcello-fabric-2020']) assert.ok(properties.sourceIds.includes(source), `${id}/${era}: ${source}`)
    assert.match(sources['torcello-fabric-2020'].rights.en, /Radiocarbon dates were still awaited/)
    assert.match(sources['torcello-fabric-2020'].rights.it, /radiocarbonio erano ancora attese/)
  }
})

test('the Torcello warehouse is later than 540 and plausible around 700, when it may already have been stripped', () => {
  const id = 'torcello-port-warehouse'
  assert.equal(earlySiteRecord(id, 'c540'), undefined)
  const { properties, sources } = earlySiteRecord(id, 'c700')
  assert.equal(properties.alternative, undefined)
  assert.ok(properties.sourceIds.includes('torcello-port-2018'))
  assert.match(properties.note.en, /wall 5119[^.]*late sixth or early seventh century[^.]*Forti[^.]*same date\..*absent from the c\. 540 edition/)
  assert.match(properties.note.it, /muro 5119[^.]*fine del VI e l’inizio del VII secolo[^.]*Forti[^.]*stessa data[^.]*\..*assente dall’edizione del 540 circa/)
  assert.match(properties.note.en, /US 5155[^.]*second half of the seventh century.*plausible around 700, though it may already have been stripped/)
  assert.match(properties.note.it, /US 5155[^.]*seconda metà del VII secolo.*plausibile intorno al 700, ma poteva essere già spogliato/)
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'D', appearance: 'C', date: 'C' })
  for (const source of ['torcello-warehouse-use-deposit', 'torcello-scavata-matrix', 'torcello-forti-sequence'])
    assert.ok(properties.sourceIds.includes(source) && sources[source].url, source)
  assert.ok(properties.sourceIds.includes('torcello-warehouse-stripping'))
  assert.match(sources['torcello-warehouse-stripping'].rights.en, /construction in the late sixth or early seventh century/)
  assert.match(sources['torcello-warehouse-stripping'].rights.it, /costruzione del muro tra la fine del VI e l’inizio del VII secolo/)
  // The Italian release gives the sixth and seventh centuries. The English version's range is not a closed one.
  const release = sources['torcello-port-2018']
  assert.equal(new URL(release.url).hostname, 'www.unive.it')
  assert.match(release.rights.en, /“tra VI e VII secolo”.*AD 500 to 600 should not be read as a closed range.*does not date the Area 5000 quay/)
  assert.match(release.rights.it, /«tra VI e VII secolo».*non va letto come un intervallo chiuso.*non data il molo dell’Area 5000/)
  const plan = readFileSync(new URL('../docs/citywide-3d-delivery-plan.md', import.meta.url), 'utf8')
  assert.doesNotMatch(plan, /late 5th-century plinth warehouse/)
  assert.match(plan, /plinth warehouse, possibly begun in the 6th century/)
})

test('the Area 5000 quay has two competing dates, so c. 540 keeps it only as an alternative and c. 700 draws it', () => {
  for (const [id, era, alternative, en, it] of [
    ['torcello-port-bank', 'c540', true,
      /date is disputed\..*2014 excavation matrix[^.]*first half of the sixth century\..*Forti[^.]*late sixth or early seventh century.*leaves the quay out.*earlier dating as an alternative/,
      /data è discussa\..*matrice di scavo del 2014[^.]*prima metà del VI secolo\..*Forti[^.]*fine del VI e l’inizio del VII secolo.*omette la banchina.*datazione più antica come alternativa/],
    ['torcello-port-bank-evidence', 'c700', false,
      /2014 excavation matrix[^.]*first half of the sixth century.*Forti[^.]*late sixth or early seventh century[^.]*\. Both place it before 700\..*plausible around 700/,
      /matrice di scavo del 2014[^.]*prima metà del VI secolo.*Forti[^.]*fine del VI e l’inizio del VII secolo[^.]*\. Entrambe lo collocano prima del 700\..*plausibile intorno al 700/],
  ]) {
    const { properties, sources } = earlySiteRecord(id, era)
    assert.match(properties.note.en, en)
    assert.match(properties.note.it, it)
    assert.equal(properties.grades.date, 'C', id)
    assert.equal(Boolean(properties.alternative), alternative, id)
    // The default scene passes an empty selection.
    assert.equal(earlySiteRecord(id, era, undefined, '') === undefined, alternative, id)
    for (const source of ['torcello-scavata-matrix', 'torcello-forti-sequence'])
      assert.ok(properties.sourceIds.includes(source) && sources[source].url, `${id}: ${source}`)
  }
})

test('the first Area 5000 timber house is an alternative to the warehouse around 700', () => {
  const id = 'torcello-canal-housing-evidence'
  const { properties } = earlySiteRecord(id, 'c700')
  assert.ok(properties.alternative)
  assert.equal(earlySiteRecord(id, 'c700', undefined, ''), undefined)
  assert.ok(earlySiteRecord(id, 'c700', undefined, properties.alternative))
  assert.match(properties.note.en, /beginning of the eighth century\. Forti[^.]*mid-eighth century.*competing readings of c\. 700\..*earlier house date as an alternative/)
  assert.match(properties.note.it, /inizio dell’VIII secolo\. [^.]*Forti[^.]*metà dell’VIII secolo.*letture alternative del 700 circa\..*datazione più antica della casa come alternativa/)
})

test('Torcello’s quay keeps one plan in both editions, the house repeats the warehouse plan, and the later complex has no placeholder grade', () => {
  const geometry = (id, era) => earlySiteFeatures(era).features.find(({ properties }) => properties.id === id).geometry
  assert.deepEqual(geometry('torcello-port-bank-evidence', 'c700'), geometry('torcello-port-bank', 'c540'))
  assert.deepEqual(geometry('torcello-canal-housing-evidence', 'c700'), geometry('torcello-port-warehouse', 'c700'))
  for (const id of ['torcello-port-bank-evidence', 'torcello-canal-housing-evidence']) {
    const { grades } = earlySiteRecord(id, 'c700').properties
    assert.deepEqual([grades.footprint, grades.date], ['C', 'C'], id)
  }
  for (const era of ['c1200', 'c1346']) {
    const { properties } = earlySiteRecord('torcello-baptistery', era)
    assert.equal(properties.kind, 'locator')
    assert.equal(geometry('torcello-baptistery', era).type, 'Point')
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' })
    for (const id of ['torcello-cathedral-orseolo', 'torcello-campanile', 'torcello-santa-fosca']) {
      const { roof } = appearanceFor(era, id)
      assert.deepEqual([roof.value, roof.grade], ['clay-roof-tile', 'C'], `${era}/${id}`)
      assert.ok(roof.sourceIds.some(key => key.endsWith('-iccd') && periodAppearanceSources[key].url), `${era}/${id}`)
    }
  }
  for (const [locale, label] of [['en', /state then is uncertain.*marks the known site with a label and draws no building/], ['it', /stato in quegli anni resta incerto.*segnala il sito con un’etichetta e non disegna alcun edificio/]]) {
    assert.match(earlyFeatureCard('torcello-baptistery', 'c1200', undefined, locale), label)
  }
})
