import { modeledVolumes } from './evidence-revisions.js'
import { addReference, bilingual as bi } from './evidence-sources.js'

const terminusId = 'atlas-transport-2'
export const santaLuciaFrontageId = 'santa-lucia-passenger-frontage'
const bertoja = 'santa-lucia-bertoja-1866'
const singley = addReference('santa-lucia-singley-1896', 'View of railway station, Venice, Italy',
  'Library of Congress · 2020684170', 'https://www.loc.gov/pictures/item/2020684170/', {
    record: 'Keystone View Company no. 1981 · stereo.1s29646', acquisition: 'inspected',
    publication: bi('Copyright 1896 by B. L. Singley, printed on the mount', 'Copyright 1896 di B. L. Singley, stampato sul supporto'),
    depiction: bi('Photographed by 1896. The day of exposure is unknown.', 'Fotografia eseguita entro il 1896. Il giorno dello scatto è ignoto.'),
    rights: bi('No known restrictions on publication (Library of Congress)', 'Nessuna restrizione nota alla pubblicazione (Library of Congress)'),
    limits: bi('Oblique view of the low arcaded front, raised end blocks and steps beside the Scalzi church. The western block is partly cropped.',
      'Veduta obliqua del fronte basso ad arcate, dei corpi terminali più alti e della scalinata accanto alla chiesa degli Scalzi. Il corpo occidentale è in parte tagliato.'),
  })
const postcard = addReference('santa-lucia-postcard-1909', 'Venezia · La Stazione',
  'Delcampe · PinosoPostales', 'https://www.delcampe.net/en_GB/collectables/postcards/italy/venezia-venice/venezia-la-stazione-carte-postale-postcard-2677200584.html', {
    record: 'Item 2677200584 · recto and verso', acquisition: 'inspected',
    publication: bi('Mailed from Venezia Centro on 6 October 1909', 'Spedita da Venezia Centro il 6 ottobre 1909'),
    depiction: bi('The postmark puts an upper bound on the date of the view.', 'Il timbro postale fissa il termine ultimo per la data della veduta.'),
    limits: bi('Seven large central round-headed openings are visible between smaller openings and raised end blocks. The photograph is oblique and unscaled.',
      'Si vedono sette grandi aperture centrali a tutto sesto tra aperture minori e corpi terminali più alti. La fotografia è obliqua e priva di scala.'),
  })

const photoplan = addReference('santa-lucia-photoplan-1911', 'Rilievo topofotografico della città di Venezia',
  'Regio Corpo di Aerostieri · Magistrato alle Acque · Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=123301', {
    record: 'Cesare Tardivo · Venezia, 1911', acquisition: 'inspected',
    depiction: bi('Balloon photographs taken in 1911', 'Fotografie da pallone aerostatico del 1911'),
    scale: bi('Original mosaic at 1:2,500', 'Fotomosaico originale in scala 1:2.500'),
    rights: bi('Conoscere Venezia credits the image to the Comune di Venezia and labels it CC BY-NC-SA 4.0. Reuse terms for the exact scan remain to be confirmed.',
      'Conoscere Venezia attribuisce l’immagine al Comune di Venezia e la indica come CC BY-NC-SA 4.0. Restano da verificare le condizioni di riutilizzo della scansione esatta.'),
    limits: bi('Mosaic distortion and relief displacement limit the roof-edge measurement. The wall base and rear footprint remain unresolved.',
      'Le deformazioni del mosaico e lo spostamento prospettico dovuto all’altezza limitano la misura del bordo di copertura. Restano da accertare il piede della facciata e la sagoma posteriore.'),
  })

const position = bi(
  'The guide plan locates the passenger building on the Grand Canal, southwest of the Scalzi church. The selectable block marks the terminus farther inland.',
  'La pianta della guida colloca il fabbricato viaggiatori sul Canal Grande, a sud-ovest della chiesa degli Scalzi. Il volume selezionabile indica il capolinea più all’interno.')
const footprint = bi(
  'The guide plan gives a broad frontage and railway-yard outline. The wall line, depth of the end blocks and rear footprint require a locally registered station plan.',
  'La pianta della guida indica in modo approssimativo il fronte e il perimetro dello scalo. Per il filo di facciata, la profondità dei corpi terminali e la sagoma posteriore occorre una pianta della stazione allineata con riscontri locali.')
const height = bi(
  'The end blocks rise above the central arcade in the photographs. Their elevations and the quay level remain unmeasured. The selectable block has a schematic height.',
  'Nelle fotografie i corpi terminali superano in altezza il fronte centrale ad arcate. Le loro quote e quella della riva restano da misurare. Il volume selezionabile ha un’altezza schematica.')
const roof = bi(
  'The photographs show the upper edge of the low front and parts of the end-block roofs. The shape of the central roof behind that edge and the rear roof structure remain unresolved.',
  'Le fotografie mostrano il coronamento del fronte basso e parti dei tetti dei corpi terminali. Restano da chiarire la forma della copertura centrale dietro il coronamento e la struttura delle coperture sul retro.')

const editions = {
  c1886: {
    photographs: [bertoja, singley],
    note: bi(
      'The c. 1886 guide plan places the early passenger building beside the Scalzi church. An 1866 photograph and a stereograph copyrighted in 1896 support an inferred low canal front with round-headed openings and higher end blocks. The inland block is a schematic terminus marker.',
      'La pianta del 1886 circa colloca il primo fabbricato viaggiatori accanto alla chiesa degli Scalzi. Una fotografia del 1866 e una stereografia con copyright del 1896 fanno ipotizzare un fronte basso sul canale, con aperture a tutto sesto e corpi terminali più alti. Il volume interno indica schematicamente il capolinea.'),
    date: bi(
      'Bertoja shows the arcade on 7 November 1866. Singley’s stereograph was copyrighted in 1896. The two sources support continuity of the broad composition around 1886. The stereograph’s exposure date is unknown.',
      'Bertoja mostra il fronte ad arcate il 7 novembre 1866. La stereografia di Singley reca il copyright del 1896. Le due fonti sostengono l’ipotesi di continuità dell’assetto generale intorno al 1886. La data di ripresa della stereografia è ignota.'),
  },
  1913: {
    photographs: [singley, postcard],
    planSources: [photoplan],
    note: bi(
      'The 1911 photoplan shows about 100 m of visible canal-facing frontage southwest of the Scalzi church. A view mailed in 1909 supports the inference that the low arcade and raised end blocks persisted in 1913. The inland block is a schematic terminus marker.',
      'Il fotopiano del 1911 mostra circa 100 m di fronte visibile sul canale a sud-ovest della chiesa degli Scalzi. Una veduta spedita nel 1909 sostiene l’ipotesi che il fronte basso ad arcate e i corpi terminali più alti fossero ancora presenti nel 1913. Il volume interno indica schematicamente il capolinea.'),
    footprint: bi(
      'The aerial view shows the upper edge of the frontage. The wall base, depth of the end blocks and rear footprint still require a locally registered station survey.',
      'La veduta aerea mostra il margine superiore del fronte. Per il piede della facciata, la profondità dei corpi terminali e la sagoma posteriore serve ancora un rilievo della stazione allineato con riscontri locali.'),
    date: bi(
      'The postcard was mailed on 6 October 1909. Baedeker’s 1913 publication supports the station location. Continuity of the photographed façade details to 1913 remains inferred.',
      'La cartolina fu spedita il 6 ottobre 1909. La pubblicazione di Baedeker del 1913 avvalora la posizione della stazione. La permanenza dei dettagli di facciata fino al 1913 resta ipotetica.'),
  },
}

const frontageSources = ['c1886', 'scalzi-iron-photo', bertoja, singley]
const frontage = {
  area: 'cannaregio',
  first: 4,
  last: 4,
  label: bi('Santa Lucia station · Grand Canal frontage', 'Stazione di Santa Lucia · Fronte sul Canal Grande'),
  note: bi(
    'The original passenger building faced the Grand Canal southwest of the Scalzi church. The atlas models the photographed entrance rhythm and the relative heights of the end blocks.',
    'Il fabbricato viaggiatori originario si affacciava sul Canal Grande a sud-ovest della chiesa degli Scalzi. L’atlante ricostruisce il ritmo degli ingressi documentato dalle fotografie e le altezze relative dei corpi terminali.'),
  attributes: {
    position: { grade: 'C', sourceIds: frontageSources, note: bi(
      'The c. 1886 guide plan locates the front. The Scalzi church and the landing of Neville’s iron bridge orient its schematic alignment on the canal bank.',
      'La pianta della guida del 1886 circa individua il fronte. La chiesa degli Scalzi e l’imbocco del ponte in ferro di Neville orientano l’allineamento schematico sulla riva.') },
    footprint: { grade: 'D', sourceIds: ['c1886'], note: bi(
      'The modeled frontage is about 96 m wide and closes with returns about 4–6 m deep. The exact wall line, side depths and rear plan remain unmeasured.',
      'Il fronte del modello è largo circa 96 m e si chiude con fianchi profondi circa 4–6 m. Restano da misurare il filo di facciata, le profondità laterali e la sagoma posteriore.') },
    height: { grade: 'D', sourceIds: [bertoja, singley], note: bi(
      'The photographs depict end blocks above the arcade. The 10.5 m central wall and 15 m end blocks give that relative silhouette schematic dimensions.',
      'Le fotografie raffigurano due corpi terminali emergenti sopra il fronte ad arcate. Il modello assegna a quel profilo altezze schematiche di 10,5 m al centro e 15 m alle estremità.') },
    roof: { grade: 'D', sourceIds: [bertoja, singley], note: bi(
      'The model ends at the upper outline of the elevation. Roof profiles, coverings and the structures behind the front remain unresolved.',
      'Il modello termina al coronamento del prospetto. Restano da verificare i profili e i manti delle coperture e le strutture dietro il fronte.') },
    appearance: { grade: 'C', sourceIds: [bertoja, singley], note: bi(
      'Bertoja depicts seven wide round-headed openings. Singley corroborates the arcade and shows narrower openings towards the ends. Recess depths, pale surfaces and dark opening tones are illustrative. Materials and historic colours remain unknown (D).',
      'Bertoja raffigura sette ampie aperture a tutto sesto. Singley conferma il fronte ad arcate e mostra aperture più strette verso le estremità. La profondità dei vani, i toni chiari delle superfici e quelli scuri delle aperture sono indicativi. Materiali e colori storici restano da accertare (D).') },
    date: { grade: 'C', sourceIds: frontageSources, note: editions.c1886.date },
  },
  sourceIds: frontageSources,
  events: [],
}

export function santaLuciaFrontageEvidence(eraId, id) {
  if (eraId === 'c1886' && id === santaLuciaFrontageId) return frontage
  if (id !== terminusId || !Object.hasOwn(editions, eraId)) return undefined
  const { photographs, planSources = [], note, date, footprint: editionFootprint = footprint } = editions[eraId]
  const positionSources = [eraId, ...planSources]
  const sourceIds = [...positionSources, ...photographs]
  const attributes = {
    position: { grade: 'C', sourceIds: positionSources, note: position },
    footprint: { grade: 'D', sourceIds: positionSources, note: editionFootprint },
    height: { grade: 'D', sourceIds: photographs, note: height },
    roof: { grade: 'D', sourceIds: photographs, note: roof },
    appearance: { grade: 'D', sourceIds: photographs, note: bi(
      'The photographs document the historic entrance rhythm and the raised end blocks. The atlas block has no verified façade details, materials or colours.',
      'Le fotografie documentano il ritmo degli ingressi storici e i corpi terminali rialzati. I dettagli di facciata, i materiali e i colori del volume dell’atlante restano da verificare.') },
    date: { grade: 'C', sourceIds, note: date },
  }
  return { ...modeledVolumes[terminusId], sourceIds, note, attributes }
}
