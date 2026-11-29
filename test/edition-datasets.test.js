import assert from 'node:assert/strict'
import test from 'node:test'
import { datasetEditions, editionDatasets } from '../scripts/edition-datasets.mjs'
import { shell } from '../src/template.js'

test('an edition is credited with each dataset whose URL one of its sources cites', () => {
  const ctrnQuery = 'https://gaia.arpa.veneto.it/geoserver/wms?service=WMS&request=GetFeatureInfo&layers=geonode%3Av_edifici'
  const orthophoto = 'https://gaia.arpa.veneto.it/geoserver/wms?SERVICE=WMS&REQUEST=GetMap&LAYERS=geonode%3AOrtofoto2012'
  assert.deepEqual(datasetEditions([
    ['today', 'https://doi.org/10.5281/zenodo.16761169'],
    ['1500', 'https://doi.org/10.5281/zenodo.16761169'],
    ['1846', ctrnQuery],
    ['c1863', orthophoto],
    ['c1886', 'https://zenodo.org/records/14350090'],
    ['1913', undefined],
  ]), { 'epfl-1808': ['1500', 'today'], ctrn: ['1846'] })
})

test('the credit line names the 1808 register and the CTRN survey wherever the atlas draws from them', () => {
  const { model, tracings } = editionDatasets()
  const register = ['c1200', 'c1346', '1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
  const survey = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
  for (const edition of register) assert.ok(model['epfl-1808'].includes(edition), edition)
  for (const edition of survey) assert.ok(model.ctrn.includes(edition), edition)
  // The 421 sites rest on excavation reports and present-day map positions only.
  assert.ok(!model['epfl-1808'].includes('421') && !model.ctrn.includes('421'))
  // The tracing inspector draws only the dated tracings, and no published Today tracing cites the register.
  assert.ok(!tracings['epfl-1808'].includes('today') && tracings.ctrn.includes('today'))

  const page = shell('it', '..', { model, tracings })
  assert.match(page, new RegExp(`<span id="credit-ctrn" data-credit-editions="${model.ctrn.join(' ')}" data-tracing-editions="${tracings.ctrn.join(' ')}" hidden>`))
  assert.match(page, /<a href="https:\/\/doi\.org\/10\.5281\/zenodo\.16761169">Catasto napoleonico · EPFL, rielaborato<\/a> · <a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/a>/)
})
