import packet from '../research/data/district-work/giudecca-today-junghans.json' with { type: 'json' }
import { finalRegrade } from './final-review-regrades.js'

const bi = (en, it) => ({ en, it })
const records = new Map(packet.features.map(({ properties }) => [properties.id, properties]))
export const giudeccaTodayFeatureIds = [...records.keys()]
const titles = {
  'giudecca-today-ctrn': bi('ARPA Veneto / Regione Veneto · CTRN Edifici, IDs 2826137 / 2826139', 'ARPA Veneto / Regione Veneto · CTRN Edifici, identificativi 2826137 / 2826139'),
  'giudecca-today-osm': bi('OpenStreetMap · way 178848043 v2', 'OpenStreetMap · elemento 178848043 v2'),
  'giudecca-today-wv3': bi('Esri / Vantor · WorldView-3, 30 March 2025, object 2460883', 'Esri / Vantor · WorldView-3, 30 marzo 2025, oggetto 2460883'),
  'giudecca-today-cza': bi('Cino Zucchi Architetti · Junghans A2–A3, 1998–2002', 'Cino Zucchi Architetti · Junghans A2–A3, 1998–2002'),
}
export const giudeccaTodaySources = Object.fromEntries(Object.entries(packet.sources).map(([id, source]) => [id, {
  title: titles[id], url: source.url, rights: bi(source.rights, source.rightsIt),
  limits: bi('Ground vectors support approximate massing. Survey datum and roof dimensions remain open; imagery records March 2025.', 'I vettori a terra documentano volumi approssimativi. Riferimento altimetrico e dimensioni delle coperture restano da verificare; la ripresa documenta marzo 2025.'),
}]))

export function giudeccaTodayEvidence(id) {
  const p = records.get(id)
  if (!p) return undefined
  const attributes = Object.fromEntries(Object.entries(p.evidence).map(([name, value]) => {
    const regrade = finalRegrade(id, name)
    return [name, { grade: regrade?.grade ?? value.grade, sourceIds: value.sourceIds, note: regrade?.reason ?? value.reason }]
  }))
  return { id, area: 'giudecca', state: 'present', form: p.label, note: p.note, attributes,
    sourceIds: [...p.sourceIds, 'giudecca-today-osm'], events: [] }
}
