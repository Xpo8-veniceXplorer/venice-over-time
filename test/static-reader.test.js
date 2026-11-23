import assert from 'node:assert/strict'
import test from 'node:test'
import { reader } from '../src/template.js'

const prePortSource = 'https://www.treccani.it/enciclopedia/acque-e-lagune-da-periferia-del-mondo-a-fulcro-di-una-nuova-civilitas_(Storia-di-Venezia)/'
const portSource = 'https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf'
const inscriptionSource = 'https://locusglobus.it/index.php/storia-economia-societa/le-origini-di-venezia/255-le-origini-di-venezia-l-epigrafe-lapidea-del-639-nella-chiesa-di-santa-maria-madre-di-dio-a-torcello'
const cathedralSource = 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/'
const editions = [
  '421', 'c540', 'c700', 'c840', 'c1200', 'c1346', '1500',
  'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today',
]

for (const [locale, prePort, port, episcopal, cathedral] of [
  ['en', 'Torcello before the port quarter', 'The early port quarter', 'Canal houses and the early episcopal site', 'The cathedral complex after 1008'],
  ['it', 'Torcello prima del quartiere portuale', 'Il primo quartiere portuale', 'Case sul canale e primo sito episcopale', 'Il complesso della cattedrale dopo il 1008'],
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
      [`700 · ${episcopal}`, inscriptionSource],
      [`1200 · ${cathedral}`, cathedralSource],
    ])
  })
}
