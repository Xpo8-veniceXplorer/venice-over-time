// Read all 56 real wall populations from the tile inventory and publish the
// reproducible draws without treating provisional populations as audited.
import { text } from 'node:stream/consumers'
import { argv, stdin, stdout } from 'node:process'
import { auditPlan } from './evidence-audit.mjs'
import { coverageRows } from '../src/city-evidence.js'
const run = argv[2]
if (!run) throw new Error('Usage: city-audit-inventory.py --packets | node scripts/sample-citywide.mjs <run-id>')
const {populations, anchors, anchorOverrides = {}} = JSON.parse(await text(stdin))
const packets = coverageRows.map(({eraId,areaId}) => {
  const {ordinary, mandatory, population} = auditPlan({eraId,area:areaId,run,ordinaryIds:populations[eraId][areaId]})
  return {eraId,area:areaId,population,mandatory,ordinary:ordinary.map(id => {
    const point = anchorOverrides[eraId]?.[id] ?? anchors[id]
    if (point?.length !== 2 || !point.every(Number.isFinite)) throw new Error('Missing building anchor: ' + id)
    return [id,...point]
  })}
})
stdout.write(JSON.stringify({run,inventoryComplete:false,packets}) + '\n')
