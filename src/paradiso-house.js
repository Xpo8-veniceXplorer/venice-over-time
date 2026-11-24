import { releasePath } from './release-path.js'

export const paradisoHouse = {
  edition: '1846',
  area: 'castello',
  id: 'castello-paradiso-5744-canal-front',
  wallId: 'osm-20223010-417ed9328ff73093',
  title: { en: 'Canal front of Castello 5744', it: 'Fronte sul rio di Castello 5744' },
  // The canal edge of the existing z16 wall, from the bridge towards the northwest.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.339931726455688, 45.43755032720793],
    [12.339835166931152, 45.437625609925874],
  ]),
  near: '12.33988,45.43758,18,41,229',
  far: '12.33988,45.43758,16.3,41,229',
}

const notebook = 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/'
const notebookRights = {
  en: 'The Ruskin Whitehouse Collection, Lancaster University. Link to the facsimile. Reproduction permission unconfirmed.',
  it: 'The Ruskin Whitehouse Collection, Lancaster University. Rimando al facsimile. Autorizzazione alla riproduzione da verificare.',
}

export const paradisoSources = [
  {
    title: { en: 'John Ruskin, House Book 1, pp. 5L–5, RF1996P1617', it: 'John Ruskin, House Book 1, pp. 5L–5, RF1996P1617' },
    url: notebook + 'transcripts/h1/h1p5f.html',
    rights: notebookRights,
  },
  {
    title: { en: 'House Book 1, pp. 5L–5, transcription', it: 'House Book 1, pp. 5L–5, trascrizione' },
    url: notebook + 'transcripts/h1/h1p5t.html',
    rights: notebookRights,
  },
  {
    title: { en: 'John Ruskin, water door, p. 65', it: 'John Ruskin, porta d’acqua, p. 65' },
    url: notebook + 'transcripts/h1/h1p65f.html',
    rights: notebookRights,
  },
  {
    title: { en: 'Venetian Notebooks, dating of House Book 1', it: 'Venetian Notebooks, datazione di House Book 1' },
    url: notebook + 'notes/h1note.html',
    rights: { en: 'Editorial dating cited for reference.', it: 'Datazione dei curatori citata per il confronto.' },
  },
  {
    title: { en: 'Venetian Notebooks, identification of house no. 5', it: 'Venetian Notebooks, identificazione della casa n. 5' },
    url: notebook + 'notes/h1no5atpontedelparadiso.html',
    rights: { en: 'Editorial identification cited for reference.', it: 'Identificazione dei curatori citata per il confronto.' },
  },
  {
    title: { en: 'Austrian cadastre, Castello II, ASVE_MA_003236', it: 'Catasto austriaco, Castello II, ASVE_MA_003236' },
    url: 'https://asvenezia.jarvis.memooria.org/meta/iiif/0c70b930-ae1b-4c6f-8873-98815ff92f35/manifest',
    rights: {
      en: 'Archivio di Stato di Venezia. Comparison citation. Image and derived coordinate reuse permissions are open.',
      it: 'Archivio di Stato di Venezia. Citato per il confronto. Resta da autorizzare il riuso dell’immagine e delle coordinate derivate.',
    },
  },
  {
    title: { en: 'Venice land register of 1808, parcel 2692', it: 'Catasto di Venezia del 1808, particella 2692' },
    url: 'https://doi.org/10.5281/zenodo.16761169',
    rights: {
      en: 'Di Lenardo, Viaccoz, Guhennec, Musso and Kaplan (EPFL), CC BY 4.0.',
      it: 'Di Lenardo, Viaccoz, Guhennec, Musso e Kaplan (EPFL), CC BY 4.0.',
    },
  },
]

/** @param {'en' | 'it'} locale @param {boolean} [card] */
export function paradisoLink(locale, card = false) {
  const path = releasePath(locale === 'it' ? '/it/' : '/')
  const params = new URLSearchParams({
    era: paradisoHouse.edition, view: '3d', place: 'teatro-malibran', cam: paradisoHouse.near,
  })
  if (card) {
    params.set('inspect', 'appearance')
    params.set('building', paradisoHouse.wallId)
  }
  return path + '?' + params
}
