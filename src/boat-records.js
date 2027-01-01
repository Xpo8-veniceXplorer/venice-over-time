// The boat record of each edition that shows boats, research/data/boats/<edition>.json, fetched when its scene opens.
import { fetchAgain } from './fetch-again.js'

const urls = {
  c1200: new URL('../research/data/boats/c1200.json', import.meta.url),
  c1346: new URL('../research/data/boats/c1346.json', import.meta.url),
  '1500': new URL('../research/data/boats/1500.json', import.meta.url),
  c1600: new URL('../research/data/boats/c1600.json', import.meta.url),
  c1729: new URL('../research/data/boats/c1729.json', import.meta.url),
  '1846': new URL('../research/data/boats/1846.json', import.meta.url),
  c1863: new URL('../research/data/boats/c1863.json', import.meta.url),
  c1886: new URL('../research/data/boats/c1886.json', import.meta.url),
  '1913': new URL('../research/data/boats/1913.json', import.meta.url),
  '1997': new URL('../research/data/boats/1997.json', import.meta.url),
  today: new URL('../research/data/boats/today.json', import.meta.url),
}
export const boatEditionIds = Object.keys(urls)

/** @type {Map<string, Promise<any>>} */
const records = new Map()

/** The edition's boat record, fetched once; a failed fetch is tried again next time. @param {string} eraId */
export function loadBoatRecord(eraId) {
  if (!records.has(eraId)) {
    records.set(eraId, fetchAgain(urls[eraId]).then(response => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
      .catch(error => {
        records.delete(eraId)
        throw error
      }))
  }
  return records.get(eraId)
}
