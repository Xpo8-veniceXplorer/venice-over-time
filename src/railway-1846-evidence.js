import { addReference, bilingual as bi } from './evidence-sources.js'
import { revisions } from './evidence-revisions.js'

export const railwayOpeningIds = ['railway-1846', 'railway-track-0', 'railway-track-1']

const combattiRailway = addReference('combatti-1846-railway-section', 'Combatti · Venezia, foglio I', 'Bibliothèque nationale de France',
  'https://commons.wikimedia.org/wiki/Special:Redirect/page/121225956', {
    depiction: bi('1846 plan, bridge elevation and section', 'Pianta, prospetto e sezione del ponte, 1846'),
    acquisition: 'inspected',
    limits: bi('The plan shows the bridgehead and the crossing of Canale Colombola. Insets show segmental arches, sets of piers and a two-track cross-section. The elevation illustrates a typical stretch. The exact survey day and sequence of yard works remain uncertain.',
      'La pianta mostra la testata e l’attraversamento del canale Colombola. I riquadri raffigurano archi ribassati, gruppi di pile e una sezione a due binari. Il prospetto illustra un tratto tipo. Restano incerti il giorno del rilievo e la successione dei lavori allo scalo.'),
  })
const railwayDimensions = addReference('novi-1846-railway-dimensions', 'Giuseppe Novi · Strada ferrata da Venezia a Vicenza', 'Poliorama pittoresco, X, pp. 281–282',
  'https://archive.org/details/polioramapittore10unse/page/n289/mode/1up', {
    acquisition: 'inspected',
    limits: bi('The table gives a 9 m viaduct width, 10 m arch chord and 1.80 m rise, with ordinary and enlarged piers.',
      'La tabella indica per il viadotto 9 m di larghezza, 10 m di corda e 1,80 m di freccia per le arcate, con pile ordinarie e maggiorate.'),
  })
const railwayMaterials = addReference('novi-1846-railway-materials', 'Giuseppe Novi · Strada ferrata da Venezia a Vicenza', 'Poliorama pittoresco, X, pp. 291–292',
  'https://archive.org/details/polioramapittore10unse/page/n298/mode/1up', {
    acquisition: 'inspected',
    limits: bi('Describes Istrian limestone piers and parapets, brick above the springing, and a 10 m by 15.80 m larch span over Colombola that allowed boats through. It describes the flanking towers as forthcoming.',
      'Descrive pile e parapetti in pietra d’Istria, mattoni sopra l’imposta e una campata in larice di 10 m per 15,80 m sul Colombola, percorribile dalle barche. Le torricelle ai lati sono annunciate al futuro.'),
  })
const railwayPuglia = addReference('puglia-1846-railway-view', 'S. Puglia · Gran ponte della laguna veneta', 'Poliorama pittoresco, X, p. 256',
  'https://archive.org/details/polioramapittore10unse/page/n263/mode/1up', {
    acquisition: 'inspected',
    limits: bi('The opening-period lithograph shows repeated arches, broader piers and low parapets. Perspective and reflections limit measurement.',
      'La litografia dell’epoca dell’apertura mostra il ritmo delle arcate, pile più larghe e parapetti bassi. Prospettiva e riflessi limitano le misure.'),
  })
const railwayLondon = addReference('iln-1846-railway-opening', 'The Vicenza and Venice Railway', 'The Illustrated London News, 31 January 1846, p. 69',
  'https://archive.org/details/sim_illustrated-london-news_1846-01-31_8_196/page/n4/mode/1up', {
    acquisition: 'inspected',
    limits: bi('The English opening report describes the double-track masonry viaduct and alternating solid and open parapets. Its illustration uses the same composition as Puglia’s print. The report has inconsistent water-level figures.',
      'Il resoconto inglese dell’apertura descrive il viadotto in muratura a doppio binario e i parapetti pieni e traforati. L’illustrazione riprende la stessa composizione della stampa di Puglia. Le quote d’acqua riportate sono incoerenti.'),
  })
const roadBridge = addReference('miozzi-1933-road-bridge', 'Eugenio Miozzi · Il nuovo ponte tra Venezia e la terraferma', 'Le Strade, May 1933, pp. 113–126',
  'https://www.bdl.servizirl.it/bdl/bookreader/index.html?path=fe&cdOggetto=1527#page/212/mode/2up', {
    acquisition: 'inspected',
    limits: bi('Miozzi describes the new road connection alongside the existing railway.',
      'Miozzi descrive il nuovo collegamento stradale accanto alla ferrovia già esistente.'),
  })

const railwayOpeningNote = bi(
  'The first crossing opened on 11 January 1846 with two tracks. The Venice approach has segmental brick arches on Istrian-stone piers, stone parapets and a larch deck over a 10 m boat passage in Canale Colombola. The scene uses Combatti’s plan to place the bridgehead approximately and models a short run of representative bays. Exact pier positions, the water-level datum and the join to the station yard remain uncertain. The road bridge dates to 1933. The railway was widened for four tracks in the 1970s.',
  'Il primo attraversamento fu inaugurato l’11 gennaio 1846 con due binari. L’accesso a Venezia presenta archi ribassati in mattoni su pile in pietra d’Istria, parapetti in pietra e un impalcato in larice sopra un passaggio navigabile di 10 m nel canale Colombola. La scena colloca approssimativamente la testata sulla pianta di Combatti e ricostruisce un breve tratto di arcate rappresentative. Restano incerti la posizione esatta delle pile, il riferimento altimetrico e il raccordo con lo scalo. Il ponte stradale risale al 1933. La ferrovia fu allargata per quattro binari negli anni Settanta del Novecento.')
const railwayOpening = {
  ...revisions['railway-1846'],
  last: 2,
  label: bi('Railway viaduct and Colombola span', 'Viadotto ferroviario e campata sul Colombola'),
  sourceIds: [combattiRailway, railwayDimensions, railwayMaterials, railwayPuglia, railwayLondon, roadBridge, 'railway-1846'],
  note: railwayOpeningNote,
  grades: { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'B', date: 'B' },
  attributes: {
    appearance: { grade: 'B', sourceIds: [combattiRailway, railwayMaterials, railwayPuglia, railwayLondon], note: railwayOpeningNote },
  },
}

export function railwayOpeningEvidence(eraId, id) {
  if (eraId === '1846' && railwayOpeningIds.includes(id)) return railwayOpening
}
