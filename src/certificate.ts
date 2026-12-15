// @non-harmonic: this module LISTENS AT THE NETWORK BOUNDARY. A certificate is what a host presented on a connection —
// a reading of the outside world, with a validity the host's authority wrote — so nothing here is a computation of this
// tree's. What leaves it is exact: the certificate's own address, which anyone recomputes from the certificate.
// certificate — WHO ANSWERED, AS THE CONNECTION SHOWED IT.
//
// The captain, 2026-12-08: "to catch the grants all needs to be done via public apis with public certificates in the
// receipts". Measured that day: 58 source files call `fetch`, and no reading recorded who answered beyond the name in
// its URL. The name is what was ASKED. The certificate is what the answering host PROVED it holds, under a public
// authority, and it is public twice over: the host hands it to every caller, and every certificate a public authority
// issues is entered in the Certificate Transparency logs, where it is named by the SHA-256 of its DER.
//
// WHICH CERTIFICATE: the one presented on the connection that carried the request — not a second handshake made
// beside it, which another machine of the same host could answer with another certificate.
//
// HOW IT IS READ: Node's fetch publishes every request, with the socket that carries it, on node:diagnostics_channel
// (`undici:client:sendHeaders`; measured on Node 26.13 against api.apis.guru and api.crossref.org, a reused connection
// included). ONE subscription therefore sees every fetch of the process: no reader is rewritten to be seen, no second
// connection is opened, and a reader that wants the certificate asks `certificateOf(url)` after its answer arrived.
//
// A DOOR THAT ASKS SEVERAL HOSTS wraps its reading in `certifiedBy`: fetch also publishes each request when it is MADE,
// in the asker's own async context, so the request itself says whose it is, and the scope holds the certificate of
// every connection that carried one of ITS requests — exact under concurrent calls, on a connection another call
// opened, and across each hop of a redirect (measured the same day, doi.org to nature.com: every hop attributed).
//
// WHAT IS RECORDED: the address (SHA-256 of the DER, lowercase hex — the name the public logs know it by), the subject,
// the issuer, the serial and the validity in ISO 8601. The DER itself is not carried: the address resolves to it in
// the public logs and at the host, and a reading stays the size of its answer.
//
// AN UNVERIFIED CERTIFICATE IS NEVER RECORDED AS THE HOST'S. A socket whose chain did not verify against the trusted
// roots (a run with verification switched off, an intercepting proxy) gives a reading that says so, with the
// handshake's own refusal. And the latest connection speaks for the origin: an earlier verified certificate does not
// vouch for a later connection that failed to verify.
//
// WHERE IT IS NOT READ: the edge. A Worker's fetch shows its caller no peer certificate, so a reading made there
// carries `read: false` and its reason. That is the third state, named — a receipt minted there is the receipt it
// always was (`certifiedOf` adds nothing for it), and the same reading made from Node carries the certificate.
//
// THE LIMIT, STATED: a certificate in a receipt says who THE READER saw answer. It is the reader's statement and no
// proof to a third party that these bytes travelled under it. What it adds is an identity anyone checks: the address
// resolves in the public logs to the certificate, its names and the authority that signed it.
import { nodeBuiltin } from './boundary.js'

/** What a public host presented, as recorded: `sha256` is the certificate's own address, the SHA-256 of its DER. */
export type PublicCertificate = {
  read: true
  /** the origin the request went to, scheme and port included */
  origin: string
  subject: string
  issuer: string
  serial: string
  /** the validity the authority wrote, in ISO 8601 */
  notBefore: string
  notAfter: string
  sha256: string
}
/** A certificate read, or the reason none was: the third state is named, never an absent field. */
export type CertificateReading = PublicCertificate | { read: false; why: string }

/** the part of Node's X509Certificate a record is made from */
type X509 = { subject?: string; issuer?: string; serialNumber: string; validFrom: string; validTo: string; fingerprint256: string }
/** the part of a socket the watch reads; a socket with no TLS under it has no `getPeerX509Certificate` */
type Carrier = { authorized?: boolean; authorizationError?: unknown; getPeerX509Certificate?: () => X509 | undefined }

const oneLine = (name: string | undefined): string => (name ?? '').split('\n').filter((part) => part.length > 0).join(', ')
// THE VALIDITY IS REWRITTEN, NOT RECKONED: the authority's text ("Nov  1 12:17:12 2026 GMT") holds every field of
// ISO 8601, so it is rearranged field by field, to the second it was written to, and no clock or calendar is asked.
// A form this does not know stands as the authority wrote it: never a guessed date.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const iso = (text: string): string => {
  const at = /^([A-Z][a-z]{2}) +(\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4}) GMT$/.exec(text.trim())
  const month = at ? MONTHS.indexOf(at[1]!) + 1 : 0
  return at && month > 0 ? `${at[6]}-${String(month).padStart(2, '0')}-${at[2]!.padStart(2, '0')}T${at[3]}:${at[4]}:${at[5]}Z` : text
}

/** certificateRecordOf(x509, origin) → the record of one certificate. Pure: the same certificate gives the same record. */
export const certificateRecordOf = (x: X509, origin: string): PublicCertificate => ({
  read: true,
  origin,
  subject: oneLine(x.subject),
  issuer: oneLine(x.issuer),
  serial: x.serialNumber,
  notBefore: iso(x.validFrom),
  notAfter: iso(x.validTo),
  sha256: x.fingerprint256.replace(/:/g, '').toLowerCase(),
})

const plainOf = (origin: string): CertificateReading => ({ read: false, why: `${origin} is not asked over TLS, so no certificate is presented` })

/** the latest reading per origin, and each socket's own reading so a kept-alive connection is read once */
const BY_ORIGIN = new Map<string, CertificateReading>()
const BY_SOCKET = new WeakMap<object, CertificateReading>()

const carriedOf = (socket: Carrier, origin: string): CertificateReading | undefined => {
  // plain http: no TLS under this socket, so there is nothing to record for its origin
  if (typeof socket.getPeerX509Certificate !== 'function') return undefined
  if (socket.authorized !== true)
    return { read: false, why: `the certificate ${origin} presented did not verify (${String(socket.authorizationError ?? 'not authorized')}), so it is not recorded as the host's` }
  const x = socket.getPeerX509Certificate()
  return x ? certificateRecordOf(x, origin) : { read: false, why: `${origin} presented no certificate on the connection that carried the request` }
}

type Scope = Map<string, CertificateReading>
type Channels = { subscribe: (name: string, onMessage: (message: unknown) => void) => void }
type Scopes = { AsyncLocalStorage: new <T>() => { run<R>(store: T, fn: () => R): R; getStore(): T | undefined } }
/**
 * fetchPublishesOf(versions) → whether this runtime's fetch publishes its requests on the channel. Node's fetch IS
 * undici and says so in process.versions. Another runtime may ship the channel module and publish nothing on it (the
 * edge under a Node compatibility flag): a watch that heard nothing there would read as "nobody was asked", which is
 * a different fact from "nothing was shown". So the watch runs only where the publisher is, and elsewhere a reading
 * says the runtime shows none.
 */
export const fetchPublishesOf = (versions: Readonly<Record<string, string | undefined>> | undefined): boolean => typeof versions?.undici === 'string'
const publishes = fetchPublishesOf((globalThis as { process?: { versions?: Record<string, string | undefined> } }).process?.versions)
const channels = publishes ? nodeBuiltin<Channels>('node:diagnostics_channel') : undefined
const scopes = publishes ? nodeBuiltin<Scopes>('node:async_hooks') : undefined
/** the scope a request was MADE in: fetch may send it later from a socket's context, so the request carries its asker */
const SCOPE = channels && scopes ? new scopes.AsyncLocalStorage<Scope>() : undefined
const SCOPE_OF = new WeakMap<object, Scope>()

// THE WATCH NEVER BREAKS A READING: a subscriber that throws is rethrown by Node on the next tick as an uncaught
// exception, so everything it does is caught and a message it does not understand is left alone.
channels?.subscribe('undici:request:create', (message) => {
  try {
    const request = (message as { request?: object }).request
    const scope = SCOPE?.getStore()
    if (request && scope) SCOPE_OF.set(request, scope)
  } catch { /* a message of another shape: not a request */ }
})
channels?.subscribe('undici:client:sendHeaders', (message) => {
  try {
    const { request, socket } = message as { request?: { origin?: unknown }; socket?: Carrier }
    if (!request || !socket || request.origin === undefined) return
    const origin = new URL(String(request.origin)).origin
    const scope = SCOPE_OF.get(request)
    const reading = BY_SOCKET.get(socket) ?? carriedOf(socket, origin)
    if (reading === undefined) { scope?.set(origin, plainOf(origin)); return }
    BY_SOCKET.set(socket, reading)
    BY_ORIGIN.set(origin, reading)
    scope?.set(origin, reading)
  } catch { /* a message of another shape: not a reading */ }
})

/**
 * certificateOf(url) → the certificate of the connection that last carried a request of this process to the URL's
 * origin, or why there is none. Ask it AFTER the answer arrived, with the URL that answered (a redirect answers from
 * its own origin).
 */
export const certificateOf = (url: string): CertificateReading => {
  let at: URL
  try { at = new URL(url) } catch { return { read: false, why: `no certificate: ${JSON.stringify(url.slice(0, 80))} is not a URL` } }
  if (at.protocol !== 'https:') return plainOf(`${at.protocol}//${at.host}`)
  return BY_ORIGIN.get(at.origin) ?? {
    read: false,
    why: channels
      ? `no request of this process to ${at.origin} was seen going out on a connection`
      : `this runtime shows its caller no peer certificate, so ${at.origin} is read without one`,
  }
}

/**
 * certifiedBy(run) → the value of `run`, and the certificate of every connection that carried a request made inside
 * it, one per origin, in the order of the origins (the network's own order is not a fact of the reading). An origin
 * asked over plain http is named as carrying none. A scope inside a scope hands what it saw to the one around it.
 */
export const certifiedBy = async <T>(run: () => Promise<T>): Promise<{ value: T; certificates: CertificateReading[] }> => {
  if (!SCOPE) return { value: await run(), certificates: [{ read: false, why: 'this runtime shows its caller no peer certificate, so this reading is made without one' }] }
  const around = SCOPE.getStore()
  const seen: Scope = new Map()
  const value = await SCOPE.run(seen, run)
  const origins = [...seen.keys()].sort()
  for (const origin of origins) around?.set(origin, seen.get(origin)!)
  return { value, certificates: origins.map((origin) => seen.get(origin)!) }
}

/**
 * certifiedOf(answer, certificates) → what a receipt folds for an answer read under certificates: the answer, and the
 * addresses of the certificates that were read, each once and in their own order. Unread certificates add NOTHING, so
 * a receipt minted where no certificate shows is the receipt it always was, and the same bytes under another
 * certificate are another reading.
 */
export const certifiedOf = (answer: unknown, certificates: readonly CertificateReading[]): unknown => {
  const read = [...new Set(certificates.flatMap((certificate) => (certificate.read ? [certificate.sha256] : [])))].sort()
  return read.length > 0 ? { answer, certificates: read } : answer
}
