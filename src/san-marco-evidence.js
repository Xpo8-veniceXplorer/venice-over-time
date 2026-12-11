// Evidence for the San Marco models drawn from 1500 (src/landmark-doges-palace.js and src/landmark-basilica.js).
import { addReference, bilingual as bi } from './evidence-sources.js'
import './pipeline-evidence.js'
import { dogesPalaceId } from './san-marco-models.js'

const cityEditions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const sighs = addReference('ponte-dei-sospiri-itwiki', 'Ponte dei Sospiri', 'Wikipedia (it)',
  'https://it.wikipedia.org/wiki/Ponte_dei_Sospiri', {
    rights: bi('Secondary account cited for the date and position of the bridge.', 'Fonte secondaria citata per la data e la posizione del ponte.'),
  })

/** @param {string} grade @param {string[]} sourceIds @param {{en: string, it: string}} note */
const attribute = (grade, sourceIds, note) => ({ grade, sourceIds, note })

function palaceEvidence(eraId) {
  const modern = eraId === '1997' || eraId === 'today'
  const outline = modern ? ['osm-138803915', 'today'] : ['osm-138803915', 'cadastre-1808', 'muve-guide']
  const placement = modern
    ? bi('The wings follow the outlines of OpenStreetMap way 138803915 and its building parts.',
      'Le ali seguono le sagome dell’elemento lineare 138803915 di OpenStreetMap e delle sue parti.')
    : bi('The present outline is carried back: MUVE records that the fires of 1574 and 1577 left the structure standing and that the restorations kept its appearance. The 1808 parcel leaves out the public arcades, so it does not bound the wings.',
      'La sagoma attuale è riportata indietro: MUVE ricorda che gli incendi del 1574 e del 1577 lasciarono in piedi la struttura e che i restauri ne conservarono l’aspetto. Il mappale del 1808 esclude i portici pubblici, perciò non delimita le ali.')
  const views = eraId === '1500' ? ['1500', 'san-marco-bellini-1496'] : eraId === 'c1729' ? ['canaletto-molo-1743'] : []
  const appearance = views.length
    ? attribute('B', [...views, 'muve-guide'], bi(
      `${eraId === '1500' ? 'De’ Barbari’s view and Bellini’s Procession of 1496 show' : 'Canaletto’s Molo of 1743 shows'} the arcade, the loggia with its roundels, the upper wall in a white and pink lozenge pattern and the crenellated parapet. The bay counts, window positions and balconies are drawn schematically, and the Renaissance canal front is not depicted.`,
      `${eraId === '1500' ? 'La veduta di de’ Barbari e la Processione di Bellini del 1496 mostrano' : 'Il Molo di Canaletto del 1743 mostra'} il portico, la loggia con i suoi tondi, il paramento superiore a losanghe bianche e rosa e la merlatura. Il numero delle campate, la posizione delle finestre e i poggioli sono resi in modo schematico, e il fronte rinascimentale sul rio non è raffigurato.`))
    : attribute('C', ['muve-guide', 'canaletto-molo-1743'], bi(
      'The arcade, the loggia, the lozenge wall and the parapet are carried from Canaletto’s 1743 view, as MUVE records that the restorations kept the palace’s appearance. The bay counts, window positions and balconies are schematic.',
      'Il portico, la loggia, il paramento a losanghe e la merlatura sono ripresi dalla veduta di Canaletto del 1743, poiché MUVE ricorda che i restauri conservarono l’aspetto del palazzo. Il numero delle campate, la posizione delle finestre e i poggioli sono schematici.'))
  const bridge = eraId !== '1500'
  const sourceIds = [...new Set([...outline, 'arpav-ctrn-edifici', 'muve-history', ...appearance.sourceIds, ...(bridge ? [sighs] : [])])]
  const attributes = {
    position: attribute(modern ? 'B' : 'C', outline, placement),
    footprint: attribute(modern ? 'B' : 'C', outline, placement),
    height: attribute('C', ['arpav-ctrn-edifici', 'muve-guide'], bi(
      'The walls rise to the eaves the CTRN survey measures: 26.29 m on the Gothic wings and 25.95 m on the canal wing. The arcade’s soffit stands at CTRN’s 6.25 m. The loggia, windows and parapet are proportioned to those heights.',
      'I muri salgono alla gronda misurata dal rilievo CTRN: 26,29 m sulle ali gotiche e 25,95 m sull’ala sul rio. L’intradosso del portico è a 6,25 m come nel CTRN. Loggia, finestre e merlatura sono proporzionate a queste altezze.')),
    roof: attribute('C', ['muve-guide', 'osm-138803915'], bi(
      'The roofs are the wings’ hipped and gabled lead roofs from the city tiles. MUVE names the Piombi prisons after the lead roof.',
      'I tetti sono le coperture in piombo a padiglione e a capanna delle ali nei tasselli della città. MUVE ricorda che le prigioni dei Piombi prendono nome dal tetto di piombo.')),
    appearance,
    date: attribute('B', ['muve-history', 'muve-guide', ...(bridge ? [sighs] : [])], eraId === '1500'
      ? bi('MUVE dates the basin wing from 1340, the Piazzetta wing from 1424 and the Porta della Carta to its completion by the Bon. In 1500 the canal wing was being rebuilt after the 1483 fire, so its finished mass stands in, without its front.',
        'MUVE data l’ala sul bacino dal 1340, l’ala sulla Piazzetta dal 1424 e la Porta della Carta al suo completamento a opera dei Bon. Nel 1500 l’ala sul rio era in ricostruzione dopo l’incendio del 1483, perciò il suo volume compiuto la sostituisce, senza il fronte.')
      : bi('MUVE dates the basin wing from 1340, the Piazzetta wing from 1424 and the canal wing to 1483–1565. The Ponte dei Sospiri joined the palace to the New Prisons in the early 17th century.',
        'MUVE data l’ala sul bacino dal 1340, l’ala sulla Piazzetta dal 1424 e l’ala sul rio al 1483–1565. Il Ponte dei Sospiri collegò il palazzo alle Prigioni Nuove all’inizio del Seicento.')),
  }
  return {
    id: dogesPalaceId, area: 'san-marco', state: 'present',
    form: bridge ? bi('Doge’s Palace and Ponte dei Sospiri', 'Palazzo Ducale e Ponte dei Sospiri') : bi('Doge’s Palace', 'Palazzo Ducale'),
    note: bi('The model draws the Gothic fronts on the basin and the Piazzetta, the Renaissance front on the Rio di Palazzo and the Porta della Carta over the wings’ surveyed outlines and eaves.',
      'Il modello disegna i fronti gotici sul bacino e sulla Piazzetta, il fronte rinascimentale sul Rio di Palazzo e la Porta della Carta sulle sagome e sulle gronde rilevate delle ali.'),
    attributes, sourceIds, events: [],
  }
}

/** The evidence of a San Marco model in a city edition, if `id` is one. @param {string} eraId @param {string} id */
export function sanMarcoModelEvidence(eraId, id) {
  if (!cityEditions.includes(eraId)) return undefined
  if (id === dogesPalaceId) return palaceEvidence(eraId)
  return undefined
}
