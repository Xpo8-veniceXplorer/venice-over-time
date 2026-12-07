import packet from '../research/data/castello-today-ctrn.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'
import { datedEvent } from './evidence-landmarks.js'

const imagery = addReference('castello-wv3-2025', 'WorldView-3 · Castello', 'Vantor / Esri World Imagery', packet.imageryURL, {
  record: packet.imageryObject,
  depiction: bi('30 March 2025', '30 marzo 2025'),
  acquisition: 'inspected',
  rights: bi('Vantor / Esri. Imagery consulted as corroboration.', 'Vantor / Esri. Immagini consultate come riscontro.'),
  limits: bi('Nominal sampling 0.31 m. The provider states 8.47 m positional accuracy.',
    'Campionamento nominale di 0,31 m. Il fornitore dichiara un’accuratezza posizionale di 8,47 m.'),
})

const unitRecords = new Map(packet.changes.map(row => [row.newBuildingId, row]))
export const castelloTodayWallIds = [...unitRecords.keys()]

export function castelloTodayEvidence(id) {
  const row = unitRecords.get(id)
  if (!row) return undefined
  const ctrn = addReference('castello-ctrn-' + row.sourceId, 'CTRN · Edifici ' + row.sourceId, 'ARPA Veneto / Regione del Veneto', row.sourceURL, {
    record: row.sourceId,
    acquisition: 'inspected',
    rights: bi('CC BY 3.0. Ground record selected and clipped in the atlas.',
      'CC BY 3.0. Unità in pianta selezionata e ritagliata nell’atlante.'),
    limits: bi('Mapping from 2007 or earlier, with possible later updates. Capture date and vertical datum remain open.',
      'Cartografia del 2007 o precedente, con possibili aggiornamenti successivi. Data del rilievo e riferimento altimetrico restano da verificare.'),
  })
  const attribute = (grade, sourceIds, note) => ({ grade, sourceIds, note })
  const { piede, gronda, altezza, data_ini } = row.replaceWith.properties
  const formatIt = value => value.toFixed(2).replace('.', ',')
  return {
    id, area: 'castello', state: 'present', form: row.label, note: row.note,
    attributes: {
      position: attribute('C', [ctrn, imagery], row.positionNote),
      footprint: attribute('C', [ctrn, 'today', imagery], bi(
        'The close-scale CTRN supplies the approximate ground perimeter. The atlas clips it against the surrounding mapped fabric.',
        'La CTRN a grande scala fornisce il perimetro approssimativo a terra. L’atlante lo ritaglia rispetto al tessuto edilizio circostante.')),
      height: attribute('C', [ctrn], bi(
        `The CTRN records a ground elevation of ${piede.toFixed(2)} m, eaves at ${gronda.toFixed(2)} m and a relative height of ${altezza.toFixed(2)} m. The wall starts at the nominal atlas zero and uses the survey eaves value. The datum tie and present-day elevations remain open.`,
        `La CTRN riporta una quota al piede di ${formatIt(piede)} m, una quota di gronda di ${formatIt(gronda)} m e un’altezza relativa di ${formatIt(altezza)} m. Il muro parte dallo zero convenzionale dell’atlante e riprende la quota di gronda del rilievo. Restano da verificare il raccordo altimetrico e le quote attuali.`)),
      roof: attribute('D', [imagery], bi(
        'The aerial image helps locate the building. The atlas generates a schematic roof from the wall outline. Roof shape, slope and ridge elevation remain open.',
        'La ripresa aerea aiuta a localizzare l’edificio. L’atlante genera una copertura schematica dalla sagoma muraria. Forma, pendenza e quota del colmo restano da verificare.')),
      appearance: attribute('D', [], bi(
        'The atlas uses ordinary building materials. The wall and roof finishes remain unverified.',
        'L’atlante usa i materiali degli edifici ordinari. Le finiture di muri e copertura restano da verificare.')),
      date: attribute('C', [imagery, ctrn], bi(
        `The 30 March 2025 image corroborates this location. The CTRN field data_ini reads ${data_ini}. The individual capture date and earlier continuity remain open.`,
        `La ripresa del 30 marzo 2025 conferma la posizione. Il campo data_ini della CTRN riporta ${data_ini}. La data del singolo rilievo e la continuità precedente restano da verificare.`)),
    },
    sourceIds: [ctrn, imagery, 'today'],
    events: [datedEvent('castello-wv3-2025-' + row.sourceId, 2025, 2025,
      'Observed on 30 March 2025', 'Osservato il 30 marzo 2025',
      row.positionNote, [imagery], 'period-depiction')],
  }
}
