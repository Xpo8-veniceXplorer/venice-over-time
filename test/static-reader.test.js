import assert from 'node:assert/strict'
import test from 'node:test'
import { reader } from '../src/template.js'

const prePortSource = 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf'
const excavationSource = 'https://iris.unive.it/handle/10278/43962'
const cathedralSource = 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/'
const editions = [
  '421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500',
  'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today',
]

for (const [locale, prePort, port, transition, episcopal, before1008, raised, orseolo, campanile, cathedral] of [
  ['en', 'Late Roman activity at Torcello', 'The early port quarter', 'From warehouse to timber housing', 'Earlier housing and the episcopal site', 'The ninth-century cathedral before 1008', 'The Orseolo cathedral raised', 'The cathedral, campanile and Santa Fosca', 'The cathedral, campanile and Santa Fosca', 'The cathedral complex after 1008'],
  ['it', 'Frequentazione tardoromana a Torcello', 'Il primo quartiere portuale', 'Dal magazzino alle abitazioni lignee', 'Le abitazioni precedenti e il sito episcopale', 'La cattedrale del IX secolo prima del 1008', 'La cattedrale orseoliana sopraelevata', 'La cattedrale, il campanile e Santa Fosca', 'La cattedrale, il campanile e Santa Fosca', 'Il complesso della cattedrale dopo il 1008'],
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
      [`${around(540)} · ${port}`, excavationSource],
      [`${around(700)} · ${transition}`, excavationSource],
      [`${around(840)} · ${episcopal}`, excavationSource],
      [`${around(1000)} · ${before1008}`, cathedralSource],
      [`${around(1050)} · ${raised}`, cathedralSource],
      [`${around(1100)} · ${orseolo}`, cathedralSource],
      [`${around(1120)} · ${campanile}`, cathedralSource],
      [`${around(1160)} · ${campanile}`, cathedralSource],
      [`${around(1200)} · ${cathedral}`, cathedralSource],
    ])
    assert.match(article, locale === 'it'
      ? /all’inizio dell’VIII secolo.*Area 6000.*argilla compatta.*possibile presenza di un assito.*soglie in pietra.*XIII–XV secolo.*incerti.*posizione dell’ingresso/
      : /beginning of the eighth century.*Area 6000.*compact clay make-up.*infer a plank floor.*stone thresholds.*thirteenth to fifteenth centuries.*doorway location remain uncertain/)
    assert.match(article, locale === 'it'
      ? /seconda metà dell’VIII secolo.*spoliazione e l’abbandono.*fine dell’VIII e l’inizio del IX secolo/
      : /second half of the eighth century.*stripping and abandonment.*late eighth or early ninth century/)
  })
}
