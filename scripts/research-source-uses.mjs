// Reverse links from a catalogue source to the public map records that cite it.
import { detailedSiteIds, evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { evidenceCards } from '../src/evidence-cards/index.js'
import castello1500 from '../research/data/district-work/castello-1500-inspector.json' with { type: 'json' }
import castello1913 from '../research/data/district-work/castello-1913-inspector.json' with { type: 'json' }

const resolveSource = ref => typeof ref === 'string' ? evidenceSources[ref] : ref

export function indexSourceUses(sources, events) {
  const byUrl = new Map(sources.map(source => [source.url, source]))

  // Card-wide citations identify a relevant feature. Only the sources attached to an
  // individual finding carry that finding's grade, observation and limits.
  function add(feature, refs, findings = []) {
    const uses = new Map()
    function cite(ref) {
      const evidence = resolveSource(ref)
      const source = byUrl.get(evidence?.url)
      if (!source) return
      const locator = source.rights === 'restricted' ? undefined : evidence.record || evidence.title
      const key = JSON.stringify([source.url, locator])
      if (!uses.has(key)) {
        const use = { ...feature, locator, findings: [] }
        source.uses ??= []
        source.uses.push(use)
        uses.set(key, use)
      }
      return uses.get(key)
    }
    for (const ref of refs) cite(ref)
    for (const { sources: links, label, attribute, grade, note } of findings) {
      // A mixed-source finding can include a reading from a restricted source.
      if (!links?.length || links.some(ref => byUrl.get(resolveSource(ref)?.url)?.rights === 'restricted')) continue
      for (const ref of links) cite(ref)?.findings.push({ label, attribute, grade, note })
    }
  }

  // A survey used by a dated event can depict just one component in a single edition.
  // The register and its baked copy cite that observation at the same scope.
  for (const { primaryRecord, area: areas } of events) {
    const feature = primaryRecord?.depictedFeature
    if (!feature) continue
    for (const area of areas) add({ feature: feature.id, title: feature.title, area, editions: [feature.edition],
      registers: ['research/data/period-city/events.json', 'research/data/period-city/tile-evidence.json'] }, [primaryRecord])
  }

  for (const card of evidenceCards) {
    add({ feature: card.id, title: card.title ?? card.heading, area: card.area, editions: [card.edition].flat() },
      card.sources ?? [], (card.blocks ?? []).flatMap(block => 'findings' in block ? block.findings : []))
  }

  for (const [edition, inspector] of Object.entries({ '1500': castello1500, '1913': castello1913 })) {
    for (const row of inspector.records) {
      add({ feature: row.id, title: row.label, area: 'castello', editions: [edition] },
        row.sourceIds.map(id => inspector.sources[id]))
    }
  }

  for (const id of detailedSiteIds) for (const edition of evidenceEditionIds) {
    const record = featureEvidence(edition, id)
    // Some attributes inherit the general note for the entire site. Keep those
    // citations at record level instead of attributing that note to each source.
    const findings = Object.entries(record.attributes).filter(([, item]) => item.note !== record.note)
      .map(([attribute, item]) => ({ attribute, sources: item.sourceIds, grade: item.grade, note: item.note }))
    add({ feature: id, title: record.form, place: id, area: record.area, editions: [edition] }, record.sourceIds, findings)
  }
}
