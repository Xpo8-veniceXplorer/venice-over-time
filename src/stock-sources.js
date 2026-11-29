// Height sources of the generated ordinary walls in the city tiles (scripts/period_city/bake.py).
/** Modern stock outlines: the placeholder massing, the storey rule where no 1808 parcel or block exists, the
 * 1500–1913 walls kept for a listed façade with the height of the 1808 record beneath them, and the 1997 and Today
 * height pipelines. */
export const modernStockSources = ['atlas-modern-massing', 'period-city-typology', 'period-city-kept', 'period-city-1997', 'period-city-today']
/** Individual CTRN survey walls in Today. */
export const surveySource = 'arpav-ctrn-edifici'
/** 1846–1913: the 1808 parcel volumes and the modern components carried back to them. */
export const parcelSources = ['epfl-1808-parcels', 'period-city-persisted', 'period-city-event']
/** 1500 and c. 1729: the block-group roof units carried back from the 1808 cadastre. */
export const blockSource = 'period-city-blocks'
/** 1500 and c. 1729: the lost buildings of Piazza San Marco traced from period sources. */
export const tracedSource = 'period-city-traced'
export const ordinarySources = [...modernStockSources, surveySource, ...parcelSources, blockSource, tracedSource]
/** A tile façade type that draws no generated façade, for churches, towers and other non-houses. */
export const noFacade = 'none'
