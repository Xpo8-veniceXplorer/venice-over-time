import { escape as h } from './template.js'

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
    sources: [
      ['Giambattista Lorenzi · p. 49, doc. 129', 'https://books.google.com/books?id=PYFGbQpoqT8C&pg=PA49'],
      ['Gallerie dell’Accademia di Venezia · cat. 566', 'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-rialto/'],
      ['Cleveland Museum of Art · 1949.565', 'https://www.clevelandart.org/art/1949.565'],
    ],
  },
}

export function roofTerraceNotes(eraId, locale) {
  if (!Object.hasOwn(notes, eraId)) return ''
  const note = notes[eraId]
  return `<details data-roof-terrace-notes><summary>${locale === 'it' ? 'Altane' : 'Roof terraces (altane)'}</summary>
    <p>${h(note[locale])}</p>
    <ul>${note.sources.map(([label, url]) => `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(label)}</a></li>`).join('')}</ul></details>`
}
