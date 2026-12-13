// Evidence for the San Marco models drawn from 1500 (src/landmark-doges-palace.js and src/landmark-basilica.js).
import { addReference, bilingual as bi } from './evidence-sources.js'
import './pipeline-evidence.js'
import { basilicaId, dogesPalaceId, loggettaId, piazzettaColumnsId } from './san-marco-models.js'
import { editionTable } from './evidence-editions.js'

// The city editions with their years: the models take their state by year (src/landmark-doges-palace.js, src/landmark-piazzetta.js).
const years = new Map(editionTable.map(({ id, year }) => [id, year]))
const sighs = addReference('ponte-dei-sospiri-itwiki', 'Ponte dei Sospiri', 'Wikipedia (it)',
  'https://it.wikipedia.org/wiki/Ponte_dei_Sospiri', {
    rights: bi('Secondary account cited for the date and position of the bridge.', 'Fonte secondaria citata per la data e la posizione del ponte.'),
  })
const prisons = addReference('palazzo-ducale-muve-prigioni', 'Le Prigioni', 'Fondazione Musei Civici di Venezia',
  'https://palazzoducale.visitmuve.it/percorsi-e-collezioni/le-prigioni/', {
    rights: bi('Cited for the date of the Ponte dei Sospiri.', 'Citata per la data del Ponte dei Sospiri.'),
  })

const chronology = addReference('san-marco-procuratoria-chronology', 'Essential Chronology', 'Procuratoria di San Marco',
  'https://www.basilicasanmarco.it/en/essential-chronology/', {
    rights: bi('Cited for the dates of the basilica’s phases.', 'Citata per le date delle fasi della basilica.'),
  })
const facades = addReference('san-marco-procuratoria-facades', 'La decorazione delle facciate', 'Procuratoria di San Marco',
  'https://www.basilicasanmarco.it/basilica/scultura-2/la-decorazione-delle-facciate/', {
    rights: bi('Cited for the marble revetment and sculpture of the fronts.', 'Citata per il rivestimento marmoreo e le sculture dei fronti.'),
  })

const columnsHistory = addReference('piazzetta-columns-enwiki', 'Columns of San Marco and San Todaro', 'Wikipedia',
  'https://en.wikipedia.org/wiki/Columns_of_San_Marco_and_San_Todaro', {
    rights: bi('Secondary account cited for the two dates proposed for the columns.', 'Fonte secondaria citata per le due datazioni proposte per le colonne.'),
  })
const columnsMaterials = addReference('piazzetta-columns-itwiki', 'Colonne di San Marco e San Todaro', 'Wikipedia (it)',
  'https://it.wikipedia.org/wiki/Colonne_di_San_Marco_e_San_Todaro', {
    rights: bi('Secondary account cited for the stones, the figures and which column stands on which side.', 'Fonte secondaria citata per le pietre, le figure e il lato su cui sta ciascuna colonna.'),
  })
const loggettaPage = addReference('loggetta-procuratoria', 'La Loggetta', 'Procuratoria di San Marco',
  'https://www.basilicasanmarco.it/basilica/campanile-2/la-loggetta/', {
    rights: bi('Cited for the Loggetta’s dates, form and rebuilding.', 'Citata per le date, la forma e la ricostruzione della Loggetta.'),
  })

/** @param {string} grade @param {string[]} sourceIds @param {{en: string, it: string}} note */
const attribute = (grade, sourceIds, note) => ({ grade, sourceIds, note })

function palaceEvidence(eraId) {
  const modern = eraId === '1997' || eraId === 'today'
  const outline = modern ? ['osm-138803915', 'today'] : ['osm-138803915', 'cadastre-1808', 'muve-guide']
  const placement = eraId === 'today'
    ? bi('The wings follow OpenStreetMap way 138803915 and its building parts. The enclosed Ponte dei Sospiri follows the mapped crossing between the palace and the New Prisons.',
      'Le ali seguono l’elemento lineare 138803915 di OpenStreetMap e le sue parti. Il passaggio coperto del Ponte dei Sospiri segue il tracciato cartografico fra il palazzo e le Prigioni Nuove.')
    : modern ? bi('The wings follow the outlines of OpenStreetMap way 138803915 and its building parts.',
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
  // The model draws the Ponte dei Sospiri from 1603, the later end of the encyclopaedia's 1600–1603.
  const bridge = Number(years.get(eraId)) >= 1603
  const sourceIds = [...new Set([...outline, 'arpav-ctrn-edifici', 'muve-history', ...appearance.sourceIds, ...(eraId !== '1500' ? [prisons, sighs] : [])])]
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
    date: attribute('B', ['muve-history', 'muve-guide', ...(eraId !== '1500' ? [prisons, sighs] : [])], eraId === '1500'
      ? bi('MUVE dates the basin wing from 1340, the Piazzetta wing from 1424 and the Porta della Carta to its completion by the Bon. In 1500 the canal wing was being rebuilt after the 1483 fire, so its finished mass stands in, without its front.',
        'MUVE data l’ala sul bacino dal 1340, l’ala sulla Piazzetta dal 1424 e la Porta della Carta al suo completamento a opera dei Bon. Nel 1500 l’ala sul rio era in ricostruzione dopo l’incendio del 1483, perciò il suo volume compiuto la sostituisce, senza il fronte.')
      : !bridge ? bi('MUVE dates the basin wing from 1340, the Piazzetta wing from 1424 and the canal wing to 1483–1565. In 1600 the New Prisons were still rising across the Rio di Palazzo, and the Ponte dei Sospiri, dated 1600–1603 by the Italian encyclopaedia and 1614 by MUVE, is not drawn.',
        'MUVE data l’ala sul bacino dal 1340, l’ala sulla Piazzetta dal 1424 e l’ala sul rio al 1483–1565. Nel 1600 le Prigioni Nuove erano ancora in costruzione oltre il Rio di Palazzo, e il Ponte dei Sospiri, datato al 1600–1603 dalla voce enciclopedica italiana e al 1614 da MUVE, non è disegnato.')
      : bi('MUVE dates the basin wing from 1340, the Piazzetta wing from 1424 and the canal wing to 1483–1565. The Ponte dei Sospiri joined the palace to the New Prisons by 1614, the date MUVE gives; the Italian encyclopaedia entry dates it to 1600–1603. Its form is drawn schematically.',
        'MUVE data l’ala sul bacino dal 1340, l’ala sulla Piazzetta dal 1424 e l’ala sul rio al 1483–1565. Il Ponte dei Sospiri collegò il palazzo alle Prigioni Nuove entro il 1614, data indicata da MUVE; la voce enciclopedica italiana lo data al 1600–1603. La sua forma è resa in modo schematico.')),
  }
  return {
    id: dogesPalaceId, area: 'san-marco', state: 'present',
    form: bridge ? bi('Doge’s Palace and Ponte dei Sospiri', 'Palazzo Ducale e Ponte dei Sospiri') : bi('Doge’s Palace', 'Palazzo Ducale'),
    note: bi('The model draws the Gothic fronts on the basin and the Piazzetta, the Renaissance front on the Rio di Palazzo and the Porta della Carta over the wings’ surveyed outlines and eaves.',
      'Il modello disegna i fronti gotici sul bacino e sulla Piazzetta, il fronte rinascimentale sul Rio di Palazzo e la Porta della Carta sulle sagome e sulle gronde rilevate delle ali.'),
    attributes, sourceIds, events: [],
  }
}

function basilicaEvidence(eraId) {
  const modern = eraId === '1997' || eraId === 'today'
  const placement = modern
    ? bi('The body keeps the mapped OpenStreetMap parts of the church, and the domes and the west front stand on their outlines.',
      'Il corpo conserva le parti della chiesa cartografate in OpenStreetMap, e le cupole e la facciata occidentale ne seguono le sagome.')
    : bi('The present outline is carried back. No cited source dates a change to it after 1500.',
      'La sagoma attuale è riportata indietro. Nessuna fonte citata data una sua modifica dopo il 1500.')
  const views = eraId === '1500' ? ['san-marco-bellini-1496', '1500'] : eraId === 'c1729' ? ['campanile-canaletto'] : []
  const appearance = views.length
    ? attribute('B', [...views, facades], bi(
      `${eraId === '1500' ? 'Bellini’s Procession of 1496 shows' : 'Canaletto’s view of the Piazza towards the basilica shows'} the west front: five portals with mosaic lunettes, the four horses on the terrace, five upper arches under ogee crowns with statues and pinnacles, and the raised domes. The column clusters, mosaics and sculpture are drawn schematically.`,
      `${eraId === '1500' ? 'La Processione di Bellini del 1496 mostra' : 'La veduta di Canaletto della Piazza verso la basilica mostra'} la facciata occidentale: cinque portali con lunette a mosaico, i quattro cavalli sulla terrazza, cinque arconi superiori sotto coronamenti inflessi con statue e pinnacoli, e le cupole rialzate. I gruppi di colonne, i mosaici e le sculture sono resi in modo schematico.`))
    : attribute('C', ['campanile-canaletto', facades], bi(
      'The west front is carried from Canaletto’s view of the Piazza: no cited source dates a change to its form since. The column clusters, mosaics and sculpture are schematic.',
      'La facciata occidentale è ripresa dalla veduta di Canaletto della Piazza: nessuna fonte citata data un mutamento della sua forma da allora. I gruppi di colonne, i mosaici e le sculture sono schematici.'))
  const attributes = {
    position: attribute(modern ? 'B' : 'C', ['today'], placement),
    footprint: attribute(modern ? 'B' : 'C', ['today'], placement),
    height: attribute('C', ['today'], bi(
      'The heights follow the OpenStreetMap parts: 30 m to the drums, 41 m to the outer domes and 45 m to the central one, and 13 m to the terrace over the narthex. The lanterns and crosses are schematic.',
      'Le altezze seguono le parti di OpenStreetMap: 30 m ai tamburi, 41 m alle cupole esterne e 45 m a quella centrale, e 13 m alla terrazza sopra il nartece. Le lanterne e le croci sono schematiche.')),
    roof: attribute('C', [chronology, 'today'], bi(
      'The five raised outer domes are drawn in lead on their drums, as the Procuratoria dates the lead-covered timber shells to the 13th century. Their profile follows the atlas’s c. 1346 model.',
      'Le cinque cupole esterne rialzate sono rese in piombo sui loro tamburi, poiché la Procuratoria data al XIII secolo le sovracupole lignee rivestite di piombo. Il profilo segue il modello dell’atlante del 1346 circa.')),
    appearance,
    date: attribute('B', [chronology], bi(
      'The church was consecrated in 1094. The Procuratoria dates the raised outer domes to the 13th century and the Gothic crowning of the fronts to the turn of the 15th century. The horses were taken to Paris in 1797 and returned in 1815, between these editions.',
      'La chiesa fu consacrata nel 1094. La Procuratoria data le cupole esterne rialzate al XIII secolo e il coronamento gotico dei fronti al passaggio al XV secolo. I cavalli furono portati a Parigi nel 1797 e tornarono nel 1815, tra queste edizioni.')),
  }
  return {
    id: basilicaId, area: 'san-marco', state: 'present',
    form: bi('Basilica di San Marco', 'Basilica di San Marco'),
    note: bi('The mapped body stands in marble under lead. The model adds the five outer domes and the west front’s portals, terrace, horses and Gothic crowning.',
      'Il corpo cartografato è reso in marmo sotto il piombo. Il modello aggiunge le cinque cupole esterne e, sulla facciata occidentale, i portali, la terrazza, i cavalli e il coronamento gotico.'),
    attributes,
    sourceIds: [...new Set(Object.values(attributes).flatMap(({ sourceIds }) => sourceIds))],
    events: [],
  }
}

/** @param {string} id @param {{en: string, it: string}} form @param {{en: string, it: string}} note @param {Record<string, ReturnType<typeof attribute>>} attributes */
const record = (id, form, note, attributes) => ({
  id, area: 'san-marco', state: 'present', form, note, attributes,
  sourceIds: [...new Set(Object.values(attributes).flatMap(({ sourceIds }) => sourceIds))], events: [],
})

function columnsEvidence() {
  const placement = bi('OpenStreetMap places both columns; the lion’s column stands on the palace side and San Todaro’s on the Library side, as the sources say.',
    'OpenStreetMap colloca entrambe le colonne; quella del leone sta dal lato del palazzo e quella di San Todaro dal lato della Biblioteca, come dicono le fonti.')
  return record(piazzettaColumnsId, bi('Columns of San Marco and San Todaro', 'Colonne di San Marco e San Todaro'),
    bi('Two monolithic shafts on stepped bases carry the bronze lion of Saint Mark and the marble Saint Theodore.',
      'Due fusti monolitici su basi a gradini reggono il leone bronzeo di San Marco e il San Teodoro in marmo.'), {
      position: attribute('C', ['today', columnsMaterials], placement),
      footprint: attribute('C', ['today', columnsMaterials], placement),
      height: attribute('C', [columnsMaterials], bi('No cited source measures the columns, so the 10 m shafts, their bases and the figures are proportioned schematically.',
        'Nessuna fonte citata misura le colonne, perciò i fusti di 10 m, le basi e le figure sono proporzionati in modo schematico.')),
      roof: attribute('N', [columnsMaterials], bi('A column has no roof.', 'Una colonna non ha copertura.')),
      appearance: attribute('C', [columnsMaterials], bi('The stones of the shafts, bases and capitals and the figures follow the Italian encyclopaedia entry. Their colours are illustrative.',
        'Le pietre di fusti, basi e capitelli e le figure seguono la voce enciclopedica italiana. I colori sono indicativi.')),
      date: attribute('C', [columnsHistory], bi('The columns were raised either in 1172–1177 or around 1268; both dates fall before 1500.',
        'Le colonne furono innalzate nel 1172–1177 oppure intorno al 1268; entrambe le date precedono il 1500.')),
    })
}

function loggettaEvidence(eraId) {
  const modern = eraId === '1997' || eraId === 'today'
  const rebuilt = eraId === '1913' || modern
  // The podium and portals date from 1663 and Gai's gate from 1735–37 (src/landmark-piazzetta.js).
  const podium = Number(years.get(eraId)) >= 1663
  const gate = Number(years.get(eraId)) >= 1737
  const placement = podium ? bi('The Loggetta stands against the east face of the Campanile on the outline OpenStreetMap maps, with its podium in front.',
    'La Loggetta si addossa alla faccia est del Campanile sulla sagoma cartografata da OpenStreetMap, con il podio davanti.')
    : bi('The Loggetta stands against the east face of the Campanile on the outline OpenStreetMap maps.',
      'La Loggetta si addossa alla faccia est del Campanile sulla sagoma cartografata da OpenStreetMap.')
  return record(loggettaId, rebuilt ? bi('Loggetta, rebuilt in 1912', 'Loggetta, ricostruita nel 1912') : bi('Loggetta', 'Loggetta'),
    podium ? bi('Sansovino’s Loggetta: three arches between paired columns, an attic with reliefs and a balustraded podium.',
      'La Loggetta del Sansovino: tre arcate tra colonne binate, un attico con rilievi e un podio con balaustra.')
      : bi('Sansovino’s Loggetta: three open arches between paired columns and an attic with reliefs, before the podium of 1663.',
        'La Loggetta del Sansovino: tre arcate aperte tra colonne binate e un attico con rilievi, prima del podio del 1663.'), {
      position: attribute(modern ? 'B' : 'C', ['today', loggettaPage], placement),
      footprint: attribute(modern ? 'B' : 'C', ['today', loggettaPage], placement),
      height: attribute('C', ['today'], bi('The 9.6 m top follows the 9 m OpenStreetMap height and the crowning balustrade. The levels of the order and attic are schematic.',
        'La sommità di 9,6 m segue l’altezza di 9 m di OpenStreetMap e la balaustra di coronamento. Le quote dell’ordine e dell’attico sono schematiche.')),
      roof: attribute('C', [loggettaPage], bi('A flat top behind the crowning balustrade, which the Procuratoria does not describe.',
        'Una copertura piana dietro la balaustra di coronamento, che la Procuratoria non descrive.')),
      appearance: attribute('C', [loggettaPage], podium ? bi(
        `The Procuratoria describes three great arches with composite columns, four niches with bronze statues, marble reliefs and the balustraded podium opened in 1663, when the side arches became portals.${gate ? ' Antonio Gai’s bronze gate closes the podium from 1735–37.' : ''}${rebuilt ? ' Since the 1912 rebuilding the side walls are faced with marble.' : ' The side walls are brick until the 1912 rebuilding.'}`,
        `La Procuratoria descrive tre grandi arcate con colonne d’ordine composito, quattro nicchie con statue in bronzo, rilievi in marmo e il podio con balaustra aperto nel 1663, quando le arcate laterali divennero portali.${gate ? ' Il cancello in bronzo di Antonio Gai chiude il podio dal 1735–37.' : ''}${rebuilt ? ' Dalla ricostruzione del 1912 i fianchi sono rivestiti di marmo.' : ' I fianchi sono in laterizio fino alla ricostruzione del 1912.'}`)
        : bi('The Procuratoria describes three great arches with composite columns, four niches with bronze statues and marble reliefs. Before 1663 the three arches stood open and there was no podium, so neither the podium nor the portals of 1663 are drawn. The side walls are brick until the 1912 rebuilding.',
          'La Procuratoria descrive tre grandi arcate con colonne d’ordine composito, quattro nicchie con statue in bronzo e rilievi in marmo. Prima del 1663 le tre arcate erano aperte e il podio non esisteva, perciò né il podio né i portali del 1663 sono disegnati. I fianchi sono in laterizio fino alla ricostruzione del 1912.')),
      // Before the podium, in c. 1600, the date follows the event register, which grades the Procuratoria's account C
      // because no primary record is linked (research/data/period-city/events.json, loggetta-built).
      date: attribute(podium ? 'B' : 'C', [loggettaPage], rebuilt
        ? bi('Built in 1537–1549, buried by the Campanile’s collapse on 14 July 1902 and rebuilt with its own material by 1912.',
          'Costruita nel 1537–1549, sepolta dal crollo del Campanile il 14 luglio 1902 e ricostruita con il suo materiale entro il 1912.')
        : podium ? bi('Built in 1537–1549; the podium dates from 1663.', 'Costruita nel 1537–1549; il podio risale al 1663.')
          : bi('Built in 1537–1549, by the Procuratoria’s account; the event register grades the date C, as no primary record of the building is linked (loggetta-built). The podium of 1663 came later.',
            'Costruita nel 1537–1549, secondo la Procuratoria; il registro degli eventi dà alla data il grado C, perché non è collegato alcun documento primario della costruzione (loggetta-built). Il podio del 1663 venne dopo.')),
    })
}

/** The evidence of a San Marco model in a city edition, if `id` is one. @param {string} eraId @param {string} id */
export function sanMarcoModelEvidence(eraId, id) {
  if (!years.has(eraId)) return undefined
  if (id === dogesPalaceId) return palaceEvidence(eraId)
  if (id === basilicaId) return basilicaEvidence(eraId)
  if (id === piazzettaColumnsId) return columnsEvidence()
  if (id === loggettaId && eraId !== '1500') return loggettaEvidence(eraId)
  return undefined
}
