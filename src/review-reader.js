import { boatCard } from './boat-evidence.js'
import { roofFittingCard } from './roof-fitting-evidence.js'
import { campoFixtureCard } from './campo-fixture-evidence.js'
import dorsoduroTodayAudit from '../public/reviews/district-audits/dorsoduro-today.json' with { type: 'json' }
import castello1500Inspector from '../research/data/district-work/castello-1500-inspector.json' with { type: 'json' }
import castello1913Inspector from '../research/data/district-work/castello-1913-inspector.json' with { type: 'json' }
import sanPolo1913Audit from '../public/reviews/district-audits/san-polo-1913.json' with { type: 'json' }
import tracingRightsIt from '../research/data/tracing-rights-it.json' with { type: 'json' }
import { calleOrbiWallId, domesticFacadeFor, parcelFrontageRequiresHit } from './domestic-facades.js'
import { typeAppearanceAttribute, typeFacadeFor } from './facade-types.js'
import { pipelineEvidence, pipelineKind } from './pipeline-evidence.js'
import { ordinarySources } from './stock-sources.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'
import { isRialtoNonHouse } from './rialto-ordinary-finishes.js'
import { appearanceSection } from './appearance-reader.js'
import { balbiId, balbiSurfaces, balbiWallId } from './balbi-evidence.js'
import { bovolo } from './bovolo.js'
import { paradisoHouse, paradisoLink } from './paradiso-house.js'
import { fregnanWallId, giudeccaFacadeEvidence } from './giudecca-domestic-facades.js'
import { giudeccaRoofColour, giudeccaRoofColourEvidence } from './giudecca-roof-colour.js'
import { escape as h } from './template.js'
import { areaReviewNotes, attributeName, cadastreCredit, gradeLegend, gradeRow, layerChips, words } from './review-common.js'
import { botera1500Appearance, coverageRows, evidenceAttributes, evidenceSources, featureEvidence, giudeccaC1729TraceNotes, inspectedBuildingIds } from './city-evidence.js'
import { evidenceCardsFor } from './evidence-cards/index.js'
import { editionSlot } from './evidence-editions.js'
import { sites } from './evidence-landmarks.js'
import { grandCanalMouthAppearance, grandCanalMouthSource, hasGrandCanalMouthView } from './grand-canal-mouth.js'
import { giudeccaEarlyFrontage } from './giudecca-early-frontage-evidence.js'
import { appearanceFieldsFor, appearanceFor } from './period-materials.js'
import { reviewRoute } from './review-cameras.js'
import { releasePath } from './release-path.js'
import { giudecca1913Audit, giudecca1913Disposition, giudecca1913DispositionLabel, giudecca1913Source, giudecca1913Target } from './giudecca-1913-audit.js'
import { condulmer1997, dorsoduroLaterPhoto, ordinaryReviewAreas, ordinaryReviewDownload, ordinaryReviewSource } from './ordinary-review.js'
import { earlyDomesticFacade } from './early-domestic-facades.js'
import { sanLucaFrontage } from './san-luca-frontage.js'
import { dorsoduro1846Disposition, dorsoduro1846Palette } from './dorsoduro-1846-ordinary.js'
import { marketGrades1997, marketPlan1901, marketReport1908, marketRoof1997, sanPoloMarket1997 } from './san-polo-market-1997.js'
import { grassiGardenDisposition } from './grassi-garden-1913.js'
import { researchLink } from './research-links.js'
import { c1600Surface, carriedBack, landmarkEvents, withLandmarkEvents } from './c1600-cards.js'

export { areaReviewNotes, attributeName, cadastreCredit, gradeLegend }
export { reviewWords } from './review-common.js'

export function fixedSampleDisposition(eraId, id) {
  return grassiGardenDisposition(eraId, id) ?? dorsoduro1846Disposition(eraId, id)
}

/** The edition's grade for its ordinary buildings in one attribute, with the reason in words. */
export function ordinaryGrade(eraId, attribute, locale) {
  const record = featureEvidence(eraId, 'ordinary-building').attributes[attribute]
  return record && { grade: record.grade, note: record.note[locale] }
}

// The walls in the building tiles with a record of their own, which the legend does not count as ordinary buildings.
export { inspectedBuildingIds }
export { giudecca1997ChurchIds } from './giudecca-evidence.js'

function sourceLinks(ids, locale, eraId = '', area = undefined) {
  // Each link once in a list: a source already listed under another ID or title, such as a wall's survey layer, is not
  // repeated. A record without a link is always listed.
  const listed = new Set()
  return ids.map(id => ordinaryReviewSource(eraId, id, area) ?? evidenceSources[id]).filter(source => {
    if (!source.url) return true
    if (listed.has(source.url)) return false
    listed.add(source.url)
    return true
  }).map(source => sourceLink(source, locale)).join('')
}

function sourceLink(source, locale) {
  // An archival record that the atlas knows only through the sources that cite it has no link: its note says who
  // cites it (src/event-citations.js).
  if (!source.url) return `<li>${h(source.title[locale])} · ${h(source.limits[locale])}</li>`
  const credit = source.rights?.[locale] ?? source.credit
  return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a>${credit ? ' · ' + h(credit) : ''} · ${researchLink('source', { source: source.url }, locale)}</li>`
}

const dorsoduroTodayAuditPath = '/reviews/district-audits/dorsoduro-today.json'
const dorsoduroTodayDraws = new Map(
  [...dorsoduroTodayAudit.previousOrdinary, ...dorsoduroTodayAudit.ordinary].map(record => [record.id, record]),
)
const roofDispositions = {
  observed: { en: 'Observed at the stated scale', it: 'Osservata alla scala indicata' },
  partial: { en: 'Partial correspondence', it: 'Corrispondenza parziale' },
  held: { en: 'Attribution on hold', it: 'Attribuzione in sospeso' },
}

function dorsoduroTodayDownload(locale) {
  return `<a href="${h(releasePath(dorsoduroTodayAuditPath))}" download>${h(words[locale].fixedAudit)}</a>`
}

function dorsoduroTodayRoofCard(record, locale) {
  const it = locale === 'it'
  const drawLabel = it ? 'Estrazione n.' : 'Draw'
  const comparison = 'comparison' in record ? dorsoduroTodayAudit.comparisons[record.comparison] : undefined
  const sources = dorsoduroTodayAudit.sources
  const sourceIds = [...new Set([...record.sourceIds, ...(comparison?.sourceIds ?? []), 'osm'])]
  const imagery = record.sourceIds
    .filter(id => ['agea-2012', 'biennale-2014', 'worldview-2025', 'lg01-2025'].includes(id))
    .map(id => sources[id].title[locale]).join(' · ')
  const title = 'title' in record ? record.title[locale] : dorsoduroTodayAudit.title[locale]
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const height = 'height' in record ? record.height : undefined
  const heights = height?.grade === 'C'
    ? [height.footM, height.eavesM, height.relativeM].map(m => number.format(m)).join(' / ') + ' m'
    : height ? number.format(height.wallTopM) + ' m' : ''
  const heightLabel = height?.grade === 'C' ? (it ? 'ARPAV · piede / gronda / altezza' : 'ARPAV · foot / eaves / height') :
    it ? 'Sommità schematica del muro' : 'Stock wall top'
  return `<details data-dorsoduro-today-draw="${record.draw}" open>
    <summary>${h(title)} · ${h(drawLabel)} ${record.draw}</summary>
    <p>${h(record.id)} · WGS84 ${h(record.anchor.map(coordinate => coordinate.toFixed(6)).join(', '))}</p>
    ${'disposition' in record ? `<p><b>${h(roofDispositions[record.disposition][locale])}</b></p>` : ''}
    <p>${h(imagery)}</p>
    <p>${h(record.note[locale])}</p>
    ${comparison ? `<h4>${h(comparison.title[locale])}</h4><p>${h(comparison.note[locale])}</p>
      <p>${h(comparison.measurements[locale])}</p>` : ''}
    ${height ? `<p>${h(heightLabel)} · ${h(heights)} · ${h(height.grade)}</p>` : ''}
    ${height?.grade === 'D' ? `<p>${h(it
      ? 'La pipeline delle altezze di Oggi ha poi sostituito questo valore provvisorio. Il grado dell’altezza riportato più sotto descrive il muro come è disegnato ora.'
      : 'The Today height pipeline has since replaced this placeholder. The height grade below describes the wall as drawn now.')}</p>` : ''}
    <p>${h(it
      ? 'Restano da verificare le quote di gronda attuali e il riferimento altimetrico. La continuità dopo l’ultima ripresa rimane un’inferenza.'
      : 'Present measured eaves and the vertical datum remain unresolved. Continuity after the last image remains inferred.')}</p>
    <p>${dorsoduroTodayDownload(locale)}</p>
    <details><summary>${h(words[locale].sources)}</summary><ul>${sourceIds
      .map(id => {
        const source = sources[id]
        return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a></li>`
      }).join('')}</ul></details></details>`
}

function historicalNoteCard(note, locale) {
  return `<details data-historical-note><summary>${h(note.title[locale])}</summary>
    ${note.note[locale].split('\n\n').map(paragraph => `<p>${h(paragraph)}</p>`).join('')}
    <ul>${note.sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const gradeIndex = { measured: 0, depicted: 1, inferred: 2, placeholder: 3 }

/** @param {import('./evidence-cards/index.js').GradeLabel} label @param {'en' | 'it'} locale */
function gradeLabel(label, locale) {
  return label === 'unresolved' ? words[locale].unresolved : words[locale].grades[gradeIndex[label]]
}

/** @param {import('./evidence-cards/index.js').CardSource[]} sources @param {'en' | 'it'} locale */
function cardSourceLinks(sources, locale) {
  return sources.map(source => typeof source === 'string' ? sourceLinks([source], locale) : sourceLink(source, locale)).join('')
}

/** @param {import('./evidence-cards/index.js').CardBlock} block @param {'en' | 'it'} locale */
function cardBlock(block, locale) {
  if ('paragraphs' in block) return block.paragraphs[locale].split('\n\n').map(paragraph => `<p>${h(paragraph)}</p>`).join('')
  if ('findings' in block) return `<dl class="attribute-grades">${block.findings.map(({ label, grade, gradeLabel: key, note, sources }) => {
    const summary = h(grade) + (key ? ' · ' + h(gradeLabel(key, locale)) : '')
    return `<div><dt>${h(label[locale])}</dt><dd>${block.nested
      ? `<details><summary>${summary}</summary><p>${h(note[locale])}</p>${sources?.length ? `<ul>${cardSourceLinks(sources, locale)}</ul>` : ''}</details>`
      : `<strong>${summary}</strong> · ${h(note[locale])}`}</dd></div>`
  }).join('')}</dl>`
  if ('view' in block) {
    const href = releasePath(locale === 'it' ? '/it/' : '/') + '?' + new URLSearchParams(block.view.params)
    return `<p><a href="${h(href)}">${h(block.view.label[locale])}</a></p>`
  }
  if ('link' in block) return `<p><a href="${h(releasePath(block.link.path))}">${h(block.link.label[locale])}</a></p>`
  const grade = block.grade ? `<strong>${h(block.grade)}${block.label ? ' · ' + h(gradeLabel(block.label, locale)) : ''}</strong> · ` : ''
  return `<p>${grade}${h(block.text[locale])}</p>`
}

/** @param {import('./evidence-cards/index.js').EvidenceCard} card @param {'en' | 'it'} locale */
function cardBlocks(card, locale) {
  return (card.blocks ?? []).map(block => cardBlock(block, locale)).join('')
}

/** A collapsible evidence section inside a record. @param {import('./evidence-cards/index.js').EvidenceCard} card @param {'en' | 'it'} locale */
function evidenceSection(card, locale) {
  const sources = card.sources?.length ? (card.sourcesHeading ? `<h3>${h(words[locale].sources)}</h3>` : '') +
    `<ul>${cardSourceLinks(card.sources, locale)}</ul>` : ''
  return `<details data-${card.marker}${card.open ? ' open' : ''}><summary>${h(card.title[locale])}</summary>${cardBlocks(card, locale)}${sources}</details>`
}

/** A whole feature record. @param {import('./evidence-cards/index.js').EvidenceCard} card @param {string} eraId @param {'en' | 'it'} locale */
/**
 * A c. 1600 card says why the wall or surface it shares with 1500 or c. 1729 stands in 1600, from the run the clicked
 * feature belongs to (src/c1600-cards.js).
 * @template T @param {string} eraId @param {string} featureId @param {Record<string, any>} properties @param {T} card @returns {T}
 */
function c1600Card(eraId, featureId, properties, card) {
  if (eraId !== 'c1600' || !card) return card
  if (Object.hasOwn(landmarkEvents, featureId)) return withLandmarkEvents(card, featureId)
  if (properties.tier === 'wall' && typeof properties.evidence_id === 'string') return /** @type {T} */ (carriedBack(/** @type {any} */ (card), properties))
  if (typeof properties.kind === 'string' && Number.isFinite(Number(properties.first))) {
    return /** @type {T} */ (c1600Surface(/** @type {any} */ (card), { kind: properties.kind, first: Number(properties.first), last: Number(properties.last) }))
  }
  return card
}

function evidenceRecord(card, eraId, locale) {
  const heading = h(words[locale].sources)
  const sources = `<ul>${cardSourceLinks(card.sources, locale)}</ul>`
  return `<h3>${h(card.title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(card.recordId)}</p>${cardBlocks(card, locale)}${
    card.sourcesDetails ? `<details><summary>${heading}</summary>${sources}</details>` : `<h3>${heading}</h3>${sources}`}`
}

/** Appearance evidence that replaces the period-material section. @param {import('./evidence-cards/index.js').EvidenceCard} card */
function appearanceCard(card, eraId, properties, locale) {
  if (!card.periodRoof) return evidenceSection(card, locale)
  const { roof } = appearanceFor(eraId, properties.building_id)
  return appearanceSection({ roof: { ...roof, note: card.periodRoof } }, locale, ['roof'])
}

const caseNuovePhotoWalls = new Set(['osm-20804300-54775d1d87447d9a', 'osm-20804300-4e946e77c3432c3c'])

function photographDate(date, locale) {
  const language = locale === 'it' ? 'it' : 'en-GB'
  const value = new Date(date)
  if (/^\d{4}-\d{2}$/.test(date)) return value.toLocaleDateString(language, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  return value.toLocaleDateString(language, { dateStyle: 'long', timeZone: 'UTC' })
}

function caseNuoveFrontageSection({ date, grade, note, sourceIds }, locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografia successiva' : 'Later photograph'
  const taken = photographDate(date, locale)
  const limit = it
    ? 'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).'
    : 'The frontage appearance on 17 September 1997 remains unverified (grade D).'
  return `<details data-case-nuove-frontage-evidence><summary>${h(title)} · ${h(taken)}</summary>
    <p><strong>${h(grade)} · ${h(words[locale].grades[1])}</strong> · ${h(note[locale])}</p>
    <p>${h(limit)}</p><ul>${sourceLinks(sourceIds, locale, '1997', 'dorsoduro')}</ul></details>`
}

const edition1997 = editionSlot('1997')

function condulmerFrontageSection(locale) {
  const { laterPhoto, research, edition } = condulmer1997
  const title = locale === 'it' ? 'Fotografia successiva' : 'Later photograph'
  return `<details data-santa-croce-frontage-evidence><summary>${h(title)} · ${h(photographDate(laterPhoto.date, locale))}</summary>
    <p><strong>${h(laterPhoto.grade)} · ${h(words[locale].grades[1])}</strong> · ${h(laterPhoto.note[locale])}</p>
    <p>${h(research.note[locale])}</p><ul>${sourceLinks([...laterPhoto.sourceIds, ...research.sourceIds], locale, edition, 'santa-croce')}</ul></details>`
}

const roofComparisonSource = {
  title: { en: 'MASE / Blom CGR colour orthophoto · 2000 series', it: 'Ortofoto a colori MASE / Blom CGR · serie 2000' },
  url: 'https://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte%3A299FN3%3A2637cb18-6d0c-4508-bd6e-64804e85a550',
  rights: { en: 'Reference citation. Image reuse pending.', it: 'Citazione della fonte. Riutilizzo dell’immagine da verificare.' },
}

const roofColourWords = {
  en: {
    title: 'Roof colour evidence',
    family: 'C · Inferred muted warm roof family',
    bracket: 'The two ranges are visible in August 1996 grayscale imagery. Frame 45_1284, dated 31 August 1999, shows warm tones at the scale of the roof group. The map uses an illustrative tone for the pair.',
    exact: 'D · Exact colour on 17 September 1997 unresolved',
    comparison: 'B · Visible colour in the comparison image',
    comparisonNote: 'The 2000-series mosaic shows one or more exposed roof components. The local capture date is unresolved and the samples cannot establish the edition’s exact colour.',
    hold: 'The comparison image yielded no reliable component sample for this footprint.',
  },
  it: {
    title: 'Riscontri sul colore del tetto',
    family: 'C · Famiglia cromatica calda e smorzata, inferita',
    bracket: 'I due corpi sono visibili nelle immagini in bianco e nero dell’agosto 1996. Il fotogramma 45_1284, datato 31 agosto 1999, mostra toni caldi alla scala del gruppo di tetti. La mappa usa una tinta indicativa per i due corpi.',
    exact: 'D · Colore esatto al 17 settembre 1997 da verificare',
    comparison: 'B · Colore visibile nell’immagine di confronto',
    comparisonNote: 'Il mosaico della serie 2000 mostra una o più parti esposte del tetto. La data di ripresa locale resta incerta e i campioni non consentono di stabilire il colore esatto dell’edizione.',
    hold: 'L’immagine di confronto non ha fornito campioni affidabili per questa sagoma.',
  },
}

function giudeccaRoofColourSection(eraId, id, locale) {
  const record = giudeccaRoofColourEvidence(eraId, id)
  if (!record) return ''
  const t = roofColourWords[locale]
  return `<details data-roof-colour-evidence><summary>${h(t.title)}</summary>
    ${giudeccaRoofColour(eraId, id) ? `<p><strong>${h(t.family)}</strong></p><p>${h(t.bracket)}</p>
      <ul>${sourceLinks(['giudecca-aima', 'veneto-1999-strip45'], locale)}</ul>` : ''}
    <p><strong>${h(t.exact)}</strong></p>
    ${record.comparisonComponents ? `<p><strong>${h(t.comparison)}</strong></p><p>${h(t.comparisonNote)}</p>`
      : `<p>${h(t.hold)}</p>`}
    <ul>${sourceLink(roofComparisonSource, locale)}</ul></details>`
}

export function bovoloCard(locale) {
  return `<section data-bovolo-evidence><h3 id="bovolo-card-title" tabindex="-1">${h(bovolo.title[locale])}</h3><p>${h(bovolo.note[locale])}</p>
    <dl class="attribute-grades">${bovolo.findings.map(({ label, grade, note }) =>
      `<div><dt>${h(label[locale])}</dt><dd><strong>${h(grade)}</strong> · ${h(note[locale])}</dd></div>`).join('')}</dl>
    <p><strong>${h(bovolo.coverage[locale])}</strong><br>${h(bovolo.modelNote[locale])}</p>
    <ul>${sourceLinks([bovolo.sourceId], locale)}</ul>
    <button class="notes" data-bovolo-locate>${h(bovolo.locate[locale])}</button></section>`
}




const geometryUseStatusIt = new Map([
  ['No known restrictions', 'Nessuna restrizione nota'],
  ['Public domain', 'Pubblico dominio'],
])

export function traceCard(eraId, trace, sources, locale) {
  const t = words[locale]
  const appearance = giudeccaFacadeEvidence(eraId, trace.id)
  const historicalNote = eraId === 'c1729' && Object.hasOwn(giudeccaC1729TraceNotes, trace.id)
    ? giudeccaC1729TraceNotes[trace.id] : undefined
  return `<div class="review-panel"><h2>${h(trace.label[locale])}</h2><p>${h(trace.note[locale])}</p>
      <p class="record-id">${h(eraId)} / ${h(trace.id)}</p><dl class="attribute-grades">${evidenceAttributes.map(attr =>
        `<div><dt>${h(attributeName(attr, locale))}</dt><dd>${h(trace.grades[attr])}</dd></div>`).join('')}</dl>
      <p class="grade-legend">${gradeLegend(locale)}</p><h3>${h(t.sources)}</h3><ul>${trace.sourceIds.map(key => {
        const source = sources[key]
        const coordinate = trace.geometrySourceIds?.includes(key)
        let role = ''
        let rights = source.rights
        if (coordinate) {
          const useStatus = locale === 'it' ? geometryUseStatusIt.get(source.geometryLicense) : undefined
          role = `<span> · ${h(t.coordinateSource)} · ${h(useStatus ?? source.geometryLicense)}</span>`
        }
        if (locale === 'it') {
          if (coordinate === false) role = `<span> · ${h(words.it.corroboration)}</span>`
          if (typeof source.rightsIt === 'string' && source.rightsIt.trim()) rights = source.rightsIt
          else if (Object.hasOwn(tracingRightsIt, rights)) rights = tracingRightsIt[rights]
        }
        return `<li><a href="${h(source.url)}">${h(source.title)}</a>
          ${role}<br>${h(rights)}</li>`
      }).join('')}</ul>${appearance ? appearanceSection(appearance, locale) : ''}
      ${evidenceCardsFor('trace', eraId, { trace: trace.id }).map(card => evidenceSection(card, locale)).join('')}
      ${giudeccaRoofColourSection(eraId, trace.id, locale)}${historicalNote ? historicalNoteCard(historicalNote, locale) : ''}</div>`
}

function giudeccaAuditLink(locale) {
  return `<a href="${h(releasePath(giudecca1913Audit.record))}" download>${h(giudecca1913Audit.label[locale])}</a>`
}

const santaCroce1913DrawIds = new Set([
  'osm-20901570-41c26caf054b131b',
  'osm-20804300-5652869f1f7e461d',
  'osm-8176808360-747f362c1293cebd',
  'osm-18047380-410130edb3059d4f',
])

export function santaCroce1913SamplePath(eraId, id) {
  if (eraId === '1913' && santaCroce1913DrawIds.has(id))
    return releasePath('/reviews/district-audits/santa-croce-1913.json')
}

export function santaCroce1913SampleCard(audit, id, locale) {
  const index = audit.ordinary.findIndex(row => row.id === id)
  const row = audit.ordinary[index]
  if (!row?.title) return
  const t = words[locale]
  const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
  const downloadLabel = locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'
  return `<h3>${h(row.title[locale])}</h3>
    <p class="record-id">1913 / ${h(row.id)} / ${h(drawLabel)} ${index + 1}</p>
    <p>${h(row.note[locale])}</p>
    <dl class="attribute-grades">${evidenceAttributes.map((attribute, i) =>
      `<div><dt>${h(t.attrs[i])}</dt><dd>${h(row.grades[attribute])}</dd></div>`).join('')}</dl>
    <h3>${h(t.sources)}</h3><ul>${row.sourceIds.map(sourceId => {
      const source = audit.sources[sourceId]
      const credit = source.credit ? ' · ' + h(source.credit) : ''
      return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a>${credit}</li>`
    }).join('')}</ul>
    <p><a href="${h(santaCroce1913SamplePath('1913', row.id))}" download>${h(downloadLabel)}</a></p>`
}

export function featureCard(eraId, featureId, locale, properties = {}) {
  if (featureId === 'roof-fitting') return roofFittingCard(eraId, properties, locale)
  if (featureId === 'campo-fixture') return campoFixtureCard(eraId, properties, locale)
  if (featureId === 'boat') return boatCard(eraId, properties, locale)
  const marketId = properties.building_id
  const market = featureId === 'ordinary-building' && marketRoof1997(eraId, marketId)
  if (market) {
    const { attrs, grades, sources: sourceHeading } = words[locale]
    const rows = marketGrades1997(market)
    return `<h3>${h(market.label[locale])}</h3><p class="record-id">${h(eraId)} / ${h(marketId)}</p>
      <p>${h(sanPoloMarket1997.limits[locale])}</p>
      <dl class="attribute-grades">${evidenceAttributes.map((attribute, index) => {
        const { grade, note } = rows[attribute]
        return `<div${gradeRow(grade)}><dt>${h(attrs[index])}</dt><dd><details><summary>${h(grade)} · ${h(grades['ABCD'.indexOf(grade)])}</summary><p>${h(note[locale])}</p></details></dd></div>`
      }).join('')}</dl>
      <h3>${h(sourceHeading)}</h3><ul>${[...sanPoloMarket1997.aerials, ...market.sources, marketPlan1901, marketReport1908].map(source =>
        sourceLink(source, locale)).join('')}</ul>`
  }
  const record = evidenceCardsFor('card', eraId, { feature: featureId, properties })[0]
  if (record) return evidenceRecord(record, eraId, locale)
  const t = words[locale]
  const sampleId = properties.building_id ?? featureId
  const giudeccaSite = giudecca1913Disposition(eraId, sampleId)
  if (giudeccaSite) {
    return `<h3>${h(giudecca1913DispositionLabel(giudeccaSite, locale))}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)}</p>
      <p>${h(giudeccaSite.note[locale])}</p>
      <h3>${h(t.sources)}</h3>
      <ul>${giudeccaSite.sourceIds.map(id => {
        const source = giudecca1913Source(id)
        return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a></li>`
      }).join('')}</ul>
      <p>${giudeccaAuditLink(locale)}</p>`
  }
  const garden = grassiGardenDisposition(eraId, sampleId)
  if (garden) {
    const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
    return `<h3>${h(garden.title[locale])}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${garden.draw}</p>
      <p><strong>B</strong> · ${h(garden.chronology[locale])}</p>
      <p><strong>C</strong> · ${h(garden.disposition[locale])}</p>
      <p><strong>D</strong> · ${h(garden.holds[locale])}</p>
      <h3>${h(t.sources)}</h3>
      <ul>${sourceLink({ ...garden.history, url: garden.historyUrl[locale] }, locale)}${sourceLink(garden.photoplan, locale)}</ul>
      <p><a href="${h(releasePath('/reviews/building-draws.json'))}" download>${h(t.draws)}</a></p>`
  }
  if (eraId === sanPolo1913Audit.edition) {
    const index = sanPolo1913Audit.ordinary.findIndex(row => row.id === sampleId && row.title)
    if (index >= 0) {
      const { title, note, grades, sourceIds } = sanPolo1913Audit.ordinary[index]
      const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
      const auditLink = releasePath('/reviews/district-audits/san-polo-1913.json')
      return `<h3>${h(title[locale])}</h3>
        <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${index + 1}</p>
        <p>${h(note[locale])}</p>
        <dl class="attribute-grades">${evidenceAttributes.map((attr, i) =>
          `<div${gradeRow(grades[attr])}><dt>${h(t.attrs[i])}</dt><dd>${h(grades[attr])} · ${h(t.grades[['A', 'B', 'C', 'D'].indexOf(grades[attr])])}</dd></div>`).join('')}</dl>
        <h3>${h(t.sources)}</h3><ul>${sourceIds.map(id => sourceLink(sanPolo1913Audit.sources[id], locale)).join('')}</ul>
        <p><a href="${h(auditLink)}" download>${locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'}</a></p>`
    }
  }
  const disposition = dorsoduro1846Disposition(eraId, sampleId)
  if (disposition) {
    const { title, note, draw, sourceIds } = disposition
    const download = releasePath(ordinaryReviewDownload(eraId, 'dorsoduro'))
    const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
    return `<h3>${h(title[locale])}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${draw}</p>
      <p>${h(note[locale])}</p>
      <ul>${sourceLinks(sourceIds, locale, eraId, 'dorsoduro')}</ul>
      <p><a href="${h(download)}" download>${h(locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence')}</a></p>`
  }
  if (eraId === '1913' && featureId === 'modern-water' && String(properties.id) === '138999284') {
    const slot = castello1913Inspector.records.find(record => record.modernWaterId === 138999284)
    return traceCard(eraId, slot, castello1913Inspector.sources, locale)
  }
  const dorsoduroTodayDraw = eraId === dorsoduroTodayAudit.edition && dorsoduroTodayDraws.get(sampleId)
  const botera = eraId === '1500' && featureId === 'ordinary-building' &&
    properties.tier === 'wall' && properties.building_id === botera1500Appearance.wallId &&
    properties.facade_id === botera1500Appearance.facadeId
    ? botera1500Appearance : undefined
  const base = featureEvidence(eraId, properties.building_id) || featureEvidence(eraId, featureId)
  const f = c1600Card(eraId, featureId, properties, pipelineEvidence(properties, base))
  // A CTRN survey volume. A pipeline wall names its survey record too, but its evidence comes from the pipeline.
  const measured = Boolean(properties.height_source_id) && properties.height_source === 'arpav-ctrn-edifici'
  const genericMeasured = measured && f?.id === 'ordinary-building' && pipelineKind(properties) !== 'tower'
  if (!f) return ''
  const surveyValues = [properties.survey_foot_m, properties.survey_eaves_m, properties.survey_height_m]
  const fullSurvey = surveyValues.every(Number.isFinite)
  const hasEaves = Number.isFinite(properties.survey_eaves_m)
  let appearance = ''
  // A district review that gave way to the pipeline leaves the wall's listed façade.
  const domestic = featureId === 'ordinary-building' && (f.id === 'ordinary-building' || f.ordinaryReview || base?.ordinaryReview)
    ? domesticFacadeFor(eraId, properties) : undefined
  const giudeccaFacade = domestic?.variant === 'giudecca' ? giudeccaFacadeEvidence(eraId,
    properties.building_id === fregnanWallId ? properties.facade_id : properties.building_id) : undefined
  const inferredFacade = parcelFrontageRequiresHit(eraId, domestic?.parcelEdges) &&
    properties.facade_id !== properties.building_id ? undefined : domestic?.facade
  const generated = featureId === 'ordinary-building' && f.id === 'ordinary-building' ? typeFacadeFor(eraId, properties) : undefined
  const auditedDorsoduro1846 = eraId === '1846' && f.area === 'dorsoduro' && f.ordinaryReview
  const exactWall = featureId === 'ordinary-building' && properties.tier === 'wall' && properties.building_id
    ? appearanceFieldsFor(eraId, properties.building_id) : []
  const selection = { feature: featureId, properties, parcelEdges: Boolean(domestic?.parcelEdges) }
  const override = evidenceCardsFor('appearance', eraId, selection)[0]
  if (override) {
    appearance = appearanceCard(override, eraId, properties, locale)
  } else if (exactWall.length) {
    appearance = appearanceSection(appearanceFor(eraId, properties.building_id, properties), locale, exactWall)
  } else if (domestic?.laneFrontage && properties.facade_id !== sanLucaFrontage.id) {
    appearance = appearanceSection(earlyDomesticFacade(eraId, sanLucaFrontage.wallId, false).appearance, locale)
  } else if (domestic?.appearance) {
    const selected = eraId === santaCroceFrontage.edition && properties.building_id === santaCroceFrontage.wallId &&
      properties.facade_id === santaCroceFrontage.id
    appearance = appearanceSection(selected && inferredFacade ? {
      ...domestic.appearance,
      facade: {
        ...inferredFacade,
        sourceIds: [...inferredFacade.sourceIds, santaCroceFrontage.source],
        note: santaCroceFrontage.note,
      },
    } : domestic.appearance, locale)
  } else if (domestic?.canalHouse) {
    appearance = appearanceSection(domestic.canalHouse.appearance, locale)
  } else if (giudeccaFacade) {
    appearance = appearanceSection(giudeccaFacade, locale)
  } else if (domestic?.variant === 'rialto') {
    appearance = appearanceSection(appearanceFor(eraId, properties.building_id, properties), locale)
  } else if (auditedDorsoduro1846) {
    const palette = dorsoduro1846Palette()
    appearance = appearanceSection(properties.tier === 'wall'
      ? { ...palette, facade: domestic?.parcelEdges ? inferredFacade : undefined }
      : { roof: palette.roof }, locale)
  } else if (inferredFacade) {
    const finish = appearanceFor(eraId, properties.building_id, properties)
    const facadeOnly = domestic.variant === 'block' || Boolean(domestic.parcelEdges)
    const late = eraId === '1997' || eraId === 'today'
    const note = {
      en: 'Illustrative finish for this housing type. The individual material and colour remain open.',
      it: 'Finitura indicativa per questo tipo di abitazione. Restano da verificare il materiale e il colore del singolo edificio.',
    }
    /** @type {import('./period-materials.js').Appearance['wall']} */
    const unknown = { value: 'unspecified', grade: 'D', sourceIds: inferredFacade.sourceIds, note: {
      en: 'The material and colour of this building remain unknown.',
      it: 'Il materiale e il colore di questo edificio restano da accertare.',
    } }
    const roof = { ...unknown, note: {
      en: 'The displayed covering is illustrative. The material, tint and individual roof details remain open.',
      it: 'Il manto rappresentato è indicativo. Restano da verificare il materiale, la tinta e i dettagli della singola copertura.',
    } }
    appearance = appearanceSection(facadeOnly
      ? { facade: inferredFacade, ...(late && { wall: unknown, trim: unknown, roof }) }
      : { facade: inferredFacade, ...(late && { wall: { ...finish.wall, note }, roof }),
        trim: late ? { ...finish.trim, note } : finish.trim }, locale)
  } else if (featureId === 'ordinary-building' && f.id === 'ordinary-building' &&
      properties.tier === 'wall' && properties.base === 0 && properties.height > 0 &&
      !isRialtoNonHouse(properties.building_id) && pipelineKind(properties) !== 'vessel' &&
      ordinarySources.includes(properties.height_source)) {
    const { wall, roof, colour } = appearanceFor(eraId, properties.building_id, properties)
    appearance = appearanceSection({
      wall: { ...wall, note: {
        en: 'Illustrative edition palette. The materials and colour of this building remain unverified.',
        it: 'Tavolozza indicativa dell’edizione. Restano da verificare i materiali e il colore di questo edificio.',
      } },
      roof,
      colour,
      ...(generated && { facade: generated }),
    }, locale)
  } else if (properties.id === f.id && Object.hasOwn(sites, f.id) && ['present', 'inferred'].includes(f.state)) {
    const fields = appearanceFieldsFor(eraId, f.id)
    if (fields.length) appearance = appearanceSection(appearanceFor(eraId, f.id), locale, fields, f.id === 'ponte-dell-accademia')
  }
  if (featureId === 'ordinary-building' && ['roof', 'ridge'].includes(properties.tier) && properties.building_id === sanLucaFrontage.wallId) {
    const roof = earlyDomesticFacade(eraId, sanLucaFrontage.wallId)?.appearance.roof
    if (roof) appearance = appearanceSection({ roof }, locale)
  }
  // A wall with its own roof record, such as a Doge's Palace wing, keeps it on its roof picks.
  if (featureId === 'ordinary-building' && ['roof', 'ridge'].includes(properties.tier) &&
      !appearanceFieldsFor(eraId, String(properties.building_id)).includes('roof') &&
      ((eraId === '1846' && !auditedDorsoduro1846) ||
       (eraId === 'c1863' && (properties.building_id === calleOrbiWallId || properties.schematicRoof)))) {
    const roof = appearanceFor(eraId).roof
    appearance = appearanceSection({ roof: { ...roof, note: {
      en: 'The covering illustrates the period roof type. The slope, ridge and covering of this individual roof remain unverified.',
      it: 'Il manto illustra la tipologia di copertura del periodo. Restano da verificare la pendenza, il colmo e il manto di questo singolo tetto.',
    } } }, locale)
  }
  const giudeccaFrontage = properties.id === f.id && giudeccaEarlyFrontage(eraId, f.id)
  if (giudeccaFrontage) {
    appearance = appearanceSection(giudeccaFrontage.appearance, locale)
    if (f.id === 'il-redentore') appearance = `<p>${h(giudeccaFrontage.scope[locale])}</p>${appearance}`
  }
  if (f.id === balbiId) {
    const heading = locale === 'it' ? 'Fronte sul Canal Grande e tetto' : 'Grand Canal façade and roof'
    appearance = `<details data-appearance-evidence><summary>${h(heading)}</summary>
      <dl class="attribute-grades">${balbiSurfaces.map(({ label, grade, note, sourceIds }) =>
        `<div${gradeRow(grade)}><dt>${h(label[locale])}</dt><dd><details><summary>${h(grade)} · ${h(t.grades[['A', 'B', 'C', 'D'].indexOf(grade)])}</summary>
          <p>${h(note[locale])}</p><ul>${sourceLinks(sourceIds, locale)}</ul></details></dd></div>`).join('')}</dl></details>`
  }
  if (hasGrandCanalMouthView(eraId, f.id)) {
    const { title, notes } = grandCanalMouthAppearance
    appearance += `<details data-appearance-evidence><summary>${h(title[locale])}</summary>
      <p>${h(notes[locale])}</p><ul>${sourceLinks([grandCanalMouthSource.id], locale)}</ul></details>`
  }
  for (const card of evidenceCardsFor('section', eraId, selection)) appearance += evidenceSection(card, locale)
  if (eraId === bovolo.edition && featureId === 'ordinary-building' && properties.building_id === bovolo.wallId) {
    appearance += bovoloCard(locale)
  }
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first === edition1997 && properties.last === edition1997 &&
      caseNuovePhotoWalls.has(properties.building_id)) {
    const photo = dorsoduroLaterPhoto(properties.building_id)
    if (photo) appearance += caseNuoveFrontageSection(photo, locale)
  }
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' && properties.base === 0 &&
      properties.building_id === condulmer1997.buildingId && properties.first === edition1997 && properties.last === edition1997 &&
      properties.facade_id === condulmer1997.laterPhoto.edge.id) appearance += condulmerFrontageSection(locale)
  if (f.arsenaleDial) {
    const { title, grade, note, sourceIds } = f.arsenaleDial
    appearance += `<details data-arsenale-dial-evidence open><summary>${h(title[locale])}</summary>
      <p><strong>${h(grade)} · ${h(t.grades[1])}</strong> · ${h(note[locale])}</p>
      <ul>${sourceLinks(sourceIds, locale)}</ul></details>`
  }
  const fitting = f.roofFitting
  const ordinaryDownload = f.ordinaryReview && ordinaryReviewDownload(eraId, f.area)
  const ordinaryEra = ordinaryDownload ? eraId : ''
  const ordinaryArea = ordinaryDownload ? f.area : undefined
  const intro = evidenceCardsFor('intro', eraId, selection)[0]
  const modelHeight = properties.wall_height
  const giudeccaTarget = giudecca1913Target(eraId, sampleId)
  const downloadLabel = locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence'
  // A pipeline height on a reviewed wall is graded and no longer schematic.
  const modelLabel = ['A', 'B', 'C'].includes(String(properties.height_grade))
    ? (locale === 'it' ? 'Altezza del muro' : 'Wall height')
    : (locale === 'it' ? 'Altezza schematica del muro' : 'Schematic wall height')
  const gradeRows = evidenceAttributes.map((attr, index) => {
    const inferred = attr === 'appearance' && !botera && !f.ordinaryReview && !domestic?.parcelEdges
      ? (domestic?.canalHouse?.appearance.facade ?? inferredFacade) : undefined
    const observedGrade = attr === 'height' && f.id !== balbiId && !auditedDorsoduro1846 ? properties.height_grade :
      attr === 'roof' && intro?.tileRoofGrade ? properties.roof_grade : undefined
    const attribute = attr === 'appearance' && botera ? botera
      : attr === 'appearance' && generated ? typeAppearanceAttribute(eraId, properties, f.attributes[attr]) : f.attributes[attr]
    const grade = inferred?.grade ?? observedGrade ?? attribute.grade
    const gradeLabel = grade === 'N' ? t.notApplicable : t.grades[['A', 'B', 'C', 'D'].indexOf(grade)]
    const regional = genericMeasured && ['height','position','footprint'].includes(attr)
    const attrSources = regional ? [properties.height_source, 'today'] : attribute.sourceIds
    return { attr, label: t.attrs[index], grade, gradeLabel,
      html: `<div${gradeRow(grade, attr)}><dt>${h(t.attrs[index])}</dt><dd><details><summary>${h(grade)} · ${h(gradeLabel)}</summary><p>${h(inferred ? inferred.note[locale] : regional ? t.measured : attribute.note[locale])}</p>${inferred ? '' : `<ul>${sourceLinks(attrSources, locale, ordinaryEra, ordinaryArea)}</ul>`}</details></dd></div>` }
  })
  // Each attribute's grade at a glance. A segment opens its row below.
  const gradeStrip = `<div class="grade-strip">${gradeRows.map(({ attr, label, grade, gradeLabel }) =>
    `<button type="button" data-grade-jump="${attr}"${gradeRow(grade)} title="${h(label)}: ${h(gradeLabel)}"><span>${h(label)}</span><b>${h(grade)}</b></button>`).join('')}</div>`
  return `<h3>${h(override?.heading?.[locale] ?? f.form[locale])}</h3>
    ${gradeStrip}
    <p>${h(intro?.text[locale] ?? (genericMeasured ? t.measured : f.note[locale]))}</p>
    <p class="record-id">${h(eraId)} / ${h(properties.building_id || properties.id || f.id)}</p>
    ${evidenceCardsFor('record', eraId, selection).map(card => evidenceSection(card, locale)).join('')}
    ${giudeccaTarget ? `<p>${h(giudeccaTarget.note[locale])} ${giudeccaAuditLink(locale)}</p>` : ''}
    ${dorsoduroTodayDraw ? dorsoduroTodayRoofCard(dorsoduroTodayDraw, locale) : ''}
    ${intro?.sources?.length ? `<ul>${cardSourceLinks(intro.sources, locale)}</ul>` : ''}
    ${ordinaryDownload ? `<p>${Number.isFinite(modelHeight) ? h(modelLabel) + ' · ' + h(new Intl.NumberFormat(locale).format(modelHeight)) + ' m · ' : ''}<a href="${h(releasePath(ordinaryDownload))}" download>${h(downloadLabel)}</a></p>` : ''}
    ${properties.height_source_id && hasEaves ? `<p>${h(fullSurvey ? t.survey : t.surveyEaves)} · ${h(fullSurvey ? surveyValues.join(' / ') : properties.survey_eaves_m)}<br>ARPAV · ${h(properties.height_source_id)}</p>` : ''}
    <dl class="attribute-grades">${gradeRows.map(row => row.html).join('')}</dl>
    ${appearance}
    ${giudeccaRoofColourSection(eraId, properties.building_id || f.id, locale)}
    ${fitting ? `<details data-roof-fitting-evidence><summary>${h(fitting.title[locale])}</summary>
      <dl class="attribute-grades">${fitting.attributes.map(({ label, grade, note, sourceIds }) =>
        `<div${gradeRow(grade)}><dt>${h(label[locale])}</dt><dd><details><summary>${h(grade)} · ${h(t.grades[['A','B','C','D'].indexOf(grade)])}</summary>
        <p>${h(note[locale])}</p>${sourceIds.length ? `<ul>${sourceLinks(sourceIds, locale)}</ul>` : ''}</details></dd></div>`
      ).join('')}</dl></details>` : ''}
    ${f.events.length ? `<details><summary>${h(t.change)}</summary><ul>${f.events.map(e =>
      `<li><b>${h(e.earliest)}${e.earliest === e.latest ? '' : '–' + h(e.latest)}</b> · ${h(e.title[locale])}<p>${h(e.note[locale])}</p><small>${h(e.status === 'period-depiction' ? t.depiction : e.status === 'contemporary-record' ? t.contemporary : e.status === 'primary-record' ? t.primary : e.status === 'primary-cited' ? t.primaryCited : e.status === 'corroborated' ? t.corroborated : t.lead)}</small><ul>${sourceLinks(e.sourceIds, locale)}</ul></li>`).join('')}</ul></details>` : ''}
    <details><summary>${h(t.sources)}</summary><ul>${sourceLinks([...new Set([...f.sourceIds, ...(measured ? [properties.height_source] : [])])], locale, ordinaryEra, ordinaryArea)}</ul></details>`
}


function balbiCoverageLinks(locale) {
  const path = releasePath(locale === 'it' ? '/it/' : '/')
  const params = new URLSearchParams({ era: 'c1729', view: '3d', cam: '12.32712,45.43494,18.00,60.0,349.0' })
  const view = path + '?' + params
  params.set('inspect', 'appearance')
  params.set('building', balbiWallId)
  const evidence = path + '?' + params
  return `<p><a href="${h(view)}">${h(featureEvidence('c1729', balbiId).form[locale])}</a>
    · <a href="${h(evidence)}">${h(words[locale].record)}</a></p>`
}

const sanMarco1500FootprintNote = {
  en: 'Written sources locate Palazzo Pesaro degli Orfei and the sites of Ca’ Farsetti and Ca’ Loredan. The 1500 view shows the built frontage and canal opening near San Beneto. The 1808 cadastre records later building outlines. In the 1500 model, modern outlines give an approximate block pattern at these sites. The building boundaries around 1500 remain uncertain.',
  it: 'Le fonti scritte permettono di localizzare Palazzo Pesaro degli Orfei e le sedi di Ca’ Farsetti e Ca’ Loredan. La veduta del 1500 mostra il fronte edificato e lo sbocco del rio nei pressi di San Beneto. Il catasto del 1808 documenta sagome edilizie di epoca successiva. Nel modello del 1500, le sagome moderne indicano in modo approssimativo la disposizione degli isolati in queste zone. I perimetri degli edifici intorno al 1500 restano incerti.',
}

export function reviewPanel(era, place, places, inspection, locale) {
  const t = words[locale]
  const castelloInspector = era.id === '1500' ? castello1500Inspector : era.id === '1913' ? castello1913Inspector : null
  const ordinaryDownloadLabel = locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence'
  const rows = coverageRows.filter(row => row.eraId === era.id)
  const fixedPacketLabel = locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'
  const sampleAudit = rows.find(row => row.fixedPacketAudit &&
    ((row.areaId === 'san-marco' && era.id === '1913') || (row.areaId === 'san-polo' && era.id === '1997')))
  const sampleAuditDownload = sampleAudit
    ? ` · <a href="${h(releasePath(sampleAudit.fixedPacketAudit.record))}" download>${h(fixedPacketLabel + ' · ' + sampleAudit.area)}</a>`
    : ''
  const ordinaryDownloads = ordinaryReviewAreas(era.id).map(area => {
    const name = rows.find(row => row.areaId === area)?.area ?? area
    return ` · <a href="${h(releasePath(ordinaryReviewDownload(era.id, area)))}" download>${h(ordinaryDownloadLabel + ' · ' + name)}</a>`
  }).join('')
  const layers = [['', t.materials], ...evidenceAttributes.map((attribute, index) => [attribute, t.attrs[index]]),
    ['cadastre', t.cadastre], ['tracings', t.tracings]]
  return `<div class="review-panel"><h2>${h(t.title)}</h2><p class="review-subtitle">${h(era.label)} · ${h(place.name)}</p>
    ${layerChips(/** @type {[string, string][]} */ (layers), inspection ?? '', locale)}
    ${featureCard(era.id, place.id, locale, { id: place.id })}
    <p>${researchLink('place', { place: place.id }, locale)}</p>
    ${evidenceCardsFor('place', era.id, { place: place.id }).map(({ feature }) => `<details>
      <summary>${h(featureEvidence(era.id, feature).form[locale])}</summary>
      ${featureCard(era.id, feature, locale)}</details>`).join('')}
    <details><summary>${h(t.legend)}</summary><p class="grade-legend">${gradeLegend(locale)}</p><p>${h(t.gradingNote)}</p></details>
    <section class="review-tools"><h3>${h(t.tools)}</h3>
    <details id="trace-chooser"><summary>${h(t.traceGo)}</summary><div></div></details>
    <details id="district-coverage"><summary>${h(t.coverage)} · ${h(era.label)}</summary><p><a href="${releasePath('/reviews/coverage.json')}" download>${h(t.inventory)}</a> · <a href="${releasePath('/reviews/traced-extents.json')}" download>${h(t.extentReport)}</a></p>${rows.map(row => {
      const sanMarco1500 = row.areaId === 'san-marco' && era.id === '1500'
      const sourceIds = sanMarco1500
        ? [...new Set([...row.sourceIds, '1500', 'cadastre-1808', 'san-marco-dorigo-arcade'])]
        : row.sourceIds
      return `<section><h4>${h(row.label?.[locale] ?? row.area)}</h4><p data-area-extent="${h(row.areaId)}" hidden></p><p>${h(row.extent[locale])} ${h(row.geometry[locale])}</p>
        ${row.featureIds.includes(balbiId) ? balbiCoverageLinks(locale) : ''}
        ${row.areaId === paradisoHouse.area && era.id === paradisoHouse.edition
          ? `<p><a href="${h(paradisoLink(locale, true))}">${h(paradisoHouse.title[locale])}</a></p>` : ''}
        ${row.areaId === bovolo.district && era.id === bovolo.edition
          ? `<button class="notes" data-bovolo-entry>${h(bovolo.entry[locale])}</button>` : ''}
        ${row.gaps.filter(gap => gap[locale] !== row.geometry[locale]).map(gap => `<p>${h(gap[locale])}</p>`).join('')}
        ${sanMarco1500 ? `<p>${h(sanMarco1500FootprintNote[locale])}</p>` : ''}
        ${row.historicalNote ? historicalNoteCard(row.historicalNote, locale) : ''}
        ${row.additionalHistoricalNotes?.map(note => historicalNoteCard(note, locale)).join('') ?? ''}
        <div class="model-actions"><button class="notes" data-district="${h(row.areaId)}" data-approach="overview">${h(t.overview)}</button>
          <button class="notes" data-district="${h(row.areaId)}" data-approach="boundary">${h(t.boundaryView)}</button></div>
        ${row.fixedPacketAudit ? `<p>${h(row.fixedPacketAudit.note[locale])}</p>
          <p><a href="${h(releasePath(row.fixedPacketAudit.record))}" download>${h(fixedPacketLabel)}</a></p>` : ''}
        ${row.areaId === dorsoduroTodayAudit.area && era.id === dorsoduroTodayAudit.edition
          ? `<p>${dorsoduroTodayDownload(locale)}</p>` : ''}
        ${areaReviewNotes(row.review, locale, { key: row.areaId + '/' + row.eraId })}
        ${row.fixedAudit ? `<p><a href="${h(releasePath(row.fixedAudit.record))}" download>${h(t.fixedAudit)}</a></p>` : ''}
        ${row.areaId === 'castello' && castelloInspector ? `<p>${h(castelloInspector.note[locale])}</p>
          <details><summary>${locale === 'it' ? 'Confronti e questioni aperte' : 'Comparisons and open questions'}</summary>
          ${castelloInspector.records.map(record => traceCard(era.id, record, castelloInspector.sources, locale)).join('')}</details>` : ''}
        <details><summary>${h(t.sources)}</summary><ul>${sourceLinks(sourceIds, locale)}
          ${sanMarco1500 ? `<li><a href="https://fortuny.visitmuve.it/en/building-and-history/" target="_blank" rel="noopener">Museo Fortuny · ${locale === 'it' ? 'Il palazzo e la storia' : 'Building and history'}</a></li>
          <li><a href="https://archive.org/details/gri_venetiacitta00sans/page/n281/mode/1up" target="_blank" rel="noopener">Francesco Sansovino · Venetia città nobilissima et singolare (1581), IX, f. 143v</a></li>` : ''}</ul></details>
        ${row.candidateSourceIds.length ? `<details><summary>${h(t.candidate)}</summary><ul>${sourceLinks(row.candidateSourceIds, locale)}</ul></details>` : ''}</section>`
    }).join('')}</details>
    <details id="sample-chooser"><summary>${h(t.sample)} · ${h(era.label)}</summary><p>${era.id === '1846' ? h(t.candidateAudit) + ' ' : ''}<a href="${releasePath('/reviews/building-draws.json')}" download>${h(t.draws)}</a>${ordinaryDownloads}${sampleAuditDownload}${era.id === '1913' ? ' · ' + giudeccaAuditLink(locale) : ''}</p><div></div></details>
    <h4>${h(t.approach)}</h4><div class="model-actions">${['first','second','third'].map((approach,i) =>
      `<button class="notes" data-approach="${approach}" aria-label="${h(t.approach)} ${i + 1}">${i + 1}</button>`).join('')}</div>
    <form id="route-form"><label>${h(t.route)} <select name="stop">${reviewRoute.map(([id]) => {
      const stop = places.find(p => p.id === id)
      return `<option value="${h(id)}"${id === place.id ? ' selected' : ''}>${h(stop.name)}</option>`
    }).join('')}</select></label><button class="notes">${h(t.go)}</button></form>
    <details><summary>${h(t.benchmarks)}</summary><div class="model-actions"><button class="notes" data-orbit="dense">${h(t.dense)}</button>
      <button class="notes" data-orbit="boundary">${h(t.boundary)}</button></div></details></section></div>`
}
