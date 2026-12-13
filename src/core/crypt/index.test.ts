import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as node from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../../boundary.js'
import { catalogFileOf } from '../../vector-catalog.js'
import { aeadOpen, aeadSeal, chacha20, ed25519PublicKey, ed25519Sign, ed25519Verify, fromHex, hexOf, hkdf, hmac, md5, pbkdf2Sha256, randomBytes, sha256, sha512, x25519, x25519PublicKey } from './index.js'

const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url')
const sizes = [0, 1, 55, 56, 63, 64, 111, 112, 127, 128, 1000]

// THE KNOWN ANSWERS ARE THE CATALOG'S (src/tests/vectors/<product>.json; uuidna/uuidna#26), proved by the Lean products
// generated from the same files
const product = (slug: string) => catalogFileOf(`src/tests/vectors/${slug}.json`, readFileSync(join(ROOT, `src/tests/vectors/${slug}.json`), 'utf8'))

test('known answers (FIPS 180-4, RFC 7748, RFC 8032)', () => {
  const abc = (slug: string) => product(slug).variants.find((v) => v.options.case === '"abc"')!
  assert.equal(hexOf(sha256('abc')), abc('sha-256').output)
  assert.equal(hexOf(sha512('abc')), abc('sha-512').output)
  for (const v of product('x25519').variants) assert.equal(hexOf(x25519(fromHex(v.input.scalar!), fromHex(v.input.u!))), v.output, v.options.case)
  for (const v of product('ed25519').variants) {
    const seed = fromHex(v.input.seed!)
    assert.equal(hexOf(v.options.part === 'signature' ? ed25519Sign(seed, fromHex(v.input.message!)) : ed25519PublicKey(seed)), v.output, v.options.case)
  }
})

test('sha256, sha512, hmac, hkdf match node:crypto', () => {
  for (const n of sizes) {
    const m = randomBytes(n), k = randomBytes(n % 200)
    assert.equal(hexOf(sha256(m)), node.createHash('sha256').update(m).digest('hex'))
    assert.equal(hexOf(sha512(m)), node.createHash('sha512').update(m).digest('hex'))
    assert.equal(hexOf(md5(m)), node.createHash('md5').update(m).digest('hex'))
    assert.equal(hexOf(hmac('sha256', k, m)), node.createHmac('sha256', k).update(m).digest('hex'))
    assert.equal(hexOf(hmac('sha512', k, m)), node.createHmac('sha512', k).update(m).digest('hex'))
    assert.equal(hexOf(hkdf('sha256', m, k, 'info', 42)), Buffer.from(node.hkdfSync('sha256', m, k, 'info', 42)).toString('hex'))
  }
})

test('pbkdf2-sha256 matches node:crypto, including Payload 600000-iteration hashes', () => {
  for (const [iterations, length] of [[1, 32], [2, 32], [4096, 32], [1000, 64], [3, 20], [25000, 512]] as const) {
    const p = randomBytes(17), s = randomBytes(32)
    assert.equal(hexOf(pbkdf2Sha256(p, s, iterations, length)), node.pbkdf2Sync(p, s, iterations, length, 'sha256').toString('hex'))
  }
  const long = randomBytes(100)
  assert.equal(hexOf(pbkdf2Sha256(long, 'salt', 10, 32)), node.pbkdf2Sync(long, 'salt', 10, 32, 'sha256').toString('hex'))
  assert.equal(hexOf(pbkdf2Sha256('password', 'salt', 600000, 32)), node.pbkdf2Sync('password', 'salt', 600000, 32, 'sha256').toString('hex'))
})

test('chacha20-poly1305 matches node:crypto and rejects tampering', () => {
  for (const n of sizes) {
    const key = randomBytes(32), nonce = randomBytes(12), m = randomBytes(n), aad = randomBytes(n % 37)
    const c = node.createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 })
    c.setAAD(aad, { plaintextLength: n })
    const reference = Buffer.concat([c.update(m), c.final(), c.getAuthTag()])
    const sealed = aeadSeal(key, nonce, m, aad)
    assert.equal(hexOf(sealed), reference.toString('hex'))
    assert.deepEqual(aeadOpen(key, nonce, sealed, aad), m)
    const flipped = sealed.slice()
    flipped[0]! ^= 1
    assert.equal(aeadOpen(key, nonce, flipped, aad), null)
  }
  assert.equal(chacha20(new Uint8Array(32), new Uint8Array(12), 0, new Uint8Array(0)).length, 0)
})

test('x25519 matches node:crypto', () => {
  for (let i = 0; i < 4; i++) {
    const a = randomBytes(32), b = randomBytes(32)
    const A = x25519PublicKey(a), B = x25519PublicKey(b)
    const nodeA = node.createPrivateKey({ key: { kty: 'OKP', crv: 'X25519', d: b64(a), x: b64(A) }, format: 'jwk' })
    const nodeB = node.createPublicKey({ key: { kty: 'OKP', crv: 'X25519', x: b64(B) }, format: 'jwk' })
    assert.equal(hexOf(x25519(a, B)), node.diffieHellman({ privateKey: nodeA, publicKey: nodeB }).toString('hex'))
    assert.equal(hexOf(x25519(a, B)), hexOf(x25519(b, A)))
  }
})

test('ed25519 matches node:crypto and rejects forgeries', () => {
  for (const n of [0, 1, 64, 300]) {
    const seed = randomBytes(32), m = randomBytes(n)
    const pub = ed25519PublicKey(seed)
    const nodeKey = node.createPrivateKey({ key: { kty: 'OKP', crv: 'Ed25519', d: b64(seed), x: b64(pub) }, format: 'jwk' })
    const sig = ed25519Sign(seed, m)
    assert.equal(hexOf(sig), node.sign(null, m, nodeKey).toString('hex'))
    assert.ok(ed25519Verify(pub, m, sig))
    assert.ok(node.verify(null, m, node.createPublicKey(nodeKey), sig))
    const forged = sig.slice()
    forged[5]! ^= 1
    assert.equal(ed25519Verify(pub, m, forged), false)
    assert.equal(ed25519Verify(pub, concat1(m), sig), false)
  }
})

const concat1 = (m: Uint8Array) => Uint8Array.of(...m, 1)
