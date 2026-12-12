// Replay with node scripts/dorsoduro-1846-ordinary.mjs > public/reviews/ordinary/dorsoduro-1846.json
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { URL } from 'node:url'
import { evidenceSources } from '../src/city-evidence.js'
import { editionSlot } from '../src/evidence-editions.js'
import { domesticParcelFacade } from '../src/domestic-facades.js'
import { dorsoduro1846Ordinary, dorsoduro1846Palette } from '../src/dorsoduro-1846-ordinary.js'
import { periodAppearanceSources } from '../src/period-materials.js'

const { area, edition, label, note, profiles, dispositions, sources: sheetSources } = dorsoduro1846Ordinary
const draws = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
const draw = draws.packets.find(packet => packet.area === area && packet.eraId === edition)
const membership = new Map(Object.entries(profiles).flatMap(([profile, { ids }]) => ids.map(id => [id, profile])))
if (membership.size !== draw.ordinary.length || draw.ordinary.some(([id]) => !membership.has(id))) {
  throw new Error('Dorsoduro 1846 evidence membership differs from the frozen ordinary draw')
}

const editionIndex = editionSlot(edition)
const records = Object.fromEntries(draw.ordinary.map(([id], i) => {
  const profile = membership.get(id)
  const disposition = dispositions[id]
  if (disposition && (disposition.draw !== i + 1 || profile !== 'disputed')) {
    throw new Error('Dorsoduro 1846 disposition does not match the frozen draw: ' + id)
  }
  const parcel = profile === 'block' && domesticParcelFacade(editionIndex, id)
  return [id, { profile, ...(disposition && { disposition }), ...(parcel || {}) }]
}))
const contextualPalette = dorsoduro1846Palette()
const sourceIds = new Set([
  ...Object.values(profiles).flatMap(({ attributes }) => Object.values(attributes).flatMap(row => row.sourceIds)),
  ...Object.values(dispositions).flatMap(record => record.sourceIds),
  ...Object.values(contextualPalette).flatMap(row => row.sourceIds),
  ...Object.values(records).flatMap(record => record.facade?.sourceIds ?? []),
])
const sources = Object.fromEntries([...sourceIds].map(id => {
  const { title, url, rights } = sheetSources[id] ?? evidenceSources[id] ?? periodAppearanceSources[id]
  return [id, { title, url, rights }]
}))
const report = {
  area, edition, label, note,
  run: draws.run, inventoryComplete: draws.inventoryComplete, population: draw.population,
  profiles: Object.fromEntries(Object.entries(profiles).map(([id, { attributes }]) => [id, attributes])),
  records, contextualPalette, sources,
}
process.stdout.write(JSON.stringify(report, null, 2) + '\n')
