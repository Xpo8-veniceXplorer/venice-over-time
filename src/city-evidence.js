import { eufemiaBellTowerId, giudeccaEarlyFrontage, giudeccaEarlyFrontageSources } from './giudecca-early-frontage-evidence.js'
import { sanLorenzo1500, sanLorenzoDeck } from './san-lorenzo-evidence.js'
import { cadastre1808 } from './cadastre-1808.js'
import sanPoloRoof from '../research/data/district-work/san-polo-today-roof.json' with { type: 'json' }
import ponteScuole from '../research/data/district-work/giudecca-today-ponte-scuole.json' with { type: 'json' }
import { cannaregioTodayEvidence, cannaregioTodayFeatureIds } from './cannaregio-today-evidence.js'
import { castelloTodayEvidence, castelloTodayWallIds } from './castello-today-evidence.js'
import { giudeccaTodayEvidence, giudeccaTodayFeatureIds } from './giudecca-today-evidence.js'
import { balbiEvidenceFor, balbiId } from './balbi-evidence.js'
import { cityPavingAttributes, cityPavingFor, cityPavingId, cityPavingLabel } from './city-paving.js'
import { cityGardenEvidence } from './city-gardens.js'
import { cityCemeteryEvidence } from './city-cemetery.js'
import { buranoTorcelloEvidence } from './burano-torcello-evidence.js'
import { santAndreaFortEvidence } from './sant-andrea-fort-evidence.js'
import { santErasmoWorkEvidence } from './sant-erasmo-works-evidence.js'
import { areaReview } from './area-review.js'
import { islandAreas, islandCoverage, islandRevisions } from './island-evidence.js'
import { minorIslandsEvidence } from './minor-islands-evidence.js'
import { lidoEvidence } from './lido-evidence.js'
export { reviewStages } from './area-review.js'
import { addReference, bilingual as bi, evidenceSources } from './evidence-sources.js'
import sanPoloMarket from '../research/data/san-polo-market-c1729.json' with { type: 'json' }
import { sites, siteEvidence, rialtoToday, positionSources, placeEvents, editionPlaceEvents, detailedSiteIds, campanile1886Photo, campanile1886Note, sanStaeRebuilt } from './evidence-landmarks.js'
import { revisions as cityRevisions, modeledVolumes } from './evidence-revisions.js'
import { campanile1913Dimensions, landmarkDepictions, landmarkResearch, salute1913DrumEvidence, saluteTodayDrumEvidence } from './landmark-references.js'
import { giudecca1997FeatureIds, giudeccaEvidence } from './giudecca-evidence.js'
import { dieciSaviChimney } from './dieci-savi-chimney.js'
import { doganaEvidence, doganaEvidenceFor } from './dogana-c1729-evidence.js'
import { carminiEdition, carminiEvidence, carminiTowerId } from './carmini-1846-evidence.js'
import { fondacoTurchiEdition, fondacoTurchiEvidence, fondacoTurchiId } from './fondaco-turchi-evidence.js'
import { fondaco1913Evidence } from './fondaco-1913-evidence.js'
import { ordinaryReviewRecord, ordinaryReviewSource } from './ordinary-review.js'
import { clockTower1500Id, procuratie1500Id } from './san-marco-1500-landmarks.js'
import { piazzaTodayEvidence, piazzaTodayIds } from './piazza-today-evidence.js'
import { sanMarcoModelEvidence } from './san-marco-evidence.js'
import { santaLuciaFrontageEvidence } from './santa-lucia-frontage-evidence.js'
import { alaNapoleonicaId, alaNapoleonicaSourceId, alaNapoleonicaSourceUrl } from './ala-napoleonica-1913.js'
import { railwayOpeningEvidence } from './railway-1846-evidence.js'
import { frari1913Edition, frari1913Evidence, frari1913Id } from './frari-1913-evidence.js'
import { muranoDonatoEvidence } from './murano-evidence.js'
import { sanGiorgioCrossingEvidence, sanGiorgioCrossingId } from './san-giorgio-1913-evidence.js'
import { zeccaCourt } from './zecca-c1886.js'
import { alaNapoleonica1886Evidence } from './ala-napoleonica-c1886.js'

import { editionSlot, editionTable, evidenceAttributes, evidenceEditionIds } from './evidence-editions.js'
import { c1600Surface, c1600Surfaces } from './c1600-cards.js'
import { uniqueLinks } from './event-citations.js'

export { evidenceAttributes, evidenceEditionIds, evidenceSources, detailedSiteIds }
// The island areas' dated surfaces join the city's here rather than in evidence-revisions.js, which the startup
// script loads: the island inputs then load only with the inspector (test/startup-bundle.test.js).
const revisions = { ...cityRevisions, ...islandRevisions }

const eufemiaPlan = 'giudecca-eufemia-tower-plan'
const { title: towerPlanTitle, url: towerPlanUrl } = giudeccaEarlyFrontageSources[eufemiaPlan]
addReference(eufemiaPlan, towerPlanTitle.en, 'OpenStreetMap', towerPlanUrl, {
  title: towerPlanTitle, record: '410344947 v1', acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
  limits: bi('Maps the standing tower. Placement and width in 1500 are approximate.',
    'Cartografa il campanile attuale. Posizione e larghezza nel 1500 sono approssimative.'),
})

const campanile1852Height = addReference('campanile-selvatico-lazari-1852',
  'Selvatico and Lazari · Guida artistica e storica di Venezia (1852), p. 44', 'Internet Archive',
  'https://archive.org/details/guidaartisticae00selvgoog/page/n59/mode/1up', {
    record: '1852 · p. 44', publication: bi('1852', '1852'), acquisition: 'inspected', rights: bi('Public domain', 'Pubblico dominio'),
    limits: bi('The guide states the total height of the old campanile as 98.6 m and its width as 12.8 m, tapering by about 1 m to the belfry. It gives no levels for the belfry, attic or spire and does not say whether the total includes the angel.',
      'La guida indica per il vecchio campanile un’altezza totale di 98,6 m e una larghezza di 12,8 m. Il campanile si rastrema di circa 1 m fino alla cella. La guida non indica le quote della cella, dell’attico e della cuspide né precisa se l’altezza comprenda l’angelo.'),
  })

// Reviewed in PR #204 against Squassina 2011, pp. 267–269, fig. 24a: evidence only, no assigned finish.
export const botera1500Appearance = {
  wallId: 'osm-19269990-8886bd4e0fbc6eb1',
  facadeId: 'botera-1500-west-edge',
  endpoints: [[12.342281341552734,45.43860145306789],[12.342243790626526,45.43849511803856]],
  grade: 'D',
  sourceIds: ['botera-squassina', 'botera-gallery'],
  note: bi(
    'Corte Botera 6281/A: this note concerns only the west courtyard first-floor bay, not every facade of this building. B: the registered surviving bay and geometric plaster remnant. C: its relative pre-1500 phase, attributed to an early Gothic alteration, not an application year. D: actual exposure in 1500, original finish, pigment, colour and measured extent remain unresolved. No wall finish is assigned for this edition; newly coloured wall coverage is 0 m². Faint red traces describe the photographed remnant only; the nearby pink render is a different surface.',
    'Corte Botera 6281/A: questa nota riguarda solo la campata del primo piano sul lato ovest del cortile, non tutti i prospetti dell’edificio. B: la campata identificata e il resto geometrico d’intonaco conservato. C: la fase relativa anteriore al 1500, attribuita a una trasformazione del primo periodo gotico, non un anno di applicazione. D: restano da accertare l’effettiva esposizione nel 1500, la finitura originaria, il pigmento, il colore e l’estensione misurata. Per questa edizione non viene assegnata una finitura alla parete; la superficie di parete colorata aggiunta è 0 m². Le deboli tracce rosse descrivono solo il resto fotografato; l’intonaco rosa vicino appartiene a un’altra superficie.',
  ),
}
addReference('botera-squassina', 'Squassina 2011 · pp. 267–269, fig. 24a', 'Arqueología de la Arquitectura',
  'https://arqarqt.revistas.csic.es/index.php/arqarqt/article/download/137/131#page=30', {
    limits: bi('Relative phase attribution; exposure in 1500 and original pigment are unresolved.',
      'Attribuzione di fase relativa; esposizione nel 1500 e pigmento originario da accertare.'),
  })
addReference('botera-gallery', 'Bussolin · Corte Botera · DSC_0061 / DSC_0070', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=37684', {
    limits: bi('Surviving bay registration only; no dated coat sequence or calibrated patch boundaries.',
      'Solo identificazione della campata conservata; mancano una sequenza datata degli strati e limiti misurati del resto.'),
  })

/** @type {Record<string, {en: string, it: string}>} */
const ordinaryNotes = {
  '1500': bi('Roof units grouped from the 1808 parcels give the block pattern, with modern outlines where the register has none. Views inform some relative silhouettes.', 'Le unità di copertura raggruppate dalle particelle del 1808 danno la trama degli isolati, con sagome moderne dove il catasto non ne ha. Le vedute documentano alcuni profili relativi.'),
  c1600: bi('Built back from c. 1729: the roof units of the 1808 parcels and the modern outlines stand where they stand in c. 1729, except inside the sites of dated changes after 1600, which keep their 1500 state, and the works under way in 1600, which are marked as sites. Scolari’s plan of 1603–1655 is the comparison.', 'Ricostruzione a ritroso dal 1729 circa: le unità di copertura delle particelle del 1808 e le sagome moderne stanno dove stanno nel 1729 circa, tranne nei siti dei cambiamenti datati dopo il 1600, che mantengono lo stato del 1500, e nei cantieri aperti nel 1600, segnati come siti. La pianta di Scolari del 1603–1655 è il termine di confronto.'),
  c1729: bi('Roof units grouped from the 1808 parcels give the block pattern, with modern outlines where the register has none. Ughi provides district-scale context.', 'Le unità di copertura raggruppate dalle particelle del 1808 danno la trama degli isolati, con sagome moderne dove il catasto non ne ha. Ughi offre il contesto a scala di quartiere.'),
  '1846': bi('Ordinary forms use the 1808 parcel outlines with selected dated changes, and modern outlines where the register has none. Austrian sheets and local height checks remain to be reconciled.', 'Le forme ordinarie usano le sagome delle particelle del 1808 con alcune modifiche datate, e sagome moderne dove il catasto non ne ha. Restano da verificare i fogli austriaci e le altezze locali.'),
  c1863: bi('Ordinary forms use the 1808 parcel outlines, and modern outlines where the register has none. Confirm corrections to cadastral parcels and the heights of unchanged buildings.', 'Le forme ordinarie usano le sagome delle particelle del 1808, e sagome moderne dove il catasto non ne ha. Verificare le rettifiche catastali e le altezze degli edifici rimasti invariati.'),
  c1886: bi('Ordinary forms use the 1808 parcel outlines, and modern outlines where the register has none. Confirm building changes on correction sheets and dated views.', 'Le forme ordinarie usano le sagome delle particelle del 1808, e sagome moderne dove il catasto non ne ha. Verificare le modifiche edilizie su fogli di rettifica e vedute datate.'),
  '1913': bi('Ordinary forms use the 1808 parcel outlines, and modern outlines where the register has none. Verify changes through the last cadastral corrections and dated photography.', 'Le forme ordinarie usano le sagome delle particelle del 1808, e sagome moderne dove il catasto non ne ha. Verificare le modifiche con le ultime rettifiche catastali e la fotografia datata.'),
  '1997': bi('Ordinary forms use modern outlines. Landsat supports broad land extent. Building outlines and heights need near-date aerial checks.', 'Le forme ordinarie usano sagome moderne. Landsat documenta l’estensione generale delle terre. Edifici e altezze richiedono verifiche su riprese prossime alla data.'),
  today: bi('Ordinary forms combine OpenStreetMap with ARPAV building outlines and eaves. Regional survey dates vary. Inspect an individual building to distinguish a reused measurement from estimated massing.', 'Le forme ordinarie combinano OpenStreetMap con sagome e quote di gronda ARPAV. Le date di rilievo variano. Selezionando un edificio si distinguono le misure riutilizzate dalle stime dei volumi.'),
}

// Held-out P90 of the 1808 parcel vectors against the regional building survey, by area, from
// research/data/survey-residuals.json (parcels1808). The figures are copied here, so the bundle does not carry that
// file, and test/footprint-error-notes.test.js keeps them equal.
const parcel1808P90 = { cannaregio: 3.87, castello: 4.41, dorsoduro: 3.66, 'san-marco': 4.58, 'san-polo': 2.75, 'santa-croce': 4.39 }

/** The measured footprint error of an area's 1808 parcels, for its 1500–1913 coverage notes. */
function footprintErrorNote(areaId, name) {
  const p90 = parcel1808P90[areaId]
  if (p90 === undefined) {
    return bi(`The 1808 parcel vectors have no buildings on ${name}, so this area has no measured footprint error.`,
      `I vettori delle particelle del 1808 non contengono edifici alla ${name}, perciò per quest’area non c’è nessun errore misurato delle sagome.`)
  }
  return bi(`In ${name}, 90% of the checked 1808 parcel outlines lie within ${p90.toFixed(2)} m of the regional building survey; the target is 3 m. The check uses houses unchanged since 1808 that were left out of the fit, so it does not establish the error across the whole area.`,
    `A ${name} il 90% delle sagome di particelle del 1808 controllate dista al massimo ${p90.toFixed(2).replace('.', ',')} m dal rilievo edilizio regionale; l’obiettivo è 3 m. Il controllo usa case invariate dal 1808 escluse dall’adattamento, e non stabilisce quindi l’errore sull’intera area.`)
}

const openDeck = bi('The bridge deck is open, so it has no roof.', 'L’impalcato del ponte è scoperto e non ha copertura.')
const openChannel = bi('The structure is absent in this edition, and the open channel has no height or roof.',
  'In questa edizione la struttura è assente e il canale aperto non ha altezza né copertura.')
const openSurface = bi('This revision is an open surface of water, ground, paving, deck or track, so it has no roof.',
  'Questa revisione è una superficie scoperta d’acqua, di terreno, di pavimentazione, di passerella o di binari, perciò non ha copertura.')

const gambaraWallId = 'osm-19269730-c4878cc25064f2d5'
const feniceStageHouseId = 'osm-813451654'
const feniceChronology = addReference('fenice-reconstruction-chronology', 'La Fenice and Malibran history', 'Fondazione Teatro La Fenice',
  'https://www.teatrolafenice.it/en/la-fenice-foundation/la-fenice-malibran-history/', {
    acquisition: 'inspected',
    limits: bi('The theatre’s chronology lists the reconstruction of the scenic tower with a new stage machine among the rebuilding works. It records the second contract, awarded on 5 October 2001, the reopening on 14 December 2003 and final delivery on 8 May 2004. It gives no height for the tower.',
      'La cronologia del teatro elenca la ricostruzione della torre scenica con una nuova macchina scenica tra i lavori di ricostruzione. Registra il secondo appalto, aggiudicato il 5 ottobre 2001, la riapertura del 14 dicembre 2003 e la consegna definitiva dell’8 maggio 2004. Non indica l’altezza della torre.'),
  })

const clockOutline = addReference('san-marco-clock-core-osm', 'OpenStreetMap · way 812556579 v3',
  'OpenStreetMap contributors', 'https://www.openstreetmap.org/way/812556579/history/3', {
    rights: bi('ODbL 1.0', 'ODbL 1.0'),
  })
const clockFaces = addReference('san-marco-muve-clock-faces', 'Clock Tower · Clock faces',
  'Fondazione Musei Civici di Venezia', 'https://torreorologio.visitmuve.it/en/il-museo/building-and-history/first-floor-2/', {
    title: bi('Clock Tower · Clock faces', 'Torre dell’Orologio · Quadranti'),
    acquisition: 'inspected',
    limits: bi('MUVE describes the surviving enamelled dial and the more complex late fifteenth-century original.',
      'MUVE descrive il quadrante smaltato attuale e il più complesso originale di fine Quattrocento.'),
  })
const clockStrikers = addReference('san-marco-muve-clock-strikers', 'Clock Tower · The Moors and the bell',
  'Fondazione Musei Civici di Venezia', 'https://torreorologio.visitmuve.it/en/il-museo/percorsi-e-collezioni/the-moors-and-the-bell/', {
    title: bi('Clock Tower · The Moors and the bell', 'Torre dell’Orologio · I Mori e la campana'),
    acquisition: 'inspected',
    limits: bi('The two bronze strikers and bell were cast in 1497 and raised in the nineteenth century.',
      'I due battitori in bronzo e la campana furono fusi nel 1497 e rialzati nell’Ottocento.'),
  })

const todayReviewedWalls = {
  'san-polo': [sanPoloRoof.buildingId],
  cannaregio: cannaregioTodayFeatureIds,
  castello: castelloTodayWallIds,
  giudecca: [ponteScuole.buildingId],
}

// Individually documented walls in the building tiles, in addition to authored volumes.
const reviewedWallIds = {
  '1846': [gambaraWallId],
  today: [feniceStageHouseId, ...giudeccaTodayFeatureIds, ...Object.values(todayReviewedWalls).flat()],
}

export function inspectedBuildingIds(eraId) {
  return [...Object.keys(modeledVolumes), ...(reviewedWallIds[eraId] ?? []),
    ...(dieciSaviChimney.editions.includes(eraId) ? [dieciSaviChimney.featureId] : [])]
}

const dieciSaviArea = 'san-polo'

const marketRange = sanPoloMarket.feature.properties
// The Fabbriche Nuove of 1554–1556 stood in 1600, so c. 1600 carries the c. 1729 frontage back. Ughi and the views that
// date it are later than 1600, so its date there is C (research/data/period-city/c1600.json, fabbriche-nuove).
const marketRangeEditions = ['c1600', 'c1729']
const marketRangeC1600Date = bi('The Fabbriche Nuove were built in 1554–1556 (event fabbriche-nuove-built), so c. 1600 carries the c. 1729 frontage back. Ughi’s plan and the views that date it are later than 1600, so the date is inferred (C).',
  'Le Fabbriche Nuove furono costruite nel 1554–1556 (evento fabbriche-nuove-built), perciò il 1600 circa riporta indietro il fronte del 1729 circa. La pianta di Ughi e le vedute che lo datano sono posteriori al 1600, perciò la data è dedotta (C).')
const alaNapoleonicaDepiction = bi(
  'The autochrome shows fifteen ground-floor arches, fifteen upper arched window bays with a balustrade, and a sculpted attic with a broad central relief. The visible face is pale grey against the dark openings. The relief panels and window recesses are schematic.',
  'L’autocromia mostra quindici archi al piano terra, quindici campate di finestre ad arco con balaustra al piano superiore e un attico scolpito con un ampio rilievo centrale. Il prospetto visibile è grigio chiaro a contrasto con le aperture scure. I pannelli a rilievo e gli arretramenti delle finestre sono schematici.',
)
addReference(alaNapoleonicaSourceId, 'Auguste Léon · A 4 007 · Musée départemental Albert-Kahn', 'Archives de la Planète', alaNapoleonicaSourceUrl, {
  record: 'A 4 007', depiction: bi('October 1912', 'Ottobre 1912'), acquisition: 'inspected',
  rights: bi('CC0 1.0 · Public domain', 'CC0 1.0 · Pubblico dominio'), limits: alaNapoleonicaDepiction,
})

for (const [id, { title, url, rights, rightsIt }] of Object.entries(sanPoloMarket.sources)) {
  addReference(id, title, '', url, { rights: bi(rights, rightsIt) })
}

function dieciSaviEvidence() {
  const { featureId, coordinate: [lon, lat], width, depth, height, bearing, roofZ } = dieciSaviChimney
  const en = new Intl.NumberFormat('en', { maximumFractionDigits: 7 }).format
  const it = new Intl.NumberFormat('it', { maximumFractionDigits: 7 }).format
  const photos = ['dieci-savi-arendt-2024', 'dieci-savi-kallerna-2024']
  const aerial = 'dieci-savi-agea-2012'
  const record = entry(featureId, dieciSaviArea, 'present', bi('Palazzo dei Dieci Savi', 'Palazzo dei Dieci Savi'),
    'CCCCCC', ['today'], bi(
      'The supporting wall and roof use the atlas’s modern massing. The documented chimney stands on the canal-facing slope nearest the Rialto Bridge.',
      'Il muro e il tetto di sostegno riprendono i volumi moderni dell’atlante. Il camino documentato si trova sulla falda verso il Canal Grande, vicino al ponte di Rialto.'), [])
  record.attributes.height.note = bi(
    'The 15 m supporting wall agrees within 0.5 m with the OpenStreetMap count of four storeys at the atlas’s 3.71 m per storey.',
    'Il muro di sostegno di 15 m concorda entro 0,5 m con i quattro piani di OpenStreetMap, a 3,71 m per piano come nell’atlante.')
  record.attributes.appearance = {
    grade: 'C', sourceIds: photos, note: bi(
      'The September and December 2024 photographs show the palace. The atlas draws the supporting wall in its illustrative Today palette without the façade detail, so the appearance is inferred.',
      'Le fotografie di settembre e dicembre 2024 mostrano il palazzo. L’atlante disegna il muro di sostegno con la sua tavolozza indicativa di Oggi, senza i dettagli della facciata: l’aspetto è quindi dedotto.'),
  }
  return {
    ...record,
    sourceIds: [...record.sourceIds, ...photos, aerial],
    roofFitting: {
      title: bi('Bridge-end chimney evidence', 'Riscontri sul camino più vicino al ponte'),
      attributes: [
        {
          label: bi('Visible form, colour and date', 'Forma, colore visibile e data'),
          grade: 'B', sourceIds: photos,
          note: bi(
            'The September and December 2024 photographs show the same chimney with a square shaft, flared square head, narrow relief band and reddish buff finish.',
            'Le fotografie di settembre e dicembre 2024 mostrano lo stesso camino con fusto quadrato, testa quadrata svasata, sottile fascia in rilievo e finitura ocra rossastra.'),
        },
        {
          label: bi('Placement, dimensions and bearing', 'Posizione, dimensioni e orientamento'),
          grade: 'C', sourceIds: [aerial, ...photos],
          note: bi(
            `The 2012 AGEA aerial and roof edge give an approximate centre at ${en(lon)}° E, ${en(lat)}° N. Model estimates are ${en(width)} m wide, ${en(depth)} m deep and ${en(height)} m high, with a bearing of ${bearing}° clockwise from north. The photos also inform estimates of the finish composition and flue interior.`,
            `L’ortofoto AGEA del 2012 e il bordo del tetto indicano un centro approssimativo a ${it(lon)}° E, ${it(lat)}° N. Il modello stima ${it(width)} m di larghezza, ${it(depth)} m di profondità e ${it(height)} m di altezza, con un orientamento di ${bearing}° in senso orario da nord. Anche la composizione della finitura e l’interno della canna fumaria sono dedotti dalle immagini.`),
        },
        {
          label: bi('Mounting elevation', 'Quota di appoggio'),
          grade: 'D', sourceIds: [],
          note: bi(
            `Interpolation on the Today roof mesh in chunk 0_0 gives a mounting elevation of ${en(roofZ)} local m. The generated roof slope above the 15 m wall is schematic.`,
            `L’interpolazione sulla maglia del tetto dell’edizione Oggi nel settore 0_0 dà una quota di appoggio di ${it(roofZ)} m locali. La falda generata sopra il muro di 15 m è schematica.`),
        },
      ],
    },
  }
}

const arsenaleDial = {
  title: bi('West tower · campo-facing clock dial', 'Torre occidentale · quadrante verso il campo'),
  grade: 'B',
  note: bi(
    'Ponti (c. 1860–70), Naya (by 1882) and the Library of Congress photochrom (c. 1890–1900) show a pale, round dial below the gallery on the campo face of the west water-gate tower. The atlas carries this visible form into c. 1886. The modeled dimensions and placement are schematic. The hands, mechanism and installation date remain unresolved.',
    'Ponti (1860–70 circa), Naya (entro il 1882) e la fotocromia della Library of Congress (1890–1900 circa) mostrano un quadrante chiaro e circolare sotto il ballatoio, sul fronte verso il campo della torre occidentale della porta d’acqua. L’atlante ripropone questa forma visibile per il 1886 circa. Le dimensioni e la collocazione nel modello sono schematiche. Restano da verificare le lancette, il meccanismo e la data di installazione.',
  ),
  sourceIds: ['arsenale-ponti', 'arsenale-naya', 'arsenale-photochrom'],
}

/**
 * A feature's card in an edition. A surface standing in c. 1600 takes the grades its c. 1600 card gives, so the grade view
 * reads what the card says (src/c1600-cards.js).
 * @param {string} eraId
 * @param {string} id
 * @returns {(ReturnType<typeof entry> & Partial<Pick<ReturnType<typeof dieciSaviEvidence>, 'roofFitting'>> &
 *   { ordinaryReview?: boolean, arsenaleDial?: typeof arsenaleDial }) | undefined}
 */
export function featureEvidence(eraId, id) {
  const record = editionEvidence(eraId, id)
  const surface = eraId === 'c1600' && record ? c1600Surfaces[id] : undefined
  return surface ? c1600Surface(record, { kind: surface[0], first: surface[1], last: surface[2] }) : record
}

/** @param {string} eraId @param {string} id @returns {ReturnType<typeof featureEvidence>} */
function editionEvidence(eraId, id) {
  const edition = editionSlot(eraId)
  if (edition < 0) return undefined
  const sanMarco = sanMarcoModelEvidence(eraId, id)
  if (sanMarco) return sanMarco
  if (eraId === 'today' && piazzaTodayIds.includes(id)) return piazzaTodayEvidence(id)
  if (eraId === frari1913Edition && id === frari1913Id) {
    return { id, area: 'san-polo', state: 'present', events: [], ...frari1913Evidence }
  }
  const donato = muranoDonatoEvidence(eraId, id)
  if (donato) return donato
  if (eraId === '1913' && id === sanGiorgioCrossingId) {
    return { id, area: 'san-marco', state: 'present', events: [], ...sanGiorgioCrossingEvidence }
  }
  if (eraId === zeccaCourt.edition && id === zeccaCourt.id) {
    const record = entry(id, 'san-marco', 'absent', zeccaCourt.title, 'CBNNDB',
      [...zeccaCourt.plan, ...zeccaCourt.conversion], zeccaCourt.note, [])
    record.attributes.position.sourceIds = zeccaCourt.plan
    record.attributes.footprint.sourceIds = [...zeccaCourt.plan, zeccaCourt.conversion[0]]
    for (const attribute of ['height', 'roof', 'appearance']) record.attributes[attribute].sourceIds = []
    record.attributes.date.sourceIds = zeccaCourt.conversion
    return record
  }
  const minorIslands = minorIslandsEvidence(eraId, id)
  if (minorIslands) return minorIslands
  const lido = lidoEvidence(eraId, id)
  if (lido) return lido
  const garden = cityGardenEvidence(eraId, id)
  if (garden) return garden
  const cemetery = cityCemeteryEvidence(eraId, id)
  if (cemetery) return cemetery
  const island = buranoTorcelloEvidence(eraId, id)
  if (island) return island
  const fort = santAndreaFortEvidence(eraId, id)
  if (fort) return fort
  const work = santErasmoWorkEvidence(eraId, id)
  if (work) return work
  if (id === cityPavingId) {
    const paving = cityPavingFor(eraId)
    if (!paving) return undefined
    const attributes = cityPavingAttributes(paving)
    const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
    return { id, area: 'san-marco', state: 'present', form: cityPavingLabel, note: attributes.position.note,
      attributes, sourceIds, events: [] }
  }
  if (eraId === 'c1886' && id === alaNapoleonica1886Evidence.id) return alaNapoleonica1886Evidence
  if (eraId === '1913' && id === alaNapoleonicaId) {
    const photo = [alaNapoleonicaSourceId]
    const record = entry(id, 'san-marco', 'present', bi('Ala Napoleonica · Piazza façade', 'Ala Napoleonica · prospetto sulla Piazza'),
      'CCCDBB', [...photo, 'today', 'arpav-ctrn-edifici'], bi(
        'The west end of Piazza San Marco is identifiable between the Procuratie Nuove and Vecchie in Auguste Léon’s autochrome. The model covers the face towards the Piazza. Other elevations, arcade depth, interior details and roof fabric remain unverified.',
        'L’estremità occidentale di Piazza San Marco è riconoscibile tra le Procuratie Nuove e Vecchie nell’autocromia di Auguste Léon. Il modello riguarda il prospetto verso la Piazza. Restano da verificare gli altri prospetti, la profondità del portico, i dettagli interni e il manto di copertura.'), [])
    const placement = bi('The straight Piazza-facing edge in the atlas’s modern-outline tiles gives the alignment and approximate span.',
      'Il lato rettilineo verso la Piazza, nei tasselli dell’atlante ricavati dalle sagome moderne, indica l’allineamento e la larghezza approssimativa.')
    record.attributes.position = { grade: 'C', sourceIds: ['today'], note: placement }
    record.attributes.footprint = { grade: 'C', sourceIds: ['today'], note: placement }
    record.attributes.height = { grade: 'C', sourceIds: [...photo, 'arpav-ctrn-edifici'], note: bi(
      'The 19.01 m top follows the wall, which stands at the surveyed eaves of the present building (CTRN), carried back on the assumption that the 1810s front persisted. The two levels and attic are scaled to it in the proportions the photograph guides. The heights of the individual levels and openings remain unverified.',
      'La sommità a 19,01 m segue il muro, alto quanto la gronda rilevata dell’edificio attuale (CTRN), riportata indietro nell’ipotesi che il prospetto degli anni 1810 sia rimasto. I due livelli e l’attico vi sono scalati nelle proporzioni suggerite dalla fotografia. Restano da verificare le altezze dei singoli livelli e delle aperture.') }
    record.attributes.roof = { grade: 'D', sourceIds: [], note: bi('The roof behind the attic uses the ordinary scene’s schematic massing.',
      'La copertura dietro l’attico riprende il volume schematico della scena ordinaria.') }
    record.attributes.appearance = { grade: 'B', sourceIds: photo, note: bi(
      `${alaNapoleonicaDepiction.en} Pale stone facing is inferred (C). The stone type and exact shade remain unresolved (D).`,
      `${alaNapoleonicaDepiction.it} Il rivestimento in pietra chiara è dedotto (C). Restano da verificare il tipo di pietra e la tinta esatta (D).`) }
    record.attributes.date = { grade: 'B', sourceIds: photo, note: bi('The museum dates A 4 007 to October 1912. The 1913 edition carries the visible appearance forward from that plate.',
      'Il museo data A 4 007 all’ottobre 1912. L’edizione del 1913 ripropone l’aspetto visibile nella lastra.') }
    return record
  }
  if (eraId === carminiEdition && id === carminiTowerId) {
    const { label, note, attributes } = carminiEvidence
    const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
    return { id, area: 'dorsoduro', state: 'present', form: label, note, attributes, sourceIds, events: [] }
  }
  if (eraId === fondacoTurchiEdition && id === fondacoTurchiId) {
    const { label, note, attributes } = fondacoTurchiEvidence
    const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
    return { id, area: 'santa-croce', state: 'present', form: label, note, attributes, sourceIds, events: [] }
  }
  const balbi = balbiEvidenceFor(eraId, id)
  if (balbi) return balbi
  const dogana = id === doganaEvidence.id ? doganaEvidenceFor(eraId) : undefined
  if (dogana) {
    const { label, note, attributes } = dogana
    const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
    return { id, area: 'dorsoduro', state: 'present', form: label, note, attributes, sourceIds, events: [] }
  }
  if (marketRangeEditions.includes(eraId) && id === marketRange.id) {
    const { label, grades, sourceIds, note, attributes } = marketRange
    const record = entry(id, 'san-polo', 'present', label,
      evidenceAttributes.map(attribute => grades[attribute]), sourceIds, note, [])
    Object.assign(record.attributes, attributes)
    if (eraId === 'c1600') record.attributes.date = { ...record.attributes.date, grade: 'C', note: marketRangeC1600Date }
    return record
  }
  const giudecca = eraId === '1997' ? giudeccaEvidence(id) : eraId === 'today' ? giudeccaTodayEvidence(id) : undefined
  if (giudecca) return giudecca
  if (eraId === 'today') {
    const surveyed = cannaregioTodayEvidence(id) ?? castelloTodayEvidence(id)
    if (surveyed) return surveyed
    if (id === ponteScuole.buildingId) {
      const record = entry(id, 'giudecca', 'present', bi('Building by Ponte de le Scuole', 'Edificio presso il ponte de le Scuole'),
        `CCC${ponteScuole.roofGrade}CC`, ['arpav-ctrn-edifici', 'today'], bi(
          'The detailed CTRN outline supplies the approximate footprint. The wall uses the survey eaves elevation above the nominal atlas zero.',
          'La sagoma CTRN di dettaglio documenta la pianta approssimativa. Il muro usa la quota di gronda del rilievo sopra lo zero convenzionale dell’atlante.'), [])
      record.attributes.height = { grade: 'C', sourceIds: ['arpav-ctrn-edifici'], note: bi(
        'The survey gives 0.93 m at the foot, 14.63 m at the eaves and a relative height of 13.70 m. The link between the survey datum and the atlas zero remains open.',
        'Il rilievo indica 0,93 m al piede, 14,63 m alla gronda e un’altezza relativa di 13,70 m. Resta da verificare il raccordo tra il riferimento altimetrico del rilievo e lo zero dell’atlante.') }
      record.attributes.roof.note = bi(
        'The atlas generates a pitched roof from the corrected wall outline, inferred from the building type as for its other houses. Ridge elevation, slope and roof profile are not measured.',
        'L’atlante genera dalla sagoma muraria corretta un tetto a falde, dedotto dal tipo edilizio come per le altre case. Quota di colmo, pendenza e profilo della copertura non sono misurati.')
      record.attributes.appearance.note = bi(
        'The atlas applies the palette of its building type, an inference from the type. Wall and roof finishes are not observed.',
        'L’atlante applica la tavolozza del tipo edilizio, dedotta dal tipo. Le finiture di muri e copertura non sono osservate.')
      record.attributes.date.note = bi(
        'The CTRN database field reads 2020-05-16Z. The individual capture date and continuity to earlier editions remain open.',
        'Il campo della banca dati CTRN riporta 2020-05-16Z. Restano da verificare la data del singolo rilievo e la continuità con le edizioni precedenti.')
      return record
    }
  }
  const frontage = giudeccaEarlyFrontage(eraId, id)
  if (frontage && id === eufemiaBellTowerId) {
    const record = entry(id, 'giudecca', 'present', frontage.title, 'CCDCBB', ['1500', eufemiaPlan], frontage.scope, [])
    for (const attribute of ['position', 'footprint']) record.attributes[attribute].sourceIds = [eufemiaPlan]
    for (const attribute of ['height', 'roof', 'appearance', 'date']) record.attributes[attribute].sourceIds = ['1500']
    record.attributes.appearance.note = frontage.appearance.facade.note
    return record
  }
  const site = Object.hasOwn(sites, id) ? sites[id] : undefined
  const volume = Object.hasOwn(modeledVolumes, id)
  const revision = railwayOpeningEvidence(eraId, id) ?? santaLuciaFrontageEvidence(eraId, id) ??
    (volume ? modeledVolumes[id] : Object.hasOwn(revisions, id) ? revisions[id] : undefined)
  if (site) {
    const current = site.forms.findLast(({ first }) => first <= edition)
    const events = [...placeEvents[id], ...(editionPlaceEvents[id]?.[eraId] ?? [])]
    const dateIds = [...new Set(events.flatMap(({ sourceIds }) => sourceIds))]
    const visualIds = current.extra.length ? current.extra : [eraId, positionSources[id]]
    const sourceIds = [...new Set([positionSources[id], ...visualIds, ...dateIds])]
    const fondaco1913 = id === 'fondaco-dei-tedeschi' && eraId === '1913' ? fondaco1913Evidence : undefined
    const bridge = id === 'ponte-di-rialto' && eraId === 'today' ? rialtoToday : undefined
    const record = entry(id, site.area, current.state, frontage?.title ?? current.label,
      current.grades, sourceIds, fondaco1913?.note ?? bridge ?? current.note ?? site.gap, events)
    record.attributes.position.sourceIds = [positionSources[id], eraId]
    record.attributes.footprint.sourceIds = [...new Set([positionSources[id], ...visualIds])]
    record.attributes.date.sourceIds = dateIds
    for (const attribute of ['height', 'roof', 'appearance']) record.attributes[attribute].sourceIds = visualIds
    if (fondaco1913) Object.assign(record.attributes, fondaco1913.attributes)
    if (id === 'campanile-di-san-marco' && eraId === '1913') {
      record.attributes.height.note = campanile1913Dimensions
    }
    if (id === 'san-stae' && edition >= 1) {
      const rebuilt = sanStaeRebuilt(eraId)
      for (const attribute of ['position', 'footprint']) {
        Object.assign(record.attributes[attribute], rebuilt[attribute])
        record.sourceIds = [...new Set([...record.sourceIds, ...rebuilt[attribute].sourceIds])]
      }
    }
    if (current.state === 'absent') {
      const absentNote = bi('The structure is absent in this edition. The grade applies to the open site interpretation.', 'La struttura è assente in questa edizione. Il grado riguarda la ricostruzione del sito libero.')
      for (const attribute of ['height', 'roof']) record.attributes[attribute].note = absentNote
    }
    // The depictions that show the open deck or channel give the reason for grade N.
    for (const attribute of ['height', 'roof']) {
      if (record.attributes[attribute].grade === 'N') record.attributes[attribute].note = current.state === 'absent' ? openChannel : openDeck
    }
    for (const [attribute, sourceId] of Object.entries(landmarkDepictions[id]?.[eraId] ?? {})) {
      record.attributes[attribute] = { grade: 'B', sourceIds: [sourceId], note: evidenceSources[sourceId].limits }
    }
    Object.assign(record.attributes, siteEvidence[id]?.[eraId])
    if (id === 'santa-maria-della-salute' && eraId === '1913') {
      record.attributes.appearance = salute1913DrumEvidence
    }
    if (id === 'santa-maria-della-salute' && eraId === 'today') {
      record.attributes.appearance = saluteTodayDrumEvidence
    }
    if (id === 'campanile-di-san-marco' && eraId === 'c1886') {
      record.note = campanile1886Note
      record.attributes.height = { grade: 'C', sourceIds: [campanile1852Height, campanile1886Photo], note: bi(
        'Selvatico and Lazari’s 1852 guide gives the old tower’s total height as 98.6 m and its width as 12.8 m. The photograph in the album dated 1883 shows the belfry, attic and spire the guide describes, so the total is carried forward to this edition. The model’s angel reaches 99.2 m, 0.6 m above the stated total. The photograph supports the silhouette. The shaft, belfry, attic and spire levels remain estimates.',
        'La guida di Selvatico e Lazari del 1852 indica per la vecchia torre un’altezza totale di 98,6 m e una larghezza di 12,8 m. La fotografia dell’album datato 1883 mostra la cella, l’attico e la cuspide descritti dalla guida, perciò l’altezza totale è riportata a quest’edizione. L’angelo del modello arriva a 99,2 m, 0,6 m sopra l’altezza indicata. La fotografia documenta il profilo. Le quote della canna, della cella campanaria, dell’attico e della cuspide restano stimate.') }
      record.attributes.roof = { grade: 'C', sourceIds: [campanile1886Photo, 'campanile-cap'], note: bi(
        'The photograph supports the spire silhouette. The lead shader is illustrative. Exact dimensions and the period covering finish remain unresolved.',
        'La fotografia documenta il profilo della cuspide. La resa grafica del piombo è indicativa. Restano da verificare le misure esatte e la finitura del manto dell’epoca.') }
      record.attributes.appearance = { grade: 'C', sourceIds: [campanile1886Photo, 'campanile-cap'], note: campanile1886Note }
    }
    if (id === 'arsenale' && eraId === '1913') {
      const appearance = record.attributes.appearance
      appearance.sourceIds = [...appearance.sourceIds, 'arsenale-ponti', 'arsenale-naya', 'arsenale-cotterill']
      appearance.note = bi(
        'Photographs by Ponti (c. 1860–70) and Naya (by 1882), and a Brogi photograph published in 1919, show the pale dial below the gallery on the campo side of the west water-gate tower. The date of the Brogi exposure and the clock’s installation date remain unknown. The 1913 reconstruction carries the dial forward with schematic dimensions and hands. The tower heights, rooflines, cornices, crenellations and the monuments’ details and exact dates still require drawings or works records.',
        'Le fotografie di Ponti (1860–70 circa) e Naya (entro il 1882) e una fotografia di Brogi pubblicata nel 1919 mostrano il quadrante chiaro sotto il ballatoio, sul lato verso il campo della torre occidentale della porta d’acqua. Restano ignote la data dello scatto di Brogi e quella di installazione dell’orologio. La ricostruzione del 1913 ripropone il quadrante con dimensioni e lancette schematiche. Restano da verificare su disegni o documenti di cantiere le altezze delle torri, i profili delle coperture, i cornicioni, le merlature, nonché i dettagli e le date precise dei monumenti.',
      )
    }
    record.sourceIds = [...new Set([
      ...Object.values(record.attributes).flatMap(({ sourceIds }) => sourceIds),
      ...(landmarkResearch[id] ?? []),
    ])]
    if (id === 'arsenale' && eraId === 'c1886') {
      return { ...record, arsenaleDial, sourceIds: [...new Set([...record.sourceIds, ...arsenaleDial.sourceIds])] }
    }
    return record
  }
  if (revision) {
    const { area, first, last, label, note, events } = revision
    // Each link once: the event's own primary record, such as the 1808 cadastre of a canal fill, is not listed again
    // beside the atlas's record of the same source.
    const sourceIds = uniqueLinks([...new Set([...revision.sourceIds, ...events.flatMap(({ sourceIds }) => sourceIds)])])
    const state = edition >= first && edition <= last ? 'present' : 'outside-edition'
    // Revisions are flat surfaces of water, ground, paving, decks or track, so by default they have no roof.
    // An island surface keeps each edition's own grades (src/island-evidence.js).
    const dated = revision.editions?.[eraId]
    const own = dated?.grades ?? revision.grades
    const grades = own ? evidenceAttributes.map(attribute => own[attribute]) : volume ? 'CCDDDC' : 'CCCNCC'
    // An island surface carries each edition's own label and note, as c. 1600 does where c. 1729's describes a later state.
    const record = entry(id, area, state, dated?.label ?? label, grades, sourceIds, dated?.note ?? note, events)
    if (!volume && record.attributes.roof.grade === 'N') record.attributes.roof.note = openSurface
    Object.assign(record.attributes, dated?.attributes ?? revision.attributes)
    return record
  }
  if (eraId === sanLorenzo1500.edition && id === sanLorenzo1500.id) {
    const [form, placement, materials] = sanLorenzo1500.findings
    const views = ['bellini-san-lorenzo-1500', '1500']
    const location = ['c1729', 'san-lorenzo-mapped-crossing']
    const record = entry(id, 'castello', 'present', sanLorenzo1500.title, 'CCCNCB',
      [...views, ...location], form.note, [])
    for (const attribute of ['position', 'footprint', 'height']) {
      record.attributes[attribute] = { grade: 'C', sourceIds: location, note: placement.note }
    }
    record.attributes.roof = { grade: sanLorenzoDeck.grade, sourceIds: views, note: sanLorenzoDeck.note }
    record.attributes.appearance = { grade: 'C', sourceIds: views, note: materials.note }
    record.attributes.date = { grade: 'B', sourceIds: views, note: form.note }
    return record
  }
  if (eraId === '1500' && id === clockTower1500Id) {
    const history = 'san-marco-muve-clock-phases'
    const depiction = ['1500', history]
    const record = entry(id, 'san-marco', 'present', bi('Clock Tower, central body', 'Torre dell’Orologio, corpo centrale'),
      'CCCCBB', [clockOutline, ...depiction, clockFaces, clockStrikers], bi(
        'Marin Sanudo records the unveiling on 1 February 1499. The 1500 woodcut shows the central tower with a dial above the Merceria arch. The side wings followed decisions in 1500 and 1503.',
        'Marin Sanudo registra l’inaugurazione il 1º febbraio 1499. La xilografia del 1500 mostra il corpo centrale con il quadrante sopra l’arco delle Mercerie. Le ali laterali seguirono le delibere del 1500 e del 1503.'), [])
    const placement = bi('The present central outline orients the model. MUVE gives the rectangular base as about 9 × 6 m. The historic wall lines and passage width are approximate.',
      'La sagoma odierna del corpo centrale orienta il modello. MUVE indica una base rettangolare di circa 9 × 6 m. Le linee dei muri storici e la larghezza del passaggio sono indicative.')
    for (const attribute of ['position', 'footprint']) {
      record.attributes[attribute] = { grade: 'C', sourceIds: [clockOutline, ...depiction], note: placement }
    }
    record.attributes.height = { grade: 'C', sourceIds: [clockOutline, ...depiction], note: bi(
      'The overall 24 m height and the individual tier levels are schematic.',
      'L’altezza complessiva di 24 m e le quote dei singoli ordini sono schematiche.') }
    record.attributes.roof = { grade: 'C', sourceIds: [history, clockStrikers], note: bi(
      'MUVE describes a terrace with a bell and two bronze strikers. The model approximates the parapet and their original levels, before the nineteenth-century raising.',
      'MUVE descrive una terrazza con una campana e due battitori in bronzo. Il modello approssima il parapetto e le quote originarie, anteriori al rialzo ottocentesco.') }
    record.attributes.appearance = { grade: 'B', sourceIds: [...depiction, clockFaces, clockStrikers], note: bi(
      'An open arch and a schematic astronomical dial face the Piazza. The dial colours are indicative, and the original arrangement of planetary rings is unresolved.',
      'Un arco passante e un quadrante astronomico schematico si affacciano sulla piazza. I colori del quadrante sono indicativi e la disposizione originaria degli anelli planetari resta da verificare.') }
    record.attributes.date.sourceIds = [history, clockStrikers, '1500']
    return record
  }
  if (eraId === '1500' && id === procuratie1500Id) {
    const images = ['san-marco-bellini-1496', '1500']
    const chronology = 'san-marco-muve-clock-phases'
    const record = entry(id, 'san-marco', 'present', bi('Medieval Procuratie · north arcade and loggia',
      'Procuratie medievali · portico e loggia del fronte nord'), 'CCDCBB', [...images, 'san-marco-dorigo-arcade', chronology, 'today'], bi(
      'In 1500 the medieval north frontage still stood beside the central body of the Clock Tower. Bellini and de’ Barbari show the ground-floor arcade, upper loggia and crenellated parapet. Demolition for the Renaissance rebuild began in 1513.',
      'Nel 1500 il fronte nord medievale era ancora in piedi accanto al corpo centrale della Torre dell’Orologio. Bellini e de’ Barbari mostrano il portico al piano terra, la loggia superiore e il parapetto merlato. La demolizione per la ricostruzione rinascimentale iniziò nel 1513.'), [])
    const placement = bi('The present north edge of the Piazza anchors the schematic span. The historical wall alignment, footprint depth and end junctions remain uncertain.',
      'Il margine nord attuale della piazza orienta il tratto schematico. Il tracciato dei muri storici, la profondità e i raccordi alle estremità restano incerti.')
    record.attributes.position = { grade: 'C', sourceIds: ['1500', 'today'], note: placement }
    record.attributes.footprint = { grade: 'C', sourceIds: ['1500', 'today'], note: placement }
    record.attributes.height = { grade: 'D', sourceIds: images, note: bi('The two visible levels guide the proportions. Heights and bay counts are schematic.',
      'I due livelli visibili suggeriscono le proporzioni. Le altezze e il numero di campate sono schematici.') }
    record.attributes.roof = { grade: 'C', sourceIds: images, note: bi('The crenellated parapet is depicted. The covering and roof profile behind it remain unresolved.',
      'Il parapetto merlato è raffigurato. La copertura e il profilo del tetto retrostante restano da verificare.') }
    record.attributes.appearance = { grade: 'B', sourceIds: [...images, 'san-marco-dorigo-arcade'], note: bi('Broad round arches on the ground floor, a finer paired rhythm above and rectangular merlons are depicted. The model’s palette is illustrative.',
      'Sono raffigurati ampi archi a tutto sesto al piano terra, un ritmo più fitto di archi accoppiati nella loggia e merli guelfi. I colori del modello sono indicativi.') }
    record.attributes.date = { grade: 'B', sourceIds: [...images, chronology], note: bi('The central tower opened in 1499. The side wings came later, and demolition of the medieval north range began in 1513.',
      'Il corpo centrale della torre fu inaugurato nel 1499. Le ali laterali sono successive e la demolizione del fronte nord medievale iniziò nel 1513.') }
    return record
  }
  if (id === gambaraWallId && eraId === '1846') {
    return entry(id, 'dorsoduro', 'proxy', bi('Calle Gambara courtyard', 'Corte di Calle Gambara'), 'CCDDDD',
      ['today', 'cadastre-1808', 'dorsoduro-vi'], bi(
        'The 1808 parcel 14634 fixes the approximate courtyard opening. Austrian lot 1942 also shows an open court. The remaining wall and roof are schematic. The local alignment and 1846 height remain uncertain.',
        'Il mappale 14634 del 1808 indica la posizione approssimativa della corte. Anche il mappale austriaco 1942 mostra una corte aperta. I muri e il tetto circostanti sono schematici. Restano incerti l’allineamento locale e l’altezza nel 1846.'), [])
  }
  if (id === dieciSaviChimney.featureId && dieciSaviChimney.editions.includes(eraId)) return dieciSaviEvidence()
  if (eraId === 'today' && id === feniceStageHouseId) {
    const osm = 'fenice-osm-way'
    const agea = 'fenice-agea-2012'
    const chronology = feniceChronology
    const height = bi(
      'The 28.0 m eaves and 7.6 m rise follow the height tags of OpenStreetMap way 813451654 v1. The atlas grades explicit OpenStreetMap heights C, and the drawn wall takes that grade. The height datum and independent measurements remain unverified.',
      'La gronda a 28,0 m e il rialzo al colmo di 7,6 m seguono i tag di altezza dell’elemento lineare 813451654 v1 di OpenStreetMap. L’atlante assegna il grado C alle altezze esplicite di OpenStreetMap e il muro disegnato ha quel grado. Restano da verificare il riferimento altimetrico e le misure indipendenti.')
    const roof = bi(
      'OpenStreetMap tags a gable with its ridge along the short axis. The AGEA 2012 orthophoto corroborates the ridge direction. The acquisition day at La Fenice remains unverified.',
      'I tag di OpenStreetMap indicano un tetto a due falde con il colmo lungo l’asse corto. L’ortofoto AGEA 2012 conferma la direzione del colmo. Il giorno della ripresa alla Fenice resta da verificare.')
    const appearance = bi(
      'The rebuilt stage house stands in the AGEA 2012 orthophoto. No dated colour photograph of its walls is cited, so the finish is inferred.',
      'La torre scenica ricostruita compare nell’ortofoto AGEA 2012. Non è citata alcuna fotografia a colori datata dei suoi muri, perciò la finitura è dedotta.')
    const date = bi(
      'The theatre’s chronology places the rebuilt scenic tower in the reconstruction after the 1996 fire, whose second contract was awarded in October 2001, with the reopening on 14 December 2003 and final delivery on 8 May 2004. The contract files were not read, so the date is C.',
      'La cronologia del teatro colloca la torre scenica ricostruita nei lavori successivi al rogo del 1996, il cui secondo appalto fu aggiudicato nell’ottobre 2001, con la riapertura del 14 dicembre 2003 e la consegna definitiva dell’8 maggio 2004. I documenti contrattuali non sono stati consultati, perciò la data è C.')
    const record = entry(id, 'san-marco', 'present', bi('La Fenice stage house', 'Torre scenica della Fenice'), 'BBCBCC', [osm, agea, chronology], bi(
      'OpenStreetMap way 813451654 v1 (ODbL 1.0) supplies the footprint, the gable and the heights. The AGEA 2012 orthophoto corroborates the ridge direction. The theatre’s chronology dates the rebuilt scenic tower to the 2001–2004 reconstruction.',
      'L’elemento lineare 813451654 v1 di OpenStreetMap (ODbL 1.0) fornisce la sagoma, il tetto a due falde e le altezze. L’ortofoto AGEA 2012 conferma la direzione del colmo. La cronologia del teatro data la torre scenica ricostruita ai lavori del 2001–2004.'), [])
    for (const attribute of ['position', 'footprint', 'height']) record.attributes[attribute].sourceIds = [osm]
    record.attributes.height.note = height
    record.attributes.roof = { grade: 'B', sourceIds: [osm, agea], note: roof }
    record.attributes.appearance = { grade: 'C', sourceIds: [agea], note: appearance }
    record.attributes.date = { grade: 'C', sourceIds: [chronology, agea], note: date }
    return record
  }
  if (eraId === 'today' && id === sanPoloRoof.buildingId) {
    const { label, note, attributes, sources } = sanPoloRoof
    return { id, area: 'san-polo', state: 'proxy', form: label, note, attributes,
      sourceIds: Object.keys(sources), events: [] }
  }
  const ordinary = ordinaryReviewRecord(eraId, id)
  if (ordinary) return ordinary
  if (id === 'ordinary-building') {
    return entry(id, null, 'proxy', bi('Ordinary buildings', 'Edifici ordinari'), edition === 7 ? 'CCCCCC' : 'CCCCDD',
      edition === 7 ? ['today', 'arpav-ctrn-edifici'] : ['today', eraId], ordinaryNotes[eraId], [])
  }
  if (id === 'modern-water') {
    return entry(id, null, 'proxy', bi('Base water and shoreline', 'Acque e linea di riva di base'), 'CCCCCC',
      eraId === 'today' ? ['today'] : ['today', eraId],
      bi('The modern water base is edited with dated revisions. Confirm continuity against period evidence.', 'La base idrica moderna è corretta con revisioni datate. Verificare la continuità sulle fonti d’epoca.'), [])
  }
  return undefined
}

function entry(id, area, state, form, grades, sourceIds, note, events) {
  const attributes = Object.fromEntries(evidenceAttributes.map((attribute, index) => [
    attribute, { grade: grades[index], sourceIds, note },
  ]))
  return { id, area, state, form, attributes, sourceIds, events, note }
}

export function evidenceGrade(eraId, id, attribute) {
  const record = featureEvidence(eraId, id)
  if (!record) return 'D'
  if (attribute) return record.attributes[attribute]?.grade ?? 'D'
  return Object.values(record.attributes).reduce((weakest, { grade }) => grade !== 'N' && grade > weakest ? grade : weakest, 'A')
}

export function revisionIds(eraId) {
  const edition = editionSlot(eraId)
  // An island surface stands only in the editions its dated input names (src/island-evidence.js).
  return Object.keys(revisions).filter((id) => 'inputEditions' in revisions[id]
    ? /** @type {string[]} */ (revisions[id].inputEditions).includes(eraId)
    : edition >= revisions[id].first && edition <= revisions[id].last)
}

export const productionAreas = {
  cannaregio: { name: 'Cannaregio', extent: bi('From the Santa Lucia waterfront through the Cannaregio Canal and the Ghetto.', 'Dal fronte d’acqua di Santa Lucia al canale di Cannaregio e al Ghetto.'), check: bi('Check the railway embankment, historic station footprint and the filled Rio di San Leonardo.', 'Verificare terrapieno ferroviario, pianta storica della stazione e interramento del Rio di San Leonardo.') },
  castello: { name: 'Castello', extent: bi('Eastern Venice, including the Arsenale, Giardini and Sant’Elena.', 'Venezia orientale, inclusi Arsenale, Giardini e Sant’Elena.'), check: bi('Check the Arsenale basin joins, Via Garibaldi, pavilion outlines and the reclamation at Sant’Elena.', 'Verificare unioni delle darsene, Via Garibaldi, sagome dei padiglioni e bonifica di Sant’Elena.') },
  dorsoduro: { name: 'Dorsoduro', extent: bi('Southern main-island waterfront, from Campo di Marte to the Salute, including the Dorsoduro landing of Accademia.', 'Riva meridionale dell’isola principale, da Campo di Marte alla Salute, incluso l’approdo di Accademia a Dorsoduro.'), check: bi('Check the Campo di Marte extent, the Accademia landings, and the waterfront preceding the Salute.', 'Verificare l’estensione di Campo di Marte, gli approdi di Accademia e il fronte d’acqua precedente alla Salute.') },
  'san-marco': { name: 'San Marco', extent: bi('Basin-facing district including San Giorgio Maggiore and the eastern Rialto landing.', 'Sestiere sul bacino, inclusi San Giorgio Maggiore e l’approdo orientale di Rialto.'), check: bi('Check independent island coverage at San Giorgio Maggiore and the shared landings of Rialto and Accademia.', 'Verificare la copertura autonoma dell’isola di San Giorgio Maggiore e gli approdi condivisi di Rialto e Accademia.') },
  'san-polo': { name: 'San Polo', extent: bi('Inner bend of the Grand Canal including the western Rialto landing.', 'Ansa interna del Canal Grande, incluso l’approdo occidentale di Rialto.'), check: bi('Check both Rialto banks and reconcile cross-boundary parcels with San Marco.', 'Verificare le due rive di Rialto e coordinare le particelle di confine con San Marco.') },
  'santa-croce': { name: 'Santa Croce', extent: bi('Western port and road approaches, Santa Chiara and the San Stae waterfront.', 'Porto e accessi stradali occidentali, Santa Chiara e fronte d’acqua di San Stae.'), check: bi('Check the port works, later terminal and the intervening shoreline changes.', 'Verificare i lavori portuali, il terminal successivo e le trasformazioni intermedie della riva.') },
  giudecca: { name: 'Giudecca', extent: bi('Giudecca, including Sacca Fisola and Sacca San Biagio where present.', 'Giudecca, comprese Sacca Fisola e Sacca San Biagio dove presenti.'), check: bi('Check early reclamation at Sacca Fisola and separate the small historical patches from the later housing island.', 'Verificare le prime bonifiche a Sacca Fisola e distinguere i lembi storici dalla successiva isola residenziale.') },
  ...islandAreas,
}

const datedCoverageGaps = {
  'san-polo/c1729': {
    note: bi('Ughi depicts the Pescaria bank, open market ground and Rio de le Becarie mouth. The local fit misses the later mouth centre by more than the span between the lip picks on the engraving. The exact bank, apron perimeter and both mouth returns remain unresolved.',
      'Ughi raffigura la riva della Pescaria, lo spazio aperto del mercato e la foce del Rio de le Becarie. Lo scarto locale al centro della foce rilevata in epoca successiva supera la distanza tra i due punti di sbocco letti nell’incisione. Restano da definire il tracciato esatto della riva, il perimetro dello spazio aperto e i due risvolti della foce.'),
    sources: ['sp1729-ughi', 'sp1729-epfl'],
  },
  'castello/c1729': {
    note: bi('Ughi shows a working waterfront along today’s Riva dei Sette Martiri. Carlevarijs depicts San Nicolò di Castello and neighbouring fronts in 1703. The exact bank, former church and shipyard footprints, eaves, roofs and colours remain unresolved. The ordinary volumes are provisional.',
      'Ughi mostra una riva di lavoro lungo l’odierna Riva dei Sette Martiri. Nel 1703 Carlevarijs raffigura San Nicolò di Castello e gli edifici adiacenti. Restano da verificare il tracciato della riva, le sagome della chiesa scomparsa e degli squeri, le gronde, le coperture e i colori. I volumi dell’edilizia comune sono provvisori.'),
    sources: ['c1729', 'castello-carlevarijs-san-nicolo', 'cadastre-1808'],
  },
  'cannaregio/today': {
    note: bi('Near Capuzzine, the survey polygons for CTRN 2829697 and 2829702 cross the mapped centerline of Calle Squero. Their alignment and whether the mapped outlines represent walls at ground level or overhangs remain uncertain. The atlas retains the existing massing there.',
      'Presso le Capuzzine, le sagome CTRN 2829697 e 2829702 attraversano l’asse cartografato di Calle Squero. Restano incerti l’allineamento e la distinzione tra muri a terra e aggetti. In quel tratto l’atlante conserva i volumi esistenti.'),
    sources: ['arpav-ctrn-edifici', 'cannaregio-squero'],
  },
  'dorsoduro/1500': {
    note: bi('The woodcut shows pitched roofs at Santissima Trinità, on the future Salute site. Their individual wall lines remain unresolved.',
      'La xilografia mostra tetti a falde alla Santissima Trinità, sul futuro sito della Salute. Il tracciato dei muri dei singoli edifici resta da verificare.'),
    sources: ['1500'],
  },
  'san-marco/1500': {
    note: bi('The woodcut shows roofs between the old south side of the Piazza and the Terranova granaries, and behind the inns on the Piazzetta. No plan in the atlas maps these buildings, so the scene leaves that ground open, and their wall lines remain unresolved.',
      'La xilografia mostra tetti tra il vecchio lato sud della Piazza e i granai di Terranova, e dietro le osterie della Piazzetta. Nessuna pianta dell’atlante riporta questi edifici, perciò la scena lascia scoperto quel terreno e il tracciato dei loro muri resta da verificare.'),
    sources: ['1500'],
  },
  'dorsoduro/c1729': {
    note: bi('Ughi shows about 148 m of the north bank at Santa Marta. The ends of this reach leave the later Campo di Marte reclamation perimeter open.',
      'Ughi raffigura circa 148 m della riva settentrionale di Santa Marta. Gli estremi del tratto lasciano incerto il perimetro della successiva bonifica del Campo di Marte.'),
    sources: ['c1729', 'cadastre-1808'],
  },
  'santa-croce/1500': {
    note: bi('At the mouth of Rio Marin the woodcut shows a built frontage. The hatching obscures the eastern edge of the canal at water level.',
      'Alla foce del Rio Marin la xilografia mostra un fronte edificato. Il tratteggio rende incerto il limite orientale del rio al livello dell’acqua.'),
    sources: ['1500'],
  },
  'giudecca/1997': {
    note: bi('The architect’s pre-conversion plan shows a continuous range at the Junghans factory. The passage through buildings A2–A3 dates to the 1998–2002 conversion. The 1997 south wall and eastern junction remain unresolved. In the modern comparison, 66 shortlisted building ways remain on hold and 376 are outside the shortlist.',
      'La pianta dello stato di fatto mostra un corpo continuo alla fabbrica Junghans. Il passaggio attraverso gli edifici A2–A3 risale al recupero del 1998–2002. Restano da verificare il muro meridionale e il raccordo orientale nel 1997. Nel confronto con la cartografia moderna, 66 elementi edilizi selezionati restano in sospeso e 376 sono fuori dalla selezione.'),
    sources: ['junghans-existing-plan', 'junghans-a2-a3'],
  },
}

const vitalbaHousingNote = {
  title: bi('Corte della Vitalba, housing in 1740', 'Corte della Vitalba, abitazioni nel 1740'),
  note: bi('The 1740 Catastici list a lower apartment, an upper apartment and four further entries for housing at Corte della Vitalba in San Stin. The 1808 cadastre records housing and shop use at Calle e Corte del Calder. The court’s exact layout and the appearance of its façades around 1729 remain uncertain.',
    'I Catastici del 1740 registrano un appartamento al piano inferiore, uno al piano superiore e altre quattro voci relative ad abitazioni in Corte della Vitalba, a San Stin. Il catasto del 1808 documenta abitazioni e botteghe in Calle e Corte del Calder. La forma esatta della corte e l’aspetto dei prospetti intorno al 1729 restano incerti.'),
  sources: [
    {
      title: bi('Catastici, Vitalba rows', 'Catastici, voci di Vitalba'),
      url: 'https://github.com/epfl-timemachine/venice-1740-landregister/blob/6a01d71595738e168c9290b490c4b1bb408067a7/1740_Catastici_2026-05-12.tsv#L29295-L29301',
      rights: evidenceSources['catastici-1740'].rights,
    },
    {
      title: bi('Sommarioni, Reg. 6, p. 68', 'Sommarioni, reg. 6, p. 68'),
      url: cadastre1808.doi,
      rights: bi(`${cadastre1808.credit} · CC BY 4.0`, `${cadastre1808.credit} · CC BY 4.0`),
    },
    {
      title: evidenceSources.c1729.title,
      url: evidenceSources.c1729.url,
      rights: evidenceSources.c1729.rights,
    },
  ],
}

const historicalReferenceRights = bi('Reference citation only. Reproduction rights unconfirmed.',
  'Solo citazione bibliografica. Diritti di riproduzione da verificare.')
const giudeccaUghi = {
  title: evidenceSources.c1729.title,
  url: evidenceSources.c1729.url,
  rights: evidenceSources.c1729.rights,
}
const montorioAccount = {
  title: bi('Giuseppe Tassini, p. 485', 'Giuseppe Tassini, p. 485'),
  url: 'https://archive.org/details/bub_gb_O6jAykzH6-sC/page/485/mode/1up',
  rights: historicalReferenceRights,
}
const giudeccaPaganuzzi = {
  title: bi('Paganuzzi, 1821 plan', 'Paganuzzi, pianta del 1821'),
  url: 'https://www.conoscerevenezia.it/?p=39953',
  rights: historicalReferenceRights,
}
const giudeccaSheet1 = {
  title: bi('Giudecca e isole, Rettifica 1841 · ASVE_MA_001971', 'Giudecca e isole, Rettifica 1841 · ASVE_MA_001971'),
  url: 'https://asve.arianna4.cloud/patrimonio/a6224609-6ab9-42c7-976e-ade30742eb0b',
  rights: historicalReferenceRights,
}
const montorioHousingNote = {
  title: bi('Corte de Ca’ Montorio', 'Corte de Ca’ Montorio'),
  note: bi('Giuseppe Tassini reports that in 1514 Zuanantonio Montorio declared one principal dwelling and eight other houses in the Corte de Ca’ Montorio, in the Sant’Eufemia contrada of Giudecca. Later plans locate the named route east of the church, on the east bank of the Rio di Sant’Eufemia. The 1500 woodcut shows roofs in the area. The identity of individual Montorio houses and façades in that edition remains unresolved.',
    'Giuseppe Tassini riferisce che nel 1514 Zuanantonio Montorio dichiarò una casa da statio e altre otto case nella Corte de Ca’ Montorio, nella contrada di Sant’Eufemia alla Giudecca. Le piante successive collocano la calle a est della chiesa, sulla riva orientale del rio di Sant’Eufemia. La xilografia del 1500 mostra alcuni tetti nella zona. Resta incerta l’identificazione delle singole case e facciate dei Montorio per questa edizione.'),
  sources: [
    montorioAccount, giudeccaUghi, giudeccaPaganuzzi, giudeccaSheet1,
    {
      title: evidenceSources['1500'].title,
      url: evidenceSources['1500'].url,
      rights: evidenceSources['1500'].rights,
    },
  ],
}

const giudeccaParishGuide = {
  title: bi('ASVe · Tiepolo, guide to the parish registers, pp. 15–16', 'ASVe · Tiepolo, guida ai libretti delle parrocchie, pp. 15–16'),
  url: 'https://archiviodistatovenezia.it/wp-content/uploads/2026/11/Tiepolo-Fonti-per-la-storia-dellarchitettura.pdf#page=16',
  rights: historicalReferenceRights,
}
const giudeccaSheet2 = {
  title: bi('ASVe Rettifica 1841, sheet 2 · ASVE_MA_001972', 'ASVe Rettifica 1841, foglio 2 · ASVE_MA_001972'),
  url: 'https://asve.arianna4.cloud/patrimonio/907915d2-6eb9-42d3-a97a-1df0751467a8',
  rights: historicalReferenceRights,
}

const cordamiEvidenceNote = {
  title: bi('Corte dei Cordami', 'Corte dei Cordami'),
  note: bi('Around 1729, Ughi names the Corte dei Cordarioli. Paganuzzi’s 1821 plan shows a built strip, and the 1841 cadastral revision shows parcels 459 and 460 in the row east of the passage. This is a plausible match for the later row. Both alignments of Ughi’s map place the modeled wall east of the drawn court edge. The original 1711 and 1740 Sant’Eufemia entries in the Dorsoduro parish registers remain unexamined. The dates, dimensions and appearance of individual houses around 1729 remain unverified.',
    'Intorno al 1729 Ughi indica la Corte dei Cordarioli. La pianta di Paganuzzi del 1821 mostra una fascia edificata e la rettifica catastale del 1841 riporta le particelle 459 e 460 nella schiera a est del passaggio. La corrispondenza con la schiera ottocentesca è plausibile. Entrambi gli allineamenti della pianta di Ughi collocano il muro del modello a est del margine della corte disegnato. Le voci originali del 1711 e del 1740 per Sant’Eufemia, nei libretti delle parrocchie di Dorsoduro, restano da consultare. Restano da verificare datazione, dimensioni e aspetto delle singole case intorno al 1729.'),
  sources: [giudeccaUghi, giudeccaPaganuzzi, giudeccaSheet2, giudeccaParishGuide],
}

export const giudeccaC1729TraceNotes = {
  'giudecca-corte-grande-block-c1729': {
    title: bi('Corte Grande', 'Corte Grande'),
    note: bi('Ughi locates the Corte Grande and the ranges around it. The short wall facing the court projects into open Campo de’ Nicoli on Paganuzzi’s 1821 plan and onto uncoloured ground south of parcel 466 in the nominal 1841 alignment. Omitting one control point moves part of the projected wall into parcel 466. The 1841 register lookups are built plots 466 and 482 and open plot 483. The original 1711 and 1740 Sant’Eufemia entries remain unexamined. The plans show the court and its built surroundings at group scale. The identity and appearance of any c. 1729 house wall remain unresolved.',
      'Ughi colloca la Corte Grande e i corpi di fabbrica circostanti. Il breve muro rivolto verso la corte ricade nello spazio aperto del Campo de’ Nicoli nella pianta di Paganuzzi del 1821 e nello scoperto a sud della particella 466 nell’allineamento del catasto del 1841. Escludendo un punto di controllo, parte del muro proiettato ricade nella particella 466. Nei registri del 1841 si possono cercare i lotti edificati 466 e 482 e lo scoperto 483. Le voci originali del 1711 e del 1740 per Sant’Eufemia restano da consultare. Le piante documentano la corte e i corpi circostanti nel loro insieme. Restano da verificare l’identità e l’aspetto delle singole pareti esterne delle case intorno al 1729.'),
    sources: [giudeccaUghi, giudeccaPaganuzzi, giudeccaSheet2, giudeccaParishGuide],
  },
  'giudecca-calle-del-mortorio-block-c1729': {
    title: bi('Calle del Mortorio / Montorio', 'Calle del Mortorio / Montorio'),
    note: bi('Ughi names the lane east of Sant’Eufemia. Tassini reports a principal dwelling and eight other houses declared by Zuanantonio Montorio in 1514. The 1841 revision gives separate lookup numbers for the west and east sides of the passage at the quay (567 and 565) and for the built plots farther inland on its east side (563, 562 and 560). The modeled block spans several later plots and open areas. The original 1514 declaration and the 1711 and 1740 Sant’Eufemia entries remain unexamined. Which house, if any, stood on a specific edge around 1729 and how it looked remain unresolved.',
      'Ughi indica la calle a est di Sant’Eufemia. Tassini riferisce che nel 1514 Zuanantonio Montorio dichiarò una casa da statio e altre otto case. La rettifica del 1841 consente di cercare nei registri le particelle sui due lati del passaggio alla fondamenta (567 a ovest e 565 a est) e i lotti edificati più all’interno, sul lato orientale (563, 562 e 560). Il volume del modello comprende più particelle ottocentesche e spazi aperti. La dichiarazione originale del 1514 e le voci del 1711 e del 1740 per Sant’Eufemia restano da consultare. Restano da stabilire quale casa, se ve n’era una, sorgesse su un dato margine intorno al 1729 e quale aspetto avesse.'),
    sources: [giudeccaUghi, giudeccaPaganuzzi, giudeccaSheet1, montorioAccount, giudeccaParishGuide],
  },
}

const riosaEvidenceNote = {
  title: bi('Case Nuove, Santa Marta', 'Case Nuove, Santa Marta'),
  note: bi('17 September 1997 edition. Aerial photographs from 29 April 1994 and 31 August 1999 show the Case Nuove housing rows. The national mosaics and a housing survey dated 17 October 2020 help locate the block between Calle Formenti and Calle Larga Riosa. Tracings shows its approximate footprint. The street photograph dated 18 December 2017 mainly shows the banded building across Calle Larga Riosa. The openings, materials, colours, storey count and eaves height of the Formenti–Riosa block in September 1997 remain unverified.',
    'Edizione del 17 settembre 1997. Le fotografie aeree del 29 aprile 1994 e del 31 agosto 1999 mostrano le file di edifici delle Case Nuove. I mosaici nazionali e un’indagine sulle abitazioni del 17 ottobre 2020 aiutano a individuare il corpo di fabbrica tra Calle Formenti e Calle Larga Riosa. Nei Tracciati ne compare la sagoma approssimativa in pianta. La fotografia del 18 dicembre 2017 mostra soprattutto l’edificio a fasce sull’altro lato di Calle Larga Riosa. Per il corpo tra Formenti e Riosa, nel settembre 1997 restano da verificare le aperture, i materiali, i colori, il numero di piani e l’altezza di gronda.'),
  sources: [
    {
      ...ordinaryReviewSource('1997', 'dorsoduro-1997-iuav-1994', 'dorsoduro'),
      title: bi('1994 aerial record', 'Scheda della ripresa del 1994'),
    },
    {
      ...ordinaryReviewSource('1997', 'dorsoduro-1997-iuav-1999', 'dorsoduro'),
      title: bi('1999 aerial record', 'Scheda della ripresa del 1999'),
    },
    {
      title: bi('2020 housing survey, p. 3', 'Indagine del 2020, p. 3'),
      url: 'https://ocio-venezia.it/media/pages/report/cura-san-marco-14-novembre-2020/50d4aab630-1728405916/2020-10-17-dossier-c.u.r.a.-santa-marta-e-dorsoduro-alto.pdf#page=3',
      rights: bi('C.U.R.A. / OCIO', 'C.U.R.A. / OCIO'),
    },
    {
      title: bi('2017 photograph', 'Fotografia del 2017'),
      url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5897.JPG',
      rights: bi('Conoscere Venezia', 'Conoscere Venezia'),
    },
  ],
}

// The earlier Castello 1500 review's scene check: the final review does not repeat it.
const castello1500SceneCheck = bi(
  '26 November 2026. The normal 1500 scene shows open lagoon over the site of the later Piemonte dock and headland. The camera check after release #24 confirmed it in flat and 3D views. Today shows the dock, and its outline can appear on the modern reference map in Period Tracings.',
  '26 novembre 2026. Nella scena ordinaria del 1500 la laguna aperta copre l’area del futuro bacino Piemonte e della penisola adiacente. Il controllo dopo l’aggiornamento n. 24 lo ha confermato nelle viste in pianta e in 3D. Il bacino compare nella scena Oggi e il suo contorno può apparire sulla carta moderna di riferimento dei Tracciati storici.',
)

const fixedPacketAudits = {
  'san-marco/1913': {
    record: '/reviews/district-audits/san-marco-1913.json',
    note: bi('The 1913 fixed sample covers 41 ordinary walls and 13 mandatory sites and events. The 1911 photoplan locates roof groups, and dated photographs document selected façades and skyline profiles. Historical wall lines, eaves and most finishes still need evidence. Corrections are required and the historical score remains provisional.',
      'Il campione fisso del 1913 comprende 41 muri ordinari e 13 siti ed eventi obbligatori. Il fotopiano del 1911 localizza gruppi di tetti e le fotografie datate documentano alcuni fronti e profili. Tracciati murari storici, quote di gronda e gran parte delle finiture richiedono ancora riscontri. Servono correzioni e il punteggio storico resta provvisorio.'),
  },
  'giudecca/1913': {
    record: '/reviews/district-audits/giudecca-1913.json',
    note: bi('The 1913 Giudecca fixed sample covers 30 ordinary walls and 11 mandatory features and events. Dated sources locate the Redentore, industrial roof groups and reclaimed land patches. Exact ordinary walls, dimensions, finishes and construction dates remain open. The historical score is provisional.',
      'Il campione fissato per la Giudecca nel 1913 comprende 30 muri ordinari e 11 elementi o eventi obbligatori. Le fonti datate localizzano il Redentore, gruppi di coperture industriali e lembi di bonifica. Per gli edifici ordinari restano da verificare tracciati murari, misure, finiture e date di costruzione. Il punteggio storico è provvisorio.'),
  },
  'san-polo/1997': {
    record: '/reviews/district-audits/san-polo-1997.json',
    note: bi('The 17 September 1997 fixed sample covers 30 ordinary entries and seven mandatory records. The August 1996 and 9 July 1998 aerials support approximate roof correspondence. Draw 1 is the roof-scale control. The released Stalon and Pescheria roofs at draw 24 leave an open notch. Exact September colours, eaves, walls and fittings remain open. The area requires corrections and independent review.',
      'Il campione fisso del 17 settembre 1997 comprende 30 voci ordinarie e sette schede obbligatorie. Le ortofoto di agosto 1996 e del 9 luglio 1998 documentano corrispondenze approssimative alla scala dei tetti. Il campione 1 serve da riscontro a questa scala. Le coperture pubblicate dello Stalon e della Pescheria al campione 24 lasciano un varco aperto. Colori esatti, gronde, muri e accessori di settembre restano da verificare. La zona richiede correzioni e una revisione indipendente.'),
  },
  'san-polo/1913': {
    record: '/reviews/district-audits/san-polo-1913.json',
    note: bi('The 1913 fixed packet covers 30 ordinary walls and 10 mandatory features and events. Dated views support the visible Camerlenghi faces and parts of the Pescaria. Individual dates, wall lines, roof coverings and elevations still require checks. The historical score is provisional.',
      'Il campione fissato per il 1913 comprende 30 muri ordinari e 10 elementi o eventi obbligatori. Vedute datate documentano le facce visibili dei Camerlenghi e parti della Pescaria. Restano da verificare le date dei singoli volumi, i tracciati murari, i manti di copertura e le quote. Il punteggio storico è provvisorio.'),
  },
  'santa-croce/1913': {
    record: '/reviews/district-audits/santa-croce-1913.json',
    note: bi('The 1913 fixed packet covers 31 ordinary walls and 14 mandatory features and events. The 1911 photoplan locates roof groups and one approximate Fondaco del Megio roof outline. Individual 1913 wall lines, dates, elevations and finishes remain unresolved. The historical score is provisional.',
      'Il campione fissato per il 1913 comprende 31 muri ordinari e 14 elementi o eventi obbligatori. Il fotopiano del 1911 localizza gruppi di tetti e una sagoma approssimativa della copertura del Fondaco del Megio. Restano da accertare per il 1913 i singoli tracciati murari, le date, le quote e le finiture. Il punteggio storico è provvisorio.'),
  },
}

/** @type {Record<string, string[]>} */
const candidateIds = {
  '1500': [], c1600: ['c1600-arzenti'], c1729: ['catastici-1740', 'cadastre-1808'], '1846': ['cadastre-1808', 'cadastre-austrian'],
  c1863: ['cadastre-austrian'], c1886: ['cadastre-austrian'], '1913': ['cadastre-austrian', 'cadastre-italian'],
  '1997': ['mase-orthophoto-1994-1998', 'veneto-1999-strip45', 'aerofototeca', 'arpav-ctrn-edifici'], today: ['arpav-ctrn-edifici', 'lidar', 'aerofototeca'],
}

export const coverageRows = Object.entries(productionAreas).flatMap(([areaId, { name, extent, check }]) =>
  evidenceEditionIds.map((eraId) => {
    const slot = editionSlot(eraId)
    // The changes just before and after an edition. The baked editions keep their baked neighbours; c. 1600, built back
    // between them, takes 1500 and c. 1729 (scripts/period_city/c1600.py).
    const baked = editionTable.filter(row => row.id !== 'c1600')
    const at = baked.findIndex(row => row.id === eraId)
    const neighbours = eraId === 'c1600' ? { previous: 0, next: 1 } : { previous: baked[at - 1]?.slot, next: baked[at + 1]?.slot }
    // The baked editions compare a revision's baked run, without the slot c. 1600 built it back to.
    // A surface of c. 1600 alone has no baked run.
    const runFor = (/** @type {{first: number, last: number}} */ { first, last }) => eraId === 'c1600' ? { first, last }
      : first === 0.5 && last === 0.5 ? { first: NaN, last: NaN } : { first: first === 0.5 ? 1 : first, last: last === 0.5 ? 0 : last }
    if (Object.hasOwn(islandAreas, areaId)) {
      // An island area has its own stock and dated input, not the city's pipelines (src/island-evidence.js).
      const island = islandCoverage(/** @type {keyof typeof islandAreas} */ (areaId), eraId)
      const { review, status } = areaReview(areaId, eraId)
      return {
        area: name, label: islandAreas[/** @type {keyof typeof islandAreas} */ (areaId)].label, areaId, eraId, extent, owner: name,
        review, status, geometry: island.note, featureIds: island.featureIds ?? [], sourceIds: island.sourceIds, eventIds: [],
        candidateSourceIds: island.candidateSourceIds, grades: island.grades, gaps: [check],
        // A city row's optional audits and historical notes have no island counterpart yet.
        fixedPacketAudit: undefined, fixedAudit: undefined, historicalNote: undefined, additionalHistoricalNotes: undefined,
      }
    }
    const geometry = featureEvidence(eraId, 'ordinary-building')
    const detailed = Object.keys(sites).filter((id) => sites[id].area === areaId)
    const activeRevisions = revisionIds(eraId).filter((id) => revisions[id].area === areaId)
    const activeVolumes = Object.keys(modeledVolumes).filter((id) =>
      modeledVolumes[id].area === areaId && featureEvidence(eraId, id).state === 'present')
    if (areaId === 'san-polo' && marketRangeEditions.includes(eraId)) activeVolumes.push(marketRange.id)
    if (areaId === 'dorsoduro' && eraId === 'c1729') activeVolumes.push(balbiId)
    if (areaId === 'dorsoduro' && eraId === carminiEdition) activeVolumes.push(carminiTowerId)
    if (areaId === 'san-marco' && eraId === '1500') activeVolumes.push(procuratie1500Id)
    if (areaId === 'san-marco' && eraId === 'today') activeVolumes.push(...piazzaTodayIds)
    if (areaId === 'castello' && eraId === sanLorenzo1500.edition) activeVolumes.push(sanLorenzo1500.id)
    const reviewedWalls = eraId === 'today' ? (todayReviewedWalls[areaId] ?? []) : []
    const localWalls = areaId === dieciSaviArea && dieciSaviChimney.editions.includes(eraId)
      ? [dieciSaviChimney.featureId, ...reviewedWalls] : reviewedWalls
    const relatedRevisions = Object.keys(revisions).filter((id) => revisions[id].area === areaId
      && (activeRevisions.includes(id) || runFor(revisions[id]).first === neighbours.next || runFor(revisions[id]).last === neighbours.previous))
    const datedGap = datedCoverageGaps[areaId + '/' + eraId]
    const fixedPacketAudit = fixedPacketAudits[areaId + '/' + eraId]
    const localSurfaces = areaId === 'giudecca' ? eraId === '1997' ? giudecca1997FeatureIds : eraId === 'today' ? giudeccaTodayFeatureIds : [] : []
    const sourceIds = [...new Set([...geometry.sourceIds, ...(datedGap?.sources ?? []),
      ...[...detailed, ...relatedRevisions, ...activeVolumes, ...localWalls, ...localSurfaces].flatMap((id) => featureEvidence(eraId, id).sourceIds)])]
    const { review, status } = areaReview(areaId, eraId)
    if (areaId === 'castello' && eraId === '1500') review.independent = { ...review.independent, followUp: castello1500SceneCheck }
    return {
      area: name, areaId, eraId, extent, owner: name,
      review, status,
      ...(fixedPacketAudit && { fixedPacketAudit }),
      geometry: geometry.note, featureIds: [...detailed, ...activeRevisions, ...activeVolumes, ...localWalls, ...localSurfaces], sourceIds,
      eventIds: [...new Set([...detailed, ...relatedRevisions, ...reviewedWalls].flatMap((id) =>
        featureEvidence(eraId, id).events.map((event) => event.id)))],
      candidateSourceIds: [...candidateIds[eraId],
        ...(slot <= 1 ? ['gianighian-pavanini-housing','morse-calle-rielo'] : []),
        ...(slot <= 1 && ['castello','dorsoduro'].includes(areaId) ? ['trincanato-housing'] : []),
        ...(eraId === 'today' && areaId === 'castello' ? ['lidar-coast'] : [])],
      grades: Object.fromEntries(evidenceAttributes.map((attribute) => [attribute, geometry.attributes[attribute].grade])),
      gaps: [check, ...(datedGap ? [datedGap.note] : []), ordinaryNotes[eraId], ...(slot <= 5 ? [footprintErrorNote(areaId, name)] : [])],
      ...(areaId === 'san-polo' && eraId === 'c1729' ? { historicalNote: vitalbaHousingNote } : {}),
      ...(areaId === 'giudecca' && eraId === '1500' ? { historicalNote: montorioHousingNote } : {}),
      ...(areaId === 'giudecca' && eraId === 'c1729' ? {
        historicalNote: cordamiEvidenceNote, additionalHistoricalNotes: Object.values(giudeccaC1729TraceNotes),
      } : {}),
      ...(areaId === 'dorsoduro' && eraId === '1997' ? { historicalNote: riosaEvidenceNote } : {}),
      ...(areaId === 'cannaregio' && (eraId === '1913' || eraId === '1997')
        ? { fixedAudit: { record: '/reviews/district-audits/cannaregio-' + eraId + '.json' } } : {}),
    }
  }))

export function coverageFor(eraId, area) {
  const match = area?.toLowerCase()
  return coverageRows.find((row) => row.eraId === eraId && (row.areaId === match || row.area.toLowerCase() === match))
}
