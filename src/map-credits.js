// The build writes the licence notices of the bundled packages here (scripts/third-party-notices.mjs).
// Only the shell and reader rendered at build time link them, so the label stays out of the startup copy.
export const noticesFile = 'third-party-notices.txt'
export const noticesLabel = { en: 'Third-party notices', it: 'Licenze di terze parti' }

// The datasets the atlas adapts, credited at the foot of the reader instead of on the map
// (CC BY 4.0 §3(a)(1), CC BY 3.0 §4(b)). The credit says each one is adapted.
const ccBy4 = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }
export const datasetCredits = [
  { url: 'https://doi.org/10.5281/zenodo.16761169', credit: { en: '1808 land register · EPFL, adapted', it: 'Catasto napoleonico · EPFL, rielaborato' }, licence: ccBy4 },
  { url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici', credit: { en: 'CTRN · ARPA Veneto, adapted', it: 'CTRN · ARPA Veneto, rielaborata' }, licence: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' } },
  { url: 'https://doi.org/10.6084/m9.figshare.1293558.v3', credit: { en: 'Lagoon bathymetry 2002 · Sarretta et al., adapted', it: 'Batimetria lagunare 2002 · Sarretta et al., rielaborata' }, licence: ccBy4 },
  // The island footprints and heights (research/notes/city/islands-bake.md).
  { url: 'https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto%3Aedifici_veneto', credit: { en: 'Edifici del Veneto · Regione del Veneto, adapted', it: 'Edifici del Veneto · Regione del Veneto, rielaborato' }, licence: { name: 'IODL 2.0', url: 'https://www.dati.gov.it/iodl/2.0/' } },
  { url: 'https://gn.mase.gov.it/portale/distribuzione-dati-pst', credit: { en: 'LiDAR PST Veneto 2008 · MASE, adapted', it: 'LiDAR PST Veneto 2008 · MASE, rielaborato' }, licence: ccBy4 },
]

