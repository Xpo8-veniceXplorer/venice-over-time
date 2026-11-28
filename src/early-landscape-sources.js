import sources from '../data/early-lagoon/sources.json' with { type: 'json' }

const fortiOlivolo = {
  title: 'Forti · Olivolo · pp. 88–89',
  url: 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf',
}
export const earlyLandscapeSources = {
  ...sources,
  fortiOlivolo: {
    ...fortiOlivolo,
    note: {
      en: 'Forti reports a revised date from the mid-fifth to the mid-sixth century for the first phase at San Pietro di Castello. Ammerman et al. report a sixth-century or later date for the earliest levels. Both chronologies leave the presence of structures and the shape of the shore in 421 unresolved.',
      it: 'Forti riferisce una revisione che colloca la prima fase a San Pietro di Castello tra la metà del V e la metà del VI secolo. Ammerman et al. riportano per i livelli più antichi una datazione al VI secolo o successiva. Entrambe le cronologie lasciano incerti la presenza di strutture e l’andamento della riva nel 421.',
    },
  },
  fortiOlivolo540: {
    ...fortiOlivolo,
    note: {
      en: 'Forti reports a revised first phase between the mid-fifth and mid-sixth centuries at San Pietro di Castello, with possible masonry and timber structures. Ammerman et al. report a sixth-century or later start. The phase and shoreline at c. 540 remain uncertain.',
      it: 'Forti riferisce una revisione che colloca la prima fase a San Pietro di Castello tra la metà del V e la metà del VI secolo, con possibili strutture in muratura e legno. Ammerman et al. riportano un inizio nel VI secolo o più tardi. Restano incerte la fase e la linea di riva intorno al 540.',
    },
  },
  gliozzoOlivolo: {
    title: 'Gliozzo, Ferri & Braschi (2025) · Olivolo, pp. 1, 3',
    url: 'https://doi.org/10.1007/s12520-025-02317-0',
    note: {
      en: 'Gliozzo, Ferri and Braschi date Period 1 waterfront structures at San Pietro di Castello from the fourth to the mid-sixth century, citing the Dadà–Negrelli revision. Forti’s account of the same revision starts that phase in the mid-fifth century, and Ammerman et al. report a sixth-century or later start. The form and state of individual structures in 421 and around 540 remain unresolved, so the scene draws none.',
      it: 'Gliozzo, Ferri e Braschi datano le strutture di sponda del Periodo 1 a San Pietro di Castello tra il IV e la metà del VI secolo, sulla base della revisione di Dadà e Negrelli. Il resoconto di Forti della stessa revisione fa iniziare quella fase alla metà del V secolo, mentre Ammerman et al. indicano un inizio nel VI secolo o dopo. Restano incerti la forma e lo stato delle singole strutture nel 421 e intorno al 540, per cui la scena non ne rappresenta alcuna.',
    },
  },
  cassiodorus540: {
    ...sources.cassiodorus,
    note: {
      en: 'The letter of 537–538 describes dispersed dwellings and ground held by woven branches. It gives regional context without locating activity at Rivoalto or Olivolo.',
      it: 'La lettera del 537–538 descrive abitazioni sparse e terreni trattenuti da rami intrecciati. Offre un quadro regionale senza localizzare attività a Rivoalto o Olivolo.',
    },
  },
  // Housley et al., p. 148: the AMS dates are on a boat from the adjoining 1993 trench, not on the palisades.
  // Overrides the note in data/early-lagoon/sources.json, which task W1 owns; fold it in there after W1 merges.
  'sfd-banks': {
    ...sources['sfd-banks'],
    note: {
      en: 'Excavation context for the palisades on the north side of San Francesco del Deserto. The investigators phase them from the late fourth to the early sixth century. The AMS dates in the paper come from a boat in the adjoining 1993 trench.',
      it: 'Contesto di scavo delle palizzate sul lato nord di San Francesco del Deserto. Gli scavatori le datano per fasi tra la fine del IV e l’inizio del VI secolo. Le datazioni AMS dell’articolo provengono da un’imbarcazione del saggio adiacente del 1993.',
    },
  },
}

export const rivoalto540Limit = {
  en: 'The terrain shows schematic tidal ground. The water scenarios vary model classes. The drawn shores, channel courses and local elevations are unresolved. Excavation indicates possible early activity at Olivolo, with a contested date. The central scene shows no reconstructed settlement at this date.',
  it: 'Il terreno rappresenta in modo schematico un ambiente di marea. Gli scenari del livello del mare cambiano le classi del modello. Restano incerti il tracciato delle rive e dei canali e le quote locali. Gli scavi indicano una possibile frequentazione antica a Olivolo, di datazione discussa. Per questa data la scena del centro non ricostruisce insediamenti.',
}
