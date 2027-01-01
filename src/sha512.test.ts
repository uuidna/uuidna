import { test } from 'node:test'
import { type Variant } from './vector-catalog.js'
import { catalogProduct } from './scripts/vector-host.js'
import assert from 'node:assert/strict'
import { sha512, sha384, sha224, hex, K512, IV512, IV384, IV224 } from './sha512.js'
import { sha256, IV256 } from './sha256.js'

const e = (s: string): Uint8Array => new TextEncoder().encode(s)

// THE DERIVATION IS CHECKED AGAINST THE PUBLISHED TABLE. Deriving the constants removes the risk of a
// mistyped digit and introduces a different one: a derivation can be wrong in the same way for every entry.
// So the first and last of each vector are checked against FIPS 180-4's own printed values.
test('the derived round constants and initial values equal the published ones', () => {
  assert.equal(K512[0]!.toString(16), '428a2f98d728ae22', 'K512[0] is the cube root of 2')
  assert.equal(K512[79]!.toString(16), '6c44198c4a475817', 'K512[79] is the cube root of the eightieth prime')
  assert.equal(K512.length, 80)
  assert.equal(IV512[0]!.toString(16), '6a09e667f3bcc908')
  assert.equal(IV512[7]!.toString(16), '5be0cd19137e2179')
  assert.equal(IV384[0]!.toString(16), 'cbbb9d5dc1059ed8')
  assert.equal(IV384[7]!.toString(16), '47b5481dbefa4fa4')
  assert.equal(IV224[0]!.toString(16), 'c1059ed8', 'SHA-224 reads the SECOND 32 bits of the same fractions')
  assert.equal(IV224[7]!.toString(16), 'befa4fa4')
  // and the two halves of the SAME 64 bits: SHA-384's high word and SHA-224's low word come from one number
  assert.equal(Number(IV384[0]! >> 32n).toString(16), 'cbbb9d5d')
  assert.equal(Number(IV384[0]! & 0xffffffffn).toString(16), IV224[0]!.toString(16))
})

// THE VECTORS ARE THE CATALOG'S (src/tests/vectors/sha-512.json, sha-384.json, sha-224.json; uuidna/uuidna#26), proved
// by the Lean products generated from the same files; a repeated message is its bytes and its count
const messageOf = (v: Variant): Uint8Array => {
  const one = Buffer.from(v.input.message!, 'hex'), r = v.input.repeat ? parseInt(v.input.repeat, 16) : 1
  return new Uint8Array(Buffer.concat(Array.from({ length: r }, () => one)))
}
const conforms = (slug: string, fn: (m: Uint8Array) => Uint8Array): void => {
  for (const v of catalogProduct(slug).variants) assert.equal(hex(fn(messageOf(v))).slice(0, v.output.length), v.output, `${slug} ${v.options.case}`)
}

test('SHA-512 matches the standard test vectors, including the million-character one', () => {
  // uuidna/uuidna#35: each vector cites the pinned document that publishes it. FIPS 180-4 publishes none; RFC 6234
  // §8.5 prints TEST1, TEST2_2 and TEST3, and NIST's ACVP SHA2-512-1.0 (pinned by qpu's attest) its AFT messages,
  // of which the shortest byte-aligned one enters. The empty message is in neither, so it left.
  assert.deepEqual(catalogProduct('sha-512').variants.map((v) => [v.options.source, v.options.case]), [
    ['RFC 6234 §8.5', '"abc"'], ['RFC 6234 §8.5', '896-bit message'], ['RFC 6234 §8.5', '"a" × 1,000,000'],
    ['ACVP SHA2-512-1.0 tcId 114', '1720-bit message']])
  conforms('sha-512', sha512)
})

test('SHA-384 and SHA-224 match their vectors, and are truncations of the right compression', () => {
  // RFC 6234 §8.5's TEST1, and the empty message as ACVP SHA2-384-1.0 publishes it (AFT, tcId 134, 0 bits), plus remaining ACVP variants
  const sha384Sources = catalogProduct('sha-384').variants.map((v) => [v.options.source, v.options.case])
  assert.deepEqual(sha384Sources.slice(0, 2),
    [['RFC 6234 §8.5', '"abc"'], ['ACVP SHA2-384-1.0 tcId 134', '"" (empty)']])
  assert.ok(sha384Sources.length >= 2)
  for (const [src] of sha384Sources.slice(1)) {
    assert.match(src ?? '', /^ACVP SHA2-384-1\.0 tcId \d+$/)
  }
  conforms('sha-384', sha384)
  conforms('sha-224', sha224)
  assert.equal(sha384(e('x')).length, 48)
  assert.equal(sha224(e('x')).length, 28)
})

test('the iv parameter did not move SHA-256: every existing caller walks the identical path', () => {
  assert.equal(hex(sha256(e('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assert.deepEqual(sha256(e('anything')), sha256(e('anything'), IV256), 'the default must BE the SHA-256 vector')
  assert.notDeepEqual(sha256(e('abc')), sha256(e('abc'), IV224), 'and a different vector must give a different hash')
})

test('SHA-224 is NOT a truncated SHA-256 — the initial value is what differs', () => {
  assert.notEqual(hex(sha224(e('abc'))), hex(sha256(e('abc'))).slice(0, 56),
    'truncating sha256 would be the classic wrong implementation; this must not equal it')
})
