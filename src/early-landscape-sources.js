import sources from '../research/data/early-lagoon/sources.json' with { type: 'json' }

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
  simonettiBrenta: {
    title: 'Simonetti, Acque e dissesto idrogeologico nel Padovano (2022), pp. 160–162',
    url: 'https://doi.org/10.17464/9788891932396_11',
    note: {
      en: 'Simonetti dates the cut above Noventa to 1142. The water probably followed an old bed near Stra. He dates the peace to 1144 or 1146 and cites testimony of 1174 about a bank by the abbey.',
      it: 'Simonetti data al 1142 il taglio a monte di Noventa. L’acqua seguì probabilmente un antico alveo presso Stra. Lo studioso data la pace al 1144 o al 1146 e cita testimonianze del 1174 su un argine presso l’abbazia.',
    },
  },
  gregorioSale: {
    title: 'Corner, Ecclesiae Venetae IX, p. 376',
    url: 'https://www.digitale-sammlungen.de/en/view/bsb10004159?page=388',
    note: {
      en: 'The deed of 1140 describes one wet plot and the width of a new channel. The limits of the marsh remain unknown.',
      it: 'L’atto del 1140 descrive un terreno coperto d’acqua e indica la larghezza di un rio nuovo. I confini della palude restano ignoti.',
    },
  },
  pactBrenta: {
    title: 'Corner, Ecclesiae Venetae IX, p. 338',
    url: 'https://www.digitale-sammlungen.de/en/view/bsb10004159?page=350',
    note: {
      en: 'The peace agreement allows mills as compensation for damage from the cut. It gives no date for the work and no line for the new banks.',
      it: 'Il patto di pace consente la costruzione di mulini a risarcimento dei danni del taglio. Non precisa la data dei lavori né il tracciato delle nuove sponde.',
    },
  },
  moineBrenta: {
    title: 'Moine, Corrò and Primon, Paesaggi artificiali a Venezia (2017), §9.2, pp. 208–211',
    url: 'https://iris.unive.it/retrieve/e4239ddc-99b2-7180-e053-3705fe0a3322/mira-libro-cianografica-compressed.pdf',
    note: {
      en: 'The authors place the first written reference to the cut in 1143–1146. This range dates the record.',
      it: 'Gli autori collocano la prima menzione scritta del taglio nel 1143–1146. L’intervallo si riferisce al documento.',
    },
  },
  torcelloRenewal1008: {
    title: 'John the Deacon, Istoria Veneticorum, ed. Monticolo (1890), p. 171',
    url: 'https://archive.org/details/cronachevenezian00mont/page/171/mode/1up',
    note: {
      en: 'John writes that in 1008 Doge Pietro II had the house and church of Santa Maria renewed when his son Orso became bishop. Lorenzoni identifies the church as the cathedral of Torcello.',
      it: 'Giovanni scrive che nel 1008 il doge Pietro II fece rinnovare la casa e la chiesa di Santa Maria quando suo figlio Orso divenne vescovo. Lorenzoni identifica la chiesa con la cattedrale di Torcello.',
    },
  },
  lorenzoniTorcello: {
    title: 'Lorenzoni, I principali monumenti architettonici, Storia di Venezia (1992), section Torcello',
    url: 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/',
    note: {
      en: 'Lorenzoni reads the standing cathedral as the Orseolo work of 1008, carried on and raised under Bishop Vitale, who held the see until about the middle of the 11th century.',
      it: 'Lorenzoni legge la cattedrale conservata come l’opera orseoliana del 1008, proseguita e sopraelevata sotto il vescovo Vitale, che resse la sede fino a circa la metà dell’XI secolo.',
    },
  },
  housleyFloors: {
    title: 'Housley, Ammerman and McClennen (2004), That Sinking Feeling, pp. 142, 147–148',
    url: 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf',
    note: {
      en: 'Floors stood at least 1 m above the mean sea level of their time: a building rule, not a measured level.',
      it: 'I pavimenti stavano almeno 1 m sopra il livello medio del mare del loro tempo: una regola costruttiva, non una quota misurata.',
    },
  },
  torcelloBaptistery: {
    title: 'Calaon, Torcello Scavata 2 (2014), § 2.1.2, pp. 36–37',
    url: 'https://iris.unive.it/handle/10278/43962',
    note: {
      en: 'Excavations date the first baptistery, whose remains lie in front of the cathedral, to the late seventh or early eighth century.',
      it: 'Gli scavi datano alla fine del VII o all’inizio dell’VIII secolo il primo battistero, i cui resti si trovano davanti alla cattedrale.',
    },
  },
  torcelloChurchSequence: {
    title: 'Calaon, Torcello Scavata 2 (2014), § 2.1.2, pp. 36–37',
    url: 'https://iris.unive.it/handle/10278/43962',
    note: {
      en: 'Excavations found the cocciopesto floor of the first church and date it and the first baptistery to the late seventh or early eighth century.',
      it: 'Gli scavi hanno trovato il pavimento in cocciopesto della prima chiesa e la datano, con il primo battistero, alla fine del VII o all’inizio dell’VIII secolo.',
    },
  },
  venturiTorcelloPhases: {
    title: 'Venturi, Opus sectile pavimentale, medieval building phases of Santa Maria Assunta (2018), pp. 6–9',
    url: 'https://unitesi.unive.it/retrieve/3703baf4-f8b2-461d-9277-d98cebe97af6/989193-1218175.pdf',
    note: {
      en: 'Venturi summarizes the excavated cocciopesto floor of the first church, the mosaic floor raised over it under Bishop Deusdedit II (864–867) and the later medieval rebuilding.',
      it: 'Venturi riassume i dati di scavo sul pavimento in cocciopesto della prima chiesa, sul pavimento a mosaico rialzato sopra di esso sotto il vescovo Deusdedit II (864–867) e sulla successiva ricostruzione medievale.',
    },
  },
  torcelloCampanileRecord: {
    title: 'Catalogo generale dei beni culturali, campanile, Torcello (record CRV-A_0001706, Regione Veneto)',
    url: 'https://catalogo.beniculturali.it/detail/Veneto/ArchitecturalOrLandscapeHeritage/CRV-A_0001706',
    note: {
      en: 'The regional record assigns the construction of the whole tower to the 11th century, after Lorenzetti (1939); no stage is dated separately.',
      it: 'La scheda regionale assegna la costruzione dell’intera torre all’XI secolo, dopo Lorenzetti (1939); nessuna fase è datata a parte.',
    },
  },
  cornerSantaFosca1011: {
    title: 'Corner · Ecclesiae Torcellanae I, p. 93',
    url: 'https://api.onb.ac.at/iiif/image/v3/108F0EAF/uk4nGb4nbnBnnmaq/full/1600,/0/default.jpg',
    note: {
      en: 'Maria and Bona gave their share of land and marshes at Rugia to Santa Fosca. The deed of January 1011/12 gives no site or plan for the church.',
      it: 'Maria e Bona donarono la loro parte di terre e paludi a Rugia a Santa Fosca. L’atto del gennaio 1011/12 non indica né il sito né la pianta della chiesa.',
    },
  },
}

export const rivoalto540Limit = {
  en: 'The terrain shows schematic tidal ground. The water scenarios vary model classes. The drawn shores, channel courses and local elevations are unresolved. Excavation indicates possible early activity at Olivolo, with a contested date. The central scene shows no reconstructed settlement at this date.',
  it: 'Il terreno rappresenta in modo schematico un ambiente di marea. Gli scenari del livello del mare cambiano le classi del modello. Restano incerti il tracciato delle rive e dei canali e le quote locali. Gli scavi indicano una possibile frequentazione antica a Olivolo, di datazione discussa. Per questa data la scena del centro non ricostruisce insediamenti.',
}
