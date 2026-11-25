const bi = (en, it) => ({ en, it })
const dorigo = 'med-dorigo'
const malgarotto = 'mosto-malgarotto'
const photograph = 'mosto-front-photo'

export const caDaMosto = 'medieval-ca-da-mosto'
export const mostoSources = {
  [malgarotto]: {
    kind: 'study',
    title: bi('Giovanni Malgarotto · Il Gazzettino, 30 March 1933 · La famiglia e il palazzo Da Mosto',
      'Giovanni Malgarotto · Il Gazzettino, 30 marzo 1933 · La famiglia e il palazzo Da Mosto'),
    url: 'https://www.conoscerevenezia.it/?p=50102',
    note: bi('Describes surviving marble facing and two added upper storeys.',
      'Descrive rivestimenti marmorei conservati e due piani superiori aggiunti.'),
    rights: bi('Citation only. Modern transcription CC BY-NC-SA 4.0.', 'Solo citazione. Trascrizione moderna CC BY-NC-SA 4.0.'),
  },
  [photograph]: {
    kind: 'colour-photo',
    title: bi('Ca’ da Mosto on the Grand Canal · Wikimedia Commons', 'Ca’ da Mosto sul Canal Grande · Wikimedia Commons'),
    url: 'https://commons.wikimedia.org/wiki/File:Palazzo_Ca%27_da_Mosto_Canal_Grande_Venezia.jpg',
    note: bi('Shows the later state of the canal face, including the added storeys and altered openings.',
      'Mostra lo stato successivo del fronte sul canale, con i piani aggiunti e le aperture rimaneggiate.'),
    rights: bi('Citation only. The file record gives the licence and credit.', 'Solo citazione. La scheda del file riporta licenza e crediti.'),
  },
}

const venetianFoot = 0.3477

export const mostoModel = {
  // Frontage midpoint and alignment from the surviving east-bank face in the local modern extract.
  front: [12.335873, 45.439648], bearing: 147,
  width: 48 * venetianFoot, depth: 30 * venetianFoot,
  eaves: 10, ridgeRise: 0,
  porticoSections: [2.6, 10.8, 2.6], portico: [0, 5, 0],
  sections: [1.02, 1.48, 1.40, 8.22, 1.40, 1.48, 1.02], loggia: [0, 1, 0, 7, 0, 1, 0],
  cuspedLoggia: true,
  sourceIds: [malgarotto, photograph],
  summary: bi(
    'The c. 1346 reconstruction shows the Grand Canal front after Dorigo’s early-fourteenth-century reworking. The core measures 48 × 30 Venetian feet (16.69 × 10.43 m). The façade has a five-bay portico with a larger central arch and a 1 + 7 + 1 loggia with cusped outer arch profiles. The two later upper storeys and rear extension are outside this reconstruction.',
    'La ricostruzione del 1346 circa mostra il fronte sul Canal Grande dopo i rimaneggiamenti del primo Trecento descritti da Dorigo. Il nucleo misura 48 × 30 piedi veneziani (16,69 × 10,43 m). La facciata ha un portico a cinque fornici con quello centrale maggiore e una loggia di 1 + 7 + 1 fori con archi cuspidati all’estradosso. La ricostruzione esclude i due piani superiori aggiunti e il prolungamento sul retro.',
  ),
  evidence: [
    {
      grade: 'B', sourceId: dorigo, label: bi('Measured core and dating', 'Nucleo misurato e datazione'),
      note: bi(
        'Dorigo cites Giorgia Scattolin’s survey (1961, pp. 17–24 and plate I) for the 48-foot front and 30-foot depth. He places construction around the mid-thirteenth century and substantial alterations in the early fourteenth century. The atlas omits this building in c. 1200.',
        'Dorigo cita il rilievo di Giorgia Scattolin (1961, pp. 17–24 e tav. I) per il fronte di 48 piedi e la profondità di 30. Colloca la costruzione verso la metà del Duecento e i maggiori rimaneggiamenti all’inizio del Trecento. L’atlante omette l’edificio nel 1200 circa.',
      ),
    },
    {
      grade: 'B', sourceId: dorigo, label: bi('Early-fourteenth-century reworking', 'Rimaneggiamenti del primo Trecento'),
      note: bi(
        'Dorigo records two replaced portico capitals and transitional capitals in the loggia. Its single side openings are separated from the seven central bays. The cusp is on the outer profile of each loggia arch.',
        'Dorigo registra la sostituzione di due capitelli del portico e capitelli di transizione nella loggia. Le monofore laterali sono separate dai sette fori centrali. La cuspide è all’estradosso di ciascun arco della loggia.',
      ),
    },
    {
      grade: 'C', sourceId: dorigo, label: bi('Extent of the reconstruction', 'Limiti della ricostruzione'),
      note: bi(
        'The surviving façade locates and orients the measured core. The c. 1346 bank and ground level, bay dimensions and 10 m wall height are approximate. The reconstruction simplifies the capitals and leaves out their carving, the placement of the two portico replacements and the sculpted plaques. Dorigo records a rear extension, whose date and dimensions are unresolved here.',
        'Il fronte conservato orienta e posiziona il nucleo misurato. Riva e quota di base del 1346 circa, dimensioni delle arcate e altezza muraria di 10 m sono indicative. La ricostruzione semplifica i capitelli e omette le sculture, la posizione dei due capitelli sostituiti al portico e le formelle. Dorigo registra un prolungamento sul retro, di cui qui restano incerti data e dimensioni.',
      ),
    },
    {
      grade: 'B', sourceId: malgarotto, label: bi('Later façade changes', 'Modifiche successive della facciata'),
      note: bi(
        'Malgarotto describes later ground-floor alterations and two added upper storeys. The photograph shows that later elevation. The c. 1346 model follows Dorigo’s earlier counts.',
        'Malgarotto descrive rimaneggiamenti successivi al piano terra e due piani superiori aggiunti. La fotografia mostra il prospetto successivo. Il modello del 1346 circa segue i conteggi di Dorigo per la fase precedente.',
      ),
    },
  ],
}
