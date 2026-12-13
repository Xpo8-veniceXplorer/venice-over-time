// What the reader says about one boat: its type, why it lies where it does, its size, a grade for each attribute
// with the reason, and the sources, all from the edition's boat record (research/data/boats/<edition>.json).
import { speedUp } from './boat-motion.js'
import { escape as h } from './template.js'

export const islandBoatAreas = ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands']
const bi = (en, it) => ({ en, it })
const islandPosition = bi(
  'An illustrative boat near a settlement or landing of this period. The sources describe the craft and traffic of Venice. The number, mix and places around the islands are conjectural.',
  'Una barca esemplificativa presso un abitato o un approdo dell’epoca. Le fonti descrivono le imbarcazioni e il traffico di Venezia. Il numero, i tipi e le posizioni intorno alle isole sono ipotetici.')
const labels = {
  position: bi('Position', 'Posizione'), footprint: bi('Footprint', 'Impronta'), height: bi('Height', 'Altezza'),
  roof: bi('Roof', 'Copertura'), appearance: bi('Appearance', 'Aspetto'), date: bi('Date', 'Data'),
  motion: bi('Motion', 'Movimento'),
}
const waters = { rio: bi('a rio', 'un rio'), canal: bi('a canal', 'un canale'), open: bi('open water', 'acque aperte') }
const noRoof = bi('A boat has no roof; any cabin is graded with its height and appearance.',
  'Una barca non ha copertura; le eventuali cabine sono valutate con l’altezza e l’aspetto.')

/**
 * @typedef {object} BoatPlacement
 * @property {string} id
 * @property {string} type
 * @property {[number, number]} coordinate
 * @property {number} bearing
 * @property {'berth' | 'moored' | 'under-way'} rule
 * @property {'' | 'rio' | 'canal' | 'open'} water
 * @property {string} area
 * @property {number} nudgedM
 */

/** The shipped row [id, type, lng, lat, bearing, rule, water, area, nudge] as a placement. @returns {BoatPlacement} */
export function boatPlacement([id, type, lng, lat, bearing, rule, water, area, nudgedM]) {
  return { id, type, coordinate: [lng, lat], bearing, rule, water, area, nudgedM }
}

/**
 * The graded record of one placed boat, with the sources its grades cite.
 * @param {any} record The edition's boat record. @param {BoatPlacement} placement
 */
export function boatEvidence(record, placement) {
  const type = record.types[placement.type]
  const rule = placement.rule === 'berth' ? record.berths.find(({ id }) => id === placement.id).position
    : record[placement.rule === 'moored' ? 'moored' : 'underWay']
  /** @type {Record<string, {grade: string, reason: {en: string, it: string}, sourceIds: string[]}>} */
  const attributes = {
    position: placement.rule !== 'berth' && islandBoatAreas.includes(placement.area)
      ? { grade: 'D', reason: islandPosition, sourceIds: rule.sourceIds }
      : { grade: rule.grade, reason: rule.reason, sourceIds: rule.sourceIds },
    ...Object.fromEntries(['footprint', 'height', 'appearance', 'date'].map(key => [key, type.grades[key]])),
  }
  // A boat under way moves at its type's speed with its crew aboard, graded together as its motion.
  if (placement.rule === 'under-way' && type.grades.motion) attributes.motion = type.grades.motion
  const sourceIds = [...new Set(Object.values(attributes).flatMap(({ sourceIds }) => sourceIds))]
  /** @type {{title: {en: string, it: string}, url: string}[]} */
  const sources = sourceIds.map(id => record.sources[id])
  return { ...placement, name: type.name, description: type.description, form: type.form, attributes, sources }
}

/** The boat's grade for an inspection attribute: its weakest graded attribute when none is named. */
export function boatGrade(evidence, attribute) {
  if (attribute === 'roof') return 'N'
  const key = ['material', 'colour'].includes(attribute) ? 'appearance' : attribute
  if (evidence.attributes[key]) return evidence.attributes[key].grade
  return Object.values(evidence.attributes).reduce((weakest, { grade }) => grade > weakest ? grade : weakest, 'A')
}

/** @param {string} eraId @param {{boat?: ReturnType<typeof boatEvidence>}} properties @param {'en' | 'it'} locale */
export function boatCard(eraId, properties, locale) {
  const boat = properties.boat
  if (!boat) return ''
  const { lengthM, beamM } = boat.form
  const size = locale === 'it'
    ? `Lunghezza circa ${lengthM.toLocaleString('it')} m, larghezza ${beamM.toLocaleString('it')} m.`
    : `About ${lengthM} m long and ${beamM} m in the beam.`
  const where = boat.rule === 'berth' ? bi('Placed one by one.', 'Collocazione individuale.')
    : boat.rule === 'moored' && islandBoatAreas.includes(boat.area)
      ? bi(`Moored by an island on ${waters[boat.water].en}.`, `All’ormeggio lungo la riva di un’isola, su ${waters[boat.water].it}.`)
      : boat.rule === 'moored' ? bi(`Moored along the bank of ${waters[boat.water].en}, at the edition’s density for this water.`,
        `All’ormeggio lungo la riva di ${waters[boat.water].it}, alla densità dell’edizione per queste acque.`)
        : bi(`Under way on ${waters[boat.water].en}.`, `In navigazione su ${waters[boat.water].it}.`)
  const nudge = boat.nudgedM ? (locale === 'it'
    ? ` Spostamento di ${boat.nudgedM} m dal punto registrato, al posto più vicino libero sull’acqua.`
    : ` Moved ${boat.nudgedM} m from its recorded place to the nearest place clear on the water.`) : ''
  // The motion's reason gives the type's speed; the map draws it faster.
  const pace = boat.attributes.motion ? (locale === 'it'
    ? ` Sulla mappa si muove a ${speedUp.toLocaleString('it')} volte la velocità indicata alla voce Movimento.`
    : ` On the map it moves at ${speedUp} times the speed given under Motion.`) : ''
  /** @type {[string, {grade: string, reason: {en: string, it: string}}][]} */
  const rows = [...Object.entries(boat.attributes).slice(0, 3), ['roof', { grade: 'N', reason: noRoof }],
    ...Object.entries(boat.attributes).slice(3)]
  const links = boat.sources.map(({ title, url }) =>
    `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(title[locale])}</a></li>`).join('')
  return `<section data-boat-record>
    <h3>${h(boat.name[locale].charAt(0).toLocaleUpperCase(locale) + boat.name[locale].slice(1))}</h3>
    <p class="record-id">${h([eraId, boat.id].join(' / '))}</p>
    <p>${h(boat.description[locale])} ${h(size)}</p>
    <p>${h(where[locale])}${h(nudge)}${h(pace)}</p>
    <dl class="attribute-grades">${rows.map(([key, { grade, reason }]) =>
    `<div><dt>${h(labels[key][locale])}</dt><dd><details><summary>${h(grade)}</summary><p>${h(reason[locale])}</p></details></dd></div>`).join('')}</dl>
    <h3>${locale === 'it' ? 'Fonti' : 'Sources'}</h3><ul>${links}</ul></section>`
}
