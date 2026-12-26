import assert from 'node:assert/strict'
import test from 'node:test'
import histories from '../research/data/place-histories.json' with { type: 'json' }
import { allPlaces, withHistory } from '../src/catalog.js'

// The dates and readings the Cittanova, Equilo and Altino cards must keep in step with the evidence notes
// (research/notes/early/early-421-540.md and research/notes/early/pre1000/). Each check covers a fact or a source,
// not the wording, and one about a letter, tax list or inscription passes if the card stops using it.
const card = id => withHistory(allPlaces.find(place => place.id === id).observations, histories[id])
const entryAt = (id, year) => {
  const entry = card(id).find(item => item.year === year)
  assert.ok(entry, `${id} ${year}`)
  return entry
}
const cites = (entry, url) => [entry.url, ...(entry.citations ?? []).map(cite => cite.url)].some(cited => cited.startsWith(url))
const inBoth = check => ['en', 'it'].forEach(check)

const gregory = 'https://archive.org/details/gregoriiipapaer00churgoog'
const cianciosi = 'https://www.hippocampus.si/ISSN/2350-5443/1-2021/'
const salvatori = 'https://locusglobus.it/documenti/venezia-origini/Sandro-Salvadori-Civitas-Nova-Eracliana'

test('the Cittanova card quotes Gregory’s letter of 599 as “Novas” and gives the Istrian reading', () => {
  for (const entry of card('early-cittanova')) inBoth(locale => {
    const where = `${entry.year} ${locale}`
    const text = `${entry.title[locale]} ${entry.text[locale]}`
    // Schulz’s wording is not in the edition he cites.
    assert.doesNotMatch(text, /(castello quod|castle called|castello detto) Civitas Nova/, where)
    if (!/Gregor(y|io)/.test(text)) return
    assert.match(text, /Novas/, where)
    assert.match(text, /Istria/, where)
    assert.ok(cites(entry, gregory), `${where} cites the edition`)
    assert.equal(entry.grade, 'C', `${where} rests on an inferred identification`)
  })
})

test('the Cittanova card labels the dates its sources dispute', () => {
  inBoth(locale => {
    // The chroniclers Schulz follows give the 640s, Castagnetti 667.
    const move = entryAt('early-cittanova', 667).dateLabel?.[locale]
    assert.match(move ?? '', /640.*667/, `provincial seat ${locale}`)
    // John the Deacon puts the second burning after Nicetas’s return (807 in the Frankish annals) and before Pippin’s
    // attack (810), and the first destruction before Nicetas arrived in 806 (ed. Monticolo, pp. 102–104).
    const burning = entryAt('early-cittanova', 807)
    assert.match(burning.dateLabel[locale], /807.*810/, `burning ${locale}`)
    assert.match(burning.text[locale], /804.*806.*807.*810/s, `both attacks ${locale}`)
    // Castagnetti, n. 87, refers to Pozza’s discussion of the date, as the card’s c. 1050 entry says.
    const privilege = entryAt('early-cittanova', 1024).dateLabel?.[locale]
    assert.match(privilege ?? '', locale === 'it' ? /discuss|incert/ : /disputed|uncertain/, `privilege ${locale}`)
  })
})

test('the Cittanova privilege entry leaves the Becegani signatory’s first name open', () => {
  // Castagnetti calls him Domenico in one passage and Giovanni in another, and next finds the family in 1165.
  inBoth(locale => {
    const text = entryAt('early-cittanova', 1024).text[locale]
    assert.doesNotMatch(text, /(Giovanni|Domenico) Be[ct]egani/, locale)
    assert.match(text, /1165/, locale)
  })
})

test('the Cittanova trenches entry cites the report of early medieval settlement on the levee', () => {
  assert.ok(cites(entryAt('early-cittanova', 1988), salvatori))
})

test('the Equilo card gives the kiln date that may put the mosaic basilica after 670', () => {
  const basilica = entryAt('early-equilo', 600)
  assert.ok(cites(basilica, cianciosi))
  inBoth(locale => {
    assert.match(basilica.text[locale], /670\D{1,4}710/, locale)
    // The cemetery entry must not give the basilica an earlier date without that doubt.
    assert.match(entryAt('early-equilo', 710).text[locale], /670/, `cemetery ${locale}`)
  })
})

test('the Equilo card of 1200 leaves the date of the mosaic basilica open', () => {
  // Cianciosi 2021, pp. 49–50 and 53: sixth or seventh century, with a probably related kiln of 670–710.
  const cathedral = entryAt('early-equilo', 1200)
  const mosaics = /mosaic/
  const fixed = { en: /sixth-century basilica|basilica of the sixth century/, it: /basilica del VI secolo/ }
  const range = { en: /sixth (or|to) (the )?seventh century|sixth–seventh century/, it: /VI(–| o (il )?| e (il )?)VII secolo/ }
  inBoth(locale => {
    const text = cathedral.text[locale]
    if (!mosaics.test(text)) return
    assert.doesNotMatch(text, fixed[locale], locale)
    assert.match(text, range[locale], locale)
    assert.match(text, /670\D{1,4}710/, locale)
  })
  if (mosaics.test(cathedral.text.en)) assert.ok(cites(cathedral, cianciosi))
})

test('the Equilo card reads the ducal tithe lists as people who had still to pay', () => {
  // “Qui datum non habebant”: the lists count arrears, not inhabitants or all taxpayers (written-record-demography.md).
  const unpaid = { en: /not (yet|already) paid|still to pay|still owed|unpaid|arrears/, it: /non aveva(no)? (ancora|già) (pagato|versato)|ancora (da pagare|dov)|arretrat/ }
  for (const entry of card('early-equilo')) {
    if (!/tithe lists?/.test(entry.text.en) || !/\bfour\b/.test(entry.text.en)) continue
    inBoth(locale => assert.match(entry.text[locale], unpaid[locale], `${entry.year} ${locale}`))
  }
})

test('the Altino card says that the inscription of 639 records a dedication', () => {
  // It names no place and says nothing of a bishop leaving Altinum (pre1000/northern-lagoon.md, “What 639 dates”).
  for (const entry of card('early-altinum')) inBoth(locale => {
    if (/inscription of 639|iscrizione (torcellana )?del 639/.test(entry.text[locale]))
      assert.match(entry.text[locale], /dedica/, `${entry.year} ${locale}`)
  })
})

test('the date of the bishops’ move from Altino rests on later accounts', () => {
  const move = entryAt('early-altinum', 639)
  assert.equal(move.grade, 'C')
  inBoth(locale => assert.match(move.pending[locale], /639/, locale))
})

test('the Sant’Ilario and Ammiana cards name the abbot in the ruling of February 900', () => {
  // The act names Ioanici of Santo Stefano at Altino and records no move; the abbot of San Servolo going to Ammiana is
  // Castagnetti’s reading (research/notes/registers/northern-lagoon.md, “Altino, Ammiana and the ruling of February 900”).
  const ruling = 'https://saame.it/fonte/documenti-veneziani-venezia-7/'
  for (const [id, year] of [['early-sant-ilario', 890], ['early-ammiana', 900]]) {
    const entry = entryAt(id, year)
    assert.ok(cites(entry, ruling), `${id} cites the ruling`)
    inBoth(locale => {
      const text = entry.text[locale]
      assert.match(text, locale === 'it' ? /Ioanici, abate di Santo Stefano di Altino/ : /Ioanici, abbot of Santo Stefano at Altino/, `${id} ${locale}`)
      for (const sentence of text.split(/(?<=\.)\s+/)) {
        if (/San Servolo/.test(sentence) && /Ammiana/.test(sentence)) assert.match(sentence, /^Castagnetti/, `${id} ${locale}`)
      }
    })
  }
})

test('the Sant’Ilario card gives the grant of 819 to Abbot Giovanni of San Servolo', () => {
  const grant = entryAt('early-sant-ilario', 784)
  assert.ok(cites(grant, 'https://saame.it/fonte/documenti-veneziani-venezia-2/'))
  assert.match(grant.text.en, /Abbot Giovanni of San Servolo/)
  assert.match(grant.text.it, /Giovanni, abate di San Servolo/)
})
