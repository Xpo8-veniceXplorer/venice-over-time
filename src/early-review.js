import { areaReview } from './area-review.js'
import { earlyCoverageRows } from './early-editions.js'

// The map needs the area descriptions at startup. The full review register loads with the reader.
export const earlyReviewRows = earlyCoverageRows.map(row => ({
  ...row, ...areaReview(row.areaId, row.eraId, undefined, true),
}))
