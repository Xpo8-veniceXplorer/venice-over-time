import { evidenceGrade, revisionIds } from './city-evidence.js'
import { transportVolumes } from './evidence-revisions.js'

export const gradeColors = { A: '#167d75', B: '#5477ad', C: '#c69338', D: '#a74661' }

/** @param {import('maplibre-gl').StyleSpecification} style */
export function applyReviewStyle(style, eraId, grade) {
  const buildingColor = gradeColors[evidenceGrade(eraId, 'ordinary-building', grade)]
  const transportColors = Object.fromEntries(Object.keys(transportVolumes).map(id => [id, gradeColors[evidenceGrade(eraId, id, grade)]]))
  const waterColor = gradeColors[evidenceGrade(eraId, 'modern-water', grade)]
  const revisionColors = revisionIds(eraId).flatMap(id => [id, gradeColors[evidenceGrade(eraId, id, grade)]])
  const revisionColor = revisionColors.length
    ? ['match', ['get', 'id'], ...revisionColors, gradeColors.D] : gradeColors.D
  for (const layer of style.layers) {
    if (layer.type === 'fill-extrusion' && layer.source === 'buildings') {
      delete layer.paint['fill-extrusion-pattern']
      layer.paint['fill-extrusion-color'] = grade === 'height'
        ? ['match', ['get', 'height_grade'], 'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'D', gradeColors.D, buildingColor]
        : ['coalesce', ['get', ['get', 'building_id'], ['literal', transportColors]], buildingColor]
      if (layer.id === 'city-roofs') layer.paint['fill-extrusion-height'] = ['get', 'height']
    } else if (layer.type === 'fill' || layer.type === 'line') {
      if (layer.id.endsWith('-ink')) {
        layer.layout = { ...layer.layout, visibility: 'none' }
        continue
      }
      const color = layer.source === 'revisions' ? revisionColor :
        ['city-water', 'city-quays'].includes(layer.id) ? waterColor : undefined
      if (color && layer.type === 'fill') layer.paint['fill-color'] = color
      if (color && layer.type === 'line') layer.paint['line-color'] = color
    }
  }
}
