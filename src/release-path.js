// The release this page came from, '/releases/<manifest-version>', or '' in development.
// A page at its plain address names it in data-release, which the release scripts fill in
// (scripts/release/pages.mjs). A pinned page has it in its own address.
const pinned = () => globalThis.location?.pathname?.match(/^\/releases\/[a-f0-9]{64}(?=\/)/)?.[0] || ''
const served = () => globalThis.document?.documentElement?.dataset?.release || ''
// The large data folders that such a page loads from addresses named by their contents, which later releases
// share for as long as a folder stays the same, so that a returning visitor's browser still holds them.
const folders = () => JSON.parse(globalThis.document?.documentElement?.dataset?.folders || '{}')

/** The address of one of the release's files, so a running page never mixes two releases. */
export function releasePath(path) {
  const folder = folders()[path.split('/')[1]]
  return (folder ? '/releases/' + folder : served() || pinned()) + path
}

/** The address of a page such as '/it/': plain from a plain address, pinned from a pinned one. */
export function pagePath(path) {
  return pinned() + path
}

/** The prefix of links to other pages where `root` leads to the release's files. */
export function pageRoot(root) {
  return served() ? '' : root
}
