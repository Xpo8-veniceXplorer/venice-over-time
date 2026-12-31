import assert from 'node:assert/strict'
import test from 'node:test'
import { reader } from '../src/template.js'

const prePortSource = 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf'
const occupationSource = 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-114-0/978-88-6969-114-0-ch-02_R3x33qM.pdf'
const excavationSource = 'https://iris.unive.it/handle/10278/43962'
const cathedralSource = 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/'
const editions = [
  '421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500',
  'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today',
]

test('Sant’Ilario keeps its 819 grant before the first map edition at c. 840', () => {
  for (const locale of ['en', 'it']) {
    const article = reader(locale).match(/<article id="read-early-sant-ilario">.*?<\/article>/s)[0]
    assert.match(article, /era=c840&amp;place=early-sant-ilario/)
    const dates = [...article.matchAll(/<h3>(.*?) · /g)].map(([, date]) => date)
    assert.deepEqual(dates.slice(0, 2), ['819', locale === 'it' ? '840 circa' : 'c. 840'])
  }
})

for (const [locale, prePort, occupation, transition, episcopal, valerio, raised, neighbours, dates, fishing, cathedral, altar] of [
  ['en', 'Late Roman activity at Torcello', 'Settlement before the baptistery', 'From warehouse to timber housing', 'Earlier housing and the episcopal site', 'Bishop Valerio’s cathedral', 'The Orseolo cathedral raised', 'The cathedral and its neighbours', 'Dating Santa Fosca', 'Santa Fosca and its fishing grounds', 'The cathedral complex after 1008', 'The cathedral and the altar at Santa Fosca'],
  ['it', 'Frequentazione tardoromana a Torcello', 'L’abitato prima del battistero', 'Dal magazzino alle abitazioni lignee', 'Le abitazioni precedenti e il sito episcopale', 'La cattedrale del vescovo Valerio', 'La cattedrale orseoliana sopraelevata', 'La cattedrale e gli edifici vicini', 'La datazione di Santa Fosca', 'Santa Fosca e le acque di pesca', 'Il complesso della cattedrale dopo il 1008', 'La cattedrale e l’altare di Santa Fosca'],
]) {
  test(`the static ${locale} reader includes the dated Torcello phases and citations`, () => {
    const html = reader(locale)
    const timeline = html.match(/<nav aria-labelledby="reader-timeline">.*?<\/nav>/s)[0]
    assert.deepEqual([...timeline.matchAll(/\?era=([^"]+)"/g)].map(([, id]) => id), editions)
    const article = html.match(/<article id="read-early-torcello">.*?<\/article>/s)[0]
    const observations = [...article.matchAll(/<section><h3>(.*?)<\/h3>.*?<a href="([^"]+)"/gs)]
    const around = year => locale === 'it' ? `${year} circa` : `c. ${year}`
    assert.deepEqual(observations.map(([, heading, source]) => [heading, source]), [
      [`421 · ${prePort}`, prePortSource],
      [`${around(540)} · ${occupation}`, occupationSource],
      [`${around(700)} · ${transition}`, excavationSource],
      [`${around(840)} · ${episcopal}`, excavationSource],
      [`${around(1000)} · ${valerio}`, 'https://saame.it/fonte/documenti-veneziani-venezia-34/'],
      [`${around(1050)} · ${raised}`, cathedralSource],
      [`${around(1100)} · ${neighbours}`, cathedralSource],
      [`${around(1120)} · ${dates}`, cathedralSource],
      [`${around(1160)} · ${fishing}`, 'https://api.onb.ac.at/iiif/image/v3/108F0EAF/uk4nGb4nbnJLKbj7/full/1600,/0/default.jpg'],
      [`${around(1200)} · ${cathedral}`, cathedralSource],
      [`${around(1346)} · ${altar}`, 'https://api.onb.ac.at/iiif/image/v3/108F0EAF/uk4nGb4kTHitxdjw/full/1600,/0/default.jpg'],
    ])
    assert.match(article, locale === 'it'
      ? /all’inizio dell’VIII secolo.*Area 6000.*argilla compatta.*possibile presenza di un assito.*soglie in pietra.*XIII–XV secolo.*incerti.*posizione dell’ingresso/
      : /beginning of the eighth century.*Area 6000.*compact clay make-up.*infer a plank floor.*stone thresholds.*thirteenth to fifteenth centuries.*doorway location remain uncertain/)
    assert.match(article, locale === 'it'
      ? /seconda metà dell’VIII secolo.*spoliazione e l’abbandono.*fine dell’VIII e l’inizio del IX secolo/
      : /second half of the eighth century.*stripping and abandonment.*late eighth or early ninth century/)
  })
}
