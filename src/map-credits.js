// The build writes the licence notices of the bundled packages here (scripts/third-party-notices.mjs).
// Only the reader rendered at build time links them, so the label stays out of the startup copy.
export const noticesFile = 'third-party-notices.txt'
export const noticesLabel = { en: 'Third-party notices', it: 'Licenze di terze parti' }

// The datasets that the map credit line names in each edition that draws from them.
// scripts/edition-datasets.mjs finds those editions: a dataset is drawn when a record of
// something the edition draws cites a source whose URL matches `source`.
export const mapDatasets = [
  {
    id: 'epfl-1808',
    source: /10\.5281\/zenodo\.16761169/,
    url: 'https://doi.org/10.5281/zenodo.16761169',
    credit: { en: '1808 land register · EPFL', it: 'Catasto napoleonico · EPFL' },
    licence: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  {
    id: 'ctrn',
    source: /^https:\/\/gaia\.arpa\.veneto\.it\/.*v_edifici/,
    url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici',
    credit: { en: 'CTRN · ARPA Veneto', it: 'CTRN · ARPA Veneto' },
    licence: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
  },
]
