import assert from 'node:assert/strict'
import test from 'node:test'
import { reader } from '../src/template.js'

const prePortSource = 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf'
const portSource = 'https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf'
const excavationSource = 'https://iris.unive.it/handle/10278/43962'
const cathedralSource = 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/'
const editions = [
  '421', 'c540', 'c700', 'c840', 'c1200', 'c1346', '1500',
  'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today',
]

for (const [locale, prePort, port, transition, episcopal, cathedral] of [
  ['en', 'Late Roman activity at Torcello', 'The early port quarter', 'From warehouse to timber housing', 'A canal house and the early episcopal site', 'The cathedral complex after 1008'],
  ['it', 'Frequentazione tardoromana a Torcello', 'Il primo quartiere portuale', 'Dal magazzino alle abitazioni lignee', 'Una casa sul canale e il primo sito episcopale', 'Il complesso della cattedrale dopo il 1008'],
]) {
  test(`the static ${locale} reader includes the dated Torcello phases and citations`, () => {
    const html = reader(locale)
    const timeline = html.match(/<nav aria-labelledby="reader-timeline">.*?<\/nav>/s)[0]
    assert.deepEqual([...timeline.matchAll(/\?era=([^"]+)"/g)].map(([, id]) => id), editions)
    const article = html.match(/<article id="read-early-torcello">.*?<\/article>/s)[0]
    const observations = [...article.matchAll(/<section><h3>(.*?)<\/h3>.*?<a href="([^"]+)"/gs)]
    assert.deepEqual(observations.map(([, heading, source]) => [heading, source]), [
      [`421 · ${prePort}`, prePortSource],
      [`540 · ${port}`, portSource],
      [`700 · ${transition}`, excavationSource],
      [`840 · ${episcopal}`, excavationSource],
      [`1200 · ${cathedral}`, cathedralSource],
    ])
  })
}
