// certificate — WHO ANSWERED, AS THE CONNECTION SHOWED IT.
//
// No test here asks a network. The pure half is fed a certificate Node itself ships (tls.rootCertificates: public by
// nature, present on every host), and the watching half is fed the same message Node's fetch publishes when a request
// goes out on a socket, so the path under test is the path a real reading takes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, X509Certificate } from 'node:crypto'
import { AsyncResource } from 'node:async_hooks'
import { channel } from 'node:diagnostics_channel'
import { rootCertificates } from 'node:tls'
import { certificateOf, certificateRecordOf, certifiedBy, certifiedOf, fetchPublishesOf, type CertificateReading } from './certificate.js'
import { answered } from './apis/index.js'

const first = new X509Certificate(rootCertificates[0]!)
const second = new X509Certificate(rootCertificates[1]!)
const addressOf = (x: X509Certificate): string => createHash('sha256').update(x.raw).digest('hex')
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/

/** what Node's fetch publishes when a request's headers go out: the request, and the socket that carries it */
const carried = (origin: string, socket: object): void => channel('undici:client:sendHeaders').publish({ request: { origin }, socket })
const verified = (x: X509Certificate): object => ({ authorized: true, getPeerX509Certificate: () => x })
/** the same two messages apart, as fetch publishes them: the request when it is MADE, then the socket it goes OUT on */
const asked = (origin: string): object => { const request = { origin }; channel('undici:request:create').publish({ request }); return request }
const sent = (request: object, socket: object): void => channel('undici:client:sendHeaders').publish({ request, socket })
/** a context that belongs to no scope: fetch sends a queued request from the socket's own context, not the asker's */
const elsewhere = new AsyncResource('a-socket-of-the-pool')

test('a certificate is recorded by its own address — the SHA-256 of its DER — with its validity in ISO 8601', () => {
  const r = certificateRecordOf(first, 'https://reading.test')
  assert.equal(r.read, true)
  assert.equal(r.origin, 'https://reading.test')
  assert.equal(r.sha256, addressOf(first), 'the address anyone recomputes from the certificate itself')
  assert.match(r.notBefore, ISO)
  assert.match(r.notAfter, ISO)
  assert.ok(r.notBefore < r.notAfter, 'a validity runs forward')
  // the authority's own text, rewritten field by field: to the second it was written to, a padded day included
  const dated = certificateRecordOf({ serialNumber: '01', fingerprint256: 'AB:CD', validFrom: 'Nov  1 12:17:12 2026 GMT', validTo: 'May 18 13:17:12 2027 GMT' }, 'https://reading.test')
  assert.equal(dated.notBefore, '2026-11-01T12:17:12Z')
  assert.equal(dated.notAfter, '2027-05-18T13:17:12Z')
  assert.equal(dated.sha256, 'abcd')
  assert.equal(certificateRecordOf({ serialNumber: '01', fingerprint256: 'AB', validFrom: 'in another form', validTo: '' }, 'https://reading.test').notBefore, 'in another form',
    'a form this does not know stands as the authority wrote it: never a guessed date')
  assert.equal(r.serial, first.serialNumber)
  assert.equal(r.subject.includes('\n'), false, 'one line: a record is read in a receipt, not in a terminal')
  assert.equal(r.issuer.includes('\n'), false)
  assert.ok(r.subject.length > 0 && r.issuer.length > 0)
})

test('the certificate of the connection that carried a request is the certificate of its origin', () => {
  carried('https://carried.test', verified(first))
  const r = certificateOf('https://carried.test/v1/works?rows=0')
  assert.equal(r.read, true)
  assert.equal(r.read && r.sha256, addressOf(first))
  assert.equal(r.read && r.origin, 'https://carried.test')
})

test('the latest connection speaks for the origin — a host that rotated is read under what it serves now', () => {
  carried('https://rotated.test', verified(first))
  carried('https://rotated.test', verified(second))
  const r = certificateOf('https://rotated.test/')
  assert.equal(r.read && r.sha256, addressOf(second))
})

test('a certificate that did not verify is never recorded as the host\u2019s', () => {
  carried('https://unverified.test', verified(first))
  carried('https://unverified.test', { authorized: false, authorizationError: 'SELF_SIGNED_CERT_IN_CHAIN', getPeerX509Certificate: () => second })
  const r = certificateOf('https://unverified.test/x')
  assert.equal(r.read, false, 'the verified certificate of an earlier connection does not vouch for this one')
  assert.match(r.read ? '' : r.why, /SELF_SIGNED_CERT_IN_CHAIN/, 'the refusal is the one the handshake gave')
})

test('a reading with no certificate says why — plain http, an origin never asked, a string that is no URL', () => {
  const whys = ['http://plain.test/x', 'https://never-asked.test/x', 'not a url'].map((u) => certificateOf(u))
  for (const r of whys) {
    assert.equal(r.read, false)
    assert.ok(!r.read && r.why.length > 12, 'a missing certificate is a named state, never an absent field')
  }
  assert.match(whys[0]!.read ? '' : whys[0]!.why, /http:/)
  assert.match(whys[1]!.read ? '' : whys[1]!.why, /never-asked\.test/)
  // a socket with no TLS under it (plain http) records nothing for its origin
  carried('http://plain.test', { remoteAddress: '192.0.2.1' })
  assert.equal(certificateOf('http://plain.test/x').read, false)
})

test('a receipt folds the certificates its answer was read under, and an unread one adds nothing', () => {
  const answer = { url: 'https://carried.test/v1', status: 200, excerpt: 'body' }
  const under = (x: X509Certificate): CertificateReading => certificateRecordOf(x, 'https://carried.test')
  assert.deepEqual(certifiedOf(answer, [under(first)]), { answer, certificates: [addressOf(first)] })
  assert.notDeepEqual(certifiedOf(answer, [under(first)]), certifiedOf(answer, [under(second)]),
    'the same bytes under another certificate are another reading')
  assert.deepEqual(certifiedOf(answer, [under(second), under(first), under(second)]), certifiedOf(answer, [under(first), under(second)]),
    'the order the network answered in, and a host asked twice, do not move the fold')
  assert.equal(certifiedOf(answer, [{ read: false, why: 'this runtime shows none' }]), answer,
    'a receipt minted where no certificate shows is the receipt it always was')
  assert.equal(certifiedOf('a reading that is plain text', []), 'a reading that is plain text')
})

test('a scope holds the certificate of every connection that carried ITS requests, and no other scope\u2019s', async () => {
  const [a, b] = await Promise.all([
    certifiedBy(async () => {
      const request = asked('https://scope-a.test')
      await null
      // sent from a context that is not the asker's: the request, not the moment, says whose it is
      elsewhere.runInAsyncScope(() => sent(request, verified(first)))
      return 'a'
    }),
    certifiedBy(async () => {
      const request = asked('https://scope-b.test')
      const plain = asked('http://scope-b-plain.test')
      await null
      elsewhere.runInAsyncScope(() => { sent(plain, { remoteAddress: '192.0.2.1' }); sent(request, verified(second)) })
      return 'b'
    }),
  ])
  assert.equal(a.value, 'a')
  assert.deepEqual(a.certificates.map((c) => c.read && [c.origin, c.sha256]), [['https://scope-a.test', addressOf(first)]])
  assert.equal(b.value, 'b')
  // the reason is compared whole: a reason that merely CONTAINS the origin would also pass for another host's
  assert.deepEqual(b.certificates.map((c) => (c.read ? c.origin : c.why)),
    ['http://scope-b-plain.test is not asked over TLS, so no certificate is presented', 'https://scope-b.test'],
    'in the order of their origins, never the network\u2019s: plain http is named as carrying none')
  const quiet = await certifiedBy(async () => 'asked nobody')
  assert.deepEqual(quiet.certificates, [], 'a scope that asked nobody holds nothing')
  // asked outside any scope: seen for its origin, attributed to no scope
  sent(asked('https://unscoped.test'), verified(first))
  assert.equal(certificateOf('https://unscoped.test/').read, true)
})

test('a scope inside a scope hands what it saw to the one around it', async () => {
  const outer = await certifiedBy(async () => {
    const inner = await certifiedBy(async () => { sent(asked('https://inner.test'), verified(first)); return 1 })
    sent(asked('https://outer.test'), verified(second))
    return inner.certificates.length
  })
  assert.equal(outer.value, 1)
  assert.deepEqual(outer.certificates.map((c) => c.read && c.origin), ['https://inner.test', 'https://outer.test'])
})

test('an answer carries its certificate beside its address, and the address stays the body\u2019s alone', () => {
  const bare = answered('carried.test', 'https://carried.test/x', 200, 'body')
  assert.equal(bare.certificate.read, false)
  const under = answered('carried.test', 'https://carried.test/x', 200, 'body', certificateOf('https://carried.test/x'))
  assert.equal(under.certificate.read && under.certificate.sha256, addressOf(first))
  assert.equal(under.address, bare.address, 'who answered does not move what was answered')
})

test('the watch runs only where fetch publishes its requests — elsewhere a quiet channel is not read as nobody asked', () => {
  assert.equal(fetchPublishesOf({ undici: '8.12.4' }), true, 'Node: its fetch is undici, and says so')
  assert.equal(fetchPublishesOf({ node: '22.0.0' }), false, 'a runtime that ships Node\u2019s modules beside a fetch of its own')
  assert.equal(fetchPublishesOf(undefined), false, 'no process at all')
  assert.equal(fetchPublishesOf(process.versions), true, 'this host, where the tests above heard the channel')
})
