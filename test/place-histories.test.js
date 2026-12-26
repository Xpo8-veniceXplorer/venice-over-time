import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import places from '../research/data/places.json' with { type: 'json' }
import histories from '../research/data/place-histories.json' with { type: 'json' }
import gaps from '../research/directory/gaps/place-histories.json' with { type: 'json' }
import { allPlaces, centuryLabel, withHistory } from '../src/catalog.js'
import { buildIndex, placeHistoryFile, researchAssets } from '../scripts/research-page.mjs'

const bilingual = (value, where) => assert.ok(value?.en && value?.it, where)
const sources = (where, item) => {
  for (const url of [item.url, ...(item.citations ?? []).map(cite => cite.url)].filter(url => url !== undefined))
    assert.match(url, /^https:\/\//, where)
  for (const cite of item.citations ?? []) bilingual(cite.title, `${where} citation`)
}
const entry = (id, item) => {
  assert.ok(Number.isInteger(item.year), `${id} year`)
  for (const field of ['title', 'text']) bilingual(item[field], `${id} ${item.year} ${field}`)
  assert.ok(item.source && item.url, `${id} ${item.year} source`)
  sources(`${id} ${item.year}`, item)
}
// The basis each grade of a date stands for, as in the dated event list (test/dated-change-rule.test.js).
const bases = { A: 'primary-record', B: 'independent-sources', C: 'single-source' }
// Every history entry and card account grades its date.
const graded = (where, item) => {
  assert.ok(Object.keys(bases).includes(item.grade), `${where} grade`)
  assert.equal(item.basis, bases[item.grade], where)
  if (item.grade === 'C') bilingual(item.pending, `${where} pending`)
}
const licences = /^(Public domain|CC0|CC BY(-SA)? \d\.\d)$/
const pictured = (where, { picture }) => {
  if (!picture) return
  assert.match(picture.src, /^place-histories\/[a-z0-9-]+\.webp$/, where)
  assert.ok(existsSync(new URL(`../public/${picture.src}`, import.meta.url)), `${where} ${picture.src}`)
  assert.ok(Number.isInteger(picture.width) && Number.isInteger(picture.height), `${where} size`)
  bilingual(picture.caption, `${where} caption`)
  assert.ok(picture.attribution, `${where} attribution`)
  assert.match(picture.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, where)
  assert.match(picture.licence, licences, where)
}
const ascending = years => years.every((year, i) => !i || years[i - 1] < year)

// The map card lists a place's observations in order, and the evidence records name each one by place and year.
test('each city place lists its observations in year order, one a year', () => {
  for (const place of places) {
    assert.ok(ascending(place.observations.map(item => item.year)), place.id)
    for (const item of place.observations) entry(place.id, item)
  }
})

test('each place’s history runs in year order, and only a card entry’s long account takes that entry’s year', () => {
  for (const [id, items] of Object.entries(histories)) {
    const place = allPlaces.find(known => known.id === id)
    assert.ok(place, id)
    assert.ok(ascending(items.map(item => item.year)), id)
    const used = new Set(place.observations.map(item => item.year))
    for (const item of items) {
      const where = `${id} ${item.year}`
      if (item.card) {
        assert.ok(used.has(item.year), `${where} has no card entry`)
        bilingual(item.text, `${where} text`)
        sources(where, item)
      } else {
        entry(id, item)
        assert.ok(!used.has(item.year), where)
      }
      graded(where, item)
      pictured(where, item)
    }
  }
})

// Each grade C item says what would settle it, and the research directory counts them as one open question, as it does
// for the dated changes (test/dated-change-rule.test.js).
test('the research directory counts the timeline dates still resting on one source', () => {
  const items = Object.values(histories).flat()
  const pending = items.filter(item => item.grade === 'C').length
  const gap = gaps.find(({ id }) => id === 'place-histories-corroboration')
  assert.ok(gap, 'open question entry')
  assert.match(gap.text.en, new RegExp(`\\b${pending} of the ${items.length.toLocaleString('en')} dated items\\b`))
  assert.deepEqual(gap.places, Object.keys(histories).filter(id => histories[id].some(item => item.grade === 'C')))
})

test('a card entry’s long account takes its place in the list, under its title and with both sets of sources', () => {
  const title = { en: 'A wooden crossing', it: 'Un ponte di legno' }
  const card = [{ year: 1500, title, text: { en: 'Short.', it: 'Breve.' }, source: 'Woodcut', url: 'https://a.example',
    citations: [{ title: { en: 'X', it: 'X' }, url: 'https://x.example' }] }]
  const later = { year: 1588, title: { en: 'Stone', it: 'Pietra' }, text: { en: 'S.', it: 'S.' }, source: 'S', url: 'https://s.example' }
  const earlier = { year: 1180, title: { en: 'First', it: 'Primo' }, text: { en: 'F.', it: 'F.' }, source: 'F', url: 'https://f.example' }
  // The account cannot replace the card entry's title or source, even when it carries its own.
  const account = { year: 1500, card: true, text: { en: 'Long.', it: 'Lungo.' }, grade: 'B', basis: 'independent-sources',
    citations: [{ title: { en: 'Y', it: 'Y' }, url: 'https://y.example' }],
    title: { en: 'Other', it: 'Altro' }, source: 'Other', url: 'https://other.example', dateLabel: { en: 'c. 1500', it: '1500 circa' } }
  const list = withHistory(card, [earlier, account, later])
  assert.deepEqual(list.map(item => item.year), [1180, 1500, 1588])
  assert.deepEqual(list[1], { ...card[0], text: account.text, grade: 'B', basis: 'independent-sources',
    citations: [...card[0].citations, ...account.citations] })
  assert.deepEqual(withHistory(card), card)
})

test('Sant’Ilario separates the disputed double dedication from dated sales and privileges', () => {
  const items = histories['early-sant-ilario'].filter(item => [853, 883, 1028, 1052, 1110, 1136].includes(item.year))
  const [pepper, charter, farms, dispute, king, emperor] = items
  assert.deepEqual(items.map(item => item.grade), ['A', 'C', 'A', 'A', 'A', 'A'])
  assert.ok(charter.url.includes('page/n178/'))
  for (const page of [240, 264]) assert.ok(charter.citations.some(c => c.url.includes('page/n' + page + '/')))
  assert.ok(king.citations.some(c => c.url.includes('bsb10004165?page=400')))
  for (const locale of ['en', 'it']) {
    assert.match(pepper.text[locale], /Orso.*Olivolo.*pep.*San Servolo/s)
    assert.match(charter.text[locale], /Vitale.*San Benedetto.*Ortalli.*839.*883.*981.*1008/s)
    assert.match(farms.text[locale], /Adviche.*Ingelperto.*Bono.*44.*Pedraga.*Gloria/s)
    assert.match(dispute.text[locale], /Treviso.*Altino.*Pladano.*Vitale.*Torcello.*Martino.*1047.*1065/s)
    assert.match(king.text[locale], /king of the Romans|re dei Romani/)
    assert.match(emperor.text[locale], /Ugerio.*Una.*1382.*1110.*Lorenzoni/s)
  }
})

test('the Torcello grant distinguishes the executor, the testator and the place of the act', () => {
  const gift = histories['early-torcello'].find(item => item.year === 1001)
  assert.equal(gift.grade, 'A')
  assert.match(gift.source, /Ecclesiae Torcellanae I, p. 67/)
  for (const locale of ['en', 'it']) {
    assert.match(gift.dateLabel[locale], /^(March|marzo) 1001$/)
    assert.match(gift.text[locale], /Giovanni Stornado.*Pietro Faletro.*Valerio.*Solenicus.*Lido Bovense.*Septesalaria.*Altino/)
  }
})

test('Santa Fosca’s deed, fishers and altar date different events', () => {
  const [gift, first, second, form, altar] = [1011, 1128, 1137, 1190, 1247]
    .map(year => histories['early-torcello'].find(item => item.year === year))
  assert.deepEqual([gift, first, second, form, altar].map(item => item.grade), ['C', 'A', 'A', 'C', 'A'])
  assert.match(gift.source, /p\. 93$/)
  assert.equal(form.citations[1].url, gift.url)
  assert.match(first.source, /p\. 94$/)
  assert.equal(second.url, first.url)
  assert.equal(histories['early-burano'].find(item => item.year === 1137).url, second.url)
  for (const locale of ['en', 'it']) {
    assert.match(gift.dateLabel[locale], /1011\/12/)
    assert.match(gift.text[locale], /Maria.*Bona.*Santa Fosca.*Rugia.*1011.*1012/)
    assert.match(first.text[locale], /Torcello.*Costanziaco.*Dondulo.*1127.*1128.*Rando/)
    assert.match(second.text[locale], /Burano.*Torcello.*Costanziaco/)
    assert.match(second.text[locale], /Santa Fosca/)
    assert.match(altar.dateLabel[locale], /^(April|aprile) 1247$/)
    assert.match(altar.text[locale], /1749.*9 (April|aprile).*1758.*12 (April|aprile)/)
  }
})

test('Ammiana separates the three communities and dates the records of occupation', () => {
  const entries = histories['early-ammiana']
  assert.ok(!entries.some(item => item.year === 1230))
  const namesake = entries.find(item => item.year === 1226)
  const canons = entries.find(item => item.year === 1437)
  assert.equal(namesake.grade, 'C')
  assert.equal(canons.grade, 'A')
  assert.ok(canons.url.endsWith('bsb10004152?page=161'))
  const [inquiry, sale, deed, fishery, tradition, judgment, order, visit, union] =
    [1232, 1241, 1273, 1297, 1350, 1397, 1419, 1423, 1438].map(year => entries.find(item => item.year === year))
  assert.deepEqual([inquiry, sale, deed, fishery, tradition, judgment, order, visit, union].map(item => item.grade),
    ['A', 'C', 'A', 'A', 'C', 'A', 'A', 'A', 'B'])
  for (const locale of ['en', 'it']) {
    assert.match(namesake.text[locale], /Margherita.*Filippo e Giacomo.*Ammiana.*San Felice.*(Venice|Venezia)/)
    assert.match(canons.text[locale], /46.*18.*San Girolamo.*27 .*1437.*Giustiniani.*prior.*1437/)
    assert.match(inquiry.dateLabel[locale], /10 .* 1232/)
    assert.match(inquiry.text[locale], /Sant’Andrea.*61.*Castello.*Torcello.*1231.*15[,.]000.*1232/)
    assert.match(sale.text[locale], /Bartolomeo.*San Felice.*Costanziaco.*San Maffio/)
    assert.match(deed.text[locale], /Betino.*San Felice.*Lido Bianco.*Jacobina.*San Lorenzo.*Mugla.*Gajardo.*150/)
    assert.match(fishery.text[locale], /Treviso.*Albano.*Sant’Andrea.*Lanzono/)
    assert.match(tradition.text[locale], /1758.*1397.*1419.*San Lorenzo/)
    assert.match(judgment.text[locale], /Paliaga.*Torcello.*Mazzorbo/)
    assert.match(order.text[locale], /1419.*1417.*(quarter|quarto).*Filippo e Giacomo/)
    assert.match(visit.text[locale], /1422.*(one priest|un solo sacerdote).*1423.*Barozzi.*(nobody|nessuno)/)
    assert.match(union.text[locale], /1438.*(Eugenius|Eugenio) IV.*Murano.*1439/)
  }
})

test('the Brenta cut predates the compensation and the 1174 evidence of an abbey bank', () => {
  const cut = histories['early-fusina'].find(item => item.year === 1143)
  const peace = histories['early-sant-ilario'].find(item => item.year === 1144)
  const bank = histories['early-sant-ilario'].find(item => item.year === 1174)
  assert.ok(peace.url.endsWith('bsb10004159?page=350'))
  assert.ok(peace.citations.some(c => c.url.endsWith('bsb10004165?page=399')))
  for (const locale of ['en', 'it']) {
    assert.match(cut.dateLabel[locale], /1142.*1143/)
    assert.match(cut.text[locale], /Brondolo.*Noventa.*Pluvegela.*Stra.*1143/s)
    assert.ok(cut.text[locale].includes('1142'))
    assert.match(peace.text[locale], /Noventa.*(April, May and August|aprile, maggio e agosto).*1144.*1146/s)
    assert.match(bank.text[locale], /1174.*Brenta.*Fusina.*1346/s)
  }
})

test('Sant’Ilario records a conditional bridge right, a deferred port claim and Bona’s separate house', () => {
  const entries = histories['early-sant-ilario']
  const [sale, hearing, gift] = [1140, 1143, 1165].map(year => entries.find(row => row.year === year))
  for (const [item, page] of [[sale, 388], [hearing, 390], [gift, 391]]) {
    assert.equal(item.grade, 'A')
    assert.ok(item.url.endsWith('bsb10004159?page=' + page))
  }
  for (const locale of ['en', 'it']) {
    assert.match(sale.text[locale], /Ugerio.*Vitale Cauco.*100.*150.*Canal Vigano.*25.*1258/s)
    assert.match(hearing.text[locale], /San Marco.*Treviso.*Orlaci/s)
    assert.match(gift.text[locale], /Bona.*San Gregorio.*Marco Bosio/s)
  }
})

test('Sant’Ilario distinguishes the mandate, rebuilding bequest and documented move to San Gregorio', () => {
  const items = histories['early-sant-ilario'].filter(item => item.year >= 1177 && item.year <= 1346)
  assert.deepEqual(items.map(item => item.year), [1177, 1191, 1205, 1216, 1247, 1249, 1305, 1313])
  const [privilege, cloister, village, order, bequest, letter, chapter, visit] = items
  assert.deepEqual(items.map(item => item.grade), ['A', 'A', 'A', 'A', 'C', 'A', 'A', 'A'])
  assert.ok(order.citations.some(citation => citation.url.includes('RegestaPontificumRomanorumVol.1/page/n433/')))
  for (const locale of ['en', 'it']) {
    assert.match(privilege.text[locale], /Uberto.*Una.*San Gregorio.*San Leonardo/s)
    assert.match(cloister.text[locale], /Ugolino.*Guglielmo.*San Gregorio/s)
    assert.match(village.text[locale], /San Gervasio.*Vitale.*Viviano/s)
    assert.match(order.text[locale], /Castello.*1216.*Potthast.*1215/s)
    assert.match(bequest.text[locale], /Lorenzoni.*1247/)
    assert.match(letter.text[locale], /Ezzelino.*San Gregorio.*Pastorello.*1249/s)
    assert.match(chapter.text[locale], /San Gregorio.*Fridiano/s)
    assert.match(visit.text[locale], /Sant’Ilario.*San Giovanni di Balledello.*Giovanni Zane.*San Giovanni di Balledello/s)
  }
})

test('the 840 pact supplies one dated Murano account with both names and the archaeological reading', () => {
  const murano = allPlaces.find(place => place.id === 'early-murano')
  const timeline = withHistory(murano.observations, histories[murano.id])
  const accounts = timeline.filter(item => item.year === 840)
  assert.equal(accounts.length, 1)
  const [pact] = accounts
  assert.equal(pact.url, 'https://fontesistrie.eu/840_PL')
  assert.equal(pact.grade, 'A')
  assert.ok(pact.citations.some(source => source.url.includes('Fozzati-Bortoletto')))
  assert.ok(pact.citations.some(source => source.url.includes('insediamenti-e-populi')))
  for (const locale of ['en', 'it']) assert.match(pact.text[locale], /Amorianis.*24.*Amorianenses.*Conterie/)
})

test('the Murano church record and the promises cite two passages of the 1153 judgment', () => {
  const records = histories['early-murano'].filter(item => [1054, 1063].includes(item.year))
  assert.deepEqual(records.map(x => x.year), [1054, 1063])
  for (const [i, record] of records.entries()) {
    assert.equal(record.grade, 'A')
    assert.ok(record.url.endsWith('/page/n' + (786 + i) + '/mode/1up'))
    for (const text of Object.values(record.text)) {
      assert.match(text, /1153/)
      if (i === 0) assert.match(text, /1054.*Santo Stefano.*San Martino.*Sant’Erasmo.*San Cipriano.*Metamauco.*1068/s)
      else assert.match(text, /1063.*Santo Stefano.*1109.*maiores.*mediocres.*minores/s)
    }
  }
})

test('the dated grants at San Cipriano keep the church, fisheries and estate of Conche distinct', () => {
  const items = histories['early-malamocco']
  assert.equal(items.find(item => item.year === 883).grade, 'C')
  const grants = items.filter(item => item.year >= 1092 && item.year <= 1105)
  assert.deepEqual(grants.map(item => item.year), [1093, 1098, 1105])
  for (const grant of grants) {
    assert.equal(grant.grade, 'A')
    assert.equal(grant.basis, 'primary-record')
    assert.ok(!('pending' in grant))
  }
  const [plot, church, conche] = grants
  assert.ok(plot.url.endsWith('bsb10004161?page=196'))
  assert.ok(church.url.includes('codicediplomati00glorgoog/page/n495'))
  assert.ok(conche.url.endsWith('bsb10004161?page=199'))
  for (const locale of ['en', 'it']) {
    assert.match(plot.text[locale], /Vinea Contra.*San Zaccaria.*[Cc]alle San Cipriano.*1092.*1093/s)
    assert.match(church.text[locale], /Polirone.*Vinea Contra.*Valerium.*Cornium.*Pastene.*Sant’Ilario/s)
    assert.match(conche.text[locale], /Conche.*Chioggia.*Scandolario.*1139/s)
  }
})

test('the Murano transfer follows the contemporary sale and identifies the later commemorative date', () => {
  const transfer = histories['early-murano'].find(item => item.year === 1109)
  assert.equal(transfer.grade, 'A')
  assert.match(transfer.url, /bsb10004161[?]page=206$/)
  for (const page of [202, 203, 204, 205, 222, 224]) {
    assert.ok(transfer.citations.some(source => source.url.endsWith('bsb10004161?page=' + page)), String(page))
  }
  for (const text of Object.values(transfer.text)) assert.match(text, /1108.*1109.*1111.*1382.*1112.*1120/s)
})

test('the card list heads its entries by century', () => {
  const cases = [[50, '1st century', 'I secolo'], [1100, '11th century', 'XI secolo'], [1180, '12th century', 'XII secolo'],
    [1213, '13th century', 'XIII secolo'], [1449, '15th century', 'XV secolo'], [2016, '21st century', 'XXI secolo'],
    [-49, '1st century BC', 'I secolo a.C.'], [-150, '2nd century BC', 'II secolo a.C.']]
  for (const [year, en, it] of cases) {
    assert.equal(centuryLabel(year, 'en'), en, String(year))
    assert.equal(centuryLabel(year, 'it'), it, String(year))
  }
})

test('the research page lays each place’s history on its timeline with its observations', () => {
  const index = buildIndex()
  for (const [id, items] of Object.entries(histories)) {
    const story = index.places.find(place => place.id === id).observations
    assert.ok(ascending(story.map(item => item.year)), id)
    for (const item of items) {
      const shown = story.find(known => known.year === item.year)
      assert.ok(shown && shown.text.en === item.text.en, `${id} ${item.year}`)
      if (!item.card) assert.equal(shown.title.en, item.title.en, `${id} ${item.year}`)
    }
  }
})

test('the build gives each place’s history its own file, which the map card loads when the place opens', () => {
  const assets = researchAssets()
  for (const [id, items] of Object.entries(histories)) assert.deepEqual(JSON.parse(assets.get(placeHistoryFile(id))), items, id)
  assert.equal(assets.has('research/place-histories.json'), false)
})
