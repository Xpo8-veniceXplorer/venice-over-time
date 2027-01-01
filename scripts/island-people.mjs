// Append dated island rules to the edition's ordinary work record, before scripts/people.mjs checks its ground.
// The site sources date needs or cultivation. The sample, its loads and the short journeys are inferences.
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import islandWork from '../research/data/island-people.json' with { type: 'json' }

// Landmark meshes replace these footprints in the city tiles. Keep the same reserves clear of people and their loads.
export const islandClearances = ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands'].flatMap(area => {
  const { sites } = JSON.parse(readFileSync(new URL(`../research/data/islands/${area}.json`, import.meta.url), 'utf8'))
  return Object.values(sites).map(site => site.clearance)
})

/** @param {any} record @param {number} year */
export function addIslandPeople(record, year) {
  const rules = Object.entries(islandWork.rules).filter(([, { years }]) => year >= years[0] && year <= years[1])
  if (!rules.length) return record
  for (const [id, rule] of rules) {
    record.rules[id] = rule
    for (const key of rule.position.sourceIds) record.sources[key] = islandWork.sources[key]
  }

  // Borrow stature, working clothes and the carrier’s load where available. A delivery does not imply a Rialto guild or market.
  const porter = record.activities['cart-porter'] ?? record.activities.porter
  const model = porter ?? record.activities.gardener
  const { height, appearance } = model.grades
  const cart = model.form.pose === 'cart'
  const carriers = rules.filter(([, rule]) => Object.hasOwn(rule.mix, 'island-carrier'))
  const sourceIds = [...new Set(carriers.flatMap(([, rule]) => rule.position.sourceIds))]
  record.activities['island-carrier'] = {
    name: { en: 'worker delivering supplies', it: 'addetto alle consegne' },
    description: cart
      ? { en: 'A worker takes supplies a short distance by hand cart.', it: 'Un addetto porta le provviste per un breve tratto con il carrello.' }
      : { en: 'A worker carries supplies ashore on his back.', it: 'Un addetto trasporta a spalla le provviste sbarcate.' },
    years: cart ? [1997, 2026] : [700, 1913],
    form: { ...model.form, pose: cart ? 'cart' : 'sack' },
    grades: {
      height, appearance,
      footprint: porter?.grades.footprint ?? { grade: 'C', sourceIds, reason: {
        en: 'The excavations document a landing. The sack and the room needed to carry it are illustrative.',
        it: 'Gli scavi documentano un approdo. Il sacco e lo spazio per trasportarlo sono indicativi.',
      } },
      date: { grade: 'C', sourceIds, reason: {
        en: 'A delivery is inferred from the dated use of this place. The lagoon’s transport practices suggest how supplies might have moved. No individual journey is recorded.',
        it: 'La consegna si deduce dall’uso documentato del luogo. Le pratiche di trasporto lagunari suggeriscono come si potessero spostare le provviste. Il singolo tragitto non è documentato.',
      } },
    },
  }
  // A carrier can borrow the early gardener's clothes, but carries a sack instead of a hoe.
  delete record.activities['island-carrier'].form.hoeWidthM
  const fields = rules.filter(([, rule]) => Object.hasOwn(rule.mix, 'island-grower'))
  if (fields.length) {
    const sourceIds = [...new Set(fields.flatMap(([, rule]) => rule.position.sourceIds))]
    record.activities['island-grower'] = {
      name: { en: 'grower', it: 'coltivatore' },
      description: { en: 'A grower loosens the soil with a hoe.', it: 'Un coltivatore smuove il terreno con la zappa.' },
      years: [1600, 2026],
      form: { ...model.form, pose: 'hoe', colours: { ...model.form.colours, top: '#87724c', prop: '#694b37' } },
      grades: {
        height, appearance,
        footprint: { grade: 'C', sourceIds, reason: {
          en: 'The hoe and the room for its stroke are illustrative. The records describe cultivation without measuring tools.',
          it: 'La zappa e lo spazio per il gesto sono indicativi. I documenti descrivono le colture senza misurare gli attrezzi.',
        } },
        date: { grade: 'C', sourceIds, reason: {
          en: 'The records of farms, vines and orchards support hand work in the lagoon. The particular task and season are inferred.',
          it: 'I documenti su poderi, vigne e frutteti giustificano il lavoro manuale in laguna. Il compito e la stagione sono ipotetici.',
        } },
      },
    }
  }
  return record
}
