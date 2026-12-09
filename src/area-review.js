import { reviewStatus } from './review-status.js'
import reviewRecords from '../research/data/city-reviews.json' with { type: 'json' }

// AGENTS.md: one final review accepts an area–edition. Research, artist and
// editor records stay displayable but no longer gate acceptance.
export const reviewStages = ['research', 'artist', 'editor', 'independent', 'specialist', 'italian']

function documentedReview(record) {
  if (record === undefined) return pendingReview()
  if (!record || typeof record !== 'object') throw new Error('Expected a documented review decision')
  if (!['passed', 'corrections-required'].includes(record.status) ||
    ![record.reviewer, record.record].every(field => typeof field === 'string' && field.trim()) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(record.date) || !Number.isFinite(Date.parse(record.date)) ||
    new Date(record.date).toISOString().slice(0,10) !== record.date) {
    throw new Error('A review decision requires its reviewer, date and evidence record')
  }
  return record
}
const pendingReview = () => ({ status: 'pending', reviewer: null, date: null, record: null })

export function areaReview(areaId, eraId, recorded = reviewRecords[`${areaId}/${eraId}`], early = false) {
  const stages = early ? [...reviewStages, 'archaeology'] : reviewStages
  const review = Object.fromEntries(stages.map(stage => [stage, documentedReview(recorded?.[stage])]))
  if (review.independent.reviewer) {
    const independent = review.independent.reviewer.trim().toLowerCase()
    if (['research', 'artist', 'editor'].some(stage => review[stage].reviewer?.trim().toLowerCase() === independent)) {
      throw new Error('The independent reviewer must be different from the batch researcher, artist and editor')
    }
  }
  return { review, status: reviewStatus(review, eraId) === 'passed' ? 'reviewed' : 'open' }
}
