// crypto-primitives — THE STANDARDS' OWN VECTORS, one test per primitive, every vector kept as DATA. Folded from
// kat.test.ts + pq.test.ts (33 declarations → 7) by table, never by deletion: a round-trip proves invertibility, only
// a published vector proves CONFORMANCE, so each vector below is still asserted — it simply no longer needs its own
// test declaration. Sources: RFC 6234 §8.5, RFC 4231, RFC 7914 §11, RFC 8439. The one PBKDF2 count is RFC 7914 §11's
// c=1; its c=80000 is owed to Lean and not in the catalog (#35), so this whole file is milliseconds — it parallelises against the two
// heavy crypto files as its own process. Integrity, not truth.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sha256, hmacSha256, pbkdf2Sha256, chachaBlock, chacha20, poly1305, aeadEncrypt, aeadDecrypt,
  encrypt, decrypt, cryptoAddress, toUuid, type Sealed, KEY_BYTES, KEY_BITS, UUID_BITS, COINS, UUID_HEXBITS,
  cryptOf, occupancyTapeOf, TAG_BYTES, NONCE_BYTES, SALT_BYTES, ADDRESS_BYTES, KEY_HEXBITS, GROVER_FLOOR_BITS,
  RAYS, HEXBIT_BITS, HEXBIT_STATES, HANDLE_HEXBITS, LEVERAGE, HEXAGRAM_BITS, CAPACITY,
  twoBoardsOf, nextCoinOf, flipCoin,
} from './index.js'
import { hex } from './test-api.js'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { catalogFileOf } from './vector-catalog.js'

const toh = hex
const hx = (h: string): Uint8Array => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)))
const en = (s: string): Uint8Array => new TextEncoder().encode(s)
/** assert a table of [label, computed, expected-hex] — the failure names the exact vector that moved */
const vectors = (table: [string, Uint8Array, string][]): void => {
  const failures: string[] = []
  for (const [label, got, want] of table) if (toh(got) !== want) failures.push(`${label}: got ${toh(got)}, want ${want}`)
  assert.deepEqual(failures, [])
}

// THE VECTORS ARE THE CATALOG'S (src/tests/vectors/<product>.json, uuidna/uuidna#26): one source, read here and
// proved by the Lean product generated from the same file (lean/vectors/<Product>.lean), so the bytes these tests
// assert and the bytes Lean decides cannot drift apart: both are read from that one file, by construction.
const product = (slug: string) => catalogFileOf(`src/tests/vectors/${slug}.json`, readFileSync(join(ROOT, `src/tests/vectors/${slug}.json`), 'utf8'))
const SHA256 = product('sha-256'), HMAC = product('hmac-sha256'), PBKDF2 = product('pbkdf2-hmac-sha256')
const CHACHA = product('chacha20'), POLY = product('poly1305'), AEAD = product('chacha20-poly1305')
test('SHA-256 conforms to RFC 6234 §8.5 — its two one-pass vectors, "abc" and the 448-bit message', () => {
  // uuidna/uuidna#35: a vector enters only with the document that publishes it; FIPS 180-4 publishes none
  assert.deepEqual(SHA256.variants.map((v) => [v.options.source, v.options.case]), [['RFC 6234 §8.5', '"abc"'], ['RFC 6234 §8.5', '448-bit multi-block']])
  vectors(SHA256.variants.map((v): [string, Uint8Array, string] => [v.options.case!, sha256(hx(v.input.message!)), v.output]))
})

test('HMAC-SHA256 conforms to RFC 4231 — all seven cases, truncation included', () => {
  // RFC 4231's seven cases, case 5 truncated to the 16 bytes its output carries: src/tests/vectors/hmac-sha256.json
  vectors(HMAC.variants.map((v): [string, Uint8Array, string] => [v.options.case!, hmacSha256(hx(v.input.key!), hx(v.input.message!)).slice(0, v.output.length / 2), v.output]))
})

test('PBKDF2-HMAC-SHA256 conforms to RFC 7914 §11 and is prefix-consistent across dkLen', () => {
  // RFC 7914 §11's c=1 vector: src/tests/vectors/pbkdf2-hmac-sha256.json (iterations as big-endian hex). RFC 8018
  // defines PBKDF2 and publishes no vector for it. §11's c=80000 costs more kernel time than the vector job has, so
  // it is owed to Lean and not entered (#35)
  assert.deepEqual(PBKDF2.variants.map((v) => [v.options.source, v.options.case]), [['RFC 7914 §11', 'c=1 dk=64']])
  vectors(PBKDF2.variants.map((v): [string, Uint8Array, string] => [v.options.case!, pbkdf2Sha256(hx(v.input.password!), hx(v.input.salt!), parseInt(v.input.iterations!, 16), v.output.length / 2), v.output]))
  assert.equal(toh(pbkdf2Sha256(en('password'), en('salt'), 1, 16)), toh(pbkdf2Sha256(en('password'), en('salt'), 1, 32)).slice(0, 32))
  assert.equal(KEY_BITS, UUID_BITS * COINS)
  assert.equal(KEY_BYTES, UUID_HEXBITS)
  assert.equal(pbkdf2Sha256(en('p'), en('salt'), 1, KEY_BYTES).length, KEY_BYTES)  // occupancy × fold — Grover only halves it
})

test('ChaCha20 conforms to RFC 8439, blocks at 64 bytes, and is its own inverse', () => {
  const k32 = hx(CHACHA.variants[0]!.input.key!), n242 = hx(CHACHA.variants[0]!.input.nonce!)
  // RFC 8439 §2.4.2 and A.1 (the block function over zero bytes is the keystream block): src/tests/vectors/chacha20.json
  vectors(CHACHA.variants.map((v): [string, Uint8Array, string] => [v.options.case!, chacha20(hx(v.input.key!), parseInt(v.input.counter!, 16), hx(v.input.nonce!), hx(v.input.message!)).slice(0, v.output.length / 2), v.output]))
  assert.equal(chachaBlock(k32, 1, n242).length, 64)
  assert.equal(toh(chacha20(k32, 1, n242, chacha20(k32, 1, n242, en('beat to windward')))), toh(en('beat to windward')))
})

test('Poly1305 conforms to RFC 8439', () => {
  // RFC 8439 §2.5.2 and A.3: src/tests/vectors/poly1305.json
  vectors(POLY.variants.map((v): [string, Uint8Array, string] => [v.options.case!, poly1305(hx(v.input.message!), hx(v.input.key!)), v.output]))
})

test('ChaCha20-Poly1305 AEAD conforms to RFC 8439 §2.8.2 and authenticates what it carries', () => {
  // RFC 8439 §2.8.2: src/tests/vectors/chacha20-poly1305.json — the ciphertext's first 16 bytes and the tag
  for (const v of AEAD.variants) {
    const sealed = aeadEncrypt(hx(v.input.key!), hx(v.input.nonce!), hx(v.input.plaintext!), hx(v.input.aad!))
    assert.equal(v.options.part === 'tag' ? toh(sealed.tag) : toh(sealed.ct).slice(0, v.output.length), v.output, v.options.case)
  }
  // the authentication properties (§2.8): round-trip, a tampered tag, tampered associated data, an empty plaintext
  const k = new Uint8Array(32).fill(7), n = new Uint8Array(12).fill(3), p = en('beat to windward')
  const ok = aeadEncrypt(k, n, p)
  assert.equal(toh(aeadDecrypt(k, n, ok.ct, ok.tag)), toh(p))
  const bad = aeadEncrypt(k, n, en('x')); bad.tag[0] ^= 1
  assert.throws(() => aeadDecrypt(k, n, bad.ct, bad.tag))
  const withAad = aeadEncrypt(k, n, en('x'), en('aad'))
  assert.throws(() => aeadDecrypt(k, n, withAad.ct, withAad.tag, en('AAD')))
  const empty = aeadEncrypt(k, n, new Uint8Array(0))
  assert.equal(aeadDecrypt(k, n, empty.ct, empty.tag).length, 0)
})

test('the address layer is SHA-256-anchored, and the envelope is symmetric-only — nothing for Shor to break', () => {
  const a = cryptoAddress('abc')
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)  // v8 version + RFC variant
  const h = toh(sha256(en('uuidna:abc'))).slice(0, 32), bytes = a.replace(/-/g, '')
  assert.equal(bytes.slice(0, 12), h.slice(0, 12))    // bytes 0–5 are the hash, untouched
  assert.equal(bytes.slice(14, 16), h.slice(14, 16))  // byte 7 is the hash (byte 6 holds the version nibble)
  assert.equal(bytes.slice(18), h.slice(18))          // bytes 9–15 are the hash (byte 8 holds the variant)
  assert.equal(cryptoAddress('x'), cryptoAddress('x'))
  assert.notEqual(cryptoAddress('a'), cryptoAddress('b'))
  assert.notEqual(cryptoAddress('x'), toUuid('x'))    // the SHA-256 address is not the fast non-crypto FNV address
  const s: Sealed = encrypt('m', 'p')                 // the one work-factor derivation in this file
  assert.equal(s.alg, 'ChaCha20-Poly1305')
  assert.equal(s.kdf, 'PBKDF2-SHA256')
  const o = s as unknown as Record<string, unknown>
  for (const k of ['publicKey', 'signature', 'rsa', 'ecdh', 'privateKey']) assert.ok(!(k in o), `no ${k} on the envelope`)
  assert.equal(decrypt(s, 'p'), 'm')
  assert.throws(() => decrypt({ ...s, address: toUuid('tampered-address') }, 'p'), /envelope does not recompute/)
})

test('crypt widths are occupancy × fold, not RFC numerals sitting beside the boards', () => {
  const addr = toUuid('key_floor_is_one_uuid')
  const cover = cryptOf(addr)
  const tape = occupancyTapeOf(addr)
  const faces = twoBoardsOf(addr)
  assert.equal(tape.length, KEY_BYTES)
  assert.equal(cover.occupancy.bytes, KEY_BYTES)
  assert.equal(cover.occupancy.bits, UUID_BITS * COINS)
  assert.equal(cover.floor.bits, UUID_BITS)
  assert.equal(cover.floor.hexbits, UUID_HEXBITS)
  assert.equal(GROVER_FLOOR_BITS, UUID_BITS)
  assert.equal(KEY_HEXBITS, UUID_HEXBITS * COINS)
  assert.equal(SALT_BYTES, ADDRESS_BYTES)
  assert.equal(TAG_BYTES, ADDRESS_BYTES)
  assert.equal(NONCE_BYTES, ADDRESS_BYTES - HEXBIT_BITS)
  assert.equal(NONCE_BYTES * (HEXBIT_BITS * COINS), UUID_BITS - UUID_HEXBITS)
  assert.ok(NONCE_BYTES * (HEXBIT_BITS * COINS) < UUID_BITS)
  assert.equal(cover.aspects, RAYS)
  assert.equal(cover.directions, RAYS * (RAYS - 1))
  assert.equal(cover.foldStates, UUID_BITS)
  assert.equal(cover.onion, HEXBIT_STATES)
  assert.equal(cover.capacity, CAPACITY)
  assert.equal(cover.digest.boards, HEXBIT_BITS)
  assert.equal(cover.digest.registers, HANDLE_HEXBITS)
  assert.equal(cover.digest.blockBits, KEY_BITS * COINS)
  assert.equal(LEVERAGE, 2 ** HEXAGRAM_BITS)
  assert.equal(nextCoinOf(faces).length, UUID_BITS)
  assert.equal(nextCoinOf(flipCoin(faces)).length, UUID_BITS)
  assert.notEqual(toh(tape), toh(occupancyTapeOf(toUuid('two_coins'))))
})
