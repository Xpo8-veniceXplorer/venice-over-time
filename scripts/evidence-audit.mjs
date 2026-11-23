import { createHash } from 'node:crypto'
import { text } from 'node:stream/consumers'
import { readFileSync } from 'node:fs'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { coverageFor, coverageRows, evidenceAttributes, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { combinedInventory, earlyEvidence, earlyInventory, publishedLateInventory } from './early-coverage.mjs'

function requireRow(eraId, area) {
  const row = coverageFor(eraId, area)
  if (!row) throw new Error(`Unknown area–edition ${area} / ${eraId}`)
  return row
}

export function mandatoryAuditIds(eraId, area) {
  const row = requireRow(eraId, area)
  return [...new Set([
    ...row.featureIds,
    ...row.eventIds,
  ])].sort()
}

// A hash of each stable feature ID and the revision recorded for this audit
// produces a repeatable draw independent of input order and mesh/tile splitting.
export function auditPlan({ eraId, area, run, ordinaryIds, inventoryComplete = false }) {
  const row = requireRow(eraId, area)
  if (typeof run !== 'string' || !run.trim()) throw new Error('Give this audit run a stable identifier')
  if (!Array.isArray(ordinaryIds) || ordinaryIds.some((id) => typeof id !== 'string' || !id.trim())) {
    throw new Error('Supply ordinary feature IDs as nonempty strings')
  }
  const mandatory = mandatoryAuditIds(eraId, row.areaId)
  if (ordinaryIds.some((id) => mandatory.includes(id))) throw new Error('Mandatory IDs must not appear in the ordinary inventory')
  const distinct = [...new Set(ordinaryIds)]
  const count = Math.min(distinct.length, Math.max(30, Math.ceil(distinct.length * 0.05)))
  const sorted = distinct.map((id) => ({
    id, hash: createHash('sha256').update(JSON.stringify([row.areaId, eraId, run, id])).digest('hex'),
  })).sort((a, b) => a.hash.localeCompare(b.hash, 'en') || a.id.localeCompare(b.id, 'en'))
  return {
    areaId: row.areaId, eraId, run, inventoryComplete, population: distinct.length,
    mandatory, ordinary: sorted.slice(0, count).map(({ id }) => id),
  }
}

export function auditResult(plan, findings) {
  const expected = new Set([...plan.ordinary, ...plan.mandatory].flatMap((id) =>
    evidenceAttributes.map((attribute) => JSON.stringify([id, attribute])),
  ))
  const graded = new Set()
  let failed = 0
  for (const { id, attribute, supportsGrade, record } of findings) {
    const key = JSON.stringify([id, attribute])
    if (!expected.has(key) || graded.has(key)) throw new Error(`Unexpected or duplicate finding ${key}`)
    if (typeof supportsGrade !== 'boolean' || typeof record !== 'string' || !record.trim()) {
      throw new Error(`A finding requires a decision and traceable record ${key}`)
    }
    graded.add(key)
    if (!supportsGrade) failed++
  }
  const complete = graded.size === expected.size
  const failureRate = graded.size ? failed / graded.size : null
  return {
    status: !plan.inventoryComplete || !complete || !graded.size ? 'pending' : failureRate > 0.02 ? 'corrections-required' : 'passed',
    expected: expected.size, checked: graded.size, failed, failureRate,
  }
}

export function sheetResiduals({ sheetId, fitIds, checkPoints }) {
  if (!sheetId || !fitIds.length || !checkPoints.length) throw new Error('Use named sheets with fit and independent check points')
  const seen = new Set(fitIds)
  const residuals = checkPoints.map(({ id, eastMeters, northMeters }) => {
    if (!id || seen.has(id)) throw new Error(`Duplicate or non-independent point ${id}`)
    if (!Number.isFinite(eastMeters) || !Number.isFinite(northMeters)) throw new Error(`Invalid metre offset at ${id}`)
    seen.add(id)
    return { id, eastMeters, northMeters, meters: Math.hypot(eastMeters, northMeters) }
  })
  const ranked = residuals.map(({ meters }) => meters).sort((a, b) => a - b)
  const p90Meters = ranked[Math.ceil(ranked.length * 0.9) - 1]
  return { sheetId, residuals, p90Meters, status: p90Meters <= 3 ? 'within-target' : 'outside-target' }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [action, file] = process.argv.slice(2)
  if (action === 'inventory') {
    const inventories = {
      late: () => ({ sources: evidenceSources, rows: coverageRows }),
      '--early': earlyInventory,
      '--all': () => combinedInventory(earlyInventory(), publishedLateInventory()),
    }
    const family = file ?? 'late'
    if (!Object.hasOwn(inventories, family)) throw new Error('Use inventory [--early|--all]')
    process.stdout.write(JSON.stringify(inventories[family](), null, 2) + '\n')
  } else {
    const input = file ? JSON.parse(file === '-' ? await text(process.stdin) : readFileSync(file, 'utf8')) : undefined
    const outputs = {
      evidence: () => earlyEditionIds.includes(input.eraId) ? earlyEvidence(input) : featureEvidence(input.eraId, input.id),
      sample: () => auditPlan(input),
      score: () => auditResult(auditPlan(input), input.findings),
      residuals: () => sheetResiduals(input),
    }
    if (!Object.hasOwn(outputs, action)) throw new Error('Use inventory [--early|--all], evidence, sample, score, or residuals')
    process.stdout.write(JSON.stringify(outputs[action](), null, 2) + '\n')
  }
}
