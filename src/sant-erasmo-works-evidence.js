// The named structures of the sant-erasmo island area that the area's dated input draws as their own models, each graded on
// its own sources: the Tezon Grande, the Torre Massimiliana, the Ridotto Nuovo's casemate and the parish church of 1928–29.
// Their states are research/data/islands/sant-erasmo.json's landmarks; Today draws them all. Evidence:
// research/notes/registers/islands-sant-erasmo.md. The models are in src/sant-erasmo-works.js.
import input from '../research/data/islands/sant-erasmo.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'

export const tezonGrandeId = 'tezon-grande'
export const torreMassimilianaId = 'torre-massimiliana'
export const casemateId = 'ridotto-nuovo-casemate'
export const churchId = 'sant-erasmo-church'
export const santErasmoWorkIds = [tezonGrandeId, torreMassimilianaId, casemateId, churchId]

/** Whether a structure stands in an edition, from the area's dated input. Today draws every one. @param {string} eraId @param {string} id */
export function santErasmoWorkStands(eraId, id) {
  if (eraId === 'today') return santErasmoWorkIds.includes(id)
  // c. 1600 is built back from c. 1729 (research/data/period-city/c1600-build.json).
  if (eraId === 'c1600') return santErasmoWorkStands('c1729', id)
  return /** @type {Record<string, { landmarks?: Record<string, string> }>} */ (input.editions)[eraId]?.landmarks?.[id] === 'standing'
}

/** A source the area's input cites, registered under the id it gives. @param {string} id */
const cited = id => {
  const source = Object.values(/** @type {Record<string, { sources: { id: string, title: string, url: string }[] }>} */ (input.editions))
    .flatMap(({ sources }) => sources).find(source => source.id === id)
  if (!source) throw new Error('The Sant’Erasmo input cites no source ' + id)
  return addReference(id, source.title, '', source.url, { title: bi(source.title, source.title) })
}
const outlines = ['veneto-edifici-2010', 'osm-islands-2026-12-11']
/** @param {string} grade @param {string[]} sourceIds @param {{ en: string, it: string }} note */
const row = (grade, sourceIds, note) => ({ grade, sourceIds, note })
const carried = bi(' The outline is carried back from the survey, C.', ' La sagoma è riportata indietro dal rilievo, C.')
const surveyed = bi(' A surveyed outline, B as for the islands’ Today outlines.', ' Una sagoma rilevata, B come per le sagome odierne delle isole.')
/** A footprint row, C when carried back and B Today. @param {string} eraId @param {string[]} sourceIds @param {{ en: string, it: string }} note */
const footprint = (eraId, sourceIds, note) => eraId === 'today'
  ? row('B', sourceIds, bi(note.en + surveyed.en, note.it + surveyed.it))
  : row('C', sourceIds, bi(note.en + carried.en, note.it + carried.it))
/** How a 1997 record reaches an edition: carried back before 1997 and forward to Today. @param {string} eraId */
const fromRecord = eraId => eraId === '1997' ? bi(' C.', ' C.')
  : eraId === 'today' ? bi(' Carried forward to Today, C.', ' Riportato a oggi, C.')
    : bi(` Carried back to ${eraId.replace(/^c/, 'c. ')}, C.`, ` Riportato al ${eraId.replace(/^c(\d+)$/, '$1 circa')}, C.`)

/** @type {Record<string, (eraId: string) => { label: { en: string, it: string }, note: { en: string, it: string }, attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }>} */
const records = {
  [tezonGrandeId]: eraId => {
    const [osm, wiki, view] = ['se-osm-tezon', 'se-wiki-lazzaretto', 'se-visentini-lazzaretto'].map(cited)
    return {
      label: bi('Lazzaretto Nuovo · Tezon Grande', 'Lazzaretto Nuovo · Tezon Grande'),
      note: bi('The long warehouse of the quarantine station, which stood by 1593, drawn on its surveyed outline as a hall under a gabled roof.',
        'Il lungo magazzino del lazzaretto, in piedi entro il 1593, disegnato sulla sua sagoma rilevata come un capannone sotto un tetto a due falde.'),
      attributes: {
        position: row('C', [osm, ...outlines], bi('On its outline in the regional survey and OpenStreetMap (way 141997401), carried back, C.',
          'Sulla sua sagoma nel rilievo regionale e in OpenStreetMap (elemento 141997401), riportata indietro, C.')),
        footprint: footprint(eraId, [osm, ...outlines], bi('The hall is about 105 by 22 m, with a small annex on its south side. Visentini’s and Tironi’s views show long ranges here but give no plan.',
          'Il capannone misura circa 105 per 22 m, con un piccolo annesso sul lato sud. Le vedute di Visentini e di Tironi mostrano qui lunghi corpi ma non danno una pianta.')),
        height: row('C', [view, wiki], bi('No source measures it. The eaves are drawn at 7 m and the roof at a 22° pitch, a tall single-storey hall, as the long ranges stand in Visentini’s view of 1735–38: an estimate, C.',
          'Nessuna fonte lo misura. La gronda è a 7 m e il tetto a 22° di pendenza, un alto capannone a un piano, come i lunghi corpi nella veduta di Visentini del 1735–38: una stima, C.')),
        roof: row('C', [view], bi('A gabled roof along the hall, as Visentini’s view of 1735–38 shows the long ranges under pitched roofs: B for the ranges at the plate’s date, C for this building.',
          'Un tetto a due falde lungo il capannone, come la veduta di Visentini del 1735–38 mostra i lunghi corpi sotto tetti a falde: B per i corpi alla data della lastra, C per questo edificio.')),
        appearance: row('C', [wiki, view], bi('A plain hall; the sources read do not record its wall finish, so the walls take an undetermined tone, C.',
          'Un capannone semplice; le fonti lette non ne registrano la finitura dei muri, perciò i muri hanno una tinta indeterminata, C.')),
        date: row('C', [wiki], bi('Merchants’ inscriptions of 1593 and 1595 on its walls show it stood by 1593 (Wikipedia, without footnotes). Its construction date is not known, so C.',
          'Iscrizioni di mercanti del 1593 e del 1595 sui suoi muri mostrano che esisteva entro il 1593 (Wikipedia, senza note). La data di costruzione non è nota, perciò C.')),
      },
    }
  },
  [torreMassimilianaId]: eraId => {
    const [osm, record, wiki, forti] = ['se-osm-torre', 'se-crv-torre', 'se-wiki-torre', 'se-forti'].map(cited)
    return {
      label: bi('Sant’Erasmo · Torre Massimiliana', 'Sant’Erasmo · Torre Massimiliana'),
      note: bi('The Austrian gun tower of 1843–44 at Sant’Erasmo’s south-west tip, drawn as a two-storey drum of brick and Istrian stone under its gun platform of earth and grass, with its domed stair turret. The polygonal earthwork and the moat around it are held.',
        'La torre d’artiglieria austriaca del 1843–44 sulla punta sud-ovest di Sant’Erasmo, disegnata come un tamburo di due piani in laterizio e pietra d’Istria sotto la piattaforma dei cannoni in terra ed erba, con la torretta della scala a cupoletta. Il bastione poligonale in terra e il fossato attorno restano in sospeso.'),
      attributes: {
        position: row('C', [osm, record, ...outlines], bi('At its outline in the regional survey and OpenStreetMap (relation 17583412). Four sources put it at the south-west tip; the regional record’s “south-east” is an error. C.',
          'Sulla sua sagoma nel rilievo regionale e in OpenStreetMap (relazione 17583412). Quattro fonti la pongono sulla punta sud-ovest; il «sud-est» della scheda regionale è un errore. C.')),
        footprint: footprint(eraId, [osm, wiki, record, ...outlines], bi('The circular outline is about 28 m across; Wikipedia gives a polygonal base 25 m across. The regional record puts the spiral stair in a shaft tangent to the wall, inside a masonry turret: the turret, 3 m across, is placed where the outline bulges on the west side, since the record does not say where it stands.',
          'La sagoma circolare misura circa 28 m; Wikipedia indica una base poligonale di 25 m. La scheda regionale colloca la scala a chiocciola in un pozzo tangente al muro, dentro una torretta in muratura: la torretta, larga 3 m, è posta dove la sagoma si allarga sul lato ovest, perché la scheda non dice dove stia.')),
        height: row('C', [record, wiki], bi('The regional record and Wikipedia give two storeys; no height is measured. The drum is drawn 9 m high, two storeys of 4.5 m, the earth bank round the platform 0.8 m above it, and the stair turret 11 m to the foot of its 1 m dome: estimates, C.',
          'La scheda regionale e Wikipedia indicano due piani; nessuna altezza è misurata. Il tamburo è alto 9 m, due piani di 4,5 m, il terrapieno attorno alla piattaforma 0,8 m più su e la torretta della scala 11 m fino all’imposta della cupoletta di 1 m: stime, C.')),
        roof: row('C', [record], bi(`The regional record of 1997 describes rampant barrel vaults in masonry under a cover of earth and grass, the platform where the guns turned on a rail, and a small dome over the stair turret. The vaults are hidden, so the top is drawn as grassed earth within a low earth bank, and the turret under its dome.${fromRecord(eraId).en}`,
          `La scheda regionale del 1997 descrive volte a botte rampanti in muratura sotto una copertura di terra ed erba, la piattaforma dove i cannoni giravano su rotaia, e una cupoletta sulla torretta della scala. Le volte non si vedono, perciò la sommità è disegnata come terra erbosa dentro un basso terrapieno, e la torretta sotto la sua cupoletta.${fromRecord(eraId).it}`)),
        appearance: row('C', [record, forti], bi('Brick and Istrian stone, as the regional record gives the walls: a brick drum with a stone band at the platform. The record’s gun ports and arched window frames on the first floor are not drawn, since their number is not recorded. The grassed top takes a turf green, as no period material covers earth and grass. C.',
          'Laterizio e pietra d’Istria, come la scheda regionale indica i muri: un tamburo in laterizio con una fascia di pietra alla piattaforma. Le cannoniere e le cornici di finestre ad arco del primo piano della scheda non sono disegnate, perché il loro numero non è registrato. La sommità erbosa ha un verde prato, perché nessun materiale d’epoca copre terra ed erba. C.')),
        date: row('C', [wiki, record, forti], bi('Built in 1843–44 inside the French fort of 1811–14 (regional record, Wikipedia, F’Orti). The sources agree but none is a primary record, so C.',
          'Costruita nel 1843–44 dentro il forte francese del 1811–14 (scheda regionale, Wikipedia, F’Orti). Le fonti concordano ma nessuna è un documento primario, perciò C.')),
      },
    }
  },
  [casemateId]: eraId => {
    const [osm, record, forti] = ['se-osm-ridotto', 'se-crv-ridotto-nuovo', 'se-forti'].map(cited)
    return {
      label: bi('Punta Vela · casemate of the Ridotto Nuovo', 'Punta Vela · casamatta del Ridotto Nuovo'),
      note: bi('The trilobed brick casemate of the Ridotto Sant’Erasmo Nuovo, of 1832–33, drawn as one storey under a pavilion roof. The lunette, its moat and the Carnot wall are held.',
        'La casamatta trilobata in laterizio del Ridotto Sant’Erasmo Nuovo, del 1832–33, disegnata a un piano sotto un tetto a padiglione. La lunetta, il fossato e il muro alla Carnot restano in sospeso.'),
      attributes: {
        position: row('C', [osm, record, ...outlines], bi('At Punta Vela, on its outline in the regional survey, which OpenStreetMap names Ridotto Sant’Erasmo (way 177046738). C.',
          'A Punta Vela, sulla sua sagoma nel rilievo regionale, che OpenStreetMap chiama Ridotto Sant’Erasmo (elemento 177046738). C.')),
        footprint: footprint(eraId, [osm, record, ...outlines], bi('The trilobed outline of the survey matches the trilobed casemate the regional record describes.',
          'La sagoma trilobata del rilievo corrisponde alla casamatta trilobata descritta dalla scheda regionale.')),
        height: row('C', [record], bi('One storey, as the regional record gives it; no height is measured. The walls are drawn 4 m high and the roof rises 2 m to its apex, 6 m above the ground: an estimate, C.',
          'Un piano, come lo indica la scheda regionale; nessuna altezza è misurata. I muri sono alti 4 m e il tetto sale di 2 m fino al vertice, a 6 m dal suolo: una stima, C.')),
        roof: row('C', [record], bi('A pavilion roof of several pitches in coppi on timber trusses, as the regional record of 1997 describes. It is drawn with a pitch from every wall, the three lobes included, to one apex over the casemate’s centre, C.',
          'Un tetto a padiglione a più falde in coppi su capriate lignee, come lo descrive la scheda regionale del 1997. È disegnato con una falda da ogni muro, compresi i tre lobi, fino a un unico vertice sopra il centro della casamatta, C.')),
        appearance: row('C', [record, forti], bi('Brick and Istrian stone, as the regional record gives the walls; drawn in brick. C.', 'Laterizio e pietra d’Istria, come la scheda regionale indica i muri; disegnata in laterizio. C.')),
        date: row('C', [record, forti], bi('The regional record dates the casemate to 1832–33 from the Austrian map; the lunette may be of 1811–14 (unverified). C.',
          'La scheda regionale data la casamatta al 1832–33 dalla mappa austriaca; la lunetta potrebbe essere del 1811–14 (non verificato). C.')),
      },
    }
  },
  [churchId]: eraId => {
    const [osm, record, wiki] = ['se-osm-church', 'se-crv-church', 'se-wiki-santerasmo'].map(cited)
    return {
      label: bi('Sant’Erasmo · parish church of 1928–29', 'Sant’Erasmo · chiesa parrocchiale del 1928–29'),
      note: bi('Brenno Del Giudice’s church of 1928–29, drawn as its single nave under two joined pitches, with the lower side body under two staggered pitches and the apse.',
        'La chiesa di Brenno Del Giudice del 1928–29, disegnata come la sua navata unica sotto due falde collegate, con il corpo laterale più basso sotto due falde sfalsate e l’abside.'),
      attributes: {
        position: row('C', [osm, record, ...outlines], bi('On its outline in the regional survey and OpenStreetMap (way 141996824), on the site where it was built in 1928–29. C.',
          'Sulla sua sagoma nel rilievo regionale e in OpenStreetMap (elemento 141996824), nel sito dove fu costruita nel 1928–29. C.')),
        footprint: footprint(eraId, [osm, record, ...outlines], bi('The nave stands on the outline’s main body, 27.2 by 16.4 m, with the apse to the east and the side body, 18 by 5.1 m, along its south-east flank. The regional record describes external side porticoes; the outline holds only this side body, so a portico on the other flank, if open, is not in the survey and is held.',
          'La navata sta sul corpo principale della sagoma, 27,2 per 16,4 m, con l’abside a est e il corpo laterale, 18 per 5,1 m, lungo il fianco sud-est. La scheda regionale descrive portici laterali esterni; la sagoma comprende solo questo corpo laterale, perciò un portico sull’altro fianco, se aperto, non è nel rilievo e resta in sospeso.')),
        height: row('C', [record], bi('One storey, as the regional record gives it; no height is recorded. The side body and the apse are drawn 4.5 m high and the nave 9 m to its eaves, its ridge at 12.3 m under a 22° pitch: estimates, C.',
          'Un piano, come lo indica la scheda regionale; nessuna altezza è registrata. Il corpo laterale e l’abside sono alti 4,5 m e la navata 9 m alla gronda, con il colmo a 12,3 m sotto una pendenza di 22°: stime, C.')),
        roof: row('C', [record], bi('The regional record of 1997 gives the nave two joined pitches in coppi on trusses, and the side bodies two staggered pitches in coppi on beams. The side body is drawn with its ridge set towards the nave. The apse’s roof is not described and is drawn flat at the side body’s height. C.',
          'La scheda regionale del 1997 dà alla navata due falde collegate in coppi su capriate e ai corpi laterali due falde sfalsate in coppi su travature. Il corpo laterale è disegnato con il colmo spostato verso la navata. Il tetto dell’abside non è descritto ed è disegnato piano all’altezza del corpo laterale. C.')),
        appearance: row('C', [record], bi('Brick under plaster, as the regional record gives the walls; drawn in the plaster tone. C.',
          'Laterizio intonacato, come la scheda regionale indica i muri; disegnati nella tinta dell’intonaco. C.')),
        date: row('C', [record, wiki], bi('Rebuilt in 1928 by Brenno Del Giudice (regional record) and consecrated on 27 October 1929 (Wikipedia, after Crovato). C.',
          'Ricostruita nel 1928 da Brenno Del Giudice (scheda regionale) e consacrata il 27 ottobre 1929 (Wikipedia, da Crovato). C.')),
      },
    }
  },
}

/**
 * A structure's evidence record in an edition that draws it, in the shape of featureEvidence (src/city-evidence.js).
 * @param {string} eraId @param {string} id
 */
export function santErasmoWorkEvidence(eraId, id) {
  if (!Object.hasOwn(records, id) || !santErasmoWorkStands(eraId, id)) return undefined
  const { label, note, attributes } = records[id](eraId)
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'sant-erasmo', state: 'present', form: label, note, attributes, sourceIds, events: [] }
}
