import { evidenceGrade, inspectedBuildingIds, revisionIds } from './city-evidence.js'

import { gradeColors } from './grade-colors.js'
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { domesticIdsFor } from './domestic-facades.js'
import { arsenaleEditions, arsenaleModernSources, arsenaleOpenIds } from './facade-types.js'
import { arsenaleRoofIds } from './pipeline-evidence.js'
import { ordinaryReviewIds } from './ordinary-review.js'
export { gradeColors }

/** @param {import('maplibre-gl').StyleSpecification} style */
export function applyReviewStyle(style, eraId, grade) {
  const buildingColor = gradeColors[evidenceGrade(eraId, 'ordinary-building', grade)]
  const auditedIds = eraId === '1846' ? ordinaryReviewIds(eraId) : []
  const volumeColors = Object.fromEntries([...inspectedBuildingIds(eraId), ...auditedIds]
    .map(id => {
      const volumeGrade = evidenceGrade(eraId, id, grade)
      return [id, volumeGrade === 'N' ? '#dedcd4' : gradeColors[volumeGrade]]
    }))
  const auditedHeightColors = grade === 'height' && auditedIds.length
    ? Object.fromEntries(auditedIds.map(id => [id, volumeColors[id]])) : undefined
  const waterColor = gradeColors[evidenceGrade(eraId, 'modern-water', grade)]
  const revisionColors = revisionIds(eraId).flatMap(id => {
    const revisionGrade = evidenceGrade(eraId, id, grade)
    return [id, revisionGrade === 'N' ? '#dedcd4' : gradeColors[revisionGrade]]
  })
  const domestic = grade === 'appearance' ? domesticIdsFor(eraId) : []
  const revisionColor = revisionColors.length
    ? ['match', ['get', 'id'], ...revisionColors, gradeColors.D] : gradeColors.D
  for (const layer of style.layers) {
    if (layer.type === 'fill-extrusion' && layer.source === 'buildings') {
      delete layer.paint['fill-extrusion-pattern']
      // Pipeline walls carry each attribute grade. A pipeline wall with its evidence key shows those grades even where
      // a district audit of its earlier placeholder exists, as its card does (src/pipeline-evidence.js).
      /** @type {import('maplibre-gl').ExpressionSpecification} */
      const tileGrade = ['match', ['get', grade + '_grade'],
        'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'D', gradeColors.D, buildingColor]
      /** @type {import('maplibre-gl').ExpressionSpecification} */
      const fallback = grade === 'height'
        ? ['match', ['get', 'height_grade'], 'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'D', gradeColors.D, buildingColor]
        : ['case', ['has', 'evidence_id'], tileGrade, ['coalesce', ['get', ['get', 'building_id'], ['literal', volumeColors]], tileGrade]]
      layer.paint['fill-extrusion-color'] = ['1913', '1997'].includes(eraId) ? ['case', ['has', 'ordinary_review'],
        ['match', ['get', grade + '_grade'], 'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, gradeColors.D],
        fallback] : fallback
      if (auditedHeightColors) {
        layer.paint['fill-extrusion-color'] = ['case', ['has', 'evidence_id'], fallback, ['coalesce',
          ['get', ['get', 'building_id'], ['literal', auditedHeightColors]], fallback]]
      }
      if (layer.id === 'city-buildings' && domestic.length) {
        layer.paint['fill-extrusion-color'] = ['case',
          ['all', ['!', ['has', 'ordinary_review']], ['==', ['get', 'base'], 0], ['>=', ['get', 'height'], 5.5], ['<=', ['get', 'height'], 24],
            ['in', ['get', 'building_id'], ['literal', domestic]]],
          gradeColors.C, layer.paint['fill-extrusion-color']]
      }
      // The walls the Arsenale record leaves open grade their appearance D in the inspector (src/facade-types.js),
      // and the roofs it leaves open grade their roof D (src/pipeline-evidence.js).
      if (layer.id === 'city-buildings' && grade === 'appearance' && arsenaleEditions.includes(eraId)) {
        layer.paint['fill-extrusion-color'] = ['case',
          ['all', ['==', ['get', 'base'], 0], ['in', ['get', 'height_source'], ['literal', arsenaleModernSources]],
            ['in', ['get', 'building_id'], ['literal', arsenaleOpenIds]]],
          gradeColors.D, layer.paint['fill-extrusion-color']]
      }
      if (grade === 'roof' && arsenaleEditions.includes(eraId)) {
        layer.paint['fill-extrusion-color'] = ['case', ['in', ['get', 'building_id'], ['literal', arsenaleRoofIds]],
          gradeColors.D, layer.paint['fill-extrusion-color']]
      }
      if (layer.id === 'city-buildings' && eraId === 'c1863' && grade === 'appearance') {
        layer.paint['fill-extrusion-color'] = ['case',
          ['all', ['==', ['get', 'building_id'], cannaregioHouse.id], ['==', ['get', 'base'], 0]],
          gradeColors[cannaregioHouse.appearance.facade.grade], layer.paint['fill-extrusion-color']]
      }
      if (layer.id === 'city-roofs') layer.paint['fill-extrusion-height'] = ['get', 'height']
    } else if (layer.type === 'fill' || layer.type === 'line') {
      if (layer.id.endsWith('-ink')) {
        layer.layout = { ...layer.layout, visibility: 'none' }
        continue
      }
      const color = layer.source === 'revisions' ? revisionColor :
        ['city-water', 'city-quays'].includes(layer.id) ? waterColor : undefined
      if (layer.type === 'fill' && layer.id === 'city-water' && grade === 'appearance') {
        // Keep the grade on the shoreline so equally graded structures stand out over water.
        layer.paint['fill-color'] = '#f4f9fb'
        layer.paint['fill-outline-color'] = waterColor
      } else if (color && layer.type === 'fill') layer.paint['fill-color'] = color
      if (color && layer.type === 'line') layer.paint['line-color'] = color
    }
  }
}
