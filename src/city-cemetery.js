import { addReference, bilingual as bi } from './evidence-sources.js'
import { gradeColors } from './grade-colors.js'

// San Michele's burial fields from 1846 to 1913, which the period editions otherwise draw as bare ground.
// From 1997 the modern map's cemetery cover shows them (city-present-cemetery in city-style.js).
export const cityCemeteryLayerId = 'city-dated-cemetery'
export const cityCemeteryId = 'san-michele-cemetery'
const editions = ['1846', 'c1863', 'c1886', '1913']

export const cemeteryHistory = addReference('san-michele-cemetery-history', 'Cimitero di San Michele (Venezia)',
  'Wikipedia · Cimitero di San Michele (Venezia)', 'https://it.wikipedia.org/wiki/Cimitero_di_San_Michele_(Venezia)', {
    title: bi('Wikipedia · San Michele cemetery, Venice', 'Wikipedia · Cimitero di San Michele (Venezia)'),
    rights: bi('Secondary account cited for the chronology. Most of its history section cites no sources.',
      'Fonte secondaria citata per la cronologia. La sezione storica in gran parte non cita fonti.'),
  })
export const islandHistory = addReference('isola-san-michele-history', 'Isola di San Michele (Italia)',
  'Wikipedia · Isola di San Michele', 'https://it.wikipedia.org/wiki/Isola_di_San_Michele_(Italia)', {
    title: bi('Wikipedia · Island of San Michele', 'Wikipedia · Isola di San Michele'),
    rights: bi('Secondary account cited for the chronology. It cites the Comune di Venezia’s photographic archive of the lagoon islands.',
      'Fonte secondaria citata per la cronologia. Cita l’archivio fotografico delle isole lagunari del Comune di Venezia.'),
  })

export const cityLeaflet = addReference('san-michele-city-leaflet', 'Isola di San Michele · Il cimitero di Venezia',
  'Comune di Venezia · leaflet', 'https://www.comune.venezia.it/sites/comune.venezia.it/files/immagini/Ambiente/Pieghevole%20mappa%20selezione%20tombe%20artistiche%20e%20personaggi%20illustri%20in%20sanmichele_cimitero%20di%20venezia.pdf', {
    title: bi('Comune di Venezia · San Michele, the cemetery of Venice', 'Comune di Venezia · Isola di San Michele, il cimitero di Venezia'),
    rights: bi('The city’s visitor leaflet, cited for the chronology of the church, the monastery and the cemetery.',
      'Pieghevole del Comune per i visitatori, citato per la cronologia della chiesa, del monastero e del cimitero.'),
  })

// The cemetery as the 1913 plan draws it, shifted 20 m west and 10 m south to fit the church and the central
// semicircular path, kept to the modern island and clear of the monastery's precinct. The sheet ends at 12.3492° E.
const outline = [
  [12.349228, 45.447622], [12.348182, 45.446858], [12.347834, 45.446587], [12.348585, 45.446004],
  [12.347243, 45.445082], [12.346492, 45.445646], [12.346144, 45.445345], [12.345768, 45.445609],
  [12.345393, 45.445966], [12.344481, 45.446738], [12.344052, 45.446934], [12.344481, 45.447220],
  [12.345849, 45.448198], [12.346278, 45.448450], [12.346280, 45.448460], [12.346311, 45.448458],
  [12.346320, 45.448486], [12.346356, 45.448477], [12.346350, 45.448455], [12.346635, 45.448392],
  [12.347036, 45.448255], [12.347193, 45.448234], [12.347252, 45.448217], [12.347258, 45.448225],
  [12.347326, 45.448216], [12.347438, 45.448311], [12.347478, 45.448432], [12.347565, 45.448573],
  [12.347528, 45.448584], [12.347532, 45.448597], [12.347697, 45.448839], [12.349228, 45.447905],
  [12.349228, 45.447622],
]

const chronology = bi(
  'Gian Antonio Selva’s cemetery on the island of San Cristoforo della Pace was finished in May 1813 and blessed on 28 June. The narrow canal between San Cristoforo and San Michele was filled between 1835 and 1839, joining the two burial grounds into one island. Annibale Forcellini’s layout was carried out, in part, from 1870–71.',
  'Il cimitero di Gian Antonio Selva sull’isola di San Cristoforo della Pace fu ultimato nel maggio 1813 e benedetto il 28 giugno. Lo stretto canale fra San Cristoforo e San Michele fu interrato fra il 1835 e il 1839, unendo i due cimiteri in un’unica isola. Il progetto di Annibale Forcellini fu realizzato, in parte, dal 1870-71.')
const depicted = bi(' The edition’s plan draws the cemetery.', ' La pianta dell’edizione disegna il cimitero.')
const inferred = bi(' No dated plan shows the cemetery in this edition, so its date is inferred from that chronology.',
  ' Nessuna pianta datata mostra il cimitero in questa edizione, perciò la data è dedotta da questa cronologia.')

/** The evidence attributes of the cemetery ground in an edition, or undefined where it is not drawn. */
export function cityCemeteryAttributes(eraId, id) {
  if (id !== cityCemeteryId || !editions.includes(eraId)) return undefined
  const drawn = eraId === '1913'
  return {
    position: drawn
      ? { grade: 'B', sourceIds: ['1913', 'today'], note: bi(
        'The 1913 plan names the island Cimitero and marks its fields with crosses, with the church of San Michele at the north corner. The outline is traced on that plan after a local shift of 20 m west and 10 m south, fitted on the church and the central semicircular path.',
        'La pianta del 1913 chiama l’isola Cimitero e segna i campi con croci, con la chiesa di San Michele all’angolo nord. Il perimetro è ricalcato su quella pianta dopo uno spostamento locale di 20 m a ovest e 10 m a sud, adattato sulla chiesa e sul viale semicircolare centrale.') }
      : { grade: 'C', sourceIds: [cityLeaflet, cemeteryHistory, islandHistory, '1913'], note: bi(
        'No registered plan of this edition reaches the island: the 1846 and c. 1863 sheets end at the Fondamente Nove, and the c. 1886 sheet draws open lagoon there. The burial grounds of San Cristoforo and San Michele were joined into one island by 1839, so the outline traced on the 1913 plan is carried back.',
        'Nessuna pianta registrata di questa edizione raggiunge l’isola: i fogli del 1846 e del 1863 circa si fermano alle Fondamente Nove, e quello del 1886 circa vi disegna laguna aperta. I cimiteri di San Cristoforo e di San Michele furono uniti in un’unica isola entro il 1839, perciò si riporta indietro il perimetro ricalcato sulla pianta del 1913.') },
    footprint: { grade: 'C', sourceIds: drawn ? ['1913', 'today'] : ['1913', 'today', islandHistory], note: drawn
      ? bi('The outline follows the 1913 plan, kept to the modern island and clear of the monastery’s precinct at the north corner. The sheet ends at 12.3492° E, so ground farther east is not drawn. The south-west strip and the outer squares of the modern cemetery lie off the plan’s island and are left out.',
        'Il perimetro segue la pianta del 1913, entro l’isola attuale e fuori dal recinto del monastero all’angolo nord. Il foglio si ferma a 12,3492° E, perciò il terreno più a est non è disegnato. La striscia a sud-ovest e i riquadri esterni del cimitero attuale cadono fuori dall’isola della pianta e sono esclusi.')
      : bi('The 1913 outline, carried back. The earlier extent is unresolved: the island’s reclamation went on into the twentieth century, so the cemetery of this edition may have been smaller.',
        'Il perimetro del 1913, riportato indietro. L’estensione precedente resta da accertare: la bonifica dell’isola proseguì fino al Novecento, perciò il cimitero di questa edizione poteva essere più piccolo.') },
    height: { grade: 'N', sourceIds: [], note: bi('Open ground: the burial fields have no height of their own.',
      'Terreno aperto: i campi di sepoltura non hanno un’altezza propria.') },
    roof: { grade: 'N', sourceIds: [], note: bi('The burial fields are open to the sky.', 'I campi di sepoltura sono a cielo aperto.') },
    appearance: { grade: 'C', sourceIds: ['1913'], note: bi(
      'The 1913 plan marks the fields with crosses between paths. The model draws them in one lawn-and-gravel tone, as it draws the modern cemetery. Paths, trees, graves and monuments are not drawn.',
      'La pianta del 1913 segna i campi con croci fra i viali. Il modello li disegna in un unico tono di prato e ghiaia, come il cimitero attuale. Viali, alberi, tombe e monumenti non sono disegnati.') },
    date: drawn
      ? { grade: 'B', sourceIds: ['1913', cityLeaflet, cemeteryHistory, islandHistory], note: bi(chronology.en + depicted.en, chronology.it + depicted.it) }
      : { grade: 'C', sourceIds: [cityLeaflet, cemeteryHistory, islandHistory], note: bi(chronology.en + inferred.en, chronology.it + inferred.it) },
  }
}

/** The inspector record of the cemetery ground in an edition. */
export function cityCemeteryEvidence(eraId, id) {
  const attributes = cityCemeteryAttributes(eraId, id)
  if (!attributes) return undefined
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'cannaregio', state: 'present', form: bi('Cimitero di San Michele', 'Cimitero di San Michele'),
    note: attributes.position.note, attributes, sourceIds, events: [] }
}

/**
 * Draw the edition's cemetery ground in the modern cemetery tone, or in a grade colour when inspecting.
 * @param {import('maplibre-gl').StyleSpecification} style
 * @param {string} eraId
 * @param {string} grade
 * @param {string} colour
 */
export function addCityCemetery(style, eraId, grade, colour) {
  const attributes = cityCemeteryAttributes(eraId, cityCemeteryId)
  if (!attributes) return
  style.sources[cityCemeteryLayerId] = { type: 'geojson', data: { type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [outline] }, properties: { id: cityCemeteryId } } }
  const inspected = grade && attributes[grade]?.grade
  /** @type {import('maplibre-gl').FillLayerSpecification} */
  const layer = {
    id: cityCemeteryLayerId, type: 'fill', source: cityCemeteryLayerId, minzoom: 13,
    paint: { 'fill-color': grade ? (inspected === 'N' ? '#dedcd4' : gradeColors[inspected ?? 'D']) : colour },
  }
  // Over the dated ground and under the dated streets, as the modern cemetery cover is.
  style.layers.splice(style.layers.findIndex(item => item.id === 'city-raised-ground') + 1, 0, layer)
}
