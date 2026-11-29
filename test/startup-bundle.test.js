import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'

test('the startup script leaves the inspector, Three.js and MapLibre to later chunks', async () => {
  const [{ output }] = [await build({ logLevel: 'silent', build: { write: false } })].flat()
  const chunks = new Map(output.filter(item => item.type === 'chunk').map(chunk => [chunk.fileName, chunk]))
  const pages = output.filter(item => item.type === 'asset' && item.fileName.endsWith('index.html'))
  const scripts = pages.map(page => String(page.source).match(/<script type="module"[^>]*src="(?:\.\.?\/)+(assets\/[^"]+\.js)"/)[1])
  assert.equal(pages.length, 2)
  assert.equal(new Set(scripts).size, 1, 'both languages share one startup script')

  const chunkOf = module => [...chunks.values()].find(chunk => chunk.moduleIds.some(id => id.endsWith(module)))
  const modulesLoadedWith = (...files) => {
    const loaded = new Set(files)
    for (const file of loaded) for (const imported of chunks.get(file).imports) loaded.add(imported)
    return [...loaded].flatMap(file => chunks.get(file).moduleIds)
  }
  const entry = chunks.get(scripts[0])
  const modules = modulesLoadedWith(entry.fileName)
  for (const excluded of [/\/node_modules\/three\//, /\/node_modules\/maplibre-gl\//, /\/src\/review-reader\.js$/, /\/src\/evidence-cards\//, /\/src\/city-evidence\.js$/,
    /\/data\/giudecca-1997\.json$/])
    assert.ok(!modules.some(id => excluded.test(id)), String(excluded))

  const inspector = chunkOf('/src/review-reader.js')
  assert.ok(entry.dynamicImports.includes(inspector.fileName), 'the inspector loads with import()')
  assert.ok(entry.code.length < 1_000_000, `startup script is ${entry.code.length} bytes`)

  // The opening 421 view loads the map, the early style and the early reader, but not Three.js.
  const opening = modulesLoadedWith(...['/src/geography.js', '/src/early-style.js', '/src/early-reader.js'].map(module => chunkOf(module).fileName))
  assert.ok(!opening.some(id => /\/node_modules\/three\//.test(id)), 'Three.js loads only with a 3D scene')
})
