// What the reader says about one person at work: the work, why they stand where they do, a grade for each attribute
// with the reason, and the sources, all from the edition's record as scripts/people.mjs ships it with the placements
// (public/city/people/<edition>.json, from research/data/people/<edition>.json).
import { evidenceAttributes } from './evidence-editions.js'
import { escape as h } from './markup.js'
import { gradeRow, words } from './review-common.js'

const noRoof = {
  en: 'A person has no roof.',
  it: 'Una persona non ha copertura.',
}

/**
 * @typedef {object} PersonPlacement
 * @property {string} id
 * @property {string} activity
 * @property {[number, number]} coordinate
 * @property {number} bearing
 * @property {string} rule The rule that placed the figure, or `figure` for one placed by itself.
 * @property {string} anchor The wellhead, site, plot or landing the figure works at.
 * @property {number} nudgedM
 * @property {number} walkM A short walk in metres along the bearing, negative for the opposite direction.
 */

/** The shipped row as a placement. @returns {PersonPlacement} */
export function personPlacement([id, activity, lng, lat, bearing, rule, anchor, nudgedM, walkM = 0]) {
  return { id, activity, coordinate: [lng, lat], bearing, rule, anchor, nudgedM, walkM }
}

/** Both participants reach for the handles of one load. */
export const sharesLoad = action => action === 'basket' || action === 'parcel' || action === 'fish'

/**
 * The graded record of one person, with the sources its grades cite.
 * @param {any} record The edition's people record. @param {PersonPlacement} placement
 */
export function personEvidence(record, placement) {
  const activity = record.activities[placement.activity]
  const rule = placement.rule === 'figure' ? undefined : record.rules[placement.rule]
  const figure = rule ? undefined : record.figures.find((/** @type {{id: string}} */ { id }) => id === placement.id)
  const position = rule?.position ?? figure.position
  // The regulars at a market or garden keep their usual record. Only the people sharing the action get its account.
  const encounter = record.encounters?.find(group => group.actors.some(actor => actor.id === placement.id))
  const index = encounter?.actors.findIndex(actor => actor.id === placement.id)
  const action = encounter?.action
  let pose
  if (sharesLoad(action)) pose = 'offer'
  else if (action === 'dress-stone') pose = index ? 'brush' : 'chisel'
  else if (action === 'carry-stone') pose = index ? 'chisel' : 'lower'
  else if (action === 'collect' && index === 1) pose = 'walk'
  else if (index === 0 && ['gather', 'fodder'].includes(action)) pose = 'gather'
  else if (index === 0 && ['rest', 'pass', 'collect'].includes(action)) pose = 'lower'
  /** @type {Record<string, {grade: string, reason: {en: string, it: string}, sourceIds: string[]}>} */
  const attributes = {
    position,
    footprint: pose && encounter.footprint ? encounter.footprint : activity.grades.footprint,
    height: activity.grades.height,
    roof: { grade: 'N', reason: noRoof, sourceIds: [] },
    appearance: encounter?.appearance ?? activity.grades.appearance,
    // Island activities share a model across sites, but each delivery or harvest is dated locally.
    date: placement.rule.startsWith('island-') ? { ...activity.grades.date, sourceIds: position.sourceIds } : activity.grades.date,
  }
  const sourceIds = [...new Set(Object.values(attributes).flatMap(({ sourceIds }) => sourceIds))]
  /** @type {{title: {en: string, it: string}, url: string}[]} */
  const sources = sourceIds.map(id => record.sources[id])
  const site = rule?.sites?.find((/** @type {{id: string}} */ { id }) => id === placement.anchor)
  return {
    ...placement, name: figure?.name ?? activity.name, description: encounter?.description ?? activity.description,
    form: pose ? { ...activity.form, pose } : activity.form, attributes, sources,
    where: site?.name ?? rule?.where ?? figure?.where,
    conjectural: Boolean(record.conjectural || rule?.conjectural || figure?.conjectural),
    work: encounter ? { action, index } : undefined,
  }
}

/** The person's grade for an inspection attribute: its weakest graded attribute when none is named. */
export function personGrade(/** @type {ReturnType<typeof personEvidence>} */ evidence, /** @type {string} */ attribute) {
  if (attribute === 'roof') return 'N'
  const key = ['material', 'colour'].includes(attribute) ? 'appearance' : attribute
  if (evidence.attributes[key]) return evidence.attributes[key].grade
  return Object.values(evidence.attributes).filter(({ grade }) => grade !== 'N')
    .reduce((weakest, { grade }) => grade > weakest ? grade : weakest, 'A')
}

/**
 * @param {string} eraId
 * @param {{person?: ReturnType<typeof personEvidence>}} properties
 * @param {'en' | 'it'} locale
 */
export function personCard(eraId, properties, locale) {
  const person = properties.person
  if (!person) return ''
  const t = words[locale]
  const title = person.name[locale].charAt(0).toLocaleUpperCase(locale) + person.name[locale].slice(1)
  const height = locale === 'it'
    ? `Alta circa ${person.form.heightM.toLocaleString('it')} m.`
    : `About ${person.form.heightM} m tall.`
  const where = person.where?.[locale] ?? ''
  const nudge = person.nudgedM ? (locale === 'it'
    ? ` Spostata di ${person.nudgedM.toLocaleString('it')} m dal punto registrato, per stare su suolo libero.`
    : ` Moved ${person.nudgedM} m from its recorded place to stand on open ground.`) : ''
  const conjectural = person.conjectural ? (locale === 'it'
    ? 'Congetturale: questo lavoro sta in un luogo che l’atlante disegna per congettura, e ne condivide l’incertezza.'
    : 'Conjectural: this work stands in a place the atlas draws by conjecture, and shares its uncertainty.') : ''
  const sample = locale === 'it'
    ? 'La mappa mostra un campione di persone. Le dimensioni dei gruppi sono indicative.'
    : 'The map shows a sample of people. Group sizes are illustrative.'
  const rows = evidenceAttributes.map((attribute, index) => {
    const { grade, reason } = person.attributes[attribute]
    const word = grade === 'N' ? t.notApplicable : t.grades['ABCD'.indexOf(grade)]
    return `<div${gradeRow(grade)}><dt>${h(t.attrs[index])}</dt><dd><details><summary>${h(grade)} · ${h(word)}</summary><p>${h(reason[locale])}</p></details></dd></div>`
  }).join('')
  const links = person.sources.map(({ title: name, url }) =>
    `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(name[locale])}</a></li>`).join('')
  return `<section data-person-record>
    <h3>${h(title)}</h3>
    <p class="record-id">${h([eraId, person.id].join(' / '))}</p>
    <p>${h(person.description[locale])} ${h(height)}</p>
    ${where || nudge ? `<p>${h(where)}${h(nudge)}</p>` : ''}
    ${conjectural ? `<p>${h(conjectural)}</p>` : ''}
    <p>${h(sample)}</p>
    <dl class="attribute-grades">${rows}</dl>
    <h3>${h(t.sources)}</h3><ul>${links}</ul></section>`
}
