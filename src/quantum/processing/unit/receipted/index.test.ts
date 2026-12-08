import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import assert from 'node:assert/strict'
import { hostReadingOf, test } from '../receipted.js'

/** hostReadingOf, against a host this test owns. A probe can get three kinds of answer, and each owes its own reading:
 * the unit answered, something else answered, nothing answered. Measured 2026-12-07: qpu.uuidna.com answered 404 at
 * /health and 200 at /, and the live tests reported it "unreachable — offline or down", which it was not. */
const DEADLINE = 2000
type Answer = { status: number; type: string; body: string }
const serving = async (answer: Answer, run: (host: string) => Promise<void>): Promise<void> => {
  const server = createServer((_req, res) => { res.writeHead(answer.status, { 'content-type': answer.type }); res.end(answer.body) })
  await new Promise<void>((ok) => { server.listen(0, '127.0.0.1', ok) })
  const { port } = server.address() as AddressInfo
  try { await run(`http://127.0.0.1:${port}`) } finally { await new Promise<void>((ok) => { server.close(() => { ok() }) }) }
}

test('hostReadingOf: a 200 of JSON at /health is the unit', async () => {
  await serving({ status: 200, type: 'application/json', body: '{"ok":true}' }, async (host) => {
    assert.deepEqual(await hostReadingOf(host, DEADLINE), { unit: true })
  })
})

test('hostReadingOf: a host that answers 404 at /health is up and is not the unit, and the reading carries the status', async () => {
  await serving({ status: 404, type: 'text/plain', body: 'not found' }, async (host) => {
    const reading = await hostReadingOf(host, DEADLINE)
    assert.equal(reading.unit, false)
    assert.ok(!reading.unit && reading.why.includes('answers'), `the host answered, and the reading says so: ${JSON.stringify(reading)}`)
    assert.ok(!reading.unit && reading.why.includes('404'), `the status it gave is kept: ${JSON.stringify(reading)}`)
    assert.ok(!reading.unit && !reading.why.includes('offline'), `an answering host is not called offline: ${JSON.stringify(reading)}`)
  })
})

test('hostReadingOf: a 200 of HTML at /health is a web page, not the unit', async () => {
  await serving({ status: 200, type: 'text/html', body: '<!doctype html><title>site</title>' }, async (host) => {
    const reading = await hostReadingOf(host, DEADLINE)
    assert.equal(reading.unit, false)
    assert.ok(!reading.unit && reading.why.includes('200') && reading.why.includes('text/html'), `status and type are kept: ${JSON.stringify(reading)}`)
  })
})

test('hostReadingOf: a host that does not answer is silent, and only then is it called offline or down', async () => {
  // port 1 on the loopback refuses at once: nothing listens there, so no deadline is spent
  const reading = await hostReadingOf('http://127.0.0.1:1', DEADLINE)
  assert.equal(reading.unit, false)
  assert.ok(!reading.unit && reading.why.includes('did not answer'), `nothing answered, and the reading says so: ${JSON.stringify(reading)}`)
  assert.ok(!reading.unit && reading.why.includes('offline or down'), `only a silent host is offline or down: ${JSON.stringify(reading)}`)
})
