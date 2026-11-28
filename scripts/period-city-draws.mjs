// Keep the fixed building draws in step with the re-baked city: node scripts/period-city-draws.mjs
// Run after scripts/city-geography.py, which marks the frozen 1846–1913 rows. Each packet takes the
// current mandatory IDs. The district audits of the draw pin its checksum and counts. Their sampled
// rows are unchanged, so the pins move to the revised file.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { URL } from 'node:url'
import { mandatoryAuditIds } from './evidence-audit.mjs'

const path = new URL('../public/reviews/building-draws.json', import.meta.url)
const draws = JSON.parse(readFileSync(path, 'utf8'))
for (const packet of draws.packets) {
  packet.mandatory = mandatoryAuditIds(packet.eraId, packet.area)
  if (packet.ordinary.some(([id]) => packet.mandatory.includes(id))) throw new Error(`Mandatory ID drawn as ordinary: ${packet.eraId}/${packet.area}`)
}
const text = JSON.stringify(draws) + '\n'
writeFileSync(path, text)
const sha256 = createHash('sha256').update(text).digest('hex')

const audits = new URL('../public/reviews/district-audits/', import.meta.url)
let pinned = 0
for (const name of readdirSync(audits).filter(name => name.endsWith('.json'))) {
  const file = new URL(name, audits)
  const source = readFileSync(file, 'utf8')
  const audit = JSON.parse(source)
  if (audit.draw?.run !== draws.run || audit.draw.recordHref !== '../building-draws.json') continue
  const packet = draws.packets.find(row => row.area === audit.area && row.eraId === audit.edition)
  // Edit only the pinned values so the audit text stays as reviewed.
  let revised = source.replaceAll(audit.draw.sha256, sha256)
  for (const [key, value] of [['mandatoryCount', packet.mandatory.length], ['ordinaryCount', packet.ordinary.length]]) {
    const pattern = new RegExp(`("${key}":\\s*)${audit.draw[key]}\\b`)
    if (!pattern.test(revised)) throw new Error(`No ${key} pin in ${name}`)
    revised = revised.replace(pattern, `$1${value}`)
  }
  writeFileSync(file, revised)
  pinned++
}
log(`Updated ${draws.packets.length} draw packets and ${pinned} audit pins`)
