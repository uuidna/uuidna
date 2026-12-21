// pqc-cnsa — the CNSA 2.0 suite (AES-256-GCM, HKDF-SHA384, ML-KEM-1024, ML-DSA-87) and the v5 envelope built on it, each
// checked against the runtime's own OpenSSL (node:crypto, OpenSSL 3.5), which implements every one of them: the native
// implementation is the oracle, so a test here fails when uuidna's pure code and the platform disagree by one byte.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as native from 'node:crypto'
import { hex } from './test-api.js'
import { catalogProduct } from './scripts/vector-host.js'
import {
  aes256GcmEncrypt, aes256GcmDecrypt, hkdfSha384, hmacSha384,
  kem1024Keygen, kem1024Encapsulate, kem1024Decapsulate, dsa87Keygen, dsa87Sign, dsa87Verify,
  sealCnsa, openCnsa, sealCnsaAuto, openCnsaAuto, cnsaDerive,
  suiteById, suitePolicy, CNSA_SUITE_ID, HYBRID_SUITE_ID,
} from './index.js'

const un = (h: string): Uint8Array => new Uint8Array(Buffer.from(h, 'hex'))
/** bytes(label, n) → n deterministic bytes: a SHA-384 chain over the label, so no test depends on a random draw */
const bytes = (label: string, n: number): Uint8Array => {
  const out = new Uint8Array(n)
  let block = native.createHash('sha384').update(label).digest()
  for (let o = 0; o < n; o += block.length) {
    out.set(block.subarray(0, n - o < block.length ? n - o : block.length), o)
    block = native.createHash('sha384').update(block).digest()
  }
  return out
}
const nativeGcm = (key: Uint8Array, nonce: Uint8Array, pt: Uint8Array, aad: Uint8Array): { ct: string; tag: string } => {
  const c = native.createCipheriv('aes-256-gcm', key, nonce)
  c.setAAD(aad)
  const ct = Buffer.concat([c.update(pt), c.final()])
  return { ct: ct.toString('hex'), tag: c.getAuthTag().toString('hex') }
}
// node:crypto's FIPS 203/204 surface (OpenSSL 3.5): keys from their seed ('raw-seed') and public keys as raw bytes ('raw-public')
type Kem = { encapsulate: (k: native.KeyObject) => { sharedKey: Buffer; ciphertext: Buffer }; decapsulate: (k: native.KeyObject, c: Buffer) => Buffer }
const nk = native as unknown as Kem
const fromSeed = (seed: Uint8Array, type: string): native.KeyObject =>
  native.createPrivateKey({ key: Buffer.from(seed), format: 'raw-seed', asymmetricKeyType: type } as never)
const rawPublic = (pk: Uint8Array, type: string): native.KeyObject =>
  native.createPublicKey({ key: Buffer.from(pk), format: 'raw-public', asymmetricKeyType: type } as never)
const publicOf = (sk: native.KeyObject): Uint8Array => new Uint8Array(native.createPublicKey(sk).export({ format: 'raw-public' } as never) as unknown as Buffer)

// ── AES-256-GCM (FIPS 197, NIST SP 800-38D) ──────────────────────────────────────────────────────────────────────────

// THE VECTORS ARE THE CATALOG'S (src/tests/vectors/aes-256-gcm.json, uuidna/uuidna#26): read here, and proved by the
// Lean product generated from the same file (lean/vectors/Aes256Gcm.lean).
const GCM = catalogProduct('aes-256-gcm')
test('aes256Gcm answers the GCM specification\'s AES-256 test cases 13 and 14', () => {
  const key = new Uint8Array(32), nonce = new Uint8Array(12)
  const empty = aes256GcmEncrypt(key, nonce, new Uint8Array(0))
  assert.equal(hex(empty.ct), '')
  const [tc13, ct14, tag14] = GCM.variants
  assert.equal(hex(empty.tag), tc13!.output)
  const zero = aes256GcmEncrypt(key, nonce, new Uint8Array(16))
  assert.equal(hex(zero.ct), ct14!.output)
  assert.equal(hex(zero.tag), tag14!.output)
})

test('aes256Gcm agrees with the runtime\'s OpenSSL byte for byte, over every length to 70 and 1000, with and without AAD', () => {
  const lengths = [...Array.from({ length: 71 }, (_, i) => i), 1000]
  for (const n of lengths) {
    for (const aadLen of [0, 1, 13, 16, 33]) {
      const key = bytes(`key ${n} ${aadLen}`, 32), nonce = bytes(`nonce ${n} ${aadLen}`, 12)
      const pt = bytes(`pt ${n}`, n), aad = bytes(`aad ${aadLen}`, aadLen)
      const ours = aes256GcmEncrypt(key, nonce, pt, aad)
      const theirs = nativeGcm(key, nonce, pt, aad)
      assert.equal(hex(ours.ct), theirs.ct, `ciphertext, ${n} bytes, ${aadLen} of AAD`)
      assert.equal(hex(ours.tag), theirs.tag, `tag, ${n} bytes, ${aadLen} of AAD`)
      assert.equal(hex(aes256GcmDecrypt(key, nonce, ours.ct, ours.tag, aad)), hex(pt))
    }
  }
})

test('aes256GcmDecrypt refuses a changed tag, ciphertext, nonce or AAD', () => {
  const key = bytes('k', 32), nonce = bytes('n', 12), pt = bytes('p', 40), aad = bytes('a', 9)
  const { ct, tag } = aes256GcmEncrypt(key, nonce, pt, aad)
  const flip = (u: Uint8Array, i: number): Uint8Array => { const c = u.slice(); c[i] ^= 1; return c }
  assert.throws(() => aes256GcmDecrypt(key, nonce, ct, flip(tag, 15), aad), /does not authenticate/)
  assert.throws(() => aes256GcmDecrypt(key, nonce, flip(ct, 0), tag, aad), /does not authenticate/)
  assert.throws(() => aes256GcmDecrypt(key, flip(nonce, 11), ct, tag, aad), /does not authenticate/)
  assert.throws(() => aes256GcmDecrypt(key, nonce, ct, tag, flip(aad, 4)), /does not authenticate/)
})

test('aes256Gcm takes only a 256-bit key, a 96-bit nonce and a 128-bit tag', () => {
  assert.throws(() => aes256GcmEncrypt(new Uint8Array(16), new Uint8Array(12), new Uint8Array(1)), /key.*32/)
  assert.throws(() => aes256GcmEncrypt(new Uint8Array(32), new Uint8Array(16), new Uint8Array(1)), /nonce.*12/)
  assert.throws(() => aes256GcmDecrypt(new Uint8Array(32), new Uint8Array(12), new Uint8Array(1), new Uint8Array(12)), /tag.*16/)
})

// ── HMAC-SHA384 and HKDF-SHA384 (RFC 2104, RFC 5869, FIPS 180-4) ─────────────────────────────────────────────────────

test('hmacSha384 agrees with the runtime\'s HMAC-SHA384, for a short key and one longer than the block', () => {
  for (const keyLen of [0, 20, 128, 200]) {
    const key = bytes(`hk ${keyLen}`, keyLen), msg = bytes(`hm ${keyLen}`, 77)
    assert.equal(hex(hmacSha384(key, msg)), native.createHmac('sha384', key).update(msg).digest('hex'), `key of ${keyLen} bytes`)
  }
})

test('hkdfSha384 agrees with the runtime\'s HKDF-SHA384 at lengths 1, 32, 48, 49 and 100, with and without salt', () => {
  for (const len of [1, 32, 48, 49, 100]) {
    for (const saltLen of [0, 48]) {
      const ikm = bytes(`ikm ${len}`, 32), salt = bytes(`salt ${saltLen}`, saltLen), info = `info ${len}`
      const theirs = Buffer.from(native.hkdfSync('sha384', ikm, salt, info, len)).toString('hex')
      assert.equal(hex(hkdfSha384(ikm, salt, info, len)), theirs, `${len} bytes, salt of ${saltLen}`)
    }
  }
})

// ── ML-KEM-1024 (FIPS 203) and ML-DSA-87 (FIPS 204) ──────────────────────────────────────────────────────────────────

test('kem1024 keys from one seed are the runtime\'s keys, and each side decapsulates the other\'s encapsulation', () => {
  const seed = bytes('kem seed', 64)
  const ours = kem1024Keygen(seed), theirs = fromSeed(seed, 'ml-kem-1024')
  assert.equal(ours.publicKey.length, 1568)
  assert.equal(hex(ours.publicKey), hex(publicOf(theirs)))
  const toUs = nk.encapsulate(rawPublic(ours.publicKey, 'ml-kem-1024'))
  assert.equal(hex(kem1024Decapsulate(new Uint8Array(toUs.ciphertext), ours.secretKey)), toUs.sharedKey.toString('hex'))
  const toThem = kem1024Encapsulate(ours.publicKey)
  assert.equal(toThem.cipherText.length, 1568)
  assert.equal(nk.decapsulate(theirs, Buffer.from(toThem.cipherText)).toString('hex'), hex(toThem.sharedSecret))
})

test('dsa87 keys from one seed are the runtime\'s keys, each side verifies the other\'s signature, and a changed message is refused', () => {
  const seed = bytes('dsa seed', 32), message = new TextEncoder().encode('uuidna cnsa v5')
  const ours = dsa87Keygen(seed), theirs = fromSeed(seed, 'ml-dsa-87')
  assert.equal(ours.publicKey.length, 2592)
  assert.equal(hex(ours.publicKey), hex(publicOf(theirs)))
  const ourSig = dsa87Sign(message, ours.secretKey)
  assert.equal(ourSig.length, 4627)
  assert.equal(native.verify(null, Buffer.from(message), rawPublic(ours.publicKey, 'ml-dsa-87'), Buffer.from(ourSig)), true)
  const theirSig = new Uint8Array(native.sign(null, Buffer.from(message), theirs))
  assert.equal(dsa87Verify(theirSig, message, ours.publicKey), true)
  assert.equal(dsa87Verify(theirSig, new TextEncoder().encode('uuidna cnsa v4'), ours.publicKey), false)
})

// ── THE v5 ENVELOPE ──────────────────────────────────────────────────────────────────────────────────────────────────

const ctx = { suiteId: CNSA_SUITE_ID, senderKeyId: 'sender-1', recipientKeyId: 'recipient-1', sequence: 1 }
const recipient = kem1024Keygen(bytes('recipient', 64))
const signer = dsa87Keygen(bytes('signer', 32))
const auto = (plaintext: string, sign = false) => sealCnsaAuto({
  plaintext, recipientKemPublicKey: recipient.publicKey, context: ctx, senderKeyId: 'sender-1', recipientKeyId: 'recipient-1',
  ...(sign ? { signer: { secretKey: signer.secretKey, keyId: 'signer-1' } } : {}),
})

test('sealCnsaAuto round-trips through openCnsaAuto, and the envelope names only CNSA 2.0 algorithms', () => {
  const env = auto('school at cnsa')
  assert.equal(env.v, 5)
  assert.equal(env.suite, CNSA_SUITE_ID)
  assert.equal(env.kem.algorithm, 'ML-KEM-1024')
  assert.equal(Buffer.from(env.kem.ciphertext, 'base64').length, 1568)
  assert.match(env.digest, /^[0-9a-f]{96}$/)
  assert.equal(Buffer.from(env.tag, 'base64').length, 16)
  assert.equal(Buffer.from(env.nonce, 'base64').length, 12)
  assert.equal(openCnsaAuto(env, { kemSecretKey: recipient.secretKey }), 'school at cnsa')
})

test('the v5 body is AES-256-GCM under the HKDF-SHA384 key, so the runtime\'s OpenSSL opens it from the shared secret alone', () => {
  const secret = bytes('shared', 32), kemCiphertext = bytes('kem ct', 1568)
  const env = sealCnsa({ plaintext: 'native opens it', sharedSecret: secret, kemCiphertext, context: ctx, senderKeyId: 'sender-1', recipientKeyId: 'recipient-1' })
  const { encryption } = cnsaDerive(secret, env.context)
  const d = native.createDecipheriv('aes-256-gcm', encryption, Buffer.from(env.nonce, 'base64'))
  d.setAAD(Buffer.from(env.aad, 'utf8'))
  d.setAuthTag(Buffer.from(env.tag, 'base64'))
  assert.equal(Buffer.concat([d.update(Buffer.from(env.ct, 'base64')), d.final()]).toString('utf8'), 'native opens it')
})

test('openCnsaAuto refuses a recipient key the envelope was not sealed to', () => {
  const other = kem1024Keygen(bytes('someone else', 64))
  assert.throws(() => openCnsaAuto(auto('not yours'), { kemSecretKey: other.secretKey }), /does not authenticate/)
})

test('openCnsa refuses a changed digest, address, tag, suite or context before or while decrypting', () => {
  const secret = bytes('shared', 32), kemCiphertext = bytes('kem ct', 1568)
  const env = sealCnsa({ plaintext: 'tamper me', sharedSecret: secret, kemCiphertext, context: ctx, senderKeyId: 'sender-1', recipientKeyId: 'recipient-1' })
  assert.equal(openCnsa(env, secret), 'tamper me')
  assert.throws(() => openCnsa({ ...env, digest: '0'.repeat(96) }, secret), /digest does not recompute/)
  assert.throws(() => openCnsa({ ...env, address: '00000000-0000-8000-8000-000000000000' }, secret), /address does not recompute/)
  const tag = Buffer.from(env.tag, 'base64'); tag[0] ^= 1
  assert.throws(() => openCnsa({ ...env, tag: tag.toString('base64') }, secret), /recompute|authenticate/)
  assert.throws(() => openCnsa({ ...env, suite: HYBRID_SUITE_ID }, secret), /refusing suite/)
  assert.throws(() => openCnsa({ ...env, context: { ...env.context, sequence: 2 } }, secret), /context/)
  assert.throws(() => openCnsa({ ...env, v: 4 } as never, secret), /not a v5/)
})

test('a signed v5 envelope verifies under ML-DSA-87, and a required signature that is missing or forged is refused', () => {
  const env = auto('signed at cnsa', true)
  assert.equal(env.signature?.algorithm, 'ML-DSA-87')
  assert.equal(env.signature?.keyId, 'signer-1')
  assert.equal(openCnsaAuto(env, { kemSecretKey: recipient.secretKey, signerPublicKey: signer.publicKey }), 'signed at cnsa')
  const unsigned = auto('unsigned at cnsa')
  assert.throws(() => openCnsaAuto(unsigned, { kemSecretKey: recipient.secretKey, signerPublicKey: signer.publicKey }), /no ML-DSA-87 signature/)
  const stranger = dsa87Keygen(bytes('stranger', 32))
  assert.throws(() => openCnsaAuto(env, { kemSecretKey: recipient.secretKey, signerPublicKey: stranger.publicKey }), /signature does not verify/)
  // the signature covers the digest, which covers every field, so the runtime verifies it over the digest's bytes
  assert.equal(native.verify(null, un(env.digest), rawPublic(signer.publicKey, 'ml-dsa-87'), Buffer.from(env.signature!.value, 'base64')), true)
})

test('sealCnsa from a given secret is deterministic, and its nonce changes with the plaintext, so one key never meets one nonce twice over two texts', () => {
  const secret = bytes('shared', 32), kemCiphertext = bytes('kem ct', 1568)
  const seal = (plaintext: string) => sealCnsa({ plaintext, sharedSecret: secret, kemCiphertext, context: ctx, senderKeyId: 'sender-1', recipientKeyId: 'recipient-1' })
  assert.deepEqual(seal('same'), seal('same'))
  assert.notEqual(seal('same').nonce, seal('other').nonce)
})

test('the CNSA suite is registered with ML-KEM-1024, ML-DSA-87, AES-256-GCM, HKDF-SHA384 and SHA-384, and a downgrade from it is refused', () => {
  const s = suiteById(CNSA_SUITE_ID)
  assert.ok(s)
  assert.equal(s.symmetric.aead, 'AES-256-GCM')
  assert.equal(s.symmetric.kdf, 'HKDF-SHA384')
  assert.equal(s.symmetric.hash, 'SHA-384')
  assert.equal(s.asymmetric?.kem.id, 'ML-KEM-1024')
  assert.equal(s.asymmetric?.signature.id, 'ML-DSA-87')
  assert.equal(s.asymmetric?.classicalKem, undefined)
  assert.equal(suitePolicy(CNSA_SUITE_ID, HYBRID_SUITE_ID).allowed, false)
  assert.match(suitePolicy(CNSA_SUITE_ID, HYBRID_SUITE_ID).reason, /CNSA 2\.0/)
})
