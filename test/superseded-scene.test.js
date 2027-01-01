import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { attachBoats } from '../src/boats.js'
import { attachPeople } from '../src/people.js'

const origin = maplibregl.MercatorCoordinate.fromLngLat([12.3357, 45.438])

for (const [name, attach] of Object.entries({ people: attachPeople, boats: attachBoats })) {
  test(`a scene replaced while its ${name} download closes that download without an error`, async t => {
    const server = createServer((_request, response) => response.writeHead(200).write('{'))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = /** @type {import('node:net').AddressInfo} */ (server.address())
    const read = globalThis.fetch
    globalThis.fetch = (path, options) => path instanceof URL
      ? Promise.resolve(new Response('{}')) : read(`http://127.0.0.1:${address.port}${path}`, options)
    const errors = []
    const report = console.error
    console.error = (...args) => errors.push(args)
    t.after(() => {
      globalThis.fetch = read
      console.error = report
      server.closeAllConnections()
      server.close()
    })

    const requested = once(server, 'request')
    const detach = attach(/** @type {any} */ ({}), new Scene(), '1846', origin, origin.meterInMercatorCoordinateUnits())
    const [, response] = await requested
    const closed = once(response, 'close', { signal: AbortSignal.timeout(5000) })
    detach()
    await closed
    await new Promise(resolve => setTimeout(resolve))
    assert.equal(response.writableFinished, false)
    assert.deepEqual(errors, [])
  })
}
