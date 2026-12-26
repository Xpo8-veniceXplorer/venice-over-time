// The atlas's pages at their plain addresses. A release's version is the hash of its
// manifest, which covers the pages themselves, so no page can hold its own version. These
// copies are written from the verified release instead: they link its files under
// /releases/<version>/ and the other pages at their plain addresses. serve.mjs writes them
// as it answers, and publish-aws.mjs stores them under pages/<version>/.
import { URL } from 'node:url'

export const documents = new Map(['/', '/it/', '/research/', '/it/research/', '/about/', '/it/about/'].flatMap(page =>
  [...new Set([page, page.slice(0, -1) || '/', page + 'index.html'])].map(path => [path, page])))
export const pages = [...new Set(documents.values())]
// Browsers check for a new release on every visit. CloudFront keeps each version's copy.
export const pageCache = 'public, max-age=0, s-maxage=31536000, must-revalidate'
const placeholder = 'data-release=""'

/**
 * The page as its plain address serves it, or undefined for a release from before plain
 * addresses, whose code finds its files only from a pinned address.
 * @param {string} html @param {string} version @param {string} page
 */
export function publicPage(html, version, page) {
  if (!html.includes(placeholder)) return undefined
  const release = '/releases/' + version
  return html
    .replace(placeholder, `data-release="${release}"`)
    .replace(/(\sdata-root=")[^"]*"/g, `$1${release}"`)
    .replace(/(\s(?:href|src|srcset)=")([^"?#]+)([^"]*")/g, (match, attribute, path, rest) => {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return match
      const { pathname } = new URL(path, 'http://atlas' + page)
      return attribute + (documents.get(pathname) ?? release + pathname) + rest
    })
}
