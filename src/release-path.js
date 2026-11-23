// Staging pins each document to the manifest in its URL.
export function releasePath(path) {
  const release = globalThis.location?.pathname.match(/^\/releases\/[a-f0-9]{64}(?=\/)/)?.[0] || ''
  return release + path
}
