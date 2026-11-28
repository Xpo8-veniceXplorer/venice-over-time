// Height sources of the generated ordinary walls in the city tiles (scripts/period_city/bake.py).
/** Modern stock outlines: the placeholder massing and the 1997 and Today height pipelines. */
export const modernStockSources = ['atlas-modern-massing', 'period-city-1997', 'period-city-today']
/** Individual CTRN survey walls in Today. */
export const surveySource = 'arpav-ctrn-edifici'
/** 1846–1913: the 1808 parcel volumes and the modern components carried back to them. */
export const parcelSources = ['epfl-1808-parcels', 'period-city-persisted', 'period-city-event']
export const ordinarySources = [...modernStockSources, surveySource, ...parcelSources]
/** A tile façade type that draws no generated façade, for churches, towers and other non-houses. */
export const noFacade = 'none'
