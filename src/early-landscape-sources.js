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
  cassiodorus540: {
    ...sources.cassiodorus,
    note: {
      en: 'The letter of 537–538 describes dispersed dwellings and ground held by woven branches. It gives regional context without locating activity at Rivoalto or Olivolo.',
      it: 'La lettera del 537–538 descrive abitazioni sparse e terreni trattenuti da rami intrecciati. Offre un quadro regionale senza localizzare attività a Rivoalto o Olivolo.',
    },
  },
}

export const rivoalto540Limit = {
  en: 'The terrain shows schematic tidal ground. The water scenarios vary model classes. The drawn shores, channel courses and local elevations are unresolved. Excavation indicates possible early activity at Olivolo, with a contested date. The central scene shows no reconstructed settlement at this date.',
  it: 'Il terreno rappresenta in modo schematico un ambiente di marea. Gli scenari del livello del mare cambiano le classi del modello. Restano incerti il tracciato delle rive e dei canali e le quote locali. Gli scavi indicano una possibile frequentazione antica a Olivolo, di datazione discussa. Per questa data la scena del centro non ricostruisce insediamenti.',
}
