// The atlas's pages at their plain addresses. A release's version is the hash of its
// manifest, which covers the pages themselves, so no page can hold its own version. These
// copies are written from the verified release instead: they link its files under
// /releases/<version>/ and the other pages at their plain addresses. serve.mjs writes them
// as it answers, and publish-aws.mjs stores them under pages/<version>/.
import { URL } from 'node:url'

const page = /^\/(?:it\/)?(?:(?:research|about|places|dates|notes)\/)?$|^\/(?:it\/)?(?:places|dates|notes)\/[a-z0-9-]+\/$/

/** The page a path names, with its slash, or undefined for a path that names none. @param {string} path */
export function documentPage(path) {
  const named = path.replace(/\/(?:index\.html)?$/, '') + '/'
  return page.test(named) ? named : undefined
}
// Files that search engines and link previews fetch at one lasting address. They answer there without a redirect, and
// expire within the hour because the next release can change them.
export const lasting = ['/robots.txt', '/sitemap.xml', '/social-card.jpg', '/favicon.png']
// Browsers and shared caches check for a new release on every visit.
export const pageCache = 'public, max-age=0, must-revalidate'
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
      return attribute + (documentPage(pathname) ?? (lasting.includes(pathname) ? pathname : release + pathname)) + rest
    })
}
