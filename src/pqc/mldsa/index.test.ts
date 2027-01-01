// ML-DSA-87 for the edge's trial signature. worker.js is outside the TS graph (quantum/os/harness/worker.test.ts says
// why), so the signing recipe is EXECUTED here from the same module the Worker imports, and the Worker's wiring of it is
// read as text: the test proves the signature is real, deterministic, public-key verifiable and tamper-evident, and that
// the Worker signs with exactly this recipe, never that the edge serves it.
//
// THE SEALED THEOREMS THIS SIGNATURE CITES — every one qpu's doors name for CNSA 2.0 / ML-DSA-87 (textbook search and
// theorem reads, 2026-12-21); the kernel accepted each but the Mathlib-backed one is marked:
//   Nist.cnsa2_is_approved_decide             ML-DSA-87 is CNSA 2.0 approved; RSA-2048, ML-KEM-768 and SHA-256 are not
//   Nist.cnsa3_patches_all_cnsa2_spec_hazards (internal post-CNSA-2.0 draft proposal, NOT an NSA standard — NSA publishes only CNSA 1.0 and CNSA 2.0; applies to all Nist.cnsa3_* entries) every recorded CNSA 2.0 specification hazard has a draft patch
//   Nist.cnsa3_grover_256_restored            the Grover floor is half the key bits, twice the AES-256 Grover bits
//   textbook_ml_dsa_fips_204                  FIPS 204 sizes: key plus signature 3732 < 5261 < 7219 bytes (Mathlib-backed:
//                                             meaning only; the sum for -87 is asserted below from the code's own sizes)
//   textbook_pqc_standards_three              FIPS 203, 204 and 205, the three NIST post-quantum standards
//   textbook_qfs_checksum_property            sha256 sits below the CNSA_CORE digest floor and sha512 above it
//   textbook_grover_search                    Grover's quadratic speedup: the reason a 256-bit symmetric floor is 128 bits
// This is every CNSA theorem the doors surface by name and search; no door lists the ledger's CNSA theorems whole (#2450).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../../boundary.js'
import { dsa87Keygen, dsa87Sign, dsa87Verify } from './index.js'

const enc = new TextEncoder()
const CONTEXT = enc.encode('uuidna.com/trials')
const SEED = Uint8Array.from({ length: 32 }, (_, i) => i)
const message = enc.encode('a statement|VERIFIED|a-receipt')

test('ML-DSA-87 signs deterministically and anyone verifies with the public key alone', () => {
  const { publicKey, secretKey } = dsa87Keygen(SEED)
  assert.equal(publicKey.length, 2592, 'FIPS 204 ML-DSA-87 public key bytes')
  const a = dsa87Sign(message, secretKey, { context: CONTEXT, extraEntropy: false })
  const b = dsa87Sign(message, secretKey, { context: CONTEXT, extraEntropy: false })
  assert.equal(a.length, 4627, 'FIPS 204 ML-DSA-87 signature bytes')
  assert.equal(publicKey.length + a.length, 7219, 'textbook_ml_dsa_fips_204: key plus signature for ML-DSA-87')
  assert.deepEqual(a, b, 'deterministic mode: the same statement re-requests to the same signature')
  assert.equal(dsa87Verify(a, message, publicKey, { context: CONTEXT }), true)
})

test('a changed verdict, a changed context or another key is refused', () => {
  const { publicKey, secretKey } = dsa87Keygen(SEED)
  const sig = dsa87Sign(message, secretKey, { context: CONTEXT, extraEntropy: false })
  assert.equal(dsa87Verify(sig, enc.encode('a statement|REFUTED|a-receipt'), publicKey, { context: CONTEXT }), false, 'tampered verdict')
  assert.equal(dsa87Verify(sig, message, publicKey, { context: enc.encode('other') }), false, 'wrong context')
  assert.equal(dsa87Verify(sig, message, dsa87Keygen(Uint8Array.from({ length: 32 }, () => 7)).publicKey, { context: CONTEXT }), false, 'another key')
})

// AN INDEPENDENT IMPLEMENTATION AGREES. Node 24.7+ carries ML-DSA through OpenSSL, which shares no code with the vendored
// sources; both directions are checked from one seed. Where this Node lacks it the test skips by name, so it never passes
// by not running. The raw-seed / raw-public key formats and the context option are newer than the installed @types/node,
// so the native surface is typed here, narrowly, rather than cast to any.
type NativeKey = { export(o: { format: 'raw-public' }): Buffer }
type Native = {
  generateKeyPairSync(t: 'ml-dsa-87'): unknown
  createPrivateKey(o: { key: Buffer; format: 'raw-seed'; asymmetricKeyType: 'ml-dsa-87' }): NativeKey
  createPublicKey(k: NativeKey): NativeKey
  sign(alg: null, m: Uint8Array, o: { key: NativeKey; context: Buffer }): Buffer
  verify(alg: null, m: Uint8Array, o: { key: NativeKey; context: Buffer }, sig: Uint8Array): boolean
}

test('the vendored ML-DSA-87 and the platform\'s OpenSSL agree on the key, and verify each other\'s signatures', async (t) => {
  const native = (await import('node:crypto')) as unknown as Native
  try { native.generateKeyPairSync('ml-dsa-87') } catch { return t.skip(`this Node (${process.version}) has no native ML-DSA-87`) }
  const ours = dsa87Keygen(SEED)
  const priv = native.createPrivateKey({ key: Buffer.from(SEED), format: 'raw-seed', asymmetricKeyType: 'ml-dsa-87' })
  const pub = native.createPublicKey(priv)
  const context = Buffer.from(CONTEXT)
  assert.deepEqual(new Uint8Array(pub.export({ format: 'raw-public' })), ours.publicKey, 'one seed, one public key')
  const sig = dsa87Sign(message, ours.secretKey, { context: CONTEXT, extraEntropy: false })
  assert.equal(native.verify(null, message, { key: pub, context }, sig), true, 'OpenSSL verifies the edge recipe\'s signature')
  assert.equal(native.verify(null, enc.encode('a statement|REFUTED|a-receipt'), { key: pub, context }, sig), false, 'and refuses a changed verdict')
  const theirs = native.sign(null, message, { key: priv, context })
  assert.equal(dsa87Verify(new Uint8Array(theirs), message, ours.publicKey, { context: CONTEXT }), true, 'the vendored code verifies OpenSSL\'s signature')
})

test('the Worker signs trials with this recipe: the seed secret, the deterministic mode, the trials context, HMAC only as the named fallback', () => {
  const src = readFileSync(join(ROOT, 'worker.js'), 'utf8')
  assert.match(src, /import \{ dsa87Keygen, dsa87Sign \} from '\.\/dist\/pqc\/mldsa\/index\.js'/)
  assert.match(src, /env\.TRIAL_PQ_SEED/)
  assert.match(src, /extraEntropy: false/)
  assert.match(src, /_enc\.encode\('uuidna\.com\/trials'\)/)
  assert.match(src, /alg: 'ML-DSA-87'/)
  assert.match(src, /alg: 'HMAC-SHA256'/, 'the legacy signature names itself, so no client mistakes it for post-quantum')
})
