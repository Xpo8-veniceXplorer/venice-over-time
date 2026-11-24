import { bilingual as bi } from './evidence-sources.js'

export const bovolo = {
  edition: '1500',
  district: 'san-marco',
  wallId: 'osm-19269730-81d2e2beac69b1ba',
  courtyard: /** @type {[number, number]} */ ([12.33460, 45.43482]),
  camera: {
    center: /** @type {[number, number]} */ ([12.33457, 45.43482]),
    zoom: 18, pitch: 0, bearing: 0,
  },
  title: bi('Regalzier behind the Bovolo stair', 'Il regalzier dietro la scala del Bovolo'),
  entry: bi('Palazzo Contarini del Bovolo · Finish evidence', 'Palazzo Contarini del Bovolo · Riscontri sulla finitura'),
  locator: bi('Corte Contarini · Bovolo evidence', 'Corte Contarini · Riscontri sul Bovolo'),
  locate: bi('Locate courtyard', 'Localizza la corte'),
  note: bi(
    'A regalzier finish with red and rose lozenges and painted joints survives where the spiral stair meets the courtyard wall of the palace. The lining of the stair, commissioned in 1499, enclosed this strip of older plaster. Two openings made during later restorations reveal it today. How much was visible from the courtyard in 1500 is unknown.',
    'Sulla parete del palazzo verso la corte, nel punto in cui si innesta la scala a chiocciola, si conserva un regalzier a losanghe rosse e rosate, con giunti dipinti. Il rivestimento della scala, commissionata nel 1499, inglobò questa fascia di intonaco più antica. Due aperture praticate durante restauri successivi la rendono visibile. Resta da chiarire quanto fosse visibile dalla corte nel 1500.',
  ),
  findings: [
    {
      label: bi('Finish and decoration', 'Finitura e decorazione'),
      grade: 'B',
      note: bi('Two-colour regalzier with lozenges and painted joints on the old palace wall at the stair attachment.',
        'Regalzier bicolore a losanghe, con giunti dipinti, sulla parete più antica del palazzo, all’innesto della scala.'),
    },
    {
      label: bi('Qualitative colour', 'Colore qualitativo'),
      grade: 'B',
      note: bi('Red and rose on the surviving fragment. The original brightness and contrast remain unknown.',
        'Rosso e rosa sul frammento conservato. La luminosità e il contrasto originali restano sconosciuti.'),
    },
  ],
  coverage: bi('Eligible model coverage · 0 m²', 'Superficie del modello idonea · 0 m²'),
  modelNote: bi(
    'The model merges the stair and palace wall into one volume. The map marker locates the courtyard beside it.',
    'Il modello unisce la scala e la parete del palazzo in un unico volume. Il segnaposto indica la corte adiacente.',
  ),
  sourceId: 'bovolo-piana-danzi-2004',
}
