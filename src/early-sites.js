import north from '../data/early-north.json' with { type: 'json' }
import rivoalto from '../data/early-rivoalto.json' with { type: 'json' }
import ducal from '../data/early-ducal.json' with { type: 'json' }
import medieval from '../data/early-medieval.json' with { type: 'json' }

const packets = [north, rivoalto, ducal, medieval]

function visible(properties, era, reading) {
  return properties.eras.includes(era) && (!properties.reading || properties.reading === reading)
}

export function earlySiteRecord(id, era, reading = 'forlati') {
  for (const packet of packets) {
    const feature = packet.features.find(({ properties }) =>
      properties.id === id && visible(properties, era, reading))
    if (feature) return { properties: feature.properties, sources: packet.sources }
  }
}

/** @returns {GeoJSON.FeatureCollection} */
export function earlySiteFeatures(era, reading = 'forlati') {
  const features = []
  for (const packet of packets) for (const { geometry, properties } of packet.features) {
    if (!visible(properties, era, reading)) continue
    const grades = Object.fromEntries(Object.entries(properties.grades)
      .map(([attribute, grade]) => [attribute + '_grade', grade]))
    features.push({ type: 'Feature', geometry, properties: { ...properties, ...grades } })
  }
  return { type: 'FeatureCollection', features }
}
