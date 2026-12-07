// The build writes the licence notices of the bundled packages here (scripts/third-party-notices.mjs).
// Only the reader rendered at build time links them, so the label stays out of the startup copy.
export const noticesFile = 'third-party-notices.txt'
export const noticesLabel = { en: 'Third-party notices', it: 'Licenze di terze parti' }

// The datasets that the map credit line names in each edition that draws from them. The atlas adapts
// each (CC BY 4.0 §3(a)(1)(B), CC BY 3.0 §4(b)), and the credit says so.
// scripts/edition-datasets.mjs finds those editions: a dataset is drawn when a record of
// something the edition draws cites a source whose URL matches `source`.
export const mapDatasets = [
  {
    id: 'epfl-1808',
    source: /10\.5281\/zenodo\.16761169/,
    url: 'https://doi.org/10.5281/zenodo.16761169',
    credit: { en: '1808 land register · EPFL, adapted', it: 'Catasto napoleonico · EPFL, rielaborato' },
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  {
    id: 'ctrn',
    source: /^https:\/\/gaia\.arpa\.veneto\.it\/.*v_edifici/,
    url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici',
    credit: { en: 'CTRN · ARPA Veneto, adapted', it: 'CTRN · ARPA Veneto, rielaborata' },
    licence: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
  },
  {
    id: 'lagoon-bathymetry-2002',
    source: /10\.6084\/m9\.figshare\.1293558/,
    url: 'https://doi.org/10.6084/m9.figshare.1293558.v3',
    credit: { en: 'Lagoon bathymetry 2002 · Sarretta et al., adapted', it: 'Batimetria lagunare 2002 · Sarretta et al., rielaborata' },
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
]
