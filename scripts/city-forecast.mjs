import { readFileSync } from 'node:fs'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { coverageRows, evidenceEditionIds, detailedSiteIds, featureEvidence } from '../src/city-evidence.js'
import { editionSlot } from '../src/evidence-editions.js'
import { sites } from '../src/evidence-landmarks.js'

export function productionBaseline(inventory) {
  const count = (eraId, areaId) => {
    const value = inventory.editionCounts[eraId]?.[areaId]
    if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid inventory for ${areaId} / ${eraId}`)
    return value
  }
  const rows = coverageRows.map(({ areaId, eraId, featureIds, eventIds, status }) => ({
    areaId, eraId, ordinaryFeatures: count(eraId, areaId), features: featureIds.length,
    eventRecords: eventIds.length, reviewed: status === 'reviewed',
  }))
  const forms = (id, editions) => new Set(editions.flatMap((eraId) => {
    const edition = editionSlot(eraId)
    const form = sites[id].forms.findLast(({ first }) => first <= edition)
    return form.state === 'absent' ? [] : [form.modeledForm]
  })).size
  const pilot = (id, editions, landingAreas) => ({
    editionReviews: editions.length,
    uniqueModeledForms: forms(id, editions),
    landingAreas,
    states: Object.fromEntries(editions.map((eraId) => [eraId, featureEvidence(eraId, id).state])),
  })
  const difficult = (eraId, ids) => ({
    eraId, geometryIds: ids,
    eventIds: [...new Set(ids.flatMap((id) => featureEvidence(eraId, id).events.map(({ id }) => id)))],
  })
  return {
    ordinaryFeatureEditionEntries: rows.reduce((sum, { ordinaryFeatures }) => sum + ordinaryFeatures, 0),
    openAreaEditionReviews: rows.filter(({ reviewed }) => !reviewed).length,
    principalSiteForms: detailedSiteIds.reduce((count, id) => count + forms(id, evidenceEditionIds), 0),
    principalSiteEditionReviews: detailedSiteIds.length * evidenceEditionIds.length,
    distinctDatedRecords: new Set(coverageRows.flatMap(({ eventIds }) => eventIds)).size,
    unassignedByEdition: Object.fromEntries(evidenceEditionIds.map((eraId) => [eraId, inventory.unassigned[eraId].length])),
    crossBoundaryByEdition: Object.fromEntries(evidenceEditionIds.map((eraId) => [eraId, Object.keys(inventory.crossBoundary[eraId]).length])),
    rialtoPilot: pilot('ponte-di-rialto', ['1500', 'c1729', 'today'], ['san-polo', 'san-marco']),
    accademiaPilot: pilot('ponte-dell-accademia', evidenceEditionIds, ['dorsoduro', 'san-marco']),
    saccaFisolaCase: difficult('c1886', ['sacca-fisola-before-housing', 'sacca-fisola-north-patch', 'san-biagio-unbroken-patch']),
    arsenaleCase: difficult('c1863', ['arsenale-basin-divider', 'arsenale-before-dry-docks-c1863', 'arsenale-darsena-channels']),
    rows,
  }
}

const range = (value) => Array.isArray(value) && value.length === 2 &&
  value.every((number) => Number.isFinite(number) && number >= 0) && value[0] <= value[1]

function schedule(tasks, capacity, bound) {
  const completed = new Map()
  const latest = new Map()
  const roleHours = {}
  for (const task of tasks) {
    if (task.role && task.remaining === 0) {
      completed.set(task.id, { id: task.id, startWeek: 0, finishWeek: 0, constrainedBy: null })
      continue
    }
    const dependencies = [...(task.after ?? []), latest.get(task.role)].filter(Boolean).map((id) => completed.get(id))
    const bottleneck = dependencies.reduce((latest, dependency) =>
      !latest || dependency.finishWeek > latest.finishWeek ? dependency : latest, null)
    const startWeek = bottleneck?.finishWeek ?? 0
    const hours = task.role ? task.remaining * (task.hoursPerUnit?.[bound] ?? 0) : 0
    const duration = task.role ? hours / capacity[task.role] : task.waitWeeks[bound]
    const scheduled = { id: task.id, startWeek, finishWeek: startWeek + duration, constrainedBy: bottleneck?.id ?? null }
    completed.set(task.id, scheduled)
    if (task.role) {
      latest.set(task.role, task.id)
      roleHours[task.role] = (roleHours[task.role] ?? 0) + hours
    }
  }
  const end = [...completed.values()].reduce((last, task) => !last || task.finishWeek > last.finishWeek ? task : last, null)
  const criticalPath = []
  let step = end
  while (step) {
    criticalPath.unshift(step.id)
    step = completed.get(step.constrainedBy)
  }
  return { remainingWeeks: end?.finishWeek ?? 0, roleHours, criticalPath, tasks: [...completed.values()] }
}

// The task order is the chosen production sequence for each role. Work for
// different roles overlaps where an explicit dependency does not prevent it.
export function forecast({ tasks, capacity }) {
  const seen = new Set()
  const missing = []
  const remaining = tasks.map((task) => {
    if (typeof task.id !== 'string' || !task.id || seen.has(task.id)) throw new Error(`Invalid or duplicate task ID: ${task.id}`)
    if ((task.after ?? []).some((id) => !seen.has(id))) throw new Error(`Dependencies must precede ${task.id}`)
    seen.add(task.id)
    if (!task.role) {
      if (!range(task.waitWeeks)) missing.push(`${task.id}: waitWeeks`)
      return task
    }
    const accepted = task.accepted ?? 0
    if (![task.units, accepted].every((value) => Number.isInteger(value) && value >= 0) || accepted > task.units) {
      throw new Error(`Invalid units or accepted count for ${task.id}`)
    }
    const remaining = task.units - accepted
    if (remaining && !range(task.hoursPerUnit)) missing.push(`${task.id}: hoursPerUnit`)
    if (remaining && (!Number.isFinite(capacity[task.role]) || capacity[task.role] <= 0)) missing.push(`${task.role}: capacity`)
    return { ...task, remaining }
  })
  return missing.length
    ? { status: 'pending', missing: [...new Set(missing)] }
    : { status: 'estimated', low: schedule(remaining, capacity, 0), high: schedule(remaining, capacity, 1) }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [action, file] = process.argv.slice(2)
  if (!['baseline', 'estimate'].includes(action) || !file) throw new Error('Use baseline or estimate with a JSON file or stdin (-)')
  const input = JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'))
  const output = action === 'baseline' ? productionBaseline(input) : forecast(input)
  process.stdout.write(JSON.stringify(output, null, 2) + '\n')
}
