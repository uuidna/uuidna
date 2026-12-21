// pqc/cnsa — envelope v5 on the CNSA 2.0 suite: ML-KEM-1024 alone for the key (FIPS 203), AES-256-GCM for the body
// (FIPS 197, SP 800-38D), HKDF-SHA384 for the derivation (RFC 5869 over FIPS 180-4's SHA-384), and an optional
// ML-DSA-87 signature over the envelope's SHA-384 digest (FIPS 204). The v4 hybrid envelope (pqc/envelope) stays
// readable; v5 is what a CNSA 2.0 profile seals with.
//
// The GCM nonce is synthetic: HKDF-SHA384 over the shared secret, the context transcript and SHA-384 of the
// plaintext. A sealer that reuses one secret and one context for two different texts therefore gets two different
// nonces, so the GCM key never meets one nonce twice over two texts; the same text twice gives the same envelope,
// which is what makes a sealed record recomputable.
import { aes256GcmEncrypt, aes256GcmDecrypt, AES_256_KEY_BYTES, GCM_NONCE_BYTES } from '../aesgcm/index.js'
import { hkdfSha384 } from '../../hkdf.js'
import { sha384, hex } from '../../sha512.js'
import { merkleFold, toUuid } from '../../address.js'
import { CNSA_SUITE_ID, suiteById } from '../../crypt-suites.js'
import { canonicalHybridContext, type HybridContext } from '../hybrid/index.js'
import { kem1024Encapsulate, kem1024Decapsulate } from '../mlkem/index.js'
import { dsa87Sign, dsa87Verify } from '../mldsa/index.js'

const enc = new TextEncoder()
const dec = new TextDecoder()
const b64 = (u: Uint8Array): string => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]!); return btoa(s) }
const ub64 = (s: string): Uint8Array => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u }
const unhex = (h: string): Uint8Array => { const u = new Uint8Array(h.length >>> 1); for (let i = 0; i < u.length; i++) u[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16); return u }
const cat = (...a: Uint8Array[]): Uint8Array => {
  const t = new Uint8Array(a.reduce((s, x) => s + x.length, 0))
  let o = 0
  for (const x of a) { t.set(x, o); o += x.length }
  return t
}

/** ML-KEM's shared secret is 32 bytes at every parameter set (FIPS 203 §7) */
const SHARED_SECRET_BYTES = 32

/** the v5 context is the v4 handshake context, sealed under the CNSA suite */
export type CnsaContext = HybridContext

export interface CnsaKemFields {
  algorithm: 'ML-KEM-1024'
  keyId: string
  ciphertext: string
}

export interface CnsaSignature {
  algorithm: 'ML-DSA-87'
  keyId: string
  value: string
}

export interface CnsaEnvelope {
  v: 5
  suite: string
  kem: CnsaKemFields
  context: CnsaContext
  aad: string
  nonce: string
  ct: string
  tag: string
  /** SHA-384, hex, over every field above: the bytes an ML-DSA-87 signature covers */
  digest: string
  address: string
  signature?: CnsaSignature
}

export interface CnsaSigner {
  secretKey: Uint8Array
  keyId: string
}

export interface CnsaSealInput {
  plaintext: string
  sharedSecret: Uint8Array
  kemCiphertext: Uint8Array
  context: CnsaContext
  senderKeyId: string
  recipientKeyId: string
  signer?: CnsaSigner
}

export interface CnsaSealAutoInput {
  plaintext: string
  recipientKemPublicKey: Uint8Array
  context: CnsaContext
  senderKeyId: string
  recipientKeyId: string
  signer?: CnsaSigner
}

export interface CnsaOpenOptions {
  /** when given, the envelope must carry an ML-DSA-87 signature that verifies under this key */
  signerPublicKey?: Uint8Array
}

export interface CnsaRecipientKeys extends CnsaOpenOptions {
  kemSecretKey: Uint8Array
}

export interface CnsaSubkeys {
  encryption: Uint8Array
  salt: Uint8Array
  contextHash: string
}

const requireCnsaContext = (ctx: CnsaContext): void => {
  if (ctx.suiteId !== CNSA_SUITE_ID)
    throw new Error(`pqc: the context names suite ${ctx.suiteId}; a v5 envelope seals under ${CNSA_SUITE_ID}`)
}

/** cnsaDerive(secret, ctx) → the AES-256 key, bound to the context transcript by an HKDF-SHA384 salt. */
export function cnsaDerive(secret: Uint8Array, ctx: CnsaContext): CnsaSubkeys {
  requireCnsaContext(ctx)
  if (secret.length !== SHARED_SECRET_BYTES)
    throw new Error(`pqc: the ML-KEM-1024 shared secret is ${secret.length} bytes; FIPS 203 gives ${SHARED_SECRET_BYTES}`)
  const transcript = canonicalHybridContext(ctx)
  const salt = sha384(enc.encode('uuidna-cnsa-salt-v5|' + transcript))
  return {
    encryption: hkdfSha384(secret, salt, 'uuidna-cnsa-encryption-v5', AES_256_KEY_BYTES),
    salt,
    contextHash: toUuid('cnsa-ctx|' + transcript),
  }
}

/** the synthetic nonce: HKDF-SHA384(secret, salt, label ‖ SHA-384(plaintext)), 96 bits */
const syntheticNonce = (secret: Uint8Array, salt: Uint8Array, pt: Uint8Array): Uint8Array =>
  hkdfSha384(secret, salt, cat(enc.encode('uuidna-cnsa-nonce-v5|'), sha384(pt)), GCM_NONCE_BYTES)

type Body = Omit<CnsaEnvelope, 'v' | 'digest' | 'address' | 'signature'>

/** every field, length-prefixed so no field's bytes can pass for its neighbour's */
const fieldsOf = (b: Body): string[] =>
  [b.suite, b.aad, b.nonce, b.ct, b.tag, b.kem.algorithm, b.kem.keyId, b.kem.ciphertext]

const digestOf = (b: Body): string =>
  hex(sha384(enc.encode('uuidna-cnsa-v5|' + fieldsOf(b).map((f) => `${f.length}:${f}`).join('|'))))

const addressOf = (b: Body): string => merkleFold(fieldsOf(b).map(toUuid))

/** sealCnsa(input) → v5 envelope from a caller-supplied ML-KEM-1024 shared secret and ciphertext; deterministic. */
export function sealCnsa(input: CnsaSealInput): CnsaEnvelope {
  requireCnsaContext(input.context)
  const ctx: CnsaContext = { ...input.context, senderKeyId: input.senderKeyId, recipientKeyId: input.recipientKeyId }
  const { encryption, salt } = cnsaDerive(input.sharedSecret, ctx)
  const aad = canonicalHybridContext(ctx)
  const pt = enc.encode(input.plaintext)
  const nonce = syntheticNonce(input.sharedSecret, salt, pt)
  const { ct, tag } = aes256GcmEncrypt(encryption, nonce, pt, enc.encode(aad))
  const body: Body = {
    suite: CNSA_SUITE_ID,
    kem: { algorithm: 'ML-KEM-1024', keyId: ctx.recipientKeyId, ciphertext: b64(input.kemCiphertext) },
    context: ctx,
    aad,
    nonce: b64(nonce),
    ct: b64(ct),
    tag: b64(tag),
  }
  const digest = digestOf(body)
  const env: CnsaEnvelope = { v: 5, ...body, digest, address: addressOf(body) }
  if (!input.signer) return env
  // FIPS 204's deterministic variant, so a signed envelope recomputes from its inputs as an unsigned one does
  const value = dsa87Sign(unhex(digest), input.signer.secretKey, { extraEntropy: false })
  return { ...env, signature: { algorithm: 'ML-DSA-87', keyId: input.signer.keyId, value: b64(value) } }
}

/** sealCnsaAuto(input) → v5 envelope; encapsulates to the recipient's ML-KEM-1024 public key. */
export function sealCnsaAuto(input: CnsaSealAutoInput): CnsaEnvelope {
  const suite = suiteById(CNSA_SUITE_ID)
  if (!suite?.asymmetric?.kem.present || suite.asymmetric.kem.id !== 'ML-KEM-1024')
    throw new Error('pqc: a v5 seal requires the ML-KEM-1024 instrument')
  const kem = kem1024Encapsulate(input.recipientKemPublicKey)
  return sealCnsa({ ...input, sharedSecret: kem.sharedSecret, kemCiphertext: kem.cipherText })
}

/**
 * openCnsa(env, secret, opts?) → plaintext. Refuses, in order: another version, another suite, an AAD that is not the
 * context's transcript, a digest or address that does not recompute, a required signature that is missing or does not
 * verify; then AES-256-GCM refuses a tag that does not authenticate.
 */
export function openCnsa(env: CnsaEnvelope, secret: Uint8Array, opts: CnsaOpenOptions = {}): string {
  if (env.v !== 5) throw new Error('pqc: not a v5 CNSA envelope')
  if (env.suite !== CNSA_SUITE_ID) throw new Error(`pqc: refusing suite ${env.suite}`)
  if (env.kem.algorithm !== 'ML-KEM-1024') throw new Error(`pqc: refusing KEM ${env.kem.algorithm as string}`)
  requireCnsaContext(env.context)
  if (env.aad !== canonicalHybridContext(env.context))
    throw new Error('pqc: the v5 envelope\'s AAD is not its context\'s transcript')
  if (env.digest !== digestOf(env)) throw new Error('pqc: CNSA envelope digest does not recompute')
  if (env.address !== addressOf(env)) throw new Error('pqc: CNSA envelope address does not recompute')
  if (opts.signerPublicKey) {
    if (!env.signature) throw new Error('pqc: no ML-DSA-87 signature on an envelope whose signer is required')
    if (env.signature.algorithm !== 'ML-DSA-87') throw new Error(`pqc: refusing signature ${env.signature.algorithm as string}`)
    if (!dsa87Verify(ub64(env.signature.value), unhex(env.digest), opts.signerPublicKey))
      throw new Error('pqc: the ML-DSA-87 signature does not verify over the digest')
  }
  const { encryption } = cnsaDerive(secret, env.context)
  return dec.decode(aes256GcmDecrypt(encryption, ub64(env.nonce), ub64(env.ct), ub64(env.tag), enc.encode(env.aad)))
}

/** openCnsaAuto(env, keys) → plaintext; decapsulates the ML-KEM-1024 ciphertext from the wire fields. */
export function openCnsaAuto(env: CnsaEnvelope, keys: CnsaRecipientKeys): string {
  const secret = kem1024Decapsulate(ub64(env.kem.ciphertext), keys.kemSecretKey)
  return openCnsa(env, secret, keys.signerPublicKey ? { signerPublicKey: keys.signerPublicKey } : {})
}
