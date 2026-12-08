import { escape as h } from './markup.js'
import rules from '../research/data/roof-fitting-rules.json' with { type: 'json' }

const cecchetti27 = ['Bartolomeo Cecchetti · Archivio veneto 27, p. 27',
  'https://archive.org/details/ArchivioVeneto27/page/n34/mode/1up']

const notes = {
  c1200: {
    en: 'In a record dated 27 September 1224, Bartolomeo Cecchetti finds plans for an atana on three brackets over a canal at San Polo. The proposal comes after this edition. The exact house, the level of the projection and any connection to a roof are unknown.',
    it: 'In un atto del 27 settembre 1224, Bartolomeo Cecchetti trova il progetto di un’atana su tre mensole sopra un rio a San Polo. Il progetto è posteriore a questa edizione. Restano ignoti la casa precisa, la quota dell’aggetto e un eventuale collegamento al tetto.',
    sources: [cecchetti27],
  },
  c1346: {
    en: 'The Piovego’s 1282 provision and a decree from August 1316 concern structures projecting over waterways and public ways. The 1314 order names a projecting gallery. A 1341 San Salvador record places stone altanelle in front of openings over the canal. The locations of any rooftop altane around 1346 remain unknown.',
    it: 'Il capitolare del Piovego del 1282 e una deliberazione dell’agosto 1316 riguardano strutture aggettanti sulle acque e sulle vie pubbliche. Il provvedimento del 1314 nomina un ballatoio. Un atto del 1341 a San Salvador colloca altanelle in pietra davanti alle aperture sopra il rio. Resta ignota la posizione di eventuali altane sopra i tetti intorno al 1346.',
    sources: [cecchetti27, ['Bartolomeo Cecchetti · Archivio veneto 28, p. 281',
      'https://archive.org/details/ArchivioVeneto28/page/n288/mode/1up']],
  },
  '1500': {
    en: 'In 1401 the Great Council authorized repairing or building an altana at the Doge’s Palace, separately from the balcony leading to the Doge’s quarters. The record leaves the wing, the supporting surface and survival to 1500 unknown. Carpaccio’s 1496 painting of Rialto shows a raised, railed platform above the roofs. The overlapping slopes and the 1500 woodcut leave its supporting roof unidentified.',
    it: 'Nel 1401 il Maggior Consiglio autorizzò a riparare o costruire un’altana a Palazzo Ducale, con un intervento distinto da quello sul poggiolo d’accesso all’abitazione del doge. Restano ignote l’ala, la superficie d’appoggio e la permanenza della struttura fino al 1500. Nel telero di Carpaccio del 1496 si vede a Rialto una piattaforma rialzata con parapetto sopra i tetti. Le falde sovrapposte e la xilografia del 1500 lasciano indeterminato il tetto che la sorreggeva.',
    chimney: {
      en: 'Carpaccio also shows a tall chimney with a pale shaft and a flared cap above the dark tiled roof in the left foreground. The shaft disappears behind the tiles. The San Polo bank between San Silvestro and the Rialto Bridge is a possible location. The supporting building, roof slope and actual dimensions remain unknown. The 1500 reconstruction models five painted chimneys on approximate frontage groups. Ordinary chimneys and altane illustrate the dated forms (grade C).',
      it: 'Carpaccio raffigura anche un alto comignolo dal fusto chiaro e dalla testa svasata, visibile sopra il tetto scuro in primo piano a sinistra. Il fusto scompare dietro i coppi. La riva di San Polo tra San Silvestro e il ponte di Rialto è una possibile collocazione. Restano ignoti l’edificio, la falda d’appoggio e le dimensioni reali. La ricostruzione del 1500 colloca cinque comignoli dipinti su gruppi di fronti approssimativi. I comignoli e le altane ordinari illustrano i tipi d’epoca (grado C).',
    },
    sources: [
      ['Giambattista Lorenzi · p. 49, doc. 129', 'https://books.google.com/books?id=PYFGbQpoqT8C&pg=PA49'],
      ['Gallerie dell’Accademia di Venezia · cat. 566', 'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-rialto/'],
      ['Cleveland Museum of Art · 1949.565', 'https://www.clevelandart.org/art/1949.565'],
      ['Wladimiro Dorigo · Le espressioni d’arte. Gli edifici', 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/'],
    ],
  },
}

const rialto1500Detail = {
  en: [
    'In the museum image, look just right of the square bell tower for the low deck on slender supports above the pitched tiles. The open railing has upright divisions and a panel hangs from it.',
    'Below and to the left of the deck, the round sign shows a sturgeon in a wreath. Together with the patriarch’s loggia at San Silvestro, the Storione sign at Calle del Sturion and Riva del Vin identifies the San Polo waterfront. The canopy and overlapping buildings obscure the connection to the deck. Its supporting roof, bank and survival to 1500 remain unknown. The atlas leaves it unplaced.',
  ],
  it: [
    'Nell’immagine del museo, appena a destra del campanile quadrato, si vede un piano rialzato su sostegni sottili sopra le falde a coppi. Il parapetto aperto è scandito da montanti e vi è appeso un pannello.',
    'Più in basso a sinistra, l’insegna rotonda raffigura uno storione in una ghirlanda. Insieme alla loggia del patriarca a San Silvestro, l’insegna dello Storione all’angolo tra Calle del Sturion e Riva del Vin identifica la riva di San Polo. La tettoia e gli edifici sovrapposti nascondono il collegamento con la piattaforma. Restano ignoti il tetto d’appoggio, la sponda e la permanenza della struttura fino al 1500. L’atlante la lascia senza collocazione.',
  ],
  image: 'https://gallerieaccademia.it/wp-content/immagini-opere/gallery-354a2093eb046967d5f5c62b4baff346.jpg',
  storione: 'https://www.conoscerevenezia.it/?p=62444',
}

export function roofTerraceNotes(eraId, locale, placeId = '') {
  if (!Object.hasOwn(notes, eraId)) return ''
  const note = notes[eraId]
  const chimney = note.chimney?.[locale]
  const rialto = eraId === '1500' && placeId === 'ponte-di-rialto'
  const title = locale === 'it' ? 'Altane' : 'Roof terraces (altane)'
  const early = eraId === 'c1200' || eraId === 'c1346'
  const view = '?view=3d&era=1500&place=ponte-di-rialto&cam=12.33478,45.43763,17.25,60,49'
  const viewLabel = locale === 'it' ? 'Apri la veduta di Rialto da San Silvestro' : 'Open the Rialto view from San Silvestro'
  const chimneyTitle = locale === 'it' ? ' e comignoli' : ' and chimneys'
  return `<details data-roof-terrace-notes><summary>${title}${chimney ? chimneyTitle : ''}</summary>
    <p>${h(note[locale])}</p>${early ? `<p>${h(rules.placement.earlyNote[locale])}</p>` : ''}${chimney ? `
    <p>${h(chimney)}</p>` : ''}
    ${rialto ? `<p><a href="${h(view)}">${h(viewLabel)}</a></p><div data-rialto-altana-detail>
      ${rialto1500Detail[locale].map(paragraph => `<p>${h(paragraph)}</p>`).join('')}
    </div>` : ''}
    <ul>${note.sources.map(([label, url]) => `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(label)}</a></li>`).join('')}
      ${rialto ? `<li><a href="${h(rialto1500Detail.image)}" target="_blank" rel="noopener">${locale === 'it' ? 'Carpaccio · immagine del museo' : 'Carpaccio · museum image'}</a></li>
      <li><a href="${h(rialto1500Detail.storione)}" target="_blank" rel="noopener">Giovanni Malgarotto · L’osteria del Sturion</a></li>` : ''}</ul></details>`
}
