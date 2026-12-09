// List the modern stock walls that carry their own treatment in 1500–Today.
// Run from scripts/period_city/bake.py: node scripts/period-city-bespoke.mjs <walls.json> <editions.json>
// The input holds wall properties before the pipeline integration, and the bake's edition table
// (scripts/period_city/slots.py) as [edition, slot] pairs. The output maps each
// edition to the wall IDs and the reasons the atlas treats them individually.
import { readFileSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { hasBespokeFrontage } from '../src/facade-types.js'
import { domesticFacadeFor, isHeldWall } from '../src/domestic-facades.js'
import { giudecca1913Disposition } from '../src/giudecca-1913-audit.js'
import { grassiGardenDisposition } from '../src/grassi-garden-1913.js'
import { appearanceFieldsFor } from '../src/period-materials.js'
import { featureEvidence } from '../src/city-evidence.js'
import { evidenceCards } from '../src/evidence-cards/index.js'
import { dieciSaviChimney } from '../src/dieci-savi-chimney.js'
import { carpaccioChimneys } from '../src/roof-fitting-evidence.js'
import { featureCard } from '../src/review-reader.js'

/** @type {[string, number][]} */
const editions = JSON.parse(argv[3])
// Bulk review profiles cover whole districts of placeholder massing. Named profiles are individual.
const bulkProfiles = new Set(['unlocated', 'block', 'group', 'unverified'])
const cards = new Set(evidenceCards.flatMap(({ edition, match }) => [edition].flat().flatMap(era =>
  [match.building ?? match.sample ?? []].flat().map(id => era + '/' + id))))
// Depicted and documented chimneys stand on the roof of the wall they name.
const fittings = new Set([...carpaccioChimneys, dieciSaviChimney].flatMap(({ featureId, editions }) =>
  editions.map(era => era + '/' + featureId)))

/** The opening of the district record's note, which a card shows when the wall has no record of its own. @param {string} era */
const districtNote = era => featureEvidence(era, 'ordinary-building')?.note.en.slice(0, 60) ?? '\u0000'

/** @type {Record<string, Record<string, string[]>>} */
const keep = {}
for (const properties of JSON.parse(readFileSync(argv[2], 'utf8'))) {
  const id = properties.building_id
  for (const variant of properties.ordinary_variants ?? [{ first: properties.first, last: properties.last }]) {
    for (const [era, slot] of editions) {
      if (slot < variant.first || slot > variant.last) continue
      const wall = { ...properties, ...variant }
      const evidence = featureEvidence(era, id)
      // A wall kept only for listed edges that are all retired in this edition (research/data/domestic-facade-retirements.json)
      // gives way to the 1808 parcel or block roof unit that covers them.
      const domestic = domesticFacadeFor(era, wall)
      const reasons = [
        wall.landmark_anchor && 'landmark-anchor',
        wall.ordinary_review && !bulkProfiles.has(wall.ordinary_review) && 'ordinary-review:' + wall.ordinary_review,
        hasBespokeFrontage(era, id) && 'frontage',
        cards.has(era + '/' + id) && 'card',
        fittings.has(era + '/' + id) && 'roof-fitting',
        isHeldWall(era, id) && 'held',
        giudecca1913Disposition(era, id) && 'giudecca-1913-disposition',
        grassiGardenDisposition(era, id) && 'grassi-garden-disposition',
        appearanceFieldsFor(era, id).length && 'appearance-record',
        evidence && !evidence.ordinaryReview && 'evidence-record',
        domestic && 'domestic-facade:' + domestic.variant,
      ].filter(reason => typeof reason === 'string')
      if (!reasons.length) continue
      // A kept wall whose card falls back to the district record has no reader record of its own, so the bake gives it
      // the pipeline's evidence (san-marco-1500-independent-final-recheck.json). Landmark anchors open their landmark.
      if (!wall.landmark_anchor && featureCard(era, 'ordinary-building', 'en', wall).includes(districtNote(era))) {
        reasons.push('district-record')
      }
      keep[era] ??= {}
      keep[era][id] = [...new Set([...(keep[era][id] ?? []), ...reasons])].sort()
    }
  }
}
log(JSON.stringify(keep))
