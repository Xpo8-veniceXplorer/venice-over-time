// The wellheads and the flagstaff of the 1500 edition, read on de' Barbari's woodcut, and their record card.
// research/notes/city/campo-fixtures-1500.md describes the fields. No mesh imports: the reader loads this module.
import data from '../research/data/period-city/campo-fixtures-1500.json' with { type: 'json' }
// The fixtures of 1500 that c. 1600 keeps, with their c. 1600 date grade.
import c1600 from '../research/data/period-city/campo-fixtures-c1600.json' with { type: 'json' }
import { evidenceAttributes } from './evidence-editions.js'
import { escape as h } from './markup.js'
import { gradeRow, words } from './review-common.js'

/** @typedef {(typeof data.fixtures)[number]} CampoFixture */

export const campoFixtureForms = data.forms
/** @type {readonly CampoFixture[]} */
export const campoFixtures1500 = data.fixtures
export const campoFixtureHolds1500 = data.holds
export const campoFixtureSources = data.sources

/** The fixtures an edition draws: 1500's, and those c. 1600 keeps. @param {string} eraId */
export function campoFixturesFor(eraId) {
  if (eraId === data.edition) return campoFixtures1500
  if (eraId === c1600.edition) return campoFixtures1500.filter(({ id }) => c1600.standing.includes(id))
  return []
}

/**
 * The six graded attributes of one fixture and its sources: the placement grades its position,
 * its form grades the rest, and in c. 1600 the date is carried from the woodcut.
 * @param {CampoFixture} fixture @param {string} [eraId]
 */
export function campoFixtureEvidence(fixture, eraId = data.edition) {
  const form = data.forms[/** @type {keyof typeof data.forms} */ (fixture.kind)]
  const date = eraId === c1600.edition ? { date: c1600.date[/** @type {keyof typeof c1600.date} */ (fixture.kind)] } : {}
  const grades = { position: data.placements[/** @type {keyof typeof data.placements} */ (fixture.placement)], ...form.grades, ...date }
  return {
    id: fixture.id, label: fixture.name, reading: fixture.reading,
    grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, grades[attribute]])),
    sourceIds: [...form.sourceIds, 'vpc-placements', 'osm'],
  }
}

/**
 * @param {string} eraId
 * @param {{campoFixture?: ReturnType<typeof campoFixtureEvidence>}} properties
 * @param {'en' | 'it'} locale
 */
export function campoFixtureCard(eraId, properties, locale) {
  const record = properties.campoFixture
  if (!record) return ''
  const t = words[locale]
  const rows = evidenceAttributes.map((attribute, index) => {
    const { grade, reason } = record.grades[attribute]
    const word = grade === 'N' ? t.notApplicable : t.grades['ABCD'.indexOf(grade)]
    return `<div${gradeRow(grade)}><dt>${h(t.attrs[index])}</dt><dd><details><summary>${h(grade)} · ${h(word)}</summary><p>${h(reason[locale])}</p></details></dd></div>`
  }).join('')
  const links = record.sourceIds.map(id => {
    const { title, url } = data.sources[/** @type {keyof typeof data.sources} */ (id)]
    return `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(title[locale])}</a></li>`
  }).join('')
  return `<section data-campo-fixture-record>
    <h3>${h(record.label[locale])}</h3><p class="record-id">${h(eraId)} / ${h(record.id)}</p>
    <p>${h(record.reading[locale])}</p>
    <dl class="attribute-grades">${rows}</dl>
    <h3>${h(t.sources)}</h3><ul>${links}</ul></section>`
}
